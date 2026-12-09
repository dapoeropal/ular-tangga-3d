// =========================================================================
// 10 LINTASAN 3D LEGA, ULAR-TANGGA ANTI-KUSUT, 10 ARENA, DADU & MYSTERY BOX
// =========================================================================
const CUP_HOME = new THREE.Vector3(13.8, 0.22, 5.8);
let tilePositions = [];
let currentPathCurve = null;

// Generator Lintasan S-Curve / Slalom / Pendakian (5 Jalur Lebar & Lega!)
function makeSerpentineCurve(lanes, xSpan, zSpan, waveAmp, waveFreq, elevFn, vertical = false, circularClip = false) {
  const pts = [];
  const laneGap = (zSpan * 2) / (lanes - 1);

  for (let row = 0; row < lanes; row++) {
    const dir = row % 2 === 0 ? 1 : -1;
    const baseCross = zSpan - row * laneGap;
    const maxLong = circularClip
      ? Math.max(5.2, Math.sqrt(Math.max(28, 12.2 * 12.2 - baseCross * baseCross)) - 0.7)
      : xSpan;

    const samples = 12;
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
      const bulge = dir * (maxLong + 1.15);
      const uTurn = (row + 1) / lanes;
      const tx = vertical ? midCross : bulge;
      const tz = vertical ? bulge : midCross;
      const ty = elevFn ? elevFn(uTurn, tx, tz) : 0.28;
      pts.push(new THREE.Vector3(tx, ty, tz));
    }
  }
  return new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.5);
}

// Generator Lintasan Spiral / Bunga / Lolipop / Orbit (3 Putaran Lega!)
function makeSpiralCurve(turns, rStart, rEnd, lobeAmp, lobeFreq, stretchX, stretchZ, elevFn) {
  const pts = [];
  const steps = 160;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const theta = u * turns * Math.PI * 2 + 0.35;
    const rBase = THREE.MathUtils.lerp(rStart, rEnd, u);
    const fade = Math.min(1, rBase / 3.5);
    const r = Math.max(0, rBase + lobeAmp * fade * Math.sin(theta * lobeFreq));
    const x = Math.cos(theta) * r * stretchX;
    const z = Math.sin(theta) * r * stretchZ;
    const y = elevFn ? elevFn(u, theta, r) : 0.28;
    pts.push(new THREE.Vector3(x, y, z));
  }
  return new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.5);
}

function buildPathLayout(themeId) {
  let curve;
  switch (themeId) {
    case 'balap':
      // Sirkuit F1 5 jalur longgar berliku S-Curve landai
      curve = makeSerpentineCurve(5, 10.4, 9.4, 0.55, 2.0, (u) => 0.28 + Math.sin(u * Math.PI * 2) * 0.14 + 0.14);
      break;
    case 'kota':
      // Jalan Layang Metropolis 5 jalur dengan jembatan landai di tengah
      curve = makeSerpentineCurve(5, 10.4, 9.4, 0.42, 1.5, (u, x) => {
        const bridge = (u > 0.22 && u < 0.78 && Math.abs(x) < 4.8) ? Math.cos((x / 4.8) * Math.PI * 0.5) * 0.72 : 0;
        return 0.28 + bridge;
      });
      break;
    case 'laut':
      // Spiral Keong Atlantis 2.95 putaran lega menuju Mutiara Tengah
      curve = makeSpiralCurve(2.95, 12.2, 0.0, 0.0, 1, 1.0, 1.0, (u) => 0.28 + u * 0.78);
      break;
    case 'pantai':
      // Peta Harta Karun Berliku 5 jalur vertikal mengikuti pantai bundar
      curve = makeSerpentineCurve(5, 10.0, 9.6, 0.48, 2.0, (u) => 0.28 + Math.sin(u * Math.PI * 3) * 0.12 + 0.12, true, true);
      break;
    case 'purba':
      // Jalur Pendakian Purba 5 jalur menanjak landai ke Gunung Berapi
      curve = makeSerpentineCurve(5, 10.2, 9.5, 0.56, 2.0, (u) => 0.28 + u * 0.95);
      break;
    case 'naga':
      // Spiral Ekor Naga 2.9 putaran lega bergelombang halus
      curve = makeSpiralCurve(2.9, 12.2, 0.0, 0.36, 5, 1.0, 1.0, (u) => 0.28 + u * 0.92);
      break;
    case 'taman':
      // Jalan Setapak Bunga 4 Kelopak lega
      curve = makeSpiralCurve(2.85, 12.0, 0.0, 0.48, 4, 1.0, 1.0, (u) => 0.28 + Math.sin(u * Math.PI * 2) * 0.16 + 0.16);
      break;
    case 'permen':
      // Spiral Lolipop dari TENGAH (1) keluar ke tepi (100)
      curve = makeSpiralCurve(2.95, 0.0, 12.1, 0.18, 6, 1.0, 1.0, (u) => 0.96 - u * 0.68);
      break;
    case 'salju':
      // Lintasan Ski Slalom 5 jalur lebar
      curve = makeSerpentineCurve(5, 10.3, 9.5, 0.68, 1.0, (u) => 0.28 + u * 0.68 + Math.sin(u * Math.PI * 4) * 0.12);
      break;
    case 'angkasa':
      // Orbit Galaksi 2.95 putaran lega melayang lembut
      curve = makeSpiralCurve(2.95, 12.0, 0.0, 0.24, 3, 1.05, 0.96, (u, th) => 0.38 + u * 0.85 + Math.sin(th * 2) * 0.18);
      break;
    default:
      curve = makeSerpentineCurve(5, 10.4, 9.4, 0.52, 2.0, () => 0.28);
  }

  currentPathCurve = curve;
  tilePositions = curve.getSpacedPoints(99);
}

// =========================================================================
// GENERATOR ULAR & TANGGA ANTI-KUSUT (KHUSUS LINTAS 1 JALUR, NOL SILANG!)
// =========================================================================
function seededRandom(seedStr) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return function () {
    h += 0x6D2B79F5;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function segmentsIntersect2D(ax, az, bx, bz, cx, cz, dx, dz) {
  const ccw = (p1x, p1z, p2x, p2z, p3x, p3z) => (p3z - p1z) * (p2x - p1x) > (p2z - p1z) * (p3x - p1x);
  return (
    ccw(ax, az, cx, cz, dx, dz) !== ccw(bx, bz, cx, cz, dx, dz) &&
    ccw(ax, az, bx, bz, cx, cz) !== ccw(ax, az, bx, bz, dx, dz)
  );
}

function generateCleanSnakesAndLadders(themeId, levelId) {
  const lv = LEVELS[levelId] || LEVELS.mudah;
  const needLadders = lv.ladderCount || 6;
  const needSnakes = lv.snakeCount || 6;
  const rng = seededRandom(`${themeId}_${levelId}_v13`);

  // Kumpulkan semua kandidat jembatan lintas 1 jalur bertetangga (jarak 2D rapi 2.6 - 6.0 unit)
  const candidates = [];
  for (let a = 4; a <= 86; a++) {
    const pA = tilePositions[a - 1];
    for (let b = a + 10; b <= Math.min(98, a + 40); b++) {
      const pB = tilePositions[b - 1];
      const dist2D = Math.hypot(pB.x - pA.x, pB.z - pA.z);
      if (dist2D >= 2.5 && dist2D <= 6.2) {
        const idealScore = Math.abs(dist2D - 4.4) + rng() * 0.55;
        candidates.push({
          low: a, high: b, dist2D,
          mx: (pA.x + pB.x) * 0.5, mz: (pA.z + pB.z) * 0.5,
          ax: pA.x, az: pA.z, bx: pB.x, bz: pB.z,
          score: idealScore
        });
      }
    }
  }

  candidates.sort((u, v) => u.score - v.score);

  const chosenLinks = [];
  const usedTiles = [];

  function isTileFree(t, minGap) {
    for (let i = 0; i < usedTiles.length; i++) {
      if (Math.abs(usedTiles[i] - t) <= minGap) return false;
    }
    return true;
  }

  function isSegmentClean(cand, minMidDist, minTileGap) {
    if (!isTileFree(cand.low, minTileGap) || !isTileFree(cand.high, minTileGap)) return false;
    for (let i = 0; i < chosenLinks.length; i++) {
      const ex = chosenLinks[i];
      if (segmentsIntersect2D(cand.ax, cand.az, cand.bx, cand.bz, ex.ax, ex.az, ex.bx, ex.bz)) return false;
      const midDist = Math.hypot(cand.mx - ex.mx, cand.mz - ex.mz);
      if (midDist < minMidDist) return false;
    }
    return true;
  }

  const totalNeed = needLadders + needSnakes;
  // Buat urutan selang-seling agar tangga & ular tersebar merata dari awal sampai akhir lintasan
  const wantTypes = [];
  let remL = needLadders, remS = needSnakes;
  while (remL > 0 || remS > 0) {
    if (remL >= remS && remL > 0) { wantTypes.push('ladder'); remL--; }
    else if (remS > 0) { wantTypes.push('snake'); remS--; }
  }

  // Bagi lintasan ke zona-zona (early -> late) supaya rapi & tidak menumpuk di satu pojok
  for (let pass = 0; pass < 3 && chosenLinks.length < totalNeed; pass++) {
    const minMidDist = pass === 0 ? 3.2 : (pass === 1 ? 2.1 : 1.3);
    const minTileGap = pass === 0 ? 2 : (pass === 1 ? 1 : 0);

    for (let slot = 0; slot < totalNeed && chosenLinks.length < totalNeed; slot++) {
      if (chosenLinks.some(c => c._slot === slot)) continue;
      const kind = wantTypes[slot];
      const zoneCenter = 8 + (slot / Math.max(1, totalNeed - 1)) * 78;
      const zoneRange = pass === 0 ? 16 : (pass === 1 ? 30 : 95);

      let picked = null;
      for (let i = 0; i < candidates.length; i++) {
        const cand = candidates[i];
        if (kind === 'ladder' && (cand.high > 94 || cand.low > 82)) continue;
        if (kind === 'snake' && (cand.high < 18 || cand.low < 4 || cand.high > 98)) continue;
        const anchor = kind === 'ladder' ? cand.low : cand.high;
        if (Math.abs(anchor - zoneCenter) > zoneRange) continue;
        if (isSegmentClean(cand, minMidDist, minTileGap)) {
          picked = cand;
          break;
        }
      }

      if (picked) {
        chosenLinks.push({ ...picked, kind, _slot: slot });
        usedTiles.push(picked.low, picked.high);
      }
    }
  }

  LADDERS = chosenLinks
    .filter(c => c.kind === 'ladder')
    .map(c => ({ start: c.low, end: c.high }));
  SNAKES = chosenLinks
    .filter(c => c.kind === 'snake')
    .map(c => ({ start: c.high, end: c.low }));

  LADDER_MAP = Object.fromEntries(LADDERS.map(l => [l.start, l]));
  SNAKE_MAP = Object.fromEntries(SNAKES.map(s => [s.start, s]));
}

function getTilePosition(tileNum) {
  const clamped = Math.max(1, Math.min(100, tileNum));
  if (tilePositions && tilePositions.length === 100) {
    return tilePositions[clamped - 1].clone();
  }
  return new THREE.Vector3(0, 0.28, 0);
}

function getCenterSafeDiceY() {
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

function initThree() {
  const container = document.getElementById('canvas-container');
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 160);
  camera.position.set(0, 18.0, 20.0);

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
  controls.maxDistance = 44;
  controls.target.set(0, 0, 0);
  controls.addEventListener('start', () => { isCameraLerping = false; });

  ambientLight = new THREE.AmbientLight(0xffffff, 0.22);
  scene.add(ambientLight);
  hemiLight = new THREE.HemisphereLight(0xffffff, 0x86efac, 0.45);
  hemiLight.position.set(0, 28, 0);
  scene.add(hemiLight);

  dirLight = new THREE.DirectionalLight(0xfffbeb, 0.84);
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
  scene.add(dirLight);

  const fillLight = new THREE.DirectionalLight(0xe0f2fe, 0.14);
  fillLight.position.set(-14, 16, -12);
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

function updateTrophyPosition() {
  if (!trophyGroup) return;
  const pos = getTilePosition(100);
  trophyGroup.position.set(pos.x, pos.y + 0.06, pos.z);
}

function applyTheme(themeId) {
  currentThemeId = themeId;
  const theme = THEMES[themeId] || THEMES.balap;
  const isDark = ['angkasa', 'naga', 'kota', 'purba', 'laut'].includes(themeId);
  scene.background = new THREE.Color(theme.skyHex);
  scene.fog = new THREE.Fog(theme.fogHex, 52, 120);
  ambientLight.intensity = isDark ? 0.30 : 0.22;
  hemiLight.intensity = isDark ? 0.50 : 0.45;
  hemiLight.color.setHex(theme.ambientColor);
  hemiLight.groundColor.setHex(theme.ambientGround);
  dirLight.color.setHex(theme.dirColor);
  dirLight.intensity = theme.dirIntensity;

  // 1. Bangun lintasan lega & hitung ular-tangga anti-silang otomatis
  buildPathLayout(themeId);
  generateCleanSnakesAndLadders(themeId, currentLevelId);
  updateTrophyPosition();

  // 2. Bangun lingkungan, jalan halus, tangga & ular elegan
  buildEnvironment(theme);
  buildBoard(theme);
  buildLadders(theme);
  buildSnakes(theme);

  // 3. Sinkronkan posisi pion & Mystery Box bila sedang main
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
  if (!currentPathCurve || tilePositions.length !== 100) buildPathLayout(theme.id);
  generateCleanSnakesAndLadders(theme.id, currentLevelId);
  buildBoard(theme);
  buildLadders(theme);
  buildSnakes(theme);
}

// =========================================================================
// TEKSTUR PROSEDURAL BERSIH & KALEM (ANTI-PUSING)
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
      ctx.fillStyle = Math.random() > 0.28 ? lightHex : '#0f172a';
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
  for (let i = 0; i < 36; i++) {
    ctx.beginPath();
    ctx.arc(Math.random() * 256, Math.random() * 256, 12 + Math.random() * 28, 0, Math.PI * 2);
    ctx.fillStyle = i % 3 === 0 ? '#facc15' : (i % 3 === 1 ? '#dc2626' : '#450a0a');
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(6, 2);
  return tex;
}

// Pita Jalan Polos Elegan & Bersih (tidak ramai garis putus-putus)
function createRoadRibbonTexture(theme) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');

  const styles = {
    balap: ['#334155', '#ef4444'],
    kota: ['#1e293b', '#38bdf8'],
    laut: ['#0369a1', '#5eead4'],
    pantai: ['#d97706', '#fef3c7'],
    purba: ['#44403c', '#84cc16'],
    naga: ['#292524', '#f97316'],
    taman: ['#fde68a', '#d97706'],
    permen: ['#fbcfe8', '#f472b6'],
    salju: ['#e0f2fe', '#38bdf8'],
    angkasa: ['#312e81', '#22d3ee']
  };
  const [fillCol, edgeCol] = styles[theme.id] || ['#475569', '#ffffff'];

  ctx.fillStyle = fillCol;
  ctx.fillRect(0, 0, 128, 128);

  // Tepi lembut di kiri-kanan jalan saja supaya jalur tampak mulus & tenang
  ctx.fillStyle = edgeCol;
  ctx.fillRect(0, 0, 12, 128);
  ctx.fillRect(116, 0, 12, 128);

  // Kilau halus di tengah jalan
  const grad = ctx.createLinearGradient(12, 0, 116, 0);
  grad.addColorStop(0, 'rgba(255,255,255,0)');
  grad.addColorStop(0.5, 'rgba(255,255,255,0.08)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(12, 0, 104, 128);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 24);
  tex.anisotropy = 4;
  return tex;
}

function createRoadRibbonGeometry(curve, segments = 220, halfWidth = 0.80, thickness = 0.18) {
  const pts = curve.getSpacedPoints(segments);
  const positions = [], uvs = [], indices = [];

  for (let i = 0; i <= segments; i++) {
    const p = pts[i];
    const prev = pts[Math.max(0, i - 1)];
    const next = pts[Math.min(segments, i + 1)];
    let tx = next.x - prev.x, tz = next.z - prev.z;
    const len = Math.hypot(tx, tz) || 1;
    tx /= len; tz /= len;
    const rx = -tz, rz = tx;

    const yTop = p.y - 0.08;
    const yBot = yTop - thickness;
    const vCoord = i / segments;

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
    indices.push(a + 0, b + 0, a + 1, a + 1, b + 0, b + 1);
    indices.push(a + 1, b + 1, a + 2, a + 2, b + 1, b + 2);
    indices.push(a + 3, a + 0, b + 3, b + 3, a + 0, b + 0);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function addAmbientParticleField(mode, count = 200, colorHex = 0xffffff, size = 0.25) {
  const geo = new THREE.BufferGeometry();
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 34;
    positions[i * 3 + 1] = Math.random() * 17;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 34;
  }
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: colorHex, size, transparent: true, opacity: 0.85 }));
  pts.userData = { mode };
  worldGroup.add(pts);
  ambientParticles.push(pts);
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
    seg.position.set(i * 0.14, 0.25 + i * 0.48, 0); seg.rotation.z = -0.18; seg.castShadow = true; g.add(seg);
  }
  const topX = 0.65, topY = 2.6;
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    const frond = new THREE.Mesh(new THREE.SphereGeometry(0.85, 12, 10), leafMat);
    frond.scale.set(1.35, 0.16, 0.42); frond.position.set(topX + Math.cos(a) * 0.8, topY - 0.12, Math.sin(a) * 0.8);
    frond.rotation.y = -a; frond.rotation.z = -0.28; frond.castShadow = true; g.add(frond);
  }
  for (let c = 0; c < 3; c++) {
    const a = (c / 3) * Math.PI * 2;
    const coco = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 10), cocoMat);
    coco.position.set(topX + Math.cos(a) * 0.22, topY - 0.22, Math.sin(a) * 0.22); g.add(coco);
  }
  g.position.set(x, -0.05, z); g.rotation.y = rotY;
  worldGroup.add(g);
}

// =========================================================================
// 10 LINGKUNGAN ARENA 3D
// =========================================================================
function buildEnvironment(theme) {
  clearGroup(worldGroup);
  floatingObjects = []; orbitObjects = []; ambientParticles = []; dragonsList = [];

  const island = new THREE.Mesh(
    new THREE.CylinderGeometry(18.0, 16.0, 1.4, 48),
    new THREE.MeshStandardMaterial({ color: theme.islandHex, roughness: theme.id === 'salju' ? 0.35 : 0.6 })
  );
  island.position.y = -0.75; island.receiveShadow = true;
  worldGroup.add(island);

  const dirt = new THREE.Mesh(
    new THREE.CylinderGeometry(15.9, 11.8, 2.0, 36),
    new THREE.MeshStandardMaterial({ color: theme.dirtHex, roughness: 0.72 })
  );
  dirt.position.y = -2.4;
  worldGroup.add(dirt);

  const spots = [
    [-12.4, -11.2], [12.2, -11.0], [-14.8, -2.5], [14.6, -3.5],
    [-11.8, 11.2], [4.6, -14.6], [-4.8, -14.6], [-14.6, 4.8]
  ];

  if (theme.id === 'balap') {
    const grassRing = new THREE.Mesh(new THREE.RingGeometry(13.0, 14.2, 48), new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.75, side: THREE.DoubleSide }));
    grassRing.rotation.x = -Math.PI / 2; grassRing.position.y = -0.03; grassRing.receiveShadow = true;
    const kerbOuter = new THREE.Mesh(new THREE.RingGeometry(16.8, 17.5, 48), new THREE.MeshStandardMaterial({ map: createKerbTexture(28), roughness: 0.4, side: THREE.DoubleSide }));
    kerbOuter.rotation.x = -Math.PI / 2; kerbOuter.position.y = -0.01;
    worldGroup.add(grassRing, kerbOuter);

    const standMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.3 });
    const crowdColors = [0xef4444, 0x3b82f6, 0xfacc15, 0x22c55e, 0xf472b6, 0xffffff];
    [[-14.6, 0.2, Math.PI / 2], [0, -14.6, 0]].forEach(([gx, gz, ry]) => {
      const stand = new THREE.Group();
      for (let step = 0; step < 3; step++) {
        const tier = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.45, 0.75), standMat);
        tier.position.set(0, 0.22 + step * 0.42, -step * 0.65); tier.castShadow = true; stand.add(tier);
        for (let p = -2.4; p <= 2.4; p += 0.68) {
          const fan = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), new THREE.MeshStandardMaterial({ color: crowdColors[Math.floor(Math.random() * crowdColors.length)] }));
          fan.position.set(p, 0.56 + step * 0.42, -step * 0.65); stand.add(fan);
        }
      }
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(6.3, 0.18, 2.3), roofMat); canopy.position.set(0, 2.65, -0.7); canopy.rotation.x = 0.14;
      [-2.8, 2.8].forEach(px => {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.6, 10), new THREE.MeshStandardMaterial({ color: 0x64748b }));
        pole.position.set(px, 1.3, -1.5); stand.add(pole);
      });
      stand.add(canopy); stand.position.set(gx, -0.02, gz); stand.rotation.y = ry; worldGroup.add(stand);
    });

    const pos100 = getTilePosition(100), pos99 = getTilePosition(99);
    const arch = new THREE.Group();
    const poleMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.3 });
    const poleL = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 2.3, 12), poleMat); poleL.position.set(-0.95, 1.15, 0);
    const poleR = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 2.3, 12), poleMat); poleR.position.set(0.95, 1.15, 0);
    const banner = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.48, 0.16), new THREE.MeshStandardMaterial({ map: createCheckeredTexture(8, 2), roughness: 0.35 })); banner.position.set(0, 2.25, 0);
    const lightBox = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.28, 0.2), new THREE.MeshStandardMaterial({ color: 0x1e293b })); lightBox.position.set(0, 2.66, 0);
    [0xef4444, 0xfacc15, 0x22c55e].forEach((col, i) => {
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 12), new THREE.MeshBasicMaterial({ color: col }));
      lamp.position.set((i - 1) * 0.28, 2.66, 0.12); arch.add(lamp);
    });
    arch.add(poleL, poleR, banner, lightBox); arch.position.copy(pos100); arch.lookAt(pos99.x, pos100.y, pos99.z);
    worldGroup.add(arch);

    const mesaMat1 = new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.85 });
    const mesaMat2 = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.8 });
    [[-12.8, -11.8, 1.25], [12.8, -11.6, 1.15]].forEach(([mx, mz, sc]) => {
      const mesa = new THREE.Group();
      const b1 = new THREE.Mesh(new THREE.CylinderGeometry(1.4*sc, 2.1*sc, 1.6*sc, 7), mesaMat1); b1.position.y = 0.8*sc;
      const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.95*sc, 1.35*sc, 1.3*sc, 7), mesaMat2); b2.position.y = 2.05*sc;
      mesa.add(b1, b2); mesa.position.set(mx, -0.05, mz); worldGroup.add(mesa);
    });
    addClouds(0xffffff);

  } else if (theme.id === 'kota') {
    const neonRing = new THREE.Mesh(new THREE.RingGeometry(14.0, 14.25, 48), new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide }));
    neonRing.rotation.x = -Math.PI / 2; neonRing.position.y = -0.01; worldGroup.add(neonRing);

    const starGeo = new THREE.BufferGeometry(), sv = [];
    for (let i = 0; i < 260; i++) sv.push((Math.random()-0.5)*105, 11+Math.random()*32, (Math.random()-0.5)*105);
    starGeo.setAttribute('position', new THREE.Float32BufferAttribute(sv, 3));
    worldGroup.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xe0f2fe, size: 0.28 })));

    const tower = new THREE.Group();
    const towerMat = new THREE.MeshStandardMaterial({ map: createBuildingWindowTexture('#1e3a8a', '#38bdf8'), roughness: 0.22, metalness: 0.55 });
    const tBase = new THREE.Mesh(new THREE.BoxGeometry(3.0, 6.8, 2.4), towerMat); tBase.position.y = 3.4; tBase.castShadow = true;
    const tDeck = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.3, 0.35, 24), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.6 })); tDeck.position.set(0, 5.6, 1.35);
    const tBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.45, 16, 16), new THREE.MeshBasicMaterial({ color: 0x38bdf8 })); tBeacon.position.set(0, 7.2, 0);
    const tRing = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.08, 10, 24), new THREE.MeshBasicMaterial({ color: 0x38bdf8 })); tRing.position.set(0, 5.8, 1.35); tRing.rotation.x = Math.PI / 2;
    tower.add(tBase, tDeck, tBeacon, tRing); tower.position.set(0, -0.05, -14.6); worldGroup.add(tower);

    [
      [-12.6, -10.8, 2.3, 5.2, '#1e293b', '#fef08a'], [-14.6, -3.5, 2.2, 4.0, '#334155', '#38bdf8'],
      [-14.2, 4.2, 2.2, 4.6, '#1e293b', '#facc15'], [-11.2, 11.8, 2.1, 3.6, '#0f172a', '#38bdf8'],
      [12.6, -10.8, 2.3, 5.6, '#1e293b', '#38bdf8'], [14.6, -3.2, 2.2, 4.2, '#334155', '#fef08a'],
      [-6.8, -14.2, 2.2, 4.4, '#1e293b', '#f472b6'], [6.8, -14.2, 2.2, 4.8, '#0f172a', '#38bdf8']
    ].forEach(([bx, bz, bw, bh, col, lit]) => {
      const bld = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bw), new THREE.MeshStandardMaterial({ map: createBuildingWindowTexture(col, lit), roughness: 0.3, metalness: 0.4 }));
      bld.position.set(bx, bh / 2 - 0.05, bz); bld.castShadow = true;
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 1.2, 8), new THREE.MeshStandardMaterial({ color: 0x94a3b8 })); ant.position.set(bx, bh + 0.5, bz);
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), new THREE.MeshBasicMaterial({ color: 0xef4444 })); dot.position.set(bx, bh + 1.1, bz);
      worldGroup.add(bld, ant, dot);
    });

    for (let i = 0; i < 3; i++) {
      const drone = new THREE.Group();
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.45, 16, 16), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.7, roughness: 0.2 })); body.scale.set(1.2, 0.55, 1.5);
      const glow = new THREE.Mesh(new THREE.TorusGeometry(0.50, 0.06, 8, 20), new THREE.MeshBasicMaterial({ color: i === 0 ? 0x38bdf8 : (i === 1 ? 0xef4444 : 0xfacc15) })); glow.rotation.x = Math.PI / 2;
      drone.add(body, glow);
      drone.userData = { radius: 14.2 + i * 1.1, height: 5.5 + i * 1.2, speed: 0.42 + i * 0.14, angle: i * 2.1, bobAmp: 0.35 };
      worldGroup.add(drone); orbitObjects.push(drone);
    }

  } else if (theme.id === 'laut') {
    const seaRing = new THREE.Mesh(new THREE.RingGeometry(13.2, 17.8, 48), new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.2, transparent: true, opacity: 0.75, side: THREE.DoubleSide }));
    seaRing.rotation.x = -Math.PI / 2; seaRing.position.y = -0.02; worldGroup.add(seaRing);

    const coralColors = [0xf43f5e, 0xf97316, 0xa855f7, 0x10b981, 0xfacc15];
    const marbleMat = new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.4 });
    spots.forEach(([cx, cz], idx) => {
      if (idx % 2 === 0) {
        const coral = new THREE.Group(), cMat = new THREE.MeshStandardMaterial({ color: coralColors[idx % coralColors.length], roughness: 0.5 });
        for (let b = 0; b < 4; b++) {
          const br = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.24, 1.5 + (b % 2) * 0.6, 10), cMat);
          br.position.set((b - 1.5) * 0.26, 0.75, (b % 2 - 0.5) * 0.26); br.rotation.z = (b - 1.5) * 0.25; coral.add(br);
        }
        coral.position.set(cx, -0.05, cz); worldGroup.add(coral);
      } else {
        const col = new THREE.Group();
        const base = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.35, 1.15), marbleMat); base.position.y = 0.17;
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, 2.7, 14), marbleMat); shaft.position.y = 1.6;
        const cap = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.3, 1.15), marbleMat); cap.position.y = 3.0;
        col.add(base, shaft, cap); col.position.set(cx, -0.05, cz); worldGroup.add(col);
      }
    });

    const clam = new THREE.Group(), shellMat = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.3 });
    const botS = new THREE.Mesh(new THREE.SphereGeometry(1.35, 20, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), shellMat); botS.scale.set(1.2, 0.6, 1.0); botS.position.y = 0.5;
    const topS = new THREE.Mesh(new THREE.SphereGeometry(1.35, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), shellMat); topS.scale.set(1.2, 0.6, 1.0); topS.position.set(0, 0.95, -0.5); topS.rotation.x = -0.85;
    const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.48, 20, 20), new THREE.MeshBasicMaterial({ color: 0xfef9c3 })); pearl.position.set(0, 0.68, 0.1);
    clam.add(botS, topS, pearl); clam.position.set(0, -0.05, -14.6); worldGroup.add(clam);

    const fishCols = [0xf97316, 0xfacc15, 0xf43f5e, 0x38bdf8, 0x4ade80];
    for (let i = 0; i < 5; i++) {
      const fish = new THREE.Group(), fMat = new THREE.MeshStandardMaterial({ color: fishCols[i], roughness: 0.3 });
      const fBody = new THREE.Mesh(new THREE.SphereGeometry(0.38, 14, 14), fMat); fBody.scale.set(0.6, 0.9, 1.6);
      const fTail = new THREE.Mesh(new THREE.ConeGeometry(0.30, 0.48, 8), fMat); fTail.rotation.x = Math.PI / 2; fTail.position.z = -0.65;
      fish.add(fBody, fTail);
      fish.userData = { radius: 14.2 + (i % 3) * 1.1, height: 2.2 + i * 0.75, speed: 0.45 + i * 0.08, angle: i * 1.25, bobAmp: 0.35 };
      worldGroup.add(fish); orbitObjects.push(fish);
    }
    addAmbientParticleField('bubbles', 190, 0xe0f2fe, 0.28);

  } else if (theme.id === 'pantai') {
    const ocean = new THREE.Mesh(new THREE.RingGeometry(13.6, 26.5, 48), new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.2, side: THREE.DoubleSide }));
    ocean.rotation.x = -Math.PI / 2; ocean.position.y = -0.25;
    const foam = new THREE.Mesh(new THREE.RingGeometry(13.2, 13.8, 48), new THREE.MeshBasicMaterial({ color: 0xe0f2fe, side: THREE.DoubleSide }));
    foam.rotation.x = -Math.PI / 2; foam.position.y = -0.22;
    worldGroup.add(ocean, foam);

    [[-12.6, -11.0, 0.4], [12.4, -10.8, 2.5], [-12.2, 11.0, -0.8], [14.0, -3.2, 3.1], [-14.4, 1.2, 0.1]].forEach(([px, pz, ry]) => addPalmTree(px, pz, ry));

    [[-4.8, -13.8], [4.8, -13.8]].forEach(([tx, tz]) => {
      const chest = new THREE.Group();
      const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.65 });
      const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.7, roughness: 0.2 });
      const box = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.9, 1.0), woodMat); box.position.y = 0.45;
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 1.6, 14, 1, false, 0, Math.PI), woodMat); lid.rotation.z = Math.PI / 2; lid.position.set(0, 1.02, -0.35); lid.rotation.x = -0.7;
      const goldPile = new THREE.Mesh(new THREE.SphereGeometry(0.58, 14, 12), goldMat); goldPile.scale.set(1.25, 0.55, 0.85); goldPile.position.set(0, 0.88, 0);
      chest.add(box, lid, goldPile); chest.position.set(tx, -0.05, tz); worldGroup.add(chest);
    });

    const ship = new THREE.Group(), hullMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.6 });
    const hull = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.7, 2.8), hullMat); hull.position.y = 0.35;
    const bow = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.1, 4), hullMat); bow.rotation.x = Math.PI / 2; bow.rotation.y = Math.PI / 4; bow.position.set(0, 0.44, 1.85);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 3.0, 10), hullMat); mast.position.y = 1.7;
    const sail = new THREE.Mesh(new THREE.PlaneGeometry(1.85, 1.55), new THREE.MeshStandardMaterial({ color: 0xffffff, side: THREE.DoubleSide })); sail.position.set(0, 1.95, 0.14);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.45), new THREE.MeshBasicMaterial({ color: 0x0f172a, side: THREE.DoubleSide })); flag.position.set(0.38, 3.0, 0);
    ship.add(hull, bow, mast, sail, flag);
    ship.userData = { radius: 18.2, height: -0.15, speed: 0.24, angle: 0.8, bobAmp: 0.15 };
    worldGroup.add(ship); orbitObjects.push(ship);
    addClouds(0xffffff);

  } else if (theme.id === 'purba') {
    const volcano = new THREE.Group();
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 4.2, 5.8, 14), new THREE.MeshStandardMaterial({ color: 0x44403c, roughness: 0.9 })); cone.position.y = 2.9; cone.castShadow = true;
    const lavaPool = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 0.2, 16), new THREE.MeshBasicMaterial({ color: 0xf97316 })); lavaPool.position.y = 5.75;
    const lavaGlow = new THREE.Mesh(new THREE.SphereGeometry(0.9, 12, 12), new THREE.MeshBasicMaterial({ color: 0xfacc15 })); lavaGlow.scale.set(1.2, 0.4, 1.2); lavaGlow.position.y = 5.8;
    volcano.add(cone, lavaPool, lavaGlow); volcano.position.set(0, -0.05, -15.2); worldGroup.add(volcano);

    [[-12.8, -11.0], [12.8, -11.0], [-14.6, 1.8], [14.2, -3.5], [-11.8, 11.0]].forEach(([tx, tz], idx) => addPalmTree(tx, tz, idx * 1.1));

    const boneMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.45 });
    const fossil = new THREE.Group();
    for (let r = 0; r < 4; r++) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(1.0 - r * 0.08, 0.12, 10, 20, Math.PI), boneMat);
      rib.position.set(0, 0.1, r * 0.7 - 1.0); fossil.add(rib);
    }
    fossil.position.set(-14.6, -0.02, -4.5); fossil.rotation.y = 0.5; worldGroup.add(fossil);
    addAmbientParticleField('fireflies', 180, 0xd9f99d, 0.28);

  } else if (theme.id === 'naga') {
    const lavaRing = new THREE.Mesh(new THREE.RingGeometry(13.2, 17.5, 48), new THREE.MeshBasicMaterial({ map: createLavaTexture(), side: THREE.DoubleSide }));
    lavaRing.rotation.x = -Math.PI / 2; lavaRing.position.y = -0.02; worldGroup.add(lavaRing);

    const dragonColors = [0xdc2626, 0xea580c, 0x9333ea, 0x16a34a];
    [[-13.0,-12.0],[13.0,-12.0],[-12.8,11.6],[12.8,-2.8]].forEach(([dx, dz], idx) => {
      const dGroup = new THREE.Group();
      const scaleMat = new THREE.MeshStandardMaterial({ color: dragonColors[idx], roughness: 0.32 });
      const bellyMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 });
      const hornMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.3 });
      const rock = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.65, 1.3, 7), new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.85 })); rock.position.y = 0.65;
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.75, 18, 18), scaleMat); body.scale.set(0.95, 1.15, 1.1); body.position.set(0, 1.85, 0);
      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.58, 14, 14), bellyMat); belly.position.set(0, 1.8, 0.36);
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 0.9, 12), scaleMat); neck.position.set(0, 2.65, 0.25); neck.rotation.x = 0.25;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 18, 18), scaleMat); head.scale.set(1.0, 0.9, 1.2); head.position.set(0, 3.15, 0.52);
      const snout = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 16), scaleMat); snout.scale.set(1.0, 0.72, 1.3); snout.position.set(0, 3.04, 1.02);
      [-0.22, 0.22].forEach(hx => {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.52, 10), hornMat); horn.position.set(hx, 3.55, 0.28); horn.rotation.x = -0.45; horn.rotation.z = hx < 0 ? 0.25 : -0.25;
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), new THREE.MeshBasicMaterial({ color: 0xfef08a })); eye.position.set(hx * 1.15, 3.24, 0.92); dGroup.add(horn, eye);
      });
      const wingGeo = new THREE.BoxGeometry(1.5, 0.08, 0.85);
      const wingL = new THREE.Mesh(wingGeo, scaleMat); wingL.position.set(-1.1, 2.35, -0.15);
      const wingR = new THREE.Mesh(wingGeo, scaleMat); wingR.position.set(1.1, 2.35, -0.15);
      const mouthRef = new THREE.Object3D(); mouthRef.position.set(0, 3.0, 1.38);

      dGroup.add(rock, body, belly, neck, head, snout, wingL, wingR, mouthRef);
      dGroup.position.set(dx, -0.05, dz); dGroup.lookAt(0, 1.4, 0);
      dGroup.userData = { wingL, wingR, mouthRef, fireTimer: idx * 1.2, breathDuration: 0 };
      worldGroup.add(dGroup); dragonsList.push(dGroup);
    });
    addAmbientParticleField('embers', 190, 0xf97316, 0.26);

  } else if (theme.id === 'taman') {
    const pond = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 2.8, 0.08, 28), new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.15 }));
    pond.position.set(0, -0.02, -14.4); worldGroup.add(pond);
    [[-0.8, -14.2], [0.9, -14.6], [0.1, -13.8]].forEach(([lx, lz]) => {
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.05, 16), new THREE.MeshStandardMaterial({ color: 0x16a34a })); pad.position.set(lx, 0.04, lz);
      const lotus = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), new THREE.MeshStandardMaterial({ color: 0xf472b6 })); lotus.position.set(lx, 0.16, lz);
      worldGroup.add(pad, lotus);
    });

    const appleMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.25 });
    spots.forEach(([tx, tz], idx) => {
      const tree = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 1.25, 12), new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 })); trunk.position.y = 0.62;
      const c1 = new THREE.Mesh(new THREE.SphereGeometry(1.1, 16, 16), new THREE.MeshStandardMaterial({ color: idx % 2 === 0 ? 0x16a34a : 0x22c55e, roughness: 0.65 })); c1.position.y = 1.85;
      tree.add(trunk, c1);
      for (let a = 0; a < 3; a++) {
        const ap = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), appleMat);
        ap.position.set(Math.cos(a * 2.1) * 0.92, 1.7 + (a % 2) * 0.35, Math.sin(a * 2.1) * 0.92); tree.add(ap);
      }
      tree.position.set(tx, -0.05, tz); worldGroup.add(tree);
    });
    addClouds(0xffffff);

  } else if (theme.id === 'permen') {
    const lolliColors = [0xf43f5e, 0x38bdf8, 0xa855f7, 0xfacc15, 0x34d399];
    spots.forEach(([tx, tz], idx) => {
      if (idx % 3 === 0) {
        const donut = new THREE.Group();
        const dough = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.38, 16, 28), new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.55 }));
        const glaze = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.35, 14, 28), new THREE.MeshStandardMaterial({ color: idx % 2 === 0 ? 0xf472b6 : 0x38bdf8, roughness: 0.2 })); glaze.position.z = 0.08;
        donut.add(dough, glaze); donut.position.set(tx, 1.2, tz); donut.lookAt(0, 1.2, 0); worldGroup.add(donut);
      } else if (idx % 3 === 1) {
        const ice = new THREE.Group();
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.58, 1.6, 16), new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.6 })); cone.rotation.x = Math.PI; cone.position.y = 0.8;
        const sc1 = new THREE.Mesh(new THREE.SphereGeometry(0.60, 16, 16), new THREE.MeshStandardMaterial({ color: 0xfbcfe8, roughness: 0.3 })); sc1.position.y = 1.7;
        const sc2 = new THREE.Mesh(new THREE.SphereGeometry(0.46, 16, 16), new THREE.MeshStandardMaterial({ color: 0x99f6e4, roughness: 0.3 })); sc2.position.y = 2.3;
        const cherry = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 12), new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.18 })); cherry.position.y = 2.8;
        ice.add(cone, sc1, sc2, cherry); ice.position.set(tx, -0.05, tz); worldGroup.add(ice);
      } else {
        const lolli = new THREE.Group();
        const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.3, 10), new THREE.MeshStandardMaterial({ color: 0xffffff })); stick.position.y = 1.15;
        const candy = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.35, 20), new THREE.MeshStandardMaterial({ color: lolliColors[idx % lolliColors.length], roughness: 0.22 })); candy.rotation.x = Math.PI / 2; candy.position.y = 2.5;
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.08, 10, 20), new THREE.MeshStandardMaterial({ color: 0xffffff })); ring.position.set(0, 2.5, 0.18);
        lolli.add(stick, candy, ring); lolli.position.set(tx, -0.05, tz); lolli.rotation.y = idx * 0.7; worldGroup.add(lolli);
      }
    });
    addClouds(0xfff1f2);

  } else if (theme.id === 'salju') {
    const iceRing = new THREE.Mesh(new THREE.RingGeometry(13.2, 17.4, 48), new THREE.MeshStandardMaterial({ color: 0x7dd3fc, roughness: 0.12, metalness: 0.25, side: THREE.DoubleSide }));
    iceRing.rotation.x = -Math.PI / 2; iceRing.position.y = -0.02; worldGroup.add(iceRing);

    const castle = new THREE.Group();
    const iceMat = new THREE.MeshStandardMaterial({ color: 0xbae6fd, roughness: 0.15, metalness: 0.28, transparent: true, opacity: 0.9 });
    const spireMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.18, metalness: 0.35 });
    [[-1.8, 2.6], [0, 4.0], [1.8, 2.6]].forEach(([tx, th]) => {
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.7, th, 8), iceMat); t.position.set(tx, th / 2, 0);
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.74, 1.6, 8), spireMat); sp.position.set(tx, th + 0.8, 0);
      castle.add(t, sp);
    });
    castle.position.set(0, -0.05, -14.6); worldGroup.add(castle);

    const igloo = new THREE.Group(), snowMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55 });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1.4, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2), snowMat);
    const door = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.9, 16), snowMat); door.rotation.x = Math.PI / 2; door.position.set(0, 0.4, 1.2);
    const warm = new THREE.Mesh(new THREE.CircleGeometry(0.42, 16), new THREE.MeshBasicMaterial({ color: 0xfef08a })); warm.position.set(0, 0.4, 1.66);
    igloo.add(dome, door, warm); igloo.position.set(-14.6, -0.05, 1.6); igloo.lookAt(0, 0, 0); worldGroup.add(igloo);

    spots.forEach(([tx, tz], idx) => {
      if (idx === 2) return;
      if (idx % 2 === 0) {
        const pine = new THREE.Group();
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.9, 8), new THREE.MeshStandardMaterial({ color: 0x78350f })); trunk.position.y = 0.45;
        const c1 = new THREE.Mesh(new THREE.ConeGeometry(1.15, 1.9, 8), new THREE.MeshStandardMaterial({ color: 0x0f766e })); c1.position.y = 1.65;
        const snowCap = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.15, 8), snowMat); snowCap.position.y = 2.45;
        pine.add(trunk, c1, snowCap); pine.position.set(tx, -0.05, tz); worldGroup.add(pine);
      } else {
        const sm = new THREE.Group();
        const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.68, 16, 16), snowMat); b1.position.y = 0.62;
        const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.46, 16, 16), snowMat); b2.position.y = 1.50;
        const nose = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.35, 8), new THREE.MeshStandardMaterial({ color: 0xf97316 })); nose.rotation.x = Math.PI / 2; nose.position.set(0, 1.50, 0.5);
        const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.4, 12), new THREE.MeshStandardMaterial({ color: 0xef4444 })); hat.position.y = 2.02;
        sm.add(b1, b2, nose, hat); sm.position.set(tx, -0.05, tz); sm.lookAt(0, 0, 0); worldGroup.add(sm);
      }
    });
    addClouds(0xffffff);
    addAmbientParticleField('snow', 240, 0xffffff, 0.24);

  } else if (theme.id === 'angkasa') {
    const starGeo = new THREE.BufferGeometry(), starVerts = [];
    for (let i = 0; i < 480; i++) starVerts.push((Math.random()-0.5)*110, 4+Math.random()*40, (Math.random()-0.5)*110);
    starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starVerts, 3));
    worldGroup.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xfef08a, size: 0.32 })));

    const neonRim = new THREE.Mesh(new THREE.RingGeometry(14.2, 14.5, 48), new THREE.MeshBasicMaterial({ color: 0x22d3ee, side: THREE.DoubleSide }));
    neonRim.rotation.x = -Math.PI / 2; neonRim.position.y = -0.01; worldGroup.add(neonRim);

    const rocket = new THREE.Group();
    const rBody = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.76, 3.0, 20), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25 })); rBody.position.y = 1.9;
    const rNose = new THREE.Mesh(new THREE.ConeGeometry(0.58, 1.2, 20), new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.25 })); rNose.position.y = 4.0;
    const rWin = new THREE.Mesh(new THREE.SphereGeometry(0.30, 14, 14), new THREE.MeshBasicMaterial({ color: 0x38bdf8 })); rWin.position.set(0, 2.3, 0.55);
    const rFlame = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.95, 14), new THREE.MeshBasicMaterial({ color: 0xf97316 })); rFlame.rotation.x = Math.PI; rFlame.position.y = 0.2;
    rocket.add(rBody, rNose, rWin, rFlame); rocket.position.set(-13.6, 0.3, -11.2); worldGroup.add(rocket);

    const planetColors = [0xf472b6, 0x38bdf8, 0xfbbf24, 0xa855f7];
    spots.slice(0, 4).forEach(([tx, tz], idx) => {
      const planet = new THREE.Group();
      const sphere = new THREE.Mesh(new THREE.SphereGeometry(1.2, 20, 20), new THREE.MeshStandardMaterial({ color: planetColors[idx], roughness: 0.4 }));
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.8, 0.15, 10, 32), new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.3 })); ring.rotation.x = Math.PI / 2.6;
      planet.add(sphere, ring); planet.position.set(tx * 1.05, 4.2 + idx * 1.1, tz * 1.05);
      planet.userData = { floatOffset: idx * 1.4, baseY: planet.position.y, spin: 0.5 };
      worldGroup.add(planet); floatingObjects.push(planet);
    });

    for (let u = 0; u < 2; u++) {
      const ufo = new THREE.Group();
      const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 1.0, 0.3, 22), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7, roughness: 0.2 }));
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.50, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: u === 0 ? 0x22d3ee : 0xa3e635 })); dome.position.y = 0.14;
      const uRing = new THREE.Mesh(new THREE.TorusGeometry(0.96, 0.06, 8, 22), new THREE.MeshBasicMaterial({ color: 0xf472b6 })); uRing.rotation.x = Math.PI / 2;
      ufo.add(saucer, dome, uRing);
      ufo.userData = { radius: 14.8 + u * 1.6, height: 5.5 + u * 1.4, speed: 0.48 - u * 0.15, angle: u * 3.1, bobAmp: 0.45 };
      worldGroup.add(ufo); orbitObjects.push(ufo);
    }
  }
}

// =========================================================================
// PAPAN BERSIH: PITA JALAN KALEM + 100 PIJAKAN RAPI & FOKUS DI KOTAK SPESIAL
// =========================================================================
function createTileTexture(num, theme) {
  const canvas = document.createElement('canvas'); canvas.width = 256; canvas.height = 256;
  const ctx = canvas.getContext('2d');

  const isLadder = !!LADDER_MAP[num];
  const isSnake = !!SNAKE_MAP[num];
  const isZone1Die = num >= 91 && num <= 99;
  const isMilestone = num % 10 === 0 && num < 100;

  let bgColor = theme.tilePalette[(num - 1) % theme.tilePalette.length];
  if (num === 1) bgColor = '#22c55e';
  else if (num === 100) bgColor = '#facc15';
  else if (isLadder) bgColor = '#059669';
  else if (isSnake) bgColor = '#be123c';

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, 256, 256);

  ctx.beginPath();
  ctx.arc(128, 128, 118, 0, Math.PI * 2);
  ctx.fillStyle = bgColor;
  ctx.fill();

  // Bingkai terang HANYA untuk kotak spesial, kotak biasa kalem biar tidak bikin pusing!
  const isDarkTile = ['angkasa', 'naga', 'purba', 'laut', 'balap', 'kota'].includes(theme.id);
  let strokeColor = isDarkTile ? 'rgba(255,255,255,0.22)' : 'rgba(15,23,42,0.12)';
  let strokeW = 8;

  if (num === 1 || num === 100) { strokeColor = '#ffffff'; strokeW = 18; }
  else if (isLadder) { strokeColor = '#6ee7b7'; strokeW = 16; }
  else if (isSnake) { strokeColor = '#fda4af'; strokeW = 16; }
  else if (isZone1Die) { strokeColor = '#facc15'; strokeW = 16; }
  else if (isMilestone) { strokeColor = isDarkTile ? 'rgba(253,224,71,0.75)' : '#f59e0b'; strokeW = 12; }

  ctx.lineWidth = strokeW;
  ctx.strokeStyle = strokeColor;
  ctx.stroke();

  // Angka tegas mudah dibaca
  ctx.font = 'bold 104px Fredoka, Nunito, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = (isDarkTile || isLadder || isSnake) ? 'rgba(15,23,42,0.45)' : 'rgba(255,255,255,0.6)';
  ctx.fillText(String(num), 130, 126);
  ctx.fillStyle = num === 100 ? '#78350f' : (num === 1 ? '#052e16' : ((isLadder || isSnake) ? '#ffffff' : theme.tileText));
  ctx.fillText(String(num), 128, 120);

  ctx.font = 'bold 34px Nunito, sans-serif';
  if (num === 1) { ctx.fillStyle = '#052e16'; ctx.fillText('START', 128, 194); }
  else if (num === 100) { ctx.fillStyle = '#78350f'; ctx.fillText('FINISH!', 128, 194); }
  else if (isLadder) ctx.fillText('🪜', 128, 194);
  else if (isSnake) ctx.fillText('🐍', 128, 194);
  else if (isZone1Die) {
    ctx.font = 'bold 28px Nunito, sans-serif';
    ctx.fillStyle = isDarkTile ? '#fde047' : '#d97706';
    ctx.fillText('1🎲', 128, 192);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 4;
  return tex;
}

function buildBoard(theme) {
  clearGroup(boardGroup);
  if (!currentPathCurve || tilePositions.length !== 100) buildPathLayout(theme.id);

  // 1. Pita Jalan 3D Bersih & Mulus
  const roadGeo = createRoadRibbonGeometry(currentPathCurve, 220, 0.82, 0.18);
  const roadMat = new THREE.MeshStandardMaterial({
    map: createRoadRibbonTexture(theme),
    roughness: (theme.id === 'salju' || theme.id === 'angkasa') ? 0.28 : 0.52,
    metalness: (theme.id === 'kota' || theme.id === 'angkasa') ? 0.22 : 0.04
  });
  const roadMesh = new THREE.Mesh(roadGeo, roadMat);
  roadMesh.receiveShadow = true;
  roadMesh.castShadow = true;
  boardGroup.add(roadMesh);

  // 2. Pilar Penyangga Halus untuk bagian jalan yang naik
  const pillarMat = new THREE.MeshStandardMaterial({
    color: theme.id === 'naga' ? 0x292524 : (theme.id === 'kota' ? 0x64748b : theme.frameHex),
    roughness: 0.45, metalness: 0.2
  });
  for (let i = 0; i < 100; i += 6) {
    const p = tilePositions[i];
    if (p.y > 0.56) {
      const h = p.y - 0.16;
      const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, h, 12), pillarMat);
      pil.position.set(p.x, h / 2 - 0.05, p.z);
      pil.castShadow = true;
      boardGroup.add(pil);
    }
  }

  // 3. 100 Pijakan Bulat Rendah Menyatu dengan Jalan
  const normalGeo = new THREE.CylinderGeometry(0.56, 0.60, 0.10, 24);
  const bigGeo = new THREE.CylinderGeometry(0.82, 0.88, 0.14, 28);
  const sideColor = ['angkasa', 'naga', 'purba', 'kota', 'balap'].includes(theme.id) ? 0x1e293b : 0xe2e8f0;
  const sideMat = new THREE.MeshStandardMaterial({ color: sideColor, roughness: 0.4 });
  const goldSideMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.5, roughness: 0.22 });

  for (let i = 1; i <= 100; i++) {
    const pos = getTilePosition(i);
    const isSpecial = i === 1 || i === 100;
    const isZone1 = i >= 91;
    const topMat = new THREE.MeshStandardMaterial({
      map: createTileTexture(i, theme),
      roughness: i === 100 ? 0.22 : 0.40,
      metalness: i === 100 ? 0.25 : 0.03
    });

    const mesh = new THREE.Mesh(isSpecial ? bigGeo : normalGeo, [isZone1 ? goldSideMat : sideMat, topMat, sideMat]);
    mesh.position.set(pos.x, pos.y - (isSpecial ? 0.07 : 0.05), pos.z);
    mesh.receiveShadow = true;
    boardGroup.add(mesh);
  }
}

function buildTrophyOn100() {
  trophyGroup = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.65, roughness: 0.2 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 0.18, 18), goldMat); base.position.y = 0.09;
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.35, 14), goldMat); stem.position.y = 0.35;
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.16, 0.48, 18), goldMat); cup.position.y = 0.72;
  const hL = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.04, 8, 16), goldMat); hL.position.set(-0.36, 0.72, 0);
  const hR = hL.clone(); hR.position.x = 0.36;
  trophyGroup.add(base, stem, cup, hL, hR);
  scene.add(trophyGroup);
}

// =========================================================================
// TANGGA RAMPING BERCAHAYA & ULAR GRADASI HALUS (BERSIH, NOL SILANG!)
// =========================================================================
function buildLadders(theme) {
  clearGroup(laddersGroup); ladderPaths = {};
  const railMat = new THREE.MeshStandardMaterial({ color: theme.ladderRail, roughness: 0.24, metalness: 0.22 });
  const rungMat = new THREE.MeshStandardMaterial({ color: theme.ladderRung, roughness: 0.26 });
  const glowPadMat = new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.72, side: THREE.DoubleSide });
  const up = new THREE.Vector3(0, 1, 0);

  LADDERS.forEach(ladder => {
    const pStart = getTilePosition(ladder.start), pEnd = getTilePosition(ladder.end);
    const start = pStart.clone(); start.y += 0.14;
    const end = pEnd.clone(); end.y += 0.18;
    ladderPaths[ladder.start] = { startVec: start.clone(), endVec: end.clone() };

    const dir = new THREE.Vector3().subVectors(end, start), length = dir.length();
    if (length < 0.2) return;
    const right = new THREE.Vector3().crossVectors(dir.clone().normalize(), up);
    if (right.lengthSq() < 0.001) right.set(1, 0, 0); else right.normalize();

    // Bantalan cahaya hijau halus di pangkal & ujung tangga
    [pStart, pEnd].forEach(pt => {
      const pad = new THREE.Mesh(new THREE.RingGeometry(0.56, 0.72, 24), glowPadMat);
      pad.rotation.x = -Math.PI / 2;
      pad.position.set(pt.x, pt.y + 0.03, pt.z);
      laddersGroup.add(pad);
    });

    const lS = start.clone().addScaledVector(right, -0.22), lE = end.clone().addScaledVector(right, -0.22);
    const rS = start.clone().addScaledVector(right, 0.22), rE = end.clone().addScaledVector(right, 0.22);

    function cylBetween(pA, pB, radius, mat, caps = false) {
      const g = new THREE.Group(), v = new THREE.Vector3().subVectors(pB, pA);
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, v.length(), 10), mat);
      cyl.position.copy(pA).addScaledVector(v, 0.5);
      cyl.quaternion.setFromUnitVectors(up, v.clone().normalize()); cyl.castShadow = true; g.add(cyl);
      if (caps) {
        const cg = new THREE.SphereGeometry(radius * 1.15, 10, 10);
        const cA = new THREE.Mesh(cg, mat); cA.position.copy(pA);
        const cB = new THREE.Mesh(cg, mat); cB.position.copy(pB);
        g.add(cA, cB);
      }
      return g;
    }
    laddersGroup.add(cylBetween(lS, lE, 0.046, railMat, true), cylBetween(rS, rE, 0.046, railMat, true));
    const rungCount = Math.max(4, Math.floor(length / 0.68));
    for (let i = 1; i < rungCount; i++) {
      const t = i / rungCount;
      laddersGroup.add(cylBetween(new THREE.Vector3().lerpVectors(lS, lE, t), new THREE.Vector3().lerpVectors(rS, rE, t), 0.032, rungMat));
    }
  });
}

// Tekstur Ular Gradasi Halus & Elegan (Menggantikan Belang Mencolok!)
function createSmoothSnakeTexture(colorA, colorB) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 256, 0);
  grad.addColorStop(0, colorA);
  grad.addColorStop(0.55, colorA);
  grad.addColorStop(1, colorB);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 64);

  // Aksen sisik wajik lembut transparan (tidak menyilaukan mata)
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  for (let x = 16; x < 248; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 16); ctx.lineTo(x + 10, 32); ctx.lineTo(x, 48); ctx.lineTo(x - 10, 32);
    ctx.closePath(); ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 4;
  return tex;
}

function createTaperedSnakeGeometry(curve, tubularSegments = 40, radialSegments = 12) {
  const frames = curve.computeFrenetFrames(tubularSegments, false), positions = [], uvs = [], indices = [];
  for (let i = 0; i <= tubularSegments; i++) {
    const u = i / tubularSegments, pt = curve.getPointAt(u), N = frames.normals[i], B = frames.binormals[i];
    const radius = 0.145 * (1 - u * 0.78) + Math.sin(u * Math.PI) * 0.018;
    for (let j = 0; j <= radialSegments; j++) {
      const v = (j / radialSegments) * Math.PI * 2, sin = Math.sin(v), cos = -Math.cos(v);
      positions.push(pt.x + radius * (cos * N.x + sin * B.x), pt.y + radius * (cos * N.y + sin * B.y), pt.z + radius * (cos * N.z + sin * B.z));
      uvs.push(u, j / radialSegments);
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
  const warnPadMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.65, side: THREE.DoubleSide });

  SNAKES.forEach((snake, idx) => {
    const [colorA, colorB] = theme.snakePalettes[idx % theme.snakePalettes.length];
    const pStart = getTilePosition(snake.start), pEnd = getTilePosition(snake.end);
    const start = pStart.clone(); start.y += 0.22;
    const end = pEnd.clone(); end.y += 0.10;

    // Cincin pengingat merah lembut di kotak kepala ular
    const pad = new THREE.Mesh(new THREE.RingGeometry(0.56, 0.72, 24), warnPadMat);
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(pStart.x, pStart.y + 0.03, pStart.z);
    snakesGroup.add(pad);

    const dir = new THREE.Vector3().subVectors(end, start);
    const perp = new THREE.Vector3(-dir.z, 0, dir.x);
    if (perp.lengthSq() < 0.001) perp.set(1, 0, 0); else perp.normalize();
    const sway = (idx % 2 === 0 ? 1 : -1) * 0.42;
    const points = [];
    for (let i = 0; i <= 8; i++) {
      const t = i / 8, pt = new THREE.Vector3().lerpVectors(start, end, t);
      pt.addScaledVector(perp, Math.sin(t * Math.PI * 2) * sway * Math.sin(t * Math.PI));
      pt.y += Math.sin(t * Math.PI) * 0.34;
      points.push(pt);
    }
    const curve = new THREE.CatmullRomCurve3(points); snakeCurves[snake.start] = curve;
    const bodyMesh = new THREE.Mesh(
      createTaperedSnakeGeometry(curve, 40, 12),
      new THREE.MeshStandardMaterial({ map: createSmoothSnakeTexture(colorA, colorB), roughness: 0.24, metalness: 0.08 })
    );
    bodyMesh.castShadow = true; snakesGroup.add(bodyMesh);

    const tangent = curve.getTangentAt(0).normalize(), headGroup = new THREE.Group();
    headGroup.position.copy(start);
    const lookPoint = start.clone().sub(tangent); lookPoint.y = start.y; headGroup.lookAt(lookPoint);
    const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.22, 18, 18), new THREE.MeshStandardMaterial({ color: colorA, roughness: 0.24 }));
    headMesh.scale.set(1.05, 0.85, 1.25); headMesh.castShadow = true; headGroup.add(headMesh);
    const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff }), blackMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
    [-0.10, 0.10].forEach(ex => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 12), whiteMat); eye.position.set(ex, 0.12, 0.10);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 10), blackMat); pupil.position.set(ex, 0.14, 0.16);
      headGroup.add(eye, pupil);
    });
    const tB = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.016, 0.16), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    tB.position.set(0, -0.03, 0.30);
    headGroup.add(tB); snakesGroup.add(headGroup);
  });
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
  shakerGroup.position.copy(CUP_HOME);
  shakerGroup.scale.setScalar(0.75);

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

function buildMysteryBoxes() {
  clearGroup(mysteryBoxGroup);
  mysteryBoxes = [];

  const blocked = new Set([1, 100]);
  LADDERS.forEach(l => { blocked.add(l.start); blocked.add(l.end); });
  SNAKES.forEach(s => { blocked.add(s.start); blocked.add(s.end); });

  const candidates = [];
  for (let t = 5; t <= 90; t++) if (!blocked.has(t)) candidates.push(t);
  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }

  const count = (LEVELS[currentLevelId] && LEVELS[currentLevelId].mysteryCount) || 7;
  const chosen = candidates.slice(0, count);
  const boxTex = createMysteryBoxTexture();
  const boxMat = new THREE.MeshStandardMaterial({ map: boxTex, roughness: 0.22, metalness: 0.2 });
  const haloMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.85 });
  const boxGeo = createRoundedCubeGeometry(0.62, 0.10, 4);

  chosen.forEach((tileNum, idx) => {
    const pos = getTilePosition(tileNum);
    const grp = new THREE.Group();
    const cube = new THREE.Mesh(boxGeo, boxMat); cube.position.y = 0.68; cube.castShadow = true;
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.04, 10, 24), haloMat); halo.rotation.x = Math.PI / 2; halo.position.y = 0.10;
    grp.add(cube, halo); grp.position.set(pos.x, pos.y, pos.z);
    grp.userData = { cube, halo, offset: idx * 0.9 };
    mysteryBoxGroup.add(grp);
    mysteryBoxes.push({ tile: tileNum, mesh: grp, collected: false });
  });
}
