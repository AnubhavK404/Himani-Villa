import '@fontsource/cormorant-garamond/latin-400.css';
import '@fontsource/cormorant-garamond/latin-500.css';
import '@fontsource/cormorant-garamond/latin-600.css';
import '@fontsource/cormorant-garamond/latin-400-italic.css';
import '@fontsource/cormorant-garamond/latin-500-italic.css';
import '@fontsource/cormorant-garamond/latin-ext-500.css';
import '@fontsource/cormorant-garamond/latin-ext-500-italic.css';
import '@fontsource/manrope/latin-400.css';
import '@fontsource/manrope/latin-500.css';
import '@fontsource/manrope/latin-600.css';
import '@fontsource/manrope/latin-700.css';
import '@fontsource/manrope/latin-ext-400.css';
import '@fontsource/manrope/latin-ext-600.css';

import './style.css';

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';

import { initImages } from './js/images.js';
import { initWhatsApp } from './js/whatsapp.js';
import { initSmoothScroll } from './js/smooth.js';
import { initHero } from './js/hero.js';
import { runPreloader } from './js/preloader.js';
import { initNav } from './js/nav.js';
import { initTransitions } from './js/transition.js';
import { initReveals } from './js/reveals.js';
import { initWhy } from './js/why.js';
import { initStay } from './js/stay.js';
import { initFacilities } from './js/facilities.js';
import { initGallery } from './js/gallery.js';
import { initFaq } from './js/faq.js';
import { initCookies } from './js/cookies.js';
import { initTicker, initMagnets } from './js/interactions.js';

gsap.registerPlugin(ScrollTrigger, SplitText);

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

async function boot() {
  initImages();
  initWhatsApp();
  initCookies();

  const lenis = initSmoothScroll(reduced);
  const hero = initHero(reduced);

  await runPreloader({ reduced });

  document.body.classList.remove('is-loading');
  lenis?.start();
  hero.play();

  try {
    const nav = initNav({ lenis, reduced });
    initTransitions({ lenis, reduced, closeMenu: nav?.closeMenu });
    initReveals(reduced);
    initWhy(reduced);
    initStay(reduced);
    initFacilities(reduced);
    initGallery({ lenis, reduced });
    initFaq();
    initTicker(reduced);
    initMagnets(reduced);
  } catch (error) {
    // Keep the page fully usable even if an optional flourish fails.
    console.error('Himani Villa init warning:', error);
  }

  ScrollTrigger.refresh();
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
  window.addEventListener('load', () => ScrollTrigger.refresh());

  // Deep links (for example /#faq): the browser's first jump happens before
  // fonts, images and the pinned facilities spacer settle, so land on the
  // section again once every trigger has been measured.
  let hashTarget = null;
  if (location.hash.length > 1) {
    try {
      hashTarget = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    } catch {
      hashTarget = null;
    }
  }
  if (hashTarget) {
    const top = hashTarget.getBoundingClientRect().top + window.scrollY;
    if (lenis) {
      // Pick up the final document height (pin spacers change it) before jumping.
      lenis.resize();
      lenis.scrollTo(top, { immediate: true, force: true });
    } else {
      window.scrollTo(0, top);
    }
    ScrollTrigger.update();
  }
}

boot();
