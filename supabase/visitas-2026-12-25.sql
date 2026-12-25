-- ───────────── Visitas ─────────────
-- Cuánta gente entra a la web. Cada navegador manda un número al azar; no se guarda nada más de nadie.
-- Solo el admin ve los números. Volver a pegarlo no borra lo contado.
create table if not exists public.visitas (
  dia date not null,
  visitante uuid not null,
  entradas int not null default 1 check (entradas > 0),
  primary key (dia, visitante)
);
create index if not exists visitas_visitante on public.visitas(visitante);
alter table public.visitas enable row level security;
revoke all on public.visitas from anon, authenticated;

-- El día de la web corta a la medianoche de Argentina.
create or replace function public._hoy() returns date
  language sql stable set search_path = ''
  as $$ select (now() at time zone 'America/Argentina/Buenos_Aires')::date $$;

-- Suma una entrada. La del admin no cuenta (y borra lo que ese navegador haya sumado antes de entrar con su cuenta).
-- Hasta 2000 personas por día, para que nadie llene la base a propósito.
create or replace function public.registrar_visita(p_visitante uuid) returns void
  language plpgsql security definer set search_path = ''
  as $$ begin
  if p_visitante is null then return; end if;
  if public.es_admin() then
    delete from public.visitas where visitante = p_visitante;
    return;
  end if;
  update public.visitas set entradas = least(entradas + 1, 10000) where dia = public._hoy() and visitante = p_visitante;
  if found or (select count(*) from public.visitas where dia = public._hoy()) >= 2000 then return; end if;
  insert into public.visitas(dia, visitante) values (public._hoy(), p_visitante)
    on conflict (dia, visitante) do update set entradas = least(public.visitas.entradas + 1, 10000);
end $$;

create or replace function public.admin_visitas() returns jsonb
  language plpgsql stable security definer set search_path = ''
  as $$ begin
  perform public._solo_admin();
  return (select jsonb_build_object(
      'hoy', count(distinct visitante) filter (where dia = public._hoy()),
      'semana', count(distinct visitante) filter (where dia > public._hoy() - 7),
      'mes', count(distinct visitante) filter (where dia > public._hoy() - 30),
      'total', count(distinct visitante))
    from public.visitas)
    || jsonb_build_object('dias', (
      select jsonb_agg(jsonb_build_object('dia', d.dia, 'personas', d.personas, 'entradas', d.entradas) order by d.dia desc)
      from (select public._hoy() - n as dia, count(v.visitante) as personas, coalesce(sum(v.entradas), 0) as entradas
            from generate_series(0, 6) n left join public.visitas v on v.dia = public._hoy() - n group by n) d));
end $$;

revoke all on function public._hoy() from public, anon, authenticated;
revoke all on function public.registrar_visita(uuid), public.admin_visitas() from public, anon;
grant execute on function public.registrar_visita(uuid) to anon, authenticated;
grant execute on function public.admin_visitas() to authenticated;
