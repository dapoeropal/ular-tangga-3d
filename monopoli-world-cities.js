// =========================================================================
// MONOPOLI-WORLD-CITIES.JS V2.0 — PLUG-IN DIORAMA 3D SEMARANG & YOGYAKARTA
// + FIX 100% SEMUA ATAP MIRING (helper roof4: rotateY DULU BARU scale!)
// + KERETA API KAI 3D BERPUTAR DI TENGAH ALUN-ALUN (SEMARANG & JOGJA)
//   (REL + BANTALAN KAYU + LOKOMOTIF CC206 + 2 GERBONG MENIKUNG MULUS!)
// =========================================================================
window.MonoWorldCities = (function () {
  let centerTrain = null; // { cars: [{ mesh, uOff }], u: 0, speed: 0.036 }

  // Helper anti-miring: atap limas/limasan 4 sisi (rotateY DULU baru scale!)
  function roof4(w, d, h, hex, x, y, z, M, opts = {}) {
    const geo = new THREE.ConeGeometry(1.0, h, 4);
    geo.rotateY(Math.PI / 4);
    geo.scale(w / Math.SQRT2, 1.0, d / Math.SQRT2);
    const m = new THREE.Mesh(geo, M(hex, opts));
    m.position.set(x, y, z);
    return m;
  }

  // Helper atap trapesium (Limasan / Joglo datar atas) 100% lurus
  function frustumRoof4(wTop, dTop, wBot, dBot, h, hex, x, y, z, M, opts = {}) {
    const ratio = wBot > 0 ? (wTop / wBot) : 0.5;
    const geo = new THREE.CylinderGeometry(ratio, 1.0, h, 4);
    geo.rotateY(Math.PI / 4);
    geo.scale(wBot / Math.SQRT2, 1.0, dBot / Math.SQRT2);
    const m = new THREE.Mesh(geo, M(hex, opts));
    m.position.set(x, y, z);
    return m;
  }

  // Sampling posisi & arah di jalur lingkar Alun-Alun (sama presisi dengan jalan aspal!)
  function sampleAlunLoop(uRaw) {
    const u = ((uRaw % 1) + 1) % 1;
    const hx = 5.86, hz = 6.11, r = 2.71, cx = hx - r, cz = hz - r;
    const sx = 2 * cx, sz = 2 * cz, arc = 0.5 * Math.PI * r;
    const lens = [sx, arc, sz, arc, sx, arc, sz, arc];
    const perim = 2 * (sx + sz) + 4 * arc;
    let d = u * perim, idx = 0;
    while (idx < 7 && d > lens[idx]) { d -= lens[idx]; idx++; }
    let x = 0, z = 0, dx = 0, dz = 1;
    if (idx === 0)      { x = cx - d; z = hz; dx = -1; dz = 0; }
    else if (idx === 1) { const a = d / r; x = -cx - Math.sin(a) * r; z =  cz + Math.cos(a) * r; dx = -Math.cos(a); dz = -Math.sin(a); }
    else if (idx === 2) { x = -hx; z = cz - d; dx = 0; dz = -1; }
    else if (idx === 3) { const a = d / r; x = -cx - Math.cos(a) * r; z = -cz - Math.sin(a) * r; dx =  Math.sin(a); dz = -Math.cos(a); }
    else if (idx === 4) { x = -cx + d; z = -hz; dx = 1; dz = 0; }
    else if (idx === 5) { const a = d / r; x =  cx + Math.sin(a) * r; z = -cz - Math.cos(a) * r; dx =  Math.cos(a); dz =  Math.sin(a); }
    else if (idx === 6) { x =  hx; z = -cz + d; dx = 0; dz = 1; }
    else                { const a = d / r; x =  cx + Math.cos(a) * r; z =  cz + Math.sin(a) * r; dx = -Math.sin(a); dz =  Math.cos(a); }
    return { x, z, yaw: Math.atan2(dx, dz), perim };
  }

  // -----------------------------------------------------------------------
  // KERETA API KAI 3D BERPUTAR DI TENGAH ALUN-ALUN (SEMARANG & YOGYAKARTA!)
  // -----------------------------------------------------------------------
  function buildAlunTrainTrackAndKAI(parent, isNight, api) {
    const { box, cyl, sph, M } = api;
    const trackGrp = new THREE.Group();

    // 1. Bantalan Kayu & Rel Baja Ganda sepanjang lintasan lingkar
    const numSleepers = 88;
    const sleeperGeo = new THREE.BoxGeometry(0.68, 0.03, 0.11);
    const sleeperMat = M(0x5c3a21);
    const railSegGeo = new THREE.BoxGeometry(0.045, 0.045, 0.56);
    const railMat = M(0xcbd5e1);

    for (let i = 0; i < numSleepers; i++) {
      const pt = sampleAlunLoop(i / numSleepers);
      const sl = new THREE.Mesh(sleeperGeo, sleeperMat);
      sl.position.set(pt.x, 0.175, pt.z);
      sl.rotation.y = pt.yaw;
      trackGrp.add(sl);

      const nx = Math.cos(pt.yaw), nz = -Math.sin(pt.yaw);
      [-0.22, 0.22].forEach(off => {
        const rl = new THREE.Mesh(railSegGeo, railMat);
        rl.position.set(pt.x + nx * off, 0.20, pt.z + nz * off);
        rl.rotation.y = pt.yaw;
        trackGrp.add(rl);
      });
    }
    parent.add(trackGrp);

    // 2. Rangkaian Kereta Api KAI (1 Lokomotif CC206 + 2 Gerbong Eksekutif)
    const buildLoco = () => {
      const loco = new THREE.Group();
      loco.add(
        // Rangka bawah gelap + cowcatcher depan
        box(0.50, 0.12, 1.24, 0x1e293b, 0, 0.13, 0),
        box(0.46, 0.10, 0.14, 0xdc2626, 0, 0.11, 0.64),
        // Badan utama putih bersih khas KAI + strip oranye & biru ikonik!
        box(0.48, 0.34, 1.12, 0xf8fafc, 0, 0.35, -0.02),
        box(0.50, 0.07, 1.14, 0xf97316, 0, 0.26, -0.02),
        box(0.50, 0.06, 1.14, 0x1d4ed8, 0, 0.20, -0.02),
        // Kabin masinis & kaca depan biru gelap
        box(0.46, 0.24, 0.34, 0xf8fafc, 0, 0.44, 0.40),
        box(0.42, 0.14, 0.05, 0x0f172a, 0, 0.46, 0.56),
        // Atap lokomotif abu-abu + knalpot
        box(0.42, 0.06, 1.00, 0x64748b, 0, 0.55, -0.04),
        cyl(0.05, 0.06, 0.10, 8, 0x334155, 0, 0.61, -0.20),
        // Lampu sorot depan menyala terang!
        sph(0.055, 0xfef08a, -0.14, 0.28, 0.58, { basic: true }),
        sph(0.055, 0xfef08a,  0.14, 0.28, 0.58, { basic: true }),
        sph(0.045, 0xfef9c3,  0.00, 0.54, 0.55, { basic: true })
      );
      if (isNight) {
        const beam = new THREE.Mesh(
          new THREE.ConeGeometry(0.32, 1.25, 10, 1, true),
          new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false })
        );
        beam.rotation.x = -Math.PI / 2;
        beam.position.set(0, 0.24, 1.20);
        loco.add(beam);
      }
      [-0.40, 0.0, 0.40].forEach(wz => {
        const ax = cyl(0.08, 0.08, 0.52, 8, 0x0f172a, 0, 0.08, wz);
        ax.rotation.z = Math.PI / 2;
        loco.add(ax);
      });
      return loco;
    };

    const buildCoach = (accentHex) => {
      const car = new THREE.Group();
      car.add(
        box(0.48, 0.10, 1.14, 0x1e293b, 0, 0.12, 0),
        box(0.46, 0.34, 1.08, 0xf8fafc, 0, 0.34, 0),
        box(0.48, 0.06, 1.10, accentHex, 0, 0.23, 0),
        box(0.48, 0.04, 1.10, 0x1d4ed8, 0, 0.19, 0),
        box(0.40, 0.05, 1.04, 0x94a3b8, 0, 0.53, 0),
        // Sambungan karet antar gerbong (gangway)
        box(0.30, 0.28, 0.12, 0x334155, 0, 0.32, 0.58)
      );
      const winCol = isNight ? 0xfef08a : 0x38bdf8;
      [-0.36, -0.12, 0.12, 0.36].forEach(wz => {
        car.add(box(0.485, 0.12, 0.16, winCol, 0, 0.38, wz, isNight ? { basic: true } : {}));
      });
      [-0.36, 0.36].forEach(wz => {
        const ax = cyl(0.075, 0.075, 0.50, 8, 0x0f172a, 0, 0.075, wz);
        ax.rotation.z = Math.PI / 2;
        car.add(ax);
      });
      return car;
    };

    const loco = buildLoco();
    const coach1 = buildCoach(0xf97316);
    const coach2 = buildCoach(0x0284c7);
    parent.add(loco, coach1, coach2);

    const perim = sampleAlunLoop(0).perim;
    const dCar = 1.24 / perim;
    centerTrain = {
      u: 0.12,
      speed: 0.036,
      cars: [
        { mesh: loco,   uOff: 0 },
        { mesh: coach1, uOff: -dCar },
        { mesh: coach2, uOff: -dCar * 2 }
      ]
    };
    update(0, 0);
  }

  // -----------------------------------------------------------------------
  // 1. LANDMARK 3D KHUSUS SEMARANG & YOGYAKARTA (SEMUA ATAP 100% LURUS!)
  // -----------------------------------------------------------------------
  function buildLawangSewu3D(scale, api) {
    const { box, cyl, sph, M } = api;
    const g = new THREE.Group();
    g.add(
      box(2.05, 0.10, 0.90, 0xd6d3d1, 0, 0.05, 0),
      box(1.88, 0.54, 0.72, 0xfefce8, 0, 0.37, 0),
      box(1.92, 0.06, 0.76, 0xd97706, 0, 0.36, 0)
    );
    for (let i = -3; i <= 3; i++) {
      g.add(
        box(0.14, 0.22, 0.05, 0x451a03, i * 0.24, 0.21, 0.36),
        box(0.14, 0.20, 0.05, 0x1e293b, i * 0.24, 0.50, 0.36)
      );
    }
    // Atap merah Belanda 100% LURUS (pakai frustumRoof4, anti melintir!)
    g.add(
      frustumRoof4(1.36, 0.24, 2.02, 0.84, 0.34, 0xb91c1c, 0, 0.81, 0, M),
      box(1.38, 0.05, 0.08, 0x7f1d1d, 0, 0.99, 0)
    );
    [-0.78, 0.78].forEach(tx => {
      g.add(
        box(0.36, 0.92, 0.42, 0xfefce8, tx, 0.56, 0.20),
        box(0.38, 0.06, 0.44, 0xb91c1c, tx, 0.60, 0.20),
        cyl(0.16, 0.18, 0.22, 10, 0x78350f, tx, 1.12, 0.20),
        sph(0.17, 0x0f766e, tx, 1.24, 0.20),
        cyl(0.02, 0.03, 0.24, 6, 0xfacc15, tx, 1.44, 0.20)
      );
    });
    g.scale.setScalar(scale);
    return g;
  }

  function buildSamPooKong3D(scale, api) {
    const { box, cyl, sph, M } = api;
    const g = new THREE.Group();
    g.add(
      box(1.90, 0.10, 1.05, 0xe7e5e4, 0, 0.05, 0),
      box(1.48, 0.38, 0.72, 0xdc2626, 0, 0.29, 0),
      box(1.52, 0.06, 0.76, 0xfacc15, 0, 0.48, 0)
    );
    // 3 tingkat atap klenteng hijau-emas 100% LURUS!
    [
      [1.76, 0.96, 1.32, 0.62, 0.22, 0.59, 0x15803d],
      [1.36, 0.70, 0.96, 0.44, 0.20, 0.80, 0x166534],
      [0.98, 0.46, 0.64, 0.22, 0.18, 0.99, 0x14532d]
    ].forEach(([wb, db, wt, dt, h, y, col]) => {
      g.add(
        frustumRoof4(wt, dt, wb, db, h, col, 0, y, 0, M),
        box(wb + 0.04, 0.035, db + 0.04, 0xfacc15, 0, y - h * 0.48, 0)
      );
    });
    g.add(
      box(0.68, 0.05, 0.08, 0xfacc15, 0, 1.10, 0),
      sph(0.06, 0xfde047, -0.34, 1.14, 0, { basic: true }),
      sph(0.06, 0xfde047,  0.34, 1.14, 0, { basic: true })
    );
    [-0.56, -0.22, 0.22, 0.56].forEach(px => g.add(cyl(0.04, 0.045, 0.38, 8, 0xfacc15, px, 0.29, 0.38)));
    g.scale.setScalar(scale);
    return g;
  }

  function buildTuguMuda3D(scale, api) {
    const { box, cyl, cone, sph } = api;
    const g = new THREE.Group();
    g.add(
      cyl(0.84, 0.92, 0.12, 16, 0x16a34a, 0, 0.06, 0),
      cyl(0.66, 0.72, 0.08, 16, 0x38bdf8, 0, 0.14, 0),
      box(0.76, 0.26, 0.76, 0xe7e5e4, 0, 0.28, 0),
      cyl(0.18, 0.28, 1.45, 5, 0xfefce8, 0, 1.12, 0),
      cone(0.19, 0.42, 5, 0xf59e0b, 0, 2.04, 0),
      sph(0.08, 0xfef08a, 0, 2.28, 0, { basic: true })
    );
    g.scale.setScalar(scale);
    return g;
  }

  function buildMAJT3D(scale, api) {
    const { box, cyl, cone, sph } = api;
    const g = new THREE.Group();
    g.add(
      box(1.90, 0.08, 1.24, 0xe7e5e4, 0, 0.04, 0),
      box(1.16, 0.44, 0.78, 0xf8fafc, -0.18, 0.30, -0.06),
      box(1.20, 0.08, 0.82, 0x15803d, -0.18, 0.55, -0.06),
      sph(0.36, 0x16a34a, -0.18, 0.64, -0.06),
      cone(0.05, 0.24, 8, 0xfacc15, -0.18, 1.08, -0.06)
    );
    g.add(
      cyl(0.09, 0.12, 1.42, 8, 0xfef3c7, 0.64, 0.78, -0.08),
      cyl(0.16, 0.14, 0.16, 8, 0x15803d, 0.64, 1.24, -0.08),
      sph(0.11, 0xfacc15, 0.64, 1.54, -0.08)
    );
    [[-0.45, 0.44], [0.05, 0.44], [0.48, 0.44]].forEach(([px, pz]) => {
      g.add(
        cyl(0.02, 0.025, 0.38, 6, 0x94a3b8, px, 0.26, pz),
        cone(0.22, 0.10, 6, 0xfefce8, px, 0.48, pz)
      );
    });
    g.scale.setScalar(scale);
    return g;
  }

  function buildTuguJogja3D(scale, api) {
    const { box, cyl, cone, sph } = api;
    const g = new THREE.Group();
    g.add(
      cyl(0.86, 0.90, 0.10, 16, 0x475569, 0, 0.05, 0),
      box(0.84, 0.20, 0.84, 0xf8fafc, 0, 0.18, 0),
      box(0.64, 0.34, 0.64, 0xfefce8, 0, 0.44, 0),
      box(0.68, 0.06, 0.68, 0xfacc15, 0, 0.62, 0),
      cyl(0.16, 0.22, 1.08, 12, 0xf8fafc, 0, 1.18, 0),
      cyl(0.19, 0.19, 0.08, 12, 0xfacc15, 0, 1.20, 0),
      cyl(0.24, 0.18, 0.12, 12, 0xf8fafc, 0, 1.76, 0),
      cone(0.16, 0.34, 10, 0xfacc15, 0, 1.98, 0),
      sph(0.07, 0xfde047, 0, 2.18, 0, { basic: true })
    );
    g.scale.setScalar(scale);
    return g;
  }

  function buildKeratonJogja3D(scale, api) {
    const { box, cyl, sph, M } = api;
    const g = new THREE.Group();
    g.add(
      box(1.96, 0.10, 1.18, 0xe7e5e4, 0, 0.05, 0),
      box(1.68, 0.14, 0.94, 0xd6d3d1, 0, 0.16, 0)
    );
    [[-0.68, -0.34], [0.68, -0.34], [-0.68, 0.34], [0.68, 0.34], [0, -0.34], [0, 0.34]].forEach(([px, pz]) => {
      g.add(
        cyl(0.042, 0.048, 0.44, 8, 0x14532d, px, 0.44, pz),
        cyl(0.052, 0.052, 0.06, 8, 0xfacc15, px, 0.62, pz)
      );
    });
    // Atap Joglo 2 tingkat 100% LURUS sejajar pendopo!
    g.add(
      box(1.78, 0.05, 1.06, 0x15803d, 0, 0.67, 0),
      frustumRoof4(1.00, 0.56, 1.84, 1.10, 0.24, 0x9a3412, 0, 0.81, 0, M),
      roof4(1.04, 0.60, 0.44, 0x7c2d12, 0, 1.14, 0, M),
      box(0.46, 0.05, 0.07, 0xfacc15, 0, 1.37, 0),
      sph(0.055, 0xfde047, 0, 1.43, 0, { basic: true })
    );
    g.scale.setScalar(scale);
    return g;
  }

  function buildPrambanan3D(scale, api) {
    const { box, M } = api;
    const g = new THREE.Group();
    g.add(box(1.94, 0.10, 1.06, 0x78716c, 0, 0.05, 0));
    const addCandi = (cx, hScale) => {
      const cg = new THREE.Group();
      cg.position.set(cx, 0.10, 0);
      cg.add(
        box(0.56, 0.24, 0.56, 0x57534e, 0, 0.12, 0),
        box(0.46, 0.34, 0.46, 0x44403c, 0, 0.40, 0),
        box(0.36, 0.30, 0.36, 0x57534e, 0, 0.72, 0),
        box(0.24, 0.26, 0.24, 0x44403c, 0, 0.99, 0),
        // Semua puncak candi & ratna 100% LURUS sejajar dinding candi!
        roof4(0.28, 0.28, 0.42, 0x292524, 0, 1.32, 0, M),
        roof4(0.12, 0.12, 0.18, 0x57534e, -0.20, 0.64,  0.20, M),
        roof4(0.12, 0.12, 0.18, 0x57534e,  0.20, 0.64,  0.20, M),
        roof4(0.12, 0.12, 0.18, 0x57534e, -0.20, 0.64, -0.20, M),
        roof4(0.12, 0.12, 0.18, 0x57534e,  0.20, 0.64, -0.20, M)
      );
      cg.scale.set(hScale, hScale, hScale);
      g.add(cg);
    };
    addCandi(-0.62, 0.78);
    addCandi( 0.00, 1.08);
    addCandi( 0.62, 0.78);
    g.scale.setScalar(scale);
    return g;
  }

  function buildExtraLandmark3D(tile, api) {
    const { box, cyl, cone, sph, M } = api;
    const lm = tile.lm;
    const g = new THREE.Group();
    const addBase = (hex = 0xe7e5e4, rimHex = 0x94a3b8) => {
      g.add(box(1.50, 0.06, 0.78, rimHex, 0, 0.03, 0), box(1.42, 0.05, 0.70, hex, 0, 0.075, 0));
    };

    // --- SEMARANG ---
    if (lm === 'lawang_sewu') {
      const m = buildLawangSewu3D(0.72, api); m.position.y = 0.04; g.add(m); return g;
    }
    if (lm === 'sam_poo_kong') {
      const m = buildSamPooKong3D(0.74, api); m.position.y = 0.04; g.add(m); return g;
    }
    if (lm === 'tugu_muda') {
      const m = buildTuguMuda3D(0.58, api); m.position.y = 0.04; g.add(m); return g;
    }
    if (lm === 'majt_smg') {
      const m = buildMAJT3D(0.74, api); m.position.y = 0.04; g.add(m); return g;
    }
    if (lm === 'kota_lama') {
      addBase(0xd6d3d1, 0x78716c);
      g.add(
        box(0.78, 0.44, 0.50, 0xf8fafc, -0.22, 0.32, -0.02),
        sph(0.28, 0xb91c1c, -0.22, 0.56, -0.02),
        cyl(0.03, 0.04, 0.24, 6, 0xfacc15, -0.22, 0.88, -0.02),
        box(0.42, 0.34, 0.42, 0xfef3c7, 0.40, 0.27, -0.02),
        roof4(0.48, 0.48, 0.22, 0x9a3412, 0.40, 0.55, -0.02, M)
      );
      return g;
    }
    if (lm === 'simpang_lima_smg') {
      addBase(0x22c55e, 0x475569);
      g.add(
        cyl(0.54, 0.58, 0.07, 16, 0x65a30d, 0, 0.13, 0),
        box(0.50, 0.30, 0.36, 0xf8fafc, -0.34, 0.26, -0.06),
        sph(0.16, 0x16a34a, -0.34, 0.46, -0.06),
        box(0.46, 0.42, 0.34, 0x0284c7, 0.36, 0.31, -0.06),
        box(0.48, 0.06, 0.36, 0xfacc15, 0.36, 0.54, -0.06)
      );
      return g;
    }
    if (lm === 'kpg_pelangi') {
      addBase(0x94a3b8, 0x475569);
      [[-0.44, 0xef4444, 0xfacc15], [0.0, 0x38bdf8, 0xec4899], [0.44, 0x22c55e, 0xf97316]].forEach(([hx, c1, c2]) => {
        g.add(
          box(0.38, 0.32, 0.38, c1, hx, 0.26, -0.04),
          roof4(0.44, 0.44, 0.22, c2, hx, 0.52, -0.04, M)
        );
      });
      return g;
    }
    if (lm === 'pantai_marina') {
      addBase(0x0ea5e9, 0x0284c7);
      g.add(
        box(1.38, 0.08, 0.26, 0xfde68a, 0, 0.13, -0.18),
        cyl(0.035, 0.05, 0.48, 6, 0x78350f, -0.44, 0.38, -0.18),
        cone(0.24, 0.18, 6, 0x16a34a, -0.44, 0.66, -0.18, { flat: true }),
        box(0.40, 0.10, 0.16, 0xffffff, 0.26, 0.16, 0.14),
        cone(0.14, 0.34, 4, 0xef4444, 0.26, 0.38, 0.14)
      );
      return g;
    }
    if (lm === 'maerokoco') {
      addBase(0x38bdf8, 0x15803d);
      g.add(
        box(0.96, 0.06, 0.18, 0xb45309, 0, 0.14, 0.16),
        box(0.52, 0.28, 0.38, 0xfef3c7, -0.18, 0.25, -0.10),
        roof4(0.60, 0.46, 0.24, 0x9a3412, -0.18, 0.50, -0.10, M),
        cyl(0.035, 0.05, 0.34, 6, 0x78350f, 0.44, 0.28, -0.06),
        sph(0.18, 0x15803d, 0.44, 0.50, -0.06, { flat: true })
      );
      return g;
    }
    if (lm === 'gua_kreo') {
      addBase(0x0284c7, 0x15803d);
      g.add(
        cone(0.46, 0.68, 6, 0x57534e, -0.28, 0.42, -0.10, { flat: true }),
        box(0.24, 0.24, 0.12, 0x0f172a, -0.28, 0.22, 0.14),
        box(0.74, 0.06, 0.16, 0xdc2626, 0.28, 0.20, 0.12),
        cyl(0.03, 0.04, 0.26, 6, 0x78350f, 0.46, 0.24, -0.14),
        sph(0.16, 0x16a34a, 0.46, 0.42, -0.14, { flat: true })
      );
      return g;
    }
    if (lm === 'dusun_semilir') {
      addBase(0x22c55e, 0x78350f);
      [[-0.38, 0.54], [0.02, 0.72], [0.42, 0.50]].forEach(([sx, sh]) => {
        g.add(
          cyl(0.16, 0.24, sh * 0.65, 10, 0xb45309, sx, 0.10 + sh * 0.32, -0.04),
          cone(0.17, sh * 0.45, 10, 0x78350f, sx, 0.10 + sh * 0.85, -0.04)
        );
      });
      return g;
    }
    if (lm === 'gedong_songo') {
      addBase(0x4d7c0f, 0x57534e);
      [-0.42, 0.0, 0.42].forEach((cx, i) => {
        const sc = i === 1 ? 1.15 : 0.85;
        g.add(
          box(0.30 * sc, 0.28 * sc, 0.30 * sc, 0x57534e, cx, 0.10 + 0.14 * sc, -0.04),
          roof4(0.34 * sc, 0.34 * sc, 0.28 * sc, 0x44403c, cx, 0.10 + 0.42 * sc, -0.04, M)
        );
      });
      return g;
    }
    if (lm === 'semawis') {
      addBase(0x475569, 0xb91c1c);
      g.add(
        box(0.10, 0.54, 0.10, 0xdc2626, -0.50, 0.37, 0.10),
        box(0.10, 0.54, 0.10, 0xdc2626,  0.50, 0.37, 0.10),
        box(1.18, 0.12, 0.16, 0xb91c1c,  0.00, 0.66, 0.10),
        box(0.84, 0.06, 0.18, 0xfacc15,  0.00, 0.66, 0.11, { basic: true })
      );
      [-0.30, 0, 0.30].forEach(lx => g.add(sph(0.08, 0xef4444, lx, 0.54, 0.10, { basic: true })));
      return g;
    }
    if (lm === 'pelabuhan_smg') {
      addBase(0x0284c7, 0x334155);
      g.add(
        box(1.38, 0.12, 0.30, 0x94a3b8, 0, 0.16, -0.18),
        box(0.10, 0.56, 0.10, 0xf97316, -0.34, 0.44, -0.18),
        box(0.56, 0.08, 0.10, 0xf97316, -0.12, 0.68, -0.04),
        box(0.64, 0.18, 0.22, 0xf8fafc, 0.24, 0.20, 0.16),
        box(0.28, 0.14, 0.18, 0xdc2626, 0.18, 0.34, 0.16)
      );
      return g;
    }
    if (lm === 'bandara_smg') {
      addBase(0x334155, 0x0284c7);
      g.add(
        box(0.84, 0.28, 0.36, 0xe2e8f0, -0.22, 0.24, -0.12),
        box(0.88, 0.06, 0.40, 0x0284c7, -0.22, 0.40, -0.12),
        cyl(0.09, 0.12, 0.56, 8, 0xf8fafc, 0.46, 0.38, -0.14),
        cyl(0.15, 0.10, 0.14, 8, 0x38bdf8, 0.46, 0.70, -0.14),
        box(0.52, 0.07, 0.10, 0xffffff, 0.04, 0.16, 0.20),
        box(0.16, 0.03, 0.42, 0xe2e8f0, 0.04, 0.16, 0.20)
      );
      return g;
    }

    // --- YOGYAKARTA ---
    if (lm === 'tugu_jogja') {
      const m = buildTuguJogja3D(0.58, api); m.position.y = 0.04; g.add(m); return g;
    }
    if (lm === 'keraton_jogja') {
      const m = buildKeratonJogja3D(0.72, api); m.position.y = 0.04; g.add(m); return g;
    }
    if (lm === 'prambanan') {
      const m = buildPrambanan3D(0.70, api); m.position.y = 0.04; g.add(m); return g;
    }
    if (lm === 'malioboro') {
      addBase(0xd6d3d1, 0x78350f);
      g.add(
        box(1.20, 0.38, 0.38, 0xfef3c7, 0, 0.29, -0.12),
        box(1.24, 0.08, 0.42, 0x15803d, 0, 0.50, -0.12),
        box(0.76, 0.14, 0.06, 0x166534, 0, 0.58, 0.08),
        box(0.68, 0.06, 0.07, 0xfef08a, 0, 0.58, 0.09, { basic: true }),
        cyl(0.025, 0.03, 0.52, 6, 0x1e293b, -0.48, 0.36, 0.20),
        sph(0.07, 0xfef08a, -0.48, 0.64, 0.20, { basic: true }),
        cyl(0.025, 0.03, 0.52, 6, 0x1e293b,  0.48, 0.36, 0.20),
        sph(0.07, 0xfef08a,  0.48, 0.64, 0.20, { basic: true })
      );
      return g;
    }
    if (lm === 'taman_sari') {
      addBase(0x38bdf8, 0xd6d3d1);
      g.add(
        box(1.24, 0.08, 0.16, 0xfef3c7, 0, 0.14, -0.24),
        box(1.24, 0.08, 0.16, 0xfef3c7, 0, 0.14,  0.24),
        box(0.46, 0.38, 0.34, 0xfef3c7, 0, 0.30, -0.14),
        roof4(0.52, 0.40, 0.22, 0xb45309, 0, 0.60, -0.14, M)
      );
      return g;
    }
    if (lm === 'ratu_boko') {
      addBase(0x65a30d, 0x57534e);
      [-0.36, 0.0, 0.36].forEach(gx => {
        g.add(
          box(0.14, 0.48, 0.20, 0x78716c, gx, 0.34, 0),
          roof4(0.24, 0.24, 0.24, 0x57534e, gx, 0.70, 0, M)
        );
      });
      g.add(box(0.86, 0.10, 0.22, 0x57534e, 0, 0.56, 0));
      return g;
    }
    if (lm === 'parangtritis' || lm === 'indrayanti') {
      addBase(0x0ea5e9, 0xfde68a);
      g.add(
        box(1.38, 0.08, 0.34, 0xfde68a, 0, 0.13, -0.14),
        cyl(0.025, 0.025, 0.38, 6, 0xffffff, -0.36, 0.32, -0.10),
        cone(0.24, 0.12, 8, lm === 'parangtritis' ? 0xef4444 : 0x0284c7, -0.36, 0.52, -0.10),
        cone(0.32, 0.48, 6, 0x57534e, 0.44, 0.34, -0.14, { flat: true })
      );
      return g;
    }
    if (lm === 'kaliurang' || lm === 'merapi_lava') {
      addBase(0x15803d, 0x44403c);
      g.add(
        cone(0.56, 0.88, 7, 0x44403c, -0.18, 0.52, -0.08, { flat: true }),
        cone(0.22, 0.24, 7, lm === 'merapi_lava' ? 0xf97316 : 0xf8fafc, -0.18, 0.86, -0.08),
        box(0.34, 0.14, 0.18, 0xef4444, 0.36, 0.19, 0.14),
        box(0.20, 0.12, 0.16, 0x1e293b, 0.36, 0.30, 0.14)
      );
      return g;
    }
    if (lm === 'heha_sky') {
      addBase(0x16a34a, 0x334155);
      g.add(
        box(0.96, 0.06, 0.36, 0x38bdf8, 0, 0.30, 0),
        cyl(0.03, 0.04, 0.24, 6, 0x475569, -0.36, 0.18, 0),
        cyl(0.03, 0.04, 0.24, 6, 0x475569,  0.36, 0.18, 0),
        box(0.42, 0.12, 0.18, 0xfacc15, 0, 0.42, -0.06)
      );
      return g;
    }
    return null;
  }

  function getExtraIcon(lm) {
    const map = {
      lawang_sewu: '🏛️', sam_poo_kong: '🏮', tugu_muda: '🗼', majt_smg: '🕌',
      kota_lama: '⛪', simpang_lima_smg: '🏟️', kpg_pelangi: '🌈', pantai_marina: '🏖️',
      maerokoco: '🛶', gua_kreo: '🐒', dusun_semilir: '🏕️', gedong_songo: '🛕',
      semawis: '🍜', pelabuhan_smg: '🚢', bandara_smg: '✈️',
      tugu_jogja: '🗼', keraton_jogja: '🏯', prambanan: '🛕', malioboro: '🛍️',
      taman_sari: '⛲', ratu_boko: '⛩️', parangtritis: '🌊', indrayanti: '🏖️',
      kaliurang: '⛰️', merapi_lava: '🌋', heha_sky: '🌌'
    };
    return map[lm] || null;
  }

  function getExtraSignStyle(lm) {
    if (['lawang_sewu', 'sam_poo_kong', 'kota_lama', 'gedong_songo', 'keraton_jogja', 'prambanan', 'taman_sari', 'ratu_boko', 'tugu_jogja', 'tugu_muda'].includes(lm)) return 'heritage';
    if (['pantai_marina', 'maerokoco', 'gua_kreo', 'dusun_semilir', 'parangtritis', 'indrayanti', 'kaliurang', 'merapi_lava', 'heha_sky'].includes(lm)) return 'nature';
    return null;
  }

  // -----------------------------------------------------------------------
  // 2. LANDMARK DIORAMA TENGAH + KERETA API KAI BERPUTAR (SEMARANG & JOGJA)
  // -----------------------------------------------------------------------
  function addCenterCityLandmarks(cityId, cGrp, isNight, api) {
    centerTrain = null;
    if (cityId !== 'semarang' && cityId !== 'jogja') return false;

    const { box } = api;
    // Rel & Kereta Api KAI 3D berputar di lintasan lingkar Alun-Alun!
    buildAlunTrainTrackAndKAI(cGrp, isNight, api);

    if (cityId === 'semarang') {
      const ls = buildLawangSewu3D(0.95, api);
      ls.position.set(0, 0.12, -7.35);
      cGrp.add(ls);

      const majt = buildMAJT3D(0.84, api);
      majt.position.set(7.25, 0.12, 0.05);
      majt.rotation.y = -Math.PI / 2;
      cGrp.add(majt);

      const tm = buildTuguMuda3D(0.82, api);
      tm.position.set(-7.25, 0.12, -0.25);
      cGrp.add(tm);

      const spk = buildSamPooKong3D(0.92, api);
      spk.position.set(-0.10, 0.12, 7.36);
      spk.rotation.y = Math.PI;
      cGrp.add(spk);
      return true;
    }

    if (cityId === 'jogja') {
      const prm = buildPrambanan3D(0.94, api);
      prm.position.set(0, 0.12, -7.35);
      cGrp.add(prm);

      const tugu = buildTuguJogja3D(0.84, api);
      tugu.position.set(7.25, 0.12, 0.05);
      cGrp.add(tugu);

      const krt = buildKeratonJogja3D(0.86, api);
      krt.position.set(-7.25, 0.12, -0.20);
      krt.rotation.y = Math.PI / 2;
      cGrp.add(krt);

      const mlb = new THREE.Group();
      mlb.position.set(-0.10, 0.12, 7.36);
      mlb.add(
        box(4.40, 0.56, 1.05, 0xfef3c7, 0, 0.28, 0),
        box(4.52, 0.10, 1.12, 0x15803d, 0, 0.60, 0),
        box(3.80, 0.18, 0.08, 0x166534, 0, 0.40, -0.54, { basic: isNight })
      );
      cGrp.add(mlb);
      return true;
    }
    return false;
  }

  // -----------------------------------------------------------------------
  // 3. PANORAMA GUNUNG KHAS KOTA (UNGARAN UNTUK SEMARANG, MERAPI UNTUK JOGJA)
  // -----------------------------------------------------------------------
  function addCityMountainPanorama(cityId, arenaId, envGroup, floatingClouds, api) {
    if (cityId !== 'semarang' && cityId !== 'jogja') return false;
    const { cone, sph } = api;
    const isNight = arenaId === 'kota';
    const mistCol = arenaId === 'pantai' ? 0xfed7aa : (isNight ? 0x94a3b8 : 0xf8fafc);

    const mGroup = new THREE.Group();
    mGroup.position.set(0, -0.68, -28.0);
    if (cityId === 'jogja') {
      mGroup.add(
        cone(11.4, 14.5, 8, isNight ? 0x1e293b : 0x334155,  0.0, 7.1, 0.0, { flat: true }),
        cone( 3.8,  4.4, 8, isNight ? 0x475569 : 0x64748b,  0.0, 12.2, 0.0, { flat: true }),
        cone( 7.6,  8.6, 7, isNight ? 0x1e293b : 0x15803d, -8.8, 4.2, 2.2, { flat: true }),
        cone( 7.2,  8.2, 7, isNight ? 0x1e293b : 0x166534,  8.8, 4.0, 2.0, { flat: true }),
        sph(1.8, mistCol, 0.4, 14.8, 0.0),
        sph(1.4, mistCol, 1.5, 15.8, -0.4)
      );
    } else {
      mGroup.add(
        cone(10.2, 11.4, 7, isNight ? 0x1e293b : 0x15803d, -2.2, 5.6, 0.0, { flat: true }),
        cone( 8.4,  9.6, 7, isNight ? 0x334155 : 0x166534,  7.4, 4.7, 1.6, { flat: true }),
        cone( 6.8,  7.4, 6, isNight ? 0x1e293b : 0x16a34a, -9.2, 3.6, 3.0, { flat: true })
      );
    }
    envGroup.add(mGroup);

    const mistMat = new THREE.MeshBasicMaterial({ color: mistCol, transparent: true, opacity: isNight ? 0.14 : 0.28 });
    for (let i = 0; i < 5; i++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(2.3, 10, 8), mistMat);
      m.scale.set(2.3, 0.36, 1.05);
      m.position.set((i - 2) * 6.8, 5.2 + (i % 2) * 1.4, -21.5 - (i % 3) * 1.6);
      m.userData = { speed: 0.24 + (i % 3) * 0.08 };
      envGroup.add(m);
      floatingClouds.push(m);
    }
    return true;
  }

  function usesCenterTrain(cityId) {
    return cityId === 'semarang' || cityId === 'jogja';
  }

  function update(dt) {
    if (!centerTrain) return;
    centerTrain.u = (centerTrain.u + centerTrain.speed * dt) % 1;
    for (let i = 0; i < centerTrain.cars.length; i++) {
      const c = centerTrain.cars[i];
      const pt = sampleAlunLoop(centerTrain.u + c.uOff);
      c.mesh.position.set(pt.x, 0.19, pt.z);
      c.mesh.rotation.y = pt.yaw;
    }
  }

  return {
    buildExtraLandmark3D,
    getExtraIcon,
    getExtraSignStyle,
    addCenterCityLandmarks,
    addCityMountainPanorama,
    usesCenterTrain,
    update
  };
})();
