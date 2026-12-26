import { imageManifest } from './image-manifest.js';

/**
 * Applies the tiny blur-up previews generated at build time and fades each
 * photo in once it has actually decoded. Works with lazy-loaded images too.
 */
export function initImages() {
  const images = document.querySelectorAll('img[data-lqip]');

  images.forEach((img) => {
    const entry = imageManifest[img.dataset.lqip];
    const frame = img.closest('.img-frame');

    if (frame && entry?.lqip) {
      frame.style.backgroundImage = `url("${entry.lqip}")`;
    }

    const reveal = () => {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => img.classList.add('is-loaded'));
      });
    };

    if (img.complete && img.naturalWidth > 0) {
      reveal();
    } else {
      img.addEventListener('load', reveal, { once: true });
      img.addEventListener('error', reveal, { once: true });
    }
  });
}
