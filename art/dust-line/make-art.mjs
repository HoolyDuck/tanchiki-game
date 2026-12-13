#!/usr/bin/env node
// Renders the "Dust Line" art pack (art.js, drawn on canvas in a headless browser)
// into public/assets/packs/claude-v2/: tiles.png (Toy box tile ids plus rows 10-11 for grass and asphalt) and sprites/*.png.
//
// Usage (repo root): node art/dust-line/make-art.mjs
// Needs Playwright: `playwright` with its Chromium, or `playwright-core` plus an installed
// Edge/Chrome (found through NODE_PATH, e.g. NODE_PATH=<dir>/node_modules).
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(HERE, '..', '..', 'public', 'assets', 'packs', 'claude-v2');
const require = createRequire(import.meta.url);

let browser;
try {
  browser = await require('playwright').chromium.launch();
} catch {
  browser = await require('playwright-core').chromium.launch({ channel: 'msedge' });
}
const page = await browser.newPage();
page.on('pageerror', (e) => { console.error('page error:', e.message); process.exitCode = 1; });
await page.setContent('<html><body></body></html>');
await page.addScriptTag({ path: path.join(HERE, 'art.js') });
const files = await page.evaluate(() => window.__ART);
await browser.close();

for (const [rel, url] of Object.entries(files)) {
  const f = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, Buffer.from(url.split(',')[1], 'base64'));
}
console.log(`wrote ${Object.keys(files).length} files to ${path.relative(process.cwd(), OUT)}`);
