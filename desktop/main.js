const { app, BrowserWindow, ipcMain, Menu, shell, desktopCapturer, screen, dialog, clipboard, nativeImage, session } = require('electron');
require('./menu-pol.js'); // Wklej pod prawym przyciskiem
const path = require('path');
const saveDir = require('./paker-folder')('QR Skaner i Generator', 'QR Scanner and Generator'); // Pulpit/Paker/<nazwa>, do zmiany w ustawieniach
const fs = require('fs');
const { pathToFileURL } = require('url');
const { safeExternalUrl } = require('./app/core.js');
const APP_URL = pathToFileURL(path.join(__dirname, 'app', 'index.html')).href;
const trusted = e => win && !win.isDestroyed() && e.sender === win.webContents && e.senderFrame === win.webContents.mainFrame && e.senderFrame.url === APP_URL;
const trustedWC = wc => win && !win.isDestroyed() && wc === win.webContents && wc.getURL() === APP_URL;
function decodeData(data, mime) {
  if (typeof data !== 'string' || data.length > 45 * 1024 * 1024) return null;
  const prefix = 'data:' + mime + ';base64,';
  if (!data.startsWith(prefix)) return null;
  const payload = data.slice(prefix.length);
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(payload)) return null;
  const bytes = Buffer.from(payload, 'base64');
  if (bytes.length > 32 * 1024 * 1024) return null;
  if (mime === 'image/png' && bytes.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') return null;
  return bytes;
}
let capturing = false;

let win = null;

/* tytuł okna w języku systemu (14 języków, inaczej angielski) – strona i tak ustawia go po wybraniu języka */
function appTitle() {
  try { const I = require(path.join(__dirname, 'app', 'i18n.js')); return I.APP_NAMES[I.pick('', [app.getLocale()])]; }
  catch { return 'QR Scanner and Generator by Paker'; }
}


function createWindow() {
  win = new BrowserWindow({
    width: 1180, height: 780, minWidth: 700, minHeight: 520, backgroundColor: '#0f1420',
    title: appTitle(), icon: path.join(__dirname, 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  win.loadFile(path.join(__dirname, 'app', 'index.html'));
  win.webContents.setWindowOpenHandler(({ url }) => { const safe = safeExternalUrl(url); if (safe) shell.openExternal(safe).catch(() => {}); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (url !== APP_URL) e.preventDefault(); });
}

Menu.setApplicationMenu(null);
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });

  // Zrzut ekranu (wszystkie monitory) – okno chowamy, żeby nie zasłaniało kodu.
  ipcMain.handle('capture', async (e) => {
    if (!trusted(e) || capturing) return [];
    capturing = true;
    const wasVisible = win && !win.isMinimized();
    if (wasVisible) { win.minimize(); await new Promise((r) => setTimeout(r, 600)); }
    try {
      const ds = screen.getAllDisplays();
      const w = Math.min(4096, Math.max(...ds.map((d) => Math.round(d.size.width * d.scaleFactor)))), h = Math.min(2160, Math.max(...ds.map((d) => Math.round(d.size.height * d.scaleFactor))));
      const src = await desktopCapturer.getSources({ types: ['screen'], thumbnailSize: { width: w, height: h } });
      return src.slice(0, 8).filter((s) => !s.thumbnail.isEmpty()).map((s) => s.thumbnail.toDataURL());
    } finally { capturing = false; if (wasVisible && win) { win.restore(); win.focus(); } }
  });

  ipcMain.handle('save', async (e, name, dataUrl) => {
    if (!trusted(e) || typeof name !== 'string' || !/^kod-qr-(text|url|wifi|email|tel|sms|vcard|geo)\.(png|svg)$/.test(name)) return false;
    const ext = path.extname(name).slice(1);
    const bytes = decodeData(dataUrl, ext === 'svg' ? 'image/svg+xml' : 'image/png');
    if (!bytes) return false;
    const r = await dialog.showSaveDialog(win, { defaultPath: path.join(saveDir(), name), filters: [{ name: ext.toUpperCase(), extensions: [ext] }] });
    if (r.canceled || !r.filePath) return false;
    await fs.promises.writeFile(r.filePath, bytes);
    return true;
  });

  ipcMain.handle('copyImage', (e, dataUrl) => { if (!trusted(e)) return false; const bytes = decodeData(dataUrl, 'image/png'); if (!bytes) return false; const img = nativeImage.createFromBuffer(bytes); if (img.isEmpty()) return false; clipboard.writeImage(img); return true; });

  app.whenReady().then(() => {
    // kamera tylko dla własnego okna; reszta uprawnień zablokowana
    session.defaultSession.setPermissionRequestHandler((wc, permission, cb, details) => cb(!!trustedWC(wc) && permission === 'media' && details.isMainFrame !== false && details.mediaTypes?.length === 1 && details.mediaTypes[0] === 'video'));
    session.defaultSession.setPermissionCheckHandler((wc, permission, origin, details) => !!trustedWC(wc) && permission === 'media' && details.isMainFrame !== false && details.mediaType === 'video');
    createWindow();
  });
  app.on('window-all-closed', () => app.quit());
}
