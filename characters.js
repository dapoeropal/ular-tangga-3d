// =========================================================================
// 25 KARAKTER 3D MULUS (MOBIL, NAGA, GUGU GAGA, POKÉMON, HEWAN) & PARTIKEL
// =========================================================================
function addDizzyRing(group, yPos = 1.44) {
  const dizzyRing = new THREE.Group();
  dizzyRing.position.y = yPos; dizzyRing.visible = false;
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const star = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.085, 0),
      new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xfacc15 : 0xf472b6 })
    );
    star.position.set(Math.cos(a) * 0.34, 0, Math.sin(a) * 0.34);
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
  ring1.rotation.x = Math.PI / 2; ring1.position.y = 0.14;
  aura.add(ring1);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const orb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.075, 0),
      new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xfef08a : colorHex })
    );
    orb.position.set(Math.cos(a) * 0.56, 0.25 + (i % 2) * 0.14, Math.sin(a) * 0.56);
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

function createSmoothCarBodyGeo(isTruck) {
  const s = new THREE.Shape();
  if (isTruck) {
    s.moveTo(-0.42, 0.0); s.lineTo(0.40, 0.0);
    s.quadraticCurveTo(0.47, 0.0, 0.47, 0.11); s.quadraticCurveTo(0.47, 0.24, 0.34, 0.25);
    s.lineTo(0.28, 0.26); s.quadraticCurveTo(0.24, 0.50, 0.12, 0.52); s.lineTo(-0.08, 0.52);
    s.quadraticCurveTo(-0.17, 0.52, -0.18, 0.23); s.lineTo(-0.40, 0.23);
    s.quadraticCurveTo(-0.47, 0.23, -0.47, 0.10); s.quadraticCurveTo(-0.47, 0.0, -0.42, 0.0);
  } else {
    s.moveTo(-0.44, 0.0); s.lineTo(0.44, 0.0);
    s.quadraticCurveTo(0.51, 0.02, 0.49, 0.13); s.quadraticCurveTo(0.46, 0.24, 0.24, 0.26);
    s.quadraticCurveTo(0.14, 0.44, -0.02, 0.45); s.lineTo(-0.18, 0.45);
    s.quadraticCurveTo(-0.34, 0.44, -0.42, 0.25); s.quadraticCurveTo(-0.50, 0.22, -0.49, 0.10);
    s.quadraticCurveTo(-0.49, 0.0, -0.44, 0.0);
  }
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.44, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.06, bevelSegments: 6, curveSegments: 16 });
  geo.center(); geo.rotateY(-Math.PI / 2); return geo;
}

function createCuteCarMesh(charData, isEvolved = false) {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: charData.hex, roughness: 0.18, metalness: isEvolved ? 0.35 : 0.18 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.22 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55 });
  const silverMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.55, roughness: 0.2 });
  const yellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.2 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.55, roughness: 0.2 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.22 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.08 });
  const isTruck = charData.id === 'trukto', isPolice = charData.id === 'siren';

  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.50, 0.08, 32), new THREE.MeshStandardMaterial({ color: charData.hex, roughness: 0.3 }));
  pedestal.position.y = 0.04; pedestal.receiveShadow = true;
  const rimGold = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.025, 12, 32), goldMat);
  rimGold.rotation.x = Math.PI / 2; rimGold.position.y = 0.075;
  group.add(pedestal, rimGold);

  const carBody = new THREE.Mesh(createSmoothCarBodyGeo(isTruck), bodyMat);
  carBody.position.set(0, isTruck ? 0.44 : 0.40, 0); carBody.castShadow = true; group.add(carBody);

  if (isPolice) {
    const door = new THREE.Mesh(new THREE.SphereGeometry(0.32, 24, 18), whiteMat);
    door.scale.set(1.0, 0.65, 0.85); door.position.set(0, 0.43, -0.02); group.add(door);
  }

  const ws = new THREE.Mesh(new THREE.SphereGeometry(0.24, 24, 18), whiteMat);
  ws.scale.set(1.06, 0.52, 0.48); ws.position.set(0, isTruck ? 0.55 : 0.50, isTruck ? 0.26 : 0.18); ws.rotation.x = isTruck ? -0.18 : -0.42;
  group.add(ws);

  [-0.105, 0.105].forEach(ex => {
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.056, 16, 16), eyeMat); p.scale.set(1, 1.05, 0.45); p.position.set(ex, isTruck ? 0.55 : 0.51, isTruck ? 0.36 : 0.27);
    const g = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 10), whiteMat); g.position.set(ex + 0.02, isTruck ? 0.57 : 0.53, isTruck ? 0.385 : 0.295);
    group.add(p, g);
  });

  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.022, 10, 20, Math.PI), whiteMat);
  smile.rotation.z = Math.PI; smile.position.set(0, 0.25, 0.52); group.add(smile);

  [-0.20, 0.20].forEach(lx => {
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.068, 16, 16), yellowMat); hl.scale.set(1, 0.82, 0.55); hl.position.set(lx, 0.31, 0.49);
    const tl = new THREE.Mesh(new THREE.SphereGeometry(0.062, 14, 14), redMat); tl.scale.set(1.2, 0.72, 0.45); tl.position.set(lx, 0.32, -0.49);
    group.add(hl, tl);
  });

  const rimMat = isEvolved ? goldMat : (charData.id === 'kilat' ? redMat : (charData.id === 'kuning' ? yellowMat : silverMat));
  [[-0.31,0.28],[0.31,0.28],[-0.31,-0.28],[0.31,-0.28]].forEach(([wx, wz]) => {
    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.048, 14, 24), darkMat);
    tire.rotation.y = Math.PI / 2; tire.position.set(wx, 0.20, wz); tire.castShadow = true;
    const hub = new THREE.Mesh(new THREE.SphereGeometry(0.082, 16, 16), rimMat);
    hub.scale.set(0.45, 1, 1); hub.position.set(wx, 0.20, wz); group.add(tire, hub);
  });

  if (charData.id === 'kilat' || isEvolved) {
    const spMat = isEvolved ? goldMat : redMat;
    const spWing = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.64, 16), spMat);
    spWing.rotation.z = Math.PI / 2; spWing.scale.set(1, 1, 1.8); spWing.position.set(0, 0.62, -0.42);
    [-0.22, 0.22].forEach(sx => {
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.20, 10), spMat);
      st.position.set(sx, 0.50, -0.40); group.add(st);
    });
    group.add(spWing);
  }
  if (charData.id === 'trukto') {
    const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.44, 14), darkMat); boom.position.set(0, 0.54, -0.28); boom.rotation.x = -0.58;
    const hook = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.022, 10, 18, Math.PI * 1.4), yellowMat); hook.position.set(0, 0.64, -0.45);
    group.add(boom, hook);
  } else if (charData.id === 'siren') {
    const lR = new THREE.Mesh(new THREE.SphereGeometry(0.068, 14, 14), new THREE.MeshBasicMaterial({ color: 0xef4444 })); lR.position.set(-0.08, 0.67, -0.05);
    const lB = new THREE.Mesh(new THREE.SphereGeometry(0.068, 14, 14), new THREE.MeshBasicMaterial({ color: 0x3b82f6 })); lB.position.set(0.08, 0.67, -0.05);
    group.add(lR, lB);
  }

  if (isEvolved) {
    [-0.16, 0.16].forEach(tx => {
      const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.085, 0.28, 14), goldMat);
      jet.rotation.x = Math.PI / 2; jet.position.set(tx, 0.34, -0.54);
      const glow = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
      glow.position.set(tx, 0.34, -0.68);
      group.add(jet, glow);
    });
    addEvolutionAura(group, 0x38bdf8, 0.80, true);
  }

  addDizzyRing(group, 1.06);
  return group;
}

function createDragonWingGeo(isLeft, scale = 1.0) {
  const s = new THREE.Shape(), d = isLeft ? -1 : 1;
  s.moveTo(0, 0.05 * scale);
  s.quadraticCurveTo(d * 0.25 * scale, 0.26 * scale, d * 0.62 * scale, 0.16 * scale);
  s.quadraticCurveTo(d * 0.48 * scale, -0.02 * scale, d * 0.44 * scale, -0.18 * scale);
  s.quadraticCurveTo(d * 0.32 * scale, -0.06 * scale, d * 0.22 * scale, -0.20 * scale);
  s.quadraticCurveTo(d * 0.12 * scale, -0.08 * scale, 0, -0.16 * scale);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.028, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.014, bevelSegments: 4, curveSegments: 14 });
  geo.rotateX(Math.PI / 2); return geo;
}

function createCuteDragonMesh(charData, isEvolved = false) {
  const group = new THREE.Group();
  const mainMat = new THREE.MeshStandardMaterial({ color: charData.hex, roughness: 0.25, metalness: isEvolved ? 0.32 : 0.12 });
  const wingMat = new THREE.MeshStandardMaterial({ color: isEvolved ? 0xfacc15 : (charData.wingHex || 0xf97316), roughness: 0.28, side: THREE.DoubleSide });
  const bellyMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.32 });
  const hornMat = new THREE.MeshStandardMaterial({ color: isEvolved ? 0xfacc15 : 0xfef3c7, metalness: isEvolved ? 0.5 : 0, roughness: 0.22 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.5, roughness: 0.2 });
  const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.40, 0.45, 0.10, 32), new THREE.MeshStandardMaterial({ color: charData.hex, roughness: 0.3 }));
  pedestal.position.y = 0.05; pedestal.receiveShadow = true;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.028, 12, 32), goldMat); rim.rotation.x = Math.PI / 2; rim.position.y = 0.095;
  group.add(pedestal, rim);

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.31, 28, 28), mainMat); body.scale.set(0.96, 1.08, 1.12); body.position.set(0, 0.42, -0.02); body.castShadow = true;
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.23, 24, 24), bellyMat); belly.scale.set(0.92, 0.96, 0.65); belly.position.set(0, 0.40, 0.19);
  const neck = new THREE.Mesh(new THREE.SphereGeometry(0.19, 20, 20), mainMat); neck.scale.set(0.85, 1.15, 0.9); neck.position.set(0, 0.69, 0.06);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 28, 28), mainMat); head.scale.set(1.02, 0.94, 1.12); head.position.set(0, 0.93, 0.16); head.castShadow = true;
  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.16, 24, 24), mainMat); snout.scale.set(1.05, 0.74, 1.25); snout.position.set(0, 0.87, 0.37); snout.castShadow = true;
  group.add(body, belly, neck, head, snout);

  [-0.17, 0.17].forEach(lx => {
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.115, 18, 18), mainMat); f.scale.set(0.95, 0.72, 1.32); f.position.set(lx, 0.16, 0.15); group.add(f);
  });
  [-0.065, 0.065].forEach(nx => {
    const n = new THREE.Mesh(new THREE.SphereGeometry(0.026, 12, 12), wingMat); n.position.set(nx, 0.91, 0.53); group.add(n);
  });
  [-0.12, 0.12].forEach(ex => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.068, 18, 18), new THREE.MeshBasicMaterial({ color: 0xfef08a })); eye.position.set(ex, 0.99, 0.35);
    const pup = new THREE.Mesh(new THREE.SphereGeometry(0.038, 14, 14), new THREE.MeshBasicMaterial({ color: 0x0f172a })); pup.position.set(ex, 0.99, 0.405);
    const gl = new THREE.Mesh(new THREE.SphereGeometry(0.015, 10, 10), whiteMat); gl.position.set(ex + 0.015, 1.01, 0.435);
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.056, isEvolved ? 0.38 : 0.28, 16), hornMat);
    horn.position.set(ex * 1.1, isEvolved ? 1.21 : 1.17, 0.06); horn.rotation.x = -0.45; horn.rotation.z = ex < 0 ? 0.25 : -0.25;
    group.add(eye, pup, gl, horn);
  });

  const wingScale = isEvolved ? 1.32 : 1.0;
  const wingL = new THREE.Group(); wingL.position.set(-0.22, 0.58, -0.06); wingL.add(new THREE.Mesh(createDragonWingGeo(true, wingScale), wingMat));
  const wingR = new THREE.Group(); wingR.position.set(0.22, 0.58, -0.06); wingR.add(new THREE.Mesh(createDragonWingGeo(false, wingScale), wingMat));
  group.add(wingL, wingR);

  const tailCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(0,0.30,-0.22), new THREE.Vector3(0,0.24,-0.46), new THREE.Vector3(0,0.36,-0.66)]);
  const tail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 16, 0.075, 12, false), mainMat);
  const tailTip = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.16, 12), wingMat); tailTip.position.set(0, 0.40, -0.71); tailTip.rotation.x = -Math.PI / 2.8;
  group.add(tail, tailTip);

  if (isEvolved) addEvolutionAura(group, 0xf97316, 1.30, true);
  addDizzyRing(group, 1.48);
  group.userData.wingL = wingL; group.userData.wingR = wingR;
  return group;
}

function createCuteGuguMesh(charData, isEvolved = false) {
  const group = new THREE.Group();
  const suitMat = new THREE.MeshStandardMaterial({ color: charData.hex, roughness: 0.45 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: charData.bellyHex || 0xffffff, roughness: 0.42 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xffe2cc, roughness: 0.35 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.28 });
  const beakMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.25 });
  const accentMat = new THREE.MeshStandardMaterial({ color: charData.accentHex || 0xcbd5e1, metalness: 0.45, roughness: 0.22 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.5, roughness: 0.22 });
  const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const blackMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
  const blushMat = new THREE.MeshBasicMaterial({ color: 0xfda4af });

  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.40, 0.45, 0.10, 32), new THREE.MeshStandardMaterial({ color: charData.hex, roughness: 0.35 }));
  pedestal.position.y = 0.05; pedestal.receiveShadow = true;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.028, 12, 32), goldMat); rim.rotation.x = Math.PI / 2; rim.position.y = 0.095;
  group.add(pedestal, rim);

  [-0.14, 0.14].forEach(fx => {
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.11, 18, 18), beakMat); foot.scale.set(1.0, 0.45, 1.45); foot.position.set(fx, 0.15, 0.10); group.add(foot);
  });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.32, 28, 28), suitMat); body.scale.set(0.98, 1.08, 0.92); body.position.set(0, 0.44, 0); body.castShadow = true;
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.24, 24, 24), bellyMat); belly.scale.set(0.92, 1.04, 0.55); belly.position.set(0, 0.42, 0.19);
  const tail = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 16), suitMat); tail.scale.set(0.85, 0.75, 1.5); tail.position.set(0, 0.28, -0.32);
  group.add(body, belly, tail);

  const armL = new THREE.Group(); armL.position.set(-0.27, 0.56, 0.04);
  const slL = new THREE.Mesh(new THREE.SphereGeometry(0.125, 20, 20), suitMat); slL.scale.set(0.85, 1.35, 0.85); slL.position.set(-0.07, 0.06, 0.04); slL.rotation.z = 0.55; armL.add(slL);
  const armR = new THREE.Group(); armR.position.set(0.27, 0.56, 0.04);
  const slR = new THREE.Mesh(new THREE.SphereGeometry(0.125, 20, 20), suitMat); slR.scale.set(0.85, 1.35, 0.85); slR.position.set(0.07, 0.06, 0.04); slR.rotation.z = -0.55; armR.add(slR);
  group.add(armL, armR);

  const hood = new THREE.Mesh(new THREE.SphereGeometry(0.36, 32, 32), suitMat); hood.scale.set(1.06, 1.08, 1.02); hood.position.set(0, 0.95, -0.05); hood.castShadow = true;
  const hoodRim = new THREE.Mesh(new THREE.TorusGeometry(0.255, 0.078, 18, 32), suitMat); hoodRim.position.set(0, 0.90, 0.17);
  const face = new THREE.Mesh(new THREE.SphereGeometry(0.255, 28, 28), skinMat); face.scale.set(1.02, 0.96, 0.92); face.position.set(0, 0.89, 0.11);
  group.add(hood, hoodRim, face);

  [-0.095, 0.095].forEach(ex => {
    const eb = new THREE.Mesh(new THREE.SphereGeometry(0.056, 16, 16), blackMat); eb.scale.set(1, 1.12, 0.45); eb.position.set(ex, 0.89, 0.335);
    const ig = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 12), beakMat); ig.scale.set(1, 0.72, 0.45); ig.position.set(ex, 0.865, 0.348);
    const gl = new THREE.Mesh(new THREE.SphereGeometry(0.019, 10, 10), whiteMat); gl.position.set(ex + 0.018, 0.915, 0.36);
    const ch = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 12), blushMat); ch.scale.set(1.3, 0.58, 0.38); ch.position.set(ex * 1.52, 0.835, 0.31);
    group.add(eb, ig, gl, ch);
  });
  const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.042, 14, 14), new THREE.MeshBasicMaterial({ color: 0xf43f5e }));
  mouth.scale.set(1.15, 0.82, 0.45); mouth.position.set(0, 0.805, 0.34); group.add(mouth);

  [-0.12, -0.06, 0, 0.06, 0.12].forEach((bx, i) => {
    const lock = new THREE.Mesh(new THREE.SphereGeometry(0.062, 16, 16), hairMat);
    lock.scale.set(0.85, 1.35, 0.7); lock.position.set(bx, 1.02 - (i === 2 ? 0.01 : 0), 0.315 - Math.abs(bx) * 0.35); group.add(lock);
  });
  [-0.20, 0.20].forEach(hx => {
    const sl = new THREE.Mesh(new THREE.SphereGeometry(0.088, 18, 18), hairMat); sl.scale.set(0.68, 1.65, 0.85); sl.position.set(hx, 0.88, 0.21); sl.rotation.z = hx < 0 ? 0.16 : -0.16; group.add(sl);
  });

  [-0.115, 0.115].forEach(px => {
    const ew = new THREE.Mesh(new THREE.SphereGeometry(0.056, 16, 16), whiteMat); ew.scale.set(1, 1, 0.55); ew.position.set(px, 1.22, 0.19);
    const eb = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 12), blackMat); eb.position.set(px, 1.22, 0.22); group.add(ew, eb);
  });
  const hoodBeak = new THREE.Mesh(new THREE.SphereGeometry(0.095, 20, 20), beakMat);
  hoodBeak.scale.set(1.2, 0.62, 1.25); hoodBeak.position.set(0, 1.15, 0.27); group.add(hoodBeak);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.042, 14, 28), charData.outfit === 'mint' ? accentMat : hairMat);
  collar.rotation.x = Math.PI / 2; collar.position.set(0, 0.68, 0.03); group.add(collar);

  if (charData.outfit === 'classic') {
    const clasp = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.024, 12, 20), accentMat); clasp.scale.set(0.65, 1.45, 0.8); clasp.position.set(0.04, 0.62, 0.26); clasp.rotation.z = 0.55;
    group.add(clasp);
  } else if (charData.outfit === 'pink') {
    const bL = new THREE.Mesh(new THREE.SphereGeometry(0.068, 14, 14), accentMat); bL.scale.set(1.2, 0.85, 0.6); bL.position.set(-0.07, 0.66, 0.26);
    const bR = bL.clone(); bR.position.x = 0.07; group.add(bL, bR);
  } else if (charData.outfit === 'royal') {
    const cb = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.13, 18), goldMat); cb.position.set(0, 1.37, -0.02); group.add(cb);
  } else if (charData.outfit === 'purple') {
    const sc = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), accentMat); sc.position.set(0, 0.64, 0.27); group.add(sc);
  }

  if (isEvolved) {
    [-0.24, 0.24].forEach(wx => {
      const w = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 16), goldMat);
      w.scale.set(1.4, 0.75, 0.25); w.position.set(wx * 1.45, 0.66, -0.28); w.rotation.z = wx < 0 ? 0.35 : -0.35;
      group.add(w);
    });
    addEvolutionAura(group, 0xf472b6, 1.44, charData.outfit !== 'royal');
  }

  const snowboard = new THREE.Group();
  const boardDeck = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.05, 24), new THREE.MeshStandardMaterial({ color: isEvolved ? 0xfacc15 : 0x38bdf8, roughness: 0.2, metalness: 0.2 }));
  boardDeck.scale.set(0.95, 1, 2.4);
  snowboard.add(boardDeck); snowboard.position.set(0, 0.11, 0); snowboard.visible = false;
  group.add(snowboard);

  addDizzyRing(group, 1.54);
  group.userData.armL = armL; group.userData.armR = armR; group.userData.snowboard = snowboard;
  return group;
}

function createCutePokemonMesh(charData, isEvolved = false) {
  const group = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.5, roughness: 0.22 });
  const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const blackMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });

  let mainColor = charData.hex;
  if (charData.id === 'pikachu' && isEvolved) mainColor = 0xf59e0b;
  if (charData.id === 'charmander' && isEvolved) mainColor = 0xea580c;
  if (charData.id === 'squirtle' && isEvolved) mainColor = 0x1d4ed8;
  if (charData.id === 'bulbasaur' && isEvolved) mainColor = 0x15803d;
  if (charData.id === 'eevee' && isEvolved) mainColor = 0xf472b6;

  const mainMat = new THREE.MeshStandardMaterial({ color: mainColor, roughness: 0.26, metalness: isEvolved ? 0.18 : 0.05 });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.32 });

  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.40, 0.45, 0.10, 32), new THREE.MeshStandardMaterial({ color: mainColor, roughness: 0.3 }));
  pedestal.position.y = 0.05; pedestal.receiveShadow = true;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.028, 12, 32), goldMat); rim.rotation.x = Math.PI / 2; rim.position.y = 0.095;
  group.add(pedestal, rim);

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.30, 26, 26), mainMat); body.scale.set(0.98, 1.06, 0.94); body.position.set(0, 0.42, 0); body.castShadow = true;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.29, 28, 28), mainMat); head.position.set(0, 0.85, 0.05); head.castShadow = true;
  group.add(body, head);

  [-0.15, 0.15].forEach(fx => {
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.10, 16, 16), mainMat); foot.scale.set(0.95, 0.65, 1.35); foot.position.set(fx, 0.15, 0.10); group.add(foot);
  });
  [-0.11, 0.11].forEach(ex => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.056, 16, 16), blackMat); eye.position.set(ex, 0.88, 0.30);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 10), whiteMat); glint.position.set(ex + 0.018, 0.905, 0.345);
    group.add(eye, glint);
  });

  if (charData.id === 'pikachu') {
    const cheekMat = new THREE.MeshBasicMaterial({ color: isEvolved ? 0xfef08a : 0xef4444 });
    [-0.19, 0.19].forEach(cx => {
      const ch = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 12), cheekMat); ch.position.set(cx, 0.80, 0.25); group.add(ch);
    });
    [-0.16, 0.16].forEach(ex => {
      const earG = new THREE.Group();
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.075, isEvolved ? 0.44 : 0.36, 16), mainMat);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.14, 14), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
      tip.position.y = isEvolved ? 0.15 : 0.12;
      earG.add(ear, tip); earG.position.set(ex, 1.18, 0.02); earG.rotation.z = ex < 0 ? 0.38 : -0.38;
      group.add(earG);
    });
    const bolt = new THREE.Mesh(new THREE.BoxGeometry(0.06, isEvolved ? 0.52 : 0.38, 0.18), goldMat);
    bolt.position.set(0, 0.48, -0.34); bolt.rotation.x = -0.45; group.add(bolt);
    if (isEvolved) addEvolutionAura(group, 0x38bdf8, 1.24, false);
  } else if (charData.id === 'charmander') {
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.22, 20, 20), creamMat); belly.scale.set(0.9, 0.95, 0.55); belly.position.set(0, 0.40, 0.18); group.add(belly);
    const tailCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(0,0.28,-0.22), new THREE.Vector3(0,0.32,-0.46), new THREE.Vector3(0,0.52,-0.58)]);
    const tail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 14, 0.07, 12, false), mainMat);
    const flame = new THREE.Mesh(new THREE.SphereGeometry(isEvolved ? 0.15 : 0.10, 14, 14), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
    flame.scale.set(0.85, 1.45, 0.85); flame.position.set(0, 0.62, -0.60);
    const flameCore = new THREE.Mesh(new THREE.SphereGeometry(isEvolved ? 0.10 : 0.065, 12, 12), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    flameCore.position.set(0, 0.58, -0.60);
    group.add(tail, flame, flameCore);

    if (isEvolved) {
      const wingMat = new THREE.MeshStandardMaterial({ color: 0x0d9488, roughness: 0.3, side: THREE.DoubleSide });
      const wingL = new THREE.Group(); wingL.position.set(-0.22, 0.58, -0.10); wingL.add(new THREE.Mesh(createDragonWingGeo(true, 1.25), wingMat));
      const wingR = new THREE.Group(); wingR.position.set(0.22, 0.58, -0.10); wingR.add(new THREE.Mesh(createDragonWingGeo(false, 1.25), wingMat));
      [-0.13, 0.13].forEach(hx => {
        const h = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.26, 12), mainMat);
        h.position.set(hx, 1.15, -0.02); h.rotation.x = -0.45; group.add(h);
      });
      group.add(wingL, wingR);
      group.userData.wingL = wingL; group.userData.wingR = wingR;
      addEvolutionAura(group, 0xf97316, 1.28, false);
    }
  } else if (charData.id === 'squirtle') {
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.23, 20, 20), creamMat); belly.scale.set(0.92, 0.95, 0.55); belly.position.set(0, 0.42, 0.19);
    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.32, 24, 24), new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.4 }));
    shell.scale.set(0.96, 1.05, 0.72); shell.position.set(0, 0.44, -0.16);
    const tail = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.055, 12, 20), mainMat); tail.position.set(0, 0.30, -0.40); tail.rotation.y = Math.PI / 2;
    group.add(belly, shell, tail);

    if (isEvolved) {
      const cannonMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.65, roughness: 0.2 });
      [-0.22, 0.22].forEach(cx => {
        const can = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.08, 0.42, 16), cannonMat);
        can.rotation.x = Math.PI / 3; can.position.set(cx, 0.76, -0.12);
        const tip = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
        tip.position.set(cx, 0.87, 0.06);
        group.add(can, tip);
      });
      addEvolutionAura(group, 0x38bdf8, 1.24, false);
    }
  } else if (charData.id === 'bulbasaur') {
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.25, 20, 20), new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.4 }));
    bulb.scale.set(1.0, 0.95, 1.05); bulb.position.set(0, 0.68, -0.22);
    group.add(bulb);

    if (isEvolved) {
      const petalMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.3 });
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const petal = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 14), petalMat);
        petal.scale.set(1.2, 0.35, 0.85);
        petal.position.set(Math.cos(a) * 0.22, 0.92, -0.22 + Math.sin(a) * 0.22);
        group.add(petal);
      }
      const centerFlower = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 14), goldMat);
      centerFlower.position.set(0, 0.96, -0.22);
      group.add(centerFlower);
      addEvolutionAura(group, 0x4ade80, 1.24, false);
    }
  } else if (charData.id === 'eevee') {
    const ruff = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.095, 14, 24), creamMat); ruff.rotation.x = Math.PI / 2; ruff.position.set(0, 0.62, 0.02);
    const tail = new THREE.Mesh(new THREE.SphereGeometry(0.18, 18, 18), mainMat); tail.scale.set(0.85, 1.35, 1.0); tail.position.set(0, 0.44, -0.34);
    const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 14), creamMat); tailTip.position.set(0, 0.56, -0.40);
    group.add(ruff, tail, tailTip);
    [-0.17, 0.17].forEach(ex => {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.10, 16, 16), mainMat);
      ear.scale.set(0.65, 2.1, 0.45); ear.position.set(ex, 1.15, 0.02); ear.rotation.z = ex < 0 ? 0.42 : -0.42;
      group.add(ear);
    });
    if (isEvolved) {
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.03, 10, 24), goldMat);
      halo.rotation.x = Math.PI / 2; halo.position.set(0, 1.32, 0.05);
      group.add(halo);
      addEvolutionAura(group, 0xfacc15, 1.28, false);
    }
  }

  addDizzyRing(group, 1.48);
  return group;
}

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
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.12 });
  const cheekMat = new THREE.MeshBasicMaterial({ color: 0xfda4af });

  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 0.12, 28), new THREE.MeshStandardMaterial({ color: charData.hex, roughness: 0.3 }));
  pedestal.position.y = 0.06; pedestal.castShadow = true; pedestal.receiveShadow = true;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.03, 10, 28), goldMat); rim.rotation.x = Math.PI / 2; rim.position.y = 0.11;
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.28, 24, 24), mainMat); body.scale.set(1, 0.95, 0.92); body.position.y = 0.36; body.castShadow = true;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.33, 28, 28), mainMat); head.position.y = 0.80; head.castShadow = true;
  group.add(pedestal, rim, body, head);

  [-0.12, 0.12].forEach(ex => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.058, 14, 14), eyeMat); eye.position.set(ex, 0.83, 0.28);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 10), whiteMat); glint.position.set(ex + 0.018, 0.855, 0.325);
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 10), cheekMat); cheek.scale.set(1.25, 0.65, 0.45); cheek.position.set(ex * 1.55, 0.74, 0.26);
    group.add(eye, glint, cheek);
  });

  if (charData.id === 'kiko') {
    [-0.19, 0.19].forEach(ex => {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.22, 16), mainMat); ear.position.set(ex, 1.10, 0.02); ear.rotation.z = ex < 0 ? 0.28 : -0.28; group.add(ear);
    });
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), pinkMat); nose.position.set(0, 0.77, 0.32); group.add(nose);
  } else if (charData.id === 'bobi') {
    [-0.24, 0.24].forEach(ex => {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 16), mainMat); ear.position.set(ex, 1.07, 0); group.add(ear);
    });
    const snout = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 16), creamMat); snout.position.set(0, 0.75, 0.28); group.add(snout);
  } else if (charData.id === 'lulu') {
    [-0.12, 0.12].forEach(ex => {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.085, 16, 16), mainMat); ear.scale.set(0.8, 2.5, 0.7); ear.position.set(ex, 1.24, 0); ear.rotation.z = ex < 0 ? 0.14 : -0.14; group.add(ear);
    });
  } else if (charData.id === 'dodo') {
    [[0,1.12,-0.05],[0,1.02,-0.22],[0,0.84,-0.32]].forEach(([sx,sy,sz]) => {
      const sp = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 12), goldMat); sp.position.set(sx, sy, sz); group.add(sp);
    });
  } else if (charData.id === 'pipo') {
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.16, 10), goldMat); beak.rotation.x = Math.PI / 2; beak.position.set(0, 0.76, 0.35);
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.055, 10, 20), redMat); scarf.rotation.x = Math.PI / 2; scarf.position.y = 0.54;
    group.add(beak, scarf);
  }

  if (isEvolved) addEvolutionAura(group, 0xfacc15, 1.22, true);
  addDizzyRing(group, 1.46);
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
