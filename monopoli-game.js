// =========================================================================
// MONOPOLI-GAME.JS V3.9 — MULTI-KOTA + BANGUN DI TANAH SENDIRI SAJA
// + KARTU BEBAS PENJARA TUKAR TUNAI Rp 1.000.000 (SYNC MABAR!)
// + SLOW-MO & EKSPRESI 3D (KAGET, SENYUM CUAN, SEDIH SAAT UANG MINUS)
// + FIX BANGKRUT >2 PEMAIN: PROPERTI JADI BEBAS & LANJUT SAMPAI 1 PEMENANG
// =========================================================================
(function runMonopoliGameEngineV3() {
  const { GROUPS, TILES, DANA_CARDS, KES_CARDS, ARENAS, PLAYER_COLORS, PLAYER_COLOR_HEX, formatRp, formatRpShort } = window.MonoData;
  const Chars = window.MonoChars;
  const World = window.MonoWorld;
  const Mabar = window.MonoMabar;

  const PLAY_SFX = (fn, ...args) => {
    try { if (typeof sfx !== 'undefined' && sfx && typeof sfx[fn] === 'function') sfx[fn](...args); } catch (e) {}
  };
  const sleep = (ms) => new Promise(r => setTimeout(r, ms));
  const Lux = () => window.MonoLuxury || null;

  function makeSeededRng(seed) {
    let s = (Number(seed) || 12345) >>> 0;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }
  function shuffleSeeded(arr, seed) {
    const a = [...arr], rng = makeSeededRng(seed);
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  // Nilai tukar tunai Kartu Bebas Penjara (Rp 1.000.000)
  const JAIL_CARD_SELL_PRICE = 1000000;

  // Konfigurasi Setup & Profil Mabar
  let setupCount = 4;
  let setupStartCash = 1500000;
  let setupArena = 'nusantara';
  let setupBoardShape = 'klasik'; // 'klasik' | 'bundaran' | 'muria'
  let setupCity = 'kudus'; // 'kudus' | 'semarang' | 'jogja'
  let gamePace = 'santai'; // 'santai' | 'cepat'
  let setupConfigs = [
    { name: 'Pemain 1', charIndex: 0, isBot: false, evolved: false },
    { name: 'Bot 2',    charIndex: 1, isBot: true,  evolved: false },
    { name: 'Bot 3',    charIndex: 2, isBot: true,  evolved: false },
    { name: 'Bot 4',    charIndex: 3, isBot: true,  evolved: false }
  ];
  let myOnlineProfile = { name: 'Pemain', charIndex: 0, evolved: false };

  let tileOwnership = [];
  let parkingPot = 100000;
  let danaDeck = [], kesDeck = [];
  let activityHistory = [];
  let globalRound = 1, activeCityEvent = null, eventDeck = [];
  let hasRolledThisTurn = false, extraTurnPending = false, doublesStreak = 0, lastDiceSum = 7;
  let pendingBuyTileId = null;
  let botTimer = null;

  const CITY_EVENTS = [
    { id: 'dandangan', name: '🏮 Festival Dandangan!', desc: 'Sewa zona Pasar, Kuliner & Ikon Kudus naik 1,5×!' },
    { id: 'cfd',       name: '🚲 Car Free Day Simpang 7', desc: 'Pajak Kota GRATIS & gaji START +Rp 50rb!' },
    { id: 'muria',     name: '🌧️ Hujan Lereng Muria', desc: 'Sewa wisata Muria diskon 40%, Transport & Utilitas 1,5×!' },
    { id: 'cerah',     name: '☀️ Hari Cerah Kota Kudus', desc: 'Semua tarif sewa & pajak kembali normal.' }
  ];
  const ARENA_KEYS = Object.keys(ARENAS);

  const P = (santaiMs, cepatMs) => (gamePace === 'cepat' ? cepatMs : santaiMs);

  function getCityEvents() {
    return (window.MonoCities && window.MonoCities.getActive().events) || CITY_EVENTS;
  }

  function applyCitySelection(cityId, syncHost = true) {
    const city = window.MonoCities ? window.MonoCities.setActive(cityId) : null;
    setupCity = city ? city.id : 'kudus';

    const titleEl = document.getElementById('mono-app-title');
    const subEl = document.getElementById('mono-app-sub');
    const iconEl = document.getElementById('mono-app-icon');
    const headerEl = document.getElementById('mono-setup-header');
    if (city && titleEl) titleEl.textContent = `Monopoli 3D ${city.name}`;
    if (city && subEl) subEl.textContent = `${city.badge} • Mabar Online`;
    if (city && iconEl) iconEl.textContent = city.icon;
    if (city && headerEl) {
      headerEl.className = `flex items-center justify-between gap-2 bg-gradient-to-r ${city.grad} text-white p-3.5 shadow shrink-0 border-b border-amber-300/30`;
    }

    World.applyArena(setupArena);
    if (syncHost) Mabar.syncHostSettings(setupArena, setupStartCash, setupBoardShape, setupCity);
  }

  function logActivity(msg) {
    if (!msg) return;
    activityHistory.unshift(msg);
    if (activityHistory.length > 25) activityHistory.pop();
    const el = document.getElementById('mono-log-pill');
    if (!el) return;
    el.textContent = `📜 ${msg}`;
    el.classList.remove('hidden');
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.add('hidden'), 4200);
  }

  function showLogHistoryModal() {
    PLAY_SFX('playClick');
    const m = document.getElementById('mono-action-modal'), card = document.getElementById('mono-action-card');
    if (!m || !card) return;
    const rows = activityHistory.length
      ? activityHistory.map((it, i) => `<div class="px-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800">${i === 0 ? '🆕 ' : ''}${it}</div>`).join('')
      : '<div class="text-xs font-bold text-slate-500 text-center py-6">Belum ada catatan aktivitas.</div>';
    card.innerHTML = `
      <div class="font-display font-bold text-lg text-slate-900 mb-2">📜 Riwayat Aktivitas</div>
      <div class="max-h-64 overflow-y-auto custom-scroll space-y-1.5 pr-1">${rows}</div>
      <button id="log-close" class="btn-juicy w-full mt-3 py-2 rounded-xl bg-indigo-600 text-white font-display font-bold text-sm border-2 border-white">Tutup ✓</button>
    `;
    m.classList.remove('hidden');
    card.querySelector('#log-close').onclick = () => { PLAY_SFX('playClick'); m.classList.add('hidden'); };
  }

  function showActionBanner(title, sub, gradClass = 'from-indigo-600 via-sky-500 to-cyan-500') {
    const box = document.getElementById('mono-action-banner');
    if (!box) return;
    box.className = `rounded-full border-2 border-white shadow-xl text-center bg-gradient-to-r ${gradClass}`;
    document.getElementById('mono-banner-title').textContent = title;
    document.getElementById('mono-banner-sub').textContent = sub || '';
    box.classList.remove('hidden');
    clearTimeout(box._t);
    box._t = setTimeout(() => box.classList.add('hidden'), P(2800, 1800));
  }

  function spawnFloatingMoneyPopup(delta, label = '') {
    const host = document.getElementById('mono-money-fx');
    if (!host || !delta) return;
    const el = document.createElement('div');
    const pos = delta > 0;
    el.className = `money-float font-display font-bold text-base sm:text-xl px-4 py-1.5 rounded-full border-2 border-white shadow-xl ${
      pos ? 'bg-gradient-to-r from-emerald-500 to-green-500 text-white' : 'bg-gradient-to-r from-rose-500 to-red-600 text-white'
    }`;
    el.textContent = `${pos ? '+' : ''}${formatRpShort(delta)}${label ? ' • ' + label : ''}`;
    host.appendChild(el);
    setTimeout(() => el.remove(), 1450);
  }

  function initDefaultChars() {
    const chars = Chars.getAll();
    const wanted = ['jl_superman', 'ironman', 'naruto', 'pikachu'];
    setupConfigs.forEach((cfg, i) => {
      let idx = chars.findIndex(c => c.id === wanted[i]);
      if (idx < 0) idx = i % chars.length;
      cfg.charIndex = idx;
      cfg.name = chars[idx].defaultName || `Pemain ${i + 1}`;
    });
    myOnlineProfile.charIndex = setupConfigs[0].charIndex;
    myOnlineProfile.name = setupConfigs[0].name;
  }

  // -----------------------------------------------------------------------
  // SETUP UI BERTAB + MODE INTIP ARENA 3D
  // -----------------------------------------------------------------------
  function switchSetupTab(tabName) {
    PLAY_SFX('playClick');
    ['arena', 'pemain', 'foto', 'mabar'].forEach(t => {
      document.getElementById('mtab-' + t)?.classList.toggle('hidden', t !== tabName);
      const btn = document.querySelector(`.mono-tab-btn[data-tab="${t}"]`);
      if (btn) {
        btn.className = `mono-tab-btn py-2 rounded-xl font-display font-bold text-[11px] sm:text-sm border transition ${
          t === tabName ? 'bg-white text-indigo-950 border-white shadow' : 'bg-transparent text-slate-600 border-transparent'
        }`;
      }
    });
    if (tabName === 'foto') renderFotoSetupUI();
    const footerStart = document.getElementById('btn-mono-start');
    if (footerStart) footerStart.classList.toggle('hidden', tabName === 'mabar' && Mabar.isActive());
  }

  // -----------------------------------------------------------------------
  // UPLOAD FOTO PETAK PER KOTA (AUTO-CROP & KOMPRES RINGAN 320x200 JPEG)
  // -----------------------------------------------------------------------
  function getFotoStoreKey() {
    return setupCity === 'kudus' ? 'mono_custom_tile_imgs' : ('mono_custom_tile_imgs_' + setupCity);
  }
  let uploadTargetTileId = null;

  function loadCustomTileImgs() {
    try { return JSON.parse(localStorage.getItem(getFotoStoreKey()) || '{}') || {}; }
    catch (e) { return {}; }
  }

  function saveCustomTileImgs(mapObj) {
    try {
      localStorage.setItem(getFotoStoreKey(), JSON.stringify(mapObj));
      return true;
    } catch (e) {
      window.showToast?.('⚠️ Memori browser penuh! Hapus beberapa foto dulu.');
      return false;
    }
  }

  function compressTilePhoto(file, outW = 320, outH = 200, quality = 0.72) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Gagal membaca file gambar'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Format gambar tidak didukung'));
        img.onload = () => {
          const canvas = document.createElement('canvas');
          canvas.width = outW;
          canvas.height = outH;
          const ctx = canvas.getContext('2d');

          const srcRatio = img.width / img.height;
          const dstRatio = outW / outH;
          let sx = 0, sy = 0, sw = img.width, sh = img.height;
          if (srcRatio > dstRatio) {
            sw = img.height * dstRatio;
            sx = (img.width - sw) * 0.5;
          } else {
            sh = img.width / dstRatio;
            sy = (img.height - sh) * 0.5;
          }
          ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);
          resolve(canvas.toDataURL('image/jpeg', quality));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function renderFotoSetupUI() {
    const listEl = document.getElementById('mono-foto-list');
    const cntEl = document.getElementById('mono-foto-count');
    if (!listEl) return;

    const saved = loadCustomTileImgs();
    const editableTiles = TILES.filter(t => t.type === 'city' || t.type === 'transport' || t.type === 'utility');
    const filledCount = editableTiles.filter(t => !!saved[t.id]).length;
    const cityName = (window.MonoCities && window.MonoCities.getActive().shortName) || 'Kudus';
    if (cntEl) cntEl.textContent = `${cityName}: ${filledCount} / ${editableTiles.length} foto custom (320×200)`;

    listEl.innerHTML = '';
    editableTiles.forEach(tile => {
      const grp = tile.group ? GROUPS[tile.group] : null;
      const customSrc = saved[tile.id] || '';
      const row = document.createElement('div');
      row.className = 'flex items-center gap-2 p-2 rounded-2xl bg-slate-50 border-2 border-slate-200';
      row.innerHTML = `
        <div class="w-16 h-10 rounded-xl overflow-hidden shrink-0 border-2 border-white shadow-sm flex items-center justify-center text-lg font-bold text-white" style="background:${grp ? grp.color : '#334155'}">
          ${customSrc ? `<img src="${customSrc}" class="w-full h-full object-cover" />` : (tile.icon || '📍')}
        </div>
        <div class="flex-1 min-w-0">
          <div class="font-display font-bold text-xs text-slate-900 truncate">${tile.name}</div>
          <div class="text-[10px] font-bold ${customSrc ? 'text-emerald-700' : 'text-slate-400'} truncate">${customSrc ? '✅ Foto HP terpasang' : 'Ilustrasi bawaan'}</div>
        </div>
        <div class="flex items-center gap-1 shrink-0">
          <button type="button" data-up="${tile.id}" class="btn-juicy bg-sky-500 text-white text-[10px] font-black px-2 py-1.5 rounded-xl border border-white">📤</button>
          ${customSrc ? `<button type="button" data-del="${tile.id}" class="btn-juicy bg-rose-500 text-white text-[10px] font-black px-2 py-1.5 rounded-xl border border-white">✕</button>` : ''}
        </div>
      `;

      row.querySelector(`[data-up="${tile.id}"]`).onclick = () => {
        PLAY_SFX('playClick');
        uploadTargetTileId = tile.id;
        const inp = document.getElementById('mono-foto-input');
        if (inp) { inp.value = ''; inp.click(); }
      };

      const delBtn = row.querySelector(`[data-del="${tile.id}"]`);
      if (delBtn) {
        delBtn.onclick = () => {
          PLAY_SFX('playClick');
          const cur = loadCustomTileImgs();
          delete cur[tile.id];
          saveCustomTileImgs(cur);
          World.applyArena(setupArena);
          renderFotoSetupUI();
          window.showToast?.(`🗑️ Foto ${tile.short} dikembalikan ke bawaan.`);
        };
      }
      listEl.appendChild(row);
    });
  }

  function updatePeekBarUI() {
    const ar = ARENAS[setupArena] || ARENAS.nusantara;
    const ct = window.MonoCities ? window.MonoCities.getActive() : { icon: '🕌', name: 'Kota Kudus' };
    const nEl = document.getElementById('mpeek-name');
    const dEl = document.getElementById('mpeek-desc');
    if (nEl) nEl.textContent = `${ct.icon} ${ct.name} • ${ar.name}`;
    if (dEl) dEl.textContent = 'Geser untuk putar 3D • Cubit untuk zoom • Ketuk kota untuk lihat landmark!';
  }

  function enterPeekArena() {
    PLAY_SFX('playClick');
    document.getElementById('mono-setup-modal').classList.add('hidden');
    document.getElementById('mono-peek-bar').classList.remove('hidden');
    World.setPeekMode(true);
    updatePeekBarUI();
  }

  function exitPeekArena() {
    PLAY_SFX('playClick');
    World.setPeekMode(false);
    document.getElementById('mono-peek-bar').classList.add('hidden');
    document.getElementById('mono-setup-modal').classList.remove('hidden');
    renderMonoSetupUI();
  }

  function renderMabarProfileCard() {
    const chars = Chars.getAll();
    const ch = chars[myOnlineProfile.charIndex] || chars[0];
    const av = document.getElementById('mm-my-avatar');
    const nm = document.getElementById('mm-my-name');
    const lb = document.getElementById('mm-my-char-label');
    if (av) { av.textContent = ch.emoji; av.className = `btn-juicy ${ch.bg || 'bg-sky-500'} w-12 h-12 rounded-2xl flex items-center justify-center text-3xl border-2 border-white shrink-0 shadow`; }
    if (nm && nm !== document.activeElement) nm.value = myOnlineProfile.name;
    if (lb) lb.textContent = `${ch.label}${myOnlineProfile.evolved ? ' ⚡Evo' : ''}`;
  }

  function applyQuickPreset(catKey) {
    PLAY_SFX('playClick');
    const chars = Chars.getAll(), indices = Chars.getFilteredIndices(catKey);
    for (let i = 0; i < setupConfigs.length; i++) {
      const ci = indices[i % indices.length];
      setupConfigs[i].charIndex = ci;
      setupConfigs[i].name = chars[ci].defaultName || `Pemain ${i + 1}`;
    }
    renderMonoSetupUI();
    const cat = Chars.CAT_DEFS.find(d => d.key === catKey);
    if (cat && window.showToast) window.showToast(`🎭 Tim ${cat.label} dipasang!`);
  }

  function renderMonoSetupUI() {
    const chars = Chars.getAll();
    const ar = ARENAS[setupArena] || ARENAS.nusantara;
    const activeCity = window.MonoCities ? window.MonoCities.getActive() : { icon: '🕌', name: 'Kota Kudus', badge: '40 Landmark Kota Kudus • Gunung Muria & Kali Gelis 3D' };

    document.getElementById('mono-hero-icon').textContent = activeCity.icon || ar.icon;
    document.getElementById('mono-hero-title').textContent = `${activeCity.name} • ${ar.name}`;
    document.getElementById('mono-hero-desc').textContent = activeCity.badge;
    document.getElementById('mono-arena-hero').className = `relative overflow-hidden rounded-2xl border-2 border-white shadow-lg p-3 text-white bg-gradient-to-r ${ar.cardBg}`;

    const totBadge = document.getElementById('mono-char-total-badge');
    if (totBadge) totBadge.textContent = `${chars.length} Karakter 3D`;

    const cityBox = document.getElementById('mono-city-btns');
    if (cityBox && window.MonoCities) {
      cityBox.innerHTML = '';
      window.MonoCities.getAll().forEach(c => {
        const b = document.createElement('button'); b.type = 'button';
        b.className = `btn-juicy py-2 rounded-xl font-display font-bold text-xs border-2 ${
          setupCity === c.id ? `bg-gradient-to-r ${c.grad} text-white border-white ring-2 ring-amber-300` : 'bg-white text-slate-700 border-slate-200'
        }`;
        b.textContent = `${c.icon} ${c.shortName}`;
        b.onclick = () => {
          PLAY_SFX('playClick');
          applyCitySelection(c.id, true);
          renderMonoSetupUI();
          window.showToast?.(`${c.icon} Peta ${c.name} dipasang!`);
        };
        cityBox.appendChild(b);
      });
    }

    const shapeBox = document.getElementById('mono-shape-btns');
    if (shapeBox) {
      shapeBox.innerHTML = '';
      [
        { k: 'klasik',   lbl: '🟩 Klasik' },
        { k: 'bundaran', lbl: '⭕ Bundaran' },
        { k: 'muria',    lbl: '⛰️ Lereng 3D' }
      ].forEach(s => {
        const b = document.createElement('button'); b.type = 'button';
        b.className = `btn-juicy py-2 rounded-xl font-display font-bold text-xs border-2 ${
          setupBoardShape === s.k ? 'bg-gradient-to-r from-indigo-600 to-sky-500 text-white border-white ring-2 ring-amber-300' : 'bg-white text-slate-700 border-slate-200'
        }`;
        b.textContent = s.lbl;
        b.onclick = () => {
          PLAY_SFX('playClick'); setupBoardShape = s.k;
          World.setBoardShape(s.k); World.applyArena(setupArena);
          Mabar.syncHostSettings(setupArena, setupStartCash, setupBoardShape, setupCity);
          renderMonoSetupUI();
        };
        shapeBox.appendChild(b);
      });
    }

    const arenaBox = document.getElementById('mono-arena-btns'); arenaBox.innerHTML = '';
    Object.values(ARENAS).forEach(a => {
      const b = document.createElement('button'); b.type = 'button';
      b.className = `btn-juicy p-2 rounded-xl font-bold text-xs text-white border-2 bg-gradient-to-r ${a.cardBg} ${setupArena === a.id ? 'border-amber-300 ring-2 ring-amber-400 scale-[1.02]' : 'border-white/60 opacity-85'}`;
      b.textContent = `${a.icon} ${a.name}`;
      b.onclick = () => {
        PLAY_SFX('playClick'); setupArena = a.id; World.applyArena(a.id);
        Mabar.syncHostSettings(setupArena, setupStartCash, setupBoardShape, setupCity);
        renderMonoSetupUI();
      };
      arenaBox.appendChild(b);
    });

    const cashBox = document.getElementById('mono-cash-btns'); cashBox.innerHTML = '';
    [1500000, 2000000, 3000000].forEach(val => {
      const b = document.createElement('button'); b.type = 'button';
      b.className = `btn-juicy py-1.5 rounded-xl font-bold text-xs border-2 ${setupStartCash === val ? 'bg-emerald-500 text-white border-white ring-2 ring-emerald-200' : 'bg-white text-slate-700 border-slate-200'}`;
      b.textContent = formatRpShort(val);
      b.onclick = () => {
        PLAY_SFX('playClick'); setupStartCash = val;
        Mabar.syncHostSettings(setupArena, setupStartCash, setupBoardShape, setupCity);
        renderMonoSetupUI();
      };
      cashBox.appendChild(b);
    });

    const paceBox = document.getElementById('mono-pace-btns'); paceBox.innerHTML = '';
    [{ k: 'santai', lbl: '🐢 Santai (Nyaman)' }, { k: 'cepat', lbl: '🐇 Cepat' }].forEach(opt => {
      const b = document.createElement('button'); b.type = 'button';
      b.className = `btn-juicy py-1.5 rounded-xl font-bold text-xs border-2 ${gamePace === opt.k ? 'bg-indigo-600 text-white border-white ring-2 ring-indigo-200' : 'bg-white text-slate-700 border-slate-200'}`;
      b.textContent = opt.lbl;
      b.onclick = () => { PLAY_SFX('playClick'); gamePace = opt.k; renderMonoSetupUI(); };
      paceBox.appendChild(b);
    });

    const cntBox = document.getElementById('mono-count-btns'); cntBox.innerHTML = '';
    [2, 3, 4].forEach(n => {
      const b = document.createElement('button'); b.type = 'button';
      b.className = `btn-juicy py-2 rounded-xl font-display font-bold text-xs sm:text-sm border-2 ${setupCount === n ? 'bg-sky-500 text-white border-white ring-2 ring-sky-300' : 'bg-white text-slate-700 border-slate-200'}`;
      b.textContent = `${n} Pemain`;
      b.onclick = () => { PLAY_SFX('playClick'); setupCount = n; renderMonoSetupUI(); };
      cntBox.appendChild(b);
    });

    const preBox = document.getElementById('mono-quick-presets'); preBox.innerHTML = '';
    Chars.CAT_DEFS.filter(d => d.key !== 'all').forEach(d => {
      if (!chars.some(c => Chars.getCategoryKey(c) === d.key)) return;
      const b = document.createElement('button'); b.type = 'button';
      b.className = `btn-juicy bg-gradient-to-r ${d.grad} text-white text-[10px] font-black px-2 py-1 rounded-full border border-white shadow-sm`;
      b.textContent = d.label; b.onclick = () => applyQuickPreset(d.key);
      preBox.appendChild(b);
    });

    const pBox = document.getElementById('mono-players-setup'); pBox.innerHTML = '';
    for (let i = 0; i < setupCount; i++) {
      const cfg = setupConfigs[i];
      if (cfg.charIndex >= chars.length) cfg.charIndex = i % chars.length;
      const ch = chars[cfg.charIndex] || chars[0];
      const row = document.createElement('div');
      row.className = 'flex items-center gap-2 p-2 rounded-2xl bg-slate-50 border-2 border-slate-200';
      row.innerHTML = `
        <button type="button" data-pick="${i}" class="btn-juicy ${ch.bg || 'bg-sky-500'} w-11 h-11 rounded-xl flex items-center justify-center text-2xl border-2 border-white shrink-0 shadow">${ch.emoji}</button>
        <div class="flex-1 min-w-0">
          <input type="text" maxlength="14" value="${cfg.name}" data-name="${i}" class="w-full font-extrabold text-sm text-slate-900 bg-white border border-slate-300 rounded-lg px-2 py-0.5 outline-none" />
          <div class="text-[10px] font-bold text-slate-500 truncate mt-0.5">${ch.label}${cfg.evolved ? ' ⚡Evo' : ''}</div>
        </div>
        <button type="button" data-pickbtn="${i}" class="btn-juicy px-2 py-1.5 rounded-xl font-black text-[10px] bg-sky-100 text-sky-900 border border-sky-300 shrink-0">🎭 Ganti</button>
        <button type="button" data-bot="${i}" class="btn-juicy px-2 py-1.5 rounded-xl font-black text-[10px] border-2 shrink-0 ${cfg.isBot ? 'bg-indigo-600 text-white border-indigo-300' : 'bg-emerald-100 text-emerald-900 border-emerald-300'}">${cfg.isBot ? '🤖 Bot' : '👤 Orang'}</button>
      `;
      const openPick = () => Chars.openPicker(i, cfg.charIndex, cfg.evolved, (newIdx, newEvo) => {
        cfg.charIndex = newIdx; cfg.evolved = newEvo;
        const picked = Chars.getAll()[newIdx];
        if (picked && picked.defaultName) cfg.name = picked.defaultName;
        renderMonoSetupUI();
      });
      row.querySelector(`[data-pick="${i}"]`).onclick = openPick;
      row.querySelector(`[data-pickbtn="${i}"]`).onclick = openPick;
      row.querySelector(`[data-name="${i}"]`).oninput = (e) => { cfg.name = e.target.value; };
      row.querySelector(`[data-bot="${i}"]`).onclick = () => { PLAY_SFX('playClick'); cfg.isBot = !cfg.isBot; renderMonoSetupUI(); };
      pBox.appendChild(row);
    }

    renderMabarProfileCard();
  }

  // -----------------------------------------------------------------------
  // HELPER ATURAN (BANGUN HANYA SAAT BERHENTI DI TANAH SENDIRI!)
  // -----------------------------------------------------------------------
  function getOwnerInfo(ownerId) {
    const p = ownerId !== null && ownerId !== undefined ? window.players[ownerId] : null;
    if (!p) return null;
    return { colorHex: p.colorHex, color: p.color, emoji: p.char.emoji, name: p.name };
  }
  function countOwnedByType(playerId, type) {
    return TILES.filter(t => t.type === type && tileOwnership[t.id].ownerId === playerId && !tileOwnership[t.id].mortgaged).length;
  }
  const MAX_BANK_HOUSES = 32;
  const MAX_BANK_HOTELS = 12;

  function ownsFullGroup(playerId, groupKey) {
    const g = GROUPS[groupKey];
    return !!(g && g.tiles.every(tid => tileOwnership[tid].ownerId === playerId && !tileOwnership[tid].mortgaged));
  }

  function getBankStock() {
    let usedHouses = 0, usedHotels = 0;
    tileOwnership.forEach(st => {
      if (!st || st.ownerId === null) return;
      if (st.houses >= 5) usedHotels++;
      else usedHouses += st.houses;
    });
    return {
      housesLeft: Math.max(0, MAX_BANK_HOUSES - usedHouses),
      hotelsLeft: Math.max(0, MAX_BANK_HOTELS - usedHotels)
    };
  }

  // Hanya boleh bangun Villa Hijau / Hotel Merah saat berhenti di kotak tanah milik sendiri!
  function canBuildOnTile(player, tileId) {
    const tile = TILES[tileId], st = tileOwnership[tileId];
    if (!tile || tile.type !== 'city' || !st || st.ownerId !== player.id) return { ok: false, reason: '' };
    const grp = GROUPS[tile.group];
    if (st.mortgaged) return { ok: false, reason: '🔒 Tebus tanah dari gadai dulu sebelum bangun' };
    if (st.houses >= 5) return { ok: false, reason: '🏨 Sudah maksimal (Grand Hotel Bintang 5)' };
    if (player.tile !== tileId) {
      return { ok: false, reason: '📍 Berhenti di kotak/tanah ini dulu untuk bangun!' };
    }

    const isHotel = st.houses === 4;
    const bank = getBankStock();
    if (isHotel && bank.hotelsLeft <= 0) return { ok: false, reason: '🏦 Stok Hotel Bank habis (maks 12)' };
    if (!isHotel && bank.housesLeft <= 0) return { ok: false, reason: '🏦 Stok Rumah Bank habis (maks 32)' };
    if (player.money < grp.houseCost) return { ok: false, reason: `💰 Uang kurang (butuh ${formatRpShort(grp.houseCost)})` };

    return {
      ok: true,
      isHotel,
      cost: grp.houseCost,
      label: isHotel ? '🏨 Upgrade Hotel Merah' : `🏠 Villa Hijau ke-${st.houses + 1}`
    };
  }

  function canSellOnTile(player, tileId) {
    const tile = TILES[tileId], st = tileOwnership[tileId];
    if (!tile || tile.type !== 'city' || !st || st.ownerId !== player.id || st.houses <= 0) return { ok: false, reason: '' };
    const grp = GROUPS[tile.group];
    return { ok: true, refund: Math.round(grp.houseCost * 0.5) };
  }

  function canMortgageTile(player, tileId) {
    const tile = TILES[tileId], st = tileOwnership[tileId];
    if (!tile || !st || st.ownerId !== player.id || st.mortgaged) return { ok: false, reason: '' };
    if (st.houses > 0) {
      return { ok: false, reason: '⚠️ Jual semua Villa/Hotel di kota ini dulu sebelum gadai!' };
    }
    return { ok: true, value: Math.round(tile.price * 0.5) };
  }

  function calculateRent(tileIdx, diceSum) {
    const tile = TILES[tileIdx], st = tileOwnership[tileIdx];
    if (!st || st.ownerId === null || st.mortgaged) return 0;
    let base = 0;
    if (tile.type === 'city') base = st.houses > 0 ? tile.rent[Math.min(5, st.houses)] : tile.rent[0] * (ownsFullGroup(st.ownerId, tile.group) ? 2 : 1);
    else if (tile.type === 'transport') base = [0, 25000, 50000, 100000, 200000][Math.min(4, countOwnedByType(st.ownerId, 'transport'))];
    else if (tile.type === 'utility') base = diceSum * (countOwnedByType(st.ownerId, 'utility') >= 2 ? 10000 : 4000);

    if (activeCityEvent) {
      if (activeCityEvent.id === 'dandangan' && (tile.group === 'oranye' || tile.group === 'birutua')) base = Math.round(base * 1.5);
      else if (activeCityEvent.id === 'muria' && (tile.group === 'kuning' || tile.group === 'hijau')) base = Math.round(base * 0.6);
      else if (activeCityEvent.id === 'muria' && (tile.type === 'transport' || tile.type === 'utility')) base = Math.round(base * 1.5);
    }
    return base;
  }

  function countPlayerBuildings(playerId) {
    let houses = 0, hotels = 0;
    tileOwnership.forEach(st => { if (st.ownerId === playerId) { if (st.houses >= 5) hotels++; else houses += st.houses; } });
    return { houses, hotels };
  }

  function getTotalLiquidationValue(playerId) {
    const p = window.players[playerId];
    let val = (p && p.jailFreeCards ? p.jailFreeCards * JAIL_CARD_SELL_PRICE : 0);
    TILES.forEach(t => {
      const st = tileOwnership[t.id];
      if (st.ownerId !== playerId) return;
      if (st.houses > 0 && t.group) val += st.houses * Math.round(GROUPS[t.group].houseCost * 0.5);
      if (!st.mortgaged && t.price) val += Math.round(t.price * 0.5);
    });
    return val;
  }

  function showTileInspectModal(tileIdx) {
    const tile = TILES[tileIdx];
    if (!tile) return;
    PLAY_SFX('playClick');
    const st = tileOwnership[tileIdx] || { ownerId: null, houses: 0, mortgaged: false };
    const owner = st.ownerId !== null ? window.players[st.ownerId] : null;
    const grp = tile.group ? GROUPS[tile.group] : null;
    const m = document.getElementById('mono-action-modal'), card = document.getElementById('mono-action-card');
    card.innerHTML = `
      <div class="rounded-2xl p-3 text-white text-center shadow" style="background:${grp ? grp.color : '#334155'}">
        <div class="text-[10px] font-black uppercase tracking-wider opacity-90">🗿 Landmark: ${tile.landmark || tile.name}</div>
        <div class="font-display font-bold text-xl mt-0.5">${tile.icon ? tile.icon + ' ' : ''}${tile.name}</div>
        ${tile.price ? `<div class="text-xs font-black mt-0.5 bg-black/25 inline-block px-3 py-0.5 rounded-full">Harga: ${formatRp(tile.price)}</div>` : ''}
      </div>
      <div class="mt-2.5 text-xs font-extrabold text-slate-700 bg-slate-50 p-2.5 rounded-xl border space-y-1">
        <div>Status: ${owner ? `<span style="color:${owner.color}">🚩 Milik ${owner.char.emoji} ${owner.name}</span> ${st.mortgaged ? '(🔒 Digadai)' : (st.houses >= 5 ? '(🏨 Hotel Merah)' : (st.houses > 0 ? '(' + '🏠'.repeat(st.houses) + ')' : ''))}` : '🟢 Kosong — Bisa dibeli!'}</div>
        ${tile.type === 'city' ? `<div>Sewa Saat Ini: <span class="text-sky-700">${formatRp(owner ? calculateRent(tileIdx, 7) : tile.rent[0])}</span> • Hotel: <span class="text-rose-600">${formatRpShort(tile.rent[5])}</span></div>` : ''}
        ${tile.type === 'tax' ? `<div>Pajak Wajib: <span class="text-rose-600">${formatRp(tile.amount)}</span></div>` : ''}
      </div>
      <button id="insp-close" class="btn-juicy w-full mt-3 py-2 rounded-xl bg-slate-800 text-white font-display font-bold text-sm">Tutup ✓</button>
    `;
    m.classList.remove('hidden');
    card.querySelector('#insp-close').onclick = () => { PLAY_SFX('playClick'); m.classList.add('hidden'); };
  }

  function adjustMoney(player, delta, reason = '') {
    player.money += delta;
    if (delta > 0 && player.mesh) World.spawnBurst(player.mesh.position, 0x22c55e, 14);
    if (delta < 0 && player.mesh) World.spawnBurst(player.mesh.position, 0xef4444, 10);
    spawnFloatingMoneyPopup(delta, player.name);
    if (reason) logActivity(`${player.name}: ${delta >= 0 ? '+' : ''}${formatRpShort(delta)} (${reason})`);

    if (Lux()) {
      if (player.money < 0) Lux().setPlayerMood(player, 'sad', 0);
      else if (delta > 0 && reason) Lux().setPlayerMood(player, 'happy_cash', 1900);
    }
    updateMonoHUD();
  }

  // -----------------------------------------------------------------------
  // HELPER PINDAH GILIRAN AMAN (MELEWATI SEMUA PEMAIN YANG SUDAH BANGKRUT!)
  // -----------------------------------------------------------------------
  function advanceToNextAlivePlayer() {
    hasRolledThisTurn = false;
    extraTurnPending = false;
    doublesStreak = 0;
    pendingBuyTileId = null;

    const prevIdx = window.currentPlayerIdx;
    const total = window.players.length;
    if (!total) return false;

    let guard = 0;
    do {
      window.currentPlayerIdx = (window.currentPlayerIdx + 1) % total;
      guard++;
    } while (window.players[window.currentPlayerIdx]?.bankrupt && guard <= total + 2);

    const nextP = window.players[window.currentPlayerIdx];
    if (!nextP || nextP.bankrupt) return false;

    if (window.currentPlayerIdx <= prevIdx) {
      globalRound++;
      if (globalRound >= 3 && globalRound % 3 === 0) {
        if (!eventDeck.length) eventDeck = [...getCityEvents()];
        activeCityEvent = eventDeck.shift();
        showActionBanner(activeCityEvent.name, activeCityEvent.desc, 'from-indigo-600 via-purple-600 to-fuchsia-600');
        logActivity(`${activeCityEvent.name} — ${activeCityEvent.desc}`);
      }
    }

    if (nextP.mesh) World.focusOnPos(nextP.mesh.position, false);
    return true;
  }

  // -----------------------------------------------------------------------
  // SNAPSHOT STATE ONLINE (UNTUK REJOIN MULUS SAAT SALAH PENCET / RELOAD)
  // -----------------------------------------------------------------------
  function buildOnlineSnapshot(lastActionId = '') {
    return {
      lastActionId: lastActionId || '',
      parkingPot,
      globalRound,
      activeCityEventId: activeCityEvent ? activeCityEvent.id : null,
      currentPlayerIdx: window.currentPlayerIdx,
      hasRolledThisTurn,
      extraTurnPending,
      doublesStreak,
      lastDiceSum,
      pendingBuyTileId,
      isGameOver: !!window.isGameOver,
      tileOwnership: tileOwnership.map(s => ({
        ownerId: s.ownerId,
        houses: s.houses || 0,
        mortgaged: !!s.mortgaged
      })),
      players: window.players.map(p => ({
        id: p.id,
        uid: p.uid,
        tile: p.tile,
        laps: p.laps || 0,
        money: p.money,
        inJail: !!p.inJail,
        jailTurns: p.jailTurns || 0,
        jailFreeCards: p.jailFreeCards || 0,
        bankrupt: !!p.bankrupt,
        evoLevel: p.evoLevel || 0
      }))
    };
  }

  function saveOnlineSnapshot(lastActionId = '', initiatorUid = '') {
    if (!Mabar.isActive() || typeof Mabar.saveGameState !== 'function') return;
    if (Mabar.isHost() || (initiatorUid && initiatorUid === Mabar.getMyUid())) {
      Mabar.saveGameState(buildOnlineSnapshot(lastActionId));
    }
  }

  // -----------------------------------------------------------------------
  // START GAME (OFFLINE VS BOT, MABAR ONLINE, MULTI-KOTA & REJOIN MID-GAME!)
  // -----------------------------------------------------------------------
  function startGame(onlineSession = null) {
    PLAY_SFX('playClick'); clearTimeout(botTimer);
    Lux()?.clearAllMoods?.();
    World.setPeekMode(false);
    document.body.classList.remove('in-setup');
    document.getElementById('mono-setup-modal').classList.add('hidden');
    document.getElementById('mono-peek-bar').classList.add('hidden');
    document.getElementById('mono-win-modal').classList.add('hidden');
    document.getElementById('mono-hud').classList.remove('hidden');

    (window.players || []).forEach(p => { if (p.mesh && window.scene) window.scene.remove(p.mesh); });
    window.players = [];
    activityHistory = [];

    const cityToUse = onlineSession ? (onlineSession.cityId || 'kudus') : setupCity;
    if (window.MonoCities) window.MonoCities.setActive(cityToUse);
    setupCity = cityToUse;

    const arenaToUse = onlineSession ? onlineSession.arena : setupArena;
    const shapeToUse = onlineSession ? (onlineSession.boardShape || 'klasik') : setupBoardShape;
    const cashToUse = onlineSession ? onlineSession.startCash : setupStartCash;
    const seedToUse = onlineSession ? onlineSession.seed : (Date.now() % 999999);
    World.setBoardShape(shapeToUse);
    World.applyArena(arenaToUse);

    tileOwnership = TILES.map(() => ({ ownerId: null, houses: 0, mortgaged: false }));
    parkingPot = 100000;
    danaDeck = shuffleSeeded(DANA_CARDS, seedToUse + 11);
    kesDeck = shuffleSeeded(KES_CARDS, seedToUse + 37);
    eventDeck = shuffleSeeded(getCityEvents(), seedToUse + 99);
    globalRound = 1; activeCityEvent = null;
    document.getElementById('hud-event-pill')?.classList.add('hidden');
    window.isAnimating = false; window.isGameOver = false;
    hasRolledThisTurn = false; extraTurnPending = false; doublesStreak = 0; pendingBuyTileId = null;
    window.currentPlayerIdx = 0;

    const chars = Chars.getAll();
    const envMap = World.getBoardEnvMap();
    const sourceList = onlineSession
      ? onlineSession.players
      : setupConfigs.slice(0, setupCount).map((c, i) => ({ ...c, uid: 'local_' + i }));

    sourceList.forEach((cfg, i) => {
      const ch = chars[cfg.charIndex] || chars[0];
      const mesh = Chars.buildNormalizedMesh(ch, !!cfg.evolved, 1.40, PLAYER_COLOR_HEX[i % 4], envMap);
      mesh.position.copy(World.getPlayerTilePos(0, i));
      window.scene.add(mesh);
      window.players.push({
        id: i, uid: cfg.uid || ('local_' + i),
        name: (cfg.name || '').trim() || `Pemain ${i + 1}`, char: ch,
        color: PLAYER_COLORS[i % 4], colorHex: PLAYER_COLOR_HEX[i % 4], isBot: !!cfg.isBot,
        tile: 0, laps: 0, money: cashToUse, inJail: false, jailTurns: 0, jailFreeCards: 0,
        bankrupt: false, mesh, _moving: false, evoLevel: cfg.evolved ? 1 : 0
      });
    });

    if (onlineSession && onlineSession.savedState) {
      const st = onlineSession.savedState;
      parkingPot = Number.isFinite(st.parkingPot) ? st.parkingPot : 100000;
      globalRound = st.globalRound || 1;
      activeCityEvent = st.activeCityEventId ? (getCityEvents().find(e => e.id === st.activeCityEventId) || null) : null;
      window.currentPlayerIdx = Number.isInteger(st.currentPlayerIdx) ? st.currentPlayerIdx : 0;
      hasRolledThisTurn = !!st.hasRolledThisTurn;
      extraTurnPending = !!st.extraTurnPending;
      doublesStreak = st.doublesStreak || 0;
      lastDiceSum = st.lastDiceSum || 7;
      pendingBuyTileId = Number.isInteger(st.pendingBuyTileId) ? st.pendingBuyTileId : null;
      window.isGameOver = !!st.isGameOver;

      if (Array.isArray(st.players)) {
        st.players.forEach((sp, idx) => {
          const p = window.players[idx];
          if (!p || !sp) return;
          p.tile = sp.tile || 0;
          p.laps = sp.laps || 0;
          p.money = Number.isFinite(sp.money) ? sp.money : cashToUse;
          p.inJail = !!sp.inJail;
          p.jailTurns = sp.jailTurns || 0;
          p.jailFreeCards = sp.jailFreeCards || 0;
          p.bankrupt = !!sp.bankrupt;
          if (p.bankrupt && p.mesh && window.scene) {
            window.scene.remove(p.mesh);
          } else if (p.mesh) {
            p.mesh.position.copy(World.getPlayerTilePos(p.tile, p.id));
            if (p.money < 0) Lux()?.setPlayerMood?.(p, 'sad', 0);
          }
        });
      }

      if (Array.isArray(st.tileOwnership)) {
        st.tileOwnership.forEach((own, tid) => {
          if (!tileOwnership[tid] || !own) return;
          tileOwnership[tid] = {
            ownerId: Number.isInteger(own.ownerId) ? own.ownerId : null,
            houses: own.houses || 0,
            mortgaged: !!own.mortgaged
          };
          if (tileOwnership[tid].ownerId !== null) {
            World.updateTileBuilding(tid, getOwnerInfo(tileOwnership[tid].ownerId), tileOwnership[tid].houses, tileOwnership[tid].mortgaged);
          }
        });
      }

      if (!window.isGameOver && window.players[window.currentPlayerIdx]?.bankrupt) {
        advanceToNextAlivePlayer();
      }

      logActivity(`🔄 Masuk kembali ke Room ${onlineSession.roomCode} (Ronde ${globalRound})!`);
      const activeP = window.players[window.currentPlayerIdx] || window.players[0];
      if (activeP && activeP.mesh) World.focusOnPos(activeP.mesh.position, false);
      updateMonoHUD();
      if (pendingBuyTileId !== null && activeP && Mabar.canControlPlayer(activeP)) {
        showBuyPropertyModal(activeP, TILES[pendingBuyTileId]);
      }
      scheduleBotIfNeeded();
      return;
    }

    const activeCityName = (window.MonoCities && window.MonoCities.getActive().name) || 'Kota Kudus';
    if (onlineSession && Mabar.isHost()) saveOnlineSnapshot('', Mabar.getMyUid());
    logActivity(onlineSession ? `🌐 Mabar ${activeCityName} • Room ${onlineSession.roomCode} Dimulai!` : `🏁 Selamat datang di ${activeCityName}! Bangun Villa Hijau & Hotel Merah saat berhenti di tanahmu!`);
    updateMonoHUD();
    World.focusOnPos(window.players[0].mesh.position, false);
    scheduleBotIfNeeded();
  }

  function updateMonoHUD() {
    const cur = window.players[window.currentPlayerIdx];
    if (!cur) return;

    const aliveCount = window.players.filter(p => !p.bankrupt).length;
    document.getElementById('hud-parking-pot').textContent = `🅿️ ${formatRpShort(parkingPot)} • 👥${aliveCount}`;
    document.getElementById('hud-cur-avatar').textContent = cur.char.emoji;
    document.getElementById('hud-cur-name').textContent = `${cur.isBot ? '🤖 ' : ''}${cur.name}${cur.inJail ? ' 🚔' : ''}`;
    document.getElementById('hud-cur-money').textContent = formatRp(cur.money);
    const cardTag = cur.jailFreeCards > 0 ? ` • 🎟️×${cur.jailFreeCards}` : '';
    document.getElementById('hud-cur-tile').textContent = `📍 ${TILES[cur.tile].name}${cardTag}`;

    const evPill = document.getElementById('hud-event-pill');
    if (evPill) {
      if (activeCityEvent && activeCityEvent.id !== 'cerah') {
        evPill.textContent = `${activeCityEvent.name} — ${activeCityEvent.desc}`;
        evPill.classList.remove('hidden');
      } else {
        evPill.classList.add('hidden');
      }
    }

    const listEl = document.getElementById('hud-players-bar');
    listEl.className = `pointer-events-auto grid gap-1.5 w-full max-w-xl mx-auto ${window.players.length <= 2 ? 'grid-cols-2' : (window.players.length === 3 ? 'grid-cols-3' : 'grid-cols-4')}`;
    listEl.innerHTML = '';
    window.players.forEach((p, idx) => {
      const active = idx === window.currentPlayerIdx;
      const ownedCount = tileOwnership.filter(s => s.ownerId === p.id).length;
      const moodIcon = p.bankrupt ? '💀' : (p.money < 0 ? '😢' : '');
      const div = document.createElement('div');
      div.className = `px-2 py-1 rounded-xl border-2 transition text-center leading-tight ${
        p.bankrupt ? 'bg-slate-200/90 border-slate-300 opacity-60 line-through' :
        active ? 'bg-white border-amber-400 ring-2 ring-amber-300 shadow-lg -translate-y-0.5' : 'bg-white/95 border-slate-200 shadow-md'
      }`;
      div.innerHTML = `
        <div class="flex items-center justify-center gap-1">
          <span class="w-2 h-2 rounded-full shrink-0" style="background:${p.color}"></span>
          <span class="text-xs leading-none">${p.char.emoji}${moodIcon}</span>
          <span class="text-[10px] font-black text-slate-900 truncate">${p.name}</span>
        </div>
        <div class="flex items-center justify-center gap-1 mt-0.5">
          <span class="${p.money < 0 ? 'text-rose-600' : 'text-emerald-700'} text-[10px] font-black">${formatRpShort(p.money)}</span>
          <span class="text-[9px] font-extrabold text-slate-500">• ${p.bankrupt ? 'Bangkrut' : `🚩${ownedCount}${p.jailFreeCards > 0 ? ' 🎟️' : ''}`}</span>
        </div>
      `;
      listEl.appendChild(div);
    });

    const btnRoll = document.getElementById('btn-mono-roll');
    const btnEnd = document.getElementById('btn-mono-end');
    const btnProp = document.getElementById('btn-mono-props');
    const canControl = Mabar.canControlPlayer(cur) && !cur.bankrupt && !window.isGameOver;

    btnProp.disabled = window.isAnimating || !canControl || pendingBuyTileId !== null;
    btnProp.textContent = (canControl && cur.jailFreeCards > 0) ? `🏘️ Properti 🎟️` : `🏘️ Properti`;

    if (!canControl || window.isAnimating || pendingBuyTileId !== null) {
      btnRoll.disabled = true; btnRoll.classList.remove('hidden', 'ring-4', 'ring-amber-300/70', 'roll-ready'); btnEnd.classList.add('hidden');
      if (pendingBuyTileId !== null) btnRoll.textContent = `🏡 Menunggu ${cur.name}...`;
      else if (window.isAnimating) btnRoll.textContent = '⏳ Berjalan...';
      else if (cur.bankrupt) btnRoll.textContent = '⏭️ Lanjut pemain berikut...';
      else btnRoll.textContent = cur.isBot ? `🤖 Giliran ${cur.name}...` : `⏳ Giliran ${cur.name}...`;
    } else if (!hasRolledThisTurn || extraTurnPending) {
      btnRoll.disabled = false; btnRoll.classList.remove('hidden'); btnEnd.classList.add('hidden');
      btnRoll.classList.add('ring-4', 'ring-amber-300/70', 'roll-ready');
      btnRoll.textContent = cur.inJail ? '🚔 Aksi Penjara!' : (extraTurnPending ? '🌟 LEMPAR LAGI!' : '🎲 LEMPAR DADU!');
    } else {
      btnRoll.classList.add('hidden'); btnEnd.classList.remove('hidden');
      btnEnd.disabled = cur.money < 0;
      btnEnd.textContent = cur.money < 0 ? '⚠️ Lunasi Utang!' : '✅ SELESAI GILIRAN';
    }
  }

  // GERAK LARI KONTINU NYAMAN + KAMERA HALUS AGAR LANDMARK ENAK DINIKMATI!
  async function movePlayerSteps(player, steps) {
    const dir = steps >= 0 ? 1 : -1, count = Math.abs(steps);
    if (count === 0) return;
    const style = World.getCharacterMoveStyle(player.char, player.evoLevel || 0);
    player._moving = true;

    const stepTiles = [];
    const waypoints = [player.mesh.position.clone()];
    for (let s = 1; s <= count; s++) {
      const tid = (player.tile + dir * s + 40) % 40;
      stepTiles.push(tid);
      waypoints.push(World.getPlayerTilePos(tid, player.id));
    }
    const curve = waypoints.length >= 3
      ? new THREE.CatmullRomCurve3(waypoints, false, 'centripetal', 0.35)
      : null;

    PLAY_SFX(style.sfx || 'playHop');

    const msPerStep = style.kind === 'speedster' ? P(470, 290)
      : (style.kind === 'vehicle' ? P(560, 345)
      : (style.kind === 'hulk' ? P(740, 440) : P(660, 395)));
    const totalDur = Math.max(680, count * msPerStep);

    let passedCount = 0;
    let lastTrail = 0;
    let lastCamFocus = 0;
    const tmpPos = new THREE.Vector3(), lookPos = new THREE.Vector3(), fwd = new THREE.Vector3();

    await new Promise(resolve => {
      let t0 = null;
      function frame(now) {
        if (t0 === null) t0 = now;
        const uRaw = Math.min(1, (now - t0) / totalDur);
        const moveT = uRaw < 0.5 ? 2 * uRaw * uRaw : 1 - Math.pow(-2 * uRaw + 2, 2) / 2;
        const env = Math.min(1, Math.min(uRaw * 4.5, (1 - uRaw) * 4.5));
        const stepProgress = moveT * count;
        const segIdx = Math.min(count - 1, Math.floor(stepProgress));
        const segT = stepProgress - segIdx;

        if (curve) {
          curve.getPointAt(moveT, tmpPos);
          curve.getPointAt(Math.min(1, moveT + 0.03), lookPos);
        } else {
          tmpPos.lerpVectors(waypoints[0], waypoints[1], moveT);
          lookPos.copy(waypoints[1]);
        }
        fwd.subVectors(lookPos, tmpPos);
        fwd.y = 0;

        let bankRoll = 0;
        if (fwd.lengthSq() > 0.00001) {
          const targetYaw = Math.atan2(fwd.x, fwd.z);
          const diff = ((targetYaw - player.mesh.rotation.y + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
          player.mesh.rotation.y += diff * 0.18;
          bankRoll = THREE.MathUtils.clamp(-diff * 0.50, -0.28, 0.28);
        }

        player.mesh.position.copy(tmpPos);
        World.applyMovePose(player.mesh, style, segT, now * 0.001, bankRoll, stepProgress, env);

        if (World.getCamMode() === 'pov') {
          World.updateRacingPOV(player.mesh.position, fwd, true);
        } else if (World.getCamMode() === 'santai' && (!lastCamFocus || now - lastCamFocus > 220)) {
          lastCamFocus = now;
          World.focusOnPos(player.mesh.position, true);
        }

        const trailGap = (style.kind === 'runner' || style.kind === 'hulk') ? 105 : 54;
        if (now - lastTrail > trailGap) {
          lastTrail = now;
          World.spawnCharacterTrail(player.mesh.position, style);
        }

        const reached = uRaw >= 1 ? count : Math.floor(stepProgress + 0.14);
        while (passedCount < reached) {
          const tid = stepTiles[passedCount];
          passedCount++;
          player.tile = tid;
          const tileLbl = document.getElementById('hud-cur-tile');
          if (tileLbl && TILES[tid]) tileLbl.textContent = `📍 ${TILES[tid].name}`;

          if (style.kind === 'hulk') {
            PLAY_SFX('playHulkSmash');
            World.spawnShockwaveRing?.(player.mesh.position, 0x4ade80, 1.8);
          } else if (passedCount % 2 === 0 || style.kind === 'spidey') {
            PLAY_SFX(style.sfx || 'playHop');
          }

          if (dir > 0 && tid === 0) {
            player.laps = (player.laps || 0) + 1;
            const gaji = activeCityEvent?.id === 'cfd' ? 250000 : 200000;
            PLAY_SFX('playBonusSix'); adjustMoney(player, gaji, 'Lewat START');
            showActionBanner(`🏁 ${player.name} LEWAT START!`, `Gaji cair +${formatRpShort(gaji)}! 💰`, 'from-emerald-500 to-green-600');
          }
        }

        if (uRaw < 1) requestAnimationFrame(frame);
        else {
          player.mesh.position.copy(waypoints[waypoints.length - 1]);
          World.resetMovePose(player.mesh);
          resolve();
        }
      }
      requestAnimationFrame(frame);
    });

    if (World.getCamMode() === 'santai') World.focusOnPos(player.mesh.position, true);
    World.spawnShockwaveRing?.(player.mesh.position, style.color, style.kind === 'hulk' ? 2.5 : 1.7);
    World.spawnBurst(player.mesh.position, style.color, 12);
    World.setPovVignette(false);
    player._moving = false;
    await sleep(P(540, 240));
  }

  async function movePlayerDirectTo(player, targetTile, collectStart = true) {
    const dist = (targetTile - player.tile + 40) % 40;
    if (collectStart && dist > 0) await movePlayerSteps(player, dist);
    else { player.tile = targetTile; const p = World.getPlayerTilePos(targetTile, player.id); player.mesh.position.copy(p); World.focusOnPos(p, true); }
  }

  async function sendToJail(player) {
    PLAY_SFX('playStartled');
    player.inJail = true; player.jailTurns = 0; extraTurnPending = false; doublesStreak = 0;
    player.tile = 10; player.mesh.position.copy(World.getPlayerTilePos(10, player.id));
    World.focusOnPos(player.mesh.position, true);
    Lux()?.setPlayerMood?.(player, 'shocked', 2200);
    showActionBanner(`🚔 ${player.name} MASUK PENJARA!`, 'Langsung ke Sel Jeruji tanpa gaji!', 'from-rose-600 to-red-700');
    logActivity(`🚔 ${player.name} masuk Penjara!`);
    updateMonoHUD(); await sleep(P(1250, 700));
  }

  function askJailChoiceLocal(player) {
    return new Promise(resolve => {
      if (player.isBot) {
        if (player.jailFreeCards > 0) return resolve('card');
        if (player.money >= 250000) return resolve('pay');
        return resolve('roll');
      }
      const m = document.getElementById('mono-action-modal'), card = document.getElementById('mono-action-card');
      card.innerHTML = `
        <div class="text-center"><div class="text-5xl mb-1">🚔</div><h3 class="font-display font-bold text-xl text-slate-900">Di Dalam Penjara</h3><p class="text-xs font-bold text-slate-600 mt-1">Percobaan ke-${player.jailTurns + 1} dari 3:</p></div>
        <div class="flex flex-col gap-2 mt-4">
          <button id="j-roll" class="btn-juicy py-2.5 rounded-xl bg-sky-500 text-white font-display font-bold text-sm border-2 border-white">🎲 Coba Lempar Dadu Kembar</button>
          <button id="j-pay" ${player.money < 50000 ? 'disabled' : ''} class="btn-juicy py-2.5 rounded-xl bg-amber-500 disabled:opacity-40 text-white font-display font-bold text-sm border-2 border-white">💵 Bayar Denda (Rp 50.000)</button>
          ${player.jailFreeCards > 0 ? `<button id="j-card" class="btn-juicy py-2.5 rounded-xl bg-emerald-500 text-white font-display font-bold text-sm border-2 border-white">🎟️ Pakai Kartu Bebas Penjara (${player.jailFreeCards})</button>` : ''}
        </div>
      `;
      m.classList.remove('hidden');
      const done = (v) => { PLAY_SFX('playClick'); m.classList.add('hidden'); resolve(v); };
      card.querySelector('#j-roll').onclick = () => done('roll');
      card.querySelector('#j-pay').onclick = () => done('pay');
      const cBtn = card.querySelector('#j-card'); if (cBtn) cBtn.onclick = () => done('card');
    });
  }

  function showBuyPropertyModal(player, tile) {
    const grp = tile.group ? GROUPS[tile.group] : null;
    const rentInfo = tile.type === 'city'
      ? `<div class="grid grid-cols-2 gap-1 text-[11px] bg-slate-50 p-2 rounded-xl border mt-2 text-left font-bold text-slate-700">
          <div>Sewa Tanah:</div><div class="text-right">${formatRpShort(tile.rent[0])}</div>
          <div>1 Komplek Penuh:</div><div class="text-right">${formatRpShort(tile.rent[0] * 2)}</div>
          <div>1 Villa Hijau 🏠:</div><div class="text-right">${formatRpShort(tile.rent[1])}</div>
          <div>4 Villa Hijau 🏠:</div><div class="text-right">${formatRpShort(tile.rent[4])}</div>
          <div>Hotel Merah 🏨:</div><div class="text-right text-rose-600">${formatRpShort(tile.rent[5])}</div>
          <div>Harga 1 Villa:</div><div class="text-right text-emerald-700">${formatRpShort(grp.houseCost)}</div>
        </div>`
      : (tile.type === 'transport'
        ? `<div class="text-xs font-bold text-slate-600 mt-2 bg-slate-50 p-2 rounded-xl border">Sewa: 25rb (1), 50rb (2), 100rb (3), 200rb (4 Transportasi).</div>`
        : `<div class="text-xs font-bold text-slate-600 mt-2 bg-slate-50 p-2 rounded-xl border">Sewa: 4× dadu (1 Perusahaan) atau 10× dadu (PLN + PDAM).</div>`);

    const m = document.getElementById('mono-action-modal'), card = document.getElementById('mono-action-card');
    card.innerHTML = `
      <div class="rounded-2xl p-3 text-white text-center shadow" style="background:${grp ? grp.color : '#334155'}">
        <div class="text-[10px] font-black uppercase tracking-wider opacity-90">🗿 ${tile.landmark || (grp ? grp.name : 'SERTIFIKAT ASET')}</div>
        <div class="font-display font-bold text-xl mt-0.5">${tile.icon ? tile.icon + ' ' : ''}${tile.name}</div>
        <div class="font-black text-base mt-0.5 bg-black/25 inline-block px-3 py-0.5 rounded-full">Harga: ${formatRp(tile.price)}</div>
      </div>
      ${rentInfo}
      <div class="text-[11px] font-extrabold text-center text-slate-500 mt-2">Uangmu sekarang: ${formatRp(player.money)}</div>
      <div class="grid grid-cols-2 gap-2 mt-3">
        <button id="b-skip" class="btn-juicy py-2.5 rounded-xl bg-slate-200 text-slate-800 font-display font-bold text-sm border-2 border-white">Lewati</button>
        <button id="b-buy" ${player.money < tile.price ? 'disabled' : ''} class="btn-juicy py-2.5 rounded-xl bg-emerald-500 disabled:opacity-40 text-white font-display font-bold text-sm border-2 border-white">🚩 BELI!</button>
      </div>
    `;
    m.classList.remove('hidden');
    const decide = (buy) => {
      PLAY_SFX('playClick'); m.classList.add('hidden');
      dispatchOrRun({ type: 'buy', tileId: tile.id, buy });
    };
    card.querySelector('#b-skip').onclick = () => decide(false);
    card.querySelector('#b-buy').onclick = () => decide(true);
  }

  function showCardModal(deckType, cardObj, player) {
    return new Promise(resolve => {
      const isDana = deckType === 'dana'; PLAY_SFX('playBonusSix');
      const isJailCard = cardObj.action === 'jail_free';
      const m = document.getElementById('mono-action-modal'), card = document.getElementById('mono-action-card');
      card.innerHTML = `
        <div class="rounded-2xl p-4 text-white text-center shadow-lg ${isDana ? 'bg-gradient-to-br from-sky-500 to-blue-700' : 'bg-gradient-to-br from-amber-500 to-orange-600'}">
          <div class="text-xs font-black uppercase tracking-widest opacity-90">${isDana ? '🏛️ KARTU DANA UMUM' : '❓ KARTU KESEMPATAN'}</div>
          <div class="font-display font-bold text-2xl mt-1">${cardObj.title}</div>
          <p class="text-sm font-bold mt-2 bg-black/20 rounded-xl p-2.5 leading-snug">${cardObj.desc}</p>
          ${isJailCard ? `<p class="text-[11px] font-black mt-2 bg-amber-300 text-slate-950 rounded-xl px-2.5 py-1">💰 Bisa juga ditukar uang tunai +${formatRp(JAIL_CARD_SELL_PRICE)} di menu 🏘️ Properti!</p>` : ''}
        </div>
        <button id="c-ok" class="btn-juicy w-full mt-3 py-2.5 rounded-xl bg-indigo-600 text-white font-display font-bold text-base border-2 border-white">LANJUTKAN ✓</button>
      `;
      m.classList.remove('hidden');
      let doneCalled = false;
      const done = () => { if (doneCalled) return; doneCalled = true; m.classList.add('hidden'); resolve(); };
      card.querySelector('#c-ok').onclick = () => { PLAY_SFX('playClick'); done(); };
      if (player.isBot || Mabar.isActive()) setTimeout(done, P(2600, 1500));
    });
  }

  async function executeCardEffect(player, deckType) {
    if (deckType === 'dana' && !danaDeck.length) danaDeck = shuffleSeeded(DANA_CARDS, 777);
    if (deckType === 'kesempatan' && !kesDeck.length) kesDeck = shuffleSeeded(KES_CARDS, 888);
    const cardObj = (deckType === 'dana' ? danaDeck : kesDeck).shift();
    await showCardModal(deckType, cardObj, player);

    if (cardObj.action === 'gain') adjustMoney(player, cardObj.amount, cardObj.title);
    else if (cardObj.action === 'pay') { adjustMoney(player, -cardObj.amount, cardObj.title); parkingPot += cardObj.amount; await checkBankruptcy(player); }
    else if (cardObj.action === 'jail_free') {
      player.jailFreeCards++;
      Lux()?.setPlayerMood?.(player, 'happy_cash', 2400);
      logActivity(`🎟️ ${player.name} dapat Kartu Bebas Penjara (bisa ditukar ${formatRpShort(JAIL_CARD_SELL_PRICE)}!)`);
      window.showToast(`🎟️ Dapat Kartu Bebas Penjara! Buka 🏘️ Properti jika mau tukar +${formatRpShort(JAIL_CARD_SELL_PRICE)}!`);
    }
    else if (cardObj.action === 'go_jail') await sendToJail(player);
    else if (cardObj.action === 'move_to') { await movePlayerDirectTo(player, cardObj.tile, !!cardObj.collectStart); if (cardObj.tile !== 0) await handleTileLanding(player); }
    else if (cardObj.action === 'move_rel') { await movePlayerSteps(player, cardObj.delta); await handleTileLanding(player); }
    else if (cardObj.action === 'collect_all') {
      let total = 0;
      for (const o of window.players) if (o.id !== player.id && !o.bankrupt) { const pay = Math.min(Math.max(0, o.money), cardObj.amount); o.money -= pay; total += pay; }
      adjustMoney(player, total, cardObj.title);
    } else if (cardObj.action === 'pay_all') {
      let total = 0;
      for (const o of window.players) if (o.id !== player.id && !o.bankrupt) { o.money += cardObj.amount; total += cardObj.amount; }
      adjustMoney(player, -total, cardObj.title); await checkBankruptcy(player);
    } else if (cardObj.action === 'repairs') {
      const b = countPlayerBuildings(player.id), cost = b.houses * cardObj.house + b.hotels * cardObj.hotel;
      if (cost > 0) { adjustMoney(player, -cost, `Perbaikan ${b.houses}🏠 ${b.hotels}🏨`); parkingPot += cost; await checkBankruptcy(player); }
      else window.showToast(`✨ ${player.name} belum punya bangunan, bebas biaya!`);
    }
    updateMonoHUD();
  }

  async function handleTileLanding(player) {
    if (player.bankrupt) return;
    const tile = TILES[player.tile];

    if (tile.type === 'start') window.showToast(`🏁 ${player.name} tepat di petak START!`);
    else if (tile.type === 'jail') window.showToast(`👀 ${player.name} hanya berkunjung lewat Penjara.`);
    else if (tile.type === 'parking') {
      if (parkingPot > 0) {
        const prize = parkingPot; parkingPot = 50000; PLAY_SFX('playWin');
        adjustMoney(player, prize, 'Jackpot Parkir Bebas');
        Lux()?.setPlayerMood?.(player, 'happy_cash', 3000);
        if (World.spawnFireworks) World.spawnFireworks(4);
        showActionBanner(`🅿️ JACKPOT PARKIR BEBAS!`, `${player.name} borong ${formatRp(prize)}! 🎉`, 'from-emerald-500 to-teal-500');
      } else window.showToast(`🅿️ ${player.name} istirahat santai di Parkir Bebas.`);
    } else if (tile.type === 'gotojail') await sendToJail(player);
    else if (tile.type === 'tax') {
      if (activeCityEvent?.id === 'cfd') {
        showActionBanner(`🚲 BEBAS PAJAK CFD!`, `${player.name} bebas ${tile.name} saat Car Free Day!`, 'from-emerald-500 to-teal-600');
      } else {
        PLAY_SFX('playStartled'); adjustMoney(player, -tile.amount, tile.name); parkingPot += tile.amount;
        showActionBanner(`💸 ${tile.name.toUpperCase()}`, `${player.name} membayar ${formatRp(tile.amount)}!`, 'from-rose-500 to-red-600');
        await checkBankruptcy(player);
      }
    } else if (tile.type === 'dana' || tile.type === 'kesempatan') await executeCardEffect(player, tile.type);
    else if (tile.type === 'city' || tile.type === 'transport' || tile.type === 'utility') {
      const st = tileOwnership[tile.id];
      if (st.ownerId === null) {
        pendingBuyTileId = tile.id;
        updateMonoHUD();
        if (Mabar.canControlPlayer(player)) {
          showBuyPropertyModal(player, tile);
        } else if (Mabar.canDriveBot(player)) {
          const shouldBuy = player.money >= tile.price + 120000 || (player.money >= tile.price && tile.price <= 200000);
          setTimeout(() => dispatchOrRun({ type: 'buy', tileId: tile.id, buy: shouldBuy }), P(1050, 550));
        }
      } else if (st.ownerId !== player.id && !st.mortgaged) {
        const owner = window.players[st.ownerId];
        if (owner && !owner.bankrupt) {
          const rent = calculateRent(tile.id, lastDiceSum);
          const hasBuildings = st.houses > 0;
          const isHotel = st.houses >= 5;
          const lux = Lux();

          if (hasBuildings) {
            try {
              lux?.setSlowMoEffect?.(true, isHotel ? '⏱️ SLOW MOTION • KENA HOTEL MERAH!!' : '⏱️ SLOW MOTION • KENA VILLA HIJAU!!');
              if (player.mesh) World.focusOnPos(player.mesh.position, true);
              lux?.setPlayerMood?.(player, 'shocked', 3600);
              lux?.setPlayerMood?.(owner, 'happy_cash', 3600);
              PLAY_SFX('playStartled');
              showActionBanner(
                `😱 KENA ${isHotel ? 'HOTEL MERAH' : 'VILLA HIJAU'} ${tile.short}!`,
                `${player.name} ➔ 🤑 ${owner.name} (${formatRp(rent)})`,
                isHotel ? 'from-rose-700 via-red-600 to-amber-500' : 'from-emerald-600 via-amber-500 to-rose-600'
              );
              await sleep(P(1250, 800));
              PLAY_SFX('playGubrak');
              if (player.mesh && owner.mesh && lux?.spawnSlowMoCashTransfer) {
                lux.spawnSlowMoCashTransfer(player.mesh.position, owner.mesh.position, isHotel ? 14 : 9);
              }
              player.money -= rent;
              owner.money += rent;
              if (player.mesh) World.spawnBurst(player.mesh.position, 0xef4444, 14);
              if (owner.mesh) World.spawnBurst(owner.mesh.position, 0x22c55e, 16);
              spawnFloatingMoneyPopup(-rent, player.name);
              spawnFloatingMoneyPopup(rent, owner.name);
              logActivity(`😱 ${player.name} bayar sewa ${isHotel ? 'Hotel' : 'Villa'} ${tile.name} ${formatRpShort(rent)} ke 🤑 ${owner.name}`);
              updateMonoHUD();
              await sleep(P(1550, 950));
            } finally {
              lux?.setSlowMoEffect?.(false);
            }
          } else {
            PLAY_SFX('playGubrak');
            lux?.setPlayerMood?.(player, 'shocked', 2200);
            lux?.setPlayerMood?.(owner, 'happy_cash', 2400);
            adjustMoney(player, -rent, `Sewa ${tile.name}`);
            adjustMoney(owner, rent, `Sewa dari ${player.name}`);
            if (player.mesh && owner.mesh && World.spawnCoinStream) {
              World.spawnCoinStream(player.mesh.position, owner.mesh.position, Math.min(12, Math.max(5, Math.round(rent / 40000))));
            }
            showActionBanner(`💸 BAYAR SEWA ${tile.short}!`, `${player.name} ➔ ${owner.name} (${formatRp(rent)})`, 'from-amber-500 to-rose-600');
          }

          await checkBankruptcy(player);
        }
      } else if (st.ownerId === player.id) {
        const bCheck = canBuildOnTile(player, tile.id);
        if (bCheck.ok && Mabar.canControlPlayer(player)) {
          const grp = GROUPS[tile.group];
          const curH = tileOwnership[tile.id].houses;
          const m = document.getElementById('mono-action-modal'), card = document.getElementById('mono-action-card');
          card.innerHTML = `
            <div class="rounded-2xl p-3 text-white text-center shadow" style="background:${grp.color}">
              <div class="text-[10px] font-black uppercase tracking-wider opacity-90">🏠 MAMPIR DI TANAH SENDIRI</div>
              <div class="font-display font-bold text-xl mt-0.5">${tile.name}</div>
              <div class="text-xs font-black mt-0.5 bg-black/25 inline-block px-3 py-0.5 rounded-full">
                ${curH === 4 ? '4 Villa Hijau ➔ Siap Upgrade 🏨 HOTEL MERAH!' : `Saat ini: ${curH}/4 Villa Hijau 🏠`}
              </div>
            </div>
            <div class="mt-2.5 text-xs font-extrabold text-slate-700 bg-slate-50 p-2.5 rounded-xl border text-center space-y-1">
              <div>Biaya ${bCheck.label}: <span class="text-emerald-700">${formatRp(bCheck.cost)}</span></div>
              <div>Sewa naik menjadi: <span class="text-sky-700">${formatRp(tile.rent[Math.min(5, curH + 1)])}</span></div>
            </div>
            <div class="grid grid-cols-2 gap-2 mt-3">
              <button id="qb-no" class="btn-juicy py-2.5 rounded-xl bg-slate-200 text-slate-800 font-display font-bold text-sm border-2 border-white">Nanti Saja</button>
              <button id="qb-yes" class="btn-juicy py-2.5 rounded-xl ${bCheck.isHotel ? 'bg-rose-600' : 'bg-emerald-500'} text-white font-display font-bold text-sm border-2 border-white">🏗️ ${bCheck.isHotel ? 'BANGUN HOTEL!' : 'BANGUN VILLA!'}</button>
            </div>
          `;
          m.classList.remove('hidden');
          card.querySelector('#qb-no').onclick = () => { PLAY_SFX('playClick'); m.classList.add('hidden'); };
          card.querySelector('#qb-yes').onclick = () => {
            PLAY_SFX('playClick'); m.classList.add('hidden');
            dispatchOrRun({ type: 'prop', act: 'build', tileId: tile.id });
          };
        } else {
          window.showToast(`🏠 ${player.name} mampir di properti sendiri (${tile.name}).`);
        }
      }
    }
    updateMonoHUD();
  }

  // -----------------------------------------------------------------------
  // EKSEKUSI AKSI TER-SINKRONISASI (OFFLINE & MABAR ONLINE + AUTO SNAPSHOT!)
  // -----------------------------------------------------------------------
  function dispatchOrRun(act) {
    if (Mabar.isActive()) Mabar.pushAction(act);
    else executeSyncedAction(act);
  }

  async function executeSyncedAction(act, actionId = '') {
    if (window.isGameOver || !act) return;
    const player = window.players[window.currentPlayerIdx];
    if (!player) return;

    // Izinkan aksi 'end' tetap jalan walau player saat ini bangkrut agar tidak macet
    if (act.type === 'end') {
      advanceToNextAlivePlayer();
      updateMonoHUD();
      saveOnlineSnapshot(actionId, act.by);
      scheduleBotIfNeeded();
      return;
    }

    if (player.bankrupt) return;

    if (act.type === 'forfeit') {
      await checkBankruptcy(player, true);
      if (player.bankrupt && !window.isGameOver) {
        await sleep(P(1100, 600));
        advanceToNextAlivePlayer();
      }
      updateMonoHUD();
      saveOnlineSnapshot(actionId, act.by);
      scheduleBotIfNeeded();
      return;
    }

    if (act.type === 'sell_jail_card') {
      if (player.jailFreeCards <= 0) return;
      player.jailFreeCards--;
      PLAY_SFX('playWin');
      adjustMoney(player, JAIL_CARD_SELL_PRICE, 'Tukar Kartu Bebas Penjara');
      Lux()?.setPlayerMood?.(player, 'happy_cash', 2800);
      if (World.spawnFireworks) World.spawnFireworks(2);
      showActionBanner(`🎟️ KARTU DITUKAR TUNAI!`, `${player.name} cairkan +${formatRp(JAIL_CARD_SELL_PRICE)}! 💰`, 'from-amber-500 via-yellow-500 to-emerald-500');
      if (!document.getElementById('mono-props-modal').classList.contains('hidden')) renderPropertyModal(player);
      updateMonoHUD();
      saveOnlineSnapshot(actionId, act.by);
      return;
    }

    if (act.type === 'roll') {
      window.isAnimating = true; extraTurnPending = false; updateMonoHUD();
      try {
        if (player.inJail && act.jailChoice) {
          if (act.jailChoice === 'card' && player.jailFreeCards > 0) { player.jailFreeCards--; player.inJail = false; window.showToast(`🎟️ ${player.name} bebas dari Penjara dengan Kartu!`); }
          else if (act.jailChoice === 'pay' && player.money >= 50000) { adjustMoney(player, -50000, 'Denda Keluar Penjara'); parkingPot += 50000; player.inJail = false; window.showToast(`🔓 ${player.name} bayar Rp 50rb & bebas!`); }
        }

        const d1 = act.d1, d2 = act.d2, isDouble = d1 === d2;
        lastDiceSum = d1 + d2;
        await World.animateDice3D(d1, d2, P(1380, 920));

        const pill = document.getElementById('mono-dice-pill');
        pill.textContent = `🎲 ${player.name}: ${d1} + ${d2} = ${lastDiceSum}${isDouble ? ' (KEMBAR!)' : ''}`;
        pill.classList.remove('hidden');
        clearTimeout(pill._t);
        pill._t = setTimeout(() => pill.classList.add('hidden'), 4400);

        await sleep(P(1200, 560));

        if (player.inJail) {
          if (isDouble) {
            player.inJail = false; player.jailTurns = 0;
            showActionBanner(`🎉 BEBAS PENJARA!`, `${player.name} dapat Dadu Kembar (${d1}+${d2})!`, 'from-emerald-500 to-cyan-500');
            await sleep(P(780, 360));
            await movePlayerSteps(player, lastDiceSum);
            await handleTileLanding(player);
          } else {
            player.jailTurns++;
            if (player.jailTurns >= 3) {
              player.inJail = false; player.jailTurns = 0; adjustMoney(player, -50000, 'Denda Wajib 3x Penjara'); parkingPot += 50000;
              window.showToast(`🔓 Giliran ke-3: ${player.name} bayar Rp 50rb & melangkah!`);
              await checkBankruptcy(player);
              if (!player.bankrupt) { await movePlayerSteps(player, lastDiceSum); await handleTileLanding(player); }
            } else window.showToast(`🚔 Belum kembar (${d1}+${d2}). ${player.name} tetap di Penjara.`);
          }
          hasRolledThisTurn = true;
        } else {
          if (isDouble) {
            doublesStreak++;
            if (doublesStreak >= 3) {
              showActionBanner(`🚨 DADU KEMBAR 3×!`, `${player.name} langsung masuk Penjara!`, 'from-rose-600 to-red-700');
              await sendToJail(player); hasRolledThisTurn = true;
            } else {
              await movePlayerSteps(player, lastDiceSum);
              await handleTileLanding(player);
              if (!player.inJail && !player.bankrupt && !window.isGameOver) {
                extraTurnPending = true;
                window.showToast(`🌟 Dadu Kembar (${d1}+${d2})! ${player.name} boleh lempar lagi!`);
              }
              hasRolledThisTurn = true;
            }
          } else {
            doublesStreak = 0;
            await movePlayerSteps(player, lastDiceSum);
            await handleTileLanding(player);
            hasRolledThisTurn = true;
          }
        }
      } finally {
        Lux()?.setSlowMoEffect?.(false);
        // Jika pemain aktif bangkrut dan masih ada >=2 pemain bertahan -> otomatis lanjut!
        if (player.bankrupt && !window.isGameOver) {
          await sleep(P(1400, 700));
          advanceToNextAlivePlayer();
        }
        window.isAnimating = false;
        updateMonoHUD();
        saveOnlineSnapshot(actionId, act.by);
        if (pendingBuyTileId === null) scheduleBotIfNeeded();
      }
      return;
    }

    if (act.type === 'buy') {
      const tile = TILES[act.tileId];
      pendingBuyTileId = null;
      if (act.buy && tile && tileOwnership[tile.id].ownerId === null && player.money >= tile.price) {
        tileOwnership[tile.id] = { ownerId: player.id, houses: 0, mortgaged: false };
        PLAY_SFX('playBonusSix');
        adjustMoney(player, -tile.price, `Beli ${tile.name}`);
        World.updateTileBuilding(tile.id, getOwnerInfo(player.id), 0, false);
        showActionBanner(`🚩 ${player.name} BELI ${tile.short}!`, `🗿 ${tile.landmark || tile.name}`, 'from-emerald-500 to-teal-600');
      } else if (tile) {
        logActivity(`${player.name} melewati ${tile.name}.`);
      }
      updateMonoHUD();
      saveOnlineSnapshot(actionId, act.by);
      scheduleBotIfNeeded();
      return;
    }

    if (act.type === 'prop') {
      const tile = TILES[act.tileId], st = tileOwnership[act.tileId];
      if (!tile || !st || st.ownerId !== player.id) return;
      const redeemVal = Math.round(tile.price * 0.55);

      if (act.act === 'build') {
        const chk = canBuildOnTile(player, tile.id);
        if (!chk.ok) { if (chk.reason) window.showToast(chk.reason); return; }
        st.houses++; PLAY_SFX('playBonusSix');
        adjustMoney(player, -chk.cost, `Bangun ${st.houses >= 5 ? 'Hotel Merah' : 'Villa Hijau'} di ${tile.name}`);
        World.updateTileBuilding(tile.id, getOwnerInfo(player.id), st.houses, false);
        Lux()?.setPlayerMood?.(player, 'happy_cash', 1800);
        if (st.houses >= 5) {
          showActionBanner(`🏨 HOTEL MERAH BERDIRI DI ${tile.short}!`, `4 Villa ditukar 1 Grand Hotel Merah milik ${player.name}!`, 'from-rose-600 via-red-500 to-amber-500');
        } else {
          window.showToast(`🏗️ ${player.name} bangun Villa Hijau ke-${st.houses} di ${tile.name}!`);
        }
      } else if (act.act === 'sell') {
        const chk = canSellOnTile(player, tile.id);
        if (!chk.ok) { if (chk.reason) window.showToast(chk.reason); return; }
        st.houses--; PLAY_SFX('playClick');
        adjustMoney(player, chk.refund, `Jual bangunan ${tile.name}`);
        World.updateTileBuilding(tile.id, getOwnerInfo(player.id), st.houses, false);
      } else if (act.act === 'mort') {
        const chk = canMortgageTile(player, tile.id);
        if (!chk.ok) { if (chk.reason) window.showToast(chk.reason); return; }
        st.mortgaged = true; PLAY_SFX('playClick');
        adjustMoney(player, chk.value, `Gadai ${tile.name}`);
        World.updateTileBuilding(tile.id, getOwnerInfo(player.id), 0, true);
      } else if (act.act === 'redeem' && st.mortgaged && player.money >= redeemVal) {
        st.mortgaged = false; PLAY_SFX('playClick');
        adjustMoney(player, -redeemVal, `Tebus ${tile.name}`);
        World.updateTileBuilding(tile.id, getOwnerInfo(player.id), st.houses, false);
      }

      if (!document.getElementById('mono-props-modal').classList.contains('hidden')) renderPropertyModal(player);
      updateMonoHUD();
      saveOnlineSnapshot(actionId, act.by);
    }
  }

  function renderPropertyModal(p) {
    const bank = getBankStock();
    document.getElementById('mono-props-cash').textContent = `Uangmu: ${formatRp(p.money)} • 🏦 Bank: ${bank.housesLeft}🏠 ${bank.hotelsLeft}🏨`;
    const list = document.getElementById('mono-props-list');
    const owned = TILES.filter(t => tileOwnership[t.id].ownerId === p.id);

    list.innerHTML = '';

    if (p.money < 0) {
      const debtBox = document.createElement('div');
      debtBox.className = 'p-3 rounded-2xl bg-rose-50 border-2 border-rose-300 flex items-center justify-between gap-2';
      debtBox.innerHTML = `
        <div class="min-w-0">
          <div class="font-display font-bold text-xs text-rose-900">😢 Uang Minus ${formatRp(p.money)}</div>
          <div class="text-[10px] font-bold text-rose-700 leading-tight">Jual Villa/Gadai/Tukar Kartu, atau menyerah (properti jadi bebas).</div>
        </div>
        <button id="btn-forfeit-now" type="button" class="btn-juicy bg-rose-600 text-white font-black text-[10px] px-2.5 py-2 rounded-xl border-2 border-white shrink-0">🏳️ Bangkrut</button>
      `;
      debtBox.querySelector('#btn-forfeit-now').onclick = () => {
        PLAY_SFX('playClick');
        document.getElementById('mono-props-modal').classList.add('hidden');
        dispatchOrRun({ type: 'forfeit' });
      };
      list.appendChild(debtBox);
    }

    if (p.jailFreeCards > 0) {
      const cardBox = document.createElement('div');
      cardBox.className = 'p-3 rounded-2xl bg-gradient-to-r from-amber-100 via-yellow-50 to-emerald-100 border-2 border-amber-400 shadow-sm flex items-center justify-between gap-2';
      cardBox.innerHTML = `
        <div class="min-w-0">
          <div class="font-display font-bold text-sm text-amber-950">🎟️ Kartu Bebas Penjara (${p.jailFreeCards}×)</div>
          <div class="text-[10px] font-extrabold text-amber-900/80 leading-tight">Bisa disimpan atau langsung dicairkan ke Bank!</div>
        </div>
        <button id="btn-sell-jail-card" type="button" class="btn-juicy bg-gradient-to-r from-amber-500 to-orange-500 text-white font-black text-[11px] px-3 py-2 rounded-xl border-2 border-white shrink-0 shadow">
          💰 Tukar +${formatRpShort(JAIL_CARD_SELL_PRICE)}
        </button>
      `;
      cardBox.querySelector('#btn-sell-jail-card').onclick = () => {
        PLAY_SFX('playClick');
        dispatchOrRun({ type: 'sell_jail_card' });
      };
      list.appendChild(cardBox);
    }

    const guide = document.createElement('details');
    guide.className = 'bg-sky-50 border border-sky-200 rounded-2xl px-3 py-2 text-[11px] font-bold text-sky-950';
    guide.innerHTML = `
      <summary class="cursor-pointer font-black text-sky-900">📖 Aturan Bangun Villa Hijau, Hotel Merah & Bangkrut</summary>
      <ul class="mt-1.5 space-y-0.5 list-disc pl-4 text-slate-700 leading-snug">
        <li><b>Bangun di Tanah Sendiri:</b> Kamu hanya bisa bangun <b>Villa Hijau 🏠</b> atau <b>Hotel Merah 🏨</b> saat sedang <b>berhenti tepat di kotak/tanah milikmu</b>.</li>
        <li><b>Upgrade Hotel Merah:</b> Setelah punya 4 Villa Hijau di kota itu, upgrade ke 1 Grand Hotel Merah.</li>
        <li><b>Pemain Bangkrut:</b> Semua propertinya langsung <b>BEBAS & bisa dibeli lagi</b> oleh pemain lain; game lanjut sampai tinggal 1 pemenang!</li>
        <li><b>Kartu Bebas Penjara 🎟️:</b> Bisa dipakai keluar penjara gratis ATAU ditukar tunai <b>${formatRp(JAIL_CARD_SELL_PRICE)}</b> kapan saja!</li>
      </ul>
    `;
    list.appendChild(guide);

    if (!owned.length) {
      const empty = document.createElement('div');
      empty.className = 'text-center text-sm font-bold text-slate-500 py-8';
      empty.textContent = 'Belum punya properti. Beli kota di petak kosong lalu bangun Villa Hijau saat mampir! 🏡';
      list.appendChild(empty);
      return;
    }

    owned.forEach(tile => {
      const st = tileOwnership[tile.id], grp = tile.group ? GROUPS[tile.group] : null;
      const isHere = p.tile === tile.id;
      const isMono = tile.type === 'city' && ownsFullGroup(p.id, tile.group);
      const bChk = canBuildOnTile(p, tile.id);
      const sChk = canSellOnTile(p, tile.id);
      const mChk = canMortgageTile(p, tile.id);
      const mortVal = Math.round(tile.price * 0.5), redeemVal = Math.round(tile.price * 0.55);
      const houseTag = st.mortgaged ? '🔒 DIGADAI' : (st.houses >= 5 ? '🏨 HOTEL MERAH ★5' : (st.houses > 0 ? `${'🏠'.repeat(st.houses)} (${st.houses}/4 Villa)` : 'Tanah Kosong (0/4)'));

      const row = document.createElement('div');
      row.className = `p-2.5 rounded-2xl border-2 flex flex-col gap-1.5 ${isHere ? 'border-emerald-400 bg-emerald-50/70' : 'border-slate-200 bg-slate-50'}`;
      row.innerHTML = `
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-2 min-w-0">
            <span class="w-4 h-8 rounded-lg shrink-0" style="background:${grp ? grp.color : '#334155'}"></span>
            <div class="min-w-0">
              <div class="font-display font-bold text-sm text-slate-900 truncate">${isHere ? '📍 ' : ''}${tile.name}</div>
              <div class="text-[11px] font-extrabold text-slate-600">${houseTag} ${isMono ? '• ⭐ Komplek 2×' : ''}</div>
            </div>
          </div>
          <div class="text-right text-[11px] font-black text-sky-700 shrink-0">Sewa: ${formatRpShort(calculateRent(tile.id, 7))}</div>
        </div>
        ${tile.type === 'city' && !bChk.ok && bChk.reason ? `<div class="text-[10px] font-extrabold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-lg border border-amber-200">${bChk.reason}</div>` : ''}
        <div class="flex flex-wrap gap-1.5">
          ${tile.type === 'city' ? `<button data-act="build" ${!bChk.ok ? 'disabled' : ''} class="btn-juicy flex-1 py-1.5 px-2 rounded-xl ${st.houses === 4 ? 'bg-rose-600' : 'bg-emerald-500'} disabled:opacity-35 text-white text-[11px] font-black">+ ${st.houses === 4 ? '🏨 Hotel Merah' : `🏠 Villa ${st.houses + 1}`} (${formatRpShort(grp.houseCost)})</button>` : ''}
          ${st.houses > 0 ? `<button data-act="sell" ${!sChk.ok ? 'disabled' : ''} class="btn-juicy py-1.5 px-2.5 rounded-xl bg-amber-500 disabled:opacity-35 text-white text-[11px] font-black">- Jual (+${formatRpShort(grp.houseCost * 0.5)})</button>` : ''}
          ${!st.mortgaged && st.houses === 0 ? `<button data-act="mort" ${!mChk.ok ? 'disabled' : ''} class="btn-juicy py-1.5 px-2.5 rounded-xl bg-slate-700 disabled:opacity-35 text-white text-[11px] font-black">Gadai (+${formatRpShort(mortVal)})</button>` : ''}
          ${st.mortgaged ? `<button data-act="redeem" ${p.money < redeemVal ? 'disabled' : ''} class="btn-juicy py-1.5 px-2.5 rounded-xl bg-indigo-600 disabled:opacity-40 text-white text-[11px] font-black">Tebus (-${formatRpShort(redeemVal)})</button>` : ''}
        </div>
      `;
      ['build', 'sell', 'mort', 'redeem'].forEach(a => {
        const b = row.querySelector(`[data-act="${a}"]`);
        if (b) b.onclick = () => dispatchOrRun({ type: 'prop', act: a, tileId: tile.id });
      });
      list.appendChild(row);
    });
  }

  function botManageProperties(bot) {
    if (bot.money < 0) {
      let guard = 0;
      while (bot.money < 0 && guard < 30) {
        guard++;
        if (bot.jailFreeCards > 0) {
          bot.jailFreeCards--;
          bot.money += JAIL_CARD_SELL_PRICE;
          logActivity(`🎟️ ${bot.name} tukar Kartu Bebas Penjara (+${formatRpShort(JAIL_CARD_SELL_PRICE)})!`);
          continue;
        }
        const sellable = TILES.find(t => canSellOnTile(bot, t.id).ok);
        if (sellable) {
          const st = tileOwnership[sellable.id];
          st.houses--;
          bot.money += Math.round(GROUPS[sellable.group].houseCost * 0.5);
          World.updateTileBuilding(sellable.id, getOwnerInfo(bot.id), st.houses, false);
          continue;
        }
        const mortg = TILES.find(t => canMortgageTile(bot, t.id).ok);
        if (mortg) {
          const st = tileOwnership[mortg.id];
          st.mortgaged = true;
          bot.money += Math.round(mortg.price * 0.5);
          World.updateTileBuilding(mortg.id, getOwnerInfo(bot.id), 0, true);
          continue;
        }
        break;
      }
      return;
    }

    // Bot HANYA boleh bangun Villa Hijau / Hotel Merah di kotak tempat bot sedang berhenti!
    const hereTile = TILES[bot.tile];
    if (hereTile && hereTile.type === 'city' && tileOwnership[hereTile.id]?.ownerId === bot.id) {
      const chk = canBuildOnTile(bot, hereTile.id);
      if (chk.ok && bot.money >= chk.cost + 260000) {
        dispatchOrRun({ type: 'prop', act: 'build', tileId: hereTile.id });
      }
    }
  }

  // FIX BANGKRUT >2 PEMAIN: Semua properti jadi FREE & game lanjut sampai 1 pemenang!
  async function checkBankruptcy(player, forceBankrupt = false) {
    if (!forceBankrupt && player.money >= 0) return;
    if (!forceBankrupt && player.isBot) botManageProperties(player);
    if (!forceBankrupt && player.money >= 0) return;

    if (!forceBankrupt && !player.isBot && player.money + getTotalLiquidationValue(player.id) >= 0) {
      Lux()?.setPlayerMood?.(player, 'sad', 0);
      window.showToast('⚠️ Uang minus! Buka 🏘️ Properti untuk tukar kartu / jual Villa / gadai tanah!');
      updateMonoHUD();
      return;
    }

    player.bankrupt = true;
    extraTurnPending = false;
    doublesStreak = 0;
    pendingBuyTileId = null;
    hasRolledThisTurn = true;
    PLAY_SFX('playStartled');
    Lux()?.setPlayerMood?.(player, null);

    if (Mabar.canControlPlayer(player)) {
      document.getElementById('mono-action-modal')?.classList.add('hidden');
      document.getElementById('mono-props-modal')?.classList.add('hidden');
    }

    if (player.mesh && window.scene) window.scene.remove(player.mesh);

    let releasedCount = 0;
    TILES.forEach(t => {
      const st = tileOwnership[t.id];
      if (st.ownerId === player.id) {
        st.ownerId = null;
        st.houses = 0;
        st.mortgaged = false;
        releasedCount++;
        World.updateTileBuilding(t.id, null, 0, false);
      }
    });

    const alive = window.players.filter(p => !p.bankrupt);
    if (alive.length <= 1) {
      window.isGameOver = true;
      const winner = alive[0] || window.players[0];
      PLAY_SFX('playWin');
      Lux()?.setPlayerMood?.(winner, 'happy_cash', 6000);
      if (World.spawnFireworks) World.spawnFireworks(6);
      const winTitle = (window.MonoCities && window.MonoCities.getActive().winnerTitle) || 'SULTAN KOTA KUDUS! 🏆';
      document.getElementById('mono-winner-emoji').textContent = winner.char.emoji;
      document.getElementById('mono-winner-name').textContent = `${winner.name} — ${winTitle}`;
      document.getElementById('mono-winner-money').textContent = `Total Uang Tunai: ${formatRp(winner.money)}`;
      document.getElementById('mono-win-modal').classList.remove('hidden');
      logActivity(`🏆 ${winner.name} bertahan terakhir & JUARA!`);
    } else {
      const infoText = releasedCount > 0
        ? `${releasedCount} properti jadi BEBAS & bisa dibeli lagi! (${alive.length} pemain tersisa)`
        : `Permainan lanjut! (${alive.length} pemain tersisa)`;
      showActionBanner(`💀 ${player.name} BANGKRUT!`, infoText, 'from-slate-800 to-rose-700');
      logActivity(`💀 ${player.name} BANGKRUT — ${infoText}`);
    }

    updateMonoHUD();
  }

  async function requestRollTurn() {
    if (window.isAnimating || window.isGameOver || pendingBuyTileId !== null) return;
    const player = window.players[window.currentPlayerIdx];
    if (!player || player.bankrupt) return;
    if (!Mabar.canControlPlayer(player) && !Mabar.canDriveBot(player)) return;

    let jailChoice = null;
    if (player.inJail) {
      jailChoice = await askJailChoiceLocal(player);
    }
    const d1 = Math.floor(Math.random() * 6) + 1;
    const d2 = Math.floor(Math.random() * 6) + 1;
    dispatchOrRun({ type: 'roll', d1, d2, jailChoice });
  }

  function requestEndTurn() {
    if (window.isAnimating || window.isGameOver || pendingBuyTileId !== null) return;
    const cur = window.players[window.currentPlayerIdx];
    if (!cur) return;
    if (cur.bankrupt) {
      if (Mabar.isHost() || !Mabar.isActive()) dispatchOrRun({ type: 'end' });
      return;
    }
    if (!Mabar.canControlPlayer(cur) && !Mabar.canDriveBot(cur)) return;
    if (cur.money < 0) { window.showToast('⚠️ Uang masih minus! Buka Properti untuk jual/gadai/bangkrut!'); return; }
    dispatchOrRun({ type: 'end' });
  }

  function scheduleBotIfNeeded() {
    clearTimeout(botTimer);
    if (window.isGameOver || window.isAnimating || pendingBuyTileId !== null) return;
    const p = window.players[window.currentPlayerIdx];
    if (!p) return;

    if (p.bankrupt) {
      if (!Mabar.isActive() || Mabar.isHost()) {
        botTimer = setTimeout(() => dispatchOrRun({ type: 'end' }), 350);
      }
      return;
    }

    if (!Mabar.canDriveBot(p)) return;

    if (!hasRolledThisTurn || extraTurnPending) {
      botTimer = setTimeout(() => requestRollTurn(), P(1550, 780));
    } else {
      botTimer = setTimeout(() => {
        botManageProperties(p);
        setTimeout(() => requestEndTurn(), P(760, 360));
      }, P(1400, 680));
    }
  }

  function returnToSetup() {
    PLAY_SFX('playClick'); clearTimeout(botTimer);
    Lux()?.clearAllMoods?.();
    let rejoinedCode = '';
    if (Mabar.isActive()) {
      rejoinedCode = Mabar.getRoomCode();
      Mabar.leaveRoom(true, true, !window.isGameOver);
    }
    document.body.classList.add('in-setup');
    document.getElementById('mono-hud').classList.add('hidden');
    document.getElementById('mono-action-modal').classList.add('hidden');
    document.getElementById('mono-win-modal').classList.add('hidden');
    document.getElementById('mono-props-modal').classList.add('hidden');
    document.getElementById('mono-dice-pill')?.classList.add('hidden');
    document.getElementById('mono-setup-modal').classList.remove('hidden');
    World.setPovVignette(false);
    World.resetCamera(); renderMonoSetupUI();

    if (rejoinedCode && !window.isGameOver) {
      const inp = document.getElementById('mm-join-code');
      if (inp) inp.value = rejoinedCode;
      switchSetupTab('mabar');
      window.showToast?.(`Room ${rejoinedCode} masih aktif! Salah pencet? Langsung klik Masuk Room!`);
    }
  }

  window.addEventListener('load', () => {
    World.init(document.getElementById('mono-canvas'), showTileInspectModal);
    Chars.bindPickerControls();
    initDefaultChars();
    applyCitySelection(setupCity, false);
    renderMonoSetupUI();
    setTimeout(() => { initDefaultChars(); renderMonoSetupUI(); }, 350);

    Mabar.init({
      onArenaSync: (arId, cash, bShape, cityId) => {
        setupArena = arId; setupStartCash = cash || 1500000;
        setupBoardShape = bShape || 'klasik';
        if (cityId && window.MonoCities) {
          applyCitySelection(cityId, false);
        }
        World.setBoardShape(setupBoardShape);
        World.applyArena(setupArena); renderMonoSetupUI();
      },
      onGameStart: (session) => startGame(session),
      onAction: (act, actId) => executeSyncedAction(act, actId),
      onPlayersChange: () => { updateMonoHUD(); scheduleBotIfNeeded(); }
    });

    document.querySelectorAll('.mono-tab-btn').forEach(b => {
      b.onclick = () => switchSetupTab(b.dataset.tab);
    });

    const fotoInp = document.getElementById('mono-foto-input');
    if (fotoInp) {
      fotoInp.onchange = async (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file || uploadTargetTileId === null) return;
        try {
          window.showToast?.('⏳ Mengompres foto agar ringan...');
          const dataUrl = await compressTilePhoto(file, 320, 200, 0.72);
          const map = loadCustomTileImgs();
          map[uploadTargetTileId] = dataUrl;
          if (saveCustomTileImgs(map)) {
            World.applyArena(setupArena);
            renderFotoSetupUI();
            const kb = Math.round((dataUrl.length * 0.75) / 1024);
            const tName = TILES[uploadTargetTileId]?.short || 'Lokasi';
            window.showToast?.(`✅ Foto ${tName} terpasang (${kb} KB)!`);
          }
        } catch (err) {
          window.showToast?.('⚠️ Gagal memproses foto: ' + err.message);
        }
      };
    }

    const fotoResetBtn = document.getElementById('btn-mono-foto-reset');
    if (fotoResetBtn) {
      fotoResetBtn.onclick = () => {
        PLAY_SFX('playClick');
        localStorage.removeItem(getFotoStoreKey());
        World.applyArena(setupArena);
        renderFotoSetupUI();
        window.showToast?.('🗑️ Semua foto custom direset ke bawaan.');
      };
    }

    document.getElementById('btn-mono-peek').onclick = enterPeekArena;
    document.getElementById('btn-mpeek-close').onclick = exitPeekArena;
    document.getElementById('btn-mpeek-prev').onclick = () => {
      PLAY_SFX('playClick');
      const idx = (ARENA_KEYS.indexOf(setupArena) - 1 + ARENA_KEYS.length) % ARENA_KEYS.length;
      setupArena = ARENA_KEYS[idx]; World.applyArena(setupArena); updatePeekBarUI();
    };
    document.getElementById('btn-mpeek-next').onclick = () => {
      PLAY_SFX('playClick');
      const idx = (ARENA_KEYS.indexOf(setupArena) + 1) % ARENA_KEYS.length;
      setupArena = ARENA_KEYS[idx]; World.applyArena(setupArena); updatePeekBarUI();
    };

    const openOnlineCharPick = () => Chars.openPicker(0, myOnlineProfile.charIndex, myOnlineProfile.evolved, (idx, evo) => {
      myOnlineProfile.charIndex = idx; myOnlineProfile.evolved = evo;
      const ch = Chars.getAll()[idx];
      if (ch && ch.defaultName) myOnlineProfile.name = ch.defaultName;
      renderMabarProfileCard();
      Mabar.syncMyProfile(myOnlineProfile);
    });
    document.getElementById('mm-my-avatar').onclick = openOnlineCharPick;
    document.getElementById('btn-mm-pick').onclick = openOnlineCharPick;
    document.getElementById('mm-my-name').oninput = (e) => {
      myOnlineProfile.name = e.target.value;
      Mabar.syncMyProfile(myOnlineProfile);
    };
    document.getElementById('btn-mm-host').onclick = () => { PLAY_SFX('playClick'); Mabar.hostRoom(myOnlineProfile, setupArena, setupStartCash, null, setupBoardShape, setupCity); };
    document.getElementById('btn-mm-join').onclick = () => { PLAY_SFX('playClick'); Mabar.joinRoom(document.getElementById('mm-join-code').value, myOnlineProfile); };
    document.getElementById('btn-mm-leave').onclick = () => { PLAY_SFX('playClick'); Mabar.leaveRoom(false); };
    document.getElementById('btn-mm-addbot').onclick = () => { PLAY_SFX('playClick'); Mabar.addBotToLobby(); };
    document.getElementById('btn-mm-start').onclick = () => { PLAY_SFX('playClick'); Mabar.startOnlineMatch(); };
    document.getElementById('btn-mm-wa').onclick = () => { PLAY_SFX('playClick'); Mabar.shareToWA(); };
    document.getElementById('btn-mm-copy').onclick = () => {
      PLAY_SFX('playClick');
      navigator.clipboard?.writeText(Mabar.getRoomCode()).catch(() => {});
      window.showToast(`📋 Kode ${Mabar.getRoomCode()} disalin!`);
    };

    document.getElementById('btn-mono-chat').onclick = () => {
      PLAY_SFX('playClick');
      document.getElementById('mono-chat-panel').classList.toggle('hidden');
      Mabar.clearUnread();
    };
    document.getElementById('btn-mono-chat-close').onclick = () => {
      PLAY_SFX('playClick'); document.getElementById('mono-chat-panel').classList.add('hidden');
    };
    document.getElementById('mono-chat-form').onsubmit = (e) => {
      e.preventDefault();
      const inp = document.getElementById('mono-chat-input');
      Mabar.sendChat(inp.value, myOnlineProfile.name);
      inp.value = '';
    };
    document.getElementById('mono-log-pill')?.addEventListener('click', showLogHistoryModal);

    const urlRoom = new URLSearchParams(window.location.search).get('room');
    const joinInp = document.getElementById('mm-join-code');
    if (urlRoom && urlRoom.trim().length >= 4) {
      const cleanCode = urlRoom.trim().toUpperCase().slice(0, 5);
      if (joinInp) joinInp.value = cleanCode;
      switchSetupTab('mabar');
      Mabar.joinRoom(cleanCode, myOnlineProfile);
    } else if (typeof Mabar.tryRestoreSession === 'function') {
      Mabar.tryRestoreSession(myOnlineProfile, setupArena, setupStartCash, () => switchSetupTab('mabar'), setupBoardShape, setupCity);
      const lastCode = typeof Mabar.getLastRoomCode === 'function' ? Mabar.getLastRoomCode() : '';
      if (joinInp && !joinInp.value && lastCode) joinInp.value = lastCode;
    }

    document.getElementById('btn-mono-start').onclick = () => startGame(null);
    document.getElementById('btn-mono-roll').onclick = requestRollTurn;
    document.getElementById('btn-mono-end').onclick = () => { PLAY_SFX('playClick'); requestEndTurn(); };
    document.getElementById('btn-mono-props').onclick = () => {
      const p = window.players[window.currentPlayerIdx];
      if (!p || !Mabar.canControlPlayer(p)) return;
      PLAY_SFX('playClick'); renderPropertyModal(p);
      document.getElementById('mono-props-modal').classList.remove('hidden');
    };
    document.getElementById('btn-mono-props-close').onclick = () => { PLAY_SFX('playClick'); document.getElementById('mono-props-modal').classList.add('hidden'); updateMonoHUD(); };
    document.getElementById('btn-mono-home').onclick = returnToSetup;
    document.getElementById('btn-mono-replay').onclick = () => Mabar.isActive() ? returnToSetup() : startGame(null);
    document.getElementById('btn-mono-resetcam').onclick = () => { PLAY_SFX('playClick'); World.resetCamera(); };

    const togglePlBtn = document.getElementById('btn-mono-toggle-players');
    if (togglePlBtn) {
      togglePlBtn.onclick = () => {
        PLAY_SFX('playClick');
        const wrap = document.getElementById('hud-players-wrap');
        if (!wrap) return;
        const hidden = wrap.classList.toggle('hidden');
        togglePlBtn.textContent = hidden ? '👥 Skor' : '👥 Sembunyikan';
      };
    }

    async function enterLandscapeMode() {
      PLAY_SFX('playClick');
      const docEl = document.documentElement;
      try {
        if (document.fullscreenElement || document.webkitFullscreenElement) {
          if (document.exitFullscreen) await document.exitFullscreen();
          else if (document.webkitExitFullscreen) await document.webkitExitFullscreen();
          try { screen.orientation?.unlock?.(); } catch (e) {}
          window.showToast?.('📱 Keluar dari Mode Layar Penuh.');
          return;
        }
        if (docEl.requestFullscreen) await docEl.requestFullscreen();
        else if (docEl.webkitRequestFullscreen) await docEl.webkitRequestFullscreen();
        if (screen.orientation && screen.orientation.lock) {
          await screen.orientation.lock('landscape');
          window.showToast?.('📱 Mode Layar Penuh & Landscape aktif!');
        } else {
          window.showToast?.('📱 Putar HP ke posisi miring (Landscape) ya!');
        }
      } catch (e) {
        window.showToast?.('📱 Aktifkan Rotasi Otomatis lalu miringkan HP ke Landscape!');
      }
      document.getElementById('mono-rotate-hint')?.classList.add('dismissed');
    }

    document.getElementById('btn-mono-landscape')?.addEventListener('click', enterLandscapeMode);
    document.getElementById('btn-mono-rotate-now')?.addEventListener('click', enterLandscapeMode);
    document.getElementById('btn-mono-rotate-close')?.addEventListener('click', () => {
      PLAY_SFX('playClick');
      document.getElementById('mono-rotate-hint')?.classList.add('dismissed');
    });

    document.getElementById('btn-mono-perf').onclick = () => {
      PLAY_SFX('playClick');
      const light = World.togglePerf();
      window.showToast(light ? '⚡ Mode Ringan (Tajam & Adem di HP!)' : '✨ Mode HD Penuh (Bayangan Aktif!)');
    };
    document.getElementById('btn-mono-sound').onclick = (e) => {
      if (typeof sfx !== 'undefined' && sfx) { sfx.muted = !sfx.muted; e.currentTarget.textContent = sfx.muted ? '🔇' : '🔊'; if (!sfx.muted) PLAY_SFX('playClick'); }
    };

    const CAM_MODES = ['santai', 'pov', 'papan'];
    document.getElementById('btn-mono-cam').onclick = (e) => {
      PLAY_SFX('playClick');
      const curM = World.getCamMode();
      const next = CAM_MODES[(CAM_MODES.indexOf(curM) + 1) % CAM_MODES.length];
      World.setCamMode(next);
      e.currentTarget.textContent = next === 'pov' ? '🏎️' : (next === 'papan' ? '🗺️' : '🎥');
      e.currentTarget.className = next === 'pov'
        ? 'btn-juicy bg-gradient-to-b from-orange-400 to-red-500 text-white text-sm font-black w-9 h-9 rounded-xl border-2 border-white shadow flex items-center justify-center'
        : (next === 'papan'
          ? 'btn-juicy bg-indigo-600 text-white text-sm font-black w-9 h-9 rounded-xl border-2 border-white shadow flex items-center justify-center'
          : 'btn-juicy bg-sky-600 text-white text-sm font-black w-9 h-9 rounded-xl border-2 border-white shadow flex items-center justify-center');
      const labels = {
        santai: '🎥 Kamera Santai — Halus & Nyaman!',
        pov:    '🏎️ Kamera POV Balap — Ikuti di Belakang Karakter!',
        papan:  '🗺️ Kamera Papan Penuh — Lihat Semua Kota!'
      };
      window.showToast(labels[next]);
    };
  });
})();
