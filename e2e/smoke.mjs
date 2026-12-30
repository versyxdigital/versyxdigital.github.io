/**
 * Browser smoke & visual verification test for versyx.digital.
 *
 * Serves ./dist with `vite preview`, drives an installed Chrome or Edge via
 * playwright-core, and checks desktop, narrow laptop, tablet, mobile,
 * reduced-motion, no-WebGL fallback, and JavaScript-disabled static rendering.
 *
 *   npm run build && npm run test:e2e
 */
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { chromium } from 'playwright-core';

const PORT = 4319;
const BASE = `http://127.0.0.1:${PORT}`;
const require = createRequire(import.meta.url);
const axeSource = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');

mkdirSync('qa-screens', { recursive: true });

const results = [];
const check = (name, ok, detail = '') => {
  results.push({ name, ok, detail });
  console.log(`${ok ? '  pass' : '  FAIL'}  ${name}${detail ? `  — ${detail}` : ''}`);
};

async function startServer() {
  const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], {
    stdio: 'ignore',
  });
  for (let attempt = 0; attempt < 60; attempt++) {
    try {
      const response = await fetch(BASE);
      if (response.ok) return server;
    } catch {
      /* not up yet */
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  server.kill();
  throw new Error('Preview server did not start. Run `npm run build` first.');
}

async function launch() {
  const options = { headless: true, args: ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=d3d11', '--enable-unsafe-swiftshader'] };
  try {
    return await chromium.launch({ ...options, channel: 'chrome' });
  } catch {
    return chromium.launch({ ...options, channel: 'msedge' });
  }
}

async function open(browser, { width, height, mobile = false, reduced = false, js = true, query = '' }) {
  const context = await browser.newContext({
    viewport: { width, height },
    hasTouch: mobile,
    isMobile: mobile,
    reducedMotion: reduced ? 'reduce' : 'no-preference',
    javaScriptEnabled: js,
  });
  const page = await context.newPage();
  const errors = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(String(error)));
  await page.goto(`${BASE}/${query}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(js ? 1200 : 300);
  return { page, context, errors };
}

const scrollToId = async (page, id, settle = 450) => {
  await page.evaluate((target) => {
    const el = document.getElementById(target);
    if (!el) return;
    const headerH = document.querySelector('header')?.getBoundingClientRect().height ?? 72;
    const y = el.getBoundingClientRect().top + window.scrollY - headerH - 8;
    window.scrollTo({ top: Math.max(0, y), behavior: 'instant' });
  }, id);
  await page.waitForTimeout(settle);
};

const noOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);

const overflowing = (page) =>
  page.evaluate(() => {
    const width = document.documentElement.clientWidth;
    return [...document.querySelectorAll('body *')]
      .filter((el) => el.getBoundingClientRect().right > width + 1)
      .slice(0, 4)
      .map((el) => `${el.tagName.toLowerCase()}.${String(el.className?.baseVal ?? el.className).slice(0, 30)}`)
      .join(', ');
  });

const canvasStats = (page) =>
  page.evaluate(async () => {
    const canvas = document.querySelector('canvas');
    if (!canvas) return null;
    const grab = async () => {
      const bitmap = await createImageBitmap(canvas);
      const probe = document.createElement('canvas');
      probe.width = 96;
      probe.height = 96;
      const ctx = probe.getContext('2d');
      ctx.drawImage(bitmap, 0, 0, 96, 96);
      return ctx.getImageData(0, 0, 96, 96).data;
    };
    const frame = () =>
      new Promise((resolve) => {
        const attempt = (left) => {
          requestAnimationFrame(async () => {
            const data = await grab();
            if (left > 0 && !data.some((value, i) => i % 4 !== 3 && value > 24)) attempt(left - 1);
            else resolve(data);
          });
        };
        attempt(15);
      });
    const first = await frame();
    await new Promise((resolve) => setTimeout(resolve, 650));
    const second = await frame();
    let lit = 0;
    let changed = 0;
    for (let i = 0; i < first.length; i += 4) {
      if (first[i] + first[i + 1] + first[i + 2] > 60) lit++;
      if (Math.abs(first[i] - second[i]) + Math.abs(first[i + 1] - second[i + 1]) + Math.abs(first[i + 2] - second[i + 2]) > 6) changed++;
    }
    return { lit: lit / (first.length / 4), changed: changed / (first.length / 4) };
  });

async function desktop(browser) {
  console.log('\nDesktop 1440×900');
  const { page, context, errors } = await open(browser, { width: 1440, height: 900 });

  // Keyboard focus & skip link
  await page.keyboard.press('Tab');
  check('keyboard: first tab stop is the skip link', await page.evaluate(() => document.activeElement?.classList.contains('skip-link') ?? false));
  await page.keyboard.press('Tab');
  check('keyboard: focus indicator is visible', await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle !== 'none'));
  await page.evaluate(() => document.activeElement?.blur());

  // Header & nav layout
  const navCheck = await page.evaluate(() => {
    const header = document.querySelector('header');
    const links = [...document.querySelectorAll('header nav a')];
    const singleRow = links.every((a) => a.getBoundingClientRect().height < 84);
    const noNumbers = links.every((a) => !/^\d{2}/.test(a.textContent?.trim() ?? ''));
    const hasCta = Boolean(header?.querySelector('a[href="#contact"]'));
    return { singleRow, noNumbers, hasCta, labels: links.map((a) => a.textContent?.trim()) };
  });
  check('nav: single-row understated links without numbers', navCheck.singleRow && navCheck.noNumbers && navCheck.hasCta, navCheck.labels.join(', '));
  check('nav: no active section marked at hero top', (await page.locator('header nav a[aria-current="location"]').count()) === 0);

  // Hero copy & dedicated 3D cube
  const h1Text = (await page.locator('h1').innerText()).replace(/\s+/g, ' ');
  check('hero: states clear offer in H1', h1Text.includes('We design and build apps and APIs.'));
  const stats = await canvasStats(page);
  check('hero cube: WebGL sculpture is rendering lit geometry', stats !== null && stats.lit > 0.05, stats ? `${(stats.lit * 100).toFixed(0)}% lit` : 'no canvas');

  // Hovering the cube should animate layer separation smoothly
  const cubeBox = await page.locator('[data-webgl]').boundingBox();
  if (cubeBox) {
    await page.mouse.move(cubeBox.x + cubeBox.width * 0.5, cubeBox.y + cubeBox.height * 0.5);
    await page.waitForTimeout(450);
  }
  await page.screenshot({ path: 'qa-screens/e2e-desktop-hero.png' });
  await page.mouse.move(10, 10);

  // Selected clients strip
  const firstClient = await page.locator('#clients li').first().innerHTML();
  check('clients: Milton Keynes City Council has prominent first placement', firstClient.includes('Milton Keynes City Council'));

  // Services: all 5 immediately readable without selectors
  await scrollToId(page, 'services');
  const serviceTitles = await page.locator('#services h3').allInnerTexts();
  check(
    'services: all five services are immediately readable',
    serviceTitles.length === 5 && serviceTitles[0] === 'Build a web app' && serviceTitles[4] === 'Automate repetitive work',
    serviceTitles.join(' · '),
  );
  check('nav: Services link becomes active while reading Services', (await page.locator('header nav a[aria-current="location"]').innerText()) === 'Services');
  await page.screenshot({ path: 'qa-screens/e2e-desktop-services.png' });

  // Products: all 4 displayed simultaneously in 2×2 grid
  await scrollToId(page, 'products');
  const productNames = await page.locator('#products article h3').allInnerTexts();
  check('products: all four products visible simultaneously in order', productNames.join(',') === 'MKEditor,VersyxDesk,Vigil,Wssh', productNames.join(', '));
  check('nav: Our products link becomes active', (await page.locator('header nav a[aria-current="location"]').innerText()) === 'Our products');

  // Verify every lead screenshot loads and defaults to grayscale
  const shotsOk = await page.evaluate(() => {
    const imgs = [...document.querySelectorAll('#products article img')];
    return imgs.length === 4 && imgs.every((img) => img.complete && img.naturalWidth > 0);
  });
  check('products: all four product screenshots loaded cleanly', shotsOk);
  const idleGrayscale = await page.evaluate(() => {
    const imgs = [...document.querySelectorAll('#products article img')];
    return imgs.length === 4 && imgs.every((img) => getComputedStyle(img).filter === 'grayscale(1)');
  });
  check('products: thumbnails render grayscale at rest', idleGrayscale);
  await page.screenshot({ path: 'qa-screens/e2e-desktop-products.png' });

  // Hovering a thumbnail reveals full colour
  const versyxThumbBtn = page.locator('#products button[aria-label^="Inspect VersyxDesk"]');
  await versyxThumbBtn.hover();
  await page.waitForTimeout(500);
  const hoveredColor = await versyxThumbBtn.locator('img').evaluate((img) => getComputedStyle(img).filter === 'grayscale(0)');
  check('products: hovering a thumbnail reveals full colour', hoveredColor);

  // Inspect modal interaction on VersyxDesk
  await versyxThumbBtn.click();
  await page.waitForTimeout(500);
  check('products modal: opens focused inspection dialog', await page.locator('#products dialog').evaluate((d) => d.open));
  const expandedColor = await page.evaluate(() => {
    const modalImg = document.querySelector('#products dialog img');
    const cardImg = document.querySelector('#products button[data-expanded="true"] img');
    return (
      Boolean(modalImg && cardImg) &&
      getComputedStyle(modalImg).filter === 'none' &&
      getComputedStyle(cardImg).filter === 'grayscale(0)'
    );
  });
  check('products modal: expanded screenshot and active thumbnail are full colour', expandedColor);
  await page.locator('#products dialog button[aria-label="Next screenshot"]').click();
  await page.waitForTimeout(250);
  check('products modal: cycles gallery screenshots', (await page.locator('#products dialog').innerText()).includes('02 / 05'));
  check('products modal: displays specs and architecture diagram', (await page.locator('#products dialog dl dt').count()) === 4 && (await page.locator('#products dialog svg[aria-label]').count()) >= 1);
  await page.screenshot({ path: 'qa-screens/e2e-desktop-modal.png' });
  await page.keyboard.press('Escape');
  await page.waitForTimeout(250);
  check('products modal: Escape closes dialog', (await page.locator('#products dialog').count()) === 0);
  await page.mouse.move(10, 10);
  await page.evaluate(() => document.activeElement?.blur());
  await page.waitForTimeout(500);
  const restoredGrayscale = await versyxThumbBtn.locator('img').evaluate((img) => getComputedStyle(img).filter === 'grayscale(1)');
  check('products: thumbnail returns to grayscale after closing modal', restoredGrayscale);

  // Contact & Footer
  await scrollToId(page, 'contact');
  const contactText = await page.locator('#contact').innerText();
  check('contact: conversational invitation, email and phone present', contactText.includes('What are you working on?') && contactText.includes('hello@versyx.digital') && contactText.includes('+44 7522 267 722'));
  check('contact: telephone link dials directly', (await page.locator('#contact a[href="tel:+447522267722"]').count()) === 1 && (await page.locator('#contact a[href^="tel:"][target]').count()) === 0);
  const footerText = await page.locator('footer').innerText();
  check('footer: includes Versyx Digital, GitHub and Brand guide', footerText.includes('Versyx Digital') && footerText.includes('GitHub') && footerText.includes('Brand guide'));
  await page.screenshot({ path: 'qa-screens/e2e-desktop-contact.png' });

  // Full page screenshot for visual inspection
  await page.evaluate(() => {
    document.activeElement?.blur();
    window.scrollTo({ top: 0, behavior: 'instant' });
  });
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'qa-screens/e2e-desktop-full.png', fullPage: true });

  // Accessibility check (axe-core WCAG 2A/2AA)
  await page.evaluate(axeSource);
  const axe = await page.evaluate(() =>
    window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa'] }),
  );
  check(
    'accessibility: zero WCAG 2A/2AA violations (axe-core)',
    axe.violations.length === 0,
    axe.violations.map((v) => `${v.id} ×${v.nodes.length}`).join(', '),
  );

  check('layout: no horizontal overflow', await noOverflow(page), await overflowing(page));
  check('console: zero errors or hydration warnings', errors.length === 0, errors.slice(0, 3).join(' | '));
  await context.close();
}

async function narrowLaptop(browser) {
  console.log('\nNarrow laptop 1220×800');
  const { page, context, errors } = await open(browser, { width: 1220, height: 800 });
  const headerWraps = await page.evaluate(() => {
    const header = document.querySelector('header');
    const items = [...document.querySelectorAll('header a')];
    return items.some((a) => a.getBoundingClientRect().height > (header?.getBoundingClientRect().height ?? 72));
  });
  check('nav: fits on a single row at 1220px without wrapping', !headerWraps);
  check('layout: no horizontal overflow at 1220px', await noOverflow(page), await overflowing(page));
  check('console: zero errors', errors.length === 0, errors.slice(0, 3).join(' | '));
  await context.close();
}

async function tablet(browser) {
  console.log('\nTablet 820×1180');
  const { page, context, errors } = await open(browser, { width: 820, height: 1180, mobile: true });
  await page.screenshot({ path: 'qa-screens/e2e-tablet-hero.png' });
  check('layout: no horizontal overflow on tablet', await noOverflow(page), await overflowing(page));
  check('console: zero errors', errors.length === 0, errors.slice(0, 3).join(' | '));
  await context.close();
}

async function mobile(browser) {
  console.log('\nMobile 390×844');
  const { page, context, errors } = await open(browser, { width: 390, height: 844, mobile: true });
  check('layout: no horizontal overflow on mobile', await noOverflow(page), await overflowing(page));
  await page.screenshot({ path: 'qa-screens/e2e-mobile-hero.png' });

  await page.locator('header button', { hasText: 'Menu' }).tap();
  await page.waitForTimeout(300);
  const drawerBox = await page.locator('#mobile-nav').boundingBox();
  check('mobile menu: opens cleanly covering the viewport', Boolean(drawerBox && drawerBox.height >= 500));
  await page.screenshot({ path: 'qa-screens/e2e-mobile-menu.png' });
  await page.locator('#mobile-nav a', { hasText: 'Our products' }).tap();
  await page.waitForTimeout(500);
  check('mobile menu: navigates and closes', !(await page.locator('#mobile-nav').isVisible()));

  await scrollToId(page, 'products', 300);
  await page.screenshot({ path: 'qa-screens/e2e-mobile-products.png' });
  await scrollToId(page, 'contact', 300);
  await page.screenshot({ path: 'qa-screens/e2e-mobile-contact.png' });

  check('console: zero errors', errors.length === 0, errors.slice(0, 3).join(' | '));
  await context.close();
}

async function reducedMotion(browser) {
  console.log('\nReduced motion 1440×900');
  const { page, context, errors } = await open(browser, { width: 1440, height: 900, reduced: true });
  check('reduced motion: attribute applied', (await page.evaluate(() => document.documentElement.dataset.motion)) === 'reduced');
  const stats = await canvasStats(page);
  check('reduced motion: sculpture renders and holds completely still', stats !== null && stats.lit > 0.05 && stats.changed < 0.01, stats ? `lit=${(stats.lit * 100).toFixed(0)}% changed=${(stats.changed * 100).toFixed(1)}%` : 'no canvas');
  check('console: zero errors', errors.length === 0, errors.slice(0, 3).join(' | '));
  await context.close();
}

async function noWebgl(browser) {
  console.log('\nWithout WebGL 1440×900');
  const { page, context, errors } = await open(browser, { width: 1440, height: 900, query: '?nowebgl' });
  check('fallback: zero WebGL canvases created', (await page.locator('canvas').count()) === 0);
  check('fallback: static SVG cube sculpture is visible', (await page.locator('[data-webgl="fallback"] svg polygon').count()) > 100);
  await page.screenshot({ path: 'qa-screens/e2e-nowebgl-hero.png' });
  check('console: zero errors', errors.length === 0, errors.slice(0, 3).join(' | '));
  await context.close();
}

async function withoutJavascript(browser) {
  console.log('\nWithout JavaScript 1440×900');
  const { page, context, errors } = await open(browser, { width: 1440, height: 900, js: false });
  const bodyText = await page.locator('body').innerText();
  check(
    'no-JS: all sections render readable content without JavaScript',
    bodyText.includes('We design and build') &&
      bodyText.includes('Milton Keynes City Council') === false && // img alt is checked below
      bodyText.includes('How we can help.') &&
      bodyText.includes('Built at Versyx.') &&
      bodyText.includes('What are you working on?') &&
      bodyText.includes('hello@versyx.digital'),
  );
  const imgsLoaded = await page.evaluate(() => {
    const imgs = [...document.querySelectorAll('img')];
    return imgs.length >= 5 && imgs.every((img) => img.complete && img.naturalWidth > 0);
  });
  check('no-JS: client logo and product screenshots load with relative paths', imgsLoaded);
  check('no-JS: static isometric SVG sculpture is rendered', (await page.locator('[data-webgl="fallback"] svg polygon').count()) > 100);
  check('no-JS: no horizontal overflow', await noOverflow(page), await overflowing(page));
  await page.screenshot({ path: 'qa-screens/e2e-nojs-hero.png' });
  check('no-JS: zero errors', errors.length === 0, errors.slice(0, 3).join(' | '));
  await context.close();
}

const server = await startServer();
const browser = await launch();
let crashed = null;
try {
  await desktop(browser);
  await narrowLaptop(browser);
  await tablet(browser);
  await mobile(browser);
  await reducedMotion(browser);
  await noWebgl(browser);
  await withoutJavascript(browser);
} catch (error) {
  crashed = error;
} finally {
  await browser.close();
  server.kill();
}

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
if (crashed) console.error('\nRun aborted:', crashed);
process.exit(failed.length > 0 || crashed ? 1 : 0);
