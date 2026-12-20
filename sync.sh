#!/bin/sh
# Kopiuje pliki wspólne do web/, desktop/app/ i android/app/src/main/assets/
cd "$(dirname "$0")"
# logo.js is checked in; do not regenerate it differently on CI hosts.
FILES="paker-settings-sdk.js settings-profile-ui.js settings-profile.css qr-appearance.js register-sw.js paker-theme.js paker-ads.js qrcode.js jsQR.js i18n.js core.js logo.js app.js style.css index.html icon.png"
for d in web desktop/app android/app/src/main/assets; do
  mkdir -p "$d"
  for f in $FILES; do cp shared/$f "$d/$f"; done
done
