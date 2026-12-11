// =========================================================================
// WORLD.JS FULL — JALUR 3D SOLID + PIJAKAN 1-100 RAPI + DIORAMA TEMATIK
// + ULAR MELATA & MULUT MENGANGA + TANGGA BERGERAK + SPOTLIGHT AKTIF
// =========================================================================
const CUP_HOME = new THREE.Vector3(13.6, 0.22, 5.6);
let currentBoardMode = 'petualangan'; // 'klasik' atau 'petualangan'
let tilePositions = [];
let currentPathCurve = null;
let isSpiralLayout = false;
let actionTiles = {}; // { tileNum: { type: 'turbo'|'trap', delta: +4|-3 } }
let gatesGroup = new THREE.Group();
let animatedSnakes = [];
let animatedLadders = [];
let activeTurnRing = null;

function createStudioEnvMap(rendererInstance) {
  try {
    if (!rendererInstance || typeof THREE.PMREMGenerator === 'undefined') return null;
    const pmrem = new THREE.PMREMGenerator(rendererInstance);
    pmrem.compileEquirectangularShader();
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x94a3b8);

    const topLight = new THREE.Mesh(
      new THREE.PlaneGeometry(22, 22),
      new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide })
    );
    topLight.position.set(0, 11, 0);
    topLight.rotation.x = Math.PI / 2;
    envScene.add(topLight);

    const warmPanel = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 10),
      new THREE.MeshBasicMaterial({ color: 0xfff7e6, side: THREE.DoubleSide })
    );
    warmPanel.position.set(11, 6, 10);
    warmPanel.lookAt(0, 0, 0);
    envScene.add(warmPanel);

    const coolPanel = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 10),
      new THREE.MeshBasicMaterial({ color: 0xbae6fd, side: THREE.DoubleSide })
    );
    coolPanel.position.set(-11, 5, -10);
    coolPanel.lookAt(0, 0, 0);
    envScene.add(coolPanel);

    const envRT = pmrem.fromScene(envScene, 0.04);
    pmrem.dispose();
    return envRT.texture;
  } catch (e) {
    return null;
  }
}

function makeSerpentineCurve(lanes, xSpan, zSpan, waveAmp, waveFreq, elevFn, vertical = false, circularClip = false) {
  const pts = [];
  const laneGap = (zSpan * 2) / (lanes - 1);

  for (let row = 0; row < lanes; row++) {
    const dir = row % 2 === 0 ? 1 : -1;
    const baseCross = zSpan - row * laneGap;
    const maxLong = circularClip
      ? Math.max(4.5, Math.sqrt(Math.max(25, 11.7 * 11.7 - baseCross * baseCross)) - 0.9)
      : xSpan;

    const samples = 10;
    for (let s = 0; s <= samples; s++) {
      const f = s / samples;
      const u = (row + f) / lanes;
      const along = dir * (-maxLong + f * maxLong * 2);
      const wave = Math.sin(f * Math.PI * waveFreq) * waveAmp * Math.sin(f * Math.PI);
      const cross = baseCross + wave;

      const x = vertical ? cross : along;
      const z = vertical ? along : cross;
      const y = elevFn ? elevFn(u, x, z) : 0.28;
      pts.push(new THREE.Vector3(x, y, z));
    }

    if (row < lanes - 1) {
      const nextCross = zSpan - (row + 1) * laneGap;
      const midCross = (baseCross + nextCross) * 0.5;
      const bulge = dir * (maxLong + 0.95);
      const uTurn = (row + 1) / lanes;
      const tx = vertical ? midCross : bulge;
      const tz = vertical ? bulge : midCross;
      const ty = elevFn ? elevFn(uTurn, tx, tz) : 0.28;
      pts.push(new THREE.Vector3(tx, ty, tz));
    }
  }
  return new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.5);
}

function makeSpiralCurve(turns, rStart, rEnd, lobeAmp, lobeFreq, stretchX, stretchZ, elevFn) {
  const pts = [];
  const steps = 160;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const theta = u * turns * Math.PI * 2 + 0.4;
    const rBase = THREE.MathUtils.lerp(rStart, rEnd, u);
    const fade = Math.min(1, rBase / 3.2);
    const r = Math.max(0, rBase + lobeAmp * fade * Math.sin(theta * lobeFreq));
    const x = Math.cos(theta) * r * stretchX;
    const z = Math.sin(theta) * r * stretchZ;
    const y = elevFn ? elevFn(u, theta, r) : 0.28;
    pts.push(new THREE.Vector3(x, y, z));
  }
  return new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.5);
}

function buildPathLayout(themeId) {
  if (currentBoardMode === 'klasik') {
    currentPathCurve = null;
    isSpiralLayout = false;
    tilePositions = [];
    for (let i = 1; i <= 100; i++) {
      const idx = i - 1;
      const row = Math.floor(idx / 10);
      let col = idx % 10;
      if (row % 2 === 1) col = 9 - col;
      tilePositions.push(new THREE.Vector3((col - 4.5) * TILE_SIZE, 0.26, (4.5 - row) * TILE_SIZE));
    }
    return;
  }

  let curve;
  isSpiralLayout = false;

  switch (themeId) {
    case 'bikinibottom':
      curve = makeSerpentineCurve(5, 10.2, 9.4, 0.78, 2.0, (u) => 0.28 + Math.sin(u * Math.PI * 3) * 0.24 + 0.15);
      break;
    case 'konoha':
      curve = makeSerpentineCurve(5, 10.0, 9.4, 0.70, 2.0, (u) => 0.28 + u * 1.15);
      break;
    case 'balap':
      curve = makeSerpentineCurve(5, 10.2, 9.4, 0.72, 2.0, (u) => 0.28 + Math.sin(u * Math.PI * 3) * 0.18 + 0.18);
      break;
    case 'kota':
      curve = makeSerpentineCurve(5, 10.2, 9.4, 0.52, 1.5, (u, x) => {
        const bridge = (u > 0.20 && u < 0.80 && Math.abs(x) < 4.8) ? Math.cos((x / 4.8) * Math.PI * 0.5) * 1.1 : 0;
        return 0.28 + bridge;
      });
      break;
    case 'laut':
      isSpiralLayout = true;
      curve = makeSpiralCurve(3.25, 11.8, 0.0, 0.0, 1, 1.0, 1.0, (u) => 0.28 + u * 1.15);
      break;
    case 'pantai':
      curve = makeSerpentineCurve(5, 9.8, 9.6, 0.65, 2.0, (u) => 0.28 + Math.sin(u * Math.PI * 4) * 0.14 + 0.14, true, true);
      break;
    case 'purba':
      curve = makeSerpentineCurve(5, 9.8, 9.6, 0.75, 2.0, (u) => 0.28 + u * 1.55);
      break;
    case 'naga':
      isSpiralLayout = true;
      curve = makeSpiralCurve(3.25, 11.8, 0.0, 0.45, 5, 1.0, 1.0, (u) => 0.28 + u * 1.35);
      break;
    case 'taman':
      isSpiralLayout = true;
      curve = makeSpiralCurve(3.2, 11.6, 0.0, 0.62, 4, 1.0, 1.0, (u) => 0.28 + Math.sin(u * Math.PI * 2) * 0.20 + 0.20);
      break;
    case 'permen':
      isSpiralLayout = true;
      curve = makeSpiralCurve(3.25, 0.0, 11.6, 0.20, 6, 1.0, 1.0, (u) => 1.25 - u * 0.95);
      break;
    case 'salju':
      curve = makeSerpentineCurve(5, 10.0, 9.4, 0.88, 1.0, (u) => 0.28 + u * 0.95 + Math.sin(u * Math.PI * 5) * 0.18);
      break;
    case 'angkasa':
      isSpiralLayout = true;
      curve = makeSpiralCurve(3.25, 11.6, 0.0, 0.30, 3, 1.05, 0.96, (u, th) => 0.42 + u * 1.25 + Math.sin(th * 2) * 0.25);
      break;
    default:
      curve = makeSerpentineCurve(5, 10.0, 9.4, 0.65, 2.0, () => 0.28);
  }

  currentPathCurve = curve;
  tilePositions = curve.getSpacedPoints(99);
}

function getTilePosition(tileNum) {
  const clamped = Math.max(1, Math.min(100, tileNum));
  if (tilePositions && tilePositions.length === 100) {
    return tilePositions[clamped - 1].clone();
  }
  return new THREE.Vector3(0, 0.28, 0);
}

function getCenterSafeDiceY() {
  if (currentBoardMode === 'klasik') return 0.72;
  let maxY = 0.28;
  for (let i = 0; i < tilePositions.length; i++) {
    const p = tilePositions[i];
    if (p.x * p.x + p.z * p.z < 11.5 && p.y > maxY) maxY = p.y;
  }
  return maxY + 0.56;
}

function getPlayerSlotPosition(tileNum, playerIndexInList) {
  const base = getTilePosition(tileNum);
  const occupants = players.filter(p => p.tile === tileNum);
  if (occupants.length <= 1) return base.clone();
  const slotIdx = occupants.findIndex(p => p.id === players[playerIndexInList].id);
  const angle = (slotIdx / occupants.length) * Math.PI * 2;
  const rad = tileNum === 1 ? 0.44 : 0.36;
  return new THREE.Vector3(base.x + Math.cos(angle) * rad, base.y, base.z + Math.sin(angle) * rad);
}

function clearGroup(group) {
  while (group.children.length > 0) group.remove(group.children[0]);
}

function isNearPathXZ(x, z, minDist = 1.65) {
  for (let i = 0; i < tilePositions.length; i++) {
    if (Math.hypot(tilePositions[i].x - x, tilePositions[i].z - z) < minDist) return true;
  }
  return false;
}

function buildActiveTurnRing() {
  if (activeTurnRing) {
    scene.remove(activeTurnRing);
    activeTurnRing = null;
  }
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.46, 0.62, 32),
    new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.visible = false;
  scene.add(ring);
  activeTurnRing = ring;
}

function updateActiveTurnRing(elapsed) {
  if (!activeTurnRing) return;
  const hasGameHud = !document.getElementById('game-hud')?.classList.contains('hidden');
  const p = players[currentPlayerIdx];
  if (!hasGameHud || isGameOver || !p || !p.mesh) {
    activeTurnRing.visible = false;
    return;
  }
  activeTurnRing.visible = true;
  activeTurnRing.position.set(p.mesh.position.x, p.mesh.position.y + 0.04, p.mesh.position.z);
  const pulse = 1.0 + Math.sin(elapsed * 5.0) * 0.14;
  activeTurnRing.scale.setScalar(pulse);
}

function initThree() {
  const container = document.getElementById('canvas-container');
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 160);
  camera.position.set(0, 17.5, 19.5);

  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  container.appendChild(renderer.domElement);

  window.charEnvMap = createStudioEnvMap(renderer);

  controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.maxPolarAngle = Math.PI / 2.04;
  controls.minDistance = 2.0;
  controls.maxDistance = 42;
  controls.target.set(0, 0, 0);
  controls.addEventListener('start', () => { isCameraLerping = false; });

  ambientLight = new THREE.AmbientLight(0xffffff, 0.24);
  scene.add(ambientLight);
  hemiLight = new THREE.HemisphereLight(0xffffff, 0x86efac, 0.50);
  hemiLight.position.set(0, 28, 0);
  scene.add(hemiLight);

  dirLight = new THREE.DirectionalLight(0xfffbeb, 0.90);
  dirLight.position.set(14, 24, 16);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.width = 2048;
  dirLight.shadow.mapSize.height = 2048;
  dirLight.shadow.camera.near = 2;
  dirLight.shadow.camera.far = 65;
  const d = 18;
  dirLight.shadow.camera.left = -d; dirLight.shadow.camera.right = d;
  dirLight.shadow.camera.top = d; dirLight.shadow.camera.bottom = -d;
  dirLight.shadow.bias = -0.0005;
  dirLight.shadow.normalBias = 0.025;
  scene.add(dirLight);

  const rimLight = new THREE.DirectionalLight(0xbae6fd, 0.28);
  rimLight.position.set(-14, 16, -14);
  scene.add(rimLight);

  scene.add(worldGroup, boardGroup, gatesGroup, laddersGroup, snakesGroup, mysteryBoxGroup);

  buildActiveTurnRing();
  buildTrophyOn100();
  buildDice();
  applyTheme(currentThemeId);

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });
}

function updateTrophyPosition() {
  if (!trophyGroup) return;
  const pos = getTilePosition(100);
  trophyGroup.position.set(pos.x, pos.y + 0.06, pos.z);
}

let skyDomeMesh = null;

function createSkyGradientTexture(topHex, midHex, botHex) {
  const c = document.createElement('canvas'); c.width = 32; c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0.0, topHex);
  g.addColorStop(0.48, midHex);
  g.addColorStop(0.76, botHex);
  g.addColorStop(1.0, botHex);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 32, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function updateSkyDome(themeId) {
  const palettes = {
    bikinibottom: ['#06b6d4', '#2dd4bf', '#fef08a'],
    konoha:  ['#1d4ed8', '#60a5fa', '#fef3c7'],
    balap:   ['#0369a1', '#38bdf8', '#fde68a'],
    kota:    ['#020617', '#1e1b4b', '#0c4a6e'],
    laut:    ['#082f49', '#0369a1', '#0e7490'],
    pantai:  ['#0284c7', '#38bdf8', '#ffedd5'],
    purba:   ['#052e16', '#14532d', '#713f12'],
    naga:    ['#1c0707', '#450a0a', '#9a3412'],
    taman:   ['#0284c7', '#7dd3fc', '#ecfccb'],
    permen:  ['#f472b6', '#fbcfe8', '#fef3c7'],
    salju:   ['#38bdf8', '#bae6fd', '#f8fafc'],
    angkasa: ['#020617', '#1e1b4b', '#3b0764']
  };
  const [topC, midC, botC] = palettes[themeId] || palettes.konoha;
  const tex = createSkyGradientTexture(topC, midC, botC);

  if (!skyDomeMesh) {
    skyDomeMesh = new THREE.Mesh(
      new THREE.SphereGeometry(120, 28, 20),
      new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false, depthWrite: false })
    );
    scene.add(skyDomeMesh);
  } else {
    if (skyDomeMesh.material.map) skyDomeMesh.material.map.dispose();
    skyDomeMesh.material.map = tex;
    skyDomeMesh.material.needsUpdate = true;
  }
}

function applyTheme(themeId) {
  currentThemeId = themeId;
  const theme = THEMES[themeId] || THEMES.balap;
  const isDark = ['angkasa', 'naga', 'kota', 'purba', 'laut'].includes(themeId);
  scene.background = new THREE.Color(theme.skyHex);
  updateSkyDome(themeId);
  scene.fog = new THREE.Fog(theme.fogHex, 85, 190);
  ambientLight.intensity = isDark ? 0.42 : 0.30;
  hemiLight.intensity = isDark ? 0.68 : 0.56;
  hemiLight.color.setHex(theme.ambientColor);
  hemiLight.groundColor.setHex(theme.ambientGround);
  dirLight.color.setHex(theme.dirColor);
  dirLight.intensity = isDark ? Math.max(0.95, theme.dirIntensity + 0.12) : Math.max(0.88, theme.dirIntensity + 0.08);

  buildPathLayout(themeId);
  updateTrophyPosition();

  buildEnvironment(theme);
  buildBoard(theme);
  buildLadders(theme);
  buildSnakes(theme);

  players.forEach((p, idx) => {
    if (p.mesh) p.mesh.position.copy(getPlayerSlotPosition(p.tile, idx));
  });
  mysteryBoxes.forEach(mb => {
    if (!mb.collected && mb.mesh) {
      const mp = getTilePosition(mb.tile);
      mb.mesh.position.set(mp.x, mp.y, mp.z);
    }
  });
}

function applyLevel(levelId) {
  setActiveLevel(levelId);
  const theme = THEMES[currentThemeId] || THEMES.balap;
  buildBoard(theme);
  buildLadders(theme);
  buildSnakes(theme);
}

// =========================================================================
// TEKSTUR PROSEDURAL DIORAMA & JALUR SOLID
// =========================================================================
function createIslandTopTexture(theme) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  const palettes = {
    bikinibottom: ['#fde68a', '#f59e0b', 'rgba(14,165,233,0.18)'],
    konoha:       ['#86efac', '#22c55e', 'rgba(21,128,61,0.18)'],
    balap:        ['#4ade80', '#16a34a', 'rgba(255,255,255,0.12)'],
    kota:         ['#1e293b', '#0f172a', 'rgba(56,189,248,0.16)'],
    laut:         ['#0e7490', '#155e75', 'rgba(125,211,252,0.22)'],
    pantai:       ['#fef08a', '#eab308', 'rgba(217,119,6,0.14)'],
    purba:        ['#4d7c0f', '#365314', 'rgba(234,88,12,0.16)'],
    naga:         ['#292524', '#1c1917', 'rgba(249,115,22,0.24)'],
    taman:        ['#86efac', '#16a34a', 'rgba(254,240,138,0.18)'],
    permen:       ['#fbcfe8', '#f472b6', 'rgba(255,255,255,0.25)'],
    salju:        ['#f0f9ff', '#bae6fd', 'rgba(56,189,248,0.20)'],
    angkasa:      ['#1e1b4b', '#0f172a', 'rgba(167,139,250,0.22)']
  };
  const [innerC, outerC, accentC] = palettes[theme.id] || ['#86efac', '#22c55e', 'rgba(255,255,255,0.15)'];
  const g = ctx.createRadialGradient(256, 256, 30, 256, 256, 256);
  g.addColorStop(0, innerC);
  g.addColorStop(1, outerC);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);

  // Pola riak / tekstur halus agar alas tidak datar polos
  ctx.strokeStyle = accentC;
  ctx.lineWidth = 4;
  for (let r = 48; r <= 240; r += 48) {
    ctx.beginPath();
    ctx.arc(256, 256, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = accentC;
  for (let i = 0; i < 48; i++) {
    const a = (i * 2.39996);
    const rad = 28 + (i / 48) * 210;
    ctx.beginPath();
    ctx.arc(256 + Math.cos(a) * rad, 256 + Math.sin(a) * rad, 6 + (i % 4) * 4, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 4;
  return tex;
}

function createKerbTexture(repeats = 14) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 32;
  const ctx = c.getContext('2d');
  for (let i = 0; i < 8; i++) { ctx.fillStyle = i % 2 === 0 ? '#ef4444' : '#ffffff'; ctx.fillRect(i * 32, 0, 32, 32); }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(repeats, 1);
  return tex;
}

function createBuildingWindowTexture(baseHex = '#1e293b', lightHex = '#fef08a') {
  const c = document.createElement('canvas'); c.width = 128; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = baseHex; ctx.fillRect(0, 0, 128, 256);
  for (let y = 10; y < 246; y += 22) for (let x = 10; x < 118; x += 22) {
    ctx.fillStyle = Math.random() > 0.28 ? lightHex : '#0f172a';
    ctx.fillRect(x, y, 14, 14);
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

function createRoadRibbonTexture(theme) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 256;
  const ctx = c.getContext('2d');
  const roadColors = {
    bikinibottom: ['#475569', '#f97316', '#94a3b8'],
    konoha:       ['#a8a29e', '#b91c1c', '#e7e5e4'],
    balap:        ['#334155', '#ef4444', '#facc15'],
    kota:         ['#1e293b', '#38bdf8', '#64748b'],
    laut:         ['#0284c7', '#fde047', '#7dd3fc'],
    pantai:       ['#b45309', '#fef08a', '#fde68a'],
    purba:        ['#57534e', '#84cc16', '#a8a29e'],
    naga:         ['#3f1d1d', '#f97316', '#facc15'],
    taman:        ['#d9f99d', '#15803d', '#ffffff'],
    permen:       ['#f9a8d4', '#db2777', '#ffffff'],
    salju:        ['#bae6fd', '#0284c7', '#ffffff'],
    angkasa:      ['#312e81', '#22d3ee', '#a5f3fc']
  };
  const [bg, edge, stripe] = roadColors[theme.id] || ['#475569', '#facc15', '#cbd5e1'];
  ctx.fillStyle = bg; ctx.fillRect(0, 0, 128, 256);
  ctx.fillStyle = edge; ctx.fillRect(0, 0, 14, 256); ctx.fillRect(114, 0, 14, 256);
  ctx.fillStyle = stripe; ctx.fillRect(61, 20, 6, 90); ctx.fillRect(61, 148, 6, 90);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(1, 34);
  return tex;
}

// Winding order FIXED (+Y top face & outward side faces) agar pita jalan 100% solid terlihat!
function createRoadRibbonGeometry(curve, segments = 220, halfWidth = 0.86, thickness = 0.22) {
  const pts = curve.getSpacedPoints(segments);
  const positions = [], uvs = [], indices = [];
  for (let i = 0; i <= segments; i++) {
    const p = pts[i], prev = pts[Math.max(0, i - 1)], next = pts[Math.min(segments, i + 1)];
    let tx = next.x - prev.x, tz = next.z - prev.z;
    const len = Math.hypot(tx, tz) || 1;
    tx /= len; tz /= len;
    const rx = -tz, rz = tx, yTop = p.y - 0.05, yBot = yTop - thickness, vCoord = i / segments;
    positions.push(
      p.x - rx * halfWidth, yTop, p.z - rz * halfWidth, // 0: top-left
      p.x + rx * halfWidth, yTop, p.z + rz * halfWidth, // 1: top-right
      p.x + rx * halfWidth, yBot, p.z + rz * halfWidth, // 2: bot-right
      p.x - rx * halfWidth, yBot, p.z - rz * halfWidth  // 3: bot-left
    );
    uvs.push(0, vCoord, 1, vCoord, 1, vCoord, 0, vCoord);
  }
  for (let i = 0; i < segments; i++) {
    const a = i * 4, b = (i + 1) * 4;
    // Top face (+Y)
    indices.push(a + 0, a + 1, b + 0, a + 1, b + 1, b + 0);
    // Right wall (+R)
    indices.push(a + 1, a + 2, b + 1, a + 2, b + 2, b + 1);
    // Left wall (-R)
    indices.push(a + 0, b + 0, a + 3, b + 0, b + 3, a + 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function addAmbientParticleField(mode, count = 200, colorHex = 0xffffff, size = 0.25) {
  const geo = new THREE.BufferGeometry(), positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    positions[i*3] = (Math.random()-0.5)*34; positions[i*3+1] = Math.random()*17; positions[i*3+2] = (Math.random()-0.5)*34;
  }
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: colorHex, size, transparent: true, opacity: 0.88 }));
  pts.userData = { mode }; worldGroup.add(pts); ambientParticles.push(pts);
}

function addClouds(colorHex) {
  const mat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.9 });
  for (let i = 0; i < 6; i++) {
    const cloud = new THREE.Group();
    const p1 = new THREE.Mesh(new THREE.SphereGeometry(1.2, 14, 14), mat);
    const p2 = new THREE.Mesh(new THREE.SphereGeometry(0.9, 14, 14), mat); p2.position.set(1.0, -0.15, 0);
    const p3 = new THREE.Mesh(new THREE.SphereGeometry(0.85, 14, 14), mat); p3.position.set(-1.0, -0.2, 0);
    cloud.add(p1, p2, p3);
    cloud.position.set((i - 2.5) * 9.0, 12.2 + (i % 3) * 1.4, -18 - (i % 2) * 5);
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
    seg.position.set(i * 0.14, 0.25 + i * 0.48, 0); seg.rotation.z = -0.18; g.add(seg);
  }
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    const frond = new THREE.Mesh(new THREE.SphereGeometry(0.85, 12, 10), leafMat);
    frond.scale.set(1.35, 0.16, 0.42); frond.position.set(0.65 + Math.cos(a) * 0.8, 2.48, Math.sin(a) * 0.8);
    frond.rotation.y = -a; frond.rotation.z = -0.28; g.add(frond);
  }
  for (let c = 0; c < 3; c++) {
    const a = (c / 3) * Math.PI * 2;
    const coco = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 10), cocoMat);
    coco.position.set(0.65 + Math.cos(a) * 0.22, 2.38, Math.sin(a) * 0.22); g.add(coco);
  }
  g.position.set(x, -0.05, z); g.rotation.y = rotY; worldGroup.add(g);
}

// =========================================================================
// 12 LINGKUNGAN ARENA 3D (DIORAMA TEMATIK LEBIH HIDUP & BERTEKSTUR)
// =========================================================================
function createHokageFaceStoneTexture(index) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, '#c8b69e'); g.addColorStop(1, '#8c7862');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);

  ctx.fillStyle = '#6b5a47'; ctx.fillRect(58, 52, 12, 30);
  ctx.fillStyle = '#524334'; ctx.fillRect(46, 94, 36, 5);
  ctx.fillStyle = '#47392b'; ctx.fillRect(28, 48, 26, 6); ctx.fillRect(74, 48, 26, 6);
  ctx.fillStyle = '#382c21'; ctx.fillRect(32, 58, 18, 9); ctx.fillRect(78, 58, 18, 9);
  ctx.fillStyle = '#d6c7b2'; ctx.fillRect(36, 60, 10, 4); ctx.fillRect(82, 60, 10, 4);

  if (index === 0) {
    ctx.fillStyle = '#7c6a56'; ctx.fillRect(0, 14, 128, 24);
    ctx.strokeStyle = '#47392b'; ctx.lineWidth = 4; ctx.strokeRect(36, 18, 56, 16);
  } else if (index === 1) {
    ctx.fillStyle = '#7c6a56';
    ctx.fillRect(0, 16, 128, 22); ctx.fillRect(0, 38, 18, 72); ctx.fillRect(110, 38, 18, 72);
    ctx.fillStyle = '#524334'; ctx.fillRect(26, 74, 14, 5); ctx.fillRect(88, 74, 14, 5);
  } else if (index === 2) {
    ctx.fillStyle = '#5c4b3a';
    ctx.beginPath(); ctx.moveTo(46, 104); ctx.lineTo(82, 104); ctx.lineTo(64, 126); ctx.closePath(); ctx.fill();
  } else if (index === 3) {
    ctx.fillStyle = '#9e8b74';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(54, 0); ctx.lineTo(28, 46); ctx.lineTo(0, 42); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(128, 0); ctx.lineTo(74, 0); ctx.lineTo(100, 46); ctx.lineTo(128, 42); ctx.closePath(); ctx.fill();
  } else if (index === 4) {
    ctx.fillStyle = '#47392b';
    ctx.beginPath(); ctx.moveTo(64, 24); ctx.lineTo(72, 34); ctx.lineTo(64, 44); ctx.lineTo(56, 34); ctx.closePath(); ctx.fill();
  } else if (index === 5) {
    ctx.fillStyle = '#7c6a56'; ctx.fillRect(0, 16, 128, 22);
    ctx.fillStyle = '#635342'; ctx.fillRect(0, 74, 128, 54);
    ctx.strokeStyle = '#47392b'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(34, 46); ctx.lineTo(42, 74); ctx.stroke();
  } else if (index === 6) {
    ctx.fillStyle = '#7c6a56'; ctx.fillRect(0, 16, 128, 22);
    ctx.strokeStyle = '#47392b'; ctx.lineWidth = 3;
    [72, 80, 88].forEach(y => {
      ctx.beginPath(); ctx.moveTo(16, y); ctx.lineTo(38, y + 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(112, y); ctx.lineTo(90, y + 2); ctx.stroke();
    });
  }
  return new THREE.CanvasTexture(c);
}

function createFireKanjiTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f8fafc'; ctx.beginPath(); ctx.arc(64, 64, 60, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#991b1b'; ctx.lineWidth = 10; ctx.stroke();
  ctx.fillStyle = '#7f1d1d'; ctx.font = 'bold 74px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('火', 64, 68);
  return new THREE.CanvasTexture(c);
}

function buildEnvironment(theme) {
  clearGroup(worldGroup);
  floatingObjects = []; orbitObjects = []; ambientParticles = []; dragonsList = [];

  const isCrystalIsland = theme.id === 'salju';
  const islandTopMat = new THREE.MeshStandardMaterial({
    map: createIslandTopTexture(theme),
    roughness: isCrystalIsland ? 0.25 : 0.62
  });
  const islandSideMat = new THREE.MeshStandardMaterial({
    color: theme.islandHex,
    roughness: 0.65
  });
  const island = new THREE.Mesh(
    new THREE.CylinderGeometry(17.5, 15.6, 1.4, isCrystalIsland ? 10 : 48),
    [islandSideMat, islandTopMat, islandSideMat]
  );
  island.position.y = -0.75; island.receiveShadow = true;
  worldGroup.add(island);

  // Bingkai tepi diorama
  const rimTorus = new THREE.Mesh(
    new THREE.TorusGeometry(17.45, 0.24, 10, isCrystalIsland ? 10 : 48),
    new THREE.MeshStandardMaterial({ color: theme.frameHex, roughness: 0.35, metalness: 0.15 })
  );
  rimTorus.rotation.x = Math.PI / 2;
  rimTorus.position.y = -0.08;
  worldGroup.add(rimTorus);

  const dirt = new THREE.Mesh(
    new THREE.CylinderGeometry(15.5, 11.4, 2.0, isCrystalIsland ? 10 : 36),
    new THREE.MeshStandardMaterial({ color: theme.dirtHex, roughness: 0.72 })
  );
  dirt.position.y = -2.4; worldGroup.add(dirt);

  const spots = [[-11.8,-10.8],[11.6,-10.6],[-14.4,-2.5],[14.2,-3.5],[-11.2,10.8],[4.5,-14.2],[-4.8,-14.2],[-14.2,4.8]];

  if (theme.id === 'bikinibottom') {
    const signG = new THREE.Group();
    const poleMat = new THREE.MeshStandardMaterial({ color: 0xd6c79c, roughness: 0.7 });
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 4.6, 12), poleMat); pole.position.y = 2.3;
    const buoy = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.34, 16, 32), new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.35 }));
    buoy.position.y = 3.55;
    const signTexC = document.createElement('canvas'); signTexC.width = 256; signTexC.height = 128;
    const sCtx = signTexC.getContext('2d');
    sCtx.fillStyle = '#f97316'; sCtx.fillRect(0, 0, 256, 128);
    sCtx.strokeStyle = '#ffffff'; sCtx.lineWidth = 8; sCtx.strokeRect(4, 4, 248, 120);
    sCtx.fillStyle = '#0f172a'; sCtx.font = 'bold 42px sans-serif'; sCtx.textAlign = 'center'; sCtx.fillText('BIKINI', 128, 54); sCtx.fillText('BOTTOM', 128, 102);
    const plaque = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.95, 0.14), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(signTexC) }));
    plaque.position.set(0, 3.55, 0.35);
    signG.add(pole, buoy, plaque);
    signG.position.set(11.6, -0.05, 10.6); signG.rotation.y = -0.65; signG.rotation.z = -0.14;
    worldGroup.add(signG);

    const pineapple = new THREE.Group();
    const pBody = new THREE.Mesh(new THREE.SphereGeometry(1.65, 22, 22), new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45 }));
    pBody.scale.set(0.95, 1.38, 0.95); pBody.position.y = 2.05; pBody.castShadow = true;
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.5 });
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * Math.PI * 2;
      const lf = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.85, 8), leafMat);
      lf.position.set(Math.cos(a) * 0.55, 4.45, Math.sin(a) * 0.55); lf.rotation.z = -Math.cos(a) * 0.5; lf.rotation.x = Math.sin(a) * 0.5;
      pineapple.add(lf);
    }
    const pDoor = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.25, 16), new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.5 }));
    pDoor.rotation.x = Math.PI / 2; pDoor.position.set(0, 0.9, 1.52);
    pineapple.add(pBody, pDoor);
    pineapple.position.set(4.8, -0.05, -14.2); worldGroup.add(pineapple);

    const moai = new THREE.Group();
    const mMat = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.7 });
    const mHead = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.35, 3.8, 16), mMat); mHead.position.y = 1.9; mHead.castShadow = true;
    const mNose = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.35, 0.65), mMat); mNose.position.set(0, 2.0, 1.2);
    const mBrow = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.35, 0.55), mMat); mBrow.position.set(0, 2.75, 1.05);
    moai.add(mHead, mNose, mBrow); moai.position.set(0, -0.05, -14.5); worldGroup.add(moai);

    const pRock = new THREE.Mesh(new THREE.SphereGeometry(1.65, 18, 14, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.85 }));
    pRock.position.set(-4.8, -0.05, -14.2); worldGroup.add(pRock);

    const metalCols = [0x94a3b8, 0x60a5fa, 0x818cf8, 0xc084fc];
    [[-12.2,-10.2,2.6],[11.8,-10.2,3.1],[-14.2,-2.2,2.4],[14.0,-3.2,2.8],[-11.6,10.2,2.5]].forEach(([mx, mz, mh], idx) => {
      const mhG = new THREE.Group();
      const mMat = new THREE.MeshStandardMaterial({ color: metalCols[idx % metalCols.length], metalness: 0.55, roughness: 0.32 });
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.85, mh, 16), mMat); cyl.position.y = mh / 2; cyl.castShadow = true;
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 1.25, 12), mMat); pipe.position.set(0.35, mh + 0.45, 0); pipe.rotation.z = -0.35;
      const win = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.08, 8, 16), new THREE.MeshBasicMaterial({ color: 0x38bdf8 })); win.position.set(0, mh * 0.58, 0.92);
      mhG.add(cyl, pipe, win); mhG.position.set(mx, -0.05, mz); mhG.lookAt(0, 0, 0);
      worldGroup.add(mhG);
    });

    const lh = new THREE.Group();
    for (let s = 0; s < 4; s++) {
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.65 - s * 0.08, 0.73 - s * 0.08, 0.95, 16), new THREE.MeshStandardMaterial({ color: s % 2 === 0 ? 0xef4444 : 0xffffff }));
      seg.position.y = 0.48 + s * 0.95; lh.add(seg);
    }
    const lhTop = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 12), new THREE.MeshBasicMaterial({ color: 0xfef08a })); lhTop.position.y = 4.1;
    lh.add(lhTop); lh.position.set(-9.4, -0.05, -12.6); worldGroup.add(lh);

    const anchor = new THREE.Group(), ancMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.35 });
    const shank = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 4.8, 12), ancMat); shank.position.y = 2.4;
    const cross = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 2.2, 12), ancMat); cross.rotation.z = Math.PI / 2; cross.position.y = 3.9;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.10, 10, 20), ancMat); ring.position.y = 5.0;
    anchor.add(shank, cross, ring); anchor.position.set(9.4, -0.05, -12.4); anchor.rotation.z = 0.22; worldGroup.add(anchor);

    const purpleRockMat = new THREE.MeshStandardMaterial({ color: 0x6d28d9, roughness: 0.8 });
    const redCoralMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.45 });
    const kelpMat = new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.55 });
    [[-14.0, 5.2], [-14.2, -7.2], [14.2, -7.8], [-6.8, 13.6]].forEach(([rx, rz], idx) => {
      const mound = new THREE.Mesh(new THREE.SphereGeometry(1.75, 14, 12), purpleRockMat);
      mound.scale.set(1.2, 0.55, 1.1); mound.position.set(rx, 0.25, rz); worldGroup.add(mound);
      const coral = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.32, 3.2, 10), idx % 2 === 0 ? redCoralMat : kelpMat);
      coral.position.set(rx, 1.8, rz); coral.rotation.z = idx % 2 === 0 ? 0.22 : -0.18; worldGroup.add(coral);
    });

    const flowerCols = [0xf472b6, 0x38bdf8, 0xa3e635, 0xfacc15, 0xc084fc];
    for (let i = 0; i < 7; i++) {
      const fc = new THREE.Group(), fMat = new THREE.MeshBasicMaterial({ color: flowerCols[i % flowerCols.length], transparent: true, opacity: 0.65 });
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2;
        const pet = new THREE.Mesh(new THREE.SphereGeometry(0.95, 10, 10), fMat);
        pet.scale.set(1, 1, 0.28); pet.position.set(Math.cos(a) * 1.15, Math.sin(a) * 1.15, 0); fc.add(pet);
      }
      fc.position.set((i - 3) * 8.5, 12.6 + (i % 3) * 1.5, -18 - (i % 2) * 4);
      fc.userData = { speed: 0.30 + (i % 3) * 0.14 };
      worldGroup.add(fc); floatingObjects.push(fc);
    }

    const jfMat = new THREE.MeshStandardMaterial({ color: 0xf472b6, emissive: 0xdb2777, emissiveIntensity: 0.3, roughness: 0.25 });
    for (let i = 0; i < 5; i++) {
      const jf = new THREE.Group();
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.45, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), jfMat);
      jf.add(dome);
      for (let t = -1; t <= 1; t++) {
        const tent = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.02, 0.72, 6), jfMat);
        tent.position.set(t * 0.16, -0.35, 0); jf.add(tent);
      }
      jf.userData = { radius: 13.8 + (i % 3) * 1.1, height: 2.8 + i * 0.85, speed: 0.42 + i * 0.08, angle: i * 1.25, bobAmp: 0.48 };
      worldGroup.add(jf); orbitObjects.push(jf);
    }
    addAmbientParticleField('bubbles', 240, 0xe0f2fe, 0.28);
  } else if (theme.id === 'konoha') {
    const rockMat = new THREE.MeshStandardMaterial({ color: 0xa69076, roughness: 0.92 });
    const rockDarkMat = new THREE.MeshStandardMaterial({ color: 0x7c6954, roughness: 0.95 });
    const forestMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.78 });
    const forestLightMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.75 });
    const cliff = new THREE.Group();

    const mainWall = new THREE.Mesh(new THREE.BoxGeometry(22.5, 7.6, 4.2), rockMat);
    mainWall.position.set(0, 3.8, 0); mainWall.castShadow = true;
    cliff.add(mainWall);

    for (let i = -10; i <= 10; i += 1.6) {
      const h = 6.8 + Math.abs(Math.sin(i * 0.7)) * 1.6;
      const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.35, h, 6), i % 2 === 0 ? rockMat : rockDarkMat);
      ridge.position.set(i, h / 2, 1.6 + Math.sin(i) * 0.35);
      cliff.add(ridge);
      const topBush = new THREE.Mesh(new THREE.SphereGeometry(1.15, 10, 10), i % 2 === 0 ? forestMat : forestLightMat);
      topBush.scale.set(1.2, 0.65, 1.0); topBush.position.set(i, h + 0.25, 0.6);
      cliff.add(topBush);
    }

    const hokageSpecs = [
      { x: -8.6, y: 4.5, spikes: 0, longHair: true },
      { x: -5.8, y: 4.2, spikes: 5, longHair: false },
      { x: -3.0, y: 5.1, spikes: 6, longHair: false },
      { x:  0.0, y: 3.1, spikes: 6, longHair: false },
      { x:  3.0, y: 5.0, spikes: 0, longHair: true },
      { x:  5.8, y: 4.3, spikes: 6, longHair: false },
      { x:  8.6, y: 4.6, spikes: 7, longHair: false }
    ];

    hokageSpecs.forEach((hk, idx) => {
      const faceG = new THREE.Group();
      const faceTex = createHokageFaceStoneTexture(idx);
      const faceSideMat = rockMat;
      const faceFrontMat = new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.85 });
      const head = new THREE.Mesh(
        new THREE.BoxGeometry(2.05, 2.55, 1.15),
        [faceSideMat, faceSideMat, faceSideMat, faceSideMat, faceFrontMat, faceSideMat]
      );
      head.castShadow = true;
      faceG.add(head);

      if (hk.longHair) {
        [-1.12, 1.12].forEach(sx => {
          const sideHair = new THREE.Mesh(new THREE.BoxGeometry(0.42, 2.85, 0.95), rockDarkMat);
          sideHair.position.set(sx, -0.1, -0.05); faceG.add(sideHair);
        });
        const topHair = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.65, 1.25), rockDarkMat);
        topHair.position.set(0, 1.45, -0.05); faceG.add(topHair);
      } else {
        for (let s = 0; s < hk.spikes; s++) {
          const sp = new THREE.Mesh(new THREE.ConeGeometry(0.36, 1.15, 6), rockMat);
          const frac = (s / (hk.spikes - 1)) - 0.5;
          sp.position.set(frac * 2.1, 1.55 + (1 - Math.abs(frac)) * 0.35, 0.05);
          sp.rotation.z = -frac * 0.75 + (idx === 5 ? 0.35 : 0);
          faceG.add(sp);
        }
      }
      faceG.position.set(hk.x, hk.y, 2.35);
      cliff.add(faceG);
    });

    const miniWallMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.7 });
    const miniRoofMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.55 });
    [[-4.4, 1.0, 2.7], [3.2, 1.5, 2.7], [7.8, 1.0, 2.7]].forEach(([mx, my, mz]) => {
      const mh = new THREE.Group();
      mh.add(
        new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.75, 0.75), miniWallMat),
        (() => { const r = new THREE.Mesh(new THREE.ConeGeometry(0.75, 0.45, 4), miniRoofMat); r.rotation.y = Math.PI / 4; r.position.y = 0.58; return r; })()
      );
      mh.position.set(mx, my, mz); cliff.add(mh);
    });

    cliff.position.set(0, -0.05, -16.8);
    worldGroup.add(cliff);

    const mansion = new THREE.Group();
    const redWall = new THREE.MeshStandardMaterial({ color: 0xc83e54, roughness: 0.45 });
    const yellowRoof = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.42 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });

    const t1 = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.65, 1.45, 24), redWall); t1.position.y = 0.72; t1.castShadow = true;
    const r1 = new THREE.Mesh(new THREE.CylinderGeometry(2.25, 2.85, 0.55, 24), yellowRoof); r1.position.y = 1.65;
    const t2 = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 2.05, 1.15, 24), redWall); t2.position.y = 2.45;
    const r2 = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 2.25, 0.50, 24), yellowRoof); r2.position.y = 3.22;
    const t3 = new THREE.Mesh(new THREE.CylinderGeometry(1.30, 1.45, 0.95, 24), redWall); t3.position.y = 3.90;
    mansion.add(t1, r1, t2, r2, t3);

    [-2.8, 2.8].forEach(wx => {
      const wing = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.25, 1.65, 18), redWall); wing.position.set(wx, 0.82, -0.35);
      const wTop = new THREE.Mesh(new THREE.SphereGeometry(0.95, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), forestMat); wTop.position.set(wx, 1.65, -0.35);
      mansion.add(wing, wTop);
    });

    for (let f = -2; f <= 2; f++) {
      const fin = new THREE.Mesh(new THREE.ConeGeometry(0.16, f === 0 ? 1.15 : 0.78, 8), whiteMat);
      fin.position.set(f * 0.42, 4.75, 0.2); mansion.add(fin);
    }
    const kanjiDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.56, 0.56, 0.14, 24),
      [redWall, new THREE.MeshBasicMaterial({ map: createFireKanjiTexture() }), redWall]
    );
    kanjiDisc.rotation.x = Math.PI / 2; kanjiDisc.position.set(0, 3.88, 1.42);
    mansion.add(kanjiDisc);

    mansion.position.set(0, -0.05, -13.1);
    worldGroup.add(mansion);

    [[-6.5,-13.4],[-4.6,-13.6],[4.6,-13.6],[6.5,-13.4],[-9.2,-12.5],[9.2,-12.5]].forEach(([bx, bz], i) => {
      const bush = new THREE.Mesh(new THREE.SphereGeometry(1.55 + (i % 2) * 0.35, 14, 14), i % 2 === 0 ? forestMat : forestLightMat);
      bush.scale.set(1.2, 0.85, 1.1); bush.position.set(bx, 0.85, bz); worldGroup.add(bush);
    });

    const wallCream = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.7 });
    const greenRoof = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.5 });
    const tankMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.45, roughness: 0.3 });
    [
      [-12.8, -8.5, yellowRoof, 0.5],
      [12.8, -8.5, yellowRoof, -0.5],
      [-13.8, -1.5, greenRoof, 1.2],
      [13.8, -2.5, yellowRoof, -1.2]
    ].forEach(([hx, hz, rMat, ry]) => {
      const house = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(3.0, 2.0, 2.2), wallCream); body.position.y = 1.0; body.castShadow = true;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(2.5, 1.15, 4), rMat); roof.rotation.y = Math.PI / 4; roof.position.y = 2.55;
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.25, 16), tankMat); tank.position.set(1.85, 0.62, 0.4);
      house.add(body, roof, tank); house.position.set(hx, -0.05, hz); house.rotation.y = ry;
      worldGroup.add(house);
    });

    const sakuraMat = new THREE.MeshStandardMaterial({ color: 0xf9a8d4, roughness: 0.65 });
    const sakuraDeepMat = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.65 });
    const pineMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.75 });
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
    const trunkGeo = new THREE.CylinderGeometry(0.20, 0.32, 1.55, 8);
    const crownGeo = new THREE.SphereGeometry(1.18, 12, 12);
    const pineGeo1 = new THREE.ConeGeometry(1.15, 2.0, 8);
    const pineGeo2 = new THREE.ConeGeometry(0.85, 1.55, 8);

    function placeKonohaTree(x, z, type, sc = 1.0) {
      if (z > 4.5) return;
      if (x > 10.2 && z > 1.5) return;
      if (isNearPathXZ(x, z, 2.75)) return;

      const tree = new THREE.Group();
      const tr = new THREE.Mesh(trunkGeo, trunkMat); tr.position.y = 0.75; tr.castShadow = true;
      tree.add(tr);

      if (type === 'pine') {
        const p1 = new THREE.Mesh(pineGeo1, pineMat); p1.position.y = 1.95; p1.castShadow = true;
        const p2 = new THREE.Mesh(pineGeo2, forestMat); p2.position.y = 3.05;
        tree.add(p1, p2);
      } else {
        const mat1 = type === 'sakura' ? sakuraMat : (type === 'sakura2' ? sakuraDeepMat : forestLightMat);
        const mat2 = type === 'sakura' ? sakuraDeepMat : forestMat;
        const c1 = new THREE.Mesh(crownGeo, mat1); c1.position.y = 2.25; c1.castShadow = true;
        const c2 = new THREE.Mesh(crownGeo, mat2); c2.scale.setScalar(0.70); c2.position.set(0.62, 2.0, 0.36);
        tree.add(c1, c2);
      }
      tree.position.set(x, -0.05, z);
      tree.scale.setScalar(sc);
      tree.rotation.y = (x * 1.3 + z) % 6.28;
      worldGroup.add(tree);
    }

    [
      [-15.6,  2.8, 'sakura',  0.88], [ 15.6,  0.5, 'sakura2', 0.85],
      [-15.8, -1.8, 'pine',    0.92], [ 15.8, -4.6, 'pine',    0.92],
      [-15.2, -6.2, 'green',   0.86], [ 15.2, -7.8, 'sakura',  0.90],
      [-13.8, -10.4,'sakura2', 0.94], [ 13.8, -10.4,'green',   0.88],
      [-11.2, -12.6,'pine',    1.02], [ 11.2, -12.6,'pine',    1.02],
      [ -8.2, -14.0,'sakura',  0.96], [  8.2, -14.0,'sakura2', 0.96]
    ].forEach(([tx, tz, tp, sc]) => placeKonohaTree(tx, tz, tp, sc));

    addClouds(0xffffff);
    addAmbientParticleField('sakura', 260, 0xfbcfe8, 0.28);
  } else if (theme.id === 'balap') {
    const grassRing = new THREE.Mesh(new THREE.RingGeometry(12.6, 13.8, 48), new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.75, side: THREE.DoubleSide }));
    grassRing.rotation.x = -Math.PI / 2; grassRing.position.y = -0.03;
    const kerbOuter = new THREE.Mesh(new THREE.RingGeometry(16.3, 17.0, 48), new THREE.MeshStandardMaterial({ map: createKerbTexture(28), roughness: 0.4, side: THREE.DoubleSide }));
    kerbOuter.rotation.x = -Math.PI / 2; kerbOuter.position.y = -0.01;
    worldGroup.add(grassRing, kerbOuter);

    const standMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.3 });
    const crowdColors = [0xef4444, 0x3b82f6, 0xfacc15, 0x22c55e, 0xf472b6, 0xffffff];
    [[-14.2, 0.2, Math.PI / 2], [0, -14.2, 0]].forEach(([gx, gz, ry]) => {
      const stand = new THREE.Group();
      for (let step = 0; step < 3; step++) {
        const tier = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.45, 0.75), standMat);
        tier.position.set(0, 0.22 + step * 0.42, -step * 0.65); stand.add(tier);
        for (let p = -2.4; p <= 2.4; p += 0.68) {
          const fan = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), new THREE.MeshStandardMaterial({ color: crowdColors[Math.floor(Math.random() * crowdColors.length)] }));
          fan.position.set(p, 0.56 + step * 0.42, -step * 0.65); stand.add(fan);
        }
      }
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(6.3, 0.18, 2.3), roofMat); canopy.position.set(0, 2.65, -0.7); canopy.rotation.x = 0.14;
      stand.add(canopy); stand.position.set(gx, -0.02, gz); stand.rotation.y = ry; worldGroup.add(stand);
    });
    addClouds(0xffffff);
  } else if (theme.id === 'kota') {
    const neonRing = new THREE.Mesh(new THREE.RingGeometry(13.6, 13.85, 48), new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide }));
    neonRing.rotation.x = -Math.PI / 2; neonRing.position.y = -0.01; worldGroup.add(neonRing);
    const starGeo = new THREE.BufferGeometry(), sv = [];
    for (let i = 0; i < 240; i++) sv.push((Math.random()-0.5)*105, 11+Math.random()*32, (Math.random()-0.5)*105);
    starGeo.setAttribute('position', new THREE.Float32BufferAttribute(sv, 3));
    worldGroup.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xe0f2fe, size: 0.28 })));

    const tower = new THREE.Group();
    const tBase = new THREE.Mesh(new THREE.BoxGeometry(3.0, 6.8, 2.4), new THREE.MeshStandardMaterial({ map: createBuildingWindowTexture('#1e3a8a', '#38bdf8'), roughness: 0.22, metalness: 0.55 }));
    tBase.position.y = 3.4;
    const tBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.45, 16, 16), new THREE.MeshBasicMaterial({ color: 0x38bdf8 })); tBeacon.position.set(0, 7.2, 0);
    tower.add(tBase, tBeacon); tower.position.set(0, -0.05, -14.2); worldGroup.add(tower);

    [[-12.2,-10.4,2.3,5.2,'#1e293b','#fef08a'],[-14.2,-3.5,2.2,4.0,'#334155','#38bdf8'],[-13.8,4.2,2.2,4.6,'#1e293b','#facc15'],[12.2,-10.4,2.3,5.6,'#1e293b','#38bdf8'],[14.2,-3.2,2.2,4.2,'#334155','#fef08a'],[-6.5,-13.8,2.2,4.4,'#1e293b','#f472b6'],[6.5,-13.8,2.2,4.8,'#0f172a','#38bdf8']].forEach(([bx,bz,bw,bh,col,lit]) => {
      const bld = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bw), new THREE.MeshStandardMaterial({ map: createBuildingWindowTexture(col, lit), roughness: 0.3, metalness: 0.4 }));
      bld.position.set(bx, bh/2 - 0.05, bz); worldGroup.add(bld);
    });
    for (let i = 0; i < 3; i++) {
      const drone = new THREE.Group();
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.45, 16, 16), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.7 })); body.scale.set(1.2, 0.55, 1.5);
      const glow = new THREE.Mesh(new THREE.TorusGeometry(0.50, 0.06, 8, 20), new THREE.MeshBasicMaterial({ color: i === 0 ? 0x38bdf8 : (i === 1 ? 0xef4444 : 0xfacc15) })); glow.rotation.x = Math.PI / 2;
      drone.add(body, glow); drone.userData = { radius: 13.8 + i * 1.1, height: 5.5 + i * 1.2, speed: 0.42 + i * 0.14, angle: i * 2.1, bobAmp: 0.35 };
      worldGroup.add(drone); orbitObjects.push(drone);
    }
  } else if (theme.id === 'laut') {
    const seaRing = new THREE.Mesh(new THREE.RingGeometry(12.6, 17.2, 48), new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.2, transparent: true, opacity: 0.78, side: THREE.DoubleSide }));
    seaRing.rotation.x = -Math.PI / 2; seaRing.position.y = -0.02; worldGroup.add(seaRing);
    const waveRing = new THREE.Mesh(new THREE.RingGeometry(17.5, 24.0, 48), new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.25, transparent: true, opacity: 0.62, side: THREE.DoubleSide }));
    waveRing.rotation.x = -Math.PI / 2; waveRing.position.y = -0.14; worldGroup.add(waveRing);

    const coralColors = [0xf43f5e, 0xf97316, 0xa855f7, 0x10b981, 0xfacc15];
    const extraCoralSpots = [
      ...spots,
      [7.8, 12.6], [-7.8, 12.6], [13.5, 5.2], [-13.2, -7.8], [13.2, -8.2],
      [0, -14.8], [9.8, 9.8], [-9.8, 9.8]
    ];
    extraCoralSpots.forEach(([cx, cz], idx) => {
      if (isNearPathXZ(cx, cz, 1.45)) return;
      const coral = new THREE.Group(), cMat = new THREE.MeshStandardMaterial({ color: coralColors[idx % coralColors.length], roughness: 0.45 });
      for (let b = 0; b < 5; b++) {
        const br = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.26, 1.8 + (b % 3) * 0.65, 10), cMat);
        br.position.set((b - 2) * 0.24, 0.9, (b % 2 - 0.5) * 0.28); br.rotation.z = (b - 2) * 0.22; coral.add(br);
      }
      coral.position.set(cx, -0.05, cz); worldGroup.add(coral);
    });

    // Pilar Atlantis & Kerang Mutiara di pinggir diorama
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x99f6e4, roughness: 0.4, metalness: 0.15 });
    [[-13.5, -9.5, 4.2], [13.5, -9.5, 4.6], [-14.2, 6.5, 3.4], [13.8, 6.2, 3.6]].forEach(([px, pz, ph]) => {
      const col = new THREE.Group();
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, ph, 12), pillarMat); shaft.position.y = ph / 2;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.35, 1.25), pillarMat); cap.position.y = ph;
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 12), new THREE.MeshBasicMaterial({ color: 0xfef08a })); orb.position.y = ph + 0.5;
      col.add(shaft, cap, orb); col.position.set(px, -0.05, pz); worldGroup.add(col);
    });

    // Kerang mutiara raksasa di utara
    const clam = new THREE.Group();
    const shellMat = new THREE.MeshStandardMaterial({ color: 0xf9a8d4, roughness: 0.35 });
    const botShell = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.2, 0.35, 18), shellMat); botShell.position.y = 0.2;
    const topShell = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.2, 0.35, 18), shellMat); topShell.position.set(0, 1.25, -0.65); topShell.rotation.x = 0.72;
    const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.52, 18, 18), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xbae6fd, emissiveIntensity: 0.45, roughness: 0.1 })); pearl.position.set(0, 0.72, 0.1);
    clam.add(botShell, topShell, pearl); clam.position.set(0, -0.05, -14.2); worldGroup.add(clam);

    const fishCols = [0xf97316, 0xfacc15, 0xf43f5e, 0x38bdf8, 0x4ade80, 0xe879f9];
    for (let i = 0; i < 6; i++) {
      const fish = new THREE.Group(), fMat = new THREE.MeshStandardMaterial({ color: fishCols[i], roughness: 0.3 });
      const fBody = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 14), fMat); fBody.scale.set(0.6, 0.9, 1.6);
      const fTail = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.52, 8), fMat); fTail.rotation.x = Math.PI / 2; fTail.position.z = -0.68;
      fish.add(fBody, fTail); fish.userData = { radius: 13.0 + (i % 3) * 1.2, height: 2.2 + i * 0.65, speed: 0.45 + i * 0.08, angle: i * 1.05, bobAmp: 0.38 };
      worldGroup.add(fish); orbitObjects.push(fish);
    }
    addAmbientParticleField('bubbles', 240, 0xe0f2fe, 0.30);
  } else if (theme.id === 'pantai') {
    const ocean = new THREE.Mesh(new THREE.RingGeometry(13.2, 26.0, 48), new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.2, side: THREE.DoubleSide }));
    ocean.rotation.x = -Math.PI / 2; ocean.position.y = -0.25; worldGroup.add(ocean);
    const foamRing = new THREE.Mesh(new THREE.RingGeometry(17.2, 18.2, 48), new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.55, side: THREE.DoubleSide }));
    foamRing.rotation.x = -Math.PI / 2; foamRing.position.y = -0.22; worldGroup.add(foamRing);
    [[-12.2,-10.5,0.4],[12.0,-10.2,2.5],[-11.8,10.6,-0.8],[13.5,-3.0,3.1],[-14.0,1.2,0.1]].forEach(([px,pz,ry]) => addPalmTree(px, pz, ry));
    const ship = new THREE.Group(), hullMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.6 });
    const hull = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.7, 2.8), hullMat); hull.position.y = 0.35;
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 3.0, 10), hullMat); mast.position.y = 1.7;
    const sail = new THREE.Mesh(new THREE.PlaneGeometry(1.85, 1.55), new THREE.MeshStandardMaterial({ color: 0xffffff, side: THREE.DoubleSide })); sail.position.set(0, 1.95, 0.14);
    ship.add(hull, mast, sail); ship.userData = { radius: 17.6, height: -0.15, speed: 0.24, angle: 0.8, bobAmp: 0.15 };
    worldGroup.add(ship); orbitObjects.push(ship); addClouds(0xffffff);
  } else if (theme.id === 'purba') {
    const volcano = new THREE.Group();
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 4.2, 5.8, 14), new THREE.MeshStandardMaterial({ color: 0x44403c, roughness: 0.9 })); cone.position.y = 2.9;
    const lavaPool = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 0.2, 16), new THREE.MeshBasicMaterial({ color: 0xf97316 })); lavaPool.position.y = 5.75;
    volcano.add(cone, lavaPool); volcano.position.set(0, -0.05, -14.8); worldGroup.add(volcano);
    [[-12.4,-10.6],[12.4,-10.6],[-14.2,1.8],[13.8,-3.5],[-11.4,10.6]].forEach(([tx,tz], idx) => addPalmTree(tx, tz, idx * 1.1));
    addAmbientParticleField('fireflies', 180, 0xd9f99d, 0.28);
  } else if (theme.id === 'naga') {
    const lavaRing = new THREE.Mesh(new THREE.RingGeometry(12.8, 17.0, 48), new THREE.MeshBasicMaterial({ map: createLavaTexture(), side: THREE.DoubleSide }));
    lavaRing.rotation.x = -Math.PI / 2; lavaRing.position.y = -0.02; worldGroup.add(lavaRing);
    const dragonColors = [0xdc2626, 0xea580c, 0x9333ea, 0x16a34a];
    [[-12.6,-11.6],[12.6,-11.6],[-12.4,11.2],[12.4,-2.5]].forEach(([dx, dz], idx) => {
      const dGroup = new THREE.Group(), scaleMat = new THREE.MeshStandardMaterial({ color: dragonColors[idx], roughness: 0.32 });
      const rock = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.65, 1.3, 7), new THREE.MeshStandardMaterial({ color: 0x1c1917 })); rock.position.y = 0.65;
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.75, 18, 18), scaleMat); body.position.set(0, 1.85, 0);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 18, 18), scaleMat); head.position.set(0, 3.15, 0.52);
      const wingL = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 0.85), scaleMat); wingL.position.set(-1.1, 2.35, -0.15);
      const wingR = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 0.85), scaleMat); wingR.position.set(1.1, 2.35, -0.15);
      const mouthRef = new THREE.Object3D(); mouthRef.position.set(0, 3.0, 1.38);
      dGroup.add(rock, body, head, wingL, wingR, mouthRef); dGroup.position.set(dx, -0.05, dz); dGroup.lookAt(0, 1.4, 0);
      dGroup.userData = { wingL, wingR, mouthRef, fireTimer: idx * 1.2, breathDuration: 0 };
      worldGroup.add(dGroup); dragonsList.push(dGroup);
    });
    addAmbientParticleField('embers', 190, 0xf97316, 0.26);
  } else if (theme.id === 'taman') {
    const pond = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 2.8, 0.08, 28), new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.15 }));
    pond.position.set(0, -0.02, -14.0); worldGroup.add(pond);
    spots.forEach(([tx, tz], idx) => {
      const tree = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 1.25, 12), new THREE.MeshStandardMaterial({ color: 0x78350f })); trunk.position.y = 0.62;
      const c1 = new THREE.Mesh(new THREE.SphereGeometry(1.1, 16, 16), new THREE.MeshStandardMaterial({ color: idx % 2 === 0 ? 0x16a34a : 0x22c55e })); c1.position.y = 1.85;
      tree.add(trunk, c1); tree.position.set(tx, -0.05, tz); worldGroup.add(tree);
    });
    addClouds(0xffffff);
  } else if (theme.id === 'permen') {
    const lolliColors = [0xf43f5e, 0x38bdf8, 0xa855f7, 0xfacc15, 0x34d399];
    spots.forEach(([tx, tz], idx) => {
      const lolli = new THREE.Group();
      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.3, 10), new THREE.MeshStandardMaterial({ color: 0xffffff })); stick.position.y = 1.15;
      const candy = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.35, 20), new THREE.MeshStandardMaterial({ color: lolliColors[idx % lolliColors.length], roughness: 0.22 })); candy.rotation.x = Math.PI / 2; candy.position.y = 2.5;
      lolli.add(stick, candy); lolli.position.set(tx, -0.05, tz); lolli.rotation.y = idx * 0.7; worldGroup.add(lolli);
    });
    addClouds(0xfff1f2);
  } else if (theme.id === 'salju') {
    const castle = new THREE.Group(), iceMat = new THREE.MeshStandardMaterial({ color: 0xbae6fd, roughness: 0.15, transparent: true, opacity: 0.9 });
    [[-1.8, 2.6], [0, 4.0], [1.8, 2.6]].forEach(([tx, th]) => {
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.7, th, 8), iceMat); t.position.set(tx, th / 2, 0);
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.74, 1.6, 8), new THREE.MeshStandardMaterial({ color: 0x38bdf8 })); sp.position.set(tx, th + 0.8, 0);
      castle.add(t, sp);
    });
    castle.position.set(0, -0.05, -14.2); worldGroup.add(castle);

    const crystalMat = new THREE.MeshStandardMaterial({ color: 0x7dd3fc, roughness: 0.18, metalness: 0.15 });
    [[-12.2, -10.5, 2.2], [12.0, -10.5, 2.5], [-13.5, 1.5, 1.8], [13.5, -2.5, 2.0]].forEach(([cx, cz, ch], idx) => {
      const crys = new THREE.Mesh(new THREE.OctahedronGeometry(0.75, 0), crystalMat);
      crys.scale.set(0.7, ch * 0.65, 0.7);
      crys.position.set(cx, ch * 0.45, cz);
      crys.rotation.z = (idx % 2 === 0 ? 1 : -1) * 0.18;
      worldGroup.add(crys);
    });

    addClouds(0xffffff); addAmbientParticleField('snow', 260, 0xffffff, 0.25);
  } else if (theme.id === 'angkasa') {
    const starGeo = new THREE.BufferGeometry(), starVerts = [];
    for (let i = 0; i < 450; i++) starVerts.push((Math.random()-0.5)*110, 4+Math.random()*40, (Math.random()-0.5)*110);
    starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starVerts, 3));
    worldGroup.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xfef08a, size: 0.32 })));
    const orbitRing = new THREE.Mesh(new THREE.RingGeometry(15.2, 15.45, 64), new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.45, side: THREE.DoubleSide }));
    orbitRing.rotation.x = -Math.PI / 2; orbitRing.position.y = -0.01; worldGroup.add(orbitRing);
    for (let u = 0; u < 2; u++) {
      const ufo = new THREE.Group();
      const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 1.0, 0.3, 22), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7 }));
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.50, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: u === 0 ? 0x22d3ee : 0xa3e635 })); dome.position.y = 0.14;
      ufo.add(saucer, dome); ufo.userData = { radius: 14.5 + u * 1.6, height: 5.5 + u * 1.4, speed: 0.48 - u * 0.15, angle: u * 3.1, bobAmp: 0.45 };
      worldGroup.add(ufo); orbitObjects.push(ufo);
    }
  }
}

// =========================================================================
// PAPAN 10x10 (KLASIK) & JALUR SOLID + PIJAKAN 1-100 RAPI (PETUALANGAN)
// =========================================================================
function createTileTexture(num, theme, modeShape = 'tile') {
  const canvas = document.createElement('canvas'); canvas.width = 256; canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const act = actionTiles[num];

  let bgColor = theme.tilePalette[(num - 1) % theme.tilePalette.length];
  if (num === 1) bgColor = '#22c55e';
  else if (num === 100) bgColor = '#facc15';
  else if (act && act.type === 'turbo') bgColor = '#0284c7';
  else if (act && act.type === 'trap') bgColor = '#9333ea';

  const isZone1Die = num >= 91 && num <= 99;
  const isDarkTile = ['angkasa', 'naga', 'purba', 'laut', 'balap', 'kota'].includes(theme.id) || !!act;
  const borderCol = num === 100 ? '#ffffff' : (isZone1Die ? '#facc15' : (act ? '#fef08a' : (isDarkTile ? 'rgba(255,255,255,0.85)' : '#ffffff')));

  if (modeShape === 'circle') {
    ctx.clearRect(0, 0, 256, 256);
    ctx.beginPath(); ctx.arc(128, 128, 120, 0, Math.PI * 2);
    ctx.fillStyle = bgColor; ctx.fill();
    ctx.lineWidth = isZone1Die ? 18 : 14; ctx.strokeStyle = borderCol; ctx.stroke();
  } else if (modeShape === 'square') {
    ctx.fillStyle = bgColor; ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = borderCol; ctx.lineWidth = isZone1Die ? 18 : 14; ctx.strokeRect(8, 8, 240, 240);
  } else {
    ctx.clearRect(0, 0, 256, 256);
    const r = 34, x = 14, y = 14, w = 228, h = 228;
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
    ctx.fillStyle = bgColor; ctx.fill();
    ctx.strokeStyle = borderCol; ctx.lineWidth = isZone1Die ? 16 : 12; ctx.stroke();
  }

  ctx.font = 'bold 104px Fredoka, Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = isDarkTile ? 'rgba(2,6,23,0.72)' : 'rgba(255,255,255,0.85)';
  ctx.fillText(String(num), 130, 118);
  ctx.fillStyle = num === 100 ? '#78350f' : (num === 1 ? '#052e16' : (act ? '#ffffff' : theme.tileText));
  ctx.fillText(String(num), 128, 112);

  ctx.font = 'bold 34px Nunito, sans-serif';
  if (num === 1) { ctx.fillStyle = '#052e16'; ctx.fillText('START', 128, 192); }
  else if (num === 100) { ctx.fillStyle = '#78350f'; ctx.fillText('FINISH!', 128, 192); }
  else if (act && act.type === 'turbo') { ctx.fillStyle = '#fef08a'; ctx.fillText(`⚡+${act.delta}`, 128, 192); }
  else if (act && act.type === 'trap') { ctx.fillStyle = '#fbcfe8'; ctx.fillText(`🌀${act.delta}`, 128, 192); }
  else if (LADDER_MAP[num]) {
    const ld = LADDER_MAP[num];
    ctx.fillText(ld.isMega ? '🌈🪜' : (ld.oneTime ? '💎🪜' : '🪜'), 128, 194);
  }
  else if (SNAKE_MAP[num]) { ctx.fillText(SNAKE_MAP[num].isBoss ? '👑🐍' : '🐍', 128, 194); }
  else if (isZone1Die) { ctx.font = 'bold 26px Nunito, sans-serif'; ctx.fillStyle = '#facc15'; ctx.fillText('1 DADU', 128, 190); }

  const tex = new THREE.CanvasTexture(canvas); tex.anisotropy = 4; return tex;
}

function createGateBannerTexture(text, bgHex, textHex = '#ffffff') {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bgHex; ctx.fillRect(0, 0, 256, 64);
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 6; ctx.strokeRect(3, 3, 250, 58);
  ctx.font = 'bold 30px Fredoka, Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = textHex; ctx.fillText(text, 128, 34);
  return new THREE.CanvasTexture(c);
}

function buildZoneGates() {
  clearGroup(gatesGroup);
  if (currentBoardMode === 'klasik') return;

  const milestones = [
    { tile: 25, label: 'ZONA 25', bg: '#0ea5e9', pole: 0x38bdf8 },
    { tile: 50, label: 'ZONA 50', bg: '#10b981', pole: 0x34d399 },
    { tile: 75, label: 'ZONA 75', bg: '#f59e0b', pole: 0xfacc15 },
    { tile: 91, label: '🎯 1 DADU!', bg: '#e11d48', pole: 0xf43f5e }
  ];

  milestones.forEach(m => {
    const p = getTilePosition(m.tile);
    const pNext = getTilePosition(Math.min(100, m.tile + 1));
    const gate = new THREE.Group();
    const pMat = new THREE.MeshStandardMaterial({ color: m.pole, roughness: 0.3, metalness: 0.25 });
    const pL = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.75, 10), pMat); pL.position.set(-0.86, 0.88, 0);
    const pR = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.75, 10), pMat); pR.position.set(0.86, 0.88, 0);
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(1.9, 0.42, 0.10),
      new THREE.MeshStandardMaterial({ map: createGateBannerTexture(m.label, m.bg), roughness: 0.3 })
    );
    sign.position.set(0, 1.78, 0);
    gate.add(pL, pR, sign);
    gate.position.copy(p);
    gate.lookAt(pNext.x, p.y, pNext.z);
    gatesGroup.add(gate);
  });
}

function buildBoard(theme) {
  clearGroup(boardGroup);
  if (tilePositions.length !== 100) buildPathLayout(theme.id);

  if (currentBoardMode === 'klasik') {
    clearGroup(gatesGroup);
    const frameMat = theme.id === 'balap'
      ? new THREE.MeshStandardMaterial({ map: createKerbTexture(14), roughness: 0.35 })
      : new THREE.MeshStandardMaterial({ color: theme.frameHex, roughness: 0.3 });
    const frame = new THREE.Mesh(new THREE.BoxGeometry(BOARD_SIZE + 0.95, 0.56, BOARD_SIZE + 0.95), frameMat);
    frame.position.y = -0.06; frame.receiveShadow = true;
    boardGroup.add(frame);

    const tileGeo = new THREE.BoxGeometry(TILE_SIZE - 0.06, 0.3, TILE_SIZE - 0.06);
    const sideMat = new THREE.MeshStandardMaterial({ color: ['angkasa','naga','purba','kota'].includes(theme.id) ? 0x1e293b : 0xffffff, roughness: 0.35 });
    for (let i = 1; i <= 100; i++) {
      const pos = getTilePosition(i);
      const topMat = new THREE.MeshStandardMaterial({ map: createTileTexture(i, theme, 'square'), roughness: i === 100 ? 0.22 : 0.34 });
      const mesh = new THREE.Mesh(tileGeo, [sideMat, sideMat, topMat, sideMat, sideMat, sideMat]);
      mesh.position.set(pos.x, 0.1, pos.z); mesh.receiveShadow = true;
      boardGroup.add(mesh);
    }
    return;
  }

  // Pita jalan utama 3D solid (top face menghadap atas +Y)
  const roadGeo = createRoadRibbonGeometry(currentPathCurve, 240, 0.92, 0.24);
  const roadMesh = new THREE.Mesh(
    roadGeo,
    new THREE.MeshStandardMaterial({ map: createRoadRibbonTexture(theme), roughness: 0.42, side: THREE.DoubleSide })
  );
  roadMesh.receiveShadow = true; roadMesh.castShadow = true;
  boardGroup.add(roadMesh);

  // Tiang penyangga berhenti tepat di bawah jalan (tidak menembus ke atas)
  const pillarMat = new THREE.MeshStandardMaterial({ color: theme.frameHex, roughness: 0.45 });
  for (let i = 0; i < 100; i += 6) {
    const p = tilePositions[i];
    if (p.y > 0.52) {
      const h = Math.max(0.15, p.y - 0.28);
      const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.22, h, 12), pillarMat);
      pil.position.set(p.x, h / 2 - 0.05, p.z);
      boardGroup.add(pil);
    }
  }

  // Semua 1-100 pijakan pipih menyatu rapi di permukaan jalan
  const normalPadGeo = new THREE.PlaneGeometry(0.96, 0.96);
  normalPadGeo.rotateX(-Math.PI / 2);
  const bigPadGeo = new THREE.PlaneGeometry(1.32, 1.32);
  bigPadGeo.rotateX(-Math.PI / 2);

  for (let i = 1; i <= 100; i++) {
    const pos = getTilePosition(i);
    const nextPos = getTilePosition(Math.min(100, i + 1));
    const isSpecial = i === 1 || i === 100;
    const shapeType = isSpiralLayout ? 'circle' : 'tile';

    const mat = new THREE.MeshStandardMaterial({
      map: createTileTexture(i, theme, shapeType),
      transparent: true,
      alphaTest: 0.15,
      roughness: isSpecial ? 0.25 : 0.40,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2
    });

    const pad = new THREE.Mesh(isSpecial ? bigPadGeo : normalPadGeo, mat);
    pad.position.set(pos.x, pos.y - 0.032, pos.z);
    if (!isSpiralLayout && i < 100) {
      pad.lookAt(nextPos.x, pos.y - 0.032, nextPos.z);
    }
    pad.receiveShadow = true;
    boardGroup.add(pad);
  }

  buildZoneGates();
}

function buildTrophyOn100() {
  trophyGroup = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.78, roughness: 0.18 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 0.18, 18), goldMat); base.position.y = 0.09;
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.35, 14), goldMat); stem.position.y = 0.35;
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.16, 0.48, 18), goldMat); cup.position.y = 0.72;
  const hL = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.04, 8, 16), goldMat); hL.position.set(-0.36, 0.72, 0);
  const hR = hL.clone(); hR.position.x = 0.36;
  trophyGroup.add(base, stem, cup, hL, hR); scene.add(trophyGroup);
}

// =========================================================================
// TANGGA BIASA + 🌈 MEGA TANGGA LANGIT + 💎 TANGGA SEKALI PAKAI + EFEK GERAK
// =========================================================================
function buildLadders(theme) {
  clearGroup(laddersGroup);
  ladderPaths = {};
  animatedLadders = [];

  const railMat = new THREE.MeshStandardMaterial({ color: theme.ladderRail, roughness: 0.28, metalness: 0.12 });
  const rungMat = new THREE.MeshStandardMaterial({ color: theme.ladderRung, roughness: 0.3 });
  const megaRailMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xd97706, emissiveIntensity: 0.35, metalness: 0.65, roughness: 0.2 });
  const megaRungMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const oneTimeRailMat = new THREE.MeshStandardMaterial({ color: 0xf472b6, emissive: 0xdb2777, emissiveIntensity: 0.42, metalness: 0.45, roughness: 0.2 });
  const oneTimeRungMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const up = new THREE.Vector3(0, 1, 0);

  LADDERS.forEach((ladder, lIdx) => {
    const start = getTilePosition(ladder.start), end = getTilePosition(ladder.end);
    start.y += 0.06; end.y += 0.10;
    const isMega = !!ladder.isMega;
    const isOneTime = !!ladder.oneTime;
    const arcH = isMega ? Math.max(3.2, ladder.arcHeight || 3.2) : (ladder.arcHeight || 0);
    const dir = new THREE.Vector3().subVectors(end, start), length = dir.length();
    if (length < 0.2) return;
    const right = new THREE.Vector3().crossVectors(dir.clone().normalize(), up);
    if (right.lengthSq() < 0.001) right.set(1, 0, 0); else right.normalize();

    const useRail = isMega ? megaRailMat : (isOneTime ? oneTimeRailMat : railMat);
    const useRung = isMega ? megaRungMat : (isOneTime ? oneTimeRungMat : rungMat);
    const ladderSubGroup = new THREE.Group();
    const rungMeshes = [];
    let portalMesh = null;

    const pulseOrb = new THREE.Mesh(
      new THREE.SphereGeometry(isMega ? 0.16 : 0.11, 12, 12),
      new THREE.MeshBasicMaterial({ color: isMega ? 0xfef08a : (isOneTime ? 0xf472b6 : 0x38bdf8) })
    );
    ladderSubGroup.add(pulseOrb);

    if (isMega || arcH > 0.35) {
      const mid = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
      mid.y += arcH;
      const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
      ladderPaths[ladder.start] = { startVec: start.clone(), endVec: end.clone(), curve, isMega, oneTime: isOneTime };

      const halfW = isMega ? 0.32 : 0.27;
      const leftPts = [], rightPts = [];
      for (let i = 0; i <= 24; i++) {
        const pt = curve.getPointAt(i / 24);
        leftPts.push(pt.clone().addScaledVector(right, -halfW));
        rightPts.push(pt.clone().addScaledVector(right, halfW));
      }
      const lCurve = new THREE.CatmullRomCurve3(leftPts), rCurve = new THREE.CatmullRomCurve3(rightPts);
      const railRad = isMega ? 0.075 : 0.058;
      ladderSubGroup.add(
        new THREE.Mesh(new THREE.TubeGeometry(lCurve, 28, railRad, 10, false), useRail),
        new THREE.Mesh(new THREE.TubeGeometry(rCurve, 28, railRad, 10, false), useRail)
      );
      const steps = Math.max(6, Math.floor(length / (isMega ? 0.85 : 0.72)));
      for (let i = 1; i < steps; i++) {
        const t = i / steps;
        const pA = lCurve.getPointAt(t), pB = rCurve.getPointAt(t);
        const v = new THREE.Vector3().subVectors(pB, pA);
        const rung = new THREE.Mesh(new THREE.CylinderGeometry(isMega ? 0.05 : 0.042, isMega ? 0.05 : 0.042, v.length(), 8), useRung);
        rung.position.copy(pA).addScaledVector(v, 0.5);
        rung.quaternion.setFromUnitVectors(up, v.clone().normalize());
        ladderSubGroup.add(rung);
        rungMeshes.push({ mesh: rung, tNorm: t });
      }
      if (isMega || isOneTime) {
        portalMesh = new THREE.Mesh(
          new THREE.TorusGeometry(0.65, 0.05, 10, 24),
          new THREE.MeshBasicMaterial({ color: isMega ? 0xfacc15 : 0xf472b6 })
        );
        portalMesh.rotation.x = Math.PI / 2; portalMesh.position.set(start.x, start.y + 0.05, start.z);
        ladderSubGroup.add(portalMesh);
      }
      laddersGroup.add(ladderSubGroup);
      animatedLadders.push({
        group: ladderSubGroup,
        curve,
        startPos: start.clone(),
        endPos: end.clone(),
        pulseOrb,
        rungMeshes,
        portalMesh,
        isMega,
        isOneTime,
        phase: lIdx * 1.1
      });
      return;
    }

    ladderPaths[ladder.start] = { startVec: start.clone(), endVec: end.clone(), isMega: false, oneTime: isOneTime };
    const lS = start.clone().addScaledVector(right, -0.26), lE = end.clone().addScaledVector(right, -0.26);
    const rS = start.clone().addScaledVector(right, 0.26), rE = end.clone().addScaledVector(right, 0.26);

    function cylBetween(pA, pB, radius, mat) {
      const v = new THREE.Vector3().subVectors(pB, pA);
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, v.length(), 10), mat);
      cyl.position.copy(pA).addScaledVector(v, 0.5);
      cyl.quaternion.setFromUnitVectors(up, v.clone().normalize()); cyl.castShadow = true;
      return cyl;
    }
    ladderSubGroup.add(cylBetween(lS, lE, 0.055, useRail), cylBetween(rS, rE, 0.055, useRail));
    const rungCount = Math.max(4, Math.floor(length / 0.65));
    for (let i = 1; i < rungCount; i++) {
      const t = i / rungCount;
      const rung = cylBetween(new THREE.Vector3().lerpVectors(lS, lE, t), new THREE.Vector3().lerpVectors(rS, rE, t), 0.04, useRung);
      ladderSubGroup.add(rung);
      rungMeshes.push({ mesh: rung, tNorm: t });
    }
    if (isOneTime) {
      portalMesh = new THREE.Mesh(new THREE.TorusGeometry(0.60, 0.045, 10, 24), new THREE.MeshBasicMaterial({ color: 0xf472b6 }));
      portalMesh.rotation.x = Math.PI / 2; portalMesh.position.set(start.x, start.y + 0.05, start.z);
      ladderSubGroup.add(portalMesh);
    }
    laddersGroup.add(ladderSubGroup);
    animatedLadders.push({
      group: ladderSubGroup,
      curve: null,
      startPos: start.clone(),
      endPos: end.clone(),
      pulseOrb,
      rungMeshes,
      portalMesh,
      isMega: false,
      isOneTime,
      phase: lIdx * 1.1
    });
  });
}

function updateLaddersAnimation(elapsed) {
  for (let i = 0; i < animatedLadders.length; i++) {
    const ld = animatedLadders[i];
    const prog = (elapsed * 1.15 + ld.phase) % 1.0;

    if (ld.pulseOrb) {
      const p = ld.curve
        ? ld.curve.getPointAt(prog)
        : new THREE.Vector3().lerpVectors(ld.startPos, ld.endPos, prog);
      ld.pulseOrb.position.set(p.x, p.y + 0.14, p.z);
      ld.pulseOrb.scale.setScalar(0.85 + Math.sin(elapsed * 8 + ld.phase) * 0.25);
    }

    if (ld.rungMeshes && ld.rungMeshes.length) {
      for (let r = 0; r < ld.rungMeshes.length; r++) {
        const rm = ld.rungMeshes[r];
        const wave = Math.sin((rm.tNorm * Math.PI * 3.0) - elapsed * 4.5 + ld.phase);
        const sc = 1.0 + wave * 0.09;
        rm.mesh.scale.set(sc, 1.0, sc);
      }
    }

    if (ld.portalMesh) {
      ld.portalMesh.rotation.z += 0.03;
      ld.portalMesh.scale.setScalar(1.0 + Math.sin(elapsed * 5 + ld.phase) * 0.10);
    }
  }
}

// =========================================================================
// ULAR GRADASI MOTIF DIAMOND + 👑 ULAR BOS + MULUT MENGANGA & BENJOLAN MANGSA
// =========================================================================
function createSnakeGradientTexture(colorA, colorB, isBoss = false) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128;
  const ctx = c.getContext('2d');

  const g = ctx.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, colorA);
  g.addColorStop(0.5, colorB);
  g.addColorStop(1, colorA);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 128);

  ctx.fillStyle = isBoss ? 'rgba(250, 204, 21, 0.52)' : 'rgba(255, 255, 255, 0.34)';
  for (let x = 16; x < 256; x += 42) {
    ctx.beginPath();
    ctx.moveTo(x, 38); ctx.lineTo(x + 15, 64); ctx.lineTo(x, 90); ctx.lineTo(x - 15, 64);
    ctx.closePath(); ctx.fill();

    ctx.fillStyle = isBoss ? 'rgba(127, 29, 29, 0.55)' : 'rgba(15, 23, 42, 0.22)';
    ctx.beginPath(); ctx.arc(x, 64, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = isBoss ? 'rgba(250, 204, 21, 0.52)' : 'rgba(255, 255, 255, 0.34)';
  }

  ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
  for (let x = 36; x < 256; x += 42) {
    ctx.beginPath(); ctx.arc(x, 22, 6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x, 106, 6, 0, Math.PI * 2); ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1); tex.anisotropy = 4;
  return tex;
}

function createTaperedSnakeGeometry(curve, tubularSegments = 48, radialSegments = 12, baseRadius = 0.17) {
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const positions = [], uvs = [], indices = [], uValues = [], centerPts = [], normArr = [], binormArr = [];
  for (let i = 0; i <= tubularSegments; i++) {
    const u = i / tubularSegments, pt = curve.getPointAt(u), N = frames.normals[i], B = frames.binormals[i];
    centerPts.push(pt.x, pt.y, pt.z);
    normArr.push(N.x, N.y, N.z);
    binormArr.push(B.x, B.y, B.z);
    const radius = baseRadius * (1 - u * 0.78) + Math.sin(u * Math.PI) * 0.025;
    for (let j = 0; j <= radialSegments; j++) {
      const v = (j / radialSegments) * Math.PI * 2, sin = Math.sin(v), cos = -Math.cos(v);
      positions.push(pt.x + radius * (cos * N.x + sin * B.x), pt.y + radius * (cos * N.y + sin * B.y), pt.z + radius * (cos * N.z + sin * B.z));
      uvs.push(u * 2, j / radialSegments);
      uValues.push(u);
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
  geo.setIndex(indices);
  geo.computeVertexNormals();
  geo.userData.basePositions = new Float32Array(positions);
  geo.userData.uValues = new Float32Array(uValues);
  geo.userData.centerPts = new Float32Array(centerPts);
  geo.userData.normArr = new Float32Array(normArr);
  geo.userData.binormArr = new Float32Array(binormArr);
  geo.userData.radialSegments = radialSegments;
  return geo;
}

function buildSnakes(theme) {
  clearGroup(snakesGroup);
  snakeCurves = {};
  animatedSnakes = [];

  SNAKES.forEach((snake, idx) => {
    const isBoss = !!snake.isBoss;
    const [colorA, colorB] = isBoss ? ['#dc2626', '#7f1d1d'] : theme.snakePalettes[idx % theme.snakePalettes.length];
    const start = getTilePosition(snake.start), end = getTilePosition(snake.end);
    start.y += isBoss ? 0.28 : 0.18; end.y += 0.06;
    const dir = new THREE.Vector3().subVectors(end, start);
    const len = dir.length();
    const perp = new THREE.Vector3(-dir.z, 0, dir.x);
    if (perp.lengthSq() < 0.001) perp.set(1, 0, 0); else perp.normalize();

    const swayDir = snake.swayDir || (idx % 2 === 0 ? 1 : -1);
    const waves = snake.waves || (isBoss ? 3.0 : (2.0 + (idx % 3) * 0.5));
    const swayAmp = swayDir * Math.min(1.45, Math.max(0.72, len * 0.16));
    const arcY = snake.arcHeight || (isBoss ? 1.85 : 0.52);

    const points = [];
    const segCount = 12;
    for (let i = 0; i <= segCount; i++) {
      const t = i / segCount, pt = new THREE.Vector3().lerpVectors(start, end, t);
      pt.addScaledVector(perp, Math.sin(t * Math.PI * waves) * swayAmp * Math.sin(t * Math.PI));
      pt.y += Math.sin(t * Math.PI) * arcY;
      points.push(pt);
    }
    const curve = new THREE.CatmullRomCurve3(points);
    snakeCurves[snake.start] = curve;

    const bodyGeo = createTaperedSnakeGeometry(curve, 52, 12, isBoss ? 0.24 : 0.165);
    const bodyTex = createSnakeGradientTexture(colorA, colorB, isBoss);
    const bodyMesh = new THREE.Mesh(
      bodyGeo,
      new THREE.MeshStandardMaterial({ map: bodyTex, roughness: 0.24, metalness: isBoss ? 0.22 : 0.06 })
    );
    bodyMesh.castShadow = true;
    snakesGroup.add(bodyMesh);

    const tangent = curve.getTangentAt(0).normalize();
    const headGroup = new THREE.Group();
    headGroup.position.copy(start);
    const lookPoint = start.clone().sub(tangent); lookPoint.y = start.y;
    headGroup.lookAt(lookPoint);

    const headVisual = new THREE.Group();
    const hScale = isBoss ? 1.38 : 1.0;

    const upperHead = new THREE.Mesh(
      new THREE.SphereGeometry(0.24 * hScale, 20, 20, 0, Math.PI * 2, 0, Math.PI * 0.62),
      new THREE.MeshStandardMaterial({ color: colorA, roughness: 0.25 })
    );
    upperHead.scale.set(1.06, 0.85, 1.28);
    upperHead.position.set(0, 0.03 * hScale, 0);
    headVisual.add(upperHead);

    const jawPivot = new THREE.Group();
    jawPivot.position.set(0, -0.02 * hScale, -0.04 * hScale);
    const lowerJaw = new THREE.Mesh(
      new THREE.SphereGeometry(0.20 * hScale, 16, 14, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55),
      new THREE.MeshStandardMaterial({ color: colorB, roughness: 0.32 })
    );
    lowerJaw.scale.set(0.95, 0.52, 1.18);
    lowerJaw.position.set(0, -0.01 * hScale, 0.04 * hScale);
    jawPivot.add(lowerJaw);
    headVisual.add(jawPivot);

    const eyeCol = isBoss ? 0xfef08a : 0xffffff;
    const pupCol = isBoss ? 0xef4444 : 0x0f172a;
    [-0.12 * hScale, 0.12 * hScale].forEach(ex => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.09 * hScale, 14, 14), new THREE.MeshStandardMaterial({ color: eyeCol, roughness: 0.12 })); eye.position.set(ex, 0.15 * hScale, 0.12 * hScale);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.05 * hScale, 12, 12), new THREE.MeshStandardMaterial({ color: pupCol, roughness: 0.08 })); pupil.position.set(ex, 0.17 * hScale, 0.19 * hScale);
      headVisual.add(eye, pupil);
    });
    if (isBoss) {
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.13, 0.18, 12), new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.78, roughness: 0.18 }));
      crown.position.set(0, 0.34, 0.02);
      headVisual.add(crown);
    }

    const tongueGroup = new THREE.Group();
    tongueGroup.position.set(0, -0.04, 0.24 * hScale);
    const tongueMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    const tStem = new THREE.Mesh(new THREE.BoxGeometry(0.042 * hScale, 0.016, 0.18 * hScale), tongueMat);
    tStem.position.set(0, 0, 0.09 * hScale);
    const forkL = new THREE.Mesh(new THREE.BoxGeometry(0.022 * hScale, 0.014, 0.09 * hScale), tongueMat);
    forkL.position.set(-0.026 * hScale, 0, 0.20 * hScale); forkL.rotation.y = -0.45;
    const forkR = new THREE.Mesh(new THREE.BoxGeometry(0.022 * hScale, 0.014, 0.09 * hScale), tongueMat);
    forkR.position.set(0.026 * hScale, 0, 0.20 * hScale); forkR.rotation.y = 0.45;
    tongueGroup.add(tStem, forkL, forkR);
    headVisual.add(tongueGroup);

    headGroup.add(headVisual);
    snakesGroup.add(headGroup);

    animatedSnakes.push({
      startTile: snake.start,
      headPos: start.clone(),
      bodyGeo,
      basePositions: bodyGeo.userData.basePositions,
      uValues: bodyGeo.userData.uValues,
      centerPts: bodyGeo.userData.centerPts,
      normArr: bodyGeo.userData.normArr,
      binormArr: bodyGeo.userData.binormArr,
      radialSegments: bodyGeo.userData.radialSegments || 12,
      bodyTex,
      perp: perp.clone(),
      headVisual,
      jawPivot,
      tongueGroup,
      isBoss,
      bulgeU: null,
      bulgeAmp: 0,
      phase: idx * 1.35 + (snake.start % 5) * 0.4
    });
  });
}

function setSnakeDigestBulge(snakeStartTile, bulgeU, bulgeAmp = 0.24) {
  const sn = animatedSnakes.find(a => a.startTile === snakeStartTile);
  if (!sn) return;
  sn.bulgeU = bulgeU;
  sn.bulgeAmp = bulgeAmp;
}

function clearSnakeDigestBulge(snakeStartTile) {
  const sn = animatedSnakes.find(a => a.startTile === snakeStartTile);
  if (!sn) return;
  sn.bulgeU = null;
  sn.bulgeAmp = 0;
}

function updateSnakesAnimation(elapsed, dt) {
  for (let s = 0; s < animatedSnakes.length; s++) {
    const sn = animatedSnakes[s];
    if (sn.bodyTex) {
      sn.bodyTex.offset.x -= dt * (sn.isBoss ? 0.52 : 0.34);
    }

    const posAttr = sn.bodyGeo.attributes.position;
    const posArr = posAttr.array;
    const baseArr = sn.basePositions;
    const uArr = sn.uValues;
    const cPts = sn.centerPts;
    const rSeg = sn.radialSegments;
    const px = sn.perp.x, pz = sn.perp.z;
    const speed = sn.isBoss ? 4.2 : 3.2;
    const amp = sn.isBoss ? 0.24 : 0.17;
    const phase = sn.phase;
    const hasBulge = sn.bulgeU !== null && sn.bulgeU !== undefined && sn.bulgeAmp > 0;
    const bulgeU = sn.bulgeU || 0;
    const bulgeAmp = sn.bulgeAmp || 0;
    const len = uArr.length;

    for (let i = 0; i < len; i++) {
      const u = uArr[i];
      const env = Math.sin(u * Math.PI);
      const waveArg = u * Math.PI * 4.0 - elapsed * speed + phase;
      const w = Math.sin(waveArg) * amp * env;
      const wy = Math.cos(waveArg) * 0.042 * env;
      const i3 = i * 3;

      let bx = baseArr[i3] + px * w;
      let by = baseArr[i3 + 1] + wy;
      let bz = baseArr[i3 + 2] + pz * w;

      if (hasBulge) {
        const distU = Math.abs(u - bulgeU);
        if (distU < 0.15) {
          const bell = Math.cos((distU / 0.15) * (Math.PI * 0.5));
          const swell = bulgeAmp * bell * bell * (0.55 + 0.45 * (1 - u * 0.45));
          const ringIdx = Math.floor(i / (rSeg + 1));
          const r3 = ringIdx * 3;
          const cx = cPts[r3] + px * w;
          const cy = cPts[r3 + 1] + wy;
          const cz = cPts[r3 + 2] + pz * w;
          const vx = bx - cx, vy = by - cy, vz = bz - cz;
          const vLen = Math.hypot(vx, vy, vz) || 1;
          bx += (vx / vLen) * swell;
          by += (vy / vLen) * swell;
          bz += (vz / vLen) * swell;
        }
      }

      posArr[i3] = bx;
      posArr[i3 + 1] = by;
      posArr[i3 + 2] = bz;
    }
    posAttr.needsUpdate = true;

    if (sn.headVisual) {
      sn.headVisual.position.y = Math.sin(elapsed * speed * 0.72 + phase) * 0.05;
      sn.headVisual.rotation.y = Math.sin(elapsed * speed * 0.65 + phase) * 0.24;
      sn.headVisual.rotation.z = Math.cos(elapsed * speed * 0.65 + phase) * 0.09;
    }

    if (sn.jawPivot) {
      let nearThreat = hasBulge;
      if (!nearThreat && Array.isArray(players) && players.length) {
        for (let pIdx = 0; pIdx < players.length; pIdx++) {
          const pl = players[pIdx];
          if (pl && pl.mesh && pl.mesh.position.distanceTo(sn.headPos) < 3.4) {
            nearThreat = true;
            break;
          }
        }
      }
      const targetOpen = hasBulge ? 0.62 : (nearThreat ? (0.42 + Math.sin(elapsed * 9 + phase) * 0.10) : (0.04 + Math.max(0, Math.sin(elapsed * 1.4 + phase)) * 0.08));
      sn.jawPivot.rotation.x = THREE.MathUtils.lerp(sn.jawPivot.rotation.x, targetOpen, 0.18);
    }

    if (sn.tongueGroup) {
      const cycle = (elapsed * (sn.isBoss ? 1.15 : 0.85) + phase) % 3.0;
      if (cycle < 0.72) {
        const flick = Math.sin((cycle / 0.72) * Math.PI);
        sn.tongueGroup.visible = true;
        sn.tongueGroup.scale.set(1, 1, 0.3 + flick * 1.05);
        sn.tongueGroup.rotation.y = Math.sin(elapsed * 26) * 0.20;
      } else {
        sn.tongueGroup.visible = false;
      }
    }
  }
}

// =========================================================================
// DADU 3D SUDUT MEMBULAT GLOSSY + CANGKIR KOCOK + MYSTERY BOX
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
      pos.setXYZ(i, cx + nx * radius, cy + ny * radius, cz + nz * radius); norm.setXYZ(i, nx, ny, nz);
    }
  }
  pos.needsUpdate = true; norm.needsUpdate = true; return geo;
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

  shakerGroup = new THREE.Group(); shakerGroup.position.copy(CUP_HOME); shakerGroup.scale.setScalar(0.75);
  const cupOuterMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.22, metalness: 0.22 });
  const cupInnerMat = new THREE.MeshStandardMaterial({ color: 0x450a0a, roughness: 0.85, side: THREE.BackSide });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.18, metalness: 0.72 });
  const cupOuter = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 1.18, 2.3, 32, 1, true), cupOuterMat); cupOuter.position.y = 1.15;
  const cupInner = new THREE.Mesh(new THREE.CylinderGeometry(1.44, 1.14, 2.28, 32, 1, true), cupInnerMat); cupInner.position.y = 1.15;
  const cupBase = new THREE.Mesh(new THREE.CylinderGeometry(1.22, 1.28, 0.22, 32), goldMat); cupBase.position.y = 0.11;
  const rimRing = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.11, 14, 32), goldMat); rimRing.rotation.x = Math.PI / 2; rimRing.position.y = 2.3;

  shakerLid = new THREE.Group();
  const lidDisc = new THREE.Mesh(new THREE.CylinderGeometry(1.52, 1.56, 0.22, 32), goldMat);
  const lidKnob = new THREE.Mesh(new THREE.SphereGeometry(0.28, 18, 18), cupOuterMat); lidKnob.position.y = 0.26;
  shakerLid.add(lidDisc, lidKnob); shakerLid.position.y = 2.45; shakerLid.visible = false;
  shakerGroup.add(cupOuter, cupInner, cupBase, rimRing, shakerLid); scene.add(shakerGroup);

  const faceNumbers = [3, 4, 1, 6, 2, 5], roundedDiceGeo = createRoundedCubeGeometry(0.86, 0.15, 6);
  [-0.42, 0.42].forEach((ox, idx) => {
    const mats = faceNumbers.map(n => new THREE.MeshStandardMaterial({ map: createDiceFaceTexture(n), roughness: 0.16, metalness: 0.08 }));
    const mesh = new THREE.Mesh(roundedDiceGeo, mats);
    mesh.position.set(CUP_HOME.x + ox * 0.65, CUP_HOME.y + 0.52, CUP_HOME.z);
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

function createSurpriseBoxTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, '#06b6d4'); grad.addColorStop(0.5, '#6366f1'); grad.addColorStop(1, '#c026d3');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 18; ctx.strokeRect(10, 10, 236, 236);
  ctx.font = 'bold 138px Fredoka, Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(15,23,42,0.4)'; ctx.fillText('?!', 134, 140);
  ctx.fillStyle = '#ffffff'; ctx.fillText('?!', 128, 134);
  return new THREE.CanvasTexture(c);
}

function rollRandomSurpriseEffect() {
  if (Math.random() < 0.20) {
    return { effect: 'quake', value: 1 };
  }
  const isGood = Math.random() < 0.5;
  if (isGood) {
    if (Math.random() < 0.55) {
      return { effect: 'forward', value: 2 + Math.floor(Math.random() * 4) };
    }
    return { effect: 'reroll', value: 1 };
  }
  if (Math.random() < 0.55) {
    return { effect: 'backward', value: 2 + Math.floor(Math.random() * 4) };
  }
  return { effect: 'skip', value: Math.random() < 0.5 ? 1 : 2 };
}

function buildMysteryBoxes(presetItems = null) {
  clearGroup(mysteryBoxGroup); mysteryBoxes = [];
  let chosenItems = [];

  if (Array.isArray(presetItems) && presetItems.length > 0) {
    chosenItems = presetItems.map(it =>
      typeof it === 'number' ? { tile: it, kind: 'evo' } : it
    );
  } else {
    const blocked = new Set([1, 100]);
    LADDERS.forEach(l => { blocked.add(l.start); blocked.add(l.end); });
    SNAKES.forEach(s => { blocked.add(s.start); blocked.add(s.end); });
    Object.keys(actionTiles).forEach(k => blocked.add(Number(k)));

    const candidates = [];
    for (let t = 5; t <= 90; t++) if (!blocked.has(t)) candidates.push(t);
    for (let i = candidates.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
    }

    const evoCount = (LEVELS[currentLevelId] && LEVELS[currentLevelId].mysteryCount) || 7;
    const surpriseCount = 6;

    candidates.slice(0, evoCount).forEach(tile => {
      chosenItems.push({ tile, kind: 'evo' });
    });
    candidates.slice(evoCount, evoCount + surpriseCount).forEach(tile => {
      const fx = rollRandomSurpriseEffect();
      chosenItems.push({ tile, kind: 'surprise', effect: fx.effect, value: fx.value });
    });
  }

  const evoMat = new THREE.MeshStandardMaterial({ map: createMysteryBoxTexture(), roughness: 0.22, metalness: 0.22 });
  const surpriseMat = new THREE.MeshStandardMaterial({ map: createSurpriseBoxTexture(), roughness: 0.2, metalness: 0.28 });
  const evoHaloMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.85 });
  const surpriseHaloMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.9 });
  const boxGeo = createRoundedCubeGeometry(0.64, 0.10, 4);

  chosenItems.forEach((item, idx) => {
    const isSurprise = item.kind === 'surprise';
    const pos = getTilePosition(item.tile);
    const grp = new THREE.Group();
    const cube = new THREE.Mesh(boxGeo, isSurprise ? surpriseMat : evoMat);
    cube.position.y = 0.68; cube.castShadow = true;
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.04, 10, 24), isSurprise ? surpriseHaloMat : evoHaloMat);
    halo.rotation.x = Math.PI / 2; halo.position.y = 0.10;
    grp.add(cube, halo); grp.position.set(pos.x, pos.y, pos.z);
    grp.userData = { cube, halo, offset: idx * 0.9 };
    mysteryBoxGroup.add(grp);
    mysteryBoxes.push({
      tile: item.tile,
      kind: item.kind || 'evo',
      effect: item.effect || null,
      value: item.value || 0,
      mesh: grp,
      collected: false
    });
  });

  return chosenItems;
}
