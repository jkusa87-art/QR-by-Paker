/* QR by Paker — logika wspólna (generowanie, budowanie i rozpoznawanie treści kodów).
   Działa w przeglądarce, w Electronie, w WebView na Androidzie i w Node (testy). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./qrcode.js'));
  else root.PakerQR = factory(root.qrcode);
})(typeof self !== 'undefined' ? self : this, function (qrcode) {
  qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];

  /* ---------- budowanie treści ---------- */
  const wifiEsc = (s) => String(s).replace(/([\\;,:"])/g, '\\$1');
  const vEsc = (s) => String(s).replace(/([\\;,])/g, '\\$1').replace(/\r?\n/g, '\\n');

  function normUrl(u) {
    u = String(u || '').trim();
    if (!u) return '';
    if (/^[a-z][a-z0-9+.-]*:/i.test(u) && !/^[^/\s]+:\d+(\/|$)/.test(u)) return u; // ma już schemat
    return 'https://' + u.replace(/^\/+/, '');
  }

  // Allow only explicit, well-formed destinations. Unknown schemes remain copyable text.
  function safeExternalUrl(value) {
    if (typeof value !== 'string' || value.length > 8192 || /[\s\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069\\]/u.test(value)) return null;
    let u;
    try { u = new URL(value); } catch { return null; }
    if (/^https?:\/\//i.test(value) && ['http:', 'https:'].includes(u.protocol) && u.hostname && !u.username && !u.password) return u.href;
    if (u.protocol === 'tel:' && /^\+?[0-9][0-9().-]{0,39}$/.test(u.pathname) && !u.search && !u.hash) return u.href;
    if (u.protocol === 'sms:' && /^\+?[0-9][0-9().-]{0,39}$/.test(u.pathname) && !u.hash && [...u.searchParams.keys()].every(k => k === 'body')) return u.href;
    if (u.protocol === 'mailto:' && /^[^?&#@%]+@[^?&#@%]+$/.test(u.pathname) && !u.hash && [...u.searchParams.keys()].every(k => ['subject', 'body'].includes(k)) && !/[\r\n]/.test(u.searchParams.get('subject') || '')) return u.href;
    return null;
  }

  const TYPES = {
    text: { label: 'Tekst', build: (f) => f.text || '' },
    url: { label: 'Link', build: (f) => normUrl(f.url) },
    wifi: {
      label: 'Wi-Fi',
      build: (f) => {
        if (!f.ssid) return '';
        const t = f.sec === 'nopass' ? 'nopass' : f.sec || 'WPA';
        return 'WIFI:T:' + t + ';S:' + wifiEsc(f.ssid) + ';' + (t === 'nopass' ? '' : 'P:' + wifiEsc(f.pass || '') + ';') + (f.hidden ? 'H:true;' : '') + ';';
      },
    },
    email: {
      label: 'E-mail',
      build: (f) => {
        if (!f.to) return '';
        const q = [];
        if (f.subject) q.push('subject=' + encodeURIComponent(f.subject));
        if (f.body) q.push('body=' + encodeURIComponent(f.body));
        return 'mailto:' + f.to.trim() + (q.length ? '?' + q.join('&') : '');
      },
    },
    tel: { label: 'Telefon', build: (f) => (f.tel ? 'tel:' + f.tel.replace(/[\s()-]/g, '') : '') },
    sms: { label: 'SMS', build: (f) => (f.tel ? 'SMSTO:' + f.tel.replace(/[\s()-]/g, '') + ':' + (f.msg || '') : '') },
    vcard: {
      label: 'Kontakt',
      build: (f) => {
        if (!(f.first || f.last || f.org)) return '';
        const L = ['BEGIN:VCARD', 'VERSION:3.0', 'N:' + vEsc(f.last || '') + ';' + vEsc(f.first || '') + ';;;', 'FN:' + vEsc(((f.first || '') + ' ' + (f.last || '')).trim() || f.org)];
        if (f.org) L.push('ORG:' + vEsc(f.org));
        if (f.tel) L.push('TEL;TYPE=CELL:' + vEsc(f.tel));
        if (f.email) L.push('EMAIL:' + vEsc(f.email));
        if (f.url) L.push('URL:' + vEsc(f.url));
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
