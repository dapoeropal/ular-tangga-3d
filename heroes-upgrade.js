// =========================================================================
// HEROES-UPGRADE.JS — UPGRADE REALISTIS & ANIMASI MULTI-SENDI ANTI-KAKU
// UNTUK 5 AVENGERS + 5 POKEMON + 5 BOBOIBOY (THREE.JS r128 COMPATIBLE)
// =========================================================================
(function applyHeroesArticulatedUpgrade() {
  if (window.__UT3D_HEROES_UPGRADE_LOADED) return;
  window.__UT3D_HEROES_UPGRADE_LOADED = true;

  // -----------------------------------------------------------------------
  // 1. HELPER TEKSTUR, MATERIAL PBR & SENDI MULTI-JOINT
  // -----------------------------------------------------------------------
  const texCache = {};
  function makeTex(key, w, h, drawFn) {
    if (texCache[key]) return texCache[key];
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    drawFn(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.anisotropy = 4;
    t.needsUpdate = true;
    texCache[key] = t;
    return t;
  }

  function makeMat(hex, envMap, roughness = 0.30, metalness = 0.25, emInt = 0.09) {
    return new THREE.MeshStandardMaterial({
      color: hex,
      emissive: hex,
      emissiveIntensity: emInt,
      roughness,
      metalness,
      envMap
    });
  }

  function makeGlow(hex, intensity = 0.95) {
    return new THREE.MeshStandardMaterial({
      color: hex,
      emissive: hex,
      emissiveIntensity: intensity,
      roughness: 0.12,
      metalness: 0.15
    });
  }

  function makeTexMat(tex, envMap, roughness = 0.30, metalness = 0.14, emInt = 0.16) {
    return new THREE.MeshStandardMaterial({
      map: tex,
      emissive: 0xffffff,
      emissiveMap: tex,
      emissiveIntensity: emInt,
      roughness,
      metalness,
      envMap
    });
  }

  function applyHeroSkin(mesh, skinHex) {
    if (!mesh || skinHex === null || skinHex === undefined) return;
    const col = new THREE.Color(skinHex);
    mesh.traverse(o => {
      if (o.isMesh && o.userData && o.userData.skinPart && o.material && o.material.color) {
        o.material = o.material.clone();
        o.material.color.copy(col);
        if (o.material.emissive && o.material.emissiveIntensity > 0 && o.material.emissiveIntensity < 0.25) {
          o.material.emissive.copy(col);
        }
        o.material.needsUpdate = true;
      }
    });
  }

  function makeDizzyRing(yPos = 1.62) {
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

  // Lengan 2-sendi (Bahu -> Lengan Atas -> Siku -> Lengan Bawah -> Tangan)
  function createArticulatedArm(opts) {
    const {
      x, y, z = 0, upperR = 0.068, lowerR = 0.058, upperLen = 0.21, lowerLen = 0.21,
      shoulderMat, upperMat, lowerMat, handMat, handR = 0.068, tagSkin = false
    } = opts;
    const shoulder = new THREE.Group();
    shoulder.position.set(x, y, z);

    const shCap = new THREE.Mesh(new THREE.SphereGeometry(upperR * 1.28, 14, 12), shoulderMat || upperMat);
    if (tagSkin) shCap.userData.skinPart = true;
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(upperR, upperR * 0.88, upperLen, 12), upperMat);
    upper.position.y = -upperLen * 0.5;
    if (tagSkin) upper.userData.skinPart = true;

    const elbow = new THREE.Group();
    elbow.position.y = -upperLen;
    const elbBall = new THREE.Mesh(new THREE.SphereGeometry(lowerR * 1.05, 10, 8), lowerMat || upperMat);
    const fore = new THREE.Mesh(new THREE.CylinderGeometry(lowerR * 1.02, lowerR * 0.88, lowerLen, 12), lowerMat || upperMat);
    fore.position.y = -lowerLen * 0.5;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(handR, 12, 10), handMat || lowerMat || upperMat);
    hand.position.y = -lowerLen - handR * 0.35;

    elbow.add(elbBall, fore, hand);
    shoulder.add(shCap, upper, elbow);
    return { shoulder, elbow, hand };
  }

  // Kaki 2-sendi (Pinggul -> Paha -> Lutut -> Betis -> Sepatu/Kaki)
  function createArticulatedLeg(opts) {
    const {
      x, y, z = 0, thighR = 0.082, shinR = 0.072, thighLen = 0.24, shinLen = 0.23,
      thighMat, shinMat, bootMat, footScale = [1.0, 0.58, 1.52], tagSkin = false
    } = opts;
    const hip = new THREE.Group();
    hip.position.set(x, y, z);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(thighR, thighR * 0.86, thighLen, 12), thighMat);
    thigh.position.y = -thighLen * 0.5;
    if (tagSkin) thigh.userData.skinPart = true;

    const knee = new THREE.Group();
    knee.position.y = -thighLen;
    const kneeCap = new THREE.Mesh(new THREE.SphereGeometry(shinR * 1.08, 10, 8), shinMat || thighMat);
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(shinR * 1.02, shinR * 0.90, shinLen, 12), shinMat || thighMat);
    shin.position.y = -shinLen * 0.5;
    const foot = new THREE.Mesh(new THREE.SphereGeometry(shinR * 1.15, 12, 10), bootMat || shinMat || thighMat);
    foot.scale.set(footScale[0], footScale[1], footScale[2]);
    foot.position.set(0, -shinLen - shinR * 0.25, shinR * 0.65);

    knee.add(kneeCap, shin, foot);
    hip.add(thigh, knee);
    return { hip, knee, foot };
  }

  // Sayap naga/kelelawar terpahat
  function makeSculptedBatWing(side, wingMat, boneMat, span = 1.0) {
    const pivot = new THREE.Group();
    const s = span;
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.032 * s, 0.044 * s, 0.42 * s, 8), boneMat);
    arm.rotation.z = side * (Math.PI / 2 - 0.30);
    arm.position.set(side * 0.20 * s, 0.08 * s, 0.02);
    pivot.add(arm);

    const elbow = new THREE.Vector3(side * 0.38 * s, 0.16 * s, 0.06 * s);
    const tips = [
      new THREE.Vector3(side * 1.04 * s, 0.28 * s, -0.10 * s),
      new THREE.Vector3(side * 0.84 * s, 0.05 * s, -0.52 * s),
      new THREE.Vector3(side * 0.44 * s, -0.06 * s, -0.62 * s)
    ];
    tips.forEach(tip => {
      const d = new THREE.Vector3().subVectors(tip, elbow);
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.013 * s, 0.025 * s, d.length(), 6), boneMat);
      b.position.copy(elbow).addScaledVector(d, 0.5);
      b.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
      pivot.add(b);
    });

    const rF = new THREE.Vector3(0, 0, 0.02), rB = new THREE.Vector3(side * 0.06 * s, -0.05 * s, -0.36 * s);
    const v = new Float32Array([
      rF.x, rF.y, rF.z, elbow.x, elbow.y, elbow.z, tips[0].x, tips[0].y, tips[0].z,
      elbow.x, elbow.y, elbow.z, tips[1].x, tips[1].y, tips[1].z, tips[0].x, tips[0].y, tips[0].z,
      elbow.x, elbow.y, elbow.z, tips[2].x, tips[2].y, tips[2].z, tips[1].x, tips[1].y, tips[1].z,
      rF.x, rF.y, rF.z, rB.x, rB.y, rB.z, elbow.x, elbow.y, elbow.z,
      rB.x, rB.y, rB.z, tips[2].x, tips[2].y, tips[2].z, elbow.x, elbow.y, elbow.z
    ]);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(v, 3));
    geo.computeVertexNormals();
    pivot.add(new THREE.Mesh(geo, wingMat));
    return pivot;
  }

  // Mata anime high-res 512x256
  function drawHQEye(ctx, cx, cy, irisTop, irisBot, opts = {}) {
    const w = opts.w || 40, h = opts.h || 28;
    const tilt = opts.tilt || 0;
    const isRight = !!opts.isRight;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(isRight ? -tilt : tilt);

    ctx.beginPath();
    ctx.moveTo(-w * 0.55, 2);
    ctx.quadraticCurveTo(0, -h * 0.72, w * 0.55, 1);
    ctx.quadraticCurveTo(0, h * 0.68, -w * 0.55, 2);
    ctx.closePath();
    ctx.fillStyle = '#ffffff';
    ctx.fill();

    ctx.save();
    ctx.clip();
    const ir = opts.irisR || h * 0.48;
    const g = ctx.createLinearGradient(0, -ir, 0, ir);
    g.addColorStop(0, irisTop); g.addColorStop(0.62, irisBot); g.addColorStop(1, '#ffffff');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 1, ir, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(15,23,42,0.8)'; ctx.lineWidth = 2; ctx.stroke();

    ctx.fillStyle = '#09090b';
    if (opts.slit) {
      ctx.beginPath(); ctx.ellipse(0, 1, ir * 0.22, ir * 0.80, 0, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.beginPath(); ctx.arc(0, 1, ir * 0.46, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(ir * 0.36, -ir * 0.28, ir * 0.28, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(-ir * 0.30, ir * 0.34, ir * 0.14, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    ctx.strokeStyle = '#0f172a'; ctx.lineWidth = opts.lashW || 5.0; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-w * 0.58, 2); ctx.quadraticCurveTo(0, -h * 0.74, w * 0.58, 1); ctx.stroke();
    ctx.lineWidth = 1.8; ctx.strokeStyle = 'rgba(15,23,42,0.55)';
    ctx.beginPath(); ctx.moveTo(-w * 0.36, h * 0.36); ctx.quadraticCurveTo(0, h * 0.54, w * 0.36, h * 0.36); ctx.stroke();
    ctx.restore();
  }

  // Dummy legs agar fx-gameplay.js selalu pakai mode jalan menapak (bukan chibi hop!)
  function attachCompatibleDummyFlags(group, extraFlags = {}) {
    group.userData.legL = new THREE.Object3D();
    group.userData.legR = new THREE.Object3D();
    if (extraFlags.isFlyerWing) {
      group.userData._wingL = new THREE.Object3D();
      group.userData._wingR = new THREE.Object3D();
    }
    if (extraFlags.isHover) {
      group.userData._hoverboard = new THREE.Object3D();
    }
  }

  // =======================================================================
  // 2. TEKSTUR WAJAH & KOSTUM AVENGERS 512px
  // =======================================================================
  function getAvengerFaceHQ(id, isEvo) {
    return makeTex(`avg_hq_face_${id}_${isEvo ? 1 : 0}`, 512, 256, (ctx, W, H) => {
      const cx = 256, eyeY = 128, sep = 34;
      if (id === 'ironman') {
        ctx.fillStyle = '#b91c1c'; ctx.fillRect(0, 0, W, H);
        // Faceplate emas MK-85 bersudut tegas
        const g = ctx.createLinearGradient(0, 56, 0, 210);
        g.addColorStop(0, '#fef08a'); g.addColorStop(0.5, '#facc15'); g.addColorStop(1, '#ca8a04');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(cx - 58, 62); ctx.lineTo(cx + 58, 62); ctx.lineTo(cx + 68, 128);
        ctx.lineTo(cx + 46, 204); ctx.lineTo(cx - 46, 204); ctx.lineTo(cx - 68, 128);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#7f1d1d'; ctx.lineWidth = 5; ctx.stroke();
        // Lekukan dahi merah
        ctx.fillStyle = '#b91c1c';
        ctx.beginPath(); ctx.moveTo(cx - 24, 58); ctx.lineTo(cx + 24, 58); ctx.lineTo(cx + 16, 94); ctx.lineTo(cx - 16, 94); ctx.closePath(); ctx.fill();
        // Mata LED Cyan menyala
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(cx - 54, 114, 42, 18); ctx.fillRect(cx + 12, 114, 42, 18);
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath(); ctx.moveTo(cx - 50, 117); ctx.lineTo(cx - 15, 122); ctx.lineTo(cx - 18, 130); ctx.lineTo(cx - 48, 127); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(cx + 50, 117); ctx.lineTo(cx + 15, 122); ctx.lineTo(cx + 18, 130); ctx.lineTo(cx + 48, 127); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ffffff'; ctx.fillRect(cx - 42, 121, 18, 4); ctx.fillRect(cx + 24, 121, 18, 4);
        // Garis rahang & mulut metalik
        ctx.strokeStyle = '#7f1d1d'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(cx - 32, 174); ctx.lineTo(cx + 32, 174); ctx.stroke();
      } else if (id === 'spiderman') {
        ctx.fillStyle = isEvo ? '#991b1b' : '#dc2626'; ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = isEvo ? 'rgba(250,204,21,0.55)' : 'rgba(15,23,42,0.58)'; ctx.lineWidth = 2.6;
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * Math.PI * 2;
          ctx.beginPath(); ctx.moveTo(cx, 136); ctx.lineTo(cx + Math.cos(a) * 180, 136 + Math.sin(a) * 140); ctx.stroke();
        }
        [24, 52, 82, 114].forEach(r => { ctx.beginPath(); ctx.ellipse(cx, 136, r * 1.15, r, 0, 0, Math.PI * 2); ctx.stroke(); });
        // 2 Lensa besar ekspresif Spider-Man
        [-1, 1].forEach(s => {
          ctx.save(); ctx.translate(cx, 126); ctx.scale(s, 1);
          ctx.beginPath(); ctx.moveTo(10, 6); ctx.quadraticCurveTo(32, -32, 68, -20); ctx.quadraticCurveTo(56, 26, 16, 18); ctx.closePath();
          ctx.fillStyle = '#09090b'; ctx.fill();
          ctx.beginPath(); ctx.moveTo(17, 4); ctx.quadraticCurveTo(34, -21, 58, -12); ctx.quadraticCurveTo(48, 17, 22, 12); ctx.closePath();
          ctx.fillStyle = isEvo ? '#38bdf8' : '#ffffff'; ctx.fill();
          ctx.restore();
        });
      } else if (id === 'cap') {
        ctx.fillStyle = '#1e3a8a'; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#fcd5b5'; ctx.fillRect(cx - 56, 138, 112, 84);
        // Tali dagu cokelat
        ctx.fillStyle = '#78350f'; ctx.fillRect(cx - 58, 138, 12, 74); ctx.fillRect(cx + 46, 138, 12, 74);
        ctx.fillStyle = '#ffffff'; ctx.font = '900 44px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('A', cx, 96);
        drawHQEye(ctx, cx - sep, eyeY, '#0284c7', '#38bdf8', { isRight: false, w: 34, h: 20, tilt: 0.08, lashW: 4.0 });
        drawHQEye(ctx, cx + sep, eyeY, '#0284c7', '#38bdf8', { isRight: true,  w: 34, h: 20, tilt: 0.08, lashW: 4.0 });
        ctx.strokeStyle = '#7c2d12'; ctx.lineWidth = 3.2;
        ctx.beginPath(); ctx.moveTo(cx - 16, 172); ctx.lineTo(cx + 16, 170); ctx.stroke();
      } else if (id === 'thor') {
        const bg = ctx.createLinearGradient(0, 50, 0, 230);
        bg.addColorStop(0, '#fde0c4'); bg.addColorStop(1, '#e8b691');
        ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
        // Jenggot & kumis emas Nordik
        ctx.fillStyle = '#ca8a04';
        ctx.beginPath(); ctx.arc(cx, 174, 56, 0.05 * Math.PI, 0.95 * Math.PI); ctx.fill();
        ctx.fillRect(cx - 32, 162, 64, 12);
        if (isEvo) {
          // Mata Petir Menyala Thor Awakened!
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath(); ctx.ellipse(cx - sep, eyeY, 18, 10, 0.1, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.ellipse(cx + sep, eyeY, 18, 10, -0.1, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath(); ctx.ellipse(cx - sep, eyeY, 10, 5, 0.1, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.ellipse(cx + sep, eyeY, 10, 5, -0.1, 0, Math.PI * 2); ctx.fill();
        } else {
          drawHQEye(ctx, cx - sep, eyeY, '#0369a1', '#38bdf8', { isRight: false, w: 34, h: 20, tilt: 0.10, lashW: 4.0 });
          drawHQEye(ctx, cx + sep, eyeY, '#0369a1', '#38bdf8', { isRight: true,  w: 34, h: 20, tilt: 0.10, lashW: 4.0 });
        }
        ctx.strokeStyle = '#a16207'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(cx - 54, eyeY - 18); ctx.lineTo(cx - 18, eyeY - 12); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx + 54, eyeY - 18); ctx.lineTo(cx + 18, eyeY - 12); ctx.stroke();
        ctx.strokeStyle = '#7c2d12'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(cx - 14, 178); ctx.lineTo(cx + 14, 178); ctx.stroke();
      } else {
        // Hulk wajah garang berurat
        const bg = ctx.createLinearGradient(0, 50, 0, 230);
        bg.addColorStop(0, '#22c55e'); bg.addColorStop(1, '#15803d');
        ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
        drawHQEye(ctx, cx - sep, eyeY, '#15803d', '#4ade80', { isRight: false, w: 34, h: 18, tilt: 0.18, lashW: 5.5 });
        drawHQEye(ctx, cx + sep, eyeY, '#15803d', '#4ade80', { isRight: true,  w: 34, h: 18, tilt: 0.18, lashW: 5.5 });
        ctx.strokeStyle = '#052e16'; ctx.lineWidth = 7;
        ctx.beginPath(); ctx.moveTo(cx - 56, eyeY - 22); ctx.lineTo(cx - 14, eyeY - 8); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx + 56, eyeY - 22); ctx.lineTo(cx + 14, eyeY - 8); ctx.stroke();
        // Mulut menggeram & gigi putih rapat
        ctx.fillStyle = '#09090b'; ctx.fillRect(cx - 38, 162, 76, 26);
        ctx.fillStyle = '#ffffff'; ctx.fillRect(cx - 34, 165, 68, 9); ctx.fillRect(cx - 34, 176, 68, 9);
        ctx.strokeStyle = '#09090b'; ctx.lineWidth = 2;
        for (let x = cx - 24; x <= cx + 24; x += 12) { ctx.beginPath(); ctx.moveTo(x, 165); ctx.lineTo(x, 185); ctx.stroke(); }
      }
    });
  }

  function getSpiderSuitTex(isEvo) {
    return makeTex(`spidey_suit_hq_${isEvo ? 1 : 0}`, 256, 256, (ctx, w, h) => {
      ctx.fillStyle = isEvo ? '#991b1b' : '#dc2626'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = isEvo ? '#1e1b4b' : '#1d4ed8';
      ctx.fillRect(0, 118, 54, 138); ctx.fillRect(202, 118, 54, 138);
      ctx.strokeStyle = isEvo ? 'rgba(250,204,21,0.55)' : 'rgba(15,23,42,0.58)'; ctx.lineWidth = 2.6;
      for (let i = 0; i <= 256; i += 24) {
        ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 256); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(256, i); ctx.stroke();
      }
      const emCol = isEvo ? '#facc15' : '#09090b';
      ctx.fillStyle = emCol;
      ctx.beginPath(); ctx.ellipse(128, 96, 13, 24, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = emCol; ctx.lineWidth = 5;
      [-1, 1].forEach(s => [-22, -8, 8, 22].forEach(dy => {
        ctx.beginPath(); ctx.moveTo(128, 96); ctx.lineTo(128 + s * 46, 96 + dy); ctx.stroke();
      }));
    });
  }

  function getCapTorsoTex() {
    return makeTex('cap_torso_hq', 256, 256, (ctx) => {
      ctx.fillStyle = '#1e3a8a'; ctx.fillRect(0, 0, 256, 256);
      // Motif sisik baju zirah Captain America
      ctx.strokeStyle = 'rgba(148,163,184,0.22)'; ctx.lineWidth = 2;
      for (let y = 12; y < 140; y += 16) for (let x = 10; x < 246; x += 20) {
        ctx.beginPath(); ctx.arc(x + ((y / 16) % 2) * 10, y, 8, 0, Math.PI); ctx.stroke();
      }
      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#dc2626' : '#f8fafc';
        ctx.fillRect(58 + i * 28, 142, 28, 96);
      }
      ctx.fillStyle = '#e2e8f0'; ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const a1 = (i * 72 - 90) * Math.PI / 180, a2 = ((i * 72 + 36) - 90) * Math.PI / 180;
        if (i === 0) ctx.moveTo(128 + Math.cos(a1) * 34, 84 + Math.sin(a1) * 34);
        else ctx.lineTo(128 + Math.cos(a1) * 34, 84 + Math.sin(a1) * 34);
        ctx.lineTo(128 + Math.cos(a2) * 14, 84 + Math.sin(a2) * 14);
      }
      ctx.closePath(); ctx.fill();
    });
  }

  function buildMjolnirHQ(isStormbreaker, envMap) {
    const h = new THREE.Group();
    const metal = makeMat(0xcbd5e1, envMap, 0.18, 0.85, 0.08);
    const wood = makeMat(0x78350f, envMap, 0.72, 0.08, 0.02);
    const glow = makeGlow(0x38bdf8, 0.95);
    if (!isStormbreaker) {
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.030, 0.36, 10), wood);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.28), metal); head.position.y = 0.22;
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.03, 0.29), glow); band.position.y = 0.22;
      h.add(grip, head, band);
    } else {
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.036, 0.62, 10), wood); grip.position.y = 0.10;
      const axe = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.19, 0.04, 14), metal);
      axe.rotation.z = Math.PI / 2; axe.scale.set(1.3, 1, 1.45); axe.position.set(0, 0.38, 0.13);
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.18), metal); back.position.set(0, 0.38, -0.09);
      const edge = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.018, 8, 18), glow);
      edge.rotation.y = Math.PI / 2; edge.position.set(0, 0.38, 0.13);
      h.add(grip, axe, back, edge);
    }
    return h;
  }

  // =======================================================================
  // 3. BUILDER AVENGERS 3D ARTIKULASI PENUH
  // =======================================================================
  function buildAvengerHQ(char, isEvolved, envMap) {
    const id = char.id;
    const isHulk = id === 'hulk';
    const sc = isHulk ? 1.18 : 1.0;

    const g = new THREE.Group();
    const bodyPivot = new THREE.Group();
    g.add(bodyPivot);

    const goldMat = makeMat(0xfacc15, envMap, 0.18, 0.78, 0.10);
    const silverMat = makeMat(0xe2e8f0, envMap, 0.18, 0.80, 0.08);
    const darkMat = makeMat(0x1e293b, envMap, 0.45, 0.35, 0.03);
    const skinMat = makeMat(isHulk ? 0x22c55e : 0xfcd5b5, envMap, 0.42, 0.05, 0.06);
    const cyanGlow = makeGlow(0x38bdf8, 0.98);

    let thighMat, shinMat, bootMat, armUpMat, armLowMat, handMat, torsoMat;
    if (id === 'ironman') {
      const redMetal = makeMat(0xdc2626, envMap, 0.18, 0.72, 0.12);
      thighMat = goldMat; shinMat = redMetal; bootMat = redMetal;
      armUpMat = goldMat; armLowMat = redMetal; handMat = redMetal; torsoMat = redMetal;
    } else if (id === 'cap') {
      const navy = makeMat(0x1e3a8a, envMap, 0.38, 0.18, 0.08);
      const leather = makeMat(0x7c2d12, envMap, 0.50, 0.12, 0.04);
      thighMat = navy; shinMat = leather; bootMat = leather;
      armUpMat = navy; armLowMat = leather; handMat = leather;
      torsoMat = makeTexMat(getCapTorsoTex(), envMap, 0.34, 0.18, 0.14);
    } else if (id === 'thor') {
      const gunmetal = makeMat(0x334155, envMap, 0.28, 0.62, 0.08);
      thighMat = gunmetal; shinMat = darkMat; bootMat = darkMat;
      armUpMat = isEvolved ? silverMat : skinMat; armLowMat = gunmetal; handMat = darkMat; torsoMat = gunmetal;
    } else if (id === 'spiderman') {
      const redWeb = makeTexMat(getSpiderSuitTex(isEvolved), envMap, 0.30, isEvolved ? 0.45 : 0.12, 0.14);
      const blueSuit = makeMat(isEvolved ? 0x1e1b4b : 0x1d4ed8, envMap, 0.34, isEvolved ? 0.40 : 0.10, 0.08);
      thighMat = blueSuit; shinMat = redWeb; bootMat = redWeb;
      armUpMat = blueSuit; armLowMat = redWeb; handMat = redWeb; torsoMat = redWeb;
    } else {
      const purple = makeMat(0x7e22ce, envMap, 0.62, 0.06, 0.08);
      thighMat = purple; shinMat = skinMat; bootMat = skinMat;
      armUpMat = skinMat; armLowMat = skinMat; handMat = skinMat; torsoMat = skinMat;
    }

    // 1. Kaki 2-Sendi Atletis
    const legL = createArticulatedLeg({ x: -0.125 * sc, y: 0.52 * sc, thighR: 0.082 * sc, shinR: 0.072 * sc, thighLen: 0.24 * sc, shinLen: 0.23 * sc, thighMat, shinMat, bootMat, tagSkin: id !== 'cap' });
    const legR = createArticulatedLeg({ x:  0.125 * sc, y: 0.52 * sc, thighR: 0.082 * sc, shinR: 0.072 * sc, thighLen: 0.24 * sc, shinLen: 0.23 * sc, thighMat, shinMat, bootMat, tagSkin: id !== 'cap' });
    bodyPivot.add(legL.hip, legR.hip);

    // 2. Torso Berpinggang & Dada Terpahat (bisa memutar halus saat berlari!)
    const torsoPivot = new THREE.Group();
    torsoPivot.position.y = 0.52 * sc;
    bodyPivot.add(torsoPivot);

    const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * sc, 0.16 * sc, 0.14 * sc, 16), thighMat);
    const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.255 * sc, 0.175 * sc, 0.39 * sc, 22), torsoMat);
    chest.scale.set(1.10, 1.0, 0.80); chest.position.y = 0.25 * sc; chest.rotation.y = -Math.PI / 2;
    if (id !== 'spiderman' && id !== 'cap') chest.userData.skinPart = true;

    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.186 * sc, 0.186 * sc, 0.065 * sc, 18), id === 'ironman' ? goldMat : bootMat);
    belt.scale.set(1.04, 1, 0.84); belt.position.y = 0.05 * sc;
    torsoPivot.add(pelvis, chest, belt);

    if (id === 'ironman') {
      const arcOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.025, 6), silverMat);
      arcOuter.rotation.x = Math.PI / 2; arcOuter.position.set(0, 0.30, 0.205);
      const arcCore = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.032, 6), cyanGlow);
      arcCore.rotation.x = Math.PI / 2; arcCore.position.set(0, 0.30, 0.208);
      // Pelat abs emas
      const absG = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.04), goldMat);
      absG.position.set(0, 0.14, 0.17);
      torsoPivot.add(arcOuter, arcCore, absG);
    } else if (id === 'thor') {
      [[-0.09, 0.34], [0.09, 0.34], [-0.08, 0.22], [0.08, 0.22], [-0.07, 0.10], [0.07, 0.10]].forEach(([dx, dy]) => {
        const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.025, 12), isEvolved ? cyanGlow : silverMat);
        disc.rotation.x = Math.PI / 2; disc.position.set(dx, dy, 0.19); torsoPivot.add(disc);
      });
    } else if (id === 'hulk') {
      // Pahatan otot dada & bahu Hulk yang masif!
      [-0.13 * sc, 0.13 * sc].forEach(px => {
        const pec = new THREE.Mesh(new THREE.SphereGeometry(0.15 * sc, 14, 12), skinMat);
        pec.scale.set(1.05, 0.88, 0.72); pec.position.set(px, 0.30 * sc, 0.14 * sc); torsoPivot.add(pec);
      });
      const traps = new THREE.Mesh(new THREE.SphereGeometry(0.24 * sc, 14, 10), skinMat);
      traps.scale.set(1.2, 0.55, 0.85); traps.position.set(0, 0.44 * sc, -0.02); torsoPivot.add(traps);
    }

    // 3. Lengan 2-Sendi Heroik
    const armL = createArticulatedArm({ x: -0.29 * sc, y: 0.37 * sc, upperR: 0.072 * sc, lowerR: 0.064 * sc, upperLen: 0.21 * sc, lowerLen: 0.20 * sc, shoulderMat: id === 'ironman' ? torsoMat : armUpMat, upperMat: armUpMat, lowerMat: armLowMat, handMat, handR: (isHulk ? 0.105 : 0.068) * sc });
    const armR = createArticulatedArm({ x:  0.29 * sc, y: 0.37 * sc, upperR: 0.072 * sc, lowerR: 0.064 * sc, upperLen: 0.21 * sc, lowerLen: 0.20 * sc, shoulderMat: id === 'ironman' ? torsoMat : armUpMat, upperMat: armUpMat, lowerMat: armLowMat, handMat, handR: (isHulk ? 0.105 : 0.068) * sc });
    torsoPivot.add(armL.shoulder, armR.shoulder);

    // 4. Kepala & Wajah 512px Terpahat
    const headPivot = new THREE.Group();
    headPivot.position.y = 0.58 * sc;
    torsoPivot.add(headPivot);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.075 * sc, 0.092 * sc, 0.12 * sc, 12), (id === 'ironman' || id === 'spiderman') ? torsoMat : skinMat);
    neck.position.y = -0.14 * sc;
    const faceMat = makeTexMat(getAvengerFaceHQ(id, isEvolved), envMap, id === 'ironman' ? 0.20 : 0.34, id === 'ironman' ? 0.52 : 0.06, 0.16);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.205 * sc, 28, 22), faceMat);
    skull.scale.set(0.95, 1.06, 0.98); skull.rotation.y = -Math.PI / 2;
    headPivot.add(neck, skull);

    const earMat = (id === 'ironman' || id === 'spiderman') ? torsoMat : (id === 'cap' ? thighMat : skinMat);
    [-0.195 * sc, 0.195 * sc].forEach(ex => {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.042 * sc, 10, 8), earMat);
      ear.scale.set(0.55, 1.12, 0.80); ear.position.set(ex, -0.01, -0.01); headPivot.add(ear);
    });
    if (id !== 'spiderman' && id !== 'ironman') {
      const nose = new THREE.Mesh(new THREE.ConeGeometry(0.020 * sc, 0.045 * sc, 8), skinMat);
      nose.rotation.x = Math.PI / 2 - 0.15; nose.position.set(0, -0.03 * sc, 0.20 * sc); headPivot.add(nose);
    }

    // 5. Aksesori, Senjata & Evolusi Khas Masing-masing Avenger
    let capeTop = null, capeBot = null, wingL = null, wingR = null, waldoes = [];

    if (id === 'ironman') {
      // Thruster telapak tangan menyala
      [armL, armR].forEach(a => {
        const rep = new THREE.Mesh(new THREE.CircleGeometry(0.048, 12), cyanGlow);
        rep.rotation.x = Math.PI / 2; rep.position.y = -0.26; a.elbow.add(rep);
      });
      if (isEvolved) {
        // 6 Bilah Nano-Wings MK-85 + Perisai Energi Hologram!
        wingL = new THREE.Group(); wingL.position.set(-0.14, 0.34, -0.20);
        wingR = new THREE.Group(); wingR.position.set( 0.14, 0.34, -0.20);
        [[-1, wingL], [1, wingR]].forEach(([s, wg]) => {
          for (let b = 0; b < 3; b++) {
            const bl = new THREE.Mesh(new THREE.BoxGeometry(0.46 - b * 0.06, 0.085, 0.035), torsoMat);
            bl.position.set(s * (0.24 + b * 0.04), 0.14 - b * 0.11, -0.04);
            bl.rotation.z = s * (0.45 - b * 0.26);
            const vein = new THREE.Mesh(new THREE.BoxGeometry(0.40 - b * 0.05, 0.028, 0.042), cyanGlow);
            vein.position.copy(bl.position); vein.rotation.copy(bl.rotation);
            wg.add(bl, vein);
          }
          torsoPivot.add(wg);
        });
        const holoShield = new THREE.Mesh(
          new THREE.CylinderGeometry(0.28, 0.28, 0.02, 6),
          new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.45 })
        );
        holoShield.rotation.z = Math.PI / 2; holoShield.position.set(-0.12, -0.14, 0.06);
        armL.elbow.add(holoShield);
      }
    } else if (id === 'cap') {
      const shieldTex = typeof createCapShieldTexture === 'function' ? createCapShieldTexture() : null;
      const shield = new THREE.Mesh(
        new THREE.CylinderGeometry(0.30, 0.30, 0.042, 30),
        [
          makeMat(0xdc2626, envMap, 0.22, 0.55, 0.08),
          shieldTex ? makeTexMat(shieldTex, envMap, 0.20, 0.55, 0.14) : makeMat(0xdc2626, envMap),
          silverMat
        ]
      );
      shield.rotation.z = Math.PI / 2; shield.position.set(-0.11, -0.14, 0.04);
      armL.elbow.add(shield);
      if (isEvolved) {
        const mj = buildMjolnirHQ(false, envMap);
        mj.position.set(0.02, -0.24, 0.12); mj.rotation.x = 1.25;
        armR.elbow.add(mj);
      }
    } else if (id === 'thor') {
      // Rambut pirang belakang terbuka depan (anti tutup mata!) + Helm Sayap Perak
      const hairMat = makeMat(0xeab308, envMap, 0.42, 0.10, 0.08);
      const hairBack = new THREE.Mesh(new THREE.SphereGeometry(0.215, 18, 12, Math.PI * 0.85, Math.PI * 1.30, Math.PI * 0.15, Math.PI * 0.65), hairMat);
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.202, 0.026, 8, 22), silverMat);
      band.rotation.x = Math.PI / 2; band.position.y = 0.10;
      headPivot.add(hairBack, band);
      [-0.21, 0.21].forEach(wx => {
        const hw = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.26, 8), silverMat);
        hw.position.set(wx, 0.16, -0.02); hw.rotation.z = wx < 0 ? 0.52 : -0.52; headPivot.add(hw);
      });
      // Jubah merah 2 segmen (bagian atas + bagian bawah ikut melambai!)
      const capeMat = makeMat(0xdc2626, envMap, 0.52, 0.08, 0.10);
      capeMat.side = THREE.DoubleSide;
      capeTop = new THREE.Group(); capeTop.position.set(0, 0.42, -0.18);
      const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.42, 0.03), capeMat); c1.position.set(0, -0.21, -0.04);
      capeBot = new THREE.Group(); capeBot.position.set(0, -0.42, -0.04);
      const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.40, 0.025), capeMat); c2.position.y = -0.20;
      capeBot.add(c2); capeTop.add(c1, capeBot); torsoPivot.add(capeTop);

      const weap = buildMjolnirHQ(isEvolved, envMap);
      weap.position.set(0.02, -0.24, 0.12); weap.rotation.x = 1.25;
      armR.elbow.add(weap);
    } else if (id === 'spiderman' && isEvolved) {
      // 4 Kaki Laba-Laba Emas Iron Spider yang ikut bergerak luwes!
      [[-1, 0.30], [1, 0.30], [-1, -0.12], [1, -0.12]].forEach(([s, dy]) => {
        const wPivot = new THREE.Group();
        wPivot.position.set(s * 0.10, 0.30 + dy * 0.3, -0.16);
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(s * 0.34, 0.30 + dy * 0.5, -0.18),
          new THREE.Vector3(s * 0.48, -0.12 + dy * 0.4, 0.02)
        ]);
        const legMesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.026, 8, false), goldMat);
        wPivot.add(legMesh);
        torsoPivot.add(wPivot);
        waldoes.push({ pivot: wPivot, side: s, dy });
      });
    } else if (id === 'hulk') {
      const hairBack = new THREE.Mesh(new THREE.SphereGeometry(0.212 * sc, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.40), darkMat);
      hairBack.position.y = 0.04 * sc; headPivot.add(hairBack);
      if (isEvolved) {
        const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.16 * sc, 14, 12), silverMat);
        pauldron.position.set(-0.04, 0.04, 0); armL.shoulder.add(pauldron);
        const crest = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 0.36), makeMat(0xdc2626, envMap));
        crest.position.set(0, 0.24 * sc, -0.02); headPivot.add(crest);
        const warH = buildMjolnirHQ(true, envMap); warH.scale.setScalar(1.25);
        warH.position.set(0.04, -0.26 * sc, 0.14); warH.rotation.x = 1.2; armR.elbow.add(warH);
      }
    }

    if (typeof addPedestal === 'function') addPedestal(g, char.hex || 0x38bdf8, isHulk ? 0.50 : 0.43);
    const dz = makeDizzyRing(isHulk ? 1.80 : 1.62); g.add(dz); g.userData.dizzyRing = dz;

    attachCompatibleDummyFlags(g, { isFlyerWing: false });
    g.userData._isHeroUpgrade = true;
    g.userData._heroKind = id === 'ironman' || id === 'thor' ? 'fly_hero' : (id === 'spiderman' ? 'agile_hero' : (isHulk ? 'heavy_hero' : 'biped_hero'));
    g.userData._rig = {
      bodyPivot, torsoPivot, headPivot,
      armL, armR, legL, legR,
      capeTop, capeBot, wingL, wingR, waldoes
    };
    return g;
  }

  // =======================================================================
  // 4. BUILDER POKEMON 3D DETAIL + ANATOMI HALUS + ARTIKULASI PENUH
  // =======================================================================
  function getSquirtleShellTex() {
    return makeTex('sq_shell_hq', 256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#9a3412'; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#451a03'; ctx.lineWidth = 8;
      // Pola heksagonal tempurung kura-kura
      [[128, 128, 56], [42, 68, 44], [214, 68, 44], [42, 188, 44], [214, 188, 44], [128, 22, 42], [128, 234, 42]].forEach(([x, y, r]) => {
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fillStyle = '#c2410c'; ctx.fill(); ctx.stroke();
      });
    });
  }

  function getPokemonFaceHQ(sp, isEvo) {
    return makeTex(`poke_hq_face_${sp}_${isEvo ? 1 : 0}`, 512, 256, (ctx, W, H) => {
      const bases = {
        pikachu: isEvo ? '#f59e0b' : '#facc15',
        charmander: isEvo ? '#ea580c' : '#f97316',
        squirtle: isEvo ? '#2563eb' : '#38bdf8',
        bulbasaur: '#2dd4bf',
        eevee: isEvo ? '#fce7f3' : '#b45309'
      };
      ctx.fillStyle = bases[sp] || '#facc15';
      ctx.fillRect(0, 0, W, H);
      const cx = 256, eyeY = 124, sep = 38;

      if (sp === 'pikachu') {
        drawHQEye(ctx, cx - sep, eyeY, '#09090b', '#1e293b', { isRight: false, w: 32, h: 30, irisR: 13, lashW: 3.5 });
        drawHQEye(ctx, cx + sep, eyeY, '#09090b', '#1e293b', { isRight: true,  w: 32, h: 30, irisR: 13, lashW: 3.5 });
        // Pipi listrik bulat merah / emas
        ctx.fillStyle = isEvo ? '#fef08a' : '#ef4444';
        ctx.beginPath(); ctx.arc(cx - 64, 152, 18, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(cx + 64, 152, 18, 0, Math.PI * 2); ctx.fill();
        // Hidung mungil & mulut 'w' ceria khas Pikachu!
        ctx.fillStyle = '#09090b'; ctx.beginPath(); ctx.arc(cx, 138, 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#7c2d12'; ctx.lineWidth = 3.6; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx - 18, 152); ctx.quadraticCurveTo(cx - 9, 162, cx, 152);
        ctx.quadraticCurveTo(cx + 9, 162, cx + 18, 152); ctx.stroke();
      } else if (sp === 'charmander') {
        drawHQEye(ctx, cx - sep, eyeY - 4, '#0f766e', '#14b8a6', { isRight: false, w: 36, h: 28, tilt: isEvo ? 0.16 : 0.04, slit: isEvo, lashW: 4.5 });
        drawHQEye(ctx, cx + sep, eyeY - 4, '#0f766e', '#14b8a6', { isRight: true,  w: 36, h: 28, tilt: isEvo ? 0.16 : 0.04, slit: isEvo, lashW: 4.5 });
      } else if (sp === 'squirtle') {
        drawHQEye(ctx, cx - sep, eyeY, '#7f1d1d', '#dc2626', { isRight: false, w: 36, h: 28, tilt: isEvo ? 0.14 : -0.02, lashW: 4.2 });
        drawHQEye(ctx, cx + sep, eyeY, '#7f1d1d', '#dc2626', { isRight: true,  w: 36, h: 28, tilt: isEvo ? 0.14 : -0.02, lashW: 4.2 });
        ctx.strokeStyle = '#1e3a8a'; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.arc(cx, 156, 18, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
      } else if (sp === 'bulbasaur') {
        drawHQEye(ctx, cx - sep, eyeY, '#991b1b', '#ef4444', { isRight: false, w: 38, h: 28, tilt: 0.10, lashW: 4.5 });
        drawHQEye(ctx, cx + sep, eyeY, '#991b1b', '#ef4444', { isRight: true,  w: 38, h: 28, tilt: 0.10, lashW: 4.5 });
        ctx.strokeStyle = '#0f766e'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(cx - 26, 158); ctx.quadraticCurveTo(cx, 168, cx + 26, 158); ctx.stroke();
      } else {
        const irisA = isEvo ? '#0284c7' : '#78350f';
        const irisB = isEvo ? '#38bdf8' : '#d97706';
        drawHQEye(ctx, cx - sep, eyeY, irisA, irisB, { isRight: false, w: 36, h: 30, lashW: 4.5 });
        drawHQEye(ctx, cx + sep, eyeY, irisA, irisB, { isRight: true,  w: 36, h: 30, lashW: 4.5 });
        ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(cx, 144, 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#78350f'; ctx.lineWidth = 3.2;
        ctx.beginPath(); ctx.arc(cx, 156, 12, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
      }
    });
  }

  function buildPokemonHQ(char, isEvolved, envMap) {
    const sp = char.id;
    const g = new THREE.Group();
    const bodyPivot = new THREE.Group();
    g.add(bodyPivot);

    const blackMat = makeMat(0x0f172a, envMap, 0.45, 0.15, 0.02);
    const whiteMat = makeMat(0xffffff, envMap, 0.25, 0.10, 0.06);
    const creamMat = makeMat(0xfef3c7, envMap, 0.42, 0.05, 0.06);
    const tailSegs = [];
    let earL = null, earR = null, wingL = null, wingR = null, flame = null, ribbons = [];
    let rig = { bodyPivot };
    let heroKind = 'biped_poke';

    if (sp === 'pikachu') {
      const furHex = isEvolved ? 0xf59e0b : 0xfacc15;
      const furMat = makeMat(furHex, envMap, 0.34, 0.08, 0.10);
      const brownMat = makeMat(0x78350f, envMap, 0.48, 0.08, 0.04);

      const legL = createArticulatedLeg({ x: -0.12, y: 0.26, thighR: 0.068, shinR: 0.056, thighLen: 0.11, shinLen: 0.10, thighMat: furMat, shinMat: isEvolved ? brownMat : furMat, bootMat: isEvolved ? brownMat : furMat, footScale: [0.95, 0.55, 1.8], tagSkin: !isEvolved });
      const legR = createArticulatedLeg({ x:  0.12, y: 0.26, thighR: 0.068, shinR: 0.056, thighLen: 0.11, shinLen: 0.10, thighMat: furMat, shinMat: isEvolved ? brownMat : furMat, bootMat: isEvolved ? brownMat : furMat, footScale: [0.95, 0.55, 1.8], tagSkin: !isEvolved });
      bodyPivot.add(legL.hip, legR.hip);

      const torsoPivot = new THREE.Group(); torsoPivot.position.y = 0.28; bodyPivot.add(torsoPivot);
      const torso = new THREE.Mesh(new THREE.SphereGeometry(0.27, 20, 18), furMat);
      torso.scale.set(1.0, 1.22, 0.96); torso.position.y = 0.22; torso.userData.skinPart = true;
      torsoPivot.add(torso);
      if (isEvolved) {
        const belly = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 12), creamMat);
        belly.scale.set(0.95, 1.12, 0.62); belly.position.set(0, 0.20, 0.16); torsoPivot.add(belly);
      }
      [0.26, 0.12].forEach(sy => {
        const st = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.052, 0.06), brownMat);
        st.position.set(0, sy, -0.22); torsoPivot.add(st);
      });

      const armL = createArticulatedArm({ x: -0.23, y: 0.34, z: 0.08, upperR: 0.048, lowerR: 0.042, upperLen: 0.12, lowerLen: 0.11, upperMat: furMat, lowerMat: isEvolved ? brownMat : furMat, handR: 0.048, tagSkin: !isEvolved });
      const armR = createArticulatedArm({ x:  0.23, y: 0.34, z: 0.08, upperR: 0.048, lowerR: 0.042, upperLen: 0.12, lowerLen: 0.11, upperMat: furMat, lowerMat: isEvolved ? brownMat : furMat, handR: 0.048, tagSkin: !isEvolved });
      torsoPivot.add(armL.shoulder, armR.shoulder);

      const headPivot = new THREE.Group(); headPivot.position.set(0, 0.60, 0.04); torsoPivot.add(headPivot);
      const faceMat = makeTexMat(getPokemonFaceHQ('pikachu', isEvolved), envMap, 0.32, 0.06, 0.15);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.245, 26, 20), faceMat);
      head.scale.set(1.06, 0.96, 1.00); head.rotation.y = -Math.PI / 2; head.userData.skinPart = true;
      headPivot.add(head);

      earL = new THREE.Group(); earL.position.set(-0.15, 0.19, 0);
      earR = new THREE.Group(); earR.position.set( 0.15, 0.19, 0);
      [earL, earR].forEach((er, idx) => {
        const b = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.058, 0.28, 12), isEvolved ? brownMat : furMat); b.position.y = 0.13;
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.16, 12), isEvolved ? furMat : blackMat); tip.position.y = 0.34;
        er.add(b, tip); er.rotation.z = idx === 0 ? 0.38 : -0.52; headPivot.add(er);
      });

      // Ekor petir 2-segmen yang mengibas luwes!
      const tSeg1 = new THREE.Group(); tSeg1.position.set(0, 0.08, -0.23);
      const t1 = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.20, 0.09), brownMat); t1.position.set(0, 0.08, -0.06); t1.rotation.x = -0.55;
      const tSeg2 = new THREE.Group(); tSeg2.position.set(0, 0.18, -0.14);
      const t2 = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.22, 0.13), furMat); t2.position.set(0, 0.06, -0.04); t2.rotation.x = 0.45;
      const t3 = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.36, 0.22), isEvolved ? makeGlow(0xfacc15, 0.75) : furMat);
      t3.position.set(0, 0.26, -0.14); t3.rotation.x = -0.55;
      tSeg2.add(t2, t3); tSeg1.add(t1, tSeg2); torsoPivot.add(tSeg1);
      tailSegs.push(tSeg1, tSeg2);

      if (typeof addPedestal === 'function') addPedestal(g, furHex, 0.41);
      rig = { bodyPivot, torsoPivot, headPivot, armL, armR, legL, legR, earL, earR, tailSegs };
    } else if (sp === 'charmander') {
      const sc = isEvolved ? 1.14 : 1.0;
      const orangeMat = makeMat(isEvolved ? 0xea580c : 0xf97316, envMap, 0.30, 0.12, 0.10);
      const tealWing = makeMat(0x0d9488, envMap, 0.34, 0.15, 0.08); tealWing.side = THREE.DoubleSide;

      const legL = createArticulatedLeg({ x: -0.15 * sc, y: 0.34 * sc, thighR: 0.085 * sc, shinR: 0.068 * sc, thighLen: 0.15 * sc, shinLen: 0.14 * sc, thighMat: orangeMat, shinMat: orangeMat, bootMat: orangeMat, footScale: [1.05, 0.62, 1.55], tagSkin: true });
      const legR = createArticulatedLeg({ x:  0.15 * sc, y: 0.34 * sc, thighR: 0.085 * sc, shinR: 0.068 * sc, thighLen: 0.15 * sc, shinLen: 0.14 * sc, thighMat: orangeMat, shinMat: orangeMat, bootMat: orangeMat, footScale: [1.05, 0.62, 1.55], tagSkin: true });
      bodyPivot.add(legL.hip, legR.hip);

      const torsoPivot = new THREE.Group(); torsoPivot.position.y = 0.34 * sc; bodyPivot.add(torsoPivot);
      const torso = new THREE.Mesh(new THREE.SphereGeometry(0.27 * sc, 18, 16), orangeMat);
      torso.scale.set(1.0, 1.24, 1.04); torso.position.y = 0.22 * sc; torso.userData.skinPart = true;
      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.22 * sc, 14, 12), creamMat);
      belly.scale.set(0.96, 1.15, 0.62); belly.position.set(0, 0.20 * sc, 0.15 * sc);
      torsoPivot.add(torso, belly);

      const armL = createArticulatedArm({ x: -0.25 * sc, y: 0.35 * sc, z: 0.08, upperR: 0.052 * sc, lowerR: 0.044 * sc, upperLen: 0.14 * sc, lowerLen: 0.13 * sc, upperMat: orangeMat, lowerMat: orangeMat, handR: 0.052 * sc, tagSkin: true });
      const armR = createArticulatedArm({ x:  0.25 * sc, y: 0.35 * sc, z: 0.08, upperR: 0.052 * sc, lowerR: 0.044 * sc, upperLen: 0.14 * sc, lowerLen: 0.13 * sc, upperMat: orangeMat, lowerMat: orangeMat, handR: 0.052 * sc, tagSkin: true });
      torsoPivot.add(armL.shoulder, armR.shoulder);

      const headPivot = new THREE.Group(); headPivot.position.set(0, (isEvolved ? 0.72 : 0.58) * sc, 0.08); torsoPivot.add(headPivot);
      if (isEvolved) {
        const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.095 * sc, 0.14 * sc, 0.28 * sc, 12), orangeMat);
        neck.position.set(0, -0.15 * sc, -0.02); neck.userData.skinPart = true; headPivot.add(neck);
      }
      const faceMat = makeTexMat(getPokemonFaceHQ('charmander', isEvolved), envMap, 0.30, 0.08, 0.14);
      const skull = new THREE.Mesh(new THREE.SphereGeometry((isEvolved ? 0.19 : 0.22) * sc, 24, 18), faceMat);
      skull.scale.set(1.0, 0.94, 1.10); skull.rotation.y = -Math.PI / 2; skull.userData.skinPart = true;
      const snout = new THREE.Mesh(new THREE.SphereGeometry((isEvolved ? 0.13 : 0.14) * sc, 14, 12), orangeMat);
      snout.scale.set(1.02, 0.68, 1.38); snout.position.set(0, -0.05 * sc, 0.19 * sc); snout.userData.skinPart = true;
      headPivot.add(skull, snout);

      if (isEvolved) {
        heroKind = 'fly_poke';
        [-0.11 * sc, 0.11 * sc].forEach(hx => {
          const horn = new THREE.Mesh(new THREE.ConeGeometry(0.042 * sc, 0.30 * sc, 8), orangeMat);
          horn.position.set(hx, 0.18 * sc, -0.12 * sc); horn.rotation.set(-1.05, 0, hx < 0 ? 0.22 : -0.22); headPivot.add(horn);
        });
        wingL = makeSculptedBatWing(-1, tealWing, orangeMat, 1.05); wingL.position.set(-0.22 * sc, 0.36 * sc, -0.10);
        wingR = makeSculptedBatWing( 1, tealWing, orangeMat, 1.05); wingR.position.set( 0.22 * sc, 0.36 * sc, -0.10);
        torsoPivot.add(wingL, wingR);
      }

      // Ekor 3-segmen + Api Berkedip Hidup!
      let prevT = torsoPivot;
      for (let i = 0; i < 3; i++) {
        const seg = new THREE.Group();
        seg.position.set(0, i === 0 ? 0.08 * sc : 0.05 * sc, i === 0 ? -0.22 * sc : -0.14 * sc);
        const sM = new THREE.Mesh(new THREE.SphereGeometry((0.095 - i * 0.018) * sc, 10, 8), orangeMat);
        sM.scale.set(0.95, 0.90, 1.45); sM.userData.skinPart = true;
        seg.add(sM); prevT.add(seg); tailSegs.push(seg); prevT = seg;
      }
      flame = new THREE.Group(); flame.position.set(0, 0.08 * sc, -0.12 * sc);
      const fOut = new THREE.Mesh(new THREE.ConeGeometry((isEvolved ? 0.13 : 0.09) * sc, (isEvolved ? 0.36 : 0.25) * sc, 8), makeGlow(0xf97316, 0.95)); fOut.position.y = 0.12;
      const fIn = new THREE.Mesh(new THREE.ConeGeometry((isEvolved ? 0.07 : 0.05) * sc, (isEvolved ? 0.24 : 0.16) * sc, 8), makeGlow(0xfef08a, 1.0)); fIn.position.y = 0.09;
      flame.add(fOut, fIn); prevT.add(flame);

      if (typeof addPedestal === 'function') addPedestal(g, 0xf97316, 0.44);
      rig = { bodyPivot, torsoPivot, headPivot, armL, armR, legL, legR, wingL, wingR, tailSegs, flame };
    } else if (sp === 'squirtle') {
      const blueHex = isEvolved ? 0x2563eb : 0x38bdf8;
      const sc = isEvolved ? 1.12 : 1.0;
      const blueMat = makeMat(blueHex, envMap, 0.28, 0.12, 0.10);
      const shellMat = makeTexMat(getSquirtleShellTex(), envMap, 0.38, 0.14, 0.10);
      const steelMat = makeMat(0xcbd5e1, envMap, 0.18, 0.85, 0.08);

      const legL = createArticulatedLeg({ x: -0.15 * sc, y: 0.30 * sc, thighR: 0.08 * sc, shinR: 0.068 * sc, thighLen: 0.13 * sc, shinLen: 0.12 * sc, thighMat: blueMat, shinMat: blueMat, bootMat: blueMat, footScale: [1.05, 0.62, 1.48], tagSkin: true });
      const legR = createArticulatedLeg({ x:  0.15 * sc, y: 0.30 * sc, thighR: 0.08 * sc, shinR: 0.068 * sc, thighLen: 0.13 * sc, shinLen: 0.12 * sc, thighMat: blueMat, shinMat: blueMat, bootMat: blueMat, footScale: [1.05, 0.62, 1.48], tagSkin: true });
      bodyPivot.add(legL.hip, legR.hip);

      const torsoPivot = new THREE.Group(); torsoPivot.position.y = 0.30 * sc; bodyPivot.add(torsoPivot);
      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.27 * sc, 16, 14), creamMat); belly.scale.set(1.0, 1.15, 0.90); belly.position.set(0, 0.22 * sc, 0.05);
      const shell = new THREE.Mesh(new THREE.SphereGeometry(0.30 * sc, 20, 16), shellMat); shell.scale.set(1.04, 1.22, 0.78); shell.position.set(0, 0.24 * sc, -0.10 * sc);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.28 * sc, 0.038 * sc, 10, 24), whiteMat); rim.position.set(0, 0.24 * sc, 0.02);
      torsoPivot.add(belly, shell, rim);

      if (isEvolved) {
        [-0.22 * sc, 0.22 * sc].forEach(cx => {
          const can = new THREE.Mesh(new THREE.CylinderGeometry(0.068 * sc, 0.088 * sc, 0.44 * sc, 12), steelMat);
          can.rotation.x = Math.PI / 3.1; can.position.set(cx, 0.56 * sc, -0.05);
          const noz = new THREE.Mesh(new THREE.CylinderGeometry(0.052 * sc, 0.052 * sc, 0.07, 10), makeGlow(0x38bdf8, 0.95));
          noz.rotation.x = Math.PI / 3.1; noz.position.set(cx, 0.66 * sc, 0.14);
          torsoPivot.add(can, noz);
        });
      }

      const armL = createArticulatedArm({ x: -0.26 * sc, y: 0.34 * sc, z: 0.08, upperR: 0.056 * sc, lowerR: 0.048 * sc, upperLen: 0.14 * sc, lowerLen: 0.13 * sc, upperMat: blueMat, lowerMat: blueMat, handR: 0.055 * sc, tagSkin: true });
      const armR = createArticulatedArm({ x:  0.26 * sc, y: 0.34 * sc, z: 0.08, upperR: 0.056 * sc, lowerR: 0.048 * sc, upperLen: 0.14 * sc, lowerLen: 0.13 * sc, upperMat: blueMat, lowerMat: blueMat, handR: 0.055 * sc, tagSkin: true });
      torsoPivot.add(armL.shoulder, armR.shoulder);

      const headPivot = new THREE.Group(); headPivot.position.set(0, 0.60 * sc, 0.08); torsoPivot.add(headPivot);
      const faceMat = makeTexMat(getPokemonFaceHQ('squirtle', isEvolved), envMap, 0.28, 0.08, 0.14);
      const skull = new THREE.Mesh(new THREE.SphereGeometry(0.22 * sc, 24, 18), faceMat);
      skull.rotation.y = -Math.PI / 2; skull.userData.skinPart = true;
      headPivot.add(skull);

      const tSeg = new THREE.Group(); tSeg.position.set(0, 0.06, -0.28 * sc);
      const curl = new THREE.Mesh(new THREE.TorusGeometry(0.12 * sc, 0.058 * sc, 10, 18, Math.PI * 1.68), blueMat);
      curl.rotation.y = Math.PI / 2; curl.position.set(0, 0.08, -0.10);
      tSeg.add(curl); torsoPivot.add(tSeg); tailSegs.push(tSeg);

      if (typeof addPedestal === 'function') addPedestal(g, blueHex, 0.44);
      rig = { bodyPivot, torsoPivot, headPivot, armL, armR, legL, legR, tailSegs };
    } else if (sp === 'bulbasaur') {
      heroKind = 'quadruped_poke';
      const tealMat = makeMat(0x2dd4bf, envMap, 0.34, 0.08, 0.09);
      const spotMat = makeMat(0x0f766e, envMap, 0.42, 0.08, 0.06);
      const bulbMat = makeMat(0x16a34a, envMap, 0.32, 0.10, 0.09);
      const petalMat = makeMat(0xf43f5e, envMap, 0.30, 0.10, 0.10);

      const torsoPivot = new THREE.Group(); torsoPivot.position.y = 0.28; bodyPivot.add(torsoPivot);
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.33, 20, 16), tealMat);
      body.scale.set(1.12, 0.76, 1.32); body.position.set(0, 0.12, -0.02); body.userData.skinPart = true;
      torsoPivot.add(body);
      [[-0.25, 0.14, 0.12], [0.25, 0.16, -0.08], [-0.18, 0.22, -0.22]].forEach(([sx, sy, sz]) => {
        const spM = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), spotMat); spM.position.set(sx, sy, sz); torsoPivot.add(spM);
      });

      const legFL = createArticulatedLeg({ x: -0.22, y: 0.02, z:  0.22, thighR: 0.082, shinR: 0.074, thighLen: 0.12, shinLen: 0.12, thighMat: tealMat, shinMat: tealMat, bootMat: tealMat, footScale: [1.0, 0.55, 1.25], tagSkin: true });
      const legFR = createArticulatedLeg({ x:  0.22, y: 0.02, z:  0.22, thighR: 0.082, shinR: 0.074, thighLen: 0.12, shinLen: 0.12, thighMat: tealMat, shinMat: tealMat, bootMat: tealMat, footScale: [1.0, 0.55, 1.25], tagSkin: true });
      const legBL = createArticulatedLeg({ x: -0.22, y: 0.02, z: -0.22, thighR: 0.082, shinR: 0.074, thighLen: 0.12, shinLen: 0.12, thighMat: tealMat, shinMat: tealMat, bootMat: tealMat, footScale: [1.0, 0.55, 1.25], tagSkin: true });
      const legBR = createArticulatedLeg({ x:  0.22, y: 0.02, z: -0.22, thighR: 0.082, shinR: 0.074, thighLen: 0.12, shinLen: 0.12, thighMat: tealMat, shinMat: tealMat, bootMat: tealMat, footScale: [1.0, 0.55, 1.25], tagSkin: true });
      torsoPivot.add(legFL.hip, legFR.hip, legBL.hip, legBR.hip);

      const headPivot = new THREE.Group(); headPivot.position.set(0, 0.24, 0.34); torsoPivot.add(headPivot);
      const faceMat = makeTexMat(getPokemonFaceHQ('bulbasaur', isEvolved), envMap, 0.34, 0.06, 0.14);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 24, 18), faceMat);
      head.scale.set(1.20, 0.84, 1.04); head.rotation.y = -Math.PI / 2; head.userData.skinPart = true;
      headPivot.add(head);
      [-0.18, 0.18].forEach(ex => {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.16, 6), tealMat);
        ear.position.set(ex, 0.18, -0.06); ear.rotation.z = ex < 0 ? 0.32 : -0.32; headPivot.add(ear);
      });

      if (!isEvolved) {
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 14), bulbMat); bulb.scale.set(1.05, 0.92, 1.15); bulb.position.set(0, 0.40, -0.10);
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.28, 10), bulbMat); tip.position.set(0, 0.66, -0.14); tip.rotation.x = -0.24;
        torsoPivot.add(bulb, tip);
      } else {
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.14, 0.36, 10), makeMat(0x78350f, envMap, 0.65, 0.05)); trunk.position.set(0, 0.44, -0.10); torsoPivot.add(trunk);
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          const lf = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.035, 0.44), bulbMat);
          lf.position.set(Math.sin(a) * 0.30, 0.38, -0.10 + Math.cos(a) * 0.30); lf.rotation.y = a; lf.rotation.x = 0.26; torsoPivot.add(lf);
        }
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2;
          const pet = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), petalMat);
          pet.scale.set(1.12, 0.24, 1.48); pet.position.set(Math.sin(a) * 0.23, 0.64, -0.10 + Math.cos(a) * 0.23); pet.rotation.y = a;
          const dot = new THREE.Mesh(new THREE.SphereGeometry(0.036, 6, 6), whiteMat); dot.position.set(Math.sin(a) * 0.26, 0.675, -0.10 + Math.cos(a) * 0.26);
          torsoPivot.add(pet, dot);
        }
        const st = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), makeMat(0xfacc15, envMap, 0.3)); st.position.set(0, 0.66, -0.10); torsoPivot.add(st);
      }

      if (typeof addPedestal === 'function') addPedestal(g, 0x16a34a, 0.45);
      rig = { bodyPivot, torsoPivot, headPivot, legFL, legFR, legBL, legBR };
    } else {
      // Eevee / Sylveon (Quadruped + Fluffy Tail / 4 Flowing Fairy Ribbons!)
      heroKind = 'quadruped_poke';
      const mainHex = isEvolved ? 0xfce7f3 : 0xb45309;
      const accentHex = isEvolved ? 0xf472b6 : 0xfef3c7;
      const mainMat = makeMat(mainHex, envMap, 0.34, 0.08, 0.09);
      const accMat = makeMat(accentHex, envMap, 0.34, 0.10, 0.10);
      const ribBlue = makeMat(0x38bdf8, envMap, 0.26, 0.15, 0.14);

      const torsoPivot = new THREE.Group(); torsoPivot.position.y = 0.28; bodyPivot.add(torsoPivot);
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 14), mainMat);
      body.scale.set(0.95, 0.92, 1.38); body.position.y = 0.14; body.userData.skinPart = true;
      const ruff = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.085, 10, 18), accMat);
      ruff.rotation.x = Math.PI / 2; ruff.position.set(0, 0.26, 0.16);
      torsoPivot.add(body, ruff);

      const legFL = createArticulatedLeg({ x: -0.13, y: 0.04, z:  0.16, thighR: 0.056, shinR: 0.048, thighLen: 0.13, shinLen: 0.13, thighMat: mainMat, shinMat: isEvolved ? accMat : mainMat, bootMat: isEvolved ? accMat : mainMat, footScale: [0.95, 0.55, 1.35], tagSkin: !isEvolved });
      const legFR = createArticulatedLeg({ x:  0.13, y: 0.04, z:  0.16, thighR: 0.056, shinR: 0.048, thighLen: 0.13, shinLen: 0.13, thighMat: mainMat, shinMat: isEvolved ? accMat : mainMat, bootMat: isEvolved ? accMat : mainMat, footScale: [0.95, 0.55, 1.35], tagSkin: !isEvolved });
      const legBL = createArticulatedLeg({ x: -0.13, y: 0.04, z: -0.18, thighR: 0.056, shinR: 0.048, thighLen: 0.13, shinLen: 0.13, thighMat: mainMat, shinMat: isEvolved ? accMat : mainMat, bootMat: isEvolved ? accMat : mainMat, footScale: [0.95, 0.55, 1.35], tagSkin: !isEvolved });
      const legBR = createArticulatedLeg({ x:  0.13, y: 0.04, z: -0.18, thighR: 0.056, shinR: 0.048, thighLen: 0.13, shinLen: 0.13, thighMat: mainMat, shinMat: isEvolved ? accMat : mainMat, bootMat: isEvolved ? accMat : mainMat, footScale: [0.95, 0.55, 1.35], tagSkin: !isEvolved });
      torsoPivot.add(legFL.hip, legFR.hip, legBL.hip, legBR.hip);

      const headPivot = new THREE.Group(); headPivot.position.set(0, 0.44, 0.22); torsoPivot.add(headPivot);
      const faceMat = makeTexMat(getPokemonFaceHQ('eevee', isEvolved), envMap, 0.32, 0.06, 0.14);
      const skull = new THREE.Mesh(new THREE.SphereGeometry(0.21, 24, 18), faceMat);
      skull.rotation.y = -Math.PI / 2; skull.userData.skinPart = true;
      headPivot.add(skull);

      earL = new THREE.Group(); earL.position.set(-0.14, 0.16, -0.02);
      earR = new THREE.Group(); earR.position.set( 0.14, 0.16, -0.02);
      [earL, earR].forEach((er, idx) => {
        const e = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.36, 8), isEvolved ? accMat : mainMat); e.position.y = 0.16;
        er.add(e); er.rotation.z = idx === 0 ? 0.40 : -0.40; headPivot.add(er);
      });

      const tSeg = new THREE.Group(); tSeg.position.set(0, 0.16, -0.28);
      const tBody = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), isEvolved ? accMat : mainMat);
      tBody.scale.set(0.82, 1.45, 0.92); tBody.position.set(0, 0.14, -0.10); tBody.rotation.x = -0.45;
      const tTip = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.22, 8), creamMat); tTip.position.set(0, 0.30, -0.18); tTip.rotation.x = -0.35;
      tSeg.add(tBody, tTip); torsoPivot.add(tSeg); tailSegs.push(tSeg);

      if (isEvolved) {
        // 4 Pita Peri Sylveon yang melambai halus!
        [[-0.22, 0.28, 0.18], [0.22, 0.28, 0.18], [-0.18, 0.60, 0.18], [0.18, 0.60, 0.18]].forEach(([rx, ry, rz], ri) => {
          const rPivot = new THREE.Group(); rPivot.position.set(rx, ry, rz);
          const s1 = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.02, 0.42), accMat); s1.position.z = 0.20;
          const s2 = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.02, 0.16), ribBlue); s2.position.z = 0.46;
          rPivot.add(s1, s2); rPivot.rotation.y = (ri % 2 === 0 ? -0.45 : 0.45);
          torsoPivot.add(rPivot); ribbons.push(rPivot);
        });
      }

      if (typeof addPedestal === 'function') addPedestal(g, isEvolved ? 0xf472b6 : 0xb45309, 0.43);
      rig = { bodyPivot, torsoPivot, headPivot, legFL, legFR, legBL, legBR, earL, earR, tailSegs, ribbons };
    }

    const dz = makeDizzyRing(1.42); g.add(dz); g.userData.dizzyRing = dz;
    attachCompatibleDummyFlags(g, { isFlyerWing: !!(wingL && wingR) });
    g.userData._isHeroUpgrade = true;
    g.userData._heroKind = heroKind;
    g.userData._rig = rig;
    return g;
  }

  // =======================================================================
  // 5. BUILDER BOBOIBOY 3D REALISTIS (MONSTA MOVIE STYLE + ARTIKULASI PENUH)
  // =======================================================================
  function getBoboiboyFaceHQ(el, isEvo) {
    return makeTex(`bbb_hq_face_${el}_${isEvo ? 1 : 0}`, 512, 256, (ctx, W, H) => {
      const bg = ctx.createLinearGradient(0, 50, 0, 235);
      bg.addColorStop(0, '#ffe4c8'); bg.addColorStop(0.75, '#fddcbe'); bg.addColorStop(1, '#efb88e');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

      const map = {
        lightning: { top: '#991b1b', bot: '#ef4444', tilt: 0.14, smile: 'smirk' },
        earth:     { top: '#92400e', bot: '#f59e0b', tilt: 0.08, smile: 'grin' },
        wind:      { top: '#0284c7', bot: '#38bdf8', tilt: -0.04, smile: 'happy' },
        fire:      { top: '#c2410c', bot: '#fb923c', tilt: 0.12, smile: 'grin' },
        ice:       { top: '#0e7490', bot: '#67e8f9', tilt: 0.02, smile: 'calm' }
      };
      const st = map[el] || map.lightning;
      const cx = 256, eyeY = 128, sep = 36;

      [-54, 54].forEach(dx => {
        const bl = ctx.createRadialGradient(cx + dx, eyeY + 20, 2, cx + dx, eyeY + 20, 18);
        bl.addColorStop(0, 'rgba(251,113,133,0.28)'); bl.addColorStop(1, 'rgba(251,113,133,0)');
        ctx.fillStyle = bl; ctx.beginPath(); ctx.arc(cx + dx, eyeY + 20, 18, 0, Math.PI * 2); ctx.fill();
      });

      drawHQEye(ctx, cx - sep, eyeY, st.top, st.bot, { isRight: false, tilt: st.tilt, w: 42, h: 32, irisR: 15, lashW: 5.4 });
      drawHQEye(ctx, cx + sep, eyeY, st.top, st.bot, { isRight: true,  tilt: st.tilt, w: 42, h: 32, irisR: 15, lashW: 5.4 });

      ctx.strokeStyle = '#3b2314'; ctx.lineWidth = 4.6; ctx.lineCap = 'round';
      if (st.tilt >= 0.08) {
        ctx.beginPath(); ctx.moveTo(cx - 56, eyeY - 24); ctx.lineTo(cx - 18, eyeY - 17); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx + 56, eyeY - 24); ctx.lineTo(cx + 18, eyeY - 17); ctx.stroke();
      } else {
        ctx.beginPath(); ctx.moveTo(cx - 55, eyeY - 21); ctx.quadraticCurveTo(cx - 36, eyeY - 27, cx - 18, eyeY - 21); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx + 55, eyeY - 21); ctx.quadraticCurveTo(cx + 36, eyeY - 27, cx + 18, eyeY - 21); ctx.stroke();
      }

      ctx.strokeStyle = '#7c2d12'; ctx.lineWidth = 3.0; ctx.lineCap = 'round';
      if (st.smile === 'happy' || st.smile === 'grin') {
        ctx.fillStyle = st.smile === 'happy' ? '#e11d48' : '#ffffff';
        ctx.beginPath();
        ctx.moveTo(cx - 18, 166); ctx.quadraticCurveTo(cx, 163, cx + 18, 166); ctx.quadraticCurveTo(cx, 184, cx - 18, 166);
        ctx.fill(); ctx.stroke();
      } else if (st.smile === 'smirk') {
        ctx.beginPath(); ctx.moveTo(cx - 12, 169); ctx.quadraticCurveTo(cx + 4, 169, cx + 16, 162); ctx.stroke();
      } else {
        ctx.beginPath(); ctx.arc(cx, 164, 11, 0.18 * Math.PI, 0.82 * Math.PI); ctx.stroke();
      }
    });
  }

  function buildBoboiboyHQ(char, isEvolved, envMap) {
    const el = char.elemType || 'lightning';
    const styles = {
      lightning: { jacket: isEvolved ? 0x111827 : 0xfacc15, trim: 0xdc2626, cap: isEvolved ? 0x111827 : 0xfacc15, visor: 0xdc2626, glow: 0xef4444, backCap: isEvolved },
      earth:     { jacket: isEvolved ? 0x78350f : 0xb45309, trim: 0xf59e0b, cap: 0x78350f, visor: 0xf59e0b, glow: 0xf59e0b, backCap: false },
      wind:      { jacket: isEvolved ? 0x0284c7 : 0x38bdf8, trim: 0xe0f2fe, cap: 0x0284c7, visor: 0x38bdf8, glow: 0x38bdf8, backCap: false },
      fire:      { jacket: isEvolved ? 0xea580c : 0xf97316, trim: 0xfacc15, cap: 0xea580c, visor: 0x1e293b, glow: 0xf97316, backCap: true },
      ice:       { jacket: isEvolved ? 0x0891b2 : 0x22d3ee, trim: 0xf8fafc, cap: 0x06b6d4, visor: 0x1e3a8a, glow: 0x67e8f9, backCap: false }
    };
    const st = styles[el] || styles.lightning;

    const g = new THREE.Group();
    const bodyPivot = new THREE.Group();
    g.add(bodyPivot);

    const jacketMat = makeMat(st.jacket, envMap, 0.30, 0.16, 0.10);
    const trimMat = makeMat(st.trim, envMap, 0.30, 0.22, 0.10);
    const capMat = makeMat(st.cap, envMap, 0.28, 0.16, 0.10);
    const darkMat = makeMat(0x1e293b, envMap, 0.52, 0.15, 0.03);
    const hairMat = makeMat(0x3b2314, envMap, 0.50, 0.06, 0.04); hairMat.side = THREE.DoubleSide;
    const whiteMat = makeMat(0xf8fafc, envMap, 0.26, 0.10, 0.06);
    const skinMat = makeMat(0xfddcbe, envMap, 0.40, 0.05, 0.06);
    const glowMat = makeGlow(st.glow, 0.92);

    // 1. Kaki 2-Sendi + Sepatu Kets Sporty
    const legL = createArticulatedLeg({ x: -0.115, y: 0.44, thighR: 0.072, shinR: 0.062, thighLen: 0.19, shinLen: 0.18, thighMat: darkMat, shinMat: darkMat, bootMat: jacketMat, footScale: [1.05, 0.65, 1.65] });
    const legR = createArticulatedLeg({ x:  0.115, y: 0.44, thighR: 0.072, shinR: 0.062, thighLen: 0.19, shinLen: 0.18, thighMat: darkMat, shinMat: darkMat, bootMat: jacketMat, footScale: [1.05, 0.65, 1.65] });
    [legL, legR].forEach(l => {
      const sole = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.032, 0.24), whiteMat);
      sole.position.set(0, -0.22, 0.04); l.knee.add(sole);
    });
    bodyPivot.add(legL.hip, legR.hip);

    // 2. Torso Hoodie Berkerah & Resleting
    const torsoPivot = new THREE.Group(); torsoPivot.position.y = 0.44; bodyPivot.add(torsoPivot);
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.205, 0.40, 18), jacketMat);
    torso.position.y = 0.20; torso.userData.skinPart = true;
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.048, 10, 18), trimMat);
    collar.rotation.x = Math.PI / 2; collar.position.y = 0.40;
    const zipLine = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.39, 0.40), trimMat); zipLine.position.y = 0.20;
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.055, 16), darkMat); belt.position.y = 0.02;
    const chestLogo = new THREE.Mesh(new THREE.OctahedronGeometry(0.058, 0), glowMat); chestLogo.position.set(0, 0.25, 0.20);
    torsoPivot.add(torso, collar, zipLine, belt, chestLogo);

    // 3. Lengan 2-Sendi + Jam Kuasa + Senjata Kuasa Tahap 2!
    const armL = createArticulatedArm({ x: -0.25, y: 0.34, upperR: 0.058, lowerR: 0.052, upperLen: 0.17, lowerLen: 0.16, shoulderMat: jacketMat, upperMat: el === 'fire' ? darkMat : jacketMat, lowerMat: el === 'fire' ? skinMat : jacketMat, handMat: isEvolved ? darkMat : skinMat, handR: 0.058, tagSkin: el !== 'fire' });
    const armR = createArticulatedArm({ x:  0.25, y: 0.34, upperR: 0.058, lowerR: 0.052, upperLen: 0.17, lowerLen: 0.16, shoulderMat: jacketMat, upperMat: el === 'fire' ? darkMat : jacketMat, lowerMat: el === 'fire' ? skinMat : jacketMat, handMat: isEvolved ? darkMat : skinMat, handR: 0.058, tagSkin: el !== 'fire' });
    torsoPivot.add(armL.shoulder, armR.shoulder);

    // JAM KUASA Ikonik di Pergelangan Kiri!
    const watchBand = new THREE.Mesh(new THREE.CylinderGeometry(0.060, 0.060, 0.055, 12), darkMat); watchBand.position.y = -0.12;
    const watchDial = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), glowMat); watchDial.position.set(-0.045, -0.12, 0.03);
    armL.elbow.add(watchBand, watchDial);

    let spinWeapons = [], hoverboard = null;
    if (isEvolved) {
      if (el === 'lightning') {
        [armL, armR].forEach(ar => {
          const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.16, 8), darkMat);
          hilt.rotation.x = Math.PI / 2; hilt.position.set(0, -0.19, 0.08);
          const blade = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.065, 0.60), glowMat);
          blade.position.set(0, -0.19, 0.40);
          ar.elbow.add(hilt, blade);
        });
      } else if (el === 'earth') {
        [armL, armR].forEach(ar => {
          const fist = new THREE.Mesh(new THREE.DodecahedronGeometry(0.145, 0), trimMat); fist.position.set(0, -0.19, 0.04);
          const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.072, 0), glowMat); core.position.set(0, -0.19, 0.15);
          ar.elbow.add(fist, core);
        });
      } else if (el === 'fire') {
        [armL, armR].forEach((ar, idx) => {
          const chak = new THREE.Group(); chak.position.set(idx === 0 ? -0.05 : 0.05, -0.18, 0.16);
          chak.add(new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.032, 8, 18), glowMat));
          for (let k = 0; k < 4; k++) {
            const a = (k / 4) * Math.PI * 2;
            const sp = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.12, 5), trimMat);
            sp.position.set(Math.cos(a) * 0.19, Math.sin(a) * 0.19, 0); sp.rotation.z = a - Math.PI / 2; chak.add(sp);
          }
          ar.elbow.add(chak); spinWeapons.push(chak);
        });
      } else if (el === 'ice') {
        const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.076, 0.098, 0.40, 12), glowMat);
        barrel.rotation.x = Math.PI / 2; barrel.position.set(0.02, -0.18, 0.22);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.022, 6, 14), whiteMat);
        ring.position.set(0.02, -0.18, 0.36);
        armR.elbow.add(barrel, ring);
      } else if (el === 'wind') {
        hoverboard = new THREE.Group();
        const deck = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.055, 0.92), capMat);
        const glowRing = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.028, 8, 22), glowMat);
        glowRing.rotation.x = Math.PI / 2; glowRing.position.y = -0.04;
        hoverboard.add(deck, glowRing);
        hoverboard.position.set(0, 0.06, 0.02);
        bodyPivot.add(hoverboard);
      }
    }

    // 4. Kepala 512px Terbuka Jelas + Rambut Belakang + Helai Putih + Topi Melengkung
    const headPivot = new THREE.Group(); headPivot.position.y = 0.62; torsoPivot.add(headPivot);
    const faceMat = makeTexMat(getBoboiboyFaceHQ(el, isEvolved), envMap, 0.32, 0.06, 0.18);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.242, 30, 22), faceMat);
    skull.scale.set(0.97, 1.02, 0.96); skull.rotation.y = -Math.PI / 2;
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.015, 0.032, 8), skinMat);
    nose.rotation.x = Math.PI / 2 - 0.15; nose.position.set(0, -0.044, 0.232);
    headPivot.add(skull, nose);
    [-0.23, 0.23].forEach(ex => {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 8), skinMat);
      ear.scale.set(0.55, 1.08, 0.78); ear.position.set(ex, -0.02, -0.01); headPivot.add(ear);
    });

    // Rambut hanya di belakang & samping (DEPAN WAJAH 100% TERBUKA!)
    const hairBack = new THREE.Mesh(new THREE.SphereGeometry(0.252, 20, 14, Math.PI * 0.88, Math.PI * 1.24, Math.PI * 0.24, Math.PI * 0.58), hairMat);
    headPivot.add(hairBack);
    const whiteLock = new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.13, 6), whiteMat);
    whiteLock.position.set(-0.095, 0.145, 0.195); whiteLock.rotation.set(Math.PI - 0.52, 0, 0.45);
    const brownLock = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.12, 6), hairMat);
    brownLock.position.set(0.055, 0.148, 0.195); brownLock.rotation.set(Math.PI - 0.50, 0, -0.32);
    headPivot.add(whiteLock, brownLock);

    const capG = new THREE.Group(); capG.position.set(0, 0.105, 0); capG.rotation.z = -0.10;
    if (st.backCap) capG.rotation.y = Math.PI;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.262, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.52), capMat); dome.userData.skinPart = true;
    const capBand = new THREE.Mesh(new THREE.TorusGeometry(0.256, 0.022, 8, 26), trimMat); capBand.rotation.x = Math.PI / 2; capBand.position.y = 0.014;
    const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.030, 18, 1, false, -Math.PI * 0.38, Math.PI * 0.76), makeMat(st.visor, envMap, 0.30, 0.15));
    visor.position.set(0, 0.004, 0.155); visor.rotation.x = 0.12;
    const logo = new THREE.Mesh(new THREE.OctahedronGeometry(0.060, 0), glowMat);
    logo.scale.set(1.0, 1.2, 0.45); logo.position.set(0, 0.13, st.backCap ? -0.256 : 0.256);
    capG.add(dome, capBand, visor, logo);
    for (let i = 0; i < 3; i++) {
      const cr = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.12, 6), trimMat);
      cr.position.set(0, 0.275 - i * 0.03, 0.06 - i * 0.11); cr.rotation.x = -0.38; capG.add(cr);
    }
    headPivot.add(capG);

    if (typeof addPedestal === 'function') addPedestal(g, st.glow, 0.42);
    const dz = makeDizzyRing(1.56); g.add(dz); g.userData.dizzyRing = dz;

    attachCompatibleDummyFlags(g, { isHover: !!hoverboard });
    g.userData._isHeroUpgrade = true;
    g.userData._heroKind = hoverboard ? 'hover_bbb' : 'agile_bbb';
    g.userData._rig = { bodyPivot, torsoPivot, headPivot, armL, armR, legL, legR, spinWeapons, hoverboard };
    return g;
  }

  // =======================================================================
  // 6. ROUTER KE createCuteCharacterMesh
  // =======================================================================
  if (typeof createCuteCharacterMesh === 'function') {
    const _prevCreateHeroes = createCuteCharacterMesh;
    createCuteCharacterMesh = function (char, isEvolved = false, envMap = null) {
      if (char && (char.isAvenger || char.isPokemon || char.isBoboiboy)) {
        const useEnv = envMap || window.charEnvMap || null;
        let mesh;
        if (char.isAvenger) mesh = buildAvengerHQ(char, isEvolved, useEnv);
        else if (char.isPokemon) mesh = buildPokemonHQ(char, isEvolved, useEnv);
        else mesh = buildBoboiboyHQ(char, isEvolved, useEnv);

        mesh.traverse(o => { if (o.isMesh) o.castShadow = true; });
        if (char._overrideSkinHex !== undefined && char._overrideSkinHex !== null) {
          applyHeroSkin(mesh, char._overrideSkinHex);
        }
        return mesh;
      }
      return _prevCreateHeroes(char, isEvolved, envMap);
    };
  }

  // =======================================================================
  // 7. ANIMATOR 60FPS MULTI-SENDI FLUID (IDLE ALAMI + LARI/TERBANG ANTI-KAKU)
  // =======================================================================
  function animateFluidHero(mesh, t, dt, seed, isPreview = false) {
    if (!mesh || !mesh.userData || !mesh.userData._isHeroUpgrade || !mesh.userData._rig) return;
    const ud = mesh.userData;
    const rig = ud._rig;
    const kind = ud._heroKind || 'biped_hero';

    // Hitung kecepatan gerak aktual agar transisi idle <-> jalan 100% halus tanpa patah!
    if (!ud._animState) {
      ud._animState = {
        prevX: mesh.position.x, prevZ: mesh.position.z,
        moveBlend: 0, stridePhase: seed * 2.0
      };
    }
    const st = ud._animState;
    const dx = mesh.position.x - st.prevX;
    const dz = mesh.position.z - st.prevZ;
    st.prevX = mesh.position.x;
    st.prevZ = mesh.position.z;

    const speed = isPreview ? 0 : (Math.hypot(dx, dz) / Math.max(0.008, dt));
    const targetMove = (!isPreview && speed > 0.35) ? Math.min(1, speed / 3.0) : 0;
    const damp = 1 - Math.exp(-11 * dt);
    st.moveBlend += (targetMove - st.moveBlend) * damp;
    const mv = st.moveBlend;
    const idle = 1 - mv;

    st.stridePhase += dt * (3.2 + mv * 7.8);
    const ph = st.stridePhase;
    const s = Math.sin(ph);
    const c = Math.cos(ph);

    // 1. Animasi sekunder yang selalu hidup (senjata berputar, sayap, api, pita, jubah, telinga, ekor)
    if (rig.spinWeapons) rig.spinWeapons.forEach(w => { w.rotation.z += dt * 10.0; });
    if (rig.flame) {
      const fl = 0.88 + Math.sin(t * 22 + seed) * 0.18;
      rig.flame.scale.set(fl, 0.94 + Math.cos(t * 18 + seed) * 0.22, fl);
    }
    if (rig.wingL && rig.wingR) {
      const wFreq = kind === 'fly_poke' ? (5.5 + mv * 6.5) : 3.2;
      const wAmp = kind === 'fly_poke' ? (0.36 + mv * 0.32) : 0.14;
      const fl = Math.sin(t * wFreq + seed) * wAmp;
      rig.wingL.rotation.z = fl + 0.12;
      rig.wingR.rotation.z = -fl - 0.12;
    }
    if (rig.capeTop) {
      rig.capeTop.rotation.x = 0.14 + mv * 0.38 + Math.sin(t * (3.6 + mv * 6) + seed) * (0.08 + mv * 0.12);
      if (rig.capeBot) rig.capeBot.rotation.x = 0.10 + Math.sin(t * (3.6 + mv * 6) - 1.1 + seed) * (0.12 + mv * 0.18);
    }
    if (rig.waldoes) {
      rig.waldoes.forEach((w, wi) => {
        w.pivot.rotation.z = Math.sin(t * (2.6 + mv * 4) + wi * 1.4) * (0.10 + mv * 0.16);
        w.pivot.rotation.x = Math.cos(t * 2.2 + wi) * 0.08;
      });
    }
    if (rig.earL && rig.earR) {
      const tw = Math.sin(t * 3.0 + seed) * 0.08 + mv * Math.sin(ph) * 0.12;
      rig.earL.rotation.z = 0.38 + tw;
      rig.earR.rotation.z = -0.46 - tw;
    }
    if (rig.tailSegs && rig.tailSegs.length) {
      rig.tailSegs.forEach((ts, ti) => {
        ts.rotation.y = Math.sin(t * (3.8 + mv * 5) - ti * 0.75 + seed) * (0.20 + mv * 0.16);
      });
    }
    if (rig.ribbons && rig.ribbons.length) {
      rig.ribbons.forEach((rb, ri) => {
        rb.rotation.x = Math.sin(t * (3.6 + mv * 4) + ri * 1.3) * 0.22;
        rb.rotation.z = Math.cos(t * 2.8 + ri) * 0.16;
      });
    }

    // 2. Kepala menoleh halus saat diam & fokus ke depan saat bergerak
    if (rig.headPivot) {
      const idleLookY = Math.sin(t * 1.35 + seed) * 0.18 * idle;
      const idleLookX = Math.sin(t * 2.1 + seed) * 0.05 * idle;
      rig.headPivot.rotation.y = idleLookY - s * 0.08 * mv;
      rig.headPivot.rotation.x = idleLookX - mv * 0.10;
    }

    // 3. Gerakan Tubuh & Sendi Utama Berdasarkan Gaya Karakter
    if (kind === 'quadruped_poke') {
      // Jalan 4 kaki diagonal natural (Bulbasaur / Eevee / Sylveon)
      const qSwing = s * 0.65 * mv;
      const qKneeA = Math.max(0, -s) * 0.75 * mv;
      const qKneeB = Math.max(0,  s) * 0.75 * mv;

      rig.legFL.hip.rotation.x =  qSwing; rig.legFL.knee.rotation.x = qKneeA;
      rig.legBR.hip.rotation.x =  qSwing; rig.legBR.knee.rotation.x = qKneeA;
      rig.legFR.hip.rotation.x = -qSwing; rig.legFR.knee.rotation.x = qKneeB;
      rig.legBL.hip.rotation.x = -qSwing; rig.legBL.knee.rotation.x = qKneeB;

      rig.torsoPivot.rotation.x = Math.sin(t * 2.8 + seed) * 0.03 * idle + c * 0.10 * mv;
      rig.bodyPivot.position.y = Math.sin(t * 2.8 + seed) * 0.015 * idle + Math.abs(s) * 0.08 * mv;
      return;
    }

    if (kind === 'hover_bbb') {
      // BoBoiBoy Taufan berselancar di Hoverboard!
      rig.bodyPivot.position.y = 0.06 + Math.sin(t * 4.2 + seed) * 0.045;
      rig.torsoPivot.rotation.y = 0.38 * mv + Math.sin(t * 2.2 + seed) * 0.08 * idle;
      rig.torsoPivot.rotation.x = 0.14 * mv;
      rig.legL.hip.rotation.x = -0.22; rig.legL.knee.rotation.x = 0.42;
      rig.legR.hip.rotation.x =  0.18; rig.legR.knee.rotation.x = 0.32;
      rig.armL.shoulder.rotation.set(0.15, 0, -0.58 * mv - 0.16 * idle); rig.armL.elbow.rotation.x = -0.42;
      rig.armR.shoulder.rotation.set(-0.15, 0,  0.58 * mv + 0.16 * idle); rig.armR.elbow.rotation.x = -0.42;
      return;
    }

    if (kind === 'fly_hero' || kind === 'fly_poke') {
      // Pose Terbang Heroik (Iron Man, Thor, Charizard)
      const hoverBob = Math.sin(t * 3.0 + seed) * 0.045 * idle;
      rig.bodyPivot.position.y = hoverBob;
      rig.torsoPivot.rotation.x = 0.28 * mv + Math.sin(t * 2.5 + seed) * 0.03 * idle;
      rig.torsoPivot.rotation.y = Math.sin(t * 1.8 + seed) * 0.06 * idle;

      // Lutut satu agak ditekuk khas pose terbang superhero!
      rig.legL.hip.rotation.x = 0.18 * mv - 0.14 * idle;
      rig.legL.knee.rotation.x = 0.55 * mv + 0.28 * idle;
      rig.legR.hip.rotation.x = 0.34 * mv + 0.05 * idle;
      rig.legR.knee.rotation.x = 0.18 * mv + 0.12 * idle;

      // Lengan mantap (Iron Man swept-back saat terbang, Thor angkat palu)
      rig.armL.shoulder.rotation.set(0.32 * mv + Math.sin(t * 2.4 + seed) * 0.06 * idle, 0, -0.22 - 0.14 * mv);
      rig.armL.elbow.rotation.x = -0.28 * idle - 0.15 * mv;
      rig.armR.shoulder.rotation.set((kind === 'fly_hero' ? -0.45 : 0.25) * mv - Math.sin(t * 2.4 + seed) * 0.06 * idle, 0, 0.22 + 0.12 * mv);
      rig.armR.elbow.rotation.x = -0.48 * idle - 0.25 * mv;
      return;
    }

    // Biped Standard / Agile / Heavy (Cap, Spidey, Hulk, BoBoiBoy, Pikachu, Charmander, Squirtle)
    const isHeavy = kind === 'heavy_hero';
    const isAgile = kind === 'agile_hero' || kind === 'agile_bbb';
    const legAmp = isHeavy ? 0.62 : (isAgile ? 0.88 : 0.76);
    const armAmp = isHeavy ? 0.54 : (isAgile ? 0.78 : 0.66);

    // Pinggul & Lutut (lutut menekuk ke belakang saat kaki diayun -> tidak kaku!)
    const lHip =  s * legAmp * mv - 0.06 * idle;
    const rHip = -s * legAmp * mv + 0.04 * idle;
    const lKnee = (Math.max(0, -c) * 0.95 + Math.max(0, s) * 0.25) * mv + (isAgile ? 0.18 : 0.08) * idle;
    const rKnee = (Math.max(0,  c) * 0.95 + Math.max(0, -s) * 0.25) * mv + (isAgile ? 0.14 : 0.08) * idle;

    rig.legL.hip.rotation.x = lHip; rig.legL.knee.rotation.x = lKnee;
    rig.legR.hip.rotation.x = rHip; rig.legR.knee.rotation.x = rKnee;

    // Bahu & Siku (siku menekuk dinamis saat lari, rileks saat diam)
    const idleArmWave = Math.sin(t * 2.6 + seed) * 0.09 * idle;
    rig.armL.shoulder.rotation.set(-s * armAmp * mv + idleArmWave, 0, -(0.12 + 0.06 * mv));
    rig.armR.shoulder.rotation.set( s * armAmp * mv - idleArmWave, 0,  (0.12 + 0.06 * mv));
    rig.armL.elbow.rotation.x = -(0.34 * idle + (0.55 + Math.max(0, -s) * 0.50) * mv);
    rig.armR.elbow.rotation.x = -(0.38 * idle + (0.55 + Math.max(0,  s) * 0.50) * mv);

    // Putaran Torso & Condong Lari + Langkah Memantul Halus
    rig.torsoPivot.rotation.y = -s * 0.16 * mv + Math.sin(t * 1.6 + seed) * 0.05 * idle;
    rig.torsoPivot.rotation.x = (isAgile ? 0.22 : 0.14) * mv + Math.sin(t * 2.4 + seed) * 0.025 * idle;
    rig.torsoPivot.rotation.z = s * (isHeavy ? 0.09 : 0.045) * mv;
    rig.bodyPivot.position.y = Math.sin(t * 2.6 + seed) * 0.016 * idle + Math.abs(s) * (isHeavy ? 0.06 : 0.09) * mv;
  }

  let lastHeroNow = performance.now();
  function heroFluidAnimLoop(now) {
    requestAnimationFrame(heroFluidAnimLoop);
    const dt = Math.min(0.05, (now - lastHeroNow) / 1000);
    lastHeroNow = now;
    const t = now * 0.001;

    if (Array.isArray(players)) {
      for (let i = 0; i < players.length; i++) {
        if (players[i] && players[i].mesh) {
          animateFluidHero(players[i].mesh, t, dt, i * 1.7, false);
        }
      }
    }
    if (typeof isCharPickerOpen !== 'undefined' && isCharPickerOpen && typeof previewMesh !== 'undefined' && previewMesh) {
      animateFluidHero(previewMesh, t, dt, 0.6, true);
    }
  }
  requestAnimationFrame(heroFluidAnimLoop);
})();
