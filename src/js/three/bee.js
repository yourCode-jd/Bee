import * as THREE from 'three';
import { beeStripeTexture } from './textures.js';

/**
 * Procedural honeybee (faces +Z) + a spring-driven flight controller.
 * Built from primitives so it's tiny, licence-free and fully animatable.
 */
export function createBee() {
  const bee = new THREE.Group();
  const body = new THREE.Group();     // receives bob / tilt
  bee.add(body);
  body.rotation.x = 0.18;             // natural nose-up hover pose

  const fuzz = (color, sheen = '#ffd36b') => new THREE.MeshPhysicalMaterial({
    color, roughness: 0.9, sheen: 1, sheenColor: new THREE.Color(sheen), sheenRoughness: 0.35,
  });
  const chitin = new THREE.MeshPhysicalMaterial({ color: '#120b05', roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.2 });

  // thorax
  const thorax = new THREE.Mesh(new THREE.SphereGeometry(0.078, 32, 24), fuzz('#4a2e12', '#f4c24b'));
  thorax.scale.set(1, 0.95, 1.05);
  body.add(thorax);

  // abdomen (poles along Z so the stripe texture forms rings)
  const abGeo = new THREE.SphereGeometry(0.085, 40, 32);
  abGeo.rotateX(-Math.PI / 2);        // v=0 (north pole) → +Z (toward thorax)
  const abdomen = new THREE.Mesh(abGeo, new THREE.MeshPhysicalMaterial({
    map: beeStripeTexture(), roughness: 0.75, sheen: 0.8, sheenColor: new THREE.Color('#ffe19a'), sheenRoughness: 0.4,
  }));
  abdomen.scale.set(1, 0.92, 1.55);
  abdomen.position.set(0, -0.025, -0.17);
  abdomen.rotation.x = -0.28;
  body.add(abdomen);

  // stinger
  const sting = new THREE.Mesh(new THREE.ConeGeometry(0.008, 0.04, 8), chitin);
  sting.rotation.x = -Math.PI / 2 - 0.28;
  sting.position.set(0, -0.06, -0.3);
  body.add(sting);

  // head + eyes
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.058, 28, 20), fuzz('#2a1a0c', '#c99a3e'));
  head.scale.set(1.05, 0.95, 0.85);
  head.position.set(0, -0.012, 0.105);
  body.add(head);
  const eyeGeo = new THREE.SphereGeometry(0.03, 20, 16);
  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(eyeGeo, chitin);
    eye.scale.set(0.7, 1.15, 0.9);
    eye.position.set(0.04 * sx, 0.0, 0.112);
    body.add(eye);
  }

  // antennae
  const antMat = chitin;
  for (const sx of [-1, 1]) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.015 * sx, 0.02, 0.15),
      new THREE.Vector3(0.03 * sx, 0.07, 0.18),
      new THREE.Vector3(0.05 * sx, 0.09, 0.24),
      new THREE.Vector3(0.06 * sx, 0.075, 0.28),
    ]);
    body.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.0045, 6), antMat));
  }

  // legs (3 pairs, tucked back while flying)
  for (let i = 0; i < 3; i++) {
    for (const sx of [-1, 1]) {
      const z = 0.03 - i * 0.04;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.03 * sx, -0.05, z),
        new THREE.Vector3(0.075 * sx, -0.09, z - 0.02),
        new THREE.Vector3(0.07 * sx, -0.14, z - 0.07 - i * 0.02),
        new THREE.Vector3(0.05 * sx, -0.16, z - 0.12 - i * 0.03),
      ]);
      body.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 12, i === 2 ? 0.007 : 0.0055, 5), chitin));
    }
  }

  // wings
  const wingShape = (len, wid) => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.bezierCurveTo(wid * 0.4, -0.01, wid, len * 0.35, wid * 0.85, len * 0.75);
    s.bezierCurveTo(wid * 0.7, len * 1.02, wid * 0.15, len * 1.0, 0.0, len * 0.55);
    s.lineTo(0, 0);
    return s;
  };
  const wingMat = new THREE.MeshPhysicalMaterial({
    color: '#ffffff', roughness: 0.1, metalness: 0, transparent: true, opacity: 0.38,
    side: THREE.DoubleSide, depthWrite: false, iridescence: 1, iridescenceIOR: 1.3,
    iridescenceThicknessMinimum: 200, iridescenceThicknessMaximum: 600, envMapIntensity: 2,
  });
  const veinMat = new THREE.LineBasicMaterial({ color: '#3a2a18', transparent: true, opacity: 0.45 });
  const wings = [];
  const makeWing = (len, wid, sx, z, yaw) => {
    const geo = new THREE.ShapeGeometry(wingShape(len, wid), 16);
    geo.rotateX(-Math.PI / 2);                     // lie flat, extend toward -Z
    geo.rotateY(yaw);
    const pivot = new THREE.Group();
    pivot.position.set(0.035 * sx, 0.06, z);
    pivot.scale.x = sx;
    const mesh = new THREE.Mesh(geo, wingMat);
    mesh.renderOrder = 5;
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 30), veinMat);
    pivot.add(mesh, edges);
    body.add(pivot);
    wings.push({ pivot, sx, phase: z > 0 ? 0 : 0.35 });
  };
  makeWing(0.27, 0.12, 1, 0.02, -1.1);
  makeWing(0.27, 0.12, -1, 0.02, -1.1);
  makeWing(0.17, 0.08, 1, -0.02, -1.5);
  makeWing(0.17, 0.08, -1, -0.02, -1.5);

  bee.traverse((o) => { if (o.isMesh && o.material !== wingMat) o.castShadow = true; });

  return { bee, body, wings };
}

/* -------------------------------------------------------------------------- */

const _desired = new THREE.Vector3();
const _acc = new THREE.Vector3();
const _look = new THREE.Vector3();
const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _qRoll = new THREE.Quaternion();
const _fwd = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);

export class BeeFlight {
  constructor(parts) {
    Object.assign(this, parts);
    this.pos = new THREE.Vector3(-8, 3, 2);   // starts off-screen left
    this.vel = new THREE.Vector3();
    this.target = new THREE.Vector3(0, 2, 1);
    this.stiffness = 9;                        // spring k
    this.damping = 4.2;
    this.facing = null;                        // optional Vector3 to face when slow
    this.flap = 1;
    this.prevVel = new THREE.Vector3();
  }

  update(dt, t) {
    dt = Math.min(dt, 1 / 30);

    // spring toward target + organic jitter
    _desired.copy(this.target);
    _desired.x += Math.sin(t * 1.7) * 0.06 + Math.sin(t * 4.3) * 0.02;
    _desired.y += Math.sin(t * 2.3) * 0.05 + Math.cos(t * 5.1) * 0.015;
    _desired.z += Math.cos(t * 1.3) * 0.05;

    _acc.subVectors(_desired, this.pos).multiplyScalar(this.stiffness).addScaledVector(this.vel, -this.damping);
    this.vel.addScaledVector(_acc, dt);
    this.pos.addScaledVector(this.vel, dt);
    this.bee.position.copy(this.pos);

    // orientation: face travel direction when moving, else face `facing`
    const speed = this.vel.length();
    if (speed > 0.25) _fwd.copy(this.vel).normalize();
    else if (this.facing) _fwd.subVectors(this.facing, this.pos).normalize();
    else _fwd.set(Math.sin(t * 0.6) * 0.5, 0, 1).normalize();
    _fwd.y *= 0.5; _fwd.normalize();

    _look.copy(this.pos).add(_fwd);
    _m.lookAt(_look, this.pos, _up);            // object +Z → direction
    _q.setFromRotationMatrix(_m);

    // bank into turns (lateral acceleration)
    const lateral = (this.vel.x - this.prevVel.x) / Math.max(dt, 1e-3);
    _qRoll.setFromAxisAngle(_fwd.set(0, 0, 1), THREE.MathUtils.clamp(-lateral * 0.02, -0.6, 0.6));
    _q.multiply(_qRoll);
    this.bee.quaternion.slerp(_q, 1 - Math.exp(-6 * dt));
    this.prevVel.copy(this.vel);

    // body bob + wing flap
    this.body.position.y = Math.sin(t * 9) * 0.008;
    const f = this.flap;
    for (const w of this.wings) {
      const a = Math.sin(t * 62 + w.phase * 6) * 0.85 * f + 0.25;
      w.pivot.rotation.z = a * w.sx;   // mirrored pivots flap in the opposite sense
    }
  }
}
