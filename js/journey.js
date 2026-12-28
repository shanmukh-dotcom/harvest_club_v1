/* js/journey.js — Journey page header tagline layout, modal, drawer, and Key Milestones highlight */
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

  // 2. Explore Our Story modal overlay (TODO: link to story page / extra milestone pages when ready)
  const storyBtn = document.getElementById('explore-story-btn');
  const storyModal = document.getElementById('story-modal');
  const storyClose = document.getElementById('story-close');
  function setStoryModal(open) {
    if (!storyModal) return;
    storyModal.classList.toggle('is-open', open);
    storyModal.setAttribute('aria-hidden', String(!open));
  }
  storyBtn?.addEventListener('click', () => setStoryModal(true));
  storyClose?.addEventListener('click', () => setStoryModal(false));
  storyModal?.addEventListener('click', (e) => { if (e.target === storyModal) setStoryModal(false); });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      setDrawer(false);
      setStoryModal(false);
    }
  });

  // 3. Key Milestones carousel highlight navigation (in-place, zero height change)
  // TODO: Replace in-place highlight stepping with real slide sets once extra milestone photos exist
  const cards = [...document.querySelectorAll('.ms-card')];
  const prevBtn = document.getElementById('ms-prev');
  const nextBtn = document.getElementById('ms-next');
  let activeIdx = -1;
  function selectMilestone(idx) {
    activeIdx = (idx + cards.length) % cards.length;
    cards.forEach((c, i) => c.classList.toggle('is-highlighted', i === activeIdx));
  }
  prevBtn?.addEventListener('click', () => selectMilestone(activeIdx <= 0 ? cards.length - 1 : activeIdx - 1));
  nextBtn?.addEventListener('click', () => selectMilestone(activeIdx < 0 ? 0 : activeIdx + 1));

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
      header.style.setProperty('--journey-nav-gap', `${gap}px`);
    }
  }
  window.addEventListener('resize', layoutHeaderTagline);
  layoutHeaderTagline();
})();
