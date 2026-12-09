# Melora — Raw Honey landing page

Premium animated landing page: Vite · three.js · GSAP + ScrollTrigger · Lenis.

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # → dist/
npm run preview
```

## Structure

```
index.html                    page shell (sections, UI overlays)
public/
  favicon.svg
  assets/
    hdri/                     environment lighting (CC0)
    images/  models/  textures/   reserved for later sections
src/
  main.js                     boot: fonts → loader → scroll → sections
  data/products.js            the honey range (drives 3D + copy)
  data/origins.js             section 04 landscapes (one per honey)
  data/tasting.js             section 05 flavour families, profiles, pairings
  data/press.js               section 06 press quotes (placeholders)
  styles/
    tokens.css                design system tokens
    base.css                  reset, typography utilities, shared components
    sections/hero.css         nav, loader, section 01
    sections/hive.css         section 02
    sections/process.css      section 03
    sections/origins.css      section 04
    sections/taste.css        section 05
    sections/bees.css         section 06
    sections/join.css         section 07 + footer
  js/
    core/scroll.js            Lenis ⇄ GSAP ticker ⇄ ScrollTrigger
    core/loader.js            honey-jar preloader
    three/beeStage.js         hero: transparent WebGL layer for the bee + pollen, page px → world
    three/bee.js              procedural bee + spring flight controller
    three/textures.js         canvas-drawn wood grain, bee stripes, pollen sprite
    three/processStage.js     section 03 stage: 3D dipper, pouring ribbon, metaball drip over the photographed jar + lid
    sections/hero.js          section 01 interactions + timelines
    sections/hive.js          section 02 (SplitText, DrawSVG, MotionPath, pinned comb)
    sections/process.js       section 03 (pinned split, horizontal track, containerAnimation)
    sections/origins.js       section 04 (pinned photo sequence, specimen cards, rail)
    ui/botanicals.js          procedural SVG botanical drawings
    sections/taste.js         section 05 (drizzle, flavour wheel, palate panel)
    ui/pairingIcons.js        line icons for the pairing cards
    sections/bees.js          section 06 (pledges, growing meadow, bee, press stage)
    sections/join.js          section 07 (newsletter form, marquee, footer wordmark, smooth anchors)
assets-src/                   original photos + credits.json (not shipped)
scripts/optimize-images.py    AVIF/WebP responsive image pipeline
scripts/cutout-products.py    product photo → transparent jar cut-out (rembg), AVIF/WebP
scripts/empty-jar.py          "empty glass" twin of a jar cut-out, for the section 03 fill
docs/
  DESIGN.md                   reference analysis, design system, page plan
  ASSETS.md                   asset register & licences
002.webm                      the original reference video
```

## Section 01 — interactions
- **Layout:** the dark-ink headline sits at the top, and a clean oak shelf of the four Melora-labelled jar photos sits below it, with prices under the plank (the labels carry the names), with nothing overlapping. On phones the shelf becomes two planks of two jars.
- **Intro:** the headline words rise out of masks, the plank grows from the centre, the jars drop onto it from the centre outwards, and the bee flies in.
- **Desktop:** hover a jar to lift it off the plank. The others step back, and the 3D bee comes to hover over its lid. Click a jar, or press Enter on it, to open focus mode.
- **Focus mode:** the jar flies up to full size beside its details. Use ‹ / › or ←/→ to step through the range, swipe on touch screens, and press Esc or Close to fly it back.
- **Scroll:** the hero stays pinned for 80% of a screen. The headline lifts out of its masks, the jars float up one by one, and the bee drops ahead toward section 02.
- **Replacing the jar photos:** put the source photos in `assets-src/products/` (named by product id) and run `scripts/cutout-products.py`. Its header explains how to install rembg.

## Section 02 — The Hive
- A cream "honey drip" edge leads into the dark section. The statement lights up word by word as you scroll, while an illustrated bee flies a dotted path that draws itself.
- **Pinned honeycomb:** 10 hex cells (6 photos, 4 counting stats) fly in and assemble. The centre hex is a window onto a honeycomb texture. It then breaks apart, and the centre expands to full screen to reveal the beekeeper photo and the founder quote.
- The nav switches to cream over dark sections (`.nav.is-dark`).

## Section 03 — Flower → Jar
- **Pinned split screen:** a 3D stage on the left (stacked on top on mobile) and a horizontal track of steps on the right: intro, Forage, Comb, Cold extraction, Jar.
- **3D stage:** a wooden dipper twirls as honey pours from it in a continuous ribbon. The ribbon is a tube rebuilt every frame, and the honey on the dipper is drawn as metaballs. Each pour ends as its step reaches the centre of the rail: the ribbon breaks and a new drop gathers. The jar fills from 12% to 100%, and the "Batch Nº 39" gauge shows the level.
- Step photos are revealed through an arch-shaped mask and drift inside it as the track moves (`containerAnimation`). The final step uses an original batch label instead of a photo.
- **The jar and lid are the client's product photos** (`assets-src/process-jar/`, cut out with `scripts/cutout-products.py`). To fill the jar, `scripts/empty-jar.py` makes an "empty glass" twin of the jar photo, with the honey turned to glass and the label untouched. A shader then reveals the real photo from the bottom up, with a soft, slightly curved and quivering surface line. While the honey is below the label, the stream disappears behind the label's top edge. The 3D dipper, drop and stream are tinted to the photo's Wild Meadow amber.
- If the jar photo changes, rerun both scripts and update `JAR` in `processStage.js`. Its `honeyTop` and `honeyBottom` come from `empty-jar.py`'s output, and `labelTop` is where the label starts.

## Section 04 — Eight Landscapes
- **Pinned full-bleed sequence:** the first landscape opens out of an arch window placed between the words "Eight" and "landscapes". Each later landscape rises over the previous one in a dome-shaped wipe, with slow zoom and parallax inside the frame.
- **Discrete transitions:** the photos scrub with the scroll. The place name (by character), details, rolling counter and specimen card animate at full speed each time the active landscape changes.
- **Specimen card:** an original SVG drawing of the source plant draws itself in with DrawSVG, then its petals and leaves fill with that honey's colour.
- **Rail:** the rail at the bottom scrolls to any landscape. The nav switches to light text while the photos fill the screen.
- All content comes from `src/data/origins.js` joined to `products.js`.

## Section 05 — Taste & Pairing
- **Drizzle header:** as you scroll, a stream of honey falls past the end of "Taste it *slowly.*" and pools, then loops back under the headline. At the end the stream breaks and a last drop falls into the pool. The paths are built in pixels to fit the header, so the loops stay round at every screen size and are rebuilt when ScrollTrigger refreshes.
- **Flavour wheel:** an SVG with eight flavour families around the rim. Labels follow the curve and flip on the lower half so they read upright. The honey's profile is a smooth closed shape that morphs with an elastic ease between honeys. Hover a family (tap on touch screens) to highlight it and see its descriptors and how strong it is in the selected honey.
- **Palate panel:** the honey picker is an ARIA tablist (arrow keys work). Selecting a honey swaps the copy, meters, pairing cards (which flip in while their icons draw) and the serving tip. "Add to basket" flies a drop of that honey's colour to the nav, where the basket count updates and bumps.

## Section 06 — For the Bees
- **Pinned pledges:** a dark moss-green section that pins while four figures count up and cross-fade: 33% of the harvest left in the hive, 140 ha of meadow, a 5 km pesticide-free radius and 100% plastic-free. Dots show which pledge you're on.
- **Growing meadow:** the plants come from the section 04 botanical generators (leaves tagged `.b-lf` so they can be coloured sage). They grow from left to right with the scroll, over grass that grows in clumps. A bee flies a wandering path over the meadow and turns to face the way it's travelling.
- **Press stage:** a quote reveal (SplitText, line by line) that advances every 7 s. The progress bar sits under the active wordmark. It pauses on hover or focus and when off-screen, and the wordmarks work with click and the arrow keys. **The publications and quotes are fictional placeholders.**

## Section 07 — Newsletter & footer
- **Newsletter:** the form has a floating label and validates on the client. Errors are announced in a live region and the field shakes. On success the button reads "You're on the list" and a bee flies off it. **It is not connected to a provider yet:** wire up `subscribe()` in `src/js/sections/join.js`.
- **Marquee:** reprises the hero ticker in large italic type. Its direction follows the scroll direction, and scroll velocity briefly speeds it up.
- **Footer:** link columns, then an oversized "Melora" wordmark. The wordmark is an SVG text clip path filled by two drifting honey waves whose level rises with the scroll, and is full at the bottom of the page. A legal row and a back-to-top button sit below it.
- **Nav:** stays light over the marquee and footer, with a soft dark backing over the footer links. All in-page `#` links (nav, footer) scroll smoothly through Lenis, and placeholder `href="#"` links do nothing.
