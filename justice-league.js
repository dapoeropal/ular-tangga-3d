// =========================================================================
// JUSTICE-LEAGUE.JS — 5 KARAKTER 3D ARTIKULASI PENUH (SUPERMAN, BATMAN,
// WONDER WOMAN, THE FLASH & CYBORG) + GERAK KHAS + SALIP KILAT UNIK
// =========================================================================
(function applyJusticeLeaguePack() {
  if (window.__UT3D_JUSTICE_LEAGUE_LOADED) return;
  window.__UT3D_JUSTICE_LEAGUE_LOADED = true;

  if (typeof CHARACTERS === 'undefined' || !Array.isArray(CHARACTERS)) return;

  // -----------------------------------------------------------------------
  // 1. DAFTARKAN 5 KARAKTER JUSTICE LEAGUE KE ARRAY CHARACTERS
  // -----------------------------------------------------------------------
  const JL_START_IDX = CHARACTERS.length;
  const JL_CHARS = [
    {
      id: 'jl_superman',
      defaultName: 'Superman',
      label: 'Superman (Man of Steel)',
      evoLabel: 'Solar Superman (Heat Vision)',
      emoji: '🦸',
      bg: 'bg-gradient-to-br from-blue-600 to-red-600',
      cardClass: 'bg-blue-50 border-blue-300',
      turnBorder: 'border-blue-500',
      hex: 0x1d4ed8,
      isJusticeLeague: true
    },
    {
      id: 'jl_batman',
      defaultName: 'Batman',
      label: 'Batman (Dark Knight)',
      evoLabel: 'Hellbat Armored Batman',
      emoji: '🦇',
      bg: 'bg-gradient-to-br from-slate-800 to-amber-500',
      cardClass: 'bg-slate-100 border-slate-400',
      turnBorder: 'border-slate-700',
      hex: 0x1e293b,
      isJusticeLeague: true
    },
    {
      id: 'jl_wonderwoman',
      defaultName: 'Wonder Woman',
      label: 'Wonder Woman (Amazon)',
      evoLabel: 'Golden Eagle Wonder Woman',
      emoji: '⚔️',
      bg: 'bg-gradient-to-br from-red-600 to-amber-400',
      cardClass: 'bg-rose-50 border-amber-400',
      turnBorder: 'border-amber-500',
      hex: 0xb91c1c,
      isJusticeLeague: true
    },
    {
      id: 'jl_flash',
      defaultName: 'The Flash',
      label: 'The Flash (Speedster)',
      evoLabel: 'Speed Force Flash',
      emoji: '⚡',
      bg: 'bg-gradient-to-br from-red-600 to-yellow-400',
      cardClass: 'bg-red-50 border-yellow-400',
      turnBorder: 'border-red-500',
      hex: 0xdc2626,
      isJusticeLeague: true
    },
    {
      id: 'jl_cyborg',
      defaultName: 'Cyborg',
      label: 'Cyborg (Mecha Hero)',
      evoLabel: 'Overdrive Plasma Cyborg',
      emoji: '🤖',
      bg: 'bg-gradient-to-br from-slate-600 to-cyan-500',
      cardClass: 'bg-cyan-50 border-slate-400',
      turnBorder: 'border-cyan-500',
      hex: 0x64748b,
      isJusticeLeague: true
    }
  ];

  JL_CHARS.forEach(c => {
    CHARACTERS.push(c);
    if (typeof DEFAULT_NAMES_SET !== 'undefined' && DEFAULT_NAMES_SET && typeof DEFAULT_NAMES_SET.add === 'function') {
      DEFAULT_NAMES_SET.add(c.defaultName);
    }
  });

  // -----------------------------------------------------------------------
  // 2. HELPER TEKSTUR CACHE (ANTI-BOCOR MEMORI GPU), MATERIAL & SENDI
  // -----------------------------------------------------------------------
  const texCache = {};
  function makeTex(key, w, h, drawFn) {
    if (texCache[key]) return texCache[key];
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    drawFn(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.anisotropy = 4;
    t.userData = { _keepAlive: true };
    t.needsUpdate = true;
    texCache[key] = t;
    return t;
  }

  function makeMat(hex, envMap, roughness = 0.28, metalness = 0.25, emInt = 0.09) {
    return new THREE.MeshStandardMaterial({
      color: hex,
      emissive: hex,
      emissiveIntensity: emInt,
      roughness,
      metalness,
      envMap
    });
  }

  function makeGlow(hex, intensity = 0.98) {
    return new THREE.MeshStandardMaterial({
      color: hex,
      emissive: hex,
      emissiveIntensity: intensity,
      roughness: 0.12,
      metalness: 0.14
    });
  }

  function makeTexMat(tex, envMap, roughness = 0.30, metalness = 0.12, emInt = 0.16) {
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

  function applyJlSkin(mesh, skinHex) {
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

  function makeDizzyRing(yPos = 1.64) {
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

  function createArm(opts) {
    const {
      x, y, z = 0, upperR = 0.068, lowerR = 0.058, upperLen = 0.21, lowerLen = 0.20,
      shoulderMat, upperMat, lowerMat, handMat, handR = 0.066, tagSkin = false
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
    const elbBall = new THREE.Mesh(new THREE.SphereGeometry(lowerR * 1.06, 10, 8), lowerMat || upperMat);
    const fore = new THREE.Mesh(new THREE.CylinderGeometry(lowerR * 1.02, lowerR * 0.88, lowerLen, 12), lowerMat || upperMat);
    fore.position.y = -lowerLen * 0.5;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(handR, 12, 10), handMat || lowerMat || upperMat);
    hand.position.y = -lowerLen - handR * 0.34;

    elbow.add(elbBall, fore, hand);
    shoulder.add(shCap, upper, elbow);
    return { shoulder, elbow, hand };
  }

  function createLeg(opts) {
    const {
      x, y, z = 0, thighR = 0.080, shinR = 0.070, thighLen = 0.24, shinLen = 0.23,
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
    foot.position.set(0, -shinLen - shinR * 0.24, shinR * 0.65);

    knee.add(kneeCap, shin, foot);
    hip.add(thigh, knee);
    return { hip, knee, foot };
  }

  function drawHeroEye(ctx, cx, cy, irisTop, irisBot, opts = {}) {
    const w = opts.w || 36, h = opts.h || 22;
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
    const ir = opts.irisR || h * 0.50;
    const g = ctx.createLinearGradient(0, -ir, 0, ir);
    g.addColorStop(0, irisTop); g.addColorStop(0.62, irisBot); g.addColorStop(1, '#ffffff');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 1, ir, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#09090b';
    ctx.beginPath(); ctx.arc(0, 1, ir * 0.46, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(ir * 0.34, -ir * 0.28, ir * 0.26, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#0f172a'; ctx.lineWidth = opts.lashW || 4.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-w * 0.58, 2); ctx.quadraticCurveTo(0, -h * 0.74, w * 0.58, 1); ctx.stroke();
    ctx.restore();
  }

  // -----------------------------------------------------------------------
  // 3. TEKSTUR WAJAH 512px & LOGO DADA IKONIK JUSTICE LEAGUE
  // -----------------------------------------------------------------------
  function getJlFaceTex(id, isEvo) {
    return makeTex(`jl_face_${id}_${isEvo ? 1 : 0}`, 512, 256, (ctx, W, H) => {
      const cx = 256, eyeY = 126, sep = 34;

      if (id === 'jl_superman') {
        const bg = ctx.createLinearGradient(0, 50, 0, 232);
        bg.addColorStop(0, '#fde0c4'); bg.addColorStop(1, '#e7b38b');
        ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
        // Garis rambut hitam dahi
        ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, W, 62);
        if (isEvo) {
          // Mata Laser Heat Vision Merah Menyala!
          ctx.fillStyle = '#ef4444';
          ctx.beginPath(); ctx.ellipse(cx - sep, eyeY, 19, 10, 0.08, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.ellipse(cx + sep, eyeY, 19, 10, -0.08, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fef08a';
          ctx.beginPath(); ctx.ellipse(cx - sep, eyeY, 10, 5, 0.08, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.ellipse(cx + sep, eyeY, 10, 5, -0.08, 0, Math.PI * 2); ctx.fill();
        } else {
          drawHeroEye(ctx, cx - sep, eyeY, '#0369a1', '#38bdf8', { isRight: false, w: 34, h: 21, tilt: 0.08 });
          drawHeroEye(ctx, cx + sep, eyeY, '#0369a1', '#38bdf8', { isRight: true,  w: 34, h: 21, tilt: 0.08 });
        }
        ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(cx - 52, eyeY - 17); ctx.lineTo(cx - 17, eyeY - 12); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx + 52, eyeY - 17); ctx.lineTo(cx + 17, eyeY - 12); ctx.stroke();
        // Senyum percaya diri pahlawan + lesung dagu
        ctx.strokeStyle = '#7c2d12'; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(cx - 16, 170); ctx.quadraticCurveTo(cx, 177, cx + 18, 168); ctx.stroke();
      } else if (id === 'jl_batman') {
        // Topeng Cowl Hitam penuh dengan area mulut & rahang terbuka tegas
        ctx.fillStyle = '#111827'; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#f3c6a5';
        ctx.beginPath();
        ctx.moveTo(cx - 52, 146); ctx.lineTo(cx + 52, 146);
        ctx.lineTo(cx + 42, 212); ctx.lineTo(cx, 224); ctx.lineTo(cx - 42, 212);
        ctx.closePath(); ctx.fill();
        // Mata putih tajam menyala khas Batman (biru terang saat Hellbat Evolusi!)
        const eyeCol = isEvo ? '#38bdf8' : '#ffffff';
        ctx.fillStyle = eyeCol;
        ctx.beginPath(); ctx.moveTo(cx - 54, 112); ctx.lineTo(cx - 15, 122); ctx.lineTo(cx - 20, 132); ctx.lineTo(cx - 50, 126); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(cx + 54, 112); ctx.lineTo(cx + 15, 122); ctx.lineTo(cx + 20, 132); ctx.lineTo(cx + 50, 126); ctx.closePath(); ctx.fill();
        // Mulut serius khas Dark Knight
        ctx.strokeStyle = '#5c2d16'; ctx.lineWidth = 3.8;
        ctx.beginPath(); ctx.moveTo(cx - 18, 176); ctx.lineTo(cx + 18, 176); ctx.stroke();
      } else if (id === 'jl_wonderwoman') {
        const bg = ctx.createLinearGradient(0, 50, 0, 232);
        bg.addColorStop(0, '#ffe4cc'); bg.addColorStop(1, '#f0bc96');
        ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
        // Tiara Emas V di dahi + Bintang Merah!
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.moveTo(cx - 88, 72); ctx.lineTo(cx, 54); ctx.lineTo(cx + 88, 72);
        ctx.lineTo(cx + 84, 96); ctx.lineTo(cx, 84); ctx.lineTo(cx - 84, 96);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#b45309'; ctx.lineWidth = 3; ctx.stroke();
        ctx.fillStyle = '#dc2626';
        ctx.beginPath(); ctx.arc(cx, 72, 9, 0, Math.PI * 2); ctx.fill();

        drawHeroEye(ctx, cx - sep, eyeY, '#0284c7', '#38bdf8', { isRight: false, w: 38, h: 27, tilt: 0.04, lashW: 5.2 });
        drawHeroEye(ctx, cx + sep, eyeY, '#0284c7', '#38bdf8', { isRight: true,  w: 38, h: 27, tilt: 0.04, lashW: 5.2 });
        ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(cx - 52, eyeY - 21); ctx.quadraticCurveTo(cx - 34, eyeY - 26, cx - 16, eyeY - 19); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx + 52, eyeY - 21); ctx.quadraticCurveTo(cx + 34, eyeY - 26, cx + 16, eyeY - 19); ctx.stroke();
        // Bibir merah tegas
        ctx.fillStyle = '#e11d48';
        ctx.beginPath(); ctx.ellipse(cx, 170, 15, 6.5, 0, 0, Math.PI * 2); ctx.fill();
      } else if (id === 'jl_flash') {
        // Cowl merah kilat dengan dagu terbuka & tali dagu merah!
        ctx.fillStyle = '#dc2626'; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#fde0c4';
        ctx.beginPath();
        ctx.moveTo(cx - 48, 144); ctx.lineTo(cx + 48, 144);
        ctx.lineTo(cx + 38, 204); ctx.lineTo(cx, 214); ctx.lineTo(cx - 38, 204);
        ctx.closePath(); ctx.fill();
        // Pelindung hidung V & mata putih/petir menyala
        if (isEvo) {
          ctx.fillStyle = '#facc15';
          ctx.beginPath(); ctx.moveTo(cx - 54, 114); ctx.lineTo(cx - 16, 120); ctx.lineTo(cx - 20, 132); ctx.lineTo(cx - 50, 128); ctx.closePath(); ctx.fill();
          ctx.beginPath(); ctx.moveTo(cx + 54, 114); ctx.lineTo(cx + 16, 120); ctx.lineTo(cx + 20, 132); ctx.lineTo(cx + 50, 128); ctx.closePath(); ctx.fill();
        } else {
          drawHeroEye(ctx, cx - sep, eyeY, '#0284c7', '#38bdf8', { isRight: false, w: 34, h: 20, tilt: 0.08 });
          drawHeroEye(ctx, cx + sep, eyeY, '#0284c7', '#38bdf8', { isRight: true,  w: 34, h: 20, tilt: 0.08 });
        }
        // Garis kilat emas tipis di dahi topeng
        ctx.strokeStyle = '#facc15'; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.moveTo(cx - 64, 88); ctx.lineTo(cx, 96); ctx.lineTo(cx + 64, 88); ctx.stroke();
        ctx.strokeStyle = '#7c2d12'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(cx - 16, 170); ctx.quadraticCurveTo(cx, 178, cx + 18, 168); ctx.stroke();
      } else {
        // CYBORG: Setengah Kulit Manusia (kiri) + Setengah Pelat Krom Baja & Mata Optik Merah (kanan)!
        ctx.fillStyle = '#8d5524'; ctx.fillRect(0, 0, W, H);
        // Sisi kiri manusia
        drawHeroEye(ctx, cx - sep, eyeY, '#451a03', '#92400e', { isRight: false, w: 34, h: 22, tilt: 0.06 });
        ctx.strokeStyle = '#1e1b18'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(cx - 52, eyeY - 18); ctx.lineTo(cx - 16, eyeY - 14); ctx.stroke();
        // Pelat Logam Krom menutupi sisi kanan wajah + atas kepala + rahang!
        const mg = ctx.createLinearGradient(cx, 40, cx + 120, 220);
        mg.addColorStop(0, '#f1f5f9'); mg.addColorStop(0.5, '#94a3b8'); mg.addColorStop(1, '#475569');
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.moveTo(cx - 6, 0); ctx.lineTo(W, 0); ctx.lineTo(W, H);
        ctx.lineTo(cx + 8, H); ctx.lineTo(cx + 4, 152); ctx.lineTo(cx - 12, 134); ctx.lineTo(cx - 6, 68);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 5; ctx.stroke();
        // Soket & Mata Optik Merah Infrared Menyala!
        ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(cx + sep, eyeY, 21, 0, Math.PI * 2); ctx.fill();
        const og = ctx.createRadialGradient(cx + sep, eyeY, 2, cx + sep, eyeY, 17);
        og.addColorStop(0, '#fef08a'); og.addColorStop(0.45, '#ef4444'); og.addColorStop(1, '#7f1d1d');
        ctx.fillStyle = og; ctx.beginPath(); ctx.arc(cx + sep, eyeY, 15, 0, Math.PI * 2); ctx.fill();
        // Mulut tegas
        ctx.strokeStyle = '#3b1d0c'; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.moveTo(cx - 20, 172); ctx.lineTo(cx + 16, 172); ctx.stroke();
      }
    });
  }

  function getJlChestTex(id) {
    return makeTex(`jl_chest_${id}`, 256, 256, (ctx, w, h) => {
      if (id === 'jl_superman') {
        ctx.fillStyle = '#1d4ed8'; ctx.fillRect(0, 0, w, h);
        // Garis otot dada halus
        ctx.strokeStyle = 'rgba(15,23,42,0.22)'; ctx.lineWidth = 4;
        ctx.strokeRect(10, 155, 108, 22); ctx.strokeRect(138, 155, 108, 22);
        // Perisai Berlian Kuning-Merah berhuruf "S" Ikonik Superman!
        ctx.beginPath();
        ctx.moveTo(92, 54); ctx.lineTo(164, 54); ctx.lineTo(186, 86); ctx.lineTo(128, 148); ctx.lineTo(70, 86);
        ctx.closePath();
        ctx.fillStyle = '#facc15'; ctx.fill();
        ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 9; ctx.stroke();
        ctx.fillStyle = '#dc2626'; ctx.font = '900 70px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('S', 128, 96);
      } else if (id === 'jl_batman') {
        ctx.fillStyle = '#334155'; ctx.fillRect(0, 0, w, h);
        // Panel armor pelat dada abu-abu gelap
        ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 5;
        ctx.strokeRect(38, 44, 180, 96); ctx.strokeRect(62, 148, 132, 66);
        // Oval Kuning + Siluet Kelelawar Hitam Batman!
        ctx.fillStyle = '#facc15';
        ctx.beginPath(); ctx.ellipse(128, 92, 54, 30, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#09090b'; ctx.lineWidth = 4; ctx.stroke();
        ctx.fillStyle = '#09090b';
        ctx.beginPath();
        ctx.moveTo(128, 72); ctx.lineTo(136, 80); ctx.lineTo(154, 72); ctx.lineTo(174, 88);
        ctx.lineTo(152, 100); ctx.lineTo(138, 98); ctx.lineTo(128, 114);
        ctx.lineTo(118, 98); ctx.lineTo(104, 100); ctx.lineTo(82, 88);
        ctx.lineTo(102, 72); ctx.lineTo(120, 80); ctx.closePath(); ctx.fill();
      } else if (id === 'jl_wonderwoman') {
        ctx.fillStyle = '#b91c1c'; ctx.fillRect(0, 0, w, h);
        // Lambang W Elang Emas di dada Wonder Woman!
        ctx.strokeStyle = '#facc15'; ctx.lineWidth = 12; ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(56, 70); ctx.lineTo(96, 110); ctx.lineTo(128, 86); ctx.lineTo(160, 110); ctx.lineTo(200, 70);
        ctx.stroke();
        ctx.lineWidth = 7;
        ctx.beginPath(); ctx.moveTo(76, 102); ctx.lineTo(128, 134); ctx.lineTo(180, 102); ctx.stroke();
        // Sabuk V Emas
        ctx.fillStyle = '#facc15';
        ctx.beginPath(); ctx.moveTo(20, 184); ctx.lineTo(128, 224); ctx.lineTo(236, 184); ctx.lineTo(236, 210); ctx.lineTo(128, 250); ctx.lineTo(20, 210); ctx.closePath(); ctx.fill();
      } else if (id === 'jl_flash') {
        ctx.fillStyle = '#dc2626'; ctx.fillRect(0, 0, w, h);
        // Garis kilat emas sabuk
        ctx.strokeStyle = '#facc15'; ctx.lineWidth = 10;
        ctx.beginPath(); ctx.moveTo(20, 190); ctx.lineTo(128, 218); ctx.lineTo(236, 190); ctx.stroke();
        // Lingkaran Putih + Petir Emas The Flash!
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(128, 96, 40, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#facc15'; ctx.lineWidth = 6; ctx.stroke();
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.moveTo(140, 50); ctx.lineTo(106, 100); ctx.lineTo(126, 100);
        ctx.lineTo(112, 146); ctx.lineTo(152, 92); ctx.lineTo(130, 92);
        ctx.closePath(); ctx.fill();
      } else {
        // Cyborg Pelat Dada Titanium + Sirkuit Cahaya Biru-Merah
        const g = ctx.createLinearGradient(0, 0, w, h);
        g.addColorStop(0, '#cbd5e1'); g.addColorStop(0.5, '#64748b'); g.addColorStop(1, '#1e293b');
        ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 6; ctx.strokeRect(18, 18, w - 36, h - 36);
        ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(32, 86); ctx.lineTo(96, 98); ctx.moveTo(224, 86); ctx.lineTo(160, 98); ctx.stroke();
        ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(128, 100, 32, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(128, 100, 19, 0, Math.PI * 2); ctx.fill();
      }
    });
  }

  // -----------------------------------------------------------------------
  // 4. BUILDER 3D 5 KARAKTER JUSTICE LEAGUE
  // -----------------------------------------------------------------------
  function buildJusticeLeagueHero(char, isEvolved, envMap) {
    const id = char.id;
    const isCyborg = id === 'jl_cyborg';
    const isWW = id === 'jl_wonderwoman';
    const sc = isCyborg ? 1.08 : (isWW ? 0.96 : 1.0);

    const g = new THREE.Group();
    const bodyPivot = new THREE.Group();
    g.add(bodyPivot);

    const goldMat = makeMat(0xfacc15, envMap, 0.18, 0.80, 0.12);
    const silverMat = makeMat(0xdbeafe, envMap, 0.16, 0.86, 0.08);
    const darkMat = makeMat(0x111827, envMap, 0.40, 0.35, 0.03);
    const skinMat = makeMat(isCyborg ? 0x8d5524 : (isWW ? 0xfce0c8 : 0xfcd5b5), envMap, 0.42, 0.05, 0.06);
    const redGlow = makeGlow(0xef4444, 0.98);
    const blueGlow = makeGlow(0x38bdf8, 0.98);
    const goldGlow = makeGlow(0xfacc15, 0.96);

    let thighMat, shinMat, bootMat, armUpMat, armLowMat, handMat, pelvisMat;
    if (id === 'jl_superman') {
      const supBlue = makeMat(0x1d4ed8, envMap, 0.28, 0.20, 0.10);
      const supRed = makeMat(0xdc2626, envMap, 0.26, 0.22, 0.10);
      pelvisMat = supRed; thighMat = supBlue; shinMat = supRed; bootMat = supRed;
      armUpMat = supBlue; armLowMat = supBlue; handMat = skinMat;
    } else if (id === 'jl_batman') {
      const batGrey = makeMat(0x334155, envMap, 0.34, 0.38, 0.06);
      pelvisMat = darkMat; thighMat = batGrey; shinMat = darkMat; bootMat = darkMat;
      armUpMat = batGrey; armLowMat = darkMat; handMat = darkMat;
    } else if (id === 'jl_wonderwoman') {
      const wwBlue = makeMat(0x1e3a8a, envMap, 0.34, 0.18, 0.08);
      const wwRed = makeMat(0xb91c1c, envMap, 0.24, 0.35, 0.10);
      pelvisMat = wwBlue; thighMat = skinMat; shinMat = wwRed; bootMat = wwRed;
      armUpMat = skinMat; armLowMat = silverMat; handMat = skinMat;
    } else if (id === 'jl_flash') {
      const flRed = makeMat(0xdc2626, envMap, 0.20, 0.38, 0.12);
      pelvisMat = flRed; thighMat = flRed; shinMat = goldMat; bootMat = goldMat;
      armUpMat = flRed; armLowMat = flRed; handMat = flRed;
    } else {
      const metalGrey = makeMat(0x94a3b8, envMap, 0.18, 0.84, 0.08);
      pelvisMat = darkMat; thighMat = metalGrey; shinMat = darkMat; bootMat = metalGrey;
      armUpMat = metalGrey; armLowMat = darkMat; handMat = metalGrey;
    }

    const chestMat = makeTexMat(getJlChestTex(id), envMap, isCyborg ? 0.20 : 0.28, isCyborg ? 0.65 : 0.20, 0.16);

    // 1. Kaki 2-Sendi Atletis
    const legL = createLeg({ x: -0.12 * sc, y: 0.52 * sc, thighR: (isWW ? 0.072 : 0.082) * sc, shinR: (isWW ? 0.062 : 0.072) * sc, thighLen: 0.24 * sc, shinLen: 0.23 * sc, thighMat, shinMat, bootMat, tagSkin: id === 'jl_superman' || id === 'jl_flash' });
    const legR = createLeg({ x:  0.12 * sc, y: 0.52 * sc, thighR: (isWW ? 0.072 : 0.082) * sc, shinR: (isWW ? 0.062 : 0.072) * sc, thighLen: 0.24 * sc, shinLen: 0.23 * sc, thighMat, shinMat, bootMat, tagSkin: id === 'jl_superman' || id === 'jl_flash' });
    bodyPivot.add(legL.hip, legR.hip);

    // 2. Torso Terpahat
    const torsoPivot = new THREE.Group();
    torsoPivot.position.y = 0.52 * sc;
    bodyPivot.add(torsoPivot);

    const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.175 * sc, 0.16 * sc, 0.14 * sc, 16), pelvisMat);
    const chest = new THREE.Mesh(new THREE.CylinderGeometry((isWW ? 0.215 : 0.252) * sc, 0.17 * sc, 0.39 * sc, 22), chestMat);
    chest.scale.set(1.08, 1.0, 0.80); chest.position.y = 0.25 * sc; chest.rotation.y = -Math.PI / 2;
    torsoPivot.add(pelvis, chest);

    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.186 * sc, 0.186 * sc, 0.068 * sc, 18), isCyborg ? darkMat : goldMat);
    belt.scale.set(1.04, 1, 0.84); belt.position.y = 0.06 * sc;
    torsoPivot.add(belt);

    // 3. Lengan 2-Sendi
    const armL = createArm({ x: -(isWW ? 0.25 : 0.29) * sc, y: 0.37 * sc, upperR: (isWW ? 0.056 : 0.070) * sc, lowerR: (isWW ? 0.050 : 0.062) * sc, upperLen: 0.21 * sc, lowerLen: 0.20 * sc, shoulderMat: isCyborg ? silverMat : armUpMat, upperMat: armUpMat, lowerMat: armLowMat, handMat, handR: (isWW ? 0.056 : 0.066) * sc });
    const armR = createArm({ x:  (isWW ? 0.25 : 0.29) * sc, y: 0.37 * sc, upperR: (isWW ? 0.056 : 0.070) * sc, lowerR: (isWW ? 0.050 : 0.062) * sc, upperLen: 0.21 * sc, lowerLen: 0.20 * sc, shoulderMat: isCyborg ? silverMat : armUpMat, upperMat: armUpMat, lowerMat: armLowMat, handMat, handR: (isWW ? 0.056 : 0.066) * sc });
    torsoPivot.add(armL.shoulder, armR.shoulder);

    // 4. Kepala & Wajah 512px
    const headPivot = new THREE.Group();
    headPivot.position.y = 0.58 * sc;
    torsoPivot.add(headPivot);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.072 * sc, 0.088 * sc, 0.12 * sc, 12), id === 'jl_batman' ? darkMat : (id === 'jl_flash' ? thighMat : skinMat));
    neck.position.y = -0.14 * sc;
    const faceMat = makeTexMat(getJlFaceTex(id, isEvolved), envMap, isCyborg ? 0.24 : 0.34, isCyborg ? 0.42 : 0.06, 0.16);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.202 * sc, 28, 22), faceMat);
    skull.scale.set(0.95, 1.06, 0.98); skull.rotation.y = -Math.PI / 2;
    headPivot.add(neck, skull);

    // 5. Detail & Aksesori Ikonik Masing-masing Karakter!
    let capeTop = null, capeBot = null, wingL = null, wingR = null, speedAura = null, laserEyes = null;

    if (id === 'jl_superman') {
      // Rambut klimis + jambul lengkung S-curl ikonik Superman!
      const hairBack = new THREE.Mesh(new THREE.SphereGeometry(0.212, 18, 12, Math.PI * 0.85, Math.PI * 1.30, Math.PI * 0.10, Math.PI * 0.65), darkMat);
      const sCurl = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.015, 8, 14, Math.PI * 1.45), darkMat);
      sCurl.position.set(-0.02, 0.125, 0.205); sCurl.rotation.z = 0.7;
      headPivot.add(hairBack, sCurl);

      // Jubah Merah 2-segmen lebar!
      const capeMat = makeMat(0xdc2626, envMap, 0.46, 0.08, 0.12); capeMat.side = THREE.DoubleSide;
      capeTop = new THREE.Group(); capeTop.position.set(0, 0.42, -0.18);
      const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 0.03), capeMat); c1.position.set(0, -0.22, -0.04);
      capeBot = new THREE.Group(); capeBot.position.set(0, -0.44, -0.04);
      const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.42, 0.025), capeMat); c2.position.y = -0.21;
      capeBot.add(c2); capeTop.add(c1, capeBot); torsoPivot.add(capeTop);

      if (isEvolved) {
        // Sinar mata Heat Vision pendek berkilau + cincin aura Solar!
        laserEyes = new THREE.Group();
        [-0.06, 0.06].forEach(lx => {
          const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.022, 0.42, 8), redGlow);
          beam.rotation.x = Math.PI / 2; beam.position.set(lx, 0.005, 0.40);
          laserEyes.add(beam);
        });
        headPivot.add(laserEyes);
      }
    } else if (id === 'jl_batman') {
      // 2 Telinga Kelelawar Runcing di Topeng Cowl!
      [-0.145, 0.145].forEach(ex => {
        const batEar = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.26, 6), darkMat);
        batEar.position.set(ex, 0.22, 0.01); batEar.rotation.z = ex < 0 ? 0.06 : -0.06;
        headPivot.add(batEar);
      });
      // Kantong-kantong Sabuk Utilitas Emas 3D!
      for (let k = -2; k <= 2; k++) {
        const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.065, 0.045), goldMat);
        pouch.position.set(k * 0.072, 0.06, 0.175);
        torsoPivot.add(pouch);
      }
      // Sirip tajam pada sarung tangan + Batarang di tangan kanan!
      [armL, armR].forEach((ar, idx) => {
        const s = idx === 0 ? -1 : 1;
        for (let f = 0; f < 3; f++) {
          const fin = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.07, 4), darkMat);
          fin.position.set(s * 0.065, -0.05 - f * 0.05, -0.04); fin.rotation.z = s * -1.1;
          ar.elbow.add(fin);
        }
      });
      const batarang = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.02, 0.08), isEvolved ? goldGlow : darkMat);
      batarang.position.set(0.03, -0.22, 0.14); batarang.rotation.y = 0.4;
      armR.elbow.add(batarang);

      // Jubah Hitam 2-segmen lebar
      const capeMat = makeMat(0x0f172a, envMap, 0.50, 0.14, 0.04); capeMat.side = THREE.DoubleSide;
      capeTop = new THREE.Group(); capeTop.position.set(0, 0.42, -0.18);
      const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.44, 0.03), capeMat); c1.position.set(0, -0.22, -0.04);
      capeBot = new THREE.Group(); capeBot.position.set(0, -0.44, -0.04);
      const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.42, 0.025), capeMat); c2.position.y = -0.21;
      capeBot.add(c2); capeTop.add(c1, capeBot); torsoPivot.add(capeTop);

      if (isEvolved) {
        // Hellbat Sayap Kelelawar Mekanis + Bahu Armor Berat!
        const bWingMat = makeMat(0x1e293b, envMap, 0.25, 0.72, 0.08);
        wingL = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.78, 4), bWingMat);
        wingL.scale.set(0.22, 1.0, 1.25); wingL.position.set(-0.34, 0.36, -0.22); wingL.rotation.z = 0.85;
        wingR = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.78, 4), bWingMat);
        wingR.scale.set(0.22, 1.0, 1.25); wingR.position.set( 0.34, 0.36, -0.22); wingR.rotation.z = -0.85;
        torsoPivot.add(wingL, wingR);
      }
    } else if (id === 'jl_wonderwoman') {
      // Rok Tempur Amazon Biru + Rambut Hitam Panjang Mengalir di Belakang!
      const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.25, 0.22, 14), makeMat(0x1e3a8a, envMap, 0.34, 0.16, 0.08));
      skirt.position.y = -0.03; torsoPivot.add(skirt);
      const hairBack = new THREE.Mesh(new THREE.SphereGeometry(0.22, 18, 14, Math.PI * 0.84, Math.PI * 1.32, Math.PI * 0.12, Math.PI * 0.78), darkMat);
      const hairFlow = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.44, 12), darkMat);
      hairFlow.position.set(0, -0.18, -0.15); hairFlow.rotation.x = 0.25;
      headPivot.add(hairBack, hairFlow);

      // Perisai Emas Amazon di Lengan Kiri + Laso Kebenaran Emas Menyala di Pinggang!
      const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.042, 24), [goldMat, makeMat(0x991b1b, envMap, 0.22, 0.55, 0.12), goldMat]);
      shield.rotation.z = Math.PI / 2; shield.position.set(-0.10, -0.12, 0.04);
      const shStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), goldGlow); shStar.position.set(-0.125, -0.12, 0.04);
      armL.elbow.add(shield, shStar);

      const lasso = new THREE.Mesh(new THREE.TorusGeometry(0.10, 0.022, 8, 20), goldGlow);
      lasso.position.set(0.20, 0.02, 0.08); lasso.rotation.y = Math.PI / 3;
      torsoPivot.add(lasso);

      // Pedang Godkiller di Tangan Kanan + Sayap Golden Eagle saat Evolusi!
      const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.16, 8), goldMat);
      hilt.rotation.x = Math.PI / 2; hilt.position.set(0, -0.22, 0.06);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.07, 0.56), isEvolved ? goldGlow : silverMat);
      blade.position.set(0, -0.22, 0.36);
      armR.elbow.add(hilt, blade);

      if (isEvolved) {
        wingL = new THREE.Mesh(new THREE.ConeGeometry(0.20, 0.88, 5), goldMat);
        wingL.scale.set(0.22, 1.0, 1.25); wingL.position.set(-0.36, 0.38, -0.18); wingL.rotation.z = 0.82;
        wingR = new THREE.Mesh(new THREE.ConeGeometry(0.20, 0.88, 5), goldMat);
        wingR.scale.set(0.22, 1.0, 1.25); wingR.position.set( 0.36, 0.38, -0.18); wingR.rotation.z = -0.82;
        torsoPivot.add(wingL, wingR);
      }
    } else if (id === 'jl_flash') {
      // 2 Sayap Petir Emas Ikonik di Kedua Sisi Helm Flash!
      [-1, 1].forEach(s => {
        const earDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.03, 12), goldMat);
        earDisc.rotation.z = Math.PI / 2; earDisc.position.set(s * 0.205, 0.01, -0.01);
        const boltWing = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.24, 4), goldGlow);
        boltWing.position.set(s * 0.23, 0.07, -0.08);
        boltWing.rotation.set(-0.85, 0, s * -0.25);
        headPivot.add(earDisc, boltWing);
      });
      if (isEvolved) {
        speedAura = new THREE.Group();
        for (let r = 0; r < 2; r++) {
          const ring = new THREE.Mesh(new THREE.TorusGeometry(0.36 + r * 0.08, 0.018, 6, 22), r === 0 ? goldGlow : blueGlow);
          ring.rotation.set(r === 0 ? 1.1 : -1.1, r * 0.6, 0);
          ring.position.y = 0.24;
          speedAura.add(ring);
        }
        torsoPivot.add(speedAura);
      }
    } else {
      // CYBORG: Pelat Bahu Baja Berat + Reaktor Dada Menyala + Meriam Plasma White Noise!
      const reactor = new THREE.Mesh(new THREE.OctahedronGeometry(0.072, 0), redGlow);
      reactor.position.set(0, 0.29 * sc, 0.21 * sc);
      torsoPivot.add(reactor);

      // Meriam Sonik Plasma Raksasa di Lengan Kanan Cyborg!
      const cannonBody = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.112, 0.42, 14), silverMat);
      cannonBody.rotation.x = Math.PI / 2; cannonBody.position.set(0.02, -0.18, 0.18);
      const cannonMuz = new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.074, 0.08, 12), isEvolved ? redGlow : blueGlow);
      cannonMuz.rotation.x = Math.PI / 2; cannonMuz.position.set(0.02, -0.18, 0.40);
      const cannonRing = new THREE.Mesh(new THREE.TorusGeometry(0.102, 0.022, 8, 16), blueGlow);
      cannonRing.position.set(0.02, -0.18, 0.30);
      armR.elbow.add(cannonBody, cannonMuz, cannonRing);

      if (isEvolved) {
        // Jetpack Thruster Kembar di Punggung Cyborg Overdrive!
        [-0.14, 0.14].forEach(jx => {
          const thr = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.092, 0.34, 12), silverMat);
          thr.position.set(jx, 0.30, -0.24);
          const fl = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.22, 8), blueGlow);
          fl.rotation.x = Math.PI; fl.position.set(jx, 0.06, -0.24);
          torsoPivot.add(thr, fl);
        });
      }
    }

    if (typeof addPedestal === 'function') addPedestal(g, char.hex || 0x1d4ed8, 0.44);
    const dz = makeDizzyRing(1.66); g.add(dz); g.userData.dizzyRing = dz;

    // Dummy legL/legR utk kompatibilitas fx-gameplay.js + flag _isHeroUpgrade agar tidak hop catur di acrobatic-moves.js!
    g.userData.legL = new THREE.Object3D();
    g.userData.legR = new THREE.Object3D();
    g.userData._isHeroUpgrade = true;
    g.userData._isJusticeLeague = true;
    g.userData._jlId = id;
    g.userData._rig = {
      bodyPivot, torsoPivot, headPivot,
      armL, armR, legL, legR,
      capeTop, capeBot, wingL, wingR, speedAura, laserEyes
    };
    return g;
  }

  // -----------------------------------------------------------------------
  // 5. HOOKS KE GAME: PICKER, PRESET, SKILL, DUEL, & SALIP KILAT UNIK
  // -----------------------------------------------------------------------
  if (typeof createCuteCharacterMesh === 'function') {
    const _prevCreateJL = createCuteCharacterMesh;
    createCuteCharacterMesh = function (char, isEvolved = false, envMap = null) {
      if (char && char.isJusticeLeague) {
        const useEnv = envMap || window.charEnvMap || null;
        const mesh = buildJusticeLeagueHero(char, isEvolved, useEnv);
        mesh.traverse(o => { if (o.isMesh) o.castShadow = true; });
        if (char._overrideSkinHex !== undefined && char._overrideSkinHex !== null) {
          applyJlSkin(mesh, char._overrideSkinHex);
        }
        return mesh;
      }
      return _prevCreateJL(char, isEvolved, envMap);
    };
  }

  if (typeof getCharCategories === 'function') {
    const _prevCatsJL = getCharCategories;
    getCharCategories = function () {
      const list = _prevCatsJL();
      if (!list.some(c => c.id === 'justice')) {
        list.unshift({ id: 'justice', label: '🦸 Justice', start: JL_START_IDX, end: JL_START_IDX + 4 });
      }
      return list;
    };
  }

  if (typeof getCharSkillDesc === 'function') {
    const _prevSkillJL = getCharSkillDesc;
    getCharSkillDesc = function (char) {
      if (char && char.isJusticeLeague) {
        if (char.id === 'jl_superman')    return '🦸 Jalan: Terbang Horizontal Supersonik • Battle: HEAT VISION & SOLAR PUNCH!';
        if (char.id === 'jl_batman')      return '🦇 Jalan: Lari Taktis & Bat-Glide • Battle: BATARANG STORM & SHADOW KICK!';
        if (char.id === 'jl_wonderwoman') return '⚔️ Jalan: Langkah Amazon + Perisai • Battle: LASSO OF TRUTH & GODKILLER!';
        if (char.id === 'jl_flash')       return '⚡ Jalan: Lari Speedster Kilat Petir • Battle: SPEED FORCE VORTEX!';
        return '🤖 Jalan: Langkah Mecha + Meriam Plasma • Battle: WHITE NOISE SONIC CANNON!';
      }
      return _prevSkillJL(char);
    };
  }

  if (typeof getDuelProfile === 'function') {
    const _prevDuelJL = getDuelProfile;
    getDuelProfile = function (char) {
      if (char && char.isJusticeLeague) {
        if (char.id === 'jl_superman')    return { type: 'beam',      name: 'HEAT VISION & SOLAR PUNCH!! 🦸', color: 0xef4444, grad: 'from-blue-600 via-red-600 to-amber-400',  shake: 0.34 };
        if (char.id === 'jl_batman')      return { type: 'shield',    name: 'BATARANG NIGHTMARE!! 🦇',       color: 0xfacc15, grad: 'from-slate-900 via-slate-700 to-amber-400', shake: 0.28 };
        if (char.id === 'jl_wonderwoman') return { type: 'slash',     name: 'LASSO OF TRUTH!! ⚔️',           color: 0xfacc15, grad: 'from-red-700 via-amber-500 to-blue-700',  shake: 0.30 };
        if (char.id === 'jl_flash')       return { type: 'lightning', name: 'SPEED FORCE VORTEX!! ⚡',       color: 0xfacc15, grad: 'from-red-600 via-orange-500 to-yellow-300', shake: 0.32 };
        return                                   { type: 'beam',      name: 'WHITE NOISE SONIC CANNON!! 🤖', color: 0x38bdf8, grad: 'from-slate-700 via-cyan-500 to-red-500',  shake: 0.34 };
      }
      return _prevDuelJL(char);
    };
  }

  // Salip Kilat Unik Khusus 5 Karakter Justice League!
  if (typeof animateQuickOvertakeClash === 'function') {
    const _prevOvertakeJL = animateQuickOvertakeClash;
    animateQuickOvertakeClash = function (attacker, victim) {
      if (!attacker || !attacker.char || !attacker.char.isJusticeLeague) {
        return _prevOvertakeJL(attacker, victim);
      }
      return new Promise(resolve => {
        try {
          const id = attacker.char.id;
          const prof = getDuelProfile(attacker.char);
          const attBase = attacker.mesh.position.clone();
          const vicBase = victim.mesh.position.clone();
          const attScale = attacker.evoLevel >= 2 ? 1.24 : (attacker.evoLevel === 1 ? 1.15 : 1.0);
          const vicScale = victim.evoLevel >= 2 ? 1.24 : (victim.evoLevel === 1 ? 1.15 : 1.0);
          const dir = new THREE.Vector3().subVectors(vicBase, attBase); dir.y = 0;
          if (dir.lengthSq() < 0.001) dir.set(0, 0, 1); else dir.normalize();
          const right = new THREE.Vector3(dir.z, 0, -dir.x).normalize();
          const attYaw = Math.atan2(dir.x, dir.z);
          const vicYaw = Math.atan2(-dir.x, -dir.z);
          const midPt = new THREE.Vector3().addVectors(attBase, vicBase).multiplyScalar(0.5);

          attacker.mesh.rotation.order = 'YXZ'; victim.mesh.rotation.order = 'YXZ';
          attacker.mesh.rotation.set(0, attYaw, 0); victim.mesh.rotation.set(0, vicYaw, 0);

          showActionBanner(`⚡ SALIP JUSTICE LEAGUE! ${attacker.name}: ${prof.name}`, `Menyalip ${victim.name} dengan jurus ikonik! 🔥`, prof.grad);
          updateHUD(`⚡ ${attacker.name} menyalip ${victim.name}!`);
          if (autoCamera) focusCameraOn(midPt, new THREE.Vector3(0, 6.0, 7.0));

          if (typeof sfx !== 'undefined') {
            if (id === 'jl_flash') sfx.playThunder();
            else if (id === 'jl_cyborg' || id === 'jl_superman') sfx.playRepulsor();
            else sfx.playChargeUp();
          }

          const dizzyRing = victim.mesh.userData.dizzyRing;
          const duration = 1220;
          let startTime = null, midHit = false, lastFx = 0;

          function step(now) {
            if (startTime === null) startTime = now;
            const t = Math.max(0, Math.min(1, (now - startTime) / duration));
            const env = Math.sin(t * Math.PI);

            if (id === 'jl_flash') {
              // The Flash berlari memutari lawan 3 putaran super cepat dengan kilat!
              const ang = t * Math.PI * 6;
              const rad = 1.05 * env;
              attacker.mesh.position.set(vicBase.x + Math.cos(ang) * rad, vicBase.y + 0.08, vicBase.z + Math.sin(ang) * rad);
              attacker.mesh.rotation.set(0.35 * env, -ang, 0);
              if (now - lastFx > 26) {
                lastFx = now;
                spawnMoveTrail(attacker.mesh.position.clone().add(new THREE.Vector3(0, 0.5, 0)), dir.clone().negate(), 'thunder');
              }
              if (t > 0.45 && !midHit) {
                midHit = true; if (dizzyRing) dizzyRing.visible = true;
                spawnShockwaveRing(vicBase, 0xfacc15, 3.2, 0.48);
                if (typeof sfx !== 'undefined') sfx.playShockwave();
              }
              victim.mesh.rotation.y = vicYaw + t * Math.PI * 6;
            } else if (id === 'jl_superman') {
              // Superman melesat supersonik melintasi atas kepala lawan!
              attacker.mesh.position.lerpVectors(attBase, vicBase.clone().addScaledVector(dir, 0.55), env);
              attacker.mesh.position.y = Math.max(attBase.y, vicBase.y) + env * 2.1;
              attacker.mesh.rotation.set(0.85 * env, attYaw, t * Math.PI * 2);
              if (now - lastFx > 30) {
                lastFx = now;
                spawnMoveTrail(attacker.mesh.position.clone(), dir.clone().negate(), 'fire');
              }
              if (t > 0.46 && !midHit) {
                midHit = true; if (dizzyRing) dizzyRing.visible = true;
                spawnShockwaveRing(vicBase, 0xef4444, 3.4, 0.50);
                if (typeof sfx !== 'undefined') sfx.playHulkSmash();
              }
              if (t > 0.46) {
                const vp = (t - 0.46) / 0.54;
                victim.mesh.position.set(vicBase.x, vicBase.y + Math.sin(vp * Math.PI) * 0.85, vicBase.z);
                victim.mesh.rotation.y = vicYaw + vp * Math.PI * 4;
              }
            } else {
              // Batman, Wonder Woman & Cyborg: Lunge + Energi Ring/Plasma!
              attacker.mesh.position.lerpVectors(attBase, midPt, env);
              attacker.mesh.position.y = Math.max(attBase.y, vicBase.y) + env * (id === 'jl_cyborg' ? 0.5 : 1.35);
              attacker.mesh.rotation.set(id === 'jl_batman' ? (t * Math.PI * 2) : (0.28 * env), attYaw, 0);
              if (t > 0.44 && !midHit) {
                midHit = true; if (dizzyRing) dizzyRing.visible = true;
                spawnShockwaveRing(vicBase, prof.color, 3.2, 0.48);
                spawnBurstParticles(vicBase, id === 'jl_cyborg' ? 'ladder' : 'dust', 22);
                if (typeof sfx !== 'undefined') sfx.playShockwave();
              }
              if (t > 0.44) {
                const vp = (t - 0.44) / 0.56;
                const push = Math.sin(vp * Math.PI);
                victim.mesh.position.set(vicBase.x + right.x * push * 0.65, vicBase.y + push * 0.75, vicBase.z + right.z * push * 0.65);
                victim.mesh.rotation.y = vicYaw + vp * Math.PI * 3;
              }
            }
            if (dizzyRing && dizzyRing.visible) dizzyRing.rotation.y += 0.38;
            if (t < 1) requestAnimationFrame(step);
            else {
              attacker.mesh.position.copy(attBase); attacker.mesh.rotation.set(0, attYaw, 0); attacker.mesh.scale.setScalar(attScale);
              victim.mesh.position.copy(vicBase); victim.mesh.rotation.set(0, 0, 0); victim.mesh.scale.setScalar(vicScale);
              if (dizzyRing) dizzyRing.visible = false;
              resolve();
            }
          }
          requestAnimationFrame(step);
        } catch (e) { resolve(); }
      });
    };
  }

  // Tambah Tombol Preset Cepat "🦸 Justice League" di Tab Pemain
  function injectJlPresetButton() {
    if (document.getElementById('btn-preset-justice')) return;
    const avBtn = document.getElementById('btn-preset-avengers') || document.getElementById('btn-preset-cars');
    if (!avBtn || !avBtn.parentElement) return;
    const btn = document.createElement('button');
    btn.id = 'btn-preset-justice';
    btn.type = 'button';
    btn.className = avBtn.className;
    btn.textContent = '🦸 Justice League';
    btn.onclick = () => {
      if (typeof sfx !== 'undefined') sfx.playClick();
      if (typeof applyCharacterPreset === 'function') applyCharacterPreset(JL_START_IDX);
      if (typeof showToast === 'function') showToast('Karakter: 🦸 5 Pahlawan Justice League 3D!');
    };
    avBtn.insertAdjacentElement('afterend', btn);
  }
  window.addEventListener('load', () => setTimeout(injectJlPresetButton, 300));

  // -----------------------------------------------------------------------
  // 6. ANIMATOR KHAS 60FPS UNTUK MASING-MASING 5 PAHLAWAN JUSTICE LEAGUE
  // -----------------------------------------------------------------------
  function animateOneJL(mesh, t, dt, seed, isPreview = false) {
    if (!mesh || !mesh.userData || !mesh.userData._isJusticeLeague || !mesh.userData._rig) return;
    if (!isPreview && typeof isBattleVSActive !== 'undefined' && isBattleVSActive) return;

    const ud = mesh.userData;
    const rig = ud._rig;
    const id = ud._jlId;

    if (!ud._jlAnim) {
      ud._jlAnim = { px: mesh.position.x, pz: mesh.position.z, mv: 0, ph: seed * 2.0, lastTrail: 0 };
    }
    const st = ud._jlAnim;
    const dx = mesh.position.x - st.px;
    const dz = mesh.position.z - st.pz;
    st.px = mesh.position.x; st.pz = mesh.position.z;

    const speed = isPreview ? 0 : (Math.hypot(dx, dz) / Math.max(0.008, dt));
    const targetMv = (!isPreview && speed > 0.30) ? Math.min(1, speed / 2.8) : 0;
    st.mv += (targetMv - st.mv) * (1 - Math.exp(-12 * dt));
    const mv = st.mv;
    const idle = 1 - mv;

    // Flash berlari jauh lebih cepat frekuensinya dibanding hero lain!
    const freq = id === 'jl_flash' ? (4.0 + mv * 17.5) : (3.2 + mv * 8.2);
    st.ph += dt * freq;
    const s = Math.sin(st.ph);
    const c = Math.cos(st.ph);

    // Efek sekunder (Jubah, Sayap, Aura Speed Force, Jejak Kilat)
    if (rig.capeTop) {
      const capeLift = id === 'jl_superman' ? (0.16 + mv * 0.85) : (0.14 + mv * 0.52);
      rig.capeTop.rotation.x = capeLift + Math.sin(t * (4.0 + mv * 8) + seed) * (0.08 + mv * 0.14);
      if (rig.capeBot) rig.capeBot.rotation.x = 0.10 + Math.sin(t * (4.0 + mv * 8) - 1.0 + seed) * (0.12 + mv * 0.20);
    }
    if (rig.wingL && rig.wingR) {
      const fl = Math.sin(t * (3.6 + mv * 5) + seed) * 0.18;
      rig.wingL.rotation.z =  0.84 + fl;
      rig.wingR.rotation.z = -0.84 - fl;
    }
    if (rig.speedAura) {
      rig.speedAura.rotation.y += dt * (4.5 + mv * 10);
    }
    if (!isPreview && mv > 0.35 && (t - st.lastTrail > (id === 'jl_flash' ? 0.045 : 0.09))) {
      st.lastTrail = t;
      if (typeof spawnMoveTrail === 'function') {
        const yaw = mesh.rotation ? mesh.rotation.y : 0;
        const back = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
        const pos = mesh.position.clone().add(new THREE.Vector3(0, id === 'jl_superman' ? 0.85 : 0.35, 0));
        if (id === 'jl_flash') spawnMoveTrail(pos, back, 'thunder');
        else if (id === 'jl_superman') spawnMoveTrail(pos, back, 'nos');
        else if (id === 'jl_cyborg') spawnMoveTrail(pos, back, 'repulsor');
      }
    }

    if (rig.headPivot) {
      rig.headPivot.rotation.y = Math.sin(t * 1.4 + seed) * 0.16 * idle - s * 0.06 * mv;
      rig.headPivot.rotation.x = id === 'jl_superman' ? (-0.52 * mv) : (-0.10 * mv);
    }

    // 1. SUPERMAN: Pose Melayang Santai -> Terbang Horizontal (Tangan Kanan Lurus ke Depan!)
    if (id === 'jl_superman') {
      rig.bodyPivot.position.y = (0.18 + Math.sin(t * 3.0 + seed) * 0.05) * idle + (0.78 + Math.sin(t * 5.0 + seed) * 0.06) * mv;
      rig.torsoPivot.rotation.x = 0.92 * mv + Math.sin(t * 2.4 + seed) * 0.03 * idle;
      rig.torsoPivot.rotation.y = Math.sin(t * 1.6 + seed) * 0.05 * idle;
      rig.torsoPivot.rotation.z = 0;

      // Kaki lurus heroik saat terbang (satu lutut sedikit menekuk saat diam)
      rig.legL.hip.rotation.x = 0.25 * mv - 0.12 * idle; rig.legL.knee.rotation.x = 0.14 * mv + 0.24 * idle;
      rig.legR.hip.rotation.x = 0.32 * mv + 0.04 * idle; rig.legR.knee.rotation.x = 0.08 * mv + 0.08 * idle;

      // Tangan kanan mengepal lurus ke depan ala Superman Terbang!
      rig.armR.shoulder.rotation.set(-2.55 * mv - Math.sin(t * 2.4 + seed) * 0.05 * idle, 0, 0.12);
      rig.armR.elbow.rotation.x = -0.35 * idle - 0.05 * mv;
      rig.armL.shoulder.rotation.set(0.35 * mv + Math.sin(t * 2.4 + seed) * 0.05 * idle, 0, -0.18);
      rig.armL.elbow.rotation.x = -0.45 * idle - 0.65 * mv;
      return;
    }

    // 2. THE FLASH: Pose Speedster Super Condong + Ayunan Kaki & Tangan Ultra-Cepat!
    if (id === 'jl_flash') {
      rig.legL.hip.rotation.x =  s * 1.05 * mv - 0.08 * idle;
      rig.legR.hip.rotation.x = -s * 1.05 * mv + 0.06 * idle;
      rig.legL.knee.rotation.x = (Math.max(0, -c) * 1.15 + Math.max(0, s) * 0.28) * mv + 0.16 * idle;
      rig.legR.knee.rotation.x = (Math.max(0,  c) * 1.15 + Math.max(0, -s) * 0.28) * mv + 0.12 * idle;

      rig.armL.shoulder.rotation.set(-s * 1.05 * mv + Math.sin(t * 3 + seed) * 0.08 * idle, 0, -0.14);
      rig.armR.shoulder.rotation.set( s * 1.05 * mv - Math.sin(t * 3 + seed) * 0.08 * idle, 0,  0.14);
      rig.armL.elbow.rotation.x = -0.55 * idle - 1.15 * mv;
      rig.armR.elbow.rotation.x = -0.55 * idle - 1.15 * mv;

      rig.torsoPivot.rotation.x = 0.42 * mv + 0.06 * idle;
      rig.torsoPivot.rotation.y = -s * 0.22 * mv;
      rig.torsoPivot.rotation.z = s * 0.06 * mv;
      rig.bodyPivot.position.y = Math.sin(t * 4.5 + seed) * 0.015 * idle + Math.abs(s) * 0.11 * mv;
      return;
    }

    // 3. BATMAN, WONDER WOMAN & CYBORG: Langkah Multi-Sendi Heroik Sesuai Karakter!
    const isCyb = id === 'jl_cyborg';
    const isWW = id === 'jl_wonderwoman';
    const legAmp = isCyb ? 0.68 : 0.84;
    const armAmp = isCyb ? 0.52 : 0.72;

    rig.legL.hip.rotation.x =  s * legAmp * mv - 0.05 * idle;
    rig.legR.hip.rotation.x = -s * legAmp * mv + 0.04 * idle;
    rig.legL.knee.rotation.x = (Math.max(0, -c) * 0.95 + Math.max(0, s) * 0.24) * mv + 0.10 * idle;
    rig.legR.knee.rotation.x = (Math.max(0,  c) * 0.95 + Math.max(0, -s) * 0.24) * mv + 0.08 * idle;

    const idleW = Math.sin(t * 2.5 + seed) * 0.08 * idle;
    if (isCyb) {
      // Lengan kanan Cyborg selalu mengangkat Meriam Plasma membidik ke depan!
      rig.armL.shoulder.rotation.set(-s * armAmp * mv + idleW, 0, -0.14);
      rig.armL.elbow.rotation.x = -0.35 * idle - 0.55 * mv;
      rig.armR.shoulder.rotation.set(-0.72 * idle - 0.85 * mv, 0, 0.14);
      rig.armR.elbow.rotation.x = -0.32;
    } else if (isWW) {
      // Lengan kiri Wonder Woman mengangkat Perisai Amazon melindungi depan!
      rig.armL.shoulder.rotation.set(-0.55 - s * 0.30 * mv, 0.25, -0.16);
      rig.armL.elbow.rotation.x = -0.58;
      rig.armR.shoulder.rotation.set(s * armAmp * mv - idleW, 0, 0.16);
      rig.armR.elbow.rotation.x = -0.38 * idle - 0.58 * mv;
    } else {
      // Batman: Lari taktis gesit + Batarang siaga!
      rig.armL.shoulder.rotation.set(-s * armAmp * mv + idleW, 0, -0.14 - 0.08 * mv);
      rig.armR.shoulder.rotation.set( s * armAmp * mv - idleW, 0,  0.14 + 0.08 * mv);
      rig.armL.elbow.rotation.x = -0.40 * idle - 0.68 * mv;
      rig.armR.elbow.rotation.x = -0.45 * idle - 0.72 * mv;
    }

    rig.torsoPivot.rotation.x = (isCyb ? 0.12 : 0.20) * mv + Math.sin(t * 2.4 + seed) * 0.025 * idle;
    rig.torsoPivot.rotation.y = -s * 0.15 * mv + Math.sin(t * 1.5 + seed) * 0.05 * idle;
    rig.torsoPivot.rotation.z = s * (isCyb ? 0.07 : 0.04) * mv;
    rig.bodyPivot.position.y = Math.sin(t * 2.6 + seed) * 0.015 * idle + Math.abs(s) * 0.085 * mv;
  }

  let lastJlNow = performance.now();
  function jlAnimLoop(now) {
    requestAnimationFrame(jlAnimLoop);
    const dt = Math.min(0.05, (now - lastJlNow) / 1000);
    lastJlNow = now;
    const t = now * 0.001;

    if (typeof players !== 'undefined' && Array.isArray(players)) {
      for (let i = 0; i < players.length; i++) {
        if (players[i] && players[i].mesh) animateOneJL(players[i].mesh, t, dt, i * 1.75, false);
      }
    }
    if (typeof isCharPickerOpen !== 'undefined' && isCharPickerOpen && typeof previewMesh !== 'undefined' && previewMesh) {
      animateOneJL(previewMesh, t, dt, 0.5, true);
    }
  }
  requestAnimationFrame(jlAnimLoop);
})();
