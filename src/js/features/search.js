import { $, $$, make } from '../core/dom.js';

export function initializeSearch() {
  /* Search and on-screen keyboard */
  const searchInput = $('#q');
  const osk = $('#osk');
  let keyboardTarget = searchInput;
  const keyboardRows = [
    [...'1234567890'],
    [...'qwertyuiop'],
    [...'asdfghjkl'],
    [...'zxcvbnm.-/:'],
    [...'áéíóöőúüű'],
    ['Space', 'Delete', 'Clear', 'Done', 'Search'],
  ];
  const keyboardActions = {
    Space: () => writeToTarget(`${keyboardTarget.value} `),
    Delete: () => writeToTarget(keyboardTarget.value.slice(0, -1)),
    Clear: () => writeToTarget(''),
    Done: closeKeyboard,
  };
  function writeToTarget(value) {
    keyboardTarget.value = value;
    keyboardTarget.dispatchEvent(new Event('input', { bubbles: true }));
  }
  function performSearch() {
    const query = searchInput.value.trim();
    if (query) location.href = `https://www.google.com/search?q=${encodeURIComponent(query)}`;
  }
  for (const rowData of keyboardRows) {
    const row = make('div', 'osk-row');
    for (const key of rowData) {
      const keyButton = make('button', 'osk-key focusable', key === 'Space' ? 'Space' : key);
      keyButton.type = 'button';
      keyButton.addEventListener('click', () => {
        if (key === 'Search') performSearch();
        else if (keyboardActions[key]) keyboardActions[key]();
        else writeToTarget(keyboardTarget.value + key);
      });
      row.append(keyButton);
    }
    osk.append(row);
  }
  function openKeyboard(field) {
    keyboardTarget = field;
    osk.hidden = false;
    const searchButton = $$('.osk-key', osk).at(-1);
    if (searchButton) searchButton.hidden = field !== searchInput;
    $('.osk-key', osk)?.focus({ preventScroll: true });
  }
  function closeKeyboard() {
    osk.hidden = true;
    keyboardTarget?.focus({ preventScroll: true });
    keyboardTarget?.dispatchEvent(new Event('change', { bubbles: true }));
  }
  $('#search-form')?.addEventListener('submit', (event) => {
    event.preventDefault();
    performSearch();
  });
  searchInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      performSearch();
    }
  });
  document.addEventListener('click', (event) => {
    if (event.detail && event.target.matches('input.focusable, textarea.focusable') && osk.hidden)
      openKeyboard(event.target);
  });

  return {
    searchInput,
    openKeyboard,
    closeKeyboard,
    performSearch,
    writeToTarget,
    getKeyboardValue: () => keyboardTarget.value,
  };
}
