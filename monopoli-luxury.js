// =========================================================================
// MONOPOLI-LUXURY.JS V1.5 — VILLA HIJAU LURUS SIMETRIS, HOTEL MERAH ★5,
// VIDEOTRON LIVE DI SISI JALAN ALUN-ALUN (SEJAJAR POHON UTARA-SELATAN)
// + EKSPRESI 3D RAMPING + FIX EMOTICON BANGKRUT HILANG + SLOW-MO TANPA TEKS
// =========================================================================
window.MonoLuxury = (function () {
  const _texCache = {};
  let dynamicItems = [];
  const moodMap = new Map(); // playerId -> { sprite, mood, expiresAt, startedAt }
  let slowMoBills = [];
  let videotron = null; // { canvas, ctx, tex, group, lastDraw, lastSig, leds }

  function getCachedTex(key, builder) {
    if (_texCache[key]) return _texCache[key];
    const tex = builder();
    tex.anisotropy = 4;
    tex.userData = { _keep: true };
    _texCache[key] = tex;
    return tex;
  }

  function fillRoundRect(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
    ctx.fill();
  }

  function strokeRoundRect(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
    ctx.stroke();
  }

  // -----------------------------------------------------------------------
  // 1. TEKSTUR PROSEDURAL REALISTIS (RUMPUT, PAVING, FASAD MERAH, EKSPRESI)
  // -----------------------------------------------------------------------
  function getGrassTexture(isNight) {
    return getCachedTex(isNight ? 'grass_n' : 'grass_d', () => {
      const c = document.createElement('canvas'); c.width = 256; c.height = 256;
      const ctx = c.getContext('2d');
      ctx.fillStyle = isNight ? '#14532d' : '#65a30d';
      ctx.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 8; i++) {
        ctx.fillStyle = i % 2 === 0
          ? (isNight ? 'rgba(22,101,52,0.45)' : 'rgba(132,204,22,0.44)')
          : (isNight ? 'rgba(15,61,34,0.35)' : 'rgba(77,124,15,0.22)');
        ctx.fillRect(0, i * 32, 256, 32);
      }
      for (let i = 0; i < 650; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.07)';
        ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 3);
      }
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(0.35, 0.35);
      return tex;
    });
  }

  function getPavingTexture(isNight) {
    return getCachedTex(isNight ? 'paving_n' : 'paving_d', () => {
      const c = document.createElement('canvas'); c.width = 256; c.height = 256;
      const ctx = c.getContext('2d');
      ctx.fillStyle = isNight ? '#6b4c3b' : '#c9886b';
      ctx.fillRect(0, 0, 256, 256);
      const bw = 32, bh = 16;
      for (let y = 0; y < 256; y += bh) {
        const off = ((y / bh) % 2) * (bw / 2);
        for (let x = -bw; x < 256 + bw; x += bw) {
          const shade = ((x * 7 + y * 13) % 19) - 9;
          ctx.fillStyle = shade > 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
          ctx.fillRect(x + off + 1, y + 1, bw - 2, bh - 2);
          ctx.strokeStyle = 'rgba(69,26,3,0.22)';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(x + off, y, bw, bh);
        }
      }
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(2, 6);
      return tex;
    });
  }

  function getLightPoolTexture(rgbStr) {
    return getCachedTex('glow_' + rgbStr, () => {
      const c = document.createElement('canvas'); c.width = 128; c.height = 128;
      const ctx = c.getContext('2d');
      const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
      g.addColorStop(0, `rgba(${rgbStr}, 0.85)`);
      g.addColorStop(0.42, `rgba(${rgbStr}, 0.34)`);
      g.addColorStop(1, `rgba(${rgbStr}, 0.0)`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
      return new THREE.CanvasTexture(c);
    });
  }

  function getHotelMarqueeTexture() {
    return getCachedTex('hotel_sign_red_gold', () => {
      const c = document.createElement('canvas'); c.width = 256; c.height = 84;
      const ctx = c.getContext('2d');
      const g = ctx.createLinearGradient(0, 0, 256, 84);
      g.addColorStop(0, '#7f1d1d');
      g.addColorStop(0.5, '#dc2626');
      g.addColorStop(1, '#7f1d1d');
      ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 84);
      ctx.strokeStyle = '#fde047'; ctx.lineWidth = 7; ctx.strokeRect(4, 4, 248, 76);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fde047'; ctx.font = '900 18px sans-serif';
      ctx.fillText('★ ★ ★ ★ ★', 128, 22);
      ctx.fillStyle = '#ffffff'; ctx.font = '900 32px Fredoka, Nunito, sans-serif';
      ctx.fillText('GRAND HOTEL', 128, 55);
      return new THREE.CanvasTexture(c);
    });
  }

  function getHelipadTexture() {
    return getCachedTex('helipad_h', () => {
      const c = document.createElement('canvas'); c.width = 128; c.height = 128;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#7f1d1d'; ctx.fillRect(0, 0, 128, 128);
      ctx.strokeStyle = '#fde047'; ctx.lineWidth = 10;
      ctx.beginPath(); ctx.arc(64, 64, 50, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#ffffff'; ctx.font = '900 66px Nunito, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('H', 64, 68);
      return new THREE.CanvasTexture(c);
    });
  }

  function getHotelFacadeTexture() {
    return getCachedTex('hotel_facade_crimson', () => {
      const c = document.createElement('canvas'); c.width = 256; c.height = 256;
      const ctx = c.getContext('2d');
      const g = ctx.createLinearGradient(0, 0, 0, 256);
      g.addColorStop(0, '#dc2626');
      g.addColorStop(0.55, '#b91c1c');
      g.addColorStop(1, '#991b1b');
      ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256);

      for (let row = 0; row < 4; row++) {
        const y = 18 + row * 58;
        ctx.fillStyle = '#facc15';
        ctx.fillRect(0, y - 6, 256, 5);
        for (let col = 0; col < 5; col++) {
          const x = 14 + col * 48;
          ctx.fillStyle = '#450a0a';
          ctx.fillRect(x, y, 34, 42);
          const lit = ((row * 3 + col) % 4) !== 2;
          const wg = ctx.createLinearGradient(x, y, x, y + 42);
          if (lit) {
            wg.addColorStop(0, '#fef9c3');
            wg.addColorStop(0.55, '#fde047');
            wg.addColorStop(1, '#f59e0b');
          } else {
            wg.addColorStop(0, '#7dd3fc');
            wg.addColorStop(1, '#1e3a8a');
          }
          ctx.fillStyle = wg;
          ctx.fillRect(x + 3, y + 3, 28, 36);
          ctx.fillStyle = 'rgba(255,255,255,0.5)';
          ctx.fillRect(x + 3, y + 26, 28, 3);
        }
      }
      return new THREE.CanvasTexture(c);
    });
  }

  function getMoodTexture(mood) {
    return getCachedTex('mood_badge_v2_' + mood, () => {
      const c = document.createElement('canvas'); c.width = 256; c.height = 256;
      const ctx = c.getContext('2d');
      ctx.clearRect(0, 0, 256, 256);

      const cfg = mood === 'shocked'
        ? { bg1: '#ef4444', bg2: '#991b1b', ring: '#fde047', emoji: '😱' }
        : (mood === 'happy_cash'
          ? { bg1: '#22c55e', bg2: '#15803d', ring: '#fef08a', emoji: '🤑' }
          : { bg1: '#3b82f6', bg2: '#1e3a8a', ring: '#93c5fd', emoji: '😢' });

      ctx.save();
      ctx.beginPath();
      ctx.arc(128, 118, 78, 0, Math.PI * 2);
      const grad = ctx.createRadialGradient(108, 92, 14, 128, 118, 82);
      grad.addColorStop(0, cfg.bg1);
      grad.addColorStop(1, cfg.bg2);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.lineWidth = 9;
      ctx.strokeStyle = cfg.ring;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(110, 192);
      ctx.lineTo(128, 228);
      ctx.lineTo(146, 192);
      ctx.closePath();
      ctx.fillStyle = cfg.bg2;
      ctx.fill();
      ctx.lineWidth = 6;
      ctx.strokeStyle = cfg.ring;
      ctx.stroke();
      ctx.restore();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '104px sans-serif';
      ctx.fillText(cfg.emoji, 128, 122);

      return new THREE.CanvasTexture(c);
    });
  }

  function makePbrMat(hex, metal = 0.25, rough = 0.3, envMap = null, em = 0x000000) {
    return new THREE.MeshStandardMaterial({
      color: hex,
      metalness: metal,
      roughness: rough,
      envMap: envMap || null,
      emissive: em,
      emissiveIntensity: em ? 0.35 : 0
    });
  }

  function createRoundedRectShape(w, h, r) {
    const s = new THREE.Shape();
    const x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y);
    s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r);
    s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h);
    s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r);
    s.quadraticCurveTo(x, y, x + r, y);
    return s;
  }

  // -----------------------------------------------------------------------
  // 2. CLUSTER VILLA HIJAU MEWAH (ATAP SIMETRIS LURUS 100% TIDAK MIRING!)
  // -----------------------------------------------------------------------
  function buildLuxuryHouses(houses, ownerInfo, api) {
    const { box, sph, boardEnvMap } = api;
    const zLot = -0.42;
    const root = new THREE.Group();

    const spacing = 0.43;
    const startX = -((houses - 1) * spacing) / 2;
    const lotW = Math.min(1.80, houses * spacing + 0.18);

    const goldMat = makePbrMat(0xeab308, 0.72, 0.24, boardEnvMap);
    const glassMat = makePbrMat(0x86efac, 0.48, 0.14, boardEnvMap, 0x16a34a);
    const roofGreenMat = makePbrMat(0x16a34a, 0.18, 0.34, boardEnvMap, 0x14532d);
    const wallGreenMat = makePbrMat(0x22c55e, 0.14, 0.42, boardEnvMap);
    const warmGlassMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

    root.add(
      box(lotW + 0.05, 0.036, 0.43, 0xf8fafc, 0, 0.018, zLot),
      box(lotW,        0.044, 0.39, 0x16a34a, 0, 0.022, zLot),
      box(0.05, 0.10, 0.05, 0x15803d, -lotW * 0.48, 0.07, zLot + 0.17),
      box(0.05, 0.10, 0.05, 0x15803d,  lotW * 0.48, 0.07, zLot + 0.17),
      sph(0.03, 0xfef08a, -lotW * 0.48, 0.135, zLot + 0.17, { basic: true }),
      sph(0.03, 0xfef08a,  lotW * 0.48, 0.135, zLot + 0.17, { basic: true })
    );

    for (let i = 0; i < houses; i++) {
      const hx = startX + i * spacing;
      const v = new THREE.Group();
      v.position.set(hx, 0.04, zLot);

      const body1 = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.18, 0.27), wallGreenMat);
      body1.position.set(0, 0.13, 0);
      v.add(
        box(0.09, 0.015, 0.14, 0xe7e5e4, 0, 0.008, 0.14),
        box(0.35, 0.04, 0.30, 0x14532d, 0, 0.02, 0),
        body1,
        box(0.07, 0.18, 0.282, 0xfefce8, -0.11, 0.13, 0),
        box(0.085, 0.12, 0.025, 0x78350f, 0.01, 0.10, 0.138),
        box(0.14,  0.02, 0.07,  0x15803d, 0.01, 0.18, 0.155),
        sph(0.018, 0xfef08a, 0.075, 0.14, 0.148, { basic: true })
      );

      const win1 = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.085, 0.284), warmGlassMat);
      win1.position.set(0.10, 0.13, 0);
      v.add(win1);

      const isDoubleStory = houses >= 2;
      if (isDoubleStory) {
        const body2 = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.15, 0.24), wallGreenMat);
        body2.position.set(-0.01, 0.295, -0.015);
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.048, 0.018), glassMat);
        rail.position.set(0.06, 0.258, 0.145);
        const win2 = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.085, 0.254), warmGlassMat);
        win2.position.set(0.05, 0.30, -0.015);
        v.add(
          body2,
          box(0.34, 0.025, 0.29, 0xf8fafc, 0, 0.225, 0.01),
          rail,
          box(0.07, 0.145, 0.252, 0xfefce8, -0.11, 0.295, -0.015),
          win2
        );
      }

      const roofY = isDoubleStory ? 0.37 : 0.22;
      const eaves = box(0.39, 0.028, 0.34, 0xf8fafc, 0, roofY + 0.013, -0.005);
      const roofGeo = new THREE.ConeGeometry(0.28, 0.18, 4);
      roofGeo.rotateY(Math.PI / 4);
      roofGeo.scale(1.08, 1.0, 0.94);
      const mainRoof = new THREE.Mesh(roofGeo, roofGreenMat);
      mainRoof.position.set(0, roofY + 0.11, -0.005);

      const greenTrim = box(0.35, 0.02, 0.30, 0x4ade80, 0, roofY - 0.005, -0.005, { basic: true });
      const crown = new THREE.Mesh(new THREE.OctahedronGeometry(0.03, 0), goldMat);
      crown.position.set(0, roofY + 0.205, -0.005);

      v.add(
        eaves, greenTrim, mainRoof, crown,
        sph(0.046, 0x15803d, -0.14, 0.06, 0.15, { flat: true }),
        sph(0.044, 0x22c55e,  0.14, 0.06, 0.15, { flat: true })
      );

      root.add(v);
    }

    return root;
  }

  // -----------------------------------------------------------------------
  // 3. GRAND HOTEL MERAH BINTANG 5 (CIRI KHAS MERAH MONOPOLI + EMAS MEWAH)
  // -----------------------------------------------------------------------
  function buildGrandHotel(ownerInfo, api) {
    const { box, cyl, cone, sph, boardEnvMap } = api;
    const zLot = -0.40;
    const hGrp = new THREE.Group();
    hGrp.position.set(0, 0, zLot);

    const goldMat = makePbrMat(0xfacc15, 0.80, 0.20, boardEnvMap, 0x92400e);
    const crimsonMat = makePbrMat(0xdc2626, 0.22, 0.32, boardEnvMap, 0x7f1d1d);
    const rubyRoofMat = makePbrMat(0xb91c1c, 0.30, 0.26, boardEnvMap, 0x7f1d1d);
    const marbleMat = makePbrMat(0xfef2f2, 0.12, 0.25, boardEnvMap);
    const glassMat = makePbrMat(0x38bdf8, 0.72, 0.10, boardEnvMap, 0x0369a1);
    const facadeMat = new THREE.MeshLambertMaterial({ map: getHotelFacadeTexture() });

    const baseMarble = new THREE.Mesh(new THREE.BoxGeometry(1.50, 0.05, 0.52), marbleMat);
    baseMarble.position.set(0, 0.025, 0);
    hGrp.add(
      baseMarble,
      box(1.40, 0.04, 0.45, 0x991b1b, 0, 0.06, 0),
      box(0.24, 0.015, 0.28, 0xef4444, 0, 0.088, 0.14, { basic: true }),
      box(0.28, 0.011, 0.28, 0xfacc15, 0, 0.085, 0.14, { basic: true })
    );

    [-0.63, 0.63].forEach(px => {
      hGrp.add(
        cyl(0.075, 0.06, 0.10, 8, 0xb91c1c, px, 0.10, 0.14),
        cyl(0.024, 0.032, 0.24, 6, 0x78350f, px, 0.24, 0.14),
        cone(0.14, 0.13, 6, 0x15803d, px, 0.38, 0.14, { flat: true }),
        cone(0.10, 0.11, 6, 0x16a34a, px, 0.45, 0.14, { flat: true })
      );
    });

    [-0.44, 0.44].forEach(wx => {
      const wing = new THREE.Mesh(
        new THREE.BoxGeometry(0.38, 0.58, 0.30),
        [facadeMat, facadeMat, crimsonMat, crimsonMat, facadeMat, facadeMat]
      );
      wing.position.set(wx, 0.37, -0.02);
      const wingTrim = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.038, 0.34), goldMat);
      wingTrim.position.set(wx, 0.67, -0.02);
      const wingRedTop = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.04, 0.30), rubyRoofMat);
      wingRedTop.position.set(wx, 0.70, -0.02);
      hGrp.add(wing, wingTrim, wingRedTop);
    });

    const mainTower = new THREE.Mesh(
      new THREE.BoxGeometry(0.60, 0.96, 0.38),
      [facadeMat, facadeMat, crimsonMat, crimsonMat, facadeMat, facadeMat]
    );
    mainTower.position.set(0, 0.56, -0.02);
    hGrp.add(mainTower);

    [[-0.30, 0.17], [0.30, 0.17], [-0.30, -0.21], [0.30, -0.21]].forEach(([cx, cz]) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.98, 0.048), goldMat);
      col.position.set(cx, 0.56, cz);
      hGrp.add(col);
    });

    const atrium = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.66, 0.03), glassMat);
    atrium.position.set(0, 0.66, 0.178);
    const bar1 = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.032, 0.04), goldMat);
    bar1.position.set(0, 0.54, 0.182);
    const bar2 = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.032, 0.04), goldMat);
    bar2.position.set(0, 0.76, 0.182);
    hGrp.add(atrium, bar1, bar2);

    const canopyGold = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.045, 0.21), goldMat);
    canopyGold.position.set(0, 0.30, 0.23);
    const canopyRed = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.032, 0.18), crimsonMat);
    canopyRed.position.set(0, 0.335, 0.23);
    const pL = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.22, 8), goldMat);
    pL.position.set(-0.19, 0.19, 0.30);
    const pR = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.22, 8), goldMat);
    pR.position.set(0.19, 0.19, 0.30);
    hGrp.add(canopyGold, canopyRed, pL, pR, box(0.22, 0.19, 0.04, 0xfef08a, 0, 0.18, 0.18, { basic: true }));

    const roofGold = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.05, 0.44), goldMat);
    roofGold.position.set(0, 1.06, -0.02);
    const roofRed = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.055, 0.36), rubyRoofMat);
    roofRed.position.set(0, 1.11, -0.02);
    const helipad = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.26), new THREE.MeshBasicMaterial({ map: getHelipadTexture() }));
    helipad.rotation.x = -Math.PI / 2;
    helipad.position.set(0.44, 0.725, -0.02);

    hGrp.add(
      roofGold, roofRed,
      box(0.26, 0.028, 0.18, 0x38bdf8, -0.44, 0.722, -0.02, { basic: true }),
      helipad
    );

    const crownDome = new THREE.Mesh(new THREE.SphereGeometry(0.20, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), crimsonMat);
    crownDome.position.set(0, 1.12, -0.02);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.22, 8), goldMat);
    spire.position.set(0, 1.38, -0.02);
    const topBeacon = sph(0.04, 0xef4444, 0, 1.50, -0.02, { basic: true });
    hGrp.add(crownDome, spire, topBeacon);

    const signMat = new THREE.MeshBasicMaterial({ map: getHotelMarqueeTexture() });
    const hSign = new THREE.Mesh(
      new THREE.BoxGeometry(0.64, 0.22, 0.05),
      [goldMat, goldMat, goldMat, goldMat, signMat, signMat]
    );
    hSign.position.set(0, 1.24, 0.18);
    hGrp.add(hSign);

    return hGrp;
  }

  // -----------------------------------------------------------------------
  // 4. VIDEOTRON BESAR DI SISI JALAN (MEMBENTANG UTARA-SELATAN SEJAJAR POHON!)
  // -----------------------------------------------------------------------
  function drawVideotronCanvas(elapsed = 0) {
    if (!videotron) return;
    const { canvas, ctx, tex } = videotron;
    const W = canvas.width, H = canvas.height;

    const playersArr = Array.isArray(window.players) ? window.players : [];
    const curIdx = Number.isInteger(window.currentPlayerIdx) ? window.currentPlayerIdx : 0;
    const activeCityName = (window.MonoCities && window.MonoCities.getActive().name) || 'Kota Kudus';
    const tilesArr = (window.MonoData && Array.isArray(window.MonoData.TILES)) ? window.MonoData.TILES : [];
    const fmtShort = (window.MonoData && typeof window.MonoData.formatRpShort === 'function')
      ? window.MonoData.formatRpShort
      : (v) => 'Rp ' + Math.round((v || 0) / 1000) + 'rb';

    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#020617');
    bg.addColorStop(0.5, '#0f172a');
    bg.addColorStop(1, '#020617');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = 'rgba(56, 189, 248, 0.05)';
    for (let sy = 0; sy < H; sy += 8) ctx.fillRect(0, sy, W, 2);

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 6;
    strokeRoundRect(ctx, 6, 6, W - 12, H - 12, 18);

    const hdrGrad = ctx.createLinearGradient(14, 14, W - 14, 14);
    hdrGrad.addColorStop(0, '#1e3a8a');
    hdrGrad.addColorStop(0.5, '#0284c7');
    hdrGrad.addColorStop(1, '#1e3a8a');
    ctx.fillStyle = hdrGrad;
    fillRoundRect(ctx, 14, 14, W - 28, 46, 12);

    const pulseOn = Math.floor(elapsed * 2.2) % 2 === 0;
    ctx.fillStyle = pulseOn ? '#ef4444' : '#7f1d1d';
    ctx.beginPath();
    ctx.arc(38, 37, 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fef08a';
    ctx.font = '900 18px Nunito, sans-serif';
    ctx.fillText('LIVE', 54, 38);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 22px Fredoka, Nunito, sans-serif';
    ctx.fillText(`MONOPOLI ${activeCityName.toUpperCase()}`, W / 2 + 12, 38);

    const aliveCount = playersArr.filter(p => p && !p.bankrupt).length;
    ctx.textAlign = 'right';
    ctx.fillStyle = '#bae6fd';
    ctx.font = '900 16px Nunito, sans-serif';
    ctx.fillText(playersArr.length ? `${aliveCount}/${playersArr.length} AKTIF` : 'STANDBY', W - 28, 38);

    if (!playersArr.length) {
      ctx.textAlign = 'center';
      ctx.fillStyle = '#38bdf8';
      ctx.font = '900 32px Fredoka, Nunito, sans-serif';
      ctx.fillText('SELAMAT DATANG!', W / 2, H / 2 - 22);
      ctx.fillStyle = '#fde047';
      ctx.font = '900 22px Nunito, sans-serif';
      ctx.fillText(`ALUN-ALUN ${activeCityName.toUpperCase()}`, W / 2, H / 2 + 18);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '800 17px Nunito, sans-serif';
      ctx.fillText('Mulai permainan untuk menampilkan klasemen pemain', W / 2, H / 2 + 58);
    } else {
      const cols = playersArr.length <= 2 ? 1 : 2;
      const rows = playersArr.length <= 2 ? Math.max(1, playersArr.length) : 2;
      const padX = 16, gapX = 12, gapY = 10;
      const areaTop = 72, areaBot = H - 56;
      const areaH = areaBot - areaTop;
      const cardW = (W - padX * 2 - gapX * (cols - 1)) / cols;
      const cardH = (areaH - gapY * (rows - 1)) / rows;

      playersArr.slice(0, 4).forEach((p, idx) => {
        if (!p) return;
        const cIdx = idx % cols;
        const rIdx = Math.floor(idx / cols);
        const cx = padX + cIdx * (cardW + gapX);
        const cy = areaTop + rIdx * (cardH + gapY);

        const isTurn = idx === curIdx && !p.bankrupt && !window.isGameOver;
        const isDead = !!p.bankrupt;
        const isMinus = !isDead && p.money < 0;
        const accent = isDead ? '#475569' : (p.color || '#38bdf8');

        ctx.fillStyle = isDead
          ? 'rgba(30, 41, 59, 0.55)'
          : (isTurn ? 'rgba(250, 204, 21, 0.18)' : 'rgba(15, 23, 42, 0.88)');
        fillRoundRect(ctx, cx, cy, cardW, cardH, 14);

        ctx.strokeStyle = isTurn ? '#fde047' : accent;
        ctx.lineWidth = isTurn ? 4.5 : 2.5;
        strokeRoundRect(ctx, cx, cy, cardW, cardH, 14);

        ctx.fillStyle = accent;
        fillRoundRect(ctx, cx + 6, cy + 8, 9, cardH - 16, 4);

        const avSize = Math.min(54, cardH - 28);
        const avX = cx + 24 + avSize / 2;
        const avY = cy + cardH / 2;
        ctx.fillStyle = isDead ? '#334155' : 'rgba(255,255,255,0.14)';
        ctx.beginPath();
        ctx.arc(avX, avY, avSize / 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = `${Math.round(avSize * 0.62)}px sans-serif`;
        ctx.fillText(isDead ? '💀' : ((p.char && p.char.emoji) || '🙂'), avX, avY + 2);

        const tx = avX + avSize / 2 + 12;
        const maxTW = cx + cardW - tx - 10;
        ctx.textAlign = 'left';

        const rawName = String(p.name || `P${idx + 1}`).slice(0, 12);
        ctx.fillStyle = isDead ? '#94a3b8' : '#ffffff';
        ctx.font = cols === 1 ? '900 24px Nunito, sans-serif' : '900 19px Nunito, sans-serif';
        ctx.fillText(isTurn ? `▶ ${rawName}` : rawName, tx, cy + cardH * 0.27, maxTW);

        ctx.fillStyle = isDead ? '#64748b' : (isMinus ? '#fb7185' : '#4ade80');
        ctx.font = cols === 1 ? '900 26px Fredoka, Nunito, sans-serif' : '900 22px Fredoka, Nunito, sans-serif';
        ctx.fillText(isDead ? 'BANGKRUT' : fmtShort(p.money), tx, cy + cardH * 0.56, maxTW);

        const tileShort = (tilesArr[p.tile] && tilesArr[p.tile].short) || '';
        const statusTxt = isDead
          ? 'Keluar permainan'
          : (p.inJail ? '🚔 Penjara' : (isMinus ? '😢 Minus' : `📍 ${tileShort}`));
        ctx.fillStyle = isTurn ? '#fef08a' : (isMinus ? '#fda4af' : '#bae6fd');
        ctx.font = '800 14px Nunito, sans-serif';
        ctx.fillText(statusTxt, tx, cy + cardH * 0.81, maxTW);
      });
    }

    ctx.fillStyle = '#0f172a';
    fillRoundRect(ctx, 14, H - 44, W - 28, 32, 9);
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
    ctx.lineWidth = 2;
    strokeRoundRect(ctx, 14, H - 44, W - 28, 32, 9);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    let tickerText = `✨ ${activeCityName.toUpperCase()} • MONOPOLI 3D ✨`;
    if (playersArr.length) {
      const spIdx = Math.floor(elapsed / 2.8) % playersArr.length;
      const sp = playersArr[spIdx];
      if (sp) {
        const tileName = (tilesArr[sp.tile] && tilesArr[sp.tile].name) || 'Papan';
        const em = sp.bankrupt ? '💀' : ((sp.char && sp.char.emoji) || '🎮');
        tickerText = sp.bankrupt
          ? `${em} ${sp.name.toUpperCase()} — BANGKRUT`
          : `★ ${em} ${sp.name.toUpperCase()} • ${fmtShort(sp.money)} • ${tileName}`;
      }
    }
    ctx.fillStyle = '#fde047';
    ctx.font = '900 15px Nunito, sans-serif';
    ctx.fillText(tickerText, W / 2, H - 27, W - 52);

    tex.needsUpdate = true;
  }

  function buildAlunVideotron(parent, isNight, api) {
    const { box, sph, boardEnvMap } = api;
    const g = new THREE.Group();
    // Posisi di sisi jalan Timur tepat di barisan pohon (celah antara pohon z=-0.7 & z=+0.7)
    // Membentang lurus dari Utara ke Selatan sejajar jalan & pohon (-Math.PI / 2)!
    g.position.set(4.52, 0.25, 0.0);
    g.rotation.y = -Math.PI / 2;

    const steelMat = makePbrMat(0x1e293b, 0.65, 0.30, boardEnvMap);
    const steelLight = makePbrMat(0x64748b, 0.70, 0.28, boardEnvMap);
    const goldAccent = makePbrMat(0xfacc15, 0.80, 0.22, boardEnvMap, 0x92400e);

    // Pondasi ringkas pas di celah antar pohon & tidak menyentuh tiang lampion
    g.add(
      box(0.74, 0.14, 0.66, 0x475569, 0, 0.07, 0),
      box(0.58, 0.10, 0.52, 0x94a3b8, 0, 0.19, 0)
    );

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 1.90, 12), steelMat);
    pole.position.set(0, 1.14, 0);
    const collar1 = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.20, 0.08, 12), steelLight);
    collar1.position.set(0, 0.55, 0);
    const collar2 = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.08, 12), steelLight);
    collar2.position.set(0, 1.94, 0);
    g.add(pole, collar1, collar2);

    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 384;
    const ctx = canvas.getContext('2d');
    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 4;
    tex.minFilter = THREE.LinearFilter;

    const cab = new THREE.Mesh(new THREE.BoxGeometry(3.92, 2.36, 0.24), steelMat);
    cab.position.set(0, 3.20, 0);
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(4.02, 0.09, 0.30), steelLight);
    topBar.position.set(0, 4.41, 0);
    const botBar = new THREE.Mesh(new THREE.BoxGeometry(4.02, 0.10, 0.32), steelLight);
    botBar.position.set(0, 2.00, 0);
    const leftTrim = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.40, 0.28), goldAccent);
    leftTrim.position.set(-1.98, 3.20, 0);
    const rightTrim = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.40, 0.28), goldAccent);
    rightTrim.position.set(1.98, 3.20, 0);
    g.add(cab, topBar, botBar, leftTrim, rightTrim);

    // 2 sisi layar (hadap Barat ke lapangan Alun-Alun & hadap Timur ke sisi jalan) — anti mirror!
    const screenMat = new THREE.MeshBasicMaterial({ map: tex });
    const frontScreen = new THREE.Mesh(new THREE.PlaneGeometry(3.72, 2.16), screenMat);
    frontScreen.position.set(0, 3.20, 0.13);
    const backScreen = new THREE.Mesh(new THREE.PlaneGeometry(3.72, 2.16), screenMat);
    backScreen.position.set(0, 3.20, -0.13);
    backScreen.rotation.y = Math.PI;
    g.add(frontScreen, backScreen);

    const leds = [];
    [-1.4, -0.46, 0.46, 1.4].forEach(lx => {
      const bulb = sph(0.065, isNight ? 0x38bdf8 : 0xfacc15, lx, 4.50, 0, { basic: true });
      g.add(bulb);
      leds.push(bulb);
    });

    parent.add(g);
    videotron = { canvas, ctx, tex, group: g, lastDraw: -10, lastSig: '', leds };
    drawVideotronCanvas(0);
  }

  // -----------------------------------------------------------------------
  // 5. EKSPRESI 3D RAMPING + SLOW-MO TANPA TEKS + FIX HAPUS SAAT BANGKRUT
  // -----------------------------------------------------------------------
  function ensureSlowMoOverlay() {
    let el = document.getElementById('mono-slowmo-fx');
    if (!el) {
      el = document.createElement('div');
      el.id = 'mono-slowmo-fx';
      el.style.cssText = 'position:fixed;inset:0;z-index:16;pointer-events:none;opacity:0;transition:opacity 0.28s ease;background:radial-gradient(circle at center, transparent 48%, rgba(220,38,38,0.34) 100%);';
      document.body.appendChild(el);
    }
    const oldBadge = document.getElementById('mono-slowmo-badge');
    if (oldBadge) oldBadge.remove();
    return el;
  }

  function setSlowMoEffect(active) {
    const el = ensureSlowMoOverlay();
    el.style.opacity = active ? '1' : '0';
  }

  function removePlayerMood(playerId) {
    const rec = moodMap.get(playerId);
    if (!rec) return;
    if (rec.sprite) {
      rec.sprite.visible = false;
      try {
        if (rec.sprite.parent) rec.sprite.parent.remove(rec.sprite);
        if (window.scene) window.scene.remove(rec.sprite);
        if (rec.sprite.material) rec.sprite.material.dispose();
      } catch (e) {}
    }
    moodMap.delete(playerId);
  }

  function setPlayerMood(player, mood, durationMs = 0) {
    if (!player) return;
    const pid = player.id;

    if (!mood || player.bankrupt) {
      removePlayerMood(pid);
      return;
    }
    if (!window.scene) return;

    let rec = moodMap.get(pid);
    const tex = getMoodTexture(mood);
    if (!rec) {
      const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
      const sprite = new THREE.Sprite(mat);
      sprite.scale.set(0.92, 0.92, 1);
      sprite.renderOrder = 999;
      window.scene.add(sprite);
      rec = { sprite, mood, expiresAt: 0, startedAt: performance.now() };
      moodMap.set(pid, rec);
    } else {
      if (rec.sprite.parent !== window.scene) window.scene.add(rec.sprite);
      rec.sprite.visible = true;
      if (rec.mood !== mood) {
        rec.sprite.material.map = tex;
        rec.sprite.material.needsUpdate = true;
        rec.mood = mood;
        rec.startedAt = performance.now();
      }
    }

    rec.expiresAt = durationMs > 0 ? (performance.now() + durationMs) : 0;
    if (player.mesh) {
      rec.sprite.position.set(player.mesh.position.x, player.mesh.position.y + 1.98, player.mesh.position.z);
    }
  }

  function clearAllMoods() {
    Array.from(moodMap.keys()).forEach(removePlayerMood);
    for (let i = slowMoBills.length - 1; i >= 0; i--) {
      const b = slowMoBills[i];
      try { if (window.scene) window.scene.remove(b); b.material.dispose(); } catch (e) {}
    }
    slowMoBills = [];
    setSlowMoEffect(false);
  }

  function spawnSlowMoCashTransfer(fromPos, toPos, count = 10) {
    if (!window.scene || !fromPos || !toPos) return;
    const total = Math.min(14, Math.max(6, count));
    const billGeo = new THREE.BoxGeometry(0.32, 0.035, 0.18);
    for (let i = 0; i < total; i++) {
      const bill = new THREE.Mesh(
        billGeo,
        new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0x22c55e : 0xfacc15 })
      );
      bill.visible = false;
      bill.userData = {
        from: fromPos.clone().add(new THREE.Vector3(0, 1.0, 0)),
        to: toPos.clone().add(new THREE.Vector3(0, 1.1, 0)),
        delay: i * 0.14,
        t: 0,
        dur: 1.45,
        arcH: 2.7 + (i % 3) * 0.50
      };
      window.scene.add(bill);
      slowMoBills.push(bill);
    }
  }

  // -----------------------------------------------------------------------
  // 6. PERINDAH REALISME DIORAMA TENGAH & LANGIT
  // -----------------------------------------------------------------------
  function resetDynamicItems() {
    dynamicItems = [];
    if (videotron && videotron.tex) {
      try { videotron.tex.dispose(); } catch (e) {}
    }
    videotron = null;
  }

  function enhanceCenterDiorama(cGrp, arena, api) {
    const { box, cyl, sph } = api;
    const isNight = arena.id === 'kota' || arena.id === 'pantai';

    const lawnGeo = new THREE.ShapeGeometry(createRoundedRectShape(7.62, 8.12, 1.12), 10);
    lawnGeo.rotateX(-Math.PI / 2);
    const grassOverlay = new THREE.Mesh(
      lawnGeo,
      new THREE.MeshLambertMaterial({ map: getGrassTexture(isNight), transparent: true, opacity: 0.72 })
    );
    grassOverlay.position.y = 0.302;
    cGrp.add(grassOverlay);

    const paveOverlay = new THREE.Mesh(
      new THREE.PlaneGeometry(1.16, 5.36),
      new THREE.MeshLambertMaterial({ map: getPavingTexture(isNight), transparent: true, opacity: 0.88 })
    );
    paveOverlay.rotation.x = -Math.PI / 2;
    paveOverlay.position.set(3.65, 0.318, 0.15);
    cGrp.add(paveOverlay);

    const poolMat = new THREE.MeshBasicMaterial({
      map: getLightPoolTexture(isNight ? '253,224,71' : '255,251,235'),
      transparent: true,
      opacity: isNight ? 0.58 : 0.20,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    [[-3.65, -3.85], [3.65, -3.85], [-3.65, 3.85], [3.65, 3.85]].forEach(([lx, lz]) => {
      const glow = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), poolMat);
      glow.rotation.x = -Math.PI / 2;
      glow.position.set(lx, 0.309, lz);
      cGrp.add(glow);
    });

    const flowerCols = [0xec4899, 0xfacc15, 0xf97316, 0xa855f7, 0x38bdf8];
    [[-3.25, -2.55], [3.05, 2.55], [-3.15, 2.95], [3.10, -2.95]].forEach(([fx, fz], idx) => {
      const bed = new THREE.Group();
      bed.position.set(fx, 0.30, fz);
      bed.add(cyl(0.36, 0.40, 0.06, 10, 0x78350f, 0, 0.03, 0));
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2;
        bed.add(
          sph(0.09, 0x15803d, Math.cos(a) * 0.18, 0.09, Math.sin(a) * 0.18, { flat: true }),
          sph(0.055, flowerCols[(k + idx) % flowerCols.length], Math.cos(a) * 0.18, 0.15, Math.sin(a) * 0.18)
        );
      }
      cGrp.add(bed);
    });

    const shirtCols = [0xef4444, 0x3b82f6, 0xfacc15, 0x10b981, 0xec4899, 0xf97316];
    for (let i = 0; i < 6; i++) {
      const ped = new THREE.Group();
      ped.add(
        cyl(0.045, 0.055, 0.16, 6, shirtCols[i], 0, 0.15, 0),
        sph(0.052, 0xfde68a, 0, 0.27, 0),
        box(0.032, 0.09, 0.032, 0x1e293b, -0.025, 0.045, 0),
        box(0.032, 0.09, 0.032, 0x1e293b,  0.025, 0.045, 0)
      );
      ped.userData = { kind: 'walker', u: i / 6, speed: 0.014 + (i % 3) * 0.003, dir: i % 2 === 0 ? 1 : -1, phase: i * 1.4 };
      cGrp.add(ped);
      dynamicItems.push(ped);
    }

    buildAlunVideotron(cGrp, isNight, api);
  }

  function enhanceSkyEnvironment(envGroup, arena, api) {
    const { sph } = api;
    const isNight = arena.id === 'kota';
    const isSunset = arena.id === 'pantai';

    const celestial = new THREE.Group();
    celestial.position.set(isSunset ? -24 : 26, isSunset ? 18 : 34, -46);
    const orbCol = isNight ? 0xf8fafc : (isSunset ? 0xf97316 : 0xfef08a);
    celestial.add(sph(isNight ? 2.6 : 3.4, orbCol, 0, 0, 0, { basic: true }));

    const haloMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(isNight ? 14 : 20, isNight ? 14 : 20),
      new THREE.MeshBasicMaterial({
        map: getLightPoolTexture(isNight ? '226,232,240' : (isSunset ? '251,146,60' : '254,240,138')),
        transparent: true,
        opacity: isNight ? 0.55 : 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    haloMesh.userData = { kind: 'billboard' };
    celestial.add(haloMesh);
    envGroup.add(celestial);
    dynamicItems.push(haloMesh);

    if (isNight) {
      const starCount = 120;
      const geo = new THREE.BufferGeometry();
      const pos = new Float32Array(starCount * 3);
      for (let i = 0; i < starCount; i++) {
        const th = Math.random() * Math.PI * 2;
        const ph = Math.random() * Math.PI * 0.42;
        const r = 88;
        pos[i * 3]     = Math.sin(ph) * Math.cos(th) * r;
        pos[i * 3 + 1] = Math.cos(ph) * r + 6;
        pos[i * 3 + 2] = Math.sin(ph) * Math.sin(th) * r;
      }
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const stars = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xfef9c3, size: 0.7, transparent: true, opacity: 0.9 }));
      stars.userData = { kind: 'stars' };
      envGroup.add(stars);
      dynamicItems.push(stars);
    }
  }

  function update(dt, elapsed) {
    for (let i = 0; i < dynamicItems.length; i++) {
      const it = dynamicItems[i], ud = it.userData;
      if (!ud) continue;
      if (ud.kind === 'walker') {
        ud.u = (ud.u + ud.dir * ud.speed * dt + 1) % 1;
        const hx = 4.68, hz = 4.92, p = ud.u * 4;
        const seg = Math.floor(p), f = p - seg;
        let x = 0, z = 0, yaw = 0;
        if (seg === 0)      { x = -hx + f * 2 * hx; z =  hz; yaw = ud.dir > 0 ? Math.PI / 2 : -Math.PI / 2; }
        else if (seg === 1) { x =  hx; z =  hz - f * 2 * hz; yaw = ud.dir > 0 ? Math.PI : 0; }
        else if (seg === 2) { x =  hx - f * 2 * hx; z = -hz; yaw = ud.dir > 0 ? -Math.PI / 2 : Math.PI / 2; }
        else                { x = -hx; z = -hz + f * 2 * hz; yaw = ud.dir > 0 ? 0 : Math.PI; }
        it.position.set(x, 0.30 + Math.abs(Math.sin(elapsed * 8 + ud.phase)) * 0.035, z);
        it.rotation.y = yaw;
      } else if (ud.kind === 'billboard' && window.camera) {
        it.lookAt(window.camera.position);
      } else if (ud.kind === 'stars' && it.material) {
        it.material.opacity = 0.65 + Math.sin(elapsed * 2.2) * 0.25;
      }
    }

    if (videotron) {
      const playersArr = Array.isArray(window.players) ? window.players : [];
      const curIdx = Number.isInteger(window.currentPlayerIdx) ? window.currentPlayerIdx : 0;
      const cityId = (window.MonoCities && window.MonoCities.getActiveId()) || 'kudus';
      const sig = `${cityId}|${curIdx}|${playersArr.map(p => `${p?.name}:${p?.money}:${p?.tile}:${p?.inJail ? 1 : 0}:${p?.bankrupt ? 1 : 0}`).join(',')}`;

      if (sig !== videotron.lastSig || (elapsed - videotron.lastDraw) >= 0.45) {
        videotron.lastSig = sig;
        videotron.lastDraw = elapsed;
        drawVideotronCanvas(elapsed);
      }

      if (Array.isArray(videotron.leds)) {
        const beat = Math.floor(elapsed * 3);
        videotron.leds.forEach((b, idx) => {
          b.material.color.setHex((beat + idx) % 2 === 0 ? 0x38bdf8 : 0xfacc15);
        });
      }
    }

    for (let i = slowMoBills.length - 1; i >= 0; i--) {
      const b = slowMoBills[i], ud = b.userData;
      if (ud.delay > 0) { ud.delay -= dt; continue; }
      b.visible = true;
      ud.t += dt / ud.dur;
      const p = Math.min(1, ud.t);
      b.position.lerpVectors(ud.from, ud.to, p);
      b.position.y += Math.sin(p * Math.PI) * ud.arcH;
      b.rotation.x += 5 * dt;
      b.rotation.y += 7 * dt;
      if (p >= 1) {
        if (window.scene) window.scene.remove(b);
        b.material.dispose();
        slowMoBills.splice(i, 1);
      }
    }

    const playersArr = Array.isArray(window.players) ? window.players : [];
    const aliveById = new Map();
    playersArr.forEach(p => {
      if (p && !p.bankrupt && p.mesh) aliveById.set(p.id, p);
    });
    Array.from(moodMap.keys()).forEach(pid => {
      if (!aliveById.has(pid)) removePlayerMood(pid);
    });

    const now = performance.now();
    aliveById.forEach(p => {
      let rec = moodMap.get(p.id);

      if (rec && rec.expiresAt > 0 && now >= rec.expiresAt) {
        if (p.money < 0) setPlayerMood(p, 'sad', 0);
        else removePlayerMood(p.id);
        rec = moodMap.get(p.id);
      } else if (!rec && p.money < 0) {
        setPlayerMood(p, 'sad', 0);
        rec = moodMap.get(p.id);
      } else if (rec && rec.mood === 'sad' && p.money >= 0) {
        removePlayerMood(p.id);
        rec = null;
      }

      if (rec && rec.sprite) {
        const age = (now - rec.startedAt) * 0.001;
        const pop = Math.min(1, age * 5.5);
        const bounce = pop < 1 ? (0.65 + Math.sin(pop * Math.PI * 0.7) * 0.45) : 1.0;

        let ox = 0, oy = 1.98;
        if (rec.mood === 'shocked') {
          ox = Math.sin(elapsed * 34) * 0.11;
          oy = 2.06 + Math.abs(Math.sin(elapsed * 14)) * 0.12;
          if (!p._moving) p.mesh.rotation.z = Math.sin(elapsed * 26) * 0.11;
        } else if (rec.mood === 'happy_cash') {
          oy = 2.04 + Math.abs(Math.sin(elapsed * 8)) * 0.18;
          if (!p._moving) p.mesh.rotation.z = Math.sin(elapsed * 7) * 0.06;
        } else if (rec.mood === 'sad') {
          oy = 1.92 + Math.sin(elapsed * 2.2) * 0.06;
          if (!p._moving) p.mesh.rotation.z = 0;
        }

        rec.sprite.position.set(p.mesh.position.x + ox, p.mesh.position.y + oy, p.mesh.position.z);
        const sc = (rec.mood === 'sad' ? 0.86 : 0.98) * bounce;
        rec.sprite.scale.set(sc, sc, 1);
      } else if (!p._moving && Math.abs(p.mesh.rotation.z) > 0.001) {
        p.mesh.rotation.z *= 0.85;
      }
    });
  }

  return {
    buildLuxuryHouses,
    buildGrandHotel,
    enhanceCenterDiorama,
    enhanceSkyEnvironment,
    setPlayerMood,
    removePlayerMood,
    setSlowMoEffect,
    spawnSlowMoCashTransfer,
    clearAllMoods,
    resetDynamicItems,
    update
  };
})();
