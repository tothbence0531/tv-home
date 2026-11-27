import { make } from '../core/dom.js';

export function createMovieCard({ index, imageUrl, title, metadata, onSelect }) {
  const card = make(
    'button',
    'movie-card focusable group relative flex shrink-0 flex-col justify-end overflow-hidden text-left',
  );
  card.type = 'button';
  card.style.setProperty('--card-index', index);

  const image = make('img', 'movie-art');
  image.alt = '';
  image.loading = index < 5 ? 'eager' : 'lazy';
  image.referrerPolicy = 'no-referrer';
  if (imageUrl) image.src = imageUrl;
  image.addEventListener(
    'error',
    () => {
      image.remove();
      card.classList.add('without-art');
    },
    { once: true },
  );

  const text = make('span', 'movie-card-text flex flex-col gap-1');
  text.append(
    make('strong', 'movie-card-title', title),
    make('small', 'movie-card-meta', metadata),
  );
  card.append(image, make('span', 'movie-card-shade'), text);
  card.addEventListener('click', onSelect);
  return card;
}
