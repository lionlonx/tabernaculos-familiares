/* Mapa: ubicación de las casas (Leaflet + OpenStreetMap, gratis) */
'use strict';

const SOACHA = [4.5794, -74.2168];
const TILE = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

function baseMap(el, { center = SOACHA, zoom = 13, scroll = true } = {}) {
  const m = L.map(el, { scrollWheelZoom: scroll, zoomControl: true }).setView(center, zoom);
  L.tileLayer(TILE, { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(m);
  setTimeout(() => m.invalidateSize(), 250);
  return m;
}
// foto: ruta de la foto de la familia; se pinta encima de las iniciales cuando carga (hydrate)
const pinIcon = (cls = '', html = '', delay = 0, foto = '') => L.divIcon({
  className: 'pin-w', iconSize: [40, 40], iconAnchor: [20, 48], popupAnchor: [0, -46],
  html: `<div class="pin ${cls}${foto ? ' has-ph' : ''}" style="animation-delay:${delay}ms"><b>${html}</b>${foto ? `<span class="pin-ph"><img data-path="${esc(foto)}" alt=""></span>` : ''}</div>`
});
const famFoto = f => f.foto || f.foto_familiar || '';

/* Direcciones colombianas → texto que entiende el buscador */
const normDir = (dir, barrio) => `${String(dir || '')
  .replace(/\b(cll|cl|calle)\b\.?/gi, 'Calle ').replace(/\b(cra|kra|kr|cr|carrera)\b\.?/gi, 'Carrera ')
  .replace(/\b(dg|diag)\b\.?/gi, 'Diagonal ').replace(/\b(tv|tr|transv)\b\.?/gi, 'Transversal ')
  .replace(/\bav\b\.?/gi, 'Avenida ').replace(/\s*(#|n[°º]|\bno\.)\s*/gi, ' ')
  .replace(/\s+/g, ' ').trim()}${barrio ? ', ' + barrio : ''}, Soacha, Cundinamarca`;

/* El buscador gratuito casi nunca conoce el número de la casa: se intenta la dirección
   completa, luego solo la vía y por último el barrio, y se avisa que el punto es aproximado. */
async function geocode(q) {
  const p = q.split(', ');
  const fin = ', Soacha, Cundinamarca';
  const intentos = p.length > 3 ? [q, p[0] + fin, p[0].replace(/\s+\d+\w*\s*-\s*\d+.*$/, '') + fin, p[1] + fin] : [q, p[0].replace(/\s+\d+\w*\s*-\s*\d+.*$/, '') + fin];
  for (const t of [...new Set(intentos)]) {
    const u = 'https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=co&viewbox=-74.32,4.67,-74.12,4.50&bounded=1&q=' + encodeURIComponent(t);
    const d = await fetch(u, { headers: { 'Accept-Language': 'es' } }).then(r => r.json()).catch(() => []);
    if (d[0]) return { lat: +d[0].lat, lng: +d[0].lon, exact: d[0].category === 'building' || d[0].type === 'house' };
    await new Promise(r => setTimeout(r, 1100));
  }
  return null;
}

/* Selector de ubicación (inscripción, actualizar datos, admin) */
const pickerHTML = (titulo = 'Ubicación de la casa en el mapa') => `<div class="field span2"><span>${titulo}</span>
  <small>Toca el mapa donde queda la casa; puedes arrastrar el punto para ajustarlo. Solo la ven los administradores.</small>
  <div class="map-pick" id="mp"></div>
  <div class="row" style="margin-top:8px"><button type="button" class="btn sm ghost" id="mp-gps">${icon('pin')} Usar mi ubicación actual</button><button type="button" class="btn sm ghost" id="mp-dir">${icon('search')} Buscar la dirección</button><span class="small" id="mp-st" style="color:var(--ok);font-weight:600"></span></div></div>`;

function bindPicker(root, init, addrFn) {
  const el = $('#mp', root);
  let pos = init && init.lat != null ? { lat: init.lat, lng: init.lng } : null;
  if (!el || !window.L) return { get: () => pos, map: null };
  const m = baseMap(el, { center: pos ? [pos.lat, pos.lng] : SOACHA, zoom: pos ? 17 : 13 });
  const st = $('#mp-st', root);
  let mk = null;
  const set = (lat, lng, zoom, msg = 'Casa marcada ✓') => {
    pos = { lat: +lat.toFixed(6), lng: +lng.toFixed(6) };
    if (!mk) {
      mk = L.marker([lat, lng], { draggable: true, icon: pinIcon('me', icon('home')) }).addTo(m);
      mk.on('dragend', e => { const p = e.target.getLatLng(); pos = { lat: +p.lat.toFixed(6), lng: +p.lng.toFixed(6) }; st.textContent = 'Ubicación ajustada ✓'; });
    } else mk.setLatLng([lat, lng]);
    if (zoom) m.flyTo([lat, lng], zoom, { duration: 0.9 });
    st.textContent = msg;
  };
  if (pos) set(pos.lat, pos.lng, null, '');
  m.on('click', e => set(e.latlng.lat, e.latlng.lng));
  $('#mp-gps', root).onclick = () => {
    if (!navigator.geolocation) return toast('Este dispositivo no permite compartir la ubicación.', 'error');
    st.textContent = 'Buscando…';
    navigator.geolocation.getCurrentPosition(p => set(p.coords.latitude, p.coords.longitude, 17),
      () => { st.textContent = ''; toast('No se pudo obtener la ubicación. Toca el mapa para marcar la casa.', 'error'); },
      { enableHighAccuracy: true, timeout: 12000 });
  };
  $('#mp-dir', root).onclick = async () => {
    const q = addrFn();
    if (!q || q.startsWith(',')) return toast('Escribe primero la dirección y el barrio.', 'error');
    st.textContent = 'Buscando…';
    try {
      const r = await geocode(q);
      if (!r) { st.textContent = ''; return toast('No encontramos esa dirección. Marca la casa tocando el mapa.', 'error'); }
      set(r.lat, r.lng, r.exact ? 17 : 15, r.exact ? 'Encontrada ✓ revisa que el punto esté bien' : 'Zona aproximada: mueve el punto a la casa');
    } catch { st.textContent = ''; toast('No se pudo buscar la dirección.', 'error'); }
  };
  return { get: () => pos, map: m };
}

/* Ventana para que el administrador ubique o ajuste una familia */
function openUbicar(f) {
  const md = modal(`<span class="eyebrow">${esc(codigo(f))}</span><h2>Ubicar a ${esc(f.nombre)}</h2>
    <p class="muted small">${esc(f.direccion || 'Sin dirección')} · ${esc(f.barrio || 'Sin barrio')}</p>
    <div class="grid" style="margin-top:14px">${pickerHTML('Casa de la familia')}</div>
    <div class="modal-actions"><button class="btn ghost" data-close>Cancelar</button><button class="btn primary" id="ub-ok">Guardar ubicación</button></div>`, { wide: true });
  const pk = bindPicker(md.el, { lat: f.lat, lng: f.lng }, () => normDir(f.direccion, f.barrio));
  $('#ub-ok', md.el).onclick = e => busy(e.currentTarget, async () => {
    const p = pk.get();
    if (!p) throw new Error('Toca el mapa para marcar la casa.');
    await API.update('profiles', { id: f.id }, p);
    await audit('Ubicó familia en el mapa', `${f.nombre} (${codigo(f)})`);
    invalidate(); md.close(); toast('Ubicación guardada.'); route();
  });
}

/* ================= MAPA DE FAMILIAS ================= */
let mapaTab = 'con';
async function aMapa() {
  const D = await adminData();
  const fams = D.familias.filter(f => f.estado !== 'rechazado');
  const con = fams.filter(f => f.lat != null), sin = fams.filter(f => f.lat == null);
  const barrios = Object.entries(groupBy(fams, 'barrio')).map(([b, l]) => [b && b !== 'undefined' && b !== 'null' ? b : 'Sin barrio', l.length]).sort((a, b) => b[1] - a[1]);
  const maxB = Math.max(1, ...barrios.map(b => b[1]));
  return {
    html: `<div class="page-head"><div><span class="eyebrow">${con.length} de ${fams.length} familias ubicadas</span><h1>Mapa de familias</h1><p>Dónde se reúnen los tabernáculos en Soacha. Solo los administradores ven este mapa.</p></div></div>
    <div class="toolbar"><select id="fe"><option value="">Todos los estados</option>${['aldia', 'revision', 'pendiente', 'sin_ingresar', 'encurso', 'insc'].map(k => `<option value="${k}">${ST[k][0]}</option>`).join('')}</select>
      <select id="fb"><option value="">Todos los barrios</option>${D.barrios.map(b => `<option>${esc(b)}</option>`).join('')}</select>
      <div class="legend" style="margin-left:auto">${['aldia', 'revision', 'pendiente', 'sin_ingresar', 'insc'].map(k => `<span><i class="lg-dot ${ST[k][1]}"></i>${ST[k][0]}</span>`).join('')}</div></div>
    <div class="map-layout">
      <div class="card map-card"><div id="bigmap" class="bigmap"></div></div>
      <aside class="stack">
        <div class="card map-side"><div class="tabs"><button data-t="con" class="${mapaTab === 'con' ? 'on' : ''}">En el mapa (${con.length})</button><button data-t="sin" class="${mapaTab === 'sin' ? 'on' : ''}">Sin ubicar (${sin.length})</button></div><div id="mlist" class="list mlist"></div></div>
        <div class="card"><div class="card-h"><h3>Familias por barrio</h3></div>${barrios.length ? barrios.slice(0, 8).map(([b, n]) => `<div class="bb"><span>${esc(b)}</span><div class="pbar"><i style="width:${n / maxB * 100}%"></i></div><b>${n}</b></div>`).join('') : '<p class="muted small">Sin datos.</p>'}</div>
      </aside></div>`,
    mount(el) {
      if (!window.L) { $('#bigmap', el).innerHTML = '<div class="empty"><p>No se pudo cargar el mapa. Revisa tu conexión.</p></div>'; return; }
      const m = baseMap($('#bigmap', el));
      const layer = L.layerGroup().addTo(m);
      const marks = {};
      const filt = l => l.filter(f => (!$('#fe', el).value || f.estadoActual === $('#fe', el).value) && (!$('#fb', el).value || (f.barrio || '').trim() === $('#fb', el).value));
      const popup = f => `<div class="mp-pop">${avatar(f, 46)}<div><b>${esc(f.nombre)}</b><span>${esc(codigo(f))} · ${f.integrantes.length + 1} integrantes</span></div></div>
        <p class="mp-dir">${icon('pin')} ${esc(f.direccion || 'Sin dirección')}${f.barrio ? ' · ' + esc(f.barrio) : ''}</p>
        <div class="row" style="justify-content:space-between">${badge(f.estadoActual)}<span class="small muted">Avance ${f.avance}%</span></div>
        <div class="row" style="margin-top:10px">${waLink(f.celular) ? `<a class="btn sm wa" target="_blank" rel="noopener" href="${waLink(f.celular)}">${icon('wa')}</a>` : ''}<a class="btn sm primary" href="#/familia/${f.id}">Ver perfil</a></div>`;
      const draw = (fit) => {
        layer.clearLayers();
        const list = filt(con);
        list.forEach((f, i) => {
          const mk = L.marker([f.lat, f.lng], { icon: pinIcon(ST[f.estadoActual][1], esc(initials(f.nombre)), i * 60, famFoto(f)), riseOnHover: true }).bindPopup(popup(f), { maxWidth: 270 });
          mk.on('popupopen', e => hydrate(e.popup.getElement()));
          mk.addTo(layer); marks[f.id] = mk;
        });
        hydrate(m.getContainer());
        if (fit && list.length) m.fitBounds(L.latLngBounds(list.map(f => [f.lat, f.lng])).pad(0.25), { maxZoom: 16 });
        const items = mapaTab === 'con' ? list : filt(sin);
        $('#mlist', el).innerHTML = items.length ? items.map(f => `<div class="li" data-id="${f.id}">${avatar(f, 36)}<div class="li-m"><b>${esc(f.nombre)}</b><span>${esc(f.barrio || 'Sin barrio')} · ${esc(f.direccion || 'sin dirección')}</span></div>${mapaTab === 'con' ? badge(f.estadoActual) : `<button class="btn sm soft" data-ub="${f.id}">${icon('pin')} Ubicar</button>`}</div>`).join('')
          : `<div class="empty"><p>${mapaTab === 'con' ? 'Ninguna familia ubicada con este filtro.' : '¡Todas las familias están ubicadas!'}</p></div>`;
        hydrate($('#mlist', el));
      };
      $('#mlist', el).addEventListener('click', e => {
        const ub = e.target.closest('[data-ub]'); if (ub) return openUbicar(D.byId[ub.dataset.ub]);
        const li = e.target.closest('.li[data-id]'); const mk = li && marks[li.dataset.id];
        if (mk) { m.flyTo(mk.getLatLng(), 17, { duration: 0.9 }); setTimeout(() => mk.openPopup(), 900); $('#bigmap', el).scrollIntoView({ behavior: 'smooth', block: 'center' }); }
      });
      $$('.tabs button', el).forEach(b => b.onclick = () => { mapaTab = b.dataset.t; $$('.tabs button', el).forEach(x => x.classList.toggle('on', x === b)); draw(false); });
      $('#fe', el).onchange = () => draw(true); $('#fb', el).onchange = () => draw(true);
      draw(true);
    }
  };
}
