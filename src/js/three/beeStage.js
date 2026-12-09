import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { createBee, BeeFlight } from './bee.js';
import { dotTexture } from './textures.js';

/**
 * Transparent WebGL layer for the hero: one 3D bee and a little drifting pollen.
 * The shelf itself is plain HTML (real product photos), so this layer only has to
 * turn page pixels into world positions for the bee to fly to.
 */
export function createBeeStage(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;

  const scene = new THREE.Scene();
  // a procedural studio room (no download) lights the fuzz and the iridescent wings
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.9;
  pmrem.dispose();

  const key = new THREE.DirectionalLight('#fff4e0', 2.2);
  key.position.set(-2.5, 9, 7);
  scene.add(key);
  const rim = new THREE.PointLight('#ffb53d', 5, 12, 1.6);
  rim.position.set(2.5, 2.2, -1.2);
  scene.add(rim);

  // Fixed distance, so the bee keeps the same size (~55 css px long at 720 px tall).
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 100);
  camera.position.set(0, 0, 14);
  camera.lookAt(0, 0, 0);

  const parts = createBee();
  parts.bee.scale.setScalar(0.85);
  scene.add(parts.bee);
  const flight = new BeeFlight(parts);

  const pollen = createPollen(70);
  scene.add(pollen.points);

  const view = { w: 1, h: 1 };
  function resize() {
    view.w = canvas.clientWidth; view.h = canvas.clientHeight;
    renderer.setSize(view.w, view.h, false);
    camera.aspect = view.w / view.h;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    // pollen spans the visible area
    const tl = toWorld(0, 0, 0), br = toWorld(view.w, view.h, 0);
    pollen.setBounds(tl.x, br.x, br.y, tl.y);
  }

  const _v = new THREE.Vector3();
  /** CSS px (relative to the canvas) → world point on the plane z = zPlane */
  function toWorld(px, py, zPlane = 0.8, out = new THREE.Vector3()) {
    _v.set((px / view.w) * 2 - 1, -(py / view.h) * 2 + 1, 0.5).unproject(camera);
    _v.sub(camera.position).normalize();
    return out.copy(camera.position).addScaledVector(_v, (zPlane - camera.position.z) / _v.z);
  }

  const timer = new THREE.Timer();
  timer.connect(document);
  const tickers = new Set();
  let running = true;
  function render() {
    if (!running) return;
    timer.update();
    const dt = timer.getDelta(), t = timer.getElapsed();
    tickers.forEach((fn) => fn(dt, t));
    flight.update(dt, t);
    pollen.update(t);
    renderer.render(scene, camera);
  }

  resize();
  return {
    renderer, camera, flight, view, resize, render, toWorld,
    onTick: (fn) => tickers.add(fn),
    setRunning: (v) => { running = v; },
    compile: () => renderer.compileAsync(scene, camera).catch(() => {}),
  };
}

function createPollen(count) {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  const base = new Float32Array(count * 3);
  const seed = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    base[i * 3] = Math.random();
    base[i * 3 + 1] = Math.random();
    base[i * 3 + 2] = Math.random() * 2 - 1;
    seed[i] = Math.random() * 100;
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({
    map: dotTexture(), color: '#e39a17', size: 0.045, transparent: true, opacity: 0.55,
    depthWrite: false, sizeAttenuation: true,
  });
  const points = new THREE.Points(geo, mat);
  const b = { x0: -6, x1: 6, y0: -3.5, y1: 3.5 };
  return {
    points,
    setBounds(x0, x1, y0, y1) { Object.assign(b, { x0, x1, y0, y1 }); },
    update(t) {
      const w = b.x1 - b.x0, h = b.y1 - b.y0;
      for (let i = 0; i < count; i++) {
        const s = seed[i];
        pos[i * 3] = b.x0 + base[i * 3] * w + Math.sin(t * 0.2 + s) * 0.3;
        pos[i * 3 + 1] = b.y0 + ((base[i * 3 + 1] * h + t * 0.06 + s) % h);
        pos[i * 3 + 2] = base[i * 3 + 2] + Math.cos(t * 0.17 + s) * 0.2;
      }
      geo.attributes.position.needsUpdate = true;
    },
  };
}
