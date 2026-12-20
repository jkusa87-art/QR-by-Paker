/* Adapter for the existing QR language preference. No migration or writes on read. */
(function(root,factory){
  const adapter=factory();
  if(typeof module==='object'&&module.exports)module.exports=adapter;
  else root.PakerQrAppearance=adapter;
})(typeof globalThis==='undefined'?window:globalThis,function(){
  'use strict';
  const langKey='paker-qr-lang',themeKey='paker-theme';
  const locales='en pl de fr es it pt nl cs sk uk ru tr zh'.split(' ');
  const valid=v=>v==='system'||locales.includes(v);
  function language(raw){
    if(raw===null)return null;
    const value=JSON.parse(raw);
    if(value==='')return 'system';
    if(!valid(value))throw Error('Invalid QR language');
    return value;
  }
  function createStorage(storage){
    if(!storage||!['getItem','setItem','removeItem'].every(k=>typeof storage[k]==='function'))throw Error('Invalid QR storage');
    function nativeKey(k){if(k==='paker-lang')return langKey;if(k===themeKey)return themeKey;throw Error('Unexpected key');}
    return Object.freeze({
      getItem(k){const raw=storage.getItem(nativeKey(k));return k==='paker-lang'?language(raw):raw;},
      setItem(k,v){const key=nativeKey(k);if(k==='paker-lang'&&!valid(v))throw Error('Invalid QR language');storage.setItem(key,k==='paker-lang'?JSON.stringify(v):v);},
      removeItem(k){storage.removeItem(nativeKey(k));}
    });
  }
  const systemNames=Object.freeze({en:'System language',pl:'Język systemu',de:'Systemsprache',fr:'Langue du système',es:'Idioma del sistema',it:'Lingua di sistema',pt:'Idioma do sistema',nl:'Systeemtaal',cs:'Jazyk systému',sk:'Jazyk systému',uk:'Мова системи',ru:'Язык системы',tr:'Sistem dili',zh:'系统语言'});
  return Object.freeze({createStorage,systemNames});
});
