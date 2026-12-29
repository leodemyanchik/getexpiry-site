const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = path.resolve(__dirname, '..');
const base = process.env.SITE_URL || 'http://127.0.0.1:8766';
(async () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.ok(html.includes('rel="canonical" href="https://getexpiry.me/"'));
  assert.ok(!html.includes('noindex'));
  const sitemap = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
  assert.equal((sitemap.match(/<loc>/g) || []).length, require('./seo-pages.cjs').length + 2);
  assert.ok(!sitemap.includes('/c/') && !sitemap.includes('/auth/'));
  assert.ok(fs.readFileSync(path.join(root, 'c/index.html'), 'utf8').includes('noindex'));
  const browser = await chromium.launch({headless: true, channel: 'chrome'});
  try {
    const homes = require('./seo-pages.cjs').filter(p => p.topic === 'home');
    const errors = [], missing = [];
    const page = await browser.newPage({reducedMotion: 'reduce'});
    page.on('pageerror', e => errors.push(e.message));
    page.on('response', r => { if (r.status() >= 400) missing.push(r.url()); });
    for (const {route, lang} of homes) {
      const store = lang === 'en' ? '' : `?l=${lang}`;
      for (const width of [320, 375, 768, 812, 1024, 1440]) {
        await page.setViewportSize({width, height: width === 812 ? 375 : 812});
        await page.goto(base + route);
        await page.evaluate(() => document.fonts.ready);
        const where = `${route} at ${width}`;
        assert.equal(await page.locator('h1').count(), 1);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `overflow: ${where}`);
        // The headline, text and button of the first screen stay inside it.
        const hero = await page.evaluate(() => [...document.querySelectorAll('.hero h1 .ln>span,.hero>a')].map(e => e.getBoundingClientRect().toJSON()));
        for (const box of hero) assert.ok(box.left >= 0 && box.right <= width, `hero fits: ${where}`);
        // Both consent buttons are reachable without scrolling.
        for (const box of await page.locator('.analytics-consent button').evaluateAll(b => b.map(e => e.getBoundingClientRect().toJSON()))) {
          assert.ok(box.height >= 44 && box.left >= 0 && box.right <= width && box.bottom <= (width === 812 ? 375 : 812), `consent buttons: ${where}`);
        }
        for (const href of await page.locator('a[href*="apps.apple.com"]').evaluateAll(links => links.map(link => link.href))) {
          assert.equal(href, `https://apps.apple.com/app/id6780260457${store}`);
        }
      }
      await page.locator('[data-consent=denied]').click();
      await page.locator('.lang summary').click();
      assert.equal(await page.locator('.lang a:visible').count(), homes.length, `language menu: ${route}`);
      await page.keyboard.press('Escape');
      const faq = page.locator('.faq details').first();
      await faq.locator('summary').click();
      assert.ok(await faq.getAttribute('open') !== null);
      await page.locator('.analytics-settings').click();
      assert.equal(await page.locator('.analytics-consent').isVisible(), true, `consent can be changed: ${route}`);
      await page.evaluate(() => localStorage.clear());
    }
    assert.deepEqual(errors, []);
    assert.deepEqual(missing, []);
    assert.equal((await page.request.get(`${base}/robots.txt`)).status(), 200);
    assert.equal((await page.request.get(`${base}/sitemap.xml`)).status(), 200);
    console.log(`Landing checks passed: ${homes.length} languages at six sizes, language menu, consent, FAQ, App Store links, SEO files.`);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
