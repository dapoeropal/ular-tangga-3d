// =========================================================================
// KOORDINAT PAPAN, 6 TEMA DUNIA, 4 LEVEL, DADU BULAT 3D & MYSTERY BOX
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
  camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 140);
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
  controls.maxDistance = 32;
  controls.target.set(0, 0, 0);
  controls.addEventListener('start', () => { isCameraLerping = false; });

  ambientLight = new THREE.AmbientLight(0xffffff, 0.18);
  scene.add(ambientLight);
  hemiLight = new THREE.HemisphereLight(0xffffff, 0x86efac, 0.42);
  hemiLight.position.set(0, 25, 0);
  scene.add(hemiLight);

  dirLight = new THREE.DirectionalLight(0xfffbeb, 0.82);
  dirLight.position.set(12, 22, 14);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.width = 2048;
  dirLight.shadow.mapSize.height = 2048;
  dirLight.shadow.camera.near = 2;
  dirLight.shadow.camera.far = 55;
  const d = 14;
  dirLight.shadow.camera.left = -d; dirLight.shadow.camera.right = d;
  dirLight.shadow.camera.top = d; dirLight.shadow.camera.bottom = -d;
  dirLight.shadow.bias = -0.0005;
  scene.add(dirLight);

  const fillLight = new THREE.DirectionalLight(0xe0f2fe, 0.12);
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
  const theme = THEMES[themeId];
  scene.background = new THREE.Color(theme.skyHex);
  scene.fog = new THREE.Fog(theme.fogHex, 48, 105);
  ambientLight.intensity = (themeId === 'angkasa' || themeId === 'naga') ? 0.28 : 0.18;
  hemiLight.intensity = (themeId === 'angkasa' || themeId === 'naga') ? 0.48 : 0.42;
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
  const theme = THEMES[currentThemeId];
  buildBoard(theme);
  buildLadders(theme);
  buildSnakes(theme);
}

function createKerbTexture(repeats = 14) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 32;
  const ctx = c.getContext('2d');
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#ef4444' : '#ffffff';
    ctx.fillRect(i * 32, 0, 32, 32);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeats, 1);
  return tex;
}

function createCheckeredTexture(cols = 8, rows = 2) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const ctx = c.getContext('2d'), cw = c.width / cols, ch = c.height / rows;
  for (let r = 0; r < rows; r++) {
    for (let k = 0; k < cols; k++) {
      ctx.fillStyle = (r + k) % 2 === 0 ? '#0f172a' : '#ffffff';
      ctx.fillRect(k * cw, r * ch, cw, ch);
    }
  }
  return new THREE.CanvasTexture(c);
}

function buildEnvironment(theme) {
  clearGroup(worldGroup);
  floatingObjects = []; dragonsList = []; snowParticles = null;

  const island = new THREE.Mesh(
    new THREE.CylinderGeometry(14.8, 13.4, 1.4, 36),
    new THREE.MeshStandardMaterial({ color: theme.islandHex, roughness: 0.5 })
  );
  island.position.y = -0.75; island.receiveShadow = true;
  worldGroup.add(island);

  const dirt = new THREE.Mesh(
    new THREE.CylinderGeometry(13.3, 9.6, 1.8, 28),
    new THREE.MeshStandardMaterial({ color: theme.dirtHex, roughness: 0.7 })
  );
  dirt.position.y = -2.3;
  worldGroup.add(dirt);

  const frameMat = theme.id === 'balap'
    ? new THREE.MeshStandardMaterial({ map: createKerbTexture(14), roughness: 0.35 })
    : new THREE.MeshStandardMaterial({ color: theme.frameHex, roughness: 0.3 });
  const frame = new THREE.Mesh(new THREE.BoxGeometry(BOARD_SIZE + 0.95, 0.56, BOARD_SIZE + 0.95), frameMat);
  frame.position.y = -0.06; frame.receiveShadow = true; frame.castShadow = true;
  worldGroup.add(frame);

  const spots = [[-10.2,-9.5],[10.4,-9.2],[-10.8,0.5],[10.8,1.2],[-9.8,9.6],[10.2,9.5],[-3.5,-10.8],[4.2,-10.6]];

  if (theme.id === 'balap') {
    const grassRing = new THREE.Mesh(new THREE.RingGeometry(10.6, 11.45, 48), new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.75, side: THREE.DoubleSide }));
    grassRing.rotation.x = -Math.PI / 2; grassRing.position.y = -0.03; grassRing.receiveShadow = true;
    const trackRing = new THREE.Mesh(new THREE.RingGeometry(11.45, 13.75, 48), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.72, side: THREE.DoubleSide }));
    trackRing.rotation.x = -Math.PI / 2; trackRing.position.y = -0.02; trackRing.receiveShadow = true;
    const kerbOuter = new THREE.Mesh(new THREE.RingGeometry(13.75, 14.3, 48), new THREE.MeshStandardMaterial({ map: createKerbTexture(24), roughness: 0.4, side: THREE.DoubleSide }));
    kerbOuter.rotation.x = -Math.PI / 2; kerbOuter.position.y = -0.01;
    worldGroup.add(grassRing, trackRing, kerbOuter);

    const mesaMat1 = new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.85 });
    const mesaMat2 = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.8 });
    [[-11.0,-10.2,1.2],[11.0,-10.0,1.05],[0,-12.4,1.35]].forEach(([mx, mz, sc]) => {
      const mesa = new THREE.Group();
      const b1 = new THREE.Mesh(new THREE.CylinderGeometry(1.4*sc, 2.1*sc, 1.6*sc, 7), mesaMat1); b1.position.y = 0.8*sc; b1.castShadow = true;
      const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.95*sc, 1.35*sc, 1.3*sc, 7), mesaMat2); b2.position.y = 2.05*sc; b2.castShadow = true;
      mesa.add(b1, b2); mesa.position.set(mx, -0.05, mz); worldGroup.add(mesa);
    });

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

    const tireBlack = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 });
    const tireRed = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.45 });
    const tireWhite = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 });
    [[-9.5,2.0],[-9.5,-2.8],[9.5,-2.8],[-9.4,7.6]].forEach(([tx, tz], idx) => {
      const stack = new THREE.Group();
      for (let h = 0; h < 3; h++) {
        const tire = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.14, 10, 18), h === 1 ? (idx % 2 === 0 ? tireRed : tireWhite) : tireBlack);
        tire.rotation.x = Math.PI / 2; tire.position.y = 0.15 + h * 0.25; tire.castShadow = true; stack.add(tire);
      }
      stack.position.set(tx, -0.02, tz); worldGroup.add(stack);
    });
    addClouds(0xffffff);
  } else if (theme.id === 'naga') {
    const lavaRing = new THREE.Mesh(new THREE.RingGeometry(10.8, 13.8, 48), new THREE.MeshBasicMaterial({ color: 0xf97316, side: THREE.DoubleSide }));
    lavaRing.rotation.x = -Math.PI / 2; lavaRing.position.y = -0.02;
    const lavaCore = new THREE.Mesh(new THREE.RingGeometry(11.6, 12.9, 48), new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide }));
    lavaCore.rotation.x = -Math.PI / 2; lavaCore.position.y = -0.01;
    worldGroup.add(lavaRing, lavaCore);

    const dragonColors = [0xdc2626, 0xea580c, 0x9333ea, 0x16a34a];
    [[-10.6,-10.2],[10.6,-10.2],[-10.6,9.6],[10.6,9.6]].forEach(([dx, dz], idx) => {
      const dGroup = new THREE.Group();
      const scaleMat = new THREE.MeshStandardMaterial({ color: dragonColors[idx], roughness: 0.35 });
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
  } else if (theme.id === 'taman') {
    spots.forEach(([tx, tz], idx) => {
      const tree = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 1.2, 10), new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 }));
      trunk.position.y = 0.6; trunk.castShadow = true;
      const c1 = new THREE.Mesh(new THREE.SphereGeometry(1.05, 14, 14), new THREE.MeshStandardMaterial({ color: idx % 2 === 0 ? 0x16a34a : 0x22c55e, roughness: 0.7 }));
      c1.position.y = 1.8; c1.castShadow = true;
      tree.add(trunk, c1); tree.position.set(tx, -0.05, tz); worldGroup.add(tree);
    });
    addClouds(0xffffff);
  } else if (theme.id === 'permen') {
    const lolliColors = [0xf43f5e, 0x38bdf8, 0xa855f7, 0xfacc15, 0x34d399];
    spots.forEach(([tx, tz], idx) => {
      const lolli = new THREE.Group();
      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.2, 10), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 }));
      stick.position.y = 1.1;
      const candy = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.35, 20), new THREE.MeshStandardMaterial({ color: lolliColors[idx % lolliColors.length], roughness: 0.25 }));
      candy.rotation.x = Math.PI / 2; candy.position.y = 2.4;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.08, 10, 20), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 }));
      ring.position.set(0, 2.4, 0.18);
      lolli.add(stick, candy, ring); lolli.position.set(tx, -0.05, tz); lolli.rotation.y = idx * 0.7; worldGroup.add(lolli);
    });
    addClouds(0xfff1f2);
  } else if (theme.id === 'salju') {
    spots.forEach(([tx, tz], idx) => {
      if (idx % 2 === 0) {
        const pine = new THREE.Group();
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.9, 8), new THREE.MeshStandardMaterial({ color: 0x78350f })); trunk.position.y = 0.45;
        const c1 = new THREE.Mesh(new THREE.ConeGeometry(1.1, 1.8, 8), new THREE.MeshStandardMaterial({ color: 0x0f766e })); c1.position.y = 1.6;
        const snowCap = new THREE.Mesh(new THREE.ConeGeometry(0.72, 1.1, 8), new THREE.MeshStandardMaterial({ color: 0xffffff })); snowCap.position.y = 2.35;
        pine.add(trunk, c1, snowCap); pine.position.set(tx, -0.05, tz); worldGroup.add(pine);
      } else {
        const sm = new THREE.Group(), whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 });
        const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.65, 16, 16), whiteMat); b1.position.y = 0.6;
        const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.45, 16, 16), whiteMat); b2.position.y = 1.45;
        const nose = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.35, 8), new THREE.MeshStandardMaterial({ color: 0xf97316 }));
        nose.rotation.x = Math.PI / 2; nose.position.set(0, 1.45, 0.5);
        const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.4, 12), new THREE.MeshStandardMaterial({ color: 0xef4444 })); hat.position.y = 1.98;
        sm.add(b1, b2, nose, hat); sm.position.set(tx, -0.05, tz); sm.lookAt(0, 0, 0); worldGroup.add(sm);
      }
    });
    addClouds(0xffffff); addSnowParticles();
  } else if (theme.id === 'angkasa') {
    const starGeo = new THREE.BufferGeometry(), starVerts = [];
    for (let i = 0; i < 400; i++) starVerts.push((Math.random()-0.5)*90, 4+Math.random()*35, (Math.random()-0.5)*90);
    starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starVerts, 3));
    worldGroup.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xfef08a, size: 0.32 })));
    const planetColors = [0xf472b6, 0x38bdf8, 0xfbbf24, 0xa855f7];
    spots.slice(0, 4).forEach(([tx, tz], idx) => {
      const planet = new THREE.Group();
      const sphere = new THREE.Mesh(new THREE.SphereGeometry(1.1, 20, 20), new THREE.MeshStandardMaterial({ color: planetColors[idx], roughness: 0.4 }));
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.65, 0.14, 10, 32), new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.3 }));
      ring.rotation.x = Math.PI / 2.6; planet.add(sphere, ring);
      planet.position.set(tx * 1.15, 3.5 + idx * 1.1, tz * 1.15);
      planet.userData = { floatOffset: idx * 1.4, baseY: planet.position.y, spin: 0.5 };
      worldGroup.add(planet); floatingObjects.push(planet);
    });
  }
}

function addClouds(colorHex) {
  const mat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.9 });
  for (let i = 0; i < 6; i++) {
    const cloud = new THREE.Group();
    const p1 = new THREE.Mesh(new THREE.SphereGeometry(1.1, 14, 14), mat);
    const p2 = new THREE.Mesh(new THREE.SphereGeometry(0.85, 14, 14), mat); p2.position.set(0.95, -0.15, 0);
    const p3 = new THREE.Mesh(new THREE.SphereGeometry(0.8, 14, 14), mat); p3.position.set(-0.95, -0.2, 0);
    cloud.add(p1, p2, p3);
    cloud.position.set((i - 2.5) * 8, 10.5 + (i % 3) * 1.3, -15 - (i % 2) * 5);
    cloud.userData = { speed: 0.35 + Math.random() * 0.3 };
    worldGroup.add(cloud); floatingObjects.push(cloud);
  }
}

function addSnowParticles() {
  const count = 260, geo = new THREE.BufferGeometry(), positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    positions[i*3] = (Math.random()-0.5)*28;
    positions[i*3+1] = Math.random()*18;
    positions[i*3+2] = (Math.random()-0.5)*28;
  }
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  snowParticles = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.25, transparent: true, opacity: 0.85 }));
  worldGroup.add(snowParticles);
}

function createTileTexture(num, theme) {
  const canvas = document.createElement('canvas'); canvas.width = 256; canvas.height = 256;
  const ctx = canvas.getContext('2d');

  if (theme.id === 'balap') {
    if (num === 1 || num === 100) {
      for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? (num === 1 ? '#16a34a' : '#0f172a') : '#ffffff';
        ctx.fillRect(c * 32, r * 32, 32, 32);
      }
      ctx.fillStyle = num === 100 ? 'rgba(250,204,21,0.92)' : 'rgba(34,197,94,0.92)';
      ctx.fillRect(22, 54, 212, 152); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 8; ctx.strokeRect(22, 54, 212, 152);
    } else {
      ctx.fillStyle = theme.tilePalette[(num - 1) % theme.tilePalette.length]; ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = '#facc15'; ctx.fillRect(0, 12, 256, 10); ctx.fillRect(0, 234, 256, 10);
      ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillRect(18, 123, 46, 10); ctx.fillRect(192, 123, 46, 10);
      ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 6; ctx.strokeRect(3, 3, 250, 250);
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
  ctx.strokeStyle = (theme.id === 'angkasa' || theme.id === 'naga') ? 'rgba(253,224,71,0.75)' : 'rgba(255,255,255,0.96)';
  ctx.lineWidth = 16; ctx.strokeRect(8, 8, 240, 240);

  ctx.font = 'bold 96px Fredoka, Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = (theme.id === 'angkasa' || theme.id === 'naga') ? 'rgba(15,23,42,0.5)' : 'rgba(255,255,255,0.65)';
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
  const sideMat = new THREE.MeshStandardMaterial({
    color: (theme.id === 'angkasa' || theme.id === 'naga') ? 0x1c1917 : (theme.id === 'balap' ? 0x1e293b : 0xffffff),
    roughness: 0.35
  });
  for (let i = 1; i <= 100; i++) {
    const pos = getTilePosition(i);
    const topMat = new THREE.MeshStandardMaterial({
      map: createTileTexture(i, theme),
      roughness: i === 100 ? 0.22 : (theme.id === 'balap' ? 0.55 : 0.34),
      metalness: i === 100 ? 0.3 : 0.04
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
// DADU 3D SUDUT MEMBULAT GLOSSY + CANGKIR KOCOK MEWAH BERTUTUP EMAS
// =========================================================================
function createRoundedCubeGeometry(size = 0.86, radius = 0.15, segments = 6) {
  const geo = new THREE.BoxGeometry(size, size, size, segments, segments, segments);
  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  const ih = size / 2 - radius;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const cx = Math.max(-ih, Math.min(ih, x));
    const cy = Math.max(-ih, Math.min(ih, y));
    const cz = Math.max(-ih, Math.min(ih, z));
    const dx = x - cx, dy = y - cy, dz = z - cz;
    const len = Math.hypot(dx, dy, dz);
    if (len > 0.0001) {
      const nx = dx / len, ny = dy / len, nz = dz / len;
      pos.setXYZ(i, cx + nx * radius, cy + ny * radius, cz + nz * radius);
      norm.setXYZ(i, nx, ny, nz);
    }
  }
  pos.needsUpdate = true;
  norm.needsUpdate = true;
  return geo;
}

function createDiceFaceTexture(num) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(128, 128, 18, 128, 128, 165);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(1, '#f1f5f9');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const m = 128, l = 66, r = 190;
  const pos = {
    1: [[m, m]],
    2: [[l, l], [r, r]],
    3: [[l, l], [m, m], [r, r]],
    4: [[l, l], [r, l], [l, r], [r, r]],
    5: [[l, l], [r, l], [m, m], [l, r], [r, r]],
    6: [[l, l], [r, l], [l, m], [r, m], [l, r], [r, r]]
  };

  pos[num].forEach(([px, py]) => {
    // Bayangan cekungan pip dadu
    ctx.beginPath();
    ctx.arc(px, py + 3, num === 1 ? 30 : 23, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
    ctx.fill();

    // Titik dadu mengilap (1 & 6 merah ruby, lainnya biru tua glossy)
    ctx.beginPath();
    ctx.arc(px, py, num === 1 ? 28 : 22, 0, Math.PI * 2);
    ctx.fillStyle = (num === 1 || num === 6) ? '#dc2626' : '#0f172a';
    ctx.fill();

    // Kilau putih kecil di tiap titik
    ctx.beginPath();
    ctx.arc(px - 6, py - 6, num === 1 ? 7 : 5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.fill();
  });

  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 4;
  return tex;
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

  const cupOuter = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 1.18, 2.3, 32, 1, true), cupOuterMat);
  cupOuter.position.y = 1.15; cupOuter.castShadow = true;
  const cupInner = new THREE.Mesh(new THREE.CylinderGeometry(1.44, 1.14, 2.28, 32, 1, true), cupInnerMat);
  cupInner.position.y = 1.15;
  const cupBase = new THREE.Mesh(new THREE.CylinderGeometry(1.22, 1.28, 0.22, 32), goldMat);
  cupBase.position.y = 0.11; cupBase.receiveShadow = true;
  const gripBand = new THREE.Mesh(new THREE.TorusGeometry(1.33, 0.08, 12, 32), gripMat);
  gripBand.rotation.x = Math.PI / 2; gripBand.position.y = 1.15;
  const rimRing = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.11, 14, 32), goldMat);
  rimRing.rotation.x = Math.PI / 2; rimRing.position.y = 2.3;

  // Tutup cangkir mewah dengan pegangan bola emas
  shakerLid = new THREE.Group();
  const lidDisc = new THREE.Mesh(new THREE.CylinderGeometry(1.52, 1.56, 0.22, 32), goldMat);
  const lidKnob = new THREE.Mesh(new THREE.SphereGeometry(0.28, 18, 18), cupOuterMat);
  lidKnob.position.y = 0.26;
  const lidKnobRing = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.05, 10, 20), goldMat);
  lidKnobRing.rotation.x = Math.PI / 2; lidKnobRing.position.y = 0.14;
  shakerLid.add(lidDisc, lidKnob, lidKnobRing);
  shakerLid.position.y = 2.45;
  shakerLid.visible = false;

  shakerGroup.add(cupOuter, cupInner, cupBase, gripBand, rimRing, shakerLid);
  scene.add(shakerGroup);

  const faceNumbers = [3, 4, 1, 6, 2, 5];
  const roundedDiceGeo = createRoundedCubeGeometry(0.86, 0.15, 6);

  [-0.42, 0.42].forEach((ox, idx) => {
    const mats = faceNumbers.map(n => new THREE.MeshStandardMaterial({
      map: createDiceFaceTexture(n),
      roughness: 0.18,
      metalness: 0.06
    }));
    const mesh = new THREE.Mesh(roundedDiceGeo, mats);
    mesh.position.set(10.3 + ox * 0.65, 0.68, 4.8);
    mesh.rotation.set(idx * 0.4, idx * 0.6, 0);
    mesh.castShadow = true;
    scene.add(mesh);
    diceMeshes.push(mesh);

    // Cincin cahaya emas di bawah dadu saat mendarat di tengah papan
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.55, 0.72, 32),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(0, 0.28, 0);
    ring.visible = false;
    scene.add(ring);
    diceLandingRings.push(ring);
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
  for (let t = 5; t <= 93; t++) {
    if (!blocked.has(t)) candidates.push(t);
  }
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
    const cube = new THREE.Mesh(boxGeo, boxMat);
    cube.position.y = 0.68; cube.castShadow = true;
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.04, 10, 24), haloMat);
    halo.rotation.x = Math.PI / 2; halo.position.y = 0.14;
    grp.add(cube, halo);
    grp.position.set(pos.x, 0.25, pos.z);
    grp.userData = { cube, halo, offset: idx * 0.9 };
    mysteryBoxGroup.add(grp);
    mysteryBoxes.push({ tile: tileNum, mesh: grp, collected: false });
  });
}
