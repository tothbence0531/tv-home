import { $ } from '../core/dom.js';
import { currentPinnedApps, settings, SHELF_CAPACITY } from '../core/settings-store.js';
import { PROVIDERS } from '../data/defaults.js';
import { createAppCard, createEmptyAppCard } from '../components/app-card.js';
import { appendPinnedApps } from '../components/pinned-bar.js';
import { createProviderCard } from '../components/provider-card.js';

export function initializeShelves(openSettings) {
  /* Clock */
  function tick() {
    const now = new Date();
    $('#clock').textContent = now.toLocaleTimeString('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
    });
    document.title = `TV Home · ${now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`;
  }
  tick();
  setInterval(tick, 15000);
  window.addEventListener('pageshow', tick);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') tick();
  });
  window.addEventListener('focus', tick);

  /* App shelf */
  function renderAppShelf() {
    const shelf = $('#apps');
    shelf.textContent = '';
    const pinned = currentPinnedApps();
    const drawerPeek = $('.drawer-peek');
    if (drawerPeek) {
      drawerPeek.textContent = '';
      settings.apps
        .filter((app) => app.url)
        .slice(0, 6)
        .forEach((app) => {
          const card = document.createElement('span');
          card.className = 'drawer-peek-card';
          card.setAttribute('aria-hidden', 'true');
          if (app.artwork) card.style.setProperty('--peek-artwork', `url("${app.artwork}")`);
          card.style.setProperty('--card-color', app.color || '#737d94');
          drawerPeek.append(card);
        });
    }
    appendPinnedApps(shelf, pinned, {
      capacity: SHELF_CAPACITY,
      createItem: createAppCard,
      createPlaceholder: (index) => createEmptyAppCard(index, () => openSettings('home-settings')),
    });
    const menu = $('#menu-apps');
    if (menu) {
      menu.textContent = '';
      settings.apps
        .filter((app) => app.url)
        .forEach((app, index) => {
          const card = createAppCard(app, index);
          card.classList.add('menu-app-card');
          menu.append(card);
        });
      appendDrawerProviders();
    }
  }

  /* Cinejoy provider shelf */
  function renderProviderShelf() {
    const shelf = $('#providers');
    shelf.textContent = '';
    appendDrawerProviders();
  }
  function appendDrawerProviders() {
    const menu = $('#menu-apps');
    if (!menu) return;
    menu.querySelectorAll('.drawer-provider-card').forEach((card) => card.remove());
    const providers = PROVIDERS.filter((provider) =>
      settings.enabledProviderIds.includes(provider.id),
    ).map((provider) => ({ ...provider, artwork: settings.providerArtwork?.[provider.id] || '' }));
    for (const [index, provider] of providers.entries()) {
      const card = createProviderCard(provider, index);
      card.classList.add('drawer-provider-card');
      menu.append(card);
    }
  }

  return { tick, renderAppShelf, renderProviderShelf };
}
