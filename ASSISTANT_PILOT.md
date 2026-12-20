# Pilotaż asystenta Paker w QR

Gałąź testowa; bez wydania produkcyjnego i bez zmian mechanizmu aktualizacji ani podpisu produkcyjnego.

- Rdzeń 0.1.0 z [PR #2](https://github.com/jkusa87-art/jkusa87-art.github.io/pull/2), z przypiętego commitu 879170bf1de0bc462244b2a461e2529ca075b381. Klasyczny skrypt stanowi opakowanie tej samej implementacji dla file://, Electron i WebView. Nie pobiera kodu w czasie pracy.
- `shared/assistant-panel.js` to wspólny panel, `shared/qr-assistant.js` to adapter QR, a `shared/app.js` udostępnia wyłącznie funkcje z istniejącego generatora. Ikona 36 px po lewej stronie wspólnego paska, motyw z aplikacji, teksty i polecenia w 14 językach.
- Domyślnie doradca. Polecenia PL: `pomoc`, `otwórz generator`, `utwórz kod: Treść`. Dwa ostatnie wymagają trybu wykonawcy. Tworzenie kodu wymaga potwierdzenia, ponieważ zastępuje tekst generatora. Zapisywanie, udostępnianie i kamera pozostają ręczne. Przewodnik na tym etapie pokazuje instrukcję, nie śledzi jej kolejnych kroków.
- Nie ma jeszcze mikrofonu, mowy ani generatywnego modelu. Żadne dane poleceń nie opuszczają urządzenia. Panel nie zmienia istniejącej polityki sieciowej aplikacji.
- Zasoby wspólne kopiowane do web, desktop i Androida; cache PWA uwzględnia nowe pliki.

## Testy

`node tests/test.js` — regresja QR.

`node --test tests/assistant.test.js` — adapter, wszystkie 14 języków, rzeczywiste kodowanie/dekodowanie tekstu w testowym handlerze, potwierdzenia, stan i nieznane polecenia.

`node tests/assistant-browser.test.js` — test Chromium w trzech językach, jasnym/ciemnym motywie i dwóch rozmiarach okna, wymagany działający Chromium (opcjonalnie CHROMIUM wskazuje plik wykonywalny). Wykonany pomyślnie w GitHub Actions (poprzedni przebieg pilotażu głosowego). Przed scaleniem wykonać test przeglądarkowy oraz ręczną kontrolę interfejsu na Windows i Androidzie, w tym wąski ekran, języki, motywy i klawiaturę. Test adaptera nie zastępuje testu interfejsu.

## Pilotaż głosowy 0.1 (19.12.2026)

Powyższe uwagi o braku mowy i zmian uprawnień dotyczą pierwszego etapu tekstowego. Rozszerzenie wprowadza opcjonalny mikrofon i odpowiedzi głosowe, nadal nie jest generatywną AI.

- Mikrofon włącza użytkownik przyciskiem, nie ma ciągłego nasłuchu ani hasła aktywacji. Rozpoznana końcowa transkrypcja jedynie uzupełnia pole polecenia. Użytkownik sprawdza tekst i naciska Wykonaj. Potwierdzenie ryzykownej akcji pozostaje oddzielne. Zamknięcie panelu, przejście aplikacji w tło lub 30 s limitu zatrzymuje sesję; odpowiedzi głosowe są opt-in na czas otwarcia panelu.
- Web/Electron: tylko SpeechRecognition z processLocally=true i potwierdzonym statusem available dla języka. Nigdy nie uruchamiać zwykłego rozpoznawania chmurowego ani automatycznego pobrania pakietu. TTS wyłącznie głos oznaczony jako localService. Jeśli nie ma lokalnej obsługi, pozostaje tekst. W Electron dostępność wymaga weryfikacji na docelowych systemach; nie gwarantujemy offline STT w Electron.
- Android: `createOnDeviceSpeechRecognizer` (API 31+, Android 12), wyłącznie przy dostępności lokalnej usługi i zgodzie RECORD_AUDIO. Na starszym urządzeniu STT nie działa i nie ma zastępstwa online. Po zgodzie trzeba nacisnąć mikrofon ponownie. TTS wybiera zainstalowany lokalny głos w wybranym języku (bez networkConnectionRequired i notInstalled). Nie dodano INTERNET, nie zmieniono podpisów ani sposobu aktualizacji. Otwarcie nowej sesji/opuszczenie aktywności unieważnia poprzednią. Silniki platformowe raportują lokalność; właściwe działanie na konkretnym urządzeniu należy sprawdzić w trybie samolotowym.
- Wsparcie języków mowy zależy od faktycznie zainstalowanych pakietów, nie od 14 tłumaczeń panelu. Brak języka nie przełącza na inny język ani usługę sieciową. Testy JS używają atrap usług głosowych, nie rzeczywistego mikrofonu.
- `node --test tests/assistant-speech.test.js` testuje lokalność, brak fallback, odmowę zgody, anulowanie, opóźnione zdarzenia, jednorazową transkrypcję, głosy i most Androida.
- Przed scaleniem: test Chromium, kompilacja debug Android, test realnego mikrofonu i TTS (PL/EN) na Android 12+ i Windows, odmowa/odwołanie zgody, brak pakietu, przerwanie sesji, tryb samolotowy. Nie wydawać APK/EXE z niezweryfikowaną funkcją. Workflow pilotażu wyłącznie sprawdza kod i buduje debug, korzysta z podpisu debug, nie korzysta z klucza produkcyjnego i nie publikuje wydań.

Źródła API: https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition/processLocally , https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesisVoice/localService , https://developer.android.com/reference/android/speech/SpeechRecognizer , https://developer.android.com/reference/android/speech/tts/Voice .

## Osobny APK do testów urządzenia

Wariant debug ma pakiet `io.github.jkusa87art.qr.assistantpilot`, nazwę „QR by Paker - AI TEST” i sufiks wersji `-assistant-pilot`. Wariant release zachowuje dotychczasowe ID, etykietę i podpis. Eksport testowy na Androidzie 10+ trafia do Downloads/QR by Paker AI TEST. CI sprawdza pakiet, etykietę, sufiks, brak INTERNET oraz poprawność podpisu, a następnie udostępnia ZIP z APK i SHA-256 w artefaktach przebiegu (30 dni). Podpis debug może się różnić między przebiegami; w razie konfliktu podpisu usuwać wyłącznie aplikację AI TEST po zapisaniu jej testowych danych. Nie wyłączać Play Protect ani nie omijać jego blokad.

### Ręczne testy odbiorcze (Android 12+)

1. APK testowy instaluje się obok wersji produkcyjnej; obie aplikacje działają, dane są oddzielne.
2. Otwórz panel, sprawdź PL i EN oraz jasny i ciemny motyw.
3. Naciśnij mikrofon, odmów zgody; pole tekstowe nadal działa. Następnie włącz zgodę i ponów próbę.
4. Powiedz `pomoc`. Sprawdź transkrypcję; nic nie wykonuje się samoczynnie. Naciśnij Wykonaj. Włącz odpowiedzi głosowe, sprawdź odsłuch.
5. W trybie wykonawcy powiedz `otwórz generator`, a potem `utwórz kod: Treść`. Odrzuć i ponów potwierdzenie; sprawdź, że kod odpowiada treści.
6. Powtórz offline w trybie samolotowym (także bez Wi-Fi) z zainstalowanymi lokalnymi pakietami mowy. Przy braku obsługi mowy sprawdź komunikat i tryb tekstowy.
7. Podczas nasłuchu zamknij panel lub przejdź w tło; mikrofon musi zostać zatrzymany. Sprawdź ponowne otwarcie.
8. Zapisz testowy QR i sprawdź miejsce zapisu. Zanotuj model, wersję systemu, język, wynik, ewentualny błąd bez danych osobowych.

Status: testy sprzętowe oczekują na wykonanie. To nie jest wydanie produkcyjne ani model generatywny.

## Wspólny adapter mowy 0.1.1
Wszystkie cztery kopie skryptu są identyczne z centralnym `assistant-core/assistant-speech.cjs` (commit 18cc9a44d1293582798e12573bbccf2dd547acf3). Nieznany język nie przełącza na angielski, ponowna kontrola local-only po asynchronicznym sprawdzeniu dostępności, anulowanie podczas kontroli i odrzucenie transkrypcji >1024 zarówno w Kotlinie, jak i JS. Bez nadpisywania długiej transkrypcji obciętym poleceniem. Nie zmieniono uprawnień, ID i podpisu ani wersji produkcyjnej. 18 testów JS na atrapach; sprzęt nadal wymaga odbioru.
