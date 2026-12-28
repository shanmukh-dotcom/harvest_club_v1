/* js/gallery.js — Gallery filtering, lightbox, video TODO modal, drawer, and responsive tagline */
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

  // 2. Lightbox overlay (click tile -> open; close via X, Esc, or click outside)
  const lightbox = document.getElementById('lightbox');
  const lbImg = document.getElementById('lightbox-img');
  const lbTitle = document.getElementById('lightbox-title');
  const lbCaption = document.getElementById('lightbox-caption');
  const lbClose = document.getElementById('lightbox-close');
  function openLightbox(tile) {
    if (!lightbox || !lbImg) return;
    lbImg.hidden = false;
    lbImg.src = tile.dataset.img || '';
    lbImg.alt = tile.querySelector('img')?.alt || tile.dataset.title || '';
    if (lbTitle) lbTitle.textContent = tile.dataset.title || '';
    if (lbCaption) lbCaption.textContent = tile.dataset.caption || '';
    lightbox.classList.add('is-open');
    lightbox.setAttribute('aria-hidden', 'false');
  }
  function closeLightbox() {
    if (!lightbox) return;
    lightbox.classList.remove('is-open');
    lightbox.setAttribute('aria-hidden', 'true');
    if (lbImg) { lbImg.hidden = true; lbImg.removeAttribute('src'); }
  }
  lbClose?.addEventListener('click', closeLightbox);
  lightbox?.addEventListener('click', (e) => { if (e.target === lightbox) closeLightbox(); });

  // 3. Video TODO modal
  const videoBtn = document.getElementById('video-btn');
  const videoModal = document.getElementById('video-modal');
  const videoClose = document.getElementById('video-close');
  function setVideoModal(open) {
    if (!videoModal) return;
    videoModal.classList.toggle('is-open', open);
    videoModal.setAttribute('aria-hidden', String(!open));
  }
  videoBtn?.addEventListener('click', () => setVideoModal(true));
  videoClose?.addEventListener('click', () => setVideoModal(false));
  videoModal?.addEventListener('click', (e) => { if (e.target === videoModal) setVideoModal(false); });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeLightbox();
      setVideoModal(false);
      setDrawer(false);
    }
  });

  // 4. Filter chips + search + year & category dropdowns (grid height never changes)
  const chips = [...document.querySelectorAll('.g-chip')];
  const searchInput = document.getElementById('gallery-search');
  const yearSelect = document.getElementById('filter-year');
  const catSelect = document.getElementById('filter-cat');
  const tiles = [...document.querySelectorAll('.g-tile')];
  const emptyMsg = document.getElementById('gallery-empty');
  let activeChip = 'all';

  tiles.forEach((tile) => {
    tile.addEventListener('click', () => openLightbox(tile));
  });

  function applyFilters() {
    const q = (searchInput?.value || '').trim().toLowerCase();
    const yr = yearSelect?.value || 'all';
    const catDrop = catSelect?.value || 'all';
    let shown = 0;

    tiles.forEach((tile) => {
      const cat = tile.dataset.cat || '';
      const year = tile.dataset.year || '';
      const text = `${tile.dataset.title || ''} ${tile.dataset.caption || ''} ${cat} ${year}`.toLowerCase();
      const chipOk = activeChip === 'all' || cat === activeChip;
      const dropOk = catDrop === 'all' || cat === catDrop;
      const yrOk = yr === 'all' || year === yr;
      const qOk = !q || text.includes(q);
      const show = chipOk && dropOk && yrOk && qOk;
      tile.hidden = !show;
      if (show) shown++;
    });

    if (emptyMsg) emptyMsg.hidden = shown > 0;
  }

  chips.forEach((chip) => {
    chip.addEventListener('click', () => {
      activeChip = chip.dataset.filter || 'all';
      if (catSelect) catSelect.value = activeChip;
      chips.forEach((c) => {
        const on = c === chip;
        c.classList.toggle('is-active', on);
        c.setAttribute('aria-selected', String(on));
      });
      applyFilters();
    });
  });

  catSelect?.addEventListener('change', () => {
    activeChip = catSelect.value;
    chips.forEach((c) => {
      const on = (c.dataset.filter || 'all') === activeChip;
      c.classList.toggle('is-active', on);
      c.setAttribute('aria-selected', String(on));
    });
    applyFilters();
  });

  yearSelect?.addEventListener('change', applyFilters);
  searchInput?.addEventListener('input', applyFilters);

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
      header.style.setProperty('--gallery-nav-gap', `${gap}px`);
    }
  }
  window.addEventListener('resize', layoutHeaderTagline);
  layoutHeaderTagline();
})();
