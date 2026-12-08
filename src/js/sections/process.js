import { gsap, ScrollTrigger } from '../core/scroll.js';
import { SplitText } from 'gsap/SplitText';
import { createProcessStage } from '../three/processStage.js';
import { products } from '../../data/products.js';

gsap.registerPlugin(SplitText);

/**
 * 03 · FLOWER → JAR
 * Pinned split screen. On the left, a 3D dipper drips into an open jar. On the
 * right, a horizontal track moves through Forage, Comb, Cold extraction and Jar.
 * Each drop lands as its step reaches the centre of the rail, so the jar fills
 * step by step.
 */
export function initProcess() {
  const section = document.querySelector('.process');
  if (!section) return;
  const q = (s) => section.querySelector(s);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const pin = q('[data-process-pin]');
  const rail = q('[data-rail]');
  const track = q('[data-track]');
  const steps = gsap.utils.toArray('[data-step]', track);
  const bars = gsap.utils.toArray('[data-progress] li', section);
  const gaugeFill = q('[data-gauge-fill]');
  const gaugeNum = q('[data-gauge-num]');

  const dist = () => Math.max(0, track.scrollWidth - rail.clientWidth);
  // progress at which each step is centred in the rail (set by measure on refresh)
  let marks = [0.25, 0.5, 0.75, 1];

  /* ---- horizontal scroll (created synchronously to keep trigger order) ---- */
  const scrollTween = gsap.to(track, {
    x: () => -dist(),
    ease: 'none',
    scrollTrigger: {
      trigger: pin,
      start: 'top top',
      end: () => `+=${dist() * 1.2}`,
      pin: true,
      scrub: reduce ? true : 1,
      invalidateOnRefresh: true,
      onRefresh: measure,
    },
  });

  function measure() {
    const d = dist() || 1;
    marks = steps.map((s) => gsap.utils.clamp(0, 1, (s.offsetLeft + s.offsetWidth / 2 - rail.clientWidth / 2) / d));
    marks[marks.length - 1] = Math.min(marks[marks.length - 1], 1);
  }
  measure();

  /** 0‥1 across the 4 drops, plus each step's local 0‥1 */
  function stepProgress(p) {
    const local = marks.map((m, i) => {
      const a = i === 0 ? 0 : marks[i - 1];
      return gsap.utils.clamp(0, 1, (p - a) / Math.max(m - a, 1e-4));
    });
    const done = local.findIndex((v) => v < 1);
    const i = done === -1 ? local.length - 1 : done;
    return { drip: done === -1 ? 1 : (i + local[i]) / local.length, local, active: i };
  }

  /* ---- intro reveal ---- */
  const title = new SplitText(q('.process__title'), { type: 'words', mask: 'words', wordsClass: 'sw' });
  gsap.timeline({ scrollTrigger: { trigger: section, start: 'top 65%' } })
    .from(q('.process__eyebrow'), { autoAlpha: 0, y: 16, duration: 0.8, ease: 'expo.out' })
    .from(title.words, { yPercent: 140, duration: 1.1, stagger: 0.06, ease: 'expo.out' }, 0.1)
    .from([q('.process__lede'), q('.process__hint')], { autoAlpha: 0, y: 18, duration: 0.9, stagger: 0.1, ease: 'expo.out' }, 0.4);

  /* ---- per-step reveals, tied to the horizontal tween ---- */
  steps.forEach((step) => {
    const img = step.querySelector('.step__media img');
    if (img && !reduce) {
      gsap.fromTo(img, { xPercent: -9 }, {
        xPercent: 9, ease: 'none',
        scrollTrigger: { trigger: step, containerAnimation: scrollTween, start: 'left right', end: 'right left', scrub: true },
      });
    }
    const media = step.querySelector('.step__media, .batch');
    const bits = step.querySelectorAll('.step__num, .step__title, .step__body p, .step__facts, .step__body .pill');
    gsap.timeline({
      scrollTrigger: { trigger: step, containerAnimation: scrollTween, start: 'left 80%', toggleActions: 'play none none reverse' },
    })
      .add(step.classList.contains('step--batch')
        ? gsap.from(media, { rotation: -16, y: 60, autoAlpha: 0, duration: 1.1, ease: 'expo.out' })
        : gsap.fromTo(media,
          { clipPath: 'inset(100% 0% 0% 0% round 999px 999px 14px 14px)' },
          { clipPath: 'inset(0% 0% 0% 0% round 999px 999px 14px 14px)', duration: 1.2, ease: 'expo.inOut' }))
      .from(bits, { autoAlpha: 0, y: 26, duration: 0.9, stagger: 0.07, ease: 'expo.out' }, 0.25);
  });

  /* ---- 3D stage (async; the page works without it) ---- */
  let stage = null;
  const canvas = q('[data-process-canvas]');
  createProcessStage(canvas, products[1])
    .then((s) => {
      stage = s;
      ScrollTrigger.create({
        trigger: section, start: 'top bottom', end: 'bottom top',
        onToggle: (self) => stage.setRunning(self.isActive),
        onRefresh: (self) => stage.setRunning(self.isActive),
      });
      gsap.ticker.add(stage.render);
      window.addEventListener('resize', () => stage.resize());
    })
    .catch((err) => { console.warn('Process stage unavailable', err); canvas.remove(); });

  /* ---- sync stage + progress UI with the (smoothed) horizontal tween ---- */
  let lastActive = -1;
  gsap.ticker.add(() => {
    const p = scrollTween.progress();
    const sp = stepProgress(p);
    stage?.setProgress(sp.drip);
    bars.forEach((li, i) => li.style.setProperty('--fill', sp.local[i].toFixed(3)));
    if (sp.active !== lastActive) {
      bars.forEach((li, i) => li.classList.toggle('is-active', i === sp.active && p > 0.01));
      lastActive = sp.active;
    }
    const level = stage ? stage.level : 0.12 + 0.88 * sp.drip;
    gaugeFill.style.transform = `scaleX(${level.toFixed(3)})`;
    gaugeNum.textContent = Math.round(level * 100);
  });
}
