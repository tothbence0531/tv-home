import { CONFIG } from '../data/defaults.js';
import { createAppLogo } from '../components/app-logo.js';

const $ = (selector) => document.querySelector(selector);
const send = (message) => chrome.runtime.sendMessage(message);
const page = $('#page'),
  dock = $('#dock');

function add(name, app, onClick, index = 0) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className =
    'overview-app focusable flex shrink-0 flex-col items-center justify-center gap-[9px]';
  button.style.setProperty('--index', index);
  button.append(createAppLogo(app || { name, color: '#7785aa' }));
  const label = document.createElement('span');
  label.className = 'overview-app-name';
  label.textContent = name;
  button.append(label);
  button.addEventListener('click', onClick);
  dock.append(button);
  return button;
}

const home = add('Home', { name: 'TV Home', color: '#7485ba' }, () => send({ type: 'home' }), 0);
chrome.storage.local.get('apps').then(({ apps }) => {
  (apps || CONFIG.apps)
    .filter((app) => app.url)
    .forEach((app, index) => {
      let name = app.name;
      try {
        name ||= new URL(app.url).hostname;
      } catch {
        name ||= 'App';
      }
      add(name, app, () => send({ type: 'open', url: app.url }), index + 1);
    });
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
  const items = [...dock.children];
  const index = items.indexOf(document.activeElement);
  const focus = (item) => {
    item?.focus();
    item?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  };
  if (event.key === 'ArrowLeft') {
    event.preventDefault();
    return focus(items[Math.max(0, index - 1)] || home);
  }
  if (event.key === 'ArrowRight') {
    event.preventDefault();
    return focus(items[Math.min(items.length - 1, index + 1)] || home);
  }
  if (event.key === 'ArrowUp') {
    event.preventDefault();
    return page.focus();
  }
  if (event.key === 'ArrowDown') {
    event.preventDefault();
    return focus(home);
  }
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    return document.activeElement.click();
  }
  if (['Escape', 'Backspace', 'BrowserBack', 'GoBack', 'Home', 'BrowserHome'].includes(event.key)) {
    event.preventDefault();
    send({ type: 'close' });
  }
});
document.addEventListener('mouseover', (event) =>
  event.target.closest('.overview-app')?.focus({ preventScroll: true }),
);
const claimFocus = () => {
  if (document.activeElement === document.body) home.focus();
};
addEventListener('focus', claimFocus);
setTimeout(claimFocus, 120);
