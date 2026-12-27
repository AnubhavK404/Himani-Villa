import { chromium } from 'playwright-core';

const URL = process.env.QA_URL || 'http://127.0.0.1:5173/';
const CHROME = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';

const browser = await chromium.launch({ executablePath: CHROME, headless: true });
const results = [];
const check = (name, pass, detail = '') => {
  results.push({ name, pass, detail });
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail ? `  ->  ${detail}` : ''}`);
};

async function openPage(options) {
  const context = await browser.newContext(options);
  const page = await context.newPage();
  const errors = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(URL, { waitUntil: 'domcontentloaded' });
  return { context, page, errors };
}

const waitIntro = (page) => page.waitForFunction(() => !document.body.classList.contains('is-loading'), null, { timeout: 15000 });

// Scroll into the middle of the pinned facilities run and measure the card
// stack: the viewport must not squeeze the cards and the CTA must sit fully
// inside its own card, above the pin footer.
const measureFacilities = (page) =>
  page.evaluate(async () => {
    const section = document.getElementById('facilities');
    const pin = section.querySelector('.facilities__pin');
    window.scrollTo(0, pin.getBoundingClientRect().top + window.scrollY + window.innerHeight * 2.5);
    await new Promise((r) => setTimeout(r, 700));
    const rect = (el) => {
      const b = el.getBoundingClientRect();
      return { top: Math.round(b.top), bottom: Math.round(b.bottom), height: Math.round(b.height) };
    };
    const vp = section.querySelector('.facilities__viewport');
    const title = section.querySelector('.facilities__title-row h2');
    const cta = section.querySelector('.facility--cta');
    const inner = cta.querySelector('.facility__inner');
    const ctaBlock = cta.querySelector('.facility__cta');
    const btn = cta.querySelector('.btn');
    const foot = section.querySelector('.facilities__foot');
    const first = section.querySelector('[data-facilities-track] .facility');
    return {
      pinTop: Math.round(pin.getBoundingClientRect().top),
      pinH: Math.round(pin.getBoundingClientRect().height),
      vh: window.innerHeight,
      h2Lines: Math.round(title.getBoundingClientRect().height / parseFloat(getComputedStyle(title).lineHeight)),
      vpH: Math.round(vp.getBoundingClientRect().height),
      cardH: Math.round(cta.getBoundingClientRect().height),
      firstH: Math.round(first.getBoundingClientRect().height),
      innerOverflow: inner.scrollHeight - inner.clientHeight,
      ctaBlockOverflow: ctaBlock.scrollHeight - ctaBlock.clientHeight,
      btnBottom: Math.round(btn.getBoundingClientRect().bottom),
      ctaBottom: Math.round(cta.getBoundingClientRect().bottom),
      footBottom: Math.round(foot.getBoundingClientRect().bottom),
      firstBottom: Math.round(first.getBoundingClientRect().bottom),
      vpBottom: Math.round(vp.getBoundingClientRect().bottom),
    };
  });

const facilitiesFitOk = (m, { allowWrappedTitle = false } = {}) =>
  m.pinTop === 0 &&
  Math.abs(m.pinH - m.vh) <= 1 &&
  (allowWrappedTitle || m.h2Lines <= 2) &&
  m.vpH === m.cardH &&
  m.firstH === m.cardH &&
  m.innerOverflow <= 0 &&
  m.ctaBlockOverflow <= 0 &&
  m.btnBottom <= m.ctaBottom - 10 &&
  m.footBottom <= m.vh &&
  m.firstBottom <= m.vpBottom;

/* ------------------------------------------------------------------ desktop */
{
  const { context, page, errors } = await openPage({ viewport: { width: 1440, height: 900 } });
  await waitIntro(page);
  await page.waitForTimeout(900);

  // Cookie notice: session-only dismissal and footer settings management
  const cookiePanel = page.locator('[data-cookie-panel]');
  const cookieStart = await cookiePanel.evaluate((panel) => {
    const rect = panel.getBoundingClientRect();
    return {
      visible: !panel.hidden,
      bottomRight: rect.right > window.innerWidth - 440 && rect.bottom > window.innerHeight - 440,
      hasChoice: document.cookie.includes('himani_cookie_notice='),
    };
  });
  check('Cookie notice appears bottom-right on a fresh visit', cookieStart.visible && cookieStart.bottomRight && !cookieStart.hasChoice, JSON.stringify(cookieStart));

  await page.click('[data-cookie-accept]');
  const cookieSaved = await page.evaluate(() => document.cookie.includes('himani_cookie_notice=seen'));
  const storedCookies = await context.cookies(URL);
  const noticeCookie = storedCookies.find((cookie) => cookie.name === 'himani_cookie_notice');
  check('Cookie notice choice is saved for this browser session', cookieSaved && noticeCookie?.expires === -1, JSON.stringify(noticeCookie));

  await page.reload({ waitUntil: 'domcontentloaded' });
  await waitIntro(page);
  const hiddenAfterReload = await page.locator('[data-cookie-panel]').evaluate((panel) => panel.hidden);
  check('Cookie notice stays dismissed after reload in the same session', hiddenAfterReload);

  await page.locator('[data-cookie-open]').evaluate((button) => button.click());
  const detailsOpened = await page.locator('[data-cookie-details]').isVisible();
  check('Footer cookie settings opens the details', detailsOpened);
  await page.click('[data-cookie-clear]');
  const choiceCleared = await page.evaluate(() => !document.cookie.includes('himani_cookie_notice='));
  check('Cookie settings can clear the saved choice', choiceCleared);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await waitIntro(page);
  const visibleAfterClear = await page.locator('[data-cookie-panel]').evaluate((panel) => !panel.hidden);
  check('Cookie notice appears again after clearing the choice', visibleAfterClear);
  await page.click('[data-cookie-accept]');

  // WhatsApp links
  const wa = await page.evaluate(() => {
    const links = [...document.querySelectorAll('[data-whatsapp]')];
    return {
      count: links.length,
      keys: [...new Set(links.map((a) => a.dataset.whatsapp))].sort(),
      allValid: links.every((a) => a.href.startsWith('https://wa.me/') && a.href.includes('?text=') && a.target === '_blank'),
      tel: document.querySelectorAll('a[href^="tel:"]').length,
    };
  });
  check('WhatsApp links generated from config', wa.count >= 8 && wa.allValid, `${wa.count} links, keys: ${wa.keys.join(', ')}`);
  check('No phone call (tel:) links remain', wa.tel === 0, `tel links: ${wa.tel}`);

  // No horizontal overflow
  const overflow = await page.evaluate(() => ({
    scrollW: document.documentElement.scrollWidth,
    innerW: window.innerWidth,
  }));
  check('No horizontal overflow on desktop', overflow.scrollW <= overflow.innerW, `${overflow.scrollW} <= ${overflow.innerW}`);

  // The mouse-following cursor stays removed; the native cursor is used.
  const nativeCursor = await page.evaluate(() => ({
    markup: Boolean(document.querySelector('[data-cursor-root]')),
    class: document.documentElement.classList.contains('has-custom-cursor'),
    bodyCursor: getComputedStyle(document.body).cursor,
  }));
  check('No custom mouse-following cursor is installed', !nativeCursor.markup && !nativeCursor.class && nativeCursor.bodyCursor !== 'none', JSON.stringify(nativeCursor));

  // Desktop nav click: branded curtain transition into #pg (no long scroll)
  await page.click('.site-header__nav--left a[href="#pg"]');
  await page.waitForTimeout(200);
  const veilMid = await page.evaluate(() => {
    const veil = document.querySelector('[data-nav-veil]');
    if (!veil) return { exists: false };
    const cs = getComputedStyle(veil);
    return {
      exists: true,
      active: veil.classList.contains('is-active'),
      visible: cs.visibility === 'visible',
      clip: cs.clipPath,
      name: veil.querySelector('[data-veil-name]')?.textContent,
      navigating: document.documentElement.classList.contains('is-navigating'),
      stillAtTop: window.scrollY < 10,
      lenisStopped: document.documentElement.classList.contains('lenis-stopped'),
    };
  });
  check(
    'Nav button plays the curtain entrance before moving',
    veilMid.exists && veilMid.active && veilMid.visible && veilMid.clip !== 'none' && veilMid.navigating && veilMid.stillAtTop && veilMid.lenisStopped && veilMid.name === 'PG Accommodation',
    JSON.stringify(veilMid)
  );
  await page.waitForFunction(() => !document.documentElement.classList.contains('is-navigating'), null, { timeout: 5000 });
  await page.waitForTimeout(650);
  const veilDone = await page.evaluate(() => {
    const veil = document.querySelector('[data-nav-veil]');
    const cs = getComputedStyle(veil);
    const title = document.getElementById('pg-title');
    return {
      veiled: cs.visibility === 'visible' && cs.opacity !== '0',
      top: Math.round(document.getElementById('pg').getBoundingClientRect().top),
      hash: location.hash,
      focus: document.activeElement?.id,
      lines: [...title.querySelectorAll('.split-line')].map((line) => getComputedStyle(line).transform),
      lenisStopped: document.documentElement.classList.contains('lenis-stopped'),
    };
  });
  const linesLanded = veilDone.lines.length > 0 && veilDone.lines.every((t) => t === 'none' || /^matrix\(1, 0, 0, 1, 0(?:\.0+)?, 0(?:\.0+)?\)$/.test(t));
  check(
    'Curtain lifts on the destination with its heading settled',
    !veilDone.veiled && Math.abs(veilDone.top) <= 2 && veilDone.hash === '#pg' && veilDone.focus === 'pg' && !veilDone.lenisStopped && linesLanded,
    JSON.stringify(veilDone)
  );

  const pgTop = veilDone.top;
  check('Header nav lands at #pg', Math.abs(pgTop) <= 2, `#pg top at ${pgTop}px`);
  const activeNav = await page.evaluate(() => document.querySelector('[data-nav-link].is-active')?.getAttribute('href'));
  check('Active nav link follows scroll', activeNav === '#pg', `active: ${activeNav}`);

  // Why visual swap
  const whyAt = async (offset) => {
    await page.evaluate((y) => {
      const el = document.querySelector('#why');
      window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY + y);
    }, offset);
    await page.waitForTimeout(1100);
    return page.evaluate(() => ({
      item: document.querySelector('[data-why-item].is-active')?.dataset.index ?? null,
      visual: document.querySelector('[data-why-visual].is-active')?.dataset.whyVisual ?? null,
      index: document.querySelector('[data-why-index]')?.textContent,
      caption: document.querySelector('[data-why-caption]')?.textContent,
      count: document.querySelectorAll('[data-why-item].is-active').length,
    }));
  };
  const w1 = await whyAt(300);
  const w2 = await whyAt(800);
  const w3 = await whyAt(1300);
  const w4 = await whyAt(1800);
  check('Why sticky visual starts at 01', w1.item === '0' && w1.visual === '0', JSON.stringify(w1));
  check('Why sticky visual swaps to 02', w2.item === '1' && w2.visual === '1', JSON.stringify(w2));
  check('Why sticky visual swaps to 03', w3.item === '2' && w3.visual === '2', JSON.stringify(w3));
  check('Why sticky visual swaps to 04', w4.item === '3' && w4.visual === '3' && w4.count === 1, JSON.stringify(w4));

  // Desktop facilities: heading stays on two lines and the card, CTA button
  // and footer all fit inside the pinned viewport.
  const facFit = await measureFacilities(page);
  check('Desktop facilities: last slide CTA is fully inside its card', facilitiesFitOk(facFit), JSON.stringify(facFit));

  // Tabs: pointer + keyboard
  await page.evaluate(() => document.getElementById('pg').scrollIntoView());
  await page.waitForTimeout(600);
  await page.click('[data-pg-tab="triple"]');
  await page.waitForTimeout(700);
  const tab1 = await page.evaluate(() => ({
    selected: document.querySelector('[data-pg-tab][aria-selected="true"]')?.dataset.pgTab,
    tripleHidden: document.querySelector('[data-pg-panel="triple"]').hidden,
    doubleHidden: document.querySelector('[data-pg-panel="double"]').hidden,
    media: document.querySelector('[data-pg-media].is-active')?.dataset.pgMedia,
  }));
  check('PG tab click switches panel + photo', tab1.selected === 'triple' && !tab1.tripleHidden && tab1.doubleHidden && tab1.media === 'triple', JSON.stringify(tab1));

  await page.focus('[data-pg-tab="triple"]');
  await page.keyboard.press('ArrowLeft');
  await page.waitForTimeout(500);
  const tab2 = await page.evaluate(() => ({
    selected: document.querySelector('[data-pg-tab][aria-selected="true"]')?.dataset.pgTab,
    focused: document.activeElement?.dataset?.pgTab,
  }));
  check('PG tabs support ArrowLeft keyboard', tab2.selected === 'double' && tab2.focused === 'double', JSON.stringify(tab2));

  // FAQ accordion
  await page.evaluate(() => document.getElementById('faq').scrollIntoView());
  await page.waitForTimeout(500);
  await page.click('#faq-trigger-2');
  await page.waitForTimeout(500);
  await page.click('#faq-trigger-4');
  await page.waitForTimeout(500);
  const faq = await page.evaluate(() =>
    [...document.querySelectorAll('.faq-item')].map((i) => ({
      open: i.classList.contains('is-open'),
      expanded: i.querySelector('.faq-item__trigger').getAttribute('aria-expanded'),
    }))
  );
  check(
    'FAQ keeps a single item open',
    faq.filter((f) => f.open).length === 1 && faq[3].open && faq[1].expanded === 'false',
    JSON.stringify(faq.map((f) => f.open))
  );

  // Gallery lightbox
  await page.evaluate(() => document.getElementById('gallery').scrollIntoView());
  await page.waitForTimeout(500);
  const firstTrigger = page.locator('[data-lightbox]').first();
  await firstTrigger.focus();
  await page.keyboard.press('Enter');
  await page.waitForTimeout(800);
  const lb1 = await page.evaluate(() => ({
    open: document.querySelector('[data-lightbox-modal]').classList.contains('is-open'),
    count: document.querySelector('[data-lightbox-count]').textContent,
    src: document.querySelector('[data-lightbox-img]').getAttribute('src'),
    locked: document.body.classList.contains('is-locked'),
  }));
  check('Lightbox opens from keyboard', lb1.open && lb1.count === '01 / 06' && lb1.src.includes('-2000.webp') && lb1.locked, JSON.stringify(lb1));
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(300);
  await page.keyboard.press('ArrowLeft');
  await page.waitForTimeout(300);
  await page.keyboard.press('ArrowLeft');
  await page.waitForTimeout(300);
  const lb2 = await page.locator('[data-lightbox-count]').textContent();
  check('Lightbox wraps with arrow keys', lb2 === '06 / 06', lb2);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(500);
  const lb3 = await page.evaluate(() => ({
    open: document.querySelector('[data-lightbox-modal]').classList.contains('is-open'),
    focusOnTrigger: document.activeElement?.hasAttribute('data-lightbox'),
  }));
  check('Lightbox closes on Escape and returns focus', !lb3.open && lb3.focusOnTrigger, JSON.stringify(lb3));

  // All images decoded
  await page.evaluate(async () => {
    const step = window.innerHeight * 0.8;
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 60));
    }
  });
  await page.waitForTimeout(1500);
  const imgs = await page.evaluate(() => {
    // Images hidden with display:none (the mobile-only inline copies of the
    // "why" photos) are never requested on desktop, so only check painted ones.
    const all = [...document.querySelectorAll('img')].filter((i) => i.getClientRects().length > 0);
    return {
      total: all.length,
      broken: all.filter((i) => !i.complete || i.naturalWidth === 0).map((i) => i.getAttribute('src')),
      faded: all.filter((i) => i.classList.contains('is-loaded')).length,
    };
  });
  check('All images load (including lightbox sources)', imgs.broken.length === 0, `${imgs.total} images, ${imgs.faded} faded in, broken: ${imgs.broken.join(', ') || 'none'}`);

  // Footer year
  const year = await page.evaluate(() => document.querySelector('[data-year]')?.textContent);
  check('Footer year is current', year === String(new Date().getFullYear()), year);

  check('No console errors on desktop', errors.length === 0, errors.join(' | '));
  await context.close();
}

/* ------------------------------------------------------------------- mobile */
{
  const { context, page, errors } = await openPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 1,
  });
  await waitIntro(page);
  await page.waitForTimeout(800);

  const overflow = await page.evaluate(() => ({ scrollW: document.documentElement.scrollWidth, innerW: window.innerWidth }));
  check('No horizontal overflow on mobile (390px)', overflow.scrollW <= overflow.innerW, `${overflow.scrollW} <= ${overflow.innerW}`);

  const mapFit = await page.locator('.location__map iframe').evaluate((frame) => {
    const map = frame.parentElement.getBoundingClientRect();
    const iframe = frame.getBoundingClientRect();
    return {
      fillsContainer: Math.abs(map.width - iframe.width - 2) < 1 && Math.abs(map.height - iframe.height - 2) < 1,
      position: getComputedStyle(frame).position,
      filter: getComputedStyle(frame).filter,
    };
  });
  check('Mobile map iframe fills its frame without a compositing filter', mapFit.fillsContainer && mapFit.position === 'absolute' && mapFit.filter === 'none', JSON.stringify(mapFit));

  // Mobile menu
  await page.click('[data-menu-toggle]');
  await page.waitForTimeout(1000);
  const menuOpen = await page.evaluate(() => ({
    visible: getComputedStyle(document.querySelector('[data-mobile-menu]')).visibility === 'visible',
    expanded: document.querySelector('[data-menu-toggle]').getAttribute('aria-expanded'),
    bodyLocked: document.body.classList.contains('is-locked'),
    focused: document.activeElement?.closest('[data-mobile-menu]') !== null,
  }));
  check('Mobile menu opens, locks scroll, moves focus', menuOpen.visible && menuOpen.expanded === 'true' && menuOpen.bodyLocked && menuOpen.focused, JSON.stringify(menuOpen));

  await page.keyboard.press('Escape');
  await page.waitForTimeout(800);
  const menuClosed = await page.evaluate(() => ({
    visible: getComputedStyle(document.querySelector('[data-mobile-menu]')).visibility === 'visible',
    expanded: document.querySelector('[data-menu-toggle]').getAttribute('aria-expanded'),
    bodyLocked: document.body.classList.contains('is-locked'),
    focusOnToggle: document.activeElement?.hasAttribute('data-menu-toggle'),
  }));
  check('Mobile menu closes on Escape and restores focus', !menuClosed.visible && menuClosed.expanded === 'false' && !menuClosed.bodyLocked && menuClosed.focusOnToggle, JSON.stringify(menuClosed));

  // Menu link navigation: the menu closes at once, the same curtain entrance
  // plays over the page, then the destination heading rises into place.
  await page.click('[data-menu-toggle]');
  await page.waitForTimeout(900);
  await page.click('.mobile-menu__nav a[href="#homestay"]');
  await page.waitForTimeout(230);
  const mVeil = await page.evaluate(() => {
    const veil = document.querySelector('[data-nav-veil]');
    const menu = document.querySelector('[data-mobile-menu]');
    return {
      active: veil?.classList.contains('is-active'),
      visible: veil ? getComputedStyle(veil).visibility === 'visible' : false,
      name: veil?.querySelector('[data-veil-name]')?.textContent,
      navigating: document.documentElement.classList.contains('is-navigating'),
      menuHidden: getComputedStyle(menu).visibility === 'hidden',
      locked: document.body.classList.contains('is-locked'),
      stillAtTop: window.scrollY < 10,
    };
  });
  check(
    'Mobile menu link plays the curtain entrance and closes the menu immediately',
    mVeil.active && mVeil.visible && mVeil.navigating && mVeil.menuHidden && !mVeil.locked && mVeil.stillAtTop && mVeil.name === 'Homestay',
    JSON.stringify(mVeil)
  );
  await page.waitForFunction(() => !document.documentElement.classList.contains('is-navigating'), null, { timeout: 5000 });
  await page.waitForTimeout(700);
  const afterNav = await page.evaluate(() => {
    const veil = document.querySelector('[data-nav-veil]');
    return {
      top: Math.round(document.getElementById('homestay').getBoundingClientRect().top),
      hash: location.hash,
      focused: document.activeElement?.id,
      lines: [...document.querySelectorAll('#homestay-title .split-line')].map((l) => getComputedStyle(l).transform),
      menuVisible: getComputedStyle(document.querySelector('[data-mobile-menu]')).visibility === 'visible',
      locked: document.body.classList.contains('is-locked'),
      veilVisible: veil ? getComputedStyle(veil).visibility === 'visible' : false,
    };
  });
  const mLinesLanded = afterNav.lines.length > 0 && afterNav.lines.every((t) => t === 'none' || /^matrix\(1, 0, 0, 1, 0(?:\.\d+)?, 0(?:\.\d+)?\)$/.test(t));
  check(
    'Mobile menu link lands on the section with its heading settled',
    Math.abs(afterNav.top) <= 2 && afterNav.hash === '#homestay' && afterNav.focused === 'homestay' && !afterNav.menuVisible && !afterNav.locked && !afterNav.veilVisible && mLinesLanded,
    JSON.stringify(afterNav)
  );

  // Pinned horizontal facilities on mobile: vertical scroll drives the track
  const facStart = await page.evaluate(() => {
    const s = document.getElementById('facilities');
    window.scrollTo(0, s.getBoundingClientRect().top + window.scrollY);
    return { y: Math.round(window.scrollY) };
  });
  await page.waitForTimeout(1100);
  const fac1 = await page.evaluate(() => ({
    current: document.querySelector('[data-facilities-current]').textContent,
    hint: document.querySelector('.facilities__hint').textContent.trim(),
    pinTop: Math.round(document.querySelector('.facilities__pin').getBoundingClientRect().top),
    pinH: Math.round(document.querySelector('.facilities__pin').getBoundingClientRect().height),
    viewH: window.innerHeight,
    spacer: Boolean(document.querySelector('#facilities .pin-spacer')),
  }));
  await page.evaluate(() => window.scrollTo(0, window.scrollY + window.innerHeight * 1.25));
  await page.waitForTimeout(1500);
  const fac2 = await page.evaluate(() => {
    const m = new DOMMatrixReadOnly(getComputedStyle(document.querySelector('[data-facilities-track]')).transform);
    return {
      current: document.querySelector('[data-facilities-current]').textContent,
      translateX: Math.round(m.m41),
      pinTop: Math.round(document.querySelector('.facilities__pin').getBoundingClientRect().top),
    };
  });
  check(
    'Mobile facilities pin and scroll horizontally with the page',
    fac1.spacer && Math.abs(fac1.pinTop) <= 2 && Math.abs(fac1.pinH - fac1.viewH) <= 2 && fac1.current === '01' && fac2.current !== '01' && fac2.translateX < -200 && Math.abs(fac2.pinTop) <= 2,
    `start@${facStart.y}: ${JSON.stringify(fac1)} -> ${JSON.stringify(fac2)}`
  );

  const facRange = await page.evaluate(() => {
    const section = document.getElementById('facilities');
    const viewport = section.querySelector('.facilities__viewport');
    const track = section.querySelector('[data-facilities-track]');
    return {
      start: window.scrollY + section.getBoundingClientRect().top,
      distance: track.scrollWidth - viewport.clientWidth,
      tail: window.innerHeight * 0.24,
    };
  });
  await page.evaluate((end) => window.scrollTo(0, end), facRange.start + facRange.distance + facRange.tail);
  await page.waitForTimeout(100);
  const facLast = await page.evaluate(() => {
    const section = document.getElementById('facilities');
    const cta = section.querySelector('[data-facilities-track]').lastElementChild.getBoundingClientRect();
    const viewport = section.querySelector('.facilities__viewport').getBoundingClientRect();
    const pin = section.querySelector('.facilities__pin').getBoundingClientRect();
    return {
      current: document.querySelector('[data-facilities-current]').textContent,
      ctaInView: cta.left >= viewport.left - 1 && cta.right <= viewport.right + 1,
      pinTop: Math.round(pin.top),
      pinHeight: Math.round(pin.height),
      viewportHeight: window.innerHeight,
    };
  });
  check(
    'Mobile facilities reaches the CTA before the pin releases',
    facLast.current === '08' && facLast.ctaInView && Math.abs(facLast.pinTop) <= 2 && Math.abs(facLast.pinHeight - facLast.viewportHeight) <= 2,
    JSON.stringify(facLast)
  );

  // Sticky visual swap in the "Why" section on mobile
  await page.evaluate(() => {
    const el = document.querySelector('.why__layout');
    window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY + window.innerHeight);
  });
  await page.waitForTimeout(1200);
  const whyMobile = await page.evaluate(() => {
    const active = document.querySelector('[data-why-item].is-active');
    return {
      item: active?.dataset.index ?? null,
      visual: document.querySelector('[data-why-visual].is-active')?.dataset.whyVisual ?? null,
      index: document.querySelector('[data-why-index]')?.textContent,
      caption: document.querySelector('[data-why-caption]')?.textContent,
      expectedCaption: active?.dataset.caption ?? null,
      stickyTop: Math.round(document.querySelector('.why__sticky').getBoundingClientRect().top),
      mediaHidden: [...document.querySelectorAll('.why-item__media')].every((m) => getComputedStyle(m).display === 'none'),
    };
  });
  check(
    'Mobile why section pins the photo and swaps it with the list',
    whyMobile.item !== null && whyMobile.item !== '0' && whyMobile.item === whyMobile.visual && whyMobile.caption === whyMobile.expectedCaption && whyMobile.stickyTop > 0 && whyMobile.stickyTop <= 90 && whyMobile.mediaHidden,
    JSON.stringify(whyMobile)
  );

  // Tabs on mobile
  await page.evaluate(() => document.getElementById('pg').scrollIntoView());
  await page.waitForTimeout(500);
  await page.click('[data-pg-tab="triple"]');
  await page.waitForTimeout(600);
  const mTabs = await page.evaluate(() => ({
    selected: document.querySelector('[data-pg-tab][aria-selected="true"]')?.dataset.pgTab,
    tripleVisible: !document.querySelector('[data-pg-panel="triple"]').hidden,
  }));
  check('PG tabs work on mobile', mTabs.selected === 'triple' && mTabs.tripleVisible, JSON.stringify(mTabs));

  check('No console errors on mobile', errors.length === 0, errors.join(' | '));
  await context.close();
}

/* ------------------------------------------- mobile menu scroll (short screens) */
{
  // Landscape phone: the open menu is taller than the viewport, so the panel
  // itself must scroll natively even though Lenis is stopped and the page is
  // locked. Every link and the footer CTA must be reachable.
  const { context, page, errors } = await openPage({
    viewport: { width: 844, height: 390 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 1,
  });
  await waitIntro(page);
  await page.waitForTimeout(700);
  await page.locator('[data-cookie-accept]').click().catch(() => {});
  await page.click('[data-menu-toggle]');
  await page.waitForTimeout(1000);
  const menuStart = await page.evaluate(() => {
    const inner = document.querySelector('.mobile-menu__inner');
    return {
      scrollH: inner.scrollHeight,
      clientH: inner.clientHeight,
      scrollTop: inner.scrollTop,
      lenisStopped: document.documentElement.classList.contains('lenis-stopped'),
    };
  });
  await page.evaluate(() => {
    window.__menuWheelPrevented = [];
    window.addEventListener('wheel', (e) => window.__menuWheelPrevented.push(e.defaultPrevented));
  });
  await page.mouse.move(422, 240);
  await page.mouse.wheel(0, 400);
  await page.waitForTimeout(450);
  const menuScroll = await page.evaluate(() => {
    const inner = document.querySelector('.mobile-menu__inner');
    return { scrollTop: Math.round(inner.scrollTop), winY: Math.round(window.scrollY), prevented: window.__menuWheelPrevented };
  });
  check(
    'Open mobile menu scrolls natively on short viewports while Lenis is stopped',
    menuStart.lenisStopped && menuStart.scrollH > menuStart.clientH && menuScroll.scrollTop > 0 && menuScroll.winY === 0 && menuScroll.prevented.length > 0 && menuScroll.prevented.every((p) => p === false),
    JSON.stringify({ menuStart, menuScroll })
  );
  for (let i = 0; i < 8; i++) {
    await page.mouse.wheel(0, 500);
    await page.waitForTimeout(80);
  }
  await page.waitForTimeout(450);
  const menuEnd = await page.evaluate(() => {
    const inner = document.querySelector('.mobile-menu__inner');
    const links = [...document.querySelectorAll('.mobile-menu__nav a')];
    const last = links[links.length - 1].getBoundingClientRect();
    const foot = document.querySelector('.mobile-menu__footer');
    const f = foot.getBoundingClientRect();
    const btn = foot.querySelector('.btn').getBoundingClientRect();
    return {
      scrollTop: Math.round(inner.scrollTop),
      max: inner.scrollHeight - inner.clientHeight,
      lastLinkVisible: last.top >= 0 && last.bottom <= window.innerHeight,
      footerVisible: f.top >= 0 && f.bottom <= window.innerHeight && btn.top >= 0 && btn.bottom <= window.innerHeight,
      winY: Math.round(window.scrollY),
    };
  });
  check(
    'Mobile menu on short viewports reaches every link and its footer',
    menuEnd.max > 0 && menuEnd.scrollTop >= menuEnd.max - 2 && menuEnd.lastLinkVisible && menuEnd.footerVisible && menuEnd.winY === 0,
    JSON.stringify(menuEnd)
  );
  await page.click('.mobile-menu__nav a[href="#faq"]');
  await page.waitForTimeout(250);
  const menuLanding = await page.evaluate(() => ({
    active: document.querySelector('[data-nav-veil]')?.classList.contains('is-active'),
    menuHidden: getComputedStyle(document.querySelector('[data-mobile-menu]')).visibility === 'hidden',
  }));
  await page.waitForFunction(() => !document.documentElement.classList.contains('is-navigating'), null, { timeout: 5000 });
  await page.waitForTimeout(800);
  const menuNavLand = await page.evaluate(() => ({
    top: Math.round(document.getElementById('faq').getBoundingClientRect().top),
    hash: location.hash,
    menuVisible: getComputedStyle(document.querySelector('[data-mobile-menu]')).visibility === 'visible',
    locked: document.body.classList.contains('is-locked'),
  }));
  check(
    'Choosing a link from the scrolled mobile menu still lands on its section',
    menuLanding.active && menuLanding.menuHidden && Math.abs(menuNavLand.top) <= 2 && menuNavLand.hash === '#faq' && !menuNavLand.menuVisible && !menuNavLand.locked,
    JSON.stringify({ menuLanding, menuNavLand })
  );
  check('No console errors on the landscape menu run', errors.length === 0, errors.join(' | '));
  await context.close();
}

/* ------------------------------------------------- landscape phone facilities */
{
  // On a 390px-tall landscape phone the pinned facilities card flexes to fill
  // the room between heading and footer. The CTA must stay whole and reachable.
  const { context, page, errors } = await openPage({
    viewport: { width: 844, height: 390 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 1,
  });
  await waitIntro(page);
  await page.waitForTimeout(700);
  await page.locator('[data-cookie-accept]').click().catch(() => {});
  const geo = await page.evaluate(() => {
    const s = document.getElementById('facilities');
    const vp = s.querySelector('.facilities__viewport');
    const track = s.querySelector('[data-facilities-track]');
    return {
      start: Math.round(window.scrollY + s.getBoundingClientRect().top),
      dist: track.scrollWidth - vp.clientWidth,
      tail: window.innerHeight * 0.24,
    };
  });
  const measure = () =>
    page.evaluate(() => {
      const section = document.getElementById('facilities');
      const pin = section.querySelector('.facilities__pin');
      const vp = section.querySelector('.facilities__viewport');
      const track = section.querySelector('[data-facilities-track]');
      const first = track.querySelector('.facility');
      const cta = section.querySelector('.facility--cta');
      const inner = cta.querySelector('.facility__inner');
      const ctaBlock = cta.querySelector('.facility__cta');
      const btn = cta.querySelector('.btn');
      const foot = section.querySelector('.facilities__foot');
      const r = (el) => {
        const b = el.getBoundingClientRect();
        return { top: Math.round(b.top), bottom: Math.round(b.bottom), left: Math.round(b.left), right: Math.round(b.right), height: Math.round(b.height) };
      };
      return {
        vh: window.innerHeight,
        vw: window.innerWidth,
        pinTop: Math.round(pin.getBoundingClientRect().top),
        pinH: Math.round(pin.getBoundingClientRect().height),
        view: r(vp),
        first: r(first),
        cta: r(cta),
        btn: r(btn),
        foot: r(foot),
        innerOverflow: inner.scrollHeight - inner.clientHeight,
        ctaBlockOverflow: ctaBlock.scrollHeight - ctaBlock.clientHeight,
        current: section.querySelector('[data-facilities-current]').textContent,
        x: Math.round(new DOMMatrixReadOnly(getComputedStyle(track).transform).m41),
        pageOverflow: document.documentElement.scrollWidth - window.innerWidth,
      };
    });
  await page.evaluate((y) => window.scrollTo(0, y), geo.start + 30);
  await page.waitForTimeout(900);
  const landA = await measure();
  await page.evaluate((y) => window.scrollTo(0, y), geo.start + geo.dist + geo.tail - 1);
  await page.waitForTimeout(1500);
  const landB = await measure();
  const fits = (m) =>
    m.pinTop === 0 &&
    Math.abs(m.pinH - m.vh) <= 1 &&
    m.view.height === m.first.height &&
    m.view.height === m.cta.height &&
    m.cta.top >= 0 &&
    m.cta.bottom <= m.vh &&
    m.first.top >= 0 &&
    m.first.bottom <= m.vh &&
    m.btn.top >= 0 &&
    m.btn.bottom <= m.cta.bottom - 6 &&
    m.foot.bottom <= m.vh &&
    m.innerOverflow <= 0 &&
    m.ctaBlockOverflow <= 0 &&
    m.pageOverflow <= 0;
  check('Landscape phone facilities: pinned card, CTA button and footer fit', fits(landA) && fits(landB), JSON.stringify({ landA, landB }));
  check(
    'Landscape phone facilities: track reaches the CTA card before the pin releases',
    landA.current === '01' && landB.current === '08' && landB.x < -200 && landB.cta.left >= -1 && landB.cta.right <= landB.vw + 1 && Math.abs(landB.x + geo.dist) <= 3,
    JSON.stringify({ landA: { current: landA.current, x: landA.x }, landB: { current: landB.current, x: landB.x, cta: landB.cta, vw: landB.vw }, dist: geo.dist })
  );
  check('No console errors on the landscape facilities run', errors.length === 0, errors.join(' | '));
  await context.close();
}

/* -------------------------------------------------- short desktop (CTA fit) */
for (const [w, h] of [[1440, 620], [1366, 600], [1440, 560]]) {
  const { context, page } = await openPage({ viewport: { width: w, height: h } });
  await waitIntro(page);
  await page.waitForTimeout(600);
  const fac = await measureFacilities(page);
  check(`Short desktop ${w}x${h}: facilities pin, CTA and footer fit`, facilitiesFitOk(fac), JSON.stringify(fac));
  await context.close();
}

/* ------------------------------------------------------------ reduced motion */
{
  const { context, page, errors } = await openPage({
    viewport: { width: 1280, height: 800 },
    reducedMotion: 'reduce',
  });
  await page.waitForTimeout(1500);
  const rm = await page.evaluate(() => ({
    loading: document.body.classList.contains('is-loading'),
    preloader: document.getElementById('preloader')
      ? getComputedStyle(document.getElementById('preloader')).display
      : 'removed',
    heroTitleVisible: getComputedStyle(document.querySelector('.hero__word-inner') || document.querySelector('.hero__word')).opacity,
    revealOpacity: getComputedStyle(document.querySelector('[data-reveal]')).opacity,
    facilityScrollable: document.querySelector('.facilities__viewport').scrollWidth > document.querySelector('.facilities__viewport').clientWidth,
  }));
  check(
    'Reduced motion: no preloader, hero + reveals visible',
    !rm.loading && ['none', 'removed'].includes(rm.preloader) && rm.heroTitleVisible === '1' && rm.revealOpacity === '1',
    JSON.stringify(rm)
  );

  await page.evaluate(() => {
    const s = document.getElementById('facilities');
    window.scrollTo(0, s.getBoundingClientRect().top + window.scrollY);
    const v = document.querySelector('.facilities__viewport');
    v.scrollLeft = v.scrollWidth;
  });
  await page.waitForTimeout(600);
  const rmFac = await page.evaluate(() => ({
    current: document.querySelector('[data-facilities-current]').textContent,
    scrollLeft: document.querySelector('.facilities__viewport').scrollLeft,
  }));
  check('Reduced motion: facilities scroll natively on desktop', rmFac.scrollLeft > 0 && rmFac.current !== '01', JSON.stringify(rmFac));

  const whyVisible = await page.evaluate(() => {
    document.getElementById('why').scrollIntoView();
    return getComputedStyle(document.querySelector('[data-why-item]')).opacity;
  });
  check('Reduced motion: why items visible', whyVisible === '1');

  // Anchor clicks jump straight to the section: no veil, no animated scroll.
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(200);
  await page.click('.site-header__nav--left a[href="#pg"]');
  await page.waitForTimeout(300);
  const rmNav = await page.evaluate(() => ({
    top: Math.round(document.getElementById('pg').getBoundingClientRect().top),
    hash: location.hash,
    veil: Boolean(document.querySelector('[data-nav-veil]')),
    y: Math.round(window.scrollY),
    active: document.querySelector('[data-nav-link].is-active')?.getAttribute('href'),
  }));
  check(
    'Reduced motion: anchor click jumps instantly without the curtain',
    !rmNav.veil && Math.abs(rmNav.top) <= 2 && rmNav.hash === '#pg' && rmNav.y > 1000 && rmNav.active === '#pg',
    JSON.stringify(rmNav)
  );
  check('No console errors with reduced motion', errors.length === 0, errors.join(' | '));
  await context.close();
}

/* ------------------------------------------------- reduced motion on mobile */
{
  const { context, page, errors } = await openPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 1,
    reducedMotion: 'reduce',
  });
  await page.waitForTimeout(1100);
  await page.locator('[data-cookie-accept]').click().catch(() => {});
  const rmm = await page.evaluate(() => {
    const whySticky = document.querySelector('.why__sticky');
    const media = [...document.querySelectorAll('.why-item__media')];
    const items = [...document.querySelectorAll('[data-why-item]')];
    const vp = document.querySelector('.facilities__viewport');
    const section = document.getElementById('facilities');
    return {
      stickyHidden: getComputedStyle(whySticky).display === 'none',
      mediaShown: media.filter((m) => getComputedStyle(m).display !== 'none' && m.getBoundingClientRect().height > 20).length,
      itemOpacity: [...new Set(items.map((i) => getComputedStyle(i).opacity))],
      facSpacer: Boolean(section.querySelector('.pin-spacer')),
      facOverflowX: getComputedStyle(vp).overflowX,
      facCanScroll: vp.scrollWidth > vp.clientWidth + 1,
      veil: Boolean(document.querySelector('[data-nav-veil]')),
    };
  });
  await page.evaluate(() => {
    const section = document.getElementById('facilities');
    window.scrollTo(0, section.getBoundingClientRect().top + window.scrollY);
    const vp = document.querySelector('.facilities__viewport');
    vp.scrollLeft = vp.scrollWidth;
  });
  await page.waitForTimeout(300);
  const rmmFac = await page.evaluate(() => ({
    scrollLeft: Math.round(document.querySelector('.facilities__viewport').scrollLeft),
    current: document.querySelector('[data-facilities-current]').textContent,
  }));
  // Mobile menu is still reachable with reduced motion and its links jump
  // instantly as well.
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(150);
  await page.click('[data-menu-toggle]');
  await page.waitForTimeout(300);
  await page.click('.mobile-menu__nav a[href="#gallery"]');
  await page.waitForTimeout(350);
  const rmmNav = await page.evaluate(() => ({
    top: Math.round(document.getElementById('gallery').getBoundingClientRect().top),
    hash: location.hash,
    menuVisible: getComputedStyle(document.querySelector('[data-mobile-menu]')).visibility === 'visible',
    locked: document.body.classList.contains('is-locked'),
  }));
  check(
    'Reduced motion on mobile: static why list, native facilities scroll, instant jumps',
    rmm.stickyHidden &&
      rmm.mediaShown === 4 &&
      rmm.itemOpacity.every((o) => o === '1') &&
      !rmm.facSpacer &&
      ['auto', 'scroll'].includes(rmm.facOverflowX) &&
      rmm.facCanScroll &&
      !rmm.veil &&
      rmmFac.scrollLeft > 0 &&
      rmmFac.current !== '01' &&
      Math.abs(rmmNav.top) <= 2 &&
      rmmNav.hash === '#gallery' &&
      !rmmNav.menuVisible &&
      !rmmNav.locked,
    JSON.stringify({ rmm, rmmFac, rmmNav })
  );
  check('No console errors with reduced motion on mobile', errors.length === 0, errors.join(' | '));
  await context.close();
}

/* ---------------------------------------------------- deep link + scrolling */
{
  const { context, page, errors } = await openPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(`${URL}#pg`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => !document.body.classList.contains('is-loading'), null, { timeout: 15000 });
  await page.waitForTimeout(1300);
  const deep = await page.evaluate(() => ({
    top: Math.round(document.getElementById('pg').getBoundingClientRect().top),
    active: document.querySelector('[data-nav-link].is-active')?.getAttribute('href') ?? null,
  }));
  check('Deep link /#pg lands on the section after the intro', Math.abs(deep.top) <= 4 && deep.active === '#pg', JSON.stringify(deep));

  // Mouse wheel must be able to reach the very bottom through Lenis.
  await page.mouse.move(720, 450);
  for (let i = 0; i < 60; i++) {
    await page.mouse.wheel(0, 1200);
    await page.waitForTimeout(18);
  }
  await page.waitForTimeout(1600);
  const reach = await page.evaluate(() => ({
    y: Math.round(window.scrollY),
    max: document.documentElement.scrollHeight - window.innerHeight,
  }));
  check('Mouse wheel reaches the bottom of the page (Lenis)', Math.abs(reach.max - reach.y) <= 4, JSON.stringify(reach));

  const footerClear = await page.evaluate(() => {
    const fab = document.querySelector('.wa-fab').getBoundingClientRect();
    const hits = [...document.querySelectorAll('.site-footer__bottom > span')].filter((span) => {
      const r = span.getBoundingClientRect();
      return !(r.right < fab.left || r.left > fab.right || r.bottom < fab.top || r.top > fab.bottom);
    });
    return hits.map((span) => span.textContent.trim());
  });
  check('Floating WhatsApp button does not cover the footer fine print', footerClear.length === 0, footerClear.join(' | '));

  // Footer link near the end of the page uses the same curtain transition and
  // must still land cleanly at the top of the target section.
  await page.click('.site-footer a[href="#faq"]');
  await page.waitForTimeout(230);
  const footerVeil = await page.evaluate(() => ({
    active: document.querySelector('[data-nav-veil]')?.classList.contains('is-active'),
    name: document.querySelector('[data-veil-name]')?.textContent,
    atBottom: Math.abs(window.scrollY - (document.documentElement.scrollHeight - window.innerHeight)) <= 2,
  }));
  await page.waitForTimeout(2000);
  const faqTop = await page.evaluate(() => ({
    top: Math.round(document.getElementById('faq').getBoundingClientRect().top),
    hash: location.hash,
    focused: document.activeElement?.id,
  }));
  check(
    'Footer link plays the entrance curtain and lands at #faq',
    footerVeil.active && footerVeil.name === 'Good to Know' && footerVeil.atBottom && Math.abs(faqTop.top) <= 4 && faqTop.hash === '#faq' && faqTop.focused === 'faq',
    JSON.stringify({ footerVeil, faqTop })
  );

  check('No console errors on deep link / wheel run', errors.length === 0, errors.join(' | '));
  await context.close();
}

/* ---------------------------------------------------------------- breakpoints */
for (const width of [1280, 1024, 768, 360]) {
  const { context, page } = await openPage({ viewport: { width, height: 800 } });
  await page.waitForTimeout(600);
  const sizes = await page.evaluate(() => ({ scrollW: document.documentElement.scrollWidth, innerW: window.innerWidth }));
  check(`No horizontal overflow at ${width}px`, sizes.scrollW <= sizes.innerW, `${sizes.scrollW} <= ${sizes.innerW}`);
  await context.close();
}

await browser.close();

const failed = results.filter((r) => !r.pass);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
if (failed.length) {
  console.log('Failed checks:');
  failed.forEach((f) => console.log(` - ${f.name} ${f.detail}`));
  process.exitCode = 1;
}
