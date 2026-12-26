import gsap from 'gsap';

/**
 * Gallery lightbox with keyboard navigation, focus return, backdrop close,
 * touch swipe and a soft entrance/exit.
 */
export function initGallery({ lenis, reduced }) {
  const items = Array.from(document.querySelectorAll('[data-lightbox]'));
  const modal = document.querySelector('[data-lightbox-modal]');
  if (!items.length || !modal) return;

  const dialog = modal.querySelector('.lightbox__dialog');
  const imageEl = modal.querySelector('[data-lightbox-img]');
  const captionEl = modal.querySelector('[data-lightbox-caption]');
  const countEl = modal.querySelector('[data-lightbox-count]');
  const closeBtn = modal.querySelector('.lightbox__close');
  const prevBtn = modal.querySelector('[data-lightbox-prev]');
  const nextBtn = modal.querySelector('[data-lightbox-next]');

  let index = 0;
  let isOpen = false;
  let lastFocus = null;
  let touchStart = null;
  const preloaded = new Set();

  const pad = (value) => String(value).padStart(2, '0');

  const largeSource = (img) => {
    const raw = img.currentSrc || img.src;
    return raw.replace(/-(800|1300)\.webp/, '-2000.webp');
  };

  // Warm the full-size neighbours so stepping through the gallery feels instant.
  function preloadAround(center) {
    [1, -1, 2].forEach((offset) => {
      const trigger = items[(center + offset + items.length) % items.length];
      const thumb = trigger?.querySelector('img');
      if (!thumb) return;
      const src = largeSource(thumb);
      if (preloaded.has(src)) return;
      preloaded.add(src);
      const pre = new Image();
      pre.decoding = 'async';
      pre.src = src;
    });
  }

  function render(nextIndex) {
    index = (nextIndex + items.length) % items.length;
    const trigger = items[index];
    const thumb = trigger.querySelector('img');
    if (!thumb) return;

    const source = largeSource(thumb);
    if (imageEl.getAttribute('src') !== source) imageEl.src = source;
    imageEl.alt = thumb.alt || '';
    if (captionEl) captionEl.textContent = trigger.dataset.caption || '';
    if (countEl) countEl.textContent = `${pad(index + 1)} / ${pad(items.length)}`;

    if (!reduced) {
      const settle = () => {
        gsap.fromTo(
          imageEl,
          { opacity: 0.25, scale: 0.985 },
          { opacity: 1, scale: 1, duration: 0.55, ease: 'power2.out', clearProps: 'opacity,transform' }
        );
      };

      // Hold the fade until the photo is decoded so it never flashes empty.
      if (imageEl.decode) {
        gsap.set(imageEl, { opacity: 0.25 });
        imageEl
          .decode()
          .then(settle)
          .catch(settle);
      } else {
        settle();
      }
    }

    preloadAround(index);
  }

  function open(nextIndex, trigger) {
    lastFocus = trigger || document.activeElement;
    isOpen = true;

    gsap.killTweensOf([modal, dialog]);
    modal.style.pointerEvents = '';
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('is-locked');
    lenis?.stop();
    render(nextIndex);

    if (!reduced) {
      gsap.fromTo(modal, { opacity: 0 }, { opacity: 1, duration: 0.32, ease: 'power2.out', clearProps: 'opacity' });
      gsap.fromTo(dialog, { y: 28, scale: 0.96 }, { y: 0, scale: 1, duration: 0.68, ease: 'power3.out', clearProps: 'transform' });
    }

    window.setTimeout(() => closeBtn?.focus({ preventScroll: true }), 50);
  }

  function close() {
    if (!isOpen) return;
    isOpen = false;
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('is-locked');
    lenis?.start();
    lastFocus?.focus?.({ preventScroll: true });

    if (reduced) {
      modal.classList.remove('is-open');
      return;
    }

    gsap.killTweensOf([modal, dialog]);
    modal.style.pointerEvents = 'none';
    gsap.to(dialog, { y: 16, scale: 0.97, duration: 0.25, ease: 'power2.in' });
    gsap.to(modal, {
      opacity: 0,
      duration: 0.28,
      delay: 0.03,
      ease: 'power2.in',
      onComplete: () => {
        modal.classList.remove('is-open');
        modal.style.pointerEvents = '';
        gsap.set(modal, { clearProps: 'opacity' });
        gsap.set(dialog, { clearProps: 'transform' });
      },
    });
  }

  const step = (direction) => {
    if (!isOpen) return;
    render(index + direction);
  };

  items.forEach((trigger, i) => {
    trigger.addEventListener('click', () => open(i, trigger));
  });

  modal.querySelectorAll('[data-lightbox-close]').forEach((btn) => btn.addEventListener('click', close));
  prevBtn?.addEventListener('click', () => step(-1));
  nextBtn?.addEventListener('click', () => step(1));

  document.addEventListener('keydown', (e) => {
    if (!isOpen) return;

    if (e.key === 'Escape') {
      close();
      return;
    }
    if (e.key === 'ArrowLeft') {
      step(-1);
      return;
    }
    if (e.key === 'ArrowRight') {
      step(1);
      return;
    }
    if (e.key === 'Tab') {
      const focusables = [closeBtn, prevBtn, nextBtn].filter(Boolean);
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];

      if (!focusables.includes(document.activeElement)) {
        e.preventDefault();
        first.focus();
      } else if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  modal.addEventListener(
    'touchstart',
    (e) => {
      if (!isOpen) return;
      const touch = e.changedTouches[0];
      touchStart = { x: touch.clientX, y: touch.clientY };
    },
    { passive: true }
  );

  modal.addEventListener(
    'touchend',
    (e) => {
      if (!isOpen || !touchStart) return;
      const touch = e.changedTouches[0];
      const dx = touch.clientX - touchStart.x;
      const dy = touch.clientY - touchStart.y;
      touchStart = null;
      if (Math.abs(dx) > 52 && Math.abs(dx) > Math.abs(dy) * 1.35) step(dx < 0 ? 1 : -1);
    },
    { passive: true }
  );
}
