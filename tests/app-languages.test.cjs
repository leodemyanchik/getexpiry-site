// /c/ (shared coupon) and /auth/confirmed/ in every language of the app.
// The coupon service is mocked: no real coupon or token is used.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = path.resolve(__dirname, '..');
const base = process.env.SITE_URL || 'http://127.0.0.1:8766';
const load = file => import('data:text/javascript;base64,' + fs.readFileSync(path.join(root, file)).toString('base64'));
const token = '00000000-0000-4000-8000-000000000000';
const coupon = {store_name: 'Example Store', discount_type: 'amount', discount_value: 25, currency: 'EUR', valid_from: '2026-01-02',
  expiry_date: '2099-12-31', min_spend: 100, code_type: 'qr', code_value: 'EXAMPLE-QR-0001', promo_code: 'SAVE25'};

(async () => {
  const {names, pick} = await load('assets/app-languages.js');
  const share = (await load('c/words.js')).words, auth = (await load('auth/confirmed/words.js')).words;
  const tags = Object.keys(names);
  assert.equal(new Set(tags.map(t => t.split('-')[0])).size, 43, 'all 43 app languages');
  for (const [file, words] of [['c', share], ['auth', auth]]) {
    assert.deepEqual(Object.keys(words).sort(), [...tags].sort(), file);
    for (const tag of tags) {
      assert.deepEqual(Object.keys(words[tag]), Object.keys(words.en), `${file} ${tag}`);
      for (const [key, text] of Object.entries(words[tag])) {
        assert.ok(text.trim() === text && text, `${file} ${tag} ${key}`);
        if (tag !== 'en' && !['privacyLink'].includes(key)) assert.notEqual(text, words.en[key], `${file} ${tag} ${key} is translated`);
      }
    }
  }
  for (const [list, want] of [[['de-AT'], 'de'], [['no'], 'nb'], [['nn-NO'], 'nb'], [['iw-IL'], 'he'], [['zh-TW'], 'zh-Hant'], [['zh-Hant-HK'], 'zh-Hant'],
    [['zh-CN'], 'zh-Hans'], [['pt'], 'pt-BR'], [['pt-BR'], 'pt-BR'], [['pt-PT'], 'pt-PT'], [['es-419'], 'es'], [['sw', 'uk-UA'], 'uk'], [['sw'], 'en'], [[], 'en']]) assert.equal(pick(list), want, String(list));

  const browser = await chromium.launch({headless: true, channel: 'chrome'});
  // The gift on the ticket sticks out on purpose, so the page itself must not scroll sideways.
  const outside = () => [...document.querySelectorAll('body *')].filter(e => {
    if (e.closest('svg,select,.sr-only,dialog:not([open])')) return false;
    const r = e.getBoundingClientRect(); return r.width && (r.left < -1 || r.right > innerWidth + 1 || !e.matches('.shared,.ticket') && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline');
  }).map(e => `${e.tagName} ${e.textContent.trim().slice(0, 40)}`).concat(document.documentElement.scrollWidth > innerWidth ? ['page'] : []);
  const wide = [];
  // Everything comes from the site itself: no outside fonts or trackers on these two pages.
  const outsideHosts = new Set();
  const watch = page => page.on('request', r => { const {protocol, origin, hostname} = new URL(r.url()); if (protocol.startsWith('http') && origin !== base && !hostname.endsWith('.supabase.co')) outsideHosts.add(hostname); });
  const sharedCoupon = async part => {
    const page = await browser.newPage({locale: 'de-DE'}); const errors = []; page.setDefaultTimeout(40000); watch(page);
    page.on('pageerror', e => errors.push(e.message));
    // Drawing a QR code for every language is slow, so the languages use a text code and the QR is checked once after.
    let reply = {status: 200, json: {...coupon, code_type: 'text'}};
    await page.route('https://*.supabase.co/**', r => r.fulfill({...reply, headers: {'access-control-allow-origin': '*'}}));
    // python -m http.server on Windows sends .mjs as text/plain, which browsers refuse.
    await page.route('**/*.mjs', r => r.fulfill({path: path.join(root, new URL(r.request().url()).pathname), contentType: 'text/javascript'}));
    await page.goto(`${base}/c/?t=${token}`); await page.locator('#coupon').waitFor();
    assert.equal(await page.evaluate(() => document.documentElement.lang), 'de', 'browser language is used');
    for (const tag of part) {
      await page.selectOption('#language', tag);
      const seen = await page.evaluate(() => ({lang: document.documentElement.lang, dir: document.documentElement.dir, title: document.title,
        copy: [...document.querySelectorAll('[data-copy]')].map(e => [e.dataset.copy, e.textContent]), expiry: document.getElementById('expiry').textContent, minimum: document.getElementById('minimum').textContent,
        gift: ['store', 'discount'].some(id => { const range = document.createRange(); range.selectNodeContents(document.getElementById(id));
          const text = range.getBoundingClientRect(), card = document.getElementById('coupon').getBoundingClientRect();
          return document.documentElement.dir === 'rtl' ? text.left < card.left + 110 : text.right > card.right - 110; })}));
      assert.equal(seen.gift, false, `${tag}: the gift does not cover the store or the amount`);
      assert.equal(seen.lang, tag); assert.equal(seen.dir, ['ar', 'he', 'ur'].includes(tag) ? 'rtl' : 'ltr', tag);
      for (const [key, text] of seen.copy) assert.equal(text, share[tag][key], `${tag} ${key}`);
      assert.ok(seen.title.endsWith(' · Expiry') && seen.expiry.includes(share[tag].until) && seen.expiry.includes(share[tag].from) && seen.minimum.includes(share[tag].minimum), tag);
      for (const width of [1280, 390, 320]) {
        await page.setViewportSize({width, height: 800});
        wide.push(...(await page.evaluate(outside)).map(text => `/c/ ${tag} ${width}: ${text}`));
      }
    }
    if (!part.includes('ar')) { assert.deepEqual(errors, []); await page.close(); return; }
    reply = {status: 200, json: coupon}; await page.reload(); await page.locator('#code svg').waitFor();
    await page.selectOption('#language', 'ar'); await page.click('#checkout');
    assert.ok(await page.locator('#large-code svg').isVisible()); await page.click('#close');
    reply = {status: 200, json: {...coupon, code_type: 'text', discount_value: 1250000, currency: 'UZS', expiry_date: '2026-01-31'}}; await page.reload(); await page.locator('#coupon').waitFor();
    assert.deepEqual(await page.evaluate(() => { const range = document.createRange(), node = document.getElementById('discount').firstChild; range.setStart(node, 1); range.setEnd(node, 8);
      return [range.toString(), range.getClientRects().length, document.getElementById('coupon').classList.contains('past'), document.getElementById('checkout').hidden]; }), ['1250000', 1, true, true], 'a long amount stays whole and an expired coupon looks expired');
    reply = {status: 404, json: {}}; await page.reload();
    await page.waitForFunction(text => document.getElementById('status').textContent === text, share.de.error);
    assert.deepEqual(errors, []); await page.close();
  };
  const confirmation = async part => {
    const errors = [];
    for (const [index, tag] of part.entries()) {
      const context = await browser.newContext({locale: tag, viewport: {width: 320, height: 800}}); const page = await context.newPage();
      page.setDefaultTimeout(40000); page.on('pageerror', e => errors.push(e.message)); watch(page);
      const [query, mode] = [['?type=recovery', 'recovery'], ['?type=signup', 'confirmation'], ['', 'fallback']][index % 3];
      await page.goto(`${base}/auth/confirmed/${query}`);
      await page.waitForFunction(text => document.getElementById('hint').textContent === text, auth[tag].hint);
      const seen = await page.evaluate(() => [document.documentElement.lang, title.textContent, subtitle.textContent, btn.textContent, btn.getAttribute('href')]);
      assert.deepEqual(seen, [tag, auth[tag][`${mode}Title`], auth[tag][`${mode}Text`], auth[tag].button, `io.supabase.expiry://auth/callback${query}`], tag);
      for (const each of ['recovery', 'confirmation', 'fallback']) {
        await page.evaluate(([a, b]) => { title.textContent = a; subtitle.textContent = b; }, [auth[tag][`${each}Title`], auth[tag][`${each}Text`]]);
        wide.push(...(await page.evaluate(outside)).map(text => `/auth/ ${tag} ${each}: ${text}`));
      }
      await context.close();
    }
    assert.deepEqual(errors, []);
  };
  const withoutTexts = async () => {
    const page = await browser.newPage({locale: 'de-DE'});
    await page.route('**/words.js', r => r.abort()); watch(page);
    await page.goto(`${base}/auth/confirmed/?type=recovery#example=1`);
    assert.equal(await page.locator('#btn').getAttribute('href'), 'io.supabase.expiry://auth/callback?type=recovery#example=1', 'the link works without the texts');
    assert.equal(await page.locator('#title').textContent(), 'Continue in Expiry'); await page.close();
  };
  try {
    const halves = [0, 1].map(half => tags.filter((_, index) => index % 2 === half));
    await Promise.all([withoutTexts(), ...halves.flatMap(half => [sharedCoupon(half), confirmation(half)])]);
    assert.deepEqual(wide, [], 'everything fits'); assert.deepEqual([...outsideHosts], []);
    console.log(`App language checks passed: ${tags.length} language versions, shared coupon at three widths, three auth messages, right-to-left, link kept without texts.`);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
