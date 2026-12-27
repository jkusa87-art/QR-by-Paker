'use strict';
const assert = require('node:assert/strict');
const { test } = require('node:test');
const { trustedFrame } = require('../desktop/trusted-renderer.js');
const url = 'file:///fixture/app/index.html';
function fixture() {
  const mainFrame = { url };
  const wc = { mainFrame };
  const win = { webContents: wc, isDestroyed: () => false };
  return { win, event: { sender: wc, senderFrame: mainFrame } };
}
test('accepts the live application main frame', () => {
  const { event, win } = fixture();
  assert.equal(trustedFrame(event, win, url), true);
});
test('rejects events without a frame', () => {
  const { event, win } = fixture();
  assert.equal(trustedFrame({ ...event, senderFrame: null }, win, url), false);
});
test('rejects non-main frames', () => {
  const { event, win } = fixture();
  assert.equal(trustedFrame({ ...event, senderFrame: { url } }, win, url), false);
});
test('rejects a different web contents', () => {
  const { event, win } = fixture();
  assert.equal(trustedFrame({ ...event, sender: {} }, win, url), false);
});
test('rejects a different document', () => {
  const { event, win } = fixture();
  event.senderFrame.url = 'file:///fixture/other.html';
  assert.equal(trustedFrame(event, win, url), false);
});
test('rejects a missing or destroyed window', () => {
  const { event, win } = fixture();
  assert.equal(trustedFrame(event, null, url), false);
  win.isDestroyed = () => true;
  assert.equal(trustedFrame(event, win, url), false);
});
