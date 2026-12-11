/* Pantallas públicas (login, inscripción) y módulo del avivador */
'use strict';

const go = h => { if (location.hash === h) route(); else location.hash = h; };
const tent = cls => `<svg class="${cls}" viewBox="0 0 420 380" fill="none" aria-hidden="true">
  <defs><radialGradient id="ilGlow" cx="50%" cy="55%" r="50%"><stop offset="0" stop-color="#F3D58A" stop-opacity=".55"/><stop offset="1" stop-color="#F3D58A" stop-opacity="0"/></radialGradient>
  <linearGradient id="ilG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F6DC9C"/><stop offset="1" stop-color="#C8963E"/></linearGradient></defs>
  <circle class="il-halo" cx="210" cy="215" r="170" fill="url(#ilGlow)"/>
  <g class="il-rays" stroke="url(#ilG)" stroke-width="2" stroke-linecap="round" opacity=".55"><path d="M210 20v22M150 36l9 20M270 36l-9 20M104 74l16 15M316 74l-16 15"/></g>
  <path d="M60 196 210 78l150 118" stroke="url(#ilG)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M92 178v150a10 10 0 0 0 10 10h216a10 10 0 0 0 10-10V178" stroke="url(#ilG)" stroke-width="4" stroke-linecap="round" fill="rgba(243,213,138,.07)"/>
  <path class="flm" d="M210 118c9 14 19 20 19 33a19 19 0 0 1-38 0c0-13 10-19 19-33z" fill="url(#ilG)"/>
  <path class="flm" d="M210 142c4 6 8 9 8 14a8 8 0 0 1-16 0c0-5 4-8 8-14z" fill="#fff" opacity=".7"/>
  <g stroke="url(#ilG)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="150" cy="226" r="17" fill="rgba(243,213,138,.18)"/><path d="M118 322c0-40 13-62 32-62s32 22 32 62" fill="rgba(243,213,138,.12)"/>
    <circle cx="270" cy="226" r="17" fill="rgba(243,213,138,.18)"/><path d="M238 322c0-40 13-62 32-62s32 22 32 62" fill="rgba(243,213,138,.12)"/>
    <circle cx="210" cy="258" r="12" fill="rgba(243,213,138,.28)"/><path d="M188 322c0-26 9-40 22-40s22 14 22 40" fill="rgba(243,213,138,.2)"/>
    <path d="M176 290q17 12 34 4M244 290q-17 12-34 4" stroke-width="3" opacity=".8"/>
  </g>
  <path d="M168 352q21-12 42 0q21-12 42 0M210 352v-9" stroke="url(#ilG)" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/>
  <g fill="#F6DC9C"><path class="tw" d="M48 96l3 9 9 3-9 3-3 9-3-9-9-3 9-3z"/><path class="tw t2" d="M372 120l2.500 7 7 2.500-7 2.500-2.500 7-2.500-7-7-2.500 7-2.500z"/><path class="tw t3" d="M388 250l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/><path class="tw t2" d="M30 262l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/><path class="tw t3" d="M330 40l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/></g>
</svg>`;

/* ================= LOGIN ================= */
function vLogin() {
  const adm = S.loginMode === 'admin';
  const [n1, ...n2] = C.NOMBRE.split(' ');
  return {
    html: `<div class="auth">
    <aside class="auth-art"><div class="art-stars"></div>
      <div class="art-inner"><div class="art-logo-w"><div class="art-glow"></div><img class="art-logo" src="img/logo-claro.png" alt="Tabernáculos Life Groups (Grupos de Vida)"></div>
        <h1>${esc(n1)}<span>${esc(n2.join(' '))}</span></h1>
        <p class="lema">${esc(C.LEMA)}</p>
        <blockquote class="art-verse">Pero yo y mi casa serviremos al Señor.<cite>Josué 24:15</cite></blockquote>
      </div></aside>
    <main class="auth-main"><div class="auth-blob b1"></div><div class="auth-blob b2"></div><div class="auth-card">
      <div class="auth-mobile-brand"><img src="img/logo.png" alt="Tabernáculos Life Groups (Grupos de Vida)"></div>
      <div class="auth-top"><div class="auth-ic">${tent('')}</div><div class="seg"><button data-mode="user" class="${adm ? '' : 'on'}">Avivador</button><button data-mode="admin" class="${adm ? 'on' : ''}">Administrador</button></div></div>
      <h2>${adm ? 'Panel administrativo' : 'Bienvenido a casa'}</h2>
      <p class="muted">${adm ? 'Ingresa con tu cuenta de administrador.' : 'Ingresa para vivir el tabernáculo de esta semana con tu familia.'}</p>
      <form id="f-login" class="form">
        <label class="field"><span>${adm ? 'Usuario (correo electrónico)' : 'Correo electrónico'}</span><div class="input-ic">${icon('mail')}<input type="email" name="email" required autocomplete="email" placeholder="tucorreo@ejemplo.com"></div></label>
        <label class="field"><span>Contraseña</span><div class="input-ic">${icon('lock')}<input type="password" name="password" required autocomplete="current-password" placeholder="Tu contraseña"><button type="button" class="eye" aria-label="Mostrar contraseña">${icon('eye')}</button></div></label>
        <div class="row-between"><span></span><a href="#/recuperar" class="link">¿Olvidaste tu contraseña?</a></div>
        <button class="btn primary lg block" type="submit">Iniciar sesión ${icon('arrow')}</button>
      </form>
      ${adm ? '' : `<div class="auth-alt"><span>¿Tu familia aún no hace parte?</span><a href="#/registro" class="btn gold lg block">Inscríbete aquí</a></div>`}
      <a href="#/soporte-publico" class="support-link">${icon('help')} Soporte técnico</a>
      ${DEMO ? `<div class="demo-box"><b>Modo demostración</b>Los datos son de ejemplo y se guardan solo en este navegador.
        <div class="row"><button class="btn sm ghost" data-demo="familia@demo.com">Entrar como familia</button><button class="btn sm ghost" data-demo="admin1@demo.com">Entrar como administrador</button><button class="btn sm ghost" id="demo-reset">Reiniciar</button></div></div>` : ''}
    </div></main></div>`,
    mount(el) {
      $$('.seg button', el).forEach(b => b.onclick = () => { S.loginMode = b.dataset.mode; route(); });
      $('.eye', el).onclick = () => { const i = $('input[name=password]', el); i.type = i.type === 'password' ? 'text' : 'password'; };
      const enter = async (email, password) => {
        const u = await API.signIn(email, password);
        await setUser(u);
        if (!S.profile) { await API.signOut(); S.user = null; throw new Error('Tu cuenta no tiene un perfil. Escribe a soporte técnico.'); }
        if (adm && S.profile.role !== 'admin') { await API.signOut(); S.user = null; S.profile = null; throw new Error('Esta cuenta no es de administrador.'); }
        go(S.profile.role === 'admin' ? '#/admin' : '#/inicio');
      };
      $('#f-login', el).onsubmit = e => { e.preventDefault(); const f = new FormData(e.target); busy($('button[type=submit]', e.target), () => enter(f.get('email').trim(), f.get('password'))); };
      $$('[data-demo]', el).forEach(b => b.onclick = () => { S.loginMode = b.dataset.demo.startsWith('admin') ? 'admin' : 'user'; busy(b, async () => { const u = await API.signIn(b.dataset.demo, DEMO_PASS); await setUser(u); go(S.profile.role === 'admin' ? '#/admin' : '#/inicio'); }); });
      const r = $('#demo-reset', el); if (r) r.onclick = demoReset;
    }
  };
}

const pcHead = () => `<header class="pc-head"><a class="brand" href="#/login">${logo(38)}<span>${esc(C.NOMBRE)}</span></a><a href="#/login" class="link">Volver a iniciar sesión</a></header>`;

/* ================= INSCRIPCIÓN ================= */
function vRegistro() {
  const fotos = {};
  return {
    html: `<div class="pc">${pcHead()}<div class="pc-card" id="reg">
      <div class="stepper"><div class="st on" data-st="1"><b>1</b><span>Avivador</span></div><i></i><div class="st" data-st="2"><b>2</b><span>Familia</span></div><i></i><div class="st" data-st="3"><b>3</b><span>Cuenta</span></div></div>
      <form id="f-reg" novalidate>
        <section class="step" data-step="1">
          <h2 class="display">Información del avivador</h2><p class="muted">Datos de la persona responsable del tabernáculo en casa.</p>
          <div class="grid g2">
            <div class="span2">${photoPicker('foto', 'Fotografía del avivador', 'Toca para elegir una foto clara de tu rostro', null)}</div>
            <label class="field span2"><span>Nombre completo <em>*</em></span><input type="text" name="nombre" required placeholder="Nombre y apellidos"></label>
            <label class="field"><span>Número celular (con WhatsApp) <em>*</em></span><input type="tel" name="celular" required pattern="[0-9+ ]{7,15}" placeholder="300 123 4567"></label>
            <label class="field"><span>Correo electrónico <em>*</em></span><input type="email" name="email" required placeholder="Con este correo ingresarás"></label>
            <label class="field"><span>Barrio donde vives <em>*</em></span><input type="text" name="barrio" required></label>
            <label class="field"><span>Dirección <em>*</em></span><input type="text" name="direccion" required></label>
            <div class="field span2"><span>Tipo de tabernáculo que realizarás <em>*</em></span>${modeloPick('')}</div>
            ${pickerHTML()}
          </div>
        </section>
        <section class="step hidden" data-step="2">
          <h2 class="display">Integrantes de la familia</h2><p class="muted">Agrega a cada persona que participará en el tabernáculo.</p>
          <div id="ints">${intRow()}</div>
          <button type="button" class="btn soft" id="add-int">${icon('plus')} Agregar integrante</button>
          <div style="margin-top:22px">${photoPicker('foto_familiar', 'Fotografía familiar', 'Una foto donde aparezca la familia reunida', null, true)}</div>
        </section>
        <section class="step hidden" data-step="3">
          <h2 class="display">Crea tu acceso</h2><p class="muted">Con tu correo y esta contraseña entrarás cada semana.</p>
          <div class="grid g2">
            <label class="field"><span>Contraseña <em>*</em></span><input type="password" name="password" required minlength="8" autocomplete="new-password"><small>Mínimo 8 caracteres.</small></label>
            <label class="field"><span>Repite la contraseña <em>*</em></span><input type="password" name="password2" required minlength="8" autocomplete="new-password"></label>
          </div>
          <div class="note gold" style="margin:20px 0">${icon('shield')}<span>Tus datos, las peticiones de oración y las fotografías solo los verán los administradores del ministerio (Ley 1581 de 2012).</span></div>
          <label class="check"><input type="checkbox" name="acepta" required><span>Autorizo al ministerio el tratamiento de mis datos personales y el uso de las fotografías que envíe, únicamente para el acompañamiento de los tabernáculos familiares. Si registro menores de edad, declaro ser su padre, madre o representante y autorizo en su nombre.</span></label>
        </section>
        <div class="step-nav"><button type="button" class="btn ghost" id="prev" style="visibility:hidden">${icon('back')} Atrás</button><span class="row"><button type="button" class="btn primary" id="next">Continuar ${icon('arrow')}</button><button type="submit" class="btn gold hidden" id="send">Enviar inscripción</button></span></div>
      </form></div></div>`,
    mount(el) {
      let step = 1;
      const form = $('#f-reg', el);
      bindPhotoPickers(el, fotos); bindInts(el);
      const picker = bindPicker(el, null, () => normDir($('[name=direccion]', el).value, $('[name=barrio]', el).value));
      const show = n => {
        step = n;
        $$('.step', el).forEach(s => s.classList.toggle('hidden', +s.dataset.step !== n));
        $$('.st', el).forEach(s => { s.classList.toggle('on', +s.dataset.st === n); s.classList.toggle('done', +s.dataset.st < n); });
        $('#prev', el).style.visibility = n > 1 ? 'visible' : 'hidden';
        $('#next', el).classList.toggle('hidden', n === 3);
        $('#send', el).classList.toggle('hidden', n !== 3);
        if (n === 1 && picker.map) setTimeout(() => picker.map.invalidateSize(), 50);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      };
      const valid = n => $$('input,select', $(`.step[data-step="${n}"]`, el)).filter(i => i.type !== 'file').every(i => i.reportValidity());
      $('#next', el).onclick = () => { if (valid(step)) show(step + 1); };
      $('#prev', el).onclick = () => show(step - 1);
      form.onsubmit = e => {
        e.preventDefault();
        if (step < 3) { if (valid(step)) show(step + 1); return; }
        if (!valid(3)) return;
        const f = new FormData(form);
        if (f.get('password') !== f.get('password2')) return toast('Las contraseñas no coinciden.', 'error');
        busy($('#send', el), async () => {
          const meta = { nombre: f.get('nombre').trim(), celular: f.get('celular').trim(), barrio: f.get('barrio').trim(), direccion: f.get('direccion').trim(), modelo: f.get('modelo'), acepta_datos: true, integrantes: readInts(el).map(({ id, ...r }) => r), ...(picker.get() || {}) };
          const r = await API.signUp(f.get('email').trim().toLowerCase(), f.get('password'), meta);
          if (r.session) {
            await setUser({ id: r.id, email: r.email });
            const patch = {};
            try {
              if (fotos.foto) patch.foto = await uploadPhoto(fotos.foto, 'avivador');
              if (fotos.foto_familiar) patch.foto_familiar = await uploadPhoto(fotos.foto_familiar, 'familia');
              if (Object.keys(patch).length) { await API.update('profiles', { id: r.id }, patch); Object.assign(S.profile || {}, patch); }
            } catch (err) { console.warn(err); toast('La inscripción quedó guardada, pero una foto no se pudo subir. Podrás agregarla en "Actualizar datos".', 'error'); }
          }
          $('#reg', el).innerHTML = `<div class="success"><div class="il-box">${tent('')}</div><h1 class="display" style="margin-top:18px">¡Inscripción enviada!</h1>
            <p>${r.session ? 'Recibimos los datos de tu familia. Un administrador revisará y aprobará tu inscripción; apenas quede aprobada podrás comenzar tu primer tabernáculo.' : 'Te enviamos un correo para confirmar tu cuenta. Ábrelo, confirma y luego inicia sesión. Después un administrador aprobará tu inscripción.'}</p>
            <a class="btn primary lg" href="${r.session ? '#/inicio' : '#/login'}">${r.session ? 'Entrar a mi cuenta' : 'Ir a iniciar sesión'}</a></div>`;
        });
      };
    }
  };
}

/* ================= CONTRASEÑA Y SOPORTE PÚBLICO ================= */
function vRecuperar() {
  return {
    html: `<div class="pc">${pcHead()}<div class="pc-card narrow" id="rec"><h1 class="display">Recuperar contraseña</h1><p class="muted" style="margin-bottom:22px">Escribe tu correo y te enviaremos un enlace para crear una contraseña nueva.</p>
      <form class="form" id="f-rec"><label class="field"><span>Correo electrónico</span><input type="email" name="email" required></label><button class="btn primary lg block">Enviar enlace</button></form></div></div>`,
    mount(el) {
      $('#f-rec', el).onsubmit = e => { e.preventDefault(); busy($('button', e.target), async () => {
        await API.resetPassword(new FormData(e.target).get('email').trim());
        $('#rec', el).innerHTML = `<div class="success"><div class="seal">${icon('mail')}</div><h1 class="display">Revisa tu correo</h1><p>${DEMO ? 'En el modo demostración no se envían correos. Con la plataforma activada, aquí llega el enlace para cambiar la contraseña.' : 'Si el correo está registrado, en unos minutos recibirás un enlace para crear tu nueva contraseña. Mira también la carpeta de spam.'}</p><a class="btn primary" href="#/login">Volver</a></div>`;
      }); };
    }
  };
}
function vNuevaClave() {
  return {
    html: `<div class="pc"><div class="pc-head"><span class="brand">${logo(38)}<span>${esc(C.NOMBRE)}</span></span></div><div class="pc-card narrow"><h1 class="display">Crea tu nueva contraseña</h1><p class="muted" style="margin-bottom:22px">Elige una contraseña que recuerdes con facilidad.</p>
      <form class="form" id="f-nc"><label class="field"><span>Nueva contraseña</span><input type="password" name="p1" required minlength="8"></label><label class="field"><span>Repítela</span><input type="password" name="p2" required minlength="8"></label><button class="btn primary lg block">Guardar contraseña</button></form></div></div>`,
    mount(el) {
      $('#f-nc', el).onsubmit = e => { e.preventDefault(); const f = new FormData(e.target);
        if (f.get('p1') !== f.get('p2')) return toast('Las contraseñas no coinciden.', 'error');
        busy($('button', e.target), async () => {
          await API.updatePassword(f.get('p1')); S.recovery = false;
          const u = await API.getSession(); if (u) await setUser(u);
          toast('Contraseña actualizada.'); go(S.profile ? (S.profile.role === 'admin' ? '#/admin' : '#/inicio') : '#/login');
        }); };
    }
  };
}
const contactoDirecto = () => (C.WHATSAPP_SOPORTE || C.CORREO_SOPORTE) ? `<div class="row" style="margin-top:18px">${C.WHATSAPP_SOPORTE ? `<a class="btn wa" target="_blank" rel="noopener" href="${waLink(C.WHATSAPP_SOPORTE, 'Hola, necesito ayuda con la plataforma de Tabernáculos Familiares.')}">${icon('wa')} Escribir por WhatsApp</a>` : ''}${C.CORREO_SOPORTE ? `<a class="btn ghost" href="mailto:${esc(C.CORREO_SOPORTE)}">${icon('mail')} ${esc(C.CORREO_SOPORTE)}</a>` : ''}</div>` : '';
function vSoportePublico() {
  return {
    html: `<div class="pc">${pcHead()}<div class="pc-card narrow" id="sp"><h1 class="display">Soporte técnico</h1><p class="muted" style="margin-bottom:22px">Cuéntanos qué sucede y un administrador te contactará.</p>
      <form class="form" id="f-sp"><label class="field"><span>Tu nombre</span><input type="text" name="nombre" required></label><label class="field"><span>Celular o correo para responderte</span><input type="text" name="contacto" required></label><label class="field"><span>¿En qué te ayudamos?</span><textarea name="mensaje" required rows="4"></textarea></label><button class="btn primary lg block">Enviar solicitud</button></form>${contactoDirecto()}</div></div>`,
    mount(el) {
      $('#f-sp', el).onsubmit = e => { e.preventDefault(); const f = new FormData(e.target); busy($('button', e.target), async () => {
        const row = { nombre: f.get('nombre').trim(), contacto: f.get('contacto').trim(), mensaje: f.get('mensaje').trim() };
        await API.add('soporte', row);
        $('#sp', el).innerHTML = `<div class="success"><div class="seal">${icon('check')}</div><h1 class="display">Solicitud enviada</h1><p>Gracias por escribirnos. Te responderemos lo antes posible.</p><a class="btn primary" href="#/login">Volver</a></div>`;
      }); };
    }
  };
}

/* ================= DATOS DEL AVIVADOR ================= */
const ACTS = [
  ['oracion', 'Oración', 'sparkle'], ['adoracion', 'Adoración', 'music'], ['palabra', 'Palabra', 'bookopen'], ['reflexion', 'Reflexión', 'chat'],
  ['ministracion', 'Ministración', 'flame'], ['mensaje', 'Mensaje de Dios para ti', 'heart'], ['versiculo', 'Texto a memorizar', 'bookmark']
];
async function userData() {
  const [ints, tabs, infs, acts] = await Promise.all([
    API.select('integrantes', { familia_id: S.user.id }, { order: 'created_at' }),
    API.select('tabernaculos', {}, { order: 'numero' }),
    API.select('informes', { familia_id: S.user.id }),
    API.select('actividades', {}, { order: 'fecha' })
  ]);
  const today = todayStr();
  const inf = {}; for (const i of infs) inf[i.tabernaculo_id] = i;
  const P = progreso(tabs, inf, S.profile.created_at, today);
  const open = P.semanas.map(s => s.t), abre = Object.fromEntries(P.semanas.map(s => [s.t.id, s.abre]));
  return { ints, open, abre, siguiente: P.siguiente, total: tabs.length, current: open.at(-1) || null, inf, acts: acts.filter(a => !a.fecha || a.fecha >= today), hechos: open.filter(t => inf[t.id]).length };
}
const actividadHTML = t => t.tiene_actividad ? `<div class="card act-semana"><div class="card-h"><h2 class="display">${icon('sparkle')} Actividad de esta semana</h2></div>
  ${t.actividad ? `<div class="txt">${nl2br(t.actividad)}</div>` : ''}
  ${t.actividad_archivo ? `<div class="row" style="margin-top:12px"><a class="btn ghost sm" target="_blank" rel="noopener" href="${esc(API.publicUrl('manual', t.actividad_archivo))}">${icon('download')} Ver o descargar la actividad</a></div>` : ''}
  <p class="muted small" style="margin-top:12px">Cuando la hagan, tómenle una foto y agréguenla en el informe de abajo.</p></div>` : '';
const noAprobado = () => S.profile.estado === 'aprobado' ? '' : `<div class="card"><div class="empty"><div class="il-box">${tent('')}</div>
  <h3>${S.profile.estado === 'rechazado' ? 'Tu inscripción no fue aprobada' : 'Tu inscripción está en revisión'}</h3>
  <p>${S.profile.estado === 'rechazado' ? 'Escríbenos por soporte técnico para revisar tu caso.' : 'Un administrador la aprobará pronto. Mientras tanto puedes completar tus datos y leer el manual del mentor-avivador.'}</p>
  <div class="row" style="justify-content:center;margin-top:18px"><a class="btn primary" href="#/datos">Actualizar datos</a><a class="btn ghost" href="#/manual">Ver manual</a></div></div></div>`;

/* ================= INICIO ================= */
async function uInicio() {
  const p = S.profile, hello = `<span class="eyebrow">${fmtDate(todayStr())}</span>`;
  if (p.estado !== 'aprobado') return { html: `<div class="page-head"><div>${hello}<h1>Hola, ${esc(firstName(p.nombre))}</h1></div></div>${noAprobado()}` };
  const D = await userData(), t = D.current, done = t && D.inf[t.id];
  const pend = D.open.filter(x => !D.inf[x.id] && x !== t);
  const pct = D.open.length ? Math.round(D.hechos / D.open.length * 100) : 0;
  const sig = D.siguiente?.abre || null;
  return {
    html: `<div class="hero">${tent('hero-tent')}<div class="hero-flex"><div>
      ${hello}<h1>Hola, ${esc(firstName(p.nombre))}</h1>
      ${!t ? `<p>${sig ? `Tu primer tabernáculo se habilita el <b>${fmtDate(sig)}</b>. Los encuentros se activan cada sábado.` : 'Muy pronto se habilitará el primer tabernáculo. Los encuentros se activan cada sábado.'}</p>`
        : done ? `<p>¡Completaste el <b>Tabernáculo ${t.numero}</b>! ${sig ? `El siguiente se activa el ${fmtDate(sig)}. Nos vemos la próxima semana.` : 'Pronto se cargará el material de la siguiente semana.'}</p><div class="row"><a class="btn ghost" href="#/tabernaculo/${t.id}">Ver lo que enviamos</a></div>`
        : `<p>Ya está disponible el <b>Tabernáculo ${t.numero}: ${esc(t.titulo || '')}</b>. Reúne a tu familia y vivan juntos este tiempo.</p><div class="row"><a class="btn gold lg" href="#/tabernaculo/${t.id}">Comenzar el tabernáculo ${icon('arrow')}</a></div>`}
      </div><div class="ring donut" style="--p:${pct}"><div><b>${pct}%</b><span>Avance</span></div></div></div></div>
    ${D.open.length ? `<div class="card" style="margin-bottom:20px"><div class="card-h"><h2 class="display">El camino de nuestra familia</h2><span class="muted small">${D.hechos} de ${D.open.length} completados</span></div>
      <div class="path">${D.open.map((x, i) => { const ok = !!D.inf[x.id]; return `${i ? `<s class="${ok ? 'ok' : ''}"></s>` : ''}<a href="#/tabernaculo/${x.id}" class="${ok ? 'ok' : x === t ? 'now' : 'miss'}" title="${esc(x.titulo || '')}"><i>${ok ? icon('check') : x.numero}</i>${ok ? 'Hecho' : x === t ? 'Esta semana' : 'Pendiente'}</a>`; }).join('')}${sig ? `<s></s><a class="next"><i>${icon('flame')}</i>${fmtDate(sig).slice(0, -5)}</a>` : ''}</div></div>` : ''}
    ${pend.length ? `<div class="note warn" style="margin-bottom:20px">${icon('alert')}<span>Tienes ${pend.length === 1 ? 'un tabernáculo anterior' : pend.length + ' tabernáculos anteriores'} sin enviar. Puedes ponerte al día desde <a class="link" href="#/historial">el historial</a>.</span></div>` : ''}
    <div class="kpis" style="grid-template-columns:repeat(3,minmax(0,1fr))">
      <div class="kpi t2"><div class="k-ic">${icon('check')}</div><div class="k-n">${D.hechos}</div><div class="k-l">Tabernáculos completados</div><div class="k-s">de ${D.open.length} habilitados</div></div>
      <div class="kpi t1"><div class="k-ic">${icon('chart')}</div><div class="k-n">${pct}%</div><div class="k-l">Avance de la familia</div><div class="k-s"><div class="pbar" style="margin-top:8px"><i style="width:${pct}%"></i></div></div></div>
      <div class="kpi t3"><div class="k-ic">${icon('users')}</div><div class="k-n">${D.ints.length + 1}</div><div class="k-l">Integrantes</div><div class="k-s">${esc(codigo(p))} · ${esc(p.barrio || '')}</div></div>
    </div>
    <div class="cols">
      <div class="card"><div class="card-h"><h2 class="display">Texto de la semana</h2>${t ? `<a class="link" href="#/tabernaculo/${t.id}">Ir al tabernáculo</a>` : ''}</div>${t && t.versiculo ? verseCard(t) : `<div class="empty"><p>Aquí verás el texto para memorizar.</p></div>`}</div>
      <div class="card"><div class="card-h"><h2 class="display">Próximas actividades</h2></div>
        ${D.acts.length ? `<div class="list">${D.acts.slice(0, 5).map(a => `<div class="li"><div class="wk-n" style="width:50px;height:50px;border-radius:14px;display:grid;place-items:center;background:var(--gold-soft);color:#94681f;text-align:center;line-height:1.05;flex:none"><div><b style="font-family:var(--serif);font-size:18px;display:block">${a.fecha ? _d(a.fecha).getUTCDate() : '·'}</b><span style="font-size:10.5px;font-weight:700;text-transform:uppercase">${a.fecha ? MES[_d(a.fecha).getUTCMonth()] : ''}</span></div></div><div class="li-m"><b>${esc(a.titulo)}</b><span>${esc(a.lugar || '')}</span>${a.descripcion ? `<span style="display:block">${esc(a.descripcion)}</span>` : ''}</div></div>`).join('')}</div>` : `<div class="empty"><p>Por ahora no hay actividades programadas.</p></div>`}
      </div>
    </div>`
  };
}

/* ================= MI TABERNÁCULO ================= */
function informeHTML(inf, extra = '') {
  if (inf.migrado) return `<div class="note">${icon('check')}<span>Esta semana la registró la administración al pasar el avance que la familia ya llevaba antes de la plataforma (${fmtDate(dayOf(inf.enviado_at))}). No tiene informe ni fotos.</span></div>${extra}`;
  return `<div class="grid g2"><div class="sec"><h4>Asistentes</h4><p>${esc(inf.asistentes)}</p></div><div class="sec"><h4>Fecha y hora de envío</h4><p>${fmtDateTime(inf.enviado_at)}</p></div></div>
    <div class="sec"><h4>Peticiones de oración</h4><p>${nl2br(inf.peticiones || '—')}</p></div>
    <div class="sec"><h4>Observaciones</h4><p>${nl2br(inf.observaciones || 'Sin observaciones.')}</p></div>
    <div class="sec"><h4>Fotografías de la reunión</h4><div class="gallery">${(inf.fotos || []).map(f => `<a href="#" data-zoom><img data-path="${esc(f)}" alt="Foto de la reunión"></a>`).join('')}</div></div>${extra}`;
}
function materialHTML(t) {
  const sec = ([k, l, ic], i) => {
    const body = k === 'versiculo' ? (t.versiculo ? verseCard(t) : '') : (t[k] ? `<p>${nl2br(t[k])}</p>` : '');
    if (!body) return '';
    return `<section class="pb-m"><div class="pb-h"><span class="pb-ic">${icon(ic)}</span><h2><small>Momento ${i + 1}</small>${l}</h2></div>${momGaleria(t, k, false)}${body}</section>`;
  };
  return `<div class="p-book"><div class="pb-cover">${logo(64)}<span class="pb-k">Tabernáculo ${t.numero}</span><h1>${esc(t.titulo || '')}</h1>${t.referencia ? `<p>${esc(t.referencia)}</p>` : ''}<i class="pb-line"></i></div>
    ${ACTS.map(sec).join('')}
    ${t.tiene_actividad && t.actividad ? `<section class="pb-m"><div class="pb-h"><span class="pb-ic">${icon('sparkle')}</span><h2><small>Para esta semana</small>Actividad</h2></div><p>${nl2br(t.actividad)}</p></section>` : ''}
    <p class="pb-foot">${esc(C.NOMBRE)} · ${esc(C.LEMA || '')}</p></div>`;
}
async function uTab(id) {
  if (S.profile.estado !== 'aprobado') return { html: `<div class="page-head"><div><h1>Mi tabernáculo</h1></div></div>${noAprobado()}` };
  const D = await userData();
  const t = id ? D.open.find(x => x.id === id) : D.current;
  if (!t) return { html: `<div class="page-head"><div><h1>Mi tabernáculo</h1></div></div><div class="card"><div class="empty"><div class="em-ic">${icon('calendar')}</div><h3>Aún no hay un tabernáculo habilitado</h3><p>${D.siguiente ? `Tu tabernáculo ${D.siguiente.t.numero} se habilita el ${fmtDate(D.siguiente.abre)}.` : 'Los tabernáculos se activan cada sábado. Vuelve pronto.'}</p></div></div>` };
  const inf = D.inf[t.id], ck = `tf_chk_${S.user.id}_${t.id}`;
  let checks; try { checks = new Set(JSON.parse(localStorage.getItem(ck) || '[]')); } catch { checks = new Set(); }
  if (inf) ACTS.forEach(a => checks.add(a[0]));
  const fotos = [], adm = S.profile.role === 'admin';
  const actHTML = ([k, titulo, ic], i) => `<article class="act ${checks.has(k) ? 'done' : ''}" data-k="${k}"><div class="act-n">${icon(ic)}</div><div class="act-c">
      <div class="act-t"><h3><small>Momento ${i + 1}</small>${titulo}</h3><span class="row" style="gap:8px">${adm ? `<button type="button" class="btn ghost sm" data-edit="${k}">${icon('edit')} Editar texto</button>` : ''}${inf ? '' : `<button type="button" class="mark">${icon('check')}<span>${checks.has(k) ? 'Realizado' : 'Marcar como realizado'}</span></button>`}</span></div>
      ${momGaleria(t, k)}
      ${k === 'versiculo' ? `${t.versiculo ? verseCard(t) : `<div class="txt">${adm ? 'Falta escribir el texto a memorizar. Usa «Editar texto».' : 'El texto a memorizar estará disponible pronto.'}</div>`}<div class="row" style="margin-top:14px"><button type="button" class="btn ghost sm" id="print-verse">${icon('print')} Imprimir o guardar en PDF</button></div>` : t[k] ? `<div class="txt">${nl2br(t[k])}</div>` : `<div class="txt">El contenido de este momento estará disponible pronto.</div>`}
      ${adm ? `<form class="mom-edit form hidden" data-k="${k}">${k === 'versiculo'
        ? `<label class="field"><span>Versículo (sin comillas)</span><textarea name="versiculo" rows="3">${esc(t.versiculo || '')}</textarea></label><label class="field"><span>Referencia bíblica</span><input type="text" name="referencia" placeholder="Ej: Josué 24:15" value="${esc(t.referencia || '')}"></label>`
        : `<label class="field"><span>Texto de ${esc(titulo)}</span><textarea name="${k}" rows="6">${esc(t[k] || '')}</textarea></label>`}
        <div class="row" style="justify-content:flex-end;gap:8px"><button type="button" class="btn ghost sm" data-cancel>Cancelar</button><button class="btn primary sm">Guardar texto</button></div></form>` : ''}
    </div></article>`;
  const personas = [S.profile.nombre, ...D.ints.map(i => i.nombre)];
  return {
    html: `<a class="back" href="#/historial">${icon('back')} Historial</a>
    <div class="page-head tab-hero"><div><span class="eyebrow">Tabernáculo ${t.numero} · abierto desde el ${fmtDate(D.abre[t.id])}</span><h1>${esc(t.titulo || 'Tabernáculo ' + t.numero)}</h1></div><span class="row" style="gap:8px">${adm ? `<a class="btn ghost" href="#/contenido/${t.id}">${icon('edit')} Editar semana completa</a>` : ''}<button type="button" class="btn ghost" id="print-mat">${icon('download')} Descargar el material (PDF)</button></span></div>
    ${inf ? `<div class="done-banner"><div class="seal-s">${icon('check')}</div><div><b>Tabernáculo ${t.numero} completado</b><span>Enviado el ${fmtDateTime(inf.enviado_at)} · ${inf.estado === 'aprobado' ? 'Revisado por el equipo' : 'En revisión del equipo'}</span></div></div>`
      : `<div class="progress-sticky"><b id="pg-t"></b><div class="pbar"><i id="pg-b"></i></div></div>`}
    <div class="acts">${ACTS.map(actHTML).join('')}</div>
    ${actividadHTML(t)}
    <div class="card" style="margin-top:26px"><div class="card-h"><h2 class="display">Informe de la reunión</h2></div>
    ${inf ? informeHTML(inf) : `<form id="f-inf" class="form">
      <div class="field"><span>¿Quiénes asistieron? <em>*</em></span><div class="chips-pick">${personas.map(n => `<label><input type="checkbox" name="as" value="${esc(n)}">${esc(n)}</label>`).join('')}</div></div>
      <label class="field"><span>Otros asistentes o invitados</span><input type="text" name="otros" placeholder="Nombres separados por coma (opcional)"></label>
      <label class="field"><span>Peticiones de oración</span><textarea name="peticiones" rows="3" placeholder="¿Por qué quieren que oremos esta semana? (opcional)"></textarea></label>
      <label class="field"><span>Observaciones</span><textarea name="observaciones" rows="2" placeholder="Si hay algo que quieras contarnos (opcional)"></textarea></label>
      <div class="field"><span>Fotografías de la reunión${t.tiene_actividad ? ' y de la actividad' : ''} <em>*</em></span><div class="thumbs" id="thumbs"><label class="thumb-add">${icon('camera')}<span>Tomar foto</span><input type="file" accept="image/*" capture="environment"></label><label class="thumb-add">${icon('upload')}<span>Subir de la galería</span><input type="file" accept="image/*" multiple></label></div><small>Mínimo 1, máximo 5 fotografías. Puedes tomarlas en el momento o elegirlas de la galería.</small></div>
      <div class="req-list" id="reqs"></div>
      <button class="btn gold lg block" id="send" disabled>Enviar tabernáculo</button>
    </form>`}</div>`,
    mount(el) {
      const pv = $('#print-verse', el); if (pv) pv.onclick = () => printHTML(`<div class="print-verse">${verseCard(t)}</div>`);
      $('#print-mat', el).onclick = () => printHTML(materialHTML(t));
      if (adm) $$('[data-edit]', el).forEach(b => {
        const f = $(`.mom-edit[data-k="${b.dataset.edit}"]`, el);
        b.onclick = () => { f.classList.toggle('hidden'); if (!f.classList.contains('hidden')) $('textarea', f).focus(); };
        $('[data-cancel]', f).onclick = () => { f.reset(); f.classList.add('hidden'); };
        f.onsubmit = e => { e.preventDefault(); busy($('button.primary', f), async () => {
          const row = {}; new FormData(f).forEach((v, n) => { row[n] = String(v).trim() || null; });
          await API.update('tabernaculos', { id: t.id }, row);
          if (typeof invalidate === 'function') invalidate();
          if (typeof audit === 'function') await audit('Editó material', `Semana ${t.numero} · ${ACTS.find(a => a[0] === b.dataset.edit)[1]}`);
          toast('Texto guardado.'); route();
        }); };
      });
      if (inf) return;
      const form = $('#f-inf', el);
      const state = () => {
        const f = new FormData(form);
        return { acts: checks.size >= ACTS.length, as: f.getAll('as').length > 0 || f.get('otros').trim() !== '', fotos: fotos.length > 0 };
      };
      const refresh = () => {
        $('#pg-t', el).textContent = `${checks.size} de ${ACTS.length} momentos`;
        $('#pg-b', el).style.width = (checks.size / ACTS.length * 100) + '%';
        const s = state(), r = (ok, txt) => `<span class="${ok ? 'ok' : ''}">${icon(ok ? 'check' : 'minus')}${txt}</span>`;
        $('#reqs', el).innerHTML = r(s.acts, 'Los 7 momentos marcados como realizados') + r(s.as, 'Asistentes registrados') + r(s.fotos, 'Al menos una fotografía');
        $('#send', el).disabled = !(s.acts && s.as && s.fotos);
      };
      $$('.act .mark', el).forEach(b => b.onclick = () => {
        const a = b.closest('.act'), k = a.dataset.k;
        checks.has(k) ? checks.delete(k) : checks.add(k);
        a.classList.toggle('done', checks.has(k)); $('span', b).textContent = checks.has(k) ? 'Realizado' : 'Marcar como realizado';
        localStorage.setItem(ck, JSON.stringify([...checks])); refresh();
      });
      const thumbs = $('#thumbs', el);
      const drawThumbs = () => { $$('.thumb', thumbs).forEach(x => x.remove()); fotos.forEach((f, i) => $('.thumb-add', thumbs).insertAdjacentHTML('beforebegin', `<div class="thumb"><img src="${URL.createObjectURL(f)}" alt=""><button type="button" data-i="${i}" aria-label="Quitar foto">${icon('x')}</button></div>`)); $$('.thumb-add', thumbs).forEach(a => a.classList.toggle('hidden', fotos.length >= 5)); refresh(); };
      $$('input[type=file]', thumbs).forEach(inp => inp.onchange = e => { for (const f of e.target.files) if (fotos.length < 5 && (!f.type || f.type.startsWith('image/'))) fotos.push(f); e.target.value = ''; drawThumbs(); });
      thumbs.addEventListener('click', e => { const b = e.target.closest('.thumb button'); if (b) { fotos.splice(+b.dataset.i, 1); drawThumbs(); } });
      form.addEventListener('input', refresh);
      form.onsubmit = e => {
        e.preventDefault();
        busy($('#send', el), async () => {
          const f = new FormData(form);
          const asis = [...f.getAll('as'), ...f.get('otros').split(',').map(s => s.trim()).filter(Boolean)];
          const paths = []; for (const ph of fotos) paths.push(await uploadPhoto(ph, 'reunion'));
          await API.insert('informes', { familia_id: S.user.id, tabernaculo_id: t.id, asistentes: asis.join(', '), peticiones: f.get('peticiones').trim(), observaciones: f.get('observaciones').trim(), fotos: paths });
          invalidate();
          const conf = Array.from({ length: 36 }, (_, i) => `<i style="left:${Math.random() * 100}%;background:${['#c8963e', '#e6c27a', '#8f1f3f', '#2f8a5b', '#c0443b'][i % 5]};animation-duration:${2 + Math.random() * 2.5}s;animation-delay:${Math.random() * .8}s"></i>`).join('');
          modal(`<div class="confetti">${conf}</div><div class="seal">${icon('check')}</div><span class="eyebrow">Tabernáculo ${t.numero}</span>
            <h2 class="display">¡TABERNÁCULO COMPLETADO!</h2>
            <p><strong>¡Felicitaciones por este tiempo en familia!</strong> Has completado satisfactoriamente tu Tabernáculo.</p>
            <p><strong>¡Nos vemos la próxima semana!</strong> Recuerda que el siguiente tabernáculo se activará el próximo sábado para que puedas continuar realizando tu encuentro familiar.</p>
            <div class="modal-actions" style="justify-content:center"><button class="btn primary lg" data-close>Volver al inicio</button></div>`, { cls: 'celebrate', onClose: () => go('#/inicio') });
        });
      };
      refresh();
    }
  };
}

/* ================= HISTORIAL ================= */
async function uHistorial() {
  if (S.profile.estado !== 'aprobado') return { html: `<div class="page-head"><div><h1>Historial</h1></div></div>${noAprobado()}` };
  const D = await userData();
  return {
    html: `<div class="page-head"><div><span class="eyebrow">${D.hechos} de ${D.open.length} completados</span><h1>Historial</h1><p>Tus reuniones y tabernáculos anteriores.</p></div></div>
    ${D.open.length ? `<div class="tabcards">${D.open.slice().reverse().map(t => { const i = D.inf[t.id]; return `<a class="tabcard" href="#/tabernaculo/${t.id}"><div class="row-between"><span class="tc-n">${pad(t.numero, 2)}</span>${i ? badge(i.estado === 'aprobado' ? 'aldia' : 'revision') : badge(t === D.current ? 'encurso' : 'pendiente')}</div><h3>${esc(t.titulo || 'Tabernáculo ' + t.numero)}</h3><p class="muted small">${esc(t.referencia || '')}</p><div class="row-between"><span class="muted small">${i ? 'Enviado el ' + fmtDate(dayOf(i.enviado_at)) : 'Abierto el ' + fmtDate(D.abre[t.id])}</span><span class="link">${i ? 'Ver' : 'Completar'} →</span></div></a>`; }).join('')}</div>`
      : `<div class="card"><div class="empty"><div class="em-ic">${icon('history')}</div><h3>Aún no hay tabernáculos</h3><p>Aquí aparecerá cada semana que completes.</p></div></div>`}`
  };
}

/* ================= ACTUALIZAR DATOS ================= */
async function uDatos() {
  const p = S.profile, ints = await API.select('integrantes', { familia_id: S.user.id }, { order: 'created_at' });
  const fotos = {};
  return {
    html: `<div class="page-head"><div><span class="eyebrow">${esc(codigo(p))}</span><h1>Actualizar datos</h1><p>Mantén al día la información de tu familia.</p></div></div>
    <form id="f-datos"><div class="card"><div class="card-h"><h2 class="display">Avivador</h2></div><div class="grid g2">
      <div class="span2">${photoPicker('foto', 'Fotografía del avivador', 'Toca para cambiarla', p.foto)}</div>
      <label class="field span2"><span>Nombre completo</span><input type="text" name="nombre" required value="${esc(p.nombre)}"></label>
      <label class="field"><span>Número celular (con WhatsApp)</span><input type="tel" name="celular" required value="${esc(p.celular)}"></label>
      <label class="field"><span>Correo electrónico</span><input type="email" value="${esc(p.correo)}" readonly></label>
      <label class="field"><span>Barrio</span><input type="text" name="barrio" required value="${esc(p.barrio)}"></label>
      <label class="field"><span>Dirección</span><input type="text" name="direccion" required value="${esc(p.direccion)}"></label>
      <div class="field span2"><span>Tipo de tabernáculo</span>${modeloPick(p.modelo)}</div>
      ${pickerHTML()}
    </div></div>
    <div class="card"><div class="card-h"><h2 class="display">Integrantes de la familia</h2></div><div id="ints">${ints.map(intRow).join('')}</div>
      <button type="button" class="btn soft" id="add-int">${icon('plus')} Agregar integrante</button>
      <div style="margin-top:22px">${photoPicker('foto_familiar', 'Fotografía familiar', 'Toca para cambiarla', p.foto_familiar, true)}</div></div>
    <div class="row" style="margin-top:20px;justify-content:flex-end"><button class="btn primary lg" id="save">Guardar cambios</button></div></form>
    <div class="card" style="margin-top:28px"><div class="card-h"><h2 class="display">Cambiar contraseña</h2></div>
      <form id="f-pw" class="grid g3" style="align-items:end"><label class="field"><span>Nueva contraseña</span><input type="password" name="p1" required minlength="8"></label><label class="field"><span>Repítela</span><input type="password" name="p2" required minlength="8"></label><button class="btn ghost" style="height:46px">Cambiar contraseña</button></form></div>`,
    mount(el) {
      bindPhotoPickers(el, fotos); bindInts(el);
      const picker = bindPicker(el, { lat: p.lat, lng: p.lng }, () => normDir($('[name=direccion]', el).value, $('[name=barrio]', el).value));
      $('#f-datos', el).onsubmit = e => {
        e.preventDefault(); const f = new FormData(e.target);
        busy($('#save', el), async () => {
          const patch = { nombre: f.get('nombre').trim(), celular: f.get('celular').trim(), barrio: f.get('barrio').trim(), direccion: f.get('direccion').trim(), modelo: f.get('modelo') };
          const ub = picker.get(); if (ub) Object.assign(patch, ub);
          if (fotos.foto) patch.foto = await uploadPhoto(fotos.foto, 'avivador');
          if (fotos.foto_familiar) patch.foto_familiar = await uploadPhoto(fotos.foto_familiar, 'familia');
          await API.update('profiles', { id: S.user.id }, patch); Object.assign(S.profile, patch);
          const now = readInts(el), keep = new Set(now.map(i => i.id).filter(Boolean));
          for (const o of ints) if (!keep.has(o.id)) await API.remove('integrantes', { id: o.id });
          for (const { id, ...r } of now) id ? await API.update('integrantes', { id }, r) : await API.insert('integrantes', { ...r, familia_id: S.user.id });
          invalidate(); toast('Datos actualizados.'); $('#shell')?.remove(); route();
        });
      };
      $('#f-pw', el).onsubmit = e => { e.preventDefault(); const f = new FormData(e.target);
        if (f.get('p1') !== f.get('p2')) return toast('Las contraseñas no coinciden.', 'error');
        busy($('button', e.target), async () => { await API.updatePassword(f.get('p1')); e.target.reset(); toast('Contraseña actualizada.'); }); };
    }
  };
}

/* ================= MANUAL ================= */
function manualView() {
  const m = S.config.manual;
  if (!m) return `<div class="card"><div class="empty"><div class="em-ic">${icon('book')}</div><h3>El manual aún no está disponible</h3><p>Cuando el equipo lo publique podrás leerlo y descargarlo aquí.</p></div></div>`;
  const url = API.publicUrl('manual', m.path);
  return `<div class="card"><div class="card-h"><div><h2 class="display">${esc(m.nombre || 'Manual del mentor-avivador')}</h2><p class="muted small">Versión vigente · actualizado el ${fmtDate(dayOf(m.fecha))}</p></div>
    <div class="row"><a class="btn ghost" href="${esc(url)}" target="_blank" rel="noopener">${icon('eye')} Abrir</a><a class="btn primary" href="${esc(url)}" download="${esc(m.nombre || 'manual.pdf')}">${icon('download')} Descargar</a></div></div>
    <iframe class="pdf-frame" src="${esc(url)}" title="Manual del mentor-avivador"></iframe></div>`;
}
async function uManual() {
  await loadConfig();
  return { html: `<div class="page-head"><div><h1>Manual del mentor-avivador</h1><p>Tu guía para dirigir el tabernáculo en casa.</p></div></div>${manualView()}` };
}

/* ================= SOPORTE ================= */
async function uSoporte() {
  const mine = await API.select('soporte', { user_id: S.user.id }, { order: 'created_at', asc: false });
  return {
    html: `<div class="page-head"><div><h1>Soporte técnico</h1><p>¿Algo no funciona? Escríbenos y te ayudamos.</p></div></div>
    <div class="cols even"><div class="card"><div class="card-h"><h2 class="display">Nueva solicitud</h2></div>
      <form class="form" id="f-s"><label class="field"><span>Cuéntanos qué sucede</span><textarea name="mensaje" rows="5" required placeholder="Describe el inconveniente con el mayor detalle posible"></textarea></label><button class="btn primary">Enviar solicitud</button></form>${contactoDirecto()}</div>
    <div class="card"><div class="card-h"><h2 class="display">Mis solicitudes</h2></div>
      ${mine.length ? `<div class="list">${mine.map(s => `<div class="li" style="align-items:flex-start"><div class="li-m"><b style="white-space:normal">${esc(s.mensaje)}</b><span>${timeAgo(s.created_at)}</span>${s.respuesta ? `<div class="note" style="margin-top:8px">${icon('chat')}<span>${nl2br(s.respuesta)}</span></div>` : ''}</div>${s.estado === 'atendido' ? '<span class="badge ok">Atendida</span>' : '<span class="badge warn">Abierta</span>'}</div>`).join('')}</div>` : `<div class="empty"><p>No has enviado solicitudes.</p></div>`}</div></div>`,
    mount(el) {
      $('#f-s', el).onsubmit = e => { e.preventDefault(); busy($('button', e.target), async () => {
        await API.insert('soporte', { user_id: S.user.id, nombre: S.profile.nombre, contacto: S.profile.celular || S.profile.correo, mensaje: new FormData(e.target).get('mensaje').trim() });
        toast('Solicitud enviada.'); route();
      }); };
    }
  };
}
