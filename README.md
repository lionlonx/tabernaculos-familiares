# Tabernáculos Familiares

> **EN —** Web platform for a church family ministry: families sign up, admins approve them, members follow weekly progress and upload photos of their "moments" (prayer, worship, message…), with a map view and admin panel. Plain **HTML/CSS/JavaScript** front end, **Supabase** (Auth, Postgres with row-level security, Storage) as backend, deployed on **Netlify**. Without Supabase keys it runs in a self-contained **demo mode** (data stored in the browser).
>
> **ES —** Plataforma web para el ministerio de familias de una iglesia: inscripción de familias con aprobación de administradores, avance semanal, fotos por momento, mapa y panel de administración. Sin claves de Supabase funciona en modo demostración.
>
> Autor / Author: Santiago León Alba

## Probar / Try it
Abre `index.html` en el navegador y entra como familia o como administrador (datos de ejemplo).
Open `index.html` in a browser and enter as a family or as an admin (sample data).

## Estructura / Structure
- `index.html`, `styles.css` — interfaz / UI
- `js/core.js`, `js/app.js`, `js/usuario.js`, `js/admin.js`, `js/mapa.js`, `js/demo.js` — lógica / logic
- `supabase.sql` y migraciones — esquema, políticas RLS y almacenamiento / schema, RLS policies, storage
- `config.js` — claves de Supabase (vacías en este repositorio) / Supabase keys (empty here)

Guía completa de puesta en marcha: [LEEME.md](LEEME.md).
