// Runs on every website and opens the overview. Draws nothing until asked.
(() => {
  const HOLD_MS = 1000,
    CORNER_MS = 600;
  const HOLD_KEYS = ['Escape', 'Backspace', 'BrowserBack', 'GoBack'];
  const send = (type) => {
    try {
      chrome.runtime.sendMessage({ type });
    } catch {}
  };
  let timer = null,
    held = null,
    corner = null,
    host = null,
    paused = [];

  const editing = (e) => {
    const t = e.composedPath()[0];
    return t?.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t?.tagName);
  };
  const cancel = () => {
    clearTimeout(timer);
    timer = held = null;
  };

  addEventListener(
    'keydown',
    (e) => {
      if (!e.isTrusted) return;
      if ((e.key === 'Home' || e.key === 'BrowserHome') && !editing(e)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        return send('overview');
      }
      // Holding Backspace in a text box should just delete text
      if (!HOLD_KEYS.includes(e.key) || held || e.repeat || (e.key === 'Backspace' && editing(e)))
        return;
      held = e.key;
      timer = setTimeout(() => send('overview'), HOLD_MS);
    },
    true,
  );
  addEventListener(
    'keyup',
    (e) => {
      if (e.key === held) cancel();
    },
    true,
  );
  addEventListener('blur', () => {
    cancel();
    clearTimeout(corner);
    corner = null;
  });

  // Hot corner, as in GNOME: rest the pointer in the very top-left
  addEventListener(
    'mousemove',
    (e) => {
      const usable = window === top || document.fullscreenElement;
      if (usable && !host && e.clientX <= 3 && e.clientY <= 3) {
        corner ??= setTimeout(() => send('overview'), CORNER_MS);
      } else {
        clearTimeout(corner);
        corner = null;
      }
    },
    true,
  );

  function show() {
    if (host) return;
    cancel();
    host = document.createElement('div');
    host.popover = 'manual'; // top layer, so it also sits above full-screen video
    host.style.cssText =
      'position:fixed;inset:0;width:100vw;height:100vh;max-width:none;max-height:none;margin:0;padding:0;border:0;background:transparent;overflow:hidden;z-index:2147483647';
    const frame = document.createElement('iframe');
    frame.src = chrome.runtime.getURL('overview.html');
    frame.style.cssText = 'width:100%;height:100%;border:0;display:block';
    frame.addEventListener('load', () => {
      frame.focus();
      send('pause');
    });
    host.attachShadow({ mode: 'closed' }).append(frame);
    document.documentElement.append(host);
    host.showPopover();
  }
  function close() {
    if (!host) return;
    host.remove();
    host = null;
    send('resume');
  }

  chrome.runtime.onMessage.addListener(({ type }) => {
    if (type === 'show' && window === top) show();
    if (type === 'close' && window === top) close();
    if (type === 'pause') {
      paused = [...document.querySelectorAll('video, audio')].filter((m) => !m.paused);
      paused.forEach((m) => m.pause());
    }
    if (type === 'resume') {
      paused.forEach((m) => m.play().catch(() => {}));
      paused = [];
    }
  });
  // Don't leave the overview behind when coming back with the Back button
  addEventListener('pagehide', () => {
    host?.remove();
    host = null;
  });
})();
