import { make } from '../core/dom.js';

export function logoFallbackText(item) {
  const name = String(item?.name || 'App').trim();
  const words = name.split(/\s+/).filter(Boolean);
  return (
    words.length > 1
      ? words
          .slice(0, 2)
          .map((word) => word[0])
          .join('')
      : name.slice(0, 2)
  ).toUpperCase();
}

export function createAppLogo(item, className = 'app-logo') {
  const logo = make('span', `${className} grid shrink-0 place-items-center overflow-hidden`);
  logo.setAttribute('aria-hidden', 'true');
  if (item?.color) logo.style.setProperty('--logo-color', item.color);

  const image = make('img');
  image.alt = '';
  image.loading = 'lazy';
  image.decoding = 'async';
  image.referrerPolicy = 'no-referrer';

  const fallback = make(
    'span',
    'logo-fallback grid h-full w-full place-items-center',
    logoFallbackText(item),
  );
  logo.append(image, fallback);

  const host = String(
    item?.iconDomain ||
      (() => {
        try {
          return new URL(item?.url || '').hostname.replace(/^www\./i, '');
        } catch {
          return '';
        }
      })(),
  ).replace(/^www\./i, '');
  const source =
    String(item?.logo || '').trim() ||
    (host ? `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=128` : '');
  const showFallback = () => {
    image.hidden = true;
    fallback.hidden = false;
    logo.classList.add('is-fallback');
  };

  image.addEventListener('error', showFallback, { once: true });
  image.addEventListener(
    'load',
    () => {
      if (image.naturalWidth < 8 || image.naturalHeight < 8) showFallback();
      else fallback.hidden = true;
    },
    { once: true },
  );
  image.hidden = !source;
  fallback.hidden = !!source;
  if (source) image.src = source;
  else showFallback();
  return logo;
}
