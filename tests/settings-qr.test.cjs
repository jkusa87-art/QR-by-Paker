const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const S=require('../shared/paker-settings-sdk.js');
const A=require('../shared/qr-appearance.js');
const I=require('../shared/i18n.js');
function fixture(entries={}){
 const data=new Map(Object.entries(entries)),writes=[];
 const raw={getItem:k=>data.get(k)??null,setItem:(k,v)=>{writes.push(k);data.set(k,v)},removeItem:k=>{writes.push(k);data.delete(k)}};
 return {data,writes,raw,store:S.createLegacyStore(A.createStorage(raw))};
}
test('legacy preference exports faithfully, no migration or private data',()=>{
 const f=fixture({'paker-qr-lang':'"de"','paker-theme':'dark','paker-qr-history':'private','paker-lang':'pl'});
 assert.deepEqual(f.store.read(),{status:'ok',appearance:{language:'de',theme:'dark'}});
 assert.deepEqual(f.writes,[]);
 assert.equal(S.exportProfile(f.store.read().appearance),'{"schemaVersion":1,"kind":"paker-appearance","language":"de","theme":"dark"}');
});
test('all 45 settings update QR native storage, app uses same language and system fallback',()=>{
 for(const language of [...S.LOCALES,'system'])for(const theme of S.THEMES){
 const f=fixture({'paker-qr-history':'private','paker-qr-lang':'"en"','paker-theme':'light'});
 const plan=f.store.prepareImport(S.exportProfile({language,theme}));assert.deepEqual(f.writes,[]);
 assert.equal(f.store.applyFromUi(plan),'applied');assert.equal(JSON.parse(f.data.get('paker-qr-lang')),language);assert.equal(f.data.get('paker-theme'),theme);
 assert.equal(I.pick(JSON.parse(f.data.get('paker-qr-lang')),['pl-PL','en']),language==='system'?'pl':language);
 assert.equal(f.data.get('paker-qr-history'),'private');
 }
});
test('malformed native preference remains untouched and reports unavailable',()=>{
 for(const value of ['not json','123','"xx"','null']){
 const f=fixture({'paker-qr-lang':value});assert.equal(f.store.read().status,'unavailable');
 assert.throws(()=>f.store.prepareImport(S.exportProfile(S.DEFAULTS)));assert.deepEqual(f.writes,[]);
 }
});
test('missing key, empty legacy language, and rollback preserve semantics',()=>{
 const empty=fixture({'paker-qr-lang':'""'});assert.deepEqual(empty.store.read().appearance,S.DEFAULTS);assert.deepEqual(empty.writes,[]);
 const f=fixture();const set=f.raw.setItem;f.raw.setItem=(k,v)=>{if(k==='paker-theme')throw Error('blocked');set(k,v)};
 assert.equal(f.store.applyFromUi(f.store.prepareImport(S.exportProfile({language:'pl',theme:'dark'}))),'failed-restored');assert.equal(f.data.has('paker-qr-lang'),false);
});
test('adapter refuses unrelated keys',()=>{const f=fixture();const a=A.createStorage(f.raw);assert.throws(()=>a.getItem('history'));assert.throws(()=>a.setItem('paker-lang','xx'));assert.deepEqual(f.writes,[]);});
test('HTML order, web cache, sync copies and existing QR choice',()=>{
 const read=p=>fs.readFileSync(p,'utf8');
 const names=['paker-settings-sdk.js','settings-profile-ui.js','qr-appearance.js','paker-theme.js'];
 for(const d of ['shared','web','desktop/app','android/app/src/main/assets']){
 const html=read(d+'/index.html');for(let i=1;i<names.length;i++)assert.ok(html.indexOf(names[i-1])>=0&&html.indexOf(names[i-1])<html.indexOf(names[i]));
 for(const file of [...names,'settings-profile.css','app.js'])assert.equal(read(d+'/'+file),read('shared/'+file));
 }
 for(const name of [...names,'settings-profile.css'])assert.ok(read('web/sw.js').includes("'"+name+"'"));
 assert.match(read('shared/app.js'),/I.pick\(langPref/);assert.match(read('shared/app.js'),/value="system"/);
 assert.match(read('shared/paker-theme.js'),/PakerQrAppearance.createStorage\(window.localStorage\)/);
 assert.deepEqual(Object.keys(A.systemNames).sort(),[...S.LOCALES].sort());
});
