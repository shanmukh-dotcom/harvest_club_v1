/* js/fit.js — Exact 1440x960 canvas fitting (>=1024px) with native responsive flow (<1024px) */
function fit() {
  const stage = document.getElementById('stage');
  if (!stage) return;
  if (window.innerWidth < 1024) {
    stage.style.removeProperty('width');
    stage.style.removeProperty('height');
    stage.style.removeProperty('transform');
    stage.classList.remove('is-tall-stage');
    document.documentElement.classList.add('is-mobile-view');
    document.documentElement.style.setProperty('--stage-scale', '1');
    document.documentElement.style.removeProperty('--nav-gap');
    return;
  }
  document.documentElement.classList.remove('is-mobile-view');
  const s = Math.min(window.innerWidth / 1440, window.innerHeight / 960);
  const stageW = window.innerWidth / s;
  const stageH = window.innerHeight / s;
  stage.style.width = stageW + 'px';
  stage.style.height = stageH + 'px';
  stage.style.transform = `scale(${s})`;
  stage.classList.toggle('is-tall-stage', stageH > 980);
  document.documentElement.style.setProperty('--stage-scale', String(s));
  // Compute nav link gap from actual stage width (capped at 48px, never crowding at 1440 or 1920x1080)
  const navGap = Math.max(10, Math.min(48, Math.round(11 + Math.max(0, stageW - 1440) * 0.072)));
  document.documentElement.style.setProperty('--nav-gap', `${navGap}px`);
}
window.addEventListener('resize', fit);
window.addEventListener('orientationchange', fit);
fit();
