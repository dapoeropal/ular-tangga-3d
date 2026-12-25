// =========================================================================
// MONOPOLI-MABAR.JS V4.8 — MULTI-KOTA (KUDUS, SEMARANG, JOGJA) + REJOIN
// + SIMPAN STATE OTOMATIS + AUTO-RECLAIM SLOT OFFLINE + VOICE CHAT V3
// + PANEL 🎤 TES MIC DI LOBBY + ANTI-PUTUS + WAKE LOCK
// =========================================================================
window.MonoMabar = (function () {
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

  const SILENT_WAV = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';
  const BOT_GRACE_MS = 12000;

  let db = null;
  try {
    if (typeof firebase !== 'undefined') {
      if (!firebase.apps.length) firebase.initializeApp(firebaseConfig);
      db = firebase.database();
    }
  } catch (e) {
    console.error('Firebase Monopoli init error:', e);
  }

  let mode = 'offline'; // 'offline' | 'host' | 'guest'
  let roomCode = '';
  let lastRoomCode = (() => {
    try { return localStorage.getItem('mono_last_room_code') || ''; } catch (e) { return ''; }
  })();
  let myUid = (() => {
    try {
      let id = sessionStorage.getItem('mono_client_id');
      if (!id) {
        id = 'c_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
        sessionStorage.setItem('mono_client_id', id);
      }
      return id;
    } catch (e) {
      return 'c_' + Math.random().toString(36).slice(2, 10);
    }
  })();

  let roomRef = null, playersRef = null, settingsRef = null, statusRef = null;
  let actionsRef = null, chatRef = null, connRef = null;
  let roomPlayersObj = {};
  let roomSettings = { arena: 'nusantara', startCash: 1500000, boardShape: 'klasik', cityId: 'kudus' };
  let joinedOk = false;
  let matchStarted = false;
  let fbOnline = true;
  let wakeLock = null;
  let unreadChat = 0;
  let actionQueue = [];
  let processingQueue = false;
  let processedActionIds = new Set();
  let offlineSince = {};
  let botGraceTimer = null;
  let callbacks = {};

  function setMyUid(newUid) {
    myUid = newUid;
    try { sessionStorage.setItem('mono_client_id', newUid); } catch (e) {}
  }

  function rememberLastRoom(code) {
    if (!code) return;
    lastRoomCode = code;
    try { localStorage.setItem('mono_last_room_code', code); } catch (e) {}
  }

  function playClick() {
    try { if (typeof sfx !== 'undefined' && sfx && sfx.playClick) sfx.playClick(); } catch (e) {}
  }

  function toast(msg) {
    if (typeof window.showToast === 'function') window.showToast(msg);
  }

  function genRoomCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let s = '';
    for (let i = 0; i < 5; i++) s += chars[Math.floor(Math.random() * chars.length)];
    return s;
  }

  function isActive() {
    return mode === 'host' || mode === 'guest';
  }

  function getMyDisplayName() {
    const inp = document.getElementById('mm-my-name')?.value?.trim();
    if (inp) return inp;
    if (roomPlayersObj?.[myUid]?.name) return roomPlayersObj[myUid].name;
    return mode === 'host' ? 'Host' : 'Pemain';
  }

  // =========================================================================
  // REALTIME VOICE CHAT V3 — SAMA DENGAN MABAR.JS ULAR TANGGA!
  // =========================================================================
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
    myPeerRef: null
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
          p.then(() => { slot.el.pause(); slot.unlocked = true; }).catch(() => {});
        } else {
          slot.unlocked = true;
        }
      } catch (e) {}
    });
  }

  function onFirstTouchAutoMic() {
    unlockAudioPool();
    if (isActive() && joinedOk && voice.pendingAutoMic && !voice.hasMic && !voice.userMutedMic) {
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
    let pill = document.getElementById('mono-voice-pill');
    if (!pill) {
      pill = document.createElement('button');
      pill.id = 'mono-voice-pill';
      pill.type = 'button';
      pill.style.cssText = 'position:fixed;bottom:14px;left:12px;z-index:60;';
      pill.onclick = () => {
        unlockAudioPool();
        Object.values(voice.peerAudios).forEach(a => a.play().catch(() => {}));
        if (voice.pendingAutoMic && !voice.hasMic) {
          voice.pendingAutoMic = false;
          enableRealTimeMic(false);
        } else if (voice.speakerBlocked) {
          voice.speakerBlocked = false;
          updateVoiceStatusPill();
          toast('🔊 Speaker suara teman dibuka!');
        } else {
          reconnectAllPeers(true);
          toast('🔄 Menyegarkan jalur suara (Force TURN)...');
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
    let hudMic = document.getElementById('btn-mono-mic');
    if (!hudMic) {
      const chatBtn = document.getElementById('btn-mono-chat');
      hudMic = document.createElement('button');
      hudMic.id = 'btn-mono-mic';
      hudMic.type = 'button';
      hudMic.title = 'Mic Real-Time On/Mute';
      hudMic.onclick = () => toggleVoiceMic();
      if (chatBtn && chatBtn.parentElement) {
        hudMic.className = 'btn-juicy hidden bg-indigo-500 text-white text-xs font-black w-9 h-9 rounded-xl border-2 border-white shadow flex items-center justify-center';
        chatBtn.parentElement.insertBefore(hudMic, chatBtn);
      }
    }

    let lobbyMic = document.getElementById('btn-mm-mic-lobby');
    const lobbyBox = document.getElementById('mm-lobby-box');
    if (!lobbyMic && lobbyBox) {
      lobbyMic = document.createElement('button');
      lobbyMic.id = 'btn-mm-mic-lobby';
      lobbyMic.type = 'button';
      lobbyMic.className = 'btn-juicy w-full mt-2 py-2 px-3 rounded-2xl font-display font-bold text-xs sm:text-sm border-2 border-white shadow flex items-center justify-center gap-1.5 text-white bg-gradient-to-r from-indigo-500 to-sky-500';
      lobbyMic.onclick = () => toggleVoiceMic();
      lobbyBox.appendChild(lobbyMic);
    }
  }

  function updateMicUI() {
    ensureMicButtons();
    const active = isActive();
    const hudMic = document.getElementById('btn-mono-mic');
    const lobbyMic = document.getElementById('btn-mm-mic-lobby');
    const connectedCount = Object.values(voice.peerStates).filter(s => s === 'connected').length;

    if (hudMic) {
      hudMic.classList.toggle('hidden', !active);
      if (!voice.hasMic) {
        hudMic.textContent = '🎙️';
        hudMic.className = `btn-juicy ${!active ? 'hidden ' : ''}bg-indigo-600 text-white text-xs font-black w-9 h-9 rounded-xl border-2 border-white shadow flex items-center justify-center`;
      } else if (voice.muted) {
        hudMic.textContent = '🔇';
        hudMic.className = `btn-juicy ${!active ? 'hidden ' : ''}bg-rose-600 text-white text-xs font-black w-9 h-9 rounded-xl border-2 border-white shadow flex items-center justify-center`;
      } else {
        hudMic.textContent = '🎙️';
        hudMic.className = `btn-juicy ${!active ? 'hidden ' : ''}bg-emerald-500 text-white text-xs font-black w-9 h-9 rounded-xl border-2 border-white ring-2 ring-emerald-300 shadow flex items-center justify-center`;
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
    if (!db || !roomCode) return;
    db.ref(`mono_rooms/${roomCode}/voice/signals/${targetId}`).push({
      from: myUid,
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
          toast(`🟢 Suara Real-Time tersambung dengan ${pName}!`);
        }
      } else if (cState === 'failed' || iState === 'failed') {
        clearPeerWatchdog(peerId);
        voice.peerStates[peerId] = 'failed';
        updateMicUI();
        if (voice.meshJoined && voice.peerInfo[peerId] && !voice.forcedRelay[peerId]) {
          setTimeout(() => {
            if (voice.meshJoined && voice.peerInfo[peerId] && voice.peerStates[peerId] !== 'connected') {
              if (myUid > peerId) {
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
          if (myUid > peerId) {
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
      .catch(err => console.warn('Mono Voice queue err:', err));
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
    if (!voice.meshJoined || !msg || !msg.from || msg.from === myUid) return;
    const peerId = msg.from;

    enqueuePeerTask(peerId, async () => {
      if (!voice.meshJoined) return;

      if (msg.type === 'retry_relay') {
        if (myUid > peerId && voice.peerInfo[peerId]) {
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
      if (myUid > peerId) initiateVoiceOffer(peerId, forceRelay);
      else sendVoiceSignal(peerId, { type: 'retry_relay' });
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
    if (!isActive() || !db || !roomCode) return;
    if (voice.meshJoined && voice.myPeerRef) return;
    if (voice.meshJoinPromise) return voice.meshJoinPromise;

    voice.meshJoinPromise = (async () => {
      voice.meshJoined = true;
      const code = roomCode;
      const myName = getMyDisplayName();

      voice.sigRef = db.ref(`mono_rooms/${code}/voice/signals/${myUid}`);
      await voice.sigRef.remove().catch(() => {});
      try { voice.sigRef.onDisconnect().remove(); } catch (e) {}
      voice.sigRef.on('child_added', (snap) => {
        const val = snap.val();
        snap.ref.remove().catch(() => {});
        handleVoiceSignal(val);
      });

      voice.myPeerRef = db.ref(`mono_rooms/${code}/voice/peers/${myUid}`);
      try { voice.myPeerRef.onDisconnect().remove(); } catch (e) {}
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
    voice.peersWatchRef = db.ref(`mono_rooms/${code}/voice/peers`);
    voice.peersWatchRef.on('value', async (snap) => {
      if (!isActive() || roomCode !== code) return;
      const raw = snap.val() || {};
      const nextPeers = {};
      let anySpeakerActive = voice.hasMic;

      Object.keys(raw).forEach(pid => {
        if (pid === myUid) return;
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
        if (!voice.pcs[pid] && myUid > pid) {
          initiateVoiceOffer(pid, false);
        }
      });

      updateMicUI();
    });
  }

  async function enableRealTimeMic(isAuto = false) {
    if (!isActive() || !db || !roomCode) {
      if (!isAuto) toast('Masuk Room Mabar dulu untuk pakai Mic! 🎙️');
      return;
    }
    if (voice.hasMic) return;
    if (typeof window._stopMonoLobbyMicTest === 'function') window._stopMonoLobbyMicTest(true);
    unlockAudioPool();

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      if (!isAuto) toast('Browser tidak mendukung Mic WebRTC (pastikan HTTPS). ❌');
      return;
    }

    const stream = await preacquireMicStream();
    if (!stream || !isActive() || !roomCode) {
      if (isAuto && isActive()) {
        voice.pendingAutoMic = true;
        updateVoiceStatusPill();
        toast('🎙️ Sentuh layar sekali untuk aktifkan Mic & Suara otomatis!');
      } else if (!isAuto) {
        toast('Izin mikrofon ditolak! Aktifkan izin Mic di browser HP. 🎙️');
      }
      return;
    }

    voice.hasMic = true;
    voice.muted = false;
    voice.userMutedMic = false;
    voice.pendingAutoMic = false;
    const myName = getMyDisplayName();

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
      if (!voice.pcs[pid] && myUid > pid) {
        initiateVoiceOffer(pid, false);
      }
    });

    updateMicUI();
    toast('🎙️ Mic Real-Time OTOMATIS AKTIF! Langsung bisa ngobrol!');
  }

  function leaveVoiceChat() {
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
  }

  function toggleVoiceMic() {
    playClick();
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
    toast(voice.muted ? '🔇 Mic DIMUTE (suara teman tetap terdengar)' : '🎙️ Mic AKTIF kembali!');
  }

  // =========================================================================
  // PANEL 🎤 TES MIC & METER SUARA DI LOBBY
  // =========================================================================
  function initLobbyMicTestUI() {
    const lobbyBox = document.getElementById('mm-lobby-box');
    if (!lobbyBox || document.getElementById('mono-mic-test-box')) return;

    let testStream = null, audioCtx = null, analyser = null, gainNode = null, rafId = null;
    let isTesting = false, hearSelf = false, detectedVoice = false;

    const wrap = document.createElement('div');
    wrap.id = 'mono-mic-test-box';
    wrap.className = 'mt-2 p-2.5 rounded-2xl bg-slate-900/85 border border-white/25 text-white';
    wrap.innerHTML = `
      <div class="flex items-center justify-between gap-2">
        <button id="btn-mono-mic-test-toggle" type="button" class="btn-juicy bg-gradient-to-r from-cyan-500 to-blue-600 text-white text-[11px] font-black px-3 py-1.5 rounded-xl border border-white/60">
          🎤 Tes Mic
        </button>
        <button id="btn-mono-mic-test-hear" type="button" class="btn-juicy hidden bg-slate-700 text-slate-200 text-[11px] font-black px-2.5 py-1.5 rounded-xl border border-white/40">
          🔈 Dengar: OFF
        </button>
        <span id="mono-mic-test-status" class="text-[10px] font-bold text-slate-300 flex-1 text-right truncate">
          Cek suara sebelum main
        </span>
      </div>
      <div id="mono-mic-test-meter-wrap" class="hidden mt-2">
        <div class="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden border border-white/20">
          <div id="mono-mic-test-bar" class="h-full w-0 rounded-full transition-all duration-75 bg-emerald-400"></div>
        </div>
      </div>
    `;
    lobbyBox.appendChild(wrap);

    const btnToggle = document.getElementById('btn-mono-mic-test-toggle');
    const btnHear = document.getElementById('btn-mono-mic-test-hear');

    function stopMicTest(silent = false) {
      isTesting = false; hearSelf = false;
      if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
      if (testStream) { testStream.getTracks().forEach(t => { try { t.stop(); } catch (e) {} }); testStream = null; }
      if (audioCtx) { try { audioCtx.close(); } catch (e) {} audioCtx = null; }
      analyser = null; gainNode = null;

      const statusEl = document.getElementById('mono-mic-test-status');
      const meterWrap = document.getElementById('mono-mic-test-meter-wrap');
      const barEl = document.getElementById('mono-mic-test-bar');
      if (barEl) barEl.style.width = '0%';
      if (meterWrap) meterWrap.classList.add('hidden');
      if (btnHear) btnHear.classList.add('hidden');
      if (btnToggle) {
        btnToggle.textContent = '🎤 Tes Mic';
        btnToggle.className = 'btn-juicy bg-gradient-to-r from-cyan-500 to-blue-600 text-white text-[11px] font-black px-3 py-1.5 rounded-xl border border-white/60';
      }
      if (statusEl && !silent) statusEl.textContent = 'Cek suara sebelum main';
    }
    window._stopMonoLobbyMicTest = stopMicTest;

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
        toast('Browser tidak mendukung tes mic. ❌');
        return;
      }
      const statusEl = document.getElementById('mono-mic-test-status');
      const meterWrap = document.getElementById('mono-mic-test-meter-wrap');
      const barEl = document.getElementById('mono-mic-test-bar');

      try {
        testStream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
          video: false
        });
      } catch (e) {
        if (statusEl) statusEl.textContent = '❌ Izin mic ditolak';
        toast('Izinkan akses mikrofon di browser HP dulu ya! 🎙️');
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

    btnToggle.onclick = () => {
      playClick();
      if (isTesting) {
        stopMicTest();
        if (isActive() && !voice.userMutedMic) enableRealTimeMic(false);
      } else {
        startMicTest();
      }
    };
    btnHear.onclick = () => {
      playClick();
      hearSelf = !hearSelf;
      if (gainNode) gainNode.gain.value = hearSelf ? 0.9 : 0.0;
      btnHear.textContent = hearSelf ? '🔊 Dengar: ON' : '🔈 Dengar: OFF';
      btnHear.className = `btn-juicy text-[11px] font-black px-2.5 py-1.5 rounded-xl border border-white/40 ${
        hearSelf ? 'bg-amber-500 text-slate-950' : 'bg-slate-700 text-slate-200'
      }`;
    };
  }

  // =========================================================================
  // WAKE LOCK, PRESENCE, LOBBY, MULTI-KOTA & REJOIN STATE SYNC
  // =========================================================================
  async function requestWakeLock() {
    try {
      if ('wakeLock' in navigator && !wakeLock && isActive()) {
        wakeLock = await navigator.wakeLock.request('screen');
        wakeLock.addEventListener('release', () => { wakeLock = null; });
      }
    } catch (e) {}
  }

  function releaseWakeLock() {
    try { if (wakeLock) { wakeLock.release().catch(() => {}); wakeLock = null; } } catch (e) {}
  }

  function updateConnStatusPill() {
    let pill = document.getElementById('mono-conn-pill');
    if (!pill) {
      pill = document.createElement('div');
      pill.id = 'mono-conn-pill';
      pill.style.cssText = 'position:fixed;top:52px;right:12px;z-index:60;pointer-events:none;';
      document.body.appendChild(pill);
    }
    if (!isActive() || fbOnline) { pill.classList.add('hidden'); return; }
    pill.classList.remove('hidden');
    pill.className = 'bg-amber-500/95 text-slate-950 text-[10px] font-black px-2.5 py-1 rounded-full border border-white shadow-lg animate-pulse';
    pill.textContent = '🟡 Menyambung ulang jaringan...';
  }

  function registerMyPresence() {
    if (!db || !roomCode || !isActive() || !joinedOk) return;
    const pRef = db.ref(`mono_rooms/${roomCode}/players/${myUid}/connected`);
    try { pRef.onDisconnect().set(false); } catch (e) {}
    pRef.set(true).catch(() => {});
  }

  function attachConnectionMonitor() {
    if (!db) return;
    if (connRef) { try { connRef.off(); } catch (e) {} }
    connRef = db.ref('.info/connected');
    connRef.on('value', (snap) => {
      fbOnline = !!snap.val();
      updateConnStatusPill();
      if (fbOnline && isActive() && roomCode && joinedOk) registerMyPresence();
    });
  }

  function getOrderedPlayers(playersObj) {
    if (!playersObj) return [];
    return Object.entries(playersObj)
      .map(([uid, val]) => ({ uid, ...val }))
      .sort((a, b) => (a.joinedAt || 0) - (b.joinedAt || 0));
  }

  function renderLobbyUI() {
    ensureMicButtons();
    initLobbyMicTestUI();
    const menuBox = document.getElementById('mm-menu-box');
    const lobbyBox = document.getElementById('mm-lobby-box');
    const footerStart = document.getElementById('btn-mono-start');
    if (!menuBox || !lobbyBox) return;

    const active = isActive() && joinedOk;
    menuBox.classList.toggle('hidden', active);
    lobbyBox.classList.toggle('hidden', !active);
    if (footerStart) {
      const mabarTabOpen = !document.getElementById('mtab-mabar')?.classList.contains('hidden');
      footerStart.classList.toggle('hidden', active && mabarTabOpen);
    }
    updateMicUI();
    if (!active) return;

    const isHost = mode === 'host';
    document.getElementById('mm-role-badge').textContent = isHost ? '👑 HOST ROOM' : '🎮 TAMU ROOM';
    document.getElementById('mm-room-code').textContent = roomCode;
    const ar = window.MonoData.ARENAS[roomSettings.arena] || window.MonoData.ARENAS.nusantara;
    const ct = window.MonoCities ? window.MonoCities.getById(roomSettings.cityId) : { icon: '🕌', shortName: 'Kudus' };
    document.getElementById('mm-lobby-info').textContent = `${ct.icon} ${ct.shortName} • ${ar.icon} ${ar.name} • 💰 ${window.MonoData.formatRpShort(roomSettings.startCash || 1500000)}`;

    const list = getOrderedPlayers(roomPlayersObj);
    const pEl = document.getElementById('mm-players-list');
    const chars = window.MonoChars.getAll();
    pEl.innerHTML = '';
    list.forEach((p, idx) => {
      const ch = chars[p.charIndex] || chars[0];
      const online = p.isBot || p.connected !== false;
      const div = document.createElement('div');
      div.className = `flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl border-2 text-xs font-extrabold ${
        p.uid === myUid ? 'bg-sky-100 border-sky-400 text-indigo-950' : 'bg-white border-sky-200 text-slate-800'
      }`;
      div.innerHTML = `
        <div class="flex items-center gap-2 min-w-0">
          <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${window.MonoData.PLAYER_COLORS[idx % 4]}"></span>
          <span class="text-lg leading-none">${ch.emoji}</span>
          <span class="truncate">${p.name} ${p.isHost ? '👑' : ''} ${p.uid === myUid ? '(Kamu)' : ''}</span>
        </div>
        <div class="flex items-center gap-1 shrink-0">
          <span class="text-[10px] px-2 py-0.5 rounded-full ${
            p.isBot ? 'bg-indigo-100 text-indigo-800' : (online ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800')
          }">${p.isBot ? '🤖 Bot' : (online ? 'Online' : 'Reconnecting')}</span>
          ${isHost && p.uid !== myUid ? `<button data-rm="${p.uid}" type="button" class="bg-rose-500 text-white text-[10px] font-black px-1.5 py-0.5 rounded-lg">👢</button>` : ''}
        </div>
      `;
      const rmBtn = div.querySelector(`[data-rm="${p.uid}"]`);
      if (rmBtn) rmBtn.onclick = () => roomRef && roomRef.child('players/' + p.uid).remove();
      pEl.appendChild(div);
    });

    const btnAddBot = document.getElementById('btn-mm-addbot');
    const btnStart = document.getElementById('btn-mm-start');
    const waitTxt = document.getElementById('mm-wait-text');
    if (btnAddBot) btnAddBot.classList.toggle('hidden', !isHost || list.length >= 4);
    if (btnStart) {
      btnStart.classList.toggle('hidden', !isHost);
      btnStart.disabled = list.length < 2;
      btnStart.textContent = list.length < 2 ? '⏳ Minimal 2 Pemain / Tambah Bot' : `🚀 MULAI MABAR (${list.length} Pemain)!`;
    }
    if (waitTxt) waitTxt.classList.toggle('hidden', isHost);
  }

  function appendChatMsg(msg) {
    const box = document.getElementById('mono-chat-messages');
    if (!box) return;
    const isMe = msg.uid === myUid;
    const div = document.createElement('div');
    div.className = `p-1.5 rounded-xl max-w-[90%] ${isMe ? 'ml-auto bg-sky-600 text-white' : 'bg-white/15 text-slate-100'}`;
    div.innerHTML = `<div class="text-[9px] font-black opacity-80">${msg.name}</div><div class="text-[11px] font-bold leading-snug break-words">${msg.text}</div>`;
    box.appendChild(div);
    box.scrollTop = box.scrollHeight;

    const panel = document.getElementById('mono-chat-panel');
    if (panel && panel.classList.contains('hidden') && !isMe) {
      unreadChat++;
      const badge = document.getElementById('mono-chat-badge');
      if (badge) { badge.textContent = unreadChat > 9 ? '9+' : String(unreadChat); badge.classList.remove('hidden'); }
      toast(`💬 ${msg.name}: ${msg.text}`);
    }
  }

  async function drainActionQueue() {
    if (processingQueue) return;
    processingQueue = true;
    try {
      while (actionQueue.length) {
        const item = actionQueue.shift();
        if (typeof callbacks.onAction === 'function') {
          await callbacks.onAction(item.act, item.id);
        }
      }
    } finally { processingQueue = false; }
  }

  function detachRoomSubListeners() {
    clearTimeout(botGraceTimer);
    [playersRef, settingsRef, statusRef, actionsRef, chatRef, connRef].forEach(ref => {
      if (ref) { try { ref.off(); } catch (e) {} }
    });
    playersRef = settingsRef = statusRef = actionsRef = chatRef = connRef = null;
  }

  function attachActionsListener(skipUntilActionId = '') {
    if (!roomRef) return;
    if (actionsRef) { try { actionsRef.off(); } catch (e) {} }
    actionsRef = roomRef.child('actions');

    const startListening = () => {
      if (!actionsRef) return;
      actionsRef.on('child_added', (snap) => {
        const id = snap.key;
        if (processedActionIds.has(id)) return;
        processedActionIds.add(id);
        const act = snap.val();
        if (act) { actionQueue.push({ id, act }); drainActionQueue(); }
      });
    };

    if (skipUntilActionId) {
      actionsRef.once('value', (snap) => {
        let passed = false;
        const allKeys = [];
        snap.forEach(ch => { allKeys.push(ch.key); });
        if (allKeys.includes(skipUntilActionId)) {
          for (const k of allKeys) {
            processedActionIds.add(k);
            if (k === skipUntilActionId) { passed = true; break; }
          }
        }
        if (!passed) allKeys.forEach(k => processedActionIds.add(k));
        startListening();
      });
    } else {
      startListening();
    }
  }

  function attachRoomListeners(code) {
    detachRoomSubListeners();
    roomRef = db.ref('mono_rooms/' + code);
    playersRef = roomRef.child('players');
    settingsRef = roomRef.child('settings');
    statusRef = roomRef.child('status');
    chatRef = roomRef.child('chat');
    processedActionIds.clear();
    actionQueue = [];
    offlineSince = {};
    matchStarted = false;

    registerMyPresence();
    attachConnectionMonitor();
    requestWakeLock();
    attachVoicePeersWatcher(code);

    playersRef.on('value', (snap) => {
      if (!isActive() || roomCode !== code) return;
      const prevObj = roomPlayersObj || {};
      const val = snap.val() || {};
      if (mode === 'guest' && joinedOk && !val[myUid]) {
        leaveRoom(true);
        toast('👢 Kamu dikeluarkan dari room oleh Host.');
        return;
      }

      Object.entries(val).forEach(([uid, p]) => {
        if (!p || p.isBot || uid === myUid) return;
        const wasOffline = prevObj[uid] && prevObj[uid].connected === false;
        const isNowOffline = p.connected === false;
        if (isNowOffline && !offlineSince[uid]) {
          offlineSince[uid] = Date.now();
          if (matchStarted) {
            toast(`⚠️ ${p.name || 'Pemain'} keluar/sinyal putus — bisa masuk lagi ke Room ${code}!`);
            if (mode === 'host') {
              clearTimeout(botGraceTimer);
              botGraceTimer = setTimeout(() => callbacks.onPlayersChange?.(), BOT_GRACE_MS + 300);
            }
          }
        } else if (!isNowOffline && (wasOffline || offlineSince[uid])) {
          delete offlineSince[uid];
          if (matchStarted) toast(`🟢 ${p.name || 'Pemain'} masuk kembali ke permainan!`);
        }
      });

      roomPlayersObj = val;
      renderLobbyUI();
      if (matchStarted) callbacks.onPlayersChange?.();
    });

    settingsRef.on('value', (snap) => {
      if (!isActive() || roomCode !== code) return;
      const s = snap.val();
      if (!s) return;
      roomSettings = {
        arena: s.arena || 'nusantara',
        startCash: s.startCash || 1500000,
        boardShape: s.boardShape || 'klasik',
        cityId: s.cityId || 'kudus'
      };
      if (mode === 'guest' && !matchStarted && typeof callbacks.onArenaSync === 'function') {
        callbacks.onArenaSync(roomSettings.arena, roomSettings.startCash, roomSettings.boardShape, roomSettings.cityId);
      }
      renderLobbyUI();
    });

    statusRef.on('value', async (snap) => {
      if (!isActive() || roomCode !== code) return;
      if (!snap.exists()) {
        if (joinedOk) {
          leaveRoom(true);
          toast('🔌 Room Mabar telah ditutup oleh Host.');
        }
        return;
      }
      if (snap.val() === 'playing' && !matchStarted) {
        matchStarted = true;
        if (typeof window._stopMonoLobbyMicTest === 'function') window._stopMonoLobbyMicTest(true);
        const [pSnap, sSnap, seedSnap, stateSnap] = await Promise.all([
          playersRef.once('value'),
          settingsRef.once('value'),
          roomRef.child('seed').once('value'),
          roomRef.child('state').once('value')
        ]);
        const pObj = pSnap.val() || roomPlayersObj;
        const stg = sSnap.val() || roomSettings;
        const savedState = stateSnap.val() || null;
        document.getElementById('btn-mono-chat')?.classList.remove('hidden');

        if (typeof callbacks.onGameStart === 'function') {
          callbacks.onGameStart({
            roomCode: code,
            seed: seedSnap.val() || 12345,
            arena: stg.arena || 'nusantara',
            boardShape: stg.boardShape || 'klasik',
            cityId: stg.cityId || 'kudus',
            startCash: stg.startCash || 1500000,
            players: getOrderedPlayers(pObj),
            savedState,
            isRejoin: !!savedState
          });
        }

        attachActionsListener(savedState ? (savedState.lastActionId || '__SKIP_ALL__') : '');
        updateMicUI();
      }
    });

    const msgBox = document.getElementById('mono-chat-messages');
    if (msgBox) msgBox.innerHTML = '';
    chatRef.limitToLast(40).on('child_added', (snap) => {
      const m = snap.val();
      if (m) appendChatMsg(m);
    });
  }

  function saveGameState(snapshotObj) {
    if (!db || !roomCode || !isActive() || !snapshotObj) return;
    db.ref(`mono_rooms/${roomCode}/state`).set({
      ...snapshotObj,
      updatedAt: Date.now()
    }).catch(() => {});
  }

  async function hostRoom(profile, arenaId, startCash, reuseCode = null, boardShape = 'klasik', cityId = 'kudus') {
    if (!db) { toast('Firebase belum siap, cek koneksi internet! 🌐'); return; }
    const fromGesture = !reuseCode && (!navigator.userActivation || navigator.userActivation.isActive);
    try {
      leaveRoom(true, false);
      if (fromGesture && voice.autoMicWanted) {
        unlockAudioPool();
        preacquireMicStream();
      }

      const cleanReuse = (reuseCode || '').trim().toUpperCase();
      let code = cleanReuse;
      if (!code) {
        for (let i = 0; i < 5; i++) {
          const cand = genRoomCode();
          const check = await db.ref('mono_rooms/' + cand).once('value');
          if (!check.exists()) { code = cand; break; }
        }
        if (!code) code = genRoomCode();
      }

      mode = 'host';
      roomCode = code;
      joinedOk = true;
      roomSettings = { arena: arenaId, startCash, boardShape, cityId: cityId || 'kudus' };
      rememberLastRoom(code);

      try {
        sessionStorage.setItem('mono_active_host_room', code);
        sessionStorage.removeItem('mono_active_guest_room');
      } catch (e) {}

      const hostData = {
        name: (profile.name || '').trim() || 'Host',
        charIndex: profile.charIndex || 0,
        evolved: !!profile.evolved,
        isBot: false,
        isHost: true,
        connected: true,
        joinedAt: Date.now()
      };

      if (cleanReuse) {
        const snap = await db.ref('mono_rooms/' + code).once('value');
        const oldVal = snap.val();
        if (oldVal && oldVal.players && oldVal.players[myUid]) {
          roomPlayersObj = oldVal.players;
          if (oldVal.settings) roomSettings = { cityId: 'kudus', ...oldVal.settings };
          await db.ref(`mono_rooms/${code}/players/${myUid}`).update({
            connected: true,
            name: oldVal.status === 'playing' ? oldVal.players[myUid].name : hostData.name,
            charIndex: oldVal.status === 'playing' ? oldVal.players[myUid].charIndex : hostData.charIndex,
            evolved: oldVal.status === 'playing' ? !!oldVal.players[myUid].evolved : hostData.evolved
          });
        } else {
          await db.ref('mono_rooms/' + code).set({
            createdAt: Date.now(), status: 'lobby',
            settings: roomSettings,
            seed: Math.floor(Math.random() * 900000) + 100000,
            players: { [myUid]: hostData }
          });
        }
      } else {
        await db.ref('mono_rooms/' + code).set({
          createdAt: Date.now(), status: 'lobby',
          settings: roomSettings,
          seed: Math.floor(Math.random() * 900000) + 100000,
          players: { [myUid]: hostData }
        });
      }

      attachRoomListeners(code);
      toast(`👑 Room ${code} siap! Kirim ke WA atau bagikan kodenya!`);
      if (voice.autoMicWanted && !voice.userMutedMic) enableRealTimeMic(true);
    } catch (e) {
      mode = 'offline'; joinedOk = false;
      toast('⚠️ Gagal buat room: ' + e.message);
    }
  }

  async function joinRoom(rawCode, profile) {
    if (!db) { toast('Firebase belum siap, cek koneksi internet! 🌐'); return; }
    const code = String(rawCode || '').trim().toUpperCase();
    if (code.length < 4) { toast('Masukkan Kode Room 5 huruf dulu! 🔑'); return; }
    const fromGesture = !navigator.userActivation || navigator.userActivation.isActive;

    try {
      leaveRoom(true, false);
      if (fromGesture && voice.autoMicWanted) {
        unlockAudioPool();
        preacquireMicStream();
      }

      const snap = await db.ref('mono_rooms/' + code).once('value');
      const val = snap.val();
      if (!val) { toast('❌ Room tidak ditemukan!'); leaveRoom(true); return; }

      const playersMap = val.players || {};
      const list = getOrderedPlayers(playersMap);
      let targetUid = playersMap[myUid] ? myUid : null;

      if (val.status === 'playing' && !targetUid) {
        const reqName = (profile?.name || '').trim().toLowerCase();
        let match = list.find(p => !p.isBot && p.connected === false && reqName && (p.name || '').trim().toLowerCase() === reqName);
        if (!match) match = list.find(p => !p.isBot && p.connected === false);

        if (match) {
          targetUid = match.uid;
          setMyUid(targetUid);
        } else {
          toast('⚠️ Room sedang bermain & semua pemain masih aktif online!');
          leaveRoom(true);
          return;
        }
      }

      if (val.status !== 'playing' && !targetUid && list.length >= 4) {
        toast('⚠️ Room sudah penuh (maksimal 4 pemain)!');
        leaveRoom(true);
        return;
      }

      const existingPlayer = targetUid ? playersMap[targetUid] : null;
      const isHostRejoin = !!(existingPlayer && existingPlayer.isHost);

      mode = isHostRejoin ? 'host' : 'guest';
      roomCode = code;
      joinedOk = true;
      roomPlayersObj = playersMap;
      if (val.settings) roomSettings = { cityId: 'kudus', ...val.settings };
      rememberLastRoom(code);

      try {
        if (isHostRejoin) {
          sessionStorage.setItem('mono_active_host_room', code);
          sessionStorage.removeItem('mono_active_guest_room');
        } else {
          sessionStorage.setItem('mono_active_guest_room', code);
          sessionStorage.removeItem('mono_active_host_room');
        }
      } catch (e) {}

      if (existingPlayer) {
        await db.ref(`mono_rooms/${code}/players/${myUid}`).update({
          connected: true,
          name: val.status === 'playing' ? existingPlayer.name : ((profile.name || '').trim() || existingPlayer.name || 'Pemain'),
          charIndex: val.status === 'playing' ? existingPlayer.charIndex : (profile.charIndex || 0),
          evolved: val.status === 'playing' ? !!existingPlayer.evolved : !!profile.evolved
        });
      } else {
        await db.ref(`mono_rooms/${code}/players/${myUid}`).set({
          name: (profile.name || '').trim() || 'Pemain',
          charIndex: profile.charIndex || 0,
          evolved: !!profile.evolved,
          isBot: false,
          isHost: false,
          connected: true,
          joinedAt: Date.now()
        });
      }

      attachRoomListeners(code);
      toast(val.status === 'playing'
        ? `🔄 Berhasil masuk kembali ke Room ${code} sebagai ${existingPlayer?.name || 'Pemain'}!`
        : `✅ Berhasil masuk Room ${code}!`);
      if (voice.autoMicWanted && !voice.userMutedMic) enableRealTimeMic(true);
    } catch (e) {
      mode = 'offline'; joinedOk = false;
      toast('⚠️ Gagal gabung: ' + e.message);
    }
  }

  function tryRestoreSession(profile, arenaId, startCash, onRestoring, boardShape = 'klasik', cityId = 'kudus') {
    let savedHost = '', savedGuest = '';
    try {
      savedHost = sessionStorage.getItem('mono_active_host_room') || '';
      savedGuest = sessionStorage.getItem('mono_active_guest_room') || '';
    } catch (e) {}
    if (savedHost && savedHost.length >= 4) { onRestoring?.(); hostRoom(profile, arenaId, startCash, savedHost, boardShape, cityId); }
    else if (savedGuest && savedGuest.length >= 4) { onRestoring?.(); joinRoom(savedGuest, profile); }
  }

  async function addBotToLobby() {
    if (mode !== 'host' || !roomRef) return;
    const list = getOrderedPlayers(roomPlayersObj);
    if (list.length >= 4) return;
    const chars = window.MonoChars.getAll();
    const botId = 'bot_' + Math.random().toString(36).slice(2, 7);
    const ci = Math.floor(Math.random() * chars.length);
    await roomRef.child('players/' + botId).set({
      name: (chars[ci]?.defaultName || 'Bot') + ' Bot',
      charIndex: ci, evolved: false, isBot: true, isHost: false, connected: true, joinedAt: Date.now()
    });
  }

  async function syncHostSettings(arenaId, startCash, boardShape = 'klasik', cityId = 'kudus') {
    if (mode !== 'host' || !roomRef || matchStarted) return;
    roomSettings = { arena: arenaId, startCash, boardShape, cityId: cityId || 'kudus' };
    await roomRef.child('settings').set(roomSettings).catch(() => {});
  }

  async function syncMyProfile(profile) {
    if (mode === 'offline' || !roomRef || matchStarted) return;
    await roomRef.child('players/' + myUid).update({
      name: (profile.name || '').trim() || 'Pemain',
      charIndex: profile.charIndex || 0,
      evolved: !!profile.evolved
    }).catch(() => {});
  }

  async function startOnlineMatch() {
    if (mode !== 'host' || !roomRef) return;
    if (getOrderedPlayers(roomPlayersObj).length < 2) return;
    if (typeof window._stopMonoLobbyMicTest === 'function') window._stopMonoLobbyMicTest(true);
    if (!voice.hasMic && voice.autoMicWanted && !voice.userMutedMic) {
      enableRealTimeMic(true);
    }
    await roomRef.child('actions').remove();
    await roomRef.child('state').remove();
    await roomRef.update({ status: 'playing', seed: Math.floor(Math.random() * 900000) + 100000 });
  }

  function pushAction(actionObj) {
    if (!actionsRef) return;
    actionsRef.push({ ...actionObj, by: myUid, ts: Date.now() }).catch(() => {});
  }

  function sendChat(text, myName) {
    const clean = String(text || '').trim().slice(0, 120);
    if (!clean || !chatRef) return;
    chatRef.push({ uid: myUid, name: myName || getMyDisplayName(), text: clean, ts: Date.now() }).catch(() => {});
  }

  function leaveRoom(silent = false, clearSaved = true, keepSlotForRejoin = false) {
    leaveVoiceChat();
    releaseWakeLock();
    if (typeof window._stopMonoLobbyMicTest === 'function') window._stopMonoLobbyMicTest(true);
    if (clearSaved) {
      try {
        sessionStorage.removeItem('mono_active_host_room');
        sessionStorage.removeItem('mono_active_guest_room');
      } catch (e) {}
    }
    detachRoomSubListeners();
    if (roomRef) {
      if (keepSlotForRejoin && matchStarted) {
        roomRef.child(`players/${myUid}/connected`).set(false).catch(() => {});
      } else if (clearSaved) {
        if (mode === 'host') roomRef.remove().catch(() => {});
        else if (mode === 'guest') roomRef.child('players/' + myUid).remove().catch(() => {});
      }
      roomRef = null;
    }
    mode = 'offline'; roomCode = ''; joinedOk = false; matchStarted = false;
    roomPlayersObj = {}; offlineSince = {}; unreadChat = 0;
    actionQueue = []; processingQueue = false; processedActionIds.clear();
    document.getElementById('btn-mono-chat')?.classList.add('hidden');
    document.getElementById('mono-chat-panel')?.classList.add('hidden');
    updateConnStatusPill();
    renderLobbyUI();
    if (!silent) toast('Keluar dari Room Mabar.');
  }

  function shareToWA() {
    if (!roomCode) return;
    const url = `${window.location.origin}${window.location.pathname}?room=${roomCode}`;
    const infoTxt = document.getElementById('mm-lobby-info')?.textContent || '';
    const ct = window.MonoCities ? window.MonoCities.getById(roomSettings.cityId) : { icon: '🕌', name: 'Kota Kudus' };
    const msg = [
      `${ct.icon} Yuk Mabar *Monopoli 3D ${ct.name}*!`,
      infoTxt ? `🌍 ${infoTxt}` : null,
      `🔑 Kode Room: *${roomCode}*`,
      ``,
      `📌 *Cara Masuk Room:*`,
      `1. Klik link di bawah ini (otomatis masuk room & Mic langsung aktif!)`,
      `2. Jika sempat keluar/salah pencet, klik lagi link ini untuk langsung balik main!`,
      ``,
      `👉 *Link Mabar:*`,
      url
    ].filter(line => line !== null).join('\n');
    window.open('https://api.whatsapp.com/send?text=' + encodeURIComponent(msg), '_blank');
  }

  window.addEventListener('load', () => {
    ensureMicButtons();
    initLobbyMicTestUI();
  });

  window.addEventListener('pagehide', () => {
    if (isActive() && db && roomCode && joinedOk) {
      db.ref(`mono_rooms/${roomCode}/players/${myUid}/connected`).set(false).catch(() => {});
    }
  });

  window.addEventListener('online', () => {
    if (isActive() && db && roomCode) {
      try { db.goOnline(); } catch (e) {}
      registerMyPresence();
      updateConnStatusPill();
    }
  });
  window.addEventListener('offline', () => { fbOnline = false; updateConnStatusPill(); });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && isActive() && db && roomCode) {
      try { db.goOnline(); } catch (e) {}
      registerMyPresence();
      requestWakeLock();
      Object.values(voice.peerAudios).forEach(a => a.play().catch(() => {}));
    }
  });

  return {
    init: (cbs) => { callbacks = cbs || {}; },
    isActive,
    isHost: () => mode === 'host',
    getMyUid: () => myUid,
    getRoomCode: () => roomCode,
    getLastRoomCode: () => lastRoomCode,
    canControlPlayer: (player) => {
      if (mode === 'offline') return !player.isBot;
      if (player.isBot) return false;
      return player.uid === myUid;
    },
    canDriveBot: (player) => {
      if (!player) return false;
      if (player.isBot) return mode === 'offline' || mode === 'host';
      if (mode === 'host' && roomPlayersObj?.[player.uid]?.connected === false) {
        const since = offlineSince[player.uid] || 0;
        return since > 0 && (Date.now() - since) >= BOT_GRACE_MS;
      }
      return false;
    },
    hostRoom,
    joinRoom,
    tryRestoreSession,
    addBotToLobby,
    syncHostSettings,
    syncMyProfile,
    startOnlineMatch,
    saveGameState,
    pushAction,
    sendChat,
    toggleVoiceMic,
    leaveRoom,
    shareToWA,
    clearUnread: () => {
      unreadChat = 0;
      const b = document.getElementById('mono-chat-badge');
      if (b) b.classList.add('hidden');
    }
  };
})();
