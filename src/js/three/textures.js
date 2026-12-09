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
