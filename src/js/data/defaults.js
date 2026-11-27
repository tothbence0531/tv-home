// TV Home — built-in catalogue. Settings can override app names, URLs and logo URLs.
let TMDB_API_KEY = '';
try {
  ({ TMDB_API_KEY } = await import('./local-config.js'));
} catch {}

export const CONFIG = {
  city: 'Szeged',
  latitude: 46.253,
  longitude: 20.1414,
  tmdbKey: TMDB_API_KEY,
  tmdbRegion: 'HU',
  pinnedIds: ['youtube', 'twitch', 'onianime', 'cinejoy', 'spotify'],
  enabledProviderIds: [8, 9, 337, 350, 2, 15, 1899, 531, 387, 283, 43, 526, 34, 188, 192, 73, 300],
  apps: [
    {
      id: 'youtube',
      name: 'YouTube',
      note: 'Videos',
      url: 'https://www.youtube.com/',
      iconDomain: 'youtube.com',
      color: '#ff0033',
    },
    {
      id: 'twitch',
      name: 'Twitch',
      note: 'Live streams',
      url: 'https://www.twitch.tv/',
      iconDomain: 'twitch.tv',
      color: '#9146ff',
    },
    {
      id: 'onianime',
      name: 'OniAnime',
      note: 'Anime',
      url: 'https://onianime.hu/',
      iconDomain: 'onianime.hu',
      color: '#ffab5e',
    },
    {
      id: 'cinejoy',
      name: 'Cinejoy',
      note: 'Movies & series',
      url: 'https://cinejoy.pk/',
      iconDomain: 'cinejoy.pk',
      color: '#4cc9f0',
    },
    {
      id: 'fmhy',
      name: 'FMHY',
      note: 'Directory',
      url: 'https://fmhy.net/',
      iconDomain: 'fmhy.net',
      color: '#5ee6a8',
    },
    {
      id: 'spotify',
      name: 'Spotify',
      note: 'Music & podcasts',
      url: 'https://open.spotify.com/',
      iconDomain: 'spotify.com',
      color: '#1ed760',
    },
  ],
};

// Provider IDs are TMDb watch-provider identifiers, used in Cinejoy's /provider/{id} links.
// IDs can change when services split or rebrand; the destination remains an ordinary web link.
export const PROVIDERS = [
  { id: 8, name: 'Netflix', domain: 'netflix.com', color: '#e50914' },
  { id: 9, name: 'Amazon Prime Video', domain: 'primevideo.com', color: '#1597d5' },
  { id: 337, name: 'Disney Plus', domain: 'disneyplus.com', color: '#153c8a' },
  { id: 350, name: 'Apple TV+', domain: 'tv.apple.com', color: '#85858a' },
  { id: 2, name: 'Apple TV', domain: 'apple.com', color: '#85858a' },
  { id: 15, name: 'Hulu', domain: 'hulu.com', color: '#1ce783' },
  { id: 1899, name: 'HBO Max', domain: 'max.com', color: '#6e50ef' },
  { id: 531, name: 'Paramount Plus', domain: 'paramountplus.com', color: '#1768d4' },
  { id: 387, name: 'Peacock Premium', domain: 'peacocktv.com', color: '#181818' },
  { id: 283, name: 'Crunchyroll', domain: 'crunchyroll.com', color: '#f47521' },
  { id: 43, name: 'Starz', domain: 'starz.com', color: '#171717' },
  { id: 526, name: 'AMC+', domain: 'amcplus.com', color: '#343434' },
  { id: 34, name: 'MGM Plus', domain: 'mgmplus.com', color: '#8d774d' },
  { id: 188, name: 'YouTube Premium', domain: 'youtube.com', color: '#ed1d24' },
  { id: 192, name: 'YouTube', domain: 'youtube.com', color: '#ed1d24' },
  { id: 73, name: 'Tubi TV', domain: 'tubitv.com', color: '#6b24d6' },
  { id: 300, name: 'Pluto TV', domain: 'pluto.tv', color: '#5b43cf' },
];
