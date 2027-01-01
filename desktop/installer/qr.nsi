; Instalator „QR by Paker” – NSIS 3, kodowanie UTF-8
Unicode true
ManifestDPIAware true
!define APPNAME "QR by Paker"
!define EXE "QR by Paker.exe"
!ifndef VERSION
  !define VERSION "1.1.33"
!endif
!ifndef SRCDIR
  !define SRCDIR "dist\win-unpacked"
!endif
!define UNINSTKEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\PakerQR"

!ifdef LEGACY ; 32 bity, Windows 7 i nowsze
OutFile "QR-Windows7.exe"
InstallDir "$PROGRAMFILES32\QR by Paker"
!else
OutFile "QR-Setup-${VERSION}.exe"
InstallDir "$PROGRAMFILES64\QR by Paker"
!endif
InstallDirRegKey HKLM "${UNINSTKEY}" "InstallLocation"
RequestExecutionLevel admin
SetCompressor /SOLID lzma
SetCompressorDictSize 64
VIProductVersion "${VERSION}.0"
VIAddVersionKey "ProductName" "${APPNAME}"
VIAddVersionKey "FileDescription" "Instalator ${APPNAME}"
VIAddVersionKey "FileVersion" "${VERSION}"
VIAddVersionKey "ProductVersion" "${VERSION}"
VIAddVersionKey "LegalCopyright" "Copyright © 2026 PakerSoft (pakersoft.com) – licencja GPL v3"
VIAddVersionKey "CompanyName" "Paker"

!include "MUI2.nsh"
!include "x64.nsh"
!include "FileFunc.nsh"
!include "LogicLib.nsh"
!ifdef LEGACY
  !include "WinVer.nsh"
!endif
!include "nsDialogs.nsh"
!include "skroty.nsh"

!define MUI_ICON "icon.ico"
!define MUI_UNICON "icon.ico"
!define MUI_WELCOMEFINISHPAGE_BITMAP "welcome.bmp"
!define MUI_UNWELCOMEFINISHPAGE_BITMAP "welcome.bmp"
!define MUI_HEADERIMAGE
!define MUI_HEADERIMAGE_RIGHT
!define MUI_HEADERIMAGE_BITMAP "header.bmp"
!define MUI_ABORTWARNING
!define MUI_LANGDLL_REGISTRY_ROOT "HKLM"
!define MUI_LANGDLL_REGISTRY_KEY "Software\Paker\QR"
!define MUI_LANGDLL_REGISTRY_VALUENAME "InstallerLanguage"

!define MUI_WELCOMEPAGE_TITLE "$(T_WELCOME)"
!ifdef LEGACY
  !define MUI_WELCOMEPAGE_TEXT "$(T_WELCOME_TEXT)$\r$\n$\r$\n$(T_WIN7)"
!else
  !define MUI_WELCOMEPAGE_TEXT "$(T_WELCOME_TEXT)"
!endif

!define MUI_PAGE_CUSTOMFUNCTION_SHOW WelcomeAnimShow
!define MUI_PAGE_CUSTOMFUNCTION_LEAVE WelcomeAnimLeave
!insertmacro MUI_PAGE_WELCOME
Page custom LangPageShow LangPageLeave

; ───── animowany ekran powitalny (4 klatki, kolejność tam i z powrotem) ─────
Var AnimIdx
Var AnimImg
Function WelcomeAnimShow
  InitPluginsDir
  File "/oname=$PLUGINSDIR\wa1.bmp" "welcome-1.bmp"
  File "/oname=$PLUGINSDIR\wa2.bmp" "welcome-2.bmp"
  File "/oname=$PLUGINSDIR\wa3.bmp" "welcome-3.bmp"
  File "/oname=$PLUGINSDIR\wa4.bmp" "welcome-4.bmp"
  StrCpy $AnimIdx 0
  StrCpy $AnimImg ""
  ; Play only when Windows allows client-area animation.
  Push $0
  Push $1
  System::Call 'user32::SystemParametersInfoW(i 0x1042, i 0, *i .r0, i 0)i.r1'
  ${If} $1 != 0
  ${AndIf} $0 != 0
    ${NSD_CreateTimer} WelcomeAnimTick 200
  ${EndIf}
  Pop $1
  Pop $0
FunctionEnd
Function WelcomeAnimTick
  Push $0
  IntOp $AnimIdx $AnimIdx + 1
  ${If} $AnimIdx >= 6
    ${NSD_KillTimer} WelcomeAnimTick
    StrCpy $AnimIdx 0
  ${EndIf}
  ${If} $AnimIdx > 3
    IntOp $0 7 - $AnimIdx
  ${Else}
    IntOp $0 $AnimIdx + 1
  ${EndIf}
  ${If} $AnimImg != ""
    ${NSD_FreeImage} $AnimImg
  ${EndIf}
  ${NSD_SetStretchedImage} $mui.WelcomePage.Image "$PLUGINSDIR\wa$0.bmp" $AnimImg
  Pop $0
FunctionEnd
Function WelcomeAnimLeave
  ${NSD_KillTimer} WelcomeAnimTick
FunctionEnd

!insertmacro MUI_PAGE_LICENSE "license.txt"
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES

!define MUI_FINISHPAGE_TITLE "$(T_FINISH)"
!define MUI_FINISHPAGE_TEXT "$(T_FINISH_TEXT)"
!define MUI_FINISHPAGE_RUN ""
!define MUI_FINISHPAGE_RUN_TEXT "$(T_RUN)"
!define MUI_FINISHPAGE_RUN_FUNCTION RunAsUser
!define MUI_PAGE_CUSTOMFUNCTION_SHOW FinishImgShow
!insertmacro MUI_PAGE_FINISH

!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES

!define LP_FULL
!insertmacro MUI_LANGUAGE "English"
!insertmacro MUI_LANGUAGE "Polish"
!insertmacro MUI_LANGUAGE "German"
!insertmacro MUI_LANGUAGE "French"
!insertmacro MUI_LANGUAGE "Spanish"
!insertmacro MUI_LANGUAGE "Italian"
!insertmacro MUI_LANGUAGE "PortugueseBR"
!insertmacro MUI_LANGUAGE "Dutch"
!insertmacro MUI_LANGUAGE "Czech"
!insertmacro MUI_LANGUAGE "Slovak"
!insertmacro MUI_LANGUAGE "Ukrainian"
!insertmacro MUI_LANGUAGE "Russian"
!insertmacro MUI_LANGUAGE "Turkish"
!insertmacro MUI_LANGUAGE "SimpChinese"
!include "langpage.nsh"
!ifdef LEGACY
  !include "win7.nsh"
!endif
!insertmacro MUI_RESERVEFILE_LANGDLL

LangString APPTITLE ${LANG_POLISH} "QR Skaner i Generator by Paker"
LangString APPTITLE ${LANG_ENGLISH} "QR Scanner and Generator by Paker"
Name "$(APPTITLE)"
BrandingText "$(APPTITLE) ${VERSION}"
LangString T_WELCOME ${LANG_POLISH} "QR Skaner i Generator by Paker"
LangString T_WELCOME ${LANG_ENGLISH} "QR Scanner and Generator by Paker"
LangString T_WELCOME_TEXT ${LANG_POLISH} "Darmowy skaner i generator kodów QR z rodziny programów Paker – bez konta.$\r$\n$\r$\nSkanuje kody kamerą, ze zdjęcia lub z ekranu i tworzy własne kody: link, Wi-Fi, kontakt, SMS i inne.$\r$\n$\r$\nKliknij Dalej, aby kontynuować."
LangString T_WELCOME_TEXT ${LANG_ENGLISH} "A free QR code scanner and generator from the Paker family of programs – no account needed.$\r$\n$\r$\nIt scans codes with the camera, from a picture or from the screen, and creates your own codes: link, Wi-Fi, contact, SMS and more.$\r$\n$\r$\nClick Next to continue."
LangString T_FINISH ${LANG_POLISH} "Gotowe"
LangString T_FINISH ${LANG_ENGLISH} "Done"
LangString T_FINISH_TEXT ${LANG_POLISH} "QR Skaner i Generator by Paker jest zainstalowany.$\r$\n$\r$\nProgram niczego nie wysyła z Twojego komputera. Kamera jest używana tylko podczas skanowania."
LangString T_FINISH_TEXT ${LANG_ENGLISH} "QR Scanner and Generator by Paker is installed.$\r$\n$\r$\nThe program sends nothing from your computer. The camera is used only while scanning."
LangString T_RUN ${LANG_POLISH} "Uruchom QR Skaner i Generator by Paker"
LangString T_RUN ${LANG_ENGLISH} "Run QR Scanner and Generator by Paker"
LangString M_X64 ${LANG_POLISH} "Ten program wymaga 64-bitowego Windows 10 lub 11."
LangString M_X64 ${LANG_ENGLISH} "This program requires 64-bit Windows 10 or 11."
LangString M_SHORTCUT ${LANG_POLISH} "Skaner i generator kodów QR"
LangString M_SHORTCUT ${LANG_ENGLISH} "QR code scanner and generator"

LangString APPTITLE ${LANG_GERMAN} "QR-Scanner und -Generator by Paker"
LangString T_WELCOME ${LANG_GERMAN} "QR-Scanner und -Generator by Paker"
LangString T_WELCOME_TEXT ${LANG_GERMAN} "Kostenloser QR-Code-Scanner und -Generator aus der Paker-Familie – ohne Konto.$\r$\n$\r$\nLiest Codes mit der Kamera, aus Bildern oder vom Bildschirm und erstellt eigene: Link, WLAN, Kontakt, SMS und mehr.$\r$\n$\r$\nKlicken Sie auf Weiter."
LangString T_FINISH ${LANG_GERMAN} "Fertig"
LangString T_FINISH_TEXT ${LANG_GERMAN} "QR-Scanner und -Generator by Paker wurde installiert.$\r$\n$\r$\nDas Programm sendet nichts von Ihrem Computer. Die Kamera wird nur beim Scannen verwendet."
LangString T_RUN ${LANG_GERMAN} "QR-Scanner und -Generator by Paker starten"
LangString M_X64 ${LANG_GERMAN} "Dieses Programm benötigt Windows 10 oder 11 (64 Bit)."
LangString M_SHORTCUT ${LANG_GERMAN} "QR-Code-Scanner und -Generator"
LangString APPTITLE ${LANG_FRENCH} "Scanner et générateur QR by Paker"
LangString T_WELCOME ${LANG_FRENCH} "Scanner et générateur QR by Paker"
LangString T_WELCOME_TEXT ${LANG_FRENCH} "Lecteur et générateur de codes QR gratuit de la famille Paker – sans compte.$\r$\n$\r$\nIl lit les codes avec la caméra, depuis une image ou l’écran et crée les vôtres : lien, Wi-Fi, contact, SMS, etc.$\r$\n$\r$\nCliquez sur Suivant pour continuer."
LangString T_FINISH ${LANG_FRENCH} "Terminé"
LangString T_FINISH_TEXT ${LANG_FRENCH} "Scanner et générateur QR by Paker est installé.$\r$\n$\r$\nLe programme n’envoie rien depuis votre ordinateur. La caméra ne sert que pendant la lecture."
LangString T_RUN ${LANG_FRENCH} "Lancer Scanner et générateur QR by Paker"
LangString M_X64 ${LANG_FRENCH} "Ce programme nécessite Windows 10 ou 11 en 64 bits."
LangString M_SHORTCUT ${LANG_FRENCH} "Lecteur et générateur de codes QR"
LangString APPTITLE ${LANG_SPANISH} "Escáner y generador QR by Paker"
LangString T_WELCOME ${LANG_SPANISH} "Escáner y generador QR by Paker"
LangString T_WELCOME_TEXT ${LANG_SPANISH} "Lector y generador de códigos QR gratuito de la familia Paker, sin cuenta.$\r$\n$\r$\nLee códigos con la cámara, desde una imagen o la pantalla y crea los tuyos: enlace, Wi-Fi, contacto, SMS y más.$\r$\n$\r$\nHaz clic en Siguiente para continuar."
LangString T_FINISH ${LANG_SPANISH} "Listo"
LangString T_FINISH_TEXT ${LANG_SPANISH} "Escáner y generador QR by Paker está instalado.$\r$\n$\r$\nEl programa no envía nada desde tu equipo. La cámara solo se usa al escanear."
LangString T_RUN ${LANG_SPANISH} "Ejecutar Escáner y generador QR by Paker"
LangString M_X64 ${LANG_SPANISH} "Este programa requiere Windows 10 u 11 de 64 bits."
LangString M_SHORTCUT ${LANG_SPANISH} "Lector y generador de códigos QR"
LangString APPTITLE ${LANG_ITALIAN} "Scanner e generatore QR by Paker"
LangString T_WELCOME ${LANG_ITALIAN} "Scanner e generatore QR by Paker"
LangString T_WELCOME_TEXT ${LANG_ITALIAN} "Lettore e generatore gratuito di codici QR della famiglia Paker, senza account.$\r$\n$\r$\nLegge i codici con la fotocamera, da un’immagine o dallo schermo e crea i tuoi: link, Wi-Fi, contatto, SMS e altro.$\r$\n$\r$\nFai clic su Avanti per continuare."
LangString T_FINISH ${LANG_ITALIAN} "Fine"
LangString T_FINISH_TEXT ${LANG_ITALIAN} "Scanner e generatore QR by Paker è installato.$\r$\n$\r$\nIl programma non invia nulla dal computer. La fotocamera si usa solo durante la scansione."
LangString T_RUN ${LANG_ITALIAN} "Avvia Scanner e generatore QR by Paker"
LangString M_X64 ${LANG_ITALIAN} "Questo programma richiede Windows 10 o 11 a 64 bit."
LangString M_SHORTCUT ${LANG_ITALIAN} "Lettore e generatore di codici QR"
LangString APPTITLE ${LANG_PORTUGUESEBR} "Leitor e gerador de QR by Paker"
LangString T_WELCOME ${LANG_PORTUGUESEBR} "Leitor e gerador de QR by Paker"
LangString T_WELCOME_TEXT ${LANG_PORTUGUESEBR} "Leitor e gerador de códigos QR gratuito da família Paker – sem conta.$\r$\n$\r$\nLê códigos com a câmera, de uma imagem ou da tela e cria os seus: link, Wi-Fi, contato, SMS e mais.$\r$\n$\r$\nClique em Avançar para continuar."
LangString T_FINISH ${LANG_PORTUGUESEBR} "Concluído"
LangString T_FINISH_TEXT ${LANG_PORTUGUESEBR} "Leitor e gerador de QR by Paker foi instalado.$\r$\n$\r$\nO programa não envia nada do seu computador. A câmera só é usada durante a leitura."
LangString T_RUN ${LANG_PORTUGUESEBR} "Executar Leitor e gerador de QR by Paker"
LangString M_X64 ${LANG_PORTUGUESEBR} "Este programa requer Windows 10 ou 11 de 64 bits."
LangString M_SHORTCUT ${LANG_PORTUGUESEBR} "Leitor e gerador de códigos QR"
LangString APPTITLE ${LANG_DUTCH} "QR-scanner en -generator by Paker"
LangString T_WELCOME ${LANG_DUTCH} "QR-scanner en -generator by Paker"
LangString T_WELCOME_TEXT ${LANG_DUTCH} "Gratis QR-codescanner en -maker uit de Paker-familie – zonder account.$\r$\n$\r$\nScant codes met de camera, uit een afbeelding of van het scherm en maakt eigen codes: link, wifi, contact, sms en meer.$\r$\n$\r$\nKlik op Volgende om door te gaan."
LangString T_FINISH ${LANG_DUTCH} "Klaar"
LangString T_FINISH_TEXT ${LANG_DUTCH} "QR-scanner en -generator by Paker is geïnstalleerd.$\r$\n$\r$\nHet programma verzendt niets van uw computer. De camera wordt alleen tijdens het scannen gebruikt."
LangString T_RUN ${LANG_DUTCH} "QR-scanner en -generator by Paker starten"
LangString M_X64 ${LANG_DUTCH} "Dit programma vereist 64-bits Windows 10 of 11."
LangString M_SHORTCUT ${LANG_DUTCH} "QR-codescanner en -maker"
LangString APPTITLE ${LANG_CZECH} "Skener a generátor QR by Paker"
LangString T_WELCOME ${LANG_CZECH} "Skener a generátor QR by Paker"
LangString T_WELCOME_TEXT ${LANG_CZECH} "Bezplatná čtečka a generátor QR kódů z rodiny Paker – bez účtu.$\r$\n$\r$\nČte kódy kamerou, z obrázku nebo z obrazovky a vytváří vlastní: odkaz, Wi-Fi, kontakt, SMS a další.$\r$\n$\r$\nPokračujte tlačítkem Další."
LangString T_FINISH ${LANG_CZECH} "Hotovo"
LangString T_FINISH_TEXT ${LANG_CZECH} "Skener a generátor QR by Paker je nainstalován.$\r$\n$\r$\nProgram z vašeho počítače nic neodesílá. Kamera se používá jen při skenování."
LangString T_RUN ${LANG_CZECH} "Spustit Skener a generátor QR by Paker"
LangString M_X64 ${LANG_CZECH} "Tento program vyžaduje 64bitový Windows 10 nebo 11."
LangString M_SHORTCUT ${LANG_CZECH} "Čtečka a generátor QR kódů"
LangString APPTITLE ${LANG_SLOVAK} "Skener a generátor QR by Paker"
LangString T_WELCOME ${LANG_SLOVAK} "Skener a generátor QR by Paker"
LangString T_WELCOME_TEXT ${LANG_SLOVAK} "Bezplatná čítačka a generátor QR kódov z rodiny Paker – bez účtu.$\r$\n$\r$\nČíta kódy kamerou, z obrázka alebo z obrazovky a vytvára vlastné: odkaz, Wi-Fi, kontakt, SMS a ďalšie.$\r$\n$\r$\nPokračujte tlačidlom Ďalej."
LangString T_FINISH ${LANG_SLOVAK} "Hotovo"
LangString T_FINISH_TEXT ${LANG_SLOVAK} "Skener a generátor QR by Paker je nainštalovaný.$\r$\n$\r$\nProgram z vášho počítača nič neodosiela. Kamera sa používa len pri skenovaní."
LangString T_RUN ${LANG_SLOVAK} "Spustiť Skener a generátor QR by Paker"
LangString M_X64 ${LANG_SLOVAK} "Tento program vyžaduje 64-bitový Windows 10 alebo 11."
LangString M_SHORTCUT ${LANG_SLOVAK} "Čítačka a generátor QR kódov"
LangString APPTITLE ${LANG_UKRAINIAN} "Сканер і генератор QR by Paker"
LangString T_WELCOME ${LANG_UKRAINIAN} "Сканер і генератор QR by Paker"
LangString T_WELCOME_TEXT ${LANG_UKRAINIAN} "Безкоштовний сканер і генератор QR-кодів родини Paker – без облікового запису.$\r$\n$\r$\nЗчитує коди камерою, із зображення чи з екрана та створює власні: посилання, Wi-Fi, контакт, SMS тощо.$\r$\n$\r$\nНатисніть «Далі», щоб продовжити."
LangString T_FINISH ${LANG_UKRAINIAN} "Готово"
LangString T_FINISH_TEXT ${LANG_UKRAINIAN} "Сканер і генератор QR by Paker встановлено.$\r$\n$\r$\nПрограма нічого не надсилає з вашого комп’ютера. Камера використовується лише під час сканування."
LangString T_RUN ${LANG_UKRAINIAN} "Запустити Сканер і генератор QR by Paker"
LangString M_X64 ${LANG_UKRAINIAN} "Для програми потрібна 64-бітна Windows 10 або 11."
LangString M_SHORTCUT ${LANG_UKRAINIAN} "Сканер і генератор QR-кодів"
LangString APPTITLE ${LANG_RUSSIAN} "Сканер и генератор QR by Paker"
LangString T_WELCOME ${LANG_RUSSIAN} "Сканер и генератор QR by Paker"
LangString T_WELCOME_TEXT ${LANG_RUSSIAN} "Бесплатный сканер и генератор QR-кодов семейства Paker – без учётной записи.$\r$\n$\r$\nСчитывает коды камерой, из изображения или с экрана и создаёт свои: ссылка, Wi-Fi, контакт, SMS и другое.$\r$\n$\r$\nНажмите «Далее», чтобы продолжить."
LangString T_FINISH ${LANG_RUSSIAN} "Готово"
LangString T_FINISH_TEXT ${LANG_RUSSIAN} "Сканер и генератор QR by Paker установлен.$\r$\n$\r$\nПрограмма ничего не отправляет с вашего компьютера. Камера используется только при сканировании."
LangString T_RUN ${LANG_RUSSIAN} "Запустить Сканер и генератор QR by Paker"
LangString M_X64 ${LANG_RUSSIAN} "Для программы нужна 64-разрядная Windows 10 или 11."
LangString M_SHORTCUT ${LANG_RUSSIAN} "Сканер и генератор QR-кодов"
LangString APPTITLE ${LANG_TURKISH} "QR Tarayıcı ve Oluşturucu by Paker"
LangString T_WELCOME ${LANG_TURKISH} "QR Tarayıcı ve Oluşturucu by Paker"
LangString T_WELCOME_TEXT ${LANG_TURKISH} "Paker ailesinden ücretsiz QR kod tarayıcı ve oluşturucu – hesap gerekmez.$\r$\n$\r$\nKodları kamerayla, resimden veya ekrandan okur ve kendi kodlarınızı oluşturur: bağlantı, Wi-Fi, kişi, SMS ve daha fazlası.$\r$\n$\r$\nDevam etmek için İleri’ye tıklayın."
LangString T_FINISH ${LANG_TURKISH} "Bitti"
LangString T_FINISH_TEXT ${LANG_TURKISH} "QR Tarayıcı ve Oluşturucu by Paker kuruldu.$\r$\n$\r$\nProgram bilgisayarınızdan hiçbir şey göndermez. Kamera yalnızca tarama sırasında kullanılır."
LangString T_RUN ${LANG_TURKISH} "QR Tarayıcı ve Oluşturucu by Paker uygulamasını çalıştır"
LangString M_X64 ${LANG_TURKISH} "Bu program 64 bit Windows 10 veya 11 gerektirir."
LangString M_SHORTCUT ${LANG_TURKISH} "QR kod tarayıcı ve oluşturucu"
LangString APPTITLE ${LANG_SIMPCHINESE} "二维码扫描与生成 by Paker"
LangString T_WELCOME ${LANG_SIMPCHINESE} "二维码扫描与生成 by Paker"
LangString T_WELCOME_TEXT ${LANG_SIMPCHINESE} "Paker 系列免费二维码扫描与生成工具,无需账号。$\r$\n$\r$\n可用摄像头、图片或屏幕扫描二维码,并生成链接、Wi-Fi、联系人、短信等二维码。$\r$\n$\r$\n点击“下一步”继续。"
LangString T_FINISH ${LANG_SIMPCHINESE} "完成"
LangString T_FINISH_TEXT ${LANG_SIMPCHINESE} "二维码扫描与生成 by Paker 已安装。$\r$\n$\r$\n本程序不会从您的电脑发送任何内容。摄像头仅在扫描时使用。"
LangString T_RUN ${LANG_SIMPCHINESE} "运行 二维码扫描与生成 by Paker"
LangString M_X64 ${LANG_SIMPCHINESE} "本程序需要 64 位 Windows 10 或 11。"
LangString M_SHORTCUT ${LANG_SIMPCHINESE} "二维码扫描与生成"

; Uruchomienie programu na koncie użytkownika (bez uprawnień administratora) – przez Eksploratora.
Function RunAsUser
  Exec '"$WINDIR\explorer.exe" "$INSTDIR\${EXE}"'
FunctionEnd

Var FinImg
Function FinishImgShow
  InitPluginsDir
  File "/oname=$PLUGINSDIR\fin.bmp" "welcome.bmp"
  ${NSD_SetStretchedImage} $mui.FinishPage.Image "$PLUGINSDIR\fin.bmp" $FinImg
FunctionEnd

Section "Program" SecMain
  SectionIn RO
  SetShellVarContext all
  ; zamknij działającą wersję (aktualizacja)
  nsExec::Exec 'taskkill /im "${EXE}" /f'
  Sleep 400
  ; folder instalacji zawsze kończy się na „QR by Paker” – odinstalowanie nie usunie cudzych plików
  ${GetFileName} "$INSTDIR" $0
  ${If} $0 != "QR by Paker"
    StrCpy $INSTDIR "$INSTDIR\QR by Paker"
  ${EndIf}
!ifdef LEGACY
  !insertmacro PakerInnaKopia "${UNINSTKEY}"
!endif
  SetOutPath "$INSTDIR"
  ; stary interfejs usuwany, by nie zostały nieużywane pliki po aktualizacji
  Delete "$INSTDIR\Uninstall QR by Paker.exe"
  Delete "$DESKTOP\QR by Paker.lnk"
  File /r /x "*.pdb" "${SRCDIR}\*.*"
  File "license.txt"
  WriteUninstaller "$INSTDIR\Odinstaluj.exe"

  WriteRegStr HKLM "Software\Microsoft\Windows\CurrentVersion\App Paths\${EXE}" "" "$INSTDIR\${EXE}"
  Delete "$SMPROGRAMS\QR by Paker.lnk"
  Delete "$SMPROGRAMS\QR Skaner i Generator by Paker.lnk"
  Delete "$SMPROGRAMS\QR Scanner and Generator by Paker.lnk"
  Delete "$SMPROGRAMS\QR-Scanner und -Generator by Paker.lnk"
  Delete "$SMPROGRAMS\Scanner et générateur QR by Paker.lnk"
  Delete "$SMPROGRAMS\Escáner y generador QR by Paker.lnk"
  Delete "$SMPROGRAMS\Scanner e generatore QR by Paker.lnk"
  Delete "$SMPROGRAMS\Leitor e gerador de QR by Paker.lnk"
  Delete "$SMPROGRAMS\QR-scanner en -generator by Paker.lnk"
  Delete "$SMPROGRAMS\Skener a generátor QR by Paker.lnk"
  Delete "$SMPROGRAMS\Skener a generátor QR by Paker.lnk"
  Delete "$SMPROGRAMS\Сканер і генератор QR by Paker.lnk"
  Delete "$SMPROGRAMS\Сканер и генератор QR by Paker.lnk"
  Delete "$SMPROGRAMS\QR Tarayıcı ve Oluşturucu by Paker.lnk"
  Delete "$SMPROGRAMS\二维码扫描与生成 by Paker.lnk"
  CreateShortCut "$SMPROGRAMS\$(APPTITLE).lnk" "$INSTDIR\${EXE}" "" "$INSTDIR\${EXE}" 0 SW_SHOWNORMAL "" "$(M_SHORTCUT)"

  WriteRegStr HKLM "${UNINSTKEY}" "DisplayName" "$(APPTITLE)"
  WriteRegStr HKLM "${UNINSTKEY}" "DisplayIcon" "$INSTDIR\${EXE},0"
  WriteRegStr HKLM "${UNINSTKEY}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKLM "${UNINSTKEY}" "Publisher" "pakersoft.com"
  WriteRegStr HKLM "${UNINSTKEY}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKLM "${UNINSTKEY}" "UninstallString" '"$INSTDIR\Odinstaluj.exe"'
  WriteRegStr HKLM "${UNINSTKEY}" "QuietUninstallString" '"$INSTDIR\Odinstaluj.exe" /S'
  WriteRegDWORD HKLM "${UNINSTKEY}" "NoModify" 1
  WriteRegDWORD HKLM "${UNINSTKEY}" "NoRepair" 1
  ${GetSize} "$INSTDIR" "/S=0K" $0 $1 $2
  WriteRegDWORD HKLM "${UNINSTKEY}" "EstimatedSize" "$0"

  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)'
SectionEnd

; po cichej aktualizacji z programu (/S /RUN) – uruchom nową wersję na koncie użytkownika
Function .onInstSuccess
  ${GetParameters} $R0
  ClearErrors
  ${GetOptions} $R0 "/RUN" $R1
  ${IfNot} ${Errors}
    Exec '"$WINDIR\explorer.exe" "$INSTDIR\${EXE}"'
  ${EndIf}
FunctionEnd

Function .onInit
  Call LangParse
!ifdef LEGACY
  ${IfNot} ${AtLeastWin7}
    MessageBox MB_ICONSTOP "$(M_WIN7)"
    Abort
  ${EndIf}
  ${If} ${RunningX64} ; ten sam wpis co wydanie 64-bitowe, żeby widział go Menedżer
    SetRegView 64
  ${EndIf}
!else
  ${IfNot} ${RunningX64}
    MessageBox MB_ICONSTOP "$(M_X64)"
    Abort
  ${EndIf}
  SetRegView 64
!endif
FunctionEnd

Function un.onInit
  !insertmacro MUI_UNGETLANGUAGE
  ${If} ${RunningX64}
    SetRegView 64
  ${EndIf}
FunctionEnd

Section "Uninstall"
  SetShellVarContext all
  nsExec::Exec 'taskkill /im "${EXE}" /f'
  Sleep 300
  DeleteRegKey HKLM "Software\Microsoft\Windows\CurrentVersion\App Paths\${EXE}"
  DeleteRegKey HKLM "Software\Paker\QR"
  !insertmacro PakerUsunSkroty "$INSTDIR\${EXE}" all
  Delete "$SMPROGRAMS\QR by Paker.lnk"
  Delete "$SMPROGRAMS\QR Skaner i Generator by Paker.lnk"
  Delete "$SMPROGRAMS\QR Scanner and Generator by Paker.lnk"
  Delete "$SMPROGRAMS\QR-Scanner und -Generator by Paker.lnk"
  Delete "$SMPROGRAMS\Scanner et générateur QR by Paker.lnk"
  Delete "$SMPROGRAMS\Escáner y generador QR by Paker.lnk"
  Delete "$SMPROGRAMS\Scanner e generatore QR by Paker.lnk"
  Delete "$SMPROGRAMS\Leitor e gerador de QR by Paker.lnk"
  Delete "$SMPROGRAMS\QR-scanner en -generator by Paker.lnk"
  Delete "$SMPROGRAMS\Skener a generátor QR by Paker.lnk"
  Delete "$SMPROGRAMS\Skener a generátor QR by Paker.lnk"
  Delete "$SMPROGRAMS\Сканер і генератор QR by Paker.lnk"
  Delete "$SMPROGRAMS\Сканер и генератор QR by Paker.lnk"
  Delete "$SMPROGRAMS\QR Tarayıcı ve Oluşturucu by Paker.lnk"
  Delete "$SMPROGRAMS\二维码扫描与生成 by Paker.lnk"
  !include "uninstall-files.nsh"
  Delete "$INSTDIR\license.txt"
  Delete "$INSTDIR\Odinstaluj.exe"
  RMDir "$INSTDIR"
  DeleteRegKey HKLM "${UNINSTKEY}"
  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)'
SectionEnd
