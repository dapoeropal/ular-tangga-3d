// =========================================================================
// GAME.JS FULL — UI RAMPING + TEMPO PAS + BATTLE KUASAI KOTAK + SALIP KILAT
// + 6 HOT WHEELS (TERMASUK BANTENG) + JETPACK SMOOTH ARC + LUBANG JURANG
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
// CSS UI RAMPING ANTI-MENUTUPI LAYAR HP LANDSCAPE
// =========================================================================
(function injectCompactUIStyles() {
  const style = document.createElement('style');
  style.textContent = `
    #action-banner, #toast-box {
      top: 6px !important;
      left: 50% !important;
      transform: translateX(-50%) !important;
      padding: 4px 12px !important;
      max-width: 56vw !important;
      border-width: 2px !important;
      opacity: 0.94;
      pointer-events: none !important;
    }
    #action-banner-text {
      font-size: 12px !important;
      line-height: 1.15 !important;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    #action-banner-sub {
      font-size: 10px !important;
      line-height: 1.15 !important;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    #toast-box {
      font-size: 11px !important;
      line-height: 1.2 !important;
      border-radius: 9999px !important;
    }
    @media (max-height: 540px) {
      #action-banner, #toast-box {
        max-width: 48vw !important;
        padding: 3px 10px !important;
      }
      #single-die-banner, #dice-result-pill {
        font-size: 10px !important;
        padding: 2px 10px !important;
      }
    }
  `;
  document.head.appendChild(style);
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
// KATEGORI KARAKTER (+ 6 HOT WHEELS), PREVIEW 3D & MODE INTIP ARENA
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
    base.unshift({ id: 'hotwheels', label: '🔥 Hot Wheels', start: 40, end: CHARACTERS.length - 1 });
  }
  return base;
}

function getCharSkillDesc(char) {
  if (char.isHotWheels) {
    if (char.id === 'hw_bull') return '🐂 Drift Belok + Tanduk Banteng (Evolusi Monster Car 4x4!) • Battle: SERUDUKAN BANTENG MONSTER!';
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
  document.getElementById('picker-char-name').textContent = `${char.emoji} ${previewEvolved ? (char.evoLabel || char.label) : char.label}`;
  document.getElementById('picker-char-skill').textContent = getCharSkillDesc(char);
  document.getElementById('picker-char-evo').textContent = `🌟 Evolusi Mystery Box: ${char.evoLabel || ('Super ' + char.label)}`;
  document.getElementById('picker-counter-badge').textContent = `${pickerCharIdx + 1} / ${CHARACTERS.length}`;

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
  document.getElementById('peek-arena-name').textContent = `${th.icon} ${th.name} • ${modeTxt} (${idx}/${THEME_ORDER.length})`;
  document.getElementById('peek-arena-desc').textContent = `${mechTxt} • ${th.desc}`;
}

function enterPeekArena() {
  sfx.playClick();
  isPeekingArena = true;
  document.getElementById('setup-modal').classList.add('hidden');
  document.getElementById('peek-arena-bar').classList.remove('hidden');
  updatePeekBar();
  isChaseCam = false; targetFov = 46;
  controlsTargetPos.set(0, 0.8, 0);
  cameraTargetPos.set(14.5, 13.5, 19.5);
  isCameraLerping = true;
  showToast('Geser layar untuk putar 3D & cubit untuk zoom! 🌍');
}

function exitPeekArena() {
  sfx.playClick();
  isPeekingArena = false;
  document.getElementById('peek-arena-bar').classList.add('hidden');
  document.getElementById('setup-modal').classList.remove('hidden');
  renderSetupUI();
}

function cyclePeekArena(dir) {
  sfx.playClick();
  const idx = (THEME_ORDER.indexOf(currentThemeId) + dir + THEME_ORDER.length) % THEME_ORDER.length;
  applyTheme(THEME_ORDER[idx]);
  updatePeekBar();
  renderSetupUI();
}

function switchSetupTab(tabName) {
  ['arena', 'pemain', 'hadiah', 'mabar'].forEach(t => {
    const el = document.getElementById(`tab-${t}`);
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
    return `${c.emoji} ${(cfg.name || '').trim() || ('Pemain ' + (i + 1))}`;
  }).join(' • ');
  document.getElementById('setup-summary-box').innerHTML = `
    <div class="text-sky-700 font-black uppercase text-[11px]">📋 Ringkasan Permainan:</div>
    <div>🗺️ Mode Papan: <span class="text-indigo-950">${modeLabel} (${mechLabel})</span></div>
    <div>🎯 Level: <span class="text-indigo-950">${lv.icon} Lv.${lv.num} ${lv.name} (${lv.desc})</span></div>
    <div>🌍 Arena: <span class="text-indigo-950">${th.icon} ${th.name}</span></div>
    <div>👥 Pemain (${setupPlayerCount}): <span class="text-indigo-950">${names}</span></div>
  `;
}

function showToast(msg) {
  const box = document.getElementById('toast-box');
  if (!box) return;
  box.textContent = msg;
  box.classList.remove('hidden');
  clearTimeout(box._timer);
  box._timer = setTimeout(() => box.classList.add('hidden'), 2000);
}

function showActionBanner(title, sub, gradientClass) {
  const banner = document.getElementById('action-banner');
  if (!banner) return;
  banner.className = `fixed top-2 left-1/2 z-30 pointer-events-none px-3 py-1 rounded-full border-2 border-white shadow-lg text-center banner-pop bg-gradient-to-r ${gradientClass}`;
  const tEl = document.getElementById('action-banner-text');
  const sEl = document.getElementById('action-banner-sub');
  if (tEl) tEl.textContent = title;
  if (sEl) sEl.textContent = sub;
  clearTimeout(banner._timer);
  banner._timer = setTimeout(() => banner.classList.add('hidden'), 2200);
}

function focusCameraOn(targetVec, offset = new THREE.Vector3(0, 7.5, 8.5)) {
  if (!autoCamera) return;
  isChaseCam = false; targetFov = 45;
  controlsTargetPos.copy(targetVec); cameraTargetPos.copy(targetVec).add(offset); isCameraLerping = true;
}

const _desiredCam = new THREE.Vector3();
const _desiredLook = new THREE.Vector3();
function updateChaseCamera(player, forwardDir, extraFov = 0) {
  if (!autoCamera || !player || !player.mesh) return;
  isChaseCam = true;
  isCameraLerping = true;

  const dist = 5.6;
  const height = 3.4;
  const lookAhead = 2.8;
  const lookY = 0.65;
  targetFov = 46 + Math.min(4, extraFov * 0.35);

  const pos = player.mesh.position;
  const fwd = forwardDir.clone().normalize();
  _desiredCam.set(pos.x - fwd.x * dist, Math.max(pos.y + 2.0, pos.y + height), pos.z - fwd.z * dist);
  _desiredLook.set(pos.x + fwd.x * lookAhead, pos.y + lookY, pos.z + fwd.z * lookAhead);

  cameraTargetPos.lerp(_desiredCam, 0.12);
  controlsTargetPos.lerp(_desiredLook, 0.15);
}

function resetCameraView() {
  const isPortrait = window.innerHeight > window.innerWidth;
  isChaseCam = false; targetFov = 45;
  controlsTargetPos.set(0, 0.6, 0);
  cameraTargetPos.set(0, isPortrait ? 23.0 : 18.2, isPortrait ? 25.0 : 20.0);
  isCameraLerping = true;
}

function applyCharacterPreset(startOffset) {
  if (!Array.isArray(CHARACTERS) || startOffset + 4 >= CHARACTERS.length) {
    showToast('Update data.js & characters.js dulu ya bolo! 🔥');
    return;
  }
  setupPlayersConfig.forEach((cfg, idx) => {
    const nextIdx = startOffset + idx;
    const replaceName = DEFAULT_NAMES_SET.has((cfg.name || '').trim()) || !(cfg.name || '').trim();
    cfg.charIndex = nextIdx;
    if (replaceName) cfg.name = CHARACTERS[nextIdx].defaultName;
  });
  renderSetupUI();
}

function renderSetupUI() {
  const curTh = THEMES[currentThemeId] || THEMES.balap;
  const isKlasik = currentBoardMode === 'klasik';

  const modeBadge = document.getElementById('selected-board-badge');
  if (modeBadge) {
    modeBadge.textContent = isKlasik ? '🟩 Klasik 10×10' : '🎢 Petualangan 3D';
    modeBadge.className = `text-[11px] font-black px-2.5 py-0.5 rounded-full ${isKlasik ? 'bg-emerald-100 text-emerald-800' : 'bg-indigo-100 text-indigo-800'}`;
  }
  const btnKlasik = document.getElementById('btn-mode-klasik');
  const btnPet = document.getElementById('btn-mode-petualangan');
  if (btnKlasik && btnPet) {
    btnKlasik.className = `btn-juicy p-2.5 rounded-2xl border-2 text-left flex items-center gap-2 transition ${
      isKlasik ? 'bg-gradient-to-br from-emerald-500 to-green-600 text-white border-white ring-2 ring-amber-300 scale-[1.02]' : 'bg-slate-50 text-indigo-950 border-slate-200 hover:bg-white'
    }`;
    btnPet.className = `btn-juicy p-2.5 rounded-2xl border-2 text-left flex items-center gap-2 transition ${
      !isKlasik ? 'bg-gradient-to-br from-indigo-500 to-sky-500 text-white border-white ring-2 ring-amber-300 scale-[1.02]' : 'bg-slate-50 text-indigo-950 border-slate-200 hover:bg-white'
    }`;
  }

  const heroCard = document.getElementById('arena-hero-card');
  if (heroCard) {
    heroCard.className = `card-scrim relative overflow-hidden rounded-2xl border border-white/60 shadow-lg p-3.5 text-white bg-gradient-to-r ${curTh.cardBg}`;
    document.getElementById('arena-hero-icon').textContent = curTh.icon;
    document.getElementById('arena-hero-title').textContent = curTh.name;
    document.getElementById('arena-hero-desc').textContent = curTh.desc;
    const tagBox = document.getElementById('arena-hero-tags');
    const mechTag = (typeof isJetpackChasmArena === 'function' && isJetpackChasmArena(curTh.id))
      ? '🚀 Jetpack & 🕳️ Jurang'
      : '🪜 Tangga & 🐍 Ular';
    tagBox.innerHTML = [mechTag, ...(curTh.tags || [])].map(tg => `<span class="bg-slate-950/35 backdrop-blur-sm border border-white/30 text-[11px] font-bold px-2.5 py-0.5 rounded-full text-white">${tg}</span>`).join('');
  }

  const curLv = LEVELS[currentLevelId] || LEVELS.mudah;
  const lvBadge = document.getElementById('selected-level-badge');
  if (lvBadge) {
    lvBadge.textContent = `${curLv.icon} Lv.${curLv.num} ${curLv.name}`;
    lvBadge.className = `text-[11px] font-black px-2.5 py-0.5 rounded-full ${curLv.badgeClass}`;
  }

  const lvBox = document.getElementById('level-selector');
  if (lvBox) {
    lvBox.innerHTML = '';
    LEVEL_ORDER.forEach(lid => {
      const lv = LEVELS[lid], active = currentLevelId === lid;
      const btn = document.createElement('button'); btn.type = 'button';
      btn.className = `btn-juicy relative p-2 rounded-2xl border-2 text-left flex flex-col gap-0.5 transition ${
        active ? `bg-gradient-to-br ${lv.btnClass} border-white ring-2 ring-amber-300 scale-[1.03]` : 'bg-slate-50 text-indigo-950 border-slate-200 hover:bg-white'
      }`;
      btn.innerHTML = `<div class="flex items-center justify-between gap-1"><span class="font-display font-bold text-xs sm:text-sm leading-tight">${lv.icon} Lv.${lv.num} ${lv.name}</span>${active ? '<span class="text-xs font-extrabold">✓</span>' : ''}</div><div class="text-[11px] font-bold mt-0.5 ${active ? 'text-white/95' : 'text-slate-600'}">${lv.desc}</div>`;
      btn.onclick = () => { sfx.playClick(); applyLevel(lid); renderSetupUI(); showToast(`Level: ${lv.icon} Lv.${lv.num} ${lv.name} (${lv.desc})`); };
      lvBox.appendChild(btn);
    });
  }

  const badge = document.getElementById('selected-arena-badge');
  if (badge) badge.textContent = `${curTh.icon} ${curTh.name}`;

  const themeBox = document.getElementById('theme-selector'); themeBox.innerHTML = '';
  THEME_ORDER.forEach(tid => {
    const th = THEMES[tid], active = currentThemeId === tid;
    const isJC = typeof isJetpackChasmArena === 'function' && isJetpackChasmArena(tid);
    const btn = document.createElement('button'); btn.type = 'button';
    btn.className = `card-scrim btn-juicy relative p-3 rounded-2xl bg-gradient-to-br ${th.cardBg} border-2 text-left flex flex-col gap-1 ${
      active ? 'border-amber-300 ring-2 ring-amber-400 shadow-lg scale-[1.02]' : 'border-white/70 opacity-95 hover:opacity-100'
    }`;
    btn.innerHTML = `
      ${active ? '<span class="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center text-[11px] font-black shadow">✓</span>' : ''}
      ${!active && isJC ? '<span class="absolute top-1.5 right-1.5 bg-sky-300 text-slate-950 text-[9px] font-extrabold px-1.5 py-0.5 rounded-full shadow">🚀🕳️</span>' : ''}
      <div class="flex items-center gap-2 pr-5">
        <span class="text-2xl shrink-0">${th.icon}</span>
        <span class="font-display font-bold text-sm text-white leading-tight">${th.name}</span>
      </div>
      <div class="text-[11px] font-semibold text-white/95 leading-snug line-clamp-2">${th.desc}</div>
    `;
    btn.onclick = () => { sfx.playClick(); applyTheme(tid); renderSetupUI(); };
    themeBox.appendChild(btn);
  });

  const countBox = document.getElementById('player-count-btns'); countBox.innerHTML = '';
  [2, 3, 4, 5].forEach(num => {
    const active = setupPlayerCount === num, btn = document.createElement('button'); btn.type = 'button';
    btn.className = `btn-juicy py-2 rounded-2xl font-display font-bold text-sm sm:text-base border-2 ${active ? 'bg-gradient-to-b from-sky-400 to-blue-500 text-white border-white ring-2 ring-sky-300' : 'bg-white text-indigo-800 border-sky-200 hover:bg-sky-50'}`;
    btn.textContent = `${num} Orang`;
    btn.onclick = () => { sfx.playClick(); setupPlayerCount = num; renderSetupUI(); };
    countBox.appendChild(btn);
  });

  const inputsBox = document.getElementById('player-inputs-container'); inputsBox.innerHTML = '';
  for (let i = 0; i < setupPlayerCount; i++) {
    const cfg = setupPlayersConfig[i], char = CHARACTERS[cfg.charIndex] || CHARACTERS[0];
    const row = document.createElement('div');
    row.className = `flex items-center gap-2 p-2 rounded-2xl border-2 shadow-sm transition ${char.cardClass}`;

    const charBtn = document.createElement('button'); charBtn.type = 'button';
    charBtn.className = `btn-juicy ${char.bg} w-12 h-12 rounded-2xl flex items-center justify-center text-3xl border-2 border-white shrink-0`;
    charBtn.textContent = char.emoji;
    charBtn.onclick = () => openCharPicker(i);

    const wrap = document.createElement('div'); wrap.className = 'flex-1 min-w-0';
    const inp = document.createElement('input');
    inp.type = 'text'; inp.maxLength = 16; inp.value = cfg.name; inp.placeholder = `Nama Pemain ${i + 1}`;
    inp.className = 'w-full font-extrabold text-indigo-950 bg-white/95 focus:bg-white border-2 border-white focus:border-sky-400 px-2.5 py-1 rounded-xl outline-none text-sm shadow-inner';
    inp.oninput = e => { cfg.name = e.target.value; };
    const lbl = document.createElement('div'); lbl.className = 'text-[11px] font-extrabold text-slate-600 mt-0.5 px-1 truncate';
    lbl.textContent = `✨ ${char.label}`;
    wrap.append(inp, lbl);

    const actCol = document.createElement('div');
    actCol.className = 'flex flex-col gap-1 shrink-0';

    const pickBtn = document.createElement('button'); pickBtn.type = 'button';
    pickBtn.className = 'btn-juicy bg-white text-indigo-900 border-2 border-sky-300 px-2 py-1 rounded-xl font-black text-[10px]';
    pickBtn.textContent = 'Ganti 3D';
    pickBtn.onclick = () => openCharPicker(i);

    const botBtn = document.createElement('button'); botBtn.type = 'button';
    botBtn.className = `btn-juicy px-2 py-1 rounded-xl font-black text-[10px] border-2 ${
      cfg.isBot
        ? 'bg-indigo-600 text-white border-indigo-300'
        : 'bg-emerald-50 text-emerald-800 border-emerald-300'
    }`;
    botBtn.textContent = cfg.isBot ? '🤖 Bot AI' : '👤 Orang';
    botBtn.onclick = () => {
      sfx.playClick();
      cfg.isBot = !cfg.isBot;
      renderSetupUI();
    };

    actCol.append(pickBtn, botBtn);
    row.append(charBtn, wrap, actCol);
    inputsBox.appendChild(row);
  }
  updateSetupSummary();
  if (window.Mabar && window.Mabar.mode === 'host') window.Mabar.broadcastLobby();
}

// =========================================================================
// MODE 1 DADU DI KOTAK 91–100
// =========================================================================
function isSingleDieTurn(player) {
  return !!(player && Number(player.tile) >= 91);
}

function resetDiceToCup(singleDie = false) {
  const cupHome = getCupHomeVec();
  diceLandingRings.forEach(r => { r.visible = false; });
  diceMeshes.forEach((d, idx) => {
    const show = singleDie ? idx === 0 : true;
    d.visible = show;
    if (show) {
      const offsetX = singleDie ? 0 : (idx === 0 ? -0.28 : 0.28);
      d.position.set(cupHome.x + offsetX, cupHome.y + 0.52, cupHome.z);
      d.scale.setScalar(1);
    } else {
      d.position.set(cupHome.x, -50, cupHome.z);
    }
  });
}

function syncDiceModeUI(singleDie) {
  const banner = document.getElementById('single-die-banner');
  if (banner) banner.classList.toggle('hidden', !singleDie);

  const rollBtn = document.getElementById('btn-roll');
  const rollText = document.getElementById('btn-roll-text');
  const rollIcon = document.getElementById('btn-roll-icon');
  const isMabarWait = !!(window.Mabar && window.Mabar.isActive() && currentPlayerIdx !== window.Mabar.mySlot);
  const isBotTurn = !!(players[currentPlayerIdx]?.isBot && !(window.Mabar && window.Mabar.isActive()));
  const activeName = (players[currentPlayerIdx]?.name || 'Lawan').toUpperCase();

  if (rollText) {
    rollText.textContent = isMabarWait
      ? `GILIRAN ${activeName}...`
      : (isBotTurn
        ? `🤖 BOT ${activeName}...`
        : (singleDie ? 'LEMPAR 1 DADU!' : 'LEMPAR 2 DADU!'));
  }
  if (rollIcon) rollIcon.textContent = isMabarWait ? '⏳' : (isBotTurn ? '🤖' : (singleDie ? '🎯' : '🎲'));
  if (rollBtn) {
    rollBtn.className = `btn-juicy ${
      (isMabarWait || isBotTurn)
        ? 'bg-gradient-to-b from-slate-400 to-slate-500'
        : (singleDie
          ? 'bg-gradient-to-b from-rose-500 via-orange-500 to-red-600'
          : 'bg-gradient-to-b from-yellow-400 via-amber-400 to-orange-500')
    } text-white font-display font-bold text-lg sm:text-2xl px-7 sm:px-10 py-3.5 sm:py-4 rounded-full border-4 border-white flex items-center gap-2.5 tracking-wide drop-shadow`;
    rollBtn.disabled = isAnimating || isGameOver || isMabarWait || isBotTurn;
  }

  if (!isShakingDice) resetDiceToCup(singleDie);
}

function scheduleBotTurnIfNeeded() {
  clearTimeout(botTurnTimer);
  if (isGameOver || isAnimating) return;
  if (window.Mabar && window.Mabar.isActive()) return;
  if (document.getElementById('game-hud').classList.contains('hidden')) return;
  const p = players[currentPlayerIdx];
  if (p && p.isBot && !p.finishedRank) {
    updateHUD(`🤖 Bot ${p.name} bersiap melempar...`);
    botTurnTimer = setTimeout(() => {
      if (!isAnimating && !isGameOver && players[currentPlayerIdx]?.isBot && !document.getElementById('game-hud').classList.contains('hidden')) {
        handleRollDice();
      }
    }, 1150);
  }
}

function startGame(mabarData = null) {
  sfx.playClick();
  isPeekingArena = false;
  isBattleVSActive = false;
  document.getElementById('battle-vs-modal')?.classList.add('hidden');
  document.getElementById('peek-arena-bar').classList.add('hidden');
  document.body.classList.remove('in-setup');
  closeCharPicker();
  const isMobile = window.innerWidth <= 900 && ('ontouchstart' in window || navigator.maxTouchPoints > 0);
  if (isMobile) toggleLandscapeMode(true);

  clearConfetti();
  clearGroup(duelEffectsGroup);
  clearTimeout(botTurnTimer);
  clearFloatingEmotes();
  snakeMoveRound = 0;
  finishOrder = Array.isArray(mabarData?.finishOrder) ? [...mabarData.finishOrder] : [];
  resetDiceToCup(false);
  players.forEach(p => { if (p.mesh) scene.remove(p.mesh); });
  players = [];

  if (mabarData && mabarData.playersConfig) {
    boardSeed = mabarData.boardSeed || String(Date.now());
    currentBoardMode = mabarData.boardMode || 'petualangan';
    setActiveLevel(mabarData.levelId || 'mudah');
    applyTheme(mabarData.themeId || 'kota');
    const prizeInp = document.getElementById('input-prize');
    if (prizeInp) prizeInp.value = mabarData.prize || '';
    setupPlayerCount = mabarData.playersConfig.length;
    setupPlayersConfig = mabarData.playersConfig.map(p => ({ name: p.name, charIndex: p.charIndex }));
    buildMysteryBoxes(mabarData.mysteryTiles);
  } else {
    boardSeed = String(Date.now() + Math.floor(Math.random() * 99999));
    applyLevel(currentLevelId);
    buildMysteryBoxes();
  }

  const curLv = LEVELS[currentLevelId] || LEVELS.mudah;
  const lvPill = document.getElementById('hud-level-pill');
  if (lvPill) {
    lvPill.textContent = `${curLv.icon} Lv.${curLv.num} ${curLv.name}`;
    lvPill.className = `text-[10px] font-black px-1.5 py-0.5 rounded-full ${curLv.badgeClass}`;
  }

  for (let i = 0; i < setupPlayerCount; i++) {
    const cfg = setupPlayersConfig[i], charData = CHARACTERS[cfg.charIndex] || CHARACTERS[0];
    const saved = mabarData && Array.isArray(mabarData.playersState) ? mabarData.playersState[i] : null;
    const evoLv = saved ? (saved.evoLevel || 0) : 0;
    const mesh = createCuteCharacterMesh(charData, evoLv > 0);
    if (evoLv > 0) mesh.scale.setScalar(evoLv >= 2 ? 1.24 : 1.15);
    scene.add(mesh);
    const isMabarSession = !!(mabarData && mabarData.playersConfig);
    players.push({
      id: i,
      name: (cfg.name || '').trim() || `Pemain ${i + 1}`,
      char: charData,
      tile: saved ? saved.tile : 1,
      mesh,
      bobOffset: i * 1.3,
      evoLevel: evoLv,
      skipTurns: saved ? (saved.skipTurns || 0) : 0,
      isBot: isMabarSession ? false : !!cfg.isBot,
      finishedRank: saved ? (saved.finishedRank || 0) : 0,
      stats: saved && saved.stats
        ? { ...saved.stats }
        : { ladders: 0, snakes: 0, duels: 0, boxes: 0, rolls: 0 }
    });
  }
  players.forEach((p, idx) => p.mesh.position.copy(getPlayerSlotPosition(p.tile, idx)));

  if (mabarData && Array.isArray(mabarData.collectedTiles)) {
    const colSet = new Set(mabarData.collectedTiles);
    mysteryBoxes.forEach(mb => {
      if (colSet.has(mb.tile)) {
        mb.collected = true;
        mysteryBoxGroup.remove(mb.mesh);
      }
    });
  }

  currentPlayerIdx = (mabarData && Number.isInteger(mabarData.currentPlayerIdx)) ? mabarData.currentPlayerIdx : 0;
  isAnimating = false;
  isGameOver = !!(mabarData && mabarData.isGameOver);
  document.getElementById('setup-modal').classList.add('hidden');
  document.getElementById('win-modal').classList.add('hidden');
  document.getElementById('game-hud').classList.remove('hidden');
  document.getElementById('dice-result-pill').classList.add('hidden');

  const isSmallScreen = window.innerWidth <= 920 || window.innerHeight <= 560;
  const listEl = document.getElementById('hud-players-list'), lblEl = document.getElementById('toggle-players-label');
  if (isSmallScreen) { listEl.classList.add('hidden'); lblEl.textContent = 'Skor'; }
  else { listEl.classList.remove('hidden'); lblEl.textContent = 'Sembunyikan'; }

  updateHUD('Tekan Lempar Dadu!');
  resetCameraView();
  scheduleBotTurnIfNeeded();
}

function updateHUD(statusText = '') {
  const p = players[currentPlayerIdx]; if (!p) return;
  const singleDie = isSingleDieTurn(p);

  document.getElementById('hud-turn-card').className = `pointer-events-auto bg-white/95 backdrop-blur-md rounded-3xl border-4 ${p.char.turnBorder} shadow-xl px-3.5 py-2.5 sm:px-4 sm:py-3 flex items-center gap-3 max-w-[62vw] sm:max-w-sm transition-colors`;
  const av = document.getElementById('hud-turn-avatar');
  av.textContent = p.char.emoji;
  av.className = `w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center text-3xl sm:text-4xl shadow-md border-4 border-white shrink-0 ${p.char.bg}`;
  document.getElementById('hud-turn-name').textContent = p.evoLevel > 0 ? `${p.name} ⭐` : p.name;
  if (statusText) document.getElementById('hud-turn-status').textContent = statusText;

  syncDiceModeUI(singleDie);

  const listEl = document.getElementById('hud-players-list'); listEl.innerHTML = '';
  players.forEach((pl, idx) => {
    const cur = idx === currentPlayerIdx, item = document.createElement('div');
    const in1DieZone = Number(pl.tile) >= 91;
    item.className = `flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl text-xs font-extrabold border-2 transition ${cur ? 'bg-gradient-to-r from-sky-400 to-blue-500 text-white border-white shadow-md scale-[1.03]' : `${pl.char.cardClass} text-indigo-900`}`;
    const medals = ['', '🥇', '🥈', '🥉', '4️⃣', '5️⃣'];
    const rankTag = pl.finishedRank > 0 ? ` ${medals[pl.finishedRank] || ''}` : '';
    const botTag = pl.isBot ? '🤖 ' : '';
    const skipTag = pl.skipTurns > 0 && !pl.finishedRank ? ` 💤${pl.skipTurns}x` : '';
    item.innerHTML = `<div class="flex items-center gap-1.5 min-w-0"><span class="text-base">${pl.char.emoji}</span><span class="truncate">${botTag}${pl.name}${pl.evoLevel > 0 ? ' ⭐' : ''}${skipTag}${rankTag}</span></div><span class="px-2 py-0.5 rounded-lg font-black ${cur ? 'bg-white/25 text-white' : (pl.finishedRank ? 'bg-amber-300 text-amber-950' : (in1DieZone ? 'bg-amber-200 text-amber-950' : 'bg-white text-sky-600 shadow-sm'))} shrink-0">${pl.finishedRank ? 'FIN' : pl.tile}${!pl.finishedRank && in1DieZone ? '🎯' : ''}</span>`;
    listEl.appendChild(item);
  });
}

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

// =========================================================================
// DUEL SALIP KILAT 3D (SAAT MENYALIP) + BATTLE VS USAP LAYAR (ANGKA SAMA)
// =========================================================================
function getDuelProfile(char) {
  if (char.isHotWheels) {
    if (char.id === 'hw_bull') return { type: 'smash', name: 'SERUDUKAN BANTENG MONSTER!! 🐂', color: 0xdc2626, grad: 'from-red-700 via-orange-500 to-amber-400', shake: 0.38 };
    if (char.id === 'hw_twinmill') return { type: 'nos', name: 'TWIN TURBO BLAST!! 🔥', color: 0xf97316, grad: 'from-orange-500 via-red-500 to-yellow-400', shake: 0.34 };
    if (char.id === 'hw_boneshaker') return { type: 'fire', name: 'SKULL NITRO CRASH!! 💀', color: 0xef4444, grad: 'from-slate-800 via-red-600 to-orange-500', shake: 0.36 };
    if (char.id === 'hw_shark') return { type: 'water', name: 'SHARK BITE DRIFT!! 🦈', color: 0x38bdf8, grad: 'from-blue-600 via-cyan-500 to-sky-400', shake: 0.32 };
    if (char.id === 'hw_deora') return { type: 'water', name: 'WAVE TURBO SMASH!! 🏄', color: 0x06b6d4, grad: 'from-cyan-500 via-teal-400 to-amber-400', shake: 0.30 };
    return { type: 'lightning', name: 'HYPER NEON OVERDRIVE!! ⚡', color: 0xa855f7, grad: 'from-purple-600 via-fuchsia-500 to-cyan-400', shake: 0.34 };
  }
  if (char.id === 'spongebob') return { type: 'water', name: 'BADAI GELEMBUNG!! 🫧', color: 0x38bdf8, grad: 'from-yellow-400 via-cyan-400 to-sky-500', shake: 0.26 };
  if (char.id === 'patrick') return { type: 'smash', name: 'HANTAMAN BINTANG!! ⭐', color: 0xf472b6, grad: 'from-pink-500 via-rose-400 to-lime-400', shake: 0.34 };
  if (char.id === 'squidward') return { type: 'beam', name: 'GELOMBANG KLARINET!! 🎷', color: 0x5eead4, grad: 'from-teal-500 via-cyan-500 to-indigo-500', shake: 0.24 };
  if (char.id === 'mrkrabs') return { type: 'bonk', name: 'CAPIT RAKSASA!! 🦀', color: 0xef4444, grad: 'from-red-600 via-orange-500 to-amber-400', shake: 0.28 };
  if (char.id === 'sandy') return { type: 'smash', name: 'KARATE CHOP!! 🥋', color: 0xf59e0b, grad: 'from-amber-500 via-pink-500 to-sky-500', shake: 0.32 };
  if (char.id === 'naruto') return { type: 'rasengan', name: 'RASENGAN!! 🍥', color: 0x38bdf8, grad: 'from-orange-500 via-amber-400 to-cyan-500', shake: 0.34 };
  if (char.id === 'sasuke') return { type: 'lightning', name: 'CHIDORI!! ⚡', color: 0x60a5fa, grad: 'from-indigo-700 via-purple-600 to-cyan-400', shake: 0.30 };
  if (char.id === 'sakura') return { type: 'smash', name: 'SHANNARO SMASH!! 🌸', color: 0xf472b6, grad: 'from-pink-500 via-rose-500 to-amber-400', shake: 0.36 };
  if (char.id === 'kakashi') return { type: 'lightning', name: 'RAIKIRI PETIR!! 🥷', color: 0x38bdf8, grad: 'from-emerald-600 via-teal-500 to-sky-400', shake: 0.30 };
  if (char.id === 'hinata') return { type: 'beam', name: 'TINJU SINGA KEMBAR!! 🦁', color: 0x818cf8, grad: 'from-purple-600 via-indigo-500 to-cyan-400', shake: 0.26 };
  if (char.id === 'ironman') return { type: 'beam', name: 'LASER UNIBEAM!', color: 0x38bdf8, grad: 'from-red-600 via-amber-500 to-cyan-500', shake: 0.24 };
  if (char.id === 'cap') return { type: 'shield', name: 'PERISAI BUMERANG!', color: 0x2563eb, grad: 'from-blue-600 via-red-500 to-sky-400', shake: 0.22 };
  if (char.id === 'thor') return { type: 'lightning', name: 'PETIR MJOLNIR!', color: 0x38bdf8, grad: 'from-slate-700 via-sky-500 to-yellow-400', shake: 0.30 };
  if (char.id === 'spiderman') return { type: 'web', name: 'JARING LABA-LABA!', color: 0xffffff, grad: 'from-red-600 via-rose-500 to-blue-600', shake: 0.16 };
  if (char.id === 'hulk') return { type: 'smash', name: 'HULK SMASH!!', color: 0x22c55e, grad: 'from-emerald-600 via-green-500 to-lime-500', shake: 0.38 };
  if (char.id === 'pikachu') return { type: 'lightning', name: 'SENGATAN PETIR!', color: 0xfacc15, grad: 'from-yellow-400 via-amber-500 to-orange-500', shake: 0.26 };
  if (char.id === 'charmander' || char.isDragon) return { type: 'fire', name: char.isDragon ? 'SEMBURAN API NAGA!' : 'SEMBURAN API!', color: 0xf97316, grad: 'from-red-600 via-orange-500 to-yellow-400', shake: 0.24 };
  if (char.id === 'squirtle') return { type: 'water', name: 'MERIAM AIR!', color: 0x38bdf8, grad: 'from-sky-500 via-cyan-400 to-blue-600', shake: 0.20 };
  if (char.id === 'bulbasaur') return { type: 'leaf', name: 'BADAI DAUN TAJAM!', color: 0x22c55e, grad: 'from-emerald-500 via-green-400 to-lime-400', shake: 0.18 };
  if (char.id === 'eevee') return { type: 'stars', name: 'HUJAN BINTANG!', color: 0xfacc15, grad: 'from-amber-400 via-pink-400 to-yellow-400', shake: 0.18 };
  if (char.isCar) return { type: 'nos', name: 'TURBO DRIFT NOS!', color: 0x38bdf8, grad: 'from-red-500 via-orange-500 to-sky-500', shake: 0.22 };
  if (char.isGugu) return { type: 'ice', name: 'BOLA SALJU PEMBEKU!', color: 0x7dd3fc, grad: 'from-cyan-400 via-sky-500 to-indigo-500', shake: 0.20 };
  return { type: 'bonk', name: 'TERJANGAN BINTANG!', color: 0xfacc15, grad: 'from-amber-400 via-pink-500 to-purple-500', shake: 0.20 };
}

function animateQuickOvertakeClash(attacker, victim) {
  return new Promise(resolve => {
    try {
      const prof = getDuelProfile(attacker.char);
      const isCarType = !!attacker.char.isCar || !!attacker.char.isHotWheels;
      const attBase = attacker.mesh.position.clone();
      const vicBase = victim.mesh.position.clone();
      const attScale = attacker.evoLevel >= 2 ? 1.24 : (attacker.evoLevel === 1 ? 1.15 : 1.0);
      const vicScale = victim.evoLevel >= 2 ? 1.24 : (victim.evoLevel === 1 ? 1.15 : 1.0);

      const dir = new THREE.Vector3().subVectors(vicBase, attBase);
      dir.y = 0;
      if (dir.lengthSq() < 0.001) dir.set(0, 0, 1); else dir.normalize();
      const attYaw = Math.atan2(dir.x, dir.z);
      const vicYaw = Math.atan2(-dir.x, -dir.z);
      const midPt = new THREE.Vector3().addVectors(attBase, vicBase).multiplyScalar(0.5);

      attacker.mesh.rotation.order = 'YXZ';
      victim.mesh.rotation.order = 'YXZ';
      attacker.mesh.rotation.set(0, attYaw, 0);
      victim.mesh.rotation.set(0, vicYaw, 0);

      showActionBanner(
        `⚡ SALIP KILAT! ${attacker.name}: ${prof.name}`,
        `Menyalip ${victim.name} dengan gaya! 🔥`,
        prof.grad
      );
      updateHUD(`⚡ ${attacker.name} menyalip ${victim.name}!`);
      if (autoCamera) focusCameraOn(midPt, new THREE.Vector3(0, 5.6, 6.6));

      if (isCarType) sfx.playCarNos();
      else if (prof.type === 'rasengan') sfx.playRasengan();
      else if (prof.type === 'lightning') sfx.playThunder();
      else sfx.playChargeUp();

      const dizzyRing = victim.mesh.userData.dizzyRing;
      const duration = 1200;
      let startTime = null, hitDone = false, lastFx = 0;

      function step(now) {
        if (startTime === null) startTime = now;
        const t = Math.max(0, Math.min(1, (now - startTime) / duration));

        if (t < 0.44) {
          const p = t / 0.44;
          const lunge = Math.sin(p * Math.PI);
          attacker.mesh.position.lerpVectors(attBase, vicBase.clone().addScaledVector(dir, -0.45), lunge);
          attacker.mesh.position.y = THREE.MathUtils.lerp(attBase.y, vicBase.y, lunge) + (isCarType ? lunge * 0.15 : lunge * 0.65);
          if (isCarType) {
            attacker.mesh.rotation.set(0, attYaw + p * Math.PI * 2, -0.22 * lunge);
            if (now - lastFx > 28) {
              lastFx = now;
              spawnMoveTrail(attacker.mesh.position.clone().add(new THREE.Vector3(0, 0.22, 0)), dir.clone().negate(), attacker.char.isHotWheels ? 'fire' : 'nos');
              spawnMoveTrail(attacker.mesh.position.clone().add(new THREE.Vector3(0, 0.14, 0)), dir.clone().negate(), 'dust');
            }
          } else {
            attacker.mesh.rotation.set(0.25 * lunge, attYaw, 0);
          }
        } else {
          const p = (t - 0.44) / 0.56;
          if (!hitDone) {
            hitDone = true;
            if (dizzyRing) dizzyRing.visible = true;
            screenShake = Math.max(screenShake, Math.min(0.26, prof.shake));
            if (prof.type === 'smash') sfx.playHulkSmash();
            else if (prof.type === 'lightning') sfx.playThunder();
            else if (sfx.playClash) sfx.playClash();
            else sfx.playShockwave();

            spawnShockwaveRing(vicBase, prof.color, 3.0, 0.48);
            spawnBurstParticles(vicBase, prof.type === 'smash' ? 'gamma' : (isCarType ? 'ladder' : 'dust'), 22);
            if (prof.type === 'fire' || prof.type === 'nos') {
              spawnFireBreath(attBase.clone().add(new THREE.Vector3(0, 0.5, 0)), dir, 1.0, 6);
            }
          }

          attacker.mesh.position.lerp(attBase, 0.18);
          attacker.mesh.rotation.set(0, attYaw, 0);

          const recoil = Math.sin(p * Math.PI);
          victim.mesh.position.set(
            vicBase.x + dir.x * recoil * 0.52,
            vicBase.y + recoil * 0.85,
            vicBase.z + dir.z * recoil * 0.52
          );
          victim.mesh.rotation.y = vicYaw + p * Math.PI * 4;
          victim.mesh.rotation.z = Math.sin(p * Math.PI * 6) * 0.35 * (1 - p);
          if (dizzyRing) dizzyRing.rotation.y += 0.40;
        }

        if (t < 1) requestAnimationFrame(step);
        else {
          attacker.mesh.position.copy(attBase); attacker.mesh.rotation.set(0, attYaw, 0); attacker.mesh.scale.setScalar(attScale);
          victim.mesh.position.copy(vicBase); victim.mesh.rotation.set(0, 0, 0); victim.mesh.scale.setScalar(vicScale);
          if (dizzyRing) dizzyRing.visible = false;
          resolve();
        }
      }
      requestAnimationFrame(step);
    } catch (e) {
      resolve();
    }
  });
}

function runInteractiveBattleVS(p1, p2) {
  return new Promise(resolve => {
    const modal = document.getElementById('battle-vs-modal');
    if (!modal) { resolve(true); return; }

    isBattleVSActive = true;
    const isMabar = !!(window.Mabar && window.Mabar.isActive());
    const p1Human = !p1.isBot && !isMabar;
    const p2Human = !p2.isBot && !isMabar;
    const isSplit2P = p1Human && p2Human;

    const prof1 = getDuelProfile(p1.char);
    const prof2 = getDuelProfile(p2.char);

    const centerTilePos = getTilePosition(p1.tile);
    const p1OrigPos = p1.mesh.position.clone();
    const p2OrigPos = p2.mesh.position.clone();
    const p1Scale = p1.evoLevel >= 2 ? 1.24 : (p1.evoLevel === 1 ? 1.15 : 1.0);
    const p2Scale = p2.evoLevel >= 2 ? 1.24 : (p2.evoLevel === 1 ? 1.15 : 1.0);

    const p1Stand = centerTilePos.clone().add(new THREE.Vector3(-1.35, 0.15, 0));
    const p2Stand = centerTilePos.clone().add(new THREE.Vector3( 1.35, 0.15, 0));
    p1.mesh.position.copy(p1Stand);
    p2.mesh.position.copy(p2Stand);
    p1.mesh.rotation.order = 'YXZ'; p2.mesh.rotation.order = 'YXZ';
    p1.mesh.rotation.set(0, Math.PI / 2, 0);
    p2.mesh.rotation.set(0, -Math.PI / 2, 0);

    isChaseCam = false; targetFov = 42;
    controlsTargetPos.set(centerTilePos.x, centerTilePos.y + 0.85, centerTilePos.z);
    cameraTargetPos.set(centerTilePos.x, centerTilePos.y + 2.35, centerTilePos.z + 5.8);
    isCameraLerping = true;

    document.getElementById('battle-p1-avatar').textContent = p1.char.emoji;
    document.getElementById('battle-p1-avatar').className = `w-9 h-9 sm:w-11 sm:h-11 rounded-xl ${p1.char.bg} flex items-center justify-center text-xl sm:text-2xl border-2 border-white shrink-0`;
    document.getElementById('battle-p1-name').textContent = `${p1.isBot ? '🤖 ' : ''}${p1.name}`;

    document.getElementById('battle-p2-avatar').textContent = p2.char.emoji;
    document.getElementById('battle-p2-avatar').className = `w-9 h-9 sm:w-11 sm:h-11 rounded-xl ${p2.char.bg} flex items-center justify-center text-xl sm:text-2xl border-2 border-white shrink-0`;
    document.getElementById('battle-p2-name').textContent = `${p2.isBot ? '🤖 ' : ''}${p2.name}`;

    const hp1Bar = document.getElementById('battle-p1-hp-bar');
    const hp2Bar = document.getElementById('battle-p2-hp-bar');
    const hp1Txt = document.getElementById('battle-p1-hp-text');
    const hp2Txt = document.getElementById('battle-p2-hp-text');
    const ult1Bar = document.getElementById('battle-p1-ult-bar');
    const ult2Bar = document.getElementById('battle-p2-ult-bar');
    const btnUlt1 = document.getElementById('btn-battle-ult-p1');
    const btnUlt2 = document.getElementById('btn-battle-ult-p2');
    const timerEl = document.getElementById('battle-timer');
    const promptEl = document.getElementById('battle-prompt');
    const splitDiv = document.getElementById('battle-split-divider');
    const fxLayer = document.getElementById('battle-fx-layer');
    const swipeZone = document.getElementById('battle-swipe-zone');
    const slashCanvas = document.getElementById('battle-slash-canvas');

    if (fxLayer) fxLayer.innerHTML = '';
    if (splitDiv) splitDiv.classList.toggle('hidden', !isSplit2P);
    if (promptEl) {
      promptEl.textContent = isSplit2P
        ? `⚔️ USAP KIRI (${p1.name}) vs USAP KANAN (${p2.name})!`
        : (isMabar
          ? `⚔️ BATTLE VS OTOMATIS (MABAR): ${p1.name} vs ${p2.name}!`
          : `⚔️ USAP LAYAR CEPAT UNTUK SERANG ${p2.name}!`);
    }

    modal.classList.remove('hidden');

    const ctx = slashCanvas.getContext('2d');
    function syncCanvasSize() {
      const r = swipeZone.getBoundingClientRect();
      slashCanvas.width = Math.max(1, r.width);
      slashCanvas.height = Math.max(1, r.height);
    }
    syncCanvasSize();

    let hp1 = 100, hp2 = 100;
    let ult1 = 0, ult2 = 0;
    let timeLeft = 15;
    let finished = false;
    let p1Anim = 0, p2Anim = 0;
    let lastHit1 = 0, lastHit2 = 0;
    const slashes = [];
    const pointers = new Map();
    const detRng = seededRand(`${boardSeed}_vs_${p1.id}_${p2.id}_${p1.tile}_${p1.stats.rolls}`);

    function updateBattleBars() {
      hp1 = Math.max(0, Math.round(hp1));
      hp2 = Math.max(0, Math.round(hp2));
      hp1Bar.style.width = `${hp1}%`;
      hp2Bar.style.width = `${hp2}%`;
      hp1Txt.textContent = `${hp1}/100`;
      hp2Txt.textContent = `${hp2}/100`;
      ult1Bar.style.width = `${Math.min(100, ult1)}%`;
      ult2Bar.style.width = `${Math.min(100, ult2)}%`;

      const ready1 = ult1 >= 100 && p1Human && !finished;
      const ready2 = ult2 >= 100 && p2Human && !finished;
      btnUlt1.disabled = !ready1;
      btnUlt2.disabled = !ready2;
      btnUlt1.textContent = ready1 ? `⚡ ${prof1.name}` : `⚡ JURUS P1 (${Math.min(100, Math.round(ult1))}%)`;
      btnUlt2.textContent = ready2 ? `🔥 ${prof2.name}` : `🔥 JURUS P2 (${Math.min(100, Math.round(ult2))}%)`;
    }

    function spawnFloatingDmg(side, text, isCrit = false) {
      if (!fxLayer) return;
      const el = document.createElement('div');
      el.className = `absolute font-display font-black drop-shadow-lg pointer-events-none transition-all duration-500 ${
        isCrit ? 'text-2xl sm:text-3xl text-amber-300' : 'text-lg sm:text-xl text-white'
      }`;
      el.style.left = side === 2 ? `${62 + Math.random() * 18}%` : `${16 + Math.random() * 18}%`;
      el.style.top = `${36 + Math.random() * 20}%`;
      el.textContent = text;
      fxLayer.appendChild(el);
      requestAnimationFrame(() => {
        el.style.transform = 'translateY(-48px) scale(1.15)';
        el.style.opacity = '0';
      });
      setTimeout(() => el.remove(), 550);
    }

    function dealAttack(attackerSide, isUlt = false) {
      if (finished) return;
      const now = performance.now();
      if (!isUlt) {
        if (attackerSide === 1 && now - lastHit1 < 170) return;
        if (attackerSide === 2 && now - lastHit2 < 170) return;
      }
      if (attackerSide === 1) lastHit1 = now; else lastHit2 = now;

      const rVal = isMabar ? detRng() : Math.random();
      const baseDmg = isUlt ? (26 + Math.floor(rVal * 10)) : (8 + Math.floor(rVal * 7));
      const isCrit = isUlt || rVal > 0.82;
      const dmg = isCrit && !isUlt ? Math.round(baseDmg * 1.35) : baseDmg;

      if (attackerSide === 1) {
        hp2 = Math.max(0, hp2 - dmg);
        if (isUlt) ult1 = 0; else ult1 = Math.min(100, ult1 + 22);
        p1Anim = 1.0; p2Anim = -1.0;
        spawnFloatingDmg(2, isUlt ? `💥 ${prof1.name} -${dmg}!` : `-${dmg}${isCrit ? '!' : ''}`, isCrit);
        spawnBurstParticles(p2Stand, isUlt ? 'ladder' : 'dust', isUlt ? 28 : 10);
        if (isUlt) spawnShockwaveRing(p2Stand, prof1.color, 3.2, 0.55);
      } else {
        hp1 = Math.max(0, hp1 - dmg);
        if (isUlt) ult2 = 0; else ult2 = Math.min(100, ult2 + 22);
        p2Anim = 1.0; p1Anim = -1.0;
        spawnFloatingDmg(1, isUlt ? `💥 ${prof2.name} -${dmg}!` : `-${dmg}${isCrit ? '!' : ''}`, isCrit);
        spawnBurstParticles(p1Stand, isUlt ? 'snake' : 'dust', isUlt ? 28 : 10);
        if (isUlt) spawnShockwaveRing(p1Stand, prof2.color, 3.2, 0.55);
      }

      if (isUlt) {
        sfx.playHulkSmash();
        screenShake = Math.max(screenShake, 0.36);
      } else {
        if (sfx.playClash) sfx.playClash(); else sfx.playShockwave();
        screenShake = Math.max(screenShake, 0.14);
      }

      updateBattleBars();
      if (hp1 <= 0 || hp2 <= 0) {
        finishBattle(hp2 <= 0);
      }
    }

    function onPointerDown(e) {
      if (finished || isMabar) return;
      const rect = swipeZone.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      pointers.set(e.pointerId, { x, y, lastX: x, lastY: y, accDist: 0 });
    }

    function onPointerMove(e) {
      if (finished || isMabar || !pointers.has(e.pointerId)) return;
      const rect = swipeZone.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const st = pointers.get(e.pointerId);
      const d = Math.hypot(x - st.lastX, y - st.lastY);
      if (d > 4) {
        let side = 1;
        if (isSplit2P) {
          side = x < rect.width * 0.5 ? 1 : 2;
        } else if (p1Human) {
          side = 1;
        } else if (p2Human) {
          side = 2;
        }
        slashes.push({ x1: st.lastX, y1: st.lastY, x2: x, y2: y, life: 1.0, color: side === 1 ? '#38bdf8' : '#fb7185' });
        st.accDist += d;
        st.lastX = x; st.lastY = y;

        if (st.accDist >= 48) {
          st.accDist = 0;
          dealAttack(side, false);
        }
      }
    }

    function onPointerUp(e) {
      pointers.delete(e.pointerId);
    }

    swipeZone.addEventListener('pointerdown', onPointerDown);
    swipeZone.addEventListener('pointermove', onPointerMove);
    swipeZone.addEventListener('pointerup', onPointerUp);
    swipeZone.addEventListener('pointercancel', onPointerUp);

    btnUlt1.onclick = () => { if (ult1 >= 100 && p1Human) dealAttack(1, true); };
    btnUlt2.onclick = () => { if (ult2 >= 100 && p2Human) dealAttack(2, true); };

    const aiInterval = setInterval(() => {
      if (finished) return;
      if (!p1Human) {
        const useUlt = ult1 >= 100;
        const rX = slashCanvas.width * 0.35;
        slashes.push({ x1: rX - 45, y1: slashCanvas.height * 0.55, x2: rX + 65, y2: slashCanvas.height * 0.35, life: 1.0, color: '#38bdf8' });
        dealAttack(1, useUlt);
      }
      if (!p2Human) {
        const useUlt = ult2 >= 100;
        const rX = slashCanvas.width * 0.65;
        slashes.push({ x1: rX + 45, y1: slashCanvas.height * 0.55, x2: rX - 65, y2: slashCanvas.height * 0.35, life: 1.0, color: '#fb7185' });
        dealAttack(2, useUlt);
      }
    }, isMabar ? 420 : 620);

    const countdownInterval = setInterval(() => {
      if (finished) return;
      timeLeft--;
      if (timerEl) timerEl.textContent = String(Math.max(0, timeLeft));
      if (timeLeft <= 0) {
        finishBattle(hp1 >= hp2);
      }
    }, 1000);

    let rafId = null;
    function renderBattleFrame() {
      if (finished) return;
      rafId = requestAnimationFrame(renderBattleFrame);

      ctx.clearRect(0, 0, slashCanvas.width, slashCanvas.height);
      for (let i = slashes.length - 1; i >= 0; i--) {
        const sl = slashes[i];
        sl.life -= 0.08;
        if (sl.life <= 0) { slashes.splice(i, 1); continue; }
        ctx.save();
        ctx.strokeStyle = sl.color;
        ctx.lineWidth = 8 * sl.life;
        ctx.lineCap = 'round';
        ctx.shadowColor = sl.color;
        ctx.shadowBlur = 14;
        ctx.globalAlpha = sl.life;
        ctx.beginPath();
        ctx.moveTo(sl.x1, sl.y1);
        ctx.lineTo(sl.x2, sl.y2);
        ctx.stroke();
        ctx.restore();
      }

      p1Anim *= 0.82;
      p2Anim *= 0.82;
      p1.mesh.position.set(p1Stand.x + p1Anim * 0.72, p1Stand.y + Math.abs(p1Anim) * 0.32, p1Stand.z);
      p2.mesh.position.set(p2Stand.x - p2Anim * 0.72, p2Stand.y + Math.abs(p2Anim) * 0.32, p2Stand.z);
      p1.mesh.rotation.z = -p1Anim * 0.25;
      p2.mesh.rotation.z =  p2Anim * 0.25;
    }

    updateBattleBars();
    if (timerEl) timerEl.textContent = '15';
    sfx.playChargeUp();
    renderBattleFrame();

    function finishBattle(p1Won) {
      if (finished) return;
      finished = true;
      clearInterval(aiInterval);
      clearInterval(countdownInterval);
      if (rafId) cancelAnimationFrame(rafId);

      swipeZone.removeEventListener('pointerdown', onPointerDown);
      swipeZone.removeEventListener('pointermove', onPointerMove);
      swipeZone.removeEventListener('pointerup', onPointerUp);
      swipeZone.removeEventListener('pointercancel', onPointerUp);

      const winner = p1Won ? p1 : p2;
      const loser = p1Won ? p2 : p1;
      if (promptEl) {
        promptEl.textContent = `🏆 ${winner.name} MENANG! (KUASAI KOTAK!) • ${loser.name} MUNDUR (-1)`;
      }
      sfx.playBonusSix();

      setTimeout(() => {
        modal.classList.add('hidden');
        isBattleVSActive = false;
        p1.mesh.position.copy(p1OrigPos); p1.mesh.rotation.set(0, 0, 0); p1.mesh.scale.setScalar(p1Scale);
        p2.mesh.position.copy(p2OrigPos); p2.mesh.rotation.set(0, 0, 0); p2.mesh.scale.setScalar(p2Scale);
        resolve(p1Won);
      }, 1100);
    }
  });
}

// Pemenang menguasai kotak (menggantikan lawan), yang kalah mundur -1 langkah
async function resolveSameTileBattles(activePlayer) {
  let safety = 0;
  while (activePlayer.tile > 1 && activePlayer.tile < 100 && safety < 4) {
    const rival = players.find(o => o.id !== activePlayer.id && !o.finishedRank && o.tile === activePlayer.tile);
    if (!rival) break;
    safety++;

    activePlayer.stats.duels++;
    rival.stats.duels++;

    const attackerWon = await runInteractiveBattleVS(activePlayer, rival);
    const winner = attackerWon ? activePlayer : rival;
    const loser = attackerWon ? rival : activePlayer;
    const contestedTile = winner.tile;

    showActionBanner(
      `⚔️ ${winner.name} MENANG BATTLE!`,
      `${winner.name} kuasai Kotak ${contestedTile} • ${loser.name} mundur -1!`,
      'from-amber-400 via-orange-500 to-rose-500'
    );

    let loseNewTile = Math.max(1, contestedTile - 1);
    while (loseNewTile > 1 && players.some(o => o.id !== loser.id && o.id !== winner.id && o.tile === loseNewTile)) {
      loseNewTile = Math.max(1, loseNewTile - 1);
    }

    winner.tile = contestedTile;
    loser.tile = loseNewTile;

    const winIdx = players.findIndex(p => p.id === winner.id);
    const loseIdx = players.findIndex(p => p.id === loser.id);

    await animateHop(loser, getPlayerSlotPosition(loser.tile, loseIdx), 260, 0, 1);
    rearrangeTileOccupants(contestedTile);
    rearrangeTileOccupants(loser.tile);
    await animateHop(winner, getPlayerSlotPosition(winner.tile, winIdx), 220, 0, 1);

    updateHUD(`${winner.name} kuasai Kotak ${winner.tile} | ${loser.name} → Kotak ${loser.tile}`);
    await sleep(320);

    activePlayer = winner;
  }
}

// =========================================================================
// ANIMASI DADU 3D (1 DADU DI 91–100 & 2 DADU DI 1–90)
// =========================================================================
function animateDiceRoll(results) {
  return new Promise(resolve => {
    try {
      if (!diceMeshes.length || !shakerGroup) { resolve(); return; }
      isShakingDice = true;
      const activeCount = results.length;
      const cupHome = getCupHomeVec();
      const safeY = typeof getCenterSafeDiceY === 'function' ? getCenterSafeDiceY() : 0.72;
      const displayY = Math.max(safeY + 2.4, 4.2);

      diceLandingRings.forEach(r => { r.visible = false; });
      diceMeshes.forEach((d, idx) => {
        const active = idx < activeCount;
        d.visible = active;
        if (!active) d.position.set(cupHome.x, -50, cupHome.z);
      });

      const startPositions = diceMeshes.map(d => d.position.clone());
      const targetEulers = results.map(val => getDiceRotationForValue(val));
      const landingPositions = activeCount === 1
        ? [new THREE.Vector3(0, displayY, 0)]
        : [new THREE.Vector3(-1.28, displayY, 0.25), new THREE.Vector3(1.28, displayY, -0.25)];

      const extraSpins = [new THREE.Vector3(Math.PI * 6, Math.PI * 4, Math.PI * 2), new THREE.Vector3(Math.PI * 4, Math.PI * 6, -Math.PI * 2)];
      const duration = 2400;
      let startTime = null, snappedLid = false, lastRattle = 0, focusedCenter = false;
      let b1Done = false, b2Done = false, b3Done = false, burstDone = false;

      if (autoCamera) focusCameraOn(new THREE.Vector3(cupHome.x - 3.5, cupHome.y + 1.4, cupHome.z - 0.5), new THREE.Vector3(4.5, 8.2, 9.8));

      function step(now) {
        if (startTime === null) startTime = now;
        const t = Math.max(0, Math.min(1, (now - startTime) / duration));

        if (t < 0.14) {
          const p = t / 0.14, ease = 1 - Math.pow(1 - p, 2);
          for (let idx = 0; idx < activeCount; idx++) {
            const d = diceMeshes[idx], ox = activeCount === 1 ? 0 : (idx === 0 ? -0.22 : 0.22);
            const inside = new THREE.Vector3(cupHome.x + ox, cupHome.y + 0.85, cupHome.z);
            d.position.lerpVectors(startPositions[idx], inside, ease);
            d.position.y += Math.sin(p * Math.PI) * 0.85; d.rotation.x += 0.12; d.rotation.y += 0.15;
          }
          if (shakerLid) { shakerLid.visible = true; shakerLid.position.y = THREE.MathUtils.lerp(4.2, 2.45, ease); }
          if (p > 0.85 && !snappedLid) { snappedLid = true; sfx.playCupSnap(); }
        } else if (t < 0.56) {
          const p = (t - 0.14) / 0.42;
          const lift = Math.sin(Math.min(1, p * 3.5) * (Math.PI / 2)) * 1.4;
          const env = Math.sin(p * Math.PI), waveA = p * Math.PI * 5.0;
          const sx = Math.sin(waveA) * 0.55 * (0.45 + env * 0.55);
          const sy = Math.abs(Math.cos(waveA)) * 0.52 * (0.45 + env * 0.55);
          const sz = Math.sin(waveA * 2) * 0.24 * env;
          shakerGroup.position.set(cupHome.x - 0.7 * lift + sx, cupHome.y + lift + sy, cupHome.z + sz);
          shakerGroup.rotation.set(sz * 0.6, 0, -sx * 0.55);
          if (shakerLid) { shakerLid.visible = true; shakerLid.position.y = 2.45 + Math.abs(Math.sin(waveA)) * 0.08; }
          if (now - lastRattle > 165) { lastRattle = now; sfx.playDiceRattle(); }
          for (let idx = 0; idx < activeCount; idx++) {
            const d = diceMeshes[idx], ox = activeCount === 1 ? 0 : (idx === 0 ? -0.20 : 0.20);
            d.position.set(shakerGroup.position.x + ox, shakerGroup.position.y + 0.85, shakerGroup.position.z);
            d.rotation.x += 0.24; d.rotation.y += 0.28; d.rotation.z += 0.18;
          }
        } else if (t < 0.90) {
          const p = (t - 0.56) / 0.34, moveEase = 1 - Math.pow(1 - p, 2.1);
          if (!focusedCenter && autoCamera) { focusedCenter = true; focusCameraOn(new THREE.Vector3(0, displayY, 0), new THREE.Vector3(0, 8.2, 5.4)); }
          const tilt = Math.sin(Math.min(1, p * 1.45) * Math.PI);
          shakerGroup.position.set(cupHome.x - 0.9 - tilt * 1.5, cupHome.y + 1.1 + tilt * 0.7, cupHome.z - tilt * 0.5);
          shakerGroup.rotation.set(0, 0, tilt * 1.32);
          if (shakerLid) { shakerLid.visible = p < 0.18; shakerLid.position.y = 2.45 + p * 14; }

          let bounceY = 0;
          if (p < 0.55) bounceY = Math.sin((p / 0.55) * Math.PI) * 4.4;
          else if (p < 0.80) {
            if (!b1Done) { b1Done = true; sfx.playDiceBounce(1.0); spawnBurstParticles(new THREE.Vector3(0, safeY, 0), 'dust', 8); }
            bounceY = Math.sin(((p - 0.55) / 0.25) * Math.PI) * 1.35;
          } else {
            if (!b2Done) { b2Done = true; sfx.playDiceBounce(0.55); }
            bounceY = Math.sin(((p - 0.80) / 0.20) * Math.PI) * 0.42;
          }

          const rotEase = 1 - Math.pow(1 - p, 2.8);
          for (let idx = 0; idx < activeCount; idx++) {
            const d = diceMeshes[idx], oz = activeCount === 1 ? 0 : (idx === 0 ? -0.35 : 0.35);
            const pourOrigin = new THREE.Vector3(cupHome.x - 1.8, cupHome.y + 2.4, cupHome.z - 0.2 + oz);
            d.position.lerpVectors(pourOrigin, landingPositions[idx], moveEase);
            d.position.y = THREE.MathUtils.lerp(cupHome.y + 2.4, landingPositions[idx].y, Math.min(1, p / 0.55)) + bounceY;
            const rem = 1 - rotEase;
            d.rotation.set(targetEulers[idx].x + extraSpins[idx].x * rem, targetEulers[idx].y + extraSpins[idx].y * rem, targetEulers[idx].z + extraSpins[idx].z * rem);
          }
        } else {
          const p = (t - 0.90) / 0.10;
          if (!b3Done) { b3Done = true; sfx.playDiceBounce(0.3); }
          if (!burstDone) {
            burstDone = true;
            spawnBurstParticles(new THREE.Vector3(0, displayY, 0), 'ladder', 22);
            for (let idx = 0; idx < activeCount; idx++) {
              const ring = diceLandingRings[idx];
              ring.position.set(landingPositions[idx].x, displayY - 0.62, landingPositions[idx].z);
              ring.visible = true;
            }
          }
          shakerGroup.position.lerp(cupHome, 0.22); shakerGroup.rotation.set(0, 0, 0);
          if (shakerLid) shakerLid.visible = false;
          const finalScale = activeCount === 1 ? 1.55 : 1.35;
          const popScale = finalScale + Math.sin(p * Math.PI) * 0.20;
          for (let idx = 0; idx < activeCount; idx++) {
            const d = diceMeshes[idx];
            d.position.copy(landingPositions[idx]); d.rotation.copy(targetEulers[idx]); d.scale.setScalar(popScale);
          }
        }

        if (t < 1) requestAnimationFrame(step);
        else {
          shakerGroup.position.copy(cupHome); shakerGroup.rotation.set(0, 0, 0);
          if (shakerLid) { shakerLid.visible = false; shakerLid.position.y = 2.45; }
          isShakingDice = false;
          const finalScale = activeCount === 1 ? 1.55 : 1.35;
          for (let idx = 0; idx < activeCount; idx++) {
            const d = diceMeshes[idx];
            d.position.copy(landingPositions[idx]); d.rotation.copy(targetEulers[idx]); d.scale.setScalar(finalScale);
          }
          resolve();
        }
      }
      requestAnimationFrame(step);
    } catch (err) { isShakingDice = false; if (shakerLid) shakerLid.visible = false; resolve(); }
  });
}

// =========================================================================
// ANIMASI JALAN (TEMPO PAS), MOBIL DRIFT, JETPACK SMOOTH ARC, JURANG & ULAR
// =========================================================================
function animateHop(player, targetPos, duration = 240, stepIdx = 0, totalSteps = 1) {
  return new Promise(resolve => {
    const startPos = player.mesh.position.clone();
    const dx = targetPos.x - startPos.x, dz = targetPos.z - startPos.z;
    const targetYaw = (Math.abs(dx) > 0.01 || Math.abs(dz) > 0.01) ? Math.atan2(dx, dz) : player.mesh.rotation.y;
    player.mesh.rotation.order = 'YXZ';
    const startYaw = player.mesh.rotation.y;
    const deltaYaw = Math.atan2(Math.sin(targetYaw - startYaw), Math.cos(targetYaw - startYaw));

    const isCar = !!player.char.isCar || !!player.char.isHotWheels;
    const isNarutoRunner = !!player.char.isNaruto;
    const isDragonFlyer = !!player.char.isDragon || (player.char.id === 'charmander' && player.evoLevel > 0);
    const isHeroFlyer = player.char.id === 'ironman' || player.char.id === 'thor';
    const isFirst = stepIdx === 0, isLast = stepIdx === totalSteps - 1;
    const baseScale = player.evoLevel >= 2 ? 1.24 : (player.evoLevel === 1 ? 1.15 : 1.0);

    let actualDuration = Math.max(240, Math.round(duration * 1.20));
    if (isCar) { if (isFirst || stepIdx % 2 === 0) sfx.playCarNos(); }
    else if (isNarutoRunner) { if (isFirst || stepIdx % 2 === 0) sfx.playSnowSlide(); }
    else if (isDragonFlyer) { if (isFirst || stepIdx % 2 === 0) sfx.playDragonFly(); }
    else if (player.char.id === 'ironman') { if (isFirst || stepIdx % 2 === 0) sfx.playRepulsor(); }
    else if (player.char.id === 'thor') { if (isFirst || stepIdx % 2 === 0) sfx.playThunder(); }
    else { sfx.playHop(); }

    let startTime = null;

    function step(now) {
      if (startTime === null) startTime = now;
      const t = Math.max(0, Math.min(1, (now - startTime) / actualDuration));

      let moveT = t;
      if (isFirst && isLast) moveT = t < 0.5 ? 2*t*t : 1 - Math.pow(-2*t + 2, 2)/2;
      else if (isFirst) moveT = 1 - Math.cos(t * Math.PI * 0.5);
      else if (isLast) moveT = Math.sin(t * Math.PI * 0.5);

      const curGroundY = THREE.MathUtils.lerp(startPos.y, targetPos.y, moveT);
      const curXZ = new THREE.Vector3(
        THREE.MathUtils.lerp(startPos.x, targetPos.x, moveT),
        curGroundY,
        THREE.MathUtils.lerp(startPos.z, targetPos.z, moveT)
      );

      const obsAct = (!isDragonFlyer && !isHeroFlyer && typeof getPassingObstacleAction === 'function')
        ? getPassingObstacleAction(curXZ, -1)
        : null;
      const obsPulse = obsAct ? Math.sin(t * Math.PI) : 0;

      const turnT = Math.min(1, t * 2.8);
      const curYaw = startYaw + deltaYaw * (1 - Math.pow(1 - turnT, 2));
      const forward = new THREE.Vector3(Math.sin(curYaw), 0, Math.cos(curYaw)).normalize();
      if (!isBattleVSActive) updateChaseCamera(player, forward);

      const jumpArc = isCar ? (obsAct === 'jump' ? obsPulse * 0.55 : 0) : (Math.sin(t * Math.PI) * 0.90 + (obsAct === 'jump' ? obsPulse * 0.72 : 0));
      const duckAmt = obsAct === 'duck' ? obsPulse * 0.30 : 0;
      player.mesh.position.set(curXZ.x, curGroundY + jumpArc - duckAmt * 0.35, curXZ.z);
      player.mesh.rotation.set(duckAmt * 0.42, curYaw, 0);
      const sy = Math.max(0.68, 1 + jumpArc * 0.18 - duckAmt);
      const sxz = 1 / Math.sqrt(sy);
      player.mesh.scale.set(baseScale * sxz, baseScale * sy, baseScale * sxz);

      if (t < 1) requestAnimationFrame(step);
      else {
        player.mesh.position.copy(targetPos);
        player.mesh.rotation.set(0, targetYaw, 0);
        player.mesh.scale.setScalar(baseScale);
        resolve();
      }
    }
    requestAnimationFrame(step);
  });
}

function animateSmoothPath(player, stepTiles) {
  return new Promise(resolve => {
    if (!stepTiles || !stepTiles.length) { resolve(); return; }

    const startPos = player.mesh.position.clone();
    const lastTile = stepTiles[stepTiles.length - 1];
    const endPos = getPlayerSlotPosition(lastTile, currentPlayerIdx);

    const waypoints = [startPos];
    for (let i = 0; i < stepTiles.length - 1; i++) {
      waypoints.push(getTilePosition(stepTiles[i]));
    }
    waypoints.push(endPos);

    const curve = new THREE.CatmullRomCurve3(waypoints, false, 'centripetal', 0.45);
    const totalSteps = stepTiles.length;

    const isCar = !!player.char.isCar || !!player.char.isHotWheels;
    const isNarutoRunner = !!player.char.isNaruto;
    const isDragonFlyer = !!player.char.isDragon || (player.char.id === 'charmander' && player.evoLevel > 0);
    const isHeroFlyer = player.char.id === 'ironman' || player.char.id === 'thor';
    const isSpidey = player.char.id === 'spiderman';
    const isHulk = player.char.id === 'hulk';
    const isGugu = !!player.char.isGugu;
    const isPokemon = !!player.char.isPokemon;
    const baseScale = player.evoLevel >= 2 ? 1.24 : (player.evoLevel === 1 ? 1.15 : 1.0);

    // Tempo tengah yang pas: lincah tapi tetap nyaman diikuti mata
    let msPerTile = 540;
    if (isCar) msPerTile = 480;
    else if (isNarutoRunner) msPerTile = 510;
    else if (isHeroFlyer) msPerTile = 530;
    else if (isDragonFlyer) msPerTile = 560;
    else if (isGugu) msPerTile = 520;
    else if (isHulk) msPerTile = 610;

    const totalDuration = Math.max(420, totalSteps * msPerTile);
    if (isGugu && player.mesh.userData.snowboard) player.mesh.userData.snowboard.visible = true;

    player.mesh.rotation.order = 'YXZ';
    let curYaw = player.mesh.rotation.y;
    let driftAngle = 0;
    let startTime = null, lastTrail = 0, lastDriftSfx = 0, lastSoundStep = -1, lastHulkStep = -1;

    function playStepAudio(stepIdx) {
      if (isCar) { if (stepIdx % 2 === 0) sfx.playCarNos(); }
      else if (isNarutoRunner) { if (stepIdx % 2 === 0) sfx.playSnowSlide(); }
      else if (isDragonFlyer) { if (stepIdx % 2 === 0) sfx.playDragonFly(); }
      else if (player.char.id === 'ironman') { if (stepIdx % 2 === 0) sfx.playRepulsor(); }
      else if (player.char.id === 'thor') { if (stepIdx % 2 === 0) sfx.playThunder(); }
      else if (isSpidey) sfx.playWebZip();
      else if (isGugu) { if (stepIdx % 2 === 0) sfx.playSnowSlide(); }
      else if (isPokemon) sfx.playPokemonStep();
      else if (!isHulk) sfx.playHop();
    }

    function step(now) {
      if (startTime === null) startTime = now;
      const t = Math.max(0, Math.min(1, (now - startTime) / totalDuration));

      const moveT = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const pt = curve.getPointAt(moveT);
      const tan = curve.getTangentAt(moveT);
      const tanAhead = curve.getTangentAt(Math.min(1, moveT + 0.045));

      const stepProgress = moveT * totalSteps;
      const curStepIdx = Math.min(totalSteps - 1, Math.floor(stepProgress));
      const curTile = stepTiles[curStepIdx];
      const localStepT = stepProgress - curStepIdx;

      if (curStepIdx !== lastSoundStep) {
        lastSoundStep = curStepIdx;
        playStepAudio(curStepIdx);
      }

      const obsAct = (!isDragonFlyer && !isHeroFlyer && typeof getPassingObstacleAction === 'function')
        ? getPassingObstacleAction(pt, curTile)
        : null;
      const obsPulse = obsAct ? Math.sin(localStepT * Math.PI) : 0;

      const desiredYaw = Math.atan2(tan.x, tan.z);
      const aheadYaw = Math.atan2(tanAhead.x, tanAhead.z);
      const turnCurve = Math.atan2(Math.sin(aheadYaw - desiredYaw), Math.cos(aheadYaw - desiredYaw));
      const deltaYaw = Math.atan2(Math.sin(desiredYaw - curYaw), Math.cos(desiredYaw - curYaw));
      curYaw += deltaYaw * 0.18;

      const slopePitch = Math.atan2(-tan.y, Math.hypot(tan.x, tan.z) || 1) * 0.65;
      const forward = new THREE.Vector3(Math.sin(curYaw), 0, Math.cos(curYaw)).normalize();
      const backward = forward.clone().negate();
      const right = new THREE.Vector3(Math.cos(curYaw), 0, -Math.sin(curYaw)).normalize();
      const bankRoll = THREE.MathUtils.clamp(-deltaYaw * 1.6, -0.28, 0.28);

      const rampIn = Math.min(1, t * 4.0);
      const rampOut = Math.min(1, (1 - t) * 4.0);
      const env = Math.min(rampIn, rampOut);

      updateChaseCamera(player, forward);
      const ud = player.mesh.userData;

      if (!isCar && !isDragonFlyer && !isHeroFlyer && now - lastTrail > 85) {
        lastTrail = now;
        const trailKind = currentThemeId === 'salju' ? 'dust' : (currentThemeId === 'naga' ? 'fire' : 'star');
        spawnMoveTrail(player.mesh.position.clone().add(new THREE.Vector3(0, 0.14, 0)), backward, trailKind);
      }

      if (isCar) {
        const isDrifting = Math.abs(turnCurve) > 0.085 && env > 0.25;
        const targetDrift = isDrifting ? THREE.MathUtils.clamp(turnCurve * 1.9, -0.52, 0.52) : 0;
        driftAngle = THREE.MathUtils.lerp(driftAngle, targetDrift, 0.18);

        const hopY = obsAct === 'jump' ? obsPulse * 0.52 : 0;
        const duckPitch = obsAct === 'duck' ? obsPulse * 0.16 : 0;
        const slideSide = right.clone().multiplyScalar(-driftAngle * 0.20);

        player.mesh.position.set(pt.x + slideSide.x, pt.y + hopY, pt.z + slideSide.z);
        player.mesh.rotation.set(
          slopePitch - env * 0.03 + duckPitch,
          curYaw + driftAngle,
          THREE.MathUtils.clamp(-driftAngle * 0.38, -0.22, 0.22)
        );
        player.mesh.scale.set(
          baseScale * (obsAct === 'duck' ? (1 + obsPulse * 0.10) : 0.98),
          baseScale * (obsAct === 'duck' ? (1 - obsPulse * 0.18) : 0.99),
          baseScale * (1 + env * 0.05)
        );

        if (isDrifting && now - lastDriftSfx > 260) {
          lastDriftSfx = now;
          sfx.playSnowSlide();
        }
        if (now - lastTrail > (isDrifting ? 26 : 38)) {
          lastTrail = now;
          const rearCenter = player.mesh.position.clone().add(new THREE.Vector3(0, 0.20, 0)).addScaledVector(backward, 0.52);
          if (isDrifting) {
            spawnMoveTrail(rearCenter.clone().addScaledVector(right, 0.28), backward, 'dust');
            spawnMoveTrail(rearCenter.clone().addScaledVector(right, -0.28), backward, player.char.isHotWheels ? 'fire' : 'nos');
          } else {
            spawnMoveTrail(rearCenter, backward, player.char.isHotWheels ? 'fire' : 'nos');
          }
        }
      } else if (isNarutoRunner) {
        const stride = stepProgress * Math.PI * 2.5;
        const runBob = Math.abs(Math.sin(stride)) * 0.12 * env;
        const extraHop = obsAct === 'jump' ? obsPulse * 0.68 : 0;
        const extraDuck = obsAct === 'duck' ? obsPulse * 0.26 : 0;
        player.mesh.position.set(pt.x, pt.y + runBob + extraHop - extraDuck * 0.35, pt.z);
        player.mesh.rotation.set(0.52 * env + slopePitch + extraDuck * 0.42, curYaw, bankRoll);
        player.mesh.scale.set(
          baseScale * (1 + extraDuck * 0.12),
          baseScale * Math.max(0.72, 1 - extraDuck * 0.28),
          baseScale
        );
        if (ud.armL && ud.armR) {
          ud.armL.rotation.set(1.18 * env, 0, -0.18 * env);
          ud.armR.rotation.set(1.18 * env, 0,  0.18 * env);
        }
        if (ud.legL && ud.legR) {
          ud.legL.rotation.x = (-0.25 + Math.sin(stride) * 0.90) * env;
          ud.legR.rotation.x = (-0.25 - Math.sin(stride) * 0.90) * env;
        }
        if (ud.bandTail) ud.bandTail.rotation.x = (0.50 + Math.sin(stride * 2) * 0.16) * env;
      } else if (isDragonFlyer || isHeroFlyer) {
        const flyH = Math.sin(Math.min(1, t) * Math.PI) > 0 ? (1.40 * env + Math.sin(stepProgress * Math.PI * 1.2) * 0.14 * env) : 0;
        const flyPitch = isHeroFlyer ? (0.48 * env) : (0.16 * env);
        player.mesh.position.set(pt.x, pt.y + flyH, pt.z);
        player.mesh.rotation.set(flyPitch + slopePitch * 0.4, curYaw, bankRoll);
      } else if (isSpidey) {
        const baseJump = Math.sin(localStepT * Math.PI) * 1.18;
        const extraJump = obsAct === 'jump' ? obsPulse * 0.65 : 0;
        player.mesh.position.set(pt.x, pt.y + baseJump + extraJump, pt.z);
        player.mesh.rotation.set(localStepT * Math.PI * 2, curYaw, bankRoll * 0.4);
      } else if (isHulk) {
        const jumpArc = Math.sin(localStepT * Math.PI) * 1.10 + (obsAct === 'jump' ? obsPulse * 0.55 : 0);
        const duckSq = obsAct === 'duck' ? obsPulse * 0.24 : 0;
        player.mesh.position.set(pt.x, pt.y + jumpArc - duckSq * 0.3, pt.z);
        player.mesh.rotation.set(jumpArc * 0.12 + duckSq * 0.28, curYaw, bankRoll * 0.35);
        player.mesh.scale.set(baseScale * (1 + duckSq * 0.14), baseScale * Math.max(0.75, 1 - duckSq), baseScale);
        if (localStepT > 0.86 && curStepIdx !== lastHulkStep) {
          lastHulkStep = curStepIdx;
          sfx.playHulkSmash(); screenShake = Math.max(screenShake, 0.14);
          spawnShockwaveRing(pt, 0x4ade80, 1.7, 0.32); spawnBurstParticles(pt, 'gamma', 7);
        }
      } else if (isGugu) {
        const carve = Math.sin(stepProgress * Math.PI);
        const extraHop = obsAct === 'jump' ? obsPulse * 0.65 : 0;
        const extraDuck = obsAct === 'duck' ? obsPulse * 0.24 : 0;
        player.mesh.position.set(pt.x + right.x * carve * 0.14 * env, pt.y + 0.06 * env + extraHop - extraDuck * 0.3, pt.z + right.z * carve * 0.14 * env);
        player.mesh.rotation.set(0.06 + slopePitch + extraDuck * 0.32, curYaw + carve * 0.20 * env, -carve * 0.20 * env + bankRoll * 0.4);
        player.mesh.scale.set(baseScale * (1 + extraDuck * 0.12), baseScale * Math.max(0.75, 1 - extraDuck), baseScale);
      } else {
        const stride = stepProgress * Math.PI * 2;
        const baseJump = Math.sin(localStepT * Math.PI) * 0.68;
        const extraJump = obsAct === 'jump' ? obsPulse * 0.72 : 0;
        const duckAmt = obsAct === 'duck' ? obsPulse * 0.30 : 0;

        player.mesh.position.set(pt.x, pt.y + baseJump + extraJump - duckAmt * 0.35, pt.z);
        player.mesh.rotation.set(0.08 * env + slopePitch * 0.4 + duckAmt * 0.38, curYaw, bankRoll * 0.6);

        const sy = Math.max(0.70, 1 + (baseJump + extraJump) * 0.18 - duckAmt - (localStepT > 0.85 ? (localStepT - 0.85) * 0.5 : 0));
        const sxz = 1 / Math.sqrt(sy);
        player.mesh.scale.set(baseScale * sxz, baseScale * sy, baseScale * sxz);

        if (ud.legL && ud.legR) {
          ud.legL.rotation.x = Math.sin(stride) * 0.68 * env;
          ud.legR.rotation.x = -Math.sin(stride) * 0.68 * env;
        }
        if (ud.armL && ud.armR) {
          ud.armL.rotation.x = -Math.sin(stride) * 0.54 * env;
          ud.armR.rotation.x =  Math.sin(stride) * 0.54 * env;
        }
      }

      if (t < 1) requestAnimationFrame(step);
      else {
        player.mesh.position.copy(endPos);
        player.mesh.rotation.set(0, curYaw, 0);
        player.mesh.scale.setScalar(baseScale);
        if (isGugu && ud.snowboard) ud.snowboard.visible = false;
        if (ud.armL) ud.armL.rotation.set(0, 0, 0);
        if (ud.armR) ud.armR.rotation.set(0, 0, 0);
        if (ud.legL) ud.legL.rotation.set(0, 0, 0);
        if (ud.legR) ud.legR.rotation.set(0, 0, 0);
        if (ud.bandTail) ud.bandTail.rotation.set(0, 0, 0);
        resolve();
      }
    }
    requestAnimationFrame(step);
  });
}

function animateMysteryBoxEvolution(player, boxObj) {
  return new Promise(resolve => {
    boxObj.collected = true;
    mysteryBoxGroup.remove(boxObj.mesh);

    sfx.playEvolution();
    player.evoLevel = (player.evoLevel || 0) + 1;
    const evoTitle = player.evoLevel === 1 ? `⚡ EVOLUSI! ${player.name} Berubah! ✨` : `🌟 MEGA EVOLUSI Lv.${player.evoLevel}! ${player.name}!`;
    const evoSub = player.evoLevel === 1 ? `Menjadi ${player.char.evoLabel || ('Super ' + player.char.label)}!` : `Kekuatan & Aura semakin keren!`;
    showActionBanner(evoTitle, evoSub, 'from-yellow-400 via-orange-500 to-pink-500');
    if (autoCamera) focusCameraOn(player.mesh.position, new THREE.Vector3(0, 4.8, 5.8));

    const basePos = player.mesh.position.clone(), oldRotY = player.mesh.rotation.y, duration = 1750;
    let startTime = null, swapped = false;
    spawnBurstParticles(basePos, 'ladder', 32);
    spawnShockwaveRing(basePos, 0xfacc15, 2.8, 0.55);

    function step(now) {
      if (startTime === null) startTime = now;
      const t = Math.max(0, Math.min(1, (now - startTime) / duration));
      if (t >= 0.48 && !swapped) {
        swapped = true;
        const newMesh = createCuteCharacterMesh(player.char, true);
        newMesh.position.copy(player.mesh.position); newMesh.rotation.copy(player.mesh.rotation);
        scene.remove(player.mesh); scene.add(newMesh); player.mesh = newMesh;
        spawnBurstParticles(basePos, 'ladder', 40); spawnShockwaveRing(basePos, 0x38bdf8, 3.6, 0.65);
      }
      player.mesh.position.set(basePos.x, basePos.y + Math.sin(t * Math.PI) * 1.15, basePos.z);
      player.mesh.rotation.y = oldRotY + t * Math.PI * 6;
      const targetSc = player.evoLevel >= 2 ? 1.24 : 1.15;
      player.mesh.scale.setScalar(swapped ? targetSc + Math.sin((t - 0.48) * Math.PI * 2) * 0.16 : 1 + Math.sin(t * Math.PI * 4) * 0.12);

      if (t < 1) requestAnimationFrame(step);
      else {
        player.mesh.position.copy(basePos); player.mesh.rotation.set(0, oldRotY, 0); player.mesh.scale.setScalar(targetSc);
        updateHUD('Keren! Karakter Berevolusi! ⚡'); resolve();
      }
    }
    requestAnimationFrame(step);
  });
}

async function animateSurpriseBox(player, boxObj) {
  boxObj.collected = true;
  mysteryBoxGroup.remove(boxObj.mesh);

  const pos = player.mesh.position.clone();
  const effect = boxObj.effect || 'forward';
  const val = boxObj.value || 2;

  if (effect === 'quake') {
    sfx.playHulkSmash();
    sfx.playStartled();
    screenShake = Math.max(screenShake, 0.55);
    spawnShockwaveRing(pos, 0xf97316, 4.5, 0.75);
    spawnBurstParticles(pos, 'dust', 34);
    showActionBanner(
      `🌋 GEMPA PAPAN! Arena Berubah!`,
      `Semua posisi rintangan & bonus diacak ulang secara otomatis! 🔀`,
      'from-orange-500 via-red-600 to-purple-700'
    );
    updateHUD('🌋 Gempa! Posisi arena diacak ulang!');
    await sleep(650);

    boardSeed = `${boardSeed}_q${player.tile}`;
    applyLevel(currentLevelId);
    sfx.playShockwave();
    screenShake = Math.max(screenShake, 0.35);
    await sleep(950);
    return { extraTurn: false, gotSkip: false };
  }

  if (effect === 'forward') {
    sfx.playSpeedRing(2);
    spawnShockwaveRing(pos, 0x38bdf8, 3.0, 0.55);
    spawnBurstParticles(pos, 'ladder', 26);
    showActionBanner(
      `🎁 KOTAK KEJUTAN! ${player.name} Maju +${val}! 🚀`,
      `Hoki! Bonus melangkah ${val} kotak ke depan!`,
      'from-cyan-400 via-sky-500 to-indigo-500'
    );
    updateHUD(`🎁 Maju +${val} langkah!`);
    await sleep(450);

    const prevTile = player.tile;
    const endTile = Math.min(100, player.tile + val);
    const fSteps = [];
    for (let s = player.tile + 1; s <= endTile; s++) fSteps.push(s);
    for (let i = 0; i < fSteps.length; i++) {
      player.tile = fSteps[i];
      await animateHop(player, getPlayerSlotPosition(fSteps[i], currentPlayerIdx), 210, i, fSteps.length);
    }
    rearrangeTileOccupants(prevTile);
    rearrangeTileOccupants(player.tile);
    isChaseCam = false; targetFov = 45;
    return { extraTurn: false, gotSkip: false };
  }

  if (effect === 'reroll') {
    sfx.playBonusSix();
    spawnShockwaveRing(pos, 0x22c55e, 3.0, 0.55);
    spawnBurstParticles(pos, 'ladder', 28);
    showActionBanner(
      `🎁 KOTAK KEJUTAN! Kocok Dadu Lagi! 🎲✨`,
      `${player.name} dapat bonus 1x lempar dadu ekstra!`,
      'from-emerald-400 via-teal-500 to-cyan-500'
    );
    updateHUD('🎁 Bonus kocok dadu lagi!');
    await sleep(550);
    return { extraTurn: true, gotSkip: false };
  }

  if (effect === 'backward') {
    sfx.playStartled();
    spawnShockwaveRing(pos, 0xc084fc, 2.8, 0.55);
    spawnBurstParticles(pos, 'snake', 24);
    showActionBanner(
      `🎁 ZONK! ${player.name} Mundur -${val} Langkah! 🌀`,
      `Aduh! Terpaksa mundur ${val} kotak ke belakang!`,
      'from-purple-500 via-fuchsia-500 to-rose-500'
    );
    updateHUD(`🌀 Mundur ${val} langkah!`);
    await sleep(450);

    const prevTile = player.tile;
    const endTile = Math.max(1, player.tile - val);
    const bSteps = [];
    for (let s = player.tile - 1; s >= endTile; s--) bSteps.push(s);
    for (let i = 0; i < bSteps.length; i++) {
      player.tile = bSteps[i];
      await animateHop(player, getPlayerSlotPosition(bSteps[i], currentPlayerIdx), 220, i, bSteps.length);
    }
    rearrangeTileOccupants(prevTile);
    rearrangeTileOccupants(player.tile);
    isChaseCam = false; targetFov = 45;
    return { extraTurn: false, gotSkip: false };
  }

  sfx.playGubrak();
  player.skipTurns = Math.min(2, (player.skipTurns || 0) + val);
  spawnShockwaveRing(pos, 0xf43f5e, 2.8, 0.55);
  spawnBurstParticles(pos, 'dust', 22);
  showActionBanner(
    `🎁 ZONK! ${player.name} Di-Skip ${val}x Putaran! 💤`,
    `Istirahat dulu ya, maksimal 2x putaran!`,
    'from-rose-500 via-red-500 to-purple-600'
  );
  updateHUD(`💤 Kena skip ${player.skipTurns}x putaran!`);
  await sleep(600);
  return { extraTurn: false, gotSkip: true };
}

// =========================================================================
// TANGGA KLASIK 3D ATAU JETPACK RANSEL TERBANG 1 LENGKUNGAN MULUS
// =========================================================================
function animateLadderClimb(player, ladder) {
  return new Promise(resolve => {
    const useJetpack = typeof isJetpackChasmArena === 'function' && isJetpackChasmArena(currentThemeId);
    const isMega = !!ladder.isMega;
    const isOneTime = !!ladder.oneTime;
    const path = ladderPaths[ladder.start];
    const startPos = path ? path.startVec.clone() : player.mesh.position.clone();
    const endPos = getPlayerSlotPosition(ladder.end, currentPlayerIdx);
    const climbDir = new THREE.Vector3().subVectors(endPos, startPos).normalize();
    const flatFwd = new THREE.Vector3(climbDir.x, 0, climbDir.z);
    if (flatFwd.lengthSq() < 0.001) flatFwd.set(0, 0, 1); else flatFwd.normalize();
    const rightVec = new THREE.Vector3(-flatFwd.z, 0, flatFwd.x).normalize();
    const climbYaw = Math.atan2(flatFwd.x, flatFwd.z);
    const baseScale = player.evoLevel >= 2 ? 1.24 : (player.evoLevel === 1 ? 1.15 : 1.0);

    if (useJetpack) {
      sfx.playRepulsor();
      showActionBanner(
        isMega
          ? `🌈🚀 MEGA JETPACK! ${player.name} TERBANG TINGGI!`
          : (isOneTime
            ? `💎🚀 JETPACK SEKALI PAKAI! ${player.name} Lepas Landas!`
            : `🚀 JETPACK WORMS 3D! ${player.name} Pakai Ransel Roket!`),
        `Terbang melengkung mulus dari Kotak ${ladder.start} → Kotak ${ladder.end}! 🔥`,
        isMega
          ? 'from-yellow-400 via-cyan-500 to-indigo-600'
          : 'from-sky-500 via-blue-600 to-orange-500'
      );

      let padJetpackRef = null;
      if (typeof animatedLadders !== 'undefined' && Array.isArray(animatedLadders)) {
        const found = animatedLadders.find(a => a.isJetpack && a.startPos.distanceTo(startPos) < 1.2);
        if (found && found.jetpackMesh) {
          padJetpackRef = found.jetpackMesh;
          padJetpackRef.visible = false;
        }
      }

      let wornJetpack = null;
      const nozzleL = new THREE.Object3D();
      const nozzleR = new THREE.Object3D();
      const isCarType = !!player.char.isCar || !!player.char.isHotWheels;

      if (typeof createJetpack3D === 'function') {
        wornJetpack = createJetpack3D(isMega, isOneTime);
        const strapMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.65 });
        [-0.16, 0.16].forEach(sx => {
          const strap = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.30, 0.28), strapMat);
          strap.position.set(sx, 0.08, 0.14);
          wornJetpack.add(strap);
        });
        nozzleL.position.set(-0.14, -0.32, 0);
        nozzleR.position.set( 0.14, -0.32, 0);
        wornJetpack.add(nozzleL, nozzleR);

        if (isCarType) {
          wornJetpack.position.set(0, 0.44, -0.38);
          wornJetpack.rotation.x = 0.45;
          wornJetpack.scale.setScalar(0.95);
        } else {
          wornJetpack.position.set(0, 0.58, -0.30);
          wornJetpack.scale.setScalar(0.96);
        }
        player.mesh.add(wornJetpack);
      }

      const dist = Math.max(2.5, startPos.distanceTo(endPos));
      const curveSide = (ladder.start % 2 === 0) ? 1 : -1;
      const swayAmp = Math.min(2.6, Math.max(1.2, dist * 0.24)) * curveSide;
      const peakH = isMega ? 4.6 : 3.2;

      const hoverStart = startPos.clone().add(new THREE.Vector3(0, 0.95, 0));
      const hoverEnd = endPos.clone().add(new THREE.Vector3(0, 0.85, 0));
      const flightPts = [];
      const segs = 16;
      for (let i = 0; i <= segs; i++) {
        const u = i / segs;
        const p = new THREE.Vector3().lerpVectors(hoverStart, hoverEnd, u);
        const env = Math.sin(u * Math.PI);
        p.addScaledVector(rightVec, env * swayAmp);
        p.y += env * peakH;
        flightPts.push(p);
      }
      const flightCurve = new THREE.CatmullRomCurve3(flightPts, false, 'centripetal', 0.5);

      player.mesh.rotation.order = 'YXZ';
      const duration = isMega ? 3100 : 2700;
      let startTime = null, lastTrail = 0, lastJetSfx = 0, landDone = false;
      let smoothYaw = climbYaw, smoothPitch = 0, smoothRoll = 0;
      const smoothCamFwd = flatFwd.clone();
      const worldNozL = new THREE.Vector3();
      const worldNozR = new THREE.Vector3();
      const exhaustDir = new THREE.Vector3();
      spawnShockwaveRing(startPos, 0xf97316, 2.8, 0.52);

      function emitRocketExhaust() {
        if (!wornJetpack) return;
        nozzleL.getWorldPosition(worldNozL);
        nozzleR.getWorldPosition(worldNozR);
        exhaustDir.set(0, -1, -0.35).applyQuaternion(player.mesh.quaternion).normalize();
        spawnFireBreath(worldNozL, exhaustDir, 0.95, 2);
        spawnFireBreath(worldNozR, exhaustDir, 0.95, 2);
        spawnMoveTrail(worldNozL, exhaustDir, 'dust');
        spawnMoveTrail(worldNozR, exhaustDir, isMega ? 'nos' : 'fire');
      }

      function stepJet(now) {
        if (startTime === null) startTime = now;
        const t = Math.max(0, Math.min(1, (now - startTime) / duration));

        if (wornJetpack && wornJetpack.userData.flames) {
          const fl = 0.85 + Math.sin(now * 0.05) * 0.45;
          wornJetpack.userData.flames.forEach(f => f.scale.set(1.2, fl * 1.65, 1.2));
        }

        if (t < 0.14) {
          const p = t / 0.14;
          const easeUp = 1 - Math.pow(1 - p, 2);
          player.mesh.position.lerpVectors(startPos, hoverStart, easeUp);
          smoothPitch = THREE.MathUtils.lerp(smoothPitch, 0.24, 0.18);
          smoothRoll = THREE.MathUtils.lerp(smoothRoll, 0, 0.18);
          player.mesh.rotation.set(smoothPitch, smoothYaw, smoothRoll);
          if (now - lastTrail > 26) { lastTrail = now; emitRocketExhaust(); }
          if (autoCamera) updateChaseCamera(player, smoothCamFwd, 5);
        } else if (t < 0.86) {
          const p = (t - 0.14) / 0.72;
          const ease = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
          const curPt = flightCurve.getPointAt(ease);
          const tan = flightCurve.getTangentAt(ease).normalize();

          const targetYaw = Math.atan2(tan.x, tan.z);
          const dYaw = Math.atan2(Math.sin(targetYaw - smoothYaw), Math.cos(targetYaw - smoothYaw));
          smoothYaw += dYaw * 0.14;

          const targetPitch = THREE.MathUtils.clamp(0.32 - tan.y * 0.30, 0.10, 0.48);
          const targetRoll = Math.sin(ease * Math.PI) * (-curveSide * 0.32);
          smoothPitch = THREE.MathUtils.lerp(smoothPitch, targetPitch, 0.14);
          smoothRoll = THREE.MathUtils.lerp(smoothRoll, targetRoll, 0.12);

          player.mesh.position.copy(curPt);
          player.mesh.rotation.set(smoothPitch, smoothYaw, smoothRoll);

          if (now - lastJetSfx > 260) { lastJetSfx = now; sfx.playRepulsor(); }
          if (now - lastTrail > 24) { lastTrail = now; emitRocketExhaust(); }

          if (autoCamera) {
            const tanFlat = new THREE.Vector3(tan.x, 0, tan.z);
            if (tanFlat.lengthSq() > 0.001) tanFlat.normalize(); else tanFlat.copy(flatFwd);
            const desiredCamDir = flatFwd.clone().multiplyScalar(0.75).addScaledVector(tanFlat, 0.25).normalize();
            smoothCamFwd.lerp(desiredCamDir, 0.08).normalize();
            updateChaseCamera(player, smoothCamFwd, isMega ? 9 : 7);
          }
        } else {
          const p = (t - 0.86) / 0.14;
          const easeDown = p * p * (3 - 2 * p);
          player.mesh.position.lerpVectors(hoverEnd, endPos, easeDown);
          smoothPitch = THREE.MathUtils.lerp(smoothPitch, 0, 0.22);
          smoothRoll = THREE.MathUtils.lerp(smoothRoll, 0, 0.22);
          player.mesh.rotation.set(smoothPitch, smoothYaw, smoothRoll);
          if (p < 0.7 && now - lastTrail > 32) { lastTrail = now; emitRocketExhaust(); }
          if (p > 0.78 && !landDone) {
            landDone = true;
            sfx.playShockwave();
            spawnShockwaveRing(endPos, 0x38bdf8, 3.6, 0.58);
            spawnBurstParticles(endPos, 'ladder', 28);
            screenShake = Math.max(screenShake, 0.20);
          }
        }

        if (t < 1) requestAnimationFrame(stepJet);
        else {
          if (wornJetpack) player.mesh.remove(wornJetpack);
          if (padJetpackRef) padJetpackRef.visible = true;
          player.mesh.position.copy(endPos);
          player.mesh.rotation.set(0, climbYaw, 0);
          player.mesh.scale.setScalar(baseScale);
          isChaseCam = false; targetFov = 45;
          resolve();
        }
      }
      requestAnimationFrame(stepJet);
      return;
    }

    sfx.playChargeUp();
    showActionBanner(
      isMega
        ? `🌈 MEGA TANGGA LANGIT! ${player.name} TERBANG! 🚀`
        : (isOneTime
          ? `💎 TANGGA SEKALI PAKAI! ${player.name} Dapat duluan! 🚀`
          : `🚀 TURBO TANGGA! ${player.name} Melesat! 🪜✨`),
      isOneTime
        ? `Naik ${ladder.start} → ${ladder.end}, lalu tangganya langsung hancur! 💥`
        : `Naik dari Kotak ${ladder.start} ke Kotak ${ladder.end}!`,
      isMega
        ? 'from-yellow-400 via-pink-500 to-cyan-500'
        : (isOneTime ? 'from-pink-500 via-fuchsia-500 to-amber-400' : 'from-amber-400 via-orange-500 to-pink-500')
    );

    const isCar = !!player.char.isCar || !!player.char.isHotWheels;
    const isFlyer = !!player.char.isDragon || player.char.id === 'ironman' || player.char.id === 'thor' || (player.char.id === 'charmander' && player.evoLevel > 0);

    player.mesh.rotation.order = 'YXZ';
    const duration = isMega ? 2900 : 2500;
    let startTime = null, lastTrail = 0, shockDone = false;
    const ringMarks = [0.24, 0.44, 0.64, 0.80], ringHit = [false, false, false, false];
    const ringColors = [0xfacc15, 0x38bdf8, 0x4ade80, 0xf472b6];
    spawnShockwaveRing(startPos, 0xfacc15, 2.4, 0.45);

    function step(now) {
      if (startTime === null) startTime = now;
      const t = Math.max(0, Math.min(1, (now - startTime) / duration));

      if (t < 0.16) {
        const p = t / 0.16, sqY = 1 - Math.sin(p * Math.PI * 0.5) * 0.28, sqXZ = 1 / Math.sqrt(sqY);
        player.mesh.position.copy(startPos); player.mesh.rotation.set(0, climbYaw, 0);
        player.mesh.scale.set(baseScale * sqXZ, baseScale * sqY, baseScale * sqXZ);
        if (autoCamera) updateChaseCamera(player, flatFwd, 4);
      } else if (t < 0.84) {
        const p = (t - 0.16) / 0.68, ease = p < 0.5 ? 2*p*p : 1 - Math.pow(-2*p + 2, 2)/2;
        const basePt = (path && path.curve)
          ? path.curve.getPointAt(ease)
          : new THREE.Vector3().lerpVectors(startPos, endPos, ease);

        ringMarks.forEach((mark, idx) => {
          if (t >= mark && !ringHit[idx]) {
            ringHit[idx] = true; sfx.playSpeedRing(idx);
            const rPos = basePt.clone(); rPos.y += 0.65;
            spawnSpeedRing(rPos, climbDir, ringColors[idx]); spawnBurstParticles(rPos, 'ladder', 12);
          }
        });
        player.mesh.position.copy(basePt); player.mesh.scale.setScalar(baseScale);

        if (isCar) {
          player.mesh.position.y += 0.18; player.mesh.rotation.set(-0.24, climbYaw, 0);
          if (now - lastTrail > 26) { lastTrail = now; spawnMoveTrail(player.mesh.position.clone().addScaledVector(flatFwd, -0.5), flatFwd.clone().negate(), 'nos'); }
        } else if (isFlyer || isMega) {
          const spiralA = p * Math.PI * 2, rad = Math.sin(p * Math.PI) * 0.35;
          player.mesh.position.addScaledVector(rightVec, Math.cos(spiralA) * rad);
          player.mesh.position.y += 0.45 + Math.sin(spiralA) * 0.16;
          player.mesh.rotation.set(0.28, climbYaw, -Math.cos(spiralA) * 0.22);
          if (now - lastTrail > 36) {
            lastTrail = now;
            if (player.char.isDragon || player.char.id === 'charmander') spawnFireBreath(player.mesh.position.clone().add(new THREE.Vector3(0, 0.7, 0)), flatFwd, 0.8, 3);
            else spawnMoveTrail(player.mesh.position.clone(), flatFwd.clone().negate(), isMega ? 'star' : (player.char.id === 'ironman' ? 'repulsor' : 'thunder'));
          }
        } else {
          player.mesh.position.y += 0.15 + Math.abs(Math.sin(p * Math.PI * 7)) * 0.38;
          player.mesh.rotation.set(0.18, climbYaw, Math.sin(p * Math.PI * 7) * 0.16);
          if (now - lastTrail > 55) { lastTrail = now; spawnMoveTrail(player.mesh.position.clone(), flatFwd.clone().negate(), 'star'); }
        }
        if (autoCamera) updateChaseCamera(player, flatFwd, isMega ? 10 : 8);
      } else {
        const p = (t - 0.84) / 0.16;
        player.mesh.position.set(endPos.x, endPos.y + Math.sin(p * Math.PI) * 1.05, endPos.z);
        player.mesh.rotation.set(isCar ? 0 : p * Math.PI * 2, climbYaw, 0);
        if (p > 0.82 && !shockDone) {
          shockDone = true; sfx.playShockwave();
          spawnShockwaveRing(endPos, 0xfacc15, isMega ? 4.2 : 3.4, 0.62); spawnShockwaveRing(endPos, 0x38bdf8, 2.6, 0.48);
          spawnBurstParticles(endPos, 'ladder', isMega ? 36 : 26); screenShake = Math.max(screenShake, isMega ? 0.26 : 0.16);
        }
      }

      if (t < 1) requestAnimationFrame(step);
      else {
        player.mesh.position.copy(endPos); player.mesh.rotation.set(0, climbYaw, 0); player.mesh.scale.setScalar(baseScale);
        isChaseCam = false; targetFov = 45; resolve();
      }
    }
    requestAnimationFrame(step);
  });
}

// =========================================================================
// ULAR (DIMAKAN DARI MULUT KE EKOR) ATAU LUBANG JURANG (JATUH BERKELOK)
// =========================================================================
function animateSnakeSlide(player, snake) {
  return new Promise(resolve => {
    const useChasm = typeof isJetpackChasmArena === 'function' && isJetpackChasmArena(currentThemeId);
    const isBoss = !!snake.isBoss;
    const curve = snakeCurves[snake.start];
    const startPos = player.mesh.position.clone();
    const endPos = getPlayerSlotPosition(snake.end, currentPlayerIdx);
    const baseScale = player.evoLevel >= 2 ? 1.24 : (player.evoLevel === 1 ? 1.15 : 1.0);
    const dizzyRing = player.mesh.userData.dizzyRing;
    if (dizzyRing) dizzyRing.visible = true;

    if (useChasm) {
      sfx.playStartled();
      showActionBanner(
        isBoss ? `👑🕳️ TERPEROSOK JURANG BOS! ${player.name} Jatuh!` : `🕳️ WADUH! ${player.name} Masuk Lubang Jurang! 🌀`,
        `Jatuh berkelok-kelok lewat terowongan jurang ke Kotak ${snake.end}!`,
        isBoss ? 'from-red-700 via-rose-600 to-slate-900' : 'from-indigo-700 via-purple-600 to-fuchsia-600'
      );

      const pitEntry = getTilePosition(snake.start);
      const pitExit = getTilePosition(snake.end);
      const duration = isBoss ? 3300 : 2850;
      let startTime = null, whistlePlayed = false, popPlayed = false, gubrakPlayed = false, lastTrail = 0;
      if (autoCamera) focusCameraOn(pitEntry, new THREE.Vector3(0, 6.2, 7.2));

      function stepChasm(now) {
        if (startTime === null) startTime = now;
        const t = Math.max(0, Math.min(1, (now - startTime) / duration));

        if (t < 0.20) {
          const p = t / 0.20;
          if (!whistlePlayed) { whistlePlayed = true; sfx.playSlideWhistle(); }
          const spiralR = (1 - p) * 0.42;
          const ang = p * Math.PI * 5;
          player.mesh.position.set(
            pitEntry.x + Math.cos(ang) * spiralR,
            pitEntry.y - p * 1.15,
            pitEntry.z + Math.sin(ang) * spiralR
          );
          player.mesh.rotation.set(p * 1.2, ang, p * Math.PI * 2);
          player.mesh.scale.setScalar(baseScale * Math.max(0.28, 1 - p * 0.65));
          if (now - lastTrail > 35) {
            lastTrail = now;
            spawnMoveTrail(pitEntry.clone().add(new THREE.Vector3(0, 0.15, 0)), new THREE.Vector3(0, 1, 0), 'snake');
          }
        } else if (t < 0.78) {
          const p = (t - 0.20) / 0.58;
          const pt = curve ? curve.getPointAt(p) : new THREE.Vector3().lerpVectors(pitEntry, pitExit, p);
          player.mesh.position.copy(pt);
          player.mesh.rotation.set(p * Math.PI * 6, p * Math.PI * 8, p * Math.PI * 4);
          player.mesh.scale.setScalar(baseScale * (0.45 + 0.35 * Math.sin(p * Math.PI)));
          if (autoCamera) focusCameraOn(pt, new THREE.Vector3(0, 6.5, 7.8));
          if (now - lastTrail > 30) {
            lastTrail = now;
            spawnMoveTrail(pt.clone(), new THREE.Vector3(0, 1, 0), isBoss ? 'fire' : 'snake');
          }
        } else if (t < 0.90) {
          const p = (t - 0.78) / 0.12;
          if (!popPlayed) {
            popPlayed = true;
            spawnBurstParticles(pitExit, 'snake', 22);
            spawnShockwaveRing(pitExit, isBoss ? 0xef4444 : 0xa855f7, 2.8, 0.48);
          }
          player.mesh.position.lerpVectors(pitExit, endPos, p);
          player.mesh.position.y += Math.sin(p * Math.PI) * 1.45;
          player.mesh.rotation.set((1 - p) * Math.PI * 2, p * Math.PI * 4, 0);
          player.mesh.scale.setScalar(baseScale * Math.min(1, 0.45 + p * 0.65));
          if (autoCamera) focusCameraOn(player.mesh.position, new THREE.Vector3(0, 6.2, 7.2));
        } else {
          const p = (t - 0.90) / 0.10;
          if (!gubrakPlayed) {
            gubrakPlayed = true; sfx.playGubrak(); screenShake = Math.max(screenShake, isBoss ? 0.42 : 0.30);
            spawnBurstParticles(endPos, 'dust', 24);
          }
          const squash = p < 0.4 ? (1 - Math.sin((p / 0.4) * Math.PI) * 0.36) : 1;
          const widen = 1 / Math.sqrt(Math.max(0.55, squash));
          player.mesh.position.copy(endPos);
          player.mesh.scale.set(baseScale * widen, baseScale * squash, baseScale * widen);
          player.mesh.rotation.set(0, 0, Math.sin(p * Math.PI * 4) * 0.2 * (1 - p));
        }

        if (dizzyRing) dizzyRing.rotation.y += 0.34;
        if (t < 1) requestAnimationFrame(stepChasm);
        else {
          player.mesh.visible = true;
          player.mesh.position.copy(endPos); player.mesh.rotation.set(0, 0, 0); player.mesh.scale.setScalar(baseScale);
          if (dizzyRing) dizzyRing.visible = false;
          resolve();
        }
      }
      requestAnimationFrame(stepChasm);
      return;
    }

    sfx.playStartled();
    showActionBanner(
      isBoss ? `👑 TERTELAN ULAR BOS! ${player.name} Masuk Mulut! 🐍💥` : `WADUH! ${player.name} Dimakan Ular! 🐍💫`,
      `Benjolan menjalar dari mulut ke ekor lalu keluar ke Kotak ${snake.end}!`,
      isBoss ? 'from-red-600 via-rose-600 to-purple-700' : 'from-purple-500 via-fuchsia-500 to-rose-500'
    );

    const headMouthPos = curve ? curve.getPointAt(0).clone() : startPos.clone();
    const tailExitPos = curve ? curve.getPointAt(1).clone() : getTilePosition(snake.end);
    const duration = isBoss ? 3400 : 3000;
    let startTime = null, swallowSoundDone = false, exitSoundDone = false, gubrakPlayed = false, lastTrail = 0;
    if (autoCamera) focusCameraOn(headMouthPos, new THREE.Vector3(0, 5.5, 6.5));

    function step(now) {
      if (startTime === null) startTime = now;
      const t = Math.max(0, Math.min(1, (now - startTime) / duration));

      if (t < 0.16) {
        const p = t / 0.16;
        if (!swallowSoundDone) { swallowSoundDone = true; sfx.playSlideWhistle(); }
        player.mesh.visible = true;
        player.mesh.position.lerpVectors(startPos, headMouthPos, p);
        player.mesh.position.y += Math.sin(p * Math.PI) * 0.45;
        player.mesh.rotation.z += 0.24;
        const shrink = Math.max(0.08, 1 - p * 0.88);
        player.mesh.scale.setScalar(baseScale * shrink);
        if (typeof setSnakeDigestBulge === 'function') {
          setSnakeDigestBulge(snake.start, p * 0.08, (isBoss ? 0.28 : 0.21) * p);
        }
      } else if (t < 0.72) {
        const p = (t - 0.16) / 0.56;
        const bulgeU = Math.min(0.98, p);
        const bulgeAmp = (isBoss ? 0.30 : 0.22) * (0.75 + 0.25 * Math.sin(p * Math.PI));
        if (typeof setSnakeDigestBulge === 'function') {
          setSnakeDigestBulge(snake.start, bulgeU, bulgeAmp);
        }

        player.mesh.visible = false;
        if (curve) {
          const digestPt = curve.getPointAt(bulgeU);
          player.mesh.position.copy(digestPt);
          if (autoCamera) focusCameraOn(digestPt, new THREE.Vector3(0, 6.0, 7.0));
          if (now - lastTrail > 65) {
            lastTrail = now;
            spawnMoveTrail(digestPt.clone().add(new THREE.Vector3(0, 0.2, 0)), new THREE.Vector3(0, 1, 0), 'snake');
          }
        }
        if (dizzyRing) dizzyRing.rotation.y += 0.32;
      } else if (t < 0.88) {
        const p = (t - 0.72) / 0.16;
        if (!exitSoundDone) {
          exitSoundDone = true;
          if (typeof clearSnakeDigestBulge === 'function') clearSnakeDigestBulge(snake.start);
          spawnBurstParticles(tailExitPos, 'snake', 18);
          spawnShockwaveRing(tailExitPos, isBoss ? 0xef4444 : 0xfacc15, 2.2, 0.42);
        }
        player.mesh.visible = true;
        player.mesh.position.lerpVectors(tailExitPos, endPos, p);
        player.mesh.position.y += Math.sin(p * Math.PI) * 0.85;
        player.mesh.rotation.y += 0.32;
        player.mesh.rotation.z = Math.sin(p * Math.PI * 5) * 0.35;
        const popScale = Math.min(1.0, 0.25 + p * 0.85);
        player.mesh.scale.setScalar(baseScale * popScale);
        if (dizzyRing) dizzyRing.rotation.y += 0.35;
        if (autoCamera) focusCameraOn(player.mesh.position, new THREE.Vector3(0, 6.2, 7.2));
      } else {
        const p = (t - 0.88) / 0.12;
        player.mesh.visible = true;
        if (typeof clearSnakeDigestBulge === 'function') clearSnakeDigestBulge(snake.start);
        if (!gubrakPlayed) {
          gubrakPlayed = true; sfx.playGubrak(); screenShake = Math.max(screenShake, isBoss ? 0.42 : 0.30);
          spawnBurstParticles(endPos, 'dust', isBoss ? 30 : 22); spawnShockwaveRing(endPos, isBoss ? 0xef4444 : 0xc084fc, isBoss ? 3.2 : 2.5, 0.52);
        }
        const smallBounce = p < 0.55 ? Math.sin((p / 0.55) * Math.PI) * 0.48 : 0;
        const squash = p < 0.28 ? (1 - Math.sin((p / 0.28) * Math.PI) * 0.38) : 1;
        const widen = 1 / Math.sqrt(Math.max(0.55, squash));
        player.mesh.position.set(endPos.x, endPos.y + smallBounce, endPos.z);
        player.mesh.scale.set(baseScale * widen, baseScale * squash, baseScale * widen);
        player.mesh.rotation.set(0, 0, Math.sin(p * Math.PI * 4) * 0.22 * (1 - p));
        if (dizzyRing) dizzyRing.rotation.y += 0.25;
      }

      if (t < 1) requestAnimationFrame(step);
      else {
        player.mesh.visible = true;
        if (typeof clearSnakeDigestBulge === 'function') clearSnakeDigestBulge(snake.start);
        player.mesh.position.copy(endPos); player.mesh.rotation.set(0, 0, 0); player.mesh.scale.setScalar(baseScale);
        if (dizzyRing) dizzyRing.visible = false; resolve();
      }
    }
    requestAnimationFrame(step);
  });
}

function rearrangeTileOccupants(tileNum) {
  players.forEach((p, idx) => {
    if (p.tile === tileNum) {
      const t = getPlayerSlotPosition(tileNum, idx);
      p.mesh.position.copy(t);
    }
  });
}

async function advanceToNextActivePlayer() {
  let safety = 0;
  let wrappedRound = false;
  do {
    const nextIdx = (currentPlayerIdx + 1) % players.length;
    if (nextIdx <= currentPlayerIdx) wrappedRound = true;
    currentPlayerIdx = nextIdx;
    const cand = players[currentPlayerIdx];
    if (cand.finishedRank > 0) {
      safety++;
      continue;
    }
    if (cand.skipTurns > 0) {
      cand.skipTurns--;
      sfx.playStartled();
      showActionBanner(
        `💤 ${cand.name} DI-SKIP!`,
        cand.skipTurns > 0 ? `Masih kena skip ${cand.skipTurns}x putaran lagi!` : `Putaran berikutnya sudah bisa main lagi!`,
        'from-slate-600 via-indigo-600 to-purple-600'
      );
      updateHUD(`💤 ${cand.name} di-skip!`);
      await sleep(1200);
      safety++;
    } else {
      break;
    }
  } while (safety < players.length * 4);

  if (wrappedRound && !isGameOver) {
    await relocateOneSnakeAfterRound();
  }
}

function showPodiumModal() {
  const ranked = [];
  finishOrder.forEach(id => {
    const p = players.find(pl => pl.id === id);
    if (p && !ranked.includes(p)) ranked.push(p);
  });
  players
    .filter(p => !ranked.includes(p))
    .sort((a, b) => b.tile - a.tile)
    .forEach(p => ranked.push(p));

  const podiumBox = document.getElementById('win-podium');
  if (podiumBox) {
    const slots = ranked.length >= 3
      ? [{ pl: ranked[1], rank: 2, h: 'h-20', medal: '🥈', grad: 'from-slate-300 to-slate-400 text-slate-900' },
         { pl: ranked[0], rank: 1, h: 'h-28', medal: '🥇', grad: 'from-yellow-300 via-amber-400 to-orange-400 text-amber-950' },
         { pl: ranked[2], rank: 3, h: 'h-16', medal: '🥉', grad: 'from-amber-600 to-orange-700 text-white' }]
      : [{ pl: ranked[1], rank: 2, h: 'h-20', medal: '🥈', grad: 'from-slate-300 to-slate-400 text-slate-900' },
         { pl: ranked[0], rank: 1, h: 'h-28', medal: '🥇', grad: 'from-yellow-300 via-amber-400 to-orange-400 text-amber-950' }];

    podiumBox.innerHTML = slots.filter(s => s.pl).map(s => `
      <div class="flex flex-col items-center w-24 sm:w-28">
        <div class="text-2xl mb-0.5">${s.medal}</div>
        <div class="${s.pl.char.bg} w-14 h-14 sm:w-16 sm:h-16 rounded-2xl border-3 border-white shadow-md flex items-center justify-center text-3xl sm:text-4xl">${s.pl.char.emoji}</div>
        <div class="font-display font-bold text-xs sm:text-sm text-indigo-950 truncate w-full mt-1">${s.pl.isBot ? '🤖 ' : ''}${s.pl.name}</div>
        <div class="w-full ${s.h} mt-1 rounded-t-2xl bg-gradient-to-b ${s.grad} border-t-4 border-white/70 shadow-inner flex flex-col items-center justify-center">
          <span class="font-display font-black text-xl sm:text-2xl">#${s.rank}</span>
          <span class="text-[10px] font-extrabold opacity-90">${s.pl.finishedRank ? 'FINISH' : 'Kotak ' + s.pl.tile}</span>
        </div>
      </div>
    `).join('');
  }

  const othersBox = document.getElementById('win-others-list');
  if (othersBox) {
    if (ranked.length > 3) {
      othersBox.innerHTML = ranked.slice(3).map((p, i) =>
        `<span class="bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-full">#${i + 4} ${p.char.emoji} ${p.name} (Kotak ${p.tile})</span>`
      ).join('');
      othersBox.classList.remove('hidden');
    } else {
      othersBox.classList.add('hidden');
    }
  }

  const prizeVal = (document.getElementById('input-prize')?.value || '').trim();
  const prizeBox = document.getElementById('win-prize-box');
  if (prizeVal && ranked[0]) {
    document.getElementById('win-prize-text').textContent = `${ranked[0].name}: ${prizeVal}`;
    prizeBox.classList.remove('hidden');
  } else {
    prizeBox.classList.add('hidden');
  }

  const topLadder = [...players].sort((a, b) => (b.stats?.ladders || 0) - (a.stats?.ladders || 0))[0];
  const topSnake = [...players].sort((a, b) => (b.stats?.snakes || 0) - (a.stats?.snakes || 0))[0];
  const topDuel = [...players].sort((a, b) => (b.stats?.duels || 0) - (a.stats?.duels || 0))[0];
  const topBox = [...players].sort((a, b) => (b.stats?.boxes || 0) - (a.stats?.boxes || 0))[0];
  const isJC = typeof isJetpackChasmArena === 'function' && isJetpackChasmArena(currentThemeId);

  const statsBox = document.getElementById('win-stats-box');
  if (statsBox) {
    const awards = [
      topLadder && topLadder.stats.ladders > 0 ? `${isJC ? '🚀 <b>Raja Jetpack:</b>' : '🪜 <b>Raja Tangga:</b>'} ${topLadder.char.emoji} ${topLadder.name} (${topLadder.stats.ladders}x)` : null,
      topSnake && topSnake.stats.snakes > 0 ? `${isJC ? '🕳️ <b>Korban Jurang:</b>' : '🐍 <b>Korban Ular:</b>'} ${topSnake.char.emoji} ${topSnake.name} (${topSnake.stats.snakes}x)` : null,
      topDuel && topDuel.stats.duels > 0 ? `⚔️ <b>Jagoan Battle:</b> ${topDuel.char.emoji} ${topDuel.name} (${topDuel.stats.duels}x battle)` : null,
      topBox && topBox.stats.boxes > 0 ? `🎁 <b>Pemburu Mystery Box:</b> ${topBox.char.emoji} ${topBox.name} (${topBox.stats.boxes}x)` : null
    ].filter(Boolean);

    statsBox.innerHTML = `
      <div class="text-[11px] font-black uppercase tracking-wider text-sky-700">📊 Statistik & Gelar Pertandingan</div>
      ${awards.length ? awards.map(a => `<div class="text-xs font-bold text-indigo-950">${a}</div>`).join('') : '<div class="text-xs font-bold text-slate-500">Balapan bersih tanpa banyak drama! 🏁</div>'}
    `;
  }

  const homeBtn = document.getElementById('btn-open-setup');
  if (homeBtn) {
    if (window.Mabar && window.Mabar.isActive()) {
      homeBtn.textContent = window.Mabar.mode === 'host' ? '🏠 Lobby Room' : '🚪 Keluar Room';
    } else {
      homeBtn.textContent = '🏠 Home';
    }
  }

  document.getElementById('win-modal').classList.remove('hidden');
}

// =========================================================================
// ALUR GILIRAN LENGKAP (SALIP KILAT 3D + BATTLE VS DI ANGKA SAMA)
// =========================================================================
async function handleRollDice(forcedRoll = null) {
  const validForced = forcedRoll && typeof forcedRoll.d1 === 'number' ? forcedRoll : null;
  if (isAnimating || isGameOver) return;
  if (window.Mabar && window.Mabar.isActive() && !validForced) {
    window.Mabar.requestRoll();
    return;
  }
  isAnimating = true;

  try {
    const player = players[currentPlayerIdx];
    player.stats.rolls++;
    const singleDie = isSingleDieTurn(player);
    syncDiceModeUI(singleDie);
    updateHUD(singleDie ? '🎯 Mengocok 1 Dadu (Zona 91–100)...' : 'Mengocok 2 dadu...');

    let d1, d2 = 0, roll, results;
    if (validForced) {
      d1 = validForced.d1;
      d2 = singleDie ? 0 : validForced.d2;
      roll = singleDie ? d1 : (d1 + d2);
      results = singleDie ? [d1] : [d1, d2];
    } else if (singleDie) {
      d1 = Math.floor(Math.random() * 6) + 1;
      roll = d1; results = [d1];
    } else {
      d1 = Math.floor(Math.random() * 6) + 1;
      d2 = Math.floor(Math.random() * 6) + 1;
      roll = d1 + d2; results = [d1, d2];
    }

    await animateDiceRoll(results);

    const pill = document.getElementById('dice-result-pill');
    pill.textContent = singleDie ? `🎯 ${player.name}: 1 Dadu = ${d1}!` : `🎲 ${player.name}: ${d1} + ${d2} = ${roll}!`;
    pill.classList.remove('hidden');
    updateHUD(`Angka dadu: ${roll} — siap melangkah...`);

    await sleep(2200);
    resetDiceToCup(singleDie);

    const oldTile = player.tile, targetTile = player.tile + roll;
    let bouncedBack = false;
    const steps = [];
    if (targetTile <= 100) {
      for (let s = player.tile + 1; s <= targetTile; s++) steps.push(s);
    } else {
      bouncedBack = true;
      for (let s = player.tile + 1; s <= 100; s++) steps.push(s);
      for (let s = 99; s >= 100 - (targetTile - 100); s--) steps.push(s);
    }

    const overtookIds = new Set();
    let overtakeCount = 0;
    let segStart = 0;

    for (let i = 0; i < steps.length; i++) {
      const nextTile = steps[i];
      const isLastStep = i === steps.length - 1;
      const isTurnAround = (i > 0 && nextTile === 100 && !isLastStep);

      const passedRival = (!isLastStep && nextTile > 1 && overtakeCount < 2)
        ? players.find(o => o.id !== player.id && !o.finishedRank && o.tile === nextTile && !overtookIds.has(o.id))
        : null;

      if (passedRival) {
        const seg = steps.slice(segStart, i + 1);
        if (seg.length > 0) {
          player.tile = seg[seg.length - 1];
          await animateSmoothPath(player, seg);
        }
        overtookIds.add(passedRival.id);
        overtakeCount++;
        player.stats.duels++;
        await animateQuickOvertakeClash(player, passedRival);
        segStart = i + 1;
      } else if (isTurnAround) {
        const upSeg = steps.slice(segStart, i + 1);
        player.tile = 100;
        await animateSmoothPath(player, upSeg);
        segStart = i + 1;
      }
    }
    if (segStart < steps.length) {
      const restSeg = steps.slice(segStart);
      player.tile = restSeg[restSeg.length - 1];
      await animateSmoothPath(player, restSeg);
    }
    rearrangeTileOccupants(oldTile);
    rearrangeTileOccupants(player.tile);

    isChaseCam = false; targetFov = 45;
    if (autoCamera) focusCameraOn(player.mesh.position, new THREE.Vector3(0, 8.5, 9.5));
    if (bouncedBack) showToast('Ups! Kelebihan dari 100, memantul mundur! ↩️');

    await resolveSameTileBattles(player);

    const act = actionTiles[player.tile];
    if (act) {
      await sleep(420);
      const prevActTile = player.tile;
      if (act.type === 'turbo') {
        sfx.playSpeedRing(2);
        showActionBanner(`⚡ KOTAK TURBO! ${player.name} Melesat +${act.delta}!`, `Bonus maju ${act.delta} kotak ekstra! 🚀`, 'from-sky-400 via-cyan-500 to-blue-600');
        spawnShockwaveRing(player.mesh.position, 0x38bdf8, 2.8, 0.5);
        const turboEnd = Math.min(100, player.tile + act.delta);
        const tSteps = [];
        for (let s = player.tile + 1; s <= turboEnd; s++) tSteps.push(s);
        for (let i = 0; i < tSteps.length; i++) {
          player.tile = tSteps[i];
          await animateHop(player, getPlayerSlotPosition(tSteps[i], currentPlayerIdx), 200, i, tSteps.length);
        }
      } else {
        sfx.playStartled();
        showActionBanner(`🌀 KOTAK PUSARAN! ${player.name} Mundur ${act.delta}!`, `Kena angin puting beliung mundur 3 kotak! 💨`, 'from-purple-500 via-fuchsia-500 to-indigo-600');
        spawnShockwaveRing(player.mesh.position, 0xc084fc, 2.6, 0.5);
        const trapEnd = Math.max(1, player.tile + act.delta);
        const bSteps = [];
        for (let s = player.tile - 1; s >= trapEnd; s--) bSteps.push(s);
        for (let i = 0; i < bSteps.length; i++) {
          player.tile = bSteps[i];
          await animateHop(player, getPlayerSlotPosition(bSteps[i], currentPlayerIdx), 220, i, bSteps.length);
        }
      }
      rearrangeTileOccupants(prevActTile);
      rearrangeTileOccupants(player.tile);
      isChaseCam = false; targetFov = 45;
      await resolveSameTileBattles(player);
    }

    let extraTurnFromBox = false;
    let gotSkipFromBox = false;
    const mBox = mysteryBoxes.find(b => !b.collected && b.tile === player.tile);
    if (mBox) {
      player.stats.boxes++;
      await sleep(450);
      if (mBox.kind === 'surprise') {
        const res = await animateSurpriseBox(player, mBox);
        extraTurnFromBox = !!res.extraTurn;
        gotSkipFromBox = !!res.gotSkip;
      } else {
        await animateMysteryBoxEvolution(player, mBox);
      }
      await sleep(550);
      await resolveSameTileBattles(player);
    }

    if (LADDER_MAP[player.tile]) {
      player.stats.ladders++;
      if (player.isBot) spawnPlayerEmote(currentPlayerIdx, '🔥');
      const ladder = LADDER_MAP[player.tile];
      await sleep(500);
      const prev = player.tile; player.tile = ladder.end;
      await animateLadderClimb(player, ladder);
      rearrangeTileOccupants(prev); rearrangeTileOccupants(player.tile);

      if (ladder.oneTime) {
        const isJC = typeof isJetpackChasmArena === 'function' && isJetpackChasmArena(currentThemeId);
        LADDERS = LADDERS.filter(l => l.start !== ladder.start);
        delete LADDER_MAP[ladder.start];
        const th = THEMES[currentThemeId] || THEMES.balap;
        buildBoard(th);
        buildLadders(th);
        sfx.playGubrak();
        spawnBurstParticles(getTilePosition(ladder.start), 'dust', 20);
        spawnBurstParticles(getTilePosition(ladder.end), 'ladder', 18);
        showToast(isJC ? `💥 Jetpack Sekali Pakai di kotak ${ladder.start} habis bahan bakar!` : `💥 Tangga Sekali Pakai di kotak ${ladder.start} hancur!`);
      }
      await resolveSameTileBattles(player);
    } else if (SNAKE_MAP[player.tile]) {
      player.stats.snakes++;
      if (player.isBot) spawnPlayerEmote(currentPlayerIdx, '😱');
      const snake = SNAKE_MAP[player.tile];
      await sleep(500);
      const prev = player.tile; player.tile = snake.end;
      await animateSnakeSlide(player, snake);
      rearrangeTileOccupants(prev); rearrangeTileOccupants(player.tile);
      await resolveSameTileBattles(player);
    }

    syncDiceModeUI(isSingleDieTurn(player));

    const newFinishers = players.filter(p => p.tile === 100 && !p.finishedRank);
    if (newFinishers.length > 0) {
      for (const fin of newFinishers) {
        finishOrder.push(fin.id);
        fin.finishedRank = finishOrder.length;
        sfx.playWin();
        spawnBurstParticles(fin.mesh.position, 'ladder', 36);
        spawnPlayerEmote(players.findIndex(pl => pl.id === fin.id), '🏆');
      }

      const remaining = players.filter(p => !p.finishedRank);
      if (remaining.length <= 1) {
        isGameOver = true;
        updateHUD('PERTANDINGAN SELESAI! 🏆');
        spawnWinConfetti();
        focusCameraOn(newFinishers[0].mesh.position, new THREE.Vector3(0, 5.5, 6.5));
        showPodiumModal();
        return;
      }

      const medals = ['', '🥇', '🥈', '🥉'];
      showActionBanner(
        `${medals[newFinishers[0].finishedRank] || '🏆'} JUARA ${newFinishers[0].finishedRank}: ${newFinishers[0].name}!`,
        remaining.length === 2
          ? `🔥 FINAL VS! Tinggal 2 pemain terakhir berebut posisi!`
          : `Lanjut! Masih ada ${remaining.length} pemain bertarung!`,
        'from-amber-400 via-orange-500 to-pink-500'
      );
      await sleep(1600);
      await advanceToNextActivePlayer();
      const nextP = players[currentPlayerIdx];
      isAnimating = false;
      updateHUD(isSingleDieTurn(nextP) ? '🎯 Zona 91–100: Lempar 1 Dadu!' : 'Tekan Lempar Dadu!');
      if (autoCamera) focusCameraOn(nextP.mesh.position, new THREE.Vector3(0, 9.5, 11));
      return;
    }

    if (oldTile < 91 && player.tile >= 91) {
      showToast(`🎯 ${player.name} masuk Zona 91–100! Otomatis pakai 1 Dadu!`);
    }

    const diceBonus = singleDie ? (d1 === 6) : (d1 === d2);
    const gotBonus = !gotSkipFromBox && (extraTurnFromBox || diceBonus);
    if (gotBonus) {
      sfx.playBonusSix();
      const nowSingle = isSingleDieTurn(player);
      const bonusTitle = extraTurnFromBox && !diceBonus
        ? '🎁 BONUS KOTAK KEJUTAN! Kocok Lagi! 🎲✨'
        : (singleDie
          ? 'ANGKA 6! Bonus Lempar 1 Dadu! 🌟🎲'
          : (d1 === 6 ? 'DOUBLE SIX (6+6)! Main lagi! 🌟🎲' : `Dadu Kembar (${d1}+${d2})! Main lagi! 🌟🎲`));
      showActionBanner(bonusTitle, `${player.name} mendapat bonus giliran!`, 'from-emerald-400 to-cyan-500');
      isAnimating = false;
      updateHUD(nowSingle ? '🎯 Bonus! Lempar 1 Dadu lagi!' : 'Bonus giliran! Lempar dadu lagi!');
    } else {
      await sleep(950);
      await advanceToNextActivePlayer();
      const nextP = players[currentPlayerIdx];
      isAnimating = false;
      updateHUD(isSingleDieTurn(nextP) ? '🎯 Zona 91–100: Lempar 1 Dadu!' : 'Tekan Lempar Dadu!');
      if (autoCamera) focusCameraOn(nextP.mesh.position, new THREE.Vector3(0, 9.5, 11));
    }
  } catch (err) {
    console.error(err);
    isAnimating = false;
    updateHUD('Tekan Lempar Dadu!');
  } finally {
    isAnimating = false;
    syncDiceModeUI(isSingleDieTurn(players[currentPlayerIdx]));
    if (window.Mabar && window.Mabar.isActive()) {
      if (window.Mabar.onTurnFinished) window.Mabar.onTurnFinished();
      else window.Mabar.checkDisconnectedTurn();
    } else {
      scheduleBotTurnIfNeeded();
    }
  }
}

// =========================================================================
// LOOP ANIMASI UTAMA (60 FPS)
// =========================================================================
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.getElapsedTime();

  if (typeof updateSnakesAnimation === 'function') {
    updateSnakesAnimation(elapsed, dt);
  }
  if (typeof updateLaddersAnimation === 'function') {
    updateLaddersAnimation(elapsed);
  }
  if (typeof updateActiveTurnRing === 'function') {
    updateActiveTurnRing(elapsed);
  }

  if (isCharPickerOpen && previewRenderer && previewScene && previewCamera) {
    if (previewMesh) {
      previewMesh.rotation.y += dt * 1.25;
      if (previewMesh.userData.wingL && previewMesh.userData.wingR) {
        const fa = Math.sin(elapsed * 7) * 0.42;
        previewMesh.userData.wingL.rotation.z = fa; previewMesh.userData.wingR.rotation.z = -fa;
      }
      if (previewMesh.userData.armL && previewMesh.userData.armR) {
        const wa = Math.sin(elapsed * 5) * 0.16;
        previewMesh.userData.armL.rotation.x = wa; previewMesh.userData.armR.rotation.x = -wa;
      }
      if (previewMesh.userData.cape) previewMesh.userData.cape.rotation.x = Math.sin(elapsed * 6) * 0.12;
      if (previewMesh.userData.evoAura) previewMesh.userData.evoAura.rotation.y += dt * 2.4;
    }
    previewRenderer.render(previewScene, previewCamera);
  }

  diceLandingRings.forEach((ring, i) => {
    if (ring.visible) ring.scale.setScalar(1 + Math.sin(elapsed * 6 + i) * 0.12);
  });

  orbitObjects.forEach(obj => {
    const ud = obj.userData;
    ud.angle += ud.speed * dt;
    const x = Math.cos(ud.angle) * ud.radius, z = Math.sin(ud.angle) * ud.radius;
    const y = ud.height + Math.sin(elapsed * 2.5 + ud.angle) * (ud.bobAmp || 0.2);
    obj.position.set(x, y, z);
    obj.lookAt(Math.cos(ud.angle + 0.08) * ud.radius, y, Math.sin(ud.angle + 0.08) * ud.radius);
  });

  ambientParticles.forEach(pts => {
    const arr = pts.geometry.attributes.position.array, mode = pts.userData.mode;
    for (let i = 0; i < arr.length; i += 3) {
      if (mode === 'snow') { arr[i + 1] -= 1.6 * dt; if (arr[i + 1] < 0) arr[i + 1] = 17; }
      else if (mode === 'bubbles' || mode === 'embers') { arr[i + 1] += (mode === 'embers' ? 2.1 : 1.35) * dt; arr[i] += Math.sin(elapsed * 2 + i) * 0.25 * dt; if (arr[i + 1] > 17) arr[i + 1] = 0.2; }
      else if (mode === 'fireflies') { arr[i] += Math.sin(elapsed * 1.4 + i) * 0.4 * dt; arr[i + 1] += Math.cos(elapsed * 1.8 + i) * 0.35 * dt; if (arr[i + 1] < 0.5) arr[i + 1] = 8; if (arr[i + 1] > 13) arr[i + 1] = 2; }
      else if (mode === 'sakura') {
        arr[i + 1] -= 1.15 * dt;
        arr[i] += (0.65 + Math.sin(elapsed * 2 + i) * 0.4) * dt;
        if (arr[i + 1] < 0) arr[i + 1] = 17;
        if (arr[i] > 17) arr[i] = -17;
      }
    }
    pts.geometry.attributes.position.needsUpdate = true;
  });

  for (let i = effectRings.length - 1; i >= 0; i--) {
    const er = effectRings[i]; er.userData.age += dt;
    const ratio = er.userData.age / er.userData.maxAge;
    if (ratio >= 1) { scene.remove(er); effectRings.splice(i, 1); continue; }
    er.scale.setScalar(0.6 + ratio * er.userData.maxScale);
    er.material.opacity = Math.max(0, 1 - ratio);
  }

  players.forEach((p, idx) => {
    const isDragonFlyer = !!p.char.isDragon || (p.char.id === 'charmander' && p.evoLevel > 0);
    const isHoverHero = p.char.id === 'ironman' || p.char.id === 'thor';
    if (!isBattleVSActive && (!isAnimating || idx !== currentPlayerIdx)) {
      const isWinner = isGameOver && p.tile === 100;
      const baseY = getTilePosition(p.tile).y;
      const bSc = p.evoLevel >= 2 ? 1.24 : (p.evoLevel === 1 ? 1.15 : 1.0);
      if (isWinner) {
        p.mesh.position.y = baseY + Math.abs(Math.sin(elapsed * 8 + p.bobOffset)) * 0.45;
        p.mesh.rotation.y += dt * 4;
        p.mesh.scale.setScalar(bSc);
      } else if (isDragonFlyer || isHoverHero) {
        p.mesh.position.y = baseY + 0.34 + Math.sin(elapsed * 2.8 + p.bobOffset) * 0.13;
        p.mesh.scale.setScalar(bSc);
      } else {
        const breath = Math.sin(elapsed * 2.8 + p.bobOffset);
        const isCarType = !!p.char.isCar || !!p.char.isHotWheels;
        p.mesh.position.y = baseY + (isCarType ? Math.abs(breath) * 0.015 : 0);
        const sy = 1 + breath * (isCarType ? 0.012 : 0.026);
        const sxz = 1 / Math.sqrt(sy);
        p.mesh.scale.set(bSc * sxz, bSc * sy, bSc * sxz);
      }
    }

    if (p.mesh.userData.wingL && p.mesh.userData.wingR) {
      const fs = (isAnimating && idx === currentPlayerIdx) ? 14 : 6.5;
      const fa = Math.sin(elapsed * fs + p.bobOffset) * (p.char.id === 'ironman' ? 0.15 : 0.52);
      p.mesh.userData.wingL.rotation.z = fa; p.mesh.userData.wingR.rotation.z = -fa;
    }
    if (p.mesh.userData.armL && p.mesh.userData.armR) {
      const isActiveMover = isAnimating && idx === currentPlayerIdx;
      if (!isActiveMover) {
        const wa = Math.sin(elapsed * 3.0 + p.bobOffset) * ((p.char.isAvenger || p.char.isNaruto || p.char.isSpongebob) ? 0.12 : 0.26);
        if (p.char.isAvenger || p.char.isNaruto || p.char.isSpongebob) {
          p.mesh.userData.armL.rotation.x = wa; p.mesh.userData.armR.rotation.x = -wa;
        } else {
          p.mesh.userData.armL.rotation.z = wa; p.mesh.userData.armR.rotation.z = -wa;
        }
      }
    }
    if (p.mesh.userData.bandTail && !(isAnimating && idx === currentPlayerIdx && p.char.isNaruto)) {
      p.mesh.userData.bandTail.rotation.x = Math.sin(elapsed * 4.5 + p.bobOffset) * 0.12;
    }
    if (p.mesh.userData.cape) p.mesh.userData.cape.rotation.x = Math.sin(elapsed * 6.5 + p.bobOffset) * 0.14;
    if (p.mesh.userData.evoAura) p.mesh.userData.evoAura.rotation.y += dt * 2.2;

    if (isDragonFlyer) {
      if (p.fireTimer === undefined) p.fireTimer = 1.0 + idx * 0.9;
      p.fireTimer -= dt;
      if (p.fireTimer <= 0) { p.fireBurstLeft = 0.55; p.fireTimer = 2.6 + Math.random() * 1.8; }
      if (p.fireBurstLeft > 0) {
        p.fireBurstLeft -= dt;
        const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(p.mesh.quaternion).normalize();
        spawnFireBreath(p.mesh.position.clone().add(new THREE.Vector3(0, 0.86, 0)).addScaledVector(fwd, 0.60), fwd, 0.78, 3);
      }
    }
  });

  mysteryBoxes.forEach(mb => {
    if (!mb.collected && mb.mesh.userData.cube) {
      const ud = mb.mesh.userData;
      ud.cube.rotation.y += dt * 1.8;
      ud.cube.position.y = 0.68 + Math.sin(elapsed * 3.0 + ud.offset) * 0.14;
      ud.halo.scale.setScalar(1 + Math.sin(elapsed * 4.0 + ud.offset) * 0.12);
    }
  });

  dragonsList.forEach((dr, idx) => {
    const ud = dr.userData;
    const flap = Math.sin(elapsed * 5.2 + idx * 1.5) * 0.42;
    ud.wingL.rotation.z = flap; ud.wingR.rotation.z = -flap;
    ud.fireTimer -= dt;
    if (ud.fireTimer <= 0) { ud.breathDuration = 1.05; ud.fireTimer = 3.2 + Math.random() * 1.5; }
    if (ud.breathDuration > 0) {
      ud.breathDuration -= dt;
      const mw = new THREE.Vector3(); ud.mouthRef.getWorldPosition(mw);
      spawnFireBreath(mw, new THREE.Vector3(0, -0.18, 1).applyQuaternion(dr.quaternion).normalize(), 1.35, 3);
    }
  });

  for (let i = fireParticles.length - 1; i >= 0; i--) {
    const fp = fireParticles[i]; fp.userData.age += dt;
    const ratio = fp.userData.age / fp.userData.maxAge;
    if (ratio >= 1) { scene.remove(fp); fireParticles.splice(i, 1); continue; }
    fp.position.addScaledVector(fp.userData.vel, dt); fp.userData.vel.y += 2.2 * dt;
    fp.scale.setScalar(ratio < 0.35 ? 1 + ratio * 1.6 : Math.max(0.1, (1 - ratio) * 2.2));
    if (ratio < 0.25) fp.material.color.setHex(0xfef08a);
    else if (ratio < 0.55) fp.material.color.setHex(0xf97316);
    else if (ratio < 0.82) fp.material.color.setHex(0xdc2626);
    else fp.material.color.setHex(0x44403c);
    fp.material.opacity = Math.max(0, 1 - ratio);
  }

  if (trophyGroup) {
    const pos100 = getTilePosition(100);
    trophyGroup.rotation.y = elapsed * 1.2;
    trophyGroup.position.set(pos100.x, pos100.y + 0.08 + Math.sin(elapsed * 2.5) * 0.06, pos100.z);
  }

  floatingObjects.forEach(obj => {
    if (obj.userData.speed) { obj.position.x += obj.userData.speed * dt; if (obj.position.x > 28) obj.position.x = -28; }
    else if (obj.userData.spin) { obj.rotation.y += obj.userData.spin * dt; obj.position.y = obj.userData.baseY + Math.sin(elapsed * 1.5 + obj.userData.floatOffset) * 0.35; }
  });

  for (let i = particles.length - 1; i >= 0; i--) {
    const pt = particles[i];
    pt.userData.vel.y -= 7.5 * dt; pt.position.addScaledVector(pt.userData.vel, dt);
    pt.rotation.x += 5 * dt; pt.rotation.y += 5 * dt;
    pt.userData.life -= pt.userData.decay * dt; pt.material.opacity = Math.max(0, pt.userData.life);
    if (pt.userData.life <= 0) { scene.remove(pt); particles.splice(i, 1); }
  }

  confettiPieces.forEach(c => {
    c.position.y -= c.userData.fallSpeed * dt;
    c.rotation.x += c.userData.rotSpeed.x * dt; c.rotation.y += c.userData.rotSpeed.y * dt;
    if (c.position.y < -1) c.position.y = 14 + Math.random() * 4;
  });

  if (isCameraLerping) {
    const posAlpha = 1 - Math.exp(-(isChaseCam ? 7.5 : 3.4) * dt);
    const tgtAlpha = 1 - Math.exp(-(isChaseCam ? 9.5 : 4.4) * dt);
    camera.position.lerp(cameraTargetPos, posAlpha);
    controls.target.lerp(controlsTargetPos, tgtAlpha);
    if (!isChaseCam && camera.position.distanceTo(cameraTargetPos) < 0.12) isCameraLerping = false;
  }

  if (Math.abs(camera.fov - targetFov) > 0.05) {
    camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, 1 - Math.exp(-6.0 * dt));
    camera.updateProjectionMatrix();
  }

  if (document.body.classList.contains('in-setup') && !isPeekingArena && !isCharPickerOpen) {
    const idleA = elapsed * 0.12;
    camera.position.set(Math.sin(idleA) * 21, 14.5, Math.cos(idleA) * 21);
    controls.target.set(0, 0.8, 0);
  }

  for (let i = floatingEmotes.length - 1; i >= 0; i--) {
    const em = floatingEmotes[i];
    em.age += dt;
    const r = em.age / em.maxAge;
    if (r >= 1 || !em.player || !em.player.mesh) {
      scene.remove(em.sprite);
      if (em.sprite.material.map) em.sprite.material.map.dispose();
      em.sprite.material.dispose();
      floatingEmotes.splice(i, 1);
      continue;
    }
    const base = em.player.mesh.position;
    em.sprite.position.set(base.x, base.y + 1.85 + r * 0.95, base.z);
    const pop = r < 0.14 ? (r / 0.14) * 1.15 : (r < 0.25 ? 1.15 - ((r - 0.14) / 0.11) * 0.15 : 1.0);
    em.sprite.scale.set(1.25 * pop, 1.25 * pop, 1);
    em.sprite.material.opacity = r > 0.72 ? Math.max(0, (1 - r) / 0.28) : 1;
  }

  controls.update();

  if (screenShake > 0.004) {
    const savedCam = camera.position.clone();
    camera.position.x += (Math.random() - 0.5) * screenShake;
    camera.position.y += (Math.random() - 0.5) * screenShake;
    camera.position.z += (Math.random() - 0.5) * screenShake;
    renderer.render(scene, camera);
    camera.position.copy(savedCam);
    screenShake = Math.max(0, screenShake - dt * 1.15);
  } else {
    renderer.render(scene, camera);
  }
}

async function toggleLandscapeMode(forceEnter = false) {
  try {
    const el = document.documentElement;
    if (!document.fullscreenElement) {
      if (el.requestFullscreen) await el.requestFullscreen();
      else if (el.webkitRequestFullscreen) await el.webkitRequestFullscreen();
      if (screen.orientation && screen.orientation.lock) await screen.orientation.lock('landscape').catch(() => {});
      if (!forceEnter) showToast('Mode Layar Penuh & Landscape aktif! 📱');
    } else if (!forceEnter) {
      if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock();
      if (document.exitFullscreen) await document.exitFullscreen();
      else if (document.webkitExitFullscreen) await document.webkitExitFullscreen();
      showToast('Keluar dari Layar Penuh');
    }
  } catch (err) {
    if (!forceEnter) showToast('Silakan miringkan HP kamu untuk mode Landscape 📱↻');
  }
}

function returnToHome(keepMabarRoom = false) {
  const keepRoom = keepMabarRoom === true;
  sfx.playClick();
  if (!keepRoom && window.Mabar && window.Mabar.isActive()) window.Mabar.leaveRoom(true);
  isPeekingArena = false;
  isBattleVSActive = false;
  document.getElementById('battle-vs-modal')?.classList.add('hidden');
  document.getElementById('peek-arena-bar').classList.add('hidden');
  document.body.classList.add('in-setup');
  closeCharPicker();
  clearConfetti(); clearGroup(mysteryBoxGroup); clearGroup(duelEffectsGroup); clearTimeout(botTurnTimer); clearFloatingEmotes(); finishOrder = []; mysteryBoxes = []; snakeMoveRound = 0;
  isAnimating = false; isGameOver = false; isShakingDice = false; screenShake = 0;
  if (shakerLid) { shakerLid.visible = false; shakerLid.position.y = 2.45; }
  players.forEach(p => { if (p.mesh) scene.remove(p.mesh); }); players = [];
  syncDiceModeUI(false);

  document.getElementById('action-banner').classList.add('hidden');
  document.getElementById('dice-result-pill').classList.add('hidden');
  document.getElementById('win-modal').classList.add('hidden');
  document.getElementById('game-hud').classList.add('hidden');
  document.getElementById('setup-modal').classList.remove('hidden');
  resetCameraView();

  if (keepRoom) {
    switchSetupTab('mabar');
    showToast('Kembali ke Lobby Room! 🏠');
  } else {
    showToast('Kembali ke Home! 🏠');
  }
}

function bindUIEvents() {
  document.querySelectorAll('.setup-tab-btn').forEach(btn => {
    btn.onclick = () => { sfx.playClick(); switchSetupTab(btn.dataset.tab); };
  });

  document.getElementById('btn-mode-klasik').onclick = () => { sfx.playClick(); setBoardMode('klasik'); };
  document.getElementById('btn-mode-petualangan').onclick = () => { sfx.playClick(); setBoardMode('petualangan'); };

  document.getElementById('btn-peek-arena').onclick = enterPeekArena;
  document.getElementById('btn-peek-close').onclick = exitPeekArena;
  document.getElementById('btn-peek-prev').onclick = () => cyclePeekArena(-1);
  document.getElementById('btn-peek-next').onclick = () => cyclePeekArena(1);

  document.getElementById('btn-setup-rotate').onclick = () => { sfx.playClick(); toggleLandscapeMode(false); };
  document.getElementById('btn-start-game').onclick = () => startGame();
  document.getElementById('btn-roll').onclick = () => handleRollDice();
  document.getElementById('btn-open-setup').onclick = () => {
    if (window.Mabar && window.Mabar.isActive()) window.Mabar.backToLobby();
    else returnToHome(false);
  };
  document.getElementById('btn-restart').onclick = () => returnToHome(false);
  document.getElementById('btn-play-again').onclick = () => {
    sfx.playClick();
    if (window.Mabar && window.Mabar.isActive()) window.Mabar.playAgain();
    else startGame();
  };

  document.getElementById('btn-close-picker').onclick = () => { sfx.playClick(); closeCharPicker(); };
  document.getElementById('btn-preview-prev').onclick = () => {
    sfx.playClick();
    pickerCharIdx = (pickerCharIdx - 1 + CHARACTERS.length) % CHARACTERS.length;
    previewEvolved = false; updateCharPickerDisplay();
  };
  document.getElementById('btn-preview-next').onclick = () => {
    sfx.playClick();
    pickerCharIdx = (pickerCharIdx + 1) % CHARACTERS.length;
    previewEvolved = false; updateCharPickerDisplay();
  };
  document.getElementById('btn-preview-evo').onclick = () => {
    sfx.playClick(); previewEvolved = !previewEvolved; updateCharPickerDisplay();
  };
  document.getElementById('btn-confirm-char').onclick = () => {
    sfx.playClick();
    if (window.isPickingMabarChar && window.Mabar) {
      window.isPickingMabarChar = false;
      window.Mabar.updateMyProfile(null, pickerCharIdx);
      closeCharPicker();
      showToast(`Karakter Mabar: ${CHARACTERS[pickerCharIdx].emoji} ${CHARACTERS[pickerCharIdx].label}!`);
      return;
    }
    const cfg = setupPlayersConfig[pickerPlayerIdx];
    const oldDef = CHARACTERS[cfg.charIndex].defaultName;
    cfg.charIndex = pickerCharIdx;
    if ((cfg.name || '').trim() === oldDef || !(cfg.name || '').trim()) {
      cfg.name = CHARACTERS[pickerCharIdx].defaultName;
    }
    closeCharPicker(); renderSetupUI();
    showToast(`Pemain ${pickerPlayerIdx + 1}: ${CHARACTERS[pickerCharIdx].emoji} ${CHARACTERS[pickerCharIdx].label}!`);
  };

  document.getElementById('btn-preset-cars').onclick = () => { sfx.playClick(); applyCharacterPreset(0); showToast('Karakter: 🏎️ 5 Mobil Balap!'); };
  document.getElementById('btn-preset-animals').onclick = () => { sfx.playClick(); applyCharacterPreset(5); showToast('Karakter: 🐾 5 Hewan Chibi!'); };
  document.getElementById('btn-preset-dragons').onclick = () => { sfx.playClick(); applyCharacterPreset(10); showToast('Karakter: 🐉 5 Naga 3D!'); };
  document.getElementById('btn-preset-gugu').onclick = () => { sfx.playClick(); applyCharacterPreset(15); showToast('Karakter: 🐧 5 GuGu Gaga 3D!'); };
  document.getElementById('btn-preset-pokemon').onclick = () => { sfx.playClick(); applyCharacterPreset(20); showToast('Karakter: ⚡ 5 Pokémon 3D!'); };
  document.getElementById('btn-preset-avengers').onclick = () => { sfx.playClick(); applyCharacterPreset(25); showToast('Karakter: 🛡️ 5 Avengers 3D!'); };
  document.getElementById('btn-preset-naruto').onclick = () => { sfx.playClick(); applyCharacterPreset(30); showToast('Karakter: 🍥 5 Ninja Konoha 3D!'); };
  document.getElementById('btn-preset-spongebob').onclick = () => { sfx.playClick(); applyCharacterPreset(35); showToast('Karakter: 🧽 5 Karakter Bikini Bottom 3D!'); };

  const btnHW = document.getElementById('btn-preset-hotwheels');
  if (btnHW) {
    btnHW.onclick = () => {
      sfx.playClick();
      applyCharacterPreset(40);
      if (CHARACTERS.length >= 45) showToast('Karakter: 🔥 Mobil Hot Wheels 3D!');
    };
  }

  document.getElementById('btn-toggle-players').onclick = () => {
    sfx.playClick();
    const isHidden = document.getElementById('hud-players-list').classList.toggle('hidden');
    document.getElementById('toggle-players-label').textContent = isHidden ? 'Skor' : 'Sembunyikan';
  };

  document.getElementById('btn-landscape').onclick = () => { sfx.playClick(); toggleLandscapeMode(false); };
  document.getElementById('btn-rotate-now').onclick = () => { sfx.playClick(); toggleLandscapeMode(true); };
  document.getElementById('btn-rotate-close').onclick = () => { sfx.playClick(); document.getElementById('rotate-hint').classList.add('dismissed'); };
  document.getElementById('btn-resetcam').onclick = () => { sfx.playClick(); resetCameraView(); };

  document.getElementById('btn-theme-quick').onclick = () => {
    sfx.playClick();
    if (window.Mabar && window.Mabar.isActive()) {
      showToast('Ganti arena hanya bisa di Lobby sebelum mulai mabar! 🌍');
      return;
    }
    const nextId = THEME_ORDER[(THEME_ORDER.indexOf(currentThemeId) + 1) % THEME_ORDER.length];
    applyTheme(nextId); renderSetupUI();
    showToast(`Arena diganti: ${THEMES[nextId].icon} ${THEMES[nextId].name}`);
  };

  document.getElementById('btn-autocam').onclick = e => {
    sfx.playClick(); autoCamera = !autoCamera;
    e.currentTarget.className = `btn-juicy ${autoCamera ? 'bg-gradient-to-b from-emerald-400 to-green-500' : 'bg-gradient-to-b from-slate-400 to-slate-500'} text-white px-2.5 sm:px-3.5 h-10 sm:h-11 rounded-2xl border-2 border-white flex items-center gap-1 font-extrabold text-xs sm:text-sm`;
    showToast(autoCamera ? 'Auto Kamera & POV: AKTIF 🎥' : 'Auto Kamera: MATI (Bebas Putar)');
  };

  document.getElementById('btn-sound').onclick = e => {
    sfx.muted = !sfx.muted;
    e.currentTarget.textContent = sfx.muted ? '🔇' : '🔊';
    if (!sfx.muted) sfx.playClick();
  };

  document.querySelectorAll('.btn-emote').forEach(btn => {
    btn.onclick = () => {
      const emoji = btn.dataset.emote;
      if (!emoji || !players.length) return;
      if (window.Mabar && window.Mabar.isActive()) {
        window.Mabar.sendEmote(emoji);
      } else {
        spawnPlayerEmote(currentPlayerIdx, emoji);
      }
    };
  });

  window.addEventListener('resize', () => {
    if (isCharPickerOpen) resizeCharPreview();
  });

  window.addEventListener('keydown', e => {
    if (e.code === 'Space' && !isBattleVSActive && !document.getElementById('game-hud').classList.contains('hidden')) {
      e.preventDefault();
      if (!(players[currentPlayerIdx]?.isBot && !(window.Mabar && window.Mabar.isActive()))) {
        handleRollDice();
      }
    }
  });
}

window.onload = function () {
  initThree();
  scene.add(duelEffectsGroup);
  renderSetupUI();
  bindUIEvents();
  animate();
};

// =========================================================================
// TAHAP 1: UPGRADE UI ARENA, MENU SETUP & HUD SMOOTH 60FPS (HP FRIENDLY)
// =========================================================================
(function applyStage1SmoothArenaUI() {
  if (document.getElementById('ut3d-stage1-style')) return;

  const style = document.createElement('style');
  style.id = 'ut3d-stage1-style';
  style.textContent = `
    /* 1. Animasi tombol empuk ala game mobile modern */
    .btn-juicy {
      transition: transform 0.16s cubic-bezier(0.22, 1, 0.36, 1),
                  box-shadow 0.18s ease,
                  filter 0.18s ease !important;
      -webkit-tap-highlight-color: transparent;
      will-change: transform;
    }
    .btn-juicy:active:not(:disabled) {
      transform: scale(0.93) translateY(1px) !important;
      filter: brightness(0.95);
    }

    /* 2. Sembunyikan scrollbar kasar biar swipe mulus di HP */
    #setup-modal *, #char-picker-modal *, #hud-players-list {
      scrollbar-width: none;
      -ms-overflow-style: none;
      -webkit-overflow-scrolling: touch;
    }
    #setup-modal *::-webkit-scrollbar,
    #char-picker-modal *::-webkit-scrollbar,
    #hud-players-list::-webkit-scrollbar {
      display: none;
    }

    /* 3. Modal Setup Glassmorphism + Transisi Masuk Halus */
    @keyframes utPopIn {
      from { opacity: 0; transform: translateY(10px) scale(0.97); }
      to   { opacity: 1; transform: translateY(0) scale(1); }
    }
    @keyframes utCardShine {
      0%   { transform: translateX(-140%) skewX(-22deg); }
      100% { transform: translateX(240%) skewX(-22deg); }
    }
    #setup-modal > div {
      animation: utPopIn 0.28s cubic-bezier(0.22, 1, 0.36, 1);
      box-shadow: 0 20px 50px rgba(15, 23, 42, 0.45), inset 0 1px 0 rgba(255,255,255,0.65) !important;
    }
    .setup-tab-btn {
      transition: all 0.2s cubic-bezier(0.22, 1, 0.36, 1) !important;
      border-radius: 14px !important;
    }

    /* 4. Hero Card & Grid Kartu Arena lebih hidup + kilau kaca */
    #arena-hero-card {
      position: relative;
      overflow: hidden;
      border-width: 2px !important;
      box-shadow: 0 12px 26px rgba(15, 23, 42, 0.28), inset 0 1px 1px rgba(255,255,255,0.45) !important;
      transition: background 0.35s ease, transform 0.22s ease !important;
    }
    #arena-hero-card::after {
      content: '';
      position: absolute;
      inset: 0;
      width: 45%;
      background: linear-gradient(90deg, transparent, rgba(255,255,255,0.22), transparent);
      animation: utCardShine 4.2s ease-in-out infinite;
      pointer-events: none;
    }
    #theme-selector button {
      box-shadow: 0 6px 14px rgba(15, 23, 42, 0.16), inset 0 1px 0 rgba(255,255,255,0.38);
      transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1),
                  box-shadow 0.2s ease,
                  border-color 0.2s ease !important;
    }
    #theme-selector button:hover {
      transform: translateY(-2px);
      box-shadow: 0 10px 20px rgba(15, 23, 42, 0.24);
    }

    /* 5. HUD Dalam Game: Ramping, Transparan Halus & Lega di HP Landscape */
    #hud-turn-card {
      background: rgba(255, 255, 255, 0.88) !important;
      backdrop-filter: blur(10px) saturate(140%) !important;
      -webkit-backdrop-filter: blur(10px) saturate(140%) !important;
      box-shadow: 0 10px 24px rgba(15, 23, 42, 0.22) !important;
    }
    #btn-roll {
      box-shadow: 0 8px 22px rgba(245, 158, 11, 0.42), inset 0 2px 0 rgba(255,255,255,0.5) !important;
    }
    #peek-arena-bar {
      backdrop-filter: blur(12px) saturate(140%) !important;
      -webkit-backdrop-filter: blur(12px) saturate(140%) !important;
      box-shadow: 0 12px 30px rgba(15, 23, 42, 0.35) !important;
    }

    /* Optimalisasi ekstra khusus HP posisi Landscape (layar pendek) */
    @media (max-height: 540px) {
      #hud-turn-card {
        padding: 5px 10px !important;
        gap: 8px !important;
        border-width: 3px !important;
        border-radius: 18px !important;
        max-width: 44vw !important;
      }
      #hud-turn-avatar {
        width: 36px !important;
        height: 36px !important;
        font-size: 20px !important;
        border-width: 2px !important;
        border-radius: 12px !important;
      }
      #hud-turn-name {
        font-size: 13px !important;
        line-height: 1.1 !important;
      }
      #hud-turn-status {
        font-size: 10px !important;
        line-height: 1.15 !important;
      }
      #btn-roll {
        padding: 8px 20px !important;
        font-size: 15px !important;
        border-width: 3px !important;
      }
      #hud-players-list {
        max-height: 52vh !important;
        overflow-y: auto !important;
        background: rgba(255, 255, 255, 0.86) !important;
        backdrop-filter: blur(8px) !important;
        border-radius: 16px !important;
        padding: 4px !important;
      }
    }
  `;
  document.head.appendChild(style);

  // Transisi lembut saat berpindah Tab di menu Setup
  if (typeof switchSetupTab === 'function') {
    const _origSwitchTab = switchSetupTab;
    switchSetupTab = function (tabName) {
      _origSwitchTab(tabName);
      const activePanel = document.getElementById(`tab-${tabName}`);
      if (activePanel) {
        activePanel.style.animation = 'none';
        void activePanel.offsetWidth;
        activePanel.style.animation = 'utPopIn 0.22s cubic-bezier(0.22, 1, 0.36, 1)';
      }
    };
  }

  // Efek percikan halus + animasi kartu saat ganti Arena
  if (typeof applyTheme === 'function') {
    const _origApplyThemeUI = applyTheme;
    applyTheme = function (themeId) {
      _origApplyThemeUI(themeId);
      const hero = document.getElementById('arena-hero-card');
      if (hero) {
        hero.style.transform = 'scale(0.985)';
        setTimeout(() => { hero.style.transform = 'scale(1)'; }, 130);
      }
      if (typeof spawnBurstParticles === 'function' && typeof scene !== 'undefined' && scene) {
        spawnBurstParticles(new THREE.Vector3(0, 1.2, 0), 'ladder', 10);
      }
    };
  }
})();

// =========================================================================
// TAHAP 2: HAPUS CINCIN AURA NORAK + UPGRADE UI PICKER KARAKTER 3D SMOOTH
// (PUTAR 360° PAKAI JARI, PANGGUNG STUDIO & ANIMASI POP-IN EMPUK)
// =========================================================================
(function applyStage2CleanEvoAndCharUI() {
  // 1. HAPUS CINCIN AURA & KOTAK MELAYANG SAAT EVOLUSI (BIAR ELEGAN & BERSIH)
  addEvolutionAura = function (group, colorHex = 0xfacc15, crownY = 1.44, addCrown = true) {
    // Sengaja tidak pasang torus cincin / kotak melayang agar wujud 3D Evolusi tampil bersih.
    // Hanya beri sentuhan kilau metalik tipis yang elegan pada material karakter.
    if (!group) return;
    group.traverse(obj => {
      if (!obj.isMesh || !obj.material) return;
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach(m => {
        if (m && m.isMeshStandardMaterial && !m.transparent) {
          m.roughness = Math.max(0.16, (m.roughness || 0.3) * 0.88);
          m.metalness = Math.min(0.42, (m.metalness || 0.1) + 0.08);
          m.needsUpdate = true;
        }
      });
    });
  };

  // Perhalus juga pijakan bawah (addPedestal): fokus bayangan lembut + garis tipis elegan
  if (typeof addPedestal === 'function') {
    addPedestal = function (group, hexColor, radius = 0.41) {
      if (typeof getContactShadowTexture === 'function') {
        const shadow = new THREE.Mesh(
          new THREE.CircleGeometry(radius * 1.15, 28),
          new THREE.MeshBasicMaterial({
            map: getContactShadowTexture(),
            transparent: true,
            opacity: 0.78,
            depthWrite: false
          })
        );
        shadow.rotation.x = -Math.PI / 2;
        shadow.position.y = 0.012;
        group.add(shadow);
      }

      const subtleRing = new THREE.Mesh(
        new THREE.RingGeometry(radius * 0.94, radius * 1.00, 32),
        new THREE.MeshBasicMaterial({
          color: hexColor,
          transparent: true,
          opacity: 0.34,
          side: THREE.DoubleSide,
          depthWrite: false
        })
      );
      subtleRing.rotation.x = -Math.PI / 2;
      subtleRing.position.y = 0.016;
      group.add(subtleRing);
    };
  }

  // 2. CSS MODERN UNTUK MODAL PILIH KARAKTER 3D
  if (!document.getElementById('ut3d-stage2-style')) {
    const style = document.createElement('style');
    style.id = 'ut3d-stage2-style';
    style.textContent = `
      #char-picker-modal > div {
        animation: utPopIn 0.25s cubic-bezier(0.22, 1, 0.36, 1);
        box-shadow: 0 22px 54px rgba(15, 23, 42, 0.50), inset 0 1px 0 rgba(255,255,255,0.7) !important;
      }
      #char-preview-canvas {
        touch-action: none !important;
        cursor: grab;
      }
      #char-preview-canvas:active {
        cursor: grabbing;
      }
      .ut-stage-backdrop {
        background: radial-gradient(circle at 50% 35%, #f0f9ff 0%, #dbeafe 48%, #c7d2fe 100%) !important;
        box-shadow: inset 0 0 28px rgba(30, 41, 59, 0.12) !important;
        position: relative;
      }
      .ut-stage-backdrop.is-evo-stage {
        background: radial-gradient(circle at 50% 32%, #fef9c3 0%, #fde68a 38%, #c7d2fe 100%) !important;
      }
      #picker-cat-tabs {
        scroll-behavior: smooth;
        padding-bottom: 2px;
      }
      #picker-cat-tabs button {
        transition: transform 0.16s ease, background 0.18s ease, box-shadow 0.18s ease !important;
      }
      #picker-thumbs button {
        transition: transform 0.18s cubic-bezier(0.22, 1, 0.36, 1),
                    border-color 0.18s ease,
                    box-shadow 0.18s ease !important;
      }
      #picker-thumbs button:hover {
        transform: translateY(-2px);
      }
      @media (max-height: 540px) {
        #char-picker-modal > div {
          max-height: 94vh !important;
          padding: 10px !important;
        }
        #picker-char-name { font-size: 14px !important; }
        #picker-char-skill, #picker-char-evo { font-size: 10px !important; }
      }
    `;
    document.head.appendChild(style);
  }

  // 3. PANGGUNG STUDIO 3D + INTERAKSI PUTAR 360° PAKAI JARI
  let isDraggingPreview = false;
  let lastDragX = 0;
  let dragVelocity = 0;
  let popAnimId = null;

  function setupPreviewStageExtras() {
    const canvas = document.getElementById('char-preview-canvas');
    if (!canvas) return;
    const parent = canvas.parentElement;

    if (parent && !parent.classList.contains('ut-stage-backdrop')) {
      parent.classList.add('ut-stage-backdrop');
      if (!document.getElementById('ut-drag-hint')) {
        const hint = document.createElement('div');
        hint.id = 'ut-drag-hint';
        hint.className = 'absolute bottom-2 right-2 bg-slate-900/55 backdrop-blur-sm text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full pointer-events-none select-none';
        hint.textContent = '👆 Geser Putar 360°';
        parent.appendChild(hint);
      }
    }

    // Tambahkan panggung turntable + rim light studio ke previewScene (sekali saja)
    if (previewScene && !previewScene.userData._stage2Built) {
      previewScene.userData._stage2Built = true;

      const rimLight = new THREE.DirectionalLight(0xbae6fd, 0.65);
      rimLight.position.set(-4, 4, -4);
      previewScene.add(rimLight);

      const discTop = new THREE.Mesh(
        new THREE.CylinderGeometry(0.95, 1.05, 0.10, 40),
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          roughness: 0.22,
          metalness: 0.12
        })
      );
      discTop.position.set(0, -0.04, 0);

      const discRim = new THREE.Mesh(
        new THREE.TorusGeometry(0.98, 0.022, 12, 40),
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          roughness: 0.25,
          metalness: 0.45
        })
      );
      discRim.rotation.x = Math.PI / 2;
      discRim.position.set(0, 0.012, 0);

      previewScene.add(discTop, discRim);
      previewScene.userData.stageRim = discRim;
    }

    // Bind gesture geser layar 360° (HP & Mouse)
    if (!canvas.dataset.dragBound) {
      canvas.dataset.dragBound = '1';

      canvas.addEventListener('pointerdown', e => {
        isDraggingPreview = true;
        lastDragX = e.clientX;
        dragVelocity = 0;
        if (canvas.setPointerCapture) {
          try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
        }
      });

      canvas.addEventListener('pointermove', e => {
        if (!isDraggingPreview || !previewMesh) return;
        const dx = e.clientX - lastDragX;
        lastDragX = e.clientX;
        const deltaRot = dx * 0.015;
        previewMesh.rotation.y += deltaRot;
        dragVelocity = deltaRot;
      });

      const endDrag = () => { isDraggingPreview = false; };
      canvas.addEventListener('pointerup', endDrag);
      canvas.addEventListener('pointercancel', endDrag);
      canvas.addEventListener('pointerleave', endDrag);

      // Loop inertia halus saat jari dilepas
      function dragInertiaLoop() {
        requestAnimationFrame(dragInertiaLoop);
        if (!isCharPickerOpen || !previewMesh) return;
        if (isDraggingPreview) {
          // Redam auto-rotate bawaan saat jari menahan karakter
          previewMesh.rotation.y -= 0.02;
        } else if (Math.abs(dragVelocity) > 0.0008) {
          previewMesh.rotation.y += dragVelocity;
          dragVelocity *= 0.91;
        }
      }
      dragInertiaLoop();
    }
  }

  function animatePreviewPopIn(targetScale) {
    if (popAnimId) cancelAnimationFrame(popAnimId);
    if (!previewMesh) return;
    const startTs = performance.now();
    const dur = 240;

    function tick(now) {
      if (!previewMesh) return;
      const p = Math.min(1, (now - startTs) / dur);
      // EaseOutBack untuk pantulan empuk
      const c1 = 1.70158, c3 = c1 + 1;
      const ease = 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2);
      const sc = THREE.MathUtils.lerp(targetScale * 0.68, targetScale, ease);
      previewMesh.scale.setScalar(Math.max(0.1, sc));
      if (p < 1) popAnimId = requestAnimationFrame(tick);
      else previewMesh.scale.setScalar(targetScale);
    }
    popAnimId = requestAnimationFrame(tick);
  }

  // Bungkus updateCharPickerDisplay agar otomatis pakai panggung studio + pop-in + auto-scroll tab
  if (typeof updateCharPickerDisplay === 'function') {
    const _origUpdatePicker = updateCharPickerDisplay;
    updateCharPickerDisplay = function () {
      _origUpdatePicker();
      setupPreviewStageExtras();

      const canvas = document.getElementById('char-preview-canvas');
      if (canvas && canvas.parentElement) {
        canvas.parentElement.classList.toggle('is-evo-stage', !!previewEvolved);
      }
      if (previewScene && previewScene.userData.stageRim) {
        previewScene.userData.stageRim.material.color.setHex(previewEvolved ? 0xf59e0b : 0x38bdf8);
      }

      const targetSc = previewEvolved ? 1.08 : 1.02;
      animatePreviewPopIn(targetSc);

      // Geser tab kategori yang aktif ke posisi nyaman dilihat
      const activeTab = document.querySelector('#picker-cat-tabs button.bg-sky-500');
      if (activeTab && typeof activeTab.scrollIntoView === 'function') {
        activeTab.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      }
    };
  }
})();

// =========================================================================
// TAHAP 3: BATTLE VS ALA FRUIT NINJA 🍉⚔️💣
// (BUAH TERBELAH DUA, CIPRATAN JUS, COMBO CRIT, BUAH EMAS & BOM)
// =========================================================================
(function applyStage3FruitNinjaBattle() {
  if (!document.getElementById('ut3d-stage3-style')) {
    const style = document.createElement('style');
    style.id = 'ut3d-stage3-style';
    style.textContent = `
      #battle-swipe-zone {
        touch-action: none !important;
        user-select: none !important;
        -webkit-user-select: none !important;
      }
      @keyframes utBombFlash {
        0%   { background-color: rgba(239, 68, 68, 0.48); }
        100% { background-color: rgba(239, 68, 68, 0); }
      }
      .ut-bomb-flash {
        animation: utBombFlash 0.38s ease-out;
      }
    `;
    document.head.appendChild(style);
  }

  const FRUITS_CATALOG = [
    { emoji: '🍉', juice: '#f43f5e', dmg: 10, ult: 18, r: 30 },
    { emoji: '🍊', juice: '#fb923c', dmg: 9,  ult: 16, r: 27 },
    { emoji: '🥝', juice: '#84cc16', dmg: 9,  ult: 16, r: 26 },
    { emoji: '🍇', juice: '#a855f7', dmg: 10, ult: 18, r: 28 },
    { emoji: '🍍', juice: '#facc15', dmg: 11, ult: 20, r: 30 },
    { emoji: '🍓', juice: '#ef4444', dmg: 8,  ult: 15, r: 25 }
  ];

  function segCircleHit(x1, y1, x2, y2, cx, cy, r) {
    const vx = x2 - x1, vy = y2 - y1;
    const lenSq = vx * vx + vy * vy;
    if (lenSq < 0.001) return Math.hypot(cx - x1, cy - y1) <= r;
    const t = Math.max(0, Math.min(1, ((cx - x1) * vx + (cy - y1) * vy) / lenSq));
    const px = x1 + t * vx, py = y1 + t * vy;
    return Math.hypot(cx - px, cy - py) <= r;
  }

  runInteractiveBattleVS = function (p1, p2) {
    return new Promise(resolve => {
      const modal = document.getElementById('battle-vs-modal');
      if (!modal) { resolve(true); return; }

      isBattleVSActive = true;
      const isMabar = !!(window.Mabar && window.Mabar.isActive());
      const p1Human = !p1.isBot && !isMabar;
      const p2Human = !p2.isBot && !isMabar;
      const isSplit2P = p1Human && p2Human;

      const prof1 = getDuelProfile(p1.char);
      const prof2 = getDuelProfile(p2.char);

      const centerTilePos = getTilePosition(p1.tile);
      const p1OrigPos = p1.mesh.position.clone();
      const p2OrigPos = p2.mesh.position.clone();
      const p1Scale = p1.evoLevel >= 2 ? 1.24 : (p1.evoLevel === 1 ? 1.15 : 1.0);
      const p2Scale = p2.evoLevel >= 2 ? 1.24 : (p2.evoLevel === 1 ? 1.15 : 1.0);

      const p1Stand = centerTilePos.clone().add(new THREE.Vector3(-1.35, 0.15, 0));
      const p2Stand = centerTilePos.clone().add(new THREE.Vector3( 1.35, 0.15, 0));
      p1.mesh.position.copy(p1Stand);
      p2.mesh.position.copy(p2Stand);
      p1.mesh.rotation.order = 'YXZ'; p2.mesh.rotation.order = 'YXZ';
      p1.mesh.rotation.set(0, Math.PI / 2, 0);
      p2.mesh.rotation.set(0, -Math.PI / 2, 0);

      isChaseCam = false; targetFov = 42;
      controlsTargetPos.set(centerTilePos.x, centerTilePos.y + 0.85, centerTilePos.z);
      cameraTargetPos.set(centerTilePos.x, centerTilePos.y + 2.35, centerTilePos.z + 5.8);
      isCameraLerping = true;

      document.getElementById('battle-p1-avatar').textContent = p1.char.emoji;
      document.getElementById('battle-p1-avatar').className = `w-9 h-9 sm:w-11 sm:h-11 rounded-xl ${p1.char.bg} flex items-center justify-center text-xl sm:text-2xl border-2 border-white shrink-0`;
      document.getElementById('battle-p1-name').textContent = `${p1.isBot ? '🤖 ' : ''}${p1.name}`;

      document.getElementById('battle-p2-avatar').textContent = p2.char.emoji;
      document.getElementById('battle-p2-avatar').className = `w-9 h-9 sm:w-11 sm:h-11 rounded-xl ${p2.char.bg} flex items-center justify-center text-xl sm:text-2xl border-2 border-white shrink-0`;
      document.getElementById('battle-p2-name').textContent = `${p2.isBot ? '🤖 ' : ''}${p2.name}`;

      const hp1Bar = document.getElementById('battle-p1-hp-bar');
      const hp2Bar = document.getElementById('battle-p2-hp-bar');
      const hp1Txt = document.getElementById('battle-p1-hp-text');
      const hp2Txt = document.getElementById('battle-p2-hp-text');
      const ult1Bar = document.getElementById('battle-p1-ult-bar');
      const ult2Bar = document.getElementById('battle-p2-ult-bar');
      const btnUlt1 = document.getElementById('btn-battle-ult-p1');
      const btnUlt2 = document.getElementById('btn-battle-ult-p2');
      const timerEl = document.getElementById('battle-timer');
      const promptEl = document.getElementById('battle-prompt');
      const splitDiv = document.getElementById('battle-split-divider');
      const fxLayer = document.getElementById('battle-fx-layer');
      const swipeZone = document.getElementById('battle-swipe-zone');
      const slashCanvas = document.getElementById('battle-slash-canvas');

      if (fxLayer) fxLayer.innerHTML = '';
      if (splitDiv) splitDiv.classList.toggle('hidden', !isSplit2P);
      if (promptEl) {
        promptEl.textContent = isSplit2P
          ? `🍉 TEBAS BUAH! Kiri (${p1.name}) vs Kanan (${p2.name}) • Hindari 💣!`
          : (isMabar
            ? `🍉 FRUIT BATTLE (MABAR): ${p1.name} vs ${p2.name}!`
            : `🍉 TEBAS BUAH CEPAT! Incar 🌟 Emas & HINDARI 💣 BOM!`);
      }

      modal.classList.remove('hidden');

      const ctx = slashCanvas.getContext('2d');
      let W = 600, H = 320;
      function syncCanvasSize() {
        const r = swipeZone.getBoundingClientRect();
        W = Math.max(240, r.width);
        H = Math.max(180, r.height);
        slashCanvas.width = W;
        slashCanvas.height = H;
      }
      syncCanvasSize();

      let hp1 = 100, hp2 = 100;
      let ult1 = 0, ult2 = 0;
      let timeLeft = 18;
      let finished = false;
      let p1Anim = 0, p2Anim = 0;

      const targets = [];      // Buah & Bom aktif
      const slicedHalves = []; // Belahan buah yang terpental
      const juiceDrops = [];   // Percikan jus / ledakan bom
      const splashRings = [];  // Cincin efek tebasan
      const slashTrails = [];  // Jejak katana menyala
      const pointers = new Map();
      const detRng = seededRand(`${boardSeed}_fn_${p1.id}_${p2.id}_${p1.tile}_${p1.stats.rolls}`);

      function updateBattleBars() {
        hp1 = Math.max(0, Math.round(hp1));
        hp2 = Math.max(0, Math.round(hp2));
        hp1Bar.style.width = `${hp1}%`;
        hp2Bar.style.width = `${hp2}%`;
        hp1Txt.textContent = `${hp1}/100`;
        hp2Txt.textContent = `${hp2}/100`;
        ult1Bar.style.width = `${Math.min(100, ult1)}%`;
        ult2Bar.style.width = `${Math.min(100, ult2)}%`;

        const ready1 = ult1 >= 100 && p1Human && !finished;
        const ready2 = ult2 >= 100 && p2Human && !finished;
        btnUlt1.disabled = !ready1;
        btnUlt2.disabled = !ready2;
        btnUlt1.textContent = ready1 ? `⚡ ${prof1.name}` : `⚡ JURUS P1 (${Math.min(100, Math.round(ult1))}%)`;
        btnUlt2.textContent = ready2 ? `🔥 ${prof2.name}` : `🔥 JURUS P2 (${Math.min(100, Math.round(ult2))}%)`;
      }

      function spawnFloatingText(xPx, yPx, text, styleClass = 'text-lg text-white') {
        if (!fxLayer) return;
        const el = document.createElement('div');
        el.className = `absolute font-display font-black drop-shadow-lg pointer-events-none transition-all duration-500 whitespace-nowrap ${styleClass}`;
        el.style.left = `${Math.max(8, Math.min(82, (xPx / W) * 100))}%`;
        el.style.top = `${Math.max(16, Math.min(76, (yPx / H) * 100))}%`;
        el.style.transform = 'translate(-50%, -50%)';
        el.textContent = text;
        fxLayer.appendChild(el);
        requestAnimationFrame(() => {
          el.style.transform = 'translate(-50%, -58px) scale(1.16)';
          el.style.opacity = '0';
        });
        setTimeout(() => el.remove(), 560);
      }

      function spawnJuiceSplash(x, y, color, count = 14, isBomb = false) {
        splashRings.push({ x, y, r: 10, maxR: isBomb ? 84 : 52, color, life: 1.0 });
        for (let i = 0; i < count; i++) {
          const ang = Math.random() * Math.PI * 2;
          const spd = (isBomb ? 4.5 : 2.6) + Math.random() * (isBomb ? 6.5 : 4.8);
          juiceDrops.push({
            x, y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - (isBomb ? 1.5 : 2.2),
            size: (isBomb ? 4.5 : 3.2) + Math.random() * 4.5,
            color: isBomb ? (i % 2 === 0 ? '#ef4444' : '#facc15') : color,
            life: 1.0,
            decay: 0.028 + Math.random() * 0.02
          });
        }
      }

      function spawnFruitWave(forSide = 0, deterministic = false) {
        if (finished || targets.length > 14) return;
        const rand = deterministic ? detRng : Math.random;
        const count = rand() < 0.42 ? 2 : 1;

        for (let i = 0; i < count; i++) {
          const isBomb = !deterministic && rand() < 0.17;
          const isGold = !isBomb && rand() < 0.14;
          const cat = FRUITS_CATALOG[Math.floor(rand() * FRUITS_CATALOG.length)];

          let minX = W * 0.12, maxX = W * 0.88;
          if (forSide === 1) { minX = W * 0.08; maxX = W * 0.44; }
          else if (forSide === 2) { minX = W * 0.56; maxX = W * 0.92; }

          const x = minX + rand() * (maxX - minX);
          const centerX = (minX + maxX) * 0.5;
          const vx = ((centerX - x) / Math.max(120, maxX - minX)) * (2.6 + rand() * 1.8) + (rand() - 0.5) * 1.5;
          const peakH = H * (0.64 + rand() * 0.24);
          const gravity = 0.24;
          const vy = -Math.sqrt(2 * gravity * peakH);

          targets.push({
            x,
            y: H + 34 + i * 18,
            vx,
            vy,
            g: gravity,
            rot: (rand() - 0.5) * 0.6,
            vRot: (rand() - 0.5) * 0.11,
            radius: isGold ? 32 : (isBomb ? 28 : cat.r),
            emoji: isBomb ? '💣' : (isGold ? '🌟' : cat.emoji),
            juice: isBomb ? '#ef4444' : (isGold ? '#facc15' : cat.juice),
            dmg: isGold ? 15 : cat.dmg,
            ult: isGold ? 44 : cat.ult,
            isBomb,
            isGold,
            ownerSide: forSide, // 0 = bebas (1P), 1 = kiri (P1), 2 = kanan (P2)
            sliced: false
          });
        }
      }

      function applyDamage(attackerSide, dmg, ultGain, xPx, yPx, label, isCrit = false, isUlt = false) {
        if (finished) return;
        if (attackerSide === 1) {
          hp2 = Math.max(0, hp2 - dmg);
          if (isUlt) ult1 = 0; else ult1 = Math.min(100, ult1 + ultGain);
          p1Anim = isUlt ? 1.35 : 0.95; p2Anim = -1.0;
          spawnBurstParticles(p2Stand, isUlt ? 'ladder' : 'dust', isUlt ? 28 : 8);
          if (isUlt) spawnShockwaveRing(p2Stand, prof1.color, 3.4, 0.55);
        } else {
          hp1 = Math.max(0, hp1 - dmg);
          if (isUlt) ult2 = 0; else ult2 = Math.min(100, ult2 + ultGain);
          p2Anim = isUlt ? 1.35 : 0.95; p1Anim = -1.0;
          spawnBurstParticles(p1Stand, isUlt ? 'snake' : 'dust', isUlt ? 28 : 8);
          if (isUlt) spawnShockwaveRing(p1Stand, prof2.color, 3.4, 0.55);
        }

        spawnFloatingText(
          xPx, yPx, label,
          isUlt
            ? 'text-xl sm:text-2xl text-amber-300'
            : (isCrit ? 'text-xl sm:text-2xl text-yellow-300' : 'text-base sm:text-lg text-white')
        );

        if (isUlt) {
          sfx.playHulkSmash();
          screenShake = Math.max(screenShake, 0.36);
        } else if (isCrit) {
          sfx.playTone(760, 0.11, 'triangle', 0.14, 1180);
          screenShake = Math.max(screenShake, 0.16);
        } else {
          sfx.playTone(540 + Math.random() * 200, 0.07, 'sine', 0.11, 920);
          screenShake = Math.max(screenShake, 0.08);
        }

        updateBattleBars();
        if (hp1 <= 0 || hp2 <= 0) finishBattle(hp2 <= 0);
      }

      function sliceTarget(tObj, attackerSide, sliceAngle, comboCount = 1) {
        if (tObj.sliced || finished) return;
        tObj.sliced = true;

        if (tObj.isBomb) {
          // Kena BOM: HP sendiri berkurang -15 & Ult turun -20%!
          spawnJuiceSplash(tObj.x, tObj.y, '#ef4444', 22, true);
          swipeZone.classList.remove('ut-bomb-flash');
          void swipeZone.offsetWidth;
          swipeZone.classList.add('ut-bomb-flash');

          if (attackerSide === 1) {
            hp1 = Math.max(0, hp1 - 15);
            ult1 = Math.max(0, ult1 - 20);
            p1Anim = -1.2;
          } else {
            hp2 = Math.max(0, hp2 - 15);
            ult2 = Math.max(0, ult2 - 20);
            p2Anim = -1.2;
          }
          spawnFloatingText(tObj.x, tObj.y, '💥 BOM! -15 HP!', 'text-xl sm:text-2xl text-rose-400');
          sfx.playGubrak();
          screenShake = Math.max(screenShake, 0.34);
          updateBattleBars();
          if (hp1 <= 0 || hp2 <= 0) finishBattle(hp2 <= 0);
          return;
        }

        // Belah buah jadi 2 bagian terpental berlawanan arah tebasan
        const perp = sliceAngle + Math.PI / 2;
        [-1, 1].forEach(side => {
          slicedHalves.push({
            x: tObj.x + Math.cos(perp) * side * 6,
            y: tObj.y + Math.sin(perp) * side * 6,
            vx: tObj.vx + Math.cos(perp) * side * (2.6 + Math.random() * 1.4),
            vy: tObj.vy - 1.4,
            g: 0.28,
            rot: sliceAngle,
            vRot: side * (0.09 + Math.random() * 0.06),
            halfSign: side,
            radius: tObj.radius,
            emoji: tObj.emoji,
            life: 1.0
          });
        });

        spawnJuiceSplash(tObj.x, tObj.y, tObj.juice, tObj.isGold ? 20 : 12, false);

        const isCombo = comboCount >= 2;
        const dmg = tObj.dmg + (isCombo ? comboCount * 3 : 0);
        const label = tObj.isGold
          ? `🌟 EMAS! -${dmg} (+ULT)`
          : (isCombo ? `🔥 COMBO x${comboCount}! -${dmg}` : `-${dmg}`);

        applyDamage(attackerSide, dmg, tObj.ult, tObj.x, tObj.y, label, isCombo || tObj.isGold, false);
      }

      function triggerUltimate(side) {
        if (finished) return;
        if (side === 1 && ult1 < 100) return;
        if (side === 2 && ult2 < 100) return;

        const prof = side === 1 ? prof1 : prof2;
        const slashCol = side === 1 ? '#38bdf8' : '#fb7185';

        // Tebas otomatis semua buah non-bom yang ada di sisi pemain (atau seluruh layar)
        let bonusFruitDmg = 0;
        targets.forEach(tObj => {
          if (tObj.sliced || tObj.isBomb) return;
          if (isSplit2P && tObj.ownerSide !== 0 && tObj.ownerSide !== side) return;
          tObj.sliced = true;
          bonusFruitDmg += 4;
          spawnJuiceSplash(tObj.x, tObj.y, tObj.juice, 12, false);
          slashTrails.push({ x1: tObj.x - 44, y1: tObj.y + 32, x2: tObj.x + 44, y2: tObj.y - 32, life: 1.0, color: '#facc15' });
        });

        // Garis tebasan silang raksasa ala ultimate
        const cx = isSplit2P ? (side === 1 ? W * 0.25 : W * 0.75) : W * 0.5;
        slashTrails.push({ x1: cx - 120, y1: H * 0.75, x2: cx + 120, y2: H * 0.22, life: 1.0, color: slashCol });
        slashTrails.push({ x1: cx - 120, y1: H * 0.22, x2: cx + 120, y2: H * 0.75, life: 1.0, color: '#facc15' });

        const totalDmg = 24 + Math.min(14, bonusFruitDmg);
        applyDamage(side, totalDmg, 0, cx, H * 0.42, `💥 ${prof.name} -${totalDmg}!`, true, true);
      }

      function onPointerDown(e) {
        if (finished || isMabar) return;
        const rect = swipeZone.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        pointers.set(e.pointerId, { lastX: x, lastY: y, combo: 0, comboTs: 0 });
      }

      function onPointerMove(e) {
        if (finished || isMabar || !pointers.has(e.pointerId)) return;
        const rect = swipeZone.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const st = pointers.get(e.pointerId);
        const dist = Math.hypot(x - st.lastX, y - st.lastY);
        if (dist < 4) return;

        let side = 1;
        if (isSplit2P) side = x < W * 0.5 ? 1 : 2;
        else if (p1Human) side = 1;
        else if (p2Human) side = 2;

        const sliceAng = Math.atan2(y - st.lastY, x - st.lastX);
        slashTrails.push({
          x1: st.lastX, y1: st.lastY, x2: x, y2: y,
          life: 1.0,
          color: side === 1 ? '#38bdf8' : '#fb7185'
        });

        const now = performance.now();
        if (now - st.comboTs > 230) st.combo = 0;

        for (let i = 0; i < targets.length; i++) {
          const tObj = targets[i];
          if (tObj.sliced) continue;
          if (isSplit2P && tObj.ownerSide !== 0 && tObj.ownerSide !== side) continue;
          if (segCircleHit(st.lastX, st.lastY, x, y, tObj.x, tObj.y, tObj.radius + 10)) {
            if (!tObj.isBomb) {
              st.combo++;
              st.comboTs = now;
            }
            sliceTarget(tObj, side, sliceAng, st.combo);
          }
        }

        st.lastX = x;
        st.lastY = y;
      }

      function onPointerUp(e) { pointers.delete(e.pointerId); }

      swipeZone.addEventListener('pointerdown', onPointerDown);
      swipeZone.addEventListener('pointermove', onPointerMove);
      swipeZone.addEventListener('pointerup', onPointerUp);
      swipeZone.addEventListener('pointercancel', onPointerUp);

      btnUlt1.onclick = (e) => { e.stopPropagation(); if (ult1 >= 100 && p1Human) triggerUltimate(1); };
      btnUlt2.onclick = (e) => { e.stopPropagation(); if (ult2 >= 100 && p2Human) triggerUltimate(2); };

      // Spawner Buah (diatur sesuai mode: 1P, 2P Split, atau Mabar)
      let spawnerInterval = null;
      if (!isMabar) {
        // Gelombang awal biar langsung seru
        setTimeout(() => {
          if (isSplit2P) { spawnFruitWave(1); spawnFruitWave(2); }
          else { spawnFruitWave(0); }
        }, 250);

        spawnerInterval = setInterval(() => {
          if (finished) return;
          if (isSplit2P) {
            spawnFruitWave(1);
            spawnFruitWave(2);
          } else {
            spawnFruitWave(0);
          }
        }, isSplit2P ? 1050 : 880);
      }

      // AI Bot / Simulasi Deterministik Mabar (hasil 100% sinkron antar HP!)
      const aiInterval = setInterval(() => {
        if (finished) return;

        if (isMabar) {
          // Simulasi sinkron untuk kedua HP pakai detRng
          [1, 2].forEach(side => {
            if (finished) return;
            const r = detRng();
            const bx = side === 1 ? W * (0.16 + detRng() * 0.24) : W * (0.60 + detRng() * 0.24);
            const by = H * (0.28 + detRng() * 0.36);
            const curUlt = side === 1 ? ult1 : ult2;
            if (curUlt >= 100) {
              triggerUltimate(side);
              return;
            }
            if (r < 0.72) {
              const cat = FRUITS_CATALOG[Math.floor(detRng() * FRUITS_CATALOG.length)];
              const isGold = r < 0.14;
              const dmg = isGold ? 15 : cat.dmg;
              const uGain = isGold ? 42 : cat.ult;
              slashTrails.push({ x1: bx - 46, y1: by + 30, x2: bx + 46, y2: by - 30, life: 1.0, color: side === 1 ? '#38bdf8' : '#fb7185' });
              spawnJuiceSplash(bx, by, isGold ? '#facc15' : cat.juice, 12, false);
              applyDamage(side, dmg, uGain, bx, by, `${isGold ? '🌟' : cat.emoji} -${dmg}`, isGold, false);
            }
          });
          return;
        }

        // Mode Offline: Bot menyerang dengan tebasan berkala yang adil
        [1, 2].forEach(side => {
          const isHuman = side === 1 ? p1Human : p2Human;
          if (isHuman || finished) return;
          const curUlt = side === 1 ? ult1 : ult2;
          if (curUlt >= 100) {
            triggerUltimate(side);
            return;
          }
          const bx = side === 1 ? W * 0.25 : W * 0.75;
          const by = H * (0.34 + Math.random() * 0.26);
          const dmg = 8 + Math.floor(Math.random() * 5);
          slashTrails.push({ x1: bx - 40, y1: by + 26, x2: bx + 40, y2: by - 26, life: 1.0, color: side === 1 ? '#38bdf8' : '#fb7185' });
          spawnJuiceSplash(bx, by, side === 1 ? '#38bdf8' : '#fb7185', 8, false);
          applyDamage(side, dmg, 20, bx, by, `🤖 Tebas -${dmg}`, false, false);
        });
      }, isMabar ? 620 : 1250);

      const countdownInterval = setInterval(() => {
        if (finished) return;
        timeLeft--;
        if (timerEl) timerEl.textContent = String(Math.max(0, timeLeft));
        if (timeLeft <= 0) finishBattle(hp1 >= hp2);
      }, 1000);

      let rafId = null;
      function renderBattleFrame() {
        if (finished) return;
        rafId = requestAnimationFrame(renderBattleFrame);

        ctx.clearRect(0, 0, W, H);

        // 1. Update & gambar cincin splash
        for (let i = splashRings.length - 1; i >= 0; i--) {
          const sr = splashRings[i];
          sr.life -= 0.06;
          if (sr.life <= 0) { splashRings.splice(i, 1); continue; }
          const curR = sr.r + (sr.maxR - sr.r) * (1 - sr.life);
          ctx.save();
          ctx.strokeStyle = sr.color;
          ctx.globalAlpha = sr.life * 0.85;
          ctx.lineWidth = 4 * sr.life;
          ctx.beginPath();
          ctx.arc(sr.x, sr.y, curR, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // 2. Update & gambar percikan jus
        for (let i = juiceDrops.length - 1; i >= 0; i--) {
          const jd = juiceDrops[i];
          jd.x += jd.vx; jd.y += jd.vy; jd.vy += 0.22;
          jd.life -= jd.decay;
          if (jd.life <= 0) { juiceDrops.splice(i, 1); continue; }
          ctx.save();
          ctx.globalAlpha = jd.life;
          ctx.fillStyle = jd.color;
          ctx.beginPath();
          ctx.arc(jd.x, jd.y, jd.size * jd.life, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // 3. Update & gambar belahan buah yang terpotong
        for (let i = slicedHalves.length - 1; i >= 0; i--) {
          const sh = slicedHalves[i];
          sh.x += sh.vx; sh.y += sh.vy; sh.vy += sh.g;
          sh.rot += sh.vRot;
          sh.life -= 0.022;
          if (sh.life <= 0 || sh.y > H + 80) { slicedHalves.splice(i, 1); continue; }

          ctx.save();
          ctx.translate(sh.x, sh.y);
          ctx.rotate(sh.rot);
          ctx.globalAlpha = Math.min(1, sh.life * 1.4);
          ctx.beginPath();
          if (sh.halfSign < 0) ctx.rect(-sh.radius * 1.5, -sh.radius * 1.5, sh.radius * 3, sh.radius * 1.5);
          else ctx.rect(-sh.radius * 1.5, 0, sh.radius * 3, sh.radius * 1.5);
          ctx.clip();
          ctx.font = `${Math.round(sh.radius * 1.85)}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(sh.emoji, 0, 0);
          ctx.restore();
        }

        // 4. Update & gambar buah & bom utuh yang meluncur
        const pulse = 0.5 + 0.5 * Math.sin(performance.now() * 0.02);
        for (let i = targets.length - 1; i >= 0; i--) {
          const tObj = targets[i];
          if (tObj.sliced) { targets.splice(i, 1); continue; }
          tObj.x += tObj.vx;
          tObj.y += tObj.vy;
          tObj.vy += tObj.g;
          tObj.rot += tObj.vRot;

          // Pantulkan ringan dari tepi layar (atau batas tengah pada split 2P)
          const minBound = (isSplit2P && tObj.ownerSide === 2) ? W * 0.52 + tObj.radius : tObj.radius;
          const maxBound = (isSplit2P && tObj.ownerSide === 1) ? W * 0.48 - tObj.radius : W - tObj.radius;
          if (tObj.x < minBound) { tObj.x = minBound; tObj.vx = Math.abs(tObj.vx); }
          if (tObj.x > maxBound) { tObj.x = maxBound; tObj.vx = -Math.abs(tObj.vx); }

          if (tObj.y > H + 90 && tObj.vy > 0) {
            targets.splice(i, 1);
            continue;
          }

          ctx.save();
          ctx.translate(tObj.x, tObj.y);
          if (tObj.isBomb) {
            ctx.beginPath();
            ctx.arc(0, 0, tObj.radius + 5 + pulse * 5, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(239, 68, 68, ${0.24 + pulse * 0.25})`;
            ctx.fill();
            ctx.strokeStyle = '#ef4444';
            ctx.lineWidth = 2.5;
            ctx.stroke();
          } else if (tObj.isGold) {
            ctx.beginPath();
            ctx.arc(0, 0, tObj.radius + 6 + pulse * 4, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(250, 204, 21, ${0.26 + pulse * 0.22})`;
            ctx.fill();
          }
          ctx.rotate(tObj.rot);
          ctx.font = `${Math.round(tObj.radius * 1.85)}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.shadowColor = tObj.isBomb ? '#ef4444' : (tObj.isGold ? '#facc15' : 'rgba(15,23,42,0.45)');
          ctx.shadowBlur = tObj.isGold || tObj.isBomb ? 14 : 6;
          ctx.fillText(tObj.emoji, 0, 0);
          ctx.restore();
        }

        // 5. Gambar jejak katana menyala
        for (let i = slashTrails.length - 1; i >= 0; i--) {
          const sl = slashTrails[i];
          sl.life -= 0.085;
          if (sl.life <= 0) { slashTrails.splice(i, 1); continue; }
          ctx.save();
          ctx.strokeStyle = sl.color;
          ctx.lineWidth = 9 * sl.life;
          ctx.lineCap = 'round';
          ctx.shadowColor = sl.color;
          ctx.shadowBlur = 14;
          ctx.globalAlpha = sl.life;
          ctx.beginPath();
          ctx.moveTo(sl.x1, sl.y1);
          ctx.lineTo(sl.x2, sl.y2);
          ctx.stroke();

          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 3.2 * sl.life;
          ctx.beginPath();
          ctx.moveTo(sl.x1, sl.y1);
          ctx.lineTo(sl.x2, sl.y2);
          ctx.stroke();
          ctx.restore();
        }

        // 6. Animasi karakter 3D di latar belakang
        p1Anim *= 0.84;
        p2Anim *= 0.84;
        p1.mesh.position.set(p1Stand.x + p1Anim * 0.72, p1Stand.y + Math.abs(p1Anim) * 0.30, p1Stand.z);
        p2.mesh.position.set(p2Stand.x - p2Anim * 0.72, p2Stand.y + Math.abs(p2Anim) * 0.30, p2Stand.z);
        p1.mesh.rotation.z = -p1Anim * 0.24;
        p2.mesh.rotation.z =  p2Anim * 0.24;
      }

      updateBattleBars();
      if (timerEl) timerEl.textContent = String(timeLeft);
      sfx.playChargeUp();
      renderBattleFrame();

      function finishBattle(p1Won) {
        if (finished) return;
        finished = true;
        if (spawnerInterval) clearInterval(spawnerInterval);
        clearInterval(aiInterval);
        clearInterval(countdownInterval);
        if (rafId) cancelAnimationFrame(rafId);

        swipeZone.removeEventListener('pointerdown', onPointerDown);
        swipeZone.removeEventListener('pointermove', onPointerMove);
        swipeZone.removeEventListener('pointerup', onPointerUp);
        swipeZone.removeEventListener('pointercancel', onPointerUp);

        const winner = p1Won ? p1 : p2;
        const loser = p1Won ? p2 : p1;
        if (promptEl) {
          promptEl.textContent = `🏆 ${winner.name} MENANG! (KUASAI KOTAK!) • ${loser.name} MUNDUR (-1)`;
        }
        sfx.playBonusSix();

        setTimeout(() => {
          modal.classList.add('hidden');
          isBattleVSActive = false;
          p1.mesh.position.copy(p1OrigPos); p1.mesh.rotation.set(0, 0, 0); p1.mesh.scale.setScalar(p1Scale);
          p2.mesh.position.copy(p2OrigPos); p2.mesh.rotation.set(0, 0, 0); p2.mesh.scale.setScalar(p2Scale);
          resolve(p1Won);
        }, 1150);
      }
    });
  };
})();

// =========================================================================
// MEGA UPGRADE GABUNGAN (TAHAP 1 - 5):
// 1. SUASANA SIANG/SENJA/MALAM + GIMMICK ARENA
// 2. SKIN WARNA 3D + EFEK KHAS KARAKTER
// 3. 15 KARAKTER 3D BARU (MECHA/TRANSFORMERS, BOBOIBOY, DINO/KAIJU)
// 4. 3 ARENA 3D BARU (TREK HOT WHEELS, PULAU BAJAK LAUT, NUSANTARA)
// 5. SKILL PASIF KARAKTER (ON/OFF DI TAB PEMAIN)
// =========================================================================
(function applyAllStagesMegaUpgrade() {
  if (window.__UT3D_MEGA_UPGRADE_LOADED) return;
  window.__UT3D_MEGA_UPGRADE_LOADED = true;

  // =======================================================================
  // A. REGISTRASI 15 KARAKTER 3D BARU (MECHA, BOBOIBOY, DINO/KAIJU)
  // =======================================================================
  const NEW_PACK_CHARS = [
    // --- PACK 1: MECHA / TRANSFORMERS (Mobil -> Evolusi Robot!) ---
    {
      id: 'tf_optimus', emoji: '🚛', label: 'Prime Truck', defaultName: 'Optimus',
      evoLabel: 'Robot Prime Energon', bg: 'bg-red-600', cardClass: 'bg-red-50 border-red-200',
      turnBorder: 'border-red-500', primaryColor: 0xdc2626, accentColor: 0x2563eb, visorColor: 0x38bdf8,
      vehicleType: 'truck', isTransformer: true
    },
    {
      id: 'tf_bumblebee', emoji: '🐝', label: 'Bee Camaro', defaultName: 'Bumblebee',
      evoLabel: 'Robot Scout Plasma', bg: 'bg-amber-400', cardClass: 'bg-amber-50 border-amber-200',
      turnBorder: 'border-amber-400', primaryColor: 0xfacc15, accentColor: 0x1e293b, visorColor: 0x38bdf8,
      vehicleType: 'sport', isTransformer: true
    },
    {
      id: 'tf_megatron', emoji: '🛸', label: 'Mega Tank', defaultName: 'Megatron',
      evoLabel: 'Robot Panglima Fusion', bg: 'bg-slate-600', cardClass: 'bg-slate-100 border-slate-300',
      turnBorder: 'border-slate-500', primaryColor: 0x94a3b8, accentColor: 0x7e22ce, visorColor: 0xef4444,
      vehicleType: 'tank', isTransformer: true
    },
    {
      id: 'tf_drift', emoji: '🏎️', label: 'Drift GT', defaultName: 'Drift',
      evoLabel: 'Robot Samurai Kembar', bg: 'bg-blue-600', cardClass: 'bg-blue-50 border-blue-200',
      turnBorder: 'border-blue-500', primaryColor: 0x1d4ed8, accentColor: 0x0f172a, visorColor: 0x22d3ee,
      vehicleType: 'sport', isTransformer: true
    },
    {
      id: 'tf_grimlock', emoji: '🦾', label: 'Grim Baja', defaultName: 'Grimlock',
      evoLabel: 'Mecha Rex Api', bg: 'bg-yellow-600', cardClass: 'bg-yellow-50 border-yellow-300',
      turnBorder: 'border-yellow-500', primaryColor: 0xd97706, accentColor: 0x475569, visorColor: 0xf97316,
      vehicleType: 'tank', isTransformer: true
    },

    // --- PACK 2: BOBOIBOY 5 ELEMEN (Evolusi Kuasa Tahap 2!) ---
    {
      id: 'bbb_halilintar', emoji: '⚡', label: 'BoBoiBoy Petir', defaultName: 'Halilintar',
      evoLabel: 'BoBoiBoy Halilintar', bg: 'bg-rose-600', cardClass: 'bg-rose-50 border-rose-200',
      turnBorder: 'border-rose-500', primaryColor: 0xfacc15, evoColor: 0xdc2626, accentColor: 0x1e293b,
      elemColor: 0xef4444, elemType: 'lightning', isBoboiboy: true
    },
    {
      id: 'bbb_gempa', emoji: '🪨', label: 'BoBoiBoy Tanah', defaultName: 'Gempa',
      evoLabel: 'BoBoiBoy Gempa Golem', bg: 'bg-amber-700', cardClass: 'bg-amber-50 border-amber-300',
      turnBorder: 'border-amber-600', primaryColor: 0xb45309, evoColor: 0xd97706, accentColor: 0x292524,
      elemColor: 0xf59e0b, elemType: 'earth', isBoboiboy: true
    },
    {
      id: 'bbb_taufan', emoji: '🌪️', label: 'BoBoiBoy Angin', defaultName: 'Taufan',
      evoLabel: 'BoBoiBoy Taufan Hover', bg: 'bg-sky-500', cardClass: 'bg-sky-50 border-sky-200',
      turnBorder: 'border-sky-400', primaryColor: 0x38bdf8, evoColor: 0x0284c7, accentColor: 0x1e3a8a,
      elemColor: 0x38bdf8, elemType: 'wind', isBoboiboy: true
    },
    {
      id: 'bbb_blaze', emoji: '🔥', label: 'BoBoiBoy Api', defaultName: 'Blaze',
      evoLabel: 'BoBoiBoy Blaze Cakram', bg: 'bg-orange-500', cardClass: 'bg-orange-50 border-orange-200',
      turnBorder: 'border-orange-500', primaryColor: 0xf97316, evoColor: 0xea580c, accentColor: 0x450a0a,
      elemColor: 0xf97316, elemType: 'fire', isBoboiboy: true
    },
    {
      id: 'bbb_ais', emoji: '❄️', label: 'BoBoiBoy Air', defaultName: 'Ais',
      evoLabel: 'BoBoiBoy Ais Meriam', bg: 'bg-cyan-500', cardClass: 'bg-cyan-50 border-cyan-200',
      turnBorder: 'border-cyan-400', primaryColor: 0x22d3ee, evoColor: 0x06b6d4, accentColor: 0x1e3a8a,
      elemColor: 0x67e8f9, elemType: 'ice', isBoboiboy: true
    },

    // --- PACK 3: DINOSAURUS & KAIJU ---
    {
      id: 'dino_trex', emoji: '🦖', label: 'T-Rex Raja', defaultName: 'T-Rex',
      evoLabel: 'Cyber T-Rex Armor', bg: 'bg-emerald-600', cardClass: 'bg-emerald-50 border-emerald-200',
      turnBorder: 'border-emerald-500', primaryColor: 0x15803d, bellyColor: 0xbef264, accentColor: 0xfacc15,
      dinoKind: 'trex', isDino: true
    },
    {
      id: 'dino_godzilla', emoji: '🦎', label: 'Kaiju Zilla', defaultName: 'Godzilla',
      evoLabel: 'Burning Atomic Zilla', bg: 'bg-indigo-800', cardClass: 'bg-indigo-50 border-indigo-300',
      turnBorder: 'border-indigo-600', primaryColor: 0x334155, bellyColor: 0x475569, accentColor: 0x38bdf8,
      dinoKind: 'godzilla', isDino: true
    },
    {
      id: 'dino_tricera', emoji: '🦕', label: 'Triceratops', defaultName: 'Tricera',
      evoLabel: 'Tricera Tanduk Emas', bg: 'bg-orange-600', cardClass: 'bg-orange-50 border-orange-200',
      turnBorder: 'border-orange-500', primaryColor: 0xc2410c, bellyColor: 0xfed7aa, accentColor: 0xfef08a,
      dinoKind: 'tricera', isDino: true
    },
    {
      id: 'dino_raptor', emoji: '🐊', label: 'Blue Raptor', defaultName: 'Raptor',
      evoLabel: 'Alpha Neon Raptor', bg: 'bg-teal-600', cardClass: 'bg-teal-50 border-teal-200',
      turnBorder: 'border-teal-500', primaryColor: 0x0f766e, bellyColor: 0x99f6e4, accentColor: 0x38bdf8,
      dinoKind: 'raptor', isDino: true
    },
    {
      id: 'dino_kong', emoji: '🦍', label: 'King Kong', defaultName: 'Kong',
      evoLabel: 'Kong Kapak Petir', bg: 'bg-stone-700', cardClass: 'bg-stone-100 border-stone-300',
      turnBorder: 'border-stone-600', primaryColor: 0x44403c, bellyColor: 0x78716c, accentColor: 0x38bdf8,
      dinoKind: 'kong', isDino: true
    }
  ];

  const PACK_OFFSETS = { tf: -1, bbb: -1, dino: -1 };
  if (Array.isArray(CHARACTERS)) {
    const existingIds = new Set(CHARACTERS.map(c => c.id));
    NEW_PACK_CHARS.forEach(ch => {
      if (!existingIds.has(ch.id)) {
        CHARACTERS.push(ch);
        if (typeof DEFAULT_NAMES_SET !== 'undefined' && DEFAULT_NAMES_SET && DEFAULT_NAMES_SET.add) {
          DEFAULT_NAMES_SET.add(ch.defaultName);
        }
      }
    });
    PACK_OFFSETS.tf = CHARACTERS.findIndex(c => c.id === 'tf_optimus');
    PACK_OFFSETS.bbb = CHARACTERS.findIndex(c => c.id === 'bbb_halilintar');
    PACK_OFFSETS.dino = CHARACTERS.findIndex(c => c.id === 'dino_trex');
  }

  // =======================================================================
  // B. REGISTRASI 3 ARENA 3D BARU (HOT WHEELS, BAJAK LAUT, NUSANTARA)
  // =======================================================================
  if (typeof THEMES !== 'undefined' && Array.isArray(THEME_ORDER)) {
    const baseTpl = THEMES.balap || THEMES.kota || Object.values(THEMES)[0] || {};
    const NEW_ARENAS = [
      {
        id: 'hotwheels_track',
        name: 'Trek Hot Wheels',
        icon: '🔥',
        desc: 'Sirkuit trek oranye melayang dengan Looping 360° & gerbang turbo!',
        cardBg: 'from-orange-500 via-amber-500 to-blue-600',
        tags: ['🔥 Looping 360°', '🏎️ Stunt Track'],
        sky: 0x38bdf8,
        fog: 0x7dd3fc,
        ground: 0x1e3a8a,
        groundColor: 0x1e3a8a,
        boardBg: 0x0f172a,
        tileColors: [0xf97316, 0x2563eb, 0xfacc15, 0x0ea5e9]
      },
      {
        id: 'bajak_laut',
        name: 'Pulau Bajak Laut',
        icon: '🏴‍☠️',
        desc: 'Tembakan Meriam kapal, harta karun emas & tentakel Kraken laut!',
        cardBg: 'from-cyan-600 via-teal-600 to-amber-600',
        tags: ['💣 Meriam Kapal', '🐙 Kraken'],
        sky: 0x0ea5e9,
        fog: 0xbae6fd,
        ground: 0x0284c7,
        groundColor: 0x0284c7,
        boardBg: 0x92400e,
        tileColors: [0xfde68a, 0x38bdf8, 0xfbbf24, 0x0d9488]
      },
      {
        id: 'nusantara',
        name: 'Arena Nusantara',
        icon: '🏛️',
        desc: 'Nuansa Candi megah, gapura Merah-Putih & lampion terbang bercahaya!',
        cardBg: 'from-red-600 via-amber-500 to-emerald-600',
        tags: ['🏛️ Candi & Gapura', '🏮 Lampion'],
        sky: 0x60a5fa,
        fog: 0xfef3c7,
        ground: 0x15803d,
        groundColor: 0x15803d,
        boardBg: 0x78350f,
        tileColors: [0xef4444, 0xffffff, 0xf59e0b, 0x16a34a]
      }
    ];

    NEW_ARENAS.forEach(ar => {
      if (!THEMES[ar.id]) {
        THEMES[ar.id] = Object.assign({}, baseTpl, ar);
      }
      if (!THEME_ORDER.includes(ar.id)) {
        THEME_ORDER.push(ar.id);
      }
    });
  }

  // =======================================================================
  // C. SKIN WARNA CEPAT (7 WARNA) + MODEL 3D UNTUK 15 KARAKTER BARU
  // =======================================================================
  const SKIN_SWATCHES = [
    { hex: null,      label: 'Asli',  css: 'conic-gradient(#ef4444,#f59e0b,#22c55e,#3b82f6,#a855f7,#ef4444)' },
    { hex: 0xef4444,  label: 'Merah', css: '#ef4444' },
    { hex: 0x0ea5e9,  label: 'Biru',  css: '#0ea5e9' },
    { hex: 0xeab308,  label: 'Emas',  css: '#eab308' },
    { hex: 0x22c55e,  label: 'Hijau', css: '#22c55e' },
    { hex: 0x9333ea,  label: 'Ungu',  css: '#9333ea' },
    { hex: 0x1e293b,  label: 'Hitam', css: '#1e293b' }
  ];

  function getMabarSkinHex() {
    try {
      const v = localStorage.getItem('ut3d_mabar_skin');
      return v ? Number(v) : null;
    } catch (e) { return null; }
  }
  function setMabarSkinHex(hex) {
    try {
      if (hex === null || hex === undefined) localStorage.removeItem('ut3d_mabar_skin');
      else localStorage.setItem('ut3d_mabar_skin', String(hex));
    } catch (e) {}
  }

  function applySkinToMesh(mesh, skinHex) {
    if (!mesh || skinHex === null || skinHex === undefined) return;
    const targetCol = new THREE.Color(skinHex);
    const tagged = [];
    mesh.traverse(o => { if (o.isMesh && o.userData && o.userData.skinPart) tagged.push(o); });

    if (tagged.length > 0) {
      tagged.forEach(o => {
        if (!o.material || !o.material.color) return;
        o.material = o.material.clone();
        o.material.color.copy(targetCol);
        o.material.needsUpdate = true;
      });
      return;
    }

    // Untuk karakter lama: cari warna utama tubuh (hindari mata, ban hitam, putih & warna kulit)
    const hsl = {};
    mesh.traverse(o => {
      if (!o.isMesh || !o.material || !o.material.color || o.material.transparent) return;
      if (o.geometry && (o.geometry.type === 'RingGeometry' || o.geometry.type === 'CircleGeometry')) return;
      o.material.color.getHSL(hsl);
      const isNeutral = hsl.s < 0.22 || hsl.l < 0.14 || hsl.l > 0.88;
      const isSkinTone = hsl.h > 0.04 && hsl.h < 0.11 && hsl.l > 0.62 && hsl.s < 0.65;
      if (!isNeutral && !isSkinTone) {
        o.material = o.material.clone();
        o.material.color.lerp(targetCol, 0.86);
        o.material.needsUpdate = true;
      }
    });
  }

  function makeDizzyRingHelper(yPos = 1.48) {
    const ring = new THREE.Group();
    const starMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    const starGeo = new THREE.OctahedronGeometry(0.08, 0);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const s = new THREE.Mesh(starGeo, starMat);
      s.position.set(Math.cos(a) * 0.34, 0, Math.sin(a) * 0.34);
      ring.add(s);
    }
    ring.position.y = yPos;
    ring.visible = false;
    return ring;
  }

  function buildTransformerMesh(char, isEvolved, envMap) {
    const g = new THREE.Group();
    const pMat = new THREE.MeshStandardMaterial({ color: char.primaryColor, roughness: 0.24, metalness: 0.45, envMap });
    const aMat = new THREE.MeshStandardMaterial({ color: char.accentColor, roughness: 0.35, metalness: 0.35, envMap });
    const metalMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.25, metalness: 0.7, envMap });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7 });
    const glowMat = new THREE.MeshStandardMaterial({ color: char.visorColor, emissive: char.visorColor, emissiveIntensity: 0.85, roughness: 0.1 });

    if (!isEvolved) {
      // BENTUK AWAL: KENDARAAN (TRUK / SUPERCAR / TANK)
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.26, 0.96), pMat);
      body.position.set(0, 0.24, 0);
      body.userData.skinPart = true;
      g.add(body);

      if (char.vehicleType === 'truck') {
        const cab = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.34, 0.44), pMat);
        cab.position.set(0, 0.50, 0.16);
        cab.userData.skinPart = true;
        const wind = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.16, 0.04), glowMat);
        wind.position.set(0, 0.54, 0.38);
        const trailer = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.14, 0.38), aMat);
        trailer.position.set(0, 0.40, -0.26);
        [-0.29, 0.29].forEach(px => {
          const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.42, 8), metalMat);
          pipe.position.set(px, 0.56, -0.02);
          g.add(pipe);
        });
        g.add(cab, wind, trailer);
      } else if (char.vehicleType === 'tank') {
        const turret = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.24, 0.48), pMat);
        turret.position.set(0, 0.46, -0.02);
        turret.userData.skinPart = true;
        const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.62, 10), aMat);
        barrel.rotation.x = Math.PI / 2;
        barrel.position.set(0, 0.48, 0.42);
        const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.08, 10), glowMat);
        tip.rotation.x = Math.PI / 2;
        tip.position.set(0, 0.48, 0.72);
        g.add(turret, barrel, tip);
      } else {
        const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.20, 0.48), aMat);
        cabin.position.set(0, 0.43, -0.04);
        const wind = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.14, 0.18), glowMat);
        wind.position.set(0, 0.44, 0.14);
        wind.rotation.x = -0.35;
        const spoiler = new THREE.Mesh(new THREE.BoxGeometry(0.60, 0.05, 0.14), aMat);
        spoiler.position.set(0, 0.48, -0.42);
        g.add(cabin, wind, spoiler);
      }

      // 4 Roda + Lampu depan
      const wGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.12, 14);
      wGeo.rotateZ(Math.PI / 2);
      [[-0.32, 0.28], [0.32, 0.28], [-0.32, -0.28], [0.32, -0.28]].forEach(([wx, wz]) => {
        const w = new THREE.Mesh(wGeo, darkMat);
        w.position.set(wx, 0.15, wz);
        g.add(w);
      });
      [-0.20, 0.20].forEach(lx => {
        const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 0.04), glowMat);
        lamp.position.set(lx, 0.25, 0.49);
        g.add(lamp);
      });
    } else {
      // BENTUK EVOLUSI: TRANSFORMASI JADI ROBOT MECHA RAKSASA!
      const legL = new THREE.Group(); legL.position.set(-0.16, 0.48, 0);
      const legR = new THREE.Group(); legR.position.set( 0.16, 0.48, 0);
      [legL, legR].forEach(lg => {
        const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 0.20), metalMat);
        thigh.position.y = -0.10;
        const shin = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.24), aMat);
        shin.position.y = -0.32;
        const foot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.10, 0.34), pMat);
        foot.position.set(0, -0.44, 0.05);
        foot.userData.skinPart = true;
        lg.add(thigh, shin, foot);
      });
      g.add(legL, legR);

      const waist = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.16, 0.28), metalMat);
      waist.position.y = 0.56;
      const chest = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.40, 0.36), pMat);
      chest.position.y = 0.84;
      chest.userData.skinPart = true;
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), glowMat);
      core.position.set(0, 0.85, 0.19);
      const pack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.32, 0.18), aMat);
      pack.position.set(0, 0.86, -0.24);
      g.add(waist, chest, core, pack);

      // Bahu + Lengan + Pedang Energon
      const armL = new THREE.Group(); armL.position.set(-0.38, 0.94, 0);
      const armR = new THREE.Group(); armR.position.set( 0.38, 0.94, 0);
      [armL, armR].forEach((ar, idx) => {
        const pauldron = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.26), pMat);
        pauldron.userData.skinPart = true;
        const forearm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.34, 0.18), metalMat);
        forearm.position.y = -0.24;
        ar.add(pauldron, forearm);
        if (idx === 1) {
          const blade = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.56), glowMat);
          blade.position.set(0, -0.36, 0.26);
          ar.add(blade);
        }
      });
      g.add(armL, armR);

      // Kepala Helm Mecha + Visor Menyala + Antena
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.30, 0.30), aMat);
      head.position.y = 1.20;
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.04), glowMat);
      visor.position.set(0, 1.22, 0.15);
      const crest = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.26), pMat);
      crest.position.set(0, 1.37, 0);
      crest.userData.skinPart = true;
      [-0.17, 0.17].forEach(ax => {
        const ant = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.20, 0.06), metalMat);
        ant.position.set(ax, 1.32, 0);
        g.add(ant);
      });
      g.add(head, visor, crest);

      g.userData.armL = armL; g.userData.armR = armR;
      g.userData.legL = legL; g.userData.legR = legR;
    }

    if (typeof addPedestal === 'function') addPedestal(g, char.primaryColor, 0.46);
    const dizzy = makeDizzyRingHelper(isEvolved ? 1.58 : 0.92);
    g.add(dizzy); g.userData.dizzyRing = dizzy;
    return g;
  }

  function buildBoboiboyMesh(char, isEvolved, envMap) {
    const g = new THREE.Group();
    const mainCol = isEvolved ? char.evoColor : char.primaryColor;
    const pMat = new THREE.MeshStandardMaterial({ color: mainCol, roughness: 0.32, metalness: 0.15, envMap });
    const aMat = new THREE.MeshStandardMaterial({ color: char.accentColor, roughness: 0.45, envMap });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xfde2c4, roughness: 0.5 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
    const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const elemMat = new THREE.MeshStandardMaterial({ color: char.elemColor, emissive: char.elemColor, emissiveIntensity: 0.75, roughness: 0.15 });

    // Kaki & Sepatu
    const legL = new THREE.Group(); legL.position.set(-0.12, 0.36, 0);
    const legR = new THREE.Group(); legR.position.set( 0.12, 0.36, 0);
    [legL, legR].forEach(lg => {
      const pant = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.24, 10), aMat);
      pant.position.y = -0.10;
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.10, 0.24), pMat);
      shoe.position.set(0, -0.26, 0.04);
      shoe.userData.skinPart = true;
      lg.add(pant, shoe);
    });
    g.add(legL, legR);

    // Jaket & Rompi Ikonik
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.23, 0.40, 14), pMat);
    torso.position.y = 0.58;
    torso.userData.skinPart = true;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.38, 0.42), aMat);
    stripe.position.y = 0.58;
    const badge = new THREE.Mesh(new THREE.OctahedronGeometry(0.07, 0), elemMat);
    badge.position.set(0, 0.62, 0.22);
    g.add(torso, stripe, badge);

    // Lengan + Senjata Kuasa Tahap 2 saat Evolusi
    const armL = new THREE.Group(); armL.position.set(-0.26, 0.70, 0);
    const armR = new THREE.Group(); armR.position.set( 0.26, 0.70, 0);
    [armL, armR].forEach((ar, idx) => {
      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.06, 0.26, 10), aMat);
      sleeve.position.y = -0.12;
      const glove = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), isEvolved ? elemMat : skinMat);
      glove.position.y = -0.26;
      ar.add(sleeve, glove);

      if (isEvolved) {
        if (char.elemType === 'lightning') {
          const sword = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.07, 0.52), elemMat);
          sword.position.set(0, -0.26, 0.26);
          ar.add(sword);
        } else if (char.elemType === 'earth') {
          const fist = new THREE.Mesh(new THREE.DodecahedronGeometry(0.14, 0), elemMat);
          fist.position.set(0, -0.28, 0.04);
          ar.add(fist);
        } else if (char.elemType === 'fire' && idx === 1) {
          const disc = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.035, 8, 18), elemMat);
          disc.position.set(0, -0.26, 0.16);
          ar.add(disc);
        } else if (char.elemType === 'ice' && idx === 1) {
          const cannon = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.34, 10), elemMat);
          cannon.rotation.x = Math.PI / 2;
          cannon.position.set(0, -0.25, 0.18);
          ar.add(cannon);
        }
      }
    });
    g.add(armL, armR);

    // Taufan Evolusi dapat Hoverboard Angin di bawah kaki!
    if (isEvolved && char.elemType === 'wind') {
      const board = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.06, 0.82), elemMat);
      board.position.set(0, 0.07, 0.04);
      g.add(board);
    }

    // Kepala Chibi + Mata + Topi Miring Khas BoBoiBoy
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 18, 18), skinMat);
    head.position.y = 1.00;
    [-0.09, 0.09].forEach(ex => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 10), eyeMat);
      eye.position.set(ex, 1.00, 0.23);
      const glint = new THREE.Mesh(new THREE.SphereGeometry(0.016, 6, 6), whiteMat);
      glint.position.set(ex + 0.015, 1.018, 0.268);
      g.add(eye, glint);
    });

    const capGroup = new THREE.Group();
    capGroup.position.set(0, 1.08, 0);
    capGroup.rotation.z = -0.14;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), pMat);
    dome.userData.skinPart = true;
    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.045, 0.24), aMat);
    brim.position.set(0.09, 0.02, 0.22);
    brim.rotation.y = 0.28;
    const emblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), elemMat);
    emblem.position.set(0, 0.15, 0.24);
    capGroup.add(dome, brim, emblem);
    g.add(head, capGroup);

    if (typeof addPedestal === 'function') addPedestal(g, mainCol, 0.42);
    const dizzy = makeDizzyRingHelper(1.48);
    g.add(dizzy); g.userData.dizzyRing = dizzy;
    g.userData.armL = armL; g.userData.armR = armR;
    g.userData.legL = legL; g.userData.legR = legR;
    return g;
  }

  function buildDinoMesh(char, isEvolved, envMap) {
    const g = new THREE.Group();
    const pMat = new THREE.MeshStandardMaterial({ color: char.primaryColor, roughness: 0.42, metalness: isEvolved ? 0.28 : 0.08, envMap });
    const bMat = new THREE.MeshStandardMaterial({ color: char.bellyColor, roughness: 0.55 });
    const accMat = new THREE.MeshStandardMaterial({
      color: isEvolved && char.dinoKind === 'godzilla' ? 0xf97316 : char.accentColor,
      emissive: isEvolved ? (char.dinoKind === 'godzilla' ? 0xf97316 : char.accentColor) : 0x000000,
      emissiveIntensity: isEvolved ? 0.65 : 0,
      roughness: 0.25
    });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const pupilMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 });

    const isKong = char.dinoKind === 'kong';
    const isTricera = char.dinoKind === 'tricera';

    // Kaki Belakang
    const legL = new THREE.Group(); legL.position.set(-0.18, 0.36, 0);
    const legR = new THREE.Group(); legR.position.set( 0.18, 0.36, 0);
    [legL, legR].forEach(lg => {
      const l = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.36, 0.22), pMat);
      l.position.y = -0.16; l.userData.skinPart = true;
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.10, 0.30), pMat);
      foot.position.set(0, -0.31, 0.06); foot.userData.skinPart = true;
      lg.add(l, foot);
    });
    g.add(legL, legR);

    // Tubuh + Perut
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.50, isKong ? 0.56 : 0.48, isTricera ? 0.72 : 0.50), pMat);
    body.position.set(0, 0.60, 0);
    body.userData.skinPart = true;
    const belly = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.38, 0.12), bMat);
    belly.position.set(0, 0.58, isTricera ? 0.32 : 0.22);
    g.add(body, belly);

    // Ekor (kecuali Kong)
    if (!isKong) {
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.68, 10), pMat);
      tail.rotation.x = -Math.PI * 0.42;
      tail.position.set(0, 0.46, -0.46);
      tail.userData.skinPart = true;
      g.add(tail);
    }

    // Sirip punggung Godzilla / Duri punggung Dino
    if (char.dinoKind === 'godzilla' || isEvolved) {
      for (let i = 0; i < 4; i++) {
        const fin = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22 - i * 0.02, 5), accMat);
        fin.rotation.x = -0.5;
        fin.position.set(0, 0.92 - i * 0.15, -0.24 - i * 0.12);
        g.add(fin);
      }
    }

    // Lengan
    const armL = new THREE.Group(); armL.position.set(-0.30, 0.72, 0.10);
    const armR = new THREE.Group(); armR.position.set( 0.30, 0.72, 0.10);
    [armL, armR].forEach((ar, idx) => {
      const aLen = isKong ? 0.44 : 0.22;
      const aMesh = new THREE.Mesh(new THREE.BoxGeometry(isKong ? 0.18 : 0.11, aLen, isKong ? 0.18 : 0.14), pMat);
      aMesh.position.set(0, -aLen * 0.45, 0.06);
      aMesh.userData.skinPart = true;
      ar.add(aMesh);

      if (isKong && isEvolved && idx === 1) {
        // Kapak Petir Kong!
        const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.62, 8), bMat);
        handle.rotation.x = Math.PI / 2;
        handle.position.set(0, -0.34, 0.24);
        const axeHead = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.22), accMat);
        axeHead.position.set(0, -0.34, 0.50);
        ar.add(handle, axeHead);
      }
    });
    g.add(armL, armR);

    // Kepala & Moncong
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.34, isKong ? 0.34 : 0.54), pMat);
    head.position.set(0, isTricera ? 0.86 : 1.04, isTricera ? 0.32 : 0.14);
    head.userData.skinPart = true;
    g.add(head);

    [-0.14, 0.14].forEach(ex => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), eyeMat);
      eye.position.set(ex, head.position.y + 0.06, head.position.z + (isKong ? 0.16 : 0.16));
      const pup = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 6), pupilMat);
      pup.position.set(ex, head.position.y + 0.06, eye.position.z + 0.04);
      g.add(eye, pup);
    });

    if (isTricera) {
      // Perisai Kepala & 3 Tanduk Triceratops
      const frill = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.08, 12), pMat);
      frill.rotation.x = Math.PI / 2.4;
      frill.position.set(0, 1.02, 0.14);
      frill.userData.skinPart = true;
      const hornMat = isEvolved ? accMat : whiteMat;
      [[-0.14, 1.02, 0.50], [0.14, 1.02, 0.50], [0, 0.90, 0.62]].forEach(([hx, hy, hz]) => {
        const h = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.28, 8), hornMat);
        h.rotation.x = Math.PI / 2.2;
        h.position.set(hx, hy, hz);
        g.add(h);
      });
      g.add(frill);
    } else if (!isKong) {
      // Gigi Taring Dino
      [-0.12, 0, 0.12].forEach(tx => {
        const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.09, 6), whiteMat);
        tooth.rotation.x = Math.PI;
        tooth.position.set(tx, head.position.y - 0.16, head.position.z + 0.24);
        g.add(tooth);
      });
      if (isEvolved) {
        const visor = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.08, 0.16), accMat);
        visor.position.set(0, head.position.y + 0.06, head.position.z + 0.14);
        g.add(visor);
      }
    }

    if (typeof addPedestal === 'function') addPedestal(g, char.primaryColor, 0.46);
    const dizzy = makeDizzyRingHelper(1.44);
    g.add(dizzy); g.userData.dizzyRing = dizzy;
    g.userData.armL = armL; g.userData.armR = armR;
    g.userData.legL = legL; g.userData.legR = legR;
    return g;
  }

  // Bungkus createCuteCharacterMesh untuk support 15 karakter baru + skin warna
  if (typeof createCuteCharacterMesh === 'function') {
    const _origCreateChar = createCuteCharacterMesh;
    createCuteCharacterMesh = function (char, isEvolved = false, envMap = null) {
      let mesh;
      if (char && char.isTransformer) mesh = buildTransformerMesh(char, isEvolved, envMap);
      else if (char && char.isBoboiboy) mesh = buildBoboiboyMesh(char, isEvolved, envMap);
      else if (char && char.isDino) mesh = buildDinoMesh(char, isEvolved, envMap);
      else mesh = _origCreateChar(char, isEvolved, envMap);

      if (char && char._overrideSkinHex !== undefined && char._overrideSkinHex !== null) {
        applySkinToMesh(mesh, char._overrideSkinHex);
      }
      return mesh;
    };
  }

  // Tambah 3 Tab Kategori Baru di Picker 3D
  if (typeof getCharCategories === 'function') {
    const _origGetCats = getCharCategories;
    getCharCategories = function () {
      const list = _origGetCats();
      const extra = [];
      if (PACK_OFFSETS.tf >= 0) extra.push({ id: 'mecha', label: '🤖 Mecha', start: PACK_OFFSETS.tf, end: PACK_OFFSETS.tf + 4 });
      if (PACK_OFFSETS.bbb >= 0) extra.push({ id: 'boboiboy', label: '⚡ BoBoiBoy', start: PACK_OFFSETS.bbb, end: PACK_OFFSETS.bbb + 4 });
      if (PACK_OFFSETS.dino >= 0) extra.push({ id: 'dino', label: '🦖 Dino/Kaiju', start: PACK_OFFSETS.dino, end: PACK_OFFSETS.dino + 4 });
      return [...extra, ...list];
    };
  }

  // Deskripsi Skill & Jurus Duel untuk 15 Karakter Baru
  if (typeof getCharSkillDesc === 'function') {
    const _origDesc = getCharSkillDesc;
    getCharSkillDesc = function (char) {
      if (char.isTransformer) return '🤖 Awal: Kendaraan • Evolusi: ROBOT MECHA RAKSASA! • Pasif: Turbo Tangga +2!';
      if (char.isBoboiboy) return `⚡ Kuasa Elemental (${char.evoLabel}) • Pasif: Fokus Duel & Asap Anti-Mundur!`;
      if (char.isDino) return `🦖 Raungan Kaiju (${char.evoLabel}) • Pasif: Perisai Ular 1x per game!`;
      return _origDesc(char);
    };
  }

  if (typeof getDuelProfile === 'function') {
    const _origDuel = getDuelProfile;
    getDuelProfile = function (char) {
      if (char.isTransformer) return { type: 'beam', name: 'ENERGON CANNON BLAST!! 🤖', color: char.visorColor || 0x38bdf8, grad: 'from-blue-600 via-red-500 to-cyan-400', shake: 0.36 };
      if (char.isBoboiboy) {
        const m = {
          lightning: { type: 'lightning', name: 'PEDANG HALILINTAR!! ⚡', grad: 'from-red-600 via-yellow-400 to-rose-600' },
          earth:     { type: 'smash',     name: 'HANTAMAN GOLEM GEMPA!! 🪨', grad: 'from-amber-700 via-yellow-500 to-stone-700' },
          wind:      { type: 'beam',      name: 'PUTING BELIUNG TAUFAN!! 🌪️', grad: 'from-sky-500 via-cyan-400 to-blue-600' },
          fire:      { type: 'fire',      name: 'CAKRAM API BLAZE!! 🔥', grad: 'from-orange-600 via-red-500 to-yellow-400' },
          ice:       { type: 'ice',       name: 'MERIAM PEMBEKU AIS!! ❄️', grad: 'from-cyan-400 via-sky-500 to-indigo-600' }
        }[char.elemType] || { type: 'lightning', name: 'KUASA ELEMENTAL!! ⚡', grad: 'from-amber-500 to-sky-500' };
        return { ...m, color: char.elemColor || 0x38bdf8, shake: 0.34 };
      }
      if (char.isDino) {
        if (char.dinoKind === 'godzilla') return { type: 'beam', name: 'ATOMIC BREATH!! 🦎', color: 0x38bdf8, grad: 'from-indigo-700 via-cyan-500 to-blue-400', shake: 0.40 };
        if (char.dinoKind === 'kong') return { type: 'smash', name: 'KAPAK PETIR KONG!! 🦍', color: 0x38bdf8, grad: 'from-stone-700 via-sky-500 to-amber-500', shake: 0.40 };
        return { type: 'smash', name: 'RAUNGAN JURASSIC SMASH!! 🦖', color: char.primaryColor || 0x22c55e, grad: 'from-emerald-600 via-lime-500 to-amber-500', shake: 0.38 };
      }
      return _origDuel(char);
    };
  }

  // UI Pilihan Warna / Skin Cepat di Panggung 3D Picker
  function getCurrentPickerSkin() {
    if (window.isPickingMabarChar) return getMabarSkinHex();
    const cfg = setupPlayersConfig[pickerPlayerIdx];
    return cfg && cfg.skinHex !== undefined ? cfg.skinHex : null;
  }
  function setCurrentPickerSkin(hex) {
    if (window.isPickingMabarChar) {
      setMabarSkinHex(hex);
    } else if (setupPlayersConfig[pickerPlayerIdx]) {
      setupPlayersConfig[pickerPlayerIdx].skinHex = hex;
    }
    if (typeof updateCharPickerDisplay === 'function') updateCharPickerDisplay();
  }

  function renderSkinSwatchesUI() {
    const canvas = document.getElementById('char-preview-canvas');
    if (!canvas || !canvas.parentElement) return;
    let bar = document.getElementById('ut-skin-swatch-bar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'ut-skin-swatch-bar';
      bar.className = 'mt-1.5 flex items-center justify-center gap-1.5 flex-wrap';
      canvas.parentElement.insertAdjacentElement('afterend', bar);
    }
    const activeHex = getCurrentPickerSkin();
    bar.innerHTML = '<span class="text-[10px] font-black text-indigo-900 mr-0.5">🎨 Warna:</span>';
    SKIN_SWATCHES.forEach(sw => {
      const isSel = activeHex === sw.hex;
      const b = document.createElement('button');
      b.type = 'button';
      b.title = `Skin ${sw.label}`;
      b.className = `btn-juicy w-6 h-6 rounded-full border-2 transition ${isSel ? 'border-indigo-950 ring-2 ring-amber-400 scale-115' : 'border-white shadow'}`;
      b.style.background = sw.css;
      b.onclick = () => {
        if (typeof sfx !== 'undefined') sfx.playClick();
        setCurrentPickerSkin(sw.hex);
      };
      bar.appendChild(b);
    });
  }

  if (typeof updateCharPickerDisplay === 'function') {
    const _origPickerForSkin = updateCharPickerDisplay;
    updateCharPickerDisplay = function () {
      const ch = CHARACTERS[pickerCharIdx];
      const skin = getCurrentPickerSkin();
      if (ch) ch._overrideSkinHex = skin;
      _origPickerForSkin();
      if (ch) delete ch._overrideSkinHex;
      renderSkinSwatchesUI();
    };
  }

  // =======================================================================
  // D. MODE SUASANA (SIANG / SENJA / MALAM NEON) + GIMMICK + DEKOR 3 ARENA BARU
  // =======================================================================
  const MOODS = {
    siang: { id: 'siang', icon: '☀️', label: 'Siang', btnClass: 'from-sky-400 to-blue-500 text-white' },
    senja: { id: 'senja', icon: '🌅', label: 'Senja', btnClass: 'from-orange-400 via-rose-500 to-purple-600 text-white' },
    malam: { id: 'malam', icon: '🌃', label: 'Malam Neon', btnClass: 'from-indigo-700 via-slate-800 to-cyan-700 text-white' }
  };
  const MOOD_ORDER = ['siang', 'senja', 'malam'];

  let currentMood = (() => {
    try {
      const s = localStorage.getItem('ut3d_arena_mood');
      return MOODS[s] ? s : 'siang';
    } catch (e) { return 'siang'; }
  })();

  let baseSkyColor = null;
  let baseFogState = null;
  let envExtrasGroup = null;
  let nightStars = null;
  let playerGlowLight = null;
  let gimmickTilesGroup = null;
  let giantBubbles = [];
  let meteors = [];
  let gimmickSpinners = [];
  let floatingLanterns = [];
  let krakenTentacles = [];
  let wavingFlags = [];

  function ensureEnvGroups() {
    if (typeof scene === 'undefined' || !scene) return false;
    if (!envExtrasGroup) {
      envExtrasGroup = new THREE.Group();
      envExtrasGroup.name = 'ut3d_mega_env';
      scene.add(envExtrasGroup);
    }
    if (!gimmickTilesGroup) {
      gimmickTilesGroup = new THREE.Group();
      gimmickTilesGroup.name = 'ut3d_mega_gimmicks';
      scene.add(gimmickTilesGroup);
    }
    if (!playerGlowLight) {
      playerGlowLight = new THREE.PointLight(0x38bdf8, 0, 11, 1.5);
      playerGlowLight.position.set(0, 3.2, 0);
      scene.add(playerGlowLight);
    }
    if (!nightStars) {
      const count = 180;
      const pos = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        const theta = Math.random() * Math.PI * 2;
        const rad = 26 + Math.random() * 18;
        pos[i * 3] = Math.cos(theta) * rad;
        pos[i * 3 + 1] = 10 + Math.random() * 20;
        pos[i * 3 + 2] = Math.sin(theta) * rad;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      nightStars = new THREE.Points(geo, new THREE.PointsMaterial({
        color: 0xe0f2fe, size: 0.42, transparent: true, opacity: 0.9, depthWrite: false
      }));
      nightStars.visible = false;
      envExtrasGroup.add(nightStars);
    }
    return true;
  }

  function snapshotBaseLighting() {
    if (typeof scene === 'undefined' || !scene) return;
    baseSkyColor = (scene.background && scene.background.isColor) ? scene.background.clone() : new THREE.Color(0x87ceeb);
    baseFogState = scene.fog ? {
      isExp: !!scene.fog.isFogExp2, color: scene.fog.color.clone(),
      near: scene.fog.near, far: scene.fog.far, density: scene.fog.density
    } : null;

    scene.traverse(obj => {
      if (!obj.isLight || obj === playerGlowLight) return;
      obj.userData._baseColor = obj.color.clone();
      obj.userData._baseIntensity = obj.intensity;
      if (obj.groundColor) obj.userData._baseGround = obj.groundColor.clone();
    });
  }

  function applyMoodLighting() {
    if (!ensureEnvGroups()) return;
    if (!baseSkyColor) snapshotBaseLighting();

    if (currentMood === 'siang') {
      if (baseSkyColor) scene.background = baseSkyColor.clone();
      if (scene.fog && baseFogState) {
        scene.fog.color.copy(baseFogState.color);
        if (baseFogState.isExp) scene.fog.density = baseFogState.density;
        else { scene.fog.near = baseFogState.near; scene.fog.far = baseFogState.far; }
      }
      scene.traverse(obj => {
        if (!obj.isLight || obj === playerGlowLight || !obj.userData._baseColor) return;
        obj.color.copy(obj.userData._baseColor);
        obj.intensity = obj.userData._baseIntensity;
        if (obj.groundColor && obj.userData._baseGround) obj.groundColor.copy(obj.userData._baseGround);
      });
      if (nightStars) nightStars.visible = false;
      if (playerGlowLight) playerGlowLight.intensity = 0;
      if (typeof renderer !== 'undefined' && renderer) renderer.toneMappingExposure = 1.00;
    } else if (currentMood === 'senja') {
      scene.background = new THREE.Color(0xea6a47);
      if (scene.fog) scene.fog.color.setHex(0xfb923c);
      scene.traverse(obj => {
        if (!obj.isLight || obj === playerGlowLight || !obj.userData._baseColor) return;
        if (obj.isDirectionalLight) { obj.color.setHex(0xffb067); obj.intensity = obj.userData._baseIntensity * 1.12; }
        else if (obj.isHemisphereLight) {
          obj.color.setHex(0xfecdd3);
          if (obj.groundColor) obj.groundColor.setHex(0x6b21a8);
          obj.intensity = obj.userData._baseIntensity * 0.92;
        } else { obj.color.setHex(0xfde68a); obj.intensity = obj.userData._baseIntensity * 0.85; }
      });
      if (nightStars) nightStars.visible = false;
      if (playerGlowLight) { playerGlowLight.color.setHex(0xfbbf24); playerGlowLight.intensity = 0.7; }
      if (typeof renderer !== 'undefined' && renderer) renderer.toneMappingExposure = 1.04;
    } else {
      scene.background = new THREE.Color(0x0b1224);
      if (scene.fog) scene.fog.color.setHex(0x0f172a);
      scene.traverse(obj => {
        if (!obj.isLight || obj === playerGlowLight || !obj.userData._baseColor) return;
        if (obj.isDirectionalLight) { obj.color.setHex(0x93c5fd); obj.intensity = obj.userData._baseIntensity * 0.64; }
        else if (obj.isHemisphereLight) {
          obj.color.setHex(0x6366f1);
          if (obj.groundColor) obj.groundColor.setHex(0x0f172a);
          obj.intensity = obj.userData._baseIntensity * 0.66;
        } else { obj.color.setHex(0x818cf8); obj.intensity = obj.userData._baseIntensity * 0.58; }
      });
      if (nightStars) nightStars.visible = true;
      if (playerGlowLight) { playerGlowLight.color.setHex(0x38bdf8); playerGlowLight.intensity = 2.1; }
      if (typeof renderer !== 'undefined' && renderer) renderer.toneMappingExposure = 1.12;
    }
    syncMoodButtonsUI();
  }

  function clearArenaGimmicks() {
    if (gimmickTilesGroup) {
      while (gimmickTilesGroup.children.length) gimmickTilesGroup.remove(gimmickTilesGroup.children[0]);
    }
    giantBubbles = []; meteors = []; gimmickSpinners = [];
    floatingLanterns = []; krakenTentacles = []; wavingFlags = [];
  }

  function detectArenaKind(themeId) {
    if (themeId === 'bajak_laut') return 'ocean';
    if (themeId === 'hotwheels_track') return 'hotwheels';
    if (themeId === 'nusantara') return 'nusantara';
    const th = (typeof THEMES !== 'undefined' && THEMES[themeId]) ? THEMES[themeId] : null;
    const text = `${themeId || ''} ${th ? th.name : ''} ${th ? th.desc : ''}`.toLowerCase();
    if (/salju|es|kutub|snow|ice|winter/.test(text)) return 'snow';
    if (/laut|bikini|spongebob|samudra|ocean|underwater|pantai/.test(text)) return 'ocean';
    if (/naga|purba|api|dino|lava|angkasa|luar|space|galaxy/.test(text)) return 'meteor';
    return 'default';
  }

  function buildCustom3DArenaProps(themeId) {
    if (themeId === 'hotwheels_track') {
      // 2 LOOPING ORANYE 360° RAKSASA + GERBANG STUNT HOT WHEELS
      const orangeMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.25, metalness: 0.2 });
      const blueMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.3, metalness: 0.3 });
      const neonMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xf97316, emissiveIntensity: 0.65 });
      const pillarMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.5 });

      [[-13.5, 0, -4, 0.35], [13.5, 0, -5, -0.35]].forEach(([lx, ly, lz, rotY]) => {
        const loopG = new THREE.Group();
        loopG.position.set(lx, ly, lz);
        loopG.rotation.y = rotY;
        const torus = new THREE.Mesh(new THREE.TorusGeometry(3.8, 0.42, 12, 36), orangeMat);
        torus.position.y = 4.2;
        const innerStrip = new THREE.Mesh(new THREE.TorusGeometry(3.45, 0.12, 8, 36), neonMat);
        innerStrip.position.y = 4.2;
        const base = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.4, 5.2), blueMat);
        base.position.y = 0.2;
        const ramp = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.25, 4.2), orangeMat);
        ramp.position.set(0, 1.0, 3.6);
        ramp.rotation.x = 0.32;
        loopG.add(torus, innerStrip, base, ramp);
        gimmickTilesGroup.add(loopG);
      });

      // Gerbang Stunt di belakang papan
      const arch = new THREE.Group();
      arch.position.set(0, 0, -12.5);
      [-5.2, 5.2].forEach(px => {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 7.2, 10), pillarMat);
        p.position.set(px, 3.6, 0);
        arch.add(p);
      });
      const banner = new THREE.Mesh(new THREE.BoxGeometry(11.6, 1.3, 0.6), orangeMat);
      banner.position.set(0, 7.2, 0);
      const glowBar = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.32, 0.72), neonMat);
      glowBar.position.set(0, 7.2, 0);
      arch.add(banner, glowBar);
      gimmickTilesGroup.add(arch);
    } else if (themeId === 'bajak_laut') {
      // KAPAL BAJAK LAUT + HARTA KARUN + POHON KELAPA + TENTAKEL KRAKEN
      const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.75 });
      const darkWood = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.8 });
      const sailMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7, side: THREE.DoubleSide });
      const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xd97706, emissiveIntensity: 0.35, metalness: 0.7, roughness: 0.2 });
      const leafMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.6 });
      const krakenMat = new THREE.MeshStandardMaterial({ color: 0x9333ea, emissive: 0x581c87, emissiveIntensity: 0.25, roughness: 0.35 });

      // Kapal Bajak Laut di sisi kiri belakang
      const ship = new THREE.Group();
      ship.position.set(-13.8, 0.6, -7.5);
      ship.rotation.y = 0.6;
      const hull = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.8, 7.4), woodMat);
      hull.position.y = 0.9;
      const prow = new THREE.Mesh(new THREE.ConeGeometry(1.7, 2.8, 4), darkWood);
      prow.rotation.x = Math.PI / 2; prow.rotation.y = Math.PI / 4;
      prow.position.set(0, 1.1, 4.9);
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.20, 7.5, 8), darkWood);
      mast.position.set(0, 4.8, 0.4);
      const sail = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 3.6), sailMat);
      sail.position.set(0, 5.2, 0.65);
      const skull = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 10), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      skull.position.set(0, 5.3, 0.72);
      ship.add(hull, prow, mast, sail, skull);
      gimmickTilesGroup.add(ship);

      // Peti Harta Karun + Pohon Kelapa di kanan
      const chest = new THREE.Group();
      chest.position.set(12.6, 0.3, -8.0);
      const cBase = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.2, 1.4), woodMat);
      cBase.position.y = 0.6;
      const cGold = new THREE.Mesh(new THREE.SphereGeometry(0.75, 10, 8), goldMat);
      cGold.scale.set(1.3, 0.6, 0.8);
      cGold.position.y = 1.25;
      chest.add(cBase, cGold);
      gimmickTilesGroup.add(chest);

      [[13.5, -3.5], [-13.0, 5.5]].forEach(([px, pz]) => {
        const palm = new THREE.Group();
        palm.position.set(px, 0, pz);
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.36, 5.2, 8), woodMat);
        trunk.position.y = 2.6; trunk.rotation.z = 0.14;
        palm.add(trunk);
        for (let f = 0; f < 5; f++) {
          const ang = (f / 5) * Math.PI * 2;
          const frond = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.12, 2.5), leafMat);
          frond.position.set(Math.sin(ang) * 1.1 - 0.3, 5.1, Math.cos(ang) * 1.1);
          frond.rotation.y = ang; frond.rotation.x = 0.35;
          palm.add(frond);
        }
        gimmickTilesGroup.add(palm);
      });

      // 4 Tentakel Kraken bergoyang mengelilingi pulau
      [[-12.5, -1.0], [12.8, 3.2], [-4.5, -13.0], [5.5, -13.2]].forEach(([kx, kz], idx) => {
        const tent = new THREE.Mesh(new THREE.ConeGeometry(0.58, 4.4, 10), krakenMat);
        tent.position.set(kx, 1.9, kz);
        tent.userData = { baseX: kx, baseZ: kz, phase: idx * 1.6 };
        gimmickTilesGroup.add(tent);
        krakenTentacles.push(tent);
      });
    } else if (themeId === 'nusantara') {
      // CANDI MEGAH + GAPURA MERAH-PUTIH + BENDERA + LAMPION TERBANG
      const stoneMat = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.85 });
      const darkStone = new THREE.MeshStandardMaterial({ color: 0x44403c, roughness: 0.88 });
      const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 });
      const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 });
      const lanternMat = new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf97316, emissiveIntensity: 0.85, roughness: 0.2 });

      // 4 Candi Berundak di sudut arena
      [[-13.2, -11.5], [13.2, -11.5], [-14.0, 4.5], [14.0, 4.5]].forEach(([cx, cz]) => {
        const candi = new THREE.Group();
        candi.position.set(cx, 0, cz);
        [
          { w: 3.8, h: 1.2, y: 0.6 },
          { w: 2.9, h: 1.4, y: 1.9 },
          { w: 2.0, h: 1.5, y: 3.35 },
          { w: 1.2, h: 1.4, y: 4.8 }
        ].forEach((lv, i) => {
          const box = new THREE.Mesh(new THREE.BoxGeometry(lv.w, lv.h, lv.w), i % 2 === 0 ? stoneMat : darkStone);
          box.position.y = lv.y;
          candi.add(box);
        });
        const stupa = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.8, 8), darkStone);
        stupa.position.y = 6.35;
        candi.add(stupa);
        gimmickTilesGroup.add(candi);
      });

      // Gapura Candi Bentar Merah-Putih + Bendera Berkibar di belakang papan
      const gapura = new THREE.Group();
      gapura.position.set(0, 0, -13.2);
      [-3.4, 3.4].forEach(gx => {
        const p1 = new THREE.Mesh(new THREE.BoxGeometry(1.7, 4.8, 1.4), redMat);
        p1.position.set(gx, 2.4, 0);
        const p2 = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.2, 1.1), whiteMat);
        p2.position.set(gx, 5.7, 0);
        const top = new THREE.Mesh(new THREE.ConeGeometry(0.85, 1.6, 4), redMat);
        top.rotation.y = Math.PI / 4; top.position.set(gx, 7.5, 0);
        gapura.add(p1, p2, top);
      });
      // 2 Bendera Merah Putih
      [-6.5, 6.5].forEach((fx, idx) => {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 6.8, 8), whiteMat);
        pole.position.set(fx, 3.4, 0.6);
        const fGroup = new THREE.Group();
        fGroup.position.set(fx + 0.9, 6.1, 0.6);
        const fRed = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.52, 0.06), redMat);
        fRed.position.y = 0.26;
        const fWhite = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.52, 0.06), whiteMat);
        fWhite.position.y = -0.26;
        fGroup.add(fRed, fWhite);
        fGroup.userData = { phase: idx * 2.0 };
        wavingFlags.push(fGroup);
        gapura.add(pole, fGroup);
      });
      gimmickTilesGroup.add(gapura);

      // 14 Lampion Terbang Bercahaya
      const lanGeo = new THREE.CylinderGeometry(0.28, 0.20, 0.52, 10);
      for (let i = 0; i < 14; i++) {
        const lan = new THREE.Mesh(lanGeo, lanternMat);
        const ang = (i / 14) * Math.PI * 2;
        const rad = 11.5 + (i % 3) * 2.8;
        lan.position.set(Math.cos(ang) * rad, 2 + (i * 1.1) % 12, Math.sin(ang) * rad);
        lan.userData = { baseX: lan.position.x, baseZ: lan.position.z, speed: 0.75 + (i % 4) * 0.22, phase: i * 1.1 };
        gimmickTilesGroup.add(lan);
        floatingLanterns.push(lan);
      }
    }
  }

  function buildArenaGimmicks() {
    if (!ensureEnvGroups()) return;
    clearArenaGimmicks();
    buildCustom3DArenaProps(currentThemeId);

    const kind = detectArenaKind(currentThemeId);
    const rng = typeof seededRand === 'function'
      ? seededRand(`${boardSeed || '1'}_gim_${currentThemeId}`)
      : Math.random;

    if (kind === 'ocean') {
      const bGeo = new THREE.SphereGeometry(0.45, 14, 14);
      const bMat = new THREE.MeshStandardMaterial({
        color: 0xbae6fd, emissive: 0x38bdf8, emissiveIntensity: 0.25,
        roughness: 0.08, transparent: true, opacity: 0.42
      });
      for (let i = 0; i < 12; i++) {
        const b = new THREE.Mesh(bGeo, bMat);
        const ang = (i / 12) * Math.PI * 2 + rng() * 0.4;
        const dist = 10.5 + rng() * 6.5;
        b.scale.setScalar(0.55 + rng() * 1.0);
        b.position.set(Math.cos(ang) * dist, rng() * 11, Math.sin(ang) * dist);
        b.userData = { speed: 1.1 + rng() * 1.3, baseX: b.position.x, baseZ: b.position.z, phase: rng() * 6.28 };
        gimmickTilesGroup.add(b);
        giantBubbles.push(b);
      }
    }

    if (kind === 'meteor' || currentMood === 'malam') {
      const mHeadGeo = new THREE.SphereGeometry(0.24, 10, 10);
      const mTailGeo = new THREE.ConeGeometry(0.20, 2.2, 8);
      mTailGeo.rotateX(Math.PI / 2);
      for (let i = 0; i < 3; i++) {
        const g = new THREE.Group();
        const isNightStar = currentMood === 'malam' && kind !== 'meteor';
        const head = new THREE.Mesh(mHeadGeo, new THREE.MeshBasicMaterial({ color: isNightStar ? 0xe0f2fe : 0xfef08a }));
        const tail = new THREE.Mesh(mTailGeo, new THREE.MeshBasicMaterial({ color: isNightStar ? 0x38bdf8 : 0xf97316, transparent: true, opacity: 0.72 }));
        tail.position.z = -1.1;
        g.add(head, tail);
        g.visible = false;
        g.userData = { cooldown: 1.5 + i * 2.8, active: false, vel: new THREE.Vector3(), life: 0 };
        gimmickTilesGroup.add(g);
        meteors.push(g);
      }
    }

    if (currentBoardMode === 'petualangan' && (kind === 'snow' || kind === 'ocean' || kind === 'hotwheels') && typeof tilePositions !== 'undefined' && tilePositions.length === 100) {
      const blocked = new Set([1, 25, 50, 75, 91, 100]);
      if (Array.isArray(LADDERS)) LADDERS.forEach(l => { blocked.add(l.start); blocked.add(l.end); });
      if (Array.isArray(SNAKES)) SNAKES.forEach(s => { blocked.add(s.start); blocked.add(s.end); });
      if (actionTiles) Object.keys(actionTiles).forEach(k => blocked.add(Number(k)));

      const free = [];
      for (let t = 8; t <= 84; t++) if (!blocked.has(t)) free.push(t);

      for (let k = 0; k < 3 && free.length > 0; k++) {
        const tileNum = free.splice(Math.floor(rng() * free.length), 1)[0];
        actionTiles[tileNum] = { type: 'turbo', delta: 2, gimmick: kind };
        const pos = getTilePosition(tileNum);
        const marker = new THREE.Group();
        marker.position.set(pos.x, pos.y + 0.05, pos.z);

        const col = kind === 'hotwheels' ? 0xf97316 : (kind === 'snow' ? 0x7dd3fc : 0x38bdf8);
        const pad = new THREE.Mesh(
          new THREE.CylinderGeometry(0.60, 0.64, 0.05, 16),
          new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.35, roughness: 0.1, transparent: true, opacity: 0.72 })
        );
        const iconMesh = new THREE.Mesh(
          kind === 'ocean' ? new THREE.SphereGeometry(0.19, 12, 12) : new THREE.OctahedronGeometry(0.20, 0),
          new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: col, emissiveIntensity: 0.5, roughness: 0.1 })
        );
        iconMesh.position.y = 0.36;
        marker.add(pad, iconMesh);
        gimmickSpinners.push({ obj: iconMesh, baseY: 0.36, phase: k * 2.1 });
        gimmickTilesGroup.add(marker);
      }
    }
  }

  function setAtmosphereMood(moodId, silent = false) {
    if (!MOODS[moodId]) return;
    currentMood = moodId;
    try { localStorage.setItem('ut3d_arena_mood', moodId); } catch (e) {}
    applyMoodLighting();
    buildArenaGimmicks();
    if (!silent && typeof showToast === 'function') showToast(`Suasana Arena: ${MOODS[moodId].icon} ${MOODS[moodId].label}!`);
  }

  function syncMoodButtonsUI() {
    const m = MOODS[currentMood];
    const hudBtn = document.getElementById('btn-mood-quick');
    if (hudBtn && m) {
      hudBtn.textContent = m.icon;
      hudBtn.title = `Suasana: ${m.label}`;
    }
    MOOD_ORDER.forEach(mid => {
      const btn = document.getElementById(`btn-mood-${mid}`);
      if (!btn) return;
      const active = mid === currentMood;
      const md = MOODS[mid];
      btn.className = `btn-juicy flex-1 py-1.5 px-2 rounded-xl text-xs font-black border-2 transition ${
        active ? `bg-gradient-to-r ${md.btnClass} border-white ring-2 ring-amber-300 shadow-md scale-[1.03]` : 'bg-white/90 text-indigo-950 border-slate-200 hover:bg-white'
      }`;
    });
  }

  // =======================================================================
  // E. SKILL PASIF KARAKTER (ON/OFF DI TAB PEMAIN) + AKSI KHAS ARENA BARU
  // =======================================================================
  let passivesEnabled = (() => {
    try { return localStorage.getItem('ut3d_passives_on') !== '0'; } catch (e) { return true; }
  })();

  function getPassiveClass(char) {
    if (!char) return 'lucky';
    if (char.isCar || char.isHotWheels || char.isTransformer) return 'turbo';
    if (char.isDragon || char.isAvenger || char.isDino) return 'shield';
    if (char.isNaruto || char.isPokemon || char.isBoboiboy) return 'duel';
    return 'lucky';
  }

  function syncPassiveToggleUI() {
    const btn = document.getElementById('btn-toggle-passives');
    const desc = document.getElementById('passives-desc-text');
    if (!btn) return;
    btn.textContent = passivesEnabled ? '⚡ AKTIF' : '🚫 MATI';
    btn.className = `btn-juicy px-3 py-1 rounded-xl text-xs font-black border-2 border-white shadow ${
      passivesEnabled ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white' : 'bg-slate-400 text-white'
    }`;
    if (desc) {
      desc.textContent = passivesEnabled
        ? '🏎️🤖 Tangga +2 • 🐉🦖 Perisai Ular 1x • 🍥⚡ Fokus Duel • 🧽🐾 Anti-Zonk!'
        : 'Semua karakter murni adu hoki dadu tanpa efek pasif.';
    }
  }

  // Hook startGame: Terapkan skin warna & reset status pasif tiap ronde
  if (typeof startGame === 'function') {
    const _origStartGame = startGame;
    startGame = function (mabarData = null) {
      _origStartGame(mabarData);
      if (Array.isArray(players)) {
        const isMabar = !!(mabarData && mabarData.playersConfig);
        players.forEach((pl, idx) => {
          pl._usedSnakeShield = false;
          pl._usedDuelSave = false;
          const sk = isMabar
            ? (window.Mabar && idx === window.Mabar.mySlot ? getMabarSkinHex() : null)
            : (setupPlayersConfig[idx] ? setupPlayersConfig[idx].skinHex : null);
          pl.skinHex = sk;
          if (sk !== null && sk !== undefined && pl.mesh) applySkinToMesh(pl.mesh, sk);
        });
      }
      buildArenaGimmicks();
    };
  }

  // Hook Evolusi Mystery Box: Pertahankan skin warna karakter setelah berevolusi
  if (typeof animateMysteryBoxEvolution === 'function') {
    const _origEvo = animateMysteryBoxEvolution;
    animateMysteryBoxEvolution = async function (player, boxObj) {
      if (player && player.char && player.skinHex !== undefined && player.skinHex !== null) {
        player.char._overrideSkinHex = player.skinHex;
      }
      try {
        return await _origEvo(player, boxObj);
      } finally {
        if (player && player.char) delete player.char._overrideSkinHex;
        if (player && player.mesh && player.skinHex !== undefined && player.skinHex !== null) {
          applySkinToMesh(player.mesh, player.skinHex);
        }
      }
    };
  }

  // Hook Tangga: Efek Meriam Bajak Laut / Looping Hot Wheels + Pasif Turbo Ekstra (+2)
  if (typeof animateLadderClimb === 'function') {
    const _origLadder = animateLadderClimb;
    animateLadderClimb = async function (player, ladder) {
      if (currentThemeId === 'bajak_laut') {
        if (typeof sfx !== 'undefined') sfx.playHulkSmash();
        if (typeof spawnBurstParticles === 'function') spawnBurstParticles(player.mesh.position, 'dust', 26);
        if (typeof showActionBanner === 'function') {
          showActionBanner(`💣 MERIAM BAJAK LAUT! ${player.name} DITEMBAKKAN!`, `Meluncur dari Kotak ${ladder.start} → ${ladder.end}! 🏴‍☠️`, 'from-amber-500 via-orange-600 to-cyan-600');
        }
      } else if (currentThemeId === 'hotwheels_track') {
        if (typeof spawnShockwaveRing === 'function') spawnShockwaveRing(player.mesh.position, 0xf97316, 3.6, 0.55);
        if (typeof showActionBanner === 'function') {
          showActionBanner(`🔥 LOOPING 360° HOT WHEELS! ${player.name}!`, `Ngebut melesat dari Kotak ${ladder.start} → ${ladder.end}! 🏎️`, 'from-orange-500 via-amber-400 to-blue-600');
        }
      }

      await _origLadder(player, ladder);

      // Pasif Turbo Ekstra (+2 langkah) untuk Mobil / Hot Wheels / Mecha
      if (passivesEnabled && getPassiveClass(player.char) === 'turbo' && player.tile < 98) {
        const pIdx = players.findIndex(p => p.id === player.id);
        const targetExtra = Math.min(99, player.tile + 2);
        if (targetExtra > player.tile) {
          if (typeof sfx !== 'undefined') sfx.playSpeedRing(2);
          if (typeof showActionBanner === 'function') {
            showActionBanner(`⚡ PASIF TURBO EKSTRA! ${player.name} +${targetExtra - player.tile}!`, `Bonus mesin Turbo setelah naik tangga! 🔥`, 'from-sky-500 via-amber-400 to-orange-500');
          }
          for (let t = player.tile + 1; t <= targetExtra; t++) {
            player.tile = t;
            await animateHop(player, getPlayerSlotPosition(t, pIdx), 190, 0, 1);
          }
          rearrangeTileOccupants(player.tile);
        }
      }
    };
  }

  // Hook Ular/Jurang: Perisai Langit 1x (Naga/Avengers/Dino) + Efek Kraken & Asap Ninja
  if (typeof animateSnakeSlide === 'function') {
    const _origSnake = animateSnakeSlide;
    animateSnakeSlide = async function (player, snake) {
      if (player.char && player.char.isNaruto && typeof spawnBurstParticles === 'function') {
        spawnBurstParticles(player.mesh.position, 'dust', 20); // Asap Kawarimi Ninja
      }

      if (passivesEnabled && getPassiveClass(player.char) === 'shield' && !player._usedSnakeShield) {
        player._usedSnakeShield = true;
        player.tile = snake.start;
        const pIdx = players.findIndex(p => p.id === player.id);
        if (typeof sfx !== 'undefined') sfx.playBonusSix();
        if (typeof spawnShockwaveRing === 'function') spawnShockwaveRing(getTilePosition(snake.start), 0x38bdf8, 3.8, 0.65);
        if (typeof spawnBurstParticles === 'function') spawnBurstParticles(getTilePosition(snake.start), 'ladder', 28);
        if (typeof showActionBanner === 'function') {
          showActionBanner(`🛡️ PERISAI LANGIT! ${player.name} TANGKIS ULAR!`, `Skill pasif 1x aktif — tetap aman di Kotak ${snake.start}! ✨`, 'from-cyan-500 via-blue-600 to-indigo-600');
        }
        await animateHop(player, getPlayerSlotPosition(snake.start, pIdx), 240, 0, 1);
        rearrangeTileOccupants(snake.start);
        await sleep(650);
        return;
      }

      if (currentThemeId === 'bajak_laut' && typeof showActionBanner === 'function') {
        showActionBanner(`🐙 TENTAKEL KRAKEN! ${player.name} Ditarik!`, `Terseret arus ombak ke Kotak ${snake.end}! 🌊`, 'from-purple-700 via-indigo-600 to-cyan-600');
      }
      await _origSnake(player, snake);
    };
  }

  // Hook Kotak Kejutan: Pasif Hoki Ceria (SpongeBob/GuGu/Hewan ubah ZONK jadi Maju +2)
  if (typeof animateSurpriseBox === 'function') {
    const _origBox = animateSurpriseBox;
    animateSurpriseBox = async function (player, boxObj) {
      if (passivesEnabled && getPassiveClass(player.char) === 'lucky' && (boxObj.effect === 'backward' || boxObj.effect === 'skip')) {
        boxObj.effect = 'forward';
        boxObj.value = 2;
        if (typeof showToast === 'function') showToast(`🍀 Hoki Ceria ${player.name}! Kotak ZONK berubah jadi Maju +2!`);
      }
      return await _origBox(player, boxObj);
    };
  }

  // Hook Battle VS: Pasif Fokus Duel (Ninja/BoBoiBoy/Pokémon kebal mundur 1x jika kalah)
  if (typeof resolveSameTileBattles === 'function') {
    const _origResolveDuel = resolveSameTileBattles;
    resolveSameTileBattles = async function (activePlayer) {
      const beforeTiles = new Map(players.map(p => [p.id, p.tile]));
      await _origResolveDuel(activePlayer);
      if (!passivesEnabled) return;
      for (const pl of players) {
        const oldT = beforeTiles.get(pl.id);
        if (getPassiveClass(pl.char) === 'duel' && !pl._usedDuelSave && oldT && pl.tile < oldT) {
          pl._usedDuelSave = true;
          const saveTile = Math.min(99, pl.tile + 1);
          if (!players.some(o => o.id !== pl.id && o.tile === saveTile)) {
            pl.tile = saveTile;
            const pIdx = players.findIndex(p => p.id === pl.id);
            if (typeof spawnBurstParticles === 'function') spawnBurstParticles(pl.mesh.position, 'dust', 22);
            if (typeof showToast === 'function') showToast(`💨 Jutsu Substitusi ${pl.name}! Selamat dari mundur duel (1x)!`);
            await animateHop(pl, getPlayerSlotPosition(saveTile, pIdx), 200, 0, 1);
            rearrangeTileOccupants(saveTile);
          }
        }
      }
    };
  }

  // Hook applyTheme agar suasana & 3D arena baru langsung aktif tiap ganti tema
  if (typeof applyTheme === 'function') {
    const _origApplyThemeMega = applyTheme;
    applyTheme = function (themeId) {
      _origApplyThemeMega(themeId);
      snapshotBaseLighting();
      applyMoodLighting();
      buildArenaGimmicks();
    };
  }

  // =======================================================================
  // F. INJEKSI UI (SUASANA, TOMBOL PRESET 3 PACK BARU & TOGGLE PASIF)
  // =======================================================================
  function injectAllUpgradeUI() {
    // Hapus sisa elemen lama jika sempat menempel Tahap 1 sebelumnya
    document.getElementById('mood-selector-bar')?.remove();
    document.getElementById('btn-mood-quick')?.remove();

    // 1. Pemilih Suasana di Tab Arena
    const heroCard = document.getElementById('arena-hero-card');
    if (heroCard) {
      const bar = document.createElement('div');
      bar.id = 'mood-selector-bar';
      bar.className = 'mt-2.5 p-2 rounded-2xl bg-white/75 backdrop-blur-sm border-2 border-white shadow-sm';
      bar.innerHTML = `
        <div class="flex items-center justify-between mb-1.5 px-1">
          <span class="text-[11px] font-black text-indigo-950 uppercase tracking-wide">🌤️ Mode Suasana Arena</span>
          <span class="text-[10px] font-bold text-slate-500">Berlaku ke semua arena</span>
        </div>
        <div class="flex items-center gap-1.5">
          <button id="btn-mood-siang" type="button">☀️ Siang</button>
          <button id="btn-mood-senja" type="button">🌅 Senja</button>
          <button id="btn-mood-malam" type="button">🌃 Malam Neon</button>
        </div>
      `;
      heroCard.insertAdjacentElement('afterend', bar);
      MOOD_ORDER.forEach(mid => {
        const b = document.getElementById(`btn-mood-${mid}`);
        if (b) b.onclick = () => { if (typeof sfx !== 'undefined') sfx.playClick(); setAtmosphereMood(mid); };
      });
    }

    // 2. Tombol Suasana Cepat di HUD
    const themeBtn = document.getElementById('btn-theme-quick');
    if (themeBtn && themeBtn.parentElement) {
      const quickBtn = document.createElement('button');
      quickBtn.id = 'btn-mood-quick';
      quickBtn.type = 'button';
      quickBtn.className = 'btn-juicy bg-gradient-to-b from-indigo-500 to-purple-600 text-white w-10 h-10 sm:w-11 sm:h-11 rounded-2xl border-2 border-white flex items-center justify-center text-lg sm:text-xl shadow-md';
      quickBtn.onclick = () => {
        if (typeof sfx !== 'undefined') sfx.playClick();
        const nextId = MOOD_ORDER[(MOOD_ORDER.indexOf(currentMood) + 1) % MOOD_ORDER.length];
        setAtmosphereMood(nextId);
      };
      themeBtn.parentElement.insertBefore(quickBtn, themeBtn.nextSibling);
    }

    // 3. Tombol Preset 3 Pack Karakter Baru di Tab Pemain
    const presetRef = document.getElementById('btn-preset-cars');
    if (presetRef && presetRef.parentElement && !document.getElementById('btn-preset-mecha')) {
      const parent = presetRef.parentElement;
      const newPresets = [
        { id: 'btn-preset-mecha', label: '🤖 Mecha', offset: PACK_OFFSETS.tf, cls: 'from-red-500 to-blue-600 text-white' },
        { id: 'btn-preset-boboiboy', label: '⚡ BoBoiBoy', offset: PACK_OFFSETS.bbb, cls: 'from-amber-400 to-rose-500 text-white' },
        { id: 'btn-preset-dino', label: '🦖 Dino', offset: PACK_OFFSETS.dino, cls: 'from-emerald-500 to-teal-700 text-white' }
      ];
      newPresets.forEach(np => {
        if (np.offset < 0) return;
        const b = document.createElement('button');
        b.id = np.id;
        b.type = 'button';
        b.className = `btn-juicy bg-gradient-to-r ${np.cls} text-xs font-black px-2.5 py-1.5 rounded-xl border-2 border-white shadow-sm whitespace-nowrap`;
        b.textContent = np.label;
        b.onclick = () => {
          if (typeof sfx !== 'undefined') sfx.playClick();
          applyCharacterPreset(np.offset);
          showToast(`Karakter: ${np.label} 3D!`);
        };
        parent.prepend(b);
      });
    }

    // 4. Sakelar Skill Pasif Karakter (On/Off) di Tab Pemain
    const tabPemain = document.getElementById('tab-pemain');
    if (tabPemain && !document.getElementById('ut-passives-card')) {
      const card = document.createElement('div');
      card.id = 'ut-passives-card';
      card.className = 'mb-2.5 p-2.5 rounded-2xl bg-gradient-to-r from-indigo-50 to-sky-50 border-2 border-sky-200 flex items-center justify-between gap-2';
      card.innerHTML = `
        <div class="min-w-0">
          <div class="text-xs font-black text-indigo-950">⚡ Skill Pasif Karakter</div>
          <div id="passives-desc-text" class="text-[10px] font-bold text-slate-600 leading-tight mt-0.5"></div>
        </div>
        <button id="btn-toggle-passives" type="button" class="shrink-0"></button>
      `;
      tabPemain.prepend(card);
      document.getElementById('btn-toggle-passives').onclick = () => {
        if (typeof sfx !== 'undefined') sfx.playClick();
        passivesEnabled = !passivesEnabled;
        try { localStorage.setItem('ut3d_passives_on', passivesEnabled ? '1' : '0'); } catch (e) {}
        syncPassiveToggleUI();
        showToast(passivesEnabled ? '⚡ Skill Pasif Karakter: AKTIF!' : '🚫 Skill Pasif Karakter: MATI');
      };
    }

    syncMoodButtonsUI();
    syncPassiveToggleUI();
    if (typeof renderSetupUI === 'function') renderSetupUI();
  }

  // =======================================================================
  // G. LOOP ANIMASI TUNGGAL 60FPS (MOOD, GIMMICK, ARENA BARU & EFEK KARAKTER)
  // =======================================================================
  let lastT = performance.now();
  let lastCharFxT = 0;

  function megaAnimationLoop(now) {
    requestAnimationFrame(megaAnimationLoop);
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    const elapsed = now * 0.001;

    if (nightStars && nightStars.visible) {
      nightStars.rotation.y += dt * 0.018;
      nightStars.material.opacity = 0.72 + Math.sin(elapsed * 2.2) * 0.22;
    }

    if (playerGlowLight && playerGlowLight.intensity > 0 && Array.isArray(players) && players[currentPlayerIdx]?.mesh) {
      const pPos = players[currentPlayerIdx].mesh.position;
      playerGlowLight.position.lerp(new THREE.Vector3(pPos.x, pPos.y + 2.6, pPos.z), 0.14);
    }

    for (let i = 0; i < gimmickSpinners.length; i++) {
      const gs = gimmickSpinners[i];
      gs.obj.rotation.y += dt * 2.1;
      gs.obj.position.y = gs.baseY + Math.sin(elapsed * 3.2 + gs.phase) * 0.11;
    }

    for (let i = 0; i < giantBubbles.length; i++) {
      const b = giantBubbles[i], ud = b.userData;
      b.position.y += ud.speed * dt;
      b.position.x = ud.baseX + Math.sin(elapsed * 1.4 + ud.phase) * 0.45;
      if (b.position.y > 12.5) b.position.y = -0.5;
    }

    for (let i = 0; i < floatingLanterns.length; i++) {
      const lan = floatingLanterns[i], ud = lan.userData;
      lan.position.y += ud.speed * dt;
      lan.position.x = ud.baseX + Math.sin(elapsed * 1.1 + ud.phase) * 0.55;
      lan.rotation.y += dt * 0.8;
      if (lan.position.y > 15.5) lan.position.y = 1.2;
    }

    for (let i = 0; i < krakenTentacles.length; i++) {
      const t = krakenTentacles[i], ud = t.userData;
      t.rotation.z = Math.sin(elapsed * 2.2 + ud.phase) * 0.26;
      t.rotation.x = Math.cos(elapsed * 1.8 + ud.phase) * 0.20;
    }

    for (let i = 0; i < wavingFlags.length; i++) {
      const f = wavingFlags[i];
      f.rotation.y = Math.sin(elapsed * 4.5 + f.userData.phase) * 0.22;
    }

    for (let i = 0; i < meteors.length; i++) {
      const m = meteors[i], ud = m.userData;
      if (!ud.active) {
        ud.cooldown -= dt;
        if (ud.cooldown <= 0) {
          ud.active = true; ud.life = 1.6;
          m.position.set((Math.random() - 0.5) * 34, 20 + Math.random() * 7, -18 - Math.random() * 14);
          ud.vel.set((Math.random() < 0.5 ? -1 : 1) * (9 + Math.random() * 5), -(11 + Math.random() * 4), 5 + Math.random() * 4);
          m.lookAt(m.position.clone().add(ud.vel));
          m.visible = true;
        }
      } else {
        m.position.addScaledVector(ud.vel, dt);
        ud.life -= dt;
        if (ud.life <= 0 || m.position.y < -2) { ud.active = false; m.visible = false; ud.cooldown = 3.2 + Math.random() * 5.0; }
      }
    }

    // Efek Khas Idle Karakter yang sedang gilirannya (ringan tiap ~0.45 detik)
    if (now - lastCharFxT > 460 && !isAnimating && !isGameOver && Array.isArray(players) && players[currentPlayerIdx]?.mesh && typeof spawnMoveTrail === 'function') {
      lastCharFxT = now;
      const curP = players[currentPlayerIdx];
      const pos = curP.mesh.position;
      if (curP.char.isHotWheels || (curP.char.isTransformer && !curP.evoLevel)) {
        const back = new THREE.Vector3(0, 0, -1).applyQuaternion(curP.mesh.quaternion).normalize();
        spawnMoveTrail(pos.clone().add(new THREE.Vector3(0, 0.22, 0)).addScaledVector(back, 0.48), back, 'fire');
      } else if (curP.char.isSpongebob) {
        spawnMoveTrail(pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.4, 1.15, 0)), new THREE.Vector3(0, 1, 0), 'nos');
      } else if (curP.char.isBoboiboy) {
        const kind = curP.char.elemType === 'fire' ? 'fire' : (curP.char.elemType === 'lightning' ? 'thunder' : 'star');
        spawnMoveTrail(pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.4, 0.75, 0)), new THREE.Vector3(0, 0.8, 0), kind);
      }
    }
  }

  window.addEventListener('load', () => {
    setTimeout(() => {
      injectAllUpgradeUI();
      snapshotBaseLighting();
      applyMoodLighting();
      buildArenaGimmicks();
      requestAnimationFrame(megaAnimationLoop);
    }, 240);
  });

  window.setArenaMood = setAtmosphereMood;
})();

// =========================================================================
// UPGRADE PELEMPAR DADU: ANGIN TOPAN 3D TENGAH ARENA (KETUK UNTUK JATUHKAN)
// =========================================================================
(function applyTornadoDiceUpgrade() {
  if (window.__UT3D_TORNADO_DICE_LOADED) return;
  window.__UT3D_TORNADO_DICE_LOADED = true;

  let tornadoGroup = null;
  let tornadoBands = [];
  let tornadoDebris = [];
  let tornadoCones = [];
  let tornadoBaseRing = null;

  function hideOldShaker() {
    if (typeof shakerGroup !== 'undefined' && shakerGroup) shakerGroup.visible = false;
    if (typeof shakerLid !== 'undefined' && shakerLid) shakerLid.visible = false;
  }

  // Sembunyikan dadu saat sedang diam agar hanya muncul lewat pusaran topan
  if (typeof resetDiceToCup === 'function') {
    resetDiceToCup = function () {
      hideOldShaker();
      if (Array.isArray(diceLandingRings)) diceLandingRings.forEach(r => { r.visible = false; });
      if (Array.isArray(diceMeshes)) {
        diceMeshes.forEach(d => {
          d.visible = false;
          d.position.set(0, -50, 0);
          d.scale.setScalar(1);
        });
      }
    };
  }

  function ensureTornado3D() {
    if (typeof scene === 'undefined' || !scene) return null;
    if (tornadoGroup) return tornadoGroup;

    tornadoGroup = new THREE.Group();
    tornadoGroup.name = 'ut3d_dice_tornado';
    tornadoGroup.visible = false;

    // 1. Corong luar & inti pusaran angin (transparan halus)
    const outerConeMat = new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const outerCone = new THREE.Mesh(
      new THREE.CylinderGeometry(2.65, 0.34, 6.2, 22, 1, true),
      outerConeMat
    );
    outerCone.position.y = 3.1;
    tornadoGroup.add(outerCone);

    const innerConeMat = new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.26,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const innerCone = new THREE.Mesh(
      new THREE.CylinderGeometry(1.35, 0.16, 5.8, 16, 1, true),
      innerConeMat
    );
    innerCone.position.y = 2.9;
    tornadoGroup.add(innerCone);
    tornadoCones = [
      { mesh: outerCone, baseOp: 0.22 },
      { mesh: innerCone, baseOp: 0.26 }
    ];

    // 2. 7 Gelang Pusaran Bertingkat (miring sedikit biar bergoyang seperti topan asli)
    tornadoBands = [];
    for (let i = 0; i < 7; i++) {
      const ratio = i / 6;
      const rad = 0.52 + ratio * 2.15;
      const tube = 0.055 + ratio * 0.04;
      const mat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xe0f2fe : 0x38bdf8,
        transparent: true,
        opacity: 0.58 - ratio * 0.14,
        depthWrite: false
      });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(rad, tube, 8, 28), mat);
      ring.rotation.x = Math.PI / 2 + (i % 2 === 0 ? 0.14 : -0.14);
      ring.position.y = 0.45 + ratio * 5.2;
      ring.userData = {
        baseY: ring.position.y,
        baseOp: mat.opacity,
        speed: (7.5 - ratio * 2.5) * (i % 2 === 0 ? 1 : -1),
        wobbleAmp: 0.08 + ratio * 0.20,
        phase: i * 1.15
      };
      tornadoGroup.add(ring);
      tornadoBands.push(ring);
    }

    // 3. Cincin Dasar Pusaran di Permukaan Papan
    const baseRingMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    tornadoBaseRing = new THREE.Mesh(new THREE.RingGeometry(0.45, 1.55, 28), baseRingMat);
    tornadoBaseRing.rotation.x = -Math.PI / 2;
    tornadoBaseRing.position.y = 0.08;
    tornadoBaseRing.userData = { baseOp: 0.55 };
    tornadoGroup.add(tornadoBaseRing);

    // 4. 26 Partikel Angin & Percikan Melingkar Naik ke Atas
    tornadoDebris = [];
    const chipGeo = new THREE.BoxGeometry(0.14, 0.06, 0.26);
    for (let i = 0; i < 26; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 3 === 0 ? 0xffffff : (i % 3 === 1 ? 0x7dd3fc : 0xfef08a),
        transparent: true,
        opacity: 0.85,
        depthWrite: false
      });
      const m = new THREE.Mesh(chipGeo, mat);
      m.userData = {
        angle: (i / 26) * Math.PI * 2,
        h: Math.random(),
        vH: 0.36 + Math.random() * 0.28,
        vA: 5.5 + Math.random() * 3.5,
        radOffset: (Math.random() - 0.5) * 0.45,
        baseOp: 0.85
      };
      tornadoGroup.add(m);
      tornadoDebris.push(m);
    }

    scene.add(tornadoGroup);
    return tornadoGroup;
  }

  function setTornadoOpacity(alpha) {
    const a = Math.max(0, Math.min(1, alpha));
    tornadoCones.forEach(c => { c.mesh.material.opacity = c.baseOp * a; });
    tornadoBands.forEach(b => { b.material.opacity = b.userData.baseOp * a; });
    tornadoDebris.forEach(d => { d.material.opacity = d.userData.baseOp * a; });
    if (tornadoBaseRing) tornadoBaseRing.material.opacity = tornadoBaseRing.userData.baseOp * a;
  }

  function updateTornadoMotion(elapsed, dt, spinMult = 1.0) {
    if (!tornadoGroup || !tornadoGroup.visible) return;
    tornadoCones.forEach((c, idx) => {
      c.mesh.rotation.y += dt * (idx === 0 ? 5.2 : -7.4) * spinMult;
    });
    tornadoBands.forEach(ring => {
      const ud = ring.userData;
      ring.rotation.z += dt * ud.speed * spinMult;
      ring.position.x = Math.sin(elapsed * 5.2 + ud.phase) * ud.wobbleAmp;
      ring.position.z = Math.cos(elapsed * 4.7 + ud.phase) * ud.wobbleAmp;
    });
    if (tornadoBaseRing) {
      const sc = 1 + Math.sin(elapsed * 9) * 0.14;
      tornadoBaseRing.scale.setScalar(sc);
      tornadoBaseRing.rotation.z -= dt * 6 * spinMult;
    }
    tornadoDebris.forEach(chip => {
      const ud = chip.userData;
      ud.h += ud.vH * dt * spinMult;
      if (ud.h > 1) ud.h -= 1;
      ud.angle += ud.vA * dt * spinMult;
      const rad = 0.55 + ud.h * 2.35 + ud.radOffset;
      chip.position.set(Math.cos(ud.angle) * rad, 0.35 + ud.h * 5.6, Math.sin(ud.angle) * rad);
      chip.rotation.set(ud.angle, ud.angle * 1.4, ud.h * 6);
    });
  }

  function ensureTapOverlay() {
    let ov = document.getElementById('ut-tornado-tap-overlay');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'ut-tornado-tap-overlay';
      ov.className = 'hidden fixed inset-0 z-40 flex items-end justify-center pb-20 sm:pb-24 select-none';
      ov.style.touchAction = 'manipulation';
      ov.innerHTML = `
        <div id="ut-tornado-tap-pill" class="px-5 py-2.5 rounded-full bg-gradient-to-r from-sky-500 via-cyan-500 to-indigo-600 text-white font-display font-black text-sm sm:text-lg border-3 border-white shadow-2xl animate-bounce pointer-events-none tracking-wide">
          🌪️ KETUK LAYAR UNTUK JATUHKAN DADU!
        </div>
      `;
      document.body.appendChild(ov);
    }
    return ov;
  }

  // Override animasi pelempar dadu dengan Angin Topan Tengah Arena
  animateDiceRoll = function (results) {
    return new Promise(resolve => {
      try {
        if (!Array.isArray(diceMeshes) || !diceMeshes.length) { resolve(); return; }
        const vortex = ensureTornado3D();
        if (!vortex) { resolve(); return; }

        hideOldShaker();
        isShakingDice = true;

        const activeCount = results.length;
        const safeY = typeof getCenterSafeDiceY === 'function' ? getCenterSafeDiceY() : 0.72;
        const baseY = Math.max(0.22, safeY - 0.15);
        const displayY = Math.max(safeY + 2.1, 3.6);

        const targetEulers = results.map(val => getDiceRotationForValue(val));
        const landingPositions = activeCount === 1
          ? [new THREE.Vector3(0, displayY, 0)]
          : [new THREE.Vector3(-1.32, displayY, 0.24), new THREE.Vector3(1.32, displayY, -0.24)];
        const extraSpins = [
          new THREE.Vector3(Math.PI * 4, Math.PI * 4, Math.PI * 2),
          new THREE.Vector3(Math.PI * 4, -Math.PI * 4, -Math.PI * 2)
        ];

        const isMabar = !!(window.Mabar && window.Mabar.isActive());
        const activePlayer = Array.isArray(players) ? players[currentPlayerIdx] : null;
        const isBotTurn = !isMabar && !!(activePlayer && activePlayer.isBot);
        const canHumanTap = isMabar ? (currentPlayerIdx === window.Mabar.mySlot) : !isBotTurn;

        if (Array.isArray(diceLandingRings)) diceLandingRings.forEach(r => { r.visible = false; });
        diceMeshes.forEach((d, idx) => {
          const active = idx < activeCount;
          d.visible = active;
          if (active) {
            d.position.set(0, baseY + 0.5, 0);
            d.scale.setScalar(0.4);
          } else {
            d.position.set(0, -50, 0);
          }
        });

        vortex.position.set(0, baseY, 0);
        vortex.scale.set(0.05, 0.05, 0.05);
        vortex.visible = true;
        setTornadoOpacity(1);

        if (autoCamera && typeof focusCameraOn === 'function') {
          focusCameraOn(new THREE.Vector3(0, displayY + 0.8, 0), new THREE.Vector3(0, 8.8, 10.6));
        }
        if (typeof sfx !== 'undefined') sfx.playChargeUp();
        if (typeof spawnShockwaveRing === 'function') spawnShockwaveRing(new THREE.Vector3(0, baseY + 0.15, 0), 0x38bdf8, 3.6, 0.55);

        const overlay = ensureTapOverlay();
        const pill = document.getElementById('ut-tornado-tap-pill');
        let phase = 'spin'; // 'spin' | 'drop'
        let startTs = null;
        let lastFrameTs = null;
        let dropStartTs = null;
        let lastRattleTs = 0;
        let b1Done = false, b2Done = false, settleDone = false;
        let resolved = false;
        const releasePos = [new THREE.Vector3(), new THREE.Vector3()];

        function cleanupListeners() {
          overlay.classList.add('hidden');
          overlay.style.pointerEvents = 'none';
          overlay.onpointerdown = null;
          window.removeEventListener('keydown', onKeyDrop);
        }

        function triggerDrop() {
          if (phase !== 'spin') return;
          phase = 'drop';
          dropStartTs = performance.now();
          cleanupListeners();

          for (let i = 0; i < activeCount; i++) {
            releasePos[i].copy(diceMeshes[i].position);
          }

          if (typeof sfx !== 'undefined') sfx.playShockwave();
          if (typeof screenShake !== 'undefined') screenShake = Math.max(screenShake, 0.18);
          if (typeof spawnShockwaveRing === 'function') {
            spawnShockwaveRing(new THREE.Vector3(0, displayY + 1.2, 0), 0x38bdf8, 4.4, 0.55);
          }
          if (typeof spawnBurstParticles === 'function') {
            spawnBurstParticles(new THREE.Vector3(0, displayY + 1.0, 0), 'dust', 22);
          }
          if (autoCamera && typeof focusCameraOn === 'function') {
            focusCameraOn(new THREE.Vector3(0, displayY, 0), new THREE.Vector3(0, 8.0, 5.8));
          }
        }

        function onKeyDrop(e) {
          if (e.code === 'Space' && phase === 'spin' && canHumanTap && startTs && (performance.now() - startTs) > 420) {
            e.preventDefault();
            triggerDrop();
          }
        }

        // Tampilkan instruksi ketuk layar setelah jeda 380ms agar klik "Lempar Dadu" tidak langsung menjatuhkan
        const armTimer = setTimeout(() => {
          if (phase !== 'spin' || resolved) return;
          if (canHumanTap) {
            if (pill) {
              pill.textContent = '🌪️ KETUK LAYAR UNTUK JATUHKAN DADU!';
              pill.className = 'px-5 py-2.5 rounded-full bg-gradient-to-r from-sky-500 via-cyan-500 to-indigo-600 text-white font-display font-black text-sm sm:text-lg border-3 border-white shadow-2xl animate-bounce pointer-events-none tracking-wide';
            }
            overlay.style.pointerEvents = 'auto';
            overlay.classList.remove('hidden');
            overlay.onpointerdown = (ev) => {
              ev.preventDefault();
              triggerDrop();
            };
            window.addEventListener('keydown', onKeyDrop);
          } else {
            if (pill) {
              pill.textContent = '🌪️ Angin topan memutar dadu...';
              pill.className = 'px-4 py-1.5 rounded-full bg-slate-900/80 text-sky-200 font-display font-bold text-xs sm:text-sm border-2 border-sky-400/60 shadow-lg pointer-events-none';
            }
            overlay.style.pointerEvents = 'none';
            overlay.classList.remove('hidden');
          }
        }, 380);

        // Pengaman auto-drop: Bot/lawan 1.25 detik, Mabar giliran sendiri 3.2 detik, Offline 6.5 detik
        const autoDropMs = canHumanTap ? (isMabar ? 3200 : 6500) : 1250;
        const autoDropTimer = setTimeout(() => {
          if (phase === 'spin' && !resolved) triggerDrop();
        }, autoDropMs);

        function finishAll() {
          if (resolved) return;
          resolved = true;
          clearTimeout(armTimer);
          clearTimeout(autoDropTimer);
          cleanupListeners();
          vortex.visible = false;
          isShakingDice = false;
          const finalScale = activeCount === 1 ? 1.55 : 1.35;
          for (let i = 0; i < activeCount; i++) {
            const d = diceMeshes[i];
            d.position.copy(landingPositions[i]);
            d.rotation.copy(targetEulers[i]);
            d.scale.setScalar(finalScale);
          }
          resolve();
        }

        function step(now) {
          if (resolved) return;
          if (startTs === null) { startTs = now; lastFrameTs = now; }
          const dt = Math.min(0.05, (now - lastFrameTs) / 1000);
          lastFrameTs = now;
          const elapsed = (now - startTs) / 1000;

          if (phase === 'spin') {
            // Fase 1 & 2: Topan membesar & dadu terbang berputar di dalam pusaran
            const growT = Math.min(1, elapsed / 0.45);
            const easeGrow = 1 - Math.pow(1 - growT, 3);
            vortex.scale.set(easeGrow, easeGrow, easeGrow);
            setTornadoOpacity(easeGrow);
            updateTornadoMotion(elapsed, dt, 1.15);

            if (now - lastRattleTs > 175) {
              lastRattleTs = now;
              if (typeof sfx !== 'undefined') sfx.playDiceRattle();
            }

            const orbitSpd = 6.8;
            for (let i = 0; i < activeCount; i++) {
              const d = diceMeshes[i];
              const ang = elapsed * orbitSpd + (i * Math.PI);
              const rad = (activeCount === 1 ? 0.65 : 1.25) * easeGrow;
              const targetH = displayY + 1.45 + Math.sin(elapsed * 4.5 + i * 2.1) * 0.52;
              const curY = THREE.MathUtils.lerp(baseY + 0.4, targetH, easeGrow);

              d.position.set(Math.cos(ang) * rad, curY, Math.sin(ang) * rad);
              d.rotation.x += dt * 11.5;
              d.rotation.y += dt * 13.0;
              d.rotation.z += dt * 8.5;
              d.scale.setScalar(THREE.MathUtils.lerp(0.45, 1.18, easeGrow));
            }
            requestAnimationFrame(step);
          } else {
            // Fase 3: Topan pecah & dadu jatuh memantul ke tengah arena
            const dropDur = 980;
            const p = Math.max(0, Math.min(1, (now - dropStartTs) / dropDur));

            // Topan meledak melebar lalu menghilang halus di 38% awal
            if (p < 0.38) {
              const fadeP = p / 0.38;
              const burstSc = 1 + fadeP * 0.85;
              vortex.scale.set(burstSc, Math.max(0.2, 1 - fadeP * 0.65), burstSc);
              setTornadoOpacity(1 - fadeP);
              updateTornadoMotion(elapsed, dt, 1.8);
            } else {
              vortex.visible = false;
            }

            const xzEase = 1 - Math.pow(1 - Math.min(1, p / 0.72), 2.5);
            const rotEase = 1 - Math.pow(1 - Math.min(1, p / 0.88), 3);
            const rem = 1 - rotEase;
            const finalScale = activeCount === 1 ? 1.55 : 1.35;

            let bounceAdd = 0;
            let fallFrac = 1;
            if (p < 0.44) {
              const fp = p / 0.44;
              fallFrac = fp * fp; // Percepatan gravitasi jatuh
              bounceAdd = Math.sin(fp * Math.PI) * 0.65;
            } else if (p < 0.72) {
              if (!b1Done) {
                b1Done = true;
                if (typeof sfx !== 'undefined') sfx.playDiceBounce(1.0);
                if (typeof spawnBurstParticles === 'function') spawnBurstParticles(new THREE.Vector3(0, displayY - 0.3, 0), 'dust', 10);
              }
              const bp = (p - 0.44) / 0.28;
              bounceAdd = Math.sin(bp * Math.PI) * 1.40;
            } else if (p < 0.90) {
              if (!b2Done) {
                b2Done = true;
                if (typeof sfx !== 'undefined') sfx.playDiceBounce(0.55);
              }
              const bp = (p - 0.72) / 0.18;
              bounceAdd = Math.sin(bp * Math.PI) * 0.42;
            } else {
              if (!settleDone) {
                settleDone = true;
                if (typeof sfx !== 'undefined') sfx.playDiceBounce(0.3);
                if (typeof spawnBurstParticles === 'function') spawnBurstParticles(new THREE.Vector3(0, displayY, 0), 'ladder', 22);
                if (Array.isArray(diceLandingRings)) {
                  for (let i = 0; i < activeCount; i++) {
                    const ring = diceLandingRings[i];
                    if (ring) {
                      ring.position.set(landingPositions[i].x, displayY - 0.62, landingPositions[i].z);
                      ring.visible = true;
                    }
                  }
                }
              }
            }

            const popScale = p >= 0.90
              ? finalScale + Math.sin(((p - 0.90) / 0.10) * Math.PI) * 0.20
              : THREE.MathUtils.lerp(1.18, finalScale, Math.min(1, p / 0.90));

            for (let i = 0; i < activeCount; i++) {
              const d = diceMeshes[i];
              const curX = THREE.MathUtils.lerp(releasePos[i].x, landingPositions[i].x, xzEase);
              const curZ = THREE.MathUtils.lerp(releasePos[i].z, landingPositions[i].z, xzEase);
              const baseFallY = THREE.MathUtils.lerp(releasePos[i].y, landingPositions[i].y, fallFrac);

              d.position.set(curX, baseFallY + bounceAdd, curZ);
              d.rotation.set(
                targetEulers[i].x + extraSpins[i].x * rem,
                targetEulers[i].y + extraSpins[i].y * rem,
                targetEulers[i].z + extraSpins[i].z * rem
              );
              d.scale.setScalar(popScale);
            }

            if (p < 1) requestAnimationFrame(step);
            else finishAll();
          }
        }

        requestAnimationFrame(step);
      } catch (err) {
        console.error('Tornado dice err:', err);
        isShakingDice = false;
        resolve();
      }
    });
  };

  window.addEventListener('load', () => {
    setTimeout(() => {
      hideOldShaker();
      ensureTornado3D();
      if (typeof resetDiceToCup === 'function') resetDiceToCup(false);
    }, 320);
  });
})();

// =========================================================================
// POLISH PACK: SUARA ANGIN TOPAN + NAGA 3D DETAIL + GERAKAN TRANSFORMER
// & ANIMASI JALAN NATURAL (MENAPAK TANAH, RODA BERPUTAR, ANTI-KAKU)
// =========================================================================
(function applyAudioDragonAndWalkPolish() {
  if (window.__UT3D_POLISH_PACK_LOADED) return;
  window.__UT3D_POLISH_PACK_LOADED = true;

  // =======================================================================
  // 1. SUARA ANGIN TOPAN BERHEMBUS (WEB AUDIO API — HALUS & REALISTIS)
  // =======================================================================
  const windAudio = {
    ctx: null,
    noiseBuf: null,
    active: false,
    masterGain: null,
    nodes: [],
    stopWatchdog: null
  };

  function getWindAudioCtx() {
    if (typeof sfx !== 'undefined' && sfx && sfx.ctx) return sfx.ctx;
    if (!windAudio.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) windAudio.ctx = new AC();
    }
    return windAudio.ctx;
  }

  function getNoiseBuffer(ctx) {
    if (windAudio.noiseBuf && windAudio.noiseBuf.sampleRate === ctx.sampleRate) {
      return windAudio.noiseBuf;
    }
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    // Pink-ish noise agar deru angin terdengar hangat & dalam (tidak cempreng)
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.12) * 1.8));
    }
    windAudio.noiseBuf = buf;
    return buf;
  }

  function startTornadoWindSound() {
    if (typeof sfx !== 'undefined' && sfx.muted) return;
    const ctx = getWindAudioCtx();
    if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});

    if (windAudio.active) {
      clearTimeout(windAudio.stopWatchdog);
      windAudio.stopWatchdog = setTimeout(() => stopTornadoWindSound(false), 460);
      return;
    }

    try {
      const now = ctx.currentTime;
      const noiseBuf = getNoiseBuffer(ctx);

      const master = ctx.createGain();
      master.gain.setValueAtTime(0.001, now);
      master.gain.linearRampToValueAtTime(0.32, now + 0.28);
      master.connect(ctx.destination);

      // Lapisan 1: Deru pusaran angin utama (bandpass berayun naik-turun)
      const srcMain = ctx.createBufferSource();
      srcMain.buffer = noiseBuf;
      srcMain.loop = true;

      const bpMain = ctx.createBiquadFilter();
      bpMain.type = 'bandpass';
      bpMain.frequency.setValueAtTime(340, now);
      bpMain.Q.setValueAtTime(2.6, now);

      const lfoSwirl = ctx.createOscillator();
      lfoSwirl.type = 'sine';
      lfoSwirl.frequency.setValueAtTime(1.55, now);
      const lfoSwirlDepth = ctx.createGain();
      lfoSwirlDepth.gain.setValueAtTime(190, now);
      lfoSwirl.connect(lfoSwirlDepth);
      lfoSwirlDepth.connect(bpMain.frequency);

      // Lapisan 2: Siulan angin kencang (howling high wind)
      const bpHowl = ctx.createBiquadFilter();
      bpHowl.type = 'bandpass';
      bpHowl.frequency.setValueAtTime(760, now);
      bpHowl.Q.setValueAtTime(7.5, now);

      const lfoHowl = ctx.createOscillator();
      lfoHowl.type = 'triangle';
      lfoHowl.frequency.setValueAtTime(0.85, now);
      const lfoHowlDepth = ctx.createGain();
      lfoHowlDepth.gain.setValueAtTime(220, now);
      lfoHowl.connect(lfoHowlDepth);
      lfoHowlDepth.connect(bpHowl.frequency);

      const howlGain = ctx.createGain();
      howlGain.gain.setValueAtTime(0.28, now);

      // Lapisan 3: Gemuruh bawah topan (low rumble)
      const lpRumble = ctx.createBiquadFilter();
      lpRumble.type = 'lowpass';
      lpRumble.frequency.setValueAtTime(145, now);
      const rumbleGain = ctx.createGain();
      rumbleGain.gain.setValueAtTime(0.65, now);

      srcMain.connect(bpMain);
      bpMain.connect(master);

      srcMain.connect(bpHowl);
      bpHowl.connect(howlGain);
      howlGain.connect(master);

      srcMain.connect(lpRumble);
      lpRumble.connect(rumbleGain);
      rumbleGain.connect(master);

      srcMain.start(now);
      lfoSwirl.start(now);
      lfoHowl.start(now);

      windAudio.active = true;
      windAudio.masterGain = master;
      windAudio.nodes = [srcMain, lfoSwirl, lfoHowl];
      clearTimeout(windAudio.stopWatchdog);
      windAudio.stopWatchdog = setTimeout(() => stopTornadoWindSound(false), 500);
    } catch (e) {}
  }

  function stopTornadoWindSound(withWhooshGust = true) {
    clearTimeout(windAudio.stopWatchdog);
    if (!windAudio.active) return;
    windAudio.active = false;

    const ctx = getWindAudioCtx();
    const master = windAudio.masterGain;
    const nodes = windAudio.nodes;
    windAudio.masterGain = null;
    windAudio.nodes = [];

    if (ctx && master) {
      const now = ctx.currentTime;
      try {
        master.gain.cancelScheduledValues(now);
        master.gain.setValueAtTime(Math.max(0.001, master.gain.value), now);
        if (withWhooshGust) {
          // Hembusan puncak singkat saat topan pecah lalu meluruh halus
          master.gain.linearRampToValueAtTime(0.42, now + 0.06);
          master.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
        } else {
          master.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        }
      } catch (e) {}
      setTimeout(() => {
        nodes.forEach(n => { try { n.stop(); n.disconnect(); } catch (e) {} });
        try { master.disconnect(); } catch (e) {}
      }, 420);
    } else {
      nodes.forEach(n => { try { n.stop(); } catch (e) {} });
    }
  }

  // Ganti bunyi kocokan dadu dengan penjaga hembusan angin topan
  if (typeof sfx !== 'undefined' && sfx) {
    sfx.playDiceRattle = function () {
      startTornadoWindSound();
    };
    const _origShock = typeof sfx.playShockwave === 'function' ? sfx.playShockwave.bind(sfx) : null;
    sfx.playShockwave = function () {
      if (typeof isShakingDice !== 'undefined' && isShakingDice && windAudio.active) {
        stopTornadoWindSound(true);
      }
      if (_origShock) _origShock();
    };
  }

  // Bungkus animateDiceRoll agar angin topan langsung berhembus sejak detik 0 & berhenti rapi
  if (typeof animateDiceRoll === 'function') {
    const _origRoll = animateDiceRoll;
    animateDiceRoll = async function (results) {
      startTornadoWindSound();
      try {
        return await _origRoll(results);
      } finally {
        stopTornadoWindSound(false);
      }
    };
  }

  // =======================================================================
  // 2. PEROMBAKAN NAGA 3D DI ARENA KERAJAAN NAGA (BIAR JAUH LEBIH MIRIP NAGA)
  // =======================================================================
  const DRAGON_PALETTES = [
    { scale: 0xb91c1c, dark: 0x7f1d1d, belly: 0xfbbf24, wing: 0xf97316, horn: 0x1e293b, eye: 0xfef08a }, // Naga Api Merah
    { scale: 0x15803d, dark: 0x14532d, belly: 0xd9f99d, wing: 0x22c55e, horn: 0x292524, eye: 0xfacc15 }, // Naga Zamrud
    { scale: 0x334155, dark: 0x0f172a, belly: 0xf59e0b, wing: 0xdc2626, horn: 0xe2e8f0, eye: 0xef4444 }, // Naga Obsidian
    { scale: 0x1d4ed8, dark: 0x1e3a8a, belly: 0x7dd3fc, wing: 0x38bdf8, horn: 0x0f172a, eye: 0xfef08a }  // Naga Biru
  ];

  function createDragonWingMembrane(sideSign, wingMat, boneMat, hornMat) {
    const pivot = new THREE.Group();

    // Lengan sayap atas (mengarah ke luar & sedikit ke atas)
    const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 1.45, 8), boneMat);
    upperArm.rotation.z = sideSign * (Math.PI / 2 - 0.30);
    upperArm.position.set(sideSign * 0.68, 0.24, 0.05);
    pivot.add(upperArm);

    // Sendi siku sayap + cakar ibu jari sayap
    const elbowX = sideSign * 1.32;
    const elbowY = 0.44;
    const elbowZ = 0.16;

    const thumbClaw = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.34, 6), hornMat);
    thumbClaw.rotation.x = Math.PI / 3;
    thumbClaw.rotation.z = -sideSign * 0.35;
    thumbClaw.position.set(elbowX + sideSign * 0.06, elbowY + 0.14, elbowZ + 0.16);
    pivot.add(thumbClaw);

    // 3 Tulang jari sayap kelelawar membentang ke luar & belakang
    const tips = [
      new THREE.Vector3(sideSign * 3.10, 0.62, -0.35),
      new THREE.Vector3(sideSign * 2.55, 0.18, -1.55),
      new THREE.Vector3(sideSign * 1.35, -0.10, -1.90)
    ];
    const elbowVec = new THREE.Vector3(elbowX, elbowY, elbowZ);

    tips.forEach(tip => {
      const dir = new THREE.Vector3().subVectors(tip, elbowVec);
      const len = dir.length();
      const finger = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.065, len, 6), boneMat);
      finger.position.copy(elbowVec).addScaledVector(dir, 0.5);
      finger.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
      pivot.add(finger);
    });

    // Selaput sayap kelelawar (3 panel segitiga melengkung dari tulang ke badan)
    const rootBack = new THREE.Vector3(sideSign * 0.18, -0.10, -1.15);
    const rootFront = new THREE.Vector3(0, 0, 0.05);
    const verts = new Float32Array([
      // Panel 1: rootFront -> elbow -> tip0
      rootFront.x, rootFront.y, rootFront.z,  elbowVec.x, elbowVec.y, elbowVec.z,  tips[0].x, tips[0].y, tips[0].z,
      // Panel 2: elbow -> tip1 -> tip0
      elbowVec.x, elbowVec.y, elbowVec.z,     tips[1].x, tips[1].y, tips[1].z,     tips[0].x, tips[0].y, tips[0].z,
      // Panel 3: elbow -> tip2 -> tip1
      elbowVec.x, elbowVec.y, elbowVec.z,     tips[2].x, tips[2].y, tips[2].z,     tips[1].x, tips[1].y, tips[1].z,
      // Panel 4: rootFront -> rootBack -> elbow
      rootFront.x, rootFront.y, rootFront.z,  rootBack.x, rootBack.y, rootBack.z,  elbowVec.x, elbowVec.y, elbowVec.z,
      // Panel 5: rootBack -> tip2 -> elbow
      rootBack.x, rootBack.y, rootBack.z,     tips[2].x, tips[2].y, tips[2].z,     elbowVec.x, elbowVec.y, elbowVec.z
    ]);
    const memGeo = new THREE.BufferGeometry();
    memGeo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
    memGeo.computeVertexNormals();
    const membrane = new THREE.Mesh(memGeo, wingMat);
    pivot.add(membrane);

    return pivot;
  }

  function rebuildDragonMeshInside(dr, idx) {
    // Ukur tinggi/bentang naga lama agar proporsinya tetap pas di arena
    let scaleFactor = 1.0;
    try {
      const oldBox = new THREE.Box3().setFromObject(dr);
      const oldSize = new THREE.Vector3();
      oldBox.getSize(oldSize);
      const maxDim = Math.max(oldSize.x, oldSize.y, oldSize.z);
      if (maxDim > 0.8 && maxDim < 20) {
        scaleFactor = THREE.MathUtils.clamp(maxDim / 5.4, 0.55, 1.55);
      }
    } catch (e) {}

    // Bersihkan model kotak lama di dalam grup dr
    while (dr.children.length) dr.remove(dr.children[0]);

    const pal = DRAGON_PALETTES[idx % DRAGON_PALETTES.length];
    const scaleMat = new THREE.MeshStandardMaterial({ color: pal.scale, roughness: 0.36, metalness: 0.22 });
    const darkMat = new THREE.MeshStandardMaterial({ color: pal.dark, roughness: 0.42, metalness: 0.28 });
    const bellyMat = new THREE.MeshStandardMaterial({ color: pal.belly, roughness: 0.45, metalness: 0.15 });
    const hornMat = new THREE.MeshStandardMaterial({ color: pal.horn, roughness: 0.32, metalness: 0.35 });
    const fangMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.18 });
    const eyeMat = new THREE.MeshStandardMaterial({ color: pal.eye, emissive: pal.eye, emissiveIntensity: 0.9 });
    const throatMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
    const wingMat = new THREE.MeshStandardMaterial({
      color: pal.wing,
      emissive: pal.dark,
      emissiveIntensity: 0.22,
      roughness: 0.45,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.88
    });

    const root = new THREE.Group();
    root.scale.setScalar(scaleFactor);
    dr.add(root);

    // 1. Tubuh Naga Berotot + Sisik Perut Emas + Duri Punggung
    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.76, 16, 14), scaleMat);
    chest.scale.set(0.92, 0.88, 1.38);
    chest.position.set(0, 0.05, 0.15);
    root.add(chest);

    const hip = new THREE.Mesh(new THREE.SphereGeometry(0.58, 14, 12), scaleMat);
    hip.scale.set(0.86, 0.82, 1.25);
    hip.position.set(0, -0.05, -0.95);
    root.add(hip);

    for (let i = 0; i < 6; i++) {
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.78 - i * 0.05, 0.10, 0.34), bellyMat);
      plate.position.set(0, -0.54 + i * 0.02, 0.85 - i * 0.34);
      plate.rotation.x = 0.08;
      root.add(plate);
    }

    for (let i = 0; i < 6; i++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.36 - i * 0.025, 5), darkMat);
      spike.rotation.x = -0.45;
      spike.position.set(0, 0.72 - i * 0.05, 0.75 - i * 0.36);
      root.add(spike);
    }

    // 2. Leher Panjang Melengkung (S-Curve) + Kepala Naga + Rahang Bergerak
    const neckGroup = new THREE.Group();
    neckGroup.position.set(0, 0.25, 1.05);
    root.add(neckGroup);

    const neckCoords = [
      { y: 0.18, z: 0.22, r: 0.44 },
      { y: 0.50, z: 0.56, r: 0.38 },
      { y: 0.86, z: 0.82, r: 0.33 },
      { y: 1.18, z: 1.04, r: 0.30 }
    ];
    neckCoords.forEach((nc, i) => {
      const seg = new THREE.Mesh(new THREE.SphereGeometry(nc.r, 12, 10), scaleMat);
      seg.scale.set(0.88, 0.95, 1.25);
      seg.position.set(0, nc.y, nc.z);
      const nBelly = new THREE.Mesh(new THREE.BoxGeometry(nc.r * 0.95, 0.10, 0.28), bellyMat);
      nBelly.position.set(0, nc.y - nc.r * 0.72, nc.z + 0.08);
      nBelly.rotation.x = -0.62;
      const nSpike = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.28, 5), darkMat);
      nSpike.position.set(0, nc.y + nc.r * 0.88, nc.z - 0.10);
      nSpike.rotation.x = -0.75;
      neckGroup.add(seg, nBelly, nSpike);
    });

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.32, 1.28);
    neckGroup.add(headGroup);

    // Tengkorak + Moncong Panjang + Lubang Hidung + Alis Garang
    const skull = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.46, 0.74), scaleMat);
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.28, 0.86), scaleMat);
    snout.position.set(0, -0.02, 0.64);
    const noseBridge = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 5), hornMat);
    noseBridge.position.set(0, 0.18, 0.94);
    noseBridge.rotation.x = -0.35;
    headGroup.add(skull, snout, noseBridge);

    [-0.14, 0.14].forEach(nx => {
      const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), darkMat);
      nostril.position.set(nx, 0.06, 1.02);
      headGroup.add(nostril);
    });

    // Mata Naga Menyala + Alis Tajam
    [-0.28, 0.28].forEach(ex => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.10, 10, 10), eyeMat);
      eye.scale.set(0.85, 0.75, 1.2);
      eye.position.set(ex, 0.10, 0.24);
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.34), darkMat);
      brow.position.set(ex * 1.04, 0.21, 0.24);
      brow.rotation.z = ex < 0 ? -0.26 : 0.26;
      headGroup.add(eye, brow);
    });

    // 2 Tanduk Besar Melengkung ke Belakang + Duri Pipi
    [-0.24, 0.24].forEach(hx => {
      const horn1 = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.78, 8), hornMat);
      horn1.rotation.x = -1.18;
      horn1.rotation.z = hx < 0 ? 0.26 : -0.26;
      horn1.position.set(hx * 1.15, 0.38, -0.32);

      const cheekSpike = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.42, 6), hornMat);
      cheekSpike.rotation.x = -1.35;
      cheekSpike.rotation.z = hx < 0 ? 0.45 : -0.45;
      cheekSpike.position.set(hx * 1.55, -0.02, -0.24);
      headGroup.add(horn1, cheekSpike);
    });

    // Gigi Taring Atas
    [-0.17, -0.07, 0.07, 0.17].forEach((fx, i) => {
      const fang = new THREE.Mesh(new THREE.ConeGeometry(0.036, i === 0 || i === 3 ? 0.16 : 0.11, 6), fangMat);
      fang.rotation.x = Math.PI;
      fang.position.set(fx, -0.18, 0.88 - Math.abs(fx) * 0.4);
      headGroup.add(fang);
    });

    // Rahang Bawah Bergerak (terbuka lebar saat sembur api!)
    const jawGroup = new THREE.Group();
    jawGroup.position.set(0, -0.18, 0.18);
    const lowerJaw = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.15, 0.80), darkMat);
    lowerJaw.position.set(0, -0.05, 0.42);
    const throatGlow = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), throatMat);
    throatGlow.position.set(0, 0.03, 0.26);
    jawGroup.add(lowerJaw, throatGlow);
    [-0.13, 0.13].forEach(fx => {
      const lFang = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.12, 6), fangMat);
      lFang.position.set(fx, 0.06, 0.72);
      jawGroup.add(lFang);
    });
    headGroup.add(jawGroup);

    // Titik keluarnya semburan api tepat di mulut
    const mouthRef = new THREE.Object3D();
    mouthRef.position.set(0, -0.12, 1.12);
    headGroup.add(mouthRef);

    // 3. Sayap Kelelawar Kiri & Kanan (Kompatibel penuh dengan animate() game.js!)
    const wingL = createDragonWingMembrane(-1, wingMat, scaleMat, hornMat);
    wingL.position.set(-0.56, 0.48, 0.34);
    const wingR = createDragonWingMembrane(1, wingMat, scaleMat, hornMat);
    wingR.position.set( 0.56, 0.48, 0.34);
    root.add(wingL, wingR);

    // 4. Ekor Panjang Meruncing + Duri + Ujung Tombak (Bisa Mengibas)
    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, -0.08, -1.45);
    root.add(tailPivot);

    for (let i = 0; i < 6; i++) {
      const r = Math.max(0.11, 0.42 - i * 0.058);
      const tSeg = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), scaleMat);
      tSeg.scale.set(0.9, 0.85, 1.45);
      tSeg.position.set(0, -i * 0.04, -i * 0.44);
      const tSpike = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.22 - i * 0.02, 5), darkMat);
      tSpike.rotation.x = -0.5;
      tSpike.position.set(0, r * 0.85 - i * 0.04, -i * 0.44);
      tailPivot.add(tSeg, tSpike);
    }
    const tailBlade = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.65, 4), hornMat);
    tailBlade.rotation.x = -Math.PI / 2;
    tailBlade.scale.set(1.1, 1.0, 0.35);
    tailBlade.position.set(0, -0.22, -2.72);
    tailPivot.add(tailBlade);

    // 5. 4 Kaki Naga Berotot + Cakar Tajam
    [[-0.56, -0.35, 0.58], [0.56, -0.35, 0.58], [-0.48, -0.38, -0.82], [0.48, -0.38, -0.82]].forEach(([lx, ly, lz]) => {
      const leg = new THREE.Group();
      leg.position.set(lx, ly, lz);
      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.56, 8), darkMat);
      thigh.rotation.x = 0.25;
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.14, 0.34), scaleMat);
      foot.position.set(0, -0.28, 0.12);
      leg.add(thigh, foot);
      [-0.08, 0, 0.08].forEach(cx => {
        const claw = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.18, 5), hornMat);
        claw.rotation.x = Math.PI / 2.4;
        claw.position.set(cx, -0.30, 0.32);
        leg.add(claw);
      });
      root.add(leg);
    });

    // Simpan referensi yang dipakai loop utama game.js + animasi tambahan
    dr.userData.wingL = wingL;
    dr.userData.wingR = wingR;
    dr.userData.mouthRef = mouthRef;
    dr.userData._jaw = jawGroup;
    dr.userData._neck = neckGroup;
    dr.userData._tail = tailPivot;
    dr.userData._dragonUpgraded = true;
  }

  function upgradeAllArenaDragons() {
    if (typeof dragonsList === 'undefined' || !Array.isArray(dragonsList)) return;
    dragonsList.forEach((dr, idx) => {
      if (dr && !dr.userData._dragonUpgraded) {
        rebuildDragonMeshInside(dr, idx);
      }
    });
  }

  if (typeof applyTheme === 'function') {
    const _origApplyThemeDrag = applyTheme;
    applyTheme = function (themeId) {
      _origApplyThemeDrag(themeId);
      setTimeout(upgradeAllArenaDragons, 30);
    };
  }

  // Loop animasi tambahan naga: kibasan ekor, anggukan leher, dan buka rahang saat sembur api
  function dragonExtraAnimLoop(now) {
    requestAnimationFrame(dragonExtraAnimLoop);
    if (typeof dragonsList === 'undefined' || !Array.isArray(dragonsList)) return;
    const t = now * 0.001;
    dragonsList.forEach((dr, idx) => {
      if (!dr || !dr.userData || !dr.userData._dragonUpgraded) return;
      const ud = dr.userData;
      if (ud._tail) {
        ud._tail.rotation.y = Math.sin(t * 3.2 + idx * 1.7) * 0.24;
        ud._tail.rotation.x = Math.cos(t * 2.4 + idx) * 0.08;
      }
      if (ud._neck) {
        ud._neck.rotation.x = Math.sin(t * 2.5 + idx) * 0.08;
      }
      if (ud._jaw) {
        const isBreathing = (ud.breathDuration || 0) > 0;
        const targetOpen = isBreathing ? 0.62 : (0.10 + Math.sin(t * 3.0 + idx) * 0.04);
        ud._jaw.rotation.x = THREE.MathUtils.lerp(ud._jaw.rotation.x, targetOpen, 0.18);
      }
    });
  }

  // =======================================================================
  // 3 & 4. PERBAIKAN GERAKAN TRANSFORMER (MOBIL vs ROBOT) & ANIMASI JALAN
  // =======================================================================
  function isPlayerVehicleMode(player) {
    if (!player || !player.char) return false;
    const ch = player.char;
    const isTfCar = !!ch.isTransformer && !(player.evoLevel > 0);
    return !!ch.isCar || !!ch.isHotWheels || isTfCar;
  }

  function isPlayerHeavyRobotOrDino(player) {
    if (!player || !player.char) return false;
    const ch = player.char;
    return (!!ch.isTransformer && player.evoLevel > 0) || !!ch.isDino;
  }

  function isPlayerFlyerMode(player) {
    if (!player || !player.char) return false;
    const ch = player.char;
    return !!ch.isDragon
      || ch.id === 'ironman'
      || ch.id === 'thor'
      || (ch.id === 'charmander' && player.evoLevel > 0)
      || (ch.id === 'bbb_taufan' && player.evoLevel > 0);
  }

  function collectVehicleWheels(mesh) {
    if (!mesh) return [];
    if (Array.isArray(mesh.userData._cachedWheels)) return mesh.userData._cachedWheels;
    const wheels = [];
    mesh.traverse(obj => {
      if (!obj.isMesh || !obj.geometry) return;
      if (obj.geometry.type === 'CylinderGeometry' && obj.position.y > 0.04 && obj.position.y < 0.34 && Math.abs(obj.position.x) > 0.18) {
        wheels.push(obj);
      }
    });
    mesh.userData._cachedWheels = wheels;
    return wheels;
  }

  function resetLimbsNeutral(mesh) {
    if (!mesh || !mesh.userData) return;
    const ud = mesh.userData;
    if (ud.armL) ud.armL.rotation.set(0, 0, 0);
    if (ud.armR) ud.armR.rotation.set(0, 0, 0);
    if (ud.legL) ud.legL.rotation.set(0, 0, 0);
    if (ud.legR) ud.legR.rotation.set(0, 0, 0);
    if (ud.bandTail) ud.bandTail.rotation.set(0, 0, 0);
  }

  // Override animateHop (langkah 1 kotak / bonus / mundur)
  animateHop = function (player, targetPos, duration = 240, stepIdx = 0, totalSteps = 1) {
    return new Promise(resolve => {
      const startPos = player.mesh.position.clone();
      const dx = targetPos.x - startPos.x, dz = targetPos.z - startPos.z;
      const targetYaw = (Math.abs(dx) > 0.01 || Math.abs(dz) > 0.01) ? Math.atan2(dx, dz) : player.mesh.rotation.y;
      player.mesh.rotation.order = 'YXZ';
      const startYaw = player.mesh.rotation.y;
      const deltaYaw = Math.atan2(Math.sin(targetYaw - startYaw), Math.cos(targetYaw - startYaw));

      const isVehicle = isPlayerVehicleMode(player);
      const isHeavy = isPlayerHeavyRobotOrDino(player);
      const isFlyer = isPlayerFlyerMode(player);
      const isNaruto = !!player.char.isNaruto;
      const ud = player.mesh.userData || {};
      const hasLegs = !!(ud.legL && ud.legR);
      const wheels = isVehicle ? collectVehicleWheels(player.mesh) : [];
      const baseScale = player.evoLevel >= 2 ? 1.24 : (player.evoLevel === 1 ? 1.15 : 1.0);
      const actualDuration = Math.max(230, Math.round(duration * 1.15));

      if (isVehicle) { if (stepIdx % 2 === 0 && typeof sfx !== 'undefined') sfx.playCarNos(); }
      else if (isFlyer) { if (stepIdx % 2 === 0 && typeof sfx !== 'undefined') sfx.playDragonFly(); }
      else if (typeof sfx !== 'undefined') { sfx.playHop(); }

      let startTime = null, lastNow = null;

      function step(now) {
        if (startTime === null) { startTime = now; lastNow = now; }
        const dt = Math.min(0.05, (now - lastNow) / 1000);
        lastNow = now;
        const t = Math.max(0, Math.min(1, (now - startTime) / actualDuration));
        const moveT = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

        const curGroundY = THREE.MathUtils.lerp(startPos.y, targetPos.y, moveT);
        const curX = THREE.MathUtils.lerp(startPos.x, targetPos.x, moveT);
        const curZ = THREE.MathUtils.lerp(startPos.z, targetPos.z, moveT);
        const curYaw = startYaw + deltaYaw * Math.min(1, t * 2.8);
        const forward = new THREE.Vector3(Math.sin(curYaw), 0, Math.cos(curYaw)).normalize();
        if (!isBattleVSActive && typeof updateChaseCamera === 'function') updateChaseCamera(player, forward);

        if (isVehicle) {
          wheels.forEach(w => { w.rotation.x += dt * 16; });
          player.mesh.position.set(curX, curGroundY, curZ);
          player.mesh.rotation.set(0, curYaw, 0);
          player.mesh.scale.setScalar(baseScale);
        } else if (isFlyer) {
          player.mesh.position.set(curX, curGroundY + 0.55 + Math.sin(t * Math.PI) * 0.35, curZ);
          player.mesh.rotation.set(0.22, curYaw, 0);
          player.mesh.scale.setScalar(baseScale);
        } else if (hasLegs || isHeavy || isNaruto) {
          // Langkah jalan kaki natural (tidak loncat tinggi melar)
          const stride = t * Math.PI * 2;
          const stepBob = Math.abs(Math.sin(stride)) * (isHeavy ? 0.08 : 0.13);
          player.mesh.position.set(curX, curGroundY + stepBob, curZ);
          player.mesh.rotation.set(isNaruto ? 0.36 : 0.08, curYaw, Math.sin(stride) * 0.05);
          player.mesh.scale.setScalar(baseScale);
          if (ud.legL && ud.legR) {
            ud.legL.rotation.x = Math.sin(stride) * 0.65;
            ud.legR.rotation.x = -Math.sin(stride) * 0.65;
          }
          if (ud.armL && ud.armR) {
            if (isNaruto) {
              ud.armL.rotation.set(1.05, 0, -0.15);
              ud.armR.rotation.set(1.05, 0,  0.15);
            } else {
              ud.armL.rotation.x = -Math.sin(stride) * 0.50;
              ud.armR.rotation.x =  Math.sin(stride) * 0.50;
            }
          }
        } else {
          // Karakter chibi tanpa sendi kaki: lompatan mungil rapi
          const hopY = Math.sin(t * Math.PI) * 0.44;
          player.mesh.position.set(curX, curGroundY + hopY, curZ);
          player.mesh.rotation.set(0.06, curYaw, 0);
          const sy = 1 + Math.sin(t * Math.PI) * 0.07;
          const sxz = 1 / Math.sqrt(sy);
          player.mesh.scale.set(baseScale * sxz, baseScale * sy, baseScale * sxz);
        }

        if (t < 1) requestAnimationFrame(step);
        else {
          player.mesh.position.copy(targetPos);
          player.mesh.rotation.set(0, targetYaw, 0);
          player.mesh.scale.setScalar(baseScale);
          resetLimbsNeutral(player.mesh);
          resolve();
        }
      }
      requestAnimationFrame(step);
    });
  };

  // Override animateSmoothPath (gerakan utama saat melangkah sesuai dadu)
  animateSmoothPath = function (player, stepTiles) {
    return new Promise(resolve => {
      if (!stepTiles || !stepTiles.length) { resolve(); return; }

      const startPos = player.mesh.position.clone();
      const lastTile = stepTiles[stepTiles.length - 1];
      const endPos = getPlayerSlotPosition(lastTile, currentPlayerIdx);

      const waypoints = [startPos];
      for (let i = 0; i < stepTiles.length - 1; i++) {
        waypoints.push(getTilePosition(stepTiles[i]));
      }
      waypoints.push(endPos);

      // Tension 0.25 menjaga jalur tetap rapi di atas kotak saat belok ujung baris
      const curve = new THREE.CatmullRomCurve3(waypoints, false, 'centripetal', 0.25);
      const totalSteps = stepTiles.length;

      const isVehicle = isPlayerVehicleMode(player);
      const isHeavy = isPlayerHeavyRobotOrDino(player);
      const isFlyer = isPlayerFlyerMode(player);
      const isHoverboard = player.char.id === 'bbb_taufan' && player.evoLevel > 0;
      const isNarutoRunner = !!player.char.isNaruto;
      const isSpidey = player.char.id === 'spiderman';
      const isHulk = player.char.id === 'hulk';
      const isGugu = !!player.char.isGugu;
      const isPokemon = !!player.char.isPokemon;
      const ud = player.mesh.userData || {};
      const hasLegs = !!(ud.legL && ud.legR);
      const wheels = isVehicle ? collectVehicleWheels(player.mesh) : [];
      const baseScale = player.evoLevel >= 2 ? 1.24 : (player.evoLevel === 1 ? 1.15 : 1.0);

      let msPerTile = 510;
      if (isVehicle) msPerTile = 440;
      else if (isNarutoRunner) msPerTile = 470;
      else if (isFlyer) msPerTile = 500;
      else if (isHeavy) msPerTile = 550;
      else if (isHulk) msPerTile = 590;

      const totalDuration = Math.max(400, totalSteps * msPerTile);
      if (isGugu && ud.snowboard) ud.snowboard.visible = true;

      player.mesh.rotation.order = 'YXZ';
      const initTan = curve.getTangentAt(0.01);
      let curYaw = Math.atan2(initTan.x, initTan.z);
      let driftAngle = 0;
      let startTime = null, lastNow = null, lastTrail = 0, lastDriftSfx = 0, lastSoundStep = -1, lastHulkStep = -1;

      function playStepAudio(stepIdx) {
        if (typeof sfx === 'undefined') return;
        if (isVehicle) { if (stepIdx % 2 === 0) sfx.playCarNos(); }
        else if (isNarutoRunner || isHoverboard) { if (stepIdx % 2 === 0) sfx.playSnowSlide(); }
        else if (player.char.isDragon || (player.char.id === 'charmander' && player.evoLevel > 0)) { if (stepIdx % 2 === 0) sfx.playDragonFly(); }
        else if (player.char.id === 'ironman') { if (stepIdx % 2 === 0) sfx.playRepulsor(); }
        else if (player.char.id === 'thor') { if (stepIdx % 2 === 0) sfx.playThunder(); }
        else if (isSpidey) sfx.playWebZip();
        else if (isGugu) { if (stepIdx % 2 === 0) sfx.playSnowSlide(); }
        else if (isHeavy) { sfx.playTone(135, 0.09, 'triangle', 0.14, 72); }
        else if (isPokemon) sfx.playPokemonStep();
        else if (!isHulk) sfx.playHop();
      }

      function step(now) {
        if (startTime === null) { startTime = now; lastNow = now; }
        const dt = Math.min(0.05, (now - lastNow) / 1000);
        lastNow = now;
        const t = Math.max(0, Math.min(1, (now - startTime) / totalDuration));

        // Percepatan & perlambatan halus di awal/akhir langkah
        const moveT = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        const pt = curve.getPointAt(moveT);
        const tan = curve.getTangentAt(moveT);
        const tanAhead = curve.getTangentAt(Math.min(1, moveT + 0.045));

        const stepProgress = moveT * totalSteps;
        const curStepIdx = Math.min(totalSteps - 1, Math.floor(stepProgress));
        const curTile = stepTiles[curStepIdx];
        const localStepT = stepProgress - curStepIdx;

        if (curStepIdx !== lastSoundStep) {
          lastSoundStep = curStepIdx;
          playStepAudio(curStepIdx);
        }

        const obsAct = (!isFlyer && typeof getPassingObstacleAction === 'function')
          ? getPassingObstacleAction(pt, curTile)
          : null;
        const obsPulse = obsAct ? Math.sin(localStepT * Math.PI) : 0;

        const desiredYaw = Math.atan2(tan.x, tan.z);
        const aheadYaw = Math.atan2(tanAhead.x, tanAhead.z);
        const turnCurve = Math.atan2(Math.sin(aheadYaw - desiredYaw), Math.cos(aheadYaw - desiredYaw));
        const deltaYaw = Math.atan2(Math.sin(desiredYaw - curYaw), Math.cos(desiredYaw - curYaw));
        // Belok responsif agar karakter selalu menghadap arah jalan
        curYaw += deltaYaw * 0.30;

        const horizLen = Math.hypot(tan.x, tan.z) || 1;
        const slopePitch = THREE.MathUtils.clamp(Math.atan2(-tan.y, horizLen) * 0.72, -0.35, 0.35);
        const forward = new THREE.Vector3(Math.sin(curYaw), 0, Math.cos(curYaw)).normalize();
        const backward = forward.clone().negate();
        const right = new THREE.Vector3(Math.cos(curYaw), 0, -Math.sin(curYaw)).normalize();

        const env = Math.min(1, Math.min(t * 4.5, (1 - t) * 4.5));
        if (typeof updateChaseCamera === 'function') updateChaseCamera(player, forward);

        if (isVehicle) {
          // 1. MOBIL / HOT WHEELS / TRANSFORMER MODE MOBIL: Melaju kencang & drift mulus!
          const isDrifting = Math.abs(turnCurve) > 0.085 && env > 0.22;
          const targetDrift = isDrifting ? THREE.MathUtils.clamp(turnCurve * 1.85, -0.50, 0.50) : 0;
          driftAngle = THREE.MathUtils.lerp(driftAngle, targetDrift, 0.20);

          const hopY = obsAct === 'jump' ? obsPulse * 0.44 : 0;
          const slideSide = right.clone().multiplyScalar(-driftAngle * 0.18);
          const engineVib = Math.sin(now * 0.045) * 0.008 * env;

          wheels.forEach(w => { w.rotation.x += dt * (18 + env * 8); });

          player.mesh.position.set(pt.x + slideSide.x, pt.y + hopY + engineVib, pt.z + slideSide.z);
          player.mesh.rotation.set(
            slopePitch - env * 0.035,
            curYaw + driftAngle,
            THREE.MathUtils.clamp(-driftAngle * 0.34, -0.20, 0.20)
          );
          player.mesh.scale.setScalar(baseScale);

          if (isDrifting && now - lastDriftSfx > 260) {
            lastDriftSfx = now;
            if (typeof sfx !== 'undefined') sfx.playSnowSlide();
          }
          if (now - lastTrail > (isDrifting ? 26 : 42)) {
            lastTrail = now;
            const rear = player.mesh.position.clone().add(new THREE.Vector3(0, 0.20, 0)).addScaledVector(backward, 0.50);
            const exhaustKind = (player.char.isHotWheels || player.char.isTransformer) ? 'fire' : 'nos';
            if (isDrifting) {
              spawnMoveTrail(rear.clone().addScaledVector(right, 0.26), backward, 'dust');
              spawnMoveTrail(rear.clone().addScaledVector(right, -0.26), backward, exhaustKind);
            } else {
              spawnMoveTrail(rear, backward, exhaustKind);
            }
          }
        } else if (isHeavy) {
          // 2. TRANSFORMER MODE ROBOT & DINO/KAIJU: Berjalan kaki gagah menapak tanah!
          const stride = stepProgress * Math.PI * 2.0;
          const footBob = Math.abs(Math.sin(stride)) * 0.08 * env;
          const extraHop = obsAct === 'jump' ? obsPulse * 0.58 : 0;
          const shoulderSway = Math.sin(stride) * 0.055 * env;

          player.mesh.position.set(pt.x, pt.y + footBob + extraHop, pt.z);
          player.mesh.rotation.set(0.08 * env, curYaw, shoulderSway);
          player.mesh.scale.setScalar(baseScale);

          if (ud.legL && ud.legR) {
            ud.legL.rotation.x = Math.sin(stride) * 0.58 * env;
            ud.legR.rotation.x = -Math.sin(stride) * 0.58 * env;
          }
          if (ud.armL && ud.armR) {
            ud.armL.rotation.x = -Math.sin(stride) * 0.44 * env;
            ud.armR.rotation.x =  Math.sin(stride) * 0.44 * env;
          }
          if (now - lastTrail > 120) {
            lastTrail = now;
            spawnMoveTrail(pt.clone().add(new THREE.Vector3(0, 0.10, 0)), backward, 'dust');
          }
        } else if (isNarutoRunner) {
          // 3. NINJA KONOHA: Lari cepat condong ke depan, tangan ke belakang
          const stride = stepProgress * Math.PI * 2.6;
          const runBob = Math.abs(Math.sin(stride)) * 0.11 * env;
          const extraHop = obsAct === 'jump' ? obsPulse * 0.65 : 0;

          player.mesh.position.set(pt.x, pt.y + runBob + extraHop, pt.z);
          player.mesh.rotation.set(0.42 * env, curYaw, Math.sin(stride) * 0.04 * env);
          player.mesh.scale.setScalar(baseScale);

          if (ud.armL && ud.armR) {
            ud.armL.rotation.set(1.12 * env, 0, -0.16 * env);
            ud.armR.rotation.set(1.12 * env, 0,  0.16 * env);
          }
          if (ud.legL && ud.legR) {
            ud.legL.rotation.x = (-0.18 + Math.sin(stride) * 0.85) * env;
            ud.legR.rotation.x = (-0.18 - Math.sin(stride) * 0.85) * env;
          }
          if (ud.bandTail) ud.bandTail.rotation.x = (0.48 + Math.sin(stride * 2) * 0.16) * env;
          if (now - lastTrail > 85) {
            lastTrail = now;
            spawnMoveTrail(pt.clone().add(new THREE.Vector3(0, 0.12, 0)), backward, 'dust');
          }
        } else if (isFlyer) {
          // 4. TERBANG (NAGA, IRON MAN, THOR, CHARIZARD, TAUFAN HOVERBOARD)
          const cruiseH = isHoverboard ? 0.34 : 1.25;
          const flyH = (cruiseH + Math.sin(stepProgress * Math.PI * 1.4) * 0.12) * env;
          const flyPitch = isHoverboard ? 0.12 * env : ((player.char.id === 'ironman' || player.char.id === 'thor') ? 0.42 * env : 0.14 * env);
          const bankRoll = THREE.MathUtils.clamp(-deltaYaw * 1.4, -0.26, 0.26);

          player.mesh.position.set(pt.x, pt.y + flyH, pt.z);
          player.mesh.rotation.set(flyPitch, curYaw, bankRoll);
          player.mesh.scale.setScalar(baseScale);

          if (now - lastTrail > 65) {
            lastTrail = now;
            const kind = isHoverboard ? 'nos' : (player.char.id === 'ironman' ? 'repulsor' : (player.char.id === 'thor' ? 'thunder' : 'fire'));
            spawnMoveTrail(player.mesh.position.clone().add(new THREE.Vector3(0, 0.2, 0)), backward, kind);
          }
        } else if (isSpidey) {
          // 5. SPIDER-MAN: Salto lincah antar kotak
          const jumpArc = Math.sin(localStepT * Math.PI) * 0.96 + (obsAct === 'jump' ? obsPulse * 0.50 : 0);
          player.mesh.position.set(pt.x, pt.y + jumpArc, pt.z);
          player.mesh.rotation.set(localStepT * Math.PI * 2, curYaw, 0);
          player.mesh.scale.setScalar(baseScale);
        } else if (isHulk) {
          // 6. HULK: Lompatan berat bergetar
          const jumpArc = Math.sin(localStepT * Math.PI) * 0.88 + (obsAct === 'jump' ? obsPulse * 0.45 : 0);
          player.mesh.position.set(pt.x, pt.y + jumpArc, pt.z);
          player.mesh.rotation.set(jumpArc * 0.12, curYaw, 0);
          player.mesh.scale.setScalar(baseScale);
          if (localStepT > 0.86 && curStepIdx !== lastHulkStep) {
            lastHulkStep = curStepIdx;
            if (typeof sfx !== 'undefined') sfx.playHulkSmash();
            screenShake = Math.max(screenShake, 0.14);
            spawnShockwaveRing(pt, 0x4ade80, 1.7, 0.32);
            spawnBurstParticles(pt, 'gamma', 7);
          }
        } else if (isGugu) {
          // 7. GUGU GAGA: Meluncur Snowboard mulus
          const carve = Math.sin(stepProgress * Math.PI);
          const extraHop = obsAct === 'jump' ? obsPulse * 0.58 : 0;
          player.mesh.position.set(pt.x + right.x * carve * 0.12 * env, pt.y + 0.05 * env + extraHop, pt.z + right.z * carve * 0.12 * env);
          player.mesh.rotation.set(0.05 + slopePitch * 0.6, curYaw + carve * 0.18 * env, -carve * 0.18 * env);
          player.mesh.scale.setScalar(baseScale);
          if (now - lastTrail > 75) {
            lastTrail = now;
            spawnMoveTrail(pt.clone().add(new THREE.Vector3(0, 0.12, 0)), backward, 'dust');
          }
        } else if (hasLegs) {
          // 8. KARAKTER BERKAKI (BoBoiBoy, SpongeBob, Avengers jalan): Jogging ceria menapak tanah!
          const stride = stepProgress * Math.PI * 2.2;
          const footBob = Math.abs(Math.sin(stride)) * 0.13 * env;
          const extraHop = obsAct === 'jump' ? obsPulse * 0.62 : 0;
          const waddle = Math.sin(stride) * 0.055 * env;

          player.mesh.position.set(pt.x, pt.y + footBob + extraHop, pt.z);
          player.mesh.rotation.set(0.11 * env, curYaw, waddle);
          player.mesh.scale.setScalar(baseScale);

          ud.legL.rotation.x = Math.sin(stride) * 0.72 * env;
          ud.legR.rotation.x = -Math.sin(stride) * 0.72 * env;
          if (ud.armL && ud.armR) {
            ud.armL.rotation.x = -Math.sin(stride) * 0.58 * env;
            ud.armR.rotation.x =  Math.sin(stride) * 0.58 * env;
          }
          if (now - lastTrail > 95) {
            lastTrail = now;
            spawnMoveTrail(pt.clone().add(new THREE.Vector3(0, 0.12, 0)), backward, currentThemeId === 'salju' ? 'dust' : 'star');
          }
        } else {
          // 9. KARAKTER CHIBI / POKEMON / HEWAN TANPA SENDI KAKI: Lompatan mungil rapi
          const baseJump = Math.sin(localStepT * Math.PI) * 0.42;
          const extraJump = obsAct === 'jump' ? obsPulse * 0.56 : 0;

          player.mesh.position.set(pt.x, pt.y + baseJump + extraJump, pt.z);
          player.mesh.rotation.set(0.08 * env, curYaw, 0);
          const sy = 1 + Math.sin(localStepT * Math.PI) * 0.08;
          const sxz = 1 / Math.sqrt(sy);
          player.mesh.scale.set(baseScale * sxz, baseScale * sy, baseScale * sxz);

          if (now - lastTrail > 95) {
            lastTrail = now;
            spawnMoveTrail(pt.clone().add(new THREE.Vector3(0, 0.12, 0)), backward, 'star');
          }
        }

        if (t < 1) requestAnimationFrame(step);
        else {
          player.mesh.position.copy(endPos);
          player.mesh.rotation.set(0, curYaw, 0);
          player.mesh.scale.setScalar(baseScale);
          if (isGugu && ud.snowboard) ud.snowboard.visible = false;
          resetLimbsNeutral(player.mesh);
          resolve();
        }
      }
      requestAnimationFrame(step);
    });
  };

  window.addEventListener('load', () => {
    setTimeout(() => {
      upgradeAllArenaDragons();
      requestAnimationFrame(dragonExtraAnimLoop);
    }, 380);
  });
})();
// =========================================================================
// UPGRADE KARAKTER 3D V2: NAGA ALA HTTYD + POKEMON ANIME + BOBOIBOY SMOOTH
// (TERMASUK ANIMASI SAYAP, API EKOR, CAKRAM BERPUTAR & JALAN SUPER HALUS)
// =========================================================================
(function applyHTTYDPokemonBoboiboyUpgrade() {
  if (window.__UT3D_CHAR_UPGRADE_V2) return;
  window.__UT3D_CHAR_UPGRADE_V2 = true;

  function applyOverrideSkin(mesh, skinHex) {
    if (!mesh || skinHex === null || skinHex === undefined) return;
    const col = new THREE.Color(skinHex);
    mesh.traverse(o => {
      if (o.isMesh && o.userData && o.userData.skinPart && o.material && o.material.color) {
        o.material = o.material.clone();
        o.material.color.copy(col);
        o.material.needsUpdate = true;
      }
    });
  }

  function createDizzyRing(yPos = 1.48) {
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

  function makeAnimeEye(irisHex, radius = 0.052, hasSlitPupil = false) {
    const g = new THREE.Group();
    const base = new THREE.Mesh(
      new THREE.SphereGeometry(radius, 12, 12),
      new THREE.MeshStandardMaterial({
        color: irisHex,
        emissive: hasSlitPupil ? irisHex : 0x000000,
        emissiveIntensity: hasSlitPupil ? 0.45 : 0,
        roughness: 0.15
      })
    );
    base.scale.set(1.0, 1.08, 0.65);
    g.add(base);

    const pupil = hasSlitPupil
      ? new THREE.Mesh(new THREE.BoxGeometry(radius * 0.34, radius * 1.35, radius * 0.4), new THREE.MeshBasicMaterial({ color: 0x050505 }))
      : new THREE.Mesh(new THREE.SphereGeometry(radius * 0.56, 10, 10), new THREE.MeshBasicMaterial({ color: 0x0f172a }));
    pupil.position.z = radius * 0.36;
    g.add(pupil);

    const glint1 = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.28, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    glint1.position.set(radius * 0.28, radius * 0.32, radius * 0.58);
    const glint2 = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.14, 6, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    glint2.position.set(-radius * 0.22, -radius * 0.22, radius * 0.55);
    g.add(glint1, glint2);
    return g;
  }

  function makeBatWing(sideSign, wingMat, boneMat, span = 1.0, isRounded = false) {
    const pivot = new THREE.Group();
    const s = span;

    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.032 * s, 0.044 * s, 0.42 * s, 8), boneMat);
    arm.rotation.z = sideSign * (Math.PI / 2 - 0.32);
    arm.position.set(sideSign * 0.20 * s, 0.08 * s, 0.02);
    pivot.add(arm);

    const elbow = new THREE.Vector3(sideSign * 0.38 * s, 0.15 * s, 0.06 * s);
    const tips = isRounded
      ? [
          new THREE.Vector3(sideSign * 0.92 * s, 0.22 * s, -0.08 * s),
          new THREE.Vector3(sideSign * 0.78 * s, 0.06 * s, -0.44 * s),
          new THREE.Vector3(sideSign * 0.42 * s, -0.04 * s, -0.54 * s)
        ]
      : [
          new THREE.Vector3(sideSign * 1.02 * s, 0.26 * s, -0.10 * s),
          new THREE.Vector3(sideSign * 0.82 * s, 0.05 * s, -0.52 * s),
          new THREE.Vector3(sideSign * 0.42 * s, -0.06 * s, -0.62 * s)
        ];

    tips.forEach(tip => {
      const dir = new THREE.Vector3().subVectors(tip, elbow);
      const bone = new THREE.Mesh(new THREE.CylinderGeometry(0.012 * s, 0.024 * s, dir.length(), 6), boneMat);
      bone.position.copy(elbow).addScaledVector(dir, 0.5);
      bone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
      pivot.add(bone);
    });

    const rFront = new THREE.Vector3(0, 0, 0.02);
    const rBack = new THREE.Vector3(sideSign * 0.06 * s, -0.05 * s, -0.36 * s);
    const verts = new Float32Array([
      rFront.x, rFront.y, rFront.z,  elbow.x, elbow.y, elbow.z,    tips[0].x, tips[0].y, tips[0].z,
      elbow.x, elbow.y, elbow.z,     tips[1].x, tips[1].y, tips[1].z, tips[0].x, tips[0].y, tips[0].z,
      elbow.x, elbow.y, elbow.z,     tips[2].x, tips[2].y, tips[2].z, tips[1].x, tips[1].y, tips[1].z,
      rFront.x, rFront.y, rFront.z,  rBack.x, rBack.y, rBack.z,    elbow.x, elbow.y, elbow.z,
      rBack.x, rBack.y, rBack.z,     tips[2].x, tips[2].y, tips[2].z, elbow.x, elbow.y, elbow.z
    ]);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
    geo.computeVertexNormals();
    pivot.add(new THREE.Mesh(geo, wingMat));
    return pivot;
  }

  // =======================================================================
  // 1. NAGA 3D ALA HOW TO TRAIN YOUR DRAGON (TOOTHLESS, LIGHT FURY, DLL.)
  // =======================================================================
  function detectHTTYDType(char) {
    const txt = `${char.id || ''} ${char.label || ''} ${char.defaultName || ''} ${char.evoLabel || ''}`.toLowerCase();
    if (/tooth|night|hitam|gelap|bayang|shadow|black|fury/.test(txt) && !/light|putih|white|salju|es/.test(txt)) return 'toothless';
    if (/light|putih|white|salju|es|ice|frost|pearl|mutiara/.test(txt)) return 'lightfury';
    if (/nadder|storm|biru|blue|angin|wind|petir|thunder|sky|cyan/.test(txt)) return 'nadder';
    if (/gronckle|meat|batu|tanah|hijau|green|earth|emerald|zamrud/.test(txt)) return 'gronckle';
    if (/nightmare|hook|merah|api|fire|red|lava|inferno|crimson/.test(txt)) return 'nightmare';

    const dragons = Array.isArray(CHARACTERS) ? CHARACTERS.filter(c => c && c.isDragon) : [];
    const dIdx = dragons.findIndex(c => c.id === char.id);
    const order = ['toothless', 'lightfury', 'nadder', 'nightmare', 'gronckle'];
    return order[Math.max(0, dIdx) % order.length];
  }

  function buildHTTYDDragonMesh(char, isEvolved, envMap) {
    const type = detectHTTYDType(char);
    const g = new THREE.Group();

    const palettes = {
      toothless: { main: 0x111827, sub: 0x1e293b, wing: 0x0f172a, belly: 0x1f2937, eye: 0x4ade80, alpha: 0x38bdf8, span: 1.05 },
      lightfury: { main: 0xf8fafc, sub: 0xe0f2fe, wing: 0xf1f5f9, belly: 0xfce7f3, eye: 0x38bdf8, alpha: 0xc084fc, span: 1.02 },
      nadder:    { main: 0x0284c7, sub: 0xfacc15, wing: 0x0ea5e9, belly: 0xfef08a, eye: 0xfacc15, alpha: 0xf97316, span: 1.00 },
      nightmare: { main: 0xb91c1c, sub: 0x7f1d1d, wing: 0xea580c, belly: 0xfbbf24, eye: 0xfef08a, alpha: 0xf97316, span: 1.08 },
      gronckle:  { main: 0x92400e, sub: 0x78350f, wing: 0xb45309, belly: 0xfde68a, eye: 0xfacc15, alpha: 0xf97316, span: 0.56 }
    };
    const pal = palettes[type] || palettes.toothless;
    const isGronckle = type === 'gronckle';
    const isLight = type === 'lightfury';
    const isNadder = type === 'nadder';

    const mainMat = new THREE.MeshStandardMaterial({
      color: pal.main,
      roughness: isLight ? 0.16 : 0.30,
      metalness: isLight ? 0.18 : 0.22,
      envMap
    });
    const subMat = new THREE.MeshStandardMaterial({ color: pal.sub, roughness: 0.38, metalness: 0.20, envMap });
    const bellyMat = new THREE.MeshStandardMaterial({ color: pal.belly, roughness: 0.42 });
    const wingMat = new THREE.MeshStandardMaterial({
      color: pal.wing,
      emissive: isEvolved ? pal.alpha : 0x000000,
      emissiveIntensity: isEvolved ? 0.22 : 0,
      roughness: isLight ? 0.22 : 0.42,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.92
    });
    const alphaGlowMat = new THREE.MeshStandardMaterial({
      color: pal.alpha,
      emissive: pal.alpha,
      emissiveIntensity: isEvolved ? 1.15 : 0.1,
      roughness: 0.12
    });
    const hornMat = new THREE.MeshStandardMaterial({ color: isNadder ? 0xfacc15 : 0x1e293b, roughness: 0.3 });

    const bodyPivot = new THREE.Group();
    bodyPivot.position.y = 0.04;
    g.add(bodyPivot);

    // 1. Tubuh Aerodinamis (atau Gemuk Bulat untuk Gronckle)
    const torso = new THREE.Mesh(new THREE.SphereGeometry(isGronckle ? 0.36 : 0.26, 16, 14), mainMat);
    torso.scale.set(isGronckle ? 1.12 : 0.96, isGronckle ? 0.95 : 0.78, isGronckle ? 1.25 : 1.62);
    torso.position.set(0, 0.46, 0.0);
    torso.userData.skinPart = true;
    bodyPivot.add(torso);

    const belly = new THREE.Mesh(new THREE.SphereGeometry(isGronckle ? 0.30 : 0.20, 12, 10), bellyMat);
    belly.scale.set(0.95, 0.65, 1.45);
    belly.position.set(0, 0.34, 0.04);
    bodyPivot.add(belly);

    // Sirip punggung (menyala biru plasma saat Toothless Alpha Mode!)
    const ridgeCount = isGronckle ? 4 : 6;
    for (let i = 0; i < ridgeCount; i++) {
      const rMesh = isGronckle
        ? new THREE.Mesh(new THREE.SphereGeometry(0.085 - i * 0.008, 8, 8), isEvolved ? alphaGlowMat : subMat)
        : new THREE.Mesh(new THREE.BoxGeometry(0.045, isEvolved ? 0.13 : 0.08, 0.09), isEvolved ? alphaGlowMat : subMat);
      rMesh.position.set(0, (isGronckle ? 0.76 : 0.65) - i * 0.015, 0.22 - i * 0.12);
      bodyPivot.add(rMesh);
    }

    // 2. Leher & Kepala Khas HTTYD
    const headPivot = new THREE.Group();
    headPivot.position.set(0, isGronckle ? 0.62 : 0.68, isGronckle ? 0.34 : 0.36);
    bodyPivot.add(headPivot);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, isGronckle ? 0.22 : 0.36, 12), mainMat);
    neck.rotation.x = isNadder ? 0.22 : 0.52;
    neck.position.set(0, -0.06, -0.08);
    neck.userData.skinPart = true;
    headPivot.add(neck);

    // Bentuk kepala lebar ala Night Fury / Light Fury atau moncong Nadder/Nightmare
    const skull = new THREE.Mesh(new THREE.SphereGeometry(isGronckle ? 0.24 : 0.21, 16, 14), mainMat);
    skull.scale.set(type === 'toothless' || isLight ? 1.24 : 1.0, 0.84, 1.18);
    skull.position.set(0, 0.08, 0.08);
    skull.userData.skinPart = true;
    headPivot.add(skull);

    const snout = new THREE.Mesh(
      new THREE.SphereGeometry(isNadder ? 0.11 : 0.145, 12, 10),
      mainMat
    );
    snout.scale.set(type === 'toothless' || isLight ? 1.25 : 0.92, 0.68, isNadder ? 1.45 : 1.15);
    snout.position.set(0, 0.03, 0.24);
    snout.userData.skinPart = true;
    headPivot.add(snout);

    // Lubang hidung / kilau plasma saat Alpha Mode
    [-0.06, 0.06].forEach(nx => {
      const nos = new THREE.Mesh(
        new THREE.SphereGeometry(0.022, 6, 6),
        isEvolved ? alphaGlowMat : new THREE.MeshBasicMaterial({ color: 0x050505 })
      );
      nos.position.set(nx, 0.06, 0.37);
      headPivot.add(nos);
    });

    // Mata Ekspresif Besar khas HTTYD (pupil celah kucing untuk Toothless/Nightmare!)
    [-0.125, 0.125].forEach(ex => {
      const eye = makeAnimeEye(pal.eye, (type === 'toothless' || isLight) ? 0.066 : 0.056, type !== 'gronckle');
      eye.position.set(ex, 0.11, 0.23);
      eye.rotation.y = ex < 0 ? -0.35 : 0.35;
      headPivot.add(eye);
    });

    // Detail Kepala Unik Tiap Spesies HTTYD
    if (type === 'toothless') {
      // 8 Ear-appendages ikonik Toothless (2 besar utama + 4 sedang + 2 pipi)
      [
        { x: 0.16, y: 0.20, z: -0.06, len: 0.32, r: 0.048, rz: -0.32, rx: -1.10 },
        { x: 0.21, y: 0.13, z: -0.04, len: 0.22, r: 0.036, rz: -0.58, rx: -1.15 },
        { x: 0.23, y: 0.06, z: -0.01, len: 0.16, r: 0.028, rz: -0.82, rx: -1.20 },
        { x: 0.21, y: -0.01, z: 0.04, len: 0.12, r: 0.022, rz: -1.05, rx: -1.25 }
      ].forEach(e => {
        [-1, 1].forEach(side => {
          const ear = new THREE.Mesh(new THREE.ConeGeometry(e.r, e.len, 8), mainMat);
          ear.position.set(side * e.x, e.y, e.z);
          ear.rotation.set(e.rx, 0, side * e.rz);
          ear.userData.skinPart = true;
          headPivot.add(ear);
        });
      });
    } else if (isLight) {
      // Sirip telinga halus melengkung Light Fury
      [-1, 1].forEach(side => {
        const ear = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), mainMat);
        ear.scale.set(0.55, 0.35, 2.2);
        ear.position.set(side * 0.17, 0.16, -0.09);
        ear.rotation.set(0.28, side * 0.35, side * -0.25);
        ear.userData.skinPart = true;
        const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), subMat);
        cheek.scale.set(0.45, 0.35, 1.5);
        cheek.position.set(side * 0.21, 0.05, -0.04);
        headPivot.add(ear, cheek);
      });
    } else if (isNadder) {
      // Mahkota duri emas Stormfly + Tanduk Hidung
      const noseHorn = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.20, 7), hornMat);
      noseHorn.position.set(0, 0.14, 0.33);
      noseHorn.rotation.x = 0.28;
      headPivot.add(noseHorn);
      for (let i = -3; i <= 3; i++) {
        const sp = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.26 - Math.abs(i) * 0.025, 6), hornMat);
        sp.position.set(i * 0.062, 0.21 - Math.abs(i) * 0.02, -0.08);
        sp.rotation.set(-0.95, 0, -i * 0.24);
        headPivot.add(sp);
      }
    } else if (type === 'nightmare') {
      // 4 Tanduk panjang melengkung Monstrous Nightmare
      [[-0.14, 0.24, -0.08, 0.38], [0.14, 0.24, -0.08, 0.38], [-0.19, 0.12, -0.04, 0.26], [0.19, 0.12, -0.04, 0.26]].forEach(([hx, hy, hz, hlen]) => {
        const h = new THREE.Mesh(new THREE.ConeGeometry(0.042, hlen, 8), hornMat);
        h.position.set(hx, hy, hz);
        h.rotation.set(-1.12, 0, hx < 0 ? 0.3 : -0.3);
        headPivot.add(h);
      });
    } else if (isGronckle) {
      // Rahang bawah besar + 2 tanduk tumpul imut Gronckle
      const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.11, 0.24), bellyMat);
      jaw.position.set(0, -0.06, 0.22);
      headPivot.add(jaw);
      [-0.14, 0.14].forEach(hx => {
        const nub = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.045, 0.12, 8), hornMat);
        nub.position.set(hx, 0.22, -0.02);
        nub.rotation.z = hx < 0 ? 0.45 : -0.45;
        headPivot.add(nub);
      });
    }

    // 3. Sayap Kelelawar HTTYD (Kiri & Kanan, siap mengepak 60fps!)
    const wingL = makeBatWing(-1, wingMat, mainMat, pal.span, isLight || isGronckle);
    wingL.position.set(-0.20, 0.56, 0.08);
    const wingR = makeBatWing(1, wingMat, mainMat, pal.span, isLight || isGronckle);
    wingR.position.set( 0.20, 0.56, 0.08);
    bodyPivot.add(wingL, wingR);

    // 4. Ekor Panjang & Sirip Ekor Prostetik Merah Toothless!
    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.42, -0.36);
    bodyPivot.add(tailPivot);

    const segs = isGronckle ? 3 : 5;
    for (let i = 0; i < segs; i++) {
      const r = Math.max(0.045, 0.14 - i * 0.021);
      const seg = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), mainMat);
      seg.scale.set(0.95, 0.85, 1.55);
      seg.position.set(0, -i * 0.015, -i * 0.16);
      seg.userData.skinPart = true;
      tailPivot.add(seg);
    }

    const tailEndZ = -segs * 0.16;
    if (type === 'toothless') {
      // Sirip Kanan Hitam Asli + Sirip Kiri Merah Prostetik Hiccup!
      const finGeo = new THREE.SphereGeometry(0.14, 10, 8);
      finGeo.scale(1.15, 0.14, 1.45);
      const finRight = new THREE.Mesh(finGeo, mainMat);
      finRight.position.set(0.11, -0.05, tailEndZ - 0.02);
      finRight.rotation.y = -0.22;

      const prostheticMat = new THREE.MeshStandardMaterial({
        color: isEvolved ? 0x38bdf8 : 0xdc2626,
        emissive: isEvolved ? 0x0284c7 : 0x7f1d1d,
        emissiveIntensity: isEvolved ? 0.55 : 0.25,
        roughness: 0.35
      });
      const finLeft = new THREE.Mesh(finGeo, prostheticMat);
      finLeft.position.set(-0.11, -0.05, tailEndZ - 0.02);
      finLeft.rotation.y = 0.22;

      const emblem = new THREE.Mesh(new THREE.CircleGeometry(0.045, 10), new THREE.MeshBasicMaterial({ color: 0xfef08a, side: THREE.DoubleSide }));
      emblem.rotation.x = -Math.PI / 2;
      emblem.position.set(-0.11, -0.025, tailEndZ - 0.02);
      tailPivot.add(finRight, finLeft, emblem);
    } else if (isLight) {
      // Sirip ekor bentuk hati putih bersih
      const finGeo = new THREE.SphereGeometry(0.13, 10, 8);
      finGeo.scale(1.05, 0.14, 1.35);
      [-1, 1].forEach(side => {
        const f = new THREE.Mesh(finGeo, isEvolved ? alphaGlowMat : mainMat);
        f.position.set(side * 0.09, -0.05, tailEndZ - 0.02);
        f.rotation.y = -side * 0.28;
        tailPivot.add(f);
      });
    } else if (isGronckle) {
      // Gada batu berduri di ujung ekor Gronckle
      const club = new THREE.Mesh(new THREE.DodecahedronGeometry(0.15, 0), subMat);
      club.position.set(0, -0.02, tailEndZ - 0.04);
      tailPivot.add(club);
    } else {
      // Duri ujung ekor Nadder / Nightmare
      const tipFin = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.26, 4), isEvolved ? alphaGlowMat : subMat);
      tipFin.rotation.x = -Math.PI / 2;
      tipFin.position.set(0, -0.05, tailEndZ - 0.08);
      tailPivot.add(tipFin);
    }

    // 5. Kaki Naga (4 kaki untuk Toothless/LightFury/Nightmare/Gronckle; 2 kaki kuat untuk Nadder)
    const legCoords = isNadder
      ? [[-0.18, 0.28, -0.02], [0.18, 0.28, -0.02]]
      : [[-0.19, 0.28, 0.22], [0.19, 0.28, 0.22], [-0.20, 0.28, -0.20], [0.20, 0.28, -0.20]];

    const legRefs = [];
    legCoords.forEach(([lx, ly, lz]) => {
      const leg = new THREE.Group();
      leg.position.set(lx, ly, lz);
      const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.055, 0.26, 8), mainMat);
      upper.position.y = -0.10;
      upper.userData.skinPart = true;
      const paw = new THREE.Mesh(new THREE.SphereGeometry(0.072, 8, 8), mainMat);
      paw.scale.set(1.0, 0.62, 1.35);
      paw.position.set(0, -0.22, 0.03);
      paw.userData.skinPart = true;
      leg.add(upper, paw);
      bodyPivot.add(leg);
      legRefs.push(leg);
    });

    if (typeof addPedestal === 'function') addPedestal(g, isEvolved ? pal.alpha : pal.main, 0.45);
    const dizzy = createDizzyRing(1.25);
    g.add(dizzy);

    g.userData.dizzyRing = dizzy;
    g.userData._animType = 'httyd_dragon';
    g.userData._bodyPivot = bodyPivot;
    g.userData._wingL = wingL;
    g.userData._wingR = wingR;
    g.userData._tail = tailPivot;
    g.userData._head = headPivot;
    g.userData._isFastWing = isGronckle;
    g.userData.legL = legRefs[0] || null;
    g.userData.legR = legRefs[1] || null;
    return g;
  }

  // =======================================================================
  // 2. POKEMON 3D LEBIH MIRIP ANIME (PIKACHU, CHARMANDER/CHARIZARD, DLL.)
  // =======================================================================
  function detectPokemonSpecies(char) {
    const txt = `${char.id || ''} ${char.label || ''} ${char.defaultName || ''} ${char.evoLabel || ''}`.toLowerCase();
    if (/pika|raichu/.test(txt)) return 'pikachu';
    if (/char|lizard|api|fire/.test(txt)) return 'charmander';
    if (/bulba|venu|ivy|daun|grass/.test(txt)) return 'bulbasaur';
    if (/squirt|blast|wartort|air|water|kura/.test(txt)) return 'squirtle';
    if (/eevee|evee|sylveon|umbreon/.test(txt)) return 'eevee';
    if (/gengar|haunt|ghost|hantu/.test(txt)) return 'gengar';
    if (/snorlax|kabigon/.test(txt)) return 'snorlax';
    if (/greninja|froakie|ninja/.test(txt)) return 'greninja';

    const pokes = Array.isArray(CHARACTERS) ? CHARACTERS.filter(c => c && c.isPokemon) : [];
    const idx = pokes.findIndex(c => c.id === char.id);
    const fallback = ['pikachu', 'charmander', 'bulbasaur', 'squirtle', 'eevee'];
    return fallback[Math.max(0, idx) % fallback.length];
  }

  function buildAnimePokemonMesh(char, isEvolved, envMap) {
    const sp = detectPokemonSpecies(char);
    const g = new THREE.Group();
    const bodyPivot = new THREE.Group();
    g.add(bodyPivot);

    const blackMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.45 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 });

    if (sp === 'pikachu') {
      const furHex = isEvolved ? 0xf59e0b : 0xfacc15; // Raichu oranye-emas / Pikachu kuning
      const furMat = new THREE.MeshStandardMaterial({ color: furHex, roughness: 0.34, envMap });
      const brownMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.5 });
      const cheekMat = new THREE.MeshStandardMaterial({
        color: isEvolved ? 0xfef08a : 0xef4444,
        emissive: isEvolved ? 0xfacc15 : 0xdc2626,
        emissiveIntensity: isEvolved ? 0.65 : 0.25
      });

      // Tubuh bulat khas Pikachu
      const torso = new THREE.Mesh(new THREE.SphereGeometry(0.27, 16, 14), furMat);
      torso.scale.set(1.0, 1.18, 0.96);
      torso.position.set(0, 0.44, 0);
      torso.userData.skinPart = true;
      bodyPivot.add(torso);

      if (isEvolved) {
        const belly = new THREE.Mesh(new THREE.SphereGeometry(0.20, 12, 10), new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.45 }));
        belly.scale.set(0.95, 1.05, 0.65);
        belly.position.set(0, 0.42, 0.16);
        bodyPivot.add(belly);
      }

      // 2 Garis Cokelat Ikonik di Punggung
      [0.48, 0.34].forEach(sy => {
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.055, 0.06), brownMat);
        stripe.position.set(0, sy, -0.23);
        bodyPivot.add(stripe);
      });

      // Kepala + Hidung Mungil + Mata Anime + Pipi Merah Bulat
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.25, 18, 16), furMat);
      head.scale.set(1.08, 0.96, 1.02);
      head.position.set(0, 0.84, 0.03);
      head.userData.skinPart = true;
      bodyPivot.add(head);

      const nose = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.032, 3), blackMat);
      nose.rotation.x = Math.PI / 2;
      nose.position.set(0, 0.83, 0.285);
      bodyPivot.add(nose);

      [-0.10, 0.10].forEach(ex => {
        const eye = makeAnimeEye(0x0f172a, 0.048, false);
        eye.position.set(ex, 0.87, 0.245);
        bodyPivot.add(eye);
      });
      [-0.17, 0.17].forEach(cx => {
        const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 10), cheekMat);
        cheek.scale.set(1.0, 0.92, 0.45);
        cheek.position.set(cx, 0.78, 0.22);
        bodyPivot.add(cheek);
      });

      // Telinga Panjang Berujung Hitam (melengkung untuk Raichu)
      const earL = new THREE.Group(); earL.position.set(-0.15, 1.02, 0.0);
      const earR = new THREE.Group(); earR.position.set( 0.15, 1.02, 0.0);
      [earL, earR].forEach((er, idx) => {
        const s = idx === 0 ? -1 : 1;
        const baseE = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.058, 0.26, 10), isEvolved ? brownMat : furMat);
        baseE.position.y = 0.12;
        if (!isEvolved) baseE.userData.skinPart = true;
        const tipE = new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.14, 10), isEvolved ? furMat : blackMat);
        tipE.position.y = 0.31;
        er.add(baseE, tipE);
        er.rotation.z = s * (idx === 0 ? -0.45 : -0.32) * -1;
        er.rotation.z = idx === 0 ? 0.42 : -0.58;
        bodyPivot.add(er);
      });

      // Kaki & Lengan Mungil
      const legL = new THREE.Group(); legL.position.set(-0.12, 0.16, 0.02);
      const legR = new THREE.Group(); legR.position.set( 0.12, 0.16, 0.02);
      [legL, legR].forEach(lg => {
        const foot = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), isEvolved ? brownMat : furMat);
        foot.scale.set(0.85, 0.6, 1.55);
        foot.position.set(0, -0.07, 0.05);
        lg.add(foot);
        bodyPivot.add(lg);
      });

      const armL = new THREE.Group(); armL.position.set(-0.22, 0.56, 0.10);
      const armR = new THREE.Group(); armR.position.set( 0.22, 0.56, 0.10);
      [armL, armR].forEach((ar, idx) => {
        const armM = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.036, 0.18, 8), furMat);
        armM.position.set(0, -0.07, 0.05);
        armM.rotation.x = -0.65;
        armM.rotation.z = idx === 0 ? 0.35 : -0.35;
        ar.add(armM);
        bodyPivot.add(ar);
      });

      // Ekor Petir Zig-Zag Ikonik Pikachu!
      const tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0.30, -0.24);
      const t1 = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.18, 0.09), brownMat);
      t1.position.set(0, 0.06, -0.06); t1.rotation.x = -0.55;
      const t2 = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.22, 0.12), furMat);
      t2.position.set(0, 0.20, -0.15); t2.rotation.x = 0.45;
      const t3 = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.34, 0.20), isEvolved
        ? new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 0.7 })
        : furMat);
      t3.position.set(0, 0.40, -0.26); t3.rotation.x = -0.55;
      tailPivot.add(t1, t2, t3);
      bodyPivot.add(tailPivot);

      g.userData.armL = armL; g.userData.armR = armR;
      g.userData.legL = legL; g.userData.legR = legR;
      g.userData._tail = tailPivot;
      g.userData._earL = earL; g.userData._earR = earR;
      if (typeof addPedestal === 'function') addPedestal(g, furHex, 0.40);
    } else if (sp === 'charmander') {
      const orangeMat = new THREE.MeshStandardMaterial({ color: isEvolved ? 0xea580c : 0xf97316, roughness: 0.32, envMap });
      const creamMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.45 });
      const tealWingMat = new THREE.MeshStandardMaterial({ color: 0x0d9488, roughness: 0.38, side: THREE.DoubleSide });
      const flameOuterMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
      const flameInnerMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

      const sc = isEvolved ? 1.12 : 1.0;
      const torso = new THREE.Mesh(new THREE.SphereGeometry(0.27 * sc, 16, 14), orangeMat);
      torso.scale.set(1.0, 1.24, 1.02);
      torso.position.set(0, 0.48 * sc, 0);
      torso.userData.skinPart = true;
      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.22 * sc, 12, 10), creamMat);
      belly.scale.set(0.95, 1.15, 0.65);
      belly.position.set(0, 0.45 * sc, 0.14 * sc);
      bodyPivot.add(torso, belly);

      // Kepala (bulat manis Charmander vs bertanduk 2 Charizard!)
      const head = new THREE.Group();
      head.position.set(0, isEvolved ? 0.98 : 0.86, 0.08);
      if (isEvolved) {
        const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.15, 0.28, 10), orangeMat);
        neck.position.set(0, -0.14, -0.02);
        head.add(neck);
      }
      const skull = new THREE.Mesh(new THREE.SphereGeometry(isEvolved ? 0.20 : 0.23, 16, 14), orangeMat);
      skull.scale.set(1.0, 0.92, 1.12);
      skull.userData.skinPart = true;
      const snout = new THREE.Mesh(new THREE.SphereGeometry(isEvolved ? 0.13 : 0.14, 12, 10), orangeMat);
      snout.scale.set(1.05, 0.72, 1.35);
      snout.position.set(0, -0.04, 0.18);
      snout.userData.skinPart = true;
      head.add(skull, snout);

      [-0.10, 0.10].forEach(ex => {
        const eye = makeAnimeEye(0x0d9488, 0.048, isEvolved);
        eye.position.set(ex, 0.05, 0.19);
        eye.rotation.y = ex < 0 ? -0.25 : 0.25;
        head.add(eye);
      });

      if (isEvolved) {
        // 2 Tanduk Belakang Ikonik Charizard!
        [-0.11, 0.11].forEach(hx => {
          const horn = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.30, 8), orangeMat);
          horn.position.set(hx, 0.18, -0.12);
          horn.rotation.set(-1.05, 0, hx < 0 ? 0.22 : -0.22);
          head.add(horn);
        });
        // Sayap Charizard (bingkai oranye + selaput biru toska!)
        const wL = makeBatWing(-1, tealWingMat, orangeMat, 0.96, false);
        wL.position.set(-0.22, 0.68, -0.08);
        const wR = makeBatWing(1, tealWingMat, orangeMat, 0.96, false);
        wR.position.set( 0.22, 0.68, -0.08);
        bodyPivot.add(wL, wR);
        g.userData._wingL = wL;
        g.userData._wingR = wR;
      }
      bodyPivot.add(head);

      // Lengan & Kaki
      const armL = new THREE.Group(); armL.position.set(-0.25, 0.60, 0.08);
      const armR = new THREE.Group(); armR.position.set( 0.25, 0.60, 0.08);
      [armL, armR].forEach(ar => {
        const aM = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.22, 8), orangeMat);
        aM.position.set(0, -0.08, 0.06); aM.rotation.x = -0.5;
        ar.add(aM); bodyPivot.add(ar);
      });
      const legL = new THREE.Group(); legL.position.set(-0.14, 0.24, 0.0);
      const legR = new THREE.Group(); legR.position.set( 0.14, 0.24, 0.0);
      [legL, legR].forEach(lg => {
        const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.20, 8), orangeMat);
        thigh.position.y = -0.09;
        const foot = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), orangeMat);
        foot.scale.set(1.0, 0.6, 1.45); foot.position.set(0, -0.18, 0.04);
        lg.add(thigh, foot); bodyPivot.add(lg);
      });

      // Ekor + Api Berkedip Hidup!
      const tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0.28, -0.22);
      for (let i = 0; i < 4; i++) {
        const ts = new THREE.Mesh(new THREE.SphereGeometry(0.095 - i * 0.016, 8, 8), orangeMat);
        ts.position.set(0, i * 0.055, -i * 0.12);
        tailPivot.add(ts);
      }
      const flameGroup = new THREE.Group();
      flameGroup.position.set(0, 0.26, -0.42);
      const fOut = new THREE.Mesh(new THREE.ConeGeometry(isEvolved ? 0.12 : 0.085, isEvolved ? 0.34 : 0.24, 8), flameOuterMat);
      fOut.position.y = 0.10;
      const fIn = new THREE.Mesh(new THREE.ConeGeometry(isEvolved ? 0.065 : 0.045, isEvolved ? 0.22 : 0.15, 8), flameInnerMat);
      fIn.position.y = 0.08;
      flameGroup.add(fOut, fIn);
      tailPivot.add(flameGroup);
      bodyPivot.add(tailPivot);

      g.userData.armL = armL; g.userData.armR = armR;
      g.userData.legL = legL; g.userData.legR = legR;
      g.userData._tail = tailPivot;
      g.userData._flame = flameGroup;
      if (typeof addPedestal === 'function') addPedestal(g, 0xf97316, 0.42);
    } else if (sp === 'bulbasaur') {
      const tealMat = new THREE.MeshStandardMaterial({ color: 0x2dd4bf, roughness: 0.38, envMap });
      const spotMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.45 });
      const bulbMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.35 });
      const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.65 });
      const petalMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.35 });

      const body = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 14), tealMat);
      body.scale.set(1.12, 0.78, 1.32);
      body.position.set(0, 0.36, -0.02);
      body.userData.skinPart = true;
      bodyPivot.add(body);

      // Totol Hijau Tua Khas Bulbasaur
      [[-0.24, 0.38, 0.12], [0.24, 0.42, -0.08], [-0.18, 0.46, -0.22]].forEach(([sx, sy, sz]) => {
        const spM = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), spotMat);
        spM.position.set(sx, sy, sz);
        bodyPivot.add(spM);
      });

      // Kepala Lebar + Telinga Segitiga + Mata Merah Anime
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 14), tealMat);
      head.scale.set(1.22, 0.82, 1.05);
      head.position.set(0, 0.48, 0.32);
      head.userData.skinPart = true;
      bodyPivot.add(head);

      [-0.18, 0.18].forEach(ex => {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.16, 6), tealMat);
        ear.position.set(ex, 0.66, 0.24);
        ear.rotation.z = ex < 0 ? 0.32 : -0.32;
        bodyPivot.add(ear);
      });
      [-0.12, 0.12].forEach(ex => {
        const eye = makeAnimeEye(0xdc2626, 0.052, false);
        eye.position.set(ex, 0.50, 0.54);
        bodyPivot.add(eye);
      });

      // Kuncup Bawang Bulbasaur -> Bunga Mekar Raksasa Venusaur!
      if (!isEvolved) {
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 12), bulbMat);
        bulb.scale.set(1.05, 0.92, 1.15);
        bulb.position.set(0, 0.68, -0.10);
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.28, 10), bulbMat);
        tip.position.set(0, 0.94, -0.14);
        tip.rotation.x = -0.25;
        bodyPivot.add(bulb, tip);
      } else {
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.14, 0.34, 10), trunkMat);
        trunk.position.set(0, 0.72, -0.10);
        bodyPivot.add(trunk);
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.035, 0.42), bulbMat);
          leaf.position.set(Math.sin(a) * 0.28, 0.64, -0.10 + Math.cos(a) * 0.28);
          leaf.rotation.y = a; leaf.rotation.x = 0.28;
          bodyPivot.add(leaf);
        }
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2;
          const petal = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), petalMat);
          petal.scale.set(1.1, 0.24, 1.45);
          petal.position.set(Math.sin(a) * 0.22, 0.90, -0.10 + Math.cos(a) * 0.22);
          petal.rotation.y = a;
          const dot = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 6), whiteMat);
          dot.position.set(Math.sin(a) * 0.25, 0.935, -0.10 + Math.cos(a) * 0.25);
          bodyPivot.add(petal, dot);
        }
        const center = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), new THREE.MeshStandardMaterial({ color: 0xfacc15 }));
        center.position.set(0, 0.92, -0.10);
        bodyPivot.add(center);
      }

      // 4 Kaki Pendek Kuat
      const legs = [];
      [[-0.22, 0.22, 0.20], [0.22, 0.22, 0.20], [-0.22, 0.22, -0.22], [0.22, 0.22, -0.22]].forEach(([lx, ly, lz]) => {
        const lg = new THREE.Group(); lg.position.set(lx, ly, lz);
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.08, 0.22, 8), tealMat);
        p.position.y = -0.10;
        lg.add(p); bodyPivot.add(lg); legs.push(lg);
      });
      g.userData.legL = legs[0]; g.userData.legR = legs[1];
      if (typeof addPedestal === 'function') addPedestal(g, 0x16a34a, 0.44);
    } else if (sp === 'squirtle') {
      const blueHex = isEvolved ? 0x2563eb : 0x38bdf8;
      const blueMat = new THREE.MeshStandardMaterial({ color: blueHex, roughness: 0.30, envMap });
      const shellMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.40 });
      const bellyMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.45 });
      const steelMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.22, metalness: 0.78 });

      const torso = new THREE.Mesh(new THREE.SphereGeometry(isEvolved ? 0.34 : 0.27, 16, 14), bellyMat);
      torso.scale.set(1.0, 1.15, 0.92);
      torso.position.set(0, 0.46, 0.05);
      bodyPivot.add(torso);

      // Tempurung Kura-Kura + Pinggiran Putih
      const shell = new THREE.Mesh(new THREE.SphereGeometry(isEvolved ? 0.36 : 0.29, 16, 14), shellMat);
      shell.scale.set(1.04, 1.20, 0.78);
      shell.position.set(0, 0.48, -0.09);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(isEvolved ? 0.33 : 0.26, 0.036, 8, 22), whiteMat);
      rim.position.set(0, 0.48, 0.02);
      bodyPivot.add(shell, rim);

      // Kepala Bulat + Mata Anime
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 14), blueMat);
      head.position.set(0, isEvolved ? 0.92 : 0.84, 0.08);
      head.userData.skinPart = true;
      bodyPivot.add(head);

      [-0.09, 0.09].forEach(ex => {
        const eye = makeAnimeEye(0x991b1b, 0.048, false);
        eye.position.set(ex, head.position.y + 0.02, 0.28);
        bodyPivot.add(eye);
      });

      if (isEvolved) {
        // 2 Meriam Air Logam Blastoise di Bahu!
        [-0.22, 0.22].forEach(cx => {
          const cannon = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.085, 0.42, 12), steelMat);
          cannon.rotation.x = Math.PI / 3.2;
          cannon.position.set(cx, 0.88, -0.04);
          const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.06, 10), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
          nozzle.rotation.x = Math.PI / 3.2;
          nozzle.position.set(cx, 0.98, 0.14);
          bodyPivot.add(cannon, nozzle);
        });
      }

      const armL = new THREE.Group(); armL.position.set(-0.26, 0.58, 0.08);
      const armR = new THREE.Group(); armR.position.set( 0.26, 0.58, 0.08);
      [armL, armR].forEach(ar => {
        const a = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.048, 0.22, 8), blueMat);
        a.position.set(0, -0.08, 0.05); a.rotation.x = -0.45;
        ar.add(a); bodyPivot.add(ar);
      });
      const legL = new THREE.Group(); legL.position.set(-0.14, 0.22, 0.02);
      const legR = new THREE.Group(); legR.position.set( 0.14, 0.22, 0.02);
      [legL, legR].forEach(lg => {
        const l = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.068, 0.20, 8), blueMat);
        l.position.y = -0.09;
        lg.add(l); bodyPivot.add(lg);
      });

      // Ekor Tupai Melingkar Squirtle!
      const tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0.26, -0.26);
      const curl = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.055, 8, 16, Math.PI * 1.65), blueMat);
      curl.rotation.y = Math.PI / 2;
      curl.position.set(0, 0.08, -0.10);
      tailPivot.add(curl);
      bodyPivot.add(tailPivot);

      g.userData.armL = armL; g.userData.armR = armR;
      g.userData.legL = legL; g.userData.legR = legR;
      g.userData._tail = tailPivot;
      if (typeof addPedestal === 'function') addPedestal(g, blueHex, 0.42);
    } else {
      // Eevee / Gengar / Snorlax / Pokemon lainnya dengan detail anime
      const isGengar = sp === 'gengar';
      const mainHex = isGengar ? 0x6b21a8 : (sp === 'snorlax' ? 0x0f766e : (char.primaryColor || 0xb45309));
      const mainMat = new THREE.MeshStandardMaterial({ color: mainHex, roughness: 0.36, envMap });
      const creamMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.5 });

      const torso = new THREE.Mesh(new THREE.SphereGeometry(isGengar ? 0.38 : 0.26, 16, 14), mainMat);
      torso.scale.set(1.06, isGengar ? 1.05 : 1.0, isGengar ? 1.0 : 1.25);
      torso.position.set(0, isGengar ? 0.56 : 0.40, 0);
      torso.userData.skinPart = true;
      bodyPivot.add(torso);

      if (isGengar) {
        [-0.14, 0.14].forEach(ex => {
          const eye = makeAnimeEye(0xef4444, 0.062, false);
          eye.position.set(ex, 0.64, 0.33);
          bodyPivot.add(eye);
        });
        const grin = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.10, 0.06), whiteMat);
        grin.position.set(0, 0.48, 0.35);
        bodyPivot.add(grin);
        [-0.24, 0.24].forEach(hx => {
          const ear = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.28, 6), mainMat);
          ear.position.set(hx, 0.94, 0.0);
          ear.rotation.z = hx < 0 ? 0.35 : -0.35;
          bodyPivot.add(ear);
        });
      } else {
        // Eevee Anime (bulu leher krem + telinga rubah panjang + ekor berbulu!)
        const ruff = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.09, 10, 18), creamMat);
        ruff.rotation.x = Math.PI / 2;
        ruff.position.set(0, 0.54, 0.16);
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 14), mainMat);
        head.position.set(0, 0.72, 0.20);
        head.userData.skinPart = true;
        bodyPivot.add(ruff, head);

        [-0.09, 0.09].forEach(ex => {
          const eye = makeAnimeEye(0x78350f, 0.048, false);
          eye.position.set(ex, 0.74, 0.40);
          bodyPivot.add(eye);
        });
        [-0.14, 0.14].forEach(ex => {
          const ear = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.34, 8), mainMat);
          ear.position.set(ex, 0.98, 0.14);
          ear.rotation.z = ex < 0 ? 0.42 : -0.42;
          bodyPivot.add(ear);
        });
        const tailPivot = new THREE.Group();
        tailPivot.position.set(0, 0.42, -0.26);
        const tailBody = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 10), mainMat);
        tailBody.scale.set(0.8, 1.35, 0.9);
        tailBody.position.set(0, 0.12, -0.10);
        tailBody.rotation.x = -0.45;
        const tailTip = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.22, 8), creamMat);
        tailTip.position.set(0, 0.28, -0.18);
        tailTip.rotation.x = -0.35;
        tailPivot.add(tailBody, tailTip);
        bodyPivot.add(tailPivot);
        g.userData._tail = tailPivot;
      }

      const legL = new THREE.Group(); legL.position.set(-0.14, 0.20, 0.10);
      const legR = new THREE.Group(); legR.position.set( 0.14, 0.20, 0.10);
      [legL, legR].forEach(lg => {
        const l = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.055, 0.20, 8), mainMat);
        l.position.y = -0.09;
        lg.add(l); bodyPivot.add(lg);
      });
      g.userData.legL = legL; g.userData.legR = legR;
      if (typeof addPedestal === 'function') addPedestal(g, mainHex, 0.42);
    }

    const dizzy = createDizzyRing(1.36);
    g.add(dizzy);
    g.userData.dizzyRing = dizzy;
    g.userData._animType = 'anime_pokemon';
    g.userData._bodyPivot = bodyPivot;
    return g;
  }

  // =======================================================================
  // 3. BOBOIBOY 3D LEBIH MIRIP KARTUN (JAM KUASA, HELAI PUTIH, TOPI & KUASA)
  // =======================================================================
  function buildCartoonBoboiboyMesh(char, isEvolved, envMap) {
    const g = new THREE.Group();
    const bodyPivot = new THREE.Group();
    g.add(bodyPivot);

    const el = char.elemType || 'lightning';
    const styles = {
      lightning: { jacket: isEvolved ? 0x111827 : 0xfacc15, trim: 0xdc2626, cap: isEvolved ? 0x111827 : 0xfacc15, visor: 0xdc2626, eye: 0xdc2626, glow: 0xef4444, backCap: isEvolved },
      earth:     { jacket: isEvolved ? 0x78350f : 0xb45309, trim: 0xf59e0b, cap: 0x78350f, visor: 0xf59e0b, eye: 0xd97706, glow: 0xf59e0b, backCap: false },
      wind:      { jacket: isEvolved ? 0x0284c7 : 0x38bdf8, trim: 0xe0f2fe, cap: 0x0284c7, visor: 0x38bdf8, eye: 0x0284c7, glow: 0x38bdf8, backCap: false },
      fire:      { jacket: isEvolved ? 0xea580c : 0xf97316, trim: 0xfacc15, cap: 0xea580c, visor: 0x1e293b, eye: 0xf97316, glow: 0xf97316, backCap: true },
      ice:       { jacket: isEvolved ? 0x0891b2 : 0x22d3ee, trim: 0xf8fafc, cap: 0x06b6d4, visor: 0x1e3a8a, eye: 0x06b6d4, glow: 0x67e8f9, backCap: false }
    };
    const st = styles[el] || styles.lightning;

    const jacketMat = new THREE.MeshStandardMaterial({ color: st.jacket, roughness: 0.32, metalness: 0.14, envMap });
    const trimMat = new THREE.MeshStandardMaterial({ color: st.trim, roughness: 0.35, envMap });
    const capMat = new THREE.MeshStandardMaterial({ color: st.cap, roughness: 0.30, envMap });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x3b2314, roughness: 0.6 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xfde2c4, roughness: 0.45 });
    const glowMat = new THREE.MeshStandardMaterial({ color: st.glow, emissive: st.glow, emissiveIntensity: 0.85, roughness: 0.12 });

    // 1. Kaki & Sepatu Sporty Khas BoBoiBoy
    const legL = new THREE.Group(); legL.position.set(-0.11, 0.37, 0);
    const legR = new THREE.Group(); legR.position.set( 0.11, 0.37, 0);
    [legL, legR].forEach(lg => {
      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.064, 0.24, 10), darkMat);
      thigh.position.y = -0.11;
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.095, 0.24), jacketMat);
      shoe.position.set(0, -0.27, 0.04);
      shoe.userData.skinPart = true;
      const sole = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.032, 0.255), whiteMat);
      sole.position.set(0, -0.32, 0.04);
      lg.add(thigh, shoe, sole);
      bodyPivot.add(lg);
    });

    // 2. Jaket Berkerah & Resleting Tengah + Emblem Dada
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.20, 0.39, 14), jacketMat);
    torso.position.y = 0.57;
    torso.userData.skinPart = true;
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.045, 8, 16), trimMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.76;
    const zipLine = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.38, 0.39), trimMat);
    zipLine.position.y = 0.57;
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.205, 0.055, 14), darkMat);
    belt.position.y = 0.40;
    const chestEmblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.058, 0), glowMat);
    chestEmblem.position.set(0, 0.62, 0.195);
    bodyPivot.add(torso, collar, zipLine, belt, chestEmblem);

    // 3. Lengan + JAM KUASA di Tangan Kiri + Senjata Elemen Tahap 2
    const armL = new THREE.Group(); armL.position.set(-0.24, 0.71, 0);
    const armR = new THREE.Group(); armR.position.set( 0.24, 0.71, 0);
    let spinWeapon = null;

    [armL, armR].forEach((ar, idx) => {
      const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), jacketMat);
      shoulder.userData.skinPart = true;
      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.052, 0.24, 10), el === 'fire' ? darkMat : jacketMat);
      sleeve.position.y = -0.12;
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.064, 10, 10), isEvolved ? darkMat : skinMat);
      hand.position.y = -0.25;
      ar.add(shoulder, sleeve, hand);

      // JAM KUASA Ikonik di Pergelangan Kiri!
      if (idx === 0) {
        const band = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.055, 10), darkMat);
        band.position.y = -0.19;
        const watchDial = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), glowMat);
        watchDial.position.set(-0.048, -0.19, 0.03);
        ar.add(band, watchDial);
      }

      // Senjata Kuasa Tahap 2 (Evolusi)
      if (isEvolved) {
        if (el === 'lightning') {
          const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.16, 8), darkMat);
          hilt.rotation.x = Math.PI / 2; hilt.position.set(0, -0.26, 0.06);
          const blade = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.065, 0.56), glowMat);
          blade.position.set(0, -0.26, 0.36);
          ar.add(hilt, blade);
        } else if (el === 'earth') {
          const golemFist = new THREE.Mesh(new THREE.DodecahedronGeometry(0.135, 0), trimMat);
          golemFist.position.set(0, -0.27, 0.04);
          const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), glowMat);
          core.position.set(0, -0.27, 0.14);
          ar.add(golemFist, core);
        } else if (el === 'fire' && idx === 1) {
          const chakram = new THREE.Group();
          chakram.position.set(0.06, -0.26, 0.16);
          const ring = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.032, 8, 18), glowMat);
          for (let k = 0; k < 4; k++) {
            const a = (k / 4) * Math.PI * 2;
            const sp = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.12, 5), trimMat);
            sp.position.set(Math.cos(a) * 0.19, Math.sin(a) * 0.19, 0);
            sp.rotation.z = a - Math.PI / 2;
            chakram.add(sp);
          }
          chakram.add(ring);
          ar.add(chakram);
          spinWeapon = chakram;
        } else if (el === 'ice' && idx === 1) {
          const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.095, 0.38, 10), glowMat);
          barrel.rotation.x = Math.PI / 2;
          barrel.position.set(0, -0.25, 0.20);
          const ring = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.022, 6, 14), whiteMat);
          ring.position.set(0, -0.25, 0.34);
          ar.add(barrel, ring);
        }
      }
      bodyPivot.add(ar);
    });

    // Hoverboard Taufan (Evolusi Angin)
    let hoverboard = null;
    if (isEvolved && el === 'wind') {
      hoverboard = new THREE.Group();
      const board = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.055, 0.88), capMat);
      const glowTrim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.025, 8, 22), glowMat);
      glowTrim.rotation.x = Math.PI / 2;
      glowTrim.position.y = -0.04;
      hoverboard.add(board, glowTrim);
      hoverboard.position.set(0, 0.06, 0.02);
      bodyPivot.add(hoverboard);
    }

    // 4. Kepala Kartun + Alis + Mata Berwarna Elemen + Helai Rambut Putih Ikonik!
    const headPivot = new THREE.Group();
    headPivot.position.set(0, 0.99, 0);
    bodyPivot.add(headPivot);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.245, 18, 16), skinMat);
    head.scale.set(1.02, 1.0, 0.98);
    headPivot.add(head);

    [-0.088, 0.088].forEach(ex => {
      const eye = makeAnimeEye(st.eye, 0.048, false);
      eye.position.set(ex, -0.01, 0.22);
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.022, 0.02), hairMat);
      brow.position.set(ex, 0.062, 0.225);
      brow.rotation.z = ex < 0 ? -0.14 : 0.14;
      headPivot.add(eye, brow);
    });

    // Rambut Cokelat Gelap + 1 Helai Rambut Putih Khas BoBoiBoy di Depan Kiri!
    const hairBack = new THREE.Mesh(new THREE.SphereGeometry(0.252, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.65), hairMat);
    hairBack.rotation.x = -0.35;
    headPivot.add(hairBack);

    const whiteStreak = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.15, 6), whiteMat);
    whiteStreak.position.set(-0.08, 0.10, 0.22);
    whiteStreak.rotation.set(0.55, 0, 0.35);
    const brownLock = new THREE.Mesh(new THREE.ConeGeometry(0.040, 0.14, 6), hairMat);
    brownLock.position.set(0.06, 0.11, 0.22);
    brownLock.rotation.set(0.50, 0, -0.25);
    headPivot.add(whiteStreak, brownLock);

    // 5. Topi Ikonik BoBoiBoy (miring/terbalik + 3 sirip crest + logo elemen!)
    const capGroup = new THREE.Group();
    capGroup.position.set(0, 0.08, 0);
    capGroup.rotation.z = -0.12;
    if (st.backCap) capGroup.rotation.y = Math.PI;

    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.268, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), capMat);
    dome.userData.skinPart = true;
    const capBand = new THREE.Mesh(new THREE.TorusGeometry(0.262, 0.022, 8, 24), trimMat);
    capBand.rotation.x = Math.PI / 2;
    capBand.position.y = 0.015;
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.036, 0.25), new THREE.MeshStandardMaterial({ color: st.visor, roughness: 0.35 }));
    visor.position.set(0, 0.005, 0.24);
    visor.rotation.x = 0.12;
    capGroup.add(dome, capBand, visor);

    // Sirip puncak topi khas BoBoiBoy
    for (let i = 0; i < 3; i++) {
      const crest = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.12, 5), trimMat);
      crest.position.set(0, 0.28 - i * 0.03, 0.06 - i * 0.11);
      crest.rotation.x = -0.38;
      capGroup.add(crest);
    }

    // Logo Elemen di Depan Topi
    const capLogo = new THREE.Mesh(new THREE.OctahedronGeometry(0.062, 0), glowMat);
    capLogo.scale.set(1.0, 1.2, 0.45);
    capLogo.position.set(0, 0.13, st.backCap ? -0.26 : 0.26);
    capGroup.add(capLogo);
    headPivot.add(capGroup);

    if (typeof addPedestal === 'function') addPedestal(g, st.glow, 0.42);
    const dizzy = createDizzyRing(1.50);
    g.add(dizzy);

    g.userData.dizzyRing = dizzy;
    g.userData._animType = 'boboiboy_cartoon';
    g.userData._bodyPivot = bodyPivot;
    g.userData._head = headPivot;
    g.userData._spinWeapon = spinWeapon;
    g.userData._hoverboard = hoverboard;
    g.userData.armL = armL;
    g.userData.armR = armR;
    g.userData.legL = legL;
    g.userData.legR = legR;
    return g;
  }

  // =======================================================================
  // 4. PASANG KE createCuteCharacterMesh (OVERIDE BERSIH + PERTAHANKAN SKIN)
  // =======================================================================
  if (typeof createCuteCharacterMesh === 'function') {
    const _prevCreateMesh = createCuteCharacterMesh;
    createCuteCharacterMesh = function (char, isEvolved = false, envMap = null) {
      let mesh;
      if (char && char.isDragon) {
        mesh = buildHTTYDDragonMesh(char, isEvolved, envMap);
      } else if (char && char.isPokemon) {
        mesh = buildAnimePokemonMesh(char, isEvolved, envMap);
      } else if (char && char.isBoboiboy) {
        mesh = buildCartoonBoboiboyMesh(char, isEvolved, envMap);
      } else {
        mesh = _prevCreateMesh(char, isEvolved, envMap);
      }
      if (char && char._overrideSkinHex !== undefined && char._overrideSkinHex !== null) {
        applyOverrideSkin(mesh, char._overrideSkinHex);
      }
      return mesh;
    };
  }

  // =======================================================================
  // 5. ANIMASI REAL-TIME 60FPS (KEPAK SAYAP, API EKOR, CAKRAM & NAPAS IDLE)
  // =======================================================================
  function animateAliveMesh(mesh, t, dt, seedOffset = 0) {
    if (!mesh || !mesh.userData) return;
    const ud = mesh.userData;
    const isMoving = !!ud._isMoving;

    // Kepak Sayap Naga HTTYD & Charizard
    if (ud._wingL && ud._wingR) {
      const flapFreq = ud._isFastWing ? 26.0 : (isMoving ? 11.5 : 4.8);
      const flapAmp = ud._isFastWing ? 0.42 : (isMoving ? 0.68 : 0.34);
      const flap = Math.sin(t * flapFreq + seedOffset) * flapAmp;
      ud._wingL.rotation.z = flap + 0.14;
      ud._wingR.rotation.z = -flap - 0.14;
    }

    // Kibas Ekor Halus (Naga & Pokémon)
    if (ud._tail) {
      ud._tail.rotation.y = Math.sin(t * (isMoving ? 8.5 : 3.2) + seedOffset) * (isMoving ? 0.32 : 0.18);
    }

    // Telinga Pikachu bergoyang lucu
    if (ud._earL && ud._earR) {
      const twitch = Math.sin(t * 3.4 + seedOffset) * 0.08;
      ud._earL.rotation.z = 0.42 + twitch;
      ud._earR.rotation.z = -0.58 - twitch;
    }

    // Api Ekor Charmander / Charizard berkedip hidup
    if (ud._flame) {
      const f = 0.90 + Math.sin(t * 22 + seedOffset) * 0.18 + Math.cos(t * 15) * 0.08;
      ud._flame.scale.set(f, 0.95 + Math.sin(t * 19) * 0.22, f);
    }

    // Cakram Api Blaze berputar
    if (ud._spinWeapon) {
      ud._spinWeapon.rotation.z += dt * 9.5;
    }

    // Efek Napas & Melayang Lembut saat Diam (Idle)
    if (!isMoving && ud._bodyPivot) {
      if (ud._animType === 'httyd_dragon') {
        ud._bodyPivot.position.y = 0.06 + Math.sin(t * 3.8 + seedOffset) * 0.045;
      } else if (ud._hoverboard) {
        ud._bodyPivot.position.y = 0.07 + Math.sin(t * 4.2 + seedOffset) * 0.05;
      } else if (ud._animType === 'boboiboy_cartoon' || ud._animType === 'anime_pokemon') {
        ud._bodyPivot.position.y = Math.sin(t * 2.8 + seedOffset) * 0.018;
      }
    }
  }

  let lastAliveNow = performance.now();
  function characterAliveLoop(now) {
    requestAnimationFrame(characterAliveLoop);
    const dt = Math.min(0.05, (now - lastAliveNow) / 1000);
    lastAliveNow = now;
    const t = now * 0.001;

    if (Array.isArray(players)) {
      for (let i = 0; i < players.length; i++) {
        if (players[i] && players[i].mesh) animateAliveMesh(players[i].mesh, t, dt, i * 1.37);
      }
    }
    if (typeof isCharPickerOpen !== 'undefined' && isCharPickerOpen && typeof previewMesh !== 'undefined' && previewMesh) {
      animateAliveMesh(previewMesh, t, dt, 0.5);
    }
  }
  requestAnimationFrame(characterAliveLoop);

  // =======================================================================
  // 6. GERAKAN SUPER SMOOTH KHUSUS BOBOIBOY, NAGA HTTYD & POKEMON
  // =======================================================================
  function smoothResetPose(mesh, targetYaw, baseScale) {
    if (!mesh) return;
    const ud = mesh.userData || {};
    ud._isMoving = false;
    if (ud._bodyPivot) ud._bodyPivot.position.y = ud._animType === 'httyd_dragon' ? 0.06 : 0;
    if (ud.armL) ud.armL.rotation.set(0, 0, 0);
    if (ud.armR) ud.armR.rotation.set(0, 0, 0);
    if (ud.legL) ud.legL.rotation.set(0, 0, 0);
    if (ud.legR) ud.legR.rotation.set(0, 0, 0);
    mesh.rotation.set(0, targetYaw, 0);
    mesh.scale.setScalar(baseScale);
  }

  if (typeof animateSmoothPath === 'function') {
    const _prevSmoothPath = animateSmoothPath;
    animateSmoothPath = function (player, stepTiles) {
      const ch = player && player.char;
      if (!ch || (!ch.isBoboiboy && !ch.isDragon && !ch.isPokemon)) {
        return _prevSmoothPath(player, stepTiles);
      }

      return new Promise(resolve => {
        if (!stepTiles || !stepTiles.length) { resolve(); return; }

        const startPos = player.mesh.position.clone();
        const lastTile = stepTiles[stepTiles.length - 1];
        const endPos = getPlayerSlotPosition(lastTile, currentPlayerIdx);
        const waypoints = [startPos];
        for (let i = 0; i < stepTiles.length - 1; i++) waypoints.push(getTilePosition(stepTiles[i]));
        waypoints.push(endPos);

        const curve = new THREE.CatmullRomCurve3(waypoints, false, 'centripetal', 0.28);
        const totalSteps = stepTiles.length;
        const ud = player.mesh.userData || {};
        ud._isMoving = true;

        const isDragonFly = !!ch.isDragon || (ch.isPokemon && ud._wingL && ud._wingR);
        const isHover = !!(ch.isBoboiboy && ud._hoverboard);
        const baseScale = player.evoLevel >= 2 ? 1.24 : (player.evoLevel === 1 ? 1.15 : 1.0);
        const msPerTile = isDragonFly ? 460 : (isHover ? 430 : 475);
        const totalDuration = Math.max(400, totalSteps * msPerTile);

        player.mesh.rotation.order = 'YXZ';
        const initTan = curve.getTangentAt(0.01);
        let curYaw = Math.atan2(initTan.x, initTan.z);
        let smoothRoll = 0, smoothPitch = 0;
        let startTime = null, lastNow = null, lastTrail = 0, lastSoundStep = -1;

        function step(now) {
          if (startTime === null) { startTime = now; lastNow = now; }
          const dt = Math.min(0.05, (now - lastNow) / 1000);
          lastNow = now;
          const t = Math.max(0, Math.min(1, (now - startTime) / totalDuration));

          // Easing sinusoidal ultra-halus (mulai lembut -> melaju stabil -> berhenti rapi)
          const moveT = 0.5 - 0.5 * Math.cos(Math.PI * t);
          const env = Math.sin(Math.PI * Math.min(1, Math.max(0, t)));
          const smoothEnv = Math.pow(env, 0.45);

          const pt = curve.getPointAt(moveT);
          const tan = curve.getTangentAt(moveT);
          const stepProgress = moveT * totalSteps;
          const curStepIdx = Math.min(totalSteps - 1, Math.floor(stepProgress));
          const localStepT = stepProgress - curStepIdx;

          if (curStepIdx !== lastSoundStep) {
            lastSoundStep = curStepIdx;
            if (typeof sfx !== 'undefined') {
              if (isDragonFly) { if (curStepIdx % 2 === 0) sfx.playDragonFly(); }
              else if (isHover) { if (curStepIdx % 2 === 0) sfx.playSnowSlide(); }
              else if (ch.isPokemon) sfx.playPokemonStep();
              else sfx.playHop();
            }
          }

          // Damped yaw & banking roll (frame-rate independent, bebas patah-patah!)
          const desiredYaw = Math.atan2(tan.x, tan.z);
          const deltaYaw = Math.atan2(Math.sin(desiredYaw - curYaw), Math.cos(desiredYaw - curYaw));
          const lerpAlpha = 1 - Math.exp(-14 * dt);
          curYaw += deltaYaw * lerpAlpha;

          const targetRoll = THREE.MathUtils.clamp(-deltaYaw * 1.65, -0.32, 0.32) * smoothEnv;
          smoothRoll += (targetRoll - smoothRoll) * (1 - Math.exp(-10 * dt));

          const forward = new THREE.Vector3(Math.sin(curYaw), 0, Math.cos(curYaw)).normalize();
          const backward = forward.clone().negate();
          if (typeof updateChaseCamera === 'function') updateChaseCamera(player, forward);

          if (isDragonFly) {
            // Naga HTTYD & Charizard: Terbang meluncur elegan mengikuti lintasan
            const targetPitch = 0.14 * smoothEnv;
            smoothPitch += (targetPitch - smoothPitch) * (1 - Math.exp(-10 * dt));
            const flyY = (0.78 + Math.sin(stepProgress * Math.PI * 1.5) * 0.14) * smoothEnv;
            player.mesh.position.set(pt.x, pt.y + flyY, pt.z);
            player.mesh.rotation.set(smoothPitch, curYaw, smoothRoll);
            player.mesh.scale.setScalar(baseScale);

            if (now - lastTrail > 65 && typeof spawnMoveTrail === 'function') {
              lastTrail = now;
              spawnMoveTrail(player.mesh.position.clone().add(new THREE.Vector3(0, 0.25, 0)), backward, player.evoLevel > 0 ? 'nos' : 'fire');
            }
          } else if (isHover) {
            // BoBoiBoy Taufan Hoverboard: Meluncur mulus sambil miring ala hoverboard
            const targetPitch = 0.10 * smoothEnv;
            smoothPitch += (targetPitch - smoothPitch) * (1 - Math.exp(-12 * dt));
            const hoverY = (0.28 + Math.sin(stepProgress * Math.PI * 2.0) * 0.06) * smoothEnv;
            player.mesh.position.set(pt.x, pt.y + hoverY, pt.z);
            player.mesh.rotation.set(smoothPitch, curYaw, smoothRoll * 1.15);
            player.mesh.scale.setScalar(baseScale);
            if (ud.armL && ud.armR) {
              ud.armL.rotation.set(0.25 * smoothEnv, 0, -0.45 * smoothEnv);
              ud.armR.rotation.set(0.25 * smoothEnv, 0,  0.45 * smoothEnv);
            }
            if (now - lastTrail > 55 && typeof spawnMoveTrail === 'function') {
              lastTrail = now;
              spawnMoveTrail(player.mesh.position.clone().add(new THREE.Vector3(0, 0.08, 0)), backward, 'nos');
            }
          } else {
            // BoBoiBoy Lari Heroik & Pokémon Berlari Lincah (Halus menapak tanah!)
            const stride = stepProgress * Math.PI * (ch.isBoboiboy ? 2.4 : 2.6);
            const runBob = Math.abs(Math.sin(stride)) * (ch.isBoboiboy ? 0.11 : 0.14) * smoothEnv;
            const targetPitch = (ch.isBoboiboy ? 0.18 : 0.10) * smoothEnv;
            smoothPitch += (targetPitch - smoothPitch) * (1 - Math.exp(-12 * dt));

            player.mesh.position.set(pt.x, pt.y + runBob, pt.z);
            player.mesh.rotation.set(smoothPitch, curYaw, smoothRoll + Math.sin(stride) * 0.04 * smoothEnv);
            player.mesh.scale.setScalar(baseScale);

            const swing = Math.sin(stride) * smoothEnv;
            if (ud.legL && ud.legR) {
              ud.legL.rotation.x =  swing * 0.78;
              ud.legR.rotation.x = -swing * 0.78;
            }
            if (ud.armL && ud.armR) {
              ud.armL.rotation.x = -swing * 0.68;
              ud.armR.rotation.x =  swing * 0.68;
              if (ch.isBoboiboy) {
                ud.armL.rotation.z = -0.10 * smoothEnv;
                ud.armR.rotation.z =  0.10 * smoothEnv;
              }
            }

            if (now - lastTrail > 75 && typeof spawnMoveTrail === 'function') {
              lastTrail = now;
              const kind = ch.isBoboiboy
                ? (ch.elemType === 'fire' ? 'fire' : (ch.elemType === 'lightning' ? 'thunder' : 'nos'))
                : 'star';
              spawnMoveTrail(pt.clone().add(new THREE.Vector3(0, 0.12, 0)), backward, kind);
            }
          }

          if (t < 1) requestAnimationFrame(step);
          else {
            player.mesh.position.copy(endPos);
            smoothResetPose(player.mesh, curYaw, baseScale);
            resolve();
          }
        }
        requestAnimationFrame(step);
      });
    };
  }
})();
// =========================================================================
// UPGRADE KARAKTER 3D V3: NARUTO ANIME + AVENGERS IKONIK + HEWAN LENGKAP
// (DENGAN TANGAN, KAKI, EKOR BERGOYANG, JUBAH BERKIBAR & JURUS MENYALA)
// =========================================================================
(function applyNarutoAvengersAnimalUpgrade() {
  if (window.__UT3D_CHAR_UPGRADE_V3) return;
  window.__UT3D_CHAR_UPGRADE_V3 = true;

  function applySkinV3(mesh, skinHex) {
    if (!mesh || skinHex === null || skinHex === undefined) return;
    const col = new THREE.Color(skinHex);
    mesh.traverse(o => {
      if (o.isMesh && o.userData && o.userData.skinPart && o.material && o.material.color) {
        o.material = o.material.clone();
        o.material.color.copy(col);
        o.material.needsUpdate = true;
      }
    });
  }

  function makeDizzyV3(yPos = 1.50) {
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

  function makeEyeV3(irisHex, radius = 0.048, glow = false) {
    const g = new THREE.Group();
    const iris = new THREE.Mesh(
      new THREE.SphereGeometry(radius, 12, 12),
      new THREE.MeshStandardMaterial({
        color: irisHex,
        emissive: glow ? irisHex : 0x000000,
        emissiveIntensity: glow ? 0.75 : 0,
        roughness: 0.15
      })
    );
    iris.scale.set(1.0, 1.06, 0.62);
    g.add(iris);

    const pupil = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 0.54, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0x0f172a })
    );
    pupil.position.z = radius * 0.34;
    g.add(pupil);

    const glint = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 0.27, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    glint.position.set(radius * 0.26, radius * 0.30, radius * 0.54);
    g.add(glint);
    return g;
  }

  function addHeroCape(parent, yTop, zBack, colorHex, trimHex) {
    const pivot = new THREE.Group();
    pivot.position.set(0, yTop, zBack);
    const capeMat = new THREE.MeshStandardMaterial({
      color: colorHex,
      roughness: 0.52,
      side: THREE.DoubleSide
    });
    const cloth = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.03), capeMat);
    cloth.position.set(0, -0.28, -0.04);
    cloth.rotation.x = 0.16;
    pivot.add(cloth);

    if (trimHex !== undefined) {
      const trim = new THREE.Mesh(
        new THREE.BoxGeometry(0.44, 0.055, 0.036),
        new THREE.MeshStandardMaterial({ color: trimHex, roughness: 0.3, metalness: 0.45 })
      );
      trim.position.set(0, -0.54, -0.085);
      trim.rotation.x = 0.16;
      pivot.add(trim);
    }
    parent.add(pivot);
    return pivot;
  }

  // =======================================================================
  // 1. NARUTO DKK (NARUTO, SASUKE, KAKASHI, SAKURA, ITACHI, GAARA, DLL.)
  // =======================================================================
  function detectNarutoWho(char) {
    const txt = `${char.id || ''} ${char.label || ''} ${char.defaultName || ''} ${char.evoLabel || ''}`.toLowerCase();
    if (/sasuke|uchiha|chidori|susanoo/.test(txt)) return 'sasuke';
    if (/kakashi|hatake|raikiri|copy/.test(txt)) return 'kakashi';
    if (/sakura|haruno|byakugou/.test(txt)) return 'sakura';
    if (/itachi|akatsuki|amaterasu/.test(txt)) return 'itachi';
    if (/gaara|pasir|sand|shukaku/.test(txt)) return 'gaara';
    if (/minato|hokage|yondaime/.test(txt)) return 'minato';
    if (/hinata|byakugan|hyuga/.test(txt)) return 'hinata';
    if (/naruto|uzumaki|kurama|rasengan/.test(txt)) return 'naruto';

    const list = Array.isArray(CHARACTERS) ? CHARACTERS.filter(c => c && c.isNaruto) : [];
    const idx = list.findIndex(c => c.id === char.id);
    return ['naruto', 'sasuke', 'kakashi', 'sakura', 'itachi'][Math.max(0, idx) % 5];
  }

  function buildNarutoAnimeMesh(char, isEvolved, envMap) {
    const who = detectNarutoWho(char);
    const g = new THREE.Group();
    const bodyPivot = new THREE.Group();
    g.add(bodyPivot);

    const skinMat = new THREE.MeshStandardMaterial({ color: 0xfde2c4, roughness: 0.46 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 });
    const metalMat = new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.2, metalness: 0.78, envMap });

    const isKurama = who === 'naruto' && isEvolved;
    const outfitConfigs = {
      naruto:  { top: isKurama ? 0xfbbf24 : 0xf97316, sub: 0x1e293b, pants: isKurama ? 0xf59e0b : 0xf97316, hair: 0xfacc15, eye: isKurama ? 0xef4444 : 0x0284c7, band: 0x1e293b, glow: 0x38bdf8 },
      sasuke:  { top: 0xe2e8f0, sub: 0x4c1d95, pants: 0x1e293b, hair: 0x0f172a, eye: 0xdc2626, band: 0x1e3a8a, glow: 0x38bdf8 },
      kakashi: { top: 0x15803d, sub: 0x1e3a8a, pants: 0x1e3a8a, hair: 0xe2e8f0, eye: 0x1e293b, band: 0x1e3a8a, glow: 0x38bdf8 },
      sakura:  { top: 0xe11d48, sub: 0xf8fafc, pants: 0x1e293b, hair: 0xf472b6, eye: 0x16a34a, band: 0xe11d48, glow: 0xf472b6 },
      itachi:  { top: 0x0f172a, sub: 0xdc2626, pants: 0x0f172a, hair: 0x090d16, eye: 0xdc2626, band: 0x1e293b, glow: 0xef4444 },
      gaara:   { top: 0x7f1d1d, sub: 0xd6d3d1, pants: 0x450a0a, hair: 0xb91c1c, eye: 0x14b8a6, band: 0x7f1d1d, glow: 0xd97706 },
      minato:  { top: 0xf8fafc, sub: 0xdc2626, pants: 0x1e3a8a, hair: 0xfde047, eye: 0x0284c7, band: 0x1e3a8a, glow: 0x38bdf8 },
      hinata:  { top: 0xc4b5fd, sub: 0xfef3c7, pants: 0x1e3a8a, hair: 0x1e1b4b, eye: 0xe0e7ff, band: 0x1e293b, glow: 0x38bdf8 }
    };
    const cfg = outfitConfigs[who] || outfitConfigs.naruto;

    const topMat = new THREE.MeshStandardMaterial({
      color: cfg.top,
      emissive: isKurama ? 0xf97316 : 0x000000,
      emissiveIntensity: isKurama ? 0.45 : 0,
      roughness: 0.36,
      envMap
    });
    const subMat = new THREE.MeshStandardMaterial({ color: cfg.sub, roughness: 0.45 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: cfg.pants, roughness: 0.48 });
    const hairMat = new THREE.MeshStandardMaterial({ color: cfg.hair, roughness: 0.44 });
    const bandMat = new THREE.MeshStandardMaterial({ color: cfg.band, roughness: 0.4 });
    const glowMat = new THREE.MeshStandardMaterial({ color: cfg.glow, emissive: cfg.glow, emissiveIntensity: 0.95, roughness: 0.1 });

    // 1. Kaki & Sandal Ninja
    const legL = new THREE.Group(); legL.position.set(-0.11, 0.39, 0);
    const legR = new THREE.Group(); legR.position.set( 0.11, 0.39, 0);
    [legL, legR].forEach((lg, idx) => {
      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.064, 0.25, 10), who === 'sakura' ? skinMat : pantsMat);
      thigh.position.y = -0.12;
      if (who === 'sakura') {
        const shortP = new THREE.Mesh(new THREE.CylinderGeometry(0.076, 0.074, 0.11, 10), darkMat);
        shortP.position.y = -0.05;
        lg.add(shortP);
      } else if (idx === 1) {
        // Perban putih & kantung kunai di paha kanan
        const wrap = new THREE.Mesh(new THREE.CylinderGeometry(0.076, 0.074, 0.06, 10), whiteMat);
        wrap.position.y = -0.09;
        const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.09, 0.08), darkMat);
        pouch.position.set(0.075, -0.09, 0);
        lg.add(wrap, pouch);
      }
      const sandal = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.10, 0.22), who === 'sakura' ? darkMat : new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.5 }));
      sandal.position.set(0, -0.29, 0.03);
      const toe = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.05, 0.06), skinMat);
      toe.position.set(0, -0.31, 0.14);
      lg.add(thigh, sandal, toe);
      bodyPivot.add(lg);
    });

    // 2. Tubuh & Kostum Khas Tiap Shinobi
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.20, 0.40, 14), topMat);
    torso.position.y = 0.59;
    torso.userData.skinPart = true;
    bodyPivot.add(torso);

    if (who === 'naruto') {
      // Bahu hitam, kerah putih & pusaran Uzumaki di punggung
      const shoulderBar = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.195, 0.11, 14), subMat);
      shoulderBar.position.y = 0.72;
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.04, 8, 16), whiteMat);
      collar.rotation.x = Math.PI / 2; collar.position.y = 0.79;
      const zip = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.36, 0.39), subMat);
      zip.position.y = 0.59;
      const uzuSwirl = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.018, 8, 16), new THREE.MeshBasicMaterial({ color: 0xdc2626 }));
      uzuSwirl.position.set(0, 0.60, -0.20);
      bodyPivot.add(shoulderBar, collar, zip, uzuSwirl);
    } else if (who === 'sasuke') {
      // Kerah tinggi + sabuk tali ungu Shimenawa + kipas Uchiha di punggung
      const highCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.185, 0.13, 14, 1, true), topMat);
      highCollar.position.y = 0.80;
      const ropeBelt = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.048, 8, 18), subMat);
      ropeBelt.rotation.x = Math.PI / 2; ropeBelt.position.y = 0.44;
      const ropeKnot = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), subMat);
      ropeKnot.position.set(0, 0.44, -0.23);
      const fanTop = new THREE.Mesh(new THREE.CircleGeometry(0.07, 12), new THREE.MeshBasicMaterial({ color: 0xdc2626, side: THREE.DoubleSide }));
      fanTop.position.set(0, 0.65, -0.205);
      bodyPivot.add(highCollar, ropeBelt, ropeKnot, fanTop);
    } else if (who === 'kakashi') {
      // Rompi Hijau Jonin + 2 kantung dada
      const vest = new THREE.Mesh(new THREE.BoxGeometry(0.39, 0.36, 0.36), topMat);
      vest.position.y = 0.60; vest.userData.skinPart = true;
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.048, 8, 16), topMat);
      collar.rotation.x = Math.PI / 2; collar.position.y = 0.78;
      [-0.10, 0.10].forEach(px => {
        const pock = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.05), new THREE.MeshStandardMaterial({ color: 0x166534 }));
        pock.position.set(px, 0.56, 0.19);
        bodyPivot.add(pock);
      });
      bodyPivot.add(vest, collar);
    } else if (who === 'sakura') {
      const trim = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.03, 8, 16), whiteMat);
      trim.rotation.x = Math.PI / 2; trim.position.y = 0.78;
      const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.26, 0.18, 14), topMat);
      skirt.position.y = 0.40; skirt.userData.skinPart = true;
      const circleCrest = new THREE.Mesh(new THREE.RingGeometry(0.045, 0.075, 16), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }));
      circleCrest.position.set(0, 0.62, -0.205);
      bodyPivot.add(trim, skirt, circleCrest);
    } else if (who === 'itachi') {
      // Jubah Akatsuki + Awan Merah
      const cloak = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.28, 0.56, 14), topMat);
      cloak.position.y = 0.52;
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.21, 0.15, 14, 1, true), topMat);
      collar.position.y = 0.83;
      [[-0.12, 0.55, 0.22], [0.13, 0.40, 0.23], [0, 0.58, -0.23]].forEach(([cx, cy, cz]) => {
        const cloud = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), subMat);
        cloud.scale.set(1.4, 0.75, 0.45);
        cloud.position.set(cx, cy, cz);
        bodyPivot.add(cloud);
      });
      bodyPivot.add(cloak, collar);
    } else if (who === 'gaara') {
      // Kendi Pasir Raksasa di Punggung Gaara
      const gourd = new THREE.Group();
      gourd.position.set(0, 0.62, -0.28);
      gourd.rotation.z = 0.22;
      const gMat = new THREE.MeshStandardMaterial({ color: 0xd6b286, roughness: 0.7 });
      const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), gMat); b1.position.y = -0.10;
      const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), gMat); b2.position.y = 0.14;
      gourd.add(b1, b2);
      bodyPivot.add(gourd);
    } else if (who === 'minato') {
      const cape = addHeroCape(bodyPivot, 0.78, -0.18, 0xf8fafc, 0xdc2626);
      g.userData._cape = cape;
    }

    // 3. Lengan + Jurus Menyala (Rasengan, Chidori, Raikiri, Tinju Chakra!)
    const armL = new THREE.Group(); armL.position.set(-0.24, 0.73, 0);
    const armR = new THREE.Group(); armR.position.set( 0.24, 0.73, 0);
    let spinOrb = null;

    [armL, armR].forEach((ar, idx) => {
      const sleeveCol = (who === 'kakashi') ? subMat : ((who === 'sakura') ? skinMat : topMat);
      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.050, 0.24, 10), sleeveCol);
      sleeve.position.y = -0.12;
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 10), (who === 'sakura' || who === 'kakashi') ? darkMat : skinMat);
      hand.position.y = -0.25;
      ar.add(sleeve, hand);

      // Jurus Tangan!
      if ((who === 'naruto' || who === 'minato') && idx === 1) {
        const orbGroup = new THREE.Group();
        orbGroup.position.set(0.04, -0.28, 0.12);
        const core = new THREE.Mesh(new THREE.SphereGeometry(isEvolved ? 0.12 : 0.095, 12, 12), glowMat);
        const swirl = new THREE.Mesh(new THREE.TorusGeometry(isEvolved ? 0.15 : 0.11, 0.018, 6, 16), whiteMat);
        orbGroup.add(core, swirl);
        if (isEvolved) {
          // Bilah Rasenshuriken!
          for (let b = 0; b < 4; b++) {
            const blade = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.015, 0.36), glowMat);
            blade.rotation.y = (b / 4) * Math.PI;
            orbGroup.add(blade);
          }
        }
        ar.add(orbGroup);
        spinOrb = orbGroup;
      } else if (who === 'sasuke') {
        if (idx === 0) {
          // Chidori petir menyala di tangan kiri
          const chidori = new THREE.Group();
          chidori.position.set(-0.03, -0.28, 0.10);
          const cCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.10, 0), glowMat);
          const cRing = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.018, 6, 12), whiteMat);
          chidori.add(cCore, cRing);
          ar.add(chidori);
          spinOrb = chidori;
        } else {
          // Pedang Katana Kusanagi di tangan kanan
          const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.16, 8), darkMat);
          hilt.rotation.x = Math.PI / 2; hilt.position.set(0, -0.25, 0.06);
          const katana = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.048, 0.56), isEvolved ? glowMat : metalMat);
          katana.position.set(0, -0.25, 0.38);
          ar.add(hilt, katana);
        }
      } else if (who === 'kakashi' && (idx === 1 || isEvolved)) {
        const raikiri = new THREE.Group();
        raikiri.position.set(0, -0.28, 0.10);
        const rCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 0), glowMat);
        raikiri.add(rCore);
        ar.add(raikiri);
        if (idx === 1) spinOrb = raikiri;
      } else if (who === 'sakura' && isEvolved) {
        const chakraFist = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 10), glowMat);
        chakraFist.position.set(0, -0.26, 0.04);
        ar.add(chakraFist);
      } else if (who === 'hinata' && isEvolved) {
        const lionFist = new THREE.Mesh(new THREE.DodecahedronGeometry(0.11, 0), glowMat);
        lionFist.position.set(0, -0.26, 0.06);
        ar.add(lionFist);
      }
      bodyPivot.add(ar);
    });

    // Efek Evolusi Punggung (9 Ekor Kurama / Bilah Susanoo!)
    if (isEvolved) {
      if (who === 'naruto') {
        const kuramaMat = new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xf59e0b, emissiveIntensity: 0.78, transparent: true, opacity: 0.88 });
        const tailsGroup = new THREE.Group();
        tailsGroup.position.set(0, 0.46, -0.22);
        for (let i = -4; i <= 4; i++) {
          const tCone = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.62 - Math.abs(i) * 0.03, 6), kuramaMat);
          tCone.position.set(i * 0.075, 0.22 - Math.abs(i) * 0.03, -0.18);
          tCone.rotation.set(-0.65, 0, -i * 0.22);
          tailsGroup.add(tCone);
        }
        bodyPivot.add(tailsGroup);
        g.userData._tail = tailsGroup;
      } else if (who === 'sasuke') {
        const susMat = new THREE.MeshStandardMaterial({ color: 0x9333ea, emissive: 0x7e22ce, emissiveIntensity: 0.72, transparent: true, opacity: 0.72 });
        [-1, 1].forEach(side => {
          for (let r = 0; r < 3; r++) {
            const rib = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.44 - r * 0.06, 0.14), susMat);
            rib.position.set(side * (0.28 + r * 0.09), 0.76 - r * 0.11, -0.20);
            rib.rotation.z = side * -(0.35 + r * 0.18);
            bodyPivot.add(rib);
          }
        });
      }
    }

    // 4. Kepala Anime + Wajah Khas + Rambut Runcing + Ikat Kepala Konoha!
    const headPivot = new THREE.Group();
    headPivot.position.set(0, 1.00, 0);
    bodyPivot.add(headPivot);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 16), skinMat);
    headPivot.add(head);

    // Masker wajah Kakashi
    if (who === 'kakashi') {
      const mask = new THREE.Mesh(
        new THREE.SphereGeometry(0.248, 16, 12, 0, Math.PI * 2, Math.PI * 0.50, Math.PI * 0.50),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 })
      );
      headPivot.add(mask);
    }

    // Mata Anime (dengan Sharingan / Rinnegan / Mata tertutup Kakashi)
    [-0.085, 0.085].forEach((ex, idx) => {
      if (who === 'kakashi' && idx === 0 && !isEvolved) return; // Mata kiri tertutup ikat kepala
      let eyeHex = cfg.eye;
      let eyeGlow = isKurama;
      if (who === 'sasuke' && isEvolved && idx === 0) { eyeHex = 0xa855f7; eyeGlow = true; } // Rinnegan
      if (who === 'kakashi' && idx === 0 && isEvolved) { eyeHex = 0xdc2626; eyeGlow = true; } // Sharingan Kakashi
      const eye = makeEyeV3(eyeHex, 0.044, eyeGlow);
      eye.position.set(ex, -0.01, 0.215);
      headPivot.add(eye);
    });

    // 3 Garis Kumis Pipi Ikonik Naruto!
    if (who === 'naruto') {
      const whMat = new THREE.MeshBasicMaterial({ color: 0x7c2d12 });
      [-1, 1].forEach(side => {
        [-0.025, 0, 0.025].forEach(wy => {
          const wh = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.010, 0.012), whMat);
          wh.position.set(side * 0.145, -0.065 + wy, 0.205);
          wh.rotation.y = side * 0.45;
          headPivot.add(wh);
        });
      });
    }

    // Segel Berlian Byakugou Sakura saat Evolusi
    if (who === 'sakura' && isEvolved) {
      const seal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.026, 0),
        new THREE.MeshStandardMaterial({ color: 0x9333ea, emissive: 0xa855f7, emissiveIntensity: 0.9 })
      );
      seal.position.set(0, 0.095, 0.235);
      headPivot.add(seal);
    }

    // Rambut Anime 3D yang Benar-Benar Mirip Tiap Karakter!
    const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.252, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
    hairCap.rotation.x = -0.25;
    headPivot.add(hairCap);

    if (who === 'naruto' || who === 'minato') {
      // Mahkota duri rambut kuning runcing + poni samping
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        const sp = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.22, 6), hairMat);
        sp.position.set(Math.sin(a) * 0.16, 0.20, Math.cos(a) * 0.16);
        sp.rotation.set(Math.cos(a) * 0.55, 0, -Math.sin(a) * 0.55);
        headPivot.add(sp);
      }
      const topSp = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.24, 6), hairMat);
      topSp.position.set(0, 0.29, 0.02);
      headPivot.add(topSp);
    } else if (who === 'sasuke') {
      // Duri belakang duck-butt + 2 poni samping panjang
      for (let i = 0; i < 5; i++) {
        const sp = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.26, 6), hairMat);
        sp.position.set((i - 2) * 0.075, 0.14 - Math.abs(i - 2) * 0.02, -0.21);
        sp.rotation.x = -1.15;
        headPivot.add(sp);
      }
      [-0.14, 0.14].forEach(bx => {
        const bang = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.24, 6), hairMat);
        bang.position.set(bx, 0.02, 0.19);
        bang.rotation.x = Math.PI - 0.15;
        headPivot.add(bang);
      });
    } else if (who === 'kakashi') {
      // Rambut perak berdiri miring ke kiri atas
      for (let i = 0; i < 7; i++) {
        const sp = new THREE.Mesh(new THREE.ConeGeometry(0.072, 0.28, 6), hairMat);
        sp.position.set(-0.08 + (i % 3) * 0.07, 0.24 + (i % 2) * 0.05, -0.08 + Math.floor(i / 3) * 0.09);
        sp.rotation.z = 0.42;
        headPivot.add(sp);
      }
    } else if (who === 'sakura' || who === 'hinata' || who === 'itachi') {
      // Rambut bob/panjang samping & belakang
      const backHair = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, who === 'sakura' ? 0.26 : 0.36, 14, 1, true, Math.PI * 0.65, Math.PI * 1.7), hairMat);
      backHair.position.set(0, -0.06, -0.02);
      headPivot.add(backHair);
      [-0.14, 0.14].forEach(bx => {
        const sideLock = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.22, 0.06), hairMat);
        sideLock.position.set(bx, -0.02, 0.17);
        headPivot.add(sideLock);
      });
    } else {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const sp = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.18, 6), hairMat);
        sp.position.set(Math.sin(a) * 0.16, 0.19, Math.cos(a) * 0.16);
        headPivot.add(sp);
      }
    }

    // Ikat Kepala Konoha + Pelat Logam + Tali Berkibar (bandTail)
    const bandGroup = new THREE.Group();
    bandGroup.position.y = who === 'sakura' ? 0.13 : 0.085;
    if (who === 'kakashi' && !isEvolved) bandGroup.rotation.z = 0.22;
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.028, 8, 24), bandMat);
    strap.rotation.x = Math.PI / 2;
    bandGroup.add(strap);

    if (who !== 'sakura' && who !== 'gaara') {
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.075, 0.03), metalMat);
      plate.position.set(0, 0, 0.245);
      bandGroup.add(plate);
    }
    const bandTail = new THREE.Group();
    bandTail.position.set(0, -0.01, -0.25);
    [-0.035, 0.035].forEach((tx, i) => {
      const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.26, 0.015), bandMat);
      ribbon.position.set(tx, -0.12, -0.02);
      ribbon.rotation.z = i === 0 ? -0.18 : 0.18;
      bandTail.add(ribbon);
    });
    bandGroup.add(bandTail);
    headPivot.add(bandGroup);

    if (typeof addPedestal === 'function') addPedestal(g, isKurama ? 0xf59e0b : cfg.top, 0.42);
    const dizzy = makeDizzyV3(1.52);
    g.add(dizzy);

    g.userData.dizzyRing = dizzy;
    g.userData._animType = 'naruto_v3';
    g.userData._bodyPivot = bodyPivot;
    g.userData._head = headPivot;
    g.userData._spinOrb = spinOrb;
    g.userData.bandTail = bandTail;
    g.userData.armL = armL; g.userData.armR = armR;
    g.userData.legL = legL; g.userData.legR = legR;
    return g;
  }

  // =======================================================================
  // 2. AVENGERS DKK (IRON MAN, CAP, THOR, HULK, SPIDER-MAN, BLACK PANTHER)
  // =======================================================================
  function detectAvengerWho(char) {
    const txt = `${char.id || ''} ${char.label || ''} ${char.defaultName || ''} ${char.evoLabel || ''}`.toLowerCase();
    if (/iron|stark|mark/.test(txt)) return 'ironman';
    if (/cap|america|shield|perisai/.test(txt)) return 'captain';
    if (/thor|mjolnir|storm|petir|thunder/.test(txt)) return 'thor';
    if (/hulk|banner|gamma|smash/.test(txt)) return 'hulk';
    if (/spid|peter|web|laba/.test(txt)) return 'spiderman';
    if (/panther|wakanda|tchalla/.test(txt)) return 'panther';
    if (/strange|doctor|dokter/.test(txt)) return 'strange';
    if (/thanos/.test(txt)) return 'thanos';

    const list = Array.isArray(CHARACTERS) ? CHARACTERS.filter(c => c && c.isAvenger) : [];
    const idx = list.findIndex(c => c.id === char.id);
    return ['ironman', 'captain', 'thor', 'hulk', 'spiderman'][Math.max(0, idx) % 5];
  }

  function buildAvengerV3Mesh(char, isEvolved, envMap) {
    const who = detectAvengerWho(char);
    const g = new THREE.Group();
    const bodyPivot = new THREE.Group();
    g.add(bodyPivot);

    const isHulk = who === 'hulk';
    const scW = isHulk ? 1.32 : 1.0;
    const scH = isHulk ? 1.12 : 1.0;

    const skinMat = new THREE.MeshStandardMaterial({ color: isHulk ? 0x22c55e : 0xfde2c4, roughness: 0.45 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 });
    const metalMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.22, metalness: 0.82, envMap });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.22, metalness: 0.80, envMap });
    const cyanGlow = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 1.05, roughness: 0.1 });

    let primaryHex = char.primaryColor || 0xdc2626;
    if (who === 'ironman') primaryHex = 0xb91c1c;
    else if (who === 'captain') primaryHex = 0x1d4ed8;
    else if (who === 'thor') primaryHex = 0x334155;
    else if (who === 'hulk') primaryHex = 0x16a34a;
    else if (who === 'spiderman') primaryHex = 0xdc2626;
    else if (who === 'panther') primaryHex = 0x111827;

    const pMat = new THREE.MeshStandardMaterial({
      color: primaryHex,
      roughness: (who === 'ironman' || who === 'panther') ? 0.20 : 0.36,
      metalness: (who === 'ironman') ? 0.72 : (who === 'thor' || who === 'panther' ? 0.48 : 0.14),
      envMap
    });
    const blueSuitMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.35, envMap });
    const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.34, envMap });
    const purpleMat = new THREE.MeshStandardMaterial({ color: 0x7e22ce, roughness: 0.62 });

    // 1. Kaki Hero
    const legL = new THREE.Group(); legL.position.set(-0.125 * scW, 0.40 * scH, 0);
    const legR = new THREE.Group(); legR.position.set( 0.125 * scW, 0.40 * scH, 0);
    [legL, legR].forEach(lg => {
      const thighMat = isHulk ? purpleMat : (who === 'spiderman' ? blueSuitMat : pMat);
      const bootMat = (who === 'captain' || who === 'spiderman') ? redMat : (who === 'ironman' ? goldMat : (isHulk ? pMat : darkMat));
      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.08 * scW, 0.072 * scW, 0.24 * scH, 10), thighMat);
      thigh.position.y = -0.11 * scH;
      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.155 * scW, 0.14 * scH, 0.23 * scW), bootMat);
      boot.position.set(0, -0.28 * scH, 0.03);
      lg.add(thigh, boot);
      bodyPivot.add(lg);
    });

    // 2. Dada / Armor Hero
    const torso = new THREE.Mesh(
      isHulk ? new THREE.BoxGeometry(0.56, 0.48, 0.38) : new THREE.CylinderGeometry(0.20, 0.18, 0.42, 14),
      pMat
    );
    torso.position.y = 0.60 * scH;
    torso.userData.skinPart = true;
    bodyPivot.add(torso);

    if (who === 'ironman') {
      const chestGold = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.06), goldMat);
      chestGold.position.set(0, 0.72, 0.18);
      const arc = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.04, 16), cyanGlow);
      arc.rotation.x = Math.PI / 2;
      arc.position.set(0, 0.64, 0.20);
      bodyPivot.add(chestGold, arc);
      g.userData._spinOrb = arc;

      if (isEvolved) {
        // 4 Nano Repulsor Wings Mark 85 di punggung!
        [-1, 1].forEach(s => {
          [0, 1].forEach(k => {
            const wing = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.48 - k * 0.10, 0.10), pMat);
            wing.position.set(s * (0.30 + k * 0.14), 0.78 - k * 0.14, -0.22);
            wing.rotation.z = s * -(0.42 + k * 0.24);
            const tip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.12, 0.11), cyanGlow);
            tip.position.set(0, 0.22 - k * 0.04, 0);
            wing.add(tip);
            bodyPivot.add(wing);
          });
        });
      }
    } else if (who === 'captain') {
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), whiteMat);
      star.scale.set(1.1, 1.1, 0.35);
      star.position.set(0, 0.67, 0.20);
      const stripeW = new THREE.Mesh(new THREE.CylinderGeometry(0.188, 0.188, 0.14, 14), whiteMat);
      stripeW.position.y = 0.48;
      [-0.08, 0.08].forEach(sx => {
        const sR = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.14, 0.38), redMat);
        sR.position.set(sx, 0.48, 0);
        bodyPivot.add(sR);
      });
      bodyPivot.add(star, stripeW);
    } else if (who === 'thor') {
      // 6 Cakram perak dada + Jubah merah berkibar
      [[-0.09, 0.70], [0.09, 0.70], [-0.08, 0.58], [0.08, 0.58]].forEach(([dx, dy]) => {
        const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.03, 12), metalMat);
        disc.rotation.x = Math.PI / 2;
        disc.position.set(dx, dy, 0.20);
        bodyPivot.add(disc);
      });
      g.userData._cape = addHeroCape(bodyPivot, 0.79, -0.18, 0xdc2626, 0xfacc15);
    } else if (who === 'hulk') {
      const shorts = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.18, 0.39), purpleMat);
      shorts.position.y = 0.42 * scH;
      bodyPivot.add(shorts);
      if (isEvolved) {
        // Pelindung bahu Gladiator Hulk
        const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.20, 10, 10), metalMat);
        pauldron.position.set(-0.36, 0.84 * scH, 0);
        const strap = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.09, 0.41), new THREE.MeshStandardMaterial({ color: 0x78350f }));
        strap.position.y = 0.64 * scH; strap.rotation.z = 0.55;
        bodyPivot.add(pauldron, strap);
      }
    } else if (who === 'spiderman') {
      const sideBlue = new THREE.Mesh(new THREE.BoxGeometry(0.41, 0.24, 0.22), blueSuitMat);
      sideBlue.position.y = 0.52;
      const spiderEmblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.068, 0), isEvolved ? goldMat : darkMat);
      spiderEmblem.scale.set(1.2, 1.3, 0.35);
      spiderEmblem.position.set(0, 0.65, 0.20);
      bodyPivot.add(sideBlue, spiderEmblem);

      if (isEvolved) {
        // 4 Kaki Laba-Laba Emas Mekanis Iron Spider!
        const spiderLegs = [];
        [-1, 1].forEach(s => {
          [0, 1].forEach(k => {
            const legG = new THREE.Group();
            legG.position.set(s * 0.16, 0.72 - k * 0.12, -0.18);
            const seg1 = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.032, 0.48, 8), goldMat);
            seg1.position.set(s * 0.18, 0.18 - k * 0.08, -0.08);
            seg1.rotation.z = s * -(0.65 + k * 0.28);
            const seg2 = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.44, 8), goldMat);
            seg2.position.set(s * 0.42, 0.10 - k * 0.18, 0.05);
            seg2.rotation.z = s * -2.25;
            legG.add(seg1, seg2);
            bodyPivot.add(legG);
            spiderLegs.push(legG);
          });
        });
        g.userData._spiderLegs = spiderLegs;
      }
    } else if (who === 'panther') {
      const neckGlow = new THREE.Mesh(
        new THREE.TorusGeometry(0.17, 0.026, 8, 18),
        isEvolved ? new THREE.MeshStandardMaterial({ color: 0xa855f7, emissive: 0x9333ea, emissiveIntensity: 0.9 }) : metalMat
      );
      neckGlow.rotation.x = Math.PI / 2;
      neckGlow.position.y = 0.77;
      bodyPivot.add(neckGlow);
    }

    // 3. Lengan + Senjata Ikonik (Perisai Cap, Mjolnir, Stormbreaker, Repulsor)
    const armL = new THREE.Group(); armL.position.set(-0.26 * scW, 0.74 * scH, 0);
    const armR = new THREE.Group(); armR.position.set( 0.26 * scW, 0.74 * scH, 0);
    [armL, armR].forEach((ar, idx) => {
      const upperMat = (who === 'ironman') ? goldMat : (who === 'thor' ? skinMat : pMat);
      const gloveMat = (who === 'captain') ? redMat : (who === 'ironman' ? pMat : (who === 'thor' ? darkMat : (isHulk ? pMat : redMat)));
      const armSeg = new THREE.Mesh(new THREE.CylinderGeometry(0.062 * scW, 0.056 * scW, 0.26 * scH, 10), upperMat);
      armSeg.position.y = -0.12 * scH;
      const fist = new THREE.Mesh(new THREE.SphereGeometry(isHulk ? 0.125 : 0.072, 10, 10), gloveMat);
      fist.position.y = -0.27 * scH;
      ar.add(armSeg, fist);

      if (who === 'ironman') {
        const rep = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 8), cyanGlow);
        rep.position.set(0, -0.28, 0.06);
        ar.add(rep);
      } else if (who === 'captain' && idx === 0) {
        // Perisai Vibranium Captain America di tangan kiri!
        const shield = new THREE.Group();
        shield.position.set(-0.08, -0.22, 0.10);
        shield.rotation.y = -Math.PI / 2.2;
        const r1 = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.032, 24), redMat); r1.rotation.x = Math.PI / 2;
        const r2 = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.185, 0.036, 24), whiteMat); r2.rotation.x = Math.PI / 2;
        const r3 = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.040, 24), redMat); r3.rotation.x = Math.PI / 2;
        const r4 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.044, 24), blueSuitMat); r4.rotation.x = Math.PI / 2;
        const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.052, 0), isEvolved ? cyanGlow : whiteMat);
        st.scale.set(1, 1, 0.35); st.position.z = 0.025;
        shield.add(r1, r2, r3, r4, st);
        ar.add(shield);
      } else if ((who === 'thor' || (who === 'captain' && isEvolved)) && idx === 1) {
        // Palu Mjolnir -> Evolusi Thor jadi Kapak Stormbreaker!
        const isStorm = who === 'thor' && isEvolved;
        const handle = new THREE.Mesh(
          new THREE.CylinderGeometry(0.024, 0.026, isStorm ? 0.62 : 0.34, 8),
          new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.7 })
        );
        handle.rotation.x = Math.PI / 2;
        handle.position.set(0, -0.26, isStorm ? 0.20 : 0.10);
        ar.add(handle);

        if (isStorm) {
          const axe = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.28, 0.22), metalMat);
          axe.position.set(0, -0.26, 0.46);
          const edge = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.30, 0.05), cyanGlow);
          edge.position.set(0, -0.26, 0.56);
          ar.add(axe, edge);
        } else {
          const headM = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.22), isEvolved ? cyanGlow : metalMat);
          headM.position.set(0, -0.26, 0.26);
          ar.add(headM);
        }
      }
      bodyPivot.add(ar);
    });

    // 4. Kepala & Helm Khas Avengers
    const headPivot = new THREE.Group();
    headPivot.position.set(0, 1.02 * scH, 0);
    bodyPivot.add(headPivot);

    if (who === 'ironman') {
      const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 16), pMat);
      helmet.scale.set(0.95, 1.05, 1.02); helmet.userData.skinPart = true;
      const faceplate = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.30, 0.12), goldMat);
      faceplate.position.set(0, -0.01, 0.18);
      headPivot.add(helmet, faceplate);
      [-0.075, 0.075].forEach(ex => {
        const slit = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.032, 0.03), cyanGlow);
        slit.position.set(ex, 0.03, 0.245);
        slit.rotation.z = ex < 0 ? -0.10 : 0.10;
        headPivot.add(slit);
      });
    } else if (who === 'spiderman') {
      const mask = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 16), pMat);
      mask.userData.skinPart = true;
      headPivot.add(mask);
      [-0.088, 0.088].forEach(ex => {
        const rim = new THREE.Mesh(new THREE.SphereGeometry(0.076, 10, 10), darkMat);
        rim.scale.set(1.25, 0.88, 0.40);
        rim.position.set(ex, 0.02, 0.215);
        rim.rotation.z = ex < 0 ? -0.28 : 0.28;
        const lens = new THREE.Mesh(new THREE.SphereGeometry(0.060, 10, 10), isEvolved ? cyanGlow : whiteMat);
        lens.scale.set(1.20, 0.82, 0.42);
        lens.position.set(ex, 0.02, 0.228);
        lens.rotation.z = ex < 0 ? -0.28 : 0.28;
        headPivot.add(rim, lens);
      });
    } else if (who === 'captain') {
      const face = new THREE.Mesh(new THREE.SphereGeometry(0.23, 18, 16), skinMat);
      const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.245, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), pMat);
      helmet.userData.skinPart = true;
      const aBadge = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.095, 3), whiteMat);
      aBadge.position.set(0, 0.13, 0.235);
      [-0.25, 0.25].forEach(wx => {
        const wing = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.08, 0.13), whiteMat);
        wing.position.set(wx, 0.09, -0.02);
        headPivot.add(wing);
      });
      [-0.08, 0.08].forEach(ex => {
        const eye = makeEyeV3(0x0284c7, 0.040, false);
        eye.position.set(ex, -0.01, 0.215);
        headPivot.add(eye);
      });
      headPivot.add(face, helmet, aBadge);
    } else if (who === 'thor') {
      const face = new THREE.Mesh(new THREE.SphereGeometry(0.23, 18, 16), skinMat);
      const hair = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.25, 0.30, 14, 1, true, Math.PI * 0.65, Math.PI * 1.7), new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.45 }));
      hair.position.set(0, -0.04, -0.02);
      const helm = new THREE.Mesh(new THREE.SphereGeometry(0.246, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.50), metalMat);
      [-0.26, 0.26].forEach(wx => {
        const wing = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.18, 0.14), whiteMat);
        wing.position.set(wx, 0.14, -0.03);
        wing.rotation.z = wx < 0 ? 0.35 : -0.35;
        headPivot.add(wing);
      });
      [-0.08, 0.08].forEach(ex => {
        const eye = makeEyeV3(0x38bdf8, 0.044, isEvolved);
        eye.position.set(ex, 0.0, 0.215);
        headPivot.add(eye);
      });
      headPivot.add(face, hair, helm);
    } else if (who === 'hulk') {
      const skull = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.36, 0.34), skinMat);
      const hair = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.12, 0.36), darkMat);
      hair.position.y = 0.18;
      headPivot.add(skull, hair);
      [-0.09, 0.09].forEach(ex => {
        const eye = makeEyeV3(0x84cc16, 0.046, isEvolved);
        eye.position.set(ex, 0.02, 0.17);
        const brow = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.035, 0.04), darkMat);
        brow.position.set(ex, 0.085, 0.175);
        brow.rotation.z = ex < 0 ? -0.24 : 0.24;
        headPivot.add(eye, brow);
      });
      if (isEvolved) {
        const gHelm = new THREE.Mesh(new THREE.SphereGeometry(0.23, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), metalMat);
        gHelm.position.y = 0.06;
        const plume = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.22, 0.34), redMat);
        plume.position.set(0, 0.28, -0.02);
        headPivot.add(gHelm, plume);
      }
    } else {
      // Black Panther & Hero lain
      const mask = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 16), pMat);
      mask.userData.skinPart = true;
      headPivot.add(mask);
      [-0.14, 0.14].forEach(ex => {
        if (who === 'panther') {
          const ear = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.14, 6), pMat);
          ear.position.set(ex, 0.22, 0.02);
          headPivot.add(ear);
        }
        const eye = makeEyeV3(who === 'panther' ? 0xf8fafc : 0x38bdf8, 0.044, true);
        eye.position.set(ex * 0.62, 0.02, 0.22);
        headPivot.add(eye);
      });
    }

    if (typeof addPedestal === 'function') addPedestal(g, primaryHex, isHulk ? 0.48 : 0.42);
    const dizzy = makeDizzyV3(1.54 * scH);
    g.add(dizzy);

    g.userData.dizzyRing = dizzy;
    g.userData._animType = 'avenger_v3';
    g.userData._bodyPivot = bodyPivot;
    g.userData._head = headPivot;
    g.userData.armL = armL; g.userData.armR = armR;
    g.userData.legL = legL; g.userData.legR = legR;
    return g;
  }

  // =======================================================================
  // 3. HEWAN LUCU LENGKAP (DENGAN TANGAN, KAKI, MONCONG, TELINGA & EKOR!)
  // =======================================================================
  function isAnimalChar(char) {
    if (!char) return false;
    if (char.isAnimal) return true;
    if (char.isDragon || char.isPokemon || char.isBoboiboy || char.isNaruto ||
        char.isAvenger || char.isTransformer || char.isDino || char.isCar ||
        char.isHotWheels || char.isSpongebob || char.isGugu) {
      return false;
    }
    return true;
  }

  function detectAnimalSpecies(char) {
    const txt = `${char.id || ''} ${char.label || ''} ${char.defaultName || ''} ${char.emoji || ''}`.toLowerCase();
    if (/kucing|cat|meong|🐱/.test(txt)) return 'cat';
    if (/kelinci|rabbit|bunny|🐰/.test(txt)) return 'rabbit';
    if (/panda|🐼/.test(txt)) return 'panda';
    if (/beruang|bear|🐻/.test(txt)) return 'bear';
    if (/anjing|dog|puppy|guk|🐶/.test(txt)) return 'dog';
    if (/singa|lion|🦁/.test(txt)) return 'lion';
    if (/rubah|fox|🦊/.test(txt)) return 'fox';
    if (/kodok|katak|frog|🐸/.test(txt)) return 'frog';
    if (/penguin|pinguin|🐧/.test(txt)) return 'penguin';
    if (/gajah|elephant|🐘/.test(txt)) return 'elephant';
    if (/monyet|monkey|🐵/.test(txt)) return 'monkey';
    if (/harimau|macan|tiger|🐯/.test(txt)) return 'tiger';
    if (/bebek|ayam|duck|chick|🐤|🐥|🦆/.test(txt)) return 'duck';
    if (/sapi|cow|🐮/.test(txt)) return 'cow';
    if (/babi|pig|🐷/.test(txt)) return 'pig';
    if (/koala|🐨/.test(txt)) return 'koala';
    if (/serigala|wolf|🐺/.test(txt)) return 'wolf';
    return 'bear';
  }

  function buildCuteAnimalV3Mesh(char, isEvolved, envMap) {
    const sp = detectAnimalSpecies(char);
    const g = new THREE.Group();
    const bodyPivot = new THREE.Group();
    g.add(bodyPivot);

    const palettes = {
      cat:      { main: 0xfb923c, belly: 0xffedd5, sec: 0xc2410c, nose: 0xf472b6 },
      rabbit:   { main: 0xf8fafc, belly: 0xfce7f3, sec: 0xf9a8d4, nose: 0xf472b6 },
      panda:    { main: 0xf8fafc, belly: 0xf8fafc, sec: 0x111827, nose: 0x111827 },
      bear:     { main: 0xb45309, belly: 0xfde68a, sec: 0x78350f, nose: 0x1e293b },
      dog:      { main: 0xd97706, belly: 0xfef3c7, sec: 0x78350f, nose: 0x111827 },
      lion:     { main: 0xf59e0b, belly: 0xfef3c7, sec: 0x92400e, nose: 0x7c2d12 },
      fox:      { main: 0xea580c, belly: 0xffffff, sec: 0x1e293b, nose: 0x111827 },
      frog:     { main: 0x22c55e, belly: 0xd9f99d, sec: 0x15803d, nose: 0x14532d },
      penguin:  { main: 0x1e293b, belly: 0xf8fafc, sec: 0xf97316, nose: 0xf97316 },
      elephant: { main: 0x94a3b8, belly: 0xe2e8f0, sec: 0x64748b, nose: 0x64748b },
      monkey:   { main: 0x92400e, belly: 0xfde2c4, sec: 0x78350f, nose: 0x451a03 },
      tiger:    { main: 0xf97316, belly: 0xfef3c7, sec: 0x111827, nose: 0x111827 },
      duck:     { main: 0xfacc15, belly: 0xfef9c3, sec: 0xf97316, nose: 0xf97316 },
      cow:      { main: 0xf8fafc, belly: 0xfce7f3, sec: 0x111827, nose: 0xf472b6 },
      pig:      { main: 0xf9a8d4, belly: 0xfce7f3, sec: 0xec4899, nose: 0xf472b6 },
      koala:    { main: 0x94a3b8, belly: 0xf1f5f9, sec: 0x334155, nose: 0x1e293b },
      wolf:     { main: 0x64748b, belly: 0xe2e8f0, sec: 0x1e293b, nose: 0x0f172a }
    };
    const pal = palettes[sp] || palettes.bear;
    const isPanda = sp === 'panda';
    const isPenguin = sp === 'penguin';
    const isDuck = sp === 'duck';

    const mainMat = new THREE.MeshStandardMaterial({ color: pal.main, roughness: 0.38, envMap });
    const bellyMat = new THREE.MeshStandardMaterial({ color: pal.belly, roughness: 0.46 });
    const secMat = new THREE.MeshStandardMaterial({ color: pal.sec, roughness: 0.44 });
    const noseMat = new THREE.MeshStandardMaterial({ color: pal.nose, roughness: 0.3 });
    const pinkMat = new THREE.MeshStandardMaterial({ color: 0xf9a8d4, roughness: 0.45 });
    const limbMat = (isPanda || sp === 'fox') ? secMat : mainMat;

    // 1. KAKI & TELAPAK LUCU (Jelas & Beranimasi Jalan!)
    const legL = new THREE.Group(); legL.position.set(-0.13, 0.34, 0.02);
    const legR = new THREE.Group(); legR.position.set( 0.13, 0.34, 0.02);
    [legL, legR].forEach(lg => {
      const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.068, 0.22, 10), limbMat);
      upper.position.y = -0.10;
      if (!isPanda) upper.userData.skinPart = true;
      const foot = new THREE.Mesh(
        new THREE.SphereGeometry(0.088, 10, 8),
        (isPenguin || isDuck || sp === 'frog') ? secMat : limbMat
      );
      foot.scale.set(0.95, 0.56, 1.48);
      foot.position.set(0, -0.23, 0.05);
      lg.add(upper, foot);
      bodyPivot.add(lg);
    });

    // 2. TUBUH BULAT + PERUT + CORAK KHAS
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.27, 16, 14), mainMat);
    torso.scale.set(1.02, 1.14, 0.96);
    torso.position.set(0, 0.54, 0);
    torso.userData.skinPart = true;
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 12), bellyMat);
    belly.scale.set(0.95, 1.08, 0.56);
    belly.position.set(0, 0.52, 0.15);
    bodyPivot.add(torso, belly);

    if (isPanda) {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.13, 14), secMat);
      band.position.y = 0.69;
      bodyPivot.add(band);
    } else if (sp === 'tiger') {
      [0.48, 0.60].forEach(sy => {
        const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.255, 0.020, 6, 16), secMat);
        stripe.rotation.x = Math.PI / 2;
        stripe.position.y = sy;
        bodyPivot.add(stripe);
      });
    } else if (sp === 'cow') {
      const spot = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), secMat);
      spot.position.set(0.18, 0.56, -0.10);
      bodyPivot.add(spot);
    }

    // 3. TANGAN / LENGAN BERGERAK (atau Sirip untuk Penguin/Bebek!)
    const armL = new THREE.Group(); armL.position.set(-0.27, 0.66, 0.02);
    const armR = new THREE.Group(); armR.position.set( 0.27, 0.66, 0.02);
    [armL, armR].forEach((ar, idx) => {
      const s = idx === 0 ? -1 : 1;
      if (isPenguin || isDuck) {
        const wing = new THREE.Mesh(new THREE.SphereGeometry(0.10, 10, 8), mainMat);
        wing.scale.set(0.42, 1.45, 0.85);
        wing.position.set(s * 0.02, -0.12, 0);
        wing.rotation.z = s * -0.22;
        wing.userData.skinPart = true;
        ar.add(wing);
      } else {
        const armSeg = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.056, 0.24, 10), limbMat);
        armSeg.position.y = -0.11;
        if (!isPanda) armSeg.userData.skinPart = true;
        const paw = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 10), limbMat);
        paw.position.y = -0.24;
        const pad = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), pinkMat);
        pad.position.set(0, -0.24, 0.052);
        ar.add(armSeg, paw, pad);
      }
      bodyPivot.add(ar);
    });

    // 4. EKOR LUCU YANG BERGOYANG
    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.39, -0.24);
    if (sp === 'rabbit' || sp === 'bear' || sp === 'panda' || sp === 'koala') {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 10), sp === 'panda' ? secMat : bellyMat);
      puff.position.set(0, 0.02, -0.06);
      tailPivot.add(puff);
    } else if (sp === 'fox' || sp === 'wolf' || sp === 'dog') {
      const tBody = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), mainMat);
      tBody.scale.set(0.75, 1.35, 0.90);
      tBody.position.set(0, 0.12, -0.12);
      tBody.rotation.x = -0.55;
      const tTip = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.18, 8), bellyMat);
      tTip.position.set(0, 0.26, -0.21);
      tTip.rotation.x = -0.45;
      tailPivot.add(tBody, tTip);
    } else if (sp !== 'frog' && !isPenguin) {
      // Ekor panjang melengkung (Kucing, Singa, Monyet, Harimau, Sapi)
      const tailStick = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.042, 0.36, 8), mainMat);
      tailStick.position.set(0, 0.12, -0.14);
      tailStick.rotation.x = -0.75;
      tailPivot.add(tailStick);
      if (sp === 'lion') {
        const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), secMat);
        tuft.position.set(0, 0.26, -0.28);
        tailPivot.add(tuft);
      }
    }
    bodyPivot.add(tailPivot);

    // 5. KEPALA, WAJAH EKSPRESIF, MONCONG & TELINGA TIAP SPESIES!
    const headPivot = new THREE.Group();
    headPivot.position.set(0, 0.99, 0.02);
    bodyPivot.add(headPivot);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.265, 18, 16), mainMat);
    head.scale.set(1.06, 0.98, 1.0);
    head.userData.skinPart = true;
    headPivot.add(head);

    // Surai Singa!
    if (sp === 'lion') {
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.115, 8, 8), secMat);
        tuft.position.set(Math.cos(a) * 0.26, Math.sin(a) * 0.26, -0.02);
        headPivot.add(tuft);
      }
    }

    // Mata Anime Lucu (atau mata atas untuk Kodok, lingkaran hitam untuk Panda!)
    if (sp === 'frog') {
      [-0.14, 0.14].forEach(ex => {
        const bump = new THREE.Mesh(new THREE.SphereGeometry(0.10, 12, 10), mainMat);
        bump.position.set(ex, 0.24, 0.06);
        const eye = makeEyeV3(0x0f172a, 0.056, false);
        eye.position.set(ex, 0.25, 0.145);
        headPivot.add(bump, eye);
      });
    } else {
      [-0.105, 0.105].forEach(ex => {
        if (isPanda) {
          const patch = new THREE.Mesh(new THREE.SphereGeometry(0.088, 10, 10), secMat);
          patch.scale.set(1.15, 0.95, 0.35);
          patch.position.set(ex, 0.03, 0.235);
          patch.rotation.z = ex < 0 ? 0.22 : -0.22;
          headPivot.add(patch);
        }
        const eye = makeEyeV3(0x0f172a, 0.048, false);
        eye.position.set(ex, 0.03, 0.245);
        headPivot.add(eye);
      });
    }

    // Pipi merona imut
    [-0.175, 0.175].forEach(cx => {
      const blush = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), pinkMat);
      blush.scale.set(1.1, 0.65, 0.35);
      blush.position.set(cx, -0.05, 0.215);
      headPivot.add(blush);
    });

    // Moncong / Paruh / Belalai
    if (isPenguin || isDuck) {
      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.18, 8), noseMat);
      beak.rotation.x = Math.PI / 2;
      beak.scale.set(1.2, 1.0, 0.62);
      beak.position.set(0, -0.04, 0.30);
      headPivot.add(beak);
    } else if (sp === 'elephant') {
      const trunk1 = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.048, 0.28, 10), mainMat);
      trunk1.position.set(0, -0.09, 0.28);
      trunk1.rotation.x = -0.35;
      const trunk2 = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.036, 0.14, 10), mainMat);
      trunk2.position.set(0, -0.22, 0.36);
      trunk2.rotation.x = 0.65;
      headPivot.add(trunk1, trunk2);
      [-0.10, 0.10].forEach(tx => {
        const tusk = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.15, 6), new THREE.MeshStandardMaterial({ color: 0xfefce8 }));
        tusk.position.set(tx, -0.10, 0.26);
        tusk.rotation.x = 1.1;
        headPivot.add(tusk);
      });
    } else if (sp === 'pig') {
      const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.07, 14), noseMat);
      snout.rotation.x = Math.PI / 2;
      snout.scale.set(1.2, 0.85, 1.0);
      snout.position.set(0, -0.05, 0.27);
      headPivot.add(snout);
    } else if (sp !== 'frog') {
      const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), bellyMat);
      muzzle.scale.set(1.18, 0.82, 0.85);
      muzzle.position.set(0, -0.06, 0.23);
      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.044, 8, 8), noseMat);
      nose.scale.set(1.2, 0.8, 0.8);
      nose.position.set(0, -0.025, 0.305);
      headPivot.add(muzzle, nose);
    }

    // Telinga Khas Tiap Hewan!
    if (sp === 'rabbit') {
      [-0.12, 0.12].forEach((ex, i) => {
        const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.055, 0.34, 10), mainMat);
        ear.position.set(ex, 0.34, 0.0);
        ear.rotation.z = i === 0 ? 0.16 : -0.18;
        const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.24, 8), pinkMat);
        inner.position.set(0, 0, 0.028);
        ear.add(inner);
        headPivot.add(ear);
      });
    } else if (sp === 'cat' || sp === 'fox' || sp === 'wolf' || sp === 'tiger') {
      [-0.17, 0.17].forEach((ex, i) => {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.20, 6), mainMat);
        ear.position.set(ex, 0.25, 0.02);
        ear.rotation.z = i === 0 ? 0.32 : -0.32;
        headPivot.add(ear);
      });
    } else if (sp === 'dog') {
      [-0.25, 0.25].forEach((ex, i) => {
        const ear = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.24, 0.14), secMat);
        ear.position.set(ex, 0.04, 0.0);
        ear.rotation.z = i === 0 ? 0.24 : -0.24;
        headPivot.add(ear);
      });
    } else if (sp === 'elephant') {
      [-0.30, 0.30].forEach((ex, i) => {
        const ear = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 10), mainMat);
        ear.scale.set(0.26, 1.12, 0.92);
        ear.position.set(ex, 0.02, -0.02);
        ear.rotation.y = i === 0 ? -0.35 : 0.35;
        headPivot.add(ear);
      });
    } else if (sp !== 'frog' && !isPenguin && !isDuck) {
      // Telinga bulat (Beruang, Panda, Singa, Monyet, Koala, Sapi, Babi)
      [-0.20, 0.20].forEach(ex => {
        const earR = sp === 'koala' ? 0.12 : 0.092;
        const ear = new THREE.Mesh(new THREE.SphereGeometry(earR, 10, 10), isPanda ? secMat : mainMat);
        ear.scale.set(1.0, 1.0, 0.55);
        ear.position.set(ex, sp === 'monkey' ? 0.02 : 0.21, 0.0);
        const inner = new THREE.Mesh(new THREE.SphereGeometry(earR * 0.58, 8, 8), isPanda ? secMat : pinkMat);
        inner.position.z = 0.035;
        ear.add(inner);
        headPivot.add(ear);
      });
    }

    // 6. EVOLUSI HEWAN: MAHKOTA EMAS + JUBAH PAHLAWAN MERAH (BERSIH & ELEGAN!)
    if (isEvolved) {
      const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xd97706, emissiveIntensity: 0.35, roughness: 0.2, metalness: 0.78 });
      const crown = new THREE.Group();
      crown.position.set(0, sp === 'rabbit' ? 0.28 : 0.27, 0.02);
      const cBand = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.095, 0.075, 12), goldMat);
      crown.add(cBand);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const pt = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.085, 5), goldMat);
        pt.position.set(Math.sin(a) * 0.085, 0.07, Math.cos(a) * 0.085);
        crown.add(pt);
      }
      headPivot.add(crown);
      g.userData._cape = addHeroCape(bodyPivot, 0.76, -0.22, 0xdc2626, 0xfacc15);
    }

    if (typeof addPedestal === 'function') addPedestal(g, pal.main, 0.42);
    const dizzy = makeDizzyV3(1.48);
    g.add(dizzy);

    g.userData.dizzyRing = dizzy;
    g.userData._animType = 'animal_v3';
    g.userData._bodyPivot = bodyPivot;
    g.userData._head = headPivot;
    g.userData._tail = tailPivot;
    g.userData.armL = armL; g.userData.armR = armR;
    g.userData.legL = legL; g.userData.legR = legR;
    return g;
  }

  // =======================================================================
  // 4. PASANG KE createCuteCharacterMesh (NARUTO + AVENGERS + HEWAN)
  // =======================================================================
  if (typeof createCuteCharacterMesh === 'function') {
    const _prevCreateV3 = createCuteCharacterMesh;
    createCuteCharacterMesh = function (char, isEvolved = false, envMap = null) {
      let mesh;
      if (char && char.isNaruto) {
        mesh = buildNarutoAnimeMesh(char, isEvolved, envMap);
      } else if (char && char.isAvenger) {
        mesh = buildAvengerV3Mesh(char, isEvolved, envMap);
      } else if (isAnimalChar(char)) {
        mesh = buildCuteAnimalV3Mesh(char, isEvolved, envMap);
      } else {
        mesh = _prevCreateV3(char, isEvolved, envMap);
      }
      if (char && char._overrideSkinHex !== undefined && char._overrideSkinHex !== null) {
        applySkinV3(mesh, char._overrideSkinHex);
      }
      return mesh;
    };
  }

  // =======================================================================
  // 5. ANIMASI HIDUP 60FPS (RASENGAN/CHIDORI, JUBAH, KAKI IRON SPIDER, EKOR)
  // =======================================================================
  function animateAliveV3(mesh, t, dt, seed = 0) {
    if (!mesh || !mesh.userData) return;
    const ud = mesh.userData;
    if (ud._animType !== 'naruto_v3' && ud._animType !== 'avenger_v3' && ud._animType !== 'animal_v3') return;

    if (ud._spinOrb) {
      ud._spinOrb.rotation.y += dt * 7.5;
      ud._spinOrb.rotation.z += dt * 5.2;
      const pulse = 0.92 + Math.sin(t * 14 + seed) * 0.14;
      ud._spinOrb.scale.setScalar(pulse);
    }
    if (ud._cape) {
      ud._cape.rotation.x = 0.14 + Math.sin(t * 4.2 + seed) * 0.12;
    }
    if (ud._tail) {
      ud._tail.rotation.y = Math.sin(t * 5.5 + seed) * 0.28;
    }
    if (ud._spiderLegs) {
      ud._spiderLegs.forEach((lg, idx) => {
        lg.rotation.x = Math.sin(t * 3.8 + idx * 1.4 + seed) * 0.15;
      });
    }
    if (ud._bodyPivot && !ud._isMoving) {
      ud._bodyPivot.position.y = Math.sin(t * 3.0 + seed) * 0.018;
    }
  }

  let lastV3Now = performance.now();
  function v3AliveLoop(now) {
    requestAnimationFrame(v3AliveLoop);
    const dt = Math.min(0.05, (now - lastV3Now) / 1000);
    lastV3Now = now;
    const t = now * 0.001;

    if (Array.isArray(players)) {
      for (let i = 0; i < players.length; i++) {
        if (players[i] && players[i].mesh) animateAliveV3(players[i].mesh, t, dt, i * 1.6);
      }
    }
    if (typeof isCharPickerOpen !== 'undefined' && isCharPickerOpen && typeof previewMesh !== 'undefined' && previewMesh) {
      animateAliveV3(previewMesh, t, dt, 0.4);
    }
  }
  requestAnimationFrame(v3AliveLoop);
})();
// =========================================================================
// UPGRADE KARAKTER 3D V4: SPONGEBOB DKK & GUGU GAGA SUPER DETAIL
// (PORI SPONS, HELM KACA SANDY, CAPIT KRABS, DOT & BOTOL SUSU GUGU GAGA)
// =========================================================================
(function applySpongebobAndGuguUpgrade() {
  if (window.__UT3D_CHAR_UPGRADE_V4) return;
  window.__UT3D_CHAR_UPGRADE_V4 = true;

  function applySkinV4(mesh, skinHex) {
    if (!mesh || skinHex === null || skinHex === undefined) return;
    const col = new THREE.Color(skinHex);
    mesh.traverse(o => {
      if (o.isMesh && o.userData && o.userData.skinPart && o.material && o.material.color) {
        o.material = o.material.clone();
        o.material.color.copy(col);
        o.material.needsUpdate = true;
      }
    });
  }

  function makeDizzyV4(yPos = 1.48) {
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

  function makeCartoonEyeV4(irisHex, radius = 0.056, withLashes = false) {
    const g = new THREE.Group();
    const white = new THREE.Mesh(
      new THREE.SphereGeometry(radius, 14, 12),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.18 })
    );
    white.scale.set(1.0, 1.08, 0.55);
    g.add(white);

    const iris = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 0.62, 12, 10),
      new THREE.MeshStandardMaterial({ color: irisHex, roughness: 0.2 })
    );
    iris.scale.set(1, 1, 0.5);
    iris.position.z = radius * 0.34;
    g.add(iris);

    const pupil = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 0.36, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0x0f172a })
    );
    pupil.position.z = radius * 0.48;
    g.add(pupil);

    const glint = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 0.22, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    glint.position.set(radius * 0.22, radius * 0.26, radius * 0.56);
    g.add(glint);

    if (withLashes) {
      const lashMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
      [-0.38, 0, 0.38].forEach(ang => {
        const lash = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.036, 0.012), lashMat);
        lash.position.set(Math.sin(ang) * radius * 0.85, radius * 1.18, radius * 0.22);
        lash.rotation.z = -ang;
        g.add(lash);
      });
    }
    return g;
  }

  function addCuteCapeV4(parent, yTop, zBack, colorHex, trimHex) {
    const pivot = new THREE.Group();
    pivot.position.set(0, yTop, zBack);
    const cloth = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.50, 0.028),
      new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.5, side: THREE.DoubleSide })
    );
    cloth.position.set(0, -0.25, -0.04);
    cloth.rotation.x = 0.18;
    pivot.add(cloth);
    if (trimHex !== undefined) {
      const trim = new THREE.Mesh(
        new THREE.BoxGeometry(0.44, 0.05, 0.034),
        new THREE.MeshStandardMaterial({ color: trimHex, roughness: 0.25, metalness: 0.5 })
      );
      trim.position.set(0, -0.48, -0.085);
      trim.rotation.x = 0.18;
      pivot.add(trim);
    }
    parent.add(pivot);
    return pivot;
  }

  function addMiniCrownV4(parent, yPos, sc = 1.0) {
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xd97706, emissiveIntensity: 0.35, roughness: 0.2, metalness: 0.8 });
    const crown = new THREE.Group();
    crown.position.set(0, yPos, 0);
    crown.scale.setScalar(sc);
    crown.add(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.095, 0.075, 12), goldMat));
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const pt = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.085, 5), goldMat);
      pt.position.set(Math.sin(a) * 0.085, 0.07, Math.cos(a) * 0.085);
      crown.add(pt);
    }
    parent.add(crown);
    return crown;
  }

  // =======================================================================
  // 1. SPONGEBOB DKK (SPONGEBOB, PATRICK, SQUIDWARD, KRABS, SANDY, PLANKTON)
  // =======================================================================
  function detectSpongebobWho(char) {
    const txt = `${char.id || ''} ${char.label || ''} ${char.defaultName || ''} ${char.emoji || ''}`.toLowerCase();
    if (/patrick|patrik|bintang|star/.test(txt)) return 'patrick';
    if (/squid|gurita|cumi|klarinet/.test(txt)) return 'squidward';
    if (/krab|crab|kepiting|eugene/.test(txt)) return 'krabs';
    if (/sandy|tupai|squirrel/.test(txt)) return 'sandy';
    if (/plankton|chum/.test(txt)) return 'plankton';
    if (/sponge|bob|spons/.test(txt)) return 'spongebob';

    const list = Array.isArray(CHARACTERS) ? CHARACTERS.filter(c => c && c.isSpongebob) : [];
    const idx = list.findIndex(c => c.id === char.id);
    return ['spongebob', 'patrick', 'squidward', 'krabs', 'sandy'][Math.max(0, idx) % 5];
  }

  function buildSpongebobV4Mesh(char, isEvolved, envMap) {
    const who = detectSpongebobWho(char);
    const g = new THREE.Group();
    const bodyPivot = new THREE.Group();
    g.add(bodyPivot);

    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25 });
    const blackMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.22 });
    const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xd97706, emissiveIntensity: 0.35, roughness: 0.2, metalness: 0.82, envMap });
    const metalMat = new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.2, metalness: 0.85, envMap });

    if (who === 'spongebob') {
      const yellowMat = new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.42, envMap });
      const poreMat = new THREE.MeshStandardMaterial({ color: 0xcab228, roughness: 0.65 });
      const brownMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.55 });
      const cheekMat = new THREE.MeshStandardMaterial({ color: 0xf87171, roughness: 0.45 });

      // Kaki kurus + kaos kaki putih bergaris merah-biru + sepatu pantofel hitam mengilap
      const legL = new THREE.Group(); legL.position.set(-0.12, 0.34, 0);
      const legR = new THREE.Group(); legR.position.set( 0.12, 0.34, 0);
      [legL, legR].forEach(lg => {
        const legTop = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.12, 8), yellowMat);
        legTop.position.y = -0.06;
        const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.12, 8), whiteMat);
        sock.position.y = -0.17;
        const stripeR = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.018, 8), redMat);
        stripeR.position.y = -0.135;
        const stripeB = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.018, 8), new THREE.MeshBasicMaterial({ color: 0x2563eb }));
        stripeB.position.y = -0.165;
        const shoe = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), blackMat);
        shoe.scale.set(0.95, 0.72, 1.55);
        shoe.position.set(0, -0.26, 0.045);
        lg.add(legTop, sock, stripeR, stripeB, shoe);
        bodyPivot.add(lg);
      });

      // Celana Kotak Cokelat + Sabuk Hitam + Kemeja Putih + Dasi Merah
      const pants = new THREE.Mesh(new THREE.BoxGeometry(0.49, 0.15, 0.28), brownMat);
      pants.position.y = 0.42;
      const belt = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.035, 0.29), blackMat);
      belt.position.y = 0.47;
      const shirt = new THREE.Mesh(new THREE.BoxGeometry(0.49, 0.10, 0.28), whiteMat);
      shirt.position.y = 0.54;
      const tie = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.14, 4), redMat);
      tie.rotation.x = Math.PI;
      tie.position.set(0, 0.51, 0.15);
      bodyPivot.add(pants, belt, shirt, tie);

      // Badan Spons Kotak Kuning + Pori-Pori Spons!
      const sponge = new THREE.Mesh(new THREE.BoxGeometry(0.49, 0.50, 0.27), yellowMat);
      sponge.position.y = 0.84;
      sponge.userData.skinPart = true;
      bodyPivot.add(sponge);

      [
        [-0.19, 1.00, 0.138, 0.034], [0.20, 0.96, 0.138, 0.028],
        [-0.18, 0.67, 0.138, 0.025], [0.19, 0.70, 0.138, 0.032],
        [-0.15, 0.95, -0.138, 0.035], [0.14, 0.76, -0.138, 0.030],
        [-0.248, 0.88, 0.02, 0.032], [0.248, 0.82, -0.02, 0.030]
      ].forEach(([px, py, pz, pr]) => {
        const pore = new THREE.Mesh(new THREE.SphereGeometry(pr, 8, 8), poreMat);
        pore.scale.set(1, 1, 0.35);
        pore.position.set(px, py, pz);
        bodyPivot.add(pore);
      });

      // Mata Biru Besar Berbulu Mata 3 + Hidung Mancung + Pipi + 2 Gigi Kelinci!
      [-0.10, 0.10].forEach(ex => {
        const eye = makeCartoonEyeV4(0x38bdf8, 0.078, true);
        eye.position.set(ex, 0.89, 0.135);
        bodyPivot.add(eye);
      });
      const nose = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 0.16, 8), yellowMat);
      nose.rotation.x = Math.PI / 2 - 0.18;
      nose.position.set(0, 0.82, 0.21);
      const smile = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.012, 6, 16, Math.PI), blackMat);
      smile.rotation.z = Math.PI;
      smile.position.set(0, 0.78, 0.14);
      [-0.038, 0.038].forEach(tx => {
        const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.052, 0.022), whiteMat);
        tooth.position.set(tx, 0.70, 0.148);
        bodyPivot.add(tooth);
      });
      [-0.16, 0.16].forEach(cx => {
        const ch = new THREE.Mesh(new THREE.SphereGeometry(0.040, 8, 8), cheekMat);
        ch.scale.set(1.1, 0.8, 0.4);
        ch.position.set(cx, 0.78, 0.136);
        bodyPivot.add(ch);
      });
      bodyPivot.add(nose, smile);

      // Lengan Kurus + Spatula Krusty Krab (Emas saat Evolusi!)
      const armL = new THREE.Group(); armL.position.set(-0.27, 0.68, 0);
      const armR = new THREE.Group(); armR.position.set( 0.27, 0.68, 0);
      let propPivot = null;
      [armL, armR].forEach((ar, idx) => {
        const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.09, 8), whiteMat);
        sleeve.rotation.z = idx === 0 ? 0.45 : -0.45;
        const armStick = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.24, 8), yellowMat);
        armStick.position.set(idx === 0 ? -0.03 : 0.03, -0.14, 0.02);
        const hand = new THREE.Mesh(new THREE.SphereGeometry(0.044, 8, 8), yellowMat);
        hand.position.set(idx === 0 ? -0.04 : 0.04, -0.26, 0.03);
        ar.add(sleeve, armStick, hand);

        if (idx === 1) {
          const spat = new THREE.Group();
          spat.position.set(0.04, -0.26, 0.06);
          const spMat = isEvolved ? goldMat : metalMat;
          const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.34, 8), blackMat);
          handle.rotation.x = Math.PI / 2 - 0.35;
          handle.position.set(0, 0.06, 0.14);
          const blade = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.018, 0.15), spMat);
          blade.rotation.x = -0.35;
          blade.position.set(0, 0.13, 0.33);
          spat.add(handle, blade);
          ar.add(spat);
          propPivot = spat;
        }
        bodyPivot.add(ar);
      });

      // Topi Koki Krusty Krab saat Evolusi!
      if (isEvolved) {
        const hatBase = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.13, 12), whiteMat);
        hatBase.position.set(0, 1.15, 0);
        const hatRim = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.032, 12), new THREE.MeshStandardMaterial({ color: 0x2563eb }));
        hatRim.position.set(0, 1.10, 0);
        const anchor = new THREE.Mesh(new THREE.OctahedronGeometry(0.035, 0), goldMat);
        anchor.position.set(0, 1.15, 0.115);
        bodyPivot.add(hatBase, hatRim, anchor);
      }

      // 2 Gelembung Kecil Melayang Lucu
      const bubMat = new THREE.MeshStandardMaterial({ color: 0xbae6fd, emissive: 0x38bdf8, emissiveIntensity: 0.35, transparent: true, opacity: 0.65, roughness: 0.05 });
      const bub1 = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), bubMat);
      bub1.position.set(-0.34, 1.08, 0.10);
      const bub2 = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 8), bubMat);
      bub2.position.set(-0.28, 1.24, 0.06);
      bodyPivot.add(bub1, bub2);

      g.userData.armL = armL; g.userData.armR = armR;
      g.userData.legL = legL; g.userData.legR = legR;
      g.userData._propPivot = propPivot;
      g.userData._bubbles = [bub1, bub2];
      if (typeof addPedestal === 'function') addPedestal(g, 0xfacc15, 0.42);
    } else if (who === 'patrick') {
      const pinkMat = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.45, envMap });
      const shortMat = new THREE.MeshStandardMaterial({ color: 0x84cc16, roughness: 0.5 });
      const flowerMat = new THREE.MeshStandardMaterial({ color: 0x9333ea, roughness: 0.5 });

      const legL = new THREE.Group(); legL.position.set(-0.14, 0.30, 0);
      const legR = new THREE.Group(); legR.position.set( 0.14, 0.30, 0);
      [legL, legR].forEach(lg => {
        const l = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.28, 10), pinkMat);
        l.rotation.x = Math.PI; l.position.y = -0.14;
        lg.add(l); bodyPivot.add(lg);
      });

      // Celana Pantai Hijau + Motif Bunga Ungu + Badan Bintang Laut Meruncing!
      const shorts = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.26, 0.20, 14), shortMat);
      shorts.position.y = 0.34;
      [[-0.22, 0.34, 0.14], [0.21, 0.33, 0.15], [0, 0.34, -0.25]].forEach(([fx, fy, fz]) => {
        const fl = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), flowerMat);
        fl.scale.set(1, 1, 0.45); fl.position.set(fx, fy, fz);
        bodyPivot.add(fl);
      });

      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.30, 16, 14), pinkMat);
      belly.scale.set(1.04, 1.05, 0.96);
      belly.position.set(0, 0.58, 0.02);
      belly.userData.skinPart = true;
      const headCone = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.58, 16), pinkMat);
      headCone.position.set(0, 0.98, 0.0);
      headCone.userData.skinPart = true;
      bodyPivot.add(shorts, belly, headCone);

      // Mata Lucu + Alis Tebal + Senyum Lebar
      [-0.075, 0.075].forEach(ex => {
        const eye = makeCartoonEyeV4(0x0f172a, 0.056, false);
        eye.position.set(ex, 0.86, 0.175);
        const brow = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.026, 0.02), blackMat);
        brow.position.set(ex, 0.94, 0.17);
        brow.rotation.z = ex < 0 ? 0.20 : -0.20;
        bodyPivot.add(eye, brow);
      });
      const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 8), new THREE.MeshBasicMaterial({ color: 0x991b1b }));
      mouth.scale.set(1.3, 0.75, 0.4);
      mouth.position.set(0, 0.73, 0.225);
      bodyPivot.add(mouth);

      // Lengan Bintang Laut + Jaring Ubur-Ubur!
      const armL = new THREE.Group(); armL.position.set(-0.27, 0.66, 0);
      const armR = new THREE.Group(); armR.position.set( 0.27, 0.66, 0);
      [armL, armR].forEach((ar, idx) => {
        const a = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.30, 10), pinkMat);
        a.rotation.z = idx === 0 ? -Math.PI * 0.62 : Math.PI * 0.62;
        a.position.set(idx === 0 ? -0.10 : 0.10, -0.06, 0);
        ar.add(a);

        if (idx === 1) {
          const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.48, 8), isEvolved ? goldMat : new THREE.MeshStandardMaterial({ color: 0x92400e }));
          stick.position.set(0.18, 0.08, 0.10);
          stick.rotation.x = 0.35;
          const rim = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.015, 6, 16), isEvolved ? goldMat : metalMat);
          rim.position.set(0.18, 0.30, 0.19);
          const net = new THREE.Mesh(new THREE.ConeGeometry(0.105, 0.16, 10), new THREE.MeshStandardMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.65, side: THREE.DoubleSide }));
          net.rotation.x = -Math.PI / 2;
          net.position.set(0.18, 0.30, 0.11);
          ar.add(stick, rim, net);
        }
        bodyPivot.add(ar);
      });

      if (isEvolved) {
        addMiniCrownV4(bodyPivot, 1.24, 0.95);
        g.userData._cape = addCuteCapeV4(bodyPivot, 0.72, -0.24, 0x9333ea, 0xfacc15);
      }

      g.userData.armL = armL; g.userData.armR = armR;
      g.userData.legL = legL; g.userData.legR = legR;
      if (typeof addPedestal === 'function') addPedestal(g, 0xf472b6, 0.44);
    } else if (who === 'squidward') {
      const tealMat = new THREE.MeshStandardMaterial({ color: 0x5eead4, roughness: 0.42, envMap });
      const shirtMat = new THREE.MeshStandardMaterial({ color: isEvolved ? 0x1e293b : 0xb45309, roughness: 0.52 });

      // 4 Tentakel Kaki
      const legL = new THREE.Group(); legL.position.set(-0.11, 0.34, 0.04);
      const legR = new THREE.Group(); legR.position.set( 0.11, 0.34, 0.04);
      [legL, legR].forEach(lg => {
        const t1 = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.036, 0.30, 8), tealMat);
        t1.position.y = -0.14;
        const pad = new THREE.Mesh(new THREE.SphereGeometry(0.062, 8, 8), tealMat);
        pad.scale.set(1.0, 0.55, 1.3); pad.position.set(0, -0.28, 0.02);
        lg.add(t1, pad); bodyPivot.add(lg);
      });
      [-0.10, 0.10].forEach(tx => {
        const backTent = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.032, 0.28, 8), tealMat);
        backTent.position.set(tx, 0.18, -0.09);
        bodyPivot.add(backTent);
      });

      // Baju Kaus Cokelat + Leher Kurus + Kepala Lonjong Besar + Hidung Gantung!
      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.36, 12), shirtMat);
      torso.position.y = 0.54;
      torso.userData.skinPart = true;
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 0.14, 10), tealMat);
      neck.position.y = 0.77;
      const headLower = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 12), tealMat);
      headLower.position.set(0, 0.92, 0);
      const headTop = new THREE.Mesh(new THREE.SphereGeometry(0.23, 16, 14), tealMat);
      headTop.scale.set(1.12, 0.92, 0.96);
      headTop.position.set(0, 1.07, -0.02);
      headTop.userData.skinPart = true;
      bodyPivot.add(torso, neck, headLower, headTop);

      // Mata Malas Setengah Tertutup + Hidung Panjang Squidward
      [-0.075, 0.075].forEach(ex => {
        const eye = makeCartoonEyeV4(0x991b1b, 0.056, false);
        eye.position.set(ex, 0.98, 0.16);
        const lid = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.055, 0.05), tealMat);
        lid.position.set(ex, 1.02, 0.18);
        bodyPivot.add(eye, lid);
      });
      const bigNose = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 10), tealMat);
      bigNose.scale.set(0.75, 1.75, 0.85);
      bigNose.position.set(0, 0.86, 0.21);
      bodyPivot.add(bigNose);

      // Lengan + Klarinet!
      const armL = new THREE.Group(); armL.position.set(-0.18, 0.68, 0);
      const armR = new THREE.Group(); armR.position.set( 0.18, 0.68, 0);
      [armL, armR].forEach((ar, idx) => {
        const sl = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.036, 0.24, 8), tealMat);
        sl.position.y = -0.12;
        ar.add(sl);
        if (idx === 1) {
          const clar = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.034, 0.42, 8), isEvolved ? goldMat : blackMat);
          clar.rotation.x = Math.PI / 2 - 0.35;
          clar.position.set(0.03, -0.22, 0.18);
          ar.add(clar);
        }
        bodyPivot.add(ar);
      });

      if (isEvolved) {
        g.userData._cape = addCuteCapeV4(bodyPivot, 0.72, -0.16, 0xdc2626, 0xfacc15);
      }
      g.userData.armL = armL; g.userData.armR = armR;
      g.userData.legL = legL; g.userData.legR = legR;
      if (typeof addPedestal === 'function') addPedestal(g, 0x14b8a6, 0.42);
    } else if (who === 'krabs') {
      const crabMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.32, envMap });
      const shirtMat = new THREE.MeshStandardMaterial({ color: 0xbae6fd, roughness: 0.45 });
      const pantMat = new THREE.MeshStandardMaterial({ color: 0x4c1d95, roughness: 0.5 });

      const legL = new THREE.Group(); legL.position.set(-0.13, 0.28, 0);
      const legR = new THREE.Group(); legR.position.set( 0.13, 0.28, 0);
      [legL, legR].forEach(lg => {
        const peg = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.28, 8), crabMat);
        peg.rotation.x = Math.PI; peg.position.y = -0.14;
        lg.add(peg); bodyPivot.add(lg);
      });

      const pants = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.18, 14), pantMat);
      pants.position.y = 0.38;
      const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.045, 14), blackMat);
      belt.position.y = 0.46;
      const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.04), goldMat);
      buckle.position.set(0, 0.46, 0.245);
      const torso = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 12), shirtMat);
      torso.scale.set(1.08, 0.95, 0.95);
      torso.position.y = 0.62;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.20, 14, 12), crabMat);
      head.scale.set(1.1, 0.85, 0.95);
      head.position.y = 0.84;
      head.userData.skinPart = true;
      bodyPivot.add(pants, belt, buckle, torso, head);

      // 2 Tangkai Mata Tinggi Khas Tuan Krabs!
      [-0.085, 0.085].forEach(ex => {
        const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.042, 0.28, 10), crabMat);
        stalk.position.set(ex, 1.04, 0.04);
        const eye = makeCartoonEyeV4(0x0f172a, 0.052, false);
        eye.position.set(ex, 1.13, 0.075);
        bodyPivot.add(stalk, eye);
      });

      // 2 Capit Kepiting Besar (Emas saat Evolusi!) + Koin Emas
      const armL = new THREE.Group(); armL.position.set(-0.29, 0.68, 0.04);
      const armR = new THREE.Group(); armR.position.set( 0.29, 0.68, 0.04);
      const clawMat = isEvolved ? goldMat : crabMat;
      [armL, armR].forEach((ar, idx) => {
        const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.032, 0.22, 8), crabMat);
        seg.position.y = -0.10;
        const clawTop = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), clawMat);
        clawTop.scale.set(0.95, 0.65, 1.35);
        clawTop.position.set(0, -0.22, 0.09);
        const clawBot = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), clawMat);
        clawBot.scale.set(0.9, 0.55, 1.2);
        clawBot.position.set(0, -0.28, 0.07);
        ar.add(seg, clawTop, clawBot);

        if (idx === 1) {
          const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.022, 14), goldMat);
          coin.rotation.x = Math.PI / 2;
          coin.position.set(0, -0.25, 0.22);
          ar.add(coin);
        }
        bodyPivot.add(ar);
      });

      if (isEvolved) addMiniCrownV4(bodyPivot, 1.12, 0.9);
      g.userData.armL = armL; g.userData.armR = armR;
      g.userData.legL = legL; g.userData.legR = legR;
      if (typeof addPedestal === 'function') addPedestal(g, 0xdc2626, 0.44);
    } else if (who === 'sandy') {
      const furMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.5 });
      const suitMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.30, envMap });
      const purpleMat = new THREE.MeshStandardMaterial({ color: 0x9333ea, roughness: 0.4 });
      const glassMat = new THREE.MeshStandardMaterial({
        color: 0xe0f2fe, roughness: 0.05, metalness: 0.15, transparent: true, opacity: 0.34, depthWrite: false
      });

      const legL = new THREE.Group(); legL.position.set(-0.11, 0.34, 0);
      const legR = new THREE.Group(); legR.position.set( 0.11, 0.34, 0);
      [legL, legR].forEach(lg => {
        const l = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.062, 0.22, 10), suitMat);
        l.position.y = -0.10;
        const boot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.10, 0.22), purpleMat);
        boot.position.set(0, -0.24, 0.04);
        lg.add(l, boot); bodyPivot.add(lg);
      });

      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.20, 0.40, 14), suitMat);
      torso.position.y = 0.56;
      torso.userData.skinPart = true;
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.036, 8, 20), purpleMat);
      collar.rotation.x = Math.PI / 2; collar.position.y = 0.77;
      const acornPatch = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), new THREE.MeshStandardMaterial({ color: 0xd97706 }));
      acornPatch.position.set(0.08, 0.62, 0.18);
      bodyPivot.add(torso, collar, acornPatch);

      // Kepala Tupai + Helm Kaca Transparan + Bunga Pink!
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 12), furMat);
      head.position.set(0, 0.98, 0);
      [-0.12, 0.12].forEach(ex => {
        const ear = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), furMat);
        ear.position.set(ex, 1.14, 0);
        const eye = makeCartoonEyeV4(0x1e293b, 0.044, true);
        eye.position.set(ex * 0.65, 0.99, 0.17);
        bodyPivot.add(ear, eye);
      });
      const teeth = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.045, 0.025), whiteMat);
      teeth.position.set(0, 0.90, 0.19);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.31, 20, 18), glassMat);
      dome.position.set(0, 1.00, 0);
      const flower = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), new THREE.MeshStandardMaterial({ color: 0xf472b6 }));
      flower.scale.set(1.2, 0.55, 1.2);
      flower.position.set(0.18, 1.25, 0.06);
      const flowerCenter = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), goldMat);
      flowerCenter.position.set(0.18, 1.28, 0.06);
      bodyPivot.add(head, teeth, dome, flower, flowerCenter);

      // Ekor Tupai Mengembang
      const tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0.44, -0.20);
      const tail = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), furMat);
      tail.scale.set(0.85, 1.55, 0.95);
      tail.position.set(0, 0.16, -0.14);
      tail.rotation.x = -0.35;
      tailPivot.add(tail);
      bodyPivot.add(tailPivot);

      // Lengan + Sarung Tangan Karate saat Evolusi!
      const armL = new THREE.Group(); armL.position.set(-0.23, 0.69, 0);
      const armR = new THREE.Group(); armR.position.set( 0.23, 0.69, 0);
      const karateMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x16a34a, emissiveIntensity: 0.45 });
      [armL, armR].forEach(ar => {
        const a = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.048, 0.23, 8), suitMat);
        a.position.y = -0.11;
        const glove = new THREE.Mesh(new THREE.SphereGeometry(isEvolved ? 0.105 : 0.064, 10, 10), isEvolved ? karateMat : purpleMat);
        glove.position.y = -0.25;
        ar.add(a, glove); bodyPivot.add(ar);
      });

      g.userData.armL = armL; g.userData.armR = armR;
      g.userData.legL = legL; g.userData.legR = legR;
      g.userData._tail = tailPivot;
      if (typeof addPedestal === 'function') addPedestal(g, 0x9333ea, 0.44);
    } else {
      // Plankton dalam Mini Robot Chum Bucket!
      const greenMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.35 });
      const legL = new THREE.Group(); legL.position.set(-0.13, 0.32, 0);
      const legR = new THREE.Group(); legR.position.set( 0.13, 0.32, 0);
      [legL, legR].forEach(lg => {
        const l = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.28, 0.14), metalMat);
        l.position.y = -0.14; lg.add(l); bodyPivot.add(lg);
      });
      const mech = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.46, 12), metalMat);
      mech.position.y = 0.56; mech.userData.skinPart = true;
      const plank = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 0.32, 12), greenMat);
      plank.position.y = 0.96;
      const eye = makeCartoonEyeV4(0xdc2626, 0.065, false);
      eye.position.set(0, 1.00, 0.095);
      [-0.06, 0.06].forEach(ax => {
        const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.26, 6), greenMat);
        ant.position.set(ax, 1.22, 0); ant.rotation.z = ax < 0 ? 0.32 : -0.32;
        bodyPivot.add(ant);
      });
      const armL = new THREE.Group(); armL.position.set(-0.28, 0.66, 0);
      const armR = new THREE.Group(); armR.position.set( 0.28, 0.66, 0);
      [armL, armR].forEach(ar => {
        const a = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.28, 0.10), metalMat);
        a.position.y = -0.14; ar.add(a); bodyPivot.add(ar);
      });
      bodyPivot.add(mech, plank, eye);
      g.userData.armL = armL; g.userData.armR = armR;
      g.userData.legL = legL; g.userData.legR = legR;
      if (typeof addPedestal === 'function') addPedestal(g, 0x15803d, 0.42);
    }

    const dizzy = makeDizzyV4(1.48);
    g.add(dizzy);
    g.userData.dizzyRing = dizzy;
    g.userData._animType = 'spongebob_v4';
    g.userData._bodyPivot = bodyPivot;
    return g;
  }

  // =======================================================================
  // 2. GUGU GAGA SUPER GEMAS & EKSPRESIF (DOT, JAMBUL KERITING, BOTOL SUSU)
  // =======================================================================
  function getGuguPalette(char) {
    const txt = `${char.id || ''} ${char.label || ''} ${char.defaultName || ''} ${char.bg || ''}`.toLowerCase();
    if (/pink|rose|girl|cewek|princess/.test(txt)) return { suit: 0xf472b6, trim: 0xfce7f3, pac: 0xec4899, hair: 0x451a03, board: 0xf472b6 };
    if (/hijau|green|dino|emerald|lime/.test(txt)) return { suit: 0x22c55e, trim: 0xd9f99d, pac: 0x16a34a, hair: 0x3b2314, board: 0x10b981 };
    if (/merah|red|super|api|hero/.test(txt)) return { suit: 0xef4444, trim: 0xfef08a, pac: 0xdc2626, hair: 0x1e293b, board: 0xf97316 };
    if (/kuning|amber|yellow|gold|boss|raja/.test(txt)) return { suit: 0xf59e0b, trim: 0xfef9c3, pac: 0xd97706, hair: 0x451a03, board: 0xfacc15 };
    if (/ungu|purple|violet|indigo/.test(txt)) return { suit: 0x8b5cf6, trim: 0xede9fe, pac: 0x7c3aed, hair: 0x1e1b4b, board: 0xa855f7 };

    const gList = Array.isArray(CHARACTERS) ? CHARACTERS.filter(c => c && c.isGugu) : [];
    const idx = gList.findIndex(c => c.id === char.id);
    const presets = [
      { suit: 0x38bdf8, trim: 0xe0f2fe, pac: 0x0284c7, hair: 0x451a03, board: 0x0ea5e9 },
      { suit: 0xf472b6, trim: 0xfce7f3, pac: 0xec4899, hair: 0x3b2314, board: 0xf43f5e },
      { suit: 0x22c55e, trim: 0xd9f99d, pac: 0x16a34a, hair: 0x1e293b, board: 0x10b981 },
      { suit: 0xf59e0b, trim: 0xfef9c3, pac: 0xea580c, hair: 0x451a03, board: 0xf97316 },
      { suit: 0x8b5cf6, trim: 0xede9fe, pac: 0x7c3aed, hair: 0x1e1b4b, board: 0xa855f7 }
    ];
    return presets[Math.max(0, idx) % presets.length];
  }

  function buildGuguGagaV4Mesh(char, isEvolved, envMap) {
    const pal = getGuguPalette(char);
    const g = new THREE.Group();
    const bodyPivot = new THREE.Group();
    g.add(bodyPivot);

    const skinMat = new THREE.MeshStandardMaterial({ color: 0xffe0c2, roughness: 0.44 });
    const suitMat = new THREE.MeshStandardMaterial({ color: pal.suit, roughness: 0.36, envMap });
    const trimMat = new THREE.MeshStandardMaterial({ color: pal.trim, roughness: 0.42 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25 });
    const hairMat = new THREE.MeshStandardMaterial({ color: pal.hair, roughness: 0.52 });
    const blushMat = new THREE.MeshStandardMaterial({ color: 0xfda4af, roughness: 0.48 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xd97706, emissiveIntensity: 0.4, roughness: 0.2, metalness: 0.8 });
    const pacMat = new THREE.MeshStandardMaterial({ color: isEvolved ? 0xfacc15 : pal.pac, roughness: 0.25, metalness: isEvolved ? 0.6 : 0.1 });

    // 1. Kaki Bayi Gemoy + Sepatu Lucu
    const legL = new THREE.Group(); legL.position.set(-0.11, 0.30, 0.02);
    const legR = new THREE.Group(); legR.position.set( 0.11, 0.30, 0.02);
    [legL, legR].forEach(lg => {
      const chub = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.064, 0.18, 10), skinMat);
      chub.position.y = -0.08;
      const shoe = new THREE.Mesh(new THREE.SphereGeometry(0.082, 10, 8), suitMat);
      shoe.scale.set(0.95, 0.68, 1.38);
      shoe.position.set(0, -0.20, 0.04);
      shoe.userData.skinPart = true;
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.028, 0.05), whiteMat);
      strap.position.set(0, -0.17, 0.06);
      lg.add(chub, shoe, strap);
      bodyPivot.add(lg);
    });

    // 2. Tubuh Gemoy + Baju Romper / Popok + Celemek Bayi (Bib)
    const diaper = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), whiteMat);
    diaper.scale.set(1.06, 0.78, 1.02);
    diaper.position.y = 0.36;
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.23, 16, 14), suitMat);
    torso.scale.set(1.04, 1.05, 0.96);
    torso.position.y = 0.56;
    torso.userData.skinPart = true;

    // Celemek bayi depan berhias bintang
    const bib = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), trimMat);
    bib.scale.set(1.05, 0.92, 0.35);
    bib.position.set(0, 0.62, 0.195);
    const bibStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.048, 0), goldMat);
    bibStar.scale.set(1, 1, 0.35);
    bibStar.position.set(0, 0.62, 0.245);
    bodyPivot.add(diaper, torso, bib, bibStar);

    // 3. Tangan Gemoy + Botol Susu (Botol Susu Turbo Emas saat Evolusi!)
    const armL = new THREE.Group(); armL.position.set(-0.24, 0.64, 0.02);
    const armR = new THREE.Group(); armR.position.set( 0.24, 0.64, 0.02);
    let bottlePivot = null;
    [armL, armR].forEach((ar, idx) => {
      const sleeve = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), suitMat);
      sleeve.userData.skinPart = true;
      const armSeg = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.052, 0.18, 10), skinMat);
      armSeg.position.y = -0.10;
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 10), skinMat);
      hand.position.y = -0.20;
      ar.add(sleeve, armSeg, hand);

      if (idx === 1) {
        const bottle = new THREE.Group();
        bottle.position.set(0.03, -0.21, 0.08);
        bottle.rotation.x = 0.45;
        const bBody = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.050, 0.18, 10), isEvolved ? goldMat : whiteMat);
        const bCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.036, 10), pacMat);
        bCollar.position.y = 0.105;
        const bNipple = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.065, 8), new THREE.MeshStandardMaterial({ color: 0xfde68a, transparent: true, opacity: 0.85 }));
        bNipple.position.y = 0.15;
        bottle.add(bBody, bCollar, bNipple);
        ar.add(bottle);
        bottlePivot = bottle;
      }
      bodyPivot.add(ar);
    });

    // 4. Kepala Chibi Bulat + Pipi Chubby + Mata Berkilau + Dot Bayi + Jambul Keriting!
    const headPivot = new THREE.Group();
    headPivot.position.set(0, 1.02, 0.02);
    bodyPivot.add(headPivot);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.285, 20, 18), skinMat);
    head.scale.set(1.06, 0.98, 1.02);
    headPivot.add(head);

    // Telinga mungil kanan-kiri
    [-0.29, 0.29].forEach(ex => {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.064, 10, 8), skinMat);
      ear.scale.set(0.6, 1.0, 0.75);
      ear.position.set(ex, -0.02, 0);
      headPivot.add(ear);
    });

    // Mata Kartun Besar Berkilau + Pipi Merona
    [-0.105, 0.105].forEach(ex => {
      const eye = makeCartoonEyeV4(0x1e293b, 0.062, true);
      eye.position.set(ex, 0.03, 0.255);
      const blush = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), blushMat);
      blush.scale.set(1.15, 0.65, 0.35);
      blush.position.set(ex * 1.55, -0.065, 0.235);
      headPivot.add(eye, blush);
    });

    // Dot Bayi (Empeng) Ikonik yang Bisa Bergoyang!
    const pacPivot = new THREE.Group();
    pacPivot.position.set(0, -0.105, 0.275);
    const shield = new THREE.Mesh(new THREE.SphereGeometry(0.072, 12, 10), pacMat);
    shield.scale.set(1.25, 0.85, 0.40);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 8), whiteMat);
    knob.position.z = 0.032;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.012, 6, 14), whiteMat);
    ring.position.set(0, -0.025, 0.055);
    ring.rotation.x = 0.45;
    pacPivot.add(shield, knob, ring);
    headPivot.add(pacPivot);

    // Jambul Rambut Keriting Lucu di Puncak Kepala!
    const tuftPivot = new THREE.Group();
    tuftPivot.position.set(0, 0.275, 0.04);
    const curl1 = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.024, 8, 16, Math.PI * 1.45), hairMat);
    curl1.position.set(0, 0.04, 0);
    const curl2 = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.11, 8), hairMat);
    curl2.position.set(0.05, 0.07, 0.01);
    curl2.rotation.z = -0.55;
    tuftPivot.add(curl1, curl2);
    headPivot.add(tuftPivot);

    // 5. EVOLUSI GUGU GAGA -> SUPER BOSS BABY (KACAMATA COOL + MAHKOTA + JUBAH!)
    if (isEvolved) {
      const shadeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.08, metalness: 0.75, envMap });
      [-0.105, 0.105].forEach(sx => {
        const lens = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.085, 0.035), shadeMat);
        lens.position.set(sx, 0.035, 0.295);
        const rim = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.095, 0.025), goldMat);
        rim.position.set(sx, 0.035, 0.285);
        headPivot.add(rim, lens);
      });
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.024, 0.03), goldMat);
      bridge.position.set(0, 0.045, 0.295);
      headPivot.add(bridge);

      addMiniCrownV4(headPivot, 0.30, 0.92);
      g.userData._cape = addCuteCapeV4(bodyPivot, 0.72, -0.20, 0xdc2626, 0xfacc15);
    }

    // 6. Snowboard Khusus GuGu Gaga (otomatis muncul saat meluncur!)
    const boardMat = new THREE.MeshStandardMaterial({
      color: isEvolved ? 0xfacc15 : pal.board,
      emissive: isEvolved ? 0xf59e0b : 0x000000,
      emissiveIntensity: isEvolved ? 0.35 : 0,
      roughness: 0.22,
      metalness: 0.35
    });
    const snowboard = new THREE.Group();
    const deck = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.045, 0.88), boardMat);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.050, 0.78), whiteMat);
    snowboard.add(deck, stripe);
    snowboard.position.set(0, 0.045, 0.02);
    snowboard.visible = false;
    g.add(snowboard);

    if (typeof addPedestal === 'function') addPedestal(g, pal.suit, 0.42);
    const dizzy = makeDizzyV4(1.52);
    g.add(dizzy);

    g.userData.dizzyRing = dizzy;
    g.userData.snowboard = snowboard;
    g.userData._animType = 'gugu_v4';
    g.userData._bodyPivot = bodyPivot;
    g.userData._head = headPivot;
    g.userData._pacifier = pacPivot;
    g.userData._hairTuft = tuftPivot;
    g.userData._propPivot = bottlePivot;
    g.userData.armL = armL; g.userData.armR = armR;
    g.userData.legL = legL; g.userData.legR = legR;
    return g;
  }

  // =======================================================================
  // 3. PASANG KE createCuteCharacterMesh
  // =======================================================================
  if (typeof createCuteCharacterMesh === 'function') {
    const _prevCreateV4 = createCuteCharacterMesh;
    createCuteCharacterMesh = function (char, isEvolved = false, envMap = null) {
      let mesh;
      if (char && char.isSpongebob) {
        mesh = buildSpongebobV4Mesh(char, isEvolved, envMap);
      } else if (char && char.isGugu) {
        mesh = buildGuguGagaV4Mesh(char, isEvolved, envMap);
      } else {
        mesh = _prevCreateV4(char, isEvolved, envMap);
      }
      if (char && char._overrideSkinHex !== undefined && char._overrideSkinHex !== null) {
        applySkinV4(mesh, char._overrideSkinHex);
      }
      return mesh;
    };
  }

  // =======================================================================
  // 4. ANIMASI HIDUP 60FPS (GELEMBUNG, DOT GUGU, JAMBUL, BOTOL & JUBAH)
  // =======================================================================
  function animateAliveV4(mesh, t, seed = 0) {
    if (!mesh || !mesh.userData) return;
    const ud = mesh.userData;
    if (ud._animType !== 'spongebob_v4' && ud._animType !== 'gugu_v4') return;

    if (ud._pacifier) {
      ud._pacifier.rotation.z = Math.sin(t * 6.0 + seed) * 0.14;
      ud._pacifier.position.z = 0.275 + Math.sin(t * 7.5 + seed) * 0.006;
    }
    if (ud._hairTuft) {
      ud._hairTuft.rotation.z = Math.sin(t * 4.5 + seed) * 0.15;
    }
    if (ud._propPivot) {
      ud._propPivot.rotation.z = Math.sin(t * 3.8 + seed) * 0.12;
    }
    if (ud._cape) {
      ud._cape.rotation.x = 0.15 + Math.sin(t * 4.4 + seed) * 0.12;
    }
    if (ud._tail) {
      ud._tail.rotation.y = Math.sin(t * 5.0 + seed) * 0.26;
    }
    if (Array.isArray(ud._bubbles)) {
      ud._bubbles.forEach((b, i) => {
        b.position.y = (i === 0 ? 1.08 : 1.24) + Math.sin(t * 2.8 + i * 2.2 + seed) * 0.06;
      });
    }
    if (ud._bodyPivot && !ud._isMoving) {
      ud._bodyPivot.position.y = Math.sin(t * 3.2 + seed) * 0.020;
    }
  }

  function v4AliveLoop(now) {
    requestAnimationFrame(v4AliveLoop);
    const t = now * 0.001;
    if (Array.isArray(players)) {
      for (let i = 0; i < players.length; i++) {
        if (players[i] && players[i].mesh) animateAliveV4(players[i].mesh, t, i * 1.45);
      }
    }
    if (typeof isCharPickerOpen !== 'undefined' && isCharPickerOpen && typeof previewMesh !== 'undefined' && previewMesh) {
      animateAliveV4(previewMesh, t, 0.35);
    }
  }
  requestAnimationFrame(v4AliveLoop);
})();
// =========================================================================
// UPGRADE KARAKTER 3D V5: REVISI GUGU GAGA (HOODIE PENGUIN) + CARS & HOT WHEELS
// =========================================================================
(function applyGuguPenguinAndCarsUpgrade() {
  if (window.__UT3D_CHAR_UPGRADE_V5) return;
  window.__UT3D_CHAR_UPGRADE_V5 = true;

  function applySkinV5(mesh, skinHex) {
    if (!mesh || skinHex === null || skinHex === undefined) return;
    const col = new THREE.Color(skinHex);
    mesh.traverse(o => {
      if (o.isMesh && o.userData && o.userData.skinPart && o.material && o.material.color) {
        o.material = o.material.clone();
        o.material.color.copy(col);
        o.material.needsUpdate = true;
      }
    });
  }

  function makeDizzyV5(yPos = 1.48) {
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

  // =======================================================================
  // 1. REVISI GUGU GAGA: CHIBI ANIME BERKOSTUM HOODIE PENGUIN HITAM!
  // =======================================================================
  function buildGuguPenguinV5Mesh(char, isEvolved, envMap) {
    const g = new THREE.Group();
    const bodyPivot = new THREE.Group();
    g.add(bodyPivot);

    const suitMat = new THREE.MeshStandardMaterial({ color: 0x22262e, roughness: 0.78, metalness: 0.05 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.65 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xffe0c8, roughness: 0.42 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x1e1918, roughness: 0.45 });
    const orangeMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35 });
    const blushMat = new THREE.MeshStandardMaterial({ color: 0xfb7185, roughness: 0.5 });
    const silverMat = new THREE.MeshStandardMaterial({
      color: isEvolved ? 0xfacc15 : 0xe2e8f0,
      emissive: isEvolved ? 0xd97706 : 0x000000,
      emissiveIntensity: isEvolved ? 0.35 : 0,
      roughness: 0.18,
      metalness: 0.85,
      envMap
    });
    const collarMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.45 });

    // 1. Kaki Penguin Berselaput Oranye!
    const legL = new THREE.Group(); legL.position.set(-0.14, 0.18, 0.02);
    const legR = new THREE.Group(); legR.position.set( 0.14, 0.18, 0.02);
    [legL, legR].forEach(lg => {
      const ankle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.055, 0.10, 8), suitMat);
      ankle.position.y = -0.05;
      const foot = new THREE.Mesh(new THREE.SphereGeometry(0.092, 10, 8), orangeMat);
      foot.scale.set(1.05, 0.42, 1.55);
      foot.position.set(0, -0.12, 0.06);
      lg.add(ankle, foot);
      bodyPivot.add(lg);
    });

    // 2. Badan Onesie Penguin Bulat Berbulu + Perut Putih + Ekor Penguin!
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.32, 18, 16), suitMat);
    torso.scale.set(1.02, 1.18, 0.96);
    torso.position.set(0, 0.46, 0);
    torso.userData.skinPart = true;
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 14), whiteMat);
    belly.scale.set(0.95, 1.15, 0.55);
    belly.position.set(0, 0.44, 0.185);
    bodyPivot.add(torso, belly);

    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.28, -0.28);
    const tailCone = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.24, 8), suitMat);
    tailCone.rotation.x = -Math.PI * 0.42;
    tailCone.position.set(0, 0.02, -0.10);
    tailPivot.add(tailCone);
    bodyPivot.add(tailPivot);

    // 3. Kalung Hitam & Bandul Resleting/Klip Perak Besar di Dada!
    const neckStrap = new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.028, 8, 22), collarMat);
    neckStrap.rotation.x = Math.PI / 2;
    neckStrap.position.set(0, 0.74, 0.02);
    const charmGroup = new THREE.Group();
    charmGroup.position.set(0.02, 0.71, 0.23);
    charmGroup.rotation.z = -0.48;
    const charmRing = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.014, 8, 16), silverMat);
    const charmBar = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.17, 0.022), silverMat);
    charmBar.position.set(0.02, -0.06, 0.01);
    charmGroup.add(charmRing, charmBar);
    bodyPivot.add(neckStrap, charmGroup);

    // 4. Lengan Kostum Penguin Gemoy
    const armL = new THREE.Group(); armL.position.set(-0.30, 0.62, 0.02);
    const armR = new THREE.Group(); armR.position.set( 0.30, 0.62, 0.02);
    [armL, armR].forEach((ar, idx) => {
      const s = idx === 0 ? -1 : 1;
      const sleeve = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), suitMat);
      sleeve.scale.set(0.95, 1.35, 0.90);
      sleeve.position.set(s * 0.05, -0.05, 0.04);
      sleeve.rotation.z = s * -0.55;
      sleeve.userData.skinPart = true;
      ar.add(sleeve);
      bodyPivot.add(ar);
    });

    // 5. Kepala Chibi + Tudung Hoodie Penguin + Mata & Paruh Penguin di Atas!
    const headPivot = new THREE.Group();
    headPivot.position.set(0, 1.03, 0.02);
    bodyPivot.add(headPivot);

    // Tudung Penguin (belakang & atas kepala)
    const hood = new THREE.Mesh(new THREE.SphereGeometry(0.355, 20, 18), suitMat);
    hood.scale.set(1.06, 1.05, 1.04);
    hood.position.set(0, 0.04, -0.03);
    hood.userData.skinPart = true;
    headPivot.add(hood);

    // 2 Mata Penguin & Paruh Segitiga Oranye di Atas Dahi Tudung!
    [-0.125, 0.125].forEach(px => {
      const pEyeW = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 10), whiteMat);
      pEyeW.scale.set(1, 1.1, 0.45);
      pEyeW.position.set(px, 0.27, 0.24);
      const pEyeB = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), collarMat);
      pEyeB.position.set(px, 0.27, 0.265);
      headPivot.add(pEyeW, pEyeB);
    });
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.14, 4), orangeMat);
    beak.rotation.x = Math.PI / 2 + 0.18;
    beak.rotation.y = Math.PI / 4;
    beak.scale.set(1.35, 1.0, 0.65);
    beak.position.set(0, 0.21, 0.34);
    headPivot.add(beak);

    // Wajah Chibi Anime di Dalam Tudung
    const face = new THREE.Mesh(new THREE.SphereGeometry(0.245, 18, 16), skinMat);
    face.scale.set(1.04, 0.96, 0.92);
    face.position.set(0, -0.03, 0.11);
    headPivot.add(face);

    // Rambut Bob Hitam + Poni Rata + Jepit Rambut Perak di Sisi Kanan!
    const bangs = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.12, 0.12), hairMat);
    bangs.position.set(0, 0.10, 0.28);
    [-0.21, 0.21].forEach(hx => {
      const sideHair = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.26, 0.16), hairMat);
      sideHair.position.set(hx, -0.02, 0.19);
      sideHair.rotation.z = hx < 0 ? -0.14 : 0.14;
      headPivot.add(sideHair);
    });
    // Jepit Rambut Perak (di kiri layar / sisi kanan karakter)
    const clip1 = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.11, 0.025), silverMat);
    clip1.position.set(-0.20, 0.11, 0.30);
    clip1.rotation.z = 0.45;
    const clip2 = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.024, 0.025), silverMat);
    clip2.position.set(-0.21, 0.09, 0.31);
    clip2.rotation.z = 0.25;
    headPivot.add(bangs, clip1, clip2);

    // Mata Anime Besar Berkilau (Biru Gelap + Kilau Emas Bawah)
    [-0.095, 0.095].forEach(ex => {
      const eyeG = new THREE.Group();
      eyeG.position.set(ex, -0.03, 0.325);
      const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.062, 12, 10), whiteMat);
      sclera.scale.set(1.08, 1.05, 0.42);
      const iris = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 10), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.12 }));
      iris.scale.set(1.0, 1.06, 0.45);
      iris.position.z = 0.015;
      const goldCrescent = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), new THREE.MeshBasicMaterial({ color: 0xf59e0b }));
      goldCrescent.scale.set(1.1, 0.55, 0.45);
      goldCrescent.position.set(0, -0.022, 0.024);
      const glint = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      glint.position.set(0.018, 0.022, 0.038);
      const lash = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.022, 0.02), collarMat);
      lash.position.set(0, 0.056, 0.02);
      lash.rotation.z = ex < 0 ? -0.10 : 0.10;
      eyeG.add(sclera, iris, goldCrescent, glint, lash);
      headPivot.add(eyeG);

      const blush = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), blushMat);
      blush.scale.set(1.2, 0.62, 0.35);
      blush.position.set(ex * 1.65, -0.095, 0.295);
      headPivot.add(blush);
    });

    // Senyum Ceria Terbuka
    const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.046, 10, 8), new THREE.MeshBasicMaterial({ color: 0xbe123c }));
    mouth.scale.set(1.25, 0.85, 0.35);
    mouth.position.set(0, -0.125, 0.325);
    headPivot.add(mouth);

    // Evolusi: Mahkota Mini Emas di Puncak Tudung Penguin!
    if (isEvolved) {
      const crown = new THREE.Group();
      crown.position.set(0, 0.41, 0.0);
      crown.add(new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.088, 0.07, 12), silverMat));
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const pt = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.08, 5), silverMat);
        pt.position.set(Math.sin(a) * 0.08, 0.065, Math.cos(a) * 0.08);
        crown.add(pt);
      }
      headPivot.add(crown);
    }

    // Snowboard Khusus GuGu Gaga (otomatis muncul saat meluncur!)
    const snowboard = new THREE.Group();
    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.045, 0.90),
      new THREE.MeshStandardMaterial({ color: isEvolved ? 0xfacc15 : 0x38bdf8, roughness: 0.22, metalness: 0.4 })
    );
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.050, 0.80), whiteMat);
    snowboard.add(deck, stripe);
    snowboard.position.set(0, 0.045, 0.02);
    snowboard.visible = false;
    g.add(snowboard);

    if (typeof addPedestal === 'function') addPedestal(g, isEvolved ? 0xfacc15 : 0x38bdf8, 0.44);
    const dizzy = makeDizzyV5(1.56);
    g.add(dizzy);

    g.userData.dizzyRing = dizzy;
    g.userData.snowboard = snowboard;
    g.userData._animType = 'gugu_penguin_v5';
    g.userData._bodyPivot = bodyPivot;
    g.userData._head = headPivot;
    g.userData._tail = tailPivot;
    g.userData._charm = charmGroup;
    g.userData.armL = armL; g.userData.armR = armR;
    g.userData.legL = legL; g.userData.legR = legR;
    return g;
  }

  // =======================================================================
  // 2. UPGRADE CARS (ALA PIXAR) & HOT WHEELS SUPER DETAIL + MONSTER 4x4 EVO!
  // =======================================================================
  function detectCarStyle(char) {
    const txt = `${char.id || ''} ${char.label || ''} ${char.defaultName || ''}`.toLowerCase();
    if (/mater|truk|truck|derek|tow/.test(txt)) return 'truck';
    if (/police|polisi|sheriff/.test(txt)) return 'police';
    if (/f1|formula|jet/.test(txt)) return 'f1';
    if (/banteng|bull|bone|shaker|twin|mill|hot/.test(txt) || char.isHotWheels) return 'hotwheels';
    return 'pixar_sport';
  }

  function buildUpgradedCarV5Mesh(char, isEvolved, envMap) {
    const style = detectCarStyle(char);
    const g = new THREE.Group();
    const isPixar = !char.isHotWheels;

    const mainCol = char.primaryColor || (style === 'truck' ? 0x92400e : (style === 'police' ? 0x1e293b : 0xdc2626));
    const paintMat = new THREE.MeshStandardMaterial({
      color: mainCol,
      roughness: style === 'truck' ? 0.62 : 0.16,
      metalness: style === 'truck' ? 0.18 : 0.58,
      envMap
    });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.14, metalness: 0.88, envMap });
    const glassMat = new THREE.MeshStandardMaterial({ color: isPixar ? 0xf8fafc : 0x0f172a, roughness: 0.1, metalness: isPixar ? 0.1 : 0.7, envMap });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.82 });
    const rimMat = new THREE.MeshStandardMaterial({ color: isEvolved ? 0xfacc15 : 0xcbd5e1, roughness: 0.2, metalness: 0.82 });
    const headLightMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
    const tailLightMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    const turboGlowMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.95, roughness: 0.1 });

    // Tinggi bodi naik drastis saat Evolusi Monster 4x4!
    const liftY = isEvolved ? 0.22 : 0.0;
    const bodyG = new THREE.Group();
    bodyG.position.y = liftY;
    g.add(bodyG);

    // 1. Sasis & Bodi Utama Aerodinamis
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.20, 1.06), paintMat);
    chassis.position.set(0, 0.22, 0);
    chassis.userData.skinPart = true;
    bodyG.add(chassis);

    // Bemper Depan & Belakang + Grille Krom
    const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.11, 0.10), style === 'truck' ? chromeMat : paintMat);
    frontBumper.position.set(0, 0.16, 0.53);
    const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.11, 0.08), chromeMat);
    rearBumper.position.set(0, 0.16, -0.53);
    bodyG.add(frontBumper, rearBumper);

    // Kabin / Kokpit
    if (style === 'truck') {
      const cab = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.30, 0.42), paintMat);
      cab.position.set(0, 0.44, 0.08);
      cab.userData.skinPart = true;
      const bed = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.14, 0.40), paintMat);
      bed.position.set(0, 0.34, -0.34);
      const crane = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.46, 8), chromeMat);
      crane.rotation.x = -0.75;
      crane.position.set(0, 0.50, -0.36);
      bodyG.add(cab, bed, crane);
    } else {
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.22, 0.52), paintMat);
      cabin.position.set(0, 0.40, -0.05);
      cabin.userData.skinPart = true;
      const wind = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.16, 0.06), glassMat);
      wind.position.set(0, 0.41, 0.21);
      wind.rotation.x = -0.36;
      bodyG.add(cabin, wind);

      // Mata Kartun Pixar di Kaca Depan (khusus Cars!)
      if (isPixar) {
        [-0.12, 0.12].forEach(ex => {
          const iris = new THREE.Mesh(new THREE.SphereGeometry(0.046, 10, 8), new THREE.MeshBasicMaterial({ color: 0x0284c7 }));
          iris.scale.set(1.0, 1.0, 0.4);
          iris.position.set(ex, 0.42, 0.245);
          const pup = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), new THREE.MeshBasicMaterial({ color: 0x0f172a }));
          pup.position.set(ex, 0.42, 0.262);
          bodyG.add(iris, pup);
        });
      }
    }

    // Spoiler Belakang (Makin Besar & Tinggi saat Evolusi!)
    if (style !== 'truck') {
      const spW = isEvolved ? 0.78 : 0.64;
      const spH = isEvolved ? 0.56 : 0.46;
      const wing = new THREE.Mesh(new THREE.BoxGeometry(spW, 0.048, 0.16), isEvolved ? turboGlowMat : paintMat);
      wing.position.set(0, spH, -0.48);
      wing.rotation.x = 0.16;
      [-0.22, 0.22].forEach(sx => {
        const strut = new THREE.Mesh(new THREE.BoxGeometry(0.04, spH - 0.30, 0.10), chromeMat);
        strut.position.set(sx, 0.30 + (spH - 0.30) * 0.5, -0.47);
        bodyG.add(strut);
      });
      bodyG.add(wing);
    }

    // Sirine Polisi / Mesin Supercharger Krom Hot Wheels & Evolusi!
    if (style === 'police') {
      const barL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.10), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
      barL.position.set(-0.09, 0.54, -0.04);
      const barR = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.10), new THREE.MeshBasicMaterial({ color: 0x3b82f6 }));
      barR.position.set( 0.09, 0.54, -0.04);
      bodyG.add(barL, barR);
    }
    if (style === 'hotwheels' || isEvolved) {
      const blower = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.26), chromeMat);
      blower.position.set(0, 0.38, 0.30);
      const intake = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.07, 0.06), isEvolved ? turboGlowMat : new THREE.MeshBasicMaterial({ color: 0xef4444 }));
      intake.position.set(0, 0.41, 0.44);
      bodyG.add(blower, intake);
    }

    // Lampu Depan LED, Lampu Rem & Knalpot Ganda
    [-0.22, 0.22].forEach(lx => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.07, 0.04), headLightMat);
      hl.position.set(lx, 0.24, 0.54);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.065, 0.04), tailLightMat);
      tl.position.set(lx, 0.25, -0.54);
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.16, 8), chromeMat);
      pipe.rotation.x = Math.PI / 2;
      pipe.position.set(lx * 0.72, 0.15, -0.56);
      bodyG.add(hl, tl, pipe);
    });

    // 2. 4 Roda Detail + Velg (Roda Raksasa Monster 4x4 saat Evolusi!)
    const wRad = isEvolved ? 0.24 : 0.155;
    const wWidth = isEvolved ? 0.19 : 0.13;
    const wGeo = new THREE.CylinderGeometry(wRad, wRad, wWidth, 16);
    wGeo.rotateZ(Math.PI / 2);
    const rimGeo = new THREE.CylinderGeometry(wRad * 0.58, wRad * 0.58, wWidth + 0.015, 12);
    rimGeo.rotateZ(Math.PI / 2);

    const xOff = isEvolved ? 0.40 : 0.34;
    [[-xOff, 0.32], [xOff, 0.32], [-xOff, -0.32], [xOff, -0.32]].forEach(([wx, wz]) => {
      const wheel = new THREE.Mesh(wGeo, tireMat);
      wheel.position.set(wx, wRad + 0.01, wz);
      const rim = new THREE.Mesh(rimGeo, rimMat);
      wheel.add(rim);
      g.add(wheel);
    });

    if (typeof addPedestal === 'function') addPedestal(g, mainCol, isEvolved ? 0.56 : 0.48);
    const dizzy = makeDizzyV5(isEvolved ? 1.15 : 0.90);
    g.add(dizzy);

    g.userData.dizzyRing = dizzy;
    g.userData._animType = 'car_v5';
    return g;
  }

  // =======================================================================
  // 3. PASANG KE createCuteCharacterMesh
  // =======================================================================
  if (typeof createCuteCharacterMesh === 'function') {
    const _prevCreateV5 = createCuteCharacterMesh;
    createCuteCharacterMesh = function (char, isEvolved = false, envMap = null) {
      let mesh;
      if (char && char.isGugu) {
        mesh = buildGuguPenguinV5Mesh(char, isEvolved, envMap);
      } else if (char && char.isCar && !char.isHotWheels) {

        mesh = buildUpgradedCarV5Mesh(char, isEvolved, envMap);
      } else {
        mesh = _prevCreateV5(char, isEvolved, envMap);
      }
      if (char && char._overrideSkinHex !== undefined && char._overrideSkinHex !== null) {
        applySkinV5(mesh, char._overrideSkinHex);
      }
      return mesh;
    };
  }

  // =======================================================================
  // 4. ANIMASI HIDUP 60FPS UNTUK GUGU GAGA PENGUIN
  // =======================================================================
  function animateGuguV5(mesh, t, seed = 0) {
    if (!mesh || !mesh.userData || mesh.userData._animType !== 'gugu_penguin_v5') return;
    const ud = mesh.userData;
    if (ud._tail) ud._tail.rotation.y = Math.sin(t * 5.2 + seed) * 0.25;
    if (ud._charm) ud._charm.rotation.z = -0.48 + Math.sin(t * 3.6 + seed) * 0.12;
    if (ud._bodyPivot && !ud._isMoving) {
      ud._bodyPivot.position.y = Math.sin(t * 3.4 + seed) * 0.022;
    }
  }

  function v5AliveLoop(now) {
    requestAnimationFrame(v5AliveLoop);
    const t = now * 0.001;
    if (Array.isArray(players)) {
      for (let i = 0; i < players.length; i++) {
        if (players[i] && players[i].mesh) animateGuguV5(players[i].mesh, t, i * 1.3);
      }
    }
    if (typeof isCharPickerOpen !== 'undefined' && isCharPickerOpen && typeof previewMesh !== 'undefined' && previewMesh) {
      animateGuguV5(previewMesh, t, 0.2);
    }
  }
  requestAnimationFrame(v5AliveLoop);
})();
// =========================================================================
// UPGRADE KARAKTER 3D V6: REMASTER WAJAH, RAMBUT & DETAIL NARUTO + AVENGERS
// (DENGAN TEKSTUR KANVAS HD: SHARINGAN, LOGO KONOHA, JARING SPIDEY, PERISAI)
// =========================================================================
(function applyNarutoAvengersV6Remaster() {
  if (window.__UT3D_CHAR_UPGRADE_V6) return;
  window.__UT3D_CHAR_UPGRADE_V6 = true;

  // Cache tekstur kanvas ringan agar 60fps tetap enteng di HP
  const texCache = {};
  function getTex(key, drawFn, w = 128, h = 128) {
    if (texCache[key]) return texCache[key];
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    drawFn(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.needsUpdate = true;
    texCache[key] = t;
    return t;
  }

  function getKonohaPlateTex() {
    return getTex('konoha_plate', (ctx, w, h) => {
      const grd = ctx.createLinearGradient(0, 0, w, h);
      grd.addColorStop(0, '#e2e8f0'); grd.addColorStop(0.5, '#f8fafc'); grd.addColorStop(1, '#94a3b8');
      ctx.fillStyle = grd; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#334155'; ctx.lineWidth = 4; ctx.strokeRect(4, 4, w - 8, h - 8);
      // 3 baut kecil kiri-kanan
      ctx.fillStyle = '#475569';
      [18, w - 18].forEach(bx => [22, h / 2, h - 22].forEach(by => { ctx.beginPath(); ctx.arc(bx, by, 4, 0, Math.PI * 2); ctx.fill(); }));
      // Lambang spiral daun Konoha
      ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath();
      for (let a = 0; a < Math.PI * 3.1; a += 0.15) {
        const r = 4 + a * 3.1;
        const x = w / 2 + Math.cos(a) * r;
        const y = h / 2 + Math.sin(a) * r;
        if (a === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.beginPath(); ctx.moveTo(w / 2 - 26, h / 2 + 22); ctx.lineTo(w / 2 - 42, h / 2 + 24); ctx.stroke();
    }, 192, 96);
  }

  function getAnimeEyeTex(type, irisHex) {
    return getTex(`eye_${type}_${irisHex}`, (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      // Putih mata bentuk oval anime
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.ellipse(w / 2, h / 2 + 4, w * 0.44, h * 0.36, 0, 0, Math.PI * 2); ctx.fill();

      const cx = w / 2, cy = h / 2 + 4, ir = w * 0.27;
      if (type === 'sharingan' || type === 'mangekyou') {
        ctx.fillStyle = '#dc2626';
        ctx.beginPath(); ctx.arc(cx, cy, ir, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#111827'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(cx, cy, ir * 0.62, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#09090b';
        ctx.beginPath(); ctx.arc(cx, cy, ir * 0.26, 0, Math.PI * 2); ctx.fill();
        for (let i = 0; i < 3; i++) {
          const a = (i / 3) * Math.PI * 2 - Math.PI / 2;
          ctx.beginPath(); ctx.arc(cx + Math.cos(a) * ir * 0.62, cy + Math.sin(a) * ir * 0.62, type === 'mangekyou' ? 7 : 5, 0, Math.PI * 2); ctx.fill();
        }
      } else if (type === 'rinnegan') {
        ctx.fillStyle = '#c084fc';
        ctx.beginPath(); ctx.arc(cx, cy, ir, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#1e1b4b'; ctx.lineWidth = 3.5;
        [0.82, 0.56, 0.30].forEach(r => { ctx.beginPath(); ctx.arc(cx, cy, ir * r, 0, Math.PI * 2); ctx.stroke(); });
        ctx.fillStyle = '#09090b'; ctx.beginPath(); ctx.arc(cx, cy, 4, 0, Math.PI * 2); ctx.fill();
      } else {
        const g = ctx.createRadialGradient(cx, cy - 6, 4, cx, cy, ir);
        g.addColorStop(0, irisHex); g.addColorStop(1, '#0f172a');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(cx, cy, ir, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#09090b';
        ctx.beginPath(); ctx.arc(cx, cy, ir * 0.46, 0, Math.PI * 2); ctx.fill();
        // Highlight kilau mata anime
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(cx + ir * 0.34, cy - ir * 0.34, ir * 0.25, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(cx - ir * 0.28, cy + ir * 0.28, ir * 0.13, 0, Math.PI * 2); ctx.fill();
      }
      // Garis bulu mata atas tebal melengkung
      ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 10; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(cx, cy + 8, w * 0.42, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
    }, 128, 128);
  }

  function getSpideyWebTex() {
    return getTex('spidey_web', (ctx, w, h) => {
      ctx.fillStyle = '#dc2626'; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#111827'; ctx.lineWidth = 2.5;
      for (let i = 0; i <= 8; i++) {
        ctx.beginPath(); ctx.moveTo(0, (i / 8) * h); ctx.lineTo(w, (i / 8) * h); ctx.stroke();
        ctx.beginPath(); ctx.moveTo((i / 8) * w, 0); ctx.lineTo((i / 8) * w, h); ctx.stroke();
      }
    }, 128, 128);
  }

  function getCapShieldTex() {
    return getTex('cap_shield', (ctx, w, h) => {
      const cx = w / 2, cy = h / 2;
      const rings = [
        [w * 0.49, '#dc2626'], [w * 0.39, '#f8fafc'],
        [w * 0.29, '#dc2626'], [w * 0.19, '#1d4ed8']
      ];
      rings.forEach(([r, col]) => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill(); });
      // Bintang 5 sudut tajam
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? w * 0.175 : w * 0.072;
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath(); ctx.fill();
    }, 256, 256);
  }

  function getCapATex() {
    return getTex('cap_a', (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 84px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('A', w / 2, h / 2 + 4);
    }, 128, 128);
  }

  function getGaaraKanjiTex() {
    return getTex('gaara_love', (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#dc2626';
      ctx.font = '900 84px serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('愛', w / 2, h / 2 + 4);
    }, 128, 128);
  }

  function applySkinV6(mesh, skinHex) {
    if (!mesh || skinHex === null || skinHex === undefined) return;
    const col = new THREE.Color(skinHex);
    mesh.traverse(o => {
      if (o.isMesh && o.userData && o.userData.skinPart && o.material && o.material.color) {
        o.material = o.material.clone();
        o.material.color.copy(col);
        o.material.needsUpdate = true;
      }
    });
  }

  function makeDizzyV6(yPos = 1.54) {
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

  function makeAnimeEyePatch(type, irisHexStr, size = 0.115, sideSign = 1) {
    const mat = new THREE.MeshBasicMaterial({
      map: getAnimeEyeTex(type, irisHexStr),
      transparent: true,
      alphaTest: 0.15
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size * 0.92), mat);
    m.rotation.y = sideSign * 0.18;
    return m;
  }

  function addSculptedCapeV6(parent, yTop, zBack, colorHex, trimHex) {
    const pivot = new THREE.Group();
    pivot.position.set(0, yTop, zBack);
    const cloth = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.58, 0.028),
      new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.52, side: THREE.DoubleSide })
    );
    cloth.position.set(0, -0.29, -0.045);
    cloth.rotation.x = 0.17;
    pivot.add(cloth);
    if (trimHex !== undefined) {
      const trim = new THREE.Mesh(
        new THREE.BoxGeometry(0.47, 0.055, 0.034),
        new THREE.MeshStandardMaterial({ color: trimHex, roughness: 0.25, metalness: 0.55 })
      );
      trim.position.set(0, -0.56, -0.095);
      trim.rotation.x = 0.17;
      pivot.add(trim);
    }
    parent.add(pivot);
    return pivot;
  }

  // Helper bikin helaian rambut tajam melengkung (bukan kerucut kaku)
  function addHairLock(parent, mat, x, y, z, rx, ry, rz, rad = 0.052, len = 0.20, sx = 1.0, sz = 0.72) {
    const lock = new THREE.Mesh(new THREE.ConeGeometry(rad, len, 7), mat);
    lock.scale.set(sx, 1.0, sz);
    lock.position.set(x, y, z);
    lock.rotation.set(rx, ry, rz);
    parent.add(lock);
    return lock;
  }

  // =======================================================================
  // 1. REMASTER NARUTO DKK (WAJAH ANIME + RAMBUT BERLAPIS + PELAT KONOHA)
  // =======================================================================
  function detectNarutoWhoV6(char) {
    const txt = `${char.id || ''} ${char.label || ''} ${char.defaultName || ''} ${char.evoLabel || ''}`.toLowerCase();
    if (/sasuke|uchiha|chidori|susanoo/.test(txt)) return 'sasuke';
    if (/kakashi|hatake|raikiri|copy/.test(txt)) return 'kakashi';
    if (/sakura|haruno|byakugou/.test(txt)) return 'sakura';
    if (/itachi|akatsuki|amaterasu/.test(txt)) return 'itachi';
    if (/gaara|pasir|sand|shukaku/.test(txt)) return 'gaara';
    if (/minato|hokage|yondaime/.test(txt)) return 'minato';
    if (/hinata|byakugan|hyuga/.test(txt)) return 'hinata';
    if (/naruto|uzumaki|kurama|rasengan/.test(txt)) return 'naruto';

    const list = Array.isArray(CHARACTERS) ? CHARACTERS.filter(c => c && c.isNaruto) : [];
    const idx = list.findIndex(c => c.id === char.id);
    return ['naruto', 'sasuke', 'kakashi', 'sakura', 'itachi'][Math.max(0, idx) % 5];
  }

  function buildNarutoV6Mesh(char, isEvolved, envMap) {
    const who = detectNarutoWhoV6(char);
    const g = new THREE.Group();
    const bodyPivot = new THREE.Group();
    g.add(bodyPivot);

    const isKurama = who === 'naruto' && isEvolved;
    const skinMat = new THREE.MeshStandardMaterial({
      color: isKurama ? 0xfde68a : 0xffe0c4,
      emissive: isKurama ? 0xf59e0b : 0x000000,
      emissiveIntensity: isKurama ? 0.25 : 0,
      roughness: 0.42
    });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.55 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.28 });
    const metalMat = new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.2, metalness: 0.82, envMap });

    const presets = {
      naruto:  { top: isKurama ? 0xfbbf24 : 0xf97316, sub: 0x111827, pants: isKurama ? 0xf59e0b : 0xf97316, hair: 0xfde047, eye: isKurama ? '#ef4444' : '#0284c7', band: 0x1e293b, glow: 0x38bdf8 },
      sasuke:  { top: 0xe2e8f0, sub: 0x581c87, pants: 0x1e293b, hair: 0x111827, eye: '#dc2626', band: 0x1e3a8a, glow: 0x38bdf8 },
      kakashi: { top: 0x15803d, sub: 0x1e293b, pants: 0x1e293b, hair: 0xe2e8f0, eye: '#1e293b', band: 0x1e293b, glow: 0x38bdf8 },
      sakura:  { top: 0xe11d48, sub: 0xf8fafc, pants: 0x1e293b, hair: 0xf472b6, eye: '#16a34a', band: 0xe11d48, glow: 0xf472b6 },
      itachi:  { top: 0x0f172a, sub: 0xdc2626, pants: 0x0f172a, hair: 0x090d16, eye: '#dc2626', band: 0x1e293b, glow: 0xef4444 },
      gaara:   { top: 0x7f1d1d, sub: 0xd6d3d1, pants: 0x450a0a, hair: 0xb91c1c, eye: '#14b8a6', band: 0x7f1d1d, glow: 0xd97706 },
      minato:  { top: 0xf8fafc, sub: 0xdc2626, pants: 0x1e3a8a, hair: 0xfde047, eye: '#0284c7', band: 0x1e3a8a, glow: 0x38bdf8 },
      hinata:  { top: 0xc4b5fd, sub: 0xfef3c7, pants: 0x1e3a8a, hair: 0x1e1b4b, eye: '#e0e7ff', band: 0x1e293b, glow: 0x38bdf8 }
    };
    const cfg = presets[who] || presets.naruto;

    const topMat = new THREE.MeshStandardMaterial({
      color: cfg.top,
      emissive: isKurama ? 0xf97316 : 0x000000,
      emissiveIntensity: isKurama ? 0.45 : 0,
      roughness: 0.36,
      envMap
    });
    const subMat = new THREE.MeshStandardMaterial({ color: cfg.sub, roughness: 0.46 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: cfg.pants, roughness: 0.48 });
    const hairMat = new THREE.MeshStandardMaterial({ color: cfg.hair, roughness: 0.42 });
    const bandMat = new THREE.MeshStandardMaterial({ color: cfg.band, roughness: 0.42 });
    const glowMat = new THREE.MeshStandardMaterial({ color: cfg.glow, emissive: cfg.glow, emissiveIntensity: 0.95, roughness: 0.1 });

    // 1. Kaki & Sandal Shinobi
    const legL = new THREE.Group(); legL.position.set(-0.105, 0.38, 0);
    const legR = new THREE.Group(); legR.position.set( 0.105, 0.38, 0);
    [legL, legR].forEach((lg, idx) => {
      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.060, 0.24, 10), who === 'sakura' ? skinMat : pantsMat);
      thigh.position.y = -0.11;
      if (who === 'sakura') {
        const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.070, 0.10, 10), darkMat);
        sh.position.y = -0.05; lg.add(sh);
      } else if (idx === 1) {
        const wrap = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.070, 0.055, 10), whiteMat);
        wrap.position.y = -0.09;
        const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.085, 0.075), darkMat);
        pouch.position.set(0.072, -0.09, 0);
        lg.add(wrap, pouch);
      }
      const sandal = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.095, 0.21), darkMat);
      sandal.position.set(0, -0.28, 0.03);
      const toe = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.048, 0.055), skinMat);
      toe.position.set(0, -0.30, 0.135);
      lg.add(thigh, sandal, toe);
      bodyPivot.add(lg);
    });

    // 2. Tubuh & Kostum Shinobi
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.19, 0.40, 14), topMat);
    torso.position.y = 0.58;
    torso.userData.skinPart = true;
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.085, 0.10, 10), skinMat);
    neck.position.y = 0.80;
    bodyPivot.add(torso, neck);

    if (who === 'naruto') {
      const shBar = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.188, 0.12, 14), subMat);
      shBar.position.y = 0.72;
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.038, 8, 16), whiteMat);
      collar.rotation.x = Math.PI / 2; collar.position.y = 0.78;
      const zip = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.36, 0.38), subMat);
      zip.position.y = 0.58;
      const uzu = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.016, 8, 16), new THREE.MeshBasicMaterial({ color: 0xdc2626 }));
      uzu.position.set(0, 0.59, -0.195);
      bodyPivot.add(shBar, collar, zip, uzu);
    } else if (who === 'sasuke') {
      const hiCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.178, 0.12, 14, 1, true), topMat);
      hiCollar.position.y = 0.80;
      const rope = new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.045, 8, 18), subMat);
      rope.rotation.x = Math.PI / 2; rope.position.y = 0.44;
      const knot = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), subMat);
      knot.position.set(0, 0.44, -0.22);
      const fanR = new THREE.Mesh(new THREE.CircleGeometry(0.065, 12, 0, Math.PI), new THREE.MeshBasicMaterial({ color: 0xdc2626, side: THREE.DoubleSide }));
      fanR.position.set(0, 0.64, -0.195);
      const fanW = new THREE.Mesh(new THREE.CircleGeometry(0.065, 12, Math.PI, Math.PI), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }));
      fanW.position.set(0, 0.64, -0.195);
      bodyPivot.add(hiCollar, rope, knot, fanR, fanW);
    } else if (who === 'kakashi') {
      const vest = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.36, 0.34), topMat);
      vest.position.y = 0.59; vest.userData.skinPart = true;
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.044, 8, 16), topMat);
      collar.rotation.x = Math.PI / 2; collar.position.y = 0.77;
      [-0.10, 0.10].forEach(px => {
        const pock = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.10, 0.045), new THREE.MeshStandardMaterial({ color: 0x166534 }));
        pock.position.set(px, 0.55, 0.18); bodyPivot.add(pock);
      });
      bodyPivot.add(vest, collar);
    } else if (who === 'sakura') {
      const trim = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.028, 8, 16), whiteMat);
      trim.rotation.x = Math.PI / 2; trim.position.y = 0.77;
      const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.25, 0.18, 14), topMat);
      skirt.position.y = 0.40; skirt.userData.skinPart = true;
      bodyPivot.add(trim, skirt);
    } else if (who === 'itachi') {
      const cloak = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.27, 0.56, 14), topMat);
      cloak.position.y = 0.51;
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.20, 0.15, 14, 1, true), topMat);
      collar.position.y = 0.82;
      [[-0.12, 0.54, 0.21], [0.13, 0.40, 0.22], [0, 0.56, -0.22]].forEach(([cx, cy, cz]) => {
        const cl = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), subMat);
        cl.scale.set(1.4, 0.72, 0.4); cl.position.set(cx, cy, cz); bodyPivot.add(cl);
      });
      bodyPivot.add(cloak, collar);
    } else if (who === 'gaara') {
      const gourd = new THREE.Group();
      gourd.position.set(0, 0.62, -0.27); gourd.rotation.z = 0.22;
      const gMat = new THREE.MeshStandardMaterial({ color: 0xd6b286, roughness: 0.7 });
      const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), gMat); b1.position.y = -0.09;
      const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), gMat); b2.position.y = 0.13;
      gourd.add(b1, b2); bodyPivot.add(gourd);
    } else if (who === 'minato') {
      g.userData._cape = addSculptedCapeV6(bodyPivot, 0.77, -0.17, 0xf8fafc, 0xdc2626);
    }

    // 3. Lengan + Jurus Tangan
    const armL = new THREE.Group(); armL.position.set(-0.23, 0.72, 0);
    const armR = new THREE.Group(); armR.position.set( 0.23, 0.72, 0);
    let spinOrb = null;
    [armL, armR].forEach((ar, idx) => {
      const slMat = (who === 'kakashi') ? subMat : ((who === 'sakura') ? skinMat : topMat);
      const sl = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.048, 0.24, 10), slMat);
      sl.position.y = -0.12;
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 10), (who === 'sakura' || who === 'kakashi') ? darkMat : skinMat);
      hand.position.y = -0.25;
      ar.add(sl, hand);

      if ((who === 'naruto' || who === 'minato') && idx === 1) {
        const orb = new THREE.Group(); orb.position.set(0.04, -0.27, 0.12);
        orb.add(new THREE.Mesh(new THREE.SphereGeometry(isEvolved ? 0.115 : 0.09, 12, 12), glowMat));
        orb.add(new THREE.Mesh(new THREE.TorusGeometry(isEvolved ? 0.145 : 0.11, 0.016, 6, 16), whiteMat));
        if (isEvolved) {
          for (let b = 0; b < 4; b++) {
            const bl = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.015, 0.36), glowMat);
            bl.rotation.y = (b / 4) * Math.PI; orb.add(bl);
          }
        }
        ar.add(orb); spinOrb = orb;
      } else if (who === 'sasuke') {
        if (idx === 0) {
          const chidori = new THREE.Group(); chidori.position.set(-0.03, -0.27, 0.10);
          chidori.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 0), glowMat));
          chidori.add(new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.016, 6, 12), whiteMat));
          ar.add(chidori); spinOrb = chidori;
        } else {
          const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.15, 8), darkMat);
          hilt.rotation.x = Math.PI / 2; hilt.position.set(0, -0.24, 0.06);
          const katana = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.044, 0.56), isEvolved ? glowMat : metalMat);
          katana.position.set(0, -0.24, 0.37);
          ar.add(hilt, katana);
        }
      } else if (who === 'kakashi' && (idx === 1 || isEvolved)) {
        const rai = new THREE.Group(); rai.position.set(0, -0.27, 0.10);
        rai.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), glowMat));
        ar.add(rai); if (idx === 1) spinOrb = rai;
      } else if (who === 'sakura' && isEvolved) {
        const cf = new THREE.Mesh(new THREE.SphereGeometry(0.092, 10, 10), glowMat);
        cf.position.set(0, -0.25, 0.04); ar.add(cf);
      }
      bodyPivot.add(ar);
    });

    // Efek Evolusi Punggung (9 Ekor Kurama / Susanoo)
    if (isEvolved && who === 'naruto') {
      const kMat = new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xf59e0b, emissiveIntensity: 0.78, transparent: true, opacity: 0.88 });
      const tails = new THREE.Group(); tails.position.set(0, 0.45, -0.21);
      for (let i = -4; i <= 4; i++) {
        const tc = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.60 - Math.abs(i) * 0.03, 6), kMat);
        tc.position.set(i * 0.072, 0.22 - Math.abs(i) * 0.03, -0.17);
        tc.rotation.set(-0.65, 0, -i * 0.22); tails.add(tc);
      }
      bodyPivot.add(tails); g.userData._tail = tails;
    } else if (isEvolved && who === 'sasuke') {
      const sMat = new THREE.MeshStandardMaterial({ color: 0x9333ea, emissive: 0x7e22ce, emissiveIntensity: 0.72, transparent: true, opacity: 0.72 });
      [-1, 1].forEach(s => {
        for (let r = 0; r < 3; r++) {
          const rib = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.42 - r * 0.06, 0.13), sMat);
          rib.position.set(s * (0.27 + r * 0.09), 0.75 - r * 0.11, -0.19);
          rib.rotation.z = s * -(0.35 + r * 0.18); bodyPivot.add(rib);
        }
      });
    }

    // 4. KEPALA & WAJAH ANIME DIPAHAT ULANG (PROPORSIONAL, EKSPRESIF, MIRIP ASLINYA!)
    const headPivot = new THREE.Group();
    headPivot.position.set(0, 1.03, 0.01);
    bodyPivot.add(headPivot);

    // Bentuk kepala anime sedikit oval + dagu halus + telinga kanan-kiri
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.245, 22, 20), skinMat);
    skull.scale.set(0.98, 1.02, 0.96);
    headPivot.add(skull);

    [-0.24, 0.24].forEach(ex => {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), skinMat);
      ear.scale.set(0.55, 1.1, 0.72);
      ear.position.set(ex, -0.02, -0.01);
      headPivot.add(ear);
    });

    // Hidung anime mungil & mulut ekspresif (kecuali Kakashi yang bermasker)
    if (who === 'kakashi') {
      const mask = new THREE.Mesh(
        new THREE.SphereGeometry(0.252, 18, 14, 0, Math.PI * 2, Math.PI * 0.50, Math.PI * 0.50),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.58 })
      );
      mask.scale.set(0.99, 1.03, 0.98);
      headPivot.add(mask);
    } else {
      const nose = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.042, 6), skinMat);
      nose.rotation.x = Math.PI / 2 - 0.15;
      nose.position.set(0, -0.045, 0.242);
      headPivot.add(nose);

      if (who === 'naruto' || who === 'sakura') {
        // Senyum ceria Naruto / Sakura
        const smile = new THREE.Mesh(
          new THREE.TorusGeometry(0.052, 0.009, 6, 14, Math.PI),
          new THREE.MeshBasicMaterial({ color: 0x7c2d12 })
        );
        smile.rotation.z = Math.PI;
        smile.position.set(0, -0.105, 0.222);
        headPivot.add(smile);
      } else {
        // Mulut serius / cool Sasuke, Itachi, Gaara
        const mouthLine = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.012, 0.01), new THREE.MeshBasicMaterial({ color: 0x7c2d12 }));
        mouthLine.position.set(0, -0.115, 0.222);
        headPivot.add(mouthLine);
      }
    }

    // Mata Anime HD (Kanvas) + Alis Tegas!
    [-0.088, 0.088].forEach((ex, idx) => {
      if (who === 'kakashi' && idx === 0 && !isEvolved) return; // Mata kiri tertutup ikat kepala
      let eyeType = 'normal';
      if (who === 'sasuke') eyeType = (isEvolved && idx === 0) ? 'rinnegan' : 'sharingan';
      else if (who === 'itachi') eyeType = 'sharingan';
      else if (who === 'kakashi' && idx === 0 && isEvolved) eyeType = 'mangekyou';

      if (who === 'gaara') {
        const ring = new THREE.Mesh(new THREE.RingGeometry(0.042, 0.062, 14), new THREE.MeshBasicMaterial({ color: 0x1e293b, side: THREE.DoubleSide }));
        ring.position.set(ex, -0.01, 0.232);
        ring.rotation.y = ex < 0 ? -0.22 : 0.22;
        headPivot.add(ring);
      }

      const eye = makeAnimeEyePatch(eyeType, cfg.eye, 0.118, ex < 0 ? -1 : 1);
      eye.position.set(ex, -0.01, 0.234);
      headPivot.add(eye);

      // Alis sesuai karakter
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.018, 0.014), hairMat);
      brow.position.set(ex, 0.056, 0.234);
      brow.rotation.y = ex < 0 ? -0.18 : 0.18;
      brow.rotation.z = (who === 'sasuke' || who === 'itachi' || who === 'naruto')
        ? (ex < 0 ? -0.20 : 0.20)
        : (ex < 0 ? 0.08 : -0.08);
      headPivot.add(brow);
    });

    // Detail Wajah Khas: Kumis Naruto / Garis Itachi / Kanji Gaara / Segel Sakura
    if (who === 'naruto') {
      const whMat = new THREE.MeshBasicMaterial({ color: 0x7c2d12 });
      [-1, 1].forEach(side => {
        [-0.022, 0, 0.022].forEach(wy => {
          const wh = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.008, 0.01), whMat);
          wh.position.set(side * 0.155, -0.072 + wy, 0.195);
          wh.rotation.y = side * 0.52;
          headPivot.add(wh);
        });
      });
    } else if (who === 'itachi') {
      const lineMat = new THREE.MeshBasicMaterial({ color: 0x475569 });
      [-0.088, 0.088].forEach(lx => {
        const tear = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.075, 0.01), lineMat);
        tear.position.set(lx, -0.078, 0.228);
        headPivot.add(tear);
      });
    } else if (who === 'gaara') {
      const kPatch = new THREE.Mesh(new THREE.PlaneGeometry(0.085, 0.085), new THREE.MeshBasicMaterial({ map: getGaaraKanjiTex(), transparent: true }));
      kPatch.position.set(0.065, 0.11, 0.232);
      headPivot.add(kPatch);
    } else if (who === 'sakura' && isEvolved) {
      const seal = new THREE.Mesh(new THREE.OctahedronGeometry(0.025, 0), new THREE.MeshStandardMaterial({ color: 0x9333ea, emissive: 0xa855f7, emissiveIntensity: 0.9 }));
      seal.position.set(0, 0.095, 0.242);
      headPivot.add(seal);
    }

    // 5. RAMBUT ANIME BERLAPIS (RAPI, PENUH & MIRIP ASLINYA!)
    const hairShell = new THREE.Mesh(new THREE.SphereGeometry(0.258, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat);
    hairShell.rotation.x = -0.26;
    headPivot.add(hairShell);

    if (who === 'naruto' || who === 'minato') {
      // Poni kuning menyamping yang jatuh di sisi pelat ikat kepala!
      [-0.17, 0.17].forEach(bx => {
        addHairLock(headPivot, hairMat, bx, 0.02, 0.18, Math.PI - 0.18, 0, bx < 0 ? 0.18 : -0.18, 0.044, who === 'minato' ? 0.30 : 0.20, 0.9, 0.6);
      });
      // Mahkota duri Naruto berlapis (depan-atas, samping, belakang)
      const spikes = [
        [0, 0.28, 0.10, 0.38, 0, 0, 0.068, 0.24],
        [-0.12, 0.26, 0.08, 0.32, 0, 0.42, 0.062, 0.22],
        [ 0.12, 0.26, 0.08, 0.32, 0, -0.42, 0.062, 0.22],
        [-0.20, 0.20, -0.02, 0.08, 0, 0.78, 0.058, 0.21],
        [ 0.20, 0.20, -0.02, 0.08, 0, -0.78, 0.058, 0.21],
        [0, 0.26, -0.14, -0.55, 0, 0, 0.072, 0.25],
        [-0.13, 0.21, -0.16, -0.65, 0, 0.38, 0.065, 0.23],
        [ 0.13, 0.21, -0.16, -0.65, 0, -0.38, 0.065, 0.23],
        [0, 0.12, -0.24, -1.05, 0, 0, 0.068, 0.22]
      ];
      spikes.forEach(s => addHairLock(headPivot, hairMat, ...s));
    } else if (who === 'sasuke') {
      // Poni panjang ikonik Sasuke membingkai kedua sisi wajah!
      [-0.155, 0.155].forEach(bx => {
        addHairLock(headPivot, hairMat, bx, -0.02, 0.19, Math.PI - 0.12, 0, bx < 0 ? 0.14 : -0.14, 0.050, 0.28, 0.9, 0.55);
      });
      // Poni tipis di tengah dahi
      addHairLock(headPivot, hairMat, -0.04, 0.10, 0.22, Math.PI - 0.35, 0, 0.18, 0.032, 0.15, 0.8, 0.5);
      addHairLock(headPivot, hairMat,  0.05, 0.10, 0.22, Math.PI - 0.35, 0, -0.22, 0.032, 0.15, 0.8, 0.5);
      // Duri belakang "duck-butt" khas Sasuke!
      [
        [0, 0.16, -0.26, -1.18, 0, 0, 0.082, 0.32],
        [-0.11, 0.18, -0.23, -1.08, 0, 0.35, 0.074, 0.29],
        [ 0.11, 0.18, -0.23, -1.08, 0, -0.35, 0.074, 0.29],
        [-0.18, 0.08, -0.20, -1.25, 0, 0.58, 0.064, 0.26],
        [ 0.18, 0.08, -0.20, -1.25, 0, -0.58, 0.064, 0.26],
        [0, 0.25, -0.14, -0.62, 0, 0, 0.076, 0.24]
      ].forEach(s => addHairLock(headPivot, hairMat, ...s));
    } else if (who === 'kakashi') {
      // Rambut perak tebal berdiri miring ke kiri atas (khas Kakashi!)
      [
        [-0.08, 0.32, 0.04, 0.12, 0, 0.45, 0.078, 0.32],
        [-0.18, 0.28, 0.02, 0.10, 0, 0.68, 0.070, 0.28],
        [ 0.04, 0.31, 0.02, 0.15, 0, 0.32, 0.074, 0.30],
        [ 0.14, 0.26, -0.02, 0.08, 0, 0.12, 0.066, 0.26],
        [-0.10, 0.26, -0.14, -0.45, 0, 0.52, 0.076, 0.30],
        [ 0.06, 0.24, -0.16, -0.55, 0, 0.28, 0.070, 0.26],
        [-0.21, 0.14, -0.10, -0.35, 0, 0.85, 0.060, 0.24]
      ].forEach(s => addHairLock(headPivot, hairMat, ...s));
    } else if (who === 'sakura' || who === 'hinata' || who === 'itachi') {
      // Rambut bob halus Sakura / rambut panjang Itachi & Hinata
      const backHair = new THREE.Mesh(
        new THREE.CylinderGeometry(0.25, 0.275, who === 'sakura' ? 0.28 : 0.38, 16, 1, true, Math.PI * 0.62, Math.PI * 1.76),
        hairMat
      );
      backHair.position.set(0, -0.06, -0.02);
      headPivot.add(backHair);
      [-0.16, 0.16].forEach(bx => {
        addHairLock(headPivot, hairMat, bx, -0.02, 0.18, Math.PI - 0.10, 0, bx < 0 ? 0.12 : -0.12, 0.052, 0.26, 0.9, 0.55);
      });
      if (who === 'itachi') {
        const pony = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 0.26, 8), hairMat);
        pony.position.set(0, -0.14, -0.25); pony.rotation.x = 0.25;
        headPivot.add(pony);
      }
    } else {
      // Rambut runcing rapi Gaara
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        addHairLock(headPivot, hairMat, Math.sin(a) * 0.16, 0.22, Math.cos(a) * 0.16, Math.cos(a) * 0.45, 0, -Math.sin(a) * 0.45, 0.06, 0.19);
      }
    }

    // 6. IKAT KEPALA KONOHA BERUKIR LOGO DAUN + TALI BERKIBAR
    if (who !== 'gaara') {
      const bandGroup = new THREE.Group();
      bandGroup.position.y = who === 'sakura' ? 0.14 : 0.095;
      if (who === 'kakashi' && !isEvolved) bandGroup.rotation.z = 0.24;

      const strap = new THREE.Mesh(new THREE.TorusGeometry(0.248, 0.026, 8, 24), bandMat);
      strap.rotation.x = Math.PI / 2;
      bandGroup.add(strap);

      if (who !== 'sakura') {
        const plate = new THREE.Mesh(
          new THREE.BoxGeometry(0.185, 0.078, 0.026),
          new THREE.MeshStandardMaterial({ map: getKonohaPlateTex(), roughness: 0.22, metalness: 0.72, envMap })
        );
        plate.position.set(0, 0, 0.248);
        bandGroup.add(plate);
      }

      const bandTail = new THREE.Group();
      bandTail.position.set(0, -0.01, -0.255);
      [-0.032, 0.032].forEach((tx, i) => {
        const rib = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.26, 0.014), bandMat);
        rib.position.set(tx, -0.12, -0.02); rib.rotation.z = i === 0 ? -0.16 : 0.16;
        bandTail.add(rib);
      });
      bandGroup.add(bandTail);
      headPivot.add(bandGroup);
      g.userData.bandTail = bandTail;
    }

    if (typeof addPedestal === 'function') addPedestal(g, isKurama ? 0xf59e0b : cfg.top, 0.42);
    const dizzy = makeDizzyV6(1.56);
    g.add(dizzy);

    g.userData.dizzyRing = dizzy;
    g.userData._animType = 'naruto_v6';
    g.userData._bodyPivot = bodyPivot;
    g.userData._head = headPivot;
    g.userData._spinOrb = spinOrb;
    g.userData.armL = armL; g.userData.armR = armR;
    g.userData.legL = legL; g.userData.legR = legR;
    return g;
  }

  // =======================================================================
  // 2. REMASTER AVENGERS DKK (HELM, WAJAH, RAMBUT, PERISAI & JARING HD!)
  // =======================================================================
  function detectAvengerWhoV6(char) {
    const txt = `${char.id || ''} ${char.label || ''} ${char.defaultName || ''} ${char.evoLabel || ''}`.toLowerCase();
    if (/iron|stark|mark/.test(txt)) return 'ironman';
    if (/cap|america|shield|perisai/.test(txt)) return 'captain';
    if (/thor|mjolnir|storm|petir|thunder/.test(txt)) return 'thor';
    if (/hulk|banner|gamma|smash/.test(txt)) return 'hulk';
    if (/spid|peter|web|laba/.test(txt)) return 'spiderman';
    if (/panther|wakanda|tchalla/.test(txt)) return 'panther';

    const list = Array.isArray(CHARACTERS) ? CHARACTERS.filter(c => c && c.isAvenger) : [];
    const idx = list.findIndex(c => c.id === char.id);
    return ['ironman', 'captain', 'thor', 'hulk', 'spiderman'][Math.max(0, idx) % 5];
  }

  function buildAvengerV6Mesh(char, isEvolved, envMap) {
    const who = detectAvengerWhoV6(char);
    const g = new THREE.Group();
    const bodyPivot = new THREE.Group();
    g.add(bodyPivot);

    const isHulk = who === 'hulk';
    const scW = isHulk ? 1.32 : 1.0;
    const scH = isHulk ? 1.12 : 1.0;

    const skinMat = new THREE.MeshStandardMaterial({ color: isHulk ? 0x22c55e : 0xfde2c4, roughness: 0.44 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 });
    const brownMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.6 });
    const metalMat = new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.20, metalness: 0.85, envMap });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.20, metalness: 0.84, envMap });
    const cyanGlow = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 1.05, roughness: 0.1 });

    let primaryHex = char.primaryColor || 0xdc2626;
    if (who === 'ironman') primaryHex = 0xb91c1c;
    else if (who === 'captain') primaryHex = 0x1d4ed8;
    else if (who === 'thor') primaryHex = 0x1e293b;
    else if (who === 'hulk') primaryHex = 0x16a34a;
    else if (who === 'spiderman') primaryHex = 0xdc2626;
    else if (who === 'panther') primaryHex = 0x111827;

    const pMat = new THREE.MeshStandardMaterial({
      color: primaryHex,
      map: who === 'spiderman' ? getSpideyWebTex() : null,
      roughness: (who === 'ironman' || who === 'panther') ? 0.18 : 0.36,
      metalness: (who === 'ironman') ? 0.76 : (who === 'thor' || who === 'panther' ? 0.48 : 0.12),
      envMap
    });
    const blueSuitMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.36, envMap });
    const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.34, envMap });
    const purpleMat = new THREE.MeshStandardMaterial({ color: 0x7e22ce, roughness: 0.62 });

    // 1. Kaki Hero
    const legL = new THREE.Group(); legL.position.set(-0.12 * scW, 0.40 * scH, 0);
    const legR = new THREE.Group(); legR.position.set( 0.12 * scW, 0.40 * scH, 0);
    [legL, legR].forEach(lg => {
      const thMat = isHulk ? purpleMat : (who === 'spiderman' ? blueSuitMat : pMat);
      const btMat = (who === 'captain' || who === 'spiderman') ? redMat : (who === 'ironman' ? goldMat : (isHulk ? pMat : darkMat));
      const th = new THREE.Mesh(new THREE.CylinderGeometry(0.078 * scW, 0.070 * scW, 0.24 * scH, 10), thMat);
      th.position.y = -0.11 * scH;
      const bt = new THREE.Mesh(new THREE.BoxGeometry(0.15 * scW, 0.14 * scH, 0.23 * scW), btMat);
      bt.position.set(0, -0.28 * scH, 0.03);
      lg.add(th, bt); bodyPivot.add(lg);
    });

    // 2. Dada / Armor Hero
    const torso = new THREE.Mesh(
      isHulk ? new THREE.BoxGeometry(0.56, 0.48, 0.36) : new THREE.CylinderGeometry(0.20, 0.18, 0.42, 14),
      pMat
    );
    torso.position.y = 0.60 * scH;
    torso.userData.skinPart = true;
    bodyPivot.add(torso);

    if (who === 'ironman') {
      const chestGold = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.12, 0.06), goldMat);
      chestGold.position.set(0, 0.72, 0.18);
      const arcRim = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.014, 8, 18), metalMat);
      arcRim.position.set(0, 0.63, 0.205);
      const arcCore = new THREE.Mesh(new THREE.CircleGeometry(0.062, 16), cyanGlow);
      arcCore.position.set(0, 0.63, 0.212);
      bodyPivot.add(chestGold, arcRim, arcCore);
      if (isEvolved) {
        [-1, 1].forEach(s => [0, 1].forEach(k => {
          const wing = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.48 - k * 0.10, 0.095), pMat);
          wing.position.set(s * (0.30 + k * 0.14), 0.78 - k * 0.14, -0.22);
          wing.rotation.z = s * -(0.42 + k * 0.24);
          const tip = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.12, 0.105), cyanGlow);
          tip.position.set(0, 0.22 - k * 0.04, 0); wing.add(tip);
          bodyPivot.add(wing);
        }));
      }
    } else if (who === 'captain') {
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.074, 0), whiteMat);
      star.scale.set(1.1, 1.1, 0.3); star.position.set(0, 0.67, 0.20);
      const stripeW = new THREE.Mesh(new THREE.CylinderGeometry(0.188, 0.188, 0.14, 14), whiteMat);
      stripeW.position.y = 0.48;
      [-0.075, 0.075].forEach(sx => {
        const sR = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.14, 0.38), redMat);
        sR.position.set(sx, 0.48, 0); bodyPivot.add(sR);
      });
      const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.195, 0.055, 14), brownMat);
      belt.position.y = 0.41;
      bodyPivot.add(star, stripeW, belt);
    } else if (who === 'thor') {
      [[-0.09, 0.71], [0.09, 0.71], [-0.08, 0.59], [0.08, 0.59], [-0.07, 0.48], [0.07, 0.48]].forEach(([dx, dy]) => {
        const d = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.025, 12), metalMat);
        d.rotation.x = Math.PI / 2; d.position.set(dx, dy, 0.20); bodyPivot.add(d);
      });
      g.userData._cape = addSculptedCapeV6(bodyPivot, 0.79, -0.18, 0xdc2626, 0xfacc15);
    } else if (who === 'hulk') {
      // Otot dada & bahu kekar Hulk
      [-0.14, 0.14].forEach(px => {
        const pec = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), pMat);
        pec.scale.set(1.1, 0.85, 0.65); pec.position.set(px, 0.72 * scH, 0.16);
        bodyPivot.add(pec);
      });
      const shorts = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.18, 0.38), purpleMat);
      shorts.position.y = 0.42 * scH; bodyPivot.add(shorts);
      if (isEvolved) {
        const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.20, 10, 10), metalMat);
        pauldron.position.set(-0.36, 0.84 * scH, 0);
        const strap = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.09, 0.40), brownMat);
        strap.position.y = 0.64 * scH; strap.rotation.z = 0.55;
        bodyPivot.add(pauldron, strap);
      }
    } else if (who === 'spiderman') {
      const sideBlue = new THREE.Mesh(new THREE.BoxGeometry(0.41, 0.24, 0.22), blueSuitMat);
      sideBlue.position.y = 0.52;
      const spBody = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), isEvolved ? goldMat : darkMat);
      spBody.scale.set(0.85, 1.35, 0.35); spBody.position.set(0, 0.65, 0.20);
      bodyPivot.add(sideBlue, spBody);
      if (isEvolved) {
        const spiderLegs = [];
        [-1, 1].forEach(s => [0, 1].forEach(k => {
          const legG = new THREE.Group(); legG.position.set(s * 0.16, 0.72 - k * 0.12, -0.18);
          const s1 = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.032, 0.48, 8), goldMat);
          s1.position.set(s * 0.18, 0.18 - k * 0.08, -0.08); s1.rotation.z = s * -(0.65 + k * 0.28);
          const s2 = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.44, 8), goldMat);
          s2.position.set(s * 0.42, 0.10 - k * 0.18, 0.05); s2.rotation.z = s * -2.25;
          legG.add(s1, s2); bodyPivot.add(legG); spiderLegs.push(legG);
        }));
        g.userData._spiderLegs = spiderLegs;
      }
    } else if (who === 'panther') {
      const nk = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.026, 8, 18), isEvolved
        ? new THREE.MeshStandardMaterial({ color: 0xa855f7, emissive: 0x9333ea, emissiveIntensity: 0.9 }) : metalMat);
      nk.rotation.x = Math.PI / 2; nk.position.y = 0.77; bodyPivot.add(nk);
    }

    // 3. Lengan + Senjata Ikonik (Perisai Cap HD, Mjolnir, Stormbreaker)
    const armL = new THREE.Group(); armL.position.set(-0.26 * scW, 0.74 * scH, 0);
    const armR = new THREE.Group(); armR.position.set( 0.26 * scW, 0.74 * scH, 0);
    [armL, armR].forEach((ar, idx) => {
      const upMat = (who === 'ironman') ? goldMat : (who === 'thor' ? skinMat : pMat);
      const glMat = (who === 'captain') ? redMat : (who === 'ironman' ? pMat : (who === 'thor' ? darkMat : (isHulk ? pMat : redMat)));
      const armS = new THREE.Mesh(new THREE.CylinderGeometry(0.062 * scW, 0.056 * scW, 0.26 * scH, 10), upMat);
      armS.position.y = -0.12 * scH;
      const fist = new THREE.Mesh(new THREE.SphereGeometry(isHulk ? 0.125 : 0.070, 10, 10), glMat);
      fist.position.y = -0.27 * scH;
      ar.add(armS, fist);

      if (who === 'ironman') {
        const shPad = new THREE.Mesh(new THREE.SphereGeometry(0.088, 10, 8), pMat);
        shPad.position.y = 0.01;
        const rep = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 8), cyanGlow);
        rep.position.set(0, -0.28, 0.06);
        ar.add(shPad, rep);
      } else if (who === 'captain' && idx === 0) {
        // Perisai Vibranium HD dengan tekstur cincin & bintang tajam!
        const shield = new THREE.Mesh(
          new THREE.CylinderGeometry(0.25, 0.25, 0.036, 28),
          [
            redMat,
            new THREE.MeshStandardMaterial({ map: getCapShieldTex(), roughness: 0.22, metalness: 0.72, envMap }),
            metalMat
          ]
        );
        shield.rotation.x = Math.PI / 2;
        shield.rotation.z = -Math.PI / 2.2;
        shield.position.set(-0.08, -0.22, 0.10);
        ar.add(shield);
      } else if ((who === 'thor' || (who === 'captain' && isEvolved)) && idx === 1) {
        const isStorm = who === 'thor' && isEvolved;
        const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.026, isStorm ? 0.62 : 0.34, 8), brownMat);
        handle.rotation.x = Math.PI / 2; handle.position.set(0, -0.26, isStorm ? 0.20 : 0.10);
        ar.add(handle);
        if (isStorm) {
          const axe = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.28, 0.22), metalMat);
          axe.position.set(0, -0.26, 0.46);
          const edge = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.30, 0.05), cyanGlow);
          edge.position.set(0, -0.26, 0.56);
          ar.add(axe, edge);
        } else {
          const headM = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.22), isEvolved ? cyanGlow : metalMat);
          headM.position.set(0, -0.26, 0.26); ar.add(headM);
        }
      }
      bodyPivot.add(ar);
    });

    // 4. KEPALA, WAJAH, HELM & RAMBUT AVENGERS DIPAHAT ULANG BIAR MIRIP ASLINYA!
    const headPivot = new THREE.Group();
    headPivot.position.set(0, 1.04 * scH, 0.01);
    bodyPivot.add(headPivot);

    if (who === 'ironman') {
      // Helm Iron Man dipahat: tengkorak merah aerodinamis + pelat wajah emas berahang + alis tajam + mata LED cekung!
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.242, 22, 20), pMat);
      dome.scale.set(0.94, 1.06, 1.02); dome.userData.skinPart = true;
      const goldFace = new THREE.Mesh(new THREE.SphereGeometry(0.236, 18, 16, -Math.PI * 0.32, Math.PI * 0.64, Math.PI * 0.20, Math.PI * 0.68), goldMat);
      goldFace.rotation.y = Math.PI / 2;
      goldFace.position.set(0, -0.01, 0.025);
      // Pelindung dagu & garis mulut merah
      const chinGuard = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.075, 0.10), pMat);
      chinGuard.position.set(0, -0.17, 0.19);
      const mouthSlit = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.018, 0.04), darkMat);
      mouthSlit.position.set(0, -0.115, 0.235);
      // Puncak dahi merah khas Iron Man
      const foreheadCrest = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.085, 0.12), pMat);
      foreheadCrest.position.set(0, 0.16, 0.185);
      headPivot.add(dome, goldFace, chinGuard, mouthSlit, foreheadCrest);

      [-0.076, 0.076].forEach(ex => {
        const brow = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.032, 0.05), goldMat);
        brow.position.set(ex, 0.056, 0.235); brow.rotation.z = ex < 0 ? -0.14 : 0.14;
        const eyeLED = new THREE.Mesh(new THREE.BoxGeometry(0.086, 0.028, 0.03), cyanGlow);
        eyeLED.position.set(ex, 0.026, 0.244); eyeLED.rotation.z = ex < 0 ? -0.12 : 0.12;
        headPivot.add(brow, eyeLED);
      });
    } else if (who === 'spiderman') {
      // Topeng Spider-Man bertekstur jaring + lensa mata putih besar bersudut tajam!
      const mask = new THREE.Mesh(new THREE.SphereGeometry(0.242, 22, 20), pMat);
      mask.scale.set(0.96, 1.05, 1.0); mask.userData.skinPart = true;
      headPivot.add(mask);
      [-0.088, 0.088].forEach(ex => {
        const rim = new THREE.Mesh(new THREE.SphereGeometry(0.082, 12, 10), darkMat);
        rim.scale.set(1.22, 0.92, 0.36); rim.position.set(ex, 0.015, 0.222);
        rim.rotation.set(0, ex < 0 ? -0.22 : 0.22, ex < 0 ? -0.32 : 0.32);
        const lens = new THREE.Mesh(new THREE.SphereGeometry(0.064, 12, 10), isEvolved ? cyanGlow : whiteMat);
        lens.scale.set(1.18, 0.84, 0.38); lens.position.set(ex, 0.015, 0.234);
        lens.rotation.set(0, ex < 0 ? -0.22 : 0.22, ex < 0 ? -0.32 : 0.32);
        headPivot.add(rim, lens);
      });
    } else if (who === 'captain') {
      // Wajah tegas Steve Rogers + Helm Biru berlogo "A" tajam + Tali Dagu Cokelat + Sayap Samping!
      const face = new THREE.Mesh(new THREE.SphereGeometry(0.232, 20, 18), skinMat);
      face.scale.set(0.98, 1.02, 0.96);
      const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.248, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.56), pMat);
      helmet.userData.skinPart = true;
      const chinStrap = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.018, 8, 20, Math.PI), brownMat);
      chinStrap.rotation.x = Math.PI / 2 + 0.35; chinStrap.position.set(0, -0.06, 0.06);
      const aLogo = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.11), new THREE.MeshBasicMaterial({ map: getCapATex(), transparent: true }));
      aLogo.position.set(0, 0.135, 0.244);
      const nose = new THREE.Mesh(new THREE.ConeGeometry(0.020, 0.046, 6), skinMat);
      nose.rotation.x = Math.PI / 2 - 0.15; nose.position.set(0, -0.04, 0.238);
      const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.014, 0.01), new THREE.MeshBasicMaterial({ color: 0x9a3412 }));
      mouth.position.set(0, -0.11, 0.218);

      [-0.255, 0.255].forEach(wx => {
        const wing = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.095, 0.14), whiteMat);
        wing.position.set(wx, 0.09, -0.02); wing.rotation.z = wx < 0 ? 0.22 : -0.22;
        headPivot.add(wing);
      });
      [-0.082, 0.082].forEach(ex => {
        const eye = makeAnimeEyePatch('normal', '#0284c7', 0.10, ex < 0 ? -1 : 1);
        eye.position.set(ex, -0.005, 0.228);
        headPivot.add(eye);
      });
      headPivot.add(face, helmet, chinStrap, aLogo, nose, mouth);
    } else if (who === 'thor') {
      // Wajah Thor gagah + Jenggot Pirang + Rambut Gondrong Berlapis + Helm Bersayap!
      const blondeMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45 });
      const face = new THREE.Mesh(new THREE.SphereGeometry(0.232, 20, 18), skinMat);
      const beard = new THREE.Mesh(new THREE.SphereGeometry(0.236, 16, 12, 0, Math.PI * 2, Math.PI * 0.64, Math.PI * 0.36), blondeMat);
      beard.position.set(0, -0.01, 0.012);
      const nose = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.048, 6), skinMat);
      nose.rotation.x = Math.PI / 2 - 0.15; nose.position.set(0, -0.035, 0.24);
      // Rambut pirang panjang berlapis di belakang & samping bahu
      const hairBack = new THREE.Mesh(new THREE.CylinderGeometry(0.242, 0.26, 0.34, 16, 1, true, Math.PI * 0.62, Math.PI * 1.76), blondeMat);
      hairBack.position.set(0, -0.05, -0.02);
      [-0.18, 0.18].forEach(hx => addHairLock(headPivot, blondeMat, hx, -0.06, 0.14, Math.PI - 0.1, 0, hx < 0 ? 0.15 : -0.15, 0.052, 0.30));

      const helm = new THREE.Mesh(new THREE.SphereGeometry(0.248, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.50), metalMat);
      [-0.265, 0.265].forEach(wx => {
        const wing = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.20, 0.14), whiteMat);
        wing.position.set(wx, 0.15, -0.03); wing.rotation.z = wx < 0 ? 0.35 : -0.35;
        headPivot.add(wing);
      });
      [-0.082, 0.082].forEach(ex => {
        if (isEvolved) {
          const glowEye = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 10), cyanGlow);
          glowEye.scale.set(1.2, 0.72, 0.5); glowEye.position.set(ex, 0.005, 0.228);
          headPivot.add(glowEye);
        } else {
          const eye = makeAnimeEyePatch('normal', '#38bdf8', 0.105, ex < 0 ? -1 : 1);
          eye.position.set(ex, 0.005, 0.230); headPivot.add(eye);
        }
        const brow = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.022, 0.02), blondeMat);
        brow.position.set(ex, 0.062, 0.230); brow.rotation.z = ex < 0 ? -0.18 : 0.18;
        headPivot.add(brow);
      });
      headPivot.add(face, beard, nose, hairBack, helm);
    } else if (who === 'hulk') {
      // Wajah Hulk Garang: Rahang Kuat + Tulang Alis Menonjol + Gigi Menyeringai + Rambut Acak Berlapis!
      const skull = new THREE.Mesh(new THREE.SphereGeometry(0.245, 18, 16), skinMat);
      skull.scale.set(1.04, 1.06, 0.98);
      const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.26), skinMat);
      jaw.position.set(0, -0.12, 0.07);
      const browRidge = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.068, 0.12), skinMat);
      browRidge.position.set(0, 0.075, 0.20);
      const mouthOpen = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.075, 0.05), darkMat);
      mouthOpen.position.set(0, -0.105, 0.20);
      const teeth = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.042, 0.056), whiteMat);
      teeth.position.set(0, -0.105, 0.205);
      headPivot.add(skull, jaw, browRidge, mouthOpen, teeth);

      // Rambut hitam tebal acak berlapis khas Hulk (bukan kotak rata!)
      const hHairMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.65 });
      const hCap = new THREE.Mesh(new THREE.SphereGeometry(0.255, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.54), hHairMat);
      hCap.rotation.x = -0.22; headPivot.add(hCap);
      [[-0.12, 0.18, 0.18], [0, 0.19, 0.20], [0.12, 0.18, 0.18], [-0.18, 0.22, 0.04], [0.18, 0.22, 0.04]].forEach(([hx, hy, hz]) => {
        const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), hHairMat);
        tuft.scale.set(1.1, 0.85, 0.9); tuft.position.set(hx, hy, hz); headPivot.add(tuft);
      });

      [-0.088, 0.088].forEach(ex => {
        const eye = makeAnimeEyePatch('normal', '#84cc16', 0.098, ex < 0 ? -1 : 1);
        eye.position.set(ex, 0.015, 0.236);
        headPivot.add(eye);
      });
      if (isEvolved) {
        const gHelm = new THREE.Mesh(new THREE.SphereGeometry(0.265, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.50), metalMat);
        gHelm.position.y = 0.05;
        const plume = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.22, 0.34), redMat);
        plume.position.set(0, 0.30, -0.02);
        headPivot.add(gHelm, plume);
      }
    } else {
      // Black Panther
      const mask = new THREE.Mesh(new THREE.SphereGeometry(0.242, 20, 18), pMat);
      mask.userData.skinPart = true; headPivot.add(mask);
      [-0.14, 0.14].forEach(ex => {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.14, 6), pMat);
        ear.position.set(ex, 0.23, 0.01); headPivot.add(ear);
        const eye = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.030, 0.03), whiteMat);
        eye.position.set(ex * 0.60, 0.02, 0.236); eye.rotation.z = ex < 0 ? -0.18 : 0.18;
        headPivot.add(eye);
      });
    }

    if (typeof addPedestal === 'function') addPedestal(g, primaryHex, isHulk ? 0.48 : 0.42);
    const dizzy = makeDizzyV6(1.56 * scH);
    g.add(dizzy);

    g.userData.dizzyRing = dizzy;
    g.userData._animType = 'avenger_v6';
    g.userData._bodyPivot = bodyPivot;
    g.userData._head = headPivot;
    g.userData.armL = armL; g.userData.armR = armR;
    g.userData.legL = legL; g.userData.legR = legR;
    return g;
  }

  // =======================================================================
  // 3. PASANG KE createCuteCharacterMesh (KHUSUS NARUTO & AVENGERS V6)
  // =======================================================================
  if (typeof createCuteCharacterMesh === 'function') {
    const _prevCreateV6 = createCuteCharacterMesh;
    createCuteCharacterMesh = function (char, isEvolved = false, envMap = null) {
      let mesh;
      if (char && char.isNaruto) {
        mesh = buildNarutoV6Mesh(char, isEvolved, envMap);
      } else if (char && char.isAvenger) {
        mesh = buildAvengerV6Mesh(char, isEvolved, envMap);
      } else {
        mesh = _prevCreateV6(char, isEvolved, envMap);
      }
      if (char && char._overrideSkinHex !== undefined && char._overrideSkinHex !== null) {
        applySkinV6(mesh, char._overrideSkinHex);
      }
      return mesh;
    };
  }

  // =======================================================================
  // 4. ANIMASI HIDUP 60FPS UNTUK V6 (RASENGAN, CHIDORI, JUBAH, IRON SPIDER)
  // =======================================================================
  function animateAliveV6(mesh, t, dt, seed = 0) {
    if (!mesh || !mesh.userData) return;
    const ud = mesh.userData;
    if (ud._animType !== 'naruto_v6' && ud._animType !== 'avenger_v6') return;

    if (ud._spinOrb) {
      ud._spinOrb.rotation.y += dt * 7.8;
      ud._spinOrb.rotation.z += dt * 5.4;
      ud._spinOrb.scale.setScalar(0.92 + Math.sin(t * 14 + seed) * 0.14);
    }
    if (ud._cape) ud._cape.rotation.x = 0.15 + Math.sin(t * 4.2 + seed) * 0.12;
    if (ud._tail) ud._tail.rotation.y = Math.sin(t * 5.2 + seed) * 0.25;
    if (ud._spiderLegs) {
      ud._spiderLegs.forEach((lg, idx) => { lg.rotation.x = Math.sin(t * 3.8 + idx * 1.4 + seed) * 0.15; });
    }
    if (ud._bodyPivot && !ud._isMoving) {
      ud._bodyPivot.position.y = Math.sin(t * 3.0 + seed) * 0.018;
    }
  }

  let lastV6Now = performance.now();
  function v6AliveLoop(now) {
    requestAnimationFrame(v6AliveLoop);
    const dt = Math.min(0.05, (now - lastV6Now) / 1000);
    lastV6Now = now;
    const t = now * 0.001;

    if (Array.isArray(players)) {
      for (let i = 0; i < players.length; i++) {
        if (players[i] && players[i].mesh) animateAliveV6(players[i].mesh, t, dt, i * 1.5);
      }
    }
    if (typeof isCharPickerOpen !== 'undefined' && isCharPickerOpen && typeof previewMesh !== 'undefined' && previewMesh) {
      animateAliveV6(previewMesh, t, dt, 0.3);
    }
  }
  requestAnimationFrame(v6AliveLoop);
})();
// =========================================================================
// UPGRADE KARAKTER 3D V7: CARS MULUS BERAGAM WARNA + GUGU GAGA MULTI-PROFESI
// =========================================================================
(function applySmoothCarsAndGuguProfessionsV7() {
  if (window.__UT3D_CHAR_UPGRADE_V7) return;
  window.__UT3D_CHAR_UPGRADE_V7 = true;

  const texCacheV7 = {};
  function getTexV7(key, drawFn, w = 256, h = 128) {
    if (texCacheV7[key]) return texCacheV7[key];
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    drawFn(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.needsUpdate = true;
    texCacheV7[key] = t;
    return t;
  }

  function getPixarEyesTex(irisColor = '#0284c7') {
    return getTexV7(`pixar_eyes_${irisColor}`, (ctx, w, h) => {
      // Kaca depan putih bersih ala Cars Pixar
      const grd = ctx.createLinearGradient(0, 0, 0, h);
      grd.addColorStop(0, '#e2e8f0');
      grd.addColorStop(0.25, '#ffffff');
      grd.addColorStop(1, '#f1f5f9');
      ctx.fillStyle = grd;
      ctx.fillRect(0, 0, w, h);

      // Kelopak atas sedikit miring biar ekspresif
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(0, 0, w, h * 0.18);

      // 2 Bola mata kartun besar
      [w * 0.30, w * 0.70].forEach(cx => {
        const cy = h * 0.56;
        ctx.fillStyle = irisColor;
        ctx.beginPath(); ctx.arc(cx, cy, h * 0.27, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.beginPath(); ctx.arc(cx, cy, h * 0.14, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(cx + h * 0.09, cy - h * 0.09, h * 0.075, 0, Math.PI * 2); ctx.fill();
      });

      // Bingkai kaca tipis
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 8;
      ctx.strokeRect(4, 4, w - 8, h - 8);
    }, 256, 128);
  }

  function getCrossBadgeTex() {
    return getTexV7('med_cross', (ctx, w, h) => {
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(w * 0.36, h * 0.16, w * 0.28, h * 0.68);
      ctx.fillRect(w * 0.16, h * 0.36, w * 0.68, h * 0.28);
    }, 96, 96);
  }

  function applySkinV7(mesh, skinHex) {
    if (!mesh || skinHex === null || skinHex === undefined) return;
    const col = new THREE.Color(skinHex);
    mesh.traverse(o => {
      if (o.isMesh && o.userData && o.userData.skinPart && o.material && o.material.color) {
        o.material = o.material.clone();
        o.material.color.copy(col);
        o.material.needsUpdate = true;
      }
    });
  }

  function makeDizzyV7(yPos = 1.50) {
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

  // =======================================================================
  // 1. CARS & HOT WHEELS MULUS (EXTRUDE CURVE BEVEL + WARNA BERAGAM!)
  // =======================================================================
  function resolveCarConfigV7(char) {
    const txt = `${char.id || ''} ${char.label || ''} ${char.defaultName || ''} ${char.bg || ''}`.toLowerCase();
    const carsList = Array.isArray(CHARACTERS) ? CHARACTERS.filter(c => c && (c.isCar || c.isHotWheels)) : [];
    const idx = Math.max(0, carsList.findIndex(c => c.id === char.id));

    const fallbackPalettes = [
      { main: 0xdc2626, accent: 0xfacc15, eye: '#0284c7', style: 'sport' }, // Merah Balap
      { main: 0x0284c7, accent: 0x38bdf8, eye: '#38bdf8', style: 'sport' }, // Biru Sport
      { main: 0xfacc15, accent: 0x1e293b, eye: '#16a34a', style: 'sport' }, // Kuning Balap
      { main: 0x92400e, accent: 0x38bdf8, eye: '#16a34a', style: 'truck' }, // Cokelat Truk
      { main: 0x16a34a, accent: 0xf8fafc, eye: '#d97706', style: 'sport' }, // Hijau Racing
      { main: 0x7c3aed, accent: 0xf472b6, eye: '#a855f7', style: 'muscle' }, // Ungu Neon
      { main: 0xf97316, accent: 0x0f172a, eye: '#0284c7', style: 'muscle' }, // Oranye Hot
      { main: 0x1e293b, accent: 0x38bdf8, eye: '#38bdf8', style: 'sport' }  // Hitam Storm
    ];

    let cfg = { ...fallbackPalettes[idx % fallbackPalettes.length] };

    // Cocokkan nama karakter Cars / Hot Wheels agar warnanya persis aslinya
    if (/mcqueen|lightning|petir|merah|red/.test(txt)) {
      cfg = { main: 0xdc2626, accent: 0xfacc15, eye: '#0284c7', style: 'sport' };
    } else if (/storm|jackson|hitam|black|shadow|dark/.test(txt)) {
      cfg = { main: 0x1e293b, accent: 0x38bdf8, eye: '#38bdf8', style: 'sport' };
    } else if (/cruz|ramirez|luigi|kuning|yellow|gold|emas|bumble/.test(txt)) {
      cfg = { main: 0xfacc15, accent: 0x1e293b, eye: '#15803d', style: 'sport' };
    } else if (/sally|guido|biru|blue|cyan|sky|ice/.test(txt)) {
      cfg = { main: 0x38bdf8, accent: 0xe0f2fe, eye: '#16a34a', style: 'sport' };
    } else if (/doc|hudson|navy|hornet/.test(txt)) {
      cfg = { main: 0x1e3a8a, accent: 0xf8fafc, eye: '#38bdf8', style: 'muscle' };
    } else if (/mater|truk|truck|derek|tow|coklat|brown/.test(txt)) {
      cfg = { main: 0x92400e, accent: 0x78350f, eye: '#15803d', style: 'truck' };
    } else if (/polisi|police|sheriff/.test(txt)) {
      cfg = { main: 0x111827, accent: 0xf8fafc, eye: '#38bdf8', style: 'police' };
    } else if (/francesco|hijau|green|emerald|lime|chick/.test(txt)) {
      cfg = { main: 0x16a34a, accent: 0xf8fafc, eye: '#0284c7', style: 'sport' };
    } else if (/ungu|purple|violet/.test(txt)) {
      cfg = { main: 0x7c3aed, accent: 0xfacc15, eye: '#38bdf8', style: 'muscle' };
    } else if (/oranye|orange|api|fire|flame|bone|twin/.test(txt)) {
      cfg = { main: 0xea580c, accent: 0xfacc15, eye: '#0284c7', style: 'muscle' };
    } else if (/putih|white|silver|perak/.test(txt)) {
      cfg = { main: 0xe2e8f0, accent: 0xdc2626, eye: '#0284c7', style: 'sport' };
    } else if (/pink|rose/.test(txt)) {
      cfg = { main: 0xec4899, accent: 0xfce7f3, eye: '#0284c7', style: 'sport' };
    }

    // Jika objek karakter punya properti warna sendiri (color / primaryColor / bodyColor / hex)
    const rawCol = char.primaryColor ?? char.bodyColor ?? char.color ?? char.hex;
    if (rawCol !== undefined && rawCol !== null && rawCol !== '') {
      try { cfg.main = new THREE.Color(rawCol).getHex(); } catch (e) {}
    }
    if (char.isHotWheels && cfg.style === 'sport') cfg.style = 'muscle';
    return cfg;
  }

  function createSmoothCarBodyGeo(style) {
    // Profil samping mobil 2D yang mulus melengkung (X = belakang ke depan, Y = tinggi)
    const s = new THREE.Shape();
    if (style === 'truck') {
      s.moveTo(-0.50, 0.08);
      s.lineTo(0.46, 0.08);
      s.quadraticCurveTo(0.54, 0.12, 0.52, 0.24);
      s.lineTo(0.24, 0.28);
      s.lineTo(0.16, 0.50);
      s.quadraticCurveTo(0.02, 0.54, -0.14, 0.50);
      s.lineTo(-0.18, 0.28);
      s.lineTo(-0.50, 0.28);
      s.quadraticCurveTo(-0.54, 0.18, -0.50, 0.08);
    } else {
      // Profil aerodinamis ala sportscar Pixar / Hot Wheels
      s.moveTo(-0.50, 0.08);
      s.lineTo(0.46, 0.08);
      s.quadraticCurveTo(0.56, 0.12, 0.52, 0.22); // Hidung depan melengkung halus
      s.quadraticCurveTo(0.36, 0.28, 0.22, 0.30); // Kap mesin melandai
      s.quadraticCurveTo(0.10, 0.48, -0.06, 0.48); // Kaca depan & atap bulat
      s.quadraticCurveTo(-0.26, 0.47, -0.38, 0.32); // Kaca belakang landai
      s.quadraticCurveTo(-0.50, 0.30, -0.53, 0.20); // Buritan mulus
      s.quadraticCurveTo(-0.54, 0.11, -0.50, 0.08);
    }

    const geo = new THREE.ExtrudeGeometry(s, {
      depth: 0.46,
      bevelEnabled: true,
      bevelThickness: 0.075,
      bevelSize: 0.065,
      bevelSegments: 5,
      curveSegments: 16
    });
    geo.translate(0, 0, -0.23);
    // Putar agar +X (depan mobil) mengarah ke +Z (arah maju game)
    geo.rotateY(-Math.PI / 2);
    geo.computeVertexNormals();
    return geo;
  }

  function buildSmoothCarV7Mesh(char, isEvolved, envMap) {
    const cfg = resolveCarConfigV7(char);
    const isPixar = !char.isHotWheels;
    const g = new THREE.Group();

    const paintMat = new THREE.MeshStandardMaterial({
      color: cfg.main,
      roughness: cfg.style === 'truck' ? 0.58 : 0.15,
      metalness: cfg.style === 'truck' ? 0.16 : 0.52,
      envMap
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: cfg.accent,
      roughness: 0.24,
      metalness: 0.35,
      envMap
    });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.14, metalness: 0.88, envMap });
    const darkGlassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.08, metalness: 0.78, envMap });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.82 });
    const rimMat = new THREE.MeshStandardMaterial({ color: isEvolved ? 0xfacc15 : 0xe2e8f0, roughness: 0.18, metalness: 0.85 });
    const glowMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.95, roughness: 0.1 });

    const liftY = isEvolved ? 0.22 : 0.02;
    const bodyG = new THREE.Group();
    bodyG.position.y = liftY;
    g.add(bodyG);

    // 1. Bodi Utama Melengkung Mulus!
    const bodyMesh = new THREE.Mesh(createSmoothCarBodyGeo(cfg.style), paintMat);
    bodyMesh.userData.skinPart = true;
    bodyG.add(bodyMesh);

    // Garis Balap (Racing Stripe) Melengkung di Tengah Kap & Atap
    if (cfg.style !== 'truck') {
      const stripeHood = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.016, 0.34), accentMat);
      stripeHood.position.set(0, 0.31, 0.34);
      stripeHood.rotation.x = 0.20;
      const stripeRoof = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.016, 0.28), accentMat);
      stripeRoof.position.set(0, 0.548, -0.09);
      bodyG.add(stripeHood, stripeRoof);
    }

    // 2. Kaca Depan (Dengan Mata Kartun Pixar untuk Cars, atau Kaca Gelap Sporty untuk Hot Wheels)
    const windMat = isPixar
      ? new THREE.MeshStandardMaterial({ map: getPixarEyesTex(cfg.eye), roughness: 0.14, metalness: 0.12 })
      : darkGlassMat;
    const windPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.22), windMat);
    if (cfg.style === 'truck') {
      windPlane.position.set(0, 0.42, 0.265);
      windPlane.rotation.x = -0.32;
    } else {
      windPlane.position.set(0, 0.435, 0.205);
      windPlane.rotation.x = -0.78;
    }
    bodyG.add(windPlane);

    // Kaca Samping & Belakang Mulus
    [-0.295, 0.295].forEach(sx => {
      const sideW = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.14), darkGlassMat);
      sideW.position.set(sx, 0.41, -0.05);
      sideW.rotation.y = sx < 0 ? -Math.PI / 2 : Math.PI / 2;
      bodyG.add(sideW);
    });

    // Senyum Ceria di Bemper Depan (Khusus Cars Pixar!)
    if (isPixar) {
      const smile = new THREE.Mesh(
        new THREE.TorusGeometry(0.13, 0.018, 8, 18, Math.PI),
        new THREE.MeshBasicMaterial({ color: 0xf8fafc })
      );
      smile.rotation.z = Math.PI;
      smile.position.set(0, 0.19, 0.595);
      bodyG.add(smile);
    }

    // Lampu Depan Bulat/LED + Lampu Belakang + Knalpot Krom
    [-0.19, 0.19].forEach(lx => {
      const hl = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfef9c3 }));
      hl.scale.set(1.2, 0.85, 0.45);
      hl.position.set(lx, 0.22, 0.585);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.055, 0.03), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
      tl.position.set(lx, 0.24, -0.585);
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.14, 10), chromeMat);
      pipe.rotation.x = Math.PI / 2;
      pipe.position.set(lx * 0.72, 0.12, -0.59);
      bodyG.add(hl, tl, pipe);
    });

    // Derek Truk / Sirine Polisi / Spoiler Balap / Mesin Supercharger
    if (cfg.style === 'truck') {
      const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.46, 8), chromeMat);
      boom.rotation.x = -0.78;
      boom.position.set(0, 0.48, -0.36);
      const hook = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.016, 6, 12, Math.PI * 1.4), chromeMat);
      hook.position.set(0, 0.56, -0.55);
      bodyG.add(boom, hook);
    } else {
      const spW = isEvolved ? 0.78 : 0.62;
      const spY = isEvolved ? 0.54 : 0.44;
      const wing = new THREE.Mesh(new THREE.BoxGeometry(spW, 0.038, 0.14), isEvolved ? glowMat : paintMat);
      wing.position.set(0, spY, -0.49);
      wing.rotation.x = 0.16;
      [-0.20, 0.20].forEach(sx => {
        const st = new THREE.Mesh(new THREE.BoxGeometry(0.032, spY - 0.28, 0.09), chromeMat);
        st.position.set(sx, 0.28 + (spY - 0.28) * 0.5, -0.48);
        bodyG.add(st);
      });
      bodyG.add(wing);
    }

    if (cfg.style === 'police') {
      const bL = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.07, 0.09), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
      bL.position.set(-0.08, 0.58, -0.04);
      const bR = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.07, 0.09), new THREE.MeshBasicMaterial({ color: 0x3b82f6 }));
      bR.position.set( 0.08, 0.58, -0.04);
      bodyG.add(bL, bR);
    }

    if (cfg.style === 'muscle' || isEvolved) {
      const blower = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.13, 0.22), chromeMat);
      blower.position.set(0, 0.36, 0.34);
      const intake = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 0.05), isEvolved ? glowMat : new THREE.MeshBasicMaterial({ color: 0xef4444 }));
      intake.position.set(0, 0.39, 0.46);
      bodyG.add(blower, intake);
    }

    // 3. 4 Roda Halus + Velg Berwarna (Otomatis Berputar & Jadi Monster 4x4 Saat Evolusi!)
    const wRad = isEvolved ? 0.24 : 0.155;
    const wWidth = isEvolved ? 0.19 : 0.13;
    const wGeo = new THREE.CylinderGeometry(wRad, wRad, wWidth, 20);
    wGeo.rotateZ(Math.PI / 2);
    const rimGeo = new THREE.CylinderGeometry(wRad * 0.58, wRad * 0.58, wWidth + 0.016, 14);
    rimGeo.rotateZ(Math.PI / 2);
    const hubGeo = new THREE.CylinderGeometry(wRad * 0.22, wRad * 0.22, wWidth + 0.024, 10);
    hubGeo.rotateZ(Math.PI / 2);

    const xOff = isEvolved ? 0.39 : 0.32;
    [[-xOff, 0.33], [xOff, 0.33], [-xOff, -0.33], [xOff, -0.33]].forEach(([wx, wz]) => {
      const wheel = new THREE.Mesh(wGeo, tireMat);
      wheel.position.set(wx, wRad + 0.01, wz);
      const rim = new THREE.Mesh(rimGeo, rimMat);
      const hub = new THREE.Mesh(hubGeo, accentMat);
      wheel.add(rim, hub);
      g.add(wheel);
    });

    if (typeof addPedestal === 'function') addPedestal(g, cfg.main, isEvolved ? 0.56 : 0.48);
    const dizzy = makeDizzyV7(isEvolved ? 1.18 : 0.92);
    g.add(dizzy);

    g.userData.dizzyRing = dizzy;
    g.userData._animType = 'car_v7';
    return g;
  }

  // =======================================================================
  // 2. GUGU GAGA MULTI-PROFESI (WAJAH CHIBI KHAS GUGU + KOSTUM 6 PROFESI!)
  // =======================================================================
  function detectGuguProfessionV7(char) {
    const txt = `${char.id || ''} ${char.label || ''} ${char.defaultName || ''}`.toLowerCase();
    if (/polisi|police/.test(txt)) return 'police';
    if (/dokter|doctor|medis|perawat|nurse/.test(txt)) return 'doctor';
    if (/koki|chef|masak/.test(txt)) return 'chef';
    if (/pemadam|fire|api/.test(txt)) return 'firefighter';
    if (/astro|space|angkasa/.test(txt)) return 'astronaut';
    if (/pilot|kapten|terbang/.test(txt)) return 'pilot';

    const gList = Array.isArray(CHARACTERS) ? CHARACTERS.filter(c => c && c.isGugu) : [];
    const idx = Math.max(0, gList.findIndex(c => c.id === char.id));
    const order = ['police', 'doctor', 'chef', 'firefighter', 'astronaut', 'pilot'];
    return order[idx % order.length];
  }

  function buildGuguProfessionV7Mesh(char, isEvolved, envMap) {
    const prof = detectGuguProfessionV7(char);
    const g = new THREE.Group();
    const bodyPivot = new THREE.Group();
    g.add(bodyPivot);

    const skinMat = new THREE.MeshStandardMaterial({ color: 0xffe0c8, roughness: 0.42 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x1e1918, roughness: 0.45 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.30 });
    const blackMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.42 });
    const blushMat = new THREE.MeshStandardMaterial({ color: 0xfb7185, roughness: 0.5 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xd97706, emissiveIntensity: 0.35, roughness: 0.2, metalness: 0.82, envMap });
    const silverMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.18, metalness: 0.85, envMap });
    const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35 });
    const navyMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.38, envMap });
    const neonYelMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xeab308, emissiveIntensity: 0.45 });

    const profColors = {
      police: 0x1e3a8a,
      doctor: 0x0ea5e9,
      chef: 0xef4444,
      firefighter: 0xdc2626,
      astronaut: 0x38bdf8,
      pilot: 0x1d4ed8
    };
    const pedHex = profColors[prof] || 0x38bdf8;

    // 1. Kaki Chibi + Sepatu Profesi
    const legL = new THREE.Group(); legL.position.set(-0.11, 0.28, 0.02);
    const legR = new THREE.Group(); legR.position.set( 0.11, 0.28, 0.02);
    const pantsMat = prof === 'firefighter' ? redMat : (prof === 'astronaut' ? whiteMat : (prof === 'doctor' ? new THREE.MeshStandardMaterial({ color: 0x0284c7 }) : blackMat));
    const shoeMat = prof === 'astronaut' ? silverMat : blackMat;
    [legL, legR].forEach(lg => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.062, 0.16, 10), pantsMat);
      p.position.y = -0.07;
      const sh = new THREE.Mesh(new THREE.SphereGeometry(0.078, 10, 8), shoeMat);
      sh.scale.set(0.95, 0.65, 1.38);
      sh.position.set(0, -0.18, 0.04);
      lg.add(p, sh);
      bodyPivot.add(lg);
    });

    // 2. Tubuh & Kostum Sesuai Profesi!
    const torsoMat = (prof === 'doctor' || prof === 'chef' || prof === 'astronaut')
      ? whiteMat
      : (prof === 'firefighter' ? redMat : navyMat);
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.24, 0.44, 16), torsoMat);
    torso.position.y = 0.50;
    torso.userData.skinPart = true;
    bodyPivot.add(torso);

    // Detail Kostum Tiap Profesi
    if (prof === 'police') {
      const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.235, 0.055, 16), blackMat);
      belt.position.y = 0.36;
      const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.055, 0.04), goldMat);
      buckle.position.set(0, 0.36, 0.23);
      const tie = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.18, 4), blackMat);
      tie.rotation.x = Math.PI; tie.position.set(0, 0.58, 0.215);
      const badge = new THREE.Mesh(new THREE.OctahedronGeometry(0.045, 0), goldMat);
      badge.scale.set(1, 1, 0.35); badge.position.set(0.11, 0.62, 0.21);
      bodyPivot.add(belt, buckle, tie, badge);
    } else if (prof === 'doctor') {
      const scrub = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.36, 0.04), new THREE.MeshStandardMaterial({ color: 0x38bdf8 }));
      scrub.position.set(0, 0.52, 0.205);
      // Stetoskop melingkar di leher!
      const steth = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.022, 8, 20), blackMat);
      steth.rotation.x = Math.PI / 2 + 0.28; steth.position.set(0, 0.70, 0.04);
      const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.025, 12), silverMat);
      bell.rotation.x = Math.PI / 2; bell.position.set(-0.08, 0.55, 0.235);
      bodyPivot.add(scrub, steth, bell);
    } else if (prof === 'chef') {
      const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.032, 8, 18), redMat);
      scarf.rotation.x = Math.PI / 2; scarf.position.y = 0.72;
      [0.62, 0.52, 0.42].forEach(by => {
        [-0.06, 0.06].forEach(bx => {
          const btn = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), blackMat);
          btn.position.set(bx, by, 0.22); bodyPivot.add(btn);
        });
      });
      bodyPivot.add(scarf);
    } else if (prof === 'firefighter') {
      [0.54, 0.36].forEach(sy => {
        const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.235, 0.055, 16), neonYelMat);
        stripe.position.y = sy; bodyPivot.add(stripe);
      });
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.30, 10), goldMat);
      tank.position.set(0, 0.56, -0.24);
      bodyPivot.add(tank);
    } else if (prof === 'astronaut') {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.16, 0.06), silverMat);
      panel.position.set(0, 0.56, 0.21);
      const btn1 = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), redMat); btn1.position.set(-0.04, 0.57, 0.245);
      const btn2 = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), new THREE.MeshBasicMaterial({ color: 0x38bdf8 })); btn2.position.set(0.04, 0.57, 0.245);
      const jetpack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.36, 0.16), whiteMat);
      jetpack.position.set(0, 0.56, -0.24);
      bodyPivot.add(panel, btn1, btn2, jetpack);
    } else if (prof === 'pilot') {
      const tie = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.18, 4), goldMat);
      tie.rotation.x = Math.PI; tie.position.set(0, 0.58, 0.215);
      const wings = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.036, 0.025), goldMat);
      wings.position.set(0.10, 0.62, 0.215);
      [-0.20, 0.20].forEach(ex => {
        const ep = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.026, 0.09), goldMat);
        ep.position.set(ex, 0.72, 0); bodyPivot.add(ep);
      });
      bodyPivot.add(tie, wings);
    }

    // 3. Lengan + Properti Tangan Sesuai Profesi!
    const armL = new THREE.Group(); armL.position.set(-0.26, 0.65, 0.02);
    const armR = new THREE.Group(); armR.position.set( 0.26, 0.65, 0.02);
    let propPivot = null;
    [armL, armR].forEach((ar, idx) => {
      const sl = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.052, 0.21, 10), torsoMat);
      sl.position.y = -0.10;
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.060, 10, 10), prof === 'astronaut' ? silverMat : skinMat);
      hand.position.y = -0.22;
      ar.add(sl, hand);

      if (idx === 1) {
        const prop = new THREE.Group();
        prop.position.set(0.04, -0.23, 0.08);
        if (prof === 'police') {
          const baton = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.34, 8), blackMat);
          baton.rotation.x = Math.PI / 2 - 0.4; baton.position.set(0, 0.04, 0.12);
          prop.add(baton);
        } else if (prof === 'doctor') {
          const bag = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.09), whiteMat);
          const cross = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.09), new THREE.MeshBasicMaterial({ map: getCrossBadgeTex() }));
          cross.position.z = 0.048; bag.add(cross);
          prop.add(bag);
        } else if (prof === 'chef') {
          const spoon = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.018, 0.34, 8), new THREE.MeshStandardMaterial({ color: 0xb45309 }));
          spoon.rotation.x = Math.PI / 2 - 0.4; spoon.position.set(0, 0.05, 0.12);
          const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), new THREE.MeshStandardMaterial({ color: 0xb45309 }));
          bowl.scale.set(1.0, 0.45, 1.3); bowl.position.set(0, 0.12, 0.28);
          prop.add(spoon, bowl);
        } else if (prof === 'firefighter') {
          const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.042, 0.28, 8), goldMat);
          nozzle.rotation.x = Math.PI / 2; nozzle.position.z = 0.12;
          prop.add(nozzle);
        } else if (prof === 'astronaut') {
          const flagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.40, 6), silverMat);
          flagPole.position.y = 0.12;
          const flag = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.10, 0.015), goldMat);
          flag.position.set(0.08, 0.26, 0);
          prop.add(flagPole, flag);
        } else if (prof === 'pilot') {
          const miniPlane = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.18, 8), silverMat);
          miniPlane.rotation.x = Math.PI / 2;
          const pWing = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.015, 0.06), redMat);
          prop.add(miniPlane, pWing);
        }
        ar.add(prop);
        propPivot = prop;
      }
      bodyPivot.add(ar);
    });

    // 4. KEPALA CHIBI ANIME KHAS GUGU GAGA (RAMBUT BOB, PONI RATA, JEPIT PERAK, MATA BERKILAU!)
    const headPivot = new THREE.Group();
    headPivot.position.set(0, 1.01, 0.02);
    bodyPivot.add(headPivot);

    const face = new THREE.Mesh(new THREE.SphereGeometry(0.255, 20, 18), skinMat);
    face.scale.set(1.04, 0.96, 0.96);
    headPivot.add(face);

    // Rambut Bob Hitam + Poni Rata + Jepit Perak Ikonik Gugu Gaga!
    const hairBack = new THREE.Mesh(new THREE.SphereGeometry(0.268, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.65), hairMat);
    hairBack.rotation.x = -0.25;
    const bangs = new THREE.Mesh(new THREE.BoxGeometry(0.37, 0.12, 0.11), hairMat);
    bangs.position.set(0, 0.11, 0.21);
    headPivot.add(hairBack, bangs);

    [-0.22, 0.22].forEach(hx => {
      const sideH = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.27, 0.18), hairMat);
      sideH.position.set(hx, -0.02, 0.06);
      sideH.rotation.z = hx < 0 ? -0.14 : 0.14;
      headPivot.add(sideH);
    });

    const clip1 = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.10, 0.022), silverMat);
    clip1.position.set(-0.20, 0.12, 0.23); clip1.rotation.z = 0.42;
    const clip2 = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.022, 0.022), silverMat);
    clip2.position.set(-0.21, 0.10, 0.24); clip2.rotation.z = 0.22;
    headPivot.add(clip1, clip2);

    // Mata Anime Besar Berkilau + Pipi Merona + Senyum Ceria
    [-0.095, 0.095].forEach(ex => {
      const eyeG = new THREE.Group();
      eyeG.position.set(ex, -0.02, 0.24);
      const scl = new THREE.Mesh(new THREE.SphereGeometry(0.060, 12, 10), whiteMat);
      scl.scale.set(1.08, 1.05, 0.42);
      const iris = new THREE.Mesh(new THREE.SphereGeometry(0.046, 12, 10), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.12 }));
      iris.scale.set(1.0, 1.06, 0.45); iris.position.z = 0.014;
      const gCresc = new THREE.Mesh(new THREE.SphereGeometry(0.030, 8, 8), new THREE.MeshBasicMaterial({ color: 0xf59e0b }));
      gCresc.scale.set(1.1, 0.55, 0.45); gCresc.position.set(0, -0.020, 0.022);
      const glint = new THREE.Mesh(new THREE.SphereGeometry(0.017, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      glint.position.set(0.018, 0.020, 0.035);
      const lash = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.020, 0.02), blackMat);
      lash.position.set(0, 0.054, 0.02); lash.rotation.z = ex < 0 ? -0.10 : 0.10;
      eyeG.add(scl, iris, gCresc, glint, lash);
      headPivot.add(eyeG);

      const blush = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), blushMat);
      blush.scale.set(1.2, 0.62, 0.35);
      blush.position.set(ex * 1.62, -0.085, 0.215);
      headPivot.add(blush);
    });
    const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 8), new THREE.MeshBasicMaterial({ color: 0xbe123c }));
    mouth.scale.set(1.25, 0.85, 0.35);
    mouth.position.set(0, -0.115, 0.242);
    headPivot.add(mouth);

    // 5. TOPI / HELM KHAS TIAP PROFESI!
    if (prof === 'police' || prof === 'pilot') {
      const capTop = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.23, 0.13, 18), navyMat);
      capTop.position.set(0, 0.27, 0);
      const capBand = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.235, 0.045, 18), prof === 'pilot' ? goldMat : blackMat);
      capBand.position.set(0, 0.20, 0);
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.028, 0.22), blackMat);
      visor.position.set(0, 0.19, 0.21); visor.rotation.x = 0.18;
      const emblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.048, 0), goldMat);
      emblem.scale.set(1, 1, 0.4); emblem.position.set(0, 0.26, 0.26);
      headPivot.add(capTop, capBand, visor, emblem);
    } else if (prof === 'doctor') {
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.14, 0.08), whiteMat);
      cap.position.set(0, 0.27, 0.08);
      const cross = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.11), new THREE.MeshBasicMaterial({ map: getCrossBadgeTex() }));
      cross.position.set(0, 0.27, 0.125);
      headPivot.add(cap, cross);
    } else if (prof === 'chef') {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.11, 16), whiteMat);
      band.position.set(0, 0.24, 0);
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.25, 16, 14), whiteMat);
      puff.scale.set(1.15, 0.85, 1.10); puff.position.set(0, 0.36, 0);
      headPivot.add(band, puff);
    } else if (prof === 'firefighter') {
      const helm = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.54), goldMat);
      helm.position.set(0, 0.08, 0);
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.33, 0.035, 18), goldMat);
      brim.position.set(0, 0.16, -0.04);
      const shield = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.04), redMat);
      shield.position.set(0, 0.26, 0.24);
      headPivot.add(helm, brim, shield);
    } else if (prof === 'astronaut') {
      const glassDome = new THREE.Mesh(
        new THREE.SphereGeometry(0.35, 22, 18),
        new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.05, metalness: 0.15, transparent: true, opacity: 0.30, depthWrite: false })
      );
      glassDome.position.set(0, 0.02, 0);
      const neckRing = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.035, 8, 20), redMat);
      neckRing.rotation.x = Math.PI / 2; neckRing.position.set(0, -0.24, 0);
      headPivot.add(glassDome, neckRing);
    }

    // Evolusi: Mahkota Mini Emas + Snowboard Turbo Emas!
    if (isEvolved) {
      const crown = new THREE.Group();
      crown.position.set(0, prof === 'chef' ? 0.55 : (prof === 'astronaut' ? 0.38 : 0.42), 0);
      crown.add(new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.085, 0.065, 12), goldMat));
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const pt = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.075, 5), goldMat);
        pt.position.set(Math.sin(a) * 0.075, 0.06, Math.cos(a) * 0.075);
        crown.add(pt);
      }
      headPivot.add(crown);
    }

    // Snowboard Gugu Gaga (muncul otomatis saat meluncur)
    const snowboard = new THREE.Group();
    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.045, 0.90),
      new THREE.MeshStandardMaterial({ color: isEvolved ? 0xfacc15 : pedHex, roughness: 0.22, metalness: 0.38 })
    );
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.050, 0.80), whiteMat);
    snowboard.add(deck, stripe);
    snowboard.position.set(0, 0.045, 0.02);
    snowboard.visible = false;
    g.add(snowboard);

    if (typeof addPedestal === 'function') addPedestal(g, isEvolved ? 0xfacc15 : pedHex, 0.44);
    const dizzy = makeDizzyV7(1.56);
    g.add(dizzy);

    g.userData.dizzyRing = dizzy;
    g.userData.snowboard = snowboard;
    g.userData._animType = 'gugu_prof_v7';
    g.userData._bodyPivot = bodyPivot;
    g.userData._head = headPivot;
    g.userData._propPivot = propPivot;
    g.userData.armL = armL; g.userData.armR = armR;
    g.userData.legL = legL; g.userData.legR = legR;
    return g;
  }

  // =======================================================================
  // 3. PASANG KE createCuteCharacterMesh (CARS V7 + GUGU PROFESI V7)
  // =======================================================================
  if (typeof createCuteCharacterMesh === 'function') {
    const _prevCreateV7 = createCuteCharacterMesh;
    createCuteCharacterMesh = function (char, isEvolved = false, envMap = null) {
      let mesh;
            if (char && char.isCar && !char.isHotWheels) {

        mesh = buildSmoothCarV7Mesh(char, isEvolved, envMap);
      } else if (char && char.isGugu) {
        mesh = buildGuguProfessionV7Mesh(char, isEvolved, envMap);
      } else {
        mesh = _prevCreateV7(char, isEvolved, envMap);
      }
      if (char && char._overrideSkinHex !== undefined && char._overrideSkinHex !== null) {
        applySkinV7(mesh, char._overrideSkinHex);
      }
      return mesh;
    };
  }

  // Animasi idle lembut untuk Gugu Gaga Profesi
  function animateGuguV7(mesh, t, seed = 0) {
    if (!mesh || !mesh.userData || mesh.userData._animType !== 'gugu_prof_v7') return;
    const ud = mesh.userData;
    if (ud._propPivot) ud._propPivot.rotation.z = Math.sin(t * 3.8 + seed) * 0.14;
    if (ud._bodyPivot && !ud._isMoving) {
      ud._bodyPivot.position.y = Math.sin(t * 3.2 + seed) * 0.020;
    }
  }

  function v7AliveLoop(now) {
    requestAnimationFrame(v7AliveLoop);
    const t = now * 0.001;
    if (Array.isArray(players)) {
      for (let i = 0; i < players.length; i++) {
        if (players[i] && players[i].mesh) animateGuguV7(players[i].mesh, t, i * 1.4);
      }
    }
    if (typeof isCharPickerOpen !== 'undefined' && isCharPickerOpen && typeof previewMesh !== 'undefined' && previewMesh) {
      animateGuguV7(previewMesh, t, 0.25);
    }
  }
  requestAnimationFrame(v7AliveLoop);
})();







