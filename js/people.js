/* js/people.js — People page carousels (in-place highlight), modals, drawer, and responsive tagline */
(function () {
  // 1. Navigation drawer overlay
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

  // 2. Placeholder modal for View All / Explore Our Legacy (no invented people)
  const modal = document.getElementById('people-modal');
  const modalTitle = document.getElementById('people-modal-title');
  const modalText = document.getElementById('people-modal-text');
  const modalClose = document.getElementById('people-close');
  function openModal(title, text) {
    if (!modal) return;
    if (modalTitle) modalTitle.textContent = title;
    if (modalText) modalText.textContent = text;
    modal.classList.toggle('is-open', true);
    modal.setAttribute('aria-hidden', 'false');
  }
  function closeModal() {
    if (!modal) return;
    modal.classList.toggle('is-open', false);
    modal.setAttribute('aria-hidden', 'true');
  }
  document.getElementById('core-view-all')?.addEventListener('click', () => {
    openModal('Core Team Directory', 'Additional team members placeholder (TODO: add full roster once supplied).');
  });
  document.getElementById('explore-legacy-btn')?.addEventListener('click', () => {
    openModal('HARVEST Legacy Archive', 'Alumni leadership archive placeholder (TODO: add earlier cohorts once supplied).');
  });
  modalClose?.addEventListener('click', closeModal);
  modal?.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      setDrawer(false);
      closeModal();
    }
  });

  // 3. Core Team carousel (in-place highlight, zero invented people)
  const coreCards = [...document.querySelectorAll('.core-card')];
  const coreDots = [...document.querySelectorAll('[data-core-dot]')];
  let coreIdx = -1;
  function selectCore(idx) {
    coreIdx = (idx + coreCards.length) % coreCards.length;
    coreCards.forEach((c, i) => c.classList.toggle('is-highlighted', i === coreIdx));
    const dotIdx = coreIdx % coreDots.length;
    coreDots.forEach((d, i) => d.classList.toggle('is-active', i === dotIdx));
  }
  document.getElementById('core-prev')?.addEventListener('click', () => selectCore(coreIdx <= 0 ? coreCards.length - 1 : coreIdx - 1));
  document.getElementById('core-next')?.addEventListener('click', () => selectCore(coreIdx < 0 ? 0 : coreIdx + 1));
  coreDots.forEach((dot, i) => dot.addEventListener('click', () => selectCore(i)));

  // 4. Legacy carousel (in-place highlight, zero invented people)
  const legCards = [...document.querySelectorAll('.legacy-card')];
  const legDots = [...document.querySelectorAll('[data-leg-dot]')];
  let legIdx = -1;
  function selectLeg(idx) {
    legIdx = (idx + legCards.length) % legCards.length;
    legCards.forEach((c, i) => c.classList.toggle('is-highlighted', i === legIdx));
    const dotIdx = legIdx % legDots.length;
    legDots.forEach((d, i) => d.classList.toggle('is-active', i === dotIdx));
  }
  document.getElementById('legacy-prev')?.addEventListener('click', () => selectLeg(legIdx <= 0 ? legCards.length - 1 : legIdx - 1));
  document.getElementById('legacy-next')?.addEventListener('click', () => selectLeg(legIdx < 0 ? 0 : legIdx + 1));
  legDots.forEach((dot, i) => dot.addEventListener('click', () => selectLeg(i)));

  // 5. Keep header tagline & bold 15px nav from ever overlapping across stage widths
  const stage = document.getElementById('stage');
  const header = document.querySelector('.site-header--tagline');
  function layoutHeaderTagline() {
    if (!stage || !header) return;
    const stageW = parseFloat(stage.style.width) || 1440;
    const inline = stageW >= 1840;
    header.classList.toggle('is-inline-tagline', inline);
    if (inline) {
      const spare = Math.max(98, stageW - 1747);
      const gap = Math.max(14, Math.min(44, Math.floor(spare / 7)));
      header.style.setProperty('--people-nav-gap', `${gap}px`);
    }
  }
  window.addEventListener('resize', layoutHeaderTagline);
  layoutHeaderTagline();
})();
