import { $ } from '../core/dom.js';

const VERSION_KEY = 'tvHomeInstalledVersion';

export function initializeAppUpdates() {
  const version = chrome.runtime.getManifest().version;
  const versionLabel = $('#installed-version');
  const statusLabel = $('#update-status');
  versionLabel.textContent = version;
  let updateIsWaiting = false;

  chrome.storage.local
    .get(VERSION_KEY)
    .then((stored) => {
      const previousVersion = stored[VERSION_KEY];
      if (!updateIsWaiting) {
        statusLabel.textContent =
          previousVersion && previousVersion !== version
            ? `Updated to version ${version}.`
            : 'Browser-managed updates are on.';
      }
      return chrome.storage.local.set({ [VERSION_KEY]: version });
    })
    .catch(() => {
      statusLabel.textContent = 'Browser-managed updates are on.';
    });

  chrome.runtime.onUpdateAvailable.addListener(({ version: availableVersion }) => {
    updateIsWaiting = true;
    statusLabel.textContent = `Update ready: version ${availableVersion}. Your browser will apply it when TV Home can restart.`;
  });
}
