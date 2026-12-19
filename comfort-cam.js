// =========================================================================
// COMFORT-CAM.JS V2.2 — KAMERA ANTI-PUSING (SANTAI / POV / PAPAN)
// + ANTI-KETUTUPAN JEMBATAN/FINISH + X-RAY RINGAN (200MS) + SUPPORT 100-150 KOTAK
// =========================================================================
(function applyComfortCameraV22() {
  if (window.__UT3D_COMFORT_CAM_LOADED) return;
  window.__UT3D_COMFORT_CAM_LOADED = true;

  const VALID_MODES = ['santai', 'pov', 'papan'];
  let camMode = (() => {
    try {
      const saved = localStorage.getItem('ut3d_cam_mode');
      return VALID_MODES.includes(saved) ? saved : 'santai';
    } catch (e) { return 'santai'; }
  })();

  const comfortMode = true;
  const _santaiCamPos = new THREE.Vector3();
  const _santaiLookPos = new THREE.Vector3();
  const _povCamOut = new THREE.Vector3();
  const _povLookOut = new THREE.Vector3();

  // -----------------------------------------------------------------------
  // 1. HELPER DETEKSI JEMBATAN ATAS & PENGHALANG (DINAMIS 100–150 KOTAK)
  // -----------------------------------------------------------------------
  function getOverheadRoadY(x, z, py) {
    if (typeof tilePositions === 'undefined' || !Array.isArray(tilePositions) || tilePositions.length < 20) return null;
    const len = tilePositions.length;
    let lowestCeil = null;
    for (let i = 0; i < len; i += 2) {
      const tp = tilePositions[i];
      if (tp.y > py + 1.35 && Math.hypot(tp.x - x, tp.z - z) < 2.8) {
        if (lowestCeil === null || tp.y < lowestCeil) lowestCeil = tp.y;
      }
    }
    return lowestCeil;
  }

  function isLineBlockedByUpperTrack(camP, tgtP) {
    if (typeof tilePositions === 'undefined' || !Array.isArray(tilePositions) || tilePositions.length < 20) return false;
    const len = tilePositions.length;
    const topTile = tilePositions[len - 1];

    for (let s = 1; s <= 3; s++) {
      const u = s * 0.25;
      const sx = tgtP.x + (camP.x - tgtP.x) * u;
      const sy = tgtP.y + 0.7 + (camP.y - (tgtP.y + 0.7)) * u;
      const sz = tgtP.z + (camP.z - tgtP.z) * u;

      // Terhalang Menara / Gerbang FINISH di Kotak Terakhir
      if (tgtP.y < topTile.y - 0.6 && Math.hypot(sx - topTile.x, sz - topTile.z) < 3.4 && sy < topTile.y + 3.6) {
        return true;
      }
      // Terhalang jalur lantai atas / jembatan layang
      for (let i = 0; i < len; i += 3) {
        const tp = tilePositions[i];
        if (tp.y > tgtP.y + 1.1 && Math.hypot(sx - tp.x, sz - tp.z) < 2.2 && Math.abs(sy - tp.y) < 1.85) {
          return true;
        }
      }
    }
    return false;
  }

  function computeClearPovCamera(pos, fx, fz) {
    const overheadY = getOverheadRoadY(pos.x, pos.z, pos.y);
    let dist = 5.2;
    let camH = 3.1;

    // 1. Jika tepat di bawah jembatan/lantai 2 -> merunduk masuk kolong bersama karakter
    if (overheadY !== null) {
      dist = 3.45;
      camH = Math.max(1.35, Math.min(2.15, overheadY - pos.y - 0.68));
      _povCamOut.set(pos.x - fx * dist, pos.y + camH, pos.z - fz * dist);
      _povLookOut.set(pos.x + fx * 2.2, pos.y + 0.60, pos.z + fz * 2.2);
      return;
    }

    // 2. Uji posisi POV normal; geser keluar arena jika terhalang menara/jalur atas
    _povCamOut.set(pos.x - fx * dist, Math.max(pos.y + 2.0, pos.y + camH), pos.z - fz * dist);
    if (isLineBlockedByUpperTrack(_povCamOut, pos)) {
      const rLen = Math.hypot(pos.x, pos.z);
      if (rLen > 1.2) {
        const ox = pos.x / rLen, oz = pos.z / rLen;
        const bx = -fx * 0.45 + ox * 0.85;
        const bz = -fz * 0.45 + oz * 0.85;
        const bLen = Math.hypot(bx, bz) || 1;
        _povCamOut.set(pos.x + (bx / bLen) * 4.4, pos.y + 2.65, pos.z + (bz / bLen) * 4.4);
      }
      if (isLineBlockedByUpperTrack(_povCamOut, pos)) {
        _povCamOut.set(pos.x - fx * 3.1, pos.y + 2.15, pos.z - fz * 3.1);
      }
    }
    _povLookOut.set(pos.x + fx * 2.3, pos.y + 0.68, pos.z + fz * 2.3);
  }

  function computeClearSantaiCamera(targetVec) {
    const isPortrait = window.innerHeight > window.innerWidth;
    const offY = isPortrait ? 14.5 : 11.4;
    const offZ = isPortrait ? 15.2 : 12.2;
    _santaiCamPos.set(targetVec.x * 0.82, Math.max(6.2, targetVec.y + offY), targetVec.z * 0.82 + offZ);
    if (isLineBlockedByUpperTrack(_santaiCamPos, targetVec)) {
      _santaiCamPos.set(targetVec.x * 0.90, Math.max(10.5, targetVec.y + offY + 4.8), targetVec.z * 0.90 + offZ * 0.62);
    }
    _santaiLookPos.set(targetVec.x * 0.88, targetVec.y + 0.45, targetVec.z * 0.88);
  }

  // -----------------------------------------------------------------------
  // 2. OVERRIDE KAMERA IKUTI & FOKUS (SANTAI / POV / PAPAN)
  // -----------------------------------------------------------------------
  if (typeof updateChaseCamera === 'function') {
    updateChaseCamera = function (player, forwardDir, extraFov = 0) {
      if (camMode === 'papan') {
        isChaseCam = false;
        return;
      }
      if (!autoCamera || !player || !player.mesh) return;
      isChaseCam = true;
      isCameraLerping = true;

      const pos = player.mesh.position;
      if (camMode === 'pov') {
        const fwd = forwardDir ? forwardDir.clone() : new THREE.Vector3(0, 0, 1);
        fwd.y = 0;
        if (fwd.lengthSq() < 0.001) fwd.set(0, 0, 1); else fwd.normalize();
        targetFov = comfortMode ? 45 : (46 + Math.min(4, extraFov * 0.35));
        computeClearPovCamera(pos, fwd.x, fwd.z);
        cameraTargetPos.lerp(_povCamOut, 0.14);
        controlsTargetPos.lerp(_povLookOut, 0.16);
        return;
      }

      targetFov = 45;
      computeClearSantaiCamera(pos);
      cameraTargetPos.lerp(_santaiCamPos, 0.09);
      controlsTargetPos.lerp(_santaiLookPos, 0.11);
    };
  }

  if (typeof focusCameraOn === 'function') {
    const _origFocusCam = focusCameraOn;
    focusCameraOn = function (targetVec, offset) {
      if ((typeof suppressCameraFocus !== 'undefined' && suppressCameraFocus) || camMode === 'papan') return;
      if (camMode === 'santai') {
        if (!autoCamera || !targetVec) return;
        isChaseCam = false;
        targetFov = 45;
        computeClearSantaiCamera(targetVec);
        controlsTargetPos.copy(_santaiLookPos);
        cameraTargetPos.copy(_santaiCamPos);
        isCameraLerping = true;
        return;
      }
      return _origFocusCam(targetVec, offset);
    };
  }

  function applyImmediateCameraAngle() {
    const hud = document.getElementById('game-hud');
    const inGame = !!(hud && !hud.classList.contains('hidden'));
    if (!inGame || (typeof isBattleVSActive !== 'undefined' && isBattleVSActive)) return;

    if (camMode === 'papan') {
      if (typeof resetCameraView === 'function') resetCameraView();
      return;
    }

    const activeP = (typeof players !== 'undefined' && Array.isArray(players) && players[currentPlayerIdx])
      ? players[currentPlayerIdx] : null;
    if (!activeP || !activeP.mesh) return;
    const pos = activeP.mesh.position;

    if (camMode === 'santai') {
      isChaseCam = false;
      targetFov = 45;
      computeClearSantaiCamera(pos);
      controlsTargetPos.copy(_santaiLookPos);
      cameraTargetPos.copy(_santaiCamPos);
      isCameraLerping = true;
    } else if (camMode === 'pov') {
      isChaseCam = false;
      targetFov = 46;
      const yaw = activeP.mesh.rotation ? activeP.mesh.rotation.y : 0;
      computeClearPovCamera(pos, Math.sin(yaw), Math.cos(yaw));
      controlsTargetPos.copy(_povLookOut);
      cameraTargetPos.copy(_povCamOut);
      isCameraLerping = true;
    }
  }

  // -----------------------------------------------------------------------
  // 3. TOMBOL PILIH MODE KAMERA (#btn-autocam DI HUD)
  // -----------------------------------------------------------------------
  function updateCamButtonUI() {
    const btn = document.getElementById('btn-autocam');
    if (!btn) return;
    if (camMode === 'santai') {
      btn.innerHTML = '<span>🎥</span><span class="hidden sm:inline">Santai</span>';
      btn.className = 'btn-juicy bg-gradient-to-b from-emerald-400 to-green-500 text-white px-2.5 sm:px-3.5 h-10 sm:h-11 rounded-2xl border-2 border-white flex items-center gap-1 font-extrabold text-xs sm:text-sm';
    } else if (camMode === 'pov') {
      btn.innerHTML = '<span>🏎️</span><span class="hidden sm:inline">POV</span>';
      btn.className = 'btn-juicy bg-gradient-to-b from-amber-400 to-orange-500 text-white px-2.5 sm:px-3.5 h-10 sm:h-11 rounded-2xl border-2 border-white flex items-center gap-1 font-extrabold text-xs sm:text-sm';
    } else {
      btn.innerHTML = '<span>🗺️</span><span class="hidden sm:inline">Papan</span>';
      btn.className = 'btn-juicy bg-gradient-to-b from-sky-400 to-indigo-500 text-white px-2.5 sm:px-3.5 h-10 sm:h-11 rounded-2xl border-2 border-white flex items-center gap-1 font-extrabold text-xs sm:text-sm';
    }
  }

  function setCamMode(mode, silent = false) {
    camMode = VALID_MODES.includes(mode) ? mode : 'santai';
    try { localStorage.setItem('ut3d_cam_mode', camMode); } catch (e) {}
    if (typeof autoCamera !== 'undefined') autoCamera = (camMode !== 'papan');
    updateCamButtonUI();
    applyImmediateCameraAngle();
    if (!silent && typeof showToast === 'function') {
      const labels = {
        santai: '🎥 Kamera Santai — Halus & Anti-Pusing!',
        pov:    '🏎️ Kamera POV — Ikuti Karakter dari Belakang!',
        papan:  '🗺️ Kamera Papan Penuh — Lihat Seluruh Arena!'
      };
      showToast(labels[camMode]);
    }
  }

  function bindCamButton() {
    const oldBtn = document.getElementById('btn-autocam');
    if (!oldBtn || oldBtn.dataset.comfortBound) return;
    const btn = oldBtn.cloneNode(true);
    btn.dataset.comfortBound = '1';
    oldBtn.parentNode.replaceChild(btn, oldBtn);
    btn.addEventListener('click', () => {
      if (typeof sfx !== 'undefined' && sfx.playClick) sfx.playClick();
      const next = VALID_MODES[(VALID_MODES.indexOf(camMode) + 1) % VALID_MODES.length];
      setCamMode(next, false);
    });
    if (typeof autoCamera !== 'undefined') autoCamera = (camMode !== 'papan');
    updateCamButtonUI();
  }

  window.addEventListener('load', () => setTimeout(bindCamButton, 260));

  // -----------------------------------------------------------------------
  // 4. AUTO-TRANSPARAN PENGHALANG (X-RAY RINGAN 200MS) + PENANDA KARAKTER
  // -----------------------------------------------------------------------
  const _occRay = new THREE.Raycaster();
  const _occDir = new THREE.Vector3();
  const _occTarget = new THREE.Vector3();
  const _fadedMaterials = new Map();
  let _xrayBeacon = null;
  let _lastOccCheck = 0;

  function ensureXrayBeacon() {
    if (_xrayBeacon || typeof scene === 'undefined' || !scene) return _xrayBeacon;
    const g = new THREE.Group();
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.42, 0.56, 18),
      new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.92, side: THREE.DoubleSide, depthTest: false })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.renderOrder = 998;
    const dot = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.18, 0),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.95, depthTest: false })
    );
    dot.position.y = 1.65;
    dot.renderOrder = 998;
    g.add(ring, dot);
    g.userData.dot = dot;
    g.visible = false;
    scene.add(g);
    _xrayBeacon = g;
    return g;
  }

  function restoreAllFadedMaterials() {
    if (!_fadedMaterials.size) return;
    _fadedMaterials.forEach((orig, mat) => {
      if (!mat) return;
      mat.opacity = orig.opacity;
      mat.depthWrite = orig.depthWrite;
      if (mat.transparent !== orig.transparent) {
        mat.transparent = orig.transparent;
        mat.needsUpdate = true;
      }
    });
    _fadedMaterials.clear();
  }

  function markObjectForFade(obj, opacityVal, nextFadeMap) {
    if (!obj) return;
    obj.traverse(ch => {
      if (!ch.isMesh || !ch.material) return;
      const mats = Array.isArray(ch.material) ? ch.material : [ch.material];
      mats.forEach(m => {
        if (!m || m.opacity === undefined) return;
        const prev = nextFadeMap.get(m);
        if (prev === undefined || opacityVal < prev) nextFadeMap.set(m, opacityVal);
      });
    });
  }

  function findGroupDirectChild(obj, rootGroup) {
    let cur = obj;
    while (cur && cur.parent && cur.parent !== rootGroup) cur = cur.parent;
    return (cur && cur.parent === rootGroup) ? cur : obj;
  }

  function occlusionXrayLoop(now) {
    requestAnimationFrame(occlusionXrayLoop);

    // Redam screenShake berlebih agar tetap nyaman di mata
    if (comfortMode && typeof screenShake !== 'undefined' && screenShake > 0.14) {
      screenShake = 0.14;
    }

    if (_xrayBeacon && _xrayBeacon.visible && _xrayBeacon.userData.dot) {
      _xrayBeacon.userData.dot.rotation.y = now * 0.005;
      _xrayBeacon.userData.dot.position.y = 1.62 + Math.sin(now * 0.008) * 0.14;
    }

    // Interval 200ms (ringan & tidak membebani CPU HP)
    if (now - _lastOccCheck < 200) return;
    _lastOccCheck = now;

    const hud = document.getElementById('game-hud');
    const inGame = !!(hud && !hud.classList.contains('hidden'));
    const activeP = (inGame && typeof players !== 'undefined' && Array.isArray(players)) ? players[currentPlayerIdx] : null;
    const skip = !activeP || !activeP.mesh || typeof camera === 'undefined' || !camera ||
      (typeof isBattleVSActive !== 'undefined' && isBattleVSActive) ||
      (typeof isShakingDice !== 'undefined' && isShakingDice);

    if (skip) {
      restoreAllFadedMaterials();
      if (_xrayBeacon) _xrayBeacon.visible = false;
      return;
    }

    const raceGrp = scene.getObjectByName('ut3d_race_structures');
    const archGrp = scene.getObjectByName('ut3d_track_architecture');
    const gGrp = typeof gatesGroup !== 'undefined' ? gatesGroup : null;
    const tGrp = typeof trophyGroup !== 'undefined' ? trophyGroup : null;
    // Hanya cek struktur penghalang besar (bukan boardGroup 150 kotak!)
    const targets = [raceGrp, archGrp, gGrp, tGrp].filter(Boolean);
    if (!targets.length) return;

    const nextFadeMap = new Map();
    const pPos = activeP.mesh.position;
    let isOccluded = false;

    _occTarget.set(pPos.x, pPos.y + 0.65, pPos.z);
    _occDir.subVectors(_occTarget, camera.position);
    const dist = _occDir.length();

    if (dist > 1.2) {
      _occDir.divideScalar(dist);
      _occRay.set(camera.position, _occDir);
      _occRay.near = 0.2;
      _occRay.far = dist - 0.65;

      const hits = _occRay.intersectObjects(targets, true);
      for (let i = 0; i < hits.length; i++) {
        const hitObj = hits[i].object;
        if (!hitObj || !hitObj.visible) continue;
        isOccluded = true;

        if (raceGrp && raceGrp.getObjectById(hitObj.id)) {
          markObjectForFade(findGroupDirectChild(hitObj, raceGrp), 0.16, nextFadeMap);
        } else if (gGrp && gGrp.getObjectById(hitObj.id)) {
          markObjectForFade(findGroupDirectChild(hitObj, gGrp), 0.16, nextFadeMap);
        } else if (tGrp && tGrp.getObjectById(hitObj.id)) {
          markObjectForFade(tGrp, 0.18, nextFadeMap);
        } else if (archGrp && archGrp.getObjectById(hitObj.id)) {
          markObjectForFade(findGroupDirectChild(hitObj, archGrp), 0.18, nextFadeMap);
        }
      }
    }

    // Pulihkan material yang sudah tidak menghalangi kamera
    _fadedMaterials.forEach((orig, mat) => {
      if (!nextFadeMap.has(mat)) {
        mat.opacity = orig.opacity;
        mat.depthWrite = orig.depthWrite;
        if (mat.transparent !== orig.transparent) {
          mat.transparent = orig.transparent;
          mat.needsUpdate = true;
        }
        _fadedMaterials.delete(mat);
      }
    });

    // Terapkan transparan pada material yang menghalangi
    nextFadeMap.forEach((targetOp, mat) => {
      if (!_fadedMaterials.has(mat)) {
        _fadedMaterials.set(mat, {
          transparent: mat.transparent,
          opacity: mat.opacity,
          depthWrite: mat.depthWrite
        });
        if (!mat.transparent) {
          mat.transparent = true;
          mat.needsUpdate = true;
        }
      }
      mat.depthWrite = false;
      mat.opacity = targetOp;
    });

    const beacon = ensureXrayBeacon();
    if (beacon) {
      beacon.visible = isOccluded;
      if (isOccluded) beacon.position.copy(pPos);
    }
  }
  requestAnimationFrame(occlusionXrayLoop);

  window.setComfortCamMode = setCamMode;
  window.getComfortCamMode = () => camMode;
})();
