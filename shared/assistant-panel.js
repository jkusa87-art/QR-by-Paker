/* Paker — wspólny panel tekstowy asystenta. Adapter aplikacji przekazuje wyłącznie funkcje zaufane. */
(function () {
  'use strict';
  // title, close, mode, advisor, guide, executor, command, run, confirm, cancel, unknown, denied, error, done, local
  const strings = {
    pl:['Asystent Paker','Zamknij','Tryb','Doradca','Przewodnik','Wykonawca','Polecenie','Wykonaj','Potwierdź','Anuluj','Nie rozpoznano polecenia lub brakuje danych.','Operacja niedostępna. Sprawdź tryb lub ponów polecenie.','Nie udało się wykonać operacji.','Gotowe.','Pilotaż tekstowy • offline'],
    en:['Paker Assistant','Close','Mode','Advisor','Guide','Executor','Command','Run','Confirm','Cancel','Unknown command or missing data.','Action unavailable. Check the mode or try again.','The action failed.','Done.','Text pilot • offline'],
    de:['Paker-Assistent','Schließen','Modus','Berater','Anleitung','Ausführen','Befehl','Start','Bestätigen','Abbrechen','Unbekannter Befehl oder fehlende Daten.','Aktion nicht verfügbar. Modus prüfen oder erneut versuchen.','Aktion fehlgeschlagen.','Fertig.','Textpilot • offline'],
    fr:['Assistant Paker','Fermer','Mode','Conseiller','Guide','Exécution','Commande','Exécuter','Confirmer','Annuler','Commande inconnue ou données manquantes.','Action indisponible. Vérifiez le mode ou réessayez.','Échec de l’action.','Terminé.','Pilote texte • hors ligne'],
    es:['Asistente Paker','Cerrar','Modo','Asesor','Guía','Ejecutor','Comando','Ejecutar','Confirmar','Cancelar','Comando desconocido o datos incompletos.','Acción no disponible. Comprueba el modo o inténtalo otra vez.','La acción falló.','Listo.','Piloto de texto • sin conexión'],
    it:['Assistente Paker','Chiudi','Modalità','Consulente','Guida','Esecuzione','Comando','Esegui','Conferma','Annulla','Comando sconosciuto o dati mancanti.','Azione non disponibile. Controlla la modalità o riprova.','Azione non riuscita.','Fatto.','Pilota testuale • offline'],
    pt:['Assistente Paker','Fechar','Modo','Conselheiro','Guia','Executor','Comando','Executar','Confirmar','Cancelar','Comando desconhecido ou dados em falta.','Ação indisponível. Verifique o modo ou tente novamente.','A ação falhou.','Concluído.','Piloto de texto • offline'],
    nl:['Paker-assistent','Sluiten','Modus','Adviseur','Gids','Uitvoerder','Opdracht','Uitvoeren','Bevestigen','Annuleren','Onbekende opdracht of ontbrekende gegevens.','Actie niet beschikbaar. Controleer de modus of probeer opnieuw.','Actie mislukt.','Gereed.','Tekstpilot • offline'],
    cs:['Asistent Paker','Zavřít','Režim','Poradce','Průvodce','Vykonavatel','Příkaz','Spustit','Potvrdit','Zrušit','Neznámý příkaz nebo chybějící údaje.','Akce není dostupná. Zkontrolujte režim nebo to zkuste znovu.','Akce se nezdařila.','Hotovo.','Textový pilot • offline'],
    sk:['Asistent Paker','Zavrieť','Režim','Poradca','Sprievodca','Vykonávateľ','Príkaz','Spustiť','Potvrdiť','Zrušiť','Neznámy príkaz alebo chýbajúce údaje.','Akcia nie je dostupná. Skontrolujte režim alebo skúste znova.','Akcia zlyhala.','Hotovo.','Textový pilot • offline'],
    uk:['Асистент Paker','Закрити','Режим','Порадник','Посібник','Виконавець','Команда','Виконати','Підтвердити','Скасувати','Невідома команда або бракує даних.','Дія недоступна. Перевірте режим або повторіть спробу.','Не вдалося виконати дію.','Готово.','Текстовий пілот • офлайн'],
    ru:['Помощник Paker','Закрыть','Режим','Советник','Руководство','Исполнитель','Команда','Выполнить','Подтвердить','Отмена','Неизвестная команда или отсутствуют данные.','Действие недоступно. Проверьте режим или повторите попытку.','Не удалось выполнить действие.','Готово.','Текстовый пилот • офлайн'],
    tr:['Paker Asistanı','Kapat','Mod','Danışman','Rehber','Uygulayıcı','Komut','Çalıştır','Onayla','İptal','Bilinmeyen komut veya eksik veri.','İşlem kullanılamıyor. Modu kontrol edin veya tekrar deneyin.','İşlem başarısız.','Tamam.','Metin pilotu • çevrimdışı'],
    zh:['Paker 助手','关闭','模式','顾问','向导','执行','命令','运行','确认','取消','未知命令或缺少数据。','操作不可用。请检查模式或重试。','操作失败。','完成。','文本试用 • 离线']
  };
  function mount({locale, controller, examples, parse, describeResult}) {
    const s = strings[locale] || strings.en;
    const el = (tag, id, text) => {const e=document.createElement(tag); if(id)e.id=id;if(text)e.textContent=text;return e;};
    const button=(id,text)=>{const b=el('button',id,text);b.type='button';b.className='btn';return b;};
    const toggle=button('paker-assistant-toggle','');toggle.setAttribute('aria-label',s[0]);toggle.title=s[0];toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-controls','paker-assistant');
    toggle.innerHTML='<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="7" width="16" height="13" rx="3"/><path d="M12 7V3M10 3h4M8 16h8M2 12v4M22 12v4"/><circle cx="8.5" cy="11.5" r=".8"/><circle cx="15.5" cy="11.5" r=".8"/></svg>';
    const section=el('section','paker-assistant');section.hidden=true;section.setAttribute('aria-labelledby','paker-assistant-title');
    const head=el('div');head.className='pa-head';const title=el('strong','paker-assistant-title',s[0]);const close=button('pa-close',s[1]);head.append(title,close);
    const note=el('p',null,s[14]);note.className='pa-note';
    const modeLabel=el('label',null,s[2]);modeLabel.htmlFor='pa-mode';const mode=el('select','pa-mode');['advisor','guide','executor'].forEach((m,i)=>{const o=el('option',null,s[3+i]);o.value=m;mode.append(o);});
    const form=el('form','pa-form');const commandLabel=el('label',null,s[6]);commandLabel.htmlFor='pa-command';const input=el('input','pa-command');input.type='text';input.maxLength=1024;input.autocomplete='off';input.spellcheck=false;input.placeholder=examples[0];
    const run=button('pa-run',s[7]);run.type='submit';form.append(commandLabel,input,run);
    const hints=el('div');hints.className='pa-hints';examples.forEach(t=>{const b=button(null,t);b.addEventListener('click',()=>{clearPlan();input.value=t;input.focus();});hints.append(b);});
    const status=el('p','pa-status');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
    const confirmArea=el('div','pa-confirm-area');confirmArea.hidden=true;const summary=el('p','pa-summary');const confirm=button('pa-confirm',s[8]);const cancel=button('pa-cancel',s[9]);confirmArea.append(summary,confirm,cancel);
    section.append(head,note,modeLabel,mode,form,hints,status,confirmArea);
    let pending=null, running=false, serial=0;
    function clearPlan(){if(pending)controller.host.cancel(pending.planId);pending=null;confirmArea.hidden=true;summary.textContent='';}
    function result(r){status.textContent=describeResult(r)||({needsInput:s[10],needsConfirmation:s[10],unavailable:s[11],failed:s[12],cancelled:s[9],success:s[13],partial:s[12]}[r?.status]||s[12]);}
    function setBusy(b){running=b;input.disabled=b;run.disabled=b;mode.disabled=b;confirm.disabled=b;}
    function visible(open){section.hidden=!open;toggle.setAttribute('aria-expanded',String(open));if(open){controller.host.setEnabled(true);input.focus();}else{clearPlan();controller.host.setEnabled(false);input.value='';status.textContent='';toggle.focus();}}
    toggle.addEventListener('click',()=>visible(section.hidden));close.addEventListener('click',()=>visible(false));section.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();visible(false);}});
    mode.addEventListener('change',()=>{clearPlan();controller.host.setMode(mode.value);status.textContent='';});
    input.addEventListener('input',clearPlan);
    form.addEventListener('submit',async e=>{e.preventDefault();if(running)return;clearPlan();status.textContent='';const parsed=parse(input.value);const intent=controller.interpret(parsed.phrase,locale,'ui-'+(++serial),parsed.parameters);if(!intent.actionId){result(intent);return;}const p=controller.propose(intent);if(!p.plan){result(p);return;}if(p.plan.risk==='consequential'){pending=p.plan;summary.textContent=p.plan.summary;confirmArea.hidden=false;confirm.focus();return;}setBusy(true);try{const r=await controller.host.executePrepared(p.plan.planId);if(!section.hidden)result(r);}finally{setBusy(false);}});
    confirm.addEventListener('click',async()=>{if(!pending||running)return;const id=pending.planId;pending=null;confirmArea.hidden=true;summary.textContent='';setBusy(true);try{const r=await controller.host.confirmFromUi(id);if(!section.hidden){result(r);if(r.status==='success')input.value='';}}finally{setBusy(false);}});
    cancel.addEventListener('click',()=>{clearPlan();status.textContent=s[9];input.focus();});
    function attach(){const bar=document.getElementById('paker-bar'), header=document.querySelector('#app > header');if(!bar||!header)return;bar.prepend(toggle);header.after(section);document.documentElement.style.setProperty('--paker-bar-w',bar.offsetWidth+'px');controller.host.setEnabled(false);}
    if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',attach,{once:true});else attach();
  }
  window.PakerAssistantPanel=Object.freeze({mount});
})();
