// =========================================================================
// MONOPOLI-MABAR.JS V4.0 — DISAMAKAN DENGAN MABAR ULAR TANGGA (FIREBASE RTDB)
// + ANTI-PUTUS .info/connected + WAKE LOCK + PRESENCE + AUTO-RECOVER WA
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

  let roomRef = null, actionsRef = null, chatRef = null, connRef = null;
  let roomState = null;
  let fbOnline = true;
  let wakeLock = null;
  let unreadChat = 0;
  let actionQueue = [];
  let processingQueue = false;
  let processedActionIds = new Set();
  let callbacks = {};

  function genRoomCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let s = '';
    for (let i = 0; i < 5; i++) s += chars[Math.floor(Math.random() * chars.length)];
    return s;
  }

  function isActive() {
    return mode === 'host' || mode === 'guest';
  }

  async function requestWakeLock() {
    try {
      if ('wakeLock' in navigator && !wakeLock && isActive()) {
        wakeLock = await navigator.wakeLock.request('screen');
        wakeLock.addEventListener('release', () => { wakeLock = null; });
      }
    } catch (e) {}
  }

  function releaseWakeLock() {
    try {
      if (wakeLock) { wakeLock.release().catch(() => {}); wakeLock = null; }
    } catch (e) {}
  }

  function updateConnStatusPill() {
    let pill = document.getElementById('mono-conn-pill');
    if (!pill) {
      pill = document.createElement('div');
      pill.id = 'mono-conn-pill';
      pill.style.cssText = 'position:fixed;top:52px;right:12px;z-index:60;pointer-events:none;';
      document.body.appendChild(pill);
    }
    if (!isActive() || fbOnline) {
      pill.classList.add('hidden');
      return;
    }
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
    }
  }

  async function drainActionQueue() {
    if (processingQueue) return;
    processingQueue = true;
    try {
      while (actionQueue.length) {
        const act = actionQueue.shift();
        if (typeof callbacks.onAction === 'function') {
          await callbacks.onAction(act);
        }
      }
    } finally {
      processingQueue = false;
    }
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

    let started = false;
    roomRef.on('value', snap => {
      const val = snap.val();
      if (!val) {
        if (mode !== 'offline') {
          leaveRoom(true);
          if (window.showToast) window.showToast('🔌 Room Mabar telah ditutup oleh Host.');
        }
        return;
      }
      // Jika Tamu di-kick oleh Host dari lobby
      if (mode === 'guest' && val.players && !val.players[myUid]) {
        leaveRoom(true);
        if (window.showToast) window.showToast('👢 Kamu dikeluarkan dari room oleh Host.');
        return;
      }

      roomState = val;
      if (val.arena && typeof callbacks.onArenaSync === 'function' && mode === 'guest' && !started) {
        callbacks.onArenaSync(val.arena, val.startCash, val.boardShape || 'klasik');
      }
      renderLobbyUI();

      if (val.status === 'playing' && !started) {
        started = true;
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
      }
    });

    actionsRef.on('child_added', snap => {
      const id = snap.key;
      if (processedActionIds.has(id)) return;
      processedActionIds.add(id);
      const act = snap.val();
      if (act) {
        actionQueue.push(act);
        drainActionQueue();
      }
    });

    const msgBox = document.getElementById('mono-chat-messages');
    if (msgBox) msgBox.innerHTML = '';
    chatRef.limitToLast(40).on('child_added', snap => {
      const m = snap.val();
      if (m) appendChatMsg(m);
    });
  }

  async function hostRoom(profile, arenaId, startCash, reuseCode = null, boardShape = 'klasik') {
    if (!db) { window.showToast?.('Firebase belum siap, cek koneksi internet! 🌐'); return; }
    try {
      leaveRoom(true, false);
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

      attachRoomListeners(code);
      window.showToast?.(`👑 Room ${code} siap! Kirim ke WA atau bagikan kode ke teman!`);
    } catch (e) {
      mode = 'offline';
      window.showToast?.('⚠️ Gagal buat room: ' + e.message);
    }
  }

  async function joinRoom(rawCode, profile) {
    if (!db) { window.showToast?.('Firebase belum siap, cek koneksi internet! 🌐'); return; }
    const code = String(rawCode || '').trim().toUpperCase();
    if (code.length < 4) { window.showToast?.('Masukkan Kode Room 5 huruf dulu! 🔑'); return; }
    try {
      const snap = await db.ref('mono_rooms/' + code).once('value');
      const val = snap.val();
      if (!val) { window.showToast?.('❌ Room tidak ditemukan!'); return; }
      const alreadyIn = !!(val.players && val.players[myUid]);
      if (val.status === 'playing' && !alreadyIn) {
        window.showToast?.('⚠️ Room sudah mulai bermain!');
        return;
      }
      const list = getOrderedPlayers(val.players);
      if (list.length >= 4 && !alreadyIn) {
        window.showToast?.('⚠️ Room sudah penuh (maksimal 4 pemain)!');
        return;
      }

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
      attachRoomListeners(code);
      window.showToast?.(`✅ Berhasil masuk Room ${code}!`);
    } catch (e) {
      mode = 'offline';
      window.showToast?.('⚠️ Gagal gabung: ' + e.message);
    }
  }

  function tryRestoreSession(profile, arenaId, startCash, onRestoring) {
    let savedHost = '', savedGuest = '';
    try {
      savedHost = sessionStorage.getItem('mono_active_host_room') || '';
      savedGuest = sessionStorage.getItem('mono_active_guest_room') || '';
    } catch (e) {}
    if (savedHost && savedHost.length >= 4) {
      onRestoring?.();
      hostRoom(profile, arenaId, startCash, savedHost);
    } else if (savedGuest && savedGuest.length >= 4) {
      onRestoring?.();
      joinRoom(savedGuest, profile);
    }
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
      charIndex: ci,
      evolved: false,
      isBot: true,
      isHost: false,
      connected: true,
      joinedAt: Date.now()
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
    const list = getOrderedPlayers(roomState.players);
    if (list.length < 2) return;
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
    chatRef.push({ uid: myUid, name: myName || 'Pemain', text: clean, ts: Date.now() }).catch(() => {});
  }

  function leaveRoom(silent = false, clearSaved = true) {
    releaseWakeLock();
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
    if (!silent && window.showToast) window.showToast('Keluar dari Room Mabar.');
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
      `1. Klik link di bawah ini (otomatis masuk room!)`,
      `2. Ganti nama & karakter 3D sesukamu`,
      ``,
      `👉 *Link Mabar:*`,
      url
    ].filter(line => line !== null).join('\n');
    window.open('https://api.whatsapp.com/send?text=' + encodeURIComponent(msg), '_blank');
  }

  // Anti-putus saat pindah tab / balik dari WhatsApp (sama seperti mabar.js Ular Tangga)
  window.addEventListener('online', () => {
    if (isActive() && db && roomCode) {
      try { db.goOnline(); } catch (e) {}
      registerMyPresence();
      updateConnStatusPill();
    }
  });
  window.addEventListener('offline', () => {
    fbOnline = false;
    updateConnStatusPill();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && isActive() && db && roomCode) {
      try { db.goOnline(); } catch (e) {}
      registerMyPresence();
      requestWakeLock();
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
      // Jika pemain online terputus di tengah jalan, Host bisa lanjutkan agar game tidak macet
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
    leaveRoom,
    shareToWA,
    clearUnread: () => {
      unreadChat = 0;
      const b = document.getElementById('mono-chat-badge');
      if (b) b.classList.add('hidden');
    }
  };
})();