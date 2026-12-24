// =========================================================================
// MONOPOLI-CHARS.JS — JEMBATAN KARAKTER 3D ULAR TANGGA + PICKER 3D LENGKAP
// =========================================================================
window.MonoChars = (function () {
  const FALLBACK_CHARS = [
    { id: 'p1', defaultName: 'Merah',  label: 'Bidak Merah',  emoji: '🔴', hex: 0xef4444, bg: 'bg-red-500' },
    { id: 'p2', defaultName: 'Biru',   label: 'Bidak Biru',   emoji: '🔵', hex: 0x2563eb, bg: 'bg-blue-500' },
    { id: 'p3', defaultName: 'Hijau',  label: 'Bidak Hijau',  emoji: '🟢', hex: 0x16a34a, bg: 'bg-green-500' },
    { id: 'p4', defaultName: 'Kuning', label: 'Bidak Kuning', emoji: '🟡', hex: 0xeab308, bg: 'bg-amber-500' }
  ];

  const CAT_DEFS = [
    { key: 'all',          label: '✨ Semua',        grad: 'from-indigo-500 to-sky-500' },
    { key: 'justice',      label: '🦸 Justice',      grad: 'from-blue-600 to-red-600' },
    { key: 'transformers', label: '🤖 Transformers', grad: 'from-red-600 to-blue-700' },
    { key: 'boboiboy',     label: '⚡ BoBoiBoy',     grad: 'from-orange-500 to-sky-500' },
    { key: 'hotwheels',    label: '🔥 Hot Wheels',   grad: 'from-orange-600 to-yellow-500' },
    { key: 'spongebob',    label: '🧽 SpongeBob',    grad: 'from-yellow-400 to-cyan-500' },
    { key: 'naruto',       label: '🍥 Naruto',       grad: 'from-orange-500 to-amber-500' },
    { key: 'avengers',     label: '🛡️ Avengers',     grad: 'from-red-600 to-indigo-700' },
    { key: 'pokemon',      label: '⚡ Pokémon',      grad: 'from-yellow-400 to-red-500' },
    { key: 'gugu',         label: '🐧 GuGu',         grad: 'from-slate-800 to-pink-500' },
    { key: 'dragons',      label: '🐉 Naga',         grad: 'from-rose-600 to-orange-500' },
    { key: 'cars',         label: '🏎️ Mobil',        grad: 'from-red-500 to-orange-500' },
    { key: 'animals',      label: '🐾 Hewan',        grad: 'from-emerald-500 to-teal-500' }
  ];

  function playClick() {
    try { if (typeof sfx !== 'undefined' && sfx && sfx.playClick) sfx.playClick(); } catch (e) {}
  }

  function getAll() {
    if (typeof CHARACTERS !== 'undefined' && Array.isArray(CHARACTERS) && CHARACTERS.length) return CHARACTERS;
    if (Array.isArray(window.CHARACTERS) && window.CHARACTERS.length) return window.CHARACTERS;
    return FALLBACK_CHARS;
  }

  function getBuilder() {
    if (typeof createCuteCharacterMesh === 'function') return createCuteCharacterMesh;
    if (typeof window.createCuteCharacterMesh === 'function') return window.createCuteCharacterMesh;
    return null;
  }

  function getCategoryKey(c) {
    const id = String(c.id || '').toLowerCase();
    const lb = String(c.label || '').toLowerCase();
    if (c.isJusticeLeague || id.startsWith('jl_')) return 'justice';
    if (c.isTransformer || id.includes('optimus') || id.includes('bumblebee') || id.includes('megatron') || lb.includes('transformer')) return 'transformers';
    if (id.startsWith('bbb_') || lb.includes('boboiboy')) return 'boboiboy';
    if (c.isHotWheels || id.startsWith('hw_')) return 'hotwheels';
    if (c.isSpongebob || id.includes('spongebob') || id.includes('patrick') || id.includes('squidward')) return 'spongebob';
    if (c.isNaruto || id.includes('naruto') || id.includes('sasuke') || id.includes('kakashi') || id.includes('sakura')) return 'naruto';
    if (c.isAvenger || id.includes('ironman') || id.includes('captain') || id.includes('thor') || id.includes('hulk') || id.includes('spider')) return 'avengers';
    if (c.isPokemon || id.includes('pika') || id.includes('charizard') || id.includes('bulba') || id.includes('squirtle')) return 'pokemon';
    if (c.isGugu || id.includes('gugu')) return 'gugu';
    if (c.isDragon || id.includes('dragon') || id.includes('naga')) return 'dragons';
    if (c.isCar || id.includes('car') || id.includes('mobil')) return 'cars';
    return 'animals';
  }

  function getFilteredIndices(catKey) {
    const chars = getAll();
    if (catKey === 'all') return chars.map((_, i) => i);
    const out = [];
    chars.forEach((c, i) => { if (getCategoryKey(c) === catKey) out.push(i); });
    return out.length ? out : chars.map((_, i) => i);
  }

  function makeStudioEnv(rend) {
    try {
      if (!rend || !THREE.PMREMGenerator) return null;
      const pmrem = new THREE.PMREMGenerator(rend);
      pmrem.compileEquirectangularShader();
      const es = new THREE.Scene();
      es.background = new THREE.Color(0xe0f2fe);
      const p1 = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }));
      p1.position.set(0, 8, 0); p1.rotation.x = Math.PI / 2;
      const p2 = new THREE.Mesh(new THREE.PlaneGeometry(14, 8), new THREE.MeshBasicMaterial({ color: 0xfef3c7, side: THREE.DoubleSide }));
      p2.position.set(8, 3, 6); p2.lookAt(0, 0, 0);
      const p3 = new THREE.Mesh(new THREE.PlaneGeometry(14, 8), new THREE.MeshBasicMaterial({ color: 0xbae6fd, side: THREE.DoubleSide }));
      p3.position.set(-8, 3, -4); p3.lookAt(0, 0, 0);
      es.add(p1, p2, p3);
      const rt = pmrem.fromScene(es, 0.04);
      pmrem.dispose();
      return rt.texture;
    } catch (e) { return null; }
  }

  // Auto-fit tinggi & pijakan karakter 3D dengan envMap sesuai konteks WebGL-nya!
  function buildNormalizedMesh(charData, isEvolved = false, targetHeight = 1.40, ownerColorHex = null, useEnvMap = null) {
    const wrapper = new THREE.Group();
    const builder = getBuilder();
    let inner = null;

    if (builder) {
      const prevEnv = window.charEnvMap;
      try {
        if (useEnvMap) window.charEnvMap = useEnvMap;
        inner = builder(charData, !!isEvolved, useEnvMap || window.charEnvMap);
      } catch (err) {
        console.warn('Karakter fallback untuk:', charData?.id, err);
      } finally {
        window.charEnvMap = prevEnv;
      }
    }

    if (!inner) {
      inner = new THREE.Group();
      const mat = new THREE.MeshStandardMaterial({ color: charData?.hex || 0xef4444, roughness: 0.3 });
      const body = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.9, 16), mat); body.position.y = 0.45;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.25, 16, 12), mat); head.position.y = 0.96;
      inner.add(body, head);
    }

    inner.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(inner);
    const sz = new THREE.Vector3(), ctr = new THREE.Vector3();
    box.getSize(sz); box.getCenter(ctr);

    const maxDim = Math.max(sz.y, sz.x * 0.85, sz.z * 0.85, 0.5);
    const sc = targetHeight / maxDim;
    inner.scale.multiplyScalar(sc);
    inner.position.set(-ctr.x * sc, -box.min.y * sc + (ownerColorHex !== null ? 0.08 : 0), -ctr.z * sc);

    let baseDisk = null;
    if (ownerColorHex !== null) {
      // Cincin warna tipis di lantai (tetap menempel di papan saat karakter lompat/terbang!)
      baseDisk = new THREE.Mesh(
        new THREE.RingGeometry(0.32, 0.48, 22),
        new THREE.MeshBasicMaterial({ color: ownerColorHex, side: THREE.DoubleSide, transparent: true, opacity: 0.90 })
      );
      baseDisk.rotation.x = -Math.PI / 2;
      baseDisk.position.y = 0.025;
      wrapper.add(baseDisk);
    }
    inner.userData._baseY = inner.position.y;
    inner.userData._baseScale = inner.scale.clone();

    // Teruskan seluruh rig Ular Tangga (armL, legL, wingL, _wingL, wheels, snowboard, dll.) ke wrapper!
    Object.keys(inner.userData || {}).forEach(k => {
      wrapper.userData[k] = inner.userData[k];
    });
    wrapper.userData.charInner = inner;
    wrapper.userData.baseDisk = baseDisk;
    wrapper.userData.charData = charData;
    wrapper.add(inner);
    return wrapper;
  }

  // -----------------------------------------------------------------------
  // PICKER 3D INTERAKTIF (PREVIEW TERPISAH DENGAN ENVMAP SENDIRI!)
  // -----------------------------------------------------------------------
  let pScene = null, pCam = null, pRend = null, pEnvMap = null;
  let pickerCharIdx = 0, pickerCat = 'all', pickerEvo = false;
  let pDragX = null, pUserRotY = 0;
  let onConfirmCb = null;

  function initPicker3D() {
    if (pRend) return;
    const canvas = document.getElementById('mono-picker-canvas');
    pScene = new THREE.Scene();
    pCam = new THREE.PerspectiveCamera(38, 1.8, 0.1, 30);
    pCam.position.set(0, 1.48, 3.65); pCam.lookAt(0, 0.86, 0);

    pRend = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    pRend.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    pRend.toneMapping = THREE.ACESFilmicToneMapping;
    pEnvMap = makeStudioEnv(pRend); // EnvMap KHUSUS konteks WebGL picker (anti-hitam!)

    pScene.add(new THREE.AmbientLight(0xffffff, 0.82));
    pScene.add(new THREE.HemisphereLight(0xffffff, 0x94a3b8, 0.55));
    const dl = new THREE.DirectionalLight(0xfffbeb, 0.95); dl.position.set(4, 7, 5); pScene.add(dl);

    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.08, 0.14, 24), new THREE.MeshLambertMaterial({ color: 0xe0f2fe }));
    pod.position.y = -0.07;
    pScene.add(pod);

    canvas.addEventListener('pointerdown', (e) => { pDragX = e.clientX; });
    window.addEventListener('pointermove', (e) => {
      if (pDragX === null || !window.isCharPickerOpen) return;
      const dx = e.clientX - pDragX; pDragX = e.clientX;
      pUserRotY += dx * 0.015;
      if (window.previewMesh) window.previewMesh.rotation.y = pUserRotY;
    });
    window.addEventListener('pointerup', () => { pDragX = null; });

    function pLoop() {
      requestAnimationFrame(pLoop);
      if (window.isCharPickerOpen && window.previewMesh) {
        if (pDragX === null) { pUserRotY += 0.016; window.previewMesh.rotation.y = pUserRotY; }
        pRend.render(pScene, pCam);
      }
    }
    pLoop();
  }

  function renderPickerLists() {
    const chars = getAll();
    const catBox = document.getElementById('mono-picker-cats');
    catBox.innerHTML = '';
    CAT_DEFS.forEach(d => {
      const list = d.key === 'all' ? chars : chars.filter(c => getCategoryKey(c) === d.key);
      if (!list.length) return;
      const active = pickerCat === d.key;
      const b = document.createElement('button'); b.type = 'button';
      b.className = `btn-juicy px-2.5 py-1 rounded-full text-[11px] font-black whitespace-nowrap border-2 ${
        active ? 'bg-indigo-600 text-white border-white shadow' : 'bg-white text-indigo-900 border-sky-200'
      }`;
      b.textContent = `${d.label} (${list.length})`;
      b.onclick = () => {
        playClick();
        pickerCat = d.key;
        const fl = getFilteredIndices(pickerCat);
        if (!fl.includes(pickerCharIdx)) pickerCharIdx = fl[0];
        updatePickerDisplay();
      };
      catBox.appendChild(b);
    });

    const thumbsBox = document.getElementById('mono-picker-thumbs');
    thumbsBox.innerHTML = '';
    getFilteredIndices(pickerCat).forEach(idx => {
      const ch = chars[idx];
      const active = idx === pickerCharIdx;
      const b = document.createElement('button'); b.type = 'button';
      b.className = `btn-juicy p-1.5 rounded-xl border-2 flex flex-col items-center justify-center text-center transition ${
        active ? 'bg-amber-100 border-amber-500 ring-2 ring-amber-300 scale-105' : 'bg-white border-slate-200 hover:border-sky-300'
      }`;
      b.innerHTML = `
        <span class="text-xl leading-none">${ch.emoji}</span>
        <span class="text-[9px] font-black text-slate-800 truncate w-full mt-0.5">${ch.defaultName || ch.label}</span>
      `;
      b.onclick = () => { playClick(); pickerCharIdx = idx; updatePickerDisplay(); };
      thumbsBox.appendChild(b);
    });
  }

  function updatePickerDisplay() {
    const chars = getAll();
    const filtered = getFilteredIndices(pickerCat);
    const ch = chars[pickerCharIdx] || chars[0];
    initPicker3D();

    const rect = document.getElementById('mono-picker-canvas').parentElement.getBoundingClientRect();
    if (rect.width > 0) {
      pRend.setSize(rect.width, rect.height, false);
      pCam.aspect = rect.width / rect.height;
      pCam.updateProjectionMatrix();
    }
    if (window.previewMesh) pScene.remove(window.previewMesh);
    window.previewEvolved = pickerEvo;
    window.previewMesh = buildNormalizedMesh(ch, pickerEvo, 1.78, null, pEnvMap);
    window.previewMesh.rotation.y = pUserRotY;
    pScene.add(window.previewMesh);

    const pos = Math.max(0, filtered.indexOf(pickerCharIdx)) + 1;
    document.getElementById('mono-picker-name').textContent = `${ch.emoji} ${ch.label}`;
    document.getElementById('mono-picker-skill').textContent = ch.skillText || '🎭 Karakter 3D Siap Main Monopoli';
    document.getElementById('mono-picker-evo').textContent = ch.evoName ? `🌟 Evolusi: ${ch.evoName}` : '✨ Mode Normal / Evolusi 3D';
    document.getElementById('mono-picker-count').textContent = `${pos} / ${filtered.length}`;

    const evoBtn = document.getElementById('btn-mp-evo');
    evoBtn.textContent = pickerEvo ? '✨ Mode Normal' : '⚡ Lihat Evolusi';
    evoBtn.className = pickerEvo
      ? 'btn-juicy absolute top-2 right-2 bg-gradient-to-r from-indigo-500 to-purple-600 text-white text-[11px] font-black px-2.5 py-1 rounded-full border-2 border-white shadow'
      : 'btn-juicy absolute top-2 right-2 bg-gradient-to-r from-amber-400 to-orange-500 text-white text-[11px] font-black px-2.5 py-1 rounded-full border-2 border-white shadow';

    renderPickerLists();
  }

  function openPicker(slotIdx, currentCharIdx, isEvolved, onConfirm) {
    playClick();
    const chars = getAll();
    pickerCharIdx = Math.max(0, Math.min(chars.length - 1, currentCharIdx || 0));
    pickerEvo = !!isEvolved;
    pickerCat = 'all';
    pUserRotY = 0;
    onConfirmCb = onConfirm;
    window.isCharPickerOpen = true;
    document.getElementById('mono-picker-title').textContent = `Pilih Karakter Pemain ${slotIdx + 1}`;
    document.getElementById('mono-picker-modal').classList.remove('hidden');
    requestAnimationFrame(updatePickerDisplay);
  }

  function bindPickerControls() {
    const prev = document.getElementById('btn-mp-prev');
    const next = document.getElementById('btn-mp-next');
    const evo  = document.getElementById('btn-mp-evo');
    const cls  = document.getElementById('btn-mp-close');
    const ok   = document.getElementById('btn-mp-ok');
    if (!prev || prev.dataset.bound) return;
    prev.dataset.bound = '1';

    prev.onclick = () => {
      playClick();
      const list = getFilteredIndices(pickerCat);
      pickerCharIdx = list[(Math.max(0, list.indexOf(pickerCharIdx)) - 1 + list.length) % list.length];
      updatePickerDisplay();
    };
    next.onclick = () => {
      playClick();
      const list = getFilteredIndices(pickerCat);
      pickerCharIdx = list[(Math.max(0, list.indexOf(pickerCharIdx)) + 1) % list.length];
      updatePickerDisplay();
    };
    evo.onclick = () => { playClick(); pickerEvo = !pickerEvo; updatePickerDisplay(); };
    cls.onclick = () => {
      playClick(); window.isCharPickerOpen = false;
      document.getElementById('mono-picker-modal').classList.add('hidden');
    };
    ok.onclick = () => {
      playClick(); window.isCharPickerOpen = false;
      document.getElementById('mono-picker-modal').classList.add('hidden');
      if (typeof onConfirmCb === 'function') onConfirmCb(pickerCharIdx, pickerEvo);
    };
  }

  return {
    CAT_DEFS,
    getAll,
    getCategoryKey,
    getFilteredIndices,
    makeStudioEnv,
    buildNormalizedMesh,
    openPicker,
    bindPickerControls
  };
})();
