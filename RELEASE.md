## QR by Paker 1.1.11

### PL
- Techniczne przygotowanie pakietu MSIX do Microsoft Store: stały identyfikator, walidacja zawartości i wersji, SHA-256. Pakiet testowy trafia wyłącznie do artefaktów CI, nie jest instalatorem do dystrybucji bezpośredniej.
- Ponowna kontrola sum SHA-256 po pobraniu plików wydania roboczego przed publikacją. Bez zmiany podpisu APK i funkcji programu.

### EN
- Technical preparation of a Microsoft Store MSIX: stable identity, package contents and version validation, SHA-256. The unsigned candidate is a CI artifact only, not a direct distribution installer.
- Recheck SHA-256 after downloading draft release files before publication. Android signing and application functionality unchanged.
