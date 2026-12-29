(() => {
  'use strict';

  // A device-only preference: no cookies, requests, geolocation or redirects.
  const key = 'expiry.site-language.v1';
  // Shown on the English homepage to people whose browser asks for one of these first.
  const offers = {
    pl: ['Ta strona jest też po polsku.', 'Otwórz po polsku'],
    de: ['Diese Seite gibt es auch auf Deutsch.', 'Auf Deutsch öffnen'],
    fr: ['Cette page existe aussi en français.', 'Ouvrir en français'],
    es: ['Esta página también está en español.', 'Abrir en español'],
    it: ['Questa pagina è anche in italiano.', 'Apri in italiano'],
    'pt-br': ['Esta página também está em português.', 'Abrir em português'],
    ar: ['هذه الصفحة متاحة بالعربية أيضًا.', 'افتح بالعربية'],
    ja: ['このページは日本語でもご覧いただけます。', '日本語で開く']
  };
  const prompt = document.querySelector('[data-language-prompt]');
  let choice = null;
  const valid = value => value === 'en' || Object.hasOwn(offers, value);

  function readChoice() {
    try {
      const value = window.localStorage.getItem(key);
      return valid(value) ? value : null;
    } catch {
      // Keep this visit usable when browser storage is unavailable.
      return choice;
    }
  }

  // The first supported language wins, so an English browser with a backup PL stays English.
  function preferred() {
    const languages = Array.isArray(navigator.languages) && navigator.languages.length
      ? navigator.languages : [navigator.language];
    for (const language of languages) {
      if (typeof language !== 'string') continue;
      const base = language.toLowerCase().split('-')[0];
      const code = base === 'pt' ? 'pt-br' : base;
      if (valid(code)) return code;
    }
    return 'en';
  }

  function refresh() {
    choice = readChoice();
    if (!prompt) return;
    const code = preferred();
    prompt.hidden = document.documentElement.lang !== 'en' || Boolean(choice) || code === 'en';
    if (prompt.hidden) return;
    const [text, action] = offers[code];
    const line = prompt.querySelector('p');
    const link = prompt.querySelector('a');
    line.textContent = text;
    link.textContent = action;
    link.href = `/${code}/`;
    link.dataset.siteLanguage = code;
    for (const element of [line, link]) {
      element.lang = code === 'pt-br' ? 'pt-BR' : code;
      element.dir = code === 'ar' ? 'rtl' : 'ltr';
    }
  }

  document.addEventListener('click', event => {
    if (event.defaultPrevented) return;
    const control = event.target.closest('[data-site-language]');
    if (!control || !valid(control.dataset.siteLanguage)) return;
    const restoreFocus = prompt && prompt.contains(document.activeElement);
    choice = control.dataset.siteLanguage;
    try { window.localStorage.setItem(key, choice); } catch { /* Navigation still works. */ }
    if (prompt) prompt.hidden = true;
    if (restoreFocus) document.querySelector('.lang summary')?.focus();
    // Language links navigate normally, including keyboard and open-in-new-tab.
  });

  window.addEventListener('pageshow', refresh);
  window.addEventListener('languagechange', refresh);
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) refresh();
  });
  refresh();
})();
