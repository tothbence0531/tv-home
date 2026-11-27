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
  /* TV-remote navigation: choose the nearest focusable item in the requested direction. */
  function activeScope() {
    if (!osk.hidden) return osk;
    if (!settingsOverlay.hidden) return $('.settings-window');
    return document;
  }
  function moveFocus(direction) {
    const scope = activeScope();
    const items = $$(`${scope === document ? '' : ''}.focusable`, scope).filter(
      (node) => !node.hidden && node.getClientRects().length,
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
    best?.focus({ preventScroll: true });
    best?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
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
      moveFocus(direction);
      return;
    }
    if (event.key === 'Enter' && typing) {
      event.preventDefault();
      if (active === searchInput)
        return active.value.trim() ? performSearch() : openKeyboard(active);
      if (active.id === 'city') return findCity();
      if (active.id === 'tmdb-key') return openKeyboard(active);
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
  document.addEventListener('mouseover', (event) => {
    const target = event.target.closest('.focusable');
    if (target && !target.matches('input')) target.focus({ preventScroll: true });
  });
  document.addEventListener('mousedown', (event) => {
    if (!event.target.closest('input, button, a, textarea')) event.preventDefault();
  });

  /* Navigation state on scroll */
  const sections = ['home', 'discover', 'providers-section'];
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (!visible || !settingsOverlay.hidden) return;
        const key = visible.target.id;
        $$('.main-nav .nav-item').forEach((item) =>
          item.classList.toggle('is-active', item.dataset.target === key),
        );
      },
      { threshold: [0.25, 0.5, 0.75] },
    );
    sections.forEach((id) => {
      const element = document.getElementById(id);
      if (element) observer.observe(element);
    });
  }

  /* Restore a predictable home state after returning from an app. */
  window.addEventListener('pageshow', () => {
    osk.hidden = true;
    settingsOverlay.hidden = true;
    setSettings(loadSettings() || settings);
    renderAppShelf();
    renderProviderShelf();
    tick();
    loadWeather();
    if (settings.tmdbKey && isMovieStale()) loadMovies();
  });
}
