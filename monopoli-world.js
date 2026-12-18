// =========================================================================
// MONOPOLI-WORLD.JS — PAPAN 3D 40 PETAK INDONESIA + RUMAH/HOTEL 3D + DADU 3D
// =========================================================================
(function () {
  let scene, camera, renderer, controls, envMap = null;
  let boardGroup = new THREE.Group();
  let envGroup = new THREE.Group();
  let buildingGroups = [];
  let tileAnchors = [];
  let diceMeshes = [];
  let fxParticles = [];
  let activeTurnRing = null;
  let currentArenaId = 'nusantara';

  let camMode = 'santai'; // 'santai' | 'papan'
  let camTargetPos = new THREE.Vector3(0, 22, 22);
  let ctrlTargetPos = new THREE.Vector3(0, 0.3, 0);
  let isCamLerping = false;
  let isShakingDice = false;
  const clock = new THREE.Clock();

  const CORNER_POS = 9.125;
  const SIDE_W = 1.75;
  const SIDE_D = 2.50;
  const CORNER_S = 2.50;

  function getTileLayout(idx) {
    if (idx === 0)  return { x:  CORNER_POS, z:  CORNER_POS, rotY: 0,            w: CORNER_S, d: CORNER_S, isCorner: true };
    if (idx === 10) return { x: -CORNER_POS, z:  CORNER_POS, rotY: 0,            w: CORNER_S, d: CORNER_S, isCorner: true };
    if (idx === 20) return { x: -CORNER_POS, z: -CORNER_POS, rotY: 0,            w: CORNER_S, d: CORNER_S, isCorner: true };
    if (idx === 30) return { x:  CORNER_POS, z: -CORNER_POS, rotY: 0,            w: CORNER_S, d: CORNER_S, isCorner: true };

    if (idx > 0 && idx < 10) {
      return { x: 8.75 - idx * SIDE_W, z: CORNER_POS, rotY: 0, w: SIDE_W, d: SIDE_D, isCorner: false };
    }
    if (idx > 10 && idx < 20) {
      const k = idx - 10;
      return { x: -CORNER_POS, z: 8.75 - k * SIDE_W, rotY: -Math.PI / 2, w: SIDE_W, d: SIDE_D, isCorner: false };
    }
    if (idx > 20 && idx < 30) {
      const k = idx - 20;
      return { x: -8.75 + k * SIDE_W, z: -CORNER_POS, rotY: Math.PI, w: SIDE_W, d: SIDE_D, isCorner: false };
    }
    const k = idx - 30;
    return { x: CORNER_POS, z: -8.75 + k * SIDE_W, rotY: Math.PI / 2, w: SIDE_W, d: SIDE_D, isCorner: false };
  }

  function createTileCanvasTexture(tile) {
    const isCorner = tile.id % 10 === 0;
    const c = document.createElement('canvas');
    c.width = isCorner ? 256 : 196;
    c.height = 256;
    const ctx = c.getContext('2d');

    // Latar kertas monopoli cerah
    ctx.fillStyle = tile.type === 'start' ? '#fef08a'
      : tile.type === 'jail' ? '#fed7aa'
      : tile.type === 'parking' ? '#bbf7d0'
      : tile.type === 'gotojail' ? '#fecaca'
      : '#f8fafc';
    ctx.fillRect(0, 0, c.width, c.height);

    // Bingkai luar petak
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, c.width - 8, c.height - 8);

    if (tile.type === 'city') {
      const grp = window.MONO_GROUPS[tile.group];
      ctx.fillStyle = grp ? grp.color : '#64748b';
      ctx.fillRect(8, 8, c.width - 16, 62);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(8, 70); ctx.lineTo(c.width - 8, 70); ctx.stroke();

      ctx.fillStyle = '#0f172a';
      ctx.font = '900 24px Nunito, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const words = tile.short.split(' ');
      if (words.length > 1) {
        ctx.fillText(words[0], c.width / 2, 118);
        ctx.fillText(words.slice(1).join(' '), c.width / 2, 146);
      } else {
        ctx.fillText(tile.short, c.width / 2, 132);
      }

      ctx.fillStyle = '#0369a1';
      ctx.font = '900 22px Nunito, sans-serif';
      ctx.fillText(window.formatRpShort(tile.price), c.width / 2, 214);
    } else if (isCorner) {
      ctx.font = '86px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(tile.icon || '🏁', c.width / 2, 92);

      ctx.fillStyle = '#0f172a';
      ctx.font = '900 30px Fredoka, sans-serif';
      ctx.fillText(tile.short, c.width / 2, 166);

      if (tile.sub) {
        ctx.fillStyle = '#b91c1c';
        ctx.font = '900 22px Nunito, sans-serif';
        ctx.fillText(tile.sub, c.width / 2, 212);
      }
    } else {
      // Transportasi, Utilitas, Dana Umum, Kesempatan, Pajak
      ctx.fillStyle = tile.type === 'dana' ? '#0284c7'
        : tile.type === 'kesempatan' ? '#ea580c'
        : tile.type === 'tax' ? '#be123c'
        : '#334155';
      ctx.font = '900 22px Nunito, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const words = tile.short.split(' ');
      if (words.length > 1) {
        ctx.fillText(words[0], c.width / 2, 34);
        ctx.fillText(words.slice(1).join(' '), c.width / 2, 58);
      } else {
        ctx.fillText(tile.short, c.width / 2, 46);
      }

      ctx.font = '68px sans-serif';
      ctx.fillText(tile.icon || '✨', c.width / 2, 132);

      const bottomText = tile.price
        ? window.formatRpShort(tile.price)
        : (tile.amount ? ('-' + window.formatRpShort(tile.amount)) : 'AMBIL KARTU');
      ctx.fillStyle = tile.amount ? '#dc2626' : '#0f172a';
      ctx.font = '900 21px Nunito, sans-serif';
      ctx.fillText(bottomText, c.width / 2, 216);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  }

  function createCenterBoardTexture(arena) {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 512;
    const ctx = c.getContext('2d');

    ctx.fillStyle = '#' + new THREE.Color(arena.boardBg).getHexString();
    ctx.fillRect(0, 0, 512, 512);

    // Garis bingkai elegan
    ctx.strokeStyle = 'rgba(15,23,42,0.18)';
    ctx.lineWidth = 10;
    ctx.strokeRect(18, 18, 476, 476);

    // Pita merah Monopoli Indonesia di tengah
    ctx.save();
    ctx.translate(256, 256);
    ctx.rotate(-Math.PI / 4);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(-210, -56, 420, 112);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 8;
    ctx.strokeRect(-204, -50, 408, 100);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 54px Fredoka, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('MONOPOLI', 0, -8);
    ctx.fillStyle = '#fef08a';
    ctx.font = '900 22px Nunito, sans-serif';
    ctx.fillText('KELILING INDONESIA 3D', 0, 32);
    ctx.restore();

    // Area label tumpukan kartu
    ctx.fillStyle = 'rgba(2, 132, 199, 0.14)';
    ctx.fillRect(46, 52, 150, 102);
    ctx.strokeStyle = '#0284c7'; ctx.lineWidth = 4;
    ctx.strokeRect(46, 52, 150, 102);
    ctx.fillStyle = '#0369a1'; ctx.font = '900 18px Nunito, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('DANA UMUM', 121, 108);

    ctx.fillStyle = 'rgba(234, 88, 12, 0.14)';
    ctx.fillRect(316, 358, 150, 102);
    ctx.strokeStyle = '#ea580c'; ctx.lineWidth = 4;
    ctx.strokeRect(316, 358, 150, 102);
    ctx.fillStyle = '#c2410c'; ctx.font = '900 18px Nunito, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('KESEMPATAN', 391, 414);

    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  }

  function buildBoard3D(arena) {
    while (boardGroup.children.length) boardGroup.remove(boardGroup.children[0]);
    buildingGroups = new Array(40).fill(null);
    tileAnchors = new Array(40).fill(null);

    // Alas Bingkai Papan Besar
    const baseMat = new THREE.MeshStandardMaterial({ color: arena.rim, roughness: 0.45, metalness: 0.2 });
    const baseMesh = new THREE.Mesh(new THREE.BoxGeometry(21.4, 0.7, 21.4), baseMat);
    baseMesh.position.y = -0.15;
    baseMesh.receiveShadow = true;
    boardGroup.add(baseMesh);

    // Papan Tengah Berlogo
    const centerMat = new THREE.MeshStandardMaterial({ map: createCenterBoardTexture(arena), roughness: 0.55 });
    const centerMesh = new THREE.Mesh(new THREE.BoxGeometry(15.72, 0.44, 15.72), [
      baseMat, baseMat, centerMat, baseMat, baseMat, baseMat
    ]);
    centerMesh.position.y = 0.02;
    centerMesh.receiveShadow = true;
    boardGroup.add(centerMesh);

    // 2 Tumpukan Kartu 3D Fisik di Tengah Papan (Dana Umum Biru & Kesempatan Oranye)
    const stackDana = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.42, 2.0),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35 })
    );
    stackDana.position.set(-4.1, 0.44, -4.1);
    stackDana.rotation.y = Math.PI / 4;
    stackDana.castShadow = true;

    const stackKes = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.42, 2.0),
      new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.35 })
    );
    stackKes.position.set(4.1, 0.44, 4.1);
    stackKes.rotation.y = Math.PI / 4;
    stackKes.castShadow = true;
    boardGroup.add(stackDana, stackKes);

    // 40 Petak Keliling Indonesia
    const sideMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 });
    window.MONO_TILES.forEach((tile, idx) => {
      const lay = getTileLayout(idx);
      const tGroup = new THREE.Group();
      tGroup.position.set(lay.x, 0.25, lay.z);
      tGroup.rotation.y = lay.rotY;

      const topMat = new THREE.MeshStandardMaterial({ map: createTileCanvasTexture(tile), roughness: 0.52 });
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(lay.w - 0.04, 0.26, lay.d - 0.04),
        [sideMat, sideMat, topMat, sideMat, sideMat, sideMat]
      );
      mesh.position.y = -0.13;
      mesh.receiveShadow = true;
      tGroup.add(mesh);

      const bGrp = new THREE.Group();
      tGroup.add(bGrp);
      buildingGroups[idx] = bGrp;
      tileAnchors[idx] = { x: lay.x, y: 0.26, z: lay.z, rotY: lay.rotY, isCorner: lay.isCorner };
      boardGroup.add(tGroup);
    });
  }

  function buildEnvironment3D(arena) {
    while (envGroup.children.length) envGroup.remove(envGroup.children[0]);
    scene.background = new THREE.Color(arena.sky);
    scene.fog = new THREE.Fog(arena.fog, 36, 92);

    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(65, 36),
      new THREE.MeshStandardMaterial({ color: arena.ground, roughness: 0.85 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.52;
    floor.receiveShadow = true;
    envGroup.add(floor);

    // Dekorasi keliling papan (pohon / gedung kota / pulau / bukit salju)
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2 + 0.15;
      const r = 17.5 + (i % 3) * 3.8;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;

      if (arena.id === 'kota') {
        const h = 3.5 + (i % 4) * 2.2;
        const b = new THREE.Mesh(
          new THREE.BoxGeometry(2.2, h, 2.2),
          new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0x334155 : 0x1e293b, roughness: 0.35, metalness: 0.4 })
        );
        b.position.set(x, h / 2 - 0.5, z);
        const topGlow = new THREE.Mesh(
          new THREE.BoxGeometry(2.26, 0.22, 2.26),
          new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0x38bdf8 : 0xfacc15 })
        );
        topGlow.position.set(x, h - 0.45, z);
        envGroup.add(b, topGlow);
      } else if (arena.id === 'salju') {
        const h = 3.2 + (i % 3) * 1.4;
        const pine = new THREE.Mesh(
          new THREE.ConeGeometry(1.3, h, 7),
          new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0xe0f2fe : 0x0f766e, roughness: 0.65 })
        );
        pine.position.set(x, h / 2 - 0.5, z);
        envGroup.add(pine);
      } else {
        // Pohon Tropis Nusantara / Pantai
        const trunk = new THREE.Mesh(
          new THREE.CylinderGeometry(0.18, 0.28, 2.2, 8),
          new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 })
        );
        trunk.position.set(x, 0.6, z);
        const crown = new THREE.Mesh(
          new THREE.DodecahedronGeometry(1.25, 0),
          new THREE.MeshStandardMaterial({ color: arena.id === 'pantai' ? 0x10b981 : 0x16a34a, roughness: 0.65 })
        );
        crown.position.set(x, 2.2, z);
        envGroup.add(trunk, crown);
      }
    }
  }

  function updateTileBuilding(tileIdx, ownerColorHex, houses, isMortgaged) {
    const grp = buildingGroups[tileIdx];
    if (!grp) return;
    while (grp.children.length) grp.remove(grp.children[0]);
    if (ownerColorHex === null || ownerColorHex === undefined) return;

    // Strip / bendera warna pemilik di sisi luar petak
    const stripMat = new THREE.MeshStandardMaterial({
      color: isMortgaged ? 0x64748b : ownerColorHex,
      emissive: isMortgaged ? 0x000000 : ownerColorHex,
      emissiveIntensity: 0.25,
      roughness: 0.35
    });
    const strip = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.09, 0.22), stripMat);
    strip.position.set(0, 0.05, 1.08);
    grp.add(strip);

    if (isMortgaged || houses <= 0) return;

    if (houses >= 5) {
      // HOTEL MERAH 3D MEGAH!
      const hBody = new THREE.Mesh(
        new THREE.BoxGeometry(0.82, 0.68, 0.44),
        new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.28, metalness: 0.15 })
      );
      hBody.position.set(0, 0.34, -0.88);
      hBody.castShadow = true;
      const hRoof = new THREE.Mesh(
        new THREE.ConeGeometry(0.60, 0.30, 4),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.22, metalness: 0.5 })
      );
      hRoof.rotation.y = Math.PI / 4;
      hRoof.position.set(0, 0.82, -0.88);
      grp.add(hBody, hRoof);
    } else {
      // 1-4 RUMAH HIJAU 3D!
      const wallMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.35 });
      const roofMat = new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.45 });
      const spacing = 0.36;
      const startX = -((houses - 1) * spacing) / 2;
      for (let i = 0; i < houses; i++) {
        const hx = startX + i * spacing;
        const house = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.26, 0.28), wallMat);
        house.position.set(hx, 0.13, -0.88);
        house.castShadow = true;
        const roof = new THREE.Mesh(new THREE.ConeGeometry(0.23, 0.18, 4), roofMat);
        roof.rotation.y = Math.PI / 4;
        roof.position.set(hx, 0.35, -0.88);
        grp.add(house, roof);
      }
    }
  }

  // =========================================================================
  // DADU 3D (2 DADU REALISTIS DI TENGAH PAPAN)
  // =========================================================================
  function makeDieFaceTex(val) {
    const c = document.createElement('canvas'); c.width = 128; c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 8; ctx.strokeRect(4, 4, 120, 120);
    const pips = {
      1: [[64, 64]],
      2: [[36, 36], [92, 92]],
      3: [[34, 34], [64, 64], [94, 94]],
      4: [[36, 36], [92, 36], [36, 92], [92, 92]],
      5: [[34, 34], [94, 34], [64, 64], [34, 94], [94, 94]],
      6: [[36, 30], [92, 30], [36, 64], [92, 64], [36, 98], [92, 98]]
    }[val] || [];
    ctx.fillStyle = val === 1 ? '#dc2626' : '#0f172a';
    pips.forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, val === 1 ? 16 : 11, 0, Math.PI * 2); ctx.fill(); });
    return new THREE.CanvasTexture(c);
  }

  function buildDice3D() {
    // Urutan material BoxGeometry: [+X:3, -X:4, +Y:1, -Y:6, +Z:2, -Z:5]
    const faceVals = [3, 4, 1, 6, 2, 5];
    const mats = faceVals.map(v => new THREE.MeshStandardMaterial({ map: makeDieFaceTex(v), roughness: 0.25 }));
    diceMeshes = [];
    for (let i = 0; i < 2; i++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.15, 1.15), mats);
      m.position.set(i === 0 ? -1.1 : 1.1, 0.82, 0);
      m.castShadow = true;
      scene.add(m);
      diceMeshes.push(m);
    }
  }

  function getDieEulerForTop(val) {
    // Agar angka 'val' berada tepat menghadap ke ATAS (+Y)
    switch (val) {
      case 1: return new THREE.Euler(0, 0, 0);
      case 6: return new THREE.Euler(Math.PI, 0, 0);
      case 2: return new THREE.Euler(-Math.PI / 2, 0, 0);
      case 5: return new THREE.Euler(Math.PI / 2, 0, 0);
      case 3: return new THREE.Euler(0, 0, Math.PI / 2);
      case 4: return new THREE.Euler(0, 0, -Math.PI / 2);
      default: return new THREE.Euler(0, 0, 0);
    }
  }

  function animateDice3D(d1, d2) {
    return new Promise(resolve => {
      isShakingDice = true;
      const targets = [getDieEulerForTop(d1), getDieEulerForTop(d2)];
      const endPos = [new THREE.Vector3(-1.35, 0.84, 0.35), new THREE.Vector3(1.35, 0.84, -0.35)];
      const startPos = [new THREE.Vector3(-4.2, 5.2, 2.2), new THREE.Vector3(4.2, 5.2, -2.2)];
      const spins = [new THREE.Vector3(Math.PI * 6, Math.PI * 4, Math.PI * 2), new THREE.Vector3(Math.PI * 4, Math.PI * 6, -Math.PI * 2)];
      const dur = 1150;
      let t0 = null, b1 = false, b2 = false;

      if (window.sfx && sfx.playDiceRattle) sfx.playDiceRattle();

      function step(now) {
        if (t0 === null) t0 = now;
        const t = Math.min(1, (now - t0) / dur);
        const ease = 1 - Math.pow(1 - t, 2.6);

        let bounce = 0;
        if (t < 0.55) bounce = Math.sin((t / 0.55) * Math.PI) * 3.8;
        else if (t < 0.82) {
          if (!b1) { b1 = true; if (window.sfx && sfx.playDiceBounce) sfx.playDiceBounce(0.9); }
          bounce = Math.sin(((t - 0.55) / 0.27) * Math.PI) * 1.1;
        } else {
          if (!b2) { b2 = true; if (window.sfx && sfx.playDiceBounce) sfx.playDiceBounce(0.45); }
          bounce = Math.sin(((t - 0.82) / 0.18) * Math.PI) * 0.32;
        }

        const rem = 1 - ease;
        for (let i = 0; i < 2; i++) {
          const m = diceMeshes[i];
          m.position.lerpVectors(startPos[i], endPos[i], ease);
          m.position.y = endPos[i].y + bounce;
          m.rotation.set(
            targets[i].x + spins[i].x * rem,
            targets[i].y + spins[i].y * rem,
            targets[i].z + spins[i].z * rem
          );
        }

        if (t < 1) requestAnimationFrame(step);
        else {
          for (let i = 0; i < 2; i++) {
            diceMeshes[i].position.copy(endPos[i]);
            diceMeshes[i].rotation.copy(targets[i]);
          }
          isShakingDice = false;
          resolve();
        }
      }
      requestAnimationFrame(step);
    });
  }

  function spawnCoinBurst(pos, hexColor = 0xfacc15, count = 16) {
    const geo = new THREE.OctahedronGeometry(0.14, 0);
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: hexColor, transparent: true, opacity: 1 }));
      m.position.set(pos.x, pos.y + 0.8, pos.z);
      const a = Math.random() * Math.PI * 2;
      const spd = 1.6 + Math.random() * 2.4;
      m.userData = { vel: new THREE.Vector3(Math.cos(a) * spd, 3.2 + Math.random() * 2.8, Math.sin(a) * spd), life: 1.0 };
      scene.add(m);
      fxParticles.push(m);
    }
  }

  function getTileWorldPos(tileIdx) {
    const anc = tileAnchors[tileIdx] || { x: CORNER_POS, y: 0.26, z: CORNER_POS };
    return new THREE.Vector3(anc.x, anc.y, anc.z);
  }

  function getPlayerTilePos(tileIdx, playerSlot) {
    const base = getTileWorldPos(tileIdx);
    const offsets = [
      [-0.42, -0.35],
      [ 0.42, -0.35],
      [-0.42,  0.42],
      [ 0.42,  0.42]
    ];
    const off = offsets[playerSlot % 4];
    return new THREE.Vector3(base.x + off[0], base.y, base.z + off[1]);
  }

  function focusOnPos(vec, close = false) {
    if (camMode === 'papan') return;
    const isPort = window.innerHeight > window.innerWidth;
    ctrlTargetPos.set(vec.x * 0.72, vec.y + 0.4, vec.z * 0.72);
    camTargetPos.set(
      vec.x * 0.65,
      close ? (isPort ? 14.5 : 11.0) : (isPort ? 22.0 : 16.5),
      vec.z * 0.65 + (close ? (isPort ? 13.5 : 10.5) : (isPort ? 18.0 : 14.5))
    );
    isCamLerping = true;
  }

  function resetCamera() {
    const isPort = window.innerHeight > window.innerWidth;
    ctrlTargetPos.set(0, 0.2, 0);
    camTargetPos.set(0, isPort ? 28.0 : 21.5, isPort ? 25.0 : 19.5);
    isCamLerping = true;
  }

  function setCameraMode(mode) {
    camMode = mode === 'papan' ? 'papan' : 'santai';
    if (camMode === 'papan') resetCamera();
  }

  function applyArena(arenaId) {
    currentArenaId = window.MONO_ARENAS[arenaId] ? arenaId : 'nusantara';
    const arena = window.MONO_ARENAS[currentArenaId];
    buildBoard3D(arena);
    buildEnvironment3D(arena);
  }

  function init(canvasEl) {
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(44, window.innerWidth / window.innerHeight, 0.1, 200);
    camera.position.set(0, 22, 20);

    renderer = new THREE.WebGLRenderer({ canvas: canvasEl, antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;

    if (typeof createStudioEnvMap === 'function') {
      envMap = createStudioEnvMap(renderer);
      window.charEnvMap = envMap;
    }

    scene.add(new THREE.AmbientLight(0xffffff, 0.62));
    scene.add(new THREE.HemisphereLight(0xffffff, 0x94a3b8, 0.55));
    const dir = new THREE.DirectionalLight(0xfffbeb, 0.95);
    dir.position.set(16, 28, 18);
    dir.castShadow = true;
    dir.shadow.mapSize.set(1024, 1024);
    dir.shadow.camera.left = -16; dir.shadow.camera.right = 16;
    dir.shadow.camera.top = 16; dir.shadow.camera.bottom = -16;
    scene.add(dir);

    controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI / 2.15;
    controls.minDistance = 8;
    controls.maxDistance = 42;
    controls.addEventListener('start', () => { isCamLerping = false; });

    scene.add(envGroup, boardGroup);
    buildDice3D();

    activeTurnRing = new THREE.Mesh(
      new THREE.RingGeometry(0.55, 0.72, 24),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
    );
    activeTurnRing.rotation.x = -Math.PI / 2;
    activeTurnRing.visible = false;
    scene.add(activeTurnRing);

    applyArena('nusantara');
    resetCamera();

    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });

    function loop() {
      requestAnimationFrame(loop);
      const dt = Math.min(0.05, clock.getDelta());
      const elapsed = clock.getElapsedTime();

      if (isCamLerping) {
        const a = 1 - Math.exp(-4.5 * dt);
        camera.position.lerp(camTargetPos, a);
        controls.target.lerp(ctrlTargetPos, a);
        if (camera.position.distanceTo(camTargetPos) < 0.08) isCamLerping = false;
      }

      if (document.body.classList.contains('in-setup')) {
        const ang = elapsed * 0.14;
        camera.position.set(Math.sin(ang) * 23, 17.5, Math.cos(ang) * 23);
        controls.target.set(0, 0.2, 0);
      }

      // Animasi napas ringan bidak pemain & cincin giliran aktif
      if (Array.isArray(window.players) && window.players.length) {
        const curP = window.players[window.currentPlayerIdx];
        if (curP && curP.mesh && !curP.bankrupt) {
          activeTurnRing.visible = true;
          activeTurnRing.position.set(curP.mesh.position.x, curP.mesh.position.y + 0.04, curP.mesh.position.z);
          activeTurnRing.scale.setScalar(1 + Math.sin(elapsed * 5) * 0.10);
        } else {
          activeTurnRing.visible = false;
        }
        window.players.forEach((p, idx) => {
          if (!p.mesh || p.bankrupt || p._moving) return;
          const isFlyer = p.char && (p.char.isDragon || p.char.id === 'ironman' || p.char.id === 'thor' || p.char.id === 'jl_superman');
          if (isFlyer) p.mesh.position.y = 0.45 + Math.sin(elapsed * 3 + idx) * 0.10;
        });
      }

      for (let i = fxParticles.length - 1; i >= 0; i--) {
        const pt = fxParticles[i];
        pt.userData.vel.y -= 8.5 * dt;
        pt.position.addScaledVector(pt.userData.vel, dt);
        pt.rotation.x += 5 * dt; pt.rotation.y += 5 * dt;
        pt.userData.life -= 1.35 * dt;
        pt.material.opacity = Math.max(0, pt.userData.life);
        if (pt.userData.life <= 0) {
          scene.remove(pt);
          pt.material.dispose();
          fxParticles.splice(i, 1);
        }
      }

      controls.update();
      renderer.render(scene, camera);
    }
    loop();
  }

  window.MonoWorld = {
    init,
    applyArena,
    getTileWorldPos,
    getPlayerTilePos,
    updateTileBuilding,
    animateDice3D,
    spawnCoinBurst,
    focusOnPos,
    resetCamera,
    setCameraMode,
    getCurrentArena: () => currentArenaId,
    getEnvMap: () => envMap,
    addMesh: (m) => scene && scene.add(m),
    removeMesh: (m) => scene && scene.remove(m)
  };
})();
