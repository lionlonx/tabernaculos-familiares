/* Tabernáculos Familiares — núcleo: utilidades, conexión y piezas comunes */
'use strict';

const C = Object.assign({
  NOMBRE: 'Tabernáculos Familiares',
  LEMA: 'Fortaleciendo familias, edificando hogares y creciendo en la presencia de Dios.',
  LOGO_URL: '', WHATSAPP_SOPORTE: '', CORREO_SOPORTE: ''
}, window.TF_CONFIG || {});
const DEMO = !(C.SUPABASE_URL && C.SUPABASE_ANON_KEY);

const S = { user: null, profile: null, config: {}, loginMode: 'user', recovery: false };
let API = null;

/* ---------- utilidades ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nl2br = s => esc(s).replace(/\n/g, '<br>');
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'id-' + Date.now().toString(36) + Math.random().toString(36).slice(2));
const groupBy = (arr, k) => arr.reduce((m, x) => ((m[x[k]] ||= []).push(x), m), {});
const pad = (n, l = 3) => String(n ?? 0).padStart(l, '0');
const codigo = p => 'TF-' + pad(p.codigo);
const firstName = n => String(n || '').trim().split(/\s+/)[0] || '';
const initials = n => String(n || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0] || '').join('').toUpperCase();
const hue = s => { let h = 0; for (const c of String(s || '')) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };

/* ---------- fechas (hora de Colombia) ---------- */
const TZ = 'America/Bogota';
const _dfmt = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' });
const todayStr = () => _dfmt.format(new Date());
const dayOf = ts => (ts ? _dfmt.format(new Date(ts)) : '');
const _d = d => new Date(String(d).slice(0, 10) + 'T12:00:00Z');
const addDays = (d, n) => { const x = _d(d); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const diffDays = (a, b) => Math.round((_d(a) - _d(b)) / 864e5);
const lastSaturday = from => addDays(from, -((_d(from).getUTCDay() + 1) % 7));
const nextSaturday = from => addDays(from, (6 - _d(from).getUTCDay() + 7) % 7);
const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const MESL = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const DIA = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
const fmtDate = d => { if (!d) return '—'; const x = _d(d); return `${DIA[x.getUTCDay()]} ${x.getUTCDate()} ${MES[x.getUTCMonth()]} ${x.getUTCFullYear()}`; };
const fmtDateTime = ts => (ts ? new Date(ts).toLocaleString('es-CO', { timeZone: TZ, day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : '—');
function timeAgo(ts) {
  if (!ts) return 'nunca';
  const m = Math.floor((Date.now() - new Date(ts).getTime()) / 60000);
  if (m < 1) return 'hace un momento';
  if (m < 60) return `hace ${m} min`;
  const h = Math.floor(m / 60);
  if (h < 24) return `hace ${h} h`;
  const d = Math.floor(h / 24);
  if (d === 1) return 'ayer';
  if (d < 30) return `hace ${d} días`;
  const mo = Math.floor(d / 30);
  return mo === 1 ? 'hace 1 mes' : `hace ${mo} meses`;
}

/* ---------- iconos ---------- */
const ICONS = {
  home: '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  book: '<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>',
  bookopen: '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  chart: '<path d="M3 3v18h18"/><path d="M18 17V9M13 17V5M8 17v-3"/>',
  settings: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
  help: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  camera: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z"/><circle cx="12" cy="13" r="3.5"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5"/><path d="M12 3v12"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
  print: '<path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
  flame: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.09-3.09a2 2 0 0 0-2.82 0L6 21"/>',
  inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
  alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4M12 17h.01"/>',
  arrow: '<path d="M5 12h14M12 5l7 7-7 7"/>',
  back: '<path d="M19 12H5M12 19l-7-7 7-7"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/>',
  mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 5L2 7"/>',
  lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  eye: '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
  chat: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  wa: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>',
  music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
  sparkle: '<path d="M12 3l1.9 5.8L20 10l-6.1 1.2L12 17l-1.9-5.8L4 10l6.1-1.2z"/><path d="M19 17v4M17 19h4"/>',
  bookmark: '<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/>',
  history: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>',
  trash: '<path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.9.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>'
};
const icon = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ''}</svg>`;

const logo = (size = 48, onDark = false) => `<img class="lg" src="${esc(C.LOGO_URL || (onDark ? 'img/marca-clara.png' : 'img/marca.png'))}" alt="" style="height:${size}px;width:auto">`;

/* ---------- estados ---------- */
const ST = {
  aldia: ['Al día', 'ok', 'check'],
  revision: ['En revisión', 'info', 'clock'],
  pendiente: ['Pendiente', 'warn', 'minus'],
  sin_ingresar: ['Sin ingresar', 'bad', 'x'],
  encurso: ['En curso', 'neutral', 'clock'],
  sinsemana: ['Sin actividad', 'neutral', 'minus'],
  insc: ['Por aprobar', 'gold', 'clock'],
  rechazado: ['Rechazada', 'bad', 'x']
};
const badge = k => { const s = ST[k] || ST.sinsemana; return `<span class="badge ${s[1]}">${s[0]}</span>`; };

function avatar(p, size = 44, cls = '') {
  const n = p?.nombre || '?';
  return `<span class="av ${cls}" style="--s:${size}px;--h:${hue(n)}"><span>${esc(initials(n))}</span>${p?.foto ? `<img data-path="${esc(p.foto)}" alt="">` : ''}</span>`;
}

/* ---------- imágenes privadas ---------- */
let URLC = {};
setInterval(() => { URLC = {}; }, 50 * 60 * 1000);
async function hydrate(root = document) {
  const imgs = $$('img[data-path]', root);
  if (!imgs.length) return;
  const need = [...new Set(imgs.map(i => i.dataset.path).filter(p => p && !URLC[p]))];
  if (need.length) { try { Object.assign(URLC, await API.fileUrls(need)); } catch (e) { console.warn(e); } }
  for (const i of imgs) {
    const u = URLC[i.dataset.path];
    i.removeAttribute('data-path');
    if (u) { i.onload = () => i.classList.add('ld'); i.src = u; }
  }
}
function resizeImage(file, max = 1400, q = 0.82) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => {
      const s = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src);
      c.toBlob(b => (b ? res(b) : rej(new Error('No se pudo procesar la imagen'))), 'image/jpeg', q);
    };
    img.onerror = () => rej(new Error('Ese archivo no es una imagen válida'));
    img.src = URL.createObjectURL(file);
  });
}
async function uploadPhoto(file, tag) {
  const blob = await resizeImage(file, DEMO ? 700 : 1400, DEMO ? 0.7 : 0.82);
  return API.upload('fotos', `${S.user.id}/${Date.now()}-${tag}.jpg`, blob, 'image/jpeg');
}

/* ---------- avisos, ventanas ---------- */
function toast(msg, type = 'ok') {
  let w = $('#toasts');
  if (!w) { w = document.createElement('div'); w.id = 'toasts'; document.body.append(w); }
  const t = document.createElement('div');
  t.className = 'toast ' + type;
  t.innerHTML = `${icon(type === 'error' ? 'alert' : 'check')}<span>${esc(msg)}</span>`;
  w.append(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 300); }, 4200);
}
function errMsg(e) {
  const m = String(e?.message || e || '');
  const map = [
    [/invalid login credentials/i, 'Correo o contraseña incorrectos.'],
    [/already registered|already been registered/i, 'Ese correo ya está registrado.'],
    [/email not confirmed/i, 'Debes confirmar tu correo antes de ingresar. Revisa tu bandeja de entrada.'],
    [/rate limit|too many/i, 'Demasiados intentos. Espera unos minutos y vuelve a intentar.'],
    [/password should be at least/i, 'La contraseña debe tener al menos 6 caracteres.'],
    [/failed to fetch|networkerror/i, 'No hay conexión. Revisa tu internet e inténtalo de nuevo.'],
    [/duplicate key.*informes/i, 'Este tabernáculo ya fue enviado.'],
    [/row-level security/i, 'No tienes permiso para hacer esto.'],
    [/different from the old/i, 'La nueva contraseña debe ser diferente a la anterior.']
  ];
  for (const [re, t] of map) if (re.test(m)) return t;
  return m || 'Ocurrió un error. Inténtalo de nuevo.';
}
function modal(html, { wide = false, cls = '', onClose } = {}) {
  const m = document.createElement('div');
  m.className = 'modal-bg ' + cls;
  m.innerHTML = `<div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true"><button class="modal-x" aria-label="Cerrar">${icon('x')}</button>${html}</div>`;
  document.body.append(m);
  document.body.classList.add('noscroll');
  const onKey = e => { if (e.key === 'Escape') close(); };
  function close() {
    document.removeEventListener('keydown', onKey);
    m.classList.add('out');
    setTimeout(() => { m.remove(); if (!$('.modal-bg')) document.body.classList.remove('noscroll'); }, 200);
    onClose && onClose();
  }
  document.addEventListener('keydown', onKey);
  m.addEventListener('click', e => { if (e.target === m || e.target.closest('.modal-x') || e.target.closest('[data-close]')) close(); });
  hydrate(m);
  return { el: m, close };
}
function confirmar(titulo, texto, okLabel = 'Confirmar', danger = false) {
  return new Promise(res => {
    let ans = false;
    const md = modal(`<h2>${esc(titulo)}</h2><p class="muted">${esc(texto)}</p>
      <div class="modal-actions"><button class="btn ghost" data-close>Cancelar</button><button class="btn ${danger ? 'danger' : 'primary'}" id="cf-ok">${esc(okLabel)}</button></div>`, { onClose: () => res(ans) });
    $('#cf-ok', md.el).onclick = () => { ans = true; md.close(); };
  });
}
async function busy(btn, fn) {
  if (!btn || btn.disabled) return;
  const o = btn.innerHTML;
  btn.disabled = true; btn.innerHTML = '<span class="spin"></span>';
  try { return await fn(); }
  catch (e) { console.error(e); toast(errMsg(e), 'error'); }
  finally { btn.disabled = false; btn.innerHTML = o; }
}
function lightbox(src) { modal(`<img src="${esc(src)}" alt="Fotografía">`, { cls: 'lightbox' }); }
document.addEventListener('click', e => {
  const a = e.target.closest('[data-zoom]');
  if (a) { e.preventDefault(); const img = $('img', a); if (img?.src) lightbox(img.src); }
});

const waLink = (cel, text = '') => {
  let n = String(cel || '').replace(/\D/g, '');
  if (n.length === 10) n = '57' + n;
  return n ? `https://wa.me/${n}${text ? '?text=' + encodeURIComponent(text) : ''}` : '';
};

/* ---------- imprimir / exportar ---------- */
function printHTML(html, title = '') {
  const pa = $('#print-area');
  pa.innerHTML = (title ? `<div class="p-head">${logo(30)}<b>${esc(C.NOMBRE)}</b><span>${esc(title)} · ${fmtDateTime(new Date())}</span></div>` : '') + html;
  document.body.classList.add('printing');
  const done = () => { document.body.classList.remove('printing'); pa.innerHTML = ''; window.removeEventListener('afterprint', done); };
  window.addEventListener('afterprint', done);
  const imgs = $$('img', pa).filter(i => !i.complete);
  Promise.race([Promise.all(imgs.map(i => new Promise(r => { i.onload = i.onerror = r; }))), new Promise(r => setTimeout(r, 6000))])
    .then(() => setTimeout(() => window.print(), 120));
}

/* ---------- imágenes de los 7 momentos ---------- */
const MOM_MAX = 8;
/* Imágenes fijas de cada momento (5-dic): ya no se suben por semana. */
const MOM_FIJAS = { oracion: 'img/momentos/oracion.jpg', adoracion: 'img/momentos/adoracion.jpg', palabra: 'img/momentos/palabra.jpg', reflexion: 'img/momentos/reflexion.jpg', ministracion: 'img/momentos/ministracion.jpg', mensaje: 'img/momentos/mensaje.jpg', versiculo: 'img/momentos/versiculo.jpg' };
const momImgs = (t, k) => MOM_FIJAS[k] ? [MOM_FIJAS[k]] : [];
function momGaleria(t, k, lazy = true) {
  const im = momImgs(t, k);
  if (!im.length) return '';
  return `<div class="mom-gal n${Math.min(im.length, 3)}">${im.map((p, i) => `<a href="#" data-zoom class="mom-fig" style="--d:${(i * 0.09).toFixed(2)}s"><img src="${esc(p)}" alt="Imagen ${i + 1} del momento" ${lazy ? 'loading="lazy"' : ''}><i class="mom-zoom">${icon('search')}</i></a>`).join('')}</div>`;
}
let _pdfjs = null;
async function pdfToImages(file, maxPages = MOM_MAX) {
  if (!_pdfjs) {
    await new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js'; s.onload = res; s.onerror = () => rej(new Error('No se pudo abrir el PDF. Revisa tu conexión a internet.')); document.head.appendChild(s); });
    _pdfjs = window.pdfjsLib;
    _pdfjs.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
  }
  const pdf = await _pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
  const out = [];
  for (let n = 1; n <= Math.min(pdf.numPages, maxPages); n++) {
    const page = await pdf.getPage(n), w = page.getViewport({ scale: 1 }).width;
    const vp = page.getViewport({ scale: Math.min(3, (DEMO ? 900 : 1800) / w) });
    const c = document.createElement('canvas'); c.width = Math.round(vp.width); c.height = Math.round(vp.height);
    const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
    await page.render({ canvasContext: ctx, viewport: vp, intent: 'print' }).promise;
    out.push(await new Promise((r, j) => c.toBlob(b => (b ? r(b) : j(new Error('No se pudo convertir el PDF'))), 'image/jpeg', DEMO ? 0.68 : 0.86)));
  }
  return out;
}
const momImage = f => resizeImage(f, DEMO ? 900 : 2000, DEMO ? 0.7 : 0.86);
const tableHTML = rows => {
  if (!rows.length) return '<p>Sin datos.</p>';
  const keys = Object.keys(rows[0]);
  return `<table><thead><tr>${keys.map(k => `<th>${esc(k)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${keys.map(k => `<td>${esc(r[k])}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
};
function exportXLSX(filename, sheets) {
  if (!window.XLSX) { toast('El exportador aún está cargando. Inténtalo en unos segundos.', 'error'); return; }
  const wb = XLSX.utils.book_new();
  for (const [name, rows] of sheets) {
    const data = rows.length ? rows : [{ 'Sin datos': '' }];
    const ws = XLSX.utils.json_to_sheet(data);
    ws['!cols'] = Object.keys(data[0]).map(k => ({ wch: Math.min(48, Math.max(k.length, ...data.slice(0, 200).map(r => String(r[k] ?? '').length)) + 2) }));
    XLSX.utils.book_append_sheet(wb, ws, name.slice(0, 31));
  }
  XLSX.writeFile(wb, filename);
}

/* ---------- selector de fotos ---------- */
function photoPicker(name, titulo, sub, path, wide = false) {
  return `<label class="photo-pick ${wide ? 'wide' : ''}" data-pp="${name}">
    <span class="pp-prev">${path ? `<img data-path="${esc(path)}" alt="">` : icon(wide ? 'image' : 'user')}</span>
    <span><b>${esc(titulo)}</b><span>${esc(sub)}</span></span>
    <input type="file" accept="image/*"></label>`;
}
function bindPhotoPickers(root, store) {
  $$('[data-pp]', root).forEach(pp => {
    $('input', pp).addEventListener('change', e => {
      const f = e.target.files[0]; if (!f) return;
      store[pp.dataset.pp] = f;
      $('.pp-prev', pp).innerHTML = `<img src="${URL.createObjectURL(f)}" class="ld" alt="">`;
    });
  });
}

/* ---------- integrantes (formulario) ---------- */
const PARENTESCOS = ['Esposo(a)', 'Hijo(a)', 'Padre', 'Madre', 'Hermano(a)', 'Abuelo(a)', 'Nieto(a)', 'Tío(a)', 'Sobrino(a)', 'Primo(a)', 'Suegro(a)', 'Amigo(a)', 'Conocido(a)', 'Otro'];

/* ---------- los tres modelos de tabernáculo (definidos por el ministerio) ---------- */
const MODELOS = [
  { nombre: 'Modelo 1. El líder como mentor en su familia', desc: 'Debe ser prioridad de cada líder que los miembros de su hogar conozcan y sigan el camino de Dios, procurando que sean ellos los primeros en recibir acompañamiento y pastoreo espiritual.' },
  { nombre: 'Modelo 2. El líder y su familia comprometidos en la extensión del Reino de Dios', desc: 'El líder motivará y activará a los miembros de su hogar (esposo(a), hijos y demás familiares) para que cada uno invite a las personas con quienes se relaciona, con el propósito de que conozcan la Palabra de Dios.' },
  { nombre: 'Modelo 3. El líder como influencia', desc: 'Corresponde al trabajo de evangelización y pastoreo que desarrolla el líder en los hogares que le han sido asignados. Su primer objetivo es alcanzar y ganar para Cristo a los integrantes de la familia que visita.' }
];
const modeloPick = (sel, name = 'modelo') => `<div class="modelos">${[...MODELOS, ...(sel && !MODELOS.some(m => m.nombre === sel) ? [{ nombre: sel, desc: 'Modelo anterior. Te recomendamos elegir uno de los tres de arriba.' }] : [])].map(m => `<label class="modelo"><input type="radio" name="${name}" value="${esc(m.nombre)}" required ${m.nombre === sel ? 'checked' : ''}><span><b>${esc(m.nombre)}</b><small>${esc(m.desc)}</small></span></label>`).join('')}</div>`;

/* ---------- avance individual ----------
   Cada familia va a su ritmo. El primer tabernáculo se habilita el primer sábado desde que se inscribió;
   cada uno de los siguientes, el sábado posterior a la entrega del anterior. No se puede saltar ninguno. */
function progreso(tabs, infByTab, desde, today = todayStr()) {
  const semanas = []; let abre = nextSaturday(dayOf(desde) || today), siguiente = null;
  for (const t of tabs.slice().sort((a, b) => a.numero - b.numero)) {
    const inf = infByTab[t.id] || null;
    if (abre > today && !inf) { siguiente = { t, abre }; break; }
    semanas.push({ t, abre, inf });
    if (!inf) break;
    // semanas pasadas al sistema por el admin (familias que ya venían adelantadas): la siguiente se abre de una vez
    abre = inf.migrado ? today : nextSaturday(addDays(dayOf(inf.enviado_at) || today, 1));
  }
  return { semanas, siguiente, actual: semanas.at(-1) || null };
}
function intRow(i = {}) {
  const k = uid().slice(0, 8);
  return `<div class="int-card" data-id="${esc(i.id || '')}">
    <div class="int-head"><span class="int-n">Integrante</span><button type="button" class="icon-btn rm" aria-label="Quitar integrante">${icon('trash')}</button></div>
    <div class="grid g2">
      <label class="field"><span>Nombre completo</span><input type="text" data-f="nombre" value="${esc(i.nombre)}" required placeholder="Nombre y apellidos"></label>
      <label class="field"><span>Parentesco con el avivador</span><select data-f="parentesco" required><option value="">Selecciona…</option>${PARENTESCOS.map(p => `<option ${i.parentesco === p ? 'selected' : ''}>${p}</option>`).join('')}${i.parentesco && !PARENTESCOS.includes(i.parentesco) ? `<option selected>${esc(i.parentesco)}</option>` : ''}</select></label>
      <label class="field"><span>Número celular</span><input type="tel" data-f="celular" value="${esc(i.celular)}" placeholder="Opcional"></label>
      <div class="field"><span>¿Asiste a la iglesia?</span><div class="yn"><label><input type="radio" name="as_${k}" value="si" ${i.asiste_iglesia ? 'checked' : ''}>Sí</label><label><input type="radio" name="as_${k}" value="no" ${i.asiste_iglesia ? '' : 'checked'}>No</label></div></div>
    </div></div>`;
}
function bindInts(root) {
  const box = $('#ints', root);
  $('#add-int', root).onclick = () => { box.insertAdjacentHTML('beforeend', intRow()); $('.int-card:last-child input', box).focus(); };
  box.addEventListener('click', e => { const b = e.target.closest('.rm'); if (b) b.closest('.int-card').remove(); });
}
const readInts = root => $$('#ints .int-card', root).map(c => ({
  id: c.dataset.id || null,
  nombre: $('[data-f=nombre]', c).value.trim(),
  parentesco: $('[data-f=parentesco]', c).value,
  celular: $('[data-f=celular]', c).value.trim(),
  asiste_iglesia: $('input[type=radio]:checked', c)?.value === 'si'
})).filter(i => i.nombre);

/* ---------- versículo imprimible ---------- */
const verseCard = t => `<div class="verse">
  <div class="v-logo">${logo(44)}</div>
  <p class="v-q">${esc(t.versiculo || '')}</p>
  <div class="v-ref">${esc(t.referencia || '')}</div>
  <div class="v-orn">Tabernáculo ${t.numero} · ${esc(C.NOMBRE)}</div>
</div>`;

/* ---------- conexión real (Supabase) ---------- */
const siteUrl = () => location.origin + location.pathname;
function supaAPI() {
  const sb = window.supabase.createClient(C.SUPABASE_URL, C.SUPABASE_ANON_KEY);
  const ok = ({ data, error }) => { if (error) throw error; return data; };
  const match = (q, m) => { for (const [k, v] of Object.entries(m || {})) q = q.eq(k, v); return q; };
  return {
    async getSession() { const { data } = await sb.auth.getSession(); const u = data.session?.user; return u ? { id: u.id, email: u.email } : null; },
    async signIn(email, password) { const d = ok(await sb.auth.signInWithPassword({ email, password })); return { id: d.user.id, email: d.user.email }; },
    async signUp(email, password, meta) {
      const d = ok(await sb.auth.signUp({ email, password, options: { data: meta, emailRedirectTo: siteUrl() } }));
      if (d.user && d.user.identities && d.user.identities.length === 0) throw new Error('already registered');
      return { id: d.user?.id, email, session: !!d.session };
    },
    async signOut() { await sb.auth.signOut(); },
    async resetPassword(email) { ok(await sb.auth.resetPasswordForEmail(email, { redirectTo: siteUrl() })); },
    async updatePassword(password) { ok(await sb.auth.updateUser({ password })); },
    onRecovery(cb) { sb.auth.onAuthStateChange(ev => { if (ev === 'PASSWORD_RECOVERY') cb(); }); },
    async select(table, filters = {}, { order, asc = true, gte } = {}) {
      let all = [], from = 0;
      for (;;) {
        let q = match(sb.from(table).select('*'), filters);
        if (gte) q = q.gte(gte[0], gte[1]);
        if (order) q = q.order(order, { ascending: asc });
        const d = ok(await q.range(from, from + 999));
        all = all.concat(d);
        if (d.length < 1000) break;
        from += 1000;
      }
      return all;
    },
    async insert(table, row) { return ok(await sb.from(table).insert(row).select()); },
    async add(table, row) { ok(await sb.from(table).insert(row)); },
    async update(table, m, patch) { return ok(await match(sb.from(table).update(patch), m).select()); },
    async upsert(table, row, onConflict, ignore = false) { ok(await sb.from(table).upsert(row, { onConflict, ignoreDuplicates: ignore })); },
    async remove(table, m) { ok(await match(sb.from(table).delete(), m)); },
    async upload(bucket, path, blob, contentType) { ok(await sb.storage.from(bucket).upload(path, blob, { contentType, upsert: false })); return path; },
    async fileUrls(paths) {
      const d = ok(await sb.storage.from('fotos').createSignedUrls(paths, 3600));
      const out = {}; for (const r of d) if (r.signedUrl) out[r.path] = r.signedUrl; return out;
    },
    publicUrl(bucket, path) { return sb.storage.from(bucket).getPublicUrl(path).data.publicUrl; }
  };
}

/* ---------- configuración y sesión ---------- */
async function loadConfig() {
  const c = { dias_gracia: 1, modelos: MODELOS.map(m => m.nombre), manual: null };
  try { for (const r of await API.select('config')) c[r.clave] = r.valor; } catch (e) { console.warn(e); }
  S.config = c;
}
async function saveConfig(clave, valor) { await API.upsert('config', { clave, valor }, 'clave'); S.config[clave] = valor; }
async function audit(accion, detalle = '') {
  try { await API.insert('auditoria', { admin_id: S.user.id, admin_nombre: S.profile.nombre, accion, detalle }); } catch (e) { console.warn(e); }
}
async function setUser(u) {
  S.user = u;
  const [p] = await API.select('profiles', { id: u.id });
  S.profile = p || null;
  if (p) recordLogin();
}
async function recordLogin() {
  const d = todayStr(), k = `tf_ing_${S.user.id}_${d}`;
  try {
    if (localStorage.getItem(k)) return;
    await API.upsert('ingresos', { user_id: S.user.id, dia: d }, 'user_id,dia', true);
    await API.update('profiles', { id: S.user.id }, { last_login: new Date().toISOString() });
    localStorage.setItem(k, '1');
  } catch (e) { console.warn(e); }
}
async function logout() {
  await API.signOut();
  S.user = null; S.profile = null; AD = null;
  $('#shell')?.remove();
  go('#/login');
}
