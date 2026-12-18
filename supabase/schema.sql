-- Mezclador de tropas: esquema de la web pública.
-- Pegar entero en el editor SQL de Supabase. Se puede volver a correr: no borra datos.
-- Toda escritura pasa por funciones "security definer"; el navegador solo puede leer tropas y mezclas.

create extension if not exists unaccent with schema extensions;

-- Sin tildes, sin espacios a los lados, en minúsculas (igual que L.norm en la app).
create or replace function public.norm(s text) returns text
  language sql immutable parallel safe
  set search_path = ''
  as $$ select lower(trim(extensions.unaccent('extensions.unaccent'::regdictionary, s))) $$;

create table if not exists public.tropas (
  id text collate "C" primary key check (id ~ '^[rw][0-9a-f]{10}$'),
  nombre text not null check (char_length(nombre) between 1 and 80),
  nombre_norm text generated always as (public.norm(nombre)) stored unique,
  img text check (img ~ '^(img|subidas)/[a-z0-9-]+\.(png|jpe?g|webp|gif)$'),
  creado timestamptz not null default now()
);

create table if not exists public.aportes (
  id bigserial primary key,
  autor uuid not null,
  autor_nombre text,
  creado timestamptz not null default now(),
  resumen jsonb not null default '{}',
  deshecho boolean not null default false
);

create table if not exists public.mezclas (
  clave text collate "C" primary key,
  a text collate "C" not null references public.tropas(id),
  b text collate "C" not null references public.tropas(id),
  res jsonb not null check (jsonb_typeof(res) = 'array'),
  aporte bigint references public.aportes(id),
  creado timestamptz not null default now(),
  check (a <= b and clave = a || '+' || b)
);

-- Qué cambió cada aporte, para poder deshacerlo. antes = null: la fila no existía.
create table if not exists public.cambios (
  id bigserial primary key,
  aporte bigint not null references public.aportes(id),
  tabla text not null check (tabla in ('tropas', 'mezclas')),
  clave text not null,
  antes jsonb
);

create table if not exists public.pendientes (
  id bigserial primary key,
  aporte bigint not null references public.aportes(id),
  clave text collate "C" not null,
  a text collate "C" not null,
  b text collate "C" not null,
  res jsonb not null,
  estado text not null default 'pendiente' check (estado in ('pendiente', 'aprobada', 'rechazada')),
  creado timestamptz not null default now()
);

create table if not exists public.admins (uid uuid primary key);
create table if not exists public.bloqueados (uid uuid primary key, creado timestamptz not null default now());

create index if not exists mezclas_a on public.mezclas(a);
create index if not exists mezclas_b on public.mezclas(b);
create index if not exists cambios_aporte on public.cambios(aporte);
create index if not exists pendientes_estado on public.pendientes(estado);

-- Permisos: lectura pública de tropas y mezclas; nada más es accesible directo.
alter table public.tropas enable row level security;
alter table public.mezclas enable row level security;
alter table public.aportes enable row level security;
alter table public.cambios enable row level security;
alter table public.pendientes enable row level security;
alter table public.admins enable row level security;
alter table public.bloqueados enable row level security;

revoke all on public.tropas, public.mezclas, public.aportes, public.cambios,
  public.pendientes, public.admins, public.bloqueados from anon, authenticated;
grant select on public.tropas, public.mezclas to anon, authenticated;

drop policy if exists lectura on public.tropas;
create policy lectura on public.tropas for select to anon, authenticated using (true);
drop policy if exists lectura on public.mezclas;
create policy lectura on public.mezclas for select to anon, authenticated using (true);
