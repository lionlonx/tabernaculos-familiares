-- =====================================================================
--  TABERNÁCULOS FAMILIARES — base de datos (Supabase, plan gratuito)
--  Cómo usar: Supabase > SQL Editor > New query > pega TODO > Run.
--  Se puede ejecutar más de una vez sin dañar nada.
-- =====================================================================

-- ---------- TABLAS ----------
create table if not exists public.profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  codigo        serial unique,
  role          text not null default 'avivador' check (role in ('avivador','admin')),
  estado        text not null default 'pendiente' check (estado in ('pendiente','aprobado','rechazado')),
  nombre        text,
  celular       text,
  correo        text,
  barrio        text,
  direccion     text,
  modelo        text,
  foto          text,
  foto_familiar text,
  acepta_datos  boolean not null default false,
  last_login    timestamptz,
  lat           double precision,
  lng           double precision,
  created_at    timestamptz not null default now()
);
alter table public.profiles add column if not exists lat double precision;
alter table public.profiles add column if not exists lng double precision;

create table if not exists public.integrantes (
  id             uuid primary key default gen_random_uuid(),
  familia_id     uuid not null references public.profiles(id) on delete cascade,
  nombre         text not null,
  parentesco     text,
  celular        text,
  asiste_iglesia boolean not null default false,
  created_at     timestamptz not null default now()
);

create table if not exists public.tabernaculos (
  id             uuid primary key default gen_random_uuid(),
  numero         int  not null unique,
  titulo         text,
  fecha_apertura date,            -- solo informativa: el avance es individual por familia
  oracion        text,
  adoracion      text,
  palabra        text,
  reflexion      text,
  ministracion   text,
  mensaje        text,
  versiculo      text,
  referencia     text,
  tiene_actividad   boolean not null default false,
  actividad         text,
  actividad_archivo text,
  imagenes       jsonb not null default '{}'::jsonb,   -- imágenes por momento: {"oracion": ["momentos/..jpg"], ...}
  created_by     uuid references public.profiles(id) on delete set null,
  created_at     timestamptz not null default now()
);

alter table public.tabernaculos add column if not exists imagenes jsonb not null default '{}'::jsonb;

create table if not exists public.informes (
  id             uuid primary key default gen_random_uuid(),
  familia_id     uuid not null references public.profiles(id) on delete cascade,
  tabernaculo_id uuid not null references public.tabernaculos(id) on delete cascade,
  asistentes     text not null check (length(trim(asistentes)) > 0),
  peticiones     text,
  observaciones  text,
  fotos          text[] not null default '{}' check (cardinality(fotos) > 0),
  estado         text not null default 'revision' check (estado in ('revision','aprobado')),
  revisado_por   uuid references public.profiles(id) on delete set null,
  enviado_at     timestamptz not null default now(),
  unique (familia_id, tabernaculo_id)
);
-- avance previo registrado por la administración (familias que ya venían adelantadas): sin fotos
alter table public.informes add column if not exists migrado boolean not null default false;
alter table public.informes drop constraint if exists informes_fotos_check;
alter table public.informes drop constraint if exists informes_fotos_o_migrado;
alter table public.informes add constraint informes_fotos_o_migrado check (cardinality(fotos) > 0 or migrado);

create table if not exists public.ingresos (
  user_id uuid not null references public.profiles(id) on delete cascade,
  dia     date not null,
  at      timestamptz not null default now(),
  primary key (user_id, dia)
);

create table if not exists public.actividades (
  id          uuid primary key default gen_random_uuid(),
  titulo      text not null,
  fecha       date,
  lugar       text,
  descripcion text,
  created_by  uuid references public.profiles(id) on delete set null,
  created_at  timestamptz not null default now()
);

create table if not exists public.soporte (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid references public.profiles(id) on delete set null,
  nombre       text,
  contacto     text,
  mensaje      text not null,
  estado       text not null default 'abierto' check (estado in ('abierto','atendido')),
  respuesta    text,
  atendido_por uuid references public.profiles(id) on delete set null,
  created_at   timestamptz not null default now()
);

create table if not exists public.config (
  clave text primary key,
  valor jsonb
);

create table if not exists public.auditoria (
  id           bigserial primary key,
  admin_id     uuid references public.profiles(id) on delete set null,
  admin_nombre text,
  accion       text not null,
  detalle      text,
  created_at   timestamptz not null default now()
);

create index if not exists informes_familia_idx on public.informes(familia_id);
create index if not exists informes_tab_idx on public.informes(tabernaculo_id);
create index if not exists integrantes_familia_idx on public.integrantes(familia_id);

-- ---------- FUNCIONES ----------
create or replace function public.is_admin() returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- Crea el perfil y los integrantes cuando alguien se inscribe
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb); i jsonb; adm boolean;
begin
  -- Los correos de config 'correos_admin' quedan como administradores al inscribirse
  select exists (select 1 from public.config c, jsonb_array_elements_text(c.valor) e
                 where c.clave = 'correos_admin' and lower(e) = lower(new.email)) into adm;
  insert into public.profiles (id, correo, nombre, celular, barrio, direccion, modelo, acepta_datos, role, estado, lat, lng)
  values (new.id, new.email, m->>'nombre', m->>'celular', m->>'barrio', m->>'direccion', m->>'modelo',
          coalesce((m->>'acepta_datos')::boolean, false),
          case when adm then 'admin' else 'avivador' end,
          case when adm then 'aprobado' else 'pendiente' end,
          nullif(m->>'lat', '')::double precision, nullif(m->>'lng', '')::double precision)
  on conflict (id) do nothing;
  if jsonb_typeof(m->'integrantes') = 'array' then
    for i in select * from jsonb_array_elements(m->'integrantes') loop
      if coalesce(trim(i->>'nombre'), '') <> '' then
        insert into public.integrantes (familia_id, nombre, parentesco, celular, asiste_iglesia)
        values (new.id, i->>'nombre', i->>'parentesco', i->>'celular', coalesce((i->>'asiste_iglesia')::boolean, false));
      end if;
    end loop;
  end if;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Un usuario normal no puede darse rol de admin ni aprobarse a sí mismo
create or replace function public.proteger_perfil() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if tg_op = 'INSERT' then
      new.role := 'avivador'; new.estado := 'pendiente';
    else
      new.role := old.role; new.estado := old.estado; new.codigo := old.codigo;
      new.created_at := old.created_at; new.correo := old.correo;
    end if;
  end if;
  return new;
end $$;

drop trigger if exists proteger_perfil on public.profiles;
create trigger proteger_perfil before insert or update on public.profiles
  for each row execute function public.proteger_perfil();

-- La fecha/hora de envío y el estado del informe los pone el sistema
create or replace function public.proteger_informe() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    new.estado := 'revision'; new.revisado_por := null; new.enviado_at := now(); new.migrado := false;
  end if;
  return new;
end $$;

drop trigger if exists proteger_informe on public.informes;
create trigger proteger_informe before insert on public.informes
  for each row execute function public.proteger_informe();

-- ---------- PERMISOS ----------
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;
grant select on public.config to anon;
grant insert on public.soporte to anon;

alter table public.profiles     enable row level security;
alter table public.integrantes  enable row level security;
alter table public.tabernaculos enable row level security;
alter table public.informes     enable row level security;
alter table public.ingresos     enable row level security;
alter table public.actividades  enable row level security;
alter table public.soporte      enable row level security;
alter table public.config       enable row level security;
alter table public.auditoria    enable row level security;

-- Borra políticas anteriores (para poder re-ejecutar este archivo)
do $$ declare r record; begin
  for r in select policyname, tablename from pg_policies where schemaname = 'public' loop
    execute format('drop policy if exists %I on public.%I', r.policyname, r.tablename);
  end loop;
end $$;

create policy perfiles_ver     on public.profiles for select to authenticated using (id = auth.uid() or public.is_admin());
create policy perfiles_crear   on public.profiles for insert to authenticated with check (id = auth.uid());
create policy perfiles_editar  on public.profiles for update to authenticated using (id = auth.uid() or public.is_admin());
create policy perfiles_borrar  on public.profiles for delete to authenticated using (public.is_admin());

create policy integrantes_todo on public.integrantes for all to authenticated
  using (familia_id = auth.uid() or public.is_admin()) with check (familia_id = auth.uid() or public.is_admin());

create policy tab_ver    on public.tabernaculos for select to authenticated using (
  public.is_admin()
  or exists (select 1 from public.profiles p where p.id = auth.uid() and p.estado = 'aprobado'));
create policy tab_crear  on public.tabernaculos for insert to authenticated with check (public.is_admin());
create policy tab_editar on public.tabernaculos for update to authenticated using (public.is_admin());
create policy tab_borrar on public.tabernaculos for delete to authenticated using (public.is_admin());

create policy informes_ver    on public.informes for select to authenticated using (familia_id = auth.uid() or public.is_admin());
create policy informes_crear  on public.informes for insert to authenticated with check (
  familia_id = auth.uid()
  and exists (select 1 from public.profiles p where p.id = auth.uid() and p.estado = 'aprobado')
  and exists (select 1 from public.tabernaculos t where t.id = tabernaculo_id)
  and not exists (
    select 1 from public.tabernaculos prev, public.tabernaculos t
    where t.id = tabernaculo_id and prev.numero < t.numero
      and not exists (select 1 from public.informes i where i.familia_id = auth.uid() and i.tabernaculo_id = prev.id)));
create policy informes_admin_crear on public.informes for insert to authenticated with check (public.is_admin());
create policy informes_editar on public.informes for update to authenticated using (public.is_admin());
create policy informes_borrar on public.informes for delete to authenticated using (public.is_admin());

create policy ingresos_crear on public.ingresos for insert to authenticated with check (user_id = auth.uid());
create policy ingresos_ver   on public.ingresos for select to authenticated using (user_id = auth.uid() or public.is_admin());

create policy act_ver    on public.actividades for select to authenticated using (true);
create policy act_admin  on public.actividades for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy soporte_crear  on public.soporte for insert to anon, authenticated with check (user_id is null or user_id = auth.uid());
create policy soporte_ver    on public.soporte for select to authenticated using (user_id = auth.uid() or public.is_admin());
create policy soporte_editar on public.soporte for update to authenticated using (public.is_admin());

create policy config_ver   on public.config for select to anon, authenticated using (clave <> 'correos_admin' or public.is_admin());
create policy config_admin on public.config for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy audit_ver   on public.auditoria for select to authenticated using (public.is_admin());
create policy audit_crear on public.auditoria for insert to authenticated with check (public.is_admin() and admin_id = auth.uid());

-- ---------- ARCHIVOS (fotos privadas, manual público) ----------
insert into storage.buckets (id, name, public) values ('fotos', 'fotos', false) on conflict (id) do nothing;
insert into storage.buckets (id, name, public) values ('manual', 'manual', true) on conflict (id) do nothing;

drop policy if exists "tf fotos subir"   on storage.objects;
drop policy if exists "tf fotos ver"     on storage.objects;
drop policy if exists "tf manual subir"  on storage.objects;
drop policy if exists "tf manual editar" on storage.objects;
drop policy if exists "tf manual borrar" on storage.objects;

create policy "tf fotos subir" on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "tf fotos ver" on storage.objects for select to authenticated
  using (bucket_id = 'fotos' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));
create policy "tf manual subir"  on storage.objects for insert to authenticated with check (bucket_id = 'manual' and public.is_admin());
create policy "tf manual editar" on storage.objects for update to authenticated using (bucket_id = 'manual' and public.is_admin());
create policy "tf manual borrar" on storage.objects for delete to authenticated using (bucket_id = 'manual' and public.is_admin());

-- ---------- VALORES INICIALES ----------
insert into public.config (clave, valor) values
  ('dias_gracia', '1'),
  ('modelos', '["Modelo 1. El líder como mentor en su familia", "Modelo 2. El líder y su familia comprometidos en la extensión del Reino de Dios", "Modelo 3. El líder como influencia"]'),
  ('manual', 'null'),
  ('correos_admin', '[]')
on conflict (clave) do nothing;

-- =====================================================================
--  CREAR LOS 2 ADMINISTRADORES
--  Escribe sus correos aquí y Run. Cuando se inscriban desde la página
--  quedarán como administradores automáticamente:
-- =====================================================================
-- update public.config set valor = '["admin1@correo.com", "admin2@correo.com"]' where clave = 'correos_admin';
--  Si ya estaban inscritos, además ejecuta:
-- update public.profiles set role = 'admin', estado = 'aprobado'
--   where correo in ('admin1@correo.com', 'admin2@correo.com');
