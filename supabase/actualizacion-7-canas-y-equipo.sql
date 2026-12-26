-- PESCADEX · Actualización 7: cañas personales y equipo de la jornada.
-- Pega este archivo en Supabase → SQL Editor → New query y pulsa Run.

-- Cañas personales con todo su montaje. Solo las ve su dueño; en la jornada se guarda una copia en texto,
-- así que cambiar o borrar una caña no altera las jornadas pasadas.
create table if not exists public.rods (
  id uuid primary key,
  owner_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 40),
  rod text check (length(rod) <= 80),
  reel text check (length(reel) <= 80),
  action text check (length(action) <= 80),
  line text check (length(line) <= 80),
  leader text check (length(leader) <= 80),
  extras text check (length(extras) <= 200),
  created_at timestamptz not null default now()
);
alter table public.rods enable row level security;
create index if not exists rods_owner_idx on public.rods (owner_id);

drop policy if exists rods_read on public.rods;
create policy rods_read on public.rods for select to authenticated using (owner_id = auth.uid());
drop policy if exists rods_insert on public.rods;
create policy rods_insert on public.rods for insert to authenticated with check (public.is_member() and owner_id = auth.uid());
drop policy if exists rods_update on public.rods;
create policy rods_update on public.rods for update to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
drop policy if exists rods_delete on public.rods;
create policy rods_delete on public.rods for delete to authenticated using (owner_id = auth.uid());

-- Equipo usado en la jornada, y más sitio para el de cada captura.
alter table public.outings add column if not exists gear text check (length(gear) <= 1500);
alter table public.catches drop constraint if exists catches_gear_check;
alter table public.catches add constraint catches_gear_check check (length(gear) <= 1500);
