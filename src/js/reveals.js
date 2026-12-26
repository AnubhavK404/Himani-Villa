import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';

/**
 * Page-wide scroll choreography: masked line reveals for headings,
 * fade-up reveals for blocks, image parallax, counters and the footer wordmark.
 */
export function initReveals(reduced) {
  if (reduced) {
    return;
  }

  /* Fade-up reveals ------------------------------------------------------- */
  gsap.utils.toArray('[data-reveal]').forEach((el) => {
    gsap.to(el, {
      opacity: 1,
      y: 0,
      duration: 1.05,
      ease: 'power3.out',
      scrollTrigger: {
        trigger: el,
        start: 'top 89%',
        once: true,
      },
    });
  });

  /* Masked heading lines via GSAP SplitText ------------------------------- */
  SplitText.create('.split-lines', {
    type: 'lines',
    mask: 'lines',
    linesClass: 'split-line',
    autoSplit: true,
    onSplit(self) {
      gsap.set(self.lines, { yPercent: 112 });
      return gsap.to(self.lines, {
        yPercent: 0,
        duration: 1.2,
        ease: 'power4.out',
        stagger: 0.09,
        scrollTrigger: {
          trigger: self.elements[0],
          start: 'top 86%',
          once: true,
        },
      });
    },
  });

  /* Gentle image parallax inside fixed frames ----------------------------- */
  gsap.utils.toArray('[data-parallax]').forEach((img) => {
    if (img.closest('.gallery__item')) return;
    const frame = img.closest('.img-frame');
    const speed = parseFloat(img.dataset.parallax) || 0.05;

    gsap.set(img, { scale: 1.16 });
    gsap.fromTo(
      img,
      { yPercent: -speed * 90 },
      {
        yPercent: speed * 90,
        ease: 'none',
        scrollTrigger: {
          trigger: frame || img,
          start: 'top bottom',
          end: 'bottom top',
          scrub: true,
          invalidateOnRefresh: true,
        },
      }
    );
  });

  /* Collage figures drift at slightly different depths on desktop ---------- */
  const desktop = window.matchMedia('(min-width: 961px)').matches;
  if (desktop) {
    gsap.utils.toArray('[data-parallax-wrap]').forEach((el, i) => {
      const distance = i % 2 === 0 ? 20 : 14;
      gsap.fromTo(
        el,
        { y: distance },
        {
          y: -distance,
          ease: 'none',
          scrollTrigger: {
            trigger: el.closest('section') || el,
            start: 'top bottom',
            end: 'bottom top',
            scrub: true,
            invalidateOnRefresh: true,
          },
        }
      );
    });
  }

  /* Number counters ------------------------------------------------------- */
  gsap.utils.toArray('[data-count]').forEach((el) => {
    const target = Number(el.dataset.count || 0);
    const pad = Number(el.dataset.pad || 0);
    const state = { value: 0 };

    ScrollTrigger.create({
      trigger: el,
      start: 'top 88%',
      once: true,
      onEnter: () => {
        gsap.to(state, {
          value: target,
          duration: 1.6,
          ease: 'power2.out',
          onUpdate: () => {
            el.textContent = String(Math.round(state.value)).padStart(pad, '0');
          },
          onComplete: () => {
            el.textContent = String(target).padStart(pad, '0');
          },
        });
      },
    });
  });

  /* Footer wordmark drifts up as the footer enters ------------------------ */
  const wordmark = document.querySelector('[data-footer-wordmark]');
  if (wordmark) {
    gsap.fromTo(
      wordmark,
      { yPercent: 24 },
      {
        yPercent: 0,
        ease: 'none',
        scrollTrigger: {
          trigger: '.site-footer',
          start: 'top bottom',
          end: 'bottom bottom',
          scrub: true,
        },
      }
    );
  }
}
