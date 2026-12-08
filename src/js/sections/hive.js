import { gsap, ScrollTrigger } from '../core/scroll.js';
import { SplitText } from 'gsap/SplitText';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';

gsap.registerPlugin(SplitText, DrawSVGPlugin, MotionPathPlugin);

const G = 1.06;   // must match --g in hive.css

/**
 * 02 · THE HIVE
 *  A. Statement: words light up as you read. An illustrated bee flies a
 *     dotted path that draws itself with the scroll.
 *  B. Pinned honeycomb: cells fly in and assemble, the stats count up, then the
 *     centre hex (a window onto a full-bleed photo) expands to fill the screen
 *     for the founder quote.
 */
export function initHive() {
  const section = document.querySelector('.hive');
  if (!section) return;
  const q = (s) => section.querySelector(s);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- nav colour flips over the dark section ---- */
  ScrollTrigger.create({
    trigger: section, start: 'top 48px', end: 'bottom 48px',
    refreshPriority: -1,               // measure after the pinned comb adds its spacing
    toggleClass: { targets: '[data-nav]', className: 'is-dark' },
  });

  /* ---- drip stretches as the section arrives ---- */
  gsap.fromTo('[data-hive-drip]', { scaleY: 0.3 }, {
    scaleY: 1, ease: 'none',
    scrollTrigger: { trigger: section, start: 'top bottom', end: 'top 20%', scrub: true },
  });

  /* ================================================================== */
  /* A · statement + flight                                              */
  /* ================================================================== */
  const intro = q('[data-hive-intro]');
  const statement = new SplitText(q('[data-hive-statement]'), { type: 'words', wordsClass: 'word' });
  gsap.fromTo(statement.words, { opacity: 0.14 }, {
    opacity: 1, ease: 'none', stagger: 0.1,
    scrollTrigger: { trigger: intro, start: 'top 55%', end: 'bottom 85%', scrub: true },
  });
  gsap.from(q('.hive__eyebrow'), {
    autoAlpha: 0, y: 20, duration: 1, ease: 'expo.out',
    scrollTrigger: { trigger: intro, start: 'top 70%' },
  });

  const path = q('[data-flight-path]');
  const mask = q('[data-flight-mask]');
  const bee = q('[data-svgbee]');
  let lastX = 0;
  const setFlip = gsap.quickSetter(bee, 'scaleX');
  const setTilt = gsap.quickSetter(bee, 'rotation', 'deg');
  gsap.timeline({
    scrollTrigger: { trigger: intro, start: 'top bottom', end: 'bottom 30%', scrub: reduce ? true : 1.4, invalidateOnRefresh: true },
    defaults: { ease: 'none' },
  })
    .fromTo(mask, { drawSVG: '0%' }, { drawSVG: '100%' }, 0)
    .fromTo(bee, { xPercent: -50, yPercent: -50 }, {
      motionPath: { path, align: path, alignOrigin: [0.5, 0.5] },
      onUpdate() {
        const x = gsap.getProperty(bee, 'x');
        const dx = x - lastX;
        if (Math.abs(dx) > 0.3) setFlip(dx < 0 ? -1 : 1);   // the drawing faces right
        setTilt(gsap.utils.clamp(-18, 18, dx * 0.6));
        lastX = x;
      },
    }, 0);

  /* ================================================================== */
  /* B · pinned honeycomb                                                */
  /* ================================================================== */
  const comb = q('[data-comb]');
  const cells = gsap.utils.toArray('[data-cell]', comb);
  const reveal = q('[data-reveal]');
  const revealImg = q('[data-reveal-img]');
  const shade = q('[data-reveal-shade]');
  const copy = q('[data-comb-copy]');

  // hex geometry, re-measured on every refresh
  const geo = { R: 100, cx: 0, cy: 0, cover: 10 };
  const meta = cells.map((el) => {
    const cq = parseFloat(el.style.getPropertyValue('--q'));
    const cr = parseFloat(el.style.getPropertyValue('--r'));
    const ox = 1.5 * cq, oy = 1.732 * (cr + cq / 2);
    const len = Math.hypot(ox, oy) || 1;
    return { el, cq, cr, dir: { x: ox / len, y: oy / len }, dist: Math.max(Math.abs(cq), Math.abs(cr), Math.abs(-cq - cr)), seed: Math.random() };
  });
  function measure() {
    const a = meta[0];
    const R = a.el.offsetWidth / 2;
    geo.R = R;
    geo.cx = a.el.offsetLeft + R - R * 1.5 * a.cq * G;
    geo.cy = a.el.offsetTop + R * 0.866 - R * 1.732 * (a.cr + a.cq / 2) * G;
    const w = comb.clientWidth, h = comb.clientHeight;
    const far = Math.max(
      Math.hypot(geo.cx, geo.cy), Math.hypot(w - geo.cx, geo.cy),
      Math.hypot(geo.cx, h - geo.cy), Math.hypot(w - geo.cx, h - geo.cy),
    );
    geo.cover = far / (0.866 * R) + 0.1;   // flat-top hex inradius = 0.866·R
  }
  const hex = { k: 0 };
  function drawHex() {
    const r = geo.R * hex.k;
    const pts = [];
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i;
      pts.push(`${(geo.cx + r * Math.cos(a)).toFixed(1)}px ${(geo.cy + r * Math.sin(a)).toFixed(1)}px`);
    }
    reveal.style.clipPath = `polygon(${pts.join(',')})`;
  }
  measure(); drawHex();
  ScrollTrigger.addEventListener('refreshInit', () => { measure(); });
  ScrollTrigger.addEventListener('refresh', drawHex);

  const title = new SplitText(q('.comb__title'), { type: 'words', mask: 'words', wordsClass: 'sw' });
  const lede = new SplitText(q('.comb__lede'), { type: 'words' });
  const quote = new SplitText(q('[data-quote-text]'), { type: 'words', mask: 'words', wordsClass: 'sw' });
  const counters = gsap.utils.toArray('[data-count]', comb);
  const byDist = [...meta].sort((a, b) => a.dist - b.dist || a.seed - b.seed);
  const vw = () => window.innerWidth, vh = () => window.innerHeight;

  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: comb, start: 'top top', end: () => `+=${vh() * 3}`,
      pin: true, scrub: reduce ? true : 1, invalidateOnRefresh: true,
      onRefresh: drawHex,
    },
  });

  // 1 · assemble (0 → 1.2)
  tl.to(hex, { k: 1, duration: 0.7, ease: 'power2.out', onUpdate: drawHex }, 0.1);
  byDist.forEach((m, i) => {
    tl.from(m.el, {
      x: () => m.dir.x * vw() * (0.35 + m.seed * 0.25),
      y: () => m.dir.y * vh() * (0.45 + m.seed * 0.3),
      rotation: (m.seed - 0.5) * 140,
      scale: 0.35, autoAlpha: 0, duration: 0.8, ease: 'power3.out',
    }, 0.05 + i * 0.05);
  });
  tl.from(title.words, { yPercent: 140, duration: 0.5, stagger: 0.03, ease: 'power3.out' }, 0.05)
    .from(lede.words, { autoAlpha: 0, duration: 0.4, stagger: 0.008 }, 0.3)
    .from(q('[data-pillars]').children, { autoAlpha: 0, y: 14, duration: 0.3, stagger: 0.08, ease: 'power2.out' }, 0.6);
  counters.forEach((el) => {
    const from = +el.dataset.countFrom, to = +el.dataset.count;
    const o = { v: from };
    tl.fromTo(o, { v: from }, { v: to, duration: 0.7, ease: 'power2.out', onUpdate: () => { el.textContent = Math.round(o.v); } }, 0.45);
  });
  tl.fromTo(cells.map((c) => c.querySelector('img')).filter(Boolean), { scale: 1.3 }, { scale: 1.08, duration: 2.2 }, 0);

  // 2 · hold — a slow drift while the copy is read (1.2 → 1.7)
  tl.to(q('[data-cluster]'), { yPercent: -3, duration: 0.6, ease: 'sine.inOut' }, 1.1);

  // 3 · break apart + reveal (1.7 → 3)
  byDist.slice().reverse().forEach((m, i) => {
    tl.to(m.el, {
      x: () => m.dir.x * vw() * (0.5 + m.seed * 0.3),
      y: () => m.dir.y * vh() * (0.5 + m.seed * 0.3),
      rotation: (m.seed - 0.5) * 60, scale: 1.25, autoAlpha: 0,
      duration: 0.7, ease: 'power2.in',
    }, 1.7 + i * 0.025);
  });
  tl.to(copy, { autoAlpha: 0, x: -50, duration: 0.4, ease: 'power2.in' }, 1.7)
    .to(hex, { k: () => geo.cover, duration: 0.9, ease: 'power2.inOut', onUpdate: drawHex }, 1.85)
    .fromTo(revealImg, { scale: 1.3 }, { scale: 1, duration: 1.2, ease: 'power1.out' }, 1.7)
    .to(q('[data-reveal-texture]'), { autoAlpha: 0, duration: 0.45, ease: 'power1.inOut' }, 2.0)
    .to(shade, { opacity: 1, duration: 0.4 }, 2.45)
    .from(quote.words, { yPercent: 140, duration: 0.4, stagger: 0.025, ease: 'power3.out' }, 2.55)
    .from(q('[data-quote] footer'), { autoAlpha: 0, y: 12, duration: 0.3 }, 2.85)
    .to({}, { duration: 0.25 });   // brief rest on the quote before unpinning
}
