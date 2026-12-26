import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

/**
 * Facilities gallery: pinned horizontal scroll on desktop (driven by
 * ScrollTrigger scrub) and a native swipe carousel on smaller screens or
 * when the visitor prefers reduced motion.
 */
export function initFacilities(reduced) {
  const section = document.querySelector('[data-facilities]');
  if (!section) return;

  const pin = section.querySelector('.facilities__pin');
  const viewport = section.querySelector('.facilities__viewport');
  const track = section.querySelector('[data-facilities-track]');
  const progress = section.querySelector('[data-facilities-progress]');
  const currentEl = section.querySelector('[data-facilities-current]');
  const hint = section.querySelector('.facilities__hint');
  const cards = Array.from(track.children);
  const total = cards.filter((card) => !card.classList.contains('facility--cta')).length || cards.length;

  const setHint = (label) => {
    if (!hint) return;
    hint.innerHTML = `<i aria-hidden="true"></i> ${label}`;
  };

  const updateNative = () => {
    const max = viewport.scrollWidth - viewport.clientWidth;
    const progressValue = max > 0 ? Math.min(1, Math.max(0, viewport.scrollLeft / max)) : 0;
    gsap.set(progress, { scaleX: progressValue });

    const step = cards.length > 1 ? cards[1].offsetLeft - cards[0].offsetLeft : 1;
    const index = Math.min(total, Math.max(1, Math.round(viewport.scrollLeft / Math.max(1, step)) + 1));
    if (currentEl) currentEl.textContent = String(index).padStart(2, '0');
  };

  const enableNative = () => {
    const touchFirst = window.matchMedia('(hover: none)').matches;
    setHint(touchFirst ? 'Swipe to explore' : 'Scroll to explore');
    viewport.tabIndex = 0;
    viewport.setAttribute('aria-label', 'Facilities, scroll horizontally');
    viewport.addEventListener('scroll', updateNative, { passive: true });
    updateNative();

    return () => {
      viewport.removeEventListener('scroll', updateNative);
      viewport.removeAttribute('tabindex');
      viewport.removeAttribute('aria-label');
      gsap.set(progress, { clearProps: 'transform' });
      if (currentEl) currentEl.textContent = '01';
      gsap.set(track, { clearProps: 'transform' });
    };
  };

  if (reduced) {
    enableNative();
    return;
  }

  const mm = gsap.matchMedia();

  mm.add('(min-width: 901px)', () => {
    viewport.scrollLeft = 0;
    setHint('Scroll to explore');
    gsap.set(progress, { scaleX: 0 });
    if (currentEl) currentEl.textContent = '01';

    const getDistance = () => Math.max(0, track.scrollWidth - viewport.clientWidth);

    const tween = gsap.to(track, {
      x: () => -getDistance(),
      ease: 'none',
      scrollTrigger: {
        trigger: section,
        start: 'top top',
        end: () => `+=${getDistance() + window.innerHeight * 0.42}`,
        pin: pin,
        scrub: 0.8,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          const p = self.progress;
          gsap.set(progress, { scaleX: p });
          if (currentEl) {
            const index = Math.min(total, Math.floor(p * total) + 1);
            currentEl.textContent = String(index).padStart(2, '0');
          }
        },
      },
    });

    return () => {
      tween.scrollTrigger?.kill();
      tween.kill();
      gsap.set(track, { clearProps: 'transform' });
      gsap.set(progress, { clearProps: 'transform' });
    };
  });

  mm.add('(max-width: 900px)', () => enableNative());
}
