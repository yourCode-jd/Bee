import { gsap, ScrollTrigger } from '../core/scroll.js';
import { SplitText } from 'gsap/SplitText';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';

gsap.registerPlugin(SplitText, MotionPathPlugin);

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * 07 · NEWSLETTER + FOOTER
 * • The signup form validates on the client and shows a success state, with a
 *   bee that flies off the button. It does not send the address anywhere yet:
 *   connect `subscribe()` to the mailing provider before launch.
 * • The marquee reprises the hero ticker. Its direction and speed follow the
 *   scroll.
 * • The oversized footer wordmark fills with a wavy honey level as it scrolls
 *   into view.
 * • In-page links and "back to top" scroll smoothly through Lenis.
 */
export function initJoin({ lenis } = {}) {
  const section = document.querySelector('[data-join]');
  const foot = document.querySelector('[data-foot]');
  if (!section || !foot) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);

  /* ---- headline reveal ---- */
  const split = new SplitText($('.join__title', section), { type: 'words', mask: 'words', wordsClass: 'sw' });
  gsap.timeline({ scrollTrigger: { trigger: section, start: 'top 70%' } })
    .from($('.join__eyebrow', section), { autoAlpha: 0, y: 14, duration: 0.8, ease: 'expo.out' })
    .from(split.words, { yPercent: 140, duration: 1.2, stagger: 0.06, ease: 'expo.out' }, 0.1)
    .from([$('.join__lede', section), $('[data-join-form]', section)], { autoAlpha: 0, y: 24, duration: 1, stagger: 0.12, ease: 'expo.out' }, 0.4);

  // nav reads light from the dark marquee band to the end of the page
  ScrollTrigger.create({
    trigger: $('[data-marquee]', section), start: 'top 48px', endTrigger: foot, end: 'bottom top', refreshPriority: -1,   // never "leaves" at max scroll
    toggleClass: { targets: '[data-nav]', className: 'is-dark' },
  });

  // over the footer's dense link columns, the nav gets a soft dark backing
  ScrollTrigger.create({
    trigger: foot, start: 'top 80px', end: 'bottom top', refreshPriority: -1,
    toggleClass: { targets: '[data-nav]', className: 'is-foot' },
  });

  initForm(section, $, reduce);
  initMarquee(section, $, reduce);
  initFooter(foot, $, reduce, lenis);
}

/* ---- form ---------------------------------------------------------------- */
async function subscribe(email) {
  // TODO: POST to the newsletter provider (e.g. a serverless endpoint).
  // Until then nothing leaves the browser. The delay stands in for a network call.
  await new Promise((r) => setTimeout(r, 700));
  return { ok: true, email };
}

function initForm(section, $, reduce) {
  const form = $('[data-join-form]', section);
  const field = $('[data-field]', section);
  const input = $('[data-join-email]', section);
  const label = $('[data-join-label]', section);
  const msg = $('[data-join-msg]', section);
  const btn = $('[data-join-submit]', section);
  let busy = false, done = false;

  const setMsg = (text, kind = '') => { msg.textContent = text; msg.className = `join__msg ${kind ? `is-${kind}` : ''}`; };
  input.addEventListener('input', () => {
    if (field.classList.contains('is-invalid') && EMAIL.test(input.value.trim())) {
      field.classList.remove('is-invalid'); input.removeAttribute('aria-invalid'); setMsg('');
    }
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (busy || done) return;
    const email = input.value.trim();
    if (!EMAIL.test(email)) {
      field.classList.add('is-invalid');
      input.setAttribute('aria-invalid', 'true');
      setMsg(email ? 'That address doesn’t look quite right. Please check it.' : 'Please enter your email address.', 'error');
      if (!reduce) gsap.fromTo(field, { x: 0 }, { x: 0, duration: 0.5, ease: 'none', keyframes: { x: [0, -8, 7, -5, 3, 0] } });
      input.focus();
      return;
    }
    busy = true;
    label.textContent = 'Sending…';
    const res = await subscribe(email);
    busy = false;
    if (!res.ok) { label.textContent = 'Subscribe'; setMsg('Something went wrong. Please try again.', 'error'); return; }
    done = true;
    field.classList.add('is-done');
    input.readOnly = true;
    label.textContent = 'You’re on the list';
    setMsg('Thank you. Your first letter arrives with the next harvest.', 'ok');
    if (!reduce) {
      gsap.from(btn, { scale: 0.9, duration: 0.7, ease: 'elastic.out(1, 0.5)' });
      flyBee(btn);
    }
  });
}

function flyBee(from) {
  const tpl = document.querySelector('[data-meadow-bee] svg') || document.querySelector('[data-svgbee] svg');
  if (!tpl) return;
  const bee = document.createElement('div');
  bee.className = 'svgbee join-bee';
  bee.appendChild(tpl.cloneNode(true));
  document.body.appendChild(bee);
  const r = from.getBoundingClientRect();
  const x0 = r.right - 30, y0 = r.top - 10;
  gsap.set(bee, { x: x0, y: y0, scale: 0.3 });
  gsap.timeline({ onComplete: () => bee.remove() })
    .to(bee, { scale: 1, duration: 0.4, ease: 'back.out(3)' })
    .to(bee, {
      motionPath: {
        path: [{ x: x0 + 60, y: y0 - 80 }, { x: x0 - 40, y: y0 - 160 }, { x: x0 + 90, y: y0 - 230 }, { x: innerWidth + 80, y: -80 }],
        curviness: 1.4,
      },
      rotation: -10, duration: 2.4, ease: 'power1.in',
    }, 0.1);
}

/* ---- marquee ------------------------------------------------------------------ */
function initMarquee(section, $, reduce) {
  const track = $('[data-marquee-track]', section);
  const band = $('[data-marquee]', section);
  if (reduce) return;
  let x = 0, dir = -1, boost = 0, active = false;
  ScrollTrigger.create({
    trigger: band, start: 'top bottom', end: 'bottom top',
    onToggle: (self) => { active = self.isActive; },
    onUpdate: (self) => {
      dir = self.direction === 1 ? -1 : 1;
      boost = Math.min(Math.abs(self.getVelocity()) / 120, 14);
    },
  });
  gsap.ticker.add((_, dt) => {
    if (!active) return;
    const half = (track.scrollWidth + parseFloat(getComputedStyle(track).columnGap || 0)) / 2;   // one run + one gap
    boost *= 0.94;
    x += dir * (0.9 + boost) * (dt / 16.7);
    if (x <= -half) x += half;
    if (x > 0) x -= half;
    track.style.transform = `translate3d(${x.toFixed(2)}px,0,0)`;
  });
}

/* ---- footer -------------------------------------------------------------- */
function initFooter(foot, $, reduce, lenis) {
  gsap.from(foot.querySelectorAll('[data-foot-reveal]'), {
    autoAlpha: 0, y: 28, duration: 1, stagger: 0.08, ease: 'expo.out',
    scrollTrigger: { trigger: foot, start: 'top 80%' },
  });

  // honey wave: two periods of a sine; it slides one period sideways in a loop
  const P = 250, A = 12;
  const wave = (phase, amp) => {
    let d = `M-${P} 0`;
    for (let x = -P; x <= 1000 + P * 2; x += 10) d += `L${x} ${(Math.sin((x / P) * Math.PI * 2 + phase) * amp).toFixed(1)}`;
    return `${d}L${1000 + P * 2} 400L-${P} 400Z`;
  };
  const front = $('[data-mark-wave]', foot), back = $('[data-mark-wave-b]', foot);
  front.setAttribute('d', wave(0, A));
  back.setAttribute('d', wave(1.7, A * 0.8));
  const level = $('[data-mark-level]', foot);
  if (!reduce) {
    gsap.to(front, { x: -P, duration: 3.2, ease: 'none', repeat: -1 });
    gsap.fromTo(back, { x: -P }, { x: 0, duration: 4.4, ease: 'none', repeat: -1 });
  }
  gsap.fromTo(level, { y: 300 }, {
    y: -30, ease: 'none',
    scrollTrigger: { trigger: $('[data-foot-mark]', foot), start: 'top bottom', end: 'bottom bottom', scrub: reduce ? true : 1 },
  });

  // smooth in-page anchors (footer + nav) and back to top
  const go = (target) => (lenis ? lenis.scrollTo(target, { duration: 1.8 }) : (typeof target === 'number' ? scrollTo({ top: target, behavior: 'smooth' }) : target.scrollIntoView({ behavior: 'smooth' })));
  $('[data-to-top]', foot).addEventListener('click', () => go(0));
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    if (a.getAttribute('href') === '#') { e.preventDefault(); return; }   // placeholder links
    const el = document.querySelector(a.getAttribute('href'));
    if (!el) return;
    e.preventDefault();
    go(el.closest('.pin-spacer') || el);
  });
}
