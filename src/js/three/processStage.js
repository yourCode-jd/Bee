import * as THREE from 'three';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
import { MarchingCubes } from 'three/examples/jsm/objects/MarchingCubes.js';
import { woodTexture } from './textures.js';

const BG = '#f5efe3';
const ISO = 80, SUB = 12;
const r2s = (r) => r * r * (ISO + SUB);          // cube-space radius → ball strength

/* The jar and lid are the client's product photos (cut out). The jar comes as a
   pair: the real, full photo and an "empty glass" twin (scripts/empty-jar.py);
   a shader reveals the full one from the bottom up, so only the honey rises. */
const IMG = '/assets/images/process/';
const JAR = { w: 439, h: 596, honeyTop: 0.178, honeyBottom: 0.966, labelTop: 0.336 };   // as fractions from the top
const LID = { w: 712, h: 483 };
const JH = 1.3;                                   // jar height in world units

// Wild Meadow, sampled from the jar photo
const HONEY = { body: '#7e351b', thin: '#94401a', glow: '#b4520f' };

function loadTex(loader, name) {
  return loader.loadAsync(`${IMG}${name}.webp`)
    .then((t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; });
}

function jarMaterial(full, empty) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: false,
    uniforms: {
      uFull: { value: full }, uEmpty: { value: empty },
      uLevel: { value: 0 }, uTime: { value: 0 },
    },
    vertexShader: /* glsl */`
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`
      uniform sampler2D uFull, uEmpty;
      uniform float uLevel, uTime;
      varying vec2 vUv;
      void main() {
        vec4 f = texture2D(uFull, vUv);
        vec4 e = texture2D(uEmpty, vUv);
        // the surface: dips slightly toward the middle (seen a little from above) and quivers
        float x = vUv.x * 2.0 - 1.0;
        float edge = uLevel - 0.006 * (1.0 - x * x) + 0.0018 * sin(vUv.x * 23.0 + uTime * 2.6);
        float k = smoothstep(edge + 0.0035, edge - 0.0035, vUv.y);
        vec4 c = mix(e, f, k);
        // a faint bright line where the honey meets the glass
        float honey = smoothstep(0.08, 0.25, length(f.rgb - e.rgb));     // only where full and empty differ
        c.rgb += vec3(0.10, 0.07, 0.03) * (1.0 - smoothstep(0.0, 0.006, abs(vUv.y - edge))) * honey * f.a;
        gl_FragColor = c;
        #include <colorspace_fragment>
      }`,
  });
}

function shadowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(59,34,16,0.55)');
  g.addColorStop(0.5, 'rgba(59,34,16,0.22)');
  g.addColorStop(1, 'rgba(59,34,16,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

/**
 * Section 03 stage: a wooden honey dipper pours into the Wild Meadow jar.
 * `setProgress(p)` (0‥1 across the four steps) drives four pours, and the jar
 * fills a little with each one.
 */
export async function createProcessStage(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(BG);      // opaque: lets the dipper's honey refract
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const loader = new THREE.TextureLoader();
  const [hdr, full, empty, lidTex] = await Promise.all([
    new HDRLoader().loadAsync('/assets/hdri/studio_small_08_1k.hdr'),
    loadTex(loader, 'jar-open'), loadTex(loader, 'jar-open-empty'), loadTex(loader, 'lid'),
  ]);
  scene.environment = pmrem.fromEquirectangular(hdr).texture;
  scene.environmentIntensity = 0.9;
  hdr.dispose(); pmrem.dispose();

  const key = new THREE.DirectionalLight('#fff3dc', 2.2);
  key.position.set(-3, 7, 5);
  scene.add(key);
  const rim = new THREE.PointLight('#ffb53d', 5, 8, 1.6);
  rim.position.set(1.8, 2.4, -1.5);
  scene.add(rim);

  /* ---- the photographed jar and lid (camera-facing cards) + contact shadows ---- */
  const JW = JH * JAR.w / JAR.h;
  const jarMat = jarMaterial(full, empty);
  const jarCard = new THREE.Mesh(new THREE.PlaneGeometry(JW, JH).translate(0, JH / 2, 0), jarMat);
  jarCard.position.set(0, 0, -0.15);           // just behind the pouring ribbon
  scene.add(jarCard);

  const LW = JW * 0.86, LHt = LW * LID.h / LID.w;
  const lidCard = new THREE.Mesh(
    new THREE.PlaneGeometry(LW, LHt).translate(0, LHt / 2, 0),
    new THREE.MeshBasicMaterial({ map: lidTex, transparent: true, depthWrite: false, toneMapped: false }),
  );
  lidCard.position.set(JW * 0.5 + LW * 0.5 + 0.06, 0, 0.05);
  scene.add(lidCard);

  const shadowTex = shadowTexture();
  // soft contact shadows: flat ellipses on cards just behind each photo, facing the camera
  const shadows = [];
  const shadow = (w, h, x, y, z) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, toneMapped: false }));
    m.position.set(x, y, z);
    m.renderOrder = -1;
    scene.add(m);
    shadows.push(m);
  };
  shadow(JW * 1.5, 0.16, 0.04, 0.01, -0.2);
  shadow(LW * 1.25, 0.14, lidCard.position.x + 0.03, -0.01, 0.0);

  /* ---- honey dipper ---- */
  const wood = woodTexture();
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

  // honey on the dipper: truly refractive, tinted to the jar's deep amber
  const honeyMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(HONEY.thin).lerp(new THREE.Color('#ffe7b8'), 0.25),
    roughness: 0.05, metalness: 0,
    transmission: 1, thickness: 0.3, ior: 1.49,
    attenuationColor: new THREE.Color(HONEY.body), attenuationDistance: 0.42,
    specularIntensity: 1, specularColor: new THREE.Color('#fff2d0'),
    clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.4,
  });
  // the ribbon runs over the photo, which refraction can't see (it's transparent), so it is opaque honey
  const ribbonMat = new THREE.MeshPhysicalMaterial({
    color: HONEY.thin, emissive: HONEY.glow, emissiveIntensity: 0.2,
    roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.1,
  });

  const coat = new THREE.Mesh(new THREE.LatheGeometry(head.map((v) => new THREE.Vector2(v.x ? Math.max(v.x, 0.115) + 0.012 : 0, v.y)), 48), honeyMat);
  coat.scale.set(1, 0.9, 1);
  const spin = new THREE.Group();               // twirls around the dipper's own axis
  spin.add(headMesh, handle, knob, coat);
  dipper.add(spin);
  dipper.rotation.z = -0.5;                     // handle leans up and to the right
  const H = JH * 0.97;                          // top of the glass rim
  const headLowY = H + 0.55;                    // world Y of the lowest point of the head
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

  /* ---- the pouring ribbon (tube rebuilt per frame) ---- */
  const stream = new THREE.Mesh(new THREE.BufferGeometry(), ribbonMat);
  scene.add(stream);
  const pts = Array.from({ length: 9 }, () => new THREE.Vector3());
  const curve = new THREE.CatmullRomCurve3(pts);

  /* ---- pour model ---- */
  const state = { p: 0, level: 0.12 };
  const STEPS = 4, FILL0 = 0.12, POUR = 0.78;
  const vBottom = 1 - JAR.honeyBottom, vTop = 1 - JAR.honeyTop;
  function pour(t) {
    const total = state.p * STEPS;
    const i = Math.min(Math.floor(total), STEPS - 1);
    const f = THREE.MathUtils.clamp(total - i, 0, 1);
    const pouring = Math.min(f / POUR, 1);
    const brk = f < POUR ? 0 : (f - POUR) / (1 - POUR);       // 0‥1 while the ribbon breaks

    // fill follows the pour
    const target = FILL0 + (1 - FILL0) * ((i + pouring) / STEPS);
    state.level += (target - state.level) * 0.08;
    const v = vBottom + (vTop - vBottom) * state.level;
    jarMat.uniforms.uLevel.value = v;
    jarMat.uniforms.uTime.value = t;
    const surfaceY = v * JH - 0.02;
    // while the honey is below the label, the ribbon disappears behind the label's top edge
    const labelTopY = (1 - JAR.labelTop) * JH - 0.01;
    const endY = Math.max(surfaceY, labelTopY);

    // ribbon: from the dipper to the honey surface; top end falls away when breaking
    const topY = headLowY - 0.02, len = topY - endY;
    const cut = brk * brk;
    const radius = 0.018 * (1 - brk * 0.6) + Math.sin(t * 3.1) * 0.0015;
    const done = state.p >= 0.9998;
    stream.visible = !done && brk < 0.98;
    if (stream.visible) {
      for (let k = 0; k < pts.length; k++) {
        const u = k / (pts.length - 1);
        const y = topY - len * (cut + (1 - cut) * u);
        const sway = Math.sin(t * 1.7 + u * 4) * 0.016 * u + Math.sin(t * 0.9) * 0.008 * u;
        pts[k].set(sway, y, Math.cos(t * 1.3 + u * 3) * 0.01 * u);
      }
      stream.geometry.dispose();
      stream.geometry = new THREE.TubeGeometry(curve, 48, Math.max(radius, 0.006), 10, false);
    }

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

  /* ---- framing: straight-on, so the photos read as photos ---- */
  const look = new THREE.Vector3(0.36, 1.02, 0);
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const needH = 3.05, needW = 2.45;
    const dist = Math.max(needH / 2 / tan, needW / 2 / (tan * camera.aspect));
    camera.position.set(look.x, look.y + dist * 0.06, dist);
    camera.lookAt(look);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    // the cards face the camera
    for (const c of [jarCard, lidCard, ...shadows]) c.lookAt(camera.position.x, c.position.y, camera.position.z);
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
