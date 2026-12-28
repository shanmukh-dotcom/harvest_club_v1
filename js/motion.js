/* js/motion.js — Shared subtle motion system (transform + opacity only, reduced-motion aware) */
(function () {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;

  // 1. Page-load staggered reveal (total <= 1.2s; instant when reduced motion)
  const reveals = [...document.querySelectorAll('.reveal')];
  if (reduced) {
    reveals.forEach((el) => el.classList.add('is-revealed'));
  } else {
    root.classList.add('motion-ready');
    // Assign staggered delays capped so final item finishes within 1.15s
    reveals.forEach((el, idx) => {
      const customDelay = el.getAttribute('data-delay');
      const delay = customDelay !== null ? Number(customDelay) : Math.min(660, idx * 60);
      el.style.transitionDelay = `${delay}ms`;
    });
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        reveals.forEach((el) => el.classList.add('is-revealed'));
      });
    });
  }

  // 2. One-shot stat count-up for any [data-count] element
  function runCountUps() {
    const counters = document.querySelectorAll('[data-count]');
    if (!counters.length) return;
    if (reduced) {
      counters.forEach((el) => {
        el.textContent = `${el.dataset.count}${el.dataset.suffix || ''}`;
      });
      return;
    }
    const duration = 900;
    const startDelay = 260;
    setTimeout(() => {
      const start = performance.now();
      function tick(now) {
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        counters.forEach((el) => {
          const target = Number(el.dataset.count);
          const suffix = el.dataset.suffix || '';
          const val = Math.round(target * eased);
          el.textContent = `${val}${suffix}`;
        });
        if (t < 1) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    }, startDelay);
  }
  runCountUps();

  // 3. Subtle mouse parallax (up to data-parallax px, transform only)
  if (!reduced) {
    const targets = [...document.querySelectorAll('[data-parallax]')].map((el) => ({
      el,
      max: Number(el.dataset.parallax) || 6,
      curX: 0,
      curY: 0,
      dstX: 0,
      dstY: 0,
    }));

    if (targets.length) {
      let rafId = null;
      function update() {
        let moving = false;
        targets.forEach((item) => {
          item.curX += (item.dstX - item.curX) * 0.1;
          item.curY += (item.dstY - item.curY) * 0.1;
          if (Math.abs(item.dstX - item.curX) > 0.04 || Math.abs(item.dstY - item.curY) > 0.04) {
            moving = true;
          } else {
            item.curX = item.dstX;
            item.curY = item.dstY;
          }
          item.el.style.transform = `translate3d(${item.curX.toFixed(2)}px, ${item.curY.toFixed(2)}px, 0)`;
        });
        rafId = moving ? requestAnimationFrame(update) : null;
      }

      window.addEventListener('pointermove', (e) => {
        const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
        const ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
        targets.forEach((item) => {
          item.dstX = Math.max(-item.max, Math.min(item.max, nx * item.max));
          item.dstY = Math.max(-item.max, Math.min(item.max, ny * item.max));
        });
        if (!rafId) rafId = requestAnimationFrame(update);
      }, { passive: true });

      document.addEventListener('pointerleave', () => {
        targets.forEach((item) => {
          item.dstX = 0;
          item.dstY = 0;
        });
        if (!rafId) rafId = requestAnimationFrame(update);
      });
    }
  }
})();
