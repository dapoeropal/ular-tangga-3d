// =========================================================================
// MONOPOLI-LUXURY.JS V1.1 — VILLA HIJAU MEWAH, GRAND HOTEL MERAH BINTANG 5,
// REALISME DIORAMA + EKSPRESI 3D (KAGET, SENYUM CUAN, SEDIH) + SLOW MOTION
// =========================================================================
window.MonoLuxury = (function () {
  const _texCache = {};
  let dynamicItems = [];
  const moodMap = new Map(); // playerId -> { sprite, mood, expiresAt, startedAt }
  let slowMoBills = [];

  function getCachedTex(key, builder) {
    if (_texCache[key]) return _texCache[key];
    const tex = builder();
    tex.anisotropy = 4;
    tex.userData = { _keep: true };
    _texCache[key] = tex;
    return tex;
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

  // Fasad Grand Hotel MERAH MEWAH + Jendela Emas Menyala (Ciri Khas Hotel Monopoli!)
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

  // Tekstur Sprite Ekspresi Wajah 3D (Kaget, Senyum Terima Uang, Sedih)
  function getMoodTexture(mood) {
    return getCachedTex('mood_badge_' + mood, () => {
      const c = document.createElement('canvas'); c.width = 256; c.height = 256;
      const ctx = c.getContext('2d');
      ctx.clearRect(0, 0, 256, 256);

      const cfg = mood === 'shocked'
        ? { bg1: '#ef4444', bg2: '#991b1b', ring: '#fde047', emoji: '😱', label: 'KAGET!!' }
        : (mood === 'happy_cash'
          ? { bg1: '#22c55e', bg2: '#15803d', ring: '#fef08a', emoji: '🤑', label: 'CUAN!!' }
          : { bg1: '#3b82f6', bg2: '#1e3a8a', ring: '#93c5fd', emoji: '😢', label: 'SEDIH...' });

      ctx.save();
      ctx.beginPath();
      ctx.arc(128, 114, 92, 0, Math.PI * 2);
      const grad = ctx.createRadialGradient(104, 82, 18, 128, 114, 96);
      grad.addColorStop(0, cfg.bg1);
      grad.addColorStop(1, cfg.bg2);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.lineWidth = 10;
      ctx.strokeStyle = cfg.ring;
      ctx.stroke();

      // Ekor balon komik menunjuk kepala karakter
      ctx.beginPath();
      ctx.moveTo(106, 202);
      ctx.lineTo(128, 244);
      ctx.lineTo(150, 202);
      ctx.closePath();
      ctx.fillStyle = cfg.bg2;
      ctx.fill();
      ctx.lineWidth = 6;
      ctx.strokeStyle = cfg.ring;
      ctx.stroke();
      ctx.restore();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '96px sans-serif';
      ctx.fillText(cfg.emoji, 128, 102);

      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(38, 154, 180, 38, 14) : ctx.fillRect(38, 154, 180, 38);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 24px Nunito, sans-serif';
      ctx.fillText(cfg.label, 128, 174);

      ctx.font = '38px sans-serif';
      if (mood === 'shocked') {
        ctx.fillText('⚡', 44, 48);
        ctx.fillText('💦', 212, 52);
      } else if (mood === 'happy_cash') {
        ctx.fillText('💵', 42, 50);
        ctx.fillText('✨', 214, 48);
      } else {
        ctx.fillText('💧', 44, 52);
        ctx.fillText('☁️', 210, 48);
      }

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
  // 2. CLUSTER VILLA HIJAU MEWAH (1–4 RUMAH CIRI KHAS HIJAU MONOPOLI!)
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
      const mainRoof = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.18, 4), roofGreenMat);
      mainRoof.position.set(0, roofY + 0.11, -0.005);
      mainRoof.rotation.y = Math.PI / 4;
      mainRoof.scale.set(1.08, 1.0, 0.94);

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
  // 3. GRAND HOTEL MERAH BINTANG 5 (CIRI KHAS MERAH MONOPOLI + EMAS MEWAH!)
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
  // 4. SISTEM EKSPRESI WAJAH 3D (😱 KAGET, 🤑 SENYUM CUAN, 😢 SEDIH) & SLOW-MO
  // -----------------------------------------------------------------------
  function ensureSlowMoOverlay() {
    let el = document.getElementById('mono-slowmo-fx');
    if (!el) {
      el = document.createElement('div');
      el.id = 'mono-slowmo-fx';
      el.style.cssText = 'position:fixed;inset:0;z-index:16;pointer-events:none;opacity:0;transition:opacity 0.28s ease;background:radial-gradient(circle at center, transparent 42%, rgba(220,38,38,0.42) 100%);';
      const badge = document.createElement('div');
      badge.id = 'mono-slowmo-badge';
      badge.style.cssText = 'position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);padding:8px 18px;border-radius:999px;background:rgba(15,23,42,0.88);border:2px solid #fde047;color:#fef08a;font-family:Baloo 2,Fredoka,sans-serif;font-weight:800;font-size:15px;letter-spacing:0.04em;box-shadow:0 12px 30px rgba(0,0,0,0.45);';
      badge.textContent = '⏱️ SLOW MOTION • AWAS SEWA MAHAL!';
      el.appendChild(badge);
      document.body.appendChild(el);
    }
    return el;
  }

  function setSlowMoEffect(active, label = '⏱️ SLOW MOTION • AWAS SEWA MAHAL!') {
    const el = ensureSlowMoOverlay();
    const badge = document.getElementById('mono-slowmo-badge');
    if (badge && label) badge.textContent = label;
    el.style.opacity = active ? '1' : '0';
  }

  function setPlayerMood(player, mood, durationMs = 0) {
    if (!window.scene || !player || player.bankrupt) return;
    const pid = player.id;
    let rec = moodMap.get(pid);

    if (!mood) {
      if (rec) {
        try { window.scene.remove(rec.sprite); rec.sprite.material.dispose(); } catch (e) {}
        moodMap.delete(pid);
      }
      return;
    }

    const tex = getMoodTexture(mood);
    if (!rec) {
      const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
      const sprite = new THREE.Sprite(mat);
      sprite.scale.set(1.38, 1.38, 1);
      sprite.renderOrder = 999;
      window.scene.add(sprite);
      rec = { sprite, mood, expiresAt: 0, startedAt: performance.now() };
      moodMap.set(pid, rec);
    } else if (rec.mood !== mood) {
      rec.sprite.material.map = tex;
      rec.sprite.material.needsUpdate = true;
      rec.mood = mood;
      rec.startedAt = performance.now();
    }

    rec.expiresAt = durationMs > 0 ? (performance.now() + durationMs) : 0;
    if (player.mesh) {
      rec.sprite.position.set(player.mesh.position.x, player.mesh.position.y + 2.25, player.mesh.position.z);
    }
  }

  function clearAllMoods() {
    moodMap.forEach(rec => {
      try { if (window.scene) window.scene.remove(rec.sprite); rec.sprite.material.dispose(); } catch (e) {}
    });
    moodMap.clear();
    for (let i = slowMoBills.length - 1; i >= 0; i--) {
      const b = slowMoBills[i];
      try { if (window.scene) window.scene.remove(b); b.material.dispose(); } catch (e) {}
    }
    slowMoBills = [];
    setSlowMoEffect(false);
  }

  // Lembaran uang melayang pelan (slow-motion) dari korban ke pemilik properti
  function spawnSlowMoCashTransfer(fromPos, toPos, count = 10) {
    if (!window.scene || !fromPos || !toPos) return;
    const total = Math.min(14, Math.max(6, count));
    const billGeo = new THREE.BoxGeometry(0.36, 0.04, 0.20);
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
        arcH: 2.9 + (i % 3) * 0.55
      };
      window.scene.add(bill);
      slowMoBills.push(bill);
    }
  }

  // -----------------------------------------------------------------------
  // 5. PERINDAH REALISME DIORAMA TENGAH & LANGIT
  // -----------------------------------------------------------------------
  function resetDynamicItems() {
    dynamicItems = [];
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

    const now = performance.now();
    if (Array.isArray(window.players)) {
      window.players.forEach(p => {
        if (!p || p.bankrupt || !p.mesh) {
          if (p && moodMap.has(p.id)) setPlayerMood(p, null);
          return;
        }
        let rec = moodMap.get(p.id);

        if (rec && rec.expiresAt > 0 && now >= rec.expiresAt) {
          setPlayerMood(p, p.money < 0 ? 'sad' : null, 0);
          rec = moodMap.get(p.id);
        } else if (!rec && p.money < 0) {
          setPlayerMood(p, 'sad', 0);
          rec = moodMap.get(p.id);
        } else if (rec && rec.mood === 'sad' && p.money >= 0) {
          setPlayerMood(p, null);
          rec = null;
        }

        if (rec && rec.sprite) {
          const age = (now - rec.startedAt) * 0.001;
          const pop = Math.min(1, age * 5.5);
          const bounce = pop < 1 ? (0.6 + Math.sin(pop * Math.PI * 0.7) * 0.55) : 1.0;

          let ox = 0, oy = 2.25;
          if (rec.mood === 'shocked') {
            ox = Math.sin(elapsed * 34) * 0.14;
            oy = 2.38 + Math.abs(Math.sin(elapsed * 14)) * 0.16;
            if (!p._moving) p.mesh.rotation.z = Math.sin(elapsed * 26) * 0.12;
          } else if (rec.mood === 'happy_cash') {
            oy = 2.34 + Math.abs(Math.sin(elapsed * 8)) * 0.24;
            if (!p._moving) p.mesh.rotation.z = Math.sin(elapsed * 7) * 0.07;
          } else if (rec.mood === 'sad') {
            oy = 2.12 + Math.sin(elapsed * 2.2) * 0.07;
            if (!p._moving) p.mesh.rotation.z = 0;
          }

          rec.sprite.position.set(p.mesh.position.x + ox, p.mesh.position.y + oy, p.mesh.position.z);
          const sc = (rec.mood === 'sad' ? 1.25 : 1.48) * bounce;
          rec.sprite.scale.set(sc, sc, 1);
        } else if (!p._moving && Math.abs(p.mesh.rotation.z) > 0.001) {
          p.mesh.rotation.z *= 0.85;
        }
      });
    }
  }

  return {
    buildLuxuryHouses,
    buildGrandHotel,
    enhanceCenterDiorama,
    enhanceSkyEnvironment,
    setPlayerMood,
    setSlowMoEffect,
    spawnSlowMoCashTransfer,
    clearAllMoods,
    resetDynamicItems,
    update
  };
})();
