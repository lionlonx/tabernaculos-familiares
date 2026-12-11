-- Ajustar avance (v=16): correr UNA vez en Supabase > SQL Editor del proyecto fyyshxmlibtbirlqfsdd.
-- Permite al administrador marcar semanas ya hechas por familias que venían adelantadas.
alter table public.informes add column if not exists migrado boolean not null default false;
alter table public.informes drop constraint if exists informes_fotos_check;
alter table public.informes drop constraint if exists informes_fotos_o_migrado;
alter table public.informes add constraint informes_fotos_o_migrado check (cardinality(fotos) > 0 or migrado);

create or replace function public.proteger_informe() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    new.estado := 'revision'; new.revisado_por := null; new.enviado_at := now(); new.migrado := false;
  end if;
  return new;
end $$;

drop policy if exists informes_admin_crear on public.informes;
create policy informes_admin_crear on public.informes for insert to authenticated with check (public.is_admin());
