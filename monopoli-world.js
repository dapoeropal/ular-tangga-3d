// =========================================================================
// MONOPOLI-WORLD.JS V3.1 — DIORAMA 3D KOTA KUDUS (GUNUNG MURIA + KALI GELIS)
// + 40 LANDMARK 3D KHAS KUDUS (MENARA KUDUS, GKKK, SIMPANG 7, PIJAR PARK)
// + POV BALAP + PENANDA KEPEMILIKAN 3-IN-1 + MODE INTIP 3D
// =========================================================================
window.MonoWorld = (function () {
  const { GROUPS, TILES, ARENAS, formatRpShort } = window.MonoData;

  const boardGroup = new THREE.Group();
  const envGroup = new THREE.Group();
  let buildingGroups = [];
  let tileSignData = [];
  let tileAnchors = [];
  let clickableTileMeshes = [];
  let animatedLandmarks = [];
  let floatingClouds = [];
  let orbitBalloons = [];
  let trafficCars = [];
  let muriaBirds = [];
  let waterRipples = [];
  let flyingCoins = [];
  let popAnims = [];
  let ambientField = null;
  let skyDomeMesh = null;
  let diceMeshes = [];
  let fxParticles = [];
  let activeTurnRing = null;
  let boardEnvMap = null;
  let onTileTapCb = null;
  let maxAniso = 4;

  const sharedPartGeo = new THREE.OctahedronGeometry(0.13, 0);
  const sharedBubbleGeo = new THREE.SphereGeometry(0.11, 8, 6);
  const sharedCoinGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.07, 12);
  const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || window.innerWidth <= 900;
  let isLightPerf = isMobile;
  let boardShape = 'klasik'; // 'klasik' | 'bundaran' | 'muria'
  let camMode = 'santai';
  let isPeekMode = false;
  let targetFov = 44;
  const camTargetPos = new THREE.Vector3(0, 24, 22);
  const ctrlTargetPos = new THREE.Vector3(0, 0.4, 0);
  let isCamLerping = false;
  const clock = new THREE.Clock();

  const SIDE_W = 1.90, SIDE_D = 3.00, CORNER_S = 3.00, CORNER_POS = 10.05;

  const _matCache = {};
  const _flagTexCache = {};
  function M(hex, opts = {}) {
    const key = `${hex}_${opts.em || 0}_${opts.flat ? 1 : 0}_${opts.basic ? 1 : 0}`;
    if (_matCache[key]) return _matCache[key];
    const m = opts.basic
      ? new THREE.MeshBasicMaterial({ color: hex })
      : new THREE.MeshLambertMaterial({ color: hex, emissive: opts.em || 0x000000, emissiveIntensity: opts.em ? 0.45 : 0, flatShading: !!opts.flat });
    _matCache[key] = m;
    return m;
  }
  function box(w, h, d, hex, x = 0, y = 0, z = 0, opts = {}) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M(hex, opts)); m.position.set(x, y, z); return m; }
  function cyl(rt, rb, h, seg, hex, x = 0, y = 0, z = 0, opts = {}) { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), M(hex, opts)); m.position.set(x, y, z); return m; }
  function cone(r, h, seg, hex, x = 0, y = 0, z = 0, opts = {}) { const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), M(hex, opts)); m.position.set(x, y, z); return m; }
  function sph(r, hex, x = 0, y = 0, z = 0, opts = {}) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), M(hex, opts)); m.position.set(x, y, z); return m; }

  function getOwnerFlagTexture(colorCss, emoji, isMortgaged) {
    const key = `${colorCss}_${emoji}_${isMortgaged ? 1 : 0}`;
    if (_flagTexCache[key]) return _flagTexCache[key];
    const c = document.createElement('canvas'); c.width = 160; c.height = 112;
    const ctx = c.getContext('2d');
    ctx.fillStyle = isMortgaged ? '#475569' : colorCss;
    ctx.fillRect(0, 0, 160, 112);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 10; ctx.strokeRect(5, 5, 150, 102);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '62px sans-serif';
    ctx.fillText(isMortgaged ? '🔒' : (emoji || '🚩'), 80, 58);
    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = maxAniso; tex.userData = { _keep: true };
    _flagTexCache[key] = tex;
    return tex;
  }

  function setPovVignette(active) {
    const v = document.getElementById('mono-pov-vignette');
    if (v) v.style.opacity = active ? '1' : '0';
  }

  let shockwaveRings = [];

  function spawnShockwaveRing(pos, hexColor = 0xfacc15, maxScale = 2.2) {
    if (!window.scene || !pos) return;
    const m = new THREE.Mesh(
      new THREE.RingGeometry(0.24, 0.42, 24),
      new THREE.MeshBasicMaterial({ color: hexColor, side: THREE.DoubleSide, transparent: true, opacity: 0.92 })
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(pos.x, pos.y + 0.05, pos.z);
    m.userData = { t: 0, maxScale };
    window.scene.add(m);
    shockwaveRings.push(m);
  }

  // Klasifikasi gaya gerak 100% sesuai karakter Ular Tangga 3D!
  function getCharacterMoveStyle(charData) {
    const id = String(charData?.id || '').toLowerCase();
    const lb = String(charData?.label || '').toLowerCase();

    if (charData?.isTransformer || id.includes('optimus') || id.includes('bumblebee') || id.includes('megatron') || lb.includes('transformer')) {
      return { kind: 'transformer', color: id.includes('bumblebee') ? 0xfacc15 : 0x38bdf8, color2: 0xf97316, sfx: 'playCarNos' };
    }
    if (charData?.isDragon || id.includes('dragon') || id.includes('naga') || id.includes('charizard')) {
      return { kind: 'dragon', color: 0xf97316, color2: 0xfacc15, sfx: 'playHop' };
    }
    if (id.includes('superman') || id.includes('ironman') || id.includes('thor') || id.includes('wonder') || id.includes('cyborg') || id.includes('greenlantern')) {
      return { kind: 'fly', color: (id.includes('ironman') || id.includes('cyborg')) ? 0x38bdf8 : (id.includes('greenlantern') ? 0x22c55e : 0xef4444), color2: 0xfacc15, sfx: 'playSpeedRing' };
    }
    if (id.includes('flash') || id.includes('pika') || id.includes('halilintar') || id.includes('petir')) {
      return { kind: 'lightning', color: 0xfacc15, color2: 0x38bdf8, sfx: 'playBonusSix' };
    }
    if (charData?.isHotWheels || charData?.isCar || id.startsWith('hw_') || lb.includes('mobil')) {
      return { kind: 'turbo', color: 0xf97316, color2: 0x38bdf8, sfx: 'playCarNos' };
    }
    if (id.includes('spider') || id.includes('batman') || id.includes('boboiboy') || id.startsWith('bbb_')) {
      return { kind: 'acrobat', color: id.includes('spider') ? 0xef4444 : (id.includes('batman') ? 0xfacc15 : 0x38bdf8), color2: 0xffffff, sfx: 'playHop' };
    }
    if (charData?.isNaruto || id.includes('naruto') || id.includes('sasuke') || id.includes('kakashi') || id.includes('sakura')) {
      return { kind: 'ninja', color: 0x38bdf8, color2: 0xfef08a, sfx: 'playHop' };
    }
    if (id.includes('hulk')) {
      return { kind: 'heavy', color: 0x22c55e, color2: 0xa3e635, sfx: 'playGubrak' };
    }
    if (charData?.isSpongebob || id.includes('spongebob') || id.includes('patrick') || id.includes('aquaman') || id.includes('squirtle')) {
      return { kind: 'bubble', color: 0x7dd3fc, color2: 0xffffff, sfx: 'playHop' };
    }
    return { kind: 'hop', color: charData?.hex || 0xfacc15, color2: 0xffffff, sfx: 'playHop' };
  }

  // Deteksi & simpan referensi tangan, kaki, sayap, roda, jubah, api, & mode Transformers!
  function getRigParts(inner) {
    if (!inner) return null;
    if (inner.userData._monoRig) return inner.userData._monoRig;

    const ud = inner.userData || {};
    const rig = {
      leftArm: [], rightArm: [], leftLeg: [], rightLeg: [],
      leftWing: [], rightWing: [], wheels: [], capes: [], tails: [], flames: [], rotors: [], auras: [],
      robotGroup: ud.robotGroup || ud.robotMode || null,
      vehicleGroup: ud.vehicleGroup || ud.vehicleMode || ud.carGroup || ud.truckGroup || null
    };

    const addPart = (arr, obj) => {
      if (!obj) return;
      if (Array.isArray(obj)) { obj.forEach(o => addPart(arr, o)); return; }
      if (!obj.isObject3D || arr.includes(obj)) return;
      if (!obj.userData._origRot) {
        obj.userData._origRot = { x: obj.rotation.x, y: obj.rotation.y, z: obj.rotation.z };
        obj.userData._origScale = obj.scale.clone();
      }
      arr.push(obj);
    };

    addPart(rig.leftArm,  ud.leftArm || ud.armL || ud.lArm);
    addPart(rig.rightArm, ud.rightArm || ud.armR || ud.rArm);
    addPart(rig.leftLeg,  ud.leftLeg || ud.legL || ud.lLeg);
    addPart(rig.rightLeg, ud.rightLeg || ud.legR || ud.rLeg);
    addPart(rig.leftWing, ud.leftWing || ud.wingL || ud.lWing);
    addPart(rig.rightWing, ud.rightWing || ud.wingR || ud.rWing);
    if (Array.isArray(ud.wings) && ud.wings.length >= 2) { addPart(rig.leftWing, ud.wings[0]); addPart(rig.rightWing, ud.wings[1]); }
    addPart(rig.wheels,   ud.wheels);
    addPart(rig.wheels,   ud.frontWheels);
    addPart(rig.wheels,   ud.rearWheels);
    addPart(rig.capes,    ud.cape || ud.cloak || ud.scarf);
    addPart(rig.tails,    ud.tail);
    addPart(rig.flames,   ud.flame || ud.flames || ud.jetFlame || ud.jetFlames || ud.thruster || ud.thrusters || ud.fire || ud.exhaust);
    addPart(rig.rotors,   ud.rotor || ud.propeller);
    addPart(rig.auras,    ud.aura || ud.auraRing || ud.rings);

    // Scan otomatis anak objek berdasarkan nama (jika belum didaftarkan di userData)
    inner.traverse(ch => {
      if (ch === inner) return;
      const n = String(ch.name || '').toLowerCase();
      if (!n) return;
      if (n.includes('wheel') || n.includes('ban') || n.includes('tire')) addPart(rig.wheels, ch);
      else if (n.includes('wing') || n.includes('sayap')) {
        if (n.includes('l') || ch.position.x < 0) addPart(rig.leftWing, ch); else addPart(rig.rightWing, ch);
      } else if (n.includes('cape') || n.includes('jubah') || n.includes('scarf')) addPart(rig.capes, ch);
      else if (n.includes('tail') || n.includes('ekor')) addPart(rig.tails, ch);
      else if (n.includes('flame') || n.includes('jet') || n.includes('fire') || n.includes('thruster') || n.includes('nos')) addPart(rig.flames, ch);
      else if (n.includes('arm') || n.includes('tangan')) {
        if (n.includes('l') || ch.position.x < 0) addPart(rig.leftArm, ch); else addPart(rig.rightArm, ch);
      } else if (n.includes('leg') || n.includes('kaki')) {
        if (n.includes('l') || ch.position.x < 0) addPart(rig.leftLeg, ch); else addPart(rig.rightLeg, ch);
      } else if (n.includes('rotor') || n.includes('prop')) addPart(rig.rotors, ch);
      else if (n.includes('aura') || n.includes('ring')) addPart(rig.auras, ch);
    });

    inner.userData._monoRig = rig;
    return rig;
  }

  function setTransformerTravelMode(mesh, asVehicle) {
    const inner = mesh?.userData?.charInner || (mesh?.children?.length > 1 ? mesh.children[mesh.children.length - 1] : mesh);
    if (!inner) return;
    if (typeof inner.userData?.setMode === 'function') {
      try { inner.userData.setMode(asVehicle ? 'vehicle' : 'robot'); return; } catch (e) {}
    }
    const rig = getRigParts(inner);
    if (rig && rig.robotGroup && rig.vehicleGroup) {
      rig.robotGroup.visible = !asVehicle;
      rig.vehicleGroup.visible = !!asVehicle;
    }
  }

  function spawnCharacterTrail(pos, style) {
    if (!window.scene || !pos) return;
    const isBubble = style.kind === 'bubble';
    const col = Math.random() < 0.65 ? style.color : style.color2;
    const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: isBubble ? 0.72 : 0.92 });
    const m = new THREE.Mesh(isBubble ? sharedBubbleGeo : sharedPartGeo, mat);
    m.position.set(
      pos.x + (Math.random() - 0.5) * 0.36,
      pos.y + ((style.kind === 'fly' || style.kind === 'dragon') ? 0.62 : 0.24) + Math.random() * 0.22,
      pos.z + (Math.random() - 0.5) * 0.36
    );
    if (style.kind === 'lightning') m.scale.set(0.55, 1.75, 0.55);
    else if (style.kind === 'turbo' || style.kind === 'transformer') m.scale.set(1.15, 0.85, 1.15);
    else m.scale.setScalar(0.75 + Math.random() * 0.45);
    m.userData = {
      vel: new THREE.Vector3((Math.random() - 0.5) * 1.2, isBubble ? (1.5 + Math.random()) : (0.8 + Math.random() * 1.3), (Math.random() - 0.5) * 1.2),
      life: 0.68,
      gravity: isBubble ? -1.2 : 3.2
    };
    window.scene.add(m); fxParticles.push(m);
    while (fxParticles.length > 64) { const old = fxParticles.shift(); window.scene.remove(old); old.material.dispose(); }
  }

  function applyMovePose(mesh, style, segT, elapsed, bankRoll = 0, stepIndex = 0) {
    if (!mesh) return;
    const inner = mesh.userData?.charInner || (mesh.children.length > 1 ? mesh.children[mesh.children.length - 1] : mesh);
    if (!inner) return;
    if (!inner.userData._baseScale) inner.userData._baseScale = inner.scale.clone();
    if (inner.userData._baseY === undefined) inner.userData._baseY = inner.position.y;
    const bs = inner.userData._baseScale;
    const baseY = inner.userData._baseY;
    const rig = getRigParts(inner);

    // 1. Ketinggian gerak (terbang/lompat/salto) diterapkan ke inner.position.y -> cincin lantai tetap menapak!
    let lift = 0;
    let pitchX = 0;
    let rollZ = bankRoll;

    if (style.kind === 'fly' || style.kind === 'dragon') {
      lift = 0.58 + Math.sin(elapsed * 7.5) * 0.14;
      pitchX = style.kind === 'fly' ? 0.38 : 0.18;
      rollZ += Math.sin(elapsed * 5.0) * 0.10;
      inner.scale.copy(bs);
    } else if (style.kind === 'turbo' || style.kind === 'transformer') {
      lift = 0.03 + Math.abs(Math.sin(elapsed * 22)) * 0.03;
      pitchX = -0.06;
      rollZ *= 1.35;
      inner.scale.set(bs.x * 1.03, bs.y * 0.97, bs.z * 1.04);
    } else if (style.kind === 'lightning') {
      lift = Math.sin(segT * Math.PI) * 0.24;
      pitchX = 0.42;
      rollZ += Math.sin(elapsed * 32) * 0.12;
      inner.scale.set(bs.x * 0.94, bs.y * 1.06, bs.z * 1.08);
    } else if (style.kind === 'ninja') {
      // Gaya Naruto Run: badan condong tajam ke depan + langkah cepat!
      lift = Math.sin(segT * Math.PI) * 0.28;
      pitchX = 0.48;
      rollZ += Math.sin(elapsed * 18) * 0.09;
      inner.scale.copy(bs);
    } else if (style.kind === 'acrobat') {
      // Spider-Man / Batman / BoBoiBoy: salto depan 360° tiap 2 langkah!
      const doFlip = (stepIndex % 2 === 1);
      lift = Math.sin(segT * Math.PI) * (doFlip ? 0.92 : 0.62);
      pitchX = doFlip ? (segT * Math.PI * 2) : (0.28 * Math.sin(segT * Math.PI));
      inner.scale.copy(bs);
    } else if (style.kind === 'heavy') {
      // Hulk: lompatan berat tinggi + squash kuat saat mendarat!
      const arc = Math.sin(segT * Math.PI);
      lift = arc * 0.96;
      pitchX = 0.22 * arc;
      inner.scale.set(bs.x * (1.10 - 0.14 * arc), bs.y * (0.90 + 0.18 * arc), bs.z * (1.10 - 0.14 * arc));
    } else {
      // Lompat membal ceria (squash & stretch seperti Ular Tangga!)
      const arc = Math.sin(segT * Math.PI);
      lift = arc * 0.68;
      pitchX = 0.16 * arc;
      rollZ += Math.sin(segT * Math.PI * 2) * 0.12;
      inner.scale.set(bs.x * (1 - 0.10 * arc), bs.y * (1 + 0.15 * arc), bs.z * (1 - 0.10 * arc));
    }

    inner.position.y = baseY + lift;
    inner.rotation.set(pitchX, 0, rollZ);

    // 2. Animasi Bagian Rig (Tangan, Kaki, Sayap, Roda, Jubah, Api!)
    if (!rig) return;
    const freq = (style.kind === 'lightning' || style.kind === 'ninja') ? 24 : 15;
    const swing = Math.sin(elapsed * freq);

    if (style.kind === 'ninja') {
      rig.leftArm.forEach(a => { a.rotation.x = a.userData._origRot.x + 1.15; });
      rig.rightArm.forEach(a => { a.rotation.x = a.userData._origRot.x + 1.15; });
      rig.leftLeg.forEach(l => { l.rotation.x = l.userData._origRot.x - swing * 0.95; });
      rig.rightLeg.forEach(l => { l.rotation.x = l.userData._origRot.x + swing * 0.95; });
    } else if (style.kind === 'fly') {
      rig.leftArm.forEach(a => { a.rotation.x = a.userData._origRot.x + 0.35; });
      rig.rightArm.forEach(a => { a.rotation.x = a.userData._origRot.x - 1.45; }); // Pose tinju terbang Superman!
      rig.leftLeg.forEach(l => { l.rotation.x = l.userData._origRot.x + 0.28; });
      rig.rightLeg.forEach(l => { l.rotation.x = l.userData._origRot.x + 0.18; });
    } else {
      rig.leftArm.forEach(a => { a.rotation.x = a.userData._origRot.x + swing * 0.78; });
      rig.rightArm.forEach(a => { a.rotation.x = a.userData._origRot.x - swing * 0.78; });
      rig.leftLeg.forEach(l => { l.rotation.x = l.userData._origRot.x - swing * 0.82; });
      rig.rightLeg.forEach(l => { l.rotation.x = l.userData._origRot.x + swing * 0.82; });
    }

    const wingAmp = style.kind === 'dragon' ? 0.72 : 0.45;
    const flap = Math.sin(elapsed * 16) * wingAmp;
    rig.leftWing.forEach(w => { w.rotation.z = w.userData._origRot.z + flap; });
    rig.rightWing.forEach(w => { w.rotation.z = w.userData._origRot.z - flap; });

    rig.wheels.forEach(wh => { wh.rotation.x += 0.45; });
    rig.capes.forEach(cp => { cp.rotation.x = cp.userData._origRot.x + 0.48 + Math.sin(elapsed * 18) * 0.22; });
    rig.tails.forEach(tl => { tl.rotation.y = tl.userData._origRot.y + Math.sin(elapsed * 14) * 0.35; });
    rig.flames.forEach(fl => {
      fl.visible = true;
      const os = fl.userData._origScale;
      const p = 1.15 + Math.sin(elapsed * 36) * 0.35;
      fl.scale.set(os.x * 1.1, os.y * p * 1.45, os.z * 1.1);
    });
    rig.rotors.forEach(rt => { rt.rotation.y += 0.55; });
    rig.auras.forEach(au => { au.rotation.y += 0.12; });
  }

  function animateIdleCharacter(mesh, charData, elapsed, idx) {
    if (!mesh) return;
    const inner = mesh.userData?.charInner || (mesh.children.length > 1 ? mesh.children[mesh.children.length - 1] : mesh);
    if (!inner) return;
    if (inner.userData._baseY === undefined) inner.userData._baseY = inner.position.y;
    const style = getCharacterMoveStyle(charData);
    const baseY = inner.userData._baseY;

    if (style.kind === 'fly' || style.kind === 'dragon') {
      inner.position.y = baseY + 0.16 + Math.sin(elapsed * 3.0 + idx) * 0.08;
    } else {
      inner.position.y = baseY + Math.abs(Math.sin(elapsed * 2.2 + idx)) * 0.03;
    }

    const rig = getRigParts(inner);
    if (!rig) return;
    const gentleFlap = Math.sin(elapsed * 4.5 + idx) * 0.18;
    rig.leftWing.forEach(w => { w.rotation.z = w.userData._origRot.z + gentleFlap; });
    rig.rightWing.forEach(w => { w.rotation.z = w.userData._origRot.z - gentleFlap; });
    rig.capes.forEach(cp => { cp.rotation.x = cp.userData._origRot.x + 0.08 + Math.sin(elapsed * 3.5 + idx) * 0.06; });
    rig.tails.forEach(tl => { tl.rotation.y = tl.userData._origRot.y + Math.sin(elapsed * 3.8 + idx) * 0.16; });
    rig.flames.forEach(fl => {
      const os = fl.userData._origScale;
      const p = 0.65 + Math.sin(elapsed * 14 + idx) * 0.18;
      fl.scale.set(os.x * 0.85, os.y * p, os.z * 0.85);
    });
    rig.auras.forEach(au => { au.rotation.y += 0.025; });
  }

  function resetMovePose(mesh) {
    if (!mesh) return;
    const inner = mesh.userData?.charInner || (mesh.children.length > 1 ? mesh.children[mesh.children.length - 1] : mesh);
    if (!inner) return;
    inner.rotation.set(0, 0, 0);
    if (inner.userData._baseScale) inner.scale.copy(inner.userData._baseScale);
    if (inner.userData._baseY !== undefined) inner.position.y = inner.userData._baseY;
    setTransformerTravelMode(mesh, false);

    const rig = getRigParts(inner);
    if (!rig) return;
    [rig.leftArm, rig.rightArm, rig.leftLeg, rig.rightLeg, rig.leftWing, rig.rightWing, rig.capes, rig.tails].forEach(group => {
      group.forEach(part => {
        if (part.userData._origRot) {
          part.rotation.set(part.userData._origRot.x, part.userData._origRot.y, part.userData._origRot.z);
        }
      });
    });
    rig.flames.forEach(fl => { if (fl.userData._origScale) fl.scale.copy(fl.userData._origScale); });
  }

  function updateRacingPOV(pos, forwardVec, snap = false) {
    if (camMode !== 'pov' || !pos) { setPovVignette(false); return; }
    const fwd = forwardVec ? forwardVec.clone() : new THREE.Vector3(0, 0, -1);
    fwd.y = 0;
    if (fwd.lengthSq() < 0.0001) fwd.set(0, 0, -1); else fwd.normalize();
    targetFov = 58; setPovVignette(true);
    camTargetPos.set(pos.x - fwd.x * 4.4, pos.y + 2.85, pos.z - fwd.z * 4.4);
    ctrlTargetPos.set(pos.x + fwd.x * 3.8, pos.y + 0.92, pos.z + fwd.z * 3.8);
    isCamLerping = true;
    if (snap && window.camera && window.controls) {
      window.camera.position.lerp(camTargetPos, 0.22);
      window.controls.target.lerp(ctrlTargetPos, 0.26);
    }
  }

  // HELPER MATERIAL PERAK METALIK (UNTUK GKKK & KUBAH MASJID AL-AQSHA)
  function makeSilverMat(hex = 0xe2e8f0, rough = 0.24) {
    return new THREE.MeshStandardMaterial({
      color: hex,
      metalness: 0.72,
      roughness: rough,
      envMap: boardEnvMap || null
    });
  }

  // 1. GERBANG KUDUS KOTA KRETEK (GKKK) — BAJA PERAK + RANGKA V + 2 SAYAP BERSIRIP!
  function buildGerbangGKKK3D() {
    const grp = new THREE.Group();
    const steelMat = makeSilverMat(0xe2e8f0, 0.22);
    const steelDark = makeSilverMat(0x94a3b8, 0.32);

    // Pedestal beton bertingkat abu-abu
    grp.add(
      box(2.15, 0.14, 0.62, 0xcbd5e1, 0, 0.07, 0),
      box(1.92, 0.10, 0.50, 0x94a3b8, 0, 0.19, 0)
    );

    // Lengkung rangka tengah perak
    const mainArch = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.068, 8, 22, Math.PI), steelMat);
    mainArch.position.set(0, 0.22, 0);
    grp.add(mainArch);

    // Rangka silang V (truss) di dalam lengkung tengah
    const struts = [
      { x: -0.34, y: 0.44, h: 0.48, rot: -0.34 },
      { x: -0.14, y: 0.52, h: 0.60, rot:  0.28 },
      { x:  0.14, y: 0.52, h: 0.60, rot: -0.28 },
      { x:  0.34, y: 0.44, h: 0.48, rot:  0.34 }
    ];
    struts.forEach(s => {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.06, s.h, 0.08), steelDark);
      bar.position.set(s.x, s.y, 0);
      bar.rotation.z = s.rot;
      grp.add(bar);
    });

    // 2 Sayap Daun Tembakau Bersirip (Kiri & Kanan)
    [-1, 1].forEach(side => {
      const wing = new THREE.Group();
      wing.position.set(side * 0.20, 0.34, -0.02);
      wing.rotation.z = side * -0.52;
      wing.rotation.y = side * 0.26;

      // Bingkai oval luar sayap
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.032, 8, 28), steelMat);
      rim.scale.set(1.28, 0.64, 1);
      rim.position.set(side * 0.56, 0.36, 0);
      wing.add(rim);

      // 9 Kisi-kisi / sirip baja sejajar membentuk tekstur daun tembakau
      for (let i = 1; i <= 9; i++) {
        const u = (i / 10) * 2 - 1; // -0.8 .. +0.8
        const ribLen = Math.sqrt(Math.max(0.08, 1 - u * u)) * 1.38;
        const rib = new THREE.Mesh(new THREE.BoxGeometry(ribLen, 0.022, 0.045), steelDark);
        rib.position.set(side * 0.56, 0.36 + u * 0.34, 0);
        wing.add(rib);
      }
      grp.add(wing);
    });

    // Plakat tulisan "KUDUS KOTA KRETEK" di sisi depan-kanan
    const c = document.createElement('canvas'); c.width = 256; c.height = 64;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#334155'; ctx.fillRect(0, 0, 256, 64);
    ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 6; ctx.strokeRect(3, 3, 250, 58);
    ctx.fillStyle = '#f8fafc'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '900 24px Nunito, sans-serif';
    ctx.fillText('KUDUS KOTA KRETEK', 128, 34);
    const signTex = new THREE.CanvasTexture(c); signTex.anisotropy = maxAniso;
    const signMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.05, 0.24, 0.05),
      [steelDark, steelDark, steelDark, steelDark, new THREE.MeshBasicMaterial({ map: signTex }), steelDark]
    );
    signMesh.position.set(0.32, 0.34, 0.30);
    grp.add(signMesh);

    return grp;
  }

  // 2. KOMPLEK MENARA KUDUS & MASJID AL-AQSHA DETAIL (SESUAI FOTO ASLI!)
  function buildMenaraKudusComplex3D(scale = 1) {
    const root = new THREE.Group();
    const silverDomeMat = makeSilverMat(0xe2e8f0, 0.20);
    const brickDark = 0x8c3114, brickMid = 0xb4491c, brickWarm = 0xc95b26;

    // Pelataran batu + tembok pagar bata merah + gapura candi kecil di depan
    root.add(
      box(2.10, 0.08, 1.18, 0xe7e5e4, 0.04, 0.04, 0),
      box(1.06, 0.22, 0.09, brickDark, -0.44, 0.18, 0.50),
      box(0.22, 0.34, 0.14, brickMid, -0.82, 0.24, 0.50),
      box(0.22, 0.34, 0.14, brickMid, -0.24, 0.24, 0.50),
      cone(0.14, 0.18, 4, brickDark, -0.24, 0.48, 0.50),
      box(0.07, 0.07, 0.02, 0xf8fafc, -0.82, 0.26, 0.575, { basic: true })
    );

    // --- A. MENARA KUDUS (SISI KIRI) ---
    const m = new THREE.Group();
    m.position.set(-0.48, 0.08, -0.02);

    // Kaki / batur bertingkat 4 trap bata merah khas arsitektur Majapahit
    m.add(
      box(0.84, 0.16, 0.80, brickDark, 0, 0.08, 0),
      box(0.76, 0.16, 0.72, brickMid,  0, 0.24, 0),
      box(0.68, 0.16, 0.64, brickWarm, 0, 0.40, 0),
      box(0.60, 0.10, 0.56, brickDark, 0, 0.53, 0)
    );

    // Deretan piring keramik putih-biru ikonik di sekeliling dinding bata
    [-0.25, -0.15, -0.05, 0.05, 0.15, 0.25].forEach(px => {
      m.add(
        box(0.055, 0.055, 0.02, 0xf8fafc, px, 0.41, 0.325, { basic: true }),
        box(0.030, 0.030, 0.022, 0x0284c7, px, 0.41, 0.326, { basic: true })
      );
    });

    // Badan menara ramping + relung pintu candi tinggi di sisi depan
    m.add(
      box(0.48, 0.54, 0.48, brickWarm, 0, 0.84, 0),
      box(0.20, 0.34, 0.08, brickDark, 0, 0.85, 0.25),
      box(0.10, 0.22, 0.04, 0x3b1508,  0, 0.82, 0.29)
    );

    // Pelipit / kepala badan melebar bertingkat + pagar langkan tipis
    m.add(
      box(0.56, 0.07, 0.56, brickDark, 0, 1.14, 0),
      box(0.64, 0.08, 0.64, brickMid,  0, 1.21, 0),
      box(0.70, 0.07, 0.70, brickWarm, 0, 1.28, 0),
      box(0.62, 0.04, 0.62, 0xe7e5e4,  0, 1.33, 0)
    );

    // Ruang bedug terbuka (4 tiang kayu) + JAM BUNDAR PUTIH berjarum!
    [[-0.22, -0.22], [0.22, -0.22], [-0.22, 0.22], [0.22, 0.22]].forEach(([px, pz]) => {
      m.add(cyl(0.026, 0.026, 0.32, 6, 0x3b1d0a, px, 1.50, pz));
    });
    const clockFace = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.03, 16), M(0xffffff, { basic: true }));
    clockFace.rotation.x = Math.PI / 2; clockFace.position.set(0, 1.52, 0.24);
    const clockRim = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.015, 6, 16), M(0x78350f));
    clockRim.position.set(0, 1.52, 0.25);
    const handH = box(0.018, 0.065, 0.02, 0x0f172a, 0, 1.545, 0.255, { basic: true });
    const handM = box(0.055, 0.016, 0.02, 0x0f172a, 0.025, 1.52, 0.255, { basic: true });
    m.add(clockFace, clockRim, handH, handM);

    // Atap Tajug Tumpang 2 Tingkat gelap melebar + ornamen merah sudut + mustaka perak
    const roof1 = cone(0.62, 0.22, 4, 0x261208, 0, 1.72, 0); roof1.rotation.y = Math.PI / 4;
    const roof2 = cone(0.38, 0.22, 4, 0x1c0d06, 0, 1.90, 0); roof2.rotation.y = Math.PI / 4;
    [[-0.41, -0.41], [0.41, -0.41], [-0.41, 0.41], [0.41, 0.41]].forEach(([rx, rz]) => {
      m.add(sph(0.032, 0xdc2626, rx, 1.63, rz));
    });
    const mustaka = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), silverDomeMat);
    mustaka.position.set(0, 2.08, 0); mustaka.scale.set(0.85, 1.35, 0.85);
    m.add(roof1, roof2, mustaka);
    root.add(m);

    // --- B. MASJID AL-AQSHA (SISI KANAN) ---
    const msj = new THREE.Group();
    msj.position.set(0.50, 0.08, -0.02);

    // Dinding putih + lis parapet hijau bergerigi + jendela lengkung gelap
    msj.add(
      box(0.94, 0.50, 0.80, 0xf8fafc, 0, 0.25, 0),
      box(0.98, 0.09, 0.84, 0x15803d, 0, 0.53, 0),
      box(0.34, 0.20, 0.04, 0x166534, 0.20, 0.40, 0.405), // Panel kaligrafi hijau
      box(0.28, 0.05, 0.045, 0xfef08a, 0.20, 0.40, 0.41, { basic: true })
    );
    [-0.30, -0.08, 0.20].forEach(wx => msj.add(box(0.14, 0.18, 0.04, 0x1e293b, wx, 0.20, 0.405)));

    // Kubah Perak Metalik Besar Bergaris (Ribbed Silver Dome) + Puncak
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.34, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.64), silverDomeMat);
    dome.position.set(-0.04, 0.55, -0.04); dome.scale.set(1, 1.18, 1);
    const domeTip = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.18, 8), silverDomeMat);
    domeTip.position.set(-0.04, 1.02, -0.04);
    msj.add(dome, domeTip);

    // 2 Menara Ramping Putih-Hijau di Kanan Depan Masjid
    [[0.46, 0.36], [0.46, -0.18]].forEach(([mx, mz]) => {
      msj.add(
        cyl(0.055, 0.068, 0.84, 8, 0xf8fafc, mx, 0.42, mz),
        cyl(0.072, 0.072, 0.07, 8, 0x15803d, mx, 0.72, mz),
        cyl(0.072, 0.072, 0.06, 8, 0x166534, mx, 0.42, mz),
        new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), silverDomeMat).translateX(mx).translateY(0.87).translateZ(mz)
      );
    });

    root.add(msj);
    root.scale.setScalar(scale);
    return root;
  }

  // 2B. MONUMEN TAMAN OASIS DJARUM KUDUS (TUGU EMAS-PERAK + ASAP BERLIKU 3D!)
  function buildMonumenOasis3D(scale = 1) {
    const grp = new THREE.Group();
    const goldMat = makeSilverMat(0xeab308, 0.24);
    const silverMat = makeSilverMat(0xdbe3ec, 0.20);

    // Plaza batu krem bertingkat + pagar tanaman hijau rapi di sekeliling
    grp.add(
      box(1.56, 0.12, 1.56, 0xe7e5e4, 0, 0.06, 0),
      box(1.18, 0.14, 1.18, 0xd6d3d1, 0, 0.19, 0),
      box(1.48, 0.12, 0.16, 0x15803d, 0, 0.16,  0.64),
      box(1.48, 0.12, 0.16, 0x15803d, 0, 0.16, -0.64),
      box(0.16, 0.12, 1.14, 0x15803d, -0.64, 0.16, 0),
      box(0.16, 0.12, 1.14, 0x15803d,  0.64, 0.16, 0)
    );

    // Batang bawah EMAS (filter) + batang tengah PERAK (menyambung mulus)
    const goldBase = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.175, 0.88, 16), goldMat);
    goldBase.position.set(0, 0.70, 0);
    const silverShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.155, 1.06, 16), silverMat);
    silverShaft.position.set(0, 1.66, 0);
    grp.add(goldBase, silverShaft);

    // Puncak Asap Perak 3D Meruncing (S-Curve + Simpul Spiral persis Monumen Oasis!)
    const smokeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3( 0.00, 2.16,  0.00),
      new THREE.Vector3(-0.15, 2.42,  0.04),
      new THREE.Vector3( 0.18, 2.74,  0.06),
      new THREE.Vector3( 0.02, 2.98, -0.10),
      new THREE.Vector3(-0.24, 3.16,  0.04),
      new THREE.Vector3( 0.14, 3.22,  0.22),
      new THREE.Vector3( 0.24, 3.06,  0.08),
      new THREE.Vector3(-0.18, 3.28, -0.06),
      new THREE.Vector3(-0.08, 3.54,  0.02),
      new THREE.Vector3( 0.04, 3.88,  0.00)
    ]);

    const steps = 48, radSegs = 10;
    const frames = smokeCurve.computeFrenetFrames(steps, false);
    const posArr = [], idxArr = [];
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const pt = smokeCurve.getPointAt(u);
      const N = frames.normals[i], B = frames.binormals[i];
      // Meruncing halus dari 0.135 (pangkal) ke 0.018 (ujung atas)
      const r = 0.135 * Math.pow(1 - u, 0.78) + 0.016;
      for (let j = 0; j <= radSegs; j++) {
        const th = (j / radSegs) * Math.PI * 2;
        const cs = Math.cos(th), sn = Math.sin(th);
        posArr.push(
          pt.x + (N.x * cs + B.x * sn) * r,
          pt.y + (N.y * cs + B.y * sn) * r,
          pt.z + (N.z * cs + B.z * sn) * r
        );
      }
    }
    const row = radSegs + 1;
    for (let i = 0; i < steps; i++) {
      for (let j = 0; j < radSegs; j++) {
        const a = i * row + j, b = a + 1, c = (i + 1) * row + j, d = c + 1;
        idxArr.push(a, b, c, b, d, c);
      }
    }
    const smokeGeo = new THREE.BufferGeometry();
    smokeGeo.setAttribute('position', new THREE.Float32BufferAttribute(posArr, 3));
    smokeGeo.setIndex(idxArr);
    smokeGeo.computeVertexNormals();
    const smokeMesh = new THREE.Mesh(smokeGeo, silverMat);
    grp.add(smokeMesh);

    // 2 Pohon Palem Mini + Tiang Bendera Merah Putih di Sisi Plaza Oasis
    [[-0.56, -0.52], [0.56, -0.52]].forEach(([px, pz]) => {
      grp.add(
        cyl(0.032, 0.048, 0.62, 6, 0x78350f, px, 0.42, pz),
        cone(0.28, 0.22, 6, 0x16a34a, px, 0.76, pz, { flat: true })
      );
    });
    grp.add(
      cyl(0.014, 0.014, 0.82, 6, 0xe2e8f0, 0.44, 0.58, 0.44),
      box(0.22, 0.07, 0.02, 0xdc2626, 0.55, 0.94, 0.44, { basic: true }),
      box(0.22, 0.07, 0.02, 0xffffff, 0.55, 0.87, 0.44, { basic: true })
    );

    grp.scale.setScalar(scale);
    return grp;
  }

  // 2C. PATUNG JENDERAL AHMAD YANI KUDUS (TUGU KREM + LAMBANG KUNING + PATUNG MILITER!)
  function buildPatungAYani3D(scale = 1) {
    const grp = new THREE.Group();
    const statueMat = makeSilverMat(0x94a3b8, 0.34);

    // Bundaran taman ber-kanstin HITAM-PUTIH + hamparan rumput & semak rimbun
    const curbR = 0.92;
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      const seg = box(0.46, 0.14, 0.14, k % 2 === 0 ? 0xf8fafc : 0x0f172a, Math.cos(a) * curbR, 0.07, Math.sin(a) * curbR);
      seg.rotation.y = -a + Math.PI / 2;
      grp.add(seg);
    }
    grp.add(cyl(0.86, 0.88, 0.12, 16, 0x16a34a, 0, 0.06, 0));

    // Pot bunga warna-warni & semak taman di sekeliling tugu (seperti foto aslinya)
    const potCols = [0xf97316, 0x22c55e, 0x38bdf8, 0xec4899, 0xfacc15, 0xef4444];
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + 0.35;
      const px = Math.cos(a) * 0.64, pz = Math.sin(a) * 0.64;
      grp.add(
        cyl(0.11, 0.08, 0.14, 8, potCols[k], px, 0.18, pz),
        sph(0.13, k % 2 === 0 ? 0x15803d : 0x22c55e, px, 0.30, pz, { flat: true })
      );
    }

    // Plinth gelap + Tugu Kotak Krem Tinggi
    grp.add(
      box(0.84, 0.18, 0.84, 0x475569, 0, 0.21, 0),
      box(0.68, 1.38, 0.68, 0xe2cfb3, 0, 0.99, 0),
      box(0.74, 0.08, 0.74, 0x64748b, 0, 1.70, 0)
    );

    // Plakat Lambang Perisai Kuning-Merah di Sisi Depan Tugu (Canvas Texture Tajam!)
    const pc = document.createElement('canvas'); pc.width = 128; pc.height = 192;
    const pctx = pc.getContext('2d');
    pctx.fillStyle = '#c89b3c'; pctx.fillRect(0, 0, 128, 192);
    pctx.strokeStyle = '#78350f'; pctx.lineWidth = 8; pctx.strokeRect(4, 4, 120, 184);
    // Lambang lingkaran kuning + perisai merah-putih di tengah
    pctx.fillStyle = '#facc15'; pctx.beginPath(); pctx.arc(64, 72, 42, 0, Math.PI * 2); pctx.fill();
    pctx.fillStyle = '#dc2626'; pctx.fillRect(46, 54, 36, 20);
    pctx.fillStyle = '#ffffff'; pctx.fillRect(46, 74, 36, 18);
    pctx.fillStyle = '#451a03'; pctx.font = '900 18px Nunito, sans-serif'; pctx.textAlign = 'center';
    pctx.fillText('JEND. A. YANI', 64, 148);
    pctx.fillText('KUDUS', 64, 170);
    const plaqueTex = new THREE.CanvasTexture(pc); plaqueTex.anisotropy = maxAniso;
    const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.78, 0.04), new THREE.MeshBasicMaterial({ map: plaqueTex }));
    plaque.position.set(0, 1.12, 0.345);
    grp.add(plaque);

    // 2 Lengan Lampu Sorot Melengkung di Sudut Atas Tugu
    [-0.36, 0.36].forEach(sx => {
      grp.add(
        box(0.18, 0.03, 0.03, 0x94a3b8, sx * 1.18, 1.72, 0.24),
        cyl(0.025, 0.025, 0.16, 6, 0x94a3b8, sx * 1.38, 1.80, 0.24),
        sph(0.048, 0xfef08a, sx * 1.38, 1.90, 0.24, { basic: true })
      );
    });

    // --- PATUNG JENDERAL AHMAD YANI (BERDIRI TEGAP BERSERAGAM MILITER!) ---
    const st = new THREE.Group();
    st.position.set(0, 1.74, 0);

    // Alas kaki patung + 2 kaki celana militer + sepatu bot
    st.add(
      new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.36), statueMat).translateY(0.03),
      new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.082, 0.56, 10), statueMat).translateX(-0.095).translateY(0.34),
      new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.082, 0.56, 10), statueMat).translateX( 0.095).translateY(0.34),
      new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.08, 0.20), statueMat).translateX(-0.095).translateY(0.08).translateZ(0.03),
      new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.08, 0.20), statueMat).translateX( 0.095).translateY(0.08).translateZ(0.03)
    );

    // Badan jas militer (tunik berkancing & sabuk pinggang)
    st.add(
      new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.52, 0.22), statueMat).translateY(0.88),
      new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.06, 0.24), makeSilverMat(0x64748b, 0.4)).translateY(0.76),
      new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.08, 0.20), statueMat).translateY(1.12) // Bahu tegap
    );

    // Tangan kanan lurus di samping + Tangan kiri menekuk ke depan (sikap khas patung A. Yani!)
    const armR = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.052, 0.46, 8), statueMat);
    armR.position.set(-0.24, 0.88, 0.01); armR.rotation.z = 0.08;
    const armLUp = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.052, 0.26, 8), statueMat);
    armLUp.position.set(0.24, 0.98, 0.02); armLUp.rotation.z = -0.14;
    const armLFore = new THREE.Mesh(new THREE.CylinderGeometry(0.050, 0.044, 0.26, 8), statueMat);
    armLFore.position.set(0.22, 0.86, 0.14); armLFore.rotation.x = Math.PI / 2.2;
    st.add(armR, armLUp, armLFore);

    // Leher + Kepala + Topi Pet Perwira Militer!
    st.add(
      new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.08, 8), statueMat).translateY(1.18),
      new THREE.Mesh(new THREE.SphereGeometry(0.125, 12, 10), statueMat).translateY(1.30),
      // Topi Pet Perwira (crown lebar + visor depan)
      new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.09, 12), statueMat).translateY(1.42),
      new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.028, 0.14), makeSilverMat(0x475569, 0.35)).translateY(1.38).translateZ(0.11)
    );

    grp.add(st);
    grp.scale.setScalar(scale);
    return grp;
  }

  // -----------------------------------------------------------------------
  // 40 MINIATUR DIORAMA 3D REALISTIS KHAS LOKASI KOTA KUDUS
  // -----------------------------------------------------------------------
  function buildCityLandmark3D(tile) {
    const g = new THREE.Group();
    const lm = tile.lm;

    // Alas miniatur tematik (berbeda-beda tiap jenis lokasi: rumput, aspal, kayu, bata, batu)
    const addBase = (hex = 0xe7e5e4, rimHex = 0x94a3b8) => {
      g.add(
        box(1.50, 0.06, 0.78, rimHex, 0, 0.03, 0),
        box(1.42, 0.05, 0.70, hex,    0, 0.075, 0)
      );
    };

    if (lm === 'gkkk_gate') {
      // 0. START — Gerbang Kudus Kota Kretek (GKKK)
      const gkkk = buildGerbangGKKK3D();
      gkkk.position.set(0, 0.01, -0.88);
      g.add(gkkk);

    } else if (lm === 'menara_kudus') {
      // 39. MENARA KUDUS — Komplek Menara & Masjid Al-Aqsha
      const mkTile = buildMenaraKudusComplex3D(0.72);
      mkTile.position.set(0, 0.06, 0);
      g.add(mkTile);

    } else if (lm === 'taman_oasis') {
      // 14. TAMAN OASIS DJARUM — Tugu Asap Emas-Perak + Kolam Taman
      addBase(0x22c55e, 0xd6d3d1);
      g.add(cyl(0.24, 0.24, 0.03, 12, 0x38bdf8, -0.46, 0.105, 0.12));
      const oasisMini = buildMonumenOasis3D(0.30);
      oasisMini.position.set(0.06, 0.09, -0.02);
      g.add(oasisMini);

    } else if (lm === 'simpang_tujuh') {
      // 37. SIMPANG TUJUH — Masjid Agung Kudus + Pendopo Kabupaten + Tiang Bendera
      addBase(0x65a30d, 0xd6d3d1);
      // Masjid Agung (Kiri)
      g.add(
        box(0.66, 0.34, 0.46, 0xf8fafc, -0.34, 0.26, -0.02),
        box(0.70, 0.06, 0.50, 0x15803d, -0.34, 0.45, -0.02),
        sph(0.22, 0x16a34a, -0.34, 0.52, -0.02),
        cyl(0.04, 0.055, 0.84, 8, 0xf8fafc, -0.62, 0.52, 0.12),
        cone(0.075, 0.16, 8, 0xfacc15, -0.62, 0.99, 0.12)
      );
      // Pendopo Kabupaten Kudus (Kanan)
      const joglo1 = cone(0.42, 0.24, 4, 0x92400e, 0.36, 0.46, -0.02); joglo1.rotation.y = Math.PI / 4;
      const joglo2 = cone(0.22, 0.20, 4, 0x78350f, 0.36, 0.65, -0.02); joglo2.rotation.y = Math.PI / 4;
      g.add(box(0.56, 0.24, 0.42, 0xfef3c7, 0.36, 0.22, -0.02), joglo1, joglo2);
      // Tiang Bendera RI di tengah
      g.add(
        cyl(0.015, 0.018, 0.72, 6, 0xe2e8f0, 0.02, 0.46, 0.22),
        box(0.18, 0.055, 0.02, 0xdc2626, 0.11, 0.77, 0.22, { basic: true }),
        box(0.18, 0.055, 0.02, 0xffffff, 0.11, 0.715, 0.22, { basic: true })
      );

    } else if (lm === 'kuliner_lentog') {
      // 1. TANJUNG KARANG — Warung Tenda & Pikulan Lentog Tanjung
      addBase(0xd6d3d1, 0x78716c);
      // Tenda warung bergaris hijau-putih + 4 tiang bambu
      [[-0.56, -0.22], [0.18, -0.22], [-0.56, 0.22], [0.18, 0.22]].forEach(([px, pz]) => {
        g.add(cyl(0.022, 0.026, 0.56, 6, 0x78350f, px, 0.38, pz));
      });
      g.add(
        box(0.84, 0.07, 0.54, 0x16a34a, -0.19, 0.67, 0),
        box(0.86, 0.05, 0.14, 0xffffff, -0.19, 0.675, 0.18),
        // Meja pikulan kayu + 2 panci aluminium lodeh tahu/nangka
        box(0.62, 0.24, 0.26, 0xb45309, -0.20, 0.22, -0.04),
        cyl(0.11, 0.10, 0.16, 10, 0xe2e8f0, -0.36, 0.41, -0.04),
        cyl(0.11, 0.10, 0.16, 10, 0xcbd5e1, -0.06, 0.41, -0.04),
        // Bangku kayu panjang di depan
        box(0.56, 0.06, 0.12, 0x92400e, -0.20, 0.15, 0.20),
        // Mangkuk Lentog beralas daun pisang di kanan
        cyl(0.20, 0.14, 0.10, 12, 0xfef08a, 0.46, 0.15, 0.04),
        cyl(0.16, 0.16, 0.03, 10, 0x22c55e, 0.46, 0.21, 0.04),
        sph(0.07, 0xf8fafc, 0.43, 0.25, 0.04), sph(0.065, 0xd97706, 0.50, 0.24, 0.06)
      );

    } else if (lm === 'desa_kaliwungu') {
      // 3. KALIWUNGU — Desa Wisata, Gapura Bata & Sawah Terasering
      addBase(0x65a30d, 0x78350f);
      // Rumah Joglo Desa (Kiri)
      const rf = cone(0.40, 0.26, 4, 0xb45309, -0.34, 0.48, -0.06); rf.rotation.y = Math.PI / 4;
      g.add(box(0.54, 0.24, 0.38, 0xfef3c7, -0.34, 0.22, -0.06), rf);
      // Gapura bata desa kecil di depan kiri
      g.add(
        box(0.09, 0.34, 0.09, 0x9a3412, -0.52, 0.26, 0.24),
        box(0.09, 0.34, 0.09, 0x9a3412, -0.16, 0.26, 0.24),
        box(0.46, 0.07, 0.11, 0xc2410c, -0.34, 0.44, 0.24)
      );
      // Terasering sawah hijau & pohon rindang (Kanan)
      g.add(
        box(0.56, 0.07, 0.54, 0x4ade80, 0.36, 0.13, 0),
        box(0.44, 0.08, 0.36, 0x22c55e, 0.36, 0.20, -0.08),
        cyl(0.04, 0.06, 0.38, 6, 0x78350f, 0.52, 0.34, -0.16),
        sph(0.18, 0x15803d, 0.52, 0.56, -0.16, { flat: true })
      );

    } else if (lm === 'bus_jati') {
      // 5. TERMINAL INDUK JATI — Kanopi Peron Memanjang + 2 Bus AKAP Kudus
      addBase(0x475569, 0x334155);
      // Gedung & kanopi peron terminal di belakang
      g.add(
        box(1.32, 0.28, 0.22, 0xf8fafc, 0, 0.24, -0.22),
        box(1.38, 0.06, 0.42, 0x0284c7, 0, 0.52, -0.10),
        box(1.38, 0.04, 0.44, 0xfacc15, 0, 0.56, -0.10)
      );
      [-0.56, 0, 0.56].forEach(px => g.add(cyl(0.025, 0.03, 0.42, 6, 0x64748b, px, 0.31, 0.06)));
      // Bus 1 (Merah-Kuning) & Bus 2 (Biru-Putih)
      [[-0.32, 0xdc2626, 0xfacc15], [0.34, 0x2563eb, 0xf8fafc]].forEach(([bx, cMain, cAcc]) => {
        g.add(
          box(0.54, 0.22, 0.24, cMain, bx, 0.24, 0.18),
          box(0.55, 0.08, 0.25, 0x38bdf8, bx, 0.28, 0.18),
          box(0.55, 0.05, 0.25, cAcc, bx, 0.18, 0.18),
          cyl(0.05, 0.05, 0.26, 8, 0x0f172a, bx - 0.16, 0.13, 0.18),
          cyl(0.05, 0.05, 0.26, 8, 0x0f172a, bx + 0.16, 0.13, 0.18)
        );
      });

    } else if (lm === 'kaw_jati') {
      // 6. KAWASAN JATI — Gedung Kantor Modern + Pabrik Atap Gergaji + Cerobong
      addBase(0x94a3b8, 0x475569);
      // Gedung kantor kaca (Kiri)
      g.add(
        box(0.46, 0.68, 0.42, 0x1e3a8a, -0.40, 0.44, -0.04),
        box(0.48, 0.12, 0.44, 0x38bdf8, -0.40, 0.56, -0.04),
        box(0.48, 0.12, 0.44, 0x38bdf8, -0.40, 0.34, -0.04),
        box(0.50, 0.06, 0.46, 0xfacc15, -0.40, 0.80, -0.04)
      );
      // Aula pabrik atap gergaji (Kanan) + cerobong putih-merah
      g.add(box(0.68, 0.30, 0.44, 0xf1f5f9, 0.24, 0.25, -0.04));
      [0.02, 0.24, 0.46].forEach(rx => {
        const saw = cone(0.16, 0.18, 4, 0x0284c7, rx, 0.48, -0.04); saw.rotation.y = Math.PI / 4; g.add(saw);
      });
      g.add(
        cyl(0.04, 0.06, 0.82, 8, 0xf8fafc, 0.58, 0.50, -0.18),
        cyl(0.048, 0.052, 0.14, 8, 0xdc2626, 0.58, 0.74, -0.18)
      );

    } else if (lm === 'museum_kretek') {
      // 8. MUSEUM KRETEK — Rumah Adat Joglo Pencu Kudus (Atap Curam 60° + Umpak + Gebyog!)
      addBase(0xd6d3d1, 0x78350f);
      // Pondasi umpak batu tinggi (peil tinggi khas Kudus)
      g.add(box(0.96, 0.12, 0.54, 0x78716c, -0.10, 0.16, -0.02));
      // Dinding kayu jati ukir Gebyog + pintu kupu tarung emas + teras Jogosatru
      g.add(
        box(0.84, 0.28, 0.44, 0x6b3210, -0.10, 0.36, -0.04),
        box(0.28, 0.22, 0.04, 0xd97706, -0.10, 0.34,  0.19),
        box(0.88, 0.08, 0.22, 0x92400e, -0.10, 0.48,  0.18) // Atap panggang-pe teras
      );
      // Atap Joglo Pencu 2 tingkat SUPER CURAM khas Kudus!
      const baseRoof = cone(0.62, 0.26, 4, 0x9a3412, -0.10, 0.62, -0.04); baseRoof.rotation.y = Math.PI / 4;
      const pencuTop = cone(0.30, 0.48, 4, 0x7c2d12, -0.10, 0.94, -0.04); pencuTop.rotation.y = Math.PI / 4;
      g.add(baseRoof, pencuTop, box(0.18, 0.06, 0.05, 0xfacc15, -0.10, 1.18, -0.04));
      // Monumen daun tembakau hijau di halaman kanan
      g.add(
        cyl(0.14, 0.18, 0.12, 8, 0xe7e5e4, 0.50, 0.16, 0.08),
        cone(0.13, 0.40, 6, 0x16a34a, 0.50, 0.42, 0.08, { flat: true })
      );

    } else if (lm === 'taman_krida') {
      // 9. TAMAN KRIDA WISATA — Patung Dinosaurus Hijau + Kolam Air Mancur + Gapura
      addBase(0x4ade80, 0x15803d);
      // Kolam air mancur bundar di kiri
      g.add(
        cyl(0.26, 0.28, 0.08, 12, 0xe2e8f0, -0.40, 0.14, 0.04),
        cyl(0.21, 0.21, 0.09, 12, 0x38bdf8, -0.40, 0.15, 0.04),
        cyl(0.03, 0.04, 0.22, 6, 0xbae6fd, -0.40, 0.28, 0.04, { basic: true })
      );
      // Patung Dinosaurus Leher Panjang (Ikon Taman Krida Kudus!) di tengah-kanan
      const dino = new THREE.Group(); dino.position.set(0.24, 0.10, 0.02);
      dino.add(
        box(0.34, 0.18, 0.18, 0x16a34a, 0, 0.22, 0),       // Badan
        cyl(0.04, 0.045, 0.20, 6, 0x15803d, -0.11, 0.10, -0.06),
        cyl(0.04, 0.045, 0.20, 6, 0x15803d,  0.11, 0.10, -0.06),
        cyl(0.04, 0.045, 0.20, 6, 0x15803d, -0.11, 0.10,  0.06),
        cyl(0.04, 0.045, 0.20, 6, 0x15803d,  0.11, 0.10,  0.06),
        cyl(0.045, 0.07, 0.42, 6, 0x22c55e, -0.18, 0.44, 0), // Leher panjang
        sph(0.075, 0x22c55e, -0.22, 0.64, 0),                // Kepala
        cone(0.06, 0.30, 5, 0x15803d, 0.28, 0.20, 0)         // Ekor
      );
      dino.children[dino.children.length - 1].rotation.z = -1.25;
      g.add(dino);
      // Gapura taman warna-warni
      const arch = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.045, 6, 14, Math.PI), M(0xf97316));
      arch.position.set(-0.04, 0.12, -0.24);
      g.add(arch);

    } else if (lm === 'gor_wergu') {
      // 11. GOR & STADION WERGU — Stadion Sepak Bola + 4 Menara Lampu Sorot + Kubah GOR
      addBase(0x94a3b8, 0x475569);
      // Stadion Wergu Wetan (Kiri-Tengah)
      g.add(
        box(0.84, 0.22, 0.56, 0xe2e8f0, -0.22, 0.20, 0),
        box(0.62, 0.23, 0.38, 0x22c55e, -0.22, 0.21, 0),
        box(0.03, 0.24, 0.36, 0xffffff, -0.22, 0.21, 0, { basic: true }), // Garis tengah lapangan
        box(0.82, 0.06, 0.14, 0x0284c7, -0.22, 0.36, -0.22) // Atap tribun utama
      );
      // 4 Menara Lampu Sorot Stadion
      [[-0.60, -0.24], [0.16, -0.24], [-0.60, 0.24], [0.16, 0.24]].forEach(([lx, lz]) => {
        g.add(
          cyl(0.018, 0.025, 0.58, 6, 0x475569, lx, 0.40, lz),
          box(0.11, 0.06, 0.05, 0xfef08a, lx, 0.70, lz, { basic: true })
        );
      });
      // Gedung Kubah GOR Bung Karno (Kanan)
      g.add(
        cyl(0.26, 0.28, 0.24, 12, 0xf8fafc, 0.44, 0.22, 0),
        sph(0.25, 0x0ea5e9, 0.44, 0.34, 0)
      );

    } else if (lm === 'kampus_umk') {
      // 13. KAMPUS UMK BAE — Gedung Rektorat Putih-Biru-Kuning + Monumen Logo U UMK!
      addBase(0x22c55e, 0xd6d3d1);
      // Gedung Rektorat UMK 3 lantai (putih + kaca biru + aksen kuning UMK)
      g.add(
        box(1.16, 0.44, 0.38, 0xf8fafc, 0, 0.32, -0.10),
        box(1.18, 0.08, 0.40, 0x0284c7, 0, 0.36, -0.10),
        box(1.18, 0.07, 0.40, 0x0369a1, 0, 0.56, -0.10),
        box(0.42, 0.20, 0.42, 0x1d4ed8, 0, 0.64, -0.10),
        box(0.46, 0.05, 0.44, 0xfacc15, 0, 0.76, -0.10)
      );
      // Monumen Logo Bentuk 'U' Kuning-Biru khas UMK di halaman depan!
      g.add(
        box(0.32, 0.08, 0.20, 0xe2e8f0, 0, 0.14, 0.22),
        box(0.05, 0.22, 0.05, 0xfacc15, -0.09, 0.28, 0.22, { basic: true }),
        box(0.05, 0.22, 0.05, 0xfacc15,  0.09, 0.28, 0.22, { basic: true }),
        box(0.22, 0.05, 0.05, 0x0284c7,  0.00, 0.19, 0.22, { basic: true })
      );

    } else if (lm === 'train') {
      // 15. STASIUN KUDUS (1880-an) — 2 Bangunan Kolonial Kembar + Kanopi Peron + Lokomotif Klasik!
      addBase(0x78716c, 0x44403c);
      // 2 Bangunan Stasiun Kembar Krem-Putih berkaca kuning & atap genteng merah
      [-0.50, 0.50].forEach(sx => {
        const rf = cone(0.26, 0.18, 4, 0xb91c1c, sx, 0.56, -0.06); rf.rotation.y = Math.PI / 4;
        g.add(
          box(0.34, 0.36, 0.48, 0xfef3c7, sx, 0.28, -0.06),
          box(0.12, 0.14, 0.50, 0xfde047, sx, 0.30, -0.06), // Kaca kuning khas Stasiun Kudus!
          rf
        );
      });
      // Kanopi peron besi memanjang di tengah
      g.add(
        box(0.76, 0.05, 0.42, 0x64748b, 0, 0.50, -0.06),
        cyl(0.02, 0.02, 0.40, 6, 0x334155, -0.22, 0.30, -0.20),
        cyl(0.02, 0.02, 0.40, 6, 0x334155,  0.22, 0.30, -0.20)
      );
      // Rel ganda & Lokomotif Uap Klasik Hitam-Merah
      g.add(
        box(1.36, 0.03, 0.04, 0x1e293b, 0, 0.11, 0.12),
        box(1.36, 0.03, 0.04, 0x1e293b, 0, 0.11, 0.26),
        box(0.54, 0.18, 0.16, 0x1e293b, 0, 0.22, 0.19),
        box(0.56, 0.05, 0.17, 0xdc2626, 0, 0.15, 0.19),
        cyl(0.035, 0.045, 0.16, 6, 0x0f172a, -0.18, 0.36, 0.19) // Cerobong uap
      );

    } else if (lm === 'pasar_kliwon') {
      // 16. PASAR KLIWON KUDUS — Gedung Grosir 3 Lantai + Atap Limasan Jawa + Kios
      addBase(0xcbd5e1, 0x64748b);
      g.add(
        box(1.26, 0.46, 0.50, 0xfef3c7, 0, 0.33, -0.04),
        box(1.28, 0.06, 0.52, 0xea580c, 0, 0.36, -0.04),
        box(1.28, 0.06, 0.52, 0xd97706, 0, 0.56, -0.04),
        // Deretan jendela & kanopi kios lantai bawah
        box(1.14, 0.10, 0.10, 0x0284c7, 0, 0.26, 0.24)
      );
      // Atap Limasan Jawa di tengah atas gedung grosir
      const limasan = cone(0.46, 0.26, 4, 0xb45309, 0, 0.72, -0.04); limasan.rotation.y = Math.PI / 4;
      g.add(limasan, box(0.48, 0.10, 0.04, 0x1d4ed8, 0, 0.50, 0.23));

    } else if (lm === 'pasar_bitingan') {
      // 18. PASAR BITINGAN — Hanggar Pasar Induk + Tenda Kuliner Malam Warna-Warni
      addBase(0x94a3b8, 0x475569);
      // 2 Hanggar besar beratap merah-putih di belakang
      [-0.34, 0.34].forEach(hx => {
        const rf = cone(0.36, 0.22, 4, 0xdc2626, hx, 0.46, -0.12); rf.rotation.y = Math.PI / 4;
        g.add(box(0.56, 0.26, 0.36, 0xf8fafc, hx, 0.23, -0.12), rf);
      });
      // 3 Tenda lapak pedagang malam di depan
      [[-0.46, 0x0284c7], [0.0, 0xf97316], [0.46, 0xeab308]].forEach(([tx, col]) => {
        g.add(
          box(0.32, 0.16, 0.20, 0x78350f, tx, 0.18, 0.20),
          box(0.36, 0.06, 0.24, col, tx, 0.30, 0.20)
        );
      });

    } else if (lm === 'sentra_jenang') {
      // 19. JL. SUNAN KUDUS — Museum Jenang Mubarok (Fasad Emas) + Mangkuk Soto Kudus!
      addBase(0xfef3c7, 0xb45309);
      // Fasad Museum Jenang Mubarok bernuansa Emas-Cokelat (Kiri)
      const jRoof = cone(0.44, 0.24, 4, 0x78350f, -0.28, 0.66, -0.02); jRoof.rotation.y = Math.PI / 4;
      g.add(
        box(0.72, 0.44, 0.44, 0x92400e, -0.28, 0.32, -0.02),
        box(0.56, 0.26, 0.04, 0xfacc15, -0.28, 0.36,  0.21, { em: 0xb45309 }), // Panel kaligrafi emas
        box(0.76, 0.06, 0.48, 0xfde047, -0.28, 0.54, -0.02),
        jRoof
      );
      // Mangkuk Soto Kerbau Kudus Porselen Putih-Biru + Kuah + Seledri (Kanan)
      g.add(
        cyl(0.28, 0.15, 0.24, 14, 0xffffff, 0.38, 0.22, 0.04),
        cyl(0.25, 0.25, 0.05, 14, 0x0284c7, 0.38, 0.28, 0.04), // Lis biru mangkuk klasik
        cyl(0.24, 0.24, 0.03, 12, 0xd97706, 0.38, 0.34, 0.04), // Kuah soto hangat
        sph(0.07, 0x16a34a, 0.36, 0.37, 0.04), sph(0.06, 0xfef08a, 0.44, 0.36, 0.06)
      );

    } else if (lm === 'patiayam') {
      // 21. MUSEUM PATIAYAM — Gapura Gading Gajah + Gedung Museum + Patung Stegodon 3D!
      addBase(0xa16207, 0x78350f);
      // Bukit Dome Patiayam & Gedung Museum 2 Lantai di belakang
      g.add(
        cone(0.38, 0.46, 6, 0x65a30d, -0.44, 0.32, -0.12, { flat: true }),
        box(0.66, 0.38, 0.34, 0xfef3c7, 0.26, 0.29, -0.14),
        box(0.70, 0.07, 0.38, 0x92400e, 0.26, 0.50, -0.14)
      );
      // Patung Gajah Purba Stegodon 3D di depan kiri (badan + kepala + belalai + 2 gading!)
      const el = new THREE.Group(); el.position.set(-0.22, 0.10, 0.14);
      el.add(
        box(0.32, 0.22, 0.20, 0x78716c, 0, 0.24, 0),
        cyl(0.04, 0.045, 0.16, 6, 0x57534e, -0.10, 0.08, -0.06),
        cyl(0.04, 0.045, 0.16, 6, 0x57534e,  0.10, 0.08, -0.06),
        cyl(0.04, 0.045, 0.16, 6, 0x57534e, -0.10, 0.08,  0.06),
        cyl(0.04, 0.045, 0.16, 6, 0x57534e,  0.10, 0.08,  0.06),
        sph(0.11, 0x78716c, 0.18, 0.28, 0),
        cyl(0.025, 0.04, 0.22, 6, 0x78716c, 0.27, 0.18, 0) // Belalai
      );
      // 2 Gading panjang melengkung khas Stegodon
      [-0.06, 0.06].forEach(gz => {
        const tusk = cyl(0.012, 0.022, 0.26, 6, 0xfefce8, 0.29, 0.24, gz);
        tusk.rotation.z = -1.1; el.add(tusk);
      });
      g.add(el);
      // Gapura Gading Gajah Raksasa di pintu kanan depan
      const g1 = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.035, 6, 12, Math.PI * 0.8), M(0xfefce8));
      g1.position.set(0.36, 0.24, 0.20); g1.rotation.z = 0.2;
      g.add(g1);

    } else if (lm === 'waduk_logung') {
      // 23. WADUK LOGUNG DAWE — Air Bendungan + Dinding Dam + Spillway Pelimpah + Perahu!
      addBase(0x0284c7, 0x0369a1);
      // Bukit hijau Dawe di sisi kiri & kanan belakang
      g.add(
        cone(0.36, 0.54, 6, 0x15803d, -0.48, 0.36, -0.14, { flat: true }),
        cone(0.32, 0.48, 6, 0x16a34a,  0.48, 0.34, -0.14, { flat: true }),
        // Tanggul dam beton melintang + jalan inspeksi
        box(1.22, 0.24, 0.18, 0xcbd5e1, 0, 0.22, 0.06),
        // Saluran pelimpah (Ogee Spillway) air putih mengalir ke bawah!
        box(0.34, 0.25, 0.26, 0x7dd3fc, 0, 0.22, 0.16, { basic: true }),
        box(0.34, 0.06, 0.14, 0xffffff, 0, 0.12, 0.28, { basic: true }),
        // Perahu wisata mini di danau belakang
        box(0.28, 0.07, 0.12, 0xfacc15, -0.06, 0.14, -0.16),
        // Menara pandang kecil di sisi kanan dam
        cyl(0.05, 0.06, 0.42, 6, 0xf8fafc, 0.36, 0.44, 0.06),
        cone(0.10, 0.12, 6, 0xdc2626, 0.36, 0.70, 0.06)
      );

    } else if (lm === 'waterpark') {
      // 24. KRETEK WATERPARK — Kolam Biru + Ember Tumpah + Seluncuran Spiral + Payung!
      addBase(0x38bdf8, 0xe2e8f0);
      // Menara Ember Tumpah (Kiri)
      g.add(
        box(0.28, 0.56, 0.28, 0xfacc15, -0.38, 0.38, -0.06),
        cyl(0.14, 0.10, 0.16, 10, 0xef4444, -0.38, 0.72, -0.06), // Ember tumpah atas
        box(0.12, 0.32, 0.08, 0xbae6fd, -0.22, 0.48, -0.06, { basic: true }) // Cipratan air
      );
      // Seluncuran air lengkung merah-oranye
      const slide = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.07, 6, 14, Math.PI * 0.78), M(0xf97316));
      slide.position.set(0.02, 0.38, -0.04); slide.rotation.z = -0.35;
      g.add(slide);
      // Payung pantai warna-warni di kanan kolam
      g.add(
        cyl(0.02, 0.02, 0.36, 6, 0xf8fafc, 0.48, 0.28, 0.12),
        cone(0.22, 0.12, 8, 0xec4899, 0.48, 0.48, 0.12)
      );

    } else if (lm === 'ojek_colo') {
      // 25. TERMINAL COLO — Shelter Pangkalan Ojek Muria + 2 Motor Ojek 3D!
      addBase(0x64748b, 0x15803d);
      // Shelter pangkalan beratap hijau-kuning
      g.add(
        box(0.76, 0.36, 0.36, 0x15803d, -0.26, 0.28, -0.12),
        box(0.84, 0.08, 0.44, 0xfacc15, -0.26, 0.50, -0.12)
      );
      // 2 Motor Ojek Gunung 3D siap narik ke Sunan Muria
      [[0.36, -0.06, 0xef4444], [0.32, 0.20, 0x0284c7]].forEach(([mx, mz, col]) => {
        g.add(
          box(0.38, 0.14, 0.12, col, mx, 0.21, mz),
          box(0.12, 0.10, 0.16, 0x1e293b, mx - 0.12, 0.31, mz), // Setang
          cyl(0.07, 0.07, 0.08, 8, 0x0f172a, mx - 0.13, 0.14, mz),
          cyl(0.07, 0.07, 0.08, 8, 0x0f172a, mx + 0.13, 0.14, mz)
        );
      });

    } else if (lm === 'pijar_park') {
      // 26. PIJAR PARK KAJAR — Hutan Pinus + Cottage A-Frame + Dek Kedai Pinus + Glamping!
      addBase(0x16a34a, 0x78350f);
      // Hutan Pinus di belakang kiri & kanan
      [[-0.52, -0.18, 0.88], [-0.26, -0.22, 0.72], [0.52, -0.16, 0.84]].forEach(([px, pz, ph]) => {
        g.add(
          cyl(0.03, 0.045, 0.30, 6, 0x78350f, px, 0.24, pz),
          cone(0.20, ph * 0.65, 6, 0x14532d, px, 0.38 + ph * 0.3, pz, { flat: true }),
          cone(0.14, ph * 0.45, 6, 0x15803d, px, 0.56 + ph * 0.3, pz, { flat: true })
        );
      });
      // Cottage Kayu A-Frame Estetik di tengah!
      const cabin = cone(0.32, 0.46, 4, 0x78350f, 0.06, 0.34, -0.06); cabin.rotation.y = Math.PI / 4;
      g.add(
        cabin,
        box(0.22, 0.22, 0.06, 0xfef08a, 0.06, 0.22, 0.12, { basic: true }), // Kaca hangat cottage
        // Dek kayu Kedai Pinus di kanan depan + tenda glamping putih di kiri depan
        box(0.42, 0.06, 0.28, 0xb45309, 0.42, 0.13, 0.16),
        cone(0.20, 0.26, 6, 0xfefce8, -0.34, 0.23, 0.16)
      );

    } else if (lm === 'montel') {
      // 27. AIR TERJUN MONTEL COLO — Tebing Batu Berundak + Curug Deras + Jembatan Bambu!
      addBase(0x15803d, 0x57534e);
      // Tebing batu berundak lumut di belakang
      g.add(
        box(1.18, 0.72, 0.34, 0x57534e, 0, 0.46, -0.14, { flat: true }),
        box(0.72, 0.24, 0.38, 0x44403c, -0.24, 0.80, -0.14, { flat: true }),
        // Air terjun deras putih-biru + buih di kolam jernih
        box(0.24, 0.76, 0.10, 0x7dd3fc, 0.06, 0.48, 0.04, { basic: true }),
        box(0.14, 0.74, 0.12, 0xffffff, 0.06, 0.48, 0.05, { basic: true }),
        cyl(0.38, 0.40, 0.06, 12, 0x0ea5e9, 0.06, 0.12, 0.18),
        sph(0.10, 0xffffff, 0.06, 0.16, 0.10, { basic: true }),
        // Jembatan bambu kecil di depan kolam
        box(0.56, 0.05, 0.14, 0xb45309, -0.34, 0.18, 0.22)
      );

    } else if (lm === 'rahtawu') {
      // 29. DESA RAHTAWU — Puncak Abiyoso + Sungai Kali Gelis + Jembatan & Gazebo!
      addBase(0x4d7c0f, 0x57534e);
      // 2 Puncak Pegunungan Rahtawu (Abiyoso & Saptorenggo)
      g.add(
        cone(0.46, 0.86, 6, 0x15803d, -0.30, 0.52, -0.10, { flat: true }),
        cone(0.36, 0.68, 6, 0x16a34a,  0.28, 0.44, -0.12, { flat: true }),
        // Aliran Kali Gelis berbatu di depan
        box(1.38, 0.05, 0.22, 0x38bdf8, 0, 0.12, 0.20),
        sph(0.08, 0x78716c, -0.42, 0.15, 0.22), sph(0.07, 0x78716c, 0.46, 0.15, 0.18)
      );
      // Jembatan lengkung & Gazebo tepi sungai
      const br = new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.04, 6, 12, Math.PI), M(0x92400e));
      br.position.set(0, 0.14, 0.20); br.rotation.y = Math.PI / 2;
      const gzRoof = cone(0.22, 0.16, 4, 0xb45309, 0.46, 0.40, 0.06); gzRoof.rotation.y = Math.PI / 4;
      g.add(br, box(0.22, 0.16, 0.22, 0xfef3c7, 0.46, 0.22, 0.06), gzRoof);

    } else if (lm === 'sunan_muria') {
      // 31. MAKAM SUNAN MURIA COLO — Tangga Lereng + Gapura Paduraksa Bata + Masjid Tajug 3!
      addBase(0x15803d, 0x78350f);
      // Bukit hijau berundak + tangga batu menanjak di depan
      g.add(
        cyl(0.56, 0.68, 0.28, 8, 0x166534, 0, 0.24, -0.04, { flat: true }),
        box(0.24, 0.08, 0.24, 0xd6d3d1, 0, 0.14, 0.24),
        box(0.24, 0.14, 0.16, 0xe7e5e4, 0, 0.20, 0.16),
        // Gapura Paduraksa Bata Merah khas Walisongo di depan masjid
        box(0.10, 0.28, 0.09, 0x9a3412, -0.14, 0.46, 0.16),
        box(0.10, 0.28, 0.09, 0x9a3412,  0.14, 0.46, 0.16),
        cone(0.20, 0.16, 4, 0x7c2d12, 0, 0.66, 0.16)
      );
      // Masjid Sunan Muria beratap Tajug Tumpang 3 di puncak!
      const t1 = cone(0.42, 0.18, 4, 0x451a03, 0, 0.68, -0.08); t1.rotation.y = Math.PI / 4;
      const t2 = cone(0.28, 0.16, 4, 0x3b1508, 0, 0.84, -0.08); t2.rotation.y = Math.PI / 4;
      const t3 = cone(0.16, 0.14, 4, 0x291306, 0, 0.98, -0.08); t3.rotation.y = Math.PI / 4;
      g.add(box(0.52, 0.22, 0.40, 0xf8fafc, 0, 0.49, -0.08), t1, t2, t3, sph(0.05, 0xfacc15, 0, 1.08, -0.08, { basic: true }));

    } else if (lm === 'hills_vaganza') {
      // 32. THE HILLS VAGANZA — Kincir Angin Belanda 3D + Taman Bunga + Gazebo!
      addBase(0x86efac, 0x16a34a);
      // Kincir Angin Ikonik (Kiri-Tengah)
      const wm = new THREE.Group(); wm.position.set(-0.24, 0.10, -0.04);
      wm.add(
        cyl(0.14, 0.22, 0.56, 8, 0xfef3c7, 0, 0.28, 0),
        cone(0.17, 0.18, 8, 0xdc2626, 0, 0.64, 0)
      );
      // 4 Bilah Kincir Angin menyilang di depan
      const blades = new THREE.Group(); blades.position.set(0, 0.50, 0.17); blades.rotation.z = 0.35;
      blades.add(
        box(0.66, 0.06, 0.03, 0x78350f, 0, 0, 0),
        box(0.06, 0.66, 0.03, 0x78350f, 0, 0, 0),
        sph(0.045, 0xfacc15, 0, 0, 0.02)
      );
      wm.add(blades);
      g.add(wm);
      // Taman bunga warna-warni & gazebo (Kanan)
      [0xec4899, 0xfacc15, 0xa855f7, 0xf97316].forEach((fc, idx) => {
        g.add(sph(0.09, fc, 0.18 + (idx % 2) * 0.24, 0.16, -0.12 + Math.floor(idx / 2) * 0.26));
      });
      const gz = cone(0.24, 0.18, 6, 0xea580c, 0.44, 0.42, -0.06);
      g.add(box(0.28, 0.20, 0.28, 0xffffff, 0.44, 0.22, -0.06), gz);

    } else if (lm === 'mall_kudus') {
      // 34. KUDUS EXTENSION MALL (KEM) — Fasad Mall Modern Kaca Biru + Kanopi Drop-off + Neon Box!
      addBase(0x94a3b8, 0x334155);
      g.add(
        box(1.26, 0.50, 0.48, 0xe2e8f0, 0, 0.35, -0.06),
        box(1.16, 0.26, 0.50, 0x0284c7, 0, 0.36, -0.06), // Kaca mal luas
        box(1.28, 0.06, 0.50, 0x1e3a8a, 0, 0.62, -0.06),
        // Kanopi lobi drop-off melengkung di depan + Neon Box kuning-merah
        box(0.56, 0.06, 0.24, 0x38bdf8, 0, 0.28, 0.22),
        box(0.68, 0.14, 0.08, 0xfacc15, 0, 0.72, 0.14, { basic: true }),
        // Mobil parkir kecil di depan mall
        box(0.22, 0.09, 0.12, 0xef4444, -0.44, 0.15, 0.24),
        box(0.22, 0.09, 0.12, 0xf8fafc,  0.44, 0.15, 0.24)
      );

    } else if (lm === 'lingkar_kudus') {
      // 35. JALAN LINGKAR KUDUS — Jalan 4 Lajur + Median Taman + Rambu Hijau + Truk!
      addBase(0x334155, 0x1e293b);
      // Median taman hijau tengah + marka jalan + portal rambu hijau
      g.add(
        box(1.38, 0.06, 0.10, 0x16a34a, 0, 0.12, 0),
        box(1.34, 0.02, 0.03, 0xf8fafc, 0, 0.105, -0.18, { basic: true }),
        box(1.34, 0.02, 0.03, 0xf8fafc, 0, 0.105,  0.18, { basic: true }),
        // Portal rambu penunjuk arah hijau melintang
        cyl(0.022, 0.026, 0.54, 6, 0x94a3b8, -0.10, 0.36, -0.28),
        cyl(0.022, 0.026, 0.54, 6, 0x94a3b8, -0.10, 0.36,  0.28),
        box(0.06, 0.14, 0.62, 0x15803d, -0.10, 0.56, 0),
        // Truk kontainer biru & mobil putih melaju berlawanan
        box(0.42, 0.20, 0.18, 0x0284c7, -0.42, 0.21, -0.18),
        box(0.16, 0.16, 0.18, 0xf8fafc, -0.14, 0.19, -0.18),
        box(0.28, 0.12, 0.16, 0xef4444,  0.42, 0.17,  0.18)
      );

    } else if (lm === 'pln') {
      // 12. PLN UP3 KUDUS — Gardu Trafo + Menara SUTET + Petir Emas Berputar
      addBase(0x94a3b8, 0x475569);
      g.add(
        box(0.46, 0.30, 0.36, 0xf8fafc, -0.36, 0.25, 0),
        box(0.48, 0.06, 0.38, 0x0284c7, -0.36, 0.42, 0),
        cone(0.22, 0.78, 4, 0x64748b, 0.06, 0.48, -0.04),
        box(0.56, 0.04, 0.06, 0x475569, 0.06, 0.68, -0.04),
        box(0.42, 0.04, 0.06, 0x475569, 0.06, 0.52, -0.04)
      );
      const bolt = new THREE.Mesh(new THREE.OctahedronGeometry(0.19, 0), M(0xfacc15, { em: 0xeab308 }));
      bolt.position.set(0.46, 0.52, 0.04); bolt.scale.set(0.7, 1.4, 0.6);
      g.add(bolt); animatedLandmarks.push({ mesh: bolt, baseY: 0.52, spin: 2.2 });

    } else if (lm === 'pdam') {
      // 28. PDAM TIRTA MURIA — Rumah Pompa + Menara Tandon Air + Tetesan Kristal
      addBase(0xe0f2fe, 0x0284c7);
      g.add(box(0.44, 0.26, 0.36, 0xf8fafc, -0.38, 0.23, 0), box(0.46, 0.06, 0.38, 0x0284c7, -0.38, 0.38, 0));
      [[-0.06, -0.08], [0.14, -0.08], [-0.06, 0.08], [0.14, 0.08]].forEach(([px, pz]) => {
        g.add(cyl(0.02, 0.025, 0.44, 6, 0x64748b, px, 0.32, pz));
      });
      g.add(cyl(0.22, 0.20, 0.28, 12, 0x38bdf8, 0.04, 0.66, 0), cone(0.23, 0.12, 12, 0x0369a1, 0.04, 0.86, 0));
      const drop = sph(0.18, 0x0ea5e9, 0.46, 0.48, 0.04, { em: 0x0284c7 }); drop.scale.set(0.85, 1.25, 0.85);
      g.add(drop); animatedLandmarks.push({ mesh: drop, baseY: 0.48, spin: 1.6 });

    } else if (lm === 'chest') {
      const ch = new THREE.Group(); ch.position.set(0, 0.24, 0);
      ch.add(box(0.62, 0.34, 0.42, 0x0284c7, 0, 0, 0), box(0.66, 0.09, 0.46, 0xfacc15, 0, 0.14, 0, { em: 0xd97706 }), box(0.12, 0.14, 0.48, 0xfacc15, 0, 0.04, 0));
      g.add(ch); animatedLandmarks.push({ mesh: ch, baseY: 0.24, spin: 0.8 });

    } else if (lm === 'qmark') {
      const q = new THREE.Group(); q.position.set(0, 0.46, 0);
      q.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), M(0xf97316, { em: 0xea580c })), new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.045, 6, 16), M(0xfacc15, { em: 0xd97706 })));
      g.add(q); animatedLandmarks.push({ mesh: q, baseY: 0.46, spin: 2.0 });

    } else if (lm === 'coins_tax') {
      addBase(0xfef3c7, 0xd97706);
      g.add(
        cyl(0.22, 0.22, 0.24, 12, 0xfacc15, -0.26, 0.22, 0, { em: 0xb45309 }),
        cyl(0.22, 0.22, 0.44, 12, 0xf59e0b,  0.10, 0.32, -0.04, { em: 0xb45309 }),
        cyl(0.20, 0.20, 0.30, 12, 0xfde047,  0.42, 0.25, 0.06, { em: 0xb45309 })
      );

    } else if (lm === 'diamond_tax') {
      addBase(0xe0f2fe, 0x0284c7);
      const dm = new THREE.Mesh(new THREE.OctahedronGeometry(0.30, 0), M(0x38bdf8, { em: 0x0284c7 }));
      dm.position.set(0, 0.50, 0); dm.scale.set(0.9, 1.3, 0.9);
      g.add(dm); animatedLandmarks.push({ mesh: dm, baseY: 0.50, spin: 2.2 });

    } else if (lm === 'jail_cell') {
      // 10. POLRES KUDUS — Pos Penjagaan + Sel Jeruji + Palang Portal
      g.add(
        box(1.18, 0.78, 0.96, 0x475569, -0.76, 0.39, 0.76),
        box(1.24, 0.12, 1.04, 0x1e3a8a, -0.76, 0.82, 0.76),
        box(0.56, 0.14, 0.06, 0xfacc15, -0.76, 0.84, 0.24, { basic: true })
      );
      [-1.08, -0.88, -0.68, -0.48].forEach(bx => g.add(cyl(0.03, 0.03, 0.76, 6, 0xe2e8f0, bx, 0.40, 0.26)));

    } else if (lm === 'parking_spot') {
      // 20. ALUN-ALUN BEBAS — Taman Pojok + Koin Emas Jackpot + Pohon
      g.add(
        cyl(0.72, 0.76, 0.08, 14, 0x22c55e, -0.78, 0.04, -0.78),
        cyl(0.24, 0.24, 0.36, 12, 0xfacc15, -0.88, 0.24, -0.88, { em: 0xb45309 }),
        cyl(0.22, 0.22, 0.52, 12, 0xf59e0b, -0.52, 0.32, -0.94, { em: 0xb45309 }),
        cyl(0.20, 0.20, 0.26, 12, 0xfde047, -0.94, 0.20, -0.52, { em: 0xb45309 }),
        cyl(0.05, 0.07, 0.46, 6, 0x78350f, -0.34, 0.28, -0.34),
        sph(0.22, 0x15803d, -0.34, 0.58, -0.34, { flat: true })
      );

    } else if (lm === 'police_car') {
      // 30. RAZIA SIMPANG 7 — Mobil Patroli Polisi + Sirine + Cone Razia Oranye
      const pc = new THREE.Group(); pc.position.set(0.72, 0.20, -0.72); pc.rotation.y = -Math.PI / 4;
      pc.add(
        box(0.88, 0.24, 0.48, 0x1e293b, 0, 0.02, 0),
        box(0.90, 0.08, 0.50, 0xf8fafc, 0, 0.04, 0),
        box(0.50, 0.22, 0.44, 0xffffff, -0.04, 0.24, 0),
        box(0.12, 0.09, 0.16, 0xef4444, -0.04, 0.38, -0.10, { basic: true }),
        box(0.12, 0.09, 0.16, 0x3b82f6, -0.04, 0.38,  0.10, { basic: true }),
        cyl(0.09, 0.09, 0.52, 8, 0x0f172a, -0.26, -0.08, 0),
        cyl(0.09, 0.09, 0.52, 8, 0x0f172a,  0.26, -0.08, 0)
      );
      pc.children[pc.children.length - 1].rotation.x = Math.PI / 2;
      pc.children[pc.children.length - 2].rotation.x = Math.PI / 2;
      g.add(
        pc,
        cone(0.09, 0.24, 6, 0xf97316, 0.24, 0.12, -0.24),
        cone(0.09, 0.24, 6, 0xf97316, 1.04, 0.12, -0.24)
      );
    }

    return g;
  }

  function getTileLayout(idx) {
    const isCorner = idx % 10 === 0;
    if (boardShape === 'bundaran' || boardShape === 'muria') {
      const ang = Math.PI / 4 + (idx / 40) * Math.PI * 2;
      const r = boardShape === 'muria' ? (12.85 + Math.cos(ang * 4) * 1.15) : 12.60;
      const elev = boardShape === 'muria'
        ? 0.28 + Math.max(0, -Math.sin(ang)) * 1.45 + Math.sin(ang * 4) * 0.10
        : 0.28;
      return {
        x: Math.cos(ang) * r,
        y: elev,
        z: Math.sin(ang) * r,
        rotY: Math.PI / 2 - ang,
        w: isCorner ? 2.15 : SIDE_W,
        d: SIDE_D,
        isCorner
      };
    }
    if (idx === 0)  return { x:  CORNER_POS, y: 0.28, z:  CORNER_POS, rotY: 0,            w: CORNER_S, d: CORNER_S, isCorner: true };
    if (idx === 10) return { x: -CORNER_POS, y: 0.28, z:  CORNER_POS, rotY: 0,            w: CORNER_S, d: CORNER_S, isCorner: true };
    if (idx === 20) return { x: -CORNER_POS, y: 0.28, z: -CORNER_POS, rotY: 0,            w: CORNER_S, d: CORNER_S, isCorner: true };
    if (idx === 30) return { x:  CORNER_POS, y: 0.28, z: -CORNER_POS, rotY: 0,            w: CORNER_S, d: CORNER_S, isCorner: true };
    if (idx < 10)   return { x:  9.50 - idx * SIDE_W,        y: 0.28, z:  CORNER_POS,     rotY: 0,            w: SIDE_W, d: SIDE_D, isCorner: false };
    if (idx < 20)   return { x: -CORNER_POS,                 y: 0.28, z:  9.50 - (idx - 10) * SIDE_W, rotY: -Math.PI / 2, w: SIDE_W, d: SIDE_D, isCorner: false };
    if (idx < 30)   return { x: -9.50 + (idx - 20) * SIDE_W, y: 0.28, z: -CORNER_POS,     rotY: Math.PI,      w: SIDE_W, d: SIDE_D, isCorner: false };
    return                 { x:  CORNER_POS,                 y: 0.28, z: -9.50 + (idx - 30) * SIDE_W, rotY:  Math.PI / 2, w: SIDE_W, d: SIDE_D, isCorner: false };
  }

  function fillRoundRect(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h); ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r); ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath(); ctx.fill();
  }

  // Ilustrasi Pemandangan & Ikon Khas Masing-Masing Tempat di Tengah Petak
  function drawTilePictureCard(ctx, tile, x, y, w, h) {
    ctx.save();
    ctx.beginPath();
    const r = 20;
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
    ctx.clip();

    const lm = tile.lm || '';
    const isNature = ['pijar_park', 'montel', 'rahtawu', 'sunan_muria', 'hills_vaganza', 'taman_oasis', 'taman_krida', 'desa_kaliwungu', 'patiayam'].includes(lm);
    const isWater  = ['waduk_logung', 'waterpark', 'pdam'].includes(lm);
    const isFood   = ['kuliner_lentog', 'sentra_jenang', 'pasar_kliwon', 'pasar_bitingan'].includes(lm);
    const isNight  = ['mall_kudus', 'kaw_jati', 'pln', 'lingkar_kudus'].includes(lm);

    // 1. Langit Gradasi Sesuai Suasana Lokasi
    const sky = ctx.createLinearGradient(x, y, x, y + h);
    if (isWater)       { sky.addColorStop(0, '#0284c7'); sky.addColorStop(1, '#bae6fd'); }
    else if (isNature) { sky.addColorStop(0, '#38bdf8'); sky.addColorStop(1, '#dcfce7'); }
    else if (isFood)   { sky.addColorStop(0, '#f59e0b'); sky.addColorStop(1, '#fef3c7'); }
    else if (isNight)  { sky.addColorStop(0, '#1e3a8a'); sky.addColorStop(1, '#7dd3fc'); }
    else if (tile.type === 'dana')       { sky.addColorStop(0, '#0369a1'); sky.addColorStop(1, '#bae6fd'); }
    else if (tile.type === 'kesempatan') { sky.addColorStop(0, '#ea580c'); sky.addColorStop(1, '#fef08a'); }
    else if (tile.type === 'tax')        { sky.addColorStop(0, '#9f1239'); sky.addColorStop(1, '#fecdd3'); }
    else               { sky.addColorStop(0, '#60a5fa'); sky.addColorStop(1, '#fef9c3'); }
    ctx.fillStyle = sky; ctx.fillRect(x, y, w, h);

    // Matahari / Cahaya Latar
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath(); ctx.arc(x + w * 0.80, y + h * 0.25, 26, 0, Math.PI * 2); ctx.fill();

    // 2. Siluet Pemandangan Khas Lokasi
    if (isNature || lm === 'ojek_colo') {
      ctx.fillStyle = '#15803d';
      ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x + w * 0.32, y + h * 0.34); ctx.lineTo(x + w * 0.68, y + h); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#16a34a';
      ctx.beginPath(); ctx.moveTo(x + w * 0.35, y + h); ctx.lineTo(x + w * 0.72, y + h * 0.28); ctx.lineTo(x + w, y + h); ctx.closePath(); ctx.fill();
      if (lm === 'montel') {
        ctx.fillStyle = '#7dd3fc'; ctx.fillRect(x + w * 0.45, y + h * 0.36, 26, h * 0.64);
      }
    } else if (isWater) {
      ctx.fillStyle = '#0ea5e9'; ctx.fillRect(x, y + h * 0.56, w, h * 0.44);
      ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 5;
      for (let k = 0; k < 2; k++) {
        ctx.beginPath(); ctx.moveTo(x + 20, y + h * (0.72 + k * 0.14));
        ctx.quadraticCurveTo(x + w * 0.5, y + h * (0.64 + k * 0.14), x + w - 20, y + h * (0.72 + k * 0.14));
        ctx.stroke();
      }
    } else if (lm === 'menara_kudus' || lm === 'simpang_tujuh') {
      ctx.fillStyle = '#22c55e'; ctx.fillRect(x, y + h * 0.74, w, h * 0.26);
      ctx.fillStyle = lm === 'menara_kudus' ? '#9a3412' : '#0f766e';
      ctx.fillRect(x + w * 0.40, y + h * 0.26, w * 0.20, h * 0.52);
      ctx.beginPath(); ctx.moveTo(x + w * 0.34, y + h * 0.28); ctx.lineTo(x + w * 0.50, y + h * 0.12); ctx.lineTo(x + w * 0.66, y + h * 0.28); ctx.closePath(); ctx.fill();
    } else if (lm === 'kampus_umk' || lm === 'mall_kudus' || lm === 'kaw_jati' || lm === 'gor_wergu') {
      ctx.fillStyle = '#1e293b'; ctx.fillRect(x, y + h * 0.78, w, h * 0.22);
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fillRect(x + w * 0.18, y + h * 0.36, w * 0.64, h * 0.42);
      ctx.fillStyle = '#0284c7';
      for (let wx = 0; wx < 4; wx++) ctx.fillRect(x + w * (0.24 + wx * 0.14), y + h * 0.46, w * 0.09, h * 0.14);
    } else {
      ctx.fillStyle = 'rgba(15,23,42,0.16)'; ctx.fillRect(x, y + h * 0.72, w, h * 0.28);
    }

    // 3. Emoji Ikon Besar di Tengah Kartu sebagai Fokus Visual
    const iconMap = {
      kuliner_lentog: '🍲', desa_kaliwungu: '🏡', bus_jati: '🚌', kaw_jati: '🏭',
      museum_kretek: '🏛️', taman_krida: '🎡', gor_wergu: '🏟️', kampus_umk: '🎓',
      taman_oasis: '🌳', train: '🚆', pasar_kliwon: '🛍️', pasar_bitingan: '🧺',
      sentra_jenang: '🍬', patiayam: '🐘', waduk_logung: '🌊', waterpark: '🏊',
      ojek_colo: '🏍️', pijar_park: '⛺', montel: '💧', rahtawu: '⛰️',
      sunan_muria: '🕌', hills_vaganza: '🌸', mall_kudus: '🏬', lingkar_kudus: '🛣️',
      simpang_tujuh: '🕌', menara_kudus: '🛕', pln: '⚡', pdam: '💧',
      chest: '🏛️', qmark: '❓', coins_tax: '💸', diamond_tax: '💎'
    };
    const em = iconMap[lm] || tile.icon || '📍';
    ctx.font = '82px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(em, x + w * 0.5, y + h * 0.52);

    ctx.restore();
    // Bingkai Kartu Gambar
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath(); ctx.stroke();
  }

  function createTileCanvasTexture(tile) {
    const isCorner = tile.id % 10 === 0, W = isCorner ? 512 : 384, H = 512;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const ctx = c.getContext('2d');

    const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
    if (tile.type === 'start') { bgGrad.addColorStop(0, '#fef08a'); bgGrad.addColorStop(1, '#fde047'); }
    else if (tile.type === 'jail') { bgGrad.addColorStop(0, '#ffedd5'); bgGrad.addColorStop(1, '#fed7aa'); }
    else if (tile.type === 'parking') { bgGrad.addColorStop(0, '#dcfce7'); bgGrad.addColorStop(1, '#bbf7d0'); }
    else if (tile.type === 'gotojail') { bgGrad.addColorStop(0, '#fee2e2'); bgGrad.addColorStop(1, '#fecaca'); }
    else { bgGrad.addColorStop(0, '#ffffff'); bgGrad.addColorStop(1, '#e2e8f0'); }
    ctx.fillStyle = bgGrad; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 12; ctx.strokeRect(6, 6, W - 12, H - 12);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';

    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = maxAniso;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;

    if (tile.type === 'city') {
      const grp = GROUPS[tile.group], hg = ctx.createLinearGradient(0, 12, 0, 186);
      hg.addColorStop(0, grp.grad[0]); hg.addColorStop(1, grp.grad[1]);
      ctx.fillStyle = hg; ctx.fillRect(12, 12, W - 24, 174);
      ctx.fillStyle = '#fde047'; ctx.fillRect(12, 186, W - 24, 10);

      // Gambar Pemandangan Tempat di Tengah Petak (tidak polos lagi!)
      drawTilePictureCard(ctx, tile, 26, 206, W - 52, 174);

      ctx.fillStyle = '#0284c7'; fillRoundRect(ctx, 42, 394, W - 84, 78, 22);
      ctx.fillStyle = '#ffffff'; ctx.font = '900 40px Nunito, sans-serif'; ctx.fillText(formatRpShort(tile.price), W / 2, 434);
    } else if (isCorner) {
      ctx.font = '140px sans-serif'; ctx.fillText(tile.icon || '🏁', W / 2, 230);
      ctx.fillStyle = '#0f172a'; ctx.font = '900 50px Fredoka, sans-serif'; ctx.fillText(tile.short, W / 2, 356);
      if (tile.sub) { ctx.fillStyle = '#dc2626'; ctx.font = '900 38px Nunito, sans-serif'; ctx.fillText(tile.sub, W / 2, 434); }
    } else {
      ctx.fillStyle = tile.type === 'dana' ? '#0284c7' : tile.type === 'kesempatan' ? '#ea580c' : tile.type === 'tax' ? '#be123c' : '#334155';
      ctx.fillRect(12, 12, W - 24, 172);
      ctx.fillStyle = '#fde047'; ctx.fillRect(12, 184, W - 24, 8);

      drawTilePictureCard(ctx, tile, 26, 204, W - 52, 176);

      const bot = tile.price ? formatRpShort(tile.price) : (tile.amount ? ('-' + formatRpShort(tile.amount)) : 'KARTU');
      ctx.fillStyle = tile.amount ? '#dc2626' : (tile.type === 'dana' ? '#0284c7' : (tile.type === 'kesempatan' ? '#ea580c' : '#0f172a'));
      fillRoundRect(ctx, 38, 394, W - 76, 78, 22);
      ctx.fillStyle = '#ffffff'; ctx.font = '900 38px Nunito, sans-serif'; ctx.fillText(bot, W / 2, 434);
    }

    let customImgSrc = null;
    try {
      const savedMap = JSON.parse(localStorage.getItem('mono_custom_tile_imgs') || '{}');
      if (savedMap && savedMap[tile.id]) customImgSrc = savedMap[tile.id];
    } catch (e) {}

    const imgSrc = customImgSrc || tile.img;
    if (!isCorner && imgSrc) {
      const img = new Image();
      if (!imgSrc.startsWith('data:')) img.crossOrigin = 'anonymous';
      img.onload = () => {
        ctx.save();
        ctx.beginPath();
        const x = 26, y = 206, w = W - 52, h = 174, r = 20;
        ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
        ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
        ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
        ctx.closePath(); ctx.clip();
        ctx.drawImage(img, x, y, w, h);
        ctx.restore();

        // Bingkai putih rapi di sekeliling foto
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
        ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
        ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
        ctx.closePath(); ctx.stroke();

        tex.needsUpdate = true;
      };
      img.src = imgSrc;
    }

    return tex;
  }

  // Tentukan gaya baliho 3D berdasarkan karakter lokasi agar tidak seragam/membosankan
  function getSignStyle(tile) {
    if (tile.type === 'dana' || tile.type === 'kesempatan' || tile.type === 'tax') return 'mini';
    if (tile.type === 'transport' || tile.type === 'utility') return 'road';
    const lm = tile.lm || '';
    if (['menara_kudus', 'sunan_muria', 'museum_kretek', 'kuliner_lentog', 'sentra_jenang', 'desa_kaliwungu', 'patiayam'].includes(lm)) return 'heritage';
    if (['pijar_park', 'montel', 'rahtawu', 'hills_vaganza', 'taman_oasis', 'taman_krida', 'waduk_logung', 'waterpark'].includes(lm)) return 'nature';
    return 'modern';
  }

  // BALIHO 3D VARIATIF (5 GAYA KHAS KOTA KUDUS + PADUAN WARNA KEPEMILIKAN!)
  function createSignBoardTexture(tile, ownerInfo = null, houses = 0, isMortgaged = false) {
    const style = getSignStyle(tile);
    const c = document.createElement('canvas'); c.width = 512; c.height = 200;
    const ctx = c.getContext('2d');
    const grp = tile.group ? GROUPS[tile.group] : null;
    const groupColor = grp ? grp.color
      : (tile.type === 'dana' ? '#0284c7' : tile.type === 'kesempatan' ? '#ea580c' : tile.type === 'tax' ? '#be123c' : '#15803d');
    const ownerColor = ownerInfo ? (isMortgaged ? '#475569' : (ownerInfo.color || '#ef4444')) : null;

    // 1. Latar berbeda sesuai tipe baliho (tetap padukan warna pemilik jika sudah dibeli)
    const bg = ctx.createLinearGradient(0, 0, 0, 200);
    if (ownerColor) {
      bg.addColorStop(0, ownerColor);
      bg.addColorStop(0.55, '#0f172a');
      bg.addColorStop(1, ownerColor);
    } else if (style === 'heritage') {
      bg.addColorStop(0, '#451a03'); bg.addColorStop(1, '#78350f'); // Cokelat ukir klasik Kudus
    } else if (style === 'nature') {
      bg.addColorStop(0, '#14532d'); bg.addColorStop(1, '#166534'); // Hijau rimba Muria
    } else if (style === 'road') {
      bg.addColorStop(0, '#047857'); bg.addColorStop(1, '#065f46'); // Hijau rambu jalan raya
    } else if (style === 'mini') {
      bg.addColorStop(0, groupColor); bg.addColorStop(1, '#0f172a');
    } else {
      bg.addColorStop(0, '#0f172a'); bg.addColorStop(1, '#1e293b'); // Videotron modern
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 200);

    // Pita warna zona di atas
    ctx.fillStyle = style === 'road' ? '#ffffff' : groupColor;
    ctx.fillRect(10, 10, 492, style === 'road' ? 14 : 34);

    // Bingkai luar
    const defaultBorder = style === 'heritage' ? '#f59e0b' : (style === 'nature' ? '#86efac' : (style === 'road' ? '#ffffff' : '#38bdf8'));
    ctx.strokeStyle = ownerColor || defaultBorder;
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, 498, 186);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Label kecil atas (kecuali rambu jalan yang dibuat simpel)
    if (style !== 'road') {
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 20px Nunito, sans-serif';
      const topLabel = grp ? grp.name.toUpperCase() : (tile.landmark || 'KOTA KUDUS').toUpperCase();
      ctx.fillText(topLabel.slice(0, 26), 256, 28);
    }

    // Judul Nama Tempat
    const rawTitle = (tile.name && tile.name.length <= 16) ? tile.name : (tile.short || tile.name || '');
    const title = String(rawTitle).toUpperCase();
    ctx.font = title.length > 13 ? '900 42px Nunito, sans-serif' : '900 50px Nunito, sans-serif';
    ctx.lineWidth = 7;
    ctx.strokeStyle = 'rgba(2, 6, 23, 0.82)';
    ctx.strokeText(title, 256, style === 'road' ? 86 : 98);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(title, 256, style === 'road' ? 86 : 98);

    // Pita Bawah: Pemilik atau Harga
    if (ownerInfo) {
      ctx.fillStyle = ownerColor;
      fillRoundRect(ctx, 26, 138, 460, 44, 14);
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 26px Nunito, sans-serif';
      const bld = isMortgaged ? ' • 🔒 DIGADAI' : (houses >= 5 ? ' • 🏨' : (houses > 0 ? ' • ' + '🏠'.repeat(houses) : ''));
      const ownText = `${ownerInfo.emoji || '🚩'} ${String(ownerInfo.name || 'MILIK').toUpperCase()}${bld}`;
      ctx.fillText(ownText.slice(0, 26), 256, 161);
    } else {
      const subText = tile.price ? formatRpShort(tile.price) : (tile.amount ? ('-' + formatRpShort(tile.amount)) : 'KARTU HOKI');
      ctx.fillStyle = style === 'road' ? '#fef08a' : (style === 'heritage' ? '#fde68a' : '#facc15');
      fillRoundRect(ctx, 116, 138, 280, 42, 14);
      ctx.fillStyle = '#0f172a';
      ctx.font = '900 28px Nunito, sans-serif';
      ctx.fillText(subText, 256, 160);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = maxAniso;
    return tex;
  }

  function buildTileSignpost3D(tile) {
    const style = getSignStyle(tile);
    const grp = new THREE.Group();
    const signTex = createSignBoardTexture(tile, null, 0, false);
    const faceMat = new THREE.MeshBasicMaterial({ map: signTex });

    const defaultFrameHex = style === 'heritage' ? 0xd97706 : (style === 'nature' ? 0x78350f : (style === 'road' ? 0xf8fafc : (style === 'mini' ? 0xfacc15 : 0x38bdf8)));
    const frameMat = new THREE.MeshLambertMaterial({ color: defaultFrameHex });
    const ledMat = new THREE.MeshBasicMaterial({ color: style === 'modern' ? 0x38bdf8 : 0xfef08a });

    let board;
    if (style === 'modern') {
      // 1. VIDEOTRON MODERN: 1 tiang baja tebal di tengah + layar lebar tinggi + neon atas
      grp.add(
        cyl(0.085, 0.11, 1.38, 10, 0x334155, 0, 0.69, 0),
        box(0.42, 0.10, 0.32, 0x1e293b, 0, 0.05, 0)
      );
      board = new THREE.Mesh(
        new THREE.BoxGeometry(1.66, 0.64, 0.10),
        [frameMat, frameMat, frameMat, frameMat, faceMat, faceMat]
      );
      board.position.set(0, 1.66, 0.03);
      board.rotation.x = -0.08;
      const ledBar = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.08, 0.14), ledMat);
      ledBar.position.set(0, 2.02, 0.05);
      grp.add(board, ledBar);
      grp.rotation.y = 0.22;

    } else if (style === 'heritage') {
      // 2. GAPURA HERITAGE KUDUS: 2 tiang bata/kayu + atap Joglo mini di atas papan!
      [-0.62, 0.62].forEach(px => {
        grp.add(
          box(0.11, 1.24, 0.11, 0x9a3412, px, 0.62, 0),
          box(0.18, 0.14, 0.18, 0x7c2d12, px, 0.07, 0)
        );
      });
      board = new THREE.Mesh(
        new THREE.BoxGeometry(1.56, 0.58, 0.08),
        [frameMat, frameMat, frameMat, frameMat, faceMat, faceMat]
      );
      board.position.set(0, 1.36, 0.02);
      // Atap limasan/joglo mini khas Kudus
      const roof = new THREE.Mesh(new THREE.ConeGeometry(1.12, 0.34, 4), M(0x9a3412));
      roof.position.set(0, 1.82, 0.02);
      roof.rotation.y = Math.PI / 4;
      roof.scale.set(1.15, 1.0, 0.42);
      const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.10, 0), ledMat);
      finial.position.set(0, 2.02, 0.02);
      grp.add(board, roof, finial);
      grp.rotation.y = 0.18;

    } else if (style === 'nature') {
      // 3. PAPAN KAYU WISATA ALAM: tiang kayu cokelat + palang gantung + ornamen daun
      [-0.58, 0.58].forEach(px => {
        grp.add(cyl(0.05, 0.065, 1.56, 7, 0x78350f, px, 0.78, 0));
      });
      grp.add(box(1.50, 0.08, 0.09, 0x78350f, 0, 1.54, 0));
      board = new THREE.Mesh(
        new THREE.BoxGeometry(1.48, 0.54, 0.07),
        [frameMat, frameMat, frameMat, frameMat, faceMat, faceMat]
      );
      board.position.set(0, 1.22, 0.03);
      board.rotation.x = -0.10;
      const leafL = new THREE.Mesh(new THREE.DodecahedronGeometry(0.11, 0), ledMat);
      leafL.position.set(-0.58, 1.62, 0);
      const leafR = new THREE.Mesh(new THREE.DodecahedronGeometry(0.11, 0), ledMat);
      leafR.position.set(0.58, 1.62, 0);
      grp.add(board, leafL, leafR);
      grp.rotation.y = 0.16;

    } else if (style === 'road') {
      // 4. RAMBU JALAN RAYA: 1 tiang besi di sisi kanan (model cantilever jalan raya!)
      grp.add(
        cyl(0.045, 0.055, 1.72, 8, 0x94a3b8, 0.68, 0.86, 0),
        box(0.18, 0.10, 0.18, 0x475569, 0.68, 0.05, 0),
        box(1.36, 0.06, 0.06, 0x94a3b8, 0.02, 1.70, 0)
      );
      board = new THREE.Mesh(
        new THREE.BoxGeometry(1.46, 0.54, 0.06),
        [frameMat, frameMat, frameMat, frameMat, faceMat, faceMat]
      );
      board.position.set(-0.04, 1.42, 0.04);
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), ledMat);
      beacon.position.set(0.68, 1.78, 0);
      grp.add(board, beacon);
      grp.rotation.y = 0.24;

    } else {
      // 5. TOTEM PENDEK (Dana Umum, Kesempatan, Pajak): rendah & ringkas agar papan tidak penuh sesak!
      grp.add(
        cyl(0.04, 0.055, 0.82, 8, 0x475569, 0, 0.41, 0),
        cyl(0.14, 0.18, 0.07, 8, 0x334155, 0, 0.035, 0)
      );
      board = new THREE.Mesh(
        new THREE.BoxGeometry(1.18, 0.44, 0.07),
        [frameMat, frameMat, frameMat, frameMat, faceMat, faceMat]
      );
      board.position.set(0, 0.96, 0.02);
      board.rotation.x = -0.14;
      const topGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), ledMat);
      topGem.position.set(0, 1.26, 0.02);
      grp.add(board, topGem);
      grp.rotation.y = 0.08;
    }

    return { group: grp, board, faceMat, frameMat, ledMat };
  }

  function createCenterLogoTexture() {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 1024;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(512, 512, 60, 512, 512, 500);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.7, '#fefce8'); g.addColorStop(1, '#fde68a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 1024, 1024);
    ctx.strokeStyle = '#b45309'; ctx.lineWidth = 26; ctx.beginPath(); ctx.arc(512, 512, 468, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(180,83,9,0.28)'; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(512, 512, 424, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#b91c1c'; ctx.font = '900 108px Fredoka, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('MONOPOLI', 512, 232);
    ctx.fillStyle = '#0f766e'; ctx.font = '900 54px Nunito, sans-serif';
    ctx.fillText('EXPLORE KOTA KUDUS 3D', 512, 796);
    const tex = new THREE.CanvasTexture(c); tex.anisotropy = maxAniso; tex.minFilter = THREE.LinearMipmapLinearFilter;
    return tex;
  }

  function disposeGroupChildren(grp) {
    while (grp.children.length) {
      const ch = grp.children[0]; grp.remove(ch);
      ch.traverse(o => {
        if (o.geometry) try { o.geometry.dispose(); } catch (e) {}
        if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (m.map && !m.map.userData?._keep) try { m.map.dispose(); } catch (e) {} });
      });
    }
  }

  function createSkyDomeTexture(arenaId) {
    const c = document.createElement('canvas'); c.width = 32; c.height = 256;
    const ctx = c.getContext('2d');
    const pals = {
      nusantara: ['#0284c7', '#7dd3fc', '#fef9c3'], // Kudus Cerah
      muria:     ['#1d4ed8', '#93c5fd', '#dcfce7'], // Lereng Muria Sejuk
      kota:      ['#020617', '#0f172a', '#1e3a8a'], // Simpang 7 Malam
      pantai:    ['#4c1d95', '#ea580c', '#fde047']  // Senja Kretek
    };
    const [topC, midC, botC] = pals[arenaId] || pals.nusantara;
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0.0, topC);
    g.addColorStop(0.50, midC);
    g.addColorStop(0.82, botC);
    g.addColorStop(1.0, botC);
    ctx.fillStyle = g; ctx.fillRect(0, 0, 32, 256);
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  function updateSkyDome(arenaId) {
    const tex = createSkyDomeTexture(arenaId);
    if (!skyDomeMesh) {
      skyDomeMesh = new THREE.Mesh(
        new THREE.SphereGeometry(125, 24, 16),
        new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false, depthWrite: false })
      );
      window.scene.add(skyDomeMesh);
    } else {
      if (skyDomeMesh.material.map) skyDomeMesh.material.map.dispose();
      skyDomeMesh.material.map = tex;
      skyDomeMesh.material.needsUpdate = true;
    }
  }

  function addStreetLamp(parent, x, y, z, isNight) {
    const lp = new THREE.Group(); lp.position.set(x, y, z);
    lp.add(
      cyl(0.08, 0.12, 0.30, 8, 0x1e293b, 0, 0.15, 0),
      cyl(0.045, 0.06, 2.05, 8, 0x334155, 0, 1.25, 0),
      cyl(0.22, 0.08, 0.16, 8, 0xfacc15, 0, 2.38, 0)
    );
    const bulbCol = isNight ? 0xfef08a : 0xfffbeb;
    lp.add(sph(0.18, bulbCol, 0, 2.24, 0, { basic: true }));
    if (isNight) {
      const halo = new THREE.Mesh(
        new THREE.SphereGeometry(0.36, 10, 8),
        new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.28 })
      );
      halo.position.set(0, 2.24, 0);
      lp.add(halo);
    }
    parent.add(lp);
  }

  function addFloatingClouds(arenaId) {
    const isNight = arenaId === 'kota';
    const cloudHex = arenaId === 'pantai' ? 0xfed7aa : (isNight ? 0x334155 : 0xffffff);
    for (let i = 0; i < 6; i++) {
      const cl = new THREE.Group();
      cl.add(
        sph(1.35, cloudHex, 0, 0, 0),
        sph(1.05, cloudHex, 1.15, -0.18, 0.15),
        sph(1.00, cloudHex, -1.10, -0.22, -0.10)
      );
      cl.position.set((i - 2.5) * 11.5, 16.5 + (i % 3) * 1.8, -22 - (i % 2) * 8);
      cl.userData = { speed: 0.45 + (i % 3) * 0.18 };
      envGroup.add(cl);
      floatingClouds.push(cl);
    }
  }

  function addHotAirBalloons() {
    const colors = [0xef4444, 0x0ea5e9];
    for (let i = 0; i < 2; i++) {
      const b = new THREE.Group();
      const env = sph(0.95, colors[i], 0, 1.15, 0);
      env.scale.set(1, 1.18, 1);
      b.add(
        env,
        cyl(0.96, 0.96, 0.22, 12, 0xfacc15, 0, 1.15, 0),
        box(0.42, 0.34, 0.42, 0x92400e, 0, -0.15, 0)
      );
      b.userData = { radius: 22 + i * 4, height: 11.5 + i * 2.8, speed: 0.16 - i * 0.04, angle: i * 3.14 };
      envGroup.add(b);
      orbitBalloons.push(b);
    }
  }

  function addAmbientAtmosphere(arenaId) {
    const count = isLightPerf ? 90 : 180;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3]     = (Math.random() - 0.5) * 44;
      pos[i * 3 + 1] = 1.5 + Math.random() * 18;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 44;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const col = arenaId === 'kota' ? 0xfef08a : (arenaId === 'pantai' ? 0xfdba74 : 0xffffff);
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: col, size: arenaId === 'kota' ? 0.32 : 0.24, transparent: true, opacity: 0.78 }));
    pts.userData = { mode: arenaId };
    envGroup.add(pts);
    ambientField = pts;
  }

  // 1. JALAN LINGKAR LUAR PAPAN + 3 KENDARAAN MINI MELAJU!
  function addRingRoadTraffic(isNight) {
    const isCircle = boardShape !== 'klasik';
    const R = boardShape === 'muria' ? 16.9 : (boardShape === 'bundaran' ? 15.8 : 13.75);

    if (isCircle) {
      const roadMesh = new THREE.Mesh(new THREE.RingGeometry(R - 0.85, R + 0.85, 56), M(0x334155));
      roadMesh.rotation.x = -Math.PI / 2; roadMesh.position.y = -0.63;
      const lineMesh = new THREE.Mesh(new THREE.RingGeometry(R - 0.05, R + 0.05, 56), M(0xfacc15));
      lineMesh.rotation.x = -Math.PI / 2; lineMesh.position.y = -0.62;
      envGroup.add(roadMesh, lineMesh);
    } else {
      [[29.0, 0.04, 1.55, 0, -0.65, R], [29.0, 0.04, 1.55, 0, -0.65, -R],
       [1.55, 0.04, 26.0, R, -0.65, 0], [1.55, 0.04, 26.0, -R, -0.65, 0]].forEach(([w, h, d, x, y, z]) => {
        envGroup.add(box(w, h, d, 0x334155, x, y, z));
      });
      [[27.6, 0.05, 0.10, 0, -0.64, R], [27.6, 0.05, 0.10, 0, -0.64, -R],
       [0.10, 0.05, 27.6, R, -0.64, 0], [0.10, 0.05, 27.6, -R, -0.64, 0]].forEach(([w, h, d, x, y, z]) => {
        envGroup.add(box(w, h, d, 0xfacc15, x, y, z));
      });
    }

    const specs = [
      { kind: 'bus',    col: 0xef4444, acc: 0xfacc15, prog: 0.15, spd: 0.11 }, // Bus AKAP Kudus
      { kind: 'truck',  col: 0x0284c7, acc: 0xf8fafc, prog: 1.48, spd: 0.09 }, // Truk Ekspedisi
      { kind: 'angkot', col: 0xf59e0b, acc: 0xffffff, prog: 2.82, spd: 0.14 }  // Mobil / Angkot Kota
    ];

    specs.forEach(sp => {
      const car = new THREE.Group();
      if (sp.kind === 'bus') {
        car.add(
          box(0.68, 0.44, 1.48, sp.col, 0, 0.30, 0),
          box(0.70, 0.14, 1.28, 0x38bdf8, 0, 0.38, 0.04),
          box(0.71, 0.07, 1.50, sp.acc, 0, 0.22, 0)
        );
      } else if (sp.kind === 'truck') {
        car.add(
          box(0.64, 0.48, 0.92, sp.col, 0, 0.32, -0.24),
          box(0.60, 0.38, 0.46, sp.acc, 0, 0.27, 0.48),
          box(0.62, 0.14, 0.30, 0x38bdf8, 0, 0.34, 0.56)
        );
      } else {
        car.add(
          box(0.58, 0.28, 0.96, sp.col, 0, 0.22, 0),
          box(0.52, 0.20, 0.54, sp.acc, 0, 0.42, -0.04)
        );
      }
      // 4 Roda
      [[-0.34, 0.42], [0.34, 0.42], [-0.34, -0.42], [0.34, -0.42]].forEach(([wx, wz]) => {
        const wh = cyl(0.11, 0.11, 0.10, 8, 0x0f172a, wx, 0.11, wz);
        wh.rotation.z = Math.PI / 2;
        car.add(wh);
      });
      // Lampu depan menyala saat malam / senja
      if (isNight) {
        const zFront = sp.kind === 'bus' ? 0.75 : (sp.kind === 'truck' ? 0.72 : 0.49);
        car.add(
          box(0.14, 0.10, 0.05, 0xfef08a, -0.18, 0.20, zFront, { basic: true }),
          box(0.14, 0.10, 0.05, 0xfef08a,  0.18, 0.20, zFront, { basic: true })
        );
      }
      car.userData = { prog: sp.prog, spd: sp.spd, R, isCircle };
      envGroup.add(car);
      trafficCars.push(car);
    });
  }

  // 2. BURUNG KECIL MELINGKARI PUNCAK GUNUNG MURIA!
  function addMuriaBirds() {
    for (let i = 0; i < 4; i++) {
      const bird = new THREE.Group();
      const leftW = box(0.26, 0.04, 0.12, 0xf8fafc, -0.13, 0, 0);
      const rightW = box(0.26, 0.04, 0.12, 0xf8fafc,  0.13, 0, 0);
      bird.add(box(0.10, 0.07, 0.22, 0xe2e8f0, 0, 0, 0), leftW, rightW);
      bird.userData = {
        cx: 0.4, cz: -5.8,
        rad: 3.4 + i * 0.85,
        y: 4.1 + (i % 2) * 0.9,
        ang: i * 1.57,
        spd: 0.42 + i * 0.06,
        leftW, rightW
      };
      envGroup.add(bird);
      muriaBirds.push(bird);
    }
  }

  // 3. EFEK BUIH AIR MENGALIR DI CURUG MONTEL & KALI GELIS!
  function addFlowingWaterFX(parent) {
    for (let i = 0; i < 6; i++) {
      const foam = box(0.22, 0.08, 0.08, 0xffffff, 0.1 + (i % 2 === 0 ? -0.05 : 0.05), 0.3, -4.32, { basic: true });
      foam.userData = { kind: 'fall', t: i / 6 };
      parent.add(foam);
      waterRipples.push(foam);
    }
    for (let i = 0; i < 8; i++) {
      const rip = box(0.42, 0.03, 0.14, 0xe0f2fe, 0, 0.20, 0, { basic: true });
      rip.userData = { kind: 'river', t: i / 8 };
      parent.add(rip);
      waterRipples.push(rip);
    }
  }

  // 4. KOIN EMAS 3D TERBANG SAAT BAYAR SEWA!
  function spawnCoinStream(fromPos, toPos, count = 8) {
    if (!window.scene || !fromPos || !toPos) return;
    const total = Math.min(14, Math.max(4, count));
    for (let i = 0; i < total; i++) {
      const coin = new THREE.Mesh(sharedCoinGeo, new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
      coin.rotation.x = Math.PI / 2;
      coin.visible = false;
      coin.userData = {
        from: fromPos.clone().add(new THREE.Vector3(0, 0.9, 0)),
        to: toPos.clone().add(new THREE.Vector3(0, 0.9, 0)),
        delay: i * 0.065,
        t: 0,
        dur: 0.72,
        arcH: 2.6 + (i % 3) * 0.55
      };
      window.scene.add(coin);
      flyingCoins.push(coin);
    }
  }

  // 5. KEMBANG API 3D MERIAH (JACKPOT ALUN-ALUN & JUARA)!
  function spawnFireworks(rounds = 4) {
    const cols = [0xfacc15, 0x38bdf8, 0xf43f5e, 0x4ade80, 0xc084fc, 0xf97316];
    for (let r = 0; r < rounds; r++) {
      setTimeout(() => {
        if (!window.scene) return;
        const pos = new THREE.Vector3((Math.random() - 0.5) * 11, 5.5 + Math.random() * 4.0, (Math.random() - 0.5) * 11);
        spawnBurst(pos, cols[r % cols.length], 22);
      }, r * 360);
    }
  }

  // Helper bentuk persegi panjang bersudut membulat (khas Alun-alun Simpang 7)
  function createRoundedRectShape(w, h, r) {
    const s = new THREE.Shape();
    const x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y);
    s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r);
    s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h);
    s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r);
    s.quadraticCurveTo(x, y, x + r, y);
    return s;
  }

  function makeRoundedExtrude(w, h, r, depth, hex, yPos = 0) {
    const geo = new THREE.ExtrudeGeometry(createRoundedRectShape(w, h, r), {
      depth, bevelEnabled: false, curveSegments: 10
    });
    geo.rotateX(Math.PI / 2);
    const m = new THREE.Mesh(geo, M(hex));
    m.position.y = yPos;
    return m;
  }

  // DIORAMA TENGAH PAPAN: ALUN-ALUN SIMPANG 7 LEBAR + JALAN RAMPING (PROPORSI FOTO UDARA!)
  function buildCenterKudusDiorama3D(arena) {
    const cGrp = new THREE.Group();
    const isNight = arena.id === 'kota' || arena.id === 'pantai';
    const roadCol = isNight ? 0x1e293b : 0x374151;
    const baseWalkCol = isNight ? 0x334155 : 0xd6d3d1;

    // 1. Dasar Trotoar & Blok Kota (Terang, BUKAN aspal hitam penuh!)
    if (boardShape === 'klasik') {
      cGrp.add(box(17.10, 0.24, 17.10, baseWalkCol, 0, 0.0, 0));
    } else {
      cGrp.add(cyl(10.55, 10.85, 0.26, 44, baseWalkCol, 0, 0.0, 0));
      const goldRing = new THREE.Mesh(new THREE.TorusGeometry(10.55, 0.14, 8, 48), M(arena.gold));
      goldRing.rotation.x = Math.PI / 2; goldRing.position.y = 0.14;
      cGrp.add(goldRing);
      if (boardShape === 'muria') cGrp.scale.setScalar(0.92);
    }

    // 2. Jalan Aspal Lingkar RAMPING (lebar 1.12) + 7 Cabang Simpang Tujuh!
    cGrp.add(makeRoundedExtrude(12.84, 13.34, 3.27, 0.09, roadCol, 0.165));
    // 7 Cabang jalan menuju tepi papan (Simpang Tujuh)
    const branches = [
      [1.08, 0.08, 2.40, -3.75, 0.125, -7.30,  0.00], // Jl. Utara-Barat
      [1.08, 0.08, 2.40,  3.75, 0.125, -7.30, -0.14], // Jl. Pemuda (Utara-Timur)
      [2.40, 0.08, 0.96,  7.25, 0.125, -1.65,  0.14], // Jl. A. Yani Atas
      [2.40, 0.08, 0.96,  7.25, 0.125,  1.65, -0.12], // Jl. A. Yani Bawah
      [1.08, 0.08, 2.60,  4.10, 0.125,  7.25, -0.22], // Jl. Sudirman (Tenggara)
      [2.40, 0.08, 1.04, -7.25, 0.125,  1.35,  0.06], // Jl. Barat
      [1.08, 0.08, 2.40, -3.90, 0.125,  7.25,  0.10]  // Jl. Barat-Daya
    ];
    branches.forEach(([w, h, d, x, y, z, rot]) => {
      const br = box(w, h, d, roadCol, x, y, z);
      br.rotation.y = rot;
      cGrp.add(br);
    });

    // Marka garis putih putus-putus & zebra cross tipis di jalan ramping
    [-2.4, -0.8, 0.8, 2.4].forEach(off => {
      cGrp.add(
        box(0.45, 0.02, 0.07, 0xf8fafc, off, 0.172,  6.11, { basic: true }),
        box(0.45, 0.02, 0.07, 0xf8fafc, off, 0.172, -6.11, { basic: true }),
        box(0.07, 0.02, 0.45, 0xf8fafc,  5.86, 0.172, off, { basic: true }),
        box(0.07, 0.02, 0.45, 0xf8fafc, -5.86, 0.172, off, { basic: true })
      );
    });
    [-0.24, 0, 0.24].forEach(off => {
      cGrp.add(
        box(0.11, 0.024, 0.56, 0xf8fafc, -3.75 + off, 0.173, -6.45, { basic: true }),
        box(0.56, 0.024, 0.11, 0xf8fafc,  6.05, 0.173, -0.20 + off, { basic: true }),
        box(0.56, 0.024, 0.11, 0xf8fafc, -6.05, 0.173,  1.35 + off, { basic: true })
      );
    });

    // 3. ALUN-ALUN SIMPANG TUJUH LEBAR (10.6 x 11.1 — Mendominasi Tengah Persis Foto!)
    cGrp.add(
      makeRoundedExtrude(10.60, 11.10, 2.15, 0.12, 0xe7e5e4, 0.22), // Kanstin batu
      makeRoundedExtrude(10.16, 10.66, 1.95, 0.12, 0xc2785c, 0.25), // Jalur jogging terakota
      makeRoundedExtrude( 8.95,  9.45, 1.50, 0.12, isNight ? 0x14532d : 0x5c9414, 0.28), // Rumput luar
      makeRoundedExtrude( 7.70,  8.20, 1.15, 0.10, isNight ? 0x166534 : 0x76a818, 0.295) // Rumput tengah cerah
    );

    // 4. Detail Khas Foto Udara di Dalam Alun-Alun:
    // (a) Sisi Timur: Teras Paving Kotak-Kotak + Podium Kecil Menjorok ke Rumput!
    cGrp.add(
      box(1.18, 0.03, 5.40, 0xd6b094, 3.65, 0.298, 0.15),
      box(1.05, 0.035, 1.05, 0xe7d3c1, 2.65, 0.302, 0.20)
    );
    for (let pz = -2.1; pz <= 2.3; pz += 0.88) {
      cGrp.add(box(1.10, 0.036, 0.06, 0xa87c61, 3.65, 0.302, pz));
    }
    // (b) Sisi Barat: Jalur Taman Melengkung di Tepi Pohon
    cGrp.add(
      box(0.55, 0.03, 5.60, 0xd6c3a5, -3.82, 0.298, 0.0),
      cyl(0.65, 0.65, 0.035, 12, 0xd6c3a5, -3.55, 0.298, 0.0)
    );

    // 5. Cincin Pohon Peneduh Rindang Mengelilingi Alun-Alun (24 pohon persis foto udara!)
    const treeRing = [
      [-3.2, -4.65], [-2.0, -4.75], [-0.7, -4.78], [0.7, -4.78], [2.0, -4.75], [3.2, -4.65],
      [-3.2,  4.65], [-2.0,  4.75], [-0.7,  4.78], [0.7,  4.78], [2.0,  4.75], [3.2,  4.65],
      [-4.45, -3.3], [-4.52, -2.0], [-4.52, -0.7], [-4.52, 0.7], [-4.52, 2.0], [-4.45, 3.3],
      [ 4.45, -3.3], [ 4.52, -2.0], [ 4.52, -0.7], [ 4.52, 0.7], [ 4.52, 2.0], [ 4.45, 3.3]
    ];
    treeRing.forEach(([tx, tz], i) => {
      const tr = new THREE.Group(); tr.position.set(tx, 0.25, tz);
      tr.add(
        cyl(0.055, 0.085, 0.34, 6, 0x78350f, 0, 0.17, 0),
        new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.38 + (i % 3) * 0.06, 0),
          M(i % 2 === 0 ? 0x15803d : 0x16a34a, { flat: true })
        ).translateY(0.56)
      );
      cGrp.add(tr);
    });

    // 4 Lampu Taman Klasik di Sudut Dalam Alun-Alun
    [[-3.65, -3.85], [3.65, -3.85], [-3.65, 3.85], [3.65, 3.85]].forEach(([lx, lz]) => {
      const gl = new THREE.Group(); gl.position.set(lx, 0.28, lz);
      gl.add(
        cyl(0.036, 0.055, 0.96, 6, 0x1e293b, 0, 0.48, 0),
        sph(0.11, isNight ? 0xfef08a : 0xfffbeb, 0, 1.00, 0, { basic: true })
      );
      if (isNight) {
        const halo = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.26 }));
        halo.position.y = 1.00; gl.add(halo);
      }
      cGrp.add(gl);
    });

    // 6. 4 LANDMARK IKONIK KOTA KUDUS + BANGUNAN KOTA DI LUAR JALAN RAMPING!
    // (a) UTARA: Komplek Menara Kudus & Masjid Al-Aqsha
    const menaraDiorama = buildMenaraKudusComplex3D(0.94);
    menaraDiorama.position.set(0, 0.12, -7.35);
    cGrp.add(menaraDiorama);

    // (b) TIMUR: Taman Median Hijau Jl. A. Yani + Monumen Tugu Asap Taman Oasis!
    cGrp.add(
      box(1.55, 0.08, 2.25, 0x16a34a, 7.25, 0.16, 0),
      cyl(0.34, 0.36, 0.09, 8, 0xf8fafc, 6.72, 0.17, -0.72) // Tugu putih segi-8 di ujung median!
    );
    const oasisDiorama = buildMonumenOasis3D(0.76);
    oasisDiorama.position.set(7.25, 0.12, 0.05);
    oasisDiorama.rotation.y = -Math.PI / 2;
    cGrp.add(oasisDiorama);

    // (c) BARAT: Bundaran Patung Jenderal Ahmad Yani Kudus (menghadap Alun-Alun!)
    const ayaniDiorama = buildPatungAYani3D(0.76);
    ayaniDiorama.position.set(-7.25, 0.12, -0.25);
    ayaniDiorama.rotation.y = Math.PI / 2;
    cGrp.add(ayaniDiorama);

    // (d) SELATAN: Gedung Panjang Plaza Kudus (Ramayana/Matahari) + JPO Diagonal di Tenggara!
    const southPlaza = new THREE.Group();
    southPlaza.position.set(-0.15, 0.12, 7.36);
    southPlaza.add(
      box(4.65, 0.66, 1.12, 0xe2e8f0, 0, 0.33, 0),
      box(4.78, 0.10, 1.20, 0x94a3b8, 0, 0.68, 0),
      box(2.10, 0.12, 0.92, 0x64748b, 0, 0.76, 0), // Atap skylight tengah
      box(4.20, 0.18, 0.06, 0x0284c7, 0, 0.42, -0.57, { basic: isNight }) // Kaca depan menghadap Alun-Alun
    );
    cGrp.add(southPlaza);

    // JPO (Jembatan Penyeberangan Orang) melintang diagonal di sudut Tenggara persis foto!
    const jpo = new THREE.Group();
    jpo.position.set(3.55, 0.12, 6.90);
    jpo.rotation.y = 0.42;
    jpo.add(
      box(2.35, 0.12, 0.34, 0x94a3b8, 0, 0.72, 0),
      box(2.35, 0.08, 0.38, 0x38bdf8, 0, 0.98, 0),
      cyl(0.06, 0.07, 0.72, 6, 0x475569, -1.05, 0.36, 0),
      cyl(0.06, 0.07, 0.72, 6, 0x475569,  1.05, 0.36, 0)
    );
    cGrp.add(jpo);

    // (e) Deretan Rumah Atap Genteng Merah Khas Kudus di 4 Sudut Blok Kota
    const cornerHouses = [
      [-6.35, -6.55, 1.15, 0.82, 0xb45309], [-6.85, -5.45, 0.95, 0.72, 0xc2410c],
      [ 6.35, -6.55, 1.15, 0.85, 0x9a3412], [ 6.85, -5.35, 0.95, 0.75, 0xe2e8f0],
      [-6.35,  6.55, 1.10, 0.80, 0xc2410c], [-6.85,  5.35, 0.95, 0.75, 0xb45309],
      [ 6.35,  6.55, 1.15, 0.82, 0x9a3412], [ 6.85,  5.35, 0.95, 0.72, 0x334155]
    ];
    cornerHouses.forEach(([hx, hz, hw, hd, roofCol]) => {
      cGrp.add(
        box(hw, 0.42, hd, 0xf8fafc, hx, 0.33, hz),
        cone(Math.max(hw, hd) * 0.68, 0.28, 4, roofCol, hx, 0.68, hz)
      );
      cGrp.children[cGrp.children.length - 1].rotation.y = Math.PI / 4;
    });

    // 7. Arena Dadu Marmer Emas di Pusat Lapangan Hijau Alun-Alun
    const dicePad = new THREE.Mesh(
      new THREE.CylinderGeometry(2.28, 2.46, 0.14, 36),
      [M(arena.gold), new THREE.MeshLambertMaterial({ map: createCenterLogoTexture() }), M(arena.gold)]
    );
    dicePad.position.set(0, 0.34, 0); dicePad.receiveShadow = true; cGrp.add(dicePad);

    // 8. 2 Pedestal Kartu 3D Rapi di Sudut Diagonal Dalam Lapangan Hijau
    const buildDeckPed = (x, z, baseHex, cardHex, iconHex, spinDir) => {
      const ped = new THREE.Group(); ped.position.set(x, 0.30, z); ped.rotation.y = Math.PI / 4;
      ped.add(
        box(1.68, 0.13, 1.12, baseHex, 0, 0.065, 0),
        box(1.42, 0.11, 0.88, cardHex, 0, 0.18, 0)
      );
      const ic = new THREE.Mesh(new THREE.OctahedronGeometry(0.21, 0), M(iconHex, { em: iconHex }));
      ic.position.set(0, 0.62, 0);
      ped.add(ic); animatedLandmarks.push({ mesh: ic, baseY: 0.62, spin: spinDir * 1.6 });
      cGrp.add(ped);
    };
    buildDeckPed(-2.65, -2.85, 0x1e3a8a, 0x0284c7, 0xfacc15,  1);
    buildDeckPed( 2.45,  2.95, 0x9a3412, 0xea580c, 0xfef08a, -1);

    // 9. 3 Mobil Mini Melaju Pas di Tengah Jalan Aspal Ramping!
    [0.0, 0.33, 0.66].forEach((startU, idx) => {
      const carCols = [0xf8fafc, 0x38bdf8, 0xef4444];
      const mCar = new THREE.Group();
      mCar.add(
        box(0.36, 0.20, 0.66, carCols[idx], 0, 0.14, 0),
        box(0.32, 0.13, 0.36, 0x0f172a, 0, 0.26, -0.04)
      );
      if (isNight) {
        mCar.add(
          box(0.09, 0.05, 0.04, 0xfef08a, -0.10, 0.13, 0.34, { basic: true }),
          box(0.09, 0.05, 0.04, 0xfef08a,  0.10, 0.13, 0.34, { basic: true })
        );
      }
      mCar.userData = { isAlunCar: true, u: startU, speed: 0.052 + idx * 0.007 };
      cGrp.add(mCar);
      orbitBalloons.push(mCar);
    });

    return cGrp;
  }

  function applyArena(arenaId) {
    const arena = ARENAS[arenaId] || ARENAS.nusantara;
    disposeGroupChildren(boardGroup); disposeGroupChildren(envGroup);
    animatedLandmarks = []; clickableTileMeshes = [];
    floatingClouds = []; orbitBalloons = []; trafficCars = []; muriaBirds = []; waterRipples = []; popAnims = []; ambientField = null;
    updateSkyDome(arena.id);
    buildingGroups = new Array(40).fill(null); tileSignData = new Array(40).fill(null); tileAnchors = new Array(40).fill(null);

    window.scene.background = new THREE.Color(arena.sky);
    window.scene.fog = new THREE.Fog(arena.fog, 44, 118);

    const ground = new THREE.Mesh(new THREE.CircleGeometry(76, 36), M(arena.ground));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -0.68; ground.receiveShadow = true; envGroup.add(ground);

    // Panorama Sekeliling Kota Kudus (Pegunungan Muria di Utara + Pohon & Gedung Kota)
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2 + 0.10, r = 20.8 + (i % 3) * 4.2, x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (arena.id === 'kota') {
        const h = 4.2 + (i % 4) * 2.4;
        envGroup.add(box(2.4, h, 2.4, i % 2 === 0 ? 0x1e293b : 0x334155, x, h * 0.5 - 0.65, z), box(2.48, 0.20, 2.48, i % 2 === 0 ? 0x38bdf8 : 0xfacc15, x, h - 0.58, z, { basic: true }));
      } else if (z < -10) {
        // Deretan Bukit Pegunungan Muria di sisi belakang!
        const h = 5.5 + (i % 3) * 2.4;
        envGroup.add(cone(3.6, h, 7, i % 2 === 0 ? 0x15803d : 0x166534, x, h * 0.5 - 0.68, z, { flat: true }));
      } else {
        envGroup.add(cyl(0.20, 0.30, 2.2, 6, 0x78350f, x, 0.45, z));
        const cr = new THREE.Mesh(new THREE.DodecahedronGeometry(1.35, 0), M(arena.id === 'muria' ? 0x14532d : 0x16a34a, { flat: true }));
        cr.position.set(x, 2.0, z); envGroup.add(cr);
      }
    }

    const isNight = arena.id === 'kota' || arena.id === 'pantai';
 if (boardShape === 'klasik') {
   boardGroup.add(box(24.0, 0.44, 24.0, arena.rim, 0, -0.34, 0));
   [[24.4, 0.52, 0.56, 0, 0.04, 11.84], [24.4, 0.52, 0.56, 0, 0.04, -11.84], [0.56, 0.52, 23.2, 11.84, 0.04, 0], [0.56, 0.52, 23.2, -11.84, 0.04, 0]].forEach(([w, h, d, x, y, z]) => {
     boardGroup.add(box(w, h, d, arena.rim, x, y, z), box(w + 0.04, 0.09, d + 0.04, arena.gold, x, y + 0.26, z));
   });
   [[-11.84, -11.84], [11.84, -11.84], [-11.84, 11.84], [11.84, 11.84]].forEach(([lx, lz]) => {
     addStreetLamp(boardGroup, lx, 0.30, lz, isNight);
   });
 } else {
   const deckR = boardShape === 'muria' ? 15.5 : 14.5;
   boardGroup.add(cyl(deckR, deckR + 0.45, 0.44, 48, arena.rim, 0, -0.34, 0));
   const outerGold = new THREE.Mesh(new THREE.TorusGeometry(deckR + 0.05, 0.14, 8, 56), M(arena.gold));
   outerGold.rotation.x = Math.PI / 2; outerGold.position.y = -0.10;
   boardGroup.add(outerGold);
   for (let k = 0; k < 8; k++) {
     const la = (k / 8) * Math.PI * 2;
     addStreetLamp(boardGroup, Math.cos(la) * (deckR - 0.15), -0.10, Math.sin(la) * (deckR - 0.15), isNight);
   }
 }
 boardGroup.add(buildCenterKudusDiorama3D(arena));
    addFloatingClouds(arena.id);
    addHotAirBalloons();
    addAmbientAtmosphere(arena.id);
    addRingRoadTraffic(isNight);
    addMuriaBirds();

    const sideMat = M(0x334155);
    TILES.forEach((tile, idx) => {
      const lay = getTileLayout(idx);
   const tileY = lay.y !== undefined ? lay.y : 0.28;
   const tGroup = new THREE.Group(); tGroup.position.set(lay.x, tileY, lay.z); tGroup.rotation.y = lay.rotY;
   const mesh = new THREE.Mesh(new THREE.BoxGeometry(lay.w - 0.05, 0.28, lay.d - 0.05), [sideMat, sideMat, new THREE.MeshLambertMaterial({ map: createTileCanvasTexture(tile) }), sideMat, sideMat, sideMat]);
   mesh.position.y = -0.14; mesh.receiveShadow = true; mesh.userData.tileId = idx;
   tGroup.add(mesh); clickableTileMeshes.push(mesh);

   if (tileY > 0.36) {
     const pilH = tileY + 0.56;
     tGroup.add(cyl(0.46, 0.62, pilH, 8, 0x64748b, 0, -0.28 - pilH * 0.5, 0));
   }

      const landmark3D = buildCityLandmark3D(tile);
      if (!lay.isCorner) {
        landmark3D.position.set(0, 0.01, -0.96);
        const signObj = buildTileSignpost3D(tile);
        signObj.group.position.set(0, 0.01, -1.34);
        tGroup.add(signObj.group);
        tileSignData[idx] = signObj;
      }
      tGroup.add(landmark3D);

      const bGrp = new THREE.Group(); tGroup.add(bGrp);
      buildingGroups[idx] = bGrp;
      tileAnchors[idx] = { x: lay.x, y: tileY, z: lay.z, rotY: lay.rotY, isCorner: lay.isCorner };
      boardGroup.add(tGroup);
    });
  }

  function updateTileBuilding(tileIdx, ownerInfo, houses, isMortgaged) {
 const grp = buildingGroups[tileIdx];
 if (!grp) return;
 disposeGroupChildren(grp);

 // Padukan warna kepemilikan langsung ke Baliho 3D!
 const signObj = tileSignData[tileIdx];
 if (signObj && TILES[tileIdx]) {
   if (signObj.faceMat.map) { try { signObj.faceMat.map.dispose(); } catch (e) {} }
   signObj.faceMat.map = createSignBoardTexture(TILES[tileIdx], ownerInfo, houses, isMortgaged);
   signObj.faceMat.needsUpdate = true;
   const accentHex = ownerInfo ? (isMortgaged ? 0x64748b : ownerInfo.colorHex) : 0xfacc15;
   signObj.frameMat.color.setHex(accentHex);
   signObj.ledMat.color.setHex(ownerInfo ? accentHex : 0xfef08a);
 }

 if (!ownerInfo) return;

    const hex = isMortgaged ? 0x64748b : ownerInfo.colorHex;
    const borderOpts = isMortgaged ? {} : { basic: true };

    grp.add(
      box(1.86, 0.07, 0.12, hex, 0, 0.04,  1.42, borderOpts),
      box(1.86, 0.07, 0.12, hex, 0, 0.04, -1.42, borderOpts),
      box(0.11, 0.07, 2.86, hex, -0.88, 0.04, 0, borderOpts),
      box(0.11, 0.07, 2.86, hex,  0.88, 0.04, 0, borderOpts)
    );

    const flagPoleH = isMortgaged ? 0.68 : 1.02;
    const fx = 0.72, fz = 1.18;
    grp.add(cyl(0.032, 0.042, flagPoleH, 6, 0xe2e8f0, fx, flagPoleH * 0.5, fz));
    grp.add(sph(0.065, 0xfacc15, fx, flagPoleH + 0.04, fz, { basic: true }));
    const flagBoard = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.40, 0.05),
      new THREE.MeshBasicMaterial({ map: getOwnerFlagTexture(ownerInfo.color || '#ef4444', ownerInfo.emoji || '🚩', isMortgaged), side: THREE.DoubleSide })
    );
    flagBoard.position.set(fx - 0.28, flagPoleH - 0.20, fz);
    grp.add(flagBoard);

    if (isMortgaged || houses <= 0) return;

    // Kavling 3D tepat di depan landmark (z = -0.42 -> 100% terlihat jelas di semua bentuk papan!)
    const zLot = -0.42;
    const bAnimGrp = new THREE.Group();

    if (houses >= 5) {
      // === GRAND HOTEL 3D MEWAH (3 LANTAI MERAH-EMAS + LOBI KACA + PLANG "HOTEL") ===
      const hGrp = new THREE.Group();
      hGrp.position.set(0, 0, zLot);

      // Plinth taman marmer + semak kiri-kanan
      hGrp.add(
        box(1.22, 0.06, 0.38, 0xe7e5e4, 0, 0.03, 0),
        sph(0.09, 0x16a34a, -0.52, 0.10, 0.06, { flat: true }),
        sph(0.09, 0x16a34a,  0.52, 0.10, 0.06, { flat: true })
      );

      // Gedung Hotel 3 Lantai Merah Marun + Sayap Balkon Putih
      hGrp.add(
        box(0.84, 0.72, 0.32, 0xb91c1c, 0, 0.42, -0.01),
        box(0.96, 0.48, 0.24, 0xdc2626, 0, 0.30, -0.02),
        box(0.88, 0.06, 0.36, 0xfacc15, 0, 0.80, -0.01, { em: 0xb45309 }), // Lis atap emas
        // Lobi Kaca Biru + Kanopi Drop-off Emas
        box(0.28, 0.20, 0.06, 0x38bdf8, 0, 0.16, 0.15, { basic: true }),
        box(0.36, 0.04, 0.12, 0xfacc15, 0, 0.27, 0.18)
      );

      // Deretan Jendela Hotel Menyala Hangat (Lantai 2 & 3, depan + belakang)
      [-0.26, 0, 0.26].forEach(wx => {
        hGrp.add(
          box(0.13, 0.11, 0.34, 0xfef08a, wx, 0.44, -0.01, { basic: true }),
          box(0.13, 0.11, 0.34, 0xfef08a, wx, 0.64, -0.01, { basic: true })
        );
      });

      // Atap Piramida Merah Tua + Plang Neon "HOTEL" di Puncak!
      const hRoof = cone(0.46, 0.22, 4, 0x7f1d1d, 0, 0.94, -0.01);
      hRoof.rotation.y = Math.PI / 4;
      hRoof.scale.set(1.25, 1, 0.65);
      hGrp.add(hRoof);

      if (!_flagTexCache.__hotelSign) {
        const hc = document.createElement('canvas'); hc.width = 192; hc.height = 64;
        const hctx = hc.getContext('2d');
        hctx.fillStyle = '#991b1b'; hctx.fillRect(0, 0, 192, 64);
        hctx.strokeStyle = '#facc15'; hctx.lineWidth = 8; hctx.strokeRect(4, 4, 184, 56);
        hctx.fillStyle = '#fef08a'; hctx.font = '900 38px Fredoka, sans-serif';
        hctx.textAlign = 'center'; hctx.textBaseline = 'middle';
        hctx.fillText('HOTEL', 96, 34);
        const hTex = new THREE.CanvasTexture(hc); hTex.anisotropy = maxAniso; hTex.userData = { _keep: true };
        _flagTexCache.__hotelSign = hTex;
      }
      const hSignMat = new THREE.MeshBasicMaterial({ map: _flagTexCache.__hotelSign });
      const hSign = new THREE.Mesh(
        new THREE.BoxGeometry(0.48, 0.16, 0.05),
        [M(0xfacc15), M(0xfacc15), M(0xfacc15), M(0xfacc15), hSignMat, hSignMat]
      );
      hSign.position.set(0, 0.92, 0.15);
      hGrp.add(hSign);

      bAnimGrp.add(hGrp);
    } else {
      // === 1–4 MINIATUR RUMAH 3D REALISTIS (DINDING KREM + ATAP HIJAU + PINTU + JENDELA) ===
      const spacing = 0.41;
      const startX = -((houses - 1) * spacing) / 2;
      const lotW = houses * spacing + 0.14;
      // Teras rumput kavling rapi di bawah deretan rumah
      bAnimGrp.add(box(lotW, 0.04, 0.34, 0x4ade80, 0, 0.02, zLot));

      for (let i = 0; i < houses; i++) {
        const hx = startX + i * spacing;
        const h = new THREE.Group();
        h.position.set(hx, 0.04, zLot);

        // Pondasi batu + badan rumah krem/putih + atap limasan hijau zamrud + cerobong
        const roof = cone(0.25, 0.19, 4, 0x15803d, 0, 0.36, 0);
        roof.rotation.y = Math.PI / 4;
        h.add(
          box(0.32, 0.04, 0.28, 0x94a3b8, 0, 0.02, 0),       // Pondasi
          box(0.29, 0.23, 0.25, 0xfefce8, 0, 0.155, 0),      // Dinding krem bersih
          box(0.32, 0.03, 0.28, 0x16a34a, 0, 0.27, 0),       // Lis atap hijau
          roof,
          box(0.05, 0.10, 0.05, 0x9a3412, 0.08, 0.37, -0.05), // Cerobong bata
          // Pintu kayu + 2 jendela kuning menyala di sisi depan & belakang!
          box(0.075, 0.13, 0.025, 0x78350f,  0.00, 0.105, 0.125),
          box(0.065, 0.065, 0.265, 0xfef08a, -0.085, 0.16, 0, { basic: true }),
          box(0.065, 0.065, 0.265, 0xfef08a,  0.085, 0.16, 0, { basic: true })
        );
        bAnimGrp.add(h);
      }
    }

    bAnimGrp.scale.set(0.01, 0.01, 0.01);
    grp.add(bAnimGrp);
    popAnims.push({ mesh: bAnimGrp, t: 0 });
    if (tileAnchors[tileIdx]) {
      spawnBurst(new THREE.Vector3(tileAnchors[tileIdx].x, (tileAnchors[tileIdx].y || 0.28) + 0.35, tileAnchors[tileIdx].z), houses >= 5 ? 0xfacc15 : 0x4ade80, 12);
    }
  }

  function makeDieFaceTex(val) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 14; ctx.strokeRect(7, 7, 242, 242);
    const pips = { 1: [[128, 128]], 2: [[72, 72], [184, 184]], 3: [[68, 68], [128, 128], [188, 188]], 4: [[72, 72], [184, 72], [72, 184], [184, 184]], 5: [[68, 68], [188, 68], [128, 128], [68, 188], [188, 188]], 6: [[72, 60], [184, 60], [72, 128], [184, 128], [72, 196], [184, 196]] }[val] || [];
    ctx.fillStyle = val === 1 ? '#dc2626' : '#0f172a';
    pips.forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, val === 1 ? 30 : 21, 0, Math.PI * 2); ctx.fill(); });
    const tex = new THREE.CanvasTexture(c); tex.anisotropy = maxAniso; return tex;
  }

  function getDieEulerForTop(val) {
    if (val === 6) return new THREE.Euler(Math.PI, 0, 0);
    if (val === 2) return new THREE.Euler(-Math.PI / 2, 0, 0);
    if (val === 5) return new THREE.Euler(Math.PI / 2, 0, 0);
    if (val === 3) return new THREE.Euler(0, 0, Math.PI / 2);
    if (val === 4) return new THREE.Euler(0, 0, -Math.PI / 2);
    return new THREE.Euler(0, 0, 0);
  }

  function animateDice3D(d1, d2, dur = 1280) {
    return new Promise(resolve => {
      const targets = [getDieEulerForTop(d1), getDieEulerForTop(d2)];
      const endPos = [new THREE.Vector3(-1.30, 0.96, 0.35), new THREE.Vector3(1.30, 0.96, -0.35)];
      const startPos = [new THREE.Vector3(-4.2, 5.5, 2.2), new THREE.Vector3(4.2, 5.5, -2.2)];
      const spins = [new THREE.Vector3(Math.PI * 6, Math.PI * 4, Math.PI * 2), new THREE.Vector3(Math.PI * 4, Math.PI * 6, -Math.PI * 2)];
      let t0 = null, b1 = false, b2 = false;
      try { if (typeof sfx !== 'undefined' && sfx.playDiceRattle) sfx.playDiceRattle(); } catch (e) {}

      if (camMode !== 'papan') {
        targetFov = 44; setPovVignette(false);
        ctrlTargetPos.set(0, 0.4, 0); camTargetPos.set(0, 16.5, 14.5); isCamLerping = true;
      }

      function step(now) {
        if (t0 === null) t0 = now;
        const t = Math.min(1, (now - t0) / dur), ease = 1 - Math.pow(1 - t, 2.6);
        let bounce = 0;
        if (t < 0.55) bounce = Math.sin((t / 0.55) * Math.PI) * 3.8;
        else if (t < 0.82) { if (!b1) { b1 = true; try { sfx.playDiceBounce(0.9); } catch (e) {} } bounce = Math.sin(((t - 0.55) / 0.27) * Math.PI) * 1.1; }
        else { if (!b2) { b2 = true; try { sfx.playDiceBounce(0.45); } catch (e) {} } bounce = Math.sin(((t - 0.82) / 0.18) * Math.PI) * 0.32; }
        const rem = 1 - ease;
        for (let i = 0; i < 2; i++) {
          const m = diceMeshes[i];
          m.position.lerpVectors(startPos[i], endPos[i], ease);
          m.position.y = endPos[i].y + bounce;
          m.rotation.set(targets[i].x + spins[i].x * rem, targets[i].y + spins[i].y * rem, targets[i].z + spins[i].z * rem);
        }
        if (t < 1) requestAnimationFrame(step);
        else { for (let i = 0; i < 2; i++) { diceMeshes[i].position.copy(endPos[i]); diceMeshes[i].rotation.copy(targets[i]); } resolve(); }
      }
      requestAnimationFrame(step);
    });
  }

  function spawnBurst(pos, hexColor = 0xfacc15, count = 14) {
    if (!window.scene || !pos) return;
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(sharedPartGeo, new THREE.MeshBasicMaterial({ color: hexColor, transparent: true, opacity: 1 }));
      m.position.set(pos.x, pos.y + 0.7, pos.z);
      const a = Math.random() * Math.PI * 2, spd = 1.4 + Math.random() * 2.2;
      m.userData = { vel: new THREE.Vector3(Math.cos(a) * spd, 2.8 + Math.random() * 2.5, Math.sin(a) * spd), life: 1.0, gravity: 8.0 };
      window.scene.add(m); fxParticles.push(m);
    }
    while (fxParticles.length > 56) { const old = fxParticles.shift(); window.scene.remove(old); old.material.dispose(); }
  }

  function getPlayerTilePos(tileIdx, slot) {
    const anc = tileAnchors[tileIdx] || { x: CORNER_POS, y: 0.28, z: CORNER_POS, rotY: 0, isCorner: true };
    const offs = anc.isCorner
      ? [[-0.50, -0.10], [0.50, -0.10], [-0.50, 0.62], [0.50, 0.62]]
      : [[-0.44,  0.18], [0.44,  0.18], [-0.44, 0.80], [0.44, 0.80]];
    const [lx, lz] = offs[slot % 4], c = Math.cos(anc.rotY), s = Math.sin(anc.rotY);
    return new THREE.Vector3(anc.x + lx * c + lz * s, anc.y, anc.z - lx * s + lz * c);
  }

  function focusOnPos(vec, close = false, forwardVec = null) {
    if (camMode === 'papan') return;
    if (camMode === 'pov' && forwardVec) { updateRacingPOV(vec, forwardVec, false); return; }
    targetFov = 44; setPovVignette(false);
    const isPort = window.innerHeight > window.innerWidth;
    ctrlTargetPos.set(vec.x * 0.72, vec.y + 0.5, vec.z * 0.72);
    camTargetPos.set(vec.x * 0.66, close ? (isPort ? 15.0 : 11.5) : (isPort ? 23.0 : 17.5), vec.z * 0.66 + (close ? (isPort ? 14.0 : 11.0) : (isPort ? 19.5 : 15.5)));
    isCamLerping = true;
  }

  function resetCamera() {
    targetFov = 44; setPovVignette(false);
    const isPort = window.innerHeight > window.innerWidth;
    ctrlTargetPos.set(0, 0.3, 0);
    camTargetPos.set(0, isPort ? 30.5 : 23.5, isPort ? 27.5 : 21.5);
    isCamLerping = true;
  }

  function setPeekMode(active) {
    isPeekMode = !!active;
    if (isPeekMode) {
      targetFov = 44; setPovVignette(false);
      const isPort = window.innerHeight > window.innerWidth;
      ctrlTargetPos.set(0, 0.5, 0);
      camTargetPos.set(isPort ? 11 : 15, isPort ? 20 : 15.5, isPort ? 24 : 19);
      isCamLerping = true;
    }
  }

  function applyPerfSetting() {
    if (!window.renderer) return;
    const dpr = window.devicePixelRatio || 1;
    window.renderer.setPixelRatio(isLightPerf ? Math.min(dpr, 1.5) : Math.min(dpr, 2.0));
    window.renderer.shadowMap.enabled = !isLightPerf;
    window.renderer.setSize(window.innerWidth, window.innerHeight, false);
    const btn = document.getElementById('btn-mono-perf');
    if (btn) {
      btn.textContent = isLightPerf ? '⚡' : '✨';
      btn.className = isLightPerf
        ? 'btn-juicy bg-emerald-500 text-white text-xs font-black w-9 h-9 rounded-xl border-2 border-white shadow flex items-center justify-center'
        : 'btn-juicy bg-amber-500 text-white text-xs font-black w-9 h-9 rounded-xl border-2 border-white shadow flex items-center justify-center';
    }
  }

  function init(canvasEl, onTileTap) {
    onTileTapCb = onTileTap;
    window.scene = new THREE.Scene();
    window.camera = new THREE.PerspectiveCamera(44, window.innerWidth / window.innerHeight, 0.6, 190);
    window.camera.position.set(0, 24, 22);

    window.renderer = new THREE.WebGLRenderer({ canvas: canvasEl, antialias: true, powerPreference: 'high-performance' });
    maxAniso = Math.min(8, window.renderer.capabilities.getMaxAnisotropy ? window.renderer.capabilities.getMaxAnisotropy() : 4);
    window.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    window.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    window.renderer.toneMappingExposure = 1.05;
    applyPerfSetting();

    boardEnvMap = window.MonoChars.makeStudioEnv(window.renderer);
    window.charEnvMap = boardEnvMap;
    window.spawnMoveTrail = (pos, dir, kind) => spawnCharacterTrail(pos, { kind: kind === 'thunder' ? 'lightning' : (kind === 'fire' ? 'turbo' : 'fly'), color: 0x38bdf8, color2: 0xfacc15 });

    window.scene.add(new THREE.AmbientLight(0xffffff, 0.68), new THREE.HemisphereLight(0xffffff, 0x94a3b8, 0.55));
    const dir = new THREE.DirectionalLight(0xfffbeb, 0.95);
    dir.position.set(16, 30, 18); dir.castShadow = true;
    dir.shadow.mapSize.set(1024, 1024);
    dir.shadow.camera.left = -18; dir.shadow.camera.right = 18; dir.shadow.camera.top = 18; dir.shadow.camera.bottom = -18;
    window.scene.add(dir);

    window.controls = new THREE.OrbitControls(window.camera, window.renderer.domElement);
    window.controls.enableDamping = true; window.controls.dampingFactor = 0.08;
    window.controls.maxPolarAngle = Math.PI / 2.18; window.controls.minDistance = 7; window.controls.maxDistance = 48;
    window.controls.addEventListener('start', () => { isCamLerping = false; });

    window.scene.add(envGroup, boardGroup);

    const mats = [3, 4, 1, 6, 2, 5].map(v => new THREE.MeshStandardMaterial({ map: makeDieFaceTex(v), roughness: 0.16, metalness: 0.08, envMap: boardEnvMap }));
    for (let i = 0; i < 2; i++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.18, 1.18), mats);
      m.position.set(i === 0 ? -1.15 : 1.15, 0.96, 0); m.castShadow = true;
      window.scene.add(m); diceMeshes.push(m);
    }

    activeTurnRing = new THREE.Mesh(new THREE.RingGeometry(0.56, 0.74, 28), new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide, transparent: true, opacity: 0.92 }));
    activeTurnRing.rotation.x = -Math.PI / 2; activeTurnRing.visible = false;
    window.scene.add(activeTurnRing);

    const raycaster = new THREE.Raycaster(), ptr = new THREE.Vector2();
    let downX = 0, downY = 0;
    canvasEl.addEventListener('pointerdown', (e) => { downX = e.clientX; downY = e.clientY; });
    canvasEl.addEventListener('pointerup', (e) => {
      if ((document.body.classList.contains('in-setup') && !isPeekMode) || window.isAnimating) return;
      if (!document.getElementById('mono-action-modal').classList.contains('hidden')) return;
      if (!document.getElementById('mono-props-modal').classList.contains('hidden')) return;
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 10) return;
      const rect = canvasEl.getBoundingClientRect();
      ptr.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      ptr.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ptr, window.camera);
      const hits = raycaster.intersectObjects(clickableTileMeshes, false);
      if (hits.length && hits[0].object.userData.tileId !== undefined && typeof onTileTapCb === 'function') {
        onTileTapCb(hits[0].object.userData.tileId);
      }
    });

    applyArena('nusantara');
    resetCamera();

    window.addEventListener('resize', () => {
      window.camera.aspect = window.innerWidth / window.innerHeight;
      window.camera.updateProjectionMatrix();
      window.renderer.setSize(window.innerWidth, window.innerHeight);
      if (camMode === 'papan') resetCamera();
    });

    function loop() {
      requestAnimationFrame(loop);
      const dt = Math.min(0.05, clock.getDelta()), elapsed = clock.getElapsedTime();

      if (Math.abs(window.camera.fov - targetFov) > 0.1) {
        window.camera.fov += (targetFov - window.camera.fov) * Math.min(1, dt * 6.5);
        window.camera.updateProjectionMatrix();
      }
      if (isCamLerping) {
        const a = 1 - Math.exp(-5.0 * dt);
        window.camera.position.lerp(camTargetPos, a);
        window.controls.target.lerp(ctrlTargetPos, a);
        if (window.camera.position.distanceTo(camTargetPos) < 0.08) isCamLerping = false;
      }
      if (document.body.classList.contains('in-setup') && !isPeekMode) {
        const ang = elapsed * 0.14;
        window.camera.position.set(Math.sin(ang) * 25.5, 19.0, Math.cos(ang) * 25.5);
        window.controls.target.set(0, 0.3, 0);
      }
      for (let i = 0; i < animatedLandmarks.length; i++) {
        const al = animatedLandmarks[i];
        if (!al.mesh) continue;
        al.mesh.rotation.y += al.spin * dt;
        al.mesh.position.y = al.baseY + Math.sin(elapsed * 2.6 + i) * 0.08;
      }
      for (let i = 0; i < floatingClouds.length; i++) {
        const cl = floatingClouds[i];
        cl.position.x += cl.userData.speed * dt;
        if (cl.position.x > 36) cl.position.x = -36;
      }
      for (let i = 0; i < orbitBalloons.length; i++) {
        const b = orbitBalloons[i], ud = b.userData;
        if (ud.isAlunCar) {
          // Jalur rounded-rect pas di garis tengah jalan ramping (hx=5.86, hz=6.11, r=2.71)
          ud.u = (ud.u + ud.speed * dt) % 1;
          const hx = 5.86, hz = 6.11, r = 2.71, cx = hx - r, cz = hz - r;
          const sx = 2 * cx, sz = 2 * cz, arc = 0.5 * Math.PI * r;
          const lens = [sx, arc, sz, arc, sx, arc, sz, arc];
          const perim = 2 * (sx + sz) + 4 * arc;
          let d = ud.u * perim, idx = 0;
          while (idx < 7 && d > lens[idx]) { d -= lens[idx]; idx++; }
          let x = 0, z = 0, dx = 0, dz = 1;
          if (idx === 0)      { x = cx - d; z = hz; dx = -1; dz = 0; }
          else if (idx === 1) { const a = d / r; x = -cx - Math.sin(a) * r; z =  cz + Math.cos(a) * r; dx = -Math.cos(a); dz = -Math.sin(a); }
          else if (idx === 2) { x = -hx; z = cz - d; dx = 0; dz = -1; }
          else if (idx === 3) { const a = d / r; x = -cx - Math.cos(a) * r; z = -cz - Math.sin(a) * r; dx =  Math.sin(a); dz = -Math.cos(a); }
          else if (idx === 4) { x = -cx + d; z = -hz; dx = 1; dz = 0; }
          else if (idx === 5) { const a = d / r; x =  cx + Math.sin(a) * r; z = -cz - Math.cos(a) * r; dx =  Math.cos(a); dz =  Math.sin(a); }
          else if (idx === 6) { x =  hx; z = -cz + d; dx = 0; dz = 1; }
          else                { const a = d / r; x =  cx + Math.cos(a) * r; z =  cz + Math.sin(a) * r; dx = -Math.sin(a); dz =  Math.cos(a); }
          b.position.set(x, 0.17, z);
          b.rotation.y = Math.atan2(dx, dz);
        } else {
          ud.angle += ud.speed * dt;
          b.position.set(Math.cos(ud.angle) * ud.radius, ud.height + Math.sin(elapsed * 1.4 + i) * 0.65, Math.sin(ud.angle) * ud.radius);
          b.rotation.y = -ud.angle;
        }
      }
      if (ambientField && ambientField.geometry) {
        const arr = ambientField.geometry.attributes.position.array;
        for (let i = 0; i < arr.length; i += 3) {
          arr[i + 1] += Math.sin(elapsed * 1.2 + i) * 0.22 * dt;
          arr[i]     += Math.cos(elapsed * 0.9 + i) * 0.18 * dt;
        }
        ambientField.geometry.attributes.position.needsUpdate = true;
      }
      // Animasi Lalu Lintas Jalan Lingkar (Otomatis Kotak / Melingkar)
   for (let i = 0; i < trafficCars.length; i++) {
     const car = trafficCars[i], ud = car.userData;
     ud.prog = (ud.prog + ud.spd * dt) % 4;
     const R = ud.R;
     if (ud.isCircle) {
       const a = (ud.prog / 4) * Math.PI * 2;
       car.position.set(Math.cos(a) * R, -0.60, Math.sin(a) * R);
       car.rotation.y = -a;
     } else {
       const seg = Math.floor(ud.prog), f = ud.prog - seg;
       if (seg === 0)      { car.position.set(R - f * 2 * R, -0.60, R);  car.rotation.y = -Math.PI / 2; }
       else if (seg === 1) { car.position.set(-R, -0.60, R - f * 2 * R); car.rotation.y = Math.PI; }
       else if (seg === 2) { car.position.set(-R + f * 2 * R, -0.60, -R); car.rotation.y = Math.PI / 2; }
       else                { car.position.set(R, -0.60, -R + f * 2 * R); car.rotation.y = 0; }
     }
   }
   // Animasi Burung di Gunung Muria
   for (let i = 0; i < muriaBirds.length; i++) {
     const b = muriaBirds[i], ud = b.userData;
     ud.ang += ud.spd * dt;
     b.position.set(ud.cx + Math.cos(ud.ang) * ud.rad, ud.y + Math.sin(elapsed * 2.2 + i) * 0.28, ud.cz + Math.sin(ud.ang) * ud.rad);
     b.rotation.y = -ud.ang;
     const flap = Math.sin(elapsed * 12 + i * 2) * 0.48;
     ud.leftW.rotation.z = flap; ud.rightW.rotation.z = -flap;
   }
   // Animasi Air Mengalir Curug Montel & Kali Gelis
   for (let i = 0; i < waterRipples.length; i++) {
     const wr = waterRipples[i], ud = wr.userData;
     if (ud.kind === 'fall') {
       ud.t = (ud.t + dt * 0.85) % 1;
       wr.position.y = 1.95 - ud.t * 1.72;
     } else {
       ud.t = (ud.t + dt * 0.16) % 1;
       const zPos = -7.6 + ud.t * 15.2;
       wr.position.set(-2.1 + ud.t * 3.7, 0.20, zPos);
     }
   }
   // Animasi Bangunan Membal Muncul
   for (let i = popAnims.length - 1; i >= 0; i--) {
     const pa = popAnims[i];
     pa.t = Math.min(1, pa.t + dt * 2.4);
     const s = pa.t < 1 ? 1 + Math.sin(pa.t * Math.PI) * 0.22 * (1 - pa.t) : 1;
     pa.mesh.scale.setScalar(Math.min(1.18, pa.t * s));
     if (pa.t >= 1) { pa.mesh.scale.setScalar(1); popAnims.splice(i, 1); }
   }
   // Animasi Koin Emas 3D Terbang Saat Bayar Sewa
   for (let i = flyingCoins.length - 1; i >= 0; i--) {
     const c = flyingCoins[i], ud = c.userData;
     if (ud.delay > 0) { ud.delay -= dt; continue; }
     c.visible = true;
     ud.t += dt / ud.dur;
     const p = Math.min(1, ud.t);
     c.position.lerpVectors(ud.from, ud.to, p);
     c.position.y += Math.sin(p * Math.PI) * ud.arcH;
     c.rotation.z += 14 * dt;
     if (p >= 1) {
       spawnBurst(ud.to, 0xfacc15, 4);
       window.scene.remove(c); c.material.dispose();
       flyingCoins.splice(i, 1);
     }
   }
      if (Array.isArray(window.players)) {
        window.players.forEach((p, idx) => {
          if (!p || !p.mesh || p.bankrupt || p._moving) return;
          animateIdleCharacter(p.mesh, p.char, elapsed, idx);
        });
      }
      for (let i = shockwaveRings.length - 1; i >= 0; i--) {
        const sr = shockwaveRings[i];
        sr.userData.t += dt * 2.4;
        const p = Math.min(1, sr.userData.t);
        sr.scale.setScalar(1 + p * sr.userData.maxScale);
        sr.material.opacity = Math.max(0, (1 - p) * 0.9);
        if (p >= 1) {
          window.scene.remove(sr); sr.geometry.dispose(); sr.material.dispose();
          shockwaveRings.splice(i, 1);
        }
      }
      const curP = Array.isArray(window.players) ? window.players[window.currentPlayerIdx] : null;
      if (curP && curP.mesh && !curP.bankrupt) {
        activeTurnRing.visible = true;
        const ringY = (tileAnchors[curP.tile]?.y || 0.28) + 0.03;
     activeTurnRing.position.set(curP.mesh.position.x, ringY, curP.mesh.position.z);
        activeTurnRing.scale.setScalar(1 + Math.sin(elapsed * 5) * 0.10);
      } else activeTurnRing.visible = false;

      for (let i = fxParticles.length - 1; i >= 0; i--) {
        const pt = fxParticles[i];
        pt.userData.vel.y -= (pt.userData.gravity !== undefined ? pt.userData.gravity : 7.5) * dt;
        pt.position.addScaledVector(pt.userData.vel, dt);
        pt.rotation.x += 5 * dt; pt.rotation.y += 5 * dt;
        pt.userData.life -= 1.65 * dt;
        pt.material.opacity = Math.max(0, pt.userData.life);
        if (pt.userData.life <= 0) { window.scene.remove(pt); pt.material.dispose(); fxParticles.splice(i, 1); }
      }
      window.controls.update();
      window.renderer.render(window.scene, window.camera);
    }
    loop();
  }

  return {
    init,
    applyArena,
    updateTileBuilding,
    animateDice3D,
    spawnBurst,
    spawnShockwaveRing,
    spawnCoinStream,
    spawnFireworks,
    getCharacterMoveStyle,
    spawnCharacterTrail,
    applyMovePose,
    resetMovePose,
    setTransformerTravelMode,
    updateRacingPOV,
    setPovVignette,
    setPeekMode,
    getPlayerTilePos,
    focusOnPos,
    resetCamera,
    getBoardEnvMap: () => boardEnvMap,
    getCamMode: () => camMode,
    setCamMode: (m) => {
      camMode = m;
      if (camMode !== 'pov') { targetFov = 44; setPovVignette(false); }
      if (camMode === 'papan') resetCamera();
    },
    togglePerf: () => { isLightPerf = !isLightPerf; applyPerfSetting(); return isLightPerf; },
    getBoardShape: () => boardShape,
    setBoardShape: (s) => { boardShape = (s === 'bundaran' || s === 'muria') ? s : 'klasik'; }
  };
})();
