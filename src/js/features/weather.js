import { $ } from '../core/dom.js';
import { settings } from '../core/settings-store.js';

export function initializeWeather() {
  /* Weather: Open-Meteo, free and no API key */
  function describeWeather(code, isDay) {
    if (code === 0) return [isDay ? '☀' : '☾', 'Clear'];
    if (code <= 2) return [isDay ? '⛅' : '☁', 'Partly cloudy'];
    if (code === 3) return ['☁', 'Overcast'];
    if (code <= 48) return ['〰', 'Fog'];
    if (code <= 67) return ['☂', 'Rain'];
    if (code <= 77) return ['❄', 'Snow'];
    if (code <= 82) return ['☂', 'Showers'];
    if (code <= 86) return ['❄', 'Snow showers'];
    return ['ϟ', 'Thunderstorm'];
  }
  let weatherRun = 0;
  async function loadWeather() {
    const run = ++weatherRun;
    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${settings.latitude}&longitude=${settings.longitude}&current=temperature_2m,weather_code,is_day&daily=temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=1`;
      const response = await fetch(url);
      if (!response.ok) throw new Error(String(response.status));
      const data = await response.json();
      if (run !== weatherRun) return;
      const [icon, description] = describeWeather(data.current.weather_code, data.current.is_day);
      $('#w-icon').textContent = icon;
      $('#w-temp').textContent = `${Math.round(data.current.temperature_2m)}° · ${settings.city}`;
      $('#w-desc').textContent =
        `${description} · ${Math.round(data.daily.temperature_2m_min[0])}° / ${Math.round(data.daily.temperature_2m_max[0])}°`;
    } catch {
      if (run !== weatherRun) return;
      $('#w-icon').textContent = '–';
      $('#w-temp').textContent = 'Weather unavailable';
      $('#w-desc').textContent = settings.city;
    }
  }
  loadWeather();
  setInterval(loadWeather, 15 * 60 * 1000);

  return { loadWeather };
}
