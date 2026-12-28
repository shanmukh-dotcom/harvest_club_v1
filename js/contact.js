/* js/contact.js — Client-side validation (overlay only, zero backend), drawer, and responsive header tagline */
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

  // 2. Contact form validation modal (never changes page height; never claims message was sent)
  const form = document.getElementById('contact-form');
  const modal = document.getElementById('form-modal');
  const modalTitle = document.getElementById('form-modal-title');
  const modalText = document.getElementById('form-modal-text');
  const modalClose = document.getElementById('form-modal-close');

  function showModal(title, text) {
    if (!modal) return;
    if (modalTitle) modalTitle.textContent = title;
    if (modalText) modalText.textContent = text;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
  }
  function closeModal() {
    if (!modal) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
  }
  modalClose?.addEventListener('click', closeModal);
  modal?.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeModal();
      setDrawer(false);
    }
  });

  const nameEl = document.getElementById('cf-name');
  const emailEl = document.getElementById('cf-email');
  const subjectEl = document.getElementById('cf-subject');
  const msgEl = document.getElementById('cf-message');
  const consentEl = document.getElementById('cf-consent');
  const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  [nameEl, emailEl, subjectEl, msgEl].forEach((el) => {
    el?.addEventListener('input', () => el.classList.remove('is-invalid'));
    el?.addEventListener('change', () => el.classList.remove('is-invalid'));
  });

  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    const errors = [];
    if (!nameEl?.value.trim()) { nameEl?.classList.add('is-invalid'); errors.push('Your Name'); }
    if (!emailEl?.value.trim() || !emailRe.test(emailEl.value.trim())) { emailEl?.classList.add('is-invalid'); errors.push('a valid Email'); }
    if (!subjectEl?.value) { subjectEl?.classList.add('is-invalid'); errors.push('Subject'); }
    if (!msgEl?.value.trim()) { msgEl?.classList.add('is-invalid'); errors.push('Message'); }
    if (!consentEl?.checked) { errors.push('consent checkbox'); }

    if (errors.length) {
      showModal('Please check your details', `Please fill in: ${errors.join(', ')}.`);
      return;
    }

    // No backend configured: explicitly inform the user without claiming anything was sent.
    showModal('Not Connected Yet', "Message sending isn't connected yet");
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
      const spare = Math.max(98, stageW - 1747);
      const gap = Math.max(14, Math.min(44, Math.floor(spare / 7)));
      header.style.setProperty('--contact-nav-gap', `${gap}px`);
    }
  }
  window.addEventListener('resize', layoutHeaderTagline);
  layoutHeaderTagline();
})();
