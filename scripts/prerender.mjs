/**
 * Build-time static HTML prerenderer.
 *
 * Renders <App /> to semantic HTML via Vite's SSR build and injects it into
 * dist/index.html so the entire site is immediately readable, styled, and
 * crawlable even with JavaScript disabled.
 */
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'vite';

const rootDir = process.cwd();
const distDir = resolve(rootDir, 'dist');
const tmpDir = resolve(rootDir, '.prerender-tmp');
const htmlPath = resolve(distDir, 'index.html');
const PLACEHOLDER = '<!--app-html-->';

try {
  await build({
    root: rootDir,
    logLevel: 'silent',
    build: {
      ssr: 'src/entry-server.tsx',
      outDir: tmpDir,
      emptyOutDir: true,
      ssrEmitAssets: false,
    },
  });

  const entryUrl = pathToFileURL(resolve(tmpDir, 'entry-server.js')).href;
  const { render } = await import(entryUrl);
  // Normalise SSR root-relative /assets/ URLs to match the client build's base: './'.
  const appHtml = render().replace(/(src|href)="\/(assets\/[^"]+)"/g, '$1="./$2"');

  const template = readFileSync(htmlPath, 'utf8');
  if (!template.includes(PLACEHOLDER)) {
    throw new Error(`Missing ${PLACEHOLDER} placeholder in dist/index.html`);
  }

  // Verify every emitted relative asset referenced in prerendered HTML exists in dist/.
  const assetRefs = [...new Set([...appHtml.matchAll(/(?:src|href)="\.\/(assets\/[^"]+)"/g)].map((m) => m[1]))];
  if (assetRefs.length < 5) {
    throw new Error(`Expected at least 5 prerendered asset references, found ${assetRefs.length}`);
  }
  const missing = assetRefs.filter((rel) => !existsSync(resolve(distDir, rel)));
  if (missing.length > 0) {
    throw new Error(`Prerendered HTML references missing dist assets: ${missing.join(', ')}`);
  }

  const output = template.replace(PLACEHOLDER, appHtml);
  writeFileSync(htmlPath, output, 'utf8');
  console.log(`Prerendered dist/index.html (${appHtml.length.toLocaleString()} bytes of static HTML, ${assetRefs.length} verified assets)`);
} finally {
  rmSync(tmpDir, { recursive: true, force: true });
}
