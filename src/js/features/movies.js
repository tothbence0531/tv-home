import { $, make } from '../core/dom.js';
import { CONFIG } from '../data/defaults.js';
import { getCachedValue, setCachedValue, settings } from '../core/settings-store.js';
import { createMovieCard } from '../components/movie-card.js';

export function initializeMovies(openSettings) {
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
      first_air_date:
        typeof item.first_air_date === 'string' ? item.first_air_date.slice(0, 10) : '',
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
    copy.append(
      make('strong', '', 'Your next favourite is out there.'),
      make('small', '', message),
    );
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
          : 'Set TMDB_API_KEY in .env and run npm run build:env to load trending movies and series.',
      );
      return;
    }
    movies.slice(0, 14).forEach((item, index) => {
      shelf.append(
        createMovieCard({
          index,
          imageUrl: tmdbImage(item.backdrop_path || item.poster_path, 'w780'),
          title: itemTitle(item),
          metadata: `${itemType(item)}${itemYear(item) ? ` · ${itemYear(item)}` : ''}`,
          onSelect: () => {
            location.href = tmdbDetailsUrl(item);
          },
        }),
      );
    });
  }
  function openFeaturedDetails() {
    if (!settings.showTrending) {
      $('#menu-apps').focus({ preventScroll: true });
      return;
    }
    const href = $('#hero-primary').dataset.href;
    if (href && /^https:\/\/www\.themoviedb\.org\//.test(href)) location.href = href;
    else openSettings('content-settings');
  }
  async function loadMovies(force = false) {
    $('#discover').hidden = !settings.showTrending;
    if (!settings.showTrending) {
      movieRequest++;
      movies = [];
      $('#movie-status').textContent = 'Trending is turned off in Settings.';
      $('#hero-kicker').textContent = 'YOUR NEXT MOVIE NIGHT';
      $('#hero-type').textContent = 'YOUR HOME';
      $('#hero-year').textContent = 'READY WHEN YOU ARE';
      $('#hero-rating').textContent = '';
      $('#hero-title').textContent = 'Make yourself at home.';
      $('#hero-overview').textContent = 'Your apps and services are ready whenever you are.';
      $('#hero-primary-label').textContent = 'Browse apps';
      $('#hero-secondary-label').textContent = 'Open settings';
      $('#hero-primary').dataset.href = '';
      $('#hero-primary').classList.add('is-setup');
      $('#hero-backdrop').style.backgroundImage = '';
      $('#hero-backdrop').classList.remove('is-ready');
      $('#hero-attribution').textContent = '';
      renderHeroDots();
      return;
    }
    if (!settings.tmdbKey) {
      movies = [];
      $('#movie-status').textContent = 'TMDb key not configured';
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
      url.searchParams.set('api_key', CONFIG.tmdbKey);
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
      $('#movie-status').textContent = movies.length ? '' : 'No titles available';
      $('#tmdb-status').textContent = movies.length
        ? `Connected · ${movies.length} titles loaded.`
        : 'Connected, but no titles were returned.';
      if (movies.length) showFeatured(0);
      renderMovieShelf();
      movieFreshAt = Date.now();
      setCachedValue('tv-tmdb-cache', JSON.stringify({ savedAt: movieFreshAt, movies }));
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
      const cache = JSON.parse(getCachedValue('tv-tmdb-cache'));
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
        $('#movie-status').textContent = '';
      }
    } catch {}
  }
  restoreMovieCache();
  loadMovies();
  $('#hero-primary').addEventListener('click', openFeaturedDetails);
  $('#hero-secondary').addEventListener('click', () =>
    settings.showTrending
      ? $('#discover').scrollIntoView({ behavior: 'smooth', block: 'start' })
      : openSettings('home-settings'),
  );
  $('#hero-refresh').addEventListener('click', () => loadMovies(true));
  movieRotation = setInterval(() => {
    if (movies.length > 1 && document.visibilityState === 'visible' && $('#settings').hidden)
      showFeatured(activeMovieIndex + 1);
  }, 18000);

  return { loadMovies, isMovieStale: () => Date.now() - movieFreshAt >= 12 * 60 * 60 * 1000 };
}
