// =========================================================================
// TRACK-SHAPES.JS V7.0 — 4 POLA LINTASAN TERBAIK + DIORAMA REAL BERGRADASI
// + 100% ANTI-KEDIP (Z-FIGHTING FIX) + 100/125/150 KOTAK + AUTO X-RAY & POV
// =========================================================================
(function applyRealisticDioramaArenasV70() {
  if (window.__UT3D_TRACK_SHAPES_V70_LOADED) return;
  window.__UT3D_TRACK_SHAPES_V70_LOADED = true;
  window.__UT3D_TRACK_SHAPES_V60_LOADED = true;
  window.__UT3D_TRACK_SHAPES_V50_LOADED = true;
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
    if (boardLength <= 100) return 0.94;
    if (boardLength <= 125) return 1.02;
    return 1.10;
  }

  window.getMaxTile = getMaxTile;
  window.getSingleDieStart = getSingleDieStart;
  window.getBoardLengthScale = getLengthScale;

  // -----------------------------------------------------------------------
  // 1. PEMETAAN 15 ARENA KE 4 POLA TERBAIK + PALET DIORAMA REALISTIS
  //    (slopeTop -> warna tepi atas bukit, slopeBot -> warna batu/tanah bawah)
  // -----------------------------------------------------------------------
  const ARENA_TRACK_MAP = {
    hotwheels_track: { shape: 'stunt_figure8',     label: '♾️ Lintasan Angka 8',      support: 'bridge', tunnel: 'glass',   biome: 'canyon',    pillar: 0x1d4ed8, accent: 0xfacc15, slopeTop: 0xd97706, slopeBot: 0x78350f, pad: 0x9a3412, roadStyle: 'hotwheels', under: 0x1e3a8a, tileA: '#1e293b', tileB: '#334155', lamps: true },
    kota:            { shape: 'grand_overpass',    label: '🌉 Jalan Layang 2 Lantai', support: 'bridge', tunnel: 'glass',   biome: 'city',      pillar: 0x475569, accent: 0x38bdf8, slopeTop: 0x475569, slopeBot: 0x1e293b, pad: 0x1e293b, roadStyle: 'asphalt',   under: 0x1e293b, tileA: '#1e293b', tileB: '#334155', lamps: true },
    balap:           { shape: 'grand_overpass',    label: '🏟️ Sirkuit 2 Lantai',      support: 'bridge', tunnel: 'glass',   biome: 'race',      pillar: 0x64748b, accent: 0xef4444, slopeTop: 0x22c55e, slopeBot: 0x166534, pad: 0x1e293b, roadStyle: 'racing',    under: 0x111827, tileA: '#1f2937', tileB: '#374151', lamps: true },
    naga:            { shape: 'grand_spiral',      label: '🌀 Puncak Gunung Naga',    support: 'cliff',  tunnel: 'rock',    biome: 'volcano',   pillar: 0x292524, accent: 0xf97316, slopeTop: 0x57534e, slopeBot: 0x1c1917, pad: 0x292524, roadStyle: 'lava',      under: 0x1c1917, tileA: '#292524', tileB: '#44403c', lamps: false },
    salju:           { shape: 'grand_spiral',      label: '❄️ Puncak Gunung Salju',   support: 'cliff',  tunnel: 'ice',     biome: 'snow',      pillar: 0x64748b, accent: 0x38bdf8, slopeTop: 0xf1f5f9, slopeBot: 0x64748b, pad: 0xe0f2fe, roadStyle: 'ice',       under: 0x475569, tileA: '#0f172a', tileB: '#1e3a8a', lamps: false },
    konoha:          { shape: 'scenic_serpentine', label: '🍃 Lembah Desa Konoha',    support: 'cliff',  tunnel: 'rock',    biome: 'konoha',    pillar: 0x78350f, accent: 0x92400e, slopeTop: 0x65a30d, slopeBot: 0x78350f, pad: 0x15803d, roadStyle: 'stone',     under: 0x57534e, tileA: '#292524', tileB: '#3f3f46', lamps: false },
    bajak_laut:      { shape: 'stunt_figure8',     label: '🏴‍☠️ Jembatan Pulau Harta', support: 'bridge', tunnel: 'pergola', biome: 'beach',     pillar: 0x78350f, accent: 0xd97706, slopeTop: 0xeab308, slopeBot: 0x92400e, pad: 0xb45309, roadStyle: 'wood',      under: 0x451a03, tileA: '#451a03', tileB: '#713f12', lamps: false },
    pantai:          { shape: 'scenic_serpentine', label: '🏖️ Dermaga Bukit Pantai',  support: 'cliff',  tunnel: 'pergola', biome: 'beach',     pillar: 0x92400e, accent: 0xb45309, slopeTop: 0xf5d08a, slopeBot: 0xa16207, pad: 0xd97706, roadStyle: 'wood',      under: 0x78350f, tileA: '#0369a1', tileB: '#0284c7', lamps: false },
    bikinibottom:    { shape: 'scenic_serpentine', label: '🌊 Lembah Bikini Bottom',  support: 'cliff',  tunnel: 'aqua',    biome: 'coral',     pillar: 0x0e7490, accent: 0x38bdf8, slopeTop: 0xfde08a, slopeBot: 0xb48a3e, pad: 0xd97706, roadStyle: 'coral',     under: 0x0e7490, tileA: '#0f766e', tileB: '#0369a1', lamps: false },
    laut:            { shape: 'grand_spiral',      label: '🐚 Spiral Terumbu Laut',   support: 'cliff',  tunnel: 'aqua',    biome: 'coral',     pillar: 0x0369a1, accent: 0x22d3ee, slopeTop: 0x0ea5e9, slopeBot: 0x0c4a6e, pad: 0x0c4a6e, roadStyle: 'coral',     under: 0x082f49, tileA: '#0c4a6e', tileB: '#155e75', lamps: false },
    nusantara:       { shape: 'scenic_serpentine', label: '⛰️ Terasering Nusantara',  support: 'cliff',  tunnel: 'pergola', biome: 'nusantara', pillar: 0x78350f, accent: 0xd97706, slopeTop: 0x65a30d, slopeBot: 0x5c4033, pad: 0x15803d, roadStyle: 'batik',     under: 0x713f12, tileA: '#14532d', tileB: '#166534', lamps: false },
    purba:           { shape: 'grand_spiral',      label: '🌋 Puncak Gunung Purba',   support: 'cliff',  tunnel: 'rock',    biome: 'volcano',   pillar: 0x44403c, accent: 0xd97706, slopeTop: 0x4d7c0f, slopeBot: 0x44403c, pad: 0x365314, roadStyle: 'stone',     under: 0x292524, tileA: '#3f3f46', tileB: '#52525b', lamps: false },
    permen:          { shape: 'scenic_serpentine', label: '🍭 Bukit Dunia Permen',    support: 'cliff',  tunnel: 'candy',   biome: 'candy',     pillar: 0xec4899, accent: 0xf472b6, slopeTop: 0xfbcfe8, slopeBot: 0xdb2777, pad: 0xf472b6, roadStyle: 'candy',     under: 0xbe185d, tileA: '#be185d', tileB: '#db2777', lamps: false },
    taman:           { shape: 'scenic_serpentine', label: '🌳 Bukit Taman Ceria',     support: 'cliff',  tunnel: 'pergola', biome: 'garden',    pillar: 0x16a34a, accent: 0x4ade80, slopeTop: 0x4ade80, slopeBot: 0x6b4f35, pad: 0x22c55e, roadStyle: 'garden',    under: 0x15803d, tileA: '#166534', tileB: '#15803d', lamps: false },
    angkasa:         { shape: 'grand_spiral',      label: '🪐 Orbit Luar Angkasa',    support: 'bridge', tunnel: 'glass',   biome: 'space',     pillar: 0x312e81, accent: 0x22d3ee, slopeTop: 0x312e81, slopeBot: 0x0f172a, pad: 0x1e1b4b, roadStyle: 'neon',      under: 0x0f172a, tileA: '#1e1b4b', tileB: '#312e81', lamps: true }
  };

  function getTrackSpec(themeId) {
    const tid = themeId || (typeof currentThemeId !== 'undefined' ? currentThemeId : 'kota');
    return ARENA_TRACK_MAP[tid] || ARENA_TRACK_MAP.nusantara;
  }

  // -----------------------------------------------------------------------
  // 2. 4 POLA LINTASAN 3D KURASI TERBAIK (NYAMAN, LEGA & PROPORSIONAL)
  // -----------------------------------------------------------------------
  function buildRawControlPoints(shape) {
    const pts = [];

    if (shape === 'grand_spiral') {
      for (let i = 0; i <= 45; i++) {
        const u = i / 45;
        const ang = 0.65 * Math.PI - u * 2.75 * Math.PI * 2;
        const r = 12.6 - u * 10.6;
        const y = 0.82 + 4.45 * Math.pow(u, 1.08) + Math.sin(u * Math.PI * 4) * 0.08;
        pts.push(new THREE.Vector3(Math.cos(ang) * r, y, Math.sin(ang) * r * 0.92));
      }
      return pts;
    }

    if (shape === 'grand_overpass') {
      for (let i = 0; i <= 25; i++) {
        const u = i / 25, ang = 0.68 * Math.PI - u * 1.60 * Math.PI;
        const c = Math.cos(ang), s = Math.sin(ang);
        pts.push(new THREE.Vector3(
          Math.sign(c) * Math.pow(Math.abs(c), 0.84) * 12.2,
          0.80 + 0.22 * Math.pow(Math.sin(u * Math.PI * 2), 2) + u * 0.42,
          Math.sign(s) * Math.pow(Math.abs(s), 0.84) * 10.8
        ));
      }
      for (let i = 1; i <= 33; i++) {
        const u = i / 33, ang = (0.68 - 1.60) * Math.PI - u * 2.75 * Math.PI;
        let rx, rz, y;
        if (u < 0.20) {
          const tt = u / 0.20; rx = 12.2 * (1 - tt) + 7.4 * tt; rz = 10.8 * (1 - tt) + 6.4 * tt; y = 1.22 + 2.55 * tt;
        } else if (u < 0.68) {
          const tt = (u - 0.20) / 0.48; rx = 7.4 - 0.5 * tt; rz = 6.4 - 0.5 * tt; y = 3.77 + 0.82 * tt + Math.sin(tt * Math.PI * 2) * 0.12;
        } else {
          const tt = (u - 0.68) / 0.32; rx = 6.9 * (1 - tt) + 2.4 * tt; rz = 5.9 * (1 - tt) + 2.0 * tt; y = 4.59 + 0.85 * tt;
        }
        const c = Math.cos(ang), s = Math.sin(ang);
        pts.push(new THREE.Vector3(Math.sign(c) * Math.pow(Math.abs(c), 0.84) * rx, y, Math.sign(s) * Math.pow(Math.abs(s), 0.84) * rz));
      }
      return pts;
    }

    if (shape === 'stunt_figure8') {
      return [
        [-9.8, 0.80,  9.0], [ -3.4, 0.80, 10.0], [  3.6, 0.82,  9.8], [  9.6, 0.92,  8.0],
        [11.4, 1.02,  3.2], [ 10.4, 1.04, -2.0], [  5.2, 0.88, -2.2], [  0.2, 0.80, -0.2],
        [-4.8, 0.90,  2.4], [ -9.8, 1.12,  4.4], [-11.6, 1.44,  0.4], [-10.8, 1.84, -5.4],
        [-7.0, 2.26, -9.4], [ -0.8, 2.60,-10.4], [  5.8, 3.00, -9.8], [ 10.8, 3.65, -7.2],
        [ 7.4, 4.30, -5.0], [  0.2, 4.65, -0.2], [ -5.2, 4.30,  5.0], [ -0.6, 4.10,  7.0],
        [ 5.4, 4.20,  6.2], [  8.0, 4.50,  2.2], [  4.0, 4.95,  2.0]
      ].map(p => new THREE.Vector3(p[0], p[1], p[2]));
    }

    // Default: scenic_serpentine — Lembah Terasering 5 Tingkat Melengkung Alami di Dalam Pulau!
    const rows = [
      { z:  9.2, y: 0.80, x0:  -8.2, x1:   8.2, amp:  0.75 },
      { z:  4.6, y: 1.55, x0:  10.4, x1: -10.4, amp: -0.75 },
      { z:  0.0, y: 2.40, x0: -11.0, x1:  11.0, amp:  0.75 },
      { z: -4.6, y: 3.35, x0:  10.2, x1: -10.2, amp: -0.75 },
      { z: -9.2, y: 4.40, x0:  -8.0, x1:   8.0, amp:  0.65 }
    ];
    rows.forEach((row, idx) => {
      for (let k = 0; k <= 6; k++) {
        const u = k / 6, x = row.x0 + (row.x1 - row.x0) * u;
        pts.push(new THREE.Vector3(x, row.y + u * 0.34 + Math.sin(u * Math.PI) * 0.12, row.z + Math.sin(u * Math.PI) * row.amp));
      }
      if (idx < rows.length - 1) {
        const nr = rows[idx + 1];
        pts.push(new THREE.Vector3(row.x1 + (row.x1 > 0 ? 1.25 : -1.25), (row.y + 0.34 + nr.y) * 0.5, (row.z + nr.z) * 0.5));
      }
    });
    return pts;
  }

  function buildScaledControlPoints(shape) {
    const raw = buildRawControlPoints(shape);
    const sc = getLengthScale();
    const ySc = 1 + (boardLength - 100) * 0.0010;
    return raw.map(v => new THREE.Vector3(v.x * sc, v.y * ySc, v.z * sc));
  }

  // -----------------------------------------------------------------------
  // 3. PAPAN ULTRA-RINGAN (1 TEXTURE ATLAS KOTAK 1–150 + JALAN NATURAL)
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
      ctx.fillStyle = '#713f12'; ctx.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 256; y += 32) {
        ctx.fillStyle = (y / 32) % 2 === 0 ? '#a16207' : '#b45309';
        ctx.fillRect(14, y + 2, 228, 27);
        ctx.fillStyle = 'rgba(69,26,3,0.35)';
        ctx.fillRect(14, y + 28, 228, 3);
      }
      ctx.fillStyle = '#78350f'; ctx.fillRect(0, 0, 14, 256); ctx.fillRect(242, 0, 14, 256);
    } else if (styleKey === 'candy') {
      const grad = ctx.createLinearGradient(0, 0, 256, 0);
      grad.addColorStop(0, '#f472b6'); grad.addColorStop(0.5, '#fce7f3'); grad.addColorStop(1, '#f472b6');
      ctx.fillStyle = grad; ctx.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 256; y += 32) { ctx.fillStyle = (y / 32) % 2 === 0 ? '#ffffff' : '#ec4899'; ctx.fillRect(0, y, 20, 32); ctx.fillRect(236, y, 20, 32); }
    } else if (styleKey === 'ice') {
      const grad = ctx.createLinearGradient(0, 0, 256, 0);
      grad.addColorStop(0, '#7dd3fc'); grad.addColorStop(0.5, '#f0f9ff'); grad.addColorStop(1, '#7dd3fc');
      ctx.fillStyle = grad; ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = 'rgba(56,189,248,0.35)'; ctx.lineWidth = 4;
      for (let y = 0; y < 256; y += 48) { ctx.beginPath(); ctx.moveTo(20, y); ctx.lineTo(236, y + 24); ctx.stroke(); }
    } else if (styleKey === 'lava') {
      ctx.fillStyle = '#292524'; ctx.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 256; y += 32) {
        ctx.fillStyle = (y / 32) % 2 === 0 ? '#44403c' : '#3b3734';
        ctx.fillRect(14, y + 2, 228, 28);
      }
      ctx.fillStyle = '#ea580c'; ctx.fillRect(0, 0, 12, 256); ctx.fillRect(244, 0, 12, 256);
    } else if (styleKey === 'neon') {
      ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = '#22d3ee'; ctx.fillRect(0, 0, 14, 256); ctx.fillRect(242, 0, 14, 256);
      ctx.fillStyle = '#6366f1'; ctx.fillRect(124, 0, 8, 256);
    } else if (styleKey === 'batik') {
      ctx.fillStyle = '#92400e'; ctx.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 256; y += 32) {
        ctx.fillStyle = (y / 32) % 2 === 0 ? '#b45309' : '#a16207';
        ctx.fillRect(16, y + 2, 224, 28);
      }
      ctx.fillStyle = '#fbbf24'; ctx.fillRect(0, 0, 12, 256); ctx.fillRect(244, 0, 12, 256);
    } else if (styleKey === 'garden') {
      ctx.fillStyle = '#d6d3d1'; ctx.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 256; y += 42) {
        ctx.fillStyle = (y / 42) % 2 === 0 ? '#e7e5e4' : '#d6d3d1';
        ctx.fillRect(16, y + 3, 224, 34);
      }
      ctx.fillStyle = '#16a34a'; ctx.fillRect(0, 0, 14, 256); ctx.fillRect(242, 0, 14, 256);
    } else if (styleKey === 'stone') {
      ctx.fillStyle = '#78716c'; ctx.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 256; y += 32) {
        ctx.fillStyle = (y / 32) % 2 === 0 ? '#a8a29e' : '#9c9690';
        ctx.fillRect(14, y + 2, 228, 28);
      }
      ctx.fillStyle = '#57534e'; ctx.fillRect(0, 0, 12, 256); ctx.fillRect(244, 0, 12, 256);
    } else if (styleKey === 'coral') {
      ctx.fillStyle = '#0369a1'; ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = '#0284c7'; ctx.fillRect(14, 0, 228, 256);
      ctx.fillStyle = '#7dd3fc'; ctx.fillRect(0, 0, 12, 256); ctx.fillRect(244, 0, 12, 256);
    } else {
      ctx.fillStyle = '#334155'; ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = '#38bdf8'; ctx.fillRect(0, 0, 12, 256); ctx.fillRect(244, 0, 12, 256);
      ctx.fillStyle = '#facc15';
      for (let y = 16; y < 256; y += 64) ctx.fillRect(123, y, 10, 32);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 4; tex.userData = { _keepAlive: true };
    roadTexCache.set(styleKey, tex);
    return tex;
  }

  function getCityWindowTexture() {
    const key = '__city_win_tex__';
    if (roadTexCache.has(key)) return roadTexCache.get(key);
    const c = document.createElement('canvas'); c.width = 128; c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#1e293b'; ctx.fillRect(0, 0, 128, 256);
    for (let y = 12; y < 246; y += 22) {
      for (let x = 12; x < 116; x += 26) {
        const lit = ((x * 7 + y * 13) % 5) !== 0;
        ctx.fillStyle = lit ? (((x + y) % 3 === 0) ? '#fef08a' : '#38bdf8') : '#0f172a';
        ctx.fillRect(x, y, 16, 12);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.userData = { _keepAlive: true };
    roadTexCache.set(key, tex);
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
      const num = i + 1, col = i % GRID, row = Math.floor(i / GRID);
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

      const cx = p.x + upN.x * 0.05, cy = p.y + upN.y * 0.05, cz = p.z + upN.z * 0.05;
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

      const inW = halfW * 0.86;
      underPos.push(lx, yTop, lz, pt.x - right.x * inW, yBot, pt.z - right.z * inW, pt.x + right.x * inW, yBot, pt.z + right.z * inW, rx, yTop, rz);

      const cOut = halfW + 0.11, yCurb = yTop + 0.08;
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
    const tileSz = maxT <= 100 ? 0.98 : (maxT <= 125 ? 0.89 : 0.82);

    if (currentBoardMode === 'klasik') {
      let minX = 999, maxX = -999, minZ = 999, maxZ = -999;
      tilePositions.forEach(p => { if (p.x < minX) minX = p.x; if (p.x > maxX) maxX = p.x; if (p.z < minZ) minZ = p.z; if (p.z > maxZ) maxZ = p.z; });
      const base = new THREE.Mesh(new THREE.BoxGeometry((maxX - minX) + 2.8, 0.46, (maxZ - minZ) + 2.8), new THREE.MeshLambertMaterial({ color: spec.pad }));
      base.position.set((minX + maxX) * 0.5, 0.14, (minZ + maxZ) * 0.5); base.receiveShadow = true;
      boardGroup.add(base);
    } else if (typeof currentPathCurve !== 'undefined' && currentPathCurve) {
      const topMat = new THREE.MeshLambertMaterial({ map: getThemedRoadTexture(spec.roadStyle), side: THREE.DoubleSide });
      const underMat = new THREE.MeshLambertMaterial({ color: spec.under, side: THREE.DoubleSide });
      const curbMat = spec.lamps
        ? new THREE.MeshBasicMaterial({ color: spec.accent, side: THREE.DoubleSide })
        : new THREE.MeshLambertMaterial({ color: spec.accent, side: THREE.DoubleSide });
      const segs = Math.min(250, Math.max(160, Math.round(maxT * 1.7)));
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
        const cols = maxT === 125 ? 13 : 15, rows = Math.ceil(maxT / cols), step = 1.44, pts = [];
        for (let i = 0; i < maxT; i++) {
          const r = Math.floor(i / cols), cRaw = i % cols, c = (r % 2 === 0) ? cRaw : (cols - 1 - cRaw);
          pts.push(new THREE.Vector3((c - (cols - 1) * 0.5) * step, 0.44, ((rows - 1) * 0.5 - r) * step));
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
      if (!Array.isArray(tilePositions) || !tilePositions.length) return new THREE.Vector3(0, 0.80, 0);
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
      return new THREE.Vector3(base.x + Math.cos(ang) * 0.32, base.y, base.z + Math.sin(ang) * 0.32);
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
  // 6. ANTI-KEDIP (Z-FIGHTING FIX) + PENATA ORNAMEN UTUH + AUTO X-RAY
  // -----------------------------------------------------------------------
  const archGroup = new THREE.Group();
  archGroup.name = 'ut3d_track_architecture';
  const tunnelGroup = new THREE.Group();
  tunnelGroup.name = 'ut3d_tunnels';
  let groupsAttached = false;
  let activeTunnels = [];
  let sceneryClusters = [];
  const fadedSceneryMats = new Map();

  function restoreFadedScenery() {
    if (!fadedSceneryMats.size) return;
    fadedSceneryMats.forEach((orig, mat) => {
      if (!mat) return;
      mat.opacity = orig.opacity;
      mat.depthWrite = orig.depthWrite;
      if (mat.transparent !== orig.transparent) { mat.transparent = orig.transparent; mat.needsUpdate = true; }
    });
    fadedSceneryMats.clear();
  }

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

  function collectDirectSceneryUnits(protSet) {
    const units = [];
    const tmpB = new THREE.Box3();
    function inspect(node, depth) {
      if (!node || !node.visible || protSet.has(node) || node.isLight || node.isCamera) return;
      if (node.isMesh) { units.push(node); return; }
      if (!node.children || !node.children.length) return;
      tmpB.setFromObject(node);
      if (tmpB.isEmpty()) return;
      const isWorldContainer = depth < 2 && node.children.length >= 3 &&
        tmpB.min.x < -10 && tmpB.max.x > 10 && tmpB.min.z < -10 && tmpB.max.z > 10;
      if (isWorldContainer) node.children.forEach(ch => inspect(ch, depth + 1));
      else units.push(node);
    }
    scene.children.forEach(ch => inspect(ch, 0));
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

  function shiftUnitWorldXYZ(unit, dx, dy, dz, parScale) {
    if (unit.parent) {
      unit.parent.getWorldScale(parScale);
      unit.position.x += dx / (Math.abs(parScale.x) > 0.01 ? parScale.x : 1);
      unit.position.y += dy / (Math.abs(parScale.y) > 0.01 ? parScale.y : 1);
      unit.position.z += dz / (Math.abs(parScale.z) > 0.01 ? parScale.z : 1);
    } else {
      unit.position.x += dx; unit.position.y += dy; unit.position.z += dz;
    }
  }

  function refreshClusterBox(cl) {
    cl.box.makeEmpty();
    cl.units.forEach(u => { u.updateMatrixWorld(true); cl.box.expandByObject(u); });
    cl.box.getCenter(cl.center);
    cl.box.getSize(cl.size);
  }

  function arrangeNaturalScenery() {
    restoreFadedScenery();
    sceneryClusters = [];
    if (typeof scene === 'undefined' || !scene || !Array.isArray(tilePositions) || tilePositions.length < 20) return;

    let trackMaxR = 12.2;
    for (let i = 0; i < tilePositions.length; i++) {
      const r = Math.hypot(tilePositions[i].x, tilePositions[i].z);
      if (r > trackMaxR) trackMaxR = r;
    }

    // FIX 1 ANTI-KEDIP: Tingkatkan presisi depth buffer GPU HP 6x lipat (near=0.65, far=210)!
    if (typeof camera !== 'undefined' && camera) {
      if (camera.near < 0.65 || camera.far < 190 || camera.far > 230) {
        camera.near = 0.65;
        camera.far = 210;
        camera.updateProjectionMatrix();
      }
    }
    if (scene.fog && scene.fog.far !== undefined) {
      scene.fog.near = Math.max(scene.fog.near || 32, trackMaxR * 2.2);
      scene.fog.far = Math.max(scene.fog.far || 100, trackMaxR * 5.6);
    }

    const protSet = buildGameProtectedSet();
    const rawUnits = collectDirectSceneryUnits(protSet);
    const items = [];
    const flatLayers = [];
    const tmpBox = new THREE.Box3(), tmpSz = new THREE.Vector3(), tmpCtr = new THREE.Vector3();
    const parScale = new THREE.Vector3(), wPos = new THREE.Vector3();

    rawUnits.forEach(unit => {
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

      // Kumpulkan lapisan datar (laut, lava, pasir, rumput, pulau) agar jarak vertikalnya TERJAGA & ANTI-KEDIP!
      if (unit.isMesh && maxXZ >= 16 && tmpSz.y <= 5.5 && tmpBox.max.y <= 2.2) {
        flatLayers.push({ unit, maxY: tmpBox.max.y, maxXZ });
        return;
      }

      if (maxXZ > 38 || tmpBox.min.y > 9.5) return;
      items.push({ unit, box: tmpBox.clone() });
    });

    // FIX 2 ANTI-KEDIP: Skala seragam (pulau tidak menelan laut/lava) + pisahkan tinggi tiap lapisan minimal 0.18!
    if (flatLayers.length) {
      const uniformGroundScale = boardLength <= 100 ? 1.0 : (boardLength <= 125 ? 1.07 : 1.14);
      flatLayers.sort((a, b) => b.maxY - a.maxY); // Dari paling atas ke paling bawah

      const topShift = flatLayers[0].maxY > 0.20 ? (0.20 - flatLayers[0].maxY) : 0;
      let prevFinalMaxY = 999;

      flatLayers.forEach((layer, idx) => {
        const u = layer.unit;
        if (uniformGroundScale > 1.001) {
          u.scale.x = u.userData._utOrigScale.x * uniformGroundScale;
          u.scale.z = u.userData._utOrigScale.z * uniformGroundScale;
        }
        let targetMaxY = layer.maxY + topShift;
        if (idx > 0 && targetMaxY > prevFinalMaxY - 0.18) {
          targetMaxY = prevFinalMaxY - 0.18;
        }
        const dy = targetMaxY - layer.maxY;
        if (Math.abs(dy) > 0.001) shiftUnitWorldXYZ(u, 0, dy, 0, parScale);
        prevFinalMaxY = targetMaxY;
      });
    }

    // Union-Find Spatial Clustering: Ikat bangunan/tebing/pohon yang saling menempel jadi 1 kesatuan utuh!
    const N = items.length;
    const parent = Array.from({ length: N }, (_, i) => i);
    function find(i) { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; }
    function unite(a, b) { const ra = find(a), rb = find(b); if (ra !== rb) parent[ra] = rb; }

    const padXZ = 0.90, padY = 2.4;
    for (let i = 0; i < N; i++) {
      const a = items[i].box;
      for (let j = i + 1; j < N; j++) {
        const b = items[j].box;
        if (a.min.x - padXZ <= b.max.x && a.max.x + padXZ >= b.min.x &&
            a.min.z - padXZ <= b.max.z && a.max.z + padXZ >= b.min.z &&
            a.min.y - padY  <= b.max.y && a.max.y + padY  >= b.min.y) {
          unite(i, j);
        }
      }
    }

    const clusterMap = new Map();
    for (let i = 0; i < N; i++) {
      const r = find(i);
      if (!clusterMap.has(r)) clusterMap.set(r, []);
      clusterMap.get(r).push(items[i].unit);
    }

    const radialExpand = boardLength <= 100 ? 1.0 : (boardLength <= 125 ? 1.06 : 1.13);

    clusterMap.forEach(units => {
      const cl = { units, box: new THREE.Box3(), center: new THREE.Vector3(), size: new THREE.Vector3() };
      refreshClusterBox(cl);

      const curR = Math.hypot(cl.center.x, cl.center.z);
      if (radialExpand > 1.001 && curR > 7.5) {
        const dx = cl.center.x * (radialExpand - 1);
        const dz = cl.center.z * (radialExpand - 1);
        cl.units.forEach(u => shiftUnitWorldXYZ(u, dx, 0, dz, parScale));
        refreshClusterBox(cl);
      }

      // Geser utuh halus ke arah alami HANYA bila benar-benar menyentuh jalan
      for (let step = 0; step < 6; step++) {
        const { dist, nearTile } = minDistBoxXZToTiles(cl.box);
        if (dist >= 1.65) break;
        let dirX = cl.center.x - (nearTile ? nearTile.x : 0);
        let dirZ = cl.center.z - (nearTile ? nearTile.z : 0);
        if (curR > 10.5) { dirX = dirX * 0.4 + cl.center.x * 0.6; dirZ = dirZ * 0.4 + cl.center.z * 0.6; }
        let dLen = Math.hypot(dirX, dirZ);
        if (dLen < 0.05) { dirX = cl.center.x || 1; dirZ = cl.center.z || 0; dLen = Math.hypot(dirX, dirZ) || 1; }
        const push = Math.max(1.25, (1.85 - dist) + 0.4);
        const sx = (dirX / dLen) * push, sz = (dirZ / dLen) * push;
        cl.units.forEach(u => shiftUnitWorldXYZ(u, sx, 0, sz, parScale));
        refreshClusterBox(cl);
      }

      // Koridor depan kamera (+Z): jaga ketinggian tetap proporsional supaya Kamera Santai lega
      const isFrontCorridor = cl.center.z > trackMaxR * 0.45 && Math.abs(cl.center.x) < trackMaxR * 0.94;
      if (isFrontCorridor && cl.box.max.y > 3.8) {
        const fY = Math.max(0.48, 3.4 / cl.box.max.y);
        const fXZ = 1.0 - (1.0 - fY) * 0.45;
        const cx = cl.center.x, cz = cl.center.z;
        cl.units.forEach(u => {
          u.updateMatrixWorld(true);
          u.getWorldPosition(wPos);
          u.scale.x *= fXZ; u.scale.y *= fY; u.scale.z *= fXZ;
          shiftUnitWorldXYZ(u, (wPos.x - cx) * (fXZ - 1), wPos.y * (fY - 1), (wPos.z - cz) * (fXZ - 1), parScale);
        });
        refreshClusterBox(cl);
      }

      sceneryClusters.push(cl);
    });

    if (typeof shakerGroup !== 'undefined' && shakerGroup && typeof CUP_HOME !== 'undefined' && CUP_HOME) {
      const targetCupX = Math.max(13.6, trackMaxR + 3.4);
      CUP_HOME.x = targetCupX;
      shakerGroup.position.x = targetCupX;
    }
  }

  // Auto X-Ray 200ms (ringan): transparan otomatis jika gedung/tebing/pohon menghalangi garis pandang kamera!
  const _scRay = new THREE.Ray(), _scDir = new THREE.Vector3(), _scTarget = new THREE.Vector3(), _scHitPt = new THREE.Vector3();
  let _lastScXrayAt = 0;

  function scenerySightlineXrayLoop(now) {
    requestAnimationFrame(scenerySightlineXrayLoop);
    if (now - _lastScXrayAt < 200) return;
    _lastScXrayAt = now;

    const hud = document.getElementById('game-hud');
    const inGame = !!(hud && !hud.classList.contains('hidden'));
    const activeP = (inGame && typeof players !== 'undefined' && Array.isArray(players)) ? players[currentPlayerIdx] : null;
    const skip = !activeP || !activeP.mesh || !sceneryClusters.length || typeof camera === 'undefined' || !camera ||
      (typeof isBattleVSActive !== 'undefined' && isBattleVSActive) ||
      (typeof isShakingDice !== 'undefined' && isShakingDice);

    if (skip) { restoreFadedScenery(); return; }

    const pPos = activeP.mesh.position;
    _scTarget.set(pPos.x, pPos.y + 0.75, pPos.z);
    _scDir.subVectors(_scTarget, camera.position);
    const distToPlayer = _scDir.length();
    if (distToPlayer < 1.5) { restoreFadedScenery(); return; }
    _scDir.divideScalar(distToPlayer);
    _scRay.set(camera.position, _scDir);

    const nextFade = new Set();
    for (let i = 0; i < sceneryClusters.length; i++) {
      const cl = sceneryClusters[i];
      if (_scRay.intersectBox(cl.box, _scHitPt)) {
        if (camera.position.distanceTo(_scHitPt) < distToPlayer - 0.85) {
          cl.units.forEach(u => {
            u.traverse(ch => {
              if (!ch.isMesh || !ch.material) return;
              (Array.isArray(ch.material) ? ch.material : [ch.material]).forEach(m => { if (m && m.opacity !== undefined) nextFade.add(m); });
            });
          });
        }
      }
    }

    fadedSceneryMats.forEach((orig, mat) => {
      if (!nextFade.has(mat)) {
        mat.opacity = orig.opacity; mat.depthWrite = orig.depthWrite;
        if (mat.transparent !== orig.transparent) { mat.transparent = orig.transparent; mat.needsUpdate = true; }
        fadedSceneryMats.delete(mat);
      }
    });

    nextFade.forEach(mat => {
      if (!fadedSceneryMats.has(mat)) {
        fadedSceneryMats.set(mat, { transparent: mat.transparent, opacity: mat.opacity, depthWrite: mat.depthWrite });
        if (!mat.transparent) { mat.transparent = true; mat.needsUpdate = true; }
      }
      mat.depthWrite = false; mat.opacity = 0.20;
    });
  }
  requestAnimationFrame(scenerySightlineXrayLoop);

  // -----------------------------------------------------------------------
  // 7. LERENG TEBING BERGRADASI (VERTEX COLORS) + ORNAMEN LEMBAH + TEROWONGAN
  // -----------------------------------------------------------------------
  function hasLowerRoadUnder(idx, x, z, y) {
    for (let j = 0; j < tilePositions.length; j += 2) {
      if (Math.abs(j - idx) < 6) continue;
      const o = tilePositions[j];
      if (o.y < y - 0.6 && Math.hypot(o.x - x, o.z - z) < 2.5) return true;
    }
    return false;
  }

  function hasLowerRoadAtPoint(u, pt) {
    return hasLowerRoadUnder(Math.round(u * (tilePositions.length - 1)), pt.x, pt.z, pt.y);
  }

  function nearestOtherTrackDist(u, px, pz) {
    const idx = Math.round(u * (tilePositions.length - 1));
    let best = 99;
    for (let j = 0; j < tilePositions.length; j += 3) {
      if (Math.abs(j - idx) < 7) continue;
      const d = Math.hypot(tilePositions[j].x - px, tilePositions[j].z - pz);
      if (d < best) best = d;
    }
    return best;
  }

  // Lereng bukit/tebing bergradasi 2 warna alami (Vertex Colors — 1 Draw Call, anti-plastik!)
  function buildStrataEmbankmentMesh(curve, halfW, spec) {
    const samples = 110;
    const positions = [], colors = [], indices = [];
    const up = new THREE.Vector3(0, 1, 0), right = new THREE.Vector3();
    const cTop = new THREE.Color(spec.slopeTop || 0x65a30d);
    const cBot = new THREE.Color(spec.slopeBot || 0x57534e);
    let vCount = 0;

    function sampleEdge(i) {
      const u = i / samples;
      const pt = curve.getPointAt(u), tan = curve.getTangentAt(u); tan.y = 0;
      if (tan.lengthSq() < 0.0001) tan.set(0, 0, 1); else tan.normalize();
      right.crossVectors(tan, up).normalize();

      const isBridge = hasLowerRoadAtPoint(u, pt);
      const yTop = pt.y - 0.14;
      const yBot = -0.58; // Menancap dalam di bawah dasar tanah -> anti-melayang & anti-kedip!
      const baseFlare = Math.min(2.1, Math.max(0.60, pt.y * 0.48));
      const ripL = Math.sin(i * 1.45) * 0.16;
      const ripR = Math.cos(i * 1.35) * 0.16;

      const testLx = pt.x - right.x * (halfW + baseFlare * 0.7), testLz = pt.z - right.z * (halfW + baseFlare * 0.7);
      const testRx = pt.x + right.x * (halfW + baseFlare * 0.7), testRz = pt.z + right.z * (halfW + baseFlare * 0.7);
      const nearL = nearestOtherTrackDist(u, testLx, testLz);
      const nearR = nearestOtherTrackDist(u, testRx, testRz);
      const flareL = Math.max(0.28, Math.min(baseFlare + ripL, Math.max(0.32, nearL - 1.35)));
      const flareR = Math.max(0.28, Math.min(baseFlare + ripR, Math.max(0.32, nearR - 1.35)));

      return {
        isBridge,
        TL: [pt.x - right.x * halfW, yTop, pt.z - right.z * halfW],
        BL: [pt.x - right.x * (halfW + flareL), yBot, pt.z - right.z * (halfW + flareL)],
        TR: [pt.x + right.x * halfW, yTop, pt.z + right.z * halfW],
        BR: [pt.x + right.x * (halfW + flareR), yBot, pt.z + right.z * (halfW + flareR)]
      };
    }

    let prev = sampleEdge(0);
    for (let i = 1; i <= samples; i++) {
      const cur = sampleEdge(i);
      if (!prev.isBridge && !cur.isBridge) {
        // Sisi Kiri (TL0, TL1, BL0, BL1)
        positions.push(...prev.TL, ...cur.TL, ...prev.BL, ...cur.BL);
        colors.push(cTop.r, cTop.g, cTop.b, cTop.r, cTop.g, cTop.b, cBot.r, cBot.g, cBot.b, cBot.r, cBot.g, cBot.b);
        indices.push(vCount, vCount + 1, vCount + 2, vCount + 1, vCount + 3, vCount + 2);
        vCount += 4;
        // Sisi Kanan (TR0, BR0, TR1, BR1)
        positions.push(...prev.TR, ...prev.BR, ...cur.TR, ...cur.BR);
        colors.push(cTop.r, cTop.g, cTop.b, cBot.r, cBot.g, cBot.b, cTop.r, cTop.g, cTop.b, cBot.r, cBot.g, cBot.b);
        indices.push(vCount, vCount + 1, vCount + 2, vCount + 1, vCount + 3, vCount + 2);
        vCount += 4;
      }
      prev = cur;
    }

    if (!positions.length) return null;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true;
    return mesh;
  }

  function findNaturalPropPockets(maxCount, seedStr) {
    let maxR = 12.2;
    for (let i = 0; i < tilePositions.length; i++) {
      const r = Math.hypot(tilePositions[i].x, tilePositions[i].z);
      if (r > maxR) maxR = r;
    }
    const endTile = tilePositions[tilePositions.length - 1], startTile = tilePositions[0];
    const rng = typeof seededRand === 'function' ? seededRand(seedStr) : Math.random;
    const cands = [], span = maxR + 2.2;

    for (let x = -span; x <= span; x += 2.5) {
      for (let z = -span; z <= span; z += 2.5) {
        const px = x + (rng() - 0.5) * 0.9, pz = z + (rng() - 0.5) * 0.9;
        const rCenter = Math.hypot(px, pz);
        if (rCenter < 2.2 || rCenter > maxR + 2.4) continue;
        if (pz > maxR * 0.52 && Math.abs(px) < 5.5) continue;
        if (Math.hypot(px - endTile.x, pz - endTile.z) < 2.8) continue;
        if (Math.hypot(px - startTile.x, pz - startTile.z) < 2.8) continue;

        let minD = 99;
        for (let i = 0; i < tilePositions.length; i += 2) {
          const d = Math.hypot(tilePositions[i].x - px, tilePositions[i].z - pz);
          if (d < minD) minD = d;
        }
        if (minD >= 2.55 && minD <= 7.0) cands.push({ x: px, z: pz, d: minD, r: rng() });
      }
    }

    cands.sort((a, b) => (b.d - a.d) + (a.r - b.r) * 1.4);
    const picked = [];
    for (let i = 0; i < cands.length && picked.length < maxCount; i++) {
      if (picked.every(p => Math.hypot(p.x - cands[i].x, p.z - cands[i].z) >= 3.1)) picked.push(cands[i]);
    }
    return picked;
  }

  function buildIntegratedBiomeProps(spec, themeId) {
    const pockets = findNaturalPropPockets(12, `biome_${themeId}_${boardLength}`);
    if (!pockets.length) return;

    const dummy = new THREE.Object3D();
    const biome = spec.biome;
    const rng = typeof seededRand === 'function' ? seededRand(`bprop_${themeId}`) : Math.random;

    if (biome === 'city') {
      const bMat = new THREE.MeshLambertMaterial({ map: getCityWindowTexture() });
      const capMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
      const bInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1.55, 1.0, 1.55), bMat, pockets.length);
      const cInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1.62, 0.12, 1.62), capMat, pockets.length);
      pockets.forEach((p, idx) => {
        const h = (p.z > 4.0 ? 1.8 : 2.6) + rng() * 2.8;
        const w = 0.85 + rng() * 0.35;
        dummy.position.set(p.x, h * 0.5 - 0.30, p.z); dummy.scale.set(w, h, w); dummy.rotation.set(0, 0, 0); dummy.updateMatrix();
        bInst.setMatrixAt(idx, dummy.matrix);
        dummy.position.set(p.x, h - 0.28, p.z); dummy.scale.set(w, 1, w); dummy.updateMatrix();
        cInst.setMatrixAt(idx, dummy.matrix);
        sceneryClusters.push({
          units: [bInst],
          box: new THREE.Box3(new THREE.Vector3(p.x - w, -0.3, p.z - w), new THREE.Vector3(p.x + w, h, p.z + w)),
          center: new THREE.Vector3(p.x, h * 0.5, p.z), size: new THREE.Vector3(w * 2, h, w * 2)
        });
      });
      bInst.instanceMatrix.needsUpdate = true; bInst.frustumCulled = false;
      cInst.instanceMatrix.needsUpdate = true; cInst.frustumCulled = false;
      archGroup.add(bInst, cInst);
      return;
    }

    if (biome === 'volcano' || biome === 'canyon') {
      const rockMat = new THREE.MeshLambertMaterial({ color: biome === 'canyon' ? 0xb45309 : 0x44403c, flatShading: true });
      const tipMat = new THREE.MeshLambertMaterial({ color: biome === 'canyon' ? 0xd97706 : 0x78716c, flatShading: true });
      const rInst = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.85, 0), rockMat, pockets.length);
      const tInst = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.45, 0), tipMat, pockets.length);
      pockets.forEach((p, idx) => {
        const sc = 0.75 + rng() * 0.55;
        dummy.position.set(p.x, 0.25 * sc, p.z); dummy.scale.set(sc * 1.15, sc * 1.35, sc); dummy.rotation.set(0, rng() * 6, 0); dummy.updateMatrix();
        rInst.setMatrixAt(idx, dummy.matrix);
        dummy.position.set(p.x + 0.52, 0.14, p.z + 0.35); dummy.scale.setScalar(0.65 + rng() * 0.45); dummy.updateMatrix();
        tInst.setMatrixAt(idx, dummy.matrix);
      });
      rInst.instanceMatrix.needsUpdate = true; rInst.frustumCulled = false;
      tInst.instanceMatrix.needsUpdate = true; tInst.frustumCulled = false;
      archGroup.add(rInst, tInst);
      return;
    }

    if (biome === 'snow') {
      const trunkMat = new THREE.MeshLambertMaterial({ color: 0x78350f });
      const pineMat = new THREE.MeshLambertMaterial({ color: 0x0f766e, flatShading: true });
      const snowCapMat = new THREE.MeshLambertMaterial({ color: 0xf0f9ff, flatShading: true });
      const trInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.14, 0.22, 0.75, 6), trunkMat, pockets.length);
      const pInst = new THREE.InstancedMesh(new THREE.ConeGeometry(0.82, 1.95, 6), pineMat, pockets.length);
      const sInst = new THREE.InstancedMesh(new THREE.ConeGeometry(0.52, 0.85, 6), snowCapMat, pockets.length);
      pockets.forEach((p, idx) => {
        const sc = 0.75 + rng() * 0.45;
        dummy.rotation.set(0, rng() * 6, 0);
        dummy.position.set(p.x, 0.12 * sc, p.z); dummy.scale.setScalar(sc); dummy.updateMatrix(); trInst.setMatrixAt(idx, dummy.matrix);
        dummy.position.set(p.x, 1.25 * sc, p.z); dummy.updateMatrix(); pInst.setMatrixAt(idx, dummy.matrix);
        dummy.position.set(p.x, 1.88 * sc, p.z); dummy.updateMatrix(); sInst.setMatrixAt(idx, dummy.matrix);
      });
      [trInst, pInst, sInst].forEach(im => { im.instanceMatrix.needsUpdate = true; im.frustumCulled = false; });
      archGroup.add(trInst, pInst, sInst);
      return;
    }

    if (biome === 'candy') {
      const stickMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
      const headMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
      const stInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.08, 0.08, 1.65, 6), stickMat, pockets.length);
      const hdInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.62, 0.62, 0.22, 12), headMat, pockets.length);
      const cols = [0xec4899, 0x38bdf8, 0xfacc15, 0xa855f7, 0x4ade80];
      pockets.forEach((p, idx) => {
        const sc = 0.78 + rng() * 0.40;
        dummy.rotation.set(0, rng() * 3, 0);
        dummy.position.set(p.x, 0.58 * sc, p.z); dummy.scale.setScalar(sc); dummy.updateMatrix(); stInst.setMatrixAt(idx, dummy.matrix);
        dummy.rotation.set(Math.PI / 2, rng() * 3, 0);
        dummy.position.set(p.x, 1.65 * sc, p.z); dummy.updateMatrix(); hdInst.setMatrixAt(idx, dummy.matrix);
        hdInst.setColorAt(idx, new THREE.Color(cols[idx % cols.length]));
      });
      stInst.instanceMatrix.needsUpdate = true; stInst.frustumCulled = false;
      hdInst.instanceMatrix.needsUpdate = true; hdInst.frustumCulled = false;
      if (hdInst.instanceColor) hdInst.instanceColor.needsUpdate = true;
      archGroup.add(stInst, hdInst);
      return;
    }

    if (biome === 'coral') {
      const rockMat = new THREE.MeshLambertMaterial({ color: 0x0e7490, flatShading: true });
      const coralMat = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true });
      const rInst = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.72, 0), rockMat, pockets.length);
      const cInst = new THREE.InstancedMesh(new THREE.ConeGeometry(0.30, 1.35, 5), coralMat, pockets.length);
      const cols = [0xf472b6, 0xfb923c, 0x38bdf8, 0xa78bfa, 0x4ade80];
      pockets.forEach((p, idx) => {
        const sc = 0.75 + rng() * 0.5;
        dummy.rotation.set(0, rng() * 6, 0);
        dummy.position.set(p.x, 0.14 * sc, p.z); dummy.scale.set(sc * 1.2, sc * 0.7, sc); dummy.updateMatrix(); rInst.setMatrixAt(idx, dummy.matrix);
        dummy.position.set(p.x, 0.80 * sc, p.z); dummy.scale.set(sc, sc * 1.05, sc); dummy.updateMatrix(); cInst.setMatrixAt(idx, dummy.matrix);
        cInst.setColorAt(idx, new THREE.Color(cols[idx % cols.length]));
      });
      rInst.instanceMatrix.needsUpdate = true; rInst.frustumCulled = false;
      cInst.instanceMatrix.needsUpdate = true; cInst.frustumCulled = false;
      if (cInst.instanceColor) cInst.instanceColor.needsUpdate = true;
      archGroup.add(rInst, cInst);
      return;
    }

    if (biome === 'space') {
      const astMat = new THREE.MeshLambertMaterial({ color: 0x475569, flatShading: true });
      const cryMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
      const aInst = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.65, 0), astMat, pockets.length);
      const cInst = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.28, 0), cryMat, pockets.length);
      pockets.forEach((p, idx) => {
        const sc = 0.7 + rng() * 0.5, y = 0.55 + rng() * 1.6;
        dummy.rotation.set(rng() * 3, rng() * 3, 0);
        dummy.position.set(p.x, y, p.z); dummy.scale.setScalar(sc); dummy.updateMatrix(); aInst.setMatrixAt(idx, dummy.matrix);
        dummy.position.set(p.x, y + 0.70 * sc, p.z); dummy.scale.setScalar(sc * 0.8); dummy.updateMatrix(); cInst.setMatrixAt(idx, dummy.matrix);
      });
      aInst.instanceMatrix.needsUpdate = true; aInst.frustumCulled = false;
      cInst.instanceMatrix.needsUpdate = true; cInst.frustumCulled = false;
      archGroup.add(aInst, cInst);
      return;
    }

    // Alam Tropis / Pantai / Konoha / Nusantara / Taman: Pohon & Batu Natural!
    const isSakura = biome === 'konoha' || biome === 'garden';
    const isBeach = biome === 'beach';
    const trunkMat = new THREE.MeshLambertMaterial({ color: 0x78350f });
    const leafMat = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true });
    const trInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.11, 0.19, isBeach ? 1.9 : 1.1, 6), trunkMat, pockets.length);
    const lfInst = new THREE.InstancedMesh(
      isBeach ? new THREE.ConeGeometry(1.05, 0.52, 6) : new THREE.DodecahedronGeometry(0.82, 0),
      leafMat, pockets.length
    );
    const leafCols = isSakura ? [0xf9a8d4, 0x4ade80, 0xf472b6, 0x22c55e]
      : (isBeach ? [0x16a34a, 0x22c55e, 0x15803d] : [0x15803d, 0x16a34a, 0x65a30d, 0x22c55e]);

    pockets.forEach((p, idx) => {
      const sc = 0.75 + rng() * 0.42;
      dummy.rotation.set(isBeach ? 0.12 : 0, rng() * 6, 0);
      dummy.position.set(p.x, (isBeach ? 0.65 : 0.30) * sc, p.z); dummy.scale.setScalar(sc); dummy.updateMatrix();
      trInst.setMatrixAt(idx, dummy.matrix);
      dummy.rotation.set(0, rng() * 6, 0);
      dummy.position.set(p.x, (isBeach ? 1.65 : 1.22) * sc, p.z); dummy.scale.set(sc * 1.05, sc * 0.9, sc * 1.05); dummy.updateMatrix();
      lfInst.setMatrixAt(idx, dummy.matrix);
      lfInst.setColorAt(idx, new THREE.Color(leafCols[idx % leafCols.length]));
    });
    trInst.instanceMatrix.needsUpdate = true; trInst.frustumCulled = false;
    lfInst.instanceMatrix.needsUpdate = true; lfInst.frustumCulled = false;
    if (lfInst.instanceColor) lfInst.instanceColor.needsUpdate = true;
    archGroup.add(trInst, lfInst);
  }

  function buildTrackArchitecture(themeId) {
    if (typeof scene === 'undefined' || !scene) return;
    if (!groupsAttached) { groupsAttached = true; scene.add(archGroup, tunnelGroup); }
    safeDisposeGroup(archGroup);
    if (currentBoardMode === 'klasik' || !Array.isArray(tilePositions) || tilePositions.length < 100) return;

    const spec = getTrackSpec(themeId);
    const tileSz = boardLength <= 100 ? 0.98 : (boardLength <= 125 ? 0.89 : 0.82);
    const roadHalf = tileSz * 0.88;

    const pillarMat = new THREE.MeshLambertMaterial({ color: spec.pillar });
    const accentMat = spec.lamps ? new THREE.MeshBasicMaterial({ color: spec.accent }) : new THREE.MeshLambertMaterial({ color: spec.accent });
    const dummy = new THREE.Object3D();

    // A. LERENG TEBING BERGRADASI ALAMI (untuk arena alam) ATAU PILAR JEMBATAN KOKOH (kota/balap/hotwheels/bajak laut/angkasa)
    if (spec.support === 'cliff' && currentPathCurve) {
      const emb = buildStrataEmbankmentMesh(currentPathCurve, roadHalf, spec);
      if (emb) archGroup.add(emb);
    }

    const pillarList = [];
    const stepPillar = Math.max(6, Math.floor(tilePositions.length / 18));
    for (let i = 4; i < tilePositions.length - 3; i += stepPillar) {
      const p = tilePositions[i];
      if (p.y < 1.25 || hasLowerRoadUnder(i, p.x, p.z, p.y)) continue;
      if (spec.support === 'cliff') continue;
      pillarList.push({ p, u: i / Math.max(1, tilePositions.length - 1) });
    }
    if (pillarList.length) {
      const colInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.34, 1.0, 8), pillarMat, pillarList.length);
      const capInst = new THREE.InstancedMesh(new THREE.BoxGeometry(roadHalf * 1.75, 0.22, 0.42), pillarMat, pillarList.length);
      pillarList.forEach(({ p, u }, idx) => {
        const colH = p.y + 0.35;
        dummy.position.set(p.x, (p.y - 0.34) - colH * 0.5, p.z);
        dummy.scale.set(1, colH, 1); dummy.rotation.set(0, 0, 0); dummy.updateMatrix();
        colInst.setMatrixAt(idx, dummy.matrix);

        const tan = currentPathCurve ? currentPathCurve.getTangentAt(u) : new THREE.Vector3(0, 0, 1);
        dummy.position.set(p.x, p.y - 0.36, p.z);
        dummy.scale.set(1, 1, 1); dummy.rotation.set(0, Math.atan2(tan.x, tan.z), 0); dummy.updateMatrix();
        capInst.setMatrixAt(idx, dummy.matrix);
      });
      colInst.instanceMatrix.needsUpdate = true; colInst.frustumCulled = false;
      capInst.instanceMatrix.needsUpdate = true; capInst.frustumCulled = false;
      archGroup.add(colInst, capInst);
    }

    // B. Lampu Jalan HANYA untuk arena modern (Kota, Sirkuit Balap, Hot Wheels, Angkasa)
    if (spec.lamps && currentPathCurve) {
      const lampPts = [], lampCount = 12;
      const upVec = new THREE.Vector3(0, 1, 0), rVec = new THREE.Vector3();
      for (let k = 1; k < lampCount; k++) {
        const u = k / lampCount;
        if (u > 0.32 && u < 0.44) continue;
        const pt = currentPathCurve.getPointAt(u), tan = currentPathCurve.getTangentAt(u); tan.y = 0;
        if (tan.lengthSq() < 0.0001) tan.set(0, 0, 1); else tan.normalize();
        rVec.crossVectors(tan, upVec).normalize();
        const side = (k % 2 === 0) ? 1 : -1;
        lampPts.push({ x: pt.x + rVec.x * side * 1.08, y: pt.y, z: pt.z + rVec.z * side * 1.08 });
      }
      if (lampPts.length) {
        const postInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.04, 0.05, 0.66, 5), pillarMat, lampPts.length);
        const bulbInst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.10, 6, 6), accentMat, lampPts.length);
        lampPts.forEach((lp, idx) => {
          dummy.scale.set(1, 1, 1); dummy.rotation.set(0, 0, 0);
          dummy.position.set(lp.x, lp.y + 0.28, lp.z); dummy.updateMatrix(); postInst.setMatrixAt(idx, dummy.matrix);
          dummy.position.set(lp.x, lp.y + 0.64, lp.z); dummy.updateMatrix(); bulbInst.setMatrixAt(idx, dummy.matrix);
        });
        postInst.instanceMatrix.needsUpdate = true; postInst.frustumCulled = false;
        bulbInst.instanceMatrix.needsUpdate = true; bulbInst.frustumCulled = false;
        archGroup.add(postInst, bulbInst);
      }
    }

    // C. Puncak Bukit FINISH Bergradasi untuk Arena Spiral/Bukit
    const top = tilePositions[tilePositions.length - 1];
    if (spec.support === 'cliff') {
      const hillH = Math.max(2.0, top.y + 0.35);
      const hill = new THREE.Mesh(
        new THREE.CylinderGeometry(1.42, 2.65, hillH, 10),
        new THREE.MeshLambertMaterial({ color: spec.slopeBot || 0x57534e, flatShading: true })
      );
      hill.position.set(top.x, (top.y - 0.36) - hillH * 0.5, top.z);
      archGroup.add(hill);
    }

    // D. Ornamen Bioma Alami di Lembah Jalur
    buildIntegratedBiomeProps(spec, themeId);
  }

  // Terowongan Tematik Realistis + Auto POV Balap (ditempatkan di ruas lurus/lengkung rapi!)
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
      b.className = 'fixed top-14 left-1/2 -translate-x-1/2 z-[25] pointer-events-none opacity-0 -translate-y-2 bg-slate-950/85 text-amber-300 border-2 border-amber-400/90 px-3.5 py-1 rounded-full font-display font-black text-[11px] sm:text-xs shadow-xl';
      b.textContent = '🏎️ POV BALAP • TEROWONGAN';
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

  function buildThemedNaturalTunnel(themeId) {
    if (!groupsAttached && typeof scene !== 'undefined' && scene) { groupsAttached = true; scene.add(archGroup, tunnelGroup); }
    safeDisposeGroup(tunnelGroup);
    activeTunnels = [];
    setTunnelRacingHUD(false);

    if (currentBoardMode === 'klasik' || !currentPathCurve || !Array.isArray(tilePositions) || tilePositions.length < 60) return;

    const spec = getTrackSpec(themeId);
    // Ruas lurus/halus agar terowongan selalu rapi (untuk serpentine di baris ke-3 tengah, untuk lainnya 34%-42%)
    const uStart = spec.shape === 'scenic_serpentine' ? 0.44 : 0.34;
    const uEnd   = spec.shape === 'scenic_serpentine' ? 0.54 : 0.42;
    const halfW = 1.42, height = 2.40;
    const tType = spec.tunnel || 'glass';

    const styleMap = {
      rock:    { shellCol: spec.slopeBot || 0x44403c, op: 0.48, frameCol: 0x57534e, glowCol: 0xfbbf24, flat: true,  thick: 0.22 },
      ice:     { shellCol: 0xbae6fd,                  op: 0.34, frameCol: 0xe0f2fe, glowCol: 0x38bdf8, flat: true,  thick: 0.18 },
      pergola: { shellCol: 0x15803d,                  op: 0.20, frameCol: 0x78350f, glowCol: 0xfef08a, flat: false, thick: 0.14 },
      aqua:    { shellCol: 0x22d3ee,                  op: 0.24, frameCol: 0x0e7490, glowCol: 0xf472b6, flat: false, thick: 0.15 },
      candy:   { shellCol: 0xfbcfe8,                  op: 0.30, frameCol: 0xec4899, glowCol: 0xfde047, flat: false, thick: 0.15 },
      glass:   { shellCol: spec.accent,               op: 0.20, frameCol: 0xe2e8f0, glowCol: spec.accent, flat: false, thick: 0.14 }
    }[tType];

    const shellMat = new THREE.MeshLambertMaterial({
      color: styleMap.shellCol, transparent: true, opacity: styleMap.op,
      flatShading: styleMap.flat, depthWrite: false, side: THREE.DoubleSide
    });
    const frameMat = new THREE.MeshLambertMaterial({ color: styleMap.frameCol, flatShading: styleMap.flat });
    const glowMat = new THREE.MeshBasicMaterial({ color: styleMap.glowCol });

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
    tunnelGroup.add(new THREE.Mesh(gShell, shellMat));

    const postGeo = new THREE.BoxGeometry(0.28, 0.72, 0.28);
    for (let r = 0; r <= 4; r++) {
      const uPos = THREE.MathUtils.lerp(uStart, uEnd, r / 4), isPortal = r === 0 || r === 4;
      const pt = currentPathCurve.getPointAt(uPos), tan = currentPathCurve.getTangentAt(uPos); tan.y = 0;
      if (tan.lengthSq() < 0.0001) tan.set(0, 0, 1); else tan.normalize();
      const rg = new THREE.Group(); rg.position.copy(pt); rg.rotation.y = Math.atan2(tan.x, tan.z);
      const aPts = [], gPts = [];
      for (let k = 0; k <= 10; k++) {
        const th = (k / 10) * Math.PI;
        aPts.push(new THREE.Vector3(Math.cos(th) * (halfW + (isPortal ? 0.06 : 0)), Math.sin(th) * (height + (isPortal ? 0.06 : 0)), 0));
        if (k >= 1 && k <= 9) gPts.push(new THREE.Vector3(Math.cos(th) * (halfW - 0.12), Math.sin(th) * (height - 0.10), 0));
      }
      rg.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(aPts), 10, isPortal ? styleMap.thick : styleMap.thick * 0.58, 5, false), frameMat));
      rg.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(gPts), 10, isPortal ? 0.055 : 0.036, 4, false), glowMat));
      // Dudukan kaki portal menempel kokoh ke tepi jalan (tidak melayang!)
      if (isPortal) {
        [-halfW - 0.04, halfW + 0.04].forEach(px => {
          const ft = new THREE.Mesh(postGeo, frameMat);
          ft.position.set(px, 0.26, 0);
          rg.add(ft);
        });
      }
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
    try { arrangeNaturalScenery(); } catch (e) {}
    try { buildTrackArchitecture(themeId); } catch (e) {}
    try { buildThemedNaturalTunnel(themeId); } catch (e) {}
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
      cameraTargetPos.set(0, (isPortrait ? 25.0 : 19.8) * sc, (isPortrait ? 26.8 : 21.4) * sc);
      isCameraLerping = true;
    };
  }

  if (typeof enterPeekArena === 'function') {
    const _origPeek = enterPeekArena;
    enterPeekArena = function () {
      _origPeek();
      const sc = getLengthScale(), isPort = window.innerHeight > window.innerWidth;
      controlsTargetPos.set(0, 1.4, 0);
      cameraTargetPos.set((isPort ? 11.5 : 15.0) * sc, (isPort ? 23.0 : 17.0) * sc, (isPort ? 28.0 : 22.0) * sc);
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
      setTimeout(() => { try { arrangeNaturalScenery(); relocateFinishGatesToEnd(); } catch (e) {} }, 120);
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
