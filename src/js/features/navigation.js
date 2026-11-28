import { $, $$ } from '../core/dom.js';
import { currentPinnedApps, loadSettings, setSettings, settings } from '../core/settings-store.js';

export function initializeNavigation({
  openSettings,
  closeSettings,
  openKeyboard,
  closeKeyboard,
  performSearch,
  writeToTarget,
  getKeyboardValue,
  searchInput,
  findCity,
  tick,
  renderAppShelf,
  renderProviderShelf,
  loadWeather,
  loadMovies,
  isMovieStale,
}) {
  const osk = $('#osk');
  const settingsOverlay = $('#settings');
  const track = $('#home');
  const firstScreen = $('#recommendations-screen');
  const secondScreen = $('#menu-screen');
  let lastHomeFocus = null;
  const firstPinned = () => $('#apps .focusable');
  const firstMenuApp = () => $('#menu-apps .menu-app-card');
  const focusFirstMenuApp = () =>
    requestAnimationFrame(() => firstMenuApp()?.focus({ preventScroll: true }));
  secondScreen.addEventListener('transitionend', (event) => {
    if (
      event.propertyName === 'transform' &&
      track.classList.contains('is-menu-open') &&
      !secondScreen.contains(document.activeElement)
    ) {
      firstMenuApp()?.focus({ preventScroll: true });
    }
  });
  function showMenu() {
    track.classList.add('is-menu-open');
    focusFirstMenuApp();
  }
  function showRecommendations() {
    track.classList.remove('is-menu-open');
    requestAnimationFrame(() =>
      (lastHomeFocus?.isConnected
        ? lastHomeFocus
        : firstPinned())?.focus({ preventScroll: true }),
    );
  }
  document.querySelector('[data-open-menu]')?.addEventListener('click', showMenu);
  /* TV-remote navigation: choose the nearest focusable item in the requested direction. */
  function activeScope() {
    if (!osk.hidden) return osk;
    if (!settingsOverlay.hidden) return $('.settings-window');
    return document;
  }
  function moveFocus(direction) {
    const scope = activeScope();
    const page = track.classList.contains('is-menu-open') ? secondScreen : firstScreen;
    const items = $$('.focusable', scope).filter(
      (node) =>
        !node.hidden &&
        node.getClientRects().length &&
        (scope !== document || page.contains(node) || node === $('#open-settings')),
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
        best =
          tabs[Math.max(0, Math.min(tabs.length - 1, index + (direction === 'down' ? 1 : -1)))];
      }
    }
    if (!best) return false;
    best.focus({ preventScroll: true });
    best?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    if (firstScreen.contains(best)) lastHomeFocus = best;
    return true;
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
      if (
        scopeScreenContains(firstScreen, active) &&
        direction === 'down' &&
        $('#apps-section').contains(active)
      ) {
        lastHomeFocus = active;
        showMenu();
      } else if (
        scopeScreenContains(firstScreen, active) &&
        direction === 'up' &&
        $('#apps-section').contains(active)
      ) {
        moveFocus(direction);
      } else if (
        scopeScreenContains(firstScreen, active) &&
        direction === 'up' &&
        $('#discover').contains(active)
      ) {
        $('#open-settings').focus({ preventScroll: true });
      } else if (
        scopeScreenContains(firstScreen, active) &&
        direction === 'down' &&
        active === $('#open-settings')
      ) {
        firstScreen.querySelector('#movie-cards .focusable')?.focus({ preventScroll: true });
      } else if (scopeScreenContains(secondScreen, active) && direction === 'up') {
        const cards = [...$('#menu-apps').querySelectorAll('.focusable')];
        const firstRowTop = cards[0]?.getBoundingClientRect().top;
        if (firstRowTop !== undefined && active.getBoundingClientRect().top <= firstRowTop + 2)
          showRecommendations();
        else moveFocus(direction);
      } else {
        moveFocus(direction);
      }
      return;
    }
    if (event.key === 'Enter' && typing) {
      event.preventDefault();
      if (active === searchInput)
        return active.value.trim() ? performSearch() : openKeyboard(active);
      if (active.id === 'city') return findCity();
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
        writeToTarget(getKeyboardValue() + event.key);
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
  function scopeScreenContains(screen, node) {
    return screen.contains(node);
  }
  document.addEventListener('mouseover', (event) => {
    const target = event.target.closest('.focusable');
    if (target && !target.matches('input')) target.focus({ preventScroll: true });
  });
  document.addEventListener('mousedown', (event) => {
    if (!event.target.closest('input, button, a, textarea')) event.preventDefault();
  });

  /* Restore a predictable home state after returning from an app. */
  window.addEventListener('pageshow', () => {
    osk.hidden = true;
    settingsOverlay.hidden = true;
    track.classList.remove('is-menu-open');
    setSettings(loadSettings() || settings);
    renderAppShelf();
    renderProviderShelf();
    tick();
    loadWeather();
    if (settings.tmdbKey && isMovieStale()) loadMovies();
    requestAnimationFrame(() => firstPinned()?.focus({ preventScroll: true }));
  });
  requestAnimationFrame(() => firstPinned()?.focus({ preventScroll: true }));
}
