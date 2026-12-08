import * as THREE from 'three';
import { labelTexture, ridgeTexture, woodTexture } from './textures.js';

/**
 * Procedural honey jar.
 *   group (positioned on the shelf, animated by GSAP)
 *     └ pivot (spins on Y — label faces +Z when rotation.y === 0)
 *         ├ glass  (transparent physical)
 *         ├ honey  (transmissive physical — refracts what's behind it)
 *         ├ label  (canvas texture)
 *         └ lid (+ twine)
 */

const SHAPES = {
  round: { R: 0.42, H: 1.12, neck: 0.33, sh: 0.78, seg: 72 },
  hex:   { R: 0.46, H: 1.12, neck: 0.32, sh: 0.80, seg: 6 },
  tall:  { R: 0.36, H: 1.36, neck: 0.29, sh: 0.82, seg: 72 },
  squat: { R: 0.5,  H: 0.86, neck: 0.42, sh: 0.80, seg: 72 },
};

let sharedRidge, sharedWood;

function profile(R, H, neck, sh) {
  const pts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(R - 0.06, 0),
    new THREE.Vector2(R - 0.015, 0.012),
    new THREE.Vector2(R, 0.06),
    new THREE.Vector2(R, H * sh),
  ];
  // shoulder: quarter-ish curve from (R, H*sh) to (neck, H*0.93)
  const y0 = H * sh, y1 = H * 0.93;
  for (let i = 1; i <= 10; i++) {
    const t = i / 10;
    const e = Math.sin((t * Math.PI) / 2);
    pts.push(new THREE.Vector2(R + (neck - R) * e, y0 + (y1 - y0) * (1 - Math.cos((t * Math.PI) / 2))));
  }
  pts.push(new THREE.Vector2(neck, H));
  return pts;
}

export function createJar(p) {
  const s = SHAPES[p.shape] ?? SHAPES.round;
  const H = s.H * p.height;
  const { R, neck, sh, seg } = s;
  const isHex = p.shape === 'hex';

  sharedRidge ??= ridgeTexture();
  sharedWood ??= woodTexture();

  const group = new THREE.Group();
  const pivot = new THREE.Group();
  group.add(pivot);
  group.userData.product = p;

  const mats = [];
  const track = (m, base = m.opacity) => { m.userData.baseOpacity = base; mats.push(m); return m; };

  /* ---- glass ---- */
  const glassGeo = new THREE.LatheGeometry(profile(R, H, neck, sh), seg);
  if (isHex) glassGeo.rotateY(-Math.PI / 6);   // flat face toward +Z
  const glass = new THREE.Mesh(glassGeo, track(new THREE.MeshPhysicalMaterial({
    color: 0xffffff, roughness: 0.03, metalness: 0,
    transparent: true, opacity: 0.32, depthWrite: false,
    clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 2.2,
    specularIntensity: 1, ior: 1.5,
  })));
  glass.renderOrder = 3;
  pivot.add(glass);

  /* ---- honey ---- */
  // Honey follows the glass profile (inset) up into the shoulder, like a full jar.
  const inset = 0.93, fill = H * (sh + (0.93 - sh) * 0.55);
  const glassProfile = profile(R, H, neck, sh);
  const honeyPts = [new THREE.Vector2(0, 0.03)];
  for (let k = 1; k < glassProfile.length; k++) {
    const a = glassProfile[k - 1], b = glassProfile[k];
    if (b.y <= fill) { honeyPts.push(new THREE.Vector2(b.x * inset, Math.max(b.y, 0.03))); continue; }
    const t = (fill - a.y) / (b.y - a.y);
    const rx = (a.x + (b.x - a.x) * t) * inset;
    honeyPts.push(new THREE.Vector2(rx, fill - 0.015), new THREE.Vector2(rx - 0.02, fill));  // meniscus
    break;
  }
  honeyPts.push(new THREE.Vector2(0, fill - 0.008));
  const honeyGeo = new THREE.LatheGeometry(honeyPts, seg);
  if (isHex) honeyGeo.rotateY(-Math.PI / 6);
  const honeyCol = new THREE.Color(p.honey);
  const honeyMat = p.creamed
    ? new THREE.MeshPhysicalMaterial({
        color: honeyCol, roughness: 0.55, sheen: 1, sheenColor: new THREE.Color('#fff3cf'),
        sheenRoughness: 0.6, transparent: true, opacity: 1,
      })
    : new THREE.MeshPhysicalMaterial({
        // keep absorption gentle: repeated amber attenuation drifts toward red
        color: honeyCol.clone().lerp(new THREE.Color('#fff6dc'), 0.25),
        roughness: 0.04, metalness: 0,
        transmission: 1, thickness: R * 2, ior: 1.49, dispersion: 0.3,
        attenuationColor: honeyCol,
        attenuationDistance: 0.3 + honeyCol.getHSL({}).l * 1.6,
        specularIntensity: 1, specularColor: new THREE.Color('#fff2d0'),
        clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.6,
        transparent: true, opacity: 1,
      });
  const honey = new THREE.Mesh(honeyGeo, track(honeyMat));
  honey.castShadow = true;
  honey.renderOrder = 1;
  pivot.add(honey);

  /* ---- label ---- */
  const labelH = Math.min(H * 0.46, 0.56);
  const labelY = H * sh * 0.5;
  let labelGeo, aspect;
  if (isHex) {
    const apothem = R * Math.cos(Math.PI / 6);
    const w = R * 0.9;
    aspect = w / labelH;
    labelGeo = new THREE.PlaneGeometry(w, labelH);
    labelGeo.translate(0, labelY, apothem + 0.004);
  } else {
    const theta = 2.3;
    aspect = (R * theta) / labelH;
    labelGeo = new THREE.CylinderGeometry(R + 0.004, R + 0.004, labelH, 48, 1, true, -theta / 2, theta);
    labelGeo.translate(0, labelY, 0);
  }
  const labelMat = track(new THREE.MeshStandardMaterial({
    map: labelTexture(p, aspect), roughness: 0.85, metalness: 0,
    transparent: true, opacity: 1, side: THREE.FrontSide,
  }));
  const label = new THREE.Mesh(labelGeo, labelMat);
  label.castShadow = true;
  label.renderOrder = 2;
  pivot.add(label);

  /* ---- lid ---- */
  const L = neck * 1.1, lh = 0.15;
  const lidPts = [
    new THREE.Vector2(0, lh), new THREE.Vector2(L - 0.03, lh),
    new THREE.Vector2(L - 0.005, lh - 0.012), new THREE.Vector2(L, lh - 0.035),
    new THREE.Vector2(L, 0.01), new THREE.Vector2(L - 0.01, 0),
  ];
  const lidGeo = new THREE.LatheGeometry(lidPts, 96);
  const lidMat = {
    gold:  () => new THREE.MeshStandardMaterial({ color: '#c99a3e', metalness: 1, roughness: 0.28, bumpMap: sharedRidge, bumpScale: 1.2 }),
    black: () => new THREE.MeshStandardMaterial({ color: '#1c1510', metalness: 0.2, roughness: 0.45, bumpMap: sharedRidge, bumpScale: 1.2 }),
    cream: () => new THREE.MeshStandardMaterial({ color: '#efe4cc', metalness: 0, roughness: 0.5, bumpMap: sharedRidge, bumpScale: 0.8 }),
    wood:  () => new THREE.MeshStandardMaterial({ map: sharedWood, color: '#d8b48a', roughness: 0.7 }),
  }[p.lid ?? 'gold']();
  lidMat.transparent = true;
  track(lidMat, 1);
  const lid = new THREE.Mesh(lidGeo, lidMat);
  lid.position.y = H - 0.03;
  lid.castShadow = true;
  pivot.add(lid);

  if (p.lid === 'wood') {
    const twineMat = track(new THREE.MeshStandardMaterial({ color: '#b39867', roughness: 1, transparent: true, opacity: 1 }));
    for (let i = 0; i < 2; i++) {
      const tw = new THREE.Mesh(new THREE.TorusGeometry(neck * 1.015, 0.011, 8, 64), twineMat);
      tw.rotation.x = Math.PI / 2;
      tw.position.y = H - 0.06 - i * 0.024;
      pivot.add(tw);
    }
  }

  /* ---- invisible hit target (stable raycasts) ---- */
  const hit = new THREE.Mesh(
    new THREE.CylinderGeometry(R * 1.05, R * 1.05, H + lh, 12),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hit.position.y = (H + lh) / 2;
  hit.userData.jar = group;
  group.add(hit);

  const api = {
    group, pivot, hit, height: H + lh, radius: R,
    honey, lid, label, glassHeight: H, neck,
    fade: 1,
    setFade(f) {
      api.fade = f;
      for (const m of mats) m.opacity = m.userData.baseOpacity * f;
      honey.castShadow = label.castShadow = lid.castShadow = f > 0.6;
    },
    dispose() {
      group.traverse((o) => { o.geometry?.dispose(); });
      mats.forEach((m) => { m.map?.dispose(); m.dispose(); });
    },
  };
  return api;
}
