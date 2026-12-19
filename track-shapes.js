// =========================================================================
// TRACK-SHAPES.JS V4.3 — 15 ARENA (100 / 125 / 150 KOTAK) + ATLAS 1–150
// + ORNAMEN UTUH ALAMI (ANTI-PECAH HOKAGE/GARUDA/GEDUNG) + TEROWONGAN POV
// =========================================================================
(function applyAllInOneArenaMasterV43() {
  if (window.__UT3D_TRACK_SHAPES_V43_LOADED) return;
  window.__UT3D_TRACK_SHAPES_V43_LOADED = true;
  window.__UT3D_TRACK_SHAPES_V42_LOADED = true;
  window.__UT3D_TRACK_SHAPES_V4_LOADED = true;
  window.__UT3D_TRACK_SHAPES_V3_LOADED = true;
  window.__UT3D_TRACK_SHAPES_V2_LOADED = true;
  window.__UT3D_TRACK_SHAPES_LOADED = true;
  window.__UT3D_TUNNEL_POV_V3_LOADED = true;
  window.__UT3D_TUNNEL_POV_V2_LOADED = true;
  window.__UT3D_TUNNEL_POV_LOADED = true;

  const VALID_LENGTHS = [100, 125, 150];
  let boardLength = (() => {
    try {
      const saved = Number(localStorage.getItem('ut3d_board_length') || 100);
      if (VALID_LENGTHS.includes(saved)) return saved;
      return saved > 150 ? 150 : 100;
    } catch (e) { return 100; }
  })();

  function getMaxTile() { return boardLength; }
  function getSingleDieStart() { return boardLength - 9; }
  function getLengthScale() {
    if (boardLength <= 100) return 1.00;
    if (boardLength <= 125) return 1.09;
    return 1.18;
  }

  window.getMaxTile = getMaxTile;
  window.getSingleDieStart = getSingleDieStart;
  window.getBoardLengthScale = getLengthScale;

  // -----------------------------------------------------------------------
  // 1. 15 ARENA -> 15 BENTUK LINTASAN + PALET JALAN & KOTAK KHAS
  // -----------------------------------------------------------------------
  const ARENA_TRACK_MAP = {
    hotwheels_track: { shape: 'figure8_flyover', label: '♾️ Angka 8 Flyover',       pillar: 0x1d4ed8, accent: 0xfacc15, pad: 0x9a3412, roadStyle: 'hotwheels', under: 0x1e3a8a, tileA: '#1e293b', tileB: '#334155' },
    kota:            { shape: 'city_overpass',   label: '🌉 Jalan Layang Kota',     pillar: 0x334155, accent: 0x38bdf8, pad: 0x1e293b, roadStyle: 'asphalt',   under: 0x0f172a, tileA: '#1e293b', tileB: '#334155' },
    balap:           { shape: 'double_deck',     label: '🏟️ Sirkuit 2 Lantai',      pillar: 0x475569, accent: 0xef4444, pad: 0x1e293b, roadStyle: 'racing',    under: 0x111827, tileA: '#1f2937', tileB: '#374151' },
    naga:            { shape: 'spiral_peak',     label: '🌀 Spiral Puncak Naga',    pillar: 0x292524, accent: 0xf97316, pad: 0x1c1917, roadStyle: 'lava',      under: 0x1c1917, tileA: '#292524', tileB: '#44403c' },
    salju:           { shape: 'snowflake_hex',   label: '❄️ Kristal 6 Sudut',       pillar: 0x64748b, accent: 0x7dd3fc, pad: 0xe0f2fe, roadStyle: 'ice',       under: 0x334155, tileA: '#0f172a', tileB: '#1e3a8a' },
    konoha:          { shape: 'shuriken_vortex', label: '🍥 Pusaran Shuriken',      pillar: 0x78350f, accent: 0x4ade80, pad: 0x15803d, roadStyle: 'stone',     under: 0x3f2e21, tileA: '#292524', tileB: '#3f3f46' },
    bajak_laut:      { shape: 'four_islands',    label: '🏝️ Jembatan 4 Pulau',      pillar: 0x78350f, accent: 0xfacc15, pad: 0xd97706, roadStyle: 'wood',      under: 0x451a03, tileA: '#451a03', tileB: '#713f12' },
    pantai:          { shape: 'twin_bays',       label: '🌊 Teluk Ombak Kembar',    pillar: 0x92400e, accent: 0x38bdf8, pad: 0xfbbf24, roadStyle: 'sand',      under: 0x78350f, tileA: '#0369a1', tileB: '#0284c7' },
    bikinibottom:    { shape: 'starfish_track',  label: '⭐ Bintang Laut 5 Ujung',  pillar: 0x0e7490, accent: 0xf472b6, pad: 0xf59e0b, roadStyle: 'coral',     under: 0x0c4a6e, tileA: '#0f766e', tileB: '#0369a1' },
    laut:            { shape: 'nautilus_shell',  label: '🐚 Cangkang Nautilus',     pillar: 0x0369a1, accent: 0x22d3ee, pad: 0x0c4a6e, roadStyle: 'coral',     under: 0x082f49, tileA: '#0c4a6e', tileB: '#155e75' },
    nusantara:       { shape: 'terraced_steps',  label: '⛰️ Terasering Nusantara',  pillar: 0x78350f, accent: 0xfacc15, pad: 0x15803d, roadStyle: 'batik',     under: 0x451a03, tileA: '#14532d', tileB: '#166534' },
    purba:           { shape: 'volcano_crater',  label: '🌋 Kawah Gunung Purba',    pillar: 0x44403c, accent: 0xf97316, pad: 0x365314, roadStyle: 'lava',      under: 0x292524, tileA: '#3f3f46', tileB: '#52525b' },
    permen:          { shape: 'candy_heart',     label: '🩷 Hati & Lolipop Manis',  pillar: 0xec4899, accent: 0xfde047, pad: 0xf9a8d4, roadStyle: 'candy',     under: 0x9d174d, tileA: '#be185d', tileB: '#db2777' },
    taman:           { shape: 'petal_orbit',     label: '🍀 Kelopak 5 Bunga',       pillar: 0x16a34a, accent: 0xf472b6, pad: 0x4ade80, roadStyle: 'garden',    under: 0x14532d, tileA: '#166534', tileB: '#15803d' },
    angkasa:         { shape: 'saturn_orbit',    label: '🪐 Orbit Cincin Saturnus', pillar: 0x312e81, accent: 0x22d3ee, pad: 0x1e1b4b, roadStyle: 'neon',      under: 0x0f172a, tileA: '#1e1b4b', tileB: '#312e81' }
  };

  function getTrackSpec(themeId) {
    const tid = themeId || (typeof currentThemeId !== 'undefined' ? currentThemeId : 'kota');
    return ARENA_TRACK_MAP[tid] || ARENA_TRACK_MAP.nusantara;
  }

  // -----------------------------------------------------------------------
  // 2. 15 KURVA LINTASAN 3D (SEMUA Y >= 0.72, KEMIRINGAN HALUS & ANTI-TUMPUK)
  // -----------------------------------------------------------------------
  function buildRawControlPoints(shape) {
    const pts = [];

    if (shape === 'figure8_flyover') {
      return [
        [-10.4, 0.72,  9.4], [ -3.6, 0.72, 10.4], [  3.8, 0.74, 10.2], [ 10.0, 0.85,  8.4],
        [ 11.8, 0.96,  3.2], [ 10.8, 0.98, -2.0], [  5.4, 0.80, -2.2], [  0.2, 0.72, -0.2],
        [ -4.8, 0.82,  2.4], [-10.0, 1.05,  4.4], [-11.8, 1.38,  0.4], [-11.0, 1.78, -5.4],
        [ -7.2, 2.20, -9.6], [ -0.8, 2.55,-10.6], [  5.8, 2.95,-10.0], [ 10.8, 3.55, -7.4],
        [  7.4, 4.15, -5.2], [  0.2, 4.45, -0.2], [ -5.2, 4.10,  5.0], [ -0.6, 3.90,  7.0],
        [  5.4, 4.00,  6.2], [  8.0, 4.35,  2.2], [  4.0, 4.85,  2.0]
      ].map(p => new THREE.Vector3(p[0], p[1], p[2]));
    }

    if (shape === 'city_overpass') {
      return [
        [-10.4, 0.72,  9.8], [ -3.4, 0.72,  9.8], [  3.6, 0.72,  9.8], [ 10.4, 0.72,  9.8],
        [ 10.4, 0.80,  4.4], [ 10.4, 0.88, -0.6], [ 10.4, 0.98, -5.6], [ 10.4, 1.08, -9.8],
        [  4.0, 1.22, -9.8], [ -2.2, 1.38, -9.8], [ -8.6, 1.55, -9.8], [-10.4, 1.78, -6.2],
        [-10.4, 2.02, -1.2], [-10.4, 2.30,  3.8], [ -5.8, 2.68,  5.2], [ -0.4, 3.20,  5.2],
        [  5.6, 3.78,  5.2], [  6.2, 4.25,  0.0], [  6.2, 4.60, -5.2], [  0.4, 4.85, -5.2],
        [ -5.8, 5.05, -5.2], [ -5.8, 5.25, -0.2], [  0.0, 5.60, -0.2]
      ].map(p => new THREE.Vector3(p[0], p[1], p[2]));
    }

    if (shape === 'double_deck') {
      for (let i = 0; i <= 25; i++) {
        const u = i / 25, ang = 0.68 * Math.PI - u * 1.62 * Math.PI;
        const c = Math.cos(ang), s = Math.sin(ang);
        pts.push(new THREE.Vector3(
          Math.sign(c) * Math.pow(Math.abs(c), 0.84) * 12.2,
          0.74 + 0.25 * Math.pow(Math.sin(u * Math.PI * 2), 2) + u * 0.45,
          Math.sign(s) * Math.pow(Math.abs(s), 0.84) * 10.8
        ));
      }
      for (let i = 1; i <= 33; i++) {
        const u = i / 33, ang = (0.68 - 1.62) * Math.PI - u * 2.80 * Math.PI;
        let rx, rz, y;
        if (u < 0.18) {
          const tt = u / 0.18; rx = 12.2 * (1 - tt) + 7.4 * tt; rz = 10.8 * (1 - tt) + 6.4 * tt; y = 1.19 + 2.75 * tt;
        } else if (u < 0.68) {
          const tt = (u - 0.18) / 0.50; rx = 7.4 - 0.5 * tt; rz = 6.4 - 0.5 * tt; y = 3.94 + 0.85 * tt + Math.sin(tt * Math.PI * 2) * 0.16;
        } else {
          const tt = (u - 0.68) / 0.32; rx = 6.9 * (1 - tt) + 2.4 * tt; rz = 5.9 * (1 - tt) + 2.0 * tt; y = 4.79 + 0.90 * tt;
        }
        const c = Math.cos(ang), s = Math.sin(ang);
        pts.push(new THREE.Vector3(Math.sign(c) * Math.pow(Math.abs(c), 0.84) * rx, y, Math.sign(s) * Math.pow(Math.abs(s), 0.84) * rz));
      }
      return pts;
    }

    if (shape === 'spiral_peak') {
      for (let i = 0; i <= 45; i++) {
        const u = i / 45, ang = 0.65 * Math.PI - u * 3.10 * Math.PI * 2, r = 12.2 - u * 10.6;
        pts.push(new THREE.Vector3(Math.cos(ang) * r, 0.72 + 5.2 * Math.pow(u, 1.10) + Math.sin(u * Math.PI * 6) * 0.12, Math.sin(ang) * r * 0.92));
      }
      return pts;
    }

    if (shape === 'snowflake_hex') {
      for (let i = 0; i <= 48; i++) {
        const u = i / 48, ang = 0.5 * Math.PI - u * 2.95 * Math.PI * 2;
        const r = (12.0 - u * 10.4) * (1 + 0.10 * Math.cos(6 * ang));
        const y = 0.90 + 4.9 * u + 0.12 * Math.cos(6 * ang) * (1 - u * 0.5);
        pts.push(new THREE.Vector3(Math.cos(ang) * r, y, Math.sin(ang) * r * 0.94));
      }
      return pts;
    }

    if (shape === 'shuriken_vortex') {
      for (let i = 0; i <= 64; i++) {
        const u = i / 64;
        let ang, r, y;
        if (u <= 0.64) {
          const uu = u / 0.64, blade = Math.sin(uu * 4.0 * Math.PI * 2);
          ang = 0.72 * Math.PI - uu * 0.88 * Math.PI * 2; r = 11.6 + 2.2 * blade; y = 0.88 + 1.35 * uu + 0.20 * blade;
        } else if (u <= 0.74) {
          const tt = (u - 0.64) / 0.10;
          ang = (0.72 - 1.76) * Math.PI - tt * 0.14 * Math.PI * 2; r = 11.6 * (1 - tt) + 6.5 * tt; y = 2.23 + 1.65 * tt;
        } else {
          const tt = (u - 0.74) / 0.26;
          ang = (0.72 - 2.04) * Math.PI - tt * 1.50 * Math.PI * 2; r = 6.5 * (1 - tt) + 1.6 * tt; y = 3.88 + 1.65 * tt;
        }
        pts.push(new THREE.Vector3(Math.cos(ang) * r, y, Math.sin(ang) * r * 0.94));
      }
      return pts;
    }

    if (shape === 'four_islands') {
      return [
        [-11.6, 0.76,  9.8], [ -6.2, 0.78, 10.8], [ -2.6, 0.84,  7.4], [ -6.4, 0.94,  3.8], [-11.0, 1.04,  4.8], [-10.4, 1.24,  1.2],
        [ -2.4, 2.25,  1.4], [  3.0, 1.28,  3.2], [  3.6, 0.96,  8.8], [  8.6, 0.92, 10.8], [ 11.8, 1.04,  7.0], [ 10.6, 1.28,  2.4],
        [ 11.2, 2.35, -1.8], [ 11.6, 1.56, -6.8], [  8.8, 1.50,-11.0], [  3.2, 1.60,-10.6], [  2.8, 1.84, -6.2], [  6.6, 2.12, -2.0],
        [ -0.4, 3.15, -2.0], [ -6.6, 2.30, -2.0], [-11.4, 2.46, -3.6], [-11.8, 2.95, -8.6], [ -7.6, 3.55,-11.0], [ -2.2, 4.15, -9.8], [ -3.0, 4.75, -6.0]
      ].map(p => new THREE.Vector3(p[0], p[1], p[2]));
    }

    if (shape === 'twin_bays') {
      const bayRows = [
        { z:  9.8, y: 0.72, x0: -10.6, x1:  10.6, amp:  1.15 },
        { z:  4.9, y: 1.50, x0:  10.6, x1: -10.6, amp: -1.15 },
        { z:  0.0, y: 2.40, x0: -10.4, x1:  10.4, amp:  1.15 },
        { z: -4.9, y: 3.40, x0:  10.2, x1: -10.2, amp: -1.15 },
        { z: -9.8, y: 4.50, x0:  -9.8, x1:   9.8, amp:  1.00 }
      ];
      bayRows.forEach((row, idx) => {
        for (let k = 0; k <= 7; k++) {
          const u = k / 7, x = row.x0 + (row.x1 - row.x0) * u;
          pts.push(new THREE.Vector3(x, row.y + u * 0.35 + Math.sin(u * Math.PI) * 0.22, row.z + Math.sin(u * Math.PI * 2) * row.amp));
        }
        if (idx < bayRows.length - 1) {
          const nr = bayRows[idx + 1];
          pts.push(new THREE.Vector3(row.x1 + (row.x1 > 0 ? 1.1 : -1.1), (row.y + 0.35 + nr.y) * 0.5 + 0.18, (row.z + nr.z) * 0.5));
        }
      });
      return pts;
    }

    if (shape === 'starfish_track') {
      for (let i = 0; i <= 65; i++) {
        const u = i / 65;
        let ang, r, y;
        if (u <= 0.66) {
          const uu = u / 0.66, star = Math.pow(Math.abs(Math.cos(uu * 2.5 * Math.PI * 2)), 1.35);
          ang = 0.5 * Math.PI - uu * 0.88 * Math.PI * 2; r = 10.0 + 3.8 * star; y = 0.76 + 1.25 * uu + 0.30 * star;
        } else if (u <= 0.75) {
          const tt = (u - 0.66) / 0.09;
          ang = (0.5 - 1.76) * Math.PI - tt * 0.16 * Math.PI * 2; r = 10.4 * (1 - tt) + 6.2 * tt; y = 2.01 + 1.90 * tt;
        } else {
          const tt = (u - 0.75) / 0.25;
          ang = (0.5 - 2.08) * Math.PI - tt * 1.42 * Math.PI * 2; r = 6.2 * (1 - tt) + 1.6 * tt; y = 3.91 + 1.60 * tt;
        }
        pts.push(new THREE.Vector3(Math.cos(ang) * r, y, Math.sin(ang) * r * 0.95));
      }
      return pts;
    }

    if (shape === 'nautilus_shell') {
      for (let i = 0; i <= 45; i++) {
        const u = i / 45, ang = -0.35 * Math.PI + u * 3.10 * Math.PI * 2;
        const r = 12.2 * Math.pow(1 - u * 0.87, 0.92);
        pts.push(new THREE.Vector3(Math.cos(ang) * r + (1 - u) * 0.5, 0.75 + 5.0 * u + Math.sin(u * Math.PI * 5) * 0.20, Math.sin(ang) * r * 0.90));
      }
      return pts;
    }

    if (shape === 'volcano_crater') {
      for (let i = 0; i <= 47; i++) {
        const u = i / 47, ang = 0.85 * Math.PI + u * 3.00 * Math.PI * 2, r = 12.4 - u * 8.8;
        pts.push(new THREE.Vector3(Math.cos(ang) * r, 0.74 + 5.4 * Math.pow(u, 1.24) + Math.sin(u * Math.PI * 8) * 0.12, Math.sin(ang) * r * 0.92));
      }
      return pts;
    }

    if (shape === 'candy_heart') {
      return [
        [  0.0, 0.74,  11.6], [ -5.8, 0.80,   9.4], [-10.9, 0.92,   4.7], [-12.8, 1.06,  -1.7],
        [-11.1, 1.24,  -7.9], [ -5.8, 1.40, -11.1], [  0.0, 1.56,  -7.5], [  5.8, 1.74, -11.1],
        [ 11.1, 1.96,  -7.9], [ 12.8, 2.22,  -1.7], [ 10.9, 2.55,   4.7], [  6.6, 2.95,   7.9],
        [  2.2, 3.38,   6.2], [ -3.8, 3.70,   4.1], [ -7.7, 3.98,  -0.4], [ -6.4, 4.22,  -5.1],
        [ -1.1, 4.42,  -4.1], [  3.8, 4.65,  -5.6], [  7.0, 4.90,  -1.3], [  4.3, 5.15,   2.4],
        [  0.0, 5.50,   0.4]
      ].map(p => new THREE.Vector3(p[0], p[1], p[2]));
    }

    if (shape === 'petal_orbit') {
      for (let i = 0; i <= 71; i++) {
        const u = i / 71;
        let ang, r, y;
        if (u <= 0.62) {
          const uu = u / 0.62, petal = Math.sin(uu * 5.0 * Math.PI * 2);
          ang = 0.62 * Math.PI - uu * 0.88 * Math.PI * 2; r = 11.4 + 2.2 * petal; y = 0.86 + 1.15 * uu + 0.18 * petal;
        } else if (u <= 0.72) {
          const tt = (u - 0.62) / 0.10;
          ang = (0.62 - 1.76) * Math.PI - tt * 0.14 * Math.PI * 2; r = 11.4 * (1 - tt) + 6.5 * tt; y = 2.01 + 1.85 * tt;
        } else {
          const tt = (u - 0.72) / 0.28;
          ang = (0.62 - 2.04) * Math.PI - tt * 1.52 * Math.PI * 2;
          r = 6.5 * (1 - tt) + 1.6 * tt + 0.25 * Math.sin(tt * 4.0 * Math.PI * 2) * (1 - tt);
          y = 3.86 + 1.65 * tt;
        }
        pts.push(new THREE.Vector3(Math.cos(ang) * r, y, Math.sin(ang) * r * 0.92));
      }
      return pts;
    }

    if (shape === 'saturn_orbit') {
      const ca = Math.cos(0.45), sa = Math.sin(0.45);
      for (let i = 0; i <= 27; i++) {
        const u = i / 27, ang = 0.72 * Math.PI - u * 1.60 * Math.PI;
        const x0 = Math.cos(ang) * 13.6, z0 = Math.sin(ang) * 10.4;
        pts.push(new THREE.Vector3(x0 * ca - z0 * sa, 0.76 + 0.22 * Math.sin(u * Math.PI * 2) + u * 0.45, x0 * sa + z0 * ca));
      }
      for (let i = 1; i <= 37; i++) {
        const u = i / 37, ang = (0.72 - 1.60) * Math.PI - u * 3.25 * Math.PI;
        let rx, rz, y;
        if (u < 0.16) {
          const tt = u / 0.16; rx = 13.6 * (1 - tt) + 8.8 * tt; rz = 10.4 * (1 - tt) + 7.2 * tt; y = 1.21 + 2.75 * tt;
        } else {
          const tt = (u - 0.16) / 0.84; rx = 8.8 * (1 - tt * 0.80); rz = 7.2 * (1 - tt * 0.78); y = 3.96 + 1.65 * tt;
        }
        const x0 = Math.cos(ang) * rx, z0 = Math.sin(ang) * rz;
        pts.push(new THREE.Vector3(x0 * ca - z0 * sa, y, x0 * sa + z0 * ca));
      }
      return pts;
    }

    // Default: terraced_steps (Arena Nusantara)
    const rows = [
      { z:  9.8, y: 0.72, x0: -10.8, x1:  10.8 },
      { z:  4.9, y: 1.60, x0:  10.8, x1: -10.8 },
      { z:  0.0, y: 2.58, x0: -10.6, x1:  10.6 },
      { z: -4.9, y: 3.60, x0:  10.2, x1: -10.2 },
      { z: -9.8, y: 4.72, x0:  -9.8, x1:   9.8 }
    ];
    rows.forEach((row, idx) => {
      for (let k = 0; k <= 6; k++) {
        const u = k / 6, x = row.x0 + (row.x1 - row.x0) * u;
        pts.push(new THREE.Vector3(x, row.y + u * 0.36 + Math.sin(u * Math.PI) * 0.15, row.z + Math.sin(u * Math.PI) * (idx % 2 === 0 ? 0.85 : -0.85)));
      }
      if (idx < rows.length - 1) {
        const nr = rows[idx + 1];
        pts.push(new THREE.Vector3(row.x1 + (row.x1 > 0 ? 1.3 : -1.3), (row.y + 0.36 + nr.y) * 0.5, (row.z + nr.z) * 0.5));
      }
    });
    return pts;
  }

  function buildScaledControlPoints(shape) {
    const raw = buildRawControlPoints(shape);
    const sc = getLengthScale();
    const ySc = 1 + (boardLength - 100) * 0.0014;
    return raw.map(v => new THREE.Vector3(v.x * sc, v.y * ySc, v.z * sc));
  }

  // -----------------------------------------------------------------------
  // 3. PEMBANGUN PAPAN ULTRA-RINGAN (1 TEXTURE ATLAS + 1 MESH KOTAK 1–150)
  // -----------------------------------------------------------------------
  const roadTexCache = new Map();
  let lastAtlasTex = null;

  function getThemedRoadTexture(styleKey) {
    if (roadTexCache.has(styleKey)) return roadTexCache.get(styleKey);
    const c = document.createElement('canvas'); c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');

    if (styleKey === 'hotwheels') {
      ctx.fillStyle = '#ea580c'; ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = '#f97316'; ctx.fillRect(22, 0, 212, 256);
      ctx.fillStyle = '#38bdf8'; ctx.fillRect(10, 0, 14, 256); ctx.fillRect(232, 0, 14, 256);
      ctx.strokeStyle = 'rgba(254,240,138,0.65)'; ctx.lineWidth = 10;
      for (let y = 32; y < 256; y += 64) { ctx.beginPath(); ctx.moveTo(86, y + 20); ctx.lineTo(128, y - 10); ctx.lineTo(170, y + 20); ctx.stroke(); }
    } else if (styleKey === 'racing') {
      ctx.fillStyle = '#1f2937'; ctx.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 256; y += 32) {
        ctx.fillStyle = (y / 32) % 2 === 0 ? '#ef4444' : '#ffffff';
        ctx.fillRect(0, y, 22, 32); ctx.fillRect(234, y, 22, 32);
      }
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      for (let y = 14; y < 256; y += 64) ctx.fillRect(123, y, 10, 34);
    } else if (styleKey === 'wood') {
      ctx.fillStyle = '#78350f'; ctx.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 256; y += 32) { ctx.fillStyle = (y / 32) % 2 === 0 ? '#92400e' : '#b45309'; ctx.fillRect(14, y + 2, 228, 28); }
      ctx.fillStyle = '#facc15'; ctx.fillRect(0, 0, 14, 256); ctx.fillRect(242, 0, 14, 256);
    } else if (styleKey === 'candy') {
      const grad = ctx.createLinearGradient(0, 0, 256, 0);
      grad.addColorStop(0, '#f472b6'); grad.addColorStop(0.5, '#fbcfe8'); grad.addColorStop(1, '#f472b6');
      ctx.fillStyle = grad; ctx.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 256; y += 32) { ctx.fillStyle = (y / 32) % 2 === 0 ? '#ffffff' : '#ec4899'; ctx.fillRect(0, y, 20, 32); ctx.fillRect(236, y, 20, 32); }
    } else if (styleKey === 'ice') {
      const grad = ctx.createLinearGradient(0, 0, 256, 0);
      grad.addColorStop(0, '#0284c7'); grad.addColorStop(0.5, '#bae6fd'); grad.addColorStop(1, '#0284c7');
      ctx.fillStyle = grad; ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 6;
      for (let y = 0; y < 256; y += 64) { ctx.beginPath(); ctx.moveTo(20, y); ctx.lineTo(236, y + 32); ctx.stroke(); }
    } else if (styleKey === 'lava') {
      ctx.fillStyle = '#292524'; ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = '#f97316'; ctx.fillRect(0, 0, 16, 256); ctx.fillRect(240, 0, 16, 256);
    } else if (styleKey === 'neon') {
      ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = '#22d3ee'; ctx.fillRect(0, 0, 16, 256); ctx.fillRect(240, 0, 16, 256);
      ctx.fillStyle = '#a855f7'; ctx.fillRect(124, 0, 8, 256);
    } else if (styleKey === 'batik' || styleKey === 'garden') {
      ctx.fillStyle = styleKey === 'batik' ? '#78350f' : '#15803d'; ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = styleKey === 'batik' ? '#facc15' : '#86efac';
      ctx.fillRect(0, 0, 18, 256); ctx.fillRect(238, 0, 18, 256);
    } else if (styleKey === 'sand' || styleKey === 'coral') {
      ctx.fillStyle = styleKey === 'sand' ? '#fde68a' : '#0ea5e9'; ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = styleKey === 'sand' ? '#38bdf8' : '#f472b6';
      ctx.fillRect(0, 0, 16, 256); ctx.fillRect(240, 0, 16, 256);
    } else {
      ctx.fillStyle = '#334155'; ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = '#38bdf8'; ctx.fillRect(0, 0, 14, 256); ctx.fillRect(242, 0, 14, 256);
      ctx.fillStyle = '#facc15';
      for (let y = 16; y < 256; y += 64) ctx.fillRect(123, y, 10, 32);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 4; tex.userData = { _keepAlive: true };
    roadTexCache.set(styleKey, tex);
    return tex;
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function buildTileAtlasTexture(maxT, spec) {
    if (lastAtlasTex) { try { lastAtlasTex.dispose(); } catch (e) {} lastAtlasTex = null; }
    const GRID = 16, CELL = 128, SIZE = GRID * CELL;
    const c = document.createElement('canvas'); c.width = SIZE; c.height = SIZE;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, SIZE, SIZE);
    const sdStart = getSingleDieStart();

    for (let i = 0; i < maxT; i++) {
      const num = i + 1;
      const col = i % GRID, row = Math.floor(i / GRID);
      const ox = col * CELL, oy = row * CELL;
      const actType = (typeof actionTiles !== 'undefined' && actionTiles && actionTiles[num]) ? actionTiles[num].type : '';
      const badgeKind = (typeof LADDER_MAP !== 'undefined' && LADDER_MAP && LADDER_MAP[num])
        ? 'ladder'
        : ((typeof SNAKE_MAP !== 'undefined' && SNAKE_MAP && SNAKE_MAP[num]) ? 'snake' : '');

      const isStart = num === 1, isFinish = num === maxT;
      const isOneDie = num >= sdStart && num < maxT;
      const isMilestone = !isStart && !isFinish && !isOneDie && (num % 25 === 0);

      const bg = isStart ? '#16a34a'
        : isFinish ? '#facc15'
        : actType === 'turbo' ? '#0284c7'
        : actType === 'trap' ? '#7e22ce'
        : isOneDie ? '#fef08a'
        : isMilestone ? '#f59e0b'
        : (num % 2 === 0 ? spec.tileA : spec.tileB);

      drawRoundedRect(ctx, ox + 7, oy + 7, CELL - 14, CELL - 14, 18);
      ctx.fillStyle = bg; ctx.fill();
      ctx.strokeStyle = isFinish ? '#dc2626' : isOneDie ? '#ea580c' : badgeKind === 'ladder' ? '#4ade80' : badgeKind === 'snake' ? '#fb7185' : '#ffffff';
      ctx.lineWidth = (isFinish || isOneDie || badgeKind) ? 8 : 5;
      ctx.stroke();

      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const cx = ox + CELL * 0.5;
      if (isStart) {
        ctx.fillStyle = '#ffffff'; ctx.font = '900 22px Nunito, sans-serif'; ctx.fillText('START', cx, oy + 40);
        ctx.font = '900 42px Fredoka, sans-serif'; ctx.fillText('1', cx, oy + 84);
      } else if (isFinish) {
        ctx.fillStyle = '#991b1b'; ctx.font = '900 20px Nunito, sans-serif'; ctx.fillText('FINISH', cx, oy + 38);
        ctx.font = '900 38px Fredoka, sans-serif'; ctx.fillText(String(maxT), cx, oy + 82);
      } else {
        ctx.fillStyle = (isOneDie || isMilestone) ? '#7c2d12' : '#ffffff';
        const hasSub = isOneDie || actType || badgeKind;
        ctx.font = num >= 100 ? '900 40px Fredoka, sans-serif' : '900 48px Fredoka, sans-serif';
        ctx.fillText(String(num), cx, oy + (hasSub ? 52 : 66));
        if (isOneDie) { ctx.fillStyle = '#dc2626'; ctx.font = '900 18px Nunito, sans-serif'; ctx.fillText('1 DADU', cx, oy + 98); }
        else if (actType === 'turbo') { ctx.fillStyle = '#fef08a'; ctx.font = '900 19px Nunito, sans-serif'; ctx.fillText('⚡ +4', cx, oy + 98); }
        else if (actType === 'trap') { ctx.fillStyle = '#fbcfe8'; ctx.font = '900 19px Nunito, sans-serif'; ctx.fillText('🌀 -3', cx, oy + 98); }
        else if (badgeKind === 'ladder') { ctx.fillStyle = '#86efac'; ctx.font = '900 18px Nunito, sans-serif'; ctx.fillText('▲ NAIK', cx, oy + 98); }
        else if (badgeKind === 'snake') { ctx.fillStyle = '#fda4af'; ctx.font = '900 18px Nunito, sans-serif'; ctx.fillText('▼ AWAS', cx, oy + 98); }
      }
    }

    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 4; tex.needsUpdate = true;
    lastAtlasTex = tex;
    return tex;
  }

  function buildMergedTilesMesh(maxT, tileSz, atlasTex) {
    const GRID = 16, h = tileSz * 0.5, inset = 2 / 2048;
    const positions = [], normals = [], uvs = [], indices = [];
    const worldUp = new THREE.Vector3(0, 1, 0), fwd = new THREE.Vector3(), right = new THREE.Vector3(), upN = new THREE.Vector3();
    const isClassic = currentBoardMode === 'klasik';

    for (let i = 0; i < maxT; i++) {
      const p = tilePositions[i];
      if (isClassic) {
        fwd.set(0, 0, -1); right.set(1, 0, 0); upN.set(0, 1, 0);
      } else if (typeof currentPathCurve !== 'undefined' && currentPathCurve) {
        fwd.copy(currentPathCurve.getTangentAt(i / Math.max(1, maxT - 1))).normalize();
        right.crossVectors(fwd, worldUp);
        if (right.lengthSq() < 0.0001) right.set(1, 0, 0); else right.normalize();
        upN.crossVectors(right, fwd).normalize();
      } else {
        fwd.set(0, 0, 1); right.set(-1, 0, 0); upN.set(0, 1, 0);
      }

      const cx = p.x + upN.x * 0.045, cy = p.y + upN.y * 0.045, cz = p.z + upN.z * 0.045;
      positions.push(
        cx - right.x * h - fwd.x * h, cy - right.y * h - fwd.y * h, cz - right.z * h - fwd.z * h,
        cx + right.x * h - fwd.x * h, cy + right.y * h - fwd.y * h, cz + right.z * h - fwd.z * h,
        cx + right.x * h + fwd.x * h, cy + right.y * h + fwd.y * h, cz + right.z * h + fwd.z * h,
        cx - right.x * h + fwd.x * h, cy - right.y * h + fwd.y * h, cz - right.z * h + fwd.z * h
      );
      for (let k = 0; k < 4; k++) normals.push(upN.x, upN.y, upN.z);

      const col = i % GRID, row = Math.floor(i / GRID);
      const u0 = col / GRID + inset, u1 = (col + 1) / GRID - inset;
      const vTop = 1 - (row / GRID) - inset, vBot = 1 - ((row + 1) / GRID) + inset;
      uvs.push(u0, vBot, u1, vBot, u1, vTop, u0, vTop);
      const b = i * 4;
      indices.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);

    const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({
      map: atlasTex, transparent: true, alphaTest: 0.15,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2
    }));
    mesh.receiveShadow = true; mesh.renderOrder = 3;
    return mesh;
  }

  function buildFastThickRoadAndCurbs(curve, halfW, thickness, samples, topMat, underMat, curbMat) {
    const topPos = [], topUv = [], topIdx = [], underPos = [], underIdx = [], curbPos = [], curbIdx = [];
    const up = new THREE.Vector3(0, 1, 0), right = new THREE.Vector3();
    const repeatLen = Math.max(24, Math.round(curve.getLength() / 2.6));

    for (let i = 0; i <= samples; i++) {
      const u = i / samples, pt = curve.getPointAt(u), tan = curve.getTangentAt(u); tan.y = 0;
      if (tan.lengthSq() < 0.0001) tan.set(0, 0, 1); else tan.normalize();
      right.crossVectors(tan, up).normalize();

      const lx = pt.x - right.x * halfW, lz = pt.z - right.z * halfW;
      const rx = pt.x + right.x * halfW, rz = pt.z + right.z * halfW;
      const yTop = pt.y - 0.06, yBot = yTop - thickness;

      topPos.push(lx, yTop, lz, rx, yTop, rz);
      topUv.push(0, u * repeatLen, 1, u * repeatLen);

      const inW = halfW * 0.85;
      underPos.push(lx, yTop, lz, pt.x - right.x * inW, yBot, pt.z - right.z * inW, pt.x + right.x * inW, yBot, pt.z + right.z * inW, rx, yTop, rz);

      const cOut = halfW + 0.13, yCurb = yTop + 0.09;
      curbPos.push(lx, yTop, lz, pt.x - right.x * cOut, yCurb, pt.z - right.z * cOut, rx, yTop, rz, pt.x + right.x * cOut, yCurb, pt.z + right.z * cOut);

      if (i < samples) {
        const b = i * 2; topIdx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
        const u0 = i * 4, u1 = (i + 1) * 4;
        for (let s = 0; s < 3; s++) underIdx.push(u0 + s, u1 + s, u0 + s + 1, u0 + s + 1, u1 + s, u1 + s + 1);
        curbIdx.push(u0, u0 + 1, u1, u0 + 1, u1 + 1, u1, u0 + 2, u1 + 2, u0 + 3, u0 + 3, u1 + 2, u1 + 3);
      }
    }

    const gTop = new THREE.BufferGeometry();
    gTop.setAttribute('position', new THREE.Float32BufferAttribute(topPos, 3));
    gTop.setAttribute('uv', new THREE.Float32BufferAttribute(topUv, 2));
    gTop.setIndex(topIdx); gTop.computeVertexNormals();
    const mTop = new THREE.Mesh(gTop, topMat); mTop.receiveShadow = true;

    const gUnder = new THREE.BufferGeometry();
    gUnder.setAttribute('position', new THREE.Float32BufferAttribute(underPos, 3));
    gUnder.setIndex(underIdx); gUnder.computeVertexNormals();

    const gCurb = new THREE.BufferGeometry();
    gCurb.setAttribute('position', new THREE.Float32BufferAttribute(curbPos, 3));
    gCurb.setIndex(curbIdx); gCurb.computeVertexNormals();

    return [mTop, new THREE.Mesh(gUnder, underMat), new THREE.Mesh(gCurb, curbMat)];
  }

  function buildUltraFastBoard3D(th) {
    if (typeof boardGroup === 'undefined' || !boardGroup || !Array.isArray(tilePositions) || !tilePositions.length) return;
    safeDisposeGroup(boardGroup);

    const maxT = tilePositions.length;
    const spec = getTrackSpec(th && th.id);
    const tileSz = maxT <= 100 ? 1.04 : (maxT <= 125 ? 0.96 : 0.90);

    if (currentBoardMode === 'klasik') {
      let minX = 999, maxX = -999, minZ = 999, maxZ = -999;
      tilePositions.forEach(p => { if (p.x < minX) minX = p.x; if (p.x > maxX) maxX = p.x; if (p.z < minZ) minZ = p.z; if (p.z > maxZ) maxZ = p.z; });
      const base = new THREE.Mesh(new THREE.BoxGeometry((maxX - minX) + 2.8, 0.46, (maxZ - minZ) + 2.8), new THREE.MeshLambertMaterial({ color: spec.pad }));
      base.position.set((minX + maxX) * 0.5, 0.10, (minZ + maxZ) * 0.5); base.receiveShadow = true;
      boardGroup.add(base);
    } else if (typeof currentPathCurve !== 'undefined' && currentPathCurve) {
      const topMat = new THREE.MeshLambertMaterial({ map: getThemedRoadTexture(spec.roadStyle), side: THREE.DoubleSide });
      const underMat = new THREE.MeshLambertMaterial({ color: spec.under, side: THREE.DoubleSide });
      const curbMat = new THREE.MeshBasicMaterial({ color: spec.accent, side: THREE.DoubleSide });
      const segs = Math.min(260, Math.max(160, Math.round(maxT * 1.75)));
      const [mTop, mUnder, mCurb] = buildFastThickRoadAndCurbs(currentPathCurve, tileSz * 0.88, 0.28, segs, topMat, underMat, curbMat);
      boardGroup.add(mTop, mUnder, mCurb);
    }

    boardGroup.add(buildMergedTilesMesh(maxT, tileSz, buildTileAtlasTexture(maxT, spec)));
  }

  // -----------------------------------------------------------------------
  // 4. OVERRIDE PATH, BOARD, POSISI KOTAK & KUNCI PIALA DI KOTAK FINISH
  // -----------------------------------------------------------------------
  if (typeof buildPathLayout === 'function') {
    const _origBuildPath = buildPathLayout;
    buildPathLayout = function (themeId) {
      const maxT = getMaxTile();
      if (currentBoardMode === 'klasik') {
        if (maxT === 100) return _origBuildPath(themeId);
        const cols = maxT === 125 ? 13 : 15, rows = Math.ceil(maxT / cols), step = 1.48, pts = [];
        for (let i = 0; i < maxT; i++) {
          const r = Math.floor(i / cols), cRaw = i % cols, c = (r % 2 === 0) ? cRaw : (cols - 1 - cRaw);
          pts.push(new THREE.Vector3((c - (cols - 1) * 0.5) * step, 0.42, ((rows - 1) * 0.5 - r) * step));
        }
        tilePositions = pts;
        currentPathCurve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.2);
        return;
      }
      const spec = getTrackSpec(themeId);
      currentPathCurve = new THREE.CatmullRomCurve3(buildScaledControlPoints(spec.shape), false, 'centripetal', 0.45);
      tilePositions = currentPathCurve.getSpacedPoints(maxT - 1);
    };
  }

  if (typeof buildBoard === 'function') {
    const _origBuildBoard = buildBoard;
    buildBoard = function (th) {
      if (currentBoardMode === 'klasik' && getMaxTile() === 100) return _origBuildBoard(th);
      _origBuildBoard(th);
      buildUltraFastBoard3D(th);
      relocateFinishGatesToEnd();
    };
  }

  if (typeof getTilePosition === 'function') {
    getTilePosition = function (tileNum) {
      if (!Array.isArray(tilePositions) || !tilePositions.length) return new THREE.Vector3(0, 0.72, 0);
      return tilePositions[Math.max(0, Math.min(tilePositions.length - 1, (Number(tileNum) || 1) - 1))].clone();
    };
  }

  if (typeof getPlayerSlotPosition === 'function') {
    const _origSlotPos = getPlayerSlotPosition;
    getPlayerSlotPosition = function (tileNum, playerIdx) {
      if (getMaxTile() === 100 && Number(tileNum) <= 100) return _origSlotPos(tileNum, playerIdx);
      const base = getTilePosition(tileNum);
      const sameTile = Array.isArray(players) ? players.filter(p => p && p.tile === tileNum) : [];
      if (sameTile.length <= 1) return base;
      const ang = (Math.max(0, sameTile.findIndex(p => p.id === playerIdx)) / sameTile.length) * Math.PI * 2 + 0.4;
      return new THREE.Vector3(base.x + Math.cos(ang) * 0.34, base.y, base.z + Math.sin(ang) * 0.34);
    };
  }

  function installTrophyRenderLock() {
    if (typeof renderer === 'undefined' || !renderer || renderer.__ut3dTrophyLocked) return;
    renderer.__ut3dTrophyLocked = true;
    const _origRender = renderer.render.bind(renderer);
    renderer.render = function (sc, cam) {
      try {
        const maxT = getMaxTile();
        if (maxT > 100 && typeof trophyGroup !== 'undefined' && trophyGroup && Array.isArray(tilePositions) && tilePositions.length >= maxT) {
          const pe = tilePositions[maxT - 1];
          trophyGroup.position.set(pe.x, pe.y + 0.08 + Math.sin(performance.now() * 0.0025) * 0.06, pe.z);
        }
      } catch (e) {}
      return _origRender(sc, cam);
    };
  }

  function relocateFinishGatesToEnd() {
    const maxT = getMaxTile();
    if (maxT <= 100 || !Array.isArray(tilePositions) || tilePositions.length < maxT) return;
    const oldFin = tilePositions[99], newFin = tilePositions[maxT - 1];
    const endTan = currentPathCurve ? currentPathCurve.getTangentAt(1) : new THREE.Vector3(0, 0, 1);
    const endYaw = Math.atan2(endTan.x, endTan.z);
    [typeof gatesGroup !== 'undefined' ? gatesGroup : null, typeof scene !== 'undefined' && scene ? scene.getObjectByName('ut3d_race_structures') : null]
      .filter(Boolean).forEach(grp => {
        grp.children.forEach(ch => {
          if (Math.hypot(ch.position.x - oldFin.x, ch.position.z - oldFin.z) < 2.8 && Math.hypot(ch.position.x - tilePositions[0].x, ch.position.z - tilePositions[0].z) > 2.5) {
            ch.position.copy(newFin); ch.rotation.y = endYaw;
          }
        });
      });
  }

  // -----------------------------------------------------------------------
  // 5. GENERATOR ULAR, TANGGA, TURBO & MYSTERY BOX (100 - 150 KOTAK)
  // -----------------------------------------------------------------------
  if (typeof generateExcitingBoardLayout === 'function') {
    const _origGenLayout = generateExcitingBoardLayout;
    generateExcitingBoardLayout = function (themeId, levelId) {
      const maxT = getMaxTile();
      if (maxT === 100) return _origGenLayout(themeId, levelId);

      const lv = LEVELS[levelId] || LEVELS.mudah;
      const ratio = maxT / 100, sc = getLengthScale();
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

      const bossStart = maxT - 5 + Math.floor(rng() * 4);
      const bossDrop = levelId === 'ekstrem' ? Math.round(maxT * 0.52) : (levelId === 'susah' ? Math.round(maxT * 0.40) : Math.round(maxT * 0.26));
      const bossEnd = Math.max(4, bossStart - bossDrop);
      if (!usedTiles.has(bossStart) && !usedTiles.has(bossEnd)) {
        regSeg(bossEnd, bossStart, true);
        chosenSnakes.push({ start: bossStart, end: bossEnd, isBoss: true, waves: 3.5, swayDir: rng() < 0.5 ? 1 : -1, arcHeight: 2.1 });
      }

      const megaCount = (levelId === 'mudah' || levelId === 'sedang') ? 3 : 2;
      for (let m = 0; m < megaCount; m++) {
        let st = Math.round(maxT * (0.08 + m * 0.27)) + Math.floor(rng() * 8);
        while (usedTiles.has(st) && st < maxT - 35) st++;
        const en = Math.min(oneDieStart - 2, st + Math.round((22 + rng() * 14) * ratio));
        if (en > st + 12 && !usedTiles.has(st) && !usedTiles.has(en)) {
          regSeg(st, en, true);
          chosenLadders.push({ start: st, end: en, isMega: true, arcHeight: 3.3 });
        }
      }

      function evalPlace(a, b, minGap, allowCross) {
        if (a < 4 || b > oneDieStart - 1 || a >= b) return null;
        for (const ut of usedTiles) { if (Math.abs(ut - a) < minGap || Math.abs(ut - b) < minGap) return null; }
        const pA = tilePositions[a - 1], pB = tilePositions[b - 1];
        let crossCount = 0;
        for (const seg of usedSegments) {
          if (distXZ(pA, seg.a) < 1.35 || distXZ(pB, seg.b) < 1.35) return null;
          if (segmentsIntersect2D(pA, pB, seg.a, seg.b)) { crossCount++; if (!allowCross || crossCount > 1) return null; }
        }
        return { crossCount };
      }

      const cands = [];
      for (let a = 4; a <= oneDieStart - 12; a += 2) {
        const pA = tilePositions[a - 1];
        [10 + Math.floor(rng() * 10), 20 + Math.floor(rng() * 14), 32 + Math.floor(rng() * 16)].forEach(j => {
          const b = a + j;
          if (b >= oneDieStart) return;
          const d = distXZ(pA, tilePositions[b - 1]);
          if (d >= 2.2 && d <= 11.2 * sc) cands.push({ low: a, high: b, dist: d });
        });
      }
      for (let i = cands.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [cands[i], cands[j]] = [cands[j], cands[i]]; }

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
          if (asLadder) chosenLadders.push({ start: c.low, end: c.high, isMega: false, oneTime: false, arcHeight: over ? 1.85 : 0.65 });
          else chosenSnakes.push({ start: c.high, end: c.low, isBoss: false, waves: 2.5, swayDir: rng() < 0.5 ? 1 : -1, arcHeight: over ? 1.65 : 0.65 });
          toggle++;
        }
      }

      const normL = chosenLadders.filter(l => !l.isMega).sort((a, b) => (b.end - b.start) - (a.end - a.start));
      for (let i = 0; i < Math.min(2, normL.length); i++) normL[i].oneTime = true;

      LADDERS = chosenLadders; SNAKES = chosenSnakes;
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

  if (typeof buildMysteryBoxes === 'function') {
    const _origMystery = buildMysteryBoxes;
    buildMysteryBoxes = function (forcedTiles = null) {
      const maxT = getMaxTile();
      if (maxT === 100 || (Array.isArray(forcedTiles) && forcedTiles.length)) return _origMystery(forcedTiles);
      const blocked = new Set([1, getSingleDieStart(), maxT]);
      if (Array.isArray(LADDERS)) LADDERS.forEach(l => { blocked.add(l.start); blocked.add(l.end); });
      if (Array.isArray(SNAKES)) SNAKES.forEach(s => { blocked.add(s.start); blocked.add(s.end); });
      if (actionTiles) Object.keys(actionTiles).forEach(k => blocked.add(Number(k)));

      const rng = seededRand(`${boardSeed}_mbox_${maxT}`);
      const count = Math.round(7 * (maxT / 100)), picked = [], free = [];
      const minGap = Math.max(5, Math.floor((maxT - 12) / (count + 1)) - 2);
      for (let t = 7; t <= maxT - 6; t++) if (!blocked.has(t)) free.push(t);
      for (let i = free.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [free[i], free[j]] = [free[j], free[i]]; }
      for (let i = 0; i < free.length && picked.length < count; i++) {
        if (picked.every(pt => Math.abs(pt - free[i]) >= minGap)) picked.push(free[i]);
      }
      return _origMystery(picked);
    };
  }

  // -----------------------------------------------------------------------
  // 6. PENATA ORNAMEN ALAMI (100% UTUH: ANTI-PECAH HOKAGE / GARUDA / GEDUNG)
  //    • TIDAK pernah memecah sub-bagian bangunan!
  //    • TIDAK pernah membalik/mencerminkan bangunan depan ke belakang!
  //    • Di 125–150 kotak, melebar proporsional & hanya geser tipis jika kena jalan!
  // -----------------------------------------------------------------------
  const archGroup = new THREE.Group();
  archGroup.name = 'ut3d_track_architecture';
  const tunnelGroup = new THREE.Group();
  tunnelGroup.name = 'ut3d_tunnels';
  let groupsAttached = false;
  let activeTunnels = [];

  function safeDisposeGroup(grp) {
    while (grp.children.length) {
      const ch = grp.children[0];
      grp.remove(ch);
      if (typeof window.disposeObject3D === 'function') window.disposeObject3D(ch);
      else ch.traverse(o => {
        if (o.geometry) try { o.geometry.dispose(); } catch (e) {}
        if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { try { m.dispose(); } catch (e) {} });
      });
    }
  }

  function buildGameProtectedSet() {
    const set = new Set([archGroup, tunnelGroup]);
    ['ut3d_track_architecture', 'ut3d_banana_traps', 'ut3d_dynamic_weather', 'ut3d_tunnels', 'ut3d_race_structures'].forEach(n => {
      const o = scene.getObjectByName(n);
      if (o) set.add(o);
    });
    [
      typeof boardGroup !== 'undefined' ? boardGroup : null,
      typeof laddersGroup !== 'undefined' ? laddersGroup : null,
      typeof snakesGroup !== 'undefined' ? snakesGroup : null,
      typeof mysteryBoxGroup !== 'undefined' ? mysteryBoxGroup : null,
      typeof gatesGroup !== 'undefined' ? gatesGroup : null,
      typeof trophyGroup !== 'undefined' ? trophyGroup : null,
      typeof duelEffectsGroup !== 'undefined' ? duelEffectsGroup : null,
      typeof shakerGroup !== 'undefined' ? shakerGroup : null
    ].forEach(g => { if (g) set.add(g); });
    if (typeof diceMeshes !== 'undefined' && Array.isArray(diceMeshes)) diceMeshes.forEach(d => set.add(d));
    if (typeof diceLandingRings !== 'undefined' && Array.isArray(diceLandingRings)) diceLandingRings.forEach(r => set.add(r));
    if (typeof players !== 'undefined' && Array.isArray(players)) players.forEach(p => { if (p && p.mesh) set.add(p.mesh); });
    if (typeof orbitObjects !== 'undefined' && Array.isArray(orbitObjects)) orbitObjects.forEach(o => set.add(o));
    if (typeof floatingObjects !== 'undefined' && Array.isArray(floatingObjects)) floatingObjects.forEach(o => set.add(o));
    if (typeof dragonsList !== 'undefined' && Array.isArray(dragonsList)) dragonsList.forEach(o => set.add(o));
    if (typeof ambientParticles !== 'undefined' && Array.isArray(ambientParticles)) ambientParticles.forEach(o => set.add(o));
    return set;
  }

  // Kumpulkan HANYA ornamen tingkat-atas yang utuh (tidak pernah membongkar isi grup bangunan!)
  function collectIntactSceneryUnits(protSet) {
    const units = [];
    const tmpB = new THREE.Box3();

    function inspectTopNode(node, depth) {
      if (!node || !node.visible || protSet.has(node) || node.isLight || node.isCamera) return;
      if (node.isMesh) { units.push(node); return; }
      if (!node.children || !node.children.length) return;

      tmpB.setFromObject(node);
      if (tmpB.isEmpty()) return;

      // Hanya masuk ke dalam grup jika grup itu adalah wadah SE-DUNIA (envGroup) yang membentang di 4 sisi (-10..+10)!
      // Landmark utuh seperti Tebing Hokage, Istana Garuda, Gedung, Pohon TIDAK membentang di keempat sisi -> STOP & jaga utuh!
      const isWorldContainer = depth < 2 && node.children.length >= 3 &&
        tmpB.min.x < -10 && tmpB.max.x > 10 && tmpB.min.z < -10 && tmpB.max.z > 10;

      if (isWorldContainer) {
        node.children.forEach(ch => inspectTopNode(ch, depth + 1));
      } else {
        units.push(node);
      }
    }

    scene.children.forEach(ch => inspectTopNode(ch, 0));
    return units;
  }

  function minDistBoxXZToTiles(box) {
    let bestD = 999, nearTile = null;
    for (let i = 0; i < tilePositions.length; i += 2) {
      const tp = tilePositions[i];
      const dx = tp.x < box.min.x ? (box.min.x - tp.x) : (tp.x > box.max.x ? (tp.x - box.max.x) : 0);
      const dz = tp.z < box.min.z ? (box.min.z - tp.z) : (tp.z > box.max.z ? (tp.z - box.max.z) : 0);
      const d = Math.hypot(dx, dz);
      if (d < bestD) { bestD = d; nearTile = tp; }
    }
    return { dist: bestD, nearTile };
  }

  function shiftUnitWorldXZ(unit, dWorldX, dWorldZ, parScale) {
    if (unit.parent) {
      unit.parent.getWorldScale(parScale);
      unit.position.x += dWorldX / (Math.abs(parScale.x) > 0.01 ? parScale.x : 1);
      unit.position.z += dWorldZ / (Math.abs(parScale.z) > 0.01 ? parScale.z : 1);
    } else {
      unit.position.x += dWorldX;
      unit.position.z += dWorldZ;
    }
  }

  function preserveAndClearArenaScenery() {
    if (typeof scene === 'undefined' || !scene || !Array.isArray(tilePositions) || tilePositions.length < 20) return;

    let trackMaxR = 13.5;
    for (let i = 0; i < tilePositions.length; i++) {
      const r = Math.hypot(tilePositions[i].x, tilePositions[i].z);
      if (r > trackMaxR) trackMaxR = r;
    }

    if (typeof camera !== 'undefined' && camera && camera.far < 280) {
      camera.far = 280;
      camera.updateProjectionMatrix();
    }
    if (scene.fog && scene.fog.far !== undefined) {
      scene.fog.near = Math.max(scene.fog.near || 32, trackMaxR * 2.2);
      scene.fog.far = Math.max(scene.fog.far || 100, trackMaxR * 5.8);
    }

    const protSet = buildGameProtectedSet();
    const units = collectIntactSceneryUnits(protSet);
    const lenScale = getLengthScale();
    const radialExpand = boardLength > 100 ? (lenScale * 1.03) : 1.0;

    const tmpBox = new THREE.Box3(), tmpSz = new THREE.Vector3(), tmpCtr = new THREE.Vector3(), parScale = new THREE.Vector3();

    units.forEach(unit => {
      if (!unit.userData._utOrigPos) {
        unit.userData._utOrigPos = unit.position.clone();
        unit.userData._utOrigScale = unit.scale.clone();
      } else {
        unit.position.copy(unit.userData._utOrigPos);
        unit.scale.copy(unit.userData._utOrigScale);
      }

      unit.updateMatrixWorld(true);
      tmpBox.setFromObject(unit);
      tmpBox.getSize(tmpSz);
      tmpBox.getCenter(tmpCtr);

      const maxXZ = Math.max(tmpSz.x, tmpSz.z);

      // 1. Alas Tanah / Pulau / Laut / Cincin Tepi Datar -> perluas seragam bila 125–150 kotak & cegah menutupi jalan
      if (unit.isMesh && maxXZ >= 20 && tmpSz.y <= 6.5 && tmpBox.max.y <= 2.4) {
        if (boardLength > 100) {
          const exp = Math.max(radialExpand, (trackMaxR + 14.0) / Math.max(12, maxXZ * 0.5));
          unit.scale.x = unit.userData._utOrigScale.x * exp;
          unit.scale.z = unit.userData._utOrigScale.z * exp;
        }
        if (tmpBox.max.y > 0.22) {
          unit.position.y -= (tmpBox.max.y - 0.22);
        }
        return;
      }

      // Abaikan langit / awan tinggi
      if (maxXZ > 38 || tmpBox.min.y > 9.5) return;

      // 2. Di 125 & 150 kotak: lebarkan jarak ornamen secara proporsional menjaga sudut & posisi 360° asli!
      const curR = Math.hypot(tmpCtr.x, tmpCtr.z);
      if (radialExpand > 1.001 && curR > 5.5) {
        const dX = tmpCtr.x * (radialExpand - 1);
        const dZ = tmpCtr.z * (radialExpand - 1);
        shiftUnitWorldXZ(unit, dX, dZ, parScale);
        unit.updateMatrixWorld(true);
        tmpBox.setFromObject(unit);
        tmpBox.getCenter(tmpCtr);
      }

      // 3. Cek tabrakan presisi AABB terhadap jalan: HANYA geser tipis keluar kalau benar-benar menyentuh jalan!
      for (let step = 0; step < 5; step++) {
        const { dist, nearTile } = minDistBoxXZToTiles(tmpBox);
        if (dist >= 1.55) break;

        let dirX = tmpCtr.x, dirZ = tmpCtr.z;
        let dLen = Math.hypot(dirX, dirZ);
        if (dLen < 1.5 && nearTile) {
          dirX = tmpCtr.x - nearTile.x; dirZ = tmpCtr.z - nearTile.z;
          dLen = Math.hypot(dirX, dirZ);
        }
        if (dLen < 0.01) { dirX = 1; dirZ = 0; dLen = 1; }

        const push = Math.max(1.4, (1.75 - dist) + 0.6);
        shiftUnitWorldXZ(unit, (dirX / dLen) * push, (dirZ / dLen) * push, parScale);
        unit.updateMatrixWorld(true);
        tmpBox.setFromObject(unit);
        tmpBox.getCenter(tmpCtr);
      }
    });

    if (typeof shakerGroup !== 'undefined' && shakerGroup && typeof CUP_HOME !== 'undefined' && CUP_HOME) {
      const targetCupX = Math.max(13.6, trackMaxR + 3.5);
      CUP_HOME.x = targetCupX;
      shakerGroup.position.x = targetCupX;
    }
  }

  // -----------------------------------------------------------------------
  // 7. ARSITEKTUR INSTANCEDMESH RINGAN + TEROWONGAN KACA BALAP POV
  // -----------------------------------------------------------------------
  function hasLowerRoadUnder(idx, x, z, y) {
    for (let j = 0; j < tilePositions.length; j += 2) {
      if (Math.abs(j - idx) < 6) continue;
      const o = tilePositions[j];
      if (o.y < y - 0.6 && Math.hypot(o.x - x, o.z - z) < 2.5) return true;
    }
    return false;
  }

  function addScenicGateArch(uPos, radius, mat, glowMat) {
    if (!currentPathCurve) return;
    const pt = currentPathCurve.getPointAt(uPos);
    const tan = currentPathCurve.getTangentAt(uPos); tan.y = 0;
    if (tan.lengthSq() < 0.0001) tan.set(0, 0, 1); else tan.normalize();
    const g = new THREE.Group();
    g.position.copy(pt); g.rotation.y = Math.atan2(tan.x, tan.z);
    const arch = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.14, 6, 18, Math.PI), mat);
    arch.position.y = 0.08;
    const glow = new THREE.Mesh(new THREE.TorusGeometry(radius - 0.12, 0.055, 5, 16, Math.PI), glowMat);
    glow.position.y = 0.08;
    g.add(arch, glow);
    archGroup.add(g);
  }

  function buildTrackArchitecture(themeId) {
    if (typeof scene === 'undefined' || !scene) return;
    if (!groupsAttached) { groupsAttached = true; scene.add(archGroup, tunnelGroup); }
    safeDisposeGroup(archGroup);
    if (currentBoardMode === 'klasik' || !Array.isArray(tilePositions) || tilePositions.length < 100) return;

    const spec = getTrackSpec(themeId);
    const sc = getLengthScale();
    const ySc = 1 + (boardLength - 100) * 0.0014;
    const pillarMat = new THREE.MeshLambertMaterial({ color: spec.pillar });
    const accentMat = new THREE.MeshBasicMaterial({ color: spec.accent });
    const padMat = new THREE.MeshLambertMaterial({ color: spec.pad, flatShading: true });
    const dummy = new THREE.Object3D();

    // A. Tiang Jembatan + Gelang (InstancedMesh: cuma 2 Draw Calls!)
    const pillarList = [];
    const stepPillar = Math.max(6, Math.floor(tilePositions.length / 18));
    for (let i = 4; i < tilePositions.length - 3; i += stepPillar) {
      const p = tilePositions[i];
      if (p.y < 1.25 || hasLowerRoadUnder(i, p.x, p.z, p.y)) continue;
      pillarList.push(p);
    }
    if (pillarList.length) {
      const colInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.18, 0.28, 1.0, 7), pillarMat, pillarList.length);
      const ringInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.34, 0.24, 0.15, 7), accentMat, pillarList.length);
      pillarList.forEach((p, idx) => {
        const colH = p.y + 0.10;
        dummy.position.set(p.x, (p.y - 0.34) - colH * 0.5, p.z);
        dummy.scale.set(1, colH, 1); dummy.rotation.set(0, 0, 0); dummy.updateMatrix();
        colInst.setMatrixAt(idx, dummy.matrix);
        dummy.position.set(p.x, p.y - 0.38, p.z);
        dummy.scale.set(1, 1, 1); dummy.updateMatrix();
        ringInst.setMatrixAt(idx, dummy.matrix);
      });
      colInst.instanceMatrix.needsUpdate = true; colInst.frustumCulled = false;
      ringInst.instanceMatrix.needsUpdate = true; ringInst.frustumCulled = false;
      archGroup.add(colInst, ringInst);
    }

    // B. Lampu Tepi Jalan Estetik (InstancedMesh: cuma 2 Draw Calls!)
    if (currentPathCurve) {
      const lampPts = [], lampCount = 12;
      const upVec = new THREE.Vector3(0, 1, 0), rVec = new THREE.Vector3();
      for (let k = 1; k < lampCount; k++) {
        const u = k / lampCount;
        if (u > 0.32 && u < 0.44) continue;
        const pt = currentPathCurve.getPointAt(u), tan = currentPathCurve.getTangentAt(u); tan.y = 0;
        if (tan.lengthSq() < 0.0001) tan.set(0, 0, 1); else tan.normalize();
        rVec.crossVectors(tan, upVec).normalize();
        const side = (k % 2 === 0) ? 1 : -1;
        lampPts.push({ x: pt.x + rVec.x * side * 1.15, y: pt.y, z: pt.z + rVec.z * side * 1.15 });
      }
      if (lampPts.length) {
        const postInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.045, 0.055, 0.70, 5), pillarMat, lampPts.length);
        const bulbInst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.105, 6, 6), accentMat, lampPts.length);
        lampPts.forEach((lp, idx) => {
          dummy.scale.set(1, 1, 1); dummy.rotation.set(0, 0, 0);
          dummy.position.set(lp.x, lp.y + 0.30, lp.z); dummy.updateMatrix(); postInst.setMatrixAt(idx, dummy.matrix);
          dummy.position.set(lp.x, lp.y + 0.68, lp.z); dummy.updateMatrix(); bulbInst.setMatrixAt(idx, dummy.matrix);
        });
        postInst.instanceMatrix.needsUpdate = true; postInst.frustumCulled = false;
        bulbInst.instanceMatrix.needsUpdate = true; bulbInst.frustumCulled = false;
        archGroup.add(postInst, bulbInst);
      }
    }

    // C. Landmark Inti Lintasan (Bersih & Tidak Menghalangi Pemandangan)
    const top = tilePositions[tilePositions.length - 1];
    if (spec.shape === 'figure8_flyover' || spec.shape === 'double_deck' || spec.shape === 'city_overpass') {
      [0.20, 0.60, 0.82].forEach(u => addScenicGateArch(u, 1.92, pillarMat, accentMat));
    } else if (spec.shape === 'four_islands') {
      [
        { x: -7.2, z:  7.2, r: 4.4, h: 0.65 }, { x:  7.4, z:  7.0, r: 4.4, h: 0.75 },
        { x:  7.2, z: -6.8, r: 4.4, h: 1.10 }, { x: -7.0, z: -7.0, r: 4.5, h: 1.65 }
      ].forEach(isl => {
        const mound = new THREE.Mesh(new THREE.CylinderGeometry(isl.r * sc * 0.86, isl.r * sc, isl.h, 12), padMat);
        mound.position.set(isl.x * sc, isl.h * 0.5 - 0.35, isl.z * sc);
        archGroup.add(mound);
      });
    } else if (spec.shape === 'saturn_orbit') {
      const planet = new THREE.Mesh(new THREE.SphereGeometry(1.75, 16, 12), padMat);
      planet.position.set(0, 2.0, 0);
      const sRing = new THREE.Mesh(new THREE.TorusGeometry(2.85, 0.14, 8, 24), accentMat);
      sRing.rotation.set(Math.PI / 2 - 0.35, 0.3, 0); sRing.position.set(0, 2.0, 0);
      archGroup.add(planet, sRing);
    } else if (spec.shape === 'volcano_crater') {
      const caldera = new THREE.Mesh(new THREE.CylinderGeometry(2.4 * sc, 4.0 * sc, 3.2 * ySc, 12), padMat);
      caldera.position.set(0, 1.3 * ySc, 0);
      const lavaPool = new THREE.Mesh(new THREE.CircleGeometry(2.0 * sc, 14), new THREE.MeshBasicMaterial({ color: 0xf97316 }));
      lavaPool.rotation.x = -Math.PI / 2; lavaPool.position.set(0, 2.92 * ySc, 0);
      archGroup.add(caldera, lavaPool);
    } else if (spec.shape !== 'terraced_steps') {
      const towerH = Math.max(2.0, top.y + 0.2);
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.38, 2.02, towerH, 12), padMat);
      tower.position.set(top.x, (top.y - 0.36) - towerH * 0.5, top.z);
      const halo = new THREE.Mesh(new THREE.TorusGeometry(1.58, 0.12, 6, 20), accentMat);
      halo.rotation.x = Math.PI / 2; halo.position.set(top.x, top.y - 0.32, top.z);
      archGroup.add(tower, halo);
    }
  }

  // Terowongan Kaca Balap Sleek + Auto POV Balap
  if (!document.getElementById('ut3d-tunnel-style')) {
    const st = document.createElement('style');
    st.id = 'ut3d-tunnel-style';
    st.textContent = `
      #ut-tunnel-vignette { background: radial-gradient(circle at center, transparent 56%, rgba(2, 6, 23, 0.52) 100%); transition: opacity 0.25s ease; }
      #ut-tunnel-badge { transition: opacity 0.22s ease, transform 0.22s ease; }
    `;
    document.head.appendChild(st);
  }

  let racingHudOn = false, lastTunnelSfxAt = 0;
  function setTunnelRacingHUD(active) {
    if (!document.getElementById('ut-tunnel-vignette')) {
      const vig = document.createElement('div');
      vig.id = 'ut-tunnel-vignette'; vig.className = 'fixed inset-0 z-[15] pointer-events-none opacity-0';
      document.body.appendChild(vig);
    }
    if (!document.getElementById('ut-tunnel-badge')) {
      const b = document.createElement('div');
      b.id = 'ut-tunnel-badge';
      b.className = 'fixed top-14 left-1/2 -translate-x-1/2 z-[25] pointer-events-none opacity-0 -translate-y-2 bg-slate-950/85 text-cyan-300 border-2 border-cyan-400/90 px-3.5 py-1 rounded-full font-display font-black text-[11px] sm:text-xs shadow-xl';
      b.textContent = '🏎️ POV BALAP • TEROWONGAN TURBO';
      document.body.appendChild(b);
    }
    if (racingHudOn === active) return;
    racingHudOn = active;
    const vig = document.getElementById('ut-tunnel-vignette');
    const badge = document.getElementById('ut-tunnel-badge');
    if (vig) vig.style.opacity = active ? '1' : '0';
    if (badge) { badge.style.opacity = active ? '1' : '0'; badge.style.transform = active ? 'translate(-50%, 0)' : 'translate(-50%, -8px)'; }
    if (active && typeof sfx !== 'undefined' && performance.now() - lastTunnelSfxAt > 1200) {
      lastTunnelSfxAt = performance.now();
      if (typeof sfx.playTone === 'function') sfx.playTone(210, 0.26, 'sine', 0.11, 380);
    }
  }

  function buildScenicGlassTunnel(themeId) {
    if (!groupsAttached && typeof scene !== 'undefined' && scene) { groupsAttached = true; scene.add(archGroup, tunnelGroup); }
    safeDisposeGroup(tunnelGroup);
    activeTunnels = [];
    setTunnelRacingHUD(false);

    if (currentBoardMode === 'klasik' || !currentPathCurve || !Array.isArray(tilePositions) || tilePositions.length < 60) return;

    const spec = getTrackSpec(themeId);
    const uStart = 0.34, uEnd = 0.42;
    const halfW = 1.50, height = 2.50;

    const glassMat = new THREE.MeshBasicMaterial({
      color: spec.accent, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide
    });
    const frameMat = new THREE.MeshLambertMaterial({ color: 0xe2e8f0 });
    const glowMat = new THREE.MeshBasicMaterial({ color: spec.accent });

    const positions = [], indices = [], up = new THREE.Vector3(0, 1, 0), right = new THREE.Vector3();
    const segLen = 14, segArc = 8;
    for (let i = 0; i <= segLen; i++) {
      const u = THREE.MathUtils.lerp(uStart, uEnd, i / segLen);
      const pt = currentPathCurve.getPointAt(u), tan = currentPathCurve.getTangentAt(u); tan.y = 0;
      if (tan.lengthSq() < 0.0001) tan.set(0, 0, 1); else tan.normalize();
      right.crossVectors(tan, up).normalize();
      for (let j = 0; j <= segArc; j++) {
        const th = THREE.MathUtils.lerp(0.02 * Math.PI, 0.98 * Math.PI, j / segArc);
        positions.push(pt.x + right.x * Math.cos(th) * halfW, pt.y + Math.sin(th) * height, pt.z + right.z * Math.cos(th) * halfW);
      }
    }
    const row = segArc + 1;
    for (let i = 0; i < segLen; i++) {
      for (let j = 0; j < segArc; j++) {
        const a = i * row + j, b = a + 1, c = (i + 1) * row + j, d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }
    const gShell = new THREE.BufferGeometry();
    gShell.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    gShell.setIndex(indices); gShell.computeVertexNormals();
    tunnelGroup.add(new THREE.Mesh(gShell, glassMat));

    for (let r = 0; r <= 4; r++) {
      const uPos = THREE.MathUtils.lerp(uStart, uEnd, r / 4), isPortal = r === 0 || r === 4;
      const pt = currentPathCurve.getPointAt(uPos), tan = currentPathCurve.getTangentAt(uPos); tan.y = 0;
      if (tan.lengthSq() < 0.0001) tan.set(0, 0, 1); else tan.normalize();
      const rg = new THREE.Group(); rg.position.copy(pt); rg.rotation.y = Math.atan2(tan.x, tan.z);
      const aPts = [], gPts = [];
      for (let k = 0; k <= 10; k++) {
        const th = (k / 10) * Math.PI;
        aPts.push(new THREE.Vector3(Math.cos(th) * (halfW + (isPortal ? 0.06 : 0)), Math.sin(th) * (height + (isPortal ? 0.06 : 0)), 0));
        if (k >= 1 && k <= 9) gPts.push(new THREE.Vector3(Math.cos(th) * (halfW - 0.10), Math.sin(th) * (height - 0.08), 0));
      }
      rg.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(aPts), 10, isPortal ? 0.14 : 0.075, 4, false), frameMat));
      rg.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(gPts), 10, isPortal ? 0.06 : 0.04, 4, false), glowMat));
      tunnelGroup.add(rg);
    }

    const samples = [], bounds = new THREE.Box3();
    for (let k = 0; k <= 20; k++) {
      const u = THREE.MathUtils.lerp(uStart, uEnd, k / 20);
      const pos = currentPathCurve.getPointAt(u), tan = currentPathCurve.getTangentAt(u); tan.y = 0;
      if (tan.lengthSq() < 0.0001) tan.set(0, 0, 1); else tan.normalize();
      samples.push({ u, pos, tan }); bounds.expandByPoint(pos);
    }
    bounds.expandByVector(new THREE.Vector3(2.2, 3.0, 2.2));
    activeTunnels.push({ uStart, uEnd, bounds, samples, innerH: height });
  }

  function findTunnelAtPosition(pos) {
    if (!activeTunnels.length || !pos) return null;
    for (let i = 0; i < activeTunnels.length; i++) {
      const tun = activeTunnels[i];
      if (!tun.bounds.containsPoint(pos)) continue;
      let best = null, bestD2 = 999;
      for (let k = 0; k < tun.samples.length; k++) {
        const s = tun.samples[k];
        const d2 = (pos.x - s.pos.x) ** 2 + (pos.z - s.pos.z) ** 2;
        if (d2 < bestD2) { bestD2 = d2; best = s; }
      }
      if (best && bestD2 <= 2.8 && pos.y <= best.pos.y + tun.innerH - 0.1 && pos.y >= best.pos.y - 0.8) {
        return { tunnel: tun, sample: best };
      }
    }
    return null;
  }

  function applyTunnelRacingCamera(hit, forwardDir, snapFast = false) {
    if (!currentPathCurve) return;
    const curveLen = Math.max(20, currentPathCurve.getLength());
    let dirSign = 1;
    if (forwardDir && forwardDir.lengthSq() > 0.001) {
      if (forwardDir.x * hit.sample.tan.x + forwardDir.z * hit.sample.tan.z < -0.15) dirSign = -1;
    }
    const uCam  = THREE.MathUtils.clamp(hit.sample.u - (2.45 / curveLen) * dirSign, 0.002, 0.998);
    const uLook = THREE.MathUtils.clamp(hit.sample.u + (4.90 / curveLen) * dirSign, 0.002, 0.998);
    const camPt = currentPathCurve.getPointAt(uCam), lookPt = currentPathCurve.getPointAt(uLook);

    isChaseCam = true; isCameraLerping = true; targetFov = 62;
    cameraTargetPos.set(camPt.x, camPt.y + 1.38, camPt.z);
    controlsTargetPos.set(lookPt.x, lookPt.y + 0.82, lookPt.z);
    if (snapFast && typeof camera !== 'undefined' && camera && typeof controls !== 'undefined' && controls) {
      camera.position.lerp(cameraTargetPos, 0.24);
      controls.target.lerp(controlsTargetPos, 0.28);
    }
  }

  function runFullArenaPolish(themeId) {
    try { installTrophyRenderLock(); } catch (e) {}
    try { relocateFinishGatesToEnd(); } catch (e) {}
    try { buildTrackArchitecture(themeId); } catch (e) {}
    try { buildScenicGlassTunnel(themeId); } catch (e) {}
    try { preserveAndClearArenaScenery(); } catch (e) {}
  }

  // -----------------------------------------------------------------------
  // 8. LOGIKA GAME, KAMERA, ALUR GILIRAN & UI PILIHAN PANJANG (100 - 150)
  // -----------------------------------------------------------------------
  if (typeof isSingleDieTurn === 'function') {
    isSingleDieTurn = function (player) { return !!(player && Number(player.tile) >= getSingleDieStart()); };
  }

  if (typeof updateHUD === 'function') {
    const _origUpdateHudLen = updateHUD;
    updateHUD = function (statusText = '') {
      _origUpdateHudLen(statusText);
      const sBanner = document.getElementById('single-die-banner');
      if (sBanner) sBanner.textContent = `🎯 ZONA ${getSingleDieStart()}–${getMaxTile()} • MODE 1 DADU AKTIF!`;
    };
  }

  if (typeof resetCameraView === 'function') {
    resetCameraView = function () {
      const isPortrait = window.innerHeight > window.innerWidth, sc = getLengthScale();
      if (typeof controls !== 'undefined' && controls) controls.maxDistance = Math.max(46, Math.round(44 * sc));
      isChaseCam = false; targetFov = 45;
      controlsTargetPos.set(0, 1.0, 0);
      cameraTargetPos.set(0, (isPortrait ? 24.5 : 19.2) * sc, (isPortrait ? 26.5 : 21.0) * sc);
      isCameraLerping = true;
    };
  }

  if (typeof enterPeekArena === 'function') {
    const _origPeek = enterPeekArena;
    enterPeekArena = function () {
      _origPeek();
      const sc = getLengthScale(), isPort = window.innerHeight > window.innerWidth;
      controlsTargetPos.set(0, 1.4, 0);
      cameraTargetPos.set((isPort ? 11.5 : 15.0) * sc, (isPort ? 22.5 : 16.5) * sc, (isPort ? 28.0 : 22.0) * sc);
      isCameraLerping = true;
    };
  }

  if (typeof updateChaseCamera === 'function') {
    const _origChase = updateChaseCamera;
    updateChaseCamera = function (player, forwardDir, extraFov = 0) {
      if (autoCamera && player && player.mesh && !(typeof isBattleVSActive !== 'undefined' && isBattleVSActive)) {
        const hit = findTunnelAtPosition(player.mesh.position);
        if (hit) { applyTunnelRacingCamera(hit, forwardDir, true); setTunnelRacingHUD(true); return; }
      }
      if (racingHudOn) { setTunnelRacingHUD(false); targetFov = 45; }
      return _origChase(player, forwardDir, extraFov);
    };
  }

  if (typeof focusCameraOn === 'function') {
    const _origFocus = focusCameraOn;
    focusCameraOn = function (targetVec, offset) {
      if (autoCamera && targetVec && !(typeof isBattleVSActive !== 'undefined' && isBattleVSActive) && !(typeof isShakingDice !== 'undefined' && isShakingDice)) {
        const hit = findTunnelAtPosition(targetVec);
        if (hit) { applyTunnelRacingCamera(hit, hit.sample.tan, false); targetFov = 54; setTunnelRacingHUD(false); return; }
      }
      return _origFocus(targetVec, offset);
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
          if (Math.hypot(p.x, p.z) < 4.8 * getLengthScale() && p.y > maxCenterY) maxCenterY = p.y;
        }
        if (maxCenterY > 0.5) baseSafe = Math.max(baseSafe, maxCenterY + 0.75);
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
        activePlayer.stats.duels++; rival.stats.duels++;
        const attackerWon = await runInteractiveBattleVS(activePlayer, rival);
        const winner = attackerWon ? activePlayer : rival, loser = attackerWon ? rival : activePlayer;
        const contestedTile = winner.tile;
        showActionBanner(`⚔️ ${winner.name} MENANG BATTLE!`, `${winner.name} kuasai Kotak ${contestedTile} • ${loser.name} mundur -1!`, 'from-amber-400 via-orange-500 to-rose-500');
        let loseNewTile = Math.max(1, contestedTile - 1);
        while (loseNewTile > 1 && players.some(o => o.id !== loser.id && o.id !== winner.id && o.tile === loseNewTile)) loseNewTile = Math.max(1, loseNewTile - 1);
        winner.tile = contestedTile; loser.tile = loseNewTile;
        const winIdx = players.findIndex(p => p.id === winner.id), loseIdx = players.findIndex(p => p.id === loser.id);
        await animateHop(loser, getPlayerSlotPosition(loser.tile, loseIdx), 260, 0, 1);
        rearrangeTileOccupants(contestedTile); rearrangeTileOccupants(loser.tile);
        await animateHop(winner, getPlayerSlotPosition(winner.tile, winIdx), 220, 0, 1);
        updateHUD(`${winner.name} kuasai Kotak ${winner.tile} | ${loser.name} → Kotak ${loser.tile}`);
        await sleep(320);
        activePlayer = winner;
      }
    };
  }

  if (typeof animateSmoothPath === 'function') {
    const _origSmoothExGuard = animateSmoothPath;
    animateSmoothPath = async function (player, stepTiles) {
      const maxT = getMaxTile();
      if (maxT === 100) return await _origSmoothExGuard(player, stepTiles);
      const savedTile = player ? player.tile : 1, savedFinFlag = player ? player._finishSlowMoShown : false;
      if (player && savedTile >= 90 && savedTile < maxT) { player.tile = 88; player._finishSlowMoShown = true; }
      await _origSmoothExGuard(player, stepTiles);
      if (player) {
        player.tile = savedTile; player._finishSlowMoShown = savedFinFlag;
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
      if (mabarData && VALID_LENGTHS.includes(Number(mabarData.boardLength))) boardLength = Number(mabarData.boardLength);
      return _origStartLen(mabarData);
    };
  }

  handleRollDice = async function (forcedRoll = null) {
    const validForced = forcedRoll && typeof forcedRoll.d1 === 'number' ? forcedRoll : null;
    if (isAnimating || isGameOver) return;
    if (window.Mabar && window.Mabar.isActive() && !validForced) { window.Mabar.requestRoll(); return; }
    isAnimating = true;
    const maxT = getMaxTile(), sdStart = getSingleDieStart();

    try {
      const player = players[currentPlayerIdx];
      player.stats.rolls++;
      const singleDie = isSingleDieTurn(player);
      syncDiceModeUI(singleDie);
      updateHUD(singleDie ? `🎯 Mengocok 1 Dadu (Zona ${sdStart}–${maxT})...` : 'Mengocok 2 dadu...');

      let d1, d2 = 0, roll, results;
      if (validForced) {
        d1 = validForced.d1; d2 = singleDie ? 0 : validForced.d2;
        roll = singleDie ? d1 : (d1 + d2); results = singleDie ? [d1] : [d1, d2];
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
        const nextTile = steps[i], isLastStep = i === steps.length - 1;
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
      rearrangeTileOccupants(oldTile); rearrangeTileOccupants(player.tile);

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
          const turboEnd = Math.min(maxT, player.tile + act.delta), tSteps = [];
          for (let s = player.tile + 1; s <= turboEnd; s++) tSteps.push(s);
          for (let i = 0; i < tSteps.length; i++) {
            player.tile = tSteps[i];
            await animateHop(player, getPlayerSlotPosition(tSteps[i], currentPlayerIdx), 200, i, tSteps.length);
          }
        } else {
          sfx.playStartled();
          showActionBanner(`🌀 KOTAK PUSARAN! ${player.name} Mundur ${act.delta}!`, `Kena angin puting beliung mundur 3 kotak! 💨`, 'from-purple-500 via-fuchsia-500 to-indigo-600');
          spawnShockwaveRing(player.mesh.position, 0xc084fc, 2.6, 0.5);
          const trapEnd = Math.max(1, player.tile + act.delta), bSteps = [];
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
          finishOrder.push(fin.id); fin.finishedRank = finishOrder.length;
          sfx.playWin(); spawnBurstParticles(fin.mesh.position, 'ladder', 36);
          spawnPlayerEmote(players.findIndex(pl => pl.id === fin.id), '🏆');
        }
        if (finishOrder.length >= 1) {
          isGameOver = true; updateHUD('PERTANDINGAN SELESAI! 🏆');
          spawnWinConfetti(); focusCameraOn(newFinishers[0].mesh.position, new THREE.Vector3(0, 5.5, 6.5));
          showPodiumModal(); return;
        }
      }

      if (oldTile < sdStart && player.tile >= sdStart) showToast(`🎯 ${player.name} masuk Zona ${sdStart}–${maxT}! Otomatis pakai 1 Dadu!`);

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
      console.error(err); isAnimating = false; updateHUD('Tekan Lempar Dadu!');
    } finally {
      isAnimating = false; window.__ut3dBouncingBack = false;
      syncDiceModeUI(isSingleDieTurn(players[currentPlayerIdx]));
      if (window.Mabar && window.Mabar.isActive()) {
        if (window.Mabar.onTurnFinished) window.Mabar.onTurnFinished();
        else window.Mabar.checkDisconnectedTurn();
      } else {
        scheduleBotTurnIfNeeded();
      }
    }
  };

  function syncMabarBoardLength(len) {
    try {
      if (window.Mabar && window.Mabar.mode === 'host' && typeof firebase !== 'undefined') {
        const code = document.getElementById('mabar-room-code-display')?.textContent?.trim();
        if (code && code.length >= 4) firebase.database().ref(`rooms/${code}/boardLength`).set(len).catch(() => {});
      }
    } catch (e) {}
  }

  function setBoardLength(len, silent = false) {
    const clean = VALID_LENGTHS.includes(Number(len)) ? Number(len) : 100;
    boardLength = clean;
    try { localStorage.setItem('ut3d_board_length', String(clean)); } catch (e) {}
    if (typeof applyTheme === 'function' && typeof currentThemeId !== 'undefined') applyTheme(currentThemeId);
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
          <span class="text-xs sm:text-sm font-black text-indigo-900">📏 Panjang Arena:</span>
          <span id="ut-length-badge" class="text-[11px] font-black bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-full">100 Kotak</span>
        </div>
        <div id="ut-length-btns" class="grid grid-cols-3 gap-2"></div>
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
          active ? 'bg-gradient-to-b from-emerald-500 to-teal-600 text-white border-white ring-2 ring-amber-300 scale-[1.03]'
                 : 'bg-slate-50 text-indigo-950 border-slate-200 hover:bg-white'
        }`;
        btn.textContent = `${len} Kotak`;
        btn.onclick = () => { if (typeof sfx !== 'undefined') sfx.playClick(); setBoardLength(len, false); };
        box.appendChild(btn);
      });
    }
  }

  let watchedGuestRoom = '', guestLenRef = null;
  setInterval(() => {
    if (racingHudOn && (typeof isAnimating === 'undefined' || !isAnimating || (typeof isBattleVSActive !== 'undefined' && isBattleVSActive))) {
      setTunnelRacingHUD(false);
    }
    try {
      if (!window.Mabar || !window.Mabar.isActive() || typeof firebase === 'undefined') {
        if (guestLenRef) { guestLenRef.off(); guestLenRef = null; watchedGuestRoom = ''; }
        return;
      }
      const code = document.getElementById('mabar-room-code-display')?.textContent?.trim();
      if (!code || code.length < 4 || code === '-----') return;
      if (window.Mabar.mode === 'host') {
        if (watchedGuestRoom !== 'host_' + code) { watchedGuestRoom = 'host_' + code; syncMabarBoardLength(boardLength); }
      } else if (window.Mabar.mode === 'guest' && watchedGuestRoom !== code) {
        if (guestLenRef) guestLenRef.off();
        watchedGuestRoom = code;
        guestLenRef = firebase.database().ref(`rooms/${code}/boardLength`);
        guestLenRef.on('value', snap => {
          const val = Number(snap.val());
          if (VALID_LENGTHS.includes(val) && val !== boardLength) setBoardLength(val, true);
        });
      }
    } catch (e) {}
  }, 600);

  if (typeof applyTheme === 'function') {
    const _origApplyThemeTrack = applyTheme;
    applyTheme = function (themeId) {
      _origApplyThemeTrack(themeId);
      runFullArenaPolish(themeId);
      setTimeout(() => { try { preserveAndClearArenaScenery(); relocateFinishGatesToEnd(); } catch (e) {} }, 120);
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
    }, 360);
  });
})();
