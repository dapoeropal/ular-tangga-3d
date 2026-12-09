// =========================================================================
// 25 KARAKTER 3D DETAIL & HALUS (POKÉMON, GUGU GAGA, NAGA, MOBIL, HEWAN)
// =========================================================================
function addPedestal(group, hexColor, radius = 0.41) {
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.55, roughness: 0.22 });
  const pedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius + 0.05, 0.09, 32),
    new THREE.MeshStandardMaterial({ color: hexColor, roughness: 0.3 })
  );
  pedestal.position.y = 0.045;
  pedestal.receiveShadow = true;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(radius + 0.02, 0.026, 12, 32), goldMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.085;
  group.add(pedestal, rim);
}

function addDizzyRing(group, yPos = 1.48) {
  const dizzyRing = new THREE.Group();
  dizzyRing.position.y = yPos;
  dizzyRing.visible = false;
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const star = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.085, 0),
      new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xfacc15 : 0xf472b6 })
    );
    star.position.set(Math.cos(a) * 0.35, 0, Math.sin(a) * 0.35);
    dizzyRing.add(star);
  }
  group.add(dizzyRing);
  group.userData.dizzyRing = dizzyRing;
}

function addEvolutionAura(group, colorHex = 0xfacc15, crownY = 1.38, addCrown = true) {
  const aura = new THREE.Group();
  const ring1 = new THREE.Mesh(
    new THREE.TorusGeometry(0.56, 0.032, 12, 32),
    new THREE.MeshBasicMaterial({ color: colorHex })
  );
  ring1.rotation.x = Math.PI / 2;
  ring1.position.y = 0.14;
  aura.add(ring1);

  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const orb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.072, 0),
      new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xfef08a : colorHex })
    );
    orb.position.set(Math.cos(a) * 0.56, 0.26 + (i % 2) * 0.15, Math.sin(a) * 0.56);
    aura.add(orb);
  }
  group.add(aura);
  group.userData.evoAura = aura;

  if (addCrown) {
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.65, roughness: 0.2 });
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.11, 0.14, 12), goldMat);
    crown.position.set(0, crownY, 0);
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    gem.position.set(0, crownY + 0.10, 0);
    group.add(crown, gem);
  }
}

// -------------------------------------------------------------------------
// 1. MOBIL BALAP 3D ALA PIXAR CARS (SMOOTH CURVED BODY + FENDER + KNOB)
// -------------------------------------------------------------------------
function createSmoothCarBodyGeo(isTruck) {
  const s = new THREE.Shape();
  if (isTruck) {
    s.moveTo(-0.44, 0.0); s.lineTo(0.42, 0.0);
    s.quadraticCurveTo(0.49, 0.01, 0.49, 0.12);
    s.quadraticCurveTo(0.49, 0.25, 0.35, 0.26);
    s.lineTo(0.29, 0.27);
    s.quadraticCurveTo(0.25, 0.51, 0.12, 0.53);
    s.lineTo(-0.08, 0.53);
    s.quadraticCurveTo(-0.18, 0.52, -0.19, 0.24);
    s.lineTo(-0.42, 0.24);
    s.quadraticCurveTo(-0.49, 0.23, -0.49, 0.10);
    s.quadraticCurveTo(-0.49, 0.0, -0.44, 0.0);
  } else {
    s.moveTo(-0.46, 0.0); s.lineTo(0.45, 0.0);
    s.quadraticCurveTo(0.54, 0.02, 0.52, 0.13);
    s.quadraticCurveTo(0.48, 0.25, 0.24, 0.28);
    s.quadraticCurveTo(0.13, 0.46, -0.02, 0.47);
    s.lineTo(-0.18, 0.47);
    s.quadraticCurveTo(-0.36, 0.45, -0.44, 0.26);
    s.quadraticCurveTo(-0.52, 0.23, -0.51, 0.10);
    s.quadraticCurveTo(-0.51, 0.0, -0.46, 0.0);
  }
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.46, bevelEnabled: true, bevelThickness: 0.09, bevelSize: 0.07, bevelSegments: 7, curveSegments: 18
  });
  geo.center();
  geo.rotateY(-Math.PI / 2);
  return geo;
}

function createCuteCarMesh(charData, isEvolved = false) {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: charData.hex, roughness: 0.16, metalness: isEvolved ? 0.38 : 0.22 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.18 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.12, metalness: 0.15 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55 });
  const silverMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.6, roughness: 0.2 });
  const yellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.2 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.6, roughness: 0.2 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.22 });
  const irisMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.1 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.06 });
  const isTruck = charData.id === 'trukto', isPolice = charData.id === 'siren';

  addPedestal(group, charData.hex, 0.47);

  // Bodi utama melengkung aerodinamis
  const carBody = new THREE.Mesh(createSmoothCarBodyGeo(isTruck), bodyMat);
  carBody.position.set(0, isTruck ? 0.45 : 0.41, 0);
  carBody.castShadow = true;
  group.add(carBody);

  // Spion samping imut
  [-0.31, 0.31].forEach(mx => {
    const mirror = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 14), isPolice ? whiteMat : bodyMat);
    mirror.scale.set(1.2, 0.75, 0.8);
    mirror.position.set(mx, isTruck ? 0.52 : 0.47, isTruck ? 0.22 : 0.14);
    group.add(mirror);
  });

  // Pintu putih polisi & striping balap
  if (isPolice) {
    const door = new THREE.Mesh(new THREE.SphereGeometry(0.33, 24, 18), whiteMat);
    door.scale.set(1.03, 0.64, 0.82);
    door.position.set(0, 0.44, -0.02);
    group.add(door);
  } else if (charData.id === 'kilat' || charData.id === 'kuning') {
    const stripeMat = charData.id === 'kilat' ? yellowMat : darkMat;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.02, 0.34), stripeMat);
    stripe.position.set(0, 0.42, 0.36);
    stripe.rotation.x = 0.18;
    group.add(stripe);
  }

  // Kaca depan + kelopak mata + 2 mata ekspresif ala Pixar Cars
  const ws = new THREE.Mesh(new THREE.SphereGeometry(0.25, 24, 18), glassMat);
  ws.scale.set(1.08, 0.50, 0.46);
  ws.position.set(0, isTruck ? 0.56 : 0.51, isTruck ? 0.27 : 0.19);
  ws.rotation.x = isTruck ? -0.18 : -0.42;
  group.add(ws);

  const eyelid = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.45), bodyMat);
  eyelid.scale.set(1.09, 0.42, 0.48);
  eyelid.position.set(0, isTruck ? 0.60 : 0.55, isTruck ? 0.27 : 0.19);
  eyelid.rotation.x = isTruck ? -0.14 : -0.38;
  group.add(eyelid);

  [-0.105, 0.105].forEach(ex => {
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.064, 16, 16), irisMat);
    iris.scale.set(1, 1.05, 0.45);
    iris.position.set(ex, isTruck ? 0.55 : 0.51, isTruck ? 0.36 : 0.28);
    const pup = new THREE.Mesh(new THREE.SphereGeometry(0.042, 14, 14), eyeMat);
    pup.scale.set(1, 1.05, 0.45);
    pup.position.set(ex, isTruck ? 0.55 : 0.51, isTruck ? 0.38 : 0.30);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 10), whiteMat);
    glint.position.set(ex + 0.02, isTruck ? 0.57 : 0.53, isTruck ? 0.40 : 0.32);
    group.add(iris, pup, glint);
  });

  // Grille & senyum ceria di bumper depan
  const grille = new THREE.Mesh(new THREE.SphereGeometry(0.16, 18, 14), darkMat);
  grille.scale.set(1.2, 0.45, 0.3);
  grille.position.set(0, 0.25, 0.53);
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.022, 10, 20, Math.PI), whiteMat);
  smile.rotation.z = Math.PI;
  smile.position.set(0, 0.255, 0.56);
  group.add(grille, smile);

  if (isTruck) {
    [-0.032, 0.032].forEach(tx => {
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.045, 0.025), whiteMat);
      tooth.position.set(tx, 0.22, 0.57);
      group.add(tooth);
    });
  }

  // Lampu depan-belakang & knalpot
  [-0.21, 0.21].forEach(lx => {
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 16), yellowMat);
    hl.scale.set(1.1, 0.78, 0.52); hl.position.set(lx, 0.32, 0.51);
    const tl = new THREE.Mesh(new THREE.SphereGeometry(0.065, 14, 14), redMat);
    tl.scale.set(1.25, 0.7, 0.45); tl.position.set(lx, 0.33, -0.51);
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.14, 12), silverMat);
    pipe.rotation.x = Math.PI / 2; pipe.position.set(lx * 0.7, 0.21, -0.53);
    group.add(hl, tl, pipe);
  });

  // 4 Roda lebar berprofil ban balap + velg
  const rimMat = isEvolved ? goldMat : (charData.id === 'kilat' ? redMat : (charData.id === 'kuning' ? yellowMat : silverMat));
  [[-0.32, 0.29], [0.32, 0.29], [-0.32, -0.29], [0.32, -0.29]].forEach(([wx, wz]) => {
    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.052, 16, 26), darkMat);
    tire.rotation.y = Math.PI / 2; tire.position.set(wx, 0.20, wz); tire.castShadow = true;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.075, 18), rimMat);
    hub.rotation.z = Math.PI / 2; hub.position.set(wx, 0.20, wz);
    const bolt = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 10), silverMat);
    bolt.position.set(wx + (wx > 0 ? 0.035 : -0.035), 0.20, wz);
    group.add(tire, hub, bolt);
  });

  // Aksesori khusus tiap mobil
  if (charData.id === 'kilat' || charData.id === 'kuning' || isEvolved) {
    const spMat = isEvolved ? goldMat : (charData.id === 'kilat' ? redMat : darkMat);
    const spWing = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.66, 16), spMat);
    spWing.rotation.z = Math.PI / 2; spWing.scale.set(1, 1, 2.0); spWing.position.set(0, 0.62, -0.44);
    [-0.22, 0.22].forEach(sx => {
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.03, 0.20, 10), spMat);
      st.position.set(sx, 0.50, -0.42); group.add(st);
    });
    group.add(spWing);
  }
  if (charData.id === 'trukto') {
    const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.46, 14), darkMat);
    boom.position.set(0, 0.55, -0.29); boom.rotation.x = -0.58;
    const hook = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.022, 10, 18, Math.PI * 1.4), yellowMat);
    hook.position.set(0, 0.65, -0.46);
    group.add(boom, hook);
  } else if (charData.id === 'siren') {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.24, 12), darkMat);
    bar.rotation.z = Math.PI / 2; bar.position.set(0, 0.67, -0.05);
    const lR = new THREE.Mesh(new THREE.SphereGeometry(0.068, 14, 14), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    lR.scale.set(1.2, 0.85, 1); lR.position.set(-0.09, 0.70, -0.05);
    const lB = new THREE.Mesh(new THREE.SphereGeometry(0.068, 14, 14), new THREE.MeshBasicMaterial({ color: 0x3b82f6 }));
    lB.scale.set(1.2, 0.85, 1); lB.position.set(0.09, 0.70, -0.05);
    group.add(bar, lR, lB);
  }

  if (isEvolved) {
    [-0.17, 0.17].forEach(tx => {
      const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.088, 0.30, 16), goldMat);
      jet.rotation.x = Math.PI / 2; jet.position.set(tx, 0.34, -0.56);
      const glow = new THREE.Mesh(new THREE.SphereGeometry(0.058, 12, 12), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
      glow.position.set(tx, 0.34, -0.71);
      group.add(jet, glow);
    });
    addEvolutionAura(group, 0x38bdf8, 0.82, true);
  }

  addDizzyRing(group, 1.08);
  return group;
}

// -------------------------------------------------------------------------
// 2. NAGA 3D HALUS (RAHANG SCULPTED, SAYAP BERURAT, EKOR MELENGKUNG)
// -------------------------------------------------------------------------
function createDragonWingGeo(isLeft, scale = 1.0) {
  const s = new THREE.Shape(), d = isLeft ? -1 : 1;
  s.moveTo(0, 0.06 * scale);
  s.quadraticCurveTo(d * 0.28 * scale, 0.30 * scale, d * 0.66 * scale, 0.18 * scale);
  s.quadraticCurveTo(d * 0.50 * scale, -0.02 * scale, d * 0.46 * scale, -0.20 * scale);
  s.quadraticCurveTo(d * 0.34 * scale, -0.06 * scale, d * 0.23 * scale, -0.22 * scale);
  s.quadraticCurveTo(d * 0.12 * scale, -0.08 * scale, 0, -0.17 * scale);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.026, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.014, bevelSegments: 4, curveSegments: 16
  });
  geo.rotateX(Math.PI / 2);
  return geo;
}

function createCuteDragonMesh(charData, isEvolved = false) {
  const group = new THREE.Group();
  const mainMat = new THREE.MeshStandardMaterial({ color: charData.hex, roughness: 0.24, metalness: isEvolved ? 0.32 : 0.12 });
  const wingMat = new THREE.MeshStandardMaterial({ color: isEvolved ? 0xfacc15 : (charData.wingHex || 0xf97316), roughness: 0.28, side: THREE.DoubleSide });
  const bellyMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.32 });
  const hornMat = new THREE.MeshStandardMaterial({ color: isEvolved ? 0xfacc15 : 0xfef3c7, metalness: isEvolved ? 0.5 : 0, roughness: 0.22 });
  const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

  addPedestal(group, charData.hex, 0.41);

  // Badan, perut bersegmen, tangan kecil & kaki kokoh
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.31, 28, 28), mainMat);
  body.scale.set(0.96, 1.08, 1.12); body.position.set(0, 0.42, -0.02); body.castShadow = true;
  group.add(body);

  for (let i = 0; i < 3; i++) {
    const plate = new THREE.Mesh(new THREE.SphereGeometry(0.20 - i * 0.015, 18, 14), bellyMat);
    plate.scale.set(0.95, 0.55, 0.5);
    plate.position.set(0, 0.29 + i * 0.12, 0.22 - i * 0.02);
    group.add(plate);
  }

  [-0.25, 0.25].forEach(ax => {
    const arm = new THREE.Mesh(new THREE.SphereGeometry(0.088, 14, 14), mainMat);
    arm.scale.set(0.8, 1.25, 1.0); arm.position.set(ax, 0.48, 0.18); arm.rotation.x = 0.5;
    group.add(arm);
  });
  [-0.17, 0.17].forEach(lx => {
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.115, 18, 18), mainMat);
    f.scale.set(0.95, 0.72, 1.35); f.position.set(lx, 0.16, 0.15); group.add(f);
  });

  // Leher melengkung, kepala, rahang atas-bawah & alis naga
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.19, 0.34, 18), mainMat);
  neck.position.set(0, 0.70, 0.06); neck.rotation.x = 0.18;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.235, 28, 28), mainMat);
  head.scale.set(1.04, 0.92, 1.15); head.position.set(0, 0.94, 0.16); head.castShadow = true;
  const upperJaw = new THREE.Mesh(new THREE.SphereGeometry(0.16, 24, 24), mainMat);
  upperJaw.scale.set(1.05, 0.65, 1.32); upperJaw.position.set(0, 0.90, 0.38);
  const lowerJaw = new THREE.Mesh(new THREE.SphereGeometry(0.12, 20, 18), bellyMat);
  lowerJaw.scale.set(0.95, 0.45, 1.15); lowerJaw.position.set(0, 0.82, 0.35);
  group.add(neck, head, upperJaw, lowerJaw);

  [-0.065, 0.065].forEach(nx => {
    const n = new THREE.Mesh(new THREE.SphereGeometry(0.026, 12, 12), wingMat);
    n.position.set(nx, 0.94, 0.54); group.add(n);
  });
  [-0.125, 0.125].forEach(ex => {
    const brow = new THREE.Mesh(new THREE.SphereGeometry(0.065, 14, 14), mainMat);
    brow.scale.set(1.15, 0.5, 0.9); brow.position.set(ex, 1.05, 0.32); brow.rotation.z = ex < 0 ? -0.25 : 0.25;
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.066, 18, 18), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
    eye.position.set(ex, 0.99, 0.35);
    const pup = new THREE.Mesh(new THREE.SphereGeometry(0.036, 14, 14), new THREE.MeshBasicMaterial({ color: 0x0f172a }));
    pup.scale.set(0.75, 1.15, 1); pup.position.set(ex, 0.99, 0.405);
    const gl = new THREE.Mesh(new THREE.SphereGeometry(0.015, 10, 10), whiteMat);
    gl.position.set(ex + 0.015, 1.01, 0.435);
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.055, isEvolved ? 0.40 : 0.30, 16), hornMat);
    horn.position.set(ex * 1.12, isEvolved ? 1.22 : 1.18, 0.05); horn.rotation.x = -0.5; horn.rotation.z = ex < 0 ? 0.25 : -0.25;
    group.add(brow, eye, pup, gl, horn);
  });

  // Sayap naga melengkung + tulang sayap
  const wingScale = isEvolved ? 1.32 : 1.04;
  const wingL = new THREE.Group(); wingL.position.set(-0.22, 0.58, -0.06); wingL.add(new THREE.Mesh(createDragonWingGeo(true, wingScale), wingMat));
  const wingR = new THREE.Group(); wingR.position.set(0.22, 0.58, -0.06); wingR.add(new THREE.Mesh(createDragonWingGeo(false, wingScale), wingMat));
  group.add(wingL, wingR);

  // Ekor melengkung berujung sekop + duri punggung
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.30, -0.22), new THREE.Vector3(0, 0.23, -0.48), new THREE.Vector3(0, 0.38, -0.68)
  ]);
  const tail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 18, 0.072, 12, false), mainMat);
  const tailTip = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.18, 12), wingMat);
  tailTip.scale.set(1.2, 1, 0.5); tailTip.position.set(0, 0.42, -0.73); tailTip.rotation.x = -Math.PI / 2.8;
  group.add(tail, tailTip);

  [[0, 0.89, -0.07], [0, 0.68, -0.21], [0, 0.46, -0.33]].forEach(([sx, sy, sz]) => {
    const sp = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.14, 10), hornMat);
    sp.position.set(sx, sy, sz); sp.rotation.x = -0.75; group.add(sp);
  });

  if (isEvolved) addEvolutionAura(group, 0xf97316, 1.32, true);
  addDizzyRing(group, 1.50);
  group.userData.wingL = wingL; group.userData.wingR = wingR;
  return group;
}

// -------------------------------------------------------------------------
// 3. GUGU GAGA PINGUIN 3D (PROPORSIONAL CHIBI ANIME + TUDUNG PINGUIN EMPUK)
// -------------------------------------------------------------------------
function createCuteGuguMesh(charData, isEvolved = false) {
  const group = new THREE.Group();
  const suitMat = new THREE.MeshStandardMaterial({ color: charData.hex, roughness: 0.52 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: charData.bellyHex || 0xffffff, roughness: 0.48 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xffe4cf, roughness: 0.36 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.28 });
  const beakMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.25 });
  const accentMat = new THREE.MeshStandardMaterial({ color: charData.accentHex || 0xcbd5e1, metalness: 0.5, roughness: 0.22 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.55, roughness: 0.22 });
  const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const blackMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
  const blushMat = new THREE.MeshBasicMaterial({ color: 0xfda4af });

  addPedestal(group, charData.hex, 0.41);

  // Kaki pinguin kuning-oranye melebar (3 jari halus)
  [-0.145, 0.145].forEach(fx => {
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.115, 18, 18), beakMat);
    foot.scale.set(1.05, 0.42, 1.48); foot.position.set(fx, 0.14, 0.11); group.add(foot);
  });

  // Badan pinguin gemoy + perut putih oval + ekor mungil
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.32, 30, 30), suitMat);
  body.scale.set(0.98, 1.08, 0.92); body.position.set(0, 0.44, 0); body.castShadow = true;
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.245, 24, 24), bellyMat);
  belly.scale.set(0.92, 1.04, 0.54); belly.position.set(0, 0.42, 0.195);
  const tail = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 16), suitMat);
  tail.scale.set(0.85, 0.72, 1.55); tail.position.set(0, 0.28, -0.33);
  group.add(body, belly, tail);

  // Lengan kostum pinguin ceria yang melambai
  const armL = new THREE.Group(); armL.position.set(-0.27, 0.57, 0.04);
  const slL = new THREE.Mesh(new THREE.SphereGeometry(0.125, 20, 20), suitMat);
  slL.scale.set(0.85, 1.38, 0.85); slL.position.set(-0.07, 0.06, 0.04); slL.rotation.z = 0.58; armL.add(slL);
  const armR = new THREE.Group(); armR.position.set(0.27, 0.57, 0.04);
  const slR = new THREE.Mesh(new THREE.SphereGeometry(0.125, 20, 20), suitMat);
  slR.scale.set(0.85, 1.38, 0.85); slR.position.set(0.07, 0.06, 0.04); slR.rotation.z = -0.58; armR.add(slR);
  group.add(armL, armR);

  // Tudung pinguin bulat empuk + bingkai wajah + lapisan bulu putih leher
  const hood = new THREE.Mesh(new THREE.SphereGeometry(0.37, 32, 32), suitMat);
  hood.scale.set(1.06, 1.08, 1.02); hood.position.set(0, 0.96, -0.05); hood.castShadow = true;
  const hoodRim = new THREE.Mesh(new THREE.TorusGeometry(0.258, 0.082, 18, 32), suitMat);
  hoodRim.position.set(0, 0.91, 0.17);
  const face = new THREE.Mesh(new THREE.SphereGeometry(0.255, 28, 28), skinMat);
  face.scale.set(1.02, 0.95, 0.90); face.position.set(0, 0.90, 0.12);
  group.add(hood, hoodRim, face);

  // Mata anime besar + iris gradasi amber-biru + kilau + pipi merona + senyum terbuka
  [-0.095, 0.095].forEach(ex => {
    const lash = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.014, 8, 16, Math.PI), blackMat);
    lash.position.set(ex, 0.905, 0.345);
    const eb = new THREE.Mesh(new THREE.SphereGeometry(0.058, 18, 18), blackMat);
    eb.scale.set(1.0, 1.14, 0.44); eb.position.set(ex, 0.895, 0.34);
    const ig = new THREE.Mesh(new THREE.SphereGeometry(0.036, 14, 14), beakMat);
    ig.scale.set(1.0, 0.72, 0.45); ig.position.set(ex, 0.868, 0.355);
    const gl = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 10), whiteMat);
    gl.position.set(ex + 0.018, 0.92, 0.368);
    const ch = new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 12), blushMat);
    ch.scale.set(1.35, 0.56, 0.36); ch.position.set(ex * 1.54, 0.835, 0.315);
    group.add(lash, eb, ig, gl, ch);
  });
  const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 16), new THREE.MeshBasicMaterial({ color: 0xf43f5e }));
  mouth.scale.set(1.2, 0.85, 0.45); mouth.position.set(0, 0.81, 0.345);
  group.add(mouth);

  // Poni rata melengkung & rambut bob sisi wajah
  [-0.13, -0.065, 0, 0.065, 0.13].forEach((bx, i) => {
    const lock = new THREE.Mesh(new THREE.SphereGeometry(0.062, 16, 16), hairMat);
    lock.scale.set(0.86, 1.38, 0.68);
    lock.position.set(bx, 1.03 - (i === 2 ? 0.01 : 0), 0.32 - Math.abs(bx) * 0.35);
    group.add(lock);
  });
  [-0.205, 0.205].forEach(hx => {
    const sl = new THREE.Mesh(new THREE.SphereGeometry(0.088, 18, 18), hairMat);
    sl.scale.set(0.68, 1.68, 0.85); sl.position.set(hx, 0.88, 0.215); sl.rotation.z = hx < 0 ? 0.18 : -0.18;
    group.add(sl);
  });

  // Mata pinguin & paruh kuning berbentuk segitiga membulat di atas dahi tudung
  [-0.115, 0.115].forEach(px => {
    const ew = new THREE.Mesh(new THREE.SphereGeometry(0.058, 16, 16), whiteMat); ew.scale.set(1, 1, 0.55); ew.position.set(px, 1.24, 0.19);
    const eb = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 12), blackMat); eb.position.set(px, 1.24, 0.22);
    group.add(ew, eb);
  });
  const hoodBeak = new THREE.Mesh(new THREE.SphereGeometry(0.098, 20, 20), beakMat);
  hoodBeak.scale.set(1.28, 0.58, 1.3); hoodBeak.position.set(0, 1.16, 0.275);
  group.add(hoodBeak);

  // Kerah & aksesori unik 5 outfit
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.044, 14, 28), charData.outfit === 'mint' ? accentMat : hairMat);
  collar.rotation.x = Math.PI / 2; collar.position.set(0, 0.685, 0.03);
  group.add(collar);

  if (charData.outfit === 'classic') {
    const clasp = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.024, 12, 20), accentMat);
    clasp.scale.set(0.62, 1.48, 0.8); clasp.position.set(0.045, 0.62, 0.265); clasp.rotation.z = 0.55;
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.13, 12), accentMat);
    pin.position.set(-0.19, 1.02, 0.305); pin.rotation.z = 0.55;
    group.add(clasp, pin);
  } else if (charData.outfit === 'pink') {
    const bL = new THREE.Mesh(new THREE.SphereGeometry(0.07, 14, 14), accentMat); bL.scale.set(1.2, 0.85, 0.6); bL.position.set(-0.072, 0.66, 0.265);
    const bR = bL.clone(); bR.position.x = 0.072;
    const bC = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 12), accentMat); bC.position.set(0, 0.66, 0.28);
    group.add(bL, bR, bC);
  } else if (charData.outfit === 'mint') {
    const scarfTail = new THREE.Mesh(new THREE.SphereGeometry(0.072, 16, 16), accentMat);
    scarfTail.scale.set(0.75, 1.65, 0.45); scarfTail.position.set(0.11, 0.56, 0.255); scarfTail.rotation.z = -0.25;
    group.add(scarfTail);
  } else if (charData.outfit === 'royal') {
    const cb = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.11, 0.13, 18), goldMat); cb.position.set(0, 1.38, -0.02);
    const gem = new THREE.Mesh(new THREE.SphereGeometry(0.048, 14, 14), new THREE.MeshBasicMaterial({ color: 0xef4444 })); gem.position.set(0, 1.45, -0.02);
    group.add(cb, gem);
  } else if (charData.outfit === 'purple') {
    const sc = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), accentMat); sc.position.set(0, 0.64, 0.275);
    group.add(sc);
  }

  if (isEvolved) {
    [-0.24, 0.24].forEach(wx => {
      const w = new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 16), goldMat);
      w.scale.set(1.45, 0.78, 0.25); w.position.set(wx * 1.45, 0.66, -0.28); w.rotation.z = wx < 0 ? 0.35 : -0.35;
      group.add(w);
    });
    addEvolutionAura(group, 0xf472b6, 1.46, charData.outfit !== 'royal');
  }

  // Papan seluncur salju (Snowboard) mulus
  const snowboard = new THREE.Group();
  const boardDeck = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.05, 24), new THREE.MeshStandardMaterial({ color: isEvolved ? 0xfacc15 : 0x38bdf8, roughness: 0.2, metalness: 0.2 }));
  boardDeck.scale.set(0.95, 1, 2.45);
  const boardStripe = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.055, 18), goldMat);
  boardStripe.scale.set(0.8, 1, 2.2);
  snowboard.add(boardDeck, boardStripe);
  snowboard.position.set(0, 0.11, 0); snowboard.visible = false;
  group.add(snowboard);

  addDizzyRing(group, 1.56);
  group.userData.armL = armL; group.userData.armR = armR; group.userData.snowboard = snowboard;
  return group;
}

// -------------------------------------------------------------------------
// 4. 5 KARAKTER POKÉMON 3D MIRIP ASLI + BENTUK EVOLUSI KEREN!
// -------------------------------------------------------------------------
function createLightningTailGeo(scale = 1.0) {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.lineTo(0.08 * scale, 0.16 * scale);
  s.lineTo(0.02 * scale, 0.18 * scale);
  s.lineTo(0.14 * scale, 0.36 * scale);
  s.lineTo(0.05 * scale, 0.38 * scale);
  s.lineTo(0.22 * scale, 0.62 * scale);
  s.lineTo(0.04 * scale, 0.66 * scale);
  s.lineTo(-0.06 * scale, 0.42 * scale);
  s.lineTo(0.02 * scale, 0.40 * scale);
  s.lineTo(-0.07 * scale, 0.22 * scale);
  s.lineTo(-0.01 * scale, 0.20 * scale);
  s.lineTo(-0.05 * scale, 0.02 * scale);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2 });
  geo.rotateY(Math.PI / 2);
  return geo;
}

function createCutePokemonMesh(charData, isEvolved = false) {
  const group = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.5, roughness: 0.22 });
  const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const blackMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.32 });
  const brownMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.45 });

  let mainColor = charData.hex;
  if (charData.id === 'pikachu' && isEvolved) mainColor = 0xf59e0b;      // Raichu oranye keemasan
  if (charData.id === 'charmander' && isEvolved) mainColor = 0xea580c;   // Charizard oranye menyala
  if (charData.id === 'squirtle' && isEvolved) mainColor = 0x1d4ed8;     // Blastoise biru royal
  if (charData.id === 'bulbasaur' && isEvolved) mainColor = 0x14b8a6;    // Venusaur hijau-teal
  if (charData.id === 'eevee' && isEvolved) mainColor = 0xf9a8d4;        // Sylveon / Eevee Cahaya

  const mainMat = new THREE.MeshStandardMaterial({ color: mainColor, roughness: 0.26, metalness: isEvolved ? 0.16 : 0.05 });
  addPedestal(group, mainColor, 0.41);

  if (charData.id === 'pikachu') {
    // PIKACHU / RAICHU
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.31, 28, 28), mainMat);
    body.scale.set(0.95, 1.12, 0.92); body.position.set(0, 0.44, 0); body.castShadow = true;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 28, 28), mainMat);
    head.scale.set(1.06, 0.96, 0.98); head.position.set(0, 0.87, 0.04); head.castShadow = true;
    group.add(body, head);

    if (isEvolved) {
      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.23, 22, 22), creamMat);
      belly.scale.set(0.92, 1.0, 0.55); belly.position.set(0, 0.43, 0.18);
      group.add(belly);
    }

    // Garis coklat punggung Pikachu + tangan mungil + kaki
    [0.36, 0.52].forEach(sy => {
      const stripe = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 14), brownMat);
      stripe.scale.set(1.3, 0.24, 0.45); stripe.position.set(0, sy, -0.24); group.add(stripe);
    });
    [-0.24, 0.24].forEach(ax => {
      const paw = new THREE.Mesh(new THREE.SphereGeometry(0.085, 16, 16), isEvolved ? brownMat : mainMat);
      paw.scale.set(0.85, 1.25, 0.9); paw.position.set(ax, 0.52, 0.17); paw.rotation.x = 0.6; group.add(paw);
    });
    [-0.14, 0.14].forEach(fx => {
      const foot = new THREE.Mesh(new THREE.SphereGeometry(0.095, 16, 16), isEvolved ? brownMat : mainMat);
      foot.scale.set(0.9, 0.55, 1.5); foot.position.set(fx, 0.14, 0.12); group.add(foot);
    });

    // Mata, hidung mungil, senyum, pipi merah/kuning petir
    [-0.11, 0.11].forEach(ex => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.056, 16, 16), blackMat); eye.position.set(ex, 0.90, 0.29);
      const glint = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 10), whiteMat); glint.position.set(ex + 0.018, 0.925, 0.335);
      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.058, 14, 14), new THREE.MeshBasicMaterial({ color: isEvolved ? 0xfef08a : 0xef4444 }));
      cheek.scale.set(1.05, 0.92, 0.5); cheek.position.set(ex * 1.75, 0.81, 0.25);
      group.add(eye, glint, cheek);
    });
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 10), blackMat);
    nose.position.set(0, 0.86, 0.325);
    const smile = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.013, 8, 16, Math.PI), blackMat);
    smile.rotation.z = Math.PI; smile.position.set(0, 0.83, 0.315);
    group.add(nose, smile);

    // Telinga panjang ujung hitam (atau melengkung untuk Raichu)
    [-0.16, 0.16].forEach(ex => {
      const earG = new THREE.Group();
      const earBase = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.075, 0.30, 16), isEvolved ? brownMat : mainMat);
      const earTip = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.16, 16), blackMat);
      earTip.position.y = 0.23;
      earG.add(earBase, earTip);
      earG.position.set(ex, 1.16, 0.02);
      earG.rotation.z = ex < 0 ? (isEvolved ? 0.55 : 0.34) : (isEvolved ? -0.55 : -0.34);
      group.add(earG);
    });

    // Ekor petir zig-zag 3D asli!
    const tailMesh = new THREE.Mesh(createLightningTailGeo(isEvolved ? 1.15 : 0.95), isEvolved ? goldMat : mainMat);
    tailMesh.position.set(-0.02, 0.34, -0.26);
    tailMesh.rotation.x = -0.32;
    group.add(tailMesh);
    if (isEvolved) addEvolutionAura(group, 0x38bdf8, 1.24, false);

  } else if (charData.id === 'charmander') {
    // CHARMANDER / CHARIZARD
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.30, 28, 28), mainMat);
    body.scale.set(0.96, 1.08, 1.02); body.position.set(0, 0.42, 0); body.castShadow = true;
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.23, 22, 22), creamMat);
    belly.scale.set(0.92, 1.02, 0.56); belly.position.set(0, 0.40, 0.19);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.25, 28, 28), mainMat);
    head.scale.set(0.98, 0.96, 1.08); head.position.set(0, 0.87, 0.08); head.castShadow = true;
    const snout = new THREE.Mesh(new THREE.SphereGeometry(0.15, 22, 22), mainMat);
    snout.scale.set(1.05, 0.72, 1.25); snout.position.set(0, 0.82, 0.28);
    group.add(body, belly, head, snout);

    [-0.25, 0.25].forEach(ax => {
      const arm = new THREE.Mesh(new THREE.SphereGeometry(0.082, 14, 14), mainMat);
      arm.scale.set(0.85, 1.25, 0.9); arm.position.set(ax, 0.49, 0.16); arm.rotation.x = 0.5; group.add(arm);
    });
    [-0.15, 0.15].forEach(fx => {
      const foot = new THREE.Mesh(new THREE.SphereGeometry(0.105, 16, 16), mainMat);
      foot.scale.set(0.95, 0.68, 1.38); foot.position.set(fx, 0.15, 0.12); group.add(foot);
    });
    [-0.11, 0.11].forEach(ex => {
      const iris = new THREE.Mesh(new THREE.SphereGeometry(0.056, 16, 16), new THREE.MeshBasicMaterial({ color: 0x0d9488 }));
      iris.position.set(ex, 0.91, 0.29);
      const pup = new THREE.Mesh(new THREE.SphereGeometry(0.036, 14, 14), blackMat); pup.position.set(ex, 0.91, 0.325);
      const gl = new THREE.Mesh(new THREE.SphereGeometry(0.017, 10, 10), whiteMat); gl.position.set(ex + 0.015, 0.93, 0.348);
      group.add(iris, pup, gl);
    });

    // Ekor reptil melengkung + api 3 lapis menyala
    const tailCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(0,0.28,-0.22), new THREE.Vector3(0,0.30,-0.48), new THREE.Vector3(0,0.52,-0.62)]);
    const tail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 16, 0.072, 12, false), mainMat);
    const fOut = new THREE.Mesh(new THREE.SphereGeometry(isEvolved ? 0.16 : 0.11, 14, 14), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    fOut.scale.set(0.85, 1.5, 0.85); fOut.position.set(0, 0.64, -0.64);
    const fMid = new THREE.Mesh(new THREE.SphereGeometry(isEvolved ? 0.11 : 0.075, 12, 12), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
    fMid.scale.set(0.8, 1.35, 0.8); fMid.position.set(0, 0.61, -0.64);
    group.add(tail, fOut, fMid);

    if (isEvolved) {
      const wingMat = new THREE.MeshStandardMaterial({ color: 0x0d9488, roughness: 0.28, side: THREE.DoubleSide });
      const wingL = new THREE.Group(); wingL.position.set(-0.22, 0.60, -0.10); wingL.add(new THREE.Mesh(createDragonWingGeo(true, 1.32), wingMat));
      const wingR = new THREE.Group(); wingR.position.set(0.22, 0.60, -0.10); wingR.add(new THREE.Mesh(createDragonWingGeo(false, 1.32), wingMat));
      [-0.12, 0.12].forEach(hx => {
        const h = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.30, 14), mainMat);
        h.position.set(hx, 1.15, -0.04); h.rotation.x = -0.65; group.add(h);
      });
      group.add(wingL, wingR);
      group.userData.wingL = wingL; group.userData.wingR = wingR;
      addEvolutionAura(group, 0xf97316, 1.30, false);
    }

  } else if (charData.id === 'squirtle') {
    // SQUIRTLE / BLASTOISE
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.29, 26, 26), mainMat);
    body.scale.set(0.98, 1.05, 0.94); body.position.set(0, 0.43, 0.02); body.castShadow = true;
    const plastron = new THREE.Mesh(new THREE.SphereGeometry(0.24, 22, 22), creamMat);
    plastron.scale.set(0.95, 1.0, 0.52); plastron.position.set(0, 0.42, 0.21);
    const shellRim = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.045, 14, 28), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 }));
    shellRim.position.set(0, 0.45, -0.06);
    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.32, 26, 26), new THREE.MeshStandardMaterial({ color: isEvolved ? 0x7c2d12 : 0xb45309, roughness: 0.38 }));
    shell.scale.set(0.96, 1.06, 0.72); shell.position.set(0, 0.45, -0.15); shell.castShadow = true;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 28, 28), mainMat);
    head.scale.set(1.02, 0.96, 1.06); head.position.set(0, 0.87, 0.08); head.castShadow = true;
    const snout = new THREE.Mesh(new THREE.SphereGeometry(0.14, 20, 20), mainMat);
    snout.scale.set(1.1, 0.65, 1.0); snout.position.set(0, 0.81, 0.28);
    const tail = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.058, 14, 22), mainMat);
    tail.position.set(0, 0.30, -0.40); tail.rotation.y = Math.PI / 2;
    group.add(body, plastron, shellRim, shell, head, snout, tail);

    [-0.26, 0.26].forEach(ax => {
      const arm = new THREE.Mesh(new THREE.SphereGeometry(0.088, 14, 14), mainMat);
      arm.scale.set(0.9, 1.2, 0.95); arm.position.set(ax, 0.49, 0.16); arm.rotation.x = 0.5; group.add(arm);
    });
    [-0.15, 0.15].forEach(fx => {
      const foot = new THREE.Mesh(new THREE.SphereGeometry(0.105, 16, 16), mainMat);
      foot.scale.set(1.0, 0.68, 1.32); foot.position.set(fx, 0.15, 0.12); group.add(foot);
    });
    [-0.11, 0.11].forEach(ex => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.056, 16, 16), brownMat); eye.position.set(ex, 0.90, 0.30);
      const pup = new THREE.Mesh(new THREE.SphereGeometry(0.036, 14, 14), blackMat); pup.position.set(ex, 0.90, 0.335);
      const gl = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 10), whiteMat); gl.position.set(ex + 0.015, 0.92, 0.355);
      group.add(eye, pup, gl);
    });

    if (isEvolved) {
      const cannonMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.72, roughness: 0.18 });
      [-0.22, 0.22].forEach(cx => {
        const can = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.088, 0.48, 18), cannonMat);
        can.rotation.x = Math.PI / 3.2; can.position.set(cx, 0.80, -0.08);
        const rimC = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.016, 10, 18), cannonMat);
        rimC.rotation.x = Math.PI / 3.2; rimC.position.set(cx, 0.93, 0.13);
        const tip = new THREE.Mesh(new THREE.SphereGeometry(0.058, 12, 12), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
        tip.position.set(cx, 0.92, 0.12);
        group.add(can, rimC, tip);
      });
      addEvolutionAura(group, 0x38bdf8, 1.24, false);
    }

  } else if (charData.id === 'bulbasaur') {
    // BULBASAUR / VENUSAUR (Bentuk 4 kaki gemoy + kuncup/bunga raksasa!)
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.33, 28, 28), mainMat);
    body.scale.set(1.12, 0.78, 1.25); body.position.set(0, 0.36, -0.02); body.castShadow = true;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.25, 28, 28), mainMat);
    head.scale.set(1.15, 0.86, 1.02); head.position.set(0, 0.56, 0.30); head.castShadow = true;
    group.add(body, head);

    // 4 kaki kokoh
    [[-0.22, 0.24], [0.22, 0.24], [-0.22, -0.24], [0.22, -0.24]].forEach(([fx, fz]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.26, 16), mainMat);
      leg.position.set(fx, 0.20, fz); group.add(leg);
    });

    // Telinga kecil + mata merah khas Bulbasaur + senyum lebar
    [-0.16, 0.16].forEach(ex => {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.14, 12), mainMat);
      ear.position.set(ex, 0.76, 0.26); ear.rotation.z = ex < 0 ? 0.35 : -0.35;
      const eyeW = new THREE.Mesh(new THREE.SphereGeometry(0.056, 14, 14), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
      eyeW.position.set(ex * 0.82, 0.60, 0.50);
      const gl = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 10), whiteMat);
      gl.position.set(ex * 0.82 + 0.015, 0.62, 0.545);
      group.add(ear, eyeW, gl);
    });

    const leafMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.38 });
    if (!isEvolved) {
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 24, 24), leafMat);
      bulb.scale.set(1.02, 1.05, 1.08); bulb.position.set(0, 0.68, -0.14); bulb.castShadow = true;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.22, 16), leafMat);
      tip.position.set(0, 0.96, -0.14);
      group.add(bulb, tip);
    } else {
      // VENUSAUR: Batang palem + 4 daun hijau lebar + bunga rafflesia merah mekar!
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.34, 16), brownMat);
      trunk.position.set(0, 0.72, -0.12);
      group.add(trunk);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.4;
        const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 14), leafMat);
        leaf.scale.set(1.4, 0.18, 0.7);
        leaf.position.set(Math.cos(a) * 0.28, 0.68, -0.12 + Math.sin(a) * 0.28);
        leaf.rotation.y = -a; group.add(leaf);
      }
      const petalMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.28 });
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const petal = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 16), petalMat);
        petal.scale.set(1.25, 0.32, 0.88);
        petal.position.set(Math.cos(a) * 0.24, 0.92, -0.12 + Math.sin(a) * 0.24);
        group.add(petal);
      }
      const centerFlower = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 16), goldMat);
      centerFlower.position.set(0, 0.96, -0.12);
      group.add(centerFlower);
      addEvolutionAura(group, 0x4ade80, 1.24, false);
    }

  } else {
    // EEVEE / EEVEE CAHAYA (SYLVEON)
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.28, 26, 26), mainMat);
    body.scale.set(0.95, 1.04, 1.08); body.position.set(0, 0.40, 0); body.castShadow = true;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 28, 28), mainMat);
    head.scale.set(1.04, 0.96, 1.02); head.position.set(0, 0.84, 0.06); head.castShadow = true;
    group.add(body, head);

    // Surai bulu leher lembut (5 bola fluffy mengelilingi leher)
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 16), creamMat);
      tuft.position.set(Math.cos(a) * 0.20, 0.61, 0.04 + Math.sin(a) * 0.18);
      group.add(tuft);
    }

    [-0.14, 0.14].forEach(fx => {
      const foot = new THREE.Mesh(new THREE.SphereGeometry(0.095, 16, 16), mainMat);
      foot.scale.set(0.9, 0.65, 1.35); foot.position.set(fx, 0.14, 0.11); group.add(foot);
    });
    [-0.105, 0.105].forEach(ex => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.056, 16, 16), isEvolved ? new THREE.MeshBasicMaterial({ color: 0x0284c7 }) : brownMat);
      eye.position.set(ex, 0.87, 0.30);
      const pup = new THREE.Mesh(new THREE.SphereGeometry(0.036, 14, 14), blackMat); pup.position.set(ex, 0.87, 0.33);
      const gl = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 10), whiteMat); gl.position.set(ex + 0.015, 0.895, 0.35);
      group.add(eye, pup, gl);
    });

    // Telinga rubah panjang + bagian dalam gelap
    [-0.17, 0.17].forEach(ex => {
      const earG = new THREE.Group();
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.095, 16, 16), mainMat);
      ear.scale.set(0.65, 2.25, 0.42);
      const inner = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 14), isEvolved ? new THREE.MeshStandardMaterial({ color: 0x38bdf8 }) : brownMat);
      inner.scale.set(0.55, 1.85, 0.35); inner.position.z = 0.025;
      earG.add(ear, inner); earG.position.set(ex, 1.16, 0.02); earG.rotation.z = ex < 0 ? 0.42 : -0.42;
      group.add(earG);
    });

    const tail = new THREE.Mesh(new THREE.SphereGeometry(0.18, 18, 18), mainMat);
    tail.scale.set(0.85, 1.45, 1.0); tail.position.set(0, 0.44, -0.34); tail.rotation.x = -0.35;
    const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.125, 14, 14), creamMat);
    tailTip.position.set(0, 0.60, -0.44);
    group.add(tail, tailTip);

    if (isEvolved) {
      const bowMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.25 });
      const bow = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.032, 10, 18), bowMat);
      bow.position.set(0, 0.64, 0.26);
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.03, 10, 24), goldMat);
      halo.rotation.x = Math.PI / 2; halo.position.set(0, 1.34, 0.05);
      group.add(bow, halo);
      addEvolutionAura(group, 0xfacc15, 1.28, false);
    }
  }

  addDizzyRing(group, 1.50);
  return group;
}

// -------------------------------------------------------------------------
// 5. 5 HEWAN CHIBI 3D HALUS (KIKO, BOBI, LULU, DODO, PIPO)
// -------------------------------------------------------------------------
function createCuteCharacterMesh(charData, isEvolved = false) {
  if (charData.isCar) return createCuteCarMesh(charData, isEvolved);
  if (charData.isDragon) return createCuteDragonMesh(charData, isEvolved);
  if (charData.isGugu) return createCuteGuguMesh(charData, isEvolved);
  if (charData.isPokemon) return createCutePokemonMesh(charData, isEvolved);

  const group = new THREE.Group();
  const mainMat = new THREE.MeshStandardMaterial({ color: charData.hex, roughness: 0.26 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.32 });
  const pinkMat = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.3 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.28 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.45, roughness: 0.22 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.10 });
  const cheekMat = new THREE.MeshBasicMaterial({ color: 0xfda4af });

  addPedestal(group, charData.hex, 0.39);

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.29, 26, 26), mainMat);
  body.scale.set(1.0, 0.98, 0.94); body.position.y = 0.38; body.castShadow = true;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 30, 30), mainMat);
  head.position.y = 0.82; head.castShadow = true;
  group.add(body, head);

  [-0.24, 0.24].forEach(ax => {
    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 14), mainMat);
    paw.scale.set(0.85, 1.2, 0.9); paw.position.set(ax, 0.44, 0.14); paw.rotation.x = 0.45; group.add(paw);
  });
  [-0.14, 0.14].forEach(fx => {
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 14), mainMat);
    foot.scale.set(0.95, 0.65, 1.3); foot.position.set(fx, 0.14, 0.10); group.add(foot);
  });

  [-0.12, 0.12].forEach(ex => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.058, 16, 16), eyeMat); eye.position.set(ex, 0.85, 0.28);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 10), whiteMat); glint.position.set(ex + 0.018, 0.875, 0.325);
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 12), cheekMat); cheek.scale.set(1.25, 0.62, 0.42); cheek.position.set(ex * 1.55, 0.76, 0.26);
    group.add(eye, glint, cheek);
  });

  if (charData.id === 'kiko') {
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.21, 18, 18), creamMat); belly.scale.set(0.95, 0.9, 0.55); belly.position.set(0, 0.37, 0.17);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), pinkMat); nose.position.set(0, 0.79, 0.32);
    const tail = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.042, 10, 18, Math.PI * 1.1), mainMat); tail.position.set(0, 0.40, -0.28); tail.rotation.y = Math.PI / 2;
    group.add(belly, nose, tail);
    [-0.19, 0.19].forEach(ex => {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.23, 16), mainMat); ear.position.set(ex, 1.12, 0.02); ear.rotation.z = ex < 0 ? 0.28 : -0.28; group.add(ear);
    });
  } else if (charData.id === 'bobi') {
    const snout = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 16), creamMat); snout.scale.set(1.2, 0.88, 0.75); snout.position.set(0, 0.77, 0.28);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.038, 12, 12), eyeMat); nose.position.set(0, 0.80, 0.36);
    const bowL = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 12), redMat); bowL.scale.set(1.2, 0.8, 0.6); bowL.position.set(-0.06, 0.55, 0.26);
    const bowR = bowL.clone(); bowR.position.x = 0.06;
    group.add(snout, nose, bowL, bowR);
    [-0.24, 0.24].forEach(ex => {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 16), mainMat); ear.position.set(ex, 1.09, 0);
      const inner = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 12), creamMat); inner.position.set(ex, 1.09, 0.06);
      group.add(ear, inner);
    });
  } else if (charData.id === 'lulu') {
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), pinkMat); nose.position.set(0, 0.79, 0.32);
    const tail = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 14), whiteMat); tail.position.set(0, 0.34, -0.29);
    group.add(nose, tail);
    [-0.12, 0.12].forEach(ex => {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.088, 18, 18), mainMat); ear.scale.set(0.75, 2.55, 0.65); ear.position.set(ex, 1.26, 0); ear.rotation.z = ex < 0 ? 0.14 : -0.14;
      const inn = new THREE.Mesh(new THREE.SphereGeometry(0.052, 14, 14), pinkMat); inn.scale.set(0.65, 2.0, 0.45); inn.position.set(ex, 1.24, 0.038); inn.rotation.z = ex < 0 ? 0.14 : -0.14;
      group.add(ear, inn);
    });
  } else if (charData.id === 'dodo') {
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.21, 18, 18), creamMat); belly.scale.set(0.95, 0.9, 0.55); belly.position.set(0, 0.37, 0.17);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.38, 14), mainMat); tail.position.set(0, 0.32, -0.35); tail.rotation.x = -Math.PI / 2.3;
    group.add(belly, tail);
    [[0,1.14,-0.05],[0,1.03,-0.22],[0,0.85,-0.32],[0,0.58,-0.28]].forEach(([sx,sy,sz]) => {
      const sp = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 12), goldMat); sp.scale.set(0.7, 1.1, 1.1); sp.position.set(sx, sy, sz); group.add(sp);
    });
  } else if (charData.id === 'pipo') {
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.23, 18, 18), whiteMat); belly.scale.set(0.92, 0.95, 0.55); belly.position.set(0, 0.38, 0.16);
    const mask = new THREE.Mesh(new THREE.SphereGeometry(0.26, 18, 18), whiteMat); mask.scale.set(0.92, 0.85, 0.5); mask.position.set(0, 0.80, 0.16);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.16, 12), goldMat); beak.rotation.x = Math.PI / 2; beak.position.set(0, 0.78, 0.35);
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.055, 12, 24), redMat); scarf.rotation.x = Math.PI / 2; scarf.position.y = 0.56;
    group.add(belly, mask, beak, scarf);
  }

  if (isEvolved) addEvolutionAura(group, 0xfacc15, 1.24, true);
  addDizzyRing(group, 1.48);
  return group;
}

// =========================================================================
// PARTIKEL 3D (BINTANG, SEMBURAN API, JEJAK NOS/SALJU/ELEMEN, KONFETI)
// =========================================================================
function spawnBurstParticles(position, mode = 'ladder', count = 24) {
  const colors = mode === 'ladder' ? [0xfacc15,0xf97316,0x38bdf8,0x4ade80,0xf472b6] : [0xffffff,0xfde047,0xc084fc,0xe2e8f0];
  for (let i = 0; i < count; i++) {
    const geo = mode === 'ladder' ? new THREE.OctahedronGeometry(0.14, 0) : new THREE.SphereGeometry(0.10, 8, 8);
    const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: colors[i % colors.length], transparent: true, opacity: 1 }));
    mesh.position.copy(position); mesh.position.y += 0.65;
    const a = Math.random() * Math.PI * 2, sp = 1.6 + Math.random() * 2.6;
    mesh.userData = { vel: new THREE.Vector3(Math.cos(a)*sp, 2.5 + Math.random()*2.5, Math.sin(a)*sp), life: 1.0, decay: 0.75 + Math.random()*0.45 };
    scene.add(mesh); particles.push(mesh);
  }
}

function spawnFireBreath(origin, direction, scale = 1.0, count = 4) {
  if (fireParticles.length > 220) return;
  const dirNorm = direction.clone().normalize();
  for (let i = 0; i < count; i++) {
    const size = (0.14 + Math.random() * 0.12) * scale;
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(size, 7, 7), new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.95 }));
    mesh.position.copy(origin);
    const spread = 0.24 * scale, speed = (4.2 + Math.random() * 3.2) * scale;
    const vel = dirNorm.clone().multiplyScalar(speed);
    vel.x += (Math.random()-0.5)*spread*speed; vel.y += (Math.random()-0.2)*spread*speed*0.7; vel.z += (Math.random()-0.5)*spread*speed;
    mesh.userData = { vel, age: 0, maxAge: 0.38 + Math.random() * 0.24 };
    scene.add(mesh); fireParticles.push(mesh);
  }
}

function spawnMoveTrail(origin, backwardDir, type) {
  if (particles.length > 180) return;
  const dir = backwardDir.clone().normalize();
  const palettes = {
    nos: [0x38bdf8, 0x0ea5e9, 0xbae6fd, 0xffffff],
    snow: [0xffffff, 0xe0f2fe, 0xbae6fd],
    electric: [0xfef08a, 0xfacc15, 0x38bdf8],
    fire: [0xfef08a, 0xf97316, 0xef4444],
    water: [0x38bdf8, 0x0ea5e9, 0xe0f2fe],
    grass: [0x4ade80, 0x22c55e, 0xfef08a],
    star: [0xfacc15, 0xf472b6, 0xffffff]
  };
  const colors = palettes[type] || palettes.star;
  const count = type === 'nos' ? 3 : 2;
  for (let i = 0; i < count; i++) {
    const geo = (type === 'nos' || type === 'electric' || type === 'star')
      ? new THREE.OctahedronGeometry(0.11 + Math.random() * 0.05, 0)
      : new THREE.SphereGeometry(0.08 + Math.random() * 0.05, 6, 6);
    const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: colors[Math.floor(Math.random() * colors.length)], transparent: true, opacity: 0.95 }));
    mesh.position.copy(origin);
    mesh.position.x += (Math.random()-0.5)*0.24; mesh.position.z += (Math.random()-0.5)*0.24;
    const speed = type === 'nos' ? (3.6 + Math.random()*2.2) : (1.5 + Math.random()*1.4);
    const vel = dir.clone().multiplyScalar(speed);
    vel.x += (Math.random()-0.5)*1.2; vel.y = type === 'nos' ? (0.4 + Math.random()*0.5) : (1.5 + Math.random()*1.2); vel.z += (Math.random()-0.5)*1.2;
    mesh.userData = { vel, life: 1.0, decay: type === 'nos' ? 2.6 : 1.8 };
    scene.add(mesh); particles.push(mesh);
  }
}

function spawnWinConfetti() {
  const colors = [0xef4444, 0xf59e0b, 0x10b981, 0x3b82f6, 0xa855f7, 0xec4899];
  for (let i = 0; i < 95; i++) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.16), new THREE.MeshBasicMaterial({ color: colors[i % colors.length] }));
    mesh.position.set((Math.random()-0.5)*16, 8 + Math.random()*10, (Math.random()-0.5)*16);
    mesh.userData = { fallSpeed: 1.8 + Math.random()*2.2, rotSpeed: new THREE.Vector3(Math.random()*5, Math.random()*5, Math.random()*5) };
    scene.add(mesh); confettiPieces.push(mesh);
  }
}

function clearConfetti() {
  confettiPieces.forEach(c => scene.remove(c));
  confettiPieces = [];
}
