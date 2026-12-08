# Melora — Design Notes

## 1. Reference analysis (`002.webm`, Pinterest "Closet Animation")

| Reference pattern | What it does | Melora adaptation |
|---|---|---|
| Airy pale-grey backdrop, lots of negative space | Product is the only colour on the page | Warm parchment `#f5efe3`. Honey is the only saturated colour |
| Script wordmark centred, tiny caps nav in corners | Boutique, editorial | *Melora* in Yellowtail, Manrope caps nav |
| Garments hang **side-on** on a chrome rail | Long rhythmic row; items read as slim silhouettes | Jars stand **label-sideways** on an oak shelf |
| Hover: garment swings to face the viewer, neighbours shift | Discovery without clicking | Jar turns its label to camera, steps forward 0.42u and scales 1.12. Neighbours slide apart |
| Caption under rail + "See availability" pill | Quiet product naming | Same, with the tasting note as the sub-line |
| Click: rail ghosts out, single item centred, prev/next circles, "Close" | Focus without leaving the page | Other jars fade to 10% glass ghosts. Focused jar floats forward and turns, info + price + basket |
| Dark marquee band at the bottom | Brand announcements | Ink ticker that speeds up with scroll velocity |

**Added beyond the reference:** a 3D bee that patrols the shelf, attends the hovered or focused jar and leads the scroll down. A giant *liquid sunlight* headline behind the jars that the honey refracts. Pollen particles. A scroll-scrubbed exit (camera rise, jar spin wave, headline lift).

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

1. **Hero: The Honey Shelf** ✅ approved
2. **The Hive** ✅ approved: drip transition, word-by-word statement, bee flight path, pinned honeycomb that assembles and then reveals the founder quote
3. **Flower → Jar** ✅ approved: pinned split screen; a 3D dipper pours into a jar that fills as the horizontal steps pass
4. **Eight Landscapes** ✅ approved: pinned full-bleed photo sequence. The first photo opens out of an arch window, and later ones rise over it as dome wipes. Each landscape has an inked botanical specimen card, a rolling counter and a jump rail
5. **Taste & Pairing** ✅ approved: as you scroll, a honey drizzle loops under the headline. An interactive flavour wheel changes shape as you pick a honey, beside a palate panel with meters, pairing cards and add-to-basket
6. **For the Bees** ✅ approved: pinned pledges count up while a procedural wildflower meadow grows and a bee flies over it, followed by an auto-advancing press-quote stage with clickable wordmarks (placeholder publications)
7. **Newsletter + footer** ✅ *built, awaiting review*: client-side signup (not yet connected to a provider) with a success state and a bee fly-off; a marquee whose direction and speed follow the scroll; footer columns and an oversized wordmark that fills with a wave of honey

## 4. Performance

- One `requestAnimationFrame` (GSAP ticker) drives Lenis, ScrollTrigger and WebGL
- The renderer pauses while the hero is off-screen. Pixel ratio is capped at 2
- Shaders are pre-compiled (`compileAsync`) before the intro, so the intro doesn't stutter
- All 3D is procedural, so there are no model downloads. The only 3D asset is a 1.5 MB 1k HDRI
- three.js and GSAP/Lenis are split into separately cacheable vendor chunks
