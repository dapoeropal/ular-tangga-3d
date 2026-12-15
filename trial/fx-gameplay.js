// =========================================================================
// FX-GAMEPLAY.JS — 3 ARENA BARU (NUSANTARA + IKN, KOPDES & SPPG),
// SUASANA SIANG/SENJA/MALAM, SKILL PASIF, DADU ANGIN TOPAN 3D + SUARA ANGIN,
// NAGA KERAJAAN 3D & ANIMASI JALAN NATURAL
// =========================================================================

// -------------------------------------------------------------------------
// 1. 3 ARENA 3D BARU + SUASANA (SIANG/SENJA/MALAM) + GIMMICK + SKILL PASIF
// -------------------------------------------------------------------------
(function applyArenasMoodAndPassives() {
  if (window.__UT3D_FX_ARENAS_LOADED) return;
  window.__UT3D_FX_ARENAS_LOADED = true;

  // A. Registrasi 3 Arena 3D Baru (Hot Wheels, Bajak Laut, Nusantara)
  if (typeof THEMES !== 'undefined' && Array.isArray(THEME_ORDER)) {
    const baseTpl = THEMES.balap || THEMES.kota || Object.values(THEMES)[0] || {};
    const NEW_ARENAS = [
      {
        id: 'hotwheels_track',
        name: 'Trek Hot Wheels',
        icon: '🔥',
        desc: 'Sirkuit trek oranye melayang dengan Looping 360° & gerbang turbo!',
        cardBg: 'from-orange-500 via-amber-500 to-blue-600',
        tags: ['🔥 Looping 360°', '🏎️ Stunt Track'],
        sky: 0x38bdf8, fog: 0x7dd3fc, ground: 0x1e3a8a, groundColor: 0x1e3a8a,
        boardBg: 0x0f172a, tileColors: [0xf97316, 0x2563eb, 0xfacc15, 0x0ea5e9]
      },
      {
        id: 'bajak_laut',
        name: 'Pulau Bajak Laut',
        icon: '🏴‍☠️',
        desc: 'Tembakan Meriam kapal, harta karun emas & tentakel Kraken laut!',
        cardBg: 'from-cyan-600 via-teal-600 to-amber-600',
        tags: ['💣 Meriam Kapal', '🐙 Kraken'],
        sky: 0x0ea5e9, fog: 0xbae6fd, ground: 0x0284c7, groundColor: 0x0284c7,
        boardBg: 0x92400e, tileColors: [0xfde68a, 0x38bdf8, 0xfbbf24, 0x0d9488]
      },
      {
        id: 'nusantara',
        name: 'Arena Nusantara',
        icon: '🏛️',
        desc: 'Istana Garuda IKN, Kopdes Merah Putih, Gedung SPPG, Candi & Lampion!',
        cardBg: 'from-red-600 via-amber-500 to-emerald-600',
        tags: ['🦅 Istana IKN', '🏪 Kopdes', '🍽️ Gedung SPPG'],
        sky: 0x60a5fa, fog: 0xfef3c7, ground: 0x15803d, groundColor: 0x15803d,
        boardBg: 0x78350f, tileColors: [0xef4444, 0xffffff, 0xf59e0b, 0x16a34a]
      }
    ];

    NEW_ARENAS.forEach(ar => {
      if (!THEMES[ar.id]) THEMES[ar.id] = Object.assign({}, baseTpl, ar);
      if (!THEME_ORDER.includes(ar.id)) THEME_ORDER.push(ar.id);
    });
  }

  // B. Mode Suasana (Siang / Senja / Malam Neon) & Gimmick Arena
  const MOODS = {
    siang: { id: 'siang', icon: '☀️', label: 'Siang', btnClass: 'from-sky-400 to-blue-500 text-white' },
    senja: { id: 'senja', icon: '🌅', label: 'Senja', btnClass: 'from-orange-400 via-rose-500 to-purple-600 text-white' },
    malam: { id: 'malam', icon: '🌃', label: 'Malam Neon', btnClass: 'from-indigo-700 via-slate-800 to-cyan-700 text-white' }
  };
  const MOOD_ORDER = ['siang', 'senja', 'malam'];

  let currentMood = (() => {
    try {
      const s = localStorage.getItem('ut3d_arena_mood');
      return MOODS[s] ? s : 'siang';
    } catch (e) { return 'siang'; }
  })();

  let baseSkyColor = null;
  let baseFogState = null;
  let envExtrasGroup = null;
  let nightStars = null;
  let playerGlowLight = null;
  let gimmickTilesGroup = null;
  let giantBubbles = [];
  let meteors = [];
  let gimmickSpinners = [];
  let floatingLanterns = [];
  let krakenTentacles = [];
  let wavingFlags = [];

  function ensureEnvGroups() {
    if (typeof scene === 'undefined' || !scene) return false;
    if (!envExtrasGroup) {
      envExtrasGroup = new THREE.Group();
      envExtrasGroup.name = 'ut3d_mega_env';
      scene.add(envExtrasGroup);
    }
    if (!gimmickTilesGroup) {
      gimmickTilesGroup = new THREE.Group();
      gimmickTilesGroup.name = 'ut3d_mega_gimmicks';
      scene.add(gimmickTilesGroup);
    }
    if (!playerGlowLight) {
      playerGlowLight = new THREE.PointLight(0x38bdf8, 0, 11, 1.5);
      playerGlowLight.position.set(0, 3.2, 0);
      scene.add(playerGlowLight);
    }
    if (!nightStars) {
      const count = 180;
      const pos = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        const theta = Math.random() * Math.PI * 2;
        const rad = 26 + Math.random() * 18;
        pos[i * 3] = Math.cos(theta) * rad;
        pos[i * 3 + 1] = 10 + Math.random() * 20;
        pos[i * 3 + 2] = Math.sin(theta) * rad;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      nightStars = new THREE.Points(geo, new THREE.PointsMaterial({
        color: 0xe0f2fe, size: 0.42, transparent: true, opacity: 0.9, depthWrite: false
      }));
      nightStars.visible = false;
      envExtrasGroup.add(nightStars);
    }
    return true;
  }

  function snapshotBaseLighting() {
    if (typeof scene === 'undefined' || !scene) return;
    baseSkyColor = (scene.background && scene.background.isColor) ? scene.background.clone() : new THREE.Color(0x87ceeb);
    baseFogState = scene.fog ? {
      isExp: !!scene.fog.isFogExp2, color: scene.fog.color.clone(),
      near: scene.fog.near, far: scene.fog.far, density: scene.fog.density
    } : null;

    scene.traverse(obj => {
      if (!obj.isLight || obj === playerGlowLight) return;
      obj.userData._baseColor = obj.color.clone();
      obj.userData._baseIntensity = obj.intensity;
      if (obj.groundColor) obj.userData._baseGround = obj.groundColor.clone();
    });
  }

  function applyMoodLighting() {
    if (!ensureEnvGroups()) return;
    if (!baseSkyColor) snapshotBaseLighting();

    if (currentMood === 'siang') {
      if (baseSkyColor) scene.background = baseSkyColor.clone();
      if (scene.fog && baseFogState) {
        scene.fog.color.copy(baseFogState.color);
        if (baseFogState.isExp) scene.fog.density = baseFogState.density;
        else { scene.fog.near = baseFogState.near; scene.fog.far = baseFogState.far; }
      }
      scene.traverse(obj => {
        if (!obj.isLight || obj === playerGlowLight || !obj.userData._baseColor) return;
        obj.color.copy(obj.userData._baseColor);
        obj.intensity = obj.userData._baseIntensity;
        if (obj.groundColor && obj.userData._baseGround) obj.groundColor.copy(obj.userData._baseGround);
      });
      if (nightStars) nightStars.visible = false;
      if (playerGlowLight) playerGlowLight.intensity = 0;
      if (typeof renderer !== 'undefined' && renderer) renderer.toneMappingExposure = 1.00;
    } else if (currentMood === 'senja') {
      scene.background = new THREE.Color(0xea6a47);
      if (scene.fog) scene.fog.color.setHex(0xfb923c);
      scene.traverse(obj => {
        if (!obj.isLight || obj === playerGlowLight || !obj.userData._baseColor) return;
        if (obj.isDirectionalLight) { obj.color.setHex(0xffb067); obj.intensity = obj.userData._baseIntensity * 1.12; }
        else if (obj.isHemisphereLight) {
          obj.color.setHex(0xfecdd3);
          if (obj.groundColor) obj.groundColor.setHex(0x6b21a8);
          obj.intensity = obj.userData._baseIntensity * 0.92;
        } else { obj.color.setHex(0xfde68a); obj.intensity = obj.userData._baseIntensity * 0.85; }
      });
      if (nightStars) nightStars.visible = false;
      if (playerGlowLight) { playerGlowLight.color.setHex(0xfbbf24); playerGlowLight.intensity = 0.7; }
      if (typeof renderer !== 'undefined' && renderer) renderer.toneMappingExposure = 1.04;
    } else {
      scene.background = new THREE.Color(0x0b1224);
      if (scene.fog) scene.fog.color.setHex(0x0f172a);
      scene.traverse(obj => {
        if (!obj.isLight || obj === playerGlowLight || !obj.userData._baseColor) return;
        if (obj.isDirectionalLight) { obj.color.setHex(0x93c5fd); obj.intensity = obj.userData._baseIntensity * 0.64; }
        else if (obj.isHemisphereLight) {
          obj.color.setHex(0x6366f1);
          if (obj.groundColor) obj.groundColor.setHex(0x0f172a);
          obj.intensity = obj.userData._baseIntensity * 0.66;
        } else { obj.color.setHex(0x818cf8); obj.intensity = obj.userData._baseIntensity * 0.58; }
      });
      if (nightStars) nightStars.visible = true;
      if (playerGlowLight) { playerGlowLight.color.setHex(0x38bdf8); playerGlowLight.intensity = 2.1; }
      if (typeof renderer !== 'undefined' && renderer) renderer.toneMappingExposure = 1.12;
    }
    syncMoodButtonsUI();
  }

  function clearArenaGimmicks() {
    if (gimmickTilesGroup) {
      while (gimmickTilesGroup.children.length) gimmickTilesGroup.remove(gimmickTilesGroup.children[0]);
    }
    giantBubbles = []; meteors = []; gimmickSpinners = [];
    floatingLanterns = []; krakenTentacles = []; wavingFlags = [];
  }

  function detectArenaKind(themeId) {
    if (themeId === 'bajak_laut') return 'ocean';
    if (themeId === 'hotwheels_track') return 'hotwheels';
    if (themeId === 'nusantara') return 'nusantara';
    const th = (typeof THEMES !== 'undefined' && THEMES[themeId]) ? THEMES[themeId] : null;
    const text = `${themeId || ''} ${th ? th.name : ''} ${th ? th.desc : ''}`.toLowerCase();
    if (/salju|es|kutub|snow|ice|winter/.test(text)) return 'snow';
    if (/laut|bikini|spongebob|samudra|ocean|underwater|pantai/.test(text)) return 'ocean';
    if (/naga|purba|api|dino|lava|angkasa|luar|space|galaxy/.test(text)) return 'meteor';
    return 'default';
  }

  function buildCustom3DArenaProps(themeId) {
    if (themeId === 'hotwheels_track') {
      const orangeMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.25, metalness: 0.2 });
      const blueMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.3, metalness: 0.3 });
      const neonMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xf97316, emissiveIntensity: 0.65 });
      const pillarMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.5 });

      [[-13.5, 0, -4, 0.35], [13.5, 0, -5, -0.35]].forEach(([lx, ly, lz, rotY]) => {
        const loopG = new THREE.Group();
        loopG.position.set(lx, ly, lz);
        loopG.rotation.y = rotY;
        const torus = new THREE.Mesh(new THREE.TorusGeometry(3.8, 0.42, 12, 36), orangeMat);
        torus.position.y = 4.2;
        const innerStrip = new THREE.Mesh(new THREE.TorusGeometry(3.45, 0.12, 8, 36), neonMat);
        innerStrip.position.y = 4.2;
        const base = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.4, 5.2), blueMat);
        base.position.y = 0.2;
        const ramp = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.25, 4.2), orangeMat);
        ramp.position.set(0, 1.0, 3.6);
        ramp.rotation.x = 0.32;
        loopG.add(torus, innerStrip, base, ramp);
        gimmickTilesGroup.add(loopG);
      });

      const arch = new THREE.Group();
      arch.position.set(0, 0, -12.5);
      [-5.2, 5.2].forEach(px => {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 7.2, 10), pillarMat);
        p.position.set(px, 3.6, 0);
        arch.add(p);
      });
      const banner = new THREE.Mesh(new THREE.BoxGeometry(11.6, 1.3, 0.6), orangeMat);
      banner.position.set(0, 7.2, 0);
      const glowBar = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.32, 0.72), neonMat);
      glowBar.position.set(0, 7.2, 0);
      arch.add(banner, glowBar);
      gimmickTilesGroup.add(arch);
    } else if (themeId === 'bajak_laut') {
      const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.75 });
      const darkWood = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.8 });
      const sailMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7, side: THREE.DoubleSide });
      const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xd97706, emissiveIntensity: 0.35, metalness: 0.7, roughness: 0.2 });
      const leafMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.6 });
      const krakenMat = new THREE.MeshStandardMaterial({ color: 0x9333ea, emissive: 0x581c87, emissiveIntensity: 0.25, roughness: 0.35 });

      const ship = new THREE.Group();
      ship.position.set(-13.8, 0.6, -7.5);
      ship.rotation.y = 0.6;
      const hull = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.8, 7.4), woodMat);
      hull.position.y = 0.9;
      const prow = new THREE.Mesh(new THREE.ConeGeometry(1.7, 2.8, 4), darkWood);
      prow.rotation.x = Math.PI / 2; prow.rotation.y = Math.PI / 4;
      prow.position.set(0, 1.1, 4.9);
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.20, 7.5, 8), darkWood);
      mast.position.set(0, 4.8, 0.4);
      const sail = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 3.6), sailMat);
      sail.position.set(0, 5.2, 0.65);
      const skull = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 10), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      skull.position.set(0, 5.3, 0.72);
      ship.add(hull, prow, mast, sail, skull);
      gimmickTilesGroup.add(ship);

      const chest = new THREE.Group();
      chest.position.set(12.6, 0.3, -8.0);
      const cBase = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.2, 1.4), woodMat);
      cBase.position.y = 0.6;
      const cGold = new THREE.Mesh(new THREE.SphereGeometry(0.75, 10, 8), goldMat);
      cGold.scale.set(1.3, 0.6, 0.8);
      cGold.position.y = 1.25;
      chest.add(cBase, cGold);
      gimmickTilesGroup.add(chest);

      [[13.5, -3.5], [-13.0, 5.5]].forEach(([px, pz]) => {
        const palm = new THREE.Group();
        palm.position.set(px, 0, pz);
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.36, 5.2, 8), woodMat);
        trunk.position.y = 2.6; trunk.rotation.z = 0.14;
        palm.add(trunk);
        for (let f = 0; f < 5; f++) {
          const ang = (f / 5) * Math.PI * 2;
          const frond = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.12, 2.5), leafMat);
          frond.position.set(Math.sin(ang) * 1.1 - 0.3, 5.1, Math.cos(ang) * 1.1);
          frond.rotation.y = ang; frond.rotation.x = 0.35;
          palm.add(frond);
        }
        gimmickTilesGroup.add(palm);
      });

      [[-12.5, -1.0], [12.8, 3.2], [-4.5, -13.0], [5.5, -13.2]].forEach(([kx, kz], idx) => {
        const tent = new THREE.Mesh(new THREE.ConeGeometry(0.58, 4.4, 10), krakenMat);
        tent.position.set(kx, 1.9, kz);
        tent.userData = { baseX: kx, baseZ: kz, phase: idx * 1.6 };
        gimmickTilesGroup.add(tent);
        krakenTentacles.push(tent);
      });
    } else if (themeId === 'nusantara') {
      const stoneMat = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.85 });
      const darkStone = new THREE.MeshStandardMaterial({ color: 0x44403c, roughness: 0.88 });
      const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.42 });
      const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
      const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.72, roughness: 0.22 });
      const bronzeMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, metalness: 0.55, roughness: 0.32 });
      const copperMat = new THREE.MeshStandardMaterial({ color: 0xb45309, metalness: 0.65, roughness: 0.28 });
      const blueMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35 });
      const greenMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.42 });
      const glassMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.55, roughness: 0.15 });
      const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65 });
      const lanternMat = new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf97316, emissiveIntensity: 0.85, roughness: 0.2 });

      function makeNusantaraSign(title, sub, bgTop, bgBot, borderCol, titleCol = '#ffffff', subCol = '#fef08a') {
        const c = document.createElement('canvas'); c.width = 512; c.height = 160;
        const ctx = c.getContext('2d');
        const grd = ctx.createLinearGradient(0, 0, 0, 160);
        grd.addColorStop(0, bgTop); grd.addColorStop(1, bgBot);
        ctx.fillStyle = grd; ctx.fillRect(0, 0, 512, 160);
        ctx.strokeStyle = borderCol; ctx.lineWidth = 10; ctx.strokeRect(6, 6, 500, 148);
        ctx.fillStyle = titleCol;
        ctx.font = '900 54px Fredoka, sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(title, 256, sub ? 62 : 84);
        if (sub) {
          ctx.fillStyle = subCol;
          ctx.font = '800 32px Nunito, sans-serif';
          ctx.fillText(sub, 256, 118);
        }
        const tex = new THREE.CanvasTexture(c);
        tex.anisotropy = 4;
        return new THREE.MeshBasicMaterial({ map: tex });
      }

      // 1. ISTANA GARUDA IKN (BELAKANG TENGAH)
      const ikn = new THREE.Group();
      ikn.position.set(0, 0, -14.8);

      const iknHill = new THREE.Mesh(new THREE.BoxGeometry(11.4, 1.0, 4.4), greenMat);
      iknHill.position.y = 0.5;
      const iknTerrace = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.5, 3.4), whiteMat);
      iknTerrace.position.y = 1.25;
      const iknPalace = new THREE.Mesh(new THREE.BoxGeometry(6.2, 2.2, 2.2), whiteMat);
      iknPalace.position.set(0, 2.55, -0.1);
      const iknGlass = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.2, 0.14), glassMat);
      iknGlass.position.set(0, 2.55, 1.02);
      ikn.add(iknHill, iknTerrace, iknPalace, iknGlass);

      [-1, 1].forEach(side => {
        for (let b = 0; b < 7; b++) {
          const frac = b / 6;
          const bladeH = 2.6 + frac * 3.1;
          const blade = new THREE.Mesh(
            new THREE.BoxGeometry(0.46, bladeH, 0.34),
            b % 2 === 0 ? bronzeMat : copperMat
          );
          blade.position.set(
            side * (1.25 + b * 0.68),
            3.35 + frac * 1.45,
            -0.35 + frac * 0.65
          );
          blade.rotation.z = side * -(0.22 + frac * 0.52);
          blade.rotation.y = side * -(0.18 + frac * 0.18);
          ikn.add(blade);
        }
      });

      const garudaChest = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.35, 2.6, 8), copperMat);
      garudaChest.position.set(0, 4.4, -0.2);
      const garudaHead = new THREE.Mesh(new THREE.SphereGeometry(0.72, 12, 10), goldMat);
      garudaHead.position.set(0, 6.1, 0.05);
      const garudaCrest = new THREE.Mesh(new THREE.ConeGeometry(0.48, 1.05, 6), goldMat);
      garudaCrest.position.set(0, 6.85, -0.18); garudaCrest.rotation.x = -0.45;
      const garudaBeak = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.68, 6), goldMat);
      garudaBeak.rotation.x = Math.PI / 2 + 0.2; garudaBeak.position.set(0, 6.05, 0.82);
      ikn.add(garudaChest, garudaHead, garudaCrest, garudaBeak);

      const iknSign = new THREE.Mesh(
        new THREE.BoxGeometry(4.4, 1.15, 0.16),
        [darkMat, darkMat, goldMat, darkMat, makeNusantaraSign('ISTANA GARUDA', 'IKN NUSANTARA', '#0f172a', '#115e59', '#facc15'), darkMat]
      );
      iknSign.position.set(0, 1.65, 1.95);
      ikn.add(iknSign);
      gimmickTilesGroup.add(ikn);

      // 2. GEDUNG KOPDES (KOPERASI DESA MERAH PUTIH) — SISI KIRI ARENA
      const kopdes = new THREE.Group();
      kopdes.position.set(-14.2, 0, 2.2);
      kopdes.rotation.y = Math.PI / 2 - 0.16;

      const kBase = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.4, 3.8), stoneMat);
      kBase.position.y = 0.2;
      const kWall = new THREE.Mesh(new THREE.BoxGeometry(4.3, 2.4, 3.1), whiteMat);
      kWall.position.y = 1.6;
      const kPlinth = new THREE.Mesh(new THREE.BoxGeometry(4.36, 0.55, 3.16), redMat);
      kPlinth.position.y = 0.68;
      const kFascia = new THREE.Mesh(new THREE.BoxGeometry(4.65, 0.36, 3.45), redMat);
      kFascia.position.y = 2.86;
      const kRoof = new THREE.Mesh(new THREE.ConeGeometry(3.4, 1.45, 4), redMat);
      kRoof.rotation.y = Math.PI / 4; kRoof.scale.set(1.12, 1.0, 0.85);
      kRoof.position.y = 3.72;
      const kDoor = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.55, 0.12), glassMat);
      kDoor.position.set(0, 1.25, 1.55);
      [-1.35, 1.35].forEach(wx => {
        const win = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.0, 0.12), glassMat);
        win.position.set(wx, 1.55, 1.55); kopdes.add(win);
      });
      const kCanopy = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.14, 0.95), whiteMat);
      kCanopy.position.set(0, 2.28, 1.92); kCanopy.rotation.x = 0.14;

      const kSign = new THREE.Mesh(
        new THREE.BoxGeometry(3.9, 1.15, 0.18),
        [redMat, redMat, whiteMat, redMat, makeNusantaraSign('KOPDES', 'MERAH PUTIH', '#dc2626', '#991b1b', '#ffffff', '#ffffff', '#fef08a'), redMat]
      );
      kSign.position.set(0, 3.45, 1.72);

      const crateMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.75 });
      [[-1.65, 0.65, 1.85], [-1.25, 0.65, 1.92], [1.65, 0.65, 1.85]].forEach(([cx, cy, cz]) => {
        const cr = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.42), crateMat);
        cr.position.set(cx, cy, cz); kopdes.add(cr);
      });

      kopdes.add(kBase, kWall, kPlinth, kFascia, kRoof, kDoor, kCanopy, kSign);
      gimmickTilesGroup.add(kopdes);

      // 3. GEDUNG SPPG (SATUAN PELAYANAN PEMENUHAN GIZI) — SISI KANAN ARENA
      const sppg = new THREE.Group();
      sppg.position.set(14.2, 0, 2.2);
      sppg.rotation.y = -Math.PI / 2 + 0.16;

      const sBase = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.4, 3.8), stoneMat);
      sBase.position.y = 0.2;
      const sWall = new THREE.Mesh(new THREE.BoxGeometry(4.5, 2.6, 3.1), whiteMat);
      sWall.position.y = 1.7;
      const sTrimTop = new THREE.Mesh(new THREE.BoxGeometry(4.72, 0.34, 3.32), blueMat);
      sTrimTop.position.y = 3.05;
      const sTrimGreen = new THREE.Mesh(new THREE.BoxGeometry(4.60, 0.22, 3.22), greenMat);
      sTrimGreen.position.y = 0.65;
      const sLobby = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.65, 0.14), glassMat);
      sLobby.position.set(-0.2, 1.30, 1.56);
      const sCanopy = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.14, 1.05), blueMat);
      sCanopy.position.set(-0.2, 2.28, 2.00);
      [-1.55, 1.35].forEach(wx => {
        const w = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.05, 0.12), glassMat);
        w.position.set(wx, 1.62, 1.56); sppg.add(w);
      });

      [-1.2, 0.0, 1.2].forEach(vx => {
        const vent = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.55, 10), new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.7, roughness: 0.25 }));
        vent.position.set(vx, 3.45, -0.35); sppg.add(vent);
      });

      const sSign = new THREE.Mesh(
        new THREE.BoxGeometry(4.1, 1.20, 0.18),
        [blueMat, blueMat, greenMat, blueMat, makeNusantaraSign('GEDUNG SPPG', 'PEMENUHAN GIZI', '#0284c7', '#0369a1', '#4ade80', '#ffffff', '#dcfce7'), blueMat]
      );
      sSign.position.set(0, 3.82, 1.62);

      const van = new THREE.Group();
      van.position.set(1.65, 0.42, 2.45);
      van.rotation.y = -0.32;
      const vanBox = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.78, 0.78), whiteMat); vanBox.position.set(-0.18, 0.48, 0);
      const vanCab = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.60, 0.74), blueMat); vanCab.position.set(0.72, 0.39, 0);
      const vanStripe = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.14, 0.80), greenMat); vanStripe.position.set(-0.18, 0.42, 0);
      [[-0.52, 0.38], [0.58, 0.38], [-0.52, -0.38], [0.58, -0.38]].forEach(([wx, wz]) => {
        const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 10), darkMat);
        wh.rotation.x = Math.PI / 2; wh.position.set(wx, 0.16, wz); van.add(wh);
      });
      van.add(vanBox, vanCab, vanStripe);

      sppg.add(sBase, sWall, sTrimTop, sTrimGreen, sLobby, sCanopy, sSign, van);
      gimmickTilesGroup.add(sppg);

      // 4. 2 CANDI SUDUT + GAPURA MERAH-PUTIH + BENDERA + 14 LAMPION TERBANG
      [[-13.0, -10.4], [13.0, -10.4]].forEach(([cx, cz]) => {
        const candi = new THREE.Group();
        candi.position.set(cx, 0, cz);
        [
          { w: 3.4, h: 1.1, y: 0.55 },
          { w: 2.6, h: 1.3, y: 1.75 },
          { w: 1.8, h: 1.4, y: 3.10 },
          { w: 1.1, h: 1.2, y: 4.40 }
        ].forEach((lv, i) => {
          const box = new THREE.Mesh(new THREE.BoxGeometry(lv.w, lv.h, lv.w), i % 2 === 0 ? stoneMat : darkStone);
          box.position.y = lv.y; candi.add(box);
        });
        const stupa = new THREE.Mesh(new THREE.ConeGeometry(0.56, 1.6, 8), darkStone);
        stupa.position.y = 5.80; candi.add(stupa);
        gimmickTilesGroup.add(candi);
      });

      const gapura = new THREE.Group();
      gapura.position.set(0, 0, -12.1);
      [-3.1, 3.1].forEach(gx => {
        const p1 = new THREE.Mesh(new THREE.BoxGeometry(1.35, 3.6, 1.1), redMat); p1.position.set(gx, 1.8, 0);
        const p2 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.6, 0.9), whiteMat); p2.position.set(gx, 4.4, 0);
        const top = new THREE.Mesh(new THREE.ConeGeometry(0.68, 1.3, 4), redMat); top.rotation.y = Math.PI / 4; top.position.set(gx, 5.85, 0);
        gapura.add(p1, p2, top);
      });
      [-6.8, 6.8].forEach((fx, idx) => {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 6.6, 8), whiteMat);
        pole.position.set(fx, 3.3, -0.5);
        const fGroup = new THREE.Group(); fGroup.position.set(fx + 0.9, 5.9, -0.5);
        const fRed = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.52, 0.06), redMat); fRed.position.y = 0.26;
        const fWhite = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.52, 0.06), whiteMat); fWhite.position.y = -0.26;
        fGroup.add(fRed, fWhite); fGroup.userData = { phase: idx * 2.0 };
        wavingFlags.push(fGroup); gapura.add(pole, fGroup);
      });
      gimmickTilesGroup.add(gapura);

      const lanGeo = new THREE.CylinderGeometry(0.28, 0.20, 0.52, 10);
      for (let i = 0; i < 14; i++) {
        const lan = new THREE.Mesh(lanGeo, lanternMat);
        const ang = (i / 14) * Math.PI * 2;
        const rad = 11.5 + (i % 3) * 2.8;
        lan.position.set(Math.cos(ang) * rad, 2 + (i * 1.1) % 12, Math.sin(ang) * rad);
        lan.userData = { baseX: lan.position.x, baseZ: lan.position.z, speed: 0.75 + (i % 4) * 0.22, phase: i * 1.1 };
        gimmickTilesGroup.add(lan);
        floatingLanterns.push(lan);
      }
    }
  }

  function buildArenaGimmicks() {
    if (!ensureEnvGroups()) return;
    clearArenaGimmicks();
    buildCustom3DArenaProps(currentThemeId);

    const kind = detectArenaKind(currentThemeId);
    const rng = typeof seededRand === 'function'
      ? seededRand(`${boardSeed || '1'}_gim_${currentThemeId}`)
      : Math.random;

    if (kind === 'ocean') {
      const bGeo = new THREE.SphereGeometry(0.45, 14, 14);
      const bMat = new THREE.MeshStandardMaterial({
        color: 0xbae6fd, emissive: 0x38bdf8, emissiveIntensity: 0.25,
        roughness: 0.08, transparent: true, opacity: 0.42
      });
      for (let i = 0; i < 12; i++) {
        const b = new THREE.Mesh(bGeo, bMat);
        const ang = (i / 12) * Math.PI * 2 + rng() * 0.4;
        const dist = 10.5 + rng() * 6.5;
        b.scale.setScalar(0.55 + rng() * 1.0);
        b.position.set(Math.cos(ang) * dist, rng() * 11, Math.sin(ang) * dist);
        b.userData = { speed: 1.1 + rng() * 1.3, baseX: b.position.x, baseZ: b.position.z, phase: rng() * 6.28 };
        gimmickTilesGroup.add(b);
        giantBubbles.push(b);
      }
    }

    if (kind === 'meteor' || currentMood === 'malam') {
      const mHeadGeo = new THREE.SphereGeometry(0.24, 10, 10);
      const mTailGeo = new THREE.ConeGeometry(0.20, 2.2, 8);
      mTailGeo.rotateX(Math.PI / 2);
      for (let i = 0; i < 3; i++) {
        const g = new THREE.Group();
        const isNightStar = currentMood === 'malam' && kind !== 'meteor';
        const head = new THREE.Mesh(mHeadGeo, new THREE.MeshBasicMaterial({ color: isNightStar ? 0xe0f2fe : 0xfef08a }));
        const tail = new THREE.Mesh(mTailGeo, new THREE.MeshBasicMaterial({ color: isNightStar ? 0x38bdf8 : 0xf97316, transparent: true, opacity: 0.72 }));
        tail.position.z = -1.1;
        g.add(head, tail);
        g.visible = false;
        g.userData = { cooldown: 1.5 + i * 2.8, active: false, vel: new THREE.Vector3(), life: 0 };
        gimmickTilesGroup.add(g);
        meteors.push(g);
      }
    }

    if (currentBoardMode === 'petualangan' && (kind === 'snow' || kind === 'ocean' || kind === 'hotwheels') && typeof tilePositions !== 'undefined' && tilePositions.length === 100) {
      const blocked = new Set([1, 25, 50, 75, 91, 100]);
      if (Array.isArray(LADDERS)) LADDERS.forEach(l => { blocked.add(l.start); blocked.add(l.end); });
      if (Array.isArray(SNAKES)) SNAKES.forEach(s => { blocked.add(s.start); blocked.add(s.end); });
      if (actionTiles) Object.keys(actionTiles).forEach(k => blocked.add(Number(k)));

      const free = [];
      for (let t = 8; t <= 84; t++) if (!blocked.has(t)) free.push(t);

      for (let k = 0; k < 3 && free.length > 0; k++) {
        const tileNum = free.splice(Math.floor(rng() * free.length), 1)[0];
        actionTiles[tileNum] = { type: 'turbo', delta: 2, gimmick: kind };
        const pos = getTilePosition(tileNum);
        const marker = new THREE.Group();
        marker.position.set(pos.x, pos.y + 0.05, pos.z);

        const col = kind === 'hotwheels' ? 0xf97316 : (kind === 'snow' ? 0x7dd3fc : 0x38bdf8);
        const pad = new THREE.Mesh(
          new THREE.CylinderGeometry(0.60, 0.64, 0.05, 16),
          new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.35, roughness: 0.1, transparent: true, opacity: 0.72 })
        );
        const iconMesh = new THREE.Mesh(
          kind === 'ocean' ? new THREE.SphereGeometry(0.19, 12, 12) : new THREE.OctahedronGeometry(0.20, 0),
          new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: col, emissiveIntensity: 0.5, roughness: 0.1 })
        );
        iconMesh.position.y = 0.36;
        marker.add(pad, iconMesh);
        gimmickSpinners.push({ obj: iconMesh, baseY: 0.36, phase: k * 2.1 });
        gimmickTilesGroup.add(marker);
      }
    }
  }

  function setAtmosphereMood(moodId, silent = false) {
    if (!MOODS[moodId]) return;
    currentMood = moodId;
    try { localStorage.setItem('ut3d_arena_mood', moodId); } catch (e) {}
    applyMoodLighting();
    buildArenaGimmicks();
    if (!silent && typeof showToast === 'function') showToast(`Suasana Arena: ${MOODS[moodId].icon} ${MOODS[moodId].label}!`);
  }

  function syncMoodButtonsUI() {
    const m = MOODS[currentMood];
    const hudBtn = document.getElementById('btn-mood-quick');
    if (hudBtn && m) {
      hudBtn.textContent = m.icon;
      hudBtn.title = `Suasana: ${m.label}`;
    }
    MOOD_ORDER.forEach(mid => {
      const btn = document.getElementById(`btn-mood-${mid}`);
      if (!btn) return;
      const active = mid === currentMood;
      const md = MOODS[mid];
      btn.className = `btn-juicy flex-1 py-1.5 px-2 rounded-xl text-xs font-black border-2 transition ${
        active ? `bg-gradient-to-r ${md.btnClass} border-white ring-2 ring-amber-300 shadow-md scale-[1.03]` : 'bg-white/90 text-indigo-950 border-slate-200 hover:bg-white'
      }`;
    });
  }

  // C. Skill Pasif Karakter (ON/OFF di Tab Pemain)
  let passivesEnabled = (() => {
    try { return localStorage.getItem('ut3d_passives_on') !== '0'; } catch (e) { return true; }
  })();

  function getPassiveClass(char) {
    if (!char) return 'lucky';
    if (char.isCar || char.isHotWheels || char.isTransformer) return 'turbo';
    if (char.isDragon || char.isAvenger || char.isDino) return 'shield';
    if (char.isNaruto || char.isPokemon || char.isBoboiboy) return 'duel';
    return 'lucky';
  }

  function syncPassiveToggleUI() {
    const btn = document.getElementById('btn-toggle-passives');
    const desc = document.getElementById('passives-desc-text');
    if (!btn) return;
    btn.textContent = passivesEnabled ? '⚡ AKTIF' : '🚫 MATI';
    btn.className = `btn-juicy px-3 py-1 rounded-xl text-xs font-black border-2 border-white shadow ${
      passivesEnabled ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white' : 'bg-slate-400 text-white'
    }`;
    if (desc) {
      desc.textContent = passivesEnabled
        ? '🏎️🤖 Tangga +2 • 🐉🦖 Perisai Ular 1x • 🍥⚡ Fokus Duel • 🧽🐾 Anti-Zonk!'
        : 'Semua karakter murni adu hoki dadu tanpa efek pasif.';
    }
  }

  if (typeof startGame === 'function') {
    const _origStartGame = startGame;
    startGame = function (mabarData = null) {
      _origStartGame(mabarData);
      if (Array.isArray(players)) {
        players.forEach(pl => {
          pl._usedSnakeShield = false;
          pl._usedDuelSave = false;
        });
      }
      buildArenaGimmicks();
    };
  }

  if (typeof animateLadderClimb === 'function') {
    const _origLadder = animateLadderClimb;
    animateLadderClimb = async function (player, ladder) {
      if (currentThemeId === 'bajak_laut') {
        if (typeof sfx !== 'undefined') sfx.playHulkSmash();
        if (typeof spawnBurstParticles === 'function') spawnBurstParticles(player.mesh.position, 'dust', 26);
        if (typeof showActionBanner === 'function') {
          showActionBanner(`💣 MERIAM BAJAK LAUT! ${player.name} DITEMBAKKAN!`, `Meluncur dari Kotak ${ladder.start} → ${ladder.end}! 🏴‍☠️`, 'from-amber-500 via-orange-600 to-cyan-600');
        }
      } else if (currentThemeId === 'hotwheels_track') {
        if (typeof spawnShockwaveRing === 'function') spawnShockwaveRing(player.mesh.position, 0xf97316, 3.6, 0.55);
        if (typeof showActionBanner === 'function') {
          showActionBanner(`🔥 LOOPING 360° HOT WHEELS! ${player.name}!`, `Ngebut melesat dari Kotak ${ladder.start} → ${ladder.end}! 🏎️`, 'from-orange-500 via-amber-400 to-blue-600');
        }
      }

      await _origLadder(player, ladder);

      if (passivesEnabled && getPassiveClass(player.char) === 'turbo' && player.tile < 98) {
        const pIdx = players.findIndex(p => p.id === player.id);
        const targetExtra = Math.min(99, player.tile + 2);
        if (targetExtra > player.tile) {
          if (typeof sfx !== 'undefined') sfx.playSpeedRing(2);
          if (typeof showActionBanner === 'function') {
            showActionBanner(`⚡ PASIF TURBO EKSTRA! ${player.name} +${targetExtra - player.tile}!`, `Bonus mesin Turbo setelah naik tangga! 🔥`, 'from-sky-500 via-amber-400 to-orange-500');
          }
          for (let t = player.tile + 1; t <= targetExtra; t++) {
            player.tile = t;
            await animateHop(player, getPlayerSlotPosition(t, pIdx), 190, 0, 1);
          }
          rearrangeTileOccupants(player.tile);
        }
      }
    };
  }

  if (typeof animateSnakeSlide === 'function') {
    const _origSnake = animateSnakeSlide;
    animateSnakeSlide = async function (player, snake) {
      if (player.char && player.char.isNaruto && typeof spawnBurstParticles === 'function') {
        spawnBurstParticles(player.mesh.position, 'dust', 20);
      }

      if (passivesEnabled && getPassiveClass(player.char) === 'shield' && !player._usedSnakeShield) {
        player._usedSnakeShield = true;
        player.tile = snake.start;
        const pIdx = players.findIndex(p => p.id === player.id);
        if (typeof sfx !== 'undefined') sfx.playBonusSix();
        if (typeof spawnShockwaveRing === 'function') spawnShockwaveRing(getTilePosition(snake.start), 0x38bdf8, 3.8, 0.65);
        if (typeof spawnBurstParticles === 'function') spawnBurstParticles(getTilePosition(snake.start), 'ladder', 28);
        if (typeof showActionBanner === 'function') {
          showActionBanner(`🛡️ PERISAI LANGIT! ${player.name} TANGKIS ULAR!`, `Skill pasif 1x aktif — tetap aman di Kotak ${snake.start}! ✨`, 'from-cyan-500 via-blue-600 to-indigo-600');
        }
        await animateHop(player, getPlayerSlotPosition(snake.start, pIdx), 240, 0, 1);
        rearrangeTileOccupants(snake.start);
        await sleep(650);
        return;
      }

      if (currentThemeId === 'bajak_laut' && typeof showActionBanner === 'function') {
        showActionBanner(`🐙 TENTAKEL KRAKEN! ${player.name} Ditarik!`, `Terseret arus ombak ke Kotak ${snake.end}! 🌊`, 'from-purple-700 via-indigo-600 to-cyan-600');
      }
      await _origSnake(player, snake);
    };
  }

  if (typeof animateSurpriseBox === 'function') {
    const _origBox = animateSurpriseBox;
    animateSurpriseBox = async function (player, boxObj) {
      if (passivesEnabled && getPassiveClass(player.char) === 'lucky' && (boxObj.effect === 'backward' || boxObj.effect === 'skip')) {
        boxObj.effect = 'forward';
        boxObj.value = 2;
        if (typeof showToast === 'function') showToast(`🍀 Hoki Ceria ${player.name}! Kotak ZONK berubah jadi Maju +2!`);
      }
      return await _origBox(player, boxObj);
    };
  }

  if (typeof resolveSameTileBattles === 'function') {
    const _origResolveDuel = resolveSameTileBattles;
    resolveSameTileBattles = async function (activePlayer) {
      const beforeTiles = new Map(players.map(p => [p.id, p.tile]));
      await _origResolveDuel(activePlayer);
      if (!passivesEnabled) return;
      for (const pl of players) {
        const oldT = beforeTiles.get(pl.id);
        if (getPassiveClass(pl.char) === 'duel' && !pl._usedDuelSave && oldT && pl.tile < oldT) {
          pl._usedDuelSave = true;
          const saveTile = Math.min(99, pl.tile + 1);
          if (!players.some(o => o.id !== pl.id && o.tile === saveTile)) {
            pl.tile = saveTile;
            const pIdx = players.findIndex(p => p.id === pl.id);
            if (typeof spawnBurstParticles === 'function') spawnBurstParticles(pl.mesh.position, 'dust', 22);
            if (typeof showToast === 'function') showToast(`💨 Jutsu Substitusi ${pl.name}! Selamat dari mundur duel (1x)!`);
            await animateHop(pl, getPlayerSlotPosition(saveTile, pIdx), 200, 0, 1);
            rearrangeTileOccupants(saveTile);
          }
        }
      }
    };
  }

  if (typeof applyTheme === 'function') {
    const _origApplyThemeMega = applyTheme;
    applyTheme = function (themeId) {
      _origApplyThemeMega(themeId);
      snapshotBaseLighting();
      applyMoodLighting();
      buildArenaGimmicks();
    };
  }

  // D. Injeksi UI Suasana & Sakelar Skill Pasif
  function injectArenaAndPassiveUI() {
    document.getElementById('mood-selector-bar')?.remove();
    document.getElementById('btn-mood-quick')?.remove();

    const heroCard = document.getElementById('arena-hero-card');
    if (heroCard) {
      const bar = document.createElement('div');
      bar.id = 'mood-selector-bar';
      bar.className = 'mt-2.5 p-2 rounded-2xl bg-white/75 backdrop-blur-sm border-2 border-white shadow-sm';
      bar.innerHTML = `
        <div class="flex items-center justify-between mb-1.5 px-1">
          <span class="text-[11px] font-black text-indigo-950 uppercase tracking-wide">🌤️ Mode Suasana Arena</span>
          <span class="text-[10px] font-bold text-slate-500">Berlaku ke semua arena</span>
        </div>
        <div class="flex items-center gap-1.5">
          <button id="btn-mood-siang" type="button">☀️ Siang</button>
          <button id="btn-mood-senja" type="button">🌅 Senja</button>
          <button id="btn-mood-malam" type="button">🌃 Malam Neon</button>
        </div>
      `;
      heroCard.insertAdjacentElement('afterend', bar);
      MOOD_ORDER.forEach(mid => {
        const b = document.getElementById(`btn-mood-${mid}`);
        if (b) b.onclick = () => { if (typeof sfx !== 'undefined') sfx.playClick(); setAtmosphereMood(mid); };
      });
    }

    const themeBtn = document.getElementById('btn-theme-quick');
    if (themeBtn && themeBtn.parentElement) {
      const quickBtn = document.createElement('button');
      quickBtn.id = 'btn-mood-quick';
      quickBtn.type = 'button';
      quickBtn.className = 'btn-juicy bg-gradient-to-b from-indigo-500 to-purple-600 text-white w-10 h-10 sm:w-11 sm:h-11 rounded-2xl border-2 border-white flex items-center justify-center text-lg sm:text-xl shadow-md';
      quickBtn.onclick = () => {
        if (typeof sfx !== 'undefined') sfx.playClick();
        const nextId = MOOD_ORDER[(MOOD_ORDER.indexOf(currentMood) + 1) % MOOD_ORDER.length];
        setAtmosphereMood(nextId);
      };
      themeBtn.parentElement.insertBefore(quickBtn, themeBtn.nextSibling);
    }

    const tabPemain = document.getElementById('tab-pemain');
    if (tabPemain && !document.getElementById('ut-passives-card')) {
      const card = document.createElement('div');
      card.id = 'ut-passives-card';
      card.className = 'mb-2.5 p-2.5 rounded-2xl bg-gradient-to-r from-indigo-50 to-sky-50 border-2 border-sky-200 flex items-center justify-between gap-2';
      card.innerHTML = `
        <div class="min-w-0">
          <div class="text-xs font-black text-indigo-950">⚡ Skill Pasif Karakter</div>
          <div id="passives-desc-text" class="text-[10px] font-bold text-slate-600 leading-tight mt-0.5"></div>
        </div>
        <button id="btn-toggle-passives" type="button" class="shrink-0"></button>
      `;
      tabPemain.prepend(card);
      document.getElementById('btn-toggle-passives').onclick = () => {
        if (typeof sfx !== 'undefined') sfx.playClick();
        passivesEnabled = !passivesEnabled;
        try { localStorage.setItem('ut3d_passives_on', passivesEnabled ? '1' : '0'); } catch (e) {}
        syncPassiveToggleUI();
        showToast(passivesEnabled ? '⚡ Skill Pasif Karakter: AKTIF!' : '🚫 Skill Pasif Karakter: MATI');
      };
    }

    syncMoodButtonsUI();
    syncPassiveToggleUI();
    if (typeof renderSetupUI === 'function') renderSetupUI();
  }

  // E. Loop Animasi 60fps Suasana, Gimmick & Efek Idle Karakter
  let lastT = performance.now();
  let lastCharFxT = 0;

  function megaAnimationLoop(now) {
    requestAnimationFrame(megaAnimationLoop);
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    const elapsed = now * 0.001;

    if (nightStars && nightStars.visible) {
      nightStars.rotation.y += dt * 0.018;
      nightStars.material.opacity = 0.72 + Math.sin(elapsed * 2.2) * 0.22;
    }

    if (playerGlowLight && playerGlowLight.intensity > 0 && Array.isArray(players) && players[currentPlayerIdx]?.mesh) {
      const pPos = players[currentPlayerIdx].mesh.position;
      playerGlowLight.position.lerp(new THREE.Vector3(pPos.x, pPos.y + 2.6, pPos.z), 0.14);
    }

    for (let i = 0; i < gimmickSpinners.length; i++) {
      const gs = gimmickSpinners[i];
      gs.obj.rotation.y += dt * 2.1;
      gs.obj.position.y = gs.baseY + Math.sin(elapsed * 3.2 + gs.phase) * 0.11;
    }

    for (let i = 0; i < giantBubbles.length; i++) {
      const b = giantBubbles[i], ud = b.userData;
      b.position.y += ud.speed * dt;
      b.position.x = ud.baseX + Math.sin(elapsed * 1.4 + ud.phase) * 0.45;
      if (b.position.y > 12.5) b.position.y = -0.5;
    }

    for (let i = 0; i < floatingLanterns.length; i++) {
      const lan = floatingLanterns[i], ud = lan.userData;
      lan.position.y += ud.speed * dt;
      lan.position.x = ud.baseX + Math.sin(elapsed * 1.1 + ud.phase) * 0.55;
      lan.rotation.y += dt * 0.8;
      if (lan.position.y > 15.5) lan.position.y = 1.2;
    }

    for (let i = 0; i < krakenTentacles.length; i++) {
      const t = krakenTentacles[i], ud = t.userData;
      t.rotation.z = Math.sin(elapsed * 2.2 + ud.phase) * 0.26;
      t.rotation.x = Math.cos(elapsed * 1.8 + ud.phase) * 0.20;
    }

    for (let i = 0; i < wavingFlags.length; i++) {
      const f = wavingFlags[i];
      f.rotation.y = Math.sin(elapsed * 4.5 + f.userData.phase) * 0.22;
    }

    for (let i = 0; i < meteors.length; i++) {
      const m = meteors[i], ud = m.userData;
      if (!ud.active) {
        ud.cooldown -= dt;
        if (ud.cooldown <= 0) {
          ud.active = true; ud.life = 1.6;
          m.position.set((Math.random() - 0.5) * 34, 20 + Math.random() * 7, -18 - Math.random() * 14);
          ud.vel.set((Math.random() < 0.5 ? -1 : 1) * (9 + Math.random() * 5), -(11 + Math.random() * 4), 5 + Math.random() * 4);
          m.lookAt(m.position.clone().add(ud.vel));
          m.visible = true;
        }
      } else {
        m.position.addScaledVector(ud.vel, dt);
        ud.life -= dt;
        if (ud.life <= 0 || m.position.y < -2) { ud.active = false; m.visible = false; ud.cooldown = 3.2 + Math.random() * 5.0; }
      }
    }

    if (now - lastCharFxT > 460 && !isAnimating && !isGameOver && Array.isArray(players) && players[currentPlayerIdx]?.mesh && typeof spawnMoveTrail === 'function') {
      lastCharFxT = now;
      const curP = players[currentPlayerIdx];
      const pos = curP.mesh.position;
      if (curP.char.isHotWheels || (curP.char.isTransformer && !curP.evoLevel)) {
        const back = new THREE.Vector3(0, 0, -1).applyQuaternion(curP.mesh.quaternion).normalize();
        spawnMoveTrail(pos.clone().add(new THREE.Vector3(0, 0.22, 0)).addScaledVector(back, 0.48), back, 'fire');
      } else if (curP.char.isSpongebob) {
        spawnMoveTrail(pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.4, 1.15, 0)), new THREE.Vector3(0, 1, 0), 'nos');
      } else if (curP.char.isBoboiboy) {
        const kind = curP.char.elemType === 'fire' ? 'fire' : (curP.char.elemType === 'lightning' ? 'thunder' : 'star');
        spawnMoveTrail(pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.4, 0.75, 0)), new THREE.Vector3(0, 0.8, 0), kind);
      }
    }
  }

  window.addEventListener('load', () => {
    setTimeout(() => {
      injectArenaAndPassiveUI();
      snapshotBaseLighting();
      applyMoodLighting();
      buildArenaGimmicks();
      requestAnimationFrame(megaAnimationLoop);
    }, 240);
  });

  window.setArenaMood = setAtmosphereMood;
})();

// -------------------------------------------------------------------------
// 2. PELEMPAR DADU: ANGIN TOPAN 3D TENGAH ARENA (KETUK UNTUK JATUHKAN)
// -------------------------------------------------------------------------
(function applyTornadoDiceUpgrade() {
  if (window.__UT3D_TORNADO_DICE_LOADED) return;
  window.__UT3D_TORNADO_DICE_LOADED = true;

  let tornadoGroup = null;
  let tornadoBands = [];
  let tornadoDebris = [];
  let tornadoCones = [];
  let tornadoBaseRing = null;

  function hideOldShaker() {
    if (typeof shakerGroup !== 'undefined' && shakerGroup) shakerGroup.visible = false;
    if (typeof shakerLid !== 'undefined' && shakerLid) shakerLid.visible = false;
  }

  if (typeof resetDiceToCup === 'function') {
    resetDiceToCup = function () {
      hideOldShaker();
      if (Array.isArray(diceLandingRings)) diceLandingRings.forEach(r => { r.visible = false; });
      if (Array.isArray(diceMeshes)) {
        diceMeshes.forEach(d => {
          d.visible = false;
          d.position.set(0, -50, 0);
          d.scale.setScalar(1);
        });
      }
    };
  }

  function ensureTornado3D() {
    if (typeof scene === 'undefined' || !scene) return null;
    if (tornadoGroup) return tornadoGroup;

    tornadoGroup = new THREE.Group();
    tornadoGroup.name = 'ut3d_dice_tornado';
    tornadoGroup.visible = false;

    const outerCone = new THREE.Mesh(
      new THREE.CylinderGeometry(2.65, 0.34, 6.2, 22, 1, true),
      new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false })
    );
    outerCone.position.y = 3.1;
    tornadoGroup.add(outerCone);

    const innerCone = new THREE.Mesh(
      new THREE.CylinderGeometry(1.35, 0.16, 5.8, 16, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.26, side: THREE.DoubleSide, depthWrite: false })
    );
    innerCone.position.y = 2.9;
    tornadoGroup.add(innerCone);
    tornadoCones = [
      { mesh: outerCone, baseOp: 0.22 },
      { mesh: innerCone, baseOp: 0.26 }
    ];

    tornadoBands = [];
    for (let i = 0; i < 7; i++) {
      const ratio = i / 6;
      const rad = 0.52 + ratio * 2.15;
      const tube = 0.055 + ratio * 0.04;
      const mat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xe0f2fe : 0x38bdf8,
        transparent: true,
        opacity: 0.58 - ratio * 0.14,
        depthWrite: false
      });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(rad, tube, 8, 28), mat);
      ring.rotation.x = Math.PI / 2 + (i % 2 === 0 ? 0.14 : -0.14);
      ring.position.y = 0.45 + ratio * 5.2;
      ring.userData = {
        baseY: ring.position.y,
        baseOp: mat.opacity,
        speed: (7.5 - ratio * 2.5) * (i % 2 === 0 ? 1 : -1),
        wobbleAmp: 0.08 + ratio * 0.20,
        phase: i * 1.15
      };
      tornadoGroup.add(ring);
      tornadoBands.push(ring);
    }

    tornadoBaseRing = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 1.55, 28),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false })
    );
    tornadoBaseRing.rotation.x = -Math.PI / 2;
    tornadoBaseRing.position.y = 0.08;
    tornadoBaseRing.userData = { baseOp: 0.55 };
    tornadoGroup.add(tornadoBaseRing);

    tornadoDebris = [];
    const chipGeo = new THREE.BoxGeometry(0.14, 0.06, 0.26);
    for (let i = 0; i < 26; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 3 === 0 ? 0xffffff : (i % 3 === 1 ? 0x7dd3fc : 0xfef08a),
        transparent: true, opacity: 0.85, depthWrite: false
      });
      const m = new THREE.Mesh(chipGeo, mat);
      m.userData = {
        angle: (i / 26) * Math.PI * 2,
        h: Math.random(),
        vH: 0.36 + Math.random() * 0.28,
        vA: 5.5 + Math.random() * 3.5,
        radOffset: (Math.random() - 0.5) * 0.45,
        baseOp: 0.85
      };
      tornadoGroup.add(m);
      tornadoDebris.push(m);
    }

    scene.add(tornadoGroup);
    return tornadoGroup;
  }

  function setTornadoOpacity(alpha) {
    const a = Math.max(0, Math.min(1, alpha));
    tornadoCones.forEach(c => { c.mesh.material.opacity = c.baseOp * a; });
    tornadoBands.forEach(b => { b.material.opacity = b.userData.baseOp * a; });
    tornadoDebris.forEach(d => { d.material.opacity = d.userData.baseOp * a; });
    if (tornadoBaseRing) tornadoBaseRing.material.opacity = tornadoBaseRing.userData.baseOp * a;
  }

  function updateTornadoMotion(elapsed, dt, spinMult = 1.0) {
    if (!tornadoGroup || !tornadoGroup.visible) return;
    tornadoCones.forEach((c, idx) => {
      c.mesh.rotation.y += dt * (idx === 0 ? 5.2 : -7.4) * spinMult;
    });
    tornadoBands.forEach(ring => {
      const ud = ring.userData;
      ring.rotation.z += dt * ud.speed * spinMult;
      ring.position.x = Math.sin(elapsed * 5.2 + ud.phase) * ud.wobbleAmp;
      ring.position.z = Math.cos(elapsed * 4.7 + ud.phase) * ud.wobbleAmp;
    });
    if (tornadoBaseRing) {
      const sc = 1 + Math.sin(elapsed * 9) * 0.14;
      tornadoBaseRing.scale.setScalar(sc);
      tornadoBaseRing.rotation.z -= dt * 6 * spinMult;
    }
    tornadoDebris.forEach(chip => {
      const ud = chip.userData;
      ud.h += ud.vH * dt * spinMult;
      if (ud.h > 1) ud.h -= 1;
      ud.angle += ud.vA * dt * spinMult;
      const rad = 0.55 + ud.h * 2.35 + ud.radOffset;
      chip.position.set(Math.cos(ud.angle) * rad, 0.35 + ud.h * 5.6, Math.sin(ud.angle) * rad);
      chip.rotation.set(ud.angle, ud.angle * 1.4, ud.h * 6);
    });
  }

  function ensureTapOverlay() {
    let ov = document.getElementById('ut-tornado-tap-overlay');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'ut-tornado-tap-overlay';
      ov.className = 'hidden fixed inset-0 z-40 flex items-end justify-center pb-20 sm:pb-24 select-none';
      ov.style.touchAction = 'manipulation';
      ov.innerHTML = `
        <div id="ut-tornado-tap-pill" class="px-5 py-2.5 rounded-full bg-gradient-to-r from-sky-500 via-cyan-500 to-indigo-600 text-white font-display font-black text-sm sm:text-lg border-3 border-white shadow-2xl animate-bounce pointer-events-none tracking-wide">
          🌪️ KETUK LAYAR UNTUK JATUHKAN DADU!
        </div>
      `;
      document.body.appendChild(ov);
    }
    return ov;
  }

  animateDiceRoll = function (results) {
    return new Promise(resolve => {
      try {
        if (!Array.isArray(diceMeshes) || !diceMeshes.length) { resolve(); return; }
        const vortex = ensureTornado3D();
        if (!vortex) { resolve(); return; }

        hideOldShaker();
        isShakingDice = true;

        const activeCount = results.length;
        const safeY = typeof getCenterSafeDiceY === 'function' ? getCenterSafeDiceY() : 0.72;
        const baseY = Math.max(0.22, safeY - 0.15);
        const displayY = Math.max(safeY + 2.1, 3.6);

        const targetEulers = results.map(val => getDiceRotationForValue(val));
        const landingPositions = activeCount === 1
          ? [new THREE.Vector3(0, displayY, 0)]
          : [new THREE.Vector3(-1.32, displayY, 0.24), new THREE.Vector3(1.32, displayY, -0.24)];
        const extraSpins = [
          new THREE.Vector3(Math.PI * 4, Math.PI * 4, Math.PI * 2),
          new THREE.Vector3(Math.PI * 4, -Math.PI * 4, -Math.PI * 2)
        ];

        const isMabar = !!(window.Mabar && window.Mabar.isActive());
        const activePlayer = Array.isArray(players) ? players[currentPlayerIdx] : null;
        const isBotTurn = !isMabar && !!(activePlayer && activePlayer.isBot);
        const canHumanTap = isMabar ? (currentPlayerIdx === window.Mabar.mySlot) : !isBotTurn;

        if (Array.isArray(diceLandingRings)) diceLandingRings.forEach(r => { r.visible = false; });
        diceMeshes.forEach((d, idx) => {
          const active = idx < activeCount;
          d.visible = active;
          if (active) { d.position.set(0, baseY + 0.5, 0); d.scale.setScalar(0.4); }
          else { d.position.set(0, -50, 0); }
        });

        vortex.position.set(0, baseY, 0);
        vortex.scale.set(0.05, 0.05, 0.05);
        vortex.visible = true;
        setTornadoOpacity(1);

        if (autoCamera && typeof focusCameraOn === 'function') {
          focusCameraOn(new THREE.Vector3(0, displayY + 0.8, 0), new THREE.Vector3(0, 8.8, 10.6));
        }
        if (typeof sfx !== 'undefined') sfx.playChargeUp();
        if (typeof spawnShockwaveRing === 'function') spawnShockwaveRing(new THREE.Vector3(0, baseY + 0.15, 0), 0x38bdf8, 3.6, 0.55);

        const overlay = ensureTapOverlay();
        const pill = document.getElementById('ut-tornado-tap-pill');
        let phase = 'spin';
        let startTs = null, lastFrameTs = null, dropStartTs = null, lastRattleTs = 0;
        let b1Done = false, b2Done = false, settleDone = false, resolved = false;
        const releasePos = [new THREE.Vector3(), new THREE.Vector3()];

        function cleanupListeners() {
          overlay.classList.add('hidden');
          overlay.style.pointerEvents = 'none';
          overlay.onpointerdown = null;
          window.removeEventListener('keydown', onKeyDrop);
        }

        function triggerDrop() {
          if (phase !== 'spin') return;
          phase = 'drop';
          dropStartTs = performance.now();
          cleanupListeners();
          for (let i = 0; i < activeCount; i++) releasePos[i].copy(diceMeshes[i].position);
          if (typeof sfx !== 'undefined') sfx.playShockwave();
          if (typeof screenShake !== 'undefined') screenShake = Math.max(screenShake, 0.18);
          if (typeof spawnShockwaveRing === 'function') spawnShockwaveRing(new THREE.Vector3(0, displayY + 1.2, 0), 0x38bdf8, 4.4, 0.55);
          if (typeof spawnBurstParticles === 'function') spawnBurstParticles(new THREE.Vector3(0, displayY + 1.0, 0), 'dust', 22);
          if (autoCamera && typeof focusCameraOn === 'function') focusCameraOn(new THREE.Vector3(0, displayY, 0), new THREE.Vector3(0, 8.0, 5.8));
        }

        function onKeyDrop(e) {
          if (e.code === 'Space' && phase === 'spin' && canHumanTap && startTs && (performance.now() - startTs) > 420) {
            e.preventDefault();
            triggerDrop();
          }
        }

        const armTimer = setTimeout(() => {
          if (phase !== 'spin' || resolved) return;
          if (canHumanTap) {
            if (pill) {
              pill.textContent = '🌪️ KETUK LAYAR UNTUK JATUHKAN DADU!';
              pill.className = 'px-5 py-2.5 rounded-full bg-gradient-to-r from-sky-500 via-cyan-500 to-indigo-600 text-white font-display font-black text-sm sm:text-lg border-3 border-white shadow-2xl animate-bounce pointer-events-none tracking-wide';
            }
            overlay.style.pointerEvents = 'auto';
            overlay.classList.remove('hidden');
            overlay.onpointerdown = (ev) => { ev.preventDefault(); triggerDrop(); };
            window.addEventListener('keydown', onKeyDrop);
          } else {
            if (pill) {
              pill.textContent = '🌪️ Angin topan memutar dadu...';
              pill.className = 'px-4 py-1.5 rounded-full bg-slate-900/80 text-sky-200 font-display font-bold text-xs sm:text-sm border-2 border-sky-400/60 shadow-lg pointer-events-none';
            }
            overlay.style.pointerEvents = 'none';
            overlay.classList.remove('hidden');
          }
        }, 380);

        const autoDropMs = canHumanTap ? (isMabar ? 3200 : 6500) : 1250;
        const autoDropTimer = setTimeout(() => {
          if (phase === 'spin' && !resolved) triggerDrop();
        }, autoDropMs);

        function finishAll() {
          if (resolved) return;
          resolved = true;
          clearTimeout(armTimer);
          clearTimeout(autoDropTimer);
          cleanupListeners();
          vortex.visible = false;
          isShakingDice = false;
          const finalScale = activeCount === 1 ? 1.55 : 1.35;
          for (let i = 0; i < activeCount; i++) {
            const d = diceMeshes[i];
            d.position.copy(landingPositions[i]);
            d.rotation.copy(targetEulers[i]);
            d.scale.setScalar(finalScale);
          }
          resolve();
        }

        function step(now) {
          if (resolved) return;
          if (startTs === null) { startTs = now; lastFrameTs = now; }
          const dt = Math.min(0.05, (now - lastFrameTs) / 1000);
          lastFrameTs = now;
          const elapsed = (now - startTs) / 1000;

          if (phase === 'spin') {
            const growT = Math.min(1, elapsed / 0.45);
            const easeGrow = 1 - Math.pow(1 - growT, 3);
            vortex.scale.set(easeGrow, easeGrow, easeGrow);
            setTornadoOpacity(easeGrow);
            updateTornadoMotion(elapsed, dt, 1.15);

            if (now - lastRattleTs > 175) {
              lastRattleTs = now;
              if (typeof sfx !== 'undefined') sfx.playDiceRattle();
            }

            const orbitSpd = 6.8;
            for (let i = 0; i < activeCount; i++) {
              const d = diceMeshes[i];
              const ang = elapsed * orbitSpd + (i * Math.PI);
              const rad = (activeCount === 1 ? 0.65 : 1.25) * easeGrow;
              const targetH = displayY + 1.45 + Math.sin(elapsed * 4.5 + i * 2.1) * 0.52;
              const curY = THREE.MathUtils.lerp(baseY + 0.4, targetH, easeGrow);

              d.position.set(Math.cos(ang) * rad, curY, Math.sin(ang) * rad);
              d.rotation.x += dt * 11.5;
              d.rotation.y += dt * 13.0;
              d.rotation.z += dt * 8.5;
              d.scale.setScalar(THREE.MathUtils.lerp(0.45, 1.18, easeGrow));
            }
            requestAnimationFrame(step);
          } else {
            const dropDur = 980;
            const p = Math.max(0, Math.min(1, (now - dropStartTs) / dropDur));

            if (p < 0.38) {
              const fadeP = p / 0.38;
              const burstSc = 1 + fadeP * 0.85;
              vortex.scale.set(burstSc, Math.max(0.2, 1 - fadeP * 0.65), burstSc);
              setTornadoOpacity(1 - fadeP);
              updateTornadoMotion(elapsed, dt, 1.8);
            } else {
              vortex.visible = false;
            }

            const xzEase = 1 - Math.pow(1 - Math.min(1, p / 0.72), 2.5);
            const rotEase = 1 - Math.pow(1 - Math.min(1, p / 0.88), 3);
            const rem = 1 - rotEase;
            const finalScale = activeCount === 1 ? 1.55 : 1.35;

            let bounceAdd = 0, fallFrac = 1;
            if (p < 0.44) {
              const fp = p / 0.44;
              fallFrac = fp * fp;
              bounceAdd = Math.sin(fp * Math.PI) * 0.65;
            } else if (p < 0.72) {
              if (!b1Done) {
                b1Done = true;
                if (typeof sfx !== 'undefined') sfx.playDiceBounce(1.0);
                if (typeof spawnBurstParticles === 'function') spawnBurstParticles(new THREE.Vector3(0, displayY - 0.3, 0), 'dust', 10);
              }
              bounceAdd = Math.sin(((p - 0.44) / 0.28) * Math.PI) * 1.40;
            } else if (p < 0.90) {
              if (!b2Done) { b2Done = true; if (typeof sfx !== 'undefined') sfx.playDiceBounce(0.55); }
              bounceAdd = Math.sin(((p - 0.72) / 0.18) * Math.PI) * 0.42;
            } else {
              if (!settleDone) {
                settleDone = true;
                if (typeof sfx !== 'undefined') sfx.playDiceBounce(0.3);
                if (typeof spawnBurstParticles === 'function') spawnBurstParticles(new THREE.Vector3(0, displayY, 0), 'ladder', 22);
                if (Array.isArray(diceLandingRings)) {
                  for (let i = 0; i < activeCount; i++) {
                    const ring = diceLandingRings[i];
                    if (ring) {
                      ring.position.set(landingPositions[i].x, displayY - 0.62, landingPositions[i].z);
                      ring.visible = true;
                    }
                  }
                }
              }
            }

            const popScale = p >= 0.90
              ? finalScale + Math.sin(((p - 0.90) / 0.10) * Math.PI) * 0.20
              : THREE.MathUtils.lerp(1.18, finalScale, Math.min(1, p / 0.90));

            for (let i = 0; i < activeCount; i++) {
              const d = diceMeshes[i];
              d.position.set(
                THREE.MathUtils.lerp(releasePos[i].x, landingPositions[i].x, xzEase),
                THREE.MathUtils.lerp(releasePos[i].y, landingPositions[i].y, fallFrac) + bounceAdd,
                THREE.MathUtils.lerp(releasePos[i].z, landingPositions[i].z, xzEase)
              );
              d.rotation.set(
                targetEulers[i].x + extraSpins[i].x * rem,
                targetEulers[i].y + extraSpins[i].y * rem,
                targetEulers[i].z + extraSpins[i].z * rem
              );
              d.scale.setScalar(popScale);
            }

            if (p < 1) requestAnimationFrame(step);
            else finishAll();
          }
        }
        requestAnimationFrame(step);
      } catch (err) {
        console.error('Tornado dice err:', err);
        isShakingDice = false;
        resolve();
      }
    });
  };

  window.addEventListener('load', () => {
    setTimeout(() => {
      hideOldShaker();
      ensureTornado3D();
      if (typeof resetDiceToCup === 'function') resetDiceToCup(false);
    }, 320);
  });
})();

// -------------------------------------------------------------------------
// 3. SUARA ANGIN TOPAN + NAGA KERAJAAN 3D + ANIMASI JALAN NATURAL
// -------------------------------------------------------------------------
(function applyAudioDragonAndWalkPolish() {
  if (window.__UT3D_POLISH_PACK_LOADED) return;
  window.__UT3D_POLISH_PACK_LOADED = true;

  // A. Suara Angin Topan Berhembus (Web Audio API)
  const windAudio = { ctx: null, noiseBuf: null, active: false, masterGain: null, nodes: [], stopWatchdog: null };

  function getWindAudioCtx() {
    if (typeof sfx !== 'undefined' && sfx && sfx.ctx) return sfx.ctx;
    if (!windAudio.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) windAudio.ctx = new AC();
    }
    return windAudio.ctx;
  }

  function getNoiseBuffer(ctx) {
    if (windAudio.noiseBuf && windAudio.noiseBuf.sampleRate === ctx.sampleRate) return windAudio.noiseBuf;
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.12) * 1.8));
    }
    windAudio.noiseBuf = buf;
    return buf;
  }

  function startTornadoWindSound() {
    if (typeof sfx !== 'undefined' && sfx.muted) return;
    const ctx = getWindAudioCtx();
    if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});

    if (windAudio.active) {
      clearTimeout(windAudio.stopWatchdog);
      windAudio.stopWatchdog = setTimeout(() => stopTornadoWindSound(false), 460);
      return;
    }

    try {
      const now = ctx.currentTime;
      const noiseBuf = getNoiseBuffer(ctx);
      const master = ctx.createGain();
      master.gain.setValueAtTime(0.001, now);
      master.gain.linearRampToValueAtTime(0.32, now + 0.28);
      master.connect(ctx.destination);

      const srcMain = ctx.createBufferSource();
      srcMain.buffer = noiseBuf;
      srcMain.loop = true;

      const bpMain = ctx.createBiquadFilter();
      bpMain.type = 'bandpass'; bpMain.frequency.setValueAtTime(340, now); bpMain.Q.setValueAtTime(2.6, now);

      const lfoSwirl = ctx.createOscillator();
      lfoSwirl.type = 'sine'; lfoSwirl.frequency.setValueAtTime(1.55, now);
      const lfoSwirlDepth = ctx.createGain(); lfoSwirlDepth.gain.setValueAtTime(190, now);
      lfoSwirl.connect(lfoSwirlDepth); lfoSwirlDepth.connect(bpMain.frequency);

      const bpHowl = ctx.createBiquadFilter();
      bpHowl.type = 'bandpass'; bpHowl.frequency.setValueAtTime(760, now); bpHowl.Q.setValueAtTime(7.5, now);

      const lfoHowl = ctx.createOscillator();
      lfoHowl.type = 'triangle'; lfoHowl.frequency.setValueAtTime(0.85, now);
      const lfoHowlDepth = ctx.createGain(); lfoHowlDepth.gain.setValueAtTime(220, now);
      lfoHowl.connect(lfoHowlDepth); lfoHowlDepth.connect(bpHowl.frequency);
      const howlGain = ctx.createGain(); howlGain.gain.setValueAtTime(0.28, now);

      const lpRumble = ctx.createBiquadFilter();
      lpRumble.type = 'lowpass'; lpRumble.frequency.setValueAtTime(145, now);
      const rumbleGain = ctx.createGain(); rumbleGain.gain.setValueAtTime(0.65, now);

      srcMain.connect(bpMain); bpMain.connect(master);
      srcMain.connect(bpHowl); bpHowl.connect(howlGain); howlGain.connect(master);
      srcMain.connect(lpRumble); lpRumble.connect(rumbleGain); rumbleGain.connect(master);

      srcMain.start(now); lfoSwirl.start(now); lfoHowl.start(now);

      windAudio.active = true;
      windAudio.masterGain = master;
      windAudio.nodes = [srcMain, lfoSwirl, lfoHowl];
      clearTimeout(windAudio.stopWatchdog);
      windAudio.stopWatchdog = setTimeout(() => stopTornadoWindSound(false), 500);
    } catch (e) {}
  }

  function stopTornadoWindSound(withWhooshGust = true) {
    clearTimeout(windAudio.stopWatchdog);
    if (!windAudio.active) return;
    windAudio.active = false;

    const ctx = getWindAudioCtx();
    const master = windAudio.masterGain;
    const nodes = windAudio.nodes;
    windAudio.masterGain = null;
    windAudio.nodes = [];

    if (ctx && master) {
      const now = ctx.currentTime;
      try {
        master.gain.cancelScheduledValues(now);
        master.gain.setValueAtTime(Math.max(0.001, master.gain.value), now);
        if (withWhooshGust) {
          master.gain.linearRampToValueAtTime(0.42, now + 0.06);
          master.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
        } else {
          master.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        }
      } catch (e) {}
      setTimeout(() => {
        nodes.forEach(n => { try { n.stop(); n.disconnect(); } catch (e) {} });
        try { master.disconnect(); } catch (e) {}
      }, 420);
    } else {
      nodes.forEach(n => { try { n.stop(); } catch (e) {} });
    }
  }

  if (typeof sfx !== 'undefined' && sfx) {
    sfx.playDiceRattle = function () { startTornadoWindSound(); };
    const _origShock = typeof sfx.playShockwave === 'function' ? sfx.playShockwave.bind(sfx) : null;
    sfx.playShockwave = function () {
      if (typeof isShakingDice !== 'undefined' && isShakingDice && windAudio.active) stopTornadoWindSound(true);
      if (_origShock) _origShock();
    };
  }

  if (typeof animateDiceRoll === 'function') {
    const _origRoll = animateDiceRoll;
    animateDiceRoll = async function (results) {
      startTornadoWindSound();
      try { return await _origRoll(results); }
      finally { stopTornadoWindSound(false); }
    };
  }

  // B. Naga 3D Detail di Arena Kerajaan Naga
  const DRAGON_PALETTES = [
    { scale: 0xb91c1c, dark: 0x7f1d1d, belly: 0xfbbf24, wing: 0xf97316, horn: 0x1e293b, eye: 0xfef08a },
    { scale: 0x15803d, dark: 0x14532d, belly: 0xd9f99d, wing: 0x22c55e, horn: 0x292524, eye: 0xfacc15 },
    { scale: 0x334155, dark: 0x0f172a, belly: 0xf59e0b, wing: 0xdc2626, horn: 0xe2e8f0, eye: 0xef4444 },
    { scale: 0x1d4ed8, dark: 0x1e3a8a, belly: 0x7dd3fc, wing: 0x38bdf8, horn: 0x0f172a, eye: 0xfef08a }
  ];

  function createDragonWingMembrane(sideSign, wingMat, boneMat, hornMat) {
    const pivot = new THREE.Group();
    const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 1.45, 8), boneMat);
    upperArm.rotation.z = sideSign * (Math.PI / 2 - 0.30);
    upperArm.position.set(sideSign * 0.68, 0.24, 0.05);
    pivot.add(upperArm);

    const elbowVec = new THREE.Vector3(sideSign * 1.32, 0.44, 0.16);
    const thumbClaw = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.34, 6), hornMat);
    thumbClaw.rotation.x = Math.PI / 3; thumbClaw.rotation.z = -sideSign * 0.35;
    thumbClaw.position.set(elbowVec.x + sideSign * 0.06, elbowVec.y + 0.14, elbowVec.z + 0.16);
    pivot.add(thumbClaw);

    const tips = [
      new THREE.Vector3(sideSign * 3.10, 0.62, -0.35),
      new THREE.Vector3(sideSign * 2.55, 0.18, -1.55),
      new THREE.Vector3(sideSign * 1.35, -0.10, -1.90)
    ];

    tips.forEach(tip => {
      const dir = new THREE.Vector3().subVectors(tip, elbowVec);
      const finger = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.065, dir.length(), 6), boneMat);
      finger.position.copy(elbowVec).addScaledVector(dir, 0.5);
      finger.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
      pivot.add(finger);
    });

    const rootBack = new THREE.Vector3(sideSign * 0.18, -0.10, -1.15);
    const rootFront = new THREE.Vector3(0, 0, 0.05);
    const verts = new Float32Array([
      rootFront.x, rootFront.y, rootFront.z,  elbowVec.x, elbowVec.y, elbowVec.z,  tips[0].x, tips[0].y, tips[0].z,
      elbowVec.x, elbowVec.y, elbowVec.z,     tips[1].x, tips[1].y, tips[1].z,     tips[0].x, tips[0].y, tips[0].z,
      elbowVec.x, elbowVec.y, elbowVec.z,     tips[2].x, tips[2].y, tips[2].z,     tips[1].x, tips[1].y, tips[1].z,
      rootFront.x, rootFront.y, rootFront.z,  rootBack.x, rootBack.y, rootBack.z,  elbowVec.x, elbowVec.y, elbowVec.z,
      rootBack.x, rootBack.y, rootBack.z,     tips[2].x, tips[2].y, tips[2].z,     elbowVec.x, elbowVec.y, elbowVec.z
    ]);
    const memGeo = new THREE.BufferGeometry();
    memGeo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
    memGeo.computeVertexNormals();
    pivot.add(new THREE.Mesh(memGeo, wingMat));
    return pivot;
  }

  function rebuildDragonMeshInside(dr, idx) {
    let scaleFactor = 1.0;
    try {
      const oldBox = new THREE.Box3().setFromObject(dr);
      const oldSize = new THREE.Vector3();
      oldBox.getSize(oldSize);
      const maxDim = Math.max(oldSize.x, oldSize.y, oldSize.z);
      if (maxDim > 0.8 && maxDim < 20) scaleFactor = THREE.MathUtils.clamp(maxDim / 5.4, 0.55, 1.55);
    } catch (e) {}

    while (dr.children.length) dr.remove(dr.children[0]);

    const pal = DRAGON_PALETTES[idx % DRAGON_PALETTES.length];
    const scaleMat = new THREE.MeshStandardMaterial({ color: pal.scale, roughness: 0.36, metalness: 0.22 });
    const darkMat = new THREE.MeshStandardMaterial({ color: pal.dark, roughness: 0.42, metalness: 0.28 });
    const bellyMat = new THREE.MeshStandardMaterial({ color: pal.belly, roughness: 0.45, metalness: 0.15 });
    const hornMat = new THREE.MeshStandardMaterial({ color: pal.horn, roughness: 0.32, metalness: 0.35 });
    const fangMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.18 });
    const eyeMat = new THREE.MeshStandardMaterial({ color: pal.eye, emissive: pal.eye, emissiveIntensity: 0.9 });
    const throatMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
    const wingMat = new THREE.MeshStandardMaterial({
      color: pal.wing, emissive: pal.dark, emissiveIntensity: 0.22,
      roughness: 0.45, side: THREE.DoubleSide, transparent: true, opacity: 0.88
    });

    const root = new THREE.Group();
    root.scale.setScalar(scaleFactor);
    dr.add(root);

    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.76, 16, 14), scaleMat);
    chest.scale.set(0.92, 0.88, 1.38); chest.position.set(0, 0.05, 0.15);
    const hip = new THREE.Mesh(new THREE.SphereGeometry(0.58, 14, 12), scaleMat);
    hip.scale.set(0.86, 0.82, 1.25); hip.position.set(0, -0.05, -0.95);
    root.add(chest, hip);

    for (let i = 0; i < 6; i++) {
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.78 - i * 0.05, 0.10, 0.34), bellyMat);
      plate.position.set(0, -0.54 + i * 0.02, 0.85 - i * 0.34); plate.rotation.x = 0.08;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.36 - i * 0.025, 5), darkMat);
      spike.rotation.x = -0.45; spike.position.set(0, 0.72 - i * 0.05, 0.75 - i * 0.36);
      root.add(plate, spike);
    }

    const neckGroup = new THREE.Group();
    neckGroup.position.set(0, 0.25, 1.05);
    root.add(neckGroup);

    [
      { y: 0.18, z: 0.22, r: 0.44 }, { y: 0.50, z: 0.56, r: 0.38 },
      { y: 0.86, z: 0.82, r: 0.33 }, { y: 1.18, z: 1.04, r: 0.30 }
    ].forEach(nc => {
      const seg = new THREE.Mesh(new THREE.SphereGeometry(nc.r, 12, 10), scaleMat);
      seg.scale.set(0.88, 0.95, 1.25); seg.position.set(0, nc.y, nc.z);
      const nBelly = new THREE.Mesh(new THREE.BoxGeometry(nc.r * 0.95, 0.10, 0.28), bellyMat);
      nBelly.position.set(0, nc.y - nc.r * 0.72, nc.z + 0.08); nBelly.rotation.x = -0.62;
      const nSpike = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.28, 5), darkMat);
      nSpike.position.set(0, nc.y + nc.r * 0.88, nc.z - 0.10); nSpike.rotation.x = -0.75;
      neckGroup.add(seg, nBelly, nSpike);
    });

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.32, 1.28);
    neckGroup.add(headGroup);

    const skull = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.46, 0.74), scaleMat);
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.28, 0.86), scaleMat);
    snout.position.set(0, -0.02, 0.64);
    const noseBridge = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 5), hornMat);
    noseBridge.position.set(0, 0.18, 0.94); noseBridge.rotation.x = -0.35;
    headGroup.add(skull, snout, noseBridge);

    [-0.14, 0.14].forEach(nx => {
      const nos = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), darkMat);
      nos.position.set(nx, 0.06, 1.02); headGroup.add(nos);
    });

    [-0.28, 0.28].forEach(ex => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.10, 10, 10), eyeMat);
      eye.scale.set(0.85, 0.75, 1.2); eye.position.set(ex, 0.10, 0.24);
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.34), darkMat);
      brow.position.set(ex * 1.04, 0.21, 0.24); brow.rotation.z = ex < 0 ? -0.26 : 0.26;
      headGroup.add(eye, brow);
    });

    [-0.24, 0.24].forEach(hx => {
      const horn1 = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.78, 8), hornMat);
      horn1.rotation.x = -1.18; horn1.rotation.z = hx < 0 ? 0.26 : -0.26;
      horn1.position.set(hx * 1.15, 0.38, -0.32);
      const cheekSpike = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.42, 6), hornMat);
      cheekSpike.rotation.x = -1.35; cheekSpike.rotation.z = hx < 0 ? 0.45 : -0.45;
      cheekSpike.position.set(hx * 1.55, -0.02, -0.24);
      headGroup.add(horn1, cheekSpike);
    });

    [-0.17, -0.07, 0.07, 0.17].forEach((fx, i) => {
      const fang = new THREE.Mesh(new THREE.ConeGeometry(0.036, i === 0 || i === 3 ? 0.16 : 0.11, 6), fangMat);
      fang.rotation.x = Math.PI; fang.position.set(fx, -0.18, 0.88 - Math.abs(fx) * 0.4);
      headGroup.add(fang);
    });

    const jawGroup = new THREE.Group();
    jawGroup.position.set(0, -0.18, 0.18);
    const lowerJaw = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.15, 0.80), darkMat);
    lowerJaw.position.set(0, -0.05, 0.42);
    const throatGlow = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), throatMat);
    throatGlow.position.set(0, 0.03, 0.26);
    jawGroup.add(lowerJaw, throatGlow);
    [-0.13, 0.13].forEach(fx => {
      const lFang = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.12, 6), fangMat);
      lFang.position.set(fx, 0.06, 0.72); jawGroup.add(lFang);
    });
    headGroup.add(jawGroup);

    const mouthRef = new THREE.Object3D();
    mouthRef.position.set(0, -0.12, 1.12);
    headGroup.add(mouthRef);

    const wingL = createDragonWingMembrane(-1, wingMat, scaleMat, hornMat);
    wingL.position.set(-0.56, 0.48, 0.34);
    const wingR = createDragonWingMembrane(1, wingMat, scaleMat, hornMat);
    wingR.position.set( 0.56, 0.48, 0.34);
    root.add(wingL, wingR);

    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, -0.08, -1.45);
    root.add(tailPivot);

    for (let i = 0; i < 6; i++) {
      const r = Math.max(0.11, 0.42 - i * 0.058);
      const tSeg = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), scaleMat);
      tSeg.scale.set(0.9, 0.85, 1.45); tSeg.position.set(0, -i * 0.04, -i * 0.44);
      const tSpike = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.22 - i * 0.02, 5), darkMat);
      tSpike.rotation.x = -0.5; tSpike.position.set(0, r * 0.85 - i * 0.04, -i * 0.44);
      tailPivot.add(tSeg, tSpike);
    }
    const tailBlade = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.65, 4), hornMat);
    tailBlade.rotation.x = -Math.PI / 2; tailBlade.scale.set(1.1, 1.0, 0.35);
    tailBlade.position.set(0, -0.22, -2.72);
    tailPivot.add(tailBlade);

    [[-0.56, -0.35, 0.58], [0.56, -0.35, 0.58], [-0.48, -0.38, -0.82], [0.48, -0.38, -0.82]].forEach(([lx, ly, lz]) => {
      const leg = new THREE.Group(); leg.position.set(lx, ly, lz);
      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.56, 8), darkMat);
      thigh.rotation.x = 0.25;
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.14, 0.34), scaleMat);
      foot.position.set(0, -0.28, 0.12);
      leg.add(thigh, foot);
      [-0.08, 0, 0.08].forEach(cx => {
        const claw = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.18, 5), hornMat);
        claw.rotation.x = Math.PI / 2.4; claw.position.set(cx, -0.30, 0.32);
        leg.add(claw);
      });
      root.add(leg);
    });

    dr.userData.wingL = wingL;
    dr.userData.wingR = wingR;
    dr.userData.mouthRef = mouthRef;
    dr.userData._jaw = jawGroup;
    dr.userData._neck = neckGroup;
    dr.userData._tail = tailPivot;
    dr.userData._dragonUpgraded = true;
  }

  function upgradeAllArenaDragons() {
    if (typeof dragonsList === 'undefined' || !Array.isArray(dragonsList)) return;
    dragonsList.forEach((dr, idx) => {
      if (dr && !dr.userData._dragonUpgraded) rebuildDragonMeshInside(dr, idx);
    });
  }

  if (typeof applyTheme === 'function') {
    const _origApplyThemeDrag = applyTheme;
    applyTheme = function (themeId) {
      _origApplyThemeDrag(themeId);
      setTimeout(upgradeAllArenaDragons, 30);
    };
  }

  function dragonExtraAnimLoop(now) {
    requestAnimationFrame(dragonExtraAnimLoop);
    if (typeof dragonsList === 'undefined' || !Array.isArray(dragonsList)) return;
    const t = now * 0.001;
    dragonsList.forEach((dr, idx) => {
      if (!dr || !dr.userData || !dr.userData._dragonUpgraded) return;
      const ud = dr.userData;
      if (ud._tail) {
        ud._tail.rotation.y = Math.sin(t * 3.2 + idx * 1.7) * 0.24;
        ud._tail.rotation.x = Math.cos(t * 2.4 + idx) * 0.08;
      }
      if (ud._neck) ud._neck.rotation.x = Math.sin(t * 2.5 + idx) * 0.08;
      if (ud._jaw) {
        const isBreathing = (ud.breathDuration || 0) > 0;
        const targetOpen = isBreathing ? 0.62 : (0.10 + Math.sin(t * 3.0 + idx) * 0.04);
        ud._jaw.rotation.x = THREE.MathUtils.lerp(ud._jaw.rotation.x, targetOpen, 0.18);
      }
    });
  }

  // C. Gerakan Transformer (Mobil vs Robot) & Animasi Jalan Natural
  function isPlayerVehicleMode(player) {
    if (!player || !player.char) return false;
    const ch = player.char;
    const isTfCar = !!ch.isTransformer && !(player.evoLevel > 0);
    return !!ch.isCar || !!ch.isHotWheels || isTfCar;
  }

  function isPlayerHeavyRobotOrDino(player) {
    if (!player || !player.char) return false;
    const ch = player.char;
    return (!!ch.isTransformer && player.evoLevel > 0) || !!ch.isDino;
  }

  function isPlayerFlyerMode(player) {
    if (!player || !player.char) return false;
    const ch = player.char;
    return !!ch.isDragon
      || ch.id === 'ironman'
      || ch.id === 'thor'
      || (ch.id === 'charmander' && player.evoLevel > 0)
      || (ch.id === 'bbb_taufan' && player.evoLevel > 0);
  }

  function collectVehicleWheels(mesh) {
    if (!mesh) return [];
    if (Array.isArray(mesh.userData._cachedWheels)) return mesh.userData._cachedWheels;
    const wheels = [];
    mesh.traverse(obj => {
      if (!obj.isMesh || !obj.geometry) return;
      if (obj.geometry.type === 'CylinderGeometry' && obj.position.y > 0.04 && obj.position.y < 0.34 && Math.abs(obj.position.x) > 0.18) {
        wheels.push(obj);
      }
    });
    mesh.userData._cachedWheels = wheels;
    return wheels;
  }

  function resetLimbsNeutral(mesh) {
    if (!mesh || !mesh.userData) return;
    const ud = mesh.userData;
    if (ud.armL) ud.armL.rotation.set(0, 0, 0);
    if (ud.armR) ud.armR.rotation.set(0, 0, 0);
    if (ud.legL) ud.legL.rotation.set(0, 0, 0);
    if (ud.legR) ud.legR.rotation.set(0, 0, 0);
    if (ud.bandTail) ud.bandTail.rotation.set(0, 0, 0);
  }

  animateHop = function (player, targetPos, duration = 240, stepIdx = 0, totalSteps = 1) {
    return new Promise(resolve => {
      const startPos = player.mesh.position.clone();
      const dx = targetPos.x - startPos.x, dz = targetPos.z - startPos.z;
      const targetYaw = (Math.abs(dx) > 0.01 || Math.abs(dz) > 0.01) ? Math.atan2(dx, dz) : player.mesh.rotation.y;
      player.mesh.rotation.order = 'YXZ';
      const startYaw = player.mesh.rotation.y;
      const deltaYaw = Math.atan2(Math.sin(targetYaw - startYaw), Math.cos(targetYaw - startYaw));

      const isVehicle = isPlayerVehicleMode(player);
      const isHeavy = isPlayerHeavyRobotOrDino(player);
      const isFlyer = isPlayerFlyerMode(player);
      const isNaruto = !!player.char.isNaruto;
      const ud = player.mesh.userData || {};
      const hasLegs = !!(ud.legL && ud.legR);
      const wheels = isVehicle ? collectVehicleWheels(player.mesh) : [];
      const baseScale = player.evoLevel >= 2 ? 1.24 : (player.evoLevel === 1 ? 1.15 : 1.0);
      const actualDuration = Math.max(230, Math.round(duration * 1.15));

      if (isVehicle) { if (stepIdx % 2 === 0 && typeof sfx !== 'undefined') sfx.playCarNos(); }
      else if (isFlyer) { if (stepIdx % 2 === 0 && typeof sfx !== 'undefined') sfx.playDragonFly(); }
      else if (typeof sfx !== 'undefined') { sfx.playHop(); }

      let startTime = null, lastNow = null;

      function step(now) {
        if (startTime === null) { startTime = now; lastNow = now; }
        const dt = Math.min(0.05, (now - lastNow) / 1000);
        lastNow = now;
        const t = Math.max(0, Math.min(1, (now - startTime) / actualDuration));
        const moveT = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

        const curGroundY = THREE.MathUtils.lerp(startPos.y, targetPos.y, moveT);
        const curX = THREE.MathUtils.lerp(startPos.x, targetPos.x, moveT);
        const curZ = THREE.MathUtils.lerp(startPos.z, targetPos.z, moveT);
        const curYaw = startYaw + deltaYaw * Math.min(1, t * 2.8);
        const forward = new THREE.Vector3(Math.sin(curYaw), 0, Math.cos(curYaw)).normalize();
        if (!isBattleVSActive && typeof updateChaseCamera === 'function') updateChaseCamera(player, forward);

        if (isVehicle) {
          wheels.forEach(w => { w.rotation.x += dt * 16; });
          player.mesh.position.set(curX, curGroundY, curZ);
          player.mesh.rotation.set(0, curYaw, 0);
          player.mesh.scale.setScalar(baseScale);
        } else if (isFlyer) {
          player.mesh.position.set(curX, curGroundY + 0.55 + Math.sin(t * Math.PI) * 0.35, curZ);
          player.mesh.rotation.set(0.22, curYaw, 0);
          player.mesh.scale.setScalar(baseScale);
        } else if (hasLegs || isHeavy || isNaruto) {
          const stride = t * Math.PI * 2;
          const stepBob = Math.abs(Math.sin(stride)) * (isHeavy ? 0.08 : 0.13);
          player.mesh.position.set(curX, curGroundY + stepBob, curZ);
          player.mesh.rotation.set(isNaruto ? 0.36 : 0.08, curYaw, Math.sin(stride) * 0.05);
          player.mesh.scale.setScalar(baseScale);
          if (ud.legL && ud.legR) {
            ud.legL.rotation.x = Math.sin(stride) * 0.65;
            ud.legR.rotation.x = -Math.sin(stride) * 0.65;
          }
          if (ud.armL && ud.armR) {
            if (isNaruto) {
              ud.armL.rotation.set(1.05, 0, -0.15);
              ud.armR.rotation.set(1.05, 0,  0.15);
            } else {
              ud.armL.rotation.x = -Math.sin(stride) * 0.50;
              ud.armR.rotation.x =  Math.sin(stride) * 0.50;
            }
          }
        } else {
          const hopY = Math.sin(t * Math.PI) * 0.44;
          player.mesh.position.set(curX, curGroundY + hopY, curZ);
          player.mesh.rotation.set(0.06, curYaw, 0);
          const sy = 1 + Math.sin(t * Math.PI) * 0.07;
          const sxz = 1 / Math.sqrt(sy);
          player.mesh.scale.set(baseScale * sxz, baseScale * sy, baseScale * sxz);
        }

        if (t < 1) requestAnimationFrame(step);
        else {
          player.mesh.position.copy(targetPos);
          player.mesh.rotation.set(0, targetYaw, 0);
          player.mesh.scale.setScalar(baseScale);
          resetLimbsNeutral(player.mesh);
          resolve();
        }
      }
      requestAnimationFrame(step);
    });
  };

  animateSmoothPath = function (player, stepTiles) {
    return new Promise(resolve => {
      if (!stepTiles || !stepTiles.length) { resolve(); return; }

      const startPos = player.mesh.position.clone();
      const lastTile = stepTiles[stepTiles.length - 1];
      const endPos = getPlayerSlotPosition(lastTile, currentPlayerIdx);

      const waypoints = [startPos];
      for (let i = 0; i < stepTiles.length - 1; i++) waypoints.push(getTilePosition(stepTiles[i]));
      waypoints.push(endPos);

      const curve = new THREE.CatmullRomCurve3(waypoints, false, 'centripetal', 0.25);
      const totalSteps = stepTiles.length;

      const isVehicle = isPlayerVehicleMode(player);
      const isHeavy = isPlayerHeavyRobotOrDino(player);
      const isFlyer = isPlayerFlyerMode(player);
      const isHoverboard = player.char.id === 'bbb_taufan' && player.evoLevel > 0;
      const isNarutoRunner = !!player.char.isNaruto;
      const isSpidey = player.char.id === 'spiderman';
      const isHulk = player.char.id === 'hulk';
      const isGugu = !!player.char.isGugu;
      const isPokemon = !!player.char.isPokemon;
      const ud = player.mesh.userData || {};
      const hasLegs = !!(ud.legL && ud.legR);
      const wheels = isVehicle ? collectVehicleWheels(player.mesh) : [];
      const baseScale = player.evoLevel >= 2 ? 1.24 : (player.evoLevel === 1 ? 1.15 : 1.0);

      let msPerTile = 510;
      if (isVehicle) msPerTile = 440;
      else if (isNarutoRunner) msPerTile = 470;
      else if (isFlyer) msPerTile = 500;
      else if (isHeavy) msPerTile = 550;
      else if (isHulk) msPerTile = 590;

      const totalDuration = Math.max(400, totalSteps * msPerTile);
      if (isGugu && ud.snowboard) ud.snowboard.visible = true;

      player.mesh.rotation.order = 'YXZ';
      const initTan = curve.getTangentAt(0.01);
      let curYaw = Math.atan2(initTan.x, initTan.z);
      let driftAngle = 0;
      let startTime = null, lastNow = null, lastTrail = 0, lastDriftSfx = 0, lastSoundStep = -1, lastHulkStep = -1;

      function playStepAudio(stepIdx) {
        if (typeof sfx === 'undefined') return;
        if (isVehicle) { if (stepIdx % 2 === 0) sfx.playCarNos(); }
        else if (isNarutoRunner || isHoverboard) { if (stepIdx % 2 === 0) sfx.playSnowSlide(); }
        else if (player.char.isDragon || (player.char.id === 'charmander' && player.evoLevel > 0)) { if (stepIdx % 2 === 0) sfx.playDragonFly(); }
        else if (player.char.id === 'ironman') { if (stepIdx % 2 === 0) sfx.playRepulsor(); }
        else if (player.char.id === 'thor') { if (stepIdx % 2 === 0) sfx.playThunder(); }
        else if (isSpidey) sfx.playWebZip();
        else if (isGugu) { if (stepIdx % 2 === 0) sfx.playSnowSlide(); }
        else if (isHeavy) { sfx.playTone(135, 0.09, 'triangle', 0.14, 72); }
        else if (isPokemon) sfx.playPokemonStep();
        else if (!isHulk) sfx.playHop();
      }

      function step(now) {
        if (startTime === null) { startTime = now; lastNow = now; }
        const dt = Math.min(0.05, (now - lastNow) / 1000);
        lastNow = now;
        const t = Math.max(0, Math.min(1, (now - startTime) / totalDuration));

        const moveT = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        const pt = curve.getPointAt(moveT);
        const tan = curve.getTangentAt(moveT);
        const tanAhead = curve.getTangentAt(Math.min(1, moveT + 0.045));

        const stepProgress = moveT * totalSteps;
        const curStepIdx = Math.min(totalSteps - 1, Math.floor(stepProgress));
        const curTile = stepTiles[curStepIdx];
        const localStepT = stepProgress - curStepIdx;

        if (curStepIdx !== lastSoundStep) {
          lastSoundStep = curStepIdx;
          playStepAudio(curStepIdx);
        }

        const obsAct = (!isFlyer && typeof getPassingObstacleAction === 'function')
          ? getPassingObstacleAction(pt, curTile)
          : null;
        const obsPulse = obsAct ? Math.sin(localStepT * Math.PI) : 0;

        const desiredYaw = Math.atan2(tan.x, tan.z);
        const aheadYaw = Math.atan2(tanAhead.x, tanAhead.z);
        const turnCurve = Math.atan2(Math.sin(aheadYaw - desiredYaw), Math.cos(aheadYaw - desiredYaw));
        const deltaYaw = Math.atan2(Math.sin(desiredYaw - curYaw), Math.cos(desiredYaw - curYaw));
        curYaw += deltaYaw * 0.30;

        const horizLen = Math.hypot(tan.x, tan.z) || 1;
        const slopePitch = THREE.MathUtils.clamp(Math.atan2(-tan.y, horizLen) * 0.72, -0.35, 0.35);
        const forward = new THREE.Vector3(Math.sin(curYaw), 0, Math.cos(curYaw)).normalize();
        const backward = forward.clone().negate();
        const right = new THREE.Vector3(Math.cos(curYaw), 0, -Math.sin(curYaw)).normalize();

        const env = Math.min(1, Math.min(t * 4.5, (1 - t) * 4.5));
        if (typeof updateChaseCamera === 'function') updateChaseCamera(player, forward);

        if (isVehicle) {
          const isDrifting = Math.abs(turnCurve) > 0.085 && env > 0.22;
          const targetDrift = isDrifting ? THREE.MathUtils.clamp(turnCurve * 1.85, -0.50, 0.50) : 0;
          driftAngle = THREE.MathUtils.lerp(driftAngle, targetDrift, 0.20);

          const hopY = obsAct === 'jump' ? obsPulse * 0.44 : 0;
          const slideSide = right.clone().multiplyScalar(-driftAngle * 0.18);
          const engineVib = Math.sin(now * 0.045) * 0.008 * env;

          wheels.forEach(w => { w.rotation.x += dt * (18 + env * 8); });
          player.mesh.position.set(pt.x + slideSide.x, pt.y + hopY + engineVib, pt.z + slideSide.z);
          player.mesh.rotation.set(slopePitch - env * 0.035, curYaw + driftAngle, THREE.MathUtils.clamp(-driftAngle * 0.34, -0.20, 0.20));
          player.mesh.scale.setScalar(baseScale);

          if (isDrifting && now - lastDriftSfx > 260) {
            lastDriftSfx = now;
            if (typeof sfx !== 'undefined') sfx.playSnowSlide();
          }
          if (now - lastTrail > (isDrifting ? 26 : 42)) {
            lastTrail = now;
            const rear = player.mesh.position.clone().add(new THREE.Vector3(0, 0.20, 0)).addScaledVector(backward, 0.50);
            const exhaustKind = (player.char.isHotWheels || player.char.isTransformer) ? 'fire' : 'nos';
            if (isDrifting) {
              spawnMoveTrail(rear.clone().addScaledVector(right, 0.26), backward, 'dust');
              spawnMoveTrail(rear.clone().addScaledVector(right, -0.26), backward, exhaustKind);
            } else {
              spawnMoveTrail(rear, backward, exhaustKind);
            }
          }
        } else if (isHeavy) {
          const stride = stepProgress * Math.PI * 2.0;
          const footBob = Math.abs(Math.sin(stride)) * 0.08 * env;
          const extraHop = obsAct === 'jump' ? obsPulse * 0.58 : 0;
          player.mesh.position.set(pt.x, pt.y + footBob + extraHop, pt.z);
          player.mesh.rotation.set(0.08 * env, curYaw, Math.sin(stride) * 0.055 * env);
          player.mesh.scale.setScalar(baseScale);

          if (ud.legL && ud.legR) { ud.legL.rotation.x = Math.sin(stride) * 0.58 * env; ud.legR.rotation.x = -Math.sin(stride) * 0.58 * env; }
          if (ud.armL && ud.armR) { ud.armL.rotation.x = -Math.sin(stride) * 0.44 * env; ud.armR.rotation.x = Math.sin(stride) * 0.44 * env; }
          if (now - lastTrail > 120) { lastTrail = now; spawnMoveTrail(pt.clone().add(new THREE.Vector3(0, 0.10, 0)), backward, 'dust'); }
        } else if (isNarutoRunner) {
          const stride = stepProgress * Math.PI * 2.6;
          const runBob = Math.abs(Math.sin(stride)) * 0.11 * env;
          const extraHop = obsAct === 'jump' ? obsPulse * 0.65 : 0;
          player.mesh.position.set(pt.x, pt.y + runBob + extraHop, pt.z);
          player.mesh.rotation.set(0.42 * env, curYaw, Math.sin(stride) * 0.04 * env);
          player.mesh.scale.setScalar(baseScale);

          if (ud.armL && ud.armR) { ud.armL.rotation.set(1.12 * env, 0, -0.16 * env); ud.armR.rotation.set(1.12 * env, 0, 0.16 * env); }
          if (ud.legL && ud.legR) { ud.legL.rotation.x = (-0.18 + Math.sin(stride) * 0.85) * env; ud.legR.rotation.x = (-0.18 - Math.sin(stride) * 0.85) * env; }
          if (ud.bandTail) ud.bandTail.rotation.x = (0.48 + Math.sin(stride * 2) * 0.16) * env;
          if (now - lastTrail > 85) { lastTrail = now; spawnMoveTrail(pt.clone().add(new THREE.Vector3(0, 0.12, 0)), backward, 'dust'); }
        } else if (isFlyer) {
          const cruiseH = isHoverboard ? 0.34 : 1.25;
          const flyH = (cruiseH + Math.sin(stepProgress * Math.PI * 1.4) * 0.12) * env;
          const flyPitch = isHoverboard ? 0.12 * env : ((player.char.id === 'ironman' || player.char.id === 'thor') ? 0.42 * env : 0.14 * env);
          const bankRoll = THREE.MathUtils.clamp(-deltaYaw * 1.4, -0.26, 0.26);
          player.mesh.position.set(pt.x, pt.y + flyH, pt.z);
          player.mesh.rotation.set(flyPitch, curYaw, bankRoll);
          player.mesh.scale.setScalar(baseScale);

          if (now - lastTrail > 65) {
            lastTrail = now;
            const kind = isHoverboard ? 'nos' : (player.char.id === 'ironman' ? 'repulsor' : (player.char.id === 'thor' ? 'thunder' : 'fire'));
            spawnMoveTrail(player.mesh.position.clone().add(new THREE.Vector3(0, 0.2, 0)), backward, kind);
          }
        } else if (isSpidey) {
          const jumpArc = Math.sin(localStepT * Math.PI) * 0.96 + (obsAct === 'jump' ? obsPulse * 0.50 : 0);
          player.mesh.position.set(pt.x, pt.y + jumpArc, pt.z);
          player.mesh.rotation.set(localStepT * Math.PI * 2, curYaw, 0);
          player.mesh.scale.setScalar(baseScale);
        } else if (isHulk) {
          const jumpArc = Math.sin(localStepT * Math.PI) * 0.88 + (obsAct === 'jump' ? obsPulse * 0.45 : 0);
          player.mesh.position.set(pt.x, pt.y + jumpArc, pt.z);
          player.mesh.rotation.set(jumpArc * 0.12, curYaw, 0);
          player.mesh.scale.setScalar(baseScale);
          if (localStepT > 0.86 && curStepIdx !== lastHulkStep) {
            lastHulkStep = curStepIdx;
            if (typeof sfx !== 'undefined') sfx.playHulkSmash();
            screenShake = Math.max(screenShake, 0.14);
            spawnShockwaveRing(pt, 0x4ade80, 1.7, 0.32);
            spawnBurstParticles(pt, 'gamma', 7);
          }
        } else if (isGugu) {
          const carve = Math.sin(stepProgress * Math.PI);
          const extraHop = obsAct === 'jump' ? obsPulse * 0.58 : 0;
          player.mesh.position.set(pt.x + right.x * carve * 0.12 * env, pt.y + 0.05 * env + extraHop, pt.z + right.z * carve * 0.12 * env);
          player.mesh.rotation.set(0.05 + slopePitch * 0.6, curYaw + carve * 0.18 * env, -carve * 0.18 * env);
          player.mesh.scale.setScalar(baseScale);
          if (now - lastTrail > 75) { lastTrail = now; spawnMoveTrail(pt.clone().add(new THREE.Vector3(0, 0.12, 0)), backward, 'dust'); }
        } else if (hasLegs) {
          const stride = stepProgress * Math.PI * 2.2;
          const footBob = Math.abs(Math.sin(stride)) * 0.13 * env;
          const extraHop = obsAct === 'jump' ? obsPulse * 0.62 : 0;
          player.mesh.position.set(pt.x, pt.y + footBob + extraHop, pt.z);
          player.mesh.rotation.set(0.11 * env, curYaw, Math.sin(stride) * 0.055 * env);
          player.mesh.scale.setScalar(baseScale);

          ud.legL.rotation.x = Math.sin(stride) * 0.72 * env;
          ud.legR.rotation.x = -Math.sin(stride) * 0.72 * env;
          if (ud.armL && ud.armR) { ud.armL.rotation.x = -Math.sin(stride) * 0.58 * env; ud.armR.rotation.x = Math.sin(stride) * 0.58 * env; }
          if (now - lastTrail > 95) { lastTrail = now; spawnMoveTrail(pt.clone().add(new THREE.Vector3(0, 0.12, 0)), backward, currentThemeId === 'salju' ? 'dust' : 'star'); }
        } else {
          const baseJump = Math.sin(localStepT * Math.PI) * 0.42;
          const extraJump = obsAct === 'jump' ? obsPulse * 0.56 : 0;
          player.mesh.position.set(pt.x, pt.y + baseJump + extraJump, pt.z);
          player.mesh.rotation.set(0.08 * env, curYaw, 0);
          const sy = 1 + Math.sin(localStepT * Math.PI) * 0.08;
          const sxz = 1 / Math.sqrt(sy);
          player.mesh.scale.set(baseScale * sxz, baseScale * sy, baseScale * sxz);
          if (now - lastTrail > 95) { lastTrail = now; spawnMoveTrail(pt.clone().add(new THREE.Vector3(0, 0.12, 0)), backward, 'star'); }
        }

        if (t < 1) requestAnimationFrame(step);
        else {
          player.mesh.position.copy(endPos);
          player.mesh.rotation.set(0, curYaw, 0);
          player.mesh.scale.setScalar(baseScale);
          if (isGugu && ud.snowboard) ud.snowboard.visible = false;
          resetLimbsNeutral(player.mesh);
          resolve();
        }
      }
      requestAnimationFrame(step);
    });
  };

  window.addEventListener('load', () => {
    setTimeout(() => {
      upgradeAllArenaDragons();
      requestAnimationFrame(dragonExtraAnimLoop);
    }, 380);
  });
})();
