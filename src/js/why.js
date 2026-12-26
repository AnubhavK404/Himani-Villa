import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

/**
 * "Why Himani Villa" list: on desktop the left visual stays pinned while the
 * image and caption swap as each point scrolls through the middle of the
 * viewport. On smaller screens the visuals are inline with every point, so the
 * choreography is skipped.
 */
export function initWhy(reduced) {
  const root = document.querySelector('[data-why]');
  if (!root) return;

  const items = Array.from(root.querySelectorAll('[data-why-item]'));
  const visuals = Array.from(root.querySelectorAll('[data-why-visual]'));
  const indexEl = root.querySelector('[data-why-index]');
  const captionEl = root.querySelector('[data-why-caption]');
  if (!items.length || !visuals.length) return;

  let activeIndex = -1;

  function setActive(index) {
    const item = items[index];
    if (index === activeIndex || !item) return;
    const hadPrevious = activeIndex !== -1;
    activeIndex = index;

    items.forEach((entry, i) => entry.classList.toggle('is-active', i === index));
    visuals.forEach((visual, i) => visual.classList.toggle('is-active', i === index));

    if (indexEl) indexEl.textContent = String(index + 1).padStart(2, '0');
    if (captionEl) captionEl.textContent = item.dataset.caption || '';

    if (!reduced && hadPrevious) {
      const targets = [indexEl, captionEl].filter(Boolean);
      gsap.fromTo(
        targets,
        { y: 7, opacity: 0.2 },
        { y: 0, opacity: 1, duration: 0.5, ease: 'power2.out', stagger: 0.04, overwrite: true, clearProps: 'transform,opacity' }
      );
    }
  }

  const mm = gsap.matchMedia();

  // Hidden visuals use lazy loading, so nudge the browser to fetch them as the
  // section approaches. That way each swap lands on a decoded photo.
  function prefetchVisuals() {
    visuals.forEach((visual) => {
      const img = visual.querySelector('img');
      if (img && img.loading !== 'eager') img.loading = 'eager';
    });
  }
  ScrollTrigger.create({ trigger: root, start: 'top 170%', once: true, onEnter: prefetchVisuals });
  if (root.getBoundingClientRect().top < window.innerHeight * 1.8) prefetchVisuals();

  mm.add('(min-width: 961px)', () => {
    setActive(0);

    const triggers = items.map((item, i) =>
      ScrollTrigger.create({
        trigger: item,
        start: 'top 58%',
        end: 'bottom 58%',
        onToggle: (self) => {
          if (self.isActive) setActive(i);
        },
      })
    );

    return () => {
      triggers.forEach((trigger) => trigger.kill());
      activeIndex = -1;
      items.forEach((item) => item.classList.remove('is-active'));
      visuals.forEach((visual, i) => visual.classList.toggle('is-active', i === 0));
      if (indexEl) indexEl.textContent = '01';
      if (captionEl) captionEl.textContent = items[0].dataset.caption || '';
    };
  });
}
