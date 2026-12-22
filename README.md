# QR Skaner i Generator by Paker / QR Scanner and Generator by Paker — zeskanuje i zrobi każdy kod

[English](README.en.md)

Skaner i generator kodów QR z rodziny Paker w trzech wersjach, ze wspólnym kodem (`shared/`).

| Wersja | Folder | Co robi |
|---|---|---|
| Komputer (Windows, Linux) | `desktop/` | Skanuje kamerą, z pliku, ze schowka i **z ekranu**; generuje kody |
| Android | `android/` | To samo w aplikacji (WebView ze wspólnym kodem), zapis do Pobranych i udostępnianie |
| Strona | `web/` | To samo w przeglądarce (PWA, działa offline po pierwszym wejściu) |

## Funkcje
**Języki (14):** polski, angielski, niemiecki, francuski, hiszpański, włoski, portugalski, niderlandzki, czeski, słowacki, ukraiński, rosyjski, turecki, chiński. Domyślnie język systemu, a gdy go brakuje – angielski; można zmienić w nagłówku. Teksty: `shared/i18n.js`.

**Skaner**
- kamera (wybór kamery, latarka, zielona ramka na wykrytym kodzie), plik, przeciągnięcie obrazu, wklejenie ze schowka (Ctrl+V), zrzut ekranu (komputer)
- rozpoznaje zawartość: link, Wi-Fi (z hasłem do skopiowania), e-mail, telefon, SMS, lokalizacja, kontakt (vCard), tekst
- wiele kodów na jednym obrazie, historia skanów tylko na urządzeniu
- link nigdy nie otwiera się sam; adresy `http://` są oznaczone ostrzeżeniem

**Generator**
- typy: tekst, link, Wi-Fi, e-mail, telefon, SMS, kontakt, lokalizacja
- kolory kodu i tła (lub tło przezroczyste), kształt kwadratowy / zaokrąglony, margines, poziom korekcji L/M/Q/H, logo w środku (automatycznie ECC H)
- ostrzeżenia o zbyt małym kontraście, odwróconych kolorach i za dużej ilości danych
- zapis PNG (256–4096 px) i SVG, kopiowanie obrazu, drukowanie, udostępnianie (Android)
- „Użyj w generatorze” przenosi zeskanowany kod do edycji

Wszystko działa lokalnie — aplikacja Android nie ma nawet uprawnienia do internetu.

## Uruchomienie
- Komputer: `cd desktop && npm install && npm run sync && npm start`
- Strona: `./sync.sh` i otwórz `web/index.html` (albo wdróż folder `web/` na GitHub Pages; kamera wymaga https)
- Android: `./sync.sh && cd android && gradle assembleDebug` (JDK 17 + Android SDK)
- Testy: `node tests/test.js`

Po zmianie czegokolwiek w `shared/` uruchom `./sync.sh` — kopiuje pliki do `web/`, `desktop/app/` i do zasobów Androida.

## Wydanie
Wypchnij tag `vX.Y.Z` — workflow `Release` zbuduje APK, instalator Windows (`QR-Windows.exe`) i AppImage i dołączy je do wydania.

## Menedżer Paker
Gotowy wpis do katalogu: `wpis-do-apps.json` (kategoria „Narzędzia”). Dodaj go do `apps.json` na stronie
(i do kopii w repo Paker-Menedzer) **dopiero po pierwszym wydaniu**, bo Menedżer pobiera instalator z GitHub Releases.
Ikonę `shared/icon.png` wgraj na stronę jako `img/qr.png`.

## Biblioteki
- [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) — MIT, Kazuhiko Arase
- [jsQR](https://github.com/cozmo/jsQR) — Apache-2.0, Cozmo Ltd.

„QR Code” jest znakiem towarowym DENSO WAVE INCORPORATED.
Licencja programu: GPL v3.


## Standard

Program trzyma się [standardu programów Paker](https://jkusa87-art.github.io/STANDARD.md): instalator, ikona i animacja, 14 języków, motyw, pasek banerowy.

### Prywatność i czytelność (1.1.8)
Historia jest opcjonalna i domyślnie wyłączona. Zeskanowane dane Wi-Fi nie są zapisywane, a stare wpisy Wi-Fi są usuwane podczas pierwszego uruchomienia. Pozostałe starsze wpisy można usunąć ręcznie. Przed otwarciem adresu skaner pokazuje pełny, znormalizowany cel; nie potwierdza to jego wiarygodności. Nieobsługiwane schematy można skopiować jako tekst. Podgląd jest próbnie odczytywany, jednak przed drukiem należy sprawdzić kod na docelowych czytnikach. Wydanie jest publikowane dopiero po kompilacji wszystkich platform, sprawdzeniu podpisu Androida względem poprzedniego APK i utworzeniu SHA256SUMS.txt.
