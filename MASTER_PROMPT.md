# HARVEST Website: Master Build Prompt (for Antigravity)

**How to use:** Put this file at the repo root as `MASTER_PROMPT.md` and put all 13 reference images in `/reference/`. Then tell the agent: *"Read MASTER_PROMPT.md completely. Execute Phase 0 only. Stop at the gate."* Never let it run ahead of a gate.

---

## 1. Mission

Recreate the HARVEST Agri-Tech Innovation Club website (Presidency University) from the supplied reference images so that each page is **visually indistinguishable** from its reference at the reference resolution. Accuracy and precision outrank speed, elegance of code, and your own design taste. You are a **replicator, not a designer**. Do not "improve" anything.

## 2. Non-negotiables

1. **Every page fits in one view. No scrolling, ever.** At any viewport, `document.documentElement.scrollHeight <= innerHeight` and `scrollWidth <= innerWidth`, and no scrollbars are visible. All 8 references fit in a single frame. If any page ever appears to need scrolling, stop and tell me instead of letting it scroll.
2. **One page at a time.** Finish, verify, and report one page, then **STOP** and wait for me to reply `APPROVED <page>`. Do not start the next page, and do not edit approved pages except to fix a shared-component bug (see 3.4).
3. **The reference image is the source of truth.** If this document and an image disagree, the image wins. Measure; never eyeball. Never say "approximately matches". Report numbers.
4. **Copy is exact.** Same words, punctuation, capitalization, line breaks. Flag typos and contradictions (section 14) rather than silently fixing them.
5. **No invented content, no extra sections, no new features** beyond what section 13 allows, and none of those may change the default-state pixels.
6. Do not claim a page matches without having rendered it, compared it, and shown me the evidence.

## 3. Workflow

### 3.1 Phases
- **Phase 0, Foundation:** repo, stage system, tools, asset extraction, tokens, fonts, shared components. Gate.
- **Phase 1 to 8, one page each, in this order:** Home, About, Journey, Events, People, Gallery, Collaborations, Contact. Gate after each.
- **Phase 9, Integration:** link wiring, interactions, regression pass over all approved pages. Gate.

### 3.2 Per-page cycle (repeat for every page)
1. **Measure.** Zoom into the reference (crop at 3x to 4x) and build `/spec/<page>.json`: for every element, a name, a bounding box `[x, y, w, h]` in reference pixels, font size, weight, color, and the exact text. Use my approximate coordinates in section 12 only as a starting map.
2. **Plan.** Write a short implementation plan: components reused, new components, image slots, risks.
3. **Build** HTML and CSS using px values taken straight from the spec (see the stage system, section 5).
4. **Snapshot** at exactly 1536x1024, DPR 1.
5. **Compare** with the toolkit (section 7): side-by-side, 50% overlay, difference heatmap, bounding-box audit.
6. **Fix and repeat** until the acceptance gate (section 16) passes. Minimum 3 compare-fix rounds unless the first already passes.
7. **Report** in the format in section 15, then STOP.

### 3.3 Mode
Use planning mode. Produce the plan, task list, and walkthrough (with screenshots) as artifacts if your environment supports them.

### 3.4 Shared-component rule
Shared components (navbar, rail, stat strip, buttons, and so on) live in one place. A page may override a shared component's position or size **only** through variables in `css/pages/<page>.css`, because the references differ by a few pixels page to page. If a bug fix changes a shared component, re-run all approved pages against their saved baselines in `/baselines/` and report any pixel change.

---

## 4. Inputs and asset map

The 13 uploaded files map to these roles. Copy them into `/reference/` using the role names.

| Original file | Role name | What it is |
|---|---|---|
| Harvest_Agri-Tech_Innovation_Club.png | `asset-wordmark.png` | **Source asset.** Big HARVEST wordmark + leaf + "AGRI-TECH INNOVATION CLUB" + "INNOVATE. LEAD. IMPACT." + chevrons. Used in the Home hero. |
| Harvest_AgriTech_Innovation_Hub.png | `page-home.png` | Reference: Home |
| Harvest_AI__Shaping_Tomorrow.png | `asset-hero-robot.png` | **Source asset.** Robot + navy circle + hexagon icons + speech bubble. Used on the Home hero. |
| Harvest_Collaborations__Growing_Stronger_Together.png | `page-collaborations.png` | Reference: Collaborations |
| Harvest_Events__Ideas_Grow_Here.png | `page-events.png` | Reference: Events |
| Harvest_Gallery__Moments_That_Matter.png | `page-gallery.png` | Reference: Gallery |
| Harvest_Journey__Growing_Ideas__Creating_Impact.png | `page-journey.png` | Reference: Journey |
| Harvest_People__Growing_a_Greener_Tomorrow.png | `page-people-A.png` | Reference: People, **variant A** ("People behind a greener tomorrow") |
| Harvest_People__Ideas_Grow_Here.png | `page-people-B.png` | Reference: People, **variant B** ("People plant possibilities") |
| Harvest_People__Ideas_Grow_Here__1_.png | `page-people-B-dup.png` | Pixel duplicate of B. Verify with a hash, then ignore it. |
| HARVEST_University_Contact_Page_Mockup.png | `page-contact.png` | Reference: Contact |
| Harvest__Innovation_Rooted_in_Purpose.png | `page-about.png` | Reference: About |
| Presidency_University_Harvest_Innovation_Banner.png | `asset-logos.png` | **Source asset.** Presidency logo + "50 Years" seal + divider + HARVEST logo lockup |

**People page decision (default):** build **variant B** as `people.html`. Build variant A only if I ask for it (`people-alt.html`). The names differ between the variants, so they are not interchangeable.

**Source assets are used as real assets, not rebuilt.** Crop them with pixel-exact coordinates and remove their white backgrounds with a clean alpha (colour-key or rembg, then inspect the edges at 400%). The Home hero art is `asset-hero-robot.png` scaled and positioned: find its exact scale and offset in `page-home.png` by **template matching** (OpenCV `matchTemplate` over a few scales), and do not guess. Since the art has a pure-white background and the page background is slightly off-white, place it with `mix-blend-mode: multiply` so no box is visible.

From `asset-logos.png`, export two logos: `presidency-logo.png` (book-and-birds emblem + "PRESIDENCY UNIVERSITY" + "GAIN MORE KNOWLEDGE / REACH GREATER HEIGHTS"; **without** the 50-years seal) and `harvest-logo.png` (leaf-circle emblem + HARVEST + "AgriTech Innovation"). The navbar uses these two with a vertical divider between them. The "Hybrid AI and Robotics for Vitality Enhancement and Sustainable Transformation" tagline in the navbar is live HTML text.

---

## 5. Stage system (this is how "no scroll" and "pixel-exact" are both achieved)

All 8 references are **1536x1024 (3:2)**. Verify with a script before starting. Build every page inside a fixed **1536x1024 stage** where **1 CSS px = 1 reference px**, then scale the whole stage uniformly to fit the viewport. This makes measured values map straight to CSS and guarantees one-screen layout at any window size.

```css
html, body { margin:0; height:100%; overflow:hidden; background:var(--page-bg); }
.viewport { position:fixed; inset:0; overflow:hidden; }
.stage {
  position:absolute; left:50%; top:50%;
  width:1536px; height:1024px;
  transform-origin:center center;
  transform:translate(-50%,-50%) scale(var(--k,1));
  overflow:hidden;               /* nothing may spill outside the stage */
}
```
```js
// js/stage.js: runs immediately and on resize
const fit = () => document.documentElement.style.setProperty(
  '--k', Math.min(innerWidth/1536, innerHeight/1024));
fit(); addEventListener('resize', fit);
```

Rules:
- Absolute or grid positioning inside the stage is allowed and expected where it gives the exact result. Prefer CSS grid and flex for structure, with explicit px sizes taken from the spec.
- Outside the stage (letterbox gutters on non-3:2 screens), paint only the page background colour, and extend only the white navbar background to full viewport width. Do not stretch photos.
- Verification viewport is **exactly 1536x1024, DPR 1**. Also run smoke tests at 1920x1080, 1440x900, 1366x768, and 1280x720 that check no scroll, nothing clipped, and nothing overlapping. Pixel comparison happens only at 1536x1024.
- Text must stay live HTML text (selectable, accessible), never baked into images, except where the reference itself bakes it into a source asset (the Home robot art).
- Desktop only. Mobile layouts are out of scope for now. Do not make them up.

---

## 6. Stack and structure

Static multi-page site: **plain HTML + CSS + vanilla JS. No frameworks, no Tailwind, no UI kits.** (Maximum control over pixels; easy to port later.)

```
/reference/            role-named reference images (read-only)
/spec/<page>.json      hand-measured element specs
/baselines/            approved screenshots per page
/assets/images/<page>/ photos used by pages (see section 11)
/assets/prompts/<page>/ reverse-engineered image prompts
/assets/manifest.json  every image slot: id, page, ref rect, aspect, source (crop|generated), prompt path
/assets/svg/           leaf, chevrons, hex frames, all line icons
/css/tokens.css  /css/base.css  /css/components.css  /css/pages/<page>.css
/js/stage.js  /js/shared.js (injects navbar, rail, stat strip)  /js/pages/<page>.js
/tools/                inspect, snap, compare, measure scripts (section 7)
index.html about.html journey.html events.html people.html gallery.html collaborations.html contact.html
```

Self-host fonts if possible (or use Google Fonts with `font-display:block`). Screenshot scripts must wait for `document.fonts.ready` and for all images to decode.

---

## 7. Measurement and verification toolkit (build in Phase 0)

Build these tools first and use them for every page. If a browser subagent is available you may use it for visual checks, but the numeric checks below are **mandatory**.

- `tools/inspect.py <img>`: prints dimensions and a hash. `tools/crop.py <img> x y w h scale out`: zoomed crop. `tools/color.py <img> x y [w h]`: mean and dominant colour at a point or region. **Sample every colour from the references with this; the hex values in section 8 are only estimates.**
- `tools/snap.mjs <page> [--w 1536 --h 1024 --dpr 1]` (Playwright): loads `<page>.html?snap=1`, waits for fonts and images, saves `/out/<page>.png`, and prints scroll metrics vs viewport. `?snap=1` disables all animation, transitions, carousel autoplay, and caret blinking.
- `tools/measure.mjs <page>`: dumps bounding boxes of every `[data-ref]` element. Every element listed in `/spec/<page>.json` carries a matching `data-ref` attribute.
- `tools/compare.py <page>`: produces `/out/<page>-side.png`, `-overlay.png` (50% blend), `-diff.png` (heatmap), and a table with per-region SSIM and mean absolute error using `/spec/<page>.regions.json` (rects, with `mask:true` for photo areas that will not match pixel for pixel).
- `tools/audit.py <page>`: compares `measure` output to the spec. Prints each element's delta in x, y, w, h and flags any over tolerance.

---

## 8. Design tokens (estimates; verify by sampling)

```css
:root{
  --page-bg:#F7FAF4;        /* off-white with faint green tint */
  --card-bg:#FFFFFF;  --card-border:#E2EAD9;
  --green-950:#0E4A0C;      /* HARVEST wordmark, big headline green */
  --green-800:#1E5A0F;      /* headline accent words (TOMORROW., PURPOSE.) */
  --green-700:#2D6A16;      /* button fill (subtle gradient to ~#245A10), pill text */
  --green-500:#6BB43A;  --lime-500:#8DC63F;   /* leaf, accents */
  --lime-300:#BCD630;       /* stat numbers on navy, bright highlights */
  --navy-950:#0A1F44;       /* headline navy, body-heading navy */
  --navy-900:#0A2347;       /* stat strip, dark panels */
  --navy-800:#0C2A52;
  --ink:#2A2F2A;  --muted:#5B6B5B;
  --pill-bg:#E5F1D6;  --pill-text:#2D6A16;  --chip-border:#D5DDD0;
  --radius-card:10px; --radius-strip:14px; --radius-btn:6px;
  --shadow-card:0 2px 8px rgba(10,31,68,.06);
}
```
Recurring motifs (replicate exactly where the reference shows them): lime dot-grid patterns (about 6px pitch; e.g. left edge of Home y~530 to 950, bottom-left of Home cards, right of Journey hero, Journey numbers panel top-right); the triple-chevron mark (dark green, mid green, grey); the leaf glyph (gradient green) used at headline ends; hexagon-framed line icons; a short green underline bar under several headings and quotes.

---

## 9. Typography (identify by testing, not by trust)

- **Display / headings** (condensed heavy italic caps, e.g. "STRONGER TOGETHER."): start with **Barlow Condensed 800 italic**. Card titles like "Tata Trusts" and "AI in Agriculture Workshop" are condensed bold mixed case (Barlow Condensed 600/700). Test Barlow Condensed, Oswald, Roboto Condensed, and Fjalla One by rendering the same headline and measuring width/height against the reference. Keep the best fit. Headline cap height is about 50px, which implies about 70 to 74px font size with line-height about 0.92. Verify. Headlines mix navy and green (usually the last word or line is green).
- **Body / UI:** **Inter** 400/500/600. Nav links: uppercase, about 12.5px, weight 500. Breadcrumb about 14px. Eyebrows ("COLLABORATIONS"): about 16 to 17px, 700, uppercase, green. Hero paragraph: about 18px on inner pages (line pitch about 21.5px), about 19px/26px on Home.
- **Script** ("Ideas Grow Here", "A Greener Tomorrow Together", rotated about -8 degrees, white on photos, with a leaf): handwritten monoline script. A/B candidates: Caveat (600/700), Kalam, Nanum Pen Script, Homemade Apple, Reenie Beanie. Pick by overlay.
- **Quotes** (e.g. "Collaboration is the soil in which real change grows."): light italic. Identify by zooming; start with Inter Italic 300/400, then try a handwritten-italic alternative if the overlay disagrees.
- **Home hero** uses `asset-wordmark.png` for the HARVEST wordmark block, not live text.

---

## 10. Shared components (canonical metrics from inner pages; per-page overrides allowed, section 3.4)

1. **Navbar** (white, about 72px tall; on Journey it sits lower, centred at about y57): Presidency logo, divider, HARVEST logo, tagline (2 lines, about 9px, navy; **omitted on Home**), then links `HOME ABOUT JOURNEY EVENTS PEOPLE GALLERY COLLABORATIONS CONTACT`, then **JOIN HARVEST →** (filled green, about 148x36, radius about 6, arrow icon), then a hamburger icon (3 navy lines). Active link: green text with a 2px green underline about 6px below. Home's navbar is larger and has different spacing: logos x43 to 500, links start x550, button x1228 to 1417, y24 to 68. Build one component with a `home` variant.
2. **Left social rail:** vertical "FOLLOW HARVEST" (rotated -90, navy, letter-spaced) at x about 45 (Home: 62), a thin green vertical line below it, then four navy glyphs in order: Instagram, LinkedIn ("in"), YouTube, mail. Faint vertical divider line about x85 on inner pages.
3. **Breadcrumb:** `Home > <Page>`, Inter about 14px, navy, y about 90 to 105 (Journey: 132).
4. **Eyebrow:** triple-chevron mark + uppercase green label + a long thin hairline extending right.
5. **Hero band** (inner pages): full-bleed photo from x0 to x1536 (about 72 to 80 up to about 340 to 369), with a **left-side white-to-transparent gradient** (apply this in CSS over a photo that is cropped from the right region only, never bake the gradient into the photo), headline left, script "Ideas Grow Here" with a leaf and a right-aligned list of 4 or 5 uppercase words with a thin white vertical line on its left and a short lime underline below.
6. **Stat strip:** navy rounded bar (radius about 14) with 5 columns separated by thin vertical dividers, each with a lime outline icon + small uppercase label + value. Columns: calendar / `ESTABLISHED ON` / **`10 NOV 2023`**; people / `CLUB MEMBERS` / **`500+`** / `and growing`; target / `EVENTS & INITIATIVES` / **`14+`** / `this year`; handshake / `COLLABORATIONS` / `Industry & Academia` / `Partners`; globe / `FOCUS AREAS` / `AI • Robotics` / `AgriTech • Sustainability`. Right end: script "Ideas Grow Here" + leaf (inner pages), a leaf photo (About), or nothing (Home). Position and height differ per page (Home y601 to 715 mid-page; inner pages about y900 to 1004, height about 91 to 99). Measure each.
7. **Buttons:** filled green (with arrow `→`), outlined navy or green (with arrow or play-circle), small outlined "VIEW ALL →" text links.
8. **Round arrow button:** circle (about 24px) with a thin outline and a right arrow, used at the end of list rows and tiles.
9. **Cards:** white, 1px `--card-border`, radius 10, soft shadow; filter pills (inactive: white, light border; active: filled green, white text); tag pills (light-green fill, green text, small).
10. **Icons:** author inline SVGs (Lucide-like, stroke about 1.5 to 2). Hexagon frames for hero icons. One shared `leaf` symbol and one `chevrons` symbol.

---

## 11. Image and placeholder pipeline (do this for every page)

Many photos, portraits, partner logos, and decorative leaf cutouts in the references are **placeholders** that I will replace later. The layout must never depend on the current pixels.

For **each photo slot**:
1. **Crop** the slot from the reference at 1:1 into `assets/images/<page>/<slot>.png` (or .jpg), so the first build matches exactly. For slots with overlays (gradients, tags, titles, date boxes), crop only the clean photo area and rebuild the overlays in HTML and CSS.
2. **Register** it in `assets/manifest.json` with: id, page, reference rect, aspect ratio, `object-fit:cover` and `object-position`, source=`crop`.
3. **Reverse-prompt it.** Write `assets/prompts/<page>/<slot>.md` with: subject and action; people count, generic attire and pose (no real or identifiable individuals); environment; composition and camera (angle, focal length, depth of field); lighting and time of day; colour grade (deep greens, navy, warm golden sunlight); style (photoreal documentary); output size (2x the slot size) and aspect ratio; and a negative prompt (no text artifacts, no watermarks, no warped hands or faces). **Any legible text inside an image** (stage screens, "PRESIDENCY UNIVERSITY" building sign, banners) must be composited as HTML or SVG overlay where practical, and noted in the prompt.
4. **If image generation is available** in your environment, generate replacements from these prompts into `assets/images/<page>/gen/` **without overwriting** the crops. Swap by changing only the manifest `source` and path. Layout, crops, and sizes must not change.
5. Team and alumni portraits: file as `assets/images/people/<slug>.jpg` so I can drop in real photos. Prompt: shoulders-up headshot, soft neutral background, same framing as the slot.
6. Third-party logos on Collaborations (NABARD, ICAR, Tata Trusts, Bosch, Corteva, IIT Bombay, Cropin, WWF): recreate as clean SVG or typographic approximations that match the reference, or use official files if I supply them. Mark each in the manifest as `placeholder-logo`.
7. Decorative leaf cutouts and corner foliage: crop with clean alpha, or generate as transparent PNG from a prompt. Keep exact position and size from the reference.

---

## 12. Page specs

Coordinates are in reference pixels (1536x1024) and are **approximate starting points**. Measure and replace them in `/spec/<page>.json`. Copy below is my transcription; the image wins, and discrepancies go in the report.

### P1. Home (`index.html`, `page-home.png`)
- **Navbar:** Home variant, no tagline, active `HOME`. **Rail:** FOLLOW HARVEST at x62, y185 to 312; icons at y406, 456, 504, 553.
- **Hero left:** `asset-wordmark.png` crop (HARVEST + leaf x125 to 722, y170 to 315; "AGRI-TECH INNOVATION CLUB" x125 to 678, y325 to 380; "INNOVATE. LEAD. IMPACT." + chevrons + gradient underline to about y437). Paragraph (x125 to 714, y458 to 503): "Bringing together technology and agriculture to build smart solutions for real-world problems and create a sustainable future." Buttons: `EXPLORE HARVEST →` (filled, x126 to 361, y527 to 575) and `WATCH INTRO ▷` (outlined navy, x381 to 569).
- **Hero right:** `asset-hero-robot.png` placed at about x745 to 1536, y85 to 600 (find exact via template matching). It sits behind the stat strip.
- **Stat strip:** x111 to 1454, y601 to 715, dividers at about x383, 640, 917, 1181. No script. 
- **Bottom row (y738 to 1005):**
  - "WHY JOIN" (navy) / "HARVEST?" (green) at x111, y765 to 835, with chevrons above and a short line below; paragraph "Work on real-world projects, collaborate with like-minded people, and build skills that make an impact."; `KNOW MORE →` outlined button (x111 to 254, y956 to 990).
  - **4 cards** at x323, 506, 689, 872 (each about 166 wide, y745 to 990): green circular icon (about 66px, centred at y794) + green condensed title + centred description + dotted pattern bottom-left + green triangle bottom-right holding a small diagonal arrow. `INNOVATE` "Work on real-world projects with cutting-edge technology." / `COLLABORATE` "Learn, share and grow with a passionate community." / `LEAD` "Take initiative, build skills and become a future leader." / `IMPACT` "Create solutions that drive sustainability and positive change."
  - **Upcoming Events panel** (x1060 to 1455, y738 to 1005, navy, radius about 12): green angled header tab "UPCOMING EVENTS" + `VIEW ALL →`; 3 rows with a white date box and a round arrow: `15 JUN` "Ai in Agriculture Workshop" / "Hands-on session on AI applications in modern farming."; `28 JUN` "Harvest Hackathon 1.0" / "Solve real problems. Build real solutions."; `12 JUL` "Industry Connect" / "Interact with innovators and industry leaders."; pager dots at y990 (first lime, others white).

### P2. About (`about.html`, `page-about.png`)
- Active `ABOUT`; breadcrumb "Home > About" (y101). Eyebrow `ABOUT HARVEST` (y136).
- **H1:** "INNOVATION" / "ROOTED IN **PURPOSE.**" (x116 to 617, y158 to 290) + leaf (x548 to 594, y175 to 222). Spaced subtitle (wide letter-spacing, about 0.3em, with chevrons): "TECHNOLOGY FOR A GREENER TOMORROW" (y315). Para 1 (HARVEST in bold): "HARVEST is the official student club of Presidency University, focused on AgriTech innovation through AI and Robotics." Para 2: "We bridge the gap between technology and agriculture to solve real-world challenges and create a positive impact on communities and the environment." Button `DISCOVER OUR JOURNEY →` (outlined green, x116 to 373, y466 to 501).
- **Hex list** (x676 to 850): hexagon-framed icons with labels `AI` (y146), `ROBOTICS` (y228), `AGRICULTURE` (y310), `SUSTAINABILITY` (y390), joined by thin arc lines; below, "PEOPLE × TECHNOLOGY ×" / "A GREENER TOMORROW" (y456 to 476).
- **Right photo:** field with robot tractor, drone spraying, robotic arm, masked by a large circular arc on its left edge (x about 870 to 1536, y78 to 525); hex icon overlays; top-right white text "CULTIVATING / INNOVATION / FOR A BRIGHTER / TOMORROW".
- **Mission/Vision band** (full-bleed navy, y526 to 638, leaf photo at far left x0 to 100): target icon + "OUR MISSION" (lime) "To empower students with knowledge and skills in AI, Robotics and AgriTech, and use innovation to address agricultural challenges for a better tomorrow."; divider x622; eye icon + "OUR VISION" "To be a leading student-driven AgriTech community that inspires innovation, fosters sustainability and creates lasting global impact."
- **Quote card** (rounded photo card x1164 to 1511, y528 to 903, sprout in soil): large quote mark + "Innovation / in agriculture / is not just about / growing food; / it's about growing / a better future." — "— Unknown"; script "Ideas Grow Here" bottom-right.
- **What We Do** (y657 to 895): eyebrow `WHAT WE DO`; "LEARN. / BUILD. / COLLABORATE. / IMPACT." (last word green) + leaf; "We focus on building future-ready solutions through learning, building, collaborating and creating meaningful impact."; `EXPLORE MORE →` (x185 to 315, y866 to 893); small "IDEAS GROW HERE" at right (x1022 to 1136, y657). **4 cards** at x333, 537, 740, 944 (about 192 wide, y675 to 895): line icon, title, short green bar, centred text, arrow: `AI & ROBOTICS` "Exploring intelligent systems and automation to solve complex agricultural problems."; `AGRICULTURE` "Promoting sustainable farming, precision agriculture and rural development."; `COMMUNITY` "Building a passionate community of learners, innovators and future leaders."; `COLLABORATION` "Partnering with industry, academia and organizations to drive innovation and create impact."
- **Stat strip** y915 to 1009, with a leaf photo at the right end instead of the script.

### P3. Journey (`journey.html`, `page-journey.png`)
- Navbar sits lower (links centred about y57); active `JOURNEY`; breadcrumb y132; eyebrow `OUR JOURNEY` y169.
- **H1:** "A GREENER **TOMORROW,**" / "ONE STEP AT A TIME." + leaf (y190 to 312). Para: "From a shared vision to a growing community, HARVEST has come a long way, Our journey is a story of curiosity, collaboration, innovation, and real-world impact." (copied exactly; see flags).
- **Hero photo:** hand holding a seedling in soil with circular icon overlays; university building behind, fading left. Quote "“A journey of impact, rooted in purpose.”" (x1171 to 1388, y308 to 365, lime underline). Script "Ideas Grow Here" at about x1410 to 1495, y205 to 305. Lime dot-grid at right.
- **Timeline:** labels `2023, 2024, 2025, 2026, BEYOND` (green condensed, centres x204, 427, 650, 873, 1095, y435; small leaves by 2024 and BEYOND); a thin green line at y465 with ring nodes at those x's and small dots between.
- **5 cards** (x113, 336, 559, 781, 1002; each about 186 wide; y488 to 720): top photo (about 84px tall), condensed title, text, short green dash, green triangle with a chevron bottom-right. `THE BEGINNING` "HARVEST was established with a vision to unite technology and agriculture for a sustainable future." / `BUILDING MOMENTUM` "Organized workshops, expert talks, and hands-on sessions, growing our community and skill base." / `EXPANDING IMPACT` "Launched innovative projects, collaborated with industry and academia, and reached 500+ members." / `SCALING NEW HEIGHTS` "Aiming for larger collaborations, real-world deployments, and greater community impact." / `A SUSTAINABLE FUTURE` "Continuing to innovate, empower, and create solutions for a greener, more resilient world."
- **Numbers panel** (navy, x1215 to 1496, y402 to 797, radius about 10): "OUR JOURNEY IN NUMBERS" + leaf; rows (lime number, white label, lime outline icon): `500+` Club Members and growing / `14+` Events & Initiatives / `10+` Collaborations / `5+` Key Projects / `1` Shared Purpose; footer "More than numbers, it's a movement." with a short lime underline.
- **Key Milestones strip** (x52 to 1205, y748 to 895): left block (chevrons, "KEY MILESTONES", `EXPLORE OUR STORY →`); round carousel arrows at x308 and x1173 (y818); 6 thumbnails with title + date: Inaugural Event / Nov 2023; First Workshop / Feb 2024; Harvest Hackathon / Jun 2024; First Prototype / Oct 2024; Industry Visit / Mar 2025; AgriTech Expo / Jul 2025.
- **Stat strip** y903 to 998 with the script.

### P4. Events (`events.html`, `page-events.png`)
- Active `EVENTS`; breadcrumb y105; eyebrow `OUR EVENTS` y141. **H1:** "IDEAS TODAY," / "A GREENER **TOMORROW.**" + leaf (y163 to 282). Para: "From hands-on workshops to impactful collaborations, HARVEST hosts a variety of events that bring together ideas, innovation, and a shared passion for a sustainable future."
- **Hero band** y80 to 369: drone over a field with the university behind, four hexagon icons (bulb, plant, hands + plant, people), top text "LEARN / COLLABORATE / INNOVATE / CREATE IMPACT" (x1171, y104 to 180), script bottom-right.
- **Filter row** y385 to 421: pills `All Events` (filled green, x113 to 234), `Workshops`, `Hackathons`, `Seminars`, `Industry Connect`, `Competitions`, `Community Initiatives`; search field `Search events...` with magnifier (x1177 to 1489).
- **Featured Event panel** (x91 to 898, y447 to 683, tab label "FEATURED EVENT" with chevrons): photo (x113 to 489, y482 to 666) with a green `WORKSHOP` tag and a date box `15 JUN 2025`; title "AI in Agriculture Workshop"; "Hands-on session on AI applications in modern farming."; meta rows: pin "Presidency University", clock "10:00 AM – 4:00 PM", people "Open for all students"; `Register Now →` (filled green, x517 to 675, y623 to 660).
- **Upcoming Events panel** (x918 to 1502, y447 to 683; `VIEW ALL →`): `28 JUN` "HARVEST Hackathon 1.0" / "Solve real problems. Build real solutions." / tags Hackathon, On-Campus; `12 JUL` "Industry Connect" / "Interact with innovators and industry leaders." / Industry Connect, Auditorium; `26 JUL` "Sustainability Talk Series" / "Ideas and actions for a resilient future." / Seminar, Online; each row ends with a round arrow.
- **Past Events panel** (x36 to 981, y698 to 897; `EXPLORE GALLERY →`): 6 cards (photo about 137x78, title + round arrow, month/year, pill tag): Inaugural Event / Nov 2023 / Inauguration; First Workshop / Feb 2024 / Workshop; Harvest Hackathon / Jun 2024 / Hackathon; Prototype Showcase / Oct 2024 / Showcase; "Protoytpe Visit" (**sic, see flags**) / Mar 2025 / Industry Connect; AgriTech Expo / Jul 2025 / Expo.
- **CTA panel** (x999 to 1502, y701 to 897, dark green photo with sprout): "BE A PART OF / WHAT'S NEXT"; "Join our events, meet changemakers, and contribute to a more sustainable tomorrow."; `EXPLORE EVENTS →` (white button); right list with line icons: Network, Learn, Build, Create Impact.
- **Stat strip** y912 to 1003 with the script.

### P5. People, variant B (`people.html`, `page-people-B.png`)
- Active `PEOPLE`; breadcrumb y89; eyebrow `OUR PEOPLE` y120. **H1:** "PEOPLE" / "PLANT POSSIBILITIES." + leaf. Para: "A community of dreamers, doers, and changemakers — using technology and agriculture to create a sustainable tomorrow." Four mini-features (y320 to 347, icon + two-line label, thin dividers): `Learn Together`, `Build Solutions`, `Create Impact`, `Grow Beyond`.
- **Hero band** y69 to 359: students seen from behind in black "HARVEST" hoodies, university behind; top-right quote "“A STRONGER / TOMORROW, / BUILT TOGETHER.”" with a lime underline; script bottom-right.
- **Core Team band** (y365 to 595, light-green with an angled left edge and a leaf photo at far left): people icon, chevrons, "OUR CORE TEAM" + "A diverse team driving ideas, initiatives, and impact."; `VIEW ALL →`; 6 cards (x297 to 1226, photo + name + green role + LinkedIn icon): Rohan Mehta / President; Ananya Iyer / General Secretary; Karthik Rao / Technical Lead; Sneha Kulkarni / Events Lead; Aditya Verma / Design Lead; Muskan Khan / Outreach Lead; at right a quote “Different skills. A common purpose.” with a green dash, pager dots, and two round arrows.
- **Faculty Advisors band** (y596 to 743, navy with angled ends): people icon, "FACULTY ADVISORS" / "Our mentors, our strength."; two white cards: Dr. S. Narayanan / Faculty Coordinator / “Empowering students through innovation and real-world impact.”; Dr. Kavitha R. / Faculty Coordinator / “Nurturing ideas for a sustainable and resilient future.”; right italic quote “Guidance today, greater tomorrows.” over a sprout photo; list with a book icon: Mentor, Support, Inspire, Enable.
- **Our Legacy band** (y748 to 908, light green with tree illustrations at both ends): "OUR LEGACY" / "Our former leaders continue to create impact, inspiring the next generation."; `EXPLORE OUR LEGACY →` (outlined green); carousel with arrows and 4 alumni cards: Arjun Malhotra / Former President / 2023 – 2024 / Currently AI Research Engineer at Bosch; Ishita Reddy / 2022 – 2023 / MS in Sustainable Systems, TU Munich; Vikram Sinha / 2021 – 2022 / Product Manager at Cropin; Nandini Sharma / 2020 – 2021 / Research Scholar at IISc; right quote “Once a HARVESTER, always a part of the story.”; pager dots.
- **Stat strip** y910 to 1004 with the script.
- *(Variant A, only if asked: "PEOPLE BEHIND A GREENER TOMORROW." with Leadership Team, Faculty Advisors, Core Team panels and a "A COMMUNITY THAT CREATES CHANGE" panel. Different names. Measure from `page-people-A.png`.)*

### P6. Gallery (`gallery.html`, `page-gallery.png`)
- Active `GALLERY`; breadcrumb y88; eyebrow `OUR GALLERY` y129. **H1:** "MOMENTS" / "THAT MATTER." + leaf. Para: "A glimpse into our journey — events, innovations, collaborations and the vibrant community that makes HARVEST what it is."
- **Hero band** y77 to 338: hands holding a camera whose screen shows an event; script "Ideas Grow Here" at about x745 to 865 (centre-left of the photo, not the right); right list "PEOPLE / IDEAS / INNOVATION / IMPACT".
- **Filter row** y352 to 385: `All` (filled), then pills with small icons: Events, Workshops, Hackathons, Industry Visits, Seminars, Community, Celebrations; search "Search photos, events, or keywords..." with magnifier; dropdowns `All Years` and `All Categories`.
- **Grid**, 8 rounded tiles with a bottom dark gradient, white bold title, caption, and a round arrow at right. Row 1 (y407 to 636): x90 to 379 "Inaugural Event 2023" / "Building a greener tomorrow together."; x387 to 641 "AI in Agriculture Workshop" / "Hands-on innovation in action."; x650 to 902 "HARVEST Hackathon" / "Ideas. Solutions. Real Impact."; x910 to 1160 "Prototype Showcase" / "From ideas to implementation." Row 2 (y643 to 862): x90 to 348 "Expert Talk Series" / "Learning from industry leaders."; x356 to 629 "Industry Visit" / "Bridging classroom and real world."; x637 to 903 "HARVEST Day" / "Celebrating our community."; x911 to 1160 "Competitions" / "Turning ideas into recognition." Tile widths vary; reproduce exactly.
- **Right column** (x1178 to 1501): "OUR GALLERY IN NUMBERS" card (y401 to 587; `1000+` Photos & Videos, `50+` Events Covered, `500+` Participants, `6` Years of Memories; leaf photo top-right); video card (y600 to 760: drone-over-field photo, centred play button, "A Glimpse of HARVEST" / "Watch Our Journey", duration `02:36`); quote card (y769 to 872): “More than just pictures, these are stories of people, purpose, and progress.” with a green underline and leaf.
- **Stat strip** y890 to 988 with the script.

### P7. Collaborations (`collaborations.html`, `page-collaborations.png`)
- Active `COLLABORATIONS`; breadcrumb y96; eyebrow `COLLABORATIONS` y137. **H1:** "STRONGER" / "TOGETHER." + leaf (y160 to 285). Para: "We collaborate with industry leaders, academic institutions, startups, and communities to drive innovation, create opportunities, and build a more sustainable tomorrow."
- **Hero band** y72 to 358: handshake photo with the university behind; script at about x1250 to 1340, y210 to 315; right list "PEOPLE / IDEAS / PARTNERSHIPS / A GREENER / TOMORROW".
- **Our Partners panel** (x84 to 1487, y366 to 648): "OUR PARTNERS" / "Organizations that grow with us."; filter pills (x857 to 1472): `All` (filled), `Industry`, `Academia`, `Startups`, `NGOs`, `Government`, `Community`. **8 partner cards** (x90 to 1479, y430 to 645, logo area + name + description + tag pill): NABARD / "Supporting rural innovation and sustainable agriculture." / Government; ICAR / "Knowledge partnership for agricultural research and development." / Research; Tata Trusts / "Enabling grassroots impact through innovation and funding support." / CSR; Bosch / "Technology collaboration for smart and sustainable farming solutions." / Industry; Corteva Agriscience / "Partnering for farmer-centric innovation and modern agri-solutions." / Industry; IIT Bombay / "Academic collaboration and knowledge exchange programs." / Academia; Cropin / "Data-driven agriculture solutions for a resilient food system." / Startup; WWF India / "Working together for environmental conservation and climate action." / NGO.
- **Bottom row (y657 to 898):** navy card "WHY COLLABORATE WITH HARVEST?" (x54 to 493) with 4 lime-icon items: "Access to a passionate and diverse student community" / "Co-create innovative solutions for real-world challenges" / "Opportunities for research, mentorship, and talent development" / "Drive measurable social and environmental impact"; photo CTA (x504 to 1012: sprout in soil) "PARTNER FOR A GREENER TOMORROW." + `LET'S COLLABORATE →` (outlined white/lime); right column: quote card (x1026 to 1486, y658 to 777) “Collaboration is the soil in which real change grows.” "— Anonymous" with leaves; "INTERESTED IN PARTNERING?" card (y787 to 898) "Let's work together to create meaningful impact through innovation, education, and sustainable action." + `GET IN TOUCH →`.
- Foliage cutouts: left edge (x0 to 50, y620 to 790), right edge (x1480 to 1536, y380 to 640), bottom-left. **Stat strip** y910 to 1000 with the script.

### P8. Contact (`contact.html`, `page-contact.png`)
- Active `CONTACT`; breadcrumb y96; eyebrow `CONTACT US` y137. **H1:** "LET'S GROW" / "TOGETHER." + leaf. Para: "Have a question, idea, or collaboration in mind? We'd love to hear from you."
- **Hero band** y74 to 354: sunlit university building photo; script "Ideas Grow Here" at about x612 to 720; right list "PEOPLE / IDEAS / CONNECTIONS / A GREENER / TOMORROW".
- **Get in Touch panel** (x84 to 900, y358 to 625): "GET IN TOUCH" / "Reach out through any of the following channels."; 4 cards (x95 to 897, y418 to 624) with light-green circular icons: **Our Location** "Presidency University / Itgalpur, Rajanakunte / Yelahanka, Bengaluru / Karnataka - 560064"; **Email Us** "harvest@presidencyuniversity.in" + "We usually respond within 24 hours."; **Call Us** "+91 80 2309 7000 / (University Main Line)" + "Ask for HARVEST Club or Student Affairs."; **Follow Us** Instagram / LinkedIn / YouTube glyphs + "Stay updated with our latest events, initiatives and stories."
- **Find Us Here panel** (x37 to 903, y641 to 875): "FIND US HERE" + "Visit our campus and be a part of our journey."; map (x47 to 532, y679 to 867) with labels *Yelahanka*, *Doddaballapura Road*, *International Airport*, *Bengaluru*, a green pin and a white callout "Presidency University / Itgalpur, Bengaluru". **Build the map as a static styled SVG or image that matches the reference. No live map tiles.** Right side: sprout icon, "COME BE A PART OF HARVEST", "Whether you're a student, faculty member, industry partner, or a changemaker — our doors are always open.", and a quote “Great ideas often begin with a simple conversation.” with a green underline.
- **Message form panel** (x919 to 1523, y365 to 877, dark navy over a foliage photo): chevrons + "SEND US A MESSAGE" / "Fill in the details and we'll get back to you soon."; fields: `Your Name *` and `Your Email *` side by side (y476 to 514, placeholders "Enter your name" / "Enter your email"); `Subject *` select (y552 to 590, "Select a subject"); `Message *` textarea (y626 to 739, "Type your message here..."); checkbox "I agree to be contacted by HARVEST."; `SEND MESSAGE →` (filled green, x1192 to 1348, y758 to 803). Right side: word list "INQUIRE / COLLABORATE / SUPPORT / JOIN / MAKE AN IMPACT" and the rotated script "A Greener Tomorrow Together" with a leaf. Foliage overlays top-right and bottom-left.
- **Stat strip** y893 to 988 with the script.

---

## 13. Interactions (allowed only if default-state pixels stay identical)

- Nav: hover underline in green; the active link as per the reference; JOIN HARVEST links to `contact.html`; the logo links to `index.html`; the hamburger opens a full-screen overlay with the same 8 links, built from the tokens (this is not in the references, so keep it minimal and consistent).
- Filter pills toggle active state and filter their lists/grids (Events, Gallery, Collaborations) **without any layout shift** (use fade/hide on items that stay in place or in a fixed grid).
- Carousels (Journey milestones, People core team and legacy, Home pager dots) work via their arrows and dots. Autoplay off in `?snap=1`.
- WATCH INTRO and the Gallery video card open a simple modal with a placeholder video.
- Contact form: client-side validation with inline error styling and a success state; no backend.
- Cards: hover lift (`translateY(-2px)`, slightly stronger shadow, 200ms). Buttons: slight darken on hover.
- Respect `prefers-reduced-motion`. Social links are `#` placeholders.

---

## 14. Content integrity flags (copy exactly, then list these in the Phase 0 report for me to decide)

- **Typos in the references:** Events Past card "Protoytpe Visit" (likely "Industry Visit"); Journey paragraph "has come a long way, Our journey…" (comma splice). Build as shown, flag them, and wait for my decision.
- **Naming inconsistency:** "Ai in Agriculture Workshop" (Home) vs "AI in Agriculture Workshop" (Events/Gallery).
- **Timeline contradictions:** the club is "ESTABLISHED ON 10 NOV 2023", but People variant B lists former presidents for 2020 to 2023, and the Gallery says "6 Years of Memories". Placeholder content; keep as shown and flag.
- **Duplicate/variant references:** `page-people-B-dup.png` is a duplicate of B; variants A and B use different people and names.
- **Unreadable detail:** if any text in a reference is too small to read confidently even at 400% zoom, list it as `UNREADABLE: <location>` and ask me. Never guess.

---

## 15. Per-page report format (post this, then STOP)

1. Side-by-side image, 50% overlay, and diff heatmap links.
2. Table: `no-scroll check`, `bounding-box audit (elements checked / within ±2px / worst delta)`, `copy check (matched / flagged)`, `colour check (points sampled / max ΔE)`, `SSIM overall and lowest 3 regions (photo regions masked)`.
3. Remaining known deviations, each with cause (for example font substitution, photo placeholder) and proposed fix.
4. Image slots created and their manifest and prompt paths.
5. Anything flagged under section 14 or any assumption you made.
6. The line: **"Awaiting `APPROVED <page>`."**

## 16. Acceptance gate (per page)

- No scroll at 1536x1024 and at the four smoke-test viewports.
- ≥95% of tracked elements within ±2px of the reference in x, y, w, h, and **every** element within ±4px.
- 100% copy match (or explicitly flagged).
- Sampled colours (at least 20 points per page, including backgrounds, text, buttons, panels) within ΔE ≤ 3.
- Fonts: size, weight, and line breaks match the reference (line wraps identical).
- Overall SSIM with photo regions masked is ≥ 0.90, and no region below 0.80 without an explanation.
- Visual overlay reviewed in 4 zoomed quadrants with no visible offset.
- Interactions from section 13 present and not altering default pixels.

---

## 17. Start

Execute **Phase 0 only**:
1. Create the repo structure; copy and role-name the references; verify all page references are 1536x1024 and hash-check the duplicate.
2. Build `stage.js`, tokens, base CSS, and the five tools in section 7.
3. Extract source assets (logos, wordmark, robot art) with clean alpha; template-match the robot art placement in the Home reference.
4. Sample colours and test font candidates (display, body, script, quote italic); report the winners with measurements.
5. Build the shared components (navbar with `home` variant, rail, breadcrumb, eyebrow, buttons, stat strip, cards, pills, round arrow) on a throwaway test page and verify each against the reference crops.
6. Post the Phase 0 report (including section 14 flags), then STOP and wait for me to say `START Phase 1: Home`.
