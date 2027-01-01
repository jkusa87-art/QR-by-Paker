// Kopiuje wspólne pliki (../shared) do app/, żeby trafiły do paczki.
const fs = require('fs'), path = require('path');
const src = path.join(__dirname, '..', 'shared'), dst = path.join(__dirname, 'app');
fs.mkdirSync(dst, { recursive: true });
for (const f of ['register-sw.js', 'paker-theme.js', 'paker-ads.js', 'qrcode.js', 'qr-odczyt.js', 'i18n.js', 'core.js', 'logo.js', 'app.js', 'style.css', 'index.html', 'icon.png']) fs.copyFileSync(path.join(src, f), path.join(dst, f));
console.log('Zsynchronizowano pliki wspólne.');
