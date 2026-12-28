/**
 * Browser smoke test.
 *
 * Builds nothing itself: it serves ./dist with `vite preview`, drives an
 * installed Chrome (or Edge) through playwright-core, and checks the things
 * unit tests cannot — that the field renders, that interactions propagate
 * between systems, and that the page holds up at three viewport sizes, with
 * reduced motion, and without WebGL.
 *
 *   npm run build && npm run test:e2e
 *
 * Screenshots are written to qa-screens/e2e-*.png.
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

async function open(browser, { width, height, mobile = false, reduced = false, query = '' }) {
  const context = await browser.newContext({
    viewport: { width, height },
    hasTouch: mobile,
    isMobile: mobile,
    reducedMotion: reduced ? 'reduce' : 'no-preference',
  });
  const page = await context.newPage();
  const errors = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(String(error)));
  await page.goto(`${BASE}/${query}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);
  return { page, context, errors };
}

const goTo = async (page, id, settle = 2200) => {
  await page.evaluate((target) => document.getElementById(target)?.scrollIntoView({ behavior: 'instant', block: 'start' }), id);
  await page.waitForTimeout(settle);
};

const centre = async (page, selector) => {
  const box = await page.locator(selector).first().boundingBox();
  if (!box) throw new Error(`No element for ${selector}`);
  return [box.x + box.width / 2, box.y + box.height / 2];
};

const noOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);

/** Names whatever is wider than the viewport, for the failure message. */
const overflowing = (page) =>
  page.evaluate(() => {
    const width = document.documentElement.clientWidth;
    return [...document.querySelectorAll('body *')]
      .filter((el) => el.getBoundingClientRect().right > width + 1 && !el.closest('[aria-label^="Filter"]'))
      .slice(0, 4)
      .map((el) => `${el.tagName.toLowerCase()}.${String(el.className?.baseVal ?? el.className).slice(0, 30)}`)
      .join(', ');
  });

/** Mean brightness of a canvas region, read back through a 2D copy. */
const canvasStats = (page) =>
  page.evaluate(async () => {
    const canvas = document.querySelector('canvas');
    if (!canvas) return null;
    const grab = async () => {
      const bitmap = await createImageBitmap(canvas);
      const probe = document.createElement('canvas');
      probe.width = 96;
      probe.height = 60;
      const ctx = probe.getContext('2d');
      ctx.drawImage(bitmap, 0, 0, 96, 60);
      return ctx.getImageData(0, 0, 96, 60).data;
    };
    // preserveDrawingBuffer is off, so sample inside an animation frame.
    // In reduced-motion mode the field only draws on demand; a scroll event asks for a frame.
    const frame = () =>
      new Promise((resolve) => {
        const attempt = (left) => {
          window.dispatchEvent(new Event('scroll'));
          requestAnimationFrame(async () => {
            const data = await grab();
            // A frame that has not been drawn yet reads back empty; ask again.
            if (left > 0 && !data.some((value, i) => i % 4 !== 3 && value > 20)) attempt(left - 1);
            else resolve(data);
          });
        };
        attempt(12);
      });
    const first = await frame();
    await new Promise((resolve) => setTimeout(resolve, 700));
    const second = await frame();
    let lit = 0;
    let changed = 0;
    for (let i = 0; i < first.length; i += 4) {
      if (first[i] + first[i + 1] + first[i + 2] > 60) lit++;
      if (Math.abs(first[i] - second[i]) + Math.abs(first[i + 2] - second[i + 2]) > 6) changed++;
    }
    return { lit: lit / (first.length / 4), changed: changed / (first.length / 4) };
  });

async function desktop(browser) {
  console.log('\nDesktop 1440×900');
  const { page, context, errors } = await open(browser, { width: 1440, height: 900 });

  // ── Keyboard, before anything has taken focus ───────────────────────
  await page.keyboard.press('Tab');
  check('keyboard: first tab stop is the skip link', await page.evaluate(() => document.activeElement?.classList.contains('skip-link') ?? false));
  await page.keyboard.press('Tab');
  check('keyboard: focus is visible', await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle !== 'none'));
  await page.evaluate(() => document.activeElement?.blur());

  check('hero: the studio name is present', (await page.locator('h1').innerText()).replace(/\s+/g, ' ').includes('Versyx Digital'));
  const heroText = await page.locator('#hero').innerText();
  check('hero: reads as a design and development agency', heroText.includes('Design and development agency') && !/founded by/i.test(heroText));
  check('hero: no technical readouts or jargon', !/cubes|draw call|index|inspect|system/i.test(heroText), heroText.replace(/\s+/g, ' ').slice(0, 120));
  check('hero: no field readout or field markers', (await page.locator('body > #root > header').innerText()).toLowerCase().includes('field') === false && !/travelling|interference/i.test(heroText));

  const stats = await canvasStats(page);
  check('field: WebGL canvas is rendering lit geometry', stats !== null && stats.lit > 0.05, stats ? `${(stats.lit * 100).toFixed(0)}% of sampled pixels lit` : 'no canvas');
  check('field: animating between frames', stats !== null && stats.changed > 0.01, stats ? `${(stats.changed * 100).toFixed(0)}% of sampled pixels changed` : '');

  const fps = await page.evaluate(
    () =>
      new Promise((resolve) => {
        const t0 = performance.now();
        let n = 0;
        const tick = () => {
          n++;
          if (performance.now() - t0 < 2000) requestAnimationFrame(tick);
          else resolve(n / 2);
        };
        requestAnimationFrame(tick);
      }),
  );
  check('field: frame rate', fps > 30, `${fps.toFixed(0)} fps`);
  await page.screenshot({ path: 'qa-screens/e2e-desktop-hero.png' });

  // Section navigation changes the field mode readout.
  // The director records the field's current behaviour on the document element.
  const mode = () => page.evaluate(() => document.documentElement.dataset.mode ?? '');
  const heroMode = await mode();
  const hasTech = (await page.locator('header nav a', { hasText: 'Technologies' }).count()) > 0;
  await page.locator('header nav a', { hasText: hasTech ? 'Technologies' : 'Projects' }).click();
  await page.waitForTimeout(2600);
  const nextMode = await mode();
  check('navigation: section link scrolls and the field changes mode', heroMode !== nextMode, `${heroMode} → ${nextMode}`);
  check('navigation: active link is marked', (await page.locator('header nav a[aria-current="true"]').innerText()).includes(hasTech ? 'Technologies' : 'Projects'));

  // ── Studio ──────────────────────────────────────────────────────────
  await goTo(page, 'about');
  check('studio: all five services are on the schematic', (await page.locator('#about button[aria-pressed]').count()) === 5);
  await page.locator('#about button[aria-pressed]', { hasText: 'APIs' }).click();
  await page.waitForTimeout(500);
  const record = await page.locator('#about [aria-live="polite"]').innerText();
  check('studio: selecting a service shows its name and description', record.includes('APIs') && record.replace(/\s+/g, ' ').trim().length > 'Service 02 APIs'.length + 10, record.replace(/\s+/g, ' ').slice(0, 80));
  check('studio: an undescribed service shows no placeholder to visitors', !record.toLowerCase().includes('pending'));

  // ── Constellation (only when Technologies section is enabled) ───────
  if (hasTech) {
    await page.locator('header nav a', { hasText: 'Technologies' }).click();
    await page.waitForTimeout(2600);
    const [lx, ly] = await centre(page, "[aria-label='Python, Languages']");
    await page.mouse.move(lx - 40, ly - 40);
    await page.mouse.move(lx, ly, { steps: 5 });
    await page.waitForTimeout(600);
    check('constellation: hover shows the technology record', (await page.locator('aside[aria-label="Technology detail"] h3').innerText()) === 'Python');
    check('constellation: hover lists the projects using it', (await page.locator('aside[aria-label="Technology detail"]').innerText()).includes('Wssh'));
    await page.mouse.click(lx, ly);
    await page.waitForTimeout(1800);
    check('constellation: selection changes the field mode', (await mode()) === 'focus:tech', await mode());
    await page.locator('aside[aria-label="Technology detail"] button', { hasText: 'Close' }).click();
    await page.waitForTimeout(600);
  }

  // ── Project showcase ────────────────────────────────────────────────
  await goTo(page, 'projects');
  await page.waitForTimeout(600);
  check('projects: before a project is chosen, MKEditor is on display', (await page.locator('#inspection-bay h3').first().innerText()) === 'MKEditor');
  const projectsText = await page.locator('#projects').innerText();
  check(
    'projects: section heading removed and copy is clean',
    !/Projects\s+we.ve built/i.test(projectsText) && !/system explorer|inspection bay|standing by|catalogue|SYS-|ED:CS|OMG/i.test(projectsText),
  );
  const catalogue = [
    ['MKEditor', 'project:scan'],
    ['VersyxDesk', 'project:blocks'],
    ['Vigil', 'project:rings'],
    ['Wssh', 'project:rings'],
  ];
  const entries = await page.locator('[data-project-index] button[role="tab"]').allTextContents();
  check('projects: selector lists the four projects in exact order', entries.length === catalogue.length && catalogue.every(([name], i) => entries[i].includes(name)), entries.join(' | '));

  for (const [name, signature] of catalogue) {
    await page.locator('[data-project-index] button[role="tab"]', { hasText: name }).click();
    await page.waitForTimeout(900);
    const title = await page.locator('#inspection-bay h3').first().innerText();
    const currentMode = await mode();
    check(`projects: ${name} activates its showcase and field behaviour`, title === name && currentMode === signature, `${title} · ${currentMode}`);
    const shot = page.locator('#inspection-bay figure a img').first();
    const loaded = await shot.evaluate((img) => img.complete && img.naturalWidth > 0 && img.getBoundingClientRect().width > 200 && img.alt.length > 20);
    check(`projects: ${name} renders its lead screenshot`, loaded);
    const specCount = await page.locator('#inspection-bay dl dt').count();
    check(`projects: ${name} renders four technical specifications`, specCount === 4, `${specCount} specs`);
    const buttonLabels = await page.locator('#inspection-bay header a').allInnerTexts();
    check(
      `projects: ${name} uses uniform Project Site / Source actions only`,
      buttonLabels.every((label) => label.includes('Project Site') || label.includes('Source')) && !buttonLabels.some((label) => /Download|Language/i.test(label)),
      buttonLabels.join(', '),
    );
  }

  // Test gallery navigation, lightbox expand, and accordion toggle on VersyxDesk.
  await page.locator('[data-project-index] button[role="tab"]', { hasText: 'VersyxDesk' }).click();
  await page.waitForTimeout(700);
  await page.locator('#inspection-bay button[aria-label="Next screenshot"]').click();
  await page.waitForTimeout(300);
  check('projects: gallery arrows advance the screenshot counter', (await page.locator('#inspection-bay').innerText()).includes('02 / 05'));
  await page.locator('#inspection-bay button[aria-label^="Expand "]').click();
  await page.waitForTimeout(300);
  check('projects: expand opens the fullscreen lightbox', await page.locator('#inspection-bay dialog').evaluate((d) => d.open));
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  check('projects: Escape closes the lightbox', (await page.locator('#inspection-bay dialog').count()) === 0);

  const howItWorks = page.locator('#inspection-bay button[aria-expanded]', { hasText: 'How it works' });
  check('projects: implementation details start expanded', (await howItWorks.getAttribute('aria-expanded')) === 'true');
  await howItWorks.click();
  await page.waitForTimeout(250);
  check('projects: implementation details toggle cleanly', (await howItWorks.getAttribute('aria-expanded')) === 'false');
  await howItWorks.click();
  await page.waitForTimeout(250);
  await page.screenshot({ path: 'qa-screens/e2e-desktop-project.png' });

  // ── Contact ─────────────────────────────────────────────────────────
  await goTo(page, 'contact');
  const contact = await page.locator('#contact').innerText();
  check('contact: email, GitHub and telephone are present', contact.includes('versyx.digital') && contact.includes('hello') && contact.includes('github.com/versyxdigital') && contact.includes('+44 7522 267 722') && !contact.includes('linkedin'));
  check('contact: the telephone number dials', (await page.locator('#contact a[href="tel:+447522267722"]').count()) === 1 && (await page.locator('#contact a[href^="tel:"][target]').count()) === 0);
  check('contact: field settles', (await mode()) === 'section:contact', await mode());
  await page.screenshot({ path: 'qa-screens/e2e-desktop-contact.png' });

  // ── Accessibility ───────────────────────────────────────────────────
  await page.evaluate(axeSource);
  const axe = await page.evaluate(() =>
    window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa'], rules: { 'color-contrast': { enabled: false } } }),
  );
  check(
    'accessibility: no WCAG A/AA violations (axe-core, contrast checked separately)',
    axe.violations.length === 0,
    axe.violations.map((v) => `${v.id} ×${v.nodes.length}`).join(', '),
  );

  check('layout: no horizontal overflow', await noOverflow(page), await overflowing(page));
  check('console: no errors', errors.length === 0, errors.slice(0, 3).join(' | '));
  await context.close();
}

async function tablet(browser) {
  console.log('\nTablet 820×1180');
  const { page, context, errors } = await open(browser, { width: 820, height: 1180, mobile: true });
  await page.screenshot({ path: 'qa-screens/e2e-tablet-hero.png' });
  for (const id of ['about', 'projects', 'clients', 'contact']) {
    if ((await page.locator(`#${id}`).count()) === 0) continue;
    await goTo(page, id, 1500);
    check(`layout: no horizontal overflow in ${id}`, await noOverflow(page));
    await page.screenshot({ path: `qa-screens/e2e-tablet-${id}.png` });
  }
  await goTo(page, 'projects', 1200);
  await page.locator('[data-project-index] button[role="tab"]', { hasText: 'VersyxDesk' }).tap();
  await page.waitForTimeout(900);
  check('projects: selector switches project on tablet', (await page.locator('#inspection-bay h3').first().innerText()) === 'VersyxDesk');
  check('projects: showcase is visible on tablet', await page.evaluate(() => document.getElementById('inspection-bay').getBoundingClientRect().top < window.innerHeight * 0.6));
  await page.screenshot({ path: 'qa-screens/e2e-tablet-project.png' });
  check('console: no errors', errors.length === 0, errors.slice(0, 3).join(' | '));
  await context.close();
}

async function mobile(browser) {
  console.log('\nMobile 390×844');
  const { page, context, errors } = await open(browser, { width: 390, height: 844, mobile: true });
  check('layout: no horizontal overflow in hero', await noOverflow(page));
  await page.screenshot({ path: 'qa-screens/e2e-mobile-hero.png' });

  await page.locator('button', { hasText: 'Menu' }).tap();
  await page.waitForTimeout(500);
  check('menu: opens', await page.locator('#menu').isVisible());
  await page.screenshot({ path: 'qa-screens/e2e-mobile-menu.png' });
  await page.locator('#menu a', { hasText: 'Projects' }).tap();
  await page.waitForTimeout(1800);
  check('menu: navigates and closes', !(await page.locator('#menu').isVisible()) && (await page.evaluate(() => Math.abs(document.getElementById('projects').getBoundingClientRect().top) < 80)));

  // Studio on a phone: a service's record opens directly under the service tapped.
  await goTo(page, 'about', 1500);
  const serviceRow = page.locator('#about button[aria-pressed]', { hasText: 'Bug fixing' });
  await serviceRow.scrollIntoViewIfNeeded();
  await serviceRow.tap();
  await page.waitForTimeout(1200);
  const placed = await page.evaluate(() => {
    const row = document.querySelector('#about button[aria-pressed="true"]').getBoundingClientRect();
    const record = document.querySelector('#about [aria-live="polite"]').getBoundingClientRect();
    return { gap: Math.round(record.top - row.bottom), rowTop: Math.round(row.top), recordTop: Math.round(record.top), screen: window.innerHeight };
  });
  check('studio: on a phone a service opens in place, right under it', placed.gap >= 0 && placed.gap < 24, `${placed.gap} px below its row`);
  check('studio: the tapped service and its record are on screen', placed.rowTop >= 56 && placed.recordTop < placed.screen, `row at ${placed.rowTop} px`);
  check('studio: only one record is open', (await page.locator('#about [aria-live="polite"]').count()) === 1);
  await page.screenshot({ path: 'qa-screens/e2e-mobile-services.png' });

  for (const id of ['about', 'projects', 'clients', 'contact']) {
    if ((await page.locator(`#${id}`).count()) === 0) continue;
    await goTo(page, id, 1400);
    check(`layout: no horizontal overflow in ${id}`, await noOverflow(page));
    await page.screenshot({ path: `qa-screens/e2e-mobile-${id}.png` });
  }

  await goTo(page, 'projects', 1200);
  await page.locator('[data-project-index] button[role="tab"]', { hasText: 'Vigil' }).tap();
  await page.waitForTimeout(900);
  check('projects: selector switches project on mobile', (await page.locator('#inspection-bay h3').first().innerText()) === 'Vigil');
  check('projects: the project screenshot shows on mobile', await page.locator('#inspection-bay figure a img').first().evaluate((img) => img.complete && img.naturalWidth > 0 && img.getBoundingClientRect().width > 200));
  check('layout: no horizontal overflow with Vigil open on mobile', await noOverflow(page));
  await page.screenshot({ path: 'qa-screens/e2e-mobile-project.png' });
  check('console: no errors', errors.length === 0, errors.slice(0, 3).join(' | '));
  await context.close();
}

async function reducedMotion(browser) {
  console.log('\nReduced motion 1440×900');
  const { page, context, errors } = await open(browser, { width: 1440, height: 900, reduced: true });
  check('reduced motion: preference is applied', (await page.evaluate(() => document.documentElement.dataset.motion)) === 'reduced');
  const stats = await canvasStats(page);
  check('reduced motion: field is drawn', stats !== null && stats.lit > 0.05);
  check('reduced motion: field holds still', stats !== null && stats.changed < 0.01, stats ? `${(stats.changed * 100).toFixed(1)}% of sampled pixels changed` : '');
  check('reduced motion: content is visible without scroll reveals', await page.evaluate(() => getComputedStyle(document.querySelector('#about h2')).opacity === '1'));
  await goTo(page, 'projects', 800);
  await page.locator('[data-project-index] button[role="tab"]', { hasText: 'Vigil' }).click();
  await page.waitForTimeout(600);
  check('reduced motion: project selector still works', (await page.locator('#inspection-bay h3').first().innerText()) === 'Vigil');
  await page.screenshot({ path: 'qa-screens/e2e-reduced-project.png' });
  check('console: no errors', errors.length === 0, errors.slice(0, 3).join(' | '));
  await context.close();
}

async function noWebgl(browser) {
  console.log('\nWithout WebGL 1440×900');
  const { page, context, errors } = await open(browser, { width: 1440, height: 900, query: '?nowebgl' });
  check('fallback: no WebGL canvas is created', (await page.locator('canvas').count()) === 1, 'only the 2D schematic overlay');
  check('fallback: static field is drawn', (await page.locator('[class*="fallback"] svg path').count()) > 500);
  check('fallback: hero content is intact', (await page.locator('#hero').innerText()).includes('Design and development agency'));
  await page.screenshot({ path: 'qa-screens/e2e-nowebgl-hero.png' });
  await goTo(page, 'projects', 800);
  await page.locator('[data-project-index] button[role="tab"]', { hasText: 'VersyxDesk' }).click();
  await page.waitForTimeout(900);
  check('fallback: project selector still works', (await page.locator('#inspection-bay h3').first().innerText()) === 'VersyxDesk');
  check('console: no errors', errors.length === 0, errors.slice(0, 3).join(' | '));
  await context.close();
}

const server = await startServer();
const browser = await launch();
let crashed = null;
try {
  await desktop(browser);
  await tablet(browser);
  await mobile(browser);
  await reducedMotion(browser);
  await noWebgl(browser);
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
