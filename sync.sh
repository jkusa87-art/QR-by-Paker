#!/bin/sh
# Kopiuje pliki wspólne do web/, desktop/app/ i android/app/src/main/assets/
cd "$(dirname "$0")"
# logo.js – ikona jako data: URL (obraz z file:// zabrudziłby canvas i uniemożliwił zapis PNG)
if command -v convert >/dev/null 2>&1; then
  printf "window.PAKER_LOGO='data:image/png;base64,%s';\n" "$(convert shared/icon.png -resize 256x256 png:- | base64 -w0)" > shared/logo.js
fi
FILES="paker-theme.js paker-ads.js qrcode.js jsQR.js i18n.js core.js logo.js assistant-core.js assistant-speech.js assistant-panel.js qr-assistant.js app.js style.css index.html icon.png"
for d in web desktop/app android/app/src/main/assets; do
  mkdir -p "$d"
  for f in $FILES; do cp shared/$f "$d/$f"; done
done
