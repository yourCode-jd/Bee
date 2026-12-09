import * as THREE from 'three';
import { SplitText } from 'gsap/SplitText';
import { gsap, ScrollTrigger } from '../core/scroll.js';
import { createBeeStage } from '../three/beeStage.js';

gsap.registerPlugin(SplitText);

/**
 * 01 · HERO — "The Honey Shelf"
 *   A clean oak shelf of real product photos under a dark-ink headline.
 *   hover  → the jar lifts off the plank, the others step back, the bee comes to look
 *   click  → focus mode: the jar flies up to full size beside its details (prev / next / close)
 *   scroll → pinned: the headline lifts away, the jars float up one by one, the bee leads on
 *   bottom → brand ticker that speeds up with scroll velocity
 */
export async function initHero({ products, lenis, onProgress, onScrollReady }) {
  const root = document.querySelector('[data-hero-pin]');
  const $ = (s) => root.querySelector(s);
  const $$ = (s) => [...root.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canHover = matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ---- jars: DOM + product data ---- */
  const jars = $$('[data-jar]').map((el, index) => {
    const product = products.find((p) => p.id === el.dataset.jar);
    return {
      el, index, product,
      body: el.querySelector('[data-jar-body]'),     // intro + scroll move this
      pic: el.querySelector('picture'),              // hover moves this
      img: el.querySelector('.jar__img'),
      shadow: el.querySelector('[data-jar-shadow]'),
      name: el.querySelector('[data-jar-name]'),
    };
  });
  const N = jars.length;
  jars.forEach((j) => j.el.setAttribute('aria-label', `${j.product.name}, ${j.product.price} — view details`));

  // the photos are the only thing worth waiting for
  let loaded = 0;
  await Promise.all(jars.map((j) => j.img.decode().catch(() => {}).then(() => onProgress?.(++loaded / N))));

  const stage = createBeeStage($('[data-hero-canvas]'));
  const { flight, toWorld } = stage;
  await stage.compile();

  const ui = {
    head: $('.hero__head'),
    shelf: $('[data-shelf]'),
    intro: $$('[data-hero-intro]'),
    title: $('[data-hero-title]'),
    planks: $$('[data-plank]'),
    focus: $('[data-focus]'),
    fGlow: $('[data-focus-glow]'),
    fStage: $('[data-focus-stage]'),
    fImg: $('[data-focus-img]'),
    fIndex: $('[data-focus-index]'),
    fName: $('[data-focus-name]'),
    fNote: $('[data-focus-note]'),
    fOrigin: $('[data-focus-origin]'),
    fWeight: $('[data-focus-weight]'),
    fPrice: $('[data-focus-price]'),
    fInfo: $$('.focus__index, .focus__note, .focus__meta, .focus__buy'),
    fChrome: $$('.focus__controls, .focus__close'),
    ticker: $('[data-ticker]'),
    track: $('[data-ticker-track]'),
  };
  $('[data-focus-total]').textContent = String(N).padStart(2, '0');

  const split = new SplitText(ui.title, { type: 'words', mask: 'words', wordsClass: 'hw' });
  const state = { mode: 'intro', hover: -1, focus: -1, scroll: 0 };

  /* ------------------------------------------------------------------ */
  /* Hover: lift one jar, let the others step back                       */
  /* ------------------------------------------------------------------ */
  const D = reduce ? 0.01 : 1;
  function setHover(i) {
    if (i === state.hover) return;
    state.hover = i;
    jars.forEach((j, k) => {
      const on = k === i, dim = i >= 0 && !on;
      gsap.to(j.pic, {
        y: on ? -18 : 0, rotation: on ? -2.5 : 0, scale: on ? 1.05 : 1, opacity: dim ? 0.55 : 1,
        duration: 0.8 * D, ease: on ? 'back.out(2)' : 'expo.out', overwrite: 'auto',
      });
      gsap.to(j.shadow, { scaleX: on ? 0.72 : 1, opacity: on ? 0.45 : 1, duration: 0.8 * D, ease: 'expo.out', overwrite: 'auto' });
      j.el.classList.toggle('is-hover', on);
      j.el.classList.toggle('is-dim', dim);
    });
  }
  const hoverable = () => canHover && state.mode === 'shelf' && state.scroll < 0.02;
  jars.forEach((j) => {
    j.el.addEventListener('pointerenter', () => { if (hoverable()) setHover(j.index); });
    j.el.addEventListener('pointerleave', () => { if (state.hover === j.index) setHover(-1); });
    j.el.addEventListener('focus', () => { if (state.mode === 'shelf' && j.el.matches(':focus-visible')) setHover(j.index); });
    j.el.addEventListener('blur', () => { if (state.hover === j.index && state.mode === 'shelf') setHover(-1); });
    j.el.addEventListener('click', () => openFocus(j.index));
  });

  /* ------------------------------------------------------------------ */
  /* Focus mode                                                          */
  /* ------------------------------------------------------------------ */
  let sway;
  // FLIP: where the focus image would sit if it were laid over `rect`
  function flipFrom(rect) {
    const to = ui.fImg.getBoundingClientRect();
    const s = rect.height / to.height;
    return {
      x: rect.left + rect.width / 2 - (to.left + to.width / 2),
      y: rect.top + rect.height / 2 - (to.top + to.height / 2),
      scale: s,
    };
  }
  const startSway = () => {
    sway?.kill();
    if (!reduce) sway = gsap.fromTo(ui.fImg, { rotation: -1.2 }, { rotation: 1.2, duration: 3.2, ease: 'sine.inOut', yoyo: true, repeat: -1 });
  };
  function fillInfo(p, i) {
    ui.fIndex.textContent = String(i + 1).padStart(2, '0');
    ui.fName.textContent = p.name;
    ui.fNote.textContent = p.note;
    ui.fOrigin.textContent = p.origin;
    ui.fWeight.textContent = p.weight;
    ui.fPrice.textContent = p.price;
  }
  const setImg = (j) => {
    ui.fImg.width = j.img.naturalWidth || j.img.width;     // gives the image its aspect before it decodes
    ui.fImg.height = j.img.naturalHeight || j.img.height;
    ui.fImg.src = j.img.currentSrc || j.img.src;
    ui.fImg.alt = j.img.alt;
  };

  function openFocus(i) {
    if (state.mode === 'intro' || state.scroll > 0.05) return;
    const first = state.mode !== 'focus';
    const prev = state.focus;
    const dir = prev < 0 ? 1 : (i > prev ? 1 : -1);
    const j = jars[i];
    state.mode = 'focus';
    state.focus = i;
    lenis.stop();

    if (first) {
      setHover(-1);
      const from = j.img.getBoundingClientRect();
      setImg(j);
      fillInfo(j.product, i);
      ui.focus.classList.add('is-open');
      ui.focus.setAttribute('aria-hidden', 'false');
      document.documentElement.classList.add('is-focus');
      gsap.set(j.body, { autoAlpha: 0 });                // the photo "leaves" the shelf
      gsap.timeline({ defaults: { ease: 'expo.inOut' } })
        .fromTo(ui.focus, { '--focus-bg': 0 }, { '--focus-bg': 1, duration: 0.7 * D, ease: 'power2.out' }, 0)
        .to([ui.head, ...jars.map((k) => k.el), ...ui.planks], { autoAlpha: 0, y: -10, duration: 0.5 * D, stagger: 0.02, ease: 'power2.in' }, 0)
        .fromTo(ui.fGlow, { scale: 0.4, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 1.2 * D, ease: 'expo.out' }, 0.2 * D)
        .fromTo(ui.fImg, { ...flipFrom(from), rotation: 0 }, { x: 0, y: 0, scale: 1, rotation: 0, duration: 1.15 * D, onComplete: startSway }, 0)
        .fromTo(ui.fName, { yPercent: 110 }, { yPercent: 0, duration: 1 * D, ease: 'expo.out' }, 0.55 * D)
        .fromTo(ui.fInfo, { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.8 * D, ease: 'expo.out', stagger: 0.06 }, 0.65 * D)
        .fromTo(ui.fChrome, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.6 * D, stagger: 0.08, ease: 'power2.out' }, 0.7 * D);
      $('[data-focus-close]').focus({ preventScroll: true });
    } else {
      // prev / next: the jar slides out, the next one slides in from the other side
      sway?.kill();
      gsap.timeline({ defaults: { overwrite: 'auto' } })
        .to(ui.fImg, { xPercent: -60 * dir, rotation: -8 * dir, autoAlpha: 0, duration: 0.4 * D, ease: 'power3.in' })
        .to(ui.fName, { yPercent: -110 * dir, duration: 0.35 * D, ease: 'power3.in' }, 0)
        .to(ui.fInfo, { autoAlpha: 0, duration: 0.25 * D }, 0)
        .add(() => { setImg(j); fillInfo(j.product, i); })
        .fromTo(ui.fImg, { xPercent: 60 * dir, rotation: 8 * dir, autoAlpha: 0 }, { xPercent: 0, rotation: 0, autoAlpha: 1, duration: 0.9 * D, ease: 'expo.out', onComplete: startSway })
        .fromTo(ui.fName, { yPercent: 110 * dir }, { yPercent: 0, duration: 0.9 * D, ease: 'expo.out' }, '<')
        .to(ui.fInfo, { autoAlpha: 1, duration: 0.6 * D, stagger: 0.04 }, '<0.1');
      jars.forEach((k) => gsap.set(k.body, { autoAlpha: k.index === i ? 0 : 1 }));
    }
  }

  function closeFocus() {
    if (state.mode !== 'focus') return;
    const j = jars[state.focus];
    sway?.kill();
    state.mode = 'closing';
    // jars must be laid out (but invisible) to measure where this one goes back to
    gsap.set([ui.head, ...jars.map((k) => k.el), ...ui.planks], { y: 0 });
    gsap.set(ui.fImg, { rotation: 0 });
    const to = flipFrom(j.img.getBoundingClientRect());
    gsap.timeline({
      defaults: { ease: 'expo.inOut' },
      onComplete: () => {
        gsap.set(j.body, { autoAlpha: 1 });
        gsap.set(ui.fImg, { clearProps: 'all' });
        ui.focus.classList.remove('is-open');
        ui.focus.setAttribute('aria-hidden', 'true');
        document.documentElement.classList.remove('is-focus');
        state.mode = 'shelf';
        state.focus = -1;
        lenis.start();
        j.el.focus({ preventScroll: true });
      },
    })
      .to([...ui.fChrome, ...ui.fInfo], { autoAlpha: 0, duration: 0.3 * D, ease: 'power2.out' }, 0)
      .to(ui.fName, { yPercent: 110, duration: 0.4 * D, ease: 'power3.in' }, 0)
      .to(ui.fGlow, { scale: 0.4, autoAlpha: 0, duration: 0.8 * D }, 0)
      .to(ui.fImg, { ...to, rotation: 0, duration: 1 * D }, 0.05)
      .to(ui.focus, { '--focus-bg': 0, duration: 0.6 * D, ease: 'power2.in' }, 0.3 * D)
      .to([ui.head, ...jars.map((k) => k.el), ...ui.planks], { autoAlpha: 1, duration: 0.6 * D, stagger: 0.02, ease: 'power2.out' }, 0.45 * D);
  }

  const step = (d) => openFocus((state.focus + d + N) % N);
  $('[data-focus-close]').addEventListener('click', closeFocus);
  $('[data-focus-prev]').addEventListener('click', () => step(-1));
  $('[data-focus-next]').addEventListener('click', () => step(1));
  window.addEventListener('keydown', (e) => {
    if (state.mode !== 'focus') return;
    if (e.key === 'Escape') closeFocus();
    if (e.key === 'ArrowRight') step(1);
    if (e.key === 'ArrowLeft') step(-1);
  });
  // swipe between jars on touch screens
  let sx = null;
  ui.focus.addEventListener('pointerdown', (e) => { sx = e.pointerType === 'mouse' ? null : e.clientX; });
  ui.focus.addEventListener('pointerup', (e) => {
    if (sx === null || state.mode !== 'focus') return;
    const dx = e.clientX - sx; sx = null;
    if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
  });

  /* ------------------------------------------------------------------ */
  /* Bee behaviour (screen-space targets → world)                         */
  /* ------------------------------------------------------------------ */
  const tmp = new THREE.Vector3();
  const camPos = stage.camera.position;
  const rel = (r) => { const c = root.getBoundingClientRect(); return { x: r.left - c.left, y: r.top - c.top, w: r.width, h: r.height }; };
  // the bee hovers over a jar's lid, just off to one side
  const aboveLid = (el, side = 1, t = 0) => {
    const r = rel(el.getBoundingClientRect());
    return toWorld(r.x + r.w * (0.5 + 0.42 * side) + Math.sin(t * 0.9) * 10, r.y - 26 + Math.sin(t * 1.4) * 6, 0.8, tmp);
  };

  stage.onTick((dt, t) => {
    const tgt = flight.target;
    flight.facing = null;
    if (state.mode === 'intro') return;           // intro tweens drive the target
    if (state.mode === 'focus' || state.mode === 'closing') {
      const r = rel(ui.fImg.getBoundingClientRect());
      const a = t * 0.8;
      toWorld(r.x + r.w * (0.5 + Math.cos(a) * 0.62), r.y + r.h * 0.12 + Math.sin(t * 1.3) * 12, 0.8 + Math.sin(a) * 0.6, tgt);
      flight.facing = camPos;
    } else if (state.hover >= 0) {
      tgt.copy(aboveLid(jars[state.hover].body, 1, t));
      flight.facing = camPos;
    } else {
      // idle: a lazy figure-of-eight over the shelf, below the headline
      const s = rel(ui.shelf.getBoundingClientRect());
      const cx = s.x + s.w / 2, cy = s.y + s.h * 0.2;
      toWorld(cx + Math.sin(t * 0.23) * s.w * 0.42 + Math.sin(t * 0.61) * 30, cy + Math.sin(t * 0.47) * 28, 0.8 + Math.sin(t * 0.31) * 0.5, tgt);
    }
    // scroll: the bee drops down ahead of the page, toward the hive
    if (state.scroll > 0) {
      const exit = toWorld(stage.view.w * 0.62, stage.view.h * 1.25, 1.5);
      tgt.lerp(exit, THREE.MathUtils.smoothstep(state.scroll, 0.2, 0.9));
    }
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
  /* Resize + render                                                     */
  /* ------------------------------------------------------------------ */
  let rz;
  window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { stage.resize(); ScrollTrigger.refresh(); }, 120); });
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
        setupScroll();
      },
    });

    // initial states
    gsap.set('[data-nav] > *', { autoAlpha: 0, y: -16 });
    gsap.set(split.words, { yPercent: 110 });
    gsap.set(ui.intro, { autoAlpha: 0, y: 14 });
    gsap.set(ui.planks, { scaleX: 0 });
    jars.forEach((j, k) => {
      gsap.set(j.body, { y: -90, rotation: (k % 2 ? 1 : -1) * 7, autoAlpha: 0 });
      gsap.set(j.shadow, { scaleX: 0.2, opacity: 0 });
      gsap.set(j.name, { autoAlpha: 0, y: 8 });
    });
    gsap.set(ui.ticker, { yPercent: 100 });
    flight.pos.copy(toWorld(-80, stage.view.h * 0.2, 1.5));
    flight.target.copy(flight.pos);

    tl.to(ui.intro[0], { autoAlpha: 1, y: 0, duration: 1 * D }, 0.1 * D)
      .to(split.words, { yPercent: 0, duration: 1.4 * D, stagger: 0.12 }, 0.2 * D)
      .to(ui.intro[1], { autoAlpha: 1, y: 0, duration: 1 * D }, 0.6 * D)
      .to(ui.planks, { scaleX: 1, duration: 1.3 * D, ease: 'expo.inOut' }, 0.3 * D)
      .add('jars', 0.85 * D);
    // jars settle onto the plank from the centre outwards
    const order = [...jars].sort((a, b) => Math.abs(a.index - (N - 1) / 2) - Math.abs(b.index - (N - 1) / 2) || a.index - b.index);
    order.forEach((j, k) => {
      const at = `jars+=${k * 0.09 * D}`;
      tl.to(j.body, { y: 0, rotation: 0, autoAlpha: 1, duration: 1.1 * D, ease: 'back.out(1.4)' }, at)
        .to(j.shadow, { scaleX: 1, opacity: 1, duration: 0.9 * D, ease: 'power2.out' }, `${at}+=0.25`)
        .to(j.name, { autoAlpha: 1, y: 0, duration: 0.8 * D }, `${at}+=0.4`);
    });
    const perch = rel(split.words[split.words.length - 1].parentElement.getBoundingClientRect());   // the word's mask
    tl.to(flight.target, { ...pick(toWorld(perch.x + perch.w + 60, perch.y + perch.h * 0.1, 0.8)), duration: 1.8 * D, ease: 'power2.inOut' }, 0.6 * D)
      .to('[data-nav] > *', { autoAlpha: 1, y: 0, duration: 1 * D, stagger: 0.08 }, 1.0 * D)
      .to(ui.ticker, { yPercent: 0, duration: 1 * D }, 1.3 * D);
    return tl;
  }
  const pick = (v) => ({ x: v.x, y: v.y, z: v.z });

  /* ------------------------------------------------------------------ */
  /* Scroll-out (pinned, scrubbed)                                       */
  /* ------------------------------------------------------------------ */
  function setupScroll() {
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: root,
        start: 'top top',
        end: '+=80%',
        pin: true,
        scrub: reduce ? true : 1,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          state.scroll = self.progress;
          if (self.progress > 0.02 && state.hover >= 0) setHover(-1);
        },
      },
    });
    tl.to(split.words, { yPercent: -135, stagger: 0.08, duration: 0.45, ease: 'power2.in' }, 0)
      .to(ui.intro, { autoAlpha: 0, y: -20, stagger: 0.05, duration: 0.3 }, 0)
      .to('.nav__sub', { autoAlpha: 0, duration: 0.2 }, 0);
    if (!reduce) {
      // the jars float up off the plank one after another
      jars.forEach((j, k) => {
        const at = 0.15 + k * 0.05;
        tl.to(j.body, { y: () => -window.innerHeight * 0.5, rotation: (k % 2 ? 1 : -1) * 9, duration: 0.7, ease: 'power2.in' }, at)
          .to(j.shadow, { scaleX: 0.3, opacity: 0, duration: 0.35 }, at)
          .to(j.name, { autoAlpha: 0, duration: 0.2 }, at - 0.05)
          .to(j.body, { autoAlpha: 0, duration: 0.2 }, at + 0.5);
      });
      tl.to(ui.planks, { scaleX: 0, duration: 0.35, ease: 'power2.inOut' }, 0.7);
    } else {
      tl.to(ui.shelf, { autoAlpha: 0, duration: 0.6 }, 0.2);
    }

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
