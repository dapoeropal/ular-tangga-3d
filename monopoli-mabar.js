// =========================================================================
// MONOPOLI-MABAR.JS V5.0 — FIX VOICE CHAT ANTI-STUCK (BEBAS CLOCK SKEW +
// PRIORITAS WI-FI/STUN + CONN-ID CLEAN) + WALKIE-TALKIE 📻 VIA FIREBASE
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

  // Jalur ICE: Prioritas LAN/Wi-Fi -> STUN Google/Cloudflare -> OpenRelay/Metered TURN (selalu mode 'all')
  const VOICE_ICE_SERVERS = [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
    { urls: 'stun:stun.cloudflare.com:3478' },
    {
      urls: 'turn:openrelay.metered.ca:80',
      username: 'openrelayproject',
      credential: 'openrelayproject'
    },
    {
      urls: 'turn:openrelay.metered.ca:443',
      username: 'openrelayproject',
      credential: 'openrelayproject'
    },
    {
      urls: 'turn:openrelay.metered.ca:443?transport=tcp',
      username: 'openrelayproject',
      credential: 'openrelayproject'
    },
    {
      urls: 'turn:global.relay.metered.ca:80',
      username: 'f3f298ac115a890d3a39a82b',
      credential: 'bMIrX4c57h39X9jm'
    }
  ];

  const SILENT_WAV = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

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
  let myUid = (() => {
    try {
      let id = sessionStorage.getItem('mono_client_id');
      if (!id) {
        id = 'mp_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
        sessionStorage.setItem('mono_client_id', id);
      }
      return id;
    } catch (e) {
      return 'mp_' + Math.random().toString(36).slice(2, 10);
    }
  })();

  let roomRef = null, actionsRef = null, chatRef = null, connRef = null, pttRef = null;
  let roomState = null;
  let fbOnline = true;
  let wakeLock = null;
  let unreadChat = 0;
  let actionQueue = [];
  let processingQueue = false;
  let processedActionIds = new Set();
  let seenPttIds = new Set();
  let callbacks = {};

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

  function isInGameUI() {
    return !document.body.classList.contains('in-setup');
  }

  function getMyDisplayName() {
    const inp = document.getElementById('mm-my-name')?.value?.trim();
    if (inp) return inp;
    if (roomState?.players?.[myUid]?.name) return roomState.players[myUid].name;
    return mode === 'host' ? 'Host' : 'Pemain';
  }

  // =========================================================================
  // REAL-TIME VOICE CHAT V5.0 (BEBAS CLOCK SKEW + PRIORITAS WI-FI/STUN)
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
    sessionId: '',
    pcs: {},         // peerId -> RTCPeerConnection
    connIds: {},     // peerId -> active connId
    iceQueues: {},   // peerId -> { [connId]: candidate[] }
    sigChains: {},   // peerId -> Promise
    watchdogs: {},   // peerId -> timeoutId
    peerInfo: {},    // peerId -> { name, hasMic, sid }
    peerStates: {},  // peerId -> 'connecting' | 'checking' | 'connected' | 'failed'
    peerAudios: {},  // peerId -> HTMLAudioElement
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
      a.setAttribute('autoplay', '');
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
            updateMicUI();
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
    if (isActive() && voice.pendingAutoMic && !voice.hasMic && !voice.userMutedMic) {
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
      a.autoplay = true; a.playsInline = true; a.setAttribute('playsinline', '');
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

  function updateVoiceStatusPill() {
    let pill = document.getElementById('mono-voice-pill');
    if (!pill) {
      pill = document.createElement('button');
      pill.id = 'mono-voice-pill';
      pill.type = 'button';
      pill.style.cssText = 'position:fixed;bottom:76px;left:10px;z-index:60;';
      pill.onclick = () => {
        unlockAudioPool();
        Object.values(voice.peerAudios).forEach(a => a.play().catch(() => {}));
        if (voice.pendingAutoMic && !voice.hasMic) {
          voice.pendingAutoMic = false;
          enableRealTimeMic(false);
        } else if (voice.speakerBlocked) {
          voice.speakerBlocked = false;
          updateMicUI();
          toast('🔊 Speaker suara teman dibuka!');
        } else {
          reconnectAllPeers();
          toast('🔄 Menyambungkan ulang suara...');
        }
      };
      document.body.appendChild(pill);
    }

    // Di Lobby, sembunyikan pil melayang agar tidak menutupi tombol Tes Mic!
    if (!isActive() || !isInGameUI() || (!voice.meshJoined && !voice.pendingAutoMic)) {
      pill.classList.add('hidden');
      return;
    }

    const remoteIds = Object.keys(voice.peerInfo);
    const connectedCount = remoteIds.filter(id => voice.peerStates[id] === 'connected').length;

    pill.classList.remove('hidden');
    pill.style.pointerEvents = 'auto';

    if (voice.pendingAutoMic && !voice.hasMic) {
      pill.className = 'btn-juicy bg-amber-500 text-slate-950 text-[10px] font-black px-2.5 py-1 rounded-full border-2 border-white shadow-lg whitespace-nowrap animate-bounce';
      pill.textContent = '🎙️ Tap untuk aktifkan Mic!';
      return;
    }
    if (voice.speakerBlocked) {
      pill.className = 'btn-juicy bg-amber-500 text-slate-950 text-[10px] font-black px-2.5 py-1 rounded-full border-2 border-white shadow-lg whitespace-nowrap animate-bounce';
      pill.textContent = '🔊 Tap buka suara teman!';
      return;
    }
    if (!voice.hasMic) {
      pill.className = connectedCount > 0
        ? 'btn-juicy bg-sky-600/95 text-white text-[10px] font-black px-2.5 py-1 rounded-full border-2 border-white shadow-lg whitespace-nowrap'
        : 'btn-juicy bg-amber-600/95 text-white text-[10px] font-black px-2.5 py-1 rounded-full border-2 border-white shadow-lg whitespace-nowrap';
      pill.textContent = connectedCount > 0 ? `🔊 Dengar (${connectedCount})` : '🟡 Konek suara... Tap Refresh';
      return;
    }
    if (connectedCount > 0) {
      pill.className = `${voice.muted ? 'bg-rose-600/95' : 'bg-emerald-600/95'} btn-juicy text-white text-[10px] font-black px-2.5 py-1 rounded-full border-2 border-white shadow-lg whitespace-nowrap`;
      pill.textContent = voice.muted ? `🔇 Mute • 🟢 ${connectedCount}` : `🟢 Suara ON (${connectedCount})`;
    } else if (remoteIds.length > 0) {
      pill.className = 'btn-juicy bg-amber-600/95 text-white text-[10px] font-black px-2.5 py-1 rounded-full border-2 border-white shadow-lg whitespace-nowrap';
      pill.textContent = `🟡 Konek (${remoteIds.length})... Tap Refresh`;
    } else {
      pill.className = 'btn-juicy bg-slate-800/90 text-slate-100 text-[10px] font-black px-2.5 py-1 rounded-full border-2 border-white/70 shadow-lg whitespace-nowrap';
      pill.textContent = '🎙️ Mic Siap';
    }
  }

  // =========================================================================
  // WALKIE-TALKIE 📻 (PUSH-TO-TALK VIA FIREBASE — 100% ANTI-GAGAL!)
  // =========================================================================
  const ptt = {
    recording: false,
    recorder: null,
    chunks: [],
    ownStream: null,
    stopTimer: null
  };

  function setPttBtnsState(isRec) {
    const hudPtt = document.getElementById('btn-mono-ptt');
    const lobPtt = document.getElementById('btn-mm-ptt-lobby');
    if (hudPtt) {
      hudPtt.textContent = isRec ? '🔴' : '📻';
      hudPtt.className = `btn-juicy ${!isActive() ? 'hidden ' : ''}${
        isRec ? 'bg-rose-600 ring-2 ring-amber-300 animate-pulse' : 'bg-cyan-600'
      } text-white text-xs font-black w-9 h-9 rounded-xl border-2 border-white shadow flex items-center justify-center`;
    }
    if (lobPtt) {
      lobPtt.textContent = isRec ? '🔴 Merekam... Lepas untuk Kirim!' : '📻 Tahan Bicara (Walkie-Talkie)';
      lobPtt.className = `btn-juicy flex-1 py-2 px-2.5 rounded-xl font-black text-[11px] border-2 border-white shadow text-white ${
        isRec ? 'bg-gradient-to-r from-rose-500 to-red-600 animate-pulse' : 'bg-gradient-to-r from-cyan-500 to-blue-600'
      }`;
    }
  }

  async function startPttRecord(ev) {
    if (ev && ev.cancelable) ev.preventDefault();
    if (!isActive() || !db || !roomCode || ptt.recording) return;
    unlockAudioPool();

    let stream = voice.localStream;
    let createdOwn = false;
    if (!stream) {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
        createdOwn = true;
      } catch (e) {
        toast('❌ Izin mikrofon dibutuhkan untuk Walkie-Talkie!');
        return;
      }
    }

    if (typeof MediaRecorder === 'undefined') {
      toast('⚠️ Browser tidak mendukung rekam suara.');
      if (createdOwn) stream.getTracks().forEach(t => t.stop());
      return;
    }

    try {
      const mimeTypes = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
      const chosenMime = mimeTypes.find(m => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) || '';
      ptt.chunks = [];
      ptt.ownStream = createdOwn ? stream : null;
      ptt.recorder = chosenMime
        ? new MediaRecorder(stream, { mimeType: chosenMime, audioBitsPerSecond: 16000 })
        : new MediaRecorder(stream);

      ptt.recorder.ondataavailable = (e) => { if (e.data && e.data.size > 0) ptt.chunks.push(e.data); };
      ptt.recorder.onstop = () => {
        const chunks = ptt.chunks;
        const mime = ptt.recorder?.mimeType || 'audio/webm';
        if (ptt.ownStream) { ptt.ownStream.getTracks().forEach(t => t.stop()); ptt.ownStream = null; }
        ptt.recording = false;
        setPttBtnsState(false);

        if (!chunks.length || !pttRef) return;
        const blob = new Blob(chunks, { type: mime });
        if (blob.size < 800) { toast('📻 Tahan tombol agak lama saat bicara!'); return; }
        if (blob.size > 180000) { toast('⚠️ Rekaman terlalu panjang (maks 8 detik).'); return; }

        const reader = new FileReader();
        reader.onloadend = () => {
          if (typeof reader.result === 'string' && pttRef) {
            const ref = pttRef.push({
              from: myUid,
              name: getMyDisplayName(),
              audio: reader.result,
              ts: Date.now()
            });
            // Hapus otomatis setelah 20 detik agar Firebase tetap bersih & ringan
            setTimeout(() => ref.remove().catch(() => {}), 20000);
            toast('📻 Suara terkirim ke teman!');
          }
        };
        reader.readAsDataURL(blob);
      };

      ptt.recording = true;
      setPttBtnsState(true);
      ptt.recorder.start();
      clearTimeout(ptt.stopTimer);
      ptt.stopTimer = setTimeout(() => stopPttRecord(), 8000);
    } catch (e) {
      ptt.recording = false;
      setPttBtnsState(false);
      if (ptt.ownStream) { ptt.ownStream.getTracks().forEach(t => t.stop()); ptt.ownStream = null; }
    }
  }

  function stopPttRecord(ev) {
    if (ev && ev.cancelable) ev.preventDefault();
    clearTimeout(ptt.stopTimer);
    if (ptt.recording && ptt.recorder && ptt.recorder.state !== 'inactive') {
      try { ptt.recorder.stop(); } catch (e) { ptt.recording = false; setPttBtnsState(false); }
    }
  }

  function bindPttButton(el) {
    if (!el || el.dataset.pttBound) return;
    el.dataset.pttBound = '1';
    el.style.touchAction = 'none';
    el.addEventListener('pointerdown', startPttRecord);
    el.addEventListener('pointerup', stopPttRecord);
    el.addEventListener('pointercancel', stopPttRecord);
    el.addEventListener('pointerleave', (e) => { if (ptt.recording) stopPttRecord(e); });
  }

  function attachPttListener(code) {
    if (pttRef) { try { pttRef.off(); } catch (e) {} }
    seenPttIds.clear();
    pttRef = db.ref(`mono_rooms/${code}/ptt`);
    // Abaikan rekaman lama sebelum kita masuk room
    let ready = false;
    pttRef.once('value', (snap) => {
      snap.forEach(ch => { seenPttIds.add(ch.key); });
      ready = true;
    });
    pttRef.on('child_added', (snap) => {
      if (!ready || seenPttIds.has(snap.key)) return;
      seenPttIds.add(snap.key);
      const val = snap.val();
      if (!val || val.from === myUid || !val.audio) return;
      toast(`📻 ${val.name || 'Teman'} berbicara...`);
      try {
        const a = new Audio(val.audio);
        a.volume = 1.0;
        a.play().catch(() => {
          voice.speakerBlocked = true;
          updateVoiceStatusPill();
        });
      } catch (e) {}
    });
  }

  function ensureMicButtons() {
    const chatBtn = document.getElementById('btn-mono-chat');
    if (chatBtn && chatBtn.parentElement) {
      if (!document.getElementById('btn-mono-mic')) {
        const hudMic = document.createElement('button');
        hudMic.id = 'btn-mono-mic';
        hudMic.type = 'button';
        hudMic.title = 'Mic Real-Time On/Mute';
        hudMic.onclick = () => toggleVoiceMic();
        hudMic.className = 'btn-juicy hidden bg-indigo-600 text-white text-xs font-black w-9 h-9 rounded-xl border-2 border-white shadow flex items-center justify-center';
        chatBtn.parentElement.insertBefore(hudMic, chatBtn);
      }
      if (!document.getElementById('btn-mono-ptt')) {
        const hudPtt = document.createElement('button');
        hudPtt.id = 'btn-mono-ptt';
        hudPtt.type = 'button';
        hudPtt.title = 'Tahan untuk Bicara (Walkie-Talkie)';
        hudPtt.textContent = '📻';
        hudPtt.className = 'btn-juicy hidden bg-cyan-600 text-white text-xs font-black w-9 h-9 rounded-xl border-2 border-white shadow flex items-center justify-center';
        bindPttButton(hudPtt);
        chatBtn.parentElement.insertBefore(hudPtt, chatBtn);
      }
    }

    const lobbyBox = document.getElementById('mm-lobby-box');
    if (lobbyBox && !document.getElementById('mm-voice-controls')) {
      const wrap = document.createElement('div');
      wrap.id = 'mm-voice-controls';
      wrap.className = 'space-y-1.5';
      wrap.innerHTML = `
        <button id="btn-mm-mic-lobby" type="button" class="btn-juicy w-full py-2 px-3 rounded-2xl font-display font-bold text-xs sm:text-sm border-2 border-white shadow flex items-center justify-center gap-1.5 text-white bg-gradient-to-r from-indigo-500 to-sky-500"></button>
        <div class="flex items-center gap-1.5">
          <button id="btn-mm-ptt-lobby" type="button" class="btn-juicy flex-1 py-2 px-2.5 rounded-xl font-black text-[11px] border-2 border-white shadow text-white bg-gradient-to-r from-cyan-500 to-blue-600">📻 Tahan Bicara (Walkie-Talkie)</button>
          <button id="btn-mm-voice-retry" type="button" class="btn-juicy py-2 px-2.5 rounded-xl font-black text-[11px] border-2 border-white shadow bg-amber-400 text-slate-950 shrink-0">🔄 Segarkan</button>
        </div>
        <div id="mm-voice-diag" class="text-[10px] font-bold text-center text-slate-600"></div>
      `;
      lobbyBox.appendChild(wrap);
      document.getElementById('btn-mm-mic-lobby').onclick = () => toggleVoiceMic();
      bindPttButton(document.getElementById('btn-mm-ptt-lobby'));
      document.getElementById('btn-mm-voice-retry').onclick = () => {
        playClick();
        unlockAudioPool();
        reconnectAllPeers();
        toast('🔄 Menyambungkan ulang jalur suara (Wi-Fi/STUN/TURN)...');
      };
    }
  }

  function updateMicUI() {
    ensureMicButtons();
    const active = isActive();
    const hudMic = document.getElementById('btn-mono-mic');
    const hudPtt = document.getElementById('btn-mono-ptt');
    const lobbyMic = document.getElementById('btn-mm-mic-lobby');
    const diagEl = document.getElementById('mm-voice-diag');
    const remoteIds = Object.keys(voice.peerInfo);
    const connectedCount = remoteIds.filter(id => voice.peerStates[id] === 'connected').length;

    if (hudPtt) hudPtt.classList.toggle('hidden', !active);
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
          : '🎙️ Aktifkan Mic Real-Time (Ngobrol Langsung)';
        lobbyMic.className = 'btn-juicy w-full py-2 px-3 rounded-2xl font-display font-bold text-xs sm:text-sm border-2 border-white shadow flex items-center justify-center gap-1.5 text-white bg-gradient-to-r from-indigo-500 to-sky-500';
      } else if (voice.muted) {
        lobbyMic.textContent = `🔇 Mic Dimute (${connectedCount} tersambung • Tap Nyalakan)`;
        lobbyMic.className = 'btn-juicy w-full py-2 px-3 rounded-2xl font-display font-bold text-xs sm:text-sm border-2 border-white shadow flex items-center justify-center gap-1.5 text-white bg-gradient-to-r from-rose-500 to-red-600';
      } else {
        lobbyMic.textContent = connectedCount > 0
          ? `🟢 Suara Real-Time TERSAMBUNG (${connectedCount} Teman)`
          : (remoteIds.length > 0 ? `🟡 Menghubungkan Suara (${remoteIds.length} Teman)...` : '🎙️ Mic Real-Time SIAP — Menunggu Teman');
        lobbyMic.className = `btn-juicy w-full py-2 px-3 rounded-2xl font-display font-bold text-xs sm:text-sm border-2 border-white shadow flex items-center justify-center gap-1.5 text-white ${
          connectedCount > 0 ? 'bg-gradient-to-r from-emerald-500 to-green-600' : 'bg-gradient-to-r from-amber-500 to-orange-500'
        }`;
      }
    }

    if (diagEl) {
      if (!active || !remoteIds.length) {
        diagEl.textContent = 'Tips: Real-Time otomatis jalan di Wi-Fi/4G • Pakai 📻 jika jaringan dibatasi';
      } else if (connectedCount > 0) {
        diagEl.textContent = `🟢 Audio Real-Time aktif dengan ${connectedCount}/${remoteIds.length} teman`;
      } else {
        const st = voice.peerStates[remoteIds[0]] || 'connecting';
        diagEl.textContent = `🟡 Status WebRTC: ${st} • Ketuk 🔄 Segarkan atau pakai 📻 Tahan Bicara`;
      }
    }
    updateVoiceStatusPill();
  }

  function clearPeerWatchdog(peerId) {
    if (voice.watchdogs[peerId]) { clearTimeout(voice.watchdogs[peerId]); delete voice.watchdogs[peerId]; }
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
    delete voice.connIds[peerId];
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

  function getOrCreatePeerConnection(peerId, connId) {
    if (voice.pcs[peerId] && voice.connIds[peerId] === connId) return voice.pcs[peerId];
    if (voice.pcs[peerId]) closeVoicePeer(peerId);

    // Selalu 'all' agar koneksi langsung Wi-Fi / LAN & STUN jalan instan!
    const pc = new RTCPeerConnection({
      iceServers: VOICE_ICE_SERVERS,
      iceTransportPolicy: 'all',
      iceCandidatePoolSize: 2
    });
    pc._connId = connId;
    voice.pcs[peerId] = pc;
    voice.connIds[peerId] = connId;
    voice.iceQueues[peerId] = voice.iceQueues[peerId] || {};
    voice.peerStates[peerId] = 'connecting';
    updateMicUI();

    pc.onicecandidate = (ev) => {
      if (ev.candidate && voice.connIds[peerId] === connId) {
        sendVoiceSignal(peerId, { type: 'ice', connId, candidate: ev.candidate.toJSON() });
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
        p.then(() => { voice.speakerBlocked = false; updateMicUI(); })
         .catch(() => { voice.speakerBlocked = true; updateMicUI(); });
      }
    };

    const handleStateChange = () => {
      if (voice.connIds[peerId] !== connId) return;
      const cState = pc.connectionState || '';
      const iState = pc.iceConnectionState || '';
      if (cState === 'connected' || iState === 'connected' || iState === 'completed') {
        clearPeerWatchdog(peerId);
        const wasConnected = voice.peerStates[peerId] === 'connected';
        voice.peerStates[peerId] = 'connected';
        updateMicUI();
        if (!wasConnected) toast(`🟢 Suara Real-Time tersambung dengan ${voice.peerInfo[peerId]?.name || 'Teman'}!`);
      } else if (cState === 'failed' || iState === 'failed') {
        clearPeerWatchdog(peerId);
        voice.peerStates[peerId] = 'failed';
        updateMicUI();
        // Auto-retry sekali setelah 2.5 detik (tetap mode 'all')
        setTimeout(() => {
          if (voice.meshJoined && voice.peerInfo[peerId] && voice.peerStates[peerId] === 'failed') {
            if (myUid > peerId) initiateVoiceOffer(peerId);
            else sendVoiceSignal(peerId, { type: 'need_offer' });
          }
        }, 2500);
      } else if (iState === 'checking' || cState === 'connecting') {
        voice.peerStates[peerId] = 'checking';
        updateMicUI();
      }
    };

    pc.onconnectionstatechange = handleStateChange;
    pc.oniceconnectionstatechange = handleStateChange;

    // Watchdog 9 detik: jika masih belum tersambung, ulangi negosiasi bersih (mode 'all')
    clearPeerWatchdog(peerId);
    voice.watchdogs[peerId] = setTimeout(() => {
      if (voice.meshJoined && voice.peerInfo[peerId] && voice.peerStates[peerId] !== 'connected') {
        if (myUid > peerId) initiateVoiceOffer(peerId);
        else sendVoiceSignal(peerId, { type: 'need_offer' });
      }
    }, 9000);

    return pc;
  }

  async function flushIceQueue(peerId, connId) {
    const pc = voice.pcs[peerId];
    const q = voice.iceQueues[peerId]?.[connId];
    if (!pc || pc._connId !== connId || !pc.remoteDescription || !q || !q.length) return;
    while (q.length) {
      const cand = q.shift();
      try { await pc.addIceCandidate(new RTCIceCandidate(cand)); } catch (e) {}
    }
    delete voice.iceQueues[peerId][connId];
  }

  function enqueuePeerTask(peerId, fn) {
    voice.sigChains[peerId] = (voice.sigChains[peerId] || Promise.resolve())
      .then(fn)
      .catch(err => console.warn('Mono Voice err:', err));
    return voice.sigChains[peerId];
  }

  async function attachLocalTrackToPC(pc) {
    const micTrack = (voice.localStream && voice.localStream.getAudioTracks()[0]) || null;
    const trans = pc.getTransceivers ? pc.getTransceivers().find(t =>
      (t.receiver && t.receiver.track && t.receiver.track.kind === 'audio') ||
      (t.sender && t.sender.track && t.sender.track.kind === 'audio')
    ) : null;

    if (trans) {
      trans.direction = 'sendrecv';
      if (micTrack && trans.sender && trans.sender.replaceTrack) {
        await trans.sender.replaceTrack(micTrack).catch(() => {});
      }
      return;
    }

    if (micTrack) {
      pc.addTrack(micTrack, voice.localStream);
    } else if (pc.addTransceiver) {
      pc.addTransceiver('audio', { direction: 'sendrecv' });
    }
  }

  function initiateVoiceOffer(peerId) {
    return enqueuePeerTask(peerId, async () => {
      if (!voice.meshJoined || !voice.peerInfo[peerId]) return;
      const connId = 'c_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
      const pc = getOrCreatePeerConnection(peerId, connId);
      await attachLocalTrackToPC(pc);
      const offer = await pc.createOffer({ offerToReceiveAudio: true });
      await pc.setLocalDescription(offer);
      sendVoiceSignal(peerId, {
        type: 'offer',
        connId,
        sdp: { type: pc.localDescription.type, sdp: pc.localDescription.sdp }
      });
    });
  }

  function handleVoiceSignal(msg) {
    // PENTING: Tidak lagi memfilter pakai Date.now() - msg.ts agar kebal perbedaan jam antar HP!
    if (!voice.meshJoined || !msg || !msg.from || msg.from === myUid) return;
    const peerId = msg.from;

    enqueuePeerTask(peerId, async () => {
      if (!voice.meshJoined) return;

      if (msg.type === 'need_offer') {
        if (myUid > peerId && voice.peerInfo[peerId]) {
          const connId = 'c_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
          const pc = getOrCreatePeerConnection(peerId, connId);
          await attachLocalTrackToPC(pc);
          const offer = await pc.createOffer({ offerToReceiveAudio: true });
          await pc.setLocalDescription(offer);
          sendVoiceSignal(peerId, {
            type: 'offer',
            connId,
            sdp: { type: pc.localDescription.type, sdp: pc.localDescription.sdp }
          });
        }
        return;
      }

      if (msg.type === 'offer' && msg.sdp && msg.connId) {
        const pc = getOrCreatePeerConnection(peerId, msg.connId);
        await pc.setRemoteDescription(new RTCSessionDescription(msg.sdp));
        await attachLocalTrackToPC(pc);
        await flushIceQueue(peerId, msg.connId);
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        sendVoiceSignal(peerId, {
          type: 'answer',
          connId: msg.connId,
          sdp: { type: pc.localDescription.type, sdp: pc.localDescription.sdp }
        });
      } else if (msg.type === 'answer' && msg.sdp && msg.connId) {
        const pc = voice.pcs[peerId];
        if (pc && pc._connId === msg.connId && pc.signalingState === 'have-local-offer') {
          await pc.setRemoteDescription(new RTCSessionDescription(msg.sdp));
          await flushIceQueue(peerId, msg.connId);
        }
      } else if (msg.type === 'ice' && msg.candidate && msg.connId) {
        const pc = voice.pcs[peerId];
        if (pc && pc._connId === msg.connId && pc.remoteDescription) {
          try { await pc.addIceCandidate(new RTCIceCandidate(msg.candidate)); } catch (e) {}
        } else {
          voice.iceQueues[peerId] = voice.iceQueues[peerId] || {};
          voice.iceQueues[peerId][msg.connId] = voice.iceQueues[peerId][msg.connId] || [];
          voice.iceQueues[peerId][msg.connId].push(msg.candidate);
        }
      }
    });
  }

  function reconnectAllPeers() {
    Object.keys(voice.peerInfo).forEach(peerId => {
      if (myUid > peerId) initiateVoiceOffer(peerId);
      else sendVoiceSignal(peerId, { type: 'need_offer' });
    });
  }

  function preacquireMicStream() {
    if (voice.localStream) return Promise.resolve(voice.localStream);
    if (voice.micInitPromise) return voice.micInitPromise;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return Promise.resolve(null);
    voice.micInitPromise = navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 },
      video: false
    }).then(stream => {
      voice.localStream = stream;
      voice.micInitPromise = null;
      return stream;
    }).catch(() => { voice.micInitPromise = null; return null; });
    return voice.micInitPromise;
  }

  async function ensureMeshJoined() {
    if (!isActive() || !db || !roomCode) return;
    if (voice.meshJoined && voice.myPeerRef) return;
    if (voice.meshJoinPromise) return voice.meshJoinPromise;

    voice.meshJoinPromise = (async () => {
      voice.meshJoined = true;
      voice.sessionId = 'vs_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 5);

      voice.sigRef = db.ref(`mono_rooms/${roomCode}/voice/signals/${myUid}`);
      await voice.sigRef.remove().catch(() => {});
      try { voice.sigRef.onDisconnect().remove(); } catch (e) {}
      voice.sigRef.on('child_added', (snap) => {
        const val = snap.val();
        snap.ref.remove().catch(() => {});
        handleVoiceSignal(val);
      });

      voice.myPeerRef = db.ref(`mono_rooms/${roomCode}/voice/peers/${myUid}`);
      try { voice.myPeerRef.onDisconnect().remove(); } catch (e) {}
      await voice.myPeerRef.set({
        name: getMyDisplayName(),
        hasMic: voice.hasMic,
        sid: voice.sessionId,
        ts: Date.now()
      }).catch(() => {});
      updateMicUI();
    })().finally(() => { voice.meshJoinPromise = null; });
    return voice.meshJoinPromise;
  }

  function leaveVoiceMesh() {
    voice.meshJoinPromise = null;
    if (voice.sigRef) { try { voice.sigRef.off(); voice.sigRef.remove().catch(() => {}); } catch (e) {} voice.sigRef = null; }
    if (voice.myPeerRef) { try { voice.myPeerRef.remove().catch(() => {}); } catch (e) {} voice.myPeerRef = null; }
    Object.keys(voice.pcs).forEach(closeVoicePeer);
    voice.meshJoined = false;
    voice.speakerBlocked = false;
    voice.iceQueues = {};
    voice.sigChains = {};
    updateMicUI();
  }

  function attachVoicePeersWatcher(code) {
    if (voice.peersWatchRef) { try { voice.peersWatchRef.off(); } catch (e) {} }
    voice.peersWatchRef = db.ref(`mono_rooms/${code}/voice/peers`);
    voice.peersWatchRef.on('value', async (snap) => {
      if (!isActive() || roomCode !== code) return;
      const raw = snap.val() || {};
      const prevInfo = voice.peerInfo;
      const nextPeers = {};
      let anySpeakerActive = voice.hasMic;

      Object.keys(raw).forEach(pid => {
        if (pid === myUid) return;
        const info = raw[pid];
        if (!info) return;
        nextPeers[pid] = { name: info.name || 'Teman', hasMic: !!info.hasMic, sid: info.sid || '' };
        if (info.hasMic) anySpeakerActive = true;
      });
      voice.peerInfo = nextPeers;

      if (!anySpeakerActive) {
        if (voice.meshJoined) leaveVoiceMesh();
        updateMicUI();
        return;
      }
      await ensureMeshJoined();

      // Tutup peer yang keluar atau ganti sesi baru (reload HP)
      Object.keys(voice.pcs).forEach(pid => {
        if (!voice.peerInfo[pid] || (prevInfo[pid] && prevInfo[pid].sid !== voice.peerInfo[pid].sid)) {
          closeVoicePeer(pid);
        }
      });

      // Hanya pemegang UID lebih besar yang mengirim Offer (anti-bentrok glare!)
      Object.keys(voice.peerInfo).forEach(pid => {
        if (!voice.pcs[pid] && myUid > pid) initiateVoiceOffer(pid);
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
        updateMicUI();
        toast('🎙️ Sentuh layar sekali untuk aktifkan Mic!');
      } else if (!isAuto) {
        toast('Izin mikrofon ditolak! Aktifkan izin Mic di browser HP. 🎙️');
      }
      return;
    }

    voice.hasMic = true;
    voice.muted = false;
    voice.userMutedMic = false;
    voice.pendingAutoMic = false;

    await ensureMeshJoined();
    if (voice.myPeerRef) {
      await voice.myPeerRef.set({
        name: getMyDisplayName(),
        hasMic: true,
        sid: voice.sessionId,
        ts: Date.now()
      }).catch(() => {});
    }

    // Pasang track mic ke seluruh koneksi yang sudah terbentuk
    for (const peerId of Object.keys(voice.pcs)) {
      const pc = voice.pcs[peerId];
      if (pc) await attachLocalTrackToPC(pc);
    }

    // Jika ada peer yang belum terhubung atau belum punya PC, langsung mulai koneksi
    Object.keys(voice.peerInfo).forEach(pid => {
      if (!voice.pcs[pid] && myUid > pid) initiateVoiceOffer(pid);
    });
    updateMicUI();
    toast('🎙️ Mic Real-Time AKTIF! Langsung bisa ngobrol!');
  }

  function leaveVoiceChat() {
    if (voice.peersWatchRef) { try { voice.peersWatchRef.off(); } catch (e) {} voice.peersWatchRef = null; }
    if (pttRef) { try { pttRef.off(); } catch (e) {} pttRef = null; }
    stopPttRecord();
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
    wrap.className = 'p-2.5 rounded-2xl bg-slate-900/85 border border-white/25 text-white';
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

    btnToggle.onclick = () => { playClick(); if (isTesting) stopMicTest(); else startMicTest(); };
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
  // WAKE LOCK, PRESENCE, LOBBY & SYNC GAME MONOPOLI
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
    if (!db || !roomCode || !isActive()) return;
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
      if (fbOnline && isActive() && roomCode) registerMyPresence();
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

    const active = isActive() && !!roomState;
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
    const ar = window.MonoData.ARENAS[roomState.arena] || window.MonoData.ARENAS.nusantara;
    document.getElementById('mm-lobby-info').textContent = `${ar.icon} ${ar.name} • 💰 Modal ${window.MonoData.formatRpShort(roomState.startCash || 1500000)}`;

    const list = getOrderedPlayers(roomState.players);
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
        const act = actionQueue.shift();
        if (typeof callbacks.onAction === 'function') await callbacks.onAction(act);
      }
    } finally { processingQueue = false; }
  }

  function attachRoomListeners(code) {
    roomRef = db.ref('mono_rooms/' + code);
    actionsRef = roomRef.child('actions');
    chatRef = roomRef.child('chat');
    processedActionIds.clear();
    actionQueue = [];

    registerMyPresence();
    attachConnectionMonitor();
    requestWakeLock();
    attachVoicePeersWatcher(code);
    attachPttListener(code);

    let started = false;
    roomRef.on('value', snap => {
      const val = snap.val();
      if (!val) {
        if (mode !== 'offline') { leaveRoom(true); toast('🔌 Room Mabar telah ditutup oleh Host.'); }
        return;
      }
      if (mode === 'guest' && val.players && !val.players[myUid]) {
        leaveRoom(true); toast('👢 Kamu dikeluarkan dari room oleh Host.'); return;
      }

      roomState = val;
      if (val.arena && typeof callbacks.onArenaSync === 'function' && mode === 'guest' && !started) {
        callbacks.onArenaSync(val.arena, val.startCash, val.boardShape || 'klasik');
      }
      renderLobbyUI();

      if (val.status === 'playing' && !started) {
        started = true;
        if (typeof window._stopMonoLobbyMicTest === 'function') window._stopMonoLobbyMicTest(true);
        document.getElementById('btn-mono-chat')?.classList.remove('hidden');
        const ordered = getOrderedPlayers(val.players);
        if (typeof callbacks.onGameStart === 'function') {
          callbacks.onGameStart({
            roomCode: code,
            seed: val.seed || 12345,
            arena: val.arena || 'nusantara',
            boardShape: val.boardShape || 'klasik',
            startCash: val.startCash || 1500000,
            players: ordered
          });
        }
        // Pastikan tombol Mic, PTT, dan pil suara tampil setelah in-setup dilepas!
        setTimeout(() => {
          updateMicUI();
          if (voice.hasMic && Object.keys(voice.peerInfo).some(id => voice.peerStates[id] !== 'connected')) {
            reconnectAllPeers();
          }
        }, 300);
      }
    });

    actionsRef.on('child_added', snap => {
      const id = snap.key;
      if (processedActionIds.has(id)) return;
      processedActionIds.add(id);
      const act = snap.val();
      if (act) { actionQueue.push(act); drainActionQueue(); }
    });

    const msgBox = document.getElementById('mono-chat-messages');
    if (msgBox) msgBox.innerHTML = '';
    chatRef.limitToLast(40).on('child_added', snap => {
      const m = snap.val();
      if (m) appendChatMsg(m);
    });
  }

  async function hostRoom(profile, arenaId, startCash, reuseCode = null, boardShape = 'klasik') {
    if (!db) { toast('Firebase belum siap, cek koneksi internet! 🌐'); return; }
    try {
      leaveRoom(true, false);
      if (voice.autoMicWanted) { unlockAudioPool(); preacquireMicStream(); }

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
        if (snap.exists() && snap.val().players && snap.val().players[myUid]) {
          await db.ref(`mono_rooms/${code}/players/${myUid}`).update({ connected: true, name: hostData.name, charIndex: hostData.charIndex, evolved: hostData.evolved });
        } else {
          await db.ref('mono_rooms/' + code).set({
            createdAt: Date.now(), status: 'lobby', arena: arenaId, boardShape, startCash,
            seed: Math.floor(Math.random() * 900000) + 100000,
            players: { [myUid]: hostData }
          });
        }
      } else {
        await db.ref('mono_rooms/' + code).set({
          createdAt: Date.now(), status: 'lobby', arena: arenaId, boardShape, startCash,
          seed: Math.floor(Math.random() * 900000) + 100000,
          players: { [myUid]: hostData }
        });
      }

      if (voice.autoMicWanted && !voice.userMutedMic) await enableRealTimeMic(true);
      attachRoomListeners(code);
      toast(`👑 Room ${code} siap! Suara Real-Time & Walkie-Talkie aktif!`);
    } catch (e) {
      mode = 'offline';
      toast('⚠️ Gagal buat room: ' + e.message);
    }
  }

  async function joinRoom(rawCode, profile) {
    if (!db) { toast('Firebase belum siap, cek koneksi internet! 🌐'); return; }
    const code = String(rawCode || '').trim().toUpperCase();
    if (code.length < 4) { toast('Masukkan Kode Room 5 huruf dulu! 🔑'); return; }
    try {
      if (voice.autoMicWanted) { unlockAudioPool(); preacquireMicStream(); }
      const snap = await db.ref('mono_rooms/' + code).once('value');
      const val = snap.val();
      if (!val) { toast('❌ Room tidak ditemukan!'); return; }
      const alreadyIn = !!(val.players && val.players[myUid]);
      if (val.status === 'playing' && !alreadyIn) { toast('⚠️ Room sudah mulai bermain!'); return; }
      const list = getOrderedPlayers(val.players);
      if (list.length >= 4 && !alreadyIn) { toast('⚠️ Room sudah penuh (maksimal 4 pemain)!'); return; }

      leaveRoom(true, false);
      mode = 'guest';
      roomCode = code;
      try {
        sessionStorage.setItem('mono_active_guest_room', code);
        sessionStorage.removeItem('mono_active_host_room');
      } catch (e) {}

      if (alreadyIn) {
        await db.ref(`mono_rooms/${code}/players/${myUid}`).update({
          connected: true,
          name: (profile.name || '').trim() || val.players[myUid].name || 'Pemain',
          charIndex: profile.charIndex || 0,
          evolved: !!profile.evolved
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
      if (voice.autoMicWanted && !voice.userMutedMic) await enableRealTimeMic(true);
      attachRoomListeners(code);
      toast(`✅ Berhasil masuk Room ${code}!`);
    } catch (e) {
      mode = 'offline';
      toast('⚠️ Gagal gabung: ' + e.message);
    }
  }

  function tryRestoreSession(profile, arenaId, startCash, onRestoring) {
    let savedHost = '', savedGuest = '';
    try {
      savedHost = sessionStorage.getItem('mono_active_host_room') || '';
      savedGuest = sessionStorage.getItem('mono_active_guest_room') || '';
    } catch (e) {}
    if (savedHost && savedHost.length >= 4) { onRestoring?.(); hostRoom(profile, arenaId, startCash, savedHost); }
    else if (savedGuest && savedGuest.length >= 4) { onRestoring?.(); joinRoom(savedGuest, profile); }
  }

  async function addBotToLobby() {
    if (mode !== 'host' || !roomRef || !roomState) return;
    const list = getOrderedPlayers(roomState.players);
    if (list.length >= 4) return;
    const chars = window.MonoChars.getAll();
    const botId = 'bot_' + Math.random().toString(36).slice(2, 7);
    const ci = Math.floor(Math.random() * chars.length);
    await roomRef.child('players/' + botId).set({
      name: (chars[ci]?.defaultName || 'Bot') + ' Bot',
      charIndex: ci, evolved: false, isBot: true, isHost: false, connected: true, joinedAt: Date.now()
    });
  }

  async function syncHostSettings(arenaId, startCash, boardShape = 'klasik') {
    if (mode !== 'host' || !roomRef || !roomState || roomState.status !== 'lobby') return;
    await roomRef.update({ arena: arenaId, startCash, boardShape });
  }

  async function syncMyProfile(profile) {
    if (mode === 'offline' || !roomRef || !roomState || roomState.status !== 'lobby') return;
    await roomRef.child('players/' + myUid).update({
      name: (profile.name || '').trim() || 'Pemain',
      charIndex: profile.charIndex || 0,
      evolved: !!profile.evolved
    });
  }

  async function startOnlineMatch() {
    if (mode !== 'host' || !roomRef || !roomState) return;
    if (getOrderedPlayers(roomState.players).length < 2) return;
    if (typeof window._stopMonoLobbyMicTest === 'function') window._stopMonoLobbyMicTest(true);
    await roomRef.child('actions').remove();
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

  function leaveRoom(silent = false, clearSaved = true) {
    leaveVoiceChat();
    releaseWakeLock();
    if (typeof window._stopMonoLobbyMicTest === 'function') window._stopMonoLobbyMicTest(true);
    if (clearSaved) {
      try {
        sessionStorage.removeItem('mono_active_host_room');
        sessionStorage.removeItem('mono_active_guest_room');
      } catch (e) {}
    }
    if (actionsRef) { actionsRef.off(); actionsRef = null; }
    if (chatRef) { chatRef.off(); chatRef = null; }
    if (connRef) { connRef.off(); connRef = null; }
    if (roomRef) {
      roomRef.off();
      if (clearSaved) {
        if (mode === 'host') roomRef.remove().catch(() => {});
        else if (mode === 'guest') roomRef.child('players/' + myUid).remove().catch(() => {});
      }
      roomRef = null;
    }
    mode = 'offline'; roomCode = ''; roomState = null; unreadChat = 0;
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
    const msg = [
      `🕌 Yuk Mabar *Monopoli 3D Kota Kudus*!`,
      infoTxt ? `🌍 ${infoTxt}` : null,
      `🔑 Kode Room: *${roomCode}*`,
      ``,
      `📌 *Cara Masuk Room:*`,
      `1. Klik link di bawah ini (otomatis masuk room & Mic langsung aktif!)`,
      `2. Ganti nama & karakter 3D sesukamu`,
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
    canControlPlayer: (player) => {
      if (mode === 'offline') return !player.isBot;
      if (player.isBot) return false;
      return player.uid === myUid;
    },
    canDriveBot: (player) => {
      if (!player) return false;
      if (player.isBot) return mode === 'offline' || mode === 'host';
      if (mode === 'host' && roomState?.players?.[player.uid]?.connected === false) return true;
      return false;
    },
    hostRoom,
    joinRoom,
    tryRestoreSession,
    addBotToLobby,
    syncHostSettings,
    syncMyProfile,
    startOnlineMatch,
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
