import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

const ART_SELECTORS = [
  '.hero-art__sun circle',
  '.hero-art__sun path',
  '.hero-art__ridge path:not([stroke-dasharray])',
  '.hero-art__birds path',
  '.hero-art__house path:not([stroke-dasharray])',
  '.hero-art__pines path',
  '.hero-art__botanicals path',
];

export function initHero(reduced) {
  const hero = document.querySelector('.hero');
  if (!hero) return { play() {} };

  const title = hero.querySelector('[data-hero-title]');
  const words = title ? Array.from(title.querySelectorAll('.hero__word')) : [];

  // Wrap each word so the outer span can clip the inner one during its reveal.
  words.forEach((word) => {
    const inner = document.createElement('span');
    inner.className = 'hero__word-inner';
    while (word.firstChild) inner.appendChild(word.firstChild);
    word.appendChild(inner);
  });

  const inners = words.map((word) => word.querySelector('.hero__word-inner'));
  const eyebrow = hero.querySelector('[data-hero-eyebrow]');
  const fades = hero.querySelectorAll('[data-hero-fade]');
  const art = hero.querySelector('.hero__art');
  const artStrokes = hero.querySelectorAll(ART_SELECTORS.join(','));

  if (reduced) {
    return { play() {} };
  }

  // Initial states, applied while the preloader is still on screen.
  gsap.set(inners, { yPercent: 116 });
  gsap.set(eyebrow, { autoAlpha: 0, y: 14 });
  gsap.set(fades, { autoAlpha: 0, y: 20 });
  gsap.set(artStrokes, { strokeDashoffset: 1 });

  let hasPlayed = false;

  function play() {
    if (hasPlayed) return;
    hasPlayed = true;

    const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

    tl.to(artStrokes, { strokeDashoffset: 0, duration: 2.1, ease: 'power2.inOut', stagger: 0.006 }, 0)
      .to(eyebrow, { autoAlpha: 1, y: 0, duration: 0.9 }, 0.1)
      .to(inners, { yPercent: 0, duration: 1.35, ease: 'power4.out', stagger: 0.11 }, 0.16)
      .to(fades, { autoAlpha: 1, y: 0, duration: 1, stagger: 0.09 }, 0.62);

    // Very slow drift on the landscape line work, plus a gentle sway on botanicals.
    gsap.to('.hero-art__sun', {
      rotate: 8,
      duration: 28,
      ease: 'sine.inOut',
      repeat: -1,
      yoyo: true,
      transformOrigin: '720px 392px',
    });
    gsap.to('.hero-branch--left', {
      rotate: 1.6,
      duration: 7,
      ease: 'sine.inOut',
      repeat: -1,
      yoyo: true,
      transformOrigin: '44px 890px',
    });
    gsap.to('.hero-branch--right', {
      rotate: -1.6,
      duration: 8,
      ease: 'sine.inOut',
      repeat: -1,
      yoyo: true,
      transformOrigin: '1396px 890px',
    });

    // Scroll-linked depth: art drifts down, copy lifts and softens.
    if (art) {
      gsap.to(art, {
        yPercent: 14,
        ease: 'none',
        scrollTrigger: {
          trigger: hero,
          start: 'top top',
          end: 'bottom top',
          scrub: true,
        },
      });
    }
    gsap.to('.hero__inner', {
      yPercent: -9,
      autoAlpha: 0.25,
      ease: 'none',
      scrollTrigger: {
        trigger: hero,
        start: 'top top',
        end: 'bottom top',
        scrub: true,
      },
    });
    gsap.to('.hero__bottom', {
      autoAlpha: 0,
      y: 16,
      ease: 'none',
      scrollTrigger: {
        trigger: hero,
        start: '60% top',
        end: 'bottom top',
        scrub: true,
      },
    });

    ScrollTrigger.refresh();
  }

  return { play };
}
