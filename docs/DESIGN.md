# Melora — Design Notes

## 1. Reference analysis (`002.webm`, Pinterest "Closet Animation")

| Reference pattern | What it does | Melora adaptation |
|---|---|---|
| Airy pale-grey backdrop, lots of negative space | Product is the only colour on the page | Warm parchment `#f5efe3`. Honey is the only saturated colour |
| Script wordmark centred, tiny caps nav in corners | Boutique, editorial | *Melora* in Yellowtail, Manrope caps nav |
| Garments hang in a row on a chrome rail | Long rhythmic row of products | Four real jar photos, spaced well apart on one oak plank (two planks of two on phones) |
| Hover: garment swings to face the viewer, neighbours shift | Discovery without clicking | Jar lifts 18 px and tilts. The others drop to 55% opacity, and the bee comes to look |
| Caption under rail | Quiet product naming | The jar labels carry the names, and only the price sits under the plank. Notes wait for focus mode |
| Click: rail ghosts out, single item centred, prev/next circles, "Close" | Focus without leaving the page | The jar flies up to full size (FLIP) on a honey glow, beside its info, price and basket. Prev/next slide the jars; Close flies it back |
| Dark marquee band at the bottom | Brand announcements | Ink ticker that speeds up with scroll velocity |

**Added beyond the reference:** a 3D bee on a transparent WebGL layer. It patrols the shelf, attends the hovered or focused jar and leads the scroll down. The *Liquid sunlight* headline is in dark ink above the shelf, never behind it. Pollen particles. A scroll-scrubbed exit (headline lift, jars float up one by one, plank folds away).

**Hero redesign (Dec 2026):** the first version rendered eight procedural 3D jars edge to edge in front of a pale-gold headline. It read as cluttered: the headline was hard to see and the labels were unreadable. It is now a clean shelf of four real jar photos (the client's Melora-labelled product shots) with the headline in solid ink above it, and fewer small texts (the corner meta, caption and scroll cue are gone). The bee, intro, hover, focus and pinned scroll-out are kept.

## 2. Design system (`src/styles/tokens.css`)

**Colour**
- Neutrals: cream 50–300, ink 300–900 (comb-brown, never pure black)
- Honey spectrum: 100 `#fbe7a6` → 500 `#e39a17` (accent) → 900 `#5e2e05`
- Nature accents: sage `#8b9a6b`, petal `#e9c6c0`
- Each product has its own honey, label and accent colours in `src/data/products.js`

**Type** (all SIL OFL, self-hosted via Fontsource)
- Wordmark: *Yellowtail*
- Display: *Fraunces Variable* (italic, SOFT 100, WONK 1)
- UI and body: *Manrope Variable*
- Fluid scale `--fs-micro … --fs-mega` (clamp, 360 → 1600 px)

**Motion**
- `expo.out` for UI and jar moves (0.95 s). `expo.inOut` for focus transitions (1.2 s)
- Masked line reveals (`.line-mask`) for display text
- All motion collapses under `prefers-reduced-motion`

**Components:** `.pill`, `.pill--solid`, `.round-btn`, `.t-caps`, `.t-display`, `.t-script`

## 3. Page plan (section by section, each one reviewed before the next)

1. **Hero: The Honey Shelf**, redesigned as a clean shelf of real jar photos (awaiting approval)
2. **The Hive** ✅ approved: drip transition, word-by-word statement, bee flight path, pinned honeycomb that assembles and then reveals the founder quote
3. **Flower → Jar** ✅ approved, then revised (Dec 2026) and awaiting approval. Pinned split screen: a 3D dipper pours into the client's photographed Wild Meadow jar, which fills from the bottom up (photo reveal over an "empty glass" twin) as the horizontal steps pass. The lid photo rests beside it. The old procedural hex jar, board and open wooden lid are gone
4. **Eight Landscapes** ✅ approved: pinned full-bleed photo sequence. The first photo opens out of an arch window, and later ones rise over it as dome wipes. Each landscape has an inked botanical specimen card, a rolling counter and a jump rail
5. **Taste & Pairing** ✅ approved: as you scroll, a honey drizzle loops under the headline. An interactive flavour wheel changes shape as you pick a honey, beside a palate panel with meters, pairing cards and add-to-basket
6. **For the Bees** ✅ approved: pinned pledges count up while a procedural wildflower meadow grows and a bee flies over it, followed by an auto-advancing press-quote stage with clickable wordmarks (placeholder publications)
7. **Newsletter + footer** ✅ approved: client-side signup (not yet connected to a provider) with a success state and a bee fly-off; a marquee whose direction and speed follow the scroll; footer columns and an oversized wordmark that fills with a wave of honey

## 4. Performance

- One `requestAnimationFrame` (GSAP ticker) drives Lenis, ScrollTrigger and WebGL
- The renderer pauses while the hero is off-screen. Pixel ratio is capped at 2
- Shaders are pre-compiled (`compileAsync`) before the intro, so the intro doesn't stutter
- All 3D is procedural, so there are no model downloads. The only 3D asset is a 1.5 MB 1k HDRI, used by section 03; the hero bee is lit by three.js's built-in `RoomEnvironment`
- The hero's four jar photos come to about 70 KB as AVIF. The loader waits for them to decode
- three.js and GSAP/Lenis are split into separately cacheable vendor chunks
