# Tabernáculos Familiares — cómo ponerla a funcionar (gratis)

La página ya funciona en **modo demostración**: abre `index.html` y entra con los botones
"Entrar como familia" o "Entrar como administrador". Los datos son de ejemplo y viven solo en ese navegador.

Para que funcione de verdad (cuentas reales, fotos, recuperar contraseña) se usan dos servicios gratuitos:

| Servicio | Para qué | Costo |
|---|---|---|
| **Supabase** | Cuentas, base de datos y fotos | Gratis (500 MB de datos, 1 GB de archivos) |
| **Netlify** | Publicar la página en internet | Gratis |

## Paso 1 — Crear la base de datos (10 minutos)

1. Entra a https://supabase.com, crea una cuenta y un proyecto nuevo (región: São Paulo o la más cercana).
2. En el menú abre **SQL Editor → New query**, pega todo el contenido de `supabase.sql` y pulsa **Run**.
3. Ve a **Authentication → Sign In / Providers → Email** y **desactiva "Confirm email"**
   (los administradores ya aprueban cada inscripción, así la familia entra de una vez y puede subir sus fotos).
4. Ve a **Project Settings → API**, copia **Project URL** y la clave **anon public**.
5. Abre `config.js` y pégalas entre las comillas de `SUPABASE_URL` y `SUPABASE_ANON_KEY`. Guarda.

## Paso 2 — Crear los 2 administradores

1. Abre la página y usa **"Inscríbete aquí"** con el correo de cada administrador.
2. En Supabase → SQL Editor ejecuta (cambiando los correos):

```sql
update public.profiles set role = 'admin', estado = 'aprobado'
where correo in ('admin1@correo.com', 'admin2@correo.com');
```

Desde ese momento entran por la pestaña **Administrador** del inicio de sesión.

## Paso 3 — Publicarla en internet

1. Entra a https://app.netlify.com/drop
2. Arrastra la carpeta `tabernaculos-familiares` completa. Netlify entrega un enlace (se puede cambiar el nombre).
3. En Supabase → **Authentication → URL Configuration**, pon ese enlace en **Site URL**
   (es lo que hace que funcione el correo de "¿Olvidaste tu contraseña?").

Cada vez que cambies algo (por ejemplo `config.js`), vuelve a arrastrar la carpeta.

## Uso semanal (administradores)

- **Contenidos semanales**: escribe el tabernáculo y elige el sábado de apertura. Se habilita solo ese día.
- **Inscripciones**: aprueba a las familias nuevas.
- **Alertas y pendientes**: quién no ha ingresado y quién ingresó pero no envió; botón para escribir por WhatsApp.
- **Informes**: porcentajes, gráficas y exportación a Excel / PDF.
- **Configuración**: desde qué día se marca "pendiente", modelos de tabernáculo, registro de acciones y copia de seguridad.

## Límites del plan gratuito que conviene saber

- Supabase pausa un proyecto gratuito si pasa **7 días sin ningún uso**; con el uso semanal no ocurre. Si pasa, se reactiva con un clic.
- Los correos de recuperación de contraseña del plan gratuito están limitados a unos pocos por hora.
- Las fotos se reducen automáticamente antes de subirse para ahorrar espacio.
- No hay copias automáticas en el plan gratuito: usa **Configuración → Descargar copia completa** una vez al mes.

## Personalizar

- Logo: pon el archivo en la carpeta y escribe su nombre en `LOGO_URL` de `config.js`.
- WhatsApp o correo de soporte: `WHATSAPP_SOPORTE` y `CORREO_SOPORTE` en `config.js`.
