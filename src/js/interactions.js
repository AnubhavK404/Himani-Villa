import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

/**
 * Infinite marquee that speeds up with scroll velocity, then settles back.
 */
export function initTicker(reduced) {
  const track = document.querySelector('[data-marquee]');
  if (!track || reduced) return;

  const tween = gsap.to(track, {
    xPercent: -50,
    duration: 36,
    ease: 'none',
    repeat: -1,
  });

  let targetScale = 1;

  ScrollTrigger.create({
    start: 0,
    end: 'max',
    onUpdate: (self) => {
      const velocity = Math.abs(self.getVelocity());
      targetScale = 1 + Math.min(velocity / 900, 2.8);
    },
  });

  gsap.ticker.add(() => {
    const current = tween.timeScale();
    const next = current + (targetScale - current) * 0.07;
    tween.timeScale(next);
    if (targetScale > 1.0005) targetScale = 1 + (targetScale - 1) * 0.94;
  });
}

/**
 * Buttons marked [data-magnetic] lean gently towards the cursor.
 */
export function initMagnets(reduced) {
  if (reduced) return;
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

  document.querySelectorAll('[data-magnetic]').forEach((el) => {
    const xTo = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3.out' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3.out' });

    el.addEventListener('mousemove', (e) => {
      const rect = el.getBoundingClientRect();
      const relX = e.clientX - (rect.left + rect.width / 2);
      const relY = e.clientY - (rect.top + rect.height / 2);
      xTo(relX * 0.2);
      yTo(relY * 0.32);
    });

    el.addEventListener('mouseleave', () => {
      xTo(0);
      yTo(0);
    });
  });
}

/**
 * Custom cursor: a wine ring with a small dot that becomes a "View" disc over
 * gallery photos and grows slightly over links and buttons. Desktop only.
 */
export function initCursor(reduced) {
  const root = document.querySelector('[data-cursor-root]');
  if (!root || reduced) return;
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

  const xTo = gsap.quickTo(root, 'x', { duration: 0.32, ease: 'power3.out' });
  const yTo = gsap.quickTo(root, 'y', { duration: 0.32, ease: 'power3.out' });

  window.addEventListener('mousemove', (e) => {
    xTo(e.clientX);
    yTo(e.clientY);
  });

  document.addEventListener('mouseover', (e) => {
    const target = e.target;
    if (!(target instanceof Element)) return;

    const isView = Boolean(target.closest('[data-cursor="view"]'));
    const isInteractive = Boolean(target.closest('a, button, [role="button"], input, label'));

    root.classList.toggle('is-view', isView);
    root.classList.toggle('is-hover', !isView && isInteractive);
  });

  document.documentElement.addEventListener('mouseleave', () => {
    gsap.to(root, { autoAlpha: 0, duration: 0.25, overwrite: true });
  });
  document.documentElement.addEventListener('mouseenter', () => {
    gsap.to(root, { autoAlpha: 1, duration: 0.25, overwrite: true });
  });
}
