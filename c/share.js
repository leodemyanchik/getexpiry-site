import { toSVG } from './vendor/bwip-js.mjs';
import { barcodeOptions } from './code-formats.js';
import { names, pick, apply } from '../assets/app-languages.js';
import { words } from './words.js';
const $ = id => document.getElementById(id);
let language = pick(navigator.languages ?? [navigator.language]);
$('language').replaceChildren(...Object.entries(names).map(([tag, name]) => {
  const option = new Option(name, tag); option.lang = tag; return option;
}));
let coupon, state = 'loading';
const token = new URL(location.href).searchParams.get('t');
const valid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(token ?? '');
const currencyLabel = value => ({
  PLN:'zł', EUR:'€', USD:'$', GBP:'£', RUB:'₽', UAH:'₴', CZK:'Kč',
  JPY:'¥', CNY:'CN¥', KRW:'₩',
})[String(value).trim().toUpperCase()] ?? String(value).trim().toUpperCase();
// Dates, amounts and codes stay left to right inside Arabic, Hebrew and Urdu text.
const ltr = value => `\u2066${value}\u2069`;
function render() {
  const w = words[language]; apply(language);
  document.title = `${w.title.replace(/[.。।۔]$|\u200b/g, '')} · Expiry`;
  document.querySelectorAll('[data-copy]').forEach(el => { el.textContent = w[el.dataset.copy]; });
  $('language').value = language;
  $('status').textContent = state === 'ready' ? '' : w[state];
  $('retry').hidden = state !== 'network';
  $('coupon').hidden = state !== 'ready';
  $('open-app').hidden = state !== 'ready';
  if (!coupon) return;
  $('store').textContent = coupon.store_name;
  const currency = currencyLabel(coupon.currency);
  const hasValue = coupon.has_value !== false;
  $('discount').hidden = !hasValue;
  $('discount').textContent = hasValue ? ltr(`${coupon.discount_value}${coupon.discount_type === 'percent' ? '%' : ' '+currency}`) : '';
  // A long amount gets a smaller size instead of a break inside the number.
  $('discount').style.setProperty('--longest', Math.max(4, ...$('discount').textContent.split(' ').map(part => part.length)));
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
  const hasExpiry = coupon.has_expiry !== false;
  const expired = hasExpiry && coupon.expiry_date < today;
  const used = !!coupon.used_at;
  if (used) $('status').textContent = w.used;
  $('coupon').classList.toggle('past', expired || used);
  $('expiry').hidden = !hasExpiry && !coupon.valid_from;
  $('expiry').replaceChildren(...[
    coupon.valid_from ? `${w.from} ${ltr(coupon.valid_from)}` : '',
    hasExpiry ? `${w.until} ${ltr(coupon.expiry_date)}${expired ? ' · '+w.expired : ''}` : '',
  ].filter(Boolean).map(text => {
    const line = document.createElement('span'); line.textContent = text; return line;
  }));
  $('minimum').textContent = coupon.min_spend == null ? '' : `${w.minimum}: ${ltr(`${coupon.min_spend} ${currency}`)}`;
  $('raw-code').textContent = coupon.code_value ?? '';
  $('promo').textContent = coupon.promo_code ?? '';
  $('code').replaceChildren();
  if (coupon.code_value && ['barcode','qr'].includes(coupon.code_type)) {
    try {
      // Locally bundled encoder; the coupon code is never sent to a QR service.
      const svg = toSVG(barcodeOptions(coupon));
      const doc = new DOMParser().parseFromString(svg, 'image/svg+xml');
      $('code').append(document.importNode(doc.documentElement, true));
    } catch { /* Keep the exact readable code if this symbology cannot encode it. */ }
  }
  $('checkout').hidden = expired || used || !coupon.code_value;
  $('open-app').href = `expiry://coupon?t=${token}`;
}
async function load() {
  coupon = null; state = valid ? 'loading' : 'error'; render();
  if (!valid) return;
  try {
    const result = await fetch(`https://dnjkbdolxsqmwndoczvd.supabase.co/functions/v1/shared-coupon?t=${token}`, {cache:'no-store',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(10000)});
    if (result.status === 404) {state='error'; render(); return;}
    if (!result.ok) throw new Error('unavailable');
    coupon = await result.json(); state='ready'; render();
  } catch {state='network'; render();}
}
$('language').addEventListener('change', e => {language=e.target.value; render();});
$('retry').addEventListener('click', load);
$('checkout').addEventListener('click', () => {
  $('large-code').replaceChildren(...Array.from($('code').childNodes).map(node => node.cloneNode(true)));
  const text = document.createElement('p'); text.textContent = coupon.code_value;
  $('large-code').append(text); $('fullscreen').showModal();
});
$('close').addEventListener('click', () => $('fullscreen').close());
load();
