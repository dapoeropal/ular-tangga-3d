// =========================================================================
// UI-BATTLE.JS — UI HALUS 60FPS + PANGGUNG 360° + BATTLE VS FRUIT NINJA
// =========================================================================

// -------------------------------------------------------------------------
// 1. UPGRADE UI ARENA, MENU SETUP & HUD SMOOTH 60FPS (HP FRIENDLY)
// -------------------------------------------------------------------------
(function applyStage1SmoothArenaUI() {
  if (document.getElementById('ut3d-stage1-style')) return;

  const style = document.createElement('style');
  style.id = 'ut3d-stage1-style';
  style.textContent = `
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

// -------------------------------------------------------------------------
// 2. HAPUS CINCIN AURA NORAK + PANGGUNG STUDIO 360° PICKER KARAKTER
// -------------------------------------------------------------------------
(function applyStage2CleanEvoAndCharUI() {
  addEvolutionAura = function (group) {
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

    if (previewScene && !previewScene.userData._stage2Built) {
      previewScene.userData._stage2Built = true;

      const rimLight = new THREE.DirectionalLight(0xbae6fd, 0.65);
      rimLight.position.set(-4, 4, -4);
      previewScene.add(rimLight);

      const discTop = new THREE.Mesh(
        new THREE.CylinderGeometry(0.95, 1.05, 0.10, 40),
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.22, metalness: 0.12 })
      );
      discTop.position.set(0, -0.04, 0);

      const discRim = new THREE.Mesh(
        new THREE.TorusGeometry(0.98, 0.022, 12, 40),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.25, metalness: 0.45 })
      );
      discRim.rotation.x = Math.PI / 2;
      discRim.position.set(0, 0.012, 0);

      previewScene.add(discTop, discRim);
      previewScene.userData.stageRim = discRim;
    }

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

      function dragInertiaLoop() {
        requestAnimationFrame(dragInertiaLoop);
        if (!isCharPickerOpen || !previewMesh) return;
        if (isDraggingPreview) {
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
      const c1 = 1.70158, c3 = c1 + 1;
      const ease = 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2);
      const sc = THREE.MathUtils.lerp(targetScale * 0.68, targetScale, ease);
      previewMesh.scale.setScalar(Math.max(0.1, sc));
      if (p < 1) popAnimId = requestAnimationFrame(tick);
      else previewMesh.scale.setScalar(targetScale);
    }
    popAnimId = requestAnimationFrame(tick);
  }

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

      const activeTab = document.querySelector('#picker-cat-tabs button.bg-sky-500');
      if (activeTab && typeof activeTab.scrollIntoView === 'function') {
        activeTab.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      }
    };
  }
})();

// -------------------------------------------------------------------------
// 3. BATTLE VS ALA FRUIT NINJA (BUAH TERBELAH, COMBO CRIT, EMAS & BOM)
// -------------------------------------------------------------------------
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

      const targets = [];
      const slicedHalves = [];
      const juiceDrops = [];
      const splashRings = [];
      const slashTrails = [];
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
            vx, vy, g: gravity,
            rot: (rand() - 0.5) * 0.6,
            vRot: (rand() - 0.5) * 0.11,
            radius: isGold ? 32 : (isBomb ? 28 : cat.r),
            emoji: isBomb ? '💣' : (isGold ? '🌟' : cat.emoji),
            juice: isBomb ? '#ef4444' : (isGold ? '#facc15' : cat.juice),
            dmg: isGold ? 15 : cat.dmg,
            ult: isGold ? 44 : cat.ult,
            isBomb, isGold,
            ownerSide: forSide,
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

        let bonusFruitDmg = 0;
        targets.forEach(tObj => {
          if (tObj.sliced || tObj.isBomb) return;
          if (isSplit2P && tObj.ownerSide !== 0 && tObj.ownerSide !== side) return;
          tObj.sliced = true;
          bonusFruitDmg += 4;
          spawnJuiceSplash(tObj.x, tObj.y, tObj.juice, 12, false);
          slashTrails.push({ x1: tObj.x - 44, y1: tObj.y + 32, x2: tObj.x + 44, y2: tObj.y - 32, life: 1.0, color: '#facc15' });
        });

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

      let spawnerInterval = null;
      if (!isMabar) {
        setTimeout(() => {
          if (isSplit2P) { spawnFruitWave(1); spawnFruitWave(2); }
          else { spawnFruitWave(0); }
        }, 250);

        spawnerInterval = setInterval(() => {
          if (finished) return;
          if (isSplit2P) { spawnFruitWave(1); spawnFruitWave(2); }
          else { spawnFruitWave(0); }
        }, isSplit2P ? 1050 : 880);
      }

      const aiInterval = setInterval(() => {
        if (finished) return;
        if (isMabar) {
          [1, 2].forEach(side => {
            if (finished) return;
            const r = detRng();
            const bx = side === 1 ? W * (0.16 + detRng() * 0.24) : W * (0.60 + detRng() * 0.24);
            const by = H * (0.28 + detRng() * 0.36);
            const curUlt = side === 1 ? ult1 : ult2;
            if (curUlt >= 100) { triggerUltimate(side); return; }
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

        [1, 2].forEach(side => {
          const isHuman = side === 1 ? p1Human : p2Human;
          if (isHuman || finished) return;
          const curUlt = side === 1 ? ult1 : ult2;
          if (curUlt >= 100) { triggerUltimate(side); return; }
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

        const pulse = 0.5 + 0.5 * Math.sin(performance.now() * 0.02);
        for (let i = targets.length - 1; i >= 0; i--) {
          const tObj = targets[i];
          if (tObj.sliced) { targets.splice(i, 1); continue; }
          tObj.x += tObj.vx; tObj.y += tObj.vy; tObj.vy += tObj.g; tObj.rot += tObj.vRot;

          const minBound = (isSplit2P && tObj.ownerSide === 2) ? W * 0.52 + tObj.radius : tObj.radius;
          const maxBound = (isSplit2P && tObj.ownerSide === 1) ? W * 0.48 - tObj.radius : W - tObj.radius;
          if (tObj.x < minBound) { tObj.x = minBound; tObj.vx = Math.abs(tObj.vx); }
          if (tObj.x > maxBound) { tObj.x = maxBound; tObj.vx = -Math.abs(tObj.vx); }
          if (tObj.y > H + 90 && tObj.vy > 0) { targets.splice(i, 1); continue; }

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
