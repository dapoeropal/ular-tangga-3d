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
  const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || window.innerWidth <= 900;
  let isLightPerf = isMobile;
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

  function getCharacterMoveStyle(charData) {
    const id = String(charData?.id || '').toLowerCase();
    const lb = String(charData?.label || '').toLowerCase();
    if (charData?.isDragon || id.includes('superman') || id.includes('ironman') || id.includes('thor') || id.includes('dragon') || id.includes('naga') || id.includes('cyborg') || id.includes('wonder')) {
      return { kind: 'fly', color: (id.includes('ironman') || id.includes('cyborg')) ? 0x38bdf8 : (id.includes('superman') ? 0xef4444 : 0xf97316), color2: 0xfacc15 };
    }
    if (id.includes('flash') || id.includes('pika') || id.includes('halilintar') || id.includes('petir')) {
      return { kind: 'lightning', color: 0xfacc15, color2: 0x38bdf8 };
    }
    if (charData?.isHotWheels || charData?.isCar || charData?.isTransformer || id.startsWith('hw_') || id.includes('optimus') || id.includes('bumblebee') || lb.includes('mobil')) {
      return { kind: 'turbo', color: 0xf97316, color2: 0x38bdf8 };
    }
    if (charData?.isNaruto || id.includes('naruto') || id.includes('sasuke') || id.includes('kakashi') || id.includes('sakura')) {
      return { kind: 'chakra', color: 0x38bdf8, color2: 0xfef08a };
    }
    if (charData?.isSpongebob || id.includes('spongebob') || id.includes('patrick') || id.includes('aquaman') || id.includes('squirtle')) {
      return { kind: 'bubble', color: 0x7dd3fc, color2: 0xffffff };
    }
    return { kind: 'hop', color: charData?.hex || 0xfacc15, color2: 0xffffff };
  }

  function spawnCharacterTrail(pos, style) {
    if (!window.scene || !pos) return;
    const isBubble = style.kind === 'bubble';
    const col = Math.random() < 0.65 ? style.color : style.color2;
    const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: isBubble ? 0.72 : 0.92 });
    const m = new THREE.Mesh(isBubble ? sharedBubbleGeo : sharedPartGeo, mat);
    m.position.set(pos.x + (Math.random() - 0.5) * 0.34, pos.y + (style.kind === 'fly' ? 0.55 : 0.22) + Math.random() * 0.20, pos.z + (Math.random() - 0.5) * 0.34);
    if (style.kind === 'lightning') m.scale.set(0.55, 1.5, 0.55);
    else if (style.kind === 'turbo') m.scale.set(1.1, 0.9, 1.1);
    else m.scale.setScalar(0.75 + Math.random() * 0.45);
    m.userData = { vel: new THREE.Vector3((Math.random() - 0.5) * 1.1, isBubble ? (1.4 + Math.random()) : (0.7 + Math.random() * 1.2), (Math.random() - 0.5) * 1.1), life: 0.65, gravity: isBubble ? -1.2 : 3.2 };
    window.scene.add(m); fxParticles.push(m);
    while (fxParticles.length > 56) { const old = fxParticles.shift(); window.scene.remove(old); old.material.dispose(); }
  }

  function applyMovePose(mesh, style, t, elapsed) {
    if (!mesh) return;
    const inner = mesh.children.length > 1 ? mesh.children[mesh.children.length - 1] : mesh;
    if (!inner) return;
    if (!inner.userData._baseScale) inner.userData._baseScale = inner.scale.clone();
    const bs = inner.userData._baseScale;
    if (style.kind === 'fly') { inner.rotation.x = 0.28; inner.rotation.z = Math.sin(t * Math.PI * 2) * 0.10; inner.scale.copy(bs); }
    else if (style.kind === 'lightning' || style.kind === 'chakra') { inner.rotation.x = 0.34; inner.rotation.z = Math.sin(elapsed * 26) * 0.14; inner.scale.set(bs.x * 0.94, bs.y * 1.06, bs.z * 1.08); }
    else if (style.kind === 'turbo') { inner.rotation.x = -0.08 * Math.sin(t * Math.PI); inner.rotation.z = Math.sin(t * Math.PI * 2) * 0.08; inner.scale.set(bs.x * 1.04, bs.y * 0.96, bs.z * 1.04); }
    else { const st = Math.sin(t * Math.PI); inner.rotation.x = 0.14 * st; inner.rotation.z = Math.sin(t * Math.PI * 2) * 0.12; inner.scale.set(bs.x * (1 - 0.10 * st), bs.y * (1 + 0.14 * st), bs.z * (1 - 0.10 * st)); }
  }

  function resetMovePose(mesh) {
    if (!mesh) return;
    const inner = mesh.children.length > 1 ? mesh.children[mesh.children.length - 1] : mesh;
    if (!inner) return;
    inner.rotation.set(0, 0, 0);
    if (inner.userData._baseScale) inner.scale.copy(inner.userData._baseScale);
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

  // -----------------------------------------------------------------------
  // 40 MINIATUR LANDMARK 3D KHAS KOTA KUDUS
  // -----------------------------------------------------------------------
  function buildCityLandmark3D(tile) {
    const g = new THREE.Group();
    const lm = tile.lm;
    if (tile.type === 'city' || tile.type === 'transport' || tile.type === 'utility') {
      g.add(box(1.48, 0.08, 0.78, 0xf1f5f9, 0, 0.04, 0));
    }

    if (lm === 'gkkk_gate') {
      // GERBANG KUDUS KOTA KRETEK (GKKK): lengkung megah tembaga-emas ikonik di START!
      const arch1 = new THREE.Mesh(new THREE.TorusGeometry(1.02, 0.14, 8, 22, Math.PI), M(0xd97706, { em: 0x92400e }));
      arch1.position.set(0, 0.18, -0.92);
      const arch2 = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.07, 6, 18, Math.PI), M(0xfacc15, { em: 0xb45309 }));
      arch2.position.set(0, 0.18, -0.92);
      g.add(arch1, arch2, box(0.32, 0.32, 0.34, 0x78350f, -1.02, 0.16, -0.92), box(0.32, 0.32, 0.34, 0x78350f, 1.02, 0.16, -0.92));
      g.add(sph(0.14, 0x22c55e, 0, 1.24, -0.92)); // Ornamen daun tembakau puncak GKKK!
    } else if (lm === 'menara_kudus') {
      // MENARA KUDUS (Bata Merah Khas Sunan Kudus + Atap Tajug 2 Tingkat + Masjid Al-Aqsha!)
      g.add(box(0.46, 0.26, 0.44, 0x9a3412, -0.26, 0.20, 0));
      g.add(box(0.34, 0.56, 0.34, 0xc2410c, -0.26, 0.58, 0));
      g.add(box(0.42, 0.09, 0.42, 0x7c2d12, -0.26, 0.86, 0));
      g.add(cone(0.32, 0.22, 4, 0x9a3412, -0.26, 1.00, 0), cone(0.20, 0.20, 4, 0x7c2d12, -0.26, 1.18, 0));
      g.add(box(0.56, 0.36, 0.48, 0xf8fafc, 0.34, 0.24, 0), sph(0.20, 0x15803d, 0.34, 0.48, 0));
    } else if (lm === 'simpang_tujuh') {
      // MASJID AGUNG KUDUS + PENDOPO KABUPATEN SIMPANG TUJUH!
      g.add(box(0.76, 0.34, 0.46, 0xf8fafc, -0.26, 0.24, 0), sph(0.24, 0x16a34a, -0.26, 0.48, 0), cyl(0.05, 0.06, 0.78, 8, 0xf8fafc, -0.56, 0.46, 0), cone(0.08, 0.16, 8, 0xfacc15, -0.56, 0.90, 0));
      g.add(box(0.54, 0.24, 0.42, 0xfef3c7, 0.40, 0.20, 0), cone(0.40, 0.28, 4, 0x92400e, 0.40, 0.44, 0));
    } else if (lm === 'kuliner_lentog') {
      // Warung & Gerobak Lentog Tanjung!
      g.add(box(0.84, 0.34, 0.44, 0xb45309, -0.10, 0.24, 0), box(0.96, 0.10, 0.54, 0x16a34a, -0.10, 0.56, 0));
      g.add(cyl(0.03, 0.03, 0.28, 6, 0x78350f, -0.46, 0.44, 0.18), cyl(0.03, 0.03, 0.28, 6, 0x78350f, 0.26, 0.44, 0.18));
      g.add(cyl(0.18, 0.14, 0.12, 10, 0xfef08a, 0.48, 0.16, 0), sph(0.12, 0x22c55e, 0.48, 0.24, 0));
    } else if (lm === 'desa_kaliwungu') {
      // Desa Wisata Kaliwungu: rumah joglo asri + gapura desa + pepohonan
      g.add(box(0.68, 0.28, 0.42, 0xfef3c7, -0.14, 0.22, 0), cone(0.46, 0.30, 4, 0xc2410c, -0.14, 0.50, 0));
      g.add(cyl(0.06, 0.08, 0.36, 6, 0x78350f, 0.46, 0.24, 0), sph(0.22, 0x22c55e, 0.46, 0.50, 0));
    } else if (lm === 'bus_jati') {
      // Terminal Induk Jati Kudus: Bus AKAP + kanopi terminal
      g.add(box(1.12, 0.32, 0.36, 0xef4444, -0.04, 0.28, 0.06), box(0.96, 0.12, 0.38, 0x38bdf8, -0.04, 0.34, 0.06), box(1.26, 0.08, 0.36, 0x334155, 0, 0.64, -0.18));
      g.add(cyl(0.04, 0.04, 0.56, 6, 0x64748b, -0.52, 0.36, -0.22), cyl(0.04, 0.04, 0.56, 6, 0x64748b, 0.52, 0.36, -0.22));
    } else if (lm === 'kaw_jati') {
      // Kawasan Jati: gedung perkantoran & industri modern
      g.add(box(0.56, 0.68, 0.42, 0x3b82f6, -0.28, 0.40, 0), box(0.54, 0.48, 0.42, 0x0ea5e9, 0.32, 0.30, 0), box(0.58, 0.08, 0.44, 0xfacc15, -0.28, 0.76, 0));
    } else if (lm === 'museum_kretek') {
      // Museum Kretek: Rumah Adat Joglo Pencu Kudus ikonik!
      g.add(box(0.96, 0.32, 0.48, 0x78350f, 0, 0.24, 0), cone(0.64, 0.34, 4, 0xb45309, 0, 0.54, 0), cone(0.30, 0.36, 4, 0x92400e, 0, 0.80, 0));
      g.add(box(0.32, 0.22, 0.50, 0xfde047, 0, 0.22, 0.02));
    } else if (lm === 'taman_krida') {
      // Taman Krida Wisata: dinosaurus/wahana taman hijau + gerbang warna!
      g.add(box(1.36, 0.08, 0.66, 0x4ade80, 0, 0.10, 0));
      const arch = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.06, 6, 14, Math.PI), M(0xf97316)); arch.position.set(0, 0.14, 0);
      g.add(arch, cyl(0.05, 0.07, 0.34, 6, 0x78350f, -0.48, 0.28, 0), sph(0.18, 0x16a34a, -0.48, 0.50, 0), cyl(0.05, 0.07, 0.34, 6, 0x78350f, 0.48, 0.28, 0), sph(0.18, 0x22c55e, 0.48, 0.50, 0));
    } else if (lm === 'gor_wergu') {
      // GOR Bung Karno & Stadion Wergu Wetan: stadion oval + lampu sorot!
      g.add(cyl(0.56, 0.62, 0.24, 14, 0xe2e8f0, 0, 0.20, 0), cyl(0.40, 0.40, 0.26, 12, 0x22c55e, 0, 0.21, 0));
      [-0.56, 0.56].forEach(px => g.add(cyl(0.03, 0.04, 0.72, 6, 0x475569, px, 0.44, -0.16), box(0.18, 0.10, 0.08, 0xfef08a, px, 0.80, -0.16, { basic: true })));
    } else if (lm === 'kampus_umk') {
      // Kampus UMK Bae: gedung rektorat putih-biru + tugu!
      g.add(box(1.16, 0.44, 0.44, 0xf8fafc, 0, 0.30, 0), box(0.48, 0.24, 0.48, 0x0284c7, 0, 0.60, 0), cone(0.32, 0.22, 4, 0xfacc15, 0, 0.82, 0));
    } else if (lm === 'taman_oasis') {
      // Taman Oasis Djarum: danau biru + pendopo + taman hijau rimbun!
      g.add(box(1.36, 0.08, 0.66, 0x22c55e, 0, 0.10, 0), cyl(0.30, 0.30, 0.10, 12, 0x38bdf8, -0.26, 0.11, 0));
      g.add(box(0.44, 0.24, 0.38, 0xf8fafc, 0.30, 0.24, 0), cone(0.34, 0.24, 4, 0x0f766e, 0.30, 0.48, 0), sph(0.16, 0x15803d, -0.52, 0.34, -0.12));
    } else if (lm === 'pasar_kliwon') {
      // Pasar Kliwon Kudus: gedung grosir 3 lantai megah kuning-oranye!
      g.add(box(1.24, 0.52, 0.50, 0xfbbf24, 0, 0.34, 0), box(1.28, 0.12, 0.54, 0xea580c, 0, 0.62, 0), box(0.44, 0.26, 0.52, 0xfef08a, 0, 0.22, 0.02));
    } else if (lm === 'pasar_bitingan') {
      // Pasar Bitingan: atap pasar tradisional bertingkat + tenda kuliner!
      g.add(box(0.92, 0.34, 0.46, 0xf8fafc, -0.16, 0.24, 0), cone(0.56, 0.28, 4, 0xef4444, -0.16, 0.54, 0), box(0.38, 0.24, 0.36, 0x38bdf8, 0.44, 0.20, 0));
    } else if (lm === 'sentra_jenang') {
      // Jl. Sunan Kudus: Sentra Jenang Mubarok (kotak emas) & Mangkuk Soto Kudus!
      g.add(box(0.58, 0.34, 0.40, 0xd97706, -0.32, 0.24, 0), box(0.62, 0.10, 0.44, 0xfacc15, -0.32, 0.44, 0));
      g.add(cyl(0.28, 0.16, 0.22, 12, 0xffffff, 0.34, 0.20, 0), cyl(0.24, 0.24, 0.04, 12, 0xf59e0b, 0.34, 0.31, 0), sph(0.08, 0x22c55e, 0.34, 0.35, 0));
    } else if (lm === 'patiayam') {
      // Museum Patiayam: bukit purba + 2 gading gajah purba melengkung putih!
      g.add(cone(0.46, 0.52, 6, 0xa16207, 0, 0.34, 0, { flat: true }));
      const t1 = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.045, 6, 12, Math.PI * 0.85), M(0xfefce8)); t1.position.set(-0.34, 0.38, 0.10); t1.rotation.z = 0.6;
      const t2 = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.045, 6, 12, Math.PI * 0.85), M(0xfefce8)); t2.position.set( 0.34, 0.38, 0.10); t2.rotation.z = -2.2;
      g.add(t1, t2);
    } else if (lm === 'waduk_logung') {
      // Waduk Logung: air bendungan biru toska + dinding dam beton + bukit hijau!
      g.add(box(1.36, 0.10, 0.66, 0x0ea5e9, 0, 0.11, 0), box(1.24, 0.24, 0.16, 0xcbd5e1, 0, 0.24, 0.18), cone(0.32, 0.52, 6, 0x16a34a, -0.44, 0.34, -0.10, { flat: true }), cone(0.28, 0.46, 6, 0x22c55e, 0.44, 0.32, -0.10, { flat: true }));
    } else if (lm === 'waterpark') {
      // Kretek Waterpark: kolam biru + menara perosotan kuning-merah!
      g.add(box(1.36, 0.08, 0.66, 0x38bdf8, 0, 0.10, 0), box(0.26, 0.62, 0.26, 0xfacc15, -0.36, 0.40, 0));
      const slide = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.075, 6, 14, Math.PI * 0.75), M(0xef4444)); slide.position.set(0.08, 0.42, 0); slide.rotation.z = -0.3;
      g.add(slide);
    } else if (lm === 'ojek_colo') {
      // Terminal Colo: pos pangkalan ojek Gunung Muria + motor 3D!
      g.add(box(0.76, 0.44, 0.40, 0x15803d, -0.22, 0.30, -0.10), box(0.84, 0.10, 0.48, 0xfacc15, -0.22, 0.56, -0.10));
      g.add(box(0.46, 0.20, 0.16, 0xef4444, 0.36, 0.24, 0.12), cyl(0.09, 0.09, 0.18, 8, 0x1e293b, 0.22, 0.14, 0.12), cyl(0.09, 0.09, 0.18, 8, 0x1e293b, 0.50, 0.14, 0.12));
    } else if (lm === 'pijar_park') {
      // Pijar Park Kajar: hutan pinus + tenda glamping putih estetik!
      g.add(box(1.36, 0.08, 0.66, 0x4ade80, 0, 0.10, 0));
      g.add(cone(0.26, 0.72, 6, 0x14532d, -0.44, 0.48, -0.06, { flat: true }), cone(0.28, 0.82, 6, 0x15803d, 0.44, 0.52, -0.06, { flat: true }));
      g.add(cone(0.32, 0.42, 4, 0xfefce8, 0, 0.34, 0.08));
    } else if (lm === 'montel') {
      // Air Terjun Montel Colo: tebing batu hijau + curug air putih-biru!
      g.add(box(1.06, 0.72, 0.42, 0x57534e, 0, 0.42, -0.08, { flat: true }), box(0.26, 0.74, 0.14, 0x7dd3fc, 0, 0.42, 0.14, { basic: true }), cyl(0.38, 0.42, 0.08, 12, 0x0ea5e9, 0, 0.11, 0.18));
    } else if (lm === 'rahtawu') {
      // Desa Rahtawu: puncak gunung tinggi Abiyoso + sungai Kali Gelis!
      g.add(cone(0.46, 0.88, 6, 0x15803d, -0.24, 0.50, -0.06, { flat: true }), cone(0.36, 0.68, 6, 0x16a34a, 0.30, 0.40, -0.06, { flat: true }), box(1.36, 0.06, 0.24, 0x38bdf8, 0, 0.11, 0.22));
    } else if (lm === 'sunan_muria') {
      // Makam Sunan Muria: tangga gunung + atap tajug religius megah di puncak!
      g.add(cone(0.58, 0.48, 6, 0x166534, 0, 0.30, 0, { flat: true }), box(0.56, 0.24, 0.42, 0xf8fafc, 0, 0.60, 0), cone(0.42, 0.26, 4, 0x78350f, 0, 0.84, 0), cone(0.22, 0.20, 4, 0xfacc15, 0, 1.02, 0));
    } else if (lm === 'hills_vaganza') {
      // The Hills Vaganza: bukit bunga warna-warni + gazebo puncak!
      g.add(box(1.36, 0.08, 0.66, 0x86efac, 0, 0.10, 0), sph(0.18, 0xec4899, -0.44, 0.24, 0), sph(0.18, 0xfacc15, 0.44, 0.24, 0), box(0.42, 0.26, 0.38, 0xffffff, 0, 0.26, 0), cone(0.36, 0.28, 6, 0xea580c, 0, 0.52, 0));
    } else if (lm === 'mall_kudus') {
      // Kudus Extension Mall: gedung mall modern kaca biru + papan neon!
      g.add(box(1.26, 0.56, 0.52, 0x1e3a8a, 0, 0.36, 0), box(1.16, 0.22, 0.54, 0x38bdf8, 0, 0.38, 0), box(0.72, 0.14, 0.14, 0xfacc15, 0, 0.72, 0.18, { basic: true }));
    } else if (lm === 'lingkar_kudus') {
      // Jalan Lingkar Kudus: aspal 2 jalur + truk/mobil melaju!
      g.add(box(1.36, 0.08, 0.56, 0x334155, 0, 0.10, 0), box(1.20, 0.09, 0.05, 0xfacc15, 0, 0.11, 0), box(0.48, 0.24, 0.26, 0x0284c7, -0.24, 0.26, 0), box(0.24, 0.22, 0.26, 0xf8fafc, 0.12, 0.24, 0));
    } else if (lm === 'train') {
      g.add(box(1.26, 0.06, 0.36, 0x475569, 0, 0.10, 0), box(1.06, 0.32, 0.34, 0xf8fafc, 0, 0.30, 0), box(1.08, 0.10, 0.35, 0xf97316, 0, 0.24, 0), box(0.88, 0.10, 0.36, 0x0ea5e9, 0, 0.36, 0));
    } else if (lm === 'pln') {
      g.add(cone(0.28, 0.88, 4, 0x64748b, -0.22, 0.50, 0), box(0.68, 0.06, 0.10, 0x475569, -0.22, 0.68, 0));
      const bolt = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), M(0xfacc15, { em: 0xeab308 })); bolt.position.set(0.32, 0.58, 0); bolt.scale.set(0.7, 1.4, 0.6);
      g.add(bolt); animatedLandmarks.push({ mesh: bolt, baseY: 0.58, spin: 2.2 });
    } else if (lm === 'pdam') {
      g.add(cyl(0.06, 0.08, 0.48, 6, 0x64748b, -0.22, 0.30, 0), cyl(0.26, 0.24, 0.32, 10, 0x38bdf8, -0.22, 0.66, 0));
      const drop = sph(0.20, 0x0ea5e9, 0.32, 0.52, 0, { em: 0x0284c7 }); drop.scale.set(0.85, 1.25, 0.85);
      g.add(drop); animatedLandmarks.push({ mesh: drop, baseY: 0.52, spin: 1.6 });
    } else if (lm === 'chest') {
      const ch = new THREE.Group(); ch.position.set(0, 0.24, 0);
      ch.add(box(0.62, 0.34, 0.42, 0x0284c7, 0, 0, 0), box(0.66, 0.09, 0.46, 0xfacc15, 0, 0.14, 0, { em: 0xd97706 }), box(0.12, 0.14, 0.48, 0xfacc15, 0, 0.04, 0));
      g.add(ch); animatedLandmarks.push({ mesh: ch, baseY: 0.24, spin: 0.8 });
    } else if (lm === 'qmark') {
      const q = new THREE.Group(); q.position.set(0, 0.46, 0);
      q.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), M(0xf97316, { em: 0xea580c })), new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.045, 6, 16), M(0xfacc15, { em: 0xd97706 })));
      g.add(q); animatedLandmarks.push({ mesh: q, baseY: 0.46, spin: 2.0 });
    } else if (lm === 'coins_tax') {
      g.add(cyl(0.22, 0.22, 0.26, 12, 0xfacc15, -0.22, 0.18, 0, { em: 0xb45309 }), cyl(0.22, 0.22, 0.42, 12, 0xf59e0b, 0.22, 0.26, 0, { em: 0xb45309 }));
    } else if (lm === 'diamond_tax') {
      const dm = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), M(0x38bdf8, { em: 0x0284c7 })); dm.position.set(0, 0.48, 0); dm.scale.set(0.9, 1.3, 0.9);
      g.add(dm); animatedLandmarks.push({ mesh: dm, baseY: 0.48, spin: 2.2 });
    } else if (lm === 'jail_cell') {
      g.add(box(1.10, 0.78, 0.92, 0x475569, -0.78, 0.39, 0.78), box(1.18, 0.12, 1.00, 0x1e293b, -0.78, 0.82, 0.78));
      [-1.08, -0.88, -0.68, -0.48].forEach(bx => g.add(cyl(0.03, 0.03, 0.76, 6, 0xe2e8f0, bx, 0.40, 0.30)));
    } else if (lm === 'parking_spot') {
      g.add(cyl(0.26, 0.26, 0.34, 12, 0xfacc15, -0.88, 0.17, -0.88, { em: 0xb45309 }), cyl(0.24, 0.24, 0.48, 12, 0xf59e0b, -0.52, 0.24, -0.95, { em: 0xb45309 }), cyl(0.22, 0.22, 0.26, 12, 0xfde047, -0.92, 0.13, -0.52, { em: 0xb45309 }));
    } else if (lm === 'police_car') {
      const pc = new THREE.Group(); pc.position.set(0.76, 0.20, -0.76); pc.rotation.y = -Math.PI / 4;
      pc.add(box(0.86, 0.26, 0.48, 0x1e293b, 0, 0, 0), box(0.50, 0.22, 0.44, 0xffffff, -0.04, 0.22, 0));
      pc.add(box(0.12, 0.09, 0.16, 0xef4444, -0.04, 0.36, -0.10, { em: 0xdc2626 }), box(0.12, 0.09, 0.16, 0x3b82f6, -0.04, 0.36, 0.10, { em: 0x2563eb }));
      g.add(pc);
    }
    return g;
  }

  function getTileLayout(idx) {
    if (idx === 0)  return { x:  CORNER_POS, z:  CORNER_POS, rotY: 0,            w: CORNER_S, d: CORNER_S, isCorner: true };
    if (idx === 10) return { x: -CORNER_POS, z:  CORNER_POS, rotY: 0,            w: CORNER_S, d: CORNER_S, isCorner: true };
    if (idx === 20) return { x: -CORNER_POS, z: -CORNER_POS, rotY: 0,            w: CORNER_S, d: CORNER_S, isCorner: true };
    if (idx === 30) return { x:  CORNER_POS, z: -CORNER_POS, rotY: 0,            w: CORNER_S, d: CORNER_S, isCorner: true };
    if (idx < 10)   return { x:  9.50 - idx * SIDE_W,        z:  CORNER_POS,     rotY: 0,            w: SIDE_W, d: SIDE_D, isCorner: false };
    if (idx < 20)   return { x: -CORNER_POS,                 z:  9.50 - (idx - 10) * SIDE_W, rotY: -Math.PI / 2, w: SIDE_W, d: SIDE_D, isCorner: false };
    if (idx < 30)   return { x: -9.50 + (idx - 20) * SIDE_W, z: -CORNER_POS,     rotY: Math.PI,      w: SIDE_W, d: SIDE_D, isCorner: false };
    return                 { x:  CORNER_POS,                 z: -9.50 + (idx - 30) * SIDE_W, rotY:  Math.PI / 2, w: SIDE_W, d: SIDE_D, isCorner: false };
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

  // BALIHO 3D PINGGIR JALAN (TEKS JUDUL JELAS + PADUAN WARNA KEPEMILIKAN!)
  function createSignBoardTexture(tile, ownerInfo = null, houses = 0, isMortgaged = false) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 200;
    const ctx = c.getContext('2d');
    const grp = tile.group ? GROUPS[tile.group] : null;
    const groupColor = grp ? grp.color
      : (tile.type === 'dana' ? '#0284c7' : tile.type === 'kesempatan' ? '#ea580c' : tile.type === 'tax' ? '#be123c' : '#334155');
    const ownerColor = ownerInfo ? (isMortgaged ? '#475569' : (ownerInfo.color || '#ef4444')) : null;

    // Latar Baliho: jika sudah dimiliki, padukan warna pemilik dengan gradasi gelap agar teks tetap tajam
    const bg = ctx.createLinearGradient(0, 0, 0, 200);
    if (ownerColor) {
      bg.addColorStop(0, ownerColor);
      bg.addColorStop(0.55, '#0f172a');
      bg.addColorStop(1, ownerColor);
    } else {
      bg.addColorStop(0, '#0f172a');
      bg.addColorStop(1, '#1e293b');
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 200);

    // Pita warna zona di bagian atas
    ctx.fillStyle = groupColor;
    ctx.fillRect(10, 10, 492, 34);

    // Bingkai luar baliho (pakai warna pemilik jika sudah dibeli, emas jika belum)
    ctx.strokeStyle = ownerColor || '#facc15';
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, 498, 186);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Label kecil di pita atas (Nama Zona / Jenis)
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 20px Nunito, sans-serif';
    const topLabel = grp ? grp.name.toUpperCase() : (tile.landmark || 'KOTA KUDUS').toUpperCase();
    ctx.fillText(topLabel.slice(0, 26), 256, 28);

    // Judul Nama Tempat Besar & Kontras
    const rawTitle = (tile.name && tile.name.length <= 16) ? tile.name : (tile.short || tile.name || '');
    const title = String(rawTitle).toUpperCase();
    ctx.font = title.length > 13 ? '900 42px Nunito, sans-serif' : '900 50px Nunito, sans-serif';
    ctx.lineWidth = 7;
    ctx.strokeStyle = 'rgba(2, 6, 23, 0.85)';
    ctx.strokeText(title, 256, 98);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(title, 256, 98);

    // Pita Bawah: Status Pemilik (warna pemilik) atau Harga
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
      ctx.fillStyle = '#facc15';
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
    const grp = new THREE.Group();
    const poleMat = M(0x334155);

    // 2 Tiang Baja Tinggi agar Baliho terlihat jelas di atas landmark saat melintas
    [-0.64, 0.64].forEach(px => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.048, 1.48, 8), poleMat);
      pole.position.set(px, 0.74, 0);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.10, 0.07, 8), poleMat);
      base.position.set(px, 0.035, 0);
      grp.add(pole, base);
    });

    // Material bingkai & lampu sorot unik per baliho (biar warnanya bisa berubah sesuai pemilik!)
    const frameMat = new THREE.MeshLambertMaterial({ color: 0xfacc15 });
    const ledMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const signTex = createSignBoardTexture(tile, null, 0, false);
    const faceMat = new THREE.MeshBasicMaterial({ map: signTex });

    // Papan Baliho Besar (1.68 x 0.66), terbaca dari depan & belakang
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(1.68, 0.66, 0.08),
      [frameMat, frameMat, frameMat, frameMat, faceMat, faceMat]
    );
    board.position.set(0, 1.50, 0.04);
    board.rotation.x = -0.10;
    grp.add(board);

    // Lampu Sorot Kecil di Atas Baliho
    const ledBar = new THREE.Mesh(new THREE.BoxGeometry(1.40, 0.07, 0.12), ledMat);
    ledBar.position.set(0, 1.86, 0.08);
    grp.add(ledBar);

    // Miring sedikit menghadap arah datangnya karakter (+X -> -X) seperti baliho pinggir jalan
    grp.rotation.y = 0.22;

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

  // DIORAMA TENGAH PAPAN: GUNUNG MURIA BERLAPIS + CURUG MONTEL + KALI GELIS & JEMBATAN + SIMPANG 7 + MENARA KUDUS DETAIL!
  function buildCenterKudusDiorama3D(arena) {
    const cGrp = new THREE.Group();
    const isNight = arena.id === 'kota';

    // 1. Hamparan Hijau Subur + Bingkai Jalan Setapak Halus
    cGrp.add(box(17.10, 0.24, 17.10, arena.water, 0, 0.0, 0));

    // 2. Sungai Kali Gelis Berkelok + Tepian Batu + Jembatan Lengkung Mini!
    const riverSegs = [
      { x: -1.8, z: -6.2, rot:  0.34, len: 4.2 },
      { x: -0.7, z: -2.8, rot:  0.18, len: 4.0 },
      { x:  0.3, z:  2.8, rot: -0.26, len: 4.4 },
      { x:  1.4, z:  6.2, rot: -0.18, len: 4.0 }
    ];
    riverSegs.forEach(s => {
      const bank = box(1.62, 0.05, s.len, 0xd6d3d1, s.x, 0.13, s.z); bank.rotation.y = s.rot;
      const water = box(1.22, 0.07, s.len + 0.1, isNight ? 0x0284c7 : 0x38bdf8, s.x, 0.145, s.z); water.rotation.y = s.rot;
      cGrp.add(bank, water);
    });
    // Jembatan Lengkung di Selatan Kali Gelis
    const brg = new THREE.Group(); brg.position.set(1.05, 0.18, 5.2); brg.rotation.y = -0.20;
    const brgArch = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.12, 6, 14, Math.PI), M(0xb45309));
    brgArch.rotation.y = Math.PI / 2;
    brg.add(brgArch, box(2.1, 0.08, 0.72, 0xfef3c7, 0, 0.36, 0));
    cGrp.add(brg);

    // 3. Punggung Gunung Muria Berlapis + Air Terjun Montel Mini di Utara!
    cGrp.add(
      cone(2.9, 2.9, 7, 0x15803d,  0.4, 1.52, -5.8, { flat: true }),
      cone(2.1, 2.1, 7, 0x16a34a, -2.1, 1.12, -5.9, { flat: true }),
      cone(2.0, 2.0, 7, 0x166534,  2.8, 1.08, -5.7, { flat: true }),
      box(0.32, 1.9, 0.22, 0x7dd3fc, 0.1, 1.05, -4.45, { basic: true }), // Curug Montel
      cyl(0.65, 0.72, 0.08, 12, 0x0ea5e9, 0.1, 0.16, -4.1)               // Kolam Curug
    );
    // Awan tipis melayang di puncak Muria
    const mist = new THREE.Group(); mist.position.set(0.5, 2.75, -5.6);
    mist.add(sph(0.52, 0xffffff, 0, 0, 0), sph(0.40, 0xffffff, 0.45, -0.08, 0.1), sph(0.38, 0xffffff, -0.45, -0.06, -0.05));
    cGrp.add(mist);
    animatedLandmarks.push({ mesh: mist, baseY: 2.75, spin: 0.25 });

    // 4. Miniatur Menara Kudus Detail + Masjid Al-Aqsha + Gapura Paduraksa!
    const mk = new THREE.Group(); mk.position.set(-5.3, 0.12, 4.7);
    mk.add(
      box(1.95, 0.08, 1.55, 0xe7e5e4, 0.32, 0.04, 0), // Pelataran
      box(0.88, 0.46, 0.88, 0x9a3412, -0.20, 0.26, 0),
      box(0.64, 1.18, 0.64, 0xc2410c, -0.20, 1.04, 0),
      box(0.76, 0.12, 0.76, 0x7c2d12, -0.20, 1.62, 0),
      cone(0.60, 0.40, 4, 0x9a3412, -0.20, 1.88, 0),
      cone(0.36, 0.34, 4, 0x7c2d12, -0.20, 2.20, 0),
      // Masjid Al-Aqsha di sebelah Menara
      box(0.82, 0.48, 0.72, 0xf8fafc, 0.72, 0.30, 0),
      sph(0.30, 0x15803d, 0.72, 0.64, 0),
      sph(0.08, 0xfacc15, 0.72, 0.96, 0, { basic: true })
    );
    cGrp.add(mk);

    // 5. Miniatur Taman Bundaran Air Mancur Simpang Tujuh (Sisi Timur Tengah)
    const fnt = new THREE.Group(); fnt.position.set(5.4, 0.14, -1.6);
    fnt.add(
      cyl(1.15, 1.25, 0.14, 16, 0xe2e8f0, 0, 0.07, 0),
      cyl(0.95, 0.95, 0.16, 16, 0x38bdf8, 0, 0.08, 0),
      cyl(0.18, 0.24, 0.55, 10, 0xcbd5e1, 0, 0.36, 0)
    );
    const spray = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), M(0xbae6fd, { basic: true }));
    spray.position.set(0, 0.82, 0);
    fnt.add(spray);
    animatedLandmarks.push({ mesh: spray, baseY: 0.82, spin: 3.2 });
    cGrp.add(fnt);

    // 6. Hutan Pinus Bertingkat & Rumpun Bunga
    [[-3.8, -4.2, 1.0], [4.3, -4.4, 1.15], [5.8, -3.4, 0.95], [-5.8, 1.4, 1.0], [5.5, 1.6, 0.9], [-2.8, 5.8, 0.95]].forEach(([tx, tz, sc]) => {
      const tr = new THREE.Group(); tr.position.set(tx, 0.12, tz); tr.scale.setScalar(sc);
      tr.add(
        cyl(0.08, 0.12, 0.45, 6, 0x78350f, 0, 0.22, 0),
        cone(0.52, 0.75, 6, 0x14532d, 0, 0.72, 0, { flat: true }),
        cone(0.38, 0.65, 6, 0x16a34a, 0, 1.18, 0, { flat: true })
      );
      cGrp.add(tr);
    });

    // 7. Arena Dadu Marmer Emas "EXPLORE KOTA KUDUS 3D"
    const dicePad = new THREE.Mesh(
      new THREE.CylinderGeometry(3.48, 3.76, 0.26, 36),
      [M(arena.gold), new THREE.MeshLambertMaterial({ map: createCenterLogoTexture() }), M(arena.gold)]
    );
    dicePad.position.set(0, 0.25, 0); dicePad.receiveShadow = true; cGrp.add(dicePad);

    // 8. 2 Pedestal Tumpukan Kartu 3D Lebih Detail (Dana Umum & Kesempatan)
    const buildDeckPed = (x, z, baseHex, cardHex, iconHex, spinDir) => {
      const ped = new THREE.Group(); ped.position.set(x, 0.16, z); ped.rotation.y = Math.PI / 4;
      ped.add(
        box(3.15, 0.18, 2.05, baseHex, 0, 0.09, 0),
        box(2.65, 0.12, 1.60, 0xffffff, 0, 0.24, 0),
        box(2.60, 0.12, 1.56, cardHex,  0, 0.36, 0),
        box(2.55, 0.08, 1.52, 0xfef08a, 0, 0.46, 0)
      );
      const ic = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), M(iconHex, { em: iconHex }));
      ic.position.set(0, 1.02, 0);
      ped.add(ic); animatedLandmarks.push({ mesh: ic, baseY: 1.02, spin: spinDir * 1.6 });
      cGrp.add(ped);
    };
    buildDeckPed(-5.1, -4.8, 0x1e3a8a, 0x0284c7, 0xfacc15,  1);
    buildDeckPed( 5.1,  4.8, 0x9a3412, 0xea580c, 0xfef08a, -1);

    return cGrp;
  }

  function applyArena(arenaId) {
    const arena = ARENAS[arenaId] || ARENAS.nusantara;
    disposeGroupChildren(boardGroup); disposeGroupChildren(envGroup);
    animatedLandmarks = []; clickableTileMeshes = [];
    floatingClouds = []; orbitBalloons = []; ambientField = null;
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

    boardGroup.add(box(24.0, 0.44, 24.0, arena.rim, 0, -0.34, 0));
    [[24.4, 0.52, 0.56, 0, 0.04, 11.84], [24.4, 0.52, 0.56, 0, 0.04, -11.84], [0.56, 0.52, 23.2, 11.84, 0.04, 0], [0.56, 0.52, 23.2, -11.84, 0.04, 0]].forEach(([w, h, d, x, y, z]) => {
      boardGroup.add(box(w, h, d, arena.rim, x, y, z), box(w + 0.04, 0.09, d + 0.04, arena.gold, x, y + 0.26, z));
    });
    boardGroup.add(buildCenterKudusDiorama3D(arena));

    const isNight = arena.id === 'kota' || arena.id === 'pantai';
    [[-11.84, -11.84], [11.84, -11.84], [-11.84, 11.84], [11.84, 11.84]].forEach(([lx, lz]) => {
      addStreetLamp(boardGroup, lx, 0.30, lz, isNight);
    });
    addFloatingClouds(arena.id);
    addHotAirBalloons();
    addAmbientAtmosphere(arena.id);

    const sideMat = M(0x334155);
    TILES.forEach((tile, idx) => {
      const lay = getTileLayout(idx);
      const tGroup = new THREE.Group(); tGroup.position.set(lay.x, 0.28, lay.z); tGroup.rotation.y = lay.rotY;
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(lay.w - 0.05, 0.28, lay.d - 0.05), [sideMat, sideMat, new THREE.MeshLambertMaterial({ map: createTileCanvasTexture(tile) }), sideMat, sideMat, sideMat]);
      mesh.position.y = -0.14; mesh.receiveShadow = true; mesh.userData.tileId = idx;
      tGroup.add(mesh); clickableTileMeshes.push(mesh);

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
      tileAnchors[idx] = { x: lay.x, y: 0.28, z: lay.z, rotY: lay.rotY, isCorner: lay.isCorner };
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

    const mod = tileIdx % 10, xShift = mod === 1 ? -0.26 : (mod === 9 ? 0.26 : 0), zLedge = -1.78;
    if (houses >= 5) {
      const hGrp = new THREE.Group(); hGrp.position.set(xShift, 0, zLedge);
      hGrp.add(box(0.86, 0.78, 0.48, 0xdc2626, 0, 0.39, 0), box(0.92, 0.10, 0.54, 0xfacc15, 0, 0.80, 0, { em: 0xd97706 }));
      const rf = cone(0.56, 0.32, 4, 0x991b1b, 0, 0.98, 0); rf.rotation.y = Math.PI / 4; hGrp.add(rf);
      [-0.24, 0, 0.24].forEach(wx => hGrp.add(box(0.14, 0.14, 0.50, 0xfef08a, wx, 0.54, 0, { basic: true }), box(0.14, 0.14, 0.50, 0xfef08a, wx, 0.28, 0, { basic: true })));
      grp.add(hGrp);
    } else {
      const spacing = 0.38, startX = xShift - ((houses - 1) * spacing) / 2;
      for (let i = 0; i < houses; i++) {
        const hx = startX + i * spacing;
        grp.add(box(0.30, 0.28, 0.30, 0x16a34a, hx, 0.14, zLedge), box(0.10, 0.10, 0.32, 0xfef08a, hx, 0.16, zLedge, { basic: true }));
        const roof = cone(0.24, 0.20, 4, 0x14532d, hx, 0.37, zLedge); roof.rotation.y = Math.PI / 4; grp.add(roof);
      }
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
        ud.angle += ud.speed * dt;
        b.position.set(Math.cos(ud.angle) * ud.radius, ud.height + Math.sin(elapsed * 1.4 + i) * 0.65, Math.sin(ud.angle) * ud.radius);
        b.rotation.y = -ud.angle;
      }
      if (ambientField && ambientField.geometry) {
        const arr = ambientField.geometry.attributes.position.array;
        for (let i = 0; i < arr.length; i += 3) {
          arr[i + 1] += Math.sin(elapsed * 1.2 + i) * 0.22 * dt;
          arr[i]     += Math.cos(elapsed * 0.9 + i) * 0.18 * dt;
        }
        ambientField.geometry.attributes.position.needsUpdate = true;
      }
      if (Array.isArray(window.players)) {
        window.players.forEach((p, idx) => {
          if (!p || !p.mesh || p.bankrupt || p._moving) return;
          const style = getCharacterMoveStyle(p.char);
          const inner = p.mesh.children.length > 1 ? p.mesh.children[p.mesh.children.length - 1] : p.mesh;
          if (!inner) return;
          if (inner.userData._idleBaseY === undefined) inner.userData._idleBaseY = inner.position.y;
          if (style.kind === 'fly') inner.position.y = inner.userData._idleBaseY + 0.14 + Math.sin(elapsed * 3.2 + idx) * 0.08;
          else inner.position.y = inner.userData._idleBaseY + Math.abs(Math.sin(elapsed * 2.2 + idx)) * 0.03;
        });
      }
      const curP = Array.isArray(window.players) ? window.players[window.currentPlayerIdx] : null;
      if (curP && curP.mesh && !curP.bankrupt) {
        activeTurnRing.visible = true;
        activeTurnRing.position.set(curP.mesh.position.x, 0.31, curP.mesh.position.z);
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
    getCharacterMoveStyle,
    spawnCharacterTrail,
    applyMovePose,
    resetMovePose,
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
    togglePerf: () => { isLightPerf = !isLightPerf; applyPerfSetting(); return isLightPerf; }
  };
})();
