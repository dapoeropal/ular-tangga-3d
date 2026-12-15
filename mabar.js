// =========================================================================
// MABAR.JS V4.5 — LATE-JOIN SAAT MAIN + MODE PENONTON + DEFAULT AUTO-MIC
// + FIX UNDEFINED HOST + ANTI-PUTUS + RECONNECT .info/connected + WEBRTC V3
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

  const VOICE_ICE_SERVERS = [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun.relay.metered.ca:80' },
    {
      urls: 'turn:global.relay.metered.ca:80',
      username: 'f3f298ac115a890d3a39a82b',
      credential: 'bMIrX4c57h39X9jm'
    },
    {
      urls: 'turn:global.relay.metered.ca:80?transport=tcp',
      username: 'f3f298ac115a890d3a39a82b',
      credential: 'bMIrX4c57h39X9jm'
    },
    {
      urls: 'turns:global.relay.metered.ca:443?transport=tcp',
      username: 'f3f298ac115a890d3a39a82b',
      credential: 'bMIrX4c57h39X9jm'
    }
  ];

  const HEARTBEAT_INTERVAL_MS = 8000;
  const BOT_GRACE_MS = 15000;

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
    roomPlayers: [],
    activeMatchId: null,
    seenEvents: new Set(),
    seenChats: new Set(),
    chatOpen: false,
    unreadChat: 0,
    pendingRollSlot: null,
    rollRetryTimer: null,
    joinedOk: false,
    isSpectator: false,
    fbOnline: true,
    hostConfirmedGameOver: false,
    winWaitTimer: null,
    pendingTurnSync: null,
    syncFlushInterval: null,
    heartbeatTimer: null,
    heartbeatLocalTs: {},
    botTakeoverTimer: null,
    botTakeoverSlot: null,
    wakeLock: null,
    roomRef: null,
    statusRef: null,
    infoRef: null,
    playersRef: null,
    matchIdRef: null,
    heartbeatsRef: null,
    connRef: null,
    actionsRef: null,
    eventsRef: null,
    chatRef: null
  };

  // =========================================================================
  // SCREEN WAKE LOCK & INDIKATOR KONEKSI MINI
  // =========================================================================
  async function requestWakeLock() {
    try {
      if ('wakeLock' in navigator && !state.wakeLock && isActive()) {
        state.wakeLock = await navigator.wakeLock.request('screen');
        state.wakeLock.addEventListener('release', () => { state.wakeLock = null; });
      }
    } catch (e) {}
  }

  function releaseWakeLock() {
    try {
      if (state.wakeLock) {
        state.wakeLock.release().catch(() => {});
        state.wakeLock = null;
      }
    } catch (e) {}
  }

  function updateConnStatusPill() {
    let pill = document.getElementById('mabar-conn-pill');
    if (!pill) {
      pill = document.createElement('div');
      pill.id = 'mabar-conn-pill';
      pill.style.cssText = 'position:fixed;top:52px;right:12px;z-index:60;pointer-events:none;';
      document.body.appendChild(pill);
    }
    if (!isActive() || state.fbOnline) {
      pill.classList.add('hidden');
      return;
    }
    pill.classList.remove('hidden');
    pill.className = 'bg-amber-500/95 text-slate-950 text-[10px] font-black px-2.5 py-1 rounded-full border border-white shadow-lg animate-pulse';
    pill.textContent = '🟡 Menyambung ulang jaringan...';
  }

  function registerMyPresence() {
    if (!fbDb || !state.roomCode || !isActive()) return;
    if (state.mode === 'guest' && !state.joinedOk) return;
    if (state.isSpectator) return;
    const slot = state.mySlot;
    if (!Number.isInteger(slot) || slot < 0) return;
    const connRef = fbDb.ref(`rooms/${state.roomCode}/players/${slot}/connected`);
    try { connRef.onDisconnect().set(false); } catch (e) {}
    connRef.set(true).catch(() => {});
  }

  function sendHeartbeatNow() {
    if (!fbDb || !state.roomCode || !isActive()) return;
    if (state.mode === 'guest' && !state.joinedOk) return;
    if (state.isSpectator || !Number.isInteger(state.mySlot) || state.mySlot < 0) return;
    fbDb.ref(`rooms/${state.roomCode}/heartbeats/${state.mySlot}`).set(Date.now()).catch(() => {});
  }

  function startHeartbeat() {
    stopHeartbeat();
    sendHeartbeatNow();
    state.heartbeatTimer = setInterval(() => {
      if (isActive() && state.roomCode) sendHeartbeatNow();
    }, HEARTBEAT_INTERVAL_MS);
  }

  function stopHeartbeat() {
    if (state.heartbeatTimer) {
      clearInterval(state.heartbeatTimer);
      state.heartbeatTimer = null;
    }
  }

  function attachConnectionMonitor() {
    if (!fbDb) return;
    if (state.connRef) { try { state.connRef.off(); } catch (e) {} }
    state.connRef = fbDb.ref('.info/connected');
    state.connRef.on('value', (snap) => {
      const online = !!snap.val();
      state.fbOnline = online;
      updateConnStatusPill();
      if (!isActive() || !state.roomCode) return;

      if (online) {
        registerMyPresence();
        sendHeartbeatNow();
        if (state.mode === 'host') {
          broadcastLobby();
          if (state.botTakeoverTimer && Number.isInteger(state.botTakeoverSlot)) {
            const rp = state.roomPlayers[state.botTakeoverSlot];
            if (rp && rp.connected !== false) cancelBotTakeoverTimer();
          }
        }
      }
    });
  }

  function attachHeartbeatsWatcher(code) {
    if (state.heartbeatsRef) { try { state.heartbeatsRef.off(); } catch (e) {} }
    state.heartbeatLocalTs = {};
    state.heartbeatsRef = fbDb.ref(`rooms/${code}/heartbeats`);
    const onBeat = (snap) => {
      const k = String(snap.key);
      state.heartbeatLocalTs[k] = Date.now();
      if (state.mode === 'host' && Number(k) === state.botTakeoverSlot) {
        cancelBotTakeoverTimer();
      }
    };
    state.heartbeatsRef.on('child_added', onBeat);
    state.heartbeatsRef.on('child_changed', onBeat);
  }

  function cancelBotTakeoverTimer() {
    if (state.botTakeoverTimer) {
      clearTimeout(state.botTakeoverTimer);
      state.botTakeoverTimer = null;
    }
    state.botTakeoverSlot = null;
  }

  function checkDisconnectedTurn() {
    if (state.mode !== 'host' || isAnimating || isGameOver) return;
    const slot = currentPlayerIdx;
    const rp = state.roomPlayers[slot];
    if (!rp || slot === 0 || rp.connected !== false) {
      if (state.botTakeoverSlot === slot) cancelBotTakeoverTimer();
      return;
    }

    const lastBeat = state.heartbeatLocalTs[String(slot)] || 0;
    if (lastBeat && (Date.now() - lastBeat) < 12000) return;

    if (state.botTakeoverTimer && state.botTakeoverSlot === slot) return;
    cancelBotTakeoverTimer();

    state.botTakeoverSlot = slot;
    showToast(`⚠️ Sinyal ${rp.name || 'Pemain'} terganggu, menunggu 15 detik sebelum diambil Bot...`);
    state.botTakeoverTimer = setTimeout(() => {
      state.botTakeoverTimer = null;
      const targetSlot = state.botTakeoverSlot;
      state.botTakeoverSlot = null;
      if (state.mode !== 'host' || isAnimating || isGameOver) return;
      if (currentPlayerIdx !== targetSlot) return;

      const curRp = state.roomPlayers[targetSlot];
      const freshBeat = state.heartbeatLocalTs[String(targetSlot)] || 0;
      if (!curRp || curRp.connected !== false) return;
      if (freshBeat && (Date.now() - freshBeat) < 12000) return;

      showToast(`🤖 Bot melempar dadu untuk ${curRp.name || 'Pemain'}...`);
      executeHostRoll();
    }, BOT_GRACE_MS);
  }

  function startPendingSyncFlusher() {
    if (state.syncFlushInterval) return;
    state.syncFlushInterval = setInterval(() => {
      if (state.mode === 'guest' && state.pendingTurnSync && !isAnimating) {
        const pending = state.pendingTurnSync;
        state.pendingTurnSync = null;
        applyTurnSyncPayload(pending);
      }
    }, 220);
  }

  function stopPendingSyncFlusher() {
    if (state.syncFlushInterval) {
      clearInterval(state.syncFlushInterval);
      state.syncFlushInterval = null;
    }
    state.pendingTurnSync = null;
  }

  // =========================================================================
  // PENGAMAN MODAL MENANG & CONFETTI (ANTI PIALA PALSU SAAT PANTUL / DESYNC)
  // =========================================================================
  function installWinSafetyGuard() {
    if (typeof showPodiumModal === 'function' && !showPodiumModal.__mabarGuarded) {
      const _origShowPodium = showPodiumModal;
      const wrappedPodium = function () {
        if (window.__ut3dBouncingBack) return;
        if (isActive() && state.mode === 'guest' && !state.hostConfirmedGameOver) {
          showToast('⏳ Memverifikasi pemenang dengan Host...');
          clearTimeout(state.winWaitTimer);
          state.winWaitTimer = setTimeout(() => {
            if (isActive() && state.mode === 'guest' && !state.hostConfirmedGameOver) {
              const realFin = Array.isArray(players) && players.some(p => p.tile === 100);
              if (realFin && !window.__ut3dBouncingBack) {
                state.hostConfirmedGameOver = true;
                _origShowPodium();
              }
            }
          }, 2800);
          return;
        }
        return _origShowPodium();
      };
      wrappedPodium.__mabarGuarded = true;
      showPodiumModal = wrappedPodium;
    }

    if (typeof spawnWinConfetti === 'function' && !spawnWinConfetti.__mabarGuarded) {
      const _origConfetti = spawnWinConfetti;
      const wrappedConfetti = function () {
        if (window.__ut3dBouncingBack) return;
        if (isActive() && state.mode === 'guest' && !state.hostConfirmedGameOver) return;
        return _origConfetti();
      };
      wrappedConfetti.__mabarGuarded = true;
      spawnWinConfetti = wrappedConfetti;
    }
  }

  // =========================================================================
  // REALTIME VOICE CHAT V3 (DEFAULT AUTO-MIC + FULL-DUPLEX + FORCE TURN)
  // =========================================================================
  const SILENT_WAV = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

  const voice = {
    meshJoined: false,
    hasMic: false,
    muted: false,
    autoMicWanted: true,
    userMutedMic: false,
    pendingAutoMic: false,
    micInitPromise: null,
    meshJoinPromise: null,
    speakerBlocked: false,
    localStream: null,
    pcs: {},
    iceQueues: {},
    sigChains: {},
    watchdogs: {},
    forcedRelay: {},
    peerInfo: {},
    peerStates: {},
    peerAudios: {},
    audioPool: [],
    peersWatchRef: null,
    sigRef: null,
    myPeerRef: null,
    joinedAtTs: 0
  };

  function initAudioPool() {
    if (voice.audioPool.length >= 4) return;
    while (voice.audioPool.length < 4) {
      const a = document.createElement('audio');
      a.autoplay = true;
      a.playsInline = true;
      a.muted = false;
      a.setAttribute('playsinline', '');
      a.style.cssText = 'position:fixed;left:-9999px;top:-9999px;width:1px;height:1px;opacity:0;pointer-events:none;';
      document.body.appendChild(a);
      voice.audioPool.push({ el: a, owner: null, unlocked: false });
    }
  }

  function unlockAudioPool() {
    initAudioPool();
    voice.audioPool.forEach(slot => {
      if (slot.owner) {
        if (slot.el.srcObject && slot.el.paused) {
          slot.el.play().then(() => {
            voice.speakerBlocked = false;
            updateVoiceStatusPill();
          }).catch(() => {});
        }
        return;
      }
      if (slot.unlocked) return;
      try {
        slot.el.src = SILENT_WAV;
        slot.el.volume = 1.0;
        const p = slot.el.play();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            slot.el.pause();
            slot.unlocked = true;
          }).catch(() => {});
        } else {
          slot.unlocked = true;
        }
      } catch (e) {}
    });
  }

  function onFirstTouchAutoMic() {
    unlockAudioPool();
    if (isActive() && state.joinedOk && voice.pendingAutoMic && !voice.hasMic && !voice.userMutedMic) {
      voice.pendingAutoMic = false;
      enableRealTimeMic(true);
    }
  }
  document.addEventListener('pointerdown', onFirstTouchAutoMic, { passive: true });
  document.addEventListener('touchstart', onFirstTouchAutoMic, { passive: true });

  function claimAudioElement(peerId) {
    initAudioPool();
    if (voice.peerAudios[peerId]) return voice.peerAudios[peerId];
    let slot = voice.audioPool.find(s => !s.owner);
    if (!slot) {
      const a = document.createElement('audio');
      a.autoplay = true;
      a.playsInline = true;
      a.setAttribute('playsinline', '');
      a.style.cssText = 'position:fixed;left:-9999px;top:-9999px;width:1px;height:1px;opacity:0;pointer-events:none;';
      document.body.appendChild(a);
      slot = { el: a, owner: null, unlocked: false };
      voice.audioPool.push(slot);
    }
    slot.owner = peerId;
    voice.peerAudios[peerId] = slot.el;
    return slot.el;
  }

  function releaseAudioElement(peerId) {
    const el = voice.peerAudios[peerId];
    if (!el) return;
    try { el.pause(); el.srcObject = null; } catch (e) {}
    const slot = voice.audioPool.find(s => s.owner === peerId);
    if (slot) slot.owner = null;
    delete voice.peerAudios[peerId];
  }

  function tuneOpusSdp(sdp) {
    try {
      const lines = sdp.split('\r\n');
      let opusPayload = null;
      for (let i = 0; i < lines.length; i++) {
        const m = lines[i].match(/^a=rtpmap:(\d+)\s+opus\/48000/i);
        if (m) { opusPayload = m[1]; break; }
      }
      if (!opusPayload) return sdp;
      const fmtpPrefix = `a=fmtp:${opusPayload} `;
      let found = false;
      for (let i = 0; i < lines.length; i++) {
        if (lines[i].startsWith(fmtpPrefix)) {
          found = true;
          if (!lines[i].includes('usedtx=')) lines[i] += ';usedtx=1';
          if (!lines[i].includes('maxaveragebitrate=')) lines[i] += ';maxaveragebitrate=24000';
          if (!lines[i].includes('stereo=')) lines[i] += ';stereo=0;sprop-stereo=0';
          break;
        }
      }
      if (!found) {
        const idx = lines.findIndex(l => l.startsWith(`a=rtpmap:${opusPayload} `));
        if (idx !== -1) {
          lines.splice(idx + 1, 0, `${fmtpPrefix}minptime=10;useinbandfec=1;usedtx=1;maxaveragebitrate=24000;stereo=0;sprop-stereo=0`);
        }
      }
      return lines.join('\r\n');
    } catch (e) {
      return sdp;
    }
  }

  function updateVoiceStatusPill() {
    let pill = document.getElementById('mabar-voice-pill');
    if (!pill) {
      pill = document.createElement('button');
      pill.id = 'mabar-voice-pill';
      pill.type = 'button';
      pill.style.cssText = 'position:fixed;bottom:58px;left:12px;z-index:60;';
      pill.onclick = () => {
        unlockAudioPool();
        Object.values(voice.peerAudios).forEach(a => a.play().catch(() => {}));
        if (voice.pendingAutoMic && !voice.hasMic) {
          voice.pendingAutoMic = false;
          enableRealTimeMic(false);
        } else if (voice.speakerBlocked) {
          voice.speakerBlocked = false;
          updateVoiceStatusPill();
          showToast('🔊 Speaker suara teman dibuka!');
        } else {
          reconnectAllPeers(true);
          showToast('🔄 Menyegarkan jalur suara (Force TURN)...');
        }
      };
      document.body.appendChild(pill);
    }

    if (!isActive() || (!voice.meshJoined && !voice.pendingAutoMic)) {
      pill.classList.add('hidden');
      return;
    }

    const remoteIds = Object.keys(voice.peerInfo);
    const connectedCount = remoteIds.filter(id => voice.peerStates[id] === 'connected').length;
    const anyRelay = remoteIds.some(id => voice.forcedRelay[id] && voice.peerStates[id] === 'connected');

    pill.classList.remove('hidden');
    pill.style.pointerEvents = 'auto';

    if (voice.pendingAutoMic && !voice.hasMic) {
      pill.className = 'btn-juicy bg-amber-500 text-slate-950 text-[11px] font-black px-3 py-1 rounded-full border-2 border-white shadow-lg whitespace-nowrap animate-bounce';
      pill.textContent = '🎙️ Tap layar untuk aktifkan Mic & Suara!';
      return;
    }

    if (voice.speakerBlocked) {
      pill.className = 'btn-juicy bg-amber-500 text-slate-950 text-[11px] font-black px-3 py-1 rounded-full border-2 border-white shadow-lg whitespace-nowrap animate-bounce';
      pill.textContent = '🔇 Tap di sini untuk buka suara teman!';
      return;
    }

    if (!voice.hasMic) {
      if (connectedCount > 0) {
        pill.className = 'btn-juicy bg-sky-600/95 text-white text-[11px] font-black px-3 py-1 rounded-full border-2 border-white shadow-lg whitespace-nowrap';
        pill.textContent = `🔊 Mode Dengar (${connectedCount}) • Tap 🎙️ untuk bicara`;
      } else {
        pill.className = 'btn-juicy bg-amber-600/95 text-white text-[11px] font-black px-3 py-1 rounded-full border-2 border-white shadow-lg whitespace-nowrap';
        pill.textContent = '🟡 Menyambung suara teman... (Tap Refresh)';
      }
      return;
    }

    if (connectedCount > 0) {
      pill.className = `${voice.muted ? 'bg-rose-600/95' : 'bg-emerald-600/95'} btn-juicy text-white text-[11px] font-black px-3 py-1 rounded-full border-2 border-white shadow-lg whitespace-nowrap`;
      pill.textContent = voice.muted
        ? `🔇 Mic Mute • 🟢 ${connectedCount} teman`
        : `🟢 Real-Time${anyRelay ? ' (TURN)' : ''} • ${connectedCount} teman`;
    } else if (remoteIds.length > 0) {
      pill.className = 'btn-juicy bg-amber-600/95 text-white text-[11px] font-black px-3 py-1 rounded-full border-2 border-white shadow-lg whitespace-nowrap';
      pill.textContent = `🟡 Menghubungkan (${remoteIds.length})... Tap Refresh`;
    } else {
      pill.className = 'btn-juicy bg-slate-800/90 text-slate-100 text-[11px] font-black px-3 py-1 rounded-full border-2 border-white/70 shadow-lg whitespace-nowrap';
      pill.textContent = '🎙️ Mic Real-Time Siap';
    }
  }

  function ensureMicButtons() {
    let hudMic = document.getElementById('btn-mabar-mic');
    if (!hudMic) {
      const chatBtn = document.getElementById('btn-mabar-chat');
      hudMic = document.createElement('button');
      hudMic.id = 'btn-mabar-mic';
      hudMic.type = 'button';
      hudMic.title = 'Mic Real-Time On/Mute';
      hudMic.onclick = () => toggleVoiceMic();

      if (chatBtn && chatBtn.parentElement) {
        hudMic.className = 'btn-juicy hidden bg-gradient-to-b from-indigo-500 to-blue-600 text-white w-10 h-10 sm:w-11 sm:h-11 rounded-2xl border-2 border-white flex items-center justify-center text-lg sm:text-xl shadow-md';
        chatBtn.parentElement.insertBefore(hudMic, chatBtn);
      } else {
        hudMic.className = 'btn-juicy hidden fixed bottom-4 left-4 z-40 bg-gradient-to-b from-indigo-500 to-blue-600 text-white w-11 h-11 rounded-2xl border-2 border-white flex items-center justify-center text-xl shadow-lg';
        document.body.appendChild(hudMic);
      }
    }

    let lobbyMic = document.getElementById('btn-mabar-mic-lobby');
    const lobbyBox = document.getElementById('mabar-lobby-box');
    if (!lobbyMic && lobbyBox) {
      lobbyMic = document.createElement('button');
      lobbyMic.id = 'btn-mabar-mic-lobby';
      lobbyMic.type = 'button';
      lobbyMic.className = 'btn-juicy w-full mt-2 py-2 px-3 rounded-2xl font-display font-bold text-xs sm:text-sm border-2 border-white shadow flex items-center justify-center gap-1.5 text-white bg-gradient-to-r from-indigo-500 to-sky-500';
      lobbyMic.onclick = () => toggleVoiceMic();
      lobbyBox.appendChild(lobbyMic);
    }
  }

  function updateMicUI() {
    ensureMicButtons();
    const active = isActive();
    const hudMic = document.getElementById('btn-mabar-mic');
    const lobbyMic = document.getElementById('btn-mabar-mic-lobby');
    const connectedCount = Object.values(voice.peerStates).filter(s => s === 'connected').length;

    if (hudMic) {
      hudMic.classList.toggle('hidden', !active);
      if (!voice.hasMic) {
        hudMic.textContent = '🎙️';
        hudMic.className = `btn-juicy ${!active ? 'hidden ' : ''}bg-gradient-to-b from-indigo-500 to-blue-600 text-white w-10 h-10 sm:w-11 sm:h-11 rounded-2xl border-2 border-white flex items-center justify-center text-lg sm:text-xl shadow-md`;
      } else if (voice.muted) {
        hudMic.textContent = '🔇';
        hudMic.className = `btn-juicy ${!active ? 'hidden ' : ''}bg-gradient-to-b from-rose-500 to-red-600 text-white w-10 h-10 sm:w-11 sm:h-11 rounded-2xl border-2 border-white flex items-center justify-center text-lg sm:text-xl shadow-md`;
      } else {
        hudMic.textContent = '🎙️';
        hudMic.className = `btn-juicy ${!active ? 'hidden ' : ''}bg-gradient-to-b from-emerald-400 to-green-600 text-white w-10 h-10 sm:w-11 sm:h-11 rounded-2xl border-2 border-white ring-2 ring-emerald-300 flex items-center justify-center text-lg sm:text-xl shadow-md`;
      }
    }

    if (lobbyMic) {
      lobbyMic.classList.toggle('hidden', !active);
      if (!voice.hasMic) {
        lobbyMic.textContent = connectedCount > 0
          ? `🔊 Mendengar Teman (${connectedCount}) • Tap Aktifkan Mic`
          : '🎙️ Aktifkan Mic Real-Time (Bisa Ngobrol Bareng)';
        lobbyMic.className = 'btn-juicy w-full mt-2 py-2 px-3 rounded-2xl font-display font-bold text-xs sm:text-sm border-2 border-white shadow flex items-center justify-center gap-1.5 text-white bg-gradient-to-r from-indigo-500 to-sky-500';
      } else if (voice.muted) {
        lobbyMic.textContent = `🔇 Mic Dimute (${connectedCount} tersambung • Tap Nyalakan)`;
        lobbyMic.className = 'btn-juicy w-full mt-2 py-2 px-3 rounded-2xl font-display font-bold text-xs sm:text-sm border-2 border-white shadow flex items-center justify-center gap-1.5 text-white bg-gradient-to-r from-rose-500 to-red-600';
      } else {
        lobbyMic.textContent = connectedCount > 0
          ? `🟢 Suara Real-Time AKTIF • ${connectedCount} Teman (Tap Mute)`
          : '🎙️ Mic Real-Time AKTIF — Langsung Ngobrol!';
        lobbyMic.className = 'btn-juicy w-full mt-2 py-2 px-3 rounded-2xl font-display font-bold text-xs sm:text-sm border-2 border-white shadow flex items-center justify-center gap-1.5 text-white bg-gradient-to-r from-emerald-500 to-green-600';
      }
    }
    updateVoiceStatusPill();
  }

  function clearPeerWatchdog(peerId) {
    if (voice.watchdogs[peerId]) {
      clearTimeout(voice.watchdogs[peerId]);
      delete voice.watchdogs[peerId];
    }
  }

  function closeVoicePeer(peerId) {
    clearPeerWatchdog(peerId);
    if (voice.pcs[peerId]) {
      try {
        voice.pcs[peerId].onicecandidate = null;
        voice.pcs[peerId].ontrack = null;
        voice.pcs[peerId].onconnectionstatechange = null;
        voice.pcs[peerId].oniceconnectionstatechange = null;
        voice.pcs[peerId].close();
      } catch (e) {}
      delete voice.pcs[peerId];
    }
    releaseAudioElement(peerId);
    delete voice.iceQueues[peerId];
    delete voice.peerStates[peerId];
    updateMicUI();
  }

  function sendVoiceSignal(targetId, payload) {
    if (!fbDb || !state.roomCode) return;
    fbDb.ref(`rooms/${state.roomCode}/voice/signals/${targetId}`).push({
      from: myClientId,
      ...payload,
      ts: Date.now()
    }).catch(() => {});
  }

  function limitAudioBitrate(pc) {
    try {
      pc.getSenders().forEach(sender => {
        if (!sender.track || sender.track.kind !== 'audio' || !sender.getParameters || !sender.setParameters) return;
        const params = sender.getParameters();
        if (!params.encodings || !params.encodings.length) params.encodings = [{}];
        params.encodings[0].maxBitrate = 24000;
        sender.setParameters(params).catch(() => {});
      });
    } catch (e) {}
  }

  function getOrCreatePeerConnection(peerId, forceRelay = false) {
    if (voice.pcs[peerId]) return voice.pcs[peerId];
    voice.forcedRelay[peerId] = !!forceRelay;

    const pc = new RTCPeerConnection({
      iceServers: VOICE_ICE_SERVERS,
      iceTransportPolicy: forceRelay ? 'relay' : 'all',
      iceCandidatePoolSize: 2
    });
    voice.pcs[peerId] = pc;
    voice.iceQueues[peerId] = voice.iceQueues[peerId] || [];
    voice.peerStates[peerId] = 'connecting';
    updateMicUI();

    pc.onicecandidate = (ev) => {
      if (ev.candidate) {
        sendVoiceSignal(peerId, { type: 'ice', candidate: ev.candidate.toJSON() });
      }
    };

    pc.ontrack = (ev) => {
      const audio = claimAudioElement(peerId);
      const stream = (ev.streams && ev.streams[0]) ? ev.streams[0] : new MediaStream([ev.track]);
      audio.srcObject = stream;
      audio.volume = 1.0;
      audio.muted = false;
      const p = audio.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          voice.speakerBlocked = false;
          updateVoiceStatusPill();
        }).catch(() => {
          voice.speakerBlocked = true;
          updateVoiceStatusPill();
        });
      }
    };

    const handleStateChange = () => {
      const cState = pc.connectionState || pc.iceConnectionState;
      const iState = pc.iceConnectionState;
      if (cState === 'connected' || iState === 'connected' || iState === 'completed') {
        clearPeerWatchdog(peerId);
        const wasConnected = voice.peerStates[peerId] === 'connected';
        voice.peerStates[peerId] = 'connected';
        limitAudioBitrate(pc);
        updateMicUI();
        if (!wasConnected) {
          const pName = voice.peerInfo[peerId]?.name || 'Teman';
          showToast(`🟢 Suara Real-Time tersambung dengan ${pName}!`);
        }
      } else if (cState === 'failed' || iState === 'failed') {
        clearPeerWatchdog(peerId);
        voice.peerStates[peerId] = 'failed';
        updateMicUI();
        if (voice.meshJoined && voice.peerInfo[peerId] && !voice.forcedRelay[peerId]) {
          setTimeout(() => {
            if (voice.meshJoined && voice.peerInfo[peerId] && voice.peerStates[peerId] !== 'connected') {
              if (myClientId > peerId) {
                closeVoicePeer(peerId);
                initiateVoiceOffer(peerId, true);
              } else {
                sendVoiceSignal(peerId, { type: 'retry_relay' });
              }
            }
          }, 900);
        }
      } else if (cState === 'disconnected' || iState === 'disconnected') {
        voice.peerStates[peerId] = 'connecting';
        updateMicUI();
      }
    };

    pc.onconnectionstatechange = handleStateChange;
    pc.oniceconnectionstatechange = handleStateChange;

    clearPeerWatchdog(peerId);
    if (!forceRelay) {
      voice.watchdogs[peerId] = setTimeout(() => {
        if (voice.meshJoined && voice.peerInfo[peerId] && voice.peerStates[peerId] !== 'connected') {
          if (myClientId > peerId) {
            closeVoicePeer(peerId);
            initiateVoiceOffer(peerId, true);
          } else {
            sendVoiceSignal(peerId, { type: 'retry_relay' });
          }
        }
      }, 7000);
    }

    return pc;
  }

  async function flushIceQueue(peerId) {
    const pc = voice.pcs[peerId];
    const q = voice.iceQueues[peerId];
    if (!pc || !pc.remoteDescription || !q || !q.length) return;
    while (q.length) {
      const cand = q.shift();
      try { await pc.addIceCandidate(new RTCIceCandidate(cand)); } catch (e) {}
    }
  }

  function enqueuePeerTask(peerId, fn) {
    voice.sigChains[peerId] = (voice.sigChains[peerId] || Promise.resolve())
      .then(fn)
      .catch(err => console.warn('Voice queue err:', err));
    return voice.sigChains[peerId];
  }

  function attachLocalAudioToPC(pc) {
    const micTrack = (voice.localStream && voice.localStream.getAudioTracks()[0]) || null;
    const trans = pc.getTransceivers ? pc.getTransceivers().find(t =>
      (t.receiver && t.receiver.track && t.receiver.track.kind === 'audio') ||
      (t.sender && t.sender.track && t.sender.track.kind === 'audio')
    ) : null;

    if (trans) {
      trans.direction = 'sendrecv';
      if (micTrack && trans.sender && trans.sender.replaceTrack) {
        return trans.sender.replaceTrack(micTrack).catch(() => {});
      }
      return Promise.resolve();
    }

    if (micTrack) {
      pc.addTrack(micTrack, voice.localStream);
    } else if (pc.addTransceiver) {
      pc.addTransceiver('audio', { direction: 'sendrecv' });
    }
    return Promise.resolve();
  }

  function initiateVoiceOffer(peerId, forceRelay = false) {
    return enqueuePeerTask(peerId, async () => {
      if (!voice.meshJoined || !voice.peerInfo[peerId]) return;
      if (voice.pcs[peerId]) closeVoicePeer(peerId);

      const pc = getOrCreatePeerConnection(peerId, forceRelay);
      await attachLocalAudioToPC(pc);

      const offer = await pc.createOffer({ offerToReceiveAudio: true });
      const tunedSdp = tuneOpusSdp(offer.sdp);
      await pc.setLocalDescription({ type: offer.type, sdp: tunedSdp });

      sendVoiceSignal(peerId, {
        type: 'offer',
        forceRelay: !!forceRelay,
        sdp: { type: offer.type, sdp: tunedSdp }
      });
    });
  }

  function handleVoiceSignal(msg) {
    if (!voice.meshJoined || !msg || !msg.from || msg.from === myClientId) return;
    if (msg.ts && (Date.now() - msg.ts) > 20000) return;
    const peerId = msg.from;

    enqueuePeerTask(peerId, async () => {
      if (!voice.meshJoined) return;

      if (msg.type === 'retry_relay') {
        if (myClientId > peerId && voice.peerInfo[peerId]) {
          closeVoicePeer(peerId);
          const pc = getOrCreatePeerConnection(peerId, true);
          await attachLocalAudioToPC(pc);
          const offer = await pc.createOffer({ offerToReceiveAudio: true });
          const tunedSdp = tuneOpusSdp(offer.sdp);
          await pc.setLocalDescription({ type: offer.type, sdp: tunedSdp });
          sendVoiceSignal(peerId, { type: 'offer', forceRelay: true, sdp: { type: offer.type, sdp: tunedSdp } });
        }
        return;
      }

      if (msg.type === 'offer' && msg.sdp) {
        const savedIce = voice.iceQueues[peerId] ? [...voice.iceQueues[peerId]] : [];
        if (voice.pcs[peerId]) closeVoicePeer(peerId);
        const pc = getOrCreatePeerConnection(peerId, !!msg.forceRelay);
        if (savedIce.length) voice.iceQueues[peerId] = savedIce;

        await pc.setRemoteDescription(new RTCSessionDescription(msg.sdp));
        await attachLocalAudioToPC(pc);
        await flushIceQueue(peerId);

        const answer = await pc.createAnswer();
        const tunedAns = tuneOpusSdp(answer.sdp);
        await pc.setLocalDescription({ type: answer.type, sdp: tunedAns });
        sendVoiceSignal(peerId, { type: 'answer', sdp: { type: answer.type, sdp: tunedAns } });
      } else if (msg.type === 'answer' && msg.sdp) {
        const pc = voice.pcs[peerId];
        if (pc && pc.signalingState === 'have-local-offer') {
          await pc.setRemoteDescription(new RTCSessionDescription(msg.sdp));
          await flushIceQueue(peerId);
        }
      } else if (msg.type === 'ice' && msg.candidate) {
        const pc = voice.pcs[peerId];
        if (pc && pc.remoteDescription) {
          try { await pc.addIceCandidate(new RTCIceCandidate(msg.candidate)); } catch (e) {}
        } else {
          voice.iceQueues[peerId] = voice.iceQueues[peerId] || [];
          voice.iceQueues[peerId].push(msg.candidate);
        }
      }
    });
  }

  function reconnectAllPeers(forceRelay = true) {
    Object.keys(voice.peerInfo).forEach(peerId => {
      if (myClientId > peerId) {
        initiateVoiceOffer(peerId, forceRelay);
      } else {
        sendVoiceSignal(peerId, { type: 'retry_relay' });
      }
    });
  }

  function preacquireMicStream() {
    if (voice.localStream) return Promise.resolve(voice.localStream);
    if (voice.micInitPromise) return voice.micInitPromise;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return Promise.resolve(null);

    voice.micInitPromise = navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
        channelCount: 1
      },
      video: false
    }).then(stream => {
      voice.localStream = stream;
      voice.micInitPromise = null;
      return stream;
    }).catch(() => {
      voice.micInitPromise = null;
      return null;
    });
    return voice.micInitPromise;
  }

  async function ensureMeshJoined() {
    if (!isActive() || !fbDb || !state.roomCode) return;
    if (voice.meshJoined && voice.myPeerRef) return;
    if (voice.meshJoinPromise) return voice.meshJoinPromise;

    voice.meshJoinPromise = (async () => {
      voice.meshJoined = true;
      voice.joinedAtTs = Date.now();
      const code = state.roomCode;
      const myName = (state.myName || '').trim()
        || (state.mySlot >= 0 && state.roomPlayers[state.mySlot]?.name)
        || (state.isSpectator ? 'Penonton' : 'Pemain');

      voice.sigRef = fbDb.ref(`rooms/${code}/voice/signals/${myClientId}`);
      await voice.sigRef.remove().catch(() => {});
      voice.sigRef.onDisconnect().remove();
      voice.sigRef.on('child_added', (snap) => {
        const val = snap.val();
        snap.ref.remove().catch(() => {});
        handleVoiceSignal(val);
      });

      voice.myPeerRef = fbDb.ref(`rooms/${code}/voice/peers/${myClientId}`);
      voice.myPeerRef.onDisconnect().remove();
      await voice.myPeerRef.set({ name: myName, hasMic: voice.hasMic, ts: Date.now() }).catch(() => {});
      updateMicUI();
    })().finally(() => {
      voice.meshJoinPromise = null;
    });
    return voice.meshJoinPromise;
  }

  function leaveVoiceMesh() {
    voice.meshJoinPromise = null;
    if (voice.sigRef) {
      try { voice.sigRef.off(); voice.sigRef.remove().catch(() => {}); } catch (e) {}
      voice.sigRef = null;
    }
    if (voice.myPeerRef) {
      try { voice.myPeerRef.remove().catch(() => {}); } catch (e) {}
      voice.myPeerRef = null;
    }
    Object.keys(voice.pcs).forEach(closeVoicePeer);
    voice.meshJoined = false;
    voice.speakerBlocked = false;
    voice.forcedRelay = {};
    voice.sigChains = {};
    updateMicUI();
  }

  function attachVoicePeersWatcher(code) {
    if (voice.peersWatchRef) { try { voice.peersWatchRef.off(); } catch (e) {} }
    voice.peersWatchRef = fbDb.ref(`rooms/${code}/voice/peers`);
    voice.peersWatchRef.on('value', async (snap) => {
      if (!isActive() || state.roomCode !== code) return;
      const raw = snap.val() || {};
      const nextPeers = {};
      let anySpeakerActive = voice.hasMic;

      Object.keys(raw).forEach(pid => {
        if (pid === myClientId) return;
        const info = raw[pid];
        if (!info) return;
        nextPeers[pid] = { name: info.name || 'Teman', hasMic: !!info.hasMic };
        if (info.hasMic) anySpeakerActive = true;
      });

      voice.peerInfo = nextPeers;

      if (!anySpeakerActive) {
        if (voice.meshJoined) leaveVoiceMesh();
        updateMicUI();
        return;
      }

      await ensureMeshJoined();

      Object.keys(voice.pcs).forEach(pid => {
        if (!voice.peerInfo[pid]) closeVoicePeer(pid);
      });

      Object.keys(voice.peerInfo).forEach(pid => {
        if (!voice.pcs[pid] && myClientId > pid) {
          initiateVoiceOffer(pid, false);
        }
      });

      updateMicUI();
    });
  }

  async function enableRealTimeMic(isAuto = false) {
    if (!isActive() || !fbDb || !state.roomCode) {
      if (!isAuto) showToast('Masuk Room Mabar dulu untuk pakai Mic! 🎙️');
      return;
    }
    if (voice.hasMic) return;
    if (typeof window._stopLobbyMicTest === 'function') window._stopLobbyMicTest(true);
    unlockAudioPool();

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      if (!isAuto) showToast('Browser tidak mendukung Mic WebRTC (pastikan HTTPS). ❌');
      return;
    }

    const stream = await preacquireMicStream();
    if (!stream || !isActive() || !state.roomCode) {
      if (isAuto && isActive()) {
        voice.pendingAutoMic = true;
        updateVoiceStatusPill();
        showToast('🎙️ Sentuh layar sekali untuk aktifkan Mic & Suara otomatis!');
      } else if (!isAuto) {
        showToast('Izin mikrofon ditolak! Aktifkan izin Mic di browser HP. 🎙️');
      }
      return;
    }

    voice.hasMic = true;
    voice.muted = false;
    voice.userMutedMic = false;
    voice.pendingAutoMic = false;
    const myName = (state.myName || '').trim()
      || (state.mySlot >= 0 && state.roomPlayers[state.mySlot]?.name)
      || (state.isSpectator ? 'Penonton' : 'Pemain');

    await ensureMeshJoined();
    if (voice.myPeerRef) {
      await voice.myPeerRef.set({ name: myName, hasMic: true, ts: Date.now() }).catch(() => {});
    }

    const micTrack = voice.localStream.getAudioTracks()[0];
    if (micTrack) {
      for (const peerId of Object.keys(voice.pcs)) {
        const pc = voice.pcs[peerId];
        if (!pc) continue;
        await attachLocalAudioToPC(pc);
        limitAudioBitrate(pc);
      }
    }

    Object.keys(voice.peerInfo).forEach(pid => {
      if (!voice.pcs[pid] && myClientId > pid) {
        initiateVoiceOffer(pid, false);
      }
    });

    updateMicUI();
    showToast('🎙️ Mic Real-Time OTOMATIS AKTIF! Langsung bisa ngobrol!');
  }

  function leaveVoiceChat(silent = true) {
    if (voice.peersWatchRef) { try { voice.peersWatchRef.off(); } catch (e) {} voice.peersWatchRef = null; }
    leaveVoiceMesh();
    if (voice.localStream) {
      voice.localStream.getTracks().forEach(t => { try { t.stop(); } catch (e) {} });
      voice.localStream = null;
    }
    voice.micInitPromise = null;
    voice.pendingAutoMic = false;
    voice.userMutedMic = false;
    voice.hasMic = false;
    voice.muted = false;
    voice.peerInfo = {};
    voice.peerStates = {};
    updateMicUI();
    if (!silent) showToast('🎙️ Keluar dari obrolan suara.');
  }

  function toggleVoiceMic() {
    sfx.playClick();
    unlockAudioPool();
    if (!voice.hasMic) {
      voice.userMutedMic = false;
      enableRealTimeMic(false);
      return;
    }
    voice.muted = !voice.muted;
    voice.userMutedMic = voice.muted;
    if (voice.localStream) {
      voice.localStream.getAudioTracks().forEach(tr => { tr.enabled = !voice.muted; });
    }
    Object.values(voice.peerAudios).forEach(a => a.play().catch(() => {}));
    updateMicUI();
    showToast(voice.muted ? '🔇 Mic DIMUTE (suara teman tetap terdengar)' : '🎙️ Mic AKTIF kembali!');
  }

  // =========================================================================
  // HELPER ROOM & GAME
  // =========================================================================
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
    updateMicUI();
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
    const senderName = (state.myName || '').trim()
      || (state.mySlot >= 0 ? state.roomPlayers[state.mySlot]?.name : '')
      || (state.mode === 'host' ? 'Host' : (state.isSpectator ? 'Penonton' : 'Tamu'));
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
  // FIREBASE REALTIME DATABASE — LOBBY, ROOM & GAME SYNC RINGAN
  // =========================================================================
  function detachFirebaseListeners() {
    ['roomRef', 'statusRef', 'infoRef', 'playersRef', 'matchIdRef', 'heartbeatsRef', 'connRef', 'actionsRef', 'eventsRef', 'chatRef'].forEach(key => {
      if (state[key]) {
        try { state[key].off(); } catch (e) {}
        state[key] = null;
      }
    });
  }

  // Hanya update info & timestamp agar TIDAK pernah menimpa node players!
  function broadcastLobby() {
    if (state.mode !== 'host' || !fbDb || !state.roomCode) return;
    const info = getLobbyInfoText();
    fbDb.ref(`rooms/${state.roomCode}`).update({
      info,
      updatedAt: firebase.database.ServerValue.TIMESTAMP
    }).catch(() => {});
    renderMabarUI();
  }

  function renderMabarUI() {
    const maxChar = (Array.isArray(CHARACTERS) && CHARACTERS.length) ? CHARACTERS.length - 1 : 0;
    if (state.myCharIndex < 0 || state.myCharIndex > maxChar) state.myCharIndex = Math.min(30, maxChar);

    const myChar = CHARACTERS[state.myCharIndex] || CHARACTERS[0];
    const av = document.getElementById('mabar-my-avatar');
    const lbl = document.getElementById('mabar-my-char-label');
    const inp = document.getElementById('mabar-my-name');
    if (av && myChar) {
      av.textContent = myChar.emoji;
      av.className = `btn-juicy ${myChar.bg} w-12 h-12 rounded-2xl flex items-center justify-center text-3xl border-2 border-white shrink-0`;
    }
    if (lbl && myChar) lbl.textContent = `✨ ${myChar.label}`;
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
      roleBadge.textContent = state.mode === 'host'
        ? '👑 HOST ROOM'
        : (state.isSpectator ? '👀 PENONTON' : '🎮 TAMU');
      roleBadge.className = `text-[11px] font-black px-2.5 py-0.5 rounded-full ${
        state.mode === 'host'
          ? 'bg-amber-200 text-amber-950'
          : (state.isSpectator ? 'bg-purple-200 text-purple-950' : 'bg-sky-200 text-sky-950')
      }`;
    }

    if (state.mode === 'host' && infoEl) infoEl.textContent = getLobbyInfoText();

    if (listEl) {
      listEl.innerHTML = '';
      state.roomPlayers.forEach((p, idx) => {
        const isMe = !state.isSpectator && idx === state.mySlot;
        const cIdx = Number.isInteger(p.charIndex) ? p.charIndex : (isMe ? state.myCharIndex : 0);
        const c = CHARACTERS[cIdx] || CHARACTERS[0];
        const safeName = (p.name && String(p.name).trim())
          ? p.name
          : (isMe ? ((state.myName || '').trim() || (idx === 0 ? 'Host' : 'Tamu')) : (idx === 0 ? 'Host' : `Pemain ${idx + 1}`));
        const canKick = state.mode === 'host' && idx > 0;
        const row = document.createElement('div');
        row.className = `flex items-center justify-between gap-2 px-3 py-2 rounded-xl border-2 text-xs font-extrabold ${
          isMe ? 'bg-sky-100 border-sky-400 text-indigo-950' : 'bg-white border-slate-200 text-slate-800'
        }`;

        const leftDiv = document.createElement('div');
        leftDiv.className = 'flex items-center gap-2 min-w-0';
        leftDiv.innerHTML = `
          <span class="text-xl">${c.emoji}</span>
          <span class="truncate">${safeName} ${idx === 0 ? '👑' : ''} ${isMe ? '(Kamu)' : ''}</span>
        `;

        const rightDiv = document.createElement('div');
        rightDiv.className = 'flex items-center gap-1.5 shrink-0';
        rightDiv.innerHTML = `
          <span class="text-[10px] font-black px-2 py-0.5 rounded-full ${p.connected !== false ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}">
            ${p.connected !== false ? 'Online' : 'Reconnecting'}
          </span>
        `;

        if (canKick) {
          const kickBtn = document.createElement('button');
          kickBtn.type = 'button';
          kickBtn.className = 'btn-juicy bg-rose-500 hover:bg-rose-600 text-white text-[10px] font-black px-2 py-1 rounded-lg border border-rose-300';
          kickBtn.textContent = '👢 Kick';
          kickBtn.onclick = (ev) => { ev.stopPropagation(); kickPlayer(idx); };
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

  function applyTurnSyncPayload(ev) {
    if (!ev || !Array.isArray(ev.playersState)) return;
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
    if (Array.isArray(ev.collectedTiles) && typeof mysteryBoxes !== 'undefined' && Array.isArray(mysteryBoxes)) {
      const colSet = new Set(ev.collectedTiles);
      mysteryBoxes.forEach(mb => {
        if (!mb.collected && colSet.has(mb.tile)) {
          mb.collected = true;
          if (typeof mysteryBoxGroup !== 'undefined' && mysteryBoxGroup && mb.mesh) {
            mysteryBoxGroup.remove(mb.mesh);
          }
        }
      });
    }
    if (Array.isArray(ev.finishOrder)) finishOrder = [...ev.finishOrder];
    if (Number.isInteger(ev.currentPlayerIdx)) currentPlayerIdx = ev.currentPlayerIdx;

    if (ev.isGameOver) {
      clearTimeout(state.winWaitTimer);
      state.hostConfirmedGameOver = true;
      isGameOver = true;
      window.__ut3dBouncingBack = false;
      if (typeof updateHUD === 'function') updateHUD('PERTANDINGAN SELESAI! 🏆');
      const winModal = document.getElementById('win-modal');
      if (winModal && winModal.classList.contains('hidden')) {
        if (typeof sfx !== 'undefined') sfx.playWin();
        if (typeof spawnWinConfetti === 'function') spawnWinConfetti();
        if (typeof showPodiumModal === 'function') showPodiumModal();
      }
    } else {
      state.hostConfirmedGameOver = false;
      isGameOver = false;
      if (typeof updateHUD === 'function') {
        const nextP = players[currentPlayerIdx];
        updateHUD(nextP && isSingleDieTurn(nextP) ? '🎯 Zona 91–100: Lempar 1 Dadu!' : 'Tekan Lempar Dadu!');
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
        if (Number.isInteger(ev.slot) && !isAnimating) currentPlayerIdx = ev.slot;
        handleRollDice({ d1: ev.d1, d2: ev.d2 });
      } else if (ev.type === 'turn_sync') {
        clearTimeout(state.rollRetryTimer);
        if (isAnimating) {
          state.pendingTurnSync = ev;
        } else {
          state.pendingTurnSync = null;
          applyTurnSyncPayload(ev);
        }
      } else if (ev.type === 'player_late_join') {
        if (ev.player && Number.isInteger(ev.slot) && Array.isArray(players) && !players[ev.slot]) {
          const cIdx = Number.isInteger(ev.player.charIndex) ? ev.player.charIndex : 0;
          const charData = (typeof CHARACTERS !== 'undefined' && CHARACTERS[cIdx]) ? CHARACTERS[cIdx] : CHARACTERS[0];
          const mesh = createCuteCharacterMesh(charData, false);
          if (typeof scene !== 'undefined' && scene) scene.add(mesh);
          const pos1 = typeof getPlayerSlotPosition === 'function' ? getPlayerSlotPosition(1, ev.slot) : new THREE.Vector3(0, 0.5, 0);
          mesh.position.copy(pos1);

          players[ev.slot] = {
            id: ev.slot,
            name: ev.player.name || `Pemain ${ev.slot + 1}`,
            char: charData,
            tile: 1,
            mesh,
            bobOffset: ev.slot * 1.3,
            evoLevel: 0,
            skipTurns: 0,
            isBot: false,
            finishedRank: 0,
            itemCard: null,
            _itemShield: false,
            _traversedTiles: [],
            _finishSlowMoShown: false,
            stats: { ladders: 0, snakes: 0, duels: 0, boxes: 0, rolls: 0 }
          };
          if (typeof setupPlayersConfig !== 'undefined') {
            setupPlayersConfig[ev.slot] = { name: players[ev.slot].name, charIndex: cIdx, isBot: false };
            setupPlayerCount = players.length;
          }
          if (typeof rearrangeTileOccupants === 'function') rearrangeTileOccupants(1);
          if (typeof updateHUD === 'function') updateHUD();
          showToast(`🎉 ${players[ev.slot].name} masuk belakangan & ikut bermain!`);
        }
        if (!isAnimating && Array.isArray(ev.playersState)) {
          applyTurnSyncPayload(ev);
        } else if (Array.isArray(ev.playersState)) {
          state.pendingTurnSync = ev;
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
            applyTurnSyncPayload(ev);
          } else if (Array.isArray(ev.playersState)) {
            state.pendingTurnSync = ev;
          }
        }
      }
    });
  }

  async function createRoom(reuseCode = null, opts = {}) {
    if (!fbDb) { showToast('Firebase belum siap, cek koneksi internet! 🌐'); return; }

    const cleanReuse = (reuseCode || '').trim().toUpperCase();
    leaveRoom(true, false);
    if (opts.fromGesture && voice.autoMicWanted) {
      unlockAudioPool();
      preacquireMicStream();
    }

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
    state.joinedOk = true;
    state.isSpectator = false;
    state.seenEvents.clear();
    state.hostConfirmedGameOver = false;

    const maxChar = (Array.isArray(CHARACTERS) && CHARACTERS.length) ? CHARACTERS.length - 1 : 0;
    const safeCharIdx = Math.max(0, Math.min(maxChar, Number(state.myCharIndex) || 0));
    state.myCharIndex = safeCharIdx;

    const hostPlayer = {
      clientId: myClientId,
      name: (state.myName || '').trim() || 'Host',
      charIndex: safeCharIdx,
      connected: true
    };

    try {
      sessionStorage.setItem('ut3d_active_host_room', code);
      sessionStorage.removeItem('ut3d_active_guest_room');
    } catch (e) {}
    showToast(cleanReuse ? `Menyambungkan Room ${code}... ⏳` : 'Membuat room online... ⏳');

    const roomRef = fbDb.ref(`rooms/${code}`);
    state.roomRef = roomRef;

    if (cleanReuse) {
      const snap = await roomRef.once('value');
      if (snap.exists() && snap.val().hostClientId === myClientId) {
        const existingList = normalizePlayers(snap.val().players).filter(p => p && p.clientId);
        existingList[0] = hostPlayer;
        state.roomPlayers = existingList;
        const pObj = {};
        existingList.forEach((p, i) => { pObj[i] = p; });
        await roomRef.update({ players: pObj, info: getLobbyInfoText(), updatedAt: firebase.database.ServerValue.TIMESTAMP });
      } else {
        state.roomPlayers = [hostPlayer];
        await roomRef.set({
          hostClientId: myClientId, status: 'lobby', info: getLobbyInfoText(),
          players: { 0: hostPlayer },
          createdAt: firebase.database.ServerValue.TIMESTAMP,
          updatedAt: firebase.database.ServerValue.TIMESTAMP
        });
      }
    } else {
      state.roomPlayers = [hostPlayer];
      await roomRef.set({
        hostClientId: myClientId, status: 'lobby', info: getLobbyInfoText(),
        players: { 0: hostPlayer },
        createdAt: firebase.database.ServerValue.TIMESTAMP,
        updatedAt: firebase.database.ServerValue.TIMESTAMP
      });
    }

    registerMyPresence();
    attachConnectionMonitor();
    attachHeartbeatsWatcher(code);
    startHeartbeat();
    requestWakeLock();
    attachChatListener(code);
    attachVoicePeersWatcher(code);

    state.playersRef = roomRef.child('players');
    state.playersRef.on('value', (snap) => {
      if (state.mode !== 'host') return;
      const prevPlayers = [...state.roomPlayers];
      const nextList = normalizePlayers(snap.val());
      if (!nextList.length) return;

      if (!nextList[0] || !nextList[0].name || !Number.isInteger(nextList[0].charIndex)) {
        nextList[0] = {
          clientId: myClientId,
          name: (state.myName || '').trim() || 'Host',
          charIndex: state.myCharIndex,
          connected: true
        };
        roomRef.child('players/0').set(nextList[0]).catch(() => {});
      }

      state.roomPlayers = nextList;

      if (isInGame()) {
        nextList.forEach((p, idx) => {
          if (idx > 0 && p.connected === false && prevPlayers[idx] && prevPlayers[idx].connected !== false) {
            checkDisconnectedTurn();
          }
          if (idx > 0 && p.connected !== false && prevPlayers[idx] && prevPlayers[idx].connected === false) {
            if (state.botTakeoverSlot === idx) cancelBotTakeoverTimer();
            showToast(`🟢 ${p.name || 'Pemain'} tersambung kembali!`);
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
        if (Number.isInteger(msg.slot) && state.roomPlayers[msg.slot] && state.roomPlayers[msg.slot].connected === false) {
          state.roomPlayers[msg.slot].connected = true;
          fbDb.ref(`rooms/${state.roomCode}/players/${msg.slot}/connected`).set(true).catch(() => {});
          if (state.botTakeoverSlot === msg.slot) cancelBotTakeoverTimer();
        }
        if (isGameOver) return;
        if (isAnimating) { state.pendingRollSlot = msg.slot; return; }
        if (msg.slot !== currentPlayerIdx) { broadcastTurnSync(); return; }
        state.pendingRollSlot = null;
        cancelBotTakeoverTimer();
        executeHostRoll();
      }
    });

    attachSharedEventsListener(code);
    showToast(`✅ Room ${code} aktif! Kirim ke WA atau bagikan kodenya! 🎉`);
    renderMabarUI();
    if (voice.autoMicWanted && !voice.userMutedMic) enableRealTimeMic(true);
  }

  function handleHostJoinRequest(msg) {
    if (!fbDb || !state.roomCode) return;
    const reqName = (msg.name || '').trim();
    const list = [...state.roomPlayers];

    const alreadyIdx = list.findIndex(p => p.clientId === msg.clientId);
    if (alreadyIdx !== -1) {
      list[alreadyIdx].connected = true;
      state.heartbeatLocalTs[String(alreadyIdx)] = Date.now();
      fbDb.ref(`rooms/${state.roomCode}/players/${alreadyIdx}`).set(list[alreadyIdx]);
      if (state.botTakeoverSlot === alreadyIdx) cancelBotTakeoverTimer();
      return;
    }

    if (isInGame()) {
      let rejoinIdx = list.findIndex((p, i) => i > 0 && p.connected === false && (p.name || '').toLowerCase() === reqName.toLowerCase());
      if (rejoinIdx === -1) rejoinIdx = list.findIndex((p, i) => i > 0 && p.connected === false);
      if (rejoinIdx !== -1) {
        list[rejoinIdx].clientId = msg.clientId;
        list[rejoinIdx].connected = true;
        state.heartbeatLocalTs[String(rejoinIdx)] = Date.now();
        fbDb.ref(`rooms/${state.roomCode}/players/${rejoinIdx}`).set(list[rejoinIdx]);
        if (state.botTakeoverSlot === rejoinIdx) cancelBotTakeoverTimer();
        broadcastTurnSync();
        showToast(`🔄 ${list[rejoinIdx].name || 'Pemain'} masuk kembali ke permainan!`);
        sfx.playClick();
        return;
      }

      // Pemain BARU masuk belakangan saat permainan sedang berlangsung (slot < 5)
      if (list.length < 5 && !isGameOver) {
        const slot = list.length;
        const maxChar = (Array.isArray(CHARACTERS) && CHARACTERS.length) ? CHARACTERS.length - 1 : 0;
        const safeChar = Number.isInteger(msg.charIndex) ? Math.max(0, Math.min(maxChar, msg.charIndex)) : (slot % Math.max(1, CHARACTERS.length));
        const newPlayer = {
          clientId: msg.clientId,
          name: reqName || `Pemain ${slot + 1}`,
          charIndex: safeChar,
          connected: true
        };

        const charData = CHARACTERS[safeChar] || CHARACTERS[0];
        const mesh = createCuteCharacterMesh(charData, false);
        if (typeof scene !== 'undefined' && scene) scene.add(mesh);
        const pos1 = typeof getPlayerSlotPosition === 'function' ? getPlayerSlotPosition(1, slot) : new THREE.Vector3(0, 0.5, 0);
        mesh.position.copy(pos1);

        players[slot] = {
          id: slot,
          name: newPlayer.name,
          char: charData,
          tile: 1,
          mesh,
          bobOffset: slot * 1.3,
          evoLevel: 0,
          skipTurns: 0,
          isBot: false,
          finishedRank: 0,
          itemCard: null,
          _itemShield: false,
          _traversedTiles: [],
          _finishSlowMoShown: false,
          stats: { ladders: 0, snakes: 0, duels: 0, boxes: 0, rolls: 0 }
        };
        if (typeof setupPlayersConfig !== 'undefined') {
          setupPlayersConfig[slot] = { name: newPlayer.name, charIndex: safeChar, isBot: false };
          setupPlayerCount = players.length;
        }
        if (typeof rearrangeTileOccupants === 'function') rearrangeTileOccupants(1);
        if (typeof updateHUD === 'function') updateHUD();

        list.push(newPlayer);
        state.roomPlayers = list;
        state.heartbeatLocalTs[String(slot)] = Date.now();

        const safeConfig = list.map((p, i) => ({
          name: (p && p.name) || (i === 0 ? 'Host' : `Pemain ${i + 1}`),
          charIndex: (p && Number.isInteger(p.charIndex)) ? p.charIndex : 0
        }));
        const syncData = buildTurnSyncPayload();

        const updates = {};
        updates[`players/${slot}`] = newPlayer;
        updates['game/playersConfig'] = safeConfig;
        updates['game/playersState'] = syncData.playersState;
        updates['game/collectedTiles'] = syncData.collectedTiles;
        updates['game/currentPlayerIdx'] = syncData.currentPlayerIdx;
        updates['game/finishOrder'] = syncData.finishOrder;
        updates['game/isGameOver'] = syncData.isGameOver;
        fbDb.ref(`rooms/${state.roomCode}`).update(updates).catch(() => {});

        fbDb.ref(`rooms/${state.roomCode}/events`).push({
          type: 'player_late_join',
          matchId: state.activeMatchId,
          slot,
          player: newPlayer,
          playersConfig: safeConfig,
          ...syncData
        }).catch(() => {});

        showToast(`🎉 ${newPlayer.name} masuk belakangan & langsung ikut main!`);
        sfx.playClick();
        renderMabarUI();
      }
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

  async function maybeStartGuestMatch() {
    if (state.mode !== 'guest' || !state.joinedOk || !fbDb || !state.roomCode) return;
    try {
      const [statusSnap, gameSnap] = await Promise.all([
        fbDb.ref(`rooms/${state.roomCode}/status`).once('value'),
        fbDb.ref(`rooms/${state.roomCode}/game`).once('value')
      ]);
      if (statusSnap.val() !== 'playing') return;
      const game = gameSnap.val();
      if (!game || !game.matchId) return;
      if (state.activeMatchId === game.matchId) return;

      const isRejoin = state.activeMatchId === null && Array.isArray(game.playersState) && game.playersState.length > 0;
      state.activeMatchId = game.matchId;
      state.hostConfirmedGameOver = !!game.isGameOver;
      window.__ut3dBouncingBack = false;
      attachSharedEventsListener(state.roomCode);

      const cfgSource = (Array.isArray(game.playersConfig) && game.playersConfig.length)
        ? game.playersConfig
        : state.roomPlayers.map((p, idx) => ({
            name: p.name || (idx === 0 ? 'Host' : `Pemain ${idx + 1}`),
            charIndex: Number.isInteger(p.charIndex) ? p.charIndex : 0
          }));

      startGame({
        ...game,
        playersConfig: cfgSource
      });
      updateChatUI();
      if (state.isSpectator) showToast('👀 Masuk sebagai Penonton! Suara & Chat aktif!');
      else if (isRejoin) showToast('🔄 Berhasil masuk ke permainan yang sedang berjalan!');
    } catch (e) {}
  }

  async function joinRoom(rawCode, opts = {}) {
    if (!fbDb) { showToast('Firebase belum siap, cek koneksi internet! 🌐'); return; }
    const code = (rawCode || '').trim().toUpperCase();
    if (code.length < 4) { showToast('Masukkan 5 huruf kode room dulu ya! 🔑'); return; }

    leaveRoom(true);
    if (opts.fromGesture && voice.autoMicWanted) {
      unlockAudioPool();
      preacquireMicStream();
    }

    state.roomCode = code;
    state.mode = 'guest';
    state.joinedOk = false;
    state.isSpectator = false;
    state.hostConfirmedGameOver = false;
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
    const isPlayingNow = initRoom.status === 'playing';
    const hasEmptySlot = initPlayers.length < 5 || initPlayers.some((p, i) => i > 0 && p.connected === false);
    const alreadyInRoom = initPlayers.some(p => p.clientId === myClientId);

    if (!hasEmptySlot && !alreadyInRoom && !isPlayingNow) {
      showToast('Room sudah penuh (maksimal 5 pemain)! 😅');
      leaveRoom(true);
      return;
    }

    state.roomRef = roomRef;
    try { sessionStorage.removeItem('ut3d_active_host_room'); } catch (e) {}

    // Jika permainan sudah mulai & penuh 5 orang -> masuk sebagai Penonton + Suara & Chat tetap aktif!
    const enterAsSpectator = isPlayingNow && !hasEmptySlot && !alreadyInRoom;
    let joinTimeout = null;

    if (!enterAsSpectator) {
      joinTimeout = setTimeout(() => {
        if (!state.joinedOk && state.mode === 'guest') {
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
      showToast(isPlayingNow ? `Room ${code} sedang main! Menyusul masuk... ⏳` : `Room ${code} ditemukan! Masuk ke lobby... ⏳`);
    }

    attachChatListener(code);
    startPendingSyncFlusher();

    state.infoRef = roomRef.child('info');
    state.infoRef.on('value', (snap) => {
      const infoEl = document.getElementById('mabar-lobby-info');
      if (infoEl && snap.val()) infoEl.textContent = snap.val();
    });

    if (enterAsSpectator) {
      state.isSpectator = true;
      state.joinedOk = true;
      state.mySlot = -1;
      state.roomPlayers = initPlayers;
      try { sessionStorage.setItem('ut3d_active_guest_room', code); } catch (e) {}
      attachConnectionMonitor();
      requestWakeLock();
      attachVoicePeersWatcher(code);
      if (voice.autoMicWanted && !voice.userMutedMic) enableRealTimeMic(true);
      maybeStartGuestMatch();
    }

    state.playersRef = roomRef.child('players');
    state.playersRef.on('value', (snap) => {
      if (state.mode !== 'guest') return;
      const list = normalizePlayers(snap.val());
      state.roomPlayers = list;
      if (state.isSpectator) { renderMabarUI(); return; }

      const slot = list.findIndex(p => p.clientId === myClientId);
      if (slot !== -1) {
        if (!state.joinedOk) {
          state.joinedOk = true;
          clearTimeout(joinTimeout);
          state.mySlot = slot;
          try { sessionStorage.setItem('ut3d_active_guest_room', code); } catch (e) {}
          registerMyPresence();
          attachConnectionMonitor();
          startHeartbeat();
          requestWakeLock();
          attachVoicePeersWatcher(code);
          showToast(`✅ Berhasil masuk Room ${code}!`);
          sfx.playClick();
          if (voice.autoMicWanted && !voice.userMutedMic) enableRealTimeMic(true);
          maybeStartGuestMatch();
        } else if (state.mySlot !== slot) {
          state.mySlot = slot;
          registerMyPresence();
        }
      }
      renderMabarUI();
    });

    state.statusRef = roomRef.child('status');
    state.statusRef.on('value', (snap) => {
      if (state.mode !== 'guest') return;
      if (!snap.exists()) {
        if (state.joinedOk) {
          clearTimeout(joinTimeout);
          showToast('🔌 Room ditutup oleh Host!');
          leaveRoom(true);
          if (isInGame()) returnToHome(false);
        }
        return;
      }
      const st = snap.val();
      if (st === 'playing') {
        maybeStartGuestMatch();
      } else if (st === 'lobby' && state.activeMatchId) {
        state.activeMatchId = null;
        state.hostConfirmedGameOver = false;
        state.pendingTurnSync = null;
        clearTimeout(state.winWaitTimer);
        if (state.eventsRef) { try { state.eventsRef.off(); } catch (e) {} state.eventsRef = null; }
        if (typeof returnToHome === 'function') returnToHome(true);
        showToast('🏠 Host kembali ke Lobby Room! Siap atur ronde berikutnya!');
      }
    });

    state.matchIdRef = roomRef.child('game/matchId');
    state.matchIdRef.on('value', (snap) => {
      if (state.mode !== 'guest' || !state.joinedOk) return;
      const mId = snap.val();
      if (mId && mId !== state.activeMatchId) {
        maybeStartGuestMatch();
      }
    });
  }

  function startMabarMatch() {
    if (state.mode !== 'host' || !fbDb || !state.roomCode) return;
    state.roomPlayers = state.roomPlayers.filter((p, idx) => idx === 0 || p.connected !== false);
    if (state.roomPlayers.length < 2) { showToast('Minimal 2 pemain untuk mulai mabar! 👥'); return; }

    cancelBotTakeoverTimer();
    clearTimeout(state.winWaitTimer);
    state.hostConfirmedGameOver = false;
    window.__ut3dBouncingBack = false;

    const newSeed = String(Date.now() + Math.floor(Math.random() * 99999));
    const matchId = 'm_' + Date.now();
    state.activeMatchId = matchId;
    state.seenEvents.clear();

    boardSeed = newSeed;
    applyLevel(currentLevelId);
    const mysteryTiles = buildMysteryBoxes();

    const playersObj = {};
    const safeConfig = [];
    state.roomPlayers.forEach((p, idx) => {
      const safeName = (p && p.name && String(p.name).trim())
        ? String(p.name).trim()
        : (idx === 0 ? ((state.myName || '').trim() || 'Host') : `Pemain ${idx + 1}`);
      const safeChar = (p && Number.isInteger(p.charIndex))
        ? p.charIndex
        : (idx === 0 ? (Number(state.myCharIndex) || 0) : 0);
      playersObj[idx] = {
        clientId: (p && p.clientId) || (idx === 0 ? myClientId : `p_${idx}`),
        name: safeName,
        charIndex: safeChar,
        connected: p ? p.connected !== false : true
      };
      safeConfig.push({ name: safeName, charIndex: safeChar });
    });

    const gamePayload = {
      matchId,
      boardSeed: newSeed,
      themeId: currentThemeId || 'kota',
      boardMode: currentBoardMode || 'petualangan',
      levelId: currentLevelId || 'mudah',
      prize: (document.getElementById('input-prize')?.value || '').trim(),
      playersConfig: safeConfig,
      mysteryTiles: Array.isArray(mysteryTiles) ? mysteryTiles : [],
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

    requestWakeLock();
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
    if (syncData.isGameOver) state.hostConfirmedGameOver = true;
    fbDb.ref(`rooms/${state.roomCode}/game`).update(syncData).catch(() => {});
    fbDb.ref(`rooms/${state.roomCode}/events`).push({ type: 'turn_sync', ...syncData }).catch(() => {});
  }

  function executeHostRoll() {
    if (!fbDb || !state.roomCode) return;
    cancelBotTakeoverTimer();
    const d1 = Math.floor(Math.random() * 6) + 1;
    const d2 = Math.floor(Math.random() * 6) + 1;
    fbDb.ref(`rooms/${state.roomCode}/events`).push({
      type: 'roll_exec', matchId: state.activeMatchId, slot: currentPlayerIdx, d1, d2
    }).catch(() => {});
    handleRollDice({ d1, d2 });
  }

  function requestRoll() {
    if (isAnimating || isGameOver) return;
    if (state.isSpectator) {
      showToast('👀 Kamu di Mode Penonton — suara & chat tetap aktif!');
      return;
    }
    if (currentPlayerIdx !== state.mySlot) {
      const curName = players[currentPlayerIdx]?.name || 'lawan';
      showToast(`⏳ Sabar ya, sekarang giliran ${curName}!`);
      return;
    }
    sendHeartbeatNow();
    if (state.mode === 'host') {
      executeHostRoll();
    } else if (state.mode === 'guest' && fbDb && state.roomCode) {
      const rb = document.getElementById('btn-roll');
      if (rb) rb.disabled = true;
      registerMyPresence();
      fbDb.ref(`rooms/${state.roomCode}/actions`).push({
        type: 'roll_req', slot: state.mySlot, clientId: myClientId, ts: Date.now()
      }).catch(() => {});

      clearTimeout(state.rollRetryTimer);
      state.rollRetryTimer = setTimeout(() => {
        if (state.mode === 'guest' && !isAnimating && !isGameOver && currentPlayerIdx === state.mySlot) {
          try { fbDb.goOnline(); } catch (e) {}
          registerMyPresence();
          if (rb) rb.disabled = false;
          showToast('🔄 Sinyal sempat tersendat, silakan ketuk Lempar Dadu lagi!');
        }
      }, 4200);
    }
  }

  function onTurnFinished() {
    if (state.mode !== 'host' || isAnimating) return;
    if (isGameOver) {
      cancelBotTakeoverTimer();
      broadcastTurnSync();
      return;
    }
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

  function sendEmote(emoji) {
    if (!isActive() || !fbDb || !state.roomCode || state.isSpectator || state.mySlot < 0) return;
    if (typeof spawnPlayerEmote === 'function') spawnPlayerEmote(state.mySlot, emoji);
    fbDb.ref(`rooms/${state.roomCode}/events`).push({
      type: 'emote', slot: state.mySlot, emoji, senderId: myClientId
    }).catch(() => {});
  }

  function playAgain() {
    if (state.mode === 'host') startMabarMatch();
    else showToast('⏳ Menunggu Host menekan Main Lagi...');
  }

  function backToLobby() {
    cancelBotTakeoverTimer();
    clearTimeout(state.winWaitTimer);
    state.hostConfirmedGameOver = false;
    state.pendingTurnSync = null;
    window.__ut3dBouncingBack = false;

    if (state.mode === 'host' && fbDb && state.roomCode) {
      state.activeMatchId = null;
      state.seenEvents.clear();
      state.roomPlayers = state.roomPlayers.filter((p, idx) => idx === 0 || p.connected !== false);
      const playersObj = {};
      state.roomPlayers.forEach((p, idx) => { playersObj[idx] = p; });

      fbDb.ref(`rooms/${state.roomCode}`).update({
        status: 'lobby', players: playersObj, game: null, events: null, actions: null,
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
    if (isActive() && state.joinedOk && !state.isSpectator && fbDb && state.roomCode && state.mySlot >= 0 && state.roomPlayers[state.mySlot]) {
      state.roomPlayers[state.mySlot].name = cleanName;
      state.roomPlayers[state.mySlot].charIndex = state.myCharIndex;
      fbDb.ref(`rooms/${state.roomCode}/players/${state.mySlot}`).update({
        name: cleanName, charIndex: state.myCharIndex
      }).catch(() => {});
    }
    renderMabarUI();
  }

  function kickPlayer(slotIdx) {
    if (state.mode !== 'host' || !fbDb || !state.roomCode) return;
    if (!Number.isInteger(slotIdx) || slotIdx <= 0 || slotIdx >= state.roomPlayers.length) return;

    const target = state.roomPlayers[slotIdx];
    const targetName = target ? (target.name || `Pemain ${slotIdx + 1}`) : `Pemain ${slotIdx + 1}`;
    const kickedClientId = target ? target.clientId : '';

    if (state.botTakeoverSlot === slotIdx) cancelBotTakeoverTimer();
    state.roomPlayers.splice(slotIdx, 1);
    const playersObj = {};
    state.roomPlayers.forEach((p, idx) => { playersObj[idx] = p; });

    showToast(`👢 ${targetName} dikeluarkan dari room!`);
    sfx.playClick();

    let syncPayload = null;
    if (isInGame() && Array.isArray(players) && players[slotIdx]) {
      if (players[slotIdx].mesh && typeof scene !== 'undefined') scene.remove(players[slotIdx].mesh);
      players.splice(slotIdx, 1);
      players.forEach((p, idx) => {
        p.id = idx;
        if (p.mesh && typeof getPlayerSlotPosition === 'function') p.mesh.position.copy(getPlayerSlotPosition(p.tile, idx));
      });

      if (currentPlayerIdx >= players.length) currentPlayerIdx = 0;
      const activeIds = new Set(players.map(p => p.id));
      finishOrder = finishOrder.filter(id => activeIds.has(id));
      if (typeof updateHUD === 'function') updateHUD();

      const updatedConfig = state.roomPlayers.map(p => ({ name: p.name, charIndex: p.charIndex }));
      syncPayload = { playersConfig: updatedConfig, ...buildTurnSyncPayload() };
      fbDb.ref(`rooms/${state.roomCode}/game`).update(syncPayload).catch(() => {});
    }

    fbDb.ref(`rooms/${state.roomCode}/players`).set(playersObj);
    fbDb.ref(`rooms/${state.roomCode}/events`).push({
      type: 'player_kicked', matchId: state.activeMatchId, kickedClientId, kickedName: targetName, ...(syncPayload || {})
    });
  }

  function leaveRoom(silent = false, clearSaved = true) {
    leaveVoiceChat(true);
    stopHeartbeat();
    stopPendingSyncFlusher();
    cancelBotTakeoverTimer();
    releaseWakeLock();
    clearTimeout(state.winWaitTimer);
    if (typeof window._stopLobbyMicTest === 'function') window._stopLobbyMicTest(true);

    if (clearSaved) {
      try {
        sessionStorage.removeItem('ut3d_active_host_room');
        sessionStorage.removeItem('ut3d_active_guest_room');
      } catch (e) {}
    }

    if (fbDb && state.roomCode) {
      if (state.mode === 'host') {
        fbDb.ref(`rooms/${state.roomCode}`).remove().catch(() => {});
      } else if (state.mode === 'guest' && state.joinedOk && !state.isSpectator && state.mySlot > 0) {
        fbDb.ref(`rooms/${state.roomCode}/players/${state.mySlot}/connected`).set(false).catch(() => {});
      }
    }

    detachFirebaseListeners();
    clearChatBox();
    state.pendingRollSlot = null;
    state.activeMatchId = null;
    state.seenEvents.clear();
    state.joinedOk = false;
    state.isSpectator = false;
    state.hostConfirmedGameOver = false;
    state.heartbeatLocalTs = {};
    clearTimeout(state.rollRetryTimer);
    state.mode = 'offline';
    state.roomCode = '';
    state.roomPlayers = [];
    state.mySlot = 0;
    window.__ut3dBouncingBack = false;
    updateConnStatusPill();
    renderMabarUI();
    if (!silent) showToast('Keluar dari room mabar.');
  }

  // =========================================================================
  // PANEL TES MIC & METER SUARA DI LOBBY
  // =========================================================================
  function initLobbyMicTestUI() {
    const lobbyBox = document.getElementById('mabar-lobby-box');
    if (!lobbyBox || document.getElementById('mabar-mic-test-box')) return;

    let testStream = null, audioCtx = null, analyser = null, gainNode = null, rafId = null;
    let isTesting = false, hearSelf = false, detectedVoice = false;

    const wrap = document.createElement('div');
    wrap.id = 'mabar-mic-test-box';
    wrap.className = 'mt-2 p-2.5 rounded-2xl bg-slate-900/80 border border-white/25 text-white';
    wrap.innerHTML = `
      <div class="flex items-center justify-between gap-2">
        <button id="btn-mic-test-toggle" type="button" class="btn-juicy bg-gradient-to-r from-cyan-500 to-blue-600 text-white text-[11px] font-black px-3 py-1.5 rounded-xl border border-white/60">
          🎤 Tes Mic
        </button>
        <button id="btn-mic-test-hear" type="button" class="btn-juicy hidden bg-slate-700 text-slate-200 text-[11px] font-black px-2.5 py-1.5 rounded-xl border border-white/40">
          🔈 Dengar: OFF
        </button>
        <span id="mic-test-status" class="text-[10px] font-bold text-slate-300 flex-1 text-right truncate">
          Cek suara sebelum main
        </span>
      </div>
      <div id="mic-test-meter-wrap" class="hidden mt-2">
        <div class="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden border border-white/20">
          <div id="mic-test-bar" class="h-full w-0 rounded-full transition-all duration-75 bg-emerald-400"></div>
        </div>
      </div>
    `;
    lobbyBox.appendChild(wrap);

    const btnToggle = document.getElementById('btn-mic-test-toggle');
    const btnHear = document.getElementById('btn-mic-test-hear');

    function stopMicTest(silent = false) {
      isTesting = false; hearSelf = false;
      if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
      if (testStream) { testStream.getTracks().forEach(t => { try { t.stop(); } catch (e) {} }); testStream = null; }
      if (audioCtx) { try { audioCtx.close(); } catch (e) {} audioCtx = null; }
      analyser = null; gainNode = null;

      const statusEl = document.getElementById('mic-test-status');
      const meterWrap = document.getElementById('mic-test-meter-wrap');
      const barEl = document.getElementById('mic-test-bar');
      if (barEl) barEl.style.width = '0%';
      if (meterWrap) meterWrap.classList.add('hidden');
      if (btnHear) btnHear.classList.add('hidden');
      if (btnToggle) {
        btnToggle.textContent = '🎤 Tes Mic';
        btnToggle.className = 'btn-juicy bg-gradient-to-r from-cyan-500 to-blue-600 text-white text-[11px] font-black px-3 py-1.5 rounded-xl border border-white/60';
      }
      if (statusEl && !silent) statusEl.textContent = 'Cek suara sebelum main';
    }
    window._stopLobbyMicTest = stopMicTest;

    async function startMicTest() {
      leaveVoiceMesh();
      if (voice.localStream) {
        voice.localStream.getTracks().forEach(t => { try { t.stop(); } catch (e) {} });
        voice.localStream = null;
      }
      voice.hasMic = false;
      updateMicUI();
      unlockAudioPool();

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        showToast('Browser tidak mendukung tes mic. ❌');
        return;
      }
      const statusEl = document.getElementById('mic-test-status');
      const meterWrap = document.getElementById('mic-test-meter-wrap');
      const barEl = document.getElementById('mic-test-bar');
      try {
        testStream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
          video: false
        });
      } catch (e) {
        if (statusEl) statusEl.textContent = '❌ Izin mic ditolak';
        showToast('Izinkan akses mikrofon di browser HP dulu ya! 🎙️');
        return;
      }

      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AudioCtx();
      if (audioCtx.state === 'suspended') await audioCtx.resume();
      const source = audioCtx.createMediaStreamSource(testStream);
      analyser = audioCtx.createAnalyser(); analyser.fftSize = 256;
      gainNode = audioCtx.createGain(); gainNode.gain.value = 0.0;
      source.connect(analyser); source.connect(gainNode); gainNode.connect(audioCtx.destination);

      isTesting = true; hearSelf = false; detectedVoice = false;
      if (meterWrap) meterWrap.classList.remove('hidden');
      if (btnHear) {
        btnHear.classList.remove('hidden');
        btnHear.textContent = '🔈 Dengar: OFF';
        btnHear.className = 'btn-juicy bg-slate-700 text-slate-200 text-[11px] font-black px-2.5 py-1.5 rounded-xl border border-white/40';
      }
      btnToggle.textContent = '⏹️ Stop Tes';
      btnToggle.className = 'btn-juicy bg-gradient-to-r from-rose-500 to-red-600 text-white text-[11px] font-black px-3 py-1.5 rounded-xl border border-white/60';
      if (statusEl) statusEl.textContent = 'Ngomong "Tes 1 2 3"...';

      const dataArr = new Uint8Array(analyser.fftSize);
      function loopMeter() {
        if (!isTesting || !analyser) return;
        rafId = requestAnimationFrame(loopMeter);
        analyser.getByteTimeDomainData(dataArr);
        let sum = 0;
        for (let i = 0; i < dataArr.length; i++) {
          const v = (dataArr[i] - 128) / 128;
          sum += v * v;
        }
        const pct = Math.min(100, Math.round(Math.sqrt(sum / dataArr.length) * 380));
        if (barEl) {
          barEl.style.width = `${pct}%`;
          barEl.className = `h-full rounded-full transition-all duration-75 ${
            pct > 75 ? 'bg-rose-500' : (pct > 40 ? 'bg-amber-400' : 'bg-emerald-400')
          }`;
        }
        if (pct > 12 && !detectedVoice) {
          detectedVoice = true;
          if (statusEl) statusEl.textContent = '✅ Mic Bagus! Suara masuk';
        }
      }
      loopMeter();
    }

    btnToggle.onclick = () => { sfx.playClick(); if (isTesting) stopMicTest(); else startMicTest(); };
    btnHear.onclick = () => {
      sfx.playClick();
      hearSelf = !hearSelf;
      if (gainNode) gainNode.gain.value = hearSelf ? 0.9 : 0.0;
      btnHear.textContent = hearSelf ? '🔊 Dengar: ON' : '🔈 Dengar: OFF';
      btnHear.className = `btn-juicy text-[11px] font-black px-2.5 py-1.5 rounded-xl border border-white/40 ${
        hearSelf ? 'bg-amber-500 text-slate-950' : 'bg-slate-700 text-slate-200'
      }`;
    };
  }

  function bindMabarUI() {
    ensureMicButtons();
    initLobbyMicTestUI();
    installWinSafetyGuard();

    const inpName = document.getElementById('mabar-my-name');
    if (inpName) {
      inpName.value = state.myName;
      inpName.oninput = (e) => updateMyProfile(e.target.value, null);
    }

    const openMabarPicker = () => {
      window.isPickingMabarChar = true;
      sfx.playClick();
      const maxChar = (Array.isArray(CHARACTERS) && CHARACTERS.length) ? CHARACTERS.length - 1 : 0;
      const safeIdx = Math.max(0, Math.min(maxChar, Number(state.myCharIndex) || 0));
      state.myCharIndex = safeIdx;
      pickerCharIdx = safeIdx;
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
        if (state.chatOpen) { state.unreadChat = 0; setTimeout(() => chatInput?.focus(), 60); }
        updateChatUI();
      };
    }

    if (btnCloseChat) {
      btnCloseChat.onclick = () => { sfx.playClick(); state.chatOpen = false; updateChatUI(); };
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
    if (btnHost) btnHost.onclick = () => { sfx.playClick(); createRoom(null, { fromGesture: true }); };

    const btnJoin = document.getElementById('btn-mabar-join');
    if (btnJoin) btnJoin.onclick = () => {
      sfx.playClick();
      joinRoom(document.getElementById('mabar-join-code')?.value, { fromGesture: true });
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
        `1. Klik link di bawah ini (otomatis masuk room & Mic langsung aktif!)`,
        `2. Kalau permainan sudah mulai, tetap bisa langsung menyusul masuk!`,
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
      joinRoom(cleanCode, { fromGesture: false, fromLink: true });
    } else {
      let savedHostRoom = '';
      let savedGuestRoom = '';
      try {
        savedHostRoom = sessionStorage.getItem('ut3d_active_host_room') || '';
        savedGuestRoom = sessionStorage.getItem('ut3d_active_guest_room') || '';
      } catch (e) {}
      if (savedHostRoom && savedHostRoom.length >= 4) {
        if (typeof switchSetupTab === 'function') switchSetupTab('mabar');
        createRoom(savedHostRoom);
      } else if (savedGuestRoom && savedGuestRoom.length >= 4) {
        if (typeof switchSetupTab === 'function') switchSetupTab('mabar');
        joinRoom(savedGuestRoom);
      }
    }

    const btnStart = document.getElementById('btn-mabar-start');
    if (btnStart) btnStart.onclick = () => {
      sfx.playClick();
      if (typeof window._stopLobbyMicTest === 'function') window._stopLobbyMicTest(true);
      startMabarMatch();
    };

    const btnLeave = document.getElementById('btn-mabar-leave');
    if (btnLeave) btnLeave.onclick = () => { sfx.playClick(); leaveRoom(false); };

    renderMabarUI();
  }

  window.addEventListener('load', bindMabarUI);

  window.addEventListener('online', () => {
    if (isActive() && fbDb && state.roomCode) {
      try { fbDb.goOnline(); } catch (e) {}
      registerMyPresence();
      sendHeartbeatNow();
      updateConnStatusPill();
    }
  });

  window.addEventListener('offline', () => {
    state.fbOnline = false;
    updateConnStatusPill();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && isActive() && fbDb && state.roomCode) {
      try { fbDb.goOnline(); } catch (e) {}
      registerMyPresence();
      sendHeartbeatNow();
      requestWakeLock();
      Object.values(voice.peerAudios).forEach(a => a.play().catch(() => {}));
    }
  });

  window.Mabar = {
    isActive,
    get mySlot() { return state.mySlot; },
    get mode() { return state.mode; },
    get isSpectator() { return state.isSpectator; },
    requestRoll,
    sendEmote,
    playAgain,
    backToLobby,
    kickPlayer,
    leaveRoom,
    broadcastLobby,
    updateMyProfile,
    checkDisconnectedTurn,
    onTurnFinished,
    toggleVoiceMic
  };
})();
