import { $, make } from '../core/dom.js';
import { currentPinnedApps, settings, SHELF_CAPACITY } from '../core/settings-store.js';
import { PROVIDERS } from '../data/defaults.js';
import { createAppCard, createEmptyAppCard } from '../components/app-card.js';
import { createProviderCard } from '../components/provider-card.js';

export function initializeShelves(openSettings) {
  /* Clock and date */
  function tick() {
    const now = new Date();
    const hour = now.getHours();
    $('#clock').textContent = now.toLocaleTimeString('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
    });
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
      shelf.append(createAppCard(app, index));
    });
    const emptySlots = Math.max(2, SHELF_CAPACITY - pinned.length);
    for (let i = 0; i < emptySlots; i++) {
      shelf.append(createEmptyAppCard(pinned.length + i, () => openSettings('home-settings')));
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
      shelf.append(createProviderCard(provider, index));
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

  return { tick, renderAppShelf, renderProviderShelf };
}
