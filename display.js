// Display settings: large text, high contrast and dark mode.
// Loaded in <head> so the saved look is applied before the page is drawn
// (no white flash in dark mode). The switches are wired up in script.js.

const DISPLAY_KEY = 'display_v1';
const DISPLAY_CLASSES = { largeText: 'large-text', highContrast: 'high-contrast', dark: 'dark' };
const systemDark = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

function readDisplaySettings() {
  try {
    const raw = localStorage.getItem(DISPLAY_KEY);
    return raw ? JSON.parse(raw) || {} : {};
  } catch (e) {
    console.warn('Failed to read display settings', e);
    return {};
  }
}

// Effective settings. Dark mode follows the device until the user flips the switch.
function getDisplaySettings() {
  const saved = readDisplaySettings();
  return {
    largeText: saved.largeText === true,
    highContrast: saved.highContrast === true,
    dark: typeof saved.dark === 'boolean' ? saved.dark : !!(systemDark && systemDark.matches)
  };
}

function applyDisplaySettings() {
  const settings = getDisplaySettings();
  const root = document.documentElement;
  Object.keys(DISPLAY_CLASSES).forEach(key => {
    root.classList.toggle(DISPLAY_CLASSES[key], settings[key]);
  });
  root.style.colorScheme = settings.dark ? 'dark' : 'light';
  const themeColor = document.querySelector('meta[name="theme-color"]');
  if (themeColor) themeColor.content = settings.dark ? (settings.highContrast ? '#000000' : '#0f172a') : '#eef2ff';
  return settings;
}

function setDisplaySetting(key, value) {
  const saved = readDisplaySettings();
  saved[key] = !!value;
  try {
    localStorage.setItem(DISPLAY_KEY, JSON.stringify(saved));
  } catch (e) {
    console.warn('Failed to save display settings', e);
  }
  return applyDisplaySettings();
}

applyDisplaySettings();
if (systemDark && systemDark.addEventListener) {
  systemDark.addEventListener('change', () => {
    applyDisplaySettings();
    document.dispatchEvent(new Event('displaychange'));
  });
}
