// UI translations and language handling.
// Add a language by adding an entry to TRANSLATIONS and LANGUAGES.

const LANGUAGES = [
  { code: 'de', name: 'Deutsch' },
  { code: 'en', name: 'English' },
  { code: 'es', name: 'Español' },
  { code: 'fr', name: 'Français' },
  { code: 'ar', name: 'العربية', dir: 'rtl' }
];

const TRANSLATIONS = {
  de: {
    recentPairs: 'Zuletzt genutzt',
    useRecentPair: '{from} nach {to} auswählen',
    displaySettings: 'Anzeige',
    largeText: 'Große Schrift',
    highContrast: 'Hoher Kontrast',
    darkMode: 'Dunkelmodus',
    pageTitle: 'Einfacher Währungsrechner',
    title: 'Währungsrechner',
    language: 'Sprache',
    amount: 'Betrag',
    from: 'Von',
    to: 'Nach',
    swap: 'Währungen tauschen',
    footer: 'Kurse von open.er-api.com. Funktioniert offline mit gespeicherten Kursen.',
    popular: 'Beliebt',
    allCurrencies: 'Alle Währungen',
    invalidAmount: 'Bitte einen gültigen, nicht negativen Betrag eingeben.',
    conversionError: 'Umrechnungsfehler: {message}',
    rateMissing: 'Für diese Währung ist kein Kurs vorhanden.',
    offlineBuiltin: 'Offline – ungefähre eingebaute Kurse werden verwendet.',
    offlineSaved: 'Offline – gespeicherte Kurse vom {date} werden verwendet.',
    ratesFrom: 'Kurse vom {date}.',
    unknownDate: 'unbekannten Datum',
    speak: 'Ergebnis vorlesen',
    speakLabel: 'Vorlesen',
    spokenResult: '{from} sind {to}',
    autoSpeak: 'Bei jeder Änderung automatisch vorlesen',
    noVoice: 'Auf diesem Gerät ist keine Stimme für {language} installiert. Du kannst sie in den Geräte-Einstellungen unter „Sprachausgabe“ (Text-to-Speech) hinzufügen.'
  },
  en: {
    recentPairs: 'Recently used',
    useRecentPair: 'Select {from} to {to}',
    displaySettings: 'Display',
    largeText: 'Large text',
    highContrast: 'High contrast',
    darkMode: 'Dark mode',
    pageTitle: 'Simple Currency Calculator',
    title: 'Currency Calculator',
    language: 'Language',
    amount: 'Amount',
    from: 'From',
    to: 'To',
    swap: 'Swap currencies',
    footer: 'Rates by open.er-api.com. Works offline with saved rates.',
    popular: 'Popular',
    allCurrencies: 'All currencies',
    invalidAmount: 'Enter a valid non-negative amount.',
    conversionError: 'Conversion error: {message}',
    rateMissing: 'No rate available for this currency.',
    offlineBuiltin: 'Offline – using approximate built-in rates.',
    offlineSaved: 'Offline – using saved rates from {date}.',
    ratesFrom: 'Rates from {date}.',
    unknownDate: 'unknown date',
    speak: 'Read result aloud',
    speakLabel: 'Read aloud',
    spokenResult: '{from} equals {to}',
    autoSpeak: 'Read aloud automatically when something changes',
    noVoice: 'This device has no voice installed for {language}. You can add one in your device settings under “Text-to-speech”.'
  },
  es: {
    recentPairs: 'Usados recientemente',
    useRecentPair: 'Elegir de {from} a {to}',
    displaySettings: 'Pantalla',
    largeText: 'Letra grande',
    highContrast: 'Alto contraste',
    darkMode: 'Modo oscuro',
    pageTitle: 'Calculadora de divisas sencilla',
    title: 'Calculadora de divisas',
    language: 'Idioma',
    amount: 'Cantidad',
    from: 'De',
    to: 'A',
    swap: 'Intercambiar divisas',
    footer: 'Tipos de cambio de open.er-api.com. Funciona sin conexión con los tipos guardados.',
    popular: 'Populares',
    allCurrencies: 'Todas las divisas',
    invalidAmount: 'Introduce una cantidad válida y no negativa.',
    conversionError: 'Error de conversión: {message}',
    rateMissing: 'No hay tipo de cambio para esta divisa.',
    offlineBuiltin: 'Sin conexión: se usan tipos aproximados integrados.',
    offlineSaved: 'Sin conexión: se usan los tipos guardados del {date}.',
    ratesFrom: 'Tipos del {date}.',
    unknownDate: 'fecha desconocida',
    speak: 'Leer el resultado en voz alta',
    speakLabel: 'Escuchar',
    spokenResult: '{from} son {to}',
    autoSpeak: 'Leer en voz alta automáticamente con cada cambio',
    noVoice: 'Este dispositivo no tiene ninguna voz instalada para {language}. Puedes añadirla en los ajustes del dispositivo, en «Texto a voz».'
  },
  fr: {
    recentPairs: 'Utilisées récemment',
    useRecentPair: 'Choisir {from} vers {to}',
    displaySettings: 'Affichage',
    largeText: 'Grands caractères',
    highContrast: 'Contraste élevé',
    darkMode: 'Mode sombre',
    pageTitle: 'Convertisseur de devises simple',
    title: 'Convertisseur de devises',
    language: 'Langue',
    amount: 'Montant',
    from: 'De',
    to: 'Vers',
    swap: 'Inverser les devises',
    footer: 'Taux fournis par open.er-api.com. Fonctionne hors ligne avec les taux enregistrés.',
    popular: 'Populaires',
    allCurrencies: 'Toutes les devises',
    invalidAmount: 'Saisissez un montant valide et non négatif.',
    conversionError: 'Erreur de conversion : {message}',
    rateMissing: 'Aucun taux disponible pour cette devise.',
    offlineBuiltin: 'Hors ligne – utilisation de taux intégrés approximatifs.',
    offlineSaved: 'Hors ligne – utilisation des taux enregistrés du {date}.',
    ratesFrom: 'Taux du {date}.',
    unknownDate: 'date inconnue',
    speak: 'Lire le résultat à voix haute',
    speakLabel: 'Écouter',
    spokenResult: '{from}, c\'est {to}',
    autoSpeak: 'Lire automatiquement à chaque changement',
    noVoice: 'Aucune voix n’est installée pour {language} sur cet appareil. Vous pouvez en ajouter une dans les réglages de l’appareil, sous « Synthèse vocale ».'
  },
  ar: {
    recentPairs: 'المستخدمة مؤخرًا',
    useRecentPair: 'اختيار من {from} إلى {to}',
    displaySettings: 'العرض',
    largeText: 'خط كبير',
    highContrast: 'تباين عالٍ',
    darkMode: 'الوضع الداكن',
    pageTitle: 'حاسبة عملات بسيطة',
    title: 'حاسبة العملات',
    language: 'اللغة',
    amount: 'المبلغ',
    from: 'من',
    to: 'إلى',
    swap: 'تبديل العملات',
    footer: 'الأسعار من open.er-api.com. يعمل دون اتصال بالأسعار المحفوظة.',
    popular: 'الأكثر استخدامًا',
    allCurrencies: 'جميع العملات',
    invalidAmount: 'أدخل مبلغًا صالحًا غير سالب.',
    conversionError: 'خطأ في التحويل: {message}',
    rateMissing: 'لا يتوفر سعر لهذه العملة.',
    offlineBuiltin: 'غير متصل – يتم استخدام أسعار تقريبية مدمجة.',
    offlineSaved: 'غير متصل – يتم استخدام الأسعار المحفوظة بتاريخ {date}.',
    ratesFrom: 'الأسعار بتاريخ {date}.',
    unknownDate: 'تاريخ غير معروف',
    speak: 'قراءة النتيجة بصوت عالٍ',
    speakLabel: 'استماع',
    spokenResult: '{from} تساوي {to}',
    autoSpeak: 'القراءة بصوت عالٍ تلقائيًا عند كل تغيير',
    noVoice: 'لا يوجد صوت مثبت للغة {language} على هذا الجهاز. يمكنك إضافته من إعدادات الجهاز ضمن «تحويل النص إلى كلام».'
  }
};

const LANGUAGE_KEY = 'language_v1';
const DEFAULT_LANGUAGE = 'en';

function isSupportedLanguage(code) {
  return Object.prototype.hasOwnProperty.call(TRANSLATIONS, code);
}

// Saved choice first, then the browser's preferred languages, then English.
function detectLanguage() {
  try {
    const saved = localStorage.getItem(LANGUAGE_KEY);
    if (saved && isSupportedLanguage(saved)) return saved;
  } catch (e) {
    console.warn('Failed to read saved language', e);
  }
  const preferred = navigator.languages && navigator.languages.length
    ? navigator.languages
    : [navigator.language || ''];
  for (const tag of preferred) {
    const code = String(tag).toLowerCase().split('-')[0];
    if (isSupportedLanguage(code)) return code;
  }
  return DEFAULT_LANGUAGE;
}

let currentLanguage = detectLanguage();

function saveLanguage(code) {
  try {
    localStorage.setItem(LANGUAGE_KEY, code);
  } catch (e) {
    console.warn('Failed to save language', e);
  }
}

// Translate a key, filling {placeholders} from params.
function t(key, params) {
  const table = TRANSLATIONS[currentLanguage] || TRANSLATIONS[DEFAULT_LANGUAGE];
  let text = table[key] != null ? table[key] : TRANSLATIONS[DEFAULT_LANGUAGE][key];
  if (text == null) return key;
  if (params) {
    text = text.replace(/\{(\w+)\}/g, (m, name) => (name in params ? params[name] : m));
  }
  return text;
}

// Locale used for numbers and dates. Arabic keeps Western digits so results
// match what is typed into the amount field.
function currentLocale() {
  return currentLanguage === 'ar' ? 'ar-u-nu-latn' : currentLanguage;
}

function currentDirection() {
  const lang = LANGUAGES.find(l => l.code === currentLanguage);
  return lang && lang.dir === 'rtl' ? 'rtl' : 'ltr';
}

// Wrap text in a left-to-right isolate, so "1 USD = 0.92 EUR" keeps its order
// inside right-to-left text.
function ltr(text) {
  return '⁦' + text + '⁩';
}

// Localized currency name, if the browser knows it.
let currencyNamesCache = { lang: null, names: null };
function localizedCurrencyName(code) {
  if (currencyNamesCache.lang !== currentLanguage) {
    let names = null;
    try {
      if (typeof Intl !== 'undefined' && Intl.DisplayNames) {
        names = new Intl.DisplayNames([currentLanguage], { type: 'currency', fallback: 'none' });
      }
    } catch (e) {
      names = null;
    }
    currencyNamesCache = { lang: currentLanguage, names };
  }
  if (!currencyNamesCache.names) return null;
  try {
    return currencyNamesCache.names.of(code) || null;
  } catch (e) {
    return null;
  }
}

// Fill every element marked with data-i18n (text) or data-i18n-attr
// ("attr:key;attr:key") and set the page's language and direction.
function applyStaticTranslations() {
  document.documentElement.lang = currentLanguage;
  document.documentElement.dir = currentDirection();
  document.title = t('pageTitle');
  document.querySelectorAll('[data-i18n]').forEach(node => {
    node.textContent = t(node.getAttribute('data-i18n'));
  });
  document.querySelectorAll('[data-i18n-attr]').forEach(node => {
    node.getAttribute('data-i18n-attr').split(';').forEach(pair => {
      const [attr, key] = pair.split(':').map(s => s.trim());
      if (attr && key) node.setAttribute(attr, t(key));
    });
  });
}
