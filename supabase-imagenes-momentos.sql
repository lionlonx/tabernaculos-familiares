-- Imágenes en los 7 momentos (v=17). Ejecutar una sola vez en Supabase > SQL Editor > Run.
alter table public.tabernaculos add column if not exists imagenes jsonb not null default '{}'::jsonb;
