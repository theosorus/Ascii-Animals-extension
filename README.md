<div align="center">

<img src="icons/icon128.png" width="96" height="96" alt="ASCII Animals icon" />

# ASCII Animals New Tab

**A calm, animated new tab page for Chrome and Firefox.**
Pixel and ASCII animals drift behind a frosted-glass search bar. Feed the koi, startle the frogs, chase the crabs.

[![Manifest V3](https://img.shields.io/badge/Manifest-V3-4285F4?logo=googlechrome&logoColor=white)](https://developer.chrome.com/docs/extensions/develop/migrate/what-is-mv3)
[![Version](https://img.shields.io/github/v/release/Pawan-webdeveloper/Ascii-Animals-extension?label=version&color=8b5cf6)](https://github.com/Pawan-webdeveloper/Ascii-Animals-extension/releases)
[![License: MIT](https://img.shields.io/badge/License-MIT-22c55e.svg)](LICENSE)
[![Vanilla JS](https://img.shields.io/badge/Vanilla-JavaScript-F7DF1E?logo=javascript&logoColor=black)](newtab.js)
[![No tracking](https://img.shields.io/badge/tracking-none-0ea5e9)](#privacy)

<img src="docs/screenshots/demo.gif" alt="Demo: fireflies in the pixel forest, dragons breathing fire in the desert, koi going for food, unicorns trailing rainbows and sea turtles on the coral reef" width="800" />

</div>

---

## Contents

- [Features](#features)
- [Gallery](#gallery)
- [Installation](#installation)
- [How to use](#how-to-use)
- [Tweaks (settings)](#tweaks-settings)
- [Permissions](#permissions)
- [Privacy](#privacy)
- [Project structure](#project-structure)
- [Development](#development)
- [Troubleshooting](#troubleshooting)
- [Contributing](#contributing)
- [License](#license)

## Features

- 🦋 **Nineteen animated scenes** — butterflies, koi, jellyfish, dragonflies, frogs, cranes, crabs, fireflies, sea turtles, manta rays, unicorns, dragons, phoenixes, ghosts, whales, sharks, octopuses, axolotls and mischievous elves, each with its own movement and personality.
- 🖱️ **Interactive** — click empty space to feed the koi or startle the others. Some animals shy away from your cursor. Tap the same animal too many times too fast and it bursts, with an optional blood effect.
- 🔍 **Glass search bar** — search with your default search engine or type a web address and press Enter.
- ⭐ **Shortcuts** — one to four rows of site tiles under the search bar: your most visited sites in Chrome, the same shortcuts as Firefox's own new tab page (pinned ones included) in Firefox.
- 👋 **Greeting and clock** — a time-of-day greeting with your name, plus date and time (12 h or 24 h).
- 🎛️ **Tweaks panel** — adjust speed, density, direction, size, cell size, ASCII trails, foreground blur and more.
- 🎲 **Random animal mode** — a different animal on every new tab, never the same one twice in a row.
- ☁️ **Synced settings** — your choices follow you to every device signed in to the same Chrome profile or Firefox account.
- ♿ **Accessible** — keyboard shortcuts for everything, and it slows down when your system's *reduce motion* setting is on.
- **Weather (optional):** current conditions for your city next to the Tweaks button, with the details on hover. Off until you switch it on.
- **Backgrounds:** five pixel-art scenes (a forest, a meadow, a mountain lake, a coral reef, a desert night), eight painted skies (including a live sky that follows the time of day), a new photo every day, your own picture or an image link. Dim them, or pixelate them into the grid.
- **Natural motion:** animals ease into their turns, meander in long curves, drift nearer and farther, and fish, birds and unicorns move together. Fish and sharks bend into their turns, butterflies flutter.
- **Stock ticker (optional):** a tape of your stocks, crypto or currencies along the bottom, with a free Twelve Data key.
- **Lit pixel art:** animals catch the light on one side and fall into shade on the other, and fire, eyes and lanterns glow.
- **Zen mode:** press `Z` to hide everything but the animals.
- 🪶 **Lightweight** — plain HTML, CSS and JavaScript. No frameworks, no build step, and no network requests unless you turn on the weather, the stocks or an online background.

## Gallery

| Dragons in the desert night | Unicorns under the aurora |
| :---: | :---: |
| <img src="docs/screenshots/dragons.png" alt="Dragons breathing fire over the pixel desert at night" width="420" /> | <img src="docs/screenshots/unicorns.png" alt="Unicorns trailing rainbows over the aurora background" width="420" /> |
| **Fireflies in the pixel forest** | **Sea turtles on the coral reef** |
| <img src="docs/screenshots/fireflies.png" alt="Glowing fireflies over the pixel-art pine forest" width="420" /> | <img src="docs/screenshots/turtles.png" alt="Sea turtles swimming over the pixel coral reef" width="420" /> |
| **Koi on the classic grid** | **Butterflies over the meadow** |
| <img src="docs/screenshots/koi.png" alt="Koi swimming on the classic dark grid" width="420" /> | <img src="docs/screenshots/butterflies.png" alt="Butterflies over the pixel meadow" width="420" /> |
| **Cranes over the mountain lake** | **Phoenixes in the nebula** |
| <img src="docs/screenshots/cranes.png" alt="Cranes flying over the pixel mountain lake at dawn" width="420" /> | <img src="docs/screenshots/phoenixes.png" alt="Fiery phoenixes over the nebula background" width="420" /> |
| **Jellyfish in the deep sea** | **Elves under the live sky** |
| <img src="docs/screenshots/jellyfish.png" alt="Jellyfish drifting over the deep sea background" width="420" /> | <img src="docs/screenshots/elves.png" alt="Mischievous elves running under the daytime live sky" width="420" /> |
| **Animal menu** | **Tweaks: backgrounds** |
| <img src="docs/screenshots/menu.png" alt="The animal menu open, two columns of pixel-art icons" width="420" /> | <img src="docs/screenshots/tweaks.png" alt="The Tweaks panel open on the background picker" width="420" /> |
| **Weather and stock ticker** | |
| <img src="docs/screenshots/widgets.png" alt="Dragonflies with the weather card open and the stock ticker along the bottom" width="420" /> | |

## Installation

The extension isn't on the Chrome Web Store yet, so you install it in **Developer mode**. It takes about a minute.

### Option 1: Download the ZIP (easiest)

1. Go to the [**latest release**](https://github.com/Pawan-webdeveloper/Ascii-Animals-extension/releases/latest) and download `ascii-animals-extension-vX.Y.Z.zip`.
2. Unzip it into a folder you'll keep (for example `Documents/ascii-animals`).
   > ⚠️ Chrome loads the extension from that folder every time, so don't delete or move it afterwards.
3. Open **`chrome://extensions`** in Chrome.
4. Turn on **Developer mode** (toggle in the top-right corner).
5. Click **Load unpacked** and select the unzipped folder (the one that contains `manifest.json`).
6. Open a new tab. 🎉
   If Chrome asks *"Change back to Google?"* or whether to keep the new tab page, choose **Keep it**.

### Option 2: Clone with Git

```bash
git clone https://github.com/Pawan-webdeveloper/Ascii-Animals-extension.git
```

Then follow steps 3–6 above and select the cloned `Ascii-Animals-extension` folder.

### Other Chromium browsers

It also works in **Microsoft Edge** (`edge://extensions`), **Brave** (`brave://extensions`), **Opera**, **Vivaldi** and **Arc**. The steps are the same: enable Developer mode, then *Load unpacked*.

### Building the packages

`scripts/build.mjs` packages the extension for each browser. With [Node.js](https://nodejs.org) installed, run from the repository folder:

```bash
node scripts/build.mjs           # Chrome, Firefox and Safari
node scripts/build.mjs chrome    # or just one (or two) of them
```

Each browser gets a folder to load unpacked, `dist/<browser>/`, holding only the files the extension needs, and a zip to upload to a store, `dist/ascii-animals-<browser>-vX.Y.Z.zip`. The Chrome package uses `manifest.json` as it is; it is the one to upload to the [Chrome Web Store](https://chrome.google.com/webstore/devconsole), which needs a developer account. Loading the repository folder itself still works for Chrome while you develop.

### Firefox

Firefox needs its own build: it adds the add-on ID Firefox requires and drops the Chromium-only `favicon` permission. With [Node.js](https://nodejs.org) installed, run from the repository folder:

```bash
node scripts/build.mjs firefox
```

This writes `dist/firefox/` and `dist/ascii-animals-firefox-vX.Y.Z.zip`. Firefox 140 or later is required.

- **Try it (until Firefox restarts):** open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on...** and pick `dist/firefox/manifest.json`.
- **Keep it installed:** regular Firefox only installs signed add-ons. Submit the zip to [addons.mozilla.org](https://addons.mozilla.org/developers/) to get it signed (choose *On your own* for a private, unlisted copy), then install the signed `.xpi`. On Firefox Developer Edition or Nightly you can instead set `xpinstall.signatures.required` to `false` in `about:config` and use **Install Add-on From File...** in `about:addons`.

If Firefox tells you an extension changed your new tab page, keep the change.

### Safari

Safari runs the same page, but it only installs extensions that come inside a Mac app built with Xcode. Build the Safari files first, with [Node.js](https://nodejs.org) installed:

```bash
node scripts/build.mjs safari
```

This writes `dist/safari/` and `dist/ascii-animals-safari-vX.Y.Z.zip`, without the `favicon`, `search` and `topSites` permissions Safari doesn't support. Safari 15.4 or later is required (Manifest V3).

- **Try it without Xcode (Safari 18.4 or later):** in Safari, open **Settings > Advanced** and tick *Show features for web developers*. Then, in **Settings > Developer**, click **Add Temporary Extension...** and pick the `dist/safari` folder. Safari removes it after 24 hours or when you quit it.
- **Build the Mac app:** install [Xcode](https://apps.apple.com/app/xcode/id497799835) from the Mac App Store, then run from the repository folder:

  ```bash
  xcrun safari-web-extension-packager dist/safari \
    --project-location dist/safari-xcode \
    --app-name "ASCII Animals New Tab" \
    --bundle-identifier com.yourname.ascii-animals \
    --swift --macos-only --no-open --no-prompt
  ```

  Older Xcode versions call the tool `safari-web-extension-converter`. Open the generated project in Xcode; without a developer account, set *Signing Certificate* to *Sign to Run Locally* on both targets (*Signing & Capabilities*). Then pick the macOS app scheme and choose **Product > Run**. The project points to `dist/safari/`, so after a rebuild **Product > Build** is enough.
- **Allow the unsigned build:** in **Settings > Developer**, tick **Allow unsigned extensions** (Safari unticks it each time it quits), then enable *ASCII Animals New Tab* in **Settings > Extensions**.
- **Make it your new tab page:** Safari only shows an extension's new tab page once you choose it for new tabs (and new windows, if you like) in **Settings > General**.
- **Publish it:** the App Store requires the [Apple Developer Program](https://developer.apple.com/programs/enroll/) (99 USD a year, prices vary by region). Archive the app in Xcode and upload it to App Store Connect, or upload the contents of `dist/safari/` to the Safari Web Extension Packager in App Store Connect, which builds the app without a Mac.

What's different in Safari:

- **No shortcuts.** Safari has no top sites API, so the tiles and their two Tweaks settings are hidden.
- **Searches go to Google.** Safari doesn't let extensions use your default search engine.
- **Settings don't sync.** They are saved, but stay on that Mac.
- Everything else (the animals, Tweaks, the weather) runs the same code as in Chrome and Firefox.

### Updating

- **ZIP install:** download the new release, replace the files in your folder, then click the ↻ reload icon on the extension's card in `chrome://extensions`.
- **Git install:** run `git pull` in the folder, then click ↻ reload.

### Uninstalling

Open `chrome://extensions` and click **Remove** on *ASCII Animals New Tab*. Your normal new tab page comes back straight away.

## How to use

### Choosing an animal

Click the animal button in the top-left corner and pick one from the menu, or press its number key (the first ten have one):

| Key | Animal | What a click does |
| :-: | --- | --- |
| `1` | 🦋 Butterflies | They scatter. They also flutter away from your cursor. |
| `2` | 🐟 Koi | Drops food pellets. Nearby koi rush over, distant ones drift in, and they gather to eat. |
| `3` | 🪼 Jellyfish | They pulse away from the spot. |
| `4` | 🪰 Dragonflies | They dart off. They also avoid your cursor. |
| `5` | 🐸 Frogs | They leap away. |
| `6` | 🕊️ Cranes | They veer off course. |
| `7` | 🦀 Crabs | They bolt away. They also scuttle away from your cursor. |
| `8` | Fireflies | They flash and scatter. They also drift toward your cursor and circle it. |
| `9` | Sea turtles | They paddle away with a strong stroke. |
| `0` | Manta rays | They glide off. |
| | Unicorns | They trail a rainbow and gallop off in a burst of sparkles. |
| | Dragons | They breathe fire. They also do it now and then on their own. |
| | Phoenixes | They flare up. They leave a trail of embers. |
| | Ghosts | They scatter. They also fade away when your cursor comes close. |
| | Whales | They dive and sink into the dark. Watch for their spouts. |
| | Sharks | They dart off. They also circle your cursor. |
| | Octopuses | They squirt ink and jet away. |
| | Axolotls | They wiggle away. |
| | Elves | They jump and giggle. Keep your cursor still and they sneak up on it; move it and they scatter. |

With the keyboard, focus the animal button and press `↓` to open the menu, move with the arrow keys, `Home` and `End`, pick with `Enter` and close with `Esc`.

Tap the same animal four or five times in quick succession: it flushes red, then bursts into pixels and blood that dries and fades over about 15 seconds. Another animal comes in to take its place. In **Tweaks**, *Blood effect* switches the blood off (the animal bursts into coloured bits instead) and *Burst when tapped too fast* switches the whole thing off.

### Searching

- Press **`/`** to jump into the search box (or just click it).
- Type a search and press **Enter** — it uses your browser's default search engine.
- Type a web address like `github.com` or `localhost:3000` and press **Enter** to go straight there.

> 💡 Chrome and Firefox always put the cursor in the address bar when you open a new tab, and extensions aren't allowed to take that focus away. Click the page or press `/` once it has focus.

### Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| `1` – `9`, `0` | Switch animal |
| `/` | Focus the search box |
| `Enter` | Search / open the typed address |
| `Z` | Zen mode: hide everything but the animals (`Z` or `Esc` to come back) |
| `Esc` | Close the Tweaks panel or the animal menu |
| `↑` `↓` `←` `→` `Home` `End` | Move through the animal menu |

## Tweaks (settings)

Click **Tweaks** in the top-right corner to open the settings panel. Changes apply instantly and are saved with your browser's sync. **Reset** restores the defaults.

| Section | Setting | What it does |
| --- | --- | --- |
| **You** | Your name | Adds your name to the greeting ("Good morning, Sam"). |
| | 24-hour clock | Switches the clock between `1:40 PM` and `13:40`. |
| | Show shortcuts | Shows or hides the shortcut tiles under the search bar. |
| | Shortcut rows | How many rows of shortcuts to show (1 to 4, up to 8 tiles a row). Narrow windows fit fewer tiles a row, and short windows drop the rows that would overlap the top bar. |
| **New tab** | Random animal each new tab | Picks a different animal on every new tab, never the same twice in a row. Turn it off to go back to your own pick. |
| **Interaction** | Tap reach | How far a click reaches (and how far koi notice food). |
| | Startle strength | How strongly animals react to clicks. |
| | Burst when tapped too fast | Lets an animal burst when you tap it four or five times in a row. |
| | Blood effect | Adds blood to the burst: a red flush first, then splatter and stains. Off, the animal bursts into coloured bits. |
| **Movement** | Density | How many animals are on screen. |
| | Speed | How fast they move. |
| | Direction | The main direction of travel (remembered per animal). |
| | Spread | How much individual animals stray from that direction (remembered per animal). |
| | Sway | How much they wobble and drift as they go. |
| **Look** | Size | How big the animals are. |
| | Depth | How much near and far animals differ in size and brightness. |
| | Cell size | The size of each pixel / ASCII cell. |
| | ASCII trails | Leaves fading ASCII characters behind moving animals. |
| | Foreground blur | Adds large, out-of-focus animals in front for a depth-of-field effect. |
| **Background** | Background | *Grid* is the classic dark grid. The pixel scenes are drawn one pixel per cell, so they sit on the same grid as the animals. The painted skies need nothing online either; *Live sky* changes with the time of day. *Daily photo* shows a new photo each day from [Picsum](https://picsum.photos/) (Unsplash photos). *Your image*: click it to pick a picture, which is resized and kept on this computer; click it again to change it. *Image link* uses the link below. |
| | Image link | The address of an image to use as the background. Pasting one switches to it. |
| | Dim | Darkens the background so the animals and text stand out. |
| | Pixelate | Draws the background into the cell grid, as a mosaic. Some image links don't allow it; they are then shown as they are. |
| **Weather** | Show weather | Shows the current weather for your city in the top-right corner (hover it for the details). Off by default. In Firefox, switching it on asks your permission to send location data. |
| | City | The city to show. Its name is sent to [Open-Meteo](https://open-meteo.com/) to find it, then its coordinates to get the forecast. |
| | Fahrenheit | Shows temperatures in °F instead of °C. |
| **Stocks** | Show stock ticker | Shows a tape of quotes along the bottom; it scrolls when it doesn't fit and pauses under the cursor. Click a quote to open it on Yahoo Finance. Off by default. |
| | Symbols | Up to 8 symbols, separated by commas, as Twelve Data writes them: `AAPL`, `MSFT`, `BTC/USD`, `EUR/USD`. |
| | Twelve Data API key | Your free key from [twelvedata.com](https://twelvedata.com/pricing). The free plan covers US stocks, forex and crypto, with 8 requests a minute and 800 a day; quotes refresh every 15 minutes. |

## Permissions

The extension asks for as little as possible:

| Permission | Why it's needed |
| --- | --- |
| `chrome_url_overrides.newtab` | Replaces the new tab page with this one. |
| `storage` | Saves your Tweaks settings and syncs them across your devices. |
| `search` | Sends searches to **your** default search engine instead of a hard-coded one. |
| `topSites` | Shows your most visited sites as shortcuts. |
| `favicon` | Shows the little icons next to those shortcuts (Chromium only: Firefox includes them with the top sites). |

The weather needs no extra permission in Chromium browsers. Firefox lists *location* as optional data the add-on can send, and asks you when you switch the weather on; you can withdraw it any time in `about:addons`.

## Privacy

- **No tracking, no analytics, no ads.**
- **No network requests by default.** The fonts and all code ship inside the extension. The weather, the stock ticker and the online backgrounds are the only features that go online, and only once you turn them on.
- **The weather is opt-in.** Once you switch it on, the city you type is sent to [Open-Meteo](https://open-meteo.com/) (a free weather service that needs no account) to look it up, then its coordinates to fetch the forecast, at most every 30 minutes. No other data goes with it. Weather data by Open-Meteo.com, under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- **The stock ticker is opt-in.** Once you switch it on, your symbols and your API key are sent to [Twelve Data](https://twelvedata.com/) to get the quotes, at most every 15 minutes. The key is saved with your other settings, so it syncs like them.
- **Backgrounds.** The pixel scenes and the painted skies are drawn on your computer. *Daily photo* loads a picture from picsum.photos, and *Image link* from the site you point it to, each time a new tab opens (your browser may cache it). *Your image* never leaves your computer.
- Settings are stored with `storage.sync`, which lives in your own Google account (Chrome) or Firefox account. Safari keeps it on your Mac. Nothing is sent anywhere else.
- Your top sites are read locally to draw the shortcuts and never leave your browser.

## Project structure

```
Ascii-Animals-extension/
├── manifest.json       # Extension manifest (Manifest V3)
├── newtab.html         # The new tab page markup
├── newtab.css          # Glass UI, layout and theming
├── newtab.js           # Animals, rendering, interaction, settings
├── icons/              # Toolbar and store icons (16, 32, 48, 128 px)
├── fonts/              # Geist and Geist Mono (SIL Open Font License)
├── scripts/            # build.mjs: packages the Chrome, Firefox and Safari versions into dist/
└── docs/screenshots/   # Images used in this README
```

### How it works

- Each animal is drawn procedurally onto a grid of cells on a `<canvas>`. Every cell is either a solid pixel or an ASCII character, which gives the mixed pixel / text look.
- A second canvas holds the blurred foreground animals (the *Foreground blur* option).
- The frosted-glass surfaces use `backdrop-filter` plus an SVG displacement filter to bend what's behind them.
- Animation runs on `requestAnimationFrame` with frame-rate-independent movement, and respects `prefers-reduced-motion`.

## Development

There's no build step. Edit the files and reload:

1. Load the folder with **Load unpacked** (see [Installation](#installation)).
2. Make your changes to `newtab.html`, `newtab.css` or `newtab.js`.
3. Click ↻ **reload** on the extension's card in `chrome://extensions`, then open a new tab.

For Firefox, run `node scripts/build.mjs firefox` after each change, then click **Reload** on the add-on in `about:debugging`. The build copies the files, so edits to the repository don't show up until you rebuild.

For Safari, run `node scripts/build.mjs safari` after each change, then click **Reload** on the temporary extension in Safari's **Settings > Extensions**, or choose **Product > Build** in Xcode.

You can also open `newtab.html` directly in a browser for quick UI work. Chrome-only features (top sites, default search engine, synced settings) are skipped and settings fall back to `localStorage`.

**Adding a new animal:** add an entry to the `ANIMALS` array in `newtab.js` with an `id`, `label`, colour palette, a 13 x 13 pixel-art `icon` for the menu, `side: true` if it is drawn in profile rather than from above, default `direction`/`spread`, a `hint` and its draw and behaviour functions. It shows up in the animal menu automatically, and number keys are assigned in order.

## Troubleshooting

<details>
<summary><b>My new tab still shows Google / the old page</b></summary>

Make sure the extension is turned on in `chrome://extensions`. Only one extension can control the new tab page at a time, so disable any other new-tab extension. If Chrome showed a "Change back?" prompt, choose **Keep it**.
</details>

<details>
<summary><b>"Manifest file is missing or unreadable"</b></summary>

You selected the wrong folder. Pick the folder that directly contains `manifest.json`, not its parent folder or the ZIP file itself.
</details>

<details>
<summary><b>The extension disappeared after I restarted Chrome / moved the folder</b></summary>

Unpacked extensions load from their folder on disk. If you moved, renamed or deleted it, load it again from its new location.
</details>

<details>
<summary><b>The search box isn't focused when I open a new tab</b></summary>

That's a Chrome restriction: the address bar always gets focus first. Press `/` or click the search box.
</details>

<details>
<summary><b>Animations feel slow or choppy</b></summary>

Open **Tweaks** and lower *Density*, turn off *Foreground blur*, or raise *Cell size*. If your system has *Reduce motion* turned on, animals deliberately move slower.
</details>

## Contributing

Ideas, bug reports and pull requests are welcome!

1. Fork the repository and create a branch: `git checkout -b my-feature`
2. Make your changes and test them with **Load unpacked**.
3. Commit, push and open a pull request describing what you changed (screenshots help!).

Found a bug or have an idea for a new animal? [Open an issue](https://github.com/Pawan-webdeveloper/Ascii-Animals-extension/issues).

## License

The code is released under the [MIT License](LICENSE).

The bundled fonts, [Geist and Geist Mono](https://vercel.com/font), are © Vercel and licensed under the SIL Open Font License 1.1 — see [`fonts/OFL.txt`](fonts/OFL.txt).

---

<div align="center">

If you enjoy it, consider giving the repo a ⭐ — it helps others find it!

</div>
