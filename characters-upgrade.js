// =========================================================================
// CHARACTERS-UPGRADE.JS — SELEKSI KARAKTER 3D TERBAIK (HALUS & MIRIP ASLI)
// • Asli characters.js: Avengers, Naruto, SpongeBob, Cars Pixar, Hot Wheels
// • Upgrade Terpilih  : Naga HTTYD, Pokémon Anime, Hewan Bertangan/Kaki,
//                       GuGu Multi-Profesi, BoBoiBoy Kartun, Mecha & Dino
// • Fitur Tambahan    : 7 Skin Warna Cepat + 1 Loop 60fps Tunggal
// =========================================================================
(function applyCuratedCharactersUpgrade() {
  if (window.__UT3D_CURATED_CHARS_LOADED) return;
  window.__UT3D_CURATED_CHARS_LOADED = true;

  // -----------------------------------------------------------------------
  // 1. REGISTRASI 15 KARAKTER BARU (MECHA, BOBOIBOY, DINO/KAIJU)
  // -----------------------------------------------------------------------
  const NEW_PACK_CHARS = [
    // MECHA / TRANSFORMERS (Kendaraan -> Evolusi Robot!)
    { id: 'tf_optimus', emoji: '🚛', label: 'Prime Truck', defaultName: 'Optimus', evoLabel: 'Robot Prime Energon', bg: 'bg-red-600', cardClass: 'bg-red-50 border-red-200', turnBorder: 'border-red-500', primaryColor: 0xdc2626, accentColor: 0x2563eb, visorColor: 0x38bdf8, vehicleType: 'truck', isTransformer: true },
    { id: 'tf_bumblebee', emoji: '🐝', label: 'Bee Camaro', defaultName: 'Bumblebee', evoLabel: 'Robot Scout Plasma', bg: 'bg-amber-400', cardClass: 'bg-amber-50 border-amber-200', turnBorder: 'border-amber-400', primaryColor: 0xfacc15, accentColor: 0x1e293b, visorColor: 0x38bdf8, vehicleType: 'sport', isTransformer: true },
    { id: 'tf_megatron', emoji: '🛸', label: 'Mega Tank', defaultName: 'Megatron', evoLabel: 'Robot Panglima Fusion', bg: 'bg-slate-600', cardClass: 'bg-slate-100 border-slate-300', turnBorder: 'border-slate-500', primaryColor: 0x94a3b8, accentColor: 0x7e22ce, visorColor: 0xef4444, vehicleType: 'tank', isTransformer: true },
    { id: 'tf_drift', emoji: '🏎️', label: 'Drift GT', defaultName: 'Drift', evoLabel: 'Robot Samurai Kembar', bg: 'bg-blue-600', cardClass: 'bg-blue-50 border-blue-200', turnBorder: 'border-blue-500', primaryColor: 0x1d4ed8, accentColor: 0x0f172a, visorColor: 0x22d3ee, vehicleType: 'sport', isTransformer: true },
    { id: 'tf_grimlock', emoji: '🦾', label: 'Grim Baja', defaultName: 'Grimlock', evoLabel: 'Mecha Rex Api', bg: 'bg-yellow-600', cardClass: 'bg-yellow-50 border-yellow-300', turnBorder: 'border-yellow-500', primaryColor: 0xd97706, accentColor: 0x475569, visorColor: 0xf97316, vehicleType: 'tank', isTransformer: true },

    // BOBOIBOY 5 ELEMEN (Evolusi Kuasa Tahap 2!)
    { id: 'bbb_halilintar', emoji: '⚡', label: 'BoBoiBoy Petir', defaultName: 'Halilintar', evoLabel: 'BoBoiBoy Halilintar', bg: 'bg-rose-600', cardClass: 'bg-rose-50 border-rose-200', turnBorder: 'border-rose-500', primaryColor: 0xfacc15, evoColor: 0xdc2626, accentColor: 0x1e293b, elemColor: 0xef4444, elemType: 'lightning', isBoboiboy: true },
    { id: 'bbb_gempa', emoji: '🪨', label: 'BoBoiBoy Tanah', defaultName: 'Gempa', evoLabel: 'BoBoiBoy Gempa Golem', bg: 'bg-amber-700', cardClass: 'bg-amber-50 border-amber-300', turnBorder: 'border-amber-600', primaryColor: 0xb45309, evoColor: 0xd97706, accentColor: 0x292524, elemColor: 0xf59e0b, elemType: 'earth', isBoboiboy: true },
    { id: 'bbb_taufan', emoji: '🌪️', label: 'BoBoiBoy Angin', defaultName: 'Taufan', evoLabel: 'BoBoiBoy Taufan Hover', bg: 'bg-sky-500', cardClass: 'bg-sky-50 border-sky-200', turnBorder: 'border-sky-400', primaryColor: 0x38bdf8, evoColor: 0x0284c7, accentColor: 0x1e3a8a, elemColor: 0x38bdf8, elemType: 'wind', isBoboiboy: true },
    { id: 'bbb_blaze', emoji: '🔥', label: 'BoBoiBoy Api', defaultName: 'Blaze', evoLabel: 'BoBoiBoy Blaze Cakram', bg: 'bg-orange-500', cardClass: 'bg-orange-50 border-orange-200', turnBorder: 'border-orange-500', primaryColor: 0xf97316, evoColor: 0xea580c, accentColor: 0x450a0a, elemColor: 0xf97316, elemType: 'fire', isBoboiboy: true },
    { id: 'bbb_ais', emoji: '❄️', label: 'BoBoiBoy Air', defaultName: 'Ais', evoLabel: 'BoBoiBoy Ais Meriam', bg: 'bg-cyan-500', cardClass: 'bg-cyan-50 border-cyan-200', turnBorder: 'border-cyan-400', primaryColor: 0x22d3ee, evoColor: 0x06b6d4, accentColor: 0x1e3a8a, elemColor: 0x67e8f9, elemType: 'ice', isBoboiboy: true },

    // DINOSAURUS & KAIJU
    { id: 'dino_trex', emoji: '🦖', label: 'T-Rex Raja', defaultName: 'T-Rex', evoLabel: 'Cyber T-Rex Armor', bg: 'bg-emerald-600', cardClass: 'bg-emerald-50 border-emerald-200', turnBorder: 'border-emerald-500', primaryColor: 0x15803d, bellyColor: 0xbef264, accentColor: 0xfacc15, dinoKind: 'trex', isDino: true },
    { id: 'dino_godzilla', emoji: '🦎', label: 'Kaiju Zilla', defaultName: 'Godzilla', evoLabel: 'Burning Atomic Zilla', bg: 'bg-indigo-800', cardClass: 'bg-indigo-50 border-indigo-300', turnBorder: 'border-indigo-600', primaryColor: 0x334155, bellyColor: 0x475569, accentColor: 0x38bdf8, dinoKind: 'godzilla', isDino: true },
    { id: 'dino_tricera', emoji: '🦕', label: 'Triceratops', defaultName: 'Tricera', evoLabel: 'Tricera Tanduk Emas', bg: 'bg-orange-600', cardClass: 'bg-orange-50 border-orange-200', turnBorder: 'border-orange-500', primaryColor: 0xc2410c, bellyColor: 0xfed7aa, accentColor: 0xfef08a, dinoKind: 'tricera', isDino: true },
    { id: 'dino_raptor', emoji: '🐊', label: 'Blue Raptor', defaultName: 'Raptor', evoLabel: 'Alpha Neon Raptor', bg: 'bg-teal-600', cardClass: 'bg-teal-50 border-teal-200', turnBorder: 'border-teal-500', primaryColor: 0x0f766e, bellyColor: 0x99f6e4, accentColor: 0x38bdf8, dinoKind: 'raptor', isDino: true },
    { id: 'dino_kong', emoji: '🦍', label: 'King Kong', defaultName: 'Kong', evoLabel: 'Kong Kapak Petir', bg: 'bg-stone-700', cardClass: 'bg-stone-100 border-stone-300', turnBorder: 'border-stone-600', primaryColor: 0x44403c, bellyColor: 0x78716c, accentColor: 0x38bdf8, dinoKind: 'kong', isDino: true }
  ];

  const PACK_OFFSETS = { tf: -1, bbb: -1, dino: -1 };
  if (Array.isArray(CHARACTERS)) {
    const existingIds = new Set(CHARACTERS.map(c => c.id));
    NEW_PACK_CHARS.forEach(ch => {
      if (!existingIds.has(ch.id)) {
        CHARACTERS.push(ch);
        if (typeof DEFAULT_NAMES_SET !== 'undefined' && DEFAULT_NAMES_SET && DEFAULT_NAMES_SET.add) {
          DEFAULT_NAMES_SET.add(ch.defaultName);
        }
      }
    });
    PACK_OFFSETS.tf = CHARACTERS.findIndex(c => c.id === 'tf_optimus');
    PACK_OFFSETS.bbb = CHARACTERS.findIndex(c => c.id === 'bbb_halilintar');
    PACK_OFFSETS.dino = CHARACTERS.findIndex(c => c.id === 'dino_trex');
  }

  // -----------------------------------------------------------------------
  // 2. HELPER BERSAMA (SKIN WARNA, MATA ANIME, SAYAP, JUBAH, TEKSTUR)
  // -----------------------------------------------------------------------
  const SKIN_SWATCHES = [
    { hex: null,      label: 'Asli',  css: 'conic-gradient(#ef4444,#f59e0b,#22c55e,#3b82f6,#a855f7,#ef4444)' },
    { hex: 0xef4444,  label: 'Merah', css: '#ef4444' },
    { hex: 0x0ea5e9,  label: 'Biru',  css: '#0ea5e9' },
    { hex: 0xeab308,  label: 'Emas',  css: '#eab308' },
    { hex: 0x22c55e,  label: 'Hijau', css: '#22c55e' },
    { hex: 0x9333ea,  label: 'Ungu',  css: '#9333ea' },
    { hex: 0x1e293b,  label: 'Hitam', css: '#1e293b' }
  ];

  function getMabarSkinHex() {
    try { const v = localStorage.getItem('ut3d_mabar_skin'); return v ? Number(v) : null; } catch (e) { return null; }
  }
  function setMabarSkinHex(hex) {
    try {
      if (hex === null || hex === undefined) localStorage.removeItem('ut3d_mabar_skin');
      else localStorage.setItem('ut3d_mabar_skin', String(hex));
    } catch (e) {}
  }

  function applySkinToMesh(mesh, skinHex) {
    if (!mesh || skinHex === null || skinHex === undefined) return;
    const targetCol = new THREE.Color(skinHex);
    const tagged = [];
    mesh.traverse(o => { if (o.isMesh && o.userData && o.userData.skinPart) tagged.push(o); });

    if (tagged.length > 0) {
      tagged.forEach(o => {
        if (!o.material || !o.material.color) return;
        o.material = o.material.clone();
        o.material.color.copy(targetCol);
        o.material.needsUpdate = true;
      });
      return;
    }

    const hsl = {};
    mesh.traverse(o => {
      if (!o.isMesh || !o.material || !o.material.color || o.material.transparent) return;
      if (o.geometry && (o.geometry.type === 'RingGeometry' || o.geometry.type === 'CircleGeometry')) return;
      o.material.color.getHSL(hsl);
      const isNeutral = hsl.s < 0.22 || hsl.l < 0.14 || hsl.l > 0.88;
      const isSkinTone = hsl.h > 0.04 && hsl.h < 0.11 && hsl.l > 0.62 && hsl.s < 0.65;
      if (!isNeutral && !isSkinTone) {
        o.material = o.material.clone();
        o.material.color.lerp(targetCol, 0.86);
        o.material.needsUpdate = true;
      }
    });
  }

  function makeDizzyRing(yPos = 1.48) {
    const ring = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    const geo = new THREE.OctahedronGeometry(0.075, 0);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const s = new THREE.Mesh(geo, mat);
      s.position.set(Math.cos(a) * 0.34, 0, Math.sin(a) * 0.34);
      ring.add(s);
    }
    ring.position.y = yPos;
    ring.visible = false;
    return ring;
  }

  function makeAnimeEye(irisHex, radius = 0.050, hasSlitPupil = false) {
    const g = new THREE.Group();
    const base = new THREE.Mesh(
      new THREE.SphereGeometry(radius, 12, 12),
      new THREE.MeshStandardMaterial({
        color: irisHex,
        emissive: hasSlitPupil ? irisHex : 0x000000,
        emissiveIntensity: hasSlitPupil ? 0.45 : 0,
        roughness: 0.15
      })
    );
    base.scale.set(1.0, 1.08, 0.65);
    g.add(base);

    const pupil = hasSlitPupil
      ? new THREE.Mesh(new THREE.BoxGeometry(radius * 0.34, radius * 1.35, radius * 0.4), new THREE.MeshBasicMaterial({ color: 0x050505 }))
      : new THREE.Mesh(new THREE.SphereGeometry(radius * 0.56, 10, 10), new THREE.MeshBasicMaterial({ color: 0x0f172a }));
    pupil.position.z = radius * 0.36;
    g.add(pupil);

    const glint1 = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.28, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    glint1.position.set(radius * 0.28, radius * 0.32, radius * 0.58);
    const glint2 = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.14, 6, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    glint2.position.set(-radius * 0.22, -radius * 0.22, radius * 0.55);
    g.add(glint1, glint2);
    return g;
  }

  function makeBatWing(sideSign, wingMat, boneMat, span = 1.0, isRounded = false) {
    const pivot = new THREE.Group();
    const s = span;
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.032 * s, 0.044 * s, 0.42 * s, 8), boneMat);
    arm.rotation.z = sideSign * (Math.PI / 2 - 0.32);
    arm.position.set(sideSign * 0.20 * s, 0.08 * s, 0.02);
    pivot.add(arm);

    const elbow = new THREE.Vector3(sideSign * 0.38 * s, 0.15 * s, 0.06 * s);
    const tips = isRounded
      ? [
          new THREE.Vector3(sideSign * 0.92 * s, 0.22 * s, -0.08 * s),
          new THREE.Vector3(sideSign * 0.78 * s, 0.06 * s, -0.44 * s),
          new THREE.Vector3(sideSign * 0.42 * s, -0.04 * s, -0.54 * s)
        ]
      : [
          new THREE.Vector3(sideSign * 1.02 * s, 0.26 * s, -0.10 * s),
          new THREE.Vector3(sideSign * 0.82 * s, 0.05 * s, -0.52 * s),
          new THREE.Vector3(sideSign * 0.42 * s, -0.06 * s, -0.62 * s)
        ];

    tips.forEach(tip => {
      const dir = new THREE.Vector3().subVectors(tip, elbow);
      const bone = new THREE.Mesh(new THREE.CylinderGeometry(0.012 * s, 0.024 * s, dir.length(), 6), boneMat);
      bone.position.copy(elbow).addScaledVector(dir, 0.5);
      bone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
      pivot.add(bone);
    });

    const rFront = new THREE.Vector3(0, 0, 0.02);
    const rBack = new THREE.Vector3(sideSign * 0.06 * s, -0.05 * s, -0.36 * s);
    const verts = new Float32Array([
      rFront.x, rFront.y, rFront.z,  elbow.x, elbow.y, elbow.z,    tips[0].x, tips[0].y, tips[0].z,
      elbow.x, elbow.y, elbow.z,     tips[1].x, tips[1].y, tips[1].z, tips[0].x, tips[0].y, tips[0].z,
      elbow.x, elbow.y, elbow.z,     tips[2].x, tips[2].y, tips[2].z, tips[1].x, tips[1].y, tips[1].z,
      rFront.x, rFront.y, rFront.z,  rBack.x, rBack.y, rBack.z,    elbow.x, elbow.y, elbow.z,
      rBack.x, rBack.y, rBack.z,     tips[2].x, tips[2].y, tips[2].z, elbow.x, elbow.y, elbow.z
    ]);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
    geo.computeVertexNormals();
    pivot.add(new THREE.Mesh(geo, wingMat));
    return pivot;
  }

  function addHeroCape(parent, yTop, zBack, colorHex, trimHex) {
    const pivot = new THREE.Group();
    pivot.position.set(0, yTop, zBack);
    const cloth = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.54, 0.028),
      new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.52, side: THREE.DoubleSide })
    );
    cloth.position.set(0, -0.27, -0.04); cloth.rotation.x = 0.16;
    pivot.add(cloth);
    if (trimHex !== undefined) {
      const trim = new THREE.Mesh(
        new THREE.BoxGeometry(0.44, 0.052, 0.034),
        new THREE.MeshStandardMaterial({ color: trimHex, roughness: 0.28, metalness: 0.45 })
      );
      trim.position.set(0, -0.52, -0.085); trim.rotation.x = 0.16;
      pivot.add(trim);
    }
    parent.add(pivot);
    return pivot;
  }

  let _medCrossTex = null;
  function getMedCrossTex() {
    if (_medCrossTex) return _medCrossTex;
    const c = document.createElement('canvas'); c.width = 96; c.height = 96;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, 96, 96);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(34, 15, 28, 66);
    ctx.fillRect(15, 34, 66, 28);
    _medCrossTex = new THREE.CanvasTexture(c);
    return _medCrossTex;
  }

  // -----------------------------------------------------------------------
  // 3. BUILDER: MECHA / TRANSFORMERS (KENDARAAN -> EVOLUSI ROBOT!)
  // -----------------------------------------------------------------------
  function buildTransformerMesh(char, isEvolved, envMap) {
    const g = new THREE.Group();
    const pMat = new THREE.MeshStandardMaterial({ color: char.primaryColor, roughness: 0.24, metalness: 0.45, envMap });
    const aMat = new THREE.MeshStandardMaterial({ color: char.accentColor, roughness: 0.35, metalness: 0.35, envMap });
    const metalMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.25, metalness: 0.7, envMap });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7 });
    const glowMat = new THREE.MeshStandardMaterial({ color: char.visorColor, emissive: char.visorColor, emissiveIntensity: 0.85, roughness: 0.1 });

    if (!isEvolved) {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.26, 0.96), pMat);
      body.position.set(0, 0.24, 0); body.userData.skinPart = true;
      g.add(body);

      if (char.vehicleType === 'truck') {
        const cab = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.34, 0.44), pMat);
        cab.position.set(0, 0.50, 0.16); cab.userData.skinPart = true;
        const wind = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.16, 0.04), glowMat);
        wind.position.set(0, 0.54, 0.38);
        const trailer = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.14, 0.38), aMat);
        trailer.position.set(0, 0.40, -0.26);
        [-0.29, 0.29].forEach(px => {
          const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.42, 8), metalMat);
          pipe.position.set(px, 0.56, -0.02); g.add(pipe);
        });
        g.add(cab, wind, trailer);
      } else if (char.vehicleType === 'tank') {
        const turret = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.24, 0.48), pMat);
        turret.position.set(0, 0.46, -0.02); turret.userData.skinPart = true;
        const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.62, 10), aMat);
        barrel.rotation.x = Math.PI / 2; barrel.position.set(0, 0.48, 0.42);
        const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.08, 10), glowMat);
        tip.rotation.x = Math.PI / 2; tip.position.set(0, 0.48, 0.72);
        g.add(turret, barrel, tip);
      } else {
        const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.20, 0.48), aMat);
        cabin.position.set(0, 0.43, -0.04);
        const wind = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.14, 0.18), glowMat);
        wind.position.set(0, 0.44, 0.14); wind.rotation.x = -0.35;
        const spoiler = new THREE.Mesh(new THREE.BoxGeometry(0.60, 0.05, 0.14), aMat);
        spoiler.position.set(0, 0.48, -0.42);
        g.add(cabin, wind, spoiler);
      }

      const wGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.12, 14);
      wGeo.rotateZ(Math.PI / 2);
      [[-0.32, 0.28], [0.32, 0.28], [-0.32, -0.28], [0.32, -0.28]].forEach(([wx, wz]) => {
        const w = new THREE.Mesh(wGeo, darkMat);
        w.position.set(wx, 0.15, wz); g.add(w);
      });
      [-0.20, 0.20].forEach(lx => {
        const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 0.04), glowMat);
        lamp.position.set(lx, 0.25, 0.49); g.add(lamp);
      });
    } else {
      const legL = new THREE.Group(); legL.position.set(-0.16, 0.48, 0);
      const legR = new THREE.Group(); legR.position.set( 0.16, 0.48, 0);
      [legL, legR].forEach(lg => {
        const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 0.20), metalMat); thigh.position.y = -0.10;
        const shin = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.24), aMat); shin.position.y = -0.32;
        const foot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.10, 0.34), pMat);
        foot.position.set(0, -0.44, 0.05); foot.userData.skinPart = true;
        lg.add(thigh, shin, foot);
      });
      g.add(legL, legR);

      const waist = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.16, 0.28), metalMat); waist.position.y = 0.56;
      const chest = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.40, 0.36), pMat); chest.position.y = 0.84; chest.userData.skinPart = true;
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), glowMat); core.position.set(0, 0.85, 0.19);
      const pack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.32, 0.18), aMat); pack.position.set(0, 0.86, -0.24);
      g.add(waist, chest, core, pack);

      const armL = new THREE.Group(); armL.position.set(-0.38, 0.94, 0);
      const armR = new THREE.Group(); armR.position.set( 0.38, 0.94, 0);
      [armL, armR].forEach((ar, idx) => {
        const pauldron = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.26), pMat); pauldron.userData.skinPart = true;
        const forearm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.34, 0.18), metalMat); forearm.position.y = -0.24;
        ar.add(pauldron, forearm);
        if (idx === 1) {
          const blade = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.56), glowMat);
          blade.position.set(0, -0.36, 0.26); ar.add(blade);
        }
      });
      g.add(armL, armR);

      const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.30, 0.30), aMat); head.position.y = 1.20;
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.04), glowMat); visor.position.set(0, 1.22, 0.15);
      const crest = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.26), pMat); crest.position.set(0, 1.37, 0); crest.userData.skinPart = true;
      [-0.17, 0.17].forEach(ax => {
        const ant = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.20, 0.06), metalMat);
        ant.position.set(ax, 1.32, 0); g.add(ant);
      });
      g.add(head, visor, crest);

      g.userData.armL = armL; g.userData.armR = armR;
      g.userData.legL = legL; g.userData.legR = legR;
    }

    if (typeof addPedestal === 'function') addPedestal(g, char.primaryColor, 0.46);
    const dizzy = makeDizzyRing(isEvolved ? 1.58 : 0.92);
    g.add(dizzy); g.userData.dizzyRing = dizzy;
    return g;
  }

  // -----------------------------------------------------------------------
  // 4. BUILDER: DINOSAURUS & KAIJU
  // -----------------------------------------------------------------------
  function buildDinoMesh(char, isEvolved, envMap) {
    const g = new THREE.Group();
    const pMat = new THREE.MeshStandardMaterial({ color: char.primaryColor, roughness: 0.42, metalness: isEvolved ? 0.28 : 0.08, envMap });
    const bMat = new THREE.MeshStandardMaterial({ color: char.bellyColor, roughness: 0.55 });
    const accMat = new THREE.MeshStandardMaterial({
      color: isEvolved && char.dinoKind === 'godzilla' ? 0xf97316 : char.accentColor,
      emissive: isEvolved ? (char.dinoKind === 'godzilla' ? 0xf97316 : char.accentColor) : 0x000000,
      emissiveIntensity: isEvolved ? 0.65 : 0, roughness: 0.25
    });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const pupilMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 });

    const isKong = char.dinoKind === 'kong';
    const isTricera = char.dinoKind === 'tricera';

    const legL = new THREE.Group(); legL.position.set(-0.18, 0.36, 0);
    const legR = new THREE.Group(); legR.position.set( 0.18, 0.36, 0);
    [legL, legR].forEach(lg => {
      const l = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.36, 0.22), pMat); l.position.y = -0.16; l.userData.skinPart = true;
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.10, 0.30), pMat); foot.position.set(0, -0.31, 0.06); foot.userData.skinPart = true;
      lg.add(l, foot);
    });
    g.add(legL, legR);

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.50, isKong ? 0.56 : 0.48, isTricera ? 0.72 : 0.50), pMat);
    body.position.set(0, 0.60, 0); body.userData.skinPart = true;
    const belly = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.38, 0.12), bMat);
    belly.position.set(0, 0.58, isTricera ? 0.32 : 0.22);
    g.add(body, belly);

    if (!isKong) {
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.68, 10), pMat);
      tail.rotation.x = -Math.PI * 0.42; tail.position.set(0, 0.46, -0.46); tail.userData.skinPart = true;
      g.add(tail);
    }

    if (char.dinoKind === 'godzilla' || isEvolved) {
      for (let i = 0; i < 4; i++) {
        const fin = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22 - i * 0.02, 5), accMat);
        fin.rotation.x = -0.5; fin.position.set(0, 0.92 - i * 0.15, -0.24 - i * 0.12); g.add(fin);
      }
    }

    const armL = new THREE.Group(); armL.position.set(-0.30, 0.72, 0.10);
    const armR = new THREE.Group(); armR.position.set( 0.30, 0.72, 0.10);
    [armL, armR].forEach((ar, idx) => {
      const aLen = isKong ? 0.44 : 0.22;
      const aMesh = new THREE.Mesh(new THREE.BoxGeometry(isKong ? 0.18 : 0.11, aLen, isKong ? 0.18 : 0.14), pMat);
      aMesh.position.set(0, -aLen * 0.45, 0.06); aMesh.userData.skinPart = true;
      ar.add(aMesh);
      if (isKong && isEvolved && idx === 1) {
        const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.62, 8), bMat);
        handle.rotation.x = Math.PI / 2; handle.position.set(0, -0.34, 0.24);
        const axeHead = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.22), accMat);
        axeHead.position.set(0, -0.34, 0.50);
        ar.add(handle, axeHead);
      }
    });
    g.add(armL, armR);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.34, isKong ? 0.34 : 0.54), pMat);
    head.position.set(0, isTricera ? 0.86 : 1.04, isTricera ? 0.32 : 0.14); head.userData.skinPart = true;
    g.add(head);

    [-0.14, 0.14].forEach(ex => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), eyeMat);
      eye.position.set(ex, head.position.y + 0.06, head.position.z + 0.16);
      const pup = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 6), pupilMat);
      pup.position.set(ex, head.position.y + 0.06, eye.position.z + 0.04);
      g.add(eye, pup);
    });

    if (isTricera) {
      const frill = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.08, 12), pMat);
      frill.rotation.x = Math.PI / 2.4; frill.position.set(0, 1.02, 0.14); frill.userData.skinPart = true;
      const hornMat = isEvolved ? accMat : whiteMat;
      [[-0.14, 1.02, 0.50], [0.14, 1.02, 0.50], [0, 0.90, 0.62]].forEach(([hx, hy, hz]) => {
        const h = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.28, 8), hornMat);
        h.rotation.x = Math.PI / 2.2; h.position.set(hx, hy, hz); g.add(h);
      });
      g.add(frill);
    } else if (!isKong) {
      [-0.12, 0, 0.12].forEach(tx => {
        const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.09, 6), whiteMat);
        tooth.rotation.x = Math.PI; tooth.position.set(tx, head.position.y - 0.16, head.position.z + 0.24); g.add(tooth);
      });
      if (isEvolved) {
        const visor = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.08, 0.16), accMat);
        visor.position.set(0, head.position.y + 0.06, head.position.z + 0.14); g.add(visor);
      }
    }

    if (typeof addPedestal === 'function') addPedestal(g, char.primaryColor, 0.46);
    const dizzy = makeDizzyRing(1.44);
    g.add(dizzy); g.userData.dizzyRing = dizzy;
    g.userData.armL = armL; g.userData.armR = armR;
    g.userData.legL = legL; g.userData.legR = legR;
    return g;
  }

  // -----------------------------------------------------------------------
  // 5. BUILDER: NAGA 3D ALA HOW TO TRAIN YOUR DRAGON
  // -----------------------------------------------------------------------
  function detectHTTYDType(char) {
    const txt = `${char.id || ''} ${char.label || ''} ${char.defaultName || ''} ${char.evoLabel || ''}`.toLowerCase();
    if (/tooth|night|hitam|gelap|bayang|shadow|black|fury/.test(txt) && !/light|putih|white|salju|es/.test(txt)) return 'toothless';
    if (/light|putih|white|salju|es|ice|frost|pearl|mutiara/.test(txt)) return 'lightfury';
    if (/nadder|storm|biru|blue|angin|wind|petir|thunder|sky|cyan/.test(txt)) return 'nadder';
    if (/gronckle|meat|batu|tanah|hijau|green|earth|emerald|zamrud/.test(txt)) return 'gronckle';
    if (/nightmare|hook|merah|api|fire|red|lava|inferno|crimson/.test(txt)) return 'nightmare';
    const dragons = Array.isArray(CHARACTERS) ? CHARACTERS.filter(c => c && c.isDragon) : [];
    const dIdx = dragons.findIndex(c => c.id === char.id);
    return ['toothless', 'lightfury', 'nadder', 'nightmare', 'gronckle'][Math.max(0, dIdx) % 5];
  }

  function buildHTTYDDragonMesh(char, isEvolved, envMap) {
    const type = detectHTTYDType(char);
    const g = new THREE.Group();
    const palettes = {
      toothless: { main: 0x111827, sub: 0x1e293b, wing: 0x0f172a, belly: 0x1f2937, eye: 0x4ade80, alpha: 0x38bdf8, span: 1.05 },
      lightfury: { main: 0xf8fafc, sub: 0xe0f2fe, wing: 0xf1f5f9, belly: 0xfce7f3, eye: 0x38bdf8, alpha: 0xc084fc, span: 1.02 },
      nadder:    { main: 0x0284c7, sub: 0xfacc15, wing: 0x0ea5e9, belly: 0xfef08a, eye: 0xfacc15, alpha: 0xf97316, span: 1.00 },
      nightmare: { main: 0xb91c1c, sub: 0x7f1d1d, wing: 0xea580c, belly: 0xfbbf24, eye: 0xfef08a, alpha: 0xf97316, span: 1.08 },
      gronckle:  { main: 0x92400e, sub: 0x78350f, wing: 0xb45309, belly: 0xfde68a, eye: 0xfacc15, alpha: 0xf97316, span: 0.56 }
    };
    const pal = palettes[type] || palettes.toothless;
    const isGronckle = type === 'gronckle', isLight = type === 'lightfury', isNadder = type === 'nadder';

    const mainMat = new THREE.MeshStandardMaterial({ color: pal.main, roughness: isLight ? 0.16 : 0.30, metalness: isLight ? 0.18 : 0.22, envMap });
    const subMat = new THREE.MeshStandardMaterial({ color: pal.sub, roughness: 0.38, metalness: 0.20, envMap });
    const bellyMat = new THREE.MeshStandardMaterial({ color: pal.belly, roughness: 0.42 });
    const wingMat = new THREE.MeshStandardMaterial({
      color: pal.wing, emissive: isEvolved ? pal.alpha : 0x000000, emissiveIntensity: isEvolved ? 0.22 : 0,
      roughness: isLight ? 0.22 : 0.42, side: THREE.DoubleSide, transparent: true, opacity: 0.92
    });
    const alphaGlowMat = new THREE.MeshStandardMaterial({ color: pal.alpha, emissive: pal.alpha, emissiveIntensity: isEvolved ? 1.15 : 0.1, roughness: 0.12 });
    const hornMat = new THREE.MeshStandardMaterial({ color: isNadder ? 0xfacc15 : 0x1e293b, roughness: 0.3 });

    const bodyPivot = new THREE.Group();
    bodyPivot.position.y = 0.04;
    g.add(bodyPivot);

    const torso = new THREE.Mesh(new THREE.SphereGeometry(isGronckle ? 0.36 : 0.26, 16, 14), mainMat);
    torso.scale.set(isGronckle ? 1.12 : 0.96, isGronckle ? 0.95 : 0.78, isGronckle ? 1.25 : 1.62);
    torso.position.set(0, 0.46, 0); torso.userData.skinPart = true;
    const belly = new THREE.Mesh(new THREE.SphereGeometry(isGronckle ? 0.30 : 0.20, 12, 10), bellyMat);
    belly.scale.set(0.95, 0.65, 1.45); belly.position.set(0, 0.34, 0.04);
    bodyPivot.add(torso, belly);

    const ridgeCount = isGronckle ? 4 : 6;
    for (let i = 0; i < ridgeCount; i++) {
      const rMesh = isGronckle
        ? new THREE.Mesh(new THREE.SphereGeometry(0.085 - i * 0.008, 8, 8), isEvolved ? alphaGlowMat : subMat)
        : new THREE.Mesh(new THREE.BoxGeometry(0.045, isEvolved ? 0.13 : 0.08, 0.09), isEvolved ? alphaGlowMat : subMat);
      rMesh.position.set(0, (isGronckle ? 0.76 : 0.65) - i * 0.015, 0.22 - i * 0.12);
      bodyPivot.add(rMesh);
    }

    const headPivot = new THREE.Group();
    headPivot.position.set(0, isGronckle ? 0.62 : 0.68, isGronckle ? 0.34 : 0.36);
    bodyPivot.add(headPivot);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, isGronckle ? 0.22 : 0.36, 12), mainMat);
    neck.rotation.x = isNadder ? 0.22 : 0.52; neck.position.set(0, -0.06, -0.08); neck.userData.skinPart = true;
    const skull = new THREE.Mesh(new THREE.SphereGeometry(isGronckle ? 0.24 : 0.21, 16, 14), mainMat);
    skull.scale.set(type === 'toothless' || isLight ? 1.24 : 1.0, 0.84, 1.18); skull.position.set(0, 0.08, 0.08); skull.userData.skinPart = true;
    const snout = new THREE.Mesh(new THREE.SphereGeometry(isNadder ? 0.11 : 0.145, 12, 10), mainMat);
    snout.scale.set(type === 'toothless' || isLight ? 1.25 : 0.92, 0.68, isNadder ? 1.45 : 1.15); snout.position.set(0, 0.03, 0.24); snout.userData.skinPart = true;
    headPivot.add(neck, skull, snout);

    [-0.06, 0.06].forEach(nx => {
      const nos = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), isEvolved ? alphaGlowMat : new THREE.MeshBasicMaterial({ color: 0x050505 }));
      nos.position.set(nx, 0.06, 0.37); headPivot.add(nos);
    });
    [-0.125, 0.125].forEach(ex => {
      const eye = makeAnimeEye(pal.eye, (type === 'toothless' || isLight) ? 0.066 : 0.056, type !== 'gronckle');
      eye.position.set(ex, 0.11, 0.23); eye.rotation.y = ex < 0 ? -0.35 : 0.35; headPivot.add(eye);
    });

    if (type === 'toothless') {
      [
        { x: 0.16, y: 0.20, z: -0.06, len: 0.32, r: 0.048, rz: -0.32, rx: -1.10 },
        { x: 0.21, y: 0.13, z: -0.04, len: 0.22, r: 0.036, rz: -0.58, rx: -1.15 },
        { x: 0.23, y: 0.06, z: -0.01, len: 0.16, r: 0.028, rz: -0.82, rx: -1.20 },
        { x: 0.21, y: -0.01, z: 0.04, len: 0.12, r: 0.022, rz: -1.05, rx: -1.25 }
      ].forEach(e => [-1, 1].forEach(side => {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(e.r, e.len, 8), mainMat);
        ear.position.set(side * e.x, e.y, e.z); ear.rotation.set(e.rx, 0, side * e.rz); ear.userData.skinPart = true;
        headPivot.add(ear);
      }));
    } else if (isLight) {
      [-1, 1].forEach(side => {
        const ear = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), mainMat);
        ear.scale.set(0.55, 0.35, 2.2); ear.position.set(side * 0.17, 0.16, -0.09); ear.rotation.set(0.28, side * 0.35, side * -0.25); ear.userData.skinPart = true;
        const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), subMat);
        cheek.scale.set(0.45, 0.35, 1.5); cheek.position.set(side * 0.21, 0.05, -0.04);
        headPivot.add(ear, cheek);
      });
    } else if (isNadder) {
      const noseHorn = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.20, 7), hornMat);
      noseHorn.position.set(0, 0.14, 0.33); noseHorn.rotation.x = 0.28; headPivot.add(noseHorn);
      for (let i = -3; i <= 3; i++) {
        const sp = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.26 - Math.abs(i) * 0.025, 6), hornMat);
        sp.position.set(i * 0.062, 0.21 - Math.abs(i) * 0.02, -0.08); sp.rotation.set(-0.95, 0, -i * 0.24);
        headPivot.add(sp);
      }
    } else if (type === 'nightmare') {
      [[-0.14, 0.24, -0.08, 0.38], [0.14, 0.24, -0.08, 0.38], [-0.19, 0.12, -0.04, 0.26], [0.19, 0.12, -0.04, 0.26]].forEach(([hx, hy, hz, hlen]) => {
        const h = new THREE.Mesh(new THREE.ConeGeometry(0.042, hlen, 8), hornMat);
        h.position.set(hx, hy, hz); h.rotation.set(-1.12, 0, hx < 0 ? 0.3 : -0.3); headPivot.add(h);
      });
    } else if (isGronckle) {
      const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.11, 0.24), bellyMat);
      jaw.position.set(0, -0.06, 0.22); headPivot.add(jaw);
      [-0.14, 0.14].forEach(hx => {
        const nub = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.045, 0.12, 8), hornMat);
        nub.position.set(hx, 0.22, -0.02); nub.rotation.z = hx < 0 ? 0.45 : -0.45; headPivot.add(nub);
      });
    }

    const wingL = makeBatWing(-1, wingMat, mainMat, pal.span, isLight || isGronckle);
    wingL.position.set(-0.20, 0.56, 0.08);
    const wingR = makeBatWing(1, wingMat, mainMat, pal.span, isLight || isGronckle);
    wingR.position.set( 0.20, 0.56, 0.08);
    bodyPivot.add(wingL, wingR);

    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.42, -0.36);
    bodyPivot.add(tailPivot);

    const segs = isGronckle ? 3 : 5;
    for (let i = 0; i < segs; i++) {
      const r = Math.max(0.045, 0.14 - i * 0.021);
      const seg = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), mainMat);
      seg.scale.set(0.95, 0.85, 1.55); seg.position.set(0, -i * 0.015, -i * 0.16); seg.userData.skinPart = true;
      tailPivot.add(seg);
    }

    const tailEndZ = -segs * 0.16;
    if (type === 'toothless') {
      const finGeo = new THREE.SphereGeometry(0.14, 10, 8); finGeo.scale(1.15, 0.14, 1.45);
      const finRight = new THREE.Mesh(finGeo, mainMat); finRight.position.set(0.11, -0.05, tailEndZ - 0.02); finRight.rotation.y = -0.22;
      const prostheticMat = new THREE.MeshStandardMaterial({
        color: isEvolved ? 0x38bdf8 : 0xdc2626, emissive: isEvolved ? 0x0284c7 : 0x7f1d1d,
        emissiveIntensity: isEvolved ? 0.55 : 0.25, roughness: 0.35
      });
      const finLeft = new THREE.Mesh(finGeo, prostheticMat); finLeft.position.set(-0.11, -0.05, tailEndZ - 0.02); finLeft.rotation.y = 0.22;
      const emblem = new THREE.Mesh(new THREE.CircleGeometry(0.045, 10), new THREE.MeshBasicMaterial({ color: 0xfef08a, side: THREE.DoubleSide }));
      emblem.rotation.x = -Math.PI / 2; emblem.position.set(-0.11, -0.025, tailEndZ - 0.02);
      tailPivot.add(finRight, finLeft, emblem);
    } else if (isLight) {
      const finGeo = new THREE.SphereGeometry(0.13, 10, 8); finGeo.scale(1.05, 0.14, 1.35);
      [-1, 1].forEach(side => {
        const f = new THREE.Mesh(finGeo, isEvolved ? alphaGlowMat : mainMat);
        f.position.set(side * 0.09, -0.05, tailEndZ - 0.02); f.rotation.y = -side * 0.28; tailPivot.add(f);
      });
    } else if (isGronckle) {
      const club = new THREE.Mesh(new THREE.DodecahedronGeometry(0.15, 0), subMat);
      club.position.set(0, -0.02, tailEndZ - 0.04); tailPivot.add(club);
    } else {
      const tipFin = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.26, 4), isEvolved ? alphaGlowMat : subMat);
      tipFin.rotation.x = -Math.PI / 2; tipFin.position.set(0, -0.05, tailEndZ - 0.08); tailPivot.add(tipFin);
    }

    const legCoords = isNadder
      ? [[-0.18, 0.28, -0.02], [0.18, 0.28, -0.02]]
      : [[-0.19, 0.28, 0.22], [0.19, 0.28, 0.22], [-0.20, 0.28, -0.20], [0.20, 0.28, -0.20]];
    const legRefs = [];
    legCoords.forEach(([lx, ly, lz]) => {
      const leg = new THREE.Group(); leg.position.set(lx, ly, lz);
      const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.055, 0.26, 8), mainMat);
      upper.position.y = -0.10; upper.userData.skinPart = true;
      const paw = new THREE.Mesh(new THREE.SphereGeometry(0.072, 8, 8), mainMat);
      paw.scale.set(1.0, 0.62, 1.35); paw.position.set(0, -0.22, 0.03); paw.userData.skinPart = true;
      leg.add(upper, paw); bodyPivot.add(leg); legRefs.push(leg);
    });

    if (typeof addPedestal === 'function') addPedestal(g, isEvolved ? pal.alpha : pal.main, 0.45);
    const dizzy = makeDizzyRing(1.25); g.add(dizzy);

    g.userData.dizzyRing = dizzy;
    g.userData._animType = 'httyd_dragon';
    g.userData._bodyPivot = bodyPivot;
    g.userData._wingL = wingL; g.userData._wingR = wingR;
    g.userData._tail = tailPivot; g.userData._head = headPivot;
    g.userData._isFastWing = isGronckle;
    g.userData.legL = legRefs[0] || null; g.userData.legR = legRefs[1] || null;
    return g;
  }

  // -----------------------------------------------------------------------
  // 6. BUILDER: POKEMON 3D ANIME (BERTANGAN, BERKAKI, API EKOR & SAYAP)
  // -----------------------------------------------------------------------
  function detectPokemonSpecies(char) {
    const txt = `${char.id || ''} ${char.label || ''} ${char.defaultName || ''} ${char.evoLabel || ''}`.toLowerCase();
    if (/pika|raichu/.test(txt)) return 'pikachu';
    if (/char|lizard|api|fire/.test(txt)) return 'charmander';
    if (/bulba|venu|ivy|daun|grass/.test(txt)) return 'bulbasaur';
    if (/squirt|blast|wartort|air|water|kura/.test(txt)) return 'squirtle';
    if (/eevee|evee|sylveon|umbreon/.test(txt)) return 'eevee';
    const pokes = Array.isArray(CHARACTERS) ? CHARACTERS.filter(c => c && c.isPokemon) : [];
    const idx = pokes.findIndex(c => c.id === char.id);
    return ['pikachu', 'charmander', 'bulbasaur', 'squirtle', 'eevee'][Math.max(0, idx) % 5];
  }

  function buildAnimePokemonMesh(char, isEvolved, envMap) {
    const sp = detectPokemonSpecies(char);
    const g = new THREE.Group();
    const bodyPivot = new THREE.Group();
    g.add(bodyPivot);
    const blackMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.45 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 });

    if (sp === 'pikachu') {
      const furHex = isEvolved ? 0xf59e0b : 0xfacc15;
      const furMat = new THREE.MeshStandardMaterial({ color: furHex, roughness: 0.34, envMap });
      const brownMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.5 });
      const cheekMat = new THREE.MeshStandardMaterial({ color: isEvolved ? 0xfef08a : 0xef4444, emissive: isEvolved ? 0xfacc15 : 0xdc2626, emissiveIntensity: isEvolved ? 0.65 : 0.25 });

      const torso = new THREE.Mesh(new THREE.SphereGeometry(0.27, 16, 14), furMat);
      torso.scale.set(1.0, 1.18, 0.96); torso.position.set(0, 0.44, 0); torso.userData.skinPart = true;
      bodyPivot.add(torso);
      if (isEvolved) {
        const belly = new THREE.Mesh(new THREE.SphereGeometry(0.20, 12, 10), new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.45 }));
        belly.scale.set(0.95, 1.05, 0.65); belly.position.set(0, 0.42, 0.16); bodyPivot.add(belly);
      }
      [0.48, 0.34].forEach(sy => {
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.055, 0.06), brownMat);
        stripe.position.set(0, sy, -0.23); bodyPivot.add(stripe);
      });

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.25, 18, 16), furMat);
      head.scale.set(1.08, 0.96, 1.02); head.position.set(0, 0.84, 0.03); head.userData.skinPart = true;
      const nose = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.032, 3), blackMat);
      nose.rotation.x = Math.PI / 2; nose.position.set(0, 0.83, 0.285);
      bodyPivot.add(head, nose);

      [-0.10, 0.10].forEach(ex => {
        const eye = makeAnimeEye(0x0f172a, 0.048, false); eye.position.set(ex, 0.87, 0.245); bodyPivot.add(eye);
      });
      [-0.17, 0.17].forEach(cx => {
        const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 10), cheekMat);
        cheek.scale.set(1.0, 0.92, 0.45); cheek.position.set(cx, 0.78, 0.22); bodyPivot.add(cheek);
      });

      const earL = new THREE.Group(); earL.position.set(-0.15, 1.02, 0.0);
      const earR = new THREE.Group(); earR.position.set( 0.15, 1.02, 0.0);
      [earL, earR].forEach((er, idx) => {
        const baseE = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.058, 0.26, 10), isEvolved ? brownMat : furMat);
        baseE.position.y = 0.12; if (!isEvolved) baseE.userData.skinPart = true;
        const tipE = new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.14, 10), isEvolved ? furMat : blackMat);
        tipE.position.y = 0.31; er.add(baseE, tipE);
        er.rotation.z = idx === 0 ? 0.42 : -0.58;
        bodyPivot.add(er);
      });

      const legL = new THREE.Group(); legL.position.set(-0.12, 0.16, 0.02);
      const legR = new THREE.Group(); legR.position.set( 0.12, 0.16, 0.02);
      [legL, legR].forEach(lg => {
        const foot = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), isEvolved ? brownMat : furMat);
        foot.scale.set(0.85, 0.6, 1.55); foot.position.set(0, -0.07, 0.05); lg.add(foot); bodyPivot.add(lg);
      });
      const armL = new THREE.Group(); armL.position.set(-0.22, 0.56, 0.10);
      const armR = new THREE.Group(); armR.position.set( 0.22, 0.56, 0.10);
      [armL, armR].forEach((ar, idx) => {
        const armM = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.036, 0.18, 8), furMat);
        armM.position.set(0, -0.07, 0.05); armM.rotation.x = -0.65; armM.rotation.z = idx === 0 ? 0.35 : -0.35;
        ar.add(armM); bodyPivot.add(ar);
      });

      const tailPivot = new THREE.Group(); tailPivot.position.set(0, 0.30, -0.24);
      const t1 = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.18, 0.09), brownMat); t1.position.set(0, 0.06, -0.06); t1.rotation.x = -0.55;
      const t2 = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.22, 0.12), furMat); t2.position.set(0, 0.20, -0.15); t2.rotation.x = 0.45;
      const t3 = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.34, 0.20), isEvolved ? new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 0.7 }) : furMat);
      t3.position.set(0, 0.40, -0.26); t3.rotation.x = -0.55;
      tailPivot.add(t1, t2, t3); bodyPivot.add(tailPivot);

      g.userData.armL = armL; g.userData.armR = armR; g.userData.legL = legL; g.userData.legR = legR;
      g.userData._tail = tailPivot; g.userData._earL = earL; g.userData._earR = earR;
      if (typeof addPedestal === 'function') addPedestal(g, furHex, 0.40);
    } else if (sp === 'charmander') {
      const orangeMat = new THREE.MeshStandardMaterial({ color: isEvolved ? 0xea580c : 0xf97316, roughness: 0.32, envMap });
      const creamMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.45 });
      const tealWingMat = new THREE.MeshStandardMaterial({ color: 0x0d9488, roughness: 0.38, side: THREE.DoubleSide });
      const sc = isEvolved ? 1.12 : 1.0;

      const torso = new THREE.Mesh(new THREE.SphereGeometry(0.27 * sc, 16, 14), orangeMat);
      torso.scale.set(1.0, 1.24, 1.02); torso.position.set(0, 0.48 * sc, 0); torso.userData.skinPart = true;
      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.22 * sc, 12, 10), creamMat);
      belly.scale.set(0.95, 1.15, 0.65); belly.position.set(0, 0.45 * sc, 0.14 * sc);
      bodyPivot.add(torso, belly);

      const head = new THREE.Group(); head.position.set(0, isEvolved ? 0.98 : 0.86, 0.08);
      if (isEvolved) {
        const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.15, 0.28, 10), orangeMat);
        neck.position.set(0, -0.14, -0.02); head.add(neck);
      }
      const skull = new THREE.Mesh(new THREE.SphereGeometry(isEvolved ? 0.20 : 0.23, 16, 14), orangeMat);
      skull.scale.set(1.0, 0.92, 1.12); skull.userData.skinPart = true;
      const snout = new THREE.Mesh(new THREE.SphereGeometry(isEvolved ? 0.13 : 0.14, 12, 10), orangeMat);
      snout.scale.set(1.05, 0.72, 1.35); snout.position.set(0, -0.04, 0.18); snout.userData.skinPart = true;
      head.add(skull, snout);

      [-0.10, 0.10].forEach(ex => {
        const eye = makeAnimeEye(0x0d9488, 0.048, isEvolved);
        eye.position.set(ex, 0.05, 0.19); eye.rotation.y = ex < 0 ? -0.25 : 0.25; head.add(eye);
      });

      if (isEvolved) {
        [-0.11, 0.11].forEach(hx => {
          const horn = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.30, 8), orangeMat);
          horn.position.set(hx, 0.18, -0.12); horn.rotation.set(-1.05, 0, hx < 0 ? 0.22 : -0.22); head.add(horn);
        });
        const wL = makeBatWing(-1, tealWingMat, orangeMat, 0.96, false); wL.position.set(-0.22, 0.68, -0.08);
        const wR = makeBatWing(1, tealWingMat, orangeMat, 0.96, false); wR.position.set( 0.22, 0.68, -0.08);
        bodyPivot.add(wL, wR); g.userData._wingL = wL; g.userData._wingR = wR;
      }
      bodyPivot.add(head);

      const armL = new THREE.Group(); armL.position.set(-0.25, 0.60, 0.08);
      const armR = new THREE.Group(); armR.position.set( 0.25, 0.60, 0.08);
      [armL, armR].forEach(ar => {
        const aM = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.22, 8), orangeMat);
        aM.position.set(0, -0.08, 0.06); aM.rotation.x = -0.5; ar.add(aM); bodyPivot.add(ar);
      });
      const legL = new THREE.Group(); legL.position.set(-0.14, 0.24, 0);
      const legR = new THREE.Group(); legR.position.set( 0.14, 0.24, 0);
      [legL, legR].forEach(lg => {
        const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.20, 8), orangeMat); thigh.position.y = -0.09;
        const foot = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), orangeMat); foot.scale.set(1, 0.6, 1.45); foot.position.set(0, -0.18, 0.04);
        lg.add(thigh, foot); bodyPivot.add(lg);
      });

      const tailPivot = new THREE.Group(); tailPivot.position.set(0, 0.28, -0.22);
      for (let i = 0; i < 4; i++) {
        const ts = new THREE.Mesh(new THREE.SphereGeometry(0.095 - i * 0.016, 8, 8), orangeMat);
        ts.position.set(0, i * 0.055, -i * 0.12); tailPivot.add(ts);
      }
      const flameGroup = new THREE.Group(); flameGroup.position.set(0, 0.26, -0.42);
      const fOut = new THREE.Mesh(new THREE.ConeGeometry(isEvolved ? 0.12 : 0.085, isEvolved ? 0.34 : 0.24, 8), new THREE.MeshBasicMaterial({ color: 0xf97316 })); fOut.position.y = 0.10;
      const fIn = new THREE.Mesh(new THREE.ConeGeometry(isEvolved ? 0.065 : 0.045, isEvolved ? 0.22 : 0.15, 8), new THREE.MeshBasicMaterial({ color: 0xfef08a })); fIn.position.y = 0.08;
      flameGroup.add(fOut, fIn); tailPivot.add(flameGroup); bodyPivot.add(tailPivot);

      g.userData.armL = armL; g.userData.armR = armR; g.userData.legL = legL; g.userData.legR = legR;
      g.userData._tail = tailPivot; g.userData._flame = flameGroup;
      if (typeof addPedestal === 'function') addPedestal(g, 0xf97316, 0.42);
    } else if (sp === 'bulbasaur') {
      const tealMat = new THREE.MeshStandardMaterial({ color: 0x2dd4bf, roughness: 0.38, envMap });
      const spotMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.45 });
      const bulbMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.35 });
      const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.65 });
      const petalMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.35 });

      const body = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 14), tealMat);
      body.scale.set(1.12, 0.78, 1.32); body.position.set(0, 0.36, -0.02); body.userData.skinPart = true;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 14), tealMat);
      head.scale.set(1.22, 0.82, 1.05); head.position.set(0, 0.48, 0.32); head.userData.skinPart = true;
      bodyPivot.add(body, head);

      [[-0.24, 0.38, 0.12], [0.24, 0.42, -0.08], [-0.18, 0.46, -0.22]].forEach(([sx, sy, sz]) => {
        const spM = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), spotMat); spM.position.set(sx, sy, sz); bodyPivot.add(spM);
      });
      [-0.18, 0.18].forEach(ex => {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.16, 6), tealMat);
        ear.position.set(ex, 0.66, 0.24); ear.rotation.z = ex < 0 ? 0.32 : -0.32; bodyPivot.add(ear);
      });
      [-0.12, 0.12].forEach(ex => {
        const eye = makeAnimeEye(0xdc2626, 0.052, false); eye.position.set(ex, 0.50, 0.54); bodyPivot.add(eye);
      });

      if (!isEvolved) {
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 12), bulbMat); bulb.scale.set(1.05, 0.92, 1.15); bulb.position.set(0, 0.68, -0.10);
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.28, 10), bulbMat); tip.position.set(0, 0.94, -0.14); tip.rotation.x = -0.25;
        bodyPivot.add(bulb, tip);
      } else {
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.14, 0.34, 10), trunkMat); trunk.position.set(0, 0.72, -0.10); bodyPivot.add(trunk);
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.035, 0.42), bulbMat);
          leaf.position.set(Math.sin(a) * 0.28, 0.64, -0.10 + Math.cos(a) * 0.28); leaf.rotation.y = a; leaf.rotation.x = 0.28; bodyPivot.add(leaf);
        }
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2;
          const petal = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), petalMat);
          petal.scale.set(1.1, 0.24, 1.45); petal.position.set(Math.sin(a) * 0.22, 0.90, -0.10 + Math.cos(a) * 0.22); petal.rotation.y = a;
          const dot = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 6), whiteMat);
          dot.position.set(Math.sin(a) * 0.25, 0.935, -0.10 + Math.cos(a) * 0.25); bodyPivot.add(petal, dot);
        }
        const center = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), new THREE.MeshStandardMaterial({ color: 0xfacc15 }));
        center.position.set(0, 0.92, -0.10); bodyPivot.add(center);
      }

      const legs = [];
      [[-0.22, 0.22, 0.20], [0.22, 0.22, 0.20], [-0.22, 0.22, -0.22], [0.22, 0.22, -0.22]].forEach(([lx, ly, lz]) => {
        const lg = new THREE.Group(); lg.position.set(lx, ly, lz);
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.08, 0.22, 8), tealMat); p.position.y = -0.10;
        lg.add(p); bodyPivot.add(lg); legs.push(lg);
      });
      g.userData.legL = legs[0]; g.userData.legR = legs[1];
      if (typeof addPedestal === 'function') addPedestal(g, 0x16a34a, 0.44);
    } else if (sp === 'squirtle') {
      const blueHex = isEvolved ? 0x2563eb : 0x38bdf8;
      const blueMat = new THREE.MeshStandardMaterial({ color: blueHex, roughness: 0.30, envMap });
      const shellMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.40 });
      const bellyMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.45 });
      const steelMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.22, metalness: 0.78 });

      const torso = new THREE.Mesh(new THREE.SphereGeometry(isEvolved ? 0.34 : 0.27, 16, 14), bellyMat);
      torso.scale.set(1.0, 1.15, 0.92); torso.position.set(0, 0.46, 0.05);
      const shell = new THREE.Mesh(new THREE.SphereGeometry(isEvolved ? 0.36 : 0.29, 16, 14), shellMat);
      shell.scale.set(1.04, 1.20, 0.78); shell.position.set(0, 0.48, -0.09);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(isEvolved ? 0.33 : 0.26, 0.036, 8, 22), whiteMat); rim.position.set(0, 0.48, 0.02);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 14), blueMat); head.position.set(0, isEvolved ? 0.92 : 0.84, 0.08); head.userData.skinPart = true;
      bodyPivot.add(torso, shell, rim, head);

      [-0.09, 0.09].forEach(ex => {
        const eye = makeAnimeEye(0x991b1b, 0.048, false); eye.position.set(ex, head.position.y + 0.02, 0.28); bodyPivot.add(eye);
      });
      if (isEvolved) {
        [-0.22, 0.22].forEach(cx => {
          const cannon = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.085, 0.42, 12), steelMat);
          cannon.rotation.x = Math.PI / 3.2; cannon.position.set(cx, 0.88, -0.04);
          const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.06, 10), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
          nozzle.rotation.x = Math.PI / 3.2; nozzle.position.set(cx, 0.98, 0.14); bodyPivot.add(cannon, nozzle);
        });
      }

      const armL = new THREE.Group(); armL.position.set(-0.26, 0.58, 0.08);
      const armR = new THREE.Group(); armR.position.set( 0.26, 0.58, 0.08);
      [armL, armR].forEach(ar => {
        const a = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.048, 0.22, 8), blueMat);
        a.position.set(0, -0.08, 0.05); a.rotation.x = -0.45; ar.add(a); bodyPivot.add(ar);
      });
      const legL = new THREE.Group(); legL.position.set(-0.14, 0.22, 0.02);
      const legR = new THREE.Group(); legR.position.set( 0.14, 0.22, 0.02);
      [legL, legR].forEach(lg => {
        const l = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.068, 0.20, 8), blueMat); l.position.y = -0.09; lg.add(l); bodyPivot.add(lg);
      });

      const tailPivot = new THREE.Group(); tailPivot.position.set(0, 0.26, -0.26);
      const curl = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.055, 8, 16, Math.PI * 1.65), blueMat);
      curl.rotation.y = Math.PI / 2; curl.position.set(0, 0.08, -0.10);
      tailPivot.add(curl); bodyPivot.add(tailPivot);

      g.userData.armL = armL; g.userData.armR = armR; g.userData.legL = legL; g.userData.legR = legR;
      g.userData._tail = tailPivot;
      if (typeof addPedestal === 'function') addPedestal(g, blueHex, 0.42);
    } else {
      const mainHex = isEvolved ? 0xf472b6 : (char.primaryColor || 0xb45309);
      const mainMat = new THREE.MeshStandardMaterial({ color: mainHex, roughness: 0.36, envMap });
      const creamMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.5 });

      const torso = new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 14), mainMat);
      torso.scale.set(1.06, 1.0, 1.25); torso.position.set(0, 0.40, 0); torso.userData.skinPart = true;
      const ruff = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.09, 10, 18), creamMat);
      ruff.rotation.x = Math.PI / 2; ruff.position.set(0, 0.54, 0.16);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 14), mainMat);
      head.position.set(0, 0.72, 0.20); head.userData.skinPart = true;
      bodyPivot.add(torso, ruff, head);

      [-0.09, 0.09].forEach(ex => {
        const eye = makeAnimeEye(isEvolved ? 0x0284c7 : 0x78350f, 0.048, false); eye.position.set(ex, 0.74, 0.40); bodyPivot.add(eye);
      });
      [-0.14, 0.14].forEach(ex => {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.34, 8), mainMat);
        ear.position.set(ex, 0.98, 0.14); ear.rotation.z = ex < 0 ? 0.42 : -0.42; bodyPivot.add(ear);
      });
      const tailPivot = new THREE.Group(); tailPivot.position.set(0, 0.42, -0.26);
      const tailBody = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 10), mainMat);
      tailBody.scale.set(0.8, 1.35, 0.9); tailBody.position.set(0, 0.12, -0.10); tailBody.rotation.x = -0.45;
      const tailTip = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.22, 8), creamMat);
      tailTip.position.set(0, 0.28, -0.18); tailTip.rotation.x = -0.35;
      tailPivot.add(tailBody, tailTip); bodyPivot.add(tailPivot);

      const legL = new THREE.Group(); legL.position.set(-0.14, 0.20, 0.10);
      const legR = new THREE.Group(); legR.position.set( 0.14, 0.20, 0.10);
      [legL, legR].forEach(lg => {
        const l = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.055, 0.20, 8), mainMat); l.position.y = -0.09; lg.add(l); bodyPivot.add(lg);
      });
      g.userData.legL = legL; g.userData.legR = legR; g.userData._tail = tailPivot;
      if (typeof addPedestal === 'function') addPedestal(g, mainHex, 0.42);
    }

    const dizzy = makeDizzyRing(1.36); g.add(dizzy);
    g.userData.dizzyRing = dizzy;
    g.userData._animType = 'anime_pokemon';
    g.userData._bodyPivot = bodyPivot;
    return g;
  }

  // -----------------------------------------------------------------------
  // 7. BUILDER: BOBOIBOY KARTUN (JAM KUASA, HELAI PUTIH & SENJATA KUASA)
  // -----------------------------------------------------------------------
  function buildCartoonBoboiboyMesh(char, isEvolved, envMap) {
    const g = new THREE.Group();
    const bodyPivot = new THREE.Group();
    g.add(bodyPivot);

    const el = char.elemType || 'lightning';
    const styles = {
      lightning: { jacket: isEvolved ? 0x111827 : 0xfacc15, trim: 0xdc2626, cap: isEvolved ? 0x111827 : 0xfacc15, visor: 0xdc2626, eye: 0xdc2626, glow: 0xef4444, backCap: isEvolved },
      earth:     { jacket: isEvolved ? 0x78350f : 0xb45309, trim: 0xf59e0b, cap: 0x78350f, visor: 0xf59e0b, eye: 0xd97706, glow: 0xf59e0b, backCap: false },
      wind:      { jacket: isEvolved ? 0x0284c7 : 0x38bdf8, trim: 0xe0f2fe, cap: 0x0284c7, visor: 0x38bdf8, eye: 0x0284c7, glow: 0x38bdf8, backCap: false },
      fire:      { jacket: isEvolved ? 0xea580c : 0xf97316, trim: 0xfacc15, cap: 0xea580c, visor: 0x1e293b, eye: 0xf97316, glow: 0xf97316, backCap: true },
      ice:       { jacket: isEvolved ? 0x0891b2 : 0x22d3ee, trim: 0xf8fafc, cap: 0x06b6d4, visor: 0x1e3a8a, eye: 0x06b6d4, glow: 0x67e8f9, backCap: false }
    };
    const st = styles[el] || styles.lightning;

    const jacketMat = new THREE.MeshStandardMaterial({ color: st.jacket, roughness: 0.32, metalness: 0.14, envMap });
    const trimMat = new THREE.MeshStandardMaterial({ color: st.trim, roughness: 0.35, envMap });
    const capMat = new THREE.MeshStandardMaterial({ color: st.cap, roughness: 0.30, envMap });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x3b2314, roughness: 0.6 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xfde2c4, roughness: 0.45 });
    const glowMat = new THREE.MeshStandardMaterial({ color: st.glow, emissive: st.glow, emissiveIntensity: 0.85, roughness: 0.12 });

    const legL = new THREE.Group(); legL.position.set(-0.11, 0.37, 0);
    const legR = new THREE.Group(); legR.position.set( 0.11, 0.37, 0);
    [legL, legR].forEach(lg => {
      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.064, 0.24, 10), darkMat); thigh.position.y = -0.11;
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.095, 0.24), jacketMat); shoe.position.set(0, -0.27, 0.04); shoe.userData.skinPart = true;
      const sole = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.032, 0.255), whiteMat); sole.position.set(0, -0.32, 0.04);
      lg.add(thigh, shoe, sole); bodyPivot.add(lg);
    });

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.20, 0.39, 14), jacketMat); torso.position.y = 0.57; torso.userData.skinPart = true;
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.045, 8, 16), trimMat); collar.rotation.x = Math.PI / 2; collar.position.y = 0.76;
    const zipLine = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.38, 0.39), trimMat); zipLine.position.y = 0.57;
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.205, 0.055, 14), darkMat); belt.position.y = 0.40;
    const chestEmblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.058, 0), glowMat); chestEmblem.position.set(0, 0.62, 0.195);
    bodyPivot.add(torso, collar, zipLine, belt, chestEmblem);

    const armL = new THREE.Group(); armL.position.set(-0.24, 0.71, 0);
    const armR = new THREE.Group(); armR.position.set( 0.24, 0.71, 0);
    let spinWeapon = null;

    [armL, armR].forEach((ar, idx) => {
      const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), jacketMat); shoulder.userData.skinPart = true;
      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.052, 0.24, 10), el === 'fire' ? darkMat : jacketMat); sleeve.position.y = -0.12;
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.064, 10, 10), isEvolved ? darkMat : skinMat); hand.position.y = -0.25;
      ar.add(shoulder, sleeve, hand);

      if (idx === 0) {
        const band = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.055, 10), darkMat); band.position.y = -0.19;
        const watchDial = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), glowMat); watchDial.position.set(-0.048, -0.19, 0.03);
        ar.add(band, watchDial);
      }

      if (isEvolved) {
        if (el === 'lightning') {
          const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.16, 8), darkMat); hilt.rotation.x = Math.PI / 2; hilt.position.set(0, -0.26, 0.06);
          const blade = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.065, 0.56), glowMat); blade.position.set(0, -0.26, 0.36);
          ar.add(hilt, blade);
        } else if (el === 'earth') {
          const golemFist = new THREE.Mesh(new THREE.DodecahedronGeometry(0.135, 0), trimMat); golemFist.position.set(0, -0.27, 0.04);
          const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), glowMat); core.position.set(0, -0.27, 0.14);
          ar.add(golemFist, core);
        } else if (el === 'fire' && idx === 1) {
          const chakram = new THREE.Group(); chakram.position.set(0.06, -0.26, 0.16);
          const ring = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.032, 8, 18), glowMat);
          for (let k = 0; k < 4; k++) {
            const a = (k / 4) * Math.PI * 2;
            const sp = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.12, 5), trimMat);
            sp.position.set(Math.cos(a) * 0.19, Math.sin(a) * 0.19, 0); sp.rotation.z = a - Math.PI / 2; chakram.add(sp);
          }
          chakram.add(ring); ar.add(chakram); spinWeapon = chakram;
        } else if (el === 'ice' && idx === 1) {
          const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.095, 0.38, 10), glowMat); barrel.rotation.x = Math.PI / 2; barrel.position.set(0, -0.25, 0.20);
          const ring = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.022, 6, 14), whiteMat); ring.position.set(0, -0.25, 0.34);
          ar.add(barrel, ring);
        }
      }
      bodyPivot.add(ar);
    });

    let hoverboard = null;
    if (isEvolved && el === 'wind') {
      hoverboard = new THREE.Group();
      const board = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.055, 0.88), capMat);
      const glowTrim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.025, 8, 22), glowMat); glowTrim.rotation.x = Math.PI / 2; glowTrim.position.y = -0.04;
      hoverboard.add(board, glowTrim); hoverboard.position.set(0, 0.06, 0.02); bodyPivot.add(hoverboard);
    }

    const headPivot = new THREE.Group(); headPivot.position.set(0, 0.99, 0); bodyPivot.add(headPivot);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.245, 18, 16), skinMat); head.scale.set(1.02, 1.0, 0.98); headPivot.add(head);

    [-0.088, 0.088].forEach(ex => {
      const eye = makeAnimeEye(st.eye, 0.048, false); eye.position.set(ex, -0.01, 0.22);
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.022, 0.02), hairMat); brow.position.set(ex, 0.062, 0.225); brow.rotation.z = ex < 0 ? -0.14 : 0.14;
      headPivot.add(eye, brow);
    });

    const hairBack = new THREE.Mesh(new THREE.SphereGeometry(0.252, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.65), hairMat); hairBack.rotation.x = -0.35;
    const whiteStreak = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.15, 6), whiteMat); whiteStreak.position.set(-0.08, 0.10, 0.22); whiteStreak.rotation.set(0.55, 0, 0.35);
    const brownLock = new THREE.Mesh(new THREE.ConeGeometry(0.040, 0.14, 6), hairMat); brownLock.position.set(0.06, 0.11, 0.22); brownLock.rotation.set(0.50, 0, -0.25);
    headPivot.add(hairBack, whiteStreak, brownLock);

    const capGroup = new THREE.Group(); capGroup.position.set(0, 0.08, 0); capGroup.rotation.z = -0.12;
    if (st.backCap) capGroup.rotation.y = Math.PI;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.268, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), capMat); dome.userData.skinPart = true;
    const capBand = new THREE.Mesh(new THREE.TorusGeometry(0.262, 0.022, 8, 24), trimMat); capBand.rotation.x = Math.PI / 2; capBand.position.y = 0.015;
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.036, 0.25), new THREE.MeshStandardMaterial({ color: st.visor, roughness: 0.35 })); visor.position.set(0, 0.005, 0.24); visor.rotation.x = 0.12;
    capGroup.add(dome, capBand, visor);
    for (let i = 0; i < 3; i++) {
      const crest = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.12, 5), trimMat);
      crest.position.set(0, 0.28 - i * 0.03, 0.06 - i * 0.11); crest.rotation.x = -0.38; capGroup.add(crest);
    }
    const capLogo = new THREE.Mesh(new THREE.OctahedronGeometry(0.062, 0), glowMat);
    capLogo.scale.set(1.0, 1.2, 0.45); capLogo.position.set(0, 0.13, st.backCap ? -0.26 : 0.26);
    capGroup.add(capLogo); headPivot.add(capGroup);

    if (typeof addPedestal === 'function') addPedestal(g, st.glow, 0.42);
    const dizzy = makeDizzyRing(1.50); g.add(dizzy);

    g.userData.dizzyRing = dizzy;
    g.userData._animType = 'boboiboy_cartoon';
    g.userData._bodyPivot = bodyPivot; g.userData._head = headPivot;
    g.userData._spinWeapon = spinWeapon; g.userData._hoverboard = hoverboard;
    g.userData.armL = armL; g.userData.armR = armR; g.userData.legL = legL; g.userData.legR = legR;
    return g;
  }

  // -----------------------------------------------------------------------
  // 8. BUILDER: HEWAN LUCU LENGKAP (BERTANGAN, BERKAKI & EKOR GOYANG)
  // -----------------------------------------------------------------------
  function detectAnimalSpecies(char) {
    const txt = `${char.id || ''} ${char.label || ''} ${char.defaultName || ''} ${char.emoji || ''}`.toLowerCase();
    if (/kucing|cat|kiko|meong|🐱/.test(txt)) return 'cat';
    if (/kelinci|rabbit|lulu|bunny|🐰/.test(txt)) return 'rabbit';
    if (/panda|🐼/.test(txt)) return 'panda';
    if (/beruang|bear|bobi|🐻/.test(txt)) return 'bear';
    if (/rubah|fox|🦊/.test(txt)) return 'fox';
    if (/bebek|pipo|duck|🐤|🦆/.test(txt)) return 'duck';
    if (/dino|dodo/.test(txt)) return 'frog';
    return 'bear';
  }

  function buildCuteAnimalMesh(char, isEvolved, envMap) {
    const sp = detectAnimalSpecies(char);
    const g = new THREE.Group();
    const bodyPivot = new THREE.Group();
    g.add(bodyPivot);

    const palettes = {
      cat:    { main: 0xfb923c, belly: 0xffedd5, sec: 0xc2410c, nose: 0xf472b6 },
      rabbit: { main: 0xf472b6, belly: 0xfce7f3, sec: 0xec4899, nose: 0xf43f5e },
      panda:  { main: 0xf8fafc, belly: 0xf8fafc, sec: 0x111827, nose: 0x111827 },
      bear:   { main: 0xb45309, belly: 0xfde68a, sec: 0x78350f, nose: 0x1e293b },
      fox:    { main: 0xea580c, belly: 0xffffff, sec: 0x1e293b, nose: 0x111827 },
      frog:   { main: 0x22c55e, belly: 0xd9f99d, sec: 0x15803d, nose: 0x14532d },
      duck:   { main: 0xfacc15, belly: 0xfef9c3, sec: 0xf97316, nose: 0xf97316 }
    };
    const pal = palettes[sp] || palettes.bear;
    const isPanda = sp === 'panda', isDuck = sp === 'duck';

    const mainMat = new THREE.MeshStandardMaterial({ color: pal.main, roughness: 0.36, envMap });
    const bellyMat = new THREE.MeshStandardMaterial({ color: pal.belly, roughness: 0.44 });
    const secMat = new THREE.MeshStandardMaterial({ color: pal.sec, roughness: 0.42 });
    const noseMat = new THREE.MeshStandardMaterial({ color: pal.nose, roughness: 0.30 });
    const pinkMat = new THREE.MeshStandardMaterial({ color: 0xf9a8d4, roughness: 0.44 });
    const limbMat = (isPanda || sp === 'fox') ? secMat : mainMat;

    const legL = new THREE.Group(); legL.position.set(-0.13, 0.34, 0.02);
    const legR = new THREE.Group(); legR.position.set( 0.13, 0.34, 0.02);
    [legL, legR].forEach(lg => {
      const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.068, 0.22, 10), limbMat); upper.position.y = -0.10;
      if (!isPanda) upper.userData.skinPart = true;
      const foot = new THREE.Mesh(new THREE.SphereGeometry(0.088, 10, 8), (isDuck || sp === 'frog') ? secMat : limbMat);
      foot.scale.set(0.95, 0.56, 1.48); foot.position.set(0, -0.23, 0.05);
      lg.add(upper, foot); bodyPivot.add(lg);
    });

    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.27, 16, 14), mainMat);
    torso.scale.set(1.02, 1.14, 0.96); torso.position.set(0, 0.54, 0); torso.userData.skinPart = true;
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 12), bellyMat);
    belly.scale.set(0.95, 1.08, 0.56); belly.position.set(0, 0.52, 0.15);
    bodyPivot.add(torso, belly);
    if (isPanda) {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.13, 14), secMat); band.position.y = 0.69; bodyPivot.add(band);
    }

    const armL = new THREE.Group(); armL.position.set(-0.27, 0.66, 0.02);
    const armR = new THREE.Group(); armR.position.set( 0.27, 0.66, 0.02);
    [armL, armR].forEach((ar, idx) => {
      const s = idx === 0 ? -1 : 1;
      if (isDuck) {
        const wing = new THREE.Mesh(new THREE.SphereGeometry(0.10, 10, 8), mainMat);
        wing.scale.set(0.42, 1.45, 0.85); wing.position.set(s * 0.02, -0.12, 0); wing.rotation.z = s * -0.22; wing.userData.skinPart = true;
        ar.add(wing);
      } else {
        const armSeg = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.056, 0.24, 10), limbMat); armSeg.position.y = -0.11;
        if (!isPanda) armSeg.userData.skinPart = true;
        const paw = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 10), limbMat); paw.position.y = -0.24;
        const pad = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), pinkMat); pad.position.set(0, -0.24, 0.052);
        ar.add(armSeg, paw, pad);
      }
      bodyPivot.add(ar);
    });

    const tailPivot = new THREE.Group(); tailPivot.position.set(0, 0.39, -0.24);
    if (sp === 'rabbit' || sp === 'bear' || sp === 'panda') {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 10), isPanda ? secMat : bellyMat);
      puff.position.set(0, 0.02, -0.06); tailPivot.add(puff);
    } else if (sp === 'fox') {
      const tBody = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), mainMat); tBody.scale.set(0.75, 1.35, 0.90); tBody.position.set(0, 0.12, -0.12); tBody.rotation.x = -0.55;
      const tTip = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.18, 8), bellyMat); tTip.position.set(0, 0.26, -0.21); tTip.rotation.x = -0.45;
      tailPivot.add(tBody, tTip);
    } else if (sp !== 'frog') {
      const tailStick = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.042, 0.34, 8), mainMat);
      tailStick.position.set(0, 0.12, -0.14); tailStick.rotation.x = -0.75; tailPivot.add(tailStick);
    }
    bodyPivot.add(tailPivot);

    const headPivot = new THREE.Group(); headPivot.position.set(0, 0.99, 0.02); bodyPivot.add(headPivot);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.265, 18, 16), mainMat);
    head.scale.set(1.06, 0.98, 1.0); head.userData.skinPart = true; headPivot.add(head);

    [-0.105, 0.105].forEach(ex => {
      if (isPanda) {
        const patch = new THREE.Mesh(new THREE.SphereGeometry(0.088, 10, 10), secMat);
        patch.scale.set(1.15, 0.95, 0.35); patch.position.set(ex, 0.03, 0.235); patch.rotation.z = ex < 0 ? 0.22 : -0.22; headPivot.add(patch);
      }
      const eye = makeAnimeEye(0x0f172a, 0.048, false); eye.position.set(ex, 0.03, 0.245); headPivot.add(eye);
      const blush = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), pinkMat);
      blush.scale.set(1.1, 0.65, 0.35); blush.position.set(ex * 1.65, -0.05, 0.215); headPivot.add(blush);
    });

    if (isDuck) {
      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.18, 8), noseMat);
      beak.rotation.x = Math.PI / 2; beak.scale.set(1.2, 1.0, 0.62); beak.position.set(0, -0.04, 0.30); headPivot.add(beak);
    } else {
      const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), bellyMat);
      muzzle.scale.set(1.18, 0.82, 0.85); muzzle.position.set(0, -0.06, 0.23);
      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.044, 8, 8), noseMat);
      nose.scale.set(1.2, 0.8, 0.8); nose.position.set(0, -0.025, 0.305);
      headPivot.add(muzzle, nose);
    }

    if (sp === 'rabbit') {
      [-0.12, 0.12].forEach((ex, i) => {
        const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.055, 0.34, 10), mainMat);
        ear.position.set(ex, 0.34, 0); ear.rotation.z = i === 0 ? 0.16 : -0.18;
        const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.24, 8), pinkMat); inner.position.set(0, 0, 0.028);
        ear.add(inner); headPivot.add(ear);
      });
    } else if (sp === 'cat' || sp === 'fox') {
      [-0.17, 0.17].forEach((ex, i) => {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.20, 6), mainMat);
        ear.position.set(ex, 0.25, 0.02); ear.rotation.z = i === 0 ? 0.32 : -0.32; headPivot.add(ear);
      });
    } else if (!isDuck) {
      [-0.20, 0.20].forEach(ex => {
        const ear = new THREE.Mesh(new THREE.SphereGeometry(0.092, 10, 10), isPanda ? secMat : mainMat);
        ear.scale.set(1.0, 1.0, 0.55); ear.position.set(ex, 0.21, 0);
        const inner = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), isPanda ? secMat : pinkMat); inner.position.z = 0.035;
        ear.add(inner); headPivot.add(ear);
      });
    }

    if (isEvolved) {
      const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xd97706, emissiveIntensity: 0.35, roughness: 0.2, metalness: 0.78 });
      const crown = new THREE.Group(); crown.position.set(0, sp === 'rabbit' ? 0.28 : 0.27, 0.02);
      crown.add(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.095, 0.075, 12), goldMat));
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const pt = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.085, 5), goldMat);
        pt.position.set(Math.sin(a) * 0.085, 0.07, Math.cos(a) * 0.085); crown.add(pt);
      }
      headPivot.add(crown);
      g.userData._cape = addHeroCape(bodyPivot, 0.76, -0.22, 0xdc2626, 0xfacc15);
    }

    if (typeof addPedestal === 'function') addPedestal(g, pal.main, 0.42);
    const dizzy = makeDizzyRing(1.48); g.add(dizzy);

    g.userData.dizzyRing = dizzy;
    g.userData._animType = 'animal_v3';
    g.userData._bodyPivot = bodyPivot; g.userData._head = headPivot; g.userData._tail = tailPivot;
    g.userData.armL = armL; g.userData.armR = armR; g.userData.legL = legL; g.userData.legR = legR;
    return g;
  }

  // -----------------------------------------------------------------------
  // 9. BUILDER: GUGU GAGA MULTI-PROFESI (6 PROFESI + SNOWBOARD)
  // -----------------------------------------------------------------------
  function detectGuguProfession(char) {
    const txt = `${char.id || ''} ${char.label || ''} ${char.defaultName || ''}`.toLowerCase();
    if (/polisi|police/.test(txt)) return 'police';
    if (/dokter|doctor|medis|perawat|nurse/.test(txt)) return 'doctor';
    if (/koki|chef|masak/.test(txt)) return 'chef';
    if (/pemadam|fire|api/.test(txt)) return 'firefighter';
    if (/astro|space|angkasa/.test(txt)) return 'astronaut';
    if (/pilot|kapten|terbang/.test(txt)) return 'pilot';
    const gList = Array.isArray(CHARACTERS) ? CHARACTERS.filter(c => c && c.isGugu) : [];
    const idx = Math.max(0, gList.findIndex(c => c.id === char.id));
    return ['police', 'doctor', 'chef', 'firefighter', 'astronaut', 'pilot'][idx % 6];
  }

  function buildGuguProfessionMesh(char, isEvolved, envMap) {
    const prof = detectGuguProfession(char);
    const g = new THREE.Group();
    const bodyPivot = new THREE.Group();
    g.add(bodyPivot);

    const skinMat = new THREE.MeshStandardMaterial({ color: 0xffe0c8, roughness: 0.42 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x1e1918, roughness: 0.45 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.30 });
    const blackMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.42 });
    const blushMat = new THREE.MeshStandardMaterial({ color: 0xfb7185, roughness: 0.5 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xd97706, emissiveIntensity: 0.35, roughness: 0.2, metalness: 0.82, envMap });
    const silverMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.18, metalness: 0.85, envMap });
    const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35 });
    const navyMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.38, envMap });
    const neonYelMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xeab308, emissiveIntensity: 0.45 });
    const pedHex = { police: 0x1e3a8a, doctor: 0x0ea5e9, chef: 0xef4444, firefighter: 0xdc2626, astronaut: 0x38bdf8, pilot: 0x1d4ed8 }[prof] || 0x38bdf8;

    const legL = new THREE.Group(); legL.position.set(-0.11, 0.28, 0.02);
    const legR = new THREE.Group(); legR.position.set( 0.11, 0.28, 0.02);
    const pantsMat = prof === 'firefighter' ? redMat : (prof === 'astronaut' ? whiteMat : (prof === 'doctor' ? new THREE.MeshStandardMaterial({ color: 0x0284c7 }) : blackMat));
    [legL, legR].forEach(lg => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.062, 0.16, 10), pantsMat); p.position.y = -0.07;
      const sh = new THREE.Mesh(new THREE.SphereGeometry(0.078, 10, 8), prof === 'astronaut' ? silverMat : blackMat);
      sh.scale.set(0.95, 0.65, 1.38); sh.position.set(0, -0.18, 0.04);
      lg.add(p, sh); bodyPivot.add(lg);
    });

    const torsoMat = (prof === 'doctor' || prof === 'chef' || prof === 'astronaut') ? whiteMat : (prof === 'firefighter' ? redMat : navyMat);
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.24, 0.44, 16), torsoMat);
    torso.position.y = 0.50; torso.userData.skinPart = true; bodyPivot.add(torso);

    if (prof === 'police') {
      const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.235, 0.055, 16), blackMat); belt.position.y = 0.36;
      const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.055, 0.04), goldMat); buckle.position.set(0, 0.36, 0.23);
      const tie = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.18, 4), blackMat); tie.rotation.x = Math.PI; tie.position.set(0, 0.58, 0.215);
      const badge = new THREE.Mesh(new THREE.OctahedronGeometry(0.045, 0), goldMat); badge.scale.set(1, 1, 0.35); badge.position.set(0.11, 0.62, 0.21);
      bodyPivot.add(belt, buckle, tie, badge);
    } else if (prof === 'doctor') {
      const scrub = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.36, 0.04), new THREE.MeshStandardMaterial({ color: 0x38bdf8 })); scrub.position.set(0, 0.52, 0.205);
      const steth = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.022, 8, 20), blackMat); steth.rotation.x = Math.PI / 2 + 0.28; steth.position.set(0, 0.70, 0.04);
      const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.025, 12), silverMat); bell.rotation.x = Math.PI / 2; bell.position.set(-0.08, 0.55, 0.235);
      bodyPivot.add(scrub, steth, bell);
    } else if (prof === 'chef') {
      const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.032, 8, 18), redMat); scarf.rotation.x = Math.PI / 2; scarf.position.y = 0.72;
      [0.62, 0.52, 0.42].forEach(by => [-0.06, 0.06].forEach(bx => {
        const btn = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), blackMat); btn.position.set(bx, by, 0.22); bodyPivot.add(btn);
      }));
      bodyPivot.add(scarf);
    } else if (prof === 'firefighter') {
      [0.54, 0.36].forEach(sy => {
        const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.235, 0.055, 16), neonYelMat); stripe.position.y = sy; bodyPivot.add(stripe);
      });
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.30, 10), goldMat); tank.position.set(0, 0.56, -0.24); bodyPivot.add(tank);
    } else if (prof === 'astronaut') {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.16, 0.06), silverMat); panel.position.set(0, 0.56, 0.21);
      const btn1 = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), redMat); btn1.position.set(-0.04, 0.57, 0.245);
      const btn2 = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), new THREE.MeshBasicMaterial({ color: 0x38bdf8 })); btn2.position.set(0.04, 0.57, 0.245);
      const jetpack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.36, 0.16), whiteMat); jetpack.position.set(0, 0.56, -0.24);
      bodyPivot.add(panel, btn1, btn2, jetpack);
    } else if (prof === 'pilot') {
      const tie = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.18, 4), goldMat); tie.rotation.x = Math.PI; tie.position.set(0, 0.58, 0.215);
      const wings = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.036, 0.025), goldMat); wings.position.set(0.10, 0.62, 0.215);
      [-0.20, 0.20].forEach(ex => {
        const ep = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.026, 0.09), goldMat); ep.position.set(ex, 0.72, 0); bodyPivot.add(ep);
      });
      bodyPivot.add(tie, wings);
    }

    const armL = new THREE.Group(); armL.position.set(-0.26, 0.65, 0.02);
    const armR = new THREE.Group(); armR.position.set( 0.26, 0.65, 0.02);
    let propPivot = null;
    [armL, armR].forEach((ar, idx) => {
      const sl = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.052, 0.21, 10), torsoMat); sl.position.y = -0.10;
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.060, 10, 10), prof === 'astronaut' ? silverMat : skinMat); hand.position.y = -0.22;
      ar.add(sl, hand);

      if (idx === 1) {
        const prop = new THREE.Group(); prop.position.set(0.04, -0.23, 0.08);
        if (prof === 'police') {
          const baton = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.34, 8), blackMat);
          baton.rotation.x = Math.PI / 2 - 0.4; baton.position.set(0, 0.04, 0.12); prop.add(baton);
        } else if (prof === 'doctor') {
          const bag = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.09), whiteMat);
          const cross = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.09), new THREE.MeshBasicMaterial({ map: getMedCrossTex() }));
          cross.position.z = 0.048; bag.add(cross); prop.add(bag);
        } else if (prof === 'chef') {
          const woodM = new THREE.MeshStandardMaterial({ color: 0xb45309 });
          const spoon = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.018, 0.34, 8), woodM); spoon.rotation.x = Math.PI / 2 - 0.4; spoon.position.set(0, 0.05, 0.12);
          const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), woodM); bowl.scale.set(1.0, 0.45, 1.3); bowl.position.set(0, 0.12, 0.28);
          prop.add(spoon, bowl);
        } else if (prof === 'firefighter') {
          const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.042, 0.28, 8), goldMat); nozzle.rotation.x = Math.PI / 2; nozzle.position.z = 0.12; prop.add(nozzle);
        } else if (prof === 'astronaut') {
          const flagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.40, 6), silverMat); flagPole.position.y = 0.12;
          const flag = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.10, 0.015), goldMat); flag.position.set(0.08, 0.26, 0); prop.add(flagPole, flag);
        } else if (prof === 'pilot') {
          const miniPlane = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.18, 8), silverMat); miniPlane.rotation.x = Math.PI / 2;
          const pWing = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.015, 0.06), redMat); prop.add(miniPlane, pWing);
        }
        ar.add(prop); propPivot = prop;
      }
      bodyPivot.add(ar);
    });

    const headPivot = new THREE.Group(); headPivot.position.set(0, 1.01, 0.02); bodyPivot.add(headPivot);
    const face = new THREE.Mesh(new THREE.SphereGeometry(0.255, 20, 18), skinMat); face.scale.set(1.04, 0.96, 0.96);
    const hairBack = new THREE.Mesh(new THREE.SphereGeometry(0.268, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.65), hairMat); hairBack.rotation.x = -0.25;
    const bangs = new THREE.Mesh(new THREE.BoxGeometry(0.37, 0.12, 0.11), hairMat); bangs.position.set(0, 0.11, 0.21);
    const clip1 = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.10, 0.022), silverMat); clip1.position.set(-0.20, 0.12, 0.23); clip1.rotation.z = 0.42;
    const clip2 = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.022, 0.022), silverMat); clip2.position.set(-0.21, 0.10, 0.24); clip2.rotation.z = 0.22;
    headPivot.add(face, hairBack, bangs, clip1, clip2);

    [-0.22, 0.22].forEach(hx => {
      const sideH = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.27, 0.18), hairMat);
      sideH.position.set(hx, -0.02, 0.06); sideH.rotation.z = hx < 0 ? -0.14 : 0.14; headPivot.add(sideH);
    });

    [-0.095, 0.095].forEach(ex => {
      const eyeG = new THREE.Group(); eyeG.position.set(ex, -0.02, 0.24);
      const scl = new THREE.Mesh(new THREE.SphereGeometry(0.060, 12, 10), whiteMat); scl.scale.set(1.08, 1.05, 0.42);
      const iris = new THREE.Mesh(new THREE.SphereGeometry(0.046, 12, 10), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.12 })); iris.scale.set(1.0, 1.06, 0.45); iris.position.z = 0.014;
      const gCresc = new THREE.Mesh(new THREE.SphereGeometry(0.030, 8, 8), new THREE.MeshBasicMaterial({ color: 0xf59e0b })); gCresc.scale.set(1.1, 0.55, 0.45); gCresc.position.set(0, -0.020, 0.022);
      const glint = new THREE.Mesh(new THREE.SphereGeometry(0.017, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffffff })); glint.position.set(0.018, 0.020, 0.035);
      const lash = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.020, 0.02), blackMat); lash.position.set(0, 0.054, 0.02); lash.rotation.z = ex < 0 ? -0.10 : 0.10;
      eyeG.add(scl, iris, gCresc, glint, lash); headPivot.add(eyeG);

      const blush = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), blushMat);
      blush.scale.set(1.2, 0.62, 0.35); blush.position.set(ex * 1.62, -0.085, 0.215); headPivot.add(blush);
    });
    const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 8), new THREE.MeshBasicMaterial({ color: 0xbe123c }));
    mouth.scale.set(1.25, 0.85, 0.35); mouth.position.set(0, -0.115, 0.242); headPivot.add(mouth);

    if (prof === 'police' || prof === 'pilot') {
      const capTop = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.23, 0.13, 18), navyMat); capTop.position.set(0, 0.27, 0);
      const capBand = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.235, 0.045, 18), prof === 'pilot' ? goldMat : blackMat); capBand.position.set(0, 0.20, 0);
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.028, 0.22), blackMat); visor.position.set(0, 0.19, 0.21); visor.rotation.x = 0.18;
      const emblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.048, 0), goldMat); emblem.scale.set(1, 1, 0.4); emblem.position.set(0, 0.26, 0.26);
      headPivot.add(capTop, capBand, visor, emblem);
    } else if (prof === 'doctor') {
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.14, 0.08), whiteMat); cap.position.set(0, 0.27, 0.08);
      const cross = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.11), new THREE.MeshBasicMaterial({ map: getMedCrossTex() })); cross.position.set(0, 0.27, 0.125);
      headPivot.add(cap, cross);
    } else if (prof === 'chef') {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.11, 16), whiteMat); band.position.set(0, 0.24, 0);
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.25, 16, 14), whiteMat); puff.scale.set(1.15, 0.85, 1.10); puff.position.set(0, 0.36, 0);
      headPivot.add(band, puff);
    } else if (prof === 'firefighter') {
      const helm = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.54), goldMat); helm.position.set(0, 0.08, 0);
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.33, 0.035, 18), goldMat); brim.position.set(0, 0.16, -0.04);
      const shield = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.04), redMat); shield.position.set(0, 0.26, 0.24);
      headPivot.add(helm, brim, shield);
    } else if (prof === 'astronaut') {
      const glassDome = new THREE.Mesh(new THREE.SphereGeometry(0.35, 22, 18), new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.05, metalness: 0.15, transparent: true, opacity: 0.30, depthWrite: false }));
      glassDome.position.set(0, 0.02, 0);
      const neckRing = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.035, 8, 20), redMat); neckRing.rotation.x = Math.PI / 2; neckRing.position.set(0, -0.24, 0);
      headPivot.add(glassDome, neckRing);
    }

    if (isEvolved) {
      const crown = new THREE.Group(); crown.position.set(0, prof === 'chef' ? 0.55 : (prof === 'astronaut' ? 0.38 : 0.42), 0);
      crown.add(new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.085, 0.065, 12), goldMat));
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const pt = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.075, 5), goldMat);
        pt.position.set(Math.sin(a) * 0.075, 0.06, Math.cos(a) * 0.075); crown.add(pt);
      }
      headPivot.add(crown);
    }

    const snowboard = new THREE.Group();
    const deck = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.045, 0.90), new THREE.MeshStandardMaterial({ color: isEvolved ? 0xfacc15 : pedHex, roughness: 0.22, metalness: 0.38 }));
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.050, 0.80), whiteMat);
    snowboard.add(deck, stripe); snowboard.position.set(0, 0.045, 0.02); snowboard.visible = false; g.add(snowboard);

    if (typeof addPedestal === 'function') addPedestal(g, isEvolved ? 0xfacc15 : pedHex, 0.44);
    const dizzy = makeDizzyRing(1.56); g.add(dizzy);

    g.userData.dizzyRing = dizzy; g.userData.snowboard = snowboard;
    g.userData._animType = 'gugu_prof';
    g.userData._bodyPivot = bodyPivot; g.userData._head = headPivot; g.userData._propPivot = propPivot;
    g.userData.armL = armL; g.userData.armR = armR; g.userData.legL = legL; g.userData.legR = legR;
    return g;
  }

  // -----------------------------------------------------------------------
  // 10. ROUTER UTAMA createCuteCharacterMesh (HALUS + WARNA CERAH SERAGAM)
  // -----------------------------------------------------------------------
  if (typeof createCuteCharacterMesh === 'function') {
    const _origCreateChar = createCuteCharacterMesh;
    createCuteCharacterMesh = function (char, isEvolved = false, envMap = null) {
      let mesh;
      let isUpgraded = true;

      if (char && char.isTransformer) {
        mesh = buildTransformerMesh(char, isEvolved, envMap);
      } else if (char && char.isDino) {
        mesh = buildDinoMesh(char, isEvolved, envMap);
      } else if (char && char.isBoboiboy) {
        mesh = buildCartoonBoboiboyMesh(char, isEvolved, envMap);
      } else if (char && char.isDragon) {
        mesh = buildHTTYDDragonMesh(char, isEvolved, envMap);
      } else if (char && char.isPokemon) {
        mesh = buildAnimePokemonMesh(char, isEvolved, envMap);
      } else if (char && char.isAnimal) {
        mesh = buildCuteAnimalMesh(char, isEvolved, envMap);
      } else if (char && char.isGugu) {
        mesh = buildGuguProfessionMesh(char, isEvolved, envMap);
      } else {
        // Avengers, Naruto, SpongeBob, Cars Pixar & Hot Wheels pakai versi asli characters.js
        isUpgraded = false;
        mesh = _origCreateChar(char, isEvolved, envMap);
      }

      if (isUpgraded && typeof upgradeCharacterRealism === 'function') {
        mesh = upgradeCharacterRealism(mesh, char, envMap);
      }
      if (char && char._overrideSkinHex !== undefined && char._overrideSkinHex !== null) {
        applySkinToMesh(mesh, char._overrideSkinHex);
      }
      return mesh;
    };
  }

  // -----------------------------------------------------------------------
  // 11. KATEGORI, SKILL, DUEL, SKIN PICKER & TOMBOL PRESET 3 PACK BARU
  // -----------------------------------------------------------------------
  if (typeof getCharCategories === 'function') {
    const _origGetCats = getCharCategories;
    getCharCategories = function () {
      const list = _origGetCats();
      const extra = [];
      if (PACK_OFFSETS.tf >= 0) extra.push({ id: 'mecha', label: '🤖 Mecha', start: PACK_OFFSETS.tf, end: PACK_OFFSETS.tf + 4 });
      if (PACK_OFFSETS.bbb >= 0) extra.push({ id: 'boboiboy', label: '⚡ BoBoiBoy', start: PACK_OFFSETS.bbb, end: PACK_OFFSETS.bbb + 4 });
      if (PACK_OFFSETS.dino >= 0) extra.push({ id: 'dino', label: '🦖 Dino/Kaiju', start: PACK_OFFSETS.dino, end: PACK_OFFSETS.dino + 4 });
      return [...extra, ...list];
    };
  }

  if (typeof getCharSkillDesc === 'function') {
    const _origDesc = getCharSkillDesc;
    getCharSkillDesc = function (char) {
      if (char.isTransformer) return '🤖 Awal: Kendaraan • Evolusi: ROBOT MECHA RAKSASA! • Pasif: Turbo Tangga +2!';
      if (char.isBoboiboy) return `⚡ Kuasa Elemental (${char.evoLabel}) • Pasif: Fokus Duel & Asap Anti-Mundur!`;
      if (char.isDino) return `🦖 Raungan Kaiju (${char.evoLabel}) • Pasif: Perisai Ular 1x per game!`;
      return _origDesc(char);
    };
  }

  if (typeof getDuelProfile === 'function') {
    const _origDuel = getDuelProfile;
    getDuelProfile = function (char) {
      if (char.isTransformer) return { type: 'beam', name: 'ENERGON CANNON BLAST!! 🤖', color: char.visorColor || 0x38bdf8, grad: 'from-blue-600 via-red-500 to-cyan-400', shake: 0.36 };
      if (char.isBoboiboy) {
        const m = {
          lightning: { type: 'lightning', name: 'PEDANG HALILINTAR!! ⚡', grad: 'from-red-600 via-yellow-400 to-rose-600' },
          earth:     { type: 'smash',     name: 'HANTAMAN GOLEM GEMPA!! 🪨', grad: 'from-amber-700 via-yellow-500 to-stone-700' },
          wind:      { type: 'beam',      name: 'PUTING BELIUNG TAUFAN!! 🌪️', grad: 'from-sky-500 via-cyan-400 to-blue-600' },
          fire:      { type: 'fire',      name: 'CAKRAM API BLAZE!! 🔥', grad: 'from-orange-600 via-red-500 to-yellow-400' },
          ice:       { type: 'ice',       name: 'MERIAM PEMBEKU AIS!! ❄️', grad: 'from-cyan-400 via-sky-500 to-indigo-600' }
        }[char.elemType] || { type: 'lightning', name: 'KUASA ELEMENTAL!! ⚡', grad: 'from-amber-500 to-sky-500' };
        return { ...m, color: char.elemColor || 0x38bdf8, shake: 0.34 };
      }
      if (char.isDino) {
        if (char.dinoKind === 'godzilla') return { type: 'beam', name: 'ATOMIC BREATH!! 🦎', color: 0x38bdf8, grad: 'from-indigo-700 via-cyan-500 to-blue-400', shake: 0.40 };
        if (char.dinoKind === 'kong') return { type: 'smash', name: 'KAPAK PETIR KONG!! 🦍', color: 0x38bdf8, grad: 'from-stone-700 via-sky-500 to-amber-500', shake: 0.40 };
        return { type: 'smash', name: 'RAUNGAN JURASSIC SMASH!! 🦖', color: char.primaryColor || 0x22c55e, grad: 'from-emerald-600 via-lime-500 to-amber-500', shake: 0.38 };
      }
      return _origDuel(char);
    };
  }

  function getCurrentPickerSkin() {
    if (window.isPickingMabarChar) return getMabarSkinHex();
    const cfg = setupPlayersConfig[pickerPlayerIdx];
    return cfg && cfg.skinHex !== undefined ? cfg.skinHex : null;
  }
  function setCurrentPickerSkin(hex) {
    if (window.isPickingMabarChar) setMabarSkinHex(hex);
    else if (setupPlayersConfig[pickerPlayerIdx]) setupPlayersConfig[pickerPlayerIdx].skinHex = hex;
    if (typeof updateCharPickerDisplay === 'function') updateCharPickerDisplay();
  }

  function renderSkinSwatchesUI() {
    const canvas = document.getElementById('char-preview-canvas');
    if (!canvas || !canvas.parentElement) return;
    let bar = document.getElementById('ut-skin-swatch-bar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'ut-skin-swatch-bar';
      bar.className = 'mt-1.5 flex items-center justify-center gap-1.5 flex-wrap';
      canvas.parentElement.insertAdjacentElement('afterend', bar);
    }
    const activeHex = getCurrentPickerSkin();
    bar.innerHTML = '<span class="text-[10px] font-black text-indigo-900 mr-0.5">🎨 Warna:</span>';
    SKIN_SWATCHES.forEach(sw => {
      const isSel = activeHex === sw.hex;
      const b = document.createElement('button');
      b.type = 'button'; b.title = `Skin ${sw.label}`;
      b.className = `btn-juicy w-6 h-6 rounded-full border-2 transition ${isSel ? 'border-indigo-950 ring-2 ring-amber-400 scale-115' : 'border-white shadow'}`;
      b.style.background = sw.css;
      b.onclick = () => { if (typeof sfx !== 'undefined') sfx.playClick(); setCurrentPickerSkin(sw.hex); };
      bar.appendChild(b);
    });
  }

  if (typeof updateCharPickerDisplay === 'function') {
    const _origPickerForSkin = updateCharPickerDisplay;
    updateCharPickerDisplay = function () {
      const ch = CHARACTERS[pickerCharIdx];
      const skin = getCurrentPickerSkin();
      if (ch) ch._overrideSkinHex = skin;
      _origPickerForSkin();
      if (ch) delete ch._overrideSkinHex;
      renderSkinSwatchesUI();
    };
  }

  if (typeof startGame === 'function') {
    const _origStartSkin = startGame;
    startGame = function (mabarData = null) {
      _origStartSkin(mabarData);
      if (Array.isArray(players)) {
        const isMabar = !!(mabarData && mabarData.playersConfig);
        players.forEach((pl, idx) => {
          const sk = isMabar
            ? (window.Mabar && idx === window.Mabar.mySlot ? getMabarSkinHex() : null)
            : (setupPlayersConfig[idx] ? setupPlayersConfig[idx].skinHex : null);
          pl.skinHex = sk;
          if (sk !== null && sk !== undefined && pl.mesh) applySkinToMesh(pl.mesh, sk);
        });
      }
    };
  }

  if (typeof animateMysteryBoxEvolution === 'function') {
    const _origEvoSkin = animateMysteryBoxEvolution;
    animateMysteryBoxEvolution = async function (player, boxObj) {
      if (player && player.char && player.skinHex !== undefined && player.skinHex !== null) {
        player.char._overrideSkinHex = player.skinHex;
      }
      try { return await _origEvoSkin(player, boxObj); }
      finally {
        if (player && player.char) delete player.char._overrideSkinHex;
        if (player && player.mesh && player.skinHex !== undefined && player.skinHex !== null) {
          applySkinToMesh(player.mesh, player.skinHex);
        }
      }
    };
  }

  window.addEventListener('load', () => {
    setTimeout(() => {
      const presetRef = document.getElementById('btn-preset-cars');
      if (presetRef && presetRef.parentElement && !document.getElementById('btn-preset-mecha')) {
        const parent = presetRef.parentElement;
        [
          { id: 'btn-preset-mecha', label: '🤖 Mecha', offset: PACK_OFFSETS.tf, cls: 'from-red-500 to-blue-600 text-white' },
          { id: 'btn-preset-boboiboy', label: '⚡ BoBoiBoy', offset: PACK_OFFSETS.bbb, cls: 'from-amber-400 to-rose-500 text-white' },
          { id: 'btn-preset-dino', label: '🦖 Dino', offset: PACK_OFFSETS.dino, cls: 'from-emerald-500 to-teal-700 text-white' }
        ].forEach(np => {
          if (np.offset < 0) return;
          const b = document.createElement('button');
          b.id = np.id; b.type = 'button';
          b.className = `btn-juicy bg-gradient-to-r ${np.cls} text-xs font-black px-2.5 py-1.5 rounded-xl border-2 border-white shadow-sm whitespace-nowrap`;
          b.textContent = np.label;
          b.onclick = () => {
            if (typeof sfx !== 'undefined') sfx.playClick();
            applyCharacterPreset(np.offset);
            showToast(`Karakter: ${np.label} 3D!`);
          };
          parent.prepend(b);
        });
      }
    }, 260);
  });

  // -----------------------------------------------------------------------
  // 12. 1 LOOP ANIMASI 60FPS TUNGGAL + GERAKAN SMOOTH BOBOIBOY/NAGA/POKEMON
  // -----------------------------------------------------------------------
  function animateAliveMesh(mesh, t, dt, seed = 0) {
    if (!mesh || !mesh.userData) return;
    const ud = mesh.userData;
    const isMoving = !!ud._isMoving;

    if (ud._wingL && ud._wingR) {
      const flapFreq = ud._isFastWing ? 26.0 : (isMoving ? 11.5 : 4.8);
      const flapAmp = ud._isFastWing ? 0.42 : (isMoving ? 0.68 : 0.34);
      const flap = Math.sin(t * flapFreq + seed) * flapAmp;
      ud._wingL.rotation.z = flap + 0.14;
      ud._wingR.rotation.z = -flap - 0.14;
    }
    if (ud._tail) ud._tail.rotation.y = Math.sin(t * (isMoving ? 8.5 : 4.2) + seed) * (isMoving ? 0.32 : 0.22);
    if (ud._earL && ud._earR) {
      const tw = Math.sin(t * 3.4 + seed) * 0.08;
      ud._earL.rotation.z = 0.42 + tw;
      ud._earR.rotation.z = -0.58 - tw;
    }
    if (ud._flame) {
      const f = 0.90 + Math.sin(t * 22 + seed) * 0.18 + Math.cos(t * 15) * 0.08;
      ud._flame.scale.set(f, 0.95 + Math.sin(t * 19) * 0.22, f);
    }
    if (ud._spinWeapon) ud._spinWeapon.rotation.z += dt * 9.5;
    if (ud._propPivot) ud._propPivot.rotation.z = Math.sin(t * 3.8 + seed) * 0.14;
    if (ud._cape) ud._cape.rotation.x = 0.15 + Math.sin(t * 4.2 + seed) * 0.12;

    if (!isMoving && ud._bodyPivot) {
      if (ud._animType === 'httyd_dragon') ud._bodyPivot.position.y = 0.06 + Math.sin(t * 3.8 + seed) * 0.045;
      else if (ud._hoverboard) ud._bodyPivot.position.y = 0.07 + Math.sin(t * 4.2 + seed) * 0.05;
      else ud._bodyPivot.position.y = Math.sin(t * 3.0 + seed) * 0.018;
    }
  }

  let lastAliveNow = performance.now();
  function unifiedCharAliveLoop(now) {
    requestAnimationFrame(unifiedCharAliveLoop);
    const dt = Math.min(0.05, (now - lastAliveNow) / 1000);
    lastAliveNow = now;
    const t = now * 0.001;

    if (Array.isArray(players)) {
      for (let i = 0; i < players.length; i++) {
        if (players[i] && players[i].mesh) animateAliveMesh(players[i].mesh, t, dt, i * 1.4);
      }
    }
    if (typeof isCharPickerOpen !== 'undefined' && isCharPickerOpen && typeof previewMesh !== 'undefined' && previewMesh) {
      animateAliveMesh(previewMesh, t, dt, 0.4);
    }
  }
  requestAnimationFrame(unifiedCharAliveLoop);

  function smoothResetPose(mesh, targetYaw, baseScale) {
    if (!mesh) return;
    const ud = mesh.userData || {};
    ud._isMoving = false;
    if (ud._bodyPivot) ud._bodyPivot.position.y = ud._animType === 'httyd_dragon' ? 0.06 : 0;
    if (ud.armL) ud.armL.rotation.set(0, 0, 0);
    if (ud.armR) ud.armR.rotation.set(0, 0, 0);
    if (ud.legL) ud.legL.rotation.set(0, 0, 0);
    if (ud.legR) ud.legR.rotation.set(0, 0, 0);
    mesh.rotation.set(0, targetYaw, 0);
    mesh.scale.setScalar(baseScale);
  }

  if (typeof animateSmoothPath === 'function') {
    const _prevSmoothPath = animateSmoothPath;
    animateSmoothPath = function (player, stepTiles) {
      const ch = player && player.char;
      if (!ch || (!ch.isBoboiboy && !ch.isDragon && !ch.isPokemon)) {
        return _prevSmoothPath(player, stepTiles);
      }
      return new Promise(resolve => {
        if (!stepTiles || !stepTiles.length) { resolve(); return; }
        const startPos = player.mesh.position.clone();
        const lastTile = stepTiles[stepTiles.length - 1];
        const endPos = getPlayerSlotPosition(lastTile, currentPlayerIdx);
        const waypoints = [startPos];
        for (let i = 0; i < stepTiles.length - 1; i++) waypoints.push(getTilePosition(stepTiles[i]));
        waypoints.push(endPos);

        const curve = new THREE.CatmullRomCurve3(waypoints, false, 'centripetal', 0.28);
        const totalSteps = stepTiles.length;
        const ud = player.mesh.userData || {};
        ud._isMoving = true;

        const isDragonFly = !!ch.isDragon || (ch.isPokemon && ud._wingL && ud._wingR);
        const isHover = !!(ch.isBoboiboy && ud._hoverboard);
        const baseScale = player.evoLevel >= 2 ? 1.24 : (player.evoLevel === 1 ? 1.15 : 1.0);
        const msPerTile = isDragonFly ? 460 : (isHover ? 430 : 475);
        const totalDuration = Math.max(400, totalSteps * msPerTile);

        player.mesh.rotation.order = 'YXZ';
        const initTan = curve.getTangentAt(0.01);
        let curYaw = Math.atan2(initTan.x, initTan.z);
        let smoothRoll = 0, smoothPitch = 0;
        let startTime = null, lastNow = null, lastTrail = 0, lastSoundStep = -1;

        function step(now) {
          if (startTime === null) { startTime = now; lastNow = now; }
          const dt = Math.min(0.05, (now - lastNow) / 1000);
          lastNow = now;
          const t = Math.max(0, Math.min(1, (now - startTime) / totalDuration));

          const moveT = 0.5 - 0.5 * Math.cos(Math.PI * t);
          const smoothEnv = Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, t))), 0.45);
          const pt = curve.getPointAt(moveT);
          const tan = curve.getTangentAt(moveT);
          const stepProgress = moveT * totalSteps;
          const curStepIdx = Math.min(totalSteps - 1, Math.floor(stepProgress));

          if (curStepIdx !== lastSoundStep) {
            lastSoundStep = curStepIdx;
            if (typeof sfx !== 'undefined') {
              if (isDragonFly) { if (curStepIdx % 2 === 0) sfx.playDragonFly(); }
              else if (isHover) { if (curStepIdx % 2 === 0) sfx.playSnowSlide(); }
              else if (ch.isPokemon) sfx.playPokemonStep();
              else sfx.playHop();
            }
          }

          const desiredYaw = Math.atan2(tan.x, tan.z);
          const deltaYaw = Math.atan2(Math.sin(desiredYaw - curYaw), Math.cos(desiredYaw - curYaw));
          curYaw += deltaYaw * (1 - Math.exp(-14 * dt));

          const targetRoll = THREE.MathUtils.clamp(-deltaYaw * 1.65, -0.32, 0.32) * smoothEnv;
          smoothRoll += (targetRoll - smoothRoll) * (1 - Math.exp(-10 * dt));

          const forward = new THREE.Vector3(Math.sin(curYaw), 0, Math.cos(curYaw)).normalize();
          const backward = forward.clone().negate();
          if (typeof updateChaseCamera === 'function') updateChaseCamera(player, forward);

          if (isDragonFly) {
            smoothPitch += (0.14 * smoothEnv - smoothPitch) * (1 - Math.exp(-10 * dt));
            const flyY = (0.78 + Math.sin(stepProgress * Math.PI * 1.5) * 0.14) * smoothEnv;
            player.mesh.position.set(pt.x, pt.y + flyY, pt.z);
            player.mesh.rotation.set(smoothPitch, curYaw, smoothRoll);
            player.mesh.scale.setScalar(baseScale);
            if (now - lastTrail > 65 && typeof spawnMoveTrail === 'function') {
              lastTrail = now;
              spawnMoveTrail(player.mesh.position.clone().add(new THREE.Vector3(0, 0.25, 0)), backward, player.evoLevel > 0 ? 'nos' : 'fire');
            }
          } else if (isHover) {
            smoothPitch += (0.10 * smoothEnv - smoothPitch) * (1 - Math.exp(-12 * dt));
            const hoverY = (0.28 + Math.sin(stepProgress * Math.PI * 2.0) * 0.06) * smoothEnv;
            player.mesh.position.set(pt.x, pt.y + hoverY, pt.z);
            player.mesh.rotation.set(smoothPitch, curYaw, smoothRoll * 1.15);
            player.mesh.scale.setScalar(baseScale);
            if (ud.armL && ud.armR) { ud.armL.rotation.set(0.25 * smoothEnv, 0, -0.45 * smoothEnv); ud.armR.rotation.set(0.25 * smoothEnv, 0, 0.45 * smoothEnv); }
            if (now - lastTrail > 55 && typeof spawnMoveTrail === 'function') {
              lastTrail = now;
              spawnMoveTrail(player.mesh.position.clone().add(new THREE.Vector3(0, 0.08, 0)), backward, 'nos');
            }
          } else {
            const stride = stepProgress * Math.PI * (ch.isBoboiboy ? 2.4 : 2.6);
            const runBob = Math.abs(Math.sin(stride)) * (ch.isBoboiboy ? 0.11 : 0.14) * smoothEnv;
            smoothPitch += ((ch.isBoboiboy ? 0.18 : 0.10) * smoothEnv - smoothPitch) * (1 - Math.exp(-12 * dt));
            player.mesh.position.set(pt.x, pt.y + runBob, pt.z);
            player.mesh.rotation.set(smoothPitch, curYaw, smoothRoll + Math.sin(stride) * 0.04 * smoothEnv);
            player.mesh.scale.setScalar(baseScale);

            const swing = Math.sin(stride) * smoothEnv;
            if (ud.legL && ud.legR) { ud.legL.rotation.x = swing * 0.78; ud.legR.rotation.x = -swing * 0.78; }
            if (ud.armL && ud.armR) {
              ud.armL.rotation.x = -swing * 0.68; ud.armR.rotation.x = swing * 0.68;
              if (ch.isBoboiboy) { ud.armL.rotation.z = -0.10 * smoothEnv; ud.armR.rotation.z = 0.10 * smoothEnv; }
            }
            if (now - lastTrail > 75 && typeof spawnMoveTrail === 'function') {
              lastTrail = now;
              const kind = ch.isBoboiboy ? (ch.elemType === 'fire' ? 'fire' : (ch.elemType === 'lightning' ? 'thunder' : 'nos')) : 'star';
              spawnMoveTrail(pt.clone().add(new THREE.Vector3(0, 0.12, 0)), backward, kind);
            }
          }

          if (t < 1) requestAnimationFrame(step);
          else {
            player.mesh.position.copy(endPos);
            smoothResetPose(player.mesh, curYaw, baseScale);
            resolve();
          }
        }
        requestAnimationFrame(step);
      });
    };
  }
})();
