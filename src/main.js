// Fonts — self-hosted via Fontsource (all SIL Open Font License)
import '@fontsource/yellowtail/latin-400.css';
import '@fontsource-variable/fraunces/full.css';
import '@fontsource-variable/fraunces/full-italic.css';
import '@fontsource-variable/manrope/wght.css';

import './styles/tokens.css';
import './styles/base.css';
import './styles/sections/hero.css';
import './styles/sections/hive.css';
import './styles/sections/process.css';
import './styles/sections/origins.css';
import './styles/sections/taste.css';
import './styles/sections/bees.css';
import './styles/sections/join.css';

import { initScroll } from './js/core/scroll.js';
import { createLoader } from './js/core/loader.js';
import { initHero } from './js/sections/hero.js';
import { initHive } from './js/sections/hive.js';
import { initProcess } from './js/sections/process.js';
import { initOrigins } from './js/sections/origins.js';
import { initTaste } from './js/sections/taste.js';
import { initBees } from './js/sections/bees.js';
import { initJoin } from './js/sections/join.js';
import { products } from './data/products.js';

history.scrollRestoration = 'manual';
window.scrollTo(0, 0);

async function boot() {
  const loader = createLoader();
  const lenis = initScroll();
  lenis.stop();

  // Canvas-drawn labels + headline need the webfonts ready first.
  await Promise.all([
    document.fonts.load('400 64px Yellowtail'),
    document.fonts.load('italic 300 100px "Fraunces Variable"'),
    document.fonts.load('italic 400 80px "Fraunces Variable"'),
    document.fonts.load('600 20px "Manrope Variable"'),
  ]).catch(() => {});
  loader.set(0.3);

  try {
    const hero = await initHero({
      products, lenis,
      onProgress: (p) => loader.set(0.3 + p * 0.6),
      onScrollReady: () => { initHive(); initProcess(); initOrigins({ lenis }); initTaste(); initBees(); initJoin({ lenis }); },
    });
    await loader.done();
    hero.intro();
  } catch (err) {
    console.error(err);
    loader.fail('WebGL is unavailable on this device.');
    lenis.start();
    initHive();
    initProcess();
    initOrigins({ lenis });
    initTaste();
    initBees();
    initJoin({ lenis });
  }
}

boot();
