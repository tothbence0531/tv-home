import { make } from '../core/dom.js';
import { logoFallbackText } from './app-logo.js';

export function createProviderLogo(provider) {
  const logo = make('span', 'provider-logo');
  logo.style.setProperty('--logo-color', provider.color);
  const image = make('img');
  image.alt = '';
  image.loading = 'lazy';
  image.referrerPolicy = 'no-referrer';
  const fallback = make(
    'span',
    'logo-fallback grid place-items-center',
    logoFallbackText(provider),
  );
  fallback.hidden = true;
  logo.append(image, fallback);

  const showFallback = () => {
    image.hidden = true;
    fallback.hidden = false;
    logo.classList.add('is-fallback');
  };
  image.addEventListener(
    'load',
    () => {
      if (image.naturalWidth >= 8 && image.naturalHeight >= 8) fallback.hidden = true;
      else showFallback();
    },
    { once: true },
  );
  image.addEventListener('error', showFallback, { once: true });
  image.src = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(provider.domain)}&sz=128`;
  return logo;
}

export function createProviderCard(provider, index) {
  const card = make('a', 'provider-card focusable flex gap-2.5');
  card.href = `https://www.cinejoy.pk/provider/${provider.id}`;
  card.target = '_blank';
  card.rel = 'noopener noreferrer';
  card.style.setProperty('--provider-color', provider.color);
  card.style.setProperty('--card-index', index);
  if (provider.artwork) {
    card.classList.add('has-artwork');
    card.setAttribute('aria-label', provider.name);
    card.style.setProperty('--provider-artwork', `url("${provider.artwork}")`);
  }
  if (!provider.artwork) {
    card.append(createProviderLogo(provider));
    const label = make('span', 'provider-label');
    label.append(
      make('strong', 'provider-name', provider.name),
      make('small', 'provider-hint', 'Browse on Cinejoy'),
    );
    card.append(label);
  }
  return card;
}
