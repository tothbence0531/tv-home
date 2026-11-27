import { initializeShelves } from './features/shelves.js';
import { initializeMovies } from './features/movies.js';
import { initializeWeather } from './features/weather.js';
import { initializeSearch } from './features/search.js';
import { initializeSettings } from './features/settings.js';
import { initializeNavigation } from './features/navigation.js';

window.setTimeout(() => {
  document.body.classList.remove('is-booting');
}, 1100);

let settingsUI;
const shelves = initializeShelves((tab) => settingsUI.openSettings(tab));
const weather = initializeWeather();
const search = initializeSearch();
const movies = initializeMovies((tab) => settingsUI.openSettings(tab));
settingsUI = initializeSettings({
  renderAppShelf: shelves.renderAppShelf,
  renderProviderShelf: shelves.renderProviderShelf,
  loadMovies: movies.loadMovies,
  loadWeather: weather.loadWeather,
});

initializeNavigation({
  ...settingsUI,
  ...search,
  ...shelves,
  ...weather,
  ...movies,
});
shelves.renderAppShelf();
shelves.renderProviderShelf();
