import { buildWhatsAppLink } from './config.js';

/**
 * Fills every [data-whatsapp] link with a click-to-chat URL built from
 * the central config. Keeps booking in one place and one channel only.
 */
export function initWhatsApp() {
  const links = document.querySelectorAll('[data-whatsapp]');
  links.forEach((link) => {
    const key = link.dataset.whatsapp || 'general';
    link.href = buildWhatsAppLink(key);
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
  });
}
