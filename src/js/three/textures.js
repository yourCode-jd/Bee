import * as THREE from 'three';

/**
 * Procedural canvas textures. Everything here is drawn in code, so the brand
 * graphics are 100% original and licence-free.
 */

const mk = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
};

const toTex = (canvas, { srgb = true, repeat } = {}) => {
  const t = new THREE.CanvasTexture(canvas);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  t.needsUpdate = true;
  return t;
};

/* ---- tiny helpers -------------------------------------------------------- */
function hexPath(ctx, cx, cy, r) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = Math.PI / 6 + (i * Math.PI) / 3;
    ctx.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a));
  }
  ctx.closePath();
}

/** Minimal bee glyph (matches the SVG mark in the HTML). */
export function drawBeeGlyph(ctx, cx, cy, s, ink) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.strokeStyle = ink; ctx.fillStyle = ink; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
  // wings
  ctx.beginPath(); ctx.ellipse(-9, -12, 9, 6, -0.6, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(9, -12, 9, 6, 0.6, 0, Math.PI * 2); ctx.stroke();
  // body
  ctx.beginPath(); ctx.ellipse(0, 4, 8, 13, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillRect(-7.5, 0, 15, 3); ctx.fillRect(-6.5, 7, 13, 3);
  // head
  ctx.beginPath(); ctx.arc(0, -12, 4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

/* ---- Jar label ------------------------------------------------------------ */
export function labelTexture(p, aspect = 1.6) {
  const H = 512, W = Math.round(H * aspect);
  const [c, ctx] = mk(W, H);
  const ink = p.labelInk;

  // paper
  ctx.fillStyle = p.label; ctx.fillRect(0, 0, W, H);
  // paper fibre noise
  const img = ctx.getImageData(0, 0, W, H);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (Math.random() - 0.5) * 14;
    img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n;
  }
  ctx.putImageData(img, 0, 0);

  // faint honeycomb pattern
  ctx.globalAlpha = 0.07; ctx.strokeStyle = ink; ctx.lineWidth = 2;
  const r = 26, dx = r * Math.sqrt(3), dy = r * 1.5;
  for (let y = -r, row = 0; y < H + r; y += dy, row++) {
    for (let x = (row % 2) * dx / 2 - dx; x < W + dx; x += dx) { hexPath(ctx, x, y, r); ctx.stroke(); }
  }
  ctx.globalAlpha = 1;

  // frame
  const m = 26;
  ctx.strokeStyle = ink; ctx.lineWidth = 3;
  ctx.strokeRect(m, m, W - m * 2, H - m * 2);
  ctx.lineWidth = 1.2;
  ctx.strokeRect(m + 9, m + 9, W - (m + 9) * 2, H - (m + 9) * 2);

  ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';

  // wordmark
  ctx.font = '64px Yellowtail, cursive';
  ctx.fillText('Melora', W / 2, 104);
  ctx.font = '600 17px "Manrope Variable", sans-serif';
  ctx.letterSpacing = '6px';
  const compact = W < 640;
  ctx.fillText(compact ? 'RAW HONEY' : 'RAW HONEY  ·  EST. 1987', W / 2, 150);
  ctx.letterSpacing = '0px';

  // accent rule with hex
  ctx.fillStyle = p.accent; ctx.strokeStyle = p.accent; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(W * 0.22, 186); ctx.lineTo(W * 0.44, 186); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(W * 0.56, 186); ctx.lineTo(W * 0.78, 186); ctx.stroke();
  hexPath(ctx, W / 2, 186, 11); ctx.fill();

  // product name
  ctx.fillStyle = ink;
  const name = p.name;
  let fs = 84;
  ctx.font = `italic 400 ${fs}px "Fraunces Variable", Georgia, serif`;
  while (ctx.measureText(name).width > W * 0.78 && fs > 40) {
    fs -= 4; ctx.font = `italic 400 ${fs}px "Fraunces Variable", Georgia, serif`;
  }
  ctx.fillText(name, W / 2, 262);

  // origin
  ctx.font = '500 22px "Manrope Variable", sans-serif';
  ctx.globalAlpha = 0.75;
  ctx.fillText(p.origin, W / 2, 322);
  ctx.globalAlpha = 1;

  // bee + weight
  drawBeeGlyph(ctx, W / 2, 392, 1.5, ink);
  ctx.font = '700 18px "Manrope Variable", sans-serif';
  ctx.letterSpacing = '4px';
  if (compact) {
    ctx.fillText('NET ' + p.weight.toUpperCase(), W / 2, H - m - 36);
  } else {
    ctx.textAlign = 'left';  ctx.fillText('NET ' + p.weight.toUpperCase(), m + 34, H - m - 36);
    ctx.textAlign = 'right'; ctx.fillText('UNHEATED', W - m - 34, H - m - 36);
  }
  ctx.letterSpacing = '0px';

  return toTex(c);
}

/* ---- Oak shelf ------------------------------------------------------------ */
export function woodTexture() {
  const W = 1024, H = 256;
  const [c, ctx] = mk(W, H);
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#c99a64'); g.addColorStop(1, '#b8844f');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 140; i++) {
    const y = Math.random() * H;
    const amp = 2 + Math.random() * 6;
    const freq = 0.002 + Math.random() * 0.01;
    const ph = Math.random() * 10;
    ctx.strokeStyle = `rgba(${90 + Math.random() * 40},${50 + Math.random() * 25},20,${0.05 + Math.random() * 0.12})`;
    ctx.lineWidth = 0.6 + Math.random() * 2.2;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 8) ctx.lineTo(x, y + Math.sin(x * freq + ph) * amp);
    ctx.stroke();
  }
  // a couple of knots
  for (let k = 0; k < 2; k++) {
    const x = 200 + Math.random() * 600, y = 60 + Math.random() * 130;
    for (let r = 22; r > 2; r -= 3) {
      ctx.strokeStyle = `rgba(80,45,15,${0.06 + (22 - r) * 0.006})`;
      ctx.beginPath(); ctx.ellipse(x, y, r * 2.2, r * 0.7, 0, 0, Math.PI * 2); ctx.stroke();
    }
  }
  return toTex(c);
}

/* ---- Vertical ridges for screw lids (used as bump map) -------------------- */
export function ridgeTexture() {
  const [c, ctx] = mk(512, 8);
  for (let x = 0; x < 512; x += 8) {
    const g = ctx.createLinearGradient(x, 0, x + 8, 0);
    g.addColorStop(0, '#000'); g.addColorStop(0.5, '#fff'); g.addColorStop(1, '#000');
    ctx.fillStyle = g; ctx.fillRect(x, 0, 8, 8);
  }
  return toTex(c, { srgb: false });
}

/* ---- Bee abdomen stripes (v runs head → tail) ----------------------------- */
export function beeStripeTexture() {
  const [c, ctx] = mk(64, 512);
  const bands = [
    ['#2a1a0c', 0.0], ['#e8a21f', 0.10], ['#f2bd3a', 0.22], ['#1d1208', 0.34],
    ['#eaa823', 0.46], ['#1d1208', 0.60], ['#e19a1c', 0.70], ['#140c05', 0.82],
  ];
  bands.forEach(([col, v], i) => {
    const next = bands[i + 1] ? bands[i + 1][1] : 1;
    ctx.fillStyle = col; ctx.fillRect(0, v * 512, 64, (next - v) * 512 + 1);
  });
  // soft fuzz noise
  const img = ctx.getImageData(0, 0, 64, 512);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (Math.random() - 0.5) * 30;
    img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n;
  }
  ctx.putImageData(img, 0, 0);
  return toTex(c);
}

/* ---- Soft round sprite for pollen ---------------------------------------- */
export function dotTexture() {
  const [c, ctx] = mk(64, 64);
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.4, 'rgba(255,255,255,0.6)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
  return toTex(c);
}
