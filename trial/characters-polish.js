// =========================================================================
// CHARACTERS-POLISH.JS V2 — FIX MATA & WAJAH TERBUKA JELAS (ANTI-KETUTUP)
// 1. Kepala & Wajah Anime Naruto dkk (512x256 Tajam + Rambut Terbuka Depan)
// 2. SpongeBob 360° (Kemeja, Celana & Sabuk Sampai Belakang & Samping)
// 3. Dino & Kaiju Organik Halus (Bebas Kotak Kaku + Ekor Melengkung)
// 4. Wajah 3D Realistis BoBoiBoy (Mata Besar Berkilau + Topi Rapi)
// 5. Cars Gaya Disney Pixar (McQueen 95, Mater, Polisi, Cruz & Coupe)
// =========================================================================
(function applyCharactersPolishPack() {
  if (window.__UT3D_CHARS_POLISH_LOADED) return;
  window.__UT3D_CHARS_POLISH_LOADED = true;

  const texCache = {};
  function makeCanvasTex(key, w, h, drawFn) {
    if (texCache[key]) return texCache[key];
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    drawFn(c.getContext('2d'), w, h);
    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    texCache[key] = tex;
    return tex;
  }

  function hexToCss(hex) {
    return new THREE.Color(hex).getStyle();
  }

  function applyPolishSkin(mesh, skinHex) {
    if (!mesh || skinHex === null || skinHex === undefined) return;
    const col = new THREE.Color(skinHex);
    const tagged = [];
    mesh.traverse(o => { if (o.isMesh && o.userData && o.userData.skinPart) tagged.push(o); });
    if (tagged.length > 0) {
      tagged.forEach(o => {
        if (!o.material || !o.material.color) return;
        o.material = o.material.clone();
        o.material.color.copy(col);
        o.material.needsUpdate = true;
      });
    }
  }

  function makeDizzyHelper(yPos = 1.48) {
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

  // Helper gambar mata anime BESAR & TAJAM pada kanvas 512x256
  function drawCrispAnimeEye(ctx, cx, cy, irisTop, irisBot, opts = {}) {
    const w = opts.w || 40;
    const h = opts.h || 28;
    const isRightOnScreen = !!opts.isRightOnScreen;
    const tilt = opts.tilt || 0;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(isRightOnScreen ? -tilt : tilt);

    // Bentuk putih mata (sclera) lebar & jelas
    ctx.beginPath();
    ctx.moveTo(-w * 0.55, 2);
    ctx.quadraticCurveTo(0, -h * 0.72, w * 0.55, 1);
    ctx.quadraticCurveTo(0, h * 0.68, -w * 0.55, 2);
    ctx.closePath();
    ctx.fillStyle = '#ffffff';
    ctx.fill();

    ctx.save();
    ctx.clip();

    const ir = opts.irisR || (h * 0.48);
    if (opts.eyeMode === 'sharingan') {
      ctx.fillStyle = '#dc2626';
      ctx.beginPath(); ctx.arc(0, 1, ir, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#09090b'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(0, 1, ir * 0.62, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#09090b';
      ctx.beginPath(); ctx.arc(0, 1, ir * 0.28, 0, Math.PI * 2); ctx.fill();
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 - Math.PI / 2;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * ir * 0.62, 1 + Math.sin(a) * ir * 0.62, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (opts.eyeMode === 'rinnegan') {
      ctx.fillStyle = '#c084fc';
      ctx.beginPath(); ctx.arc(0, 1, ir, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#1e1b4b'; ctx.lineWidth = 2.2;
      [0.82, 0.56, 0.30].forEach(r => {
        ctx.beginPath(); ctx.arc(0, 1, ir * r, 0, Math.PI * 2); ctx.stroke();
      });
      ctx.fillStyle = '#09090b';
      ctx.beginPath(); ctx.arc(0, 1, 2.8, 0, Math.PI * 2); ctx.fill();
    } else if (opts.eyeMode === 'byakugan') {
      const bg = ctx.createRadialGradient(0, 1, 2, 0, 1, ir);
      bg.addColorStop(0, '#f5f3ff'); bg.addColorStop(0.72, '#ddd6fe'); bg.addColorStop(1, '#8b5cf6');
      ctx.fillStyle = bg;
      ctx.beginPath(); ctx.arc(0, 1, ir, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#7c3aed'; ctx.lineWidth = 2.0;
      ctx.beginPath(); ctx.arc(0, 1, ir * 0.56, 0, Math.PI * 2); ctx.stroke();
    } else {
      const grad = ctx.createLinearGradient(0, -ir, 0, ir);
      grad.addColorStop(0, irisTop);
      grad.addColorStop(0.60, irisBot);
      grad.addColorStop(1, '#ffffff');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(0, 1, ir, 0, Math.PI * 2); ctx.fill();

      ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)'; ctx.lineWidth = 2.0;
      ctx.beginPath(); ctx.arc(0, 1, ir, 0, Math.PI * 2); ctx.stroke();

      ctx.fillStyle = '#09090b';
      if (opts.slitPupil) {
        ctx.beginPath(); ctx.ellipse(0, 1, ir * 0.22, ir * 0.82, 0, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.beginPath(); ctx.arc(0, 1, ir * 0.46, 0, Math.PI * 2); ctx.fill();
      }
    }

    // Kilau mata anime (catchlight terang)
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(ir * 0.36, -ir * 0.28, ir * 0.28, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(-ir * 0.32, ir * 0.34, ir * 0.14, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Bulu mata atas tebal tajam
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = opts.lashW || 5.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-w * 0.58, 2);
    ctx.quadraticCurveTo(0, -h * 0.74, w * 0.58, 1);
    ctx.stroke();

    // Garis kelopak bawah
    ctx.lineWidth = 2.0;
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.65)';
    ctx.beginPath();
    ctx.moveTo(-w * 0.38, h * 0.36);
    ctx.quadraticCurveTo(0, h * 0.56, w * 0.38, h * 0.36);
    ctx.stroke();

    ctx.restore();
  }

  function addHairSpike(parent, mat, x, y, z, rx, ry, rz, rad, len, sx = 1.0, sz = 0.68) {
    const m = new THREE.Mesh(new THREE.ConeGeometry(rad, len, 8), mat);
    m.scale.set(sx, 1.0, sz);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    parent.add(m);
    return m;
  }

  // =======================================================================
  // 1. UPGRADE KEPALA & WAJAH SEMUA KARAKTER NARUTO (MATA JELAS & TAJAM!)
  // =======================================================================
  function getNarutoHeadFaceTex(charId, isEvolved) {
    return makeCanvasTex(`naruto_v2_face_${charId}_${isEvolved ? 1 : 0}`, 512, 256, (ctx, W, H) => {
      const isKurama = charId === 'naruto' && isEvolved;
      const skinBase = isKurama ? '#fde047' : '#ffe2c8';
      const skinShade = isKurama ? '#f59e0b' : '#f2c19c';

      const bg = ctx.createLinearGradient(0, 60, 0, 230);
      bg.addColorStop(0, skinBase);
      bg.addColorStop(0.75, skinBase);
      bg.addColorStop(1, skinShade);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      const cx = 256;
      const eyeY = 128;
      const eyeSep = 36;

      // Rona pipi hangat
      const blushAlpha = (charId === 'sakura' || charId === 'hinata') ? 0.38 : 0.16;
      [-54, 54].forEach(dx => {
        const bl = ctx.createRadialGradient(cx + dx, eyeY + 20, 2, cx + dx, eyeY + 20, 18);
        bl.addColorStop(0, `rgba(244, 114, 182, ${blushAlpha})`);
        bl.addColorStop(1, 'rgba(244, 114, 182, 0)');
        ctx.fillStyle = bl;
        ctx.beginPath(); ctx.arc(cx + dx, eyeY + 20, 18, 0, Math.PI * 2); ctx.fill();
      });

      if (charId === 'naruto') {
        drawCrispAnimeEye(ctx, cx - eyeSep, eyeY, isKurama ? '#b91c1c' : '#0284c7', isKurama ? '#ef4444' : '#38bdf8', { isRightOnScreen: false, tilt: 0.08, slitPupil: isKurama });
        drawCrispAnimeEye(ctx, cx + eyeSep, eyeY, isKurama ? '#b91c1c' : '#0284c7', isKurama ? '#ef4444' : '#38bdf8', { isRightOnScreen: true,  tilt: 0.08, slitPupil: isKurama });
        // Alis pirang tegas
        ctx.strokeStyle = '#a16207'; ctx.lineWidth = 4.2; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(cx - 56, eyeY - 22); ctx.lineTo(cx - 18, eyeY - 16); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx + 56, eyeY - 22); ctx.lineTo(cx + 18, eyeY - 16); ctx.stroke();
        // 3 Garis kumis pipi kiri & kanan
        ctx.strokeStyle = '#7c2d12'; ctx.lineWidth = 2.8;
        [-1, 1].forEach(s => {
          [144, 153, 162].forEach((wy, idx) => {
            ctx.beginPath();
            ctx.moveTo(cx + s * 46, wy);
            ctx.lineTo(cx + s * 68, wy + (idx - 1) * 2.0);
            ctx.stroke();
          });
        });
        // Senyum percaya diri Naruto
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#7c2d12'; ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(cx - 18, 166);
        ctx.quadraticCurveTo(cx, 162, cx + 18, 166);
        ctx.quadraticCurveTo(cx, 184, cx - 18, 166);
        ctx.fill(); ctx.stroke();
      } else if (charId === 'sasuke') {
        drawCrispAnimeEye(ctx, cx - eyeSep, eyeY, '#dc2626', '#ef4444', { isRightOnScreen: false, tilt: 0.14, eyeMode: 'sharingan', h: 25 });
        drawCrispAnimeEye(ctx, cx + eyeSep, eyeY, '#dc2626', '#ef4444', { isRightOnScreen: true,  tilt: 0.14, eyeMode: isEvolved ? 'rinnegan' : 'sharingan', h: 25 });
        ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 4.4; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(cx - 56, eyeY - 21); ctx.lineTo(cx - 18, eyeY - 14); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx + 56, eyeY - 21); ctx.lineTo(cx + 18, eyeY - 14); ctx.stroke();
        ctx.strokeStyle = '#7c2d12'; ctx.lineWidth = 2.8;
        ctx.beginPath(); ctx.moveTo(cx - 13, 169); ctx.quadraticCurveTo(cx + 2, 170, cx + 15, 165); ctx.stroke();
      } else if (charId === 'sakura') {
        drawCrispAnimeEye(ctx, cx - eyeSep, eyeY, '#15803d', '#4ade80', { isRightOnScreen: false, tilt: -0.04, h: 30, lashW: 5.5 });
        drawCrispAnimeEye(ctx, cx + eyeSep, eyeY, '#15803d', '#4ade80', { isRightOnScreen: true,  tilt: -0.04, h: 30, lashW: 5.5 });
        ctx.strokeStyle = '#db2777'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(cx - 52, eyeY - 22); ctx.quadraticCurveTo(cx - 36, eyeY - 27, cx - 20, eyeY - 21); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx + 52, eyeY - 22); ctx.quadraticCurveTo(cx + 36, eyeY - 27, cx + 20, eyeY - 21); ctx.stroke();
        if (isEvolved) {
          ctx.fillStyle = '#7e22ce';
          ctx.beginPath(); ctx.moveTo(cx, 88); ctx.lineTo(cx + 7, 99); ctx.lineTo(cx, 110); ctx.lineTo(cx - 7, 99); ctx.closePath(); ctx.fill();
        }
        ctx.strokeStyle = '#be123c'; ctx.lineWidth = 2.8;
        ctx.beginPath(); ctx.arc(cx, 165, 11, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
      } else if (charId === 'kakashi') {
        // Masker wajah Kakashi mulai tepat di bawah mata (y = 148)
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(0, 148, W, H - 148);
        ctx.strokeStyle = '#334155'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(0, 149); ctx.lineTo(W, 149); ctx.stroke();

        // Mata kanan khas Kakashi (santai & tajam)
        drawCrispAnimeEye(ctx, cx - eyeSep, eyeY, '#1e293b', '#475569', { isRightOnScreen: false, tilt: 0.05, h: 22 });
        ctx.strokeStyle = '#64748b'; ctx.lineWidth = 4.0; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(cx - 54, eyeY - 19); ctx.lineTo(cx - 18, eyeY - 16); ctx.stroke();

        // Mata kiri Sharingan + bekas luka vertikal saat Evolusi
        if (isEvolved) {
          ctx.strokeStyle = '#991b1b'; ctx.lineWidth = 3.2;
          ctx.beginPath(); ctx.moveTo(cx + eyeSep, eyeY - 24); ctx.lineTo(cx + eyeSep, eyeY + 18); ctx.stroke();
          drawCrispAnimeEye(ctx, cx + eyeSep, eyeY, '#dc2626', '#ef4444', { isRightOnScreen: true, tilt: 0.08, eyeMode: 'sharingan', h: 24 });
          ctx.strokeStyle = '#64748b'; ctx.lineWidth = 4.0;
          ctx.beginPath(); ctx.moveTo(cx + 54, eyeY - 19); ctx.lineTo(cx + 18, eyeY - 16); ctx.stroke();
        }
      } else {
        // Hinata Byakugan
        drawCrispAnimeEye(ctx, cx - eyeSep, eyeY, '#ddd6fe', '#f5f3ff', { isRightOnScreen: false, tilt: -0.05, eyeMode: 'byakugan', h: 30, lashW: 5.5 });
        drawCrispAnimeEye(ctx, cx + eyeSep, eyeY, '#ddd6fe', '#f5f3ff', { isRightOnScreen: true,  tilt: -0.05, eyeMode: 'byakugan', h: 30, lashW: 5.5 });
        ctx.strokeStyle = '#312e81'; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(cx - 52, eyeY - 22); ctx.quadraticCurveTo(cx - 36, eyeY - 26, cx - 20, eyeY - 21); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx + 52, eyeY - 22); ctx.quadraticCurveTo(cx + 36, eyeY - 26, cx + 20, eyeY - 21); ctx.stroke();
        ctx.strokeStyle = '#9d174d'; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.arc(cx, 166, 9, 0.2 * Math.PI, 0.8 * Math.PI); ctx.stroke();
      }
    });
  }

  function getKonohaPlateHQTex() {
    return makeCanvasTex('konoha_plate_hq', 256, 128, (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#cbd5e1'); g.addColorStop(0.5, '#f8fafc'); g.addColorStop(1, '#94a3b8');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#334155'; ctx.lineWidth = 6; ctx.strokeRect(5, 5, w - 10, h - 10);
      ctx.fillStyle = '#475569';
      [24, w - 24].forEach(bx => [28, h / 2, h - 28].forEach(by => {
        ctx.beginPath(); ctx.arc(bx, by, 5, 0, Math.PI * 2); ctx.fill();
      }));
      ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 8; ctx.lineCap = 'round';
      ctx.beginPath();
      for (let a = 0; a < Math.PI * 3.1; a += 0.14) {
        const r = 5 + a * 3.8;
        const x = w / 2 + Math.cos(a) * r;
        const y = h / 2 + Math.sin(a) * r;
        if (a === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.beginPath(); ctx.moveTo(w / 2 - 34, h / 2 + 26); ctx.lineTo(w / 2 - 56, h / 2 + 28); ctx.stroke();
    });
  }

  function upgradeNarutoHeadAndFace(mesh, char, isEvolved, envMap) {
    if (!mesh || !char) return mesh;
    const cid = char.id;
    const ud = mesh.userData || {};
    const keepSet = new Set([ud.dizzyRing, ud.armL, ud.armR, ud.legL, ud.legR, ud.wingL, ud.wingR, ud.evoAura].filter(Boolean));

    const toRemove = [];
    mesh.children.forEach(ch => {
      if (keepSet.has(ch)) return;
      if (ch === ud.bandTail) { toRemove.push(ch); return; }
      if (ch.isMesh && ch.geometry && ch.geometry.type === 'TubeGeometry') return;
      if (ch.position.y >= 1.00) { toRemove.push(ch); return; }
      if (cid === 'hinata' && ch.isMesh && ch.geometry && ch.geometry.type === 'CylinderGeometry' && ch.position.y > 0.72 && ch.position.y < 0.85 && ch.position.z < -0.10) {
        toRemove.push(ch);
      }
    });
    toRemove.forEach(ch => mesh.remove(ch));

    const isKurama = cid === 'naruto' && isEvolved;
    const skinMat = new THREE.MeshStandardMaterial({ color: isKurama ? 0xfde047 : 0xffe2c8, roughness: 0.36 });
    const hairColors = { naruto: 0xfacc15, sasuke: 0x111827, sakura: 0xf472b6, kakashi: 0xe2e8f0, hinata: 0x1e1b4b };
    const bandColors = { naruto: 0x1e293b, sasuke: 0x1d4ed8, sakura: 0xe11d48, kakashi: 0x1e293b, hinata: 0x1e293b };

    const hairMat = new THREE.MeshStandardMaterial({ color: hairColors[cid] || 0xfacc15, roughness: 0.38, side: THREE.DoubleSide, envMap });
    const bandMat = new THREE.MeshStandardMaterial({ color: bandColors[cid] || 0x1e293b, roughness: 0.42 });

    const headG = new THREE.Group();
    headG.position.set(0, 1.09, 0.01);
    mesh.add(headG);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.088, 0.14, 12), cid === 'kakashi' ? bandMat : skinMat);
    neck.position.y = -0.22;
    headG.add(neck);

    // Kepala anime oval dengan tekstur 512x256
    const faceTex = getNarutoHeadFaceTex(cid, isEvolved);
    const faceMat = new THREE.MeshStandardMaterial({
      map: faceTex,
      roughness: 0.34,
      emissive: 0xffffff,
      emissiveMap: faceTex,
      emissiveIntensity: 0.18
    });
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.232, 32, 24), faceMat);
    skull.scale.set(0.95, 1.04, 0.96);
    skull.rotation.y = -Math.PI / 2;
    skull.castShadow = true;
    headG.add(skull);

    // Telinga & hidung 3D
    [-0.218, 0.218].forEach(ex => {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 8), skinMat);
      ear.scale.set(0.52, 1.12, 0.78);
      ear.position.set(ex, -0.02, -0.01);
      headG.add(ear);
    });
    if (cid !== 'kakashi') {
      const nose = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.032, 8), skinMat);
      nose.rotation.x = Math.PI / 2 - 0.15;
      nose.position.set(0, -0.045, 0.224);
      headG.add(nose);
    }

    // FIX UTAMA: Rambut atas (di atas dahi) + rambut belakang (hanya belakang & samping, DEPAN 100% TERBUKA!)
    const hairTop = new THREE.Mesh(
      new THREE.SphereGeometry(0.242, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.34),
      hairMat
    );
    hairTop.scale.set(0.98, 1.05, 0.99);
    headG.add(hairTop);

    const hairBackShell = new THREE.Mesh(
      new THREE.SphereGeometry(0.244, 20, 14, Math.PI * 0.88, Math.PI * 1.24, Math.PI * 0.22, Math.PI * 0.58),
      hairMat
    );
    hairBackShell.scale.set(0.98, 1.04, 1.00);
    headG.add(hairBackShell);

    // Gaya rambut khas masing-masing karakter (semua poni berada di samping/atas, tidak menutupi mata!)
    if (cid === 'naruto') {
      [-0.185, 0.185].forEach(bx => {
        addHairSpike(headG, hairMat, bx, 0.01, 0.12, Math.PI - 0.12, 0, bx < 0 ? 0.18 : -0.18, 0.040, 0.16, 0.88, 0.55);
      });
      [
        [0, 0.28, 0.08, 0.35, 0, 0, 0.064, 0.22],
        [-0.11, 0.26, 0.06, 0.30, 0, 0.42, 0.058, 0.20],
        [ 0.11, 0.26, 0.06, 0.30, 0, -0.42, 0.058, 0.20],
        [-0.19, 0.19, -0.02, 0.08, 0, 0.78, 0.054, 0.19],
        [ 0.19, 0.19, -0.02, 0.08, 0, -0.78, 0.054, 0.19],
        [0, 0.25, -0.14, -0.58, 0, 0, 0.068, 0.23],
        [-0.13, 0.20, -0.16, -0.68, 0, 0.38, 0.062, 0.21],
        [ 0.13, 0.20, -0.16, -0.68, 0, -0.38, 0.062, 0.21],
        [0, 0.11, -0.23, -1.08, 0, 0, 0.064, 0.20]
      ].forEach(s => addHairSpike(headG, hairMat, ...s));
    } else if (cid === 'sasuke') {
      // Poni samping membingkai pipi (diposisikan di tepi luar agar mata Sharingan jelas!)
      [-0.18, 0.18].forEach(bx => {
        addHairSpike(headG, hairMat, bx, -0.02, 0.14, Math.PI - 0.08, 0, bx < 0 ? 0.12 : -0.12, 0.045, 0.26, 0.90, 0.52);
      });
      // Duri belakang duck-butt ikonik Sasuke
      [
        [0, 0.16, -0.25, -1.16, 0, 0, 0.078, 0.30],
        [-0.10, 0.18, -0.22, -1.05, 0, 0.34, 0.070, 0.27],
        [ 0.10, 0.18, -0.22, -1.05, 0, -0.34, 0.070, 0.27],
        [-0.17, 0.08, -0.19, -1.24, 0, 0.56, 0.060, 0.24],
        [ 0.17, 0.08, -0.19, -1.24, 0, -0.56, 0.060, 0.24],
        [0, 0.25, -0.13, -0.60, 0, 0, 0.072, 0.22]
      ].forEach(s => addHairSpike(headG, hairMat, ...s));
    } else if (cid === 'kakashi') {
      [
        [-0.07, 0.31, 0.04, 0.12, 0, 0.46, 0.074, 0.31],
        [-0.17, 0.27, 0.02, 0.10, 0, 0.68, 0.066, 0.27],
        [ 0.05, 0.30, 0.02, 0.14, 0, 0.32, 0.070, 0.29],
        [ 0.14, 0.24, -0.02, 0.08, 0, 0.12, 0.062, 0.25],
        [-0.09, 0.25, -0.13, -0.45, 0, 0.52, 0.072, 0.29],
        [ 0.06, 0.23, -0.15, -0.55, 0, 0.28, 0.066, 0.25],
        [-0.20, 0.13, -0.09, -0.35, 0, 0.85, 0.058, 0.23]
      ].forEach(s => addHairSpike(headG, hairMat, ...s));
    } else if (cid === 'sakura') {
      // FIX SILINDER RAMBUT BELAKANG SAKURA (thetaStart=0.42*PI, thetaLength=1.16*PI -> DEPAN TERBUKA!)
      const bobBack = new THREE.Mesh(
        new THREE.CylinderGeometry(0.240, 0.268, 0.28, 20, 1, true, Math.PI * 0.42, Math.PI * 1.16),
        hairMat
      );
      bobBack.position.set(0, -0.05, -0.01);
      headG.add(bobBack);
      [-0.185, 0.185].forEach(bx => {
        addHairSpike(headG, hairMat, bx, -0.02, 0.13, Math.PI - 0.08, 0, bx < 0 ? 0.14 : -0.14, 0.048, 0.24, 0.88, 0.55);
      });
    } else {
      // FIX SILINDER RAMBUT BELAKANG HINATA (thetaStart=0.42*PI, thetaLength=1.16*PI -> DEPAN TERBUKA!)
      const longBack = new THREE.Mesh(
        new THREE.CylinderGeometry(0.238, 0.275, 0.46, 20, 1, true, Math.PI * 0.42, Math.PI * 1.16),
        hairMat
      );
      longBack.position.set(0, -0.14, -0.02);
      const straightBangs = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.072, 0.08), hairMat);
      straightBangs.position.set(0, 0.148, 0.185);
      headG.add(longBack, straightBangs);
      [-0.188, 0.188].forEach(bx => {
        addHairSpike(headG, hairMat, bx, -0.04, 0.13, Math.PI - 0.06, 0, bx < 0 ? 0.10 : -0.10, 0.046, 0.28, 0.88, 0.52);
      });
    }

    // Ikat kepala Konoha tepat di dahi (di atas alis!)
    if (cid !== 'hinata') {
      const bandG = new THREE.Group();
      bandG.position.y = cid === 'sakura' ? 0.145 : 0.118;
      if (cid === 'kakashi' && !isEvolved) {
        bandG.rotation.z = -0.22;
        const eyeCover = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.085, 0.045), bandMat);
        eyeCover.position.set(0.085, -0.075, 0.205);
        bandG.add(eyeCover);
      }

      const strap = new THREE.Mesh(new THREE.TorusGeometry(0.232, 0.024, 10, 28), bandMat);
      strap.rotation.x = Math.PI / 2;
      bandG.add(strap);

      if (cid !== 'sakura') {
        const plate = new THREE.Mesh(
          new THREE.BoxGeometry(0.168, 0.068, 0.026),
          new THREE.MeshStandardMaterial({ map: getKonohaPlateHQTex(), roughness: 0.22, metalness: 0.72, envMap })
        );
        plate.position.set(0, 0, 0.232);
        bandG.add(plate);
      }

      const bandTail = new THREE.Group();
      bandTail.position.set(0, -0.01, -0.240);
      [-0.032, 0.032].forEach((tx, i) => {
        const rib = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.25, 0.014), bandMat);
        rib.position.set(tx, -0.12, -0.02);
        rib.rotation.z = i === 0 ? -0.16 : 0.16;
        bandTail.add(rib);
      });
      bandG.add(bandTail);
      headG.add(bandG);
      mesh.userData.bandTail = bandTail;
    }

    return mesh;
  }

  // =======================================================================
  // 2. FIX SPONGEBOB 360° (KEMEJA, CELANA COKELAT & SABUK SAMPAI BELAKANG)
  // =======================================================================
  function getSpongeSideBackTex() {
    return makeCanvasTex('spongebob_side_back', 256, 256, (ctx) => {
      ctx.fillStyle = '#facc15';
      ctx.fillRect(0, 0, 256, 178);
      ctx.fillStyle = '#a3a81e';
      [[42, 34, 15], [198, 42, 17], [116, 62, 13], [54, 126, 14], [182, 118, 16], [128, 148, 11]].forEach(([x, y, r]) => {
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      });
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 178, 256, 30);
      ctx.fillStyle = '#e2e8f0'; ctx.fillRect(0, 178, 256, 3);
      ctx.fillStyle = '#92400e'; ctx.fillRect(0, 208, 256, 48);
      ctx.fillStyle = '#0f172a';
      [22, 74, 152, 204].forEach(x => ctx.fillRect(x, 214, 30, 10));
    });
  }

  function getSpongeTopTex() {
    return makeCanvasTex('spongebob_top', 256, 256, (ctx) => {
      ctx.fillStyle = '#facc15'; ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = '#a3a81e';
      [[56, 64, 18], [184, 72, 16], [124, 158, 20], [64, 198, 14], [202, 186, 15]].forEach(([x, y, r]) => {
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      });
    });
  }

  function fixSpongebobClothing360(mesh) {
    if (!mesh) return mesh;
    const sideBackMat = new THREE.MeshStandardMaterial({
      map: getSpongeSideBackTex(), roughness: 0.36,
      emissive: 0xffffff, emissiveMap: getSpongeSideBackTex(), emissiveIntensity: 0.14
    });
    const topMat = new THREE.MeshStandardMaterial({
      map: getSpongeTopTex(), roughness: 0.38,
      emissive: 0xffffff, emissiveMap: getSpongeTopTex(), emissiveIntensity: 0.12
    });
    const bottomPantsMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.45 });

    mesh.traverse(obj => {
      if (obj.isMesh && obj.geometry && obj.geometry.type === 'BoxGeometry' && Array.isArray(obj.material) && obj.material.length === 6) {
        obj.material = [sideBackMat, sideBackMat, topMat, bottomPantsMat, obj.material[4], sideBackMat];
        obj.material.needsUpdate = true;
      }
    });
    return mesh;
  }

  // =======================================================================
  // 3. DINO & KAIJU ORGANIK MULUS (BEBAS KOTAK KAKU + EKOR MELENGKUNG!)
  // =======================================================================
  function buildOrganicDinoMesh(char, isEvolved, envMap) {
    const g = new THREE.Group();
    const bodyPivot = new THREE.Group();
    g.add(bodyPivot);

    const kind = char.dinoKind || 'trex';
    const isKong = kind === 'kong', isTricera = kind === 'tricera', isGodzilla = kind === 'godzilla', isRaptor = kind === 'raptor';

    const pMat = new THREE.MeshStandardMaterial({ color: char.primaryColor, roughness: 0.38, metalness: isEvolved ? 0.22 : 0.08, envMap });
    const darkMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(char.primaryColor).multiplyScalar(0.68), roughness: 0.46 });
    const bellyMat = new THREE.MeshStandardMaterial({ color: char.bellyColor, roughness: 0.48 });
    const glowHex = (isEvolved && isGodzilla) ? 0xf97316 : (char.accentColor || 0x38bdf8);
    const accMat = new THREE.MeshStandardMaterial({
      color: glowHex, emissive: (isEvolved || isGodzilla) ? glowHex : 0x000000,
      emissiveIntensity: isEvolved ? 0.85 : (isGodzilla ? 0.45 : 0), roughness: 0.22
    });
    const clawMat = new THREE.MeshStandardMaterial({ color: 0xfefce8, roughness: 0.25 });
    const eyeCol = isGodzilla ? (isEvolved ? 0xf97316 : 0x38bdf8) : 0xfacc15;
    const eyeMat = new THREE.MeshStandardMaterial({ color: eyeCol, emissive: eyeCol, emissiveIntensity: 0.65, roughness: 0.15 });
    const pupilMat = new THREE.MeshBasicMaterial({ color: 0x09090b });
    const mouthMat = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.5 });

    let legL, legR;
    if (isTricera) {
      const legs = [];
      [[-0.22, 0.30, 0.24], [0.22, 0.30, 0.24], [-0.22, 0.32, -0.24], [0.22, 0.32, -0.24]].forEach(([lx, ly, lz]) => {
        const lg = new THREE.Group(); lg.position.set(lx, ly, lz);
        const thigh = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 12), pMat);
        thigh.scale.set(0.95, 1.35, 1.05); thigh.position.y = -0.08; thigh.userData.skinPart = true;
        const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.098, 0.14, 12), darkMat);
        foot.position.y = -0.22;
        lg.add(thigh, foot);
        [-0.04, 0, 0.04].forEach(cx => {
          const toe = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), clawMat);
          toe.position.set(cx, -0.27, 0.085); lg.add(toe);
        });
        bodyPivot.add(lg); legs.push(lg);
      });
      legL = legs[0]; legR = legs[1];
    } else {
      legL = new THREE.Group(); legL.position.set(-0.18, 0.38, -0.02);
      legR = new THREE.Group(); legR.position.set( 0.18, 0.38, -0.02);
      [legL, legR].forEach(lg => {
        const thigh = new THREE.Mesh(new THREE.SphereGeometry(isGodzilla ? 0.165 : (isRaptor ? 0.125 : 0.145), 16, 14), pMat);
        thigh.scale.set(0.88, 1.25, 1.15); thigh.position.set(0, -0.06, 0.02); thigh.userData.skinPart = true;
        const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.068, 0.22, 12), darkMat);
        shin.position.set(0, -0.22, -0.02); shin.rotation.x = 0.18;
        const foot = new THREE.Mesh(new THREE.SphereGeometry(0.10, 12, 10), pMat);
        foot.scale.set(1.05, 0.55, 1.48); foot.position.set(0, -0.32, 0.07); foot.userData.skinPart = true;
        lg.add(thigh, shin, foot);
        [-0.055, 0, 0.055].forEach((cx, ci) => {
          const claw = new THREE.Mesh(new THREE.ConeGeometry(0.024, (isRaptor && ci === 0) ? 0.13 : 0.08, 7), clawMat);
          claw.rotation.x = (isRaptor && ci === 0) ? 0.95 : Math.PI / 2.2;
          claw.position.set(cx, -0.32 + (isRaptor && ci === 0 ? 0.03 : 0), 0.19); lg.add(claw);
        });
        bodyPivot.add(lg);
      });
    }

    if (isKong) {
      const hips = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 14), darkMat); hips.scale.set(1.08, 0.95, 0.96); hips.position.set(0, 0.44, -0.02);
      const chest = new THREE.Mesh(new THREE.SphereGeometry(0.32, 18, 16), pMat); chest.scale.set(1.16, 1.04, 0.96); chest.position.set(0, 0.72, 0.04); chest.userData.skinPart = true;
      [-0.12, 0.12].forEach(px => {
        const pec = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), bellyMat);
        pec.scale.set(1.05, 0.92, 0.65); pec.position.set(px, 0.74, 0.24); bodyPivot.add(pec);
      });
      bodyPivot.add(hips, chest);
    } else if (isTricera) {
      const torso = new THREE.Mesh(new THREE.SphereGeometry(0.32, 18, 16), pMat); torso.scale.set(1.02, 0.88, 1.48); torso.position.set(0, 0.48, -0.02); torso.userData.skinPart = true;
      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.25, 14, 12), bellyMat); belly.scale.set(0.95, 0.65, 1.32); belly.position.set(0, 0.34, 0);
      bodyPivot.add(torso, belly);
    } else {
      const pelvis = new THREE.Mesh(new THREE.SphereGeometry(isGodzilla ? 0.31 : (isRaptor ? 0.22 : 0.27), 18, 16), pMat);
      pelvis.scale.set(0.98, 1.05, 1.18); pelvis.position.set(0, 0.48, -0.06); pelvis.userData.skinPart = true;
      const chest = new THREE.Mesh(new THREE.SphereGeometry(isGodzilla ? 0.27 : (isRaptor ? 0.20 : 0.25), 18, 16), pMat);
      chest.scale.set(0.95, 1.08, 1.15); chest.position.set(0, 0.74, 0.08); chest.userData.skinPart = true;
      const belly = new THREE.Mesh(new THREE.SphereGeometry(isGodzilla ? 0.23 : 0.20, 14, 12), bellyMat);
      belly.scale.set(0.92, 1.25, 0.65); belly.position.set(0, 0.60, 0.20);
      bodyPivot.add(pelvis, chest, belly);

      if (isRaptor) {
        const stripeM = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.4, roughness: 0.2 });
        [-0.21, 0.21].forEach(sx => {
          const st = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), stripeM);
          st.scale.set(0.32, 0.65, 3.2); st.position.set(sx, 0.66, 0.02); bodyPivot.add(st);
        });
      }
    }

    let tailPivot = null;
    if (!isKong) {
      tailPivot = new THREE.Group(); tailPivot.position.set(0, 0.44, isTricera ? -0.40 : -0.28);
      const segs = isTricera ? 4 : 6;
      for (let i = 0; i < segs; i++) {
        const frac = i / segs;
        const r = Math.max(0.045, (isGodzilla ? 0.22 : 0.17) * (1 - frac * 0.72));
        const seg = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), pMat);
        seg.scale.set(0.92, 0.88, 1.48); seg.position.set(0, -i * 0.025 + Math.sin(frac * Math.PI) * 0.04, -i * 0.145); seg.userData.skinPart = true;
        tailPivot.add(seg);
        if (isGodzilla || (isEvolved && !isTricera)) {
          const fin = new THREE.Mesh(new THREE.ConeGeometry(r * 0.52, r * 1.65, 5), accMat);
          fin.scale.set(0.45, 1.0, 1.35); fin.rotation.x = -0.45; fin.position.set(0, r * 0.95 - i * 0.025, -i * 0.145);
          tailPivot.add(fin);
        }
      }
      bodyPivot.add(tailPivot);
    }

    if (isGodzilla || (isEvolved && !isKong && !isTricera)) {
      for (let i = 0; i < 4; i++) {
        const sH = 0.20 + Math.sin((i / 3) * Math.PI) * 0.12;
        const plate = new THREE.Mesh(new THREE.ConeGeometry(0.075, sH, 5), accMat);
        plate.scale.set(0.45, 1.0, 1.45); plate.rotation.x = -0.55; plate.position.set(0, 0.96 - i * 0.13, -0.10 - i * 0.09);
        bodyPivot.add(plate);
      }
    }

    let armL = null, armR = null;
    if (!isTricera) {
      armL = new THREE.Group(); armL.position.set(isKong ? -0.34 : -0.22, isKong ? 0.80 : 0.72, 0.12);
      armR = new THREE.Group(); armR.position.set(isKong ?  0.34 :  0.22, isKong ? 0.80 : 0.72, 0.12);
      [armL, armR].forEach((ar, idx) => {
        const s = idx === 0 ? -1 : 1;
        const upR = isKong ? 0.115 : 0.056, aLen = isKong ? 0.42 : (isRaptor ? 0.24 : 0.18);
        const shoulder = new THREE.Mesh(new THREE.SphereGeometry(upR * 1.05, 12, 10), pMat); shoulder.userData.skinPart = true;
        const limb = new THREE.Mesh(new THREE.CylinderGeometry(upR * 0.85, upR * 0.78, aLen, 10), pMat);
        limb.position.set(s * 0.02, -aLen * 0.45, 0.04); limb.rotation.x = isKong ? -0.15 : -0.55; limb.userData.skinPart = true;
        const hand = new THREE.Mesh(new THREE.SphereGeometry(isKong ? 0.115 : 0.055, 10, 10), darkMat);
        hand.position.set(s * 0.03, -aLen * 0.90, isKong ? 0.08 : 0.12);
        ar.add(shoulder, limb, hand);
        if (isKong && isEvolved && idx === 1) {
          const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.034, 0.64, 10), new THREE.MeshStandardMaterial({ color: 0x78350f }));
          handle.rotation.x = Math.PI / 2; handle.position.set(0.03, -0.38, 0.24);
          const axe = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.30, 4), accMat);
          axe.scale.set(0.32, 1.0, 1.3); axe.rotation.x = Math.PI / 2; axe.position.set(0.03, -0.38, 0.50);
          ar.add(handle, axe);
        }
        bodyPivot.add(ar);
      });
    }

    const headPivot = new THREE.Group();
    headPivot.position.set(0, isTricera ? 0.62 : (isKong ? 1.06 : 1.02), isTricera ? 0.44 : (isKong ? 0.08 : 0.18));
    bodyPivot.add(headPivot);

    if (isKong) {
      const skull = new THREE.Mesh(new THREE.SphereGeometry(0.23, 18, 16), pMat); skull.scale.set(1.02, 1.08, 0.98); skull.userData.skinPart = true;
      const brow = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 10), darkMat); brow.scale.set(1.25, 0.42, 0.72); brow.position.set(0, 0.07, 0.14);
      const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 12), bellyMat); muzzle.scale.set(1.08, 0.82, 0.95); muzzle.position.set(0, -0.06, 0.15);
      const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), mouthMat); mouth.scale.set(1.2, 0.55, 0.5); mouth.position.set(0, -0.11, 0.24);
      headPivot.add(skull, brow, muzzle, mouth);
      [-0.22, 0.22].forEach(ex => { const ear = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), bellyMat); ear.position.set(ex, 0, 0); headPivot.add(ear); });
      [-0.085, 0.085].forEach(ex => {
        const e = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), eyeMat); e.position.set(ex, 0.03, 0.205);
        const p = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), pupilMat); p.position.set(ex, 0.03, 0.232); headPivot.add(e, p);
      });
    } else if (isTricera) {
      const skull = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 14), pMat); skull.scale.set(1.02, 0.88, 1.25); skull.userData.skinPart = true;
      const beak = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), darkMat); beak.scale.set(0.95, 0.75, 1.35); beak.position.set(0, -0.04, 0.24);
      const frill = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.26, 0.075, 18), pMat); frill.rotation.x = Math.PI / 2.6; frill.position.set(0, 0.14, -0.10); frill.userData.skinPart = true;
      for (let i = -3; i <= 3; i++) {
        const a = (i / 3) * 1.15;
        const stud = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.09, 6), isEvolved ? accMat : clawMat);
        stud.position.set(Math.sin(a) * 0.30, 0.16 + Math.cos(a) * 0.24, -0.14); stud.rotation.z = -a; headPivot.add(stud);
      }
      const hMat = isEvolved ? accMat : clawMat;
      [[-0.14, 0.14, 0.28, 0.32], [0.14, 0.14, 0.28, 0.32], [0, 0.05, 0.36, 0.18]].forEach(([hx, hy, hz, hlen]) => {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.040, hlen, 10), hMat); horn.rotation.x = Math.PI / 2.2; horn.position.set(hx, hy, hz); headPivot.add(horn);
      });
      [-0.14, 0.14].forEach(ex => {
        const e = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 10), eyeMat); e.position.set(ex, 0.04, 0.14);
        const p = new THREE.Mesh(new THREE.SphereGeometry(0.020, 8, 8), pupilMat); p.position.set(ex * 1.12, 0.04, 0.165); headPivot.add(e, p);
      });
      headPivot.add(skull, beak, frill);
    } else {
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.18, 0.28, 14), pMat); neck.position.set(0, -0.14, -0.06); neck.rotation.x = 0.25; neck.userData.skinPart = true;
      const cranium = new THREE.Mesh(new THREE.SphereGeometry(isRaptor ? 0.17 : 0.21, 18, 16), pMat); cranium.scale.set(0.95, 0.88, 1.15); cranium.userData.skinPart = true;
      const snout = new THREE.Mesh(new THREE.SphereGeometry(isRaptor ? 0.115 : 0.155, 16, 12), pMat); snout.scale.set(0.92, 0.72, isRaptor ? 1.85 : 1.48); snout.position.set(0, 0.01, 0.20); snout.userData.skinPart = true;
      const jaw = new THREE.Mesh(new THREE.SphereGeometry(isRaptor ? 0.095 : 0.13, 14, 10), darkMat); jaw.scale.set(0.88, 0.48, isRaptor ? 1.65 : 1.35); jaw.position.set(0, -0.11, 0.18); jaw.rotation.x = 0.16;
      const throat = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), isGodzilla && isEvolved ? accMat : mouthMat); throat.position.set(0, -0.05, 0.14);
      headPivot.add(neck, cranium, snout, jaw, throat);

      [-0.085, -0.04, 0.04, 0.085].forEach(tx => {
        const t = new THREE.Mesh(new THREE.ConeGeometry(0.020, 0.075, 6), clawMat);
        t.rotation.x = Math.PI; t.position.set(tx, -0.065, 0.32 - Math.abs(tx) * 0.5); headPivot.add(t);
      });
      [-0.125, 0.125].forEach(ex => {
        const brow = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 8), darkMat); brow.scale.set(0.8, 0.45, 1.5); brow.position.set(ex, 0.105, 0.11);
        const e = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 10), eyeMat); e.position.set(ex * 1.05, 0.06, 0.12);
        const p = new THREE.Mesh(new THREE.SphereGeometry(0.020, 8, 8), pupilMat); p.position.set(ex * 1.18, 0.06, 0.145); headPivot.add(brow, e, p);
      });
      if (isEvolved && !isGodzilla) {
        const visor = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.024, 8, 18, Math.PI), accMat);
        visor.rotation.x = Math.PI / 2; visor.position.set(0, 0.06, 0.12); headPivot.add(visor);
      }
    }

    if (typeof addPedestal === 'function') addPedestal(g, char.primaryColor, 0.46);
    const dizzy = makeDizzyHelper(1.48); g.add(dizzy);

    g.userData.dizzyRing = dizzy; g.userData._animType = 'organic_dino';
    g.userData._bodyPivot = bodyPivot; g.userData._head = headPivot; g.userData._tail = tailPivot;
    g.userData.armL = armL; g.userData.armR = armR; g.userData.legL = legL; g.userData.legR = legR;
    return g;
  }

  // =======================================================================
  // 4. WAJAH 3D REALISTIS BOBOIBOY (MATA BESAR JELAS + RAMBUT ANTI-TUTUP!)
  // =======================================================================
  function getBoboiboyRealFaceTex(elemType, isEvolved) {
    return makeCanvasTex(`bbb_v2_face_${elemType}_${isEvolved ? 1 : 0}`, 512, 256, (ctx, W, H) => {
      const bg = ctx.createLinearGradient(0, 50, 0, 235);
      bg.addColorStop(0, '#ffe4c8');
      bg.addColorStop(0.75, '#fddcbe');
      bg.addColorStop(1, '#efc09b');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      const eyeStyles = {
        lightning: { top: '#991b1b', bot: '#ef4444', tilt: 0.14, smile: 'smirk' },
        earth:     { top: '#92400e', bot: '#f59e0b', tilt: 0.08, smile: 'grin' },
        wind:      { top: '#0284c7', bot: '#38bdf8', tilt: -0.04, smile: 'happy' },
        fire:      { top: '#c2410c', bot: '#fb923c', tilt: 0.12, smile: 'grin' },
        ice:       { top: '#0e7490', bot: '#67e8f9', tilt: 0.02, smile: 'calm' }
      };
      const st = eyeStyles[elemType] || eyeStyles.lightning;
      const cx = 256, eyeY = 128, sep = 36;

      [-54, 54].forEach(dx => {
        const bl = ctx.createRadialGradient(cx + dx, eyeY + 20, 2, cx + dx, eyeY + 20, 18);
        bl.addColorStop(0, 'rgba(251, 113, 133, 0.30)');
        bl.addColorStop(1, 'rgba(251, 113, 133, 0)');
        ctx.fillStyle = bl;
        ctx.beginPath(); ctx.arc(cx + dx, eyeY + 20, 18, 0, Math.PI * 2); ctx.fill();
      });

      drawCrispAnimeEye(ctx, cx - sep, eyeY, st.top, st.bot, { isRightOnScreen: false, tilt: st.tilt, w: 42, h: 32, irisR: 15, lashW: 5.4 });
      drawCrispAnimeEye(ctx, cx + sep, eyeY, st.top, st.bot, { isRightOnScreen: true,  tilt: st.tilt, w: 42, h: 32, irisR: 15, lashW: 5.4 });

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
        ctx.moveTo(cx - 18, 166);
        ctx.quadraticCurveTo(cx, 163, cx + 18, 166);
        ctx.quadraticCurveTo(cx, 184, cx - 18, 166);
        ctx.fill(); ctx.stroke();
      } else if (st.smile === 'smirk') {
        ctx.beginPath(); ctx.moveTo(cx - 12, 169); ctx.quadraticCurveTo(cx + 4, 169, cx + 16, 162); ctx.stroke();
      } else {
        ctx.beginPath(); ctx.arc(cx, 164, 11, 0.18 * Math.PI, 0.82 * Math.PI); ctx.stroke();
      }
    });
  }

  function upgradeBoboiboyFace(mesh, char, isEvolved, envMap) {
    if (!mesh || !mesh.userData || !mesh.userData._bodyPivot) return mesh;
    const bodyPivot = mesh.userData._bodyPivot;
    if (mesh.userData._head) bodyPivot.remove(mesh.userData._head);

    const el = char.elemType || 'lightning';
    const styles = {
      lightning: { cap: isEvolved ? 0x111827 : 0xfacc15, trim: 0xdc2626, visor: 0xdc2626, glow: 0xef4444, backCap: isEvolved },
      earth:     { cap: 0x78350f, trim: 0xf59e0b, visor: 0xf59e0b, glow: 0xf59e0b, backCap: false },
      wind:      { cap: 0x0284c7, trim: 0xe0f2fe, visor: 0x38bdf8, glow: 0x38bdf8, backCap: false },
      fire:      { cap: 0xea580c, trim: 0xfacc15, visor: 0x1e293b, glow: 0xf97316, backCap: true },
      ice:       { cap: 0x06b6d4, trim: 0xf8fafc, visor: 0x1e3a8a, glow: 0x67e8f9, backCap: false }
    };
    const st = styles[el] || styles.lightning;

    const skinMat = new THREE.MeshStandardMaterial({ color: 0xfddcbe, roughness: 0.38 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x3b2314, roughness: 0.48, side: THREE.DoubleSide });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25 });
    const capMat = new THREE.MeshStandardMaterial({ color: st.cap, roughness: 0.28, envMap });
    const trimMat = new THREE.MeshStandardMaterial({ color: st.trim, roughness: 0.32, envMap });
    const glowMat = new THREE.MeshStandardMaterial({ color: st.glow, emissive: st.glow, emissiveIntensity: 0.85, roughness: 0.12 });

    const headPivot = new THREE.Group();
    headPivot.position.set(0, 1.00, 0);
    bodyPivot.add(headPivot);

    const faceTex = getBoboiboyRealFaceTex(el, isEvolved);
    const faceMat = new THREE.MeshStandardMaterial({
      map: faceTex, roughness: 0.34,
      emissive: 0xffffff, emissiveMap: faceTex, emissiveIntensity: 0.18
    });

    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.244, 32, 24), faceMat);
    skull.scale.set(0.97, 1.02, 0.96);
    skull.rotation.y = -Math.PI / 2;
    skull.castShadow = true;
    headPivot.add(skull);

    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.015, 0.034, 8), skinMat);
    nose.rotation.x = Math.PI / 2 - 0.15; nose.position.set(0, -0.044, 0.234);
    headPivot.add(nose);
    [-0.232, 0.232].forEach(ex => {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.046, 10, 8), skinMat);
      ear.scale.set(0.55, 1.08, 0.78); ear.position.set(ex, -0.02, -0.01); headPivot.add(ear);
    });

    // FIX UTAMA: Rambut belakang hanya di belakang & samping (DEPAN WAJAH 100% TERBUKA!)
    const hairBackShell = new THREE.Mesh(
      new THREE.SphereGeometry(0.254, 20, 14, Math.PI * 0.88, Math.PI * 1.24, Math.PI * 0.24, Math.PI * 0.58),
      hairMat
    );
    headPivot.add(hairBackShell);

    // Poni samping & 1 helai rambut putih di dahi atas (di atas alis!)
    [-0.20, 0.20].forEach(sx => {
      addHairSpike(headPivot, hairMat, sx, -0.01, 0.11, Math.PI - 0.14, 0, sx < 0 ? 0.20 : -0.20, 0.042, 0.16, 0.85, 0.55);
    });
    addHairSpike(headPivot, whiteMat, -0.095, 0.145, 0.20, Math.PI - 0.52, 0, 0.45, 0.034, 0.13, 0.88, 0.50);
    addHairSpike(headPivot, hairMat,   0.055, 0.148, 0.20, Math.PI - 0.50, 0, -0.32, 0.034, 0.12, 0.88, 0.50);

    // Topi BoBoiBoy pas di atas dahi (tidak menutupi mata/alis)
    const capGroup = new THREE.Group();
    capGroup.position.set(0, 0.105, 0);
    capGroup.rotation.z = -0.10;
    if (st.backCap) capGroup.rotation.y = Math.PI;

    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.264, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.52), capMat);
    dome.userData.skinPart = true;
    const capBand = new THREE.Mesh(new THREE.TorusGeometry(0.258, 0.022, 8, 28), trimMat);
    capBand.rotation.x = Math.PI / 2; capBand.position.y = 0.014;
    const visor = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.26, 0.030, 18, 1, false, -Math.PI * 0.38, Math.PI * 0.76),
      new THREE.MeshStandardMaterial({ color: st.visor, roughness: 0.30 })
    );
    visor.position.set(0, 0.004, 0.155); visor.rotation.x = 0.12;
    capGroup.add(dome, capBand, visor);

    for (let i = 0; i < 3; i++) {
      const crest = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.12, 6), trimMat);
      crest.position.set(0, 0.275 - i * 0.03, 0.06 - i * 0.11); crest.rotation.x = -0.38; capGroup.add(crest);
    }
    const capLogo = new THREE.Mesh(new THREE.OctahedronGeometry(0.060, 0), glowMat);
    capLogo.scale.set(1.0, 1.2, 0.45); capLogo.position.set(0, 0.13, st.backCap ? -0.258 : 0.258);
    capGroup.add(capLogo);
    headPivot.add(capGroup);

    mesh.userData._head = headPivot;
    return mesh;
  }

  // =======================================================================
  // 5. CARS GAYA DISNEY PIXAR (MCQUEEN 95, MATER, SHERIFF, CRUZ & COUPE)
  // =======================================================================
  function getPixarWindshieldTex(lidHex, irisHex, mood = 'happy') {
    return makeCanvasTex(`pixar_ws_${lidHex}_${irisHex}_${mood}`, 512, 256, (ctx, w, h) => {
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#dbeafe'); bg.addColorStop(0.28, '#ffffff'); bg.addColorStop(1, '#f1f5f9');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);

      [w * 0.31, w * 0.69].forEach(cx => {
        const cy = h * 0.58, ir = h * 0.27;
        const ig = ctx.createRadialGradient(cx, cy - 8, 4, cx, cy, ir);
        ig.addColorStop(0, irisHex); ig.addColorStop(1, '#0f172a');
        ctx.fillStyle = ig; ctx.beginPath(); ctx.arc(cx, cy, ir, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#09090b'; ctx.beginPath(); ctx.arc(cx, cy, ir * 0.48, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(cx + ir * 0.34, cy - ir * 0.32, ir * 0.26, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(cx - ir * 0.28, cy + ir * 0.30, ir * 0.12, 0, Math.PI * 2); ctx.fill();
      });

      ctx.fillStyle = hexToCss(lidHex);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(w, 0);
      if (mood === 'cool') { ctx.lineTo(w, h * 0.30); ctx.quadraticCurveTo(w * 0.5, h * 0.44, 0, h * 0.30); }
      else if (mood === 'mater') { ctx.lineTo(w, h * 0.34); ctx.quadraticCurveTo(w * 0.5, h * 0.22, 0, h * 0.34); }
      else { ctx.lineTo(w, h * 0.24); ctx.quadraticCurveTo(w * 0.5, h * 0.36, 0, h * 0.24); }
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 6; ctx.strokeRect(3, 3, w - 6, h - 6);
    });
  }

  function getPixarBumperSmileTex(bodyHex, isMater = false) {
    return makeCanvasTex(`pixar_smile_${bodyHex}_${isMater ? 1 : 0}`, 512, 128, (ctx, w, h) => {
      ctx.fillStyle = hexToCss(bodyHex); ctx.fillRect(0, 0, w, h);
      if (isMater) {
        ctx.fillStyle = '#1e293b';
        ctx.beginPath(); ctx.moveTo(w * 0.22, h * 0.26); ctx.quadraticCurveTo(w * 0.5, h * 0.96, w * 0.78, h * 0.26); ctx.quadraticCurveTo(w * 0.5, h * 0.44, w * 0.22, h * 0.26); ctx.fill();
        ctx.fillStyle = '#fefce8'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 4;
        ctx.fillRect(w * 0.42, h * 0.36, w * 0.075, h * 0.34); ctx.strokeRect(w * 0.42, h * 0.36, w * 0.075, h * 0.34);
        ctx.fillRect(w * 0.505, h * 0.36, w * 0.075, h * 0.34); ctx.strokeRect(w * 0.505, h * 0.36, w * 0.075, h * 0.34);
      } else {
        ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(w * 0.24, h * 0.30); ctx.quadraticCurveTo(w * 0.50, h * 0.46, w * 0.76, h * 0.30); ctx.quadraticCurveTo(w * 0.50, h * 0.90, w * 0.24, h * 0.30); ctx.closePath();
        ctx.fill(); ctx.stroke();
      }
    });
  }

  function getPixarSideDecalTex(carId) {
    return makeCanvasTex(`pixar_side_${carId}`, 512, 160, (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      if (carId === 'kilat') {
        const g = ctx.createLinearGradient(40, 0, 470, 0);
        g.addColorStop(0, '#facc15'); g.addColorStop(0.55, '#f97316'); g.addColorStop(1, '#ef4444');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.moveTo(440, 50); ctx.lineTo(190, 26); ctx.lineTo(220, 74); ctx.lineTo(40, 108); ctx.lineTo(240, 118); ctx.lineTo(212, 78); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#facc15'; ctx.strokeStyle = '#7f1d1d'; ctx.lineWidth = 8;
        ctx.font = 'italic 900 84px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.strokeText('95', 260, 84); ctx.fillText('95', 260, 84);
      } else if (carId === 'siren') {
        ctx.fillStyle = '#ffffff'; ctx.fillRect(140, 14, 232, 132);
        ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(256, 62, 26, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#0f172a'; ctx.font = '900 32px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('POLICE', 256, 124);
      } else if (carId === 'kuning') {
        ctx.fillStyle = '#0f172a';
        ctx.beginPath(); ctx.moveTo(60, 115); ctx.lineTo(440, 55); ctx.lineTo(455, 86); ctx.lineTo(75, 135); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ffffff'; ctx.font = 'italic 900 72px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('51', 256, 94);
      } else if (carId === 'trukto') {
        ctx.fillStyle = 'rgba(120, 53, 15, 0.55)'; ctx.fillRect(145, 22, 210, 116);
        ctx.fillStyle = '#fef3c7'; ctx.font = '900 30px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('TOW', 250, 74); ctx.fillText('MATER', 250, 110);
      } else {
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath(); ctx.moveTo(70, 96); ctx.lineTo(440, 48); ctx.lineTo(440, 72); ctx.lineTo(70, 118); ctx.closePath(); ctx.fill();
      }
    });
  }

  function createPixarSmoothBodyGeo(isMater) {
    const s = new THREE.Shape();
    if (isMater) {
      s.moveTo(-0.48, 0.02); s.lineTo(0.46, 0.02);
      s.quadraticCurveTo(0.55, 0.04, 0.53, 0.17);
      s.quadraticCurveTo(0.50, 0.28, 0.30, 0.30);
      s.lineTo(0.24, 0.32);
      s.quadraticCurveTo(0.20, 0.54, 0.08, 0.57);
      s.lineTo(-0.10, 0.57);
      s.quadraticCurveTo(-0.20, 0.55, -0.22, 0.28);
      s.lineTo(-0.46, 0.28);
      s.quadraticCurveTo(-0.54, 0.26, -0.52, 0.12);
      s.quadraticCurveTo(-0.52, 0.02, -0.48, 0.02);
    } else {
      s.moveTo(-0.49, 0.02); s.lineTo(0.47, 0.02);
      s.quadraticCurveTo(0.58, 0.05, 0.54, 0.18);
      s.quadraticCurveTo(0.42, 0.27, 0.24, 0.29);
      s.quadraticCurveTo(0.11, 0.49, -0.05, 0.50);
      s.quadraticCurveTo(-0.24, 0.50, -0.38, 0.33);
      s.quadraticCurveTo(-0.52, 0.30, -0.54, 0.17);
      s.quadraticCurveTo(-0.55, 0.04, -0.49, 0.02);
    }
    const geo = new THREE.ExtrudeGeometry(s, {
      depth: 0.44, bevelEnabled: true, bevelThickness: 0.105, bevelSize: 0.082, bevelSegments: 8, curveSegments: 22
    });
    geo.translate(0, 0, -0.22); geo.rotateY(-Math.PI / 2); geo.computeVertexNormals();
    return geo;
  }

  function buildDisneyPixarCarMesh(char, isEvolved, envMap) {
    const cid = char.id || 'kilat';
    const isMater = cid === 'trukto', isPolice = cid === 'siren';
    const baseHex = isMater ? 0x9a4a24 : (isPolice ? 0x1e293b : (char.hex || char.color || 0xef4444));
    const irisHex = cid === 'kilat' ? '#0284c7' : (isMater ? '#16a34a' : (cid === 'kuning' ? '#15803d' : '#38bdf8'));
    const mood = isMater ? 'mater' : (isPolice ? 'cool' : 'happy');

    const g = new THREE.Group();
    const bodyG = new THREE.Group(); bodyG.position.y = 0.13; g.add(bodyG);

    const paintMat = new THREE.MeshStandardMaterial({ color: baseHex, roughness: isMater ? 0.65 : 0.15, metalness: isMater ? 0.16 : 0.42, envMap });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.14, metalness: 0.88, envMap });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.18, metalness: 0.85, envMap });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.72 });
    const glassSideMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.10, metalness: 0.65, envMap });

    const mainBody = new THREE.Mesh(createPixarSmoothBodyGeo(isMater), paintMat);
    mainBody.castShadow = true; mainBody.userData.skinPart = true; bodyG.add(mainBody);

    [[-0.27, 0.30], [0.27, 0.30], [-0.27, -0.30], [0.27, -0.30]].forEach(([fx, fz]) => {
      const fender = new THREE.Mesh(new THREE.SphereGeometry(0.165, 14, 12), paintMat);
      fender.scale.set(0.55, 0.88, 1.30); fender.position.set(fx, 0.14, fz); fender.userData.skinPart = true; bodyG.add(fender);
    });

    const wsTex = getPixarWindshieldTex(baseHex, irisHex, mood);
    const wsMat = new THREE.MeshStandardMaterial({ map: wsTex, roughness: 0.12, metalness: 0.10, emissive: 0xffffff, emissiveMap: wsTex, emissiveIntensity: 0.18 });
    const ws = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.22), wsMat);
    if (isMater) { ws.position.set(0, 0.46, 0.292); ws.rotation.x = -0.24; }
    else { ws.position.set(0, 0.435, 0.238); ws.rotation.x = -0.78; }
    bodyG.add(ws);

    [-0.312, 0.312].forEach(sx => {
      const sideWin = new THREE.Mesh(new THREE.PlaneGeometry(isMater ? 0.24 : 0.34, 0.14), glassSideMat);
      sideWin.position.set(sx, isMater ? 0.46 : 0.42, isMater ? -0.02 : -0.06);
      sideWin.rotation.y = sx < 0 ? -Math.PI / 2 : Math.PI / 2;
      const mirror = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 8), paintMat);
      mirror.scale.set(1.2, 0.72, 0.85); mirror.position.set(sx * 1.12, 0.35, isMater ? 0.22 : 0.18);
      const decal = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.19), new THREE.MeshBasicMaterial({ map: getPixarSideDecalTex(cid), transparent: true, alphaTest: 0.15 }));
      decal.position.set(sx * 1.055, 0.17, 0); decal.rotation.y = sx < 0 ? -Math.PI / 2 : Math.PI / 2;
      bodyG.add(sideWin, mirror, decal);
    });

    const smilePlane = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.095), new THREE.MeshBasicMaterial({ map: getPixarBumperSmileTex(baseHex, isMater) }));
    smilePlane.position.set(0, 0.095, isMater ? 0.628 : 0.635); bodyG.add(smilePlane);

    [-0.195, 0.195].forEach((lx, li) => {
      if (isMater && li === 0) {
        const emptySock = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.05, 10), darkMat);
        emptySock.rotation.x = Math.PI / 2; emptySock.position.set(lx, 0.19, 0.59); bodyG.add(emptySock);
      } else {
        const hl = new THREE.Mesh(new THREE.SphereGeometry(0.054, 12, 10), new THREE.MeshBasicMaterial({ color: 0xfef9c3 }));
        hl.scale.set(1.15, 0.85, 0.45); hl.position.set(lx, 0.19, 0.605); bodyG.add(hl);
      }
      const tl = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
      tl.scale.set(1.25, 0.68, 0.45); tl.position.set(lx, 0.19, -0.605);
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.034, 0.14, 10), chromeMat);
      pipe.rotation.x = Math.PI / 2; pipe.position.set(lx * 0.72, 0.06, -0.61);
      bodyG.add(tl, pipe);
    });

    if (isMater) {
      const eng = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.24), chromeMat); eng.position.set(0, 0.32, 0.36);
      const filter = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.06, 14), darkMat); filter.position.set(0, 0.41, 0.36);
      const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.040, 0.52, 10), chromeMat); boom.rotation.x = -0.68; boom.position.set(0, 0.46, -0.36);
      const hook = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.018, 8, 16, Math.PI * 1.4), goldMat); hook.position.set(0, 0.54, -0.56);
      bodyG.add(eng, filter, boom, hook);
    } else {
      const spMat = isEvolved ? goldMat : paintMat;
      const spW = isEvolved ? 0.72 : 0.62, spY = isEvolved ? 0.47 : 0.39;
      const spWing = new THREE.Mesh(new THREE.BoxGeometry(spW, 0.036, 0.13), spMat); spWing.position.set(0, spY, -0.50); spWing.rotation.x = 0.14;
      [-0.20, 0.20].forEach(sx => {
        const st = new THREE.Mesh(new THREE.BoxGeometry(0.030, spY - 0.24, 0.08), spMat);
        st.position.set(sx, 0.24 + (spY - 0.24) * 0.5, -0.49); bodyG.add(st);
      });
      bodyG.add(spWing);
    }

    if (isPolice) {
      const bL = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.07, 0.09), new THREE.MeshBasicMaterial({ color: 0xef4444 })); bL.position.set(-0.085, 0.61, -0.05);
      const bR = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.07, 0.09), new THREE.MeshBasicMaterial({ color: 0x3b82f6 })); bR.position.set( 0.085, 0.61, -0.05);
      bodyG.add(bL, bR);
    }

    if (isEvolved) {
      [-0.14, 0.14].forEach(bx => {
        const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.074, 0.24, 14), goldMat); jet.rotation.x = Math.PI / 2; jet.position.set(bx, 0.18, -0.64);
        const glow = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.24, 10), new THREE.MeshBasicMaterial({ color: 0x38bdf8 })); glow.rotation.x = -Math.PI / 2; glow.position.set(bx, 0.18, -0.82);
        bodyG.add(jet, glow);
      });
    }

    const rimMat = isEvolved ? goldMat : (cid === 'kilat' ? new THREE.MeshStandardMaterial({ color: 0xef4444, metalness: 0.45, roughness: 0.25 }) : chromeMat);
    const tireGeo = new THREE.CylinderGeometry(0.155, 0.155, 0.125, 22); tireGeo.rotateZ(Math.PI / 2);
    const rimGeo = new THREE.CylinderGeometry(0.092, 0.092, 0.138, 16); rimGeo.rotateZ(Math.PI / 2);
    const hubGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.146, 10); hubGeo.rotateZ(Math.PI / 2);

    const wheels = [];
    [[-0.315, 0.30], [0.315, 0.30], [-0.315, -0.30], [0.315, -0.30]].forEach(([wx, wz]) => {
      const wheel = new THREE.Mesh(tireGeo, darkMat); wheel.position.set(wx, 0.165, wz); wheel.castShadow = true;
      wheel.add(new THREE.Mesh(rimGeo, rimMat), new THREE.Mesh(hubGeo, chromeMat));
      g.add(wheel); wheels.push(wheel);
    });
    g.userData.wheels = wheels;

    if (typeof addPedestal === 'function') addPedestal(g, baseHex, 0.48);
    const dizzy = makeDizzyHelper(1.06); g.add(dizzy); g.userData.dizzyRing = dizzy;
    return g;
  }

  // =======================================================================
  // 6. SAMBUNGKAN KE createCuteCharacterMesh
  // =======================================================================
  if (typeof createCuteCharacterMesh === 'function') {
    const _prevCreatePolish = createCuteCharacterMesh;
    createCuteCharacterMesh = function (char, isEvolved = false, envMap = null) {
      let mesh;
      if (char && char.isDino) {
        mesh = buildOrganicDinoMesh(char, isEvolved, envMap);
        if (typeof upgradeCharacterRealism === 'function') mesh = upgradeCharacterRealism(mesh, char, envMap);
        if (char._overrideSkinHex !== undefined && char._overrideSkinHex !== null) applyPolishSkin(mesh, char._overrideSkinHex);
        return mesh;
      }
      if (char && char.isCar && !char.isHotWheels) {
        mesh = buildDisneyPixarCarMesh(char, isEvolved, envMap);
        if (typeof upgradeCharacterRealism === 'function') mesh = upgradeCharacterRealism(mesh, char, envMap);
        if (char._overrideSkinHex !== undefined && char._overrideSkinHex !== null) applyPolishSkin(mesh, char._overrideSkinHex);
        return mesh;
      }

      mesh = _prevCreatePolish(char, isEvolved, envMap);

      if (char && char.isNaruto) {
        upgradeNarutoHeadAndFace(mesh, char, isEvolved, envMap);
      } else if (char && char.id === 'spongebob') {
        fixSpongebobClothing360(mesh);
      } else if (char && char.isBoboiboy) {
        upgradeBoboiboyFace(mesh, char, isEvolved, envMap);
      }

      return mesh;
    };
  }
})();
