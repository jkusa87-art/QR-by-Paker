// Real Chromium smoke test. Run: node tests/assistant-browser.test.js (CHROMIUM=/path optional).
const fs=require('node:fs'), os=require('node:os'), path=require('node:path'), cp=require('node:child_process'), assert=require('node:assert/strict');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'paker-qr-assistant-'));
try {
  fs.cpSync(path.join(__dirname,'../shared'),dir,{recursive:true});
  const original=fs.readFileSync(path.join(dir,'index.html'),'utf8');
  const scenarios=[['pl','pomoc','otwórz generator','utwórz kod','light','360,780'],['en','help','open generator','generate code','dark','1280,800'],['zh','帮助','打开生成器','生成二维码','light','400,800']];
  for(const [lang,help,open,generate,theme,size] of scenarios){
    const test=String.raw`<script>window.addEventListener('DOMContentLoaded',async()=>{const out=document.createElement('pre');out.id='assistant-test';document.body.append(out);const q=id=>document.getElementById(id);const check=(condition,message)=>{if(!condition)throw Error(message);};const wait=()=>new Promise(r=>setTimeout(r,40));const command=async(value)=>{q('pa-command').value=value;q('pa-command').dispatchEvent(new Event('input',{bubbles:true}));q('pa-form').requestSubmit();await wait();};try{
      check(!!q('paker-assistant-toggle'),'button mounted');q('paker-assistant-toggle').click();check(!q('paker-assistant').hidden,'panel opened');
      check(q('paker-bar').firstElementChild.id==='paker-assistant-toggle','assistant is leftmost');
      await command(HELP);check(q('pa-status').textContent.includes('→'),'help returned');await command(OPEN);check(q('pgGen').hidden,'advisor cannot switch');
      q('pa-mode').value='executor';q('pa-mode').dispatchEvent(new Event('change'));window.__mockTranscript=OPEN;q('pa-mic').click();await wait();check(q('pa-command').value===OPEN,'voice transcript inserted');check(q('pgGen').hidden,'voice did not execute automatically');await command(OPEN);check(!q('pgGen').hidden,'generator opened');
      await command(GENERATE+': test: <b>😀</b>');check(!q('pa-confirm-area').hidden,'confirmation displayed');check(q('pa-summary').querySelector('b')===null,'input rendered as plain text');q('pa-cancel').click();check(q('pa-confirm-area').hidden,'cancelled');
      await command(GENERATE+': test: <b>😀</b>');q('pa-confirm').click();await wait();check(!q('cv').hidden&&!q('savePng').disabled,'real QR rendered');check(q('f_text').value==='test: <b>😀</b>','exact text preserved');
      await command(GENERATE+': replacement');q('f_text').value='changed';q('f_text').dispatchEvent(new Event('input',{bubbles:true}));q('pa-confirm').click();await wait();check(q('f_text').value==='changed','stale plan blocked');
      await command(GENERATE+': another');q('pa-close').click();check(q('paker-assistant').hidden&&q('pa-confirm-area').hidden,'closing clears plan');
      q('paker-assistant-toggle').click();check(q('pa-command').value==='','no retained prompt');check(document.documentElement.dataset.theme===THEME,'theme preserved');out.textContent='PASS-ASSISTANT';
    }catch(e){out.textContent='FAIL-ASSISTANT: '+e.message;}});</script>`.replace('HELP',JSON.stringify(help)).replaceAll('OPEN',JSON.stringify(open)).replaceAll('GENERATE',JSON.stringify(generate)).replace('THEME',JSON.stringify(theme));
    const mock='<script>window.SpeechRecognition=class{constructor(){this.processLocally=false;}static async available(o){return o.processLocally?"available":"unavailable";}start(){this.onstart?.();setTimeout(()=>this.onresult?.({resultIndex:0,results:[{isFinal:true,0:{transcript:window.__mockTranscript}}]}),5);}abort(){this.onend?.();}};</script>';
    const html=original.replace('<head>','<head>'+mock+'<script>localStorage.setItem("paker-qr-lang",JSON.stringify('+JSON.stringify(lang)+'));localStorage.setItem("paker-theme",'+JSON.stringify(theme)+');</script>').replace('</body>',test+'</body>');
    const file=path.join(dir,`test-${lang}.html`);fs.writeFileSync(file,html);
    const result=cp.spawnSync(process.env.CHROMIUM||'chromium',['--headless','--no-sandbox','--disable-gpu','--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND','--user-data-dir='+path.join(dir,'profile-'+lang),'--window-size='+size,'--virtual-time-budget=5000','--dump-dom','file://'+file],{encoding:'utf8',timeout:45000,maxBuffer:8*1024*1024});
    assert.equal(result.status,0,result.stderr);assert.match(result.stdout,/<pre id="assistant-test">PASS-ASSISTANT<\/pre>/,result.stdout.match(/<pre id="assistant-test">[^<]*/)?.[0]||'missing test result');console.log('PASS',lang,theme,size);
  }
}finally{fs.rmSync(dir,{recursive:true,force:true});}
