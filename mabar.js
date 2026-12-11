// =========================================================================
// MABAR ONLINE JARAK JAUH (FIREBASE REALTIME DATABASE + CHAT DALAM GAME)
// =========================================================================
(function () {
  const firebaseConfig = {
    apiKey: "AIzaSyBaNsGjk57KN-WWzCru0Sj8R_LGPET-8G0",
    authDomain: "ular-tangga-3d-a454f.firebaseapp.com",
    databaseURL: "https://ular-tangga-3d-a454f-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId: "ular-tangga-3d-a454f",
    storageBucket: "ular-tangga-3d-a454f.firebasestorage.app",
    messagingSenderId: "920257666807",
    appId: "1:920257666807:web:7bc1e838cd9e9916a63df2"
  };

  let fbDb = null;
  try {
    if (typeof firebase !== 'undefined') {
      if (!firebase.apps.length) firebase.initializeApp(firebaseConfig);
      fbDb = firebase.database();
    }
  } catch (e) {
    console.error('Firebase init error:', e);
  }

  const myClientId = (() => {
    try {
      let id = sessionStorage.getItem('ut3d_client_id');
      if (!id) {
        id = 'c_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
        sessionStorage.setItem('ut3d_client_id', id);
      }
      return id;
    } catch (e) {
      return 'c_' + Math.random().toString(36).slice(2, 10);
    }
  })();

  const state = {
    mode: 'offline', // 'offline' | 'host' | 'guest'
    roomCode: '',
    mySlot: 0,
    myName: (() => {
      const saved = localStorage.getItem('ut3d_mabar_name');
      return (!saved || saved === 'Pemain') ? '' : saved;
    })(),
    myCharIndex: Number(localStorage.getItem('ut3d_mabar_char') || 30),
    roomPlayers: [], // [{ clientId, name, charIndex, connected }]
    activeMatchId: null,
    seenEvents: new Set(),
    seenChats: new Set(),
    chatOpen: false,
    unreadChat: 0,
    pendingRollSlot: null,
    rollRetryTimer: null,
    // Firebase listeners
    roomRef: null,
    actionsRef: null,
    eventsRef: null,
    chatRef: null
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

  function normalizePlayers(raw) {
    if (!raw) return [];
    if (Array.isArray(raw)) return raw.filter(Boolean);
    return Object.keys(raw)
      .sort((a, b) => Number(a) - Number(b))
      .map(k => raw[k])
      .filter(Boolean);
  }

  function getLobbyInfoText() {
    const th = THEMES[currentThemeId] || THEMES.balap;
    const lv = LEVELS[currentLevelId] || LEVELS.mudah;
    return `${currentBoardMode === 'klasik' ? '🟩 Klasik' : '🎢 Petualangan'} • ${th.icon} ${th.name} • ${lv.icon} Lv.${lv.num}`;
  }

  // =========================================================================
  // CHAT TEKS DI DALAM GAME
  // =========================================================================
  function updateChatUI() {
    const active = isActive();
    const btn = document.getElementById('btn-mabar-chat');
    const panel = document.getElementById('mabar-chat-panel');
    const badge = document.getElementById('mabar-chat-badge');

    if (btn) btn.classList.toggle('hidden', !active);
    if (panel) panel.classList.toggle('hidden', !active || !state.chatOpen);

    if (badge) {
      if (active && !state.chatOpen && state.unreadChat > 0) {
        badge.textContent = state.unreadChat > 9 ? '9+' : String(state.unreadChat);
        badge.classList.remove('hidden');
      } else {
        badge.classList.add('hidden');
      }
    }
  }

  function appendChatMessage(senderName, text, isMine) {
    const box = document.getElementById('mabar-chat-messages');
    if (!box) return;
    const item = document.createElement('div');
    item.className = `px-2.5 py-1.5 rounded-xl break-words leading-snug ${
      isMine ? 'bg-sky-600/85 text-white ml-4' : 'bg-white/10 text-slate-100 mr-4'
    }`;

    const nameSpan = document.createElement('div');
    nameSpan.className = `text-[10px] font-black mb-0.5 ${isMine ? 'text-amber-200' : 'text-sky-300'}`;
    nameSpan.textContent = isMine ? `${senderName} (Kamu)` : senderName;

    const bodySpan = document.createElement('div');
    bodySpan.className = 'font-bold text-xs';
    bodySpan.textContent = text;

    item.append(nameSpan, bodySpan);
    box.appendChild(item);
    box.scrollTop = box.scrollHeight;
  }

  function clearChatBox() {
    state.seenChats.clear();
    state.unreadChat = 0;
    state.chatOpen = false;
    const box = document.getElementById('mabar-chat-messages');
    if (box) box.innerHTML = '';
    updateChatUI();
  }

  function sendChatText(rawText) {
    if (!isActive() || !fbDb || !state.roomCode) return;
    const clean = (rawText || '').trim().slice(0, 120);
    if (!clean) return;
    const senderName = (state.myName || '').trim() || state.roomPlayers[state.mySlot]?.name || (state.mode === 'host' ? 'Host' : 'Tamu');
    fbDb.ref(`rooms/${state.roomCode}/chat`).push({
      senderId: myClientId,
      senderName,
      text: clean,
      ts: Date.now()
    });
  }

  function attachChatListener(code) {
    if (state.chatRef) { try { state.chatRef.off(); } catch (e) {} }
    state.chatRef = fbDb.ref(`rooms/${code}/chat`);
    state.chatRef.on('child_added', (snap) => {
      const m = snap.val();
      if (!m || !m.text || state.seenChats.has(snap.key)) return;
      state.seenChats.add(snap.key);
      const isMine = m.senderId === myClientId;
      appendChatMessage(m.senderName || 'Pemain', m.text, isMine);
      if (!isMine && !state.chatOpen) {
        state.unreadChat++;
        updateChatUI();
        if (isInGame()) showToast(`💬 ${m.senderName}: ${m.text}`);
      }
    });
  }

  // =========================================================================
  // FIREBASE REALTIME DATABASE — LOBBY, ROOM & GAME SYNC
  // =========================================================================
  function detachFirebaseListeners() {
    if (state.roomRef) { try { state.roomRef.off(); } catch (e) {} state.roomRef = null; }
    if (state.actionsRef) { try { state.actionsRef.off(); } catch (e) {} state.actionsRef = null; }
    if (state.eventsRef) { try { state.eventsRef.off(); } catch (e) {} state.eventsRef = null; }
    if (state.chatRef) { try { state.chatRef.off(); } catch (e) {} state.chatRef = null; }
  }

  function broadcastLobby() {
    if (state.mode !== 'host' || !fbDb || !state.roomCode) return;
    const info = getLobbyInfoText();
    const playersObj = {};
    state.roomPlayers.forEach((p, idx) => { playersObj[idx] = p; });
    fbDb.ref(`rooms/${state.roomCode}`).update({
      info,
      players: playersObj,
      updatedAt: firebase.database.ServerValue.TIMESTAMP
    }).catch(() => {});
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
    updateChatUI();

    if (!active) return;

    if (codeDisplay) codeDisplay.textContent = state.roomCode || '-----';
    if (roleBadge) {
      roleBadge.textContent = state.mode === 'host' ? '👑 HOST ROOM' : '🎮 TAMU';
      roleBadge.className = `text-[11px] font-black px-2.5 py-0.5 rounded-full ${
        state.mode === 'host' ? 'bg-amber-200 text-amber-950' : 'bg-sky-200 text-sky-950'
      }`;
    }

    if (state.mode === 'host' && infoEl) {
      infoEl.textContent = getLobbyInfoText();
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

  function attachSharedEventsListener(code) {
    if (state.eventsRef) { try { state.eventsRef.off(); } catch (e) {} }
    state.eventsRef = fbDb.ref(`rooms/${code}/events`);
    state.eventsRef.on('child_added', (snap) => {
      const ev = snap.val();
      if (!ev || state.seenEvents.has(snap.key)) return;
      state.seenEvents.add(snap.key);

      if (ev.type === 'emote') {
        if (ev.senderId !== myClientId && typeof spawnPlayerEmote === 'function') {
          spawnPlayerEmote(ev.slot, ev.emoji);
        }
        return;
      }

      if (state.mode === 'host') return;
      if (ev.matchId && state.activeMatchId && ev.matchId !== state.activeMatchId) return;

      if (ev.type === 'roll_exec') {
        clearTimeout(state.rollRetryTimer);
        if (Number.isInteger(ev.slot) && !isAnimating) {
          currentPlayerIdx = ev.slot;
        }
        handleRollDice({ d1: ev.d1, d2: ev.d2 });
      } else if (ev.type === 'turn_sync') {
        clearTimeout(state.rollRetryTimer);
        if (!isAnimating && Array.isArray(ev.playersState)) {
          ev.playersState.forEach((ps, idx) => {
            if (players[idx]) {
              players[idx].tile = ps.tile;
              players[idx].evoLevel = ps.evoLevel || 0;
              players[idx].skipTurns = ps.skipTurns || 0;
              players[idx].finishedRank = ps.finishedRank || 0;
              if (ps.stats) players[idx].stats = { ...ps.stats };
              if (players[idx].mesh) players[idx].mesh.position.copy(getPlayerSlotPosition(ps.tile, idx));
            }
          });
          if (Array.isArray(ev.finishOrder)) finishOrder = [...ev.finishOrder];
          if (Number.isInteger(ev.currentPlayerIdx)) currentPlayerIdx = ev.currentPlayerIdx;
          isGameOver = !!ev.isGameOver;
          if (typeof updateHUD === 'function') {
            const nextP = players[currentPlayerIdx];
            updateHUD(nextP && isSingleDieTurn(nextP) ? '🎯 Zona 91–100: Lempar 1 Dadu!' : 'Tekan Lempar Dadu!');
          }
        }
      } else if (ev.type === 'player_kicked') {
        if (ev.kickedClientId === myClientId) {
          showToast('👢 Kamu dikeluarkan dari room oleh Host!');
          leaveRoom(true);
          if (typeof returnToHome === 'function') returnToHome(false);
        } else if (ev.kickedName) {
          showToast(`👢 ${ev.kickedName} dikeluarkan dari room oleh Host.`);
          if (Array.isArray(ev.playersConfig) && Array.isArray(players)) {
            const kickedIdx = players.findIndex((p, i) => !ev.playersConfig[i] || ev.playersConfig[i].name !== p.name);
            if (kickedIdx !== -1) {
              if (players[kickedIdx].mesh && typeof scene !== 'undefined') scene.remove(players[kickedIdx].mesh);
              players.splice(kickedIdx, 1);
              if (kickedIdx < state.mySlot) state.mySlot = Math.max(0, state.mySlot - 1);
              players.forEach((p, idx) => { p.id = idx; });
            }
          }
          if (!isAnimating && Array.isArray(ev.playersState)) {
            ev.playersState.forEach((ps, idx) => {
              if (players[idx]) {
                players[idx].tile = ps.tile;
                players[idx].evoLevel = ps.evoLevel || 0;
                players[idx].skipTurns = ps.skipTurns || 0;
                players[idx].finishedRank = ps.finishedRank || 0;
                if (ps.stats) players[idx].stats = { ...ps.stats };
                if (players[idx].mesh) players[idx].mesh.position.copy(getPlayerSlotPosition(ps.tile, idx));
              }
            });
            if (Array.isArray(ev.finishOrder)) finishOrder = [...ev.finishOrder];
            if (Number.isInteger(ev.currentPlayerIdx)) currentPlayerIdx = ev.currentPlayerIdx;
            isGameOver = !!ev.isGameOver;
            if (typeof updateHUD === 'function') updateHUD();
          }
        }
      }
    });
  }

  async function createRoom(reuseCode = null) {
    if (!fbDb) {
      showToast('Firebase belum siap, cek koneksi internet! 🌐');
      return;
    }

    const cleanReuse = (reuseCode || '').trim().toUpperCase();
    leaveRoom(true, false);

    let code = cleanReuse;
    if (!code) {
      for (let attempt = 0; attempt < 5; attempt++) {
        const cand = genRoomCode();
        const check = await fbDb.ref(`rooms/${cand}`).once('value');
        if (!check.exists()) { code = cand; break; }
      }
      if (!code) code = genRoomCode();
    }

    state.roomCode = code;
    state.mode = 'host';
    state.mySlot = 0;
    state.seenEvents.clear();

    const hostPlayer = {
      clientId: myClientId,
      name: (state.myName || '').trim() || 'Host',
      charIndex: state.myCharIndex,
      connected: true
    };

    try { sessionStorage.setItem('ut3d_active_host_room', code); } catch (e) {}
    showToast(cleanReuse ? `Menyambungkan Room ${code}... ⏳` : 'Membuat room online... ⏳');

    const roomRef = fbDb.ref(`rooms/${code}`);
    state.roomRef = roomRef;

    if (cleanReuse) {
      const snap = await roomRef.once('value');
      if (snap.exists() && snap.val().hostClientId === myClientId) {
        const existingList = normalizePlayers(snap.val().players);
        existingList[0] = hostPlayer;
        const pObj = {};
        existingList.forEach((p, i) => { pObj[i] = p; });
        await roomRef.update({
          players: pObj,
          info: getLobbyInfoText(),
          updatedAt: firebase.database.ServerValue.TIMESTAMP
        });
      } else {
        await roomRef.set({
          hostClientId: myClientId,
          status: 'lobby',
          info: getLobbyInfoText(),
          players: { 0: hostPlayer },
          createdAt: firebase.database.ServerValue.TIMESTAMP,
          updatedAt: firebase.database.ServerValue.TIMESTAMP
        });
      }
    } else {
      await roomRef.set({
        hostClientId: myClientId,
        status: 'lobby',
        info: getLobbyInfoText(),
        players: { 0: hostPlayer },
        createdAt: firebase.database.ServerValue.TIMESTAMP,
        updatedAt: firebase.database.ServerValue.TIMESTAMP
      });
    }

    roomRef.child('players/0/connected').onDisconnect().set(false);
    attachChatListener(code);

    roomRef.child('players').on('value', (snap) => {
      if (state.mode !== 'host') return;
      const prevPlayers = [...state.roomPlayers];
      const nextList = normalizePlayers(snap.val());
      if (!nextList.length) return;

      state.roomPlayers = nextList;

      if (isInGame()) {
        nextList.forEach((p, idx) => {
          if (idx > 0 && p.connected === false && prevPlayers[idx] && prevPlayers[idx].connected !== false) {
            showToast(`⚠️ ${p.name} terputus (diambil alih Bot)`);
            checkDisconnectedTurn();
          }
        });
      }

      renderMabarUI();
    });

    state.actionsRef = roomRef.child('actions');
    state.actionsRef.on('child_added', (snap) => {
      if (state.mode !== 'host') return;
      const msg = snap.val();
      snap.ref.remove().catch(() => {});
      if (!msg || !msg.type) return;

      if (msg.type === 'join_req') {
        handleHostJoinRequest(msg);
      } else if (msg.type === 'roll_req') {
        if (isGameOver) return;
        if (isAnimating) {
          state.pendingRollSlot = msg.slot;
          return;
        }
        if (msg.slot !== currentPlayerIdx) {
          broadcastTurnSync();
          return;
        }
        state.pendingRollSlot = null;
        executeHostRoll();
      }
    });

    attachSharedEventsListener(code);
    showToast(`✅ Room ${code} aktif! Kirim ke WA atau bagikan kodenya! 🎉`);
    renderMabarUI();
  }

  function handleHostJoinRequest(msg) {
    if (!fbDb || !state.roomCode) return;
    const reqName = (msg.name || '').trim();
    const list = [...state.roomPlayers];

    const alreadyIdx = list.findIndex(p => p.clientId === msg.clientId);
    if (alreadyIdx !== -1) {
      list[alreadyIdx].connected = true;
      fbDb.ref(`rooms/${state.roomCode}/players/${alreadyIdx}`).set(list[alreadyIdx]);
      return;
    }

    if (isInGame()) {
      let rejoinIdx = list.findIndex(
        (p, i) => i > 0 && p.connected === false && p.name.toLowerCase() === reqName.toLowerCase()
      );
      if (rejoinIdx === -1) {
        rejoinIdx = list.findIndex((p, i) => i > 0 && p.connected === false);
      }
      if (rejoinIdx === -1) return;

      list[rejoinIdx].clientId = msg.clientId;
      list[rejoinIdx].connected = true;
      fbDb.ref(`rooms/${state.roomCode}/players/${rejoinIdx}`).set(list[rejoinIdx]);
      broadcastTurnSync();
      showToast(`🔄 ${list[rejoinIdx].name} masuk kembali ke permainan!`);
      sfx.playClick();
      return;
    }

    if (list.length >= 5) return;

    const slot = list.length;
    const newPlayer = {
      clientId: msg.clientId,
      name: reqName || `Pemain ${slot + 1}`,
      charIndex: Number.isInteger(msg.charIndex) ? msg.charIndex : (slot % CHARACTERS.length),
      connected: true
    };
    fbDb.ref(`rooms/${state.roomCode}/players/${slot}`).set(newPlayer);
    showToast(`🎉 ${newPlayer.name} bergabung ke room!`);
    sfx.playClick();
  }

  async function joinRoom(rawCode) {
    if (!fbDb) {
      showToast('Firebase belum siap, cek koneksi internet! 🌐');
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
    state.seenEvents.clear();
    showToast(`Mencari Room ${code}... ⏳`);

    const roomRef = fbDb.ref(`rooms/${code}`);
    const initSnap = await roomRef.once('value');
    if (!initSnap.exists()) {
      showToast('Room tidak ditemukan! Pastikan kode 5 hurufnya benar. ❌');
      leaveRoom(true);
      return;
    }

    const initRoom = initSnap.val();
    const initPlayers = normalizePlayers(initRoom.players);
    const hasEmptySlot = initPlayers.length < 5 || initPlayers.some((p, i) => i > 0 && p.connected === false);
    if (!hasEmptySlot && !initPlayers.some(p => p.clientId === myClientId)) {
      showToast('Room sudah penuh (maksimal 5 pemain)! 😅');
      leaveRoom(true);
      return;
    }

    state.roomRef = roomRef;
    let joinedOk = false;

    const joinTimeout = setTimeout(() => {
      if (!joinedOk && state.mode === 'guest') {
        showToast('⏳ Host belum merespons. Pastikan HP Host membuka tab game.');
        leaveRoom(true);
      }
    }, 20000);

    roomRef.child('actions').push({
      type: 'join_req',
      clientId: myClientId,
      name: (state.myName || '').trim() || 'Tamu',
      charIndex: state.myCharIndex,
      ts: Date.now()
    });

    showToast(`Room ${code} ditemukan! Masuk ke lobby... ⏳`);
    attachChatListener(code);

    roomRef.on('value', (snap) => {
      if (state.mode !== 'guest') return;
      if (!snap.exists()) {
        clearTimeout(joinTimeout);
        showToast('🔌 Room ditutup oleh Host!');
        leaveRoom(true);
        if (isInGame()) returnToHome(false);
        return;
      }

      const room = snap.val();
      const list = normalizePlayers(room.players);
      const slot = list.findIndex(p => p.clientId === myClientId);

      if (slot !== -1) {
        if (!joinedOk) {
          joinedOk = true;
          clearTimeout(joinTimeout);
          state.mySlot = slot;
          const connRef = roomRef.child(`players/${slot}/connected`);
          connRef.onDisconnect().set(false);
          connRef.set(true);
          showToast(`✅ Berhasil masuk Room ${code}!`);
          sfx.playClick();
        } else if (state.mySlot !== slot) {
          state.mySlot = slot;
        }
      }

      state.roomPlayers = list;

      const infoEl = document.getElementById('mabar-lobby-info');
      if (infoEl && room.info) infoEl.textContent = room.info;

      if (room.status === 'playing' && room.game && joinedOk) {
        if (state.activeMatchId !== room.game.matchId) {
          const isRejoin = state.activeMatchId === null && Array.isArray(room.game.playersState) && room.game.playersState.length > 0;
          state.activeMatchId = room.game.matchId;
          attachSharedEventsListener(code);
          startGame({
            ...room.game,
            playersConfig: list.map(p => ({ name: p.name, charIndex: p.charIndex }))
          });
          updateChatUI();
          if (isRejoin) showToast('🔄 Berhasil tersambung ke permainan!');
        }
      } else if (room.status === 'lobby' && state.activeMatchId) {
        state.activeMatchId = null;
        if (state.eventsRef) { try { state.eventsRef.off(); } catch (e) {} state.eventsRef = null; }
        if (typeof returnToHome === 'function') returnToHome(true);
        showToast('🏠 Host kembali ke Lobby Room! Siap atur ronde berikutnya!');
      }

      renderMabarUI();
    });
  }

  function startMabarMatch() {
    if (state.mode !== 'host' || !fbDb || !state.roomCode) return;
    state.roomPlayers = state.roomPlayers.filter((p, idx) => idx === 0 || p.connected !== false);
    if (state.roomPlayers.length < 2) {
      showToast('Minimal 2 pemain untuk mulai mabar! 👥');
      return;
    }

    const newSeed = String(Date.now() + Math.floor(Math.random() * 99999));
    const matchId = 'm_' + Date.now();
    state.activeMatchId = matchId;
    state.seenEvents.clear();

    boardSeed = newSeed;
    applyLevel(currentLevelId);
    const mysteryTiles = buildMysteryBoxes();

    const playersObj = {};
    state.roomPlayers.forEach((p, idx) => { playersObj[idx] = p; });

    const gamePayload = {
      matchId,
      boardSeed: newSeed,
      themeId: currentThemeId,
      boardMode: currentBoardMode,
      levelId: currentLevelId,
      prize: (document.getElementById('input-prize')?.value || '').trim(),
      playersConfig: state.roomPlayers.map(p => ({ name: p.name, charIndex: p.charIndex })),
      mysteryTiles,
      currentPlayerIdx: 0,
      isGameOver: false,
      finishOrder: []
    };

    fbDb.ref(`rooms/${state.roomCode}`).update({
      status: 'playing',
      players: playersObj,
      events: null,
      actions: null,
      game: gamePayload,
      updatedAt: firebase.database.ServerValue.TIMESTAMP
    });

    startGame(gamePayload);
    updateChatUI();
  }

  function buildTurnSyncPayload() {
    return {
      matchId: state.activeMatchId,
      currentPlayerIdx,
      isGameOver,
      finishOrder: [...finishOrder],
      collectedTiles: mysteryBoxes.filter(b => b.collected).map(b => b.tile),
      playersState: players.map(p => ({
        tile: p.tile,
        evoLevel: p.evoLevel || 0,
        skipTurns: p.skipTurns || 0,
        finishedRank: p.finishedRank || 0,
        stats: p.stats || { ladders: 0, snakes: 0, duels: 0, boxes: 0, rolls: 0 }
      }))
    };
  }

  function broadcastTurnSync() {
    if (state.mode !== 'host' || !fbDb || !state.roomCode || !players.length) return;
    const syncData = buildTurnSyncPayload();
    fbDb.ref(`rooms/${state.roomCode}/game`).update(syncData).catch(() => {});
    fbDb.ref(`rooms/${state.roomCode}/events`).push({
      type: 'turn_sync',
      ...syncData
    });
  }

  function executeHostRoll() {
    if (!fbDb || !state.roomCode) return;
    const d1 = Math.floor(Math.random() * 6) + 1;
    const d2 = Math.floor(Math.random() * 6) + 1;
    fbDb.ref(`rooms/${state.roomCode}/events`).push({
      type: 'roll_exec',
      matchId: state.activeMatchId,
      slot: currentPlayerIdx,
      d1,
      d2
    });
    handleRollDice({ d1, d2 });
  }

  function requestRoll() {
    if (isAnimating || isGameOver) return;
    if (currentPlayerIdx !== state.mySlot) {
      const curName = players[currentPlayerIdx]?.name || 'lawan';
      showToast(`⏳ Sabar ya, sekarang giliran ${curName}!`);
      return;
    }
    if (state.mode === 'host') {
      executeHostRoll();
    } else if (state.mode === 'guest' && fbDb && state.roomCode) {
      const rb = document.getElementById('btn-roll');
      if (rb) rb.disabled = true;
      fbDb.ref(`rooms/${state.roomCode}/actions`).push({
        type: 'roll_req',
        slot: state.mySlot,
        clientId: myClientId,
        ts: Date.now()
      });

      clearTimeout(state.rollRetryTimer);
      state.rollRetryTimer = setTimeout(() => {
        if (state.mode === 'guest' && !isAnimating && !isGameOver && currentPlayerIdx === state.mySlot) {
          if (rb) rb.disabled = false;
        }
      }, 3500);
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
    if (!isActive() || !fbDb || !state.roomCode) return;
    if (typeof spawnPlayerEmote === 'function') spawnPlayerEmote(state.mySlot, emoji);
    fbDb.ref(`rooms/${state.roomCode}/events`).push({
      type: 'emote',
      slot: state.mySlot,
      emoji,
      senderId: myClientId
    });
  }

  function playAgain() {
    if (state.mode === 'host') {
      startMabarMatch();
    } else {
      showToast('⏳ Menunggu Host menekan Main Lagi...');
    }
  }

  function backToLobby() {
    if (state.mode === 'host' && fbDb && state.roomCode) {
      state.activeMatchId = null;
      state.seenEvents.clear();
      state.roomPlayers = state.roomPlayers.filter((p, idx) => idx === 0 || p.connected !== false);
      const playersObj = {};
      state.roomPlayers.forEach((p, idx) => { playersObj[idx] = p; });

      fbDb.ref(`rooms/${state.roomCode}`).update({
        status: 'lobby',
        players: playersObj,
        game: null,
        events: null,
        actions: null,
        updatedAt: firebase.database.ServerValue.TIMESTAMP
      });

      if (typeof returnToHome === 'function') returnToHome(true);
      renderMabarUI();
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

    const cleanName = (state.myName || '').trim() || (state.mode === 'host' ? 'Host' : 'Tamu');
    if (isActive() && fbDb && state.roomCode && state.roomPlayers[state.mySlot]) {
      state.roomPlayers[state.mySlot].name = cleanName;
      state.roomPlayers[state.mySlot].charIndex = state.myCharIndex;
      fbDb.ref(`rooms/${state.roomCode}/players/${state.mySlot}`).update({
        name: cleanName,
        charIndex: state.myCharIndex
      }).catch(() => {});
    }
    renderMabarUI();
  }

  function kickPlayer(slotIdx) {
    if (state.mode !== 'host' || !fbDb || !state.roomCode) return;
    if (!Number.isInteger(slotIdx) || slotIdx <= 0 || slotIdx >= state.roomPlayers.length) return;

    const target = state.roomPlayers[slotIdx];
    const targetName = target ? target.name : `Pemain ${slotIdx + 1}`;
    const kickedClientId = target ? target.clientId : '';

    state.roomPlayers.splice(slotIdx, 1);
    const playersObj = {};
    state.roomPlayers.forEach((p, idx) => { playersObj[idx] = p; });

    showToast(`👢 ${targetName} dikeluarkan dari room!`);
    sfx.playClick();

    let syncPayload = null;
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
      syncPayload = {
        playersConfig: updatedConfig,
        ...buildTurnSyncPayload()
      };
      fbDb.ref(`rooms/${state.roomCode}/game`).update(syncPayload).catch(() => {});
    }

    fbDb.ref(`rooms/${state.roomCode}/players`).set(playersObj);
    fbDb.ref(`rooms/${state.roomCode}/events`).push({
      type: 'player_kicked',
      matchId: state.activeMatchId,
      kickedClientId,
      kickedName: targetName,
      ...(syncPayload || {})
    });
  }

  function leaveRoom(silent = false, clearSaved = true) {
    if (clearSaved) {
      try { sessionStorage.removeItem('ut3d_active_host_room'); } catch (e) {}
    }

    if (fbDb && state.roomCode) {
      if (state.mode === 'host') {
        fbDb.ref(`rooms/${state.roomCode}`).remove().catch(() => {});
      } else if (state.mode === 'guest' && state.mySlot > 0) {
        fbDb.ref(`rooms/${state.roomCode}/players/${state.mySlot}/connected`).set(false).catch(() => {});
      }
    }

    detachFirebaseListeners();
    clearChatBox();
    state.pendingRollSlot = null;
    state.activeMatchId = null;
    state.seenEvents.clear();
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

    const btnHudChat = document.getElementById('btn-mabar-chat');
    const btnCloseChat = document.getElementById('btn-mabar-chat-close');
    const chatForm = document.getElementById('mabar-chat-form');
    const chatInput = document.getElementById('mabar-chat-input');

    if (btnHudChat) {
      btnHudChat.onclick = () => {
        sfx.playClick();
        state.chatOpen = !state.chatOpen;
        if (state.chatOpen) {
          state.unreadChat = 0;
          setTimeout(() => chatInput?.focus(), 60);
        }
        updateChatUI();
      };
    }

    if (btnCloseChat) {
      btnCloseChat.onclick = () => {
        sfx.playClick();
        state.chatOpen = false;
        updateChatUI();
      };
    }

    if (chatForm) {
      chatForm.onsubmit = (e) => {
        e.preventDefault();
        if (!chatInput) return;
        const val = chatInput.value;
        chatInput.value = '';
        sendChatText(val);
      };
    }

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
    if (document.visibilityState === 'visible' && isActive() && fbDb && state.roomCode) {
      fbDb.goOnline();
      fbDb.ref(`rooms/${state.roomCode}/players/${state.mySlot}/connected`).set(true).catch(() => {});
    }
  });

  window.Mabar = {
    isActive,
    get mySlot() { return state.mySlot; },
    get mode() { return state.mode; },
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
