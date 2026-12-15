// =========================================================================
// DICE-ARENAS.JS — 9 KOCOKAN DADU 3D BERTEMA ARENA + SINKRON TOKO KOIN
// + TEKS KETUK MINI TRANSPARAN MEPET TEPI BAWAH (ANTI-NUTUP LAYAR HP)
// =========================================================================
(function applyThemedArenaDiceRollers() {
  if (window.__UT3D_DICE_ARENAS_LOADED) return;
  window.__UT3D_DICE_ARENAS_LOADED = true;

  // -----------------------------------------------------------------------
  // 1. CSS PILL KETUK SUPER RAMPING KHUSUS LAYAR HP (PORTRAIT & LANDSCAPE)
  // -----------------------------------------------------------------------
  if (!document.getElementById('ut3d-dice-tap-style')) {
    const st = document.createElement('style');
    st.id = 'ut3d-dice-tap-style';
    st.textContent = `
      #ut-dice-tap-overlay {
        padding-bottom: 10px;
      }
      #ut-dice-tap-pill {
        font-size: 11px;
        padding: 5px 14px;
        line-height: 1.2;
        letter-spacing: 0.02em;
      }
      @media (max-height: 540px) {
        #ut-dice-tap-overlay {
          padding-bottom: 6px !important;
        }
        #ut-dice-tap-pill {
          font-size: 10px !important;
          padding: 3px 11px !important;
        }
      }
    `;
    document.head.appendChild(st);
  }

  // -----------------------------------------------------------------------
  // 2. PEMETAAN 15 ARENA -> 9 GAYA KOCOKAN DADU 3D
  // -----------------------------------------------------------------------
  const ARENA_DICE_MAP = {
    bajak_laut:      { style: 'cannon',       prompt: '💣 Tap tembak dadu',        colA: 0xf97316, colB: 0xfacc15 },
    pantai:          { style: 'cannon',       prompt: '💣 Tap tembak dadu',        colA: 0xf97316, colB: 0x38bdf8 },
    bikinibottom:    { style: 'bubble',       prompt: '🫧 Tap pecahkan gelembung', colA: 0x38bdf8, colB: 0xf472b6 },
    laut:            { style: 'bubble',       prompt: '🫧 Tap pecahkan gelembung', colA: 0x22d3ee, colB: 0xbae6fd },
    hotwheels_track: { style: 'booster',      prompt: '🏎️ Tap luncurkan dadu',     colA: 0xf97316, colB: 0xfacc15 },
    balap:           { style: 'booster',      prompt: '🏁 Tap luncurkan dadu',     colA: 0xef4444, colB: 0xfacc15 },
    naga:            { style: 'magma',        prompt: '🌋 Tap letuskan dadu',      colA: 0xef4444, colB: 0xf97316 },
    purba:           { style: 'magma',        prompt: '🌋 Tap letuskan dadu',      colA: 0xea580c, colB: 0x84cc16 },
    salju:           { style: 'gacha',        prompt: '❄️ Tap buka kubah es',      colA: 0x38bdf8, colB: 0xe0f2fe, variant: 'ice' },
    permen:          { style: 'gacha',        prompt: '🍭 Tap buka mesin gacha',   colA: 0xec4899, colB: 0xfacc15, variant: 'candy' },
    konoha:          { style: 'rasengan',     prompt: '🌀 Tap lepas Rasengan',     colA: 0x38bdf8, colB: 0xe0f2fe },
    nusantara:       { style: 'nusantara',    prompt: '🦅 Tap lepaskan dadu',      colA: 0xfacc15, colB: 0xdc2626 },
    angkasa:         { style: 'ufo',          prompt: '🛸 Tap jatuhkan dadu',      colA: 0x22d3ee, colB: 0xa855f7, variant: 'ufo' },
    kota:            { style: 'ufo',          prompt: '🏙️ Tap jatuhkan dadu',      colA: 0x38bdf8, colB: 0xf472b6, variant: 'holo' },
    taman:           { style: 'petal_vortex', prompt: '🌸 Tap jatuhkan dadu',      colA: 0x4ade80, colB: 0xf472b6 }
  };

  function getDiceThemeSpec() {
    const tid = typeof currentThemeId !== 'undefined' ? currentThemeId : 'kota';
    return ARENA_DICE_MAP[tid] || { style: 'petal_vortex', prompt: '👆 Tap jatuhkan dadu', colA: 0x38bdf8, colB: 0xfef08a };
  }

  function getEquippedShopSkin() {
    try {
      if (window.UT3DShop && typeof window.UT3DShop.getProfile === 'function') {
        const p = window.UT3DShop.getProfile();
        return (p && p.equipped && p.equipped.tornado) ? p.equipped.tornado : 'classic';
      }
    } catch (e) {}
    return 'classic';
  }

  // -----------------------------------------------------------------------
  // 3. BUILDER 9 MODEL 3D KOCOKAN DADU (RINGAN & BERSIH)
  // -----------------------------------------------------------------------
  let rollerRoot = null;
  let builtKey = '';
  let energyMats = []; // Material energi yang ikut berubah warna kalau pemain pakai Skin Toko!
  let animParts = {};
  const _rainbowCol = new THREE.Color();

  function hideOldShakerAndTornado() {
    if (typeof shakerGroup !== 'undefined' && shakerGroup) shakerGroup.visible = false;
    if (typeof shakerLid !== 'undefined' && shakerLid) shakerLid.visible = false;
    if (typeof scene !== 'undefined' && scene) {
      const oldT = scene.getObjectByName('ut3d_dice_tornado');
      if (oldT) oldT.visible = false;
    }
    const oldOv = document.getElementById('ut-tornado-tap-overlay');
    if (oldOv) oldOv.classList.add('hidden');
  }

  function ensureRollerProp(spec) {
    if (typeof scene === 'undefined' || !scene) return null;
    const key = `${spec.style}_${spec.variant || ''}_${spec.colA}`;
    if (!rollerRoot) {
      rollerRoot = new THREE.Group();
      rollerRoot.name = 'ut3d_themed_dice_roller';
      rollerRoot.visible = false;
      scene.add(rollerRoot);
    }
    if (builtKey === key) return rollerRoot;

    while (rollerRoot.children.length) rollerRoot.remove(rollerRoot.children[0]);
    builtKey = key;
    energyMats = [];
    animParts = { rings: [], sparks: [], wheels: [], lid: null, bubble: null, beam: null, saucer: null, barrel: null };

    const addEnergyMat = (hex, opacity = 0.72, isBasic = true) => {
      const m = isBasic
        ? new THREE.MeshBasicMaterial({ color: hex, transparent: opacity < 1, opacity, side: THREE.DoubleSide, depthWrite: opacity >= 1 })
        : new THREE.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: 0.55, roughness: 0.18, transparent: opacity < 1, opacity });
      m.userData._origHex = hex;
      m.userData._baseOp = opacity;
      energyMats.push(m);
      return m;
    };

    const st = spec.style;

    if (st === 'cannon') {
      // 💣 MERIAM KAPAL 3D (Dadu dikocok di dalam laras, lalu ditembakkan!)
      const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.72 });
      const ironMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.75, roughness: 0.28 });
      const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.80, roughness: 0.20 });
      const sparkMat = addEnergyMat(spec.colA, 0.92, true);

      const base = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.45, 1.9), woodMat);
      base.position.y = 0.35;
      [-0.92, 0.92].forEach(wx => [-0.58, 0.58].forEach(wz => {
        const w = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.16, 14), woodMat);
        w.rotation.z = Math.PI / 2; w.position.set(wx, 0.32, wz); rollerRoot.add(w);
      }));

      const barrelGrp = new THREE.Group();
      barrelGrp.position.set(0, 0.85, 0);
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.76, 2.3, 18), ironMat);
      body.position.y = 1.05;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.60, 0.10, 10, 22), goldMat);
      rim.rotation.x = Math.PI / 2; rim.position.y = 2.18;
      const glowRing = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.06, 8, 22), sparkMat);
      glowRing.rotation.x = Math.PI / 2; glowRing.position.y = 1.45;
      const fuse = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), sparkMat);
      fuse.position.set(0, 0.15, -0.82);
      barrelGrp.add(body, rim, glowRing, fuse);
      rollerRoot.add(base, barrelGrp);
      animParts.barrel = barrelGrp;
      animParts.sparks.push(fuse);
      animParts.rings.push(glowRing);
    } else if (st === 'bubble') {
      // 🫧 GELEMBUNG RAKSASA BAWAH LAUT
      const baseRing = new THREE.Mesh(new THREE.RingGeometry(0.65, 1.85, 28), addEnergyMat(spec.colA, 0.48));
      baseRing.rotation.x = -Math.PI / 2; baseRing.position.y = 0.08;
      const bMat = addEnergyMat(spec.colA, 0.34, false);
      const bubble = new THREE.Mesh(new THREE.SphereGeometry(2.15, 26, 22), bMat);
      bubble.position.y = 3.0;
      const shine = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.72 }));
      shine.position.set(-0.85, 0.92, 1.45);
      bubble.add(shine);
      const eqRing = new THREE.Mesh(new THREE.TorusGeometry(2.22, 0.06, 8, 28), addEnergyMat(spec.colB, 0.65));
      eqRing.rotation.x = Math.PI / 2 + 0.25; eqRing.position.y = 3.0;

      rollerRoot.add(baseRing, bubble, eqRing);
      animParts.bubble = bubble;
      animParts.rings.push(baseRing, eqRing);
      for (let i = 0; i < 14; i++) {
        const mb = new THREE.Mesh(new THREE.SphereGeometry(0.14 + (i % 3) * 0.06, 10, 8), addEnergyMat(i % 2 === 0 ? spec.colA : spec.colB, 0.65));
        mb.userData = { angle: (i / 14) * Math.PI * 2, h: Math.random(), rad: 1.4 + (i % 3) * 0.45, spd: 0.55 + (i % 4) * 0.16 };
        rollerRoot.add(mb); animParts.sparks.push(mb);
      }
    } else if (st === 'booster') {
      // 🏎️ PELONTAR TURBO HOT WHEELS / SIRKUIT BALAP
      const trackMat = new THREE.MeshStandardMaterial({ color: spec.colA, roughness: 0.25, metalness: 0.25 });
      const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55 });
      const neonMat = addEnergyMat(spec.colB, 0.85);

      const deck = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.26, 2.6), trackMat);
      deck.position.y = 0.16;
      const arch = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.12, 10, 26, Math.PI), neonMat);
      arch.position.set(0, 1.4, 0);
      rollerRoot.add(deck, arch);
      animParts.rings.push(arch);

      [-1.48, 1.48].forEach((wx, idx) => {
        const housing = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.3, 1.6), darkMat);
        housing.position.set(wx * 1.15, 0.85, 0);
        const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.55, 18), darkMat);
        wh.position.set(wx * 0.85, 0.85, 0);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.07, 8, 18), neonMat);
        rim.rotation.x = Math.PI / 2; rim.position.y = 0.28;
        wh.add(rim);
        wh.userData.dir = idx === 0 ? 1 : -1;
        rollerRoot.add(housing, wh);
        animParts.wheels.push(wh);
      });
      for (let i = 0; i < 16; i++) {
        const sp = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.10, 0.34), addEnergyMat(i % 2 === 0 ? spec.colA : spec.colB, 0.9));
        sp.userData = { angle: (i / 16) * Math.PI * 2, h: Math.random(), rad: 1.0 + (i % 3) * 0.45, spd: 0.95 + (i % 3) * 0.25 };
        rollerRoot.add(sp); animParts.sparks.push(sp);
      }
    } else if (st === 'magma') {
      // 🌋 KAWAH MAGMA BERAPI (NAGA & PURBA)
      const rockMat = new THREE.MeshStandardMaterial({ color: 0x292524, roughness: 0.90 });
      const lavaMat = addEnergyMat(spec.colA, 0.90);
      const glowMat = addEnergyMat(spec.colB, 0.72);

      const crater = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 2.35, 0.85, 10), rockMat);
      crater.position.y = 0.42;
      const pool = new THREE.Mesh(new THREE.CircleGeometry(1.55, 16), lavaMat);
      pool.rotation.x = -Math.PI / 2; pool.position.y = 0.86;
      const heatCone = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 1.3, 4.4, 16, 1, true), glowMat);
      heatCone.material.opacity = 0.22; heatCone.material.userData._baseOp = 0.22;
      heatCone.position.y = 3.0;
      rollerRoot.add(crater, pool, heatCone);
      animParts.rings.push(pool, heatCone);

      for (let i = 0; i < 18; i++) {
        const em = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), addEnergyMat(i % 2 === 0 ? 0xfef08a : spec.colA, 0.92));
        em.userData = { angle: (i / 18) * Math.PI * 2, h: Math.random(), rad: 0.65 + (i % 4) * 0.38, spd: 0.72 + (i % 4) * 0.18 };
        rollerRoot.add(em); animParts.sparks.push(em);
      }
    } else if (st === 'gacha') {
      // 🔮 KUBAH KRISTAL ES (SALJU) / MESIN GACHA PERMEN (PERMEN)
      const isCandy = spec.variant === 'candy';
      const baseMat = new THREE.MeshStandardMaterial({ color: isCandy ? 0xec4899 : 0x0284c7, roughness: 0.24, metalness: 0.28 });
      const trimMat = new THREE.MeshStandardMaterial({ color: isCandy ? 0xfacc15 : 0xe0f2fe, roughness: 0.22, metalness: 0.45 });
      const domeMat = addEnergyMat(isCandy ? 0xfbcfe8 : 0xbae6fd, 0.30, false);

      const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 2.0, 0.82, 24), baseMat);
      ped.position.y = 0.41;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.80, 0.12, 10, 26), trimMat);
      ring.rotation.x = Math.PI / 2; ring.position.y = 0.85;
      const dome = new THREE.Mesh(new THREE.SphereGeometry(2.05, 24, 20), domeMat);
      dome.position.y = 2.65;

      const lid = new THREE.Group();
      lid.position.y = 4.65;
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.15, 0.35, 18), baseMat);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), trimMat); knob.position.y = 0.32;
      lid.add(cap, knob);

      rollerRoot.add(ped, ring, dome, lid);
      animParts.bubble = dome;
      animParts.lid = lid;
      animParts.rings.push(ring);

      for (let i = 0; i < 12; i++) {
        const cHex = isCandy ? [0xf43f5e, 0xfacc15, 0x38bdf8, 0x4ade80][i % 4] : (i % 2 === 0 ? 0xffffff : 0x7dd3fc);
        const bit = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), addEnergyMat(cHex, 0.88));
        bit.userData = { angle: (i / 12) * Math.PI * 2, h: Math.random(), rad: 1.35 + (i % 3) * 0.25, spd: 0.5 + (i % 3) * 0.18 };
        rollerRoot.add(bit); animParts.sparks.push(bit);
      }
    } else if (st === 'rasengan') {
      // 🌀 PUSARAN CHAKRA RASENGAN (DESA KONOHA)
      const coreMat = addEnergyMat(0x38bdf8, 0.38);
      const core = new THREE.Mesh(new THREE.SphereGeometry(1.85, 22, 18), coreMat);
      core.position.y = 3.1;
      rollerRoot.add(core);
      animParts.bubble = core;

      for (let i = 0; i < 5; i++) {
        const r = new THREE.Mesh(new THREE.TorusGeometry(1.95 + (i % 2) * 0.28, 0.065, 8, 28), addEnergyMat(i % 2 === 0 ? 0xe0f2fe : 0x0ea5e9, 0.78));
        r.position.y = 3.1;
        r.rotation.set(i * 0.65, i * 0.9, i * 0.4);
        r.userData.rotSpd = 6.5 + i * 1.4;
        rollerRoot.add(r); animParts.rings.push(r);
      }
      const floorSeal = new THREE.Mesh(new THREE.RingGeometry(0.7, 1.95, 28), addEnergyMat(0x38bdf8, 0.55));
      floorSeal.rotation.x = -Math.PI / 2; floorSeal.position.y = 0.08;
      rollerRoot.add(floorSeal); animParts.rings.push(floorSeal);
    } else if (st === 'nusantara') {
      // 🦅 CAKRA EMAS MERAH-PUTIH & LAMPION (ARENA NUSANTARA)
      const cols = [0xfacc15, 0xdc2626, 0xf8fafc, 0xfacc15];
      for (let i = 0; i < 4; i++) {
        const r = new THREE.Mesh(new THREE.TorusGeometry(1.25 + i * 0.34, 0.075, 10, 28), addEnergyMat(cols[i], 0.82));
        r.rotation.x = Math.PI / 2 + (i % 2 === 0 ? 0.18 : -0.18);
        r.position.y = 1.0 + i * 1.05;
        r.userData.rotSpd = (i % 2 === 0 ? 1 : -1) * (4.5 + i);
        rollerRoot.add(r); animParts.rings.push(r);
      }
      const lanGeo = new THREE.CylinderGeometry(0.16, 0.12, 0.30, 8);
      for (let i = 0; i < 12; i++) {
        const lan = new THREE.Mesh(lanGeo, addEnergyMat(i % 2 === 0 ? 0xfde047 : 0xf97316, 0.90));
        lan.userData = { angle: (i / 12) * Math.PI * 2, h: Math.random(), rad: 1.55 + (i % 3) * 0.38, spd: 0.45 + (i % 3) * 0.15 };
        rollerRoot.add(lan); animParts.sparks.push(lan);
      }
    } else if (st === 'ufo') {
      // 🛸 SINAR UFO (ANGKASA) / HOLOGRAM NEON (KOTA PAHLAWAN)
      const isUfo = spec.variant === 'ufo';
      const saucer = new THREE.Group();
      saucer.position.y = 5.65;
      const bodyMat = new THREE.MeshStandardMaterial({ color: isUfo ? 0x94a3b8 : 0x1e293b, metalness: 0.78, roughness: 0.20 });
      const rimMat = addEnergyMat(spec.colA, 0.90);
      if (isUfo) {
        const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.95, 0.42, 24), bodyMat);
        const dome = new THREE.Mesh(new THREE.SphereGeometry(0.88, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), addEnergyMat(spec.colB, 0.85));
        dome.position.y = 0.18;
        const rim = new THREE.Mesh(new THREE.TorusGeometry(1.92, 0.08, 8, 28), rimMat);
        rim.rotation.x = Math.PI / 2; rim.position.y = -0.10;
        saucer.add(disc, dome, rim);
      } else {
        const ring1 = new THREE.Mesh(new THREE.TorusGeometry(1.85, 0.10, 10, 28), rimMat); ring1.rotation.x = Math.PI / 2;
        const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.30, 0.07, 8, 24), addEnergyMat(spec.colB, 0.88)); ring2.rotation.x = Math.PI / 2; ring2.position.y = -0.25;
        saucer.add(ring1, ring2);
      }
      const beamMat = addEnergyMat(spec.colA, 0.22);
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 2.25, 5.4, 22, 1, true), beamMat);
      beam.position.y = 2.8;
      const floorRing = new THREE.Mesh(new THREE.RingGeometry(0.8, 2.1, 28), addEnergyMat(spec.colB, 0.55));
      floorRing.rotation.x = -Math.PI / 2; floorRing.position.y = 0.08;

      rollerRoot.add(saucer, beam, floorRing);
      animParts.saucer = saucer;
      animParts.beam = beam;
      animParts.rings.push(floorRing);
    } else {
      // 🌸 TOPAN KELOPAK BUNGA (TAMAN CERIA & DEFAULT)
      const cone = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 0.34, 5.6, 20, 1, true), addEnergyMat(spec.colA, 0.22));
      cone.position.y = 2.85;
      rollerRoot.add(cone); animParts.rings.push(cone);
      for (let i = 0; i < 5; i++) {
        const frac = i / 4;
        const r = new THREE.Mesh(new THREE.TorusGeometry(0.65 + frac * 1.75, 0.055, 8, 24), addEnergyMat(i % 2 === 0 ? spec.colA : spec.colB, 0.62));
        r.rotation.x = Math.PI / 2 + 0.14; r.position.y = 0.55 + frac * 4.5;
        r.userData.rotSpd = (i % 2 === 0 ? 6 : -6);
        rollerRoot.add(r); animParts.rings.push(r);
      }
      const pCols = [0xf472b6, 0xfacc15, 0x4ade80, 0x38bdf8, 0xffffff];
      for (let i = 0; i < 20; i++) {
        const pt = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 0.22), addEnergyMat(pCols[i % pCols.length], 0.90));
        pt.userData = { angle: (i / 20) * Math.PI * 2, h: Math.random(), rad: 0.75 + (i % 4) * 0.45, spd: 0.52 + (i % 3) * 0.20 };
        rollerRoot.add(pt); animParts.sparks.push(pt);
      }
    }

    return rollerRoot;
  }

  function applyShopTintAndOpacity(alpha, nowSec) {
    const a = Math.max(0, Math.min(1, alpha));
    const skin = getEquippedShopSkin();
    const hue = (nowSec * 0.45) % 1;

    for (let i = 0; i < energyMats.length; i++) {
      const m = energyMats[i];
      const baseOp = m.userData._baseOp !== undefined ? m.userData._baseOp : 0.72;
      m.opacity = baseOp * a;
      if (skin === 'fire') {
        m.color.setHex(i % 3 === 0 ? 0xfef08a : (i % 2 === 0 ? 0xf97316 : 0xef4444));
      } else if (skin === 'galaxy') {
        m.color.setHex(i % 3 === 0 ? 0x38bdf8 : (i % 2 === 0 ? 0xa855f7 : 0xe879f9));
      } else if (skin === 'rainbow') {
        _rainbowCol.setHSL((hue + i * 0.09) % 1, 0.95, 0.60);
        m.color.copy(_rainbowCol);
      } else if (m.userData._origHex !== undefined) {
        m.color.setHex(m.userData._origHex);
      }
      if (m.emissive && m.isMeshStandardMaterial) m.emissive.copy(m.color);
    }
  }

  function updatePropMotion(spec, elapsed, dt, mult = 1.0) {
    if (!rollerRoot || !rollerRoot.visible) return;
    const st = spec.style;

    if (animParts.barrel) {
      // Meriam bergetar kuat saat mengisi mesiu
      animParts.barrel.rotation.z = Math.sin(elapsed * 28) * 0.05 * mult;
      animParts.barrel.rotation.x = Math.cos(elapsed * 22) * 0.04 * mult;
    }
    if (animParts.bubble) {
      const w = 1 + Math.sin(elapsed * 8) * 0.045;
      animParts.bubble.scale.set(w, 1 / Math.sqrt(w), w);
      animParts.bubble.rotation.y += dt * (st === 'rasengan' ? 7.5 : 1.4) * mult;
    }
    if (animParts.lid) {
      animParts.lid.position.y = 4.65 + Math.abs(Math.sin(elapsed * 14)) * 0.16;
    }
    if (animParts.saucer) {
      animParts.saucer.rotation.y += dt * 4.5 * mult;
      animParts.saucer.position.y = 5.65 + Math.sin(elapsed * 4.2) * 0.16;
    }
    if (animParts.beam) {
      animParts.beam.rotation.y -= dt * 3.0 * mult;
    }
    animParts.wheels.forEach(w => { w.rotation.y += dt * 16 * (w.userData.dir || 1) * mult; });
    animParts.rings.forEach((r, idx) => {
      if (st === 'rasengan') {
        r.rotation.x += dt * (r.userData.rotSpd || 6) * mult;
        r.rotation.y += dt * 4.5 * mult;
      } else {
        r.rotation.z += dt * (r.userData.rotSpd || (idx % 2 === 0 ? 4.5 : -4.5)) * mult;
      }
    });
    animParts.sparks.forEach(sp => {
      const ud = sp.userData;
      if (ud.spd) {
        ud.h = (ud.h + ud.spd * dt * mult) % 1;
        ud.angle += 4.2 * dt * mult;
        sp.position.set(Math.cos(ud.angle) * ud.rad, 0.55 + ud.h * 4.6, Math.sin(ud.angle) * ud.rad);
        sp.rotation.set(ud.angle, ud.angle * 1.3, ud.h * 5);
      } else {
        sp.scale.setScalar(0.85 + Math.sin(elapsed * 22) * 0.35);
      }
    });
  }

  // -----------------------------------------------------------------------
  // 4. OVERLAY KETUK MINI & TRANSPARAN (MEPET TEPI BAWAH, ANTI-NUTUP!)
  // -----------------------------------------------------------------------
  function ensureCompactTapOverlay() {
    let ov = document.getElementById('ut-dice-tap-overlay');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'ut-dice-tap-overlay';
      ov.className = 'hidden fixed inset-0 z-40 flex items-end justify-center select-none';
      ov.style.touchAction = 'manipulation';
      ov.innerHTML = `<div id="ut-dice-tap-pill" class="rounded-full bg-slate-900/75 backdrop-blur-md text-white font-display font-bold border border-white/50 shadow-lg pointer-events-none whitespace-nowrap"></div>`;
      document.body.appendChild(ov);
    }
    return ov;
  }

  function playThemeChargeSfx(style) {
    if (typeof sfx === 'undefined' || sfx.muted) return;
    if (style === 'booster') sfx.playCarNos();
    else if (style === 'rasengan') sfx.playRasengan();
    else if (style === 'ufo') sfx.playRepulsor();
    else if (style === 'bubble') sfx.playTone(420, 0.16, 'sine', 0.11, 780);
    else sfx.playChargeUp();
  }

  function playThemeTickSfx(style) {
    if (typeof sfx === 'undefined' || sfx.muted) return;
    if (style === 'cannon') sfx.playTone(170 + Math.random() * 60, 0.05, 'triangle', 0.06, 95);
    else if (style === 'bubble') sfx.playTone(540 + Math.random() * 240, 0.05, 'sine', 0.05, 860);
    else if (style === 'booster') sfx.playTone(220 + Math.random() * 90, 0.05, 'sawtooth', 0.045, 360);
    else if (style === 'ufo') sfx.playTone(620 + Math.random() * 180, 0.05, 'sine', 0.045, 480);
    else if (style === 'gacha') sfx.playTone(460 + Math.random() * 260, 0.045, 'triangle', 0.06, 260);
    else sfx.playTone(340 + Math.random() * 160, 0.045, 'triangle', 0.05, 220);
  }

  function playThemeReleaseSfx(style) {
    if (typeof sfx === 'undefined' || sfx.muted) return;
    if (style === 'cannon' || style === 'magma') sfx.playHulkSmash();
    else if (style === 'bubble') sfx.playTone(680, 0.14, 'sine', 0.14, 1320);
    else if (style === 'booster') sfx.playCarNos();
    else if (style === 'rasengan') sfx.playShockwave();
    else if (style === 'gacha') sfx.playBonusSix();
    else sfx.playShockwave();
  }

  // -----------------------------------------------------------------------
  // 5. OVERRIDE animateDiceRoll DENGAN 9 GAYA BERTEMA ARENA + TAP RAMPING
  // -----------------------------------------------------------------------
  animateDiceRoll = function (results) {
    return new Promise(resolve => {
      try {
        if (!Array.isArray(diceMeshes) || !diceMeshes.length) { resolve(); return; }
        const spec = getDiceThemeSpec();
        const prop = ensureRollerProp(spec);
        if (!prop) { resolve(); return; }

        hideOldShakerAndTornado();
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
          if (active) { d.position.set(0, baseY + 1.0, 0); d.scale.setScalar(0.45); }
          else { d.position.set(0, -50, 0); }
        });

        prop.position.set(0, baseY, 0);
        prop.scale.set(0.05, 0.05, 0.05);
        prop.visible = true;
        applyShopTintAndOpacity(1, performance.now() * 0.001);

        if (autoCamera && typeof focusCameraOn === 'function') {
          focusCameraOn(new THREE.Vector3(0, displayY + 0.6, 0), new THREE.Vector3(0, 8.8, 10.6));
        }
        playThemeChargeSfx(spec.style);
        if (typeof spawnShockwaveRing === 'function') {
          spawnShockwaveRing(new THREE.Vector3(0, baseY + 0.15, 0), spec.colA, 3.4, 0.50);
        }

        const overlay = ensureCompactTapOverlay();
        const pill = document.getElementById('ut-dice-tap-pill');
        let phase = 'spin';
        let startTs = null, lastFrameTs = null, dropStartTs = null, lastTickTs = 0;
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

          playThemeReleaseSfx(spec.style);
          if (typeof screenShake !== 'undefined') screenShake = Math.max(screenShake, 0.14);
          if (typeof spawnShockwaveRing === 'function') {
            spawnShockwaveRing(new THREE.Vector3(0, displayY + 1.0, 0), spec.colA, 4.2, 0.52);
          }
          if (typeof spawnBurstParticles === 'function') {
            const pKind = (spec.style === 'cannon' || spec.style === 'rasengan') ? 'dust' : 'ladder';
            spawnBurstParticles(new THREE.Vector3(0, displayY + 0.9, 0), pKind, 22);
          }
          if (autoCamera && typeof focusCameraOn === 'function') {
            focusCameraOn(new THREE.Vector3(0, displayY, 0), new THREE.Vector3(0, 8.0, 5.8));
          }
        }

        function onKeyDrop(e) {
          if (e.code === 'Space' && phase === 'spin' && canHumanTap && startTs && (performance.now() - startTs) > 380) {
            e.preventDefault();
            triggerDrop();
          }
        }

        const armTimer = setTimeout(() => {
          if (phase !== 'spin' || resolved) return;
          if (canHumanTap) {
            if (pill) {
              pill.textContent = spec.prompt;
              pill.className = 'rounded-full bg-slate-900/78 backdrop-blur-md text-white font-display font-bold border border-amber-300/80 shadow-lg pointer-events-none whitespace-nowrap';
            }
            overlay.style.pointerEvents = 'auto';
            overlay.classList.remove('hidden');
            overlay.onpointerdown = (ev) => { ev.preventDefault(); triggerDrop(); };
            window.addEventListener('keydown', onKeyDrop);
          } else {
            if (pill) {
              pill.textContent = '⏳ Mengocok dadu...';
              pill.className = 'rounded-full bg-slate-900/65 backdrop-blur-sm text-sky-200 font-display font-bold border border-white/30 shadow pointer-events-none whitespace-nowrap';
            }
            overlay.style.pointerEvents = 'none';
            overlay.classList.remove('hidden');
          }
        }, 360);

        const autoDropMs = canHumanTap ? (isMabar ? 3200 : 6500) : 1150;
        const autoDropTimer = setTimeout(() => {
          if (phase === 'spin' && !resolved) triggerDrop();
        }, autoDropMs);

        function finishAll() {
          if (resolved) return;
          resolved = true;
          clearTimeout(armTimer);
          clearTimeout(autoDropTimer);
          cleanupListeners();
          prop.visible = false;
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
            const growT = Math.min(1, elapsed / 0.40);
            const easeGrow = 1 - Math.pow(1 - growT, 3);
            prop.scale.setScalar(easeGrow);
            applyShopTintAndOpacity(easeGrow, now * 0.001);
            updatePropMotion(spec, elapsed, dt, 1.15);

            if (now - lastTickTs > 170) {
              lastTickTs = now;
              playThemeTickSfx(spec.style);
            }

            // Posisi orbit dadu disesuaikan bentuk masing-masing kocokan!
            for (let i = 0; i < activeCount; i++) {
              const d = diceMeshes[i];
              const ang = elapsed * (spec.style === 'gacha' ? 5.2 : 7.0) + (i * Math.PI);
              let rad = (activeCount === 1 ? 0.55 : 1.10) * easeGrow;
              let targetH = displayY + 1.2 + Math.sin(elapsed * 4.8 + i * 2.1) * 0.45;

              if (spec.style === 'cannon') {
                rad = (activeCount === 1 ? 0.15 : 0.36) * easeGrow;
                targetH = baseY + 2.95 + Math.abs(Math.sin(elapsed * 12 + i)) * 0.35;
              } else if (spec.style === 'gacha' || spec.style === 'bubble') {
                rad = (activeCount === 1 ? 0.42 : 0.85) * easeGrow;
                targetH = baseY + 2.75 + Math.sin(elapsed * 7.5 + i * 2.4) * 0.52;
              } else if (spec.style === 'booster') {
                rad = (activeCount === 1 ? 0.28 : 0.68) * easeGrow;
                targetH = baseY + 1.45 + Math.abs(Math.sin(elapsed * 11 + i)) * 0.42;
              } else if (spec.style === 'ufo') {
                rad = (activeCount === 1 ? 0.48 : 0.96) * easeGrow;
                targetH = baseY + 3.15 + Math.sin(elapsed * 3.5 + i * 1.8) * 0.40;
              }

              const curY = THREE.MathUtils.lerp(baseY + 0.6, targetH, easeGrow);
              d.position.set(Math.cos(ang) * rad, curY, Math.sin(ang) * rad);
              d.rotation.x += dt * 11.0;
              d.rotation.y += dt * 12.5;
              d.rotation.z += dt * 8.0;
              d.scale.setScalar(THREE.MathUtils.lerp(0.45, 1.15, easeGrow));
            }
            requestAnimationFrame(step);
          } else {
            const dropDur = 960;
            const p = Math.max(0, Math.min(1, (now - dropStartTs) / dropDur));

            if (p < 0.38) {
              const fadeP = p / 0.38;
              if (spec.style === 'ufo' && animParts.saucer) {
                animParts.saucer.position.y = 5.65 + fadeP * 4.5;
              } else if (spec.style === 'gacha' && animParts.lid) {
                animParts.lid.position.y = 4.65 + fadeP * 3.6;
              }
              const burstSc = spec.style === 'bubble' ? (1 + fadeP * 0.65) : (1 - fadeP * 0.35);
              prop.scale.setScalar(Math.max(0.08, burstSc));
              applyShopTintAndOpacity(1 - fadeP, now * 0.001);
              updatePropMotion(spec, elapsed, dt, 1.8);
            } else {
              prop.visible = false;
            }

            const xzEase = 1 - Math.pow(1 - Math.min(1, p / 0.72), 2.5);
            const rotEase = 1 - Math.pow(1 - Math.min(1, p / 0.88), 3);
            const rem = 1 - rotEase;
            const finalScale = activeCount === 1 ? 1.55 : 1.35;

            let bounceAdd = 0, fallFrac = 1;
            const launchArc = (spec.style === 'cannon' || spec.style === 'magma' || spec.style === 'booster') ? 1.65 : 0.65;
            if (p < 0.44) {
              const fp = p / 0.44;
              fallFrac = fp * fp;
              bounceAdd = Math.sin(fp * Math.PI) * launchArc;
            } else if (p < 0.72) {
              if (!b1Done) {
                b1Done = true;
                if (typeof sfx !== 'undefined') sfx.playDiceBounce(1.0);
                if (typeof spawnBurstParticles === 'function') spawnBurstParticles(new THREE.Vector3(0, displayY - 0.3, 0), 'dust', 10);
              }
              bounceAdd = Math.sin(((p - 0.44) / 0.28) * Math.PI) * 1.35;
            } else if (p < 0.90) {
              if (!b2Done) { b2Done = true; if (typeof sfx !== 'undefined') sfx.playDiceBounce(0.55); }
              bounceAdd = Math.sin(((p - 0.72) / 0.18) * Math.PI) * 0.40;
            } else {
              if (!settleDone) {
                settleDone = true;
                if (typeof sfx !== 'undefined') sfx.playDiceBounce(0.3);
                if (typeof spawnBurstParticles === 'function') spawnBurstParticles(new THREE.Vector3(0, displayY, 0), 'ladder', 20);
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
              ? finalScale + Math.sin(((p - 0.90) / 0.10) * Math.PI) * 0.18
              : THREE.MathUtils.lerp(1.15, finalScale, Math.min(1, p / 0.90));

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
        console.error('Themed dice roll err:', err);
        isShakingDice = false;
        resolve();
      }
    });
  };
})();
