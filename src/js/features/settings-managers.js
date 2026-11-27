import { $, make, iconButton, hostFromUrl } from '../core/dom.js';
import {
  currentPinnedApps,
  fixUrl,
  safeImageUrl,
  saveSettings,
  settings,
  SHELF_CAPACITY,
} from '../core/settings-store.js';
import { PROVIDERS } from '../data/defaults.js';
import { createAppLogo } from '../components/app-logo.js';
import { createProviderLogo } from '../components/provider-card.js';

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
      fields.append(nameInput, urlInput, noteInput, domainInput, logoInput);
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
      const label = make('label', 'provider-setting-row flex items-center gap-[11px]');
      label.append(createProviderLogo(provider));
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
      label.append(names, checkbox);
      target.append(label);
    }
  }
  function renderSettingsManagers() {
    renderPinnedManager();
    renderAppManager();
    renderProviderManager();
  }

  return { renderSettingsManagers };
}
