// =========================================================================
// MABAR ONLINE ANTAR-HP TANPA SERVER (PEERJS P2P + VOICE CHAT LIVE)
// =========================================================================
(function () {
  const PEER_PREFIX = 'ut3d-mabar-';
  const PEER_CONFIG = {
    config: {
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
        { urls: 'stun:stun2.l.google.com:19302' },
        { urls: 'stun:stun.cloudflare.com:3478' }
      ]
    }
  };
  const state = {
    mode: 'offline', // 'offline' | 'host' | 'guest'
    peer: null,
    roomCode: '',
    mySlot: 0,
    myName: (() => {
      const saved = localStorage.getItem('ut3d_mabar_name');
      return (!saved || saved === 'Pemain') ? '' : saved;
    })(),
    myCharIndex: Number(localStorage.getItem('ut3d_mabar_char') || 30),
    connections: [], // Khusus Host
    hostConn: null,  // Khusus Tamu
    roomPlayers: [], // [{ peerId, name, charIndex, connected }]
    roomPeerIds: [], // Daftar semua peerId aktif untuk mesh Voice Chat
    pendingRollSlot: null,
    rollRetryTimer: null,
    // State Voice Chat WebRTC
    localStream: null,
    micEnabled: false,
    mediaCalls: {},
    remoteAudios: {}
  };

  function isInGame() {
    const hud = document.getElementById('game-hud');
    return !!(hud && !hud.classList.contains('hidden'));
  }

  window.isPickingMabarChar = false;

  function genRoomCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let out = '';
    for (let i = 0; i < 5; i++) out += chars[Math.floor(Math.random() * chars.length)];
    return out;
  }

  function isActive() {
    return state.mode === 'host' || state.mode === 'guest';
  }

  function getActivePeerIds() {
    if (state.mode !== 'host') return state.roomPeerIds || [];
    return state.roomPlayers
      .filter(p => p.connected !== false)
      .map(p => (p.peerId === 'HOST' ? (PEER_PREFIX + state.roomCode) : p.peerId))
      .filter(Boolean);
  }

  // =========================================================================
  // VOICE CHAT PEERJS (OPEN MIC + MUTE/UNMUTE)
  // =========================================================================
  function updateVoiceUI() {
    const active = isActive();
    const hudBtn = document.getElementById('btn-mabar-mic');
    const lobbyBtn = document.getElementById('btn-lobby-mic');

    if (hudBtn) {
      hudBtn.classList.toggle('hidden', !active);
      if (active) {
        hudBtn.className = `btn-juicy ${
          state.micEnabled
            ? 'bg-gradient-to-b from-emerald-400 to-green-600 ring-2 ring-emerald-200'
            : 'bg-gradient-to-b from-slate-500 to-slate-600'
        } text-white px-2.5 sm:px-3.5 h-10 sm:h-11 rounded-2xl border-2 border-white flex items-center gap-1 font-extrabold text-xs sm:text-sm`;
        hudBtn.innerHTML = state.micEnabled
          ? '<span>🎙️</span><span class="hidden sm:inline">Mic On</span>'
          : '<span>🔇</span><span class="hidden sm:inline">Mic Off</span>';
      }
    }

    if (lobbyBtn) {
      lobbyBtn.className = `btn-juicy text-[11px] font-black px-2.5 py-1 rounded-full border ${
        state.micEnabled
          ? 'bg-emerald-500 text-white border-emerald-300 shadow'
          : 'bg-slate-200 text-slate-700 border-slate-300'
      }`;
      lobbyBtn.textContent = state.micEnabled ? '🎙️ Mic On' : '🔇 Mic Off';
    }
  }

  function attachRemoteStream(peerId, remoteStream) {
    if (!remoteStream) return;
    let audio = state.remoteAudios[peerId];
    if (!audio) {
      audio = document.createElement('audio');
      audio.autoplay = true;
      audio.setAttribute('playsinline', '');
      audio.style.display = 'none';
      document.body.appendChild(audio);
      state.remoteAudios[peerId] = audio;
    }
    if (audio.srcObject !== remoteStream) {
      audio.srcObject = remoteStream;
    }
    audio.play().catch(() => {});
  }

  function resumeAllRemoteAudios() {
    Object.values(state.remoteAudios).forEach(a => {
      if (a && a.paused && a.srcObject) a.play().catch(() => {});
    });
  }

  function cleanupVoicePeer(peerId) {
    if (!peerId) return;
    if (state.mediaCalls[peerId]) {
      try { state.mediaCalls[peerId].close(); } catch (e) {}
      delete state.mediaCalls[peerId];
    }
    if (state.remoteAudios[peerId]) {
      try {
        state.remoteAudios[peerId].srcObject = null;
        state.remoteAudios[peerId].remove();
      } catch (e) {}
      delete state.remoteAudios[peerId];
    }
  }

  function cleanupAllVoice() {
    Object.keys(state.mediaCalls).forEach(cleanupVoicePeer);
    Object.keys(state.remoteAudios).forEach(cleanupVoicePeer);
    if (state.localStream) {
      state.localStream.getTracks().forEach(t => { try { t.stop(); } catch (e) {} });
      state.localStream = null;
    }
    state.micEnabled = false;
    state.roomPeerIds = [];
    updateVoiceUI();
  }

  function callPeer(targetPeerId) {
    if (!state.peer || state.peer.destroyed || !state.localStream) return;
    if (!targetPeerId || targetPeerId === state.peer.id) return;
    try {
      const call = state.peer.call(targetPeerId, state.localStream);
      if (!call) return;
      call._hasLocalAudio = true;
      call.on('stream', (remoteStream) => {
        attachRemoteStream(targetPeerId, remoteStream);
      });
      call.on('close', () => {
        if (state.mediaCalls[targetPeerId] === call) delete state.mediaCalls[targetPeerId];
      });
      call.on('error', () => {
        if (state.mediaCalls[targetPeerId] === call) delete state.mediaCalls[targetPeerId];
      });
      state.mediaCalls[targetPeerId] = call;
    } catch (e) {}
  }

  function syncVoiceCalls() {
    const validSet = new Set(state.roomPeerIds || []);
    // Bersihkan audio pemain yang sudah keluar
    Object.keys(state.remoteAudios).forEach(pid => {
      if (!validSet.has(pid)) cleanupVoicePeer(pid);
    });
    if (!state.localStream || !state.peer || state.peer.destroyed) return;
    const myId = state.peer.id;
    (state.roomPeerIds || []).forEach(pid => {
      if (pid && pid !== myId) {
        const existing = state.mediaCalls[pid];
        if (!existing || !existing._hasLocalAudio) {
          callPeer(pid);
        }
      }
    });
  }

  function setupVoicePeerListeners(peer) {
    if (!peer) return;
    peer.on('call', (call) => {
      const remoteId = call.peer;
      try {
        call.answer(state.localStream || undefined);
      } catch (e) {}
      call._hasLocalAudio = !!state.localStream;
      call.on('stream', (remoteStream) => {
        attachRemoteStream(remoteId, remoteStream);
      });
      call.on('close', () => {
        if (state.mediaCalls[remoteId] === call) delete state.mediaCalls[remoteId];
      });
      call.on('error', () => {
        if (state.mediaCalls[remoteId] === call) delete state.mediaCalls[remoteId];
      });
      state.mediaCalls[remoteId] = call;
    });
  }

  async function toggleMic() {
    if (!isActive()) return;
    resumeAllRemoteAudios();

    if (!state.localStream) {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        showToast('Fitur suara hanya jalan di link HTTPS (GitHub Pages)! 🔒');
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true
          },
          video: false
        });
        state.localStream = stream;
        state.micEnabled = true;
        if (state.mode === 'host') state.roomPeerIds = getActivePeerIds();
        syncVoiceCalls();
        updateVoiceUI();
        showToast('🎙️ Voice Chat AKTIF! Kamu sudah bisa ngobrol!');
      } catch (err) {
        console.error('Mic error:', err);
        showToast('Izin mikrofon ditolak! Aktifkan izin mic di browser ya 🎙️');
      }
      return;
    }

    state.micEnabled = !state.micEnabled;
    state.localStream.getAudioTracks().forEach(t => { t.enabled = state.micEnabled; });
    if (state.micEnabled) syncVoiceCalls();
    updateVoiceUI();
    showToast(state.micEnabled ? '🎙️ Mic AKTIF' : '🔇 Mic DIMATIKAN (Mute)');
  }

  // =========================================================================
  // LOGIKA ROOM & SINKRONISASI MABAR
  // =========================================================================
  function broadcast(payload) {
    state.connections.forEach(c => {
      if (c && c.open) {
        try { c.send(payload); } catch (e) {}
      }
    });
  }

  function broadcastLobby() {
    if (state.mode !== 'host') return;
    const th = THEMES[currentThemeId] || THEMES.balap;
    const lv = LEVELS[currentLevelId] || LEVELS.mudah;
    const info = `${currentBoardMode === 'klasik' ? '🟩 Klasik' : '🎢 Petualangan'} • ${th.icon} ${th.name} • ${lv.icon} Lv.${lv.num}`;
    const playersList = state.roomPlayers.map(p => ({ name: p.name, charIndex: p.charIndex, connected: p.connected }));
    const peerIds = getActivePeerIds();
    state.roomPeerIds = peerIds;

    state.connections.forEach(c => {
      if (c && c.open) {
        const slotIdx = state.roomPlayers.findIndex(p => p.peerId === c.peer);
        try {
          c.send({
            type: 'lobby_state',
            roomCode: state.roomCode,
            yourSlot: slotIdx > 0 ? slotIdx : undefined,
            players: playersList,
            peerIds,
            info
          });
        } catch (e) {}
      }
    });
    syncVoiceCalls();
    renderMabarUI();
  }

  function renderMabarUI() {
    const myChar = CHARACTERS[state.myCharIndex] || CHARACTERS[0];
    const av = document.getElementById('mabar-my-avatar');
    const lbl = document.getElementById('mabar-my-char-label');
    const inp = document.getElementById('mabar-my-name');
    if (av) {
      av.textContent = myChar.emoji;
      av.className = `btn-juicy ${myChar.bg} w-12 h-12 rounded-2xl flex items-center justify-center text-3xl border-2 border-white shrink-0`;
    }
    if (lbl) lbl.textContent = `✨ ${myChar.label}`;
    if (inp && document.activeElement !== inp) inp.value = state.myName;

    const menuBox = document.getElementById('mabar-menu-box');
    const lobbyBox = document.getElementById('mabar-lobby-box');
    const codeDisplay = document.getElementById('mabar-room-code-display');
    const roleBadge = document.getElementById('mabar-role-badge');
    const infoEl = document.getElementById('mabar-lobby-info');
    const listEl = document.getElementById('mabar-players-list');
    const btnStartMabar = document.getElementById('btn-mabar-start');
    const waitText = document.getElementById('mabar-wait-text');
    const mainStartBtn = document.getElementById('btn-start-game');

    const active = isActive();
    if (menuBox) menuBox.classList.toggle('hidden', active);
    if (lobbyBox) lobbyBox.classList.toggle('hidden', !active);
    if (mainStartBtn) mainStartBtn.classList.toggle('hidden', active);
    updateVoiceUI();

    if (!active) return;

    if (codeDisplay) codeDisplay.textContent = state.roomCode || '-----';
    if (roleBadge) {
      roleBadge.textContent = state.mode === 'host' ? '👑 HOST ROOM' : '🎮 TAMU';
      roleBadge.className = `text-[11px] font-black px-2.5 py-0.5 rounded-full ${
        state.mode === 'host' ? 'bg-amber-200 text-amber-950' : 'bg-sky-200 text-sky-950'
      }`;
    }

    if (state.mode === 'host' && infoEl) {
      const th = THEMES[currentThemeId] || THEMES.balap;
      const lv = LEVELS[currentLevelId] || LEVELS.mudah;
      infoEl.textContent = `${currentBoardMode === 'klasik' ? '🟩 Klasik' : '🎢 Petualangan'} • ${th.icon} ${th.name} • ${lv.icon} Lv.${lv.num}`;
    }

    if (listEl) {
      listEl.innerHTML = '';
      state.roomPlayers.forEach((p, idx) => {
        const c = CHARACTERS[p.charIndex] || CHARACTERS[0];
        const isMe = idx === state.mySlot;
        const canKick = state.mode === 'host' && idx > 0;
        const row = document.createElement('div');
        row.className = `flex items-center justify-between gap-2 px-3 py-2 rounded-xl border-2 text-xs font-extrabold ${
          isMe ? 'bg-sky-100 border-sky-400 text-indigo-950' : 'bg-white border-slate-200 text-slate-800'
        }`;

        const leftDiv = document.createElement('div');
        leftDiv.className = 'flex items-center gap-2 min-w-0';
        leftDiv.innerHTML = `
          <span class="text-xl">${c.emoji}</span>
          <span class="truncate">${p.name} ${idx === 0 ? '👑' : ''} ${isMe ? '(Kamu)' : ''}</span>
        `;

        const rightDiv = document.createElement('div');
        rightDiv.className = 'flex items-center gap-1.5 shrink-0';
        rightDiv.innerHTML = `
          <span class="text-[10px] font-black px-2 py-0.5 rounded-full ${p.connected !== false ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-700'}">
            ${p.connected !== false ? 'Siap' : 'Terputus'}
          </span>
        `;

        if (canKick) {
          const kickBtn = document.createElement('button');
          kickBtn.type = 'button';
          kickBtn.className = 'btn-juicy bg-rose-500 hover:bg-rose-600 text-white text-[10px] font-black px-2 py-1 rounded-lg border border-rose-300';
          kickBtn.textContent = '👢 Kick';
          kickBtn.onclick = (ev) => {
            ev.stopPropagation();
            kickPlayer(idx);
          };
          rightDiv.appendChild(kickBtn);
        }

        row.append(leftDiv, rightDiv);
        listEl.appendChild(row);
      });
    }

    if (btnStartMabar && waitText) {
      if (state.mode === 'host') {
        btnStartMabar.classList.remove('hidden');
        btnStartMabar.disabled = state.roomPlayers.length < 2;
        btnStartMabar.textContent = state.roomPlayers.length < 2
          ? '⏳ Menunggu Minimal 2 Pemain...'
          : `🚀 MULAI MABAR (${state.roomPlayers.length} Orang)!`;
        waitText.classList.add('hidden');
      } else {
        btnStartMabar.classList.add('hidden');
        waitText.classList.remove('hidden');
      }
    }
  }

  function createRoom(reuseCode = null, retryCount = 0) {
    if (typeof Peer === 'undefined') {
      showToast('Library PeerJS belum termuat, cek koneksi internet! 🌐');
      return;
    }
    const cleanReuse = (reuseCode || '').trim().toUpperCase();
    const keepPlayers = cleanReuse && state.mode === 'host' && state.roomCode === cleanReuse && state.roomPlayers.length > 0
      ? [...state.roomPlayers]
      : null;

    leaveRoom(true, false);
    const code = cleanReuse || genRoomCode();
    state.roomCode = code;
    state.mode = 'host';
    state.mySlot = 0;
    state.roomPlayers = keepPlayers || [{
      peerId: 'HOST',
      name: (state.myName || '').trim() || 'Host',
      charIndex: state.myCharIndex,
      connected: true
    }];

    try { sessionStorage.setItem('ut3d_active_host_room', code); } catch (e) {}

    let peerOpened = false;
    showToast(cleanReuse ? `Menyambungkan kembali Room ${code}... ⏳` : 'Membuat room mabar... ⏳');
    state.peer = new Peer(PEER_PREFIX + code, PEER_CONFIG);
    setupVoicePeerListeners(state.peer);

    state.peer.on('open', () => {
      peerOpened = true;
      state.roomPeerIds = getActivePeerIds();
      showToast(cleanReuse ? `✅ Room ${code} tersambung kembali!` : `Room ${code} siap! Bagikan kodenya ke teman! 🎉`);
      renderMabarUI();
    });

    state.peer.on('disconnected', () => {
      if (state.mode === 'host' && state.peer && !state.peer.destroyed) {
        setTimeout(() => {
          if (state.mode === 'host' && state.peer && state.peer.disconnected && !state.peer.destroyed) {
            state.peer.reconnect();
          }
        }, 1000);
      }
    });

    state.peer.on('connection', (conn) => {
      const hasDisconnectedSlot = state.roomPlayers.some((p, i) => i > 0 && p.connected === false);
      if (state.roomPlayers.length >= 5 && !hasDisconnectedSlot) {
        conn.on('open', () => {
          conn.send({ type: 'room_full' });
          setTimeout(() => conn.close(), 300);
        });
        return;
      }

      conn.on('data', (msg) => handleHostData(conn, msg));
      conn.on('close', () => {
        state.connections = state.connections.filter(c => c !== conn);
        cleanupVoicePeer(conn.peer);
        const idx = state.roomPlayers.findIndex(p => p.peerId === conn.peer);
        if (idx > 0) {
          const leftName = state.roomPlayers[idx].name;
          if (!document.getElementById('game-hud').classList.contains('hidden')) {
            state.roomPlayers[idx].connected = false;
            showToast(`⚠️ ${leftName} keluar dari room (diambil alih Bot)`);
            checkDisconnectedTurn();
          } else {
            state.roomPlayers.splice(idx, 1);
            showToast(`${leftName} keluar dari lobby.`);
            broadcastLobby();
          }
        }
      });
    });

    state.peer.on('error', (err) => {
      console.error('PeerJS Host error:', err);
      const transient = ['network', 'disconnected', 'server-error', 'socket-error', 'socket-closed', 'webrtc'];

      if (state.mode === 'host' && (peerOpened || transient.includes(err?.type))) {
        showToast('🔄 Menyambungkan ulang room...');
        setTimeout(() => {
          if (state.mode !== 'host') return;
          if (state.peer && !state.peer.destroyed && state.peer.disconnected) {
            state.peer.reconnect();
          } else if (!state.peer || state.peer.destroyed) {
            createRoom(state.roomCode, retryCount + 1);
          }
        }, 1200);
        return;
      }

      if (err?.type === 'unavailable-id' && cleanReuse && retryCount < 3) {
        showToast('🔄 Memulihkan kode room sebelumnya...');
        setTimeout(() => {
          if (state.mode === 'host' && state.roomCode === code) {
            createRoom(code, retryCount + 1);
          }
        }, 2000);
        return;
      }

      showToast('Gagal membuat room, coba lagi ya! ⚠️');
      leaveRoom(true);
    });
  }

  function handleHostData(conn, msg) {
    if (!msg || !msg.type) return;

    if (msg.type === 'join_req') {
      const reqName = (msg.name || '').trim();

      if (isInGame()) {
        let rejoinIdx = state.roomPlayers.findIndex(
          (p, i) => i > 0 && p.connected === false && p.name.toLowerCase() === reqName.toLowerCase()
        );
        if (rejoinIdx === -1) {
          rejoinIdx = state.roomPlayers.findIndex((p, i) => i > 0 && p.connected === false);
        }

        if (rejoinIdx === -1) {
          conn.send({ type: 'game_in_progress' });
          setTimeout(() => conn.close(), 300);
          return;
        }

        if (!state.connections.includes(conn)) state.connections.push(conn);
        state.roomPlayers[rejoinIdx].peerId = conn.peer;
        state.roomPlayers[rejoinIdx].connected = true;
        conn.send({ type: 'join_ok', slot: rejoinIdx });

        const peerIds = getActivePeerIds();
        state.roomPeerIds = peerIds;
        broadcast({ type: 'voice_peers', peerIds });
        syncVoiceCalls();

        const sendRejoinSnapshot = (tries = 0) => {
          if (isAnimating && tries < 20) {
            setTimeout(() => sendRejoinSnapshot(tries + 1), 300);
            return;
          }
          const snapshot = {
            type: 'rejoin_sync',
            boardSeed,
            themeId: currentThemeId,
            boardMode: currentBoardMode,
            levelId: currentLevelId,
            peerIds,
            prize: (document.getElementById('input-prize')?.value || '').trim(),
            playersConfig: players.map(p => ({
              name: p.name,
              charIndex: Math.max(0, CHARACTERS.findIndex(c => c.id === p.char.id))
            })),
            playersState: players.map(p => ({
              tile: p.tile,
              evoLevel: p.evoLevel || 0,
              skipTurns: p.skipTurns || 0,
              finishedRank: p.finishedRank || 0,
              stats: p.stats || { ladders: 0, snakes: 0, duels: 0, boxes: 0, rolls: 0 }
            })),
            finishOrder: [...finishOrder],
            currentPlayerIdx,
            isGameOver,
            mysteryTiles: mysteryBoxes.map(b => ({
              tile: b.tile, kind: b.kind, effect: b.effect, value: b.value
            })),
            collectedTiles: mysteryBoxes.filter(b => b.collected).map(b => b.tile)
          };
          if (conn.open) conn.send(snapshot);
        };

        sendRejoinSnapshot();
        showToast(`🔄 ${state.roomPlayers[rejoinIdx].name} masuk kembali ke permainan!`);
        broadcast({ type: 'player_rejoined', name: state.roomPlayers[rejoinIdx].name });
        sfx.playClick();
        return;
      }

      if (!state.connections.includes(conn)) state.connections.push(conn);
      const slot = state.roomPlayers.length;
      state.roomPlayers.push({
        peerId: conn.peer,
        name: reqName || `Pemain ${slot + 1}`,
        charIndex: Number.isInteger(msg.charIndex) ? msg.charIndex : (slot % CHARACTERS.length),
        connected: true
      });
      conn.send({ type: 'join_ok', slot });
      showToast(`🎉 ${state.roomPlayers[slot].name} bergabung ke room!`);
      sfx.playClick();
      broadcastLobby();
    } else if (msg.type === 'update_profile') {
      const p = state.roomPlayers.find(pl => pl.peerId === conn.peer);
      if (p) {
        p.name = (msg.name || '').trim() || p.name;
        if (Number.isInteger(msg.charIndex)) p.charIndex = msg.charIndex;
        broadcastLobby();
      }
    } else if (msg.type === 'roll_req') {
      if (isGameOver) return;
      if (isAnimating) {
        state.pendingRollSlot = msg.slot;
        return;
      }
      if (msg.slot !== currentPlayerIdx) {
        sendTurnSyncTo(conn);
        return;
      }
      state.pendingRollSlot = null;
      executeHostRoll();
    } else if (msg.type === 'emote') {
      state.connections.forEach(c => {
        if (c !== conn && c.open) {
          try { c.send(msg); } catch (e) {}
        }
      });
      if (typeof spawnPlayerEmote === 'function') spawnPlayerEmote(msg.slot, msg.emoji);
    }
  }

  function joinRoom(rawCode) {
    if (typeof Peer === 'undefined') {
      showToast('Library PeerJS belum termuat, cek koneksi internet! 🌐');
      return;
    }
    const code = (rawCode || '').trim().toUpperCase();
    if (code.length < 4) {
      showToast('Masukkan 5 huruf kode room dulu ya! 🔑');
      return;
    }

    leaveRoom(true);
    state.roomCode = code;
    state.mode = 'guest';
    showToast(`Menyambung ke room ${code}... ⏳`);

    let joinedOk = false;
    const connectTimeout = setTimeout(() => {
      if (!joinedOk && state.mode === 'guest') {
        showToast('⏱️ Waktu habis! Pastikan HP Host buka tab game & jaringan tidak memblokir P2P.');
        leaveRoom(true);
      }
    }, 12000);

    state.peer = new Peer(PEER_CONFIG);
    setupVoicePeerListeners(state.peer);

    state.peer.on('open', () => {
      const conn = state.peer.connect(PEER_PREFIX + code);
      state.hostConn = conn;

      conn.on('open', () => {
        conn.send({
          type: 'join_req',
          name: (state.myName || '').trim() || 'Tamu',
          charIndex: state.myCharIndex
        });
      });

      conn.on('data', (msg) => {
        if (msg && msg.type === 'join_ok') {
          joinedOk = true;
          clearTimeout(connectTimeout);
        }
        handleGuestData(msg);
      });

      conn.on('close', () => {
        clearTimeout(connectTimeout);
        if (state.mode === 'guest') {
          showToast('🔌 Koneksi ke Host terputus / Room ditutup!');
          leaveRoom(true);
          if (!document.getElementById('game-hud').classList.contains('hidden')) {
            returnToHome();
          }
        }
      });

      conn.on('error', () => {
        clearTimeout(connectTimeout);
        showToast('Gagal terhubung ke Host. Coba pakai jaringan yang sama! ❌');
        leaveRoom(true);
      });
    });

    state.peer.on('error', (err) => {
      clearTimeout(connectTimeout);
      const msg = err && err.type === 'peer-unavailable'
        ? 'Room tidak ditemukan! Pastikan HP Host sedang membuka tab game. ❌'
        : `Koneksi gagal (${err?.type || 'jaringan'}). Coba lagi ya! ❌`;
      showToast(msg);
      leaveRoom(true);
    });
  }

  function handleGuestData(msg) {
    if (!msg || !msg.type) return;

    if (msg.type === 'room_full') {
      showToast('Room sudah penuh (maksimal 5 pemain)! 😅');
      leaveRoom(true);
    } else if (msg.type === 'kicked') {
      showToast('👢 Kamu dikeluarkan dari room oleh Host!');
      leaveRoom(true);
      if (typeof returnToHome === 'function') returnToHome(false);
    } else if (msg.type === 'player_kicked_sync') {
      if (msg.kickedName) showToast(`👢 ${msg.kickedName} dikeluarkan dari room oleh Host.`);
      if (Array.isArray(msg.peerIds)) {
        state.roomPeerIds = msg.peerIds;
        syncVoiceCalls();
      }
      if (Array.isArray(msg.playersConfig) && Array.isArray(players)) {
        const kickedIdx = players.findIndex((p, i) => !msg.playersConfig[i] || msg.playersConfig[i].name !== p.name);
        if (kickedIdx !== -1) {
          if (players[kickedIdx].mesh && typeof scene !== 'undefined') scene.remove(players[kickedIdx].mesh);
          players.splice(kickedIdx, 1);
          if (kickedIdx < state.mySlot) state.mySlot = Math.max(0, state.mySlot - 1);
          players.forEach((p, idx) => { p.id = idx; });
        }
      }
      if (!isAnimating && Array.isArray(msg.playersState)) {
        msg.playersState.forEach((ps, idx) => {
          if (players[idx]) {
            players[idx].tile = ps.tile;
            players[idx].evoLevel = ps.evoLevel || 0;
            players[idx].skipTurns = ps.skipTurns || 0;
            players[idx].finishedRank = ps.finishedRank || 0;
            if (ps.stats) players[idx].stats = { ...ps.stats };
            if (players[idx].mesh) players[idx].mesh.position.copy(getPlayerSlotPosition(ps.tile, idx));
          }
        });
        if (Array.isArray(msg.finishOrder)) finishOrder = [...msg.finishOrder];
        if (Number.isInteger(msg.currentPlayerIdx)) currentPlayerIdx = msg.currentPlayerIdx;
        isGameOver = !!msg.isGameOver;
        if (typeof updateHUD === 'function') updateHUD();
      }
    } else if (msg.type === 'game_in_progress') {
      showToast('Permainan sedang berlangsung & tidak ada slot kosong! ⏳');
      leaveRoom(true);
    } else if (msg.type === 'join_ok') {
      state.mySlot = msg.slot;
      showToast(`✅ Berhasil masuk Room ${state.roomCode}!`);
      sfx.playClick();
      renderMabarUI();
    } else if (msg.type === 'lobby_state') {
      if (Number.isInteger(msg.yourSlot)) state.mySlot = msg.yourSlot;
      state.roomPlayers = msg.players || [];
      if (Array.isArray(msg.peerIds)) {
        state.roomPeerIds = msg.peerIds;
        syncVoiceCalls();
      }
      const infoEl = document.getElementById('mabar-lobby-info');
      if (infoEl && msg.info) infoEl.textContent = msg.info;
      renderMabarUI();
    } else if (msg.type === 'voice_peers') {
      if (Array.isArray(msg.peerIds)) {
        state.roomPeerIds = msg.peerIds;
        syncVoiceCalls();
      }
    } else if (msg.type === 'start_game' || msg.type === 'rejoin_sync') {
      if (Number.isInteger(msg.yourSlot)) state.mySlot = msg.yourSlot;
      if (Array.isArray(msg.peerIds)) {
        state.roomPeerIds = msg.peerIds;
        syncVoiceCalls();
      }
      startGame(msg);
      updateVoiceUI();
      if (msg.type === 'rejoin_sync') {
        showToast('🔄 Berhasil kembali ke permainan!');
      }
    } else if (msg.type === 'player_rejoined') {
      showToast(`🔄 ${msg.name} kembali bergabung ke permainan!`);
    } else if (msg.type === 'roll_exec') {
      clearTimeout(state.rollRetryTimer);
      if (Number.isInteger(msg.slot) && !isAnimating) {
        currentPlayerIdx = msg.slot;
      }
      handleRollDice({ d1: msg.d1, d2: msg.d2 });
    } else if (msg.type === 'turn_sync') {
      clearTimeout(state.rollRetryTimer);
      if (!isAnimating && Array.isArray(msg.playersState)) {
        msg.playersState.forEach((ps, idx) => {
          if (players[idx]) {
            players[idx].tile = ps.tile;
            players[idx].evoLevel = ps.evoLevel || 0;
            players[idx].skipTurns = ps.skipTurns || 0;
            players[idx].finishedRank = ps.finishedRank || 0;
            if (ps.stats) players[idx].stats = { ...ps.stats };
            if (players[idx].mesh) players[idx].mesh.position.copy(getPlayerSlotPosition(ps.tile, idx));
          }
        });
        if (Array.isArray(msg.finishOrder)) finishOrder = [...msg.finishOrder];
        if (Number.isInteger(msg.currentPlayerIdx)) currentPlayerIdx = msg.currentPlayerIdx;
        isGameOver = !!msg.isGameOver;
        if (typeof updateHUD === 'function') {
          const nextP = players[currentPlayerIdx];
          updateHUD(nextP && isSingleDieTurn(nextP) ? '🎯 Zona 91–100: Lempar 1 Dadu!' : 'Tekan Lempar Dadu!');
        }
      }
    } else if (msg.type === 'emote') {
      if (typeof spawnPlayerEmote === 'function') spawnPlayerEmote(msg.slot, msg.emoji);
    } else if (msg.type === 'back_to_lobby') {
      if (typeof returnToHome === 'function') returnToHome(true);
      renderMabarUI();
      showToast('🏠 Host kembali ke Lobby Room! Siap atur ronde berikutnya!');
    }
  }

  function startMabarMatch() {
    if (state.mode !== 'host') return;
    state.roomPlayers = state.roomPlayers.filter((p, idx) => idx === 0 || p.connected !== false);
    if (state.roomPlayers.length < 2) {
      showToast('Minimal 2 pemain untuk mulai mabar! 👥');
      return;
    }

    const newSeed = String(Date.now() + Math.floor(Math.random() * 99999));
    boardSeed = newSeed;
    applyLevel(currentLevelId);
    const mysteryTiles = buildMysteryBoxes();
    const peerIds = getActivePeerIds();
    state.roomPeerIds = peerIds;

    const payload = {
      type: 'start_game',
      boardSeed: newSeed,
      themeId: currentThemeId,
      boardMode: currentBoardMode,
      levelId: currentLevelId,
      peerIds,
      prize: (document.getElementById('input-prize')?.value || '').trim(),
      playersConfig: state.roomPlayers.map(p => ({ name: p.name, charIndex: p.charIndex })),
      mysteryTiles
    };

    state.connections.forEach(c => {
      if (c && c.open) {
        const slotIdx = state.roomPlayers.findIndex(p => p.peerId === c.peer);
        try {
          c.send({ ...payload, yourSlot: slotIdx > 0 ? slotIdx : undefined });
        } catch (e) {}
      }
    });
    startGame(payload);
    updateVoiceUI();
    syncVoiceCalls();
  }

  function buildTurnSyncPayload() {
    return {
      type: 'turn_sync',
      currentPlayerIdx,
      isGameOver,
      finishOrder: [...finishOrder],
      playersState: players.map(p => ({
        tile: p.tile,
        evoLevel: p.evoLevel || 0,
        skipTurns: p.skipTurns || 0,
        finishedRank: p.finishedRank || 0,
        stats: p.stats || { ladders: 0, snakes: 0, duels: 0, boxes: 0, rolls: 0 }
      }))
    };
  }

  function sendTurnSyncTo(conn) {
    if (state.mode !== 'host' || !conn || !conn.open || !players.length) return;
    try { conn.send(buildTurnSyncPayload()); } catch (e) {}
  }

  function broadcastTurnSync() {
    if (state.mode !== 'host' || !players.length) return;
    broadcast(buildTurnSyncPayload());
  }

  function executeHostRoll() {
    const d1 = Math.floor(Math.random() * 6) + 1;
    const d2 = Math.floor(Math.random() * 6) + 1;
    broadcast({ type: 'roll_exec', slot: currentPlayerIdx, d1, d2 });
    handleRollDice({ d1, d2 });
  }

  function requestRoll() {
    if (isAnimating || isGameOver) return;
    resumeAllRemoteAudios();
    if (currentPlayerIdx !== state.mySlot) {
      const curName = players[currentPlayerIdx]?.name || 'lawan';
      showToast(`⏳ Sabar ya, sekarang giliran ${curName}!`);
      return;
    }
    if (state.mode === 'host') {
      executeHostRoll();
    } else if (state.mode === 'guest') {
      if (!state.hostConn || !state.hostConn.open) {
        showToast('🔄 Koneksi ke Host terputus, menyambung ulang...');
        if (state.roomCode) joinRoom(state.roomCode);
        return;
      }
      const rb = document.getElementById('btn-roll');
      if (rb) rb.disabled = true;
      state.hostConn.send({ type: 'roll_req', slot: state.mySlot });

      clearTimeout(state.rollRetryTimer);
      state.rollRetryTimer = setTimeout(() => {
        if (state.mode === 'guest' && !isAnimating && !isGameOver && currentPlayerIdx === state.mySlot) {
          if (state.hostConn && state.hostConn.open) {
            state.hostConn.send({ type: 'roll_req', slot: state.mySlot });
          }
          if (rb) rb.disabled = false;
        }
      }, 3000);
    }
  }

  function onTurnFinished() {
    if (state.mode !== 'host' || isAnimating || isGameOver) return;
    if (state.pendingRollSlot !== null) {
      const queuedSlot = state.pendingRollSlot;
      state.pendingRollSlot = null;
      if (queuedSlot === currentPlayerIdx) {
        setTimeout(() => {
          if (state.mode === 'host' && !isAnimating && !isGameOver && currentPlayerIdx === queuedSlot) {
            executeHostRoll();
          }
        }, 350);
        return;
      }
    }
    broadcastTurnSync();
    checkDisconnectedTurn();
  }

  function checkDisconnectedTurn() {
    if (state.mode !== 'host' || isAnimating || isGameOver) return;
    const rp = state.roomPlayers[currentPlayerIdx];
    if (rp && rp.connected === false) {
      setTimeout(() => {
        if (state.mode === 'host' && !isAnimating && !isGameOver && state.roomPlayers[currentPlayerIdx]?.connected === false) {
          showToast(`🤖 Bot melempar dadu untuk ${rp.name}...`);
          executeHostRoll();
        }
      }, 1200);
    }
  }

  function sendEmote(emoji) {
    if (!isActive()) return;
    const payload = { type: 'emote', slot: state.mySlot, emoji };
    if (typeof spawnPlayerEmote === 'function') spawnPlayerEmote(state.mySlot, emoji);
    if (state.mode === 'host') {
      broadcast(payload);
    } else if (state.mode === 'guest' && state.hostConn && state.hostConn.open) {
      state.hostConn.send(payload);
    }
  }

  function playAgain() {
    if (state.mode === 'host') {
      startMabarMatch();
    } else {
      showToast('⏳ Menunggu Host menekan Main Lagi...');
    }
  }

  function backToLobby() {
    if (state.mode === 'host') {
      state.roomPlayers = state.roomPlayers.filter((p, idx) => idx === 0 || p.connected !== false);
      broadcast({ type: 'back_to_lobby' });
      if (typeof returnToHome === 'function') returnToHome(true);
      broadcastLobby();
    } else {
      leaveRoom(false);
      if (typeof returnToHome === 'function') returnToHome(false);
    }
  }

  function updateMyProfile(name, charIndex) {
    if (typeof name === 'string') {
      state.myName = name;
      try { localStorage.setItem('ut3d_mabar_name', name); } catch (e) {}
    }
    if (Number.isInteger(charIndex)) {
      state.myCharIndex = charIndex;
      try { localStorage.setItem('ut3d_mabar_char', String(charIndex)); } catch (e) {}
    }

    if (state.mode === 'host' && state.roomPlayers[0]) {
      state.roomPlayers[0].name = (state.myName || '').trim() || 'Host';
      state.roomPlayers[0].charIndex = state.myCharIndex;
      broadcastLobby();
    } else if (state.mode === 'guest' && state.hostConn && state.hostConn.open) {
      state.hostConn.send({ type: 'update_profile', name: state.myName, charIndex: state.myCharIndex });
    }
    renderMabarUI();
  }

  function kickPlayer(slotIdx) {
    if (state.mode !== 'host') return;
    if (!Number.isInteger(slotIdx) || slotIdx <= 0 || slotIdx >= state.roomPlayers.length) return;

    const target = state.roomPlayers[slotIdx];
    const targetName = target ? target.name : `Pemain ${slotIdx + 1}`;

    const conn = state.connections.find(c => c && c.peer === target?.peerId);
    if (conn) {
      try {
        if (conn.open) conn.send({ type: 'kicked' });
        setTimeout(() => { try { conn.close(); } catch (e) {} }, 200);
      } catch (e) {}
      state.connections = state.connections.filter(c => c !== conn);
    }
    if (target?.peerId) cleanupVoicePeer(target.peerId);

    state.roomPlayers.splice(slotIdx, 1);
    const peerIds = getActivePeerIds();
    state.roomPeerIds = peerIds;
    showToast(`👢 ${targetName} dikeluarkan dari room!`);
    sfx.playClick();

    if (isInGame() && Array.isArray(players) && players[slotIdx]) {
      if (players[slotIdx].mesh && typeof scene !== 'undefined') {
        scene.remove(players[slotIdx].mesh);
      }
      players.splice(slotIdx, 1);
      players.forEach((p, idx) => {
        p.id = idx;
        if (p.mesh && typeof getPlayerSlotPosition === 'function') {
          p.mesh.position.copy(getPlayerSlotPosition(p.tile, idx));
        }
      });

      if (currentPlayerIdx >= players.length) currentPlayerIdx = 0;
      const activeIds = new Set(players.map(p => p.id));
      finishOrder = finishOrder.filter(id => activeIds.has(id));
      if (typeof updateHUD === 'function') updateHUD();

      const updatedConfig = state.roomPlayers.map(p => ({ name: p.name, charIndex: p.charIndex }));
      broadcast({
        type: 'player_kicked_sync',
        kickedName: targetName,
        peerIds,
        playersConfig: updatedConfig,
        ...buildTurnSyncPayload()
      });
    }

    broadcastLobby();
  }

  function leaveRoom(silent = false, clearSaved = true) {
    if (clearSaved) {
      try { sessionStorage.removeItem('ut3d_active_host_room'); } catch (e) {}
    }
    cleanupAllVoice();
    state.connections.forEach(c => { try { c.close(); } catch (e) {} });
    state.connections = [];
    if (state.hostConn) { try { state.hostConn.close(); } catch (e) {} state.hostConn = null; }
    if (state.peer) { try { state.peer.destroy(); } catch (e) {} state.peer = null; }
    state.pendingRollSlot = null;
    clearTimeout(state.rollRetryTimer);
    state.mode = 'offline';
    state.roomCode = '';
    state.roomPlayers = [];
    state.mySlot = 0;
    renderMabarUI();
    if (!silent) showToast('Keluar dari room mabar.');
  }

  function bindMabarUI() {
    const inpName = document.getElementById('mabar-my-name');
    if (inpName) {
      inpName.value = state.myName;
      inpName.oninput = (e) => updateMyProfile(e.target.value, null);
    }

    const openMabarPicker = () => {
      window.isPickingMabarChar = true;
      sfx.playClick();
      pickerCharIdx = state.myCharIndex;
      previewEvolved = false;
      isCharPickerOpen = true;
      document.getElementById('char-picker-modal').classList.remove('hidden');
      requestAnimationFrame(() => {
        updateCharPickerDisplay();
        document.getElementById('char-picker-title').textContent = 'Pilih Karakter Mabar Kamu';
      });
    };

    const avBtn = document.getElementById('mabar-my-avatar');
    const pickBtn = document.getElementById('btn-mabar-pick-char');
    if (avBtn) avBtn.onclick = openMabarPicker;
    if (pickBtn) pickBtn.onclick = openMabarPicker;

    const btnHudMic = document.getElementById('btn-mabar-mic');
    const btnLobbyMic = document.getElementById('btn-lobby-mic');
    if (btnHudMic) btnHudMic.onclick = () => { sfx.playClick(); toggleMic(); };
    if (btnLobbyMic) btnLobbyMic.onclick = () => { sfx.playClick(); toggleMic(); };

    const btnHost = document.getElementById('btn-mabar-host');
    if (btnHost) btnHost.onclick = () => { sfx.playClick(); createRoom(); };

    const btnJoin = document.getElementById('btn-mabar-join');
    if (btnJoin) btnJoin.onclick = () => {
      sfx.playClick();
      joinRoom(document.getElementById('mabar-join-code')?.value);
    };

    const btnCopy = document.getElementById('btn-mabar-copy');
    if (btnCopy) btnCopy.onclick = () => {
      if (!state.roomCode) return;
      navigator.clipboard?.writeText(state.roomCode).catch(() => {});
      showToast(`Kode Room ${state.roomCode} disalin! 📋`);
    };

    const btnWa = document.getElementById('btn-mabar-wa');
    if (btnWa) btnWa.onclick = () => {
      if (!state.roomCode) return;
      sfx.playClick();
      const baseUrl = location.origin + location.pathname;
      const inviteLink = `${baseUrl}?room=${state.roomCode}`;
      const infoTxt = document.getElementById('mabar-lobby-info')?.textContent || '';
      const msg = [
        `🎲 Yuk Mabar *Ular Tangga 3D*!`,
        infoTxt ? `🌍 ${infoTxt}` : null,
        `🔑 Kode Room: *${state.roomCode}*`,
        ``,
        `📌 *Cara Masuk Room:*`,
        `1. Klik link di bawah ini`,
        `2. Tulis namamu & pilih karakter 3D`,
        `3. Klik tombol *Masuk Room* (kode otomatis terisi!)`,
        ``,
        `👉 *Link Mabar:*`,
        inviteLink
      ].filter(line => line !== null).join('\n');
      window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`, '_blank');
    };

    const urlRoom = new URLSearchParams(location.search).get('room');
    if (urlRoom && urlRoom.trim().length >= 4) {
      const cleanCode = urlRoom.trim().toUpperCase().slice(0, 5);
      const joinInp = document.getElementById('mabar-join-code');
      if (joinInp) joinInp.value = cleanCode;
      if (typeof switchSetupTab === 'function') switchSetupTab('mabar');
      showToast(`🔑 Kode Room ${cleanCode} siap! Tulis namamu lalu klik Masuk Room!`);
    } else {
      let savedHostRoom = '';
      try { savedHostRoom = sessionStorage.getItem('ut3d_active_host_room') || ''; } catch (e) {}
      if (savedHostRoom && savedHostRoom.length >= 4) {
        if (typeof switchSetupTab === 'function') switchSetupTab('mabar');
        createRoom(savedHostRoom);
      }
    }

    const btnStart = document.getElementById('btn-mabar-start');
    if (btnStart) btnStart.onclick = () => { sfx.playClick(); startMabarMatch(); };

    const btnLeave = document.getElementById('btn-mabar-leave');
    if (btnLeave) btnLeave.onclick = () => { sfx.playClick(); leaveRoom(false); };

    renderMabarUI();
  }

  window.addEventListener('load', bindMabarUI);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && isActive()) {
      resumeAllRemoteAudios();
      if (state.peer && state.peer.disconnected && !state.peer.destroyed) {
        state.peer.reconnect();
        showToast('🔄 Menyambungkan ulang room mabar...');
      } else if (state.mode === 'host' && state.roomCode && (!state.peer || state.peer.destroyed)) {
        createRoom(state.roomCode);
      } else if (state.mode === 'guest' && state.roomCode && (!state.hostConn || !state.hostConn.open)) {
        joinRoom(state.roomCode);
      }
    }
  });

  window.Mabar = {
    isActive,
    get mySlot() { return state.mySlot; },
    get mode() { return state.mode; },
    toggleMic,
    requestRoll,
    sendEmote,
    playAgain,
    backToLobby,
    kickPlayer,
    leaveRoom,
    broadcastLobby,
    updateMyProfile,
    checkDisconnectedTurn,
    onTurnFinished
  };
})();
