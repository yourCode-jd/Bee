import { gsap, ScrollTrigger } from '../core/scroll.js';
import { SplitText } from 'gsap/SplitText';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';
import { products } from '../../data/products.js';
import { origins } from '../../data/origins.js';
import { families, meterNames, tasting } from '../../data/tasting.js';
import { pairingIcon } from '../ui/pairingIcons.js';

gsap.registerPlugin(SplitText, DrawSVGPlugin, MotionPathPlugin);

const NS = 'http://www.w3.org/2000/svg';
const f = (n) => Math.round(n * 10) / 10;
const TAU = Math.PI * 2;

/**
 * 05 · TASTE & PAIRING
 * • Header: as you scroll, a honey drizzle falls into view, pools and loops
 *   under the headline. The paths are built in px to fit the header, so the
 *   loops stay round at every size.
 * • Flavour wheel: eight flavour families around the rim. The selected
 *   honey's profile is a smooth closed shape that morphs between honeys.
 * • Palate panel: honey picker (a tablist), meters, pairing cards with line
 *   icons that draw in, and an add-to-basket action that flies a drop to the
 *   nav.
 */
export function initTaste() {
  const section = document.querySelector('[data-taste]');
  if (!section) return;
  const q = (s) => section.querySelector(s);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  initDrizzle(section, q, reduce);
  initPalate(section, q, reduce);
}

/* ======================================================================
   Drizzle
   ====================================================================== */
function initDrizzle(section, q, reduce) {
  const head = q('[data-taste-head]');
  const svg = q('[data-drizzle]');
  const g = q('[data-drizzle-g]');
  const title = q('.taste__title');

  const el = (tag, cls) => { const n = document.createElementNS(NS, tag); n.setAttribute('class', cls); g.appendChild(n); return n; };
  const layers = (cls) => ({ edge: el('path', `dz-edge ${cls}`), body: el('path', `dz-body ${cls}`), hi: el('path', `dz-hi ${cls}`) });
  const pool = el('ellipse', 'dz-pool');
  const stream = layers('dz-stream');
  const ribbon = layers('dz-ribbon');
  const drop = el('path', 'dz-drop');

  let size = '';
  function build() {
    const W = head.clientWidth, H = head.clientHeight;
    const key = `${W}x${H}`;
    if (key === size) return false;
    size = key;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const mobile = W < 700;
    const hr = head.getBoundingClientRect(), tr = title.getBoundingClientRect();
    const b = mobile ? 24 : Math.min(54, W * 0.034);    // loop radius
    const a = b * 0.5;                                    // drift per radian (< b, so it loops)
    // the stream falls just past the end of the headline, and the loops run back under it
    const sx = Math.min(W - b * 1.6, tr.right - hr.left + b * (mobile ? 0.2 : 0.9));
    const ex = Math.max(b * 2, tr.left - hr.left + b);
    const yc = tr.bottom - hr.top + b * 0.62 + (mobile ? 22 : 40);
    const w = mobile ? 9 : 13;

    // falling stream: from above the section to the start of the loops
    const end = [sx, yc + b * 0.62];
    const sd = `M${f(sx + b * 0.7)} -40C${f(sx + b * 0.7)} ${f(yc * 0.55)} ${f(sx + (a + b) * 0.5)} ${f(end[1])} ${f(end[0])} ${f(end[1])}`;
    // loops: x = sx − a·u − b·sin u, y = yc + b·cos u (bottom of loop at u = 0, travelling left)
    const loops = Math.max(2, Math.round((sx - ex) / (a * TAU)));
    const uMax = loops * TAU + Math.PI * 0.6;
    let rd = `M${f(end[0])} ${f(end[1])}`;
    for (let u = 0.08; u <= uMax; u += 0.08) {
      // irregular, flattened loops that shrink as the honey runs out
      const k = (Math.min(1, (uMax - u) / 3) * 0.55 + 0.45) * (0.86 + 0.14 * Math.sin(u * 0.43 + 1));
      rd += `L${f(sx - a * u - b * k * Math.sin(u))} ${f(yc + b * 0.62 * k * Math.cos(u) + Math.sin(u * 0.21) * b * 0.25)}`;
    }
    const set = (L, d, width) => {
      for (const p of [L.edge, L.body, L.hi]) p.setAttribute('d', d);
      L.edge.style.strokeWidth = width + 3;
      L.body.style.strokeWidth = width;
      L.hi.style.strokeWidth = Math.max(1.5, width * 0.22);
      L.hi.setAttribute('transform', `translate(${-width * 0.18} ${-width * 0.2})`);
    };
    set(stream, sd, w * 0.5);
    set(ribbon, rd, w);
    pool.setAttribute('cx', f(end[0])); pool.setAttribute('cy', f(end[1] + w * 0.2));
    pool.setAttribute('rx', f(b * 0.7)); pool.setAttribute('ry', f(w * 0.55));
    // a final drop, shaped like a teardrop, hanging from where the stream starts
    const r = w * 0.55;
    drop.setAttribute('d', `M0 ${f(-r * 2.4)}C${f(r * 0.5)} ${f(-r * 1.2)} ${f(r)} ${f(-r * 0.6)} ${f(r)} 0A${f(r)} ${f(r)} 0 1 1 ${f(-r)} 0C${f(-r)} ${f(-r * 0.6)} ${f(-r * 0.5)} ${f(-r * 1.2)} 0 ${f(-r * 2.4)}Z`);
    drop.dataset.x = sx + b * 0.7; drop.dataset.y = end[1];
    return true;
  }
  build();

  const S = [stream.edge, stream.body, stream.hi], R = [ribbon.edge, ribbon.body, ribbon.hi];
  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: { trigger: head, start: 'top 85%', end: 'bottom 55%', scrub: reduce ? true : 0.6 },
  });
  tl.fromTo(S, { drawSVG: '0% 0%' }, { drawSVG: '0% 100%', duration: 0.22 }, 0)
    .fromTo(pool, { scale: 0, svgOrigin: () => `${pool.getAttribute('cx')} ${pool.getAttribute('cy')}` }, { scale: 1, duration: 0.3, ease: 'power2.out' }, 0.2)
    .fromTo(R, { drawSVG: '0% 0%' }, { drawSVG: '0% 100%', duration: 0.62, ease: 'power1.inOut' }, 0.2)
    // the stream breaks: its top retracts and a last drop falls into the pool
    .to(S, { drawSVG: '100% 100%', duration: 0.18, ease: 'power2.in' }, 0.84)
    .fromTo(drop, { x: () => +drop.dataset.x, y: -30, scaleY: 1.6, opacity: 1 },
      { y: () => +drop.dataset.y - 4, scaleY: 0.9, duration: 0.16, ease: 'power2.in' }, 0.86)
    .to(drop, { opacity: 0, scaleY: 0.2, duration: 0.04 }, 1.02)
    .to(pool, { scaleX: 1.25, duration: 0.06, yoyo: true, repeat: 1, ease: 'sine.inOut' }, 1.02);

  ScrollTrigger.addEventListener('refreshInit', () => { if (build()) tl.invalidate(); });

  // headline + lede reveal
  const split = new SplitText(title, { type: 'words', mask: 'words', wordsClass: 'sw' });
  gsap.timeline({ scrollTrigger: { trigger: head, start: 'top 60%' } })
    .from(q('.taste__eyebrow'), { autoAlpha: 0, y: 14, duration: 0.8, ease: 'expo.out' })
    .from(split.words, { yPercent: 140, duration: 1.2, stagger: 0.08, ease: 'expo.out' }, 0.1)
    .from(q('.taste__lede'), { autoAlpha: 0, y: 18, duration: 0.9, ease: 'expo.out' }, 0.5);
}

/* ======================================================================
   Flavour wheel + palate panel
   ====================================================================== */
function initPalate(section, q, reduce) {
  const items = products.map((p) => ({ ...p, t: tasting[p.id], place: origins.find((o) => o.id === p.id)?.place ?? p.origin }));
  const svg = q('[data-wheel-svg]');
  const wheel = q('[data-wheel]');
  const hint = q('[data-wheel-hint]');
  const N = families.length, step = TAU / N;
  const R0 = 48, RP = 200, RIN = 214, ROUT = 286, RL = 250;
  const ang = (i) => -Math.PI / 2 + i * step;
  const pt = (r, a) => [r * Math.cos(a), r * Math.sin(a)];
  const P = (r, a) => pt(r, a).map(f).join(' ');

  /* ---- build the wheel ---- */
  let html = '<g class="w-rot" data-w-rot>';
  for (let k = 1; k <= 5; k++) html += `<circle class="w-guide" r="${f(R0 + (RP - R0) * k / 5)}"/>`;
  families.forEach((fam, i) => {
    const a = ang(i);
    html += `<line class="w-spoke" data-spoke="${i}" x1="${P(R0, a).split(' ')[0]}" y1="${P(R0, a).split(' ')[1]}" x2="${P(RP + 6, a).split(' ')[0]}" y2="${P(RP + 6, a).split(' ')[1]}"/>`;
  });
  families.forEach((fam, i) => {
    const a = ang(i), a0 = a - step / 2, a1 = a + step / 2;
    const d = `M${P(ROUT, a0)}A${ROUT} ${ROUT} 0 0 1 ${P(ROUT, a1)}L${P(RIN, a1)}A${RIN} ${RIN} 0 0 0 ${P(RIN, a0)}Z`;
    const lower = Math.sin(a) > 0.5;                       // flip labels on the bottom so they read upright
    const pad = 0.05;
    const lr = lower ? RL + 5 : RL - 5;
    const ld = lower
      ? `M${P(lr, a1 - pad)}A${lr} ${lr} 0 0 0 ${P(lr, a0 + pad)}`
      : `M${P(lr, a0 + pad)}A${lr} ${lr} 0 0 1 ${P(lr, a1 - pad)}`;
    const [dx, dy] = pt(8, a);
    html += `<g class="w-seg" data-seg="${i}" style="--dx:${f(dx)}px;--dy:${f(dy)}px" tabindex="-1">
      <g class="w-seg-in"><path d="${d}" fill="${fam.color}"/>
      <path id="wl${i}" d="${ld}" fill="none" stroke="none"/>
      <text><textPath href="#wl${i}" startOffset="50%" text-anchor="middle">${fam.name}</textPath></text></g></g>`;
  });
  html += '<path class="w-profile" data-profile/>';
  html += families.map((_, i) => `<circle class="w-vtx" data-vtx="${i}" r="4.5"/>`).join('');
  html += `</g><circle class="w-core" r="${R0 - 8}"/><ellipse class="w-gloss" cx="-12" cy="-16" rx="12" ry="7" transform="rotate(-30 -12 -16)"/>`;
  svg.innerHTML = html;

  const profile = svg.querySelector('[data-profile]');
  const vtx = [...svg.querySelectorAll('[data-vtx]')];
  const segs = [...svg.querySelectorAll('[data-seg]')];
  const spokes = [...svg.querySelectorAll('[data-spoke]')];

  // morphable state: one radius per family
  const vals = Object.fromEntries(families.map((_, i) => [`v${i}`, 0]));
  function draw() {
    const pts = families.map((_, i) => pt(R0 + 12 + (RP - R0 - 12) * (vals[`v${i}`] / 5), ang(i)));
    let d = `M${pts[0].map(f).join(' ')}`;
    for (let i = 0; i < N; i++) {
      const p0 = pts[(i - 1 + N) % N], p1 = pts[i], p2 = pts[(i + 1) % N], p3 = pts[(i + 2) % N];
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
      const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      d += `C${c1.map(f).join(' ')} ${c2.map(f).join(' ')} ${p2.map(f).join(' ')}`;
    }
    profile.setAttribute('d', d + 'Z');
    pts.forEach((p, i) => { vtx[i].setAttribute('cx', f(p[0])); vtx[i].setAttribute('cy', f(p[1])); });
  }
  draw();
  const morph = (profileVals, dur = 1.1) => gsap.to(vals, {
    ...Object.fromEntries(profileVals.map((v, i) => [`v${i}`, v])),
    duration: reduce ? 0 : dur, ease: 'elastic.out(1, 0.75)', overwrite: true, onUpdate: draw,
  });

  /* ---- hover/tap a family ---- */
  let current = 1, hovered = -1;
  function setHint() {
    const it = items[current];
    if (hovered < 0) {
      hint.innerHTML = `<b>${it.name}</b>Hover or tap a flavour family to see what to look for.`;
      return;
    }
    const fam = families[hovered], v = it.t.profile[hovered];
    hint.innerHTML = `<b>${fam.name}</b>${fam.words}. <span>${['Absent', 'A trace', 'Light', 'Present', 'Strong', 'Dominant'][v]} in ${it.name}.</span>`;
  }
  function hover(i) {
    hovered = i;
    wheel.classList.toggle('is-hovering', i >= 0);
    segs.forEach((s, k) => {
      s.classList.toggle('is-hover', k === i);
      s.style.transform = k === i ? 'translate(var(--dx), var(--dy))' : '';
    });
    spokes.forEach((s, k) => s.classList.toggle('is-hover', k === i));
    setHint();
  }
  segs.forEach((s, i) => {
    s.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') hover(i); });
    s.addEventListener('click', () => hover(hovered === i ? -1 : i));
  });
  svg.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') hover(-1); });

  /* ---- picker ---- */
  const picker = q('[data-picker]');
  picker.innerHTML = items.map((it, i) => `
    <button type="button" class="chip" role="tab" id="chip-${it.id}" aria-selected="false" tabindex="-1"
      aria-controls="palate-panel" data-i="${i}" style="--c:${it.honey}"><i></i>${it.name}</button>`).join('');
  const chips = [...picker.querySelectorAll('.chip')];
  picker.addEventListener('click', (e) => { const c = e.target.closest('.chip'); if (c) select(+c.dataset.i); });
  picker.addEventListener('keydown', (e) => {
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!d) return;
    e.preventDefault();
    const i = (current + d + items.length) % items.length;
    select(i); chips[i].focus();
  });

  /* ---- panel ---- */
  const swap = q('[data-swap]');
  const meters = q('[data-meters]');
  const pairs = q('[data-pairs]');
  const serve = q('[data-p-serve]');
  const price = q('[data-p-price]');
  meters.innerHTML = meterNames.map((m) => `<div><dt>${m}</dt><dd>${Array.from({ length: 5 }, (_, k) => `<i class="pip" style="--k:${k}"></i>`).join('')}</dd></div>`).join('');
  const meterPips = [...meters.querySelectorAll('dd')].map((dd) => [...dd.children]);

  function fill(it) {
    q('[data-p-origin]').textContent = `${it.place} · ${it.weight}`;
    q('[data-p-name]').textContent = it.name;
    q('[data-p-notes]').textContent = it.t.notes;
    serve.textContent = it.t.serve;
    price.textContent = it.price;
    pairs.innerHTML = it.t.pairs.map((p) => `
      <li class="pair">${pairingIcon(p.icon)}<p class="pair__kind">${p.kind}</p><p class="pair__name">${p.name}</p><p class="pair__text">${p.text}</p></li>`).join('');
  }

  let entered = false;
  function select(i, animate = true) {
    current = i;
    const it = items[i];
    chips.forEach((c, k) => { c.setAttribute('aria-selected', String(k === i)); c.tabIndex = k === i ? 0 : -1; });
    q('[data-panel]').setAttribute('aria-labelledby', chips[i].id);
    section.style.setProperty('--hc', it.honey);
    meterPips.forEach((pips, m) => pips.forEach((p, k) => p.classList.toggle('is-on', k < it.t.meters[m])));
    setHint();
    if (entered) morph(it.t.profile);
    if (!animate || reduce) { fill(it); return; }
    gsap.timeline()
      .to([swap, serve], { autoAlpha: 0, y: -10, duration: 0.22, ease: 'power2.in', overwrite: true })
      .to(pairs.children, { autoAlpha: 0, y: -8, duration: 0.2, stagger: 0.03, ease: 'power2.in' }, 0)
      .add(() => { fill(it); revealPairs(); })
      .fromTo([swap, serve], { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.7, stagger: 0.08, ease: 'expo.out' });
  }
  function revealPairs() {
    const cards = pairs.children;
    gsap.fromTo(cards, { rotationX: -70, y: 20, autoAlpha: 0 }, { rotationX: 0, y: 0, autoAlpha: 1, duration: 0.9, stagger: 0.08, ease: 'expo.out' });
    gsap.fromTo(pairs.querySelectorAll('.pair__icon path'), { drawSVG: '0%' }, { drawSVG: '100%', duration: 1.2, stagger: 0.08, ease: 'power2.inOut', delay: 0.15 });
  }
  select(current, false);

  /* ---- entrance ---- */
  const rot = svg.querySelector('[data-w-rot]');
  gsap.timeline({ scrollTrigger: { trigger: q('.taste__body'), start: 'top 72%' } })
    .from(rot, { rotation: -50, svgOrigin: '0 0', duration: 1.8, ease: 'expo.out' })
    .from(svg.querySelectorAll('.w-seg-in'), { scale: 0.6, autoAlpha: 0, svgOrigin: '0 0', duration: 1.2, stagger: 0.06, ease: 'expo.out' }, 0)
    .from([svg.querySelector('.w-core'), svg.querySelector('.w-gloss')], { scale: 0, svgOrigin: '0 0', duration: 0.9, ease: 'back.out(2)' }, 0.3)
    .add(() => { entered = true; morph(items[current].t.profile, 1.6); }, 0.5)
    .from([...chips, q('[data-swap]'), meters, q('.palate__label')], { autoAlpha: 0, y: 22, duration: 0.8, stagger: 0.03, ease: 'expo.out' }, 0.2)
    .add(revealPairs, 0.7)
    .from(q('.palate__foot'), { autoAlpha: 0, y: 18, duration: 0.8, ease: 'expo.out' }, 0.9);

  /* ---- add to basket: a honey drop flies to the nav ---- */
  const add = q('[data-add]');
  const label = q('[data-add-label]');
  const count = document.querySelector('.nav__count');
  add.addEventListener('click', () => {
    const it = items[current];
    const done = () => {
      if (count) {
        count.textContent = String((parseInt(count.textContent, 10) || 0) + 1);
        count.classList.remove('is-bump'); void count.offsetWidth; count.classList.add('is-bump');
      }
    };
    label.textContent = 'Added ✓';
    gsap.delayedCall(1.8, () => { label.textContent = 'Add to basket'; });
    if (!count || reduce) { done(); return; }
    const a = add.getBoundingClientRect(), b = count.getBoundingClientRect();
    const s = [a.left + a.width / 2, a.top + a.height / 2], e = [b.left + b.width / 2, b.top + b.height / 2];
    const drop = document.createElement('i');
    drop.className = 'fly-drop';
    drop.style.background = it.honey;
    document.body.appendChild(drop);
    gsap.set(drop, { left: 0, top: 0, x: s[0], y: s[1], rotation: -45 });
    gsap.to(drop, {
      motionPath: { path: [{ x: s[0], y: s[1] }, { x: (s[0] + e[0]) / 2 + 60, y: Math.min(s[1], e[1]) - 80 }, { x: e[0], y: e[1] }], curviness: 1.4 },
      scale: 0.5, duration: 0.9, ease: 'power2.in',
      onComplete: () => { drop.remove(); done(); },
    });
  });
}
