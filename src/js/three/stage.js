import * as THREE from 'three';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
import { createJar } from './jar.js';
import { createBee, BeeFlight } from './bee.js';
import { woodTexture, dotTexture } from './textures.js';

const BG = '#f5efe3';          // must equal --c-cream-100
export const GAP = 1.08;       // jar spacing on the shelf

/**
 * Builds the hero scene. Returns handles that the section controller animates.
 */
export async function createStage(canvas, products, { onProgress } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.localClippingEnabled = true;

  const scene = new THREE.Scene();
  // An opaque background is what transmissive honey refracts — it must match the CSS page colour.
  scene.background = new THREE.Color(BG);

  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 100);
  const camRig = { x: 0, y: 1.0, baseZ: 14, zoom: 0, lookY: 0.62 };

  /* ---- environment (Poly Haven CC0 HDRI) ---- */
  const manager = new THREE.LoadingManager();
  manager.onProgress = (_u, loaded, total) => onProgress?.(loaded / total);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const hdr = await new HDRLoader(manager).loadAsync('/assets/hdri/studio_small_08_1k.hdr');
  scene.environment = pmrem.fromEquirectangular(hdr).texture;
  scene.environmentIntensity = 0.85;
  hdr.dispose(); pmrem.dispose();

  /* ---- lights ---- */
  const key = new THREE.DirectionalLight('#fff4e0', 2.2);
  key.position.set(-2.5, 9, 7);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.radius = 8;
  key.shadow.blurSamples = 16;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  Object.assign(key.shadow.camera, { left: -8, right: 8, top: 5, bottom: -3, near: 1, far: 25 });
  scene.add(key);
  const rim = new THREE.PointLight('#ffb53d', 6, 10, 1.6);
  rim.position.set(2.5, 2.2, -1.2);
  scene.add(rim);

  /* ---- shelf root (pans on mobile) ---- */
  const shelfRoot = new THREE.Group();
  scene.add(shelfRoot);

  const N = products.length;
  const span = (N - 1) * GAP;
  const shelfLen = span + 1.6;
  const woodMap = woodTexture();
  woodMap.wrapS = THREE.RepeatWrapping; woodMap.repeat.set(2, 1);
  const shelfMat = new THREE.MeshStandardMaterial({ map: woodMap, roughness: 0.62, transparent: true, opacity: 1 });
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(shelfLen, 0.14, 1.25), shelfMat);
  shelf.position.set(0, -0.07, -0.05);
  shelf.receiveShadow = true; shelf.castShadow = true;
  shelfRoot.add(shelf);

  // brass brackets
  const brass = new THREE.MeshStandardMaterial({ color: '#b48a3c', metalness: 1, roughness: 0.32, transparent: true });
  for (const sx of [-1, 1]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.45, 0.06), brass);
    b.position.set(sx * (shelfLen / 2 - 0.9), -0.36, -0.62);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.9), brass);
    arm.position.set(sx * (shelfLen / 2 - 0.9), -0.17, -0.2);
    b.castShadow = arm.castShadow = true;
    shelfRoot.add(b, arm);
  }

  // wall shadow-catcher
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(60, 30), new THREE.ShadowMaterial({ opacity: 0.06, color: '#5e2e05' }));
  wall.position.set(0, 4, -0.68);
  wall.receiveShadow = true;
  scene.add(wall);

  /* ---- jars ---- */
  const jars = products.map((p, i) => {
    const j = createJar(p);
    j.index = i;
    j.slotX = (i - (N - 1) / 2) * GAP;
    j.restRot = Math.PI / 2 + (Math.sin(i * 12.9898) * 0.5) * 0.24;   // side-on, slightly varied
    j.group.position.set(j.slotX, 0, 0);
    j.pivot.rotation.y = j.restRot;
    shelfRoot.add(j.group);
    return j;
  });
  const hits = jars.map((j) => j.hit);

  /* ---- giant refracted headline (lives behind the jars) ---- */
  const headline = createHeadline(['liquid', 'sunlight']);
  headline.words.forEach((w) => scene.add(w.mesh));

  /* ---- bee ---- */
  const beeParts = createBee();
  scene.add(beeParts.bee);
  const flight = new BeeFlight(beeParts);

  /* ---- pollen ---- */
  const pollen = createPollen(170);
  scene.add(pollen.points);

  /* ---- responsive framing ---- */
  const view = { w: 1, h: 1, portrait: false, visibleW: 10, panMax: 0 };
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    view.w = w; view.h = h;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    view.portrait = camera.aspect < 0.95;

    const tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const fitW = view.portrait ? GAP * 3.4 : span + 1.7;
    const distW = fitW / 2 / (tanV * camera.aspect);
    const distH = 4.4 / 2 / tanV;                       // keep vertical breathing room
    camRig.baseZ = Math.max(distW, view.portrait ? 0 : distH);
    view.visibleW = 2 * camRig.baseZ * tanV * camera.aspect;
    view.panMax = Math.max(0, (span - view.visibleW * 0.55) / 2 + 0.2);
    if (!view.portrait) view.panMax = 0;

    headline.layout(view, camRig);
    camera.updateProjectionMatrix();
  }

  function syncCamera() {
    camera.position.set(camRig.x, camRig.y, camRig.baseZ * (1 - camRig.zoom));
    camera.lookAt(camRig.x * 0.6, camRig.lookY, 0);
    camera.updateMatrixWorld();
  }

  /* ---- loop ---- */
  const timer = new THREE.Timer();
  timer.connect(document);
  let running = true;
  const tickers = new Set();
  function render() {
    timer.update();
    const dt = timer.getDelta();
    const t = timer.getElapsed();
    tickers.forEach((fn) => fn(dt, t));
    syncCamera();
    flight.update(dt, t);
    pollen.update(dt, t);
    if (running) renderer.render(scene, camera);
  }

  resize();
  syncCamera();
  await renderer.compileAsync(scene, camera).catch(() => {});

  return {
    renderer, scene, camera, camRig, shelfRoot, shelf, shelfMat, brass, jars, hits,
    headline, flight, bee: beeParts.bee, view, resize, render,
    onTick: (fn) => tickers.add(fn),
    setRunning: (v) => { running = v; },
    syncCamera,
    /** world point on the plane z = zPlane under the given NDC coordinates */
    unprojectToZ(ndcX, ndcY, zPlane) {
      syncCamera();
      const p = new THREE.Vector3(ndcX, ndcY, 0.5).unproject(camera);
      const dir = p.sub(camera.position).normalize();
      return camera.position.clone().addScaledVector(dir, (zPlane - camera.position.z) / dir.z);
    },
    project(v3) {           // world → CSS px
      syncCamera();
      const p = v3.clone().project(camera);
      return { x: (p.x * 0.5 + 0.5) * view.w, y: (-p.y * 0.5 + 0.5) * view.h };
    },
  };
}

/* ---- Headline built from canvas text on opaque (alpha-tested) planes so the
        transmissive honey can refract it. Clip planes drive the mask reveal. --- */
function createHeadline(wordsText) {
  const words = wordsText.map((txt) => {
    const fs = 420;
    const c = document.createElement('canvas');
    const ctx = c.getContext('2d');
    const font = `italic 300 ${fs}px "Fraunces Variable", Georgia, serif`;
    ctx.font = font;
    const w = Math.ceil(ctx.measureText(txt).width + fs * 0.3);
    c.width = w; c.height = Math.round(fs * 1.35);
    ctx.font = font;
    ctx.fillStyle = '#fff';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(txt, fs * 0.15, fs * 1.02);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    const clip = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const mat = new THREE.MeshBasicMaterial({
      map: tex, color: '#e2c690', alphaTest: 0.45,
      toneMapped: false, clippingPlanes: [clip],
    });
    const aspect = c.width / c.height;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(aspect, 1), mat);
    // baseline sits at 1.02/1.35 of the canvas height from the top
    const baseFromCenter = 0.5 - 1.02 / 1.35;
    return { txt, mesh, clip, aspect, baseFromCenter, reveal: 0, baseY: 0, height: 1, lift: 0 };
  });

  const api = {
    words,
    /** 0 → hidden below its baseline mask, 1 → fully shown */
    apply() {
      for (const w of words) {
        const y = w.baseY + w.lift;
        // rise from below the mask line
        w.mesh.position.y = y - (1 - w.reveal) * w.height * 1.02;
        // mask line = bottom edge of the resting plane (keeps descenders intact)
        w.clip.constant = -(y - w.height * 0.5 - 0.005);
      }
    },
    layout(view) {
      const z = -0.62;
      if (view.portrait) {
        // stacked above the shelf
        const maxW = view.visibleW * 0.9;
        words.forEach((w, i) => {
          w.height = Math.min(maxW / w.aspect, 1.5);
          w.mesh.scale.set(w.height, w.height, 1);
          w.mesh.position.x = i === 0 ? -view.visibleW * 0.12 : view.visibleW * 0.06;
          w.baseY = 3.15 - i * w.height * 0.78;
          w.mesh.position.z = z;
        });
      } else {
        // one line running behind the jars
        const total = words.reduce((s, w) => s + w.aspect, 0) + 0.15;
        const h = Math.min((view.visibleW * 0.94) / total, 2.2);
        let x = (-total * h) / 2;
        words.forEach((w) => {
          w.height = h;
          w.mesh.scale.set(h, h, 1);
          w.mesh.position.x = x + (w.aspect * h) / 2;
          x += w.aspect * h + 0.15 * h;
          w.baseY = 0.95 + h * 0.12;
          w.mesh.position.z = z;
        });
      }
      api.apply();
    },
  };
  return api;
}

function createPollen(count) {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  const seed = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 14;
    pos[i * 3 + 1] = Math.random() * 4.5 - 0.4;
    pos[i * 3 + 2] = Math.random() * 3 - 0.5;
    seed[i] = Math.random() * 100;
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const base = pos.slice();
  const mat = new THREE.PointsMaterial({
    map: dotTexture(), color: '#e8a62a', size: 0.05, transparent: true, opacity: 0.75,
    depthWrite: false, sizeAttenuation: true,
  });
  const points = new THREE.Points(geo, mat);
  return {
    points, material: mat,
    update(dt, t) {
      for (let i = 0; i < count; i++) {
        const s = seed[i];
        pos[i * 3] = base[i * 3] + Math.sin(t * 0.2 + s) * 0.3;
        pos[i * 3 + 1] = ((base[i * 3 + 1] + t * 0.05 + s) % 4.9) - 0.4;
        pos[i * 3 + 2] = base[i * 3 + 2] + Math.cos(t * 0.17 + s) * 0.2;
      }
      geo.attributes.position.needsUpdate = true;
    },
  };
}
