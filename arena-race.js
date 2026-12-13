// =========================================================================
// ARENA-RACE.JS — GERBANG START F1 + FINISH BALAP + PODIUM JUARA 3D
// (COUNTDOWN LAMPU F1, PITA FINISH PUTUS, KEMBANG API 3D & NAIK PODIUM)
// =========================================================================
(function applyRacingArenaAndPodium3D() {
  if (window.__UT3D_ARENA_RACE_LOADED) return;
  window.__UT3D_ARENA_RACE_LOADED = true;

  const raceGroup = new THREE.Group();
  raceGroup.name = 'ut3d_race_structures';
  const podiumGroup = new THREE.Group();
  podiumGroup.name = 'ut3d_win_podium_3d';
  const fireworksGroup = new THREE.Group();
  fireworksGroup.name = 'ut3d_fireworks_3d';

  let groupsAttached = false;
  let startLights = [];
  let startFlags = [];
  let finishFlags = [];
  let finishLedBulbs = [];
  let finishTapeL = null, finishTapeR = null;
  let finishTapeBroken = false;
  let finishArchPos = new THREE.Vector3();

  let countdownToken = 0;
  let ceremonyToken = 0;
  let podiumActive = false;
  let podiumRanked = [];     // [{ player, rank, targetPos, startPos, landed }]
  let podiumOrigin = new THREE.Vector3();
  let podiumStartTs = 0;
  let fireworkSparks = [];
  let fireworkTimer = 0;

  const texCache = {};
  function makeRaceTex(key, w, h, drawFn) {
    if (texCache[key]) return texCache[key];
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    drawFn(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.anisotropy = 4;
    t.needsUpdate = true;
    texCache[key] = t;
    return t;
  }

  function getCheckerTex(cols = 8, rows = 2, label = '') {
    return makeRaceTex(`chk_${cols}_${rows}_${label}`, 512, 128, (ctx, w, h) => {
      const cw = w / cols, ch = h / rows;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? '#0f172a' : '#f8fafc';
          ctx.fillRect(c * cw, r * ch, cw + 1, ch + 1);
        }
      }
      if (label) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
        ctx.fillRect(w * 0.22, h * 0.14, w * 0.56, h * 0.72);
        ctx.strokeStyle = '#facc15'; ctx.lineWidth = 6;
        ctx.strokeRect(w * 0.22, h * 0.14, w * 0.56, h * 0.72);
        ctx.fillStyle = '#facc15';
        ctx.font = '900 62px Fredoka, sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(label, w / 2, h / 2 + 4);
      }
    });
  }

  function getPodiumFaceTex(rank, bgA, bgB) {
    return makeRaceTex(`pod_rank_${rank}`, 256, 256, (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, bgA); g.addColorStop(1, bgB);
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 14;
      ctx.strokeRect(10, 10, w - 20, h - 20);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
      ctx.beginPath(); ctx.arc(w / 2, h / 2, 74, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 120px Fredoka, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(rank), w / 2, h / 2 + 8);
    });
  }

  function ensureRaceGroups() {
    if (typeof scene === 'undefined' || !scene) return false;
    if (!groupsAttached) {
      groupsAttached = true;
      scene.add(raceGroup, podiumGroup, fireworksGroup);
    }
    return true;
  }

  function clearChildren(grp) {
    while (grp.children.length) grp.remove(grp.children[0]);
  }

  function makeWavingFlag(isChecker = true, colorHex = 0xef4444) {
    const g = new THREE.Group();
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.038, 1.15, 8),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.75, roughness: 0.2 })
    );
    pole.position.y = 0.56;
    const cloth = new THREE.Mesh(
      new THREE.PlaneGeometry(0.72, 0.44, 6, 2),
      isChecker
        ? new THREE.MeshStandardMaterial({ map: getCheckerTex(6, 4, ''), side: THREE.DoubleSide, roughness: 0.4 })
        : new THREE.MeshStandardMaterial({ color: colorHex, side: THREE.DoubleSide, roughness: 0.45 })
    );
    cloth.position.set(0.36, 0.88, 0);
    g.add(pole, cloth);
    g.userData.cloth = cloth;
    return g;
  }

  // =======================================================================
  // 1. BANGUN GERBANG START (KOTAK 1) & GERBANG FINISH BALAP (KOTAK 100)
  // =======================================================================
  function buildStartAndFinishGates() {
    if (!ensureRaceGroups() || typeof getTilePosition !== 'function') return;
    clearChildren(raceGroup);
    startLights = [];
    startFlags = [];
    finishFlags = [];
    finishLedBulbs = [];
    finishTapeL = null;
    finishTapeR = null;
    finishTapeBroken = false;

    const p1 = getTilePosition(1);
    const p2 = getTilePosition(2);
    const startDir = new THREE.Vector3(p2.x - p1.x, 0, p2.z - p1.z);
    if (startDir.lengthSq() < 0.001) startDir.set(1, 0, 0); else startDir.normalize();
    const startYaw = Math.atan2(startDir.x, startDir.z);

    const steelMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.65, roughness: 0.25 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45 });
    const redMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.32 });

    // --- A. GERBANG START BALAP (F1 STARTING GANTRY DI KOTAK 1) ---
    const startG = new THREE.Group();
    startG.position.copy(p1);
    startG.rotation.y = startYaw;

    // Garis Start Kotak-Kotak di Permukaan Jalan
    const startLine = new THREE.Mesh(
      new THREE.PlaneGeometry(1.75, 0.36),
      new THREE.MeshBasicMaterial({ map: getCheckerTex(10, 2, ''), transparent: true, opacity: 0.92, depthWrite: false })
    );
    startLine.rotation.x = -Math.PI / 2;
    startLine.position.set(0, 0.04, 0.72);
    startG.add(startLine);

    // 2 Tiang Gantry Start (agak maju di depan Kotak 1 biar karakter tidak tertutup)
    const gantryZ = 0.68;
    [-1.12, 1.12].forEach((px, idx) => {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.105, 2.35, 10), steelMat);
      pillar.position.set(px, 1.18, gantryZ);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.20, 0.22, 10), redMat);
      base.position.set(px, 0.11, gantryZ);
      const fl = makeWavingFlag(false, idx === 0 ? 0x22c55e : 0xef4444);
      fl.position.set(px, 2.30, gantryZ);
      fl.userData.phase = idx * 1.8;
      startFlags.push(fl);
      startG.add(pillar, base, fl);
    });

    // Papan Crossbar Start + 5 Lampu Start F1!
    const startBar = new THREE.Mesh(
      new THREE.BoxGeometry(2.50, 0.44, 0.22),
      [darkMat, darkMat, redMat, darkMat, new THREE.MeshStandardMaterial({ map: getCheckerTex(10, 2, 'START'), roughness: 0.35 }), new THREE.MeshStandardMaterial({ map: getCheckerTex(10, 2, 'START'), roughness: 0.35 })]
    );
    startBar.position.set(0, 2.38, gantryZ);
    startG.add(startBar);

    const lightHousing = new THREE.Mesh(new THREE.BoxGeometry(1.70, 0.34, 0.24), darkMat);
    lightHousing.position.set(0, 1.98, gantryZ);
    startG.add(lightHousing);

    for (let i = 0; i < 5; i++) {
      const lx = (i - 2) * 0.31;
      const bulbMat = new THREE.MeshStandardMaterial({
        color: 0x334155,
        emissive: 0x000000,
        emissiveIntensity: 0.0,
        roughness: 0.15
      });
      const bulbF = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 10), bulbMat);
      bulbF.scale.set(1, 1, 0.55);
      bulbF.position.set(lx, 1.98, gantryZ + 0.12);
      const bulbB = bulbF.clone();
      bulbB.position.z = gantryZ - 0.12;
      startG.add(bulbF, bulbB);
      startLights.push(bulbMat);
    }

    raceGroup.add(startG);

    // --- B. GERBANG FINISH BALAP (CHECKERED ARCH + PITA MERAH DI KOTAK 100) ---
    const p99 = getTilePosition(99);
    const p100 = getTilePosition(100);
    finishArchPos.copy(p100);
    const finDir = new THREE.Vector3(p100.x - p99.x, 0, p100.z - p99.z);
    if (finDir.lengthSq() < 0.001) finDir.set(0, 0, 1); else finDir.normalize();
    const finYaw = Math.atan2(finDir.x, finDir.z);

    const finG = new THREE.Group();
    finG.position.copy(p100);
    finG.rotation.y = finYaw;

    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.72, roughness: 0.20 });

    // Garis Finish Kotak-Kotak di Permukaan Kotak 100
    const finLine = new THREE.Mesh(
      new THREE.PlaneGeometry(1.85, 0.42),
      new THREE.MeshBasicMaterial({ map: getCheckerTex(10, 2, ''), transparent: true, opacity: 0.94, depthWrite: false })
    );
    finLine.rotation.x = -Math.PI / 2;
    finLine.position.set(0, 0.045, -0.45);
    finG.add(finLine);

    [-1.18, 1.18].forEach((px, idx) => {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.115, 2.55, 12), goldMat);
      pillar.position.set(px, 1.28, -0.18);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.24, 12), darkMat);
      base.position.set(px, 0.12, -0.18);
      const fl = makeWavingFlag(true);
      fl.position.set(px, 2.52, -0.18);
      fl.userData.phase = idx * 2.1;
      finishFlags.push(fl);
      finG.add(pillar, base, fl);
    });

    const finBannerMat = new THREE.MeshStandardMaterial({ map: getCheckerTex(12, 2, 'FINISH'), roughness: 0.30 });
    const finBar = new THREE.Mesh(
      new THREE.BoxGeometry(2.68, 0.56, 0.24),
      [goldMat, goldMat, goldMat, darkMat, finBannerMat, finBannerMat]
    );
    finBar.position.set(0, 2.58, -0.18);
    finG.add(finBar);

    // 7 Lampu LED Berjalan di Atas Papan Finish
    for (let i = 0; i < 7; i++) {
      const lx = (i - 3) * 0.36;
      const ledMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
      const led = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), ledMat);
      led.position.set(lx, 2.94, -0.18);
      finG.add(led);
      finishLedBulbs.push(ledMat);
    }

    // Pita Merah Garis Finish (terbelah 2 saat pemenang menabraknya!)
    const tapeMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x991b1b, emissiveIntensity: 0.25, roughness: 0.35, side: THREE.DoubleSide });
    finishTapeL = new THREE.Group();
    finishTapeL.position.set(-1.14, 0.72, -0.18);
    const tLMesh = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.14, 0.025), tapeMat);
    tLMesh.position.x = 0.57;
    finishTapeL.add(tLMesh);

    finishTapeR = new THREE.Group();
    finishTapeR.position.set(1.14, 0.72, -0.18);
    const tRMesh = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.14, 0.025), tapeMat);
    tRMesh.position.x = -0.57;
    finishTapeR.add(tRMesh);

    finG.add(finishTapeL, finishTapeR);
    raceGroup.add(finG);
  }

  function setStartLightState(redCount, isGreen) {
    startLights.forEach((mat, idx) => {
      if (isGreen) {
        mat.color.setHex(0x22c55e);
        mat.emissive.setHex(0x22c55e);
        mat.emissiveIntensity = 1.2;
      } else if (idx < redCount) {
        mat.color.setHex(0xef4444);
        mat.emissive.setHex(0xef4444);
        mat.emissiveIntensity = 1.1;
      } else {
        mat.color.setHex(0x334155);
        mat.emissive.setHex(0x000000);
        mat.emissiveIntensity = 0;
      }
    });
  }

  // =======================================================================
  // 2. ANIMASI HITUNG MUNDUR BALAPAN (3 - 2 - 1 - GO!) SAAT START GAME
  // =======================================================================
  function ensureCountdownOverlay() {
    let ov = document.getElementById('ut-race-countdown');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'ut-race-countdown';
      ov.className = 'hidden fixed inset-0 z-40 pointer-events-none flex items-center justify-center';
      ov.innerHTML = `
        <div id="ut-race-cd-pill" class="px-8 py-4 rounded-3xl border-4 border-white shadow-2xl text-center bg-slate-900/85 backdrop-blur-md">
          <div id="ut-race-cd-lights" class="flex items-center justify-center gap-2.5 mb-2"></div>
          <div id="ut-race-cd-text" class="font-display font-black text-4xl sm:text-6xl text-white drop-shadow-lg tracking-wider">3</div>
        </div>
      `;
      document.body.appendChild(ov);
    }
    return ov;
  }

  function renderCountdownHUD(redCount, isGreen, text) {
    const ov = ensureCountdownOverlay();
    const lightsEl = document.getElementById('ut-race-cd-lights');
    const txtEl = document.getElementById('ut-race-cd-text');
    if (lightsEl) {
      lightsEl.innerHTML = [0, 1, 2, 3, 4].map(i => {
        const col = isGreen
          ? 'bg-emerald-400 shadow-[0_0_18px_#4ade80]'
          : (i < redCount ? 'bg-red-500 shadow-[0_0_16px_#ef4444]' : 'bg-slate-700');
        return `<span class="w-5 h-5 sm:w-6 sm:h-6 rounded-full border-2 border-white/60 ${col}"></span>`;
      }).join('');
    }
    if (txtEl) {
      txtEl.textContent = text;
      txtEl.className = `font-display font-black text-4xl sm:text-6xl drop-shadow-lg tracking-wider ${
        isGreen ? 'text-emerald-300' : 'text-amber-300'
      }`;
    }
    ov.classList.remove('hidden');
  }

  function runRaceStartSequence() {
    const myTok = ++countdownToken;
    const ov = ensureCountdownOverlay();
    setStartLightState(0, false);

    if (typeof isAnimating !== 'undefined') isAnimating = true;
    if (typeof syncDiceModeUI === 'function' && Array.isArray(players) && players[currentPlayerIdx]) {
      syncDiceModeUI(isSingleDieTurn(players[currentPlayerIdx]));
    }
    if (autoCamera && typeof focusCameraOn === 'function') {
      focusCameraOn(getTilePosition(1), new THREE.Vector3(0, 6.2, 8.2));
    }

    const steps = [
      { ms: 80,   red: 2, green: false, txt: 'SIAP... 3', freq: 440 },
      { ms: 560,  red: 4, green: false, txt: 'BERSIAP... 2', freq: 440 },
      { ms: 1040, red: 5, green: false, txt: '1...', freq: 440 },
      { ms: 1520, red: 5, green: true,  txt: '🏁 GO!!', freq: 880 }
    ];

    steps.forEach(st => {
      setTimeout(() => {
        if (myTok !== countdownToken) return;
        setStartLightState(st.red, st.green);
        renderCountdownHUD(st.red, st.green, st.txt);
        if (typeof sfx !== 'undefined') {
          sfx.playTone(st.freq, st.green ? 0.34 : 0.14, st.green ? 'triangle' : 'square', st.green ? 0.16 : 0.10, st.green ? 1175 : st.freq);
        }
        if (st.green) {
          const p1 = getTilePosition(1);
          if (typeof spawnBurstParticles === 'function') spawnBurstParticles(p1, 'ladder', 24);
          if (typeof spawnShockwaveRing === 'function') spawnShockwaveRing(p1, 0x22c55e, 3.6, 0.55);
          if (typeof isAnimating !== 'undefined') isAnimating = false;
          if (typeof updateHUD === 'function') updateHUD('🏁 Balapan Dimulai! Lempar Dadu!');
          if (typeof resetCameraView === 'function') resetCameraView();
          if (typeof scheduleBotTurnIfNeeded === 'function') scheduleBotTurnIfNeeded();
        }
      }, st.ms);
    });

    setTimeout(() => {
      if (myTok !== countdownToken) return;
      ov.classList.add('hidden');
    }, 2150);
  }

  // =======================================================================
  // 3. PODIUM JUARA 3D + KEMBANG API + SELEBRASI NAIK PODIUM OTOMATIS!
  // =======================================================================
  function build3DPodiumStructure(originPos) {
    clearChildren(podiumGroup);
    podiumOrigin.copy(originPos);
    podiumGroup.position.set(originPos.x, originPos.y - 1.2, originPos.z);
    podiumGroup.visible = true;

    const basePlate = new THREE.Mesh(
      new THREE.CylinderGeometry(2.15, 2.35, 0.16, 32),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.55 })
    );
    basePlate.position.y = 0.08;
    const baseRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.18, 0.05, 10, 36),
      new THREE.MeshBasicMaterial({ color: 0xfacc15 })
    );
    baseRing.rotation.x = Math.PI / 2;
    baseRing.position.y = 0.16;
    podiumGroup.add(basePlate, baseRing);

    const blocks = [
      { rank: 1, x:  0.00, h: 1.08, w: 1.06, colA: '#facc15', colB: '#d97706', side: 0xeab308 },
      { rank: 2, x: -1.08, h: 0.74, w: 0.96, colA: '#e2e8f0', colB: '#64748b', side: 0x94a3b8 },
      { rank: 3, x:  1.08, h: 0.50, w: 0.96, colA: '#f59e0b', colB: '#92400e', side: 0xb45309 }
    ];

    blocks.forEach(b => {
      const sideMat = new THREE.MeshStandardMaterial({ color: b.side, roughness: 0.26, metalness: 0.52 });
      const frontMat = new THREE.MeshStandardMaterial({
        map: getPodiumFaceTex(b.rank, b.colA, b.colB),
        roughness: 0.24, metalness: 0.38
      });
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(b.w, b.h, 0.96),
        [sideMat, sideMat, sideMat, sideMat, frontMat, sideMat]
      );
      mesh.position.set(b.x, 0.16 + b.h / 2, 0);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      podiumGroup.add(mesh);
    });

    // Piala Emas Mini di tepi depan Podium #1
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xd97706, emissiveIntensity: 0.35, metalness: 0.85, roughness: 0.15 });
    const cup = new THREE.Group();
    cup.position.set(0, 0.16 + 1.08, 0.42);
    const cBase = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.08, 12), goldMat); cBase.position.y = 0.04;
    const cStem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.14, 10), goldMat); cStem.position.y = 0.14;
    const cBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.07, 0.20, 14), goldMat); cBowl.position.y = 0.29;
    cup.add(cBase, cStem, cBowl);
    podiumGroup.add(cup);
    podiumGroup.userData.miniCup = cup;
  }

  function launchFireworkBurst(centerPos) {
    if (!ensureRaceGroups()) return;
    const cols = [0xfacc15, 0xf43f5e, 0x38bdf8, 0x4ade80, 0xc084fc, 0xf97316];
    const col = cols[Math.floor(Math.random() * cols.length)];
    const burstPos = new THREE.Vector3(
      centerPos.x + (Math.random() - 0.5) * 5.2,
      centerPos.y + 3.2 + Math.random() * 2.2,
      centerPos.z + (Math.random() - 0.5) * 3.2
    );
    const geo = new THREE.OctahedronGeometry(0.11, 0);
    for (let i = 0; i < 20; i++) {
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: i % 3 === 0 ? 0xffffff : col, transparent: true, opacity: 1 }));
      m.position.copy(burstPos);
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const spd = 2.2 + Math.random() * 2.8;
      m.userData = {
        vel: new THREE.Vector3(Math.sin(phi) * Math.cos(theta) * spd, Math.cos(phi) * spd + 1.2, Math.sin(phi) * Math.sin(theta) * spd),
        life: 1.0,
        decay: 0.95 + Math.random() * 0.45
      };
      fireworksGroup.add(m);
      fireworkSparks.push(m);
    }
    if (typeof sfx !== 'undefined') sfx.playTone(580 + Math.random() * 260, 0.14, 'triangle', 0.08, 180);
  }

  function ensurePeekPodiumButtons() {
    // 1. Tombol "Lihat Podium 3D" di dalam Win Modal
    const winModal = document.getElementById('win-modal');
    if (winModal && !document.getElementById('btn-view-podium-3d')) {
      const playAgainBtn = document.getElementById('btn-play-again');
      if (playAgainBtn && playAgainBtn.parentElement) {
        const viewBtn = document.createElement('button');
        viewBtn.id = 'btn-view-podium-3d';
        viewBtn.type = 'button';
        viewBtn.className = 'btn-juicy w-full bg-gradient-to-r from-amber-400 via-yellow-400 to-orange-400 text-amber-950 font-display font-bold text-sm py-2 rounded-2xl border-2 border-white shadow';
        viewBtn.textContent = '👁️ Lihat Podium 3D (Putar 360°)';
        viewBtn.onclick = () => {
          if (typeof sfx !== 'undefined') sfx.playClick();
          winModal.classList.add('hidden');
          const backBar = document.getElementById('ut-podium-back-bar');
          if (backBar) backBar.classList.remove('hidden');
        };
        playAgainBtn.parentElement.insertAdjacentElement('beforebegin', viewBtn);
      }
    }

    // 2. Bar melayang untuk kembali ke Papan Skor / Main Lagi saat sedang lihat Podium 3D
    if (!document.getElementById('ut-podium-back-bar')) {
      const bar = document.createElement('div');
      bar.id = 'ut-podium-back-bar';
      bar.className = 'hidden fixed bottom-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 bg-slate-900/90 backdrop-blur-md px-3.5 py-2 rounded-full border-2 border-amber-300 shadow-2xl';
      bar.innerHTML = `
        <button id="btn-podium-show-modal" type="button" class="btn-juicy bg-gradient-to-r from-amber-400 to-orange-500 text-white font-display font-bold text-xs sm:text-sm px-4 py-1.5 rounded-full border-2 border-white">
          📋 Papan Juara & Main Lagi
        </button>
      `;
      document.body.appendChild(bar);
      document.getElementById('btn-podium-show-modal').onclick = () => {
        if (typeof sfx !== 'undefined') sfx.playClick();
        bar.classList.add('hidden');
        document.getElementById('win-modal')?.classList.remove('hidden');
      };
    }
  }

  function clearPodium3D() {
    ceremonyToken++;
    podiumActive = false;
    podiumRanked = [];
    podiumGroup.visible = false;
    clearChildren(podiumGroup);
    clearChildren(fireworksGroup);
    fireworkSparks = [];
    if (typeof trophyGroup !== 'undefined' && trophyGroup) trophyGroup.visible = true;
    document.getElementById('ut-podium-back-bar')?.classList.add('hidden');
  }

  function start3DPodiumCeremony(origShowModalFn) {
    const myTok = ++ceremonyToken;
    ensureRaceGroups();
    ensurePeekPodiumButtons();

    // Putuskan pita garis finish!
    finishTapeBroken = true;
    const pos100 = getTilePosition(100);
    if (typeof spawnBurstParticles === 'function') spawnBurstParticles(pos100, 'ladder', 40);
    if (typeof spawnShockwaveRing === 'function') spawnShockwaveRing(pos100, 0xfacc15, 4.4, 0.65);

    // Sembunyikan piala papan agar tidak tumpang tindih dengan Podium #1
    if (typeof trophyGroup !== 'undefined' && trophyGroup) trophyGroup.visible = false;

    // Kunci loop idle game.js agar tidak menimpa posisi Y pemain di atas Podium 3D
    if (typeof isBattleVSActive !== 'undefined') isBattleVSActive = true;

    // Urutkan peringkat pemain (sama seperti showPodiumModal)
    const ranked = [];
    if (Array.isArray(finishOrder)) {
      finishOrder.forEach(id => {
        const pl = players.find(p => p.id === id);
        if (pl && !ranked.includes(pl)) ranked.push(pl);
      });
    }
    players
      .filter(p => !ranked.includes(p))
      .sort((a, b) => b.tile - a.tile)
      .forEach(p => ranked.push(p));

    build3DPodiumStructure(pos100);

    const slotCoords = [
      new THREE.Vector3(pos100.x,        pos100.y + 1.26, pos100.z),        // #1 Emas (Tengah)
      new THREE.Vector3(pos100.x - 1.08, pos100.y + 0.92, pos100.z),        // #2 Perak (Kiri)
      new THREE.Vector3(pos100.x + 1.08, pos100.y + 0.68, pos100.z),        // #3 Perunggu (Kanan)
      new THREE.Vector3(pos100.x - 1.95, pos100.y + 0.16, pos100.z + 0.65), // #4 Samping Kiri
      new THREE.Vector3(pos100.x + 1.95, pos100.y + 0.16, pos100.z + 0.65)  // #5 Samping Kanan
    ];

    podiumRanked = ranked.map((pl, idx) => ({
      player: pl,
      rank: idx + 1,
      startPos: pl.mesh ? pl.mesh.position.clone() : pos100.clone(),
      targetPos: slotCoords[Math.min(idx, slotCoords.length - 1)].clone()
    }));

    podiumActive = true;
    podiumStartTs = performance.now();
    fireworkTimer = 0.05;

    // Fokus kamera sinematik ke depan Podium 3D
    if (typeof controlsTargetPos !== 'undefined' && typeof cameraTargetPos !== 'undefined') {
      isChaseCam = false;
      targetFov = 42;
      controlsTargetPos.set(pos100.x, pos100.y + 1.25, pos100.z);
      cameraTargetPos.set(pos100.x, pos100.y + 3.45, pos100.z + 6.4);
      isCameraLerping = true;
    }

    if (ranked[0] && typeof showActionBanner === 'function') {
      showActionBanner(
        `🏆 JUARA 1: ${ranked[0].name}! NAIK PODIUM! 🎉`,
        `Selamat! Podium 3D & kembang api untuk sang juara! 🏁✨`,
        'from-yellow-400 via-amber-500 to-orange-500'
      );
    }

    // Beri waktu 2.7 detik menikmati karakter naik podium & kembang api 3D, lalu tampilkan modal Podium
    setTimeout(() => {
      if (myTok !== ceremonyToken || !podiumActive) return;
      if (typeof origShowModalFn === 'function') origShowModalFn();
    }, 2700);
  }

  // =======================================================================
  // 4. HOOK KE FUNGSI GAME (buildBoard, startGame, returnToHome, showPodiumModal)
  // =======================================================================
  if (typeof buildBoard === 'function') {
    const _origBuildBoard = buildBoard;
    buildBoard = function (theme) {
      _origBuildBoard(theme);
      buildStartAndFinishGates();
    };
  }

  if (typeof startGame === 'function') {
    const _origStartRace = startGame;
    startGame = function (mabarData = null) {
      clearPodium3D();
      _origStartRace(mabarData);
      buildStartAndFinishGates();
      runRaceStartSequence();
    };
  }

  if (typeof returnToHome === 'function') {
    const _origHomeRace = returnToHome;
    returnToHome = function (keepMabarRoom = false) {
      countdownToken++;
      document.getElementById('ut-race-countdown')?.classList.add('hidden');
      clearPodium3D();
      _origHomeRace(keepMabarRoom);
      setStartLightState(0, false);
    };
  }

  if (typeof showPodiumModal === 'function') {
    const _origShowPodium = showPodiumModal;
    showPodiumModal = function () {
      start3DPodiumCeremony(_origShowPodium);
    };
  }

  // =======================================================================
  // 5. LOOP ANIMASI 60FPS (BENDERA, LED FINISH, PITA PUTUS, PODIUM & KEMBANG API)
  // =======================================================================
  let lastNow = performance.now();
  function raceArenaLoop(now) {
    requestAnimationFrame(raceArenaLoop);
    const dt = Math.min(0.05, (now - lastNow) / 1000);
    lastNow = now;
    const t = now * 0.001;

    // 1. Bendera Start & Finish berkibar alami
    const anyFinalLap = Array.isArray(players) && players.some(p => p && !p.finishedRank && p.tile >= 91);
    startFlags.forEach(fl => {
      fl.rotation.y = Math.sin(t * 4.5 + (fl.userData.phase || 0)) * 0.24;
    });
    finishFlags.forEach(fl => {
      const spd = (podiumActive || anyFinalLap) ? 9.5 : 4.8;
      fl.rotation.y = Math.sin(t * spd + (fl.userData.phase || 0)) * (podiumActive ? 0.42 : 0.25);
    });

    // 2. Lampu LED berjalan di Gerbang Finish (makin cepat saat Final Lap / Menang!)
    if (finishLedBulbs.length) {
      const chaseIdx = Math.floor(t * (podiumActive ? 14 : (anyFinalLap ? 9 : 4))) % finishLedBulbs.length;
      finishLedBulbs.forEach((mat, i) => {
        const lit = i === chaseIdx || (podiumActive && i % 2 === chaseIdx % 2);
        mat.color.setHex(lit ? (podiumActive ? 0x4ade80 : 0xfef08a) : (anyFinalLap ? 0xef4444 : 0x38bdf8));
      });
    }

    // 3. Animasi pita garis finish terbelah saat pemenang lewat
    if (finishTapeL && finishTapeR) {
      const targetRot = finishTapeBroken ? 1.35 : 0;
      finishTapeL.rotation.y = THREE.MathUtils.lerp(finishTapeL.rotation.y, -targetRot, 0.14);
      finishTapeR.rotation.y = THREE.MathUtils.lerp(finishTapeR.rotation.y,  targetRot, 0.14);
    }

    // 4. Animasi Podium 3D naik + Karakter melompat ke Podium + Selebrasi & Kembang Api!
    if (podiumActive) {
      const elapsedSec = (now - podiumStartTs) / 1000;

      // Panggung podium muncul naik halus dari lantai Kotak 100
      const riseT = Math.min(1, elapsedSec / 0.55);
      const easeRise = 1 - Math.pow(1 - riseT, 3);
      podiumGroup.position.y = THREE.MathUtils.lerp(podiumOrigin.y - 1.2, podiumOrigin.y, easeRise);
      if (podiumGroup.userData.miniCup) {
        podiumGroup.userData.miniCup.rotation.y = t * 2.2;
      }

      // Lompat & selebrasi tiap karakter di slot podiumnya
      podiumRanked.forEach((entry, idx) => {
        const pl = entry.player;
        if (!pl || !pl.mesh) return;
        const bSc = pl.evoLevel >= 2 ? 1.24 : (pl.evoLevel === 1 ? 1.15 : 1.0);
        const delay = idx * 0.20;
        const hopT = Math.max(0, Math.min(1, (elapsedSec - delay) / 0.72));

        if (hopT < 1) {
          const ease = 1 - Math.pow(1 - hopT, 2.4);
          pl.mesh.position.lerpVectors(entry.startPos, entry.targetPos, ease);
          pl.mesh.position.y += Math.sin(hopT * Math.PI) * 1.45;
          pl.mesh.rotation.set(0, hopT * Math.PI * 2, 0);
          pl.mesh.scale.setScalar(bSc);
        } else {
          const bounceAmp = entry.rank === 1 ? 0.28 : (entry.rank === 2 ? 0.14 : 0.09);
          const bounceFreq = entry.rank === 1 ? 7.2 : 5.0;
          pl.mesh.position.set(
            entry.targetPos.x,
            entry.targetPos.y + Math.abs(Math.sin(t * bounceFreq + idx)) * bounceAmp,
            entry.targetPos.z
          );
          pl.mesh.rotation.set(0, entry.rank === 1 ? Math.sin(t * 2.6) * 0.45 : Math.sin(t * 1.8 + idx) * 0.25, 0);
          pl.mesh.scale.setScalar(bSc);
        }
      });

      // Luncurkan kembang api berkala di langit atas Podium
      fireworkTimer -= dt;
      if (fireworkTimer <= 0 && fireworkSparks.length < 90) {
        fireworkTimer = 0.75 + Math.random() * 0.55;
        launchFireworkBurst(podiumOrigin);
      }
    }

    // 5. Update partikel kembang api
    for (let i = fireworkSparks.length - 1; i >= 0; i--) {
      const sp = fireworkSparks[i];
      sp.userData.vel.y -= 4.2 * dt;
      sp.position.addScaledVector(sp.userData.vel, dt);
      sp.userData.life -= sp.userData.decay * dt;
      sp.material.opacity = Math.max(0, sp.userData.life);
      sp.scale.setScalar(Math.max(0.1, sp.userData.life));
      if (sp.userData.life <= 0) {
        fireworksGroup.remove(sp);
        fireworkSparks.splice(i, 1);
      }
    }
  }

  window.addEventListener('load', () => {
    setTimeout(() => {
      buildStartAndFinishGates();
      requestAnimationFrame(raceArenaLoop);
    }, 350);
  });
})();
