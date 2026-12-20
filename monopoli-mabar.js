// =========================================================================
// MONOPOLI-MABAR.JS — MABAR ONLINE + VS BOT + CHAT (AUTO-LINK FIREBASE)
// =========================================================================
window.MonoMabar = (function () {
  let db = null;
  let mode = 'offline'; // 'offline' | 'host' | 'guest'
  let roomCode = '';
  let myUid = (() => {
    try {
      let id = localStorage.getItem('mono_uid');
      if (!id) { id = 'mp_' + Math.random().toString(36).slice(2, 10); localStorage.setItem('mono_uid', id); }
      return id;
    } catch (e) { return 'mp_' + Math.random().toString(36).slice(2, 10); }
  })();

  let roomRef = null, actionsRef = null, chatRef = null;
  let roomState = null;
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

  // Otomatis baca konfigurasi Firebase dari mabar.js Ular Tangga!
  async function ensureFirebase() {
    if (db) return db;
    if (typeof firebase === 'undefined') {
      throw new Error('SDK Firebase belum termuat. Cek koneksi internet!');
    }
    if (firebase.apps && firebase.apps.length) {
      db = firebase.database();
      return db;
    }
    const res = await fetch('./mabar.js');
    if (!res.ok) throw new Error('File mabar.js tidak ditemukan untuk konfigurasi Firebase.');
    const txt = await res.text();
    const keys = ['apiKey', 'authDomain', 'databaseURL', 'projectId', 'storageBucket', 'messagingSenderId', 'appId'];
    const cfg = {};
    keys.forEach(k => {
      const m = txt.match(new RegExp(k + '\\s*:\\s*["\']([^"\']+)["\']'));
      if (m) cfg[k] = m[1];
    });
    if (!cfg.databaseURL) throw new Error('Konfigurasi databaseURL di mabar.js tidak terbaca.');
    firebase.initializeApp(cfg);
    db = firebase.database();
    return db;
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
    if (!menuBox || !lobbyBox) return;

    if (mode === 'offline' || !roomState) {
      menuBox.classList.remove('hidden');
      lobbyBox.classList.add('hidden');
      return;
    }

    menuBox.classList.add('hidden');
    lobbyBox.classList.remove('hidden');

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
      const div = document.createElement('div');
      div.className = 'flex items-center justify-between gap-2 bg-white px-2.5 py-1.5 rounded-xl border border-sky-200 text-xs font-extrabold';
      div.innerHTML = `
        <div class="flex items-center gap-2 min-w-0">
          <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${window.MonoData.PLAYER_COLORS[idx % 4]}"></span>
          <span class="text-lg leading-none">${ch.emoji}</span>
          <span class="truncate text-slate-900">${p.name}${p.uid === myUid ? ' (Kamu)' : ''}</span>
        </div>
        <div class="flex items-center gap-1 shrink-0">
          <span class="text-[10px] px-2 py-0.5 rounded-full ${p.isBot ? 'bg-indigo-100 text-indigo-800' : (p.isHost ? 'bg-amber-100 text-amber-900' : 'bg-emerald-100 text-emerald-800')}">${p.isBot ? '🤖 Bot' : (p.isHost ? '👑 Host' : '👤 Siap')}</span>
          ${isHost && p.isBot ? `<button data-rmbot="${p.uid}" class="text-rose-600 font-black px-1">✕</button>` : ''}
        </div>
      `;
      const rmBtn = div.querySelector(`[data-rmbot="${p.uid}"]`);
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
      if (badge) { badge.textContent = String(unreadChat); badge.classList.remove('hidden'); }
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

    let started = false;
    roomRef.on('value', snap => {
      const val = snap.val();
      if (!val) {
        if (mode !== 'offline') {
          leaveRoom(true);
          if (window.showToast) window.showToast('Room Mabar telah ditutup oleh Host.');
        }
        return;
      }
      roomState = val;
      if (val.arena && typeof callbacks.onArenaSync === 'function' && mode === 'guest' && !started) {
        callbacks.onArenaSync(val.arena, val.startCash);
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

  async function hostRoom(profile, arenaId, startCash) {
    try {
      await ensureFirebase();
      leaveRoom(true);
      const code = genRoomCode();
      mode = 'host';
      roomCode = code;
      const initData = {
        createdAt: Date.now(),
        status: 'lobby',
        arena: arenaId,
        startCash: startCash,
        seed: Math.floor(Math.random() * 900000) + 100000,
        players: {
          [myUid]: {
            name: profile.name || 'Host',
            charIndex: profile.charIndex || 0,
            evolved: !!profile.evolved,
            isBot: false,
            isHost: true,
            joinedAt: Date.now()
          }
        }
      };
      await db.ref('mono_rooms/' + code).set(initData);
      attachRoomListeners(code);
      if (window.showToast) window.showToast(`👑 Room ${code} siap! Bagikan kode ke teman!`);
    } catch (e) {
      mode = 'offline';
      if (window.showToast) window.showToast('⚠️ Gagal buat room: ' + e.message);
    }
  }

  async function joinRoom(rawCode, profile) {
    const code = String(rawCode || '').trim().toUpperCase();
    if (code.length < 4) { if (window.showToast) window.showToast('Masukkan Kode Room 5 huruf dulu!'); return; }
    try {
      await ensureFirebase();
      const snap = await db.ref('mono_rooms/' + code).once('value');
      const val = snap.val();
      if (!val) { if (window.showToast) window.showToast('❌ Room tidak ditemukan!'); return; }
      if (val.status === 'playing') { if (window.showToast) window.showToast('⚠️ Room sudah mulai bermain!'); return; }
      const list = getOrderedPlayers(val.players);
      if (list.length >= 4 && !val.players[myUid]) { if (window.showToast) window.showToast('⚠️ Room sudah penuh (4 pemain)!'); return; }

      leaveRoom(true);
      mode = 'guest';
      roomCode = code;
      await db.ref(`mono_rooms/${code}/players/${myUid}`).set({
        name: profile.name || 'Pemain',
        charIndex: profile.charIndex || 0,
        evolved: !!profile.evolved,
        isBot: false,
        isHost: false,
        joinedAt: Date.now()
      });
      attachRoomListeners(code);
      if (window.showToast) window.showToast(`🔗 Berhasil gabung Room ${code}!`);
    } catch (e) {
      mode = 'offline';
      if (window.showToast) window.showToast('⚠️ Gagal gabung: ' + e.message);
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
      joinedAt: Date.now()
    });
  }

  async function syncHostSettings(arenaId, startCash) {
    if (mode !== 'host' || !roomRef || !roomState || roomState.status !== 'lobby') return;
    await roomRef.update({ arena: arenaId, startCash });
  }

  async function syncMyProfile(profile) {
    if (mode === 'offline' || !roomRef || !roomState || roomState.status !== 'lobby') return;
    await roomRef.child('players/' + myUid).update({
      name: profile.name || 'Pemain',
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
    actionsRef.push({ ...actionObj, by: myUid, ts: Date.now() });
  }

  function sendChat(text, myName) {
    const clean = String(text || '').trim().slice(0, 120);
    if (!clean || !chatRef) return;
    chatRef.push({ uid: myUid, name: myName || 'Pemain', text: clean, ts: Date.now() });
  }

  function leaveRoom(silent = false) {
    if (actionsRef) { actionsRef.off(); actionsRef = null; }
    if (chatRef) { chatRef.off(); chatRef = null; }
    if (roomRef) {
      roomRef.off();
      if (mode === 'host') roomRef.remove().catch(() => {});
      else if (mode === 'guest') roomRef.child('players/' + myUid).remove().catch(() => {});
      roomRef = null;
    }
    mode = 'offline'; roomCode = ''; roomState = null; unreadChat = 0;
    actionQueue = []; processingQueue = false; processedActionIds.clear();
    document.getElementById('btn-mono-chat')?.classList.add('hidden');
    document.getElementById('mono-chat-panel')?.classList.add('hidden');
    renderLobbyUI();
    if (!silent && window.showToast) window.showToast('Keluar dari Room Mabar.');
  }

  function shareToWA() {
    if (!roomCode) return;
    const url = `${window.location.origin}${window.location.pathname}?room=${roomCode}`;
    const msg = `Yuk mabar Monopoli 3D Nusantara bareng! 🏦🎲\nKode Room: *${roomCode}*\nLangsung klik: ${url}`;
    window.open('https://wa.me/?text=' + encodeURIComponent(msg), '_blank');
  }

  return {
    init: (cbs) => { callbacks = cbs || {}; },
    isActive: () => mode !== 'offline',
    isHost: () => mode === 'host',
    getMyUid: () => myUid,
    getRoomCode: () => roomCode,
    canControlPlayer: (player) => {
      if (mode === 'offline') return !player.isBot;
      if (player.isBot) return false;
      return player.uid === myUid;
    },
    canDriveBot: (player) => {
      if (!player || !player.isBot) return false;
      return mode === 'offline' || mode === 'host';
    },
    hostRoom,
    joinRoom,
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
