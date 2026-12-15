# Simple Currency Converter

A small, accessible currency calculator that runs in the browser and keeps working offline. No build step, no dependencies: just HTML, CSS and plain JavaScript.

**Try it:** https://pineappleattack.github.io/simple-currency-converter/

<p align="center">
  <img src="docs/screenshot.png" alt="The converter showing 250 EUR converted to 270.00 USD, with a Read aloud button" width="320">
  &nbsp;&nbsp;
  <img src="docs/screenshot-dark.png" alt="The same view in dark mode" width="320">
</p>

## Features

- **Daily exchange rates** from [open.er-api.com](https://open.er-api.com), fetched at most once a day and saved in the browser.
- **Works offline.** A service worker keeps a copy of the app, and the last rates are reused (with their date shown) when there is no connection.
- **Five languages:** English, Deutsch, Español, Français and العربية (with right-to-left layout).
- **Read aloud.** The result can be spoken as a full sentence, on demand or automatically whenever it changes. Screen readers hear the same sentence.
- **Display options:** large text, high contrast and dark mode.
- **Currency flags** next to each code, where the system can show flag emoji.
- Remembers your last currency pair and settings.

## Run it locally

Any static file server will do, for example:

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000. (Opening `index.html` directly also works, but without the offline copy, since service workers need `http(s)`.)

## Project layout

| File | What it does |
| --- | --- |
| `index.html` | Page markup |
| `styles.css` | Styles, including dark, high-contrast and large-text modes |
| `script.js` | Rate fetching, caching, conversion and read-aloud |
| `i18n.js` | Translations and language switching |
| `display.js` | Applies saved display settings before the page paints |
| `sw.js` | Service worker for the offline copy |

When you change any of these files, bump the `?v=` value on every asset link in `index.html` so browsers never mix new and cached files.

## License

[MIT](LICENSE)
