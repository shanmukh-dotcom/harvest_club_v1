/* m/js/mobile.js — Shared /m/ interactions: Join sheet, Intro modal, Connect form, scroll reveal */
(function () {
  const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------------------------------------------------
     1. Screen-width redirect guard back to desktop (>=1024px)
        Never loops: honors ?mobile=1 override.
     --------------------------------------------------------- */
  const params = new URLSearchParams(window.location.search);
  const DESKTOP_MAP = {
    'home.html': '../index.html',
    'story.html': '../about.html',
    'events.html': '../events.html',
    'people.html': '../people.html',
    'connect.html': '../contact.html',
  };
  function maybeRedirectDesktop() {
    if (params.get('mobile') === '1') return;
    if (window.innerWidth >= 1024 && !document.body.dataset.noRedirect) {
      const file = window.location.pathname.split('/').pop() || 'home.html';
      const target = DESKTOP_MAP[file] || '../index.html';
      window.location.replace(target);
    }
  }
  window.addEventListener('resize', maybeRedirectDesktop);
  maybeRedirectDesktop();

  /* ---------------------------------------------------------
     2. 3-Step Join Sheet (X, Esc, outside tap, swipe down, focus trap)
     --------------------------------------------------------- */
  const sheetBackdrop = document.getElementById('m-join-backdrop');
  const sheet = document.getElementById('m-join-sheet');
  const closeBtn = document.getElementById('m-join-close');
  const bars = [...document.querySelectorAll('.m-sheet-bar')];
  const steps = [...document.querySelectorAll('.m-sheet-step')];
  const notice = document.getElementById('m-join-notice');
  let curStep = 0;
  let lastFocus = null;
  let selectedInterests = new Set();

  function showNotice(msg, isError) {
    if (!notice) return;
    notice.textContent = msg;
    notice.classList.toggle('m-sheet-notice--err', !!isError);
    notice.hidden = false;
  }

  function clearNotice() {
    if (!notice) return;
    notice.hidden = true;
    notice.textContent = '';
  }

  function setStep(idx) {
    curStep = idx;
    clearNotice();
    steps.forEach((el, i) => {
      el.hidden = i !== idx;
    });
    bars.forEach((b, i) => {
      b.classList.toggle('is-on', i <= idx && idx < 3);
    });
    sheet?.classList.toggle('is-success', idx === 3);
  }

  function openJoin() {
    if (!sheetBackdrop) return;
    lastFocus = document.activeElement;
    setStep(0);
    sheetBackdrop.removeAttribute('hidden');
    requestAnimationFrame(() => sheetBackdrop.classList.add('is-open'));
    sheetBackdrop.setAttribute('aria-hidden', 'false');
    document.body.classList.add('m-lock');
    setTimeout(() => closeBtn?.focus(), 60);
  }

  function closeJoin() {
    if (!sheetBackdrop) return;
    sheetBackdrop.classList.remove('is-open');
    sheetBackdrop.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('m-lock');
    setTimeout(() => {
      if (!sheetBackdrop.classList.contains('is-open')) {
        sheetBackdrop.setAttribute('hidden', '');
      }
    }, REDUCED ? 0 : 230);
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
  }

  // Every "Join Harvest" button & bottom-bar plus triggers the sheet
  document.querySelectorAll('[data-open-join]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      openJoin();
    });
  });

  closeBtn?.addEventListener('click', closeJoin);
  sheetBackdrop?.addEventListener('click', (e) => {
    if (e.target === sheetBackdrop) closeJoin();
  });

  // Swipe down to close on grab handle / top of sheet
  let startY = null;
  let dragging = false;
  sheet?.addEventListener('touchstart', (e) => {
    if (sheet.scrollTop > 0) return;
    startY = e.touches[0].clientY;
    dragging = true;
  }, { passive: true });
  sheet?.addEventListener('touchmove', (e) => {
    if (!dragging || startY === null) return;
    const dy = e.touches[0].clientY - startY;
    if (dy > 0) {
      sheet.style.transform = `translateY(${Math.min(dy, 260)}px)`;
    }
  }, { passive: true });
  sheet?.addEventListener('touchend', (e) => {
    if (!dragging || startY === null) return;
    const dy = e.changedTouches[0].clientY - startY;
    sheet.style.transform = '';
    dragging = false;
    startY = null;
    if (dy > 90) closeJoin();
  });

  // Keep focus trapped inside sheet while open + Esc closes
  document.addEventListener('keydown', (e) => {
    if (!sheetBackdrop?.classList.contains('is-open')) return;
    if (e.key === 'Escape') {
      closeJoin();
      return;
    }
    if (e.key === 'Tab') {
      const focusables = [...sheet.querySelectorAll('a[href], button:not([disabled]), input, select, textarea')]
        .filter((el) => !el.closest('[hidden]') && el.offsetParent !== null);
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  // Step 2 interest multi-select
  document.querySelectorAll('.m-choice').forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = btn.dataset.choice || btn.textContent.trim();
      const on = btn.classList.toggle('is-selected');
      btn.setAttribute('aria-pressed', String(on));
      if (on) selectedInterests.add(val);
      else selectedInterests.delete(val);
    });
  });

  // Step navigation buttons
  document.querySelectorAll('[data-join-next]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (curStep === 0) {
        const name = (document.getElementById('m-join-name')?.value || '').trim();
        const email = (document.getElementById('m-join-email')?.value || '').trim();
        if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          showNotice('Please enter your name and a valid email address.', true);
          return;
        }
        setStep(1);
      } else if (curStep === 1) {
        if (!selectedInterests.size) {
          showNotice('Pick at least one area you want to grow in.', true);
          return;
        }
        setStep(2);
      } else if (curStep === 2) {
        const year = (document.getElementById('m-join-year')?.value || '').trim();
        const branch = (document.getElementById('m-join-branch')?.value || '').trim();
        if (!year || !branch) {
          showNotice('Please fill in both your year and branch.', true);
          return;
        }
        // TODO: POST entry to real backend API; ONLY call setStep(3) ("YOU'RE PLANTED.") after real save succeeds.
        showNotice("Sign-ups aren't open yet — no backend is connected to save your entry.", false);
      }
    });
  });

  document.querySelectorAll('[data-join-back]').forEach((btn) => {
    btn.addEventListener('click', () => setStep(Math.max(0, curStep - 1)));
  });

  /* ---------------------------------------------------------
     3. Intro Video Modal (Home)
     --------------------------------------------------------- */
  const introBackdrop = document.getElementById('m-intro-backdrop');
  const introOpen = document.querySelector('[data-open-intro]');
  const introClose = document.getElementById('m-intro-close');
  function setIntro(open) {
    if (!introBackdrop) return;
    if (open) {
      introBackdrop.removeAttribute('hidden');
      requestAnimationFrame(() => introBackdrop.classList.add('is-open'));
      introBackdrop.setAttribute('aria-hidden', 'false');
      document.body.classList.add('m-lock');
    } else {
      introBackdrop.classList.remove('is-open');
      introBackdrop.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('m-lock');
      setTimeout(() => {
        if (!introBackdrop.classList.contains('is-open')) introBackdrop.setAttribute('hidden', '');
      }, REDUCED ? 0 : 210);
    }
  }
  introOpen?.addEventListener('click', () => setIntro(true));
  introClose?.addEventListener('click', () => setIntro(false));
  introBackdrop?.addEventListener('click', (e) => {
    if (e.target === introBackdrop) setIntro(false);
  });

  /* ---------------------------------------------------------
     4. Connect Page Tabs & Form Validation (honest backend status)
     --------------------------------------------------------- */
  const tabs = [...document.querySelectorAll('.m-pill-tab')];
  const connectTopic = document.getElementById('m-connect-topic');
  const connectTextarea = document.getElementById('m-c-message');
  const TAB_PLACEHOLDERS = {
    Join: 'Tell us why you want to join HARVEST',
    Partner: 'Tell us about your organization or idea',
    Ask: 'What would you like to ask?',
  };
  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const topic = tab.dataset.topic || tab.textContent.trim();
      tabs.forEach((t) => {
        const on = t === tab;
        t.classList.toggle('is-active', on);
        t.setAttribute('aria-selected', String(on));
      });
      if (connectTopic) connectTopic.value = topic;
      if (connectTextarea && TAB_PLACEHOLDERS[topic]) {
        connectTextarea.placeholder = TAB_PLACEHOLDERS[topic];
      }
    });
  });

  const connectForm = document.getElementById('m-connect-form');
  const connectMsg = document.getElementById('m-connect-msg');
  connectForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = (document.getElementById('m-c-name')?.value || '').trim();
    const email = (document.getElementById('m-c-email')?.value || '').trim();
    const message = (document.getElementById('m-c-message')?.value || '').trim();
    const missing = [];
    if (!name) missing.push('Your name');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) missing.push('a valid email');
    if (!message) missing.push('Your message');
    if (!connectMsg) return;
    if (missing.length) {
      connectMsg.className = 'm-form-msg m-form-msg--error';
      connectMsg.textContent = `Please enter: ${missing.join(', ')}.`;
      connectMsg.hidden = false;
      return;
    }
    // TODO: connect real form submission endpoint
    connectMsg.className = 'm-form-msg m-form-msg--info';
    connectMsg.textContent = "Message sending isn't connected yet.";
    connectMsg.hidden = false;
  });

  /* ---------------------------------------------------------
     5. Gentle Fade & Rise on Scroll (reduced-motion aware)
     --------------------------------------------------------- */
  if (!REDUCED && 'IntersectionObserver' in window) {
    const fades = document.querySelectorAll('.m-fade');
    if (fades.length) {
      document.documentElement.classList.add('m-anim');
      const io = new IntersectionObserver((entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add('is-in');
            io.unobserve(en.target);
          }
        });
      }, { threshold: 0.08, rootMargin: '0px 0px -20px 0px' });
      fades.forEach((el) => io.observe(el));
    }
  }
})();
