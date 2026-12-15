// =========================================================================
// TRANSFORMERS-UPGRADE.JS V2 — HIGH-DETAIL MECHANICAL 3D (THREE.JS r128)
// • Optimus Prime (Truk Merah-Biru Api + Knalpot Krom <-> Robot + Kapak & Blaster)
// • Bumblebee (Camaro Sport Garis Hitam <-> Scout + 4 Sayap Pintu & Plasma)
// • Megatron (Tank Cybertronian <-> Warlord + Fusion Cannon & Pedang Ungu)
// • Drift (Hypercar Karbon-Emas <-> Samurai Kabuto + Dual Katana)
// • Grimlock (Truk Lapis Baja Monster <-> Mecha-Rex Titan + Pedang Api & Flail)
// =========================================================================
(function applyTransformersUpgrade3D() {
  if (window.__UT3D_TRANSFORMERS_UPGRADE_LOADED) return;
  window.__UT3D_TRANSFORMERS_UPGRADE_LOADED = true;

  const texCache = {};
  function makeTfTex(key, w, h, drawFn) {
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

  function applyTfSkin(mesh, skinHex) {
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

  function makeArmorMat(hex, envMap, roughness = 0.22, metalness = 0.58, emInt = 0.10) {
    return new THREE.MeshStandardMaterial({
      color: hex,
      emissive: hex,
      emissiveIntensity: emInt,
      roughness,
      metalness,
      envMap
    });
  }

  function makeGlowMat(hex, intensity = 0.95) {
    return new THREE.MeshStandardMaterial({
      color: hex,
      emissive: hex,
      emissiveIntensity: intensity,
      roughness: 0.12,
      metalness: 0.15
    });
  }

  // Roda 3D detail (kompatibel penuh dengan rotasi roda otomatis di fx-gameplay.js)
  function addTfWheel(parent, x, z, radius, width, rimHex, envMap, isHeavy = false) {
    const tireGeo = new THREE.CylinderGeometry(radius, radius, width, 20);
    tireGeo.rotateZ(Math.PI / 2);
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.78, metalness: 0.14 });
    const wheel = new THREE.Mesh(tireGeo, tireMat);
    wheel.position.set(x, radius, z);
    wheel.castShadow = true;

    const rimMat = makeArmorMat(rimHex, envMap, 0.16, 0.85, 0.08);
    const darkMat = makeArmorMat(0x1e293b, envMap, 0.45, 0.45, 0);

    const rimGeo = new THREE.CylinderGeometry(radius * 0.60, radius * 0.60, width + 0.016, 14);
    rimGeo.rotateZ(Math.PI / 2);
    const rim = new THREE.Mesh(rimGeo, rimMat);

    const hubGeo = new THREE.CylinderGeometry(radius * 0.22, radius * 0.22, width + 0.028, 10);
    hubGeo.rotateZ(Math.PI / 2);
    const hub = new THREE.Mesh(hubGeo, darkMat);

    const spoke1 = new THREE.Mesh(new THREE.BoxGeometry(width + 0.022, radius * 0.96, radius * 0.16), darkMat);
    const spoke2 = new THREE.Mesh(new THREE.BoxGeometry(width + 0.022, radius * 0.16, radius * 0.96), darkMat);
    wheel.add(rim, hub, spoke1, spoke2);

    if (isHeavy) {
      const lugGeo = new THREE.BoxGeometry(width * 0.92, 0.036, 0.056);
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * Math.PI * 2;
        const lug = new THREE.Mesh(lugGeo, tireMat);
        lug.position.set(0, Math.sin(a) * radius, Math.cos(a) * radius);
        lug.rotation.x = -a;
        wheel.add(lug);
      }
    }
    parent.add(wheel);
    return wheel;
  }

  function extrudeProfileCar(pts, depth, bevel = 0.055) {
    const s = new THREE.Shape();
    s.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) {
      const p = pts[i];
      if (p.length === 4) s.quadraticCurveTo(p[0], p[1], p[2], p[3]);
      else s.lineTo(p[0], p[1]);
    }
    s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, {
      depth,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel * 0.85,
      bevelSegments: 5,
      curveSegments: 16
    });
    geo.translate(0, 0, -depth * 0.5);
    geo.rotateY(-Math.PI / 2);
    geo.computeVertexNormals();
    return geo;
  }

  // -----------------------------------------------------------------------
  // TEKSTUR PROSEDURAL REALISTIS (API BIRU OPTIMUS, GRIL, KARBON & WAJAH)
  // -----------------------------------------------------------------------
  function getOptimusFlameTex() {
    return makeTfTex('tf_opt_flames_v2', 256, 256, (ctx, w, h) => {
      // Dasar merah metalik gelap -> cerah
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#dc2626');
      bg.addColorStop(0.65, '#b91c1c');
      bg.addColorStop(1, '#1d4ed8');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Lidah api biru menyala dengan pinggiran perak/cyan khas Optimus Movie!
      const drawFlame = (x, baseW, tipY) => {
        ctx.beginPath();
        ctx.moveTo(x - baseW, h);
        ctx.quadraticCurveTo(x - baseW * 0.9, h * 0.55, x - baseW * 0.2, tipY + 26);
        ctx.quadraticCurveTo(x, tipY - 12, x + baseW * 0.35, tipY + 28);
        ctx.quadraticCurveTo(x + baseW * 0.95, h * 0.62, x + baseW, h);
        ctx.closePath();
        const fg = ctx.createLinearGradient(0, tipY, 0, h);
        fg.addColorStop(0, '#38bdf8');
        fg.addColorStop(0.4, '#2563eb');
        fg.addColorStop(1, '#1e3a8a');
        ctx.fillStyle = fg;
        ctx.fill();
        ctx.strokeStyle = '#bae6fd';
        ctx.lineWidth = 4;
        ctx.stroke();
      };
      drawFlame(52, 40, 44);
      drawFlame(128, 48, 22);
      drawFlame(204, 40, 48);

      // Garis panel kap mesin halus
      ctx.strokeStyle = 'rgba(15,23,42,0.35)';
      ctx.lineWidth = 3;
      ctx.strokeRect(4, 4, w - 8, h - 8);
    });
  }

  function getOptimusGrilleTex() {
    return makeTfTex('tf_opt_grille_v2', 256, 256, (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, w, 0);
      g.addColorStop(0, '#cbd5e1'); g.addColorStop(0.5, '#f8fafc'); g.addColorStop(1, '#94a3b8');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#0f172a'; ctx.fillRect(18, 18, w - 36, h - 36);
      // Bilah gril krom horizontal rapat
      for (let y = 28; y < h - 24; y += 16) {
        ctx.fillStyle = '#e2e8f0'; ctx.fillRect(24, y, w - 48, 7);
        ctx.fillStyle = '#64748b'; ctx.fillRect(24, y + 7, w - 48, 2);
      }
      // Garis tengah vertikal krom + emblem merah kecil di atas
      ctx.fillStyle = '#f8fafc'; ctx.fillRect(w / 2 - 6, 16, 12, h - 32);
      ctx.fillStyle = '#dc2626';
      ctx.beginPath(); ctx.moveTo(w / 2 - 18, 22); ctx.lineTo(w / 2 + 18, 22); ctx.lineTo(w / 2 + 12, 48); ctx.lineTo(w / 2, 56); ctx.lineTo(w / 2 - 12, 48); ctx.closePath(); ctx.fill();
    });
  }

  function getCamaroHoodTex() {
    return makeTfTex('tf_bee_hood_v2', 256, 256, (ctx, w, h) => {
      const bg = ctx.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, '#fde047'); bg.addColorStop(0.5, '#facc15'); bg.addColorStop(1, '#eab308');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
      // 2 Garis Balap Hitam Glossy dengan tepi tipis!
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(54, 0, 52, h);
      ctx.fillRect(150, 0, 52, h);
      ctx.fillStyle = '#334155';
      ctx.fillRect(58, 0, 6, h);
      ctx.fillRect(154, 0, 6, h);
      // Lubang udara kap mesin (hood scoop)
      ctx.fillStyle = '#1e293b'; ctx.fillRect(96, 198, 64, 24);
      ctx.strokeStyle = 'rgba(15,23,42,0.28)'; ctx.lineWidth = 4; ctx.strokeRect(2, 2, w - 4, h - 4);
    });
  }

  function getMegatronArmorTex() {
    return makeTfTex('tf_mega_armor_v2', 256, 256, (ctx, w, h) => {
      const bg = ctx.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, '#64748b'); bg.addColorStop(0.5, '#475569'); bg.addColorStop(1, '#1e293b');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
      // Garis pelat baja & sirkuit energi ungu menyala
      ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 6;
      ctx.strokeRect(8, 8, w - 16, h - 16);
      ctx.beginPath(); ctx.moveTo(0, h * 0.5); ctx.lineTo(w, h * 0.5); ctx.stroke();
      ctx.strokeStyle = '#c084fc'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(28, 36); ctx.lineTo(96, 110); ctx.lineTo(160, 110); ctx.lineTo(228, 36); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(40, 220); ctx.lineTo(108, 152); ctx.lineTo(148, 152); ctx.lineTo(216, 220); ctx.stroke();
    });
  }

  function getDriftCarbonTex() {
    return makeTfTex('tf_drift_carbon_v2', 256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#1e3a8a';
      for (let y = 0; y < h; y += 16) {
        for (let x = 0; x < w; x += 16) {
          if (((x + y) / 16) % 2 === 0) ctx.fillRect(x, y, 8, 8);
        }
      }
      // Garis samurai emas & cyan di tengah
      ctx.fillStyle = '#1d4ed8'; ctx.fillRect(58, 0, 140, h);
      ctx.fillStyle = '#facc15'; ctx.fillRect(52, 0, 10, h); ctx.fillRect(194, 0, 10, h);
      ctx.fillStyle = '#22d3ee'; ctx.fillRect(122, 0, 12, h);
    });
  }

  function getGrimlockHazardTex() {
    return makeTfTex('tf_grim_armor_v2', 256, 256, (ctx, w, h) => {
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#d97706'); bg.addColorStop(0.65, '#92400e'); bg.addColorStop(1, '#334155');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
      // Garis hazard baja di bagian bawah
      ctx.save();
      ctx.beginPath(); ctx.rect(0, h - 54, w, 54); ctx.clip();
      ctx.fillStyle = '#0f172a'; ctx.fillRect(0, h - 54, w, 54);
      ctx.fillStyle = '#facc15';
      for (let x = -60; x < w + 60; x += 38) {
        ctx.beginPath(); ctx.moveTo(x, h); ctx.lineTo(x + 20, h); ctx.lineTo(x + 42, h - 54); ctx.lineTo(x + 22, h - 54); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
      // Baut baja sudut
      ctx.fillStyle = '#e2e8f0';
      [[24, 24], [w - 24, 24], [24, h - 76], [w - 24, h - 76]].forEach(([bx, by]) => {
        ctx.beginPath(); ctx.arc(bx, by, 8, 0, Math.PI * 2); ctx.fill();
      });
    });
  }

  function getRobotFaceTex(id) {
    return makeTfTex(`tf_rface_hq_${id}`, 256, 256, (ctx, w, h) => {
      if (id === 'tf_optimus') {
        ctx.fillStyle = '#1e3a8a'; ctx.fillRect(0, 0, w, h);
        const fg = ctx.createLinearGradient(0, 60, 0, 220);
        fg.addColorStop(0, '#cbd5e1'); fg.addColorStop(1, '#64748b');
        ctx.fillStyle = fg; ctx.fillRect(36, 68, 184, 152);
        // Pelindung alis biru tajam
        ctx.fillStyle = '#1d4ed8';
        ctx.beginPath(); ctx.moveTo(28, 56); ctx.lineTo(228, 56); ctx.lineTo(212, 108); ctx.lineTo(128, 122); ctx.lineTo(44, 108); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#09090b'; ctx.fillRect(42, 102, 172, 34);
        // Mata biru optik bercahaya tajam
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath(); ctx.moveTo(52, 110); ctx.lineTo(114, 117); ctx.lineTo(106, 130); ctx.lineTo(56, 126); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(204, 110); ctx.lineTo(142, 117); ctx.lineTo(150, 130); ctx.lineTo(200, 126); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ffffff'; ctx.fillRect(72, 114, 24, 6); ctx.fillRect(160, 114, 24, 6);
        // Battle Faceplate berlapis krom
        ctx.fillStyle = '#e2e8f0';
        ctx.beginPath(); ctx.moveTo(46, 148); ctx.lineTo(128, 132); ctx.lineTo(210, 148); ctx.lineTo(192, 222); ctx.lineTo(128, 236); ctx.lineTo(64, 222); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#334155'; ctx.lineWidth = 6; ctx.stroke();
        ctx.beginPath(); ctx.moveTo(128, 134); ctx.lineTo(128, 232); ctx.stroke();
        ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(64, 174); ctx.lineTo(116, 166); ctx.moveTo(192, 174); ctx.lineTo(140, 166); ctx.stroke();
      } else if (id === 'tf_bumblebee') {
        ctx.fillStyle = '#eab308'; ctx.fillRect(0, 0, w, h);
        const fg = ctx.createLinearGradient(0, 60, 0, 220);
        fg.addColorStop(0, '#e2e8f0'); fg.addColorStop(1, '#94a3b8');
        ctx.fillStyle = fg; ctx.fillRect(38, 66, 180, 156);
        // Pelindung dahi kuning + mata optik biru bulat-oval ala Movie/Prime
        ctx.fillStyle = '#facc15';
        ctx.beginPath(); ctx.moveTo(28, 44); ctx.lineTo(228, 44); ctx.lineTo(212, 98); ctx.lineTo(128, 112); ctx.lineTo(44, 98); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#0f172a'; ctx.fillRect(46, 100, 164, 44);
        [84, 172].forEach(ex => {
          const eg = ctx.createRadialGradient(ex, 122, 4, ex, 122, 26);
          eg.addColorStop(0, '#ffffff'); eg.addColorStop(0.45, '#38bdf8'); eg.addColorStop(1, '#0284c7');
          ctx.fillStyle = eg; ctx.beginPath(); ctx.arc(ex, 122, 22, 0, Math.PI * 2); ctx.fill();
        });
        // Ventilasi mulut mekanis khas Bumblebee
        ctx.fillStyle = '#1e293b'; ctx.beginPath(); ctx.arc(128, 182, 24, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 5; ctx.stroke();
        ctx.fillStyle = '#64748b'; ctx.fillRect(114, 174, 28, 6); ctx.fillRect(118, 186, 20, 6);
      } else if (id === 'tf_megatron') {
        ctx.fillStyle = '#334155'; ctx.fillRect(0, 0, w, h);
        const fg = ctx.createLinearGradient(0, 60, 0, 225);
        fg.addColorStop(0, '#94a3b8'); fg.addColorStop(1, '#475569');
        ctx.fillStyle = fg; ctx.fillRect(36, 68, 184, 156);
        // Alis garang tajam + mata merah menyala
        ctx.fillStyle = '#09090b';
        ctx.beginPath(); ctx.moveTo(38, 90); ctx.lineTo(128, 118); ctx.lineTo(218, 90); ctx.lineTo(208, 138); ctx.lineTo(48, 138); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ef4444';
        ctx.beginPath(); ctx.moveTo(52, 102); ctx.lineTo(116, 119); ctx.lineTo(110, 132); ctx.lineTo(56, 122); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(204, 102); ctx.lineTo(140, 119); ctx.lineTo(146, 132); ctx.lineTo(200, 122); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#fef08a'; ctx.fillRect(72, 112, 20, 6); ctx.fillRect(164, 112, 20, 6);
        // Rahang baja tajam & seringai
        ctx.fillStyle = '#1e293b'; ctx.fillRect(72, 168, 112, 26);
        ctx.fillStyle = '#e2e8f0';
        for (let x = 80; x <= 168; x += 18) ctx.fillRect(x, 172, 10, 18);
      } else if (id === 'tf_drift') {
        ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#e2e8f0'; ctx.fillRect(42, 72, 172, 148);
        // Visor samurai cyan bercahaya + topeng biru-emas
        ctx.fillStyle = '#09090b';
        ctx.beginPath(); ctx.moveTo(30, 92); ctx.lineTo(128, 116); ctx.lineTo(226, 92); ctx.lineTo(214, 144); ctx.lineTo(128, 152); ctx.lineTo(42, 144); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#22d3ee';
        ctx.beginPath(); ctx.moveTo(42, 102); ctx.lineTo(128, 122); ctx.lineTo(214, 102); ctx.lineTo(206, 134); ctx.lineTo(128, 142); ctx.lineTo(50, 134); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#1e3a8a'; ctx.fillRect(58, 158, 140, 60);
        ctx.strokeStyle = '#facc15'; ctx.lineWidth = 7; ctx.strokeRect(58, 158, 140, 60);
      } else {
        ctx.fillStyle = '#1e293b'; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#475569'; ctx.fillRect(32, 68, 192, 154);
        ctx.fillStyle = '#09090b'; ctx.fillRect(40, 90, 176, 52);
        // Visor api Grimlock menyala terang
        const vg = ctx.createLinearGradient(0, 96, 0, 136);
        vg.addColorStop(0, '#fef08a'); vg.addColorStop(0.5, '#f97316'); vg.addColorStop(1, '#dc2626');
        ctx.fillStyle = vg;
        ctx.beginPath(); ctx.moveTo(48, 98); ctx.lineTo(208, 98); ctx.lineTo(196, 134); ctx.lineTo(128, 122); ctx.lineTo(60, 134); ctx.closePath(); ctx.fill();
        // Rahang baja bergerigi tajam
        ctx.fillStyle = '#cbd5e1'; ctx.fillRect(52, 156, 152, 54);
        ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 6;
        for (let x = 72; x <= 184; x += 22) { ctx.beginPath(); ctx.moveTo(x, 156); ctx.lineTo(x, 210); ctx.stroke(); }
      }
    });
  }

  // =======================================================================
  // 1. OPTIMUS PRIME — SEMI-TRUCK MERAH-BIRU API <-> ROBOT LEADER DETAIL
  // =======================================================================
  function buildOptimus(isEvolved, envMap) {
    const g = new THREE.Group();
    const redMat = makeArmorMat(0xdc2626, envMap, 0.20, 0.50, 0.12);
    const blueMat = makeArmorMat(0x1d4ed8, envMap, 0.20, 0.56, 0.14);
    const flameMat = new THREE.MeshStandardMaterial({
      map: getOptimusFlameTex(), roughness: 0.20, metalness: 0.45, envMap,
      emissive: 0xffffff, emissiveMap: getOptimusFlameTex(), emissiveIntensity: 0.14
    });
    const chromeMat = makeArmorMat(0xe2e8f0, envMap, 0.14, 0.88, 0.08);
    const darkMat = makeArmorMat(0x1e293b, envMap, 0.50, 0.40, 0.02);
    const glassMat = makeGlowMat(0x38bdf8, 0.60);
    const axeMat = makeGlowMat(0xf97316, 0.98);

    if (!isEvolved) {
      // --- MODE TRUK: PETERBILT 379 MERAH-BIRU + API BIRU + KROM LENGKAP! ---
      // 1. Sasis Panjang Biru Metalik & Fender Roda Biru di Kedua Sisi
      const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 1.24), blueMat);
      chassis.position.set(0, 0.19, -0.02);
      const rearBed = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.12, 0.46), blueMat);
      rearBed.position.set(0, 0.30, -0.40);
      const fifthWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.05, 14), darkMat);
      fifthWheel.position.set(0, 0.37, -0.44);
      g.add(chassis, rearBed, fifthWheel);

      // 2. Kap Mesin Panjang Merah Berapi Biru (Ikonik!) + Fender Depan Biru
      const hood = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 0.28, 0.50),
        [flameMat, flameMat, flameMat, darkMat, redMat, redMat]
      );
      hood.position.set(0, 0.38, 0.34); hood.castShadow = true; hood.userData.skinPart = true;
      [-0.28, 0.28].forEach(fx => {
        const frontFender = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 0.36), blueMat);
        frontFender.position.set(fx, 0.30, 0.36);
        const rearFender = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.54), blueMat);
        rearFender.position.set(fx, 0.30, -0.34);
        // Tangki solar silinder krom di bawah pintu
        const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.34, 12), chromeMat);
        tank.rotation.x = Math.PI / 2; tank.position.set(fx * 1.05, 0.20, 0.0);
        // Filter udara krom di samping kap mesin
        const airFilter = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.24, 10), chromeMat);
        airFilter.position.set(fx * 0.96, 0.46, 0.15);
        g.add(frontFender, rearFender, tank, airFilter);
      });

      // 3. Kabin Pengemudi Merah + Sleeper Cab Belakang BIRU METALIK + Deflektor Atap Biru!
      const frontCab = new THREE.Mesh(new THREE.BoxGeometry(0.60, 0.42, 0.28), redMat);
      frontCab.position.set(0, 0.48, 0.02); frontCab.castShadow = true; frontCab.userData.skinPart = true;
      const sleeperCab = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.46, 0.30), blueMat);
      sleeperCab.position.set(0, 0.50, -0.22); sleeperCab.castShadow = true;
      const roofAero = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 0.34), blueMat);
      roofAero.position.set(0, 0.76, -0.18); roofAero.rotation.x = 0.24;
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.055, 0.10), chromeMat);
      visor.position.set(0, 0.66, 0.18); visor.rotation.x = 0.28;

      // Kaca Depan Kembar + Pintu Samping + Spion Krom
      [-0.14, 0.14].forEach(wx => {
        const win = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.16, 0.04), glassMat);
        win.position.set(wx, 0.57, 0.155); g.add(win);
      });
      [-0.31, 0.31].forEach(sx => {
        const sWin = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.15, 0.20), glassMat);
        sWin.position.set(sx, 0.57, 0.02);
        const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.12, 0.04), chromeMat);
        mirror.position.set(sx * 1.15, 0.55, 0.14);
        // Knalpot Krom Kembar Tinggi khas Optimus!
        const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.038, 0.76, 12), chromeMat);
        stack.position.set(sx * 1.05, 0.66, -0.10);
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.08, 10), chromeMat);
        tip.position.set(sx * 1.05, 1.06, -0.12); tip.rotation.x = -0.35;
        g.add(sWin, mirror, stack, tip);
      });

      // 4. Gril Radiator Krom Besar + Bemper Krom + 4 Lampu Depan + Lampu Atap
      const grille = new THREE.Mesh(
        new THREE.BoxGeometry(0.36, 0.27, 0.06),
        [chromeMat, chromeMat, chromeMat, chromeMat, new THREE.MeshBasicMaterial({ map: getOptimusGrilleTex() }), chromeMat]
      );
      grille.position.set(0, 0.38, 0.59);
      const bumper = new THREE.Mesh(new THREE.BoxGeometry(0.70, 0.13, 0.12), chromeMat);
      bumper.position.set(0, 0.20, 0.60);
      [-0.27, 0.27].forEach(hx => {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.075, 0.05), makeGlowMat(0xfef08a, 1.0));
        hl.position.set(hx, 0.31, 0.56); g.add(hl);
      });
      const sL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.055, 0.08), makeGlowMat(0xef4444, 0.9));
      sL.position.set(-0.14, 0.72, 0.06);
      const sR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.055, 0.08), makeGlowMat(0x38bdf8, 0.9));
      sR.position.set( 0.14, 0.72, 0.06);

      g.add(hood, frontCab, sleeperCab, roofAero, visor, grille, bumper, sL, sR);
      g.userData._sirenL = sL; g.userData._sirenR = sR;

      // 6 Roda Truk Semi Bervelg Krom!
      addTfWheel(g, -0.36,  0.38, 0.155, 0.12, 0xe2e8f0, envMap);
      addTfWheel(g,  0.36,  0.38, 0.155, 0.12, 0xe2e8f0, envMap);
      addTfWheel(g, -0.36, -0.20, 0.155, 0.13, 0xe2e8f0, envMap);
      addTfWheel(g,  0.36, -0.20, 0.155, 0.13, 0xe2e8f0, envMap);
      addTfWheel(g, -0.36, -0.50, 0.155, 0.13, 0xe2e8f0, envMap);
      addTfWheel(g,  0.36, -0.50, 0.155, 0.13, 0xe2e8f0, envMap);

      if (typeof addPedestal === 'function') addPedestal(g, 0x1d4ed8, 0.54);
      const dz = makeDizzyRing(1.16); g.add(dz); g.userData.dizzyRing = dz;
      return g;
    }

    // --- MODE ROBOT: HEROIC OPTIMUS PRIME (BERLAPIS MEKANIS + API BIRU) ---
    const bodyPivot = new THREE.Group(); g.add(bodyPivot);

    const legL = new THREE.Group(); legL.position.set(-0.16, 0.58, 0);
    const legR = new THREE.Group(); legR.position.set( 0.16, 0.58, 0);
    [legL, legR].forEach((lg, i) => {
      const s = i === 0 ? -1 : 1;
      const joint = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.44, 10), darkMat); joint.position.y = -0.24;
      const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.26, 0.19), chromeMat); thigh.position.y = -0.11;
      const kneeGuard = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.22), redMat); kneeGuard.position.set(0, -0.23, 0.03);
      const shin = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.30, 0.23), blueMat); shin.position.y = -0.38;
      const shinFlame = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.20, 0.04), flameMat); shinFlame.position.set(0, -0.38, 0.12);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.10, 0.35), blueMat); foot.position.set(0, -0.53, 0.06);
      const toeCap = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.07, 0.10), chromeMat); toeCap.position.set(0, -0.53, 0.22);
      // 2 Ban truk menempel di sisi luar betis (detail realistis Transformer!)
      [-0.32, -0.46].forEach(wy => {
        const wPod = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.065, 12), darkMat);
        wPod.rotation.z = Math.PI / 2; wPod.position.set(s * 0.13, wy, -0.02); lg.add(wPod);
      });
      lg.add(joint, thigh, kneeGuard, shin, shinFlame, foot, toeCap); bodyPivot.add(lg);
    });

    const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.16, 0.28), darkMat); pelvis.position.y = 0.60;
    const beltCenter = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.31), makeArmorMat(0xfacc15, envMap, 0.2, 0.8)); beltCenter.position.y = 0.62;
    const absGrille = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.22, 0.24),
      [darkMat, darkMat, darkMat, darkMat, new THREE.MeshBasicMaterial({ map: getOptimusGrilleTex() }), darkMat]
    );
    absGrille.position.y = 0.77;
    const chest = new THREE.Mesh(new THREE.BoxGeometry(0.60, 0.34, 0.38), flameMat);
    chest.position.y = 1.00; chest.userData.skinPart = true;
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 0.28), blueMat); collar.position.y = 1.19;
    const backPack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.40, 0.22), blueMat); backPack.position.set(0, 1.00, -0.26);
    [-0.14, 0.14].forEach(wx => {
      const pecWin = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.19, 0.05), glassMat);
      pecWin.position.set(wx, 1.03, 0.19); pecWin.rotation.y = wx < 0 ? 0.14 : -0.14;
      const backStack = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.038, 0.56, 10), chromeMat);
      backStack.position.set(wx * 1.4, 1.24, -0.34);
      bodyPivot.add(pecWin, backStack);
    });
    const sparkCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), glassMat);
    sparkCore.position.set(0, 1.00, 0.21);
    bodyPivot.add(pelvis, beltCenter, absGrille, chest, collar, backPack, sparkCore);

    const armL = new THREE.Group(); armL.position.set(-0.40, 1.08, 0);
    const armR = new THREE.Group(); armR.position.set( 0.40, 1.08, 0);
    [armL, armR].forEach((ar, idx) => {
      const s = idx === 0 ? -1 : 1;
      const sh = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.29), flameMat); sh.userData.skinPart = true;
      const shBlue = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.07, 0.30), blueMat); shBlue.position.y = 0.11;
      const bi = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.066, 0.22, 10), darkMat); bi.position.y = -0.18;
      const fore = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.29, 0.19), blueMat); fore.position.y = -0.39;
      const cuff = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.20), redMat); cuff.position.y = -0.49;
      const fist = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.13, 0.14), chromeMat); fist.position.y = -0.57;
      ar.add(sh, shBlue, bi, fore, cuff, fist);

      if (idx === 1) {
        // KAPAK / PEDANG ENERGON ORANYE MENYALA DI TANGAN KANAN!
        const axeG = new THREE.Group(); axeG.position.set(0.04, -0.50, 0.24); axeG.rotation.x = 0.15;
        const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.62, 8), chromeMat);
        handle.rotation.x = Math.PI / 2; handle.position.z = 0.14;
        const blade = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.036, 16, 1, false, -Math.PI * 0.42, Math.PI * 0.84), axeMat);
        blade.rotation.z = Math.PI / 2; blade.position.set(0, 0.04, 0.40);
        axeG.add(handle, blade); ar.add(axeG);
      } else {
        // ION BLASTER DI TANGAN KIRI!
        const gunBody = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.12, 0.42), darkMat);
        gunBody.position.set(-0.04, -0.52, 0.24);
        const gunTip = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.044, 0.18, 10), glassMat);
        gunTip.rotation.x = Math.PI / 2; gunTip.position.set(-0.04, -0.52, 0.50);
        ar.add(gunBody, gunTip);
      }
      bodyPivot.add(ar);
    });

    const headG = new THREE.Group(); headG.position.set(0, 1.35, 0.02);
    const faceMat = new THREE.MeshStandardMaterial({ map: getRobotFaceTex('tf_optimus'), roughness: 0.24, emissive: 0xffffff, emissiveMap: getRobotFaceTex('tf_optimus'), emissiveIntensity: 0.16 });
    const headBox = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.28, 0.26), [blueMat, blueMat, blueMat, blueMat, faceMat, blueMat]);
    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 0.29), blueMat); crest.position.y = 0.17;
    const crownSilver = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.08, 0.08), chromeMat); crownSilver.position.set(0, 0.17, 0.14);
    headG.add(headBox, crest, crownSilver);
    [-0.155, 0.155].forEach(ex => {
      const fin = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.28, 6), blueMat);
      fin.position.set(ex, 0.13, -0.02); fin.rotation.z = ex < 0 ? 0.14 : -0.14; headG.add(fin);
    });
    bodyPivot.add(headG);

    if (typeof addPedestal === 'function') addPedestal(g, 0x1d4ed8, 0.50);
    const dz = makeDizzyRing(1.74); g.add(dz);
    g.userData.dizzyRing = dz; g.userData._bodyPivot = bodyPivot; g.userData._head = headG;
    g.userData.armL = armL; g.userData.armR = armR; g.userData.legL = legL; g.userData.legR = legR;
    return g;
  }

  // =======================================================================
  // 2. BUMBLEBEE — CAMARO MUSCLE CAR <-> SCOUT WARRIOR + 4 DOOR WINGS
  // =======================================================================
  function buildBumblebee(isEvolved, envMap) {
    const g = new THREE.Group();
    const yelMat = makeArmorMat(0xfacc15, envMap, 0.16, 0.48, 0.12);
    const hoodTexMat = new THREE.MeshStandardMaterial({
      map: getCamaroHoodTex(), roughness: 0.18, metalness: 0.42, envMap,
      emissive: 0xffffff, emissiveMap: getCamaroHoodTex(), emissiveIntensity: 0.12
    });
    const blkMat = makeArmorMat(0x0f172a, envMap, 0.42, 0.38, 0.02);
    const chromeMat = makeArmorMat(0xe2e8f0, envMap, 0.16, 0.85, 0.06);
    const glassMat = makeArmorMat(0x1e293b, envMap, 0.08, 0.82, 0.06);
    const glowBlue = makeGlowMat(0x38bdf8, 0.98);

    if (!isEvolved) {
      // --- MODE MOBIL: CAMARO MUSCLE CAR DETAIL ---
      const bodyGeo = extrudeProfileCar([
        [-0.50, 0.04], [0.52, 0.04], [0.58, 0.09, 0.54, 0.20],
        [0.24, 0.27], [0.06, 0.46], [-0.20, 0.46], [-0.44, 0.30], [-0.54, 0.22], [-0.54, 0.06]
      ], 0.50, 0.055);
      const body = new THREE.Mesh(bodyGeo, yelMat);
      body.position.y = 0.12; body.castShadow = true; body.userData.skinPart = true;
      g.add(body);

      // Panel kap & atap bergaris balap hitam tajam!
      const hoodPanel = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.03, 0.42), hoodTexMat);
      hoodPanel.position.set(0, 0.38, 0.34); hoodPanel.rotation.x = 0.20;
      const roofPanel = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.03, 0.34), hoodTexMat);
      roofPanel.position.set(0, 0.625, -0.07);
      const ws = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.18, 0.04), glassMat);
      ws.position.set(0, 0.50, 0.20); ws.rotation.x = -0.68;
      const rearWin = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.16, 0.04), glassMat);
      rearWin.position.set(0, 0.50, -0.32); rearWin.rotation.x = 0.72;
      const splitter = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.055, 0.12), blkMat);
      splitter.position.set(0, 0.16, 0.57);
      const grille = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.10, 0.06), blkMat);
      grille.position.set(0, 0.27, 0.57);
      [-0.22, 0.22].forEach(lx => {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.06, 0.05), glowBlue);
        hl.position.set(lx, 0.29, 0.57); hl.rotation.z = lx < 0 ? -0.14 : 0.14;
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.05), makeGlowMat(0xef4444, 0.9));
        tl.position.set(lx, 0.32, -0.57);
        const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.06), yelMat);
        mirror.position.set(lx * 1.55, 0.44, 0.12);
        const ex = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.10, 8), chromeMat);
        ex.rotation.x = Math.PI / 2; ex.position.set(lx * 0.75, 0.18, -0.58);
        g.add(hl, tl, mirror, ex);
      });
      const spoiler = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.045, 0.14), blkMat);
      spoiler.position.set(0, 0.53, -0.49);
      [-0.20, 0.20].forEach(sx => {
        const st = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.14, 0.08), blkMat);
        st.position.set(sx, 0.45, -0.49); g.add(st);
      });
      g.add(hoodPanel, roofPanel, ws, rearWin, splitter, grille, spoiler);

      addTfWheel(g, -0.33,  0.32, 0.15, 0.12, 0xfacc15, envMap);
      addTfWheel(g,  0.33,  0.32, 0.15, 0.12, 0xfacc15, envMap);
      addTfWheel(g, -0.33, -0.32, 0.16, 0.13, 0xfacc15, envMap);
      addTfWheel(g,  0.33, -0.32, 0.16, 0.13, 0xfacc15, envMap);

      if (typeof addPedestal === 'function') addPedestal(g, 0xfacc15, 0.48);
      const dz = makeDizzyRing(0.98); g.add(dz); g.userData.dizzyRing = dz;
      return g;
    }

    // --- MODE ROBOT: MOVIE/PRIME BUMBLEBEE + CAMARO CHEST + 4 DOOR WINGS! ---
    const bodyPivot = new THREE.Group(); g.add(bodyPivot);

    const legL = new THREE.Group(); legL.position.set(-0.14, 0.50, 0);
    const legR = new THREE.Group(); legR.position.set( 0.14, 0.50, 0);
    [legL, legR].forEach(lg => {
      const frame = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.052, 0.42, 10), blkMat); frame.position.y = -0.22;
      const thArmor = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.16), yelMat); thArmor.position.set(0, -0.10, 0.02); thArmor.userData.skinPart = true;
      const shin = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.26, 0.19), yelMat); shin.position.y = -0.33; shin.userData.skinPart = true;
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.085, 0.30), blkMat); foot.position.set(0, -0.46, 0.06);
      lg.add(frame, thArmor, shin, foot); bodyPivot.add(lg);
    });

    const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.22, 10), blkMat); waist.position.y = 0.60;
    // Dada berbentuk moncong Camaro miring lengkap dengan garis balap & lampu depan!
    const chest = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.30, 0.32), hoodTexMat);
    chest.position.set(0, 0.85, 0.04); chest.rotation.x = 0.20; chest.userData.skinPart = true;
    const chestGrille = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.06), blkMat);
    chestGrille.position.set(0, 0.78, 0.21);
    [-0.17, 0.17].forEach(lx => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.055, 0.05), glowBlue);
      hl.position.set(lx, 0.86, 0.21); hl.rotation.z = lx < 0 ? -0.18 : 0.18; bodyPivot.add(hl);
    });
    bodyPivot.add(waist, chest, chestGrille);

    // 4 Sayap Pintu Mobil Ikonik di Punggung Bumblebee!
    const wingL = new THREE.Group(); wingL.position.set(-0.22, 0.92, -0.16);
    const wingR = new THREE.Group(); wingR.position.set( 0.22, 0.92, -0.16);
    [[-1, wingL], [1, wingR]].forEach(([s, wg]) => {
      const wTop = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.15, 0.045), yelMat);
      wTop.position.set(s * 0.20, 0.14, -0.04); wTop.rotation.set(0.16, s * -0.28, s * -0.45); wTop.userData.skinPart = true;
      const wBot = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.11, 0.04), blkMat);
      wBot.position.set(s * 0.18, -0.04, -0.06); wBot.rotation.set(0.12, s * -0.22, s * -0.18);
      wg.add(wTop, wBot); bodyPivot.add(wg);
    });

    const armL = new THREE.Group(); armL.position.set(-0.33, 0.94, 0);
    const armR = new THREE.Group(); armR.position.set( 0.33, 0.94, 0);
    [armL, armR].forEach((ar, idx) => {
      const sh = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), yelMat); sh.userData.skinPart = true;
      const bi = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.052, 0.18, 10), blkMat); bi.position.y = -0.16;
      const fore = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.26, 0.16), yelMat); fore.position.y = -0.34; fore.userData.skinPart = true;
      ar.add(sh, bi, fore);
      if (idx === 1) {
        // Meriam Stinger Plasma Besar di Tangan Kanan!
        const can = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.082, 0.36, 12), blkMat);
        can.rotation.x = Math.PI / 2; can.position.set(0.03, -0.36, 0.20);
        const muz = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 8), glowBlue);
        muz.position.set(0.03, -0.36, 0.38);
        ar.add(can, muz);
      } else {
        const fist = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.12), blkMat); fist.position.y = -0.49; ar.add(fist);
      }
      bodyPivot.add(ar);
    });

    const headG = new THREE.Group(); headG.position.set(0, 1.18, 0.02);
    const faceMat = new THREE.MeshStandardMaterial({ map: getRobotFaceTex('tf_bumblebee'), roughness: 0.24, emissive: 0xffffff, emissiveMap: getRobotFaceTex('tf_bumblebee'), emissiveIntensity: 0.16 });
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.25, 0.24), [yelMat, yelMat, yelMat, yelMat, faceMat, yelMat]);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), yelMat);
    dome.position.y = 0.09; dome.userData.skinPart = true;
    const stripeTop = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.24), blkMat); stripeTop.position.y = 0.17;
    headG.add(head, dome, stripeTop);
    [-0.12, 0.12].forEach(hx => {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.20, 7), yelMat);
      horn.position.set(hx, 0.18, 0.01); horn.rotation.z = hx < 0 ? 0.44 : -0.44; horn.rotation.x = -0.25; horn.userData.skinPart = true;
      headG.add(horn);
    });
    bodyPivot.add(headG);

    if (typeof addPedestal === 'function') addPedestal(g, 0xfacc15, 0.46);
    const dz = makeDizzyRing(1.56); g.add(dz);
    g.userData.dizzyRing = dz; g.userData._bodyPivot = bodyPivot; g.userData._head = headG;
    g.userData._wingL = wingL; g.userData._wingR = wingR;
    g.userData.armL = armL; g.userData.armR = armR; g.userData.legL = legL; g.userData.legR = legR;
    return g;
  }

  // =======================================================================
  // 3. MEGATRON — CYBERTRONIAN STEALTH TANK <-> WARLORD + FUSION CANNON
  // =======================================================================
  function buildMegatron(isEvolved, envMap) {
    const g = new THREE.Group();
    const silMat = makeArmorMat(0x94a3b8, envMap, 0.20, 0.78, 0.08);
    const armorTexMat = new THREE.MeshStandardMaterial({
      map: getMegatronArmorTex(), roughness: 0.24, metalness: 0.68, envMap,
      emissive: 0xffffff, emissiveMap: getMegatronArmorTex(), emissiveIntensity: 0.12
    });
    const darkMat = makeArmorMat(0x1e293b, envMap, 0.42, 0.55, 0.03);
    const purpMat = makeArmorMat(0x7e22ce, envMap, 0.24, 0.52, 0.14);
    const redGlow = makeGlowMat(0xef4444, 0.98);
    const purpGlow = makeGlowMat(0xc084fc, 0.92);

    if (!isEvolved) {
      // --- MODE TANK: STEALTH CYBERTRONIAN TANK + CAKAR DEPAN + FUSION BARREL ---
      const hullGeo = extrudeProfileCar([
        [-0.54, 0.04], [0.56, 0.04], [0.62, 0.16], [0.36, 0.32], [-0.44, 0.32], [-0.58, 0.20]
      ], 0.58, 0.05);
      const hull = new THREE.Mesh(hullGeo, armorTexMat);
      hull.position.y = 0.10; hull.castShadow = true; hull.userData.skinPart = true;

      const turret = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.36, 0.26, 6), silMat);
      turret.position.set(0, 0.50, -0.04);
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.095, 0.84, 14), darkMat);
      barrel.rotation.x = Math.PI / 2; barrel.position.set(0, 0.52, 0.48);
      const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.26, 12), redGlow);
      coil.rotation.x = Math.PI / 2; coil.position.set(0, 0.52, 0.42);
      const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.085, 0.12, 12), silMat);
      muzzle.rotation.x = Math.PI / 2; muzzle.position.set(0, 0.52, 0.90);

      // 2 Cakar Penghancur Baja Depan + Pelindung Rantai Samping Berenergi Ungu!
      [-0.33, 0.33].forEach(sx => {
        const guard = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.20, 1.04), darkMat);
        guard.position.set(sx, 0.24, 0);
        const vent = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.055, 0.64), purpGlow);
        vent.position.set(sx, 0.26, 0);
        const claw = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.34, 4), silMat);
        claw.rotation.x = Math.PI / 2; claw.position.set(sx * 0.82, 0.22, 0.66);
        g.add(guard, vent, claw);
      });
      g.add(hull, turret, barrel, coil, muzzle);

      addTfWheel(g, -0.35,  0.36, 0.145, 0.14, 0x7e22ce, envMap, true);
      addTfWheel(g,  0.35,  0.36, 0.145, 0.14, 0x7e22ce, envMap, true);
      addTfWheel(g, -0.35,  0.00, 0.145, 0.14, 0x7e22ce, envMap, true);
      addTfWheel(g,  0.35,  0.00, 0.145, 0.14, 0x7e22ce, envMap, true);
      addTfWheel(g, -0.35, -0.36, 0.145, 0.14, 0x7e22ce, envMap, true);
      addTfWheel(g,  0.35, -0.36, 0.145, 0.14, 0x7e22ce, envMap, true);

      if (typeof addPedestal === 'function') addPedestal(g, 0x7e22ce, 0.52);
      const dz = makeDizzyRing(1.02); g.add(dz); g.userData.dizzyRing = dz;
      return g;
    }

    // --- MODE ROBOT: WARLORD MEGATRON + FUSION CANNON + DARK ENERGON SWORD ---
    const bodyPivot = new THREE.Group(); g.add(bodyPivot);

    const legL = new THREE.Group(); legL.position.set(-0.18, 0.60, 0);
    const legR = new THREE.Group(); legR.position.set( 0.18, 0.60, 0);
    [legL, legR].forEach(lg => {
      const th = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.28, 0.21), silMat); th.position.y = -0.12;
      const knee = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.18, 4), purpMat); knee.position.set(0, -0.22, 0.12); knee.rotation.x = 0.5;
      const shin = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.34, 0.25), darkMat); shin.position.y = -0.40;
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.10, 0.36), darkMat); foot.position.set(0, -0.55, 0.06);
      lg.add(th, knee, shin, foot); bodyPivot.add(lg);
    });

    const waist = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.22, 0.28), darkMat); waist.position.y = 0.68;
    const chest = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.40, 0.40), armorTexMat);
    chest.position.y = 1.00; chest.userData.skinPart = true;
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 0), redGlow); core.position.set(0, 1.02, 0.24);
    [-0.18, 0.18].forEach(tx => {
      const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.10, 0.34, 10), darkMat);
      jet.position.set(tx, 1.04, -0.28); jet.rotation.x = -0.25;
      const jetGlow = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.18, 8), purpGlow);
      jetGlow.rotation.x = Math.PI; jetGlow.position.set(tx, 0.82, -0.32);
      bodyPivot.add(jet, jetGlow);
    });
    bodyPivot.add(waist, chest, core);

    const armL = new THREE.Group(); armL.position.set(-0.44, 1.10, 0);
    const armR = new THREE.Group(); armR.position.set( 0.44, 1.10, 0);
    [armL, armR].forEach((ar, idx) => {
      const s = idx === 0 ? -1 : 1;
      const sh = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.25, 0.30), silMat); sh.userData.skinPart = true;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.26, 5), purpMat);
      spike.position.set(s * 0.14, 0.20, 0); spike.rotation.z = s * -0.45;
      const fore = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.40, 0.21), darkMat); fore.position.y = -0.31;
      const fist = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.14, 0.15), silMat); fist.position.y = -0.54;
      ar.add(sh, spike, fore, fist);

      if (idx === 1) {
        const cannon = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.12, 0.78, 14), darkMat);
        cannon.rotation.x = Math.PI / 2; cannon.position.set(0.12, -0.32, 0.22);
        const muz = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.12, 14), redGlow);
        muz.rotation.x = Math.PI / 2; muz.position.set(0.12, -0.32, 0.62);
        ar.add(cannon, muz);
      } else {
        const sword = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.09, 0.64), purpGlow);
        sword.position.set(-0.04, -0.46, 0.36); ar.add(sword);
      }
      bodyPivot.add(ar);
    });

    const headG = new THREE.Group(); headG.position.set(0, 1.38, 0.02);
    const faceMat = new THREE.MeshStandardMaterial({ map: getRobotFaceTex('tf_megatron'), roughness: 0.26, emissive: 0xffffff, emissiveMap: getRobotFaceTex('tf_megatron'), emissiveIntensity: 0.16 });
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.28, 0.26), [silMat, silMat, silMat, silMat, faceMat, silMat]);
    const helmSideL = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.34, 0.32), silMat); helmSideL.position.set(-0.155, 0.02, -0.01); helmSideL.rotation.z = 0.12;
    const helmSideR = helmSideL.clone(); helmSideR.position.x = 0.155; helmSideR.rotation.z = -0.12;
    const helmTop = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.09, 0.32), darkMat); helmTop.position.set(0, 0.18, -0.01);
    const browSpike = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.16, 4), purpMat); browSpike.position.set(0, 0.24, 0.12); browSpike.rotation.x = 0.3;
    headG.add(head, helmSideL, helmSideR, helmTop, browSpike);
    bodyPivot.add(headG);

    if (typeof addPedestal === 'function') addPedestal(g, 0x7e22ce, 0.50);
    const dz = makeDizzyRing(1.78); g.add(dz);
    g.userData.dizzyRing = dz; g.userData._bodyPivot = bodyPivot; g.userData._head = headG;
    g.userData.armL = armL; g.userData.armR = armR; g.userData.legL = legL; g.userData.legR = legR;
    return g;
  }

  // =======================================================================
  // 4. DRIFT — HYPERCAR KARBON-EMAS <-> SAMURAI RONIN + DUAL KATANA
  // =======================================================================
  function buildDrift(isEvolved, envMap) {
    const g = new THREE.Group();
    const navyMat = makeArmorMat(0x1d4ed8, envMap, 0.18, 0.60, 0.12);
    const carbonMat = new THREE.MeshStandardMaterial({
      map: getDriftCarbonTex(), roughness: 0.22, metalness: 0.55, envMap,
      emissive: 0xffffff, emissiveMap: getDriftCarbonTex(), emissiveIntensity: 0.12
    });
    const blkMat = makeArmorMat(0x0f172a, envMap, 0.34, 0.48, 0.04);
    const goldMat = makeArmorMat(0xfacc15, envMap, 0.16, 0.88, 0.12);
    const cyanGlow = makeGlowMat(0x22d3ee, 0.98);

    if (!isEvolved) {
      // --- MODE MOBIL: HYPERCAR KARBON BIRU-EMAS ---
      const bodyGeo = extrudeProfileCar([
        [-0.56, 0.04], [0.58, 0.04], [0.62, 0.12], [0.22, 0.25],
        [-0.02, 0.42], [-0.28, 0.40], [-0.58, 0.22], [-0.58, 0.06]
      ], 0.48, 0.055);
      const body = new THREE.Mesh(bodyGeo, blkMat);
      body.position.y = 0.11; body.castShadow = true;

      const hood = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.04, 0.62), carbonMat);
      hood.position.set(0, 0.29, 0.24); hood.rotation.x = 0.20; hood.userData.skinPart = true;
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.15, 0.42), cyanGlow);
      canopy.position.set(0, 0.43, -0.06); canopy.rotation.x = -0.34;
      const roofScoop = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.24), goldMat);
      roofScoop.position.set(0, 0.54, -0.18);
      const gtWing = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.04, 0.16), goldMat);
      gtWing.position.set(0, 0.54, -0.50);
      [-0.26, 0.26].forEach(fx => {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.24, 0.16), blkMat);
        fin.position.set(fx, 0.42, -0.50);
        const strip = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.04, 0.96), cyanGlow);
        strip.position.set(fx * 1.12, 0.20, 0);
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.05), cyanGlow);
        hl.position.set(fx * 0.78, 0.22, 0.61);
        g.add(fin, strip, hl);
      });
      g.add(body, hood, canopy, roofScoop, gtWing);

      addTfWheel(g, -0.33,  0.34, 0.145, 0.12, 0xfacc15, envMap);
      addTfWheel(g,  0.33,  0.34, 0.145, 0.12, 0xfacc15, envMap);
      addTfWheel(g, -0.33, -0.32, 0.155, 0.13, 0xfacc15, envMap);
      addTfWheel(g,  0.33, -0.32, 0.155, 0.13, 0xfacc15, envMap);

      if (typeof addPedestal === 'function') addPedestal(g, 0x22d3ee, 0.48);
      const dz = makeDizzyRing(0.98); g.add(dz); g.userData.dizzyRing = dz;
      return g;
    }

    // --- MODE ROBOT: SAMURAI RONIN BERARMOR + HELM KABUTO + DUAL KATANA ---
    const bodyPivot = new THREE.Group(); g.add(bodyPivot);

    const legL = new THREE.Group(); legL.position.set(-0.15, 0.54, 0);
    const legR = new THREE.Group(); legR.position.set( 0.15, 0.54, 0);
    [legL, legR].forEach(lg => {
      const th = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.060, 0.26, 10), blkMat); th.position.y = -0.12;
      const shin = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.30, 0.19), navyMat); shin.position.y = -0.36; shin.userData.skinPart = true;
      const goldTrim = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 0.21), goldMat); goldTrim.position.y = -0.36;
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.08, 0.31), blkMat); foot.position.set(0, -0.51, 0.05);
      lg.add(th, shin, goldTrim, foot); bodyPivot.add(lg);
    });

    const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.22, 10), blkMat); waist.position.y = 0.64;
    // Rok pelindung pinggang samurai (Kusazuri)
    [-0.19, 0.19].forEach(kx => {
      const tasset = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.24, 0.22), navyMat);
      tasset.position.set(kx, 0.56, 0); tasset.rotation.z = kx < 0 ? 0.22 : -0.22; bodyPivot.add(tasset);
    });
    const chest = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.34, 0.30), carbonMat);
    chest.position.y = 0.90; chest.userData.skinPart = true;
    const vGold = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.24, 4), goldMat);
    vGold.rotation.x = Math.PI; vGold.scale.set(1.2, 1.0, 0.25); vGold.position.set(0, 0.92, 0.16);
    bodyPivot.add(waist, chest, vGold);

    const wingL = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.72, 4), blkMat);
    wingL.scale.set(0.25, 1.0, 1.15); wingL.position.set(-0.38, 1.06, -0.18); wingL.rotation.z = 0.92;
    const wingR = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.72, 4), blkMat);
    wingR.scale.set(0.25, 1.0, 1.15); wingR.position.set( 0.38, 1.06, -0.18); wingR.rotation.z = -0.92;
    bodyPivot.add(wingL, wingR);

    const armL = new THREE.Group(); armL.position.set(-0.34, 0.98, 0);
    const armR = new THREE.Group(); armR.position.set( 0.34, 0.98, 0);
    [armL, armR].forEach((ar, idx) => {
      const s = idx === 0 ? -1 : 1;
      const sode = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, 0.26), navyMat);
      sode.rotation.z = s * -0.28; sode.userData.skinPart = true;
      const sodeRim = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.27), goldMat); sodeRim.position.y = -0.07; sodeRim.rotation.z = s * -0.28;
      const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.052, 0.38, 10), blkMat); fore.position.y = -0.25;
      const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.18, 8), goldMat);
      hilt.rotation.x = Math.PI / 2; hilt.position.set(0, -0.44, 0.06);
      const tsuba = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.02, 10), goldMat);
      tsuba.rotation.x = Math.PI / 2; tsuba.position.set(0, -0.44, 0.15);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.058, 0.66), cyanGlow);
      blade.position.set(0, -0.44, 0.48);
      ar.add(sode, sodeRim, fore, hilt, tsuba, blade); bodyPivot.add(ar);
    });

    const headG = new THREE.Group(); headG.position.set(0, 1.25, 0.02);
    const faceMat = new THREE.MeshStandardMaterial({ map: getRobotFaceTex('tf_drift'), roughness: 0.24, emissive: 0xffffff, emissiveMap: getRobotFaceTex('tf_drift'), emissiveIntensity: 0.16 });
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.26, 0.24), [navyMat, navyMat, navyMat, navyMat, faceMat, navyMat]);
    const kabuto = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.15, 6), blkMat); kabuto.position.y = 0.17;
    [-1, 1].forEach(s => {
      const vHorn = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.26, 0.032), goldMat);
      vHorn.position.set(s * 0.10, 0.22, 0.13); vHorn.rotation.z = s * -0.62; headG.add(vHorn);
    });
    headG.add(head, kabuto); bodyPivot.add(headG);

    if (typeof addPedestal === 'function') addPedestal(g, 0x22d3ee, 0.46);
    const dz = makeDizzyRing(1.66); g.add(dz);
    g.userData.dizzyRing = dz; g.userData._bodyPivot = bodyPivot; g.userData._head = headG;
    g.userData._wingL = wingL; g.userData._wingR = wingR;
    g.userData.armL = armL; g.userData.armR = armR; g.userData.legL = legL; g.userData.legR = legR;
    return g;
  }

  // =======================================================================
  // 5. GRIMLOCK — HEAVY ARMORED TRUCK <-> MECHA-REX TITAN + PEDANG & FLAIL
  // =======================================================================
  function buildGrimlock(isEvolved, envMap) {
    const g = new THREE.Group();
    const goldArmor = makeArmorMat(0xd97706, envMap, 0.24, 0.62, 0.12);
    const hazardMat = new THREE.MeshStandardMaterial({
      map: getGrimlockHazardTex(), roughness: 0.28, metalness: 0.55, envMap,
      emissive: 0xffffff, emissiveMap: getGrimlockHazardTex(), emissiveIntensity: 0.10
    });
    const steelMat = makeArmorMat(0x475569, envMap, 0.34, 0.65, 0.05);
    const darkMat = makeArmorMat(0x1e293b, envMap, 0.55, 0.35, 0.02);
    const fireGlow = makeGlowMat(0xf97316, 0.98);
    const brightGold = makeArmorMat(0xfacc15, envMap, 0.16, 0.82, 0.14);

    if (!isEvolved) {
      // --- MODE TRUK: HEAVY TACTICAL JUGGERNAUT MONSTER TRUCK ---
      const bodyGeo = extrudeProfileCar([
        [-0.52, 0.06], [0.52, 0.06], [0.56, 0.30], [0.38, 0.56], [-0.42, 0.56], [-0.56, 0.36], [-0.56, 0.10]
      ], 0.62, 0.07);
      const body = new THREE.Mesh(bodyGeo, goldArmor);
      body.position.y = 0.14; body.castShadow = true; body.userData.skinPart = true;

      const sideArmorL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.30, 0.84), hazardMat); sideArmorL.position.set(-0.37, 0.42, -0.02);
      const sideArmorR = sideArmorL.clone(); sideArmorR.position.x = 0.37;
      const visorWin = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.18, 0.06), fireGlow);
      visorWin.position.set(0, 0.56, 0.49); visorWin.rotation.x = -0.35;
      const ramBar = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.15, 0.14), steelMat);
      ramBar.position.set(0, 0.29, 0.60);
      [-0.24, -0.08, 0.08, 0.24].forEach(tx => {
        const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.16, 5), brightGold);
        tooth.rotation.x = Math.PI / 2; tooth.position.set(tx, 0.29, 0.68); g.add(tooth);
      });
      // Lampu sorot atap + knalpot belakang kembar
      const lightBar = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.07, 0.08), darkMat);
      lightBar.position.set(0, 0.74, 0.22);
      [-0.16, 0, 0.16].forEach(lx => {
        const l = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), makeGlowMat(0xfef08a, 1.0));
        l.position.set(lx, 0.75, 0.27); g.add(l);
      });
      [-0.24, 0.24].forEach(px => {
        const vent = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.30), steelMat);
        vent.position.set(px, 0.74, -0.24); g.add(vent);
      });
      g.add(body, sideArmorL, sideArmorR, visorWin, ramBar, lightBar);

      addTfWheel(g, -0.40,  0.34, 0.195, 0.17, 0xfacc15, envMap, true);
      addTfWheel(g,  0.40,  0.34, 0.195, 0.17, 0xfacc15, envMap, true);
      addTfWheel(g, -0.40, -0.32, 0.205, 0.18, 0xfacc15, envMap, true);
      addTfWheel(g,  0.40, -0.32, 0.205, 0.18, 0xfacc15, envMap, true);

      if (typeof addPedestal === 'function') addPedestal(g, 0xd97706, 0.56);
      const dz = makeDizzyRing(1.12); g.add(dz); g.userData.dizzyRing = dz;
      return g;
    }

    // --- MODE ROBOT: MECHA-REX JUGGERNAUT TITAN + PEDANG API & WRECKING BALL ---
    const bodyPivot = new THREE.Group(); g.add(bodyPivot);

    const legL = new THREE.Group(); legL.position.set(-0.21, 0.52, 0);
    const legR = new THREE.Group(); legR.position.set( 0.21, 0.52, 0);
    [legL, legR].forEach(lg => {
      const th = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.24, 0.25), steelMat); th.position.y = -0.10;
      const shin = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.30, 0.29), hazardMat); shin.position.y = -0.33; shin.userData.skinPart = true;
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.12, 0.38), darkMat); foot.position.set(0, -0.47, 0.06);
      [-0.08, 0.08].forEach(cx => {
        const claw = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.12, 5), brightGold);
        claw.rotation.x = Math.PI / 2; claw.position.set(cx, -0.49, 0.27); lg.add(claw);
      });
      lg.add(th, shin, foot); bodyPivot.add(lg);
    });

    const belly = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.28, 12), steelMat); belly.position.y = 0.64;
    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.44, 16, 14), goldArmor);
    chest.scale.set(1.18, 0.90, 0.94); chest.position.set(0, 0.96, 0.02); chest.userData.skinPart = true;
    const reactor = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), fireGlow); reactor.position.set(0, 0.98, 0.42);
    [-0.32, 0.32].forEach(px => {
      const pod = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.38, 0.24), steelMat);
      pod.position.set(px, 1.28, -0.22); pod.rotation.x = -0.25; bodyPivot.add(pod);
    });
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.64, 6), steelMat);
    tail.rotation.x = -1.2; tail.position.set(0, 0.60, -0.46);
    bodyPivot.add(belly, chest, reactor, tail);

    const armL = new THREE.Group(); armL.position.set(-0.52, 1.00, 0);
    const armR = new THREE.Group(); armR.position.set( 0.52, 1.00, 0);
    [armL, armR].forEach((ar, idx) => {
      const sh = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 10), goldArmor); sh.userData.skinPart = true;
      const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.44, 10), steelMat); fore.position.y = -0.26;
      ar.add(sh, fore);
      if (idx === 0) {
        const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.36, 6), darkMat);
        chain.rotation.x = Math.PI / 2; chain.position.set(0, -0.45, 0.18);
        const wBall = new THREE.Mesh(new THREE.DodecahedronGeometry(0.19, 0), goldArmor);
        wBall.position.set(0, -0.45, 0.44);
        ar.add(chain, wBall); g.userData._wreckBall = wBall;
      } else {
        const hilt = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.07, 0.09), brightGold); hilt.position.set(0, -0.47, 0.10);
        const sword = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.12, 0.72), fireGlow); sword.position.set(0, -0.47, 0.48);
        ar.add(hilt, sword);
      }
      bodyPivot.add(ar);
    });

    const headG = new THREE.Group(); headG.position.set(0, 1.36, 0.06);
    const faceMat = new THREE.MeshStandardMaterial({ map: getRobotFaceTex('tf_grimlock'), roughness: 0.26, emissive: 0xffffff, emissiveMap: getRobotFaceTex('tf_grimlock'), emissiveIntensity: 0.18 });
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.26, 0.26), [steelMat, steelMat, brightGold, steelMat, faceMat, steelMat]);
    const crown = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.20, 4), brightGold);
    crown.rotation.y = Math.PI / 4; crown.position.set(0, 0.21, 0.02);
    headG.add(head, crown); bodyPivot.add(headG);

    if (typeof addPedestal === 'function') addPedestal(g, 0xd97706, 0.54);
    const dz = makeDizzyRing(1.74); g.add(dz);
    g.userData.dizzyRing = dz; g.userData._bodyPivot = bodyPivot; g.userData._head = headG; g.userData._tail = tail;
    g.userData.armL = armL; g.userData.armR = armR; g.userData.legL = legL; g.userData.legR = legR;
    return g;
  }

  // =======================================================================
  // 6. ROUTER KE createCuteCharacterMesh + ANIMASI IDLE RINGAN 60FPS
  // =======================================================================
  function buildUpgradedTransformer(char, isEvolved, envMap) {
    const useEnv = envMap || window.charEnvMap || null;
    let mesh;
    if (char.id === 'tf_optimus') mesh = buildOptimus(isEvolved, useEnv);
    else if (char.id === 'tf_bumblebee') mesh = buildBumblebee(isEvolved, useEnv);
    else if (char.id === 'tf_megatron') mesh = buildMegatron(isEvolved, useEnv);
    else if (char.id === 'tf_drift') mesh = buildDrift(isEvolved, useEnv);
    else mesh = buildGrimlock(isEvolved, useEnv);

    mesh.traverse(obj => { if (obj.isMesh) obj.castShadow = true; });
    if (char._overrideSkinHex !== undefined && char._overrideSkinHex !== null) {
      applyTfSkin(mesh, char._overrideSkinHex);
    }
    mesh.userData._isUpgradedTF = true;
    return mesh;
  }

  if (typeof createCuteCharacterMesh === 'function') {
    const _prevCreateTF = createCuteCharacterMesh;
    createCuteCharacterMesh = function (char, isEvolved = false, envMap = null) {
      if (char && char.isTransformer) {
        return buildUpgradedTransformer(char, isEvolved, envMap);
      }
      return _prevCreateTF(char, isEvolved, envMap);
    };
  }

  function animateOneTF(mesh, t) {
    if (!mesh || !mesh.userData || !mesh.userData._isUpgradedTF) return;
    const ud = mesh.userData;
    if (ud._sirenL && ud._sirenR) {
      const blink = Math.sin(t * 14) > 0;
      ud._sirenL.material.emissiveIntensity = blink ? 1.3 : 0.25;
      ud._sirenR.material.emissiveIntensity = blink ? 0.25 : 1.3;
    }
    if (ud._wreckBall) {
      ud._wreckBall.rotation.y = t * 2.4;
      ud._wreckBall.rotation.x = t * 1.8;
    }
  }

  function tfIdleLoop(now) {
    requestAnimationFrame(tfIdleLoop);
    const t = now * 0.001;
    if (Array.isArray(players)) {
      for (let i = 0; i < players.length; i++) {
        if (players[i] && players[i].mesh) animateOneTF(players[i].mesh, t);
      }
    }
    if (typeof isCharPickerOpen !== 'undefined' && isCharPickerOpen && typeof previewMesh !== 'undefined' && previewMesh) {
      animateOneTF(previewMesh, t);
    }
  }
  requestAnimationFrame(tfIdleLoop);
})();
