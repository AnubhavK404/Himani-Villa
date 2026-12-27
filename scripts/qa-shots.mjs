import { chromium } from 'playwright-core';
import { mkdir } from 'node:fs/promises';

const out = 'C:/Users/ASUS/AppData/Local/Temp/opencode/himani-shots';
const URL = process.env.QA_URL || 'http://127.0.0.1:5173/';
await mkdir(out, { recursive: true });

const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--force-color-profile=srgb', '--hide-scrollbars'],
});

const logs = [];

async function makePage(options) {
  const ctx = await browser.newContext(options);
  const page = await ctx.newPage();
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') logs.push(`[${options.viewport.width}] ${m.type()}: ${m.text()}`);
  });
  page.on('pageerror', (e) => logs.push(`[${options.viewport.width}] PAGEERROR: ${e.message}`));
  await page.goto(URL, { waitUntil: 'domcontentloaded' });
  return { ctx, page };
}

async function jump(page, selector, extra = 0) {
  await page.evaluate(
    ([sel, off]) => {
      const el = document.querySelector(sel);
      const y = el.getBoundingClientRect().top + window.scrollY + off;
      window.scrollTo(0, y);
    },
    [selector, extra]
  );
  await page.waitForTimeout(1500);
}

const shot = async (page, name) => {
  await page.screenshot({ path: `${out}/${name}.png` });
  console.log('shot', name);
};

/* ---------------------------------------------------------------- desktop */
{
  const { ctx, page } = await makePage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  await page.waitForTimeout(650);
  await shot(page, 'd00-preloader');
  await page.waitForFunction(() => !document.body.classList.contains('is-loading'), null, { timeout: 20000 });
  await page.waitForTimeout(700);
  await page.locator('[data-cookie-accept]').click().catch(() => {});
  await page.waitForTimeout(500);
  await shot(page, 'd01-hero');
  console.log(
    'desktop brand',
    await page.evaluate(() => {
      const b = document.querySelector('.brand');
      const p = b.querySelector('.brand__place');
      const r = b.getBoundingClientRect();
      const pr = p.getBoundingClientRect();
      return { brandW: Math.round(r.width), brandH: Math.round(r.height), placeW: Math.round(pr.width), placeH: Math.round(pr.height) };
    })
  );

  const info = await page.evaluate(() => ({
    scrollH: document.documentElement.scrollHeight,
    sections: [...document.querySelectorAll('main > section, footer')].map((s) => ({
      id: s.id || s.className.split(' ')[0],
      top: Math.round(s.getBoundingClientRect().top + window.scrollY),
      h: Math.round(s.getBoundingClientRect().height),
    })),
    waLinks: [...document.querySelectorAll('[data-whatsapp]')].map((a) => a.href).slice(0, 4),
  }));
  console.log(JSON.stringify(info, null, 2));

  await jump(page, '#about');
  await shot(page, 'd02-ethos');
  await jump(page, '#about', 650);
  await shot(page, 'd03-ethos-collage');

  await jump(page, '#why');
  await shot(page, 'd04-why-top');
  await jump(page, '#why', 900);
  await shot(page, 'd05-why-item2');
  const whyState = async () =>
    page.evaluate(() => ({
      activeItem: document.querySelector('[data-why-item].is-active')?.dataset.index ?? null,
      activeVisual: document.querySelector('[data-why-visual].is-active')?.dataset.whyVisual ?? null,
      index: document.querySelector('[data-why-index]')?.textContent,
      caption: document.querySelector('[data-why-caption]')?.textContent,
    }));
  console.log('why@900', await whyState());
  await jump(page, '#why', 1450);
  await shot(page, 'd05b-why-item3');
  console.log('why@1450', await whyState());
  await jump(page, '#why', 1950);
  await shot(page, 'd05c-why-item4');
  console.log('why@1950', await whyState());
  await jump(page, '#why', 2500);
  await shot(page, 'd05d-why-last');
  console.log('why@2500', await whyState());
  await jump(page, '#pg');
  await shot(page, 'd06-pg');
  await jump(page, '#pg', 480);
  await shot(page, 'd07-pg-prices');

  // Tab interaction
  await page.click('[data-pg-tab="triple"]');
  await page.waitForTimeout(900);
  await shot(page, 'd08-pg-triple');
  const tabState = await page.evaluate(() => ({
    selected: document.querySelector('[role="tab"][aria-selected="true"]')?.textContent.trim(),
    panelHidden: document.querySelector('[data-pg-panel="triple"]').hidden,
    doubleHidden: document.querySelector('[data-pg-panel="double"]').hidden,
  }));
  console.log('tabs', tabState);

  await jump(page, '#homestay');
  await shot(page, 'd09-homestay');
  await jump(page, '#homestay', 500);
  await shot(page, 'd10-homestay-rates');

  await jump(page, '#facilities');
  await shot(page, 'd11-facilities-start');
  await jump(page, '#facilities', 700);
  await shot(page, 'd12-facilities-mid');
  await jump(page, '#facilities', 1500);
  await shot(page, 'd13-facilities-late');
  await jump(page, '#facilities', 2300);
  await shot(page, 'd14-facilities-end');

  await jump(page, '#gallery');
  await shot(page, 'd15-gallery-top');
  await jump(page, '#gallery', 650);
  await shot(page, 'd16-gallery-mid');

  // Lightbox
  await page.click('[data-lightbox]');
  await page.waitForTimeout(900);
  await shot(page, 'd17-lightbox');
  const lightbox = await page.evaluate(() => ({
    open: document.querySelector('[data-lightbox-modal]').classList.contains('is-open'),
    count: document.querySelector('[data-lightbox-count]').textContent,
    src: document.querySelector('[data-lightbox-img]').getAttribute('src'),
  }));
  console.log('lightbox', lightbox);
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(600);
  console.log('lightbox next', await page.locator('[data-lightbox-count]').textContent());
  await page.keyboard.press('Escape');
  await page.waitForTimeout(500);

  await jump(page, '#location');
  await shot(page, 'd18-location');
  await jump(page, '#faq');
  await shot(page, 'd19-faq');
  await page.click('#faq-trigger-3');
  await page.waitForTimeout(700);
  await jump(page, '#faq', 250);
  await shot(page, 'd20-faq-open');
  const faqState = await page.evaluate(() => [...document.querySelectorAll('.faq-item')].map((i) => i.classList.contains('is-open')));
  console.log('faq', faqState);

  await jump(page, '.cta');
  await shot(page, 'd21-cta');
  await jump(page, '.site-footer', 300);
  await shot(page, 'd22-footer');
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(1400);
  await shot(page, 'd23-bottom');

  await ctx.close();
}

/* ----------------------------------------------------------------- mobile */
{
  const { ctx, page } = await makePage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true,
  });
  await page.waitForFunction(() => !document.body.classList.contains('is-loading'), null, { timeout: 20000 });
  await page.waitForTimeout(900);
  await page.locator('[data-cookie-accept]').click().catch(() => {});
  await page.waitForTimeout(300);
  await shot(page, 'm01-hero');
  console.log(
    'mobile brand',
    await page.evaluate(() => {
      const b = document.querySelector('.brand');
      const p = b.querySelector('.brand__place');
      const h = document.querySelector('.site-header__inner');
      const r = b.getBoundingClientRect();
      const pr = p.getBoundingClientRect();
      return {
        brandW: Math.round(r.width),
        brandH: Math.round(r.height),
        placeW: Math.round(pr.width),
        placeH: Math.round(pr.height),
        headerH: Math.round(h.getBoundingClientRect().height),
      };
    })
  );
  await page.evaluate(() => window.scrollTo(0, window.innerHeight * 0.72));
  await page.waitForTimeout(900);
  await shot(page, 'm02-hero-bottom');

  // Mobile menu
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(500);
  await page.click('[data-menu-toggle]');
  await page.waitForTimeout(1100);
  await shot(page, 'm03-menu');

  await page.click('.mobile-menu__nav a[href="#pg"]');
  await page.waitForTimeout(300);
  await shot(page, 'm03b-menu-curtain');
  await page.waitForFunction(() => !document.documentElement.classList.contains('is-navigating'), null, { timeout: 6000 });
  await page.waitForTimeout(800);
  await shot(page, 'm04-pg');

  await jump(page, '#about');
  await shot(page, 'm05-ethos');
  await jump(page, '#about', 620);
  await shot(page, 'm06-ethos-collage');
  await jump(page, '#about', 1150);
  await shot(page, 'm07-ethos-stats');

  await jump(page, '#why');
  await shot(page, 'm08-why');
  await jump(page, '#why', 560);
  await shot(page, 'm09-why-item');
  await jump(page, '#why', 1050);
  await shot(page, 'm09b-why-item3');
  await jump(page, '#why', 1500);
  await shot(page, 'm09c-why-item4');

  await jump(page, '#pg');
  await shot(page, 'm10-pg');
  await jump(page, '#pg', 560);
  await shot(page, 'm11-pg-content');
  await page.click('[data-pg-tab="triple"]');
  await page.waitForTimeout(800);
  await jump(page, '#pg', 1200);
  await shot(page, 'm12-pg-plans');

  await jump(page, '#homestay');
  await shot(page, 'm13-homestay');
  await jump(page, '#homestay', 620);
  await shot(page, 'm14-homestay-rates');
  await jump(page, '#homestay', 1250);
  await shot(page, 'm15-homestay-rates-bottom');

  await jump(page, '#facilities');
  await shot(page, 'm16-facilities');
  await jump(page, '#facilities', 900);
  await shot(page, 'm17-facilities-mid');
  await jump(page, '#facilities', 1800);
  await shot(page, 'm17b-facilities-late');

  await jump(page, '#gallery');
  await shot(page, 'm18-gallery');
  await jump(page, '#gallery', 760);
  await shot(page, 'm19-gallery-2');
  await jump(page, '#gallery', 1950);
  await shot(page, 'm20-gallery-3');

  await jump(page, '#location');
  await shot(page, 'm21-location');
  await jump(page, '#location', 700);
  await shot(page, 'm22-location-map');

  await jump(page, '#faq');
  await shot(page, 'm23-faq');
  await jump(page, '#faq', 520);
  await shot(page, 'm24-faq-2');

  await jump(page, '.cta');
  await shot(page, 'm25-cta');
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(1300);
  await shot(page, 'm26-footer');

  await ctx.close();
}

/* ------------------------------------------------------------------ tablet */
{
  const { ctx, page } = await makePage({ viewport: { width: 768, height: 1024 }, deviceScaleFactor: 1 });
  await page.waitForFunction(() => !document.body.classList.contains('is-loading'), null, { timeout: 20000 });
  await page.waitForTimeout(900);
  await page.locator('[data-cookie-accept]').click().catch(() => {});
  await page.waitForTimeout(300);
  await shot(page, 't01-hero');
  await jump(page, '#about');
  await shot(page, 't02-ethos');
  await jump(page, '#about', 760);
  await shot(page, 't03-ethos-collage');
  await jump(page, '#why', 400);
  await shot(page, 't04-why');
  await jump(page, '#pg');
  await shot(page, 't05-pg');
  await jump(page, '#pg', 760);
  await shot(page, 't06-pg-prices');
  await jump(page, '#homestay');
  await shot(page, 't07-homestay');
  await jump(page, '#homestay', 760);
  await shot(page, 't08-homestay-rates');
  await jump(page, '#facilities');
  await shot(page, 't09-facilities');
  await jump(page, '#facilities', 1100);
  await shot(page, 't09b-facilities-mid');
  await jump(page, '#gallery');
  await shot(page, 't10-gallery');
  await jump(page, '#location');
  await shot(page, 't11-location');
  await jump(page, '#faq');
  await shot(page, 't12-faq');
  await jump(page, '.cta');
  await shot(page, 't13-cta');
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(1300);
  await shot(page, 't14-footer');
  await ctx.close();
}

/* ---------------------------------------------------------- reduced motion */
{
  const { ctx, page } = await makePage({
    viewport: { width: 1280, height: 800 },
    deviceScaleFactor: 1,
    reducedMotion: 'reduce',
  });
  await page.waitForTimeout(1200);
  await page.locator('[data-cookie-accept]').click().catch(() => {});
  await page.waitForTimeout(200);
  await shot(page, 'r01-hero');
  await jump(page, '#facilities');
  await shot(page, 'r02-facilities');
  await ctx.close();
}

console.log('--- LOGS ---');
console.log(logs.length ? logs.join('\n') : 'no console errors or warnings');
await browser.close();
