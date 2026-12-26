-- PESCADEX · Actualización 6: novedades (reacciones y comentarios) y sitios del grupo.
-- Pega este archivo en Supabase → SQL Editor → New query y pulsa Run.

-- Reacciones: una por persona y captura (se puede cambiar).
create table if not exists public.catch_reactions (
  catch_id uuid not null references public.catches (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('aplauso','fuego','risa','envidia')),
  created_at timestamptz not null default now(),
  primary key (catch_id, user_id)
);
alter table public.catch_reactions enable row level security;
create index if not exists catch_reactions_user_idx on public.catch_reactions (user_id);

create table if not exists public.catch_comments (
  id uuid primary key,
  catch_id uuid not null references public.catches (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  body text not null check (length(trim(body)) between 1 and 300),
  created_at timestamptz not null default now()
);
alter table public.catch_comments enable row level security;
create index if not exists catch_comments_catch_idx on public.catch_comments (catch_id);
create index if not exists catch_comments_user_idx on public.catch_comments (user_id);

-- Sitios que añade el grupo (los recomendados de serie van dentro de la app).
create table if not exists public.spots (
  id uuid primary key,
  created_by uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 60),
  water text not null check (water in ('mar','dulce')),
  note text check (length(note) <= 300),
  lat numeric not null check (lat between -90 and 90),
  lng numeric not null check (lng between -180 and 180),
  created_at timestamptz not null default now()
);
alter table public.spots enable row level security;
create index if not exists spots_created_by_idx on public.spots (created_by);

do $$
declare t text;
begin
  foreach t in array array['catch_reactions','catch_comments','spots'] loop
    execute format('drop policy if exists %I on public.%I', t || '_read', t);
    execute format('create policy %I on public.%I for select to authenticated using (public.is_member())', t || '_read', t);
  end loop;
  foreach t in array array['catch_reactions','catch_comments'] loop
    execute format('drop policy if exists %I on public.%I', t || '_insert', t);
    execute format('create policy %I on public.%I for insert to authenticated with check (public.is_member() and user_id = auth.uid())', t || '_insert', t);
  end loop;
end $$;

drop policy if exists catch_reactions_update on public.catch_reactions;
create policy catch_reactions_update on public.catch_reactions for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists catch_reactions_delete on public.catch_reactions;
create policy catch_reactions_delete on public.catch_reactions for delete to authenticated using (user_id = auth.uid());
-- Un comentario lo borra quien lo escribió o el dueño de la captura.
drop policy if exists catch_comments_delete on public.catch_comments;
create policy catch_comments_delete on public.catch_comments for delete to authenticated
  using (user_id = auth.uid() or public.is_catch_author(catch_id));

drop policy if exists spots_insert on public.spots;
create policy spots_insert on public.spots for insert to authenticated with check (public.is_member() and created_by = auth.uid());
drop policy if exists spots_delete on public.spots;
create policy spots_delete on public.spots for delete to authenticated using (created_by = auth.uid());
