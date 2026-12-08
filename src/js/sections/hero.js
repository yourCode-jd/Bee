import * as THREE from 'three';
import { gsap, ScrollTrigger } from '../core/scroll.js';
import { createStage } from '../three/stage.js';

/**
 * 01 · HERO — "The Honey Shelf"
 * Reference mapping (garment rail → honey shelf):
 *   side-on garments on a rail   → jars standing label-sideways on an oak shelf
 *   hover: garment turns forward → jar turns its label to camera, neighbours make room
 *   click: focus + ghosted rail  → jar floats forward, others fade to glass ghosts,
 *                                  prev / next / close controls
 *   bottom marquee band          → brand ticker
 * Plus: a 3D bee that patrols the shelf, attends the hovered jar and leads the scroll.
 */
export async function initHero({ products, lenis, onProgress, onScrollReady }) {
  const root = document.querySelector('[data-hero-pin]');
  const canvas = root.querySelector('[data-hero-canvas]');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const stage = await createStage(canvas, products, { onProgress });
  const { jars, hits, camRig, shelfRoot, flight, headline, view, camera } = stage;
  const N = jars.length;

  const $ = (s) => root.querySelector(s);
  const ui = {
    caption: $('[data-caption]'),
    capName: $('[data-caption-name]'),
    capNote: $('[data-caption-note]'),
    capCta: $('[data-caption-cta]'),
    focus: $('[data-focus]'),
    fIndex: $('[data-focus-index]'),
    fTotal: $('[data-focus-total]'),
    fName: $('[data-focus-name]'),
    fNote: $('[data-focus-note]'),
    fOrigin: $('[data-focus-origin]'),
    fWeight: $('[data-focus-weight]'),
    fPrice: $('[data-focus-price]'),
    fades: root.querySelectorAll('[data-hero-fade]'),
    ticker: $('[data-ticker]'),
    track: $('[data-ticker-track]'),
    srList: $('[data-sr-list]'),
  };
  ui.fTotal.textContent = String(N).padStart(2, '0');

  const state = { mode: 'intro', hover: -1, focus: -1, pan: 0, scroll: 0, dragging: false };

  /* ------------------------------------------------------------------ */
  /* Layout                                                              */
  /* ------------------------------------------------------------------ */
  const T = { dur: reduce ? 0.01 : 0.95, ease: 'expo.out' };

  function layoutShelf() {
    const h = state.hover;
    jars.forEach((j, i) => {
      let x = j.slotX, z = 0, y = 0, s = 1, rot = j.restRot;
      if (h >= 0) {
        if (i === h) { rot = 0; z = 0.42; y = 0.03; s = 1.12; }
        else {
          const d = i - h;
          x += Math.sign(d) * 0.3 / Math.sqrt(Math.abs(d));
        }
      }
      gsap.to(j.group.position, { x, y, z, duration: T.dur, ease: T.ease, overwrite: 'auto' });
      gsap.to(j.group.scale, { x: s, y: s, z: s, duration: T.dur, ease: T.ease, overwrite: 'auto' });
      gsap.to(j.pivot.rotation, { y: rot, duration: T.dur * 1.2, ease: T.ease, overwrite: 'auto' });
    });
  }

  function setHover(i) {
    if (i === state.hover) return;
    state.hover = i;
    layoutShelf();
    const p = products[i];
    swapCaption(p ? p.name : 'Eight honeys, one hive', p ? p.note : (view.portrait ? 'Swipe the shelf' : 'Hover a jar to turn it'));
  }

  function swapCaption(name, note) {
    const els = [ui.capName, ui.capNote];
    gsap.timeline({ overwrite: true })
      .to(els, { opacity: 0, y: -6, duration: 0.18, ease: 'power2.in' })
      .add(() => { ui.capName.textContent = name; ui.capNote.textContent = note; })
      .fromTo(els, { y: 8 }, { opacity: 1, y: 0, duration: 0.5, ease: 'expo.out', stagger: 0.05 });
  }

  function placeCaption() {
    const p = stage.project(new THREE.Vector3(0, -0.15, 0.62));
    const y = Math.min(p.y + 18, view.h - 190);
    ui.caption.style.setProperty('--caption-y', `${y}px`);
  }

  /* ------------------------------------------------------------------ */
  /* Focus mode                                                          */
  /* ------------------------------------------------------------------ */
  let sway;
  // Fit the focused jar between the nav and the info block, whatever the viewport.
  const focusPose = (j = jars[state.focus]) => {
    const z = view.portrait ? 1.6 : 1.9;
    const [top, bottom] = view.portrait ? [0.5, -0.12] : [0.6, -0.14];
    const a = stage.unprojectToZ(0, top, z);
    const b = stage.unprojectToZ(0, bottom, z);
    const s = (a.y - b.y) / j.height;
    return { x: -shelfRoot.position.x, y: b.y - shelfRoot.position.y, z, s };
  };

  function fadeJar(j, f, dur = 0.8) {
    gsap.to(j, { fade: f, duration: dur, ease: 'power2.out', overwrite: 'auto', onUpdate: () => j.setFade(j.fade) });
  }

  function openFocus(i) {
    if (state.mode === 'intro' || (state.mode === 'shelf' && state.scroll > 0.05)) return;
    const first = state.mode !== 'focus';
    const prev = state.focus;
    const dir = prev < 0 ? 1 : Math.sign(i - prev) || 1;
    state.mode = 'focus';
    state.focus = i;
    state.hover = -1;
    lenis.stop();

    // shelf + headline recede
    if (first) {
      stage.shelfMat.transparent = true; stage.shelfMat.needsUpdate = true;
      gsap.to([stage.shelfMat, stage.brass], { opacity: 0.18, duration: 0.8 });
      gsap.to(headline.words, { reveal: 0, duration: 0.9, ease: 'expo.inOut', stagger: 0.06, onUpdate: headline.apply });
      gsap.to(ui.caption, { autoAlpha: 0, y: 12, duration: 0.4 });
      gsap.to(ui.fades, { autoAlpha: 0, duration: 0.4 });
    }

    jars.forEach((j, k) => {
      if (k === i) return;
      fadeJar(j, 0.1);
      gsap.to(j.group.position, { x: j.slotX, y: 0, z: 0, duration: T.dur, ease: T.ease, overwrite: 'auto' });
      gsap.to(j.group.scale, { x: 1, y: 1, z: 1, duration: T.dur, ease: T.ease, overwrite: 'auto' });
      gsap.to(j.pivot.rotation, { y: j.restRot, duration: T.dur, ease: T.ease, overwrite: 'auto' });
    });

    const j = jars[i];
    const p = focusPose();
    fadeJar(j, 1, 0.5);
    sway?.kill();
    gsap.to(j.group.position, { x: p.x, y: p.y, z: p.z, duration: reduce ? 0.01 : 1.2, ease: 'expo.inOut', overwrite: 'auto' });
    gsap.to(j.group.scale, { x: p.s, y: p.s, z: p.s, duration: reduce ? 0.01 : 1.2, ease: 'expo.inOut', overwrite: 'auto' });
    gsap.fromTo(j.pivot.rotation, { y: j.pivot.rotation.y }, {
      y: -dir * Math.PI * 2 * (first ? 0 : 1) + 0, duration: reduce ? 0.01 : 1.4, ease: 'expo.inOut', overwrite: 'auto',
      onComplete: () => {
        j.pivot.rotation.y = 0;
        if (!reduce) sway = gsap.fromTo(j.pivot.rotation, { y: 0 }, { y: 0.32, duration: 2.6, ease: 'sine.inOut', yoyo: true, repeat: -1, repeatDelay: 0.1 });
      },
    });

    // UI
    const pr = products[i];
    ui.focus.classList.add('is-open');
    ui.focus.setAttribute('aria-hidden', 'false');
    const swap = () => {
      ui.fIndex.textContent = String(i + 1).padStart(2, '0');
      ui.fName.textContent = pr.name;
      ui.fNote.textContent = pr.note;
      ui.fOrigin.textContent = pr.origin;
      ui.fWeight.textContent = pr.weight;
      ui.fPrice.textContent = pr.price;
    };
    const info = ui.focus.querySelectorAll('.focus__index, .focus__note, .focus__meta, .focus__buy');
    if (first) {
      swap();
      gsap.fromTo(ui.focus.querySelectorAll('.focus__close, .focus__nav, .focus__hint'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.6, delay: 0.5, stagger: 0.06 });
      gsap.fromTo(ui.fName, { yPercent: 110 }, { yPercent: 0, duration: 1, ease: 'expo.out', delay: 0.6 });
      gsap.fromTo(info, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.8, ease: 'expo.out', delay: 0.7, stagger: 0.05 });
    } else {
      gsap.timeline()
        .to(ui.fName, { yPercent: -110 * dir, duration: 0.35, ease: 'power3.in' })
        .to(info, { autoAlpha: 0, duration: 0.25 }, 0)
        .add(swap)
        .fromTo(ui.fName, { yPercent: 110 * dir }, { yPercent: 0, duration: 0.9, ease: 'expo.out' })
        .to(info, { autoAlpha: 1, duration: 0.6, stagger: 0.04 }, '<0.1');
    }
  }

  function closeFocus() {
    if (state.mode !== 'focus') return;
    sway?.kill();
    state.mode = 'shelf';
    state.focus = -1;
    jars.forEach((j) => fadeJar(j, 1));
    gsap.to([stage.shelfMat, stage.brass], {
      opacity: 1, duration: 0.8,
      onComplete: () => { stage.shelfMat.transparent = false; stage.shelfMat.needsUpdate = true; },
    });
    gsap.to(headline.words, { reveal: 1, duration: 1.4, ease: 'expo.out', stagger: 0.1, delay: 0.3, onUpdate: headline.apply });
    gsap.to(ui.focus.children, {
      autoAlpha: 0, duration: 0.35,
      onComplete: () => {
        ui.focus.classList.remove('is-open');
        ui.focus.setAttribute('aria-hidden', 'true');
        gsap.set(ui.focus.children, { clearProps: 'opacity,visibility' });
      },
    });
    gsap.to(ui.caption, { autoAlpha: 1, y: 0, duration: 0.6, delay: 0.4 });
    gsap.to(ui.fades, { autoAlpha: 1, duration: 0.6, delay: 0.4 });
    state.hover = -1;
    if (view.portrait) snapPan(state.pan, true);
    else { layoutShelf(); swapCaption('Eight honeys, one hive', 'Hover a jar to turn it'); }
    lenis.start();
  }

  const step = (d) => openFocus((state.focus + d + N) % N);
  $('[data-focus-close]').addEventListener('click', closeFocus);
  $('[data-focus-prev]').addEventListener('click', () => step(-1));
  $('[data-focus-next]').addEventListener('click', () => step(1));
  ui.capCta.addEventListener('click', () => openFocus(state.hover >= 0 ? state.hover : 0));
  window.addEventListener('keydown', (e) => {
    if (state.mode !== 'focus') return;
    if (e.key === 'Escape') closeFocus();
    if (e.key === 'ArrowRight') step(1);
    if (e.key === 'ArrowLeft') step(-1);
  });

  // accessible list
  products.forEach((p, i) => {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.textContent = `View ${p.name} — ${p.note}`;
    b.addEventListener('click', () => openFocus(i));
    li.append(b); ui.srList.append(li);
  });

  /* ------------------------------------------------------------------ */
  /* Pointer: hover / tap / swipe-pan / drag-rotate                      */
  /* ------------------------------------------------------------------ */
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let clearTimer;
  const pick = (e) => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(hits, false)[0];
    return hit ? hit.object.userData.jar.userData.product : null;
  };
  const indexOf = (p) => (p ? products.indexOf(p) : -1);

  function snapPan(target, setH = true) {
    const nearest = jars.reduce((a, j) => (Math.abs(j.slotX - target) < Math.abs(a.slotX - target) ? j : a));
    state.pan = THREE.MathUtils.clamp(nearest.slotX, -view.panMax, view.panMax);
    gsap.to(shelfRoot.position, { x: -state.pan, duration: 0.9, ease: 'expo.out', overwrite: 'auto', onUpdate: placeCaption });
    if (setH) setHover(nearest.index);
  }

  let down = null;
  canvas.addEventListener('pointerdown', (e) => {
    down = { x: e.clientX, y: e.clientY, pan: state.pan, rot: 0, moved: false, type: e.pointerType };
    if (state.mode === 'focus') {
      const j = jars[state.focus];
      sway?.kill();
      gsap.killTweensOf(j.pivot.rotation);
      down.rot = j.pivot.rotation.y;
      canvas.classList.add('is-grabbing');
      canvas.setPointerCapture(e.pointerId);
    }
  });
  canvas.addEventListener('pointermove', (e) => {
    if (down) {
      const dx = e.clientX - down.x, dy = e.clientY - down.y;
      if (!down.moved && Math.hypot(dx, dy) > 8) down.moved = true;
      if (state.mode === 'focus') {
        jars[state.focus].pivot.rotation.y = down.rot + dx * 0.012;
        return;
      }
      if (view.portrait && state.mode === 'shelf' && down.moved && Math.abs(dx) > Math.abs(dy)) {
        const perPx = view.visibleW / view.w;
        state.pan = THREE.MathUtils.clamp(down.pan - dx * perPx, -view.panMax - 0.3, view.panMax + 0.3);
        shelfRoot.position.x = -state.pan;
        placeCaption();
      }
      return;
    }
    if (e.pointerType !== 'mouse' || state.mode !== 'shelf' || state.scroll > 0.02) return;
    const i = indexOf(pick(e));
    canvas.classList.toggle('is-pointer', i >= 0);
    clearTimeout(clearTimer);
    if (i >= 0) setHover(i);
    else clearTimer = setTimeout(() => setHover(-1), 220);
  });
  const end = (e) => {
    if (!down) return;
    const wasMoved = down.moved;
    canvas.classList.remove('is-grabbing');
    if (state.mode === 'focus') {
      if (!wasMoved) {
        const i = indexOf(pick(e));
        if (i >= 0 && i !== state.focus) openFocus(i);
      } else {
        // settle back to a readable angle
        const j = jars[state.focus];
        const r = j.pivot.rotation.y, target = Math.round(r / (Math.PI * 2)) * Math.PI * 2;
        gsap.to(j.pivot.rotation, { y: target, duration: 1.2, ease: 'expo.out' });
      }
    } else if (state.mode === 'shelf') {
      if (view.portrait && wasMoved) snapPan(state.pan);
      else if (!wasMoved) {
        const i = indexOf(pick(e));
        if (i >= 0) openFocus(i);
      }
    }
    down = null;
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', () => { down = null; canvas.classList.remove('is-grabbing'); });
  canvas.addEventListener('pointerleave', () => { if (!down) canvas.classList.remove('is-pointer'); });

  /* ------------------------------------------------------------------ */
  /* Bee behaviour                                                       */
  /* ------------------------------------------------------------------ */
  const tmp = new THREE.Vector3();
  const exitPoint = new THREE.Vector3(1.5, -2.6, 4);
  stage.onTick((dt, t) => {
    const tgt = flight.target;
    flight.facing = null;
    if (state.mode === 'intro') return;           // intro tweens drive the target
    if (state.mode === 'focus' && state.focus >= 0) {
      const j = jars[state.focus];
      j.group.getWorldPosition(tmp);
      const s = j.group.scale.x;
      const a = t * 0.7;
      tgt.set(tmp.x + Math.cos(a) * 0.75 * s, tmp.y + j.height * s + 0.15 + Math.sin(t * 1.3) * 0.08, tmp.z + Math.sin(a) * 0.5 + 0.3);
      flight.facing = camera.position;
    } else if (state.hover >= 0) {
      const j = jars[state.hover];
      j.group.getWorldPosition(tmp);
      tgt.set(tmp.x + 0.42 + Math.sin(t * 0.9) * 0.12, tmp.y + j.height * 1.12 + 0.28, tmp.z + 0.55);
      flight.facing = camera.position;
    } else {
      const spanX = Math.min(view.visibleW * 0.36, 4.2);
      tgt.set(
        Math.sin(t * 0.23) * spanX + Math.sin(t * 0.61) * 0.4,
        1.85 + Math.sin(t * 0.47) * 0.35,
        0.8 + Math.sin(t * 0.31) * 0.6,
      );
    }
    // scroll: bee leads the way down to the next section
    if (state.scroll > 0) tgt.lerp(exitPoint, THREE.MathUtils.smoothstep(state.scroll, 0.25, 0.95));
  });

  /* ------------------------------------------------------------------ */
  /* Ticker (velocity-reactive marquee)                                  */
  /* ------------------------------------------------------------------ */
  ui.track.innerHTML += ui.track.innerHTML;
  const marquee = gsap.to(ui.track, { xPercent: -50, duration: 38, ease: 'none', repeat: -1 });
  lenis.on('scroll', ({ velocity }) => {
    gsap.to(marquee, { timeScale: 1 + Math.min(Math.abs(velocity) * 0.25, 5), duration: 0.3, overwrite: true });
    gsap.to(marquee, { timeScale: 1, duration: 1.2, delay: 0.3 });
  });

  /* ------------------------------------------------------------------ */
  /* Resize                                                              */
  /* ------------------------------------------------------------------ */
  function onResize() {
    stage.resize();
    if (!view.portrait) { state.pan = 0; shelfRoot.position.x = 0; }
    if (state.mode === 'focus') {
      const p = focusPose(), j = jars[state.focus];
      j.group.position.set(p.x, p.y, p.z); j.group.scale.setScalar(p.s);
    }
    placeCaption();
  }
  onResize();
  let rz;
  window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { onResize(); ScrollTrigger.refresh(); }, 120); });

  gsap.ticker.add(stage.render);

  /* ------------------------------------------------------------------ */
  /* Intro                                                               */
  /* ------------------------------------------------------------------ */
  function intro() {
    const tl = gsap.timeline({
      defaults: { ease: 'expo.out' },
      onComplete: () => {
        state.mode = 'shelf';
        document.documentElement.classList.add('is-ready');
        lenis.start();
        if (view.portrait) snapPan(0);
        setupScroll();
      },
    });
    const d = reduce ? 0.01 : 1;

    // initial states
    stage.shelf.scale.x = 0.001;
    jars.forEach((j) => {
      j.group.position.y = 2.4;
      j.pivot.rotation.y = j.restRot + Math.PI * 1.5;
      j.setFade(0);
    });
    headline.words.forEach((w) => { w.reveal = 0; }); headline.apply();
    gsap.set('[data-nav] > *', { autoAlpha: 0, y: -16 });
    gsap.set([ui.caption, ...ui.fades], { autoAlpha: 0, y: 16 });
    gsap.set(ui.ticker, { yPercent: 100 });
    flight.pos.set(-view.visibleW * 0.8, 3.2, 2.5);
    flight.target.copy(flight.pos);

    tl.to(stage.shelf.scale, { x: 1, duration: 1.6 * d, ease: 'expo.inOut' }, 0)
      .to(headline.words, { reveal: 1, duration: 1.8 * d, stagger: 0.14, onUpdate: headline.apply }, 0.35 * d)
      .add('jars', 0.7 * d);
    const order = [...jars].sort((a, b) => Math.abs(a.slotX) - Math.abs(b.slotX));
    order.forEach((j, k) => {
      const at = `jars+=${k * 0.07 * d}`;
      tl.to(j.group.position, { y: 0, duration: 1.3 * d, ease: 'expo.out' }, at)
        .to(j.pivot.rotation, { y: j.restRot, duration: 1.8 * d, ease: 'expo.out' }, at)
        .to(j, { fade: 1, duration: 0.6 * d, ease: 'power1.out', onUpdate: () => j.setFade(j.fade) }, at);
    });
    tl.to(flight.target, { x: 0.6, y: 1.9, z: 1.2, duration: 1.6 * d, ease: 'power2.inOut' }, 1.0 * d)
      .to('[data-nav] > *', { autoAlpha: 1, y: 0, duration: 1 * d, stagger: 0.08 }, 1.1 * d)
      .to([ui.caption, ...ui.fades], { autoAlpha: 1, y: 0, duration: 1 * d, stagger: 0.06 }, 1.3 * d)
      .to(ui.ticker, { yPercent: 0, duration: 1 * d }, 1.4 * d);
    return tl;
  }

  /* ------------------------------------------------------------------ */
  /* Scroll-out (pinned, scrubbed)                                       */
  /* ------------------------------------------------------------------ */
  function setupScroll() {
    const spinTargets = jars.map((j) => j.group.rotation);
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: root,
        start: 'top top',
        end: '+=110%',
        pin: true,
        scrub: reduce ? true : 1,
        onUpdate: (self) => {
          state.scroll = self.progress;
          if (self.progress > 0.02 && state.hover >= 0 && !view.portrait) setHover(-1);
        },
      },
    });
    tl.to(camRig, { y: 2.1, lookY: 1.4, zoom: 0.12, ease: 'power1.inOut', duration: 1 }, 0)
      .to(shelfRoot.position, { y: 0.5, ease: 'power1.in', duration: 1 }, 0)
      .to(headline.words, { lift: 0.85, stagger: 0.1, duration: 0.85, ease: 'power2.inOut', onUpdate: headline.apply }, 0);
    if (!reduce) tl.to(spinTargets, { y: Math.PI * 2, stagger: 0.04, duration: 0.7, ease: 'power2.inOut' }, 0.05);
    tl.to([ui.caption, ...ui.fades], { autoAlpha: 0, y: -24, stagger: 0.03, duration: 0.25 }, 0)
      .to('.nav__sub', { autoAlpha: 0, duration: 0.2 }, 0);

    // only render while the hero is on screen
    ScrollTrigger.create({
      trigger: root.parentElement,
      start: 'top bottom',
      end: 'bottom top',
      onToggle: (self) => stage.setRunning(self.isActive),
    });

    // later sections create their triggers after the hero pin, in page order
    onScrollReady?.();
    ScrollTrigger.refresh();
  }

  if (import.meta.env.DEV) window.__melora = { state, stage, setHover, openFocus, closeFocus };
  return { intro, stage };
}
