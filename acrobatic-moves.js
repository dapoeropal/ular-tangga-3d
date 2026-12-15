// =========================================================================
// ACROBATIC-MOVES.JS — GERAKAN MENGHINDAR HALANGAN MULUS (DRIFT MOBIL,
// AERIAL SWOOP + BARREL ROLL TERBANG, SALTO 360° JALAN) + 8 GAYA SALIP KILAT
// =========================================================================
(function applyAcrobaticMovesAndVariedOvertake() {
  if (window.__UT3D_ACROBATIC_MOVES_LOADED) return;
  window.__UT3D_ACROBATIC_MOVES_LOADED = true;

  // Helper pembersih memori GPU untuk objek 3D sementara saat animasi salip
  function cleanupTempGroup(grp) {
    if (!grp) return;
    if (typeof scene !== 'undefined' && scene) scene.remove(grp);
    if (typeof window.disposeObject3D === 'function') {
      window.disposeObject3D(grp);
      return;
    }
    grp.traverse(o => {
      if (o.geometry) try { o.geometry.dispose(); } catch (e) {}
      if (o.material) {
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        mats.forEach(m => { try { m.dispose(); } catch (e) {} });
      }
    });
  }

  // Klasifikasi gaya gerak karakter (otomatis peka mode Kendaraan vs Robot Transformer!)
  function getMoveArchetype(player) {
    const ch = (player && player.char) || {};
    const id = ch.id || '';
    const evo = player ? (player.evoLevel || 0) : 0;

    if (ch.isCar || ch.isHotWheels || (ch.isTransformer && evo === 0)) {
      return 'vehicle';
    }
    if (
      ch.isDragon ||
      id === 'ironman' ||
      id === 'thor' ||
      (id === 'charmander' && evo > 0) ||
      (id === 'sasuke' && evo > 0) ||
      (id === 'bbb_taufan' && evo > 0)
    ) {
      return 'flyer';
    }
    if (ch.isGugu) return 'snowboard';
    return 'walker';
  }

  // Deteksi posisi halangan di sepanjang kurva agar gerakan menghindar 100% mulus
  function detectObstacleWindows(curve, stepTiles) {
    const events = [];
    if (!curve || !Array.isArray(stepTiles) || stepTiles.length < 2) return events;

    const lastTile = stepTiles[stepTiles.length - 1];
    const useJetpackChasm = typeof isJetpackChasmArena === 'function' && isJetpackChasmArena(currentThemeId);
    const samples = Math.max(28, stepTiles.length * 8);
    const hitList = [];

    function checkPointNearObstacle(pt) {
      if (Array.isArray(SNAKES)) {
        for (let i = 0; i < SNAKES.length; i++) {
          const sn = SNAKES[i];
          if (sn.start === lastTile) continue;
          const pH = getTilePosition(sn.start);
          if (Math.hypot(pt.x - pH.x, pt.z - pH.z) < 1.15) return { hit: true, ox: pH.x, oz: pH.z };
          if (!useJetpackChasm && typeof snakeCurves !== 'undefined' && snakeCurves[sn.start]) {
            const sc = snakeCurves[sn.start];
            for (let s = 1; s <= 14; s++) {
              const cp = sc.getPointAt(s / 14);
              if (Math.hypot(pt.x - cp.x, pt.z - cp.z) < 1.05 && Math.abs(pt.y - cp.y) < 1.35) {
                return { hit: true, ox: cp.x, oz: cp.z };
              }
            }
          }
        }
      }
      if (!useJetpackChasm && Array.isArray(LADDERS)) {
        for (let i = 0; i < LADDERS.length; i++) {
          const ld = LADDERS[i];
          if (ld.start === lastTile) continue;
          const pA = getTilePosition(ld.start);
          const pB = getTilePosition(ld.end);
          if (Math.hypot(pt.x - pA.x, pt.z - pA.z) < 1.12) return { hit: true, ox: pA.x, oz: pA.z };
          if (Math.hypot(pt.x - pB.x, pt.z - pB.z) < 1.08) return { hit: true, ox: pB.x, oz: pB.z };
          if (typeof distPointToSegmentXZ === 'function' && distPointToSegmentXZ(pt.x, pt.z, pA.x, pA.z, pB.x, pB.z) < 0.95) {
            const midY = (pA.y + pB.y) * 0.5;
            if (Math.abs(pt.y - midY) < 1.4) return { hit: true, ox: (pA.x + pB.x) * 0.5, oz: (pA.z + pB.z) * 0.5 };
          }
        }
      }
      return null;
    }

    for (let k = 1; k < samples - 1; k++) {
      const u = k / samples;
      if (u < 0.08 || u > 0.92) continue;
      const pt = curve.getPointAt(u);
      const res = checkPointNearObstacle(pt);
      if (res) hitList.push({ u, ox: res.ox, oz: res.oz });
    }

    if (!hitList.length) return events;

    // Gabungkan titik halangan yang berdekatan menjadi satu manuver utuh & mulus
    const minSepU = Math.max(0.14, 1.35 / Math.max(2, stepTiles.length));
    let cluster = [hitList[0]];
    const clusters = [];

    for (let i = 1; i < hitList.length; i++) {
      if (hitList[i].u - cluster[cluster.length - 1].u < minSepU) {
        cluster.push(hitList[i]);
      } else {
        clusters.push(cluster);
        cluster = [hitList[i]];
      }
    }
    clusters.push(cluster);

    clusters.forEach((cl, idx) => {
      const uCenter = (cl[0].u + cl[cl.length - 1].u) * 0.5;
      const rawHalf = Math.max((cl[cl.length - 1].u - cl[0].u) * 0.65, 0.85 / Math.max(2, stepTiles.length));
      const halfSpan = Math.min(0.24, Math.max(0.10, rawHalf));
      const uStart = Math.max(0.03, uCenter - halfSpan);
      const uEnd = Math.min(0.97, uCenter + halfSpan);
      if (uEnd - uStart < 0.08) return;

      // Pilih arah samping menghindar (untuk drift mobil / barrel roll terbang)
      const ptC = curve.getPointAt(uCenter);
      const tanC = curve.getTangentAt(uCenter);
      const rightX = Math.cos(Math.atan2(tanC.x, tanC.z));
      const rightZ = -Math.sin(Math.atan2(tanC.x, tanC.z));
      const dot = (cl[0].ox - ptC.x) * rightX + (cl[0].oz - ptC.z) * rightZ;
      const sideDir = Math.abs(dot) > 0.08 ? (dot > 0 ? -1 : 1) : (idx % 2 === 0 ? 1 : -1);

      events.push({ uStart, uEnd, sideDir, sfxPlayed: false, landDone: false });
    });

    return events;
  }

  // =======================================================================
  // 1. UPGRADE animateSmoothPath: DRIFT MOBIL • AERIAL SWOOP • SALTO 360°
  // =======================================================================
  const _prevSmoothPath = typeof animateSmoothPath === 'function' ? animateSmoothPath : null;

  animateSmoothPath = async function (player, stepTiles) {
    if (!player || !Array.isArray(stepTiles) || !stepTiles.length) {
      if (_prevSmoothPath) return await _prevSmoothPath(player, stepTiles);
      return;
    }

    await new Promise(resolve => {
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
      const obsWindows = detectObstacleWindows(curve, stepTiles);

      const arch = getMoveArchetype(player);
      const isVehicle = arch === 'vehicle';
      const isFlyer = arch === 'flyer';
      const isSnowboard = arch === 'snowboard';
      const isNarutoRunner = !!player.char.isNaruto;
      const isSpidey = player.char.id === 'spiderman';
      const isHulk = player.char.id === 'hulk';
      const isPokemon = !!player.char.isPokemon;
      const isHeroRig = !!(player.mesh.userData && player.mesh.userData._isHeroUpgrade);
      const baseScale = player.evoLevel >= 2 ? 1.24 : (player.evoLevel === 1 ? 1.15 : 1.0);

      let msPerTile = 530;
      if (isVehicle) msPerTile = 470;
      else if (isNarutoRunner) msPerTile = 500;
      else if (isFlyer) msPerTile = 530;
      else if (isSnowboard) msPerTile = 510;
      else if (isHulk) msPerTile = 600;

      const totalDuration = Math.max(430, totalSteps * msPerTile);
      if (isSnowboard && player.mesh.userData.snowboard) player.mesh.userData.snowboard.visible = true;

      player.mesh.rotation.order = 'YXZ';
      let curYaw = player.mesh.rotation.y;
      let driftAngle = 0;
      let startTime = null, lastTrail = 0, lastDriftSfx = 0, lastSoundStep = -1, lastHulkStep = -1;

      function playStepAudio(stepIdx) {
        if (typeof sfx === 'undefined') return;
        if (isVehicle) { if (stepIdx % 2 === 0) sfx.playCarNos(); }
        else if (isNarutoRunner) { if (stepIdx % 2 === 0) sfx.playSnowSlide(); }
        else if (isFlyer) {
          if (stepIdx % 2 === 0) {
            if (player.char.id === 'ironman') sfx.playRepulsor();
            else if (player.char.id === 'thor') sfx.playThunder();
            else sfx.playDragonFly();
          }
        }
        else if (isSpidey) sfx.playWebZip();
        else if (isSnowboard) { if (stepIdx % 2 === 0) sfx.playSnowSlide(); }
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
        const localStepT = stepProgress - curStepIdx;

        if (curStepIdx !== lastSoundStep) {
          lastSoundStep = curStepIdx;
          playStepAudio(curStepIdx);
        }

        // Cek apakah sedang berada dalam jendela manuver menghindar halangan yang mulus
        let activeEv = null;
        let ep = 0;
        for (let i = 0; i < obsWindows.length; i++) {
          const w = obsWindows[i];
          if (moveT >= w.uStart && moveT <= w.uEnd) {
            activeEv = w;
            ep = (moveT - w.uStart) / (w.uEnd - w.uStart);
            break;
          }
        }

        // Kurva Hann (0 -> 1 -> 0 dengan kecepatan awal & akhir nol = super mulus!)
        const hann = activeEv ? (0.5 - 0.5 * Math.cos(ep * Math.PI * 2)) : 0;
        const epSmooth = activeEv ? (ep * ep * (3 - 2 * ep)) : 0;

        if (activeEv && !activeEv.sfxPlayed && ep > 0.08) {
          activeEv.sfxPlayed = true;
          if (typeof sfx !== 'undefined') {
            if (isVehicle) sfx.playSnowSlide();
            else if (isFlyer) sfx.playDragonFly();
            else sfx.playWebZip();
          }
        }
        if (activeEv && !activeEv.landDone && ep > 0.90) {
          activeEv.landDone = true;
          if (!isFlyer && typeof spawnBurstParticles === 'function') {
            spawnBurstParticles(pt, 'dust', isVehicle ? 6 : 8);
          }
        }

        const desiredYaw = Math.atan2(tan.x, tan.z);
        const aheadYaw = Math.atan2(tanAhead.x, tanAhead.z);
        const turnCurve = Math.atan2(Math.sin(aheadYaw - desiredYaw), Math.cos(aheadYaw - desiredYaw));
        const deltaYaw = Math.atan2(Math.sin(desiredYaw - curYaw), Math.cos(desiredYaw - curYaw));
        curYaw += deltaYaw * 0.18;

        const slopePitch = Math.atan2(-tan.y, Math.hypot(tan.x, tan.z) || 1) * 0.62;
        const forward = new THREE.Vector3(Math.sin(curYaw), 0, Math.cos(curYaw)).normalize();
        const backward = forward.clone().negate();
        const right = new THREE.Vector3(Math.cos(curYaw), 0, -Math.sin(curYaw)).normalize();
        const bankRoll = THREE.MathUtils.clamp(-deltaYaw * 1.5, -0.26, 0.26);

        const rampIn = Math.min(1, t * 4.0);
        const rampOut = Math.min(1, (1 - t) * 4.0);
        const env = Math.min(rampIn, rampOut);

        updateChaseCamera(player, forward);
        const ud = player.mesh.userData;

        if (!isVehicle && !isFlyer && now - lastTrail > 85) {
          lastTrail = now;
          const trailKind = activeEv ? 'star' : (currentThemeId === 'salju' ? 'dust' : (currentThemeId === 'naga' ? 'fire' : 'star'));
          spawnMoveTrail(player.mesh.position.clone().add(new THREE.Vector3(0, 0.16, 0)), backward, trailKind);
        }

        if (isVehicle) {
          // 🏎️ MOBIL / HOT WHEELS / TF KENDARAAN: NGEDRIFT KEREN SAAT TIKUNGAN & HINDARI HALANGAN!
          const curveDrifting = Math.abs(turnCurve) > 0.085 && env > 0.25;
          const evDriftYaw = activeEv ? (activeEv.sideDir * 0.62 * hann) : 0;
          const curveDriftYaw = curveDrifting ? THREE.MathUtils.clamp(turnCurve * 1.85, -0.48, 0.48) : 0;
          const targetDrift = activeEv ? evDriftYaw : curveDriftYaw;
          driftAngle = THREE.MathUtils.lerp(driftAngle, targetDrift, 0.22);

          // Geser menyamping mulus menghindari halangan + sudut counter-steer drift!
          const evSideShift = activeEv ? (activeEv.sideDir * 0.62 * hann) : (-driftAngle * 0.18);
          const hopY = activeEv ? (0.12 * hann) : 0;

          player.mesh.position.set(
            pt.x + right.x * evSideShift,
            pt.y + hopY,
            pt.z + right.z * evSideShift
          );
          player.mesh.rotation.set(
            slopePitch - env * 0.025,
            curYaw + driftAngle,
            THREE.MathUtils.clamp(-driftAngle * 0.36, -0.24, 0.24)
          );
          player.mesh.scale.set(baseScale * 0.99, baseScale * 0.99, baseScale * (1 + env * 0.04));

          const isDriftingNow = curveDrifting || hann > 0.18;
          if (isDriftingNow && now - lastDriftSfx > 280) {
            lastDriftSfx = now;
            if (typeof sfx !== 'undefined') sfx.playSnowSlide();
          }
          if (now - lastTrail > (isDriftingNow ? 26 : 42)) {
            lastTrail = now;
            const rearCenter = player.mesh.position.clone().add(new THREE.Vector3(0, 0.18, 0)).addScaledVector(backward, 0.50);
            if (isDriftingNow) {
              spawnMoveTrail(rearCenter.clone().addScaledVector(right,  0.28), backward, 'dust');
              spawnMoveTrail(rearCenter.clone().addScaledVector(right, -0.28), backward, player.char.isHotWheels ? 'fire' : 'nos');
            } else {
              spawnMoveTrail(rearCenter, backward, player.char.isHotWheels ? 'fire' : 'nos');
            }
          }
        } else if (isFlyer) {
          // 🐉🚀 KARAKTER TERBANG: MENANJAK MULUS & BARREL-ROLL 360° DI ATAS HALANGAN!
          const baseFlyH = 1.35 * env + Math.sin(stepProgress * Math.PI * 1.2) * 0.12 * env;
          const evClimbY = activeEv ? (1.75 * hann) : 0;
          const evPitch = activeEv ? (-Math.sin(ep * Math.PI * 2) * 0.32) : 0;
          const evBarrelRoll = activeEv ? (activeEv.sideDir * epSmooth * Math.PI * 2) : 0;
          const flyPitch = (player.char.id === 'ironman' || player.char.id === 'thor') ? (0.42 * env) : (0.14 * env);

          player.mesh.position.set(pt.x, pt.y + baseFlyH + evClimbY, pt.z);
          player.mesh.rotation.set(flyPitch + slopePitch * 0.35 + evPitch, curYaw, bankRoll + evBarrelRoll);
          player.mesh.scale.setScalar(baseScale);

          if (now - lastTrail > 44) {
            lastTrail = now;
            const fxKind = player.char.isDragon || player.char.id === 'charmander'
              ? 'fire'
              : (player.char.id === 'ironman' ? 'repulsor' : (player.char.id === 'thor' ? 'thunder' : 'star'));
            spawnMoveTrail(player.mesh.position.clone().addScaledVector(backward, 0.35), backward, fxKind);
          }
        } else if (isSnowboard) {
          // 🏂 GUGU SNOWBOARD: CARVING + 360° SNOWBOARD SPIN DI ATAS HALANGAN!
          const carve = Math.sin(stepProgress * Math.PI);
          const evJumpY = activeEv ? (1.28 * hann) : 0;
          const evSpinY = activeEv ? (activeEv.sideDir * epSmooth * Math.PI * 2) : 0;
          const evGrabPitch = activeEv ? (Math.sin(ep * Math.PI) * 0.25) : 0;

          player.mesh.position.set(
            pt.x + right.x * carve * 0.14 * env * (1 - hann),
            pt.y + 0.06 * env + evJumpY,
            pt.z + right.z * carve * 0.14 * env * (1 - hann)
          );
          player.mesh.rotation.set(
            0.06 + slopePitch + evGrabPitch,
            curYaw + carve * 0.18 * env * (1 - hann) + evSpinY,
            -carve * 0.18 * env * (1 - hann) + bankRoll * 0.4
          );
          player.mesh.scale.setScalar(baseScale);
        } else {
          // 🤸 KARAKTER JALAN/LARI: SALTO DEPAN 360° MULUS SAAT MELEWATI HALANGAN!
          const isFlipping = !!(activeEv && hann > 0.01);
          const flipArcY = isFlipping ? (1.42 * hann) : 0;
          const flipPitch = isFlipping ? (epSmooth * Math.PI * 2) : 0;

          if (isNarutoRunner) {
            const stride = stepProgress * Math.PI * 2.5;
            const runBob = Math.abs(Math.sin(stride)) * 0.11 * env * (1 - hann);
            player.mesh.position.set(pt.x, pt.y + runBob + flipArcY, pt.z);
            player.mesh.rotation.set(
              (0.48 * env + slopePitch) * (1 - hann) + flipPitch,
              curYaw,
              bankRoll * (1 - hann)
            );
            player.mesh.scale.setScalar(baseScale);
            if (!isHeroRig && ud.armL && ud.armR) {
              ud.armL.rotation.set(1.15 * env, 0, -0.18 * env);
              ud.armR.rotation.set(1.15 * env, 0,  0.18 * env);
            }
            if (!isHeroRig && ud.legL && ud.legR) {
              ud.legL.rotation.x = (-0.22 + Math.sin(stride) * 0.85) * env;
              ud.legR.rotation.x = (-0.22 - Math.sin(stride) * 0.85) * env;
            }
            if (ud.bandTail) ud.bandTail.rotation.x = (0.48 + Math.sin(stride * 2) * 0.15) * env;
          } else if (isSpidey) {
            const baseJump = Math.sin(localStepT * Math.PI) * 1.05 * (1 - hann);
            player.mesh.position.set(pt.x, pt.y + baseJump + flipArcY, pt.z);
            player.mesh.rotation.set(
              isFlipping ? flipPitch : (localStepT * Math.PI * 2),
              curYaw,
              bankRoll * 0.4
            );
            player.mesh.scale.setScalar(baseScale);
          } else if (isHulk) {
            const jumpArc = Math.sin(localStepT * Math.PI) * 0.95 * (1 - hann);
            player.mesh.position.set(pt.x, pt.y + jumpArc + flipArcY, pt.z);
            player.mesh.rotation.set(
              isFlipping ? flipPitch : (jumpArc * 0.10),
              curYaw,
              bankRoll * 0.3
            );
            player.mesh.scale.setScalar(baseScale);
            if (!isFlipping && localStepT > 0.86 && curStepIdx !== lastHulkStep) {
              lastHulkStep = curStepIdx;
              if (typeof sfx !== 'undefined') sfx.playHulkSmash();
              if (typeof screenShake !== 'undefined') screenShake = Math.max(screenShake, 0.12);
              spawnShockwaveRing(pt, 0x4ade80, 1.6, 0.30);
              spawnBurstParticles(pt, 'gamma', 6);
            }
          } else {
            const stride = stepProgress * Math.PI * 2;
            const baseJump = isHeroRig ? 0 : (Math.sin(localStepT * Math.PI) * 0.56 * (1 - hann));
            player.mesh.position.set(pt.x, pt.y + baseJump + flipArcY, pt.z);
            player.mesh.rotation.set(
              (0.06 * env + slopePitch * 0.4) * (1 - hann) + flipPitch,
              curYaw,
              bankRoll * 0.5 * (1 - hann)
            );
            const sy = isFlipping ? (1 + hann * 0.08) : (1 + baseJump * 0.14);
            const sxz = 1 / Math.sqrt(sy);
            player.mesh.scale.set(baseScale * sxz, baseScale * sy, baseScale * sxz);

            if (!isHeroRig && ud.legL && ud.legR) {
              ud.legL.rotation.x = Math.sin(stride) * 0.65 * env;
              ud.legR.rotation.x = -Math.sin(stride) * 0.65 * env;
            }
            if (!isHeroRig && ud.armL && ud.armR) {
              ud.armL.rotation.x = -Math.sin(stride) * 0.52 * env;
              ud.armR.rotation.x =  Math.sin(stride) * 0.52 * env;
            }
          }
        }

        if (t < 1) requestAnimationFrame(step);
        else {
          player.mesh.position.copy(endPos);
          player.mesh.rotation.set(0, curYaw, 0);
          player.mesh.scale.setScalar(baseScale);
          if (isSnowboard && ud.snowboard) ud.snowboard.visible = false;
          if (!isHeroRig) {
            if (ud.armL) ud.armL.rotation.set(0, 0, 0);
            if (ud.armR) ud.armR.rotation.set(0, 0, 0);
            if (ud.legL) ud.legL.rotation.set(0, 0, 0);
            if (ud.legR) ud.legR.rotation.set(0, 0, 0);
          }
          if (ud.bandTail) ud.bandTail.rotation.set(0, 0, 0);
          resolve();
        }
      }
      requestAnimationFrame(step);
    });

    // Jalankan hook lanjutan dari gameplay-extras.js (Final Lap, Item Card, Meteor, Slow-Mo)
    if (_prevSmoothPath) {
      await _prevSmoothPath(player, []);
    }
    if (player) {
      player._traversedTiles = [...stepTiles];
    }
  };

  // =======================================================================
  // 2. 8 VARIASI GAYA MENYALIP PEMAIN LAIN (SALIP KILAT 3D UNIK PER KARAKTER)
  // =======================================================================
  function getOvertakeStyle(attacker) {
    const ch = (attacker && attacker.char) || {};
    const id = ch.id || '';
    const evo = attacker ? (attacker.evoLevel || 0) : 0;

    if (ch.isCar || ch.isHotWheels || (ch.isTransformer && evo === 0)) return 'drift_whip';
    if (ch.isNaruto || id === 'tf_drift') return 'ninja_poof';
    if (
      ch.isDragon || id === 'ironman' || id === 'thor' ||
      (id === 'charmander' && evo > 0) || (id === 'bbb_taufan' && evo > 0)
    ) return 'sonic_flyby';
    if (
      id === 'spiderman' || id === 'cap' || id === 'pikachu' ||
      id === 'tf_bumblebee' || id === 'bbb_halilintar' || id === 'bbb_blaze'
    ) return 'leapfrog_salto';
    if (
      id === 'hulk' || id === 'tf_optimus' || id === 'tf_megatron' || id === 'tf_grimlock' ||
      id === 'bbb_gempa' || id === 'patrick' || id === 'mrkrabs'
    ) return 'heavy_barge';
    if (
      id === 'spongebob' || id === 'squidward' || id === 'sandy' ||
      id === 'squirtle' || id === 'bbb_ais'
    ) return 'bubble_lift';
    if (ch.isGugu) return 'snow_spray';
    return 'cute_orbit';
  }

  animateQuickOvertakeClash = function (attacker, victim) {
    return new Promise(resolve => {
      try {
        const style = getOvertakeStyle(attacker);
        const prof = typeof getDuelProfile === 'function'
          ? getDuelProfile(attacker.char)
          : { color: 0x38bdf8, grad: 'from-sky-500 to-indigo-600', name: 'SALIP KILAT!', shake: 0.22 };

        const attBase = attacker.mesh.position.clone();
        const vicBase = victim.mesh.position.clone();
        const attScale = attacker.evoLevel >= 2 ? 1.24 : (attacker.evoLevel === 1 ? 1.15 : 1.0);
        const vicScale = victim.evoLevel >= 2 ? 1.24 : (victim.evoLevel === 1 ? 1.15 : 1.0);

        const dir = new THREE.Vector3().subVectors(vicBase, attBase);
        dir.y = 0;
        if (dir.lengthSq() < 0.001) dir.set(0, 0, 1); else dir.normalize();
        const right = new THREE.Vector3(dir.z, 0, -dir.x).normalize();
        const attYaw = Math.atan2(dir.x, dir.z);
        const vicYaw = Math.atan2(-dir.x, -dir.z);
        const midPt = new THREE.Vector3().addVectors(attBase, vicBase).multiplyScalar(0.5);

        attacker.mesh.rotation.order = 'YXZ';
        victim.mesh.rotation.order = 'YXZ';
        attacker.mesh.rotation.set(0, attYaw, 0);
        victim.mesh.rotation.set(0, vicYaw, 0);

        const styleTitles = {
          drift_whip:     `🏎️ DRIFT SALIP! ${attacker.name} Semprot Asap Turbo!`,
          ninja_poof:     `💨 SHUNSHIN KILAT! ${attacker.name} Teleport Menyalip!`,
          sonic_flyby:    `🚀 SONIC FLYBY! ${attacker.name} Melintas di Atas Kepala!`,
          leapfrog_salto: `🤸 SALTO LOMPATI! ${attacker.name} Melompati ${victim.name}!`,
          heavy_barge:    `💥 HENTAKAN KUAT! ${attacker.name} Mengguncang ${victim.name}!`,
          bubble_lift:    `🫧 BADAI GELEMBUNG! ${attacker.name} Angkat ${victim.name}!`,
          snow_spray:     `🏂 SNOWBOARD 360°! ${attacker.name} Semprot Salju!`,
          cute_orbit:     `✨ SALIP GEMOY! ${attacker.name} Mengitari ${victim.name}!`
        };

        showActionBanner(
          styleTitles[style] || `⚡ SALIP KILAT! ${attacker.name}`,
          `${prof.name} — melewati ${victim.name} dengan gaya! 🔥`,
          prof.grad
        );
        updateHUD(`⚡ ${attacker.name} menyalip ${victim.name}!`);
        if (autoCamera) focusCameraOn(midPt, new THREE.Vector3(0, 6.2, 7.2));

        // Grup efek 3D sementara yang otomatis dibersihkan (anti memory leak)
        const tempFx = new THREE.Group();
        scene.add(tempFx);

        let bubbleMesh = null;
        if (style === 'bubble_lift') {
          bubbleMesh = new THREE.Mesh(
            new THREE.SphereGeometry(0.88, 18, 14),
            new THREE.MeshStandardMaterial({
              color: attacker.char.id === 'bbb_ais' ? 0x67e8f9 : 0x38bdf8,
              emissive: 0x0ea5e9,
              emissiveIntensity: 0.35,
              transparent: true,
              opacity: 0.42,
              roughness: 0.1
            })
          );
          bubbleMesh.visible = false;
          tempFx.add(bubbleMesh);
        }

        if (style === 'snow_spray' && attacker.mesh.userData.snowboard) {
          attacker.mesh.userData.snowboard.visible = true;
        }

        if (typeof sfx !== 'undefined') {
          if (style === 'drift_whip') sfx.playCarNos();
          else if (style === 'ninja_poof') sfx.playRasengan();
          else if (style === 'sonic_flyby') sfx.playDragonFly();
          else if (style === 'leapfrog_salto') sfx.playWebZip();
          else if (style === 'heavy_barge') sfx.playChargeUp();
          else if (style === 'snow_spray') sfx.playSnowSlide();
          else sfx.playHop();
        }

        const dizzyRing = victim.mesh.userData.dizzyRing;
        const duration = 1260;
        let startTime = null, midTrigger = false, lastFx = 0;

        function step(now) {
          if (startTime === null) startTime = now;
          const t = Math.max(0, Math.min(1, (now - startTime) / duration));
          const env = Math.sin(t * Math.PI);

          if (style === 'drift_whip') {
            // 1. Melingkar menyamping sambil drift 180° + asap knalpot ke lawan!
            const arcSide = Math.sin(t * Math.PI) * 1.15;
            const fwdPush = Math.sin(t * Math.PI) * 0.65;
            attacker.mesh.position.set(
              attBase.x + right.x * arcSide + dir.x * fwdPush,
              attBase.y + 0.06 * env,
              attBase.z + right.z * arcSide + dir.z * fwdPush
            );
            attacker.mesh.rotation.set(0, attYaw + Math.sin(t * Math.PI) * 1.25, -0.22 * env);

            if (now - lastFx > 32) {
              lastFx = now;
              spawnMoveTrail(attacker.mesh.position.clone().add(new THREE.Vector3(0, 0.22, 0)), dir, attacker.char.isHotWheels ? 'fire' : 'nos');
              spawnMoveTrail(attacker.mesh.position.clone().add(new THREE.Vector3(0, 0.14, 0)), right.clone().negate(), 'dust');
            }
            if (t >= 0.45 && !midTrigger) {
              midTrigger = true;
              if (dizzyRing) dizzyRing.visible = true;
              if (typeof sfx !== 'undefined') sfx.playSnowSlide();
              spawnShockwaveRing(vicBase, prof.color, 2.8, 0.45);
              spawnFireBreath(attacker.mesh.position.clone().add(new THREE.Vector3(0, 0.35, 0)), dir, 0.9, 5);
            }
            if (t >= 0.45) {
              const vp = (t - 0.45) / 0.55;
              victim.mesh.position.set(vicBase.x - right.x * Math.sin(vp * Math.PI) * 0.48, vicBase.y + Math.sin(vp * Math.PI) * 0.35, vicBase.z - right.z * Math.sin(vp * Math.PI) * 0.48);
              victim.mesh.rotation.set(0, vicYaw + Math.sin(vp * Math.PI * 3) * 0.55, Math.sin(vp * Math.PI * 4) * 0.35 * (1 - vp));
            }
          } else if (style === 'ninja_poof') {
            // 2. Teleport Poof menghilang -> muncul di belakang lawan dengan tebasan kilat!
            if (t < 0.25) {
              const p = t / 0.25;
              attacker.mesh.scale.setScalar(attScale * Math.max(0.05, 1 - p));
              attacker.mesh.rotation.y = attYaw + p * Math.PI * 3;
            } else if (t < 0.42) {
              if (!midTrigger) {
                midTrigger = true;
                spawnBurstParticles(attBase, 'dust', 18);
                spawnShockwaveRing(attBase, 0xffffff, 2.2, 0.38);
                if (typeof sfx !== 'undefined') sfx.playThunder();
              }
              attacker.mesh.visible = false;
            } else {
              const p = (t - 0.42) / 0.58;
              if (!attacker.mesh.visible) {
                attacker.mesh.visible = true;
                spawnBurstParticles(vicBase, 'ladder', 22);
                spawnShockwaveRing(vicBase, prof.color, 3.0, 0.48);
                if (dizzyRing) dizzyRing.visible = true;
              }
              const appearPos = vicBase.clone().addScaledVector(dir, 0.65).addScaledVector(right, 0.45);
              attacker.mesh.position.lerpVectors(appearPos, attBase, Math.pow(p, 1.5));
              attacker.mesh.scale.setScalar(attScale * Math.min(1, 0.25 + p * 2.2));
              attacker.mesh.rotation.set(0.25 * (1 - p), attYaw, 0);

              // Lawan kaget melompat menoleh ke belakang!
              victim.mesh.position.set(vicBase.x, vicBase.y + Math.sin(p * Math.PI) * 0.95, vicBase.z);
              victim.mesh.rotation.set(0, vicYaw + Math.sin(p * Math.PI * 2) * 1.4, Math.sin(p * Math.PI * 5) * 0.22 * (1 - p));
            }
          } else if (style === 'sonic_flyby') {
            // 3. Meluncur menukik tepat di atas kepala lawan dengan Sonic Boom!
            const flyPos = new THREE.Vector3().lerpVectors(attBase, vicBase.clone().addScaledVector(dir, 0.55), Math.sin(t * Math.PI));
            flyPos.y = Math.max(attBase.y, vicBase.y) + Math.sin(t * Math.PI) * 2.15;
            attacker.mesh.position.copy(flyPos);
            attacker.mesh.rotation.set(0.32 * env, attYaw, t * Math.PI * 2);

            if (now - lastFx > 34) {
              lastFx = now;
              spawnMoveTrail(flyPos, dir.clone().negate(), attacker.char.isDragon ? 'fire' : 'repulsor');
            }
            if (t >= 0.46 && !midTrigger) {
              midTrigger = true;
              if (dizzyRing) dizzyRing.visible = true;
              if (typeof sfx !== 'undefined') sfx.playShockwave();
              spawnShockwaveRing(vicBase.clone().add(new THREE.Vector3(0, 1.1, 0)), prof.color, 3.2, 0.48);
              if (attacker.char.isDragon) spawnFireBreath(flyPos, new THREE.Vector3(0, -1, 0), 0.9, 6);
            }
            if (t >= 0.46) {
              const vp = (t - 0.46) / 0.54;
              const sq = 1 - Math.sin(vp * Math.PI) * 0.30;
              victim.mesh.scale.set(vicScale / Math.sqrt(sq), vicScale * sq, vicScale / Math.sqrt(sq));
              victim.mesh.rotation.y = vicYaw + vp * Math.PI * 4;
            }
          } else if (style === 'leapfrog_salto') {
            // 4. Salto 360° melompati tepat di atas kepala lawan!
            const jumpT = Math.sin(t * Math.PI);
            attacker.mesh.position.lerpVectors(attBase, vicBase, jumpT * 0.95);
            attacker.mesh.position.y = Math.max(attBase.y, vicBase.y) + jumpT * 1.95;
            attacker.mesh.rotation.set(t * Math.PI * 2, attYaw, 0);

            if (t >= 0.48 && !midTrigger) {
              midTrigger = true;
              if (dizzyRing) dizzyRing.visible = true;
              if (typeof sfx !== 'undefined') sfx.playBonusSix();
              spawnShockwaveRing(vicBase.clone().add(new THREE.Vector3(0, 1.0, 0)), prof.color, 2.6, 0.42);
              spawnBurstParticles(vicBase.clone().add(new THREE.Vector3(0, 1.0, 0)), 'ladder', 16);
            }
            if (t >= 0.48) {
              const vp = (t - 0.48) / 0.52;
              const sq = 1 - Math.sin(vp * Math.PI) * 0.36;
              victim.mesh.scale.set(vicScale / Math.sqrt(sq), vicScale * sq, vicScale / Math.sqrt(sq));
              victim.mesh.rotation.z = Math.sin(vp * Math.PI * 4) * 0.25 * (1 - vp);
            }
          } else if (style === 'heavy_barge') {
            // 5. Lompat & Hentak Tanah (Ground Slam) mengguncang lawan!
            if (t < 0.45) {
              const p = t / 0.45;
              attacker.mesh.position.lerpVectors(attBase, midPt, p);
              attacker.mesh.position.y = Math.max(attBase.y, vicBase.y) + Math.sin(p * Math.PI) * 1.35;
              attacker.mesh.rotation.set(0.28 * Math.sin(p * Math.PI), attYaw, 0);
            } else {
              const p = (t - 0.45) / 0.55;
              if (!midTrigger) {
                midTrigger = true;
                if (dizzyRing) dizzyRing.visible = true;
                if (typeof sfx !== 'undefined') sfx.playHulkSmash();
                if (typeof screenShake !== 'undefined') screenShake = Math.max(screenShake, 0.24);
                spawnShockwaveRing(midPt, prof.color, 3.6, 0.52);
                spawnBurstParticles(vicBase, 'gamma', 24);
              }
              attacker.mesh.position.lerpVectors(midPt, attBase, p);
              attacker.mesh.rotation.set(0, attYaw, 0);

              // Lawan terpental ke samping lalu kembali!
              const push = Math.sin(p * Math.PI);
              victim.mesh.position.set(
                vicBase.x + right.x * push * 0.95,
                vicBase.y + push * 1.05,
                vicBase.z + right.z * push * 0.95
              );
              victim.mesh.rotation.set(0, vicYaw + p * Math.PI * 2, push * 0.85);
            }
          } else if (style === 'bubble_lift') {
            // 6. Gelembung raksasa mengangkat lawan melayang lalu pecah POP!
            attacker.mesh.position.set(
              attBase.x + right.x * env * 0.65,
              attBase.y + Math.abs(Math.sin(t * Math.PI * 3)) * 0.35,
              attBase.z + right.z * env * 0.65
            );
            attacker.mesh.rotation.set(0, attYaw + Math.sin(t * Math.PI * 2) * 0.3, 0);

            if (t >= 0.25 && t < 0.82) {
              const bp = (t - 0.25) / 0.57;
              if (bubbleMesh) {
                bubbleMesh.visible = true;
                bubbleMesh.position.set(vicBase.x, vicBase.y + 0.65 + Math.sin(bp * Math.PI) * 1.15, vicBase.z);
                bubbleMesh.scale.setScalar(0.35 + Math.sin(bp * Math.PI) * 0.85);
              }
              victim.mesh.position.set(vicBase.x, vicBase.y + Math.sin(bp * Math.PI) * 1.15, vicBase.z);
              victim.mesh.rotation.set(Math.sin(bp * Math.PI * 2) * 0.3, vicYaw + bp * Math.PI * 3, Math.cos(bp * Math.PI * 2) * 0.3);
            } else if (t >= 0.82 && !midTrigger) {
              midTrigger = true;
              if (bubbleMesh) bubbleMesh.visible = false;
              if (typeof sfx !== 'undefined') sfx.playTone(680, 0.14, 'sine', 0.14, 1300);
              spawnBurstParticles(vicBase.clone().add(new THREE.Vector3(0, 0.8, 0)), 'ladder', 20);
              spawnShockwaveRing(vicBase, 0x38bdf8, 2.8, 0.42);
              victim.mesh.position.copy(vicBase);
            }
          } else if (style === 'snow_spray') {
            // 7. Snowboard 360° Spin menyemprot salju ke lawan!
            const ang = t * Math.PI * 2;
            attacker.mesh.position.set(
              attBase.x + right.x * Math.sin(t * Math.PI) * 0.85,
              attBase.y + Math.sin(t * Math.PI) * 0.75,
              attBase.z + right.z * Math.sin(t * Math.PI) * 0.85
            );
            attacker.mesh.rotation.set(0.15 * env, attYaw + ang, -0.25 * env);
            if (now - lastFx > 35) {
              lastFx = now;
              spawnMoveTrail(attacker.mesh.position.clone(), dir, 'dust');
            }
            if (t >= 0.45 && !midTrigger) {
              midTrigger = true;
              if (dizzyRing) dizzyRing.visible = true;
              spawnBurstParticles(vicBase, 'dust', 22);
              spawnShockwaveRing(vicBase, 0x7dd3fc, 2.8, 0.45);
            }
            if (t >= 0.45) {
              const vp = (t - 0.45) / 0.55;
              victim.mesh.position.set(vicBase.x + Math.sin(vp * Math.PI * 10) * 0.12 * (1 - vp), vicBase.y, vicBase.z);
            }
          } else {
            // 8. Cute Orbit: Mengitari lawan 1 putaran penuh sambil tebar bintang ceria!
            const orbitAng = t * Math.PI * 2;
            const orbitR = Math.sin(t * Math.PI) * 1.05;
            const cx = THREE.MathUtils.lerp(attBase.x, vicBase.x, Math.sin(t * Math.PI) * 0.7);
            const cz = THREE.MathUtils.lerp(attBase.z, vicBase.z, Math.sin(t * Math.PI) * 0.7);
            attacker.mesh.position.set(
              cx + Math.cos(orbitAng) * orbitR,
              Math.max(attBase.y, vicBase.y) + Math.abs(Math.sin(t * Math.PI * 4)) * 0.65,
              cz + Math.sin(orbitAng) * orbitR
            );
            attacker.mesh.rotation.set(0, -orbitAng, Math.sin(t * Math.PI * 6) * 0.18);

            if (now - lastFx > 45) {
              lastFx = now;
              spawnMoveTrail(attacker.mesh.position.clone(), new THREE.Vector3(0, 1, 0), 'star');
            }
            if (t >= 0.42 && !midTrigger) {
              midTrigger = true;
              if (dizzyRing) dizzyRing.visible = true;
              if (typeof sfx !== 'undefined') sfx.playPokemonStep();
              spawnShockwaveRing(vicBase, 0xfacc15, 2.5, 0.42);
            }
            victim.mesh.rotation.y = vicYaw + t * Math.PI * 2;
          }

          if (dizzyRing && dizzyRing.visible) dizzyRing.rotation.y += 0.36;

          if (t < 1) requestAnimationFrame(step);
          else {
            cleanupTempGroup(tempFx);
            attacker.mesh.visible = true;
            attacker.mesh.position.copy(attBase);
            attacker.mesh.rotation.set(0, attYaw, 0);
            attacker.mesh.scale.setScalar(attScale);
            if (style === 'snow_spray' && attacker.mesh.userData.snowboard) {
              attacker.mesh.userData.snowboard.visible = false;
            }
            victim.mesh.position.copy(vicBase);
            victim.mesh.rotation.set(0, 0, 0);
            victim.mesh.scale.setScalar(vicScale);
            if (dizzyRing) dizzyRing.visible = false;
            resolve();
          }
        }
        requestAnimationFrame(step);
      } catch (e) {
        resolve();
      }
    });
  };
})();