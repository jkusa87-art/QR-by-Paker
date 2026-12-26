'use strict';

// Native desktop actions are restricted to the application's live main frame.
function trustedFrame(event, win, appUrl) {
  if (!event || !event.senderFrame || !win || win.isDestroyed()) return false;
  const wc = win.webContents;
  return !!wc && event.sender === wc && event.senderFrame === wc.mainFrame &&
    event.senderFrame.url === appUrl;
}

module.exports = { trustedFrame };
