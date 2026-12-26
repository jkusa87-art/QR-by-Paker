'use strict';
const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');
const { trustedFrame } = require('../desktop/trusted-renderer.js');
const source = fs.readFileSync(path.join(__dirname, '../desktop/paker-folder.js'), 'utf8');
function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'qr-store-test-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const url = 'file:///fixture/app/index.html';
  const frame = { url }, wc = { mainFrame: frame };
  const win = { webContents: wc, isDestroyed: () => false };
  const event = { sender: wc, senderFrame: frame };
  const calls = [];
  const handlers = {};
  const electron = {
    app: { getPath: name => path.join(root, name), getLocale: () => 'en-US' },
    ipcMain: { handle: (name, fn) => { handlers[name] = fn; } },
    BrowserWindow: { fromWebContents: () => win },
    dialog: { showOpenDialog: async () => { calls.push('pick'); return { canceled: false, filePaths: [path.join(root, 'chosen')] }; } },
    shell: { openPath: async value => { calls.push(['open', value]); return ''; }, showItemInFolder: () => calls.push('fallback') }
  };
  const module = { exports: {} };
  vm.runInNewContext(source, { module, require: name => name === 'electron' ? electron : require(name) });
  const authorize = e => trustedFrame(e, win, url);
  return { root, event, calls, handlers, authorize, setup: module.exports };
}
test('requires an authorization callback before registration', t => {
  const f = fixture(t);
  assert.throws(() => f.setup('QR PL', 'QR EN'), /authorization is required/);
  assert.equal(Object.keys(f.handlers).length, 0);
});
test('does not access folders for unauthorized requests', async t => {
  const f = fixture(t);
  f.setup('QR PL', 'QR EN', undefined, f.authorize);
  const handler = f.handlers['paker-folder'];
  for (const action of ['get', 'pick', 'reset', 'open']) {
    assert.equal(await handler({ ...f.event, senderFrame: null }, action), null);
  }
  assert.deepEqual(f.calls, []);
  assert.deepEqual(fs.readdirSync(f.root), []);
});
test('unknown actions produce no native or storage operations', async t => {
  const f = fixture(t);
  f.setup('QR PL', 'QR EN', undefined, f.authorize);
  assert.equal(await f.handlers['paker-folder'](f.event, 'unknown'), null);
  assert.deepEqual(f.calls, []);
  assert.deepEqual(fs.readdirSync(f.root), []);
});
test('retains the trusted get, pick, open and reset flow', async t => {
  const f = fixture(t);
  f.setup('QR PL', 'QR EN', undefined, f.authorize);
  const handler = f.handlers['paker-folder'];
  const standard = path.join(f.root, 'desktop', 'Paker', 'QR EN');
  const chosen = path.join(f.root, 'chosen');
  assert.equal((await handler(f.event, 'get')).dir, standard);
  const selected = await handler(f.event, 'pick');
  assert.equal(selected.dir, chosen);
  assert.equal(selected.standard, false);
  assert.equal((await handler(f.event, 'open')).dir, chosen);
  assert.deepEqual(f.calls, ['pick', ['open', chosen]]);
  const reset = await handler(f.event, 'reset');
  assert.equal(reset.dir, standard);
  assert.equal(reset.standard, true);
});
