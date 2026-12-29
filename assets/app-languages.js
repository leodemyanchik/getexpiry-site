// Languages of the Expiry app, shared by /c/ and /auth/confirmed/.
export const names = {
 "id": "Bahasa Indonesia",
 "ms": "Bahasa Melayu",
 "ca": "Català",
 "cs": "Čeština",
 "da": "Dansk",
 "de": "Deutsch",
 "en": "English",
 "es": "Español",
 "fr": "Français",
 "hr": "Hrvatski",
 "it": "Italiano",
 "hu": "Magyar",
 "nl": "Nederlands",
 "nb": "Norsk bokmål",
 "pl": "Polski",
 "pt-BR": "Português (Brasil)",
 "pt-PT": "Português (Portugal)",
 "ro": "Română",
 "sk": "Slovenčina",
 "sl": "Slovenščina",
 "fi": "Suomi",
 "sv": "Svenska",
 "vi": "Tiếng Việt",
 "tr": "Türkçe",
 "el": "Ελληνικά",
 "ru": "Русский",
 "uk": "Українська",
 "he": "עברית",
 "ur": "اردو",
 "ar": "العربية",
 "mr": "मराठी",
 "hi": "हिन्दी",
 "bn": "বাংলা",
 "pa": "ਪੰਜਾਬੀ",
 "gu": "ગુજરાતી",
 "or": "ଓଡ଼ିଆ",
 "ta": "தமிழ்",
 "te": "తెలుగు",
 "kn": "ಕನ್ನಡ",
 "ml": "മലയാളം",
 "th": "ไทย",
 "ko": "한국어",
 "ja": "日本語",
 "zh-Hans": "简体中文",
 "zh-Hant": "繁體中文",
};
const rtl = ['ar', 'he', 'ur'];
const aliases = {no: 'nb', nn: 'nb', iw: 'he', in: 'id'};

function match(tag) {
  const [base, ...rest] = tag.toLowerCase().split(/[-_]/);
  if (base === 'zh') return rest.some(part => ['hant', 'tw', 'hk', 'mo'].includes(part)) ? 'zh-Hant' : 'zh-Hans';
  if (base === 'pt') return !rest.length || rest.includes('br') ? 'pt-BR' : 'pt-PT';
  const language = aliases[base] ?? base;
  return language in names ? language : null;
}

// The first browser language that the app supports, otherwise English.
export function pick(tags) {
  for (const tag of tags ?? []) {
    const language = match(tag);
    if (language) return language;
  }
  return 'en';
}

export function apply(language) {
  document.documentElement.lang = language;
  document.documentElement.dir = rtl.includes(language) ? 'rtl' : 'ltr';
}
