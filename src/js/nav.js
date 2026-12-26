import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

const SECTION_IDS = ['about', 'pg', 'homestay', 'facilities', 'gallery', 'location', 'faq'];

function scrollToTarget(target, { lenis, reduced }) {
  if (!target) return;
  const top = target.id === 'home' ? 0 : window.scrollY + target.getBoundingClientRect().top;

  if (lenis && !reduced) {
    lenis.scrollTo(top, { duration: 1.35 });
  } else {
    window.scrollTo({ top, behavior: reduced ? 'auto' : 'smooth' });
  }

  const base = window.location.pathname + window.location.search;
  window.history.replaceState(null, '', target.id === 'home' ? base : `#${target.id}`);
}

export function initNav({ lenis, reduced }) {
  const header = document.querySelector('[data-header]');
  const progressBar = document.querySelector('[data-scroll-progress]');
  const navLinks = Array.from(document.querySelectorAll('[data-nav-link]'));

  // Footer year
  document.querySelectorAll('[data-year]').forEach((el) => {
    el.textContent = String(new Date().getFullYear());
  });

  // Header state, scroll progress and active nav link
  let ticking = false;
  const update = () => {
    ticking = false;
    const y = window.scrollY || document.documentElement.scrollTop || 0;
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const progress = Math.min(1, Math.max(0, y / max));

    header?.classList.toggle('is-scrolled', y > 40);
    if (progressBar) progressBar.style.transform = `scaleX(${progress})`;

    let current = '';
    const probe = y + window.innerHeight * 0.32;
    SECTION_IDS.forEach((id) => {
      const el = document.getElementById(id);
      if (el && el.offsetTop <= probe) current = id;
    });

    navLinks.forEach((link) => {
      const active = link.getAttribute('href') === `#${current}`;
      link.classList.toggle('is-active', active);
      if (active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  };
  const requestUpdate = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(update);
  };
  window.addEventListener('scroll', requestUpdate, { passive: true });
  window.addEventListener('resize', requestUpdate);
  ScrollTrigger.addEventListener('refresh', requestUpdate);
  update();

  /* ------------------------------------------------------------------------
     Mobile menu
     ---------------------------------------------------------------------- */
  const menu = document.querySelector('[data-mobile-menu]');
  const toggle = document.querySelector('[data-menu-toggle]');
  const toggleLabel = document.querySelector('[data-menu-toggle-label]');
  const menuLinks = menu ? Array.from(menu.querySelectorAll('.mobile-menu__nav a')) : [];
  const menuFooter = menu?.querySelector('.mobile-menu__footer');
  const menuEyebrow = menu?.querySelector('.mobile-menu__inner > .eyebrow');
  let menuOpen = false;
  let menuTl = null;

  const setMenuLabel = (open) => {
    if (!toggle) return;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    if (toggleLabel) toggleLabel.textContent = open ? 'Close' : 'Menu';
  };

  function openMenu() {
    if (!menu || !toggle || menuOpen) return;
    menuOpen = true;
    setMenuLabel(true);
    menu.setAttribute('aria-hidden', 'false');
    header?.classList.add('is-menu-open');
    document.body.classList.add('is-locked');
    lenis?.stop();
    menuTl?.kill();

    if (reduced) {
      menu.style.visibility = 'visible';
      menu.style.opacity = '1';
      menu.style.clipPath = 'inset(0% 0% 0% 0%)';
      menuLinks.forEach((link) => {
        link.style.opacity = '1';
        link.style.transform = 'none';
      });
      if (menuFooter) {
        menuFooter.style.opacity = '1';
        menuFooter.style.visibility = 'visible';
      }
    } else {
      menuTl = gsap.timeline();
      menuTl
        .set(menu, { visibility: 'visible' })
        .to(menu, { opacity: 1, clipPath: 'inset(0% 0% 0% 0%)', duration: 0.8, ease: 'power4.inOut' }, 0)
        .fromTo(menuEyebrow, { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.5, ease: 'power2.out' }, 0.22)
        .fromTo(
          menuLinks,
          { opacity: 0, y: 26 },
          { opacity: 1, y: 0, duration: 0.65, ease: 'power3.out', stagger: 0.055 },
          0.28
        )
        .fromTo(menuFooter, { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.6, ease: 'power3.out' }, 0.5);
    }

    window.setTimeout(() => {
      if (menuOpen) menuLinks[0]?.focus({ preventScroll: true });
    }, reduced ? 0 : 420);
  }

  function closeMenu({ restoreFocus = true } = {}) {
    if (!menu || !toggle || !menuOpen) return;
    menuOpen = false;
    setMenuLabel(false);
    menu.setAttribute('aria-hidden', 'true');
    header?.classList.remove('is-menu-open');
    document.body.classList.remove('is-locked');
    lenis?.start();
    menuTl?.kill();

    if (reduced) {
      menu.style.visibility = 'hidden';
      menu.style.opacity = '0';
      menu.style.clipPath = 'inset(0% 0% 100% 0%)';
      menuLinks.forEach((link) => {
        link.style.opacity = '';
        link.style.transform = '';
      });
    } else {
      menuTl = gsap.timeline({
        onComplete: () => {
          gsap.set(menu, { visibility: 'hidden' });
        },
      });
      menuTl
        .to(menuLinks, { opacity: 0, y: 14, duration: 0.28, stagger: 0.025, ease: 'power2.in' }, 0)
        .to([menuEyebrow, menuFooter], { autoAlpha: 0, duration: 0.22, ease: 'power1.in' }, 0)
        .to(menu, { opacity: 0, clipPath: 'inset(0% 0% 100% 0%)', duration: 0.62, ease: 'power4.inOut' }, 0.05);
    }

    if (restoreFocus) toggle.focus({ preventScroll: true });
  }

  toggle?.addEventListener('click', () => {
    if (menuOpen) closeMenu();
    else openMenu();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menuOpen) {
      closeMenu();
      return;
    }
    if (e.key !== 'Tab' || !menuOpen || !menu) return;

    const focusables = Array.from(menu.querySelectorAll('a[href], button:not([disabled])'));
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];

    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  });

  const desktopQuery = window.matchMedia('(min-width: 1121px)');
  desktopQuery.addEventListener('change', (e) => {
    if (e.matches && menuOpen) closeMenu({ restoreFocus: false });
  });

  /* ------------------------------------------------------------------------
     Smooth anchor navigation (works with Lenis, menu and reduced motion)
     ---------------------------------------------------------------------- */
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href]');
    if (!link) return;

    const href = link.getAttribute('href');
    if (!href || href.charAt(0) !== '#' || href === '#') return;
    if (link.classList.contains('skip-link')) return;
    if (link.closest('[data-lightbox-modal]')) return;

    const target = href.length > 1 ? document.getElementById(href.slice(1)) : null;
    if (!target) return;

    e.preventDefault();
    const insideMenu = Boolean(link.closest('[data-mobile-menu]'));

    if (insideMenu) {
      closeMenu({ restoreFocus: false });
      if (reduced) scrollToTarget(target, { lenis, reduced });
      else window.setTimeout(() => scrollToTarget(target, { lenis, reduced }), 140);
    } else {
      if (menuOpen) closeMenu({ restoreFocus: false });
      scrollToTarget(target, { lenis, reduced });
    }
  });
}
