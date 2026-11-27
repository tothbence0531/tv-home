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

export function initializeSettings({
  renderAppShelf,
  renderProviderShelf,
  loadMovies,
  loadWeather,
}) {
  const osk = $('#osk');
  function setStatus(message) {
    $('#status').textContent = message;
  }
  const managers = initializeSettingsManagers({ setStatus, renderAppShelf, renderProviderShelf });
  function renderSettings() {
    $('#tmdb-key').value = settings.tmdbKey;
    $('#current-city').textContent = `Current location: ${settings.city}`;
    $('#status').textContent = '';
    $('#tmdb-status').textContent = settings.tmdbKey
      ? 'API key saved locally. Save & load titles to check it.'
      : 'No API key configured.';
    managers.renderSettingsManagers();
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
    $$('.settings-tab').forEach((tab) => tab.classList.toggle('is-active', tab.dataset.tab === id));
    $$('.settings-page').forEach((page) => {
      page.hidden = page.id !== id;
    });
    const first = $(`#${id} .focusable`);
    if (first) first.focus({ preventScroll: true });
  }
  function openSettings(tab = 'home-settings') {
    renderSettings();
    settingsOverlay.hidden = false;
    switchSettingsTab(tab);
    $('.settings-window').scrollTop = 0;
  }
  function closeSettings() {
    setSettings(cleanSettings(settings) || cleanSettings(CONFIG));
    saveSettings();
    settingsOverlay.hidden = true;
    osk.hidden = true;
    renderAppShelf();
    renderProviderShelf();
    $('#open-settings').focus({ preventScroll: true });
  }
  $('#open-settings').addEventListener('click', () => openSettings());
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
