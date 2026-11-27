import { make, hostFromUrl } from '../core/dom.js';
import { createAppLogo } from './app-logo.js';

export function createAppCard(app, index) {
  const link = make(
    'a',
    'app-card focusable group relative flex shrink-0 flex-col justify-between overflow-hidden',
  );
  link.href = app.url;
  link.title = app.name || hostFromUrl(app.url);
  link.style.setProperty('--card-color', app.color || '#737d94');
  link.style.setProperty('--card-index', index);
  if (app.artwork) {
    link.classList.add('has-artwork');
    link.setAttribute('aria-label', app.name || hostFromUrl(app.url));
    link.style.setProperty('--app-artwork', `url("${app.artwork}")`);
  }
  if (!app.artwork) {
    link.append(createAppLogo(app));
    const title = make('strong', 'app-card-title', app.name || hostFromUrl(app.url));
    const note = make('small', 'app-card-note', app.note || hostFromUrl(app.url));
    const labels = make('span', 'app-card-labels flex flex-col gap-[3px]');
    labels.append(title, note);
    link.append(labels);
  }
  return link;
}

export function createEmptyAppCard(index, onClick) {
  const button = make(
    'button',
    'app-card app-card-empty focusable group relative flex shrink-0 flex-col justify-between overflow-hidden',
  );
  button.type = 'button';
  button.setAttribute('aria-label', 'Add an app');
  button.style.setProperty('--card-index', index);
  const labels = make('span', 'app-card-labels flex flex-col gap-[3px]');
  labels.append(
    make('strong', 'app-card-title', 'Add an app'),
    make('small', 'app-card-note', 'Make it yours'),
  );
  button.append(make('span', 'add-card-plus', '+'), labels);
  button.addEventListener('click', onClick);
  return button;
}
