// =========================================================================
// 10 ARENA 3D REALISTIS & HIDUP, PAPAN 10x10, 4 LEVEL, DADU & MYSTERY BOX
// =========================================================================
function getTilePosition(tileNum) {
  const clamped = Math.max(1, Math.min(100, tileNum));
  const idx = clamped - 1;
  const row = Math.floor(idx / 10);
  let col = idx % 10;
  if (row % 2 === 1) col = 9 - col;
  return new THREE.Vector3((col - 4.5) * TILE_SIZE, 0.25, (4.5 - row) * TILE_SIZE);
}

function getPlayerSlotPosition(tileNum, playerIndexInList) {
  const base = getTilePosition(tileNum);
  const occupants = players.filter(p => p.tile === tileNum);
  if (occupants.length <= 1) return base.clone();
  const slotIdx = occupants.findIndex(p => p.id === players[playerIndexInList].id);
  const angle = (slotIdx / occupants.length) * Math.PI * 2;
  return new THREE.Vector3(base.x + Math.cos(angle) * 0.42, base.y, base.z + Math.sin(angle) * 0.42);
}

function clearGroup(group) {
  while (group.children.length > 0) group.remove(group.children[0]);
}

function initThree() {
  const container = document.getElementById('canvas-container');
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 150);
  camera.position.set(0, 15.5, 16.5);

  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.toneMappingExposure = 1.0;
  container.appendChild(renderer.domElement);

  controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.maxPolarAngle = Math.PI / 2.04;
  controls.minDistance = 2.0;
  controls.maxDistance = 35;
  controls.target.set(0, 0, 0);
  controls.addEventListener('start', () => { isCameraLerping = false; });

  ambientLight = new THREE.AmbientLight(0xffffff, 0.20);
  scene.add(ambientLight);
  hemiLight = new THREE.HemisphereLight(0xffffff, 0x86efac, 0.44);
  hemiLight.position.set(0, 25, 0);
  scene.add(hemiLight);

  dirLight = new THREE.DirectionalLight(0xfffbeb, 0.84);
  dirLight.position.set(12, 22, 14);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.width = 2048;
  dirLight.shadow.mapSize.height = 2048;
  dirLight.shadow.camera.near = 2;
  dirLight.shadow.camera.far = 55;
  const d = 15;
  dirLight.shadow.camera.left = -d; dirLight.shadow.camera.right = d;
  dirLight.shadow.camera.top = d; dirLight.shadow.camera.bottom = -d;
  dirLight.shadow.bias = -0.0005;
  scene.add(dirLight);

  const fillLight = new THREE.DirectionalLight(0xe0f2fe, 0.14);
  fillLight.position.set(-12, 14, -10);
  scene.add(fillLight);

  scene.add(worldGroup, boardGroup, laddersGroup, snakesGroup, mysteryBoxGroup);

  buildTrophyOn100();
  buildDice();
  applyTheme(currentThemeId);

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });
}

function applyTheme(themeId) {
  currentThemeId = themeId;
  const theme = THEMES[themeId] || THEMES.balap;
  const isDark = ['angkasa', 'naga', 'kota', 'purba', 'laut'].includes(themeId);
  scene.background = new THREE.Color(theme.skyHex);
  scene.fog = new THREE.Fog(theme.fogHex, 48, 108);
  ambientLight.intensity = isDark ? 0.30 : 0.20;
  hemiLight.intensity = isDark ? 0.50 : 0.44;
  hemiLight.color.setHex(theme.ambientColor);
  hemiLight.groundColor.setHex(theme.ambientGround);
  dirLight.color.setHex(theme.dirColor);
  dirLight.intensity = theme.dirIntensity;

  buildEnvironment(theme);
  buildBoard(theme);
  buildLadders(theme);
  buildSnakes(theme);
}

function applyLevel(levelId) {
  setActiveLevel(levelId);
  const theme = THEMES[currentThemeId] || THEMES.balap;
  buildBoard(theme);
  buildLadders(theme);
  buildSnakes(theme);
}

// =========================================================================
// HELPER TEKSTUR PROSEDURAL REALISTIS UNTUK 10 ARENA
// =========================================================================
function createKerbTexture(repeats = 14) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 32;
  const ctx = c.getContext('2d');
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#ef4444' : '#ffffff';
    ctx.fillRect(i * 32, 0, 32, 32);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(repeats, 1);
  return tex;
}

function createCheckeredTexture(cols = 8, rows = 2) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const ctx = c.getContext('2d'), cw = c.width / cols, ch = c.height / rows;
  for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
    ctx.fillStyle = (r + k) % 2 === 0 ? '#0f172a' : '#ffffff';
    ctx.fillRect(k * cw, r * ch, cw, ch);
  }
  return new THREE.CanvasTexture(c);
}

function createBuildingWindowTexture(baseHex = '#1e293b', lightHex = '#fef08a') {
  const c = document.createElement('canvas'); c.width = 128; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = baseHex; ctx.fillRect(0, 0, 128, 256);
  for (let y = 10; y < 246; y += 22) {
    for (let x = 10; x < 118; x += 22) {
      const lit = Math.random() > 0.28;
      ctx.fillStyle = lit ? lightHex : '#0f172a';
      ctx.fillRect(x, y, 14, 14);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createLavaTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#ea580c'; ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 40; i++) {
    ctx.beginPath();
    ctx.arc(Math.random() * 256, Math.random() * 256, 12 + Math.random() * 28, 0, Math.PI * 2);
    ctx.fillStyle = i % 3 === 0 ? '#facc15' : (i % 3 === 1 ? '#dc2626' : '#450a0a');
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(6, 2);
  return tex;
}

function createWaffleTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f59e0b'; ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#b45309'; ctx.lineWidth = 6;
  for (let i = 0; i <= 128; i += 24) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 128); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(128, i); ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(10, 1);
  return tex;
}

function addAmbientParticleField(mode, count = 220, colorHex = 0xffffff, size = 0.25) {
  const geo = new THREE.BufferGeometry();
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 30;
    positions[i * 3 + 1] = Math.random() * 16;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 30;
  }
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: colorHex, size, transparent: true, opacity: 0.88 }));
  pts.userData = { mode };
  worldGroup.add(pts);
  ambientParticles.push(pts);
}

function addClouds(colorHex) {
  const mat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.9 });
  for (let i = 0; i < 6; i++) {
    const cloud = new THREE.Group();
    const p1 = new THREE.Mesh(new THREE.SphereGeometry(1.15, 14, 14), mat);
    const p2 = new THREE.Mesh(new THREE.SphereGeometry(0.88, 14, 14), mat); p2.position.set(0.98, -0.15, 0);
    const p3 = new THREE.Mesh(new THREE.SphereGeometry(0.82, 14, 14), mat); p3.position.set(-0.98, -0.2, 0);
    cloud.add(p1, p2, p3);
    cloud.position.set((i - 2.5) * 8.2, 10.8 + (i % 3) * 1.4, -15 - (i % 2) * 5);
    cloud.userData = { speed: 0.35 + Math.random() * 0.3 };
    worldGroup.add(cloud); floatingObjects.push(cloud);
  }
}

function addPalmTree(x, z, rotY = 0) {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.85 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.6 });
  const cocoMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.8 });
  for (let i = 0; i < 5; i++) {
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.18 - i * 0.015, 0.22 - i * 0.015, 0.55, 10), trunkMat);
    seg.position.set(i * 0.14, 0.25 + i * 0.48, 0);
    seg.rotation.z = -0.18; seg.castShadow = true;
    g.add(seg);
  }
  const topX = 0.65, topY = 2.6;
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    const frond = new THREE.Mesh(new THREE.SphereGeometry(0.85, 12, 10), leafMat);
    frond.scale.set(1.35, 0.16, 0.42);
    frond.position.set(topX + Math.cos(a) * 0.8, topY - 0.12, Math.sin(a) * 0.8);
    frond.rotation.y = -a; frond.rotation.z = -0.28; frond.castShadow = true;
    g.add(frond);
  }
  for (let c = 0; c < 3; c++) {
    const a = (c / 3) * Math.PI * 2;
    const coco = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 10), cocoMat);
    coco.position.set(topX + Math.cos(a) * 0.22, topY - 0.22, Math.sin(a) * 0.22);
    g.add(coco);
  }
  g.position.set(x, -0.05, z);
  g.rotation.y = rotY;
  worldGroup.add(g);
}

// =========================================================================
// PEMBANGUN 10 ARENA 3D SPEKTAKULER
// =========================================================================
function buildEnvironment(theme) {
  clearGroup(worldGroup);
  floatingObjects = []; orbitObjects = []; ambientParticles = []; dragonsList = [];

  // Pulau dasar & lapisan tanah
  const island = new THREE.Mesh(
    new THREE.CylinderGeometry(15.2, 13.6, 1.4, 40),
    new THREE.MeshStandardMaterial({ color: theme.islandHex, roughness: theme.id === 'salju' ? 0.35 : 0.55 })
  );
  island.position.y = -0.75; island.receiveShadow = true;
  worldGroup.add(island);

  const dirt = new THREE.Mesh(
    new THREE.CylinderGeometry(13.5, 9.8, 1.8, 32),
    new THREE.MeshStandardMaterial({ color: theme.dirtHex, roughness: 0.72 })
  );
  dirt.position.y = -2.3;
  worldGroup.add(dirt);

  // Bingkai papan sesuai tema
  let frameMat;
  if (theme.id === 'balap') frameMat = new THREE.MeshStandardMaterial({ map: createKerbTexture(14), roughness: 0.35 });
  else if (theme.id === 'permen') frameMat = new THREE.MeshStandardMaterial({ map: createWaffleTexture(), roughness: 0.45 });
  else frameMat = new THREE.MeshStandardMaterial({ color: theme.frameHex, roughness: 0.28, metalness: (theme.id === 'kota' || theme.id === 'angkasa') ? 0.45 : 0.08 });

  const frame = new THREE.Mesh(new THREE.BoxGeometry(BOARD_SIZE + 0.95, 0.56, BOARD_SIZE + 0.95), frameMat);
  frame.position.y = -0.06; frame.receiveShadow = true; frame.castShadow = true;
  worldGroup.add(frame);

  const spots = [[-10.4,-9.6],[10.4,-9.4],[-11.0,0.4],[11.0,-2.4],[-9.8,9.6],[10.2,9.5],[-3.5,-11.0],[4.2,-10.8]];

  // -----------------------------------------------------------------------
  // 1. ARENA BALAP (UPGRADED: Tribun Penonton, Pit-Stop, Sirkuit, Mesa)
  // -----------------------------------------------------------------------
  if (theme.id === 'balap') {
    const grassRing = new THREE.Mesh(new THREE.RingGeometry(10.6, 11.45, 48), new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.75, side: THREE.DoubleSide }));
    grassRing.rotation.x = -Math.PI / 2; grassRing.position.y = -0.03; grassRing.receiveShadow = true;
    const trackRing = new THREE.Mesh(new THREE.RingGeometry(11.45, 13.85, 48), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.72, side: THREE.DoubleSide }));
    trackRing.rotation.x = -Math.PI / 2; trackRing.position.y = -0.02; trackRing.receiveShadow = true;
    const kerbOuter = new THREE.Mesh(new THREE.RingGeometry(13.85, 14.45, 48), new THREE.MeshStandardMaterial({ map: createKerbTexture(24), roughness: 0.4, side: THREE.DoubleSide }));
    kerbOuter.rotation.x = -Math.PI / 2; kerbOuter.position.y = -0.01;
    worldGroup.add(grassRing, trackRing, kerbOuter);

    // Tribun Penonton Balap di sisi kiri & belakang
    const standMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.3 });
    const crowdColors = [0xef4444, 0x3b82f6, 0xfacc15, 0x22c55e, 0xf472b6, 0xffffff];
    [[-11.2, 0.2, Math.PI / 2], [0, -11.4, 0]].forEach(([gx, gz, ry]) => {
      const stand = new THREE.Group();
      for (let step = 0; step < 3; step++) {
        const tier = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.45, 0.75), standMat);
        tier.position.set(0, 0.22 + step * 0.42, -step * 0.65); tier.castShadow = true;
        stand.add(tier);
        for (let p = -2.2; p <= 2.2; p += 0.65) {
          const fan = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), new THREE.MeshStandardMaterial({ color: crowdColors[Math.floor(Math.random() * crowdColors.length)] }));
          fan.position.set(p, 0.56 + step * 0.42, -step * 0.65);
          stand.add(fan);
        }
      }
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(5.9, 0.18, 2.3), roofMat);
      canopy.position.set(0, 2.65, -0.7); canopy.rotation.x = 0.14; canopy.castShadow = true;
      [-2.6, 2.6].forEach(px => {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.6, 10), new THREE.MeshStandardMaterial({ color: 0x64748b }));
        pole.position.set(px, 1.3, -1.5); stand.add(pole);
      });
      stand.add(canopy);
      stand.position.set(gx, -0.02, gz); stand.rotation.y = ry;
      worldGroup.add(stand);
    });

    // Bukit Batu Merah Gurun
    const mesaMat1 = new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.85 });
    const mesaMat2 = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.8 });
    [[-10.8,-10.2,1.2],[10.8,-10.0,1.1]].forEach(([mx, mz, sc]) => {
      const mesa = new THREE.Group();
      const b1 = new THREE.Mesh(new THREE.CylinderGeometry(1.4*sc, 2.1*sc, 1.6*sc, 7), mesaMat1); b1.position.y = 0.8*sc; b1.castShadow = true;
      const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.95*sc, 1.35*sc, 1.3*sc, 7), mesaMat2); b2.position.y = 2.05*sc; b2.castShadow = true;
      mesa.add(b1, b2); mesa.position.set(mx, -0.05, mz); worldGroup.add(mesa);
    });

    // Gerbang Start/Finish 3D
    const pos100 = getTilePosition(100), arch = new THREE.Group();
    const poleMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.3 });
    const poleL = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 2.3, 12), poleMat); poleL.position.set(-0.95, 1.15, -0.78);
    const poleR = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 2.3, 12), poleMat); poleR.position.set(0.95, 1.15, -0.78);
    const banner = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.48, 0.16), new THREE.MeshStandardMaterial({ map: createCheckeredTexture(8, 2), roughness: 0.35 }));
    banner.position.set(0, 2.25, -0.78); banner.castShadow = true;
    const lightBox = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.28, 0.2), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 }));
    lightBox.position.set(0, 2.66, -0.78);
    [0xef4444, 0xfacc15, 0x22c55e].forEach((col, i) => {
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 12), new THREE.MeshBasicMaterial({ color: col }));
      lamp.position.set((i - 1) * 0.28, 2.66, -0.66); arch.add(lamp);
    });
    arch.add(poleL, poleR, banner, lightBox); arch.position.set(pos100.x, 0.2, pos100.z); worldGroup.add(arch);

    // Tumpukan Ban Balap
    const tireBlack = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 });
    const tireRed = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.45 });
    [[-9.5, 6.8], [9.5, -3.2], [-9.5, -5.8]].forEach(([tx, tz]) => {
      const stack = new THREE.Group();
      for (let h = 0; h < 3; h++) {
        const tire = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.14, 10, 18), h === 1 ? tireRed : tireBlack);
        tire.rotation.x = Math.PI / 2; tire.position.y = 0.15 + h * 0.25; stack.add(tire);
      }
      stack.position.set(tx, -0.02, tz); worldGroup.add(stack);
    });
    addClouds(0xffffff);

  // -----------------------------------------------------------------------
  // 2. KOTA PAHLAWAN / METROPOLIS (BARU! Gedung Kaca, Menara Hero & Drone)
  // -----------------------------------------------------------------------
  } else if (theme.id === 'kota') {
    // Jalan tol melingkar neon biru
    const roadRing = new THREE.Mesh(new THREE.RingGeometry(10.6, 13.8, 48), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7, side: THREE.DoubleSide }));
    roadRing.rotation.x = -Math.PI / 2; roadRing.position.y = -0.02;
    const neonRing = new THREE.Mesh(new THREE.RingGeometry(12.1, 12.3, 48), new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide }));
    neonRing.rotation.x = -Math.PI / 2; neonRing.position.y = -0.01;
    worldGroup.add(roadRing, neonRing);

    // Bintang langit malam metropolis
    const starGeo = new THREE.BufferGeometry(), sv = [];
    for (let i = 0; i < 240; i++) sv.push((Math.random()-0.5)*95, 10+Math.random()*30, (Math.random()-0.5)*95);
    starGeo.setAttribute('position', new THREE.Float32BufferAttribute(sv, 3));
    worldGroup.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xe0f2fe, size: 0.28 })));

    // Menara Avengers / Hero Tower megah di belakang tengah
    const tower = new THREE.Group();
    const glassTex = createBuildingWindowTexture('#1e3a8a', '#38bdf8');
    const towerMat = new THREE.MeshStandardMaterial({ map: glassTex, roughness: 0.22, metalness: 0.55 });
    const tBase = new THREE.Mesh(new THREE.BoxGeometry(2.8, 6.2, 2.2), towerMat);
    tBase.position.y = 3.1; tBase.castShadow = true;
    const tDeck = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.2, 0.35, 24), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.6 }));
    tDeck.position.set(0, 5.2, 1.3);
    const tBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 16), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    tBeacon.position.set(0, 6.65, 0);
    const tRing = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.08, 10, 24), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    tRing.position.set(0, 5.4, 1.3); tRing.rotation.x = Math.PI / 2;
    tower.add(tBase, tDeck, tBeacon, tRing);
    tower.position.set(0, -0.05, -11.6);
    worldGroup.add(tower);

    // Gedung-gedung pencakar langit di sekeliling
    const bldSpots = [
      [-10.8, -9.2, 2.2, 4.6, '#1e293b', '#fef08a'],
      [-11.2, -3.5, 2.0, 3.6, '#334155', '#38bdf8'],
      [-11.0, 3.2, 2.2, 4.2, '#1e293b', '#facc15'],
      [-9.8, 9.6, 2.0, 3.3, '#0f172a', '#38bdf8'],
      [10.8, -9.2, 2.2, 5.0, '#1e293b', '#38bdf8'],
      [11.2, -3.4, 2.1, 3.8, '#334155', '#fef08a'],
      [-5.6, -11.4, 2.0, 4.0, '#1e293b', '#f472b6'],
      [5.6, -11.4, 2.0, 4.4, '#0f172a', '#38bdf8']
    ];
    bldSpots.forEach(([bx, bz, bw, bh, col, lit]) => {
      const bMat = new THREE.MeshStandardMaterial({ map: createBuildingWindowTexture(col, lit), roughness: 0.3, metalness: 0.4 });
      const bld = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bw), bMat);
      bld.position.set(bx, bh / 2 - 0.05, bz); bld.castShadow = true;
      const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 1.1, 8), new THREE.MeshStandardMaterial({ color: 0x94a3b8 }));
      antenna.position.set(bx, bh + 0.45, bz);
      const redDot = new THREE.Mesh(new THREE.SphereGeometry(0.10, 10, 10), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
      redDot.position.set(bx, bh + 1.0, bz);
      worldGroup.add(bld, antenna, redDot);
    });

    // 3 Drone Patroli Terbang Mengelilingi Kota!
    for (let i = 0; i < 3; i++) {
      const drone = new THREE.Group();
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 16), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.7, roughness: 0.2 }));
      body.scale.set(1.2, 0.55, 1.5);
      const glow = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.06, 8, 20), new THREE.MeshBasicMaterial({ color: i === 0 ? 0x38bdf8 : (i === 1 ? 0xef4444 : 0xfacc15) }));
      glow.rotation.x = Math.PI / 2;
      drone.add(body, glow);
      drone.userData = { radius: 11.4 + i * 1.1, height: 4.8 + i * 1.2, speed: 0.42 + i * 0.14, angle: i * 2.1, bobAmp: 0.35 };
      worldGroup.add(drone);
      orbitObjects.push(drone);
    }

  // -----------------------------------------------------------------------
  // 3. KERAJAAN BAWAH LAUT (BARU! Karang, Kerang Mutiara, Ikan & Gelembung)
  // -----------------------------------------------------------------------
  } else if (theme.id === 'laut') {
    const seaRing = new THREE.Mesh(new THREE.RingGeometry(10.4, 14.8, 48), new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.2, transparent: true, opacity: 0.75, side: THREE.DoubleSide }));
    seaRing.rotation.x = -Math.PI / 2; seaRing.position.y = -0.02;
    worldGroup.add(seaRing);

    // Terumbu Karang warna-warni & Pilar Atlantis
    const coralColors = [0xf43f5e, 0xf97316, 0xa855f7, 0x10b981, 0xfacc15];
    const marbleMat = new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.4 });
    spots.forEach(([cx, cz], idx) => {
      if (idx % 2 === 0) {
        const coral = new THREE.Group();
        const cMat = new THREE.MeshStandardMaterial({ color: coralColors[idx % coralColors.length], roughness: 0.5 });
        for (let b = 0; b < 4; b++) {
          const br = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.22, 1.4 + (b % 2) * 0.6, 10), cMat);
          br.position.set((b - 1.5) * 0.25, 0.7, (b % 2 - 0.5) * 0.25);
          br.rotation.z = (b - 1.5) * 0.25; br.castShadow = true;
          coral.add(br);
        }
        coral.position.set(cx, -0.05, cz);
        worldGroup.add(coral);
      } else {
        // Pilar Atlantis megah
        const col = new THREE.Group();
        const base = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.35, 1.1), marbleMat); base.position.y = 0.17;
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 2.5, 14), marbleMat); shaft.position.y = 1.5; shaft.castShadow = true;
        const cap = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.3, 1.1), marbleMat); cap.position.y = 2.8;
        col.add(base, shaft, cap); col.position.set(cx, -0.05, cz);
        worldGroup.add(col);
      }
    });

    // Kerang Raksasa dengan Mutiara Bercahaya di belakang tengah
    const clam = new THREE.Group();
    const shellMat = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.3 });
    const botS = new THREE.Mesh(new THREE.SphereGeometry(1.25, 20, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), shellMat);
    botS.scale.set(1.2, 0.6, 1.0); botS.position.y = 0.5;
    const topS = new THREE.Mesh(new THREE.SphereGeometry(1.25, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), shellMat);
    topS.scale.set(1.2, 0.6, 1.0); topS.position.set(0, 0.9, -0.5); topS.rotation.x = -0.85;
    const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.45, 20, 20), new THREE.MeshBasicMaterial({ color: 0xfef9c3 }));
    pearl.position.set(0, 0.65, 0.1);
    clam.add(botS, topS, pearl); clam.position.set(0, -0.05, -11.4);
    worldGroup.add(clam);

    // 5 Ikan Tropis 3D Berenang Mengelilingi Arena!
    const fishCols = [0xf97316, 0xfacc15, 0xf43f5e, 0x38bdf8, 0x4ade80];
    for (let i = 0; i < 5; i++) {
      const fish = new THREE.Group();
      const fMat = new THREE.MeshStandardMaterial({ color: fishCols[i], roughness: 0.3 });
      const fBody = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 14), fMat); fBody.scale.set(0.6, 0.9, 1.6);
      const fTail = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.45, 8), fMat); fTail.rotation.x = Math.PI / 2; fTail.position.z = -0.62;
      const fEye = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), new THREE.MeshBasicMaterial({ color: 0x0f172a })); fEye.position.set(0.18, 0.08, 0.32);
      const fEye2 = fEye.clone(); fEye2.position.x = -0.18;
      fish.add(fBody, fTail, fEye, fEye2);
      fish.userData = { radius: 11.2 + (i % 3) * 1.1, height: 1.8 + i * 0.75, speed: 0.45 + i * 0.08, angle: i * 1.25, bobAmp: 0.32 };
      worldGroup.add(fish);
      orbitObjects.push(fish);
    }
    addAmbientParticleField('bubbles', 200, 0xe0f2fe, 0.28);

  // -----------------------------------------------------------------------
  // 4. PULAU BAJAK LAUT (BARU! Laut Biru, Pohon Kelapa, Peti Emas & Kapal)
  // -----------------------------------------------------------------------
  } else if (theme.id === 'pantai') {
    const ocean = new THREE.Mesh(new THREE.RingGeometry(11.2, 22.0, 48), new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.2, side: THREE.DoubleSide }));
    ocean.rotation.x = -Math.PI / 2; ocean.position.y = -0.25;
    const foam = new THREE.Mesh(new THREE.RingGeometry(10.8, 11.4, 48), new THREE.MeshBasicMaterial({ color: 0xe0f2fe, side: THREE.DoubleSide }));
    foam.rotation.x = -Math.PI / 2; foam.position.y = -0.22;
    worldGroup.add(ocean, foam);

    // Pohon Kelapa Tropis di sudut pulau
    [[-10.2, -9.2, 0.4], [10.0, -9.0, 2.5], [-10.4, 8.8, -0.8], [9.8, -1.8, 3.1], [-10.6, 0.2, 0.1]].forEach(([px, pz, ry]) => addPalmTree(px, pz, ry));

    // Peti Harta Karun Berisi Emas Berkilaun!
    [[-4.2, -10.5], [4.2, -10.5]].forEach(([tx, tz]) => {
      const chest = new THREE.Group();
      const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.65 });
      const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.7, roughness: 0.2 });
      const box = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.85, 0.95), woodMat); box.position.y = 0.42; box.castShadow = true;
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 1.5, 14, 1, false, 0, Math.PI), woodMat);
      lid.rotation.z = Math.PI / 2; lid.position.set(0, 0.98, -0.35); lid.rotation.x = -0.7;
      const goldPile = new THREE.Mesh(new THREE.SphereGeometry(0.55, 14, 12), goldMat); goldPile.scale.set(1.25, 0.55, 0.85); goldPile.position.set(0, 0.85, 0);
      const lock = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.10), goldMat); lock.position.set(0, 0.68, 0.48);
      chest.add(box, lid, goldPile, lock); chest.position.set(tx, -0.05, tz);
      worldGroup.add(chest);
    });

    // Kapal Layar Bajak Laut 3D Berlayar Mengelilingi Pulau!
    const ship = new THREE.Group();
    const hullMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.6 });
    const sailMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, side: THREE.DoubleSide });
    const hull = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.65, 2.6), hullMat); hull.position.y = 0.35;
    const bow = new THREE.Mesh(new THREE.ConeGeometry(0.65, 1.0, 4), hullMat); bow.rotation.x = Math.PI / 2; bow.rotation.y = Math.PI / 4; bow.position.set(0, 0.42, 1.75);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.8, 10), hullMat); mast.position.y = 1.6;
    const sail = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 1.45), sailMat); sail.position.set(0, 1.85, 0.12);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.42), new THREE.MeshBasicMaterial({ color: 0x0f172a, side: THREE.DoubleSide })); flag.position.set(0.36, 2.85, 0);
    ship.add(hull, bow, mast, sail, flag);
    ship.userData = { radius: 14.5, height: -0.15, speed: 0.25, angle: 0.8, bobAmp: 0.14 };
    worldGroup.add(ship);
    orbitObjects.push(ship);
    addClouds(0xffffff);

  // -----------------------------------------------------------------------
  // 5. HUTAN PURBA (BARU! Gunung Berapi Berasap, Fosil Dino & Kunang-Kunang)
  // -----------------------------------------------------------------------
  } else if (theme.id === 'purba') {
    // Gunung Berapi Raksasa di belakang tengah
    const volcano = new THREE.Group();
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x44403c, roughness: 0.9 });
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 3.8, 5.2, 14), rockMat); cone.position.y = 2.6; cone.castShadow = true;
    const lavaPool = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.2, 16), new THREE.MeshBasicMaterial({ color: 0xf97316 })); lavaPool.position.y = 5.15;
    const lavaGlow = new THREE.Mesh(new THREE.SphereGeometry(0.8, 12, 12), new THREE.MeshBasicMaterial({ color: 0xfacc15 })); lavaGlow.scale.set(1.2, 0.4, 1.2); lavaGlow.position.y = 5.2;
    volcano.add(cone, lavaPool, lavaGlow); volcano.position.set(0, -0.05, -12.6);
    worldGroup.add(volcano);

    // Pohon Purba & Pakis Raksasa
    [[-10.5, -9.2], [10.5, -9.2], [-10.8, 1.2], [10.8, -2.5], [-9.8, 9.2]].forEach(([tx, tz], idx) => {
      addPalmTree(tx, tz, idx * 1.1);
    });

    // Fosil Tulang Rusuk Dinosaurus Raksasa + Telur Dino!
    const boneMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.45 });
    const fossil = new THREE.Group();
    for (let r = 0; r < 4; r++) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(0.95 - r * 0.08, 0.11, 10, 20, Math.PI), boneMat);
      rib.position.set(0, 0.1, r * 0.65 - 1.0); rib.castShadow = true;
      fossil.add(rib);
    }
    fossil.position.set(-10.8, -0.02, -4.2); fossil.rotation.y = 0.5;
    worldGroup.add(fossil);

    // Sarang Telur Dino
    const nest = new THREE.Group();
    [[-0.35, 0], [0.35, 0.1], [0, -0.35]].forEach(([ex, ez]) => {
      const egg = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 14), boneMat);
      egg.scale.set(0.85, 1.25, 0.85); egg.position.set(ex, 0.35, ez); nest.add(egg);
    });
    nest.position.set(10.2, -0.02, -5.8); worldGroup.add(nest);

    addAmbientParticleField('fireflies', 180, 0xd9f99d, 0.26);

  // -----------------------------------------------------------------------
  // 6. KERAJAAN NAGA (UPGRADED: Lava Retak Menyala, 4 Naga, Obor & Bara Api)
  // -----------------------------------------------------------------------
  } else if (theme.id === 'naga') {
    const lavaRing = new THREE.Mesh(
      new THREE.RingGeometry(10.6, 14.2, 48),
      new THREE.MeshBasicMaterial({ map: createLavaTexture(), side: THREE.DoubleSide })
    );
    lavaRing.rotation.x = -Math.PI / 2; lavaRing.position.y = -0.02;
    worldGroup.add(lavaRing);

    const dragonColors = [0xdc2626, 0xea580c, 0x9333ea, 0x16a34a];
    [[-10.6,-10.2],[10.6,-10.2],[-10.6,9.6],[10.6,9.6]].forEach(([dx, dz], idx) => {
      const dGroup = new THREE.Group();
      const scaleMat = new THREE.MeshStandardMaterial({ color: dragonColors[idx], roughness: 0.32 });
      const bellyMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 });
      const hornMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.3 });
      const rock = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.6, 1.3, 7), new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.85 }));
      rock.position.y = 0.65; rock.castShadow = true;
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.75, 18, 18), scaleMat); body.scale.set(0.95, 1.15, 1.1); body.position.set(0, 1.85, 0); body.castShadow = true;
      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.58, 14, 14), bellyMat); belly.position.set(0, 1.8, 0.36);
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 0.9, 12), scaleMat); neck.position.set(0, 2.65, 0.25); neck.rotation.x = 0.25;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 18, 18), scaleMat); head.scale.set(1.0, 0.9, 1.2); head.position.set(0, 3.15, 0.52); head.castShadow = true;
      const snout = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 16), scaleMat); snout.scale.set(1.0, 0.72, 1.3); snout.position.set(0, 3.04, 1.02);
      [-0.22, 0.22].forEach(hx => {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.52, 10), hornMat);
        horn.position.set(hx, 3.55, 0.28); horn.rotation.x = -0.45; horn.rotation.z = hx < 0 ? 0.25 : -0.25;
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
        eye.position.set(hx * 1.15, 3.24, 0.92); dGroup.add(horn, eye);
      });
      const wingGeo = new THREE.BoxGeometry(1.5, 0.08, 0.85);
      const wingL = new THREE.Mesh(wingGeo, scaleMat); wingL.position.set(-1.1, 2.35, -0.15);
      const wingR = new THREE.Mesh(wingGeo, scaleMat); wingR.position.set(1.1, 2.35, -0.15);
      const mouthRef = new THREE.Object3D(); mouthRef.position.set(0, 3.0, 1.38);

      dGroup.add(rock, body, belly, neck, head, snout, wingL, wingR, mouthRef);
      dGroup.position.set(dx, -0.05, dz); dGroup.lookAt(0, 1.2, 0);
      dGroup.userData = { wingL, wingR, mouthRef, fireTimer: idx * 1.2, breathDuration: 0 };
      worldGroup.add(dGroup); dragonsList.push(dGroup);
    });
    addAmbientParticleField('embers', 190, 0xf97316, 0.25);

  // -----------------------------------------------------------------------
  // 7. TAMAN CERIA (UPGRADED: Kolam Teratai, Pohon Buah & Bunga)
  // -----------------------------------------------------------------------
  } else if (theme.id === 'taman') {
    // Kolam biru teratai di belakang
    const pond = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 0.08, 28), new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.15 }));
    pond.position.set(0, -0.02, -11.4); worldGroup.add(pond);
    [[-0.8, -11.2], [0.9, -11.6], [0.1, -10.8]].forEach(([lx, lz]) => {
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.05, 16), new THREE.MeshStandardMaterial({ color: 0x16a34a }));
      pad.position.set(lx, 0.04, lz);
      const lotus = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), new THREE.MeshStandardMaterial({ color: 0xf472b6 }));
      lotus.position.set(lx, 0.16, lz); worldGroup.add(pad, lotus);
    });

    const appleMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.25 });
    spots.forEach(([tx, tz], idx) => {
      const tree = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 1.25, 12), new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 }));
      trunk.position.y = 0.62; trunk.castShadow = true;
      const c1 = new THREE.Mesh(new THREE.SphereGeometry(1.08, 16, 16), new THREE.MeshStandardMaterial({ color: idx % 2 === 0 ? 0x16a34a : 0x22c55e, roughness: 0.65 }));
      c1.position.y = 1.85; c1.castShadow = true;
      const c2 = new THREE.Mesh(new THREE.SphereGeometry(0.75, 14, 14), new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.65 }));
      c2.position.set(0.55, 2.1, 0.35);
      tree.add(trunk, c1, c2);
      // Buah apel merah di pohon
      for (let a = 0; a < 3; a++) {
        const ap = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), appleMat);
        ap.position.set(Math.cos(a * 2.1) * 0.92, 1.7 + (a % 2) * 0.35, Math.sin(a * 2.1) * 0.92);
        tree.add(ap);
      }
      tree.position.set(tx, -0.05, tz); worldGroup.add(tree);
    });
    addClouds(0xffffff);

  // -----------------------------------------------------------------------
  // 8. DUNIA PERMEN (UPGRADED: Donat Raksasa, Es Krim Ceri & Lolipop)
  // -----------------------------------------------------------------------
  } else if (theme.id === 'permen') {
    const lolliColors = [0xf43f5e, 0x38bdf8, 0xa855f7, 0xfacc15, 0x34d399];
    spots.forEach(([tx, tz], idx) => {
      if (idx % 3 === 0) {
        // Donat raksasa berglasir pink/coklat!
        const donut = new THREE.Group();
        const dough = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.36, 16, 28), new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.55 }));
        const glaze = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.33, 14, 28), new THREE.MeshStandardMaterial({ color: idx % 2 === 0 ? 0xf472b6 : 0x38bdf8, roughness: 0.2 }));
        glaze.position.z = 0.08;
        donut.add(dough, glaze); donut.position.set(tx, 1.15, tz); donut.lookAt(0, 1.15, 0);
        worldGroup.add(donut);
      } else if (idx % 3 === 1) {
        // Es Krim Cone + Ceri Merah!
        const ice = new THREE.Group();
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.5, 16), new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.6 }));
        cone.rotation.x = Math.PI; cone.position.y = 0.75;
        const sc1 = new THREE.Mesh(new THREE.SphereGeometry(0.58, 16, 16), new THREE.MeshStandardMaterial({ color: 0xfbcfe8, roughness: 0.3 })); sc1.position.y = 1.65;
        const sc2 = new THREE.Mesh(new THREE.SphereGeometry(0.45, 16, 16), new THREE.MeshStandardMaterial({ color: 0x99f6e4, roughness: 0.3 })); sc2.position.y = 2.25;
        const cherry = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 12), new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.18 })); cherry.position.y = 2.75;
        ice.add(cone, sc1, sc2, cherry); ice.position.set(tx, -0.05, tz);
        worldGroup.add(ice);
      } else {
        const lolli = new THREE.Group();
        const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.2, 10), new THREE.MeshStandardMaterial({ color: 0xffffff })); stick.position.y = 1.1;
        const candy = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.35, 20), new THREE.MeshStandardMaterial({ color: lolliColors[idx % lolliColors.length], roughness: 0.22 }));
        candy.rotation.x = Math.PI / 2; candy.position.y = 2.4;
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.08, 10, 20), new THREE.MeshStandardMaterial({ color: 0xffffff })); ring.position.set(0, 2.4, 0.18);
        lolli.add(stick, candy, ring); lolli.position.set(tx, -0.05, tz); lolli.rotation.y = idx * 0.7;
        worldGroup.add(lolli);
      }
    });
    addClouds(0xfff1f2);

  // -----------------------------------------------------------------------
  // 9. KERAJAAN SALJU (UPGRADED: Istana Es Kristal, Igloo & Danau Beku)
  // -----------------------------------------------------------------------
  } else if (theme.id === 'salju') {
    const iceRing = new THREE.Mesh(new THREE.RingGeometry(10.6, 13.8, 48), new THREE.MeshStandardMaterial({ color: 0x7dd3fc, roughness: 0.12, metalness: 0.25, side: THREE.DoubleSide }));
    iceRing.rotation.x = -Math.PI / 2; iceRing.position.y = -0.02;
    worldGroup.add(iceRing);

    // Istana Es Kristal di belakang tengah
    const castle = new THREE.Group();
    const iceMat = new THREE.MeshStandardMaterial({ color: 0xbae6fd, roughness: 0.15, metalness: 0.28, transparent: true, opacity: 0.9 });
    const spireMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.18, metalness: 0.35 });
    [[-1.6, 2.4], [0, 3.6], [1.6, 2.4]].forEach(([tx, th]) => {
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, th, 8), iceMat); t.position.set(tx, th / 2, 0);
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.68, 1.5, 8), spireMat); sp.position.set(tx, th + 0.75, 0);
      castle.add(t, sp);
    });
    castle.position.set(0, -0.05, -11.6); worldGroup.add(castle);

    // Rumah Igloo Hangat di sisi kiri
    const igloo = new THREE.Group();
    const snowMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55 });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1.35, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2), snowMat);
    const door = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.85, 16), snowMat); door.rotation.x = Math.PI / 2; door.position.set(0, 0.38, 1.15);
    const warmLight = new THREE.Mesh(new THREE.CircleGeometry(0.40, 16), new THREE.MeshBasicMaterial({ color: 0xfef08a })); warmLight.position.set(0, 0.38, 1.58);
    igloo.add(dome, door, warmLight); igloo.position.set(-11.2, -0.05, 1.5); igloo.lookAt(0, 0, 0);
    worldGroup.add(igloo);

    spots.forEach(([tx, tz], idx) => {
      if (idx === 2) return;
      if (idx % 2 === 0) {
        const pine = new THREE.Group();
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.9, 8), new THREE.MeshStandardMaterial({ color: 0x78350f })); trunk.position.y = 0.45;
        const c1 = new THREE.Mesh(new THREE.ConeGeometry(1.1, 1.8, 8), new THREE.MeshStandardMaterial({ color: 0x0f766e })); c1.position.y = 1.6;
        const snowCap = new THREE.Mesh(new THREE.ConeGeometry(0.72, 1.1, 8), snowMat); snowCap.position.y = 2.35;
        pine.add(trunk, c1, snowCap); pine.position.set(tx, -0.05, tz); worldGroup.add(pine);
      } else {
        const sm = new THREE.Group();
        const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.65, 16, 16), snowMat); b1.position.y = 0.6;
        const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.45, 16, 16), snowMat); b2.position.y = 1.45;
        const nose = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.35, 8), new THREE.MeshStandardMaterial({ color: 0xf97316 })); nose.rotation.x = Math.PI / 2; nose.position.set(0, 1.45, 0.5);
        const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.4, 12), new THREE.MeshStandardMaterial({ color: 0xef4444 })); hat.position.y = 1.98;
        sm.add(b1, b2, nose, hat); sm.position.set(tx, -0.05, tz); sm.lookAt(0, 0, 0); worldGroup.add(sm);
      }
    });
    addClouds(0xffffff);
    addAmbientParticleField('snow', 260, 0xffffff, 0.25);

  // -----------------------------------------------------------------------
  // 10. LUAR ANGKASA (UPGRADED: Bintang, Planet, Roket & 2 UFO Mengorbit!)
  // -----------------------------------------------------------------------
  } else if (theme.id === 'angkasa') {
    const starGeo = new THREE.BufferGeometry(), starVerts = [];
    for (let i = 0; i < 450; i++) starVerts.push((Math.random()-0.5)*95, 4+Math.random()*38, (Math.random()-0.5)*95);
    starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starVerts, 3));
    worldGroup.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xfef08a, size: 0.32 })));

    const neonRim = new THREE.Mesh(new THREE.RingGeometry(11.4, 11.7, 48), new THREE.MeshBasicMaterial({ color: 0x22d3ee, side: THREE.DoubleSide }));
    neonRim.rotation.x = -Math.PI / 2; neonRim.position.y = -0.01;
    worldGroup.add(neonRim);

    // Roket Angkasa Siap Meluncur
    const rocket = new THREE.Group();
    const rBody = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.72, 2.8, 20), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25 })); rBody.position.y = 1.8;
    const rNose = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.15, 20), new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.25 })); rNose.position.y = 3.75;
    const rWin = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 14), new THREE.MeshBasicMaterial({ color: 0x38bdf8 })); rWin.position.set(0, 2.2, 0.52);
    const rFlame = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.9, 14), new THREE.MeshBasicMaterial({ color: 0xf97316 })); rFlame.rotation.x = Math.PI; rFlame.position.y = 0.2;
    rocket.add(rBody, rNose, rWin, rFlame); rocket.position.set(-11.0, 0.3, -9.5);
    worldGroup.add(rocket);

    // Planet Bercincin Melayang
    const planetColors = [0xf472b6, 0x38bdf8, 0xfbbf24, 0xa855f7];
    spots.slice(0, 4).forEach(([tx, tz], idx) => {
      const planet = new THREE.Group();
      const sphere = new THREE.Mesh(new THREE.SphereGeometry(1.15, 20, 20), new THREE.MeshStandardMaterial({ color: planetColors[idx], roughness: 0.4 }));
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.7, 0.14, 10, 32), new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.3 }));
      ring.rotation.x = Math.PI / 2.6; planet.add(sphere, ring);
      planet.position.set(tx * 1.15, 3.8 + idx * 1.1, tz * 1.15);
      planet.userData = { floatOffset: idx * 1.4, baseY: planet.position.y, spin: 0.5 };
      worldGroup.add(planet); floatingObjects.push(planet);
    });

    // 2 Piring Terbang UFO Mengorbit Papan!
    for (let u = 0; u < 2; u++) {
      const ufo = new THREE.Group();
      const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.95, 0.28, 22), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7, roughness: 0.2 }));
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.48, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: u === 0 ? 0x22d3ee : 0xa3e635 })); dome.position.y = 0.12;
      const uRing = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.06, 8, 22), new THREE.MeshBasicMaterial({ color: 0xf472b6 })); uRing.rotation.x = Math.PI / 2;
      ufo.add(saucer, dome, uRing);
      ufo.userData = { radius: 12.2 + u * 1.6, height: 5.0 + u * 1.4, speed: 0.48 - u * 0.15, angle: u * 3.1, bobAmp: 0.45 };
      worldGroup.add(ufo); orbitObjects.push(ufo);
    }
  }
}

// =========================================================================
// PAPAN 10x10 DENGAN TEKSTUR KHUSUS TIAP ARENA
// =========================================================================
function createTileTexture(num, theme) {
  const canvas = document.createElement('canvas'); canvas.width = 256; canvas.height = 256;
  const ctx = canvas.getContext('2d');

  if (theme.id === 'balap' || theme.id === 'kota') {
    const isKota = theme.id === 'kota';
    if (num === 1 || num === 100) {
      for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? (num === 1 ? '#16a34a' : '#0f172a') : '#ffffff';
        ctx.fillRect(c * 32, r * 32, 32, 32);
      }
      ctx.fillStyle = num === 100 ? 'rgba(250,204,21,0.92)' : 'rgba(34,197,94,0.92)';
      ctx.fillRect(22, 54, 212, 152); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 8; ctx.strokeRect(22, 54, 212, 152);
    } else {
      ctx.fillStyle = theme.tilePalette[(num - 1) % theme.tilePalette.length]; ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = isKota ? '#38bdf8' : '#facc15';
      ctx.fillRect(0, 12, 256, 10); ctx.fillRect(0, 234, 256, 10);
      ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillRect(18, 123, 46, 10); ctx.fillRect(192, 123, 46, 10);
      ctx.strokeStyle = isKota ? 'rgba(56,189,248,0.45)' : 'rgba(255,255,255,0.28)'; ctx.lineWidth = 6; ctx.strokeRect(3, 3, 250, 250);
    }
    ctx.font = 'bold 96px Fredoka, Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(15,23,42,0.55)'; ctx.fillText(String(num), 130, 124);
    ctx.fillStyle = num === 100 ? '#78350f' : (num === 1 ? '#052e16' : (num % 2 === 0 ? '#fef08a' : '#ffffff'));
    ctx.fillText(String(num), 128, 118);
    ctx.font = 'bold 34px Nunito, sans-serif';
    if (num === 1) { ctx.fillStyle = '#052e16'; ctx.fillText('START', 128, 184); }
    else if (num === 100) { ctx.fillStyle = '#78350f'; ctx.fillText('FINISH!', 128, 184); }
    else if (LADDER_MAP[num]) ctx.fillText('🪜', 206, 56);
    else if (SNAKE_MAP[num]) ctx.fillText('🐍', 206, 56);
    const tex = new THREE.CanvasTexture(canvas); tex.anisotropy = 4; return tex;
  }

  let bgColor = theme.tilePalette[(num - 1) % theme.tilePalette.length];
  if (num === 1) bgColor = '#4ade80'; if (num === 100) bgColor = '#facc15';
  ctx.fillStyle = bgColor; ctx.fillRect(0, 0, 256, 256);

  // Garis bingkai khas sesuai tema
  const isDarkTile = ['angkasa', 'naga', 'purba', 'laut'].includes(theme.id);
  ctx.strokeStyle = theme.id === 'pantai' ? '#b45309' : (isDarkTile ? 'rgba(253,224,71,0.72)' : 'rgba(255,255,255,0.96)');
  ctx.lineWidth = 14; ctx.strokeRect(8, 8, 240, 240);

  ctx.font = 'bold 96px Fredoka, Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = isDarkTile ? 'rgba(15,23,42,0.52)' : 'rgba(255,255,255,0.62)';
  ctx.fillText(String(num), 128, 124);
  ctx.fillStyle = num === 100 ? '#78350f' : (num === 1 ? '#14532d' : theme.tileText);
  ctx.fillText(String(num), 128, 118);
  ctx.font = 'bold 34px Nunito, sans-serif';
  if (num === 1) { ctx.fillStyle = '#14532d'; ctx.fillText('MULAI', 128, 200); }
  else if (num === 100) { ctx.fillStyle = '#78350f'; ctx.fillText('JUARA!', 128, 202); }
  else if (LADDER_MAP[num]) ctx.fillText('🪜', 204, 52);
  else if (SNAKE_MAP[num]) ctx.fillText('🐍', 204, 52);
  const tex = new THREE.CanvasTexture(canvas); tex.anisotropy = 4; return tex;
}

function buildBoard(theme) {
  clearGroup(boardGroup);
  const tileGeo = new THREE.BoxGeometry(TILE_SIZE - 0.06, 0.3, TILE_SIZE - 0.06);
  const sideColor = ['angkasa', 'naga', 'purba'].includes(theme.id) ? 0x1c1917 : (['balap', 'kota'].includes(theme.id) ? 0x1e293b : 0xffffff);
  const sideMat = new THREE.MeshStandardMaterial({ color: sideColor, roughness: 0.35 });
  for (let i = 1; i <= 100; i++) {
    const pos = getTilePosition(i);
    const topMat = new THREE.MeshStandardMaterial({
      map: createTileTexture(i, theme),
      roughness: i === 100 ? 0.22 : (theme.id === 'balap' || theme.id === 'kota' ? 0.52 : 0.34),
      metalness: i === 100 ? 0.3 : 0.05
    });
    const mesh = new THREE.Mesh(tileGeo, [sideMat, sideMat, topMat, sideMat, sideMat, sideMat]);
    mesh.position.set(pos.x, 0.1, pos.z); mesh.receiveShadow = true;
    boardGroup.add(mesh);
  }
}

function buildTrophyOn100() {
  const pos = getTilePosition(100);
  trophyGroup = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.65, roughness: 0.2 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 0.18, 18), goldMat); base.position.y = 0.09;
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.35, 14), goldMat); stem.position.y = 0.35;
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.16, 0.48, 18), goldMat); cup.position.y = 0.72;
  const hL = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.04, 8, 16), goldMat); hL.position.set(-0.36, 0.72, 0);
  const hR = hL.clone(); hR.position.x = 0.36;
  trophyGroup.add(base, stem, cup, hL, hR);
  trophyGroup.position.set(pos.x, 0.3, pos.z); scene.add(trophyGroup);
}

function buildLadders(theme) {
  clearGroup(laddersGroup); ladderPaths = {};
  const railMat = new THREE.MeshStandardMaterial({ color: theme.ladderRail, roughness: 0.28, metalness: 0.12 });
  const rungMat = new THREE.MeshStandardMaterial({ color: theme.ladderRung, roughness: 0.3 });
  const up = new THREE.Vector3(0, 1, 0);

  LADDERS.forEach(ladder => {
    const start = getTilePosition(ladder.start), end = getTilePosition(ladder.end);
    start.y = 0.30; end.y = 0.36;
    ladderPaths[ladder.start] = { startVec: start.clone(), endVec: end.clone() };
    const dir = new THREE.Vector3().subVectors(end, start), length = dir.length();
    const right = new THREE.Vector3().crossVectors(dir.clone().normalize(), up).normalize();
    const lS = start.clone().addScaledVector(right, -0.27), lE = end.clone().addScaledVector(right, -0.27);
    const rS = start.clone().addScaledVector(right, 0.27), rE = end.clone().addScaledVector(right, 0.27);

    function cylBetween(pA, pB, radius, mat, caps = false) {
      const g = new THREE.Group(), v = new THREE.Vector3().subVectors(pB, pA);
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, v.length(), 12), mat);
      cyl.position.copy(pA).addScaledVector(v, 0.5);
      cyl.quaternion.setFromUnitVectors(up, v.clone().normalize()); cyl.castShadow = true; g.add(cyl);
      if (caps) {
        const cg = new THREE.SphereGeometry(radius, 10, 10);
        const cA = new THREE.Mesh(cg, mat); cA.position.copy(pA);
        const cB = new THREE.Mesh(cg, mat); cB.position.copy(pB);
        g.add(cA, cB);
      }
      return g;
    }
    laddersGroup.add(cylBetween(lS, lE, 0.06, railMat, true), cylBetween(rS, rE, 0.06, railMat, true));
    const rungCount = Math.max(4, Math.floor(length / 0.62));
    for (let i = 1; i < rungCount; i++) {
      const t = i / rungCount;
      laddersGroup.add(cylBetween(new THREE.Vector3().lerpVectors(lS, lE, t), new THREE.Vector3().lerpVectors(rS, rE, t), 0.042, rungMat));
    }
  });
}

function createSnakeStripeTexture(colorA, colorB) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const ctx = c.getContext('2d');
  for (let i = 0; i < 16; i++) { ctx.fillStyle = i % 2 === 0 ? colorA : colorB; ctx.fillRect(i * 16, 0, 16, 64); }
  const tex = new THREE.CanvasTexture(c); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(3, 1); return tex;
}

function createTaperedSnakeGeometry(curve, tubularSegments = 48, radialSegments = 14) {
  const frames = curve.computeFrenetFrames(tubularSegments, false), positions = [], uvs = [], indices = [];
  for (let i = 0; i <= tubularSegments; i++) {
    const u = i / tubularSegments, pt = curve.getPointAt(u), N = frames.normals[i], B = frames.binormals[i];
    const radius = 0.19 * (1 - u * 0.78) + Math.sin(u * Math.PI) * 0.025;
    for (let j = 0; j <= radialSegments; j++) {
      const v = (j / radialSegments) * Math.PI * 2, sin = Math.sin(v), cos = -Math.cos(v);
      positions.push(pt.x + radius * (cos * N.x + sin * B.x), pt.y + radius * (cos * N.y + sin * B.y), pt.z + radius * (cos * N.z + sin * B.z));
      uvs.push(u * 4, j / radialSegments);
    }
  }
  const row = radialSegments + 1;
  for (let i = 0; i < tubularSegments; i++) for (let j = 0; j < radialSegments; j++) {
    const a = i * row + j, b = (i + 1) * row + j, c = (i + 1) * row + (j + 1), d = i * row + (j + 1);
    indices.push(a, b, d, b, c, d);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices); geo.computeVertexNormals(); return geo;
}

function buildSnakes(theme) {
  clearGroup(snakesGroup); snakeCurves = {};
  SNAKES.forEach((snake, idx) => {
    const [colorA, colorB] = theme.snakePalettes[idx % theme.snakePalettes.length];
    const start = getTilePosition(snake.start), end = getTilePosition(snake.end);
    start.y = 0.42; end.y = 0.30;
    const dir = new THREE.Vector3().subVectors(end, start);
    const perp = new THREE.Vector3(-dir.z, 0, dir.x).normalize();
    const sway = (idx % 2 === 0 ? 1 : -1) * 0.92, points = [];
    for (let i = 0; i <= 8; i++) {
      const t = i / 8, pt = new THREE.Vector3().lerpVectors(start, end, t);
      pt.addScaledVector(perp, Math.sin(t * Math.PI * 2) * sway * Math.sin(t * Math.PI));
      pt.y += Math.sin(t * Math.PI) * 0.22; points.push(pt);
    }
    const curve = new THREE.CatmullRomCurve3(points); snakeCurves[snake.start] = curve;
    const bodyMesh = new THREE.Mesh(createTaperedSnakeGeometry(curve, 48, 14), new THREE.MeshStandardMaterial({ map: createSnakeStripeTexture(colorA, colorB), roughness: 0.28 }));
    bodyMesh.castShadow = true; snakesGroup.add(bodyMesh);

    const tangent = curve.getTangentAt(0).normalize(), headGroup = new THREE.Group();
    headGroup.position.copy(start);
    const lookPoint = start.clone().sub(tangent); lookPoint.y = start.y; headGroup.lookAt(lookPoint);
    const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.27, 20, 20), new THREE.MeshStandardMaterial({ color: colorA, roughness: 0.26 }));
    headMesh.scale.set(1.05, 0.85, 1.25); headMesh.castShadow = true; headGroup.add(headMesh);
    const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff }), blackMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
    [-0.13, 0.13].forEach(ex => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 14), whiteMat); eye.position.set(ex, 0.15, 0.12);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 12), blackMat); pupil.position.set(ex, 0.17, 0.19);
      const glint = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), whiteMat); glint.position.set(ex + 0.02, 0.19, 0.23);
      headGroup.add(eye, pupil, glint);
    });
    const tongueMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    const tB = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.018, 0.2), tongueMat); tB.position.set(0, -0.04, 0.36);
    headGroup.add(tB); snakesGroup.add(headGroup);
  });
}

// =========================================================================
// DADU 3D SUDUT MEMBULAT GLOSSY + CANGKIR KOCOK MEWAH + MYSTERY BOX
// =========================================================================
function createRoundedCubeGeometry(size = 0.86, radius = 0.15, segments = 6) {
  const geo = new THREE.BoxGeometry(size, size, size, segments, segments, segments);
  const pos = geo.attributes.position, norm = geo.attributes.normal, ih = size / 2 - radius;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const cx = Math.max(-ih, Math.min(ih, x)), cy = Math.max(-ih, Math.min(ih, y)), cz = Math.max(-ih, Math.min(ih, z));
    const dx = x - cx, dy = y - cy, dz = z - cz, len = Math.hypot(dx, dy, dz);
    if (len > 0.0001) {
      const nx = dx / len, ny = dy / len, nz = dz / len;
      pos.setXYZ(i, cx + nx * radius, cy + ny * radius, cz + nz * radius);
      norm.setXYZ(i, nx, ny, nz);
    }
  }
  pos.needsUpdate = true; norm.needsUpdate = true;
  return geo;
}

function createDiceFaceTexture(num) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(128, 128, 18, 128, 128, 165);
  grad.addColorStop(0, '#ffffff'); grad.addColorStop(1, '#f1f5f9');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, 256, 256);

  const m = 128, l = 66, r = 190;
  const pos = { 1:[[m,m]], 2:[[l,l],[r,r]], 3:[[l,l],[m,m],[r,r]], 4:[[l,l],[r,l],[l,r],[r,r]], 5:[[l,l],[r,l],[m,m],[l,r],[r,r]], 6:[[l,l],[r,l],[l,m],[r,m],[l,r],[r,r]] };
  pos[num].forEach(([px, py]) => {
    ctx.beginPath(); ctx.arc(px, py + 3, num === 1 ? 30 : 23, 0, Math.PI * 2); ctx.fillStyle = 'rgba(15,23,42,0.22)'; ctx.fill();
    ctx.beginPath(); ctx.arc(px, py, num === 1 ? 28 : 22, 0, Math.PI * 2); ctx.fillStyle = (num === 1 || num === 6) ? '#dc2626' : '#0f172a'; ctx.fill();
    ctx.beginPath(); ctx.arc(px - 6, py - 6, num === 1 ? 7 : 5, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fill();
  });
  const tex = new THREE.CanvasTexture(c); tex.anisotropy = 4; return tex;
}

function buildDice() {
  diceMeshes.forEach(d => scene.remove(d)); diceMeshes = [];
  diceLandingRings.forEach(r => scene.remove(r)); diceLandingRings = [];
  if (shakerGroup) scene.remove(shakerGroup);

  shakerGroup = new THREE.Group();
  shakerGroup.position.set(10.3, 0.15, 4.8);
  shakerGroup.scale.setScalar(0.72);

  const cupOuterMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.22, metalness: 0.18 });
  const cupInnerMat = new THREE.MeshStandardMaterial({ color: 0x450a0a, roughness: 0.85, side: THREE.BackSide });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.2, metalness: 0.6 });
  const gripMat = new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.45 });

  const cupOuter = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 1.18, 2.3, 32, 1, true), cupOuterMat); cupOuter.position.y = 1.15; cupOuter.castShadow = true;
  const cupInner = new THREE.Mesh(new THREE.CylinderGeometry(1.44, 1.14, 2.28, 32, 1, true), cupInnerMat); cupInner.position.y = 1.15;
  const cupBase = new THREE.Mesh(new THREE.CylinderGeometry(1.22, 1.28, 0.22, 32), goldMat); cupBase.position.y = 0.11; cupBase.receiveShadow = true;
  const gripBand = new THREE.Mesh(new THREE.TorusGeometry(1.33, 0.08, 12, 32), gripMat); gripBand.rotation.x = Math.PI / 2; gripBand.position.y = 1.15;
  const rimRing = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.11, 14, 32), goldMat); rimRing.rotation.x = Math.PI / 2; rimRing.position.y = 2.3;

  shakerLid = new THREE.Group();
  const lidDisc = new THREE.Mesh(new THREE.CylinderGeometry(1.52, 1.56, 0.22, 32), goldMat);
  const lidKnob = new THREE.Mesh(new THREE.SphereGeometry(0.28, 18, 18), cupOuterMat); lidKnob.position.y = 0.26;
  const lidKnobRing = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.05, 10, 20), goldMat); lidKnobRing.rotation.x = Math.PI / 2; lidKnobRing.position.y = 0.14;
  shakerLid.add(lidDisc, lidKnob, lidKnobRing); shakerLid.position.y = 2.45; shakerLid.visible = false;

  shakerGroup.add(cupOuter, cupInner, cupBase, gripBand, rimRing, shakerLid);
  scene.add(shakerGroup);

  const faceNumbers = [3, 4, 1, 6, 2, 5];
  const roundedDiceGeo = createRoundedCubeGeometry(0.86, 0.15, 6);
  [-0.42, 0.42].forEach((ox, idx) => {
    const mats = faceNumbers.map(n => new THREE.MeshStandardMaterial({ map: createDiceFaceTexture(n), roughness: 0.18, metalness: 0.06 }));
    const mesh = new THREE.Mesh(roundedDiceGeo, mats);
    mesh.position.set(10.3 + ox * 0.65, 0.68, 4.8);
    mesh.rotation.set(idx * 0.4, idx * 0.6, 0); mesh.castShadow = true;
    scene.add(mesh); diceMeshes.push(mesh);

    const ring = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.72, 32), new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.85, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.position.set(0, 0.28, 0); ring.visible = false;
    scene.add(ring); diceLandingRings.push(ring);
  });
}

function getDiceRotationForValue(val) {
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

function createMysteryBoxTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, '#facc15'); grad.addColorStop(0.5, '#f97316'); grad.addColorStop(1, '#ec4899');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 18; ctx.strokeRect(10, 10, 236, 236);
  ctx.font = 'bold 165px Fredoka, Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(15,23,42,0.35)'; ctx.fillText('?', 134, 142);
  ctx.fillStyle = '#ffffff'; ctx.fillText('?', 128, 134);
  return new THREE.CanvasTexture(c);
}

function buildMysteryBoxes() {
  clearGroup(mysteryBoxGroup);
  mysteryBoxes = [];

  const blocked = new Set([1, 100]);
  LADDERS.forEach(l => { blocked.add(l.start); blocked.add(l.end); });
  SNAKES.forEach(s => { blocked.add(s.start); blocked.add(s.end); });

  const candidates = [];
  for (let t = 5; t <= 93; t++) if (!blocked.has(t)) candidates.push(t);
  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }

  const count = (LEVELS[currentLevelId] && LEVELS[currentLevelId].mysteryCount) || 7;
  const chosen = candidates.slice(0, count);
  const boxTex = createMysteryBoxTexture();
  const boxMat = new THREE.MeshStandardMaterial({ map: boxTex, roughness: 0.22, metalness: 0.2 });
  const haloMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.85 });
  const boxGeo = createRoundedCubeGeometry(0.68, 0.10, 4);

  chosen.forEach((tileNum, idx) => {
    const pos = getTilePosition(tileNum);
    const grp = new THREE.Group();
    const cube = new THREE.Mesh(boxGeo, boxMat); cube.position.y = 0.68; cube.castShadow = true;
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.04, 10, 24), haloMat); halo.rotation.x = Math.PI / 2; halo.position.y = 0.14;
    grp.add(cube, halo); grp.position.set(pos.x, 0.25, pos.z);
    grp.userData = { cube, halo, offset: idx * 0.9 };
    mysteryBoxGroup.add(grp);
    mysteryBoxes.push({ tile: tileNum, mesh: grp, collected: false });
  });
}
