/* js/about.js — About page interactions and responsive tagline/nav placement */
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

  // 2. Explore More modal overlay (non-layout-shifting)
  const exploreBtn = document.getElementById('explore-more-btn');
  const modal = document.getElementById('explore-modal');
  const modalClose = document.getElementById('explore-close');
  function setModal(open) {
    if (!modal) return;
    modal.classList.toggle('is-open', open);
    modal.setAttribute('aria-hidden', String(!open));
  }
  exploreBtn?.addEventListener('click', () => setModal(true));
  modalClose?.addEventListener('click', () => setModal(false));
  modal?.addEventListener('click', (e) => { if (e.target === modal) setModal(false); });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      setDrawer(false);
      setModal(false);
    }
  });

  // 3. Keep header tagline & bold 15px nav from ever overlapping across stage widths
  const stage = document.getElementById('stage');
  const header = document.querySelector('.site-header--tagline');
  function layoutHeaderTagline() {
    if (!stage || !header) return;
    const stageW = parseFloat(stage.style.width) || 1440;
    const inline = stageW >= 1840;
    header.classList.toggle('is-inline-tagline', inline);
    if (inline) {
      // Reserve: padding(64) + logos+tagline(~820) + navText(~595) + cta+burger(~220) + margins(48)
      const spare = Math.max(98, stageW - 1747);
      const gap = Math.max(14, Math.min(44, Math.floor(spare / 7)));
      header.style.setProperty('--about-nav-gap', `${gap}px`);
    }
  }
  window.addEventListener('resize', layoutHeaderTagline);
  layoutHeaderTagline();
})();
