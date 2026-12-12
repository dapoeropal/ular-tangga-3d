// =========================================================================
// AUTO-UPDATE + BATTLE VS + MOBIL DRIFT + JETPACK SMOOTH ARC + JURANG
// =========================================================================
(function setupAutoUpdate() {
  const isWeb = location.protocol === 'https:' || location.protocol === 'http:';
  if (!isWeb) return;

  if (location.search.includes('upd=')) {
    window.history.replaceState({}, document.title, location.pathname + location.hash);
  }

  const VERSION_KEY = 'ut3d_filemtime_sig';
  const COOLDOWN_KEY = 'ut3d_last_reload';
  let isChecking = false;

  function canReloadNow() {
    const last = Number(sessionStorage.getItem(COOLDOWN_KEY) || 0);
    return Date.now() - last > 10000;
  }

  async function checkFileUpdated() {
    if (isChecking || !navigator.onLine || !canReloadNow()) return;
    isChecking = true;
    try {
      const res = await fetch(location.pathname + '?cek=' + Date.now(), { method: 'HEAD', cache: 'no-store' });
      if (!res.ok) return;
      const serverSig = res.headers.get('etag') || res.headers.get('last-modified');
      if (!serverSig) return;

      const savedSig = localStorage.getItem(VERSION_KEY);
      if (!savedSig) {
        localStorage.setItem(VERSION_KEY, serverSig);
      } else if (savedSig !== serverSig) {
        localStorage.setItem(VERSION_KEY, serverSig);
        sessionStorage.setItem(COOLDOWN_KEY, String(Date.now()));
        if ('caches' in window) {
          const keys = await caches.keys();
          await Promise.all(keys.map(k => caches.delete(k)));
        }
        window.location.replace(location.pathname + '?upd=' + Date.now());
      }
    } catch (e) {} finally { isChecking = false; }
  }

  window.addEventListener('load', () => {
    checkFileUpdated();
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
      const hadController = !!navigator.serviceWorker.controller;
      let refreshing = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (hadController && !refreshing && canReloadNow()) {
          refreshing = true;
          sessionStorage.setItem(COOLDOWN_KEY, String(Date.now()));
          window.location.reload();
        }
      });
      navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
        .then(reg => reg.update()).catch(() => {});
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') checkFileUpdated();
  });
})();

// =========================================================================
// GENERATOR ULAR/JURANG & TANGGA/JETPACK + PERPINDAHAN TIAP PUTARAN
// =========================================================================
function seededRand(seedStr) {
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

function distXZ(a, b) { return Math.hypot(a.x - b.x, a.z - b.z); }
function ccw2D(a, b, c) { return (c.z - a.z) * (b.x - a.x) > (b.z - a.z) * (c.x - a.x); }
function segmentsIntersect2D(a, b, c, d) {
  return (ccw2D(a, c, d) !== ccw2D(b, c, d)) && (ccw2D(a, b, c) !== ccw2D(a, b, d));
}

let boardSeed = String(Date.now());
let snakeMoveRound = 0;

function generateExcitingBoardLayout(themeId, levelId) {
  const lv = LEVELS[levelId] || LEVELS.mudah;
  const wantLadders = lv.ladderCount || 6;
  const wantSnakes = lv.snakeCount || 5;
  const rng = seededRand(`${currentBoardMode}_${themeId}_${levelId}_${boardSeed}`);

  const chosenLadders = [];
  const chosenSnakes = [];
  const usedSegments = [];
  const usedTiles = new Set([1, 25, 50, 75, 91, 100]);
  actionTiles = {};

  if (!tilePositions || tilePositions.length !== 100) return;

  function registerSegment(aTile, bTile, isHighArc = false) {
    usedTiles.add(aTile); usedTiles.add(bTile);
    usedSegments.push({
      a: tilePositions[aTile - 1],
      b: tilePositions[bTile - 1],
      isHighArc
    });
  }

  if (levelId === 'ekstrem') {
    const stLong = 96 + Math.floor(rng() * 4);
    const enLong = 2 + Math.floor(rng() * 9);
    registerSegment(enLong, stLong, true);
    chosenSnakes.push({ start: stLong, end: enLong, isBoss: true, waves: 3.5, swayDir: rng() < 0.5 ? 1 : -1, arcHeight: 2.1 });

    const st2 = 92 + Math.floor(rng() * 4);
    const en2 = 45 + Math.floor(rng() * 14);
    if (!usedTiles.has(st2) && !usedTiles.has(en2)) {
      registerSegment(en2, st2, true);
      chosenSnakes.push({ start: st2, end: en2, isBoss: true, waves: 3.0, swayDir: rng() < 0.5 ? 1 : -1, arcHeight: 1.7 });
    }
  } else if (levelId === 'susah') {
    const stLong = 95 + Math.floor(rng() * 5);
    const enLong = 11 + Math.floor(rng() * 10);
    registerSegment(enLong, stLong, true);
    chosenSnakes.push({ start: stLong, end: enLong, isBoss: true, waves: 3.5, swayDir: rng() < 0.5 ? 1 : -1, arcHeight: 2.0 });

    const st2 = 92 + Math.floor(rng() * 3);
    const en2 = 48 + Math.floor(rng() * 13);
    if (!usedTiles.has(st2) && !usedTiles.has(en2)) {
      registerSegment(en2, st2, true);
      chosenSnakes.push({ start: st2, end: en2, isBoss: true, waves: 3.0, swayDir: rng() < 0.5 ? 1 : -1, arcHeight: 1.65 });
    }
  } else {
    const st = 95 + Math.floor(rng() * 4);
    const en = Math.max(46, st - (32 + Math.floor(rng() * 12)));
    if (!usedTiles.has(st) && !usedTiles.has(en)) {
      registerSegment(en, st, true);
      chosenSnakes.push({ start: st, end: en, isBoss: true, waves: 3.0, swayDir: rng() < 0.5 ? 1 : -1, arcHeight: 1.8 });
    }
  }

  const megaCount = (levelId === 'mudah' || levelId === 'sedang') ? 2 : 1;
  const megaPresets = [
    { start: 6 + Math.floor(rng() * 9), jump: 32 + Math.floor(rng() * 13) },
    { start: 32 + Math.floor(rng() * 12), jump: 32 + Math.floor(rng() * 14) }
  ];
  for (let m = 0; m < megaCount; m++) {
    let st = megaPresets[m].start;
    while (usedTiles.has(st) && st < 24) st++;
    const en = Math.min(89, st + megaPresets[m].jump);
    if (!usedTiles.has(st) && !usedTiles.has(en)) {
      registerSegment(st, en, true);
      chosenLadders.push({ start: st, end: en, isMega: true, arcHeight: 3.3 });
    }
  }

  if (chosenSnakes.length < wantSnakes) {
    for (let tries = 0; tries < 25; tries++) {
      const st = 78 + Math.floor(rng() * 12);
      const en = st - (18 + Math.floor(rng() * 15));
      if (!usedTiles.has(st) && !usedTiles.has(en) && en >= 42) {
        registerSegment(en, st, false);
        chosenSnakes.push({ start: st, end: en, isBoss: false, waves: 2.5 + Math.floor(rng() * 2) * 0.5, swayDir: rng() < 0.5 ? 1 : -1, arcHeight: 0.95 });
        break;
      }
    }
  }

  function evaluatePlacement(a, b, minGap, allowCross) {
    if (a < 4 || b > 90 || a >= b) return null;
    for (const ut of usedTiles) {
      if (Math.abs(ut - a) < minGap || Math.abs(ut - b) < minGap) return null;
    }
    const pA = tilePositions[a - 1], pB = tilePositions[b - 1];
    let crossCount = 0;
    for (const seg of usedSegments) {
      if (distXZ(pA, seg.a) < 1.35 || distXZ(pB, seg.b) < 1.35) return null;
      if (segmentsIntersect2D(pA, pB, seg.a, seg.b)) {
        crossCount++;
        if (!allowCross || crossCount > 1) return null;
      }
    }
    return { crossCount };
  }

  const cands = [];
  for (let a = 4; a <= 76; a++) {
    const pA = tilePositions[a - 1];
    const jumps = [
      11 + Math.floor(rng() * 8),
      19 + Math.floor(rng() * 14),
      28 + Math.floor(rng() * 14)
    ];
    jumps.forEach(j => {
      const b = a + j;
      if (b > 90) return;
      const pB = tilePositions[b - 1];
      const d = distXZ(pA, pB);
      const dx = Math.abs(pB.x - pA.x), dz = Math.abs(pB.z - pA.z);
      const isDiagonal = dx > 1.3 && dz > 1.3;
      if (d >= 2.3 && d <= 10.8 && (isDiagonal || rng() < 0.25)) {
        cands.push({ low: a, high: b, dist: d, isDiagonal });
      }
    });
  }

  for (let i = cands.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [cands[i], cands[j]] = [cands[j], cands[i]];
  }

  let toggle = 0;
  const passes = [
    { gap: 3, allowCross: false },
    { gap: 2, allowCross: true },
    { gap: 1, allowCross: true }
  ];

  for (const pass of passes) {
    for (const c of cands) {
      if (chosenLadders.length >= wantLadders && chosenSnakes.length >= wantSnakes) break;
      const check = evaluatePlacement(c.low, c.high, pass.gap, pass.allowCross);
      if (!check) continue;

      const needL = chosenLadders.length < wantLadders;
      const needS = chosenSnakes.length < wantSnakes;
      let asLadder = needL && (!needS || toggle % 2 === 0);
      if (!asLadder && c.high < 24 && needL) asLadder = true;
      if (!asLadder && c.high < 24) continue;

      const needsOverpass = check.crossCount > 0 || c.dist > 6.4;
      registerSegment(c.low, c.high, needsOverpass);

      if (asLadder) {
        const arcH = needsOverpass ? (1.55 + rng() * 0.85) : (c.dist > 4.6 ? 0.55 + rng() * 0.45 : 0);
        chosenLadders.push({ start: c.low, end: c.high, isMega: false, oneTime: false, arcHeight: arcH });
      } else {
        const arcH = needsOverpass ? (1.45 + rng() * 0.75) : (0.45 + rng() * 0.45);
        chosenSnakes.push({
          start: c.high,
          end: c.low,
          isBoss: false,
          waves: 2.0 + Math.floor(rng() * 3) * 0.5,
          swayDir: rng() < 0.5 ? 1 : -1,
          arcHeight: arcH
        });
      }
      toggle++;
    }
  }

  const normalLadders = chosenLadders
    .filter(l => !l.isMega)
    .sort((a, b) => (b.end - b.start) - (a.end - a.start));
  const oneTimeTarget = normalLadders.length >= 4 ? 2 : (normalLadders.length >= 2 ? 1 : 0);
  for (let i = 0; i < oneTimeTarget; i++) {
    normalLadders[i].oneTime = true;
    normalLadders[i].arcHeight = Math.max(normalLadders[i].arcHeight || 0, 0.85);
  }

  LADDERS = chosenLadders;
  SNAKES = chosenSnakes;
  LADDER_MAP = Object.fromEntries(LADDERS.map(l => [l.start, l]));
  SNAKE_MAP = Object.fromEntries(SNAKES.map(s => [s.start, s]));

  if (currentBoardMode === 'petualangan') {
    const freeTiles = [];
    for (let t = 6; t <= 88; t++) {
      if (!usedTiles.has(t)) freeTiles.push(t);
    }
    for (let i = freeTiles.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [freeTiles[i], freeTiles[j]] = [freeTiles[j], freeTiles[i]];
    }
    let idx = 0;
    for (let k = 0; k < 4 && idx < freeTiles.length; k++, idx++) {
      actionTiles[freeTiles[idx]] = { type: 'turbo', delta: 4 };
    }
    for (let k = 0; k < 3 && idx < freeTiles.length; k++, idx++) {
      actionTiles[freeTiles[idx]] = { type: 'trap', delta: -3 };
    }
  }
}

async function relocateOneSnakeAfterRound() {
  if (!SNAKES || !SNAKES.length || isGameOver) return;
  snakeMoveRound++;

  const useJetpackChasm = typeof isJetpackChasmArena === 'function' && isJetpackChasmArena(currentThemeId);
  const rng = seededRand(`${boardSeed}_snkmove_${snakeMoveRound}`);
  const snakeIdx = (snakeMoveRound - 1) % SNAKES.length;
  const snake = SNAKES[snakeIdx];
  if (!snake) return;

  const blocked = new Set([1, 25, 50, 75, 91, 100]);
  LADDERS.forEach(l => { blocked.add(l.start); blocked.add(l.end); });
  SNAKES.forEach((s, i) => {
    if (i !== snakeIdx) { blocked.add(s.start); blocked.add(s.end); }
  });
  Object.keys(actionTiles).forEach(k => blocked.add(Number(k)));
  mysteryBoxes.forEach(mb => { if (!mb.collected) blocked.add(mb.tile); });
  players.forEach(p => { if (!p.finishedRank) blocked.add(p.tile); });

  const oldStart = snake.start;
  const isBoss = !!snake.isBoss;
  let newStart = null, newEnd = null;

  for (let tries = 0; tries < 80; tries++) {
    const candStart = isBoss
      ? (82 + Math.floor(rng() * 17))
      : (22 + Math.floor(rng() * 68));
    if (candStart === oldStart || blocked.has(candStart)) continue;

    const drop = isBoss
      ? (24 + Math.floor(rng() * 24))
      : (12 + Math.floor(rng() * 22));
    const candEnd = candStart - drop;
    if (candEnd < (isBoss ? 36 : 4) || blocked.has(candEnd)) continue;

    const d = distXZ(tilePositions[candStart - 1], tilePositions[candEnd - 1]);
    if (d >= 2.2 && d <= 11.5) {
      newStart = candStart;
      newEnd = candEnd;
      break;
    }
  }

  let movedJetpackInfo = null;

  if (useJetpackChasm && LADDERS.length > 0) {
    const ladIdx = (snakeMoveRound - 1) % LADDERS.length;
    const lad = LADDERS[ladIdx];
    if (lad) {
      const oldLadStart = lad.start;
      const blockedL = new Set(blocked);
      if (newStart !== null) { blockedL.add(newStart); blockedL.add(newEnd); }
      for (let tries = 0; tries < 70; tries++) {
        const cStart = 5 + Math.floor(rng() * 62);
        if (cStart === oldLadStart || blockedL.has(cStart)) continue;
        const jump = lad.isMega ? (26 + Math.floor(rng() * 16)) : (12 + Math.floor(rng() * 18));
        const cEnd = Math.min(89, cStart + jump);
        if (cEnd <= cStart + 8 || blockedL.has(cEnd)) continue;
        const d = distXZ(tilePositions[cStart - 1], tilePositions[cEnd - 1]);
        if (d >= 2.2 && d <= 11.5) {
          lad.start = cStart;
          lad.end = cEnd;
          LADDER_MAP = Object.fromEntries(LADDERS.map(l => [l.start, l]));
          movedJetpackInfo = { oldStart: oldLadStart, newStart: cStart };
          break;
        }
      }
    }
  }

  if (newStart === null || newEnd === null) return;

  const oldHeadPos = getTilePosition(oldStart);
  const newHeadPos = getTilePosition(newStart);

  spawnBurstParticles(oldHeadPos, 'snake', 18);
  spawnShockwaveRing(oldHeadPos, 0xc084fc, 2.4, 0.48);

  snake.start = newStart;
  snake.end = newEnd;
  snake.swayDir = rng() < 0.5 ? 1 : -1;
  SNAKE_MAP = Object.fromEntries(SNAKES.map(s => [s.start, s]));

  const th = THEMES[currentThemeId] || THEMES.balap;
  buildBoard(th);
  buildLadders(th);
  buildSnakes(th);

  sfx.playStartled();
  spawnBurstParticles(newHeadPos, 'snake', 26);
  spawnShockwaveRing(newHeadPos, isBoss ? 0xef4444 : 0xc084fc, 3.0, 0.58);
  if (movedJetpackInfo) {
    const jpPos = getTilePosition(movedJetpackInfo.newStart);
    spawnBurstParticles(jpPos, 'ladder', 22);
    spawnShockwaveRing(jpPos, 0x38bdf8, 2.8, 0.52);
  }

  if (useJetpackChasm) {
    showActionBanner(
      isBoss ? `👑🕳️ JURANG BOS & 🚀 JETPACK PINDAH!` : `🕳️ JURANG & 🚀 JETPACK BERPINDAH!`,
      movedJetpackInfo
        ? `Jurang → Kotak ${newStart} • Jetpack → Kotak ${movedJetpackInfo.newStart}! 👀`
        : `Putaran baru: Lubang Jurang kini terbuka di Kotak ${newStart}! 👀`,
      isBoss ? 'from-red-600 via-rose-600 to-purple-700' : 'from-indigo-600 via-purple-600 to-cyan-500'
    );
    updateHUD(`🕳️ Jurang pindah ke Kotak ${newStart}!`);
  } else {
    showActionBanner(
      isBoss ? `👑🐍 ULAR BOS BERPINDAH!` : `🐍 ULAR MERAYAP PINDAH!`,
      `Putaran baru: Kotak ${oldStart} → kini mengintai di Kotak ${newStart}! 👀`,
      isBoss ? 'from-red-600 via-rose-600 to-purple-700' : 'from-purple-600 via-fuchsia-500 to-rose-500'
    );
    updateHUD(`🐍 Ular pindah ke Kotak ${newStart}!`);
  }

  if (autoCamera) focusCameraOn(newHeadPos, new THREE.Vector3(0, 9.2, 10.5));
  await sleep(1150);
}

const _origWorldApplyTheme = typeof applyTheme === 'function' ? applyTheme : null;
if (_origWorldApplyTheme) {
  applyTheme = function (themeId) {
    currentThemeId = themeId;
    if (typeof buildPathLayout === 'function') buildPathLayout(themeId);
    generateExcitingBoardLayout(themeId, currentLevelId);
    _origWorldApplyTheme(themeId);
  };
}

const _origWorldApplyLevel = typeof applyLevel === 'function' ? applyLevel : null;
if (_origWorldApplyLevel) {
  applyLevel = function (levelId) {
    setActiveLevel(levelId);
    generateExcitingBoardLayout(currentThemeId, levelId);
    _origWorldApplyLevel(levelId);
  };
}

function setBoardMode(mode) {
  currentBoardMode = mode === 'klasik' ? 'klasik' : 'petualangan';
  applyTheme(currentThemeId);
  renderSetupUI();
  showToast(currentBoardMode === 'klasik'
    ? '🟩 Mode Klasik 10×10 aktif!'
    : '🎢 Mode Petualangan 3D aktif (Bukit, Lembah & Kotak Turbo)!'
  );
}

// =========================================================================
// DETEKSI MELEWATI ULAR/JURANG ATAU TANGGA/JETPACK (LOMPAT / MENUNDUK)
// =========================================================================
function distPointToSegmentXZ(px, pz, ax, az, bx, bz) {
  const vx = bx - ax, vz = bz - az;
  const lenSq = vx * vx + vz * vz;
  if (lenSq < 0.0001) return Math.hypot(px - ax, pz - az);
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / lenSq));
  const projX = ax + t * vx, projZ = az + t * vz;
  return Math.hypot(px - projX, pz - projZ);
}

function getPassingObstacleAction(pt, tileNum) {
  const useJetpackChasm = typeof isJetpackChasmArena === 'function' && isJetpackChasmArena(currentThemeId);

  if (useJetpackChasm) {
    for (let i = 0; i < SNAKES.length; i++) {
      const sn = SNAKES[i];
      if (sn.start === tileNum) continue;
      const pH = getTilePosition(sn.start);
      if (Math.hypot(pt.x - pH.x, pt.z - pH.z) < 1.15) return 'jump';
    }
    return null;
  }

  for (let i = 0; i < LADDERS.length; i++) {
    const ld = LADDERS[i];
    if (ld.start === tileNum) continue;
    const pA = getTilePosition(ld.start);
    const pB = getTilePosition(ld.end);
    if (Math.hypot(pt.x - pA.x, pt.z - pA.z) < 1.18 || Math.hypot(pt.x - pB.x, pt.z - pB.z) < 1.15) {
      return 'jump';
    }
    if (distPointToSegmentXZ(pt.x, pt.z, pA.x, pA.z, pB.x, pB.z) < 1.05) {
      return pt.y < (pA.y + pB.y) * 0.5 + 0.45 ? 'duck' : 'jump';
    }
  }

  for (let i = 0; i < SNAKES.length; i++) {
    const sn = SNAKES[i];
    if (sn.start === tileNum) continue;
    const curve = snakeCurves[sn.start];
    if (curve) {
      for (let s = 0; s <= 24; s++) {
        const cp = curve.getPointAt(s / 24);
        if (Math.hypot(pt.x - cp.x, pt.z - cp.z) < 1.12) {
          return pt.y < cp.y + 0.35 ? 'duck' : 'jump';
        }
      }
    } else {
      const pH = getTilePosition(sn.start);
      if (Math.hypot(pt.x - pH.x, pt.z - pH.z) < 1.12) return 'jump';
    }
  }

  return null;
}

// =========================================================================
// KATEGORI KARAKTER (+ HOT WHEELS), PREVIEW 3D & MODE INTIP ARENA
// =========================================================================
function getCharCategories() {
  const base = [
    { id: 'spongebob', label: '🧽 SpongeBob', start: 35, end: 39 },
    { id: 'naruto', label: '🍥 Naruto', start: 30, end: 34 },
    { id: 'avengers', label: '🛡️ Avengers', start: 25, end: 29 },
    { id: 'pokemon', label: '⚡ Pokémon', start: 20, end: 24 },
    { id: 'gugu', label: '🐧 GuGu', start: 15, end: 19 },
    { id: 'dragon', label: '🐉 Naga', start: 10, end: 14 },
    { id: 'car', label: '🏎️ Mobil', start: 0, end: 4 },
    { id: 'animal', label: '🐾 Hewan', start: 5, end: 9 }
  ];
  if (Array.isArray(CHARACTERS) && CHARACTERS.length >= 45) {
    base.unshift({ id: 'hotwheels', label: '🔥 Hot Wheels', start: 40, end: 44 });
  }
  return base;
}

function getCharSkillDesc(char) {
  if (char.isHotWheels) {
    if (char.id === 'hw_twinmill') return '🔥 Drift Belok + Twin Supercharger • Battle: TWIN TURBO BLAST!';
    if (char.id === 'hw_boneshaker') return '💀 Drift Belok + Hot Rod Tengkorak • Battle: SKULL NITRO CRASH!';
    if (char.id === 'hw_shark') return '🦈 Drift Belok + Gigi Hiu • Battle: SHARK BITE DRIFT!';
    if (char.id === 'hw_deora') return '🏄 Drift Belok + Papan Selancar • Battle: WAVE TURBO SMASH!';
    return '⚡ Drift Belok + Hyper Cyber • Battle: HYPER NEON OVERDRIVE!';
  }
  if (char.isSpongebob) {
    if (char.id === 'spongebob') return '🧽 Jalan: Lompat Gelembung • Battle: BADAI GELEMBUNG!';
    if (char.id === 'patrick') return '⭐ Jalan: Lompat Bintang • Battle: HANTAMAN BINTANG!';
    if (char.id === 'squidward') return '🐙 Jalan: Langkah Santai • Battle: GELOMBANG KLARINET!';
    if (char.id === 'mrkrabs') return '🦀 Jalan: Langkah Cepat • Battle: CAPIT RAKSASA!';
    return '🐿️ Jalan: Lompat Astronot • Battle: TENDANGAN KARATE!';
  }
  if (char.isNaruto) {
    if (char.id === 'naruto') return '🍥 Jalan: Lari Ninja • Battle: RASENGAN / Kurama!';
    if (char.id === 'sasuke') return '⚡ Jalan: Lari Cepat (Evolusi Terbang!) • Battle: CHIDORI!';
    if (char.id === 'sakura') return '🌸 Jalan: Lompat Ninja • Battle: SHANNARO SMASH!';
    if (char.id === 'kakashi') return '🥷 Jalan: Kilat Jonin • Battle: RAIKIRI PETIR!';
    return '🔮 Jalan: Langkah Lembut • Battle: TINJU SINGA KEMBAR!';
  }
  if (char.isAvenger) {
    if (char.id === 'ironman') return '🚀 Jalan: Terbang Jet • Battle: Laser Unibeam!';
    if (char.id === 'thor') return '⚡ Jalan: Terbang Mjolnir • Battle: Petir Langit!';
    if (char.id === 'spiderman') return '🕷️ Jalan: Salto Akrobatik • Battle: Kurungan Jaring!';
    if (char.id === 'hulk') return '💥 Jalan & Battle: HULK SMASH Getar Tanah!';
    return '🛡️ Jalan: Lompat Heroik • Battle: Perisai Bumerang!';
  }
  if (char.isCar) return '🏎️ Jalan: Ngebut & Ngedrift di Tikungan • Battle: Turbo Drift NOS!';
  if (char.isDragon) return '🐉 Jalan: Terbang Sayap • Battle: Semburan Api Naga!';
  if (char.isGugu) return '🏂 Jalan: Snowboard • Battle: Bola Salju Pembeku!';
  if (char.isPokemon) {
    if (char.id === 'charmander') return '🔥 Jalan: Lompat Api • Battle: Semburan Api!';
    if (char.id === 'pikachu') return '⚡ Jalan: Lompat Petir • Battle: Sengatan Petir!';
    if (char.id === 'squirtle') return '💧 Jalan: Lompat Air • Battle: Meriam Air!';
    if (char.id === 'bulbasaur') return '🌿 Jalan: Lompat Daun • Battle: Badai Daun Tajam!';
    return '✨ Jalan: Lompat Cahaya • Battle: Hujan Bintang!';
  }
  return '🐾 Jalan: Lompat Ceria • Battle: Terjangan Bintang!';
}

let isCharPickerOpen = false, pickerPlayerIdx = 0, pickerCharIdx = 25, previewEvolved = false;
let previewScene = null, previewCamera = null, previewRenderer = null, previewMesh = null;
let isPeekingArena = false;
let duelEffectsGroup = new THREE.Group();
let finishOrder = [];
let floatingEmotes = [];
let botTurnTimer = null;
let isBattleVSActive = false;

function createEmoteTexture(emoji) {
  const c = document.createElement('canvas'); c.width = 192; c.height = 192;
  const ctx = c.getContext('2d');
  ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
  ctx.beginPath(); ctx.arc(96, 84, 68, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(76, 144); ctx.lineTo(96, 180); ctx.lineTo(116, 144); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.arc(96, 84, 68, 0, Math.PI * 2); ctx.stroke();
  ctx.font = '86px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(emoji, 96, 88);
  return new THREE.CanvasTexture(c);
}

function spawnPlayerEmote(playerIdx, emoji) {
  const pl = players[playerIdx];
  if (!pl || !pl.mesh || !scene) return;
  const tex = createEmoteTexture(emoji);
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.position.set(pl.mesh.position.x, pl.mesh.position.y + 1.85, pl.mesh.position.z);
  sprite.scale.set(0.1, 0.1, 1);
  sprite.renderOrder = 999;
  scene.add(sprite);
  floatingEmotes.push({ sprite, player: pl, age: 0, maxAge: 2.1 });
  sfx.playTone(620, 0.08, 'sine', 0.10, 920);
}

function clearFloatingEmotes() {
  floatingEmotes.forEach(em => {
    scene.remove(em.sprite);
    if (em.sprite.material.map) em.sprite.material.map.dispose();
    em.sprite.material.dispose();
  });
  floatingEmotes = [];
}

function getCupHomeVec() {
  return (typeof CUP_HOME !== 'undefined' && CUP_HOME) ? CUP_HOME.clone() : new THREE.Vector3(13.6, 0.22, 5.6);
}

function initCharPreview3D() {
  if (previewRenderer) return;
  const canvas = document.getElementById('char-preview-canvas');
  previewScene = new THREE.Scene();
  previewCamera = new THREE.PerspectiveCamera(40, 1.8, 0.1, 30);
  previewCamera.position.set(0, 1.4, 3.45);
  previewCamera.lookAt(0, 0.72, 0);

  previewRenderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  previewRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  previewRenderer.toneMapping = THREE.ACESFilmicToneMapping;
  previewRenderer.toneMappingExposure = 1.00;
  if (typeof createStudioEnvMap === 'function') {
    window.previewEnvMap = createStudioEnvMap(previewRenderer);
  }

  previewScene.add(new THREE.AmbientLight(0xffffff, 0.58));
  previewScene.add(new THREE.HemisphereLight(0xffffff, 0xbae6fd, 0.58));
  const pDir = new THREE.DirectionalLight(0xfffbeb, 0.90);
  pDir.position.set(3, 6, 5);
  previewScene.add(pDir);
}

function resizeCharPreview() {
  if (!previewRenderer || !previewCamera) return;
  const canvas = document.getElementById('char-preview-canvas');
  const rect = canvas.parentElement.getBoundingClientRect();
  if (rect.width > 0 && rect.height > 0) {
    previewRenderer.setSize(rect.width, rect.height, false);
    previewCamera.aspect = rect.width / rect.height;
    previewCamera.updateProjectionMatrix();
  }
}

function updateCharPickerDisplay() {
  const char = CHARACTERS[pickerCharIdx] || CHARACTERS[0];
  initCharPreview3D();
  resizeCharPreview();

  if (previewMesh) previewScene.remove(previewMesh);
  previewMesh = createCuteCharacterMesh(char, previewEvolved, window.previewEnvMap || null);
  previewMesh.position.set(0, 0.05, 0);
  previewMesh.scale.setScalar(previewEvolved ? 1.08 : 1.02);
  previewScene.add(previewMesh);

  document.getElementById('char-picker-title').textContent = `Pilih Karakter Pemain ${pickerPlayerIdx + 1}`;
  document.getElementById('picker-char-name').textContent = `${char.emoji}${previewEvolved ? (char.evoLabel || char.label) : char.label}`;
  document.getElementById('picker-char-skill').textContent = getCharSkillDesc(char);
  document.getElementById('picker-char-evo').textContent = `🌟 Evolusi Mystery Box: ${char.evoLabel || ('Super ' + char.label)}`;
  document.getElementById('picker-counter-badge').textContent = `${pickerCharIdx + 1} /${CHARACTERS.length}`;

  const evoBtn = document.getElementById('btn-preview-evo');
  evoBtn.textContent = previewEvolved ? '↩️ Bentuk Awal' : '⚡ Lihat Evolusi';
  evoBtn.className = `btn-juicy absolute top-2 right-2 text-white text-[11px] font-black px-2.5 py-1 rounded-full border-2 border-white shadow ${
    previewEvolved ? 'bg-gradient-to-r from-indigo-500 to-purple-500' : 'bg-gradient-to-r from-amber-400 to-orange-500'
  }`;

  const cats = getCharCategories();
  const activeCat = cats.find(c => pickerCharIdx >= c.start && pickerCharIdx <= c.end) || cats[0];
  const catBox = document.getElementById('picker-cat-tabs');
  catBox.innerHTML = '';
  cats.forEach(cat => {
    const isAct = cat.id === activeCat.id;
    const b = document.createElement('button'); b.type = 'button';
    b.className = `px-2.5 py-1 rounded-full text-xs font-black whitespace-nowrap border-2 transition ${
      isAct ? 'bg-sky-500 text-white border-white shadow' : 'bg-white text-indigo-900 border-sky-200'
    }`;
    b.textContent = cat.label;
    b.onclick = () => { sfx.playClick(); pickerCharIdx = cat.start; previewEvolved = false; updateCharPickerDisplay(); };
    catBox.appendChild(b);
  });

  const thumbBox = document.getElementById('picker-thumbs');
  thumbBox.innerHTML = '';
  for (let i = activeCat.start; i <= Math.min(activeCat.end, CHARACTERS.length - 1); i++) {
    const c = CHARACTERS[i], isSel = i === pickerCharIdx;
    const tb = document.createElement('button'); tb.type = 'button';
    tb.className = `btn-juicy p-1.5 rounded-xl border-2 flex flex-col items-center gap-0.5 ${
      isSel ? 'bg-amber-100 border-amber-500 ring-2 ring-amber-300 scale-105' : 'bg-white border-sky-200'
    }`;
    tb.innerHTML = `<span class="text-xl leading-none">${c.emoji}</span><span class="text-[10px] font-black text-indigo-950 truncate w-full text-center">${c.defaultName}</span>`;
    tb.onclick = () => { sfx.playClick(); pickerCharIdx = i; previewEvolved = false; updateCharPickerDisplay(); };
    thumbBox.appendChild(tb);
  }
}

function openCharPicker(playerIdx) {
  sfx.playClick();
  pickerPlayerIdx = playerIdx;
  pickerCharIdx = setupPlayersConfig[playerIdx].charIndex;
  previewEvolved = false;
  isCharPickerOpen = true;
  document.getElementById('char-picker-modal').classList.remove('hidden');
  requestAnimationFrame(() => updateCharPickerDisplay());
}

function closeCharPicker() {
  isCharPickerOpen = false;
  window.isPickingMabarChar = false;
  document.getElementById('char-picker-modal').classList.add('hidden');
}

function updatePeekBar() {
  const th = THEMES[currentThemeId] || THEMES.balap;
  const idx = THEME_ORDER.indexOf(currentThemeId) + 1;
  const modeTxt = currentBoardMode === 'klasik' ? 'Klasik' : 'Petualangan';
  const mechTxt = (typeof isJetpackChasmArena === 'function' && isJetpackChasmArena(currentThemeId)) ? '🚀 Jetpack & 🕳️ Jurang' : '🪜 Tangga & 🐍 Ular';
  document.getElementById('peek-arena-name').textContent = `${th.icon}${th.name} • ${modeTxt} (${idx}/${THEME_ORDER.length})`; document.getElementById('peek-arena-desc').textContent = `${mechTxt} • ${th.desc}`; }  function enterPeekArena() { sfx.playClick(); isPeekingArena = true; document.getElementById('setup-modal').classList.add('hidden'); document.getElementById('peek-arena-bar').classList.remove('hidden'); updatePeekBar(); isChaseCam = false; targetFov = 46; controlsTargetPos.set(0, 0.8, 0); cameraTargetPos.set(14.5, 13.5, 19.5); isCameraLerping = true; showToast('Geser layar untuk putar 3D & cubit untuk zoom! 🌍'); }  function exitPeekArena() { sfx.playClick(); isPeekingArena = false; document.getElementById('peek-arena-bar').classList.add('hidden'); document.getElementById('setup-modal').classList.remove('hidden'); renderSetupUI(); }  function cyclePeekArena(dir) { sfx.playClick(); const idx = (THEME_ORDER.indexOf(currentThemeId) + dir + THEME_ORDER.length) \% THEME_ORDER.length; applyTheme(THEME_ORDER[idx]); updatePeekBar(); renderSetupUI(); }  function switchSetupTab(tabName) { ['arena', 'pemain', 'hadiah', 'mabar'].forEach(t => { const el = document.getElementById(`tab-${t}`);
    if (el) el.classList.toggle('hidden', t !== tabName);
  });
  document.querySelectorAll('.setup-tab-btn').forEach(btn => btn.classList.toggle('tab-active', btn.dataset.tab === tabName));
  if (tabName === 'hadiah') updateSetupSummary();
}

function updateSetupSummary() {
  const th = THEMES[currentThemeId], lv = LEVELS[currentLevelId] || LEVELS.mudah;
  const modeLabel = currentBoardMode === 'klasik' ? '🟩 Klasik 10×10' : '🎢 Petualangan 3D';
  const mechLabel = (typeof isJetpackChasmArena === 'function' && isJetpackChasmArena(currentThemeId)) ? '🚀 Jetpack & 🕳️ Lubang Jurang' : '🪜 Tangga & 🐍 Ular 3D';
  const names = setupPlayersConfig.slice(0, setupPlayerCount).map((cfg, i) => {
    const c = CHARACTERS[cfg.charIndex] || CHARACTERS[0];
    return `${c.emoji}${(cfg.name || '').trim() || ('Pemain ' + (i + 1))}`;
  }).join(' • ');
  document.getElementById('setup-summary-box').innerHTML = `
    <div class="text-sky-700 font-black uppercase text-[11px]">📋 Ringkasan Permainan:</div>
    <div>🗺️ Mode Papan: <span class="text-indigo-950">${modeLabel} (${mechLabel})</span></div>
    <div>🎯 Level: <span class="text-indigo-950">${lv.icon} Lv.${lv.num} ${lv.name} (${lv.desc})</span></div>
    <div>🌍 Arena: <span class="text-indigo-950">${th.icon}${th.name}</span></div>
    <div>👥 Pemain (${setupPlayerCount}): <span class="text-indigo-950">${names}</span></div>
  `;
}

function showToast(msg) {
  const box = document.getElementById('toast-box');
  box.textContent = msg; box.classList.remove('hidden');
  clearTimeout(box._timer); box._timer = setTimeout(() => box.classList.add('hidden'), 2600);
}

function showActionBanner(title, sub, gradientClass) {
  const banner = document.getElementById('action-banner');
  banner.className = `fixed top-14 sm:top-16 left-1/2 z-
