import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

/**
 * Navigation transitions: every same-page navigation link runs a branded
 * curtain entrance over the current view, jumps to the destination while the
 * curtain covers the screen, then lifts the curtain while the destination
 * heading rises into place. This replaces the long scroll animation with a
 * deliberate "arrive at the section" moment.
 */

const HOME = { num: 'Dehradun', name: 'Himani Villa', note: 'PG & Homestay · Rajeshwar Nagar' };

const FALLBACK_LABELS = {
  home: HOME,
  about: { num: '01', name: 'The Feeling' },
  why: { num: '02', name: 'Why Himani' },
  pg: { num: '03', name: 'PG Accommodation' },
  homestay: { num: '04', name: 'Homestay' },
  facilities: { num: '05', name: 'Facilities' },
  gallery: { num: '06', name: 'A Look Around' },
  location: { num: '07', name: 'Find Us' },
  faq: { num: '08', name: 'Good to Know' },
};

function buildVeil() {
  const veil = document.createElement('div');
  veil.className = 'nav-veil';
  veil.dataset.navVeil = '';
  veil.setAttribute('aria-hidden', 'true');
  veil.innerHTML = `
    <svg class="nav-veil__art" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <circle cx="1180" cy="190" r="210" />
      <circle cx="1180" cy="190" r="120" />
      <path d="M-60 740 L190 560 L320 668 L500 430 L690 668 L850 520 L1040 700 L1210 480 L1500 720" />
      <path d="M-60 830 C220 780 420 812 640 770 C880 724 1080 786 1300 742 C1380 726 1430 730 1500 714" />
    </svg>
    <div class="nav-veil__inner">
      <span class="nav-veil__eyebrow"><i aria-hidden="true"></i><span data-veil-note>Himani Villa · Dehradun</span></span>
      <div class="nav-veil__title" aria-hidden="true">
        <span class="nav-veil__num" data-veil-num>01</span>
        <span class="nav-veil__name-mask"><span class="nav-veil__name" data-veil-name>The Feeling</span></span>
      </div>
      <div aria-hidden="true">
        <div class="nav-veil__rule"><span data-veil-rule></span></div>
        <span class="nav-veil__foot">Himani Villa PG &amp; Homestay · Dehradun</span>
      </div>
    </div>
  `;
  document.body.appendChild(veil);
  return veil;
}

function getDestination(target) {
  const fallback = FALLBACK_LABELS[target.id];
  const meta = target.querySelector('.section-meta');
  const num = meta?.querySelector('.section-meta__num')?.textContent.trim();
  const name = meta?.querySelector('.section-meta__title')?.textContent.trim();

  if (target.id === 'home' || !num || !name) {
    const entry = fallback || { num: 'Section', name: target.id };
    return { num: entry.num, name: entry.name, note: entry.note || 'Himani Villa · Dehradun' };
  }

  return { num, name, note: 'Himani Villa · PG & Homestay' };
}

function focusTarget(target) {
  if (target.id === 'home') {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    return;
  }
  if (!target.hasAttribute('tabindex')) {
    target.setAttribute('tabindex', '-1');
    target.addEventListener('blur', () => target.removeAttribute('tabindex'), { once: true });
  }
  target.focus({ preventScroll: true });
}

export function initTransitions({ lenis, reduced, closeMenu }) {
  const veil = reduced ? null : buildVeil();
  const parts = veil
    ? {
        note: veil.querySelector('[data-veil-note]'),
        num: veil.querySelector('[data-veil-num]'),
        name: veil.querySelector('[data-veil-name]'),
        rule: veil.querySelector('[data-veil-rule]'),
        foot: veil.querySelector('.nav-veil__foot'),
      }
    : null;

  let active = false;
  let timeline = null;

  function jumpTo(target) {
    const top = target.id === 'home' ? 0 : window.scrollY + target.getBoundingClientRect().top;

    if (lenis) {
      lenis.resize();
      lenis.scrollTo(top, { immediate: true, force: true });
    } else {
      window.scrollTo(0, top);
    }
    ScrollTrigger.update();

    const base = window.location.pathname + window.location.search;
    window.history.replaceState(null, '', target.id === 'home' ? base : `#${target.id}`);
    focusTarget(target);
  }

  function playVeil(target) {
    active = true;
    timeline?.kill();

    const destination = getDestination(target);
    parts.num.textContent = destination.num;
    parts.name.textContent = destination.name;
    parts.note.textContent = destination.note;

    veil.classList.add('is-active');
    veil.setAttribute('aria-hidden', 'false');
    document.documentElement.classList.add('is-navigating');
    lenis?.stop();

    let lines = [];

    gsap.set(veil, { autoAlpha: 1, clipPath: 'inset(100% 0% 0% 0%)' });
    gsap.set([parts.num, parts.note, parts.foot], { autoAlpha: 0, y: 18 });
    gsap.set(parts.name, { yPercent: 112 });
    gsap.set(parts.rule, { scaleX: 0 });

    const enter = 0.54;
    const liftAt = enter + 0.1;

    timeline = gsap.timeline({
      defaults: { overwrite: 'auto' },
      onComplete: () => {
        active = false;
        timeline = null;
        veil.classList.remove('is-active');
        veil.setAttribute('aria-hidden', 'true');
        document.documentElement.classList.remove('is-navigating');
        gsap.set(veil, { autoAlpha: 0, clipPath: 'inset(100% 0% 0% 0%)' });
        lenis?.start();
      },
    });

    // 1. Curtain rises over the current view and presents the destination.
    timeline
      .to(veil, { clipPath: 'inset(0% 0% 0% 0%)', duration: enter, ease: 'power4.inOut' }, 0)
      .to(parts.name, { yPercent: 0, duration: 0.6, ease: 'power4.out' }, 0.14)
      .to([parts.num, parts.note, parts.foot], { autoAlpha: 1, y: 0, duration: 0.42, ease: 'power2.out', stagger: 0.05 }, 0.18)
      .to(parts.rule, { scaleX: 1, duration: 0.5, ease: 'power2.inOut' }, 0.18)
      // 2. Hidden behind the curtain: jump to the destination and set up its entrance.
      .add(() => {
        jumpTo(target);
        lines = gsap.utils.toArray(target.querySelectorAll('.split-line'));
        if (lines.length) gsap.set(lines, { yPercent: 112 });
      }, enter)
      // 3. Curtain lifts while the destination heading rises into place.
      .add(() => {
        if (lines.length) {
          gsap.fromTo(
            lines,
            { yPercent: 112 },
            { yPercent: 0, duration: 1.05, ease: 'power4.out', stagger: 0.08, overwrite: 'auto' }
          );
        } else if (target.id === 'home') {
          const inner = target.querySelector('.hero__inner');
          if (inner) {
            gsap.fromTo(
              inner,
              { y: 32, autoAlpha: 0 },
              { y: 0, autoAlpha: 1, duration: 0.9, ease: 'power3.out', clearProps: 'transform,opacity,visibility', overwrite: 'auto' }
            );
          }
        }
      }, liftAt - 0.02)
      .to(parts.name, { yPercent: -112, duration: 0.42, ease: 'power3.in' }, liftAt)
      .to([parts.num, parts.note, parts.foot, parts.rule], { autoAlpha: 0, duration: 0.26, ease: 'power1.in' }, liftAt)
      .to(veil, { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.76, ease: 'power4.inOut' }, liftAt + 0.04);
  }

  document.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    const link = event.target.closest('a[href]');
    if (!link) return;

    const href = link.getAttribute('href');
    if (!href || href.charAt(0) !== '#' || href === '#') return;
    if (link.classList.contains('skip-link')) return;
    if (link.closest('[data-lightbox-modal]')) return;
    if (link.target && link.target !== '_self') return;

    const target = href.length > 1 ? document.getElementById(href.slice(1)) : null;
    if (!target) return;

    event.preventDefault();
    if (active) return;

    const insideMenu = Boolean(link.closest('[data-mobile-menu]'));
    if (insideMenu) closeMenu?.({ restoreFocus: false, immediate: true });

    if (reduced || !veil) {
      jumpTo(target);
      return;
    }

    playVeil(target);
  });
}
