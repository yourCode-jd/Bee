import { gsap, ScrollTrigger } from '../core/scroll.js';
import { SplitText } from 'gsap/SplitText';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import { origins } from '../../data/origins.js';
import { products } from '../../data/products.js';
import { botanical } from '../ui/botanicals.js';

gsap.registerPlugin(SplitText, DrawSVGPlugin);

const pad = (n) => String(n).padStart(2, '0');
const DIR = '/assets/images/landscapes/';
const picture = (slug, alt, eager) => `
  <picture>
    <source type="image/avif" srcset="${DIR}${slug}-800.avif 800w, ${DIR}${slug}-1600.avif 1600w" sizes="100vw">
    <img src="${DIR}${slug}-1600.webp" srcset="${DIR}${slug}-800.webp 800w, ${DIR}${slug}-1600.webp 1600w" sizes="100vw"
      alt="${alt}" loading="${eager ? 'eager' : 'lazy'}" decoding="async">
  </picture>`;

/**
 * 04 · EIGHT LANDSCAPES
 * The section pins. The first photo opens out of an arch window set between
 * the words "Eight" and "landscapes" until it fills the screen. Each further
 * landscape then rises over the last as a dome-shaped wipe.
 * The scrubbed timeline drives only the photos. Text, counter, specimen
 * drawing and rail are triggered timelines that play whenever the active
 * landscape changes, so the type always animates at full speed.
 */
export function initOrigins({ lenis } = {}) {
  const section = document.querySelector('[data-origins]');
  if (!section) return;
  const q = (s) => section.querySelector(s);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isStacked = () => matchMedia('(max-width: 900px), (max-aspect-ratio: 1/1)').matches;

  const items = origins.map((o) => ({ ...o, product: products.find((p) => p.id === o.id) }));
  const N = items.length;

  /* ---- render from data ---- */
  q('[data-frames]').innerHTML = items
    .map((o, i) => `<figure class="frame" data-frame>${picture(o.image, o.imageAlt, i === 0)}</figure>`).join('');
  q('[data-count-roll]').innerHTML = items.map((_, i) => `<span>${pad(i + 1)}</span>`).join('');
  q('[data-places]').innerHTML = items.map((o, i) => `
    <article class="place" data-place aria-hidden="${i ? 'true' : 'false'}">
      <p class="place__meta t-caps"><span>${o.coords}</span><span>Bloom · ${o.bloom}</span></p>
      <h3 class="place__name t-display">${o.place}</h3>
      <div class="place__row">
        <p class="place__honey"><b>${o.product.name}</b><span>${o.product.note}</span></p>
        <p class="place__story">${o.story}</p>
      </div>
    </article>`).join('');
  q('[data-spec-pages]').innerHTML = items.map((o, i) => `
    <div class="spec" data-spec style="--drop:${o.product.honey}">
      <p class="spec__no t-caps">Specimen Nº ${pad(i + 1)}</p>
      ${botanical(o.plant)}
      <p class="spec__latin">${o.latin}</p>
      <p class="spec__common t-caps">${o.common}</p>
      <div class="spec__foot">
        <span class="spec__drop" title="Honey colour"></span>
        <dl><div><dt>Bloom</dt><dd>${o.bloom}</dd></div><div><dt>Alt.</dt><dd>${o.alt}</dd></div></dl>
      </div>
    </div>`).join('');
  q('[data-rail-list]').innerHTML = items.map((o, i) => `
    <li style="--sw:${o.product.honey}"><button type="button" data-go="${i}" aria-label="${o.place}: ${o.product.name}">
      <i></i><span><b>${pad(i + 1)}</b>${o.short}</span>
    </button></li>`).join('');

  const pin = q('[data-origins-pin]');
  const framesEl = q('[data-frames]');
  const frames = gsap.utils.toArray('[data-frame]', section);
  const frameImgs = frames.map((f) => f.querySelector('img'));
  const places = gsap.utils.toArray('[data-place]', section);
  const specs = gsap.utils.toArray('[data-spec]', section);
  const railLis = gsap.utils.toArray('[data-rail-list] li', section);
  const roll = q('[data-count-roll]');
  const ui = q('[data-origins-ui]');
  const splits = places.map((p) => new SplitText(p.querySelector('.place__name'), {
    type: 'lines,chars', mask: 'lines', linesClass: 'pc-line',
  }));

  /* ---- arch window geometry (px, so it can tween to a full-bleed inset) ---- */
  function archInset() {
    const W = innerWidth, H = innerHeight;
    let w, top, bottom;
    if (isStacked()) { w = Math.min(W * 0.6, H * 0.34); top = H * 0.27; bottom = H * 0.31; }
    else { w = Math.min(W * 0.24, H * 0.48); top = H * 0.15; bottom = H * 0.09; }
    const side = (W - w) / 2;
    return `inset(${top}px ${side}px ${bottom}px ${side}px round ${w / 2}px ${w / 2}px 18px 18px)`;
  }

  /* ---- master (scrubbed) timeline ---- */
  const INTRO = 1.25, STEP = 1, WIPE = 0.72;
  const T = (i) => INTRO + (i - 1) * STEP;          // start of the wipe to frame i (i ≥ 1)
  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: pin, start: 'top top',
      end: () => `+=${tl.duration() * innerHeight * 0.85}`,
      pin: true, scrub: reduce ? true : 0.8, invalidateOnRefresh: true,
    },
    onUpdate: sync,
  });

  tl.fromTo(framesEl, { clipPath: archInset }, {
    clipPath: 'inset(0px 0px 0px 0px round 0px 0px 0px 0px)', duration: 1, ease: 'power2.inOut',
  }, 0)
    .fromTo(frameImgs[0], { scale: 1.4 }, { scale: 1.08, duration: T(1), ease: 'power1.out' }, 0)
    .to('[data-w-l]', { xPercent: () => (isStacked() ? 0 : -70), yPercent: () => (isStacked() ? -140 : 0), autoAlpha: 0, duration: 0.5, ease: 'power2.in' }, 0.05)
    .to('[data-w-r]', { xPercent: () => (isStacked() ? 0 : 70), yPercent: () => (isStacked() ? 140 : 0), autoAlpha: 0, duration: 0.5, ease: 'power2.in' }, 0.05)
    .to(['.origins__eyebrow', '[data-origins-lede]'], { autoAlpha: 0, duration: 0.35 }, 0.05)
    .to('[data-shade]', { opacity: 1, duration: 0.45 }, 0.55)
    .fromTo(ui, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.25 }, 0.85);

  for (let i = 1; i < N; i++) {
    const t0 = T(i);
    tl.fromTo(frames[i],
      { clipPath: 'inset(100% 0% 0% 0% round 50% 50% 0% 0%)' },
      { clipPath: 'inset(0% 0% 0% 0% round 0% 0% 0% 0%)', duration: WIPE, ease: 'power2.inOut' }, t0)
      .fromTo(frameImgs[i], { scale: 1.32, yPercent: 8 }, { scale: 1.08, yPercent: 0, duration: STEP, ease: 'power1.out' }, t0)
      .to(frameImgs[i - 1], { yPercent: -8, scale: 1, duration: WIPE, ease: 'power2.inOut' }, t0);
  }
  tl.to({}, { duration: 0.55 });                    // hold on the last landscape
  const st = tl.scrollTrigger;

  /* ---- active landscape: discrete, full-speed transitions ---- */
  let active = -1, shown = -1;
  const activeAt = (t) => (t < T(1) + WIPE / 2 ? 0 : Math.min(N - 1, Math.floor((t - T(1) - WIPE / 2) / STEP) + 1));

  function sync() {
    const t = tl.time();
    const i = activeAt(t);
    if (i !== active) {
      active = i;
      railLis.forEach((li, k) => { li.classList.toggle('is-active', k === i); li.classList.toggle('is-past', k < i); });
      section.style.setProperty('--honey', items[i].product.honey);
      gsap.to(roll, { y: `${-i}em`, duration: reduce ? 0 : 0.9, ease: 'expo.out', overwrite: true });
    }
    const uiOn = t > 0.95;
    if (uiOn && shown !== active) {
      if (shown >= 0) hide(shown, active > shown ? 1 : -1);
      show(active, shown < 0 || active > shown ? 1 : -1);
      shown = active;
    } else if (!uiOn && shown >= 0) {
      hide(shown, -1);
      shown = -1;
    }
  }

  function show(i, dir) {
    const p = places[i], s = specs[i];
    p.setAttribute('aria-hidden', 'false');
    gsap.set([p, s], { autoAlpha: 1, overwrite: true });
    gsap.fromTo(splits[i].chars, { yPercent: 110 * dir }, {
      yPercent: 0, duration: reduce ? 0.01 : 1.05, stagger: 0.022, ease: 'expo.out', overwrite: true,
    });
    gsap.fromTo(p.querySelectorAll('.place__meta, .place__row'), { autoAlpha: 0, y: 18 }, {
      autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.08, delay: 0.18, ease: 'expo.out', overwrite: true,
    });

    // specimen: the drawing inks itself in, then petals and leaves take the honey colour
    const strokes = s.querySelectorAll('.b-ln, .b-pt');
    gsap.fromTo(strokes, { drawSVG: '0%' }, {
      drawSVG: '100%', duration: reduce ? 0.01 : 1.3, stagger: { amount: 0.9 }, ease: 'power2.inOut', overwrite: true,
    });
    const fills = s.querySelectorAll('.b-pt'), dots = s.querySelectorAll('.b-dot');
    if (fills.length) gsap.fromTo(fills, { fillOpacity: 0 }, { fillOpacity: 0.5, duration: 0.9, delay: 1.1 });
    if (dots.length) gsap.fromTo(dots, { opacity: 0 }, { opacity: 1, duration: 0.4, stagger: { amount: 0.5 }, delay: 0.9, overwrite: true });
    gsap.fromTo(s.querySelectorAll('.spec__no, .spec__latin, .spec__common, .spec__foot'), { autoAlpha: 0, y: 8 }, {
      autoAlpha: 1, y: 0, duration: 0.6, stagger: 0.07, delay: 0.35, ease: 'expo.out', overwrite: true,
    });
  }

  function hide(i, dir) {
    const p = places[i], s = specs[i];
    p.setAttribute('aria-hidden', 'true');
    gsap.to(splits[i].chars, { yPercent: -110 * dir, duration: 0.45, stagger: 0.008, ease: 'power3.in', overwrite: true });
    gsap.to(p.querySelectorAll('.place__meta, .place__row'), { autoAlpha: 0, y: -12, duration: 0.3, overwrite: true });
    gsap.to(p, { autoAlpha: 0, duration: 0.01, delay: 0.6, overwrite: true });
    gsap.to(s, { autoAlpha: 0, duration: 0.35, overwrite: true });
  }

  /* ---- rail: jump to a landscape ---- */
  const timeFor = (i) => (i === 0 ? T(1) - 0.15 : T(i) + WIPE + 0.12);
  q('[data-rail-list]').addEventListener('click', (e) => {
    const b = e.target.closest('[data-go]');
    if (!b) return;
    const y = st.start + (timeFor(+b.dataset.go) / tl.duration()) * (st.end - st.start);
    if (lenis) lenis.scrollTo(y, { duration: 1.6 });
    else window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
  });

  /* ---- nav turns light once the photograph fills the screen ---- */
  ScrollTrigger.create({
    trigger: pin,
    start: () => st.start + (0.6 / tl.duration()) * (st.end - st.start),
    end: () => st.end + pin.offsetHeight - 48,
    refreshPriority: -1,
    toggleClass: { targets: '[data-nav]', className: 'is-dark' },
  });

  sync();
}
