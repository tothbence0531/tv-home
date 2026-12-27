# TV Home

A remote-friendly browser home screen inspired by Apple TV. The first screen has a trending movie and series shelf with a pinned app dock; press Down from the dock to open the full-screen, scrollable drawer of configured apps and enabled provider shortcuts.

## Install from the Chrome Web Store

After the unlisted listing is approved, install TV Home from its Chrome Web Store URL. Anyone with that URL can install the unlisted item. Chrome and Brave check for extension updates and apply them when the extension can restart. In Settings → App updates, TV Home shows its installed version and whether an update is waiting; it does not restart the dashboard itself.

The listing URL is added here after the first store submission: **Chrome Web Store listing: not published yet**.

Existing unpacked installations do not convert into store installations. Remove the unpacked copy and install from the listing URL. Browser storage may be tied to the old extension ID, so export a settings backup first and import it in the store-installed copy if the ID changes.

## Install unpacked (development)

1. Unzip the archive to a folder you will keep, for example `~/Apps/tv-home` or `C:\tv-home`.
2. Open `chrome://extensions` and enable Developer mode.
3. Click **Load unpacked** and select the `tv-home` folder inside the extracted archive.
4. Open the extension's `index.html` page. For kiosk use, copy its `chrome-extension://.../index.html` address.
5. To update an existing installation, extract the archive temporarily, copy the contents of its `tv-home` folder over the folder already loaded in `chrome://extensions`, then press that existing extension card’s reload icon. Keep the same folder path and browser profile so the extension ID and saved settings remain the same.

## GitHub and automatic releases

Every push to `main` is treated as a release. Increase `manifest.json`'s version for every release push; the workflow rejects a version that stays the same or goes backwards. GitHub Actions creates a ZIP from the extension files and submits it to the existing Chrome Web Store item. Web Store review still applies, and the update reaches users after approval. The first repository push establishes the starting version and does not publish; the first store upload must be done manually.

The workflow needs these repository Actions secrets: `CWS_PUBLISHER_ID`, `CWS_EXTENSION_ID`, `CWS_CLIENT_ID`, `CWS_CLIENT_SECRET`, and `CWS_REFRESH_TOKEN`. The TMDb key is not used by the workflow or included in its package.

The Chrome Web Store privacy policy is in [PRIVACY.md](PRIVACY.md). Add its public GitHub URL to the Store listing's Privacy tab after the repository is publicly accessible, for example `https://github.com/OWNER/REPOSITORY/blob/main/PRIVACY.md`. TV Home also shows a first-run privacy notice and waits for the user's confirmation before loading external weather and icon services.

## First-time Chrome Web Store setup

1. Create a GitHub account if needed, then create an empty repository for TV Home. Do not initialize it with another README if you plan to push this existing repository history.
2. Create the GitHub repository empty (do not add a README, license, or `.gitignore` there), then from this project folder run `git remote add origin https://github.com/YOUR-USERNAME/tv-home.git`, `git branch -M main`, and `git push -u origin main`. The first workflow run checks the initial version and skips publishing because the store item and credentials do not exist yet. Set the repository visibility to private if you want the source private; unlisted visibility only hides the listing from Store search.
3. Enroll in the [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole) and enable two-step verification on the Google account.
4. In the dashboard, create a new item and upload a ZIP containing `manifest.json`, `index.html`, `overview.html`, and `src/` at the ZIP root. From the project folder, you can make the initial package with `zip -r tv-home.zip manifest.json index.html overview.html src -x 'src/js/data/local-config.js'`. Do not upload `.env` or `src/js/data/local-config.js`. The Actions workflow uses the same file set and excludes that generated config.
5. Complete the Store listing and Privacy tabs, choose **Unlisted** under Distribution, save, and submit the initial item for review. The Chrome Web Store API cannot create the first item; it can only update an item created in the dashboard. After approval, copy the item ID from its dashboard/details URL and note the published listing URL.
6. In Google Cloud Console, create/select a project, enable the Chrome Web Store API, configure the OAuth consent screen, and create OAuth client credentials. Follow Google's [Chrome Web Store API setup](https://developer.chrome.com/docs/webstore/using-api/) and request the `https://www.googleapis.com/auth/chromewebstore` scope to obtain a refresh token. The account must have access to the publisher that owns the item.
7. Get the publisher ID from the Web Store Developer Dashboard. In GitHub, open the repository's **Settings → Secrets and variables → Actions → New repository secret** and add all five names listed above with their corresponding values. Keep the OAuth client secret and refresh token private.
8. Make a release change, increment `manifest.json`'s version (for example `4.0.0` to `4.0.1`), then push to `main`. Open the repository's **Actions** tab and check that version validation, package creation, upload, and publish all pass. Each later push to `main` also needs a higher version and is submitted for review.
9. Install the approved unlisted listing in Chrome and Brave. In Settings → App updates, confirm the installed version. To replace the existing unpacked copy, first export Settings → Weather & backup, remove the unpacked extension, install from the Store URL, and import the backup if needed.

An unlisted extension is installable by anyone who has its listing URL and goes through the same review requirements as other visibility settings. See [Chrome Web Store distribution](https://developer.chrome.com/docs/webstore/cws-dashboard-distribution).

## Development

The extension uses plain JavaScript modules and Tailwind CSS utilities. The compiled utility stylesheet is committed. After changing utility classes, install the development dependency and rebuild the stylesheet:

```sh
npm install
npm run build:css
```

Use `npm run watch:css` while working on the UI. Keep the `src/styles/utilities.css` output in sync with `src/styles/tailwind.input.css`, HTML, and JavaScript before committing.

For local environment values, copy `.env-example` to `.env` and replace the placeholder values. `.env` and the generated `src/js/data/local-config.js` are ignored by Git. Build the local configuration with `npm run build:env` before loading or reloading the extension. The key is sent to TMDb at runtime and is not stored in browser storage. A local build can include your key, so keep local extension files private. The GitHub release ZIP excludes the generated config and therefore has no TMDb key.

## Movie and series artwork

The content shelf uses the TMDb API's trending endpoint and the TMDb image CDN. To enable it:

1. Create a TMDb account and request a personal API key at <https://www.themoviedb.org/settings/api>.
2. Add `TMDB_API_KEY=your_v3_api_key` to `.env` (copy `.env-example` to get started).
3. Run `npm run build:env`, then reload the extension. The key is read from the generated local configuration.

Movie and series details open on TMDb; this extension does not play media. Settings backups do not include the API key. The Web Store version has no key, so trending titles stay unavailable until a separate user-configurable key feature is added; this does not affect the rest of the dashboard.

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
