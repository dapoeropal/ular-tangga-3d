// =========================================================================
// CHARACTERS.JS FULL — 46 KARAKTER 3D GLOSSY + HOT WHEELS UPGRADE
// + MOBIL BANTENG (HW_BULL) + EVOLUSI MONSTER CAR (BAN RAKSASA & SUSPENSI)
// =========================================================================
function createCapShieldTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  const rings = [[64, '#dc2626'], [50, '#ffffff'], [36, '#dc2626'], [22, '#1d4ed8']];
  rings.forEach(([r, col]) => {
    ctx.beginPath(); ctx.arc(64, 64, r, 0, Math.PI * 2);
    ctx.fillStyle = col; ctx.fill();
  });
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const a1 = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
    const a2 = a1 + Math.PI / 5;
    if (i === 0) ctx.moveTo(64 + Math.cos(a1) * 16, 64 + Math.sin(a1) * 16);
    else ctx.lineTo(64 + Math.cos(a1) * 16, 64 + Math.sin(a1) * 16);
    ctx.lineTo(64 + Math.cos(a2) * 7, 64 + Math.sin(a2) * 7);
  }
  ctx.closePath(); ctx.fill();
  return new THREE.CanvasTexture(c);
}

function createCuteCharacterMesh(charData, isEvolved = false, customEnvMap = null) {
  const envMap = customEnvMap || window.charEnvMap || null;

  function glossyMat(colorHex, metal = 0.22, rough = 0.20) {
    return new THREE.MeshStandardMaterial({
      color: colorHex,
      metalness: metal,
      roughness: rough,
      envMap,
      envMapIntensity: 0.95
    });
  }
  function metalMat(colorHex, rough = 0.16) {
    return new THREE.MeshStandardMaterial({
      color: colorHex,
      metalness: 0.78,
      roughness: rough,
      envMap,
      envMapIntensity: 1.15
    });
  }

  const eyeBlack = glossyMat(0x0f172a, 0.25, 0.10);
  const eyeWhite = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const darkTire = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55, metalness: 0.18 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8, metalness: 0.65, roughness: 0.10, transparent: true, opacity: 0.85, envMap
  });

  function addCuteEyes(parent, y, z, sep = 0.12, size = 0.055, eyeCol = null) {
    [-sep, sep].forEach(ex => {
      const e = new THREE.Mesh(new THREE.SphereGeometry(size, 12, 12), eyeCol ? new THREE.MeshBasicMaterial({ color: eyeCol }) : eyeBlack);
      e.position.set(ex, y, z);
      const shine = new THREE.Mesh(new THREE.SphereGeometry(size * 0.36, 8, 8), eyeWhite);
      shine.position.set(ex + size * 0.28, y + size * 0.28, z + size * 0.75);
      parent.add(e, shine);
    });
  }

  function addEvoAndDizzy(g, dizzyY = 1.25) {
    if (isEvolved) {
      const aura = new THREE.Mesh(
        new THREE.TorusGeometry(0.70, 0.045, 8, 24),
        new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.88 })
      );
      aura.rotation.x = Math.PI / 2;
      aura.position.y = 0.07;
      g.add(aura);
      g.userData.evoAura = aura;
    }
    const dizzyRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.32, 0.035, 8, 18),
      new THREE.MeshBasicMaterial({ color: 0xfacc15 })
    );
    dizzyRing.rotation.x = Math.PI / 2;
    dizzyRing.position.y = dizzyY;
    dizzyRing.visible = false;
    g.add(dizzyRing);
    g.userData.dizzyRing = dizzyRing;
    return g;
  }

  function addWheel(g, x, z, radius = 0.17, width = 0.12, rimColor = 0xfacc15, isMonster = false) {
    const wg = new THREE.Group();
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 18), darkTire);
    tire.rotation.z = Math.PI / 2; tire.castShadow = true;
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.56, radius * 0.56, width + 0.02, 12), metalMat(rimColor, 0.15));
    rim.rotation.z = Math.PI / 2;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.22, radius * 0.22, width + 0.04, 10), metalMat(0x0f172a, 0.2));
    hub.rotation.z = Math.PI / 2;
    wg.add(tire, rim, hub);

    // Gigi ban kasar khas Monster Truck
    if (isMonster) {
      const treadGeo = new THREE.BoxGeometry(width * 0.94, 0.055, 0.08);
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * Math.PI * 2;
        const lug = new THREE.Mesh(treadGeo, darkTire);
        lug.position.set(0, Math.sin(a) * radius, Math.cos(a) * radius);
        lug.rotation.x = -a;
        wg.add(lug);
      }
    }

    wg.position.set(x, radius, z);
    g.add(wg);
  }

  // =======================================================================
  // 1. 6 MOBIL HOT WHEELS 3D (TERMASUK MOBIL BANTENG + EVOLUSI MONSTER CAR)
  // =======================================================================
  if (charData.isHotWheels) {
    const g = new THREE.Group();
    const bodyG = new THREE.Group();
    const paint = metalMat(charData.color || 0xf97316, 0.16);
    const accent = glossyMat(charData.accentColor || 0xfacc15, 0.35, 0.18);
    const chrome = metalMat(isEvolved ? 0xfacc15 : 0xe2e8f0, 0.12);
    const flameMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
    const fireCoreMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const headLightMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const tailLightMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });

    let rimCol = 0xfacc15;

    if (charData.id === 'hw_twinmill') {
      rimCol = 0xfacc15;
      // Bodi supercar rendah dengan spatbor & kap aerodinamis
      const lower = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.16, 1.24), paint); lower.position.set(0, 0.21, 0); lower.castShadow = true;
      const upper = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.12, 1.04), paint); upper.position.set(0, 0.31, -0.02); upper.castShadow = true;
      const nose = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.11, 0.36), paint); nose.position.set(0, 0.19, 0.54); nose.rotation.x = 0.22;
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.02, 1.18), accent); stripe.position.set(0, 0.38, 0);
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.19, 0.44), glassMat); cabin.position.set(0, 0.43, -0.24);
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.05, 0.18), chrome); wing.position.set(0, 0.50, -0.56);
      bodyG.add(lower, upper, nose, stripe, cabin, wing);

      // 2 Mesin V8 Chrome Kembar dengan air scoop merah
      [-0.18, 0.18].forEach(ex => {
        const eng = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.22, 0.38), chrome); eng.position.set(ex, 0.42, 0.24);
        const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.09, 0.20), glossyMat(0xef4444, 0.3, 0.2)); scoop.position.set(ex, 0.56, 0.26);
        const sidePipe = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.58, 8), chrome); sidePipe.rotation.x = Math.PI / 2; sidePipe.position.set(ex * 2.05, 0.22, -0.10);
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.05, 0.04), headLightMat); hl.position.set(ex * 1.25, 0.22, 0.70);
        bodyG.add(eng, scoop, sidePipe, hl);
      });

    } else if (charData.id === 'hw_boneshaker') {
      rimCol = 0xef4444;
      const rodBlack = metalMat(0x1e293b, 0.26);
      const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.20, 1.18), rodBlack); chassis.position.set(0, 0.23, 0); chassis.castShadow = true;
      const sideTrim = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.08, 0.85), paint); sideTrim.position.set(0, 0.22, -0.10);
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.30, 0.48), paint); cabin.position.set(0, 0.46, -0.22); cabin.castShadow = true;
      const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.06), glassMat); windshield.position.set(0, 0.48, 0.03);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.06, 0.46), chrome); roof.position.set(0, 0.62, -0.22);
      const engBlock = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.22, 0.36), chrome); engBlock.position.set(0, 0.38, 0.26);

      // Gril Tengkorak Chrome + Rahang + Mata Merah Menyala
      const skull = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 14), chrome); skull.scale.set(1.05, 1.12, 0.88); skull.position.set(0, 0.34, 0.56);
      const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.10, 0.14), chrome); jaw.position.set(0, 0.20, 0.58);
      [-0.07, 0.07].forEach(ex => {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), tailLightMat); eye.position.set(ex, 0.36, 0.71); bodyG.add(eye);
      });
      // Knalpot Zoomie menyamping naik ke atas
      [-0.28, 0.28].forEach(ex => {
        for (let p = 0; p < 3; p++) {
          const zPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.38, 8), chrome);
          zPipe.rotation.x = -0.45; zPipe.rotation.z = ex > 0 ? -0.35 : 0.35;
          zPipe.position.set(ex, 0.38, 0.34 - p * 0.11);
          bodyG.add(zPipe);
        }
      });
      bodyG.add(chassis, sideTrim, cabin, windshield, roof, engBlock, skull, jaw);

    } else if (charData.id === 'hw_shark') {
      rimCol = 0x38bdf8;
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 16), paint); body.scale.set(0.84, 0.62, 1.60); body.position.set(0, 0.30, 0); body.castShadow = true;
      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 12), glossyMat(0xe0f2fe, 0.15, 0.22)); belly.scale.set(0.76, 0.35, 1.38); belly.position.set(0, 0.18, 0.05);
      const dorsalFin = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.48, 4), paint); dorsalFin.scale.set(0.32, 1.0, 1.35); dorsalFin.rotation.x = -0.42; dorsalFin.position.set(0, 0.65, -0.06);
      const tailFin = new THREE.Mesh(new THREE.ConeGeometry(0.20, 0.42, 4), chrome); tailFin.scale.set(0.26, 1.0, 1.1); tailFin.rotation.x = -0.48; tailFin.position.set(0, 0.52, -0.60);
      const cockpit = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), glassMat); cockpit.scale.set(0.9, 0.65, 1.4); cockpit.position.set(0, 0.46, 0.05);
      bodyG.add(body, belly, dorsalFin, tailFin, cockpit);

      const toothMat = glossyMat(0xffffff, 0.1, 0.18);
      for (let t = -2; t <= 2; t++) {
        const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.12, 6), toothMat);
        tooth.rotation.x = Math.PI; tooth.position.set(t * 0.085, 0.23, 0.58 - Math.abs(t) * 0.04); bodyG.add(tooth);
      }
      [-0.22, 0.22].forEach(ex => {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), headLightMat); eye.position.set(ex, 0.39, 0.40);
        const gill = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.12, 0.22), chrome); gill.position.set(ex * 1.55, 0.32, 0.08);
        bodyG.add(eye, gill);
      });

    } else if (charData.id === 'hw_deora') {
      rimCol = 0x22d3ee;
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.24, 1.22), paint); body.position.set(0, 0.25, 0); body.castShadow = true;
      const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(0.70, 0.10, 0.14), chrome); frontBumper.position.set(0, 0.18, 0.60);
      const bubbleGlass = new THREE.Mesh(new THREE.SphereGeometry(0.33, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), glassMat);
      bubbleGlass.scale.set(0.98, 0.76, 1.15); bubbleGlass.position.set(0, 0.35, 0.24);
      const neonStrip = new THREE.Mesh(new THREE.BoxGeometry(0.70, 0.04, 1.16), new THREE.MeshBasicMaterial({ color: 0x38bdf8 })); neonStrip.position.set(0, 0.16, 0);
      bodyG.add(body, frontBumper, bubbleGlass, neonStrip);

      [-0.15, 0.15].forEach((sx, i) => {
        const board = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.045, 0.68), glossyMat(i === 0 ? 0xfacc15 : 0xf43f5e, 0.22, 0.18));
        board.position.set(sx, 0.44, -0.24); board.rotation.x = 0.15;
        const fin = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.10, 4), glossyMat(0xffffff));
        fin.position.set(sx, 0.50, -0.48); fin.rotation.x = -0.2;
        bodyG.add(board, fin);
      });

    } else if (charData.id === 'hw_bull') {
      // MOBIL BANTENG (BULL RAMPAGE): Tanduk Raksasa + Cincin Hidung Emas + Mata Merah Menyala
      rimCol = 0xfacc15;
      const bullArmor = metalMat(0x7f1d1d, 0.22);
      const hornMat = glossyMat(0xfef3c7, 0.20, 0.18);
      const goldRingMat = metalMat(0xfacc15, 0.14);

      const lower = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.24, 1.24), paint); lower.position.set(0, 0.26, 0); lower.castShadow = true;
      const hood = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.18, 0.54), bullArmor); hood.position.set(0, 0.40, 0.26); hood.castShadow = true;
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.24, 0.48), glassMat); cabin.position.set(0, 0.48, -0.18);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.07, 0.46), paint); roof.position.set(0, 0.62, -0.18);
      const snout = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.20, 0.22), bullArmor); snout.position.set(0, 0.28, 0.64);

      // Cincin Hidung Emas Banteng di bumper depan
      const noseRing = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.028, 10, 20), goldRingMat);
      noseRing.position.set(0, 0.20, 0.76);

      // 2 Tanduk Banteng Besar Melengkung ke Depan-Atas
      [-1, 1].forEach(side => {
        const hornG = new THREE.Group();
        const hBase = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.34, 10), hornMat);
        hBase.rotation.z = -side * 1.15; hBase.position.set(side * 0.14, 0.05, 0);
        const hTip = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.34, 10), hornMat);
        hTip.rotation.x = 0.55; hTip.rotation.z = -side * 0.35; hTip.position.set(side * 0.28, 0.22, 0.12);
        hornG.add(hBase, hTip);
        hornG.position.set(side * 0.26, 0.48, 0.42);
        bodyG.add(hornG);

        // Mata Banteng Galak Menyala + Knalpot Samping
        const angryEye = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.065, 0.05), tailLightMat);
        angryEye.position.set(side * 0.22, 0.38, 0.63); angryEye.rotation.z = -side * 0.22;
        const sideEx = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.56, 8), chrome);
        sideEx.rotation.x = Math.PI / 2; sideEx.position.set(side * 0.40, 0.24, -0.08);
        bodyG.add(angryEye, sideEx);
      });

      // Spoiler Belakang Tanduk Mini
      const spoiler = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.06, 0.20), bullArmor);
      spoiler.position.set(0, 0.52, -0.56); spoiler.rotation.x = 0.18;
      bodyG.add(lower, hood, cabin, roof, snout, noseRing, spoiler);

    } else {
      // hw_cyber: Hypercar Neon Tajam
      rimCol = 0x22d3ee;
      const wedge = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.18, 1.26), paint); wedge.position.set(0, 0.22, 0); wedge.castShadow = true;
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.20, 0.58), glassMat); canopy.position.set(0, 0.39, -0.04);
      const frontBar = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.055, 0.06), new THREE.MeshBasicMaterial({ color: 0x22d3ee })); frontBar.position.set(0, 0.24, 0.64);
      const rearBar = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.06, 0.06), new THREE.MeshBasicMaterial({ color: 0xf43f5e })); rearBar.position.set(0, 0.26, -0.64);
      [-0.28, 0.28].forEach(fx => {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.26, 0.36), chrome); fin.position.set(fx, 0.42, -0.46); fin.rotation.z = fx > 0 ? -0.25 : 0.25; bodyG.add(fin);
      });
      bodyG.add(wedge, canopy, frontBar, rearBar);
    }

    // Lampu belakang & Booster NOS di belakang bodi
    [-0.16, 0.16].forEach(bx => {
      const boost = new THREE.Mesh(new THREE.ConeGeometry(isEvolved ? 0.11 : 0.065, isEvolved ? 0.38 : 0.20, 8), flameMat);
      boost.rotation.x = -Math.PI / 2; boost.position.set(bx, 0.24, -0.72);
      const core = new THREE.Mesh(new THREE.ConeGeometry(isEvolved ? 0.06 : 0.035, isEvolved ? 0.22 : 0.11, 8), fireCoreMat);
      core.rotation.x = -Math.PI / 2; core.position.set(bx, 0.24, -0.68);
      bodyG.add(boost, core);
    });

    // =====================================================================
    // EVOLUSI MONSTER CAR! (BODI DIANGKAT + 4 BAN MONSTER + SUSPENSI + ROLLBAR)
    // =====================================================================
    if (isEvolved) {
      // Angkat bodi mobil tinggi di atas suspensi Monster Truck
      bodyG.position.y = 0.32;
      bodyG.scale.set(1.06, 1.08, 1.04);

      // Rangka bawah, gardan & 4 per sokbreker kuning/neon menyala
      const frameMat = metalMat(0x334155, 0.30);
      const shockMat = glossyMat(0xfacc15, 0.35, 0.20);
      const subFrame = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.92), frameMat);
      subFrame.position.set(0, 0.36, 0);
      const frontAxle = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.88, 10), chrome);
      frontAxle.rotation.z = Math.PI / 2; frontAxle.position.set(0, 0.30, 0.40);
      const rearAxle = frontAxle.clone(); rearAxle.position.z = -0.40;
      g.add(subFrame, frontAxle, rearAxle);

      [[-0.28, 0.40], [0.28, 0.40], [-0.28, -0.40], [0.28, -0.40]].forEach(([sx, sz]) => {
        const shock = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.32, 8), shockMat);
        shock.position.set(sx, 0.44, sz);
        shock.rotation.z = sx > 0 ? 0.22 : -0.22;
        g.add(shock);
      });

      // Bullbar baja depan & Lampu Sorot Atap Monster Car
      const bullBar = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.036, 8, 16, Math.PI), chrome);
      bullBar.position.set(0, 0.24, 0.66);
      bodyG.add(bullBar);

      const lightBarFrame = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.05, 0.06), darkTire);
      lightBarFrame.position.set(0, 0.66, -0.10);
      bodyG.add(lightBarFrame);
      [-0.18, -0.06, 0.06, 0.18].forEach(lx => {
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), headLightMat);
        lamp.position.set(lx, 0.69, -0.07);
        bodyG.add(lamp);
      });

      g.add(bodyG);

      // 4 Ban Raksasa Bergerigi Monster Truck!
      addWheel(g, -0.48,  0.40, 0.30, 0.23, rimCol, true);
      addWheel(g,  0.48,  0.40, 0.30, 0.23, rimCol, true);
      addWheel(g, -0.48, -0.40, 0.31, 0.24, rimCol, true);
      addWheel(g,  0.48, -0.40, 0.31, 0.24, rimCol, true);
      return addEvoAndDizzy(g, 1.55);
    }

    // Bentuk Awal Hot Wheels (Roda Sport)
    g.add(bodyG);
    const rearRad = (charData.id === 'hw_boneshaker' || charData.id === 'hw_bull') ? 0.22 : 0.20;
    addWheel(g, -0.37,  0.38, 0.16, 0.12, rimCol, false);
    addWheel(g,  0.37,  0.38, 0.16, 0.12, rimCol, false);
    addWheel(g, -0.38, -0.36, rearRad, 0.16, rimCol, false);
    addWheel(g,  0.38, -0.36, rearRad, 0.16, rimCol, false);
    return addEvoAndDizzy(g, 1.18);
  }

  // =======================================================================
  // 2. 5 MOBIL BALAP SPORT 3D (INDEX 0–4)
  // =======================================================================
  if (charData.isCar) {
    const g = new THREE.Group();
    const paint = metalMat(charData.color || 0xef4444, 0.18);
    const stripeMat = glossyMat(charData.accentColor || 0xffffff, 0.35, 0.18);
    const chrome = metalMat(isEvolved ? 0xfacc15 : 0xe2e8f0, 0.14);

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.24, 1.18), paint); chassis.position.set(0, 0.25, 0); chassis.castShadow = true;
    const hood = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.14, 0.36), paint); hood.position.set(0, 0.23, 0.48); hood.rotation.x = 0.20;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.02, 1.16), stripeMat); stripe.position.set(0, 0.375, 0);
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.22, 0.52), glassMat); cabin.position.set(0, 0.46, -0.06); cabin.castShadow = true;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.05, 0.42), paint); roof.position.set(0, 0.58, -0.08);
    const spTop = new THREE.Mesh(new THREE.BoxGeometry(0.70, 0.05, 0.18), isEvolved ? chrome : paint); spTop.position.set(0, 0.52, -0.54); spTop.rotation.x = 0.15;
    [-0.22, 0.22].forEach(sx => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.18, 0.10), darkTire); leg.position.set(sx, 0.42, -0.52); g.add(leg);
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.07, 0.04), new THREE.MeshBasicMaterial({ color: 0xfef08a })); hl.position.set(sx, 0.27, 0.60);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.04), new THREE.MeshBasicMaterial({ color: 0xef4444 })); tl.position.set(sx, 0.28, -0.595);
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.14, 10), chrome); pipe.rotation.x = Math.PI / 2; pipe.position.set(sx * 0.7, 0.18, -0.62);
      g.add(hl, tl, pipe);
    });
    g.add(chassis, hood, stripe, cabin, roof, spTop);
    addWheel(g, -0.36, 0.36, 0.17, 0.13, isEvolved ? 0xfacc15 : 0xe2e8f0);
    addWheel(g, 0.36, 0.36, 0.17, 0.13, isEvolved ? 0xfacc15 : 0xe2e8f0);
    addWheel(g, -0.36, -0.36, 0.19, 0.15, isEvolved ? 0xfacc15 : 0xe2e8f0);
    addWheel(g, 0.36, -0.36, 0.19, 0.15, isEvolved ? 0xfacc15 : 0xe2e8f0);
    return addEvoAndDizzy(g, 1.15);
  }

  // =======================================================================
  // 3. 5 NAGA 3D (INDEX 10–14)
  // =======================================================================
  if (charData.isDragon) {
    const g = new THREE.Group();
    const scaleMat = metalMat(charData.color || 0xdc2626, 0.22);
    const bellyMat = glossyMat(charData.bellyHex || 0xfacc15, 0.25, 0.22);
    const hornMat = metalMat(0xfef08a, 0.18);

    const body = new THREE.Mesh(new THREE.SphereGeometry(0.36, 18, 16), scaleMat); body.scale.set(0.95, 1.15, 1.1); body.position.set(0, 0.56, 0); body.castShadow = true;
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 14), bellyMat); belly.position.set(0, 0.54, 0.14);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.30, 18, 16), scaleMat); head.scale.set(0.95, 0.92, 1.15); head.position.set(0, 1.05, 0.10); head.castShadow = true;
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.16, 0.24), scaleMat); snout.position.set(0, 0.98, 0.34);
    [-0.14, 0.14].forEach(hx => {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.28, 8), hornMat);
      horn.position.set(hx, 1.32, -0.02); horn.rotation.x = -0.35; horn.rotation.z = hx > 0 ? -0.25 : 0.25; g.add(horn);
    });
    addCuteEyes(g, 1.10, 0.34, 0.13, 0.06, 0xfef08a);

    const wingL = new THREE.Group(); wingL.position.set(-0.28, 0.74, -0.10);
    const wMeshL = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.05, 0.44), bellyMat); wMeshL.position.set(-0.36, 0, 0); wingL.add(wMeshL);
    const wingR = new THREE.Group(); wingR.position.set(0.28, 0.74, -0.10);
    const wMeshR = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.05, 0.44), bellyMat); wMeshR.position.set(0.36, 0, 0); wingR.add(wMeshR);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.65, 10), scaleMat); tail.rotation.x = -Math.PI / 2.4; tail.position.set(0, 0.38, -0.50);

    g.add(body, belly, head, snout, wingL, wingR, tail);
    g.userData.wingL = wingL; g.userData.wingR = wingR;
    return addEvoAndDizzy(g, 1.55);
  }

  // =======================================================================
  // 4. 5 HEWAN CHIBI 3D (INDEX 5–9)
  // =======================================================================
  if (charData.isAnimal) {
    const g = new THREE.Group();
    const bodyMat = glossyMat(charData.color || 0xf97316, 0.18, 0.20);
    const accMat = glossyMat(charData.accentColor || 0xffffff, 0.15, 0.22);
    const bellyMat = glossyMat(charData.bellyHex || 0xffffff, 0.14, 0.24);

    const body = new THREE.Mesh(new THREE.SphereGeometry(0.34, 18, 16), bodyMat); body.scale.set(1.0, 1.08, 0.95); body.position.set(0, 0.48, 0); body.castShadow = true;
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 14), bellyMat); belly.position.set(0, 0.46, 0.15);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.33, 18, 16), bodyMat); head.position.set(0, 0.98, 0); head.castShadow = true;
    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 12), bellyMat); muzzle.scale.set(1.2, 0.85, 0.9); muzzle.position.set(0, 0.92, 0.29);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), glossyMat(charData.id === 'bunny' ? 0xe11d48 : 0x0f172a, 0.2, 0.15)); nose.position.set(0, 0.95, 0.39);
    addCuteEyes(g, 1.03, 0.28, 0.13, 0.058);

    if (charData.id === 'bunny') {
      [-0.13, 0.13].forEach(ex => {
        const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.48, 12), bodyMat); ear.position.set(ex, 1.44, -0.02); ear.rotation.z = ex > 0 ? -0.14 : 0.14;
        const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, 0.38, 10), glossyMat(0xffffff, 0.1, 0.2)); inner.position.set(ex, 1.43, 0.03); inner.rotation.z = ex > 0 ? -0.14 : 0.14;
        g.add(ear, inner);
      });
      const tail = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 12), glossyMat(0xffffff, 0.1, 0.25)); tail.position.set(0, 0.38, -0.34); g.add(tail);
    } else if (charData.id === 'cat' || charData.id === 'fox') {
      [-0.18, 0.18].forEach(ex => {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.26, 4), bodyMat); ear.position.set(ex, 1.32, 0); ear.rotation.z = ex > 0 ? -0.25 : 0.25; g.add(ear);
      });
      const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.10, 0.48, 10), charData.id === 'fox' ? accMat : bodyMat); tail.position.set(0, 0.48, -0.36); tail.rotation.x = -0.85; g.add(tail);
    } else {
      const earColor = charData.id === 'panda' ? glossyMat(0x0f172a, 0.2, 0.2) : bodyMat;
      [-0.22, 0.22].forEach(ex => {
        const ear = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 12), earColor); ear.position.set(ex, 1.28, 0); g.add(ear);
      });
      if (charData.id === 'panda') {
        [-0.13, 0.13].forEach(ex => {
          const patch = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 10), earColor); patch.scale.set(1.1, 0.9, 0.5); patch.position.set(ex, 1.03, 0.25); g.add(patch);
        });
      }
      const tail = new THREE.Mesh(new THREE.SphereGeometry(0.10, 10, 10), earColor); tail.position.set(0, 0.38, -0.32); g.add(tail);
    }

    const armL = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), charData.id === 'panda' ? glossyMat(0x0f172a) : bodyMat); armL.scale.set(0.85, 1.3, 0.85); armL.position.set(-0.36, 0.56, 0.05);
    const armR = armL.clone(); armR.position.x = 0.36;
    const legL = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), charData.id === 'panda' ? glossyMat(0x0f172a) : bodyMat); legL.position.set(-0.16, 0.14, 0.04);
    const legR = legL.clone(); legR.position.x = 0.16;

    g.add(body, belly, head, muzzle, nose, armL, armR, legL, legR);
    g.userData.armL = armL; g.userData.armR = armR; g.userData.legL = legL; g.userData.legR = legR;
    return addEvoAndDizzy(g, 1.55);
  }

  // =======================================================================
  // 5. 5 POKEMON 3D (INDEX 20–24)
  // =======================================================================
  if (charData.isPokemon) {
    const g = new THREE.Group();
    const mainMat = glossyMat(charData.color || 0xfacc15, 0.20, 0.18);
    const bellyMat = glossyMat(charData.bellyHex || 0xfef08a, 0.15, 0.22);

    const body = new THREE.Mesh(new THREE.SphereGeometry(0.34, 18, 16), mainMat); body.scale.set(0.96, 1.08, 0.96); body.position.set(0, 0.48, 0); body.castShadow = true;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 18, 16), mainMat); head.position.set(0, 0.96, 0.04); head.castShadow = true;
    addCuteEyes(g, 1.00, 0.32, 0.13, 0.058);

    if (charData.id === 'pikachu') {
      [-0.15, 0.15].forEach(ex => {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.42, 10), mainMat); ear.position.set(ex, 1.38, 0); ear.rotation.z = ex > 0 ? -0.32 : 0.32;
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.15, 10), eyeBlack); tip.position.set(ex * 1.45, 1.52, 0); tip.rotation.z = ex > 0 ? -0.32 : 0.32;
        const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), glossyMat(0xef4444, 0.2, 0.2)); cheek.position.set(ex * 1.35, 0.90, 0.26);
        g.add(ear, tip, cheek);
      });
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.38, 0.16), glossyMat(0xfacc15, 0.3, 0.15)); tail.position.set(0, 0.62, -0.38); tail.rotation.x = -0.55; g.add(tail);
    } else if (charData.id === 'charmander') {
      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 12), bellyMat); belly.position.set(0, 0.46, 0.16);
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.10, 0.55, 10), mainMat); tail.position.set(0, 0.42, -0.44); tail.rotation.x = -1.1;
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.28, 8), new THREE.MeshBasicMaterial({ color: 0xfacc15 })); flame.position.set(0, 0.62, -0.68);
      g.add(belly, tail, flame);
      if (isEvolved) {
        const wMat = glossyMat(0x0f766e, 0.25, 0.22);
        const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.70, 0.05, 0.40), wMat); wingL.position.set(-0.52, 0.72, -0.15);
        const wingR = new THREE.Mesh(new THREE.BoxGeometry(0.70, 0.05, 0.40), wMat); wingR.position.set( 0.52, 0.72, -0.15);
        g.add(wingL, wingR); g.userData.wingL = wingL; g.userData.wingR = wingR;
      }
    } else if (charData.id === 'squirtle') {
      const shell = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 14), glossyMat(0xb45309, 0.25, 0.22)); shell.scale.set(0.95, 1.05, 0.75); shell.position.set(0, 0.50, -0.16);
      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 12), bellyMat); belly.position.set(0, 0.48, 0.14);
      g.add(shell, belly);
    } else if (charData.id === 'bulbasaur') {
      const bulb = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.50, 10), glossyMat(0x15803d, 0.20, 0.22)); bulb.position.set(0, 0.72, -0.22); bulb.rotation.x = -0.45; g.add(bulb);
    } else {
      const mane = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.11, 10, 16), bellyMat); mane.rotation.x = Math.PI / 2; mane.position.set(0, 0.72, 0.04);
      [-0.18, 0.18].forEach(ex => {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.36, 8), mainMat); ear.position.set(ex, 1.34, 0); ear.rotation.z = ex > 0 ? -0.35 : 0.35; g.add(ear);
      });
      const tail = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 12), bellyMat); tail.position.set(0, 0.52, -0.38); g.add(mane, tail);
    }

    const armL = new THREE.Mesh(new THREE.SphereGeometry(0.10, 10, 10), mainMat); armL.position.set(-0.34, 0.55, 0.08);
    const armR = armL.clone(); armR.position.x = 0.34;
    const legL = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), mainMat); legL.position.set(-0.16, 0.14, 0.04);
    const legR = legL.clone(); legR.position.x = 0.16;

    g.add(body, head, armL, armR, legL, legR);
    g.userData.armL = armL; g.userData.armR = armR; g.userData.legL = legL; g.userData.legR = legR;
    return addEvoAndDizzy(g, 1.55);
  }

  // =======================================================================
  // 6. 5 GUGU GAGA 3D (INDEX 15–19)
  // =======================================================================
  if (charData.isGugu) {
    const g = new THREE.Group();
    const bodyMat = glossyMat(charData.color || 0x1e293b, 0.22, 0.18);
    const accMat = glossyMat(charData.accentColor || 0x38bdf8, 0.25, 0.18);
    const whiteMat = glossyMat(0xffffff, 0.12, 0.20);

    const body = new THREE.Mesh(new THREE.SphereGeometry(0.36, 18, 16), bodyMat); body.scale.set(0.95, 1.25, 0.92); body.position.set(0, 0.56, 0); body.castShadow = true;
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 14), whiteMat); belly.scale.set(0.9, 1.15, 0.65); belly.position.set(0, 0.52, 0.16);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.22, 8), glossyMat(0xf97316, 0.2, 0.2)); beak.rotation.x = Math.PI / 2; beak.position.set(0, 0.86, 0.36);
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.065, 8, 16), accMat); scarf.rotation.x = Math.PI / 2; scarf.position.set(0, 0.72, 0);
    addCuteEyes(g, 0.94, 0.29, 0.12, 0.055);

    const armL = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), bodyMat); armL.scale.set(0.55, 1.5, 0.85); armL.position.set(-0.36, 0.58, 0);
    const armR = armL.clone(); armR.position.x = 0.36;
    const snowboard = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 1.15), accMat); snowboard.position.set(0, 0.05, 0); snowboard.visible = false;

    g.add(body, belly, beak, scarf, armL, armR, snowboard);
    g.userData.armL = armL; g.userData.armR = armR; g.userData.snowboard = snowboard;
    return addEvoAndDizzy(g, 1.45);
  }

  // =======================================================================
  // 7. 5 SPONGEBOB 3D (INDEX 35–39)
  // =======================================================================
  if (charData.isSpongebob) {
    const g = new THREE.Group();
    const mainMat = glossyMat(charData.color || 0xfacc15, 0.18, 0.22);
    const accMat = glossyMat(charData.accentColor || 0x92400e, 0.20, 0.24);

    if (charData.id === 'spongebob') {
      const sponge = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.68, 0.34), mainMat); sponge.position.set(0, 0.78, 0); sponge.castShadow = true;
      const shirt = new THREE.Mesh(new THREE.BoxGeometry(0.63, 0.14, 0.35), glossyMat(0xffffff, 0.1, 0.2)); shirt.position.set(0, 0.44, 0);
      const pants = new THREE.Mesh(new THREE.BoxGeometry(0.63, 0.18, 0.35), accMat); pants.position.set(0, 0.30, 0);
      const tie = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.18, 4), glossyMat(0xef4444, 0.2, 0.2)); tie.rotation.x = Math.PI; tie.position.set(0, 0.38, 0.19);
      const nose = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.18, 8), mainMat); nose.rotation.x = Math.PI / 2; nose.position.set(0, 0.78, 0.24);
      addCuteEyes(g, 0.90, 0.19, 0.14, 0.085);
      g.add(sponge, shirt, pants, tie, nose);
    } else if (charData.id === 'patrick') {
      const star = new THREE.Mesh(new THREE.ConeGeometry(0.36, 1.05, 12), mainMat); star.position.set(0, 0.78, 0); star.castShadow = true;
      const shorts = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.32, 0.28, 12), accMat); shorts.position.set(0, 0.36, 0);
      addCuteEyes(g, 0.92, 0.22, 0.11, 0.065);
      g.add(star, shorts);
    } else {
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.56, 14), charData.id === 'sandy' ? glossyMat(0xffffff, 0.2, 0.18) : accMat); body.position.set(0, 0.52, 0); body.castShadow = true;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.30, 16, 14), mainMat); head.position.set(0, 1.02, 0); head.castShadow = true;
      if (charData.id === 'sandy') {
        const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 14), glassMat); helmet.position.set(0, 1.02, 0); g.add(helmet);
      } else if (charData.id === 'squidward') {
        const nose = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), mainMat); nose.scale.set(0.8, 1.7, 0.9); nose.position.set(0, 0.94, 0.30); g.add(nose);
      }
      addCuteEyes(g, 1.06, 0.27, 0.12, 0.06);
      g.add(body, head);
    }

    const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.36, 8), mainMat); armL.position.set(-0.38, 0.64, 0); armL.rotation.z = 0.25;
    const armR = armL.clone(); armR.position.x = 0.38; armR.rotation.z = -0.25;
    const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.24, 8), mainMat); legL.position.set(-0.15, 0.12, 0);
    const legR = legL.clone(); legR.position.x = 0.15;
    g.add(armL, armR, legL, legR);
    g.userData.armL = armL; g.userData.armR = armR; g.userData.legL = legL; g.userData.legR = legR;
    return addEvoAndDizzy(g, 1.50);
  }

  // =======================================================================
  // 8. 5 AVENGERS & 5 NARUTO 3D (INDEX 25–34)
  // =======================================================================
  const g = new THREE.Group();
  const isMetallicHero = charData.id === 'ironman' || charData.id === 'thor';
  const suitMat = isMetallicHero ? metalMat(charData.color || 0xdc2626, 0.16) : glossyMat(charData.color || 0xf97316, 0.22, 0.20);
  const accMat = isMetallicHero ? metalMat(charData.accentColor || 0xfacc15, 0.16) : glossyMat(charData.accentColor || 0x1e293b, 0.24, 0.20);
  const skinMat = glossyMat(charData.id === 'hulk' ? 0x16a34a : 0xfed7aa, 0.10, 0.24);
  const scaleH = charData.id === 'hulk' ? 1.18 : 1.0;

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46 * scaleH, 0.46 * scaleH, 0.30 * scaleH), suitMat); torso.position.set(0, 0.56, 0); torso.castShadow = true;
  const headMat = (charData.id === 'ironman' || charData.id === 'spiderman' || charData.id === 'cap') ? suitMat : skinMat;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.30 * scaleH, 18, 16), headMat); head.position.set(0, 1.04 * scaleH, 0); head.castShadow = true;

  if (charData.id === 'ironman') {
    const facePlate = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.30, 0.14), accMat); facePlate.position.set(0, 1.02, 0.22);
    const arc = new THREE.Mesh(new THREE.CircleGeometry(0.09, 16), new THREE.MeshBasicMaterial({ color: 0x38bdf8 })); arc.position.set(0, 0.62, 0.16);
    addCuteEyes(g, 1.06, 0.30, 0.10, 0.045, 0x38bdf8);
    g.add(facePlate, arc);
    if (isEvolved) {
      const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.06, 0.24), accMat); wingL.position.set(-0.50, 0.72, -0.18);
      const wingR = wingL.clone(); wingR.position.x = 0.50; g.add(wingL, wingR); g.userData.wingL = wingL; g.userData.wingR = wingR;
    }
  } else if (charData.id === 'cap') {
    const shield = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.28, 0.05, 22),
      [metalMat(0xdc2626), new THREE.MeshStandardMaterial({ map: createCapShieldTexture(), metalness: 0.45, roughness: 0.2 }), metalMat(0x94a3b8)]
    );
    shield.rotation.x = Math.PI / 2; shield.position.set(0.36, 0.56, 0.16); g.add(shield);
    addCuteEyes(g, 1.06, 0.28, 0.11, 0.05);
  } else if (charData.id === 'thor') {
    const cape = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.58, 0.05), glossyMat(0xdc2626, 0.18, 0.25)); cape.position.set(0, 0.56, -0.18);
    const mjolnir = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.16), metalMat(0x94a3b8, 0.15)); mjolnir.position.set(0.42, 0.56, 0.22);
    g.add(cape, mjolnir); g.userData.cape = cape;
    addCuteEyes(g, 1.06, 0.28, 0.11, 0.05, 0x38bdf8);
  } else if (charData.id === 'spiderman') {
    addCuteEyes(g, 1.06, 0.28, 0.11, 0.065, 0xffffff);
  } else if (charData.isNaruto) {
    const hairCols = { naruto: 0xfacc15, sasuke: 0x0f172a, sakura: 0xf472b6, kakashi: 0xe2e8f0, hinata: 0x312e81 };
    const hairMat = glossyMat(hairCols[charData.id] || 0xfacc15, 0.18, 0.22);
    for (let s = -2; s <= 2; s++) {
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.26, 6), hairMat);
      sp.position.set(s * 0.10, 1.32, -0.02); sp.rotation.z = -s * 0.24; g.add(sp);
    }
    const headband = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.045, 8, 20), glossyMat(0x1e3a8a, 0.2, 0.25)); headband.rotation.x = Math.PI / 2; headband.position.set(0, 1.15, 0);
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.09, 0.04), metalMat(0xe2e8f0, 0.15)); plate.position.set(0, 1.15, 0.30);
    const bandTail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.04, 0.32), glossyMat(0x1e3a8a, 0.2, 0.25)); bandTail.position.set(0, 1.14, -0.34);
    g.add(headband, plate, bandTail); g.userData.bandTail = bandTail;
    addCuteEyes(g, 1.02, 0.28, 0.11, 0.052);
  } else {
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.32 * scaleH, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.45), glossyMat(0x0f172a));
    hair.position.set(0, 1.08 * scaleH, 0); g.add(hair);
    addCuteEyes(g, 1.06 * scaleH, 0.32 * scaleH, 0.12 * scaleH, 0.055);
  }

  const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.08 * scaleH, 0.08 * scaleH, 0.38 * scaleH, 10), suitMat); armL.position.set(-0.32 * scaleH, 0.56, 0);
  const armR = armL.clone(); armR.position.x = 0.32 * scaleH;
  const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.09 * scaleH, 0.08 * scaleH, 0.32 * scaleH, 10), accMat); legL.position.set(-0.13 * scaleH, 0.18, 0);
  const legR = legL.clone(); legR.position.x = 0.13 * scaleH;

  g.add(torso, head, armL, armR, legL, legR);
  g.userData.armL = armL; g.userData.armR = armR; g.userData.legL = legL; g.userData.legR = legR;
  return addEvoAndDizzy(g, 1.55 * scaleH);
}
