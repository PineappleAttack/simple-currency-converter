// Currency calculator: daily rate fetch (open.er-api.com) with localStorage caching
// and a short status line showing the rates date or offline state.
// UI text comes from i18n.js (t(), currentLanguage), loaded before this file.

// Minimal static fallback rates (used only if no cached rates and fetch fails).
const FALLBACK_RATES = {
  "USD": 1.0,
  "EUR": 0.92,
  "GBP": 0.79,
  "JPY": 156.5,
  "AUD": 1.55,
  "CAD": 1.36,
  "CHF": 0.92,
  "CNY": 7.23,
  "INR": 83.2,
  "BRL": 5.25,
  "ISK": 128.5
};

const STORAGE_KEY = 'frankfurter_rates_v2';
const CACHE_SCHEMA = 'frankfurter_cache_v2';
const MS_PER_DAY = 24 * 60 * 60 * 1000;
const SELECTION_KEY = 'currency_selection_v1';
// After a failed fetch, wait this long before trying again (kept in memory only,
// so a failed attempt never counts as a successful check in the stored cache).
const RETRY_AFTER_FAILURE_MS = 5 * 60 * 1000;
let lastFailedFetchAt = 0;

const el = id => document.getElementById(id);
const fromSel = el('from');
const toSel = el('to');
const amountInput = el('amount');
const resultDiv = el('result');
const rateDiv = el('rate');
const metaDiv = el('meta');
const errorDiv = el('error');
const swapBtn = el('swap');
const langSel = el('lang');
const speakBtn = el('speak');
const spokenDiv = el('spoken');
const autoSpeakBox = el('auto-speak');
const autoSpeakRow = el('auto-speak-row');
const voiceHint = el('voice-hint');
const AUTO_SPEAK_KEY = 'auto_speak_v1';

let currentRates = null; // { base: 'EUR', rates: {...}, date: 'YYYY-MM-DD' }
let availableCurrencies = [];
let lastMeta = null; // last status shown, re-rendered on language change
let spokenText = ''; // current result as a full sentence for read-aloud

function readCache() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);

    // Tolerate older shapes: if there's no schema, try to map common fields.
    if (!parsed.schema) {
      // old-cache shape might be { base, rates, lastUpdated, lastChecked, dataVersion? }
      return {
        schema: CACHE_SCHEMA,
        dataVersion: parsed.dataVersion != null ? parsed.dataVersion : 1,
        base: parsed.base || 'EUR',
        rates: parsed.rates || parsed,
        lastUpdated: parsed.lastUpdated || null,
        lastChecked: parsed.lastChecked || null,
        note: parsed.note || null
      };
    }

    // A cache that only holds the built-in fallback table is not real data:
    // ignore it so it never masks or replaces genuinely fetched rates.
    if (parsed.note === 'fallback' || parsed.dataVersion === 0) return null;

    // If schema matches or is a newer known shape, return it directly
    return parsed;
  } catch (e) {
    console.warn('Failed to read rates cache', e);
    return null;
  }
}

function writeCache(obj) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(obj));
  } catch (e) {
    console.warn('Failed to write rates cache', e);
  }
}

const CURRENCY_NAMES = {
  AUD: 'Australian Dollar',
  BGN: 'Bulgarian Lev',
  BRL: 'Brazilian Real',
  CAD: 'Canadian Dollar',
  CHF: 'Swiss Franc',
  CNY: 'Chinese Renminbi',
  CZK: 'Czech Koruna',
  DKK: 'Danish Krone',
  EUR: 'Euro',
  GBP: 'British Pound',
  HKD: 'Hong Kong Dollar',
  HUF: 'Hungarian Forint',
  IDR: 'Indonesian Rupiah',
  ILS: 'Israeli Shekel',
  INR: 'Indian Rupee',
  ISK: 'Icelandic Króna',
  JPY: 'Japanese Yen',
  KRW: 'South Korean Won',
  MXN: 'Mexican Peso',
  MYR: 'Malaysian Ringgit',
  NOK: 'Norwegian Krone',
  NZD: 'New Zealand Dollar',
  PHP: 'Philippine Peso',
  PLN: 'Polish Złoty',
  RON: 'Romanian Leu',
  SEK: 'Swedish Krona',
  SGD: 'Singapore Dollar',
  THB: 'Thai Baht',
  TRY: 'Turkish Lira',
  USD: 'US Dollar',
  ZAR: 'South African Rand'
};

const POPULAR_CURRENCIES = ['EUR', 'USD', 'GBP', 'CHF'];

// --- Flags ------------------------------------------------------------------
// Most currency codes start with the country code (USD -> US, EUR -> EU), so
// the flag is built from those two letters as an emoji. Codes starting with X
// belong to no single country (XAF, XCD, XDR...) and get no flag.
const FLAG_REGION_OVERRIDES = { ANG: 'CW' };

// Some systems (Windows) show flag emoji as two plain letters ("US"). Check
// once by drawing one: if it has no color, leave the flags out.
const flagsSupported = (() => {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 20;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return false;
    ctx.textBaseline = 'top';
    ctx.font = '16px sans-serif';
    ctx.fillText('\u{1F1E9}\u{1F1EA}', 0, 0); // German flag
    const data = ctx.getImageData(0, 0, 20, 20).data;
    for (let i = 0; i < data.length; i += 4) {
      const [r, g, b, a] = [data[i], data[i + 1], data[i + 2], data[i + 3]];
      if (a > 0 && (Math.abs(r - g) > 30 || Math.abs(g - b) > 30 || Math.abs(r - b) > 30)) return true;
    }
    return false;
  } catch (e) {
    return false;
  }
})();

function currencyFlag(code) {
  if (!flagsSupported || !/^[A-Z]{3}$/.test(code)) return '';
  const region = FLAG_REGION_OVERRIDES[code] || (code[0] === 'X' ? null : code.slice(0, 2));
  if (!region) return '';
  return String.fromCodePoint(...[...region].map(ch => 0x1F1E6 + ch.charCodeAt(0) - 65));
}

// "🇪🇺 EUR" (or just "EUR" where flags can't be shown).
function withFlag(code) {
  const flag = currencyFlag(code);
  return flag ? `${flag} ${code}` : code;
}

function readSelection() {
  try {
    const raw = localStorage.getItem(SELECTION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    console.warn('Failed to read saved currency selection', e);
    return null;
  }
}

function saveSelection() {
  try {
    localStorage.setItem(SELECTION_KEY, JSON.stringify({ from: fromSel.value, to: toSel.value }));
  } catch (e) {
    console.warn('Failed to save currency selection', e);
  }
}

function populateSelectorsFromList(list) {
  // Prefer the user's saved choice, then whatever is currently selected.
  const saved = readSelection() || {};
  const prevFrom = list.includes(saved.from) ? saved.from : fromSel.value;
  const prevTo = list.includes(saved.to) ? saved.to : toSel.value;

  // Common currencies first, then all others alphabetically.
  const popular = POPULAR_CURRENCIES.filter(c => list.includes(c));
  const others = list.filter(c => !popular.includes(c));

  [fromSel, toSel].forEach(sel => {
    sel.innerHTML = '';
    [[t('popular'), popular], [t('allCurrencies'), others]].forEach(([groupLabel, codes]) => {
      if (!codes.length) return;
      const group = document.createElement('optgroup');
      group.label = groupLabel;
      codes.forEach(c => {
        const o = document.createElement('option');
        o.value = c;
        const name = localizedCurrencyName(c) || CURRENCY_NAMES[c];
        o.textContent = name ? `${withFlag(c)} – ${name}` : withFlag(c);
        group.appendChild(o);
      });
      sel.appendChild(group);
    });
  });

  if (list.includes(prevFrom)) fromSel.value = prevFrom;
  else fromSel.value = list.includes('USD') ? 'USD' : list[0];

  if (list.includes(prevTo)) toSel.value = prevTo;
  else toSel.value = list.includes('EUR') ? 'EUR' : (list[1] || list[0]);
}

function convertUsingRates(amount, from, to, ratesObj) {
  const base = ratesObj.base;
  const rates = Object.assign({}, ratesObj.rates);
  rates[base] = 1.0;

  if (!(from in rates) || !(to in rates)) throw new Error(t('rateMissing'));

  const rate = rates[to] / rates[from];
  const converted = amount * rate;
  return { converted, rate };
}

async function fetchLatestRates() {
  const resp = await fetch('https://open.er-api.com/v6/latest/EUR', {
    cache: 'no-cache'
  });
  if (!resp.ok) throw new Error('ExchangeRate-API returned ' + resp.status);

  const data = await resp.json();
  if (data.result !== 'success' || !data.rates || !data.base_code) {
    throw new Error('Invalid ExchangeRate-API payload');
  }

  return {
    base: data.base_code,
    rates: data.rates,
    date: new Date(data.time_last_update_unix * 1000)
      .toISOString()
      .slice(0, 10)
  };
}

function formatRatesDate(isoDate) {
  if (!isoDate) return null;
  const [y, m, d] = String(isoDate).split('-').map(Number);
  if (!y || !m || !d) return String(isoDate);
  return new Date(y, m - 1, d).toLocaleDateString(currentLocale(), { day: 'numeric', month: 'short', year: 'numeric' });
}

// Short, user-facing status. `source` is 'live' (fresh or just checked) or
// 'cached' (fetch failed, using saved rates); no cache means built-in rates.
function updateMetaUI(cache, source) {
  lastMeta = { cache, source };
  if (!cache) {
    metaDiv.textContent = t('offlineBuiltin');
    metaDiv.classList.add('offline');
    return;
  }
  const date = formatRatesDate(cache.lastUpdated) || t('unknownDate');
  // Without a connection, say so even if the saved rates are still recent.
  const offline = source === 'cached' || navigator.onLine === false;
  metaDiv.textContent = offline
    ? t('offlineSaved', { date })
    : t('ratesFrom', { date });
  metaDiv.classList.toggle('offline', offline);
}

// Ensure we have rates available; obey 24h check rule
async function ensureRates() {
  errorDiv.textContent = '';

  const now = Date.now();
  let cache = readCache();

  // If cache exists and we've checked within 24h, use it
  if (cache && cache.lastChecked && (now - cache.lastChecked) < MS_PER_DAY) {
    currentRates = {
      base: cache.base,
      rates: cache.rates,
      date: cache.lastUpdated
    };
    updateMetaUI(cache, 'live');
    return;
  }

  // A fetch failed only moments ago (e.g. offline): don't hammer the network on
  // every keystroke, keep using what we have until the retry delay has passed.
  if (currentRates && (now - lastFailedFetchAt) < RETRY_AFTER_FAILURE_MS) {
    return;
  }

  // Need to attempt a fetch (either no cache or past 24h)
  try {
    const fetched = await fetchLatestRates();

    if (cache && cache.lastUpdated && fetched.date === cache.lastUpdated) {
      // No new values — keep old rates, but mark that we checked now
      cache.lastChecked = now;
      writeCache(cache);
      currentRates = {
        base: cache.base,
        rates: cache.rates,
        date: cache.lastUpdated
      };
      updateMetaUI(cache, 'live');
    } else {
      // New rates or no cache — update and increment dataVersion
      const prevVersion = cache && (cache.dataVersion != null) ? cache.dataVersion : 0;
      const newVersion = prevVersion + 1;
      const newCache = {
        schema: CACHE_SCHEMA,
        dataVersion: newVersion,
        base: fetched.base,
        rates: fetched.rates,
        lastUpdated: fetched.date,
        lastChecked: now
      };
      writeCache(newCache);
      currentRates = {
        base: fetched.base,
        rates: fetched.rates,
        date: fetched.date
      };
      updateMetaUI(newCache, 'live');
    }
  } catch (fetchErr) {
    console.warn('Rate fetch failed:', fetchErr);
    lastFailedFetchAt = now;
    if (cache) {
      // Keep using the cached rates. Do NOT update lastChecked: a failed fetch
      // is not a successful check, so we try again once we are back online.
      currentRates = {
        base: cache.base,
        rates: cache.rates,
        date: cache.lastUpdated
      };
      updateMetaUI(cache, 'cached');
    } else {
      // No cached rates at all -> use the static table for now, but don't store it,
      // so the next successful fetch is not delayed and real data is never overwritten.
      currentRates = {
        base: 'USD',
        rates: FALLBACK_RATES,
        date: null
      };
      updateMetaUI(null);
    }
  }
}

function buildCurrencyList() {
  if (!currentRates) {
    availableCurrencies = Object.keys(FALLBACK_RATES).sort();
  } else {
    const rates = Object.assign({}, currentRates.rates);
    rates[currentRates.base] = 1.0;
    availableCurrencies = Object.keys(rates).sort();
  }
  populateSelectorsFromList(availableCurrencies);
  renderRecentPairs();
}

async function convert() {
  errorDiv.textContent = '';
  resultDiv.textContent = '';
  rateDiv.textContent = '';
  clearSpokenResult();

  const amountVal = amountInput.value.trim();
  if (amountVal === '') {
    return;
  }

  const amount = parseFloat(amountVal);
  if (!isFinite(amount) || amount < 0) {
    errorDiv.textContent = t('invalidAmount');
    return;
  }
  const from = fromSel.value;
  const to = toSel.value;
  if (from === to) {
    resultDiv.textContent = ltr(`${amount.toLocaleString(currentLocale())} ${withFlag(to)}`);
    rateDiv.textContent = ltr(`1 ${withFlag(from)} = 1 ${withFlag(to)}`);
    setSpokenResult(amount, from, amount, to, 2);
    return;
  }

  try {
    await ensureRates();
    const { converted, rate } = convertUsingRates(amount, from, to, currentRates);
    const maxFrac = converted < 1 ? 4 : 2;
    const formattedConverted = converted.toLocaleString(currentLocale(), { minimumFractionDigits: 2, maximumFractionDigits: maxFrac });
    const formattedRate = rate.toLocaleString(currentLocale(), { minimumFractionDigits: 2, maximumFractionDigits: 4 });

    resultDiv.textContent = ltr(`${formattedConverted} ${withFlag(to)}`);
    rateDiv.textContent = ltr(`1 ${withFlag(from)} = ${formattedRate} ${withFlag(to)}`);
    setSpokenResult(amount, from, converted, to, maxFrac);
  } catch (err) {
    errorDiv.textContent = t('conversionError', { message: err.message || err });
  }
}

// --- Read aloud -------------------------------------------------------------
// Uses the browser's built-in speech (Web Speech API), so it works offline and
// needs no account. The button stays hidden where the browser has no speech.
const canSpeak = typeof window.speechSynthesis !== 'undefined'
  && typeof window.SpeechSynthesisUtterance !== 'undefined';

// "12.5" + "CHF" -> "12.50 Swiss francs" / "12,50 Schweizer Franken":
// the currency name is spelled out and pluralized by the browser.
function spokenAmount(value, code, maxFrac) {
  try {
    return value.toLocaleString(currentLocale(), {
      style: 'currency',
      currency: code,
      currencyDisplay: 'name',
      minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
      maximumFractionDigits: maxFrac
    });
  } catch (e) {
    const name = localizedCurrencyName(code) || CURRENCY_NAMES[code] || code;
    return `${value.toLocaleString(currentLocale(), { maximumFractionDigits: maxFrac })} ${name}`;
  }
}

function setSpokenResult(amount, from, converted, to, maxFrac) {
  spokenText = t('spokenResult', {
    from: spokenAmount(amount, from, 2),
    to: spokenAmount(converted, to, maxFrac)
  });
  spokenDiv.textContent = spokenText;
  if (canSpeak) speakBtn.hidden = false;
}

function clearSpokenResult() {
  spokenText = '';
  spokenDiv.textContent = '';
  speakBtn.hidden = true;
  if (canSpeak) window.speechSynthesis.cancel();
}

// Best voice for the current language: an exact match, then the same language.
function pickVoice(lang) {
  const voices = window.speechSynthesis.getVoices();
  const base = lang.split('-')[0].toLowerCase();
  return voices.find(v => v.lang && v.lang.toLowerCase().split(/[-_]/)[0] === base && v.localService)
    || voices.find(v => v.lang && v.lang.toLowerCase().split(/[-_]/)[0] === base)
    || null;
}

function speakNow() {
  if (!canSpeak || !spokenText) return;
  const synth = window.speechSynthesis;
  synth.cancel();
  const utterance = new SpeechSynthesisUtterance(spokenText);
  utterance.lang = currentLanguage;
  const voice = pickVoice(currentLanguage);
  if (voice) utterance.voice = voice;
  utterance.rate = 0.9; // a little slower, easier to follow
  utterance.onstart = () => speakBtn.classList.add('speaking');
  utterance.onend = () => speakBtn.classList.remove('speaking');
  utterance.onerror = (e) => {
    speakBtn.classList.remove('speaking');
    if (e && (e.error === 'language-unavailable' || e.error === 'voice-unavailable')) {
      showVoiceHint(true);
    }
  };
  synth.speak(utterance);
}

// The button: read the result, or stop if it is talking right now.
function speakResult() {
  if (!canSpeak) return;
  if (window.speechSynthesis.speaking) {
    window.speechSynthesis.cancel();
    return;
  }
  speakNow();
}

// Auto read-aloud (checkbox): after a change, wait until typing has paused,
// so "125" is read once and not as "1", "12", "125".
const AUTO_SPEAK_DELAY_MS = 800;
let autoSpeakTimer = null;
function autoSpeakAfterChange() {
  clearTimeout(autoSpeakTimer);
  if (!canSpeak || !autoSpeakBox.checked) return;
  autoSpeakTimer = setTimeout(speakNow, AUTO_SPEAK_DELAY_MS);
}

// Run a conversion triggered by the user, then read it aloud if switched on.
async function convertAndAnnounce() {
  await convert();
  autoSpeakAfterChange();
}

if (canSpeak) {
  autoSpeakRow.hidden = false;
  try {
    autoSpeakBox.checked = localStorage.getItem(AUTO_SPEAK_KEY) === '1';
  } catch (e) {
    console.warn('Failed to read auto read-aloud setting', e);
  }
}
autoSpeakBox.addEventListener('change', () => {
  try {
    localStorage.setItem(AUTO_SPEAK_KEY, autoSpeakBox.checked ? '1' : '0');
  } catch (e) {
    console.warn('Failed to save auto read-aloud setting', e);
  }
  if (autoSpeakBox.checked) speakNow();
  else { clearTimeout(autoSpeakTimer); window.speechSynthesis.cancel(); }
});

speakBtn.addEventListener('click', speakResult);

// Tell the user when the device has no voice for the chosen language (often
// the case for Arabic), instead of staying silent.
function languageName(code) {
  try {
    return new Intl.DisplayNames([currentLanguage], { type: 'language' }).of(code) || code;
  } catch (e) {
    const lang = LANGUAGES.find(l => l.code === code);
    return lang ? lang.name : code;
  }
}

function showVoiceHint(show) {
  voiceHint.textContent = show ? t('noVoice', { language: languageName(currentLanguage) }) : '';
  voiceHint.hidden = !show;
}

function updateVoiceHint() {
  if (!canSpeak) return showVoiceHint(false);
  const voices = window.speechSynthesis.getVoices();
  // An empty list means "not loaded yet" (or the browser won't say): no hint.
  if (!voices.length) return showVoiceHint(false);
  showVoiceHint(!pickVoice(currentLanguage));
}

if (canSpeak) {
  // Voices often load a moment after the page; check again when they arrive.
  window.speechSynthesis.addEventListener('voiceschanged', updateVoiceHint);
  updateVoiceHint();
}

// --- Recently used pairs ---------------------------------------------------
// A pair counts as used once it has stayed selected for a moment or an amount
// was typed, so picking "From" and then "To" does not store the in-between pair.
// Buttons keep their place (no jumping under the finger); when the list is
// full, the pair used longest ago makes room for the new one.
const RECENT_KEY = 'recent_pairs_v1';
const MAX_RECENT = 5;
const RECENT_DELAY_MS = 2500;
const recentSection = el('recent');
const recentList = el('recent-list');
let recentTimer = null;

function readRecentPairs() {
  try {
    const list = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
    return Array.isArray(list) ? list.filter(p => p && p.from && p.to) : [];
  } catch (e) {
    console.warn('Failed to read recent pairs', e);
    return [];
  }
}

function writeRecentPairs(list) {
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(list));
  } catch (e) {
    console.warn('Failed to save recent pairs', e);
  }
}

function rememberCurrentPair() {
  clearTimeout(recentTimer);
  const from = fromSel.value;
  const to = toSel.value;
  if (!from || !to || from === to) return;
  const list = readRecentPairs();
  const existing = list.find(p => p.from === from && p.to === to);
  if (existing) {
    // Already listed: only note the use, the buttons stay as they are.
    existing.used = Date.now();
    writeRecentPairs(list);
    return;
  }
  if (list.length >= MAX_RECENT) {
    const oldest = list.reduce((a, b) => ((a.used || 0) <= (b.used || 0) ? a : b));
    list.splice(list.indexOf(oldest), 1);
  }
  list.unshift({ from, to, used: Date.now() });
  writeRecentPairs(list);
  renderRecentPairs();
}

function rememberPairSoon() {
  clearTimeout(recentTimer);
  recentTimer = setTimeout(rememberCurrentPair, RECENT_DELAY_MS);
}

function renderRecentPairs() {
  const pairs = readRecentPairs().filter(p => availableCurrencies.includes(p.from) && availableCurrencies.includes(p.to));
  recentList.innerHTML = '';
  pairs.forEach(({ from, to }) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'recent-pair';
    btn.textContent = ltr(`${withFlag(from)} → ${withFlag(to)}`);
    btn.setAttribute('aria-label', t('useRecentPair', {
      from: localizedCurrencyName(from) || CURRENCY_NAMES[from] || from,
      to: localizedCurrencyName(to) || CURRENCY_NAMES[to] || to
    }));
    btn.setAttribute('aria-pressed', String(fromSel.value === from && toSel.value === to));
    btn.addEventListener('click', () => {
      fromSel.value = from;
      toSel.value = to;
      saveSelection();
      rememberCurrentPair();
      updateRecentPressed();
      convertAndAnnounce();
    });
    recentList.appendChild(btn);
  });
  recentSection.hidden = pairs.length === 0;
}

// Mark the button of the pair that is selected right now.
function updateRecentPressed() {
  const buttons = recentList.querySelectorAll('.recent-pair');
  const pairs = readRecentPairs().filter(p => availableCurrencies.includes(p.from) && availableCurrencies.includes(p.to));
  buttons.forEach((btn, i) => {
    const p = pairs[i];
    btn.setAttribute('aria-pressed', String(!!p && fromSel.value === p.from && toSel.value === p.to));
  });
}

function selectionChanged() {
  saveSelection();
  updateRecentPressed();
  rememberPairSoon();
  convertAndAnnounce();
}

// Swap currencies
swapBtn.addEventListener('click', () => {
  const a = fromSel.value;
  fromSel.value = toSel.value;
  toSel.value = a;
  selectionChanged();
});

// Live conversion on input or currency changes
amountInput.addEventListener('input', () => {
  rememberCurrentPair();
  convertAndAnnounce();
});
fromSel.addEventListener('change', selectionChanged);
toSel.addEventListener('change', selectionChanged);

// --- Display switches ---------------------------------------------------------
// The look itself is applied by display.js; here the switches are connected.
const displaySwitches = {
  largeText: el('opt-large-text'),
  highContrast: el('opt-high-contrast'),
  dark: el('opt-dark')
};

function syncDisplaySwitches() {
  const settings = getDisplaySettings();
  Object.keys(displaySwitches).forEach(key => { displaySwitches[key].checked = settings[key]; });
}

Object.keys(displaySwitches).forEach(key => {
  displaySwitches[key].addEventListener('change', () => setDisplaySetting(key, displaySwitches[key].checked));
});
document.addEventListener('displaychange', syncDisplaySwitches);
syncDisplaySwitches();

// --- Offline ----------------------------------------------------------------
// When the connection comes back, allow an immediate retry.
window.addEventListener('online', () => {
  lastFailedFetchAt = 0;
  convert();
});
window.addEventListener('offline', () => {
  if (lastMeta) updateMetaUI(lastMeta.cache, lastMeta.source);
});

// Keep a copy of the app itself, so it also opens without internet.
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(err => console.warn('Service worker not registered', err));
  });
}

// Language picker
function populateLanguageSelect() {
  langSel.innerHTML = '';
  LANGUAGES.forEach(({ code, name }) => {
    const o = document.createElement('option');
    o.value = code;
    o.lang = code;
    o.textContent = name;
    langSel.appendChild(o);
  });
  langSel.value = currentLanguage;
}

langSel.addEventListener('change', () => {
  if (!isSupportedLanguage(langSel.value)) return;
  currentLanguage = langSel.value;
  saveLanguage(currentLanguage);
  applyStaticTranslations();
  buildCurrencyList();
  if (lastMeta) updateMetaUI(lastMeta.cache, lastMeta.source);
  updateVoiceHint();
  convertAndAnnounce();
});

// Initialize
(async function init() {
  populateLanguageSelect();
  applyStaticTranslations();

  const cache = readCache();
  if (cache && cache.rates) {
    currentRates = {
      base: cache.base,
      rates: cache.rates,
      date: cache.lastUpdated
    };
  }
  buildCurrencyList();

  await ensureRates();
  buildCurrencyList();
  convert();
})();
