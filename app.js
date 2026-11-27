const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const KEY = 'tv-settings';
const SHELF_CAPACITY = 6;
const store = {
  get(key) {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch {}
  },
};

function fixUrl(value) {
  let text = String(value || '').trim();
  if (!text) return '';
  if (!/^https?:\/\//i.test(text)) text = `https://${text}`;
  try {
    const url = new URL(text);
    return ['http:', 'https:'].includes(url.protocol) ? url.href : '';
  } catch {
    return '';
  }
}
function safeImageUrl(value) {
  const text = String(value || '').trim();
  if (!text) return '';
  try {
    const url = new URL(text);
    return url.protocol === 'https:' ? url.href : '';
  } catch {
    return '';
  }
}
function appSlug(value, index) {
  const slug = String(value || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return slug || `app-${index + 1}`;
}
function clean(data) {
  if (!data || !Array.isArray(data.apps)) return null;
  const lat = Number(data.latitude),
    lon = Number(data.longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180)
    return null;
  const apps = data.apps.slice(0, 40).map((app, index) => {
    const name = String(app?.name || '').slice(0, 48);
    const url = fixUrl(app?.url);
    return {
      id: String(
        app?.id ||
          appSlug(
            name ||
              (() => {
                try {
                  return new URL(url).hostname;
                } catch {
                  return '';
                }
              })(),
            index,
          ),
      ).slice(0, 64),
      name,
      note: String(app?.note || '').slice(0, 80),
      url,
      iconDomain: String(app?.iconDomain || '')
        .replace(/^https?:\/\//i, '')
        .split('/')[0]
        .slice(0, 120),
      logo: safeImageUrl(app?.logo),
      color: /^#[0-9a-f]{6}$/i.test(app?.color) ? app.color : '#727b92',
    };
  });
  const ids = new Set(apps.map((app) => app.id));
  const defaultPins = CONFIG.pinnedIds.filter((id) => ids.has(id)).slice(0, SHELF_CAPACITY);
  const pinnedSource = Array.isArray(data.pinnedIds) ? data.pinnedIds : defaultPins;
  const pinnedIds = [...new Set(pinnedSource.map(String).filter((id) => ids.has(id)))].slice(
    0,
    SHELF_CAPACITY,
  );
  const knownProviders = new Set(PROVIDERS.map((provider) => provider.id));
  const providerSource = Array.isArray(data.enabledProviderIds)
    ? data.enabledProviderIds
    : CONFIG.enabledProviderIds;
  return {
    city: String(data.city || CONFIG.city).slice(0, 60),
    latitude: lat,
    longitude: lon,
    tmdbKey: String(data.tmdbKey || '')
      .trim()
      .slice(0, 180),
    tmdbRegion:
      String(data.tmdbRegion || 'HU')
        .toUpperCase()
        .replace(/[^A-Z]/g, '')
        .slice(0, 2) || 'HU',
    pinnedIds,
    enabledProviderIds: [
      ...new Set(providerSource.map(Number).filter((id) => knownProviders.has(id))),
    ],
    apps,
  };
}
function loadSettings() {
  try {
    return clean(JSON.parse(store.get(KEY)));
  } catch {
    return null;
  }
}
let settings = loadSettings() || clean(CONFIG);

// Keep Spotify available for older installations without touching existing user edits.
if (
  !settings.apps.some((app) => {
    try {
      return /(^|\.)spotify\.com$/i.test(new URL(app.url).hostname.replace(/^www\./i, ''));
    } catch {
      return false;
    }
  })
) {
  const spotify = CONFIG.apps.find((app) => app.id === 'spotify');
  if (spotify && settings.apps.length < 40) {
    settings.apps.push({ ...spotify });
    if (settings.pinnedIds.length < SHELF_CAPACITY) settings.pinnedIds.push(spotify.id);
  }
}
const share = () => globalThis.chrome?.storage?.local?.set({ apps: settings.apps });
const save = () => {
  store.set(KEY, JSON.stringify(settings));
  share();
};
save();

/* Shared helpers */
function make(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
function iconButton(label, title, handler, className = 'icon-button focusable') {
  const button = make('button', className, label);
  button.type = 'button';
  button.title = title;
  button.setAttribute('aria-label', title);
  button.addEventListener('click', handler);
  return button;
}
function hostFromUrl(url) {
  try {
    return new URL(url).hostname.replace(/^www\./i, '');
  } catch {
    return '';
  }
}
function currentPinnedApps() {
  const byId = new Map(settings.apps.map((app) => [app.id, app]));
  return settings.pinnedIds.map((id) => byId.get(id)).filter((app) => app?.url);
}

/* Clock and date */
function tick() {
  const now = new Date();
  const hour = now.getHours();
  $('#clock').textContent = now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  $('#date').textContent = now.toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'long',
  });
  document.title = `TV Home · ${now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`;
  $('.wordmark-caption').textContent =
    hour < 5 ? 'late night' : hour < 12 ? 'home' : hour < 18 ? 'home' : 'tonight';
}
tick();
setInterval(tick, 15000);

/* App shelf */
function renderAppShelf() {
  const shelf = $('#apps');
  shelf.textContent = '';
  const pinned = currentPinnedApps();
  pinned.forEach((app, index) => {
    const link = make('a', 'app-card focusable');
    link.href = app.url;
    link.title = app.name || hostFromUrl(app.url);
    link.style.setProperty('--card-color', app.color || '#737d94');
    link.style.setProperty('--card-index', index);
    link.append(createAppLogo(app));
    const title = make('strong', 'app-card-title', app.name || hostFromUrl(app.url));
    const note = make('small', 'app-card-note', app.note || hostFromUrl(app.url));
    const labels = make('span', 'app-card-labels');
    labels.append(title, note);
    link.append(labels);
    shelf.append(link);
  });
  const emptySlots = Math.max(2, SHELF_CAPACITY - pinned.length);
  for (let i = 0; i < emptySlots; i++) {
    const empty = make('button', 'app-card app-card-empty focusable');
    empty.type = 'button';
    empty.style.setProperty('--card-index', pinned.length + i);
    const plus = make('span', 'add-card-plus', '+');
    const title = make('strong', 'app-card-title', 'Add an app');
    const note = make('small', 'app-card-note', 'Make it yours');
    const labels = make('span', 'app-card-labels');
    labels.append(title, note);
    empty.append(plus, labels);
    empty.addEventListener('click', () => openSettings('home-settings'));
    shelf.append(empty);
  }
}

/* Cinejoy provider shelf */
function renderProviderShelf() {
  const shelf = $('#providers');
  shelf.textContent = '';
  const providers = PROVIDERS.filter((provider) =>
    settings.enabledProviderIds.includes(provider.id),
  );
  for (const [index, provider] of providers.entries()) {
    const card = make('a', 'provider-card focusable');
    card.href = `https://www.cinejoy.pk/provider/${provider.id}`;
    card.target = '_blank';
    card.rel = 'noopener noreferrer';
    card.style.setProperty('--provider-color', provider.color);
    card.style.setProperty('--card-index', index);
    card.append(makeLogoForProvider(provider));
    const name = make('strong', 'provider-name', provider.name);
    const hint = make('small', 'provider-hint', 'Browse on Cinejoy');
    const label = make('span', 'provider-label');
    label.append(name, hint);
    card.append(label);
    shelf.append(card);
  }
  if (!providers.length) {
    const empty = make(
      'div',
      'provider-empty',
      'No providers selected. Choose the ones you use in Settings.',
    );
    shelf.append(empty);
  }
}
function makeLogoForProvider(provider) {
  const logo = make('span', 'provider-logo');
  logo.style.setProperty('--logo-color', provider.color);
  const img = make('img');
  img.alt = '';
  img.loading = 'lazy';
  img.referrerPolicy = 'no-referrer';
  const fallback = make('span', 'logo-fallback', logoFallbackText(provider));
  fallback.hidden = true;
  logo.append(img, fallback);
  img.addEventListener(
    'load',
    () => {
      if (img.naturalWidth >= 8 && img.naturalHeight >= 8) fallback.hidden = true;
      else {
        img.hidden = true;
        fallback.hidden = false;
        logo.classList.add('is-fallback');
      }
    },
    { once: true },
  );
  img.addEventListener(
    'error',
    () => {
      img.hidden = true;
      fallback.hidden = false;
      logo.classList.add('is-fallback');
    },
    { once: true },
  );
  img.src = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(provider.domain)}&sz=128`;
  return logo;
}

/* TMDb movie and series discovery */
let movies = [];
let activeMovieIndex = 0;
let movieRequest = 0;
let movieRotation;
const TMDB_IMAGE = 'https://image.tmdb.org/t/p/';
let movieFreshAt = 0;
function tmdbImage(path, size = 'w1280') {
  return typeof path === 'string' && /^\/[a-z0-9]+\.(?:jpe?g|png|webp)$/i.test(path)
    ? `${TMDB_IMAGE}${size}${path}`
    : '';
}
function cleanMovie(item) {
  if (!item || !['movie', 'tv'].includes(item.media_type) || !/^\d+$/.test(String(item.id || '')))
    return null;
  const backdropPath = tmdbImage(item.backdrop_path) ? item.backdrop_path : '';
  const posterPath = tmdbImage(item.poster_path) ? item.poster_path : '';
  if (!backdropPath && !posterPath) return null;
  return {
    id: String(item.id),
    media_type: item.media_type,
    title: typeof item.title === 'string' ? item.title.slice(0, 300) : '',
    name: typeof item.name === 'string' ? item.name.slice(0, 300) : '',
    release_date: typeof item.release_date === 'string' ? item.release_date.slice(0, 10) : '',
    first_air_date: typeof item.first_air_date === 'string' ? item.first_air_date.slice(0, 10) : '',
    backdrop_path: backdropPath,
    poster_path: posterPath,
    vote_average: Number.isFinite(Number(item.vote_average)) ? Number(item.vote_average) : 0,
    overview: typeof item.overview === 'string' ? item.overview.slice(0, 2000) : '',
  };
}
function itemTitle(item) {
  return item?.title || item?.name || 'Untitled';
}
function itemYear(item) {
  const date = item?.release_date || item?.first_air_date || '';
  return date ? date.slice(0, 4) : '';
}
function itemType(item) {
  return item?.media_type === 'tv' ? 'SERIES' : 'MOVIE';
}
function tmdbDetailsUrl(item) {
  const type = item?.media_type === 'tv' ? 'tv' : 'movie';
  return `https://www.themoviedb.org/${type}/${encodeURIComponent(item.id)}`;
}
function renderHeroDots() {
  const dots = $('#hero-dots');
  dots.textContent = '';
  movies.slice(0, 8).forEach((_, index) => {
    const dot = make('span', index === activeMovieIndex ? 'hero-dot is-active' : 'hero-dot');
    dots.append(dot);
  });
}
function showFeatured(index) {
  if (!movies.length) return;
  activeMovieIndex = (index + movies.length) % movies.length;
  const item = movies[activeMovieIndex];
  const backdrop = $('#hero-backdrop');
  const image = tmdbImage(item.backdrop_path || item.poster_path, 'w1280');
  backdrop.classList.remove('is-ready');
  if (image) {
    backdrop.style.backgroundImage = `url("${image}")`;
    requestAnimationFrame(() => backdrop.classList.add('is-ready'));
  } else {
    backdrop.style.backgroundImage = '';
  }
  $('#hero-kicker').textContent = 'TRENDING ON TMDb';
  $('#hero-type').textContent = itemType(item);
  $('#hero-year').textContent = itemYear(item) || 'NEW & NOTEWORTHY';
  $('#hero-rating').textContent =
    Number(item.vote_average) > 0 ? `★ ${Number(item.vote_average).toFixed(1)}` : 'TRENDING';
  $('#hero-title').textContent = itemTitle(item);
  $('#hero-overview').textContent =
    item.overview || 'Discover more about this title and find out where it is available.';
  $('#hero-primary-label').textContent = 'View details';
  $('#hero-secondary-label').textContent = 'More like this';
  $('#hero-primary').dataset.href = tmdbDetailsUrl(item);
  $('#hero-primary').classList.remove('is-setup');
  $('#hero-attribution').textContent = 'MOVIE & SERIES DISCOVERY BY TMDb';
  renderHeroDots();
}
function setMovieEmptyState(message) {
  const shelf = $('#movie-cards');
  shelf.textContent = '';
  const empty = make('div', 'movie-empty');
  empty.append(make('span', 'empty-spark', '✦'));
  const copy = make('div', 'movie-empty-copy');
  copy.append(make('strong', '', 'Your next favourite is out there.'), make('small', '', message));
  const action = make('button', 'text-action focusable', 'Set up  ↗');
  action.type = 'button';
  action.addEventListener('click', () => openSettings('content-settings'));
  empty.append(copy, action);
  shelf.append(empty);
}
function renderMovieShelf() {
  const shelf = $('#movie-cards');
  shelf.textContent = '';
  if (!movies.length) {
    setMovieEmptyState(
      settings.tmdbKey
        ? 'No titles were returned. Check your API key and try again.'
        : 'Add a TMDb API key in Settings to load trending movies and series.',
    );
    return;
  }
  movies.slice(0, 14).forEach((item, index) => {
    const card = make('button', 'movie-card focusable');
    card.type = 'button';
    card.style.setProperty('--card-index', index);
    const img = make('img', 'movie-art');
    img.alt = '';
    img.loading = index < 5 ? 'eager' : 'lazy';
    img.referrerPolicy = 'no-referrer';
    const imagePath = item.poster_path || item.backdrop_path;
    if (imagePath) img.src = tmdbImage(imagePath, 'w342');
    img.addEventListener(
      'error',
      () => {
        img.remove();
        card.classList.add('without-art');
      },
      { once: true },
    );
    const overlay = make('span', 'movie-card-shade');
    const title = make('strong', 'movie-card-title', itemTitle(item));
    const meta = make(
      'small',
      'movie-card-meta',
      `${itemType(item)}${itemYear(item) ? ` · ${itemYear(item)}` : ''}`,
    );
    const text = make('span', 'movie-card-text');
    text.append(title, meta);
    card.append(img, overlay, text);
    card.addEventListener('click', () => {
      const idx = movies.indexOf(item);
      showFeatured(idx < 0 ? index : idx);
      $('#hero').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    shelf.append(card);
  });
}
function openFeaturedDetails() {
  const href = $('#hero-primary').dataset.href;
  if (href && /^https:\/\/www\.themoviedb\.org\//.test(href)) location.href = href;
  else openSettings('content-settings');
}
async function loadMovies(force = false) {
  if (!settings.tmdbKey) {
    movies = [];
    $('#movie-status').textContent = 'Waiting for your TMDb key';
    $('#hero-kicker').textContent = 'YOUR NEXT MOVIE NIGHT';
    $('#hero-type').textContent = 'DISCOVER';
    $('#hero-year').textContent = 'MOVIES & SERIES';
    $('#hero-rating').textContent = 'FRESH ARTWORK';
    $('#hero-title').textContent = 'Make room for movie night.';
    $('#hero-overview').textContent =
      'A more cinematic place to start your evening. Connect TMDb in Settings to bring in trending films and series, complete with artwork and details.';
    $('#hero-primary-label').textContent = 'Set up movie discovery';
    $('#hero-secondary-label').textContent = 'Explore';
    $('#hero-primary').dataset.href = '';
    $('#hero-primary').classList.add('is-setup');
    $('#hero-backdrop').style.backgroundImage = '';
    $('#hero-backdrop').classList.remove('is-ready');
    $('#hero-attribution').textContent = 'ARTWORK & DISCOVERY BY TMDb';
    renderHeroDots();
    renderMovieShelf();
    return;
  }
  const run = ++movieRequest;
  $('#movie-status').textContent = 'Finding something good…';
  $('#tmdb-status').textContent = 'Loading current titles…';
  try {
    const url = new URL('https://api.themoviedb.org/3/trending/all/week');
    url.searchParams.set('api_key', settings.tmdbKey);
    url.searchParams.set('language', 'en-US');
    const response = await fetch(url.href, { cache: force ? 'no-store' : 'default' });
    if (!response.ok) {
      const detail =
        response.status === 401
          ? 'TMDb rejected that API key. Check that it is a v3 API key.'
          : `TMDb returned ${response.status}.`;
      throw new Error(detail);
    }
    const payload = await response.json();
    if (run !== movieRequest) return;
    movies = (Array.isArray(payload.results) ? payload.results : [])
      .map(cleanMovie)
      .filter(Boolean);
    activeMovieIndex = 0;
    $('#movie-status').textContent = movies.length
      ? `${movies.length} trending titles · refreshed now`
      : 'No titles available';
    $('#tmdb-status').textContent = movies.length
      ? `Connected · ${movies.length} titles loaded.`
      : 'Connected, but no titles were returned.';
    if (movies.length) showFeatured(0);
    renderMovieShelf();
    movieFreshAt = Date.now();
    store.set('tv-tmdb-cache', JSON.stringify({ savedAt: movieFreshAt, movies }));
  } catch (error) {
    if (run !== movieRequest) return;
    $('#movie-status').textContent = 'Could not load titles';
    $('#tmdb-status').textContent = error.message || 'Connection failed. Check your network.';
    if (!movies.length)
      setMovieEmptyState(
        error.message || 'TMDb could not be reached. Check the API key and connection.',
      );
  }
}
function restoreMovieCache() {
  try {
    const cache = JSON.parse(store.get('tv-tmdb-cache'));
    if (
      Number.isFinite(cache.savedAt) &&
      cache.savedAt <= Date.now() &&
      Date.now() - cache.savedAt < 12 * 60 * 60 * 1000 &&
      Array.isArray(cache.movies) &&
      cache.movies.length
    ) {
      movies = cache.movies.map(cleanMovie).filter(Boolean);
      if (!movies.length) return;
      movieFreshAt = cache.savedAt;
      showFeatured(0);
      renderMovieShelf();
      $('#movie-status').textContent = 'Recently loaded titles';
    }
  } catch {}
}
restoreMovieCache();
loadMovies();
$('#hero-primary').addEventListener('click', openFeaturedDetails);
$('#hero-secondary').addEventListener('click', () =>
  $('#discover').scrollIntoView({ behavior: 'smooth', block: 'start' }),
);
$('#hero-refresh').addEventListener('click', () => loadMovies(true));
movieRotation = setInterval(() => {
  if (movies.length > 1 && document.visibilityState === 'visible' && $('#settings').hidden)
    showFeatured(activeMovieIndex + 1);
}, 18000);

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

/* Search and on-screen keyboard */
const searchInput = $('#q');
const osk = $('#osk');
let keyboardTarget = searchInput;
const keyboardRows = [
  [...'1234567890'],
  [...'qwertyuiop'],
  [...'asdfghjkl'],
  [...'zxcvbnm.-/:'],
  [...'áéíóöőúüű'],
  ['Space', 'Delete', 'Clear', 'Done', 'Search'],
];
const keyboardActions = {
  Space: () => writeToTarget(`${keyboardTarget.value} `),
  Delete: () => writeToTarget(keyboardTarget.value.slice(0, -1)),
  Clear: () => writeToTarget(''),
  Done: closeKeyboard,
};
function writeToTarget(value) {
  keyboardTarget.value = value;
  keyboardTarget.dispatchEvent(new Event('input', { bubbles: true }));
}
function performSearch() {
  const query = searchInput.value.trim();
  if (query) location.href = `https://www.google.com/search?q=${encodeURIComponent(query)}`;
}
for (const rowData of keyboardRows) {
  const row = make('div', 'osk-row');
  for (const key of rowData) {
    const keyButton = make('button', 'osk-key focusable', key === 'Space' ? 'Space' : key);
    keyButton.type = 'button';
    keyButton.addEventListener('click', () => {
      if (key === 'Search') performSearch();
      else if (keyboardActions[key]) keyboardActions[key]();
      else writeToTarget(keyboardTarget.value + key);
    });
    row.append(keyButton);
  }
  osk.append(row);
}
function openKeyboard(field) {
  keyboardTarget = field;
  osk.hidden = false;
  const searchButton = $$('.osk-key', osk).at(-1);
  if (searchButton) searchButton.hidden = field !== searchInput;
  $('.osk-key', osk)?.focus({ preventScroll: true });
}
function closeKeyboard() {
  osk.hidden = true;
  keyboardTarget?.focus({ preventScroll: true });
  keyboardTarget?.dispatchEvent(new Event('change', { bubbles: true }));
}
$('#search-form')?.addEventListener('submit', (event) => {
  event.preventDefault();
  performSearch();
});
searchInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    event.preventDefault();
    performSearch();
  }
});
document.addEventListener('click', (event) => {
  if (event.detail && event.target.matches('input.focusable, textarea.focusable') && osk.hidden)
    openKeyboard(event.target);
});

/* Settings shell and tabs */
const settingsOverlay = $('#settings');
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
  settings = clean(settings) || clean(CONFIG);
  save();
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
    openSettings(button.dataset.openSettings === 'content' ? 'content-settings' : 'home-settings'),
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
  save();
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
  save();
  renderAppShelf();
  renderPinnedManager();
}
function renderPinnedManager() {
  const target = $('#pinned-manager');
  target.textContent = '';
  const pinned = currentPinnedApps();
  $('#pinned-count').textContent = `${pinned.length} / ${SHELF_CAPACITY}`;
  if (!pinned.length) {
    target.append(make('p', 'manager-empty', 'No apps pinned yet. Add one from the Apps section.'));
    return;
  }
  pinned.forEach((app, index) => {
    const row = make('div', 'pinned-item');
    row.append(createAppLogo(app));
    const name = make('strong', '', app.name || hostFromUrl(app.url));
    const note = make('small', '', app.note || hostFromUrl(app.url));
    const description = make('span', 'pinned-item-copy');
    description.append(name, note);
    row.append(description);
    row.append(
      iconButton('↑', 'Move app left', () => movePinned(app.id, -1), 'mini-button focusable'),
    );
    row.append(
      iconButton('↓', 'Move app right', () => movePinned(app.id, 1), 'mini-button focusable'),
    );
    row.append(
      iconButton(
        '−',
        'Remove from home shelf',
        () => setPinned(app.id, false),
        'mini-button focusable',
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
    const head = make('div', 'app-editor-head');
    const pinLabel = make('label', 'pin-control');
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
    const order = make('span', 'editor-order');
    order.append(
      iconButton('↑', 'Move app earlier', () => reorderApp(index, -1), 'mini-button focusable'),
      iconButton('↓', 'Move app later', () => reorderApp(index, 1), 'mini-button focusable'),
    );
    head.append(
      order,
      iconButton('✕', 'Remove app', () => removeApp(app.id), 'mini-button remove-button focusable'),
    );
    const fields = make('div', 'app-editor-fields');
    const nameInput = make('input', 'field focusable');
    nameInput.type = 'text';
    nameInput.maxLength = 48;
    nameInput.placeholder = 'App name';
    nameInput.value = app.name;
    nameInput.setAttribute('aria-label', 'App name');
    nameInput.addEventListener('input', () => {
      app.name = nameInput.value;
      save();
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
      save();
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
      save();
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
      save();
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
      save();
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
  save();
  renderAppManager();
  renderAppShelf();
  renderPinnedManager();
}
function removeApp(id) {
  const app = settings.apps.find((entry) => entry.id === id);
  settings.apps = settings.apps.filter((entry) => entry.id !== id);
  settings.pinnedIds = settings.pinnedIds.filter((entry) => entry !== id);
  save();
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
  save();
  renderAppManager();
  const last = $('#app-manager').lastElementChild;
  $('input', last)?.focus();
});

/* Provider manager */
function renderProviderManager() {
  const target = $('#provider-manager');
  target.textContent = '';
  for (const provider of PROVIDERS) {
    const label = make('label', 'provider-setting-row');
    label.append(makeLogoForProvider(provider));
    const names = make('span', 'provider-setting-copy');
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
      save();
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
function renderSettings() {
  $('#tmdb-key').value = settings.tmdbKey;
  $('#current-city').textContent = `Current location: ${settings.city}`;
  $('#status').textContent = '';
  $('#tmdb-status').textContent = settings.tmdbKey
    ? 'API key saved locally. Save & load titles to check it.'
    : 'No API key configured.';
  renderSettingsManagers();
}
function setStatus(message) {
  $('#status').textContent = message;
}

/* TMDb settings */
$('#save-tmdb').addEventListener('click', () => {
  settings.tmdbKey = $('#tmdb-key').value.trim();
  save();
  loadMovies(true);
});
$('#clear-tmdb').addEventListener('click', () => {
  settings.tmdbKey = '';
  $('#tmdb-key').value = '';
  save();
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
        save();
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
    { format: 'tvhome', version: 2, settings: clean(settings) },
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
    if (payload.format !== 'tvhome' || ![1, 2].includes(payload.version)) throw new Error('format');
    const next = clean(payload.settings);
    if (!next) throw new Error('settings');
    settings = next;
    save();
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
  settings = clean(CONFIG);
  save();
  renderSettings();
  renderAppShelf();
  renderProviderShelf();
  loadWeather();
  loadMovies();
  setStatus('Defaults restored.');
});

/* TV-remote navigation: choose the nearest focusable item in the requested direction. */
function activeScope() {
  if (!osk.hidden) return osk;
  if (!settingsOverlay.hidden) return $('.settings-window');
  return document;
}
function moveFocus(direction) {
  const scope = activeScope();
  const items = $$(`${scope === document ? '' : ''}.focusable`, scope).filter(
    (node) => !node.hidden && node.getClientRects().length,
  );
  const current = document.activeElement;
  if (!items.length) return;
  if (!items.includes(current)) return items[0].focus();
  const from = current.getBoundingClientRect();
  const horizontal = direction === 'left' || direction === 'right';
  let best = null,
    scoreBest = Infinity;
  for (const item of items) {
    if (item === current) continue;
    const to = item.getBoundingClientRect();
    const dx = to.left + to.width / 2 - (from.left + from.width / 2);
    const dy = to.top + to.height / 2 - (from.top + from.height / 2);
    const forward = { left: -dx, right: dx, up: -dy, down: dy }[direction];
    if (forward < 8) continue;
    const cross = horizontal ? Math.abs(dy) : Math.abs(dx);
    const score = forward + cross * (horizontal ? 2.2 : 1.4);
    if (score < scoreBest) {
      scoreBest = score;
      best = item;
    }
  }
  if (!best && !settingsOverlay.hidden && (direction === 'up' || direction === 'down')) {
    const tabs = $$('.settings-tab');
    if (current.classList.contains('settings-tab')) {
      const index = tabs.indexOf(current);
      best = tabs[Math.max(0, Math.min(tabs.length - 1, index + (direction === 'down' ? 1 : -1)))];
    }
  }
  best?.focus({ preventScroll: true });
  best?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
document.addEventListener('keydown', (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  const active = document.activeElement;
  const typing = active.matches('input:not([type=checkbox]):not([type=file]), textarea');
  const direction = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' }[
    event.key
  ];
  if (direction) {
    if (typing && osk.hidden && (direction === 'left' || direction === 'right') && active.value)
      return;
    event.preventDefault();
    moveFocus(direction);
    return;
  }
  if (event.key === 'Enter' && typing) {
    event.preventDefault();
    if (active === searchInput) return active.value.trim() ? performSearch() : openKeyboard(active);
    if (active.id === 'city') return findCity();
    if (active.id === 'tmdb-key') return openKeyboard(active);
    return openKeyboard(active);
  }
  if (
    ['Escape', 'BrowserBack', 'GoBack'].includes(event.key) ||
    (event.key === 'Backspace' && !typing)
  ) {
    if (!osk.hidden) {
      event.preventDefault();
      closeKeyboard();
      return;
    }
    if (!settingsOverlay.hidden) {
      event.preventDefault();
      closeSettings();
      return;
    }
  }
  if (!osk.hidden) {
    if (event.key.length === 1 && event.key !== ' ') {
      event.preventDefault();
      writeToTarget(keyboardTarget.value + event.key);
    }
    return;
  }
  if (!settingsOverlay.hidden || typing) return;
  if (event.key === '/') {
    event.preventDefault();
    openSettings('home-settings');
    return;
  }
  if (/^[1-9]$/.test(event.key))
    currentPinnedApps()[Number(event.key) - 1]?.url &&
      (location.href = currentPinnedApps()[Number(event.key) - 1].url);
});
document.addEventListener('mouseover', (event) => {
  const target = event.target.closest('.focusable');
  if (target && !target.matches('input')) target.focus({ preventScroll: true });
});
document.addEventListener('mousedown', (event) => {
  if (!event.target.closest('input, button, a, textarea')) event.preventDefault();
});

/* Navigation state on scroll */
const sections = ['home', 'discover', 'providers-section'];
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (!visible || !settingsOverlay.hidden) return;
      const key = visible.target.id;
      $$('.main-nav .nav-item').forEach((item) =>
        item.classList.toggle('is-active', item.dataset.target === key),
      );
    },
    { threshold: [0.25, 0.5, 0.75] },
  );
  sections.forEach((id) => {
    const element = document.getElementById(id);
    if (element) observer.observe(element);
  });
}

/* Restore a predictable home state after returning from an app. */
window.addEventListener('pageshow', () => {
  osk.hidden = true;
  settingsOverlay.hidden = true;
  settings = loadSettings() || settings;
  renderAppShelf();
  renderProviderShelf();
  tick();
  loadWeather();
  if (settings.tmdbKey && Date.now() - movieFreshAt >= 12 * 60 * 60 * 1000) loadMovies();
});

renderAppShelf();
renderProviderShelf();
