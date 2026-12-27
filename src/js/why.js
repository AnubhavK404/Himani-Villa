import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

/**
 * "Why Himani Villa" list: the visual stays pinned while the image and caption
 * swap as each point scrolls through the viewport. On larger screens the visual
 * sits beside the list, on phones it sticks under the header and the list
 * scrolls up behind it. The same trigger logic runs on every screen size.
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

  const mm = gsap.matchMedia();

  const setup = (threshold) => {
    // If the visitor prefers reduced motion, show every point without swapping.
    if (reduced) {
      items.forEach((item) => item.classList.add('is-active'));
      visuals.forEach((visual, i) => visual.classList.toggle('is-active', i === 0));
      return () => {
        items.forEach((item) => item.classList.remove('is-active'));
        visuals.forEach((visual, i) => visual.classList.toggle('is-active', i === 0));
      };
    }

    setActive(0);

    const triggers = items.map((item, i) =>
      ScrollTrigger.create({
        trigger: item,
        start: `top ${threshold}%`,
        end: `bottom ${threshold}%`,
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
  };

  // Desktop: the visual is a column beside the list, the trigger sits mid-viewport.
  mm.add('(min-width: 961px)', () => setup(58));
  // Phones and tablets: the visual sticks to the top, so points activate once
  // they reach the reading area just below it.
  mm.add('(max-width: 960px)', () => setup(66));
}
