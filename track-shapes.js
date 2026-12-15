// =========================================================================
// TRACK-SHAPES.JS — 6 BENTUK LINTASAN 3D OTOMATIS BERBEDA PER ARENA
// (SPIRAL PUNCAK • ANGKA 8 FLYOVER • 2 LANTAI • 4 PULAU • TERASERING • KELOPAK)
// =========================================================================
(function applyVariedArenaTrackShapes() {
  if (window.__UT3D_TRACK_SHAPES_LOADED) return;
  window.__UT3D_TRACK_SHAPES_LOADED = true;

  // -----------------------------------------------------------------------
  // 1. PEMETAAN 15 ARENA -> 6 BENTUK LINTASAN 3D
  // -----------------------------------------------------------------------
  const ARENA_TRACK_MAP = {
    hotwheels_track: { shape: 'figure8_flyover', label: '♾️ Trek Angka 8 Flyover',    pillar: 0xea580c, accent: 0xfacc15, pad: 0x9a3412 },
    kota:            { shape: 'figure8_flyover', label: '♾️ Jalan Layang Angka 8',    pillar: 0x334155, accent: 0x38bdf8, pad: 0x1e293b },
    balap:           { shape: 'double_deck',     label: '🏟️ Sirkuit 2 Lantai',        pillar: 0x475569, accent: 0xef4444, pad: 0x1e293b },
    naga:            { shape: 'spiral_peak',     label: '🌀 Spiral Puncak Naga',      pillar: 0x292524, accent: 0xf97316, pad: 0x1c1917 },
    salju:           { shape: 'spiral_peak',     label: '🌀 Spiral Gunung Salju',     pillar: 0x64748b, accent: 0xbae6fd, pad: 0xe0f2fe },
    konoha:          { shape: 'spiral_peak',     label: '🌀 Spiral Bukit Konoha',     pillar: 0x78350f, accent: 0x4ade80, pad: 0x15803d },
    bajak_laut:      { shape: 'four_islands',    label: '🏝️ Jembatan 4 Pulau',        pillar: 0x78350f, accent: 0xfacc15, pad: 0xd97706 },
    pantai:          { shape: 'four_islands',    label: '🏝️ 4 Pulau Tropis',          pillar: 0x92400e, accent: 0x38bdf8, pad: 0xfbbf24 },
    bikinibottom:    { shape: 'four_islands',    label: '🏝️ 4 Karang Bikini Bottom',  pillar: 0x0e7490, accent: 0xf472b6, pad: 0xf59e0b },
    laut:            { shape: 'four_islands',    label: '🏝️ 4 Terumbu Bawah Laut',    pillar: 0x0369a1, accent: 0x22d3ee, pad: 0x0c4a6e },
    nusantara:       { shape: 'terraced_steps',  label: '⛰️ Terasering Nusantara',    pillar: 0x78350f, accent: 0xfacc15, pad: 0x15803d },
    purba:           { shape: 'terraced_steps',  label: '⛰️ Terasering Lembah Purba', pillar: 0x44403c, accent: 0x84cc16, pad: 0x365314 },
    permen:          { shape: 'petal_orbit',     label: '🍀 Kelopak Dunia Permen',    pillar: 0xec4899, accent: 0xfde047, pad: 0xf9a8d4 },
    taman:           { shape: 'petal_orbit',     label: '🍀 Kelopak Taman Bunga',     pillar: 0x16a34a, accent: 0xf472b6, pad: 0x4ade80 },
    angkasa:         { shape: 'petal_orbit',     label: '🍀 Orbit Bintang Galaksi',   pillar: 0x312e81, accent: 0x22d3ee, pad: 0x1e1b4b }
  };

  function getTrackSpec(themeId) {
    const tid = themeId || (typeof currentThemeId !== 'undefined' ? currentThemeId : 'kota');
    return ARENA_TRACK_MAP[tid] || ARENA_TRACK_MAP.nusantara;
  }

  // -----------------------------------------------------------------------
  // 2. GENERATOR 6 KURVA LINTASAN 3D (TERUJI ANTI-TUMPUK & ANTI-TABRAKAN)
  // -----------------------------------------------------------------------
  function buildControlPoints(shape) {
    const pts = [];

    if (shape === 'spiral_peak') {
      // 🌀 Spiral 3 putaran naik ke puncak tengah (radius 13.4 -> 1.5, Y: 0.4 -> 5.3)
      for (let i = 0; i <= 45; i++) {
        const u = i / 45;
        const ang = 0.65 * Math.PI - u * 3.0 * Math.PI * 2;
        const r = 13.4 - u * 11.9;
        const x = Math.cos(ang) * r;
        const z = Math.sin(ang) * r * 0.92;
        const y = 0.42 + 4.9 * Math.pow(u, 1.15) + Math.sin(u * Math.PI * 6) * 0.16;
        pts.push(new THREE.Vector3(x, y, z));
      }
      return pts;
    }

    if (shape === 'figure8_flyover') {
      // ♾️ Angka 8 dengan Jembatan Layang Tinggi di Tengah (clearance > 3.2 unit!)
      const raw = [
        [-12.2, 0.45,  11.2],
        [ -4.5, 0.45,  12.0],
        [  4.2, 0.48,  11.8],
        [ 11.5, 0.60,   9.8],
        [ 13.4, 0.72,   4.0],
        [ 12.2, 0.75,  -2.2],
        [  6.4, 0.58,  -2.6],
        [  0.4, 0.46,  -0.2], // Bawah tengah (y=0.46)
        [ -5.6, 0.54,   2.8],
        [-11.6, 0.78,   5.2],
        [-13.4, 1.10,   0.4],
        [-12.6, 1.50,  -6.2],
        [ -8.2, 1.90, -11.0],
        [ -1.0, 2.20, -12.0],
        [  6.6, 2.55, -11.4],
        [ 12.4, 3.15,  -8.4],
        [  8.4, 3.75,  -6.0],
        [  0.4, 4.05,  -0.2], // Jembatan Layang Atas (y=4.05, melintas di atas jalur bawah!)
        [ -5.8, 3.75,   6.0],
        [ -0.8, 3.55,   8.0],
        [  6.0, 3.65,   7.2],
        [  9.2, 3.95,   2.8],
        [  4.6, 4.45,   2.4]
      ];
      return raw.map(p => new THREE.Vector3(p[0], p[1], p[2]));
    }

    if (shape === 'double_deck') {
      // 🏟️ Sirkuit 2 Lantai: Lintasan Oval Bawah -> Tanjakan Panjang -> Skyway Lantai 2!
      for (let i = 0; i <= 25; i++) {
        const u = i / 25;
        const ang = 0.68 * Math.PI - u * 1.66 * Math.PI;
        const c = Math.cos(ang), s = Math.sin(ang);
        const x = Math.sign(c) * Math.pow(Math.abs(c), 0.84) * 13.4;
        const z = Math.sign(s) * Math.pow(Math.abs(s), 0.84) * 11.8;
        const y = 0.45 + 0.35 * Math.pow(Math.sin(u * Math.PI * 2), 2) + u * 0.45;
        pts.push(new THREE.Vector3(x, y, z));
      }
      for (let i = 1; i <= 31; i++) {
        const u = i / 31;
        const ang = (0.68 - 1.66) * Math.PI - u * 2.55 * Math.PI;
        let rx, rz, y;
        if (u < 0.16) {
          const tt = u / 0.16;
          rx = 13.4 * (1 - tt) + 8.6 * tt;
          rz = 11.8 * (1 - tt) + 7.6 * tt;
          y = 0.90 + 2.75 * tt;
        } else if (u < 0.70) {
          const tt = (u - 0.16) / 0.54;
          rx = 8.6 - 0.6 * tt;
          rz = 7.6 - 0.6 * tt;
          y = 3.65 + 0.85 * tt + Math.sin(tt * Math.PI * 2) * 0.22;
        } else {
          const tt = (u - 0.70) / 0.30;
          rx = 8.0 * (1 - tt) + 3.2 * tt;
          rz = 7.0 * (1 - tt) + 2.8 * tt;
          y = 4.50 + 0.90 * tt;
        }
        const c = Math.cos(ang), s = Math.sin(ang);
        const x = Math.sign(c) * Math.pow(Math.abs(c), 0.84) * rx;
        const z = Math.sign(s) * Math.pow(Math.abs(s), 0.84) * rz;
        pts.push(new THREE.Vector3(x, y, z));
      }
      return pts;
    }

    if (shape === 'four_islands') {
      // 🏝️ 4 Pulau Terpisah + 3 Jembatan Melengkung Tinggi di Atas Air!
      const raw = [
        // Pulau 1 (Depan-Kiri)
        [-12.6, 0.48,  10.8],
        [ -7.2, 0.50,  11.6],
        [ -3.4, 0.55,   8.0],
        [ -7.2, 0.65,   4.2],
        [-11.8, 0.75,   5.2],
        [-11.2, 1.00,   1.4],
        // Jembatan 1 -> Pulau 2 (Depan-Kanan)
        [ -2.8, 2.85,   1.8],
        [  3.6, 1.00,   3.6],
        [  4.2, 0.65,   9.4],
        [  9.2, 0.60,  11.8],
        [ 13.0, 0.70,   7.8],
        [ 11.6, 0.95,   2.8],
        // Jembatan 2 -> Pulau 3 (Belakang-Kanan)
        [ 12.2, 2.95,  -1.8],
        [ 12.6, 1.20,  -6.8],
        [  9.8, 1.15, -11.6],
        [  4.2, 1.25, -11.2],
        [  3.6, 1.50,  -6.0],
        [  6.6, 1.75,  -2.2],
        // Jembatan 3 -> Pulau 4 Puncak (Belakang-Kiri)
        [ -0.4, 3.60,  -2.6],
        [ -6.8, 2.00,  -2.6],
        [-12.4, 2.15,  -4.0],
        [-12.8, 2.65,  -9.2],
        [ -8.2, 3.30, -11.8],
        [ -2.6, 3.90, -10.8],
        [ -3.6, 4.55,  -6.8]
      ];
      return raw.map(p => new THREE.Vector3(p[0], p[1], p[2]));
    }

    if (shape === 'petal_orbit') {
      // 🍀 5 Kelopak Bunga / Bintang Luar -> Menanjak ke Orbit Puncak Tengah!
      for (let i = 0; i <= 71; i++) {
        const u = i / 71;
        let ang, r, y;
        if (u <= 0.62) {
          const uu = u / 0.62;
          ang = 0.62 * Math.PI - uu * 0.88 * Math.PI * 2;
          const petal = Math.sin(uu * 5.0 * Math.PI * 2);
          r = 11.4 + 2.4 * petal;
          y = 0.45 + 1.15 * uu + 0.35 * petal;
        } else if (u <= 0.70) {
          const tt = (u - 0.62) / 0.08;
          ang = (0.62 - 1.76) * Math.PI - tt * 0.12 * Math.PI * 2;
          r = 11.4 * (1 - tt) + 6.4 * tt;
          y = 1.60 + 2.05 * tt;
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

    // Default: 'terraced_steps' — ⛰️ 5 Terasering Melengkung Menanjak dari Depan ke Belakang
    const rows = [
      { z:  11.0, y: 0.42, x0: -11.8, x1:  11.8 },
      { z:   5.6, y: 1.35, x0:  11.8, x1: -11.8 },
      { z:   0.0, y: 2.35, x0: -11.6, x1:  11.6 },
      { z:  -5.6, y: 3.40, x0:  11.2, x1: -11.2 },
      { z: -11.0, y: 4.55, x0: -10.6, x1:  10.6 }
    ];
    rows.forEach((row, idx) => {
      for (let k = 0; k <= 6; k++) {
        const u = k / 6;
        const x = row.x0 + (row.x1 - row.x0) * u;
        const z = row.z + Math.sin(u * Math.PI) * (idx % 2 === 0 ? 0.95 : -0.95);
        const y = row.y + u * 0.42 + Math.sin(u * Math.PI) * 0.18;
        pts.push(new THREE.Vector3(x, y, z));
      }
      if (idx < rows.length - 1) {
        const nextRow = rows[idx + 1];
        const zMid = (row.z + nextRow.z) * 0.5;
        const yMid = (row.y + 0.42 + nextRow.y) * 0.5;
        const xOut = row.x1 + (row.x1 > 0 ? 1.45 : -1.45);
        pts.push(new THREE.Vector3(xOut, yMid, zMid));
      }
    });
    return pts;
  }

  // -----------------------------------------------------------------------
  // 3. OVERRIDE buildPathLayout (OTOMATIS PER ARENA, MODE KLASIK TETAP UTUH)
  // -----------------------------------------------------------------------
  if (typeof buildPathLayout === 'function') {
    const _origBuildPath = buildPathLayout;
    buildPathLayout = function (themeId) {
      if (currentBoardMode === 'klasik') {
        return _origBuildPath(themeId);
      }
      const spec = getTrackSpec(themeId);
      const ctrlPts = buildControlPoints(spec.shape);
      currentPathCurve = new THREE.CatmullRomCurve3(ctrlPts, false, 'centripetal', 0.45);
      tilePositions = currentPathCurve.getSpacedPoints(99);
    };
  }

  // Pastikan kocokan dadu 3D di tengah selalu melayang DI ATAS flyover / puncak spiral!
  if (typeof getCenterSafeDiceY === 'function') {
    const _origSafeDiceY = getCenterSafeDiceY;
    getCenterSafeDiceY = function () {
      let baseSafe = _origSafeDiceY();
      if (currentBoardMode !== 'klasik' && Array.isArray(tilePositions) && tilePositions.length === 100) {
        let maxCenterY = 0;
        for (let i = 0; i < tilePositions.length; i++) {
          const p = tilePositions[i];
          if (Math.hypot(p.x, p.z) < 4.2 && p.y > maxCenterY) {
            maxCenterY = p.y;
          }
        }
        if (maxCenterY > 0.5) {
          baseSafe = Math.max(baseSafe, maxCenterY + 0.70);
        }
      }
      return baseSafe;
    };
  }

  // -----------------------------------------------------------------------
  // 4. ARSITEKTUR PENDUKUNG 3D (TIANG JEMBATAN, RING FLYOVER, 4 PULAU, PUNCAK)
  // -----------------------------------------------------------------------
  const archGroup = new THREE.Group();
  archGroup.name = 'ut3d_track_architecture';
  let archAttached = false;

  function disposeArchGroup() {
    while (archGroup.children.length) {
      const ch = archGroup.children[0];
      archGroup.remove(ch);
      if (typeof window.disposeObject3D === 'function') {
        window.disposeObject3D(ch);
      } else {
        ch.traverse(o => {
          if (o.geometry) try { o.geometry.dispose(); } catch (e) {}
          if (o.material) {
            const mats = Array.isArray(o.material) ? o.material : [o.material];
            mats.forEach(m => { try { m.dispose(); } catch (e) {} });
          }
        });
      }
    }
  }

  function hasLowerRoadUnder(idx, x, z, y) {
    for (let j = 0; j < tilePositions.length; j++) {
      if (Math.abs(j - idx) < 6) continue;
      const o = tilePositions[j];
      if (o.y < y - 0.6 && Math.hypot(o.x - x, o.z - z) < 2.5) {
        return true;
      }
    }
    return false;
  }

  function buildTrackArchitecture(themeId) {
    if (typeof scene === 'undefined' || !scene) return;
    if (!archAttached) {
      archAttached = true;
      scene.add(archGroup);
    }
    disposeArchGroup();

    if (currentBoardMode === 'klasik' || !Array.isArray(tilePositions) || tilePositions.length !== 100) return;

    const spec = getTrackSpec(themeId);
    const pillarMat = new THREE.MeshStandardMaterial({ color: spec.pillar, roughness: 0.55, metalness: 0.25 });
    const accentMat = new THREE.MeshStandardMaterial({
      color: spec.accent,
      emissive: spec.accent,
      emissiveIntensity: 0.35,
      roughness: 0.25,
      metalness: 0.55
    });
    const padMat = new THREE.MeshStandardMaterial({ color: spec.pad, roughness: 0.78, flatShading: true });

    // A. Tiang Penyangga Jembatan Otomatis untuk bagian lintasan tinggi (y > 1.25)
    for (let i = 3; i < 98; i += 4) {
      const p = tilePositions[i];
      if (p.y < 1.25) continue;
      if (hasLowerRoadUnder(i, p.x, p.z, p.y)) continue;

      const colH = p.y + 0.45;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.32, colH, 8), pillarMat);
      col.position.set(p.x, (p.y - 0.16) - colH * 0.5, p.z);
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.28, 0.18, 8), accentMat);
      collar.position.set(p.x, p.y - 0.25, p.z);
      archGroup.add(col, collar);
    }

    // B. Dekorasi Khas Sesuai Bentuk Lintasan!
    if (spec.shape === 'figure8_flyover') {
      // Ring Boost Raksasa melingkari jembatan layang tengah!
      const crossPt = new THREE.Vector3(0.4, 4.05, -0.2);
      const bigRing = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.22, 12, 32), accentMat);
      bigRing.position.set(crossPt.x, crossPt.y + 0.85, crossPt.z);
      bigRing.rotation.y = Math.PI * 0.25;
      archGroup.add(bigRing);

      // 2 Pilar Kembar pengapit jembatan layang (aman dari jalur bawah!)
      [[-2.2, 2.2], [2.2, -2.2]].forEach(([ox, oz]) => {
        const pier = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 4.5, 10), pillarMat);
        pier.position.set(crossPt.x + ox, 1.9, crossPt.z + oz);
        archGroup.add(pier);
      });
    } else if (spec.shape === 'four_islands') {
      // 4 Gundukan Pulau Bundar di bawah masing-masing klaster pulau!
      const islands = [
        { x: -8.0, z:  8.0, r: 5.3, h: 1.0 },
        { x:  8.4, z:  7.8, r: 5.2, h: 1.1 },
        { x:  8.2, z: -7.6, r: 5.2, h: 1.6 },
        { x: -7.8, z: -7.8, r: 5.5, h: 2.3 }
      ];
      islands.forEach(isl => {
        const mound = new THREE.Mesh(new THREE.CylinderGeometry(isl.r * 0.86, isl.r, isl.h, 12), padMat);
        mound.position.set(isl.x, isl.h * 0.5 - 0.65, isl.z);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(isl.r * 0.88, 0.14, 8, 24), accentMat);
        rim.rotation.x = Math.PI / 2;
        rim.position.set(isl.x, isl.h - 0.68, isl.z);
        archGroup.add(mound, rim);
      });

      // Gerbang lengkung di puncak 3 jembatan penghubung pulau!
      [
        { x: -2.8, y: 2.85, z:  1.8, ry: 0.20 },
        { x: 12.2, y: 2.95, z: -1.8, ry: Math.PI / 2 },
        { x: -0.4, y: 3.60, z: -2.6, ry: 0.05 }
      ].forEach(br => {
        const arch = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.13, 8, 22, Math.PI), accentMat);
        arch.position.set(br.x, br.y + 0.05, br.z);
        arch.rotation.y = br.ry;
        archGroup.add(arch);
      });
    } else if (spec.shape === 'spiral_peak' || spec.shape === 'petal_orbit' || spec.shape === 'double_deck') {
      // Menara Puncak / Altar di bawah Kotak 100!
      const top = tilePositions[99];
      const towerH = Math.max(2.0, top.y + 0.5);
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 2.35, towerH, 12), padMat);
      tower.position.set(top.x, (top.y - 0.16) - towerH * 0.5, top.z);
      const topHalo = new THREE.Mesh(new THREE.TorusGeometry(1.62, 0.14, 8, 26), accentMat);
      topHalo.rotation.x = Math.PI / 2;
      topHalo.position.set(top.x, top.y - 0.12, top.z);
      archGroup.add(tower, topHalo);
    } else if (spec.shape === 'terraced_steps') {
      // Dinding Terasering Bertingkat di bawah 4 undakan belakang!
      [
        { z:   5.6, y: 1.15, w: 23.0 },
        { z:   0.0, y: 2.15, w: 22.6 },
        { z:  -5.6, y: 3.20, w: 21.8 },
        { z: -11.0, y: 4.35, w: 20.8 }
      ].forEach(tr => {
        const wall = new THREE.Mesh(new THREE.BoxGeometry(tr.w, tr.y, 1.5), padMat);
        wall.position.set(0, tr.y * 0.5 - 0.35, tr.z);
        archGroup.add(wall);
      });
    }
  }

  // Hook ke applyTheme agar arsitektur trek langsung dibangun tiap ganti arena / mode
  if (typeof applyTheme === 'function') {
    const _origApplyThemeTrack = applyTheme;
    applyTheme = function (themeId) {
      _origApplyThemeTrack(themeId);
      buildTrackArchitecture(themeId);
    };
  }

  // Tampilkan info bentuk lintasan pada bar Intip 3D & Hero Card Arena
  if (typeof updatePeekBar === 'function') {
    const _origPeekBar = updatePeekBar;
    updatePeekBar = function () {
      _origPeekBar();
      if (currentBoardMode !== 'klasik') {
        const descEl = document.getElementById('peek-arena-desc');
        const spec = getTrackSpec(currentThemeId);
        if (descEl && spec) {
          descEl.textContent = `${spec.label} • ${descEl.textContent}`;
        }
      }
    };
  }

  if (typeof renderSetupUI === 'function') {
    const _origRenderSetupTrack = renderSetupUI;
    renderSetupUI = function () {
      _origRenderSetupTrack();
      if (currentBoardMode !== 'klasik') {
        const tagBox = document.getElementById('arena-hero-tags');
        const spec = getTrackSpec(currentThemeId);
        if (tagBox && spec && !tagBox.textContent.includes(spec.label)) {
          const pill = document.createElement('span');
          pill.className = 'bg-amber-400/90 text-slate-950 border border-white text-[11px] font-black px-2.5 py-0.5 rounded-full';
          pill.textContent = spec.label;
          tagBox.prepend(pill);
        }
      }
    };
  }

  // Pastikan lintasan langsung ter-render ulang saat pertama kali dibuka
  window.addEventListener('load', () => {
    setTimeout(() => {
      if (typeof applyTheme === 'function' && typeof currentThemeId !== 'undefined') {
        applyTheme(currentThemeId);
        if (typeof renderSetupUI === 'function') renderSetupUI();
      }
    }, 320);
  });
})();