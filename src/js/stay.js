import gsap from 'gsap';

/**
 * PG pricing tabs: Double Sharing / Triple Sharing with an animated underline,
 * keyboard support, crossfading room photo and panel entrance.
 */
export function initStay(reduced) {
  const root = document.querySelector('[data-pg]');
  if (!root) return;

  const tabs = Array.from(root.querySelectorAll('[data-pg-tab]'));
  const panels = Array.from(root.querySelectorAll('[data-pg-panel]'));
  const figures = Array.from(root.querySelectorAll('[data-pg-media]'));
  const line = root.querySelector('[data-pg-tab-line]');
  const tablist = root.querySelector('[role="tablist"]');
  if (!tabs.length || !panels.length) return;

  let activeKey = tabs.find((tab) => tab.classList.contains('is-active'))?.dataset.pgTab || tabs[0].dataset.pgTab;

  function moveLine(key, animate = true) {
    if (!line) return;
    const tab = tabs.find((item) => item.dataset.pgTab === key);
    if (!tab) return;
    const x = tab.offsetLeft;
    const width = tab.offsetWidth;

    if (reduced || !animate) {
      gsap.set(line, { x, width });
    } else {
      gsap.to(line, { x, width, duration: 0.55, ease: 'power3.out', overwrite: true });
    }
  }

  function activate(key, { focusTab = false } = {}) {
    if (!tabs.some((tab) => tab.dataset.pgTab === key) || key === activeKey) return;
    activeKey = key;

    tabs.forEach((tab) => {
      const on = tab.dataset.pgTab === key;
      tab.classList.toggle('is-active', on);
      tab.setAttribute('aria-selected', String(on));
      tab.tabIndex = on ? 0 : -1;
      if (on && focusTab) tab.focus();
    });

    panels.forEach((panel) => {
      const on = panel.dataset.pgPanel === key;
      panel.hidden = !on;
      panel.classList.toggle('is-active', on);

      if (on) {
        if (!reduced) {
          panel.classList.remove('is-entering');
          void panel.offsetWidth;
          panel.classList.add('is-entering');
          panel.addEventListener('animationend', () => panel.classList.remove('is-entering'), { once: true });
        }
        const img = root.querySelector(`[data-pg-media="${key}"] img`);
        if (img && !img.complete) img.loading = 'eager';
      }
    });

    figures.forEach((fig) => {
      fig.classList.toggle('is-active', fig.dataset.pgMedia === key);
    });

    moveLine(key, true);
  }

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => activate(tab.dataset.pgTab));

    tab.addEventListener('keydown', (e) => {
      const index = tabs.indexOf(tab);
      let next = null;

      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = tabs[(index + 1) % tabs.length];
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = tabs[(index - 1 + tabs.length) % tabs.length];
      else if (e.key === 'Home') next = tabs[0];
      else if (e.key === 'End') next = tabs[tabs.length - 1];

      if (next) {
        e.preventDefault();
        activate(next.dataset.pgTab, { focusTab: true });
      }
    });
  });

  // Keep initial state consistent even if the markup changes later.
  tabs.forEach((tab) => {
    const on = tab.dataset.pgTab === activeKey;
    tab.classList.toggle('is-active', on);
    tab.setAttribute('aria-selected', String(on));
    tab.tabIndex = on ? 0 : -1;
  });
  panels.forEach((panel) => {
    const on = panel.dataset.pgPanel === activeKey;
    panel.hidden = !on;
    panel.classList.toggle('is-active', on);
  });
  figures.forEach((fig) => fig.classList.toggle('is-active', fig.dataset.pgMedia === activeKey));

  const sync = () => moveLine(activeKey, false);
  sync();
  window.addEventListener('resize', sync);
  document.fonts?.ready.then(sync);
  if (tablist && 'ResizeObserver' in window) {
    const observer = new ResizeObserver(sync);
    observer.observe(tablist);
  }
}
