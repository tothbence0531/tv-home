import { CONFIG, PROVIDERS } from '../data/defaults.js';
import { resolvePinnedApps, SHELF_CAPACITY } from './pinned-apps.js';

export const STORAGE_KEY = 'tv-settings';
export { SHELF_CAPACITY };

const storage = {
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

export function fixUrl(value) {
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

export function safeImageUrl(value) {
  const text = String(value || '').trim();
  if (!text) return '';
  try {
    const url = new URL(text);
    return url.protocol === 'https:' ? url.href : '';
  } catch {
    return '';
  }
}

export function safeAppArtwork(value) {
  const path = String(value || '').trim();
  if (path.length <= 550000 && /^data:image\/webp;base64,[A-Za-z0-9+/]+={0,2}$/i.test(path))
    return path;
  return /^src\/assets\/apps\/[A-Za-z0-9._/-]+\.(?:png|jpe?g|webp|avif)$/i.test(path) &&
    !path.split('/').includes('..')
    ? path
    : '';
}

export function safeProviderArtwork(value) {
  const artwork = String(value || '').trim();
  if (artwork.length <= 550000 && /^data:image\/webp;base64,[A-Za-z0-9+/]+={0,2}$/i.test(artwork))
    return artwork;
  return /^src\/assets\/providers\/[A-Za-z0-9._/-]+\.(?:png|jpe?g|webp|avif)$/i.test(artwork) &&
    !artwork.split('/').includes('..')
    ? artwork
    : '';
}

export function safeBackgroundImage(value) {
  const image = String(value || '').trim();
  return image.length <= 550000 && /^data:image\/webp;base64,[A-Za-z0-9+/]+={0,2}$/i.test(image)
    ? image
    : '';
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

export function cleanSettings(data) {
  if (!data || !Array.isArray(data.apps)) return null;
  const latitude = Number(data.latitude);
  const longitude = Number(data.longitude);
  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    Math.abs(latitude) > 90 ||
    Math.abs(longitude) > 180
  )
    return null;

  const apps = data.apps.slice(0, 40).map((app, index) => {
    const name = String(app?.name || '').slice(0, 48);
    const url = fixUrl(app?.url);
    let fallbackId = '';
    try {
      fallbackId = new URL(url).hostname;
    } catch {}
    return {
      id: String(app?.id || appSlug(name || fallbackId, index)).slice(0, 64),
      name,
      note: String(app?.note || '').slice(0, 80),
      url,
      iconDomain: String(app?.iconDomain || '')
        .replace(/^https?:\/\//i, '')
        .split('/')[0]
        .slice(0, 120),
      logo: safeImageUrl(app?.logo),
      artwork: safeAppArtwork(app?.artwork),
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
  const providerArtwork = {};
  for (const provider of PROVIDERS) {
    const artwork = safeProviderArtwork(data.providerArtwork?.[provider.id]);
    if (artwork) providerArtwork[provider.id] = artwork;
  }

  return {
    returnHomeKey: /^[A-Za-z][A-Za-z0-9]{0,39}$/.test(data.returnHomeKey)
      ? data.returnHomeKey
      : 'Escape',
    city: String(data.city || CONFIG.city).slice(0, 60),
    latitude,
    longitude,
    tmdbRegion:
      String(data.tmdbRegion || 'HU')
        .toUpperCase()
        .replace(/[^A-Z]/g, '')
        .slice(0, 2) || 'HU',
    pinnedIds,
    enabledProviderIds: [
      ...new Set(providerSource.map(Number).filter((id) => knownProviders.has(id))),
    ],
    providerArtwork,
    showTrending: data.showTrending !== false,
    backgroundImage: safeBackgroundImage(data.backgroundImage),
    apps,
  };
}

export function loadSettings() {
  try {
    return cleanSettings(JSON.parse(storage.get(STORAGE_KEY)));
  } catch {
    return null;
  }
}

export let settings = loadSettings() || cleanSettings(CONFIG);
settings.tmdbKey = CONFIG.tmdbKey;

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

export function setSettings(next) {
  settings = { ...next, tmdbKey: CONFIG.tmdbKey };
}

export function saveSettings() {
  const persistedSettings = { ...settings };
  delete persistedSettings.tmdbKey;
  storage.set(STORAGE_KEY, JSON.stringify(persistedSettings));
  globalThis.chrome?.storage?.local?.set({
    apps: settings.apps,
    pinnedIds: settings.pinnedIds,
    returnHomeKey: settings.returnHomeKey,
  });
}

saveSettings();

export function getCachedValue(key) {
  return storage.get(key);
}

export function setCachedValue(key, value) {
  storage.set(key, value);
}

export function currentPinnedApps() {
  return resolvePinnedApps(settings.apps, settings.pinnedIds, SHELF_CAPACITY);
}
