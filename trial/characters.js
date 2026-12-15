// =========================================================================
// 40 KARAKTER 3D DETAIL (AVENGERS, POKÉMON, GUGU, NAGA, MOBIL, HEWAN, NARUTO, SPONGEBOB)
// =========================================================================
let _contactShadowTex = null;
function getContactShadowTexture() {
  if (_contactShadowTex) return _contactShadowTex;
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  g.addColorStop(0.0, 'rgba(15, 23, 42, 0.52)');
  g.addColorStop(0.55, 'rgba(15, 23, 42, 0.22)');
  g.addColorStop(1.0, 'rgba(15, 23, 42, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  _contactShadowTex = new THREE.CanvasTexture(c);
  return _contactShadowTex;
}

function addPedestal(group, hexColor, radius = 0.41) {
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(radius * 1.18, 28),
    new THREE.MeshBasicMaterial({
      map: getContactShadowTexture(),
      transparent: true,
      depthWrite: false
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.012;

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(radius * 0.88, radius * 1.03, 32),
    new THREE.MeshStandardMaterial({
      color: hexColor,
      emissive: hexColor,
      emissiveIntensity: 0.32,
      roughness: 0.28,
      metalness: 0.15,
      side: THREE.DoubleSide
    })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.018;
  group.add(shadow, ring);
}

function addDizzyRing(group, yPos = 1.54) {
  const dizzyRing = new THREE.Group();
  dizzyRing.position.y = yPos;
  dizzyRing.visible = false;
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const star = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.085, 0),
      new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xfacc15 : 0xf472b6 })
    );
    star.position.set(Math.cos(a) * 0.35, 0, Math.sin(a) * 0.35);
    dizzyRing.add(star);
  }
  group.add(dizzyRing);
  group.userData.dizzyRing = dizzyRing;
}

function addEvolutionAura(group, colorHex = 0xfacc15, crownY = 1.44, addCrown = true) {
  const aura = new THREE.Group();
  const ring1 = new THREE.Mesh(
    new THREE.TorusGeometry(0.56, 0.032, 12, 32),
    new THREE.MeshBasicMaterial({ color: colorHex })
  );
  ring1.rotation.x = Math.PI / 2;
  ring1.position.y = 0.14;
  aura.add(ring1);

  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const orb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.072, 0),
      new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xfef08a : colorHex })
    );
    orb.position.set(Math.cos(a) * 0.56, 0.26 + (i % 2) * 0.15, Math.sin(a) * 0.56);
    aura.add(orb);
  }
  group.add(aura);
  group.userData.evoAura = aura;

  if (addCrown) {
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.45, roughness: 0.22 });
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.11, 0.14, 12), goldMat);
    crown.position.set(0, crownY, 0);
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    gem.position.set(0, crownY + 0.10, 0);
    group.add(crown, gem);
  }
}

// -------------------------------------------------------------------------
// 0. 5 KARAKTER AVENGERS 3D PROPORSI HEROIK & DETAIL REALISTIS
// -------------------------------------------------------------------------
function createCapShieldTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  const drawCircle = (r, col) => {
    ctx.beginPath(); ctx.arc(128, 128, r, 0, Math.PI * 2);
    ctx.fillStyle = col; ctx.fill();
  };
  drawCircle(126, '#dc2626');
  drawCircle(100, '#f8fafc');
  drawCircle(74, '#dc2626');
  drawCircle(48, '#1d4ed8');

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const aOut = (i * 72 - 90) * Math.PI / 180;
    const aIn = ((i * 72 + 36) - 90) * Math.PI / 180;
    const ox = 128 + Math.cos(aOut) * 38, oy = 128 + Math.sin(aOut) * 38;
    const ix = 128 + Math.cos(aIn) * 15, iy = 128 + Math.sin(aIn) * 15;
    if (i === 0) ctx.moveTo(ox, oy); else ctx.lineTo(ox, oy);
    ctx.lineTo(ix, iy);
  }
  ctx.closePath(); ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 4;
  return tex;
}

function createSpiderWebTexture(isGold = false) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = isGold ? '#b91c1c' : '#dc2626';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = isGold ? 'rgba(250,204,21,0.55)' : 'rgba(15,23,42,0.55)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 8; i++) {
    const pos = i * 32;
    ctx.beginPath(); ctx.moveTo(pos, 0); ctx.lineTo(pos, 256); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, pos); ctx.lineTo(256, pos); ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

function buildMjolnirMesh(isStormbreaker = false) {
  const hammer = new THREE.Group();
  const metalMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.45, roughness: 0.25 });
  const gripMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.55 });
  const glowMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

  if (!isStormbreaker) {
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.03, 0.36, 12), gripMat);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.28), metalMat);
    head.position.y = 0.22;
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.03, 0.29), glowMat);
    band.position.y = 0.22;
    hammer.add(handle, head, band);
  } else {
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.035, 0.56, 12), gripMat);
    handle.position.y = 0.08;
    const axeBlade = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.04, 16), metalMat);
    axeBlade.rotation.z = Math.PI / 2; axeBlade.scale.set(1.3, 1, 1.4); axeBlade.position.set(0, 0.34, 0.12);
    const backHammer = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.14, 0.18), metalMat);
    backHammer.position.set(0, 0.34, -0.08);
    const edgeGlow = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.016, 8, 18), glowMat);
    edgeGlow.rotation.y = Math.PI / 2; edgeGlow.position.set(0, 0.34, 0.12);
    hammer.add(handle, axeBlade, backHammer, edgeGlow);
  }
  return hammer;
}

function createAvengerFaceTexture(charId, isEvolved) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');

  if (charId === 'ironman') {
    ctx.fillStyle = '#dc2626'; ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(64, 48); ctx.lineTo(192, 48); ctx.lineTo(208, 128);
    ctx.lineTo(178, 214); ctx.lineTo(78, 214); ctx.lineTo(48, 128);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#7f1d1d'; ctx.lineWidth = 6; ctx.stroke();
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath(); ctx.moveTo(68, 114); ctx.lineTo(114, 124); ctx.lineTo(110, 140); ctx.lineTo(70, 132); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(188, 114); ctx.lineTo(142, 124); ctx.lineTo(146, 140); ctx.lineTo(186, 132); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#7f1d1d'; ctx.fillRect(92, 182, 72, 9);
  } else if (charId === 'spiderman') {
    ctx.fillStyle = isEvolved ? '#dc2626' : '#ef4444'; ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = isEvolved ? 'rgba(250,204,21,0.75)' : 'rgba(15,23,42,0.75)'; ctx.lineWidth = 3;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath(); ctx.moveTo(128, 138); ctx.lineTo(128 + Math.cos(a) * 180, 138 + Math.sin(a) * 180); ctx.stroke();
    }
    [35, 68, 102, 136].forEach(r => { ctx.beginPath(); ctx.arc(128, 138, r, 0, Math.PI * 2); ctx.stroke(); });
    const drawLens = (sign) => {
      ctx.save(); ctx.translate(128, 126); ctx.scale(sign, 1);
      ctx.beginPath(); ctx.moveTo(14, 6); ctx.quadraticCurveTo(42, -34, 86, -24); ctx.quadraticCurveTo(72, 26, 22, 20); ctx.closePath();
      ctx.fillStyle = '#0f172a'; ctx.fill();
      ctx.beginPath(); ctx.moveTo(22, 4); ctx.quadraticCurveTo(44, -22, 74, -15); ctx.quadraticCurveTo(62, 16, 28, 12); ctx.closePath();
      ctx.fillStyle = isEvolved ? '#38bdf8' : '#ffffff'; ctx.fill();
      ctx.restore();
    };
    drawLens(1); drawLens(-1);
  } else if (charId === 'cap') {
    ctx.fillStyle = '#2563eb'; ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#ffd5b8'; ctx.fillRect(62, 142, 132, 92);
    ctx.fillStyle = '#7c2d12'; ctx.fillRect(58, 142, 14, 90); ctx.fillRect(184, 142, 14, 90);
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 54px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('A', 128, 86);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(74, 114, 34, 18); ctx.fillRect(148, 114, 34, 18);
    ctx.fillStyle = '#1d4ed8'; ctx.fillRect(86, 116, 14, 14); ctx.fillRect(156, 116, 14, 14);
    ctx.fillStyle = '#7c2d12'; ctx.fillRect(102, 188, 52, 7);
  } else if (charId === 'thor') {
    ctx.fillStyle = '#ffd5b8'; ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#eab308';
    ctx.beginPath(); ctx.arc(128, 178, 66, 0, Math.PI); ctx.fill();
    ctx.fillRect(82, 168, 92, 16);
    ctx.fillStyle = '#ca8a04'; ctx.fillRect(72, 102, 40, 9); ctx.fillRect(144, 102, 40, 9);
    ctx.fillStyle = isEvolved ? '#38bdf8' : '#ffffff'; ctx.fillRect(76, 116, 32, 16); ctx.fillRect(148, 116, 32, 16);
    if (!isEvolved) { ctx.fillStyle = '#0284c7'; ctx.fillRect(86, 118, 14, 12); ctx.fillRect(156, 118, 14, 12); }
    ctx.fillStyle = '#9a3412'; ctx.fillRect(106, 184, 44, 6);
  } else {
    ctx.fillStyle = '#22c55e'; ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#0f172a';
    ctx.beginPath(); ctx.moveTo(64, 96); ctx.lineTo(122, 114); ctx.lineTo(118, 126); ctx.lineTo(62, 110); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(192, 96); ctx.lineTo(134, 114); ctx.lineTo(138, 126); ctx.lineTo(194, 110); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.fillRect(76, 122, 34, 16); ctx.fillRect(146, 122, 34, 16);
    ctx.fillStyle = '#15803d'; ctx.fillRect(88, 124, 12, 12); ctx.fillRect(156, 124, 12, 12);
    ctx.fillStyle = '#0f172a'; ctx.fillRect(76, 174, 104, 34);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(82, 178, 92, 12); ctx.fillRect(82, 194, 92, 10);
  }
  const tex = new THREE.CanvasTexture(c); tex.anisotropy = 4; return tex;
}

function createAvengerTorsoTexture(charId, isEvolved) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  if (charId === 'ironman') {
    ctx.fillStyle = '#dc2626'; ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#facc15'; ctx.fillRect(42, 142, 172, 54);
    ctx.beginPath(); ctx.arc(128, 92, 38, 0, Math.PI * 2); ctx.fillStyle = '#e2e8f0'; ctx.fill();
    ctx.beginPath(); ctx.arc(128, 92, 28, 0, Math.PI * 2); ctx.fillStyle = '#38bdf8'; ctx.fill();
    ctx.beginPath(); ctx.arc(128, 92, 14, 0, Math.PI * 2); ctx.fillStyle = '#ffffff'; ctx.fill();
  } else if (charId === 'cap') {
    ctx.fillStyle = '#2563eb'; ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#dc2626' : '#ffffff';
      ctx.fillRect(58 + i * 28, 145, 28, 90);
    }
    ctx.fillStyle = '#f8fafc'; ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a1 = (i * 72 - 90) * Math.PI / 180, a2 = ((i * 72 + 36) - 90) * Math.PI / 180;
      if (i === 0) ctx.moveTo(128 + Math.cos(a1) * 34, 88 + Math.sin(a1) * 34);
      else ctx.lineTo(128 + Math.cos(a1) * 34, 88 + Math.sin(a1) * 34);
      ctx.lineTo(128 + Math.cos(a2) * 14, 88 + Math.sin(a2) * 14);
    }
    ctx.closePath(); ctx.fill();
  } else if (charId === 'spiderman') {
    ctx.fillStyle = isEvolved ? '#dc2626' : '#ef4444'; ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#2563eb'; ctx.fillRect(0, 110, 56, 146); ctx.fillRect(200, 110, 56, 146);
    ctx.strokeStyle = isEvolved ? 'rgba(250,204,21,0.65)' : 'rgba(15,23,42,0.55)'; ctx.lineWidth = 3;
    for (let i = 0; i <= 256; i += 32) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 256); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(256, i); ctx.stroke(); }
    ctx.fillStyle = isEvolved ? '#facc15' : '#0f172a';
    ctx.beginPath(); ctx.ellipse(128, 96, 14, 24, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = isEvolved ? '#facc15' : '#0f172a'; ctx.lineWidth = 5;
    [-1, 1].forEach(s => { [-22, -6, 10, 26].forEach(dy => { ctx.beginPath(); ctx.moveTo(128, 96); ctx.lineTo(128 + s * 42, 96 + dy); ctx.stroke(); }); });
  } else if (charId === 'thor') {
    ctx.fillStyle = '#334155'; ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#e2e8f0';
    [[92,76],[164,76],[92,136],[164,136],[96,192],[160,192]].forEach(([x, y]) => {
      ctx.beginPath(); ctx.arc(x, y, 18, 0, Math.PI * 2); ctx.fill();
    });
  } else {
    ctx.fillStyle = '#22c55e'; ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#15803d'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(128, 52); ctx.lineTo(128, 220); ctx.stroke();
    ctx.strokeRect(78, 128, 100, 32); ctx.strokeRect(86, 168, 84, 32);
  }
  const tex = new THREE.CanvasTexture(c); tex.anisotropy = 4; return tex;
}

function createCuteAvengerMesh(charData, isEvolved = false) {
  const group = new THREE.Group();
  const isHulk = charData.id === 'hulk';
  const sc = isHulk ? 1.18 : 1.0;

  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.38, roughness: 0.24 });
  const silverMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.42, roughness: 0.24 });
  const skinMat = new THREE.MeshStandardMaterial({ color: isHulk ? 0x22c55e : 0xffd5b8, roughness: 0.40 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45 });
  const cyanGlow = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

  addPedestal(group, charData.hex, isHulk ? 0.48 : 0.42);

  const torsoTexMat = new THREE.MeshStandardMaterial({
    map: createAvengerTorsoTexture(charData.id, isEvolved),
    roughness: charData.id === 'ironman' ? 0.24 : 0.36,
    metalness: charData.id === 'ironman' ? 0.28 : (charData.id === 'thor' ? 0.22 : 0.08)
  });

  let legMat, bootMat, armMat, gloveMat;
  if (charData.id === 'ironman') {
    const redMetal = new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.32, roughness: 0.22 });
    legMat = redMetal; bootMat = redMetal; armMat = goldMat; gloveMat = redMetal;
  } else if (charData.id === 'cap') {
    const blueSuit = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.36 });
    const brownLeather = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.46 });
    legMat = blueSuit; bootMat = brownLeather; armMat = blueSuit; gloveMat = brownLeather;
  } else if (charData.id === 'thor') {
    legMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.25, roughness: 0.34 });
    bootMat = darkMat; armMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.32, roughness: 0.30 }); gloveMat = darkMat;
  } else if (charData.id === 'spiderman') {
    const redWeb = new THREE.MeshStandardMaterial({ map: createSpiderWebTexture(isEvolved), roughness: 0.32, metalness: isEvolved ? 0.25 : 0.06 });
    legMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.36 });
    bootMat = redWeb; armMat = legMat; gloveMat = redWeb;
  } else {
    legMat = new THREE.MeshStandardMaterial({ color: 0x7e22ce, roughness: 0.52 });
    bootMat = skinMat; armMat = skinMat; gloveMat = skinMat;
  }

  // 1. Kaki proporsional atletis bersendi
  const legL = new THREE.Group(); legL.position.set(-0.12 * sc, 0.48 * sc, 0);
  const legR = new THREE.Group(); legR.position.set(0.12 * sc, 0.48 * sc, 0);
  [legL, legR].forEach(lg => {
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.084 * sc, 0.072 * sc, 0.28 * sc, 16), legMat);
    thigh.position.set(0, -0.14 * sc, 0); thigh.castShadow = true;
    const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.072 * sc, 0.086 * sc, 0.20 * sc, 16), bootMat);
    boot.position.set(0, -0.31 * sc, 0.02); boot.castShadow = true;
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.086 * sc, 14, 14), bootMat);
    foot.scale.set(0.95, 0.52, 1.48); foot.position.set(0, -0.39 * sc, 0.07 * sc);
    lg.add(thigh, boot, foot);
    group.add(lg);
  });

  // 2. Torso + Pahatan Pelat Dada, Sabuk & Bahu 3D
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * sc, 0.16 * sc, 0.14 * sc, 18), legMat);
  pelvis.position.y = 0.49 * sc;
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.245 * sc, 0.175 * sc, 0.38 * sc, 24), torsoTexMat);
  chest.scale.set(1.08, 1, 0.80); chest.position.y = 0.73 * sc; chest.rotation.y = -Math.PI / 2; chest.castShadow = true;
  const waistBelt = new THREE.Mesh(new THREE.CylinderGeometry(0.184 * sc, 0.184 * sc, 0.062 * sc, 20), charData.id === 'ironman' ? goldMat : bootMat);
  waistBelt.scale.set(1.04, 1, 0.84); waistBelt.position.y = 0.54 * sc;
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.095 * sc, 0.072 * sc, 0.05 * sc), charData.id === 'cap' ? silverMat : goldMat);
  buckle.position.set(0, 0.54 * sc, 0.155 * sc);
  group.add(pelvis, chest, waistBelt, buckle);

  if (charData.id === 'ironman') {
    const arcRing = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.014, 10, 20), silverMat);
    arcRing.position.set(0, 0.78, 0.192);
    const arcCore = new THREE.Mesh(new THREE.CircleGeometry(0.052, 18), cyanGlow);
    arcCore.position.set(0, 0.78, 0.196);
    group.add(arcRing, arcCore);
  }
  [-0.25 * sc, 0.25 * sc].forEach(sx => {
    const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.115 * sc, 16, 14, 0, Math.PI * 2, 0, Math.PI * 0.6), charData.id === 'ironman' ? bootMat : (charData.id === 'thor' ? silverMat : armMat));
    pauldron.position.set(sx, 0.87 * sc, 0);
    pauldron.rotation.z = sx < 0 ? 0.45 : -0.45;
    group.add(pauldron);
  });

  // 3. Sepasang Lengan Heroik
  const armL = new THREE.Group(); armL.position.set(-0.27 * sc, 0.85 * sc, 0);
  const armR = new THREE.Group(); armR.position.set(0.27 * sc, 0.85 * sc, 0);
  [[-1, armL], [1, armR]].forEach(([side, ag]) => {
    const sh = new THREE.Mesh(new THREE.SphereGeometry(0.105 * sc, 16, 16), charData.id === 'ironman' ? bootMat : armMat);
    const up = new THREE.Mesh(new THREE.CylinderGeometry(0.072 * sc, 0.064 * sc, 0.24 * sc, 14), armMat);
    up.position.set(side * 0.03, -0.13 * sc, 0.02); up.rotation.z = side * 0.14;
    const fo = new THREE.Mesh(new THREE.CylinderGeometry(0.064 * sc, 0.058 * sc, 0.22 * sc, 14), gloveMat);
    fo.position.set(side * 0.05, -0.30 * sc, 0.09); fo.rotation.x = -0.45;
    const fi = new THREE.Mesh(new THREE.SphereGeometry(isHulk ? 0.105 : 0.068, 14, 14), gloveMat);
    fi.position.set(side * 0.05, -0.40 * sc, 0.16);
    ag.add(sh, up, fo, fi); group.add(ag);
  });

  // 4. Kepala & Wajah Bertekstur Detail
  const headMat = new THREE.MeshStandardMaterial({
    map: createAvengerFaceTexture(charData.id, isEvolved),
    roughness: charData.id === 'ironman' ? 0.24 : 0.36,
    metalness: charData.id === 'ironman' ? 0.26 : 0.04
  });
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.076 * sc, 0.092 * sc, 0.11 * sc, 14), charData.id === 'ironman' || charData.id === 'spiderman' ? bootMat : skinMat);
  neck.position.y = 0.95 * sc;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.205 * sc, 28, 28), headMat);
  head.scale.set(0.95, 1.08, 1.0); head.position.y = 1.14 * sc; head.rotation.y = -Math.PI / 2; head.castShadow = true;
  group.add(neck, head);

  const earMat = (charData.id === 'ironman' || charData.id === 'spiderman') ? bootMat : (charData.id === 'cap' ? legMat : skinMat);
  [-0.195 * sc, 0.195 * sc].forEach(ex => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.044 * sc, 12, 12), earMat);
    ear.scale.set(0.55, 1.15, 0.85); ear.position.set(ex, 1.13 * sc, -0.01);
    group.add(ear);
  });
  if (charData.id !== 'spiderman') {
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.024 * sc, 0.058 * sc, 8), charData.id === 'ironman' ? goldMat : skinMat);
    nose.rotation.x = Math.PI / 2.2; nose.position.set(0, 1.11 * sc, 0.205 * sc);
    group.add(nose);
  }

  // 5. Aksesori Ikonik Masing-masing Avenger
  if (charData.id === 'ironman' && isEvolved) {
    const wingL = new THREE.Group(); wingL.position.set(-0.18, 0.78, -0.18);
    const wingR = new THREE.Group(); wingR.position.set(0.18, 0.78, -0.18);
    [[-1, wingL], [1, wingR]].forEach(([sd, wg]) => {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.16, 0.05), bootMat); blade.position.set(sd * 0.26, 0.12, -0.05); blade.rotation.z = sd * 0.35;
      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.05, 0.06), goldMat); trim.position.set(sd * 0.26, 0.19, -0.05); trim.rotation.z = sd * 0.35;
      wg.add(blade, trim); group.add(wg);
    });
    group.userData.wingL = wingL; group.userData.wingR = wingR;
    addEvolutionAura(group, 0x38bdf8, 1.40, false);
  } else if (charData.id === 'cap') {
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.186, 0.186, 0.075, 20), bootMat); belt.position.y = 0.54; group.add(belt);
    const shield = new THREE.Mesh(
      new THREE.CylinderGeometry(0.29, 0.29, 0.04, 32),
      [
        new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.32, roughness: 0.24 }),
        new THREE.MeshStandardMaterial({ map: createCapShieldTexture(), metalness: 0.25, roughness: 0.24 }),
        new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.38, roughness: 0.26 })
      ]
    );
    shield.rotation.x = Math.PI / 2; shield.rotation.z = -0.35; shield.position.set(-0.14, -0.30, 0.22);
    armL.add(shield);
    if (isEvolved) {
      const mj = buildMjolnirMesh(false); mj.position.set(0.05, -0.36, 0.22); mj.rotation.x = 0.75; armR.add(mj);
      addEvolutionAura(group, 0x38bdf8, 1.40, false);
    }
  } else if (charData.id === 'thor') {
    const hairMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.4 });
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.215, 20, 20), hairMat); hair.scale.set(1.04, 1.02, 1.02); hair.position.set(0, 1.18, -0.05);
    const helmetBand = new THREE.Mesh(new THREE.TorusGeometry(0.205, 0.032, 10, 24), silverMat); helmetBand.rotation.x = Math.PI / 2; helmetBand.position.set(0, 1.24, 0);
    [-0.22, 0.22].forEach(wx => {
      const hw = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.24, 10), silverMat);
      hw.position.set(wx, 1.30, -0.02); hw.rotation.z = wx < 0 ? 0.55 : -0.55; group.add(hw);
    });
    const cape = new THREE.Group(); cape.position.set(0, 0.88, -0.17);
    const capeMesh = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.76, 0.035), new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.48 }));
    capeMesh.position.set(0, -0.36, -0.06); capeMesh.rotation.x = 0.22; cape.add(capeMesh);
    group.add(hair, helmetBand, cape); group.userData.cape = cape;
    const weapon = buildMjolnirMesh(isEvolved); weapon.position.set(0.06, -0.36, 0.22); weapon.rotation.x = 0.72; armR.add(weapon);
    if (isEvolved) addEvolutionAura(group, 0x38bdf8, 1.42, false);
  } else if (charData.id === 'spiderman' && isEvolved) {
    const legsG = new THREE.Group();
    [[-1, 0.35], [1, 0.35], [-1, -0.15], [1, -0.15]].forEach(([sd, dy]) => {
      const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(sd * 0.08, 0.76, -0.14), new THREE.Vector3(sd * 0.42, 1.08 + dy, -0.30), new THREE.Vector3(sd * 0.54, 0.62 + dy, -0.12)]);
      legsG.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.028, 10, false), goldMat));
    });
    group.add(legsG); addEvolutionAura(group, 0xfacc15, 1.40, false);
  } else if (charData.id === 'hulk') {
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.215 * sc, 20, 20), darkMat);
    hair.scale.set(1.05, 0.72, 1.06); hair.position.set(0, 1.25 * sc, -0.03); group.add(hair);
    if (isEvolved) {
      const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 16), silverMat); pauldron.position.set(-0.34, 0.99, 0);
      const crest = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 0.38), new THREE.MeshStandardMaterial({ color: 0xdc2626 })); crest.position.set(0, 1.50, -0.02);
      const warHammer = buildMjolnirMesh(true); warHammer.scale.setScalar(1.25); warHammer.position.set(0.08, -0.40, 0.26); warHammer.rotation.x = 0.75; armR.add(warHammer);
      group.add(pauldron, crest); addEvolutionAura(group, 0x4ade80, 1.64, false);
    }
  }

  addDizzyRing(group, isHulk ? 1.74 : 1.56);
  group.userData.armL = armL; group.userData.armR = armR;
  group.userData.legL = legL; group.userData.legR = legR;
  return group;
}

// -------------------------------------------------------------------------
// 1. MOBIL BALAP 3D ALA PIXAR CARS
// -------------------------------------------------------------------------
function createSmoothCarBodyGeo(isTruck) {
  const s = new THREE.Shape();
  if (isTruck) {
    s.moveTo(-0.44, 0.0); s.lineTo(0.42, 0.0);
    s.quadraticCurveTo(0.49, 0.01, 0.49, 0.12);
    s.quadraticCurveTo(0.49, 0.25, 0.35, 0.26);
    s.lineTo(0.29, 0.27);
    s.quadraticCurveTo(0.25, 0.51, 0.12, 0.53);
    s.lineTo(-0.08, 0.53);
    s.quadraticCurveTo(-0.18, 0.52, -0.19, 0.24);
    s.lineTo(-0.42, 0.24);
    s.quadraticCurveTo(-0.49, 0.23, -0.49, 0.10);
    s.quadraticCurveTo(-0.49, 0.0, -0.44, 0.0);
  } else {
    s.moveTo(-0.46, 0.0); s.lineTo(0.45, 0.0);
    s.quadraticCurveTo(0.54, 0.02, 0.52, 0.13);
    s.quadraticCurveTo(0.48, 0.25, 0.24, 0.28);
    s.quadraticCurveTo(0.13, 0.46, -0.02, 0.47);
    s.lineTo(-0.18, 0.47);
    s.quadraticCurveTo(-0.36, 0.45, -0.44, 0.26);
    s.quadraticCurveTo(-0.52, 0.23, -0.51, 0.10);
    s.quadraticCurveTo(-0.51, 0.0, -0.46, 0.0);
  }
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.46, bevelEnabled: true, bevelThickness: 0.09, bevelSize: 0.07, bevelSegments: 7, curveSegments: 18
  });
  geo.center();
  geo.rotateY(-Math.PI / 2);
  return geo;
}

function createCuteCarMesh(charData, isEvolved = false) {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: charData.hex, roughness: 0.24, metalness: isEvolved ? 0.26 : 0.14 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.22 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xbae6fd, roughness: 0.18, metalness: 0.12 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.52 });
  const silverMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.40, roughness: 0.24 });
  const yellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.24 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.40, roughness: 0.22 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.24 });
  const irisMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.15 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.10 });
  const isTruck = charData.id === 'trukto', isPolice = charData.id === 'siren';

  addPedestal(group, charData.hex, 0.47);

  const carBody = new THREE.Mesh(createSmoothCarBodyGeo(isTruck), bodyMat);
  carBody.position.set(0, isTruck ? 0.45 : 0.41, 0);
  carBody.castShadow = true;
  group.add(carBody);

  [-0.31, 0.31].forEach(mx => {
    const mirror = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 14), isPolice ? whiteMat : bodyMat);
    mirror.scale.set(1.2, 0.75, 0.8);
    mirror.position.set(mx, isTruck ? 0.52 : 0.47, isTruck ? 0.22 : 0.14);
    group.add(mirror);
  });

  if (isPolice) {
    const door = new THREE.Mesh(new THREE.SphereGeometry(0.33, 24, 18), whiteMat);
    door.scale.set(1.03, 0.64, 0.82); door.position.set(0, 0.44, -0.02); group.add(door);
  } else if (charData.id === 'kilat' || charData.id === 'kuning') {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.02, 0.34), charData.id === 'kilat' ? yellowMat : darkMat);
    stripe.position.set(0, 0.42, 0.36); stripe.rotation.x = 0.18; group.add(stripe);
  }

  const ws = new THREE.Mesh(new THREE.SphereGeometry(0.25, 24, 18), glassMat);
  ws.scale.set(1.08, 0.50, 0.46); ws.position.set(0, isTruck ? 0.56 : 0.51, isTruck ? 0.27 : 0.19); ws.rotation.x = isTruck ? -0.18 : -0.42;
  const eyelid = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.45), bodyMat);
  eyelid.scale.set(1.09, 0.42, 0.48); eyelid.position.set(0, isTruck ? 0.60 : 0.55, isTruck ? 0.27 : 0.19); eyelid.rotation.x = isTruck ? -0.14 : -0.38;
  group.add(ws, eyelid);

  [-0.105, 0.105].forEach(ex => {
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.064, 16, 16), irisMat); iris.scale.set(1, 1.05, 0.45); iris.position.set(ex, isTruck ? 0.55 : 0.51, isTruck ? 0.36 : 0.28);
    const pup = new THREE.Mesh(new THREE.SphereGeometry(0.042, 14, 14), eyeMat); pup.scale.set(1, 1.05, 0.45); pup.position.set(ex, isTruck ? 0.55 : 0.51, isTruck ? 0.38 : 0.30);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 10), whiteMat); glint.position.set(ex + 0.02, isTruck ? 0.57 : 0.53, isTruck ? 0.40 : 0.32);
    group.add(iris, pup, glint);
  });

  const grille = new THREE.Mesh(new THREE.SphereGeometry(0.16, 18, 14), darkMat); grille.scale.set(1.2, 0.45, 0.3); grille.position.set(0, 0.25, 0.53);
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.022, 10, 20, Math.PI), whiteMat); smile.rotation.z = Math.PI; smile.position.set(0, 0.255, 0.56);
  const frontLip = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.055, 0.14), darkMat);
  frontLip.position.set(0, 0.16, 0.52);
  const rearDiffuser = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.065, 0.12), darkMat);
  rearDiffuser.position.set(0, 0.17, -0.52);
  group.add(grille, smile, frontLip, rearDiffuser);

  [-0.21, 0.21].forEach(lx => {
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 16), yellowMat); hl.scale.set(1.1, 0.78, 0.52); hl.position.set(lx, 0.32, 0.51);
    const tl = new THREE.Mesh(new THREE.SphereGeometry(0.065, 14, 14), redMat); tl.scale.set(1.25, 0.7, 0.45); tl.position.set(lx, 0.33, -0.51);
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.14, 12), silverMat); pipe.rotation.x = Math.PI / 2; pipe.position.set(lx * 0.7, 0.21, -0.53);
    group.add(hl, tl, pipe);
  });

  const rimMat = isEvolved ? goldMat : (charData.id === 'kilat' ? redMat : (charData.id === 'kuning' ? yellowMat : silverMat));
  const wheels = [];
  [[-0.32, 0.29], [0.32, 0.29], [-0.32, -0.29], [0.32, -0.29]].forEach(([wx, wz]) => {
    const wg = new THREE.Group();
    wg.position.set(wx, 0.16, wz);
    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.052, 16, 26), darkMat); tire.rotation.y = Math.PI / 2; tire.castShadow = true;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.075, 18), rimMat); hub.rotation.z = Math.PI / 2;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.086, 0.022, 0.14), whiteMat);
    wg.add(tire, hub, spoke);
    group.add(wg);
    wheels.push(wg);
  });
  group.userData.wheels = wheels;

  if (charData.id === 'kilat' || charData.id === 'kuning' || isEvolved) {
    const spMat = isEvolved ? goldMat : (charData.id === 'kilat' ? redMat : darkMat);
    const spWing = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.66, 16), spMat);
    spWing.rotation.z = Math.PI / 2; spWing.scale.set(1, 1, 2.0); spWing.position.set(0, 0.62, -0.44);
    [-0.22, 0.22].forEach(sx => {
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.03, 0.20, 10), spMat); st.position.set(sx, 0.50, -0.42); group.add(st);
    });
    group.add(spWing);
  }
  if (charData.id === 'trukto') {
    const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.46, 14), darkMat); boom.position.set(0, 0.55, -0.29); boom.rotation.x = -0.58;
    const hook = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.022, 10, 18, Math.PI * 1.4), yellowMat); hook.position.set(0, 0.65, -0.46);
    group.add(boom, hook);
  } else if (charData.id === 'siren') {
    const lR = new THREE.Mesh(new THREE.SphereGeometry(0.068, 14, 14), new THREE.MeshBasicMaterial({ color: 0xef4444 })); lR.position.set(-0.09, 0.70, -0.05);
    const lB = new THREE.Mesh(new THREE.SphereGeometry(0.068, 14, 14), new THREE.MeshBasicMaterial({ color: 0x3b82f6 })); lB.position.set(0.09, 0.70, -0.05);
    group.add(lR, lB);
  }

  if (isEvolved) {
    [-0.17, 0.17].forEach(tx => {
      const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.088, 0.30, 16), goldMat); jet.rotation.x = Math.PI / 2; jet.position.set(tx, 0.34, -0.56);
      const glow = new THREE.Mesh(new THREE.SphereGeometry(0.058, 12, 12), new THREE.MeshBasicMaterial({ color: 0x38bdf8 })); glow.position.set(tx, 0.34, -0.71);
      group.add(jet, glow);
    });
    addEvolutionAura(group, 0x38bdf8, 0.82, true);
  }

  addDizzyRing(group, 1.08);
  return group;
}

// -------------------------------------------------------------------------
// 2. NAGA 3D HALUS
// -------------------------------------------------------------------------
function createDragonWingGeo(isLeft, scale = 1.0) {
  const s = new THREE.Shape(), d = isLeft ? -1 : 1;
  s.moveTo(0, 0.06 * scale);
  s.quadraticCurveTo(d * 0.28 * scale, 0.30 * scale, d * 0.66 * scale, 0.18 * scale);
  s.quadraticCurveTo(d * 0.50 * scale, -0.02 * scale, d * 0.46 * scale, -0.20 * scale);
  s.quadraticCurveTo(d * 0.34 * scale, -0.06 * scale, d * 0.23 * scale, -0.22 * scale);
  s.quadraticCurveTo(d * 0.12 * scale, -0.08 * scale, 0, -0.17 * scale);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.026, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.014, bevelSegments: 4, curveSegments: 16 });
  geo.rotateX(Math.PI / 2); return geo;
}

function createCuteDragonMesh(charData, isEvolved = false) {
  const group = new THREE.Group();
  const mainMat = new THREE.MeshStandardMaterial({ color: charData.hex, roughness: 0.24, metalness: isEvolved ? 0.24 : 0.12 });
  const wingMat = new THREE.MeshStandardMaterial({ color: isEvolved ? 0xfacc15 : (charData.wingHex || 0xf97316), roughness: 0.28, side: THREE.DoubleSide });
  const bellyMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.32 });
  const hornMat = new THREE.MeshStandardMaterial({ color: isEvolved ? 0xfacc15 : 0xfef3c7, metalness: isEvolved ? 0.35 : 0, roughness: 0.24 });
  const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

  addPedestal(group, charData.hex, 0.41);

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.31, 28, 28), mainMat); body.scale.set(0.96, 1.08, 1.12); body.position.set(0, 0.42, -0.02); body.castShadow = true;
  group.add(body);
  for (let i = 0; i < 3; i++) {
    const plate = new THREE.Mesh(new THREE.SphereGeometry(0.20 - i * 0.015, 18, 14), bellyMat);
    plate.scale.set(0.95, 0.55, 0.5); plate.position.set(0, 0.29 + i * 0.12, 0.22 - i * 0.02); group.add(plate);
  }
  [-0.25, 0.25].forEach(ax => {
    const arm = new THREE.Mesh(new THREE.SphereGeometry(0.088, 14, 14), mainMat); arm.scale.set(0.8, 1.25, 1.0); arm.position.set(ax, 0.48, 0.18); arm.rotation.x = 0.5; group.add(arm);
  });
  [-0.17, 0.17].forEach(lx => {
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.115, 18, 18), mainMat); f.scale.set(0.95, 0.72, 1.35); f.position.set(lx, 0.16, 0.15); group.add(f);
  });

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.19, 0.34, 18), mainMat); neck.position.set(0, 0.70, 0.06); neck.rotation.x = 0.18;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.235, 28, 28), mainMat); head.scale.set(1.04, 0.92, 1.15); head.position.set(0, 0.94, 0.16); head.castShadow = true;
  const upperJaw = new THREE.Mesh(new THREE.SphereGeometry(0.16, 24, 24), mainMat); upperJaw.scale.set(1.05, 0.65, 1.32); upperJaw.position.set(0, 0.90, 0.38);
  const lowerJaw = new THREE.Mesh(new THREE.SphereGeometry(0.12, 20, 18), bellyMat); lowerJaw.scale.set(0.95, 0.45, 1.15); lowerJaw.position.set(0, 0.82, 0.35);
  group.add(neck, head, upperJaw, lowerJaw);

  [-0.125, 0.125].forEach(ex => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.066, 18, 18), new THREE.MeshBasicMaterial({ color: 0xfef08a })); eye.position.set(ex, 0.99, 0.35);
    const pup = new THREE.Mesh(new THREE.SphereGeometry(0.036, 14, 14), new THREE.MeshBasicMaterial({ color: 0x0f172a })); pup.position.set(ex, 0.99, 0.405);
    const gl = new THREE.Mesh(new THREE.SphereGeometry(0.015, 10, 10), whiteMat); gl.position.set(ex + 0.015, 1.01, 0.435);
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.055, isEvolved ? 0.40 : 0.30, 16), hornMat);
    horn.position.set(ex * 1.12, isEvolved ? 1.22 : 1.18, 0.05); horn.rotation.x = -0.5; horn.rotation.z = ex < 0 ? 0.25 : -0.25;
    group.add(eye, pup, gl, horn);
  });

  const wingScale = isEvolved ? 1.32 : 1.04;
  const wingL = new THREE.Group(); wingL.position.set(-0.22, 0.58, -0.06); wingL.add(new THREE.Mesh(createDragonWingGeo(true, wingScale), wingMat));
  const wingR = new THREE.Group(); wingR.position.set(0.22, 0.58, -0.06); wingR.add(new THREE.Mesh(createDragonWingGeo(false, wingScale), wingMat));
  group.add(wingL, wingR);

  const tailCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(0,0.30,-0.22), new THREE.Vector3(0,0.23,-0.48), new THREE.Vector3(0,0.38,-0.68)]);
  const tail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 18, 0.072, 12, false), mainMat);
  const tailTip = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.18, 12), wingMat); tailTip.position.set(0, 0.42, -0.73); tailTip.rotation.x = -Math.PI / 2.8;
  group.add(tail, tailTip);

  if (isEvolved) addEvolutionAura(group, 0xf97316, 1.32, true);
  addDizzyRing(group, 1.50);
  group.userData.wingL = wingL; group.userData.wingR = wingR;
  return group;
}

// -------------------------------------------------------------------------
// 3. GUGU GAGA PINGUIN 3D
// -------------------------------------------------------------------------
function createCuteGuguMesh(charData, isEvolved = false) {
  const group = new THREE.Group();
  const suitMat = new THREE.MeshStandardMaterial({ color: charData.hex, roughness: 0.45 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: charData.bellyHex || 0xffffff, roughness: 0.44 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xffe4cf, roughness: 0.36 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.30 });
  const beakMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.25 });
  const accentMat = new THREE.MeshStandardMaterial({ color: charData.accentHex || 0xcbd5e1, metalness: 0.35, roughness: 0.24 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.40, roughness: 0.22 });
  const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const blackMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
  const blushMat = new THREE.MeshBasicMaterial({ color: 0xfda4af });

  addPedestal(group, charData.hex, 0.41);

  [-0.145, 0.145].forEach(fx => {
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.115, 18, 18), beakMat); foot.scale.set(1.05, 0.42, 1.48); foot.position.set(fx, 0.14, 0.11); group.add(foot);
  });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.32, 30, 30), suitMat); body.scale.set(0.98, 1.08, 0.92); body.position.set(0, 0.44, 0); body.castShadow = true;
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.245, 24, 24), bellyMat); belly.scale.set(0.92, 1.04, 0.54); belly.position.set(0, 0.42, 0.195);
  const tail = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 16), suitMat); tail.scale.set(0.85, 0.72, 1.55); tail.position.set(0, 0.28, -0.33);
  group.add(body, belly, tail);

  const armL = new THREE.Group(); armL.position.set(-0.27, 0.57, 0.04);
  const slL = new THREE.Mesh(new THREE.SphereGeometry(0.125, 20, 20), suitMat); slL.scale.set(0.85, 1.38, 0.85); slL.position.set(-0.07, 0.06, 0.04); slL.rotation.z = 0.58; armL.add(slL);
  const armR = new THREE.Group(); armR.position.set(0.27, 0.57, 0.04);
  const slR = new THREE.Mesh(new THREE.SphereGeometry(0.125, 20, 20), suitMat); slR.scale.set(0.85, 1.38, 0.85); slR.position.set(0.07, 0.06, 0.04); slR.rotation.z = -0.58; armR.add(slR);
  group.add(armL, armR);

  const hood = new THREE.Mesh(new THREE.SphereGeometry(0.37, 32, 32), suitMat); hood.scale.set(1.06, 1.08, 1.02); hood.position.set(0, 0.96, -0.05); hood.castShadow = true;
  const hoodRim = new THREE.Mesh(new THREE.TorusGeometry(0.258, 0.082, 18, 32), suitMat); hoodRim.position.set(0, 0.91, 0.17);
  const face = new THREE.Mesh(new THREE.SphereGeometry(0.255, 28, 28), skinMat); face.scale.set(1.02, 0.95, 0.90); face.position.set(0, 0.90, 0.12);
  group.add(hood, hoodRim, face);

  [-0.095, 0.095].forEach(ex => {
    const lash = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.014, 8, 16, Math.PI), blackMat); lash.position.set(ex, 0.905, 0.345);
    const eb = new THREE.Mesh(new THREE.SphereGeometry(0.058, 18, 18), blackMat); eb.scale.set(1.0, 1.14, 0.44); eb.position.set(ex, 0.895, 0.34);
    const ig = new THREE.Mesh(new THREE.SphereGeometry(0.036, 14, 14), beakMat); ig.scale.set(1.0, 0.72, 0.45); ig.position.set(ex, 0.868, 0.355);
    const gl = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 10), whiteMat); gl.position.set(ex + 0.018, 0.92, 0.368);
    const ch = new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 12), blushMat); ch.scale.set(1.35, 0.56, 0.36); ch.position.set(ex * 1.54, 0.835, 0.315);
    group.add(lash, eb, ig, gl, ch);
  });
  const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 16), new THREE.MeshBasicMaterial({ color: 0xf43f5e })); mouth.scale.set(1.2, 0.85, 0.45); mouth.position.set(0, 0.81, 0.345);
  group.add(mouth);

  [-0.13, -0.065, 0, 0.065, 0.13].forEach((bx, i) => {
    const lock = new THREE.Mesh(new THREE.SphereGeometry(0.062, 16, 16), hairMat);
    lock.scale.set(0.86, 1.38, 0.68); lock.position.set(bx, 1.03 - (i === 2 ? 0.01 : 0), 0.32 - Math.abs(bx) * 0.35); group.add(lock);
  });
  [-0.205, 0.205].forEach(hx => {
    const sl = new THREE.Mesh(new THREE.SphereGeometry(0.088, 18, 18), hairMat); sl.scale.set(0.68, 1.68, 0.85); sl.position.set(hx, 0.88, 0.215); sl.rotation.z = hx < 0 ? 0.18 : -0.18; group.add(sl);
  });

  [-0.115, 0.115].forEach(px => {
    const ew = new THREE.Mesh(new THREE.SphereGeometry(0.058, 16, 16), whiteMat); ew.scale.set(1, 1, 0.55); ew.position.set(px, 1.24, 0.19);
    const eb = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 12), blackMat); eb.position.set(px, 1.24, 0.22); group.add(ew, eb);
  });
  const hoodBeak = new THREE.Mesh(new THREE.SphereGeometry(0.098, 20, 20), beakMat); hoodBeak.scale.set(1.28, 0.58, 1.3); hoodBeak.position.set(0, 1.16, 0.275);
  group.add(hoodBeak);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.044, 14, 28), charData.outfit === 'mint' ? accentMat : hairMat);
  collar.rotation.x = Math.PI / 2; collar.position.set(0, 0.685, 0.03); group.add(collar);

  if (charData.outfit === 'classic') {
    const clasp = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.024, 12, 20), accentMat); clasp.scale.set(0.62, 1.48, 0.8); clasp.position.set(0.045, 0.62, 0.265); clasp.rotation.z = 0.55;
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.13, 12), accentMat); pin.position.set(-0.19, 1.02, 0.305); pin.rotation.z = 0.55;
    group.add(clasp, pin);
  } else if (charData.outfit === 'pink') {
    const bL = new THREE.Mesh(new THREE.SphereGeometry(0.07, 14, 14), accentMat); bL.scale.set(1.2, 0.85, 0.6); bL.position.set(-0.072, 0.66, 0.265);
    const bR = bL.clone(); bR.position.x = 0.072; group.add(bL, bR);
  } else if (charData.outfit === 'mint') {
    const scarfTail = new THREE.Mesh(new THREE.SphereGeometry(0.072, 16, 16), accentMat); scarfTail.scale.set(0.75, 1.65, 0.45); scarfTail.position.set(0.11, 0.56, 0.255); group.add(scarfTail);
  } else if (charData.outfit === 'royal') {
    const cb = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.11, 0.13, 18), goldMat); cb.position.set(0, 1.38, -0.02); group.add(cb);
  } else if (charData.outfit === 'purple') {
    const sc = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), accentMat); sc.position.set(0, 0.64, 0.275); group.add(sc);
  }

  if (isEvolved) {
    [-0.24, 0.24].forEach(wx => {
      const w = new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 16), goldMat);
      w.scale.set(1.45, 0.78, 0.25); w.position.set(wx * 1.45, 0.66, -0.28); w.rotation.z = wx < 0 ? 0.35 : -0.35; group.add(w);
    });
    addEvolutionAura(group, 0xf472b6, 1.46, charData.outfit !== 'royal');
  }

  const snowboard = new THREE.Group();
  const boardDeck = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.05, 24), new THREE.MeshStandardMaterial({ color: isEvolved ? 0xfacc15 : 0x38bdf8, roughness: 0.24, metalness: 0.18 }));
  boardDeck.scale.set(0.95, 1, 2.45);
  snowboard.add(boardDeck); snowboard.position.set(0, 0.11, 0); snowboard.visible = false;
  group.add(snowboard);

  addDizzyRing(group, 1.56);
  group.userData.armL = armL; group.userData.armR = armR; group.userData.snowboard = snowboard;
  return group;
}

// -------------------------------------------------------------------------
// 4. 5 KARAKTER POKÉMON 3D
// -------------------------------------------------------------------------
function createLightningTailGeo(scale = 1.0) {
  const s = new THREE.Shape();
  s.moveTo(0, 0); s.lineTo(0.08*scale, 0.16*scale); s.lineTo(0.02*scale, 0.18*scale);
  s.lineTo(0.14*scale, 0.36*scale); s.lineTo(0.05*scale, 0.38*scale); s.lineTo(0.22*scale, 0.62*scale);
  s.lineTo(0.04*scale, 0.66*scale); s.lineTo(-0.06*scale, 0.42*scale); s.lineTo(0.02*scale, 0.40*scale);
  s.lineTo(-0.07*scale, 0.22*scale); s.lineTo(-0.01*scale, 0.20*scale); s.lineTo(-0.05*scale, 0.02*scale);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2 });
  geo.rotateY(Math.PI / 2); return geo;
}

function createCutePokemonMesh(charData, isEvolved = false) {
  const group = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.35, roughness: 0.24 });
  const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const blackMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.34 });
  const brownMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.42 });

  let mainColor = charData.hex;
  if (charData.id === 'pikachu' && isEvolved) mainColor = 0xf59e0b;
  if (charData.id === 'charmander' && isEvolved) mainColor = 0xea580c;
  if (charData.id === 'squirtle' && isEvolved) mainColor = 0x2563eb;
  if (charData.id === 'bulbasaur' && isEvolved) mainColor = 0x14b8a6;
  if (charData.id === 'eevee' && isEvolved) mainColor = 0xf472b6;

  const mainMat = new THREE.MeshStandardMaterial({ color: mainColor, roughness: 0.28, metalness: isEvolved ? 0.14 : 0.06 });
  addPedestal(group, mainColor, 0.41);

  if (charData.id === 'pikachu') {
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.31, 28, 28), mainMat); body.scale.set(0.95, 1.12, 0.92); body.position.set(0, 0.44, 0); body.castShadow = true;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 28, 28), mainMat); head.scale.set(1.06, 0.96, 0.98); head.position.set(0, 0.87, 0.04); head.castShadow = true;
    group.add(body, head);
    if (isEvolved) {
      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.23, 22, 22), creamMat); belly.scale.set(0.92, 1.0, 0.55); belly.position.set(0, 0.43, 0.18); group.add(belly);
    }
    [-0.14, 0.14].forEach(fx => {
      const foot = new THREE.Mesh(new THREE.SphereGeometry(0.095, 16, 16), isEvolved ? brownMat : mainMat); foot.scale.set(0.9, 0.55, 1.5); foot.position.set(fx, 0.14, 0.12); group.add(foot);
    });
    [-0.11, 0.11].forEach(ex => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.056, 16, 16), blackMat); eye.position.set(ex, 0.90, 0.29);
      const glint = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 10), whiteMat); glint.position.set(ex + 0.018, 0.925, 0.335);
      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.058, 14, 14), new THREE.MeshBasicMaterial({ color: isEvolved ? 0xfef08a : 0xef4444 })); cheek.position.set(ex * 1.75, 0.81, 0.25);
      group.add(eye, glint, cheek);
    });
    [-0.16, 0.16].forEach(ex => {
      const earG = new THREE.Group();
      const earBase = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.075, 0.30, 16), isEvolved ? brownMat : mainMat);
      const earTip = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.16, 16), blackMat); earTip.position.y = 0.23;
      earG.add(earBase, earTip); earG.position.set(ex, 1.16, 0.02); earG.rotation.z = ex < 0 ? (isEvolved ? 0.55 : 0.34) : (isEvolved ? -0.55 : -0.34); group.add(earG);
    });
    const tailMesh = new THREE.Mesh(createLightningTailGeo(isEvolved ? 1.15 : 0.95), isEvolved ? goldMat : mainMat);
    tailMesh.position.set(-0.02, 0.34, -0.26); tailMesh.rotation.x = -0.32; group.add(tailMesh);
    if (isEvolved) addEvolutionAura(group, 0x38bdf8, 1.24, false);
  } else if (charData.id === 'charmander') {
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.30, 28, 28), mainMat); body.scale.set(0.96, 1.08, 1.02); body.position.set(0, 0.42, 0); body.castShadow = true;
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.23, 22, 22), creamMat); belly.scale.set(0.92, 1.02, 0.56); belly.position.set(0, 0.40, 0.19);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.25, 28, 28), mainMat); head.position.set(0, 0.87, 0.08); head.castShadow = true;
    const snout = new THREE.Mesh(new THREE.SphereGeometry(0.15, 22, 22), mainMat); snout.scale.set(1.05, 0.72, 1.25); snout.position.set(0, 0.82, 0.28);
    group.add(body, belly, head, snout);
    [-0.15, 0.15].forEach(fx => {
      const foot = new THREE.Mesh(new THREE.SphereGeometry(0.105, 16, 16), mainMat); foot.scale.set(0.95, 0.68, 1.38); foot.position.set(fx, 0.15, 0.12); group.add(foot);
    });
    [-0.11, 0.11].forEach(ex => {
      const iris = new THREE.Mesh(new THREE.SphereGeometry(0.056, 16, 16), new THREE.MeshBasicMaterial({ color: 0x0d9488 })); iris.position.set(ex, 0.91, 0.29);
      const pup = new THREE.Mesh(new THREE.SphereGeometry(0.036, 14, 14), blackMat); pup.position.set(ex, 0.91, 0.325);
      const gl = new THREE.Mesh(new THREE.SphereGeometry(0.017, 10, 10), whiteMat); gl.position.set(ex + 0.015, 0.93, 0.348); group.add(iris, pup, gl);
    });
    const tailCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(0,0.28,-0.22), new THREE.Vector3(0,0.30,-0.48), new THREE.Vector3(0,0.52,-0.62)]);
    const tail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 16, 0.072, 12, false), mainMat);
    const fOut = new THREE.Mesh(new THREE.SphereGeometry(isEvolved ? 0.16 : 0.11, 14, 14), new THREE.MeshBasicMaterial({ color: 0xef4444 })); fOut.scale.set(0.85, 1.5, 0.85); fOut.position.set(0, 0.64, -0.64);
    const fMid = new THREE.Mesh(new THREE.SphereGeometry(isEvolved ? 0.11 : 0.075, 12, 12), new THREE.MeshBasicMaterial({ color: 0xfacc15 })); fMid.scale.set(0.8, 1.35, 0.8); fMid.position.set(0, 0.61, -0.64);
    group.add(tail, fOut, fMid);
    if (isEvolved) {
      const wingMat = new THREE.MeshStandardMaterial({ color: 0x0d9488, roughness: 0.28, side: THREE.DoubleSide });
      const wingL = new THREE.Group(); wingL.position.set(-0.22, 0.60, -0.10); wingL.add(new THREE.Mesh(createDragonWingGeo(true, 1.32), wingMat));
      const wingR = new THREE.Group(); wingR.position.set(0.22, 0.60, -0.10); wingR.add(new THREE.Mesh(createDragonWingGeo(false, 1.32), wingMat));
      [-0.12, 0.12].forEach(hx => { const h = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.30, 14), mainMat); h.position.set(hx, 1.15, -0.04); h.rotation.x = -0.65; group.add(h); });
      group.add(wingL, wingR); group.userData.wingL = wingL; group.userData.wingR = wingR;
      addEvolutionAura(group, 0xf97316, 1.30, false);
    }
  } else if (charData.id === 'squirtle') {
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.29, 26, 26), mainMat); body.position.set(0, 0.43, 0.02); body.castShadow = true;
    const plastron = new THREE.Mesh(new THREE.SphereGeometry(0.24, 22, 22), creamMat); plastron.scale.set(0.95, 1.0, 0.52); plastron.position.set(0, 0.42, 0.21);
    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.32, 26, 26), new THREE.MeshStandardMaterial({ color: isEvolved ? 0x9a3412 : 0xc2410c, roughness: 0.38 })); shell.scale.set(0.96, 1.06, 0.72); shell.position.set(0, 0.45, -0.15);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 28, 28), mainMat); head.position.set(0, 0.87, 0.08); head.castShadow = true;
    const tail = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.058, 14, 22), mainMat); tail.position.set(0, 0.30, -0.40); tail.rotation.y = Math.PI / 2;
    group.add(body, plastron, shell, head, tail);
    [-0.15, 0.15].forEach(fx => { const f = new THREE.Mesh(new THREE.SphereGeometry(0.105, 16, 16), mainMat); f.scale.set(1, 0.68, 1.32); f.position.set(fx, 0.15, 0.12); group.add(f); });
    [-0.11, 0.11].forEach(ex => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.056, 16, 16), brownMat); eye.position.set(ex, 0.90, 0.30);
      const pup = new THREE.Mesh(new THREE.SphereGeometry(0.036, 14, 14), blackMat); pup.position.set(ex, 0.90, 0.335);
      const gl = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 10), whiteMat); gl.position.set(ex + 0.015, 0.92, 0.355); group.add(eye, pup, gl);
    });
    if (isEvolved) {
      const cMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.42, roughness: 0.22 });
      [-0.22, 0.22].forEach(cx => {
        const can = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.088, 0.48, 18), cMat); can.rotation.x = Math.PI / 3.2; can.position.set(cx, 0.80, -0.08);
        const tip = new THREE.Mesh(new THREE.SphereGeometry(0.058, 12, 12), new THREE.MeshBasicMaterial({ color: 0x38bdf8 })); tip.position.set(cx, 0.92, 0.12); group.add(can, tip);
      });
      addEvolutionAura(group, 0x38bdf8, 1.24, false);
    }
  } else if (charData.id === 'bulbasaur') {
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.33, 28, 28), mainMat); body.scale.set(1.12, 0.78, 1.25); body.position.set(0, 0.36, -0.02); body.castShadow = true;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.25, 28, 28), mainMat); head.scale.set(1.15, 0.86, 1.02); head.position.set(0, 0.56, 0.30); head.castShadow = true;
    group.add(body, head);
    [[-0.22,0.24],[0.22,0.24],[-0.22,-0.24],[0.22,-0.24]].forEach(([fx, fz]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.26, 16), mainMat); leg.position.set(fx, 0.20, fz); group.add(leg);
    });
    [-0.16, 0.16].forEach(ex => {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.14, 12), mainMat); ear.position.set(ex, 0.76, 0.26); ear.rotation.z = ex < 0 ? 0.35 : -0.35;
      const eyeW = new THREE.Mesh(new THREE.SphereGeometry(0.056, 14, 14), new THREE.MeshBasicMaterial({ color: 0xef4444 })); eyeW.position.set(ex * 0.82, 0.60, 0.50);
      const gl = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 10), whiteMat); gl.position.set(ex * 0.82 + 0.015, 0.62, 0.545); group.add(ear, eyeW, gl);
    });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.36 });
    if (!isEvolved) {
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 24, 24), leafMat); bulb.position.set(0, 0.68, -0.14);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.22, 16), leafMat); tip.position.set(0, 0.96, -0.14); group.add(bulb, tip);
    } else {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.34, 16), brownMat); trunk.position.set(0, 0.72, -0.12); group.add(trunk);
      const petalMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.28 });
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const petal = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 16), petalMat); petal.scale.set(1.25, 0.32, 0.88); petal.position.set(Math.cos(a)*0.24, 0.92, -0.12 + Math.sin(a)*0.24); group.add(petal);
      }
      const cf = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 16), goldMat); cf.position.set(0, 0.96, -0.12); group.add(cf);
      addEvolutionAura(group, 0x4ade80, 1.24, false);
    }
  } else {
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.28, 26, 26), mainMat); body.position.set(0, 0.40, 0); body.castShadow = true;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 28, 28), mainMat); head.position.set(0, 0.84, 0.06); head.castShadow = true;
    group.add(body, head);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 16), creamMat); tuft.position.set(Math.cos(a)*0.20, 0.61, 0.04 + Math.sin(a)*0.18); group.add(tuft);
    }
    [-0.14, 0.14].forEach(fx => { const f = new THREE.Mesh(new THREE.SphereGeometry(0.095, 16, 16), mainMat); f.scale.set(0.9, 0.65, 1.35); f.position.set(fx, 0.14, 0.11); group.add(f); });
    [-0.105, 0.105].forEach(ex => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.056, 16, 16), isEvolved ? new THREE.MeshBasicMaterial({ color: 0x0284c7 }) : brownMat); eye.position.set(ex, 0.87, 0.30);
      const pup = new THREE.Mesh(new THREE.SphereGeometry(0.036, 14, 14), blackMat); pup.position.set(ex, 0.87, 0.33);
      const gl = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 10), whiteMat); gl.position.set(ex + 0.015, 0.895, 0.35); group.add(eye, pup, gl);
    });
    [-0.17, 0.17].forEach(ex => {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.095, 16, 16), mainMat); ear.scale.set(0.65, 2.25, 0.42); ear.position.set(ex, 1.16, 0.02); ear.rotation.z = ex < 0 ? 0.42 : -0.42; group.add(ear);
    });
    const tail = new THREE.Mesh(new THREE.SphereGeometry(0.18, 18, 18), mainMat); tail.scale.set(0.85, 1.45, 1.0); tail.position.set(0, 0.44, -0.34);
    const tt = new THREE.Mesh(new THREE.SphereGeometry(0.125, 14, 14), creamMat); tt.position.set(0, 0.60, -0.44); group.add(tail, tt);
    if (isEvolved) {
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.03, 10, 24), goldMat); halo.rotation.x = Math.PI / 2; halo.position.set(0, 1.34, 0.05); group.add(halo);
      addEvolutionAura(group, 0xfacc15, 1.28, false);
    }
  }

  addDizzyRing(group, 1.50);
  return group;
}

// -------------------------------------------------------------------------
// 5. 5 KARAKTER NARUTO 3D KONOHA (NARUTO, SASUKE, SAKURA, KAKASHI, HINATA)
// -------------------------------------------------------------------------
function createKonohaPlateTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#cbd5e1'; ctx.fillRect(0, 0, 128, 64);
  ctx.strokeStyle = '#64748b'; ctx.lineWidth = 4; ctx.strokeRect(4, 4, 120, 56);
  ctx.fillStyle = '#475569';
  [16, 112].forEach(x => [16, 32, 48].forEach(y => { ctx.beginPath(); ctx.arc(x, y, 3.5, 0, Math.PI * 2); ctx.fill(); }));
  ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 4.5;
  ctx.beginPath(); ctx.arc(64, 34, 14, 0, Math.PI * 1.65); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(76, 26); ctx.lineTo(92, 16); ctx.moveTo(50, 44); ctx.lineTo(40, 48); ctx.stroke();
  return new THREE.CanvasTexture(c);
}

function createNarutoFaceTexture(charId, isEvolved) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  const isKurama = charId === 'naruto' && isEvolved;
  ctx.fillStyle = isKurama ? '#fde047' : '#ffe0c8';
  ctx.fillRect(0, 0, 256, 256);

  const drawEye = (x, irisHex, isSlit = false, isSharingan = false) => {
    ctx.fillStyle = '#0f172a'; ctx.fillRect(x - 22, 112, 44, 7);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 19, 119, 38, 22);
    ctx.fillStyle = irisHex; ctx.beginPath(); ctx.arc(x, 130, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0f172a';
    if (isSlit) ctx.fillRect(x - 2.5, 120, 5, 20);
    else { ctx.beginPath(); ctx.arc(x, 130, 5, 0, Math.PI * 2); ctx.fill(); }
    if (isSharingan) {
      ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, 130, 8, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x + 4, 126, 3, 0, Math.PI * 2); ctx.fill();
  };

  if (charId === 'naruto') {
    drawEye(88, isKurama ? '#dc2626' : '#0ea5e9', isKurama, false);
    drawEye(168, isKurama ? '#dc2626' : '#0ea5e9', isKurama, false);
    ctx.strokeStyle = '#9a3412'; ctx.lineWidth = 4;
    [152, 164, 176].forEach(y => {
      ctx.beginPath(); ctx.moveTo(46, y); ctx.lineTo(78, y + 3); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(210, y); ctx.lineTo(178, y + 3); ctx.stroke();
    });
    ctx.strokeStyle = '#7c2d12'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(128, 178, 26, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  } else if (charId === 'sasuke') {
    drawEye(88, '#ef4444', false, true); drawEye(168, '#ef4444', false, true);
    ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(66, 102); ctx.lineTo(110, 110); ctx.moveTo(190, 102); ctx.lineTo(146, 110); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(106, 186); ctx.quadraticCurveTo(128, 192, 150, 182); ctx.stroke();
  } else if (charId === 'sakura') {
    drawEye(88, '#16a34a'); drawEye(168, '#16a34a');
    ctx.fillStyle = 'rgba(244,114,182,0.45)';
    ctx.beginPath(); ctx.arc(70, 156, 12, 0, Math.PI * 2); ctx.arc(186, 156, 12, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#be123c'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(128, 176, 18, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    if (isEvolved) {
      ctx.fillStyle = '#7e22ce'; ctx.beginPath(); ctx.moveTo(128, 72); ctx.lineTo(138, 86); ctx.lineTo(128, 100); ctx.lineTo(118, 86); ctx.closePath(); ctx.fill();
    }
  } else if (charId === 'kakashi') {
    ctx.fillStyle = '#1e293b'; ctx.fillRect(0, 146, 256, 110);
    drawEye(88, '#1e293b');
    if (isEvolved) {
      drawEye(168, '#ef4444', false, true);
      ctx.strokeStyle = '#991b1b'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(168, 96); ctx.lineTo(168, 150); ctx.stroke();
    } else {
      ctx.fillStyle = '#1e293b';
      ctx.beginPath(); ctx.moveTo(128, 88); ctx.lineTo(256, 72); ctx.lineTo(256, 148); ctx.lineTo(136, 148); ctx.closePath(); ctx.fill();
    }
  } else {
    drawEye(88, '#e9d5ff'); drawEye(168, '#e9d5ff');
    ctx.fillStyle = 'rgba(244,114,182,0.45)';
    ctx.beginPath(); ctx.arc(72, 156, 12, 0, Math.PI * 2); ctx.arc(184, 156, 12, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#9d174d'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(128, 178, 14, 0.2 * Math.PI, 0.8 * Math.PI); ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c); tex.anisotropy = 4; return tex;
}

function createNarutoTorsoTexture(charId, isEvolved) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  if (charId === 'naruto') {
    const isK = isEvolved;
    ctx.fillStyle = isK ? '#facc15' : '#f97316'; ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = isK ? '#ea580c' : '#1e293b'; ctx.fillRect(0, 0, 256, 72);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(122, 0, 12, 256);
    if (isK) {
      ctx.fillStyle = '#0f172a';
      [82, 102, 128, 154, 174].forEach(x => { ctx.beginPath(); ctx.arc(x, 42, 7, 0, Math.PI * 2); ctx.fill(); });
    }
  } else if (charId === 'sasuke') {
    ctx.fillStyle = '#f8fafc'; ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#ffe0c8'; ctx.beginPath(); ctx.moveTo(106, 0); ctx.lineTo(150, 0); ctx.lineTo(128, 118); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#7c3aed'; ctx.fillRect(0, 198, 256, 48);
  } else if (charId === 'sakura') {
    ctx.fillStyle = '#ec4899'; ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(122, 0, 12, 256);
    ctx.fillStyle = '#fce7f3'; ctx.beginPath(); ctx.arc(128, 118, 22, 0, Math.PI * 2); ctx.fill();
  } else if (charId === 'kakashi') {
    ctx.fillStyle = '#16a34a'; ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#15803d'; ctx.fillRect(58, 96, 52, 68); ctx.fillRect(146, 96, 52, 68);
    ctx.fillStyle = '#1e293b'; ctx.fillRect(124, 0, 8, 256);
  } else {
    ctx.fillStyle = '#c4b5fd'; ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#f8fafc'; ctx.fillRect(0, 178, 256, 78);
    ctx.fillStyle = '#7c3aed'; ctx.fillRect(122, 0, 12, 256);
  }
  const tex = new THREE.CanvasTexture(c); tex.anisotropy = 4; return tex;
}

function createCuteNarutoMesh(charData, isEvolved = false) {
  const group = new THREE.Group();
  const isKurama = charData.id === 'naruto' && isEvolved;
  const skinMat = new THREE.MeshStandardMaterial({ color: isKurama ? 0xfde047 : 0xffe0c8, roughness: 0.36 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45 });
  const cyanGlow = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const goldGlow = new THREE.MeshBasicMaterial({ color: 0xfacc15 });

  addPedestal(group, isKurama ? 0xfacc15 : charData.hex, 0.42);

  const torsoMat = new THREE.MeshStandardMaterial({ map: createNarutoTorsoTexture(charData.id, isEvolved), roughness: 0.36 });
  const sleeveColor = charData.id === 'naruto' ? (isKurama ? 0xfacc15 : 0xf97316)
    : (charData.id === 'sasuke' ? 0xf8fafc : (charData.id === 'sakura' ? 0xffe0c8 : (charData.id === 'kakashi' ? 0x1e293b : 0xc4b5fd)));
  const pantColor = charData.id === 'naruto' ? (isKurama ? 0xf59e0b : 0xf97316) : 0x1e293b;
  const hairColor = charData.id === 'naruto' ? 0xfacc15 : (charData.id === 'sasuke' ? 0x0f172a : (charData.id === 'sakura' ? 0xf472b6 : (charData.id === 'kakashi' ? 0xe2e8f0 : 0x312e81)));
  const bandColor = charData.id === 'sakura' ? 0xe11d48 : (charData.id === 'sasuke' ? 0x1d4ed8 : 0x1e293b);

  const sleeveMat = new THREE.MeshStandardMaterial({ color: sleeveColor, roughness: 0.38 });
  const pantMat = new THREE.MeshStandardMaterial({ color: pantColor, roughness: 0.42 });
  const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.32 });
  const bandMat = new THREE.MeshStandardMaterial({ color: bandColor, roughness: 0.40 });

  const legL = new THREE.Group(); legL.position.set(-0.115, 0.46, 0);
  const legR = new THREE.Group(); legR.position.set(0.115, 0.46, 0);
  [[-1, legL], [1, legR]].forEach(([sd, lg]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.076, 0.068, 0.32, 16), pantMat);
    leg.position.set(0, -0.16, 0); leg.castShadow = true;
    const sandal = new THREE.Mesh(new THREE.SphereGeometry(0.082, 14, 14), darkMat);
    sandal.scale.set(0.95, 0.52, 1.42); sandal.position.set(0, -0.34, 0.06);
    lg.add(leg, sandal);
    if (sd === 1) {
      const wrap = new THREE.Mesh(new THREE.CylinderGeometry(0.079, 0.076, 0.085, 14), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
      wrap.position.set(0, -0.11, 0);
      const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.11, 0.085), darkMat);
      pouch.position.set(0.075, -0.11, 0.01);
      lg.add(wrap, pouch);
    }
    group.add(lg);
  });

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.165, 0.41, 22), torsoMat);
  torso.scale.set(1.04, 1, 0.80); torso.position.y = 0.66; torso.rotation.y = -Math.PI / 2; torso.castShadow = true;
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.045, 10, 22), charData.id === 'naruto' ? darkMat : sleeveMat);
  collar.rotation.x = Math.PI / 2; collar.position.y = 0.86;
  group.add(torso, collar);

  if (charData.id === 'sasuke') {
    const obi = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.055, 12, 22), new THREE.MeshStandardMaterial({ color: 0x7c3aed, roughness: 0.42 }));
    obi.rotation.x = Math.PI / 2; obi.position.y = 0.48;
    const sword = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.62, 10), darkMat);
    sword.rotation.z = Math.PI / 2.2; sword.position.set(0, 0.48, -0.22);
    group.add(obi, sword);
  }

  const armL = new THREE.Group(); armL.position.set(-0.24, 0.81, 0);
  const armR = new THREE.Group(); armR.position.set(0.24, 0.81, 0);
  [[-1, armL], [1, armR]].forEach(([sd, ag]) => {
    const sl = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.055, 0.34, 14), sleeveMat);
    sl.position.set(sd * 0.03, -0.15, 0.05); sl.rotation.x = -0.35; sl.rotation.z = sd * 0.12;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.062, 12, 12), charData.id === 'sakura' ? darkMat : skinMat);
    hand.position.set(sd * 0.04, -0.32, 0.12);
    ag.add(sl, hand); group.add(ag);
  });

  const faceMat = new THREE.MeshStandardMaterial({ map: createNarutoFaceTexture(charData.id, isEvolved), roughness: 0.35 });
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.225, 28, 28), faceMat);
  head.scale.set(0.96, 1.03, 0.98);
  head.position.y = 1.10; head.rotation.y = -Math.PI / 2; head.castShadow = true;
  [-0.215, 0.215].forEach(ex => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 12), skinMat);
    ear.scale.set(0.52, 1.12, 0.82); ear.position.set(ex, 1.08, -0.01);
    group.add(ear);
  });
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.020, 0.048, 8), skinMat);
  nose.rotation.x = Math.PI / 2.1; nose.position.set(0, 1.06, 0.225);
  const ninjaBelt = new THREE.Mesh(new THREE.CylinderGeometry(0.172, 0.172, 0.055, 20), darkMat);
  ninjaBelt.position.y = 0.47;
  const backPouch = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.085, 0.075), darkMat);
  backPouch.position.set(0, 0.47, -0.185);
  group.add(head, nose, ninjaBelt, backPouch);

  let bandTail = null;
  if (charData.id !== 'hinata') {
    const headband = new THREE.Mesh(new THREE.CylinderGeometry(0.232, 0.232, 0.095, 24, 1, true), bandMat);
    headband.position.y = 1.18;
    const plateMat = new THREE.MeshStandardMaterial({ map: createKonohaPlateTexture(), metalness: 0.35, roughness: 0.26 });
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.088, 0.04), plateMat);
    plate.position.set(0, 1.18, 0.228);
    bandTail = new THREE.Group();
    bandTail.position.set(0, 1.18, -0.23);
    [-0.045, 0.045].forEach((rx, i) => {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.025, 0.34), bandMat);
      rib.position.set(rx, -0.04 - i * 0.02, -0.16);
      rib.rotation.y = rx * 2.2;
      bandTail.add(rib);
    });
    group.add(headband, plate, bandTail);
  }

  if (charData.id === 'naruto') {
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.088, 0.28, 10), hairMat);
      sp.position.set(Math.cos(a) * 0.16, 1.31, Math.sin(a) * 0.16);
      sp.rotation.z = -Math.cos(a) * 0.62; sp.rotation.x = Math.sin(a) * 0.62;
      group.add(sp);
    }
    const rasengan = new THREE.Mesh(new THREE.SphereGeometry(isEvolved ? 0.15 : 0.10, 16, 16), isEvolved ? goldGlow : cyanGlow);
    rasengan.position.set(0.06, -0.34, 0.22); armR.add(rasengan);
    if (isEvolved) {
      [-0.35, 0, 0.35].forEach(tx => {
        const tc = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.45, -0.18), new THREE.Vector3(tx * 1.1, 0.65, -0.45), new THREE.Vector3(tx * 1.4, 1.15, -0.62)]);
        group.add(new THREE.Mesh(new THREE.TubeGeometry(tc, 14, 0.055, 8, false), new THREE.MeshBasicMaterial({ color: 0xf97316 })));
      });
      addEvolutionAura(group, 0xfacc15, 1.46, false);
    }
  } else if (charData.id === 'sasuke') {
    for (let i = 0; i < 7; i++) {
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.34, 10), hairMat);
      sp.position.set((i - 3) * 0.068, 1.26, -0.14 - (i % 2) * 0.05); sp.rotation.x = -0.92; group.add(sp);
    }
    [-0.17, 0.17].forEach(bx => {
      const bang = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.26, 8), hairMat);
      bang.position.set(bx, 1.06, 0.15); bang.rotation.x = Math.PI; group.add(bang);
    });
    const chidori = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), cyanGlow); chidori.position.set(0.05, -0.34, 0.20); armR.add(chidori);
    if (isEvolved) {
      const susMat = new THREE.MeshStandardMaterial({ color: 0x9333ea, transparent: true, opacity: 0.78, emissive: 0x7e22ce, emissiveIntensity: 0.4, side: THREE.DoubleSide });
      const wingL = new THREE.Group(); wingL.position.set(-0.20, 0.72, -0.15); wingL.add(new THREE.Mesh(createDragonWingGeo(true, 1.25), susMat));
      const wingR = new THREE.Group(); wingR.position.set(0.20, 0.72, -0.15); wingR.add(new THREE.Mesh(createDragonWingGeo(false, 1.25), susMat));
      group.add(wingL, wingR); group.userData.wingL = wingL; group.userData.wingR = wingR;
      addEvolutionAura(group, 0xa855f7, 1.46, false);
    }
  } else if (charData.id === 'sakura') {
    const hCap = new THREE.Mesh(new THREE.SphereGeometry(0.245, 20, 20), hairMat); hCap.scale.set(1.06, 1.0, 1.05); hCap.position.set(0, 1.15, -0.05); group.add(hCap);
    [-0.19, 0.19].forEach(bx => {
      const bob = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.04, 0.28, 10), hairMat); bob.position.set(bx, 1.04, 0.06); group.add(bob);
    });
    if (isEvolved) addEvolutionAura(group, 0xf472b6, 1.44, false);
  } else if (charData.id === 'kakashi') {
    for (let i = 0; i < 8; i++) {
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.34, 10), hairMat);
      sp.position.set(-0.10 + i * 0.036, 1.32, -0.05 + (i % 2) * 0.06); sp.rotation.z = 0.58; group.add(sp);
    }
    const raikiri = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), cyanGlow); raikiri.position.set(0.05, -0.34, 0.22); armR.add(raikiri);
    if (isEvolved) addEvolutionAura(group, 0x38bdf8, 1.46, false);
  } else {
    const hTop = new THREE.Mesh(new THREE.SphereGeometry(0.245, 20, 20), hairMat); hTop.position.set(0, 1.14, -0.04);
    const hBack = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.24, 0.58, 16), hairMat); hBack.position.set(0, 0.78, -0.14);
    const bangs = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.10, 0.08), hairMat); bangs.position.set(0, 1.24, 0.18);
    group.add(hTop, hBack, bangs);
    if (isEvolved) {
      [armL, armR].forEach(ag => {
        const lion = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 14), cyanGlow);
        lion.scale.set(1.1, 1.1, 1.4); lion.position.set(0, -0.34, 0.20); ag.add(lion);
      });
      addEvolutionAura(group, 0x38bdf8, 1.44, false);
    }
  }

  addDizzyRing(group, 1.58);
  group.userData.armL = armL; group.userData.armR = armR;
  group.userData.legL = legL; group.userData.legR = legR;
  if (bandTail) group.userData.bandTail = bandTail;
  return group;
}

// -------------------------------------------------------------------------
// 6. 5 KARAKTER SPONGEBOB 3D (SPONGEBOB, PATRICK, SQUIDWARD, KRABS, SANDY)
// -------------------------------------------------------------------------
function createSpongeBodyTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#facc15'; ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = '#a3a81e';
  [[34,38,16],[220,44,18],[40,148,14],[216,136,15],[195,22,10],[62,22,10]].forEach(([x, y, r]) => {
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  });
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 178, 256, 30);
  ctx.fillStyle = '#92400e'; ctx.fillRect(0, 208, 256, 48);
  ctx.fillStyle = '#0f172a';
  [22, 74, 152, 204].forEach(x => ctx.fillRect(x, 214, 30, 10));
  ctx.fillStyle = '#ef4444';
  ctx.beginPath(); ctx.moveTo(116, 178); ctx.lineTo(140, 178); ctx.lineTo(134, 218); ctx.lineTo(128, 232); ctx.lineTo(122, 218); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 6;
  [84, 172].forEach(ex => {
    [-20, 0, 20].forEach(dx => { ctx.beginPath(); ctx.moveTo(ex + dx, 58); ctx.lineTo(ex + dx * 1.15, 40); ctx.stroke(); });
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(ex, 88, 30, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(ex, 88, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(ex, 88, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(ex + 5, 82, 4, 0, Math.PI * 2); ctx.fill();
  });
  ctx.fillStyle = '#7f1d1d';
  ctx.beginPath(); ctx.arc(128, 128, 42, 0.08 * Math.PI, 0.92 * Math.PI); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fb7185';
  ctx.beginPath(); ctx.arc(128, 158, 18, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(108, 130, 16, 20); ctx.fillRect(132, 130, 16, 20);
  ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 3;
  ctx.strokeRect(108, 130, 16, 20); ctx.strokeRect(132, 130, 16, 20);
  const tex = new THREE.CanvasTexture(c); tex.anisotropy = 4; return tex;
}

function createPatrickShortsTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#a3e635'; ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = '#9333ea';
  [[42,64],[128,44],[210,72],[82,102],[174,104]].forEach(([x, y]) => {
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      ctx.beginPath(); ctx.arc(x + Math.cos(a) * 14, y + Math.sin(a) * 14, 10, 0, Math.PI * 2); ctx.fill();
    }
  });
  return new THREE.CanvasTexture(c);
}

function createCuteSpongebobMesh(charData, isEvolved = false) {
  const group = new THREE.Group();
  const blackMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.28 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.28 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.40, roughness: 0.22 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.30 });

  addPedestal(group, charData.hex, 0.42);

  if (charData.id === 'spongebob') {
    const spongeMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.38 });
    const faceMat = new THREE.MeshStandardMaterial({ map: createSpongeBodyTexture(), roughness: 0.36 });
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.66, 0.30),
      [spongeMat, spongeMat, spongeMat, spongeMat, faceMat, spongeMat]
    );
    body.position.set(0, 0.72, 0); body.castShadow = true;
    const nose = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.16, 12), spongeMat);
    nose.rotation.x = Math.PI / 2; nose.position.set(0, 0.74, 0.22);
    group.add(body, nose);

    const legL = new THREE.Group(); legL.position.set(-0.14, 0.40, 0);
    const legR = new THREE.Group(); legR.position.set(0.14, 0.40, 0);
    [legL, legR].forEach(lg => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.28, 10), spongeMat); leg.position.set(0, -0.14, 0);
      const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.12, 10), whiteMat); sock.position.set(0, -0.20, 0);
      const shoe = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 14), blackMat); shoe.scale.set(0.9, 0.55, 1.5); shoe.position.set(0, -0.30, 0.05);
      lg.add(leg, sock, shoe);
      group.add(lg);
    });
    group.userData.legL = legL; group.userData.legR = legR;

    const armL = new THREE.Group(); armL.position.set(-0.30, 0.66, 0);
    const armR = new THREE.Group(); armR.position.set(0.30, 0.66, 0);
    [[-1, armL], [1, armR]].forEach(([sd, ag]) => {
      const slv = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.055, 0.12, 12), whiteMat); slv.position.set(sd * 0.02, -0.02, 0); slv.rotation.z = sd * 0.45;
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.28, 10), spongeMat); arm.position.set(sd * 0.08, -0.16, 0.04); arm.rotation.z = sd * 0.25;
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 12), spongeMat); hand.position.set(sd * 0.11, -0.30, 0.06);
      ag.add(slv, arm, hand); group.add(ag);
    });
    group.userData.armL = armL; group.userData.armR = armR;

    if (isEvolved) {
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.42, 10), goldMat); handle.position.set(0.11, -0.18, 0.20); handle.rotation.x = 0.65;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.025), goldMat); blade.position.set(0.11, -0.02, 0.34); blade.rotation.x = 0.65;
      armR.add(handle, blade);
      addEvolutionAura(group, 0x38bdf8, 1.15, true);
    }
    addDizzyRing(group, 1.32);
    return group;
  }

  if (charData.id === 'patrick') {
    const pinkMat = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.38 });
    const shortsMat = new THREE.MeshStandardMaterial({ map: createPatrickShortsTexture(), roughness: 0.42 });
    const torso = new THREE.Mesh(new THREE.ConeGeometry(0.36, 1.12, 24), pinkMat);
    torso.position.set(0, 0.78, 0); torso.castShadow = true;
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.34, 24, 24), pinkMat);
    belly.scale.set(1.02, 0.85, 0.92); belly.position.set(0, 0.46, 0.04);
    const shorts = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.26, 24), shortsMat);
    shorts.position.set(0, 0.32, 0);
    group.add(torso, belly, shorts);

    [-0.15, 0.15].forEach(lx => {
      const leg = new THREE.Mesh(new THREE.ConeGeometry(0.10, 0.26, 14), pinkMat);
      leg.rotation.x = Math.PI; leg.position.set(lx, 0.16, 0.02); group.add(leg);
    });

    const armL = new THREE.Group(); armL.position.set(-0.26, 0.68, 0);
    const armR = new THREE.Group(); armR.position.set(0.26, 0.68, 0);
    [[-1, armL], [1, armR]].forEach(([sd, ag]) => {
      const a = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.42, 14), pinkMat);
      a.position.set(sd * 0.16, 0.04, 0.02); a.rotation.z = sd * -1.15; ag.add(a); group.add(ag);
    });
    group.userData.armL = armL; group.userData.armR = armR;

    [-0.075, 0.075].forEach(ex => {
      const ew = new THREE.Mesh(new THREE.SphereGeometry(0.068, 16, 16), whiteMat); ew.scale.set(0.85, 1.25, 0.6); ew.position.set(ex, 0.96, 0.17);
      const ep = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 12), blackMat); ep.position.set(ex, 0.96, 0.21);
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.032, 0.03), blackMat); brow.position.set(ex, 1.08, 0.15); brow.rotation.z = ex < 0 ? 0.25 : -0.25;
      group.add(ew, ep, brow);
    });
    const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 16), new THREE.MeshBasicMaterial({ color: 0x7f1d1d }));
    mouth.scale.set(1.0, 1.15, 0.4); mouth.position.set(0, 0.77, 0.23); group.add(mouth);

    if (isEvolved) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.62, 10), new THREE.MeshStandardMaterial({ color: 0x92400e }));
      pole.position.set(0.28, 0.18, 0.14); pole.rotation.z = -0.3;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.02, 8, 18), new THREE.MeshBasicMaterial({ color: 0xf472b6 }));
      rim.position.set(0.36, 0.48, 0.14);
      armR.add(pole, rim);
      addEvolutionAura(group, 0xf472b6, 1.38, true);
    }
    addDizzyRing(group, 1.48);
    return group;
  }

  if (charData.id === 'squidward') {
    const sqMat = new THREE.MeshStandardMaterial({ color: 0x5eead4, roughness: 0.38 });
    const shirtMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.45 });
    [[-0.14,0.08],[0.14,0.08],[-0.12,-0.10],[0.12,-0.10]].forEach(([fx, fz]) => {
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.058, 0.34, 12), sqMat); t.position.set(fx, 0.22, fz);
      const foot = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 12), sqMat); foot.scale.set(1.1, 0.5, 1.35); foot.position.set(fx, 0.11, fz + 0.04);
      group.add(t, foot);
    });
    const shirt = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.42, 18), shirtMat); shirt.position.set(0, 0.58, 0); shirt.castShadow = true;
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.078, 0.18, 14), sqMat); neck.position.set(0, 0.86, 0);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.25, 26, 26), sqMat); head.scale.set(1.15, 0.96, 1.0); head.position.set(0, 1.12, 0); head.castShadow = true;
    const jaw = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.18, 16), sqMat); jaw.position.set(0, 0.94, 0.04);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.082, 18, 18), sqMat); nose.scale.set(0.85, 1.65, 0.95); nose.position.set(0, 0.96, 0.24);
    group.add(shirt, neck, head, jaw, nose);

    [-0.085, 0.085].forEach(ex => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.062, 14, 14), new THREE.MeshBasicMaterial({ color: 0xfef08a })); eye.scale.set(0.85, 1.15, 0.5); eye.position.set(ex, 1.07, 0.21);
      const lid = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.055, 0.04), sqMat); lid.position.set(ex, 1.11, 0.23);
      const pup = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.036, 0.02), redMat); pup.position.set(ex, 1.05, 0.245);
      group.add(eye, lid, pup);
    });

    const armL = new THREE.Group(); armL.position.set(-0.18, 0.72, 0);
    const armR = new THREE.Group(); armR.position.set(0.18, 0.72, 0);
    [[-1, armL], [1, armR]].forEach(([sd, ag]) => {
      const sl = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.16, 12), shirtMat); sl.position.set(sd * 0.05, -0.05, 0); sl.rotation.z = sd * 0.4;
      const ar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.30, 10), sqMat); ar.position.set(sd * 0.11, -0.22, 0.04);
      ag.add(sl, ar); group.add(ag);
    });
    group.userData.armL = armL; group.userData.armR = armR;

    if (isEvolved) {
      const clarinet = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.048, 0.48, 12), goldMat);
      clarinet.position.set(0.10, -0.24, 0.20); clarinet.rotation.x = 0.9; armR.add(clarinet);
      addEvolutionAura(group, 0x5eead4, 1.44, true);
    }
    addDizzyRing(group, 1.54);
    return group;
  }

  if (charData.id === 'mrkrabs') {
    const crabMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.28 });
    const shirtMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.40 });
    const pantMat = new THREE.MeshStandardMaterial({ color: 0x4f46e5, roughness: 0.42 });
    [-0.18, 0.18].forEach(lx => {
      const leg = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.24, 10), crabMat); leg.rotation.x = Math.PI; leg.position.set(lx, 0.18, 0); group.add(leg);
    });
    const pants = new THREE.Mesh(new THREE.SphereGeometry(0.34, 24, 24), pantMat); pants.scale.set(1.12, 0.72, 0.92); pants.position.set(0, 0.36, 0);
    const belt = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.032, 10, 24), blackMat); belt.rotation.x = Math.PI / 2; belt.position.set(0, 0.48, 0);
    const shirt = new THREE.Mesh(new THREE.SphereGeometry(0.32, 24, 24), shirtMat); shirt.scale.set(1.10, 0.65, 0.90); shirt.position.set(0, 0.58, 0); shirt.castShadow = true;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 24, 24), crabMat); head.scale.set(1.18, 0.72, 0.88); head.position.set(0, 0.78, 0);
    const grin = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.10, 0.08), whiteMat); grin.position.set(0, 0.73, 0.23);
    group.add(pants, belt, shirt, head, grin);

    [-0.10, 0.10].forEach(ex => {
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.46, 14), new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.26 }));
      stalk.position.set(ex, 1.14, 0.05);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.056, 12, 12), crabMat); cap.position.set(ex, 1.38, 0.05);
      const pup = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 10), blackMat); pup.position.set(ex, 1.10, 0.10);
      group.add(stalk, cap, pup);
    });

    const armL = new THREE.Group(); armL.position.set(-0.34, 0.64, 0);
    const armR = new THREE.Group(); armR.position.set(0.34, 0.64, 0);
    [[-1, armL], [1, armR]].forEach(([sd, ag]) => {
      const a = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.22, 10), crabMat); a.position.set(sd * 0.06, -0.06, 0.05); a.rotation.z = sd * 0.5;
      const claw = new THREE.Mesh(new THREE.SphereGeometry(0.16, 18, 18), crabMat); claw.scale.set(1.1, 0.9, 1.2); claw.position.set(sd * 0.14, -0.14, 0.16);
      ag.add(a, claw); group.add(ag);
    });
    group.userData.armL = armL; group.userData.armR = armR;

    if (isEvolved) addEvolutionAura(group, 0xfacc15, 1.48, true);
    addDizzyRing(group, 1.58);
    return group;
  }

  // SANDY CHEEKS
  const furMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.44 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.35, metalness: 0.25 });
  const pinkMat = new THREE.MeshStandardMaterial({ color: 0xec4899, roughness: 0.30 });

  [-0.12, 0.12].forEach(lx => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.068, 0.24, 14), whiteMat); leg.position.set(lx, 0.28, 0);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.14, 0.22), bootMat); boot.position.set(lx, 0.15, 0.04);
    group.add(leg, boot);
  });
  const suit = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.21, 0.42, 20), whiteMat); suit.position.set(0, 0.60, 0); suit.castShadow = true;
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.032, 10, 22), bootMat); collar.rotation.x = Math.PI / 2; collar.position.set(0, 0.80, 0);
  const patch = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.10, 0.03), new THREE.MeshBasicMaterial({ color: 0xf59e0b })); patch.position.set(0.08, 0.64, 0.21);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 22, 22), furMat); head.position.set(0, 1.02, 0);
  [-0.12, 0.12].forEach(ex => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 12), furMat); ear.position.set(ex, 1.18, 0);
    const ew = new THREE.Mesh(new THREE.SphereGeometry(0.046, 12, 12), whiteMat); ew.position.set(ex * 0.55, 1.06, 0.15);
    const ep = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 10), blackMat); ep.position.set(ex * 0.55, 1.06, 0.185);
    group.add(ear, ew, ep);
  });
  const helmet = new THREE.Mesh(
    new THREE.SphereGeometry(0.30, 26, 26),
    new THREE.MeshStandardMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.26, roughness: 0.10, metalness: 0.10 })
  );
  helmet.position.set(0, 1.04, 0);
  const flowerG = new THREE.Group();
  for (let f = 0; f < 5; f++) {
    const a = (f / 5) * Math.PI * 2;
    const pet = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), pinkMat);
    pet.position.set(Math.cos(a) * 0.065, Math.sin(a) * 0.065, 0); flowerG.add(pet);
  }
  flowerG.add(new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 10), goldMat));
  flowerG.position.set(-0.20, 1.24, 0.14); flowerG.rotation.y = -0.4;
  const tail = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 14), whiteMat); tail.scale.set(0.8, 1.4, 0.9); tail.position.set(0, 0.48, -0.28);
  group.add(suit, collar, patch, head, helmet, flowerG, tail);

  const armL = new THREE.Group(); armL.position.set(-0.25, 0.72, 0);
  const armR = new THREE.Group(); armR.position.set(0.25, 0.72, 0);
  [[-1, armL], [1, armR]].forEach(([sd, ag]) => {
    const a = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.052, 0.30, 12), whiteMat); a.position.set(sd * 0.06, -0.10, 0.04); a.rotation.z = sd * 0.45;
    const gl = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 12), isEvolved ? redMat : whiteMat); gl.position.set(sd * 0.14, -0.24, 0.06);
    ag.add(a, gl); group.add(ag);
  });
  group.userData.armL = armL; group.userData.armR = armR;

  if (isEvolved) addEvolutionAura(group, 0xf472b6, 1.40, false);
  addDizzyRing(group, 1.52);
  return group;
}

// =========================================================================
// RESEP WARNA CERAH & PEKAT ALA NAGA + GUGU GAGA UNTUK SEMUA 40 KARAKTER
// =========================================================================
function upgradeCharacterRealism(group, charData, envTexOverride = null) {
  const envTex = envTexOverride || window.charEnvMap || null;
  const tunedCache = new Map();

  function tuneMaterial(mat) {
    if (!mat || !mat.isMeshStandardMaterial) return mat;
    if (tunedCache.has(mat)) return tunedCache.get(mat);

    // 1. Jika material memakai tekstur Canvas (wajah/baju Avengers, Naruto, SpongeBob)
    if (mat.map) {
      mat.roughness = Math.min(0.42, Math.max(0.24, mat.roughness));
      mat.metalness = Math.min(0.22, mat.metalness);
      if (!mat.emissive || mat.emissive.getHex() === 0x000000) {
        mat.emissive = new THREE.Color(0xffffff);
        mat.emissiveMap = mat.map;
        mat.emissiveIntensity = 0.16;
      }
      if (envTex) {
        mat.envMap = envTex;
        mat.envMapIntensity = 0.18;
      }
      mat.needsUpdate = true;
      tunedCache.set(mat, mat);
      return mat;
    }

    // 2. Material warna solid: jaga saturasi tinggi & cerah alami seperti Naga & GuGu Gaga!
    if (mat.color) {
      const hsl = { h: 0, s: 0, l: 0 };
      mat.color.getHSL(hsl);
      if (hsl.s > 0.10) {
        mat.color.setHSL(
          hsl.h,
          Math.min(1.0, hsl.s * 1.15),
          Math.min(0.62, Math.max(0.22, hsl.l))
        );
      }
    }

    mat.roughness = Math.min(0.45, Math.max(0.24, mat.roughness));
    mat.metalness = Math.min(0.32, mat.metalness);

    if (!mat.transparent && (!mat.emissive || mat.emissive.getHex() === 0x000000)) {
      mat.emissive = mat.color.clone();
      mat.emissiveIntensity = 0.10;
    }

    if (envTex) {
      mat.envMap = envTex;
      mat.envMapIntensity = mat.metalness > 0.22 ? 0.42 : 0.20;
    }

    mat.needsUpdate = true;
    tunedCache.set(mat, mat);
    return mat;
  }

  group.traverse(obj => {
    if (!obj.isMesh) return;
    if (obj.position.y <= 0.03 && obj.rotation.x < -1.4) return;
    obj.castShadow = true;
    obj.receiveShadow = false;

    if (Array.isArray(obj.material)) {
      obj.material = obj.material.map(m => tuneMaterial(m));
    } else if (obj.material) {
      obj.material = tuneMaterial(obj.material);
    }
  });
  return group;
}

// -------------------------------------------------------------------------
// 7. ROUTER UTAMA + 5 HEWAN CHIBI 3D
// -------------------------------------------------------------------------
function createCuteCharacterMesh(charData, isEvolved = false, envTexOverride = null) {
  if (charData.isSpongebob) return upgradeCharacterRealism(createCuteSpongebobMesh(charData, isEvolved), charData, envTexOverride);
  if (charData.isNaruto) return upgradeCharacterRealism(createCuteNarutoMesh(charData, isEvolved), charData, envTexOverride);
  if (charData.isAvenger) return upgradeCharacterRealism(createCuteAvengerMesh(charData, isEvolved), charData, envTexOverride);
  if (charData.isCar) return upgradeCharacterRealism(createCuteCarMesh(charData, isEvolved), charData, envTexOverride);
  if (charData.isDragon) return upgradeCharacterRealism(createCuteDragonMesh(charData, isEvolved), charData, envTexOverride);
  if (charData.isGugu) return upgradeCharacterRealism(createCuteGuguMesh(charData, isEvolved), charData, envTexOverride);
  if (charData.isPokemon) return upgradeCharacterRealism(createCutePokemonMesh(charData, isEvolved), charData, envTexOverride);

  const group = new THREE.Group();
  const mainMat = new THREE.MeshStandardMaterial({ color: charData.hex, roughness: 0.28 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.30 });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.32 });
  const pinkMat = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.30 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.28 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.32, roughness: 0.24 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.12 });
  const cheekMat = new THREE.MeshBasicMaterial({ color: 0xfda4af });

  addPedestal(group, charData.hex, 0.39);

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.29, 26, 26), mainMat); body.position.y = 0.38; body.castShadow = true;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 30, 30), mainMat); head.position.y = 0.82; head.castShadow = true;
  group.add(body, head);

  const legL = new THREE.Group(); legL.position.set(-0.14, 0.22, 0.04);
  const legR = new THREE.Group(); legR.position.set(0.14, 0.22, 0.04);
  [legL, legR].forEach(lg => {
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 14), mainMat);
    f.scale.set(0.95, 0.65, 1.3); f.position.set(0, -0.12, 0.06);
    lg.add(f); group.add(lg);
  });
  group.userData.legL = legL; group.userData.legR = legR;
  [-0.12, 0.12].forEach(ex => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.058, 16, 16), eyeMat); eye.position.set(ex, 0.85, 0.28);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 10), whiteMat); glint.position.set(ex + 0.018, 0.875, 0.325);
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 12), cheekMat); cheek.scale.set(1.25, 0.62, 0.42); cheek.position.set(ex * 1.55, 0.76, 0.26);
    group.add(eye, glint, cheek);
  });

  if (charData.id === 'kiko') {
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.21, 18, 18), creamMat); belly.scale.set(0.95, 0.9, 0.55); belly.position.set(0, 0.37, 0.17);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), pinkMat); nose.position.set(0, 0.79, 0.32);
    group.add(belly, nose);
    [-0.19, 0.19].forEach(ex => { const ear = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.23, 16), mainMat); ear.position.set(ex, 1.12, 0.02); ear.rotation.z = ex < 0 ? 0.28 : -0.28; group.add(ear); });
  } else if (charData.id === 'bobi') {
    const snout = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 16), creamMat); snout.position.set(0, 0.77, 0.28); group.add(snout);
    [-0.24, 0.24].forEach(ex => { const ear = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 16), mainMat); ear.position.set(ex, 1.09, 0); group.add(ear); });
  } else if (charData.id === 'lulu') {
    [-0.12, 0.12].forEach(ex => { const ear = new THREE.Mesh(new THREE.SphereGeometry(0.088, 18, 18), mainMat); ear.scale.set(0.75, 2.55, 0.65); ear.position.set(ex, 1.26, 0); ear.rotation.z = ex < 0 ? 0.14 : -0.14; group.add(ear); });
  } else if (charData.id === 'dodo') {
    [[0,1.14,-0.05],[0,1.03,-0.22],[0,0.85,-0.32]].forEach(([sx,sy,sz]) => { const sp = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 12), goldMat); sp.position.set(sx, sy, sz); group.add(sp); });
  } else if (charData.id === 'pipo') {
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.16, 12), goldMat); beak.rotation.x = Math.PI / 2; beak.position.set(0, 0.78, 0.35);
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.055, 12, 24), redMat); scarf.rotation.x = Math.PI / 2; scarf.position.y = 0.56;
    group.add(beak, scarf);
  }

  if (isEvolved) addEvolutionAura(group, 0xfacc15, 1.24, true);
  addDizzyRing(group, 1.48);
  return upgradeCharacterRealism(group, charData, envTexOverride);
}

// =========================================================================
// PARTIKEL 3D + CINCIN SHOCKWAVE & SPEED RING (NAIK TANGGA / TURUN ULAR)
// =========================================================================
function spawnShockwaveRing(position, colorHex = 0xfacc15, maxScale = 3.2, duration = 0.55) {
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.28, 0.45, 32),
    new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.95, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(position.x, position.y + 0.08, position.z);
  ring.userData = { age: 0, maxAge: duration, maxScale };
  scene.add(ring);
  effectRings.push(ring);
}

function spawnSpeedRing(position, direction, colorHex = 0xfef08a) {
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.68, 0.055, 10, 28),
    new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.95 })
  );
  ring.position.copy(position);
  ring.lookAt(position.clone().add(direction));
  ring.userData = { age: 0, maxAge: 0.52, maxScale: 2.3 };
  scene.add(ring);
  effectRings.push(ring);
}

function spawnBurstParticles(position, mode = 'ladder', count = 24) {
  const palettes = {
    ladder: [0xfacc15, 0xf97316, 0x38bdf8, 0x4ade80, 0xf472b6],
    snake: [0xc084fc, 0xf472b6, 0xfef08a, 0xffffff],
    dust: [0xffffff, 0xf1f5f9, 0xe2e8f0, 0xfef3c7],
    gamma: [0x4ade80, 0x22c55e, 0x86efac, 0xfef08a]
  };
  const colors = palettes[mode] || palettes.ladder;
  for (let i = 0; i < count; i++) {
    const geo = (mode === 'ladder' || mode === 'gamma')
      ? new THREE.OctahedronGeometry(0.14, 0)
      : new THREE.SphereGeometry(mode === 'dust' ? 0.16 : 0.10, 8, 8);
    const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: colors[i % colors.length], transparent: true, opacity: 1 }));
    mesh.position.copy(position);
    mesh.position.y += mode === 'dust' ? 0.25 : 0.65;
    const a = Math.random() * Math.PI * 2;
    const sp = mode === 'dust' ? (2.2 + Math.random() * 2.2) : (1.6 + Math.random() * 2.6);
    mesh.userData = {
      vel: new THREE.Vector3(Math.cos(a) * sp, (mode === 'dust' ? 1.2 : 2.5) + Math.random() * 2.2, Math.sin(a) * sp),
      life: 1.0,
      decay: mode === 'dust' ? 1.35 : (0.75 + Math.random() * 0.45)
    };
    scene.add(mesh);
    particles.push(mesh);
  }
}

function spawnFireBreath(origin, direction, scale = 1.0, count = 4) {
  if (fireParticles.length > 220) return;
  const dirNorm = direction.clone().normalize();
  for (let i = 0; i < count; i++) {
    const size = (0.14 + Math.random() * 0.12) * scale;
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(size, 7, 7), new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.95 }));
    mesh.position.copy(origin);
    const spread = 0.24 * scale, speed = (4.2 + Math.random() * 3.2) * scale;
    const vel = dirNorm.clone().multiplyScalar(speed);
    vel.x += (Math.random()-0.5)*spread*speed; vel.y += (Math.random()-0.2)*spread*speed*0.7; vel.z += (Math.random()-0.5)*spread*speed;
    mesh.userData = { vel, age: 0, maxAge: 0.38 + Math.random() * 0.24 };
    scene.add(mesh); fireParticles.push(mesh);
  }
}

function spawnMoveTrail(origin, backwardDir, type) {
  if (particles.length > 180) return;
  const dir = backwardDir.clone().normalize();
  const palettes = {
    nos: [0x38bdf8, 0x0ea5e9, 0xbae6fd, 0xffffff],
    repulsor: [0x38bdf8, 0xfef08a, 0xffffff],
    thunder: [0x38bdf8, 0xfef08a, 0x818cf8],
    web: [0xffffff, 0xe2e8f0, 0xef4444],
    gamma: [0x4ade80, 0x16a34a, 0xfef08a],
    snow: [0xffffff, 0xe0f2fe, 0xbae6fd],
    electric: [0xfef08a, 0xfacc15, 0x38bdf8],
    fire: [0xfef08a, 0xf97316, 0xef4444],
    water: [0x38bdf8, 0x0ea5e9, 0xe0f2fe],
    grass: [0x4ade80, 0x22c55e, 0xfef08a],
    snake: [0xc084fc, 0xf472b6, 0xffffff],
    rasengan: [0x38bdf8, 0xbae6fd, 0xffffff],
    kurama: [0xf97316, 0xfacc15, 0xef4444],
    sakura: [0xf9a8d4, 0xf472b6, 0xffffff],
    wind: [0xe0f2fe, 0xffffff, 0xbae6fd],
    bubble: [0x67e8f9, 0xbae6fd, 0xffffff, 0xf9a8d4],
    star: [0xfacc15, 0xf472b6, 0xffffff]
  };
  const colors = palettes[type] || palettes.star;
  const count = (type === 'nos' || type === 'repulsor') ? 3 : 2;
  for (let i = 0; i < count; i++) {
    const geo = (type === 'nos' || type === 'electric' || type === 'thunder' || type === 'star')
      ? new THREE.OctahedronGeometry(0.11 + Math.random() * 0.05, 0)
      : new THREE.SphereGeometry(0.08 + Math.random() * 0.05, 6, 6);
    const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: colors[Math.floor(Math.random() * colors.length)], transparent: true, opacity: 0.95 }));
    mesh.position.copy(origin);
    mesh.position.x += (Math.random()-0.5)*0.24; mesh.position.z += (Math.random()-0.5)*0.24;
    const speed = (type === 'nos' || type === 'repulsor') ? (3.6 + Math.random()*2.2) : (1.5 + Math.random()*1.4);
    const vel = dir.clone().multiplyScalar(speed);
    vel.x += (Math.random()-0.5)*1.2; vel.y = (type === 'nos' || type === 'repulsor') ? (0.4 + Math.random()*0.5) : (1.5 + Math.random()*1.2); vel.z += (Math.random()-0.5)*1.2;
    mesh.userData = { vel, life: 1.0, decay: (type === 'nos' || type === 'repulsor') ? 2.6 : 1.8 };
    scene.add(mesh); particles.push(mesh);
  }
}

function spawnWinConfetti() {
  const colors = [0xef4444, 0xf59e0b, 0x10b981, 0x3b82f6, 0xa855f7, 0xec4899];
  for (let i = 0; i < 95; i++) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.16), new THREE.MeshBasicMaterial({ color: colors[i % colors.length] }));
    mesh.position.set((Math.random()-0.5)*16, 8 + Math.random()*10, (Math.random()-0.5)*16);
    mesh.userData = { fallSpeed: 1.8 + Math.random()*2.2, rotSpeed: new THREE.Vector3(Math.random()*5, Math.random()*5, Math.random()*5) };
    scene.add(mesh); confettiPieces.push(mesh);
  }
}

function clearConfetti() {
  confettiPieces.forEach(c => scene.remove(c));
  confettiPieces = [];
}

// =========================================================================
// 6 MOBIL HOT WHEELS 3D (+ MOBIL BANTENG) & EVOLUSI MONSTER CAR 4x4
// =========================================================================
function createHotWheelsMesh(charData, isEvolved = false, customEnvMap = null) {
  const g = new THREE.Group();
  const bodyG = new THREE.Group();
  const envMap = customEnvMap || window.charEnvMap || null;

  const paintMat = new THREE.MeshStandardMaterial({
    color: charData.color || 0xf97316,
    metalness: 0.78,
    roughness: 0.16,
    envMap,
    envMapIntensity: 1.15
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: charData.accentColor || 0xfacc15,
    metalness: 0.35,
    roughness: 0.18,
    envMap
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: isEvolved ? 0xfacc15 : 0xe2e8f0,
    metalness: 0.90,
    roughness: 0.12,
    envMap,
    envMapIntensity: 1.2
  });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.52, metalness: 0.20 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    metalness: 0.65,
    roughness: 0.10,
    transparent: true,
    opacity: 0.85,
    envMap
  });
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
  const fireCoreMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const headLightMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const tailLightMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });

  if (typeof addPedestal === 'function') {
    addPedestal(g, charData.hex || charData.color || 0xf97316, isEvolved ? 0.54 : 0.46);
  }

  function addHWWheel(x, z, radius = 0.17, width = 0.12, rimColor = 0xfacc15, isMonster = false) {
    const wg = new THREE.Group();
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 18), darkMat);
    tire.rotation.z = Math.PI / 2; tire.castShadow = true;
    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.56, radius * 0.56, width + 0.02, 12),
      new THREE.MeshStandardMaterial({ color: rimColor, metalness: 0.85, roughness: 0.16, envMap })
    );
    rim.rotation.z = Math.PI / 2;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.22, radius * 0.22, width + 0.04, 10), darkMat);
    hub.rotation.z = Math.PI / 2;
    wg.add(tire, rim, hub);

    if (isMonster) {
      const treadGeo = new THREE.BoxGeometry(width * 0.94, 0.055, 0.08);
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * Math.PI * 2;
        const lug = new THREE.Mesh(treadGeo, darkMat);
        lug.position.set(0, Math.sin(a) * radius, Math.cos(a) * radius);
        lug.rotation.x = -a;
        wg.add(lug);
      }
    }
    wg.position.set(x, radius, z);
    g.add(wg);
  }

  let rimCol = 0xfacc15;

  if (charData.id === 'hw_twinmill') {
    rimCol = 0xfacc15;
    const lower = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.16, 1.24), paintMat); lower.position.set(0, 0.21, 0); lower.castShadow = true;
    const upper = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.12, 1.04), paintMat); upper.position.set(0, 0.31, -0.02); upper.castShadow = true;
    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.11, 0.36), paintMat); nose.position.set(0, 0.19, 0.54); nose.rotation.x = 0.22;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.02, 1.18), accentMat); stripe.position.set(0, 0.38, 0);
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.19, 0.44), glassMat); cabin.position.set(0, 0.43, -0.24);
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.05, 0.18), chromeMat); wing.position.set(0, 0.50, -0.56);
    bodyG.add(lower, upper, nose, stripe, cabin, wing);

    [-0.18, 0.18].forEach(ex => {
      const eng = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.22, 0.38), chromeMat); eng.position.set(ex, 0.42, 0.24);
      const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.09, 0.20), new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.2 })); scoop.position.set(ex, 0.56, 0.26);
      const sidePipe = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.58, 8), chromeMat); sidePipe.rotation.x = Math.PI / 2; sidePipe.position.set(ex * 2.05, 0.22, -0.10);
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.05, 0.04), headLightMat); hl.position.set(ex * 1.25, 0.22, 0.70);
      bodyG.add(eng, scoop, sidePipe, hl);
    });

  } else if (charData.id === 'hw_boneshaker') {
    rimCol = 0xef4444;
    const rodBlack = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.65, roughness: 0.26, envMap });
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.20, 1.18), rodBlack); chassis.position.set(0, 0.23, 0); chassis.castShadow = true;
    const sideTrim = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.08, 0.85), paintMat); sideTrim.position.set(0, 0.22, -0.10);
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.30, 0.48), paintMat); cabin.position.set(0, 0.46, -0.22); cabin.castShadow = true;
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.06), glassMat); windshield.position.set(0, 0.48, 0.03);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.06, 0.46), chromeMat); roof.position.set(0, 0.62, -0.22);
    const engBlock = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.22, 0.36), chromeMat); engBlock.position.set(0, 0.38, 0.26);

    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 14), chromeMat); skull.scale.set(1.05, 1.12, 0.88); skull.position.set(0, 0.34, 0.56);
    const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.10, 0.14), chromeMat); jaw.position.set(0, 0.20, 0.58);
    [-0.07, 0.07].forEach(ex => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), tailLightMat); eye.position.set(ex, 0.36, 0.71); bodyG.add(eye);
    });
    [-0.28, 0.28].forEach(ex => {
      for (let p = 0; p < 3; p++) {
        const zPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.38, 8), chromeMat);
        zPipe.rotation.x = -0.45; zPipe.rotation.z = ex > 0 ? -0.35 : 0.35;
        zPipe.position.set(ex, 0.38, 0.34 - p * 0.11);
        bodyG.add(zPipe);
      }
    });
    bodyG.add(chassis, sideTrim, cabin, windshield, roof, engBlock, skull, jaw);

  } else if (charData.id === 'hw_shark') {
    rimCol = 0x38bdf8;
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 16), paintMat); body.scale.set(0.84, 0.62, 1.60); body.position.set(0, 0.30, 0); body.castShadow = true;
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 12), new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.22 })); belly.scale.set(0.76, 0.35, 1.38); belly.position.set(0, 0.18, 0.05);
    const dorsalFin = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.48, 4), paintMat); dorsalFin.scale.set(0.32, 1.0, 1.35); dorsalFin.rotation.x = -0.42; dorsalFin.position.set(0, 0.65, -0.06);
    const tailFin = new THREE.Mesh(new THREE.ConeGeometry(0.20, 0.42, 4), chromeMat); tailFin.scale.set(0.26, 1.0, 1.1); tailFin.rotation.x = -0.48; tailFin.position.set(0, 0.52, -0.60);
    const cockpit = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), glassMat); cockpit.scale.set(0.9, 0.65, 1.4); cockpit.position.set(0, 0.46, 0.05);
    bodyG.add(body, belly, dorsalFin, tailFin, cockpit);

    const toothMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.18 });
    for (let t = -2; t <= 2; t++) {
      const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.12, 6), toothMat);
      tooth.rotation.x = Math.PI; tooth.position.set(t * 0.085, 0.23, 0.58 - Math.abs(t) * 0.04); bodyG.add(tooth);
    }
    [-0.22, 0.22].forEach(ex => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), headLightMat); eye.position.set(ex, 0.39, 0.40);
      const gill = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.12, 0.22), chromeMat); gill.position.set(ex * 1.55, 0.32, 0.08);
      bodyG.add(eye, gill);
    });

  } else if (charData.id === 'hw_deora') {
    rimCol = 0x22d3ee;
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.24, 1.22), paintMat); body.position.set(0, 0.25, 0); body.castShadow = true;
    const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(0.70, 0.10, 0.14), chromeMat); frontBumper.position.set(0, 0.18, 0.60);
    const bubbleGlass = new THREE.Mesh(new THREE.SphereGeometry(0.33, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), glassMat);
    bubbleGlass.scale.set(0.98, 0.76, 1.15); bubbleGlass.position.set(0, 0.35, 0.24);
    const neonStrip = new THREE.Mesh(new THREE.BoxGeometry(0.70, 0.04, 1.16), new THREE.MeshBasicMaterial({ color: 0x38bdf8 })); neonStrip.position.set(0, 0.16, 0);
    bodyG.add(body, frontBumper, bubbleGlass, neonStrip);

    [-0.15, 0.15].forEach((sx, i) => {
      const board = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.045, 0.68), new THREE.MeshStandardMaterial({ color: i === 0 ? 0xfacc15 : 0xf43f5e, roughness: 0.22 }));
      board.position.set(sx, 0.44, -0.24); board.rotation.x = 0.15;
      const fin = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.10, 4), new THREE.MeshStandardMaterial({ color: 0xffffff }));
      fin.position.set(sx, 0.50, -0.48); fin.rotation.x = -0.2;
      bodyG.add(board, fin);
    });

  } else if (charData.id === 'hw_bull') {
    // MOBIL BANTENG (BULL RAMPAGE): Tanduk Melengkung + Cincin Hidung Emas + Mata Merah
    rimCol = 0xfacc15;
    const bullArmor = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, metalness: 0.65, roughness: 0.22, envMap });
    const hornMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.20 });
    const goldRingMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.85, roughness: 0.14, envMap });

    const lower = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.24, 1.24), paintMat); lower.position.set(0, 0.26, 0); lower.castShadow = true;
    const hood = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.18, 0.54), bullArmor); hood.position.set(0, 0.40, 0.26); hood.castShadow = true;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.24, 0.48), glassMat); cabin.position.set(0, 0.48, -0.18);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.07, 0.46), paintMat); roof.position.set(0, 0.62, -0.18);
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.20, 0.22), bullArmor); snout.position.set(0, 0.28, 0.64);
    const noseRing = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.028, 10, 20), goldRingMat); noseRing.position.set(0, 0.20, 0.76);

    [-1, 1].forEach(side => {
      const hornG = new THREE.Group();
      const hBase = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.34, 10), hornMat);
      hBase.rotation.z = -side * 1.15; hBase.position.set(side * 0.14, 0.05, 0);
      const hTip = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.34, 10), hornMat);
      hTip.rotation.x = 0.55; hTip.rotation.z = -side * 0.35; hTip.position.set(side * 0.28, 0.22, 0.12);
      hornG.add(hBase, hTip);
      hornG.position.set(side * 0.26, 0.48, 0.42);
      bodyG.add(hornG);

      const angryEye = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.065, 0.05), tailLightMat);
      angryEye.position.set(side * 0.22, 0.38, 0.63); angryEye.rotation.z = -side * 0.22;
      const sideEx = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.56, 8), chromeMat);
      sideEx.rotation.x = Math.PI / 2; sideEx.position.set(side * 0.40, 0.24, -0.08);
      bodyG.add(angryEye, sideEx);
    });

    const spoiler = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.06, 0.20), bullArmor);
    spoiler.position.set(0, 0.52, -0.56); spoiler.rotation.x = 0.18;
    bodyG.add(lower, hood, cabin, roof, snout, noseRing, spoiler);

  } else {
    rimCol = 0x22d3ee;
    const wedge = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.18, 1.26), paintMat); wedge.position.set(0, 0.22, 0); wedge.castShadow = true;
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.20, 0.58), glassMat); canopy.position.set(0, 0.39, -0.04);
    const frontBar = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.055, 0.06), new THREE.MeshBasicMaterial({ color: 0x22d3ee })); frontBar.position.set(0, 0.24, 0.64);
    const rearBar = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.06, 0.06), tailLightMat); rearBar.position.set(0, 0.26, -0.64);
    [-0.28, 0.28].forEach(fx => {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.26, 0.36), chromeMat); fin.position.set(fx, 0.42, -0.46); fin.rotation.z = fx > 0 ? -0.25 : 0.25; bodyG.add(fin);
    });
    bodyG.add(wedge, canopy, frontBar, rearBar);
  }

  // Booster NOS belakang
  [-0.16, 0.16].forEach(bx => {
    const boost = new THREE.Mesh(new THREE.ConeGeometry(isEvolved ? 0.11 : 0.065, isEvolved ? 0.38 : 0.20, 8), flameMat);
    boost.rotation.x = -Math.PI / 2; boost.position.set(bx, 0.24, -0.72);
    const core = new THREE.Mesh(new THREE.ConeGeometry(isEvolved ? 0.06 : 0.035, isEvolved ? 0.22 : 0.11, 8), fireCoreMat);
    core.rotation.x = -Math.PI / 2; core.position.set(bx, 0.24, -0.68);
    bodyG.add(boost, core);
  });

  // EVOLUSI MONSTER CAR 4x4 (BODI TERANGKAT + SUSPENSI + 4 BAN MONSTER BERGERIGI)
  if (isEvolved) {
    bodyG.position.y = 0.32;
    bodyG.scale.set(1.06, 1.08, 1.04);

    const frameMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.30, envMap });
    const shockMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.40, roughness: 0.20 });
    const subFrame = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.92), frameMat); subFrame.position.set(0, 0.36, 0);
    const frontAxle = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.88, 10), chromeMat);
    frontAxle.rotation.z = Math.PI / 2; frontAxle.position.set(0, 0.30, 0.40);
    const rearAxle = frontAxle.clone(); rearAxle.position.z = -0.40;
    g.add(subFrame, frontAxle, rearAxle);

    [[-0.28, 0.40], [0.28, 0.40], [-0.28, -0.40], [0.28, -0.40]].forEach(([sx, sz]) => {
      const shock = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.32, 8), shockMat);
      shock.position.set(sx, 0.44, sz); shock.rotation.z = sx > 0 ? 0.22 : -0.22; g.add(shock);
    });

    const bullBar = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.036, 8, 16, Math.PI), chromeMat);
    bullBar.position.set(0, 0.24, 0.66);
    const lightBarFrame = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.05, 0.06), darkMat);
    lightBarFrame.position.set(0, 0.66, -0.10);
    bodyG.add(bullBar, lightBarFrame);
    [-0.18, -0.06, 0.06, 0.18].forEach(lx => {
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), headLightMat);
      lamp.position.set(lx, 0.69, -0.07); bodyG.add(lamp);
    });

    g.add(bodyG);
    addHWWheel(-0.48,  0.40, 0.30, 0.23, rimCol, true);
    addHWWheel( 0.48,  0.40, 0.30, 0.23, rimCol, true);
    addHWWheel(-0.48, -0.40, 0.31, 0.24, rimCol, true);
    addHWWheel( 0.48, -0.40, 0.31, 0.24, rimCol, true);

    if (typeof addEvolutionAura === 'function') addEvolutionAura(g, 0xfacc15, 1.38, false);
    if (typeof addDizzyRing === 'function') addDizzyRing(g, 1.56);
    return g;
  }

  g.add(bodyG);
  const rearRad = (charData.id === 'hw_boneshaker' || charData.id === 'hw_bull') ? 0.22 : 0.20;
  addHWWheel(-0.37,  0.38, 0.16, 0.12, rimCol, false);
  addHWWheel( 0.37,  0.38, 0.16, 0.12, rimCol, false);
  addHWWheel(-0.38, -0.36, rearRad, 0.16, rimCol, false);
  addHWWheel( 0.38, -0.36, rearRad, 0.16, rimCol, false);

  if (typeof addDizzyRing === 'function') addDizzyRing(g, 1.18);
  return g;
}

if (typeof createCuteCharacterMesh === 'function') {
  const _origCreateCuteCharacterMeshHW = createCuteCharacterMesh;
  createCuteCharacterMesh = function (charData, isEvolved = false, customEnvMap = null) {
    if (charData && charData.isHotWheels) {
      return createHotWheelsMesh(charData, isEvolved, customEnvMap);
    }
    return _origCreateCuteCharacterMeshHW(charData, isEvolved, customEnvMap);
  };
}

    
  

