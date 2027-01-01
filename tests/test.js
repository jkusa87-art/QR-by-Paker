const assert = require('assert');
const Q = require('../shared/core.js');
const qrOdczyt = require('../shared/qr-odczyt.js');

function roundtrip(text, ecc, scale) {
  const m = Q.matrix(text, ecc);
  const img = Q.toRGBA(m, scale || 4, 4);
  const r = qrOdczyt(img.data, img.width, img.height);
  assert.ok(r, 'nie odczytano: ' + text.slice(0, 40));
  assert.strictEqual(r.data, text);
}

// 1. budowanie treści
assert.strictEqual(Q.build('url', { url: 'example.com/a' }), 'https://example.com/a');
assert.strictEqual(Q.build('url', { url: 'http://x.pl' }), 'http://x.pl');
assert.strictEqual(Q.build('url', { url: 'mailto:a@b.pl' }), 'mailto:a@b.pl');
assert.strictEqual(Q.build('url', { url: 'localhost:8080/x' }), 'https://localhost:8080/x');
assert.strictEqual(Q.build('wifi', { ssid: 'Dom;owa', pass: 'a:b,c"d\\', sec: 'WPA' }), 'WIFI:T:WPA;S:Dom\\;owa;P:a\\:b\\,c\\"d\\\\;;');
assert.strictEqual(Q.build('wifi', { ssid: 'Otwarta', sec: 'nopass' }), 'WIFI:T:nopass;S:Otwarta;;');
assert.strictEqual(Q.build('wifi', { ssid: 'X', pass: 'p', sec: 'WPA', hidden: true }), 'WIFI:T:WPA;S:X;P:p;H:true;;');
assert.strictEqual(Q.build('wifi', { ssid: '' }), '');
assert.strictEqual(Q.build('email', { to: 'a@b.pl', subject: 'Cześć świecie', body: 'x&y' }), 'mailto:a@b.pl?subject=Cze%C5%9B%C4%87%20%C5%9Bwiecie&body=x%26y');
assert.strictEqual(Q.build('tel', { tel: '+48 600-100 (200)' }), 'tel:+48600100200');
assert.strictEqual(Q.build('sms', { tel: '600100200', msg: 'Hej' }), 'SMSTO:600100200:Hej');
assert.strictEqual(Q.build('geo', { lat: '52,2297', lon: '21.0122' }), 'geo:52.2297,21.0122');
assert.strictEqual(Q.build('geo', { lat: '99', lon: '1' }), '');
assert.ok(/^BEGIN:VCARD\r\nVERSION:3.0\r\nN:Kowalski;Jan;;;\r\nFN:Jan Kowalski\r\nORG:Paker\r\nTEL;TYPE=CELL:\+48600100200\r\nEMAIL:j@k.pl\r\nEND:VCARD$/.test(Q.build('vcard', { first: 'Jan', last: 'Kowalski', org: 'Paker', tel: '+48600100200', email: 'j@k.pl' })));

// 2. rozpoznawanie treści (round-trip przez parse)
let p = Q.parse(Q.build('wifi', { ssid: 'Dom;owa', pass: 'a:b,c"d\\', sec: 'WPA', hidden: true }));
assert.deepStrictEqual(p.fields, { ssid: 'Dom;owa', pass: 'a:b,c"d\\', sec: 'WPA', hidden: true });
p = Q.parse('WIFI:S:Goście;T:nopass;;'); assert.deepStrictEqual([p.kind, p.fields.ssid, p.fields.sec], ['wifi', 'Goście', 'nopass']);
assert.strictEqual(Q.parse('https://paker.pl/x?y=1').kind, 'url');
assert.strictEqual(Q.parse('zwykły tekst https://x.pl').kind, 'text');
p = Q.parse('mailto:a@b.pl?subject=Cze%C5%9B%C4%87'); assert.deepStrictEqual([p.kind, p.fields.to, p.fields.subject], ['email', 'a@b.pl', 'Cześć']);
assert.strictEqual(Q.parse('tel:+48600').kind, 'tel');
p = Q.parse('SMSTO:600:Hej tam'); assert.deepStrictEqual([p.kind, p.fields.tel, p.fields.msg], ['sms', '600', 'Hej tam']);
p = Q.parse('geo:52.2,21.0'); assert.deepStrictEqual([p.kind, p.fields.lat, p.fields.lon], ['geo', '52.2', '21.0']);
p = Q.parse(Q.build('vcard', { first: 'Jan', last: 'K', org: 'P', tel: '1', email: 'e@x.pl' })); assert.deepStrictEqual([p.kind, p.fields.name, p.fields.tel, p.fields.email], ['vcard', 'Jan K', '1', 'e@x.pl']);

// 3. generowanie + odczyt qrOdczyt
for (const e of Q.ECC) {
  roundtrip('Hello', e);
  roundtrip('Zażółć gęślą jaźń — 你好 😀', e);
  roundtrip('https://jkusa87-art.github.io/QR-by-Paker/?a=1&b=2', e);
  roundtrip(Q.build('wifi', { ssid: 'Dom;owa', pass: 'ha:sło', sec: 'WPA' }), e);
}
roundtrip('x'.repeat(1200), 'M', 3);
roundtrip('1234567890'.repeat(40), 'H', 3);
assert.throws(() => Q.matrix('x'.repeat(3000), 'L'));
assert.throws(() => Q.matrix('x'.repeat(1400), 'H'));

// 4. kontrast
assert.ok(Q.contrast('#000000', '#ffffff') > 20);
assert.ok(Q.contrast('#777777', '#888888') < 2);

// 5. SVG
const svg = Q.toSVG(Q.matrix('abc', 'M'), { fg: '#102030', bg: '#ffffff', px: 300, style: 'round' });
assert.ok(svg.startsWith('<?xml') && svg.includes('fill="#102030"') && svg.includes('width="300"'));
assert.ok(!Q.toSVG(Q.matrix('abc', 'M'), { transparent: true }).includes('<rect width="100%"'));

console.log('OK');

// Bezpieczne cele i regresje prywatności/formatów
for (const v of ['javascript:alert(1)', 'file:///etc/passwd', 'intent://example.org', 'https://trusted.example@evil.example', 'https://evil.example\\@good.example', 'https://example.org/\u202e', 'https://', 'tel:*123#', 'mailto:a@b.pl?bcc=c@d.pl', 'mailto:a@b.pl?subject=x%0d%0abcc:y']) assert.strictEqual(Q.safeExternalUrl(v), null, v);
assert.strictEqual(Q.safeExternalUrl('https://żółć.pl/path'), 'https://xn--kda4b0koi.pl/path');
assert.strictEqual(Q.safeExternalUrl('tel:+48600100200'), 'tel:+48600100200');
assert.strictEqual(Q.safeExternalUrl('sms:600?body=Hej%20tam'), 'sms:600?body=Hej%20tam');
assert.strictEqual(Q.safeExternalUrl('mailto:a@b.pl?body=hello%0Aworld'), 'mailto:a@b.pl?body=hello%0Aworld');
assert.strictEqual(Q.build('geo', { lat: 0, lon: 0 }), 'geo:0,0');
assert.strictEqual(Q.build('geo', { lat: '50abc', lon: '1' }), '');
assert.strictEqual(Q.parse('geo:99,1').kind, 'text');
assert.strictEqual(Q.parse(Q.build('vcard', { first: 'Jan\nK', last: 'Test' })).fields.name, 'Jan\nK Test');
assert.strictEqual(Q.parse(Q.build('wifi', { ssid: 'X', pass: 'literal\\n' })).fields.pass, 'literal\\n');
const injected = Q.toSVG(Q.matrix('test', 'M'), { fg: 'x" onload="alert(1)', logo: 'https://evil.test/image', px: '1" onload="alert(2)' });
assert.ok(!injected.includes('onload') && !injected.includes('evil.test'));
const reduced = Q.toRGBA(Q.matrix('test contrast', 'H'), 5, 4, 60, 200);
assert.strictEqual(qrOdczyt(reduced.data, reduced.width, reduced.height).data, 'test contrast');

// Paker Design System: installer motion follows Windows settings and plays once.
const pakerInstaller = require('node:fs').readFileSync(require('node:path').join(__dirname, '../desktop/installer/qr.nsi'), 'utf8');
assert.match(pakerInstaller, /SystemParametersInfoW\(i 0x1042/);
assert.match(pakerInstaller, /\$\{If\} \$1 != 0\s+\$\{AndIf\} \$0 != 0\s+\$\{NSD_CreateTimer\} WelcomeAnimTick 200/);
assert.match(pakerInstaller, /\$\{If\} \$AnimIdx >= 6\s+\$\{NSD_KillTimer\} WelcomeAnimTick/);
assert.match(pakerInstaller, /Function WelcomeAnimLeave\s+\$\{NSD_KillTimer\} WelcomeAnimTick/);
console.log('OK: bounded installer motion and reduced motion');

// Własny czytnik: obrót, lustro, odwrócone kolory, kilka kodów i obraz bez kodu
{
  const t = 'https://pakersoft.com/?q=żółć', m = Q.toRGBA(Q.matrix(t, 'M'), 4, 4), n = m.width;
  const zmien = (f) => { const d = new Uint8ClampedArray(n * n * 4).fill(255); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const [a, b, odw] = f(x, y), v = m.data[4 * (b * n + a)]; for (let c = 0; c < 3; c++) d[4 * (y * n + x) + c] = odw ? 255 - v : v; } return d; };
  for (const f of [(x, y) => [y, n - 1 - x], (x, y) => [n - 1 - x, n - 1 - y], (x, y) => [n - 1 - x, y], (x, y) => [x, y, true]]) { const r = qrOdczyt(zmien(f), n, n); assert.ok(r, String(f)); assert.strictEqual(r.data, t); assert.strictEqual(r.rogi.length, 4); }
  const w = n * 2, d = new Uint8ClampedArray(w * n * 4).fill(255), m2 = Q.toRGBA(Q.matrix('drugi', 'M'), 4, 4);
  for (const [o, x0] of [[m, 0], [m2, n]]) for (let y = 0; y < o.height; y++) for (let x = 0; x < o.width; x++) for (let c = 0; c < 3; c++) d[4 * (y * w + x + x0) + c] = o.data[4 * (y * o.width + x) + c];
  assert.deepStrictEqual(qrOdczyt.wszystkie(d, w, n, 6).map((r) => r.data).sort(), ['drugi', t].sort());
  const start = Date.now(); assert.strictEqual(qrOdczyt(new Uint8ClampedArray(640 * 480 * 4).map(() => Math.random() * 255), 640, 480), null); assert.ok(Date.now() - start < 5000);
  console.log('OK: własny czytnik');
}
