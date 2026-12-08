/**
 * Procedural botanical line art: an original, engraving-style specimen for
 * each origin's plant.
 * Each generator returns SVG markup for a 200×260 viewBox, using three classes:
 *   .b-ln   stroked lines (stems, veins, outlines), drawn in with DrawSVG
 *   .b-pt   petals and leaves: stroked, with a fill that fades in after drawing
 *   .b-dot  stamens and seeds (small filled dots)
 * The random generator is seeded, so each drawing comes out the same every time.
 */

const f = (n) => Math.round(n * 10) / 10;

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

/* ---- geometry helpers -------------------------------------------------- */
const bez = (p0, p1, p2, p3, t) => {
  const u = 1 - t;
  return [
    u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
    u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
  ];
};
const bezAngle = (c, t) => {
  const a = bez(...c, Math.max(0, t - 0.01)), b = bez(...c, Math.min(1, t + 0.01));
  return Math.atan2(b[1] - a[1], b[0] - a[0]);
};
const curve = (c) => `M${f(c[0][0])} ${f(c[0][1])}C${c.slice(1).map((p) => `${f(p[0])} ${f(p[1])}`).join(' ')}`;

/** A lens-shaped leaf or petal, from `base` along angle `a` */
function blade([x, y], a, L, W, belly = 0.4) {
  const dx = Math.cos(a), dy = Math.sin(a), nx = -dy, ny = dx;
  const P = (s, w) => `${f(x + dx * L * s + nx * w)} ${f(y + dy * L * s + ny * w)}`;
  return `M${f(x)} ${f(y)}C${P(belly * 0.6, W)} ${P(0.8, W * 0.8)} ${P(1, 0)}C${P(0.8, -W * 0.8)} ${P(belly * 0.6, -W)} ${f(x)} ${f(y)}Z`;
}
/** A midrib, with optional paired veins */
function rib([x, y], a, L, veins = 0, W = 0) {
  const dx = Math.cos(a), dy = Math.sin(a), nx = -dy, ny = dx;
  let d = `M${f(x)} ${f(y)}L${f(x + dx * L * 0.9)} ${f(y + dy * L * 0.9)}`;
  for (let i = 1; i <= veins; i++) {
    const s = i / (veins + 1) * 0.85, w = W * 0.7 * Math.sin(Math.PI * (s + 0.1));
    const bx = x + dx * L * s, by = y + dy * L * s;
    for (const k of [1, -1]) d += `M${f(bx)} ${f(by)}L${f(bx + dx * L * 0.12 + nx * w * k)} ${f(by + dy * L * 0.12 + ny * w * k)}`;
  }
  return d;
}
/** A leaf with a toothed (serrated) edge, as for chestnut */
function serrated([x, y], a, L, W, teeth = 14) {
  const dx = Math.cos(a), dy = Math.sin(a), nx = -dy, ny = dx;
  const side = (k) => {
    const pts = [];
    for (let i = 0; i <= teeth * 2; i++) {
      const s = i / (teeth * 2);
      const w = W * Math.pow(Math.sin(Math.PI * Math.min(s * 1.08, 1)), 0.75) * (i % 2 ? 1.08 : 0.94);
      pts.push(`${f(x + dx * L * s + nx * w * k)} ${f(y + dy * L * s + ny * w * k)}`);
    }
    return pts;
  };
  const a1 = side(1), a2 = side(-1).reverse();
  return `M${f(x)} ${f(y)}L${a1.join('L')}L${a2.join('L')}Z`;
}
const ln = (d) => `<path class="b-ln" d="${d}"/>`;
const pt = (d) => `<path class="b-pt" d="${d}"/>`;
const lf = (d) => `<path class="b-pt b-lf" d="${d}"/>`;   // leaves: same as petals, but recolourable
const dot = (x, y, r) => `<circle class="b-dot" cx="${f(x)}" cy="${f(y)}" r="${f(r)}"/>`;
const ring = (x, y, r) => `<circle class="b-ln" cx="${f(x)}" cy="${f(y)}" r="${f(r)}"/>`;

/** Radial flower: n petals around a centre */
function flower(c, n, L, W, rot = 0, center = 0) {
  let s = '';
  for (let i = 0; i < n; i++) s += pt(blade(c, rot + (i / n) * Math.PI * 2, L, W, 0.6));
  if (center) s += ring(c[0], c[1], center);
  return s;
}

/* ---- the eight specimens ----------------------------------------------- */
const PLANTS = {
  robinia() {
    const r = rng(11);
    const twig = [[40, 252], [70, 190], [96, 120], [150, 34]];
    let s = ln(curve(twig));
    // pinnate leaf: rachis with paired oval leaflets
    const rb = bez(...twig, 0.62), ra = [[...rb], [rb[0] + 30, rb[1] - 6], [rb[0] + 48, rb[1] + 4], [rb[0] + 66, rb[1] + 20]];
    s += ln(curve(ra));
    for (let i = 0; i < 5; i++) {
      const t = 0.18 + i * 0.19, p = bez(...ra, t), a = bezAngle(ra, t);
      for (const k of [1, -1]) s += lf(blade(p, a + k * 1.25, 18 - i, 6.5, 0.5));
    }
    s += lf(blade(bez(...ra, 1), bezAngle(ra, 1), 17, 6.5, 0.5));
    // drooping raceme of pea flowers
    const rs = bez(...twig, 0.5), rc = [[...rs], [rs[0] - 16, rs[1] + 12], [rs[0] - 26, rs[1] + 44], [rs[0] - 20, rs[1] + 78]];
    s += ln(curve(rc));
    for (let i = 0; i < 11; i++) {
      const t = 0.12 + i * 0.08, p = bez(...rc, t), side = i % 2 ? 1 : -1;
      const a = bezAngle(rc, t) + side * (1.1 + r() * 0.3);
      const q = [p[0] + Math.cos(a) * 6, p[1] + Math.sin(a) * 6], k = 1 - i * 0.045;
      s += ln(`M${f(p[0])} ${f(p[1])}L${f(q[0])} ${f(q[1])}`);
      s += pt(blade(q, a + 0.8 * side, 12 * k, 5.5 * k, 0.55));
      s += pt(blade(q, a - 0.3 * side, 9 * k, 3.2 * k, 0.5));
    }
    // a second, younger leaf near the tip
    const tp = bez(...twig, 0.88);
    for (let i = 0; i < 3; i++) s += lf(blade(tp, -2.6 + i * 0.5, 15, 5.5));
    return s;
  },

  arnica() {
    const st = [[104, 256], [98, 200], [108, 140], [100, 88]];
    let s = ln(curve(st));
    // basal rosette and one opposite pair on the stem
    for (const [a, L] of [[-2.5, 56], [-0.6, 58], [-2.9, 44], [-0.25, 46]]) s += lf(blade([104, 248], a, L, 11, 0.45)) + ln(rib([104, 248], a, L));
    const m = bez(...st, 0.45);
    s += lf(blade(m, -2.4, 30, 6)) + lf(blade(m, -0.7, 30, 6));
    // flower head: rays around a dotted disc
    const c = [100, 74];
    for (let i = 0; i < 13; i++) {
      const a = (i / 13) * Math.PI * 2 + 0.2, L = 34 + (i % 3) * 3;
      s += pt(blade([c[0] + Math.cos(a) * 11, c[1] + Math.sin(a) * 11 * 0.82], a, L, 5.5, 0.7));
    }
    s += ring(c[0], c[1], 12);
    const r = rng(3);
    for (let i = 0; i < 26; i++) { const a = i * 2.4, d = Math.sqrt(i / 26) * 10; s += dot(c[0] + Math.cos(a) * d, c[1] + Math.sin(a) * d, 0.9 + r() * 0.5); }
    // side bud on a slender stalk
    const b0 = bez(...st, 0.7), bc = [[...b0], [b0[0] + 18, b0[1] - 10], [b0[0] + 36, b0[1] - 26], [b0[0] + 44, b0[1] - 50]];
    s += ln(curve(bc)) + pt(blade(bc[3], -1.7, 12, 6, 0.5)) + pt(blade(bc[3], -1.2, 10, 4));
    return s;
  },

  lavender() {
    let s = '';
    const stems = [[[100, 256], [96, 190], [80, 110], [66, 40]], [[100, 256], [102, 180], [104, 100], [108, 26]], [[100, 256], [110, 190], [128, 120], [146, 52]]];
    stems.forEach((c, j) => {
      s += ln(curve(c));
      for (let i = 0; i < 9; i++) {
        const t = 0.62 + i * 0.045, p = bez(...c, t), a = bezAngle(c, t), k = 1 - i * 0.06;
        s += pt(blade(p, a - 1.0, 9 * k, 3.6 * k, 0.55)) + pt(blade(p, a + 1.0, 9 * k, 3.6 * k, 0.55));
        if (i % 2 === 0) s += dot(p[0], p[1], 1.4 * k);
      }
      // linear leaves low on the stem
      const lp = bez(...c, 0.22 + j * 0.04), la = bezAngle(c, 0.22);
      s += lf(blade(lp, la - 0.5, 34, 2.6)) + lf(blade(lp, la + 0.5, 30, 2.4));
    });
    return s;
  },

  manuka() {
    const r = rng(7);
    const twig = [[30, 240], [80, 200], [110, 120], [170, 50]];
    let s = ln(curve(twig));
    const br = bez(...twig, 0.5), bc = [[...br], [br[0] - 10, br[1] - 30], [br[0] - 30, br[1] - 60], [br[0] - 50, br[1] - 80]];
    s += ln(curve(bc));
    for (const c of [twig, bc]) {
      for (let i = 0; i < 22; i++) {
        const t = 0.06 + i * 0.043, p = bez(...c, t), a = bezAngle(c, t) + (i % 2 ? 0.9 : -0.9) + (r() - 0.5) * 0.4;
        s += lf(blade(p, a, 9 + r() * 4, 1.8, 0.5));
      }
    }
    // five-petalled flowers with ringed centres
    for (const [c, t, R] of [[twig, 0.3, 13], [twig, 0.72, 15], [bc, 0.55, 12], [bc, 1, 14], [twig, 0.98, 11]]) {
      const p = bez(...c, t), off = [p[0] + 4, p[1] - 3];
      s += flower(off, 5, R, R * 0.55, r() * 2, R * 0.32);
      for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; s += dot(off[0] + Math.cos(a) * R * 0.42, off[1] + Math.sin(a) * R * 0.42, 0.8); }
    }
    return s;
  },

  orange() {
    const twig = [[50, 256], [70, 200], [90, 150], [120, 100]];
    let s = ln(curve(twig));
    // glossy leaves with veins
    for (const [t, a, L] of [[0.35, -0.3, 70], [0.6, -2.7, 62], [0.85, -0.7, 52]]) {
      const p = bez(...twig, t);
      s += lf(blade(p, a, L, 15, 0.5)) + ln(rib(p, a, L, 5, 15));
    }
    // open blossom: five waxy petals, with stamens
    const c = [128, 82];
    s += flower(c, 5, 28, 9.5, -0.3, 0);
    for (let i = 0; i < 9; i++) {
      const a = -Math.PI / 2 + (i - 4) * 0.22, L = 15 + (i % 2) * 3;
      const e = [c[0] + Math.cos(a) * L, c[1] + Math.sin(a) * L];
      s += ln(`M${f(c[0])} ${f(c[1])}L${f(e[0])} ${f(e[1])}`) + dot(e[0], e[1], 1.6);
    }
    s += ring(c[0], c[1], 3.5);
    // two closed buds
    for (const [x, y, a] of [[150, 128, -0.4], [100, 60, -1.9]]) s += pt(blade([x, y], a, 16, 6.5, 0.4)) + ln(`M${f(x)} ${f(y)}L${f(x - Math.cos(a) * 12)} ${f(y - Math.sin(a) * 12)}`);
    // a small fruit, dimpled
    s += pt('M45 212a15 15 0 1 0 30 0a15 15 0 1 0 -30 0Z') + ln('M60 197l-3 -6m3 6l5 -4');
    const r = rng(5);
    for (let i = 0; i < 14; i++) { const a = r() * 6.28, d = r() * 11; s += dot(60 + Math.cos(a) * d, 212 + Math.sin(a) * d, 0.7); }
    return s;
  },

  chestnut() {
    const twig = [[30, 256], [70, 214], [100, 164], [118, 112]];
    let s = ln(curve(twig));
    for (const [t, a, L] of [[0.2, -0.25, 92], [0.45, -2.8, 68], [0.72, -0.4, 76]]) {
      const p = bez(...twig, t);
      s += lf(serrated(p, a, L, 13, 13)) + ln(rib(p, a, L, 7, 13));
    }
    // catkins: long arching spikes covered in small florets
    for (const [a0, len, bend] of [[-1.95, 72, 26], [-1.5, 88, 16], [-1.05, 66, -20]]) {
      const b = twig[3], e = [b[0] + Math.cos(a0) * len, b[1] + Math.sin(a0) * len];
      const c = [[...b], [b[0] + Math.cos(a0) * len * 0.4 + bend * 0.3, b[1] + Math.sin(a0) * len * 0.4], [e[0] + bend, e[1] + 10], e];
      s += ln(curve(c));
      for (let i = 0; i < 16; i++) { const p = bez(...c, 0.15 + i * 0.054); s += dot(p[0] + (i % 2 ? 2.2 : -2.2), p[1], 1.5); }
    }
    // a spiny burr at the base
    const bx = 150, by = 224;
    s += ring(bx, by, 13);
    for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; s += ln(`M${f(bx + Math.cos(a) * 13)} ${f(by + Math.sin(a) * 13)}L${f(bx + Math.cos(a) * 22)} ${f(by + Math.sin(a) * 22)}`); }
    return s;
  },

  clover() {
    let s = '';
    const r = rng(9);
    // two flower heads on long stalks
    for (const [c, top] of [[[[90, 256], [86, 200], [70, 140], [74, 70]], [74, 58]], [[[110, 256], [118, 210], [138, 170], [144, 112]], [144, 100]]]) {
      s += ln(curve(c));
      const R = top[0] < 100 ? 22 : 17;
      // dense globe of florets, each pointing out and a little downwards
      for (let i = 0; i < 46; i++) {
        const a = i * 2.39996, d = Math.sqrt((i + 0.5) / 46) * R * 0.62;
        const p = [top[0] + Math.cos(a) * d, top[1] + Math.sin(a) * d * 0.9];
        const out = Math.atan2(p[1] - top[1] + 3, p[0] - top[0] + 1e-3) + (r() - 0.5) * 0.3;
        s += pt(blade(p, out, R * 0.42, 2.6, 0.5));
      }
      s += lf(blade([top[0], top[1] + R * 0.55], 1.9, 12, 5)) + lf(blade([top[0], top[1] + R * 0.55], 1.2, 12, 5));
    }
    // trefoil leaves, each leaflet with its pale chevron
    for (const [x, y, sc] of [[58, 200, 1], [140, 214, 0.85]]) {
      s += ln(`M${x} ${y}L${x + 6} ${y + 40}`);
      for (const a of [-2.65, -1.57, -0.5]) {
        s += lf(blade([x, y], a, 25 * sc, 11 * sc, 0.8));
        const m = [x + Math.cos(a) * 13 * sc, y + Math.sin(a) * 13 * sc];
        s += ln(`M${f(m[0] + Math.cos(a + 1.2) * 6 * sc)} ${f(m[1] + Math.sin(a + 1.2) * 6 * sc)}L${f(m[0] + Math.cos(a) * 3)} ${f(m[1] + Math.sin(a) * 3)}L${f(m[0] + Math.cos(a - 1.2) * 6 * sc)} ${f(m[1] + Math.sin(a - 1.2) * 6 * sc)}`);
      }
    }
    return s;
  },

  buckwheat() {
    const st = [[96, 256], [92, 200], [104, 140], [98, 92]];
    let s = ln(curve(st));
    const r = rng(13);
    // arrow-shaped leaves on long stalks
    for (const [t, a] of [[0.25, -0.2], [0.48, -2.9], [0.7, -0.5]]) {
      const p = bez(...st, t), q = [p[0] + Math.cos(a) * 26, p[1] + Math.sin(a) * 26];
      s += ln(`M${f(p[0])} ${f(p[1])}L${f(q[0])} ${f(q[1])}`);
      const lobe = (k) => blade(q, a + k * 2.2, 14, 7, 0.5);
      s += lf(blade(q, a - 0.15, 40, 15, 0.3)) + lf(lobe(1)) + lf(lobe(-1)) + ln(rib(q, a - 0.15, 40));
    }
    // branched clusters of small five-petalled flowers
    const tops = [[98, 92], [70, 64], [126, 58], [96, 40]];
    const fork = bez(...st, 0.92);
    tops.forEach(([x, y], i) => {
      if (i) s += ln(`M${f(fork[0])} ${f(fork[1])}Q${f((fork[0] + x) / 2)} ${f(fork[1] - 6)} ${x} ${y}`);
      for (let k = 0; k < 6; k++) {
        const a = r() * 6.28, d = 4 + r() * 9, c = [x + Math.cos(a) * d, y + Math.sin(a) * d];
        s += flower(c, 5, 4.6, 2.6, r() * 2, 0) + dot(c[0], c[1], 0.9);
      }
    });
    return s;
  },
};

/** Inner SVG markup only (200×260 units, base of the stem at about 100,256), used by the section 06 meadow */
export function plantMarkup(plant) {
  return PLANTS[plant] ? PLANTS[plant]() : '';
}

export function botanical(plant) {
  const draw = PLANTS[plant];
  return `<svg class="specimen__svg" viewBox="0 0 200 260" aria-hidden="true">${draw ? draw() : ''}</svg>`;
}
