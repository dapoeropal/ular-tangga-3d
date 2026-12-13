// =========================================================================
// ARENA-MECHANICS.JS — 7 MEKANIK NAIK-TURUN BERTEMA ARENA + MODE ULAR TANGGA ORI
// + PORTAL MISTERI (GACHA) + QUICK-TIME DODGE 1 DETIK (ON/OFF DI TAB ARENA)
// =========================================================================
(function applyThemedArenaMechanics() {
  if (window.__UT3D_ARENA_MECHANICS_LOADED) return;
  window.__UT3D_ARENA_MECHANICS_LOADED = true;

  // -----------------------------------------------------------------------
  // 1. PENGATURAN MODE RINTANGAN (TERSIMPAN OTOMATIS DI HP)
  // -----------------------------------------------------------------------
  let mechanicMode = (() => {
    try { return localStorage.getItem('ut3d_mech_mode') === 'ori' ? 'ori' : 'themed'; }
    catch (e) { return 'themed'; }
  })();
  let portalMisteriEnabled = (() => {
    try { return localStorage.getItem('ut3d_portal_misteri') !== '0'; }
    catch (e) { return true; }
  })();
  let qteDodgeEnabled = (() => {
    try { return localStorage.getItem('ut3d_qte_dodge') !== '0'; }
    catch (e) { return true; }
  })();

  const ARENA_MECH_MAP = {
    bajak_laut:      { up: 'cannon',     down: 'whirlpool', label: '💣 Meriam & 🐙 Pusaran Air' },
    pantai:          { up: 'cannon',     down: 'whirlpool', label: '💣 Meriam & 🐙 Pusaran Air' },
    bikinibottom:    { up: 'bubble',     down: 'jellyfish', label: '🫧 Gelembung & 🪼 Ubur-Ubur' },
    laut:            { up: 'bubble',     down: 'jellyfish', label: '🫧 Gelembung & 🪼 Ubur-Ubur' },
    salju:           { up: 'trampoline', down: 'snowball',  label: '🏂 Trampolin & ⛄ Bola Salju' },
    permen:          { up: 'trampoline', down: 'snowball',  label: '🍩 Trampolin & 🍬 Bola Permen' },
    hotwheels_track: { up: 'firering',   down: 'oil',       label: '🔥 Cincin Api & 🛢️ Oli Licin' },
    balap:           { up: 'firering',   down: 'oil',       label: '🔥 Cincin Api & 🛢️ Oli Licin' },
    nusantara:       { up: 'carrier',    down: 'tornado',   label: '🦅 Garuda & 🌪️ Angin Puyuh' },
    kota:            { up: 'carrier',    down: 'tornado',   label: '🚁 Drone & 🌪️ Angin Puyuh' },
    konoha:          { up: 'portal',     down: 'blackhole', label: '🌀 Portal Jutsu & 🕳️ Lubang Hitam' },
    angkasa:         { up: 'portal',     down: 'blackhole', label: '🌀 Warp Portal & 🕳️ Black Hole' },
    purba:           { up: 'zipline',    down: 'ori',       label: '🚡 Zipline & 🐍 Ular Purba' },
    taman:           { up: 'zipline',    down: 'ori',       label: '🚡 Zipline & 🐍 Ular Taman' },
    naga:            { up: 'jetpack',    down: 'chasm',     label: '🚀 Jetpack & 🕳️ Jurang Lahar' }
  };

  function getActiveMechanic(themeId) {
    if (mechanicMode === 'ori') {
      return { up: 'ori', down: 'ori', label: '🪜 Tangga & 🐍 Ular Ori' };
    }
    const tid = themeId || (typeof currentThemeId !== 'undefined' ? currentThemeId : 'kota');
    return ARENA_MECH_MAP[tid] || { up: 'ori', down: 'ori', label: '🪜 Tangga & 🐍 Ular Ori' };
  }
  window.getArenaMechanic = getActiveMechanic;

  // Override isJetpackChasmArena agar mode Ori memaksa Ular & Tangga asli di SEMUA arena
  if (typeof isJetpackChasmArena === 'function') {
    isJetpackChasmArena = function (themeId) {
      if (mechanicMode === 'ori') return false;
      const m = getActiveMechanic(themeId);
      return m.up === 'jetpack' && m.down === 'chasm';
    };
    window.isJetpackChasmArena = isJetpackChasmArena;
  }

  // -----------------------------------------------------------------------
  // 2. TEKSTUR & PEMBANTU 3D RINGAN (60FPS HP FRIENDLY)
  // -----------------------------------------------------------------------
  const texCache = {};
  function makeMechTex(key, w, h, drawFn) {
    if (texCache[key]) return texCache[key];
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    drawFn(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.needsUpdate = true;
    texCache[key] = t;
    return t;
  }

  function getWhirlpoolTex() {
    return makeMechTex('whirlpool_tex', 256, 256, (ctx, w, h) => {
      const g = ctx.createRadialGradient(128, 128, 12, 128, 128, 124);
      g.addColorStop(0.0, '#082f49');
      g.addColorStop(0.45, '#0284c7');
      g.addColorStop(0.80, '#38bdf8');
      g.addColorStop(1.0, 'rgba(56,189,248,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(128, 128, 124, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#e0f2fe'; ctx.lineWidth = 7; ctx.lineCap = 'round';
      for (let arm = 0; arm < 4; arm++) {
        ctx.beginPath();
        for (let s = 0; s < 36; s++) {
          const f = s / 36, a = arm * (Math.PI / 2) + f * Math.PI * 2.4, r = 14 + f * 96;
          const x = 128 + Math.cos(a) * r, y = 128 + Math.sin(a) * r;
          if (s === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    });
  }

  function getOilTex() {
    return makeMechTex('oil_slick_tex', 256, 256, (ctx) => {
      ctx.clearRect(0, 0, 256, 256);
      const g = ctx.createRadialGradient(118, 118, 16, 128, 128, 116);
      g.addColorStop(0.0, '#020617');
      g.addColorStop(0.45, '#1e1b4b');
      g.addColorStop(0.68, '#0f766e');
      g.addColorStop(0.84, '#581c87');
      g.addColorStop(1.0, 'rgba(2,6,23,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(128, 128, 114, 96, 0.3, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  function makeCarrier3D(isGaruda) {
    const g = new THREE.Group();
    if (isGaruda) {
      const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xd97706, emissiveIntensity: 0.35, metalness: 0.72, roughness: 0.22 });
      const bronzeMat = new THREE.MeshStandardMaterial({ color: 0xb45309, metalness: 0.55, roughness: 0.32 });
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), bronzeMat);
      body.scale.set(0.85, 0.80, 1.55);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), goldMat);
      head.position.set(0, 0.14, 0.32);
      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.18, 6), goldMat);
      beak.rotation.x = Math.PI / 2 + 0.2; beak.position.set(0, 0.12, 0.48);
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.42, 4), goldMat);
      tail.rotation.x = -Math.PI / 2; tail.scale.set(1.2, 1.0, 0.28); tail.position.set(0, 0.02, -0.46);
      g.add(body, head, beak, tail);

      const wingL = new THREE.Group(); wingL.position.set(-0.18, 0.08, 0.04);
      const wingR = new THREE.Group(); wingR.position.set( 0.18, 0.08, 0.04);
      [[-1, wingL], [1, wingR]].forEach(([s, wg]) => {
        const w1 = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.05, 0.32), goldMat);
        w1.position.set(s * 0.32, 0.02, 0);
        const w2 = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.48, 4), bronzeMat);
        w2.rotation.z = s * -Math.PI / 2; w2.scale.set(0.3, 1.0, 1.2);
        w2.position.set(s * 0.78, 0.02, -0.04);
        wg.add(w1, w2);
        g.add(wg);
      });
      g.userData.wingL = wingL; g.userData.wingR = wingR;
    } else {
      // Drone Sci-Fi Kota Pahlawan
      const bodyMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.75, roughness: 0.22 });
      const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45 });
      const cyanMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), bodyMat);
      core.scale.set(1.25, 0.55, 1.35);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), cyanMat);
      eye.position.set(0, -0.04, 0.24);
      const beam = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.95, 14, 1, true), new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }));
      beam.position.y = -0.58;
      g.add(core, eye, beam);

      const rotors = [];
      [[-0.36, 0.30], [0.36, 0.30], [-0.36, -0.30], [0.36, -0.30]].forEach(([rx, rz]) => {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.04, 0.42), darkMat);
        arm.position.set(rx * 0.55, 0.02, rz * 0.55); arm.rotation.y = Math.atan2(rx, rz);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.024, 6, 16), cyanMat);
        ring.rotation.x = Math.PI / 2; ring.position.set(rx, 0.06, rz);
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.015, 0.04), darkMat);
        blade.position.set(rx, 0.07, rz);
        g.add(arm, ring, blade);
        rotors.push(blade);
      });
      g.userData.rotors = rotors;
    }
    return g;
  }

  // -----------------------------------------------------------------------
  // 3. BUILDER 3D MEKANIK NAIK (PENGGANTI TANGGA SESUAI ARENA)
  // -----------------------------------------------------------------------
  const _origBuildLadders = typeof buildLadders === 'function' ? buildLadders : null;
  if (_origBuildLadders) {
    buildLadders = function (theme) {
      const mech = getActiveMechanic(theme && theme.id);
      if (mech.up === 'ori' || mech.up === 'jetpack') {
        _origBuildLadders(theme);
        return;
      }

      clearGroup(laddersGroup);
      ladderPaths = {};
      animatedLadders = [];

      const up = new THREE.Vector3(0, 1, 0);
      const isCandy = theme && theme.id === 'permen';
      const isKonoha = theme && theme.id === 'konoha';
      const isGaruda = theme && theme.id === 'nusantara';

      LADDERS.forEach((ladder, lIdx) => {
        const start = getTilePosition(ladder.start), end = getTilePosition(ladder.end);
        start.y += 0.06; end.y += 0.10;
        const isMega = !!ladder.isMega;
        const isOneTime = !!ladder.oneTime;
        const dir = new THREE.Vector3().subVectors(end, start);
        const length = dir.length();
        if (length < 0.2) return;

        const flatDir = new THREE.Vector3(dir.x, 0, dir.z);
        if (flatDir.lengthSq() < 0.001) flatDir.set(0, 0, 1); else flatDir.normalize();
        const yaw = Math.atan2(flatDir.x, flatDir.z);

        const arcH = mech.up === 'zipline'
          ? 0.65
          : (isMega ? Math.max(3.8, ladder.arcHeight || 3.8) : Math.max(2.6, ladder.arcHeight || 2.6));
        const mid = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
        mid.y = Math.max(start.y, end.y) + arcH;
        const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
        ladderPaths[ladder.start] = { startVec: start.clone(), endVec: end.clone(), curve, isMega, oneTime: isOneTime, mechUp: mech.up };

        const grp = new THREE.Group();
        const accentCol = isMega ? 0xfacc15 : (isOneTime ? 0xf472b6 : 0x38bdf8);

        // Cincin tujuan di kotak atas (warna hijau terang biar gampang dibaca)
        const endPad = new THREE.Mesh(
          new THREE.TorusGeometry(0.46, 0.045, 8, 22),
          new THREE.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.82 })
        );
        endPad.rotation.x = Math.PI / 2;
        endPad.position.set(end.x, end.y + 0.03, end.z);
        grp.add(endPad);

        // Titik panduan lintasan tipis (kecuali Zipline yang sudah punya kabel 3D)
        if (mech.up !== 'zipline') {
          const dotGeo = new THREE.SphereGeometry(0.065, 6, 6);
          const dotMat = new THREE.MeshBasicMaterial({ color: accentCol, transparent: true, opacity: 0.55 });
          for (let s = 1; s <= 6; s++) {
            const pt = curve.getPointAt(s / 7);
            const dot = new THREE.Mesh(dotGeo, dotMat);
            dot.position.copy(pt);
            grp.add(dot);
          }
        }

        const animItem = {
          group: grp, curve, startPos: start.clone(), endPos: end.clone(),
          endPortalMesh: endPad, mechUp: mech.up, phase: lIdx * 1.15
        };

        if (mech.up === 'cannon') {
          // 💣 MERIAM KAPAL 3D
          const cGrp = new THREE.Group();
          cGrp.position.set(start.x, start.y, start.z);
          cGrp.rotation.y = yaw;
          const ironMat = new THREE.MeshStandardMaterial({ color: isMega ? 0xfacc15 : 0x1e293b, metalness: 0.78, roughness: 0.25 });
          const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.75 });
          const base = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.20, 0.58), woodMat);
          base.position.y = 0.16;
          [-0.29, 0.29].forEach(wx => [-0.18, 0.18].forEach(wz => {
            const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 10), woodMat);
            wh.rotation.z = Math.PI / 2; wh.position.set(wx, 0.11, wz); cGrp.add(wh);
          }));
          const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.19, 0.88, 14), ironMat);
          barrel.rotation.x = Math.PI / 3.0; barrel.position.set(0, 0.44, 0.12);
          const rim = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.032, 8, 16), new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.8 }));
          rim.rotation.x = -Math.PI / 6; rim.position.set(0, 0.65, 0.50);
          const fuse = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), new THREE.MeshBasicMaterial({ color: 0xf97316 }));
          fuse.position.set(0, 0.34, -0.32);
          cGrp.add(base, barrel, rim, fuse);
          grp.add(cGrp);
          animItem.customProp = cGrp; animItem.spark = fuse;
        } else if (mech.up === 'bubble') {
          // 🫧 GELEMBUNG RAKSASA
          const bMat = new THREE.MeshStandardMaterial({
            color: isMega ? 0xfef08a : 0xbae6fd,
            emissive: isMega ? 0xf59e0b : 0x38bdf8,
            emissiveIntensity: 0.35, roughness: 0.05, metalness: 0.15,
            transparent: true, opacity: 0.46, depthWrite: false
          });
          const bub = new THREE.Mesh(new THREE.SphereGeometry(0.56, 20, 16), bMat);
          bub.position.set(start.x, start.y + 0.68, start.z);
          const hi = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.78 }));
          hi.position.set(-0.20, 0.22, 0.38); bub.add(hi);
          const pad = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.045, 8, 22), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
          pad.rotation.x = Math.PI / 2; pad.position.set(start.x, start.y + 0.04, start.z);
          grp.add(bub, pad);
          animItem.customProp = bub; animItem.portalMesh = pad;
        } else if (mech.up === 'trampoline') {
          // 🍩 TRAMPOLIN EMPUK / SKI JUMP
          const tGrp = new THREE.Group();
          tGrp.position.set(start.x, start.y, start.z);
          const rimCol = isMega ? 0xfacc15 : (isCandy ? 0xec4899 : 0x0284c7);
          const matCol = isCandy ? 0xfef08a : 0xe0f2fe;
          const rim = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.085, 10, 24), new THREE.MeshStandardMaterial({ color: rimCol, roughness: 0.28 }));
          rim.rotation.x = Math.PI / 2; rim.position.y = 0.24;
          const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.08, 22), new THREE.MeshStandardMaterial({ color: matCol, roughness: 0.45 }));
          pad.position.y = 0.22;
          for (let k = 0; k < 4; k++) {
            const a = (k / 4) * Math.PI * 2 + 0.4;
            const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.042, 0.24, 8), new THREE.MeshStandardMaterial({ color: 0x334155 }));
            leg.position.set(Math.cos(a) * 0.52, 0.12, Math.sin(a) * 0.52); tGrp.add(leg);
          }
          const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.32, 6), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
          arrow.position.y = 0.68;
          tGrp.add(rim, pad, arrow);
          grp.add(tGrp);
          animItem.customProp = arrow; animItem.bounceBase = tGrp;
        } else if (mech.up === 'firering') {
          // 🔥 TANJAKAN ORANYE + CINCIN API DI TENGAH LOMPATAN
          const ramp = new THREE.Group();
          ramp.position.set(start.x, start.y, start.z);
          ramp.rotation.y = yaw;
          const orangeM = new THREE.MeshStandardMaterial({ color: isMega ? 0xfacc15 : 0xf97316, roughness: 0.28 });
          const slope = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.12, 1.15), orangeM);
          slope.position.set(0, 0.24, 0.12); slope.rotation.x = -0.44;
          const strip = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 1.05), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
          strip.position.set(0, 0.25, 0.12); strip.rotation.x = -0.44;
          ramp.add(slope, strip);

          const fireRing = new THREE.Group();
          fireRing.position.copy(mid);
          fireRing.rotation.y = yaw;
          const ringMesh = new THREE.Mesh(
            new THREE.TorusGeometry(0.95, 0.11, 10, 26),
            new THREE.MeshBasicMaterial({ color: 0xf97316 })
          );
          const innerFire = new THREE.Mesh(
            new THREE.TorusGeometry(0.85, 0.06, 8, 24),
            new THREE.MeshBasicMaterial({ color: 0xfef08a })
          );
          fireRing.add(ringMesh, innerFire);
          grp.add(ramp, fireRing);
          animItem.fireRing = fireRing;
        } else if (mech.up === 'carrier') {
          // 🦅 GARUDA EMAS (NUSANTARA) / 🚁 DRONE (KOTA)
          const pad = new THREE.Mesh(
            new THREE.TorusGeometry(0.56, 0.055, 8, 24),
            new THREE.MeshBasicMaterial({ color: isGaruda ? 0xfacc15 : 0x38bdf8 })
          );
          pad.rotation.x = Math.PI / 2; pad.position.set(start.x, start.y + 0.04, start.z);
          const carrier = makeCarrier3D(isGaruda);
          carrier.position.set(start.x, start.y + 1.35, start.z);
          carrier.rotation.y = yaw;
          grp.add(pad, carrier);
          animItem.carrierMesh = carrier; animItem.portalMesh = pad;
        } else if (mech.up === 'portal') {
          // 🌀 PORTAL TELEPORTASI / JUTSU KILAT
          const pCol = isKonoha ? 0xf97316 : (isMega ? 0xfacc15 : 0x38bdf8);
          const pInCol = isKonoha ? 0xfef08a : 0xa855f7;
          const makeGate = (posVec) => {
            const pg = new THREE.Group();
            pg.position.set(posVec.x, posVec.y + 0.72, posVec.z);
            pg.rotation.y = yaw;
            const ring = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.075, 10, 26), new THREE.MeshBasicMaterial({ color: pCol }));
            const disc = new THREE.Mesh(new THREE.CircleGeometry(0.46, 22), new THREE.MeshBasicMaterial({ color: pInCol, transparent: true, opacity: 0.45, side: THREE.DoubleSide }));
            pg.add(ring, disc);
            return pg;
          };
          const gateA = makeGate(start);
          const gateB = makeGate(end);
          grp.add(gateA, gateB);
          animItem.gateA = gateA; animItem.gateB = gateB;
        } else if (mech.up === 'zipline') {
          // 🚡 ZIPLINE / FLYING FOX (TIANG + KABEL + KATROL)
          const postMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.75 });
          const cableMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.75, roughness: 0.25 });
          const hStart = 1.65, hEnd = 1.85;
          const pTopA = start.clone().add(new THREE.Vector3(0, hStart, 0));
          const pTopB = end.clone().add(new THREE.Vector3(0, hEnd, 0));
          const postA = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, hStart, 8), postMat);
          postA.position.set(start.x, start.y + hStart / 2, start.z);
          const postB = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, hEnd, 8), postMat);
          postB.position.set(end.x, end.y + hEnd / 2, end.z);

          const midCable = new THREE.Vector3().addVectors(pTopA, pTopB).multiplyScalar(0.5);
          midCable.y -= 0.25;
          const zCurve = new THREE.QuadraticBezierCurve3(pTopA, midCable, pTopB);
          const cable = new THREE.Mesh(new THREE.TubeGeometry(zCurve, 24, 0.032, 6, false), cableMat);
          const trolley = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.22), new THREE.MeshStandardMaterial({ color: isMega ? 0xfacc15 : 0xef4444 }));
          trolley.position.copy(pTopA);
          grp.add(postA, postB, cable, trolley);
          ladderPaths[ladder.start].zipCurve = zCurve;
          animItem.trolley = trolley; animItem.zipCurve = zCurve;
        }

        laddersGroup.add(grp);
        animatedLadders.push(animItem);
      });
    };
  }

  // -----------------------------------------------------------------------
  // 4. BUILDER 3D MEKANIK TURUN (PENGGANTI ULAR SESUAI ARENA)
  // -----------------------------------------------------------------------
  const _origBuildSnakes = typeof buildSnakes === 'function' ? buildSnakes : null;
  if (_origBuildSnakes) {
    buildSnakes = function (theme) {
      const mech = getActiveMechanic(theme && theme.id);
      if (mech.down === 'ori' || mech.down === 'chasm') {
        _origBuildSnakes(theme);
        return;
      }

      clearGroup(snakesGroup);
      snakeCurves = {};
      animatedSnakes = [];
      const isCandy = theme && theme.id === 'permen';

      SNAKES.forEach((snake, idx) => {
        const isBoss = !!snake.isBoss;
        const start = getTilePosition(snake.start), end = getTilePosition(snake.end);
        const dir = new THREE.Vector3().subVectors(end, start);
        const len = dir.length();
        const perp = new THREE.Vector3(-dir.z, 0, dir.x);
        if (perp.lengthSq() < 0.001) perp.set(1, 0, 0); else perp.normalize();

        const swayDir = snake.swayDir || (idx % 2 === 0 ? 1 : -1);
        const pts = [];
        for (let i = 0; i <= 14; i++) {
          const t = i / 14;
          const pt = new THREE.Vector3().lerpVectors(start, end, t);
          pt.addScaledVector(perp, Math.sin(t * Math.PI * 2.5) * swayDir * Math.min(1.4, Math.max(0.6, len * 0.14)) * Math.sin(t * Math.PI));
          pt.y += Math.sin(t * Math.PI) * (mech.down === 'tornado' ? 2.2 : 0.75) + 0.08;
          pts.push(pt);
        }
        const curve = new THREE.CatmullRomCurve3(pts);
        snakeCurves[snake.start] = curve;

        const grp = new THREE.Group();
        const warnCol = isBoss ? 0xef4444 : 0xa855f7;

        const exitRing = new THREE.Mesh(
          new THREE.TorusGeometry(0.44, 0.042, 8, 22),
          new THREE.MeshBasicMaterial({ color: warnCol, transparent: true, opacity: 0.78 })
        );
        exitRing.rotation.x = Math.PI / 2;
        exitRing.position.set(end.x, end.y + 0.04, end.z);
        grp.add(exitRing);

        const animObj = {
          startTile: snake.start, headPos: start.clone(), isCustomDown: true,
          mechDown: mech.down, isBoss, exitRing, phase: idx * 1.25
        };

        if (mech.down === 'whirlpool') {
          // 🐙 PUSARAN AIR & TENTAKEL KRAKEN
          const rad = isBoss ? 0.72 : 0.58;
          const disc = new THREE.Mesh(
            new THREE.CircleGeometry(rad, 28),
            new THREE.MeshBasicMaterial({ map: getWhirlpoolTex(), transparent: true, depthWrite: false })
          );
          disc.rotation.x = -Math.PI / 2; disc.position.set(start.x, start.y + 0.04, start.z);
          const tentMat = new THREE.MeshStandardMaterial({ color: isBoss ? 0xef4444 : 0x9333ea, roughness: 0.35 });
          const tents = [];
          for (let k = 0; k < 3; k++) {
            const a = (k / 3) * Math.PI * 2;
            const tn = new THREE.Mesh(new THREE.ConeGeometry(0.11, isBoss ? 0.92 : 0.68, 7), tentMat);
            tn.position.set(start.x + Math.cos(a) * rad, start.y + 0.32, start.z + Math.sin(a) * rad);
            grp.add(tn); tents.push(tn);
          }
          grp.add(disc);
          animObj.spinDisc = disc; animObj.tents = tents;
        } else if (mech.down === 'jellyfish') {
          // 🪼 UBUR-UBUR PENYENGAT
          const jf = new THREE.Group();
          jf.position.set(start.x, start.y + 0.95, start.z);
          const jCol = isBoss ? 0xf43f5e : 0xe879f9;
          const jMat = new THREE.MeshStandardMaterial({ color: jCol, emissive: jCol, emissiveIntensity: 0.45, transparent: true, opacity: 0.85, roughness: 0.2 });
          const dome = new THREE.Mesh(new THREE.SphereGeometry(isBoss ? 0.42 : 0.32, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), jMat);
          jf.add(dome);
          for (let t = 0; t < 4; t++) {
            const a = (t / 4) * Math.PI * 2;
            const tent = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.015, 0.52, 6), jMat);
            tent.position.set(Math.cos(a) * 0.16, -0.24, Math.sin(a) * 0.16); jf.add(tent);
          }
          grp.add(jf);
          animObj.bobProp = jf; animObj.baseY = start.y + 0.95;
        } else if (mech.down === 'snowball') {
          // ⛄ BOLA SALJU / PERMEN MENGGELINDING
          const sbMat = new THREE.MeshStandardMaterial({
            color: isCandy ? (isBoss ? 0xf43f5e : 0xf472b6) : 0xf0f9ff,
            roughness: isCandy ? 0.22 : 0.55
          });
          const ball = new THREE.Mesh(new THREE.SphereGeometry(isBoss ? 0.50 : 0.38, 16, 14), sbMat);
          ball.position.set(start.x, start.y + (isBoss ? 0.52 : 0.40), start.z);
          const ring = new THREE.Mesh(new THREE.TorusGeometry(isBoss ? 0.54 : 0.42, 0.04, 8, 20), new THREE.MeshBasicMaterial({ color: isCandy ? 0xfacc15 : 0x38bdf8 }));
          ring.rotation.x = Math.PI / 2; ring.position.set(start.x, start.y + 0.04, start.z);
          grp.add(ball, ring);
          animObj.rollProp = ball;
        } else if (mech.down === 'oil') {
          // 🛢️ TUMPAHAN OLI LICIN + TONG OLI
          const oil = new THREE.Mesh(
            new THREE.CircleGeometry(isBoss ? 0.72 : 0.58, 22),
            new THREE.MeshBasicMaterial({ map: getOilTex(), transparent: true, depthWrite: false })
          );
          oil.rotation.x = -Math.PI / 2; oil.position.set(start.x, start.y + 0.035, start.z);
          const drum = new THREE.Mesh(
            new THREE.CylinderGeometry(0.16, 0.16, 0.44, 12),
            new THREE.MeshStandardMaterial({ color: isBoss ? 0xdc2626 : 0xeab308, metalness: 0.4, roughness: 0.35 })
          );
          drum.position.set(start.x + 0.54, start.y + 0.18, start.z);
          drum.rotation.z = 1.15;
          grp.add(oil, drum);
          animObj.pulseProp = oil;
        } else if (mech.down === 'tornado') {
          // 🌪️ ANGIN PUYUH MINI
          const tw = new THREE.Group();
          tw.position.set(start.x, start.y + 0.05, start.z);
          const cCol = isBoss ? 0xef4444 : 0x38bdf8;
          const cone = new THREE.Mesh(
            new THREE.CylinderGeometry(0.54, 0.12, 1.35, 14, 1, true),
            new THREE.MeshBasicMaterial({ color: cCol, transparent: true, opacity: 0.36, side: THREE.DoubleSide, depthWrite: false })
          );
          cone.position.y = 0.68;
          tw.add(cone);
          for (let r = 0; r < 3; r++) {
            const b = new THREE.Mesh(new THREE.TorusGeometry(0.20 + r * 0.16, 0.03, 6, 18), new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.7 }));
            b.rotation.x = Math.PI / 2 + 0.16; b.position.y = 0.28 + r * 0.40; tw.add(b);
          }
          grp.add(tw);
          animObj.spinYProp = tw;
        } else if (mech.down === 'blackhole') {
          // 🕳️ LUBANG HITAM (BLACK HOLE)
          const bh = new THREE.Group();
          bh.position.set(start.x, start.y + 0.52, start.z);
          const core = new THREE.Mesh(new THREE.SphereGeometry(isBoss ? 0.34 : 0.26, 16, 14), new THREE.MeshBasicMaterial({ color: 0x020617 }));
          const ring1 = new THREE.Mesh(new THREE.TorusGeometry(isBoss ? 0.54 : 0.42, 0.055, 8, 26), new THREE.MeshBasicMaterial({ color: isBoss ? 0xf97316 : 0xa855f7 }));
          ring1.rotation.x = Math.PI / 2.6;
          const ring2 = new THREE.Mesh(new THREE.TorusGeometry(isBoss ? 0.44 : 0.34, 0.032, 8, 22), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
          ring2.rotation.x = -Math.PI / 3.2;
          bh.add(core, ring1, ring2);
          grp.add(bh);
          animObj.spinYProp = bh;
        }

        snakesGroup.add(grp);
        animatedSnakes.push(animObj);
      });
    };
  }

  // -----------------------------------------------------------------------
  // 5. ANIMASI IDLE 60FPS UNTUK SEMUA PROP NAIK & TURUN + PORTAL MISTERI
  // -----------------------------------------------------------------------
  const _origUpdateLaddersAnim = typeof updateLaddersAnimation === 'function' ? updateLaddersAnimation : null;
  if (_origUpdateLaddersAnim) {
    updateLaddersAnimation = function (elapsed) {
      _origUpdateLaddersAnim(elapsed);
      for (let i = 0; i < animatedLadders.length; i++) {
        const ld = animatedLadders[i];
        const ph = ld.phase || 0;
        if (ld.mechUp === 'cannon' && ld.spark) {
          ld.spark.scale.setScalar(0.85 + Math.sin(elapsed * 16 + ph) * 0.35);
        } else if (ld.mechUp === 'bubble' && ld.customProp) {
          ld.customProp.position.y = ld.startPos.y + 0.68 + Math.sin(elapsed * 3.0 + ph) * 0.14;
          ld.customProp.scale.setScalar(1 + Math.sin(elapsed * 4.5 + ph) * 0.06);
        } else if (ld.mechUp === 'trampoline' && ld.customProp) {
          ld.customProp.position.y = 0.68 + Math.abs(Math.sin(elapsed * 5.2 + ph)) * 0.24;
        } else if (ld.mechUp === 'firering' && ld.fireRing) {
          ld.fireRing.rotation.z = elapsed * 2.8 + ph;
          ld.fireRing.scale.setScalar(1 + Math.sin(elapsed * 9 + ph) * 0.05);
        } else if (ld.mechUp === 'carrier' && ld.carrierMesh) {
          ld.carrierMesh.position.y = ld.startPos.y + 1.35 + Math.sin(elapsed * 3.4 + ph) * 0.15;
          if (ld.carrierMesh.userData.wingL) {
            const f = Math.sin(elapsed * 7 + ph) * 0.42;
            ld.carrierMesh.userData.wingL.rotation.z = f;
            ld.carrierMesh.userData.wingR.rotation.z = -f;
          }
          if (ld.carrierMesh.userData.rotors) {
            ld.carrierMesh.userData.rotors.forEach(r => { r.rotation.y += 0.45; });
          }
        } else if (ld.mechUp === 'portal' && ld.gateA) {
          ld.gateA.rotation.z = elapsed * 2.2 + ph;
          if (ld.gateB) ld.gateB.rotation.z = -elapsed * 2.2 + ph;
        } else if (ld.mechUp === 'zipline' && ld.trolley && ld.zipCurve) {
          const u = 0.06 + (Math.sin(elapsed * 1.4 + ph) * 0.5 + 0.5) * 0.12;
          ld.trolley.position.copy(ld.zipCurve.getPointAt(u));
        }
      }
      if (mysteryPortal && mysteryPortal.mesh && !mysteryPortal.used) {
        mysteryPortal.mesh.rotation.y = elapsed * 1.6;
        if (mysteryPortal.orb) {
          mysteryPortal.orb.rotation.y = -elapsed * 3.2;
          mysteryPortal.orb.position.y = 0.76 + Math.sin(elapsed * 4.0) * 0.12;
        }
      }
    };
  }

  const _origUpdateSnakesAnim = typeof updateSnakesAnimation === 'function' ? updateSnakesAnimation : null;
  if (_origUpdateSnakesAnim) {
    updateSnakesAnimation = function (elapsed, dt) {
      const hasCustom = animatedSnakes.some(s => s.isCustomDown);
      if (!hasCustom) {
        _origUpdateSnakesAnim(elapsed, dt);
        return;
      }
      for (let i = 0; i < animatedSnakes.length; i++) {
        const sn = animatedSnakes[i];
        const ph = sn.phase || 0;
        if (sn.spinDisc) sn.spinDisc.rotation.z -= dt * (sn.isBoss ? 3.8 : 2.6);
        if (sn.tents) sn.tents.forEach((tn, ti) => { tn.rotation.z = Math.sin(elapsed * 3.4 + ti * 2 + ph) * 0.30; });
        if (sn.bobProp) {
          sn.bobProp.position.y = sn.baseY + Math.sin(elapsed * 3.2 + ph) * 0.16;
          sn.bobProp.rotation.y += dt * 0.9;
        }
        if (sn.rollProp) {
          sn.rollProp.rotation.x += dt * 1.8;
          sn.rollProp.rotation.z = Math.sin(elapsed * 3 + ph) * 0.12;
        }
        if (sn.pulseProp) sn.pulseProp.scale.setScalar(1 + Math.sin(elapsed * 3.5 + ph) * 0.05);
        if (sn.spinYProp) sn.spinYProp.rotation.y += dt * (sn.isBoss ? 6.5 : 4.6);
        if (sn.exitRing) sn.exitRing.scale.setScalar(1 + Math.sin(elapsed * 4.5 + ph) * 0.08);
      }
    };
  }

  // -----------------------------------------------------------------------
  // 6. ANIMASI NAIK BERTEMA (MERIAM, GELEMBUNG, TRAMPOLIN, API, GARUDA, PORTAL, ZIPLINE)
  // -----------------------------------------------------------------------
  const _origAnimateLadder = typeof animateLadderClimb === 'function' ? animateLadderClimb : null;
  if (_origAnimateLadder) {
    animateLadderClimb = function (player, ladder) {
      const mech = getActiveMechanic(currentThemeId);
      if (mech.up === 'ori' || mech.up === 'jetpack') {
        return _origAnimateLadder(player, ladder);
      }

      return new Promise(resolve => {
        const path = ladderPaths[ladder.start];
        const startPos = path ? path.startVec.clone() : player.mesh.position.clone();
        const endPos = getPlayerSlotPosition(ladder.end, currentPlayerIdx);
        const curve = (path && path.curve) ? path.curve : new THREE.QuadraticBezierCurve3(startPos, startPos.clone().lerp(endPos, 0.5).add(new THREE.Vector3(0, 3.0, 0)), endPos);
        const flatDir = new THREE.Vector3(endPos.x - startPos.x, 0, endPos.z - startPos.z);
        if (flatDir.lengthSq() < 0.001) flatDir.set(0, 0, 1); else flatDir.normalize();
        const yaw = Math.atan2(flatDir.x, flatDir.z);
        const baseScale = player.evoLevel >= 2 ? 1.24 : (player.evoLevel === 1 ? 1.15 : 1.0);
        const isGaruda = currentThemeId === 'nusantara';

        const banners = {
          cannon:     [`💣 MERIAM KAPAL 3D! ${player.name} DITEMBAKKAN!`, `Meluncur tinggi dari Kotak ${ladder.start} → ${ladder.end}! 🔥`, 'from-amber-500 via-orange-600 to-red-600'],
          bubble:     [`🫧 GELEMBUNG RAKSASA! ${player.name} MENGAPUNG!`, `Naik mulus di dalam gelembung ke Kotak ${ladder.end}! ✨`, 'from-cyan-400 via-sky-500 to-teal-500'],
          trampoline: [`🍩 BOING!! ${player.name} LOMPAT TRAMPOLIN!`, `Terbang melambung tinggi ke Kotak ${ladder.end}! 🦘`, 'from-pink-500 via-amber-400 to-sky-500'],
          firering:   [`🔥 CINCIN API STUNT! ${player.name} MELESAT!`, `Lompat menembus lingkaran api menuju Kotak ${ladder.end}! 🏎️`, 'from-orange-500 via-red-600 to-yellow-400'],
          carrier:    [isGaruda ? `🦅 GARUDA PENJEMPUT! ${player.name} TERBANG!` : `🚁 DRONE PENJEMPUT! ${player.name} DIANGKUT!`, `Diantar melintasi langit menuju Kotak ${ladder.end}! ✨`, isGaruda ? 'from-red-600 via-amber-500 to-yellow-400' : 'from-sky-500 via-indigo-600 to-cyan-400'],
          portal:     [`🌀 PORTAL TELEPORTASI! ${player.name} MENGHILANG!`, `Langsung muncul sekejap mata di Kotak ${ladder.end}! ⚡`, 'from-indigo-600 via-purple-600 to-cyan-400'],
          zipline:    [`🚡 ZIPLINE TURBO! ${player.name} MELUNCUR!`, `Bergelantungan kencang ke Kotak ${ladder.end}! 🌿`, 'from-emerald-500 via-green-600 to-amber-500']
        };
        const bn = banners[mech.up];
        if (bn && typeof showActionBanner === 'function') showActionBanner(bn[0], bn[1], bn[2]);

        // Siapkan properti sementara (gelembung pembungkus atau pembawa Garuda/Drone)
        let tempObj = null;
        if (mech.up === 'bubble') {
          tempObj = new THREE.Mesh(
            new THREE.SphereGeometry(0.76, 18, 16),
            new THREE.MeshStandardMaterial({ color: 0xbae6fd, emissive: 0x38bdf8, emissiveIntensity: 0.35, transparent: true, opacity: 0.42, roughness: 0.05, depthWrite: false })
          );
          tempObj.position.y = 0.65;
          player.mesh.add(tempObj);
        } else if (mech.up === 'carrier') {
          tempObj = makeCarrier3D(isGaruda);
          tempObj.position.set(0, 1.38, 0);
          player.mesh.add(tempObj);
        }

        const duration = mech.up === 'portal' ? 1650 : (mech.up === 'cannon' || mech.up === 'trampoline' ? 2150 : 2450);
        player.mesh.rotation.order = 'YXZ';
        let startTs = null, midFxDone = false, launchSfxDone = false, lastTrail = 0;

        if (mech.up === 'cannon') {
          if (typeof sfx !== 'undefined') sfx.playHulkSmash();
          if (typeof screenShake !== 'undefined') screenShake = Math.max(screenShake, 0.24);
          if (typeof spawnBurstParticles === 'function') spawnBurstParticles(startPos, 'dust', 22);
        } else if (mech.up === 'portal') {
          if (typeof sfx !== 'undefined') sfx.playEvolution();
          if (typeof spawnShockwaveRing === 'function') spawnShockwaveRing(startPos, 0x38bdf8, 3.0, 0.5);
        } else if (mech.up === 'trampoline') {
          if (typeof sfx !== 'undefined') sfx.playSpeedRing(2);
        } else if (mech.up === 'carrier') {
          if (typeof sfx !== 'undefined') (isGaruda ? sfx.playDragonFly() : sfx.playRepulsor());
        } else {
          if (typeof sfx !== 'undefined') sfx.playChargeUp();
        }

        function step(now) {
          if (startTs === null) startTs = now;
          const t = Math.max(0, Math.min(1, (now - startTs) / duration));

          if (mech.up === 'portal') {
            if (t < 0.42) {
              const p = t / 0.42;
              player.mesh.position.set(startPos.x, startPos.y + p * 0.4, startPos.z);
              player.mesh.rotation.y = yaw + p * Math.PI * 5;
              player.mesh.scale.setScalar(baseScale * Math.max(0.05, 1 - p));
              if (autoCamera) focusCameraOn(startPos, new THREE.Vector3(0, 5.5, 6.5));
            } else if (t < 0.58) {
              player.mesh.visible = false;
              if (!midFxDone) {
                midFxDone = true;
                if (typeof spawnBurstParticles === 'function') spawnBurstParticles(startPos, 'ladder', 20);
                if (autoCamera) focusCameraOn(endPos, new THREE.Vector3(0, 5.5, 6.5));
              }
            } else {
              const p = (t - 0.58) / 0.42;
              if (!launchSfxDone) {
                launchSfxDone = true;
                player.mesh.visible = true;
                if (typeof sfx !== 'undefined') sfx.playBonusSix();
                if (typeof spawnShockwaveRing === 'function') spawnShockwaveRing(endPos, 0xfacc15, 3.4, 0.55);
                if (typeof spawnBurstParticles === 'function') spawnBurstParticles(endPos, 'ladder', 26);
              }
              player.mesh.position.set(endPos.x, endPos.y + (1 - p) * 0.5, endPos.z);
              player.mesh.rotation.y = yaw + (1 - p) * Math.PI * 4;
              player.mesh.scale.setScalar(baseScale * Math.min(1, 0.08 + p * 0.96));
            }
          } else {
            const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
            const useCurve = (mech.up === 'zipline' && path && path.zipCurve) ? path.zipCurve : curve;
            const pt = useCurve.getPointAt(ease);

            if (mech.up === 'zipline') {
              player.mesh.position.set(pt.x, pt.y - 1.25, pt.z);
              player.mesh.rotation.set(0.18, yaw, Math.sin(t * Math.PI * 6) * 0.14);
              if (now - lastTrail > 60 && typeof spawnMoveTrail === 'function') {
                lastTrail = now; spawnMoveTrail(pt.clone(), flatDir.clone().negate(), 'star');
              }
            } else if (mech.up === 'cannon') {
              player.mesh.position.copy(pt);
              player.mesh.rotation.set(t * Math.PI * 4, yaw, 0);
              if (now - lastTrail > 30 && typeof spawnMoveTrail === 'function') {
                lastTrail = now; spawnMoveTrail(pt.clone(), flatDir.clone().negate(), t < 0.5 ? 'fire' : 'dust');
              }
            } else if (mech.up === 'bubble') {
              player.mesh.position.set(pt.x + Math.sin(t * Math.PI * 4) * 0.25, pt.y, pt.z);
              player.mesh.rotation.set(0, yaw + Math.sin(t * Math.PI * 3) * 0.35, Math.sin(t * Math.PI * 4) * 0.14);
              if (now - lastTrail > 75 && typeof spawnMoveTrail === 'function') {
                lastTrail = now; spawnMoveTrail(pt.clone(), new THREE.Vector3(0, -1, 0), 'nos');
              }
            } else if (mech.up === 'trampoline') {
              player.mesh.position.copy(pt);
              player.mesh.rotation.set(t * Math.PI * 2, yaw, 0);
              if (now - lastTrail > 55 && typeof spawnMoveTrail === 'function') {
                lastTrail = now; spawnMoveTrail(pt.clone(), flatDir.clone().negate(), 'star');
              }
            } else if (mech.up === 'firering') {
              player.mesh.position.copy(pt);
              player.mesh.rotation.set(-0.22 + t * 0.44, yaw, 0);
              if (t >= 0.48 && !midFxDone) {
                midFxDone = true;
                if (typeof sfx !== 'undefined') sfx.playCarNos();
                if (typeof spawnBurstParticles === 'function') spawnBurstParticles(pt, 'ladder', 24);
                if (typeof spawnShockwaveRing === 'function') spawnShockwaveRing(pt, 0xf97316, 3.2, 0.5);
              }
              if (now - lastTrail > 28 && typeof spawnMoveTrail === 'function') {
                lastTrail = now; spawnMoveTrail(pt.clone(), flatDir.clone().negate(), 'fire');
              }
            } else if (mech.up === 'carrier') {
              player.mesh.position.copy(pt);
              player.mesh.rotation.set(0.14, yaw, Math.sin(t * Math.PI * 3) * 0.12);
              if (tempObj && tempObj.userData.wingL) {
                const fl = Math.sin(now * 0.018) * 0.55;
                tempObj.userData.wingL.rotation.z = fl; tempObj.userData.wingR.rotation.z = -fl;
              }
              if (tempObj && tempObj.userData.rotors) {
                tempObj.userData.rotors.forEach(r => { r.rotation.y += 0.65; });
              }
              if (now - lastTrail > 65 && typeof spawnMoveTrail === 'function') {
                lastTrail = now; spawnMoveTrail(pt.clone().add(new THREE.Vector3(0, 1.0, 0)), flatDir.clone().negate(), isGaruda ? 'star' : 'nos');
              }
            }

            if (autoCamera && typeof updateChaseCamera === 'function') updateChaseCamera(player, flatDir, 6);
          }

          if (t < 1) requestAnimationFrame(step);
          else {
            if (tempObj) player.mesh.remove(tempObj);
            player.mesh.visible = true;
            player.mesh.position.copy(endPos);
            player.mesh.rotation.set(0, yaw, 0);
            player.mesh.scale.setScalar(baseScale);
            if (mech.up !== 'portal') {
              if (typeof sfx !== 'undefined') sfx.playShockwave();
              if (typeof spawnShockwaveRing === 'function') spawnShockwaveRing(endPos, 0x4ade80, 3.4, 0.52);
              if (typeof spawnBurstParticles === 'function') spawnBurstParticles(endPos, 'ladder', 24);
            }
            isChaseCam = false; targetFov = 45;
            resolve();
          }
        }
        requestAnimationFrame(step);
      });
    };
  }

  // -----------------------------------------------------------------------
  // 7. QUICK-TIME DODGE (1 DETIK) + ANIMASI TURUN BERTEMA ARENA
  // -----------------------------------------------------------------------
  function ensureQteOverlay() {
    let ov = document.getElementById('ut-qte-dodge-overlay');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'ut-qte-dodge-overlay';
      ov.className = 'hidden fixed inset-0 z-[59] flex items-center justify-center bg-slate-950/40 backdrop-blur-[1px] select-none';
      ov.style.touchAction = 'manipulation';
      ov.innerHTML = `
        <button id="btn-qte-dodge" type="button" class="btn-juicy px-7 py-5 rounded-3xl bg-gradient-to-b from-amber-400 via-orange-500 to-rose-600 text-white border-4 border-white shadow-2xl text-center animate-pulse">
          <div class="font-display font-black text-2xl sm:text-3xl drop-shadow">⚡ TAP CEPAT HINDAR!!</div>
          <div class="text-xs font-extrabold text-amber-100 mt-1">Kesempatan 1x lolos dari jebakan!</div>
          <div class="w-48 sm:w-60 h-2.5 bg-slate-950/50 rounded-full overflow-hidden mt-2.5 mx-auto border border-white/50">
            <div id="ut-qte-bar" class="h-full bg-emerald-300" style="width:100%"></div>
          </div>
        </button>
      `;
      document.body.appendChild(ov);
    }
    return ov;
  }

  function runQuickTimeDodgePrompt(player) {
    return new Promise(resolve => {
      const ov = ensureQteOverlay();
      const btn = document.getElementById('btn-qte-dodge');
      const bar = document.getElementById('ut-qte-bar');
      const WINDOW_MS = 1150;
      let done = false;
      const startTs = performance.now();

      function finish(dodged) {
        if (done) return;
        done = true;
        ov.classList.add('hidden');
        ov.onpointerdown = null;
        if (btn) btn.onpointerdown = null;
        resolve(dodged);
      }

      ov.classList.remove('hidden');
      if (typeof sfx !== 'undefined') sfx.playTone(740, 0.14, 'square', 0.12, 980);

      const onHit = (e) => { e.preventDefault(); e.stopPropagation(); finish(true); };
      ov.onpointerdown = onHit;
      if (btn) btn.onpointerdown = onHit;

      function tick(now) {
        if (done) return;
        const pct = Math.max(0, 1 - (now - startTs) / WINDOW_MS);
        if (bar) bar.style.width = `${Math.round(pct * 100)}%`;
        if (pct <= 0) finish(false);
        else requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    });
  }

  const _origAnimateSnake = typeof animateSnakeSlide === 'function' ? animateSnakeSlide : null;
  if (_origAnimateSnake) {
    animateSnakeSlide = async function (player, snake) {
      // 1. Cek Quick-Time Dodge (khusus Offline & pemain manusia, maksimal 1x per pemain!)
      const isMabar = !!(window.Mabar && window.Mabar.isActive());
      if (qteDodgeEnabled && !isMabar && player && !player.isBot && !player._usedQteDodge) {
        const dodged = await runQuickTimeDodgePrompt(player);
        if (dodged) {
          player._usedQteDodge = true;
          player.tile = snake.start;
          const pIdx = players.findIndex(pl => pl.id === player.id);
          if (typeof sfx !== 'undefined') sfx.playBonusSix();
          if (typeof spawnShockwaveRing === 'function') spawnShockwaveRing(getTilePosition(snake.start), 0x4ade80, 3.8, 0.58);
          if (typeof spawnBurstParticles === 'function') spawnBurstParticles(getTilePosition(snake.start), 'ladder', 28);
          if (typeof showActionBanner === 'function') {
            showActionBanner(`⚡ DODGE SEMPURNA! ${player.name} LOLOS!`, `Refleks kilat! Tetap aman di Kotak ${snake.start}! 🤸‍♂️`, 'from-emerald-400 via-teal-500 to-cyan-500');
          }
          await animateHop(player, getPlayerSlotPosition(snake.start, pIdx), 280, 0, 1);
          rearrangeTileOccupants(snake.start);
          await sleep(550);
          return;
        }
      }

      const mech = getActiveMechanic(currentThemeId);
      if (mech.down === 'ori' || mech.down === 'chasm') {
        return await _origAnimateSnake(player, snake);
      }

      // 2. Animasi Turun Bertema (Pusaran Air, Ubur-Ubur, Bola Salju, Oli, Angin Puyuh, Black Hole)
      return await new Promise(resolve => {
        const isBoss = !!snake.isBoss;
        const isCandy = currentThemeId === 'permen';
        const curve = snakeCurves[snake.start];
        const startPos = getTilePosition(snake.start);
        const endPos = getPlayerSlotPosition(snake.end, currentPlayerIdx);
        const baseScale = player.evoLevel >= 2 ? 1.24 : (player.evoLevel === 1 ? 1.15 : 1.0);
        const dizzyRing = player.mesh.userData && player.mesh.userData.dizzyRing;
        if (dizzyRing) dizzyRing.visible = true;

        const banners = {
          whirlpool: [`🐙 PUSARAN AIR KRAKEN! ${player.name} Tersedot!`, `Berputar terbawa arus sampai Kotak ${snake.end}! 🌊`, 'from-blue-700 via-indigo-600 to-purple-700'],
          jellyfish: [`🪼 SENGATAN UBUR-UBUR! ${player.name} Kesetrum!`, `Terlempar mengikuti arus ke Kotak ${snake.end}! ⚡`, 'from-fuchsia-600 via-pink-500 to-purple-700'],
          snowball:  [isCandy ? `🍬 BOLA PERMEN RAKSASA! ${player.name} Tergulung!` : `⛄ BOLA SALJU MENGGELINDING! ${player.name} Tergulung!`, `Menggelinding deras sampai pecah di Kotak ${snake.end}! ❄️`, isCandy ? 'from-pink-500 via-rose-500 to-amber-500' : 'from-sky-500 via-blue-600 to-indigo-700'],
          oil:       [`🛢️ TUMPAHAN OLI LICIN! ${player.name} Selip!`, `Berputar 360° meluncur mundur ke Kotak ${snake.end}! 😵`, 'from-slate-800 via-amber-600 to-red-600'],
          tornado:   [`🌪️ ANGIN PUYUH MINI! ${player.name} Terbawa!`, `Terhempas berputar-putar ke Kotak ${snake.end}! 💨`, 'from-teal-600 via-sky-600 to-indigo-700'],
          blackhole: [`🕳️ LUBANG HITAM! ${player.name} Tertarik Gravitasi!`, `Terlempar keluar lewat celah ruang di Kotak ${snake.end}! 🌌`, 'from-slate-900 via-purple-700 to-rose-600']
        };
        const bn = banners[mech.down];
        if (bn && typeof showActionBanner === 'function') showActionBanner(bn[0], bn[1], bn[2]);

        let rollingBall = null;
        if (mech.down === 'snowball') {
          rollingBall = new THREE.Mesh(
            new THREE.SphereGeometry(0.68, 16, 14),
            new THREE.MeshStandardMaterial({ color: isCandy ? 0xf472b6 : 0xf0f9ff, roughness: isCandy ? 0.25 : 0.65 })
          );
          rollingBall.position.copy(startPos);
          scene.add(rollingBall);
          player.mesh.visible = false;
        }

        if (typeof sfx !== 'undefined') (mech.down === 'jellyfish' ? sfx.playThunder() : sfx.playSlideWhistle());
        const duration = isBoss ? 2700 : 2350;
        let startTs = null, lastTrail = 0;

        function step(now) {
          if (startTs === null) startTs = now;
          const t = Math.max(0, Math.min(1, (now - startTs) / duration));
          const pt = curve ? curve.getPointAt(t) : new THREE.Vector3().lerpVectors(startPos, endPos, t);

          if (mech.down === 'snowball' && rollingBall) {
            const sc = 0.75 + Math.sin(t * Math.PI) * 0.45;
            rollingBall.position.set(pt.x, pt.y + 0.55 * sc, pt.z);
            rollingBall.scale.setScalar(sc);
            rollingBall.rotation.x += 0.24; rollingBall.rotation.z += 0.16;
            if (autoCamera) focusCameraOn(rollingBall.position, new THREE.Vector3(0, 6.4, 7.6));
          } else if (mech.down === 'whirlpool' || mech.down === 'blackhole') {
            player.mesh.position.copy(pt);
            const sc = t < 0.25 ? (1 - t * 2.8) : (t > 0.78 ? ((t - 0.78) / 0.22) : 0.30);
            player.mesh.scale.setScalar(baseScale * Math.max(0.12, Math.min(1, sc)));
            player.mesh.rotation.set(t * Math.PI * 4, t * Math.PI * 10, t * Math.PI * 3);
            if (autoCamera) focusCameraOn(pt, new THREE.Vector3(0, 6.2, 7.4));
          } else {
            player.mesh.position.copy(pt);
            player.mesh.rotation.set(Math.sin(t * Math.PI * 8) * 0.35, t * Math.PI * 8, Math.cos(t * Math.PI * 6) * 0.30);
            if (autoCamera) focusCameraOn(pt, new THREE.Vector3(0, 6.2, 7.4));
          }

          if (now - lastTrail > 48 && typeof spawnMoveTrail === 'function') {
            lastTrail = now;
            const tk = mech.down === 'oil' ? 'dust' : (mech.down === 'jellyfish' ? 'thunder' : 'snake');
            spawnMoveTrail(pt.clone(), new THREE.Vector3(0, 1, 0), tk);
          }
          if (dizzyRing) dizzyRing.rotation.y += 0.34;

          if (t < 1) requestAnimationFrame(step);
          else {
            if (rollingBall) scene.remove(rollingBall);
            player.mesh.visible = true;
            player.mesh.position.copy(endPos);
            player.mesh.rotation.set(0, 0, 0);
            player.mesh.scale.setScalar(baseScale);
            if (dizzyRing) dizzyRing.visible = false;
            if (typeof sfx !== 'undefined') sfx.playGubrak();
            if (typeof screenShake !== 'undefined') screenShake = Math.max(screenShake, 0.28);
            if (typeof spawnBurstParticles === 'function') spawnBurstParticles(endPos, 'dust', 24);
            if (typeof spawnShockwaveRing === 'function') spawnShockwaveRing(endPos, 0xc084fc, 2.8, 0.5);
            resolve();
          }
        }
        requestAnimationFrame(step);
      });
    };
  }

  // -----------------------------------------------------------------------
  // 8. PORTAL MISTERI (1 PORTAL GACHA NAIK / TURUN DI TENGAH PAPAN)
  // -----------------------------------------------------------------------
  const mysteryPortalGroup = new THREE.Group();
  mysteryPortalGroup.name = 'ut3d_mystery_portal';
  let portalGroupAttached = false;
  let mysteryPortal = null; // { tile, mesh, orb, used }

  function buildMysteryPortal() {
    if (typeof scene === 'undefined' || !scene || typeof getTilePosition !== 'function') return;
    if (!portalGroupAttached) { portalGroupAttached = true; scene.add(mysteryPortalGroup); }
    clearGroup(mysteryPortalGroup);
    mysteryPortal = null;
    if (!portalMisteriEnabled || !tilePositions || tilePositions.length !== 100) return;

    const blocked = new Set([1, 25, 50, 75, 91, 100]);
    if (Array.isArray(LADDERS)) LADDERS.forEach(l => { blocked.add(l.start); blocked.add(l.end); });
    if (Array.isArray(SNAKES)) SNAKES.forEach(s => { blocked.add(s.start); blocked.add(s.end); });
    if (actionTiles) Object.keys(actionTiles).forEach(k => blocked.add(Number(k)));
    if (Array.isArray(mysteryBoxes)) mysteryBoxes.forEach(mb => { if (!mb.collected) blocked.add(mb.tile); });

    const cands = [];
    for (let t = 22; t <= 76; t++) if (!blocked.has(t)) cands.push(t);
    if (!cands.length) return;

    const rng = typeof seededRand === 'function' ? seededRand(`${boardSeed || '1'}_mportal_${currentThemeId}`) : Math.random;
    const tile = cands[Math.floor(rng() * cands.length)];
    const pos = getTilePosition(tile);

    const g = new THREE.Group();
    g.position.set(pos.x, pos.y + 0.04, pos.z);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.075, 10, 26), new THREE.MeshBasicMaterial({ color: 0xa855f7 }));
    ring.position.y = 0.72;
    const goldRim = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.032, 8, 26), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
    goldRim.position.y = 0.72;
    const disc = new THREE.Mesh(new THREE.CircleGeometry(0.50, 22), new THREE.MeshBasicMaterial({ color: 0x7e22ce, transparent: true, opacity: 0.45, side: THREE.DoubleSide }));
    disc.position.y = 0.72;
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.20, 0), new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.9 }));
    orb.position.y = 0.76;
    const floorRing = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.56, 22), new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.75, side: THREE.DoubleSide }));
    floorRing.rotation.x = -Math.PI / 2; floorRing.position.y = 0.02;

    g.add(ring, goldRim, disc, orb, floorRing);
    mysteryPortalGroup.add(g);
    mysteryPortal = { tile, mesh: g, orb, used: false };
  }

  async function checkMysteryPortalTrigger(player) {
    if (!portalMisteriEnabled || !mysteryPortal || mysteryPortal.used || !player || player.tile !== mysteryPortal.tile) return;
    mysteryPortal.used = true;
    clearGroup(mysteryPortalGroup);

    const rng = typeof seededRand === 'function'
      ? seededRand(`${boardSeed || '1'}_mpres_${player.id}_${player.tile}_${player.stats?.rolls || 0}`)
      : Math.random;
    const isLucky = rng() < 0.55;
    const delta = isLucky ? (10 + Math.floor(rng() * 7)) : -(7 + Math.floor(rng() * 6));
    const oldTile = player.tile;
    const newTile = Math.max(2, Math.min(96, oldTile + delta));
    const pIdx = players.findIndex(pl => pl.id === player.id);

    if (typeof sfx !== 'undefined') sfx.playEvolution();
    if (typeof showActionBanner === 'function') {
      showActionBanner(
        `❓ PORTAL MISTERI! ${player.name} Masuk...`,
        `Apakah shortcut melesat atau malah zonk mundur?! 🎲`,
        'from-purple-600 via-fuchsia-500 to-amber-400'
      );
    }
    await sleep(750);

    player.tile = newTile;
    const destPos = getPlayerSlotPosition(newTile, pIdx);
    if (typeof showActionBanner === 'function') {
      showActionBanner(
        isLucky ? `🌟 HOKI PORTAL MISTERI! ${player.name} +${newTile - oldTile}!` : `😈 ZONK PORTAL MISTERI! ${player.name} ${newTile - oldTile}!`,
        `Berpindah mendadak dari Kotak ${oldTile} → Kotak ${newTile}!`,
        isLucky ? 'from-emerald-400 via-cyan-500 to-amber-400' : 'from-rose-600 via-purple-700 to-indigo-800'
      );
    }
    if (typeof sfx !== 'undefined') (isLucky ? sfx.playBonusSix() : sfx.playStartled());
    if (typeof spawnShockwaveRing === 'function') spawnShockwaveRing(destPos, isLucky ? 0xfacc15 : 0xf43f5e, 3.6, 0.58);
    if (typeof spawnBurstParticles === 'function') spawnBurstParticles(destPos, isLucky ? 'ladder' : 'snake', 28);
    await animateHop(player, destPos, 420, 0, 1);
    rearrangeTileOccupants(oldTile);
    rearrangeTileOccupants(newTile);
    await sleep(420);
  }

  // Hook sikus game untuk Portal Misteri, Dodge 1x & passing obstacle
  if (typeof startGame === 'function') {
    const _origStartM = startGame;
    startGame = function (mabarData = null) {
      _origStartM(mabarData);
      if (Array.isArray(players)) players.forEach(p => { p._usedQteDodge = false; });
      buildMysteryPortal();
    };
  }

  if (typeof returnToHome === 'function') {
    const _origHomeM = returnToHome;
    returnToHome = function (keepMabarRoom = false) {
      clearGroup(mysteryPortalGroup);
      mysteryPortal = null;
      return _origHomeM(keepMabarRoom);
    };
  }

  if (typeof resolveSameTileBattles === 'function') {
    const _origResolveM = resolveSameTileBattles;
    resolveSameTileBattles = async function (activePlayer) {
      await checkMysteryPortalTrigger(activePlayer);
      return await _origResolveM(activePlayer);
    };
  }

  if (typeof getPassingObstacleAction === 'function') {
    const _origPassing = getPassingObstacleAction;
    getPassingObstacleAction = function (pt, tileNum) {
      const m = getActiveMechanic(currentThemeId);
      if (m.up === 'ori' || m.down === 'ori') return _origPassing(pt, tileNum);
      for (let i = 0; i < SNAKES.length; i++) {
        const sn = SNAKES[i];
        if (sn.start === tileNum) continue;
        const pH = getTilePosition(sn.start);
        if (Math.hypot(pt.x - pH.x, pt.z - pH.z) < 1.15) return 'jump';
      }
      return null;
    };
  }

  // -----------------------------------------------------------------------
  // 9. UI SAKELAR MODE RINTANGAN (BERTEMA vs ULAR TANGGA ORI) DI TAB ARENA
  // -----------------------------------------------------------------------
  function syncMechanicUI() {
    const btnThemed = document.getElementById('btn-mech-themed');
    const btnOri = document.getElementById('btn-mech-ori');
    const badge = document.getElementById('ut-mech-active-label');
    const btnMP = document.getElementById('btn-toggle-mportal');
    const btnQte = document.getElementById('btn-toggle-qtedodge');

    const isOri = mechanicMode === 'ori';
    if (btnThemed) {
      btnThemed.className = `btn-juicy flex-1 py-1.5 px-2 rounded-xl text-xs font-black border-2 transition ${
        !isOri ? 'bg-gradient-to-r from-indigo-500 via-purple-500 to-sky-500 text-white border-white ring-2 ring-amber-300 shadow' : 'bg-white text-indigo-950 border-slate-200'
      }`;
    }
    if (btnOri) {
      btnOri.className = `btn-juicy flex-1 py-1.5 px-2 rounded-xl text-xs font-black border-2 transition ${
        isOri ? 'bg-gradient-to-r from-emerald-500 to-green-600 text-white border-white ring-2 ring-amber-300 shadow' : 'bg-white text-indigo-950 border-slate-200'
      }`;
    }
    if (badge) {
      badge.textContent = getActiveMechanic(currentThemeId).label;
    }
    if (btnMP) {
      btnMP.textContent = portalMisteriEnabled ? '❓ Portal Misteri: ON' : '❓ Portal Misteri: OFF';
      btnMP.className = `btn-juicy flex-1 py-1 px-2 rounded-xl text-[10px] font-black border ${
        portalMisteriEnabled ? 'bg-purple-100 text-purple-900 border-purple-300' : 'bg-slate-100 text-slate-500 border-slate-200'
      }`;
    }
    if (btnQte) {
      btnQte.textContent = qteDodgeEnabled ? '⚡ Tombol Dodge: ON' : '⚡ Tombol Dodge: OFF';
      btnQte.className = `btn-juicy flex-1 py-1 px-2 rounded-xl text-[10px] font-black border ${
        qteDodgeEnabled ? 'bg-amber-100 text-amber-950 border-amber-300' : 'bg-slate-100 text-slate-500 border-slate-200'
      }`;
    }
  }

  function injectMechanicSelectorUI() {
    if (document.getElementById('ut-mech-selector-card')) return;
    const anchor = document.getElementById('mood-selector-bar') || document.getElementById('arena-hero-card');
    if (!anchor) return;

    const card = document.createElement('div');
    card.id = 'ut-mech-selector-card';
    card.className = 'mt-2.5 p-2.5 rounded-2xl bg-white/85 backdrop-blur-sm border-2 border-indigo-200 shadow-sm space-y-2';
    card.innerHTML = `
      <div class="flex items-center justify-between gap-2 px-0.5">
        <span class="text-[11px] font-black text-indigo-950 uppercase tracking-wide">🎢 Gaya Rintangan</span>
        <span id="ut-mech-active-label" class="text-[10px] font-black bg-indigo-100 text-indigo-800 px-2 py-0.5 rounded-full truncate"></span>
      </div>
      <div class="flex items-center gap-1.5">
        <button id="btn-mech-themed" type="button">✨ Bertema Arena</button>
        <button id="btn-mech-ori" type="button">🪜🐍 Ular & Tangga Ori</button>
      </div>
      <div class="flex items-center gap-1.5">
        <button id="btn-toggle-mportal" type="button"></button>
        <button id="btn-toggle-qtedodge" type="button"></button>
      </div>
    `;
    anchor.insertAdjacentElement('afterend', card);

    document.getElementById('btn-mech-themed').onclick = () => {
      if (typeof sfx !== 'undefined') sfx.playClick();
      mechanicMode = 'themed';
      try { localStorage.setItem('ut3d_mech_mode', 'themed'); } catch (e) {}
      if (typeof applyTheme === 'function') applyTheme(currentThemeId);
      if (typeof renderSetupUI === 'function') renderSetupUI();
      syncMechanicUI();
      showToast(`✨ Mekanik Bertema Aktif: ${getActiveMechanic(currentThemeId).label}!`);
    };

    document.getElementById('btn-mech-ori').onclick = () => {
      if (typeof sfx !== 'undefined') sfx.playClick();
      mechanicMode = 'ori';
      try { localStorage.setItem('ut3d_mech_mode', 'ori'); } catch (e) {}
      if (typeof applyTheme === 'function') applyTheme(currentThemeId);
      if (typeof renderSetupUI === 'function') renderSetupUI();
      syncMechanicUI();
      showToast('🪜🐍 Mode Ular & Tangga Ori aktif di semua arena!');
    };

    document.getElementById('btn-toggle-mportal').onclick = () => {
      if (typeof sfx !== 'undefined') sfx.playClick();
      portalMisteriEnabled = !portalMisteriEnabled;
      try { localStorage.setItem('ut3d_portal_misteri', portalMisteriEnabled ? '1' : '0'); } catch (e) {}
      syncMechanicUI();
      showToast(portalMisteriEnabled ? '❓ Portal Misteri (Gacha): AKTIF!' : '❓ Portal Misteri: MATI');
    };

    document.getElementById('btn-toggle-qtedodge').onclick = () => {
      if (typeof sfx !== 'undefined') sfx.playClick();
      qteDodgeEnabled = !qteDodgeEnabled;
      try { localStorage.setItem('ut3d_qte_dodge', qteDodgeEnabled ? '1' : '0'); } catch (e) {}
      syncMechanicUI();
      showToast(qteDodgeEnabled ? '⚡ Quick-Time Dodge 1x: AKTIF!' : '⚡ Quick-Time Dodge: MATI');
    };

    syncMechanicUI();
  }

  if (typeof renderSetupUI === 'function') {
    const _origRenderM = renderSetupUI;
    renderSetupUI = function () {
      _origRenderM();
      syncMechanicUI();
    };
  }

  window.addEventListener('load', () => {
    setTimeout(() => {
      injectMechanicSelectorUI();
      syncMechanicUI();
    }, 360);
  });
})();
