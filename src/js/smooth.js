import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

/**
 * Sets up Lenis inertial scrolling and wires it into GSAP's ticker so
 * ScrollTrigger stays perfectly in sync. Returns null for reduced motion.
 */
export function initSmoothScroll(reduced) {
  if (reduced) return null;

  const lenis = new Lenis({
    lerp: 0.085,
    smoothWheel: true,
    wheelMultiplier: 0.95,
    touchMultiplier: 1.5,
    syncTouch: false,
  });

  lenis.on('scroll', ScrollTrigger.update);
  lenis.stop();

  gsap.ticker.add((time) => {
    lenis.raf(time * 1000);
  });
  gsap.ticker.lagSmoothing(0);

  return lenis;
}
