// =========================================================================
// COMFORT-CAM.JS V3 — ANTI-PUSING PACK + JALAN NAIK-TURUN 3D + PEGUNUNGAN
// & PERBUKITAN 3D BERTEMA DI SEMUA 15 ARENA (TANPA MENGHALANGI KAMERA)
// =========================================================================
(function applyComfortAndMountainArenaPack() {
  if (window.__UT3D_COMFORT_CAM_LOADED) return;
  window.__UT3D_COMFORT_CAM_LOADED = true;

  // -----------------------------------------------------------------------
  // 1. STATE PENGATURAN (TERSIMPAN OTOMATIS DI HP)
  // -----------------------------------------------------------------------
  let camMode = (() => {
    try {
      const v = localStorage.getItem('ut3d_cam_mode');
      return (v === 'santai' || v === 'papan' || v === 'pov') ? v : 'santai';
    } catch (e) { return 'santai'; }
  })();

  let comfortMode = (() => {
    try { return localStorage.getItem('ut3d_comfort_mode') !== '0'; }
    catch (e) { return true; }
  })();

  let suppressCameraFocus = false;

  if (!document.getElementById('ut3d-comfort-style')) {
    const st = document.createElement('style');
    st.id = 'ut3d-comfort-style';
    st.textContent = `
      body.ut-comfort-on #ut-lightning-overlay {
        opacity: 0 !important;
        animation: none !important;
      }
      body.ut-comfort-on #ut-finallap-vignette {
        animation: none !important;
        box-shadow: inset 0 0 22px rgba(245, 158, 11, 0.35) !important;
      }
      #game-hud #btn-autocam {
        width: auto !important;
        padding-left: 9px !important;
        padding-right: 9px !important;
      }
      #game-hud #btn-autocam .ut-cam-lbl {
        display: inline !important;
        font-size: 11px !important;
        line-height: 1 !important;
      }
      @media (max-height: 540px) {
        #game-hud #btn-autocam .ut-cam-lbl {
          font-size: 10px !important;
        }
      }
    `;
    document.head.appendChild(st);
  }

  function applyBodyComfortClass() {
    document.body.classList.toggle('ut-comfort-on', !!comfortMode);
  }
  applyBodyComfortClass();

  // -----------------------------------------------------------------------
  // 2. ARENA LEBIH LUAS (+15%), JALAN LEBAR (+22%) & NAIK-TURUN 3D BERKARAKTER
  // -----------------------------------------------------------------------
  const LAYOUT_SPREAD = 1.12;
  const ISLAND_EXPAND = 1.15;
  const ROAD_WIDEN = 1.22;

  if (typeof buildPathLayout === 'function') {
    const _origBuildPathLayout = buildPathLayout;
    buildPathLayout = function (themeId) {
      _origBuildPathLayout(themeId);
      if (currentBoardMode !== 'klasik' && Array.isArray(tilePositions) && tilePositions.length === 100) {
        // Pertahankan ketinggian naik-turun jalan 3D (~98%) biar terasa menanjak & menurun seru!
        const widerPts = tilePositions.map(p => new THREE.Vector3(
          p.x * LAYOUT_SPREAD,
          0.36 + (p.y - 0.34) * 0.98,
          p.z * LAYOUT_SPREAD
        ));
        currentPathCurve = new THREE.CatmullRomCurve3(widerPts, false, 'centripetal', 0.45);
        tilePositions = currentPathCurve.getSpacedPoints(99);
      }
    };
  }

  if (typeof isNearPathXZ === 'function') {
    const _origIsNearPath = isNearPathXZ;
    isNearPathXZ = function (x, z, minDist = 1.75) {
      return _origIsNearPath(x, z, Math.max(minDist || 1.75, 2.25));
    };
  }

  // Pertegas kontur bukit & lembah tanah sambil tetap menjaga jalur jalan bersih tidak tertembus
  if (typeof getTerrainHeightAt === 'function') {
    const _origTerrainH = getTerrainHeightAt;
    getTerrainHeightAt = function (themeId, x, z, r) {
      if (currentBoardMode === 'klasik') return -0.05;
      let h = _origTerrainH(themeId, x, z, r);
      const wx = x * ISLAND_EXPAND;
      const wz = z * ISLAND_EXPAND;
      const near = typeof getNearestPathInfo === 'function' ? getNearestPathInfo(wx, wz) : { dist: 99, y: 0.4 };

      if (h > 0) {
        h *= 1.38;
      } else {
        h *= 1.08;
      }

      if (near.dist < 2.65) {
        const maxSafeY = near.y - 0.42;
        if (h > maxSafeY) {
          const blend = Math.max(0, Math.min(1, (2.65 - near.dist) / 1.35));
          h = THREE.MathUtils.lerp(h, maxSafeY, blend);
        }
      }
      return h;
    };
  }

  if (typeof createRoadRibbonGeometry === 'function') {
    const _origCreateRibbon = createRoadRibbonGeometry;
    createRoadRibbonGeometry = function (curve, segments = 240, halfWidth = 0.88, thickness = 0.26) {
      return _origCreateRibbon(curve, segments, halfWidth * ROAD_WIDEN, thickness);
    };
  }

  function widenRaceStartFinishGates() {
    if (typeof scene === 'undefined' || !scene) return;
    const rg = scene.getObjectByName('ut3d_race_structures');
    if (!rg) return;
    rg.children.forEach(ch => {
      if (!ch.userData._comfortWidened) {
        ch.scale.x *= 1.16;
        ch.userData._comfortWidened = true;
      }
    });
  }

  if (typeof buildBoard === 'function') {
    const _origBuildBoardCam = buildBoard;
    buildBoard = function (theme) {
      _origBuildBoardCam(theme);
      if (currentBoardMode !== 'klasik') {
        if (typeof boardGroup !== 'undefined' && boardGroup) {
          boardGroup.children.forEach(obj => {
            if (obj.isMesh && obj.geometry && obj.geometry.type === 'PlaneGeometry') {
              obj.scale.set(1.14, 1.0, 1.14);
            }
          });
        }
        if (typeof gatesGroup !== 'undefined' && gatesGroup) {
          gatesGroup.children.forEach(g => {
            g.scale.x = 1.24;
          });
        }
      }
      widenRaceStartFinishGates();
    };
  }

  function expandWorldAndLandmarks() {
    if (typeof worldGroup !== 'undefined' && worldGroup) {
      worldGroup.children.forEach(obj => {
        if (obj.isPoints || obj.userData._comfortExpanded) return;
        const rXZ = Math.hypot(obj.position.x, obj.position.z);
        if (rXZ < 0.05 && obj.position.y < 1.5) {
          const isFlatRotated = Math.abs(Math.abs(obj.rotation.x) - Math.PI / 2) < 0.25;
          if (isFlatRotated) {
            obj.scale.x *= ISLAND_EXPAND;
            obj.scale.y *= ISLAND_EXPAND;
          } else {
            obj.scale.x *= ISLAND_EXPAND;
            obj.scale.z *= ISLAND_EXPAND;
          }
          obj.userData._comfortExpanded = true;
        } else if (rXZ >= 11.0 && obj.position.y < 11.5) {
          obj.position.x *= LAYOUT_SPREAD;
          obj.position.z *= LAYOUT_SPREAD;
          obj.userData._comfortExpanded = true;
        }
      });
    }

    if (typeof orbitObjects !== 'undefined' && Array.isArray(orbitObjects)) {
      orbitObjects.forEach(obj => {
        if (obj && obj.userData && obj.userData.radius && !obj.userData._comfortOrbited) {
          obj.userData.radius *= LAYOUT_SPREAD;
          obj.userData._comfortOrbited = true;
        }
      });
    }
  }

  function expandCustomArenaGimmicks() {
    if (typeof scene === 'undefined' || !scene) return;
    const gim = scene.getObjectByName('ut3d_mega_gimmicks');
    if (!gim) return;
    gim.children.forEach(obj => {
      if (obj.userData._comfortNudged) return;
      const rXZ = Math.hypot(obj.position.x, obj.position.z);
      if (rXZ >= 11.4) {
        obj.position.x *= 1.11;
        obj.position.z *= 1.11;
        if (typeof obj.userData.baseX === 'number') obj.userData.baseX *= 1.11;
        if (typeof obj.userData.baseZ === 'number') obj.userData.baseZ *= 1.11;
        obj.userData._comfortNudged = true;
      }
    });
  }

  // -----------------------------------------------------------------------
  // 3. PEGUNUNGAN & PERBUKITAN 3D BERTEMA UNTUK SEMUA 15 ARENA!
  // -----------------------------------------------------------------------
  const mountainsGroup = new THREE.Group();
  mountainsGroup.name = 'ut3d_scenic_mountains';
  let mountainsAttached = false;

  const MOUNTAIN_PALETTES = {
    salju:           { kind: 'alpine',   base: 0x64748b, mid: 0x94a3b8, cap: 0xf8fafc, hill: 0xbae6fd },
    naga:            { kind: 'volcano',  base: 0x1c1917, mid: 0x292524, cap: 0xf97316, hill: 0x44403c },
    purba:           { kind: 'volcano',  base: 0x365314, mid: 0x44403c, cap: 0xea580c, hill: 0x4d7c0f },
    hotwheels_track: { kind: 'canyon',   base: 0x9a3412, mid: 0xc2410c, cap: 0xf97316, hill: 0xd97706 },
    balap:           { kind: 'canyon',   base: 0x15803d, mid: 0x78716c, cap: 0x94a3b8, hill: 0x22c55e },
    permen:          { kind: 'candy',    base: 0xf472b6, mid: 0xc084fc, cap: 0xffffff, hill: 0xf9a8d4 },
    pantai:          { kind: 'tropical', base: 0xd97706, mid: 0x15803d, cap: 0x22c55e, hill: 0x4ade80 },
    bajak_laut:      { kind: 'tropical', base: 0x78350f, mid: 0x166534, cap: 0x22c55e, hill: 0x15803d },
    bikinibottom:    { kind: 'reef',     base: 0x0e7490, mid: 0x0284c7, cap: 0x2dd4bf, hill: 0xf59e0b },
    laut:            { kind: 'reef',     base: 0x0c4a6e, mid: 0x0369a1, cap: 0x38bdf8, hill: 0x0e7490 },
    angkasa:         { kind: 'crystal',  base: 0x1e1b4b, mid: 0x4c1d95, cap: 0x22d3ee, hill: 0x312e81 },
    kota:            { kind: 'alpine',   base: 0x0f172a, mid: 0x1e293b, cap: 0x38bdf8, hill: 0x1e293b },
    konoha:          { kind: 'green',    base: 0x14532d, mid: 0x15803d, cap: 0x4ade80, hill: 0x22c55e },
    taman:           { kind: 'green',    base: 0x15803d, mid: 0x22c55e, cap: 0x86efac, hill: 0x4ade80 },
    nusantara:       { kind: 'green',    base: 0x14532d, mid: 0x166534, cap: 0x86efac, hill: 0x15803d }
  };

  function createMountainPeakMesh(pal, radius, height, seedIdx) {
    const grp = new THREE.Group();
    const baseMat = new THREE.MeshStandardMaterial({ color: pal.base, roughness: 0.82, flatShading: true });
    const midMat = new THREE.MeshStandardMaterial({ color: pal.mid, roughness: 0.78, flatShading: true });
    const capMat = pal.kind === 'volcano' || pal.kind === 'crystal'
      ? new THREE.MeshStandardMaterial({ color: pal.cap, emissive: pal.cap, emissiveIntensity: 0.65, roughness: 0.28, flatShading: true })
      : new THREE.MeshStandardMaterial({ color: pal.cap, roughness: 0.50, flatShading: true });

    if (pal.kind === 'canyon') {
      // Tebing batu merah bertingkat (Grand Canyon / Mesa ala Hot Wheels)
      const t1 = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.76, radius * 1.05, height * 0.45, 7), baseMat);
      t1.position.y = height * 0.225;
      const t2 = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.52, radius * 0.72, height * 0.36, 7), midMat);
      t2.position.set(radius * 0.08, height * 0.60, 0);
      const t3 = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.34, radius * 0.48, height * 0.22, 7), capMat);
      t3.position.set(-radius * 0.06, height * 0.87, 0);
      grp.add(t1, t2, t3);
    } else if (pal.kind === 'candy') {
      // Bukit bundar es krim pastel + lelehan krim putih + ceri merah!
      const hill = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.92, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), seedIdx % 2 === 0 ? baseMat : midMat);
      hill.scale.set(1.0, height / Math.max(1.2, radius * 0.9), 1.0);
      const frost = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.62, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.50), capMat);
      frost.position.y = height * 0.54;
      const cherry = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.16, 10, 8), new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.22 }));
      cherry.position.y = height * 0.54 + radius * 0.64;
      grp.add(hill, frost, cherry);
    } else if (pal.kind === 'volcano') {
      // Gunung Berapi dengan kawah menyala + bahu bukit batu
      const mainCone = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.26, radius * 1.02, height, 8), baseMat);
      mainCone.position.y = height * 0.5;
      const subPeak = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.62, height * 0.64, 7), midMat);
      subPeak.position.set(radius * 0.52, height * 0.32, radius * 0.14);
      const lavaPool = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.22, radius * 0.22, 0.18, 10), capMat);
      lavaPool.position.y = height - 0.05;
      grp.add(mainCone, subPeak, lavaPool);
    } else if (pal.kind === 'crystal') {
      // Pegunungan batu bulan + menara kristal kosmik menyala
      const ridge = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.95, height * 0.85, 6), baseMat);
      ridge.position.y = height * 0.425;
      const sub = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.62, height * 0.58, 6), midMat);
      sub.position.set(-radius * 0.45, height * 0.29, radius * 0.16);
      const crys = new THREE.Mesh(new THREE.OctahedronGeometry(radius * 0.34, 0), capMat);
      crys.scale.set(0.6, 2.2, 0.6);
      crys.position.set(radius * 0.20, height * 0.72, 0);
      crys.rotation.z = -0.22;
      grp.add(ridge, sub, crys);
    } else if (pal.kind === 'tropical' || pal.kind === 'reef') {
      // Bukit karang / gunung pulau tropis melengkung berlapis
      const mainM = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.98, height, 8), midMat);
      mainM.position.y = height * 0.5;
      const baseSkirt = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.82, radius * 1.15, height * 0.32, 8), baseMat);
      baseSkirt.position.y = height * 0.16;
      const sideM = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.64, height * 0.68, 7), capMat);
      sideM.position.set(radius * 0.55, height * 0.34, -radius * 0.12);
      grp.add(mainM, baseSkirt, sideM);
    } else {
      // Pegunungan Alpen / Nusantara / Konoha: 2 puncak gunung + tudung salju/hijau cerah!
      const mainM = new THREE.Mesh(new THREE.ConeGeometry(radius, height, 7), baseMat);
      mainM.position.y = height * 0.5;
      const sideM = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.68, height * 0.68, 7), midMat);
      sideM.position.set(radius * 0.56, height * 0.34, radius * 0.16);
      const capH = height * 0.34;
      const cap = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.35, capH, 7), capMat);
      cap.position.y = height - capH * 0.49;
      grp.add(mainM, sideM, cap);
    }

    grp.rotation.y = seedIdx * 1.17;
    return grp;
  }

  function createInteriorHillMesh(pal, rad, h) {
    const g = new THREE.Group();
    const mMat = new THREE.MeshStandardMaterial({ color: pal.hill, roughness: 0.72, flatShading: pal.kind !== 'candy' });
    const mound = new THREE.Mesh(new THREE.SphereGeometry(rad, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), mMat);
    mound.scale.set(1.0, Math.max(0.55, h / rad), 1.0);
    g.add(mound);

    if (pal.kind === 'green' || pal.kind === 'tropical' || pal.kind === 'alpine') {
      const cap = new THREE.Mesh(
        new THREE.ConeGeometry(rad * 0.42, h * 0.65, 6),
        new THREE.MeshStandardMaterial({ color: pal.cap, roughness: 0.62, flatShading: true })
      );
      cap.position.y = h * 0.72;
      g.add(cap);
    }
    return g;
  }

  function buildScenicMountainsAndHills(themeId) {
    if (typeof scene === 'undefined' || !scene) return;
    if (!mountainsAttached) {
      mountainsAttached = true;
      scene.add(mountainsGroup);
    }
    while (mountainsGroup.children.length) mountainsGroup.remove(mountainsGroup.children[0]);

    const tid = themeId || (typeof currentThemeId !== 'undefined' ? currentThemeId : 'kota');
    const pal = MOUNTAIN_PALETTES[tid] || MOUNTAIN_PALETTES.green;

    // A. BARISAN PEGUNUNGAN LATAR & TEPI PULAU (Sisi belakang megah, sisi depan terbuka untuk kamera!)
    const ringSlots = [
      // Belakang jauh (membingkai landmark tengah seperti Istana IKN, Tebing Hokage, Kastil Es)
      { x: -12.6, z: -16.8, r: 3.4, h: 8.8 },
      { x:  12.6, z: -16.8, r: 3.5, h: 9.2 },
      { x:  -7.6, z: -19.2, r: 3.1, h: 7.8 },
      { x:   7.6, z: -19.2, r: 3.1, h: 8.0 },
      { x:   0.0, z: -20.8, r: 4.2, h: 9.8 },
      // Samping kiri & kanan (tinggi sedang agar terasa berada di lembah pegunungan)
      { x: -17.6, z: -10.5, r: 3.0, h: 6.8 },
      { x:  17.6, z: -10.5, r: 3.0, h: 6.6 },
      { x: -19.2, z:  -3.2, r: 2.7, h: 5.2 },
      { x:  19.2, z:  -3.2, r: 2.7, h: 5.4 },
      { x: -18.5, z:   5.8, r: 2.4, h: 4.0 },
      { x:  18.5, z:   5.8, r: 2.4, h: 4.2 },
      // Sudut depan jauh (bukit rendah saja agar tidak menghalangi pandangan kamera!)
      { x: -14.8, z:  12.6, r: 2.2, h: 2.6 },
      { x:  14.8, z:  12.6, r: 2.2, h: 2.6 }
    ];

    ringSlots.forEach((sl, idx) => {
      // Hindari menumpuk langsung di atas Tebing Hokage (Konoha) atau Istana IKN (Nusantara)
      if (tid === 'konoha' && sl.z < -16 && Math.abs(sl.x) < 10) {
        sl = { ...sl, z: sl.z - 2.6, h: sl.h * 1.08 };
      } else if (tid === 'nusantara' && sl.z < -17 && Math.abs(sl.x) < 6) {
        sl = { ...sl, z: -21.8, h: 8.6 };
      } else if (tid === 'nusantara' && Math.abs(sl.x) > 15 && sl.z > -1 && sl.z < 7) {
        // Geser sedikit keluar agar tidak menyenggol Gedung Kopdes & SPPG!
        sl = { ...sl, x: sl.x * 1.10, z: sl.z + 2.2 };
      }

      const peak = createMountainPeakMesh(pal, sl.r, sl.h, idx);
      peak.position.set(sl.x, -0.55, sl.z);
      mountainsGroup.add(peak);
    });

    // B. BUKIT-BUKIT MINI DI CELAH KOSONG DALAM ARENA (Khusus Mode Petualangan)
    if (currentBoardMode === 'petualangan' && typeof isNearPathXZ === 'function') {
      let hillCount = 0;
      const interiorGrid = [
        [-9.2, -7.2], [9.2, -7.2], [-3.8, -8.4], [3.8, -8.4],
        [-10.2, 0.2], [10.2, 0.2], [-4.5, 1.5], [4.5, 1.5],
        [-9.0, 7.6], [9.0, 7.6], [0.0, -3.5], [0.0, 6.2]
      ];
      interiorGrid.forEach(([hx, hz], idx) => {
        if (hillCount >= 7) return;
        if (!isNearPathXZ(hx, hz, 2.75)) {
          const rad = 1.35 + (idx % 3) * 0.28;
          const h = 1.45 + (idx % 3) * 0.45;
          const mound = createInteriorHillMesh(pal, rad, h);
          mound.position.set(hx, -0.18, hz);
          mountainsGroup.add(mound);
          hillCount++;
        }
      });
    }
  }

  if (typeof buildEnvironment === 'function') {
    const _origBuildEnvCam = buildEnvironment;
    buildEnvironment = function (theme) {
      _origBuildEnvCam(theme);
      expandWorldAndLandmarks();
    };
  }

  // -----------------------------------------------------------------------
  // 4. BERSIHKAN KEBISINGAN VISUAL (GARIS HALUS & PARTIKEL LEMBUT)
  // -----------------------------------------------------------------------
  function applyComfortVisualSoftening() {
    applyBodyComfortClass();

    [typeof laddersGroup !== 'undefined' ? laddersGroup : null, typeof snakesGroup !== 'undefined' ? snakesGroup : null].forEach(grp => {
      if (!grp) return;
      grp.traverse(obj => {
        if (!obj.isMesh || !obj.geometry || !obj.material) return;
        if (obj.geometry.type === 'TubeGeometry' && obj.material.transparent) {
          if (obj.userData._origOp === undefined) obj.userData._origOp = obj.material.opacity;
          obj.material.opacity = comfortMode ? Math.min(0.22, obj.userData._origOp) : obj.userData._origOp;
          obj.material.needsUpdate = true;
        } else if (
          (obj.geometry.type === 'SphereGeometry' || obj.geometry.type === 'OctahedronGeometry') &&
          obj.geometry.parameters &&
          obj.geometry.parameters.radius >= 0.08 &&
          obj.geometry.parameters.radius <= 0.115 &&
          obj.children.length === 0
        ) {
          obj.scale.setScalar(comfortMode ? 0.55 : 1.0);
        }
      });
    });

    if (typeof ambientParticles !== 'undefined' && Array.isArray(ambientParticles)) {
      ambientParticles.forEach(pts => {
        if (!pts || !pts.material) return;
        if (pts.userData._origOp === undefined) {
          pts.userData._origOp = pts.material.opacity;
          pts.userData._origSz = pts.material.size;
        }
        pts.material.opacity = comfortMode ? pts.userData._origOp * 0.45 : pts.userData._origOp;
        pts.material.size = comfortMode ? pts.userData._origSz * 0.78 : pts.userData._origSz;
        pts.material.needsUpdate = true;
      });
    }

    if (typeof scene !== 'undefined' && scene) {
      const wg = scene.getObjectByName('ut3d_dynamic_weather');
      if (wg) {
        wg.children.forEach(ch => {
          if (ch.isPoints && ch.material) {
            if (ch.userData._origOp === undefined) ch.userData._origOp = ch.material.opacity;
            ch.material.opacity = comfortMode ? ch.userData._origOp * 0.42 : ch.userData._origOp;
            ch.material.needsUpdate = true;
          }
        });
      }
    }
  }

  if (typeof applyTheme === 'function') {
    const _origApplyThemeComf = applyTheme;
    applyTheme = function (themeId) {
      _origApplyThemeComf(themeId);
      expandCustomArenaGimmicks();
      widenRaceStartFinishGates();
      buildScenicMountainsAndHills(themeId);
      applyComfortVisualSoftening();
    };
  }

  if (typeof buildLadders === 'function') {
    const _origBLComf = buildLadders;
    buildLadders = function (theme) {
      _origBLComf(theme);
      applyComfortVisualSoftening();
    };
  }

  if (typeof buildSnakes === 'function') {
    const _origBSComf = buildSnakes;
    buildSnakes = function (theme) {
      _origBSComf(theme);
      applyComfortVisualSoftening();
    };
  }

  // -----------------------------------------------------------------------
  // 5. SISTEM 3 MODE KAMERA + PERPINDAHAN SUDUT INSTAN SAAT DIKETUK DI GAME
  // -----------------------------------------------------------------------
  const _santaiCamPos = new THREE.Vector3();
  const _santaiLookPos = new THREE.Vector3();

  if (typeof initThree === 'function') {
    const _origInitThreeComf = initThree;
    initThree = function () {
      _origInitThreeComf();
      if (typeof controls !== 'undefined' && controls) {
        controls.maxDistance = 60;
        controls.dampingFactor = 0.08;
      }
    };
  }

  if (typeof resetCameraView === 'function') {
    resetCameraView = function () {
      const isPortrait = window.innerHeight > window.innerWidth;
      isChaseCam = false;
      targetFov = 45;
      controlsTargetPos.set(0, 0.8, -1.0);
      cameraTargetPos.set(0, isPortrait ? 27.2 : 21.6, isPortrait ? 29.8 : 24.0);
      isCameraLerping = true;
    };
  }

  if (typeof updateChaseCamera === 'function') {
    const _origChaseCam = updateChaseCamera;
    updateChaseCamera = function (player, forwardDir, extraFov = 0) {
      if (camMode === 'papan') {
        isChaseCam = false;
        return;
      }
      if (camMode === 'pov') {
        return _origChaseCam(player, forwardDir, comfortMode ? 0 : extraFov);
      }
      if (!autoCamera || !player || !player.mesh) return;
      isChaseCam = true;
      isCameraLerping = true;

      const isPortrait = window.innerHeight > window.innerWidth;
      const offY = isPortrait ? 14.5 : 11.4;
      const offZ = isPortrait ? 15.2 : 12.2;
      targetFov = 45;

      const pos = player.mesh.position;
      _santaiCamPos.set(pos.x * 0.80, Math.max(6.2, pos.y + offY), pos.z * 0.82 + offZ);
      _santaiLookPos.set(pos.x * 0.86, pos.y + 0.45, pos.z * 0.86);

      cameraTargetPos.lerp(_santaiCamPos, 0.08);
      controlsTargetPos.lerp(_santaiLookPos, 0.10);
    };
  }

  if (typeof focusCameraOn === 'function') {
    const _origFocusCam = focusCameraOn;
    focusCameraOn = function (targetVec, offset) {
      if (suppressCameraFocus || camMode === 'papan') return;
      if (camMode === 'santai') {
        if (!autoCamera || !targetVec) return;
        isChaseCam = false;
        targetFov = 45;
        const isPortrait = window.innerHeight > window.innerWidth;
        const offY = isPortrait ? 14.5 : 11.4;
        const offZ = isPortrait ? 15.2 : 12.2;
        controlsTargetPos.set(targetVec.x * 0.84, targetVec.y + 0.45, targetVec.z * 0.84);
        cameraTargetPos.set(targetVec.x * 0.80, Math.max(6.2, targetVec.y + offY), targetVec.z * 0.82 + offZ);
        isCameraLerping = true;
        return;
      }
      return _origFocusCam(targetVec, offset);
    };
  }

  function applyImmediateCameraAngle() {
    const hud = document.getElementById('game-hud');
    const inGame = !!(hud && !hud.classList.contains('hidden'));
    if (!inGame || (typeof isBattleVSActive !== 'undefined' && isBattleVSActive)) return;

    if (camMode === 'papan') {
      if (typeof resetCameraView === 'function') resetCameraView();
      return;
    }

    const activeP = (Array.isArray(players) && players[currentPlayerIdx]) ? players[currentPlayerIdx] : null;
    if (!activeP || !activeP.mesh) return;
    const pos = activeP.mesh.position;

    if (camMode === 'santai') {
      isChaseCam = false;
      targetFov = 45;
      const isPortrait = window.innerHeight > window.innerWidth;
      const offY = isPortrait ? 14.5 : 11.4;
      const offZ = isPortrait ? 15.2 : 12.2;
      controlsTargetPos.set(pos.x * 0.84, pos.y + 0.45, pos.z * 0.84);
      cameraTargetPos.set(pos.x * 0.80, Math.max(6.2, pos.y + offY), pos.z * 0.82 + offZ);
      isCameraLerping = true;
    } else if (camMode === 'pov') {
      isChaseCam = false;
      targetFov = 46;
      const yaw = activeP.mesh.rotation ? activeP.mesh.rotation.y : 0;
      const fx = Math.sin(yaw), fz = Math.cos(yaw);
      controlsTargetPos.set(pos.x + fx * 2.4, pos.y + 0.7, pos.z + fz * 2.4);
      cameraTargetPos.set(pos.x - fx * 5.6, Math.max(pos.y + 2.2, pos.y + 3.4), pos.z - fz * 5.6);
      isCameraLerping = true;
    }
  }

  if (typeof relocateOneSnakeAfterRound === 'function') {
    const _origRelocComf = relocateOneSnakeAfterRound;
    relocateOneSnakeAfterRound = async function () {
      if (camMode !== 'pov') suppressCameraFocus = true;
      try { return await _origRelocComf(); }
      finally { suppressCameraFocus = false; }
    };
  }

  if (typeof startGame === 'function') {
    const _origStartComf = startGame;
    startGame = function (mabarData = null) {
      autoCamera = camMode !== 'papan';
      _origStartComf(mabarData);
      bindCamCycleButton();
      buildScenicMountainsAndHills(currentThemeId);
      applyComfortVisualSoftening();
      if (camMode === 'papan' && typeof resetCameraView === 'function') {
        resetCameraView();
      }
    };
  }

  // -----------------------------------------------------------------------
  // 6. REDAM GETAR LAYAR (SCREEN SHAKE) & ZOOM MENDADAK SAAT MODE NYAMAN ON
  // -----------------------------------------------------------------------
  function comfortGuardLoop() {
    requestAnimationFrame(comfortGuardLoop);
    if (comfortMode) {
      if (typeof screenShake !== 'undefined' && screenShake > 0) {
        screenShake = 0;
      }
      if (typeof targetFov !== 'undefined' && !isBattleVSActive) {
        if (targetFov < 41) targetFov = 41;
        if (targetFov > 46) targetFov = 46;
      }
    }
  }
  requestAnimationFrame(comfortGuardLoop);

  // -----------------------------------------------------------------------
  // 7. SINKRONISASI TOMBOL HUD (#btn-autocam) & KARTU PENGATURAN TAB ARENA
  // -----------------------------------------------------------------------
  function setCamMode(nextMode, silent = false) {
    if (!['santai', 'papan', 'pov'].includes(nextMode)) return;
    camMode = nextMode;
    autoCamera = camMode !== 'papan';
    try { localStorage.setItem('ut3d_cam_mode', camMode); } catch (e) {}
    applyImmediateCameraAngle();
    syncCameraAndComfortUI();
    if (!silent && typeof showToast === 'function') {
      const msgMap = {
        santai: '🎥 Kamera Santai (Anti-Pusing): Ikuti halus tanpa berputar!',
        papan:  '🗺️ Kamera Papan Penuh: Kamera diam lega, bebas putar manual!',
        pov:    '🏎️ Kamera POV Balap: Ikuti dekat di belakang karakter!'
      };
      showToast(msgMap[camMode]);
    }
  }

  function syncCameraAndComfortUI() {
    const hudBtn = document.getElementById('btn-autocam');
    if (hudBtn) {
      const cfg = {
        santai: { icon: '🎥', label: 'Santai', grad: 'from-emerald-400 to-green-500' },
        papan:  { icon: '🗺️', label: 'Papan',  grad: 'from-sky-400 to-blue-600' },
        pov:    { icon: '🏎️', label: 'POV',    grad: 'from-amber-400 to-orange-500' }
      }[camMode] || { icon: '🎥', label: 'Santai', grad: 'from-emerald-400 to-green-500' };

      hudBtn.className = `btn-juicy bg-gradient-to-b ${cfg.grad} text-white px-2.5 sm:px-3.5 h-10 sm:h-11 rounded-2xl border-2 border-white flex items-center gap-1 font-extrabold text-xs sm:text-sm`;
      hudBtn.innerHTML = `<span>${cfg.icon}</span><span class="ut-cam-lbl">${cfg.label}</span>`;
      hudBtn.title = `Mode Kamera: ${cfg.label} (Ketuk untuk ganti)`;
    }

    ['santai', 'papan', 'pov'].forEach(mid => {
      const b = document.getElementById(`btn-cam-mode-${mid}`);
      if (!b) return;
      const active = camMode === mid;
      b.className = `btn-juicy flex-1 py-1.5 px-1.5 rounded-xl text-[11px] font-black border-2 transition ${
        active
          ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white border-white ring-2 ring-amber-300 shadow'
          : 'bg-white text-indigo-950 border-slate-200'
      }`;
    });

    const comfBtn = document.getElementById('btn-toggle-comfort');
    if (comfBtn) {
      comfBtn.textContent = comfortMode ? '😌 Mode Nyaman (No Getar): ON' : '💥 Efek Penuh (Getar & Kilat): ON';
      comfBtn.className = `btn-juicy w-full py-1.5 px-2.5 rounded-xl text-[11px] font-black border transition ${
        comfortMode
          ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
          : 'bg-amber-100 text-amber-950 border-amber-300'
      }`;
    }
  }

  function bindCamCycleButton() {
    const hudBtn = document.getElementById('btn-autocam');
    if (!hudBtn) return;
    hudBtn.onclick = () => {
      if (typeof sfx !== 'undefined') sfx.playClick();
      const order = ['santai', 'papan', 'pov'];
      const next = order[(order.indexOf(camMode) + 1) % order.length];
      setCamMode(next, false);
    };
    syncCameraAndComfortUI();
  }

  if (typeof bindUIEvents === 'function') {
    const _origBindUIComf = bindUIEvents;
    bindUIEvents = function () {
      _origBindUIComf();
      bindCamCycleButton();
    };
  }

  function injectComfortCardUI() {
    if (document.getElementById('ut-comfort-cam-card')) return;
    const anchor = document.getElementById('ut-mech-selector-card') || document.getElementById('mood-selector-bar') || document.getElementById('arena-hero-card');
    if (!anchor) return;

    const card = document.createElement('div');
    card.id = 'ut-comfort-cam-card';
    card.className = 'mt-2.5 p-2.5 rounded-2xl bg-emerald-50/90 backdrop-blur-sm border-2 border-emerald-200 shadow-sm space-y-2';
    card.innerHTML = `
      <div class="flex items-center justify-between gap-2 px-0.5">
        <span class="text-[11px] font-black text-emerald-950 uppercase tracking-wide">👀 Kamera & Anti-Pusing</span>
        <span class="text-[10px] font-bold text-emerald-700">Jalan lebar + Pegunungan 3D</span>
      </div>
      <div class="flex items-center gap-1.5">
        <button id="btn-cam-mode-santai" type="button">🎥 Santai</button>
        <button id="btn-cam-mode-papan" type="button">🗺️ Papan Penuh</button>
        <button id="btn-cam-mode-pov" type="button">🏎️ POV Balap</button>
      </div>
      <button id="btn-toggle-comfort" type="button"></button>
    `;
    anchor.insertAdjacentElement('afterend', card);

    document.getElementById('btn-cam-mode-santai').onclick = () => { if (typeof sfx !== 'undefined') sfx.playClick(); setCamMode('santai'); };
    document.getElementById('btn-cam-mode-papan').onclick = () => { if (typeof sfx !== 'undefined') sfx.playClick(); setCamMode('papan'); };
    document.getElementById('btn-cam-mode-pov').onclick = () => { if (typeof sfx !== 'undefined') sfx.playClick(); setCamMode('pov'); };

    document.getElementById('btn-toggle-comfort').onclick = () => {
      if (typeof sfx !== 'undefined') sfx.playClick();
      comfortMode = !comfortMode;
      try { localStorage.setItem('ut3d_comfort_mode', comfortMode ? '1' : '0'); } catch (e) {}
      applyComfortVisualSoftening();
      syncCameraAndComfortUI();
      showToast(comfortMode ? '😌 Mode Nyaman AKTIF (No getar & visual lebih tenang)!' : '💥 Mode Efek Penuh AKTIF!');
    };

    syncCameraAndComfortUI();
  }

  window.addEventListener('load', () => {
    setTimeout(() => {
      autoCamera = camMode !== 'papan';
      bindCamCycleButton();
      injectComfortCardUI();
      expandWorldAndLandmarks();
      expandCustomArenaGimmicks();
      widenRaceStartFinishGates();
      buildScenicMountainsAndHills(currentThemeId);
      applyComfortVisualSoftening();
      syncCameraAndComfortUI();
    }, 460);
  });

  window.setComfortCamMode = setCamMode;
})();
