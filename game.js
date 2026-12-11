// =========================================================================
// AUTO-UPDATE + 2 MODE PAPAN + MEGA TANGGA + ULAR BOS + ULAR PINDAH + DUEL 3D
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
// GENERATOR ULAR & TANGGA (MEGA TANGGA LANGIT + ULAR BOS + KOTAK TURBO/TRAP)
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

  // 1. Pasang ULAR BOS di zona kritis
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

  // 2. Pasang 1–2 MEGA TANGGA LANGIT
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

  // 3. Pasang 1 Ular Jebakan di zona 78–90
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

  // 4. Generator Variatif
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

  // 5. Tandai 1–2 Tangga Normal terpanjang sebagai 💎 TANGGA SEKALI PAKAI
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

  // 6. Khusus Mode Petualangan: 4 Kotak Turbo (+4) & 3 Kotak Pusaran (-3)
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

// =========================================================================
// ULAR BERPINDAH LOKASI KOTAK SETELAH 1 PUTARAN PENUH (SINKRON MABAR P2P!)
// =========================================================================
async function relocateOneSnakeAfterRound() {
  if (!SNAKES || !SNAKES.length || isGameOver) return;
  snakeMoveRound++;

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
  const oldEnd = snake.end;
  const isBoss = !!snake.isBoss;
  let newStart = null, newEnd = null;

  for (let tries = 0; tries < 80; tries++) {
    const candStart = isBoss
      ? (82 + Math.floor(rng() * 17))   // Ular Bos tetap menjaga zona atas (82–98)
      : (22 + Math.floor(rng() * 68));  // Ular biasa menyebar di 22–89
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

  if (newStart === null || newEnd === null) return;

  const oldHeadPos = getTilePosition(oldStart);
  const newHeadPos = getTilePosition(newStart);

  // Efek asap & suara di posisi lama
  spawnBurstParticles(oldHeadPos, 'snake', 18);
  spawnShockwaveRing(oldHeadPos, 0xc084fc, 2.4, 0.48);

  snake.start = newStart;
  snake.end = newEnd;
  snake.swayDir = rng() < 0.5 ? 1 : -1;
  SNAKE_MAP = Object.fromEntries(SNAKES.map(s => [s.start, s]));

  const th = THEMES[currentThemeId] || THEMES.balap;
  buildBoard(th);
  buildSnakes(th);

  // Efek muncul di posisi baru
  sfx.playStartled();
  spawnBurstParticles(newHeadPos, 'snake', 26);
  spawnShockwaveRing(newHeadPos, isBoss ? 0xef4444 : 0xc084fc, 3.0, 0.58);

  showActionBanner(
    isBoss ? `👑🐍 ULAR BOS BERPINDAH!` : `🐍 ULAR MERAYAP PINDAH!`,
    `Putaran baru: Kotak ${oldStart} → kini mengintai di Kotak ${newStart}! 👀`,
    isBoss ? 'from-red-600 via-rose-600 to-purple-700' : 'from-purple-600 via-fuchsia-500 to-rose-500'
  );
  updateHUD(`🐍 Ular pindah ke Kotak ${newStart}!`);
  if (autoCamera) focusCameraOn(newHeadPos, new THREE.Vector3(0, 9.2, 10.5));
  await sleep(1150);
}

// Kaitkan generator ke applyTheme & applyLevel milik world.js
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
    : '🎢 Mode Petualangan 3D aktif (Mega Tangga + Kotak Turbo)!'
  );
}

// =========================================================================
// KATEGORI KARAKTER, PREVIEW 3D & MODE INTIP ARENA
// =========================================================================
const CHAR_CATEGORIES = [
  { id: 'spongebob', label: '🧽 SpongeBob', start: 35, end: 39 },
  { id: 'naruto', label: '🍥 Naruto', start: 30, end: 34 },
  { id: 'avengers', label: '🛡️ Avengers', start: 25, end: 29 },
  { id: 'pokemon', label: '⚡ Pokémon', start: 20, end: 24 },
  { id: 'gugu', label: '🐧 GuGu', start: 15, end: 19 },
  { id: 'dragon', label: '🐉 Naga', start: 10, end: 14 },
  { id: 'car', label: '🏎️ Mobil', start: 0, end: 4 },
  { id: 'animal', label: '🐾 Hewan', start: 5, end: 9 }
];

function getCharSkillDesc(char) {
  if (char.isSpongebob) {
    if (char.id === 'spongebob') return '🧽 Jalan: Lompat Gelembung • Duel: BADAI GELEMBUNG!';
    if (char.id === 'patrick') return '⭐ Jalan: Lompat Bintang • Duel: HANTAMAN BINTANG!';
    if (char.id === 'squidward') return '🐙 Jalan: Langkah Santai • Duel: GELOMBANG KLARINET!';
    if (char.id === 'mrkrabs') return '🦀 Jalan: Langkah Cepat • Duel: CAPIT RAKSASA!';
    return '🐿️ Jalan: Lompat Astronot • Duel: TENDANGAN KARATE!';
  }
  if (char.isNaruto) {
    if (char.id === 'naruto') return '🍥 Jalan: Lari Ninja • Duel: RASENGAN / Kurama!';
    if (char.id === 'sasuke') return '⚡ Jalan: Lari Cepat (Evolusi Terbang!) • Duel: CHIDORI!';
    if (char.id === 'sakura') return '🌸 Jalan: Lompat Ninja • Duel: SHANNARO SMASH!';
    if (char.id === 'kakashi') return '🥷 Jalan: Kilat Jonin • Duel: RAIKIRI PETIR!';
    return '🔮 Jalan: Langkah Lembut • Duel: TINJU SINGA KEMBAR!';
  }
  if (char.isAvenger) {
    if (char.id === 'ironman') return '🚀 Jalan: Terbang Jet • Duel: Laser Unibeam!';
    if (char.id === 'thor') return '⚡ Jalan: Terbang Mjolnir • Duel: Petir Langit!';
    if (char.id === 'spiderman') return '🕷️ Jalan: Salto Akrobatik • Duel: Kurungan Jaring!';
    if (char.id === 'hulk') return '💥 Jalan & Duel: HULK SMASH Getar Tanah!';
    return '🛡️ Jalan: Lompat Heroik • Duel: Perisai Bumerang!';
  }
  if (char.isCar) return '🏎️ Jalan: Ngebut NOS • Duel: Turbo Drift NOS!';
  if (char.isDragon) return '🐉 Jalan: Terbang Sayap • Duel: Semburan Api Naga!';
  if (char.isGugu) return '🏂 Jalan: Snowboard • Duel: Bola Salju Pembeku!';
  if (char.isPokemon) {
    if (char.id === 'charmander') return '🔥 Jalan: Lompat Api • Duel: Semburan Api!';
    if (char.id === 'pikachu') return '⚡ Jalan: Lompat Petir • Duel: Sengatan Petir!';
    if (char.id === 'squirtle') return '💧 Jalan: Lompat Air • Duel: Meriam Air!';
    if (char.id === 'bulbasaur') return '🌿 Jalan: Lompat Daun • Duel: Badai Daun Tajam!';
    return '✨ Jalan: Lompat Cahaya • Duel: Hujan Bintang!';
  }
  return '🐾 Jalan: Lompat Ceria • Duel: Terjangan Bintang!';
}

let isCharPickerOpen = false, pickerPlayerIdx = 0, pickerCharIdx = 25, previewEvolved = false;
let previewScene = null, previewCamera = null, previewRenderer = null, previewMesh = null;
let isPeekingArena = false;
let duelEffectsGroup = new THREE.Group();
let finishOrder = [];
let floatingEmotes = [];
let botTurnTimer = null;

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
  const char = CHARACTERS[pickerCharIdx];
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

  const activeCat = CHAR_CATEGORIES.find(c => pickerCharIdx >= c.start && pickerCharIdx <= c.end) || CHAR_CATEGORIES[0];
  const catBox = document.getElementById('picker-cat-tabs');
  catBox.innerHTML = '';
  CHAR_CATEGORIES.forEach(cat => {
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
  for (let i = activeCat.start; i <= activeCat.end; i++) {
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
  document.getElementById('peek-arena-name').textContent = `${th.icon} ${th.name} • ${modeTxt} (${idx}/${THEME_ORDER.length})`;
  document.getElementById('peek-arena-desc').textContent = th.desc;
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
  const names = setupPlayersConfig.slice(0, setupPlayerCount).map((cfg, i) => {
    const c = CHARACTERS[cfg.charIndex];
    return `${c.emoji} ${(cfg.name || '').trim() || ('Pemain ' + (i + 1))}`;
  }).join(' • ');
  document.getElementById('setup-summary-box').innerHTML = `
    <div class="text-sky-700 font-black uppercase text-[11px]">📋 Ringkasan Permainan:</div>
    <div>🗺️ Mode Papan: <span class="text-indigo-950">${modeLabel}</span></div>
    <div>🎯 Level: <span class="text-indigo-950">${lv.icon} Lv.${lv.num} ${lv.name} (${lv.desc})</span></div>
    <div>🌍 Arena: <span class="text-indigo-950">${th.icon} ${th.name}</span></div>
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
  banner.className = `fixed top-14 sm:top-16 left-1/2 z-30 pointer-events-none px-4 py-1.5 sm:px-5 sm:py-2 rounded-full border-2 border-white shadow-xl text-center max-w-[88vw] banner-pop bg-gradient-to-r ${gradientClass}`;
  document.getElementById('action-banner-text').textContent = title;
  document.getElementById('action-banner-sub').textContent = sub;
  clearTimeout(banner._timer); banner._timer = setTimeout(() => banner.classList.add('hidden'), 2800);
}

function focusCameraOn(targetVec, offset = new THREE.Vector3(0, 7.5, 8.5)) {
  if (!autoCamera) return;
  isChaseCam = false; targetFov = 45;
  controlsTargetPos.copy(targetVec); cameraTargetPos.copy(targetVec).add(offset); isCameraLerping = true;
}

function updateChaseCamera(player, forwardDir, extraFov = 0) {
  if (!autoCamera) return;
  isChaseCam = true; isCameraLerping = true;
  let dist = 4.1, height = 2.1, lookAhead = 4.0, lookY = 0.65, fov = 52;
  if (player.char.isCar) { dist = 3.2; height = 1.35; lookAhead = 5.2; lookY = 0.45; fov = 60; }
  else if (player.char.isDragon || player.char.id === 'ironman' || player.char.id === 'thor' || (player.char.id === 'charmander' && player.evoLevel > 0)) {
    dist = 4.4; height = 2.35; lookAhead = 5.0; lookY = 0.95; fov = 56;
  } else if (player.char.isGugu) { dist = 3.7; height = 1.75; lookAhead = 4.4; lookY = 0.65; fov = 54; }
  else if (player.char.isAvenger) { dist = 3.9; height = 1.95; lookAhead = 4.4; lookY = 0.85; fov = 55; }

  if (currentThemeId === 'balap' || currentThemeId === 'kota') { height -= 0.15; fov += 3; }
  else if (['naga', 'angkasa', 'laut', 'purba'].includes(currentThemeId)) { dist += 0.4; fov += 2; }

  targetFov = fov + extraFov;
  const pos = player.mesh.position, fwd = forwardDir.clone().normalize();
  cameraTargetPos.set(pos.x - fwd.x * dist, Math.max(pos.y + 1.0, pos.y + height), pos.z - fwd.z * dist);
  controlsTargetPos.set(pos.x + fwd.x * lookAhead, pos.y + lookY, pos.z + fwd.z * lookAhead);
}

function resetCameraView() {
  const isPortrait = window.innerHeight > window.innerWidth;
  isChaseCam = false; targetFov = 45;
  controlsTargetPos.set(0, 0.4, 0);
  cameraTargetPos.set(0, isPortrait ? 23.0 : 17.8, isPortrait ? 25.0 : 19.2);
  isCameraLerping = true;
}

function applyCharacterPreset(startOffset) {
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
    tagBox.innerHTML = (curTh.tags || []).map(tg => `<span class="bg-slate-950/35 backdrop-blur-sm border border-white/30 text-[11px] font-bold px-2.5 py-0.5 rounded-full text-white">${tg}</span>`).join('');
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
    const btn = document.createElement('button'); btn.type = 'button';
    btn.className = `card-scrim btn-juicy relative p-3 rounded-2xl bg-gradient-to-br ${th.cardBg} border-2 text-left flex flex-col gap-1 ${
      active ? 'border-amber-300 ring-2 ring-amber-400 shadow-lg scale-[1.02]' : 'border-white/70 opacity-95 hover:opacity-100'
    }`;
    btn.innerHTML = `
      ${active ? '<span class="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center text-[11px] font-black shadow">✓</span>' : ''}
      ${!active && th.isNew ? '<span class="absolute top-1.5 right-1.5 bg-amber-300 text-slate-950 text-[10px] font-extrabold px-1.5 py-0.5 rounded-full shadow">BARU</span>' : ''}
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
    const cfg = setupPlayersConfig[i], char = CHARACTERS[cfg.charIndex];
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
// FIX TOTAL MODE 1 DADU DI KOTAK 91–100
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
    }, 950);
  }
}

function startGame(mabarData = null) {
  sfx.playClick();
  isPeekingArena = false;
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
    const cfg = setupPlayersConfig[i], charData = CHARACTERS[cfg.charIndex];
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
// DUEL SALIP 3D! EFEK BERTEMPUR SESUAI JURUS KHAS 40 KARAKTER
// =========================================================================
function getDuelProfile(char) {
  if (char.id === 'spongebob') return { type: 'water', name: 'BADAI GELEMBUNG!! 🫧', color: 0x38bdf8, grad: 'from-yellow-400 via-cyan-400 to-sky-500', shake: 0.24 };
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

function createLightningBoltMesh(topPos, botPos, colorHex) {
  const g = new THREE.Group(), pts = [];
  for (let i = 0; i <= 7; i++) {
    const p = new THREE.Vector3().lerpVectors(topPos, botPos, i / 7);
    if (i > 0 && i < 7) { p.x += (Math.random() - 0.5) * 0.72; p.z += (Math.random() - 0.5) * 0.72; }
    pts.push(p);
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  g.add(
    new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.085, 8, false), new THREE.MeshBasicMaterial({ color: colorHex })),
    new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.04, 6, false), new THREE.MeshBasicMaterial({ color: 0xffffff }))
  );
  return g;
}

function animateOvertakeDuel(attacker, victim) {
  return new Promise(resolve => {
    try {
      clearGroup(duelEffectsGroup);
      const prof = getDuelProfile(attacker.char);
      const attBase = attacker.mesh.position.clone(), vicBase = victim.mesh.position.clone();
      const attScale = attacker.evoLevel >= 2 ? 1.24 : (attacker.evoLevel === 1 ? 1.15 : 1.0);
      const vicScale = victim.evoLevel >= 2 ? 1.24 : (victim.evoLevel === 1 ? 1.15 : 1.0);

      const dir = new THREE.Vector3().subVectors(vicBase, attBase); dir.y = 0;
      const dist = Math.max(1.2, dir.length());
      if (dir.lengthSq() < 0.001) dir.set(0, 0, 1); else dir.normalize();
      const attYaw = Math.atan2(dir.x, dir.z), vicYaw = Math.atan2(-dir.x, -dir.z);
      const right = new THREE.Vector3(-dir.z, 0, dir.x);
      const midPt = new THREE.Vector3().addVectors(attBase, vicBase).multiplyScalar(0.5);

      attacker.mesh.rotation.order = 'YXZ'; victim.mesh.rotation.order = 'YXZ';
      attacker.mesh.rotation.set(0, attYaw, 0); victim.mesh.rotation.set(0, vicYaw, 0);

      showActionBanner(`⚔️ DUEL SALIP! ${attacker.name} vs ${victim.name}!`, `Bersiap adu jurus! 🔥`, prof.grad);
      updateHUD(`⚔️ Duel: ${attacker.name} vs ${victim.name}!`);

      const up = new THREE.Vector3(0, 1, 0);
      let weaponObj = null, iceCube = null, webCage = null, boltMesh = null;
      const attChest = attBase.clone().add(new THREE.Vector3(0, 0.80, 0));
      const vicChest = vicBase.clone().add(new THREE.Vector3(0, 0.78, 0));

      const chargeAura = new THREE.Mesh(
        new THREE.TorusGeometry(0.68, 0.055, 10, 28),
        new THREE.MeshBasicMaterial({ color: prof.color, transparent: true, opacity: 0.9 })
      );
      chargeAura.rotation.x = Math.PI / 2;
      chargeAura.position.copy(attBase).add(new THREE.Vector3(0, 0.25, 0));
      chargeAura.visible = false;
      duelEffectsGroup.add(chargeAura);

      if (prof.type === 'rasengan') {
        const orbG = new THREE.Group();
        orbG.add(
          new THREE.Mesh(new THREE.SphereGeometry(0.30, 18, 18), new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85 })),
          new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 14), new THREE.MeshBasicMaterial({ color: 0xffffff })),
          new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.035, 8, 20), new THREE.MeshBasicMaterial({ color: 0xbae6fd }))
        );
        orbG.position.copy(attChest); orbG.visible = false;
        duelEffectsGroup.add(orbG); weaponObj = orbG;
      } else if (prof.type === 'beam' || prof.type === 'water') {
        const isWater = prof.type === 'water', beamG = new THREE.Group();
        beamG.add(
          new THREE.Mesh(new THREE.CylinderGeometry(isWater ? 0.19 : 0.16, isWater ? 0.14 : 0.12, dist, 14), new THREE.MeshBasicMaterial({ color: prof.color, transparent: true, opacity: 0.88 })),
          new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.05, dist, 10), new THREE.MeshBasicMaterial({ color: 0xffffff }))
        );
        const span = new THREE.Vector3().subVectors(vicChest, attChest);
        beamG.position.copy(attChest).addScaledVector(span, 0.5);
        beamG.quaternion.setFromUnitVectors(up, span.clone().normalize());
        beamG.visible = false; duelEffectsGroup.add(beamG); weaponObj = beamG;
      } else if (prof.type === 'shield') {
        const topMat = typeof createCapShieldTexture === 'function'
          ? new THREE.MeshStandardMaterial({ map: createCapShieldTexture(), metalness: 0.5, roughness: 0.22 })
          : new THREE.MeshStandardMaterial({ color: 0x1d4ed8, metalness: 0.5 });
        const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.40, 0.40, 0.06, 28), [
          new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.6 }), topMat, new THREE.MeshStandardMaterial({ color: 0x94a3b8 })
        ]);
        shield.position.copy(attChest); shield.visible = false; duelEffectsGroup.add(shield); weaponObj = shield;
      } else if (prof.type === 'web') {
        const webG = new THREE.Group(), lineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
        for (let i = 0; i < 4; i++) {
          const r = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.028, 8, 20), lineMat);
          r.rotation.set(i * 0.75, i * 0.9, 0); webG.add(r);
        }
        webG.position.copy(vicChest); webG.visible = false; duelEffectsGroup.add(webG); webCage = webG;
        const strand = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, dist, 8), lineMat);
        const span = new THREE.Vector3().subVectors(vicChest, attChest);
        strand.position.copy(attChest).addScaledVector(span, 0.5);
        strand.quaternion.setFromUnitVectors(up, span.clone().normalize());
        strand.visible = false; duelEffectsGroup.add(strand); weaponObj = strand;
      } else if (prof.type === 'ice') {
        const ball = new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 16), new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.2 }));
        ball.position.copy(attChest); ball.visible = false; duelEffectsGroup.add(ball); weaponObj = ball;
        const cube = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.4, 1.0), new THREE.MeshStandardMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.60, roughness: 0.1 }));
        cube.position.copy(vicBase).add(new THREE.Vector3(0, 0.72, 0)); cube.visible = false; duelEffectsGroup.add(cube); iceCube = cube;
      } else if (prof.type === 'leaf' || prof.type === 'stars') {
        const swarm = new THREE.Group(), isLeaf = prof.type === 'leaf', mat = new THREE.MeshBasicMaterial({ color: isLeaf ? 0x22c55e : 0xfacc15 });
        for (let i = 0; i < 6; i++) {
          const piece = new THREE.Mesh(isLeaf ? new THREE.SphereGeometry(0.14, 8, 8) : new THREE.OctahedronGeometry(0.14, 0), mat);
          if (isLeaf) piece.scale.set(1.5, 0.25, 0.7);
          const a = (i / 6) * Math.PI * 2;
          piece.position.set(Math.cos(a) * 0.48, (i % 2 - 0.5) * 0.28, Math.sin(a) * 0.48);
          swarm.add(piece);
        }
        swarm.position.copy(attChest); swarm.visible = false; duelEffectsGroup.add(swarm); weaponObj = swarm;
      }

      const dizzyRing = victim.mesh.userData.dizzyRing;
      const duration = 3250;
      let startTime = null, clashDone = false, chargeDone = false, hitDone = false, lastFx = 0;

      function step(now) {
        if (startTime === null) startTime = now;
        const t = Math.max(0, Math.min(1, (now - startTime) / duration));

        if (autoCamera) {
          const sweepA = -0.35 + t * 0.95;
          const camOff = right.clone().multiplyScalar(Math.cos(sweepA) * 5.4)
            .addScaledVector(dir, Math.sin(sweepA) * 2.8 - 1.2)
            .add(new THREE.Vector3(0, 3.8 - t * 0.5, 0));
          focusCameraOn(midPt.clone().add(new THREE.Vector3(0, 0.75, 0)), camOff);
        }

        if (t < 0.22) {
          const p = t / 0.22;
          const stepBack = Math.sin(p * Math.PI * 0.5) * 0.42;
          attacker.mesh.position.copy(attBase).addScaledVector(dir, -stepBack);
          victim.mesh.position.copy(vicBase).addScaledVector(dir, stepBack * 0.6);
          attacker.mesh.scale.set(attScale * (1 + p * 0.06), attScale * (1 - p * 0.08), attScale * (1 + p * 0.06));
        } else if (t < 0.48) {
          const p = (t - 0.22) / 0.26;
          const lunge = Math.sin(p * Math.PI);
          attacker.mesh.position.lerpVectors(attBase, midPt.clone().addScaledVector(dir, -0.35), lunge);
          attacker.mesh.position.y = THREE.MathUtils.lerp(attBase.y, midPt.y, lunge) + lunge * 0.55;
          victim.mesh.position.lerpVectors(vicBase, midPt.clone().addScaledVector(dir, 0.35), lunge);
          victim.mesh.position.y = THREE.MathUtils.lerp(vicBase.y, midPt.y, lunge) + lunge * 0.55;
          attacker.mesh.scale.setScalar(attScale);

          if (p >= 0.48 && !clashDone) {
            clashDone = true;
            if (sfx.playClash) sfx.playClash(); else sfx.playShockwave();
            screenShake = Math.max(screenShake, 0.22);
            spawnShockwaveRing(midPt, 0xfef08a, 2.2, 0.38);
            spawnBurstParticles(midPt, 'ladder', 16);
          }
        } else if (t < 0.72) {
          const p = (t - 0.48) / 0.24;
          if (!chargeDone) {
            chargeDone = true;
            showActionBanner(`⚡ ${attacker.name}: ${prof.name}`, `Jurus pamungkas dilepaskan! 💥`, prof.grad);
            if (prof.type === 'rasengan' && sfx.playRasengan) sfx.playRasengan();
            else if (prof.type === 'beam') sfx.playRepulsor();
            else if (prof.type === 'web') sfx.playWebZip();
            else if (prof.type === 'nos') sfx.playCarNos();
            else sfx.playChargeUp();
          }
          chargeAura.visible = true;
          chargeAura.rotation.z += 0.35;
          chargeAura.scale.setScalar(0.75 + Math.sin(p * Math.PI * 3) * 0.25);

          attacker.mesh.position.set(attBase.x, attBase.y + Math.sin(p * Math.PI) * 0.55, attBase.z);
          victim.mesh.position.copy(vicBase);
          victim.mesh.rotation.z = Math.sin(p * Math.PI * 8) * 0.10;

          if (prof.type === 'rasengan' && weaponObj) {
            weaponObj.visible = true;
            weaponObj.position.copy(attChest).addScaledVector(dir, 0.38);
            weaponObj.scale.setScalar(0.35 + p * 0.95);
            weaponObj.rotation.y += 0.5; weaponObj.rotation.x += 0.3;
          } else if (prof.type === 'nos') {
            attacker.mesh.rotation.y = attYaw + p * Math.PI * 4;
            if (now - lastFx > 35) { lastFx = now; spawnMoveTrail(attBase.clone().add(new THREE.Vector3(0, 0.28, 0)), dir, 'nos'); }
          } else if (prof.type === 'fire' && now - lastFx > 45) {
            lastFx = now; spawnFireBreath(attChest.clone().addScaledVector(dir, 0.35), dir, 1.05, 4);
          }
        } else {
          const p = (t - 0.72) / 0.28;
          chargeAura.visible = false;

          if (prof.type === 'rasengan' && weaponObj) {
            weaponObj.visible = p < 0.65;
            const dash = Math.min(1, p * 2.6);
            attacker.mesh.position.lerpVectors(attBase, vicBase.clone().addScaledVector(dir, -0.55), dash < 1 ? dash : 1 - (p - 0.38));
            weaponObj.position.lerpVectors(attChest, vicChest, dash);
            weaponObj.rotation.y += 0.6;
          } else if ((prof.type === 'shield' || prof.type === 'ice' || prof.type === 'leaf' || prof.type === 'stars') && weaponObj) {
            weaponObj.visible = p < 0.85;
            if (p < 0.35) weaponObj.position.lerpVectors(attChest, vicChest, p / 0.35);
            else if (prof.type === 'shield') {
              weaponObj.position.lerpVectors(vicChest, attChest, (p - 0.35) / 0.65);
              weaponObj.position.addScaledVector(right, Math.sin(((p - 0.35) / 0.65) * Math.PI) * 0.9);
            }
            weaponObj.rotation.y += 0.55;
          } else if ((prof.type === 'beam' || prof.type === 'water' || prof.type === 'web') && weaponObj) {
            weaponObj.visible = p < 0.65;
          } else if (prof.type === 'smash') {
            const sm = Math.min(1, p * 2.8);
            attacker.mesh.position.lerpVectors(attBase, vicBase.clone().addScaledVector(dir, -0.65), sm < 1 ? sm : Math.max(0, 1 - (p - 0.36) * 1.6));
            attacker.mesh.position.y = Math.max(attBase.y, vicBase.y) + Math.sin(sm * Math.PI) * 1.9;
          }

          if (p >= 0.22 && !hitDone) {
            hitDone = true;
            if (dizzyRing) dizzyRing.visible = true;
            screenShake = Math.max(screenShake, prof.shake);
            if (prof.type === 'lightning') {
              sfx.playThunder();
              boltMesh = createLightningBoltMesh(vicBase.clone().add(new THREE.Vector3(0, 7.8, 0)), vicChest, prof.color);
              duelEffectsGroup.add(boltMesh);
            } else if (prof.type === 'smash') sfx.playHulkSmash();
            else if (prof.type === 'bonk' || prof.type === 'shield') sfx.playGubrak();
            else sfx.playShockwave();

            if (iceCube) { iceCube.visible = true; if (weaponObj) weaponObj.visible = false; }
            if (webCage) { webCage.visible = true; if (weaponObj) weaponObj.visible = false; }
            spawnShockwaveRing(vicBase, prof.color, 3.6, 0.58);
            spawnShockwaveRing(vicBase, 0xffffff, 2.2, 0.40);
            spawnBurstParticles(vicBase, prof.type === 'smash' ? 'gamma' : (prof.type === 'ice' ? 'dust' : 'ladder'), 30);
          }

          if (boltMesh) boltMesh.visible = p < 0.62 && Math.floor(p * 32) % 2 === 0;
          if (iceCube && iceCube.visible) iceCube.scale.setScalar(p > 0.80 ? Math.max(0.01, (1 - p) * 5) : 1.0);
          if (webCage && webCage.visible) { webCage.rotation.y += 0.16; webCage.scale.setScalar(p > 0.80 ? Math.max(0.01, (1 - p) * 5) : 1.0); }

          if (hitDone) {
            const kp = Math.min(1, (p - 0.22) / 0.78);
            const recoil = Math.sin(kp * Math.PI);
            victim.mesh.position.set(vicBase.x + dir.x * recoil * 0.65, vicBase.y + recoil * 1.15, vicBase.z + dir.z * recoil * 0.65);
            victim.mesh.rotation.y = vicYaw + kp * Math.PI * 5;
            victim.mesh.rotation.z = Math.sin(kp * Math.PI * 6) * 0.42 * (1 - kp);
            if (dizzyRing) dizzyRing.rotation.y += 0.38;
          }
        }

        if (t < 1) requestAnimationFrame(step);
        else {
          clearGroup(duelEffectsGroup);
          attacker.mesh.position.copy(attBase); attacker.mesh.rotation.set(0, attYaw, 0); attacker.mesh.scale.setScalar(attScale);
          victim.mesh.position.copy(vicBase); victim.mesh.rotation.set(0, 0, 0); victim.mesh.scale.setScalar(vicScale);
          if (dizzyRing) dizzyRing.visible = false;
          resolve();
        }
      }
      requestAnimationFrame(step);
    } catch (err) { clearGroup(duelEffectsGroup); resolve(); }
  });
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
      const duration = 2600;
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
// ANIMASI JALAN, EVOLUSI, MEGA TANGGA LANGIT & ULAR BOS
// =========================================================================
function animateHop(player, targetPos, duration = 240, stepIdx = 0, totalSteps = 1) {
  return new Promise(resolve => {
    const startPos = player.mesh.position.clone();
    const dx = targetPos.x - startPos.x, dz = targetPos.z - startPos.z;
    const targetYaw = (Math.abs(dx) > 0.01 || Math.abs(dz) > 0.01) ? Math.atan2(dx, dz) : player.mesh.rotation.y;
    player.mesh.rotation.order = 'YXZ';
    const startYaw = player.mesh.rotation.y;
    const deltaYaw = Math.atan2(Math.sin(targetYaw - startYaw), Math.cos(targetYaw - startYaw));

    const isCar = !!player.char.isCar;
    const isNarutoRunner = !!player.char.isNaruto;
    const isDragonFlyer = !!player.char.isDragon || (player.char.id === 'charmander' && player.evoLevel > 0);
    const isHeroFlyer = player.char.id === 'ironman' || player.char.id === 'thor';
    const isSpidey = player.char.id === 'spiderman';
    const isHulk = player.char.id === 'hulk';
    const isGugu = !!player.char.isGugu;
    const isPokemon = !!player.char.isPokemon;
    const isFirst = stepIdx === 0, isLast = stepIdx === totalSteps - 1;
    const baseScale = player.evoLevel >= 2 ? 1.24 : (player.evoLevel === 1 ? 1.15 : 1.0);

    let actualDuration = 400;
    if (isCar) { if (isFirst || stepIdx % 2 === 0) sfx.playCarNos(); actualDuration = 310; }
    else if (isNarutoRunner) { if (isFirst || stepIdx % 2 === 0) sfx.playSnowSlide(); actualDuration = 310; }
    else if (isDragonFlyer) { if (isFirst || stepIdx % 2 === 0) sfx.playDragonFly(); actualDuration = 390; }
    else if (player.char.id === 'ironman') { if (isFirst || stepIdx % 2 === 0) sfx.playRepulsor(); actualDuration = 340; }
    else if (player.char.id === 'thor') { if (isFirst || stepIdx % 2 === 0) sfx.playThunder(); actualDuration = 360; }
    else if (isSpidey) { sfx.playWebZip(); actualDuration = 370; }
    else if (isHulk) { actualDuration = 420; }
    else if (isGugu) { if (isFirst || stepIdx % 2 === 0) sfx.playSnowSlide(); actualDuration = 350; if (player.mesh.userData.snowboard) player.mesh.userData.snowboard.visible = true; }
    else if (isPokemon) { sfx.playPokemonStep(); actualDuration = 370; }
    else { sfx.playHop(); }

    let startTime = null, lastTrail = 0, smashPlayed = false;

    function step(now) {
      if (startTime === null) startTime = now;
      const t = Math.max(0, Math.min(1, (now - startTime) / actualDuration));

      let moveT = t;
      if (isFirst && isLast) moveT = t < 0.5 ? 2*t*t : 1 - Math.pow(-2*t + 2, 2)/2;
      else if (isFirst) moveT = 1 - Math.cos(t * Math.PI * 0.5);
      else if (isLast) moveT = Math.sin(t * Math.PI * 0.5);

      const curGroundY = THREE.MathUtils.lerp(startPos.y, targetPos.y, moveT);
      const slopePitch = Math.atan2(startPos.y - targetPos.y, Math.hypot(dx, dz) || 1) * 0.7;

      const turnT = Math.min(1, t * 2.8);
      const curYaw = startYaw + deltaYaw * (1 - Math.pow(1 - turnT, 2));
      const forward = new THREE.Vector3(Math.sin(curYaw), 0, Math.cos(curYaw)).normalize();
      const backward = forward.clone().negate();
      const right = new THREE.Vector3(Math.cos(curYaw), 0, -Math.sin(curYaw)).normalize();

      updateChaseCamera(player, forward);

      if (isCar) {
        player.mesh.position.set(THREE.MathUtils.lerp(startPos.x, targetPos.x, moveT), curGroundY, THREE.MathUtils.lerp(startPos.z, targetPos.z, moveT));
        const pitch = slopePitch + (isFirst ? -Math.sin(t * Math.PI) * 0.10 : (isLast ? Math.sin(t * Math.PI) * 0.08 : -0.04));
        player.mesh.rotation.set(pitch, curYaw, 0);
        player.mesh.scale.set(baseScale * 0.96, baseScale * 0.98, baseScale * (isLast ? (1 + (1 - t) * 0.08) : 1.08));
        if (now - lastTrail > 28) { lastTrail = now; spawnMoveTrail(player.mesh.position.clone().add(new THREE.Vector3(0, 0.28, 0)).addScaledVector(backward, 0.52), backward, 'nos'); }
      } else if (isNarutoRunner) {
        const stride = (stepIdx + moveT) * Math.PI * 3.2;
        const runBob = Math.abs(Math.sin(stride)) * 0.13;
        const leanRamp = isFirst ? Math.min(1, t * 2.5) : (isLast ? Math.max(0, 1 - Math.max(0, (t - 0.65) / 0.35)) : 1);
        const bankRoll = THREE.MathUtils.clamp(-deltaYaw * 0.5, -0.28, 0.28) * Math.sin(t * Math.PI);

        player.mesh.position.set(
          THREE.MathUtils.lerp(startPos.x, targetPos.x, moveT),
          curGroundY + runBob * leanRamp,
          THREE.MathUtils.lerp(startPos.z, targetPos.z, moveT)
        );
        player.mesh.rotation.set(0.56 * leanRamp + slopePitch, curYaw, bankRoll);

        const ud = player.mesh.userData;
        if (ud.armL && ud.armR) {
          ud.armL.rotation.set(1.22 * leanRamp, 0, -0.18 * leanRamp);
          ud.armR.rotation.set(1.22 * leanRamp, 0,  0.18 * leanRamp);
        }
        if (ud.legL && ud.legR) {
          ud.legL.rotation.x = (-0.28 + Math.sin(stride) * 0.92) * leanRamp;
          ud.legR.rotation.x = (-0.28 - Math.sin(stride) * 0.92) * leanRamp;
        }
        if (ud.bandTail) {
          ud.bandTail.rotation.x = (0.52 + Math.sin(stride * 2) * 0.18) * leanRamp;
        }

        if (now - lastTrail > 34) {
          lastTrail = now;
          const trailType = player.char.id === 'naruto' ? (player.evoLevel > 0 ? 'kurama' : 'wind')
            : (player.char.id === 'sakura' ? 'sakura' : (player.char.id === 'sasuke' ? 'thunder' : 'wind'));
          spawnMoveTrail(player.mesh.position.clone().add(new THREE.Vector3(0, 0.16, 0)).addScaledVector(backward, 0.38), backward, trailType);
        }
      } else if (isDragonFlyer || isHeroFlyer) {
        const cruiseH = (isFirst && isLast)
          ? Math.sin(t * Math.PI) * 1.65
          : (isFirst ? Math.sin(t * Math.PI * 0.5) * 1.45 : (isLast ? Math.cos(t * Math.PI * 0.5) * 1.45 : 1.45));
        const glideWave = Math.sin((stepIdx + moveT) * Math.PI * 1.5) * 0.18 * (isLast ? (1 - t) : 1);
        const bankRoll = THREE.MathUtils.clamp(-deltaYaw * 0.75, -0.42, 0.42) * Math.sin(t * Math.PI) + Math.sin((stepIdx + moveT) * Math.PI) * 0.10;
        const flyPitch = isHeroFlyer
          ? (isLast ? 0.55 * (1 - t) : 0.58)
          : (isFirst ? -0.15 : (isLast ? 0.10 : 0.20));

        player.mesh.position.set(
          THREE.MathUtils.lerp(startPos.x, targetPos.x, moveT),
          curGroundY + cruiseH + glideWave,
          THREE.MathUtils.lerp(startPos.z, targetPos.z, moveT)
        );
        player.mesh.rotation.set(flyPitch, curYaw, bankRoll);

        if (isFirst && t < 0.08 && now - lastTrail > 80) {
          spawnShockwaveRing(startPos, isHeroFlyer ? 0x38bdf8 : 0xfacc15, 1.9, 0.36);
        }
        if (now - lastTrail > 28) {
          lastTrail = now;
          if (player.char.id === 'ironman') {
            [-0.14, 0.14].forEach(ox => {
              const bootPos = player.mesh.position.clone().addScaledVector(right, ox).addScaledVector(backward, 0.45).add(new THREE.Vector3(0, 0.12, 0));
              spawnMoveTrail(bootPos, backward, 'repulsor');
            });
          } else if (player.char.id === 'thor') {
            spawnMoveTrail(player.mesh.position.clone().addScaledVector(backward, 0.35).add(new THREE.Vector3(0, 0.35, 0)), backward, 'thunder');
          } else if (player.char.id === 'sasuke') {
            spawnMoveTrail(player.mesh.position.clone().add(new THREE.Vector3(0, 0.55, 0)), backward, 'snake');
          } else {
            spawnMoveTrail(player.mesh.position.clone().addScaledVector(backward, 0.45).add(new THREE.Vector3(0, 0.45, 0)), backward, 'wind');
            if (Math.random() < 0.45) {
              spawnFireBreath(player.mesh.position.clone().add(new THREE.Vector3(0, 0.85, 0)).addScaledVector(forward, 0.55), forward, 0.65, 2);
            }
          }
        }
      } else if (isSpidey) {
        const jumpArc = Math.sin(t * Math.PI);
        player.mesh.position.lerpVectors(startPos, targetPos, t);
        player.mesh.position.y = THREE.MathUtils.lerp(startPos.y, targetPos.y, t) + jumpArc * 1.35;
        player.mesh.rotation.set(t * Math.PI * 2, curYaw, 0);
        if (now - lastTrail > 40) { lastTrail = now; spawnMoveTrail(player.mesh.position.clone().add(new THREE.Vector3(0, 0.5, 0)), backward, 'web'); }
      } else if (isHulk) {
        const jumpArc = Math.sin(t * Math.PI);
        player.mesh.position.lerpVectors(startPos, targetPos, t);
        player.mesh.position.y = THREE.MathUtils.lerp(startPos.y, targetPos.y, t) + jumpArc * 1.25;
        player.mesh.rotation.set(jumpArc * 0.18, curYaw, 0);
        if (t > 0.88 && !smashPlayed) {
          smashPlayed = true; sfx.playHulkSmash(); screenShake = Math.max(screenShake, 0.18);
          spawnShockwaveRing(targetPos, 0x4ade80, 1.8, 0.35); spawnBurstParticles(targetPos, 'gamma', 8);
        }
      } else if (isGugu) {
        const phase = (stepIdx + moveT) * Math.PI, carve = Math.sin(phase);
        const lift = (isFirst && isLast) ? Math.sin(t * Math.PI) * 0.08 : (isFirst ? Math.min(1, t * 3) * 0.08 : (isLast ? Math.max(0, (1 - t) * 3) * 0.08 : 0.08));
        player.mesh.position.set(THREE.MathUtils.lerp(startPos.x, targetPos.x, moveT) + right.x * carve * 0.16, curGroundY + lift, THREE.MathUtils.lerp(startPos.z, targetPos.z, moveT) + right.z * carve * 0.16);
        player.mesh.rotation.set(0.06 + slopePitch, curYaw + carve * 0.22, -carve * 0.24);
        if (now - lastTrail > 35) { lastTrail = now; spawnMoveTrail(player.mesh.position.clone().add(new THREE.Vector3(0, 0.14, 0)).addScaledVector(backward, 0.45), backward, 'snow'); }
      } else {
        const jumpArc = Math.sin(t * Math.PI);
        player.mesh.position.lerpVectors(startPos, targetPos, t);
        player.mesh.position.y = THREE.MathUtils.lerp(startPos.y, targetPos.y, t) + jumpArc * 0.95;
        player.mesh.rotation.set(0, curYaw, 0);
        const sy = 1 + jumpArc * 0.22 - (t > 0.85 ? (t - 0.85) * 1.1 : 0);
        const sxz = 1 / Math.sqrt(Math.max(0.75, sy));
        player.mesh.scale.set(baseScale * sxz, baseScale * sy, baseScale * sxz);
        if (isPokemon && now - lastTrail > 45) { lastTrail = now; spawnMoveTrail(player.mesh.position.clone().add(new THREE.Vector3(0, 0.35, 0)), backward, player.char.element || 'star'); }
        else if (player.char.isSpongebob && now - lastTrail > 45) { lastTrail = now; spawnMoveTrail(player.mesh.position.clone().add(new THREE.Vector3(0, 0.45, 0)), backward, 'bubble'); }
      }

      if (t < 1) requestAnimationFrame(step);
      else {
        player.mesh.position.x = targetPos.x; player.mesh.position.z = targetPos.z;
        if (isLast || (!isCar && !isNarutoRunner && !isDragonFlyer && !isHeroFlyer && !isGugu)) {
          player.mesh.position.y = targetPos.y; player.mesh.rotation.set(0, targetYaw, 0); player.mesh.scale.setScalar(baseScale);
          if (isGugu && player.mesh.userData.snowboard) player.mesh.userData.snowboard.visible = false;
          const ud = player.mesh.userData;
          if (isNarutoRunner) {
            if (ud.armL) ud.armL.rotation.set(0, 0, 0);
            if (ud.armR) ud.armR.rotation.set(0, 0, 0);
            if (ud.legL) ud.legL.rotation.set(0, 0, 0);
            if (ud.legR) ud.legR.rotation.set(0, 0, 0);
            if (ud.bandTail) ud.bandTail.rotation.set(0, 0, 0);
          }
        }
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

    const isCar = !!player.char.isCar;
    const isNarutoRunner = !!player.char.isNaruto;
    const isDragonFlyer = !!player.char.isDragon || (player.char.id === 'charmander' && player.evoLevel > 0);
    const isHeroFlyer = player.char.id === 'ironman' || player.char.id === 'thor';
    const isSpidey = player.char.id === 'spiderman';
    const isHulk = player.char.id === 'hulk';
    const isGugu = !!player.char.isGugu;
    const isPokemon = !!player.char.isPokemon;
    const baseScale = player.evoLevel >= 2 ? 1.24 : (player.evoLevel === 1 ? 1.15 : 1.0);

    let msPerTile = 470;
    if (isCar) msPerTile = 430;
    else if (isNarutoRunner) msPerTile = 440;
    else if (isHeroFlyer) msPerTile = 460;
    else if (isDragonFlyer) msPerTile = 490;
    else if (isGugu) msPerTile = 450;
    else if (isHulk) msPerTile = 540;

    const totalDuration = Math.max(360, totalSteps * msPerTile);
    if (isGugu && player.mesh.userData.snowboard) player.mesh.userData.snowboard.visible = true;

    player.mesh.rotation.order = 'YXZ';
    let curYaw = player.mesh.rotation.y;
    let startTime = null, lastTrail = 0, lastSoundStep = -1, lastHulkStep = -1;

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

      const stepProgress = moveT * totalSteps;
      const curStepIdx = Math.min(totalSteps - 1, Math.floor(stepProgress));
      const localStepT = stepProgress - curStepIdx;

      if (curStepIdx !== lastSoundStep) {
        lastSoundStep = curStepIdx;
        playStepAudio(curStepIdx);
      }

      const desiredYaw = Math.atan2(tan.x, tan.z);
      const deltaYaw = Math.atan2(Math.sin(desiredYaw - curYaw), Math.cos(desiredYaw - curYaw));
      curYaw += deltaYaw * 0.22;

      const slopePitch = Math.atan2(-tan.y, Math.hypot(tan.x, tan.z) || 1) * 0.65;
      const forward = new THREE.Vector3(Math.sin(curYaw), 0, Math.cos(curYaw)).normalize();
      const backward = forward.clone().negate();
      const right = new THREE.Vector3(Math.cos(curYaw), 0, -Math.sin(curYaw)).normalize();
      const bankRoll = THREE.MathUtils.clamp(-deltaYaw * 2.2, -0.36, 0.36);

      const rampIn = Math.min(1, t * 4.5);
      const rampOut = Math.min(1, (1 - t) * 4.5);
      const env = Math.min(rampIn, rampOut);

      updateChaseCamera(player, forward);
      const ud = player.mesh.userData;

      if (isCar) {
        player.mesh.position.copy(pt);
        player.mesh.rotation.set(slopePitch - env * 0.04, curYaw, bankRoll * 0.6);
        player.mesh.scale.set(baseScale * 0.97, baseScale * 0.99, baseScale * (1 + env * 0.07));
        if (ud.wheels) ud.wheels.forEach(w => { w.rotation.x += 0.42; });
        if (now - lastTrail > 28) {
          lastTrail = now;
          spawnMoveTrail(player.mesh.position.clone().add(new THREE.Vector3(0, 0.24, 0)).addScaledVector(backward, 0.52), backward, 'nos');
        }
      } else if (isNarutoRunner) {
        const stride = stepProgress * Math.PI * 2.8;
        const runBob = Math.abs(Math.sin(stride)) * 0.13 * env;
        player.mesh.position.set(pt.x, pt.y + runBob, pt.z);
        player.mesh.rotation.set(0.56 * env + slopePitch, curYaw, bankRoll);
        if (ud.armL && ud.armR) {
          ud.armL.rotation.set(1.22 * env, 0, -0.18 * env);
          ud.armR.rotation.set(1.22 * env, 0,  0.18 * env);
        }
        if (ud.legL && ud.legR) {
          ud.legL.rotation.x = (-0.25 + Math.sin(stride) * 0.95) * env;
          ud.legR.rotation.x = (-0.25 - Math.sin(stride) * 0.95) * env;
        }
        if (ud.bandTail) ud.bandTail.rotation.x = (0.52 + Math.sin(stride * 2) * 0.18) * env;
        if (now - lastTrail > 34) {
          lastTrail = now;
          const trailType = player.char.id === 'naruto' ? (player.evoLevel > 0 ? 'kurama' : 'wind')
            : (player.char.id === 'sakura' ? 'sakura' : (player.char.id === 'sasuke' ? 'thunder' : 'wind'));
          spawnMoveTrail(player.mesh.position.clone().add(new THREE.Vector3(0, 0.14, 0)).addScaledVector(backward, 0.38), backward, trailType);
        }
      } else if (isDragonFlyer || isHeroFlyer) {
        const flyH = Math.sin(Math.min(1, t) * Math.PI) > 0 ? (1.48 * env + Math.sin(stepProgress * Math.PI * 1.4) * 0.16 * env) : 0;
        const flyPitch = isHeroFlyer ? (0.55 * env) : (0.18 * env);
        player.mesh.position.set(pt.x, pt.y + flyH, pt.z);
        player.mesh.rotation.set(flyPitch + slopePitch * 0.4, curYaw, bankRoll * 1.15);
        if (ud.legL && ud.legR) { ud.legL.rotation.x = 0.25 * env; ud.legR.rotation.x = 0.15 * env; }
        if (t < 0.05 && now - lastTrail > 80) spawnShockwaveRing(startPos, isHeroFlyer ? 0x38bdf8 : 0xfacc15, 1.9, 0.36);
        if (now - lastTrail > 28) {
          lastTrail = now;
          if (player.char.id === 'ironman') {
            [-0.14, 0.14].forEach(ox => {
              const bootPos = player.mesh.position.clone().addScaledVector(right, ox).addScaledVector(backward, 0.45).add(new THREE.Vector3(0, 0.12, 0));
              spawnMoveTrail(bootPos, backward, 'repulsor');
            });
          } else if (player.char.id === 'thor') {
            spawnMoveTrail(player.mesh.position.clone().addScaledVector(backward, 0.35).add(new THREE.Vector3(0, 0.35, 0)), backward, 'thunder');
          } else {
            spawnMoveTrail(player.mesh.position.clone().addScaledVector(backward, 0.45).add(new THREE.Vector3(0, 0.45, 0)), backward, 'wind');
            if (Math.random() < 0.42) spawnFireBreath(player.mesh.position.clone().add(new THREE.Vector3(0, 0.85, 0)).addScaledVector(forward, 0.55), forward, 0.65, 2);
          }
        }
      } else if (isSpidey) {
        const jumpArc = Math.sin(localStepT * Math.PI);
        player.mesh.position.set(pt.x, pt.y + jumpArc * 1.25, pt.z);
        player.mesh.rotation.set(localStepT * Math.PI * 2, curYaw, bankRoll * 0.5);
        if (now - lastTrail > 40) { lastTrail = now; spawnMoveTrail(player.mesh.position.clone().add(new THREE.Vector3(0, 0.5, 0)), backward, 'web'); }
      } else if (isHulk) {
        const jumpArc = Math.sin(localStepT * Math.PI);
        player.mesh.position.set(pt.x, pt.y + jumpArc * 1.18, pt.z);
        player.mesh.rotation.set(jumpArc * 0.18, curYaw, bankRoll * 0.4);
        if (ud.legL && ud.legR) { ud.legL.rotation.x = Math.sin(stepProgress * Math.PI * 2) * 0.65; ud.legR.rotation.x = -Math.sin(stepProgress * Math.PI * 2) * 0.65; }
        if (localStepT > 0.86 && curStepIdx !== lastHulkStep) {
          lastHulkStep = curStepIdx;
          sfx.playHulkSmash(); screenShake = Math.max(screenShake, 0.16);
          spawnShockwaveRing(pt, 0x4ade80, 1.7, 0.32); spawnBurstParticles(pt, 'gamma', 7);
        }
      } else if (isGugu) {
        const carve = Math.sin(stepProgress * Math.PI);
        player.mesh.position.set(pt.x + right.x * carve * 0.15 * env, pt.y + 0.06 * env, pt.z + right.z * carve * 0.15 * env);
        player.mesh.rotation.set(0.06 + slopePitch, curYaw + carve * 0.22 * env, -carve * 0.24 * env + bankRoll * 0.5);
        if (now - lastTrail > 34) { lastTrail = now; spawnMoveTrail(player.mesh.position.clone().add(new THREE.Vector3(0, 0.12, 0)).addScaledVector(backward, 0.45), backward, 'snow'); }
      } else {
        const stride = stepProgress * Math.PI * 2;
        const jumpArc = Math.sin(localStepT * Math.PI);
        player.mesh.position.set(pt.x, pt.y + jumpArc * 0.72, pt.z);
        player.mesh.rotation.set(0.08 * env + slopePitch * 0.4, curYaw, bankRoll * 0.7);
        const sy = 1 + jumpArc * 0.16 - (localStepT > 0.85 ? (localStepT - 0.85) * 0.8 : 0);
        const sxz = 1 / Math.sqrt(Math.max(0.8, sy));
        player.mesh.scale.set(baseScale * sxz, baseScale * sy, baseScale * sxz);

        if (ud.legL && ud.legR) {
          ud.legL.rotation.x = Math.sin(stride) * 0.72 * env;
          ud.legR.rotation.x = -Math.sin(stride) * 0.72 * env;
        }
        if (ud.armL && ud.armR) {
          ud.armL.rotation.x = -Math.sin(stride) * 0.58 * env;
          ud.armR.rotation.x =  Math.sin(stride) * 0.58 * env;
        }
        if (isPokemon && now - lastTrail > 45) { lastTrail = now; spawnMoveTrail(player.mesh.position.clone().add(new THREE.Vector3(0, 0.35, 0)), backward, player.char.element || 'star'); }
        else if (player.char.isSpongebob && now - lastTrail > 45) { lastTrail = now; spawnMoveTrail(player.mesh.position.clone().add(new THREE.Vector3(0, 0.45, 0)), backward, 'bubble'); }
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
      `🌋 GEMPA PAPAN! Ular & Tangga Berubah!`,
      `Semua posisi ular & tangga diacak ulang secara otomatis! 🔀`,
      'from-orange-500 via-red-600 to-purple-700'
    );
    updateHUD('🌋 Gempa! Posisi ular & tangga diacak ulang!');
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

function animateLadderClimb(player, ladder) {
  return new Promise(resolve => {
    sfx.playChargeUp();
    const isMega = !!ladder.isMega;
    const isOneTime = !!ladder.oneTime;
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

    const path = ladderPaths[ladder.start];
    const startPos = path ? path.startVec.clone() : player.mesh.position.clone();
    const endPos = getPlayerSlotPosition(ladder.end, currentPlayerIdx);
    const climbDir = new THREE.Vector3().subVectors(endPos, startPos).normalize();
    const flatFwd = new THREE.Vector3(climbDir.x, 0, climbDir.z);
    if (flatFwd.lengthSq() < 0.001) flatFwd.set(0, 0, 1); else flatFwd.normalize();
    const rightVec = new THREE.Vector3(-flatFwd.z, 0, flatFwd.x).normalize();
    const climbYaw = Math.atan2(flatFwd.x, flatFwd.z);

    const isCar = !!player.char.isCar;
    const isFlyer = !!player.char.isDragon || player.char.id === 'ironman' || player.char.id === 'thor' || (player.char.id === 'charmander' && player.evoLevel > 0);
    const baseScale = player.evoLevel >= 2 ? 1.24 : (player.evoLevel === 1 ? 1.15 : 1.0);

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
          const spiralA = p * Math.PI * 4, rad = Math.sin(p * Math.PI) * 0.45;
          player.mesh.position.addScaledVector(rightVec, Math.cos(spiralA) * rad);
          player.mesh.position.y += 0.45 + Math.sin(spiralA) * 0.22;
          player.mesh.rotation.set(0.32, climbYaw + Math.cos(spiralA) * 0.3, -Math.cos(spiralA) * 0.3);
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

function animateSnakeSlide(player, snake) {
  return new Promise(resolve => {
    sfx.playStartled();
    const isBoss = !!snake.isBoss;
    showActionBanner(
      isBoss ? `👑 ULAR BOS MENYERANG! ${player.name} TERJATUH! 🐍💥` : `WADUH! ${player.name} Kena Ular! 🐍💫`,
      `Meluncur dari Kotak ${snake.start} ke Kotak ${snake.end}!`,
      isBoss ? 'from-red-600 via-rose-600 to-purple-700' : 'from-purple-500 via-fuchsia-500 to-rose-500'
    );

    const curve = snakeCurves[snake.start], startPos = player.mesh.position.clone();
    const endPos = getPlayerSlotPosition(snake.end, currentPlayerIdx);
    const baseScale = player.evoLevel >= 2 ? 1.24 : (player.evoLevel === 1 ? 1.15 : 1.0);
    const dizzyRing = player.mesh.userData.dizzyRing;
    if (dizzyRing) dizzyRing.visible = true;

    const duration = isBoss ? 3200 : 2850;
    let startTime = null, whistlePlayed = false, gubrakPlayed = false, lastTrail = 0;
    if (autoCamera) focusCameraOn(startPos, new THREE.Vector3(0, 5.5, 6.5));

    function step(now) {
      if (startTime === null) startTime = now;
      const t = Math.max(0, Math.min(1, (now - startTime) / duration));

      if (t < 0.20) {
        const p = t / 0.20, stretch = 1 + Math.sin(p * Math.PI) * 0.25;
        player.mesh.position.set(startPos.x, startPos.y + Math.sin(p * Math.PI) * 1.15, startPos.z);
        player.mesh.rotation.z = Math.sin(p * Math.PI * 6) * 0.28;
        player.mesh.scale.set(baseScale / Math.sqrt(stretch), baseScale * stretch, baseScale / Math.sqrt(stretch));
        if (dizzyRing) dizzyRing.rotation.y += 0.35;
      } else if (t < 0.84) {
        if (!whistlePlayed) { whistlePlayed = true; sfx.playSlideWhistle(); }
        const p = (t - 0.20) / 0.64, ease = p < 0.5 ? 2*p*p : 1 - Math.pow(-2*p + 2, 2)/2;
        if (curve) {
          const pt = curve.getPointAt(ease), tangent = curve.getTangentAt(ease).normalize();
          player.mesh.position.set(pt.x, pt.y + 0.16, pt.z);
          player.mesh.rotation.set(0.25, Math.atan2(tangent.x, tangent.z) + Math.sin(p * Math.PI * 6) * 0.7, Math.sin(p * Math.PI * 10) * 0.45);
        } else {
          player.mesh.position.lerpVectors(startPos, endPos, ease); player.mesh.rotation.y += 0.28;
        }
        player.mesh.scale.setScalar(baseScale);
        if (dizzyRing) dizzyRing.rotation.y += 0.32;
        if (now - lastTrail > 48) { lastTrail = now; spawnMoveTrail(player.mesh.position.clone(), new THREE.Vector3(0, 1, 0), 'snake'); }
        if (autoCamera) focusCameraOn(player.mesh.position, new THREE.Vector3(0, 6.2, 7.2));
      } else {
        const p = (t - 0.84) / 0.16;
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

  // Setelah semua pemain selesai 1 putaran penuh, pindahkan 1 ular ke lokasi kotak baru!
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

  const statsBox = document.getElementById('win-stats-box');
  if (statsBox) {
    const awards = [
      topLadder && topLadder.stats.ladders > 0 ? `🪜 <b>Raja Tangga:</b> ${topLadder.char.emoji} ${topLadder.name} (${topLadder.stats.ladders}x naik)` : null,
      topSnake && topSnake.stats.snakes > 0 ? `🐍 <b>Korban Ular:</b> ${topSnake.char.emoji} ${topSnake.name} (${topSnake.stats.snakes}x meluncur)` : null,
      topDuel && topDuel.stats.duels > 0 ? `⚔️ <b>Jagoan Duel:</b> ${topDuel.char.emoji} ${topDuel.name} (${topDuel.stats.duels}x duel)` : null,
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
// ALUR GILIRAN LENGKAP (+ KOTAK TURBO +4 / PUSARAN -3 + DUEL + 1 DADU 91-100)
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
    updateHUD(`Melangkah ${roll} kotak...`);

    await sleep(1650);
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

    const dueledIds = new Set();
    let duelCountThisTurn = 0;
    let segStart = 0;

    for (let i = 0; i < steps.length; i++) {
      const nextTile = steps[i];
      const rival = (nextTile > 1 && duelCountThisTurn < 2)
        ? players.find(o => o.id !== player.id && o.tile === nextTile && !dueledIds.has(o.id))
        : null;
      const isTurnAround = (i > 0 && nextTile === 100 && i < steps.length - 1);

      if (rival) {
        if (i > segStart) {
          const preSeg = steps.slice(segStart, i);
          player.tile = preSeg[preSeg.length - 1];
          await animateSmoothPath(player, preSeg);
        }
        dueledIds.add(rival.id); duelCountThisTurn++;
        player.stats.duels++;
        await animateOvertakeDuel(player, rival);
        await sleep(150);
        segStart = i;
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
        LADDERS = LADDERS.filter(l => l.start !== ladder.start);
        delete LADDER_MAP[ladder.start];
        const th = THEMES[currentThemeId] || THEMES.balap;
        buildBoard(th);
        buildLadders(th);
        sfx.playGubrak();
        spawnBurstParticles(getTilePosition(ladder.start), 'dust', 20);
        spawnBurstParticles(getTilePosition(ladder.end), 'ladder', 18);
        showToast(`💥 Tangga Sekali Pakai di kotak ${ladder.start} hancur!`);
      }
    } else if (SNAKE_MAP[player.tile]) {
      player.stats.snakes++;
      if (player.isBot) spawnPlayerEmote(currentPlayerIdx, '😱');
      const snake = SNAKE_MAP[player.tile];
      await sleep(500);
      const prev = player.tile; player.tile = snake.end;
      await animateSnakeSlide(player, snake);
      rearrangeTileOccupants(prev); rearrangeTileOccupants(player.tile);
    }

    syncDiceModeUI(isSingleDieTurn(player));

    if (player.tile === 100 && !player.finishedRank) {
      finishOrder.push(player.id);
      player.finishedRank = finishOrder.length;
      sfx.playWin();
      spawnBurstParticles(player.mesh.position, 'ladder', 36);
      spawnPlayerEmote(currentPlayerIdx, '🏆');

      const remaining = players.filter(p => !p.finishedRank);
      if (remaining.length <= 1) {
        isGameOver = true;
        updateHUD('PERTANDINGAN SELESAI! 🏆');
        spawnWinConfetti();
        focusCameraOn(player.mesh.position, new THREE.Vector3(0, 5.5, 6.5));
        showPodiumModal();
        return;
      }

      const medals = ['', '🥇', '🥈', '🥉'];
      showActionBanner(
        `${medals[player.finishedRank] || '🏆'} JUARA ${player.finishedRank}: ${player.name}!`,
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
      await sleep(1150);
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

  // Animasikan ular meliuk-liuk melata & lidah menjulur!
  if (typeof updateSnakesAnimation === 'function') {
    updateSnakesAnimation(elapsed, dt);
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
    if (!isAnimating || idx !== currentPlayerIdx) {
      const isVictimInDuel = duelEffectsGroup.children.length > 0 && p.mesh.userData.dizzyRing && p.mesh.userData.dizzyRing.visible;
      if (!isVictimInDuel) {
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
          p.mesh.position.y = baseY + (p.char.isCar ? Math.abs(breath) * 0.015 : 0);
          const sy = 1 + breath * (p.char.isCar ? 0.012 : 0.026);
          const sxz = 1 / Math.sqrt(sy);
          p.mesh.scale.set(bSc * sxz, bSc * sy, bSc * sxz);
        }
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
    if (e.code === 'Space' && !document.getElementById('game-hud').classList.contains('hidden')) {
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
