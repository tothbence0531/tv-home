import { $, make } from '../core/dom.js';
import { CONFIG } from '../data/defaults.js';
import { cleanSettings, saveSettings, setSettings, settings } from '../core/settings-store.js';

export function initializeSettingsData({
  setStatus,
  renderSettings,
  renderAppShelf,
  renderProviderShelf,
  loadMovies,
  loadWeather,
}) {
  /* TMDb settings */
  $('#save-tmdb').addEventListener('click', () => {
    settings.tmdbKey = $('#tmdb-key').value.trim();
    saveSettings();
    loadMovies(true);
  });
  $('#clear-tmdb').addEventListener('click', () => {
    settings.tmdbKey = '';
    $('#tmdb-key').value = '';
    saveSettings();
    loadMovies();
    $('#tmdb-status').textContent = 'API key removed.';
  });

  /* Weather location */
  async function findCity() {
    const name = $('#city').value.trim();
    if (!name) return;
    setStatus('Searching for that city…');
    try {
      const response = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?count=5&name=${encodeURIComponent(name)}`,
      );
      if (!response.ok) throw new Error(String(response.status));
      const results = (await response.json()).results || [];
      const target = $('#results');
      target.textContent = '';
      for (const place of results) {
        const label = [place.name, place.admin1, place.country].filter(Boolean).join(', ');
        const pick = make('button', 'city-result focusable', label);
        pick.type = 'button';
        pick.addEventListener('click', () => {
          Object.assign(settings, {
            city: place.name,
            latitude: place.latitude,
            longitude: place.longitude,
          });
          saveSettings();
          loadWeather();
          renderSettings();
          $('#city').value = '';
          setStatus(`Weather set to ${label}.`);
        });
        target.append(pick);
      }
      setStatus(results.length ? 'Choose a result.' : 'No matching city found.');
      target.firstElementChild?.focus();
    } catch {
      setStatus('City search failed. Check the connection.');
    }
  }
  $('#find').addEventListener('click', findCity);

  /* Backup and restore */
  $('#export').addEventListener('click', () => {
    const payload = JSON.stringify(
      { format: 'tvhome', version: 2, settings: cleanSettings(settings) },
      null,
      2,
    );
    const url = URL.createObjectURL(new Blob([payload], { type: 'application/json' }));
    const link = make('a');
    link.href = url;
    link.download = 'tv-home-settings.tvhome';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1200);
    setStatus('Settings backup downloaded.');
  });
  $('#import').addEventListener('click', () => $('#file').click());
  $('#file').addEventListener('change', async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const payload = JSON.parse(await file.text());
      if (payload.format !== 'tvhome' || ![1, 2].includes(payload.version))
        throw new Error('format');
      const next = cleanSettings(payload.settings);
      if (!next) throw new Error('settings');
      setSettings(next);
      saveSettings();
      renderSettings();
      renderAppShelf();
      renderProviderShelf();
      loadWeather();
      loadMovies(true);
      setStatus('Settings imported.');
    } catch {
      setStatus('That file is not a valid TV Home backup.');
    }
  });
  let resetArmedAt = 0;
  $('#reset').addEventListener('click', () => {
    if (Date.now() - resetArmedAt > 5000) {
      resetArmedAt = Date.now();
      return setStatus('Press Reset all again within five seconds to confirm.');
    }
    resetArmedAt = 0;
    setSettings(cleanSettings(CONFIG));
    saveSettings();
    renderSettings();
    renderAppShelf();
    renderProviderShelf();
    loadWeather();
    loadMovies();
    setStatus('Defaults restored.');
  });
  return { findCity };
}
