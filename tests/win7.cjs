/* Wydanie dla starszych Windows: prawdziwy program na Electronie 22 (32 bity w Windows) rysuje kod, odczytuje go i robi zrzut ekranu.
   Uruchamianie: cd desktop && <electron 22> ../tests/win7.cjs */
const { app, BrowserWindow } = require('electron'), assert = require('assert'), fs = require('fs'), os = require('os'), path = require('path');
app.setPath('userData', fs.mkdtempSync(path.join(os.tmpdir(), 'qr7-')));
process.on('unhandledRejection', (e) => { console.error(e); process.exit(1); });
setTimeout(() => { console.error('Za długo'); process.exit(1); }, 90000);
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), errs = [];
app.on('web-contents-created', (_e, wc) => { wc.on('console-message', (e, l, m) => { if (l > 2 && !/net::|Failed to load resource/.test(m)) errs.push(m); }); wc.on('preload-error', (e, p, x) => errs.push('preload: ' + x)); });
require('../desktop/main.js');
(async () => {
  assert.equal(parseInt(process.versions.electron, 10), 22); if (process.platform === 'win32') assert.equal(process.arch, 'ia32');
  await app.whenReady(); let w; for (let i = 0; i < 60 && !((w = BrowserWindow.getAllWindows()[0]) && !w.webContents.isLoading()); i++) await wait(300); await wait(1500);
  const js = (c) => w.webContents.executeJavaScript(c);
  assert.equal(await js("document.getElementById('app').children.length > 0"), true, 'okno ma być narysowane');
  const text = 'https://pakersoft.com/?q=zażółć';
  assert.equal(await js(`(() => { const r = PakerQR.toRGBA(PakerQR.matrix(${JSON.stringify(text)}, 'M'), 5, 4, 0, 255); return qrOdczyt(r.data, r.width, r.height).data; })()`), text);
  assert.equal(await js("Promise.resolve(window.pakerFolder('state')).then((s) => typeof s.dir)"), 'string');
  const shots = await js('window.paker.capture()'); assert(Array.isArray(shots)); if (process.platform === 'win32') assert(shots.length > 0 && shots[0].startsWith('data:image/png'), 'zrzut ekranu');
  if (process.env.OBRAZ) fs.writeFileSync(process.env.OBRAZ, (await w.webContents.capturePage()).toPNG());
  assert.deepEqual(errs, []); console.log('Wydanie dla starszych Windows: OK'); app.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
