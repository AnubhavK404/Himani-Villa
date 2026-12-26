import gsap from 'gsap';

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function whenPageReady() {
  if (document.readyState === 'complete') return Promise.resolve();
  return new Promise((resolve) => {
    window.addEventListener('load', resolve, { once: true });
    // Never let a slow third-party embed (like the map) hold the curtain forever.
    setTimeout(resolve, 1800);
  });
}

/**
 * Curtain preloader: draws the mountain/sun line art, reveals the wordmark,
 * counts to 100, waits for fonts + window load, then lifts like a curtain.
 */
export async function runPreloader({ reduced }) {
  const preloader = document.getElementById('preloader');
  if (!preloader) return;

  if (reduced) {
    preloader.remove();
    return;
  }

  const countEl = preloader.querySelector('[data-preloader-count]');
  const lineEl = preloader.querySelector('[data-preloader-line]');
  const counter = { value: 0 };

  gsap.set(preloader, { clipPath: 'inset(0% 0% 0% 0%)' });
  gsap.set(preloader.querySelectorAll('.preloader__art path'), { strokeDashoffset: 1 });
  gsap.set(preloader.querySelectorAll('.preloader__art circle'), { strokeDashoffset: 1 });

  const renderCount = () => {
    if (countEl) countEl.textContent = String(Math.round(counter.value)).padStart(2, '0');
  };
  renderCount();

  const intro = gsap.timeline({
    defaults: { ease: 'power3.out' },
  });

  intro
    .from('.preloader__top > *', { y: 14, autoAlpha: 0, duration: 0.6, stagger: 0.08 }, 0.05)
    .from('.preloader__bottom .preloader__label', { y: 14, autoAlpha: 0, duration: 0.6 }, 0.12)
    .from('.preloader__progress', { scaleX: 0, autoAlpha: 0, duration: 0.6, transformOrigin: 'left center' }, 0.12)
    .to('.preloader__art path', { strokeDashoffset: 0, duration: 1.05, ease: 'power2.inOut', stagger: 0.045 }, 0.08)
    .to('.preloader__art circle', { strokeDashoffset: 0, duration: 1.15, ease: 'power2.inOut' }, 0.08)
    .from('.preloader__word span', { yPercent: 118, duration: 0.95, stagger: 0.042, ease: 'power4.out' }, 0.2)
    .from('.preloader__sub', { y: 12, autoAlpha: 0, duration: 0.6 }, 0.62)
    .to(counter, {
      value: 100,
      duration: 1.5,
      ease: 'power2.inOut',
      onUpdate: renderCount,
    }, 0.1)
    .to(lineEl, { scaleX: 1, duration: 1.5, ease: 'power2.inOut' }, 0.1)
    .to('.preloader__count', { scale: 1.06, duration: 0.18, yoyo: true, repeat: 1, ease: 'power2.out' }, 1.5);

  // Hold for fonts, page load and a sensible minimum display time.
  const introDone = new Promise((resolve) => intro.eventCallback('onComplete', resolve));
  try {
    await Promise.all([introDone, document.fonts?.ready ?? Promise.resolve(), whenPageReady(), wait(250)]);
  } catch {
    await wait(300);
  }

  // Exit: lift the curtain away to reveal the blush hero.
  await new Promise((resolve) => {
    const exit = gsap.timeline({
      onComplete: () => {
        preloader.style.display = 'none';
        resolve();
      },
    });

    exit
      .to('.preloader__center', { yPercent: -10, autoAlpha: 0, duration: 0.5, ease: 'power2.in' }, 0)
      .to(['.preloader__top', '.preloader__bottom'], { autoAlpha: 0, duration: 0.3, ease: 'power1.out' }, 0)
      .to('.preloader__grain', { autoAlpha: 0, duration: 0.4 }, 0)
      .to(preloader, {
        clipPath: 'inset(0% 0% 100% 0%)',
        duration: 0.95,
        ease: 'power4.inOut',
      }, 0.1);
  });
}
