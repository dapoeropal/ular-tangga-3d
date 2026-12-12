// =========================================================================
// MABAR ONLINE JARAK JAUH (FIREBASE REALTIME DB + CHAT + VOICE RELAY V2)
// OPTIMASI ANTI-PUTUS: ADAPTIVE VAD + JEDA NAPAS 1.15s + FULL-DUPLEX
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
    roomPlayers: [],
    activeMatchId: null,
    seenEvents: new Set(),
    seenChats: new Set(),
    seenVoiceClips: new Set(),
    chatOpen: false,
    unreadChat: 0,
    pendingRollSlot: null,
    rollRetryTimer: null,
    roomRef: null,
    actionsRef: null,
    eventsRef: null,
    chatRef: null,
    voiceRelayRef: null
  };

  // =========================================================================
  // SMART VOICE RELAY V2 VIA FIREBASE (LEBIH PEKA, HALUS & ANTI-PUTUS)
  // =========================================================================
  const SILENT_WAV = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

  const voice = {
    active: false,
    muted: false,
    speakerUnlocked: false,
    sharedAudio: null,
    localStream: null,
    vadCtx: null,
    vadAnalyser: null,
    vadRaf: null,
    recorder: null,
    isRecording: false,
    recordStartTs: 0,
    lastVoiceTs: 0,
    noiseFloor: 0.008,
    hotFrames: 0,
    playQueue: [],
    isPlayingRemote: false,
    playGuardTimer: null
  };

  function getSupportedAudioMime() {
    if (typeof MediaRecorder === 'undefined') return '';
    const list = [
      'audio/webm;codecs=opus',
      'audio/webm',
      'audio/mp4',
      'audio/ogg;codecs=opus'
    ];
    for (let i = 0; i < list.length; i++) {
      if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(list[i])) {
        return list[i];
      }
    }
    return '';
  }

  function dataUrlToBlob(dataUrl) {
    try {
      const parts = dataUrl.split(',');
      if (parts.length < 2) return null;
      const mimeMatch = parts[0].match(/:(.*?);/);
      const mime = mimeMatch ? mimeMatch[1] : 'audio/webm';
      const bin = atob(parts[1]);
      const len = bin.length;
      const u8 = new Uint8Array(len);
      for (let i = 0; i < len; i++) u8[i] = bin.charCodeAt(i);
      return new Blob([u8], { type: mime });
    } catch (e) {
      return null;
    }
  }

  function ensureSharedAudio() {
    if (!voice.sharedAudio) {
      const a = document.createElement('audio');
      a.playsInline = true;
      a.setAttribute('playsinline', '');
      a.preload = 'auto';
      a.style.display = 'none';
      document.body.appendChild(a);
      voice.sharedAudio = a;
    }
    return voice.sharedAudio;
  }

  function unlockSpeakerAudio() {
    if (voice.speakerUnlocked || voice.isPlayingRemote) return;
    try {
      const a = ensureSharedAudio();
      a.src = SILENT_WAV;
      a.volume = 1.0;
      const p = a.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          a.pause();
          voice.speakerUnlocked = true;
        }).catch(() => {});
      } else {
        voice.speakerUnlocked = true;
      }
    } catch (e) {}
  }

  document.addEventListener('pointerdown', unlockSpeakerAudio, { passive: true });
  document.addEventListener('touchstart', unlockSpeakerAudio, { passive: true });

  function showVoicePill(text, colorClass = 'bg-emerald-600/95') {
    let pill = document.getElementById('mabar-voice-pill');
    if (!pill) {
      pill = document.createElement('div');
      pill.id = 'mabar-voice-pill';
      pill.style.cssText = 'position:fixed;bottom:58px;left:12px;z-index:60;pointer-events:none;';
      document.body.appendChild(pill);
    }
    if (!text) {
      pill.classList.add('hidden');
      return;
    }
    pill.className = `${colorClass} text-white text-[11px] font-black px-3 py-1 rounded-full border-2 border-white shadow-lg whitespace-nowrap`;
    pill.textContent = text;
    pill.classList.remove('hidden');
  }

  function ensureMicButtons() {
    let hudMic = document.getElementById('btn-mabar-mic');
    if (!hudMic) {
      const chatBtn = document.getElementById('btn-mabar-chat');
      hudMic = document.createElement('button');
      hudMic.id = 'btn-mabar-mic';
      hudMic.type = 'button';
      hudMic.title = 'Mic Mabar On/Mute';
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

    if (hudMic) {
      hudMic.classList.toggle('hidden', !active);
      if (!voice.active) {
        hudMic.textContent = '🎙️';
        hudMic.className = `btn-juicy ${!active ? 'hidden ' : ''}bg-gradient-to-b from-indigo-500 to-blue-600 text-white w-10 h-10 sm:w-11 sm:h-11 rounded-2xl border-2 border-white flex items-center justify-center text-lg sm:text-xl shadow-md`;
      } else if (voice.muted) {
        hudMic.textContent = '🔇';
        hudMic.className = `btn-juicy ${!active ? 'hidden ' : ''}bg-gradient-to-b from-rose-500 to-red-600 text-white w-10 h-10 sm:w-11 sm:h-11 rounded-2xl border-2 border-white flex items-center justify-center text-lg sm:text-xl shadow-md`;
      } else {
        hudMic.textContent = voice.isRecording ? '🗣️' : '🎙️';
        hudMic.className = `btn-juicy ${!active ? 'hidden ' : ''}bg-gradient-to-b ${
          voice.isRecording ? 'from-amber-400 to-orange-500 ring-2 ring-yellow-300' : 'from-emerald-400 to-green-600 ring-2 ring-emerald-300'
        } text-white w-10 h-10 sm:w-11 sm:h-11 rounded-2xl border-2 border-white flex items-center justify-center text-lg sm:text-xl shadow-md`;
      }
    }

    if (lobbyMic) {
      lobbyMic.classList.toggle('hidden', !active);
      if (!voice.active) {
        lobbyMic.textContent = '🎙️ Aktifkan Mic Mabar (Open Mic)';
        lobbyMic.className = 'btn-juicy w-full mt-2 py-2 px-3 rounded-2xl font-display font-bold text-xs sm:text-sm border-2 border-white shadow flex items-center justify-center gap-1.5 text-white bg-gradient-to-r from-indigo-500 to-sky-500';
      } else if (voice.muted) {
        lobbyMic.textContent = '🔇 Mic Dimute (Tap untuk Nyalakan)';
        lobbyMic.className = 'btn-juicy w-full mt-2 py-2 px-3 rounded-2xl font-display font-bold text-xs sm:text-sm border-2 border-white shadow flex items-center justify-center gap-1.5 text-white bg-gradient-to-r from-rose-500 to-red-600';
      } else {
        lobbyMic.textContent = voice.isRecording
          ? '🗣️ Sedang Merekam Suaramu...'
          : '🎙️ Mic AKTIF — Langsung Ngomong Saja! (Tap Mute)';
        lobbyMic.className = `btn-juicy w-full mt-2 py-2 px-3 rounded-2xl font-display font-bold text-xs sm:text-sm border-2 border-white shadow flex items-center justify-center gap-1.5 text-white bg-gradient-to-r ${
          voice.isRecording ? 'from-amber-500 to-orange-600' : 'from-emerald-500 to-green-600'
        }`;
      }
    }
  }

  function sendVoiceClipToFirebase(blob) {
    if (!isActive() || !fbDb || !state.roomCode || !blob) return;
    if (blob.size < 350 || blob.size > 240000) return;

    const senderName = (state.myName || '').trim() || state.roomPlayers[state.mySlot]?.name || (state.mode === 'host' ? 'Host' : 'Tamu');
    const reader = new FileReader();
    reader.onloadend = () => {
      const dataUrl = reader.result;
      if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:audio')) return;
      const clipRef = fbDb.ref(`rooms/${state.roomCode}/voice_clips`).push();
      clipRef.set({
        senderId: myClientId,
        senderName,
        audio: dataUrl,
        ts: Date.now()
      }).then(() => {
        // Hapus otomatis setelah 12 detik agar koneksi lambat tetap sempat menerima
        setTimeout(() => clipRef.remove().catch(() => {}), 12000);
      }).catch(() => {});
    };
    reader.readAsDataURL(blob);
  }

  function startClipRecording() {
    if (!voice.localStream || voice.isRecording || voice.muted || !voice.active) return;
    if (typeof MediaRecorder === 'undefined') return;

    const mimeType = getSupportedAudioMime();
    const opts = { audioBitsPerSecond: 24000 };
    if (mimeType) opts.mimeType = mimeType;

    let rec;
    try {
      rec = new MediaRecorder(voice.localStream, opts);
    } catch (e) {
      try { rec = new MediaRecorder(voice.localStream); } catch (err) { return; }
    }

    const chunks = [];
    const startedAt = Date.now();
    voice.recorder = rec;
    voice.isRecording = true;
    voice.recordStartTs = startedAt;
    voice.lastVoiceTs = startedAt;
    updateMicUI();
    if (!voice.isPlayingRemote) showVoicePill('🗣️ Kamu berbicara...', 'bg-amber-500/95');

    rec.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };

    rec.onstop = () => {
      voice.isRecording = false;
      voice.recorder = null;
      updateMicUI();
      if (!voice.isPlayingRemote) showVoicePill('');

      const dur = Date.now() - startedAt;
      if (chunks.length > 0 && dur >= 220) {
        const outBlob = new Blob(chunks, { type: rec.mimeType || mimeType || 'audio/webm' });
        sendVoiceClipToFirebase(outBlob);
      }
    };

    try {
      rec.start();
    } catch (e) {
      voice.isRecording = false;
      voice.recorder = null;
      updateMicUI();
    }
  }

  function stopClipRecording() {
    if (voice.recorder && voice.recorder.state === 'recording') {
      try { voice.recorder.stop(); } catch (e) {}
    }
  }

  function processVoicePlayQueue() {
    if (voice.isPlayingRemote || !voice.playQueue.length) return;
    const item = voice.playQueue.shift();
    if (!item || !item.audio) { processVoicePlayQueue(); return; }

    voice.isPlayingRemote = true;
    showVoicePill(`🔊 ${item.senderName} berbicara...`, 'bg-sky-600/95');

    const a = ensureSharedAudio();
    let objUrl = null;
    let finished = false;

    const finishPlay = () => {
      if (finished) return;
      finished = true;
      clearTimeout(voice.playGuardTimer);
      a.onended = null;
      a.onerror = null;
      if (objUrl) { try { URL.revokeObjectURL(objUrl); } catch (e) {} objUrl = null; }
      voice.isPlayingRemote = false;

      if (voice.playQueue.length > 0) {
        processVoicePlayQueue();
      } else {
        showVoicePill(voice.isRecording ? '🗣️ Kamu berbicara...' : '', 'bg-amber-500/95');
      }
    };

    // Guard maksimal 11 detik (menyesuaikan batas klip 9 detik)
    voice.playGuardTimer = setTimeout(finishPlay, 11000);
    a.onended = finishPlay;
    a.onerror = finishPlay;

    const blob = dataUrlToBlob(item.audio);
    if (blob) {
      objUrl = URL.createObjectURL(blob);
      a.src = objUrl;
    } else {
      a.src = item.audio;
    }
    a.volume = 1.0;

    const p = a.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => {
        showToast(`🔊 ${item.senderName} bicara — tap layar sekali agar speaker aktif!`);
        finishPlay();
      });
    }
  }

  function attachVoiceRelayListener(code) {
    if (state.voiceRelayRef) { try { state.voiceRelayRef.off(); } catch (e) {} }
    state.seenVoiceClips.clear();
    state.voiceRelayRef = fbDb.ref(`rooms/${code}/voice_clips`);
    state.voiceRelayRef.on('child_added', (snap) => {
      const clip = snap.val();
      if (!clip || !clip.audio || state.seenVoiceClips.has(snap.key)) return;
      state.seenVoiceClips.add(snap.key);

      if (clip.senderId === myClientId) return;
      if (clip.ts && Date.now() - clip.ts > 16000) return;

      voice.playQueue.push({
        senderName: clip.senderName || 'Teman',
        audio: clip.audio
      });
      processVoicePlayQueue();
    });
  }

  async function startVoiceOpenMic() {
    if (!isActive() || !fbDb || !state.roomCode) {
      showToast('Masuk Room Mabar dulu untuk pakai Mic! 🎙️');
      return;
    }
    if (typeof window._stopLobbyMicTest === 'function') window._stopLobbyMicTest(true);
    unlockSpeakerAudio();

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showToast('Browser tidak mendukung Mic (pastikan link HTTPS). ❌');
      return;
    }

    try {
      voice.localStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        },
        video: false
      });
    } catch (err) {
      showToast('Izin mikrofon ditolak! Izinkan akses Mic di browser HP. 🎙️');
      return;
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    voice.vadCtx = new AudioCtx();
    if (voice.vadCtx.state === 'suspended') await voice.vadCtx.resume().catch(() => {});
    const src = voice.vadCtx.createMediaStreamSource(voice.localStream);
    voice.vadAnalyser = voice.vadCtx.createAnalyser();
    voice.vadAnalyser.fftSize = 256;
    src.connect(voice.vadAnalyser);

    voice.active = true;
    voice.muted = false;
    voice.noiseFloor = 0.008;
    voice.hotFrames = 0;
    updateMicUI();
    showToast('🎙️ Mic AKTIF (Mode Halus)! Langsung ngomong santai saja!');

    const buf = new Uint8Array(voice.vadAnalyser.fftSize);
    function vadLoop() {
      if (!voice.active || !voice.vadAnalyser) return;
      voice.vadRaf = requestAnimationFrame(vadLoop);

      if (voice.muted) {
        if (voice.isRecording) stopClipRecording();
        voice.hotFrames = 0;
        return;
      }

      voice.vadAnalyser.getByteTimeDomainData(buf);
      let sum = 0;
      let peak = 0;
      for (let i = 0; i < buf.length; i++) {
        const v = (buf[i] - 128) / 128;
        const av = Math.abs(v);
        if (av > peak) peak = av;
        sum += v * v;
      }
      const rms = Math.sqrt(sum / buf.length);
      const now = Date.now();

      if (!voice.isRecording) {
        // Kalibrasi suara latar pelan-pelan saat sedang diam
        if (!voice.isPlayingRemote && rms < 0.03) {
          voice.noiseFloor = Math.max(0.004, Math.min(0.022, voice.noiseFloor * 0.985 + rms * 0.015));
        }

        // Saat suara teman diputar, butuh suara agak lebih jelas biar gema speaker tidak memicu rekam palsu
        const startRms = voice.isPlayingRemote
          ? Math.max(0.026, voice.noiseFloor * 2.8)
          : Math.max(0.014, voice.noiseFloor * 2.1);
        const startPeak = voice.isPlayingRemote ? 0.080 : 0.045;

        if (rms > startRms || peak > startPeak) {
          voice.hotFrames++;
          if (voice.hotFrames >= 2) {
            voice.hotFrames = 0;
            startClipRecording();
          }
        } else {
          voice.hotFrames = 0;
        }
      } else {
        // Ambang rendah saat sudah merekam agar suara pelan / akhir kata tidak kepotong
        const keepRms = Math.max(0.008, voice.noiseFloor * 1.35);
        if (rms > keepRms || peak > 0.028) {
          voice.lastVoiceTs = now;
        }
        // Jeda napas 1,15 detik & durasi maksimal 9 detik per kalimat
        const silentTooLong = (now - voice.lastVoiceTs) > 1150;
        const maxClipReached = (now - voice.recordStartTs) > 9000;
        if (silentTooLong || maxClipReached) {
          stopClipRecording();
        }
      }
    }
    vadLoop();
  }

  function stopVoiceOpenMic(silent = true) {
    voice.active = false;
    voice.muted = false;
    voice.hotFrames = 0;
    if (voice.vadRaf) { cancelAnimationFrame(voice.vadRaf); voice.vadRaf = null; }
    stopClipRecording();
    voice.playQueue = [];
    clearTimeout(voice.playGuardTimer);
    voice.isPlayingRemote = false;

    if (voice.localStream) {
      voice.localStream.getTracks().forEach(t => { try { t.stop(); } catch (e) {} });
      voice.localStream = null;
    }
    if (voice.vadCtx) {
      try { voice.vadCtx.close(); } catch (e) {}
      voice.vadCtx = null;
    }
    voice.vadAnalyser = null;
    showVoicePill('');
    updateMicUI();
    if (!silent) showToast('🎙️ Mic dimatikan.');
  }

  function toggleVoiceMic() {
    sfx.playClick();
    unlockSpeakerAudio();
    if (!voice.active) {
      startVoiceOpenMic();
      return;
    }
    voice.muted = !voice.muted;
    if (voice.muted) {
      stopClipRecording();
      if (!voice.isPlayingRemote) showVoicePill('');
    }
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
    if (state.voiceRelayRef) { try { state.voiceRelayRef.off(); } catch (e) {} state.voiceRelayRef = null; }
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
    attachVoiceRelayListener(code);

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
    attachVoiceRelayListener(code);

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
      voice_clips: null,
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
        voice_clips: null,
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
    stopVoiceOpenMic(true);
    if (typeof window._stopLobbyMicTest === 'function') window._stopLobbyMicTest(true);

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
    state.seenVoiceClips.clear();
    clearTimeout(state.rollRetryTimer);
    state.mode = 'offline';
    state.roomCode = '';
    state.roomPlayers = [];
    state.mySlot = 0;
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
      isTesting = false;
      hearSelf = false;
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
      stopVoiceOpenMic(true);
      unlockSpeakerAudio();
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
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      gainNode = audioCtx.createGain();
      gainNode.gain.value = 0.0;
      source.connect(analyser);
      source.connect(gainNode);
      gainNode.connect(audioCtx.destination);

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
      sfx.playClick();
      if (isTesting) stopMicTest();
      else startMicTest();
    };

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
    onTurnFinished,
    toggleVoiceMic
  };
})();
