/* Módulo de administradores */
'use strict';

let AD = null, ADt = 0;
const invalidate = () => { AD = null; };

async function adminData(force) {
  if (AD && !force && Date.now() - ADt < 30000) return AD;
  const [profiles, integrantes, tabs, informes, ingresos, soporte] = await Promise.all([
    API.select('profiles'), API.select('integrantes', {}, { order: 'created_at' }), API.select('tabernaculos', {}, { order: 'numero' }),
    API.select('informes'), API.select('ingresos', {}, { gte: ['dia', addDays(todayStr(), -400)] }), API.select('soporte', {}, { order: 'created_at', asc: false })
  ]);
  AD = compute({ profiles, integrantes, tabs, informes, ingresos, soporte }); ADt = Date.now();
  updateBadges();
  return AD;
}

function compute(raw) {
  const today = todayStr(), gracia = Number(S.config.dias_gracia) || 0;
  const tabs = raw.tabs.slice().sort((a, b) => a.numero - b.numero);
  const byId = Object.fromEntries(raw.profiles.map(p => [p.id, p]));
  const familias = raw.profiles.slice().sort((a, b) => String(a.nombre || '').localeCompare(String(b.nombre || ''), 'es'));
  const aprobadas = familias.filter(f => f.estado === 'aprobado');
  const intBy = groupBy(raw.integrantes, 'familia_id');
  const infF = {}; for (const i of raw.informes) (infF[i.familia_id] ||= {})[i.tabernaculo_id] = i;
  const ingBy = {}; for (const g of raw.ingresos) (ingBy[g.user_id] ||= []).push(g.dia);
  // estado de una semana ya habilitada para esa familia (cada familia tiene su propia fecha de apertura)
  const status = (f, s) => {
    if (s.inf) { const k = s.inf.estado === 'aprobado' ? 'aldia' : 'revision'; return { ...s, k, base: k }; }
    const base = (ingBy[f.id] || []).some(d => d >= s.abre) ? 'pendiente' : 'sin_ingresar';
    const dias = diffDays(today, s.abre), alerta = dias >= gracia;
    return { ...s, k: alerta ? base : 'encurso', base, alerta, debe: alerta ? 1 + Math.floor(dias / 7) : 0 };
  };
  for (const f of familias) {
    f.nombre = f.nombre || f.correo || 'Sin nombre';
    f.integrantes = intBy[f.id] || [];
    const P = progreso(tabs, infF[f.id] || {}, f.created_at, today);
    f.semanas = P.semanas.map(s => status(f, s));
    f.siguiente = P.siguiente;
    const hechas = f.semanas.filter(s => s.inf);
    f.hechas = hechas.length;
    f.ultimo = hechas.length ? Math.max(...hechas.map(s => s.t.numero)) : null;
    f.actual = f.semanas.at(-1) || null;
    f.debidas = f.semanas.filter(s => s.inf || s.alerta).length;
    f.avance = f.debidas ? Math.round(hechas.length / f.debidas * 100) : 0;
    f.atrasadas = f.actual && !f.actual.inf ? f.actual.debe : 0;
    f.ultimaEntrega = hechas.map(s => s.inf.enviado_at).sort().at(-1) || null;
    f.ultimaActividad = [f.last_login, f.ultimaEntrega].filter(Boolean).sort().at(-1) || null;
    f.estadoActual = f.estado === 'pendiente' ? 'insc' : f.estado === 'rechazado' ? 'rechazado' : (f.actual ? f.actual.k : 'sinsemana');
  }
  const resumen = (t, rows) => {
    const comp = rows.filter(r => r.inf).length;
    return { t, rows, hab: rows.length, comp, pend: rows.filter(r => !r.inf && r.base === 'pendiente').length, sin: rows.filter(r => !r.inf && r.base === 'sin_ingresar').length, rev: rows.filter(r => r.k === 'revision').length, pct: rows.length ? Math.round(comp / rows.length * 100) : 0 };
  };
  // por tabernáculo: las familias que ya llegaron a él
  const weeks = tabs.map(t => resumen(t, aprobadas.map(f => { const s = f.semanas.find(s => s.t === t); return s && { f, ...s }; }).filter(Boolean))).filter(w => w.hab);
  const open = weeks.map(w => w.t);
  // "semana actual": el tabernáculo en el que va cada familia (t = null porque cambia por familia)
  const cur = resumen(null, aprobadas.filter(f => f.actual).map(f => ({ f, ...f.actual })));
  const tH = weeks.reduce((s, w) => s + w.hab, 0), tC = weeks.reduce((s, w) => s + w.comp, 0);
  return {
    tabs, open, current: null, familias, aprobadas, byId, weeks, cur: cur.hab ? cur : null, gracia,
    acumulado: tH ? Math.round(tC / tH * 100) : 0,
    inscripciones: familias.filter(f => f.estado === 'pendiente'),
    informes: raw.informes.slice().sort((a, b) => (a.enviado_at < b.enviado_at ? 1 : -1)),
    soporte: raw.soporte, admins: raw.profiles.filter(p => p.role === 'admin'),
    barrios: [...new Set(aprobadas.map(f => (f.barrio || '').trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es'))
  };
}
function updateBadges() {
  if (!AD) return;
  const set = (k, n, bad) => { const a = $(`.nav a[data-k="${k}"]`); if (!a) return; $('.badge-n', a)?.remove(); if (n) a.insertAdjacentHTML('beforeend', `<span class="badge-n ${bad ? 'bad' : ''}">${n}</span>`); };
  set('inscripciones', AD.inscripciones.length);
  set('alertas', AD.cur ? AD.cur.rows.filter(r => !r.inf && r.alerta).length : 0, true);
  set('asoporte', AD.soporte.filter(s => s.estado === 'abierto').length);
}

const who = (f, sub) => `<div class="who">${avatar(f, 38)}<div><b>${esc(f.nombre)}</b><span>${sub ?? esc(codigo(f)) + (f.barrio ? ' · ' + esc(f.barrio) : '')}</span></div></div>`;
const bars = (weeks, cur) => weeks.length ? `<div class="bars">${weeks.slice(-14).map(w => `<div class="bar-col ${w.t === cur ? 'cur' : ''}" title="Tabernáculo ${w.t.numero}: ${w.comp} de ${w.hab}"><span class="bar-val">${w.pct}%</span><div class="bar-track"><div class="bar" style="--h:${w.pct}%"></div></div><span class="bar-lbl">#${w.t.numero}</span></div>`).join('')}</div>` : `<div class="empty"><div class="em-ic">${icon('calendar')}</div><p>Aún no hay semanas habilitadas.</p></div>`;
const donut = (pct, label, c) => `<div class="donut" style="--p:${pct};${c ? `--c:${c}` : ''}"><div><b>${pct}%</b><span>${label}</span></div></div>`;
const waAlerta = (f, t) => waLink(f.celular, `Hola ${firstName(f.nombre)}, Dios te bendiga. Te escribimos del ministerio de Tabernáculos Familiares: vimos que aún no has enviado el Tabernáculo ${t.numero}. ¿Podemos ayudarte en algo? Te esperamos en la plataforma.`);

/* ---------- ventana de informe ---------- */
function openInforme(f, t, inf, onChange) {
  const rev = inf.revisado_por && AD.byId[inf.revisado_por];
  const md = modal(`<span class="eyebrow">Tabernáculo ${t.numero} · ${esc(t.titulo || '')}</span><h2>${esc(f.nombre)}</h2>
    <div class="row">${badge(inf.estado === 'aprobado' ? 'aldia' : 'revision')}<span class="chip">${icon('clock')} ${fmtDateTime(inf.enviado_at)}</span>${inf.estado === 'aprobado' && rev ? `<span class="chip">${icon('shield')} Revisó ${esc(rev.nombre)}</span>` : ''}</div>
    ${informeHTML(inf)}
    <div class="modal-actions"><a class="btn ghost" href="#/familia/${f.id}" data-close>Ver perfil</a>${inf.estado !== 'aprobado' ? `<button class="btn primary" id="rev-ok">${icon('check')} Marcar como revisado</button>` : `<button class="btn ghost" data-close>Cerrar</button>`}</div>`, { wide: true });
  const b = $('#rev-ok', md.el);
  if (b) b.onclick = () => busy(b, async () => {
    await API.update('informes', { id: inf.id }, { estado: 'aprobado', revisado_por: S.user.id });
    await audit('Revisó informe', `${f.nombre} · Tabernáculo ${t.numero}`);
    invalidate(); md.close(); toast('Informe marcado como revisado.'); onChange ? onChange() : route();
  });
}
function bindInformes(el) {
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-inf]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    const [fid, tid] = b.dataset.inf.split('|');
    const f = AD.byId[fid], w = AD.weeks.find(w => w.t.id === tid), r = w?.rows.find(r => r.f.id === fid) || f.semanas?.find(s => s.t.id === tid);
    if (f && r?.inf) openInforme(f, w ? w.t : r.t, r.inf);
  });
}

/* ================= DASHBOARD ================= */
async function aDash() {
  const D = await adminData(), w = D.cur;
  const total = D.aprobadas.length;
  const h = new Date().getHours(), saludo = h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches';
  const porRevisar = D.informes.filter(i => i.estado !== 'aprobado').length;
  return {
    html: `<div class="hero adm-hero">${tent('hero-tent')}<div class="hero-flex"><div>
      <span class="eyebrow">${fmtDate(todayStr())}</span><h1>${saludo}, <span class="h-name">${esc(firstName(S.profile.nombre))}</span></h1>
      <p>${D.tabs.length ? `<b>${D.tabs.length} tabernáculo${D.tabs.length > 1 ? 's' : ''}</b> cargado${D.tabs.length > 1 ? 's' : ''} · cada familia avanza a su ritmo, uno por semana.` : 'Aún no hay material de tabernáculo cargado. Empieza por la semana 1.'}</p>
      <div class="row"><a class="btn gold" href="#/contenidos">${icon('edit')} Contenidos</a><a class="btn ghost" href="#/informes">${icon('chart')} Informes</a></div></div>
      <div class="h-stats">
        <a href="#/familias"><b class="k-n">${total}</b><span>Familias</span></a>
        <a href="#/contenidos"><b class="k-n">${D.tabs.length}</b><span>Semanas cargadas</span></a>
        <a href="#/seguimiento"><b class="k-n">${porRevisar}</b><span>Por revisar</span></a>
      </div></div></div>
    ${!D.tabs.length ? `<div class="note gold" style="margin-bottom:20px">${icon('sparkle')}<span>Carga el material de la semana 1 desde <a class="link" href="#/contenido/nuevo">Material por semanas</a>.</span></div>` : ''}
    <div class="kpis">
      <a class="kpi t1" href="#/familias"><div class="k-ic">${icon('users')}</div><div class="k-n">${total}</div><div class="k-l">Tabernáculos totales</div><div class="k-s">Familias inscritas y activas</div></a>
      <a class="kpi t2" href="#/seguimiento"><div class="k-ic">${icon('check')}</div><div class="k-n">${w ? w.comp : 0}</div><div class="k-l">Al día</div><div class="k-s">${w && w.rev ? w.rev + ' por revisar' : 'Enviaron su tabernáculo actual'}</div></a>
      <a class="kpi t3" href="#/alertas"><div class="k-ic">${icon('clock')}</div><div class="k-n">${w ? w.pend : 0}</div><div class="k-l">Pendientes</div><div class="k-s">Ingresaron y no han enviado</div></a>
      <a class="kpi t4" href="#/alertas"><div class="k-ic">${icon('alert')}</div><div class="k-n">${w ? w.sin : 0}</div><div class="k-l">Sin ingresar</div><div class="k-s">No han entrado desde que se les abrió</div></a>
    </div>
    <div class="cols">
      <div class="card"><div class="card-h"><h2 class="display">Cumplimiento por tabernáculo</h2><a class="link" href="#/informes">Ver informe completo</a></div>${bars(D.weeks, D.current)}</div>
      <div class="card"><div class="card-h"><h2 class="display">Porcentajes</h2></div><div class="donuts">
        <div class="donut-w">${donut(w ? w.pct : 0, 'actual')}<h4>Al día en su semana</h4><p>${w ? `${w.comp} de ${w.hab} familias` : '—'}</p></div>
        <div class="donut-w">${donut(D.acumulado, 'acumulado', 'var(--violet)')}<h4>Cumplimiento acumulado</h4><p>Todas las semanas</p></div></div></div>
    </div>
    <div class="cols even" style="margin-top:20px">
      <div class="card"><div class="card-h"><h2 class="display">Nuevas inscripciones</h2><a class="link" href="#/inscripciones">Gestionar</a></div>
        ${D.inscripciones.length ? `<div class="list">${D.inscripciones.slice(0, 5).map(f => `<a class="li" href="#/inscripciones">${avatar(f)}<div class="li-m"><b>${esc(f.nombre)}</b><span>${esc(f.barrio || '')} · ${timeAgo(f.created_at)}</span></div>${badge('insc')}</a>`).join('')}</div>` : `<div class="empty"><div class="em-ic">${icon('users')}</div><p>No hay inscripciones por aprobar.</p></div>`}</div>
      <div class="card"><div class="card-h"><h2 class="display">Últimos reportes</h2><a class="link" href="#/seguimiento">Ver seguimiento</a></div>
        ${D.informes.length ? `<div class="list">${D.informes.slice(0, 6).map(i => { const f = D.byId[i.familia_id], t = D.tabs.find(t => t.id === i.tabernaculo_id); return f && t ? `<a class="li" href="#" data-inf="${f.id}|${t.id}">${avatar(f)}<div class="li-m"><b>${esc(f.nombre)}</b><span>Tabernáculo ${t.numero} · ${timeAgo(i.enviado_at)}</span></div>${badge(i.estado === 'aprobado' ? 'aldia' : 'revision')}</a>` : ''; }).join('')}</div>` : `<div class="empty"><div class="em-ic">${icon('chart')}</div><p>Aún no se han enviado reportes.</p></div>`}</div>
    </div>`,
    mount: bindInformes
  };
}

/* ================= TABERNÁCULOS TOTALES ================= */
async function aFamilias() {
  const D = await adminData();
  const card = f => `<a class="fam" href="#/familia/${f.id}"><div class="fam-top">${avatar(f, 58)}${badge(f.estadoActual)}</div><h3>${esc(f.nombre)}</h3><div class="code">${esc(codigo(f))}</div>
    <div class="meta"><span>${icon('pin')}${esc(f.barrio || 'Sin barrio')}</span><span>${icon('users')}${f.integrantes.length + 1} integrantes</span></div>
    <div class="fam-foot"><span>Último: <b>${f.ultimo ? '#' + f.ultimo : '—'}</b></span><div class="pbar"><i style="width:${f.avance}%"></i></div><b>${f.avance}%</b></div></a>`;
  return {
    html: `<div class="page-head"><div><span class="eyebrow">${D.aprobadas.length} familias activas</span><h1>Tabernáculos totales</h1><p>Cada ficha es una familia. Toca una para ver su perfil y su historial.</p></div></div>
    <div class="toolbar"><div class="input-ic search">${icon('search')}<input type="search" id="q" placeholder="Buscar por nombre o número de tabernáculo…"></div>
      <select id="fb"><option value="">Todos los barrios</option>${D.barrios.map(b => `<option>${esc(b)}</option>`).join('')}</select>
      <select id="fe"><option value="">Todos los estados</option><option value="aldia">Al día</option><option value="revision">En revisión</option><option value="pendiente">Pendiente</option><option value="sin_ingresar">Sin ingresar</option><option value="encurso">En curso</option></select></div>
    <div id="grid" class="fams"></div>`,
    mount(el) {
      const draw = () => {
        const q = $('#q', el).value.trim().toLowerCase(), b = $('#fb', el).value, e = $('#fe', el).value;
        const list = D.aprobadas.filter(f => (!q || f.nombre.toLowerCase().includes(q) || codigo(f).toLowerCase().includes(q) || String(f.codigo) === q.replace(/\D/g, '')) && (!b || (f.barrio || '').trim() === b) && (!e || f.estadoActual === e));
        $('#grid', el).innerHTML = list.length ? list.map(card).join('') : `<div class="card" style="grid-column:1/-1"><div class="empty"><div class="em-ic">${icon('search')}</div><h3>Sin resultados</h3><p>Prueba con otro nombre, barrio o estado.</p></div></div>`;
        hydrate(el);
      };
      $('#q', el).oninput = draw; $('#fb', el).onchange = draw; $('#fe', el).onchange = draw; draw();
    }
  };
}

/* ================= PERFIL DE FAMILIA ================= */
const famRows = f => f.semanas.map(s => ({ 'Tabernáculo': '#' + s.t.numero, 'Tema': s.t.titulo || '', 'Se le abrió': s.abre, 'Estado': ST[s.k][0], 'Fecha y hora de entrega': s.inf ? fmtDateTime(s.inf.enviado_at) : '', 'Asistentes': s.inf?.asistentes || '', 'Peticiones': s.inf?.peticiones || '', 'Observaciones': s.inf?.observaciones || '' }));
const intRows = f => [{ Nombre: f.nombre, Parentesco: 'Avivador', Celular: f.celular || '', 'Asiste a la iglesia': 'Sí' }, ...f.integrantes.map(i => ({ Nombre: i.nombre, Parentesco: i.parentesco || '', Celular: i.celular || '', 'Asiste a la iglesia': i.asiste_iglesia ? 'Sí' : 'No' }))];
async function aFamilia(id) {
  const D = await adminData(), f = D.byId[id];
  if (!f || !D.familias.includes(f)) return { html: `<div class="card"><div class="empty"><h3>Familia no encontrada</h3><a class="btn primary" href="#/familias">Volver</a></div></div>` };
  const wa = waLink(f.celular, `Hola ${firstName(f.nombre)}, Dios te bendiga. Te escribimos del ministerio de Tabernáculos Familiares.`);
  return {
    html: `<a class="back" href="#/${f.estado === 'aprobado' ? 'familias' : 'inscripciones'}">${icon('back')} Volver</a>
    <div class="prof"><div class="prof-cover">${f.foto_familiar ? `<img data-path="${esc(f.foto_familiar)}" alt="Fotografía familiar">` : ''}</div>
      <div class="prof-body">${avatar(f, 112)}<div class="pb-m"><h1>${esc(f.nombre)}</h1><div class="row"><span class="badge gold">${esc(codigo(f))}</span>${badge(f.estadoActual)}${f.atrasadas ? `<span class="badge warn">Debe ${f.atrasadas} semana${f.atrasadas > 1 ? 's' : ''}</span>` : ''}</div></div>
        <div class="row">${wa ? `<a class="btn wa" href="${wa}" target="_blank" rel="noopener">${icon('wa')} WhatsApp</a>` : ''}<button class="btn ghost" id="x-xls">${icon('download')} Excel</button><button class="btn ghost" id="x-pdf">${icon('print')} PDF</button></div></div></div>
    ${f.estado !== 'aprobado' ? `<div class="note warn" style="margin-bottom:20px">${icon('clock')}<span>Esta inscripción está ${f.estado === 'pendiente' ? 'pendiente de aprobación' : 'rechazada'}. <button class="btn sm primary" id="aprobar" style="margin-left:8px">Aprobar</button></span></div>` : ''}
    <div class="cols">
      <div class="stack">
        <div class="card"><div class="card-h"><h2 class="display">Datos de contacto</h2></div><div class="kv">
          <div><span>Celular</span><b>${esc(f.celular || '—')}</b></div><div><span>Correo</span><b>${esc(f.correo || '—')}</b></div><div><span>Barrio</span><b>${esc(f.barrio || '—')}</b></div>
          <div><span>Dirección</span><b>${esc(f.direccion || '—')}</b></div><div><span>Modelo de tabernáculo</span><b>${esc(f.modelo || '—')}</b></div><div><span>Inscrito el</span><b>${fmtDate(dayOf(f.created_at))}</b></div>
          <div><span>Último ingreso</span><b>${f.last_login ? fmtDateTime(f.last_login) : 'Nunca'}</b></div><div><span>Autorización de datos</span><b>${f.acepta_datos ? 'Aceptada' : 'Sin registrar'}</b></div></div></div>
        <div class="card"><div class="card-h"><h2 class="display">Ubicación</h2><button class="btn sm ghost" id="ubicar">${icon('pin')} ${f.lat != null ? 'Ajustar' : 'Ubicar en el mapa'}</button></div>${f.lat != null ? `<div class="map-pick" id="fmap" style="height:230px;margin:0"></div><p class="muted small" style="margin-top:8px">${esc(f.direccion || '')}${f.barrio ? ' · ' + esc(f.barrio) : ''}</p>` : `<p class="muted small">Esta familia aún no tiene su casa marcada en el mapa.</p>`}</div>
        <div class="card"><div class="card-h"><h2 class="display">Integrantes (${f.integrantes.length + 1})</h2></div><div class="tbl-w"><table class="tbl"><thead><tr><th>Nombre</th><th>Parentesco</th><th>Celular</th><th>Asiste a la iglesia</th></tr></thead><tbody>
          ${intRows(f).map(i => `<tr><td><b>${esc(i.Nombre)}</b></td><td>${esc(i.Parentesco)}</td><td>${esc(i.Celular || '—')}</td><td><span class="badge ${i['Asiste a la iglesia'] === 'Sí' ? 'ok' : 'neutral'}">${i['Asiste a la iglesia']}</span></td></tr>`).join('')}</tbody></table></div></div>
        ${f.foto_familiar ? `<div class="card"><div class="card-h"><h2 class="display">Fotografía familiar</h2></div><a href="#" data-zoom style="display:block;border-radius:14px;overflow:hidden"><img data-path="${esc(f.foto_familiar)}" alt="Fotografía familiar" style="width:100%"></a></div>` : ''}
      </div>
      <div class="card"><div class="card-h"><h2 class="display">Seguimiento semanal</h2><div class="row"><button class="btn sm ghost" id="ajustar">${icon('edit')} Ajustar avance</button><b>${f.avance}%</b></div></div>
        <div class="pbar" style="margin-bottom:6px"><i style="width:${f.avance}%"></i></div><p class="muted small" style="margin-bottom:18px">${f.hechas} de ${f.debidas} tabernáculos que le correspondían · va en el ${f.ultimo ? '#' + f.ultimo : 'inicio'}${f.siguiente ? ` · el #${f.siguiente.t.numero} se le abre el ${fmtDate(f.siguiente.abre)}` : ''}</p>
        ${f.semanas.length ? `<div class="weeks">${f.semanas.slice().reverse().map(s => `<div class="wk"><div class="wk-n">${s.t.numero}</div><div class="wk-m"><b>${esc(s.t.titulo || 'Tabernáculo ' + s.t.numero)}</b><span>${s.inf ? (s.inf.migrado ? 'Avance previo · registrado por la administración' : 'Entregado: ' + fmtDateTime(s.inf.enviado_at)) : 'Se le abrió el ' + fmtDate(s.abre)}</span></div>${badge(s.k)}${s.inf ? `<button class="btn sm soft" data-inf="${f.id}|${s.t.id}">Ver informe</button>` : ''}</div>`).join('')}</div>` : `<div class="empty"><p>Aún no tiene semanas habilitadas.</p></div>`}</div>
    </div>`,
    mount(el) {
      bindInformes(el);
      $('#ubicar', el).onclick = () => openUbicar(f);
      if (f.lat != null && window.L) { const fm = baseMap($('#fmap', el), { center: [f.lat, f.lng], zoom: 16, scroll: false }); L.marker([f.lat, f.lng], { icon: pinIcon(ST[f.estadoActual][1], esc(initials(f.nombre)), 0, famFoto(f)) }).addTo(fm); hydrate(fm.getContainer()); }
      $('#x-xls', el).onclick = () => exportXLSX(`Familia ${codigo(f)} - ${f.nombre}.xlsx`, [['Datos', [{ 'Código': codigo(f), Avivador: f.nombre, Celular: f.celular, Correo: f.correo, Barrio: f.barrio, 'Dirección': f.direccion, Modelo: f.modelo, 'Avance %': f.avance }]], ['Integrantes', intRows(f)], ['Seguimiento', famRows(f)]]);
      $('#x-pdf', el).onclick = () => printHTML(`<h2>${esc(f.nombre)} · ${esc(codigo(f))}</h2><p>${esc(f.barrio || '')} · ${esc(f.direccion || '')} · ${esc(f.celular || '')} · ${esc(f.correo || '')}<br>Modelo: ${esc(f.modelo || '')} · Avance: ${f.avance}%</p><h2>Integrantes</h2>${tableHTML(intRows(f))}<h2>Seguimiento semanal</h2>${tableHTML(famRows(f))}`, 'Informe individual');
      const ap = $('#aprobar', el); if (ap) ap.onclick = () => busy(ap, () => setEstado(f, 'aprobado'));
      $('#ajustar', el).onclick = () => openAjustar(f, D);
    }
  };
}

/* Ajustar avance: para familias que ya venían adelantadas antes de la plataforma.
   Crea las semanas que falten como "registradas por la administración" (sin informe ni fotos);
   nunca toca los informes que la familia sí envió. */
function openAjustar(f, D) {
  const infs = D.informes.filter(i => i.familia_id === f.id), tabN = Object.fromEntries(D.tabs.map(t => [t.id, t.numero]));
  const reales = infs.filter(i => !i.migrado), migr = infs.filter(i => i.migrado);
  const minN = reales.length ? Math.max(...reales.map(i => tabN[i.tabernaculo_id] || 0)) : 0;
  const curN = infs.length ? Math.max(...infs.map(i => tabN[i.tabernaculo_id] || 0)) : 0;
  if (!D.tabs.length) return toast('Primero carga el material en "Material por semanas".', 'error');
  const opts = [0, ...D.tabs.map(t => t.numero)].filter(n => n >= minN);
  const md = modal(`<span class="eyebrow">${esc(codigo(f))}</span><h2>Ajustar avance de ${esc(firstName(f.nombre))}</h2>
    <p class="muted">Úsalo para familias que ya venían haciendo tabernáculos antes de la plataforma. Las semanas que marques quedan como completadas (registradas por la administración, sin informe ni fotos) y la siguiente se le abre de inmediato.</p>
    <label class="field"><span>Ya completó hasta el tabernáculo</span><select id="aj-n">${opts.map(n => `<option value="${n}" ${n === curN ? 'selected' : ''}>${n === 0 ? 'Ninguno (empieza desde el #1)' : '#' + n + ' · ' + esc(D.tabs.find(t => t.numero === n).titulo || 'Tabernáculo ' + n)}</option>`).join('')}</select></label>
    ${minN ? `<p class="muted small">No puede bajar del #${minN} porque la familia ya envió ese informe por la plataforma.</p>` : ''}
    <p class="muted small">Solo aparecen las semanas que ya tienen material cargado (${D.tabs.length}). Si va más adelante, carga primero esas semanas en "Material por semanas".</p>
    <div class="modal-actions"><button class="btn ghost" data-close>Cancelar</button><button class="btn primary" id="aj-ok">${icon('check')} Guardar avance</button></div>`);
  $('#aj-ok', md.el).onclick = e => busy(e.currentTarget, async () => {
    const n = +$('#aj-n', md.el).value, ya = new Set(infs.map(i => i.tabernaculo_id)), now = new Date().toISOString();
    const nuevos = D.tabs.filter(t => t.numero <= n && !ya.has(t.id)).map(t => ({ familia_id: f.id, tabernaculo_id: t.id, asistentes: 'Registrado por la administración (avance previo)', fotos: [], estado: 'aprobado', revisado_por: S.user.id, migrado: true, enviado_at: now }));
    const quitar = migr.filter(i => (tabN[i.tabernaculo_id] || 0) > n);
    for (const i of quitar) await API.remove('informes', { id: i.id });
    if (nuevos.length) await API.insert('informes', nuevos);
    await audit('Ajustó avance', `${f.nombre} (${codigo(f)}) · hasta el tabernáculo #${n}`);
    invalidate(); md.close(); toast(n ? `Listo: ${firstName(f.nombre)} queda con el #${n} completado.` : 'Listo: se quitó el avance registrado por la administración.'); route();
  });
}
async function setEstado(f, estado) {
  await API.update('profiles', { id: f.id }, { estado });
  await audit(estado === 'aprobado' ? 'Aprobó inscripción' : 'Rechazó inscripción', `${f.nombre} (${codigo(f)})`);
  invalidate(); toast(estado === 'aprobado' ? 'Inscripción aprobada.' : 'Inscripción rechazada.'); route();
}

/* ================= INSCRIPCIONES ================= */
let inscTab = 'pendiente';
async function aInscripciones() {
  const D = await adminData();
  const list = D.familias.filter(f => f.estado === inscTab);
  return {
    html: `<div class="page-head"><div><h1>Inscripciones</h1><p>Revisa y aprueba los nuevos registros.</p></div></div>
    <div class="tabs"><button data-t="pendiente" class="${inscTab === 'pendiente' ? 'on' : ''}">Por aprobar (${D.inscripciones.length})</button><button data-t="rechazado" class="${inscTab === 'rechazado' ? 'on' : ''}">Rechazadas (${D.familias.filter(f => f.estado === 'rechazado').length})</button></div>
    ${list.length ? `<div class="stack">${list.map(f => `<div class="card" data-id="${f.id}"><div class="row-between" style="align-items:flex-start"><div class="row" style="gap:16px">${avatar(f, 64)}<div><h3 style="font-size:19px">${esc(f.nombre)}</h3><p class="muted small">${esc(codigo(f))} · se inscribió ${timeAgo(f.created_at)}</p></div></div>
        <div class="row">${waLink(f.celular) ? `<a class="btn sm ghost" target="_blank" rel="noopener" href="${waLink(f.celular)}">${icon('wa')} WhatsApp</a>` : ''}<a class="btn sm ghost" href="#/familia/${f.id}">Ver perfil</a>${inscTab === 'pendiente' ? `<button class="btn sm danger" data-a="rechazado">Rechazar</button>` : ''}<button class="btn sm primary" data-a="aprobado">${icon('check')} Aprobar</button></div></div>
      <div class="row" style="margin:16px 0"><span class="chip">${icon('phone')}${esc(f.celular || '—')}</span><span class="chip">${icon('mail')}${esc(f.correo || '—')}</span><span class="chip">${icon('pin')}${esc(f.barrio || '—')} · ${esc(f.direccion || '')}</span><span class="chip">${icon('home')}${esc(f.modelo || '—')}</span></div>
      <p class="small"><b>Integrantes (${f.integrantes.length}):</b> ${f.integrantes.length ? f.integrantes.map(i => `${esc(i.nombre)} <span class="muted">(${esc(i.parentesco || '—')}${i.asiste_iglesia ? ', asiste' : ''})</span>`).join(' · ') : '<span class="muted">sin integrantes registrados</span>'}</p></div>`).join('')}</div>`
      : `<div class="card"><div class="empty"><div class="em-ic">${icon('inbox')}</div><h3>Todo al día</h3><p>No hay inscripciones en esta lista.</p></div></div>`}`,
    mount(el) {
      $$('.tabs button', el).forEach(b => b.onclick = () => { inscTab = b.dataset.t; route(); });
      $$('[data-a]', el).forEach(b => b.onclick = async () => {
        const f = D.byId[b.closest('[data-id]').dataset.id], est = b.dataset.a;
        if (est === 'rechazado' && !(await confirmar('Rechazar inscripción', `¿Rechazar la inscripción de ${f.nombre}? Podrás aprobarla más adelante.`, 'Rechazar', true))) return;
        busy(b, () => setEstado(f, est));
      });
    }
  };
}

/* ================= SEGUIMIENTO SEMANAL ================= */
async function aSeguimiento() {
  const D = await adminData(), weeks = D.weeks.slice(-12);
  const cell = (f, w) => { const s = f.semanas.find(s => s.t === w.t); if (!s) return `<span class="dot na" title="Aún no llega a este tabernáculo">·</span>`; const st = ST[s.k]; return s.inf ? `<button class="dot ${st[1]}" data-inf="${f.id}|${w.t.id}" title="${st[0]} · ${fmtDateTime(s.inf.enviado_at)}">${icon(st[2])}</button>` : `<span class="dot ${st[1]}" title="${st[0]}">${icon(st[2])}</span>`; };
  return {
    html: `<div class="page-head"><div><h1>Seguimiento semanal</h1><p>Avance individual: cada familia avanza un tabernáculo por semana y no pasa al siguiente sin enviar el anterior. Toca un cuadro para abrir el informe.</p></div></div>
    <div class="toolbar"><div class="input-ic search">${icon('search')}<input type="search" id="q" placeholder="Buscar familia…"></div><select id="fb"><option value="">Todos los barrios</option>${D.barrios.map(b => `<option>${esc(b)}</option>`).join('')}</select></div>
    <div class="card"><div class="legend" style="margin-bottom:16px">${['aldia', 'revision', 'pendiente', 'sin_ingresar', 'encurso'].map(k => `<span><i class="dot ${ST[k][1]}">${icon(ST[k][2])}</i>${ST[k][0]}</span>`).join('')}</div>
      ${weeks.length ? `<div class="tbl-w"><table class="matrix"><thead><tr><th>Familia</th>${weeks.map(w => `<th>#${w.t.numero}<small>${w.pct}%</small></th>`).join('')}<th>Avance</th></tr></thead><tbody id="mx"></tbody></table></div>` : `<div class="empty"><p>Aún no hay semanas habilitadas.</p></div>`}</div>`,
    mount(el) {
      bindInformes(el); if (!weeks.length) return;
      const draw = () => {
        const q = $('#q', el).value.trim().toLowerCase(), b = $('#fb', el).value;
        $('#mx', el).innerHTML = D.aprobadas.filter(f => (!q || f.nombre.toLowerCase().includes(q)) && (!b || (f.barrio || '').trim() === b)).map(f => `<tr><td><a href="#/familia/${f.id}">${who(f)}</a></td>${weeks.map(w => `<td>${cell(f, w)}</td>`).join('')}<td><b>${f.avance}%</b></td></tr>`).join('') || `<tr><td colspan="${weeks.length + 2}" class="muted">Sin resultados.</td></tr>`;
        hydrate(el);
      };
      $('#q', el).oninput = draw; $('#fb', el).onchange = draw; draw();
    }
  };
}

/* ================= ALERTAS Y PENDIENTES ================= */
const alertRows = w => w.rows.filter(r => !r.inf).map(r => ({ 'Código': codigo(r.f), Avivador: r.f.nombre, Celular: r.f.celular || '', Barrio: r.f.barrio || '', 'Semana pendiente': 'Tabernáculo ' + r.t.numero, 'Se le abrió': r.abre, Estado: r.base === 'sin_ingresar' ? 'Sin ingresar' : 'Ingresó, no envió', 'Última actividad': r.f.ultimaActividad ? fmtDateTime(r.f.ultimaActividad) : 'Nunca', 'Última entrega': r.f.ultimaEntrega ? fmtDateTime(r.f.ultimaEntrega) : 'Nunca', 'Semanas atrasadas': r.f.atrasadas }));
async function aAlertas() {
  const D = await adminData();
  if (!D.cur) return { html: `<div class="page-head"><div><h1>Alertas y pendientes</h1></div></div><div class="card"><div class="empty"><div class="em-ic">${icon('bell')}</div><h3>Sin semanas habilitadas</h3><p>Las alertas aparecerán cuando se abra el primer tabernáculo.</p></div></div>` };
  const row = (r, w) => `<tr><td><a href="#/familia/${r.f.id}">${who(r.f)}</a></td><td>#${r.t.numero}<div class="muted small">desde el ${fmtDate(r.abre)}${r.debe > 1 ? ` · ${r.debe} sábados` : ''}</div></td><td>${r.f.ultimaActividad ? `${fmtDate(dayOf(r.f.ultimaActividad))}<div class="muted small">${timeAgo(r.f.ultimaActividad)}</div>` : '<span class="muted">Nunca ha ingresado</span>'}</td><td>${r.f.ultimaEntrega ? timeAgo(r.f.ultimaEntrega) : '<span class="muted">Sin entregas</span>'}</td><td>${badge(r.k)}</td>
    <td><div class="row" style="flex-wrap:nowrap">${waAlerta(r.f, r.t) ? `<a class="btn sm wa" target="_blank" rel="noopener" href="${waAlerta(r.f, r.t)}">${icon('wa')} Escribir</a>` : ''}<a class="btn sm ghost" href="#/familia/${r.f.id}">Perfil</a></div></td></tr>`;
  const table = (rows, w) => `<div class="tbl-w"><table class="tbl"><thead><tr><th>Avivador</th><th>Semana pendiente</th><th>Última actividad</th><th>Última entrega</th><th>Estado</th><th></th></tr></thead><tbody>${rows.map(r => row(r, w)).join('')}</tbody></table></div>`;
  return {
    html: `<div class="page-head"><div><h1>Alertas y pendientes</h1><p>Familias que no han ingresado y familias que ingresaron pero no enviaron.</p></div><button class="btn ghost" id="xls">${icon('download')} Exportar pendientes</button></div>
    <div class="toolbar"><select id="fw"><option value="">Semana actual de cada familia</option>${D.weeks.slice().reverse().map(w => `<option value="${w.t.id}">Solo Tabernáculo ${w.t.numero}</option>`).join('')}</select>
      <select id="fb"><option value="">Todos los barrios</option>${D.barrios.map(b => `<option>${esc(b)}</option>`).join('')}</select><div class="input-ic search">${icon('search')}<input type="search" id="q" placeholder="Buscar avivador…"></div></div>
    <div id="out"></div>`,
    mount(el) {
      const cur = () => D.weeks.find(w => w.t.id === $('#fw', el).value) || D.cur;
      const draw = () => {
        const w = cur(), q = $('#q', el).value.trim().toLowerCase(), b = $('#fb', el).value;
        const rows = w.rows.filter(r => !r.inf && (!q || r.f.nombre.toLowerCase().includes(q)) && (!b || (r.f.barrio || '').trim() === b));
        const sin = rows.filter(r => r.base === 'sin_ingresar'), pen = rows.filter(r => r.base === 'pendiente');
        const nuevas = rows.filter(r => r.k === 'encurso').length;
        $('#out', el).innerHTML = `${nuevas ? `<div class="note" style="margin-bottom:20px">${icon('clock')}<span>${nuevas === 1 ? 'Una familia acaba' : nuevas + ' familias acaban'} de recibir su tabernáculo; se marcan como alerta ${D.gracia ? `${D.gracia} día${D.gracia > 1 ? 's' : ''} después del sábado` : 'desde el sábado'}.</span></div>` : ''}
          <div class="card"><div class="card-h"><h2 class="display">No han ingresado a la plataforma</h2><span class="badge bad">${sin.length}</span></div>${sin.length ? table(sin, w) : `<div class="empty"><p>Todas las familias han ingresado. </p></div>`}</div>
          <div class="card"><div class="card-h"><h2 class="display">Ingresaron pero no enviaron</h2><span class="badge warn">${pen.length}</span></div>${pen.length ? table(pen, w) : `<div class="empty"><p>Nadie tiene el envío pendiente.</p></div>`}</div>`;
        hydrate(el);
      };
      $('#fw', el).onchange = draw; $('#fb', el).onchange = draw; $('#q', el).oninput = draw; draw();
      $('#xls', el).onclick = () => { const w = cur(); exportXLSX(`Pendientes ${w.t ? 'Tabernaculo ' + w.t.numero : todayStr()}.xlsx`, [['Pendientes', alertRows(w)]]); };
    }
  };
}

/* ================= INFORMES Y ESTADÍSTICAS ================= */
function reportSheets(D, w) {
  const semanal = D.weeks.map(x => ({ 'Tabernáculo': '#' + x.t.numero, Tema: x.t.titulo || '', 'Familias que llegaron': x.hab, Completaron: x.comp, Pendientes: x.pend, 'Sin ingresar': x.sin, 'Cumplimiento %': x.pct }));
  const meses = {}; for (const i of D.informes) { const k = dayOf(i.enviado_at).slice(0, 7); (meses[k] ||= { n: 0, fams: new Set() }); meses[k].n++; meses[k].fams.add(i.familia_id); }
  const mensual = Object.entries(meses).sort().map(([k, m]) => ({ Mes: `${MESL[+k.slice(5) - 1]} ${k.slice(0, 4)}`, 'Tabernáculos enviados': m.n, 'Familias que enviaron': m.fams.size, 'Familias activas %': D.aprobadas.length ? Math.round(m.fams.size / D.aprobadas.length * 100) : 0 }));
  const familias = D.aprobadas.map(f => ({ 'Código': codigo(f), Avivador: f.nombre, Celular: f.celular || '', Barrio: f.barrio || '', Integrantes: f.integrantes.length + 1, 'Último completado': f.ultimo ? '#' + f.ultimo : '', Completados: f.hechas, 'Le correspondían': f.debidas, 'Avance %': f.avance, 'Estado actual': ST[f.estadoActual][0] }));
  const detalle = w ? w.rows.map(r => ({ 'Código': codigo(r.f), Avivador: r.f.nombre, Barrio: r.f.barrio || '', 'Tabernáculo': '#' + r.t.numero, Estado: ST[r.k][0], 'Fecha y hora de entrega': r.inf ? fmtDateTime(r.inf.enviado_at) : '' })) : [];
  const stats = [{ Indicador: 'Familias inscritas y activas', Valor: D.aprobadas.length }, { Indicador: 'Inscripciones por aprobar', Valor: D.inscripciones.length }, { Indicador: 'Personas alcanzadas (avivadores + integrantes)', Valor: D.aprobadas.reduce((s, f) => s + f.integrantes.length + 1, 0) }, { Indicador: 'Integrantes que asisten a la iglesia', Valor: D.aprobadas.reduce((s, f) => s + f.integrantes.filter(i => i.asiste_iglesia).length, 0) }, { Indicador: 'Tabernáculos cargados', Valor: D.tabs.length }, { Indicador: 'Reportes recibidos', Valor: D.informes.length }, { Indicador: 'Cumplimiento acumulado %', Valor: D.acumulado }];
  return { semanal, mensual, familias, detalle, stats };
}
async function aInformes() {
  const D = await adminData();
  const R0 = reportSheets(D, D.cur);
  return {
    html: `<div class="page-head"><div><h1>Informes y estadísticas</h1><p>Cumplimiento (%) = tabernáculos enviados ÷ tabernáculos que a la familia ya se le abrieron × 100</p></div>
      <div class="row"><button class="btn ghost" id="pdf">${icon('print')} PDF</button><button class="btn primary" id="xls">${icon('download')} Excel completo</button></div></div>
    <div class="cols"><div class="card"><div class="card-h"><h2 class="display">Cumplimiento por tabernáculo</h2></div>${bars(D.weeks, D.current)}</div>
      <div class="card"><div class="card-h"><h2 class="display">Estadísticas del ministerio</h2></div><div class="list">${R0.stats.map(s => `<div class="li"><div class="li-m"><span style="font-size:13.5px">${s.Indicador}</span></div><b style="font-family:var(--serif);font-size:20px">${s.Valor}${/%/.test(s.Indicador) ? '%' : ''}</b></div>`).join('')}</div></div></div>
    <div class="card" style="margin-top:20px"><div class="card-h"><h2 class="display">Informe por semana</h2>${D.weeks.length ? `<select id="fw" style="width:auto"><option value="">Semana actual de cada familia</option>${D.weeks.slice().reverse().map(w => `<option value="${w.t.id}">Tabernáculo ${w.t.numero} · ${esc(w.t.titulo || '')}</option>`).join('')}</select>` : ''}</div><div id="wk"></div></div>
    <div class="cols even" style="margin-top:20px">
      <div class="card"><div class="card-h"><h2 class="display">Cumplimiento mensual</h2></div>${R0.mensual.length ? `<div class="tbl-w"><table class="tbl"><thead><tr><th>Mes</th><th>Enviados</th><th>Familias</th><th>% activas</th></tr></thead><tbody>${R0.mensual.map(m => `<tr><td><b>${m.Mes}</b></td><td>${m['Tabernáculos enviados']}</td><td>${m['Familias que enviaron']}</td><td><b>${m['Familias activas %']}%</b></td></tr>`).join('')}</tbody></table></div>` : `<div class="empty"><p>Sin datos.</p></div>`}</div>
      <div class="card"><div class="card-h"><h2 class="display">Avance acumulado por familia</h2></div>${D.aprobadas.length ? `<div class="list">${D.aprobadas.slice().sort((a, b) => b.avance - a.avance).map(f => `<a class="li" href="#/familia/${f.id}">${avatar(f, 36)}<div class="li-m"><b>${esc(f.nombre)}</b><span>${f.hechas} de ${f.debidas} · ${esc(codigo(f))}</span></div><div class="pbar" style="width:90px"><i style="width:${f.avance}%"></i></div><b style="width:44px;text-align:right">${f.avance}%</b></a>`).join('')}</div>` : `<div class="empty"><p>Sin familias activas.</p></div>`}</div></div>`,
    mount(el) {
      bindInformes(el);
      const cur = () => D.weeks.find(w => w.t.id === $('#fw', el)?.value) || D.cur;
      const draw = () => {
        const w = cur(); if (!w) { $('#wk', el).innerHTML = `<div class="empty"><div class="em-ic">${icon('calendar')}</div><p>Aún no hay semanas habilitadas.</p></div>`; return; }
        $('#wk', el).innerHTML = `<div class="kpis" style="grid-template-columns:repeat(5,minmax(0,1fr))">
          ${[['Habilitadas', w.hab, 't1'], ['Completaron', w.comp, 't2'], ['Pendientes', w.pend, 't3'], ['Sin ingresar', w.sin, 't4'], ['Cumplimiento', w.pct + '%', 't1']].map(([l, n, c]) => `<div class="kpi ${c}" style="box-shadow:none;background:var(--surface-2)"><div class="k-n" style="font-size:30px">${n}</div><div class="k-l">${l}</div></div>`).join('')}</div>
          <div class="tbl-w"><table class="tbl"><thead><tr><th>Avivador</th><th>Tabernáculo</th><th>Estado</th><th>Fecha y hora de entrega</th><th></th></tr></thead><tbody>${w.rows.map(r => `<tr><td><a href="#/familia/${r.f.id}">${who(r.f)}</a></td><td>#${r.t.numero}</td><td>${badge(r.k)}</td><td>${r.inf ? fmtDateTime(r.inf.enviado_at) : '<span class="muted">—</span>'}</td><td>${r.inf ? `<button class="btn sm soft" data-inf="${r.f.id}|${r.t.id}">Ver informe</button>` : ''}</td></tr>`).join('')}</tbody></table></div>`;
        hydrate(el);
      };
      const fw = $('#fw', el); if (fw) fw.onchange = draw; draw();
      $('#xls', el).onclick = () => { const w = cur(), R = reportSheets(D, w); exportXLSX(`Informe Tabernaculos Familiares ${todayStr()}.xlsx`, [['Estadísticas', R.stats], ['Cumplimiento semanal', R.semanal], ['Cumplimiento mensual', R.mensual], ['Por familia', R.familias], [w && w.t ? `Semana ${w.t.numero}` : 'Semana actual', R.detalle], ['Pendientes', w ? alertRows(w) : []]]); };
      $('#pdf', el).onclick = () => { const w = cur(), R = reportSheets(D, w); printHTML(`<h2>Estadísticas generales</h2>${tableHTML(R.stats)}<h2>Cumplimiento semanal</h2>${tableHTML(R.semanal)}<h2>Cumplimiento mensual</h2>${tableHTML(R.mensual)}<h2>Avance por familia</h2>${tableHTML(R.familias)}${w ? `<h2>${w.t ? 'Detalle del Tabernáculo ' + w.t.numero : 'Semana actual de cada familia'}</h2>${tableHTML(R.detalle)}` : ''}`, 'Informe general'); };
    }
  };
}

/* ================= CONTENIDOS SEMANALES ================= */
async function aContenidos() {
  const D = await adminData();
  const en = t => D.aprobadas.filter(f => f.actual && f.actual.t === t && !f.actual.inf).length;
  return {
    html: `<div class="page-head"><div><h1>Material por semanas</h1><p>Carga el material de cada semana en orden (semana 1, 2, 3…). Cada familia lo recibe a su ritmo: uno por sábado y solo después de enviar el anterior.</p></div><a class="btn primary" href="#/contenido/nuevo">${icon('plus')} Cargar semana ${(D.tabs.at(-1)?.numero || 0) + 1}</a></div>
    ${D.tabs.length ? `<div class="tabcards">${D.tabs.map(t => { const w = D.weeks.find(w => w.t === t), n = en(t); return `<a class="tabcard" href="#/contenido/${t.id}"><div class="row-between"><span class="tc-n">${pad(t.numero, 2)}</span><span class="row" style="gap:6px">${(n => n ? `<span class="badge info">${n} ${n > 1 ? 'imágenes' : 'imagen'}</span>` : '')(ACTS.reduce((a, [k]) => a + momImgs(t, k).length, 0))}${(f => f ? `<span class="badge warn">${f > 1 ? `Faltan ${f} momentos` : 'Falta 1 momento'}</span>` : '')(ACTS.filter(([k]) => !(t[k] || '').trim()).length)}${t.tiene_actividad ? '<span class="badge gold">Con actividad</span>' : '<span class="badge neutral">Sin actividad</span>'}</span></div><h3>${esc(t.titulo || 'Sin título')}</h3><p class="muted small">${esc(t.referencia || '')}</p><div class="row-between"><span class="muted small">${icon('users')} ${n ? `${n} familia${n > 1 ? 's' : ''} en esta semana` : 'Nadie en esta semana ahora'}</span><span class="muted small">${w ? `${w.comp} entregas` : ''}</span></div></a>`; }).join('')}</div>`
      : `<div class="card"><div class="empty"><div class="em-ic">${icon('edit')}</div><h3>Carga el material de la semana 1</h3><p>No hace falta poner fecha: cada familia lo recibe el primer sábado después de inscribirse.</p></div></div>`}`
  };
}
async function aContenido(id) {
  const D = await adminData(), nuevo = id === 'nuevo';
  const last = D.tabs.at(-1);
  const t = nuevo ? { numero: (last?.numero || 0) + 1, tiene_actividad: false } : D.tabs.find(x => x.id === id);
  if (!t) return { html: `<div class="card"><div class="empty"><h3>No encontrado</h3><a class="btn primary" href="#/contenidos">Volver</a></div></div>` };
  const hints = { oracion: 'Guía para el momento de oración.', adoracion: 'Orientación para la adoración (canciones sugeridas, enlaces).', palabra: 'Lectura y enseñanza bíblica.', reflexion: 'Preguntas para compartir en familia.', ministracion: 'Orientación para ministrar.', mensaje: 'Mensaje especial de la semana.' };
  const entregas = nuevo ? 0 : (D.weeks.find(w => w.t === t)?.comp || 0);
  return {
    html: `<a class="back" href="#/contenidos">${icon('back')} Contenidos</a>
    <div class="page-head"><div><h1>${nuevo ? 'Material de la semana ' + t.numero : 'Editar semana ' + t.numero}</h1><p>Sin fecha: cada familia recibe esta semana el sábado siguiente a enviar la anterior.</p></div></div>
    <form id="f-t"><div class="card"><div class="grid g4">
        <label class="field"><span>Semana número</span><input type="number" name="numero" min="1" required value="${t.numero}"></label>
        <label class="field" style="grid-column:span 3"><span>Título o tema de la semana</span><input type="text" name="titulo" required value="${esc(t.titulo)}"></label></div></div>
      <div class="card"><div class="card-h"><h2 class="display">Los 7 momentos</h2></div><div class="form">
        <div class="note">${icon('sparkle')}<span>Cada momento ya tiene su <b>imagen fija</b>, que las familias verán arriba del texto. Aquí solo escribes el contenido de la semana.</span></div>
        ${ACTS.slice(0, 6).map(([k, l], i) => `<div class="mom-box"><label class="field"><span>${i + 1}. ${l}</span><textarea name="${k}" rows="4" placeholder="${hints[k]}">${esc(t[k])}</textarea></label><img class="mom-fija" src="${momImgs(t, k)[0]}" alt="Imagen de ${l}"></div>`).join('')}
        <div class="grid g2"><label class="field"><span>7. Texto a memorizar</span><textarea name="versiculo" rows="3" placeholder="Escribe el versículo sin comillas">${esc(t.versiculo)}</textarea></label><label class="field"><span>Referencia bíblica</span><input type="text" name="referencia" placeholder="Ej: Josué 24:15" value="${esc(t.referencia)}"><small>Así lo verá la familia para imprimir:</small></label></div>
        <img class="mom-fija" src="${momImgs(t, 'versiculo')[0]}" alt="Imagen de Texto a memorizar">
        <div id="pv"></div></div></div>
      <div class="card"><div class="card-h"><h2 class="display">Actividad</h2></div><div class="form">
        <div class="field"><span>¿Este material tiene actividad?</span><div class="yn"><label><input type="radio" name="tiene_actividad" value="si" ${t.tiene_actividad ? 'checked' : ''}>Sí</label><label><input type="radio" name="tiene_actividad" value="no" ${t.tiene_actividad ? '' : 'checked'}>No</label></div></div>
        <div id="act-box" class="${t.tiene_actividad ? '' : 'hidden'}">
          <label class="field"><span>Describe la actividad</span><textarea name="actividad" rows="4" placeholder="Qué debe hacer la familia esta semana. Ej: escribir una carta de gratitud a un familiar y tomarle una foto.">${esc(t.actividad)}</textarea></label>
          <div class="field"><span>Archivo de la actividad (opcional)</span><div class="row" style="align-items:center;gap:12px"><label class="btn ghost sm">${icon('upload')} <span id="af-n">${t.actividad_archivo ? 'Cambiar archivo' : 'Cargar PDF o imagen'}</span><input type="file" id="af" accept="application/pdf,image/*" hidden></label>${t.actividad_archivo ? `<a class="link small" target="_blank" rel="noopener" href="${esc(API.publicUrl('manual', t.actividad_archivo))}">Ver archivo actual</a><label class="small"><input type="checkbox" id="af-rm"> Quitar archivo</label>` : ''}</div><small>Se puede escribir la actividad, cargar un archivo o ambas cosas.</small></div>
        </div></div></div>
      <div class="row-between" style="margin-top:20px">${nuevo ? '<span></span>' : `<button type="button" class="btn danger" id="del">${icon('trash')} Eliminar</button>`}<button class="btn primary lg" id="save">${nuevo ? 'Guardar material' : 'Guardar cambios'}</button></div></form>`,
    mount(el) {
      const form = $('#f-t', el);
      const prev = () => { const f = new FormData(form); $('#pv', el).innerHTML = verseCard({ numero: f.get('numero'), versiculo: f.get('versiculo') || 'Tu versículo aparecerá aquí', referencia: f.get('referencia') }); $('#act-box', el).classList.toggle('hidden', f.get('tiene_actividad') !== 'si'); };
      form.addEventListener('input', prev); form.addEventListener('change', prev); prev();
      let archivo = null;
      $('#af', el).onchange = e => { archivo = e.target.files[0] || null; $('#af-n', el).textContent = archivo ? archivo.name : 'Cargar PDF o imagen'; };
      form.onsubmit = e => { e.preventDefault(); busy($('#save', el), async () => {
        const f = new FormData(form), act = f.get('tiene_actividad') === 'si';
        const row = { numero: +f.get('numero'), titulo: f.get('titulo').trim() };
        for (const [k] of ACTS) if (k !== 'versiculo') row[k] = f.get(k);
        row.versiculo = f.get('versiculo'); row.referencia = f.get('referencia');
        row.tiene_actividad = act;
        row.actividad = act ? f.get('actividad').trim() : null;
        row.actividad_archivo = act && !$('#af-rm', el)?.checked ? (t.actividad_archivo || null) : null;
        if (act && archivo) {
          if (archivo.size > 10 * 1024 * 1024) throw new Error('El archivo pesa más de 10 MB.');
          const ext = (archivo.name.split('.').pop() || 'pdf').toLowerCase().replace(/[^a-z0-9]/g, '');
          row.actividad_archivo = await API.upload('manual', `actividades/semana-${row.numero}-${Date.now()}.${ext}`, archivo, archivo.type || 'application/octet-stream');
        }
        if (act && !row.actividad && !row.actividad_archivo) throw new Error('Escribe la actividad o carga un archivo (o marca "No").');
        if (nuevo) row.fecha_apertura = todayStr();
        if (D.tabs.some(x => x.numero === row.numero && x.id !== t.id)) throw new Error(`Ya existe el material de la semana ${row.numero}.`);
        const guardar = r => nuevo ? API.insert('tabernaculos', { ...r, created_by: S.user.id }) : API.update('tabernaculos', { id: t.id }, r);
        await guardar(row);
        await audit(nuevo ? 'Cargó material' : 'Editó material', `Semana ${row.numero} · ${row.titulo}${act ? ' · con actividad' : ''}`);
        invalidate(); toast('Tabernáculo guardado.'); go('#/contenidos');
      }); };
      const del = $('#del', el); if (del) del.onclick = async () => {
        if (entregas) return toast(`No se puede eliminar: ${entregas} familia${entregas > 1 ? 's ya enviaron' : ' ya envió'} este tabernáculo.`, 'error');
        if (!(await confirmar('Eliminar tabernáculo', `Se eliminará el Tabernáculo ${t.numero}. Esta acción no se puede deshacer.`, 'Eliminar', true))) return;
        busy(del, async () => { await API.remove('tabernaculos', { id: t.id }); await audit('Eliminó tabernáculo', `#${t.numero} · ${t.titulo || ''}`); invalidate(); go('#/contenidos'); });
      };
    }
  };
}

/* ================= PRÓXIMAS ACTIVIDADES ================= */
async function aActividades() {
  const acts = await API.select('actividades', {}, { order: 'fecha' });
  return {
    html: `<div class="page-head"><div><h1>Próximas actividades</h1><p>Lo que publiques aquí lo verán las familias en su página de inicio.</p></div></div>
    <div class="cols even"><div class="card"><div class="card-h"><h2 class="display">Nueva actividad</h2></div><form class="form" id="f-a">
      <label class="field"><span>Título</span><input type="text" name="titulo" required></label>
      <div class="grid g2"><label class="field"><span>Fecha</span><input type="date" name="fecha" required></label><label class="field"><span>Lugar y hora</span><input type="text" name="lugar" placeholder="Ej: Templo · 7:00 p. m."></label></div>
      <label class="field"><span>Descripción</span><textarea name="descripcion" rows="3"></textarea></label><button class="btn primary">Publicar actividad</button></form></div>
    <div class="card"><div class="card-h"><h2 class="display">Publicadas</h2></div>${acts.length ? `<div class="list">${acts.map(a => `<div class="li"><div class="li-m"><b>${esc(a.titulo)}</b><span>${fmtDate(a.fecha)}${a.lugar ? ' · ' + esc(a.lugar) : ''}${a.fecha && a.fecha < todayStr() ? ' · ya pasó' : ''}</span></div><button class="icon-btn" data-del="${a.id}" aria-label="Eliminar">${icon('trash')}</button></div>`).join('')}</div>` : `<div class="empty"><p>No hay actividades publicadas.</p></div>`}</div></div>`,
    mount(el) {
      $('#f-a', el).onsubmit = e => { e.preventDefault(); busy($('button', e.target), async () => { const r = Object.fromEntries(new FormData(e.target)); await API.insert('actividades', { ...r, created_by: S.user.id }); await audit('Publicó actividad', r.titulo); toast('Actividad publicada.'); route(); }); };
      $$('[data-del]', el).forEach(b => b.onclick = () => busy(b, async () => { await API.remove('actividades', { id: b.dataset.del }); await audit('Eliminó actividad', acts.find(a => a.id === b.dataset.del)?.titulo || ''); route(); }));
    }
  };
}

/* ================= MANUAL ================= */
async function aManual() {
  await loadConfig();
  return {
    html: `<div class="page-head"><div><h1>Manual del mentor-avivador</h1><p>Sube el PDF vigente. Al reemplazarlo, las familias verán siempre la última versión.</p></div>
      <label class="btn primary" id="up-l">${icon('upload')} ${S.config.manual ? 'Reemplazar PDF' : 'Subir PDF'}<input type="file" id="up" accept="application/pdf" hidden></label></div>${manualView()}`,
    mount(el) {
      $('#up', el).onchange = e => { const f = e.target.files[0]; if (!f) return;
        if (f.type !== 'application/pdf') return toast('El archivo debe ser un PDF.', 'error');
        if (f.size > 45e6) return toast('El PDF debe pesar menos de 45 MB.', 'error');
        busy($('#up-l', el), async () => {
          const path = await API.upload('manual', `manual-${Date.now()}.pdf`, f, 'application/pdf');
          await saveConfig('manual', { path, nombre: f.name, fecha: new Date().toISOString(), por: S.profile.nombre });
          await audit('Actualizó el manual', f.name); toast('Manual actualizado.'); route();
        }); };
    }
  };
}

/* ================= SOPORTE ================= */
async function aSoporte() {
  const D = await adminData(true);
  const list = D.soporte.slice().sort((a, b) => (a.estado === b.estado ? 0 : a.estado === 'abierto' ? -1 : 1));
  return {
    html: `<div class="page-head"><div><h1>Soporte técnico</h1><p>Solicitudes enviadas por las familias.</p></div></div>
    ${list.length ? `<div class="stack">${list.map(s => { const tel = /^[\d\s+]{7,}$/.test(s.contacto || ''); const at = s.atendido_por && D.byId[s.atendido_por]; return `<div class="card" data-id="${s.id}"><div class="row-between" style="align-items:flex-start"><div><h3 style="font-size:17px">${esc(s.nombre || 'Sin nombre')}</h3><p class="muted small">${esc(s.contacto || '')} · ${timeAgo(s.created_at)}</p></div><div class="row">${s.estado === 'abierto' ? '<span class="badge warn">Abierta</span>' : `<span class="badge ok">Atendida${at ? ' por ' + esc(firstName(at.nombre)) : ''}</span>`}${s.contacto ? `<a class="btn sm ghost" target="_blank" rel="noopener" href="${tel ? waLink(s.contacto) : 'mailto:' + esc(s.contacto)}">${icon(tel ? 'wa' : 'mail')} Responder</a>` : ''}</div></div>
      <p style="margin:14px 0">${nl2br(s.mensaje)}</p>
      ${s.estado === 'abierto' ? `<div class="row" style="align-items:flex-end"><label class="field" style="flex:1;min-width:220px"><span>Respuesta o nota (la verá la familia)</span><input type="text" data-r placeholder="Opcional"></label><button class="btn primary" data-ok>Marcar como atendida</button></div>` : s.respuesta ? `<div class="note">${icon('chat')}<span>${nl2br(s.respuesta)}</span></div>` : ''}</div>`; }).join('')}</div>`
      : `<div class="card"><div class="empty"><div class="em-ic">${icon('help')}</div><h3>Sin solicitudes</h3><p>Cuando una familia pida ayuda aparecerá aquí.</p></div></div>`}`,
    mount(el) {
      $$('[data-ok]', el).forEach(b => b.onclick = () => busy(b, async () => { const c = b.closest('[data-id]'); const s = list.find(x => x.id === c.dataset.id);
        await API.update('soporte', { id: s.id }, { estado: 'atendido', respuesta: $('[data-r]', c).value.trim() || null, atendido_por: S.user.id });
        await audit('Atendió soporte', s.nombre || ''); invalidate(); toast('Solicitud atendida.'); route(); }));
    }
  };
}

/* ================= CONFIGURACIÓN ================= */
async function aConfig() {
  const D = await adminData();
  const log = await API.select('auditoria', {}, { order: 'created_at', asc: false });
  const dias = ['el mismo sábado de apertura', 'el domingo', 'el lunes', 'el martes', 'el miércoles', 'el jueves', 'el viernes'];
  return {
    html: `<div class="page-head"><div><h1>Configuración</h1><p>Parámetros, accesos y registro de acciones.</p></div></div>
    <div class="cols even"><div class="stack">
      <div class="card"><div class="card-h"><h2 class="display">Alertas</h2></div><form class="form" id="f-g"><label class="field"><span>Marcar como pendiente o sin ingresar desde…</span><select name="g">${dias.map((d, i) => `<option value="${i}" ${+S.config.dias_gracia === i ? 'selected' : ''}>${d[0].toUpperCase() + d.slice(1)}</option>`).join('')}</select><small>Antes de ese día la familia aparece como “En curso”.</small></label><button class="btn primary">Guardar</button></form></div>
      <div class="card"><div class="card-h"><h2 class="display">Modelos de tabernáculo</h2></div><p class="muted small" style="margin-bottom:12px">Son los tres modelos definidos por el ministerio. Así los ve el avivador al inscribirse:</p><div class="list">${MODELOS.map(m => `<div class="li"><div class="li-m"><b>${esc(m.nombre)}</b><span style="white-space:normal">${esc(m.desc)}</span></div></div>`).join('')}</div></div>
      <div class="card"><div class="card-h"><h2 class="display">Administradores</h2></div><div class="list">${D.admins.map(a => `<div class="li">${avatar(a)}<div class="li-m"><b>${esc(a.nombre || a.correo)}</b><span>${esc(a.correo || '')} · último ingreso ${timeAgo(a.last_login)}</span></div></div>`).join('')}</div></div>
      <div class="card"><div class="card-h"><h2 class="display">Copia de seguridad</h2></div><p class="muted" style="margin-bottom:14px">Descarga toda la información en un archivo de Excel. Recomendado: una vez al mes.</p><button class="btn ghost" id="bk">${icon('download')} Descargar copia completa</button></div>
    </div>
    <div class="card"><div class="card-h"><h2 class="display">Registro de acciones</h2></div>${log.length ? `<div class="list">${log.slice(0, 60).map(l => `<div class="li"><div class="li-m"><b style="white-space:normal">${esc(l.accion)}${l.detalle ? ' · <span style="font-weight:500">' + esc(l.detalle) + '</span>' : ''}</b><span>${esc(l.admin_nombre || 'Administrador')} · ${fmtDateTime(l.created_at)}</span></div></div>`).join('')}</div>` : `<div class="empty"><p>Aún no hay acciones registradas.</p></div>`}</div></div>`,
    mount(el) {
      $('#f-g', el).onsubmit = e => { e.preventDefault(); busy($('button', e.target), async () => { const g = +new FormData(e.target).get('g'); await saveConfig('dias_gracia', g); await audit('Cambió configuración', `Alertas desde ${dias[g]}`); invalidate(); toast('Configuración guardada.'); }); };
      $('#bk', el).onclick = e => busy(e.currentTarget, async () => {
        const R = reportSheets(D, D.cur);
        const ints = D.familias.flatMap(f => f.integrantes.map(i => ({ 'Código': codigo(f), Avivador: f.nombre, Integrante: i.nombre, Parentesco: i.parentesco || '', Celular: i.celular || '', 'Asiste a la iglesia': i.asiste_iglesia ? 'Sí' : 'No' })));
        const infs = D.informes.map(i => { const f = D.byId[i.familia_id], t = D.tabs.find(t => t.id === i.tabernaculo_id); return { 'Código': f ? codigo(f) : '', Avivador: f?.nombre || '', 'Tabernáculo': t ? '#' + t.numero : '', 'Enviado': fmtDateTime(i.enviado_at), Estado: i.estado === 'aprobado' ? 'Revisado' : 'En revisión', Asistentes: i.asistentes, Peticiones: i.peticiones || '', Observaciones: i.observaciones || '', Fotos: (i.fotos || []).length }; });
        const fams = D.familias.map(f => ({ 'Código': codigo(f), Avivador: f.nombre, Celular: f.celular || '', Correo: f.correo || '', Barrio: f.barrio || '', 'Dirección': f.direccion || '', Modelo: f.modelo || '', 'Estado inscripción': f.estado, Latitud: f.lat ?? '', Longitud: f.lng ?? '', Inscrito: fmtDate(dayOf(f.created_at)), 'Avance %': f.avance }));
        const cont = D.tabs.map(t => ({ 'Semana': t.numero, 'Título': t.titulo || '', 'Actividad': t.tiene_actividad ? (t.actividad || 'Ver archivo') : 'No', 'Oración': t.oracion || '', 'Adoración': t.adoracion || '', Palabra: t.palabra || '', 'Reflexión': t.reflexion || '', 'Ministración': t.ministracion || '', Mensaje: t.mensaje || '', 'Versículo': t.versiculo || '', Referencia: t.referencia || '' }));
        exportXLSX(`Copia Tabernaculos Familiares ${todayStr()}.xlsx`, [['Familias', fams], ['Integrantes', ints], ['Informes', infs], ['Contenidos', cont], ['Cumplimiento semanal', R.semanal], ['Acciones', log.map(l => ({ Fecha: fmtDateTime(l.created_at), Administrador: l.admin_nombre || '', 'Acción': l.accion, Detalle: l.detalle || '' }))]]);
        await audit('Descargó copia de seguridad');
      });
    }
  };
}
