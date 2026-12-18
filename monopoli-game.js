// =========================================================================
// MONOPOLI-GAME.JS — ATURAN LENGKAP MONOPOLI INDONESIA + BOT AI + 3D PICKER
// =========================================================================
window.players = [];
window.currentPlayerIdx = 0;
window.isCharPickerOpen = false;
window.previewMesh = null;
window.isBattleVSActive = false;

(function () {
  const PLAY_SFX = (fn, ...args) => {
    try { if (window.sfx && typeof window.sfx[fn] === 'function') window.sfx[fn](...args); } catch (e) {}
  };

  let setupCount = 4;
  let setupStartCash = 1500000;
  let setupArena = 'nusantara';
  let setupConfigs = [
    { name: 'Pemain 1', charIndex: 0, isBot: false },
    { name: 'Bot 2',    charIndex: 1, isBot: true },
    { name: 'Bot 3',    charIndex: 2, isBot: true },
    { name: 'Bot 4',    charIndex: 3, isBot: true }
  ];

  let tileOwnership = []; // { ownerId: number|null, houses: 0..5, mortgaged: false }
  let parkingPot = 100000;
  let danaDeck = [];
  let kesDeck = [];
  let isAnimating = false;
  let isGameOver = false;
  let hasRolledThisTurn = false;
  let extraTurnPending = false;
  let doublesStreak = 0;
  let lastDiceSum = 7;
  let botTimer = null;

  // Picker 3D
  let pickerSlot = 0;
  let pickerCharIdx = 0;
  let pScene = null, pCam = null, pRend = null;

  function getCharsSafe() {
    if (typeof CHARACTERS !== 'undefined' && Array.isArray(CHARACTERS) && CHARACTERS.length) return CHARACTERS;
    return [
      { id: 'p1', defaultName: 'Merah', label: 'Bidak Merah', emoji: '🔴', hex: 0xef4444, bg: 'bg-red-500' },
      { id: 'p2', defaultName: 'Biru',  label: 'Bidak Biru',  emoji: '🔵', hex: 0x2563eb, bg: 'bg-blue-500' },
      { id: 'p3', defaultName: 'Hijau', label: 'Bidak Hijau', emoji: '🟢', hex: 0x16a34a, bg: 'bg-green-500' },
      { id: 'p4', defaultName: 'Kuning',label: 'Bidak Kuning',emoji: '🟡', hex: 0xeab308, bg: 'bg-amber-500' }
    ];
  }

  function createPawnMesh(charData) {
    if (typeof createCuteCharacterMesh === 'function') {
      const m = createCuteCharacterMesh(charData, false, MonoWorld.getEnvMap());
      m.scale.setScalar(0.86);
      return m;
    }
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: charData.hex || 0xef4444, roughness: 0.3 });
    const body = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.85, 16), mat); body.position.y = 0.42;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12), mat); head.position.y = 0.92;
    g.add(body, head);
    return g;
  }

  function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  const sleep = (ms) => new Promise(r => setTimeout(r, ms));

  function showToast(msg) {
    const el = document.getElementById('mono-toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.add('hidden'), 2600);
  }

  function logActivity(msg) {
    const el = document.getElementById('mono-log-pill');
    if (el) el.textContent = msg;
  }

  // =========================================================================
  // SETUP UI & PICKER KARAKTER 3D
  // =========================================================================
  function initDefaultSetupChars() {
    const chars = getCharsSafe();
    const picks = [chars.length - 5 >= 0 ? chars.length - 5 : 0, 30, 25, 40].map((v, i) => Math.min(chars.length - 1, Math.max(0, v < 0 ? i : v)));
    setupConfigs.forEach((cfg, i) => {
      cfg.charIndex = picks[i] % chars.length;
      if (i > 0) cfg.name = chars[cfg.charIndex].defaultName || `Bot ${i + 1}`;
      else cfg.name = chars[cfg.charIndex].defaultName || 'Pemain 1';
    });
  }

  function renderSetupUI() {
    const chars = getCharsSafe();
    // Jumlah pemain
    const cntBox = document.getElementById('mono-count-btns');
    cntBox.innerHTML = '';
    [2, 3, 4].forEach(n => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `btn-juicy py-2 rounded-xl font-display font-bold text-sm border-2 ${
        setupCount === n ? 'bg-sky-500 text-white border-white ring-2 ring-sky-300' : 'bg-white text-slate-700 border-slate-200'
      }`;
      b.textContent = `${n} Pemain`;
      b.onclick = () => { PLAY_SFX('playClick'); setupCount = n; renderSetupUI(); };
      cntBox.appendChild(b);
    });

    // Modal awal
    const cashBox = document.getElementById('mono-cash-btns');
    cashBox.innerHTML = '';
    [1500000, 2000000, 3000000].forEach(val => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `btn-juicy py-1.5 rounded-xl font-bold text-xs border-2 ${
        setupStartCash === val ? 'bg-emerald-500 text-white border-white' : 'bg-white text-slate-700 border-slate-200'
      }`;
      b.textContent = window.formatRpShort(val);
      b.onclick = () => { PLAY_SFX('playClick'); setupStartCash = val; renderSetupUI(); };
      cashBox.appendChild(b);
    });

    // Tema Arena 3D
    const arenaBox = document.getElementById('mono-arena-btns');
    arenaBox.innerHTML = '';
    Object.values(window.MONO_ARENAS).forEach(ar => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `btn-juicy p-2 rounded-xl font-bold text-xs text-white border-2 bg-gradient-to-r ${ar.cardBg} ${
        setupArena === ar.id ? 'border-amber-300 ring-2 ring-amber-400 scale-[1.02]' : 'border-white/60 opacity-85'
      }`;
      b.textContent = `${ar.icon} ${ar.name}`;
      b.onclick = () => {
        PLAY_SFX('playClick');
        setupArena = ar.id;
        MonoWorld.applyArena(ar.id);
        renderSetupUI();
      };
      arenaBox.appendChild(b);
    });

    // Daftar Pemain
    const pBox = document.getElementById('mono-players-setup');
    pBox.innerHTML = '';
    for (let i = 0; i < setupCount; i++) {
      const cfg = setupConfigs[i];
      const ch = chars[cfg.charIndex] || chars[0];
      const row = document.createElement('div');
      row.className = 'flex items-center gap-2 p-2 rounded-2xl bg-slate-50 border-2 border-slate-200';
      row.innerHTML = `
        <button type="button" data-pick="${i}" class="btn-juicy ${ch.bg || 'bg-sky-500'} w-11 h-11 rounded-xl flex items-center justify-center text-2xl border-2 border-white shrink-0">${ch.emoji}</button>
        <div class="flex-1 min-w-0">
          <input type="text" maxlength="14" value="${cfg.name}" data-name="${i}" class="w-full font-extrabold text-sm text-slate-900 bg-white border border-slate-300 rounded-lg px-2 py-1 outline-none" />
          <div class="text-[10px] font-bold text-slate-500 truncate mt-0.5">${ch.label}</div>
        </div>
        <button type="button" data-bot="${i}" class="btn-juicy px-2.5 py-1.5 rounded-xl font-black text-[11px] border-2 ${
          cfg.isBot ? 'bg-indigo-600 text-white border-indigo-300' : 'bg-emerald-100 text-emerald-900 border-emerald-300'
        }">${cfg.isBot ? '🤖 Bot' : '👤 Orang'}</button>
      `;
      row.querySelector(`[data-pick="${i}"]`).onclick = () => openCharPicker(i);
      row.querySelector(`[data-name="${i}"]`).oninput = (e) => { cfg.name = e.target.value; };
      row.querySelector(`[data-bot="${i}"]`).onclick = () => {
        PLAY_SFX('playClick');
        cfg.isBot = !cfg.isBot;
        renderSetupUI();
      };
      pBox.appendChild(row);
    }
  }

  function initPicker3D() {
    if (pRend) return;
    const canvas = document.getElementById('mono-picker-canvas');
    pScene = new THREE.Scene();
    pCam = new THREE.PerspectiveCamera(40, 1.8, 0.1, 30);
    pCam.position.set(0, 1.35, 3.3);
    pCam.lookAt(0, 0.7, 0);
    pRend = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    pRend.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    pScene.add(new THREE.AmbientLight(0xffffff, 0.7));
    const dl = new THREE.DirectionalLight(0xfffbeb, 0.9); dl.position.set(3, 6, 5); pScene.add(dl);

    function pLoop() {
      requestAnimationFrame(pLoop);
      if (window.isCharPickerOpen && window.previewMesh) {
        window.previewMesh.rotation.y += 0.02;
        pRend.render(pScene, pCam);
      }
    }
    pLoop();
  }

  function updatePickerDisplay() {
    const chars = getCharsSafe();
    const ch = chars[pickerCharIdx] || chars[0];
    initPicker3D();
    const rect = document.getElementById('mono-picker-canvas').parentElement.getBoundingClientRect();
    if (rect.width > 0) {
      pRend.setSize(rect.width, rect.height, false);
      pCam.aspect = rect.width / rect.height;
      pCam.updateProjectionMatrix();
    }
    if (window.previewMesh) pScene.remove(window.previewMesh);
    window.previewMesh = createPawnMesh(ch);
    window.previewMesh.scale.setScalar(1.05);
    pScene.add(window.previewMesh);

    document.getElementById('mono-picker-name').textContent = `${ch.emoji} ${ch.label}`;
    document.getElementById('mono-picker-count').textContent = `${pickerCharIdx + 1} / ${chars.length}`;
  }

  function openCharPicker(slotIdx) {
    PLAY_SFX('playClick');
    pickerSlot = slotIdx;
    pickerCharIdx = setupConfigs[slotIdx].charIndex;
    window.isCharPickerOpen = true;
    document.getElementById('mono-picker-modal').classList.remove('hidden');
    requestAnimationFrame(updatePickerDisplay);
  }

  // =========================================================================
  // LOGIKA MONOPOLI INDONESIA
  // =========================================================================
  function countOwnedByType(playerId, type) {
    return window.MONO_TILES.filter(t => t.type === type && tileOwnership[t.id].ownerId === playerId && !tileOwnership[t.id].mortgaged).length;
  }

  function ownsFullGroup(playerId, groupKey) {
    const g = window.MONO_GROUPS[groupKey];
    if (!g) return false;
    return g.tiles.every(tid => tileOwnership[tid].ownerId === playerId && !tileOwnership[tid].mortgaged);
  }

  function calculateRent(tileIdx, diceSum) {
    const tile = window.MONO_TILES[tileIdx];
    const st = tileOwnership[tileIdx];
    if (!st || st.ownerId === null || st.mortgaged) return 0;

    if (tile.type === 'city') {
      if (st.houses > 0) return tile.rent[Math.min(5, st.houses)];
      const mult = ownsFullGroup(st.ownerId, tile.group) ? 2 : 1;
      return tile.rent[0] * mult;
    }
    if (tile.type === 'transport') {
      const cnt = countOwnedByType(st.ownerId, 'transport');
      return [0, 25000, 50000, 100000, 200000][Math.min(4, cnt)];
    }
    if (tile.type === 'utility') {
      const cnt = countOwnedByType(st.ownerId, 'utility');
      return diceSum * (cnt >= 2 ? 10000 : 4000);
    }
    return 0;
  }

  function countPlayerBuildings(playerId) {
    let houses = 0, hotels = 0;
    tileOwnership.forEach(st => {
      if (st.ownerId === playerId) {
        if (st.houses >= 5) hotels++;
        else houses += st.houses;
      }
    });
    return { houses, hotels };
  }

  function getTotalLiquidationValue(playerId) {
    let val = 0;
    window.MONO_TILES.forEach(t => {
      const st = tileOwnership[t.id];
      if (st.ownerId !== playerId) return;
      if (st.houses > 0 && t.group) {
        val += st.houses * Math.round(window.MONO_GROUPS[t.group].houseCost * 0.5);
      }
      if (!st.mortgaged && t.price) {
        val += Math.round(t.price * 0.5);
      }
    });
    return val;
  }

  function adjustMoney(player, delta, reason = '') {
    player.money += delta;
    if (delta > 0 && player.mesh) MonoWorld.spawnCoinBurst(player.mesh.position, 0x22c55e, 14);
    if (delta < 0 && player.mesh) MonoWorld.spawnCoinBurst(player.mesh.position, 0xef4444, 10);
    if (reason) logActivity(`${player.name}: ${delta >= 0 ? '+' : ''}${window.formatRpShort(delta)} (${reason})`);
    updateHUD();
  }

  function startGame() {
    PLAY_SFX('playClick');
    clearTimeout(botTimer);
    document.body.classList.remove('in-setup');
    document.getElementById('mono-setup-modal').classList.add('hidden');
    document.getElementById('mono-win-modal').classList.add('hidden');
    document.getElementById('mono-hud').classList.remove('hidden');

    window.players.forEach(p => { if (p.mesh) MonoWorld.removeMesh(p.mesh); });
    window.players = [];
    MonoWorld.applyArena(setupArena);

    tileOwnership = window.MONO_TILES.map(() => ({ ownerId: null, houses: 0, mortgaged: false }));
    parkingPot = 100000;
    danaDeck = shuffle(window.DANA_UMUM_CARDS);
    kesDeck = shuffle(window.KESEMPATAN_CARDS);
    isAnimating = false;
    isGameOver = false;
    hasRolledThisTurn = false;
    extraTurnPending = false;
    doublesStreak = 0;
    window.currentPlayerIdx = 0;

    const chars = getCharsSafe();
    for (let i = 0; i < setupCount; i++) {
      const cfg = setupConfigs[i];
      const ch = chars[cfg.charIndex] || chars[0];
      const mesh = createPawnMesh(ch);
      const pos = MonoWorld.getPlayerTilePos(0, i);
      mesh.position.copy(pos);
      MonoWorld.addMesh(mesh);

      window.players.push({
        id: i,
        name: (cfg.name || '').trim() || `Pemain ${i + 1}`,
        char: ch,
        color: window.PLAYER_COLORS[i],
        colorHex: window.PLAYER_COLOR_HEX[i],
        isBot: !!cfg.isBot,
        tile: 0,
        money: setupStartCash,
        inJail: false,
        jailTurns: 0,
        jailFreeCards: 0,
        bankrupt: false,
        mesh,
        _moving: false
      });
    }

    logActivity('🏁 Permainan Monopoli Indonesia Dimulai!');
    updateHUD();
    MonoWorld.focusOnPos(window.players[0].mesh.position, false);
    scheduleBotIfNeeded();
  }

  function updateHUD() {
    const cur = window.players[window.currentPlayerIdx];
    if (!cur) return;

    document.getElementById('hud-parking-pot').textContent = `🅿️ Dana Parkir: ${window.formatRpShort(parkingPot)}`;
    document.getElementById('hud-cur-avatar').textContent = cur.char.emoji;
    document.getElementById('hud-cur-name').textContent = `${cur.isBot ? '🤖 ' : ''}${cur.name}${cur.inJail ? ' 🚔' : ''}`;
    document.getElementById('hud-cur-money').textContent = window.formatRp(cur.money);
    document.getElementById('hud-cur-tile').textContent = `📍 ${window.MONO_TILES[cur.tile].name}`;

    const listEl = document.getElementById('hud-players-bar');
    listEl.innerHTML = '';
    window.players.forEach((p, idx) => {
      const active = idx === window.currentPlayerIdx;
      const ownedCount = tileOwnership.filter(s => s.ownerId === p.id).length;
      const div = document.createElement('div');
      div.className = `px-2.5 py-1.5 rounded-xl border-2 text-xs font-extrabold flex items-center justify-between gap-2 transition ${
        p.bankrupt ? 'bg-slate-200/75 border-slate-300 opacity-50 line-through' :
        active ? 'bg-white border-amber-400 ring-2 ring-amber-300 shadow-md scale-[1.02]' : 'bg-white/85 border-white/70'
      }`;
      div.innerHTML = `
        <div class="flex items-center gap-1.5 min-w-0">
          <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${p.color}"></span>
          <span class="text-base leading-none">${p.char.emoji}</span>
          <span class="truncate text-slate-900">${p.name}${p.inJail ? ' 🚔' : ''}</span>
        </div>
        <div class="text-right shrink-0">
          <div class="${p.money < 0 ? 'text-rose-600' : 'text-emerald-700'} font-black">${window.formatRpShort(p.money)}</div>
          <div class="text-[9px] text-slate-500">🏠 ${ownedCount} aset</div>
        </div>
      `;
      listEl.appendChild(div);
    });

    const btnRoll = document.getElementById('btn-mono-roll');
    const btnEnd = document.getElementById('btn-mono-end');
    const btnProp = document.getElementById('btn-mono-props');
    const isHuman = !cur.isBot && !cur.bankrupt && !isGameOver;

    btnProp.disabled = isAnimating || !isHuman;
    if (!isHuman || isAnimating) {
      btnRoll.disabled = true;
      btnRoll.classList.remove('hidden');
      btnEnd.classList.add('hidden');
      btnRoll.textContent = cur.isBot ? `🤖 Giliran ${cur.name}...` : '⏳ Berjalan...';
    } else if (!hasRolledThisTurn || extraTurnPending) {
      btnRoll.disabled = false;
      btnRoll.classList.remove('hidden');
      btnEnd.classList.add('hidden');
      btnRoll.textContent = cur.inJail
        ? '🚔 Aksi Penjara!'
        : (extraTurnPending ? '🌟 LEMPAR LAGI (KEMBAR)!' : '🎲 LEMPAR 2 DADU!');
    } else {
      btnRoll.classList.add('hidden');
      btnEnd.classList.remove('hidden');
      btnEnd.disabled = cur.money < 0;
      btnEnd.textContent = cur.money < 0 ? '⚠️ Lunasi Utang di Properti!' : '✅ SELESAI GILIRAN';
    }
  }

  // Animasi Bidak Berjalan Petak demi Petak
  async function movePlayerSteps(player, steps) {
    const dir = steps >= 0 ? 1 : -1;
    const count = Math.abs(steps);
    player._moving = true;

    for (let s = 0; s < count; s++) {
      const nextTile = (player.tile + dir + 40) % 40;
      const startPos = player.mesh.position.clone();
      const endPos = MonoWorld.getPlayerTilePos(nextTile, player.id);
      const dx = endPos.x - startPos.x, dz = endPos.z - startPos.z;
      const yaw = Math.atan2(dx, dz);

      PLAY_SFX('playHop');
      await new Promise(resolve => {
        const dur = 230;
        let t0 = null;
        function frame(now) {
          if (t0 === null) t0 = now;
          const t = Math.min(1, (now - t0) / dur);
          player.mesh.position.lerpVectors(startPos, endPos, t);
          player.mesh.position.y = endPos.y + Math.sin(t * Math.PI) * 0.65;
          player.mesh.rotation.y = yaw;
          if (t < 1) requestAnimationFrame(frame);
          else { player.mesh.position.copy(endPos); resolve(); }
        }
        requestAnimationFrame(frame);
      });

      player.tile = nextTile;
      MonoWorld.focusOnPos(endPos, true);

      if (dir > 0 && nextTile === 0) {
        PLAY_SFX('playBonusSix');
        adjustMoney(player, 200000, 'Lewat START');
        showToast(`🏁 ${player.name} lewat START! Dapat gaji Rp 200.000!`);
      }
    }
    player._moving = false;
  }

  async function movePlayerDirectTo(player, targetTile, collectStart = true) {
    const dist = (targetTile - player.tile + 40) % 40;
    if (collectStart && dist > 0) {
      await movePlayerSteps(player, dist);
    } else {
      player.tile = targetTile;
      const endPos = MonoWorld.getPlayerTilePos(targetTile, player.id);
      player.mesh.position.copy(endPos);
      MonoWorld.focusOnPos(endPos, true);
    }
  }

  async function sendToJail(player) {
    PLAY_SFX('playStartled');
    player.inJail = true;
    player.jailTurns = 0;
    extraTurnPending = false;
    doublesStreak = 0;
    player.tile = 10;
    player.mesh.position.copy(MonoWorld.getPlayerTilePos(10, player.id));
    MonoWorld.focusOnPos(player.mesh.position, true);
    showToast(`🚔 ${player.name} MASUK PENJARA!`);
    logActivity(`🚔 ${player.name} masuk Penjara!`);
    updateHUD();
    await sleep(900);
  }

  // =========================================================================
  // MODAL AKSI (PENJARA, BELI PROPERTI, KARTU DANA UMUM / KESEMPATAN)
  // =========================================================================
  function askJailChoice(player) {
    return new Promise(resolve => {
      if (player.isBot) {
        if (player.jailFreeCards > 0) return resolve('card');
        if (player.money >= 250000) return resolve('pay');
        return resolve('roll');
      }
      const m = document.getElementById('mono-action-modal');
      const card = document.getElementById('mono-action-card');
      card.innerHTML = `
        <div class="text-center">
          <div class="text-5xl mb-1">🚔</div>
          <h3 class="font-display font-bold text-xl text-slate-900">Di Dalam Penjara</h3>
          <p class="text-xs font-bold text-slate-600 mt-1">Percobaan ke-${player.jailTurns + 1} dari 3. Pilih cara keluar:</p>
        </div>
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
      const cBtn = card.querySelector('#j-card');
      if (cBtn) cBtn.onclick = () => done('card');
    });
  }

  function askBuyProperty(player, tile) {
    return new Promise(resolve => {
      if (player.isBot) {
        const shouldBuy = player.money >= tile.price + 120000 || (player.money >= tile.price && tile.price <= 200000);
        return setTimeout(() => resolve(shouldBuy), 550);
      }
      const grp = tile.group ? window.MONO_GROUPS[tile.group] : null;
      const headBg = grp ? grp.color : '#334155';
      const rentInfo = tile.type === 'city'
        ? `<div class="grid grid-cols-2 gap-1 text-[11px] bg-slate-50 p-2 rounded-xl border mt-2 text-left font-bold text-slate-700">
            <div>Sewa Tanah:</div><div class="text-right">${window.formatRpShort(tile.rent[0])}</div>
            <div>1 Komplek Penuh:</div><div class="text-right">${window.formatRpShort(tile.rent[0] * 2)}</div>
            <div>1 Rumah 🏠:</div><div class="text-right">${window.formatRpShort(tile.rent[1])}</div>
            <div>4 Rumah 🏠:</div><div class="text-right">${window.formatRpShort(tile.rent[4])}</div>
            <div>Hotel 🏨:</div><div class="text-right text-rose-600">${window.formatRpShort(tile.rent[5])}</div>
            <div>Harga 1 Rumah:</div><div class="text-right text-emerald-700">${window.formatRpShort(grp.houseCost)}</div>
          </div>`
        : (tile.type === 'transport'
          ? `<div class="text-xs font-bold text-slate-600 mt-2 bg-slate-50 p-2 rounded-xl border">Sewa: 25rb (1), 50rb (2), 100rb (3), 200rb (4 Stasiun/Bandara).</div>`
          : `<div class="text-xs font-bold text-slate-600 mt-2 bg-slate-50 p-2 rounded-xl border">Sewa: 4× angka dadu (1 Perusahaan) atau 10× angka dadu (PLN + PDAM).</div>`);

      const canAfford = player.money >= tile.price;
      const m = document.getElementById('mono-action-modal');
      const card = document.getElementById('mono-action-card');
      card.innerHTML = `
        <div class="rounded-2xl p-3 text-white text-center shadow" style="background:${headBg}">
          <div class="text-[10px] font-black uppercase tracking-wider opacity-90">${grp ? grp.name : 'SERTIFIKAT ASET'}</div>
          <div class="font-display font-bold text-xl mt-0.5">${tile.icon ? tile.icon + ' ' : ''}${tile.name}</div>
          <div class="font-black text-base mt-0.5 bg-black/25 inline-block px-3 py-0.5 rounded-full">Harga: ${window.formatRp(tile.price)}</div>
        </div>
        ${rentInfo}
        <div class="text-[11px] font-extrabold text-center text-slate-500 mt-2">Uangmu sekarang: ${window.formatRp(player.money)}</div>
        <div class="grid grid-cols-2 gap-2 mt-3">
          <button id="b-skip" class="btn-juicy py-2.5 rounded-xl bg-slate-200 text-slate-800 font-display font-bold text-sm border-2 border-white">Lewati</button>
          <button id="b-buy" ${!canAfford ? 'disabled' : ''} class="btn-juicy py-2.5 rounded-xl bg-emerald-500 disabled:opacity-40 text-white font-display font-bold text-sm border-2 border-white">💰 BELI!</button>
        </div>
      `;
      m.classList.remove('hidden');
      const done = (v) => { PLAY_SFX('playClick'); m.classList.add('hidden'); resolve(v); };
      card.querySelector('#b-skip').onclick = () => done(false);
      card.querySelector('#b-buy').onclick = () => done(true);
    });
  }

  function showCardModal(deckType, cardObj, player) {
    return new Promise(resolve => {
      const isDana = deckType === 'dana';
      PLAY_SFX('playBonusSix');
      const m = document.getElementById('mono-action-modal');
      const card = document.getElementById('mono-action-card');
      card.innerHTML = `
        <div class="rounded-2xl p-4 text-white text-center shadow-lg ${isDana ? 'bg-gradient-to-br from-sky-500 to-blue-700' : 'bg-gradient-to-br from-amber-500 to-orange-600'}">
          <div class="text-xs font-black uppercase tracking-widest opacity-90">${isDana ? '🏛️ KARTU DANA UMUM' : '❓ KARTU KESEMPATAN'}</div>
          <div class="font-display font-bold text-2xl mt-1">${cardObj.title}</div>
          <p class="text-sm font-bold mt-2 bg-black/20 rounded-xl p-2.5 leading-snug">${cardObj.desc}</p>
        </div>
        <button id="c-ok" class="btn-juicy w-full mt-3 py-2.5 rounded-xl bg-indigo-600 text-white font-display font-bold text-base border-2 border-white">LANJUTKAN ✓</button>
      `;
      m.classList.remove('hidden');
      const done = () => { m.classList.add('hidden'); resolve(); };
      card.querySelector('#c-ok').onclick = () => { PLAY_SFX('playClick'); done(); };
      if (player.isBot) setTimeout(done, 1600);
    });
  }

  async function executeCardEffect(player, deckType) {
    const deck = deckType === 'dana' ? danaDeck : kesDeck;
    if (!deck.length) {
      if (deckType === 'dana') danaDeck = shuffle(window.DANA_UMUM_CARDS);
      else kesDeck = shuffle(window.KESEMPATAN_CARDS);
    }
    const cardObj = (deckType === 'dana' ? danaDeck : kesDeck).shift();
    await showCardModal(deckType, cardObj, player);

    if (cardObj.action === 'gain') {
      adjustMoney(player, cardObj.amount, cardObj.title);
    } else if (cardObj.action === 'pay') {
      adjustMoney(player, -cardObj.amount, cardObj.title);
      parkingPot += cardObj.amount;
      await checkBankruptcy(player, null);
    } else if (cardObj.action === 'jail_free') {
      player.jailFreeCards++;
      showToast(`🎟️ ${player.name} mendapat Kartu Bebas Penjara!`);
    } else if (cardObj.action === 'go_jail') {
      await sendToJail(player);
    } else if (cardObj.action === 'move_to') {
      await movePlayerDirectTo(player, cardObj.tile, !!cardObj.collectStart);
      if (cardObj.tile !== 0) await handleTileLanding(player);
    } else if (cardObj.action === 'move_rel') {
      await movePlayerSteps(player, cardObj.delta);
      await handleTileLanding(player);
    } else if (cardObj.action === 'collect_all') {
      let total = 0;
      for (const other of window.players) {
        if (other.id !== player.id && !other.bankrupt) {
          const pay = Math.min(other.money, cardObj.amount);
          other.money -= pay;
          total += pay;
        }
      }
      adjustMoney(player, total, cardObj.title);
    } else if (cardObj.action === 'pay_all') {
      let total = 0;
      for (const other of window.players) {
        if (other.id !== player.id && !other.bankrupt) {
          other.money += cardObj.amount;
          total += cardObj.amount;
        }
      }
      adjustMoney(player, -total, cardObj.title);
      await checkBankruptcy(player, null);
    } else if (cardObj.action === 'repairs') {
      const b = countPlayerBuildings(player.id);
      const cost = b.houses * cardObj.house + b.hotels * cardObj.hotel;
      if (cost > 0) {
        adjustMoney(player, -cost, `Perbaikan ${b.houses}🏠 ${b.hotels}🏨`);
        parkingPot += cost;
        await checkBankruptcy(player, null);
      } else {
        showToast(`✨ ${player.name} belum punya bangunan, bebas biaya perbaikan!`);
      }
    }
    updateHUD();
  }

  async function handleTileLanding(player) {
    if (player.bankrupt) return;
    const tile = window.MONO_TILES[player.tile];

    if (tile.type === 'start') {
      showToast(`🏁 ${player.name} tepat di petak START!`);
    } else if (tile.type === 'jail') {
      showToast(`👀 ${player.name} hanya berkunjung lewat Penjara.`);
    } else if (tile.type === 'parking') {
      if (parkingPot > 0) {
        const prize = parkingPot;
        parkingPot = 50000;
        PLAY_SFX('playWin');
        adjustMoney(player, prize, 'Bonus Parkir Bebas');
        showToast(`🅿️ HOKI! ${player.name} dapat Dana Parkir Bebas ${window.formatRp(prize)}!`);
      } else {
        showToast(`🅿️ ${player.name} beristirahat santai di Parkir Bebas.`);
      }
    } else if (tile.type === 'gotojail') {
      await sendToJail(player);
    } else if (tile.type === 'tax') {
      PLAY_SFX('playStartled');
      adjustMoney(player, -tile.amount, tile.name);
      parkingPot += tile.amount;
      showToast(`💸 ${player.name} bayar ${tile.name} ${window.formatRp(tile.amount)}!`);
      await checkBankruptcy(player, null);
    } else if (tile.type === 'dana' || tile.type === 'kesempatan') {
      await executeCardEffect(player, tile.type);
    } else if (tile.type === 'city' || tile.type === 'transport' || tile.type === 'utility') {
      const st = tileOwnership[tile.id];
      if (st.ownerId === null) {
        const buy = await askBuyProperty(player, tile);
        if (buy && player.money >= tile.price) {
          st.ownerId = player.id;
          st.houses = 0;
          st.mortgaged = false;
          PLAY_SFX('playBonusSix');
          adjustMoney(player, -tile.price, `Beli ${tile.name}`);
          MonoWorld.updateTileBuilding(tile.id, player.colorHex, 0, false);
          showToast(`🏡 ${player.name} membeli ${tile.name}!`);
        }
      } else if (st.ownerId !== player.id && !st.mortgaged) {
        const owner = window.players[st.ownerId];
        if (owner && !owner.bankrupt) {
          const rent = calculateRent(tile.id, lastDiceSum);
          PLAY_SFX('playGubrak');
          adjustMoney(player, -rent, `Sewa ${tile.name}`);
          adjustMoney(owner, rent, `Sewa dari ${player.name}`);
          showToast(`💸 ${player.name} bayar sewa ${window.formatRp(rent)} ke ${owner.name}!`);
          await checkBankruptcy(player, owner);
        }
      } else if (st.ownerId === player.id) {
        showToast(`🏠 ${player.name} mampir di properti sendiri (${tile.name}).`);
      }
    }
    updateHUD();
  }

  // =========================================================================
  // KELOLA PROPERTI (BANGUN RUMAH/HOTEL 3D, JUAL, GADAI & TEBUS)
  // =========================================================================
  function openPropertyModal() {
    const p = window.players[window.currentPlayerIdx];
    if (!p || p.isBot) return;
    PLAY_SFX('playClick');
    renderPropertyModalContent(p);
    document.getElementById('mono-props-modal').classList.remove('hidden');
  }

  function renderPropertyModalContent(p) {
    document.getElementById('mono-props-cash').textContent = `Uangmu: ${window.formatRp(p.money)}`;
    const list = document.getElementById('mono-props-list');
    const owned = window.MONO_TILES.filter(t => tileOwnership[t.id].ownerId === p.id);

    if (!owned.length) {
      list.innerHTML = `<div class="text-center text-sm font-bold text-slate-500 py-8">Belum punya properti. Beli kota saat mendarat di petak kosong! 🏡</div>`;
      return;
    }

    list.innerHTML = '';
    owned.forEach(tile => {
      const st = tileOwnership[tile.id];
      const grp = tile.group ? window.MONO_GROUPS[tile.group] : null;
      const isMono = tile.type === 'city' && ownsFullGroup(p.id, tile.group);
      const mortVal = Math.round(tile.price * 0.5);
      const redeemVal = Math.round(tile.price * 0.55);

      const canBuild = isMono && !st.mortgaged && st.houses < 5 && p.money >= grp.houseCost;
      const canSellHouse = st.houses > 0;
      const canMortgage = !st.mortgaged && st.houses === 0;
      const canRedeem = st.mortgaged && p.money >= redeemVal;

      const houseTag = st.mortgaged ? '🔒 DIGADAI' : (st.houses >= 5 ? '🏨 HOTEL' : (st.houses > 0 ? '🏠'.repeat(st.houses) : 'Tanah Kosong'));

      const row = document.createElement('div');
      row.className = 'p-2.5 rounded-2xl border-2 border-slate-200 bg-slate-50 flex flex-col gap-2';
      row.innerHTML = `
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-2 min-w-0">
            <span class="w-4 h-8 rounded-lg shrink-0" style="background:${grp ? grp.color : '#334155'}"></span>
            <div class="min-w-0">
              <div class="font-display font-bold text-sm text-slate-900 truncate">${tile.name}</div>
              <div class="text-[11px] font-extrabold text-slate-600">${houseTag} ${isMono ? '• ⭐ Komplek Penuh!' : ''}</div>
            </div>
          </div>
          <div class="text-right text-[11px] font-black text-sky-700 shrink-0">Sewa: ${window.formatRpShort(calculateRent(tile.id, 7))}</div>
        </div>
        <div class="flex flex-wrap gap-1.5">
          ${tile.type === 'city' ? `<button data-act="build" ${!canBuild ? 'disabled' : ''} class="btn-juicy flex-1 py-1.5 px-2 rounded-xl bg-emerald-500 disabled:opacity-35 text-white text-[11px] font-black">+ ${st.houses === 4 ? '🏨 Hotel' : '🏠 Rumah'} (${window.formatRpShort(grp.houseCost)})</button>` : ''}
          ${canSellHouse ? `<button data-act="sell" class="btn-juicy py-1.5 px-2.5 rounded-xl bg-amber-500 text-white text-[11px] font-black">- Jual (+${window.formatRpShort(grp.houseCost * 0.5)})</button>` : ''}
          ${canMortgage ? `<button data-act="mort" class="btn-juicy py-1.5 px-2.5 rounded-xl bg-slate-700 text-white text-[11px] font-black">Gadai (+${window.formatRpShort(mortVal)})</button>` : ''}
          ${st.mortgaged ? `<button data-act="redeem" ${!canRedeem ? 'disabled' : ''} class="btn-juicy py-1.5 px-2.5 rounded-xl bg-indigo-600 disabled:opacity-40 text-white text-[11px] font-black">Tebus (-${window.formatRpShort(redeemVal)})</button>` : ''}
        </div>
      `;

      const bBuild = row.querySelector('[data-act="build"]');
      if (bBuild) bBuild.onclick = () => {
        if (!canBuild) return;
        st.houses++;
        PLAY_SFX('playBonusSix');
        adjustMoney(p, -grp.houseCost, `Bangun di ${tile.name}`);
        MonoWorld.updateTileBuilding(tile.id, p.colorHex, st.houses, false);
        renderPropertyModalContent(p);
      };
      const bSell = row.querySelector('[data-act="sell"]');
      if (bSell) bSell.onclick = () => {
        st.houses--;
        PLAY_SFX('playClick');
        adjustMoney(p, Math.round(grp.houseCost * 0.5), `Jual bangunan ${tile.name}`);
        MonoWorld.updateTileBuilding(tile.id, p.colorHex, st.houses, false);
        renderPropertyModalContent(p);
      };
      const bMort = row.querySelector('[data-act="mort"]');
      if (bMort) bMort.onclick = () => {
        st.mortgaged = true;
        PLAY_SFX('playClick');
        adjustMoney(p, mortVal, `Gadai ${tile.name}`);
        MonoWorld.updateTileBuilding(tile.id, p.colorHex, 0, true);
        renderPropertyModalContent(p);
      };
      const bRed = row.querySelector('[data-act="redeem"]');
      if (bRed) bRed.onclick = () => {
        st.mortgaged = false;
        PLAY_SFX('playClick');
        adjustMoney(p, -redeemVal, `Tebus ${tile.name}`);
        MonoWorld.updateTileBuilding(tile.id, p.colorHex, st.houses, false);
        renderPropertyModalContent(p);
      };
      list.appendChild(row);
    });
  }

  function botManageProperties(bot) {
    // 1. Jika uang minus, jual rumah / gadai properti agar selamat dari bangkrut!
    if (bot.money < 0) {
      for (const t of window.MONO_TILES) {
        const st = tileOwnership[t.id];
        if (st.ownerId !== bot.id) continue;
        while (st.houses > 0 && bot.money < 0) {
          st.houses--;
          bot.money += Math.round(window.MONO_GROUPS[t.group].houseCost * 0.5);
          MonoWorld.updateTileBuilding(t.id, bot.colorHex, st.houses, false);
        }
        if (!st.mortgaged && st.houses === 0 && bot.money < 0) {
          st.mortgaged = true;
          bot.money += Math.round(t.price * 0.5);
          MonoWorld.updateTileBuilding(t.id, bot.colorHex, 0, true);
        }
      }
      return;
    }

    // 2. Jika uang berlebih & punya 1 komplek penuh, bangun rumah/hotel 3D!
    Object.keys(window.MONO_GROUPS).forEach(gKey => {
      if (!ownsFullGroup(bot.id, gKey)) return;
      const grp = window.MONO_GROUPS[gKey];
      for (const tid of grp.tiles) {
        const st = tileOwnership[tid];
        if (st.houses < 5 && bot.money >= grp.houseCost + 250000) {
          st.houses++;
          adjustMoney(bot, -grp.houseCost, `Bot bangun di ${window.MONO_TILES[tid].name}`);
          MonoWorld.updateTileBuilding(tid, bot.colorHex, st.houses, false);
          showToast(`🏗️ Bot ${bot.name} bangun ${st.houses >= 5 ? '🏨 Hotel' : '🏠 Rumah'} di ${window.MONO_TILES[tid].name}!`);
        }
      }
    });
  }

  async function checkBankruptcy(player, creditor) {
    if (player.money >= 0) return;
    if (player.isBot) botManageProperties(player);
    if (player.money >= 0) return;

    const maxRescue = getTotalLiquidationValue(player.id);
    if (!player.isBot && player.money + maxRescue >= 0) {
      showToast(`⚠️ Uang minus! Buka 🏘️ Properti untuk jual rumah / gadai tanah!`);
      updateHUD();
      return;
    }

    // BANGKRUT!
    player.bankrupt = true;
    extraTurnPending = false;
    PLAY_SFX('playStartled');
    if (player.mesh) MonoWorld.removeMesh(player.mesh);

    window.MONO_TILES.forEach(t => {
      const st = tileOwnership[t.id];
      if (st.ownerId === player.id) {
        st.ownerId = creditor && !creditor.bankrupt ? creditor.id : null;
        st.houses = 0;
        st.mortgaged = false;
        MonoWorld.updateTileBuilding(t.id, st.ownerId !== null ? creditor.colorHex : null, 0, false);
      }
    });

    showToast(`💀 ${player.name} BANGKRUT!`);
    logActivity(`💀 ${player.name} dinyatakan BANGKRUT!`);

    const alive = window.players.filter(p => !p.bankrupt);
    if (alive.length <= 1) {
      isGameOver = true;
      const winner = alive[0] || window.players[0];
      PLAY_SFX('playWin');
      document.getElementById('mono-winner-emoji').textContent = winner.char.emoji;
      document.getElementById('mono-winner-name').textContent = `${winner.name} — SULTAN INDONESIA! 🏆`;
      document.getElementById('mono-winner-money').textContent = `Total Uang Tunai: ${window.formatRp(winner.money)}`;
      document.getElementById('mono-win-modal').classList.remove('hidden');
    }
    updateHUD();
  }

  // =========================================================================
  // EKSEKUSI LEMPAR DADU & PERGANTIAN GILIRAN
  // =========================================================================
  async function handleRoll() {
    if (isAnimating || isGameOver) return;
    const player = window.players[window.currentPlayerIdx];
    if (!player || player.bankrupt) return;

    isAnimating = true;
    extraTurnPending = false;
    updateHUD();

    try {
      // Cek status Penjara
      if (player.inJail) {
        const choice = await askJailChoice(player);
        if (choice === 'card' && player.jailFreeCards > 0) {
          player.jailFreeCards--;
          player.inJail = false;
          showToast(`🎟️ ${player.name} bebas dari Penjara dengan Kartu!`);
        } else if (choice === 'pay' && player.money >= 50000) {
          adjustMoney(player, -50000, 'Denda Keluar Penjara');
          parkingPot += 50000;
          player.inJail = false;
          showToast(`🔓 ${player.name} bayar Rp 50.000 & bebas dari Penjara!`);
        }
      }

      const d1 = Math.floor(Math.random() * 6) + 1;
      const d2 = Math.floor(Math.random() * 6) + 1;
      const isDouble = d1 === d2;
      lastDiceSum = d1 + d2;

      await MonoWorld.animateDice3D(d1, d2);
      const pill = document.getElementById('mono-dice-pill');
      pill.textContent = `🎲 ${player.name}: ${d1} + ${d2} = ${lastDiceSum}${isDouble ? ' (KEMBAR!)' : ''}`;
      pill.classList.remove('hidden');

      if (player.inJail) {
        if (isDouble) {
          player.inJail = false;
          player.jailTurns = 0;
          showToast(`🎉 Dadu Kembar (${d1}+${d2})! ${player.name} bebas dari Penjara!`);
          await sleep(600);
          await movePlayerSteps(player, lastDiceSum);
          await handleTileLanding(player);
        } else {
          player.jailTurns++;
          if (player.jailTurns >= 3) {
            player.inJail = false;
            player.jailTurns = 0;
            adjustMoney(player, -50000, 'Denda Wajib 3x Penjara');
            parkingPot += 50000;
            showToast(`🔓 Giliran ke-3: ${player.name} bayar Rp 50rb & melangkah!`);
            await checkBankruptcy(player, null);
            if (!player.bankrupt) {
              await movePlayerSteps(player, lastDiceSum);
              await handleTileLanding(player);
            }
          } else {
            showToast(`🚔 Belum kembar (${d1}+${d2}). ${player.name} tetap di Penjara.`);
          }
        }
        hasRolledThisTurn = true;
      } else {
        if (isDouble) {
          doublesStreak++;
          if (doublesStreak >= 3) {
            showToast(`🚨 Dadu kembar 3x berturut-turut! ${player.name} masuk Penjara!`);
            await sendToJail(player);
            hasRolledThisTurn = true;
          } else {
            await movePlayerSteps(player, lastDiceSum);
            await handleTileLanding(player);
            if (!player.inJail && !player.bankrupt && !isGameOver) {
              extraTurnPending = true;
              showToast(`🌟 Dadu Kembar! ${player.name} boleh lempar dadu lagi!`);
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
      isAnimating = false;
      updateHUD();
      scheduleBotIfNeeded();
    }
  }

  function endTurn() {
    if (isAnimating || isGameOver) return;
    const cur = window.players[window.currentPlayerIdx];
    if (cur && !cur.bankrupt && cur.money < 0) {
      showToast('⚠️ Uang masih minus! Buka Properti untuk jual/gadai aset dulu!');
      return;
    }

    hasRolledThisTurn = false;
    extraTurnPending = false;
    doublesStreak = 0;

    let guard = 0;
    do {
      window.currentPlayerIdx = (window.currentPlayerIdx + 1) % window.players.length;
      guard++;
    } while (window.players[window.currentPlayerIdx].bankrupt && guard < 8);

    const nextP = window.players[window.currentPlayerIdx];
    if (nextP && nextP.mesh) MonoWorld.focusOnPos(nextP.mesh.position, false);
    updateHUD();
    scheduleBotIfNeeded();
  }

  function scheduleBotIfNeeded() {
    clearTimeout(botTimer);
    if (isGameOver || isAnimating) return;
    const p = window.players[window.currentPlayerIdx];
    if (!p || p.bankrupt || !p.isBot) return;

    if (!hasRolledThisTurn || extraTurnPending) {
      botTimer = setTimeout(() => handleRoll(), 900);
    } else {
      botTimer = setTimeout(() => {
        botManageProperties(p);
        endTurn();
      }, 950);
    }
  }

  function returnToSetup() {
    PLAY_SFX('playClick');
    clearTimeout(botTimer);
    document.body.classList.add('in-setup');
    document.getElementById('mono-hud').classList.add('hidden');
    document.getElementById('mono-win-modal').classList.add('hidden');
    document.getElementById('mono-props-modal').classList.add('hidden');
    document.getElementById('mono-setup-modal').classList.remove('hidden');
    MonoWorld.resetCamera();
    renderSetupUI();
  }

  window.addEventListener('load', () => {
    MonoWorld.init(document.getElementById('mono-canvas'));
    initDefaultSetupChars();
    renderSetupUI();

    document.getElementById('btn-mono-start').onclick = startGame;
    document.getElementById('btn-mono-roll').onclick = handleRoll;
    document.getElementById('btn-mono-end').onclick = () => { PLAY_SFX('playClick'); endTurn(); };
    document.getElementById('btn-mono-props').onclick = openPropertyModal;
    document.getElementById('btn-mono-props-close').onclick = () => {
      PLAY_SFX('playClick');
      document.getElementById('mono-props-modal').classList.add('hidden');
      updateHUD();
    };
    document.getElementById('btn-mono-home').onclick = returnToSetup;
    document.getElementById('btn-mono-replay').onclick = startGame;
    document.getElementById('btn-mono-cam').onclick = (e) => {
      PLAY_SFX('playClick');
      const isPapan = e.currentTarget.dataset.mode !== 'papan';
      e.currentTarget.dataset.mode = isPapan ? 'papan' : 'santai';
      e.currentTarget.textContent = isPapan ? '🗺️ Papan' : '🎥 Santai';
      MonoWorld.setCameraMode(isPapan ? 'papan' : 'santai');
    };

    // Picker buttons
    document.getElementById('btn-mp-prev').onclick = () => {
      PLAY_SFX('playClick');
      const len = getCharsSafe().length;
      pickerCharIdx = (pickerCharIdx - 1 + len) % len;
      updatePickerDisplay();
    };
    document.getElementById('btn-mp-next').onclick = () => {
      PLAY_SFX('playClick');
      const len = getCharsSafe().length;
      pickerCharIdx = (pickerCharIdx + 1) % len;
      updatePickerDisplay();
    };
    document.getElementById('btn-mp-close').onclick = () => {
      PLAY_SFX('playClick');
      window.isCharPickerOpen = false;
      document.getElementById('mono-picker-modal').classList.add('hidden');
    };
    document.getElementById('btn-mp-ok').onclick = () => {
      PLAY_SFX('playClick');
      const chars = getCharsSafe();
      setupConfigs[pickerSlot].charIndex = pickerCharIdx;
      setupConfigs[pickerSlot].name = chars[pickerCharIdx].defaultName || setupConfigs[pickerSlot].name;
      window.isCharPickerOpen = false;
      document.getElementById('mono-picker-modal').classList.add('hidden');
      renderSetupUI();
    };
  });
})();
