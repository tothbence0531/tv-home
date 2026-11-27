import { $, make, iconButton, hostFromUrl } from '../core/dom.js';
import {
  currentPinnedApps,
  fixUrl,
  safeImageUrl,
  safeAppArtwork,
  safeProviderArtwork,
  saveSettings,
  settings,
  SHELF_CAPACITY,
} from '../core/settings-store.js';
import { PROVIDERS } from '../data/defaults.js';
import { createAppLogo } from '../components/app-logo.js';
import { createProviderLogo } from '../components/provider-card.js';

async function compressAppArtwork(file) {
  if (file.size > 20 * 1024 * 1024)
    throw new Error('Choose an image smaller than 20 MB.');
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type))
    throw new Error('Choose a PNG, JPEG, or WebP image.');
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  for (const quality of [0.82, 0.68, 0.52]) {
    const artwork = canvas.toDataURL('image/webp', quality);
    if (artwork.length <= 550000) return artwork;
  }
  throw new Error('That image is too large to save. Choose a smaller image.');
}

export function initializeSettingsManagers({ setStatus, renderAppShelf, renderProviderShelf }) {
  /* Pinned app manager */
  function setPinned(appId, isPinned) {
    const active = document.activeElement;
    const current = settings.pinnedIds.filter((id) => id !== appId);
    if (isPinned) {
      if (settings.pinnedIds.length >= SHELF_CAPACITY) {
        if (active?.type === 'checkbox') active.checked = false;
        setStatus('The home shelf has six app slots. Remove one before adding another.');
        return;
      }
      current.push(appId);
    }
    settings.pinnedIds = current;
    saveSettings();
    renderAppShelf();
    renderPinnedManager();
    if (active?.isConnected) active.focus({ preventScroll: true });
    else $('#pinned-manager .mini-button')?.focus({ preventScroll: true });
  }
  function movePinned(appId, direction) {
    const index = settings.pinnedIds.indexOf(appId);
    const next = index + direction;
    if (index < 0 || next < 0 || next >= settings.pinnedIds.length) return;
    [settings.pinnedIds[index], settings.pinnedIds[next]] = [
      settings.pinnedIds[next],
      settings.pinnedIds[index],
    ];
    saveSettings();
    renderAppShelf();
    renderPinnedManager();
  }
  function renderPinnedManager() {
    const target = $('#pinned-manager');
    target.textContent = '';
    const pinned = currentPinnedApps();
    $('#pinned-count').textContent = `${pinned.length} / ${SHELF_CAPACITY}`;
    if (!pinned.length) {
      target.append(
        make('p', 'manager-empty', 'No apps pinned yet. Add one from the Apps section.'),
      );
      return;
    }
    pinned.forEach((app, index) => {
      const row = make('div', 'pinned-item flex items-center gap-3');
      row.append(createAppLogo(app));
      const name = make('strong', '', app.name || hostFromUrl(app.url));
      const note = make('small', '', app.note || hostFromUrl(app.url));
      const description = make('span', 'pinned-item-copy flex min-w-0 flex-1 flex-col gap-0.5');
      description.append(name, note);
      row.append(description);
      row.append(
        iconButton(
          '↑',
          'Move app left',
          () => movePinned(app.id, -1),
          'mini-button focusable grid place-items-center',
        ),
      );
      row.append(
        iconButton(
          '↓',
          'Move app right',
          () => movePinned(app.id, 1),
          'mini-button focusable grid place-items-center',
        ),
      );
      row.append(
        iconButton(
          '−',
          'Remove from home shelf',
          () => setPinned(app.id, false),
          'mini-button focusable grid place-items-center',
        ),
      );
      target.append(row);
    });
  }

  /* App library manager */
  function renderAppManager() {
    const target = $('#app-manager');
    target.textContent = '';
    settings.apps.forEach((app, index) => {
      const row = make('article', 'app-editor');
      const head = make('div', 'app-editor-head flex items-center gap-2.5');
      const pinLabel = make('label', 'pin-control flex items-center gap-[7px]');
      const pin = make('input', 'focusable');
      pin.type = 'checkbox';
      pin.checked = settings.pinnedIds.includes(app.id);
      pin.setAttribute('aria-label', `Show ${app.name || 'this app'} on home screen`);
      pin.addEventListener('change', () => setPinned(app.id, pin.checked));
      const pinText = make('span', 'pin-text', 'On home screen');
      pinLabel.append(pin, pinText);
      head.append(
        createAppLogo(app),
        make('strong', 'app-editor-title', app.name || 'New app'),
        pinLabel,
      );
      const order = make('span', 'editor-order flex gap-1');
      order.append(
        iconButton(
          '↑',
          'Move app earlier',
          () => reorderApp(index, -1),
          'mini-button focusable grid place-items-center',
        ),
        iconButton(
          '↓',
          'Move app later',
          () => reorderApp(index, 1),
          'mini-button focusable grid place-items-center',
        ),
      );
      head.append(
        order,
        iconButton(
          '✕',
          'Remove app',
          () => removeApp(app.id),
          'mini-button remove-button focusable grid place-items-center',
        ),
      );
      const fields = make(
        'div',
        'app-editor-fields grid grid-cols-[1fr_2fr_1.2fr] gap-2 max-[720px]:grid-cols-1',
      );
      const nameInput = make('input', 'field focusable');
      nameInput.type = 'text';
      nameInput.maxLength = 48;
      nameInput.placeholder = 'App name';
      nameInput.value = app.name;
      nameInput.setAttribute('aria-label', 'App name');
      nameInput.addEventListener('input', () => {
        app.name = nameInput.value;
        saveSettings();
        $('.app-editor-title', head).textContent = app.name || 'New app';
        renderAppShelf();
        renderPinnedManager();
      });
      const urlInput = make('input', 'field focusable');
      urlInput.type = 'url';
      urlInput.placeholder = 'https://example.com';
      urlInput.value = app.url;
      urlInput.setAttribute('aria-label', 'App address');
      urlInput.addEventListener('change', () => {
        const next = fixUrl(urlInput.value);
        if (urlInput.value.trim() && !next) {
          setStatus('That address is not valid. Use an http or https URL.');
          return;
        }
        app.url = next;
        urlInput.value = next;
        saveSettings();
        renderAppShelf();
      });
      const domainInput = make('input', 'field focusable');
      domainInput.type = 'text';
      domainInput.placeholder = 'Logo domain (optional)';
      domainInput.value = app.iconDomain || '';
      domainInput.setAttribute('aria-label', 'Logo domain');
      domainInput.addEventListener('change', () => {
        app.iconDomain = domainInput.value
          .trim()
          .replace(/^https?:\/\//i, '')
          .split('/')[0];
        saveSettings();
        renderAppShelf();
        renderPinnedManager();
      });
      const logoInput = make('input', 'field focusable');
      logoInput.type = 'url';
      logoInput.placeholder = 'Custom logo image URL (optional)';
      logoInput.value = app.logo || '';
      logoInput.setAttribute('aria-label', 'Custom logo image URL');
      logoInput.addEventListener('change', () => {
        app.logo = safeImageUrl(logoInput.value);
        logoInput.value = app.logo;
        saveSettings();
        renderAppShelf();
        renderPinnedManager();
      });
      const artworkInput = make('input', 'field focusable');
      artworkInput.type = 'text';
      artworkInput.placeholder = 'src/assets/apps/artwork.webp (optional)';
      artworkInput.value = app.artwork || '';
      artworkInput.setAttribute('aria-label', 'Bundled app artwork path');
      artworkInput.addEventListener('change', () => {
        app.artwork = safeAppArtwork(artworkInput.value);
        artworkInput.value = app.artwork;
        saveSettings();
        renderAppShelf();
      });
      const artworkUpload = make('input', 'field focusable');
      artworkUpload.type = 'file';
      artworkUpload.accept = 'image/png,image/jpeg,image/webp';
      artworkUpload.setAttribute('aria-label', `Upload artwork for ${app.name || 'app'}`);
      artworkUpload.addEventListener('change', async () => {
        const [file] = artworkUpload.files || [];
        if (!file) return;
        try {
          app.artwork = await compressAppArtwork(file);
          saveSettings();
          renderAppShelf();
          setStatus(`Artwork updated for ${app.name || 'app'}.`);
        } catch (error) {
          setStatus(error.message || 'Could not use that image.');
        } finally {
          artworkUpload.value = '';
        }
      });
      const noteInput = make('input', 'field focusable');
      noteInput.type = 'text';
      noteInput.maxLength = 80;
      noteInput.placeholder = 'Short description';
      noteInput.value = app.note || '';
      noteInput.setAttribute('aria-label', 'Short description');
      noteInput.addEventListener('input', () => {
        app.note = noteInput.value;
        saveSettings();
        renderAppShelf();
      });
      fields.append(nameInput, urlInput, noteInput, domainInput, logoInput, artworkInput, artworkUpload);
      row.append(head, fields);
      target.append(row);
    });
  }
  function reorderApp(index, delta) {
    const next = index + delta;
    if (next < 0 || next >= settings.apps.length) return;
    const moved = settings.apps[index];
    const swap = settings.apps[next];
    settings.apps[index] = swap;
    settings.apps[next] = moved;
    saveSettings();
    renderAppManager();
    renderAppShelf();
    renderPinnedManager();
  }
  function removeApp(id) {
    const app = settings.apps.find((entry) => entry.id === id);
    settings.apps = settings.apps.filter((entry) => entry.id !== id);
    settings.pinnedIds = settings.pinnedIds.filter((entry) => entry !== id);
    saveSettings();
    renderSettingsManagers();
    renderAppShelf();
    setStatus(`${app?.name || 'App'} removed.`);
  }
  $('#add-app').addEventListener('click', () => {
    if (settings.apps.length >= 40) return setStatus('The app library is limited to 40 entries.');
    const id = `custom-${Date.now().toString(36)}`;
    settings.apps.push({
      id,
      name: '',
      note: '',
      url: '',
      iconDomain: '',
      logo: '',
      color: '#737d94',
      artwork: '',
    });
    saveSettings();
    renderAppManager();
    const last = $('#app-manager').lastElementChild;
    $('input', last)?.focus();
  });

  /* Provider manager */
  function renderProviderManager() {
    const target = $('#provider-manager');
    target.textContent = '';
    for (const provider of PROVIDERS) {
      const row = make('div', 'provider-setting-row flex items-center gap-[11px]');
      row.append(createProviderLogo(provider));
      const names = make('span', 'provider-setting-copy flex min-w-0 flex-1 flex-col gap-[3px]');
      names.append(
        make('strong', '', provider.name),
        make('small', '', `Cinejoy provider · ${provider.id}`),
      );
      const checkbox = make('input', 'focusable');
      checkbox.type = 'checkbox';
      checkbox.checked = settings.enabledProviderIds.includes(provider.id);
      checkbox.setAttribute('aria-label', `Show ${provider.name}`);
      checkbox.addEventListener('change', () => {
        const enabled = new Set(settings.enabledProviderIds);
        checkbox.checked ? enabled.add(provider.id) : enabled.delete(provider.id);
        settings.enabledProviderIds = [...enabled];
        saveSettings();
        renderProviderShelf();
      });
      const artworkUpload = make('input', 'focusable');
      artworkUpload.type = 'file';
      artworkUpload.accept = 'image/png,image/jpeg,image/webp';
      artworkUpload.setAttribute('aria-label', `Upload artwork for ${provider.name}`);
      artworkUpload.addEventListener('change', async () => {
        const [file] = artworkUpload.files || [];
        if (!file) return;
        try {
          settings.providerArtwork ||= {};
          settings.providerArtwork[provider.id] = safeProviderArtwork(await compressAppArtwork(file));
          saveSettings();
          renderProviderShelf();
          setStatus(`Artwork updated for ${provider.name}.`);
        } catch (error) {
          setStatus(error.message || 'Could not use that image.');
        } finally {
          artworkUpload.value = '';
        }
      });
      const clearArtwork = iconButton('×', `Remove artwork for ${provider.name}`, () => {
        if (settings.providerArtwork) delete settings.providerArtwork[provider.id];
        saveSettings();
        renderProviderShelf();
      });
      row.append(names, artworkUpload, clearArtwork, checkbox);
      target.append(row);
    }
  }
  function renderSettingsManagers() {
    renderPinnedManager();
    renderAppManager();
    renderProviderManager();
  }

  return { renderSettingsManagers };
}
