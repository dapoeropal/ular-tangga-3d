// =========================================================================
// COMFORT-CAM.JS V2 — ANTI-PUSING PACK + GANTI KAMERA INSTAN SAAT MAIN
// (3 MODE: SANTAI / PAPAN PENUH / POV + JALAN LEBAR + ARENA LUAS + NYAMAN)
// =========================================================================
(function applyComfortAndSpaciousArenaPack() {
  if (window.__UT3D_COMFORT_CAM_LOADED) return;
  window.__UT3D_COMFORT_CAM_LOADED = true;

  // -----------------------------------------------------------------------
  // 1. STATE PENGATURAN (TERSIMPAN OTOMATIS DI HP)
  // -----------------------------------------------------------------------
  let camMode = (() => {
    try {
      const v = localStorage.getItem('ut3d_cam_mode');
      return (v === 'santai' || v === 'papan' || v === 'pov') ? v : 'santai';
    } catch (e) { return 'santai'; }
  })();

  let comfortMode = (() => {
    try { return localStorage.getItem('ut3d_comfort_mode') !== '0'; }
    catch (e) { return true; }
  })();

  let suppressCameraFocus = false;

  if (!document.getElementById('ut3d-comfort-style')) {
    const st = document.createElement('style');
    st.id = 'ut3d-comfort-style';
    st.textContent = `
      body.ut-comfort-on #ut-lightning-overlay {
        opacity: 0 !important;
        animation: none !important;
      }
      body.ut-comfort-on #ut-finallap-vignette {
        animation: none !important;
        box-shadow: inset 0 0 22px rgba(245, 158, 11, 0.35) !important;
      }
      /* Pastikan label pendek mode kamera tetap terbaca di HP (portrait & landscape) */
      #game-hud #btn-autocam {
        width: auto !important;
        padding-left: 9px !important;
        padding-right: 9px !important;
      }
      #game-hud #btn-autocam .ut-cam-lbl {
        display: inline !important;
        font-size: 11px !important;
        line-height: 1 !important;
      }
      @media (max-height: 540px) {
        #game-hud #btn-autocam .ut-cam-lbl {
          font-size: 10px !important;
        }
      }
    `;
    document.head.appendChild(st);
  }

  function applyBodyComfortClass() {
    document.body.classList.toggle('ut-comfort-on', !!comfortMode);
  }
  applyBodyComfortClass();

  // -----------------------------------------------------------------------
  // 2. PERLUAS ARENA (+14%), PERLEBAR JALAN (+22%) & LANDAIKAN BUKIT (-38%)
  // -----------------------------------------------------------------------
  const LAYOUT_SPREAD = 1.12;
  const ISLAND_EXPAND = 1.15;
  const ROAD_WIDEN = 1.22;

  if (typeof buildPathLayout === 'function') {
    const _origBuildPathLayout = buildPathLayout;
    buildPathLayout = function (themeId) {
      _origBuildPathLayout(themeId);
      if (currentBoardMode !== 'klasik' && Array.isArray(tilePositions) && tilePositions.length === 100) {
        const widerPts = tilePositions.map(p => new THREE.Vector3(
          p.x * LAYOUT_SPREAD,
          0.34 + (p.y - 0.34) * 0.62,
          p.z * LAYOUT_SPREAD
        ));
        currentPathCurve = new THREE.CatmullRomCurve3(widerPts, false, 'centripetal', 0.45);
        tilePositions = currentPathCurve.getSpacedPoints(99);
      }
    };
  }

  if (typeof isNearPathXZ === 'function') {
    const _origIsNearPath = isNearPathXZ;
    isNearPathXZ = function (x, z, minDist = 1.75) {
      return _origIsNearPath(x, z, Math.max(minDist || 1.75, 2.20));
    };
  }

  if (typeof getTerrainHeightAt === 'function') {
    const _origTerrainH = getTerrainHeightAt;
    getTerrainHeightAt = function (themeId, x, z, r) {
      const h = _origTerrainH(themeId, x, z, r);
      return h > 0 ? h * 0.72 : h * 0.85;
    };
  }

  if (typeof createRoadRibbonGeometry === 'function') {
    const _origCreateRibbon = createRoadRibbonGeometry;
    createRoadRibbonGeometry = function (curve, segments = 240, halfWidth = 0.88, thickness = 0.26) {
      return _origCreateRibbon(curve, segments, halfWidth * ROAD_WIDEN, thickness);
    };
  }

  function widenRaceStartFinishGates() {
    if (typeof scene === 'undefined' || !scene) return;
    const rg = scene.getObjectByName('ut3d_race_structures');
    if (!rg) return;
    rg.children.forEach(ch => {
      if (!ch.userData._comfortWidened) {
        ch.scale.x *= 1.16;
        ch.userData._comfortWidened = true;
      }
    });
  }

  if (typeof buildBoard === 'function') {
    const _origBuildBoardCam = buildBoard;
    buildBoard = function (theme) {
      _origBuildBoardCam(theme);
      if (currentBoardMode !== 'klasik') {
        if (typeof boardGroup !== 'undefined' && boardGroup) {
          boardGroup.children.forEach(obj => {
            if (obj.isMesh && obj.geometry && obj.geometry.type === 'PlaneGeometry') {
              obj.scale.set(1.14, 1.0, 1.14);
            }
          });
        }
        if (typeof gatesGroup !== 'undefined' && gatesGroup) {
          gatesGroup.children.forEach(g => {
            g.scale.x = 1.24;
          });
        }
      }
      widenRaceStartFinishGates();
    };
  }

  function expandWorldAndLandmarks() {
    if (typeof worldGroup !== 'undefined' && worldGroup) {
      worldGroup.children.forEach(obj => {
        if (obj.isPoints || obj.userData._comfortExpanded) return;
        const rXZ = Math.hypot(obj.position.x, obj.position.z);
        if (rXZ < 0.05 && obj.position.y < 1.5) {
          const isFlatRotated = Math.abs(Math.abs(obj.rotation.x) - Math.PI / 2) < 0.25;
          if (isFlatRotated) {
            obj.scale.x *= ISLAND_EXPAND;
            obj.scale.y *= ISLAND_EXPAND;
          } else {
            obj.scale.x *= ISLAND_EXPAND;
            obj.scale.z *= ISLAND_EXPAND;
          }
          obj.userData._comfortExpanded = true;
        } else if (rXZ >= 11.0 && obj.position.y < 11.5) {
          obj.position.x *= LAYOUT_SPREAD;
          obj.position.z *= LAYOUT_SPREAD;
          obj.userData._comfortExpanded = true;
        }
      });
    }

    if (typeof orbitObjects !== 'undefined' && Array.isArray(orbitObjects)) {
      orbitObjects.forEach(obj => {
        if (obj && obj.userData && obj.userData.radius && !obj.userData._comfortOrbited) {
          obj.userData.radius *= LAYOUT_SPREAD;
          obj.userData._comfortOrbited = true;
        }
      });
    }
  }

  function expandCustomArenaGimmicks() {
    if (typeof scene === 'undefined' || !scene) return;
    const gim = scene.getObjectByName('ut3d_mega_gimmicks');
    if (!gim) return;
    gim.children.forEach(obj => {
      if (obj.userData._comfortNudged) return;
      const rXZ = Math.hypot(obj.position.x, obj.position.z);
      if (rXZ >= 11.4) {
        obj.position.x *= 1.11;
        obj.position.z *= 1.11;
        if (typeof obj.userData.baseX === 'number') obj.userData.baseX *= 1.11;
        if (typeof obj.userData.baseZ === 'number') obj.userData.baseZ *= 1.11;
        obj.userData._comfortNudged = true;
      }
    });
  }

  if (typeof buildEnvironment === 'function') {
    const _origBuildEnvCam = buildEnvironment;
    buildEnvironment = function (theme) {
      _origBuildEnvCam(theme);
      expandWorldAndLandmarks();
    };
  }

  // -----------------------------------------------------------------------
  // 3. BERSIHKAN KEBISINGAN VISUAL (GARIS HALUS & PARTIKEL LEMBUT)
  // -----------------------------------------------------------------------
  function applyComfortVisualSoftening() {
    applyBodyComfortClass();

    [typeof laddersGroup !== 'undefined' ? laddersGroup : null, typeof snakesGroup !== 'undefined' ? snakesGroup : null].forEach(grp => {
      if (!grp) return;
      grp.traverse(obj => {
        if (!obj.isMesh || !obj.geometry || !obj.material) return;
        if (obj.geometry.type === 'TubeGeometry' && obj.material.transparent) {
          if (obj.userData._origOp === undefined) obj.userData._origOp = obj.material.opacity;
          obj.material.opacity = comfortMode ? Math.min(0.20, obj.userData._origOp) : obj.userData._origOp;
          obj.material.needsUpdate = true;
        } else if (
          (obj.geometry.type === 'SphereGeometry' || obj.geometry.type === 'OctahedronGeometry') &&
          obj.geometry.parameters &&
          obj.geometry.parameters.radius >= 0.08 &&
          obj.geometry.parameters.radius <= 0.115 &&
          obj.children.length === 0
        ) {
          obj.scale.setScalar(comfortMode ? 0.52 : 1.0);
        }
      });
    });

    if (typeof ambientParticles !== 'undefined' && Array.isArray(ambientParticles)) {
      ambientParticles.forEach(pts => {
        if (!pts || !pts.material) return;
        if (pts.userData._origOp === undefined) {
          pts.userData._origOp = pts.material.opacity;
          pts.userData._origSz = pts.material.size;
        }
        pts.material.opacity = comfortMode ? pts.userData._origOp * 0.45 : pts.userData._origOp;
        pts.material.size = comfortMode ? pts.userData._origSz * 0.78 : pts.userData._origSz;
        pts.material.needsUpdate = true;
      });
    }

    if (typeof scene !== 'undefined' && scene) {
      const wg = scene.getObjectByName('ut3d_dynamic_weather');
      if (wg) {
        wg.children.forEach(ch => {
          if (ch.isPoints && ch.material) {
            if (ch.userData._origOp === undefined) ch.userData._origOp = ch.material.opacity;
            ch.material.opacity = comfortMode ? ch.userData._origOp * 0.42 : ch.userData._origOp;
            ch.material.needsUpdate = true;
          }
        });
      }
    }
  }

  if (typeof applyTheme === 'function') {
    const _origApplyThemeComf = applyTheme;
    applyTheme = function (themeId) {
      _origApplyThemeComf(themeId);
      expandCustomArenaGimmicks();
      widenRaceStartFinishGates();
      applyComfortVisualSoftening();
    };
  }

  if (typeof buildLadders === 'function') {
    const _origBLComf = buildLadders;
    buildLadders = function (theme) {
      _origBLComf(theme);
      applyComfortVisualSoftening();
    };
  }

  if (typeof buildSnakes === 'function') {
    const _origBSComf = buildSnakes;
    buildSnakes = function (theme) {
      _origBSComf(theme);
      applyComfortVisualSoftening();
    };
  }

  // -----------------------------------------------------------------------
  // 4. SISTEM 3 MODE KAMERA + PERPINDAHAN SUDUT INSTAN SAAT DIKETUK DI GAME
  // -----------------------------------------------------------------------
  const _santaiCamPos = new THREE.Vector3();
  const _santaiLookPos = new THREE.Vector3();

  if (typeof initThree === 'function') {
    const _origInitThreeComf = initThree;
    initThree = function () {
      _origInitThreeComf();
      if (typeof controls !== 'undefined' && controls) {
        controls.maxDistance = 56;
        controls.dampingFactor = 0.08;
      }
    };
  }

  if (typeof resetCameraView === 'function') {
    resetCameraView = function () {
      const isPortrait = window.innerHeight > window.innerWidth;
      isChaseCam = false;
      targetFov = 45;
      controlsTargetPos.set(0, 0.5, 0);
      cameraTargetPos.set(0, isPortrait ? 26.8 : 21.2, isPortrait ? 28.8 : 23.2);
      isCameraLerping = true;
    };
  }

  if (typeof updateChaseCamera === 'function') {
    const _origChaseCam = updateChaseCamera;
    updateChaseCamera = function (player, forwardDir, extraFov = 0) {
      if (camMode === 'papan') {
        isChaseCam = false;
        return;
      }
      if (camMode === 'pov') {
        return _origChaseCam(player, forwardDir, comfortMode ? 0 : extraFov);
      }
      if (!autoCamera || !player || !player.mesh) return;
      isChaseCam = true;
      isCameraLerping = true;

      const isPortrait = window.innerHeight > window.innerWidth;
      const offY = isPortrait ? 14.2 : 11.0;
      const offZ = isPortrait ? 14.8 : 11.8;
      targetFov = 45;

      const pos = player.mesh.position;
      _santaiCamPos.set(pos.x * 0.80, Math.max(5.5, pos.y + offY), pos.z * 0.82 + offZ);
      _santaiLookPos.set(pos.x * 0.86, pos.y + 0.35, pos.z * 0.86);

      cameraTargetPos.lerp(_santaiCamPos, 0.08);
      controlsTargetPos.lerp(_santaiLookPos, 0.10);
    };
  }

  if (typeof focusCameraOn === 'function') {
    const _origFocusCam = focusCameraOn;
    focusCameraOn = function (targetVec, offset) {
      if (suppressCameraFocus || camMode === 'papan') return;
      if (camMode === 'santai') {
        if (!autoCamera || !targetVec) return;
        isChaseCam = false;
        targetFov = 45;
        const isPortrait = window.innerHeight > window.innerWidth;
        const offY = isPortrait ? 14.2 : 11.0;
        const offZ = isPortrait ? 14.8 : 11.8;
        controlsTargetPos.set(targetVec.x * 0.84, targetVec.y + 0.35, targetVec.z * 0.84);
        cameraTargetPos.set(targetVec.x * 0.80, Math.max(5.8, targetVec.y + offY), targetVec.z * 0.82 + offZ);
        isCameraLerping = true;
        return;
      }
      return _origFocusCam(targetVec, offset);
    };
  }

  // Geser kamera SEGERA saat pemain mengganti mode di tengah permainan!
  function applyImmediateCameraAngle() {
    const hud = document.getElementById('game-hud');
    const inGame = !!(hud && !hud.classList.contains('hidden'));
    if (!inGame || (typeof isBattleVSActive !== 'undefined' && isBattleVSActive)) return;

    if (camMode === 'papan') {
      if (typeof resetCameraView === 'function') resetCameraView();
      return;
    }

    const activeP = (Array.isArray(players) && players[currentPlayerIdx]) ? players[currentPlayerIdx] : null;
    if (!activeP || !activeP.mesh) return;
    const pos = activeP.mesh.position;

    if (camMode === 'santai') {
      isChaseCam = false;
      targetFov = 45;
      const isPortrait = window.innerHeight > window.innerWidth;
      const offY = isPortrait ? 14.2 : 11.0;
      const offZ = isPortrait ? 14.8 : 11.8;
      controlsTargetPos.set(pos.x * 0.84, pos.y + 0.35, pos.z * 0.84);
      cameraTargetPos.set(pos.x * 0.80, Math.max(5.8, pos.y + offY), pos.z * 0.82 + offZ);
      isCameraLerping = true;
    } else if (camMode === 'pov') {
      isChaseCam = false;
      targetFov = 46;
      const yaw = activeP.mesh.rotation ? activeP.mesh.rotation.y : 0;
      const fx = Math.sin(yaw), fz = Math.cos(yaw);
      controlsTargetPos.set(pos.x + fx * 2.4, pos.y + 0.7, pos.z + fz * 2.4);
      cameraTargetPos.set(pos.x - fx * 5.6, Math.max(pos.y + 2.2, pos.y + 3.4), pos.z - fz * 5.6);
      isCameraLerping = true;
    }
  }

  if (typeof relocateOneSnakeAfterRound === 'function') {
    const _origRelocComf = relocateOneSnakeAfterRound;
    relocateOneSnakeAfterRound = async function () {
      if (camMode !== 'pov') suppressCameraFocus = true;
      try { return await _origRelocComf(); }
      finally { suppressCameraFocus = false; }
    };
  }

  if (typeof startGame === 'function') {
    const _origStartComf = startGame;
    startGame = function (mabarData = null) {
      autoCamera = camMode !== 'papan';
      _origStartComf(mabarData);
      bindCamCycleButton();
      applyComfortVisualSoftening();
      if (camMode === 'papan' && typeof resetCameraView === 'function') {
        resetCameraView();
      }
    };
  }

  // -----------------------------------------------------------------------
  // 5. REDAM GETAR LAYAR (SCREEN SHAKE) & ZOOM MENDADAK SAAT MODE NYAMAN ON
  // -----------------------------------------------------------------------
  function comfortGuardLoop() {
    requestAnimationFrame(comfortGuardLoop);
    if (comfortMode) {
      if (typeof screenShake !== 'undefined' && screenShake > 0) {
        screenShake = 0;
      }
      if (typeof targetFov !== 'undefined' && !isBattleVSActive) {
        if (targetFov < 41) targetFov = 41;
        if (targetFov > 46) targetFov = 46;
      }
    }
  }
  requestAnimationFrame(comfortGuardLoop);

  // -----------------------------------------------------------------------
  // 6. SINKRONISASI TOMBOL HUD (#btn-autocam) & KARTU PENGATURAN TAB ARENA
  // -----------------------------------------------------------------------
  function setCamMode(nextMode, silent = false) {
    if (!['santai', 'papan', 'pov'].includes(nextMode)) return;
    camMode = nextMode;
    autoCamera = camMode !== 'papan';
    try { localStorage.setItem('ut3d_cam_mode', camMode); } catch (e) {}
    applyImmediateCameraAngle();
    syncCameraAndComfortUI();
    if (!silent && typeof showToast === 'function') {
      const msgMap = {
        santai: '🎥 Kamera Santai (Anti-Pusing): Ikuti halus tanpa berputar!',
        papan:  '🗺️ Kamera Papan Penuh: Kamera diam lega, bebas putar manual!',
        pov:    '🏎️ Kamera POV Balap: Ikuti dekat di belakang karakter!'
      };
      showToast(msgMap[camMode]);
    }
  }

  function syncCameraAndComfortUI() {
    const hudBtn = document.getElementById('btn-autocam');
    if (hudBtn) {
      const cfg = {
        santai: { icon: '🎥', label: 'Santai', grad: 'from-emerald-400 to-green-500' },
        papan:  { icon: '🗺️', label: 'Papan',  grad: 'from-sky-400 to-blue-600' },
        pov:    { icon: '🏎️', label: 'POV',    grad: 'from-amber-400 to-orange-500' }
      }[camMode] || { icon: '🎥', label: 'Santai', grad: 'from-emerald-400 to-green-500' };

      hudBtn.className = `btn-juicy bg-gradient-to-b ${cfg.grad} text-white px-2.5 sm:px-3.5 h-10 sm:h-11 rounded-2xl border-2 border-white flex items-center gap-1 font-extrabold text-xs sm:text-sm`;
      hudBtn.innerHTML = `<span>${cfg.icon}</span><span class="ut-cam-lbl">${cfg.label}</span>`;
      hudBtn.title = `Mode Kamera: ${cfg.label} (Ketuk untuk ganti)`;
    }

    ['santai', 'papan', 'pov'].forEach(mid => {
      const b = document.getElementById(`btn-cam-mode-${mid}`);
      if (!b) return;
      const active = camMode === mid;
      b.className = `btn-juicy flex-1 py-1.5 px-1.5 rounded-xl text-[11px] font-black border-2 transition ${
        active
          ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white border-white ring-2 ring-amber-300 shadow'
          : 'bg-white text-indigo-950 border-slate-200'
      }`;
    });

    const comfBtn = document.getElementById('btn-toggle-comfort');
    if (comfBtn) {
      comfBtn.textContent = comfortMode ? '😌 Mode Nyaman (No Getar): ON' : '💥 Efek Penuh (Getar & Kilat): ON';
      comfBtn.className = `btn-juicy w-full py-1.5 px-2.5 rounded-xl text-[11px] font-black border transition ${
        comfortMode
          ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
          : 'bg-amber-100 text-amber-950 border-amber-300'
      }`;
    }
  }

  function bindCamCycleButton() {
    const hudBtn = document.getElementById('btn-autocam');
    if (!hudBtn) return;
    hudBtn.onclick = () => {
      if (typeof sfx !== 'undefined') sfx.playClick();
      const order = ['santai', 'papan', 'pov'];
      const next = order[(order.indexOf(camMode) + 1) % order.length];
      setCamMode(next, false);
    };
    syncCameraAndComfortUI();
  }

  if (typeof bindUIEvents === 'function') {
    const _origBindUIComf = bindUIEvents;
    bindUIEvents = function () {
      _origBindUIComf();
      bindCamCycleButton();
    };
  }

  function injectComfortCardUI() {
    if (document.getElementById('ut-comfort-cam-card')) return;
    const anchor = document.getElementById('ut-mech-selector-card') || document.getElementById('mood-selector-bar') || document.getElementById('arena-hero-card');
    if (!anchor) return;

    const card = document.createElement('div');
    card.id = 'ut-comfort-cam-card';
    card.className = 'mt-2.5 p-2.5 rounded-2xl bg-emerald-50/90 backdrop-blur-sm border-2 border-emerald-200 shadow-sm space-y-2';
    card.innerHTML = `
      <div class="flex items-center justify-between gap-2 px-0.5">
        <span class="text-[11px] font-black text-emerald-950 uppercase tracking-wide">👀 Kamera & Anti-Pusing</span>
        <span class="text-[10px] font-bold text-emerald-700">Jalan lebar & stabil</span>
      </div>
      <div class="flex items-center gap-1.5">
        <button id="btn-cam-mode-santai" type="button">🎥 Santai</button>
        <button id="btn-cam-mode-papan" type="button">🗺️ Papan Penuh</button>
        <button id="btn-cam-mode-pov" type="button">🏎️ POV Balap</button>
      </div>
      <button id="btn-toggle-comfort" type="button"></button>
    `;
    anchor.insertAdjacentElement('afterend', card);

    document.getElementById('btn-cam-mode-santai').onclick = () => { if (typeof sfx !== 'undefined') sfx.playClick(); setCamMode('santai'); };
    document.getElementById('btn-cam-mode-papan').onclick = () => { if (typeof sfx !== 'undefined') sfx.playClick(); setCamMode('papan'); };
    document.getElementById('btn-cam-mode-pov').onclick = () => { if (typeof sfx !== 'undefined') sfx.playClick(); setCamMode('pov'); };

    document.getElementById('btn-toggle-comfort').onclick = () => {
      if (typeof sfx !== 'undefined') sfx.playClick();
      comfortMode = !comfortMode;
      try { localStorage.setItem('ut3d_comfort_mode', comfortMode ? '1' : '0'); } catch (e) {}
      applyComfortVisualSoftening();
      syncCameraAndComfortUI();
      showToast(comfortMode ? '😌 Mode Nyaman AKTIF (No getar & visual lebih tenang)!' : '💥 Mode Efek Penuh AKTIF!');
    };

    syncCameraAndComfortUI();
  }

  window.addEventListener('load', () => {
    setTimeout(() => {
      autoCamera = camMode !== 'papan';
      bindCamCycleButton();
      injectComfortCardUI();
      expandWorldAndLandmarks();
      expandCustomArenaGimmicks();
      widenRaceStartFinishGates();
      applyComfortVisualSoftening();
      syncCameraAndComfortUI();
    }, 460);
  });

  window.setComfortCamMode = setCamMode;
})();
