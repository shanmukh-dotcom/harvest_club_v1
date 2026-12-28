// tools/build-m-pages.mjs — Builds standalone plain HTML files in /m/ with identical shared partials
import fs from 'node:fs';
import path from 'node:path';

const OUT = path.join(process.cwd(), 'm');
fs.mkdirSync(OUT, { recursive: true });

// Lucide-style inline SVGs
const ICON = {
  arrow: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>',
  arrowUpRight: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7"/><path d="M7 7h10v10"/></svg>',
  play: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="6 3 20 12 6 21 6 3"/></svg>',
  clock: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
  pin: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>',
  pinLg: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>',
  mail: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>',
  phone: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>',
  home: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>',
  calendar: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>',
  plus: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  users: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
  chat: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/></svg>',
  x: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>',
  ext: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></svg>',
  sprout: '<svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 20h10"/><path d="M10 20c5.5-2.5.8-6.4 3-10"/><path d="M9.5 9.4c1.1.8 1.8 2.2 2.3 3.7-2 .4-3.5.4-4.8-.3-1.2-.6-2.3-1.9-3-4.2 2.8-.5 4.4 0 5.5.8z"/><path d="M14.1 6a7 7 0 0 0-1.1 4c1.9-.1 3.3-.6 4.3-1.4 1-1 1.6-2.3 1.7-4.6-2.7.1-4 1-4.9 2z"/></svg>',
  cpu: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="16" height="16" x="4" y="4" rx="2"/><rect width="6" height="6" x="9" y="9" rx="1"/><path d="M15 2v2M15 20v2M2 15h2M2 9h2M20 15h2M20 9h2M9 2v2M9 20v2"/></svg>',
  bot: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 8V4H8"/><rect width="16" height="12" x="4" y="8" rx="2"/><path d="M2 14h2M20 14h2M15 13v2M9 13v2"/></svg>',
  leaf: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/></svg>',
  palette: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/></svg>',
  megaphone: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 11 18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/></svg>',
};

const logoBar = `
    <header class="m-logo-bar">
      <a href="home.html" aria-label="Presidency University">
        <img src="assets/presidency-logo.png" alt="Presidency University" class="m-logo-presidency">
      </a>
      <span class="m-logo-divider" aria-hidden="true"></span>
      <a href="home.html" aria-label="HARVEST AgriTech Innovation">
        <img src="assets/harvest-logo.png" alt="HARVEST AgriTech Innovation" class="m-logo-harvest">
      </a>
    </header>`;

const waveToCream = (extraClass = '') => `
    <svg class="m-wave ${extraClass}" viewBox="0 0 390 70" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 32 C95 0, 175 68, 275 30 C330 10, 365 18, 390 26 L390 70 L0 70 Z" fill="#f4f1e6"/>
    </svg>`;

const waveToDark = `
    <svg class="m-wave" style="background:#f4f1e6" viewBox="0 0 390 70" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 34 C90 66, 170 4, 272 34 C330 50, 365 40, 390 28 L390 70 L0 70 Z" fill="#04140f"/>
    </svg>`;

const waveCreamOnDark = `
    <svg class="m-wave" style="background:#04140f" viewBox="0 0 390 70" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 28 C95 66, 185 2, 290 34 C340 48, 370 36, 390 24 L390 70 L0 70 Z" fill="#f4f1e6"/>
    </svg>`;

const rootSvg = `
      <svg class="m-root-svg" viewBox="0 0 28 800" preserveAspectRatio="none" fill="none" aria-hidden="true">
        <!-- Top 40%: wavy olive root with small side roots -->
        <path d="M14 0 C8 48, 20 96, 12 148 C6 188, 19 238, 14 320" stroke="#7c8f43" stroke-width="3" stroke-linecap="round"/>
        <path d="M12 72 C5 82, 4 94, 2 104" stroke="#7c8f43" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M15 128 C22 140, 23 152, 26 160" stroke="#7c8f43" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M11 214 C5 224, 3 238, 2 248" stroke="#7c8f43" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M16 268 C22 278, 24 290, 25 298" stroke="#7c8f43" stroke-width="1.8" stroke-linecap="round"/>
        <!-- Bottom 60%: circuit trace #4e9a22 with angled bends & hollow nodes -->
        <path d="M14 320 L14 388 L22 398 L22 478 L10 492 L10 582 L20 594 L20 692 L14 704 L14 800" stroke="#4e9a22" stroke-width="2" stroke-linejoin="round"/>
        <circle cx="14" cy="360" r="4.5" fill="#f4f1e6" stroke="#4e9a22" stroke-width="2"/>
        <circle cx="22" cy="442" r="4.5" fill="#f4f1e6" stroke="#4e9a22" stroke-width="2"/>
        <circle cx="10" cy="542" r="4.5" fill="#f4f1e6" stroke="#4e9a22" stroke-width="2"/>
        <circle cx="20" cy="648" r="4.5" fill="#f4f1e6" stroke="#4e9a22" stroke-width="2"/>
        <circle cx="14" cy="748" r="4.5" fill="#f4f1e6" stroke="#4e9a22" stroke-width="2"/>
      </svg>`;

const footer = `<footer class="m-footer">HARVEST · Presidency University, Bengaluru</footer>`;

function tabBar(active) {
  const isHome = active === 'home' || active === 'story';
  return `
  <nav class="m-tabbar" aria-label="Primary navigation">
    <a href="home.html" class="m-tab ${isHome ? 'is-active' : ''}" ${isHome ? 'aria-current="page"' : ''}>
      ${ICON.home}
      <span>Home</span>
    </a>
    <a href="events.html" class="m-tab ${active === 'events' ? 'is-active' : ''}" ${active === 'events' ? 'aria-current="page"' : ''}>
      ${ICON.calendar}
      <span>Events</span>
    </a>
    <div class="m-tab-join-wrap">
      <button type="button" class="m-tab-join" data-open-join aria-label="Join Harvest">
        ${ICON.plus}
      </button>
      <span class="m-tab-join-label">Join</span>
    </div>
    <a href="people.html" class="m-tab ${active === 'people' ? 'is-active' : ''}" ${active === 'people' ? 'aria-current="page"' : ''}>
      ${ICON.users}
      <span>People</span>
    </a>
    <a href="connect.html" class="m-tab ${active === 'connect' ? 'is-active' : ''}" ${active === 'connect' ? 'aria-current="page"' : ''}>
      ${ICON.chat}
      <span>Connect</span>
    </a>
  </nav>`;
}

const joinSheet = `
  <div id="m-join-backdrop" class="m-sheet-backdrop" role="dialog" aria-modal="true" aria-label="Join Harvest" aria-hidden="true" hidden>
    <div id="m-join-sheet" class="m-sheet">
      <div class="m-sheet-grab" aria-hidden="true"></div>
      <div class="m-sheet-top">
        <div class="m-sheet-bars" aria-hidden="true">
          <span class="m-sheet-bar is-on"></span>
          <span class="m-sheet-bar"></span>
          <span class="m-sheet-bar"></span>
        </div>
        <button type="button" id="m-join-close" class="m-sheet-close" aria-label="Close join sheet">${ICON.x}</button>
      </div>

      <!-- Step 1 -->
      <div class="m-sheet-step">
        <h2 class="m-sheet-title">Start Your <span class="leaf">Seed.</span></h2>
        <p class="m-sheet-sub">Tell us who you are so we can reach out.</p>
        <div class="m-sheet-fields">
          <div class="m-sheet-field">
            <label for="m-join-name">Your Name</label>
            <input id="m-join-name" type="text" autocomplete="name" placeholder="Enter your full name">
          </div>
          <div class="m-sheet-field">
            <label for="m-join-email">Your Email</label>
            <input id="m-join-email" type="email" autocomplete="email" placeholder="you@presidencyuniversity.in">
          </div>
        </div>
        <div class="m-sheet-actions">
          <button type="button" class="m-btn m-btn--lime m-btn--full" data-join-next>Continue ${ICON.arrow}</button>
        </div>
      </div>

      <!-- Step 2 -->
      <div class="m-sheet-step" hidden>
        <h2 class="m-sheet-title">What Do You Want To <span class="leaf">Grow?</span></h2>
        <p class="m-sheet-sub">Pick as many as you like.</p>
        <div class="m-sheet-choices">
          <button type="button" class="m-choice" data-choice="AI" aria-pressed="false">${ICON.cpu}<span>AI</span></button>
          <button type="button" class="m-choice" data-choice="Robotics" aria-pressed="false">${ICON.bot}<span>Robotics</span></button>
          <button type="button" class="m-choice" data-choice="Farming" aria-pressed="false">${ICON.leaf}<span>Farming</span></button>
          <button type="button" class="m-choice" data-choice="Design" aria-pressed="false">${ICON.palette}<span>Design</span></button>
          <button type="button" class="m-choice" data-choice="Events" aria-pressed="false">${ICON.calendar}<span>Events</span></button>
          <button type="button" class="m-choice" data-choice="Outreach" aria-pressed="false">${ICON.megaphone}<span>Outreach</span></button>
        </div>
        <div class="m-sheet-actions">
          <button type="button" class="m-btn m-btn--green" data-join-back>Back</button>
          <button type="button" class="m-btn m-btn--lime" style="flex:1" data-join-next>Continue ${ICON.arrow}</button>
        </div>
      </div>

      <!-- Step 3 -->
      <div class="m-sheet-step" hidden>
        <h2 class="m-sheet-title">Almost <span class="leaf">There.</span></h2>
        <p class="m-sheet-sub">Tell us your year and branch at Presidency University.</p>
        <div class="m-sheet-fields">
          <div class="m-sheet-field">
            <label for="m-join-year">Year</label>
            <select id="m-join-year">
              <option value="">Select year</option>
              <option>1st Year</option>
              <option>2nd Year</option>
              <option>3rd Year</option>
              <option>4th Year</option>
            </select>
          </div>
          <div class="m-sheet-field">
            <label for="m-join-branch">Branch</label>
            <input id="m-join-branch" type="text" placeholder="e.g. CSE, ECE, Mechanical">
          </div>
        </div>
        <div class="m-sheet-actions">
          <button type="button" class="m-btn m-btn--green" data-join-back>Back</button>
          <button type="button" class="m-btn m-btn--lime" style="flex:1" data-join-next>Submit ${ICON.arrow}</button>
        </div>
      </div>

      <!-- Step 4: Success screen (shown ONLY once a real backend save succeeds) -->
      <div class="m-sheet-step" hidden>
        <div class="m-success-body">
          <div class="m-success-circle">${ICON.sprout}</div>
          <h2 class="m-success-title">You're <span class="lime">Planted.</span></h2>
          <p class="m-success-text">Welcome to the soil. We'll be in touch about what happens next.</p>
          <a href="events.html" class="m-btn m-btn--lime m-btn--full">See the next event ${ICON.arrow}</a>
        </div>
      </div>

      <p id="m-join-notice" class="m-sheet-notice" role="status" aria-live="polite" hidden></p>
    </div>
  </div>`;

function shell({ title, active, body, extraOverlay = '' }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
  <title>${title} — HARVEST Mobile</title>
  <link rel="stylesheet" href="css/mobile.css">
</head>
<body>
  <div class="m-app">
${body}
  </div>
${tabBar(active)}
${joinSheet}
${extraOverlay}
  <script src="js/mobile.js"></script>
</body>
</html>
`;
}

function pageHero({ word, photo, photoAlt, photoClass = '', photoPos = 'center center', title, sub }) {
  return `
    <section class="m-dark m-page-hero">
      ${logoBar}
      <div class="m-hero-giant" aria-hidden="true">${word}</div>
      <div class="m-hero-photo ${photoClass}">
        <img src="assets/${photo}" alt="${photoAlt}" style="object-position:${photoPos}">
      </div>
      <div class="m-hero-photo-scrim" aria-hidden="true"></div>
      <div class="m-page-hero-copy">
        <h1 class="m-page-hero-title">${title}</h1>
        <p class="m-page-hero-sub">${sub}</p>
      </div>
      ${waveToCream('m-wave--hero')}
    </section>`;
}

// 1. m/home.html
const homeHtml = shell({
  title: 'HARVEST — Home',
  active: 'home',
  body: `
    <section class="m-dark m-home-hero">
      <div class="m-hero-glow" aria-hidden="true"></div>
      ${logoBar}
      <div class="m-home-hero-copy">
        <span class="m-hero-script">ideas grow here</span>
        <h1 class="m-hero-lead">You Were Made To</h1>
      </div>
      <div class="m-hero-giant" aria-hidden="true">Create</div>
      <img src="assets/robot-cutout.webp" alt="HARVEST agri-tech robot" class="m-hero-robot">
      <div class="m-hero-fade" aria-hidden="true"></div>
      <div class="m-hero-more" aria-hidden="true">More.</div>
      <div class="m-hero-ctas">
        <button type="button" class="m-btn m-btn--lime" data-open-join>Join Harvest ${ICON.arrow}</button>
        <button type="button" class="m-btn m-btn--glass" data-open-intro>${ICON.play} Intro</button>
      </div>
      ${waveToCream('m-wave--hero')}
    </section>

    <section class="m-cream m-cream--rooted m-home-cream">
      ${rootSvg}
      <div class="m-fade">
        <h2 class="m-stmt">What We Build Today Becomes <span class="accent-leaf">Someone's Tomorrow.</span></h2>
        <p class="m-body-lead">We are the Agri-Tech Innovation Club of Presidency University, building AI and robotics solutions for real farms.</p>
        <a href="story.html" class="m-text-link">Read our story ${ICON.arrow}</a>
      </div>

      <div class="m-home-stats m-fade">
        <div class="m-big-stat">
          <span class="m-big-num">--</span>
          <span class="m-big-label">members (to be updated)</span>
        </div>
        <div class="m-big-stat">
          <span class="m-big-num">14</span>
          <span class="m-big-label">events planned, 2026-27</span>
        </div>
        <div class="m-big-stat">
          <span class="m-big-num">2023</span>
          <span class="m-big-label">the year the first seed went in</span>
        </div>
      </div>

      <h2 class="m-why-title m-fade">Why <span class="leaf">Join?</span></h2>
      <div class="m-rover-bleed m-fade">
        <img src="assets/home-rover.webp" alt="Autonomous HARVEST rover working in a crop field" loading="lazy">
      </div>

      <div class="m-numbered-list m-fade">
        <div class="m-num-row">
          <span class="m-num-idx">01</span>
          <div>
            <h3 class="m-num-title">Innovate</h3>
            <p class="m-num-text">Real projects with cutting-edge tools.</p>
          </div>
        </div>
        <div class="m-num-row">
          <span class="m-num-idx">02</span>
          <div>
            <h3 class="m-num-title">Collaborate</h3>
            <p class="m-num-text">Learn and grow with people who care.</p>
          </div>
        </div>
        <div class="m-num-row">
          <span class="m-num-idx">03</span>
          <div>
            <h3 class="m-num-title">Lead</h3>
            <p class="m-num-text">Take initiative and own the outcome.</p>
          </div>
        </div>
        <div class="m-num-row">
          <span class="m-num-idx">04</span>
          <div>
            <h3 class="m-num-title">Impact</h3>
            <p class="m-num-text">Build things that help people and the planet.</p>
          </div>
        </div>
      </div>
    </section>

    ${waveToDark}

    <section class="m-dark m-home-events">
      <div class="m-home-events-head m-fade">
        <h2 class="m-stmt">Great Things Never Happen By <span class="accent-lime">Standing Still.</span></h2>
        <span class="m-eyebrow">Next Up</span>
      </div>

      <div class="m-workshop-stage m-fade">
        <img src="assets/home-workshop.webp" alt="Robotic arm tending a young seedling" class="m-workshop-bg" loading="lazy">
        <div class="m-workshop-scrim" aria-hidden="true"></div>
        <div class="m-workshop-inner">
          <span class="m-tag-lime">15 JUN · WORKSHOP</span>
          <h3 class="m-workshop-title">AI In Agriculture</h3>
          <div class="m-meta-row">
            <span class="m-meta-item">${ICON.clock} 10 AM – 4 PM</span>
            <span class="m-meta-item">${ICON.pin} Campus</span>
          </div>
          <button type="button" class="m-btn m-btn--lime m-btn--full" data-open-join>Save my seat ${ICON.arrow}</button>
        </div>
      </div>

      <div class="m-event-rows m-fade">
        <a href="events.html" class="m-ev-row">
          <span class="m-ev-date"><span class="m-ev-day">28</span><span class="m-ev-mon">JUN</span></span>
          <span><span class="m-ev-title" style="display:block">Harvest Hackathon 1.0</span><span class="m-ev-sub" style="display:block">Solve real problems</span></span>
          ${ICON.arrowUpRight}
        </a>
        <a href="events.html" class="m-ev-row">
          <span class="m-ev-date"><span class="m-ev-day">12</span><span class="m-ev-mon">JUL</span></span>
          <span><span class="m-ev-title" style="display:block">Industry Connect</span><span class="m-ev-sub" style="display:block">Meet innovators and leaders</span></span>
          ${ICON.arrowUpRight}
        </a>
      </div>
    </section>

    ${waveCreamOnDark}

    <section class="m-cream m-home-final">
      <div class="m-fade">
        <h2 class="m-final-top">The World Doesn't Need More Spectators.</h2>
        <div class="m-final-big">It Needs Creators.</div>
        <button type="button" class="m-btn m-btn--green" data-open-join>Join Harvest ${ICON.arrow}</button>
        <div class="m-logo-card">
          <img src="assets/header-logos-full.png" alt="Presidency University 50 Years and HARVEST AgriTech Innovation" loading="lazy">
        </div>
        <p class="m-uni-caption">Presidency University, Bengaluru</p>
      </div>
    </section>`,
  extraOverlay: `
  <div id="m-intro-backdrop" class="m-sheet-backdrop" role="dialog" aria-modal="true" aria-label="HARVEST Intro Video" aria-hidden="true" hidden>
    <div class="m-modal-card">
      <div class="m-modal-head">
        <h2 class="m-display" style="font-size:28px;color:var(--ink)">HARVEST Intro</h2>
        <button type="button" id="m-intro-close" class="m-sheet-close" aria-label="Close intro modal">${ICON.x}</button>
      </div>
      <p style="font-size:14px;color:var(--muted-cream);line-height:1.5">
        Intro video placeholder (TODO: embed the official HARVEST introduction video URL).
      </p>
    </div>
  </div>`,
});

// 2. m/story.html
const storyHtml = shell({
  title: 'HARVEST — Our Story',
  active: 'story',
  body: `
    ${pageHero({
      word: 'ROOTS',
      photo: 'story-hero.webp',
      photoAlt: 'Autonomous HARVEST rover in sunlit crop field',
      title: 'Every Big Change Starts Small.',
      sub: 'Ours started with students, soil and a question.',
    })}

    <section class="m-cream m-cream--rooted m-story-cream">
      ${rootSvg}
      <div class="m-story-block m-fade">
        <h2 class="m-story-h2">Our Mission</h2>
        <p class="m-story-p">Give students the skills in AI, robotics and AgriTech to take on real agricultural challenges.</p>
      </div>
      <div class="m-story-block m-fade">
        <h2 class="m-story-h2">Our Vision</h2>
        <p class="m-story-p">A leading student-driven AgriTech community with lasting impact.</p>
      </div>

      <h2 class="m-stmt m-fade">We Didn't Wait For The Future. <span class="accent-leaf">We Planted It.</span></h2>

      <div class="m-timeline">
        <div class="m-tl-item m-fade">
          <div class="m-tl-year">2023</div>
          <h3 class="m-tl-title">The beginning</h3>
          <p class="m-tl-text">Founded to unite technology and agriculture.</p>
        </div>
        <div class="m-tl-item m-fade">
          <div class="m-tl-year">2024</div>
          <h3 class="m-tl-title">Building momentum</h3>
          <p class="m-tl-text">Workshops, expert talks and hands-on sessions.</p>
        </div>
        <div class="m-tl-item m-fade">
          <div class="m-tl-year">2025</div>
          <h3 class="m-tl-title">Expanding impact</h3>
          <p class="m-tl-text">Projects with industry and academia.</p>
        </div>
        <div class="m-tl-item m-fade">
          <div class="m-tl-year">2026</div>
          <h3 class="m-tl-title">Scaling new heights</h3>
          <p class="m-tl-text">Bigger collaborations and real deployments.</p>
        </div>
        <div class="m-tl-item m-fade">
          <div class="m-tl-year">NEXT</div>
          <h3 class="m-tl-title">A sustainable future</h3>
          <p class="m-tl-text">A greener, more resilient world.</p>
        </div>
      </div>
    </section>

    ${waveToDark}

    <section class="m-dark m-center-dark">
      <div class="m-fade">
        <h2 class="m-stmt">Your Chapter <span class="accent-lime">Could Be Next.</span></h2>
        <button type="button" class="m-btn m-btn--lime" data-open-join>Join Harvest ${ICON.arrow}</button>
      </div>
    </section>

    ${waveCreamOnDark}
    ${footer}`,
});

// 3. m/events.html
const eventsHtml = shell({
  title: 'HARVEST — Events',
  active: 'events',
  body: `
    ${pageHero({
      word: 'BUILD',
      photo: 'events-hero.webp',
      photoAlt: 'Agricultural drone flying over campus field',
      photoPos: '30% center',
      title: "Someday Isn't On The Calendar.",
      sub: 'Pick a date. Show up. Build something.',
    })}

    <section class="m-cream m-ev-cream">
      <h2 class="m-stmt m-fade">Your Next Big Idea <span class="accent-leaf">Needs A Date.</span></h2>
      <div class="m-ev-featured-card m-fade">
        <span class="m-tag-lime">15 JUN · WORKSHOP</span>
        <h3 class="m-ev-featured-title">AI in Agriculture Workshop</h3>
        <div class="m-meta-row">
          <span class="m-meta-item">${ICON.clock} 10 AM – 4 PM</span>
          <span class="m-meta-item">${ICON.pin} Campus</span>
        </div>
        <button type="button" class="m-btn m-btn--green m-btn--full" data-open-join>Register now ${ICON.arrow}</button>
      </div>
    </section>

    ${waveToDark}

    <section class="m-dark m-ev-dark-list">
      <div class="m-event-rows m-fade">
        <a href="connect.html" class="m-ev-row">
          <span class="m-ev-date"><span class="m-ev-day">28</span><span class="m-ev-mon">JUN</span></span>
          <span><span class="m-ev-title" style="display:block">Harvest Hackathon 1.0</span><span class="m-ev-sub" style="display:block">On campus</span></span>
          ${ICON.arrowUpRight}
        </a>
        <a href="connect.html" class="m-ev-row">
          <span class="m-ev-date"><span class="m-ev-day">12</span><span class="m-ev-mon">JUL</span></span>
          <span><span class="m-ev-title" style="display:block">Industry Connect</span><span class="m-ev-sub" style="display:block">Auditorium</span></span>
          ${ICON.arrowUpRight}
        </a>
        <a href="connect.html" class="m-ev-row">
          <span class="m-ev-date"><span class="m-ev-day">26</span><span class="m-ev-mon">JUL</span></span>
          <span><span class="m-ev-title" style="display:block">Sustainability Talk Series</span><span class="m-ev-sub" style="display:block">Online</span></span>
          ${ICON.arrowUpRight}
        </a>
      </div>

      <div class="m-moments-head m-fade">
        <h2 class="m-stmt">You Had To <span class="accent-lime">Be There.</span></h2>
      </div>

      <div class="m-moments">
        <div class="m-moment m-moment--left m-fade">
          <img src="assets/ev-inaugural.webp" alt="HARVEST Inaugural Event on stage" loading="lazy">
          <span class="m-moment-label">Inaugural Event</span>
        </div>
        <div class="m-moment m-moment--right m-fade">
          <img src="assets/ev-workshop.webp" alt="Students collaborating at AI Workshop" loading="lazy">
          <span class="m-moment-label">AI Workshop</span>
        </div>
        <div class="m-moment m-moment--left m-fade">
          <img src="assets/ev-visit.webp" alt="HARVEST students on an industry visit" loading="lazy">
          <span class="m-moment-label">Industry Visit</span>
        </div>
        <div class="m-moment m-moment--right m-fade">
          <img src="assets/ev-competitions.webp" alt="Smart India Hackathon competition team" style="object-position:62% center" loading="lazy">
          <span class="m-moment-label">Competitions</span>
        </div>
      </div>

      <div class="m-moments-action m-fade">
        <a href="../gallery.html?desktop=1" class="m-btn m-btn--glass">See all moments ${ICON.ext}</a>
      </div>

      <div class="m-center-dark m-fade">
        <h2 class="m-stmt">Next Time, <span class="accent-lime">Be In The Photo.</span></h2>
        <button type="button" class="m-btn m-btn--lime" data-open-join>Join Harvest ${ICON.arrow}</button>
      </div>
    </section>

    ${waveCreamOnDark}
    ${footer}`,
});

// 4. m/people.html
const silLight = `<svg viewBox="0 0 96 96" width="96" height="96" fill="none" style="width:100%;height:100%;display:block" aria-hidden="true"><rect width="96" height="96" fill="#dfe7db"/><circle cx="48" cy="36" r="16" fill="#7c9484"/><path d="M16 90c2-19 15-30 32-30s30 11 32 30" fill="#7c9484"/></svg>`;
const silDark = `<svg viewBox="0 0 96 96" width="96" height="96" fill="none" style="width:100%;height:100%;display:block" aria-hidden="true"><rect width="96" height="96" fill="#17382b"/><circle cx="48" cy="36" r="16" fill="#89a896"/><path d="M16 90c2-19 15-30 32-30s30 11 32 30" fill="#89a896"/></svg>`;
const mCoreTeam = [
  ['Aakash R', 'President'],
  ['Member Name', 'Gen. Secretary'],
  ['Member Name', 'Technical'],
  ['Member Name', 'Events'],
  ['Member Name', 'Design'],
  ['Member Name', 'Outreach'],
];
const mFaculty = [
  ['Dr. Zafar Ali Khan', 'Convenor, HOD, Dept. of AIR, PSAIAC'],
  ['Ms. Josephine R', 'Faculty Coordinator, Assistant Professor, PSCSE'],
  ['Ms. Sai Likhitha B', 'Faculty Coordinator, Assistant Professor, Dept. of AIR'],
];
const peopleHtml = shell({
  title: 'HARVEST — People',
  active: 'people',
  body: `
    ${pageHero({
      word: 'TEAM',
      photo: 'people-hero.webp',
      photoClass: 'm-hero-photo--people',
      photoAlt: 'HARVEST student team facing Presidency University campus',
      title: 'Nobody Grows Alone.',
      sub: 'Meet the people who make ideas happen.',
    })}

    <section class="m-cream m-people-cream">
      <h2 class="m-stmt m-fade">Different Skills. <span class="accent-leaf">One Stubborn Hope.</span></h2>
      <div class="m-team-grid m-fade">
        ${mCoreTeam.map(([name, role]) => `<div>
          <div class="m-team-photo" aria-label="Silhouette placeholder for ${name}">${silLight}</div>
          <div class="m-team-name">${name}</div>
          <div class="m-team-role">${role}</div>
        </div>`).join('\n        ')}
      </div>
    </section>

    ${waveToDark}

    <section class="m-dark m-faculty-section">
      <h2 class="m-stmt m-fade">Faculty <span class="accent-lime">Leadership.</span></h2>
      <div class="m-faculty-list m-fade">
        ${mFaculty.map(([name, role]) => `<div class="m-faculty-row">
          <div class="m-faculty-photo" aria-label="Silhouette placeholder for ${name}">${silDark}</div>
          <div>
            <p class="m-faculty-quote" style="font-style:normal">${name}</p>
            <p class="m-faculty-name">${role}</p>
          </div>
        </div>`).join('\n        ')}
      </div>
    </section>

    ${waveCreamOnDark}

    <section class="m-cream m-legacy-section">
      <h2 class="m-stmt m-fade">They Planted The Trees. <span class="accent-leaf">We Got The Shade.</span></h2>
      <div class="m-legacy-list m-fade">
        ${[0, 1, 2, 3].map(() => `<div class="m-legacy-row">
          <div class="m-legacy-photo" aria-label="Silhouette placeholder for former president">${silLight}</div>
          <div>
            <div class="m-legacy-name">President Name</div>
            <div class="m-legacy-years">Former President · To be updated</div>
          </div>
        </div>`).join('\n        ')}
      </div>

      <div class="m-people-cta m-fade">
        <h2 class="m-stmt">One Spot <span class="accent-leaf">Has Your Name.</span></h2>
        <button type="button" class="m-btn m-btn--green" data-open-join>Join Harvest ${ICON.arrow}</button>
      </div>
    </section>

    ${footer}`,
});

// 5. m/connect.html
const mPartners = [
  `<div class="m-partner-cell"><span class="m-partner-label m-partner-label--oia">Office of International Affairs</span></div>`,
  `<div class="m-partner-cell"><span class="m-partner-label m-partner-label--unstop">Unstop</span><span class="m-partner-sub">SheLeads 2.0 sponsor</span></div>`,
  ...Array.from({ length: 6 }, () => `<div class="m-partner-cell"><span class="m-partner-label m-partner-label--ph">Partner Name</span></div>`),
];
const connectHtml = shell({
  title: 'HARVEST — Connect',
  active: 'connect',
  body: `
    ${pageHero({
      word: 'HELLO',
      photo: 'connect-hero.webp',
      photoAlt: 'Handshake in front of Presidency University campus',
      title: 'One Hello Can Change Things.',
      sub: 'Join, partner with us, or just ask.',
    })}

    <section class="m-cream m-connect-partners">
      <h2 class="m-stmt m-fade">No Farm Thrives <span class="accent-leaf">On Its Own.</span></h2>
      <div class="m-partner-grid m-fade">
        ${mPartners.join('\n        ')}
      </div>
    </section>

    ${waveToDark}

    <section class="m-dark m-connect-form-band">
      <h2 class="m-stmt m-fade">Skip The Speech. <span class="accent-lime">Just Say Hi.</span></h2>
      <div class="m-pill-tabs" role="tablist" aria-label="Message type">
        <button type="button" class="m-pill-tab is-active" role="tab" aria-selected="true" data-topic="Join">Join</button>
        <button type="button" class="m-pill-tab" role="tab" aria-selected="false" data-topic="Partner">Partner</button>
        <button type="button" class="m-pill-tab" role="tab" aria-selected="false" data-topic="Ask">Ask</button>
      </div>

      <form id="m-connect-form" class="m-form" novalidate>
        <input id="m-connect-topic" type="hidden" value="Join">
        <div class="m-field">
          <label for="m-c-name" class="m-sr-only">Your name</label>
          <input id="m-c-name" type="text" autocomplete="name" placeholder="Your name">
        </div>
        <div class="m-field">
          <label for="m-c-email" class="m-sr-only">Your email</label>
          <input id="m-c-email" type="email" autocomplete="email" placeholder="Your email">
        </div>
        <div class="m-field">
          <label for="m-c-message" class="m-sr-only">Your message</label>
          <textarea id="m-c-message" placeholder="Your message"></textarea>
        </div>
        <p id="m-connect-msg" class="m-form-msg" role="status" aria-live="polite" hidden></p>
        <button type="submit" class="m-btn m-btn--lime m-btn--full">Send ${ICON.arrow}</button>
      </form>
    </section>

    ${waveCreamOnDark}

    <section class="m-cream m-connect-visit">
      <h2 class="m-stmt m-fade">Come See <span class="accent-leaf">What's Growing.</span></h2>
      <div class="m-map-card m-fade">
        <img src="assets/connect-map.webp" alt="Map showing Presidency University, Itgalpur, Bengaluru" loading="lazy">
      </div>
      <div class="m-info-rows m-fade">
        <div class="m-info-row">
          <span class="m-info-icon">${ICON.pinLg}</span>
          <div>
            <div class="m-info-title">Presidency University</div>
            <div class="m-info-sub">Itgalpur, Rajanakunte, Bengaluru 560064</div>
          </div>
        </div>
        <a href="mailto:harvest@presidencyuniversity.in" class="m-info-row">
          <span class="m-info-icon">${ICON.mail}</span>
          <div>
            <div class="m-info-title">Email</div>
            <div class="m-info-sub">harvest@presidencyuniversity.in</div>
          </div>
        </a>
        <a href="tel:+918023097000" class="m-info-row">
          <span class="m-info-icon">${ICON.phone}</span>
          <div>
            <div class="m-info-title">Phone</div>
            <div class="m-info-sub">+91 80 2309 7000</div>
          </div>
        </a>
      </div>
    </section>

    ${footer}`,
});

fs.writeFileSync(path.join(OUT, 'home.html'), homeHtml);
fs.writeFileSync(path.join(OUT, 'story.html'), storyHtml);
fs.writeFileSync(path.join(OUT, 'events.html'), eventsHtml);
fs.writeFileSync(path.join(OUT, 'people.html'), peopleHtml);
fs.writeFileSync(path.join(OUT, 'connect.html'), connectHtml);
console.log('Built m/home.html, m/story.html, m/events.html, m/people.html, m/connect.html');
