import { gsap, ScrollTrigger } from '../core/scroll.js';
import { SplitText } from 'gsap/SplitText';
import { plantMarkup } from '../ui/botanicals.js';
import { press } from '../../data/press.js';

gsap.registerPlugin(SplitText);

const f = (n) => Math.round(n * 10) / 10;

/**
 * 06 · FOR THE BEES
 * The section pins while four pledges count up one after another. A
 * wildflower meadow, built from the section 04 botanical generators, grows
 * from left to right along the bottom, and a bee flies over it. Below it is
 * an auto-advancing press-quote stage with clickable wordmarks.
 */
export function initBees() {
  const section = document.querySelector('[data-bees]');
  if (!section) return;
  const q = (s) => section.querySelector(s);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stacked = matchMedia('(max-width: 900px), (max-aspect-ratio: 1/1)').matches;

  /* ---- nav reads light over the whole (dark) section ---- */
  ScrollTrigger.create({
    trigger: section, start: 'top 48px', end: 'bottom 48px', refreshPriority: -1,
    toggleClass: { targets: '[data-nav]', className: 'is-dark' },
  });

  /* ---- headline reveal ---- */
  const split = new SplitText(q('.bees__title'), { type: 'words', mask: 'words', wordsClass: 'sw' });
  gsap.timeline({ scrollTrigger: { trigger: section, start: 'top 65%' } })
    .from(q('.bees__eyebrow'), { autoAlpha: 0, y: 14, duration: 0.8, ease: 'expo.out' })
    .from(split.words, { yPercent: 140, duration: 1.2, stagger: 0.07, ease: 'expo.out' }, 0.1)
    .from([q('.bees__lede'), q('[data-pledges]')], { autoAlpha: 0, y: 24, duration: 1, stagger: 0.12, ease: 'expo.out' }, 0.35);

  /* ---- meadow (fixed viewBox per layout; `slice` keeps the plants in proportion) ---- */
  const meadow = q('[data-meadow]');
  const VW = stacked ? 420 : 1600, VH = stacked ? 260 : 440;
  meadow.setAttribute('viewBox', `0 0 ${VW} ${VH}`);
  meadow.setAttribute('preserveAspectRatio', 'xMidYMax slice');
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const types = ['arnica', 'clover', 'lavender', 'buckwheat', 'clover', 'manuka', 'arnica', 'lavender', 'buckwheat'];
  const tint = { arnica: '#f4c24b', clover: '#ead9b4', lavender: '#b7a4d6', buckwheat: '#f1dfe0', manuka: '#f6efe2' };
  const n = stacked ? 9 : 22;
  let html = `<path class="m-ground" d="M0 ${VH} L0 ${VH - 10} Q${VW * 0.3} ${VH - 26} ${VW * 0.55} ${VH - 14} T${VW} ${VH - 12} L${VW} ${VH} Z"/>`;
  // grass in six clumps, so it can grow in from left to right
  const clumps = 6;
  for (let c = 0; c < clumps; c++) {
    let d = '';
    const blades = Math.round(VW / 7 / clumps);
    for (let b = 0; b < blades; b++) {
      const x = (c + rnd()) * (VW / clumps), h = VH * (0.06 + rnd() * 0.16), bend = (rnd() - 0.5) * h * 0.7;
      d += `M${f(x)} ${VH}Q${f(x + bend * 0.3)} ${f(VH - h * 0.6)} ${f(x + bend)} ${f(VH - h)}`;
    }
    html += `<path class="m-grass" data-grass d="${d}"/>`;
  }
  const plants = Array.from({ length: n }, (_, i) => {
    const type = types[i % types.length];
    const x = (i + 0.2 + rnd() * 0.6) / n * VW;
    const s = (VH * (stacked ? 0.55 : 0.5) + rnd() * VH * 0.42) / 260;
    return { type, x, s, flip: rnd() > 0.5 ? -1 : 1 };
  });
  html += plants.map((p) => `
    <g transform="translate(${f(p.x)} ${VH - 6}) scale(${f(p.flip * p.s * 100) / 100} ${f(p.s * 100) / 100})" style="--pc:${tint[p.type]}">
      <g class="m-grow" data-grow><g transform="translate(-100 -256)">${plantMarkup(p.type)}</g></g>
    </g>`).join('');
  meadow.innerHTML = html;
  meadow.querySelectorAll('path, circle').forEach((el) => el.setAttribute('vector-effect', 'non-scaling-stroke'));

  /* ---- pledges + growth: one scrubbed timeline across the pin ---- */
  const pin = q('[data-bees-pin]');
  const pledges = gsap.utils.toArray('[data-pledge]', section);
  const dots = gsap.utils.toArray('.pledges__dots li', section);
  const grows = gsap.utils.toArray('[data-grow]', meadow);
  const grass = gsap.utils.toArray('[data-grass]', meadow);
  const bee = q('[data-meadow-bee]');
  const P = pledges.length;

  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: pin, start: 'top top', end: () => `+=${innerHeight * (stacked ? 2.6 : 3.2)}`,
      pin: true, scrub: reduce ? true : 0.8, invalidateOnRefresh: true,
    },
    onUpdate() {
      const k = Math.min(P - 1, Math.floor(tl.time() + 0.1));
      dots.forEach((d, i) => d.classList.toggle('is-active', i === k));
    },
  });

  pledges.forEach((li, k) => {
    const num = li.querySelector('[data-to]');
    const from = +num.dataset.from, to = +num.dataset.to;
    if (k > 0) {
      tl.to(pledges[k - 1], { autoAlpha: 0, y: -36, duration: 0.2, ease: 'power2.in' }, k - 0.2)
        .fromTo(li, { autoAlpha: 0, y: 44 }, { autoAlpha: 1, y: 0, duration: 0.28, ease: 'power2.out' }, k);
    }
    const c = { v: from };
    const write = () => { num.textContent = Math.round(c.v); };
    if (k === 0) {                                    // the first one counts up as the section arrives
      gsap.to(c, { v: to, duration: 2, ease: 'power3.out', onUpdate: write, scrollTrigger: { trigger: section, start: 'top 55%' } });
      write();
    } else {
      tl.to(c, { v: to, duration: 0.55, ease: 'power2.out', onUpdate: write }, k + 0.02);
    }
  });
  tl.to({}, { duration: 0.25 }, P - 0.25);          // hold on the last pledge

  // grass, then plants by their x position
  grass.forEach((g, i) => tl.fromTo(g, { scaleY: 0, transformOrigin: '50% 100%' }, { scaleY: 1, duration: 0.7, ease: 'power2.out' }, i * 0.45));
  plants.map((p, i) => ({ p, el: grows[i] }))
    .sort((a, b) => a.p.x - b.p.x)
    .forEach(({ p, el }, order) => {
      tl.fromTo(el, { scale: 0, rotation: (rnd() - 0.5) * 30, transformOrigin: '50% 100%' },
        { scale: 1, rotation: 0, duration: 0.6, ease: 'back.out(1.6)' }, 0.1 + (order / n) * (P - 0.6));
    });

  // bee: a wandering flight across the meadow, facing the way it travels
  const flight = { t: 0 };
  let lastX = null;
  tl.to(flight, {
    t: 1, duration: P, ease: 'none',
    onUpdate() {
      const W = pin.clientWidth, H = pin.clientHeight, t = flight.t;
      const x = -60 + (W + 120) * t;
      const base = H * (stacked ? 0.66 : 0.6);
      const y = base + Math.sin(t * Math.PI * 6) * H * 0.06 + Math.sin(t * 37) * H * 0.012;
      const dir = lastX === null || x >= lastX ? 1 : -1;
      lastX = x;
      gsap.set(bee, { x, y, scaleX: dir, rotation: Math.cos(t * Math.PI * 6) * 14, autoAlpha: t > 0.002 && t < 0.998 ? 1 : 0 });
    },
  }, 0);

  initPress(section, q, reduce);
}

/* ======================================================================
   Press quotes
   ====================================================================== */
function initPress(section, q, reduce) {
  const quoteEl = q('[data-press-quote]');
  const byEl = q('[data-press-by]');
  const marksEl = q('[data-press-marks]');
  marksEl.innerHTML = press.map((p, i) => `
    <button type="button" class="mark mark--${p.style}" role="tab" aria-selected="false" data-i="${i}">${p.pub}<i></i></button>`).join('');
  const marks = [...marksEl.children];
  const HOLD = 7;
  let current = -1, split = null, timer = null, inView = false, paused = false;

  function show(i) {
    if (i === current) return;
    current = i;
    marks.forEach((m, k) => { m.setAttribute('aria-selected', String(k === i)); m.style.setProperty('--p', 0); });
    const p = press[i];
    const swap = () => {
      split?.revert();
      quoteEl.textContent = p.quote;
      byEl.textContent = `${p.pub} · ${p.who}`;
      if (reduce) return;
      split = new SplitText(quoteEl, { type: 'lines', mask: 'lines', linesClass: 'pl' });
      gsap.from(split.lines, { yPercent: 110, duration: 1.1, stagger: 0.08, ease: 'expo.out' });
      gsap.from(byEl, { autoAlpha: 0, y: 10, duration: 0.8, delay: 0.3, ease: 'expo.out' });
    };
    if (split && !reduce) gsap.to(split.lines, { yPercent: -110, duration: 0.4, stagger: 0.04, ease: 'power3.in', onComplete: swap });
    else swap();
    run();
  }
  function run() {
    timer?.kill();
    const m = marks[current];
    timer = gsap.fromTo(m, { '--p': 0 }, {
      '--p': 1, duration: HOLD, ease: 'none',
      onComplete: () => show((current + 1) % press.length),
    });
    if (!inView || paused) timer.pause();
  }
  const sync = () => { if (!timer) return; (inView && !paused) ? timer.resume() : timer.pause(); };

  marksEl.addEventListener('click', (e) => { const b = e.target.closest('.mark'); if (b) show(+b.dataset.i); });
  marksEl.addEventListener('keydown', (e) => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!d) return;
    const i = (current + d + press.length) % press.length;
    show(i); marks[i].focus();
  });
  const press_ = q('[data-press]');
  press_.addEventListener('pointerenter', () => { paused = true; sync(); });
  press_.addEventListener('pointerleave', () => { paused = false; sync(); });
  press_.addEventListener('focusin', () => { paused = true; sync(); });
  press_.addEventListener('focusout', () => { paused = false; sync(); });
  ScrollTrigger.create({ trigger: press_, start: 'top 80%', end: 'bottom top', onToggle: (self) => { inView = self.isActive; sync(); } });

  show(0);
}
