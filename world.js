// =========================================================================
// WORLD.JS FULL — DIORAMA 12 DUNIA + ULAR & TANGGA + JETPACK & LUBANG JURANG
// + BUKIT & LEMBAH + JALAN NANJAK-TURUN + SPOTLIGHT PEMAIN AKTIF
// =========================================================================
const CUP_HOME = new THREE.Vector3(13.6, 0.22, 5.6);
const JETPACK_CHASM_THEMES = new Set(['angkasa', 'kota', 'balap', 'naga']);

let currentBoardMode = 'petualangan'; // 'klasik' atau 'petualangan'
let tilePositions = [];
let currentPathCurve = null;
let isSpiralLayout = false;
let actionTiles = {}; // { tileNum: { type: 'turbo'|'trap', delta: +4|-3 } }
let gatesGroup = new THREE.Group();
let animatedSnakes = [];
let animatedLadders = [];
let activeTurnRing = null;

function isJetpackChasmArena(themeId) {
  return JETPACK_CHASM_THEMES.has(themeId || currentThemeId);
}
window.isJetpackChasmArena = isJetpackChasmArena;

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
      const y = elevFn ? elevFn(u, x, z) : 0.35;
      pts.push(new THREE.Vector3(x, y, z));
    }

    if (row < lanes - 1) {
      const nextCross = zSpan - (row + 1) * laneGap;
      const midCross = (baseCross + nextCross) * 0.5;
      const bulge = dir * (maxLong + 0.95);
      const uTurn = (row + 1) / lanes;
      const tx = vertical ? midCross : bulge;
      const tz = vertical ? bulge : midCross;
      const ty = elevFn ? elevFn(uTurn, tx, tz) : 0.35;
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
    const y = elevFn ? elevFn(u, theta, r) : 0.35;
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
    case 'kota':
      curve = makeSerpentineCurve(5, 10.2, 9.4, 0.55, 1.5, (u, x) => {
        const flyover = Math.max(0, Math.sin(u * Math.PI * 3.5)) * 2.5;
        const arch = (Math.abs(x) < 5.0) ? Math.cos((x / 5.0) * Math.PI * 0.5) * 1.2 : 0;
        return 0.45 + flyover + arch * 0.7;
      });
      break;
    case 'konoha':
      curve = makeSerpentineCurve(5, 10.0, 9.4, 0.72, 2.0, (u, x) => {
        const valleyDip = Math.exp(-(x * x) / 14) * -0.95;
        return Math.max(0.42, 0.85 + u * 2.4 + Math.sin(u * Math.PI * 3.0) * 1.15 + valleyDip);
      });
      break;
    case 'balap':
      curve = makeSerpentineCurve(5, 10.2, 9.4, 0.74, 2.0, (u) => {
        return 0.45 + (Math.sin(u * Math.PI * 4.0) * 0.5 + 0.5) * 2.8 + u * 0.65;
      });
      break;
    case 'bikinibottom':
      curve = makeSerpentineCurve(5, 10.2, 9.4, 0.78, 2.0, (u) => {
        return 0.42 + (Math.sin(u * Math.PI * 3.5) * 0.5 + 0.5) * 2.3 + u * 0.85;
      });
      break;
    case 'laut':
      isSpiralLayout = true;
      curve = makeSpiralCurve(3.25, 11.8, 0.0, 0.0, 1, 1.0, 1.0, (u, th) => {
        return 0.45 + u * 3.1 + Math.sin(th * 2.0) * 0.65 * Math.sin(u * Math.PI);
      });
      break;
    case 'pantai':
      curve = makeSerpentineCurve(5, 9.8, 9.6, 0.65, 2.0, (u, x, z) => {
        const lagoon = Math.exp(-(z * z) / 18) * -0.7;
        return Math.max(0.40, 0.75 + u * 2.1 + Math.sin(u * Math.PI * 3.0) * 1.1 + lagoon);
      }, true, true);
      break;
    case 'purba':
      curve = makeSerpentineCurve(5, 9.8, 9.6, 0.78, 2.0, (u) => {
        return 0.45 + u * 3.2 + Math.sin(u * Math.PI * 3.5) * 1.05;
      });
      break;
    case 'naga':
      isSpiralLayout = true;
      curve = makeSpiralCurve(3.25, 11.8, 0.0, 0.45, 5, 1.0, 1.0, (u, th) => {
        return 0.55 + u * 3.5 + Math.sin(th * 2.5) * 0.78 * Math.sin(u * Math.PI);
      });
      break;
    case 'taman':
      isSpiralLayout = true;
      curve = makeSpiralCurve(3.2, 11.6, 0.0, 0.62, 4, 1.0, 1.0, (u, th) => {
        return 0.45 + u * 2.4 + (Math.sin(th * 2.0) * 0.5 + 0.5) * 1.15 * Math.sin(u * Math.PI);
      });
      break;
    case 'permen':
      isSpiralLayout = true;
      curve = makeSpiralCurve(3.25, 0.0, 11.6, 0.22, 6, 1.0, 1.0, (u, th) => {
        return 3.4 - u * 2.4 + Math.sin(th * 2.0) * 0.65 * Math.sin(u * Math.PI);
      });
      break;
    case 'salju':
      curve = makeSerpentineCurve(5, 10.0, 9.4, 0.88, 1.0, (u) => {
        return 0.45 + u * 2.6 + (Math.sin(u * Math.PI * 4.0) * 0.5 + 0.5) * 1.65;
      });
      break;
    case 'angkasa':
      isSpiralLayout = true;
      curve = makeSpiralCurve(3.25, 11.6, 0.0, 0.30, 3, 1.05, 0.96, (u, th) => {
        return 0.85 + u * 3.1 + Math.sin(th * 2.0) * 0.95 * Math.sin(u * Math.PI);
      });
      break;
    default:
      curve = makeSerpentineCurve(5, 10.0, 9.4, 0.65, 2.0, (u) => 0.45 + Math.sin(u * Math.PI * 3) * 1.2 + u * 1.8);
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
    if (p.x * p.x + p.z * p.z < 12.5 && p.y > maxY) maxY = p.y;
  }
  return maxY + 0.65;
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

function getNearestPathInfo(x, z) {
  let minD = Infinity;
  let nearestY = 0.3;
  for (let i = 0; i < tilePositions.length; i += 2) {
    const p = tilePositions[i];
    const d = Math.hypot(p.x - x, p.z - z);
    if (d < minD) {
      minD = d;
      nearestY = p.y;
    }
  }
  return { dist: minD, y: nearestY };
}

function isNearPathXZ(x, z, minDist = 1.75) {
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
  camera.position.set(0, 18.5, 21.0);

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
  controls.maxDistance = 45;
  controls.target.set(0, 0.8, 0);
  controls.addEventListener('start', () => { isCameraLerping = false; });

  ambientLight = new THREE.AmbientLight(0xffffff, 0.26);
  scene.add(ambientLight);
  hemiLight = new THREE.HemisphereLight(0xffffff, 0x86efac, 0.52);
  hemiLight.position.set(0, 28, 0);
  scene.add(hemiLight);

  dirLight = new THREE.DirectionalLight(0xfffbeb, 0.92);
  dirLight.position.set(14, 26, 16);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.width = 2048;
  dirLight.shadow.mapSize.height = 2048;
  dirLight.shadow.camera.near = 2;
  dirLight.shadow.camera.far = 70;
  const d = 19;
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
// KONTUR TANAH 3D (BUKIT & LEMBAH) + AIR / LAHAR LEMBAH
// =========================================================================
function getTerrainHeightAt(themeId, x, z, r) {
  if (currentBoardMode === 'klasik') return -0.05;
  const edgeFade = Math.max(0, Math.min(1, (17.2 - r) / 3.2));
  let h = 0;

  if (themeId === 'konoha' || themeId === 'taman') {
    const hills = Math.sin(x * 0.28) * Math.cos(z * 0.28) * 1.45 + Math.cos((x + z) * 0.2) * 0.65;
    const riverValley = Math.exp(-(x * x) / 11) * -1.45;
    h = (hills + riverValley + 0.35) * edgeFade;
  } else if (themeId === 'naga' || themeId === 'purba') {
    const ridges = Math.abs(Math.sin(x * 0.25) * Math.cos(z * 0.25)) * 2.2;
    const canyon = Math.exp(-((x - Math.sin(z * 0.25) * 3.0) ** 2) / 9) * -1.55;
    h = (ridges + canyon + 0.25) * edgeFade;
  } else if (themeId === 'salju') {
    const peaks = Math.abs(Math.sin(x * 0.26 + 0.5) * Math.sin(z * 0.26)) * 2.4;
    const iceValley = Math.exp(-(z * z) / 14) * -1.25;
    h = (peaks + iceValley + 0.2) * edgeFade;
  } else if (themeId === 'laut' || themeId === 'bikinibottom' || themeId === 'pantai') {
    const dunes = Math.sin(x * 0.24) * Math.cos(z * 0.24) * 1.15;
    const trench = Math.exp(-(r * r) / 38) * -1.15;
    h = (dunes + trench + 0.25) * edgeFade;
  } else if (themeId === 'kota' || themeId === 'balap') {
    const plaza = Math.sin(x * 0.22) * Math.cos(z * 0.22) * 0.65;
    const underpass = Math.exp(-(x * x) / 12) * -0.95;
    h = (plaza + underpass + 0.15) * edgeFade;
  } else {
    h = (Math.sin(x * 0.26) * Math.cos(z * 0.26) * 1.35 + 0.2) * edgeFade;
  }

  const near = getNearestPathInfo(x, z);
  if (near.dist < 2.25) {
    const maxSafeY = near.y - 0.36;
    if (h > maxSafeY) {
      const blend = Math.max(0, Math.min(1, (2.25 - near.dist) / 1.15));
      h = THREE.MathUtils.lerp(h, maxSafeY, blend);
    }
  }
  return h;
}

function buildSculptedTerrain(theme) {
  const rings = 22;
  const segs = 48;
  const maxR = 17.35;
  const positions = [0, getTerrainHeightAt(theme.id, 0, 0, 0), 0];
  const uvs = [0.5, 0.5];
  const indices = [];

  for (let rIdx = 1; rIdx <= rings; rIdx++) {
    const r = (rIdx / rings) * maxR;
    for (let s = 0; s < segs; s++) {
      const theta = (s / segs) * Math.PI * 2;
      const x = Math.cos(theta) * r;
      const z = Math.sin(theta) * r;
      const y = getTerrainHeightAt(theme.id, x, z, r);
      positions.push(x, y, z);
      uvs.push(0.5 + (x / (maxR * 2)), 0.5 + (z / (maxR * 2)));
    }
  }

  for (let s = 0; s < segs; s++) {
    const next = (s + 1) % segs;
    indices.push(0, 1 + next, 1 + s);
  }
  for (let rIdx = 1; rIdx < rings; rIdx++) {
    const rowA = 1 + (rIdx - 1) * segs;
    const rowB = 1 + rIdx * segs;
    for (let s = 0; s < segs; s++) {
      const next = (s + 1) % segs;
      indices.push(rowA + s, rowA + next, rowB + s, rowA + next, rowB + next, rowB + s);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    map: createIslandTopTexture(theme),
    roughness: theme.id === 'salju' ? 0.28 : 0.65,
    flatShading: ['naga', 'purba', 'salju', 'angkasa'].includes(theme.id)
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  worldGroup.add(mesh);

  if (currentBoardMode === 'petualangan') {
    const isLava = theme.id === 'naga' || theme.id === 'purba';
    const isIce = theme.id === 'salju';
    const isWater = ['konoha', 'taman', 'pantai', 'laut', 'bikinibottom'].includes(theme.id);
    if (isLava || isIce || isWater) {
      const valleyMat = isLava
        ? new THREE.MeshBasicMaterial({ map: createLavaTexture(), transparent: true, opacity: 0.92 })
        : new THREE.MeshStandardMaterial({
            color: isIce ? 0x7dd3fc : 0x0ea5e9,
            roughness: 0.14,
            metalness: 0.18,
            transparent: true,
            opacity: isIce ? 0.85 : 0.78
          });
      const valleyPlane = new THREE.Mesh(new THREE.CircleGeometry(16.6, 40), valleyMat);
      valleyPlane.rotation.x = -Math.PI / 2;
      valleyPlane.position.y = -0.32;
      worldGroup.add(valleyPlane);
    }
  }
}

// =========================================================================
// HELPER ORNAMEN 3D NYATA
// =========================================================================
function addSnowyPine(x, z, sc = 1.0) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.20, 0.8, 8), new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 }));
  trunk.position.y = 0.4;
  const greenMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.75 });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
  const c1 = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.35, 8), greenMat); c1.position.y = 1.3; c1.castShadow = true;
  const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.72, 1.15, 8), greenMat); c2.position.y = 2.15;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.75, 8), snowMat); cap.position.y = 2.75;
  g.add(trunk, c1, c2, cap);
  const gy = getTerrainHeightAt(currentThemeId, x, z, Math.hypot(x, z));
  g.position.set(x, gy - 0.08, z); g.scale.setScalar(sc);
  worldGroup.add(g);
}

function addSnowman(x, z, rotY = 0) {
  const g = new THREE.Group();
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 });
  const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.55, 14, 14), whiteMat); b1.position.y = 0.52; b1.castShadow = true;
  const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.38, 14, 14), whiteMat); b2.position.y = 1.25;
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.07, 8, 16), new THREE.MeshStandardMaterial({ color: 0xef4444 }));
  scarf.rotation.x = Math.PI / 2; scarf.position.y = 1.0;
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.28, 8), new THREE.MeshStandardMaterial({ color: 0xf97316 }));
  nose.rotation.x = Math.PI / 2; nose.position.set(0, 1.26, 0.42);
  const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.06, 14), darkMat); hatBrim.position.y = 1.58;
  const hatTop = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.38, 14), darkMat); hatTop.position.y = 1.78;
  g.add(b1, b2, scarf, nose, hatBrim, hatTop);
  const gy = getTerrainHeightAt(currentThemeId, x, z, Math.hypot(x, z));
  g.position.set(x, gy - 0.05, z); g.rotation.y = rotY;
  worldGroup.add(g);
}

function addBeachUmbrella(x, z, colorHex) {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.9, 8), new THREE.MeshStandardMaterial({ color: 0xfef3c7 }));
  pole.position.y = 0.95;
  const top = new THREE.Mesh(new THREE.ConeGeometry(1.15, 0.48, 8), new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.55 }));
  top.position.y = 1.92; top.castShadow = true;
  const mat = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.04, 1.45), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 }));
  mat.position.set(0.55, 0.04, 0.2);
  g.add(pole, top, mat);
  const gy = getTerrainHeightAt(currentThemeId, x, z, Math.hypot(x, z));
  g.position.set(x, gy - 0.02, z); g.rotation.y = (x + z);
  worldGroup.add(g);
}

function addTorchPillar(x, z, height = 2.0) {
  const g = new THREE.Group();
  const stone = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.36, height, 6), new THREE.MeshStandardMaterial({ color: 0x292524, roughness: 0.85 }));
  stone.position.y = height / 2; stone.castShadow = true;
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.22, 0.28, 8), new THREE.MeshStandardMaterial({ color: 0x44403c }));
  bowl.position.y = height + 0.1;
  const fire = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.65, 8), new THREE.MeshBasicMaterial({ color: 0xf97316 }));
  fire.position.y = height + 0.48;
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
  core.position.y = height + 0.36;
  g.add(stone, bowl, fire, core);
  const gy = getTerrainHeightAt(currentThemeId, x, z, Math.hypot(x, z));
  g.position.set(x, gy - 0.05, z);
  worldGroup.add(g);
}

function addFlowerCluster(x, z, seed = 0) {
  const g = new THREE.Group();
  const cols = [0xf43f5e, 0xfacc15, 0xc084fc, 0x38bdf8, 0xfb923c];
  const bush = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.75 }));
  bush.scale.set(1.2, 0.6, 1.2); bush.position.y = 0.2;
  g.add(bush);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + seed;
    const fl = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), new THREE.MeshBasicMaterial({ color: cols[(seed + i) % cols.length] }));
    fl.position.set(Math.cos(a) * 0.34, 0.44, Math.sin(a) * 0.34);
    g.add(fl);
  }
  const gy = getTerrainHeightAt(currentThemeId, x, z, Math.hypot(x, z));
  g.position.set(x, gy - 0.04, z);
  worldGroup.add(g);
}

function addToriiGate(x, z, rotY = 0, sc = 1.0) {
  const g = new THREE.Group();
  const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 });
  const pL = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 2.6, 10), redMat); pL.position.set(-1.05, 1.3, 0);
  const pR = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 2.6, 10), redMat); pR.position.set( 1.05, 1.3, 0);
  const bar1 = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.22, 0.24), redMat); bar1.position.y = 2.45;
  const cap = new THREE.Mesh(new THREE.BoxGeometry(3.15, 0.16, 0.30), darkMat); cap.position.y = 2.62;
  const bar2 = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.16, 0.18), redMat); bar2.position.y = 1.98;
  g.add(pL, pR, bar1, cap, bar2);
  const gy = getTerrainHeightAt(currentThemeId, x, z, Math.hypot(x, z));
  g.position.set(x, gy - 0.05, z); g.rotation.y = rotY; g.scale.setScalar(sc);
  worldGroup.add(g);
}

function addStreetLamp(x, z, glowColor = 0x38bdf8) {
  const g = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.3 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 2.6, 8), poleMat); pole.position.y = 1.3;
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.07, 0.07), poleMat); arm.position.set(0.24, 2.55, 0);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), new THREE.MeshBasicMaterial({ color: glowColor })); bulb.position.set(0.46, 2.46, 0);
  g.add(pole, arm, bulb);
  const gy = getTerrainHeightAt(currentThemeId, x, z, Math.hypot(x, z));
  g.position.set(x, gy - 0.05, z);
  worldGroup.add(g);
}

function addGiantDonut(x, z, frostingColor) {
  const g = new THREE.Group();
  const dough = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.28, 12, 22), new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.65 }));
  dough.position.y = 0.85; dough.castShadow = true;
  const icing = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.24, 10, 22), new THREE.MeshStandardMaterial({ color: frostingColor, roughness: 0.25 }));
  icing.position.set(0, 0.90, 0.06);
  g.add(dough, icing);
  const gy = getTerrainHeightAt(currentThemeId, x, z, Math.hypot(x, z));
  g.position.set(x, gy - 0.02, z); g.rotation.y = x * 0.7;
  worldGroup.add(g);
}

function addCupcake(x, z, creamColor) {
  const g = new THREE.Group();
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.42, 0.65, 14), new THREE.MeshStandardMaterial({ color: 0xfb7185, roughness: 0.6 }));
  cup.position.y = 0.34; cup.castShadow = true;
  const cream = new THREE.Mesh(new THREE.SphereGeometry(0.58, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.65), new THREE.MeshStandardMaterial({ color: creamColor, roughness: 0.35 }));
  cream.position.y = 0.65;
  const cherry = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.2 }));
  cherry.position.y = 1.24;
  g.add(cup, cream, cherry);
  const gy = getTerrainHeightAt(currentThemeId, x, z, Math.hypot(x, z));
  g.position.set(x, gy - 0.04, z);
  worldGroup.add(g);
}

function addTreasureChest(x, z, rotY = 0) {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.7 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.8, roughness: 0.2 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.62, 0.78), wood); base.position.y = 0.31;
  const lid = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.24, 0.78), wood); lid.position.set(0, 0.76, -0.26); lid.rotation.x = -0.55;
  const coins = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), gold); coins.scale.set(1.2, 0.5, 0.8); coins.position.y = 0.62;
  const trim = new THREE.Mesh(new THREE.BoxGeometry(1.20, 0.10, 0.82), gold); trim.position.y = 0.32;
  g.add(base, lid, coins, trim);
  const gy = getTerrainHeightAt(currentThemeId, x, z, Math.hypot(x, z));
  g.position.set(x, gy - 0.04, z); g.rotation.y = rotY;
  worldGroup.add(g);
}

function populateInteriorLandmarks(theme) {
  if (currentBoardMode === 'klasik') return;

  const candidates = [];
  for (let gx = -11.4; gx <= 11.4; gx += 2.85) {
    for (let gz = -11.4; gz <= 11.4; gz += 2.85) {
      const r = Math.hypot(gx, gz);
      if (r > 13.0 || r < 1.9) continue;
      if (!isNearPathXZ(gx, gz, 1.85)) {
        candidates.push([gx, gz]);
      }
    }
  }

  candidates.forEach(([x, z], idx) => {
    const groundY = getTerrainHeightAt(theme.id, x, z, Math.hypot(x, z));
    if (groundY < -0.35) return;

    if (theme.id === 'kota') {
      if (idx % 3 === 0) {
        addStreetLamp(x, z, idx % 2 === 0 ? 0x38bdf8 : 0xfacc15);
      } else {
        const h = 2.4 + (idx % 4) * 1.35;
        const w = 1.35 + (idx % 2) * 0.35;
        const cols = ['#1e293b', '#0f172a', '#1e3a8a', '#334155'];
        const lits = ['#38bdf8', '#fef08a', '#f472b6', '#a5f3fc'];
        const bGroup = new THREE.Group();
        const bld = new THREE.Mesh(
          new THREE.BoxGeometry(w, h, w),
          new THREE.MeshStandardMaterial({
            map: createBuildingWindowTexture(cols[idx % cols.length], lits[idx % lits.length]),
            roughness: 0.28,
            metalness: 0.45
          })
        );
        bld.position.y = h / 2; bld.castShadow = true;
        bGroup.add(bld);
        const neonStrip = new THREE.Mesh(
          new THREE.BoxGeometry(w + 0.08, 0.12, w + 0.08),
          new THREE.MeshBasicMaterial({ color: idx % 2 === 0 ? 0x38bdf8 : 0xf472b6 })
        );
        neonStrip.position.y = h - 0.15;
        const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.9, 6), new THREE.MeshStandardMaterial({ color: 0x94a3b8 }));
        ant.position.y = h + 0.45;
        bGroup.add(neonStrip, ant);
        bGroup.position.set(x, groundY - 0.1, z);
        worldGroup.add(bGroup);
      }
    } else if (theme.id === 'balap') {
      if (idx % 3 === 0) {
        const tireG = new THREE.Group();
        for (let t = 0; t < 3; t++) {
          const tire = new THREE.Mesh(
            new THREE.TorusGeometry(0.32, 0.13, 8, 16),
            new THREE.MeshStandardMaterial({ color: t % 2 === 0 ? 0xef4444 : 0xffffff, roughness: 0.6 })
          );
          tire.rotation.x = Math.PI / 2; tire.position.y = 0.14 + t * 0.24;
          tireG.add(tire);
        }
        tireG.position.set(x, groundY - 0.04, z);
        worldGroup.add(tireG);
      } else if (idx % 3 === 1) {
        addStreetLamp(x, z, 0xfef08a);
      } else {
        const fg = new THREE.Group();
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 2.2, 8), new THREE.MeshStandardMaterial({ color: 0xe2e8f0 }));
        pole.position.y = 1.1;
        const flag = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.42, 0.05), new THREE.MeshStandardMaterial({ color: idx % 2 === 0 ? 0xef4444 : 0xfacc15 }));
        flag.position.set(0.38, 1.95, 0);
        fg.add(pole, flag); fg.position.set(x, groundY - 0.04, z); fg.rotation.y = idx;
        worldGroup.add(fg);
      }
    } else if (theme.id === 'konoha') {
      if (idx % 4 === 0) {
        const lg = new THREE.Group();
        const stMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85 });
        const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.30, 0.8, 6), stMat); base.position.y = 0.4;
        const lightBox = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.34, 0.34), new THREE.MeshBasicMaterial({ color: 0xfef08a })); lightBox.position.y = 0.96;
        const roof = new THREE.Mesh(new THREE.ConeGeometry(0.48, 0.28, 6), stMat); roof.position.y = 1.25;
        lg.add(base, lightBox, roof); lg.position.set(x, groundY - 0.04, z);
        worldGroup.add(lg);
      } else {
        const tree = new THREE.Group();
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 1.35, 8), new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 }));
        trunk.position.y = 0.68;
        const crown = new THREE.Mesh(
          new THREE.SphereGeometry(0.95, 12, 12),
          new THREE.MeshStandardMaterial({ color: idx % 2 === 0 ? 0xf9a8d4 : 0x16a34a, roughness: 0.68 })
        );
        crown.position.y = 1.75; crown.castShadow = true;
        tree.add(trunk, crown); tree.position.set(x, groundY - 0.08, z);
        worldGroup.add(tree);
      }
    } else if (theme.id === 'taman') {
      if (idx % 2 === 0) {
        addFlowerCluster(x, z, idx);
      } else {
        const tree = new THREE.Group();
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 1.25, 8), new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 }));
        trunk.position.y = 0.62;
        const c1 = new THREE.Mesh(new THREE.SphereGeometry(0.88, 12, 12), new THREE.MeshStandardMaterial({ color: idx % 3 === 0 ? 0x4ade80 : 0x16a34a, roughness: 0.7 }));
        c1.position.y = 1.65; c1.castShadow = true;
        tree.add(trunk, c1); tree.position.set(x, groundY - 0.08, z);
        worldGroup.add(tree);
      }
    } else if (theme.id === 'purba') {
      if (idx % 3 === 0) {
        const nest = new THREE.Group();
        const egg = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 12), new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.45 }));
        egg.scale.set(0.85, 1.25, 0.85); egg.position.y = 0.46;
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.14, 8, 14), new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 }));
        ring.rotation.x = Math.PI / 2; ring.position.y = 0.14;
        nest.add(egg, ring); nest.position.set(x, groundY - 0.04, z);
        worldGroup.add(nest);
      } else {
        const fern = new THREE.Group();
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.26, 1.5, 8), new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.9 }));
        trunk.position.y = 0.75;
        const crown = new THREE.Mesh(new THREE.ConeGeometry(1.05, 2.1, 7), new THREE.MeshStandardMaterial({ color: idx % 2 === 0 ? 0x365314 : 0x4d7c0f, roughness: 0.75 }));
        crown.position.y = 1.9;
        fern.add(trunk, crown); fern.position.set(x, groundY - 0.08, z);
        worldGroup.add(fern);
      }
    } else if (theme.id === 'laut' || theme.id === 'bikinibottom') {
      if (idx % 4 === 0) {
        const kelpMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.55 });
        const kg = new THREE.Group();
        for (let k = 0; k < 3; k++) {
          const leaf = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 1.9 + k * 0.4, 8), kelpMat);
          leaf.position.set((k - 1) * 0.22, 0.95, 0); leaf.rotation.z = (k - 1) * 0.16;
          kg.add(leaf);
        }
        kg.position.set(x, groundY - 0.08, z);
        worldGroup.add(kg);
      } else {
        const cols = [0xf43f5e, 0xf97316, 0xa855f7, 0x10b981, 0xfacc15];
        const coral = new THREE.Group();
        const cMat = new THREE.MeshStandardMaterial({ color: cols[idx % cols.length], roughness: 0.45 });
        for (let b = 0; b < 4; b++) {
          const br = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.22, 1.4 + (b % 2) * 0.65, 8), cMat);
          br.position.set((b - 1.5) * 0.22, 0.75, (b % 2 - 0.5) * 0.2);
          br.rotation.z = (b - 1.5) * 0.22;
          coral.add(br);
        }
        coral.position.set(x, groundY - 0.08, z);
        worldGroup.add(coral);
      }
    } else if (theme.id === 'naga') {
      if (idx % 2 === 0) {
        addTorchPillar(x, z, 1.7 + (idx % 3) * 0.4);
      } else {
        const spire = new THREE.Mesh(
          new THREE.ConeGeometry(0.75, 2.2 + (idx % 3) * 0.9, 6),
          new THREE.MeshStandardMaterial({ color: 0x292524, roughness: 0.85 })
        );
        spire.position.set(x, groundY + 1.0, z);
        worldGroup.add(spire);
      }
    } else if (theme.id === 'salju') {
      if (idx % 3 === 0) {
        addSnowyPine(x, z, 0.88 + (idx % 2) * 0.18);
      } else if (idx % 3 === 1) {
        addSnowman(x, z, idx * 0.9);
      } else {
        const crys = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.65, 0),
          new THREE.MeshStandardMaterial({ color: 0x7dd3fc, roughness: 0.18, metalness: 0.2 })
        );
        crys.scale.set(0.7, 1.8 + (idx % 2) * 0.7, 0.7);
        crys.position.set(x, groundY + 0.85, z);
        worldGroup.add(crys);
      }
    } else if (theme.id === 'permen') {
      const cols = [0xf43f5e, 0x38bdf8, 0xa855f7, 0xfacc15, 0x34d399];
      if (idx % 3 === 0) {
        addGiantDonut(x, z, cols[idx % cols.length]);
      } else if (idx % 3 === 1) {
        addCupcake(x, z, cols[(idx + 2) % cols.length]);
      } else {
        const lolli = new THREE.Group();
        const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.8, 8), new THREE.MeshStandardMaterial({ color: 0xffffff }));
        stick.position.y = 0.9;
        const head = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.28, 18), new THREE.MeshStandardMaterial({ color: cols[idx % cols.length], roughness: 0.25 }));
        head.rotation.x = Math.PI / 2; head.position.y = 1.95;
        lolli.add(stick, head); lolli.position.set(x, groundY - 0.05, z); lolli.rotation.y = idx * 0.8;
        worldGroup.add(lolli);
      }
    } else if (theme.id === 'angkasa') {
      if (idx % 2 === 0) {
        const rock = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.68, 0),
          new THREE.MeshStandardMaterial({ color: 0x6366f1, roughness: 0.4, metalness: 0.45 })
        );
        rock.position.set(x, groundY + 1.2 + (idx % 3) * 0.5, z);
        worldGroup.add(rock);
      } else {
        const beacon = new THREE.Group();
        const base = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.45, 1.2, 8), new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.7 }));
        base.position.y = 0.6;
        const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), new THREE.MeshBasicMaterial({ color: idx % 3 === 0 ? 0x22d3ee : 0xe879f9 }));
        orb.position.y = 1.55;
        beacon.add(base, orb); beacon.position.set(x, groundY - 0.04, z);
        worldGroup.add(beacon);
      }
    } else if (theme.id === 'pantai') {
      const umbCols = [0xef4444, 0xfacc15, 0x38bdf8, 0xf472b6, 0x22c55e];
      if (idx % 2 === 0) {
        addBeachUmbrella(x, z, umbCols[idx % umbCols.length]);
      } else {
        addPalmTree(x, z, idx * 1.1);
      }
    }
  });
}

// =========================================================================
// TEKSTUR PROSEDURAL & JALUR SOLID
// =========================================================================
function createIslandTopTexture(theme) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  const palettes = {
    bikinibottom: ['#fde68a', '#f59e0b', 'rgba(14,165,233,0.18)'],
    konoha:       ['#86efac', '#16a34a', 'rgba(21,128,61,0.18)'],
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

  ctx.strokeStyle = accentC;
  ctx.lineWidth = 4;
  for (let r = 48; r <= 240; r += 48) {
    ctx.beginPath();
    ctx.arc(256, 256, r, 0, Math.PI * 2);
    ctx.stroke();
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

function createRoadRibbonGeometry(curve, segments = 240, halfWidth = 0.88, thickness = 0.26) {
  const pts = curve.getSpacedPoints(segments);
  const positions = [], uvs = [], indices = [];
  for (let i = 0; i <= segments; i++) {
    const p = pts[i], prev = pts[Math.max(0, i - 1)], next = pts[Math.min(segments, i + 1)];
    let tx = next.x - prev.x, tz = next.z - prev.z;
    const len = Math.hypot(tx, tz) || 1;
    tx /= len; tz /= len;
    const rx = -tz, rz = tx, yTop = p.y - 0.05, yBot = yTop - thickness, vCoord = i / segments;
    positions.push(
      p.x - rx * halfWidth, yTop, p.z - rz * halfWidth,
      p.x + rx * halfWidth, yTop, p.z + rz * halfWidth,
      p.x + rx * halfWidth, yBot, p.z + rz * halfWidth,
      p.x - rx * halfWidth, yBot, p.z - rz * halfWidth
    );
    uvs.push(0, vCoord, 1, vCoord, 1, vCoord, 0, vCoord);
  }
  for (let i = 0; i < segments; i++) {
    const a = i * 4, b = (i + 1) * 4;
    indices.push(a + 0, a + 1, b + 0, a + 1, b + 1, b + 0);
    indices.push(a + 1, a + 2, b + 1, a + 2, b + 2, b + 1);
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
    cloud.position.set((i - 2.5) * 9.0, 12.6 + (i % 3) * 1.4, -18 - (i % 2) * 5);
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
  const baseY = getTerrainHeightAt(currentThemeId, x, z, Math.hypot(x, z));
  g.position.set(x, baseY - 0.08, z); g.rotation.y = rotY; worldGroup.add(g);
}

// =========================================================================
// 12 LINGKUNGAN ARENA 3D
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
  const islandBase = new THREE.Mesh(
    new THREE.CylinderGeometry(17.5, 15.6, 1.4, isCrystalIsland ? 10 : 48),
    new THREE.MeshStandardMaterial({ color: theme.islandHex, roughness: 0.65 })
  );
  islandBase.position.y = -0.95; islandBase.receiveShadow = true;
  worldGroup.add(islandBase);

  buildSculptedTerrain(theme);
  populateInteriorLandmarks(theme);

  const rimTorus = new THREE.Mesh(
    new THREE.TorusGeometry(17.45, 0.26, 10, isCrystalIsland ? 10 : 48),
    new THREE.MeshStandardMaterial({ color: theme.frameHex, roughness: 0.35, metalness: 0.15 })
  );
  rimTorus.rotation.x = Math.PI / 2;
  rimTorus.position.y = -0.18;
  worldGroup.add(rimTorus);

  const dirt = new THREE.Mesh(
    new THREE.CylinderGeometry(15.5, 11.4, 2.0, isCrystalIsland ? 10 : 36),
    new THREE.MeshStandardMaterial({ color: theme.dirtHex, roughness: 0.72 })
  );
  dirt.position.y = -2.6; worldGroup.add(dirt);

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

    const kk = new THREE.Group();
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.75 });
    const kkBody = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 2.8, 16, 1, false, 0, Math.PI), woodMat);
    kkBody.rotation.z = Math.PI / 2; kkBody.position.y = 0.2;
    const kkGlass = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.1, 0.12), new THREE.MeshStandardMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.75 }));
    kkGlass.position.set(0, 0.65, 1.45);
    const kkSign = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.55, 0.12), new THREE.MeshStandardMaterial({ color: 0xfacc15 }));
    kkSign.position.set(0, 2.2, 0.4);
    kk.add(kkBody, kkGlass, kkSign);
    kk.position.set(-12.8, -0.05, -9.2); kk.rotation.y = 0.6;
    worldGroup.add(kk);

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

    const flowerCols = [0xf472b6, 0x38bdf8, 0xa3e635, 0xfacc15, 0xc084fc];
    for (let i = 0; i < 8; i++) {
      const fc = new THREE.Group(), fMat = new THREE.MeshBasicMaterial({ color: flowerCols[i % flowerCols.length], transparent: true, opacity: 0.65 });
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2;
        const pet = new THREE.Mesh(new THREE.SphereGeometry(0.95, 10, 10), fMat);
        pet.scale.set(1, 1, 0.28); pet.position.set(Math.cos(a) * 1.15, Math.sin(a) * 1.15, 0); fc.add(pet);
      }
      fc.position.set((i - 3.5) * 8.0, 12.6 + (i % 3) * 1.5, -18 - (i % 2) * 4);
      fc.userData = { speed: 0.30 + (i % 3) * 0.14 };
      worldGroup.add(fc); floatingObjects.push(fc);
    }

    const jfMat = new THREE.MeshStandardMaterial({ color: 0xf472b6, emissive: 0xdb2777, emissiveIntensity: 0.3, roughness: 0.25 });
    for (let i = 0; i < 6; i++) {
      const jf = new THREE.Group();
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.45, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), jfMat);
      jf.add(dome);
      for (let t = -1; t <= 1; t++) {
        const tent = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.02, 0.72, 6), jfMat);
        tent.position.set(t * 0.16, -0.35, 0); jf.add(tent);
      }
      jf.userData = { radius: 13.8 + (i % 3) * 1.1, height: 3.4 + i * 0.75, speed: 0.42 + i * 0.08, angle: i * 1.05, bobAmp: 0.48 };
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

    cliff.position.set(0, -0.05, -16.8);
    worldGroup.add(cliff);

    const mansion = new THREE.Group();
    const redWall = new THREE.MeshStandardMaterial({ color: 0xc83e54, roughness: 0.45 });
    const yellowRoof = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.42 });
    const t1 = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.65, 1.45, 24), redWall); t1.position.y = 0.72;
    const r1 = new THREE.Mesh(new THREE.CylinderGeometry(2.25, 2.85, 0.55, 24), yellowRoof); r1.position.y = 1.65;
    const t2 = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 2.05, 1.15, 24), redWall); t2.position.y = 2.45;
    const r2 = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 2.25, 0.50, 24), yellowRoof); r2.position.y = 3.22;
    const t3 = new THREE.Mesh(new THREE.CylinderGeometry(1.30, 1.45, 0.95, 24), redWall); t3.position.y = 3.90;
    const kanjiDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.56, 0.56, 0.14, 24),
      [redWall, new THREE.MeshBasicMaterial({ map: createFireKanjiTexture() }), redWall]
    );
    kanjiDisc.rotation.x = Math.PI / 2; kanjiDisc.position.set(0, 3.88, 1.42);
    mansion.add(t1, r1, t2, r2, t3, kanjiDisc);
    mansion.position.set(0, -0.05, -13.1);
    worldGroup.add(mansion);

    addToriiGate(-13.8, -5.5, Math.PI / 2, 1.15);
    addToriiGate( 13.8, -5.5, -Math.PI / 2, 1.15);

    const ramen = new THREE.Group();
    const rBody = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.8, 2.0), new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.7 }));
    rBody.position.y = 0.9;
    const rRoof = new THREE.Mesh(new THREE.ConeGeometry(2.2, 0.95, 4), new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.5 }));
    rRoof.rotation.y = Math.PI / 4; rRoof.position.y = 2.25;
    const curtain = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.55, 0.12), new THREE.MeshStandardMaterial({ color: 0xdc2626 }));
    curtain.position.set(0, 1.35, 1.05);
    ramen.add(rBody, rRoof, curtain);
    ramen.position.set(-12.5, -0.05, 8.8); ramen.rotation.y = 0.7;
    worldGroup.add(ramen);

    addClouds(0xffffff);
    addAmbientParticleField('sakura', 260, 0xfbcfe8, 0.28);
  } else if (theme.id === 'balap') {
    const kerbOuter = new THREE.Mesh(new THREE.RingGeometry(16.3, 17.0, 48), new THREE.MeshStandardMaterial({ map: createKerbTexture(28), roughness: 0.4, side: THREE.DoubleSide }));
    kerbOuter.rotation.x = -Math.PI / 2; kerbOuter.position.y = 0.02;
    worldGroup.add(kerbOuter);

    const standMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.3 });
    const crowdColors = [0xef4444, 0x3b82f6, 0xfacc15, 0x22c55e, 0xf472b6, 0xffffff];
    [[-14.2, 0.2, Math.PI / 2], [0, -14.2, 0], [14.2, -3.5, -Math.PI / 2]].forEach(([gx, gz, ry]) => {
      const stand = new THREE.Group();
      for (let step = 0; step < 3; step++) {
        const tier = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.45, 0.75), standMat);
        tier.position.set(0, 0.22 + step * 0.42, -step * 0.65); stand.add(tier);
        for (let p = -2.2; p <= 2.2; p += 0.68) {
          const fan = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), new THREE.MeshStandardMaterial({ color: crowdColors[Math.floor(Math.random() * crowdColors.length)] }));
          fan.position.set(p, 0.56 + step * 0.42, -step * 0.65); stand.add(fan);
        }
      }
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(5.9, 0.18, 2.3), roofMat); canopy.position.set(0, 2.65, -0.7); canopy.rotation.x = 0.14;
      stand.add(canopy); stand.position.set(gx, -0.02, gz); stand.rotation.y = ry; worldGroup.add(stand);
    });

    const blimp = new THREE.Group();
    const bBody = new THREE.Mesh(new THREE.SphereGeometry(1.4, 18, 16), new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.3 }));
    bBody.scale.set(1.8, 0.9, 0.9);
    const bStripe = new THREE.Mesh(new THREE.CylinderGeometry(1.28, 1.28, 0.45, 18), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
    bStripe.rotation.z = Math.PI / 2;
    blimp.add(bBody, bStripe);
    blimp.userData = { radius: 15.5, height: 10.5, speed: 0.22, angle: 0.5, bobAmp: 0.45 };
    worldGroup.add(blimp); orbitObjects.push(blimp);

    addClouds(0xffffff);
  } else if (theme.id === 'kota') {
    const neonRing = new THREE.Mesh(new THREE.RingGeometry(13.6, 13.85, 48), new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide }));
    neonRing.rotation.x = -Math.PI / 2; neonRing.position.y = 0.02; worldGroup.add(neonRing);
    const starGeo = new THREE.BufferGeometry(), sv = [];
    for (let i = 0; i < 240; i++) sv.push((Math.random()-0.5)*105, 11+Math.random()*32, (Math.random()-0.5)*105);
    starGeo.setAttribute('position', new THREE.Float32BufferAttribute(sv, 3));
    worldGroup.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xe0f2fe, size: 0.28 })));

    const tower = new THREE.Group();
    const tBase = new THREE.Mesh(new THREE.BoxGeometry(3.0, 7.6, 2.4), new THREE.MeshStandardMaterial({ map: createBuildingWindowTexture('#1e3a8a', '#38bdf8'), roughness: 0.22, metalness: 0.55 }));
    tBase.position.y = 3.8;
    const tBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.45, 16, 16), new THREE.MeshBasicMaterial({ color: 0x38bdf8 })); tBeacon.position.set(0, 8.0, 0);
    const helipad = new THREE.Mesh(new THREE.RingGeometry(0.65, 0.88, 24), new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide }));
    helipad.rotation.x = -Math.PI / 2; helipad.position.y = 7.62;
    tower.add(tBase, tBeacon, helipad); tower.position.set(0, -0.05, -14.2); worldGroup.add(tower);

    [[-12.2,-10.4,2.3,5.8,'#1e293b','#fef08a'],[-14.2,-3.5,2.2,4.8,'#334155','#38bdf8'],[-13.8,4.2,2.2,5.2,'#1e293b','#facc15'],[12.2,-10.4,2.3,6.2,'#1e293b','#38bdf8'],[14.2,-3.2,2.2,4.8,'#334155','#fef08a'],[-6.5,-13.8,2.2,5.2,'#1e293b','#f472b6'],[6.5,-13.8,2.2,5.5,'#0f172a','#38bdf8']].forEach(([bx,bz,bw,bh,col,lit]) => {
      const bld = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bw), new THREE.MeshStandardMaterial({ map: createBuildingWindowTexture(col, lit), roughness: 0.3, metalness: 0.4 }));
      bld.position.set(bx, bh/2 - 0.05, bz); worldGroup.add(bld);
    });
    for (let i = 0; i < 3; i++) {
      const drone = new THREE.Group();
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.45, 16, 16), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.7 })); body.scale.set(1.2, 0.55, 1.5);
      const glow = new THREE.Mesh(new THREE.TorusGeometry(0.50, 0.06, 8, 20), new THREE.MeshBasicMaterial({ color: i === 0 ? 0x38bdf8 : (i === 1 ? 0xef4444 : 0xfacc15) })); glow.rotation.x = Math.PI / 2;
      drone.add(body, glow); drone.userData = { radius: 13.8 + i * 1.1, height: 6.2 + i * 1.2, speed: 0.42 + i * 0.14, angle: i * 2.1, bobAmp: 0.35 };
      worldGroup.add(drone); orbitObjects.push(drone);
    }
  } else if (theme.id === 'laut') {
    const waveRing = new THREE.Mesh(new THREE.RingGeometry(17.5, 24.0, 48), new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.25, transparent: true, opacity: 0.62, side: THREE.DoubleSide }));
    waveRing.rotation.x = -Math.PI / 2; waveRing.position.y = -0.18; worldGroup.add(waveRing);

    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x99f6e4, roughness: 0.4, metalness: 0.15 });
    [[-13.5, -9.5, 4.6], [13.5, -9.5, 5.0], [-14.2, 6.5, 3.8], [13.8, 6.2, 4.0]].forEach(([px, pz, ph]) => {
      const col = new THREE.Group();
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, ph, 12), pillarMat); shaft.position.y = ph / 2;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.35, 1.25), pillarMat); cap.position.y = ph;
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 12), new THREE.MeshBasicMaterial({ color: 0xfef08a })); orb.position.y = ph + 0.5;
      col.add(shaft, cap, orb); col.position.set(px, -0.05, pz); worldGroup.add(col);
    });

    addTreasureChest(-11.2, 10.2, 0.6);
    addTreasureChest( 11.4, -11.0, -0.7);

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
      fish.add(fBody, fTail); fish.userData = { radius: 13.0 + (i % 3) * 1.2, height: 3.4 + i * 0.65, speed: 0.45 + i * 0.08, angle: i * 1.05, bobAmp: 0.38 };
      worldGroup.add(fish); orbitObjects.push(fish);
    }
    addAmbientParticleField('bubbles', 240, 0xe0f2fe, 0.30);
  } else if (theme.id === 'pantai') {
    const ocean = new THREE.Mesh(new THREE.RingGeometry(17.2, 27.0, 48), new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.2, side: THREE.DoubleSide }));
    ocean.rotation.x = -Math.PI / 2; ocean.position.y = -0.25; worldGroup.add(ocean);
    [[-12.2,-10.5,0.4],[12.0,-10.2,2.5],[-11.8,10.6,-0.8],[13.5,-3.0,3.1],[-14.0,1.2,0.1]].forEach(([px,pz,ry]) => addPalmTree(px, pz, ry));

    const lh = new THREE.Group();
    for (let s = 0; s < 5; s++) {
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.75 - s * 0.09, 0.84 - s * 0.09, 0.95, 16), new THREE.MeshStandardMaterial({ color: s % 2 === 0 ? 0xef4444 : 0xffffff }));
      seg.position.y = 0.48 + s * 0.95; seg.castShadow = true; lh.add(seg);
    }
    const lhLight = new THREE.Mesh(new THREE.SphereGeometry(0.45, 14, 14), new THREE.MeshBasicMaterial({ color: 0xfef08a })); lhLight.position.y = 5.1;
    lh.add(lhLight); lh.position.set(0, -0.05, -14.2); worldGroup.add(lh);

    addBeachUmbrella(-7.5, -12.6, 0xef4444);
    addBeachUmbrella( 7.5, -12.6, 0x38bdf8);

    const ship = new THREE.Group(), hullMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.6 });
    const hull = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.7, 2.8), hullMat); hull.position.y = 0.35;
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 3.0, 10), hullMat); mast.position.y = 1.7;
    const sail = new THREE.Mesh(new THREE.PlaneGeometry(1.85, 1.55), new THREE.MeshStandardMaterial({ color: 0xffffff, side: THREE.DoubleSide })); sail.position.set(0, 1.95, 0.14);
    ship.add(hull, mast, sail); ship.userData = { radius: 18.2, height: -0.15, speed: 0.24, angle: 0.8, bobAmp: 0.15 };
    worldGroup.add(ship); orbitObjects.push(ship); addClouds(0xffffff);
  } else if (theme.id === 'purba') {
    const volcano = new THREE.Group();
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 4.4, 6.4, 14), new THREE.MeshStandardMaterial({ color: 0x44403c, roughness: 0.9 })); cone.position.y = 3.2;
    const lavaPool = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 0.2, 16), new THREE.MeshBasicMaterial({ color: 0xf97316 })); lavaPool.position.y = 6.35;
    volcano.add(cone, lavaPool); volcano.position.set(0, -0.05, -14.8); worldGroup.add(volcano);

    const boneMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.65 });
    for (let r = 0; r < 4; r++) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.16, 8, 16, Math.PI), boneMat);
      rib.position.set(-13.4, 0.1, -6.0 + r * 1.1); rib.rotation.y = Math.PI / 2;
      worldGroup.add(rib);
    }

    [[-12.4,-10.6],[12.4,-10.6],[-14.2,1.8],[13.8,-3.5],[-11.4,10.6]].forEach(([tx,tz], idx) => addPalmTree(tx, tz, idx * 1.1));
    addAmbientParticleField('fireflies', 180, 0xd9f99d, 0.28);
  } else if (theme.id === 'naga') {
    const lavaRing = new THREE.Mesh(new THREE.RingGeometry(17.2, 22.0, 48), new THREE.MeshBasicMaterial({ map: createLavaTexture(), side: THREE.DoubleSide }));
    lavaRing.rotation.x = -Math.PI / 2; lavaRing.position.y = -0.25; worldGroup.add(lavaRing);

    [[-6.5,-13.5],[6.5,-13.5],[-14.5,-2.5],[14.2,5.5],[-11.0,10.8]].forEach(([tx, tz]) => addTorchPillar(tx, tz, 2.5));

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
    const fountain = new THREE.Group();
    const stMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4 });
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.4, 0.5, 24), stMat); basin.position.y = 0.25;
    const water = new THREE.Mesh(new THREE.CylinderGeometry(1.95, 1.95, 0.52, 24), new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.15 })); water.position.y = 0.28;
    const mid = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, 1.6, 14), stMat); mid.position.y = 0.9;
    const topCup = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.45, 0.35, 18), stMat); topCup.position.y = 1.7;
    fountain.add(basin, water, mid, topCup); fountain.position.set(0, -0.05, -14.0); worldGroup.add(fountain);

    spots.forEach(([tx, tz], idx) => {
      const tree = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 1.35, 12), new THREE.MeshStandardMaterial({ color: 0x78350f })); trunk.position.y = 0.68;
      const c1 = new THREE.Mesh(new THREE.SphereGeometry(1.15, 16, 16), new THREE.MeshStandardMaterial({ color: idx % 2 === 0 ? 0x16a34a : 0x22c55e })); c1.position.y = 1.95;
      tree.add(trunk, c1); tree.position.set(tx, -0.05, tz); worldGroup.add(tree);
      addFlowerCluster(tx * 0.92, tz * 0.92 + 1.1, idx);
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
    addGiantDonut(0, -14.2, 0xf43f5e);
    addCupcake(-9.5, -11.8, 0x38bdf8);
    addCupcake( 9.5, -11.8, 0xfacc15);
    addClouds(0xfff1f2);
  } else if (theme.id === 'salju') {
    const castle = new THREE.Group(), iceMat = new THREE.MeshStandardMaterial({ color: 0xbae6fd, roughness: 0.15, transparent: true, opacity: 0.9 });
    [[-1.8, 3.0], [0, 4.6], [1.8, 3.0]].forEach(([tx, th]) => {
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.7, th, 8), iceMat); t.position.set(tx, th / 2, 0);
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.74, 1.6, 8), new THREE.MeshStandardMaterial({ color: 0x38bdf8 })); sp.position.set(tx, th + 0.8, 0);
      castle.add(t, sp);
    });
    castle.position.set(0, -0.05, -14.2); worldGroup.add(castle);

    const igloo = new THREE.Group();
    const igDome = new THREE.Mesh(new THREE.SphereGeometry(1.65, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xf0f9ff, roughness: 0.4 }));
    const igDoor = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.9, 12, 1, false, 0, Math.PI), new THREE.MeshStandardMaterial({ color: 0xe0f2fe }));
    igDoor.rotation.z = Math.PI / 2; igDoor.position.set(0, 0.1, 1.4);
    igloo.add(igDome, igDoor); igloo.position.set(-12.2, -0.05, -9.8); igloo.rotation.y = 0.7;
    worldGroup.add(igloo);

    addSnowman(11.8, -10.4, -0.6);
    addSnowman(-12.0, 9.6, 0.8);
    [[-14.2,-2.2],[14.2,-3.2],[-6.8,-13.6],[6.8,-13.6]].forEach(([px, pz]) => addSnowyPine(px, pz, 1.15));

    addClouds(0xffffff); addAmbientParticleField('snow', 260, 0xffffff, 0.25);
  } else if (theme.id === 'angkasa') {
    const starGeo = new THREE.BufferGeometry(), starVerts = [];
    for (let i = 0; i < 450; i++) starVerts.push((Math.random()-0.5)*110, 4+Math.random()*40, (Math.random()-0.5)*110);
    starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starVerts, 3));
    worldGroup.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xfef08a, size: 0.32 })));
    const orbitRing = new THREE.Mesh(new THREE.RingGeometry(15.2, 15.45, 64), new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.45, side: THREE.DoubleSide }));
    orbitRing.rotation.x = -Math.PI / 2; orbitRing.position.y = 0.05; worldGroup.add(orbitRing);

    const saturn = new THREE.Group();
    const sBall = new THREE.Mesh(new THREE.SphereGeometry(2.2, 22, 22), new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45 }));
    const sRing = new THREE.Mesh(new THREE.RingGeometry(2.8, 4.1, 36), new THREE.MeshBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0.65, side: THREE.DoubleSide }));
    sRing.rotation.x = Math.PI / 2.4;
    saturn.add(sBall, sRing); saturn.position.set(-14.0, 8.2, -14.5);
    worldGroup.add(saturn);

    const rocket = new THREE.Group();
    const rBody = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.72, 3.2, 16), new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.5 })); rBody.position.y = 1.6;
    const rNose = new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.3, 16), new THREE.MeshStandardMaterial({ color: 0xef4444 })); rNose.position.y = 3.85;
    const rWin = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 12), new THREE.MeshBasicMaterial({ color: 0x38bdf8 })); rWin.position.set(0, 2.2, 0.52);
    rocket.add(rBody, rNose, rWin); rocket.position.set(12.2, -0.05, -11.4); worldGroup.add(rocket);

    for (let u = 0; u < 3; u++) {
      const ufo = new THREE.Group();
      const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 1.0, 0.3, 22), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7 }));
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.50, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: u === 0 ? 0x22d3ee : (u === 1 ? 0xa3e635 : 0xf472b6) })); dome.position.y = 0.14;
      ufo.add(saucer, dome); ufo.userData = { radius: 14.5 + u * 1.4, height: 6.2 + u * 1.2, speed: 0.48 - u * 0.10, angle: u * 2.1, bobAmp: 0.45 };
      worldGroup.add(ufo); orbitObjects.push(ufo);
    }
  }
}

// =========================================================================
// PAPAN 10x10 (KLASIK) & JALUR SOLID NANJAK-TURUN + PIJAKAN 1-100 MIRING
// =========================================================================
function createTileTexture(num, theme, modeShape = 'tile') {
  const canvas = document.createElement('canvas'); canvas.width = 256; canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const act = actionTiles[num];
  const useJetpackChasm = isJetpackChasmArena(theme.id);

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
    if (useJetpackChasm) {
      ctx.fillText(ld.isMega ? '🌈🚀' : (ld.oneTime ? '💎🚀' : '🚀'), 128, 194);
    } else {
      ctx.fillText(ld.isMega ? '🌈🪜' : (ld.oneTime ? '💎🪜' : '🪜'), 128, 194);
    }
  }
  else if (SNAKE_MAP[num]) {
    if (useJetpackChasm) {
      ctx.fillText(SNAKE_MAP[num].isBoss ? '👑🕳️' : '🕳️', 128, 194);
    } else {
      ctx.fillText(SNAKE_MAP[num].isBoss ? '👑🐍' : '🐍', 128, 194);
    }
  }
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

  const roadGeo = createRoadRibbonGeometry(currentPathCurve, 260, 0.92, 0.26);
  const roadMesh = new THREE.Mesh(
    roadGeo,
    new THREE.MeshStandardMaterial({ map: createRoadRibbonTexture(theme), roughness: 0.42, side: THREE.DoubleSide })
  );
  roadMesh.receiveShadow = true; roadMesh.castShadow = true;
  boardGroup.add(roadMesh);

  const pillarMat = new THREE.MeshStandardMaterial({ color: theme.frameHex, roughness: 0.45, metalness: 0.15 });
  for (let i = 0; i < 100; i += 4) {
    const p = tilePositions[i];
    const groundY = Math.min(-0.4, getTerrainHeightAt(theme.id, p.x, p.z, Math.hypot(p.x, p.z)));
    const topY = p.y - 0.30;
    const h = topY - groundY;
    if (h > 0.35) {
      const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, h, 10), pillarMat);
      pil.position.set(p.x, groundY + h / 2, p.z);
      pil.castShadow = true;
      boardGroup.add(pil);
    }
  }

  const normalPadGeo = new THREE.PlaneGeometry(0.96, 0.96);
  normalPadGeo.rotateX(-Math.PI / 2);
  const bigPadGeo = new THREE.PlaneGeometry(1.32, 1.32);
  bigPadGeo.rotateX(-Math.PI / 2);
  const worldUp = new THREE.Vector3(0, 1, 0);

  for (let i = 1; i <= 100; i++) {
    const pos = getTilePosition(i);
    const prevP = getTilePosition(Math.max(1, i - 1));
    const nextP = getTilePosition(Math.min(100, i + 1));
    const fwd = new THREE.Vector3().subVectors(nextP, prevP);
    if (fwd.lengthSq() < 0.0001) fwd.set(0, 0, 1); else fwd.normalize();
    const rightV = new THREE.Vector3().crossVectors(worldUp, fwd);
    if (rightV.lengthSq() < 0.0001) rightV.set(1, 0, 0); else rightV.normalize();
    const normV = new THREE.Vector3().crossVectors(fwd, rightV).normalize();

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
    pad.position.copy(pos).addScaledVector(normV, -0.025);
    const basisMat = new THREE.Matrix4().makeBasis(rightV, normV, fwd);
    pad.quaternion.setFromRotationMatrix(basisMat);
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
// MODEL 3D JETPACK (ALA WORMS 3D) & TANGGA BERGERAK
// =========================================================================
function createJetpack3D(isMega = false, isOneTime = false) {
  const g = new THREE.Group();
  const tankCol = isMega ? 0xfacc15 : (isOneTime ? 0xf472b6 : 0xe2e8f0);
  const accentCol = isMega ? 0x38bdf8 : (isOneTime ? 0xfef08a : 0xef4444);

  const tankMat = new THREE.MeshStandardMaterial({ color: tankCol, metalness: 0.72, roughness: 0.22 });
  const accentMat = new THREE.MeshStandardMaterial({ color: accentCol, metalness: 0.45, roughness: 0.28 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 });
  const flameMat = new THREE.MeshBasicMaterial({ color: isMega ? 0x38bdf8 : 0xf97316 });

  const flames = [];
  [-0.14, 0.14].forEach(tx => {
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 0.44, 12), tankMat);
    tank.position.set(tx, 0.04, 0); tank.castShadow = true;
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.10, 12, 10), accentMat);
    cap.position.set(tx, 0.26, 0);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.108, 0.108, 0.08, 12), accentMat);
    band.position.set(tx, 0.06, 0);
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.095, 0.12, 10), darkMat);
    nozzle.position.set(tx, -0.22, 0);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.26, 8), flameMat);
    flame.rotation.x = Math.PI;
    flame.position.set(tx, -0.38, 0);
    g.add(tank, cap, band, nozzle, flame);
    flames.push(flame);
  });

  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.10), darkMat);
  bridge.position.set(0, 0.08, 0.04);
  g.add(bridge);
  g.userData.flames = flames;
  return g;
}
window.createJetpack3D = createJetpack3D;

function buildLadders(theme) {
  clearGroup(laddersGroup);
  ladderPaths = {};
  animatedLadders = [];

  const useJetpack = isJetpackChasmArena(theme.id);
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
    const arcH = isMega ? Math.max(3.6, ladder.arcHeight || 3.6) : Math.max(useJetpack ? 2.6 : 1.1, ladder.arcHeight || 0.8);
    const dir = new THREE.Vector3().subVectors(end, start), length = dir.length();
    if (length < 0.2) return;
    const right = new THREE.Vector3().crossVectors(dir.clone().normalize(), up);
    if (right.lengthSq() < 0.001) right.set(1, 0, 0); else right.normalize();

    const mid = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
    mid.y = Math.max(start.y, end.y) + arcH;
    const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
    ladderPaths[ladder.start] = { startVec: start.clone(), endVec: end.clone(), curve, isMega, oneTime: isOneTime, isJetpack: useJetpack };

    const ladderSubGroup = new THREE.Group();

    // MODE JETPACK (WORMS 3D) untuk Arena Angkasa, Kota, Balap, Naga
    if (useJetpack) {
      const jpCol = isMega ? 0xfacc15 : (isOneTime ? 0xf472b6 : 0x38bdf8);
      const startPad = new THREE.Mesh(
        new THREE.TorusGeometry(0.56, 0.055, 10, 24),
        new THREE.MeshBasicMaterial({ color: jpCol })
      );
      startPad.rotation.x = Math.PI / 2;
      startPad.position.set(start.x, start.y + 0.03, start.z);
      ladderSubGroup.add(startPad);

      const endPad = new THREE.Mesh(
        new THREE.TorusGeometry(0.46, 0.045, 10, 24),
        new THREE.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.82 })
      );
      endPad.rotation.x = Math.PI / 2;
      endPad.position.set(end.x, end.y + 0.03, end.z);
      ladderSubGroup.add(endPad);

      const jetpackMesh = createJetpack3D(isMega, isOneTime);
      jetpackMesh.position.set(start.x, start.y + 0.68, start.z);
      jetpackMesh.scale.setScalar(isMega ? 1.18 : 1.0);
      ladderSubGroup.add(jetpackMesh);

      // Titik jalur terbang bercahaya tipis agar pemain tahu arah tujuan Jetpack
      const dotGeo = new THREE.SphereGeometry(0.075, 8, 8);
      const dotMat = new THREE.MeshBasicMaterial({ color: jpCol, transparent: true, opacity: 0.65 });
      for (let s = 1; s <= 7; s++) {
        const pt = curve.getPointAt(s / 8);
        const dot = new THREE.Mesh(dotGeo, dotMat);
        dot.position.copy(pt);
        ladderSubGroup.add(dot);
      }

      const pulseOrb = new THREE.Mesh(
        new THREE.SphereGeometry(isMega ? 0.16 : 0.12, 10, 10),
        new THREE.MeshBasicMaterial({ color: 0xfef08a })
      );
      ladderSubGroup.add(pulseOrb);

      laddersGroup.add(ladderSubGroup);
      animatedLadders.push({
        group: ladderSubGroup,
        curve,
        startPos: start.clone(),
        endPos: end.clone(),
        pulseOrb,
        jetpackMesh,
        portalMesh: startPad,
        endPortalMesh: endPad,
        isMega,
        isOneTime,
        isJetpack: true,
        phase: lIdx * 1.1
      });
      return;
    }

    // MODE TANGGA KLASIK 3D (Tetap dipertahankan!)
    const useRail = isMega ? megaRailMat : (isOneTime ? oneTimeRailMat : railMat);
    const useRung = isMega ? megaRungMat : (isOneTime ? oneTimeRungMat : rungMat);
    const rungMeshes = [];
    let portalMesh = null;

    const pulseOrb = new THREE.Mesh(
      new THREE.SphereGeometry(isMega ? 0.16 : 0.11, 12, 12),
      new THREE.MeshBasicMaterial({ color: isMega ? 0xfef08a : (isOneTime ? 0xf472b6 : 0x38bdf8) })
    );
    ladderSubGroup.add(pulseOrb);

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
      isJetpack: false,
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

    if (ld.jetpackMesh) {
      ld.jetpackMesh.position.y = ld.startPos.y + 0.68 + Math.sin(elapsed * 3.4 + ld.phase) * 0.14;
      ld.jetpackMesh.rotation.y = elapsed * 1.8 + ld.phase;
      if (ld.jetpackMesh.userData.flames) {
        const flSc = 0.75 + Math.sin(elapsed * 18 + ld.phase) * 0.30;
        ld.jetpackMesh.userData.flames.forEach(f => f.scale.set(1, flSc, 1));
      }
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
    if (ld.endPortalMesh) {
      ld.endPortalMesh.scale.setScalar(1.0 + Math.sin(elapsed * 4 + ld.phase + 1) * 0.10);
    }
  }
}

// =========================================================================
// ULAR 3D & LUBANG JURANG PUSARAN (CHASM VORTEX TUNNEL)
// =========================================================================
function createChasmVortexTexture(isBoss = false) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);

  const g = ctx.createRadialGradient(128, 128, 14, 128, 128, 124);
  g.addColorStop(0.0, '#020617');
  g.addColorStop(0.45, isBoss ? '#450a0a' : '#1e1b4b');
  g.addColorStop(0.78, isBoss ? '#dc2626' : '#7c3aed');
  g.addColorStop(1.0, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(128, 128, 124, 0, Math.PI * 2); ctx.fill();

  // Garis pusaran spiral
  ctx.strokeStyle = isBoss ? '#facc15' : '#c084fc';
  ctx.lineWidth = 6;
  for (let arm = 0; arm < 4; arm++) {
    ctx.beginPath();
    for (let s = 0; s < 40; s++) {
      const f = s / 40;
      const ang = arm * (Math.PI / 2) + f * Math.PI * 2.2;
      const rad = 16 + f * 96;
      const px = 128 + Math.cos(ang) * rad;
      const py = 128 + Math.sin(ang) * rad;
      if (s === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  return new THREE.CanvasTexture(c);
}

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

  const useChasm = isJetpackChasmArena(theme.id);

  SNAKES.forEach((snake, idx) => {
    const isBoss = !!snake.isBoss;
    const start = getTilePosition(snake.start), end = getTilePosition(snake.end);
    const dir = new THREE.Vector3().subVectors(end, start);
    const len = dir.length();
    const perp = new THREE.Vector3(-dir.z, 0, dir.x);
    if (perp.lengthSq() < 0.001) perp.set(1, 0, 0); else perp.normalize();

    // MODE LUBANG JURANG (TEROWONGAN BERKELOK) untuk Arena Angkasa, Kota, Balap, Naga
    if (useChasm) {
      const swayDir = snake.swayDir || (idx % 2 === 0 ? 1 : -1);
      const pts = [];
      const segs = 16;
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const pt = new THREE.Vector3().lerpVectors(start, end, t);
        // Lintasan jatuh berkelok-kelok turun ke bawah papan lalu melontar naik di lubang keluar
        const dip = Math.sin(t * Math.PI) * (isBoss ? -2.2 : -1.4);
        const twist = Math.sin(t * Math.PI * 3.5) * swayDir * Math.min(1.6, Math.max(0.85, len * 0.18)) * Math.sin(t * Math.PI);
        pt.addScaledVector(perp, twist);
        pt.y += dip + 0.05;
        pts.push(pt);
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      snakeCurves[snake.start] = curve;

      const chasmGroup = new THREE.Group();
      const holeRad = isBoss ? 0.68 : 0.56;

      // Lubang masuk (Pusaran jurang gelap)
      const vortexTex = createChasmVortexTexture(isBoss);
      const vortexDisc = new THREE.Mesh(
        new THREE.CircleGeometry(holeRad, 28),
        new THREE.MeshBasicMaterial({ map: vortexTex, transparent: true, depthWrite: false })
      );
      vortexDisc.rotation.x = -Math.PI / 2;
      vortexDisc.position.set(start.x, start.y + 0.03, start.z);
      chasmGroup.add(vortexDisc);

      const outerRing = new THREE.Mesh(
        new THREE.TorusGeometry(holeRad, 0.065, 10, 26),
        new THREE.MeshBasicMaterial({ color: isBoss ? 0xef4444 : 0xa855f7 })
      );
      outerRing.rotation.x = Math.PI / 2;
      outerRing.position.set(start.x, start.y + 0.05, start.z);
      chasmGroup.add(outerRing);

      // Batu tajam pinggiran jurang
      const rockMat = new THREE.MeshStandardMaterial({ color: isBoss ? 0x450a0a : 0x1e293b, roughness: 0.85 });
      for (let r = 0; r < 6; r++) {
        const a = (r / 6) * Math.PI * 2;
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.24, 5), rockMat);
        spike.position.set(start.x + Math.cos(a) * (holeRad + 0.05), start.y + 0.11, start.z + Math.sin(a) * (holeRad + 0.05));
        chasmGroup.add(spike);
      }

      // Lubang keluar di kotak tujuan
      const exitRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.46, 0.045, 10, 24),
        new THREE.MeshBasicMaterial({ color: isBoss ? 0xf97316 : 0xc084fc, transparent: true, opacity: 0.85 })
      );
      exitRing.rotation.x = Math.PI / 2;
      exitRing.position.set(end.x, end.y + 0.04, end.z);
      chasmGroup.add(exitRing);

      const exitPit = new THREE.Mesh(
        new THREE.CircleGeometry(0.42, 20),
        new THREE.MeshBasicMaterial({ color: 0x020617, transparent: true, opacity: 0.88 })
      );
      exitPit.rotation.x = -Math.PI / 2;
      exitPit.position.set(end.x, end.y + 0.03, end.z);
      chasmGroup.add(exitPit);

      // Cincin terowongan transparan samar di sepanjang kurva jatuh
      const tunnelMat = new THREE.MeshBasicMaterial({ color: isBoss ? 0xef4444 : 0xa855f7, transparent: true, opacity: 0.25 });
      for (let s = 1; s < 7; s++) {
        const t = s / 7;
        const pt = curve.getPointAt(t);
        const tan = curve.getTangentAt(t);
        const tRing = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.025, 6, 16), tunnelMat);
        tRing.position.copy(pt);
        tRing.lookAt(pt.clone().add(tan));
        chasmGroup.add(tRing);
      }

      snakesGroup.add(chasmGroup);
      animatedSnakes.push({
        startTile: snake.start,
        headPos: start.clone(),
        isChasm: true,
        isBoss,
        vortexDisc,
        outerRing,
        exitRing,
        phase: idx * 1.2
      });
      return;
    }

    // MODE ULAR KLASIK 3D (Tetap dipertahankan!)
    const [colorA, colorB] = isBoss ? ['#dc2626', '#7f1d1d'] : theme.snakePalettes[idx % theme.snakePalettes.length];
    start.y += isBoss ? 0.28 : 0.18; end.y += 0.06;

    const swayDir = snake.swayDir || (idx % 2 === 0 ? 1 : -1);
    const waves = snake.waves || (isBoss ? 3.0 : (2.0 + (idx % 3) * 0.5));
    const swayAmp = swayDir * Math.min(1.45, Math.max(0.72, len * 0.16));
    const arcY = Math.max(1.2, snake.arcHeight || (isBoss ? 2.1 : 1.2));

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
      isChasm: false,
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
  if (!sn || sn.isChasm) return;
  sn.bulgeU = bulgeU;
  sn.bulgeAmp = bulgeAmp;
}

function clearSnakeDigestBulge(snakeStartTile) {
  const sn = animatedSnakes.find(a => a.startTile === snakeStartTile);
  if (!sn || sn.isChasm) return;
  sn.bulgeU = null;
  sn.bulgeAmp = 0;
}

function updateSnakesAnimation(elapsed, dt) {
  for (let s = 0; s < animatedSnakes.length; s++) {
    const sn = animatedSnakes[s];

    if (sn.isChasm) {
      if (sn.vortexDisc) sn.vortexDisc.rotation.z -= dt * (sn.isBoss ? 3.2 : 2.2);
      if (sn.outerRing) sn.outerRing.scale.setScalar(1.0 + Math.sin(elapsed * 5 + sn.phase) * 0.08);
      if (sn.exitRing) sn.exitRing.scale.setScalar(1.0 + Math.sin(elapsed * 4 + sn.phase + 1.5) * 0.08);
      continue;
    }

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

// =========================================================================
// FIX KOTAK EVOLUSI (?) & KOTAK BIRU (?!) SELALU MUNCUL & MENYALA TERANG
// =========================================================================
buildMysteryBoxes = function (presetItems = null) {
  clearGroup(mysteryBoxGroup);
  mysteryBoxes = [];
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

    // Cadangan jika kotak bebas sedikit agar kotak evolusi & biru selalu lengkap
    if (candidates.length < 14) {
      for (let t = 5; t <= 90; t++) {
        if (!candidates.includes(t) && !LADDER_MAP[t] && !SNAKE_MAP[t]) candidates.push(t);
      }
    }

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

  const evoTex = createMysteryBoxTexture();
  const surpriseTex = createSurpriseBoxTexture();
  const evoMat = new THREE.MeshStandardMaterial({
    map: evoTex,
    emissive: 0xffffff,
    emissiveMap: evoTex,
    emissiveIntensity: 0.45,
    roughness: 0.20,
    metalness: 0.16
  });
  const surpriseMat = new THREE.MeshStandardMaterial({
    map: surpriseTex,
    emissive: 0xffffff,
    emissiveMap: surpriseTex,
    emissiveIntensity: 0.48,
    roughness: 0.18,
    metalness: 0.20
  });
  const evoHaloMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.92 });
  const surpriseHaloMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.95 });
  const boxGeo = createRoundedCubeGeometry(0.74, 0.11, 4);

  chosenItems.forEach((item, idx) => {
    const isSurprise = item.kind === 'surprise';
    const pos = getTilePosition(item.tile);
    const grp = new THREE.Group();
    const cube = new THREE.Mesh(boxGeo, isSurprise ? surpriseMat : evoMat);
    cube.position.y = 0.72;
    cube.castShadow = true;
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.50, 0.048, 10, 24),
      isSurprise ? surpriseHaloMat : evoHaloMat
    );
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 0.08;
    grp.add(cube, halo);
    grp.position.set(pos.x, pos.y + 0.12, pos.z);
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
};

// Pastikan saat ganti arena di tengah main, kotak evolusi & biru tidak tertimpa Jetpack/Jurang
const _origApplyThemeBoxSafe = applyTheme;
applyTheme = function (themeId) {
  _origApplyThemeBoxSafe(themeId);
  if (Array.isArray(mysteryBoxes) && mysteryBoxes.length > 0) {
    const blocked = new Set([1, 100]);
    LADDERS.forEach(l => { blocked.add(l.start); blocked.add(l.end); });
    SNAKES.forEach(s => { blocked.add(s.start); blocked.add(s.end); });
    Object.keys(actionTiles).forEach(k => blocked.add(Number(k)));
    const usedTiles = new Set();

    mysteryBoxes.forEach(mb => {
      if (mb.collected || !mb.mesh) return;
      if (blocked.has(mb.tile) || usedTiles.has(mb.tile)) {
        for (let t = 5; t <= 90; t++) {
          if (!blocked.has(t) && !usedTiles.has(t)) {
            mb.tile = t;
            break;
          }
        }
      }
      usedTiles.add(mb.tile);
      const mp = getTilePosition(mb.tile);
      mb.mesh.position.set(mp.x, mp.y + 0.12, mp.z);
    });
  }
};
