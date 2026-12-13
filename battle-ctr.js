// =========================================================================
// BATTLE-CTR.JS — MINI-GAME BALAPAN RINGAN 10 DETIK ALA CTR (USAP LAYAR)
// (BERLANGSUNG BERGANTIAN DENGAN FRUIT NINJA SAAT REBUTAN KOTAK!)
// =========================================================================
(function applyCTRBattleMiniGame() {
  if (window.__UT3D_BATTLE_CTR_LOADED) return;
  window.__UT3D_BATTLE_CTR_LOADED = true;

  let duelSequenceIndex = 0;

  if (typeof startGame === 'function') {
    const _origStartForCTR = startGame;
    startGame = function (mabarData = null) {
      duelSequenceIndex = 0;
      return _origStartForCTR(mabarData);
    };
  }

  function hexNumToCss(num, fallback = '#ef4444') {
    if (typeof num === 'string' && num.startsWith('#')) return num;
    if (typeof num === 'number' && !isNaN(num)) {
      return '#' + (num & 0xffffff).toString(16).padStart(6, '0');
    }
    return fallback;
  }

  function makeFallbackRng(seedStr) {
    if (typeof seededRand === 'function') return seededRand(seedStr);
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

  function getTrackPalette() {
    const tid = typeof currentThemeId !== 'undefined' ? currentThemeId : 'balap';
    if (tid === 'salju') {
      return { skyTop: '#0284c7', skyBot: '#e0f2fe', hill: '#bae6fd', grassA: '#e0f2fe', grassB: '#bae6fd', roadA: '#475569', roadB: '#64748b', kerbA: '#0284c7', kerbB: '#ffffff' };
    }
    if (tid === 'naga' || tid === 'purba') {
      return { skyTop: '#450a0a', skyBot: '#ea580c', hill: '#292524', grassA: '#44403c', grassB: '#292524', roadA: '#1c1917', roadB: '#292524', kerbA: '#f97316', kerbB: '#facc15' };
    }
    if (tid === 'angkasa' || tid === 'kota') {
      return { skyTop: '#020617', skyBot: '#1e1b4b', hill: '#312e81', grassA: '#0f172a', grassB: '#1e1b4b', roadA: '#1e293b', roadB: '#334155', kerbA: '#38bdf8', kerbB: '#e879f9' };
    }
    if (tid === 'pantai' || tid === 'bikinibottom' || tid === 'laut' || tid === 'bajak_laut') {
      return { skyTop: '#0284c7', skyBot: '#7dd3fc', hill: '#0ea5e9', grassA: '#fde68a', grassB: '#fcd34d', roadA: '#475569', roadB: '#64748b', kerbA: '#f97316', kerbB: '#ffffff' };
    }
    return { skyTop: '#0ea5e9', skyBot: '#bae6fd', hill: '#15803d', grassA: '#22c55e', grassB: '#16a34a', roadA: '#334155', roadB: '#475569', kerbA: '#ef4444', kerbB: '#ffffff' };
  }

  function runCTRSprintBattle(p1, p2) {
    return new Promise(resolve => {
      const modal = document.getElementById('battle-vs-modal');
      if (!modal) { resolve(true); return; }

      isBattleVSActive = true;
      const isMabar = !!(window.Mabar && window.Mabar.isActive());
      const p1Human = !p1.isBot && !isMabar;
      const p2Human = !p2.isBot && !isMabar;
      const isSplit2P = p1Human && p2Human;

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
      const canvas = document.getElementById('battle-slash-canvas');

      document.getElementById('battle-p1-avatar').textContent = p1.char.emoji;
      document.getElementById('battle-p1-avatar').className = `w-9 h-9 sm:w-11 sm:h-11 rounded-xl ${p1.char.bg} flex items-center justify-center text-xl sm:text-2xl border-2 border-white shrink-0`;
      document.getElementById('battle-p1-name').textContent = `${p1.isBot ? '🤖 ' : ''}${p1.name}`;

      document.getElementById('battle-p2-avatar').textContent = p2.char.emoji;
      document.getElementById('battle-p2-avatar').className = `w-9 h-9 sm:w-11 sm:h-11 rounded-xl ${p2.char.bg} flex items-center justify-center text-xl sm:text-2xl border-2 border-white shrink-0`;
      document.getElementById('battle-p2-name').textContent = `${p2.isBot ? '🤖 ' : ''}${p2.name}`;

      if (fxLayer) fxLayer.innerHTML = '';
      if (splitDiv) splitDiv.classList.toggle('hidden', !isSplit2P);
      if (promptEl) {
        promptEl.textContent = isSplit2P
          ? `🏎️ CTR RACE 10 DETIK! Usap Kiri (${p1.name}) vs Usap Kanan (${p2.name})!`
          : (isMabar
            ? `🏎️ CTR RACE 10 DETIK (MABAR): ${p1.name} vs ${p2.name}!`
            : `🏎️ CTR RACE 10 DETIK! Usap Kiri/Kanan • Incar ⏩ & 🍎, Hindari 💣🍌!`);
      }

      modal.classList.remove('hidden');

      const ctx = canvas.getContext('2d');
      let W = 640, H = 320;
      function syncSize() {
        const r = swipeZone.getBoundingClientRect();
        W = Math.max(260, Math.floor(r.width));
        H = Math.max(180, Math.floor(r.height));
        canvas.width = W;
        canvas.height = H;
      }
      syncSize();

      const pal = getTrackPalette();
      const detRng = makeFallbackRng(`${boardSeed || '1'}_ctr_${p1.id}_${p2.id}_${p1.tile}_${duelSequenceIndex}`);
      const RACE_SECONDS = 10.0;

      // Bangun item lintasan CTR deterministik (jarak 26m sampai 760m)
      const trackItems = [];
      for (let d = 28; d <= 760; d += 18 + Math.floor(detRng() * 11)) {
        const roll = detRng();
        const type = roll < 0.34 ? 'pad' : (roll < 0.68 ? 'wumpa' : (roll < 0.86 ? 'tnt' : 'banana'));
        const lane = (detRng() * 1.46) - 0.73; // -0.73..+0.73 di dalam jalan
        trackItems.push({ dist: d, lane, type, hit1: false, hit2: false });

        // Sesekali taruh 1 objek tambahan di sisi seberang biar manuver lebih seru
        if (detRng() < 0.36) {
          const lane2 = lane > 0 ? -(0.22 + detRng() * 0.50) : (0.22 + detRng() * 0.50);
          const type2 = type === 'pad' || type === 'wumpa' ? (detRng() < 0.5 ? 'tnt' : 'banana') : 'wumpa';
          trackItems.push({ dist: d + 3, lane: lane2, type: type2, hit1: false, hit2: false });
        }
      }

      function createRacer(pl, isHuman, initLane, fallbackCol) {
        return {
          pl,
          isHuman,
          color: hexNumToCss(pl.char.primaryColor ?? pl.char.hex ?? pl.char.color, fallbackCol),
          emoji: pl.char.emoji || '🏎️',
          x: initLane,         // posisi lateral (-1.0..+1.0)
          steerVel: 0,         // kecepatan belok (buat efek miring & drift)
          dist: 0,             // jarak tempuh (meter)
          speed: 32,           // m/detik
          nitro: 0,            // 0..100
          boostTimer: 0,       // detik sisa boost
          spinTimer: 0,        // detik sisa terpeleset TNT/Pisang
          aiBias: (detRng() - 0.5) * 0.14
        };
      }

      const r1 = createRacer(p1, p1Human, -0.28, '#38bdf8');
      const r2 = createRacer(p2, p2Human,  0.28, '#fb7185');

      let timeLeft = RACE_SECONDS;
      let finished = false;
      let rafId = null;
      let lastTs = performance.now();
      const pointers = new Map();
      const keysDown = new Set();

      function roadCurveAt(d) {
        return Math.sin(d * 0.026) * 0.95 + Math.cos(d * 0.013) * 0.55;
      }

      function spawnRaceBadge(xPct, yPct, text, cls) {
        if (!fxLayer) return;
        const el = document.createElement('div');
        el.className = `absolute font-display font-black drop-shadow-lg pointer-events-none transition-all duration-500 whitespace-nowrap ${cls}`;
        el.style.left = `${xPct}%`;
        el.style.top = `${yPct}%`;
        el.style.transform = 'translate(-50%, -50%)';
        el.textContent = text;
        fxLayer.appendChild(el);
        requestAnimationFrame(() => {
          el.style.transform = 'translate(-50%, -44px) scale(1.12)';
          el.style.opacity = '0';
        });
        setTimeout(() => el.remove(), 520);
      }

      function triggerNitro(side) {
        if (finished) return;
        const rc = side === 1 ? r1 : r2;
        if (rc.nitro < 100) return;
        rc.nitro = 0;
        rc.boostTimer = Math.max(rc.boostTimer, 1.85);
        rc.spinTimer = 0;
        if (typeof sfx !== 'undefined') sfx.playCarNos();
        if (typeof screenShake !== 'undefined') screenShake = Math.max(screenShake, 0.22);
        spawnRaceBadge(isSplit2P ? (side === 1 ? 25 : 75) : 50, 42, '🔥 WUMPA NITRO!!', 'text-xl sm:text-2xl text-amber-300');
      }

      function updateHUDState() {
        const maxD = Math.max(120, r1.dist, r2.dist);
        const pct1 = Math.min(100, Math.round((r1.dist / Math.max(380, maxD)) * 100));
        const pct2 = Math.min(100, Math.round((r2.dist / Math.max(380, maxD)) * 100));
        const p1Lead = r1.dist >= r2.dist;

        hp1Bar.style.width = `${pct1}%`;
        hp2Bar.style.width = `${pct2}%`;
        hp1Txt.textContent = `${p1Lead ? '🥇 ' : ''}${Math.round(r1.dist)}m`;
        hp2Txt.textContent = `${!p1Lead ? '🥇 ' : ''}${Math.round(r2.dist)}m`;

        ult1Bar.style.width = `${Math.min(100, r1.nitro)}%`;
        ult2Bar.style.width = `${Math.min(100, r2.nitro)}%`;

        const ready1 = r1.nitro >= 100 && p1Human && !finished;
        const ready2 = r2.nitro >= 100 && p2Human && !finished;
        btnUlt1.disabled = !ready1;
        btnUlt2.disabled = !ready2;
        btnUlt1.textContent = ready1 ? '🔥 NITRO BOOST P1!' : `🍎 NITRO P1 (${Math.round(r1.nitro)}%)`;
        btnUlt2.textContent = ready2 ? '🔥 NITRO BOOST P2!' : `🍎 NITRO P2 (${Math.round(r2.nitro)}%)`;

        if (timerEl) timerEl.textContent = String(Math.max(0, Math.ceil(timeLeft)));
      }

      function updateAISteering(rc, dt) {
        if (rc.nitro >= 100 && rc.boostTimer <= 0.1) {
          triggerNitro(rc === r1 ? 1 : 2);
        }

        // Cari item di depan 4m..30m untuk diarahkan / dihindari
        let targetX = rc.aiBias;
        let threatFound = false;

        for (let i = 0; i < trackItems.length; i++) {
          const it = trackItems[i];
          const dz = it.dist - rc.dist;
          if (dz < 2 || dz > 30) continue;

          if ((it.type === 'tnt' || it.type === 'banana') && Math.abs(it.lane - rc.x) < 0.34) {
            targetX = it.lane > 0 ? Math.max(-0.78, it.lane - 0.56) : Math.min(0.78, it.lane + 0.56);
            threatFound = true;
            break;
          }
          if (!threatFound && (it.type === 'pad' || it.type === 'wumpa') && dz < 26) {
            targetX = it.lane;
          }
        }

        const diff = targetX - rc.x;
        const maxSteer = isMabar ? 1.55 : 1.38;
        const step = Math.max(-maxSteer, Math.min(maxSteer, diff * 3.8));
        rc.steerVel = step;
        rc.x = Math.max(-1.05, Math.min(1.05, rc.x + step * dt));
      }

      function updateRacerPhysics(rc, side, dt) {
        if (!rc.isHuman) {
          updateAISteering(rc, dt);
        } else {
          // Dukungan keyboard (opsional di PC) + redaman steerVel
          let kb = 0;
          if (side === 1) {
            if (keysDown.has('ArrowLeft') || keysDown.has('KeyA')) kb -= 1.85;
            if (keysDown.has('ArrowRight') || keysDown.has('KeyD')) kb += 1.85;
          } else {
            if (keysDown.has('ArrowLeft')) kb -= 1.85;
            if (keysDown.has('ArrowRight')) kb += 1.85;
          }
          if (kb !== 0) {
            rc.x = Math.max(-1.08, Math.min(1.08, rc.x + kb * dt));
            rc.steerVel = kb;
          } else {
            rc.steerVel *= 0.84;
          }
        }

        // Gaya sentrifugal lembut saat tikungan (bikin terasa seperti CTR!)
        const curCurve = roadCurveAt(rc.dist);
        rc.x = Math.max(-1.12, Math.min(1.12, rc.x - curCurve * 0.085 * dt));

        if (rc.boostTimer > 0) rc.boostTimer = Math.max(0, rc.boostTimer - dt);
        if (rc.spinTimer > 0) rc.spinTimer = Math.max(0, rc.spinTimer - dt);

        const offRoad = Math.abs(rc.x) > 0.90;
        let targetSpd = 38;
        if (rc.spinTimer > 0) targetSpd = 15;
        else if (rc.boostTimer > 0) targetSpd = 60;
        else if (offRoad) targetSpd = 27;

        rc.speed += (targetSpd - rc.speed) * Math.min(1, dt * 5.2);
        rc.dist += rc.speed * dt;

        // Cek tabrakan item di lintasan
        const hitKey = side === 1 ? 'hit1' : 'hit2';
        for (let i = 0; i < trackItems.length; i++) {
          const it = trackItems[i];
          if (it[hitKey]) continue;
          const dz = it.dist - rc.dist;
          if (dz < -4) { it[hitKey] = true; continue; }
          if (dz > 3.2) break;

          if (Math.abs(it.lane - rc.x) < 0.27) {
            it[hitKey] = true;
            const bx = isSplit2P ? (side === 1 ? 25 : 75) : (rc === r1 ? 50 : 62);
            if (it.type === 'pad') {
              rc.boostTimer = Math.max(rc.boostTimer, 1.35);
              rc.nitro = Math.min(100, rc.nitro + 18);
              if (rc.isHuman || !isSplit2P) {
                if (typeof sfx !== 'undefined') sfx.playSpeedRing(2);
                spawnRaceBadge(bx, 52, '⏩ TURBO!', 'text-lg text-cyan-300');
              }
            } else if (it.type === 'wumpa') {
              rc.nitro = Math.min(100, rc.nitro + 36);
              rc.speed = Math.min(54, rc.speed + 5);
              if (rc.isHuman || !isSplit2P) {
                if (typeof sfx !== 'undefined') sfx.playTone(720, 0.09, 'triangle', 0.12, 1080);
                spawnRaceBadge(bx, 56, '🍎 +NITRO', 'text-base text-amber-300');
              }
            } else {
              if (rc.boostTimer <= 0.15) {
                rc.spinTimer = 0.72;
                rc.speed = 16;
                if (rc.isHuman || !isSplit2P) {
                  if (typeof sfx !== 'undefined') sfx.playGubrak();
                  spawnRaceBadge(bx, 50, it.type === 'tnt' ? '💥 TNT!' : '🍌 SLIP!', 'text-lg text-rose-400');
                }
              }
            }
          }
        }
      }

      // Gambar 1 Viewport Balapan Pseudo-3D ala Crash Team Racing
      function drawRaceViewport(vx, vy, vw, vh, camRacer, rivalRacer, camSide, isLeading) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(vx, vy, vw, vh);
        ctx.clip();

        const horizonY = vy + vh * 0.30;
        const roadH = vh - (horizonY - vy);

        // 1. Langit & Bukit Latar (bergeser sesuai tikungan jalan)
        const skyG = ctx.createLinearGradient(0, vy, 0, horizonY);
        skyG.addColorStop(0, pal.skyTop);
        skyG.addColorStop(1, pal.skyBot);
        ctx.fillStyle = skyG;
        ctx.fillRect(vx, vy, vw, horizonY - vy + 2);

        const curveNow = roadCurveAt(camRacer.dist);
        ctx.fillStyle = pal.hill;
        ctx.beginPath();
        ctx.moveTo(vx, horizonY + 2);
        for (let sx = 0; sx <= vw + 24; sx += 24) {
          const hOff = Math.sin((sx + curveNow * 45) * 0.025) * 14 + Math.cos((sx + camRacer.dist * 0.5) * 0.015) * 8;
          ctx.lineTo(vx + sx, horizonY - 8 - Math.abs(hOff));
        }
        ctx.lineTo(vx + vw, horizonY + 2);
        ctx.closePath();
        ctx.fill();

        // 2. Jalan Pseudo-3D dari cakrawala ke bawah (strip perspektif)
        const STRIPS = 26;
        const maxDrawDist = 64;
        const stripData = [];

        for (let i = 0; i < STRIPS; i++) {
          const p0 = i / STRIPS;
          const p1 = (i + 1) / STRIPS;
          // Kurva perspektif (dekat kamera lebih lebar)
          const z0 = 1.0 / (0.018 + Math.pow(p0, 1.75) * 0.982);
          const z1 = 1.0 / (0.018 + Math.pow(p1, 1.75) * 0.982);
          const y0 = horizonY + p0 * roadH;
          const y1 = horizonY + p1 * roadH + 1;

          const worldD = camRacer.dist + Math.min(maxDrawDist, (1 - p1) * maxDrawDist);
          const band = Math.floor(worldD / 4.2) % 2 === 0;
          const depthFactor = 1 - p1;
          const roadHalfW = (0.07 + Math.pow(p1, 1.15) * 0.44) * vw;
          const curveShift = curveNow * depthFactor * depthFactor * vw * 0.24;
          const camShift = -camRacer.x * roadHalfW * 0.62;
          const centerX = vx + vw * 0.5 + curveShift + camShift;

          // Rumput / Tanah tepi
          ctx.fillStyle = band ? pal.grassA : pal.grassB;
          ctx.fillRect(vx, y0, vw, y1 - y0);

          // Kerb merah-putih balap
          const kerbW = Math.max(3, roadHalfW * 0.14);
          ctx.fillStyle = band ? pal.kerbA : pal.kerbB;
          ctx.fillRect(centerX - roadHalfW - kerbW, y0, (roadHalfW + kerbW) * 2, y1 - y0);

          // Aspal utama
          ctx.fillStyle = band ? pal.roadA : pal.roadB;
          ctx.fillRect(centerX - roadHalfW, y0, roadHalfW * 2, y1 - y0);

          // Garis tengah putus-putus
          if (band) {
            const lineW = Math.max(1.5, roadHalfW * 0.045);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
            ctx.fillRect(centerX - lineW * 0.5, y0, lineW, y1 - y0);
          }

          stripData.push({ p: p1, y: y1, cx: centerX, hw: roadHalfW, worldD });
        }

        function projectAt(worldDist, laneX) {
          const dz = worldDist - camRacer.dist;
          if (dz < -1 || dz > maxDrawDist) return null;
          const p = 1 - (dz / maxDrawDist);
          const y = horizonY + p * roadH;
          const depthFactor = 1 - p;
          const hw = (0.07 + Math.pow(Math.max(0, p), 1.15) * 0.44) * vw;
          const curveShift = curveNow * depthFactor * depthFactor * vw * 0.24;
          const camShift = -camRacer.x * hw * 0.62;
          const cx = vx + vw * 0.5 + curveShift + camShift;
          const scale = 0.22 + Math.pow(Math.max(0, p), 1.25) * 0.95;
          return { x: cx + laneX * hw * 0.86, y, scale, hw, dz };
        }

        // 3. Gambar Item Lintasan (dari jauh ke dekat)
        const hitKey = camSide === 1 ? 'hit1' : 'hit2';
        for (let i = trackItems.length - 1; i >= 0; i--) {
          const it = trackItems[i];
          if (it[hitKey]) continue;
          const dz = it.dist - camRacer.dist;
          if (dz < 0.5 || dz > maxDrawDist - 2) continue;
          const pr = projectAt(it.dist, it.lane);
          if (!pr) continue;

          if (it.type === 'pad') {
            // Turbo Pad Panah Neon di Aspal
            const pw = 36 * pr.scale, ph = 18 * pr.scale;
            ctx.save();
            ctx.translate(pr.x, pr.y);
            ctx.fillStyle = '#06b6d4';
            ctx.strokeStyle = '#fef08a';
            ctx.lineWidth = Math.max(1.5, 2.5 * pr.scale);
            ctx.beginPath();
            ctx.moveTo(0, -ph);
            ctx.lineTo(pw * 0.6, ph * 0.4);
            ctx.lineTo(0, 0);
            ctx.lineTo(-pw * 0.6, ph * 0.4);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
            ctx.restore();
          } else {
            const sz = Math.max(10, Math.round(30 * pr.scale));
            ctx.save();
            ctx.translate(pr.x, pr.y - sz * 0.35);
            // Bayangan di aspal
            ctx.fillStyle = 'rgba(15,23,42,0.35)';
            ctx.beginPath();
            ctx.ellipse(0, sz * 0.36, sz * 0.42, sz * 0.16, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.font = `${sz}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            const sym = it.type === 'wumpa' ? '🍎' : (it.type === 'tnt' ? '💣' : '🍌');
            ctx.fillText(sym, 0, 0);
            ctx.restore();
          }
        }

        // 4. Gambar Gokart Lawan jika berada di depan kamera!
        const rivalPr = projectAt(rivalRacer.dist, rivalRacer.x);
        if (rivalPr && rivalPr.dz > 1.5) {
          drawKartSprite(rivalPr.x, rivalPr.y, rivalPr.scale * 0.95, rivalRacer, false);
        }

        // 5. Gambar Gokart Pemain (Foreground Bawah)
        const playerPr = projectAt(camRacer.dist + 5.5, camRacer.x);
        const kartX = playerPr ? playerPr.x : (vx + vw * 0.5);
        const kartY = vy + vh * 0.84;
        drawKartSprite(kartX, kartY, Math.min(1.12, vw / 310), camRacer, true);

        // 6. Garis Kecepatan (Speed Lines) saat Turbo / Nitro!
        if (camRacer.boostTimer > 0) {
          ctx.save();
          ctx.strokeStyle = 'rgba(254, 240, 138, 0.55)';
          ctx.lineWidth = 2.5;
          for (let s = 0; s < 8; s++) {
            const ang = (s / 8) * Math.PI * 2 + performance.now() * 0.01;
            const rIn = Math.min(vw, vh) * 0.34;
            const rOut = Math.max(vw, vh) * 0.65;
            ctx.beginPath();
            ctx.moveTo(vx + vw * 0.5 + Math.cos(ang) * rIn, vy + vh * 0.55 + Math.sin(ang) * rIn);
            ctx.lineTo(vx + vw * 0.5 + Math.cos(ang) * rOut, vy + vh * 0.55 + Math.sin(ang) * rOut);
            ctx.stroke();
          }
          ctx.restore();
        }

        // 7. Badge Posisi (1ST / 2ND) & Jarak Lawan di Sudut Viewport
        const gapM = Math.round(camRacer.dist - rivalRacer.dist);
        ctx.save();
        ctx.fillStyle = isLeading ? 'rgba(234, 179, 8, 0.92)' : 'rgba(15, 23, 42, 0.78)';
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(vx + 8, vy + 8, 92, 24, 12) : ctx.fillRect(vx + 8, vy + 8, 92, 24);
        ctx.fill();
        ctx.fillStyle = isLeading ? '#451a03' : '#f8fafc';
        ctx.font = '900 12px Fredoka, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${isLeading ? '🥇 1ST' : '🥈 2ND'} (${gapM >= 0 ? '+' : ''}${gapM}m)`, vx + 15, vy + 20);
        ctx.restore();

        ctx.restore();
      }

      function drawKartSprite(x, y, sc, rc, isMain) {
        ctx.save();
        ctx.translate(x, y);
        const tilt = rc.spinTimer > 0
          ? Math.sin(performance.now() * 0.045) * 0.95
          : Math.max(-0.22, Math.min(0.22, rc.steerVel * 0.10));
        const bounce = Math.sin(performance.now() * 0.025 + rc.dist) * 1.8 * sc;
        ctx.translate(0, bounce);
        ctx.rotate(tilt);

        // Bayangan gokart
        ctx.fillStyle = 'rgba(15, 23, 42, 0.42)';
        ctx.beginPath();
        ctx.ellipse(0, 12 * sc, 30 * sc, 10 * sc, 0, 0, Math.PI * 2);
        ctx.fill();

        // 2 Roda Belakang Besar
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-30 * sc, -4 * sc, 11 * sc, 18 * sc);
        ctx.fillRect( 19 * sc, -4 * sc, 11 * sc, 18 * sc);

        // Bodi Gokart Berwarna Sesuai Karakter
        ctx.fillStyle = rc.color;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(1.5, 2.2 * sc);
        ctx.beginPath();
        ctx.moveTo(-21 * sc, 10 * sc);
        ctx.lineTo(-17 * sc, -10 * sc);
        ctx.lineTo( 17 * sc, -10 * sc);
        ctx.lineTo( 21 * sc, 10 * sc);
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        // Spoiler Belakang
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(-20 * sc, -13 * sc, 40 * sc, 5 * sc);

        // Api Knalpot Ganda (Besar Biru-Oranye saat Turbo/Nitro!)
        const flameLen = rc.boostTimer > 0 ? (22 + Math.sin(performance.now() * 0.08) * 8) * sc : 7 * sc;
        const flameCol = rc.boostTimer > 0 ? '#38bdf8' : '#f97316';
        [-9 * sc, 9 * sc].forEach(ex => {
          ctx.fillStyle = flameCol;
          ctx.beginPath();
          ctx.moveTo(ex - 4 * sc, 10 * sc);
          ctx.lineTo(ex + 4 * sc, 10 * sc);
          ctx.lineTo(ex, 10 * sc + flameLen);
          ctx.closePath();
          ctx.fill();
        });

        // Kepala / Emoji Pembalap di Kokpit
        const emSize = Math.max(14, Math.round(28 * sc));
        ctx.font = `${emSize}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(rc.emoji, 0, -19 * sc);

        if (!isMain) {
          ctx.fillStyle = 'rgba(15,23,42,0.75)';
          ctx.font = `900 ${Math.max(9, Math.round(11 * sc))}px sans-serif`;
          ctx.fillText(rc.pl.name, 0, -35 * sc);
        }

        ctx.restore();
      }

      // Kontrol Usap Layar (Swipe Kiri/Kanan)
      function onPointerDown(e) {
        if (finished || isMabar) return;
        const rect = swipeZone.getBoundingClientRect();
        const x = e.clientX - rect.left;
        let side = 1;
        if (isSplit2P) side = x < rect.width * 0.5 ? 1 : 2;
        else if (p1Human) side = 1;
        else if (p2Human) side = 2;
        pointers.set(e.pointerId, { lastX: x, side });
      }

      function onPointerMove(e) {
        if (finished || isMabar || !pointers.has(e.pointerId)) return;
        const rect = swipeZone.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const st = pointers.get(e.pointerId);
        const dx = x - st.lastX;
        st.lastX = x;

        const rc = st.side === 1 ? r1 : r2;
        const sens = (isSplit2P ? 2.6 : 2.1) / Math.max(160, isSplit2P ? W * 0.5 : W);
        const deltaLane = dx * sens * 2.4;
        rc.x = Math.max(-1.08, Math.min(1.08, rc.x + deltaLane));
        rc.steerVel = Math.max(-2.5, Math.min(2.5, deltaLane * 24));
      }

      function onPointerUp(e) { pointers.delete(e.pointerId); }
      function onKeyDown(e) { keysDown.add(e.code); }
      function onKeyUp(e) { keysDown.delete(e.code); }

      swipeZone.addEventListener('pointerdown', onPointerDown);
      swipeZone.addEventListener('pointermove', onPointerMove);
      swipeZone.addEventListener('pointerup', onPointerUp);
      swipeZone.addEventListener('pointercancel', onPointerUp);
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);

      btnUlt1.onclick = (e) => { e.stopPropagation(); if (p1Human) triggerNitro(1); };
      btnUlt2.onclick = (e) => { e.stopPropagation(); if (p2Human) triggerNitro(2); };

      function finishRace() {
        if (finished) return;
        finished = true;
        if (rafId) cancelAnimationFrame(rafId);

        swipeZone.removeEventListener('pointerdown', onPointerDown);
        swipeZone.removeEventListener('pointermove', onPointerMove);
        swipeZone.removeEventListener('pointerup', onPointerUp);
        swipeZone.removeEventListener('pointercancel', onPointerUp);
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);

        const p1Won = r1.dist >= r2.dist;
        const winner = p1Won ? p1 : p2;
        const loser = p1Won ? p2 : p1;
        if (promptEl) {
          promptEl.textContent = `🏁 FINISH! ${winner.name} MENANG RACE (${Math.round(p1Won ? r1.dist : r2.dist)}m) • ${loser.name} -1!`;
        }
        if (typeof sfx !== 'undefined') sfx.playBonusSix();

        setTimeout(() => {
          ctx.clearRect(0, 0, W, H);
          modal.classList.add('hidden');
          isBattleVSActive = false;
          resolve(p1Won);
        }, 1250);
      }

      function loop(now) {
        if (finished) return;
        rafId = requestAnimationFrame(loop);
        const dt = Math.min(0.05, (now - lastTs) / 1000);
        lastTs = now;

        timeLeft = Math.max(0, timeLeft - dt);
        updateRacerPhysics(r1, 1, dt);
        updateRacerPhysics(r2, 2, dt);

        ctx.clearRect(0, 0, W, H);
        if (isSplit2P) {
          const half = Math.floor(W * 0.5);
          drawRaceViewport(0, 0, half - 2, H, r1, r2, 1, r1.dist >= r2.dist);
          drawRaceViewport(half + 2, 0, W - half - 2, H, r2, r1, 2, r2.dist > r1.dist);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(half - 2, 0, 4, H);
        } else {
          const focusR1 = p1Human || !p2Human;
          drawRaceViewport(
            0, 0, W, H,
            focusR1 ? r1 : r2,
            focusR1 ? r2 : r1,
            focusR1 ? 1 : 2,
            focusR1 ? (r1.dist >= r2.dist) : (r2.dist > r1.dist)
          );
        }

        updateHUDState();
        if (timeLeft <= 0) finishRace();
      }

      updateHUDState();
      if (typeof sfx !== 'undefined') sfx.playChargeUp();
      rafId = requestAnimationFrame(loop);
    });
  }

  // Sambungkan ke runInteractiveBattleVS (Bergantian: CTR Race <-> Fruit Ninja!)
  if (typeof runInteractiveBattleVS === 'function') {
    const _fruitNinjaBattle = runInteractiveBattleVS;
    runInteractiveBattleVS = function (p1, p2) {
      duelSequenceIndex++;
      // Duel ke-1, 3, 5... = CTR Race 10 Detik | Duel ke-2, 4, 6... = Fruit Ninja
      if (duelSequenceIndex % 2 === 1) {
        return runCTRSprintBattle(p1, p2);
      }
      return _fruitNinjaBattle(p1, p2);
    };
  }
})();
