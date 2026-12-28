/* js/mobile.js — Mobile-only (<1024px) behaviour. Fully undone when viewport widens >=1024px. */
(function () {
  const MQ = window.matchMedia('(max-width: 1023px)');
  const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const menu = document.getElementById('mobile-menu');
  const menuBtn = document.getElementById('menu-btn');
  const menuClose = document.getElementById('mobile-menu-close');

  let active = false;
  let observer = null;

  // Map desktop PNG assets to smaller responsive WebP srcset below 1024px
  const WEBP_MAP = {
    'assets/hero-robot@2x.png': {
      src: 'assets/webp/hero-robot-640.webp',
      srcset: 'assets/webp/hero-robot-640.webp 640w, assets/webp/hero-robot-960.webp 960w',
      sizes: '(max-width: 599px) 100vw, 720px',
    },
    'assets/wordmark@2x.png': {
      src: 'assets/webp/wordmark-640.webp',
      srcset: 'assets/webp/wordmark-640.webp 640w, assets/webp/wordmark-960.webp 960w',
      sizes: '(max-width: 599px) 92vw, 520px',
    },
    'assets/about-hero-clean.png': {
      src: 'assets/webp/about-hero-640.webp',
      srcset: 'assets/webp/about-hero-640.webp 640w, assets/webp/about-hero-960.webp 644w',
      sizes: '(max-width: 599px) 100vw, 720px',
    },
    'assets/about-quote.png': {
      src: 'assets/webp/about-quote-640.webp',
      srcset: 'assets/webp/about-quote-640.webp 326w',
      sizes: '(max-width: 599px) 92vw, 360px',
      lazy: true,
    },
  };

  const LAZY_BELOW_FOLD_SEL = '.quote-card-img, .mission-leaves, .about-stats-leaves';

  function setMenuOpen(open) {
    if (!menu) return;
    if (open) {
      menu.removeAttribute('hidden');
      // Next frame so opacity transition runs
      requestAnimationFrame(() => {
        menu.classList.add('is-open');
      });
      menu.setAttribute('aria-hidden', 'false');
      menuBtn?.setAttribute('aria-expanded', 'true');
      document.body.classList.add('is-mobile-menu-open');
    } else {
      menu.classList.remove('is-open');
      menu.setAttribute('aria-hidden', 'true');
      menuBtn?.setAttribute('aria-expanded', 'false');
      document.body.classList.remove('is-mobile-menu-open');
      setTimeout(() => {
        if (!menu.classList.contains('is-open')) {
          menu.setAttribute('hidden', '');
        }
      }, REDUCED ? 0 : 210);
    }
  }

  // Intercept hamburger click ONLY below 1024px (desktop drawer stays 100% untouched)
  function onMenuBtnCapture(e) {
    if (!MQ.matches || !menu) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    setMenuOpen(!menu.classList.contains('is-open'));
  }

  menuBtn?.addEventListener('click', onMenuBtnCapture, true);
  menuClose?.addEventListener('click', () => setMenuOpen(false));
  menu?.addEventListener('click', (e) => {
    if (e.target === menu) setMenuOpen(false);
    const link = e.target.closest('a[href]');
    if (link) setMenuOpen(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menu?.classList.contains('is-open')) {
      setMenuOpen(false);
    }
  });

  function clearDesktopInlineHeroStyles() {
    const heroInner = document.querySelector('.hero-left-inner');
    const heroLeft = document.querySelector('.hero-left');
    const heroRobotAnchor = document.getElementById('hero-robot-anchor');
    const robotWrap = document.querySelector('.hero-robot-wrap');
    const particles = document.querySelector('.hero-particles');
    if (heroInner) heroInner.style.removeProperty('transform');
    if (heroLeft) heroLeft.style.removeProperty('padding-top');
    if (heroRobotAnchor) heroRobotAnchor.style.removeProperty('left');
    if (robotWrap) robotWrap.style.removeProperty('transform');
    if (particles) particles.style.removeProperty('transform');
  }

  function applyMobileWebP() {
    document.querySelectorAll('img').forEach((img) => {
      const origSrc = img.dataset.desktopSrc || img.getAttribute('src') || '';
      const entry = WEBP_MAP[origSrc];
      if (!entry) return;
      if (!img.dataset.desktopSrc) {
        img.dataset.desktopSrc = origSrc;
        if (img.hasAttribute('srcset')) img.dataset.desktopSrcset = img.getAttribute('srcset') || '';
        if (img.hasAttribute('sizes')) img.dataset.desktopSizes = img.getAttribute('sizes') || '';
      }
      img.setAttribute('src', entry.src);
      img.setAttribute('srcset', entry.srcset);
      img.setAttribute('sizes', entry.sizes);
      if (entry.lazy) {
        if (!img.dataset.desktopLoading) img.dataset.desktopLoading = img.getAttribute('loading') || '';
        img.setAttribute('loading', 'lazy');
      }
    });
    document.querySelectorAll(LAZY_BELOW_FOLD_SEL).forEach((img) => {
      if (img.dataset.desktopLoading === undefined) {
        img.dataset.desktopLoading = img.getAttribute('loading') || '';
      }
      img.setAttribute('loading', 'lazy');
    });
  }

  function restoreDesktopImages() {
    document.querySelectorAll('img[data-desktop-src]').forEach((img) => {
      img.setAttribute('src', img.dataset.desktopSrc);
      if (img.dataset.desktopSrcset) {
        img.setAttribute('srcset', img.dataset.desktopSrcset);
      } else {
        img.removeAttribute('srcset');
      }
      if (img.dataset.desktopSizes) {
        img.setAttribute('sizes', img.dataset.desktopSizes);
      } else {
        img.removeAttribute('sizes');
      }
    });
    document.querySelectorAll('img[data-desktop-loading]').forEach((img) => {
      if (img.dataset.desktopLoading) {
        img.setAttribute('loading', img.dataset.desktopLoading);
      } else {
        img.removeAttribute('loading');
      }
    });
  }

  function setupScrollReveals() {
    if (REDUCED || !('IntersectionObserver' in window)) return;
    const targets = document.querySelectorAll('.stats-band, .why-join, .pillar-card, .events-panel, .about-pillars, .mission-band, .wwd-intro, .wwd-card, .quote-card');
    if (!targets.length) return;
    document.documentElement.classList.add('m-scroll-ready');
    targets.forEach((el) => el.classList.add('m-reveal'));
    observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          observer?.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -24px 0px' });
    targets.forEach((el) => observer.observe(el));
  }

  function teardownScrollReveals() {
    if (observer) {
      observer.disconnect();
      observer = null;
    }
    document.documentElement.classList.remove('m-scroll-ready');
    document.querySelectorAll('.m-reveal').forEach((el) => {
      el.classList.remove('m-reveal', 'is-in');
    });
  }

  function enableMobile() {
    clearDesktopInlineHeroStyles();
    applyMobileWebP();
    if (!active) {
      active = true;
      setupScrollReveals();
    }
  }

  function disableMobile() {
    if (menu?.classList.contains('is-open')) setMenuOpen(false);
    restoreDesktopImages();
    teardownScrollReveals();
    active = false;
  }

  function sync() {
    if (MQ.matches) {
      enableMobile();
    } else {
      disableMobile();
    }
  }

  window.addEventListener('resize', sync);
  window.addEventListener('orientationchange', sync);
  if (typeof MQ.addEventListener === 'function') {
    MQ.addEventListener('change', sync);
  }
  sync();
})();
