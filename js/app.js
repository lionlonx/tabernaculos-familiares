/* Armazón: menú, rutas y arranque */
'use strict';

const NAV_USER = [['inicio', 'Inicio', 'home'], ['tabernaculo', 'Mi tabernáculo', 'flame'], ['historial', 'Historial', 'history'], ['datos', 'Actualizar datos', 'user'], ['manual', 'Manual del mentor-avivador', 'book'], ['soporte', 'Soporte técnico', 'help']];
const NAV_ADMIN = [['admin', 'Inicio', 'home'], ['familias', 'Tabernáculos totales', 'users'], ['mapa', 'Mapa de familias', 'pin'], ['inscripciones', 'Inscripciones', 'inbox'], ['seguimiento', 'Seguimiento semanal', 'calendar'], ['alertas', 'Alertas y pendientes', 'bell'], ['informes', 'Informes y estadísticas', 'chart'],
  ['-', 'Mi familia'], ['inicio', 'Mi familia', 'heart'], ['tabernaculo', 'Mi tabernáculo', 'flame'], ['historial', 'Mi historial', 'history'], ['datos', 'Mis datos y ubicación', 'user'],
  ['-', 'Gestión'], ['contenidos', 'Material por semanas', 'edit'], ['actividades', 'Próximas actividades', 'sparkle'], ['amanual', 'Manual', 'book'], ['asoporte', 'Soporte técnico', 'help'], ['config', 'Configuración', 'settings']];
const ALIAS = { familia: 'familias', contenido: 'contenidos' };

const ROUTES = {
  pub: { login: vLogin, registro: vRegistro, recuperar: vRecuperar, 'nueva-clave': vNuevaClave, 'soporte-publico': vSoportePublico },
  user: { inicio: uInicio, tabernaculo: uTab, historial: uHistorial, datos: uDatos, manual: uManual, soporte: uSoporte },
  admin: { inicio: uInicio, tabernaculo: uTab, historial: uHistorial, datos: uDatos, admin: aDash, familias: aFamilias, mapa: aMapa, familia: aFamilia, inscripciones: aInscripciones, seguimiento: aSeguimiento, alertas: aAlertas, informes: aInformes, contenidos: aContenidos, contenido: aContenido, actividades: aActividades, amanual: aManual, asoporte: aSoporte, config: aConfig }
};

function ensureShell() {
  if ($('#shell')) return;
  const adm = S.profile.role === 'admin', p = S.profile;
  $('#app').innerHTML = `<div class="shell" id="shell"><div class="scrim"></div>
    <aside class="side"><a class="brand" href="#/${adm ? 'admin' : 'inicio'}">${logo(46, true)}<span>${esc(C.NOMBRE)}<small>${adm ? 'Administración' : 'Mi familia'}</small></span></a>
      <nav class="nav"><i class="nav-ind" aria-hidden="true"></i>${(adm ? NAV_ADMIN : NAV_USER).map(([k, l, ic]) => k === '-' ? `<div class="nav-sec">${l}</div>` : `<a href="#/${k}" data-k="${k}">${icon(ic)}<span>${l}</span></a>`).join('')}</nav>
      <div class="side-foot"><div class="me">${avatar(p, 38)}<div><b>${esc(p.nombre || p.correo)}</b><span>${adm ? 'Administrador' : esc(codigo(p))}</span></div><button id="logout" title="Cerrar sesión" aria-label="Cerrar sesión">${icon('logout')}</button></div>
      ${DEMO ? '<div class="demo-pill">Modo demostración</div>' : ''}</div></aside>
    <div class="main-wrap"><header class="top"><button class="icon-btn" id="menu" aria-label="Abrir menú">${icon('menu')}</button><span class="brand">${logo(30)}<span>${esc(C.NOMBRE)}</span></span></header><main id="main"></main></div></div>`;
  const sh = $('#shell');
  $('#menu').onclick = () => sh.classList.add('open');
  $('.scrim', sh).onclick = () => sh.classList.remove('open');
  $('.nav', sh).addEventListener('click', () => sh.classList.remove('open'));
  $('#logout').onclick = logout;
  hydrate(sh); updateBadges();
  $$('.nav a', sh).forEach((a, i) => a.style.setProperty('--i', i));
  addEventListener('resize', moveInd, { passive: true });
}

/* indicador dorado que se desliza hasta la opción activa del menú */
function moveInd() {
  const ind = $('.nav-ind'), a = $('.nav a.on');
  if (!ind) return;
  if (!a) { ind.style.opacity = 0; return; }
  ind.style.opacity = 1;
  ind.style.height = a.offsetHeight + 'px';
  ind.style.transform = `translateY(${a.offsetTop}px)`;
  if (!ind.classList.contains('ready')) setTimeout(() => ind.classList.add('ready'), 60);
}

/* contadores animados */
function animate(root) {
  $$('.k-n, .donut b', root).forEach(n => {
    const m = n.textContent.match(/^(\d+)(%?)$/); if (!m || +m[1] === 0) return;
    const end = +m[1], t0 = performance.now();
    const step = t => { const k = Math.min(1, (t - t0) / 900), e = 1 - Math.pow(1 - k, 3); n.textContent = Math.round(end * e) + m[2]; if (k < 1) requestAnimationFrame(step); };
    n.textContent = '0' + m[2]; requestAnimationFrame(step);
  });
  $$('.pbar i', root).forEach(b => { const w = b.style.width; if (!w || b.id) return; b.style.width = '0'; requestAnimationFrame(() => requestAnimationFrame(() => { b.style.width = w; })); });
  $$('.donut', root).forEach(d => { const p = +d.style.getPropertyValue('--p'); if (!p) return; const t0 = performance.now(); const step = t => { const k = Math.min(1, (t - t0) / 1000), e = 1 - Math.pow(1 - k, 3); d.style.setProperty('--p', (p * e).toFixed(1)); if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); });
}

let renderTok = 0, lastHash = null;
async function render(view, args, shell) {
  const tok = ++renderTok, same = lastHash === location.hash;
  lastHash = location.hash;
  let target;
  if (shell) {
    ensureShell(); target = $('#main');
    const name = location.hash.replace(/^#\/?/, '').split('/')[0];
    $$('.nav a').forEach(a => a.classList.toggle('on', a.dataset.k === (ALIAS[name] || name)));
    moveInd();
    if (!same) target.innerHTML = '<div class="loader"><span class="spin"></span></div>';
  } else { target = $('#app'); }
  try {
    const out = await view(...args);
    if (tok !== renderTok) return;
    target.innerHTML = `<div class="view">${out.html}</div>`;
    if (out.mount) out.mount(target);
    hydrate(target);
    if (!same) { window.scrollTo(0, 0); animate(target); } else target.firstElementChild.classList.add('still');
  } catch (e) {
    console.error(e);
    if (tok !== renderTok) return;
    target.innerHTML = `<div class="card" style="margin:40px auto;max-width:520px"><div class="empty"><div class="em-ic">${icon('alert')}</div><h3>No pudimos cargar esta página</h3><p>${esc(errMsg(e))}</p><button class="btn primary" style="margin-top:16px" onclick="route()">Reintentar</button></div></div>`;
  }
}

function route() {
  const [name, ...args] = location.hash.replace(/^#\/?/, '').split('/');
  if (S.recovery) return render(vNuevaClave, [], false);
  if (!S.user || !S.profile) {
    if (!ROUTES.pub[name]) { location.replace('#/login'); if (name === 'login') render(vLogin, [], false); return; }
    return render(ROUTES.pub[name], args, false);
  }
  const adm = S.profile.role === 'admin', table = adm ? ROUTES.admin : ROUTES.user;
  if (!table[name]) { $('#shell') || ($('#app').innerHTML = ''); location.replace('#/' + (adm ? 'admin' : 'inicio')); return; }
  render(table[name], args, true);
}

async function boot() {
  const enlaceVencido = /error_code=|error=access_denied/.test(location.hash);
  try {
    if (!DEMO && !window.supabase) throw new Error('No se pudo cargar la conexión. Revisa tu internet y recarga la página.');
    API = DEMO ? demoAPI() : supaAPI();
    API.onRecovery(() => { S.recovery = true; route(); });
    await loadConfig();
    const u = await API.getSession();
    if (u) await setUser(u);
  } catch (e) { console.error(e); toast(errMsg(e), 'error'); }
  window.addEventListener('hashchange', route);
  route();
  if (enlaceVencido) toast('El enlace del correo ya venció o ya fue usado. Pide uno nuevo en "¿Olvidaste tu contraseña?".', 'error');
}
boot();

/* ---------- interacción: brillo, inclinación, ondas y chispas ---------- */
const FINE = matchMedia('(hover: hover) and (pointer: fine)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches;
if (FINE) {
  let tilted = null;
  document.addEventListener('mousemove', e => {
    const hero = e.target.closest('.hero');
    if (hero) { const r = hero.getBoundingClientRect(); hero.style.setProperty('--mx', (e.clientX - r.left) + 'px'); hero.style.setProperty('--my', (e.clientY - r.top) + 'px'); }
    const c = e.target.closest('.fam, .kpi, .tabcard, .verse');
    if (tilted && tilted !== c) { tilted.style.transform = ''; tilted = null; }
    if (c) { const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; c.style.transform = `perspective(900px) rotateX(${(-y * 5).toFixed(2)}deg) rotateY(${(x * 6).toFixed(2)}deg) translateY(-3px)`; tilted = c; }
  }, { passive: true });
}
function sparks(x, y, n = 12) {
  for (let i = 0; i < n; i++) {
    const s = document.createElement('i'), ang = Math.PI * 2 * i / n + Math.random() * .5, d = 34 + Math.random() * 38;
    s.className = 'spark'; s.style.left = x + 'px'; s.style.top = y + 'px';
    s.style.setProperty('--dx', Math.cos(ang) * d + 'px'); s.style.setProperty('--dy', Math.sin(ang) * d + 'px');
    s.style.background = ['#e6c27a', '#c8963e', '#8f1f3f', '#fff3d1'][i % 4];
    document.body.append(s); setTimeout(() => s.remove(), 800);
  }
}
document.addEventListener('click', e => {
  const na = e.target.closest('.nav a');
  if (na) {
    na.classList.remove('tap'); void na.offsetWidth; na.classList.add('tap');
    if (!na.classList.contains('on')) { const r = $('svg.i', na).getBoundingClientRect(); sparks(r.left + r.width / 2, r.top + r.height / 2, 8); }
  }
  const b = e.target.closest('.btn, .mark, .seg button, .nav a');
  if (b && !b.disabled) {
    const r = b.getBoundingClientRect(), s = document.createElement('span'), d = Math.max(r.width, r.height) * 2;
    s.className = 'rip'; s.style.width = s.style.height = d + 'px'; s.style.left = (e.clientX - r.left - d / 2) + 'px'; s.style.top = (e.clientY - r.top - d / 2) + 'px';
    b.append(s); setTimeout(() => s.remove(), 650);
  }
  const m = e.target.closest('.mark');
  if (m) setTimeout(() => { const act = m.closest('.act'); if (act && act.classList.contains('done')) { const r = $('.act-n', act).getBoundingClientRect(); sparks(r.left + r.width / 2, r.top + r.height / 2); } }, 30);
});
