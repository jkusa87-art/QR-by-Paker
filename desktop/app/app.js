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
  </nav>

  <div class="page" id="pgScan">
    <section class="card"><h2>${T('Kamera')} <span class="sp"></span><select id="cams" style="width:auto;max-width:55%" hidden></select></h2>
      <div class="pad">
        <div class="vwrap" id="vwrap"><video id="vid" playsinline muted></video><canvas id="ovl"></canvas><div class="ph" id="vph">${T('Kamera jest wyłączona.')}<br>${T('Naciśnij „Włącz kamerę”, aby skanować.')}</div></div>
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
      el.innerHTML = `<div class="hd"><span class="tag s3">${esc(T(KIND_PL[p.kind] || 'Tekst'))}</span>${it.fmt && it.fmt !== 'qr_code' ? '<span class="tag s1">' + esc(it.fmt.replace('_', ' ')) + '</span>' : ''}<span class="sp" style="flex:1"></span>${source ? '<small style="color:var(--mut)">' + esc(source) + '</small>' : ''}</div>${body}<div class="ac"><button class="btn sm" data-a="copy">${T('Kopiuj całość')}</button>${acts}${it.fmt && it.fmt !== 'qr_code' ? '' : '<button class="bt…43601 tokens truncated…
        L.push('END:VCARD');
        return L.join('\r\n');
      },
    },
    geo: {
      label: 'Lokalizacja',
      build: (f) => {
        const coord = (v) => /^-?\d+(?:[.,]\d+)?$/.test(String(v ?? '').trim()) ? Number(String(v).replace(',', '.')) : NaN;
        const la = coord(f.lat), lo = coord(f.lon);
        if (!isFinite(la) || !isFinite(lo) || Math.abs(la) > 90 || Math.abs(lo) > 180) return '';
        return 'geo:' + la + ',' + lo;
      },
    },
  };
  const build = (type, fields) => (TYPES[type] ? TYPES[type].build(fields || {}) : '');

  /* ---------- rozpoznawanie treści zeskanowanego kodu ---------- */
  function splitEsc(s, sep) {
    const out = []; let cur = '';
    for (let i = 0; i < s.length; i++) {
      if (s[i] === '\\' && i + 1 < s.length) { cur += s[i + 1]; i++; }
      else if (s[i] === sep) { out.push(cur); cur = ''; }
      else cur += s[i];
    }
    out.push(cur);
    return out;
  }

  function parse(text) {
    const t = String(text || '');
    let m;
    if (/^WIFI:/i.test(t)) {
      const f = { ssid: '', pass: '', sec: 'nopass', hidden: false };
      const body = t.slice(5);
      // pola rozdzielone nieescapowanym „;”, klucz od wartości nieescapowanym „:”
      for (const part of splitRaw(body, ';')) {
        const i = part.indexOf(':'); if (i < 0) continue;
        const k = part.slice(0, i).toUpperCase(), v = part.slice(i + 1).replace(/\\(.)/g, '$1');
        if (k === 'S') f.ssid = v; else if (k === 'P') f.pass = v; else if (k === 'T') f.sec = v || 'nopass'; else if (k === 'H') f.hidden = /^true$/i.test(v);
      }
      return { kind: 'wifi', label: 'Sieć Wi-Fi', fields: f };
    }
    if (/^https?:\/\//i.test(t.trim()) && !/\s/.test(t.trim())) return { kind: 'url', label: 'Link', fields: { url: t.trim() } };
    if ((m = /^mailto:([^?]*)(\?(.*))?$/i.exec(t.trim()))) {
      const q = {}; (m[3] || '').split('&').forEach((p) => { const i = p.indexOf('='); if (i > 0) { try { q[p.slice(0, i).toLowerCase()] = decodeURIComponent(p.slice(i + 1)); } catch (e) { q[p.slice(0, i).toLowerCase()] = p.slice(i + 1); } } });
      return { kind: 'email', label: 'E-mail', fields: { to: m[1], subject: q.subject || '', body: q.body || '' } };
    }
    if ((m = /^tel:(.+)$/i.exec(t.trim()))) return { kind: 'tel', label: 'Telefon', fields: { tel: m[1] } };
    if ((m = /^(?:SMSTO|SMS):([^:?]+)[:?]?(?:body=)?([\s\S]*)$/i.exec(t.trim()))) return { kind: 'sms', label: 'SMS', fields: { tel: m[1], msg: m[2] } };
    if ((m = /^geo:(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)$/i.exec(t.trim())) && Math.abs(Number(m[1])) <= 90 && Math.abs(Number(m[2])) <= 180) return { kind: 'geo', label: 'Lokalizacja', fields: { lat: m[1], lon: m[2] } };
    if (/^BEGIN:VCARD/i.test(t)) {
      const f = {};
      t.split(/\r?\n/).forEach((l) => {
        const i = l.indexOf(':'); if (i < 0) return;
        const k = l.slice(0, i).split(';')[0].toUpperCase(), v = l.slice(i + 1);
        if (k === 'FN') f.name = unesc(v); else if (k === 'ORG') f.org = unesc(v); else if (k === 'TEL' && !f.tel) f.tel = unesc(v); else if (k === 'EMAIL' && !f.email) f.email = unesc(v); else if (k === 'URL') f.url = unesc(v);
      });
      return { kind: 'vcard', label: 'Kontakt', fields: f };
    }
    return { kind: 'text', label: 'Tekst', fields: { text: t } };
  }
  function splitRaw(s, sep) { // dzieli na nieescapowanym separatorze, zostawiając escape'y
    const out = []; let cur = '';
    for (let i = 0; i < s.length; i++) {
      if (s[i] === '\\' && i + 1 < s.length) { cur += s[i] + s[i + 1]; i++; }
      else if (s[i] === sep) { out.push(cur); cur = ''; }
      else cur += s[i];
    }
    out.push(cur);
    return out;
  }
  function unesc(s) { return String(s).replace(/\\(.)/g, (_, c) => /n/i.test(c) ? '\n' : c); }

  /* ---------- macierz QR ---------- */
  const ECC = ['L', 'M', 'Q', 'H'];
  function matrix(text, ecc) {
    const qr = qrcode(0, ECC.includes(ecc) ? ecc : 'M');
    qr.addData(String(text), 'Byte');
    qr.make();
    const n = qr.getModuleCount();
    const get = (r, c) => r >= 0 && c >= 0 && r < n && c < n && qr.isDark(r, c);
    return { n, version: (n - 17) / 4, get };
  }

  /* Czy moduł należy do wzoru wyszukiwania (3 duże kwadraty w rogach)? */
  const inFinder = (n, r, c) => (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7);

  /* ---------- kontrast ---------- */
  function lum(hex) {
    const v = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)));
    return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
  }
  function contrast(a, b) { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }

  /* ---------- rysowanie: wspólna lista kształtów dla Canvas i SVG ---------- */
  /* Zwraca { size, rects:[{x,y,w,h,r}] } w jednostkach modułu (z marginesem). */
  function shapes(m, opt) {
    const q = opt.margin == null ? 4 : opt.margin;
    const total = m.n + q * 2;
    const rects = [];
    const round = opt.style === 'round';
    for (let r = 0; r < m.n; r++) for (let c = 0; c < m.n; c++) {
      if (!m.get(r, c)) continue;
      if (round && !inFinder(m.n, r, c)) { const g = opt.gap == null ? 0 : opt.gap; rects.push({ x: c + q + g, y: r + q + g, w: 1 - 2 * g, h: 1 - 2 * g, r: (opt.dr == null ? 0.4 : opt.dr) }); }
      else if (round) rects.push({ x: c + q, y: r + q, w: 1, h: 1, r: opt.fr == null ? 0 : opt.fr });
      else rects.push({ x: c + q, y: r + q, w: 1, h: 1, r: 0 });
    }
    return { total, rects, q };
  }

  /* Pole na logo (w modułach): ok. 20 % szerokości, parzyste, wyśrodkowane. */
  function logoBox(m, opt) {
    const q = opt.margin == null ? 4 : opt.margin;
    let s = Math.floor((m.n * 0.2) / 2) * 2;
    if (s < 4) s = 4;
    const o = q + (m.n - s) / 2;
    return { x: o, y: o, s };
  }

  function toSVG(m, opt) {
    // All interpolated SVG attributes are constrained; only embedded PNG logos.
    const color = (v, fallback) => /^#[0-9a-f]{6}$/i.test(v || '') ? v : fallback;
    const num = (v, min, max, fallback) => Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback;
    opt = { ...opt, fg: color(opt.fg, '#000000'), bg: color(opt.bg, '#ffffff'),
      px: num(opt.px, 1, 4096, 512), margin: num(opt.margin, 0, 8, 4),
      gap: num(opt.gap, 0, .2, 0), dr: num(opt.dr, 0, .3, .3), fr: num(opt.fr, 0, .5, 0),
      logo: typeof opt.logo === 'string' && opt.logo.length <= 4000000 && /^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(opt.logo) ? opt.logo : null };
    const sh = shapes(m, opt);
    const fg = opt.fg || '#000000', bg = opt.bg || '#ffffff';
    const lb = opt.logo ? logoBox(m, opt) : null;
    let d = '';
    for (const s of sh.rects) {
      if (lb && s.x + s.w > lb.x && s.x < lb.x + lb.s && s.y + s.h > lb.y && s.y < lb.y + lb.s) continue;
      if (!s.r) d += 'M' + s.x + ' ' + s.y + 'h1v1h-1z';
      else { const r = s.r, w = s.w, x = s.x, y = s.y; d += 'M' + (x + r) + ' ' + y + 'h' + (w - 2 * r) + 'a' + r + ' ' + r + ' 0 0 1 ' + r + ' ' + r + 'v' + (s.h - 2 * r) + 'a' + r + ' ' + r + ' 0 0 1 -' + r + ' ' + r + 'h-' + (w - 2 * r) + 'a' + r + ' ' + r + ' 0 0 1 -' + r + ' -' + r + 'v-' + (s.h - 2 * r) + 'a' + r + ' ' + r + ' 0 0 1 ' + r + ' -' + r + 'z'; }
    }
    let out = '<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ' + sh.total + ' ' + sh.total + '" width="' + (opt.px || 512) + '" height="' + (opt.px || 512) + '" shape-rendering="' + (opt.style === 'round' ? 'geometricPrecision' : 'crispEdges') + '">';
    if (!opt.transparent) out += '<rect width="100%" height="100%" fill="' + bg + '"/>';
    out += '<path fill="' + fg + '" d="' + d + '"/>';
    if (lb) {
      const pad = 0.4;
      out += '<rect x="' + (lb.x - pad) + '" y="' + (lb.y - pad) + '" width="' + (lb.s + 2 * pad) + '" height="' + (lb.s + 2 * pad) + '" rx="1" fill="' + (opt.transparent ? '#ffffff' : bg) + '"/>';
      if (opt.logo) out += '<image x="' + lb.x + '" y="' + lb.y + '" width="' + lb.s + '" height="' + lb.s + '" preserveAspectRatio="xMidYMid meet" href="' + opt.logo + '" xlink:href="' + opt.logo + '"/>';
    }
    return out + '</svg>';
  }

  /* Rysuje na kontekście 2D o boku px. logoImg — gotowy obiekt Image/ImageBitmap lub null. */
  function draw(ctx, m, opt, px, logoImg) {
    const sh = shapes(m, opt), k = px / sh.total;
    const fg = opt.fg || '#000000', bg = opt.bg || '#ffffff';
    const lb = logoImg ? logoBox(m, opt) : null;
    ctx.clearRect(0, 0, px, px);
    if (!opt.transparent) { ctx.fillStyle = bg; ctx.fillRect(0, 0, px, px); }
    ctx.fillStyle = fg;
    ctx.beginPath();
    for (const s of sh.rects) {
      if (lb && s.x + s.w > lb.x && s.x < lb.x + lb.s && s.y + s.h > lb.y && s.y < lb.y + lb.s) continue;
      const x = s.x * k, y = s.y * k, w = s.w * k, h = s.h * k, r = s.r * k;
      if (!r) { ctx.rect(x, y, w, h); continue; }
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }
    ctx.fill();
    if (lb) {
      const pad = 0.4, x = (lb.x - pad) * k, y = (lb.y - pad) * k, s = (lb.s + 2 * pad) * k, r = k;
      ctx.fillStyle = opt.transparent ? '#ffffff' : bg;
      ctx.beginPath();
      ctx.moveTo(x + r, y); ctx.arcTo(x + s, y, x + s, y + s, r); ctx.arcTo(x + s, y + s, x, y + s, r); ctx.arcTo(x, y + s, x, y, r); ctx.arcTo(x, y, x + s, y, r);
      ctx.closePath(); ctx.fill();
      const iw = logoImg.naturalWidth || logoImg.width, ih = logoImg.naturalHeight || logoImg.height;
      const sc = Math.min((lb.s * k) / iw, (lb.s * k) / ih), dw = iw * sc, dh = ih * sc;
      ctx.drawImage(logoImg, lb.x * k + (lb.s * k - dw) / 2, lb.y * k + (lb.s * k - dh) / 2, dw, dh);
    }
  }

  /* Surowe RGBA (bez Canvas) — do testów w Node; tylko styl kwadratowy. */
  function toRGBA(m, scale, margin, fg, bg) {
    const q = margin == null ? 4 : margin, total = m.n + q * 2, W = total * scale;
    const data = new Uint8ClampedArray(W * W * 4);
    for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
      const r = Math.floor(y / scale) - q, c = Math.floor(x / scale) - q;
      const v = m.get(r, c) ? (fg || 0) : (bg == null ? 255 : bg), i = (y * W + x) * 4;
      data[i] = data[i + 1] = data[i + 2] = v; data[i + 3] = 255;
    }
    return { data, width: W, height: W };
  }

  /* Maks. liczba bajtów (UTF-8) dla ECC — ok. wartości wersji 40 */
  const CAPACITY = { L: 2953, M: 2331, Q: 1663, H: 1273 };

  return { TYPES, build, parse, normUrl, safeExternalUrl, matrix, shapes, logoBox, toSVG, draw, toRGBA, contrast, ECC, CAPACITY, inFinder };
});
