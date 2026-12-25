// =========================================================================
// MONOPOLI-WORLD-CITIES.JS V1.0 — DIORAMA & LANDMARK 3D SEMARANG & JOGJA
// Plug-in modular untuk monopoli-world.js (tanpa mengurangi 1 baris pun
// landmark Kota Kudus!). Otomatis aktif saat kota Semarang / Jogja dipilih.
// =========================================================================
window.MonoWorldCities = (function () {
  // =======================================================================
  // A. MINIATUR 3D IKONIK SEMARANG
  // =======================================================================
  function buildTuguMuda3D(api, scale = 1) {
    const { box, cyl, cone, sph } = api;
    const grp = new THREE.Group();
    grp.add(
      cyl(1.12, 1.18, 0.10, 16, 0xe2e8f0, 0, 0.05, 0),
      cyl(0.98, 0.98, 0.11, 16, 0x0ea5e9, 0, 0.06, 0),
      cyl(0.58, 0.68, 0.24, 8, 0xd6d3d1, 0, 0.20, 0),
      cyl(0.42, 0.50, 0.22, 8, 0xe7e5e4, 0, 0.42, 0),
      cyl(0.14, 0.28, 1.55, 8, 0xfefce8, 0, 1.28, 0),
      cyl(0.18, 0.16, 0.14, 8, 0xfacc15, 0, 2.06, 0),
      cone(0.13, 0.36, 8, 0xf97316, 0, 2.28, 0, { em: 0xea580c })
    );
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
      grp.add(
        cyl(0.12, 0.10, 0.14, 8, 0xdc2626, Math.cos(a) * 0.80, 0.16, Math.sin(a) * 0.80),
        sph(0.12, 0x22c55e, Math.cos(a) * 0.80, 0.28, Math.sin(a) * 0.80, { flat: true })
      );
    }
    grp.scale.setScalar(scale);
    return grp;
  }

  function buildLawangSewu3D(api, scale = 1) {
    const { box, cyl, cone } = api;
    const grp = new THREE.Group();
    grp.add(
      box(2.15, 0.08, 1.15, 0xd6d3d1, 0, 0.04, 0),
      box(1.92, 0.62, 0.64, 0xfef3c7, 0, 0.39, -0.06),
      box(1.96, 0.06, 0.68, 0x9a3412, 0, 0.72, -0.06)
    );
    const mainRoof = cone(0.55, 0.32, 4, 0xb91c1c, 0, 0.90, -0.06);
    mainRoof.rotation.y = Math.PI / 4;
    mainRoof.scale.set(2.45, 1.0, 0.95);
    grp.add(mainRoof);

    for (let i = -3; i <= 3; i++) {
      if (i === 0) continue;
      const px = i * 0.26;
      grp.add(
        box(0.11, 0.20, 0.04, 0x78350f, px, 0.22, 0.27),
        box(0.11, 0.18, 0.04, 0x451a03, px, 0.50, 0.27)
      );
    }
    [-0.24, 0.24].forEach(tx => {
      grp.add(
        box(0.26, 1.12, 0.34, 0xfefce8, tx, 0.64, 0.18),
        box(0.14, 0.24, 0.04, 0x38bdf8, tx, 0.86, 0.36, { basic: true }),
        cone(0.20, 0.42, 6, 0x334155, tx, 1.40, 0.18),
        cyl(0.018, 0.025, 0.24, 6, 0xfacc15, tx, 1.66, 0.18)
      );
    });
    grp.scale.setScalar(scale);
    return grp;
  }

  function buildSamPooKong3D(api, scale = 1) {
    const { box, cyl, cone } = api;
    const grp = new THREE.Group();
    grp.add(
      box(1.96, 0.10, 1.12, 0xd6d3d1, 0, 0.05, 0),
      box(1.52, 0.48, 0.72, 0xb91c1c, 0, 0.34, -0.06),
      cyl(0.04, 0.045, 0.48, 8, 0xdc2626, -0.58, 0.34, 0.32),
      cyl(0.04, 0.045, 0.48, 8, 0xdc2626, -0.22, 0.34, 0.32),
      cyl(0.04, 0.045, 0.48, 8, 0xdc2626,  0.22, 0.34, 0.32),
      cyl(0.04, 0.045, 0.48, 8, 0xdc2626,  0.58, 0.34, 0.32),
      box(0.26, 0.30, 0.05, 0x450a0a, 0, 0.25, 0.31),
      box(0.46, 0.12, 0.06, 0xfacc15, 0, 0.50, 0.32, { em: 0xb45309 })
    );
    [
      [1.22, 0.24, 0.68, 0x15803d, 1.48, 0.85],
      [0.86, 0.22, 0.94, 0x166534, 1.42, 0.82],
      [0.52, 0.20, 1.18, 0x14532d, 1.35, 0.78]
    ].forEach(([r, h, y, col, sx, sz]) => {
      const rf = cone(r, h, 4, col, 0, y, -0.02);
      rf.rotation.y = Math.PI / 4;
      rf.scale.set(sx, 1, sz);
      grp.add(rf);
    });
    grp.add(box(0.42, 0.06, 0.06, 0xfacc15, 0, 1.30, -0.02, { basic: true }));
    grp.scale.setScalar(scale);
    return grp;
  }

  function buildGerejaBlenduk3D(api, scale = 1) {
    const { box, cyl, sph } = api;
    const grp = new THREE.Group();
    grp.add(
      box(1.56, 0.08, 1.10, 0xe7e5e4, 0, 0.04, 0),
      cyl(0.56, 0.58, 0.56, 8, 0xf8fafc, 0, 0.36, -0.04),
      box(0.76, 0.44, 0.28, 0xf1f5f9, 0, 0.30, 0.34),
      sph(0.48, 0xb45309, 0, 0.64, -0.04),
      cyl(0.11, 0.13, 0.22, 8, 0xf8fafc, 0, 1.14, -0.04),
      sph(0.11, 0x9a3412, 0, 1.26, -0.04),
      box(0.20, 0.88, 0.20, 0xf8fafc, -0.44, 0.52, 0.28),
      sph(0.12, 0x78350f, -0.44, 1.00, 0.28),
      box(0.20, 0.88, 0.20, 0xf8fafc,  0.44, 0.52, 0.28),
      sph(0.12, 0x78350f,  0.44, 1.00, 0.28)
    );
    grp.scale.setScalar(scale);
    return grp;
  }

  function buildMAJT3D(api, scale = 1) {
    const { box, cyl, cone, sph } = api;
    const grp = new THREE.Group();
    grp.add(
      box(2.05, 0.08, 1.20, 0xe7e5e4, 0, 0.04, 0),
      box(1.16, 0.46, 0.66, 0xf8fafc, 0, 0.31, -0.18),
      sph(0.36, 0x15803d, 0, 0.58, -0.18),
      cone(0.06, 0.24, 8, 0xfacc15, 0, 1.02, -0.18),
      cyl(0.10, 0.14, 1.56, 8, 0xfefce8, 0.78, 0.86, -0.14),
      cyl(0.18, 0.12, 0.14, 8, 0x0284c7, 0.78, 1.48, -0.14),
      cone(0.12, 0.26, 8, 0x15803d, 0.78, 1.74, -0.14)
    );
    [-0.54, -0.18, 0.18, 0.54].forEach(px => {
      grp.add(
        cyl(0.02, 0.025, 0.44, 6, 0x94a3b8, px, 0.30, 0.34),
        cone(0.17, 0.08, 6, 0xfef3c7, px, 0.54, 0.34)
      );
    });
    grp.scale.setScalar(scale);
    return grp;
  }

  // =======================================================================
  // B. MINIATUR 3D IKONIK YOGYAKARTA
  // =======================================================================
  function buildTuguJogja3D(api, scale = 1) {
    const { box, cyl, cone } = api;
    const grp = new THREE.Group();
    grp.add(
      cyl(0.95, 1.00, 0.10, 16, 0x475569, 0, 0.05, 0),
      cyl(0.84, 0.86, 0.12, 16, 0x16a34a, 0, 0.07, 0),
      box(0.68, 0.22, 0.68, 0xf8fafc, 0, 0.22, 0),
      box(0.52, 0.22, 0.52, 0xe2e8f0, 0, 0.44, 0),
      box(0.36, 0.96, 0.36, 0xffffff, 0, 1.02, 0),
      box(0.38, 0.08, 0.38, 0xfacc15, 0, 0.66, 0, { em: 0xb45309 }),
      box(0.38, 0.08, 0.38, 0xfacc15, 0, 1.38, 0, { em: 0xb45309 }),
      box(0.42, 0.14, 0.42, 0xf8fafc, 0, 1.56, 0),
      cyl(0.06, 0.14, 0.38, 8, 0xfacc15, 0, 1.80, 0, { em: 0xb45309 }),
      cone(0.06, 0.26, 8, 0xfde047, 0, 2.10, 0, { basic: true })
    );
    grp.scale.setScalar(scale);
    return grp;
  }

  function buildPrambanan3D(api, scale = 1) {
    const { box, cone } = api;
    const grp = new THREE.Group();
    const stoneDark = 0x44403c, stoneMid = 0x57534e, stoneLight = 0x78716c;
    grp.add(box(2.05, 0.12, 1.10, 0xa8a29e, 0, 0.06, 0));

    const addCandiTower = (x, hScale, zOff) => {
      const t = new THREE.Group();
      t.position.set(x, 0.12, zOff);
      t.add(
        box(0.54, 0.24, 0.54, stoneDark,  0, 0.12, 0),
        box(0.44, 0.40, 0.44, stoneMid,   0, 0.44, 0),
        box(0.34, 0.38, 0.34, stoneLight, 0, 0.82, 0),
        cone(0.28, 0.52, 4, stoneMid,     0, 1.24, 0),
        cone(0.14, 0.44, 4, stoneDark,    0, 1.66, 0)
      );
      [[-0.20, -0.20], [0.20, -0.20], [-0.20, 0.20], [0.20, 0.20]].forEach(([rx, rz]) => {
        t.add(cone(0.05, 0.16, 4, stoneLight, rx, 0.72, rz));
      });
      t.scale.set(hScale, hScale, hScale);
      grp.add(t);
    };

    addCandiTower(-0.62, 0.76, -0.04);
    addCandiTower( 0.00, 1.06, -0.08);
    addCandiTower( 0.62, 0.76, -0.04);
    grp.scale.setScalar(scale);
    return grp;
  }

  function buildKeratonJogja3D(api, scale = 1) {
    const { box, cyl, cone } = api;
    const grp = new THREE.Group();
    grp.add(
      box(2.00, 0.08, 1.16, 0xfef3c7, 0, 0.04, 0),
      box(1.42, 0.14, 0.84, 0xe7e5e4, 0, 0.15, -0.04),
      box(1.12, 0.34, 0.42, 0xf8fafc, 0, 0.38, -0.18),
      box(1.16, 0.08, 0.46, 0x15803d, 0, 0.56, -0.18)
    );
    [[-0.56, 0.26], [-0.18, 0.26], [0.18, 0.26], [0.56, 0.26]].forEach(([px, pz]) => {
      grp.add(
        cyl(0.032, 0.038, 0.42, 6, 0x166534, px, 0.42, pz),
        cyl(0.042, 0.042, 0.06, 6, 0xfacc15, px, 0.58, pz)
      );
    });
    const r1 = cone(0.96, 0.28, 4, 0x7c2d12, 0, 0.74, -0.02); r1.rotation.y = Math.PI / 4; r1.scale.set(1.25, 1, 0.92);
    const r2 = cone(0.46, 0.38, 4, 0x451a03, 0, 1.04, -0.02); r2.rotation.y = Math.PI / 4;
    grp.add(r1, r2, box(0.24, 0.08, 0.06, 0xfacc15, 0, 1.26, -0.02, { basic: true }));
    grp.scale.setScalar(scale);
    return grp;
  }

  function buildMalioboro3D(api, scale = 1) {
    const { box, cyl, sph } = api;
    const grp = new THREE.Group();
    grp.add(
      box(1.88, 0.08, 1.02, 0xd6d3d1, 0, 0.04, 0),
      box(0.56, 0.52, 0.44, 0xfef3c7, -0.52, 0.34, -0.18),
      box(0.56, 0.58, 0.44, 0xfde68a,  0.04, 0.37, -0.18),
      box(0.56, 0.48, 0.44, 0xf8fafc,  0.60, 0.32, -0.18),
      box(0.58, 0.06, 0.18, 0x15803d, -0.52, 0.34, 0.10),
      box(0.58, 0.06, 0.18, 0xdc2626,  0.04, 0.34, 0.10),
      box(0.58, 0.06, 0.18, 0xea580c,  0.60, 0.34, 0.10),
      cyl(0.025, 0.03, 0.58, 6, 0x14532d, -0.74, 0.37, 0.32),
      box(0.42, 0.14, 0.04, 0x15803d, -0.56, 0.60, 0.32)
    );
    [-0.22, 0.48].forEach(lx => {
      grp.add(
        cyl(0.02, 0.03, 0.64, 6, 0x14532d, lx, 0.40, 0.34),
        sph(0.065, 0xfef08a, lx, 0.74, 0.34, { basic: true })
      );
    });
    grp.add(box(0.44, 0.10, 0.14, 0x78350f, 0.14, 0.14, 0.32));
    grp.scale.setScalar(scale);
    return grp;
  }

  // =======================================================================
  // C. BUILDER LANDMARK PETAK KHUSUS SEMARANG & JOGJA
  // =======================================================================
  function buildExtraLandmark3D(tile, api) {
    const { box, cyl, cone, sph } = api;
    const lm = tile.lm;
    const g = new THREE.Group();
    const addBase = (hex = 0xe7e5e4, rimHex = 0x94a3b8) => {
      g.add(box(1.50, 0.06, 0.78, rimHex, 0, 0.03, 0), box(1.42, 0.05, 0.70, hex, 0, 0.075, 0));
    };

    // --- SEMARANG ---
    if (lm === 'tugu_muda_gate') {
      const tm = buildTuguMuda3D(api, 0.85);
      tm.position.set(0, 0.02, -0.72);
      g.add(tm);
      return g;
    }
    if (lm === 'lawang_sewu') {
      const lw = buildLawangSewu3D(api, 0.68);
      lw.position.set(0, 0.06, 0);
      g.add(lw);
      return g;
    }
    if (lm === 'sampookong') {
      const sp = buildSamPooKong3D(api, 0.72);
      sp.position.set(0, 0.06, 0);
      g.add(sp);
      return g;
    }
    if (lm === 'gereja_blenduk') {
      const gb = buildGerejaBlenduk3D(api, 0.74);
      gb.position.set(0, 0.06, 0);
      g.add(gb);
      return g;
    }
    if (lm === 'majt_smg') {
      const mj = buildMAJT3D(api, 0.70);
      mj.position.set(0, 0.06, 0);
      g.add(mj);
      return g;
    }
    if (lm === 'kpg_pelangi') {
      addBase(0x86efac, 0x16a34a);
      const cols = [0xef4444, 0xfacc15, 0x38bdf8, 0xec4899, 0xa855f7];
      cols.forEach((col, i) => {
        const hx = -0.50 + i * 0.25, hy = 0.20 + (i % 2) * 0.14;
        const rf = cone(0.16, 0.14, 4, cols[(i + 2) % 5], hx, hy + 0.17, (i % 2) * 0.12 - 0.06);
        rf.rotation.y = Math.PI / 4;
        g.add(box(0.22, hy, 0.22, col, hx, 0.10 + hy * 0.5, (i % 2) * 0.12 - 0.06), rf);
      });
      return g;
    }
    if (lm === 'pantai_marina' || lm === 'parangtritis' || lm === 'indrayanti') {
      addBase(0xfde68a, 0xd97706);
      g.add(
        box(1.40, 0.05, 0.36, 0x0ea5e9, 0, 0.11, 0.16),
        box(1.40, 0.03, 0.06, 0xffffff, 0, 0.12, 0.02, { basic: true }),
        cyl(0.03, 0.045, 0.48, 6, 0x78350f, -0.44, 0.34, -0.14),
        cone(0.26, 0.14, 6, 0x16a34a, -0.44, 0.60, -0.14, { flat: true }),
        cyl(0.02, 0.02, 0.32, 6, 0xf8fafc, 0.36, 0.26, -0.12),
        cone(0.22, 0.12, 8, lm === 'parangtritis' ? 0xef4444 : 0xf97316, 0.36, 0.44, -0.12)
      );
      return g;
    }
    if (lm === 'maerokoco') {
      addBase(0x0284c7, 0x15803d);
      g.add(
        box(1.10, 0.06, 0.14, 0xb45309, 0, 0.14, 0.10),
        box(0.46, 0.24, 0.34, 0xfef3c7, -0.26, 0.24, -0.10),
        cone(0.34, 0.22, 4, 0x92400e, -0.26, 0.46, -0.10),
        sph(0.18, 0x15803d, 0.42, 0.24, -0.10, { flat: true }),
        sph(0.15, 0x16a34a, 0.24, 0.20, -0.14, { flat: true })
      );
      return g;
    }
    if (lm === 'masjid_kauman') {
      addBase(0xe7e5e4, 0x15803d);
      const t1 = cone(0.46, 0.18, 4, 0x15803d, 0, 0.56, -0.02); t1.rotation.y = Math.PI / 4;
      const t2 = cone(0.28, 0.16, 4, 0x166534, 0, 0.72, -0.02); t2.rotation.y = Math.PI / 4;
      g.add(box(0.68, 0.36, 0.46, 0xf8fafc, 0, 0.28, -0.02), t1, t2, cyl(0.05, 0.06, 0.76, 8, 0xf8fafc, 0.50, 0.48, 0.04));
      return g;
    }
    if (lm === 'stasiun_tawang' || lm === 'stasiun_tugu') {
      addBase(0x78716c, 0x475569);
      g.add(
        box(1.24, 0.38, 0.36, 0xf8fafc, 0, 0.29, -0.12),
        box(0.44, 0.52, 0.40, 0xe2e8f0, 0, 0.36, -0.12),
        box(1.28, 0.06, 0.40, lm === 'stasiun_tugu' ? 0x15803d : 0xb91c1c, 0, 0.52, -0.12),
        box(0.64, 0.18, 0.16, 0xf97316, 0, 0.20, 0.20),
        box(0.66, 0.06, 0.17, 0x1d4ed8, 0, 0.14, 0.20)
      );
      return g;
    }
    if (lm === 'semawis') {
      addBase(0x94a3b8, 0x991b1b);
      g.add(
        box(0.08, 0.58, 0.08, 0xdc2626, -0.52, 0.39, 0.12),
        box(0.08, 0.58, 0.08, 0xdc2626,  0.52, 0.39, 0.12),
        box(1.22, 0.10, 0.16, 0x991b1b,  0.00, 0.70, 0.12),
        box(0.76, 0.08, 0.14, 0xfacc15,  0.00, 0.80, 0.12)
      );
      [-0.30, 0, 0.30].forEach(lx => g.add(sph(0.075, 0xef4444, lx, 0.58, 0.12, { basic: true })));
      return g;
    }
    if (lm === 'gua_kreo') {
      addBase(0x0284c7, 0x0369a1);
      g.add(
        cone(0.44, 0.66, 6, 0x15803d, -0.36, 0.42, -0.08, { flat: true }),
        box(0.78, 0.06, 0.16, 0xdc2626, 0.14, 0.22, 0.06),
        box(0.78, 0.08, 0.03, 0xef4444, 0.14, 0.30, 0.13)
      );
      return g;
    }
    if (lm === 'brown_canyon') {
      addBase(0xd97706, 0x92400e);
      g.add(
        box(0.42, 0.68, 0.36, 0xb45309, -0.38, 0.44, -0.06, { flat: true }),
        box(0.36, 0.84, 0.32, 0xc2410c,  0.06, 0.52, -0.10, { flat: true }),
        box(0.38, 0.54, 0.34, 0x9a3412,  0.46, 0.37, -0.04, { flat: true })
      );
      return g;
    }
    if (lm === 'bandara_smg') {
      addBase(0x334155, 0x0284c7);
      g.add(
        cyl(0.07, 0.09, 0.58, 8, 0xf8fafc, -0.46, 0.39, -0.14),
        cyl(0.14, 0.10, 0.12, 8, 0x38bdf8, -0.46, 0.72, -0.14, { basic: true }),
        box(0.74, 0.12, 0.14, 0xf8fafc, 0.16, 0.26, 0.06),
        box(0.18, 0.04, 0.62, 0x0284c7, 0.14, 0.25, 0.06),
        box(0.12, 0.16, 0.04, 0xef4444, -0.14, 0.36, 0.06)
      );
      return g;
    }
    if (lm === 'dusun_semilir') {
      addBase(0x4ade80, 0x78350f);
      [-0.36, 0.0, 0.36].forEach((sx, i) => {
        g.add(cone(0.22 + (i === 1 ? 0.05 : 0), 0.52 + (i === 1 ? 0.18 : 0), 8, 0x92400e, sx, 0.36 + (i === 1 ? 0.08 : 0), -0.08));
      });
      g.add(box(0.74, 0.08, 0.18, 0xec4899, 0, 0.20, 0.18));
      return g;
    }
    if (lm === 'gedong_songo') {
      addBase(0x16a34a, 0x57534e);
      [-0.38, 0.0, 0.38].forEach((cx, i) => {
        const sc = i === 1 ? 1.15 : 0.85;
        g.add(box(0.28 * sc, 0.32 * sc, 0.28 * sc, 0x57534e, cx, 0.24 * sc, -0.04), cone(0.22 * sc, 0.28 * sc, 4, 0x44403c, cx, 0.52 * sc, -0.04));
      });
      return g;
    }
    if (lm === 'pelabuhan_smg') {
      addBase(0x0284c7, 0x475569);
      g.add(
        box(0.56, 0.14, 0.64, 0x94a3b8, -0.40, 0.16, 0),
        box(0.24, 0.18, 0.20, 0xef4444, -0.40, 0.32, -0.10),
        box(0.68, 0.16, 0.24, 0xf8fafc,  0.26, 0.20,  0.04),
        box(0.46, 0.14, 0.18, 0x0284c7,  0.26, 0.34,  0.04),
        cyl(0.04, 0.05, 0.18, 6, 0xfacc15, 0.18, 0.48, 0.04)
      );
      return g;
    }

    // --- YOGYAKARTA ---
    if (lm === 'tugu_jogja_gate') {
      const tj = buildTuguJogja3D(api, 0.85);
      tj.position.set(0, 0.02, -0.72);
      g.add(tj);
      return g;
    }
    if (lm === 'prambanan') {
      const pr = buildPrambanan3D(api, 0.72);
      pr.position.set(0, 0.06, 0);
      g.add(pr);
      return g;
    }
    if (lm === 'keraton_jogja') {
      const kr = buildKeratonJogja3D(api, 0.72);
      kr.position.set(0, 0.06, 0);
      g.add(kr);
      return g;
    }
    if (lm === 'malioboro') {
      const ml = buildMalioboro3D(api, 0.76);
      ml.position.set(0, 0.06, 0);
      g.add(ml);
      return g;
    }
    if (lm === 'vredeburg') {
      addBase(0x4ade80, 0x94a3b8);
      g.add(
        box(1.16, 0.34, 0.54, 0xf8fafc, 0, 0.27, -0.02),
        box(0.30, 0.42, 0.58, 0xe2e8f0, -0.46, 0.31, -0.02),
        box(0.30, 0.42, 0.58, 0xe2e8f0,  0.46, 0.31, -0.02),
        box(1.20, 0.06, 0.58, 0xb91c1c, 0, 0.46, -0.02)
      );
      return g;
    }
    if (lm === 'titik_nol') {
      addBase(0x94a3b8, 0x475569);
      g.add(
        box(0.88, 0.42, 0.42, 0xfefce8, 0, 0.31, -0.10),
        box(0.92, 0.08, 0.46, 0xb91c1c, 0, 0.54, -0.10),
        cyl(0.22, 0.26, 0.10, 12, 0xfacc15, 0, 0.15, 0.22)
      );
      return g;
    }
    if (lm === 'kaliurang' || lm === 'merapi_lava') {
      addBase(0x16a34a, 0x57534e);
      g.add(
        cone(0.54, 0.94, 7, 0x44403c, -0.14, 0.56, -0.08, { flat: true }),
        cone(0.20, 0.26, 7, lm === 'merapi_lava' ? 0xf97316 : 0xe2e8f0, -0.14, 0.96, -0.08, { basic: true }),
        box(0.36, 0.16, 0.20, 0xef4444, 0.40, 0.20, 0.16),
        box(0.22, 0.12, 0.18, 0xfacc15, 0.40, 0.32, 0.16)
      );
      return g;
    }
    if (lm === 'taman_sari') {
      addBase(0xfef3c7, 0xb45309);
      g.add(
        box(1.24, 0.12, 0.56, 0x38bdf8, 0, 0.14, 0.04),
        box(0.68, 0.38, 0.30, 0xfde68a, 0, 0.32, -0.18),
        box(0.32, 0.52, 0.34, 0xfef3c7, 0, 0.40, -0.18),
        cone(0.26, 0.18, 4, 0xb45309, 0, 0.74, -0.18)
      );
      return g;
    }
    if (lm === 'ratu_boko') {
      addBase(0x65a30d, 0x57534e);
      [-0.44, -0.15, 0.15, 0.44].forEach(px => g.add(box(0.14, 0.48, 0.20, 0x57534e, px, 0.34, 0)));
      g.add(
        box(1.12, 0.14, 0.24, 0x44403c, 0, 0.62, 0),
        cone(0.22, 0.24, 4, 0x57534e, 0, 0.80, 0),
        sph(0.14, 0xf97316, 0, 0.34, -0.24, { basic: true })
      );
      return g;
    }
    if (lm === 'andong_jogja') {
      addBase(0x64748b, 0x78350f);
      g.add(
        box(0.46, 0.22, 0.28, 0x92400e, -0.18, 0.26, 0),
        box(0.48, 0.06, 0.30, 0x15803d, -0.18, 0.46, 0),
        cyl(0.12, 0.12, 0.04, 10, 0x451a03, -0.18, 0.18,  0.16),
        cyl(0.12, 0.12, 0.04, 10, 0x451a03, -0.18, 0.18, -0.16),
        box(0.32, 0.16, 0.14, 0x78350f,  0.34, 0.26, 0),
        box(0.10, 0.18, 0.10, 0x78350f,  0.48, 0.36, 0)
      );
      return g;
    }

    return null;
  }

  // =======================================================================
  // D. 4 LANDMARK UTAMA DI SEKELILING DIORAMA TENGAH PER KOTA
  // =======================================================================
  function addCenterCityLandmarks(cityId, cGrp, isNight, api) {
    const { box, cyl, sph } = api;

    if (cityId === 'semarang') {
      const lw = buildLawangSewu3D(api, 1.05);
      lw.position.set(0, 0.12, -7.35);
      cGrp.add(lw);

      const mj = buildMAJT3D(api, 0.92);
      mj.position.set(7.25, 0.12, 0.0);
      mj.rotation.y = -Math.PI / 2;
      cGrp.add(mj);

      const tm = buildTuguMuda3D(api, 1.12);
      tm.position.set(-7.25, 0.12, -0.15);
      cGrp.add(tm);

      const sp = buildSamPooKong3D(api, 0.86);
      sp.position.set(-1.35, 0.12, 7.36);
      sp.rotation.y = Math.PI;
      const gb = buildGerejaBlenduk3D(api, 0.84);
      gb.position.set(1.55, 0.12, 7.36);
      gb.rotation.y = Math.PI;
      cGrp.add(sp, gb);
      return true;
    }

    if (cityId === 'jogja') {
      const pr = buildPrambanan3D(api, 1.06);
      pr.position.set(0, 0.12, -7.35);
      cGrp.add(pr);

      const tj = buildTuguJogja3D(api, 1.12);
      tj.position.set(7.25, 0.12, 0.0);
      cGrp.add(tj);

      const kr = buildKeratonJogja3D(api, 0.96);
      kr.position.set(-7.25, 0.12, -0.15);
      kr.rotation.y = Math.PI / 2;
      cGrp.add(kr);

      const ml = buildMalioboro3D(api, 1.15);
      ml.position.set(0, 0.12, 7.36);
      ml.rotation.y = Math.PI;
      cGrp.add(ml);

      // 2 Pohon Beringin Kembar Alun-Alun Kidul berpagar putih
      [-3.15, 3.15].forEach(bz => {
        const ber = new THREE.Group();
        ber.position.set(0, 0.30, bz);
        ber.add(
          box(1.10, 0.16, 1.10, 0xf8fafc, 0, 0.08, 0),
          cyl(0.16, 0.24, 0.65, 8, 0x57534e, 0, 0.42, 0),
          sph(0.62, 0x14532d, 0, 1.04, 0, { flat: true }),
          sph(0.46, 0x15803d, -0.34, 0.92, 0.18, { flat: true }),
          sph(0.46, 0x166534,  0.34, 0.92, -0.16, { flat: true })
        );
        cGrp.add(ber);
      });
      return true;
    }

    return false; // Kudus tetap pakai diorama asli monopoli-world.js!
  }

  // =======================================================================
  // E. PANORAMA GUNUNG & AWAN BELAKANG PER KOTA
  // =======================================================================
  function addCityMountainPanorama(cityId, arenaId, envGroup, floatingClouds, api) {
    const { cone } = api;
    const isNight = arenaId === 'kota';
    const mistCol = arenaId === 'pantai' ? 0xfed7aa : (isNight ? 0x94a3b8 : 0xf8fafc);

    if (cityId === 'jogja') {
      const mGroup = new THREE.Group();
      mGroup.position.set(0, -0.68, -28.5);
      mGroup.add(
        cone(11.5, 14.5, 8, isNight ? 0x1e293b : 0x3f3f46,  0.0, 7.1,  0.0, { flat: true }),
        cone( 3.2,  3.4, 8, isNight ? 0xf97316 : 0x78716c,  0.0, 13.0, 0.0, { flat: true }),
        cone( 7.4,  8.8, 7, isNight ? 0x334155 : 0x15803d, -9.2, 4.3,  2.2, { flat: true }),
        cone( 7.6,  9.2, 7, isNight ? 0x334155 : 0x166534,  9.4, 4.5,  2.0, { flat: true })
      );
      envGroup.add(mGroup);

      const smokeMat = new THREE.MeshBasicMaterial({ color: mistCol, transparent: true, opacity: 0.34 });
      for (let i = 0; i < 4; i++) {
        const sm = new THREE.Mesh(new THREE.SphereGeometry(2.0 + i * 0.4, 10, 8), smokeMat);
        sm.scale.set(1.8, 0.55, 1.0);
        sm.position.set(-1.5 + i * 3.8, 13.6 + i * 0.6, -28.0);
        sm.userData = { speed: 0.28 + i * 0.06 };
        envGroup.add(sm);
        floatingClouds.push(sm);
      }
      return true;
    }

    if (cityId === 'semarang') {
      const mGroup = new THREE.Group();
      mGroup.position.set(0, -0.68, -28.0);
      mGroup.add(
        cone(11.0, 11.4, 7, isNight ? 0x1e293b : 0x166534, -2.0, 5.6, 0.0, { flat: true }),
        cone( 8.5,  9.6, 7, isNight ? 0x334155 : 0x15803d,  7.6, 4.7, 1.4, { flat: true }),
        cone( 6.4,  6.8, 6, isNight ? 0x1e293b : 0x16a34a, -9.6, 3.3, 3.0, { flat: true })
      );
      envGroup.add(mGroup);

      const mistMat = new THREE.MeshBasicMaterial({ color: mistCol, transparent: true, opacity: isNight ? 0.14 : 0.26 });
      for (let i = 0; i < 5; i++) {
        const m = new THREE.Mesh(new THREE.SphereGeometry(2.3, 10, 8), mistMat);
        m.scale.set(2.3, 0.36, 1.05);
        m.position.set((i - 2) * 6.8, 5.4 + (i % 2) * 1.3, -21.5 - (i % 3) * 1.5);
        m.userData = { speed: 0.24 + (i % 3) * 0.08 };
        envGroup.add(m);
        floatingClouds.push(m);
      }
      return true;
    }

    return false;
  }

  const EXTRA_ICONS = {
    tugu_muda_gate: '🏛️', kpg_pelangi: '🌈', pantai_marina: '🌊', maerokoco: '🌿',
    masjid_kauman: '🕌', stasiun_tawang: '🚆', semawis: '🏮', gua_kreo: '🐒',
    brown_canyon: '🏜️', bandara_smg: '✈️', dusun_semilir: '🌈', gedong_songo: '🛕',
    sampookong: '🏯', gereja_blenduk: '⛪', pelabuhan_smg: '🚢', majt_smg: '🕌', lawang_sewu: '🏛️',
    tugu_jogja_gate: '🗼', vredeburg: '🏰', titik_nol: '📍', stasiun_tugu: '🚆',
    parangtritis: '🌊', indrayanti: '🏖️', kaliurang: '⛰️', merapi_lava: '🌋',
    taman_sari: '⛲', ratu_boko: '⛩️', malioboro: '🏮', andong_jogja: '🐎',
    keraton_jogja: '👑', prambanan: '🛕'
  };

  function getExtraSignStyle(lm) {
    if (['lawang_sewu', 'sampookong', 'gereja_blenduk', 'majt_smg', 'masjid_kauman', 'semawis', 'gedong_songo',
         'keraton_jogja', 'prambanan', 'vredeburg', 'taman_sari', 'ratu_boko', 'malioboro'].includes(lm)) return 'heritage';
    if (['pantai_marina', 'maerokoco', 'gua_kreo', 'brown_canyon', 'dusun_semilir',
         'parangtritis', 'indrayanti', 'kaliurang', 'merapi_lava'].includes(lm)) return 'nature';
    return null;
  }

  return {
    buildExtraLandmark3D,
    addCenterCityLandmarks,
    addCityMountainPanorama,
    getExtraIcon: (lm) => EXTRA_ICONS[lm] || null,
    getExtraSignStyle
  };
})();
