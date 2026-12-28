/* js/events.js — Events page filtering, search, modals, drawer, and responsive tagline */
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

  // 2. Register Now modal overlay
  const registerBtn = document.getElementById('register-btn');
  const registerModal = document.getElementById('register-modal');
  const registerClose = document.getElementById('register-close');
  function setRegModal(open) {
    if (!registerModal) return;
    registerModal.classList.toggle('is-open', open);
    registerModal.setAttribute('aria-hidden', String(!open));
  }
  registerBtn?.addEventListener('click', () => setRegModal(true));
  registerClose?.addEventListener('click', () => setRegModal(false));
  registerModal?.addEventListener('click', (e) => { if (e.target === registerModal) setRegModal(false); });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      setDrawer(false);
      setRegModal(false);
    }
  });

  // 3. Tabs + Search filtering (zero layout/height change; shows "No events found" when empty)
  const tabs = [...document.querySelectorAll('.ev-tab')];
  const searchInput = document.getElementById('events-search');
  const upcomingRows = [...document.querySelectorAll('.upcoming-row')];
  const pastCards = [...document.querySelectorAll('.past-card')];
  const upcomingEmpty = document.getElementById('upcoming-empty');
  const pastEmpty = document.getElementById('past-empty');
  const viewAllBtn = document.getElementById('view-all-upcoming');
  const exploreEventsBtn = document.getElementById('explore-events-btn');

  let activeFilter = 'all';

  function applyFilters() {
    const q = (searchInput?.value || '').trim().toLowerCase();

    let upVisible = 0;
    upcomingRows.forEach((row) => {
      const catOk = activeFilter === 'all' || row.dataset.category === activeFilter;
      const textOk = !q || (row.dataset.search || '').includes(q) || row.textContent.toLowerCase().includes(q);
      const show = catOk && textOk;
      row.hidden = !show;
      if (show) upVisible++;
    });
    if (upcomingEmpty) upcomingEmpty.hidden = upVisible > 0;

    let pastVisible = 0;
    pastCards.forEach((card) => {
      const catOk = activeFilter === 'all' || card.dataset.category === activeFilter;
      const textOk = !q || (card.dataset.search || '').includes(q) || card.textContent.toLowerCase().includes(q);
      const show = catOk && textOk;
      card.hidden = !show;
      if (show) pastVisible++;
    });
    if (pastEmpty) pastEmpty.hidden = pastVisible > 0;
  }

  function setFilter(filter) {
    activeFilter = filter;
    tabs.forEach((t) => {
      const active = t.dataset.filter === filter;
      t.classList.toggle('is-active', active);
      t.setAttribute('aria-selected', String(active));
    });
    applyFilters();
  }

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => setFilter(tab.dataset.filter || 'all'));
  });
  searchInput?.addEventListener('input', applyFilters);
  viewAllBtn?.addEventListener('click', () => {
    if (searchInput) searchInput.value = '';
    setFilter('all');
  });
  exploreEventsBtn?.addEventListener('click', () => {
    if (searchInput) searchInput.value = '';
    setFilter('all');
  });

  // 4. Keep header tagline & bold 15px nav from ever overlapping across stage widths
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
      header.style.setProperty('--events-nav-gap', `${gap}px`);
    }
  }
  window.addEventListener('resize', layoutHeaderTagline);
  layoutHeaderTagline();
})();
