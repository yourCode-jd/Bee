import * as THREE from 'three';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
import { MarchingCubes } from 'three/examples/jsm/objects/MarchingCubes.js';
import { createJar } from './jar.js';
import { woodTexture } from './textures.js';

const BG = '#f5efe3';
const ISO = 80, SUB = 12;
const r2s = (r) => r * r * (ISO + SUB);          // cube-space radius → ball strength

/**
 * Section 03 stage: a wooden honey dipper drips into an open jar.
 * `setProgress(p)` (0‥1 across the four steps) drives four drops, and the jar
 * fills a little with each one.
 */
export async function createProcessStage(canvas, product) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(BG);      // opaque: lets the honey refract
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const hdr = await new HDRLoader().loadAsync('/assets/hdri/studio_small_08_1k.hdr');
  scene.environment = pmrem.fromEquirectangular(hdr).texture;
  scene.environmentIntensity = 0.9;
  hdr.dispose(); pmrem.dispose();

  const key = new THREE.DirectionalLight('#fff3dc', 2.2);
  key.position.set(-3, 7, 5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.radius = 6;
  Object.assign(key.shadow.camera, { left: -3, right: 3, top: 4, bottom: -2 });
  scene.add(key);
  const rim = new THREE.PointLight('#ffb53d', 5, 8, 1.6);
  rim.position.set(1.8, 2.4, -1.5);
  scene.add(rim);

  /* ---- board + floor shadow ---- */
  const wood = woodTexture();
  const board = new THREE.Mesh(
    new THREE.CylinderGeometry(1.15, 1.18, 0.09, 72),
    new THREE.MeshStandardMaterial({ map: wood, color: '#e2c29a', roughness: 0.65 }),
  );
  board.position.y = -0.045;
  board.receiveShadow = board.castShadow = true;
  scene.add(board);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.ShadowMaterial({ opacity: 0.08, color: '#5e2e05' }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -0.09; floor.receiveShadow = true;
  scene.add(floor);

  /* ---- jar (open; lid rests on the board) ---- */
  const jar = createJar(product);
  jar.pivot.rotation.y = -0.35;
  scene.add(jar.group);
  const H = jar.glassHeight;
  const honeyMesh = jar.honey;
  // lid lives inside the pivot; move it to world space so the jar's rotation doesn't swing it
  jar.pivot.remove(jar.lid);
  jar.lid.position.set(0.95, 0.0, 0.35);
  jar.lid.rotation.set(0.12, 0, -0.08);
  scene.add(jar.lid);

  /* ---- honey dipper ---- */
  const dipper = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ map: wood, color: '#e8cba3', roughness: 0.55 });
  const head = [new THREE.Vector2(0, -0.02)];
  for (let i = 0; i <= 40; i++) {
    const t = i / 40;
    const taper = 0.12 + 0.05 * Math.sin(t * Math.PI);
    const groove = Math.sin(t * Math.PI * 12) > 0.2 ? 0 : -0.032;
    head.push(new THREE.Vector2(taper + groove * Math.sin(t * Math.PI), t * 0.42));
  }
  head.push(new THREE.Vector2(0.045, 0.46));
  const headMesh = new THREE.Mesh(new THREE.LatheGeometry(head, 48), woodMat);
  const HANDLE = 1.05;
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, HANDLE, 24), woodMat);
  handle.position.y = 0.46 + HANDLE / 2;
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.065, 24, 16), woodMat);
  knob.position.y = 0.46 + HANDLE;
  const honeyMat = honeyMesh.material.clone();
  honeyMat.transparent = false;
  honeyMat.opacity = 1;
  const coat = new THREE.Mesh(new THREE.LatheGeometry(head.map((v) => new THREE.Vector2(v.x ? Math.max(v.x, 0.115) + 0.012 : 0, v.y)), 48), honeyMat);
  coat.scale.set(1, 0.9, 1);
  const spin = new THREE.Group();               // twirls around the dipper's own axis
  spin.add(headMesh, handle, knob, coat);
  dipper.add(spin);
  dipper.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  dipper.rotation.z = -0.5;                     // handle leans up and to the right
  const headLowY = H + 0.62;                    // world Y of the lowest point of the head
  dipper.position.set(0, headLowY + 0.02, 0);
  scene.add(dipper);

  /* ---- reservoir + forming drop on the dipper (metaballs) ---- */
  const S = 0.34;
  const mc = new MarchingCubes(36, honeyMat, false, false, 40000);
  mc.isolation = ISO;
  mc.position.set(0, headLowY - 0.12, 0);
  mc.scale.setScalar(S);
  scene.add(mc);
  const toCube = (y) => (y - (mc.position.y - S)) / (2 * S);
  const anchorV = toCube(headLowY + 0.02);

  /* ---- the pouring ribbon (tube rebuilt per frame) + landing mound ---- */
  const stream = new THREE.Mesh(new THREE.BufferGeometry(), honeyMat);
  stream.castShadow = true;
  scene.add(stream);
  const mound = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), honeyMat);
  scene.add(mound);
  honeyMesh.geometry.computeBoundingBox();
  const honeyTop = honeyMesh.geometry.boundingBox.max.y;
  const pts = Array.from({ length: 9 }, () => new THREE.Vector3());
  const curve = new THREE.CatmullRomCurve3(pts);

  /* ---- pour model ---- */
  const state = { p: 0, level: 0.12 };
  const STEPS = 4, FILL0 = 0.12, POUR = 0.78;
  function pour(t) {
    const total = state.p * STEPS;
    const i = Math.min(Math.floor(total), STEPS - 1);
    const f = THREE.MathUtils.clamp(total - i, 0, 1);
    const pouring = Math.min(f / POUR, 1);
    const brk = f < POUR ? 0 : (f - POUR) / (1 - POUR);       // 0‥1 while the ribbon breaks

    // fill follows the pour
    const target = FILL0 + (1 - FILL0) * ((i + pouring) / STEPS);
    state.level += (target - state.level) * 0.08;
    honeyMesh.scale.y = state.level;
    const surfaceY = honeyTop * state.level + 0.01;

    // ribbon: from the dipper to the honey surface; top end falls away when breaking
    const topY = headLowY - 0.02, len = topY - surfaceY;
    const cut = brk * brk;
    const radius = 0.02 * (1 - brk * 0.6) + Math.sin(t * 3.1) * 0.0015;
    const done = state.p >= 0.9998;
    stream.visible = !done && brk < 0.98;
    if (stream.visible) {
      for (let k = 0; k < pts.length; k++) {
        const u = k / (pts.length - 1);
        const y = topY - len * (cut + (1 - cut) * u);
        const sway = Math.sin(t * 1.7 + u * 4) * 0.018 * u + Math.sin(t * 0.9) * 0.01 * u;
        pts[k].set(sway, y, Math.cos(t * 1.3 + u * 3) * 0.012 * u);
      }
      stream.geometry.dispose();
      stream.geometry = new THREE.TubeGeometry(curve, 48, Math.max(radius, 0.006), 10, false);
    }
    // mound where the ribbon lands
    const m = stream.visible ? (1 - brk) : 0;
    mound.visible = m > 0.02;
    mound.position.set(0, surfaceY - 0.01, 0);
    mound.scale.set(0.07 * m + 0.02, 0.035 * m, 0.07 * m + 0.02);

    // metaballs: reservoir under the head, plus a new drop gathering while the ribbon breaks
    mc.reset();
    const cx = 0.5, cz = 0.5, wob = Math.sin(t * 2.2) * 0.006;
    mc.addBall(cx, anchorV, cz, r2s(0.13 + wob), SUB);
    mc.addBall(cx - 0.06, anchorV + 0.05, cz, r2s(0.1), SUB);
    const gather = done ? 1 : brk;
    if (gather > 0) {
      const dv = anchorV - 0.08 - gather * 0.22 + wob;
      mc.addBall(cx, dv, cz, r2s(0.05 + gather * 0.07), SUB);
      mc.addBall(cx, (anchorV + dv) / 2, cz, r2s(0.06 - gather * 0.02), SUB);
    } else {
      mc.addBall(cx, anchorV - 0.12, cz, r2s(0.07), SUB);     // neck feeding the ribbon
    }
    mc.update();
  }

  /* ---- framing ---- */
  const look = new THREE.Vector3(0.12, H * 0.78, 0);
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const needH = 2.75, needW = 2.6;
    const dist = Math.max(needH / 2 / tan, needW / 2 / (tan * camera.aspect));
    camera.position.set(0.25, look.y + dist * 0.14, dist);
    camera.lookAt(look);
    camera.updateProjectionMatrix();
  }
  resize();

  const timer = new THREE.Timer();
  timer.connect(document);
  let running = false;
  function render() {
    if (!running) return;
    timer.update();
    const t = timer.getElapsed();
    spin.rotation.y = t * 0.9;                  // slow twirl, as you'd turn a dipper
    pour(t);
    renderer.render(scene, camera);
  }
  await renderer.compileAsync(scene, camera).catch(() => {});

  return {
    resize, render, state,
    setProgress(p) { state.p = THREE.MathUtils.clamp(p, 0, 0.9999); },
    get level() { return state.level; },
    setRunning(v) { running = v; },
  };
}
