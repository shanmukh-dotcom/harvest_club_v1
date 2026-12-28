/* js/home.js — Home page interactions (non-layout-shifting) */
(function () {
  // 1. Hamburger navigation drawer overlay
  const menuBtn = document.getElementById('menu-btn');
  const drawer = document.getElementById('nav-drawer');
  const drawerClose = document.getElementById('drawer-close');
  function setDrawer(open) {
    if (!drawer) return;
    drawer.classList.toggle('is-open', open);
    drawer.setAttribute('aria-hidden', String(!open));
    menuBtn?.setAttribute('aria-expanded', String(open));
  }
  menuBtn?.addEventListener('click', () => setDrawer(true));
  drawerClose?.addEventListener('click', () => setDrawer(false));
  drawer?.addEventListener('click', (e) => { if (e.target === drawer) setDrawer(false); });

  // 2. Watch Intro overlay (TODO: wire real intro video URL once provided)
  const watchBtn = document.getElementById('watch-intro-btn');
  const modal = document.getElementById('intro-modal');
  const modalClose = document.getElementById('intro-close');
  function setModal(open) {
    if (!modal) return;
    modal.classList.toggle('is-open', open);
    modal.setAttribute('aria-hidden', String(!open));
  }
  watchBtn?.addEventListener('click', () => setModal(true));
  modalClose?.addEventListener('click', () => setModal(false));
  modal?.addEventListener('click', (e) => { if (e.target === modal) setModal(false); });

  // Escape key closes overlays
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      setDrawer(false);
      setModal(false);
    }
  });

  // 3. Upcoming Events pagination dots (TODO: supply extra event pages when available)
  //    Dots rotate highlight every 4s (pauses on hover, respects prefers-reduced-motion)
  const dots = [...document.querySelectorAll('.event-dot')];
  const eventRows = [...document.querySelectorAll('.event-row')];
  const eventsPanel = document.querySelector('.events-panel');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let activeDot = 0;

  function setActiveDot(idx, showRowHighlight) {
    activeDot = ((idx % dots.length) + dots.length) % dots.length;
    dots.forEach((d, i) => {
      const on = i === activeDot;
      d.classList.toggle('is-active', on);
      d.setAttribute('aria-selected', String(on));
    });
    eventRows.forEach((r, i) => {
      r.classList.toggle('is-highlighted', showRowHighlight && i === (activeDot % eventRows.length));
    });
  }

  dots.forEach((dot, idx) => {
    dot.addEventListener('click', () => {
      setActiveDot(idx, true);
    });
  });

  if (!reducedMotion && dots.length > 1) {
    let paused = false;
    eventsPanel?.addEventListener('pointerenter', () => { paused = true; eventRows.forEach((r) => r.classList.remove('is-highlighted')); });
    eventsPanel?.addEventListener('pointerleave', () => { paused = false; });
    setInterval(() => {
      if (!paused) setActiveDot(activeDot + 1, true);
    }, 4000);
  }

  // 4. Wide-window hero layout: scale left block up to 1.15x (if it fits above stats),
  //    move robot ~120px further right with >=24px right margin, overlap bottom under stats band,
  //    and reveal right circuit continuation.
  const stage = document.getElementById('stage');
  const heroLeft = document.querySelector('.hero-left');
  const heroInner = document.querySelector('.hero-left-inner');
  const heroRobotAnchor = document.getElementById('hero-robot-anchor');
  const heroCircuits = document.getElementById('hero-right-circuits');
  const RAIL_W = 105;
  const BASE_LEFT_H = 379;

  function layoutHero() {
    if (!stage || !heroLeft || !heroInner || !heroRobotAnchor) return;
    const stageW = parseFloat(stage.style.width) || 1440;
    const stageH = parseFloat(stage.style.height) || 960;
    stage.classList.toggle('is-compact-cards', stageW < 1560);
    const effectiveStageH = stage.classList.contains('is-tall-stage') ? 960 : stageH;
    const heroH = Math.max(438, effectiveStageH - 96 - 116 - 310);
    const robotH = heroH + 20; // overlaps 10px under stats band so parallax never shows a gap
    const robotW = robotH * (1440 / 980);

    if (stageW <= 1440) {
      heroInner.style.transform = 'none';
      heroLeft.style.paddingTop = '28px';
      const robotStageX = Math.round(stageW - robotW - 24);
      heroRobotAnchor.style.left = `${robotStageX - RAIL_W}px`;
      if (heroCircuits) heroCircuits.style.opacity = '0';
      return;
    }

    // Scale left hero up to 1.15x only while it fits comfortably above the stats band
    const widthScale = 1 + Math.min(1, (stageW - 1440) / 360) * 0.15;
    const heightSafeScale = (heroH - 30) / BASE_LEFT_H;
    const scale = Math.max(1, Math.min(1.15, widthScale, heightSafeScale));
    const scaledH = BASE_LEFT_H * scale;
    const topPad = Math.max(14, Math.round((heroH - scaledH) * 0.52));
    heroInner.style.transform = `scale(${scale.toFixed(4)})`;
    heroLeft.style.paddingTop = `${topPad}px`;

    // Move robot ~120px right of previous 52.5% anchor, keeping >=24px right margin
    const targetLeft = Math.round(stageW * 0.525) + 120;
    const maxLeft = Math.round(stageW - robotW - 24);
    const robotStageX = Math.max(700, Math.min(maxLeft, targetLeft));
    heroRobotAnchor.style.left = `${robotStageX - RAIL_W}px`;

    if (heroCircuits) {
      const robotStageRight = robotStageX + robotW;
      const rightGap = stageW - robotStageRight;
      if (rightGap > 18) {
        heroCircuits.style.left = `${Math.round(robotStageRight - RAIL_W - 14)}px`;
        heroCircuits.style.opacity = String(Math.min(1, rightGap / 90));
      } else {
        heroCircuits.style.opacity = '0';
      }
    }
  }

  window.addEventListener('resize', layoutHero);
  layoutHero();
})();
