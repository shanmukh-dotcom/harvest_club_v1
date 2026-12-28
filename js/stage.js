// js/stage.js — Fluid Stage Scaler (FULLWIDTH_PATCH.md)
(function() {
  'use strict';
  const root = document.documentElement;

  if (location.search.indexOf('snap=1') !== -1) {
    root.classList.add('snap-mode');
  }
  if (location.search.indexOf('ref=1') !== -1) {
    root.classList.add('ref-mode');
  }

  const fit = () => {
    const k = Math.min(window.innerWidth / 1536, window.innerHeight / 1024);
    root.style.setProperty('--k', k);
    root.style.setProperty('--W', window.innerWidth / k);
    root.style.setProperty('--H', window.innerHeight / k);
  };

  fit();
  window.addEventListener('resize', fit);

  window.__harvestStage = { fit };
})();
