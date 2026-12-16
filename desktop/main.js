const { app, BrowserWindow, ipcMain, Menu, shell, desktopCapturer, screen, dialog, clipboard, nativeImage, session } = require('electron');
const path = require('path');
const fs = require('fs');

let win = null;

/* tytuł okna w języku systemu (14 języków, inaczej angielski) – strona i tak ustawia go po wybraniu języka */
function appTitle() {
  try { const I = require(path.join(__dirname, 'app', 'i18n.js')); return I.APP_NAMES[I.pick('', [app.getLocale()])]; }
  catch { return 'QR Scanner and Generator by Paker'; }
}
const OK_URL = /^(https?:|mailto:|tel:)/i;

function createWindow() {
  win = new BrowserWindow({
    width: 1180, height: 780, minWidth: 700, minHeight: 520, backgroundColor: '#0f1420',
    title: appTitle(), icon: path.join(__dirname, 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  win.loadFile(path.join(__dirname, 'app', 'index.html'));
  win.webContents.setWindowOpenHandler(({ url }) => { if (OK_URL.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('file:')) { e.preventDefault(); if (OK_URL.test(url)) shell.openExternal(url); } });
}

Menu.setApplicationMenu(null);
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });

  // Zrzut ekranu (wszystkie monitory) – okno chowamy, żeby nie zasłaniało kodu.
  ipcMain.handle('capture', async () => {
    const wasVisible = win && !win.isMinimized();
    if (wasVisible) { win.minimize(); await new Promise((r) => setTimeout(r, 600)); }
    try {
      const ds = screen.getAllDisplays();
      const w = Math.max(...ds.map((d) => Math.round(d.size.width * d.scaleFactor))), h = Math.max(...ds.map((d) => Math.round(d.size.height * d.scaleFactor)));
      const src = await desktopCapturer.getSources({ types: ['screen'], thumbnailSize: { width: w, height: h } });
      return src.filter((s) => !s.thumbnail.isEmpty()).map((s) => s.thumbnail.toDataURL());
    } finally { if (wasVisible && win) { win.restore(); win.focus(); } }
  });

  ipcMain.handle('save', async (e, name, dataUrl) => {
    const safe = String(name).replace(/[^\w.\- ]+/g, '_');
    const ext = path.extname(safe).slice(1).toLowerCase() || 'png';
    const r = await dialog.showSaveDialog(win, { defaultPath: path.join(app.getPath('pictures'), safe), filters: [{ name: ext.toUpperCase(), extensions: [ext] }] });
    if (r.canceled || !r.filePath) return false;
    const m = /^data:[^,]*;base64,(.*)$/s.exec(String(dataUrl));
    if (!m) return false;
    fs.writeFileSync(r.filePath, Buffer.from(m[1], 'base64'));
    return true;
  });

  ipcMain.handle('copyImage', (e, dataUrl) => { clipboard.writeImage(nativeImage.createFromDataURL(String(dataUrl))); return true; });

  app.whenReady().then(() => {
    // kamera tylko dla własnego okna; reszta uprawnień zablokowana
    session.defaultSession.setPermissionRequestHandler((wc, permission, cb) => cb(permission === 'media'));
    session.defaultSession.setPermissionCheckHandler((wc, permission) => permission === 'media');
    createWindow();
  });
  app.on('window-all-closed', () => app.quit());
}
