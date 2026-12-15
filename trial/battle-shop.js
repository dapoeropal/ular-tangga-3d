// =========================================================================
// BATTLE-SHOP.JS — 4 VARIASI MINI-GAME BATTLE VS (CTR, TARIK TAMBANG,
// FRUIT NINJA, ADU REFLEKS) + SISTEM KOIN, PERINGKAT & TOKO EFEK KEREN
// =========================================================================
(function applyBattleVariantsAndCoinShop() {
  if (window.__UT3D_BATTLE_SHOP_LOADED) return;
  window.__UT3D_BATTLE_SHOP_LOADED = true;

  // =======================================================================
  // 1. SISTEM KOIN, PERINGKAT & TOKO KOSMETIK (TERSIMPAN DI HP)
  // =======================================================================
  const STORAGE_KEY = 'ut3d_player_shop_v1';
  const SHOP_CATALOG = {
    tornado: [
      { id: 'classic', name: 'Angin Biru',   icon: '🌪️', price: 0,   desc: 'Pusaran angin bawaan' },
      { id: 'fire',    name: 'Topan Api',    icon: '🔥', price: 100, desc: 'Pusaran api magma menyala' },
      { id: 'rainbow', name: 'Topan Pelangi',icon: '🌈', price: 180, desc: 'Warna pelangi berputar' },
      { id: 'galaxy',  name: 'Topan Galaksi',icon: '🌌', price: 250, desc: 'Nebula ungu-cyan kosmik' }
    ],
    trail: [
      { id: 'classic', name: 'Bawaan',       icon: '✨', price: 0,   desc: 'Jejak standar karakter' },
      { id: 'star',    name: 'Bintang Emas', icon: '⭐', price: 80,  desc: 'Percikan emas mewah' },
      { id: 'thunder', name: 'Petir Neon',   icon: '⚡', price: 150, desc: 'Kilatan listrik biru' },
      { id: 'rainbow', name: 'Pelangi Neon', icon: '🌈', price: 220, desc: 'Jejak warna-warni cerah' }
    ],
    podium: [
      { id: 'classic',   name: 'Kembang Api', icon: '🎆', price: 0,   desc: 'Kembang api standar' },
      { id: 'gold_rain', name: 'Hujan Emas',  icon: '🪙', price: 120, desc: 'Ledakan emas berkilau di podium' },
      { id: 'supernova', name: 'Supernova',   icon: '💥', price: 240, desc: 'Cincin kejut galaksi raksasa' }
    ]
  };

  function loadProfile() {
    const def = {
      coins: 100, // Bonus awal 100 Koin biar bisa langsung coba beli di Toko!
      wins: 0,
      matches: 0,
      owned: ['tornado:classic', 'trail:classic', 'podium:classic'],
      equipped: { tornado: 'classic', trail: 'classic', podium: 'classic' }
    };
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return def;
      const parsed = JSON.parse(raw);
      return {
        coins: Number.isFinite(parsed.coins) ? parsed.coins : 100,
        wins: Number.isFinite(parsed.wins) ? parsed.wins : 0,
        matches: Number.isFinite(parsed.matches) ? parsed.matches : 0,
        owned: Array.isArray(parsed.owned) ? parsed.owned : def.owned,
        equipped: Object.assign({}, def.equipped, parsed.equipped || {})
      };
    } catch (e) { return def; }
  }

  let profile = loadProfile();
  function saveProfile() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(profile)); } catch (e) {}
  }

  function getRankInfo(wins) {
    if (wins >= 20) return { label: '💎 Legenda', cls: 'bg-cyan-500 text-white' };
    if (wins >= 10) return { label: '🥇 Emas',    cls: 'bg-amber-400 text-amber-950' };
    if (wins >= 5)  return { label: '🥈 Perak',   cls: 'bg-slate-300 text-slate-900' };
    if (wins >= 2)  return { label: '🥉 Perunggu',cls: 'bg-orange-400 text-white' };
    return { label: '🌱 Pemula', cls: 'bg-emerald-500 text-white' };
  }

  function addBonusCoins(amount, reason = '') {
    if (!amount || amount <= 0) return;
    profile.coins += amount;
    saveProfile();
    syncShopBadges();
    if (reason && typeof showToast === 'function') {
      showToast(`🪙 +${amount} Koin (${reason})!`);
    }
  }

  window.UT3DShop = {
    addBonusCoins,
    getProfile: () => profile
  };

  function syncShopBadges() {
    const coinEl = document.getElementById('ut-shop-coin-count');
    const rankEl = document.getElementById('ut-shop-rank-pill');
    const modalCoin = document.getElementById('ut-shop-modal-coins');
    const rk = getRankInfo(profile.wins);
    if (coinEl) coinEl.textContent = String(profile.coins);
    if (modalCoin) modalCoin.textContent = `${profile.coins} 🪙`;
    if (rankEl) {
      rankEl.textContent = `${rk.label} (${profile.wins} Menang)`;
      rankEl.className = `text-[10px] font-black px-2 py-0.5 rounded-full ${rk.cls}`;
    }
  }

  function renderShopModalBody() {
    const body = document.getElementById('ut-shop-body');
    if (!body) return;
    syncShopBadges();

    const sections = [
      { key: 'tornado', title: '🌪️ Efek Topan Pelempar Dadu' },
      { key: 'trail',   title: '✨ Efek Jejak Langkah Karakter' },
      { key: 'podium',  title: '🎆 Efek Selebrasi Podium Juara' }
    ];

    body.innerHTML = '';
    sections.forEach(sec => {
      const secDiv = document.createElement('div');
      secDiv.className = 'space-y-1.5';
      secDiv.innerHTML = `<div class="text-xs font-black text-indigo-950">${sec.title}</div>`;
      const grid = document.createElement('div');
      grid.className = 'grid grid-cols-2 gap-2';

      SHOP_CATALOG[sec.key].forEach(item => {
        const uid = `${sec.key}:${item.id}`;
        const owned = profile.owned.includes(uid);
        const equipped = profile.equipped[sec.key] === item.id;
        const canAfford = profile.coins >= item.price;

        const card = document.createElement('button');
        card.type = 'button';
        card.className = `btn-juicy p-2.5 rounded-2xl border-2 text-left flex flex-col justify-between gap-1 ${
          equipped
            ? 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white border-white ring-2 ring-amber-300'
            : (owned ? 'bg-sky-50 text-indigo-950 border-sky-300' : 'bg-white text-indigo-950 border-slate-200')
        }`;
        card.innerHTML = `
          <div class="flex items-center justify-between gap-1">
            <span class="text-xl">${item.icon}</span>
            <span class="text-[10px] font-black px-2 py-0.5 rounded-full ${
              equipped ? 'bg-white/25 text-white' : (owned ? 'bg-emerald-100 text-emerald-800' : (canAfford ? 'bg-amber-200 text-amber-950' : 'bg-slate-200 text-slate-500'))
            }">
              ${equipped ? '✓ Dipakai' : (owned ? 'Pakai' : `${item.price} 🪙`)}
            </span>
          </div>
          <div class="font-display font-bold text-xs leading-tight">${item.name}</div>
          <div class="text-[10px] font-bold leading-tight ${equipped ? 'text-white/90' : 'text-slate-500'}">${item.desc}</div>
        `;
        card.onclick = () => {
          if (typeof sfx !== 'undefined') sfx.playClick();
          if (owned) {
            profile.equipped[sec.key] = item.id;
            saveProfile();
            renderShopModalBody();
            showToast(`✨ Efek ${item.name} aktif!`);
          } else if (canAfford) {
            profile.coins -= item.price;
            profile.owned.push(uid);
            profile.equipped[sec.key] = item.id;
            saveProfile();
            if (typeof sfx !== 'undefined') sfx.playBonusSix();
            renderShopModalBody();
            showToast(`🎉 Berhasil buka & pakai ${item.icon} ${item.name}!`);
          } else {
            showToast(`🪙 Koin kurang! Main lagi untuk kumpulkan ${item.price} koin.`);
          }
        };
        grid.appendChild(card);
      });
      secDiv.appendChild(grid);
      body.appendChild(secDiv);
    });
  }

  function injectShopUI() {
    // 1. Bar Koin, Peringkat & Tombol Toko Efek di Tab Arena (paling atas Setup)
    const tabArena = document.getElementById('tab-arena');
    if (tabArena && !document.getElementById('ut-shop-bar')) {
      const bar = document.createElement('div');
      bar.id = 'ut-shop-bar';
      bar.className = 'p-2.5 rounded-2xl bg-gradient-to-r from-amber-100 via-yellow-50 to-orange-100 border-2 border-amber-300 flex items-center justify-between gap-2 shadow-sm';
      bar.innerHTML = `
        <div class="flex items-center gap-2 min-w-0">
          <div class="bg-amber-400 text-amber-950 font-display font-black text-sm px-2.5 py-1 rounded-xl border border-white shadow-sm shrink-0">
            🪙 <span id="ut-shop-coin-count">0</span>
          </div>
          <span id="ut-shop-rank-pill" class="text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-500 text-white truncate">🌱 Pemula</span>
        </div>
        <button id="btn-open-coin-shop" type="button" class="btn-juicy bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-display font-bold text-xs px-3 py-1.5 rounded-xl border-2 border-white shadow shrink-0">
          🛒 Toko Efek
        </button>
      `;
      tabArena.prepend(bar);
    }

    // 2. Modal Toko Efek Kosmetik
    if (!document.getElementById('ut-coin-shop-modal')) {
      const modal = document.createElement('div');
      modal.id = 'ut-coin-shop-modal';
      modal.className = 'hidden fixed inset-0 z-[65] flex items-center justify-center p-3 bg-slate-950/65 backdrop-blur-sm';
      modal.innerHTML = `
        <div class="bg-gradient-to-b from-amber-50 via-white to-sky-50 w-full max-w-md max-h-[90vh] rounded-[1.8rem] border-4 border-amber-400 shadow-2xl flex flex-col overflow-hidden">
          <div class="bg-gradient-to-r from-indigo-600 via-purple-600 to-fuchsia-500 px-4 py-3 text-white flex items-center justify-between">
            <div>
              <div class="font-display font-bold text-lg leading-tight">🛒 Toko Efek & Peringkat</div>
              <div class="text-[10px] font-bold text-amber-200">Juara 1: +100 🪙 • Juara 2: +50 🪙</div>
            </div>
            <div class="flex items-center gap-2">
              <span id="ut-shop-modal-coins" class="bg-amber-400 text-amber-950 font-display font-black text-xs px-2.5 py-1 rounded-full border border-white">100 🪙</span>
              <button id="btn-close-coin-shop" type="button" class="w-8 h-8 rounded-xl bg-white/25 font-black text-sm">✕</button>
            </div>
          </div>
          <div id="ut-shop-body" class="p-3.5 overflow-y-auto custom-scroll space-y-3.5 flex-1"></div>
        </div>
      `;
      document.body.appendChild(modal);

      document.getElementById('btn-close-coin-shop').onclick = () => {
        if (typeof sfx !== 'undefined') sfx.playClick();
        modal.classList.add('hidden');
      };
    }

    const openBtn = document.getElementById('btn-open-coin-shop');
    if (openBtn) {
      openBtn.onclick = () => {
        if (typeof sfx !== 'undefined') sfx.playClick();
        renderShopModalBody();
        document.getElementById('ut-coin-shop-modal')?.classList.remove('hidden');
      };
    }
    syncShopBadges();
  }

  // Terapkan Kosmetik Jejak Langkah pada spawnMoveTrail
  if (typeof spawnMoveTrail === 'function') {
    const _origMoveTrail = spawnMoveTrail;
    const _trailCol = new THREE.Color();
    spawnMoveTrail = function (origin, backwardDir, type) {
      const beforeLen = Array.isArray(particles) ? particles.length : 0;
      _origMoveTrail(origin, backwardDir, type);
      const eq = profile.equipped.trail;
      if (!eq || eq === 'classic' || !Array.isArray(particles)) return;
      const nowH = (performance.now() * 0.0005) % 1;
      for (let i = beforeLen; i < particles.length; i++) {
        const pt = particles[i];
        if (!pt || !pt.material || !pt.material.color) continue;
        if (eq === 'star') pt.material.color.setHex(i % 2 === 0 ? 0xfacc15 : 0xfef9c3);
        else if (eq === 'thunder') pt.material.color.setHex(i % 2 === 0 ? 0x38bdf8 : 0x818cf8);
        else if (eq === 'rainbow') {
          _trailCol.setHSL((nowH + i * 0.12) % 1, 0.95, 0.58);
          pt.material.color.copy(_trailCol);
        }
      }
    };
  }

  // Terapkan Kosmetik Topan Dadu secara real-time saat topan muncul!
  const _tCol = new THREE.Color();
  function tornadoCosmeticLoop(now) {
    requestAnimationFrame(tornadoCosmeticLoop);
    if (typeof scene === 'undefined' || !scene) return;
    const vortex = scene.getObjectByName('ut3d_dice_tornado');
    if (!vortex || !vortex.visible) return;
    const eq = profile.equipped.tornado || 'classic';
    const hue = (now * 0.00045) % 1;

    let idx = 0;
    vortex.children.forEach(ch => {
      if (!ch.material || !ch.material.color) return;
      idx++;
      if (eq === 'fire') {
        ch.material.color.setHex(idx % 3 === 0 ? 0xfef08a : (idx % 2 === 0 ? 0xf97316 : 0xef4444));
      } else if (eq === 'galaxy') {
        ch.material.color.setHex(idx % 3 === 0 ? 0x38bdf8 : (idx % 2 === 0 ? 0xa855f7 : 0xe879f9));
      } else if (eq === 'rainbow') {
        _tCol.setHSL((hue + idx * 0.06) % 1, 0.95, 0.60);
        ch.material.color.copy(_tCol);
      } else {
        ch.material.color.setHex(idx % 2 === 0 ? 0xe0f2fe : 0x38bdf8);
      }
    });
  }
  requestAnimationFrame(tornadoCosmeticLoop);

  // Hadiah Koin Otomatis + Efek Ledakan Podium Khusus saat Menang!
  if (typeof showPodiumModal === 'function') {
    const _prevShowPodiumShop = showPodiumModal;
    showPodiumModal = function () {
      const ranked = [];
      if (Array.isArray(finishOrder)) {
        finishOrder.forEach(id => {
          const pl = players.find(p => p.id === id);
          if (pl && !ranked.includes(pl)) ranked.push(pl);
        });
      }
      players.filter(p => !ranked.includes(p)).sort((a, b) => b.tile - a.tile).forEach(p => ranked.push(p));

      // Hitung hadiah koin berdasarkan peringkat pemain manusia terbaik
      let bestHumanRank = ranked.findIndex(p => !p.isBot) + 1;
      if (bestHumanRank <= 0) bestHumanRank = 1;
      const earnedCoins = bestHumanRank === 1 ? 100 : (bestHumanRank === 2 ? 50 : 25);

      profile.matches++;
      if (bestHumanRank === 1) profile.wins++;
      profile.coins += earnedCoins;
      saveProfile();
      syncShopBadges();

      // Tampilkan kotak perolehan koin di dalam Win Modal
      const statsBox = document.getElementById('win-stats-box');
      if (statsBox) {
        let coinBanner = document.getElementById('win-coin-reward-box');
        if (!coinBanner) {
          coinBanner = document.createElement('div');
          coinBanner.id = 'win-coin-reward-box';
          coinBanner.className = 'bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-300 border-2 border-amber-500 rounded-2xl px-3.5 py-2 text-amber-950 font-display font-bold text-xs sm:text-sm shadow';
          statsBox.insertAdjacentElement('beforebegin', coinBanner);
        }
        const rk = getRankInfo(profile.wins);
        coinBanner.textContent = `🪙 Hadiah Main: +${earnedCoins} Koin! (Total: ${profile.coins} 🪙 • ${rk.label})`;
      }

      // Efek Ledakan Podium Khusus dari Toko!
      const podFx = profile.equipped.podium || 'classic';
      const pos100 = typeof getTilePosition === 'function' ? getTilePosition(100) : new THREE.Vector3();
      if (podFx === 'gold_rain') {
        [200, 850, 1500].forEach(ms => setTimeout(() => {
          if (typeof spawnBurstParticles === 'function') spawnBurstParticles(pos100.clone().add(new THREE.Vector3(0, 1.4, 0)), 'ladder', 32);
          if (typeof spawnShockwaveRing === 'function') spawnShockwaveRing(pos100, 0xfacc15, 5.2, 0.75);
        }, ms));
      } else if (podFx === 'supernova') {
        [150, 600, 1100, 1650].forEach((ms, i) => setTimeout(() => {
          const cols = [0x38bdf8, 0xa855f7, 0xf43f5e, 0xfacc15];
          if (typeof spawnShockwaveRing === 'function') spawnShockwaveRing(pos100, cols[i % cols.length], 6.0, 0.85);
          if (typeof spawnBurstParticles === 'function') spawnBurstParticles(pos100.clone().add(new THREE.Vector3(0, 1.0, 0)), 'gamma', 28);
        }, ms));
      }

      return _prevShowPodiumShop();
    };
  }

  // =======================================================================
  // 2. MINI-GAME BARU #3: 🪢 TARIK TAMBANG (TAP CEPAT KIRI vs KANAN)
  // =======================================================================
  function runTugOfWarBattle(p1, p2) {
    return new Promise(resolve => {
      const modal = document.getElementById('battle-vs-modal');
      if (!modal) { resolve(true); return; }

      isBattleVSActive = true;
      const isMabar = !!(window.Mabar && window.Mabar.isActive());
      const p1Human = !p1.isBot && !isMabar;
      const p2Human = !p2.isBot && !isMabar;
      const isSplit2P = p1Human && p2Human;

      const hp1Bar = document.getElementById('battle-p1-hp-bar');
      const hp2Bar = document.getElementById('battle-p2-hp-bar');
      const hp1Txt = document.getElementById('battle-p1-hp-text');
      const hp2Txt = document.getElementById('battle-p2-hp-text');
      const ult1Bar = document.getElementById('battle-p1-ult-bar');
      const ult2Bar = document.getElementById('battle-p2-ult-bar');
      const btnUlt1 = document.getElementById('btn-battle-ult-p1');
      const btnUlt2 = document.getElementById('btn-battle-ult-p2');
      const timerEl = document.getElementById('battle-timer');
      const promptEl = document.getElementById('battle-prompt');
      const splitDiv = document.getElementById('battle-split-divider');
      const fxLayer = document.getElementById('battle-fx-layer');
      const swipeZone = document.getElementById('battle-swipe-zone');
      const canvas = document.getElementById('battle-slash-canvas');

      document.getElementById('battle-p1-avatar').textContent = p1.char.emoji;
      document.getElementById('battle-p1-avatar').className = `w-9 h-9 sm:w-11 sm:h-11 rounded-xl ${p1.char.bg} flex items-center justify-center text-xl sm:text-2xl border-2 border-white shrink-0`;
      document.getElementById('battle-p1-name').textContent = `${p1.isBot ? '🤖 ' : ''}${p1.name}`;
      document.getElementById('battle-p2-avatar').textContent = p2.char.emoji;
      document.getElementById('battle-p2-avatar').className = `w-9 h-9 sm:w-11 sm:h-11 rounded-xl ${p2.char.bg} flex items-center justify-center text-xl sm:text-2xl border-2 border-white shrink-0`;
      document.getElementById('battle-p2-name').textContent = `${p2.isBot ? '🤖 ' : ''}${p2.name}`;

      if (fxLayer) fxLayer.innerHTML = '';
      if (splitDiv) splitDiv.classList.toggle('hidden', !isSplit2P);
      if (promptEl) {
        promptEl.textContent = isSplit2P
          ? `🪢 TARIK TAMBANG! Tap Kiri (${p1.name}) vs Tap Kanan (${p2.name})!`
          : (isMabar ? `🪢 TARIK TAMBANG (MABAR): ${p1.name} vs ${p2.name}!` : `🪢 TARIK TAMBANG! Tap Layar Secepat Mungkin!`);
      }
      modal.classList.remove('hidden');

      const ctx = canvas.getContext('2d');
      const r = swipeZone.getBoundingClientRect();
      const W = Math.max(260, Math.floor(r.width));
      const H = Math.max(180, Math.floor(r.height));
      canvas.width = W; canvas.height = H;

      let ropePos = 0; // -100 (P1 Menang) .. +100 (P2 Menang)
      let ult1 = 0, ult2 = 0;
      let timeLeft = 10.0;
      let finished = false;
      let sparks = [];
      let rafId = null;
      let lastTs = performance.now();
      const detRng = typeof seededRand === 'function' ? seededRand(`${boardSeed}_tug_${p1.id}_${p2.id}_${p1.tile}`) : Math.random;

      function syncBars() {
        const p1Power = Math.max(0, Math.min(100, Math.round(50 - ropePos * 0.5)));
        const p2Power = 100 - p1Power;
        hp1Bar.style.width = `${p1Power}%`;
        hp2Bar.style.width = `${p2Power}%`;
        hp1Txt.textContent = `${p1Power}%`;
        hp2Txt.textContent = `${p2Power}%`;
        ult1Bar.style.width = `${Math.min(100, ult1)}%`;
        ult2Bar.style.width = `${Math.min(100, ult2)}%`;

        const r1Ok = ult1 >= 100 && p1Human && !finished;
        const r2Ok = ult2 >= 100 && p2Human && !finished;
        btnUlt1.disabled = !r1Ok;
        btnUlt2.disabled = !r2Ok;
        btnUlt1.textContent = r1Ok ? '⚡ MEGA TARIK P1!' : `🪢 TENAGA P1 (${Math.round(ult1)}%)`;
        btnUlt2.textContent = r2Ok ? '🔥 MEGA TARIK P2!' : `🪢 TENAGA P2 (${Math.round(ult2)}%)`;
        if (timerEl) timerEl.textContent = String(Math.max(0, Math.ceil(timeLeft)));
      }

      function pull(side, isMega = false) {
        if (finished) return;
        const delta = isMega ? 24 : 7.5;
        if (side === 1) {
          ropePos = Math.max(-100, ropePos - delta);
          ult1 = isMega ? 0 : Math.min(100, ult1 + 12);
        } else {
          ropePos = Math.min(100, ropePos + delta);
          ult2 = isMega ? 0 : Math.min(100, ult2 + 12);
        }
        const flagX = W * 0.5 + (ropePos / 100) * (W * 0.32);
        for (let i = 0; i < (isMega ? 16 : 6); i++) {
          sparks.push({
            x: flagX, y: H * 0.52,
            vx: (Math.random() - 0.5) * 6, vy: -2 - Math.random() * 4,
            col: side === 1 ? '#38bdf8' : '#fb7185', life: 1.0
          });
        }
        if (typeof sfx !== 'undefined') {
          if (isMega) sfx.playHulkSmash();
          else sfx.playTone(side === 1 ? 420 : 360, 0.05, 'triangle', 0.08, 620);
        }
        syncBars();
        if (ropePos <= -100 || ropePos >= 100) finishTug(ropePos <= 0);
      }

      function onTap(e) {
        if (finished || isMabar) return;
        const rect = swipeZone.getBoundingClientRect();
        const x = e.clientX - rect.left;
        let side = 1;
        if (isSplit2P) side = x < rect.width * 0.5 ? 1 : 2;
        else if (p1Human) side = 1;
        else if (p2Human) side = 2;
        pull(side, false);
      }

      swipeZone.addEventListener('pointerdown', onTap);
      btnUlt1.onclick = (e) => { e.stopPropagation(); if (ult1 >= 100 && p1Human) pull(1, true); };
      btnUlt2.onclick = (e) => { e.stopPropagation(); if (ult2 >= 100 && p2Human) pull(2, true); };

      const botInt = setInterval(() => {
        if (finished) return;
        if (!p1Human && (isMabar ? detRng() < 0.62 : Math.random() < 0.72)) pull(1, ult1 >= 100);
        if (!p2Human && (isMabar ? detRng() < 0.62 : Math.random() < 0.72)) pull(2, ult2 >= 100);
      }, isMabar ? 210 : 230);

      function finishTug(p1Won) {
        if (finished) return;
        finished = true;
        clearInterval(botInt);
        if (rafId) cancelAnimationFrame(rafId);
        swipeZone.removeEventListener('pointerdown', onTap);

        const winner = p1Won ? p1 : p2;
        const loser = p1Won ? p2 : p1;
        if (promptEl) promptEl.textContent = `🏆 ${winner.name} MENANG TARIK TAMBANG! • ${loser.name} -1!`;
        if (typeof sfx !== 'undefined') sfx.playBonusSix();

        setTimeout(() => {
          ctx.clearRect(0, 0, W, H);
          modal.classList.add('hidden');
          isBattleVSActive = false;
          resolve(p1Won);
        }, 1150);
      }

      function draw(now) {
        if (finished) return;
        rafId = requestAnimationFrame(draw);
        const dt = Math.min(0.05, (now - lastTs) / 1000);
        lastTs = now;
        timeLeft = Math.max(0, timeLeft - dt);
        syncBars();
        if (timeLeft <= 0) { finishTug(ropePos <= 0); return; }

        ctx.clearRect(0, 0, W, H);
        const midY = H * 0.56;
        const flagX = W * 0.5 + (ropePos / 100) * (W * 0.32);

        // Garis batas menang kiri & kanan + lubang tengah
        ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
        ctx.fillRect(W * 0.5 - 26, midY + 18, 52, 24);
        ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(W * 0.18, midY - 40); ctx.lineTo(W * 0.18, midY + 46); ctx.stroke();
        ctx.strokeStyle = '#fb7185';
        ctx.beginPath(); ctx.moveTo(W * 0.82, midY - 40); ctx.lineTo(W * 0.82, midY + 46); ctx.stroke();

        // Tali tambang
        ctx.strokeStyle = '#d97706'; ctx.lineWidth = 12; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(flagX - W * 0.36, midY); ctx.lineTo(flagX + W * 0.36, midY); ctx.stroke();
        ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 3; ctx.setLineDash([10, 10]);
        ctx.beginPath(); ctx.moveTo(flagX - W * 0.36, midY); ctx.lineTo(flagX + W * 0.36, midY); ctx.stroke();
        ctx.setLineDash([]);

        // Pita merah tengah tali
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(flagX - 8, midY - 16, 16, 36);

        // Karakter kiri & kanan menarik tali
        ctx.font = '46px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(p1.char.emoji, Math.max(36, flagX - W * 0.32), midY - 12 + Math.sin(now * 0.02) * 3);
        ctx.fillText(p2.char.emoji, Math.min(W - 36, flagX + W * 0.32), midY - 12 + Math.cos(now * 0.02) * 3);

        // Percikan tenaga
        for (let i = sparks.length - 1; i >= 0; i--) {
          const sp = sparks[i];
          sp.x += sp.vx; sp.y += sp.vy; sp.vy += 0.25; sp.life -= 0.045;
          if (sp.life <= 0) { sparks.splice(i, 1); continue; }
          ctx.globalAlpha = sp.life; ctx.fillStyle = sp.col;
          ctx.beginPath(); ctx.arc(sp.x, sp.y, 4.5 * sp.life, 0, Math.PI * 2); ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      syncBars();
      if (typeof sfx !== 'undefined') sfx.playChargeUp();
      rafId = requestAnimationFrame(draw);
    });
  }

  // =======================================================================
  // 3. MINI-GAME BARU #4: 🎯 ADU REFLEKS (LAMPU HIJAU — BEST OF 3!)
  // =======================================================================
  function runReflexBattle(p1, p2) {
    return new Promise(resolve => {
      const modal = document.getElementById('battle-vs-modal');
      if (!modal) { resolve(true); return; }

      isBattleVSActive = true;
      const isMabar = !!(window.Mabar && window.Mabar.isActive());
      const p1Human = !p1.isBot && !isMabar;
      const p2Human = !p2.isBot && !isMabar;
      const isSplit2P = p1Human && p2Human;

      const hp1Bar = document.getElementById('battle-p1-hp-bar');
      const hp2Bar = document.getElementById('battle-p2-hp-bar');
      const hp1Txt = document.getElementById('battle-p1-hp-text');
      const hp2Txt = document.getElementById('battle-p2-hp-text');
      const ult1Bar = document.getElementById('battle-p1-ult-bar');
      const ult2Bar = document.getElementById('battle-p2-ult-bar');
      const btnUlt1 = document.getElementById('btn-battle-ult-p1');
      const btnUlt2 = document.getElementById('btn-battle-ult-p2');
      const timerEl = document.getElementById('battle-timer');
      const promptEl = document.getElementById('battle-prompt');
      const splitDiv = document.getElementById('battle-split-divider');
      const fxLayer = document.getElementById('battle-fx-layer');
      const swipeZone = document.getElementById('battle-swipe-zone');
      const canvas = document.getElementById('battle-slash-canvas');

      document.getElementById('battle-p1-avatar').textContent = p1.char.emoji;
      document.getElementById('battle-p1-avatar').className = `w-9 h-9 sm:w-11 sm:h-11 rounded-xl ${p1.char.bg} flex items-center justify-center text-xl sm:text-2xl border-2 border-white shrink-0`;
      document.getElementById('battle-p1-name').textContent = `${p1.isBot ? '🤖 ' : ''}${p1.name}`;
      document.getElementById('battle-p2-avatar').textContent = p2.char.emoji;
      document.getElementById('battle-p2-avatar').className = `w-9 h-9 sm:w-11 sm:h-11 rounded-xl ${p2.char.bg} flex items-center justify-center text-xl sm:text-2xl border-2 border-white shrink-0`;
      document.getElementById('battle-p2-name').textContent = `${p2.isBot ? '🤖 ' : ''}${p2.name}`;

      if (fxLayer) fxLayer.innerHTML = '';
      if (splitDiv) splitDiv.classList.toggle('hidden', !isSplit2P);
      btnUlt1.disabled = true; btnUlt2.disabled = true;
      btnUlt1.textContent = '🎯 ADU REFLEKS (2 POIN MENANG)';
      btnUlt2.textContent = '🎯 JANGAN TAP SAAT MERAH!';
      ult1Bar.style.width = '0%'; ult2Bar.style.width = '0%';
      modal.classList.remove('hidden');

      const ctx = canvas.getContext('2d');
      const r = swipeZone.getBoundingClientRect();
      const W = Math.max(260, Math.floor(r.width));
      const H = Math.max(180, Math.floor(r.height));
      canvas.width = W; canvas.height = H;

      let score1 = 0, score2 = 0, roundNum = 1;
      let phase = 'wait'; // 'wait' | 'go' | 'result'
      let roundMsg = '🔴 TUNGGU LAMPU HIJAU...';
      let greenAtTs = 0;
      let finished = false;
      let phaseTimer = null, botTimer = null, rafId = null;
      const detRng = typeof seededRand === 'function' ? seededRand(`${boardSeed}_ref_${p1.id}_${p2.id}_${p1.tile}`) : Math.random;

      function syncScoreUI() {
        hp1Bar.style.width = `${(score1 / 2) * 100}%`;
        hp2Bar.style.width = `${(score2 / 2) * 100}%`;
        hp1Txt.textContent = `${score1}/2`;
        hp2Txt.textContent = `${score2}/2`;
        if (timerEl) timerEl.textContent = `R${roundNum}`;
        if (promptEl) {
          promptEl.textContent = isSplit2P
            ? `🎯 ADU REFLEKS! Kiri (${p1.name}) vs Kanan (${p2.name}) • Tunggu Hijau!`
            : `🎯 ADU REFLEKS! Tap Cepat Tepat Saat Lampu HIJAU!`;
        }
      }

      function startRound() {
        if (finished) return;
        clearTimeout(phaseTimer); clearTimeout(botTimer);
        phase = 'wait';
        roundMsg = '🔴 SIAP... JANGAN TAP!';
        syncScoreUI();
        if (typeof sfx !== 'undefined') sfx.playTone(320, 0.08, 'square', 0.08);

        const waitMs = 1200 + Math.floor((isMabar ? detRng() : Math.random()) * 1700);
        phaseTimer = setTimeout(() => {
          if (finished || phase !== 'wait') return;
          phase = 'go';
          greenAtTs = performance.now();
          roundMsg = '🟢 TAP SEKARANG!!';
          if (typeof sfx !== 'undefined') sfx.playTone(880, 0.18, 'triangle', 0.16, 1320);

          if (!p1Human || !p2Human) {
            const botSide = !p2Human && p1Human ? 2 : (!p1Human && p2Human ? 1 : (detRng() < 0.5 ? 1 : 2));
            const reactMs = isMabar ? (360 + Math.floor(detRng() * 260)) : (390 + Math.floor(Math.random() * 260));
            botTimer = setTimeout(() => {
              if (!finished && phase === 'go') handlePoint(botSide, `${Math.round(reactMs)}ms`);
            }, reactMs);
          }
        }, waitMs);
      }

      function handlePoint(winSide, detailText) {
        if (finished || phase === 'result') return;
        clearTimeout(phaseTimer); clearTimeout(botTimer);
        phase = 'result';
        if (winSide === 1) score1++; else score2++;
        const wName = winSide === 1 ? p1.name : p2.name;
        roundMsg = `⚡ ${wName} +1! (${detailText})`;
        syncScoreUI();
        if (typeof sfx !== 'undefined') sfx.playClash();

        if (score1 >= 2 || score2 >= 2) {
          finishReflex(score1 >= 2);
        } else {
          roundNum++;
          phaseTimer = setTimeout(startRound, 950);
        }
      }

      function onTap(e) {
        if (finished || isMabar || phase === 'result') return;
        const rect = swipeZone.getBoundingClientRect();
        const x = e.clientX - rect.left;
        let side = 1;
        if (isSplit2P) side = x < rect.width * 0.5 ? 1 : 2;
        else if (p1Human) side = 1;
        else if (p2Human) side = 2;

        if (phase === 'wait') {
          if (typeof sfx !== 'undefined') sfx.playGubrak();
          handlePoint(side === 1 ? 2 : 1, 'CURI START!');
        } else if (phase === 'go') {
          const ms = Math.max(50, Math.round(performance.now() - greenAtTs));
          handlePoint(side, `${ms}ms`);
        }
      }

      swipeZone.addEventListener('pointerdown', onTap);

      function finishReflex(p1Won) {
        if (finished) return;
        finished = true;
        clearTimeout(phaseTimer); clearTimeout(botTimer);
        if (rafId) cancelAnimationFrame(rafId);
        swipeZone.removeEventListener('pointerdown', onTap);

        const winner = p1Won ? p1 : p2;
        const loser = p1Won ? p2 : p1;
        if (promptEl) promptEl.textContent = `🏆 ${winner.name} PALING CEPAT! • ${loser.name} -1!`;
        if (typeof sfx !== 'undefined') sfx.playBonusSix();

        setTimeout(() => {
          ctx.clearRect(0, 0, W, H);
          modal.classList.add('hidden');
          isBattleVSActive = false;
          resolve(p1Won);
        }, 1150);
      }

      function draw() {
        if (finished) return;
        rafId = requestAnimationFrame(draw);
        ctx.clearRect(0, 0, W, H);

        const cx = W * 0.5, cy = H * 0.52;
        const bgCol = phase === 'go' ? 'rgba(34, 197, 94, 0.28)' : (phase === 'wait' ? 'rgba(239, 68, 68, 0.20)' : 'rgba(250, 204, 21, 0.20)');
        ctx.fillStyle = bgCol;
        ctx.fillRect(0, 0, W, H);

        // Lingkaran lampu tengah besar
        const lampCol = phase === 'go' ? '#22c55e' : (phase === 'wait' ? '#ef4444' : '#facc15');
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, Math.min(W, H) * 0.24, 0, Math.PI * 2);
        ctx.fillStyle = lampCol;
        ctx.shadowColor = lampCol;
        ctx.shadowBlur = phase === 'go' ? 32 : 14;
        ctx.fill();
        ctx.lineWidth = 5; ctx.strokeStyle = '#ffffff'; ctx.stroke();
        ctx.restore();

        // Teks instruksi besar
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 20px Fredoka, sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(roundMsg, cx, cy + Math.min(W, H) * 0.34);

        // Emoji kedua pemain bersiap duel
        ctx.font = '44px sans-serif';
        ctx.fillText(p1.char.emoji, W * 0.20, cy);
        ctx.fillText(p2.char.emoji, W * 0.80, cy);
      }

      rafId = requestAnimationFrame(draw);
      startRound();
    });
  }

  // =======================================================================
  // 4. ROTASI 4 MINI-GAME BATTLE VS (CTR -> TARIK TAMBANG -> FRUIT NINJA -> REFLEKS)
  // =======================================================================
  let totalVsCalls = 0;
  if (typeof startGame === 'function') {
    const _origStartVs = startGame;
    startGame = function (mabarData = null) {
      totalVsCalls = 0;
      return _origStartVs(mabarData);
    };
  }

  if (typeof runInteractiveBattleVS === 'function') {
    const _prevBattleVS = runInteractiveBattleVS; // Berisi CTR (ganjil) & Fruit Ninja (genap)
    runInteractiveBattleVS = function (p1, p2) {
      totalVsCalls++;
      const mod = totalVsCalls % 4;
      if (mod === 1) return _prevBattleVS(p1, p2); // 1: CTR Race 10 Detik
      if (mod === 2) return runTugOfWarBattle(p1, p2); // 2: Tarik Tambang
      if (mod === 3) return _prevBattleVS(p1, p2); // 3: Fruit Ninja
      return runReflexBattle(p1, p2); // 4: Adu Refleks Lampu Hijau
    };
  }

  window.addEventListener('load', () => {
    setTimeout(injectShopUI, 300);
  });
})();
