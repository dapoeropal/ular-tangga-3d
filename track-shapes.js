// =========================================================================
// TRACK-SHAPES.JS V2.0 — PILIH PANJANG ARENA (100 / 125 / 150 / 175 / 200)
// + 15 BENTUK LINTASAN 3D UNIK BERBEDA-BEDA UNTUK SETIAP ARENA + SYNC MABAR
// =========================================================================
(function applyVariedLengthAnd15Shapes() {
  if (window.__UT3D_TRACK_SHAPES_V2_LOADED) return;
  window.__UT3D_TRACK_SHAPES_V2_LOADED = true;
  window.__UT3D_TRACK_SHAPES_LOADED = true;

  const VALID_LENGTHS = [100, 125, 150, 175, 200];
  let boardLength = (() => {
    try {
      const saved = Number(localStorage.getItem('ut3d_board_length') || 100);
      return VALID_LENGTHS.includes(saved) ? saved : 100;
    } catch (e) { return 100; }
  })();

  function getMaxTile() { return boardLength; }
  function getSingleDieStart() { return boardLength - 9; }
  function getLengthScale() { return 1 + (boardLength - 100) * 0.0046; }

  window.getMaxTile = getMaxTile;
  window.getSingleDieStart = getSingleDieStart;

  // -----------------------------------------------------------------------
  // 1. PEMETAAN 15 ARENA -> 15 BENTUK LINTASAN 3D BERBEDA-BEDA
  // -----------------------------------------------------------------------
  const ARENA_TRACK_MAP = {
    hotwheels_track: { shape: 'figure8_flyover', label: '♾️ Angka 8 Flyover',       pillar: 0xea580c, accent: 0xfacc15, pad: 0x9a3412, road: 0x334155 },
    kota:            { shape: 'city_overpass',   label: '🌉 Jalan Layang Kota',     pillar: 0x334155, accent: 0x38bdf8, pad: 0x1e293b, road: 0x1e293b },
    balap:           { shape: 'double_deck',     label: '🏟️ Sirkuit 2 Lantai',      pillar: 0x475569, accent: 0xef4444, pad: 0x1e293b, road: 0x1f2937 },
    naga:            { shape: 'spiral_peak',     label: '🌀 Spiral Puncak Naga',    pillar: 0x292524, accent: 0xf97316, pad: 0x1c1917, road: 0x44403c },
    salju:           { shape: 'snowflake_hex',   label: '❄️ Kristal 6 Sudut',       pillar: 0x64748b, accent: 0xbae6fd, pad: 0xe0f2fe, road: 0x94a3b8 },
    konoha:          { shape: 'shuriken_vortex', label: '🍥 Pusaran Shuriken',      pillar: 0x78350f, accent: 0x4ade80, pad: 0x15803d, road: 0x57534e },
    bajak_laut:      { shape: 'four_islands',    label: '🏝️ Jembatan 4 Pulau',      pillar: 0x78350f, accent: 0xfacc15, pad: 0xd97706, road: 0x92400e },
    pantai:          { shape: 'twin_bays',       label: '🌊 Teluk Ombak Kembar',    pillar: 0x92400e, accent: 0x38bdf8, pad: 0xfbbf24, road: 0xb45309 },
    bikinibottom:    { shape: 'starfish_track',  label: '⭐ Bintang Laut 5 Ujung',  pillar: 0x0e7490, accent: 0xf472b6, pad: 0xf59e0b, road: 0x0369a1 },
    laut:            { shape: 'nautilus_shell',  label: '🐚 Cangkang Nautilus',     pillar: 0x0369a1, accent: 0x22d3ee, pad: 0x0c4a6e, road: 0x155e75 },
    nusantara:       { shape: 'terraced_steps',  label: '⛰️ Terasering Nusantara',  pillar: 0x78350f, accent: 0xfacc15, pad: 0x15803d, road: 0x78350f },
    purba:           { shape: 'volcano_crater',  label: '🌋 Kawah Gunung Purba',    pillar: 0x44403c, accent: 0xf97316, pad: 0x365314, road: 0x44403c },
    permen:          { shape: 'candy_heart',     label: '🩷 Hati & Lolipop Manis',  pillar: 0xec4899, accent: 0xfde047, pad: 0xf9a8d4, road: 0xdb2777 },
    taman:           { shape: 'petal_orbit',     label: '🍀 Kelopak 5 Bunga',       pillar: 0x16a34a, accent: 0xf472b6, pad: 0x4ade80, road: 0x15803d },
    angkasa:         { shape: 'saturn_orbit',    label: '🪐 Orbit Cincin Saturnus', pillar: 0x312e81, accent: 0x22d3ee, pad: 0x1e1b4b, road: 0x1e1b4b }
  };

  function getTrackSpec(themeId) {
    const tid = themeId || (typeof currentThemeId !== 'undefined' ? currentThemeId : 'kota');
    return ARENA_TRACK_MAP[tid] || ARENA_TRACK_MAP.nusantara;
  }

  // -----------------------------------------------------------------------
  // 2. GENERATOR 15 KURVA LINTASAN 3D (TERUJI ANTI-TUMPUK & SKALA OTOMATIS)
  // -----------------------------------------------------------------------
  function buildRawControlPoints(shape) {
    const pts = [];

    if (shape === 'figure8_flyover') {
      return [
        [-12.2, 0.45,  11.2], [ -4.5, 0.45,  12.0], [  4.2, 0.48,  11.8], [ 11.5, 0.60,   9.8],
        [ 13.4, 0.72,   4.0], [ 12.2, 0.75,  -2.2], [  6.4, 0.58,  -2.6], [  0.4, 0.46,  -0.2],
        [ -5.6, 0.54,   2.8], [-11.6, 0.78,   5.2], [-13.4, 1.10,   0.4], [-12.6, 1.50,  -6.2],
        [ -8.2, 1.90, -11.0], [ -1.0, 2.20, -12.0], [  6.6, 2.55, -11.4], [ 12.4, 3.15,  -8.4],
        [  8.4, 3.75,  -6.0], [  0.4, 4.05,  -0.2], [ -5.8, 3.75,   6.0], [ -0.8, 3.55,   8.0],
        [  6.0, 3.65,   7.2], [  9.2, 3.95,   2.8], [  4.6, 4.45,   2.4]
      ].map(p => new THREE.Vector3(p[0], p[1], p[2]));
    }

    if (shape === 'city_overpass') {
      return [
        [-12.5, 0.42,  11.5], [ -4.0, 0.42,  11.5], [  4.5, 0.42,  11.5], [ 12.5, 0.42,  11.5],
        [ 12.5, 0.48,   5.5], [ 12.5, 0.52,  -0.5], [ 12.5, 0.58,  -6.5], [ 12.5, 0.65, -11.5],
        [  5.0, 0.72, -11.5], [ -2.5, 0.80, -11.5], [-10.0, 0.90, -11.5], [-12.5, 1.05,  -7.5],
        [-12.5, 1.25,  -1.5], [-12.5, 1.45,   4.5], [ -7.0, 1.75,   5.8], [ -0.5, 2.25,   5.8],
        [  6.5, 2.85,   5.8], [  7.2, 3.45,   0.0], [  7.2, 3.85,  -5.8], [  0.5, 4.05,  -5.8],
        [ -6.8, 4.25,  -5.8], [ -6.8, 4.45,  -0.2], [ -0.2, 4.75,  -0.2]
      ].map(p => new THREE.Vector3(p[0], p[1], p[2]));
    }

    if (shape === 'double_deck') {
      for (let i = 0; i <= 25; i++) {
        const u = i / 25, ang = 0.68 * Math.PI - u * 1.66 * Math.PI;
        const c = Math.cos(ang), s = Math.sin(ang);
        pts.push(new THREE.Vector3(
          Math.sign(c) * Math.pow(Math.abs(c), 0.84) * 13.4,
          0.45 + 0.35 * Math.pow(Math.sin(u * Math.PI * 2), 2) + u * 0.45,
          Math.sign(s) * Math.pow(Math.abs(s), 0.84) * 11.8
        ));
      }
      for (let i = 1; i <= 31; i++) {
        const u = i / 31, ang = (0.68 - 1.66) * Math.PI - u * 2.55 * Math.PI;
        let rx, rz, y;
        if (u < 0.16) {
          const tt = u / 0.16; rx = 13.4 * (1 - tt) + 8.6 * tt; rz = 11.8 * (1 - tt) + 7.6 * tt; y = 0.90 + 2.75 * tt;
        } else if (u < 0.70) {
          const tt = (u - 0.16) / 0.54; rx = 8.6 - 0.6 * tt; rz = 7.6 - 0.6 * tt; y = 3.65 + 0.85 * tt + Math.sin(tt * Math.PI * 2) * 0.22;
        } else {
          const tt = (u - 0.70) / 0.30; rx = 8.0 * (1 - tt) + 3.2 * tt; rz = 7.0 * (1 - tt) + 2.8 * tt; y = 4.50 + 0.90 * tt;
        }
        const c = Math.cos(ang), s = Math.sin(ang);
        pts.push(new THREE.Vector3(Math.sign(c) * Math.pow(Math.abs(c), 0.84) * rx, y, Math.sign(s) * Math.pow(Math.abs(s), 0.84) * rz));
      }
      return pts;
    }

    if (shape === 'spiral_peak') {
      for (let i = 0; i <= 45; i++) {
        const u = i / 45, ang = 0.65 * Math.PI - u * 3.0 * Math.PI * 2, r = 13.4 - u * 11.9;
        pts.push(new THREE.Vector3(Math.cos(ang) * r, 0.42 + 4.9 * Math.pow(u, 1.15) + Math.sin(u * Math.PI * 6) * 0.16, Math.sin(ang) * r * 0.92));
      }
      return pts;
    }

    if (shape === 'snowflake_hex') {
      for (let i = 0; i <= 48; i++) {
        const u = i / 48, ang = 0.5 * Math.PI - u * 2.65 * Math.PI * 2;
        const r = (13.2 - u * 11.2) * (1 + 0.11 * Math.cos(6 * ang));
        const y = 0.45 + 4.8 * u + 0.22 * Math.cos(6 * ang) * (1 - u * 0.5);
        pts.push(new THREE.Vector3(Math.cos(ang) * r, y, Math.sin(ang) * r * 0.94));
      }
      return pts;
    }

    if (shape === 'shuriken_vortex') {
      for (let i = 0; i <= 64; i++) {
        const u = i / 64;
        let ang, r, y;
        if (u <= 0.66) {
          const uu = u / 0.66, blade = Math.sin(uu * 4.0 * Math.PI * 2);
          ang = 0.72 * Math.PI - uu * 0.90 * Math.PI * 2; r = 11.4 + 2.6 * blade; y = 0.45 + 1.45 * uu + 0.45 * blade;
        } else if (u <= 0.74) {
          const tt = (u - 0.66) / 0.08;
          ang = (0.72 - 1.80) * Math.PI - tt * 0.12 * Math.PI * 2; r = 11.4 * (1 - tt) + 6.0 * tt; y = 1.90 + 1.85 * tt;
        } else {
          const tt = (u - 0.74) / 0.26;
          ang = (0.72 - 2.04) * Math.PI - tt * 1.35 * Math.PI * 2; r = 6.0 * (1 - tt) + 1.4 * tt; y = 3.75 + 1.55 * tt;
        }
        pts.push(new THREE.Vector3(Math.cos(ang) * r, y, Math.sin(ang) * r * 0.94));
      }
      return pts;
    }

    if (shape === 'four_islands') {
      return [
        [-12.6, 0.48,  10.8], [ -7.2, 0.50,  11.6], [ -3.4, 0.55,   8.0], [ -7.2, 0.65,   4.2], [-11.8, 0.75,   5.2], [-11.2, 1.00,   1.4],
        [ -2.8, 2.85,   1.8], [  3.6, 1.00,   3.6], [  4.2, 0.65,   9.4], [  9.2, 0.60,  11.8], [ 13.0, 0.70,   7.8], [ 11.6, 0.95,   2.8],
        [ 12.2, 2.95,  -1.8], [ 12.6, 1.20,  -6.8], [  9.8, 1.15, -11.6], [  4.2, 1.25, -11.2], [  3.6, 1.50,  -6.0], [  6.6, 1.75,  -2.2],
        [ -0.4, 3.60,  -2.6], [ -6.8, 2.00,  -2.6], [-12.4, 2.15,  -4.0], [-12.8, 2.65,  -9.2], [ -8.2, 3.30, -11.8], [ -2.6, 3.90, -10.8], [ -3.6, 4.55, -6.8]
      ].map(p => new THREE.Vector3(p[0], p[1], p[2]));
    }

    if (shape === 'twin_bays') {
      const bayRows = [
        { z:  10.8, y: 0.42, x0: -12.4, x1:  12.4, amp:  1.8 },
        { z:   3.6, y: 1.15, x0:  12.4, x1: -12.4, amp: -1.8 },
        { z:  -3.8, y: 2.25, x0: -12.2, x1:  12.2, amp:  1.8 },
        { z: -11.0, y: 3.65, x0:  11.8, x1: -11.2, amp: -1.4 }
      ];
      bayRows.forEach((row, idx) => {
        for (let k = 0; k <= 8; k++) {
          const u = k / 8, x = row.x0 + (row.x1 - row.x0) * u;
          pts.push(new THREE.Vector3(x, row.y + u * 0.45 + Math.sin(u * Math.PI) * 0.45, row.z + Math.sin(u * Math.PI * 2) * row.amp));
        }
        if (idx < bayRows.length - 1) {
          const nr = bayRows[idx + 1];
          pts.push(new THREE.Vector3(row.x1 + (row.x1 > 0 ? 1.3 : -1.3), (row.y + 0.5 + nr.y) * 0.5 + 0.55, (row.z + nr.z) * 0.5));
        }
      });
      return pts;
    }

    if (shape === 'starfish_track') {
      for (let i = 0; i <= 65; i++) {
        const u = i / 65;
        let ang, r, y;
        if (u <= 0.68) {
          const uu = u / 0.68, star = Math.pow(Math.abs(Math.cos(uu * 2.5 * Math.PI * 2)), 1.4);
          ang = 0.5 * Math.PI - uu * 0.90 * Math.PI * 2; r = 9.0 + 4.8 * star; y = 0.45 + 1.2 * uu + 0.45 * star;
        } else if (u <= 0.76) {
          const tt = (u - 0.68) / 0.08;
          ang = (0.5 - 1.80) * Math.PI - tt * 0.14 * Math.PI * 2; r = 9.6 * (1 - tt) + 4.8 * tt; y = 1.65 + 2.15 * tt;
        } else {
          const tt = (u - 0.76) / 0.24;
          ang = (0.5 - 2.08) * Math.PI - tt * 1.15 * Math.PI * 2; r = 4.8 * (1 - tt) + 1.4 * tt; y = 3.80 + 1.35 * tt;
        }
        pts.push(new THREE.Vector3(Math.cos(ang) * r, y, Math.sin(ang) * r * 0.95));
      }
      return pts;
    }

    if (shape === 'nautilus_shell') {
      for (let i = 0; i <= 45; i++) {
        const u = i / 45, ang = -0.35 * Math.PI + u * 2.85 * Math.PI * 2;
        const r = 13.6 * Math.pow(1 - u * 0.88, 0.92);
        pts.push(new THREE.Vector3(Math.cos(ang) * r + (1 - u) * 0.6, 0.45 + 4.7 * u + Math.sin(u * Math.PI * 5) * 0.35, Math.sin(ang) * r * 0.88));
      }
      return pts;
    }

    if (shape === 'volcano_crater') {
      for (let i = 0; i <= 47; i++) {
        const u = i / 47, ang = 0.85 * Math.PI + u * 2.75 * Math.PI * 2, r = 13.6 - u * 9.8;
        pts.push(new THREE.Vector3(Math.cos(ang) * r, 0.42 + 5.6 * Math.pow(u, 1.35) + Math.sin(u * Math.PI * 8) * 0.14, Math.sin(ang) * r * 0.92));
      }
      return pts;
    }

    if (shape === 'candy_heart') {
      return [
        [  0.0, 0.45,  11.8], [ -5.8, 0.52,   9.6], [-11.2, 0.65,   4.8], [-13.4, 0.80,  -1.8],
        [-11.4, 0.98,  -8.2], [ -5.8, 1.15, -11.4], [  0.0, 1.32,  -7.8], [  5.8, 1.50, -11.4],
        [ 11.4, 1.72,  -8.2], [ 13.4, 2.00,  -1.8], [ 11.2, 2.35,   4.8], [  6.8, 2.75,   8.2],
        [  2.2, 3.20,   6.2], [ -3.8, 3.55,   4.2], [ -7.8, 3.85,  -0.4], [ -6.4, 4.10,  -5.4],
        [ -1.2, 4.30,  -4.2], [  3.8, 4.55,  -5.8], [  7.2, 4.80,  -1.4], [  4.4, 5.05,   2.4],
        [  0.0, 5.35,   0.4]
      ].map(p => new THREE.Vector3(p[0], p[1], p[2]));
    }

    if (shape === 'petal_orbit') {
      for (let i = 0; i <= 71; i++) {
        const u = i / 71;
        let ang, r, y;
        if (u <= 0.62) {
          const uu = u / 0.62, petal = Math.sin(uu * 5.0 * Math.PI * 2);
          ang = 0.62 * Math.PI - uu * 0.88 * Math.PI * 2; r = 11.4 + 2.4 * petal; y = 0.45 + 1.15 * uu + 0.35 * petal;
        } else if (u <= 0.70) {
          const tt = (u - 0.62) / 0.08;
          ang = (0.62 - 1.76) * Math.PI - tt * 0.12 * Math.PI * 2; r = 11.4 * (1 - tt) + 6.4 * tt; y = 1.60 + 2.05 * tt;
        } else {
          const tt = (u - 0.70) / 0.30;
          ang = (0.62 - 2.00) * Math.PI - tt * 1.48 * Math.PI * 2;
          r = 6.4 * (1 - tt) + 1.5 * tt + 0.35 * Math.sin(tt * 4.0 * Math.PI * 2) * (1 - tt);
          y = 3.65 + 1.65 * tt;
        }
        pts.push(new THREE.Vector3(Math.cos(ang) * r, y, Math.sin(ang) * r * 0.92));
      }
      return pts;
    }

    if (shape === 'saturn_orbit') {
      const ca = Math.cos(0.45), sa = Math.sin(0.45);
      for (let i = 0; i <= 27; i++) {
        const u = i / 27, ang = 0.72 * Math.PI - u * 1.70 * Math.PI;
        const x0 = Math.cos(ang) * 14.2, z0 = Math.sin(ang) * 10.6;
        pts.push(new THREE.Vector3(x0 * ca - z0 * sa, 0.45 + 0.30 * Math.sin(u * Math.PI * 2) + u * 0.45, x0 * sa + z0 * ca));
      }
      for (let i = 1; i <= 35; i++) {
        const u = i / 35, ang = (0.72 - 1.70) * Math.PI - u * 2.95 * Math.PI;
        let rx, rz, y;
        if (u < 0.14) {
          const tt = u / 0.14; rx = 14.2 * (1 - tt) + 9.2 * tt; rz = 10.6 * (1 - tt) + 7.2 * tt; y = 0.90 + 2.85 * tt;
        } else {
          const tt = (u - 0.14) / 0.86; rx = 9.2 * (1 - tt * 0.82); rz = 7.2 * (1 - tt * 0.80); y = 3.75 + 1.75 * tt;
        }
        const x0 = Math.cos(ang) * rx, z0 = Math.sin(ang) * rz;
        pts.push(new THREE.Vector3(x0 * ca - z0 * sa, y, x0 * sa + z0 * ca));
      }
      return pts;
    }

    // Default: terraced_steps (Arena Nusantara)
    const rows = [
      { z:  11.0, y: 0.42, x0: -11.8, x1:  11.8 },
      { z:   5.6, y: 1.35, x0:  11.8, x1: -11.8 },
      { z:   0.0, y: 2.35, x0: -11.6, x1:  11.6 },
      { z:  -5.6, y: 3.40, x0:  11.2, x1: -11.2 },
      { z: -11.0, y: 4.55, x0: -10.6, x1:  10.6 }
    ];
    rows.forEach((row, idx) => {
      for (let k = 0; k <= 6; k++) {
        const u = k / 6, x = row.x0 + (row.x1 - row.x0) * u;
        pts.push(new THREE.Vector3(x, row.y + u * 0.42 + Math.sin(u * Math.PI) * 0.18, row.z + Math.sin(u * Math.PI) * (idx % 2 === 0 ? 0.95 : -0.95)));
      }
      if (idx < rows.length - 1) {
        const nr = rows[idx + 1];
        pts.push(new THREE.Vector3(row.x1 + (row.x1 > 0 ? 1.45 : -1.45), (row.y + 0.42 + nr.y) * 0.5, (row.z + nr.z) * 0.5));
      }
    });
    return pts;
  }

  function buildScaledControlPoints(shape) {
    const raw = buildRawControlPoints(shape);
    const sc = getLengthScale();
    const ySc = 1 + (boardLength - 100) * 0.0020;
    return raw.map(v => new THREE.Vector3(v.x * sc, v.y * ySc, v.z * sc));
  }

  // -----------------------------------------------------------------------
  // 3. OVERRIDE buildPathLayout, getTilePosition, getPlayerSlotPosition & buildBoard
  // -----------------------------------------------------------------------
  if (typeof buildPathLayout === 'function') {
    const _origBuildPath = buildPathLayout;
    buildPathLayout = function (themeId) {
      const maxT = getMaxTile();
      if (currentBoardMode === 'klasik') {
        if (maxT === 100) return _origBuildPath(themeId);
        // Grid Klasik dinamis rapi untuk 125 / 150 / 175 / 200 kotak!
        const cols = maxT === 125 ? 13 : (maxT === 150 ? 15 : (maxT === 175 ? 15 : 16));
        const rows = Math.ceil(maxT / cols);
        const step = maxT <= 150 ? 1.56 : 1.44;
        const pts = [];
        for (let i = 0; i < maxT; i++) {
          const r = Math.floor(i / cols);
          const cRaw = i % cols;
          const c = (r % 2 === 0) ? cRaw : (cols - 1 - cRaw);
          const x = (c - (cols - 1) * 0.5) * step;
          const z = ((rows - 1) * 0.5 - r) * step;
          pts.push(new THREE.Vector3(x, 0.36, z));
        }
        tilePositions = pts;
        currentPathCurve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.2);
        return;
      }

      const spec = getTrackSpec(themeId);
      const ctrlPts = buildScaledControlPoints(spec.shape);
      currentPathCurve = new THREE.CatmullRomCurve3(ctrlPts, false, 'centripetal', 0.45);
      tilePositions = currentPathCurve.getSpacedPoints(maxT - 1);
    };
  }

  if (typeof getTilePosition === 'function') {
    getTilePosition = function (tileNum) {
      if (!Array.isArray(tilePositions) || !tilePositions.length) return new THREE.Vector3(0, 0.4, 0);
      const idx = Math.max(0, Math.min(tilePositions.length - 1, (Number(tileNum) || 1) - 1));
      return tilePositions[idx].clone();
    };
  }

  if (typeof getPlayerSlotPosition === 'function') {
    const _origSlotPos = getPlayerSlotPosition;
    getPlayerSlotPosition = function (tileNum, playerIdx) {
      if (getMaxTile() === 100 && Number(tileNum) <= 100) return _origSlotPos(tileNum, playerIdx);
      const base = getTilePosition(tileNum);
      const sameTile = Array.isArray(players) ? players.filter(p => p && p.tile === tileNum) : [];
      if (sameTile.length <= 1) return base;
      const order = Math.max(0, sameTile.findIndex(p => p.id === playerIdx));
      const ang = (order / sameTile.length) * Math.PI * 2 + 0.4;
      const rad = boardLength > 150 ? 0.30 : 0.36;
      return new THREE.Vector3(base.x + Math.cos(ang) * rad, base.y, base.z + Math.sin(ang) * rad);
    };
  }

  // Tekstur kotak khusus saat panjang > 100 (Zona 1 Dadu & FINISH di kotak terakhir!)
  const customTileTexCache = new Map();
  function makeExtendedTileTex(num, th, actType) {
    const maxT = getMaxTile();
    const oneDieStart = getSingleDieStart();
    const isStart = num === 1;
    const isFinish = num === maxT;
    const isOneDie = num >= oneDieStart && num < maxT;
    const key = `${th.id || 'x'}_${maxT}_${num}_${actType || ''}`;
    if (customTileTexCache.has(key)) return customTileTexCache.get(key);

    const c = document.createElement('canvas'); c.width = 160; c.height = 160;
    const ctx = c.getContext('2d');

    const bg = isStart ? '#22c55e'
      : isFinish ? '#facc15'
      : actType === 'turbo' ? '#0ea5e9'
      : actType === 'trap' ? '#9333ea'
      : isOneDie ? '#fef08a'
      : (num % 2 === 0 ? '#1e293b' : '#334155');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 160, 160);

    ctx.strokeStyle = isFinish ? '#dc2626' : (isOneDie ? '#ea580c' : '#e2e8f0');
    ctx.lineWidth = isOneDie || isFinish ? 12 : 8;
    ctx.strokeRect(6, 6, 148, 148);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (isStart) {
      ctx.fillStyle = '#ffffff'; ctx.font = '900 32px Nunito, sans-serif'; ctx.fillText('START', 80, 56);
      ctx.font = '900 44px Fredoka, sans-serif'; ctx.fillText('1', 80, 108);
    } else if (isFinish) {
      ctx.fillStyle = '#991b1b'; ctx.font = '900 28px Nunito, sans-serif'; ctx.fillText('FINISH', 80, 50);
      ctx.font = '900 46px Fredoka, sans-serif'; ctx.fillText(String(maxT), 80, 106);
    } else {
      ctx.fillStyle = isOneDie ? '#9a3412' : '#ffffff';
      ctx.font = num >= 100 ? '900 54px Fredoka, sans-serif' : '900 62px Fredoka, sans-serif';
      ctx.fillText(String(num), 80, isOneDie || actType ? 68 : 84);
      if (isOneDie) {
        ctx.fillStyle = '#dc2626'; ctx.font = '900 22px Nunito, sans-serif'; ctx.fillText('1 DADU', 80, 126);
      } else if (actType === 'turbo') {
        ctx.fillStyle = '#fef08a'; ctx.font = '900 22px Nunito, sans-serif'; ctx.fillText('⚡ +4', 80, 126);
      } else if (actType === 'trap') {
        ctx.fillStyle = '#fbcfe8'; ctx.font = '900 22px Nunito, sans-serif'; ctx.fillText('🌀 -3', 80, 126);
      }
    }

    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 4;
    tex.userData = { _keepAlive: true };
    if (customTileTexCache.size > 480) {
      const k0 = customTileTexCache.keys().next().value;
      const t0 = customTileTexCache.get(k0);
      if (t0) try { t0.dispose(); } catch (e) {}
      customTileTexCache.delete(k0);
    }
    customTileTexCache.set(key, tex);
    return tex;
  }

  function buildRoadRibbonMesh(curve, halfWidth, samples, mat) {
    const positions = [], uvs = [], indices = [];
    const up = new THREE.Vector3(0, 1, 0);
    const right = new THREE.Vector3();

    for (let i = 0; i <= samples; i++) {
      const u = i / samples;
      const pt = curve.getPointAt(u);
      const tan = curve.getTangentAt(u);
      tan.y = 0;
      if (tan.lengthSq() < 0.0001) tan.set(0, 0, 1); else tan.normalize();
      right.crossVectors(tan, up).normalize();

      const lx = pt.x - right.x * halfWidth, lz = pt.z - right.z * halfWidth;
      const rx = pt.x + right.x * halfWidth, rz = pt.z + right.z * halfWidth;
      const py = pt.y - 0.06;

      positions.push(lx, py, lz, rx, py, rz);
      uvs.push(0, u * 40, 1, u * 40);

      if (i < samples) {
        const b = i * 2;
        indices.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true;
    return mesh;
  }

  function buildCurbTubes(curve, halfWidth, samples, curbMat) {
    const leftPts = [], rightPts = [];
    const up = new THREE.Vector3(0, 1, 0), right = new THREE.Vector3();
    for (let i = 0; i <= samples; i++) {
      const u = i / samples;
      const pt = curve.getPointAt(u);
      const tan = curve.getTangentAt(u); tan.y = 0;
      if (tan.lengthSq() < 0.0001) tan.set(0, 0, 1); else tan.normalize();
      right.crossVectors(tan, up).normalize();
      leftPts.push(new THREE.Vector3(pt.x - right.x * halfWidth, pt.y - 0.02, pt.z - right.z * halfWidth));
      rightPts.push(new THREE.Vector3(pt.x + right.x * halfWidth, pt.y - 0.02, pt.z + right.z * halfWidth));
    }
    const gL = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(leftPts), samples, 0.12, 6, false);
    const gR = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rightPts), samples, 0.12, 6, false);
    return [new THREE.Mesh(gL, curbMat), new THREE.Mesh(gR, curbMat)];
  }

  function buildExtendedBoard3D(th) {
    if (typeof boardGroup === 'undefined' || !boardGroup || !Array.isArray(tilePositions)) return;
    if (typeof clearGroup === 'function') clearGroup(boardGroup);
    else while (boardGroup.children.length) boardGroup.remove(boardGroup.children[0]);

    const maxT = tilePositions.length;
    const spec = getTrackSpec(th && th.id);
    const tileSz = maxT <= 125 ? 0.96 : (maxT <= 150 ? 0.90 : (maxT <= 175 ? 0.84 : 0.80));
    const sideMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55 });

    if (currentBoardMode === 'klasik') {
      let minX = 999, maxX = -999, minZ = 999, maxZ = -999;
      tilePositions.forEach(p => {
        if (p.x < minX) minX = p.x; if (p.x > maxX) maxX = p.x;
        if (p.z < minZ) minZ = p.z; if (p.z > maxZ) maxZ = p.z;
      });
      const bw = (maxX - minX) + 2.8, bd = (maxZ - minZ) + 2.8;
      const base = new THREE.Mesh(
        new THREE.BoxGeometry(bw, 0.52, bd),
        new THREE.MeshStandardMaterial({ color: spec.pad, roughness: 0.6 })
      );
      base.position.set((minX + maxX) * 0.5, 0.04, (minZ + maxZ) * 0.5);
      base.receiveShadow = true;
      boardGroup.add(base);
    } else if (typeof currentPathCurve !== 'undefined' && currentPathCurve) {
      const roadMat = new THREE.MeshStandardMaterial({ color: spec.road, roughness: 0.65, side: THREE.DoubleSide });
      const curbMat = new THREE.MeshStandardMaterial({ color: spec.accent, emissive: spec.accent, emissiveIntensity: 0.22, roughness: 0.35 });
      const roadHalf = tileSz * 0.78;
      const segs = Math.min(360, maxT * 2);
      boardGroup.add(buildRoadRibbonMesh(currentPathCurve, roadHalf, segs, roadMat));
      const [cL, cR] = buildCurbTubes(currentPathCurve, roadHalf, Math.min(180, maxT), curbMat);
      boardGroup.add(cL, cR);
    }

    const tileGeo = new THREE.BoxGeometry(tileSz, 0.09, tileSz);
    for (let i = 0; i < maxT; i++) {
      const num = i + 1;
      const p = tilePositions[i];
      const actType = (typeof actionTiles !== 'undefined' && actionTiles && actionTiles[num]) ? actionTiles[num].type : '';
      const topMat = new THREE.MeshStandardMaterial({ map: makeExtendedTileTex(num, th || {}, actType), roughness: 0.42 });
      const pad = new THREE.Mesh(tileGeo, [sideMat, sideMat, topMat, sideMat, sideMat, sideMat]);
      pad.position.set(p.x, p.y - 0.03, p.z);
      if (currentBoardMode !== 'klasik' && currentPathCurve) {
        const tan = currentPathCurve.getTangentAt(i / Math.max(1, maxT - 1));
        pad.rotation.y = Math.atan2(tan.x, tan.z);
      }
      pad.receiveShadow = true;
      boardGroup.add(pad);
    }
  }

  function relocateFinishGatesToEnd() {
    const maxT = getMaxTile();
    if (maxT <= 100 || !Array.isArray(tilePositions) || tilePositions.length < maxT) return;
    const oldFin = tilePositions[99];
    const newFin = tilePositions[maxT - 1];
    const endTan = (typeof currentPathCurve !== 'undefined' && currentPathCurve)
      ? currentPathCurve.getTangentAt(1) : new THREE.Vector3(0, 0, 1);
    const endYaw = Math.atan2(endTan.x, endTan.z);

    [typeof gatesGroup !== 'undefined' ? gatesGroup : null, typeof scene !== 'undefined' && scene ? scene.getObjectByName('ut3d_race_structures') : null]
      .filter(Boolean)
      .forEach(grp => {
        grp.children.forEach(ch => {
          if (Math.hypot(ch.position.x - oldFin.x, ch.position.z - oldFin.z) < 2.6 && Math.hypot(ch.position.x - tilePositions[0].x, ch.position.z - tilePositions[0].z) > 2.5) {
            ch.position.copy(newFin);
            ch.rotation.y = endYaw;
          }
        });
      });
  }

  if (typeof buildBoard === 'function') {
    const _origBuildBoardLen = buildBoard;
    buildBoard = function (th) {
      if (getMaxTile() === 100) {
        return _origBuildBoardLen(th);
      }
      _origBuildBoardLen(th);
      buildExtendedBoard3D(th);
      relocateFinishGatesToEnd();
    };
  }

  // Kunci posisi Piala (trophyGroup) tepat di Kotak Terakhir via scene.onBeforeRender (anti-jitter!)
  function attachSceneBeforeRenderLock() {
    if (typeof scene === 'undefined' || !scene || scene.__ut3dLenHooked) return;
    scene.__ut3dLenHooked = true;
    const _origBefore = scene.onBeforeRender;
    scene.onBeforeRender = function (...args) {
      if (typeof _origBefore === 'function') _origBefore.apply(this, args);
      const maxT = getMaxTile();
      if (maxT > 100 && typeof trophyGroup !== 'undefined' && trophyGroup) {
        const posEnd = getTilePosition(maxT);
        const t = performance.now() * 0.001;
        trophyGroup.position.set(posEnd.x, posEnd.y + 0.08 + Math.sin(t * 2.5) * 0.06, posEnd.z);
      }
    };
  }

  // -----------------------------------------------------------------------
  // 4. GENERATOR ULAR, TANGGA, TURBO & MYSTERY BOX DINAMIS (100 - 200 KOTAK)
  // -----------------------------------------------------------------------
  if (typeof generateExcitingBoardLayout === 'function') {
    const _origGenLayout = generateExcitingBoardLayout;
    generateExcitingBoardLayout = function (themeId, levelId) {
      const maxT = getMaxTile();
      if (maxT === 100) return _origGenLayout(themeId, levelId);

      const lv = LEVELS[levelId] || LEVELS.mudah;
      const ratio = maxT / 100;
      const sc = getLengthScale();
      const wantLadders = Math.round((lv.ladderCount || 6) * ratio);
      const wantSnakes = Math.round((lv.snakeCount || 5) * ratio);
      const rng = seededRand(`${currentBoardMode}_${themeId}_${levelId}_${maxT}_${boardSeed}`);

      const chosenLadders = [], chosenSnakes = [], usedSegments = [];
      const oneDieStart = getSingleDieStart();
      const usedTiles = new Set([1, Math.round(maxT * 0.25), Math.round(maxT * 0.5), Math.round(maxT * 0.75), oneDieStart, maxT]);
      actionTiles = {};
      if (!tilePositions || tilePositions.length < maxT) return;

      function regSeg(aT, bT, isHighArc = false) {
        usedTiles.add(aT); usedTiles.add(bT);
        usedSegments.push({ a: tilePositions[aT - 1], b: tilePositions[bT - 1], isHighArc });
      }

      // Boss Snake di zona akhir dekat Finish!
      const bossStart = maxT - 5 + Math.floor(rng() * 4);
      const bossDrop = levelId === 'ekstrem' ? Math.round(maxT * 0.55) : (levelId === 'susah' ? Math.round(maxT * 0.42) : Math.round(maxT * 0.28));
      const bossEnd = Math.max(4, bossStart - bossDrop);
      if (!usedTiles.has(bossStart) && !usedTiles.has(bossEnd)) {
        regSeg(bossEnd, bossStart, true);
        chosenSnakes.push({ start: bossStart, end: bossEnd, isBoss: true, waves: 3.5, swayDir: rng() < 0.5 ? 1 : -1, arcHeight: 2.1 });
      }

      // 2 Mega Tangga tersebar di awal & tengah lintasan
      const megaCount = (levelId === 'mudah' || levelId === 'sedang') ? 3 : 2;
      for (let m = 0; m < megaCount; m++) {
        let st = Math.round(maxT * (0.08 + m * 0.27)) + Math.floor(rng() * 8);
        while (usedTiles.has(st) && st < maxT - 40) st++;
        const en = Math.min(oneDieStart - 2, st + Math.round((24 + rng() * 14) * ratio));
        if (en > st + 12 && !usedTiles.has(st) && !usedTiles.has(en)) {
          regSeg(st, en, true);
          chosenLadders.push({ start: st, end: en, isMega: true, arcHeight: 3.3 });
        }
      }

      function evalPlace(a, b, minGap, allowCross) {
        if (a < 4 || b > oneDieStart - 1 || a >= b) return null;
        for (const ut of usedTiles) {
          if (Math.abs(ut - a) < minGap || Math.abs(ut - b) < minGap) return null;
        }
        const pA = tilePositions[a - 1], pB = tilePositions[b - 1];
        let crossCount = 0;
        for (const seg of usedSegments) {
          if (distXZ(pA, seg.a) < 1.35 || distXZ(pB, seg.b) < 1.35) return null;
          if (segmentsIntersect2D(pA, pB, seg.a, seg.b)) {
            crossCount++;
            if (!allowCross || crossCount > 1) return null;
          }
        }
        return { crossCount };
      }

      const cands = [];
      for (let a = 4; a <= oneDieStart - 12; a += 2) {
        const pA = tilePositions[a - 1];
        [10 + Math.floor(rng() * 10), 20 + Math.floor(rng() * 16), 34 + Math.floor(rng() * 18)].forEach(j => {
          const b = a + j;
          if (b >= oneDieStart) return;
          const pB = tilePositions[b - 1];
          const d = distXZ(pA, pB);
          if (d >= 2.2 && d <= 11.5 * sc) cands.push({ low: a, high: b, dist: d });
        });
      }
      for (let i = cands.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [cands[i], cands[j]] = [cands[j], cands[i]];
      }

      let toggle = 0;
      for (const pass of [{ gap: 3, allowCross: false }, { gap: 2, allowCross: true }, { gap: 1, allowCross: true }]) {
        for (const c of cands) {
          if (chosenLadders.length >= wantLadders && chosenSnakes.length >= wantSnakes) break;
          const check = evalPlace(c.low, c.high, pass.gap, pass.allowCross);
          if (!check) continue;
          const needL = chosenLadders.length < wantLadders, needS = chosenSnakes.length < wantSnakes;
          let asLadder = needL && (!needS || toggle % 2 === 0);
          if (!asLadder && c.high < 24 && needL) asLadder = true;
          if (!asLadder && c.high < 24) continue;

          const over = check.crossCount > 0 || c.dist > 6.4 * sc;
          regSeg(c.low, c.high, over);
          if (asLadder) {
            chosenLadders.push({ start: c.low, end: c.high, isMega: false, oneTime: false, arcHeight: over ? 1.85 : 0.65 });
          } else {
            chosenSnakes.push({ start: c.high, end: c.low, isBoss: false, waves: 2.5, swayDir: rng() < 0.5 ? 1 : -1, arcHeight: over ? 1.65 : 0.65 });
          }
          toggle++;
        }
      }

      const normL = chosenLadders.filter(l => !l.isMega).sort((a, b) => (b.end - b.start) - (a.end - a.start));
      for (let i = 0; i < Math.min(2, normL.length); i++) normL[i].oneTime = true;

      LADDERS = chosenLadders;
      SNAKES = chosenSnakes;
      LADDER_MAP = Object.fromEntries(LADDERS.map(l => [l.start, l]));
      SNAKE_MAP = Object.fromEntries(SNAKES.map(s => [s.start, s]));

      if (currentBoardMode === 'petualangan') {
        const free = [];
        for (let t = 6; t <= oneDieStart - 3; t++) if (!usedTiles.has(t)) free.push(t);
        for (let i = free.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [free[i], free[j]] = [free[j], free[i]]; }
        let idx = 0;
        const nTurbo = Math.round(4 * ratio), nTrap = Math.round(3 * ratio);
        for (let k = 0; k < nTurbo && idx < free.length; k++, idx++) actionTiles[free[idx]] = { type: 'turbo', delta: 4 };
        for (let k = 0; k < nTrap && idx < free.length; k++, idx++) actionTiles[free[idx]] = { type: 'trap', delta: -3 };
      }
    };
  }

  // Perluas sebaran Mystery Box sampai ke kotak 125–200 (tetap sinkron Mabar!)
  if (typeof buildMysteryBoxes === 'function') {
    const _origMystery = buildMysteryBoxes;
    buildMysteryBoxes = function (forcedTiles = null) {
      const maxT = getMaxTile();
      if (maxT === 100 || (Array.isArray(forcedTiles) && forcedTiles.length)) {
        return _origMystery(forcedTiles);
      }
      const blocked = new Set([1, getSingleDieStart(), maxT]);
      if (Array.isArray(LADDERS)) LADDERS.forEach(l => { blocked.add(l.start); blocked.add(l.end); });
      if (Array.isArray(SNAKES)) SNAKES.forEach(s => { blocked.add(s.start); blocked.add(s.end); });
      if (actionTiles) Object.keys(actionTiles).forEach(k => blocked.add(Number(k)));

      const rng = seededRand(`${boardSeed}_mbox_${maxT}`);
      const count = Math.round(7 * (maxT / 100));
      const picked = [];
      const minGap = Math.max(5, Math.floor((maxT - 12) / (count + 1)) - 2);
      const free = [];
      for (let t = 7; t <= maxT - 6; t++) if (!blocked.has(t)) free.push(t);
      for (let i = free.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [free[i], free[j]] = [free[j], free[i]]; }

      for (let i = 0; i < free.length && picked.length < count; i++) {
        const cand = free[i];
        if (picked.every(pt => Math.abs(pt - cand) >= minGap)) picked.push(cand);
      }
      return _origMystery(picked);
    };
  }

  // -----------------------------------------------------------------------
  // 5. OVERRIDE LOGIKA GAME AGAR 100% DUKUNG 100 / 125 / 150 / 175 / 200
  // -----------------------------------------------------------------------
  if (typeof isSingleDieTurn === 'function') {
    isSingleDieTurn = function (player) {
      return !!(player && Number(player.tile) >= getSingleDieStart());
    };
  }

  if (typeof updateHUD === 'function') {
    const _origUpdateHudLen = updateHUD;
    updateHUD = function (statusText = '') {
      _origUpdateHudLen(statusText);
      const maxT = getMaxTile(), sdStart = getSingleDieStart();
      const sBanner = document.getElementById('single-die-banner');
      if (sBanner) sBanner.textContent = `🎯 ZONA ${sdStart}–${maxT} • MODE 1 DADU AKTIF!`;
    };
  }

  if (typeof resetCameraView === 'function') {
    resetCameraView = function () {
      const isPortrait = window.innerHeight > window.innerWidth;
      const sc = getLengthScale();
      isChaseCam = false; targetFov = 45;
      controlsTargetPos.set(0, 0.8, 0);
      cameraTargetPos.set(0, (isPortrait ? 23.0 : 18.2) * sc, (isPortrait ? 25.0 : 20.0) * sc);
      isCameraLerping = true;
    };
  }

  if (typeof getCenterSafeDiceY === 'function') {
    const _origSafeDiceY = getCenterSafeDiceY;
    getCenterSafeDiceY = function () {
      let baseSafe = _origSafeDiceY();
      if (currentBoardMode !== 'klasik' && Array.isArray(tilePositions) && tilePositions.length) {
        let maxCenterY = 0;
        for (let i = 0; i < tilePositions.length; i++) {
          const p = tilePositions[i];
          if (Math.hypot(p.x, p.z) < 4.5 * getLengthScale() && p.y > maxCenterY) maxCenterY = p.y;
        }
        if (maxCenterY > 0.5) baseSafe = Math.max(baseSafe, maxCenterY + 0.70);
      }
      return baseSafe;
    };
  }

  if (typeof resolveSameTileBattles === 'function') {
    resolveSameTileBattles = async function (activePlayer) {
      const maxT = getMaxTile();
      let safety = 0;
      while (activePlayer.tile > 1 && activePlayer.tile < maxT && safety < 4) {
        const rival = players.find(o => o.id !== activePlayer.id && !o.finishedRank && o.tile === activePlayer.tile);
        if (!rival) break;
        safety++;
        activePlayer.stats.duels++;
        rival.stats.duels++;
        const attackerWon = await runInteractiveBattleVS(activePlayer, rival);
        const winner = attackerWon ? activePlayer : rival;
        const loser = attackerWon ? rival : activePlayer;
        const contestedTile = winner.tile;
        showActionBanner(`⚔️ ${winner.name} MENANG BATTLE!`, `${winner.name} kuasai Kotak ${contestedTile} • ${loser.name} mundur -1!`, 'from-amber-400 via-orange-500 to-rose-500');
        let loseNewTile = Math.max(1, contestedTile - 1);
        while (loseNewTile > 1 && players.some(o => o.id !== loser.id && o.id !== winner.id && o.tile === loseNewTile)) {
          loseNewTile = Math.max(1, loseNewTile - 1);
        }
        winner.tile = contestedTile; loser.tile = loseNewTile;
        const winIdx = players.findIndex(p => p.id === winner.id);
        const loseIdx = players.findIndex(p => p.id === loser.id);
        await animateHop(loser, getPlayerSlotPosition(loser.tile, loseIdx), 260, 0, 1);
        rearrangeTileOccupants(contestedTile);
        rearrangeTileOccupants(loser.tile);
        await animateHop(winner, getPlayerSlotPosition(winner.tile, winIdx), 220, 0, 1);
        updateHUD(`${winner.name} kuasai Kotak ${winner.tile} | ${loser.name} → Kotak ${loser.tile}`);
        await sleep(320);
        activePlayer = winner;
      }
    };
  }

  // Lindungi hook gameplay-extras.js agar tidak memicu Final Lap/FINISH di kotak 91/100 saat panjang > 100!
  if (typeof animateSmoothPath === 'function') {
    const _origSmoothExGuard = animateSmoothPath;
    animateSmoothPath = async function (player, stepTiles) {
      const maxT = getMaxTile();
      if (maxT === 100) return await _origSmoothExGuard(player, stepTiles);

      const savedTile = player ? player.tile : 1;
      const savedFinFlag = player ? player._finishSlowMoShown : false;
      if (player && savedTile >= 90 && savedTile < maxT) {
        player.tile = 88;
        player._finishSlowMoShown = true;
      }
      await _origSmoothExGuard(player, stepTiles);
      if (player) {
        player.tile = savedTile;
        player._finishSlowMoShown = savedFinFlag;
        const sdStart = getSingleDieStart();
        if (savedTile >= sdStart && savedTile < maxT && !window.__ut3dFinalLapShownLen) {
          window.__ut3dFinalLapShownLen = true;
          showActionBanner(`🔥 FINAL LAP! ${player.name} MASUK ZONA ${sdStart}–${maxT}!`, `Siapa yang duluan menyentuh Kotak ${maxT}?! 🏁⚡`, 'from-red-600 via-orange-500 to-amber-400');
        }
      }
    };
  }

  if (typeof startGame === 'function') {
    const _origStartLen = startGame;
    startGame = function (mabarData = null) {
      window.__ut3dFinalLapShownLen = false;
      if (mabarData && VALID_LENGTHS.includes(Number(mabarData.boardLength))) {
        boardLength = Number(mabarData.boardLength);
      }
      return _origStartLen(mabarData);
    };
  }

  // Override handleRollDice agar target Finish, pantulan mundur & Zona 1 Dadu 100% pakai getMaxTile()!
  handleRollDice = async function (forcedRoll = null) {
    const validForced = forcedRoll && typeof forcedRoll.d1 === 'number' ? forcedRoll : null;
    if (isAnimating || isGameOver) return;
    if (window.Mabar && window.Mabar.isActive() && !validForced) {
      window.Mabar.requestRoll();
      return;
    }
    isAnimating = true;
    const maxT = getMaxTile();
    const sdStart = getSingleDieStart();

    try {
      const player = players[currentPlayerIdx];
      player.stats.rolls++;
      const singleDie = isSingleDieTurn(player);
      syncDiceModeUI(singleDie);
      updateHUD(singleDie ? `🎯 Mengocok 1 Dadu (Zona ${sdStart}–${maxT})...` : 'Mengocok 2 dadu...');

      let d1, d2 = 0, roll, results;
      if (validForced) {
        d1 = validForced.d1;
        d2 = singleDie ? 0 : validForced.d2;
        roll = singleDie ? d1 : (d1 + d2);
        results = singleDie ? [d1] : [d1, d2];
      } else if (singleDie) {
        d1 = Math.floor(Math.random() * 6) + 1; roll = d1; results = [d1];
      } else {
        d1 = Math.floor(Math.random() * 6) + 1; d2 = Math.floor(Math.random() * 6) + 1;
        roll = d1 + d2; results = [d1, d2];
      }

      await animateDiceRoll(results);
      const pill = document.getElementById('dice-result-pill');
      pill.textContent = singleDie ? `🎯 ${player.name}: 1 Dadu = ${d1}!` : `🎲 ${player.name}: ${d1} + ${d2} = ${roll}!`;
      pill.classList.remove('hidden');
      updateHUD(`Angka dadu: ${roll} — siap melangkah...`);

      await sleep(2200);
      resetDiceToCup(singleDie);

      const oldTile = player.tile, targetTile = player.tile + roll;
      let bouncedBack = false;
      const steps = [];
      if (targetTile <= maxT) {
        for (let s = player.tile + 1; s <= targetTile; s++) steps.push(s);
      } else {
        bouncedBack = true;
        for (let s = player.tile + 1; s <= maxT; s++) steps.push(s);
        for (let s = maxT - 1; s >= maxT - (targetTile - maxT); s--) steps.push(s);
      }
      window.__ut3dBouncingBack = bouncedBack;

      const overtookIds = new Set();
      let overtakeCount = 0, segStart = 0;
      for (let i = 0; i < steps.length; i++) {
        const nextTile = steps[i];
        const isLastStep = i === steps.length - 1;
        const isTurnAround = (i > 0 && nextTile === maxT && !isLastStep);
        const passedRival = (!isLastStep && nextTile > 1 && overtakeCount < 2)
          ? players.find(o => o.id !== player.id && !o.finishedRank && o.tile === nextTile && !overtookIds.has(o.id))
          : null;

        if (passedRival) {
          const seg = steps.slice(segStart, i + 1);
          if (seg.length > 0) { player.tile = seg[seg.length - 1]; await animateSmoothPath(player, seg); }
          overtookIds.add(passedRival.id); overtakeCount++; player.stats.duels++;
          await animateQuickOvertakeClash(player, passedRival);
          segStart = i + 1;
        } else if (isTurnAround) {
          const upSeg = steps.slice(segStart, i + 1);
          player.tile = maxT;
          await animateSmoothPath(player, upSeg);
          segStart = i + 1;
        }
      }
      if (segStart < steps.length) {
        const restSeg = steps.slice(segStart);
        player.tile = restSeg[restSeg.length - 1];
        await animateSmoothPath(player, restSeg);
      }
      window.__ut3dBouncingBack = false;
      rearrangeTileOccupants(oldTile);
      rearrangeTileOccupants(player.tile);

      isChaseCam = false; targetFov = 45;
      if (autoCamera) focusCameraOn(player.mesh.position, new THREE.Vector3(0, 8.5, 9.5));
      if (bouncedBack) showToast(`Ups! Kelebihan dari ${maxT}, memantul mundur! ↩️`);

      await resolveSameTileBattles(player);

      const act = actionTiles[player.tile];
      if (act) {
        await sleep(420);
        const prevActTile = player.tile;
        if (act.type === 'turbo') {
          sfx.playSpeedRing(2);
          showActionBanner(`⚡ KOTAK TURBO! ${player.name} Melesat +${act.delta}!`, `Bonus maju ${act.delta} kotak ekstra! 🚀`, 'from-sky-400 via-cyan-500 to-blue-600');
          spawnShockwaveRing(player.mesh.position, 0x38bdf8, 2.8, 0.5);
          const turboEnd = Math.min(maxT, player.tile + act.delta);
          const tSteps = [];
          for (let s = player.tile + 1; s <= turboEnd; s++) tSteps.push(s);
          for (let i = 0; i < tSteps.length; i++) {
            player.tile = tSteps[i];
            await animateHop(player, getPlayerSlotPosition(tSteps[i], currentPlayerIdx), 200, i, tSteps.length);
          }
        } else {
          sfx.playStartled();
          showActionBanner(`🌀 KOTAK PUSARAN! ${player.name} Mundur ${act.delta}!`, `Kena angin puting beliung mundur 3 kotak! 💨`, 'from-purple-500 via-fuchsia-500 to-indigo-600');
          spawnShockwaveRing(player.mesh.position, 0xc084fc, 2.6, 0.5);
          const trapEnd = Math.max(1, player.tile + act.delta);
          const bSteps = [];
          for (let s = player.tile - 1; s >= trapEnd; s--) bSteps.push(s);
          for (let i = 0; i < bSteps.length; i++) {
            player.tile = bSteps[i];
            await animateHop(player, getPlayerSlotPosition(bSteps[i], currentPlayerIdx), 220, i, bSteps.length);
          }
        }
        rearrangeTileOccupants(prevActTile); rearrangeTileOccupants(player.tile);
        isChaseCam = false; targetFov = 45;
        await resolveSameTileBattles(player);
      }

      let extraTurnFromBox = false, gotSkipFromBox = false;
      const mBox = mysteryBoxes.find(b => !b.collected && b.tile === player.tile);
      if (mBox) {
        player.stats.boxes++;
        await sleep(450);
        if (mBox.kind === 'surprise') {
          const res = await animateSurpriseBox(player, mBox);
          extraTurnFromBox = !!res.extraTurn; gotSkipFromBox = !!res.gotSkip;
        } else {
          await animateMysteryBoxEvolution(player, mBox);
        }
        await sleep(550);
        await resolveSameTileBattles(player);
      }

      if (LADDER_MAP[player.tile]) {
        player.stats.ladders++;
        if (player.isBot) spawnPlayerEmote(currentPlayerIdx, '🔥');
        const ladder = LADDER_MAP[player.tile];
        await sleep(500);
        const prev = player.tile; player.tile = ladder.end;
        await animateLadderClimb(player, ladder);
        rearrangeTileOccupants(prev); rearrangeTileOccupants(player.tile);
        if (ladder.oneTime) {
          const isJC = typeof isJetpackChasmArena === 'function' && isJetpackChasmArena(currentThemeId);
          LADDERS = LADDERS.filter(l => l.start !== ladder.start);
          delete LADDER_MAP[ladder.start];
          const th = THEMES[currentThemeId] || THEMES.balap;
          buildBoard(th); buildLadders(th);
          sfx.playGubrak();
          spawnBurstParticles(getTilePosition(ladder.start), 'dust', 20);
          showToast(isJC ? `💥 Jetpack Sekali Pakai di kotak ${ladder.start} habis bahan bakar!` : `💥 Tangga Sekali Pakai di kotak ${ladder.start} hancur!`);
        }
        await resolveSameTileBattles(player);
      } else if (SNAKE_MAP[player.tile]) {
        player.stats.snakes++;
        if (player.isBot) spawnPlayerEmote(currentPlayerIdx, '😱');
        const snake = SNAKE_MAP[player.tile];
        await sleep(500);
        const prev = player.tile; player.tile = snake.end;
        await animateSnakeSlide(player, snake);
        rearrangeTileOccupants(prev); rearrangeTileOccupants(player.tile);
        await resolveSameTileBattles(player);
      }

      syncDiceModeUI(isSingleDieTurn(player));

      const newFinishers = players.filter(p => p.tile === maxT && !p.finishedRank && !window.__ut3dBouncingBack);
      if (newFinishers.length > 0) {
        for (const fin of newFinishers) {
          finishOrder.push(fin.id);
          fin.finishedRank = finishOrder.length;
          sfx.playWin();
          spawnBurstParticles(fin.mesh.position, 'ladder', 36);
          spawnPlayerEmote(players.findIndex(pl => pl.id === fin.id), '🏆');
        }
        if (finishOrder.length >= 1) {
          isGameOver = true;
          updateHUD('PERTANDINGAN SELESAI! 🏆');
          spawnWinConfetti();
          focusCameraOn(newFinishers[0].mesh.position, new THREE.Vector3(0, 5.5, 6.5));
          showPodiumModal();
          return;
        }
      }

      if (oldTile < sdStart && player.tile >= sdStart) {
        showToast(`🎯 ${player.name} masuk Zona ${sdStart}–${maxT}! Otomatis pakai 1 Dadu!`);
      }

      const diceBonus = singleDie ? (d1 === 6) : (d1 === d2);
      const gotBonus = !gotSkipFromBox && (extraTurnFromBox || diceBonus);
      if (gotBonus) {
        sfx.playBonusSix();
        const nowSingle = isSingleDieTurn(player);
        const bonusTitle = extraTurnFromBox && !diceBonus
          ? '🎁 BONUS KOTAK KEJUTAN! Kocok Lagi! 🎲✨'
          : (singleDie ? 'ANGKA 6! Bonus Lempar 1 Dadu! 🌟🎲' : (d1 === 6 ? 'DOUBLE SIX (6+6)! Main lagi! 🌟🎲' : `Dadu Kembar (${d1}+${d2})! Main lagi! 🌟🎲`));
        showActionBanner(bonusTitle, `${player.name} mendapat bonus giliran!`, 'from-emerald-400 to-cyan-500');
        isAnimating = false;
        updateHUD(nowSingle ? '🎯 Bonus! Lempar 1 Dadu lagi!' : 'Bonus giliran! Lempar dadu lagi!');
      } else {
        await sleep(950);
        await advanceToNextActivePlayer();
        const nextP = players[currentPlayerIdx];
        isAnimating = false;
        updateHUD(isSingleDieTurn(nextP) ? `🎯 Zona ${sdStart}–${maxT}: Lempar 1 Dadu!` : 'Tekan Lempar Dadu!');
        if (autoCamera) focusCameraOn(nextP.mesh.position, new THREE.Vector3(0, 9.5, 11));
      }
    } catch (err) {
      console.error(err);
      isAnimating = false;
      updateHUD('Tekan Lempar Dadu!');
    } finally {
      isAnimating = false;
      window.__ut3dBouncingBack = false;
      syncDiceModeUI(isSingleDieTurn(players[currentPlayerIdx]));
      if (window.Mabar && window.Mabar.isActive()) {
        if (window.Mabar.onTurnFinished) window.Mabar.onTurnFinished();
        else window.Mabar.checkDisconnectedTurn();
      } else {
        scheduleBotTurnIfNeeded();
      }
    }
  };

  // -----------------------------------------------------------------------
  // 6. ARSITEKTUR PENDUKUNG 3D KHAS UNTUK SEMUA 15 BENTUK ARENA
  // -----------------------------------------------------------------------
  const archGroup = new THREE.Group();
  archGroup.name = 'ut3d_track_architecture';
  let archAttached = false;

  function disposeArchGroup() {
    while (archGroup.children.length) {
      const ch = archGroup.children[0];
      archGroup.remove(ch);
      if (typeof window.disposeObject3D === 'function') window.disposeObject3D(ch);
      else ch.traverse(o => {
        if (o.geometry) try { o.geometry.dispose(); } catch (e) {}
        if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { try { m.dispose(); } catch (e) {} });
      });
    }
  }

  function hasLowerRoadUnder(idx, x, z, y) {
    for (let j = 0; j < tilePositions.length; j += 2) {
      if (Math.abs(j - idx) < 6) continue;
      const o = tilePositions[j];
      if (o.y < y - 0.6 && Math.hypot(o.x - x, o.z - z) < 2.4) return true;
    }
    return false;
  }

  function buildTrackArchitecture(themeId) {
    if (typeof scene === 'undefined' || !scene) return;
    attachSceneBeforeRenderLock();
    if (!archAttached) { archAttached = true; scene.add(archGroup); }
    disposeArchGroup();

    if (currentBoardMode === 'klasik' || !Array.isArray(tilePositions) || tilePositions.length < 100) return;

    const spec = getTrackSpec(themeId);
    const sc = getLengthScale();
    const ySc = 1 + (boardLength - 100) * 0.0020;
    const pillarMat = new THREE.MeshStandardMaterial({ color: spec.pillar, roughness: 0.55, metalness: 0.25 });
    const accentMat = new THREE.MeshStandardMaterial({ color: spec.accent, emissive: spec.accent, emissiveIntensity: 0.35, roughness: 0.25, metalness: 0.55 });
    const padMat = new THREE.MeshStandardMaterial({ color: spec.pad, roughness: 0.78, flatShading: true });

    // Tiang penyangga jembatan otomatis (aman dari jalan di bawah)
    const stepPillar = Math.max(4, Math.floor(tilePositions.length / 26));
    for (let i = 3; i < tilePositions.length - 2; i += stepPillar) {
      const p = tilePositions[i];
      if (p.y < 1.25 || hasLowerRoadUnder(i, p.x, p.z, p.y)) continue;
      const colH = p.y + 0.45;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.32, colH, 8), pillarMat);
      col.position.set(p.x, (p.y - 0.16) - colH * 0.5, p.z);
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.28, 0.18, 8), accentMat);
      collar.position.set(p.x, p.y - 0.25, p.z);
      archGroup.add(col, collar);
    }

    const top = tilePositions[tilePositions.length - 1];
    if (spec.shape === 'figure8_flyover') {
      const bigRing = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.22, 12, 32), accentMat);
      bigRing.position.set(0.4 * sc, 4.05 * ySc + 0.85, -0.2 * sc);
      bigRing.rotation.y = Math.PI * 0.25;
      archGroup.add(bigRing);
    } else if (spec.shape === 'four_islands') {
      [
        { x: -8.0, z:  8.0, r: 5.3, h: 1.0 }, { x:  8.4, z:  7.8, r: 5.2, h: 1.1 },
        { x:  8.2, z: -7.6, r: 5.2, h: 1.6 }, { x: -7.8, z: -7.8, r: 5.5, h: 2.3 }
      ].forEach(isl => {
        const mound = new THREE.Mesh(new THREE.CylinderGeometry(isl.r * sc * 0.86, isl.r * sc, isl.h, 12), padMat);
        mound.position.set(isl.x * sc, isl.h * 0.5 - 0.65, isl.z * sc);
        archGroup.add(mound);
      });
    } else if (spec.shape === 'terraced_steps') {
      [{ z: 5.6, y: 1.15, w: 23.0 }, { z: 0.0, y: 2.15, w: 22.6 }, { z: -5.6, y: 3.20, w: 21.8 }, { z: -11.0, y: 4.35, w: 20.8 }].forEach(tr => {
        const wall = new THREE.Mesh(new THREE.BoxGeometry(tr.w * sc, tr.y * ySc, 1.5), padMat);
        wall.position.set(0, tr.y * ySc * 0.5 - 0.35, tr.z * sc);
        archGroup.add(wall);
      });
    } else if (spec.shape === 'saturn_orbit') {
      const planet = new THREE.Mesh(new THREE.SphereGeometry(2.0, 20, 16), padMat);
      planet.position.set(0, 2.2, 0);
      const sRing = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.16, 10, 32), accentMat);
      sRing.rotation.set(Math.PI / 2 - 0.35, 0.3, 0); sRing.position.set(0, 2.2, 0);
      archGroup.add(planet, sRing);
    } else {
      // Menara Puncak / Altar di bawah Kotak Finish untuk semua bentuk lainnya!
      const towerH = Math.max(2.0, top.y + 0.5);
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 2.35, towerH, 12), padMat);
      tower.position.set(top.x, (top.y - 0.16) - towerH * 0.5, top.z);
      const halo = new THREE.Mesh(new THREE.TorusGeometry(1.62, 0.14, 8, 26), accentMat);
      halo.rotation.x = Math.PI / 2; halo.position.set(top.x, top.y - 0.12, top.z);
      archGroup.add(tower, halo);
    }
  }

  // -----------------------------------------------------------------------
  // 7. UI PILIHAN PANJANG ARENA (100 / 125 / 150 / 175 / 200) & SYNC MABAR
  // -----------------------------------------------------------------------
  function syncMabarBoardLength(len) {
    try {
      if (window.Mabar && window.Mabar.mode === 'host' && typeof firebase !== 'undefined') {
        const code = document.getElementById('mabar-room-code-display')?.textContent?.trim();
        if (code && code.length >= 4) {
          firebase.database().ref(`rooms/${code}/boardLength`).set(len).catch(() => {});
        }
      }
    } catch (e) {}
  }

  function setBoardLength(len, silent = false) {
    const clean = VALID_LENGTHS.includes(Number(len)) ? Number(len) : 100;
    boardLength = clean;
    try { localStorage.setItem('ut3d_board_length', String(clean)); } catch (e) {}
    if (typeof applyTheme === 'function' && typeof currentThemeId !== 'undefined') {
      applyTheme(currentThemeId);
    }
    if (typeof renderSetupUI === 'function') renderSetupUI();
    if (typeof resetCameraView === 'function') resetCameraView();
    syncMabarBoardLength(clean);
    if (!silent && typeof showToast === 'function') {
      showToast(`📏 Panjang Lintasan: ${clean} Kotak (Zona 1 Dadu: ${clean - 9}–${clean})!`);
    }
  }
  window.setBoardLength = setBoardLength;

  function renderLengthSelectorUI() {
    const tabArena = document.getElementById('tab-arena');
    if (!tabArena) return;
    let card = document.getElementById('ut-board-length-card');
    if (!card) {
      card = document.createElement('div');
      card.id = 'ut-board-length-card';
      card.className = 'bg-white/95 border-2 border-emerald-200 rounded-2xl p-2.5 space-y-2 shadow-sm';
      card.innerHTML = `
        <div class="flex items-center justify-between gap-2">
          <span class="text-xs sm:text-sm font-black text-indigo-900">📏 Panjang Arena (Jumlah Kotak):</span>
          <span id="ut-length-badge" class="text-[11px] font-black bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-full">100 Kotak</span>
        </div>
        <div id="ut-length-btns" class="grid grid-cols-5 gap-1.5"></div>
      `;
      const hero = document.getElementById('arena-hero-card');
      if (hero && hero.parentElement === tabArena) tabArena.insertBefore(card, hero);
      else tabArena.prepend(card);
    }

    const badge = document.getElementById('ut-length-badge');
    if (badge) badge.textContent = `${boardLength} Kotak (1 Dadu: ${boardLength - 9}–${boardLength})`;

    const box = document.getElementById('ut-length-btns');
    if (box) {
      box.innerHTML = '';
      VALID_LENGTHS.forEach(len => {
        const active = boardLength === len;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `btn-juicy py-1.5 rounded-xl font-display font-bold text-xs sm:text-sm border-2 transition ${
          active ? 'bg-gradient-to-b from-emerald-500 to-teal-600 text-white border-white ring-2 ring-amber-300 scale-[1.04]'
                 : 'bg-slate-50 text-indigo-950 border-slate-200 hover:bg-white'
        }`;
        btn.textContent = String(len);
        btn.onclick = () => {
          if (typeof sfx !== 'undefined') sfx.playClick();
          setBoardLength(len, false);
        };
        box.appendChild(btn);
      });
    }
  }

  // Hook Mabar Guest otomatis mendengar perubahan panjang arena dari Host!
  let watchedGuestRoom = '';
  let guestLenRef = null;
  setInterval(() => {
    try {
      if (!window.Mabar || !window.Mabar.isActive() || typeof firebase === 'undefined') {
        if (guestLenRef) { guestLenRef.off(); guestLenRef = null; watchedGuestRoom = ''; }
        return;
      }
      const code = document.getElementById('mabar-room-code-display')?.textContent?.trim();
      if (!code || code.length < 4 || code === '-----') return;
      if (window.Mabar.mode === 'host') {
        if (watchedGuestRoom !== 'host_' + code) {
          watchedGuestRoom = 'host_' + code;
          syncMabarBoardLength(boardLength);
        }
      } else if (window.Mabar.mode === 'guest' && watchedGuestRoom !== code) {
        if (guestLenRef) guestLenRef.off();
        watchedGuestRoom = code;
        guestLenRef = firebase.database().ref(`rooms/${code}/boardLength`);
        guestLenRef.on('value', snap => {
          const val = Number(snap.val());
          if (VALID_LENGTHS.includes(val) && val !== boardLength) {
            setBoardLength(val, true);
          }
        });
      }
    } catch (e) {}
  }, 1000);

  if (typeof applyTheme === 'function') {
    const _origApplyThemeTrack = applyTheme;
    applyTheme = function (themeId) {
      _origApplyThemeTrack(themeId);
      buildTrackArchitecture(themeId);
    };
  }

  if (typeof updatePeekBar === 'function') {
    const _origPeekBar = updatePeekBar;
    updatePeekBar = function () {
      _origPeekBar();
      const descEl = document.getElementById('peek-arena-desc');
      const spec = getTrackSpec(currentThemeId);
      if (descEl) {
        const prefix = currentBoardMode === 'klasik' ? `🟩 ${boardLength} Kotak` : `${spec.label} • ${boardLength} Kotak`;
        descEl.textContent = `${prefix} • ${descEl.textContent}`;
      }
    };
  }

  if (typeof renderSetupUI === 'function') {
    const _origRenderSetupTrack = renderSetupUI;
    renderSetupUI = function () {
      _origRenderSetupTrack();
      renderLengthSelectorUI();
      const tagBox = document.getElementById('arena-hero-tags');
      const spec = getTrackSpec(currentThemeId);
      if (tagBox) {
        const lenPill = document.createElement('span');
        lenPill.className = 'bg-emerald-400 text-slate-950 border border-white text-[11px] font-black px-2.5 py-0.5 rounded-full';
        lenPill.textContent = `📏 ${boardLength} Kotak`;
        tagBox.prepend(lenPill);
        if (currentBoardMode !== 'klasik' && spec && !tagBox.textContent.includes(spec.label)) {
          const pill = document.createElement('span');
          pill.className = 'bg-amber-400/90 text-slate-950 border border-white text-[11px] font-black px-2.5 py-0.5 rounded-full';
          pill.textContent = spec.label;
          tagBox.prepend(pill);
        }
      }
    };
  }

  window.addEventListener('load', () => {
    setTimeout(() => {
      renderLengthSelectorUI();
      if (typeof applyTheme === 'function' && typeof currentThemeId !== 'undefined') {
        applyTheme(currentThemeId);
        if (typeof renderSetupUI === 'function') renderSetupUI();
      }
    }, 340);
  });
})();
