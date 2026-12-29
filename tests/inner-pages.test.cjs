// Guides, privacy and terms share the homepage look: assets/home/home.css + assets/inner.css.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = path.resolve(__dirname, '..');
const base = process.env.SITE_URL || 'http://127.0.0.1:8766';
const routes = [...require('./seo-pages.cjs').filter(p => p.topic !== 'home').map(p => p.route), '/privacy/', '/terms/'];
(async () => {
  const browser = await chromium.launch({headless: true, channel: 'chrome'});
  try {
    const page = await browser.newPage({reducedMotion: 'reduce'});
    const errors = [], missing = [], external = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('response', r => { if (r.status() >= 400) missing.push(r.url()); });
    page.on('request', r => { if (!r.url().startsWith(base)) external.push(r.url()); });
    for (const route of routes) {
      const html = fs.readFileSync(path.join(root, route, 'index.html'), 'utf8');
      const styles = [...html.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map(m => m[1]);
      assert.deepEqual(styles, ['/assets/site-analytics.css', '/assets/home/home.css', '/assets/inner.css'], route);
      for (const width of [320, 375, 768, 812, 1024, 1440]) {
        await page.setViewportSize({width, height: width === 812 ? 375 : 812});
        await page.goto(base + route);
        await page.evaluate(() => document.fonts.ready);
        // Measure after the page has been drawn at the new size.
        await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
        const wide = await page.evaluate(() => [document.documentElement.scrollWidth > innerWidth ? 'page' : '',
          ...[...document.querySelectorAll('header a, main :is(h1,h2,h3,p,li,a,summary), footer a')].filter(e => {
            const r = e.getBoundingClientRect(); return r.width && (r.left < -1 || r.right > innerWidth + 1);
          }).map(e => e.textContent.trim().slice(0, 30))].filter(Boolean));
        assert.deepEqual(wide, [], `fits: ${route} at ${width}`);
        const header = await page.evaluate(() => {
          const [brand, ...rest] = [...document.querySelectorAll('.header a')].map(e => e.getBoundingClientRect()).filter(r => r.width);
          return rest.every(r => r.left >= brand.right) && brand.top >= 0;
        });
        assert.ok(header, `header does not overlap: ${route} at ${width}`);
      }
    }
    assert.deepEqual(errors, []); assert.deepEqual(missing, []); assert.deepEqual(external, []);
    console.log(`Inner page checks passed: ${routes.length} pages at six sizes, no overflow, missing files or external requests.`);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
