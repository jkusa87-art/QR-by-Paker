# Pilotaż asystenta Paker w QR

Gałąź testowa; bez wydania i bez zmian numeru wersji, podpisu, uprawnień, mechanizmu aktualizacji czy instalatora.

- Rdzeń 0.1.0 z [PR #2](https://github.com/jkusa87-art/jkusa87-art.github.io/pull/2), z przypiętego commitu 879170bf1de0bc462244b2a461e2529ca075b381. Klasyczny skrypt stanowi opakowanie tej samej implementacji dla file://, Electron i WebView. Nie pobiera kodu w czasie pracy.
- `shared/assistant-panel.js` to wspólny panel, `shared/qr-assistant.js` to adapter QR, a `shared/app.js` udostępnia wyłącznie funkcje z istniejącego generatora. Ikona 36 px po lewej stronie wspólnego paska, motyw z aplikacji, teksty i polecenia w 14 językach.
- Domyślnie doradca. Polecenia PL: `pomoc`, `otwórz generator`, `utwórz kod: Treść`. Dwa ostatnie wymagają trybu wykonawcy. Tworzenie kodu wymaga potwierdzenia, ponieważ zastępuje tekst generatora. Zapisywanie, udostępnianie i kamera pozostają ręczne. Przewodnik na tym etapie pokazuje instrukcję, nie śledzi jej kolejnych kroków.
- Nie ma jeszcze mikrofonu, mowy ani generatywnego modelu. Żadne dane poleceń nie opuszczają urządzenia. Panel nie zmienia istniejącej polityki sieciowej aplikacji.
- Zasoby wspólne kopiowane do web, desktop i Androida; cache PWA uwzględnia nowe pliki.

## Testy

`node tests/test.js` — regresja QR.

`node --test tests/assistant.test.js` — adapter, wszystkie 14 języków, rzeczywiste kodowanie/dekodowanie tekstu w testowym handlerze, potwierdzenia, stan i nieznane polecenia.

`node tests/assistant-browser.test.js` — test Chromium w trzech językach, jasnym/ciemnym motywie i dwóch rozmiarach okna, wymagany działający Chromium (opcjonalnie CHROMIUM wskazuje plik wykonywalny). Nie został wykonany pomyślnie w środowisku roboczym z powodu braku binarnego Chromium. Przed scaleniem wykonać test przeglądarkowy oraz ręczną kontrolę interfejsu na Windows i Androidzie, w tym wąski ekran, języki, motywy i klawiaturę. Test adaptera nie zastępuje testu interfejsu.
