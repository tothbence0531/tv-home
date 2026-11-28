import { CONFIG } from '../data/defaults.js';
import { createAppCard, createEmptyAppCard } from '../components/app-card.js';
import { appendPinnedApps } from '../components/pinned-bar.js';
import { resolvePinnedApps, SHELF_CAPACITY } from '../core/pinned-apps.js';

const $ = (selector) => document.querySelector(selector);
const send = (message) => chrome.runtime.sendMessage(message);
const page = $('#page'),
  dock = $('#dock'),
  backHome = $('#back-home'),
  firstItem = () => dock.children[0];
let returnHomeKey = 'Escape';

chrome.storage.local.get('returnHomeKey').then(({ returnHomeKey: key }) => {
  if (typeof key === 'string' && /^[A-Za-z][A-Za-z0-9]{0,39}$/.test(key)) returnHomeKey = key;
});
chrome.storage.onChanged.addListener((changes, area) => {
  const key = changes.returnHomeKey?.newValue;
  if (area === 'local' && typeof key === 'string' && /^[A-Za-z][A-Za-z0-9]{0,39}$/.test(key))
    returnHomeKey = key;
});

backHome.addEventListener('click', () => send({ type: 'home' }));

chrome.storage.local.get(['apps', 'pinnedIds']).then(({ apps, pinnedIds }) => {
  const pinned = resolvePinnedApps(
    apps?.length ? apps : CONFIG.apps,
    pinnedIds?.length ? pinnedIds : CONFIG.pinnedIds,
    SHELF_CAPACITY,
  );
  appendPinnedApps(dock, pinned, {
    capacity: SHELF_CAPACITY,
    createItem: createAppCard,
    createPlaceholder: (index) => createEmptyAppCard(index, () => send({ type: 'home' })),
  });
  claimFocus();
});

// The cards link like the home shelf, but the overview must open them in the page behind it.
dock.addEventListener('click', (event) => {
  const url = event.target.closest('.app-card')?.getAttribute('href');
  if (!url) return;
  event.preventDefault();
  send({ type: 'open', url });
});

send({ type: 'shot' }).then((shot) => {
  if (!shot) return;
  page.style.backgroundImage = `url("${shot}")`;
  $('#blur').style.backgroundImage = `url("${shot}")`;
});
page.addEventListener('click', () => send({ type: 'close' }));

function tick() {
  $('#clock').textContent = new Date().toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
  });
}
tick();
setInterval(tick, 15000);

addEventListener('keydown', (event) => {
  const items = [backHome, page, ...dock.children];
  const index = items.indexOf(document.activeElement);
  const focus = (item) => {
    item?.focus();
    item?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  };
  if (event.key === 'ArrowLeft') {
    event.preventDefault();
    return focus(items[Math.max(0, index - 1)] || firstItem());
  }
  if (event.key === 'ArrowRight') {
    event.preventDefault();
    return focus(items[Math.min(items.length - 1, index + 1)] || firstItem());
  }
  if (event.key === 'ArrowUp') {
    event.preventDefault();
    return (document.activeElement === page ? backHome : page).focus();
  }
  if (event.key === 'ArrowDown') {
    event.preventDefault();
    return focus(firstItem());
  }
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    return document.activeElement.click();
  }
  if (
    (event.code !== returnHomeKey && event.key !== returnHomeKey) &&
    ['Escape', 'Backspace', 'BrowserBack', 'GoBack'].includes(event.key)
  ) {
    event.preventDefault();
    send({ type: 'close' });
  }
});
document.addEventListener('mouseover', (event) =>
  event.target.closest('.app-card')?.focus({ preventScroll: true }),
);
function claimFocus() {
  if (document.activeElement === document.body) firstItem()?.focus();
}
addEventListener('focus', claimFocus);
setTimeout(claimFocus, 120);
