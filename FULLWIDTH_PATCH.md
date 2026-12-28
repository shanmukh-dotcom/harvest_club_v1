# HARVEST Full-Width Patch (supersedes Section 5 "Stage system" and its gutter rule in MASTER_PROMPT.md)

## 1. What is wrong right now

The Home page has two modes, and **both are unacceptable**:

- **"1536px Canvas"** scales a fixed 3:2 stage to fit, which leaves empty white gutters on the left and right on any wider screen (for example about 1917x991).
- **"Full Width"** scales the page by width instead. At a normal laptop or desktop window that makes the page taller than the window, so it **scrolls** and looks zoomed out.

Delete the mode toggle ("Full Width / 1536px Canvas") and both behaviours. There must be **one** mode.

## 2. The requirement (non-negotiable)

1. The page fills **100% of the viewport width and 100% of the viewport height**. No side gutters, no letterboxing, no scrollbars, no toggle.
2. At exactly **1536x1024** (DPR 1) the page is **pixel-identical to the approved Home baseline**. The look I approved must not change at all.
3. Nothing is ever distorted: no stretched text, icons, photos or art; aspect ratios stay intact.
4. Text is never reflowed into different line breaks at 1536x1024. At other sizes, extra space goes into elastic regions (section 4), not into bigger or stretched text.

## 3. Replace the stage system with a Fluid Stage

The **design space** is no longer fixed at 1536x1024. It is *at least* 1536x1024 and grows to match the window's aspect ratio. All CSS values stay in design px, exactly as measured from the references.

```js
// js/stage.js (replaces the old one)
const root = document.documentElement;
const fit = () => {
  const k = Math.min(innerWidth / 1536, innerHeight / 1024); // uniform scale
  root.style.setProperty('--k', k);
  root.style.setProperty('--W', innerWidth / k);   // design width  (>= 1536)
  root.style.setProperty('--H', innerHeight / k);  // design height (>= 1024)
};
fit(); addEventListener('resize', fit);
```
```css
html, body { margin:0; height:100%; overflow:hidden; background:var(--page-bg); }
.stage {
  position:fixed; left:0; top:0;
  width:calc(var(--W) * 1px);
  height:calc(var(--H) * 1px);
  transform-origin:0 0;
  transform:scale(var(--k));
  overflow:hidden;
}
```

How it behaves:
- At 1536x1024: `--k = 1`, `--W = 1536`, `--H = 1024`. Identical to the references.
- At a wider window, for example about 1917x991: `--k` is about 0.968 (height-limited), `--W` is about 1980, `--H` is 1024. The page keeps its full height (no scroll) and gains about 444 design px of **extra width** that the layout must absorb.
- At a narrower or taller window (aspect below 3:2): `--k` is width-limited and `--H` grows. The extra height is absorbed the same way (see rule 8).
- The stage always covers the full viewport, so there are no gutters. The page background and navbar background fill the whole stage.

## 4. Elastic layout rules (apply to every page)

Let `ΔW = --W - 1536`. All layouts use flex or grid so that at `ΔW = 0` every box lands exactly on its measured reference rect, and extra width is absorbed as follows.

1. **Fixed (never stretch):** logos, icons, buttons, pills, text blocks, headlines, date boxes, round arrow buttons, the social rail, the Home wordmark and robot art.
2. **Elastic (absorb extra width):** page containers, stat strip, panels, card rows and grids, hero photo bands, and the gaps between fixed items.
3. **Anchors:** items keep their reference distance from the nearest edge. Left-side items (rail, logos, headlines, left text blocks) keep their reference `x` from the left edge. Right-side items (JOIN HARVEST, hamburger, right-aligned word lists and scripts, right-hand hero art) keep their reference distance from the right edge, which is `1536 - x_right` in the reference.
4. **Repeated siblings (cards, tiles, partner cards, stat columns):** give each sibling `flex: <refWidth> 1 0` (or the equivalent `fr` units) with the reference gap as a fixed px gap. At `ΔW = 0` they match the reference widths exactly (verify it). Above that they widen proportionally. Content inside a stretched card stays centred or left-aligned as in the reference and is not scaled.
5. **Navbar:** white background full-bleed. Logos stay left. The link group, JOIN HARVEST and hamburger are right-anchored as one cluster with the reference gaps between them. The extra space opens up between the tagline (or the HARVEST logo, on Home) and the links.
6. **Stat strip and bars:** width = `--W` minus the reference left and right margins. The five columns share the width equally with the dividers kept; column contents stay as in the reference.
7. **Hero photo bands (inner pages):** full-bleed, reference height. Use `width:100%; object-fit:cover; object-position:<reference focal point>`. At `ΔW = 0` the framing is identical. The left white-to-transparent gradient stays CSS and is sized to the same fraction of the band as in the reference. Right-aligned overlays (script, word list) stay right-anchored.
8. **Extra height (only when the aspect ratio is below 3:2):** give it to the flexible gaps between rows and to the hero band height. Never scale text or leave a blank strip at the bottom.
9. **Home hero:** keep the text block at its reference `x`, and the robot art at its reference size, flush to the right edge as in the reference. Do **not** scale or stretch the art or the wordmark. Fill the new space between text and art by extending the art's own circuit-line and dot-grid motif horizontally with SVG lines and dots in the same colours. Add no new imagery. After building, show me the result at 1920x970 and 2560x1300. If it feels sparse, give me two alternative distributions instead of choosing silently.
10. **Dot-grid and leaf decorations** stay attached to the edge they touch in the reference (left-edge ones to the left, right-edge ones to the right).

## 5. Retrofit order (Home only for now)

1. Remove the mode toggle and the old stage code.
2. Install the Fluid Stage.
3. Convert Home to the elastic rules above. Add an **elastic plan** to `/spec/home.json`: for each region, mark it fixed or elastic and name its anchor.
4. Confirm that 1536x1024 is unchanged, then check the viewport matrix (section 6).
5. Report and **STOP**. Wait for `APPROVED home (fluid)` before touching any other page.

## 6. Verification (adds to the acceptance gate)

**Regression at 1536x1024:** pixel diff against the approved Home baseline is 0 (at most 0.1% anti-aliasing noise). Report the number.

**Viewport matrix:** 1536x1024, 1920x970, 2560x1300, 1440x780, 1366x650, 1280x620, and 1200x900. For each one, check and report:
- no scrollbars (`scrollWidth == innerWidth` and `scrollHeight == innerHeight`)
- stage rect equals the viewport (no gutters, nothing uncovered)
- no text or card overlaps (bounding-box intersection check on text blocks and cards)
- nothing clipped by the stage edge
- minimum rendered text size (design font px multiplied by `--k`)

Post screenshots at 1536x1024, 1920x970, 2560x1300, and 1366x650.
