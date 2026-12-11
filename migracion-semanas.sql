-- Tabernáculos Familiares · Migración v11: material por semanas con avance individual
-- Pegar completo en Supabase > SQL Editor > Run. Se puede correr más de una vez sin problema.

-- 1) El material ya no lleva fecha; se agrega la actividad opcional
alter table public.tabernaculos alter column fecha_apertura drop not null;
alter table public.tabernaculos add column if not exists tiene_actividad   boolean not null default false;
alter table public.tabernaculos add column if not exists actividad         text;
alter table public.tabernaculos add column if not exists actividad_archivo text;

-- 2) Las familias aprobadas ven todo el material (la app decide qué semana se les habilita)
drop policy if exists tab_ver on public.tabernaculos;
create policy tab_ver on public.tabernaculos for select to authenticated using (
  public.is_admin()
  or exists (select 1 from public.profiles p where p.id = auth.uid() and p.estado = 'aprobado'));

-- 3) Solo se puede enviar una semana si ya se enviaron todas las anteriores
drop policy if exists informes_crear on public.informes;
create policy informes_crear on public.informes for insert to authenticated with check (
  familia_id = auth.uid()
  and exists (select 1 from public.profiles p where p.id = auth.uid() and p.estado = 'aprobado')
  and exists (select 1 from public.tabernaculos t where t.id = tabernaculo_id)
  and not exists (
    select 1 from public.tabernaculos prev, public.tabernaculos t
    where t.id = tabernaculo_id and prev.numero < t.numero
      and not exists (select 1 from public.informes i where i.familia_id = auth.uid() and i.tabernaculo_id = prev.id)));

-- 4) Los tres modelos de tabernáculo
insert into public.config (clave, valor) values
  ('modelos', '["Modelo 1. El líder como mentor en su familia", "Modelo 2. El líder y su familia comprometidos en la extensión del Reino de Dios", "Modelo 3. El líder como influencia"]')
on conflict (clave) do update set valor = excluded.valor;
