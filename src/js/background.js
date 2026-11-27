const HOME = chrome.runtime.getURL('index.html');
const shots = new Map(); // tab id -> picture of the page behind the overview

const goHome = (tab) =>
  tab?.id != null ? chrome.tabs.update(tab.id, { url: HOME }) : chrome.tabs.create({ url: HOME });
const tell = (tabId, type, options) =>
  chrome.tabs.sendMessage(tabId, { type }, options).catch(() => {});

async function openOverview(tab) {
  if (!tab?.url?.startsWith('http')) return goHome(tab);
  // Take the picture before anything is drawn over the page
  try {
    shots.set(
      tab.id,
      await chrome.tabs.captureVisibleTab(tab.windowId, { format: 'jpeg', quality: 75 }),
    );
  } catch {
    shots.delete(tab.id);
  }
  tell(tab.id, 'show', { frameId: 0 });
}

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  const tab = sender.tab;
  if (!tab) return;
  if (msg.type === 'overview') openOverview(tab);
  if (msg.type === 'shot') reply(shots.get(tab.id) || null);
  if (msg.type === 'pause') tell(tab.id, 'pause');
  if (msg.type === 'resume') tell(tab.id, 'resume');
  if (msg.type === 'close') tell(tab.id, 'close', { frameId: 0 });
  if (msg.type === 'home') goHome(tab);
  if (msg.type === 'open' && /^https?:\/\//i.test(msg.url))
    chrome.tabs.update(tab.id, { url: msg.url });
});
chrome.tabs.onRemoved.addListener((id) => shots.delete(id));
chrome.action.onClicked.addListener(openOverview);
chrome.commands.onCommand.addListener((name, tab) => {
  if (name === 'overview') openOverview(tab);
});
chrome.runtime.onInstalled.addListener(({ reason }) => {
  if (reason === 'install') chrome.tabs.create({ url: HOME });
});
