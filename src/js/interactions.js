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

export function initCursor(reduced) {
  const root = document.querySelector('[data-cursor-root]');
  const ring = root?.querySelector('[data-cursor-ring]');
  const ringCore = root?.querySelector('[data-cursor-scale]');
  const dot = root?.querySelector('[data-cursor-dot]');
  const label = root?.querySelector('[data-cursor-label]');
  if (!root || !ring || !ringCore || !dot || !label || reduced) return;
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

  const xTo = gsap.quickTo(root, 'x', { duration: 0.24, ease: 'power3.out' });
  const yTo = gsap.quickTo(root, 'y', { duration: 0.24, ease: 'power3.out' });
  const ringScaleXTo = gsap.quickTo(ringCore, 'scaleX', { duration: 0.42, ease: 'elastic.out(1, 0.58)' });
  const ringScaleYTo = gsap.quickTo(ringCore, 'scaleY', { duration: 0.42, ease: 'elastic.out(1, 0.58)' });

  const show = () => {
    gsap.to(root, { autoAlpha: 1, duration: 0.18, overwrite: 'auto' });
  };

  const hide = () => {
    gsap.to(root, { autoAlpha: 0, duration: 0.2, overwrite: 'auto' });
    root.classList.remove('is-pressed');
  };

  const move = (event) => {
    xTo(event.clientX);
    yTo(event.clientY);
    show();
  };

  const updateState = (target) => {
    if (!(target instanceof Element)) return;

    const isView = Boolean(target.closest('[data-lightbox], [data-cursor="view"]'));
    const isInteractive = Boolean(target.closest('a, button, [role="button"], input, select, textarea, label'));
    root.classList.toggle('is-view', isView);
    root.classList.toggle('is-hover', !isView && isInteractive);
    label.textContent = isView ? 'View' : isInteractive ? 'Explore' : '';

    const scale = isView ? 1.7 : isInteractive ? 1.3 : 1;
    ringScaleXTo(scale);
    ringScaleYTo(scale);
    gsap.to(label, {
      autoAlpha: isInteractive ? 1 : 0,
      scaleX: isInteractive ? 1 : 0.7,
      scaleY: isInteractive ? 1 : 0.7,
      duration: 0.2,
      overwrite: 'auto',
    });
    gsap.to(dot, { autoAlpha: isView ? 0 : 1, duration: 0.2, overwrite: 'auto' });
  };

  window.addEventListener('pointermove', move, { passive: true });
  document.addEventListener('pointerover', (event) => updateState(event.target));
  document.addEventListener('pointerdown', () => root.classList.add('is-pressed'));
  document.addEventListener('pointerup', () => root.classList.remove('is-pressed'));
  document.addEventListener('pointercancel', () => root.classList.remove('is-pressed'));
  document.documentElement.addEventListener('pointerleave', hide);
  window.addEventListener('blur', hide);
  document.documentElement.classList.add('has-custom-cursor');
}
