# TV Home 4.0

A remote-friendly browser home screen inspired by Apple TV. The first screen has a trending movie and series shelf with a pinned app dock; press Down from the dock to open the full-screen, scrollable drawer of configured apps and enabled provider shortcuts.

## Install or update (Chrome, Edge, Brave or Chromium)

1. Unzip the archive to a folder you will keep, for example `~/Apps/tv-home` or `C:\tv-home`.
2. Open `chrome://extensions` and enable Developer mode.
3. Click **Load unpacked** and select the `tv-home` folder inside the extracted archive.
4. Open the extension's `index.html` page. For kiosk use, copy its `chrome-extension://.../index.html` address.
5. To update an existing installation, extract the archive temporarily, copy the contents of its `tv-home` folder over the folder already loaded in `chrome://extensions`, then press that existing extension card’s reload icon. Keep the same folder path and browser profile so the extension ID and saved settings remain the same.

## Development

The extension uses plain JavaScript modules and Tailwind CSS utilities. The compiled utility stylesheet is committed. After changing utility classes, install the development dependency and rebuild the stylesheet:

```sh
npm install
npm run build:css
```

Use `npm run watch:css` while working on the UI. Keep the `src/styles/utilities.css` output in sync with `src/styles/tailwind.input.css`, HTML, and JavaScript before committing.

For local environment values, copy `.env-example` to `.env` and replace the placeholder values. `.env` is ignored by Git. Build the local configuration with `npm run build:env` before loading or reloading the extension. This writes an ignored JavaScript config file consumed by the extension; the key is sent to TMDb at runtime and is not stored in browser storage. The built extension contains the key, so treat the local extension files as private and do not distribute them.

## Movie and series artwork

The content shelf uses the TMDb API's trending endpoint and the TMDb image CDN. To enable it:

1. Create a TMDb account and request a personal API key at <https://www.themoviedb.org/settings/api>.
2. Add `TMDB_API_KEY=your_v3_api_key` to `.env` (copy `.env-example` to get started).
3. Run `npm run build:env`, then reload the extension. The key is read from the generated local configuration.

Movie and series details open on TMDb; this extension does not play media. Settings backups do not include the API key.

Attribution: This product uses the TMDb API but is not endorsed or certified by TMDb.

## Home screen apps

- The app library preserves the YouTube, Twitch, OniAnime, Cinejoy, FMHY and Spotify shortcuts.
- Pin up to six apps to the main shelf. Unused slots remain as large plus cards.
- Press Down from the pinned shelf to open all apps and providers; press Up from its first row to return.
- You can change app names, URLs, descriptions, icon domains or provide a custom HTTPS image URL for a logo.
- Drawer tiles use the same wide dimensions as pinned tiles and show uploaded artwork without text labels. Upload PNG, JPEG or WebP tile artwork in Settings → Apps; images are resized and saved with settings. Bundled artwork paths under `src/assets/apps/` remain supported.
- Settings → Home screen lets you hide trending titles and upload or clear a dashboard background image. Uploaded backgrounds are resized and stored with your settings backup.
- The extension uses image favicons rather than hand-drawn inline SVGs. If a favicon is missing, a clean initials placeholder is shown.

Spotify opens the Spotify Web Player. The native Spotify TV app is a separate application and cannot run inside a browser extension.

## Cinejoy provider shelf

The provider shelf lists the providers surfaced on Cinejoy's directory and links to `https://www.cinejoy.pk/provider/{id}`. Provider image marks are loaded as normal image favicons, with initials used as a fallback. Add uploaded tile artwork in Settings → Providers; artwork replaces the provider mark and text. These are outbound links only; the extension does not embed provider pages or media players.

Cinejoy lists the provider names, but its provider detail pages did not expose numeric IDs in the readable directory data. The IDs in this starter list are inferred from TMDb watch-provider identifiers, not verified Cinejoy route IDs; some destinations may need adjustment if Cinejoy uses a different mapping.

## Remote controls

- Arrow keys move focus to the nearest item.
- In Settings, the left rail groups Home screen, Apps, Providers, Movie discovery, and Weather & backup. Choose a section with Enter, then use the arrows to move through its controls.
- Down from the pinned shelf opens the full-screen app and provider drawer; Up from its first row returns to the recommendations screen. Up from recommendations moves to Settings.
- Enter activates the focused card or button.
- Escape / Back closes Settings or the on-screen keyboard.
- `/` opens Settings.
- `1` to `9` opens a pinned app.
- The overview can be opened from any normal website with a single press of the configured shortcut key (Escape by default), the toolbar button, or the top-left hot corner. Change the shortcut in Settings → Your home screen → Return to TV shortcut by choosing Record key and pressing the key you want. Its dock is the same pinned shelf as the home screen, including the empty "Add an app" slot, which opens the dashboard.

## Settings and backups

Settings save automatically. Export creates a `.tvhome` backup containing apps, pinned cards, provider selection and weather location. Existing v1 backups can still be imported.

## Start in kiosk mode

For Chrome on Windows:

```text
"C:\Program Files\Google\Chrome\Application\chrome.exe" --kiosk "PASTE-THE-EXTENSION-INDEX-ADDRESS"
```

Close Chrome first and use the same profile where the extension is installed. Add the shortcut to `shell:startup` to launch it at sign-in.
