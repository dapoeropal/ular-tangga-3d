// =========================================================================
// GAMEPLAY-EXTRAS.JS — KARTU ITEM MARIO KART + FINAL LAP & SLOW-MOTION
// + CUACA DINAMIS REAL-TIME (HUJAN PETIR, ANGIN KENCANG, METEOR EMAS)
// =========================================================================
(function applyGameplayExtrasPack() {
  if (window.__UT3D_GAMEPLAY_EXTRAS_LOADED) return;
  window.__UT3D_GAMEPLAY_EXTRAS_LOADED = true;

  // =======================================================================
  // 1. CSS EFEK FINAL LAP, SLOW-MOTION & KILAT PETIR
  // =======================================================================
  if (!document.getElementById('ut3d-extras-style')) {
    const st = document.createElement('style');
    st.id = 'ut3d-extras-style';
    st.textContent = `
      @keyframes utFinalLapPulse {
        0%, 100% { box-shadow: inset 0 0 26px rgba(239, 68, 68, 0.42); }
        50%      { box-shadow: inset 0 0 58px rgba(250, 204, 21, 0.58); }
      }
      #ut-finallap-vignette {
        animation: utFinalLapPulse 1.25s ease-in-out infinite;
      }
      @keyframes utSlowmoZoom {
        0%   { opacity: 0; transform: scale(1.35); }
        20%  { opacity: 1; transform: scale(1.0); }
        80%  { opacity: 1; transform: scale(0.96); }
        100% { opacity: 0; transform: scale(0.90); }
      }
      .ut-slowmo-pop {
        animation: utSlowmoZoom 0.85s cubic-bezier(0.22, 1, 0.36, 1) forwards;
      }
      @keyframes utLightningFlash {
        0%   { opacity: 0.78; }
        25%  { opacity: 0.12; }
        45%  { opacity: 0.65; }
        100% { opacity: 0; }
      }
      .ut-lightning-active {
        animation: utLightningFlash 0.42s ease-out;
      }
    `;
    document.head.appendChild(st);
  }

  // =======================================================================
  // 2. KARTU ITEM / POWER-UP ALA MARIO KART (1 SLOT PER PEMAIN)
  // =======================================================================
  const ITEMS = {
    shield: { id: 'shield', icon: '🛡️', name: 'Perisai', desc: 'Kebal Ular & Jurang 1x!', grad: 'from-cyan-500 to-blue-600' },
    magnet: { id: 'magnet', icon: '🧲', name: 'Magnet', desc: 'Tarik maju ke belakang pemimpin!', grad: 'from-rose-500 to-indigo-600' },
    banana: { id: 'banana', icon: '🍌', name: 'Pisang', desc: 'Jebakan bikin lawan mundur -2!', grad: 'from-amber-400 to-orange-500' },
    swap:   { id: 'swap',   icon: '🔀', name: 'Tukar Posisi', desc: 'Tukar kotak dengan pemain terdepan!', grad: 'from-fuchsia-500 to-purple-600' }
  };
  const ITEM_KEYS = ['shield', 'magnet', 'banana', 'swap'];

  const bananaTrapsGroup = new THREE.Group();
  bananaTrapsGroup.name = 'ut3d_banana_traps';
  let extrasAttached = false;
  let bananaTraps = []; // [{ tile, ownerId, mesh }]
  let itemRollCounter = 0;

  function ensureExtrasGroups() {
    if (typeof scene === 'undefined' || !scene) return false;
    if (!extrasAttached) {
      extrasAttached = true;
      scene.add(bananaTrapsGroup, weatherGroup);
    }
    return true;
  }

  function clearGroupFast(grp) {
    while (grp.children.length) grp.remove(grp.children[0]);
  }

  function createBananaMesh3D(pos) {
    const g = new THREE.Group();
    const yMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.25, roughness: 0.35 });
    const tipMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.7 });
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const peel = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.34, 6), yMat);
      peel.position.set(Math.cos(a) * 0.14, 0.10, Math.sin(a) * 0.14);
      peel.rotation.z = -Math.cos(a) * 1.15;
      peel.rotation.x =  Math.sin(a) * 1.15;
      g.add(peel);
    }
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.045, 0.14, 6), tipMat);
    stem.position.y = 0.24;
    const warnRing = new THREE.Mesh(
      new THREE.RingGeometry(0.28, 0.36, 18),
      new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.72, side: THREE.DoubleSide })
    );
    warnRing.rotation.x = -Math.PI / 2;
    warnRing.position.y = 0.03;
    g.add(stem, warnRing);
    g.position.set(pos.x, pos.y + 0.04, pos.z);
    return g;
  }

  function attachShieldVisual(player) {
    if (!player || !player.mesh || player._shieldBubble) return;
    const bubble = new THREE.Mesh(
      new THREE.SphereGeometry(0.68, 18, 14),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0ea5e9,
        emissiveIntensity: 0.45,
        transparent: true,
        opacity: 0.28,
        roughness: 0.1,
        depthWrite: false
      })
    );
    bubble.position.y = 0.68;
    player.mesh.add(bubble);
    player._shieldBubble = bubble;
  }

  function removeShieldVisual(player) {
    if (!player) return;
    if (player._shieldBubble && player.mesh) {
      player.mesh.remove(player._shieldBubble);
    }
    player._shieldBubble = null;
    player._itemShield = false;
  }

  function grantItemToPlayer(player, preferredKey = null) {
    if (!player) return;
    if (window.Mabar && window.Mabar.isActive()) return; // Mode Mabar dijaga 100% sinkron
    itemRollCounter++;
    const key = preferredKey && ITEMS[preferredKey]
      ? preferredKey
      : ITEM_KEYS[(player.tile + itemRollCounter + Math.floor(Math.random() * 4)) % ITEM_KEYS.length];
    player.itemCard = key;
    const it = ITEMS[key];
    if (typeof showToast === 'function') {
      showToast(`🃏 ${player.name} dapat Kartu ${it.icon} ${it.name}!`);
    }
    syncItemButtonUI();
  }

  function ensureItemButtonUI() {
    let btn = document.getElementById('btn-use-item-card');
    if (!btn) {
      const rollBtn = document.getElementById('btn-roll');
      if (!rollBtn || !rollBtn.parentElement) return null;
      btn = document.createElement('button');
      btn.id = 'btn-use-item-card';
      btn.type = 'button';
      btn.className = 'hidden btn-juicy px-4 py-1.5 rounded-full text-white font-display font-bold text-xs sm:text-sm border-2 border-white shadow-xl flex items-center gap-1.5';
      btn.onclick = () => {
        if (typeof players !== 'undefined' && players[currentPlayerIdx]) {
          usePlayerItem(players[currentPlayerIdx]);
        }
      };
      rollBtn.parentElement.insertBefore(btn, rollBtn);
    }
    return btn;
  }

  function syncItemButtonUI() {
    const btn = ensureItemButtonUI();
    if (!btn) return;
    const isMabar = !!(window.Mabar && window.Mabar.isActive());
    const p = Array.isArray(players) ? players[currentPlayerIdx] : null;
    const canShow = !isMabar && p && !p.isBot && p.itemCard && ITEMS[p.itemCard] && !isAnimating && !isGameOver;

    if (!canShow) {
      btn.classList.add('hidden');
      return;
    }
    const it = ITEMS[p.itemCard];
    btn.className = `btn-juicy px-4 py-1.5 rounded-full text-white font-display font-bold text-xs sm:text-sm border-2 border-white shadow-xl flex items-center gap-1.5 bg-gradient-to-r ${it.grad}`;
    btn.innerHTML = `<span>${it.icon}</span><span>Pakai ${it.name}!</span>`;
  }

  async function usePlayerItem(player) {
    if (!player || !player.itemCard || isAnimating || isGameOver) return;
    const key = player.itemCard;
    const it = ITEMS[key];
    if (!it) return;

    isAnimating = true;
    player.itemCard = null;
    syncItemButtonUI();
    if (typeof syncDiceModeUI === 'function') syncDiceModeUI(isSingleDieTurn(player));

    const pIdx = players.findIndex(pl => pl.id === player.id);

    try {
      if (key === 'shield') {
        player._itemShield = true;
        attachShieldVisual(player);
        if (typeof sfx !== 'undefined') sfx.playBonusSix();
        if (typeof spawnShockwaveRing === 'function') spawnShockwaveRing(player.mesh.position, 0x38bdf8, 3.0, 0.5);
        showActionBanner(`🛡️ PERISAI AKTIF! ${player.name}`, `Kebal Ular & Jurang untuk 1x tabrakan!`, it.grad);
        await sleep(850);
      } else if (key === 'banana') {
        ensureExtrasGroups();
        const dropTile = player.tile;
        const pos = getTilePosition(dropTile);
        const mesh = createBananaMesh3D(pos);
        bananaTrapsGroup.add(mesh);
        bananaTraps.push({ tile: dropTile, ownerId: player.id, mesh });
        if (typeof sfx !== 'undefined') sfx.playClick();
        if (typeof spawnBurstParticles === 'function') spawnBurstParticles(pos, 'ladder', 14);
        showActionBanner(`🍌 JEBAKAN PISANG! ${player.name}`, `Kulit pisang ditaruh di Kotak ${dropTile}! Awas kepeleset -2!`, it.grad);
        await sleep(850);
      } else if (key === 'magnet') {
        const leader = [...players]
          .filter(o => o.id !== player.id && !o.finishedRank && o.tile > player.tile && o.tile < 99)
          .sort((a, b) => b.tile - a.tile)[0];

        const prevTile = player.tile;
        const destTile = leader ? Math.max(player.tile + 1, leader.tile - 1) : Math.min(98, player.tile + 5);
        if (typeof sfx !== 'undefined') sfx.playSpeedRing(2);
        if (typeof spawnShockwaveRing === 'function') spawnShockwaveRing(player.mesh.position, 0xf43f5e, 3.2, 0.55);
        showActionBanner(
          `🧲 MAGNET TURBO! ${player.name}`,
          leader ? `Tersedot maju menempel di belakang ${leader.name} (Kotak ${destTile})!` : `Sudah terdepan! Bonus maju ke Kotak ${destTile}!`,
          it.grad
        );
        player.tile = destTile;
        await animateHop(player, getPlayerSlotPosition(destTile, pIdx), 420, 0, 1);
        rearrangeTileOccupants(prevTile);
        rearrangeTileOccupants(destTile);
        await sleep(350);
      } else if (key === 'swap') {
        const target = [...players]
          .filter(o => o.id !== player.id && !o.finishedRank && o.tile > player.tile && o.tile < 100)
          .sort((a, b) => b.tile - a.tile)[0];

        if (target) {
          const tIdx = players.findIndex(pl => pl.id === target.id);
          const myOld = player.tile, tarOld = target.tile;
          player.tile = tarOld;
          target.tile = myOld;
          if (typeof sfx !== 'undefined') sfx.playEvolution();
          if (typeof spawnShockwaveRing === 'function') {
            spawnShockwaveRing(player.mesh.position, 0xd946ef, 3.2, 0.55);
            spawnShockwaveRing(target.mesh.position, 0xd946ef, 3.2, 0.55);
          }
          showActionBanner(`🔀 TUKAR POSISI! ${player.name} ⇄ ${target.name}`, `${player.name} naik ke Kotak ${tarOld} • ${target.name} ke Kotak ${myOld}!`, it.grad);
          await Promise.all([
            animateHop(player, getPlayerSlotPosition(tarOld, pIdx), 460, 0, 1),
            animateHop(target, getPlayerSlotPosition(myOld, tIdx), 460, 0, 1)
          ]);
          rearrangeTileOccupants(myOld);
          rearrangeTileOccupants(tarOld);
          await sleep(420);
        } else {
          // Sudah di posisi 1 -> beri bonus maju +3 biar kartu tidak mubazir
          const prevTile = player.tile;
          const destTile = Math.min(99, player.tile + 3);
          player.tile = destTile;
          if (typeof sfx !== 'undefined') sfx.playSpeedRing(2);
          showActionBanner(`🔀 KARTU BONUS! ${player.name}`, `Kamu sudah memimpin! Bonus maju +${destTile - prevTile} kotak!`, it.grad);
          await animateHop(player, getPlayerSlotPosition(destTile, pIdx), 320, 0, 1);
          rearrangeTileOccupants(prevTile);
          rearrangeTileOccupants(destTile);
          await sleep(300);
        }
      }
    } finally {
      isAnimating = false;
      updateHUD('Kartu dipakai! Sekarang lempar dadu! 🎲');
      syncItemButtonUI();
    }
  }

  async function checkBananaTrapForPlayer(player) {
    if (!player || !bananaTraps.length) return;
    const traversed = Array.isArray(player._traversedTiles) ? player._traversedTiles : [player.tile];
    const hitIdx = bananaTraps.findIndex(tr => tr.ownerId !== player.id && traversed.includes(tr.tile));
    if (hitIdx === -1) return;

    const trap = bananaTraps.splice(hitIdx, 1)[0];
    if (trap.mesh) bananaTrapsGroup.remove(trap.mesh);

    const pIdx = players.findIndex(pl => pl.id === player.id);
    const oldT = player.tile;
    const newT = Math.max(1, player.tile - 2);

    if (typeof sfx !== 'undefined') sfx.playGubrak();
    if (typeof screenShake !== 'undefined') screenShake = Math.max(screenShake, 0.25);
    if (typeof spawnBurstParticles === 'function') spawnBurstParticles(player.mesh.position, 'dust', 22);
    showActionBanner(`🍌 KEPELESET PISANG! ${player.name}`, `Menginjak jebakan di Kotak ${trap.tile} — mundur -2 langkah! 😵`, 'from-amber-500 via-orange-500 to-rose-500');

    player.tile = newT;
    await animateHop(player, getPlayerSlotPosition(newT, pIdx), 300, 0, 1);
    rearrangeTileOccupants(oldT);
    rearrangeTileOccupants(newT);
    await sleep(350);
  }

  // =======================================================================
  // 3. EFEK FINAL LAP (ZONA 91-100) & SLOW-MOTION MOMEN KRITIS (0.8 DETIK)
  // =======================================================================
  let finalLapActive = false;

  function ensureFinalLapAndSlowmoUI() {
    if (!document.getElementById('ut-finallap-vignette')) {
      const vig = document.createElement('div');
      vig.id = 'ut-finallap-vignette';
      vig.className = 'hidden fixed inset-0 z-10 pointer-events-none';
      document.body.appendChild(vig);
    }
    if (!document.getElementById('ut-slowmo-overlay')) {
      const sl = document.createElement('div');
      sl.id = 'ut-slowmo-overlay';
      sl.className = 'hidden fixed inset-0 z-[58] pointer-events-none flex items-center justify-center bg-slate-950/35 backdrop-blur-[1px]';
      sl.innerHTML = `<div id="ut-slowmo-text" class="font-display font-black text-3xl sm:text-5xl text-white drop-shadow-[0_6px_18px_rgba(0,0,0,0.85)] px-6 py-3 rounded-3xl border-4 border-white"></div>`;
      document.body.appendChild(sl);
    }
  }

  function triggerFinalLap(playerName) {
    if (finalLapActive) return;
    finalLapActive = true;
    ensureFinalLapAndSlowmoUI();
    document.getElementById('ut-finallap-vignette')?.classList.remove('hidden');

    if (typeof sfx !== 'undefined') {
      [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => sfx.playTone(f, 0.14, 'sawtooth', 0.11, f * 1.06), i * 95));
    }
    if (typeof showActionBanner === 'function') {
      showActionBanner(`🔥 FINAL LAP! ${playerName} MASUK ZONA 91–100!`, `Siapa yang duluan menyentuh Kotak 100?! 🏁⚡`, 'from-red-600 via-orange-500 to-amber-400');
    }
  }

  function triggerDramaticSlowMo(label, focusPos, gradClass = 'from-rose-600 to-amber-500') {
    return new Promise(resolve => {
      ensureFinalLapAndSlowmoUI();
      const ov = document.getElementById('ut-slowmo-overlay');
      const txt = document.getElementById('ut-slowmo-text');
      if (txt) {
        txt.textContent = label;
        txt.className = `ut-slowmo-pop font-display font-black text-2xl sm:text-5xl text-white drop-shadow-2xl px-6 py-3 rounded-3xl border-4 border-white bg-gradient-to-r ${gradClass}`;
      }
      if (ov) ov.classList.remove('hidden');

      if (autoCamera && focusPos && typeof focusCameraOn === 'function') {
        isChaseCam = false;
        targetFov = 31;
        controlsTargetPos.copy(focusPos).add(new THREE.Vector3(0, 0.8, 0));
        cameraTargetPos.copy(focusPos).add(new THREE.Vector3(0, 3.6, 5.2));
        isCameraLerping = true;
      }
      if (typeof sfx !== 'undefined') {
        sfx.playTone(180, 0.55, 'sine', 0.16, 75);
      }

      setTimeout(() => {
        if (ov) ov.classList.add('hidden');
        targetFov = 45;
        resolve();
      }, 820);
    });
  }

  // =======================================================================
  // 4. CUACA DINAMIS REAL-TIME TIAP 3 PUTARAN (PETIR / ANGIN / METEOR EMAS)
  // =======================================================================
  const weatherGroup = new THREE.Group();
  weatherGroup.name = 'ut3d_dynamic_weather';

  let weatherRoundCounter = 0;
  let currentWeather = 'clear'; // 'clear' | 'storm' | 'wind' | 'meteor'
  let rainPoints = null;
  let windPoints = null;
  let goldenPadMeshes = [];
  let lightningTimer = 2.5;
  let fallingMeteors = [];

  function ensureWeatherUI() {
    if (!document.getElementById('ut-lightning-overlay')) {
      const fl = document.createElement('div');
      fl.id = 'ut-lightning-overlay';
      fl.className = 'fixed inset-0 z-30 pointer-events-none bg-white opacity-0';
      document.body.appendChild(fl);
    }
    if (!document.getElementById('ut-weather-pill')) {
      const pill = document.createElement('div');
      pill.id = 'ut-weather-pill';
      pill.className = 'hidden fixed top-16 left-3 z-20 pointer-events-none bg-slate-900/75 backdrop-blur-md text-white text-[10px] sm:text-xs font-black px-3 py-1 rounded-full border border-white/40 shadow-md';
      document.body.appendChild(pill);
    }
  }

  function updateWeatherPill() {
    ensureWeatherUI();
    const pill = document.getElementById('ut-weather-pill');
    if (!pill) return;
    const inGame = !document.getElementById('game-hud')?.classList.contains('hidden');
    if (!inGame || currentWeather === 'clear') {
      pill.classList.add('hidden');
      return;
    }
    const labels = {
      storm:  '⛈️ Cuaca: Hujan Petir',
      wind:   '💨 Cuaca: Angin Kencang',
      meteor: '☄️ Cuaca: Hujan Meteor Emas'
    };
    pill.textContent = labels[currentWeather] || '';
    pill.classList.remove('hidden');
  }

  function clearWeatherVisuals(clearGoldenPads = false) {
    if (rainPoints) { weatherGroup.remove(rainPoints); rainPoints = null; }
    if (windPoints) { weatherGroup.remove(windPoints); windPoints = null; }
    fallingMeteors.forEach(m => weatherGroup.remove(m));
    fallingMeteors = [];
    if (clearGoldenPads) {
      goldenPadMeshes.forEach(m => weatherGroup.remove(m));
      goldenPadMeshes = [];
    }
  }

  function spawnRainSystem() {
    const count = 280;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 32;
      pos[i * 3 + 1] = Math.random() * 18;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 32;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    rainPoints = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xbae6fd, size: 0.24, transparent: true, opacity: 0.82 }));
    weatherGroup.add(rainPoints);
  }

  function spawnWindSystem() {
    const count = 190;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 34;
      pos[i * 3 + 1] = 0.5 + Math.random() * 14;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 32;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const col = currentThemeId === 'salju' ? 0xffffff : (currentThemeId === 'konoha' ? 0xfbcfe8 : 0xd9f99d);
    windPoints = new THREE.Points(geo, new THREE.PointsMaterial({ color: col, size: 0.34, transparent: true, opacity: 0.88 }));
    weatherGroup.add(windPoints);
  }

  function triggerGoldenMeteorShower() {
    if (typeof tilePositions === 'undefined' || tilePositions.length !== 100) return;
    const blocked = new Set([1, 25, 50, 75, 91, 100]);
    if (Array.isArray(LADDERS)) LADDERS.forEach(l => { blocked.add(l.start); blocked.add(l.end); });
    if (Array.isArray(SNAKES)) SNAKES.forEach(s => { blocked.add(s.start); blocked.add(s.end); });
    if (actionTiles) Object.keys(actionTiles).forEach(k => blocked.add(Number(k)));

    const rng = typeof seededRand === 'function'
      ? seededRand(`${boardSeed || '1'}_met_${weatherRoundCounter}`)
      : Math.random;
    const free = [];
    for (let t = 8; t <= 88; t++) if (!blocked.has(t)) free.push(t);

    const spawnedTiles = [];
    for (let k = 0; k < 2 && free.length > 0; k++) {
      const tileNum = free.splice(Math.floor(rng() * free.length), 1)[0];
      spawnedTiles.push(tileNum);
      actionTiles[tileNum] = { type: 'turbo', delta: 3, isGoldenMeteor: true };

      const targetPos = getTilePosition(tileNum);
      // Meteor 3D jatuh dari langit ke targetPos
      const meteor = new THREE.Mesh(
        new THREE.SphereGeometry(0.32, 12, 10),
        new THREE.MeshBasicMaterial({ color: 0xfef08a })
      );
      meteor.position.set(targetPos.x + 8, targetPos.y + 16, targetPos.z - 6);
      meteor.userData = { targetPos: targetPos.clone(), tileNum, prog: 0, delay: k * 0.35 };
      weatherGroup.add(meteor);
      fallingMeteors.push(meteor);
    }

    if (spawnedTiles.length && typeof showToast === 'function') {
      showToast(`☄️ Meteor Emas jatuh di Kotak ${spawnedTiles.join(' & ')} (+3 & +15 🪙)!`);
    }
  }

  function createGoldenBonusPad(pos) {
    const g = new THREE.Group();
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.56, 0.055, 8, 22),
      new THREE.MeshBasicMaterial({ color: 0xfacc15 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.05;
    const star = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.24, 0),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.8, roughness: 0.15 })
    );
    star.position.y = 0.44;
    g.add(ring, star);
    g.position.set(pos.x, pos.y + 0.04, pos.z);
    g.userData.star = star;
    weatherGroup.add(g);
    goldenPadMeshes.push(g);
  }

  function cycleDynamicWeather() {
    ensureExtrasGroups();
    clearWeatherVisuals(false);
    const seq = ['storm', 'wind', 'meteor', 'clear'];
    const rng = typeof seededRand === 'function'
      ? seededRand(`${boardSeed || '1'}_wcycle_${weatherRoundCounter}`)
      : Math.random;
    const nextW = seq[Math.floor(rng() * 3)]; // Selalu pilih 1 dari 3 cuaca seru!
    currentWeather = nextW;
    updateWeatherPill();

    if (nextW === 'storm') {
      spawnRainSystem();
      lightningTimer = 0.5;
      showActionBanner(`⛈️ CUACA BERUBAH: HUJAN PETIR!`, `Langit bergemuruh menyertai balapan! ⚡`, 'from-slate-800 via-indigo-700 to-sky-600');
    } else if (nextW === 'wind') {
      spawnWindSystem();
      if (typeof sfx !== 'undefined') sfx.playSnowSlide();
      showActionBanner(`💨 CUACA BERUBAH: ANGIN KENCANG!`, `Hembusan angin menyapu seluruh arena 3D! 🍃`, 'from-teal-600 via-cyan-600 to-sky-500');
    } else if (nextW === 'meteor') {
      triggerGoldenMeteorShower();
      showActionBanner(`☄️ HUJAN METEOR EMAS!`, `2 Kotak Bonus Emas (+3 & +15 Koin) jatuh di papan! ✨`, 'from-amber-500 via-orange-500 to-yellow-400');
    }
  }

  // =======================================================================
  // 5. HOOK KE SIKLUS GAME (START, HOME, KOTAK, ULAR, GERAKAN & PUTARAN)
  // =======================================================================
  if (typeof startGame === 'function') {
    const _origStartEx = startGame;
    startGame = function (mabarData = null) {
      ensureExtrasGroups();
      clearGroupFast(bananaTrapsGroup);
      bananaTraps = [];
      finalLapActive = false;
      weatherRoundCounter = 0;
      currentWeather = 'clear';
      clearWeatherVisuals(true);
      document.getElementById('ut-finallap-vignette')?.classList.add('hidden');
      _origStartEx(mabarData);

      if (Array.isArray(players)) {
        players.forEach(p => {
          p.itemCard = null;
          p._itemShield = false;
          p._shieldBubble = null;
          p._traversedTiles = [];
        });
      }
      syncItemButtonUI();
      updateWeatherPill();
    };
  }

  if (typeof returnToHome === 'function') {
    const _origHomeEx = returnToHome;
    returnToHome = function (keepMabarRoom = false) {
      clearGroupFast(bananaTrapsGroup);
      bananaTraps = [];
      finalLapActive = false;
      currentWeather = 'clear';
      clearWeatherVisuals(true);
      document.getElementById('ut-finallap-vignette')?.classList.add('hidden');
      document.getElementById('btn-use-item-card')?.classList.add('hidden');
      updateWeatherPill();
      return _origHomeEx(keepMabarRoom);
    };
  }

  if (typeof updateHUD === 'function') {
    const _origUpdateHudEx = updateHUD;
    updateHUD = function (statusText = '') {
      _origUpdateHudEx(statusText);
      syncItemButtonUI();
      updateWeatherPill();
    };
  }

  // Beri kartu item saat dapat Kotak Kejutan (?!)
  if (typeof animateSurpriseBox === 'function') {
    const _origBoxEx = animateSurpriseBox;
    animateSurpriseBox = async function (player, boxObj) {
      const res = await _origBoxEx(player, boxObj);
      if (player && !player.itemCard) {
        grantItemToPlayer(player);
      }
      return res;
    };
  }

  // Cek Perisai Item & Slow-Motion saat kena Ular Bos!
  if (typeof animateSnakeSlide === 'function') {
    const _origSnakeEx = animateSnakeSlide;
    animateSnakeSlide = async function (player, snake) {
      if (player && player._itemShield) {
        removeShieldVisual(player);
        player.tile = snake.start;
        const pIdx = players.findIndex(pl => pl.id === player.id);
        if (typeof sfx !== 'undefined') sfx.playBonusSix();
        if (typeof spawnShockwaveRing === 'function') spawnShockwaveRing(getTilePosition(snake.start), 0x38bdf8, 3.8, 0.6);
        showActionBanner(`🛡️ PERISAI MARIO KART! ${player.name}`, `Berhasil menangkis Ular/Jurang di Kotak ${snake.start}!`, 'from-cyan-500 to-blue-600');
        await animateHop(player, getPlayerSlotPosition(snake.start, pIdx), 240, 0, 1);
        rearrangeTileOccupants(snake.start);
        await sleep(550);
        return;
      }

      if (snake && snake.isBoss && player && player.mesh) {
        await triggerDramaticSlowMo('😱 AWAS ULAR BOS!!', player.mesh.position, 'from-red-600 via-rose-600 to-purple-700');
      }
      return await _origSnakeEx(player, snake);
    };
  }

  // Catat langkah untuk Jebakan Pisang, Cek Final Lap, Bonus Kartu tiap kelipatan 15 & Slow-Mo Finish
  if (typeof animateSmoothPath === 'function') {
    const _origSmoothEx = animateSmoothPath;
    animateSmoothPath = async function (player, stepTiles) {
      if (player && Array.isArray(stepTiles)) {
        player._traversedTiles = [...stepTiles];
      }
      await _origSmoothEx(player, stepTiles);

      if (!player) return;
      const lastTile = Array.isArray(stepTiles) && stepTiles.length ? stepTiles[stepTiles.length - 1] : player.tile;

      // Final Lap saat masuk Zona 91-100!
      if (!finalLapActive && lastTile >= 91 && lastTile < 100) {
        triggerFinalLap(player.name);
      }

      // Bonus Kartu Item tiap mendarat di kelipatan 15 (15, 30, 45, 60, 75) jika slot kosong
      if (!player.itemCard && lastTile > 1 && lastTile < 90 && lastTile % 15 === 0) {
        grantItemToPlayer(player);
      }

      // Bonus +15 Koin jika mendarat di Kotak Meteor Emas!
      if (actionTiles && actionTiles[lastTile] && actionTiles[lastTile].isGoldenMeteor) {
        if (window.UT3DShop && typeof window.UT3DShop.addBonusCoins === 'function' && !player.isBot) {
          window.UT3DShop.addBonusCoins(15, '☄️ Meteor Emas');
        }
      }

      // Slow-Motion FINISH hanya muncul jika benar-benar mendarat di 100 (bukan memantul lewat!)
      if (lastTile === 100 && !window.__ut3dBouncingBack) {
        await triggerDramaticSlowMo(`🏆 ${player.name.toUpperCase()} FINISH!!`, getTilePosition(100), 'from-amber-400 via-orange-500 to-rose-500');
      }
{
        await triggerDramaticSlowMo(`🏆 ${player.name.toUpperCase()} FINISH!!`, getTilePosition(100), 'from-amber-400 via-orange-500 to-rose-500');
      }
    };
  }

  // Cek Jebakan Pisang tepat sebelum Battle VS
  if (typeof resolveSameTileBattles === 'function') {
    const _origResolveEx = resolveSameTileBattles;
    resolveSameTileBattles = async function (activePlayer) {
      await checkBananaTrapForPlayer(activePlayer);
      return await _origResolveEx(activePlayer);
    };
  }

  // Bot AI otomatis memakai Kartu Item sebelum lempar dadu (khusus Offline)
  if (typeof scheduleBotTurnIfNeeded === 'function') {
    const _origBotSched = scheduleBotTurnIfNeeded;
    scheduleBotTurnIfNeeded = function () {
      const isMabar = !!(window.Mabar && window.Mabar.isActive());
      const p = Array.isArray(players) ? players[currentPlayerIdx] : null;
      if (!isMabar && !isGameOver && !isAnimating && p && p.isBot && p.itemCard && !document.getElementById('game-hud')?.classList.contains('hidden')) {
        setTimeout(async () => {
          if (!isAnimating && !isGameOver && players[currentPlayerIdx] === p && p.itemCard) {
            await usePlayerItem(p);
          }
          _origBotSched();
        }, 650);
        return;
      }
      _origBotSched();
    };
  }

  // Cuaca Dinamis berubah tiap 3 putaran (dimulai putaran ke-2 biar cepat terasa!)
  if (typeof relocateOneSnakeAfterRound === 'function') {
    const _origRelocWeather = relocateOneSnakeAfterRound;
    relocateOneSnakeAfterRound = async function () {
      await _origRelocWeather();
      if (isGameOver) return;
      weatherRoundCounter++;
      if (weatherRoundCounter === 2 || (weatherRoundCounter > 2 && (weatherRoundCounter - 2) % 3 === 0)) {
        cycleDynamicWeather();
      }
    };
  }

  // =======================================================================
  // 6. LOOP ANIMASI 60FPS (HUJAN, PETIR, ANGIN, METEOR JATUH & PERISAI)
  // =======================================================================
  let lastWNow = performance.now();
  function extrasAnimLoop(now) {
    requestAnimationFrame(extrasAnimLoop);
    const dt = Math.min(0.05, (now - lastWNow) / 1000);
    lastWNow = now;
    const t = now * 0.001;

    // Animasi hujan petir
    if (rainPoints) {
      const arr = rainPoints.geometry.attributes.position.array;
      for (let i = 0; i < arr.length; i += 3) {
        arr[i] -= 1.8 * dt;
        arr[i + 1] -= 19.0 * dt;
        if (arr[i + 1] < 0) {
          arr[i + 1] = 18;
          arr[i] = (Math.random() - 0.5) * 32;
        }
      }
      rainPoints.geometry.attributes.position.needsUpdate = true;

      lightningTimer -= dt;
      if (lightningTimer <= 0) {
        lightningTimer = 3.8 + Math.random() * 4.5;
        const fl = document.getElementById('ut-lightning-overlay');
        if (fl) {
          fl.classList.remove('ut-lightning-active');
          void fl.offsetWidth;
          fl.classList.add('ut-lightning-active');
        }
        if (typeof sfx !== 'undefined') sfx.playThunder();
      }
    }

    // Animasi angin kencang miring deras
    if (windPoints) {
      const arr = windPoints.geometry.attributes.position.array;
      for (let i = 0; i < arr.length; i += 3) {
        arr[i] += 13.5 * dt;
        arr[i + 1] -= 1.8 * dt;
        arr[i + 2] += Math.sin(t * 3 + i) * 1.6 * dt;
        if (arr[i] > 17) { arr[i] = -17; arr[i + 1] = 1 + Math.random() * 14; }
        if (arr[i + 1] < 0.2) arr[i + 1] = 14;
      }
      windPoints.geometry.attributes.position.needsUpdate = true;
    }

    // Animasi meteor emas jatuh dari langit -> berubah jadi Pad Bonus Emas!
    for (let i = fallingMeteors.length - 1; i >= 0; i--) {
      const m = fallingMeteors[i];
      const ud = m.userData;
      if (ud.delay > 0) { ud.delay -= dt; continue; }
      ud.prog += dt * 1.45;
      const p = Math.min(1, ud.prog);
      const startP = new THREE.Vector3(ud.targetPos.x + 8, ud.targetPos.y + 16, ud.targetPos.z - 6);
      m.position.lerpVectors(startP, ud.targetPos, p * p);
      if (p >= 1) {
        weatherGroup.remove(m);
        fallingMeteors.splice(i, 1);
        createGoldenBonusPad(ud.targetPos);
        if (typeof sfx !== 'undefined') sfx.playShockwave();
        if (typeof spawnShockwaveRing === 'function') spawnShockwaveRing(ud.targetPos, 0xfacc15, 3.2, 0.55);
        if (typeof spawnBurstParticles === 'function') spawnBurstParticles(ud.targetPos, 'ladder', 22);
      }
    }

    // Putar bintang meteor emas & gelembung perisai
    goldenPadMeshes.forEach((gp, idx) => {
      if (gp.userData.star) {
        gp.userData.star.rotation.y += dt * 2.6;
        gp.userData.star.position.y = 0.44 + Math.sin(t * 3.8 + idx) * 0.10;
      }
    });
    if (Array.isArray(players)) {
      players.forEach(p => {
        if (p && p._shieldBubble) {
          p._shieldBubble.rotation.y += dt * 1.8;
          p._shieldBubble.scale.setScalar(1 + Math.sin(t * 5) * 0.05);
        }
      });
    }
  }
  requestAnimationFrame(extrasAnimLoop);
})();
