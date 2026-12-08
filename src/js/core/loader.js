import gsap from 'gsap';

/** Honey-jar preloader: fills with progress, then wipes away. */
export function createLoader() {
  const el = document.querySelector('[data-loader]');
  const fill = el.querySelector('[data-loader-fill]');
  const count = el.querySelector('[data-loader-count]');
  const shown = { v: 0 };
  let target = 0;

  const draw = () => {
    count.textContent = Math.round(shown.v * 100);
    fill.setAttribute('y', 76 - 66 * shown.v);
  };

  return {
    set(p) {
      target = Math.max(target, Math.min(p, 1));
      gsap.to(shown, { v: target, duration: 0.6, ease: 'power2.out', onUpdate: draw, overwrite: true });
    },
    async done() {
      await gsap.to(shown, { v: 1, duration: 0.5, ease: 'power2.out', onUpdate: draw, overwrite: true });
      await gsap.to(el, { clipPath: 'inset(0 0 100% 0)', duration: 1.1, ease: 'expo.inOut', delay: 0.15 });
      el.remove();
    },
    fail(msg) {
      count.parentElement.textContent = msg;
    },
  };
}
