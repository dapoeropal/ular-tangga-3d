// =========================================================================
// MONOPOLI-LUXURY.JS V1.0 — UPGRADE REALISME DIORAMA, VILLA MEWAH &
// GRAND HOTEL BINTANG 5 (PBR GLASS/GOLD + TEKSTUR ALUN-ALUN + CAHAYA LAMPU
// + MATAHARI/BULAN + PENGUNJUNG ALUN-ALUN + PERFORMA ADEM DI HP)
// =========================================================================
window.MonoLuxury = (function () {
  const _texCache = {};
  let dynamicItems = [];

  function getCachedTex(key, builder) {
    if (_texCache[key]) return _texCache[key];
    const tex = builder();
    tex.anisotropy = 4;
    tex.userData = { _keep: true };
    _texCache[key] = tex;
    return tex;
  }

  // -----------------------------------------------------------------------
  // 1. TEKSTUR PROSEDURAL REALISTIS (RUMPUT BERGARIS, PAVING, FASAD HOTEL)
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

  function getHotelMarqueeTexture(ownerColor) {
    return getCachedTex('hotel_sign_' + (ownerColor || 'gold'), () => {
      const c = document.createElement('canvas'); c.width = 256; c.height = 84;
      const ctx = c.getContext('2d');
      const g = ctx.createLinearGradient(0, 0, 256, 84);
      g.addColorStop(0, '#450a0a');
      g.addColorStop(0.5, '#991b1b');
      g.addColorStop(1, '#450a0a');
      ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 84);
      ctx.strokeStyle = '#fde047'; ctx.lineWidth = 7; ctx.strokeRect(4, 4, 248, 76);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#facc15'; ctx.font = '900 18px sans-serif';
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
      ctx.fillStyle = '#334155'; ctx.fillRect(0, 0, 128, 128);
      ctx.strokeStyle = '#facc15'; ctx.lineWidth = 10;
      ctx.beginPath(); ctx.arc(64, 64, 50, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#ffffff'; ctx.font = '900 66px Nunito, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('H', 64, 68);
      return new THREE.CanvasTexture(c);
    });
  }

  function getHotelFacadeTexture() {
    return getCachedTex('hotel_facade', () => {
      const c = document.createElement('canvas'); c.width = 256; c.height = 256;
      const ctx = c.getContext('2d');
      const g = ctx.createLinearGradient(0, 0, 0, 256);
      g.addColorStop(0, '#fef3c7');
      g.addColorStop(0.5, '#f5e6c8');
      g.addColorStop(1, '#e7d3b0');
      ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256);

      for (let row = 0; row < 4; row++) {
        const y = 18 + row * 58;
        ctx.fillStyle = '#b45309';
        ctx.fillRect(0, y - 6, 256, 5);
        for (let col = 0; col < 5; col++) {
          const x = 14 + col * 48;
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(x, y, 34, 42);
          const lit = ((row * 3 + col) % 3) !== 1;
          const wg = ctx.createLinearGradient(x, y, x, y + 42);
          if (lit) {
            wg.addColorStop(0, '#fef08a');
            wg.addColorStop(0.55, '#fde047');
            wg.addColorStop(1, '#f59e0b');
          } else {
            wg.addColorStop(0, '#38bdf8');
            wg.addColorStop(1, '#1e3a8a');
          }
          ctx.fillStyle = wg;
          ctx.fillRect(x + 3, y + 3, 28, 36);
          ctx.fillStyle = 'rgba(255,255,255,0.45)';
          ctx.fillRect(x + 3, y + 26, 28, 3);
        }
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
  // 2. CLUSTER VILLA TROPIS MEWAH (1–4 RUMAH BERTINGKAT MODERN + TAMAN!)
  // -----------------------------------------------------------------------
  function buildLuxuryHouses(houses, ownerInfo, api) {
    const { box, cone, sph, boardEnvMap } = api;
    const zLot = -0.42;
    const root = new THREE.Group();

    const spacing = 0.43;
    const startX = -((houses - 1) * spacing) / 2;
    const lotW = Math.min(1.80, houses * spacing + 0.18);

    const goldMat = makePbrMat(0xeab308, 0.72, 0.24, boardEnvMap);
    const glassMat = makePbrMat(0x7dd3fc, 0.55, 0.12, boardEnvMap, 0x0284c7);
    const warmGlassMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const ownerHex = (ownerInfo && ownerInfo.colorHex) || 0x15803d;

    // Halaman rumput & pinggiran batu alam mewah di seluruh kavling
    root.add(
      box(lotW + 0.04, 0.035, 0.42, 0xcbd5e1, 0, 0.018, zLot),
      box(lotW,        0.042, 0.38, 0x22c55e, 0, 0.022, zLot),
      // Pilar lampu gerbang cluster di ujung kiri & kanan
      box(0.05, 0.10, 0.05, 0xf8fafc, -lotW * 0.48, 0.07, zLot + 0.17),
      box(0.05, 0.10, 0.05, 0xf8fafc,  lotW * 0.48, 0.07, zLot + 0.17),
      sph(0.028, 0xfef08a, -lotW * 0.48, 0.135, zLot + 0.17, { basic: true }),
      sph(0.028, 0xfef08a,  lotW * 0.48, 0.135, zLot + 0.17, { basic: true })
    );

    for (let i = 0; i < houses; i++) {
      const hx = startX + i * spacing;
      const v = new THREE.Group();
      v.position.set(hx, 0.04, zLot);

      // Jalan setapak batu + Pondasi + Lantai 1 (Dinding travertine + kisi kayu jati)
      v.add(
        box(0.09, 0.015, 0.14, 0xe7e5e4, 0, 0.008, 0.14),
        box(0.35, 0.04, 0.30, 0x64748b, 0, 0.02, 0),
        box(0.33, 0.18, 0.27, 0xfefce8, 0, 0.13, 0),
        box(0.09, 0.17, 0.28, 0x92400e, -0.105, 0.13, 0),
        // Pintu kayu ganda + kanopi teras + lampu teras hangat
        box(0.085, 0.12, 0.025, 0x78350f, 0.01, 0.10, 0.138),
        box(0.14,  0.02, 0.07,  0x334155, 0.01, 0.18, 0.155),
        sph(0.018, 0xfef08a, 0.075, 0.14, 0.148, { basic: true })
      );

      // Jendela besar kaca menyala lantai 1
      const win1 = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.085, 0.282), warmGlassMat);
      win1.position.set(0.10, 0.13, 0);
      v.add(win1);

      // Mulai 2 rumah ke atas -> otomatis jadi Villa 2 Lantai Modern + Balkon Kaca!
      const isDoubleStory = houses >= 2;
      if (isDoubleStory) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.048, 0.018), glassMat);
        rail.position.set(0.06, 0.258, 0.145);
        const win2 = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.085, 0.252), warmGlassMat);
        win2.position.set(0.05, 0.30, -0.015);
        v.add(
          box(0.31, 0.15, 0.24, 0xffffff, -0.01, 0.295, -0.015),
          box(0.34, 0.025, 0.29, 0xe2e8f0, 0, 0.225, 0.01),
          rail,
          box(0.08, 0.14, 0.252, 0xb45309, -0.11, 0.295, -0.015),
          win2
        );
      }

      // Atap Limasan Tropis Modern (Lis Putih + Genteng Slate/Zamrud + Mahkota Emas!)
      const roofY = isDoubleStory ? 0.37 : 0.22;
      const eaves = box(0.38, 0.026, 0.33, 0xf8fafc, 0, roofY + 0.013, -0.005);
      const roofHex = houses >= 3 ? 0x1e293b : 0x15803d;
      const mainRoof = cone(0.27, 0.16, 4, roofHex, 0, roofY + 0.105, -0.005);
      mainRoof.rotation.y = Math.PI / 4;
      mainRoof.scale.set(1.06, 1.0, 0.92);

      const ownerTrim = box(0.34, 0.018, 0.29, ownerHex, 0, roofY - 0.005, -0.005);
      const crown = new THREE.Mesh(new THREE.OctahedronGeometry(0.028, 0), goldMat);
      crown.position.set(0, roofY + 0.195, -0.005);

      v.add(
        eaves, ownerTrim, mainRoof, crown,
        sph(0.045, 0x15803d, -0.14, 0.06, 0.15, { flat: true }),
        sph(0.042, 0x16a34a,  0.14, 0.06, 0.15, { flat: true })
      );

      root.add(v);
    }

    return root;
  }

  // -----------------------------------------------------------------------
  // 3. GRAND HOTEL BINTANG 5 3D MEWAH (TOWER KACA-EMAS + KOLAM ATAP + HELIPAD!)
  // -----------------------------------------------------------------------
  function buildGrandHotel(ownerInfo, api) {
    const { box, cyl, cone, sph, boardEnvMap } = api;
    const zLot = -0.40;
    const hGrp = new THREE.Group();
    hGrp.position.set(0, 0, zLot);

    const goldMat = makePbrMat(0xfacc15, 0.80, 0.20, boardEnvMap, 0x92400e);
    const marbleMat = makePbrMat(0xf8fafc, 0.12, 0.25, boardEnvMap);
    const glassMat = makePbrMat(0x38bdf8, 0.72, 0.10, boardEnvMap, 0x0369a1);
    const darkTrimMat = makePbrMat(0x1e293b, 0.45, 0.35, boardEnvMap);
    const facadeMat = new THREE.MeshLambertMaterial({ map: getHotelFacadeTexture() });
    const ownerColor = (ownerInfo && ownerInfo.color) || '#dc2626';
    const ownerHex = (ownerInfo && ownerInfo.colorHex) || 0xdc2626;

    // 1. Plaza Marmer Bertingkat + Karpet Merah VIP
    const baseMarble = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.05, 0.50), marbleMat);
    baseMarble.position.set(0, 0.025, 0);
    hGrp.add(
      baseMarble,
      box(1.36, 0.04, 0.44, 0xe2e8f0, 0, 0.06, 0),
      box(0.24, 0.014, 0.28, 0xdc2626, 0, 0.086, 0.14, { basic: true }),
      box(0.27, 0.010, 0.28, 0xfacc15, 0, 0.084, 0.14, { basic: true })
    );

    // 2 Pohon Palem Mini di Sisi Plaza Hotel
    [-0.62, 0.62].forEach(px => {
      hGrp.add(
        cyl(0.075, 0.06, 0.10, 8, 0xd6d3d1, px, 0.10, 0.14),
        cyl(0.024, 0.032, 0.24, 6, 0x78350f, px, 0.24, 0.14),
        cone(0.14, 0.13, 6, 0x15803d, px, 0.38, 0.14, { flat: true }),
        cone(0.10, 0.11, 6, 0x16a34a, px, 0.45, 0.14, { flat: true })
      );
    });

    // 2. Sayap Kiri & Kanan (3 Lantai Berjendela + Lis Emas + Pagar Kaca Atap)
    [-0.44, 0.44].forEach(wx => {
      const wing = new THREE.Mesh(
        new THREE.BoxGeometry(0.38, 0.56, 0.30),
        [facadeMat, facadeMat, marbleMat, marbleMat, facadeMat, facadeMat]
      );
      wing.position.set(wx, 0.36, -0.02);
      const wingTrim = new THREE.Mesh(new THREE.BoxGeometry(0.41, 0.035, 0.33), goldMat);
      wingTrim.position.set(wx, 0.65, -0.02);
      const wingGlass = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.045, 0.28), glassMat);
      wingGlass.position.set(wx, 0.69, -0.02);
      hGrp.add(wing, wingTrim, wingGlass);
    });

    // 3. Menara Utama 5 Lantai + 4 Pilar Sudut Emas + Atrium Kaca Biru
    const mainTower = new THREE.Mesh(
      new THREE.BoxGeometry(0.58, 0.92, 0.36),
      [facadeMat, facadeMat, marbleMat, marbleMat, facadeMat, facadeMat]
    );
    mainTower.position.set(0, 0.54, -0.02);
    hGrp.add(mainTower);

    [[-0.29, 0.16], [0.29, 0.16], [-0.29, -0.20], [0.29, -0.20]].forEach(([cx, cz]) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.94, 0.045), goldMat);
      col.position.set(cx, 0.54, cz);
      hGrp.add(col);
    });

    const atrium = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.66, 0.03), glassMat);
    atrium.position.set(0, 0.64, 0.168);
    const bar1 = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.03, 0.04), goldMat);
    bar1.position.set(0, 0.52, 0.172);
    const bar2 = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.03, 0.04), goldMat);
    bar2.position.set(0, 0.74, 0.172);
    hGrp.add(atrium, bar1, bar2);

    // 4. Kanopi Lobi Drop-Off VIP (Porte-Cochère) + 2 Pilar Emas + Pintu Kaca Hangat
    const canopyGold = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.045, 0.20), goldMat);
    canopyGold.position.set(0, 0.30, 0.22);
    const canopyTop = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.022, 0.16), darkTrimMat);
    canopyTop.position.set(0, 0.33, 0.22);
    const pL = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.22, 8), goldMat);
    pL.position.set(-0.18, 0.19, 0.29);
    const pR = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.22, 8), goldMat);
    pR.position.set(0.18, 0.19, 0.29);
    hGrp.add(canopyGold, canopyTop, pL, pR, box(0.22, 0.19, 0.04, 0xfef08a, 0, 0.18, 0.17, { basic: true }));

    // 5. Mahkota Atap + Sky Infinity Pool (Kiri) + Helipad H (Kanan)
    const roofGold = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.05, 0.42), goldMat);
    roofGold.position.set(0, 1.02, -0.02);
    const roofDark = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.04, 0.34), darkTrimMat);
    roofDark.position.set(0, 1.06, -0.02);
    const helipad = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.26), new THREE.MeshBasicMaterial({ map: getHelipadTexture() }));
    helipad.rotation.x = -Math.PI / 2;
    helipad.position.set(0.44, 0.715, -0.02);

    hGrp.add(
      roofGold, roofDark,
      box(0.26, 0.028, 0.18, 0x38bdf8, -0.44, 0.70, -0.02, { basic: true }),
      helipad
    );

    // Kubah Emas Penthouse + Puncak Menara + Beacon Warna Pemilik
    const crownDome = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), goldMat);
    crownDome.position.set(0, 1.07, -0.02);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.20, 8), goldMat);
    spire.position.set(0, 1.32, -0.02);
    const topBeacon = sph(0.032, ownerHex, 0, 1.43, -0.02, { basic: true });
    hGrp.add(crownDome, spire, topBeacon);

    // 6. Papan Neon Bintang 5 "★ GRAND HOTEL ★"
    const signMat = new THREE.MeshBasicMaterial({ map: getHotelMarqueeTexture(ownerColor) });
    const hSign = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.21, 0.05),
      [goldMat, goldMat, goldMat, goldMat, signMat, signMat]
    );
    hSign.position.set(0, 1.18, 0.17);
    hGrp.add(hSign);

    return hGrp;
  }

  // -----------------------------------------------------------------------
  // 4. PERINDAH REALISME DIORAMA TENGAH & LANGIT (SUN/MOON, GLOW, PENGUNJUNG)
  // -----------------------------------------------------------------------
  function resetDynamicItems() {
    dynamicItems = [];
  }

  function enhanceCenterDiorama(cGrp, arena, api) {
    const { box, cyl, sph } = api;
    const isNight = arena.id === 'kota' || arena.id === 'pantai';

    // (a) Tekstur Rumput Bergaris Presisi (bentuk rounded-rect persis lapangan Alun-Alun!)
    const lawnGeo = new THREE.ShapeGeometry(createRoundedRectShape(7.62, 8.12, 1.12), 10);
    lawnGeo.rotateX(-Math.PI / 2);
    const grassOverlay = new THREE.Mesh(
      lawnGeo,
      new THREE.MeshLambertMaterial({ map: getGrassTexture(isNight), transparent: true, opacity: 0.72 })
    );
    grassOverlay.position.y = 0.302;
    cGrp.add(grassOverlay);

    // Tekstur paving blok di teras timur
    const paveOverlay = new THREE.Mesh(
      new THREE.PlaneGeometry(1.16, 5.36),
      new THREE.MeshLambertMaterial({ map: getPavingTexture(isNight), transparent: true, opacity: 0.88 })
    );
    paveOverlay.rotation.x = -Math.PI / 2;
    paveOverlay.position.set(3.65, 0.318, 0.15);
    cGrp.add(paveOverlay);

    // (b) Pendaran Cahaya Hangat di Bawah 4 Lampu Taman Alun-Alun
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

    // (c) Rumpun Taman Bunga Warna-Warni di 4 Titik Lapangan Hijau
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

    // (d) 6 Mini Pengunjung Santai Berjalan di Jalur Jogging Alun-Alun!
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
  }

  return {
    buildLuxuryHouses,
    buildGrandHotel,
    enhanceCenterDiorama,
    enhanceSkyEnvironment,
    resetDynamicItems,
    update
  };
})();
