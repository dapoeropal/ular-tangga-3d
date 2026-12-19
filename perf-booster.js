// =========================================================================
// PERF-BOOSTER.JS — MODE RINGAN / HD OTOMATIS UNTUK HP (ANTI-LAG & ADEM)
// =========================================================================
(function applyPerformanceBooster() {
  if (window.__UT3D_PERF_BOOSTER_LOADED) return;
  window.__UT3D_PERF_BOOSTER_LOADED = true;

  const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || window.innerWidth <= 900;
  let perfMode = (() => {
    try {
      const saved = localStorage.getItem('ut3d_perf_mode');
      if (saved === 'ringan' || saved === 'hd') return saved;
    } catch (e) {}
    return isMobile ? 'ringan' : 'hd';
  })();

  let origSetPixelRatio = null;

  function patchRendererPixelRatio() {
    if (typeof renderer === 'undefined' || !renderer || origSetPixelRatio) return;
    origSetPixelRatio = renderer.setPixelRatio.bind(renderer);
    renderer.setPixelRatio = function (val) {
      const cap = perfMode === 'ringan' ? 1.0 : Math.min(window.devicePixelRatio || 1, 1.5);
      return origSetPixelRatio(Math.min(val || 1, cap));
    };
  }

  function applyPerfMode(silent = true) {
    patchRendererPixelRatio();
    const isLight = perfMode === 'ringan';

    if (typeof renderer !== 'undefined' && renderer) {
      const targetPR = isLight ? 1.0 : Math.min(window.devicePixelRatio || 1, 1.5);
      if (origSetPixelRatio) origSetPixelRatio(targetPR);
      else renderer.setPixelRatio(targetPR);

      if (renderer.shadowMap) {
        renderer.shadowMap.enabled = !isLight;
        renderer.shadowMap.needsUpdate = true;
      }
      renderer.setSize(window.innerWidth, window.innerHeight, false);
    }

    if (typeof scene !== 'undefined' && scene) {
      // Matikan shadow pada lampu saat Mode Ringan (hemat 1x full render pass per frame!)
      scene.traverse(obj => {
        if (obj.isLight && obj.castShadow !== undefined) {
          if (obj.userData._origCastShadow === undefined) obj.userData._origCastShadow = obj.castShadow;
          obj.castShadow = isLight ? false : obj.userData._origCastShadow;
        }
      });

      // Sembunyikan hujan/salju/cuaca berat saat Mode Ringan
      const weather = scene.getObjectByName('ut3d_dynamic_weather');
      if (weather) weather.visible = !isLight;
    }

    // Kurangi 50% partikel melayang di latar belakang saat Mode Ringan
    if (typeof ambientParticles !== 'undefined' && Array.isArray(ambientParticles)) {
      ambientParticles.forEach((p, idx) => {
        if (p) p.visible = isLight ? (idx % 2 === 0) : true;
      });
    }

    window.__UT3D_LIGHT_MODE = isLight;
    updatePerfButtons();
    if (!silent && typeof showToast === 'function') {
      showToast(isLight ? '⚡ Mode Ringan AKTIF — Lebih lancar & adem di HP!' : '✨ Mode Grafik HD AKTIF — Bayangan & cuaca penuh!');
    }
  }

  function togglePerfMode() {
    if (typeof sfx !== 'undefined' && sfx.playClick) sfx.playClick();
    perfMode = perfMode === 'ringan' ? 'hd' : 'ringan';
    try { localStorage.setItem('ut3d_perf_mode', perfMode); } catch (e) {}
    applyPerfMode(false);
  }

  function updatePerfButtons() {
    const isLight = perfMode === 'ringan';
    const hudBtn = document.getElementById('btn-perf-mode');
    if (hudBtn) {
      hudBtn.innerHTML = isLight
        ? '<span>⚡</span><span class="hidden sm:inline">Ringan</span>'
        : '<span>✨</span><span class="hidden sm:inline">HD</span>';
      hudBtn.className = isLight
        ? 'btn-juicy bg-gradient-to-b from-emerald-400 to-teal-600 text-white px-2.5 sm:px-3 h-10 sm:h-11 rounded-2xl border-2 border-white flex items-center gap-1 font-extrabold text-xs sm:text-sm'
        : 'btn-juicy bg-gradient-to-b from-amber-400 to-orange-500 text-white px-2.5 sm:px-3 h-10 sm:h-11 rounded-2xl border-2 border-white flex items-center gap-1 font-extrabold text-xs sm:text-sm';
    }
    const setupBtn = document.getElementById('btn-perf-setup');
    if (setupBtn) {
      setupBtn.textContent = isLight ? '⚡ Grafik: Ringan (Lancar)' : '✨ Grafik: HD (Penuh)';
      setupBtn.className = isLight
        ? 'btn-juicy px-2.5 py-1 rounded-full text-[11px] font-black bg-emerald-100 text-emerald-900 border border-emerald-300'
        : 'btn-juicy px-2.5 py-1 rounded-full text-[11px] font-black bg-amber-100 text-amber-900 border border-amber-300';
    }
  }

  function injectPerfButtons() {
    if (!document.getElementById('btn-perf-mode')) {
      const soundBtn = document.getElementById('btn-sound');
      if (soundBtn && soundBtn.parentElement) {
        const b = document.createElement('button');
        b.id = 'btn-perf-mode';
        b.type = 'button';
        b.title = 'Ganti Grafik Ringan / HD';
        b.onclick = togglePerfMode;
        soundBtn.parentElement.insertBefore(b, soundBtn);
      }
    }
    if (!document.getElementById('btn-perf-setup')) {
      const lenCard = document.getElementById('ut-board-length-card');
      if (lenCard) {
        const row = document.createElement('div');
        row.className = 'flex items-center justify-between pt-1 border-t border-emerald-100';
        row.innerHTML = `<span class="text-[11px] font-extrabold text-slate-600">🚀 Performa HP:</span>`;
        const b = document.createElement('button');
        b.id = 'btn-perf-setup';
        b.type = 'button';
        b.onclick = togglePerfMode;
        row.appendChild(b);
        lenCard.appendChild(row);
      }
    }
    updatePerfButtons();
  }

  if (typeof applyTheme === 'function') {
    const _origApplyThemePerf = applyTheme;
    applyTheme = function (themeId) {
      _origApplyThemePerf(themeId);
      setTimeout(() => applyPerfMode(true), 80);
    };
  }

  window.addEventListener('load', () => {
    setTimeout(() => {
      injectPerfButtons();
      applyPerfMode(true);
    }, 520);
  });

  window.togglePerfMode = togglePerfMode;
})();
