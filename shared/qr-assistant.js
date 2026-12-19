/* Adapter QR — lokalne polecenia, bez zapisu, kamery i wysyłania danych. */
(function () {
  'use strict';
  // help, open generator, generate text, overwrite warning
  const commands={
    pl:['pomoc','otwórz generator','utwórz kod','Zastąpić tekst w generatorze i utworzyć kod?'],en:['help','open generator','generate code','Replace the generator text and create a code?'],
    de:['hilfe','generator öffnen','code erstellen','Text im Generator ersetzen und Code erstellen?'],fr:['aide','ouvrir le générateur','créer un code','Remplacer le texte du générateur et créer un code ?'],
    es:['ayuda','abrir generador','crear código','¿Reemplazar el texto del generador y crear un código?'],it:['aiuto','apri generatore','crea codice','Sostituire il testo del generatore e creare un codice?'],
    pt:['ajuda','abrir gerador','criar código','Substituir o texto do gerador e criar um código?'],nl:['help','generator openen','code maken','Tekst in de generator vervangen en code maken?'],
    cs:['nápověda','otevřít generátor','vytvořit kód','Nahradit text v generátoru a vytvořit kód?'],sk:['pomoc','otvoriť generátor','vytvoriť kód','Nahradiť text v generátore a vytvoriť kód?'],
    uk:['допомога','відкрити генератор','створити код','Замінити текст у генераторі та створити код?'],ru:['помощь','открыть генератор','создать код','Заменить текст в генераторе и создать код?'],
    tr:['yardım','üreteci aç','kod oluştur','Üreteçteki metin değiştirilsin ve kod oluşturulsun mu?'],zh:['帮助','打开生成器','生成二维码','替换生成器中的文本并生成二维码？']
  };
  const schema=properties=>({type:'object',additionalProperties:false,properties,required:Object.keys(properties)});
  function mount({locale,T,getRevision,openGenerator,generateText}) {
    const c=commands[locale]||commands.en, aliases=i=>Object.fromEntries(Object.entries(commands).map(([k,v])=>[k,[v[i]]]));
    const capability=(id,risk,modes,index,inputSchema,summarize,execute)=>({id,risk,supportedModes:modes,titleKey:id+'.title',descriptionKey:id+'.description',aliases:aliases(index),inputSchema,summarize,execute});
    const controller=window.PakerAssistantCore.createAssistant({getRevision,authorize:()=>true,capabilities:[
      capability('qr.help','read',['advisor','guide','executor'],0,schema({}),()=>c[0],()=>({status:'success',messageKey:'qr.help'})),
      capability('qr.openGenerator','reversible',['executor'],1,schema({}),()=>c[1],()=>({status:openGenerator()?'success':'failed',messageKey:'qr.openGenerator'})),
      capability('qr.generate','consequential',['executor'],2,schema({text:{type:'string',minLength:1,maxLength:512}}),p=>c[3]+'\n'+p.text,p=>({status:generateText(p.text)?'success':'failed',messageKey:'qr.generated'}))
    ]});
    const parse=value=>{let i=value.indexOf(':');return i<0?{phrase:value,parameters:{}}:{phrase:value.slice(0,i),parameters:{text:value.slice(i+1).replace(/^ /,'')}};};
    window.PakerAssistantPanel.mount({locale,controller,examples:[c[0],c[1],c[2]+': '],parse,describeResult:r=>r?.status==='success'&&r.messageKey==='qr.help'?T('Generuj')+' → '+T('Wpisz dane, a kod pojawi się tutaj.')+' → '+T('Zapisz PNG'):''});
  }
  window.PakerQRAssistant=Object.freeze({mount});
})();
