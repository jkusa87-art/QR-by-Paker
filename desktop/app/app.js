/* QR by Paker — interfejs (komputer: Electron, Android: WebView, strona: przeglądarka) */
(function () {
  const Q = window.PakerQR;
  const desktop = !!window.paker, android = !!window.PakerAndroid;
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const store = {
    get(k, d) { try { const v = localStorage.getItem('paker-qr-' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('paker-qr-' + k, JSON.stringify(v)); } catch (e) { /* brak pamięci – trudno */ } },
  };

  /* ====================== język ====================== */
  const I = window.PakerI18n;
  const LANG = I.pick(store.get('lang', ''), navigator.languages && navigator.languages.length ? navigator.languages : navigator.language);
  const T = I.translator(LANG);
  const NAME = I.APP_NAMES[LANG] || I.APP_NAMES.en;
  document.documentElement.lang = LANG;
  document.title = NAME;
  if (android && window.PakerAndroid.setLang) window.PakerAndroid.setLang(LANG);

  /* ====================== układ ====================== */
  $('#app').innerHTML = `
  <header>
    <img class="logo" src="icon.png" alt="">
    <div><h1>${NAME}</h1><small>${T('zeskanuje i zrobi każdy kod')}</small></div>
    <div class="sp"></div>
    <select id="lang" style="width:auto" aria-label="${T('Język')}">${Object.keys(I.NAMES).map((c) => `<option value="${c}"${c === LANG ? ' selected' : ''}>${I.NAMES[c]}</option>`).join('')}</select>
  </header>
  <nav class="tabsbar" role="tablist">
    <button class="mtab on" id="tabScan" role="tab" aria-selected="true">${T('Skanuj')}</button>
    <button class="mtab" id="tabGen" role="tab" aria-selected="false">${T('Generuj')}</button>
    <button class="mtab" id="howTo" type="button">${T('Jak to działa')}</button>
  </nav>

  <div class="page" id="pgScan">
    <section class="card"><h2>${T('Kamera')} <span class="sp"></span><select id="cams" style="width:auto;max-width:55%" hidden></select></h2>
      <div class="pad">
        <div class="vwrap" id="vwrap"><video id="vid" playsinline muted></video><canvas id="ovl"></canvas><div class="ph" id="vph"><svg viewBox="0 0 48 48" width="56" height="56" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 14V7a2 2 0 0 1 2-2h7M34 5h7a2 2 0 0 1 2 2v7M43 34v7a2 2 0 0 1-2 2h-7M14 43H7a2 2 0 0 1-2-2v-7"/><path d="M13 19h5l2-3h8l2 3h5v14H13z"/><circle cx="24" cy="26" r="4"/></svg><span>${T('Kamera jest wyłączona.')}<br>${T('Naciśnij „Włącz kamerę”, aby skanować.')}</span></div></div>
        <div class="row">
          <button class="btn pri" id="camBtn">${T(T('Włącz kamerę'))}</button>
          <button class="btn" id="torch" hidden>${T('Latarka')}</button>
          <label class="chk"><input type="checkbox" id="beep" checked> ${T('Dźwięk po odczycie')}</label>
        </div>
        <div id="camErr" class="bad" hidden></div>
      </div></section>
    <div class="side" style="overflow:visible">
      <section class="card"><h2>${T('Ze zdjęcia lub z ekranu')}</h2><div class="pad">
        <div class="drop" id="drop">${T('Przeciągnij tu obraz z kodem, wklej go (Ctrl+V) albo wybierz plik.')}</div>
        <div class="row"><button class="btn" id="pick">${T('Wybierz obraz…')}</button><input type="file" id="file" accept="image/*" hidden>
          ${desktop ? '<button class="btn" id="screen">' + T('Skanuj ekran') + '</button>' : ''}</div>
        <div id="imgErr" class="bad" hidden></div>
      </div></section>
      <section class="card"><h2>${T('Wynik')}</h2><div class="pad" id="resBox"><div class="empty" style="padding:18px">${T('Tu pojawi się zawartość odczytanego kodu.')}</div></div></section>
      <section class="card"><h2>${T('Historia skanów')} <span class="sp"></span><button class="btn sm danger" id="histClr">${T('Wyczyść')}</button></h2>
        <label class="chk" style="padding:8px 12px"><input type="checkbox" id="histEnable"> ${T('Zapisuj historię (bez kodów Wi-Fi)')}</label><ul class="hist" id="hist"></ul><div class="note" id="histNote">${T('Historia jest tylko na tym urządzeniu. Nic nie jest wysyłane.')}</div></section>
    </div>
  </div>

  <div class="page" id="pgGen" hidden>
    <section class="card"><h2>${T('Zawartość kodu')}</h2><div class="pad">
      <div class="chips" id="types"></div>
      <div id="form" style="margin-top:14px"></div>
    </div></section>
    <div class="side" style="overflow:visible">
      <section class="card" id="prevCard"><h2>${T('Podgląd')} <span class="sp"></span><span id="info" style="text-transform:none;letter-spacing:0"></span></h2>
        <div class="preview"><canvas id="cv" width="360" height="360" hidden></canvas><div class="ph" id="cvph">${T('Wpisz dane, a kod pojawi się tutaj.')}</div></div>
        <div class="pad"><div id="gErr" class="bad" hidden></div><div id="gWarn" class="warn" hidden></div>
          <div class="row"><button class="btn pri" id="savePng" disabled>${T('Zapisz PNG')}</button><button class="btn" id="saveSvg" disabled>${T('Zapisz SVG')}</button>
            <button class="btn" id="copyImg" disabled>${T('Kopiuj obraz')}</button>
            ${android || (navigator.share && navigator.canShare) ? '<button class="btn" id="shareImg" disabled>' + T('Udostępnij') + '</button>' : ''}
            ${desktop || !android ? '<button class="btn" id="print" disabled>' + T('Drukuj') + '</button>' : ''}</div></div></section>
      <section class="card"><h2>${T('Wygląd')}</h2><div class="pad">
        <div class="two">
          <div class="fld"><label>${T('Kolor kodu')}</label><div class="row"><input type="color" id="fg" value="#000000"></div></div>
          <div class="fld"><label>${T('Kolor tła')}</label><div class="row"><input type="color" id="bg" value="#ffffff"><label class="chk"><input type="checkbox" id="tr"> ${T('przezroczyste')}</label></div></div>
        </div>
        <div class="fld"><label>${T('Kształt')}</label><div class="chips" id="styles"><button class="chip on" data-v="square">${T('Kwadraty')}</button><button class="chip" data-v="round">${T('Zaokrąglone')}</button></div></div>
        <div class="two">
          <div class="fld"><label>${T('Odporność na uszkodzenia')}</label><select id="ecc"><option value="L">${T('L – 7 % (najwięcej danych)')}</option><option value="M" selected>${T('M – 15 % (zalecana)')}</option><option value="Q">Q – 25 %</option><option value="H">${T('H – 30 % (najbardziej odporny)')}</option></select></div>
          <div class="fld"><label>${T('Rozmiar pliku PNG')}</label><select id="px"><option>256</option><option>512</option><option selected>1024</option><option>2048</option><option>4096</option></select></div>
        </div>
        <div class="fld"><label>${T('Margines (w polach)')}: <b id="mv">4</b></label><input type="range" id="margin" min="0" max="8" value="4"></div>
        <div class="fld"><label>${T('Logo w środku (opcjonalnie)')}</label>
          <div class="row"><button class="btn" id="logoBtn">${T('Wybierz obraz…')}</button><button class="btn" id="logoOwn">${T('Logo Paker')}</button><button class="btn danger" id="logoClr" hidden>${T('Usuń logo')}</button><input type="file" id="logoFile" accept="image/*" hidden><span id="logoName" style="color:var(--mut)"></span></div>
          <div class="note" style="padding:4px 0 0">${T('Z logiem kod przełącza się na najwyższą odporność (H).')}</div></div>
      </div></section>
    </div>
  </div>
  <div class="foot">${T('Wszystko dzieje się lokalnie – nic nie jest wysyłane.')} <a href="https://jkusa87-art.github.io/" target="_blank" rel="noopener">${T('Program z rodziny Paker')}</a> · ${T('„QR Code” jest znakiem towarowym DENSO WAVE INCORPORATED.')}</div>`;

  /* ====================== wspólne ====================== */
  let toastT;
  function toast(msg) {
    const old = $('.toast'); if (old) old.remove();
    const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; t.setAttribute('role', 'status');
    document.body.appendChild(t); clearTimeout(toastT); toastT = setTimeout(() => t.remove(), 2400);
  }
  $('#lang').onchange = (e) => { store.set('lang', e.target.value); location.reload(); };
  function showErr(el, m) { el.hidden = !m; el.textContent = m || ''; }

  async function copyText(t) {
    try { await navigator.clipboard.writeText(t); toast(T('Skopiowano')); return; } catch (e) { /* próbujemy dalej */ }
    if (android) { try { window.PakerAndroid.copyText(t); toast(T('Skopiowano')); return; } catch (e) { /* nic */ } }
    const ta = document.createElement('textarea'); ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); toast(T('Skopiowano')); } catch (e) { toast(T('Nie udało się skopiować')); }
    ta.remove();
  }
  function blobToDataURL(b) { return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(b); }); }

  async function saveBlob(name, blob) {
    if (desktop) { const ok = await window.paker.save(name, await blobToDataURL(blob)); if (ok) toast(T('Zapisano')); return; }
    if (android) {
      const b64 = (await blobToDataURL(blob)).split(',')[1];
      const ok = window.PakerAndroid.saveFile(b64, name, blob.type || 'application/octet-stream');
      void ok; return; // komunikat pokazuje aplikacja Android
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  async function shareBlob(name, blob) {
    if (android) { window.PakerAndroid.shareFile((await blobToDataURL(blob)).split(',')[1], name, blob.type); return; }
    const f = new File([blob], name, { type: blob.type });
    try { await navigator.share({ files: [f], title: T('Kod QR') }); } catch (e) { /* anulowano */ }
  }
  function openLink(u) {
    const safe = Q.safeExternalUrl(u);
    if (!safe) { toast(T('Niebezpieczny lub nieobsługiwany adres. Możesz skopiować treść.')); return; }
    if (!window.confirm(T('Uwaga: kod może prowadzić do oszustwa. Sprawdź pełny adres przed otwarciem:') + '\n\n' + safe)) return;
    if (android) { window.PakerAndroid.openUrl(safe); return; }
    window.open(safe, '_blank', 'noopener,noreferrer');
  }

  function showTab(which) {
    const scan = which === 'scan';
    $('#pgScan').hidden = !scan; $('#pgGen').hidden = scan;
    $('#tabScan').classList.toggle('on', scan); $('#tabGen').classList.toggle('on', !scan);
    $('#tabScan').setAttribute('aria-selected', scan); $('#tabGen').setAttribute('aria-selected', !scan);
    if (!scan) stopCam();
    if (!scan) renderGen();
  }
  $('#tabScan').onclick = () => showTab('scan');
  $('#tabGen').onclick = () => showTab('gen');

  /* ====================== instrukcja „Jak to działa” (wspólna: pakersoft.com/pomoc) ====================== */
  $('#howTo').onclick = () => {
    const title = T('Jak to działa');
    if (!navigator.onLine) { toast(T('Do obejrzenia instrukcji potrzebny jest internet.')); return; }
    const g = $('#pgGen').hidden ? 0 : 1;
    const d = document.createElement('div'); d.className = 'guide'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', title);
    d.innerHTML = `<div class="gbox"><div class="ghead"><h2>${title}</h2><button class="btn sm" aria-label="${T('Zamknij')}">✕</button></div><iframe title="${title}" src="https://pakersoft.com/pomoc/?app=qr&amp;embed=1&amp;g=${g}&amp;lang=${LANG}&amp;theme=${document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'}"></iframe></div>`;
    const key = (e) => { if (e.key === 'Escape') close(); }, close = () => { d.remove(); document.removeEventListener('keydown', key); $('#howTo').focus(); };
    document.addEventListener('keydown', key); d.onclick = (e) => { if (e.target === d || e.target.closest('.ghead .btn')) close(); };
    document.body.appendChild(d); $('.ghead .btn', d).focus();
  };

  /* ====================== SKANER ====================== */
  const vid = $('#vid'), ovl = $('#ovl');
  const sc = document.createElement('canvas'), sctx = sc.getContext('2d', { willReadFrequently: true });
  let stream = null, loop = 0, lastScan = 0, lastText = '', lastAt = 0, detector = null, audioCtx = null;

  if ('BarcodeDetector' in window) {
    BarcodeDetector.getSupportedFormats().then((f) => { if (f.includes('qr_code')) detector = new BarcodeDetector({ formats: f }); }).catch(() => {});
  }

  function beep() {
    if (!$('#beep').checked) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.frequency.value = 1180; g.gain.value = 0.12; o.connect(g); g.connect(audioCtx.destination);
      o.start(); o.stop(audioCtx.currentTime + 0.12);
    } catch (e) { /* bez dźwięku */ }
    try { navigator.vibrate && navigator.vibrate(60); } catch (e) { /* nic */ }
  }

  /* Wszystkie kody z obrazu: po każdym trafieniu zamalowujemy jego obszar i szukamy dalej. */
  function decodeAll(imgData, max) {
    const out = [], w = imgData.width, h = imgData.height;
    const data = new Uint8ClampedArray(imgData.data);
    for (let i = 0; i < (max || 6); i++) {
      const r = jsQR(data, w, h, { inversionAttempts: 'attemptBoth' });
      if (!r) break;
      out.push({ text: r.data, loc: r.location });
      const xs = [r.location.topLeftCorner, r.location.topRightCorner, r.location.bottomLeftCorner, r.location.bottomRightCorner].map((p) => p.x);
      const ys = [r.location.topLeftCorner, r.location.topRightCorner, r.location.bottomLeftCorner, r.location.bottomRightCorner].map((p) => p.y);
      const x0 = Math.max(0, Math.floor(Math.min(...xs)) - 4), x1 = Math.min(w, Math.ceil(Math.max(...xs)) + 4);
      const y0 = Math.max(0, Math.floor(Math.min(...ys)) - 4), y1 = Math.min(h, Math.ceil(Math.max(...ys)) + 4);
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const k = (y * w + x) * 4; data[k] = data[k + 1] = data[k + 2] = 128; data[k + 3] = 255; }
    }
    return out;
  }

  /* Obraz → lista kodów; próbuje kilku rozmiarów, bo jsQR gubi się na bardzo dużych i bardzo małych. */
  function decodeBitmap(bmp) {
    const W = bmp.width, H = bmp.height, found = [];
    for (const lim of [2200, 1200, 700]) {
      const k = Math.min(1, lim / Math.max(W, H));
      const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(W * k)); c.height = Math.max(1, Math.round(H * k));
      const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(bmp, 0, 0, c.width, c.height);
      const r = decodeAll(x.getImageData(0, 0, c.width, c.height));
      for (const it of r) if (!found.some((f) => f.text === it.text)) found.push(it);
      if (found.length) break;
    }
    return found;
  }
  async function bitmapFrom(blob) {
    if (!blob || blob.size > 20 * 1024 * 1024) throw new Error('size');
    const u = URL.createObjectURL(blob);
    try {
      const i = await new Promise((res, rej) => { const img = new Image(); img.onload = () => res(img); img.onerror = rej; img.src = u; });
      if (!i.naturalWidth || !i.naturalHeight || i.naturalWidth * i.naturalHeight > 40000000) throw new Error('dimensions');
      return i;
    } finally { URL.revokeObjectURL(u); }
  }

  /* ---- wynik ---- */
  const KIND_PL = { wifi: 'Sieć Wi-Fi', url: 'Link', email: T('E-mail'), tel: T('Telefon'), sms: 'SMS', geo: 'Lokalizacja', vcard: 'Kontakt', text: 'Tekst' };
  function kvRows(rows) { return '<div class="kv">' + rows.filter((r) => r[1]).map((r) => `<span>${esc(r[0])}</span><span style="word-break:break-all">${esc(r[1])}</span>`).join('') + '</div>'; }

  function showResult(items, source) {
    const box = $('#resBox'); box.innerHTML = '';
    if (!items.length) { box.innerHTML = '<div class="empty" style="padding:18px">' + T('Tu pojawi się zawartość odczytanego kodu.') + '</div>'; return; }
    items.forEach((it) => {
      const p = Q.parse(it.text), f = p.fields, el = document.createElement('div'); el.className = 'res';
      let body = '', acts = '';
      if (p.kind === 'wifi') {
        const secPl = { WPA: 'WPA/WPA2', WPA2: 'WPA2', SAE: 'WPA3', WEP: 'WEP', nopass: T('Otwarta (bez hasła)') }[f.sec] || f.sec;
        body = kvRows([[T('Nazwa sieci'), f.ssid], [T('Hasło'), f.pass || (f.sec === 'nopass' ? '' : T('(brak)'))], [T('Zabezpieczenia'), secPl], [T('Ukryta'), f.hidden ? T('tak') : '']]);
        acts = (f.pass ? '<button class="btn sm" data-a="pass">' + T('Kopiuj hasło') + '</button>' : '') + '<button class="btn sm" data-a="ssid">' + T('Kopiuj nazwę') + '</button>';
      } else if (p.kind === 'url') {
        const warn = /^http:\/\//i.test(f.url) ? '<div class="warn" style="margin:0;padding:0 12px 8px">' + T('Link bez szyfrowania (http). Otwieraj tylko jeśli ufasz źródłu.') + '</div>' : '';
        body = '<div class="tx">' + esc(f.url) + '</div>' + warn;
        acts = '<button class="btn sm pri" data-a="open">' + T('Otwórz link') + '</button>';
      } else if (p.kind === 'email') { body = kvRows([[T('Adres'), f.to], [T('Temat'), f.subject], [T('Treść'), f.body]]); acts = '<button class="btn sm pri" data-a="open">' + T('Napisz e-mail') + '</button>'; }
      else if (p.kind === 'tel') { body = kvRows([[T('Numer'), f.tel]]); acts = '<button class="btn sm pri" data-a="open">' + T('Zadzwoń') + '</button>'; }
      else if (p.kind === 'sms') { body = kvRows([[T('Numer'), f.tel], [T('Treść'), f.msg]]); acts = '<button class="btn sm pri" data-a="open">' + T('Napisz SMS') + '</button>'; }
      else if (p.kind === 'geo') { body = kvRows([[T('Szerokość'), f.lat], [T('Długość'), f.lon]]); acts = '<button class="btn sm pri" data-a="map">' + T('Pokaż na mapie') + '</button>'; }
      else if (p.kind === 'vcard') { body = kvRows([[T('Nazwa'), f.name], [T('Firma'), f.org], [T('Telefon'), f.tel], [T('E-mail'), f.email], [T('Strona'), f.url]]); }
      else body = '<div class="tx">' + esc(it.text) + '</div>';
      el.innerHTML = `<div class="hd"><span class="tag s3">${esc(T(KIND_PL[p.kind] || 'Tekst'))}</span>${it.fmt && it.fmt !== 'qr_code' ? '<span class="tag s1">' + esc(it.fmt.replace('_', ' ')) + '</span>' : ''}<span class="sp" style="flex:1"></span>${source ? '<small style="color:var(--mut)">' + esc(source) + '</small>' : ''}</div>${body}<div class="ac"><button class="btn sm" data-a="copy">${T('Kopiuj całość')}</button>${acts}${it.fmt && it.fmt !== 'qr_code' ? '' : '<button class="btn sm" data-a="gen">' + T('Użyj w generatorze') + '</button>'}</div>`;
      el.querySelector('.ac').addEventListener('click', (e) => {
        const a = e.target.dataset.a; if (!a) return;
        if (a === 'copy') copyText(it.text);
        else if (a === 'pass') copyText(f.pass); else if (a === 'ssid') copyText(f.ssid);
        else if (a === 'open') openLink(p.kind === 'url' ? f.url : p.kind === 'sms' ? 'sms:' + f.tel + '?body=' + encodeURIComponent(f.msg || '') : it.text);
        else if (a === 'map') openLink('https://www.openstreetmap.org/?mlat=' + encodeURIComponent(f.lat) + '&mlon=' + encodeURIComponent(f.lon) + '#map=16/' + encodeURIComponent(f.lat) + '/' + encodeURIComponent(f.lon));
        else if (a === 'gen') { loadIntoGenerator(it.text); }
      });
      box.appendChild(el);
    });
  }

  /* ---- historia ---- */
  function hist() { const h = store.get('hist', []); return Array.isArray(h) ? h.filter(x => x && typeof x.text === 'string' && Q.parse(x.text).kind !== 'wifi') : []; }
  function pushHist(text) {
    if (!$('#histEnable').checked || Q.parse(text).kind === 'wifi') return;
    let h = hist().filter((x) => x.text !== text); h.unshift({ text, ts: Date.now() }); store.set('hist', h.slice(0, 40)); renderHist();
  }
  function renderHist() {
    const h = hist(), ul = $('#hist');
    ul.innerHTML = h.length ? '' : '';
    $('#histNote').textContent = h.length ? T('Historia jest tylko na tym urządzeniu. Nic nie jest wysyłane.') : T('Brak zeskanowanych kodów. Historia jest tylko na tym urządzeniu.');
    h.forEach((x) => {
      const p = Q.parse(x.text), li = document.createElement('li'); li.tabIndex = 0;
      li.innerHTML = `<span class="t">${esc(x.text.replace(/\s+/g, ' '))}</span><span class="k">${esc(KIND_PL[p.kind] ? T(KIND_PL[p.kind]) : '')}</span>`;
      const go = () => { showResult([{ text: x.text }], T('z historii')); };
      li.onclick = go; li.onkeydown = (e) => { if (e.key === 'Enter') go(); };
      ul.appendChild(li);
    });
  }
  // Remove legacy Wi-Fi passwords; opt in for future history.
  store.set('hist', hist());
  $('#histEnable').checked = store.get('historyEnabled', false) === true;
  $('#histEnable').onchange = () => { store.set('historyEnabled', $('#histEnable').checked); };
  $('#histClr').onclick = () => { store.set('hist', []); renderHist(); };

  function onFound(items, source) {
    if (!items.length) return;
    showResult(items, source); items.forEach((i) => pushHist(i.text)); beep();
  }

  /* ---- kamera ---- */
  async function listCams() {
    try {
      const d = (await navigator.mediaDevices.enumerateDevices()).filter((x) => x.kind === 'videoinput');
      const sel = $('#cams'); sel.innerHTML = d.map((x, i) => `<option value="${esc(x.deviceId)}">${esc(x.label || T('Kamera') + ' ' + (i + 1))}</option>`).join('');
      sel.hidden = d.length < 2;
      const cur = stream && stream.getVideoTracks()[0] && stream.getVideoTracks()[0].getSettings().deviceId; if (cur) sel.value = cur;
    } catch (e) { /* nic */ }
  }
  let camGeneration = 0, pendingCamera = false;
  async function startCam(deviceId) {
    showErr($('#camErr'), '');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { showErr($('#camErr'), T('Ta przeglądarka nie udostępnia kamery (wymagane połączenie szyfrowane https). Użyj skanowania ze zdjęcia.')); return; }
    stopCam();
    const generation = camGeneration; pendingCamera = true;
    $('#camBtn').textContent = T('Wyłącz kamerę');
    try {
      const next = await navigator.mediaDevices.getUserMedia({ audio: false, video: deviceId ? { deviceId: { exact: deviceId }, width: { ideal: 1280 }, height: { ideal: 720 } } : { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } } });
      if (generation !== camGeneration || document.hidden) { next.getTracks().forEach(t => t.stop()); return; }
      stream = next; pendingCamera = false;
    } catch (e) {
      if (generation !== camGeneration) return;
      stopCam();
      const n = e && e.name;
      showErr($('#camErr'), n === 'NotAllowedError' || n === 'SecurityError' ? T('Brak zgody na użycie kamery. Zezwól na dostęp w ustawieniach i spróbuj ponownie.') : n === 'NotFoundError' || n === 'OverconstrainedError' ? T('Nie znaleziono kamery.') : n === 'NotReadableError' ? T('Kamera jest zajęta przez inną aplikację.') : T('Nie udało się uruchomić kamery.'));
      return;
    }
    vid.srcObject = stream; await vid.play().catch(() => {});
    if (generation !== camGeneration || !stream) return;
    $('#vph').hidden = true; $('#camBtn').textContent = T('Wyłącz kamerę');
    if (!$('.beam')) { const b = document.createElement('div'); b.className = 'beam'; $('#vwrap').appendChild(b); }
    const tr = stream.getVideoTracks()[0], caps = tr.getCapabilities ? tr.getCapabilities() : {};
    $('#torch').hidden = !caps.torch; $('#torch').dataset.on = '';
    listCams(); loop = requestAnimationFrame(tick);
  }
  function stopCam() {
    camGeneration++; pendingCamera = false;
    cancelAnimationFrame(loop); loop = 0;
    if (stream) { stream.getTracks().forEach((t) => t.stop()); stream = null; }
    vid.srcObject = null; $('#vph').hidden = false; $('#camBtn').textContent = T('Włącz kamerę'); $('#torch').hidden = true;
    const b = $('.beam'); if (b) b.remove();
    ovl.getContext('2d').clearRect(0, 0, ovl.width, ovl.height);
  }
  function drawBox(pts) {
    const vw = vid.videoWidth, vh = vid.videoHeight; if (!vw) return;
    ovl.width = ovl.clientWidth; ovl.height = ovl.clientHeight;
    // object-fit: cover – przeliczenie współrzędnych
    const k = Math.max(ovl.width / vw, ovl.height / vh), ox = (ovl.width - vw * k) / 2, oy = (ovl.height - vh * k) / 2;
    const c = ovl.getContext('2d'); c.clearRect(0, 0, ovl.width, ovl.height);
    c.lineWidth = 4; c.strokeStyle = '#34c98b'; c.fillStyle = 'rgba(52,201,139,.18)'; c.beginPath();
    pts.forEach((p, i) => { const x = p.x * k + ox, y = p.y * k + oy; if (i) c.lineTo(x, y); else c.moveTo(x, y); });
    c.closePath(); c.fill(); c.stroke();
    setTimeout(() => c.clearRect(0, 0, ovl.width, ovl.height), 700);
  }
  let scanning = false;
  async function tick(ts) {
    if (!stream) return;
    loop = requestAnimationFrame(tick);
    if (scanning || ts - lastScan < 120 || vid.readyState < 2 || !vid.videoWidth) return;
    lastScan = ts; scanning = true; const generation = camGeneration;
    try {
      let hit = null;
      if (detector) {
        const r = await detector.detect(vid);
        if (generation !== camGeneration) return;
        if (r.length) hit = { text: r[0].rawValue, fmt: r[0].format, pts: r[0].cornerPoints };
      }
      if (!hit) {
        const k = Math.min(1, 720 / Math.max(vid.videoWidth, vid.videoHeight));
        sc.width = Math.round(vid.videoWidth * k); sc.height = Math.round(vid.videoHeight * k);
        sctx.drawImage(vid, 0, 0, sc.width, sc.height);
        const r = jsQR(sctx.getImageData(0, 0, sc.width, sc.height).data, sc.width, sc.height, { inversionAttempts: 'attemptBoth' });
        if (r) { const L = r.location; hit = { text: r.data, fmt: 'qr_code', pts: [L.topLeftCorner, L.topRightCorner, L.bottomRightCorner, L.bottomLeftCorner].map((p) => ({ x: p.x / k, y: p.y / k })) }; }
      }
      if (hit && hit.text) {
        drawBox(hit.pts);
        if (hit.text !== lastText || Date.now() - lastAt > 4000) { lastText = hit.text; lastAt = Date.now(); onFound([{ text: hit.text, fmt: hit.fmt }], T('z kamery')); }
        else lastAt = Date.now();
      }
    } catch (e) { /* pojedyncza klatka – pomijamy */ } finally { scanning = false; }
  }
  $('#camBtn').onclick = () => (stream || pendingCamera ? stopCam() : startCam());
  $('#cams').onchange = (e) => startCam(e.target.value);
  $('#torch').onclick = async () => {
    const tr = stream && stream.getVideoTracks()[0]; if (!tr) return;
    const on = $('#torch').dataset.on !== '1';
    try { await tr.applyConstraints({ advanced: [{ torch: on }] }); $('#torch').dataset.on = on ? '1' : ''; $('#torch').classList.toggle('on', on); } catch (e) { toast(T('Latarka niedostępna')); }
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden) stopCam(); });

  window.addEventListener('pagehide', stopCam);
  window.stopPakerCamera = stopCam;

  /* ---- z obrazu ---- */
  async function scanBlob(blob, source) {
    showErr($('#imgErr'), '');
    try {
      const bmp = await bitmapFrom(blob), items = decodeBitmap(bmp);
      if (!items.length) { showErr($('#imgErr'), T('Nie znaleziono kodu QR na tym obrazie. Spróbuj ostrzejszego zdjęcia lub wykadruj sam kod.')); return; }
      onFound(items, source);
    } catch (e) { showErr($('#imgErr'), T('Nie udało się wczytać obrazu.')); }
  }
  $('#pick').onclick = () => $('#file').click();
  $('#file').onchange = (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) scanBlob(f, T('z pliku')); };
  const drop = $('#drop');
  ['dragenter', 'dragover'].forEach((ev) => document.addEventListener(ev, (e) => { if ($('#pgScan').hidden) return; e.preventDefault(); drop.classList.add('over'); }));
  ['dragleave', 'drop'].forEach((ev) => document.addEventListener(ev, (e) => { drop.classList.remove('over'); }));
  document.addEventListener('drop', (e) => {
    if ($('#pgScan').hidden) return; e.preventDefault();
    const f = [...(e.dataTransfer.files || [])].find((x) => x.type.startsWith('image/')); if (f) scanBlob(f, T('z pliku'));
  });
  document.addEventListener('paste', (e) => {
    if ($('#pgScan').hidden || /INPUT|TEXTAREA/.test((e.target.tagName || ''))) return;
    const it = [...(e.clipboardData ? e.clipboardData.items : [])].find((x) => x.type.startsWith('image/'));
    if (it) { e.preventDefault(); scanBlob(it.getAsFile(), T('ze schowka')); }
  });
  if (desktop && $('#screen')) {
    $('#screen').onclick = async () => {
      showErr($('#imgErr'), ''); stopCam();
      try {
        const shots = await window.paker.capture(); let all = [];
        for (const d of shots) { const b = await (await fetch(d)).blob(); const items = decodeBitmap(await bitmapFrom(b)); items.forEach((i) => { if (!all.some((a) => a.text === i.text)) all.push(i); }); }
        if (!all.length) showErr($('#imgErr'), T('Nie znaleziono kodu QR na ekranie. Upewnij się, że kod jest w całości widoczny.'));
        else onFound(all, T('z ekranu'));
      } catch (e) { showErr($('#imgErr'), T('Nie udało się zrobić zrzutu ekranu.')); }
    };
  }

  /* ====================== GENERATOR ====================== */
  const FORMS = {
    text: [['text', 'Tekst', 'area', 'Dowolny tekst…']],
    url: [['url', 'Adres strony', 'url', 'jkusa87-art.github.io']],
    wifi: [['ssid', 'Nazwa sieci (SSID)', 'text', ''], ['pass', T('Hasło'), 'text', ''], ['sec', T('Zabezpieczenia'), 'select', [['WPA', 'WPA/WPA2/WPA3'], ['WEP', 'WEP'], ['nopass', 'Otwarta (bez hasła)']]], ['hidden', 'Sieć ukryta', 'check']],
    email: [['to', 'Adres e-mail', 'email', 'jan@example.com'], ['subject', T('Temat'), 'text', ''], ['body', T('Treść'), 'area', '']],
    tel: [['tel', 'Numer telefonu', 'tel', '+48 600 100 200']],
    sms: [['tel', 'Numer telefonu', 'tel', '+48 600 100 200'], ['msg', 'Treść wiadomości', 'area', '']],
    vcard: [['first', 'Imię', 'text', ''], ['last', 'Nazwisko', 'text', ''], ['org', T('Firma'), 'text', ''], ['tel', T('Telefon'), 'tel', ''], ['email', T('E-mail'), 'email', ''], ['url', T('Strona'), 'url', '']],
    geo: [['lat', 'Szerokość geograficzna', 'text', '52.2297'], ['lon', 'Długość geograficzna', 'text', '21.0122']],
  };
  const g = { type: store.get('type', 'url'), fields: {}, opt: Object.assign({ fg: '#000000', bg: '#ffffff', transparent: false, style: 'square', ecc: 'M', px: 1024, margin: 4 }, store.get('opt', {})), logo: null, logoName: '', canvas: null, text: '' };
  if (!FORMS[g.type]) g.type = 'url';

  function renderTypes() {
    $('#types').innerHTML = Object.keys(FORMS).map((k) => `<button class="chip${k === g.type ? ' on' : ''}" data-t="${k}">${esc(T(Q.TYPES[k].label))}</button>`).join('');
  }
  $('#types').onclick = (e) => { const t = e.target.dataset.t; if (!t) return; g.type = t; store.set('type', t); renderTypes(); renderForm(); renderGen(); };
  function renderForm() {
    const f = g.fields[g.type] || (g.fields[g.type] = {});
    $('#form').innerHTML = FORMS[g.type].map(([k, key, kind, hint]) => {
      const label = T(key), extra = typeof hint === 'string' ? T(hint) : hint;
      const id = 'f_' + k, v = f[k] == null ? '' : f[k];
      if (kind === 'check') return `<label class="chk fld"><input type="checkbox" id="${id}" ${f[k] ? 'checked' : ''}> ${esc(label)}</label>`;
      if (kind === 'select') return `<div class="fld"><label for="${id}">${esc(label)}</label><select id="${id}">${extra.map((o) => `<option value="${o[0]}" ${(f[k] || extra[0][0]) === o[0] ? 'selected' : ''}>${esc(T(o[1]))}</option>`).join('')}</select></div>`;
      if (kind === 'area') return `<div class="fld"><label for="${id}">${esc(label)}</label><textarea id="${id}" placeholder="${esc(extra)}">${esc(v)}</textarea></div>`;
      const typ = kind === 'url' ? 'text' : kind;
      return `<div class="fld"><label for="${id}">${esc(label)}</label><input id="${id}" type="${typ}" value="${esc(v)}" placeholder="${esc(extra)}" autocomplete="off" ${kind === 'url' ? 'inputmode="url"' : ''}></div>`;
    }).join('');
    FORMS[g.type].forEach(([k, , kind]) => {
      const el = $('#f_' + k); if (!el) return;
      el.addEventListener(kind === 'select' || kind === 'check' ? 'change' : 'input', () => { f[k] = kind === 'check' ? el.checked : el.value; if (g.type === 'wifi' && k === 'sec') syncWifi(); schedule(); });
    });
    if (g.type === 'wifi') { f.sec = f.sec || 'WPA'; syncWifi(); }
  }
  function syncWifi() { const p = $('#f_pass'); if (p) { const none = (g.fields.wifi.sec === 'nopass'); p.disabled = none; p.closest('.fld').style.opacity = none ? 0.4 : 1; } }

  let timer;
  function schedule() { clearTimeout(timer); ['savePng', 'saveSvg', 'copyImg', 'shareImg', 'print'].forEach(id => { const b = $('#' + id); if (b) b.disabled = true; }); timer = setTimeout(renderGen, 120); }

  function readOpts() {
    const o = g.opt;
    o.fg = $('#fg').value; o.bg = $('#bg').value; o.transparent = $('#tr').checked; o.ecc = $('#ecc').value; o.px = +$('#px').value; o.margin = +$('#margin').value;
    o.style = ($('#styles .on') || { dataset: { v: 'square' } }).dataset.v;
    store.set('opt', o);
  }
  function applyOpts() {
    const o = g.opt; $('#fg').value = o.fg; $('#bg').value = o.bg; $('#tr').checked = o.transparent; $('#ecc').value = o.ecc; $('#px').value = String(o.px); $('#margin').value = o.margin; $('#mv').textContent = o.margin;
    document.querySelectorAll('#styles .chip').forEach((c) => c.classList.toggle('on', c.dataset.v === o.style));
    $('#bg').disabled = o.transparent;
  }
  ['fg', 'bg', 'tr', 'ecc', 'px', 'margin'].forEach((id) => $('#' + id).addEventListener('input', () => { $('#mv').textContent = $('#margin').value; $('#bg').disabled = $('#tr').checked; readOpts(); schedule(); }));
  $('#styles').onclick = (e) => { if (!e.target.dataset.v) return; document.querySelectorAll('#styles .chip').forEach((c) => c.classList.toggle('on', c === e.target)); readOpts(); schedule(); };

  /* logo */
  function setLogo(img, name) { g.logo = img; g.logoName = name; $('#logoName').textContent = name || ''; $('#logoClr').hidden = !img; schedule(); }
  $('#logoBtn').onclick = () => $('#logoFile').click();
  $('#logoFile').onchange = async (e) => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try { setLogo(await bitmapFrom(f), f.name); } catch (er) { toast(T('Nie udało się wczytać logo')); }
  };
  $('#logoOwn').onclick = () => { const i = new Image(); i.onload = () => setLogo(i, 'Paker'); i.src = window.PAKER_LOGO; };
  $('#logoClr').onclick = () => setLogo(null, '');

  function currentText() { return Q.build(g.type, g.fields[g.type] || {}); }

  function renderGen() {
    if ($('#pgGen').hidden) return;
    readOpts();
    const text = currentText(), cv = $('#cv'), buttons = ['savePng', 'saveSvg', 'copyImg', 'shareImg', 'print'].map((i) => $('#' + i)).filter(Boolean);
    showErr($('#gErr'), ''); $('#gWarn').hidden = true; g.canvas = null; g.text = text;
    const setBtn = (on) => buttons.forEach((b) => (b.disabled = !on));
    if (!text) { cv.hidden = true; $('#cvph').hidden = false; $('#info').textContent = ''; setBtn(false); return; }
    const ecc = g.logo ? 'H' : g.opt.ecc;
    let m;
    try { m = Q.matrix(text, ecc); } catch (e) { cv.hidden = true; $('#cvph').hidden = false; $('#info').textContent = ''; setBtn(false); showErr($('#gErr'), T(ecc !== 'L' ? 'Za dużo danych na jeden kod QR – obniż odporność na uszkodzenia (np. do L) lub skróć treść.' : 'Za dużo danych na jeden kod QR – skróć treść.')); return; }
    cv.hidden = false; $('#cvph').hidden = true;
    const px = Math.min(g.opt.px, 4096), preview = 720;
    const opt = Object.assign({}, g.opt);
    cv.width = cv.height = preview; Q.draw(cv.getContext('2d'), m, opt, preview, g.logo);
    g.matrix = m; g.drawOpt = opt;
    $('#info').textContent = T('wersja {v} · {n}×{n} pól', { v: m.version, n: m.n }) + (g.logo ? ' · ECC H' : '');
    const w = [];
    const c = Q.contrast(opt.fg, opt.transparent ? '#ffffff' : opt.bg);
    if (!opt.transparent && opt.fg !== opt.bg && lumGt(opt.fg, opt.bg)) w.push(T('Kod jaśniejszy od tła (odwrócony) – wiele czytników go nie odczyta.'));
    if (c < 4) w.push(T('Za mały kontrast kodu i tła – kod może się źle skanować.'));
    if (opt.transparent) w.push(T('Przezroczyste tło: na ciemnym tle kod może być nieczytelny.'));
    if (opt.margin < 4) w.push(T('Zbyt mały margines – zalecane co najmniej 4 pola.'));
    if (m.n > 61 && px < 1024) w.push(T('Dużo danych – zapisz kod w większym rozmiarze.'));
    const pixels = cv.getContext('2d').getImageData(0, 0, preview, preview);
    const decoded = jsQR(pixels.data, preview, preview, { inversionAttempts: 'attemptBoth' });
    if (!decoded || decoded.data !== text) w.push(T('Podgląd nie przeszedł próbnego odczytu. Zmień wygląd przed eksportem.'));
    if (w.length) { $('#gWarn').hidden = false; $('#gWarn').textContent = w.join(' '); }
    setBtn(true);
  }
  const lumGt = (a, b) => Q.contrast(a, '#000000') > Q.contrast(b, '#000000');

  function fileBase() { return 'kod-qr-' + g.type; }
  function pngBlob() {
    return new Promise((res) => {
      const c = document.createElement('canvas'), px = g.opt.px; c.width = c.height = px;
      Q.draw(c.getContext('2d'), g.matrix, g.drawOpt, px, g.logo); c.toBlob(res, 'image/png');
    });
  }
  async function logoDataUrl() {
    if (!g.logo) return null;
    const c = document.createElement('canvas'), w = g.logo.naturalWidth || g.logo.width, h = g.logo.naturalHeight || g.logo.height, k = Math.min(1, 512 / Math.max(w, h));
    c.width = Math.round(w * k); c.height = Math.round(h * k); c.getContext('2d').drawImage(g.logo, 0, 0, c.width, c.height); return c.toDataURL('image/png');
  }
  $('#savePng').onclick = async () => saveBlob(fileBase() + '.png', await pngBlob());
  $('#saveSvg').onclick = async () => {
    const svg = Q.toSVG(g.matrix, Object.assign({}, g.drawOpt, { px: g.opt.px, logo: await logoDataUrl() }));
    saveBlob(fileBase() + '.svg', new Blob([svg], { type: 'image/svg+xml' }));
  };
  $('#copyImg').onclick = async () => {
    const b = await pngBlob();
    try {
      if (desktop) { await window.paker.copyImage(await blobToDataURL(b)); } else await navigator.clipboard.write([new ClipboardItem({ 'image/png': b })]);
      toast(T('Obraz skopiowany'));
    } catch (e) { toast(T('Przeglądarka nie pozwala kopiować obrazu – użyj „Zapisz PNG”')); }
  };
  if ($('#shareImg')) $('#shareImg').onclick = async () => shareBlob(fileBase() + '.png', await pngBlob());
  if ($('#print')) $('#print').onclick = () => { const c = $('#cv'); c.width = c.height = 1200; Q.draw(c.getContext('2d'), g.matrix, g.drawOpt, 1200, g.logo); window.print(); setTimeout(renderGen, 300); };

  /* z wyniku skanowania do generatora */
  function loadIntoGenerator(text) {
    const p = Q.parse(text);
    const map = { wifi: () => ({ ssid: p.fields.ssid, pass: p.fields.pass, sec: ['WPA', 'WEP', 'nopass'].includes(p.fields.sec) ? p.fields.sec : 'WPA', hidden: p.fields.hidden }), url: () => ({ url: p.fields.url }), email: () => p.fields, tel: () => p.fields, sms: () => p.fields, geo: () => p.fields };
    if (map[p.kind]) { g.type = p.kind; g.fields[p.kind] = map[p.kind](); } else { g.type = 'text'; g.fields.text = { text }; }
    store.set('type', g.type); showTab('gen'); renderTypes(); renderForm(); renderGen();
  }

  /* ====================== start ====================== */
  applyOpts(); renderTypes(); renderForm(); renderHist();
  const q = new URLSearchParams(location.search);
  if (q.get('tab') === 'gen') showTab('gen');
  window.__paker = { g, decodeBitmap, decodeAll };
})();
