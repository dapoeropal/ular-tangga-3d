// =========================================================================
// TEKKEN-BATTLE-PERF.JS — ANTI-LAG ENGINE (VRAM AUTO-DISPOSE, CACHE PAPAN,
// EVENT PRUNING MABAR, MODE RINGAN 60FPS) + 10s TEKKEN 3D FIGHTING DUEL
// =========================================================================
(function applyTekkenBattleAndPerfBoost() {
  if (window.__UT3D_TEKKEN_PERF_LOADED) return;
  window.__UT3D_TEKKEN_PERF_LOADED = true;

  // =======================================================================
  // BAGIAN 1: OPTIMASI PERFORMA & ANTI-LEMOT (GPU VRAM + FIREBASE MABAR)
  // =======================================================================
  const isMobileDevice = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '') || window.innerWidth <= 920;
  let litePerfMode = (() => {
    try {
      const saved = localStorage.getItem('ut3d_lite_perf');
      if (saved === '0') return false;
      if (saved === '1') return true;
      return isMobileDevice; // Otomatis aktif di HP agar adem & 60fps
    } catch (e) { return isMobileDevice; }
  })();

  if (!document.getElementById('ut3d-perf-style')) {
    const st = document.createElement('style');
    st.id = 'ut3d-perf-style';
    st.textContent = `
      body.ut-lite-perf #game-hud .backdrop-blur-md,
      body.ut-lite-perf #game-hud .backdrop-blur-sm,
      body.ut-lite-perf #setup-modal .backdrop-blur-md,
      body.ut-lite-perf #setup-modal .backdrop-blur-sm {
        backdrop-filter: none !important;
        -webkit-backdrop-filter: none !important;
      }
      @keyframes utTekkenHitPop {
        0%   { opacity: 0; transform: translate(-50%, 10px) scale(0.75); }
        25%  { opacity: 1; transform: translate(-50%, -8px) scale(1.12); }
        100% { opacity: 0; transform: translate(-50%, -44px) scale(0.95); }
      }
      .ut-tk-dmg {
        animation: utTekkenHitPop 0.62s cubic-bezier(0.22, 1, 0.36, 1) forwards;
      }
    `;
    document.head.appendChild(st);
  }

  function disposeMaterialSafe(mat) {
    if (!mat) return;
    if (Array.isArray(mat)) {
      mat.forEach(disposeMaterialSafe);
      return;
    }
    if (mat.map && (!mat.map.userData || !mat.map.userData._keepAlive)) {
      try { mat.map.dispose(); } catch (e) {}
    }
    if (mat.emissiveMap && mat.emissiveMap !== mat.map && (!mat.emissiveMap.userData || !mat.emissiveMap.userData._keepAlive)) {
      try { mat.emissiveMap.dispose(); } catch (e) {}
    }
    try { mat.dispose(); } catch (e) {}
  }

  function disposeObject3D(obj) {
    if (!obj) return;
    obj.traverse(child => {
      if (child.isMesh || child.isPoints || child.isLine) {
        if (child.geometry && (!child.geometry.userData || !child.geometry.userData._keepAlive)) {
          try { child.geometry.dispose(); } catch (e) {}
        }
        if (child.material) disposeMaterialSafe(child.material);
      } else if (child.isSprite && child.material) {
        disposeMaterialSafe(child.material);
      }
    });
  }
  window.disposeObject3D = disposeObject3D;

  // Override clearGroup bawaan agar membebaskan memori GPU (VRAM) setiap rebuild papan/ular!
  if (typeof clearGroup === 'function') {
    clearGroup = function (group) {
      if (!group) return;
      while (group.children.length) {
        const ch = group.children[0];
        group.remove(ch);
        disposeObject3D(ch);
      }
    };
  }

  // Cache tekstur papan 1-100 agar tidak menggambar ulang 100 kanvas setiap putaran
  const boardTileTexCache = new Map();
  if (typeof createTileTexture === 'function') {
    const _origCreateTileTex = createTileTexture;
    createTileTexture = function (num, theme, isStart, isFinish, actType) {
      const thId = (theme && theme.id) || currentThemeId || 'kota';
      const key = `${thId}_${currentBoardMode}_${num}_${isStart ? 1 : 0}_${isFinish ? 1 : 0}_${actType || ''}`;
      if (boardTileTexCache.has(key)) return boardTileTexCache.get(key);
      const tex = _origCreateTileTex(num, theme, isStart, isFinish, actType);
      if (tex) {
        tex.userData = tex.userData || {};
        tex.userData._keepAlive = true;
        if (boardTileTexCache.size > 450) {
          const firstKey = boardTileTexCache.keys().next().value;
          const oldTex = boardTileTexCache.get(firstKey);
          if (oldTex) { try { oldTex.dispose(); } catch (e) {} }
          boardTileTexCache.delete(firstKey);
        }
        boardTileTexCache.set(key, tex);
      }
      return tex;
    };
  }

  // Pangkas antrean partikel & ring supaya FPS stabil 60fps di HP
  function trimFxArrays() {
    const maxP = litePerfMode ? 48 : 95;
    const maxF = litePerfMode ? 36 : 75;
    const maxR = litePerfMode ? 8 : 16;

    if (typeof particles !== 'undefined' && Array.isArray(particles)) {
      while (particles.length > maxP) {
        const old = particles.shift();
        if (old && typeof scene !== 'undefined') scene.remove(old);
        disposeObject3D(old);
      }
    }
    if (typeof fireParticles !== 'undefined' && Array.isArray(fireParticles)) {
      while (fireParticles.length > maxF) {
        const old = fireParticles.shift();
        if (old && typeof scene !== 'undefined') scene.remove(old);
        disposeObject3D(old);
      }
    }
    if (typeof effectRings !== 'undefined' && Array.isArray(effectRings)) {
      while (effectRings.length > maxR) {
        const old = effectRings.shift();
        if (old && typeof scene !== 'undefined') scene.remove(old);
        disposeObject3D(old);
      }
    }
  }

  if (typeof spawnBurstParticles === 'function') {
    const _origBurst = spawnBurstParticles;
    spawnBurstParticles = function (pos, type, count = 16) {
      _origBurst(pos, type, litePerfMode ? Math.min(14, Math.ceil(count * 0.55)) : count);
      trimFxArrays();
    };
  }

  if (typeof spawnMoveTrail === 'function') {
    let lastTrailGate = 0;
    const _origTrail = spawnMoveTrail;
    spawnMoveTrail = function (pos, dir, kind) {
      const now = performance.now();
      if (litePerfMode && now - lastTrailGate < 52) return;
      lastTrailGate = now;
      _origTrail(pos, dir, kind);
      trimFxArrays();
    };
  }

  function applyPerfSettings() {
    document.body.classList.toggle('ut-lite-perf', !!litePerfMode);
    if (typeof renderer !== 'undefined' && renderer) {
      const dpr = window.devicePixelRatio || 1;
      renderer.setPixelRatio(Math.min(dpr, litePerfMode ? 1.25 : 1.85));
      renderer.shadowMap.type = litePerfMode ? THREE.BasicShadowMap : THREE.PCFSoftShadowMap;
      renderer.shadowMap.needsUpdate = true;
    }
    if (typeof scene !== 'undefined' && scene) {
      scene.traverse(obj => {
        if (obj.isDirectionalLight && obj.shadow && obj.shadow.mapSize) {
          const sz = litePerfMode ? 1024 : 2048;
          if (obj.shadow.mapSize.width !== sz) {
            obj.shadow.mapSize.set(sz, sz);
            if (obj.shadow.map) { obj.shadow.map.dispose(); obj.shadow.map = null; }
          }
        }
      });
    }
    const btn = document.getElementById('btn-toggle-lite-perf');
    if (btn) {
      btn.textContent = litePerfMode ? '⚡ Mode Ringan 60FPS: ON' : '✨ Grafis Maksimal: ON';
      btn.className = `btn-juicy w-full py-1.5 px-2.5 rounded-xl text-[11px] font-black border transition ${
        litePerfMode
          ? 'bg-sky-100 text-sky-950 border-sky-300'
          : 'bg-indigo-100 text-indigo-950 border-indigo-300'
      }`;
    }
  }

  function injectPerfToggleUI() {
    if (document.getElementById('btn-toggle-lite-perf')) return;
    const anchorCard = document.getElementById('ut-comfort-cam-card') || document.getElementById('arena-hero-card');
    if (!anchorCard) return;
    const btn = document.createElement('button');
    btn.id = 'btn-toggle-lite-perf';
    btn.type = 'button';
    btn.onclick = () => {
      if (typeof sfx !== 'undefined') sfx.playClick();
      litePerfMode = !litePerfMode;
      try { localStorage.setItem('ut3d_lite_perf', litePerfMode ? '1' : '0'); } catch (e) {}
      applyPerfSettings();
      if (typeof showToast === 'function') {
        showToast(litePerfMode ? '⚡ Mode Ringan 60FPS AKTIF (Anti-lemot & hemat baterai)!' : '✨ Mode Grafis Penuh AKTIF!');
      }
    };
    anchorCard.appendChild(btn);
    applyPerfSettings();
  }

  // Persingkat jeda kosong antar giliran supaya tempo permainan lebih responsif
  if (typeof sleep === 'function') {
    const _origSleep = sleep;
    sleep = function (ms) {
      if (ms === 2200) return _origSleep(1250);
      if (ms === 950) return _origSleep(520);
      return _origSleep(ms);
    };
  }

  // Pangkas node events Firebase Mabar secara berkala agar koneksi selalu ngebut
  function hookMabarEventPruning() {
    if (!window.Mabar || window.Mabar.__prunedHooked) return;
    window.Mabar.__prunedHooked = true;
    const _origTurnFin = window.Mabar.onTurnFinished;
    window.Mabar.onTurnFinished = function () {
      if (_origTurnFin) _origTurnFin();
      try {
        if (window.Mabar.mode === 'host' && typeof firebase !== 'undefined') {
          const codeEl = document.getElementById('mabar-room-code-display');
          const code = codeEl ? codeEl.textContent.trim() : '';
          if (code && code.length >= 4) {
            firebase.database().ref(`rooms/${code}/events`).limitToFirst(25).once('value', snap => {
              const keys = [];
              snap.forEach(ch => { keys.push(ch.key); });
              if (keys.length > 10) {
                const updates = {};
                keys.slice(0, keys.length - 8).forEach(k => { updates[k] = null; });
                firebase.database().ref(`rooms/${code}/events`).update(updates).catch(() => {});
              }
            }).catch(() => {});
          }
        }
      } catch (e) {}
    };
  }

  // =======================================================================
  // BAGIAN 2: PERTARUNGAN 3D GAYA TEKKEN (DURASI TEPAT 10 DETIK!)
  // =======================================================================
  function getTekkenFighterData(char) {
    const id = (char && char.id) || '';
    // Transformers
    if (id === 'tf_optimus')   return { style: 'Heavy Prime Brawler',   rageName: 'ENERGON AXE SLASH!!',      colA: 0xdc2626, colB: 0x38bdf8, fx: 'axe',      grad: 'from-red-600 via-blue-600 to-amber-400' };
    if (id === 'tf_bumblebee') return { style: 'Agile Kickboxer',       rageName: 'STINGER PLASMA BARRAGE!!', colA: 0xfacc15, colB: 0x38bdf8, fx: 'plasma',   grad: 'from-yellow-400 via-amber-500 to-cyan-500' };
    if (id === 'tf_megatron')  return { style: 'Decepticon Warlord',    rageName: 'FUSION CANNON BLAST!!',    colA: 0x7e22ce, colB: 0xef4444, fx: 'beam',     grad: 'from-slate-800 via-purple-700 to-red-600' };
    if (id === 'tf_drift')     return { style: 'Cyber Samurai',         rageName: 'DUAL KATANA IAIDO!!',      colA: 0x1d4ed8, colB: 0x22d3ee, fx: 'slash',    grad: 'from-blue-700 via-cyan-500 to-amber-400' };
    if (id === 'tf_grimlock')  return { style: 'Mecha-Rex Juggernaut',  rageName: 'METEOR FLAIL & FLAME!!',   colA: 0xd97706, colB: 0xf97316, fx: 'fire',     grad: 'from-amber-600 via-orange-600 to-red-600' };
    // Avengers
    if (id === 'ironman')      return { style: 'Repulsor Striker',      rageName: 'MK-85 UNIBEAM CANNON!!',   colA: 0xdc2626, colB: 0x38bdf8, fx: 'beam',     grad: 'from-red-600 via-amber-500 to-cyan-400' };
        // Justice League
    if (id === 'jl_superman')    return { style: 'Kryptonian Brawler',  rageName: 'HEAT VISION SOLAR PUNCH!!', colA: 0x1d4ed8, colB: 0xef4444, fx: 'beam',      grad: 'from-blue-600 via-red-600 to-amber-400' };
    if (id === 'jl_batman')      return { style: 'Dark Knight Martial', rageName: 'BATARANG NIGHTMARE!!',      colA: 0x1e293b, colB: 0xfacc15, fx: 'slash',     grad: 'from-slate-900 via-slate-700 to-amber-400' };
    if (id === 'jl_wonderwoman') return { style: 'Amazon Warrior Arts', rageName: 'LASSO OF TRUTH SLASH!!',    colA: 0xb91c1c, colB: 0xfacc15, fx: 'slash',     grad: 'from-red-700 via-amber-500 to-blue-700' };
    if (id === 'jl_flash')       return { style: 'Speed Force Striker', rageName: 'INFINITE MASS PUNCH!!',     colA: 0xdc2626, colB: 0xfacc15, fx: 'lightning', grad: 'from-red-600 via-orange-500 to-yellow-300' };
    if (id === 'jl_cyborg')      return { style: 'Cybernetic Artillery',rageName: 'WHITE NOISE CANNON!!',      colA: 0x38bdf8, colB: 0xef4444, fx: 'beam',      grad: 'from-slate-700 via-cyan-500 to-red-500' };

    if (id === 'cap')          return { style: 'Shield Martial Arts',   rageName: 'VIBRANIUM SHIELD THROW!!', colA: 0x1d4ed8, colB: 0xef4444, fx: 'shield',   grad: 'from-blue-700 via-red-600 to-slate-200' };
    if (id === 'thor')         return { style: 'Asgardian Brawler',     rageName: 'MJOLNIR THUNDER STRIKE!!', colA: 0x38bdf8, colB: 0xfacc15, fx: 'lightning',grad: 'from-slate-800 via-sky-500 to-yellow-400' };
    if (id === 'spiderman')    return { style: 'Acrobatic Web-Fu',      rageName: 'IRON SPIDER METEOR KICK!!',colA: 0xdc2626, colB: 0xffffff, fx: 'web',      grad: 'from-red-600 via-rose-500 to-blue-700' };
    if (id === 'hulk')         return { style: 'Berserker Heavyweight', rageName: 'GAMMA WORLD BREAKER!!',    colA: 0x16a34a, colB: 0x84cc16, fx: 'smash',    grad: 'from-emerald-700 via-green-500 to-lime-400' };
    // Naruto
    if (id === 'naruto')       return { style: 'Uzumaki Taijutsu',      rageName: 'ODAMA RASENGAN!!',         colA: 0xf97316, colB: 0x38bdf8, fx: 'rasengan', grad: 'from-orange-500 via-amber-400 to-cyan-500' };
    if (id === 'sasuke')       return { style: 'Uchiha Kenjutsu',       rageName: 'CHIDORI KIRIN STRIKE!!',   colA: 0x4f46e5, colB: 0x38bdf8, fx: 'lightning',grad: 'from-indigo-800 via-purple-600 to-cyan-400' };
    if (id === 'sakura')       return { style: 'Chakra Powerhouse',     rageName: 'CHERRY BLOSSOM IMPACT!!',  colA: 0xec4899, colB: 0xfbcfe8, fx: 'smash',    grad: 'from-pink-600 via-rose-500 to-amber-300' };
    if (id === 'kakashi')      return { style: 'Copy Ninja Taijutsu',   rageName: 'RAIKIRI LIGHTNING BLADE!!',colA: 0x0d9488, colB: 0x38bdf8, fx: 'lightning',grad: 'from-teal-700 via-cyan-500 to-sky-300' };
    if (id === 'hinata')       return { style: 'Hyuga Gentle Fist',     rageName: 'TWIN LION FISTS!!',        colA: 0x7e22ce, colB: 0xc084fc, fx: 'beam',     grad: 'from-purple-700 via-indigo-500 to-fuchsia-400' };
    // BoBoiBoy
    if (id === 'bbb_halilintar') return { style: 'Lightning Blade Arts',rageName: 'TETAKAN HALILINTAR!!',     colA: 0xdc2626, colB: 0xfacc15, fx: 'slash',    grad: 'from-slate-900 via-red-600 to-yellow-400' };
    if (id === 'bbb_gempa')    return { style: 'Earth Golem Fist',      rageName: 'TUMBUKAN GOLEM TANAH!!',   colA: 0xb45309, colB: 0xf59e0b, fx: 'smash',    grad: 'from-amber-800 via-orange-600 to-yellow-400' };
    if (id === 'bbb_taufan')   return { style: 'Cyclone Acrobat',       rageName: 'GERUDI TAUFAN!!',          colA: 0x0284c7, colB: 0x38bdf8, fx: 'rasengan', grad: 'from-sky-600 via-cyan-500 to-indigo-500' };
    if (id === 'bbb_blaze')    return { style: 'Inferno Striker',       rageName: 'CAKERA API BERAPI!!',      colA: 0xea580c, colB: 0xfacc15, fx: 'fire',     grad: 'from-red-600 via-orange-500 to-yellow-400' };
    if (id === 'bbb_ais')      return { style: 'Frost Archer',          rageName: 'MERIAM PEMBEKU AIS!!',     colA: 0x06b6d4, colB: 0xe0f2fe, fx: 'ice',      grad: 'from-cyan-600 via-sky-400 to-white' };
    // Pokemon
    if (id === 'pikachu')      return { style: 'Volt Quick-Attack',     rageName: '100.000 VOLT THUNDER!!',   colA: 0xfacc15, colB: 0xfef08a, fx: 'lightning',grad: 'from-yellow-400 via-amber-500 to-orange-500' };
    if (id === 'charmander')   return { style: 'Dragon Claw & Flame',   rageName: 'INFERNO FLAMETHROWER!!',   colA: 0xf97316, colB: 0xfacc15, fx: 'fire',     grad: 'from-red-600 via-orange-500 to-yellow-400' };
    if (id === 'squirtle')     return { style: 'Shell Spin Kung-Fu',    rageName: 'MEGA HYDRO PUMP!!',        colA: 0x0284c7, colB: 0x38bdf8, fx: 'water',    grad: 'from-blue-600 via-cyan-500 to-sky-300' };
    if (id === 'bulbasaur')    return { style: 'Vine Whip Striker',     rageName: 'SOLAR BEAM BLAST!!',       colA: 0x16a34a, colB: 0x4ade80, fx: 'beam',     grad: 'from-emerald-700 via-green-500 to-lime-300' };
    if (id === 'eevee')        return { style: 'Fairy Swift Rush',      rageName: 'STARLIGHT SWIFT STORM!!',  colA: 0xf472b6, colB: 0xfacc15, fx: 'stars',    grad: 'from-amber-400 via-pink-500 to-purple-500' };
    // Bikini Bottom
    if (id === 'spongebob')    return { style: 'Krabby Karate',         rageName: 'KARATE BUBBLE EXPLOSION!!',colA: 0xfacc15, colB: 0x38bdf8, fx: 'water',    grad: 'from-yellow-400 via-cyan-400 to-sky-500' };
    if (id === 'patrick')      return { style: 'Starfish Slammer',      rageName: 'PATRICK BELLY SLAM!!',     colA: 0xf472b6, colB: 0x84cc16, fx: 'smash',    grad: 'from-pink-500 via-rose-400 to-lime-400' };
    if (id === 'squidward')    return { style: 'Clarinet Maestro',      rageName: 'SONIC CLARINET BLAST!!',   colA: 0x14b8a6, colB: 0xa855f7, fx: 'beam',     grad: 'from-teal-600 via-cyan-500 to-purple-500' };
    if (id === 'mrkrabs')      return { style: 'Claw Heavyweight',      rageName: 'GIANT CLAW CRUSHER!!',     colA: 0xdc2626, colB: 0xfacc15, fx: 'smash',    grad: 'from-red-700 via-orange-500 to-amber-400' };
    if (id === 'sandy')        return { style: 'Texas Karate Master',   rageName: 'TEXAS TORNADO KICK!!',     colA: 0xd97706, colB: 0xf472b6, fx: 'slash',    grad: 'from-amber-500 via-pink-500 to-sky-500' };
    // Hot Wheels / Mobil / Naga / Hewan
    if (id === 'hw_bull')      return { style: 'Matador Drift Crusher', rageName: 'RAGING BULL HORN SLAM!!',  colA: 0xdc2626, colB: 0xfacc15, fx: 'fire',     grad: 'from-red-700 via-orange-500 to-amber-400' };
    if (char && (char.isHotWheels || char.isCar)) return { style: 'Nitro Drift Fighter', rageName: '360° NITRO BURNOUT BLAST!!', colA: 0xf97316, colB: 0x38bdf8, fx: 'fire', grad: 'from-orange-600 via-red-500 to-cyan-500' };
    if (char && char.isDragon) return { style: 'Sky Dragon Striker',    rageName: 'ROYAL DRAGON INFERNO!!',   colA: 0xdc2626, colB: 0xf97316, fx: 'fire',     grad: 'from-red-700 via-orange-500 to-yellow-400' };
    if (char && char.isGugu)   return { style: 'Snowboard Freestyle',   rageName: 'AVALANCHE SPIN SLAM!!',    colA: 0x38bdf8, colB: 0xffffff, fx: 'ice',      grad: 'from-sky-500 via-cyan-400 to-indigo-600' };
    return                            { style: 'Chibi Kung-Fu',         rageName: 'SUPER METEOR DROPKICK!!',  colA: 0xfacc15, colB: 0xf472b6, fx: 'stars',    grad: 'from-amber-400 via-pink-500 to-purple-600' };
  }

  function ensureTekkenModal() {
    let modal = document.getElementById('ut-tekken-modal');
    if (modal) return modal;

    modal = document.createElement('div');
    modal.id = 'ut-tekken-modal';
    modal.className = 'hidden fixed inset-0 z-[56] flex flex-col justify-between pointer-events-none select-none';
    modal.style.touchAction = 'manipulation';
    modal.innerHTML = `
      <!-- TOP ARCADE HUD (SLANTED TEKKEN HP BARS + 10s TIMER) -->
      <div class="w-full px-2.5 sm:px-6 pt-2.5 sm:pt-3.5 bg-gradient-to-b from-slate-950/85 via-slate-950/45 to-transparent">
        <div class="max-w-3xl mx-auto flex items-center gap-2 sm:gap-3">
          <!-- P1 LEFT -->
          <div class="flex-1 min-w-0">
            <div class="flex items-center justify-between gap-1 mb-1">
              <div class="flex items-center gap-1.5 min-w-0">
                <span id="tk-p1-av" class="w-7 h-7 sm:w-9 sm:h-9 rounded-lg flex items-center justify-center text-lg sm:text-xl border border-white shrink-0"></span>
                <div class="min-w-0">
                  <div id="tk-p1-name" class="font-display font-black text-xs sm:text-sm text-white truncate drop-shadow"></div>
                  <div id="tk-p1-style" class="text-[9px] font-extrabold text-cyan-300 truncate"></div>
                </div>
              </div>
              <span id="tk-p1-combo" class="hidden font-display font-black text-[11px] sm:text-xs text-amber-300 italic">2 HIT!</span>
            </div>
            <div class="w-full h-3.5 sm:h-4 bg-slate-900/90 rounded-sm border-2 border-white/80 overflow-hidden p-0.5 -skew-x-12 shadow-lg">
              <div id="tk-p1-hp" class="h-full bg-gradient-to-r from-emerald-400 via-yellow-300 to-amber-400 transition-all duration-150" style="width:100%"></div>
            </div>
          </div>

          <!-- CENTER 10-SEC TIMER -->
          <div class="shrink-0 flex flex-col items-center">
            <div class="px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 font-display font-black text-[9px] tracking-widest uppercase">K.O. DUEL</div>
            <div id="tk-timer" class="font-display font-black text-2xl sm:text-4xl text-white drop-shadow-[0_3px_8px_rgba(0,0,0,0.9)] leading-none mt-0.5">10</div>
          </div>

          <!-- P2 RIGHT -->
          <div class="flex-1 min-w-0">
            <div class="flex items-center justify-between gap-1 mb-1">
              <span id="tk-p2-combo" class="hidden font-display font-black text-[11px] sm:text-xs text-rose-300 italic">2 HIT!</span>
              <div class="flex items-center justify-end gap-1.5 min-w-0 ml-auto">
                <div class="min-w-0 text-right">
                  <div id="tk-p2-name" class="font-display font-black text-xs sm:text-sm text-white truncate drop-shadow"></div>
                  <div id="tk-p2-style" class="text-[9px] font-extrabold text-rose-300 truncate"></div>
                </div>
                <span id="tk-p2-av" class="w-7 h-7 sm:w-9 sm:h-9 rounded-lg flex items-center justify-center text-lg sm:text-xl border border-white shrink-0"></span>
              </div>
            </div>
            <div class="w-full h-3.5 sm:h-4 bg-slate-900/90 rounded-sm border-2 border-white/80 overflow-hidden p-0.5 skew-x-12 shadow-lg">
              <div id="tk-p2-hp" class="h-full ml-auto bg-gradient-to-l from-emerald-400 via-yellow-300 to-amber-400 transition-all duration-150" style="width:100%"></div>
            </div>
          </div>
        </div>
        <div id="tk-banner" class="text-center font-display font-black text-xs sm:text-sm text-amber-200 tracking-wide mt-1.5 drop-shadow"></div>
      </div>

      <!-- CENTER TAP ZONE & FLOATING DAMAGE -->
      <div id="tk-tap-zone" class="relative flex-1 w-full pointer-events-auto">
        <div id="tk-split-line" class="hidden absolute inset-y-6 left-1/2 w-0.5 bg-white/35 pointer-events-none"></div>
        <div id="tk-fx-layer" class="absolute inset-0 pointer-events-none overflow-hidden"></div>
      </div>

      <!-- BOTTOM CONTROLS (GUARD + RAGE ART GAUGE) -->
      <div class="w-full px-3 sm:px-6 pb-3 sm:pb-4 bg-gradient-to-t from-slate-950/90 via-slate-950/45 to-transparent pointer-events-auto">
        <div class="max-w-3xl mx-auto flex items-center justify-between gap-2">
          <!-- P1 CONTROLS -->
          <div id="tk-p1-ctrl" class="flex-1 flex items-center gap-1.5">
            <button id="tk-p1-guard" type="button" class="btn-juicy px-3 py-2 rounded-xl bg-slate-800/90 text-cyan-200 border-2 border-cyan-400/70 font-display font-black text-xs shrink-0">
              🛡️ GUARD
            </button>
            <button id="tk-p1-rage" type="button" disabled class="btn-juicy flex-1 py-2 px-2.5 rounded-xl bg-slate-800/80 text-slate-300 border-2 border-white/40 font-display font-black text-[11px] sm:text-xs truncate">
              🔥 RAGE 0%
            </button>
          </div>

          <div id="tk-hint-pill" class="hidden sm:block text-[10px] font-black text-white/85 bg-white/10 px-2.5 py-1 rounded-full whitespace-nowrap">
            👆 TAP SERANG • 🛡️ TAHAN TANGKIS
          </div>

          <!-- P2 CONTROLS (2P LOCAL) -->
          <div id="tk-p2-ctrl" class="hidden flex-1 flex items-center justify-end gap-1.5">
            <button id="tk-p2-rage" type="button" disabled class="btn-juicy flex-1 py-2 px-2.5 rounded-xl bg-slate-800/80 text-slate-300 border-2 border-white/40 font-display font-black text-[11px] sm:text-xs truncate">
              🔥 RAGE 0%
            </button>
            <button id="tk-p2-guard" type="button" class="btn-juicy px-3 py-2 rounded-xl bg-slate-800/90 text-rose-200 border-2 border-rose-400/70 font-display font-black text-xs shrink-0">
              🛡️ GUARD
            </button>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
    return modal;
  }

  // Pose sendi karakter saat menyerang, menendang, guard, atau terkena pukulan!
  function poseTekkenFighter(mesh, stateName, comboStep, tPhase, isCar) {
    if (!mesh || !mesh.userData) return;
    const ud = mesh.userData;
    const rig = ud._rig;

    if (isCar) {
      if (stateName === 'attack') {
        mesh.rotation.y += 0.36;
        mesh.rotation.z = Math.sin(tPhase * Math.PI) * -0.28;
      } else if (stateName === 'hurt') {
        mesh.rotation.z = Math.sin(tPhase * Math.PI * 3) * 0.42;
      }
      return;
    }

    // Jika karakter memakai rig multi-sendi (Avengers, BoBoiBoy, Pokémon, Hewan)
    if (rig && rig.torsoPivot) {
      if (stateName === 'attack') {
        if (comboStep === 1) {
          // Left Jab + Torso Twist
          rig.torsoPivot.rotation.y = 0.45 * tPhase;
          if (rig.armL && rig.armL.shoulder) {
            rig.armL.shoulder.rotation.set(-1.35 * tPhase, 0, -0.15);
            rig.armL.elbow.rotation.x = -0.20;
          } else if (rig.armL) {
            rig.armL.rotation.x = -1.25 * tPhase;
          }
        } else if (comboStep === 2) {
          // Right Cross / Uppercut
          rig.torsoPivot.rotation.y = -0.52 * tPhase;
          rig.torsoPivot.rotation.x = -0.15 * tPhase;
          if (rig.armR && rig.armR.shoulder) {
            rig.armR.shoulder.rotation.set(-1.55 * tPhase, 0, 0.15);
            rig.armR.elbow.rotation.x = -0.25;
          } else if (rig.armR) {
            rig.armR.rotation.x = -1.35 * tPhase;
          }
        } else {
          // High Spinning Roundhouse Kick!
          rig.torsoPivot.rotation.z = -0.35 * tPhase;
          rig.torsoPivot.rotation.y = -0.45 * tPhase;
          if (rig.legR && rig.legR.hip) {
            rig.legR.hip.rotation.x = -1.45 * tPhase;
            rig.legR.knee.rotation.x = 0.25 * tPhase;
          } else if (rig.footR) {
            rig.footR.rotation.x = -1.25 * tPhase;
          }
        }
      } else if (stateName === 'guard') {
        rig.torsoPivot.rotation.x = 0.16;
        if (rig.armL && rig.armL.shoulder && rig.armR && rig.armR.shoulder) {
          rig.armL.shoulder.rotation.set(-1.15, 0.35, 0.25);
          rig.armR.shoulder.rotation.set(-1.15, -0.35, -0.25);
          rig.armL.elbow.rotation.x = -1.25;
          rig.armR.elbow.rotation.x = -1.25;
        }
      } else if (stateName === 'hurt') {
        rig.torsoPivot.rotation.x = -0.36 * tPhase;
        if (rig.headPivot) rig.headPivot.rotation.x = -0.35 * tPhase;
      } else {
        // Fighting Stance Idle
        rig.torsoPivot.rotation.y = 0.22;
        rig.torsoPivot.rotation.x = 0.06;
        if (rig.armL && rig.armL.shoulder && rig.armR && rig.armR.shoulder) {
          rig.armL.shoulder.rotation.set(-0.75, 0, -0.22);
          rig.armR.shoulder.rotation.set(-0.62, 0,  0.22);
          rig.armL.elbow.rotation.x = -0.95;
          rig.armR.elbow.rotation.x = -0.85;
        }
      }
      return;
    }

    // Untuk Transformers Robot, Naruto, SpongeBob, GuGu, Naga (ud.armL / ud.armR / ud.legL / ud.legR)
    if (stateName === 'attack') {
      if (comboStep === 1 && ud.armL) {
        ud.armL.rotation.x = -1.45 * tPhase;
      } else if (comboStep === 2 && ud.armR) {
        ud.armR.rotation.x = -1.55 * tPhase;
      } else if (ud.legR) {
        ud.legR.rotation.x = -1.35 * tPhase;
        mesh.rotation.z = -0.28 * tPhase;
      }
    } else if (stateName === 'guard') {
      if (ud.armL) ud.armL.rotation.set(-1.2, 0, 0.3);
      if (ud.armR) ud.armR.rotation.set(-1.2, 0, -0.3);
    } else if (stateName === 'hurt') {
      mesh.rotation.x = -0.34 * tPhase;
    } else {
      if (ud.armL) ud.armL.rotation.set(-0.65, 0, -0.18);
      if (ud.armR) ud.armR.rotation.set(-0.55, 0,  0.18);
      if (ud.legL) ud.legL.rotation.set(0, 0, 0);
      if (ud.legR) ud.legR.rotation.set(0, 0, 0);
    }
  }

  // =======================================================================
  // OVERRIDE runInteractiveBattleVS: 100% TEKKEN 3D DUEL (10 DETIK)
  // =======================================================================
  runInteractiveBattleVS = function (p1, p2) {
    return new Promise(resolve => {
      // Tutup modal battle lama jika masih terbuka
      document.getElementById('battle-vs-modal')?.classList.add('hidden');
      document.getElementById('ut-ctr-race-overlay')?.classList.add('hidden');

      const modal = ensureTekkenModal();
      isBattleVSActive = true;

      const isMabar = !!(window.Mabar && window.Mabar.isActive());
      const p1Human = !p1.isBot && !isMabar;
      const p2Human = !p2.isBot && !isMabar;
      const isSplit2P = p1Human && p2Human;

      const f1 = getTekkenFighterData(p1.char);
      const f2 = getTekkenFighterData(p2.char);
      const isCar1 = !!p1.char.isCar || !!p1.char.isHotWheels;
      const isCar2 = !!p2.char.isCar || !!p2.char.isHotWheels;

      const centerPos = getTilePosition(p1.tile);
      const p1OrigPos = p1.mesh.position.clone();
      const p2OrigPos = p2.mesh.position.clone();
      const p1Scale = p1.evoLevel >= 2 ? 1.24 : (p1.evoLevel === 1 ? 1.15 : 1.0);
      const p2Scale = p2.evoLevel >= 2 ? 1.24 : (p2.evoLevel === 1 ? 1.15 : 1.0);

      const p1Base = centerPos.clone().add(new THREE.Vector3(-1.32, 0.14, 0));
      const p2Base = centerPos.clone().add(new THREE.Vector3( 1.32, 0.14, 0));
      p1.mesh.position.copy(p1Base);
      p2.mesh.position.copy(p2Base);
      p1.mesh.rotation.order = 'YXZ';
      p2.mesh.rotation.order = 'YXZ';
      p1.mesh.rotation.set(0,  Math.PI / 2, 0);
      p2.mesh.rotation.set(0, -Math.PI / 2, 0);

      // Ring Arena Tekken 3D sementara di sekitar kotak pertarungan
      const arenaGroup = new THREE.Group();
      arenaGroup.position.set(centerPos.x, centerPos.y + 0.08, centerPos.z);
      const ringOuter = new THREE.Mesh(
        new THREE.RingGeometry(2.15, 2.38, 8),
        new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide })
      );
      ringOuter.rotation.x = -Math.PI / 2;
      const ringFloor = new THREE.Mesh(
        new THREE.CircleGeometry(2.15, 8),
        new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.62, side: THREE.DoubleSide })
      );
      ringFloor.rotation.x = -Math.PI / 2;
      ringFloor.position.y = -0.01;
      arenaGroup.add(ringOuter, ringFloor);
      scene.add(arenaGroup);

      // Kamera Tekken Side-Angle Fokus Tinggi
      isChaseCam = false;
      targetFov = 38;
      controlsTargetPos.set(centerPos.x, centerPos.y + 0.85, centerPos.z);
      cameraTargetPos.set(centerPos.x, centerPos.y + 2.15, centerPos.z + 5.2);
      isCameraLerping = true;

      // Isi HUD Tekken
      document.getElementById('tk-p1-av').textContent = p1.char.emoji;
      document.getElementById('tk-p1-av').className = `w-7 h-7 sm:w-9 sm:h-9 rounded-lg ${p1.char.bg} flex items-center justify-center text-lg sm:text-xl border border-white shrink-0`;
      document.getElementById('tk-p1-name').textContent = `${p1.isBot ? '🤖 ' : ''}${p1.name}`;
      document.getElementById('tk-p1-style').textContent = f1.style;

      document.getElementById('tk-p2-av').textContent = p2.char.emoji;
      document.getElementById('tk-p2-av').className = `w-7 h-7 sm:w-9 sm:h-9 rounded-lg ${p2.char.bg} flex items-center justify-center text-lg sm:text-xl border border-white shrink-0`;
      document.getElementById('tk-p2-name').textContent = `${p2.isBot ? '🤖 ' : ''}${p2.name}`;
      document.getElementById('tk-p2-style').textContent = f2.style;

      const hp1El = document.getElementById('tk-p1-hp');
      const hp2El = document.getElementById('tk-p2-hp');
      const cmb1El = document.getElementById('tk-p1-combo');
      const cmb2El = document.getElementById('tk-p2-combo');
      const timerEl = document.getElementById('tk-timer');
      const bannerEl = document.getElementById('tk-banner');
      const tapZone = document.getElementById('tk-tap-zone');
      const splitLine = document.getElementById('tk-split-line');
      const fxLayer = document.getElementById('tk-fx-layer');
      const ctrl1 = document.getElementById('tk-p1-ctrl');
      const ctrl2 = document.getElementById('tk-p2-ctrl');
      const btnGuard1 = document.getElementById('tk-p1-guard');
      const btnGuard2 = document.getElementById('tk-p2-guard');
      const btnRage1 = document.getElementById('tk-p1-rage');
      const btnRage2 = document.getElementById('tk-p2-rage');

      fxLayer.innerHTML = '';
      splitLine.classList.toggle('hidden', !isSplit2P);
      ctrl1.classList.toggle('hidden', !p1Human);
      ctrl2.classList.toggle('hidden', !isSplit2P);
      bannerEl.textContent = isMabar
        ? `⚔️ TEKKEN DUEL 10 DETIK: ${p1.name} VS ${p2.name}!`
        : (isSplit2P ? `⚔️ TAP KIRI (${p1.name}) VS TAP KANAN (${p2.name})!` : `⚔️ TAP LAYAR UNTUK KOMBO • TAHAN GUARD • PAKAI RAGE ART!`);

      modal.classList.remove('hidden');

      let hp1 = 100, hp2 = 100;
      let rage1 = 0, rage2 = 0;
      let combo1 = 0, combo2 = 0;
      let step1 = 0, step2 = 0;
      let guard1 = false, guard2 = false;
      let finished = false;
      let lastHit1 = 0, lastHit2 = 0;
      let zoomHold = 0;

      // State animasi 3D per petarung
      const anim1 = { mode: 'idle', timer: 0, dur: 0.28, step: 1, isRage: false };
      const anim2 = { mode: 'idle', timer: 0, dur: 0.28, step: 1, isRage: false };

      const detRng = seededRand(`${boardSeed}_tk10_${p1.id}_${p2.id}_${p1.tile}_${p1.stats?.rolls || 0}`);

      function syncHud() {
        hp1 = Math.max(0, Math.round(hp1));
        hp2 = Math.max(0, Math.round(hp2));
        hp1El.style.width = `${hp1}%`;
        hp2El.style.width = `${hp2}%`;
        hp1El.className = `h-full transition-all duration-150 ${hp1 <= 28 ? 'bg-gradient-to-r from-red-600 to-rose-400 animate-pulse' : 'bg-gradient-to-r from-emerald-400 via-yellow-300 to-amber-400'}`;
        hp2El.className = `h-full ml-auto transition-all duration-150 ${hp2 <= 28 ? 'bg-gradient-to-l from-red-600 to-rose-400 animate-pulse' : 'bg-gradient-to-l from-emerald-400 via-yellow-300 to-amber-400'}`;

        if (combo1 >= 2) { cmb1El.textContent = `${combo1} HIT COMBO!`; cmb1El.classList.remove('hidden'); }
        else cmb1El.classList.add('hidden');
        if (combo2 >= 2) { cmb2El.textContent = `${combo2} HIT COMBO!`; cmb2El.classList.remove('hidden'); }
        else cmb2El.classList.add('hidden');

        const r1Ready = rage1 >= 100 && p1Human && !finished;
        const r2Ready = rage2 >= 100 && p2Human && !finished;
        btnRage1.disabled = !r1Ready;
        btnRage2.disabled = !r2Ready;
        btnRage1.textContent = r1Ready ? `🔥 ${f1.rageName}` : `🔥 RAGE ${Math.min(100, Math.round(rage1))}%`;
        btnRage2.textContent = r2Ready ? `🔥 ${f2.rageName}` : `🔥 RAGE ${Math.min(100, Math.round(rage2))}%`;
        btnRage1.className = `btn-juicy flex-1 py-2 px-2.5 rounded-xl font-display font-black text-[11px] sm:text-xs truncate border-2 ${
          r1Ready ? `bg-gradient-to-r ${f1.grad} text-white border-white animate-pulse shadow-lg` : 'bg-slate-800/80 text-slate-300 border-white/40'
        }`;
        btnRage2.className = `btn-juicy flex-1 py-2 px-2.5 rounded-xl font-display font-black text-[11px] sm:text-xs truncate border-2 ${
          r2Ready ? `bg-gradient-to-r ${f2.grad} text-white border-white animate-pulse shadow-lg` : 'bg-slate-800/80 text-slate-300 border-white/40'
        }`;
      }

      function popFloatText(side, text, colorClass = 'text-white text-lg sm:text-2xl') {
        const el = document.createElement('div');
        el.className = `ut-tk-dmg absolute font-display font-black drop-shadow-[0_3px_8px_rgba(0,0,0,0.9)] whitespace-nowrap ${colorClass}`;
        el.style.left = side === 1 ? '32%' : '68%';
        el.style.top = `${34 + Math.random() * 14}%`;
        el.textContent = text;
        fxLayer.appendChild(el);
        setTimeout(() => el.remove(), 650);
      }

      // Efek 3D Jurus Spesial sesuai masing-masing karakter!
      function spawnCharacterRage3DFX(attackerSide, fData, fromPos, toPos) {
        const dir = new THREE.Vector3().subVectors(toPos, fromPos).normalize();
        if (typeof spawnShockwaveRing === 'function') {
          spawnShockwaveRing(toPos, fData.colA, 3.6, 0.55);
          spawnShockwaveRing(toPos, fData.colB, 2.4, 0.42);
        }
        if (typeof spawnBurstParticles === 'function') {
          spawnBurstParticles(toPos, fData.fx === 'smash' ? 'gamma' : 'ladder', 26);
        }
        if ((fData.fx === 'fire' || fData.fx === 'plasma') && typeof spawnFireBreath === 'function') {
          spawnFireBreath(fromPos.clone().add(new THREE.Vector3(0, 0.65, 0)), dir, 1.35, 8);
        }
        if (fData.fx === 'beam' || fData.fx === 'lightning' || fData.fx === 'rasengan' || fData.fx === 'slash') {
          const beam = new THREE.Mesh(
            new THREE.CylinderGeometry(0.14, 0.24, 2.6, 10),
            new THREE.MeshBasicMaterial({ color: fData.colB, transparent: true, opacity: 0.90 })
          );
          const mid = new THREE.Vector3().addVectors(fromPos, toPos).multiplyScalar(0.5);
          beam.position.set(mid.x, mid.y + 0.65, mid.z);
          beam.rotation.z = Math.PI / 2;
          arenaGroup.add(beam);
          setTimeout(() => {
            arenaGroup.remove(beam);
            disposeObject3D(beam);
          }, 260);
        }
      }

      function executeStrike(side, isRage = false) {
        if (finished) return;
        const now = performance.now();
        if (!isRage) {
          if (side === 1 && now - lastHit1 < 185) return;
          if (side === 2 && now - lastHit2 < 185) return;
        }
        if (side === 1) lastHit1 = now; else lastHit2 = now;

        const rVal = isMabar ? detRng() : Math.random();
        const isTargetGuarding = side === 1 ? guard2 : guard1;
        const fData = side === 1 ? f1 : f2;

        if (side === 1) {
          step1 = (step1 % 3) + 1;
          anim1.mode = 'attack'; anim1.timer = 0; anim1.dur = isRage ? 0.48 : 0.26; anim1.step = isRage ? 3 : step1; anim1.isRage = isRage;
          if (isRage) rage1 = 0; else rage1 = Math.min(100, rage1 + 24);
        } else {
          step2 = (step2 % 3) + 1;
          anim2.mode = 'attack'; anim2.timer = 0; anim2.dur = isRage ? 0.48 : 0.26; anim2.step = isRage ? 3 : step2; anim2.isRage = isRage;
          if (isRage) rage2 = 0; else rage2 = Math.min(100, rage2 + 24);
        }

        let rawDmg = isRage ? (28 + Math.floor(rVal * 9)) : (8 + Math.floor(rVal * 6) + ((side === 1 ? step1 : step2) === 3 ? 4 : 0));
        if (isTargetGuarding && !isRage) rawDmg = Math.max(2, Math.round(rawDmg * 0.25));
        else if (isTargetGuarding && isRage) rawDmg = Math.round(rawDmg * 0.65);

        const targetPos = side === 1 ? p2Base : p1Base;
        const attackerPos = side === 1 ? p1Base : p2Base;

        if (side === 1) {
          hp2 = Math.max(0, hp2 - rawDmg);
          combo1 = isTargetGuarding ? 0 : combo1 + 1;
          combo2 = 0;
          if (!isTargetGuarding) { anim2.mode = 'hurt'; anim2.timer = 0; anim2.dur = isRage ? 0.44 : 0.24; }
          popFloatText(
            2,
            isRage ? `💥 ${f1.rageName} -${rawDmg}!` : (isTargetGuarding ? `🛡️ BLOCK! -${rawDmg}` : (step1 === 3 ? `🦶 KICK! -${rawDmg}` : `👊 -${rawDmg}`)),
            isRage ? 'text-amber-300 text-xl sm:text-3xl' : (isTargetGuarding ? 'text-cyan-300 text-base sm:text-xl' : 'text-white text-lg sm:text-2xl')
          );
        } else {
          hp1 = Math.max(0, hp1 - rawDmg);
          combo2 = isTargetGuarding ? 0 : combo2 + 1;
          combo1 = 0;
          if (!isTargetGuarding) { anim1.mode = 'hurt'; anim1.timer = 0; anim1.dur = isRage ? 0.44 : 0.24; }
          popFloatText(
            1,
            isRage ? `💥 ${f2.rageName} -${rawDmg}!` : (isTargetGuarding ? `🛡️ BLOCK! -${rawDmg}` : (step2 === 3 ? `🦶 KICK! -${rawDmg}` : `👊 -${rawDmg}`)),
            isRage ? 'text-amber-300 text-xl sm:text-3xl' : (isTargetGuarding ? 'text-rose-300 text-base sm:text-xl' : 'text-white text-lg sm:text-2xl')
          );
        }

        if (isRage) {
          bannerEl.textContent = `🔥 RAGE ART: ${side === 1 ? p1.name : p2.name} — ${fData.rageName}`;
          zoomHold = 0.55;
          spawnCharacterRage3DFX(side, fData, attackerPos, targetPos);
          if (typeof sfx !== 'undefined') sfx.playHulkSmash();
          if (typeof screenShake !== 'undefined' && !litePerfMode) screenShake = Math.max(screenShake, 0.30);
        } else {
          if (typeof spawnBurstParticles === 'function') spawnBurstParticles(targetPos.clone().add(new THREE.Vector3(0, 0.6, 0)), isTargetGuarding ? 'ladder' : 'dust', 8);
          if (typeof sfx !== 'undefined') {
            if (isTargetGuarding) sfx.playTone(320, 0.08, 'triangle', 0.12, 180);
            else if (sfx.playClash) sfx.playClash();
            else sfx.playShockwave();
          }
        }

        syncHud();
        if (hp1 <= 0 || hp2 <= 0) {
          endTekkenBattle(hp2 <= 0);
        }
      }

      // Input Tap Zona Pertarungan (1P atau 2P Split)
      const onZoneDown = (e) => {
        if (finished || isMabar) return;
        const rect = tapZone.getBoundingClientRect();
        const x = e.clientX - rect.left;
        if (isSplit2P) {
          executeStrike(x < rect.width * 0.5 ? 1 : 2, false);
        } else if (p1Human) {
          executeStrike(1, false);
        } else if (p2Human) {
          executeStrike(2, false);
        }
      };
      tapZone.addEventListener('pointerdown', onZoneDown);

      // Kontrol Guard & Rage Art
      const setG1 = (v) => { guard1 = v && p1Human && !finished; btnGuard1.classList.toggle('bg-cyan-500', guard1); btnGuard1.classList.toggle('text-slate-950', guard1); };
      const setG2 = (v) => { guard2 = v && p2Human && !finished; btnGuard2.classList.toggle('bg-rose-500', guard2); btnGuard2.classList.toggle('text-slate-950', guard2); };
      btnGuard1.onpointerdown = (e) => { e.stopPropagation(); setG1(true); };
      btnGuard1.onpointerup = btnGuard1.onpointerleave = btnGuard1.onpointercancel = () => setG1(false);
      btnGuard2.onpointerdown = (e) => { e.stopPropagation(); setG2(true); };
      btnGuard2.onpointerup = btnGuard2.onpointerleave = btnGuard2.onpointercancel = () => setG2(false);

      btnRage1.onclick = (e) => { e.stopPropagation(); if (rage1 >= 100 && p1Human) executeStrike(1, true); };
      btnRage2.onclick = (e) => { e.stopPropagation(); if (rage2 >= 100 && p2Human) executeStrike(2, true); };

      // AI Bot & Koreografi Mabar Otomatis (10 Detik Padat Aksi!)
      const aiTick = setInterval(() => {
        if (finished) return;
        const r = isMabar ? detRng() : Math.random();
        if (!p1Human) {
          guard1 = r < 0.16;
          if (!guard1) executeStrike(1, rage1 >= 100);
        }
        if (!p2Human) {
          const r2 = isMabar ? detRng() : Math.random();
          guard2 = r2 < 0.16;
          if (!guard2) executeStrike(2, rage2 >= 100);
        }
      }, isMabar ? 360 : 480);

      // Timer Tepat 10 Detik (update tiap 0.1s agar akurat!)
      const startTimeMs = performance.now();
      const FIGHT_DURATION_MS = 10000;
      timerEl.textContent = '10';
      if (typeof sfx !== 'undefined') sfx.playChargeUp();

      let lastFrame = performance.now();
      let rafId = null;

      function fightAnimLoop(now) {
        if (finished) return;
        rafId = requestAnimationFrame(fightAnimLoop);
        const dt = Math.min(0.05, (now - lastFrame) / 1000);
        lastFrame = now;

        const elapsedMs = now - startTimeMs;
        const remSec = Math.max(0, Math.ceil((FIGHT_DURATION_MS - elapsedMs) / 1000));
        timerEl.textContent = String(remSec);
        if (remSec <= 3) timerEl.className = 'font-display font-black text-2xl sm:text-4xl text-rose-400 animate-pulse drop-shadow leading-none mt-0.5';
        else timerEl.className = 'font-display font-black text-2xl sm:text-4xl text-white drop-shadow leading-none mt-0.5';

        if (elapsedMs >= FIGHT_DURATION_MS) {
          endTekkenBattle(hp1 >= hp2);
          return;
        }

        // Putar ring arena
        ringOuter.rotation.z += dt * 1.4;

        // Kamera zoom dramatis saat Rage Art
        if (zoomHold > 0) {
          zoomHold -= dt;
          targetFov = 31;
        } else {
          targetFov = 38;
        }

        // Update animasi 3D P1 & P2
        [
          { mesh: p1.mesh, base: p1Base, anim: anim1, isCar: isCar1, isGuard: guard1, dirSign: 1 },
          { mesh: p2.mesh, base: p2Base, anim: anim2, isCar: isCar2, isGuard: guard2, dirSign: -1 }
        ].forEach(fg => {
          const a = fg.anim;
          if (a.mode !== 'idle') {
            a.timer += dt;
            if (a.timer >= a.dur) {
              a.mode = fg.isGuard ? 'guard' : 'idle';
              a.timer = 0;
            }
          } else if (fg.isGuard) {
            a.mode = 'guard';
          }

          if (a.mode === 'attack') {
            const p = Math.sin((a.timer / a.dur) * Math.PI);
            const reach = a.isRage ? 1.55 : (a.step === 3 ? 1.32 : 1.05);
            const jumpH = a.isRage ? 0.68 : (a.step === 3 ? 0.42 : 0.14);
            fg.mesh.position.set(fg.base.x + fg.dirSign * p * reach, fg.base.y + p * jumpH, fg.base.z);
            poseTekkenFighter(fg.mesh, 'attack', a.step, p, fg.isCar);
          } else if (a.mode === 'hurt') {
            const p = Math.sin((a.timer / a.dur) * Math.PI);
            fg.mesh.position.set(fg.base.x - fg.dirSign * p * 0.58, fg.base.y + p * 0.25, fg.base.z);
            poseTekkenFighter(fg.mesh, 'hurt', 1, p, fg.isCar);
          } else if (a.mode === 'guard') {
            fg.mesh.position.lerp(fg.base, 0.25);
            poseTekkenFighter(fg.mesh, 'guard', 1, 1, fg.isCar);
          } else {
            const bob = Math.abs(Math.sin(now * 0.008)) * 0.06;
            fg.mesh.position.set(fg.base.x, fg.base.y + bob, fg.base.z);
            poseTekkenFighter(fg.mesh, 'idle', 1, 0, fg.isCar);
          }
        });
      }

      syncHud();
      rafId = requestAnimationFrame(fightAnimLoop);

      function endTekkenBattle(p1Won) {
        if (finished) return;
        finished = true;
        clearInterval(aiTick);
        if (rafId) cancelAnimationFrame(rafId);
        tapZone.removeEventListener('pointerdown', onZoneDown);
        btnGuard1.onpointerdown = btnGuard1.onpointerup = btnGuard1.onpointerleave = btnGuard1.onpointercancel = null;
        btnGuard2.onpointerdown = btnGuard2.onpointerup = btnGuard2.onpointerleave = btnGuard2.onpointercancel = null;

        const winner = p1Won ? p1 : p2;
        const loser = p1Won ? p2 : p1;
        const loserMesh = p1Won ? p2.mesh : p1.mesh;
        const loserSign = p1Won ? 1 : -1;

        // Pose Knockdown Tekken untuk yang kalah!
        loserMesh.rotation.z = loserSign * 1.35;
        loserMesh.position.y = centerPos.y + 0.24;
        bannerEl.textContent = `🏆 K.O.! ${winner.name.toUpperCase()} MENANG DUEL TEKKEN!`;
        if (typeof sfx !== 'undefined') sfx.playBonusSix();
        if (typeof spawnShockwaveRing === 'function') spawnShockwaveRing(loserMesh.position, 0xfacc15, 3.4, 0.55);

        setTimeout(() => {
          modal.classList.add('hidden');
          scene.remove(arenaGroup);
          disposeObject3D(arenaGroup);

          isBattleVSActive = false;
          targetFov = 45;

          [
            { m: p1.mesh, pos: p1OrigPos, sc: p1Scale },
            { m: p2.mesh, pos: p2OrigPos, sc: p2Scale }
          ].forEach(item => {
            item.m.position.copy(item.pos);
            item.m.rotation.set(0, 0, 0);
            item.m.scale.setScalar(item.sc);
            const ud = item.m.userData || {};
            if (ud._rig && ud._rig.torsoPivot) {
              ud._rig.torsoPivot.rotation.set(0, 0, 0);
              if (ud._rig.headPivot) ud._rig.headPivot.rotation.set(0, 0, 0);
              if (ud._rig.armL?.shoulder) { ud._rig.armL.shoulder.rotation.set(0, 0, 0); ud._rig.armL.elbow.rotation.set(0, 0, 0); }
              if (ud._rig.armR?.shoulder) { ud._rig.armR.shoulder.rotation.set(0, 0, 0); ud._rig.armR.elbow.rotation.set(0, 0, 0); }
              if (ud._rig.legL?.hip) { ud._rig.legL.hip.rotation.set(0, 0, 0); ud._rig.legL.knee.rotation.set(0, 0, 0); }
              if (ud._rig.legR?.hip) { ud._rig.legR.hip.rotation.set(0, 0, 0); ud._rig.legR.knee.rotation.set(0, 0, 0); }
            }
            if (ud.armL) ud.armL.rotation.set(0, 0, 0);
            if (ud.armR) ud.armR.rotation.set(0, 0, 0);
            if (ud.legL) ud.legL.rotation.set(0, 0, 0);
            if (ud.legR) ud.legR.rotation.set(0, 0, 0);
          });

          resolve(p1Won);
        }, 950);
      }
    });
  };

  window.addEventListener('load', () => {
    setTimeout(() => {
      injectPerfToggleUI();
      applyPerfSettings();
      hookMabarEventPruning();
    }, 520);
  });
})();