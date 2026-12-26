/**
 * Accessible single-open FAQ accordion. The open/close motion is handled by
 * the CSS grid-rows transition, so no height measuring is required.
 */
export function initFaq() {
  const root = document.querySelector('[data-faq]');
  if (!root) return;

  const items = Array.from(root.querySelectorAll('.faq-item'));

  const setOpen = (item, open) => {
    const trigger = item.querySelector('.faq-item__trigger');
    const panel = item.querySelector('.faq-item__panel');
    item.classList.toggle('is-open', open);
    trigger?.setAttribute('aria-expanded', String(open));
    if (panel) {
      panel.inert = !open;
      panel.setAttribute('aria-hidden', String(!open));
    }
  };

  items.forEach((item) => {
    setOpen(item, item.classList.contains('is-open'));
    const trigger = item.querySelector('.faq-item__trigger');
    trigger?.addEventListener('click', () => {
      const isOpen = item.classList.contains('is-open');
      if (isOpen) {
        setOpen(item, false);
      } else {
        items.forEach((other) => setOpen(other, other === item));
      }
    });
  });
}
