/* Modo demostración: mismos datos y funciones, guardados solo en este navegador */
'use strict';

const DEMO_KEY = 'tf_demo_v2';
const DEMO_PASS = 'demo1234';

function demoSeed() {
  const today = todayStr(), sat = lastSaturday(today);
  const db = { users: [], profiles: [], integrantes: [], tabernaculos: [], informes: [], ingresos: [], actividades: [], soporte: [], config: [], auditoria: [], files: {}, _codigo: 0 };
  const iso = (d, h = 19, m = 30) => new Date(`${d}T${pad(h, 2)}:${pad(m, 2)}:00-05:00`).toISOString();

  const svgFoto = (a, b, t) => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="400" height="400" fill="url(#g)"/><circle cx="150" cy="170" r="38" fill="#fff" opacity=".85"/><circle cx="250" cy="170" r="38" fill="#fff" opacity=".85"/><circle cx="200" cy="215" r="26" fill="#fff" opacity=".85"/><path d="M80 330c10-70 60-95 120-95s110 25 120 95z" fill="#fff" opacity=".85"/><text x="200" y="372" font-family="Georgia,serif" font-size="20" fill="#fff" text-anchor="middle">${t}</text></svg>`);
  db.files['fotos/seed/r1.svg'] = svgFoto('#8f1f3f', '#c8963e', 'Foto de la reunión');
  db.files['fotos/seed/r2.svg'] = svgFoto('#2f8a5b', '#e6c27a', 'Foto de la reunión');
  db.files['fotos/seed/r3.svg'] = svgFoto('#c0443b', '#8f1f3f', 'Foto de la reunión');
  const fotosSeed = ['seed/r1.svg', 'seed/r2.svg', 'seed/r3.svg'];

  const mk = (email, p) => {
    const id = uid();
    db.users.push({ id, email, password: DEMO_PASS });
    db.profiles.push(Object.assign({ id, codigo: ++db._codigo, role: 'avivador', estado: 'aprobado', correo: email, foto: null, foto_familiar: null, acepta_datos: true, last_login: null, created_at: iso(addDays(sat, -30), 10, 0) }, p));
    return id;
  };

  const a1 = mk('admin1@demo.com', { role: 'admin', nombre: 'Elena Rojas', celular: '3001112233' });
  mk('admin2@demo.com', { role: 'admin', nombre: 'Miguel Ortiz', celular: '3004445566' });

  const T = [
    { titulo: 'Yo y mi casa serviremos al Señor', versiculo: 'Pero yo y mi casa serviremos a Jehová.', referencia: 'Josué 24:15',
      palabra: 'Lean juntos Josué 24:14-18. Josué reunió al pueblo y lo invitó a decidir a quién servirían. Su respuesta fue firme: su casa serviría al Señor. La fe de una familia comienza con una decisión.',
      reflexion: '1. ¿Qué significa para nuestra familia servir al Señor?\n2. ¿Qué cosas compiten hoy por nuestro tiempo y atención?\n3. ¿Qué decisión podemos tomar juntos esta semana?' },
    { titulo: 'El amor que sostiene el hogar', versiculo: 'El amor es sufrido, es benigno; el amor no tiene envidia.', referencia: '1 Corintios 13:4',
      palabra: 'Lean 1 Corintios 13:1-8. El amor que describe Pablo no es un sentimiento pasajero: es paciencia, bondad y perdón que se practican cada día dentro de casa.',
      reflexion: '1. ¿En qué momento de esta semana me sentí amado por mi familia?\n2. ¿A quién necesito pedirle perdón?\n3. ¿Cómo puedo mostrar paciencia mañana?' },
    { titulo: 'Dios, el arquitecto de nuestra casa', versiculo: 'Si Jehová no edificare la casa, en vano trabajan los que la edifican.', referencia: 'Salmo 127:1',
      palabra: 'Lean el Salmo 127. Podemos esforzarnos mucho, pero es Dios quien da firmeza al hogar. Edificar con Él es poner cada plan, cada preocupación y cada sueño en sus manos.',
      reflexion: '1. ¿Qué área de nuestra casa necesitamos entregarle a Dios?\n2. ¿Qué planes hemos hecho sin consultarle?\n3. ¿Qué bendición reconocemos hoy como regalo suyo?' },
    { titulo: 'Su presencia en medio de nosotros', versiculo: 'Porque donde están dos o tres congregados en mi nombre, allí estoy yo en medio de ellos.', referencia: 'Mateo 18:20',
      palabra: 'Lean Mateo 18:19-20. Jesús promete estar presente cuando nos reunimos en su nombre. La sala de la casa se convierte en un tabernáculo cuando la familia lo invita.',
      reflexion: '1. ¿Cómo notamos la presencia de Dios en nuestra casa?\n2. ¿Qué podemos hacer para reunirnos con más constancia?\n3. ¿Por quién queremos ponernos de acuerdo en oración?' },
    { titulo: 'Sembrando fe en la próxima generación', versiculo: 'Instruye al niño en su camino, y aun cuando fuere viejo no se apartará de él.', referencia: 'Proverbios 22:6',
      palabra: 'Lean Deuteronomio 6:4-9. La fe se enseña en lo cotidiano: al sentarse a la mesa, al caminar, al acostarse y al levantarse.',
      reflexion: '1. ¿Qué enseñanza de fe recibimos de nuestros padres o abuelos?\n2. ¿Qué hábito espiritual queremos dejar a los más pequeños?\n3. ¿Qué haremos juntos cada día de esta semana?' }
  ];
  T.forEach((t, i) => {
    db.tabernaculos.push(Object.assign({
      id: uid(), numero: i + 1, fecha_apertura: addDays(sat, (i - 3) * 7), created_by: a1, created_at: iso(addDays(sat, -40), 9, 0),
      oracion: 'Comiencen tomados de la mano. Den gracias a Dios por cada integrante de la familia, mencionándolo por su nombre, y pídanle que su presencia llene la casa durante este tiempo.',
      adoracion: 'Canten juntos dos o tres canciones que toda la familia conozca. No importa si no hay instrumentos: lo importante es levantar la voz con un corazón agradecido.',
      ministracion: 'Los padres o el avivador imponen las manos sobre cada integrante y oran por él de manera personal. Terminen orando juntos por las peticiones de la familia.',
      mensaje: 'Dios ve el esfuerzo que haces por reunir a tu familia. Lo que hoy siembras en tu casa, Él lo hará crecer. No te canses: tu hogar es terreno santo.'
    }, i === 3 ? { tiene_actividad: true, actividad: 'Escriban juntos en una cartulina un versículo que represente a la familia y péguenlo en un lugar visible de la casa.\nCuando terminen, tómense una foto con la cartulina.', actividad_archivo: null } : { tiene_actividad: false, actividad: null, actividad_archivo: null }, t));
  });
  const tabs = db.tabernaculos;

  const fams = [
    ['familia@demo.com', 'Laura Martínez', '3105550101', 'El Prado', 'Cra 12 # 34-56', 0, [['Andrés Gómez', 'Esposo(a)', true], ['Sofía Gómez', 'Hijo(a)', true], ['Mateo Gómez', 'Hijo(a)', false]], [1, 2, 3], 'entra'],
    ['carlos@demo.com', 'Carlos Pérez', '3105550102', 'La Esperanza', 'Cll 45 # 10-22', 0, [['Marta Díaz', 'Esposo(a)', true], ['Juan Pérez', 'Hijo(a)', true]], [1, 2, 3, 4], 'entra'],
    ['maria@demo.com', 'María Fernanda Ruiz', '3105550103', 'San José', 'Cll 8 # 20-15', 1, [['Pedro Ruiz', 'Padre', false], ['Lucía Ruiz', 'Hermano(a)', true], ['Samuel Ruiz', 'Sobrino(a)', true], ['Camila Ortiz', 'Amigo(a)', true]], [1, 2], 'entra'],
    ['jorge@demo.com', 'Jorge Ramírez', '3105550104', 'Villa Nueva', 'Mz 4 Casa 12', 0, [['Claudia Vega', 'Esposo(a)', false]], [1], 'no'],
    ['diana@demo.com', 'Diana Castro', '3105550105', 'El Centro', 'Cra 5 # 12-40', 2, [['Óscar Castro', 'Hijo(a)', true], ['Elena Castro', 'Madre', true]], [1, 2, 3], 'entra'],
    ['luis@demo.com', 'Luis Hernández', '3105550106', 'Los Almendros', 'Cll 60 # 7-18', 0, [['Sandra Mora', 'Esposo(a)', true], ['Valentina Hernández', 'Hijo(a)', true], ['Tomás Hernández', 'Hijo(a)', true], ['Rosa Mora', 'Suegro(a)', false]], [1, 2, 3], 'entra'],
    ['paola@demo.com', 'Paola Jiménez', '3105550107', 'La Esperanza', 'Cll 47 # 11-03', 1, [['Kevin Jiménez', 'Hijo(a)', false]], [], 'no'],
    ['ricardo@demo.com', 'Ricardo Torres', '3105550108', 'San José', 'Cra 9 # 21-70', 0, [['Ana Beltrán', 'Esposo(a)', true], ['Daniel Torres', 'Hijo(a)', true], ['Isabela Torres', 'Hijo(a)', true]], [1, 2, 3, 4], 'entra']
  ];
  const modelos = MODELOS.map(m => m.nombre);
  const pet = ['Por la salud de la abuela y por un nuevo empleo.', 'Por unidad en la familia y por los estudios de los niños.', 'Por la restauración de un familiar que se alejó.', 'Por provisión para este mes y gratitud por lo recibido.'];
  const coords = [[4.5868, -74.2152], [4.5741, -74.2231], [4.5832, -74.2093], null, [4.5793, -74.2172], [4.5697, -74.2117], [4.5759, -74.2262], [4.5889, -74.2208]];
  fams.forEach(([email, nombre, cel, barrio, dir, mod, ints, hechos, ingreso], fi) => {
    const c = coords[fi];
    const id = mk(email, { nombre, celular: cel, barrio, direccion: dir, modelo: modelos[mod], lat: c ? c[0] : null, lng: c ? c[1] : null });
    const prof = db.profiles.at(-1);
    ints.forEach(([n, p, a]) => db.integrantes.push({ id: uid(), familia_id: id, nombre: n, parentesco: p, celular: '', asiste_iglesia: a, created_at: prof.created_at }));
    hechos.forEach(num => {
      const t = tabs[num - 1];
      const dia = addDays(t.fecha_apertura, Math.min(1, diffDays(today, t.fecha_apertura)));
      const at = new Date(Math.min(new Date(iso(dia, 19, 10 + fi * 5)).getTime(), Date.now() - 3600e3)).toISOString();
      db.informes.push({ id: uid(), familia_id: id, tabernaculo_id: t.id, asistentes: [nombre, ...ints.map(i => i[0])].join(', '), peticiones: pet[(fi + num) % pet.length], observaciones: num % 2 ? '' : 'Los niños participaron leyendo el texto.', fotos: [fotosSeed[(fi + num) % 3]], estado: num === Math.max(...hechos) && num >= 3 ? 'revision' : 'aprobado', revisado_por: a1, enviado_at: at });
      db.ingresos.push({ user_id: id, dia, at });
      prof.last_login = at;
    });
    if (ingreso === 'entra' && !db.ingresos.some(g => g.user_id === id && g.dia >= sat)) {
      const at = new Date(Math.min(new Date(iso(sat, 20, 0)).getTime(), Date.now() - 7200e3)).toISOString();
      db.ingresos.push({ user_id: id, dia: sat, at }); prof.last_login = at;
    }
  });

  const p1 = mk('andrea@demo.com', { estado: 'pendiente', nombre: 'Andrea Morales', celular: '3105550109', barrio: 'Villa Nueva', direccion: 'Mz 7 Casa 3', modelo: modelos[0], lat: 4.5712, lng: -74.2189, created_at: new Date(Date.now() - 26 * 3600e3).toISOString() });
  db.integrantes.push({ id: uid(), familia_id: p1, nombre: 'Julián Morales', parentesco: 'Hijo(a)', celular: '', asiste_iglesia: true, created_at: new Date().toISOString() });
  db.integrantes.push({ id: uid(), familia_id: p1, nombre: 'Gloria Pinto', parentesco: 'Madre', celular: '', asiste_iglesia: false, created_at: new Date().toISOString() });
  const p2 = mk('felipe@demo.com', { estado: 'pendiente', nombre: 'Felipe Vargas', celular: '3105550110', barrio: 'El Prado', direccion: 'Cra 14 # 30-11', modelo: modelos[2], created_at: new Date(Date.now() - 5 * 3600e3).toISOString() });
  db.integrantes.push({ id: uid(), familia_id: p2, nombre: 'Natalia Soto', parentesco: 'Esposo(a)', celular: '3105550111', asiste_iglesia: true, created_at: new Date().toISOString() });

  db.actividades.push({ id: uid(), titulo: 'Vigilia de oración por las familias', fecha: addDays(today, 5), lugar: 'Templo principal · 7:00 p. m.', descripcion: 'Una noche para orar unidos por cada hogar del ministerio.', created_by: a1, created_at: new Date().toISOString() });
  db.actividades.push({ id: uid(), titulo: 'Encuentro de mentores-avivadores', fecha: addDays(today, 17), lugar: 'Salón 2 · 9:00 a. m.', descripcion: 'Capacitación y tiempo de compañerismo. Trae tu manual.', created_by: a1, created_at: new Date().toISOString() });
  db.soporte.push({ id: uid(), user_id: null, nombre: 'Diana Castro', contacto: '3105550105', mensaje: 'No me deja subir la foto de la reunión desde el celular, ¿qué puedo hacer?', estado: 'abierto', respuesta: null, atendido_por: null, created_at: new Date(Date.now() - 9 * 3600e3).toISOString() });
  db.config.push({ clave: 'dias_gracia', valor: 1 }, { clave: 'modelos', valor: modelos }, { clave: 'manual', valor: null });
  db.auditoria.push({ id: 1, admin_id: a1, admin_nombre: 'Elena Rojas', accion: 'Aprobó inscripción', detalle: 'Ricardo Torres (TF-010)', created_at: iso(addDays(sat, -29), 15, 0) });
  db.auditoria.push({ id: 2, admin_id: a1, admin_nombre: 'Elena Rojas', accion: 'Cargó material', detalle: '#5 · Sembrando fe en la próxima generación', created_at: iso(addDays(sat, -2), 9, 30) });
  return db;
}

function demoAPI() {
  let db;
  try { db = JSON.parse(localStorage.getItem(DEMO_KEY) || 'null'); } catch { db = null; }
  if (!db) { db = demoSeed(); }
  const save = () => { try { localStorage.setItem(DEMO_KEY, JSON.stringify(db)); } catch (e) { toast('La memoria del modo demostración está llena.', 'error'); } };
  save();
  const clone = x => JSON.parse(JSON.stringify(x));
  const hit = (r, m) => Object.entries(m || {}).every(([k, v]) => r[k] === v);
  const DEF = {
    integrantes: { asiste_iglesia: false }, informes: { estado: 'revision', revisado_por: null },
    soporte: { estado: 'abierto', respuesta: null, user_id: null }
  };
  const me = () => db.users.find(u => u.id === localStorage.getItem(DEMO_KEY + '_s'));
  return {
    async getSession() { const u = me(); return u ? { id: u.id, email: u.email } : null; },
    async signIn(email, password) {
      const u = db.users.find(u => u.email === String(email).trim().toLowerCase() && u.password === password);
      if (!u) throw new Error('Invalid login credentials');
      localStorage.setItem(DEMO_KEY + '_s', u.id);
      return { id: u.id, email: u.email };
    },
    async signUp(email, password, meta) {
      const geo = { lat: meta.lat ?? null, lng: meta.lng ?? null };
      email = String(email).trim().toLowerCase();
      if (db.users.some(u => u.email === email)) throw new Error('already registered');
      const id = uid(), now = new Date().toISOString();
      db.users.push({ id, email, password });
      db.profiles.push({ id, codigo: ++db._codigo, role: 'avivador', estado: 'pendiente', correo: email, nombre: meta.nombre, celular: meta.celular, barrio: meta.barrio, direccion: meta.direccion, modelo: meta.modelo, ...geo, foto: null, foto_familiar: null, acepta_datos: !!meta.acepta_datos, last_login: null, created_at: now });
      for (const i of meta.integrantes || []) db.integrantes.push({ id: uid(), familia_id: id, nombre: i.nombre, parentesco: i.parentesco, celular: i.celular, asiste_iglesia: !!i.asiste_iglesia, created_at: now });
      localStorage.setItem(DEMO_KEY + '_s', id); save();
      return { id, email, session: true };
    },
    async signOut() { localStorage.removeItem(DEMO_KEY + '_s'); },
    async resetPassword() { return true; },
    async updatePassword(password) { const u = me(); if (u) { u.password = password; save(); } },
    onRecovery() {},
    async select(table, filters = {}, { order, asc = true, gte } = {}) {
      let rows = (db[table] || []).filter(r => hit(r, filters));
      if (gte) rows = rows.filter(r => r[gte[0]] >= gte[1]);
      if (order) rows = rows.slice().sort((a, b) => (a[order] > b[order] ? 1 : a[order] < b[order] ? -1 : 0) * (asc ? 1 : -1));
      return clone(rows);
    },
    async insert(table, row) {
      const rows = (Array.isArray(row) ? row : [row]).map(r => Object.assign({ id: uid(), created_at: new Date().toISOString() }, DEF[table], r));
      if (table === 'informes') for (const r of rows) {
        if (db.informes.some(i => i.familia_id === r.familia_id && i.tabernaculo_id === r.tabernaculo_id)) throw new Error('duplicate key informes');
        if (!r.migrado) r.enviado_at = new Date().toISOString();
      }
      db[table].push(...rows); save();
      return clone(rows);
    },
    async add(table, row) { await this.insert(table, row); },
    async update(table, m, patch) { const rows = db[table].filter(r => hit(r, m)); rows.forEach(r => Object.assign(r, patch)); save(); return clone(rows); },
    async upsert(table, row, onConflict, ignore = false) {
      const keys = onConflict.split(',');
      const ex = db[table].find(r => keys.every(k => r[k] === row[k]));
      if (ex) { if (!ignore) Object.assign(ex, row); } else db[table].push(Object.assign({ at: new Date().toISOString() }, row));
      save();
    },
    async remove(table, m) { db[table] = db[table].filter(r => !hit(r, m)); save(); },
    async upload(bucket, path, blob) {
      const data = await new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = rej; fr.readAsDataURL(blob); });
      if (data.length > 2.5e6) throw new Error('En modo demostración el archivo debe pesar menos de 1,8 MB.');
      db.files[bucket + '/' + path] = data; save();
      return path;
    },
    async fileUrls(paths) { const o = {}; for (const p of paths) if (db.files['fotos/' + p]) o[p] = db.files['fotos/' + p]; return o; },
    publicUrl(bucket, path) { return db.files[bucket + '/' + path] || ''; }
  };
}
function demoReset() { localStorage.removeItem(DEMO_KEY); localStorage.removeItem(DEMO_KEY + '_s'); location.hash = '#/login'; location.reload(); }
