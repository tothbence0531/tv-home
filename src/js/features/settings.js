import { $, $$ } from '../core/dom.js';
import { CONFIG } from '../data/defaults.js';
import {
  cleanSettings,
  loadSettings,
  saveSettings,
  setSettings,
  settings,
} from '../core/settings-store.js';
import { initializeSettingsManagers } from './settings-managers.js';
import { initializeSettingsData } from './settings-data.js';
import { initializeAppUpdates } from './app-updates.js';

export function initializeSettings({
  renderAppShelf,
  renderProviderShelf,
  loadMovies,
  loadWeather,
}) {
  initializeAppUpdates();
  const osk = $('#osk');
  document.documentElement.style.setProperty(
    '--dashboard-wallpaper',
    settings.backgroundImage ? `url("${settings.backgroundImage}")` : 'none',
  );
  function setStatus(message) {
    $('#status').textContent = message;
  }
  const managers = initializeSettingsManagers({ setStatus, renderAppShelf, renderProviderShelf });
  function renderSettings() {
    $('#current-city').textContent = `Current location: ${settings.city}`;
    $('#status').textContent = '';
    $('#tmdb-status').textContent = settings.tmdbKey
      ? 'TMDb key loaded from your local .env configuration.'
      : 'No TMDb_API_KEY found. Configure .env and rebuild local config.';
    managers.renderSettingsManagers();
    $('#show-trending').checked = settings.showTrending;
    $('#return-key-label').textContent = settings.returnHomeKey || 'Escape';
    document.documentElement.style.setProperty(
      '--dashboard-wallpaper',
      settings.backgroundImage ? `url("${settings.backgroundImage}")` : 'none',
    );
  }
  const data = initializeSettingsData({
    setStatus,
    renderSettings,
    renderAppShelf,
    renderProviderShelf,
    loadMovies,
    loadWeather,
  });
  const settingsOverlay = $('#settings');
  /* Settings shell and tabs */
  function switchSettingsTab(id) {
    $$('.settings-tab').forEach((tab) => {
      const selected = tab.dataset.tab === id;
      tab.classList.toggle('is-active', selected);
      if (selected) tab.setAttribute('aria-current', 'page');
      else tab.removeAttribute('aria-current');
    });
    $$('.settings-page').forEach((page) => {
      page.hidden = page.id !== id;
    });
    const first = $(`#${id} .focusable`);
    if (first) {
      first.focus({ preventScroll: true });
      first.scrollIntoView({ block: 'nearest' });
    }
  }
  function openSettings(tab = 'home-settings') {
    renderSettings();
    settingsOverlay.hidden = false;
    switchSettingsTab(tab);
    $('.settings-window').scrollTop = 0;
  }
  function closeSettings() {
    recordingReturnKey = false;
    recordKeyButton.textContent = 'Record key';
    setSettings(cleanSettings(settings) || cleanSettings(CONFIG));
    saveSettings();
    settingsOverlay.hidden = true;
    osk.hidden = true;
    renderAppShelf();
    renderProviderShelf();
    loadMovies();
    $('#open-settings').focus({ preventScroll: true });
  }
  $('#open-settings').addEventListener('click', () => openSettings());
  $('#show-trending').addEventListener('change', (event) => {
    settings.showTrending = event.target.checked;
    saveSettings();
    loadMovies();
  });
  const recordKeyButton = $('#record-return-key');
  let recordingReturnKey = false;
  recordKeyButton.addEventListener('click', () => {
    recordingReturnKey = true;
    $('#return-key-status').textContent = 'Press any key to use as the shortcut.';
    recordKeyButton.textContent = 'Press a key…';
    recordKeyButton.focus();
  });
  document.addEventListener(
    'keydown',
    (event) => {
      if (!recordingReturnKey) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (
        event.key === 'Shift' ||
        event.key === 'Control' ||
        event.key === 'Alt' ||
        event.key === 'Meta'
      )
        return;
      const key = event.code || event.key;
      if (!/^[A-Za-z][A-Za-z0-9]{0,39}$/.test(key)) {
        $('#return-key-status').textContent = 'That key cannot be used. Press another key.';
        return;
      }
      recordingReturnKey = false;
      settings.returnHomeKey = key;
      saveSettings();
      $('#return-key-label').textContent = key.replace(/^(Key|Digit|Numpad)/, '');
      $('#return-key-status').textContent = 'Shortcut saved.';
      recordKeyButton.textContent = 'Record key';
    },
    true,
  );
  $('#choose-background').addEventListener('click', () => $('#background-file').click());
  $('#background-file').addEventListener('change', async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      if (file.size > 20 * 1024 * 1024) throw new Error('Choose an image smaller than 20 MB.');
      if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type))
        throw new Error('Choose a PNG, JPEG, or WebP image.');
      const bitmap = await createImageBitmap(file);
      const scale = Math.min(1, 1920 / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close();
      let image = '';
      for (const quality of [0.78, 0.64, 0.5, 0.38]) {
        image = canvas.toDataURL('image/webp', quality);
        if (image.length <= 550000) break;
      }
      if (image.length > 550000) throw new Error('That image is too large to save.');
      settings.backgroundImage = image;
      document.documentElement.style.setProperty('--dashboard-wallpaper', `url("${image}")`);
      saveSettings();
      $('#appearance-status').textContent = 'Background image saved.';
    } catch (error) {
      $('#appearance-status').textContent = error.message || 'Could not load that image.';
    }
  });
  $('#clear-background').addEventListener('click', () => {
    settings.backgroundImage = '';
    document.documentElement.style.setProperty('--dashboard-wallpaper', 'none');
    saveSettings();
    $('#appearance-status').textContent = 'Background image cleared.';
  });
  $('#edit-apps').addEventListener('click', () => openSettings('home-settings'));
  $('#done').addEventListener('click', closeSettings);
  $$('.settings-tab').forEach((tab) =>
    tab.addEventListener('click', () => switchSettingsTab(tab.dataset.tab)),
  );
  $$('[data-open-settings]').forEach((button) =>
    button.addEventListener('click', () =>
      openSettings(
        button.dataset.openSettings === 'content' ? 'content-settings' : 'home-settings',
      ),
    ),
  );
  $$('.main-nav [data-target]').forEach((button) =>
    button.addEventListener('click', () => {
      const target = document.getElementById(button.dataset.target);
      target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      $$('.main-nav .nav-item').forEach((item) =>
        item.classList.toggle('is-active', item === button),
      );
    }),
  );

  return { openSettings, closeSettings, findCity: data.findCity, renderSettings, setStatus };
}
