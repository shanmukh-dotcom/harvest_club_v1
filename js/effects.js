/* js/effects.js — Shared visual polish interactions (zero libraries, 60fps transform+opacity, reduced-motion safe) */
(function () {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(pointer: fine)').matches;

  /* ---------------------------------------------------------
     1. Dark panel texture (faint radial green glow + 3% grain)
        Static visual layer — applies even with reduced motion.
     --------------------------------------------------------- */
  const DARK_SEL = [
    '.stats-band',
    '.events-panel',
    '.mission-band',
    '.numbers-panel',
    '.next-panel',
    '.faculty-band',
    '.why-panel',
    '.message-panel',
    '[data-fx-dark]',
  ].join(',');

  document.querySelectorAll(DARK_SEL).forEach((panel) => {
    if (panel.querySelector(':scope > .fx-dark-tex')) return;
    const tex = document.createElement('span');
    tex.className = 'fx-dark-tex';
    tex.setAttribute('aria-hidden', 'true');
    tex.innerHTML = '<span class="fx-dark-glow"></span><span class="fx-dark-grain"></span>';
    panel.insertBefore(tex, panel.firstChild);
  });

  if (reduced) return;

  /* ---------------------------------------------------------
     2. One-shot light sweep across green headline word / hero wordmark
     --------------------------------------------------------- */
  const SWEEP_SEL = '.hero-wordmark-wrap, .why-join-title .green, [data-fx-sweep]';
  document.querySelectorAll(SWEEP_SEL).forEach((el) => {
    if (el.querySelector(':scope > .fx-sweep-band')) return;
    el.classList.add('fx-sweep-host');
    const band = document.createElement('span');
    band.className = 'fx-sweep-band';
    band.setAttribute('aria-hidden', 'true');
    el.appendChild(band);
  });

  /* ---------------------------------------------------------
     3. Circuit light pulse along hero accent rule (visible at 1440x960+)
     --------------------------------------------------------- */
  document.querySelectorAll('.hero-accent-line').forEach((line) => {
    if (line.querySelector(':scope > .fx-line-pulse')) return;
    const pulse = document.createElement('span');
    pulse.className = 'fx-line-pulse';
    pulse.setAttribute('aria-hidden', 'true');
    line.appendChild(pulse);
  });

  /* Add soft glow halos behind SVG circuit traveling dots if present */
  document.querySelectorAll('.circuit-dot').forEach((dot) => {
    const parent = dot.parentNode;
    if (!parent || dot.dataset.fxHalo === '1') return;
    dot.dataset.fxHalo = '1';
    const halo = dot.cloneNode(false);
    const baseR = parseFloat(dot.getAttribute('r')) || 2.6;
    halo.setAttribute('r', String(baseR * 2.6));
    halo.classList.add('fx-circuit-halo');
    parent.insertBefore(halo, dot);
  });

  /* ---------------------------------------------------------
     4. Smooth page-to-page transition veil (internal .html links)
     --------------------------------------------------------- */
  let veil = document.getElementById('fx-page-veil');
  if (!veil) {
    veil = document.createElement('div');
    veil.id = 'fx-page-veil';
    veil.className = 'fx-page-veil';
    veil.setAttribute('aria-hidden', 'true');
    document.body.appendChild(veil);
  }

  // Always reset veil on bfcache restore / back-forward navigation
  window.addEventListener('pageshow', () => {
    veil.classList.remove('is-leaving');
  });

  let navigating = false;
  document.addEventListener('click', (e) => {
    if (navigating || e.defaultPrevented || e.button !== 0) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const link = e.target.closest('a[href]');
    if (!link) return;
    if (link.target && link.target !== '_self') return;
    if (link.hasAttribute('download')) return;

    const raw = link.getAttribute('href') || '';
    if (!raw || raw.startsWith('#') || raw.startsWith('mailto:') || raw.startsWith('tel:') || raw.startsWith('javascript:')) return;

    let url;
    try {
      url = new URL(raw, window.location.href);
    } catch {
      return;
    }
    if (url.origin !== window.location.origin) return;
    if (url.pathname === window.location.pathname && url.search === window.location.search) return;

    e.preventDefault();
    navigating = true;
    veil.classList.add('is-leaving');
    setTimeout(() => {
      window.location.href = url.href;
    }, 170);
  });

  /* ---------------------------------------------------------
     5. Cursor-driven 60fps effects (only on fine pointers)
        - Card spotlight + nearest-border glow + 4deg tilt + icon lift
        - Magnetic pull up to 5px on primary buttons + press down on click
        - 3-layer hero parallax (photo 4px, icons 8px, leaves 12px)
     --------------------------------------------------------- */
  if (!finePointer) return;

  const CARD_SEL = [
    '.pillar-card',
    '.what-card',
    '.timeline-card',
    '.past-card',
    '.team-card',
    '.advisor-card',
    '.legacy-card',
    '.gallery-tile',
    '.partner-card',
    '.touch-card',
    '[data-fx-card]',
  ].join(',');

  const ICON_SEL = '.pillar-circle, .what-icon, .t-icon-circle, .partner-logo-box, .fx-card-icon';

  const cardStates = [];
  document.querySelectorAll(CARD_SEL).forEach((card) => {
    card.classList.add('fx-card-ready');

    const spotWrap = document.createElement('span');
    spotWrap.className = 'fx-card-spot-wrap';
    spotWrap.setAttribute('aria-hidden', 'true');
    const spot = document.createElement('span');
    spot.className = 'fx-card-spot';
    spotWrap.appendChild(spot);

    const borderWrap = document.createElement('span');
    borderWrap.className = 'fx-card-border';
    borderWrap.setAttribute('aria-hidden', 'true');
    const borderGlow = document.createElement('span');
    borderGlow.className = 'fx-card-border-glow';
    borderWrap.appendChild(borderGlow);

    card.insertBefore(spotWrap, card.firstChild);
    card.appendChild(borderWrap);

    const icon = card.querySelector(ICON_SEL);
    if (icon) icon.classList.add('fx-card-icon-raise');

    const st = {
      el: card,
      spot,
      borderGlow,
      icon,
      hovered: false,
      curRx: 0,
      curRy: 0,
      curTy: 0,
      dstRx: 0,
      dstRy: 0,
      dstTy: 0,
      curIx: 0,
      curIy: 0,
      curIs: 1,
      curIr: 0,
      dstIx: 0,
      dstIy: 0,
      dstIs: 1,
      dstIr: 0,
      raf: null,
    };

    function step() {
      st.curRx += (st.dstRx - st.curRx) * 0.16;
      st.curRy += (st.dstRy - st.curRy) * 0.16;
      st.curTy += (st.dstTy - st.curTy) * 0.16;
      st.curIx += (st.dstIx - st.curIx) * 0.18;
      st.curIy += (st.dstIy - st.curIy) * 0.18;
      st.curIs += (st.dstIs - st.curIs) * 0.18;
      st.curIr += (st.dstIr - st.curIr) * 0.18;

      const settled =
        Math.abs(st.dstRx - st.curRx) < 0.02 &&
        Math.abs(st.dstRy - st.curRy) < 0.02 &&
        Math.abs(st.dstTy - st.curTy) < 0.04 &&
        Math.abs(st.dstIx - st.curIx) < 0.04 &&
        Math.abs(st.dstIy - st.curIy) < 0.04 &&
        Math.abs(st.dstIs - st.curIs) < 0.002;

      if (settled && !st.hovered) {
        st.curRx = st.curRy = st.curTy = 0;
        st.curIx = st.curIy = st.curIr = 0;
        st.curIs = 1;
        card.style.transform = '';
        card.classList.remove('is-fx-tilting');
        if (st.icon) st.icon.style.transform = '';
        st.raf = null;
        return;
      }

      card.style.transform =
        `perspective(900px) translate3d(0, ${st.curTy.toFixed(2)}px, 0) ` +
        `rotateX(${st.curRx.toFixed(2)}deg) rotateY(${st.curRy.toFixed(2)}deg)`;

      if (st.icon) {
        st.icon.style.transform =
          `translate3d(${st.curIx.toFixed(2)}px, ${st.curIy.toFixed(2)}px, 0) ` +
          `rotate(${st.curIr.toFixed(2)}deg) scale(${st.curIs.toFixed(3)})`;
      }

      st.raf = requestAnimationFrame(step);
    }

    function kick() {
      if (!st.raf) st.raf = requestAnimationFrame(step);
    }

    card.addEventListener('pointerenter', () => {
      st.hovered = true;
      card.classList.add('is-fx-hovered', 'is-fx-tilting');
      st.dstTy = -6;
      st.dstIs = 1.07;
      kick();
    });

    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      if (!r.width || !r.height) return;
      // Convert screen coordinates back into unscaled stage/local card pixels
      const scale = parseFloat(document.documentElement.style.getPropertyValue('--stage-scale')) || 1;
      const localX = (e.clientX - r.left) / scale;
      const localY = (e.clientY - r.top) / scale;
      const nx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
      const ny = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));

      spot.style.transform = `translate3d(${(localX - 140).toFixed(1)}px, ${(localY - 140).toFixed(1)}px, 0)`;
      borderGlow.style.transform = `translate3d(${(localX - 110).toFixed(1)}px, ${(localY - 110).toFixed(1)}px, 0)`;

      // Tilt up to 4deg towards cursor
      st.dstRx = -ny * 4;
      st.dstRy = nx * 4;
      st.dstTy = -6;
      // Raise card icon slightly toward cursor
      st.dstIx = nx * 4.5;
      st.dstIy = ny * 3.5 - 4;
      st.dstIr = nx * -5;
      st.dstIs = 1.07;
      kick();
    }, { passive: true });

    card.addEventListener('pointerleave', () => {
      st.hovered = false;
      card.classList.remove('is-fx-hovered');
      st.dstRx = 0;
      st.dstRy = 0;
      st.dstTy = 0;
      st.dstIx = 0;
      st.dstIy = 0;
      st.dstIr = 0;
      st.dstIs = 1;
      kick();
    });

    cardStates.push(st);
  });

  /* Magnetic pull up to 5px on primary buttons + press-down on click */
  const MAG_SEL = '.btn-join-header, .btn-hero-primary, .btn-primary, [data-fx-magnetic]';
  document.querySelectorAll(MAG_SEL).forEach((btn) => {
    btn.classList.add('fx-magnetic');
    const st = {
      hovered: false,
      pressed: false,
      curX: 0,
      curY: 0,
      curS: 1,
      dstX: 0,
      dstY: 0,
      dstS: 1,
      raf: null,
    };

    function step() {
      st.curX += (st.dstX - st.curX) * 0.22;
      st.curY += (st.dstY - st.curY) * 0.22;
      st.curS += (st.dstS - st.curS) * 0.28;

      const settled =
        Math.abs(st.dstX - st.curX) < 0.03 &&
        Math.abs(st.dstY - st.curY) < 0.03 &&
        Math.abs(st.dstS - st.curS) < 0.002;

      if (settled && !st.hovered && !st.pressed) {
        st.curX = st.curY = 0;
        st.curS = 1;
        btn.style.transform = '';
        btn.classList.remove('is-fx-magnet');
        st.raf = null;
        return;
      }

      btn.style.transform = `translate3d(${st.curX.toFixed(2)}px, ${st.curY.toFixed(2)}px, 0) scale(${st.curS.toFixed(3)})`;
      st.raf = requestAnimationFrame(step);
    }

    function kick() {
      if (!st.raf) st.raf = requestAnimationFrame(step);
    }

    btn.addEventListener('pointerenter', () => {
      st.hovered = true;
      btn.classList.add('is-fx-magnet');
      kick();
    });

    btn.addEventListener('pointermove', (e) => {
      const r = btn.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      st.dstX = Math.max(-5, Math.min(5, dx * 0.26));
      st.dstY = Math.max(-5, Math.min(5, dy * 0.28));
      kick();
    }, { passive: true });

    btn.addEventListener('pointerdown', () => {
      st.pressed = true;
      btn.classList.add('is-fx-magnet');
      st.dstS = 0.955;
      kick();
    });

    function release() {
      if (!st.pressed) return;
      st.pressed = false;
      st.dstS = 1;
      kick();
    }

    window.addEventListener('pointerup', release);
    btn.addEventListener('pointercancel', release);

    btn.addEventListener('pointerleave', () => {
      st.hovered = false;
      st.pressed = false;
      st.dstX = 0;
      st.dstY = 0;
      st.dstS = 1;
      kick();
    });
  });

  /* 3-layer Hero Parallax (photo 4px, icons 8px, leaves 12px) */
  const parallaxTargets = [...document.querySelectorAll('[data-fx-parallax]')].map((el) => ({
    el,
    max: Number(el.dataset.fxParallax) || 4,
    curX: 0,
    curY: 0,
    dstX: 0,
    dstY: 0,
  }));

  if (parallaxTargets.length) {
    let pRaf = null;
    function stepParallax() {
      let moving = false;
      parallaxTargets.forEach((item) => {
        item.curX += (item.dstX - item.curX) * 0.09;
        item.curY += (item.dstY - item.curY) * 0.09;
        if (Math.abs(item.dstX - item.curX) > 0.04 || Math.abs(item.dstY - item.curY) > 0.04) {
          moving = true;
        } else {
          item.curX = item.dstX;
          item.curY = item.dstY;
        }
        item.el.style.transform = `translate3d(${item.curX.toFixed(2)}px, ${item.curY.toFixed(2)}px, 0)`;
      });
      pRaf = moving ? requestAnimationFrame(stepParallax) : null;
    }

    window.addEventListener('pointermove', (e) => {
      const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      const ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
      parallaxTargets.forEach((item) => {
        item.dstX = Math.max(-item.max, Math.min(item.max, nx * item.max));
        item.dstY = Math.max(-item.max, Math.min(item.max, ny * item.max));
      });
      if (!pRaf) pRaf = requestAnimationFrame(stepParallax);
    }, { passive: true });

    document.addEventListener('pointerleave', () => {
      parallaxTargets.forEach((item) => {
        item.dstX = 0;
        item.dstY = 0;
      });
      if (!pRaf) pRaf = requestAnimationFrame(stepParallax);
    });
  }
})();
