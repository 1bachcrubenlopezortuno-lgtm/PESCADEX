-- PESCADEX: instalación completa en un solo paso (proyecto nuevo).
-- Pega TODO este archivo en Supabase → SQL Editor → New query y pulsa Run.
-- Al final te devuelve el código de invitación del grupo: apúntalo.

-- Pescadex: esquema inicial (fase 1)

-- ============ Configuración y catálogo ============
create table public.app_config (
  id int primary key check (id = 1),
  invite_code text not null
);
alter table public.app_config enable row level security;
revoke all on public.app_config from anon, authenticated;

create table public.species (
  id text primary key,
  common_name text not null,
  rarity text not null check (rarity in ('comun','poco_comun','rara','epica','legendaria')),
  legal text not null check (legal in ('libre','regulada','protegida'))
);
alter table public.species enable row level security;

-- ============ Perfiles y pertenencia al grupo ============
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (length(trim(display_name)) between 1 and 40),
  avatar_path text,
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;

create function public.is_member() returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from public.profiles where id = auth.uid()) $$;

create function public.join_group(code text, name text) returns public.profiles
language plpgsql security definer set search_path = public as $$
declare p public.profiles;
begin
  if auth.uid() is null then raise exception 'not_authenticated'; end if;
  if not exists (select 1 from public.app_config where id = 1 and invite_code = code) then
    raise exception 'invalid_invite';
  end if;
  insert into public.profiles (id, display_name) values (auth.uid(), trim(name))
  on conflict (id) do update set display_name = excluded.display_name
  returning * into p;
  return p;
end $$;
revoke execute on function public.join_group(text, text) from anon;

-- ============ Jornadas ============
create table public.outings (
  id uuid primary key,
  owner_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  started_at timestamptz not null,
  ended_at timestamptz,
  mode text not null check (mode in ('surfcasting','spinning','barco','embalse','rio','otra')),
  note text,
  share_exact boolean not null default false,
  approx_lat numeric,
  approx_lng numeric,
  created_at timestamptz not null default now()
);
alter table public.outings enable row level security;

create table public.outing_companions (
  outing_id uuid not null references public.outings (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  primary key (outing_id, user_id)
);
alter table public.outing_companions enable row level security;

create function public.is_outing_owner(o uuid) returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from public.outings where id = o and owner_id = auth.uid()) $$;

create function public.can_add_to_outing(o uuid) returns boolean
language sql stable security definer set search_path = public as
$$ select public.is_outing_owner(o)
   or exists (select 1 from public.outing_companions where outing_id = o and user_id = auth.uid()) $$;

-- ============ Capturas ============
create table public.catches (
  id uuid primary key,
  outing_id uuid not null references public.outings (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  species_id text not null references public.species (id),
  caught_at timestamptz not null,
  weight_g int check (weight_g > 0),
  length_cm numeric check (length_cm > 0),
  bait text,
  note text,
  share_exact boolean not null default false,
  approx_lat numeric,
  approx_lng numeric,
  created_at timestamptz not null default now()
);
alter table public.catches enable row level security;
create index on public.catches (user_id);
create index on public.catches (outing_id);

create function public.reject_protected_species() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from public.species where id = new.species_id and legal = 'protegida') then
    raise exception 'protected_species';
  end if;
  return new;
end $$;
create trigger catches_reject_protected before insert or update of species_id on public.catches
for each row execute function public.reject_protected_species();

create table public.catch_photos (
  id uuid primary key default gen_random_uuid(),
  catch_id uuid not null references public.catches (id) on delete cascade,
  path text not null,
  created_at timestamptz not null default now()
);
alter table public.catch_photos enable row level security;
create index on public.catch_photos (catch_id);

create function public.is_catch_author(c uuid) returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from public.catches where id = c and user_id = auth.uid()) $$;

-- ============ Ubicaciones exactas (privadas) ============
create function public.approx_coord(v numeric) returns numeric
language sql immutable as $$ select floor(v / 0.05) * 0.05 + 0.025 $$;

create table public.catch_locations (
  catch_id uuid primary key references public.catches (id) on delete cascade,
  lat numeric not null check (lat between -90 and 90),
  lng numeric not null check (lng between -180 and 180)
);
alter table public.catch_locations enable row level security;

create table public.outing_locations (
  outing_id uuid primary key references public.outings (id) on delete cascade,
  lat numeric not null check (lat between -90 and 90),
  lng numeric not null check (lng between -180 and 180)
);
alter table public.outing_locations enable row level security;

create function public.set_catch_approx() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.catches set approx_lat = approx_coord(new.lat), approx_lng = approx_coord(new.lng)
  where id = new.catch_id;
  return new;
end $$;
create trigger catch_locations_approx after insert or update on public.catch_locations
for each row execute function public.set_catch_approx();

create function public.set_outing_approx() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.outings set approx_lat = approx_coord(new.lat), approx_lng = approx_coord(new.lng)
  where id = new.outing_id;
  return new;
end $$;
create trigger outing_locations_approx after insert or update on public.outing_locations
for each row execute function public.set_outing_approx();

-- ============ Políticas RLS ============
create policy species_read on public.species for select to authenticated using (public.is_member());

create policy profiles_read on public.profiles for select to authenticated using (public.is_member());
create policy profiles_update_own on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

create policy outings_read on public.outings for select to authenticated using (public.is_member());
create policy outings_insert on public.outings for insert to authenticated
  with check (public.is_member() and owner_id = auth.uid());
create policy outings_update on public.outings for update to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy outings_delete on public.outings for delete to authenticated using (owner_id = auth.uid());

create policy companions_read on public.outing_companions for select to authenticated using (public.is_member());
create policy companions_insert on public.outing_companions for insert to authenticated
  with check (public.is_outing_owner(outing_id));
create policy companions_delete on public.outing_companions for delete to authenticated
  using (public.is_outing_owner(outing_id));

create policy catches_read on public.catches for select to authenticated using (public.is_member());
create policy catches_insert on public.catches for insert to authenticated
  with check (public.is_member() and user_id = auth.uid() and public.can_add_to_outing(outing_id));
create policy catches_update on public.catches for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid() and public.can_add_to_outing(outing_id));
create policy catches_delete on public.catches for delete to authenticated using (user_id = auth.uid());

create policy photos_read on public.catch_photos for select to authenticated using (public.is_member());
create policy photos_insert on public.catch_photos for insert to authenticated
  with check (
    public.is_catch_author(catch_id)
    and path like auth.uid()::text || '/' || catch_id::text || '/%'
  );
create policy photos_delete on public.catch_photos for delete to authenticated
  using (public.is_catch_author(catch_id));

create policy catch_loc_read on public.catch_locations for select to authenticated using (
  public.is_catch_author(catch_id)
  or (public.is_member() and exists (select 1 from public.catches c where c.id = catch_id and c.share_exact))
);
create policy catch_loc_write on public.catch_locations for insert to authenticated
  with check (public.is_catch_author(catch_id));
create policy catch_loc_update on public.catch_locations for update to authenticated
  using (public.is_catch_author(catch_id)) with check (public.is_catch_author(catch_id));
create policy catch_loc_delete on public.catch_locations for delete to authenticated
  using (public.is_catch_author(catch_id));

create policy outing_loc_read on public.outing_locations for select to authenticated using (
  public.is_outing_owner(outing_id)
  or (public.is_member() and exists (select 1 from public.outings o where o.id = outing_id and o.share_exact))
);
create policy outing_loc_write on public.outing_locations for insert to authenticated
  with check (public.is_outing_owner(outing_id));
create policy outing_loc_update on public.outing_locations for update to authenticated
  using (public.is_outing_owner(outing_id)) with check (public.is_outing_owner(outing_id));
create policy outing_loc_delete on public.outing_locations for delete to authenticated
  using (public.is_outing_owner(outing_id));

-- ============ Almacenamiento de fotos ============
insert into storage.buckets (id, name, public) values ('catch-photos', 'catch-photos', false)
on conflict (id) do nothing;

create policy "fotos: miembros leen" on storage.objects for select to authenticated
  using (bucket_id = 'catch-photos' and public.is_member());
create policy "fotos: subir a la carpeta propia" on storage.objects for insert to authenticated
  with check (bucket_id = 'catch-photos' and public.is_member() and (storage.foldername(name))[1] = auth.uid()::text);
create policy "fotos: borrar las propias" on storage.objects for delete to authenticated
  using (bucket_id = 'catch-photos' and (storage.foldername(name))[1] = auth.uid()::text);

-- Una jornada solo se puede borrar si no tiene capturas de otros participantes:
-- así nadie pierde sus peces porque el creador borre la jornada.
create function public.protect_others_catches() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from public.catches where outing_id = old.id and user_id <> old.owner_id) then
    raise exception 'outing_has_others_catches';
  end if;
  return old;
end $$;

create trigger outings_protect_others_catches before delete on public.outings
for each row execute function public.protect_others_catches();

-- Nombre del sitio de una jornada (p. ej. "Playa de la Fontanilla"), visible para el grupo.
alter table public.outings add column if not exists place_name text check (length(place_name) <= 80);

-- Especies añadidas por el grupo (peces que no están en el catálogo base).
alter table public.species
  add column if not exists created_by uuid references public.profiles (id) on delete set null,
  add column if not exists scientific_name text check (length(scientific_name) <= 80),
  add column if not exists habitats text[] not null default '{mar}',
  add column if not exists description text check (length(description) <= 400),
  add column if not exists created_at timestamptz not null default now();

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'species_common_name_len') then
    alter table public.species add constraint species_common_name_len check (length(trim(common_name)) between 1 and 40) not valid;
  end if;
end $$;

drop policy if exists species_insert_custom on public.species;
create policy species_insert_custom on public.species for insert to authenticated with check (
  public.is_member()
  and created_by = auth.uid()
  and legal = 'libre'
  and id like 'custom-%'
  and habitats <@ array['mar', 'dulce']::text[]
);

-- Equipo con el que se hizo cada captura (caña, carrete, línea…).
alter table public.catches add column if not exists gear text check (length(gear) <= 120);

-- Salón de la fama: señuelos con foto, enlazados a las capturas que consiguen.
create table if not exists public.lures (
  id uuid primary key,
  created_by uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 50),
  kind text not null check (kind in ('vinilo','minnow','paseante','popper','jig','cucharilla','pluma','otro')),
  photo_path text not null,
  created_at timestamptz not null default now()
);
alter table public.lures enable row level security;
create index if not exists lures_created_by_idx on public.lures (created_by);

drop policy if exists lures_read on public.lures;
create policy lures_read on public.lures for select to authenticated using (public.is_member());
drop policy if exists lures_insert on public.lures;
create policy lures_insert on public.lures for insert to authenticated with check (
  public.is_member() and created_by = auth.uid() and photo_path like auth.uid()::text || '/%'
);
drop policy if exists lures_update on public.lures;
create policy lures_update on public.lures for update to authenticated
  using (created_by = auth.uid())
  with check (created_by = auth.uid() and photo_path like auth.uid()::text || '/%');
drop policy if exists lures_delete on public.lures;
create policy lures_delete on public.lures for delete to authenticated using (created_by = auth.uid());

alter table public.catches add column if not exists lure_id uuid references public.lures (id) on delete set null;
create index if not exists catches_lure_id_idx on public.catches (lure_id);

-- Cómo estaba el día: { "sky": "sol", "wind": "levante", "water": "movida" }
alter table public.outings add column if not exists conditions jsonb not null default '{}'::jsonb;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'outings_conditions_shape') then
    alter table public.outings add constraint outings_conditions_shape
      check (jsonb_typeof(conditions) = 'object' and length(conditions::text) <= 300);
  end if;
end $$;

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

-- Marea a la hora de cada captura. Se guarda porque el servicio que la da no conserva las antiguas.
alter table public.catches add column if not exists tide text check (tide in ('subiendo','bajando','pleamar','bajamar'));

-- Normativa revisada el 29/12/2026: qué especies están prohibidas o reguladas.
update public.species set legal = 'protegida' where id in ('cacho','tenca','pulpo','pez-espada');
update public.species set legal = 'regulada' where id in (
  'barbo-gitano','barbo-comizo','boga-guadiana','black-bass','lucio','carpa','trucha-arcoiris',
  'siluro','lucioperca','pez-sol','alburno','pez-gato','gambusia','gobio','lubina','lenguado','raya');

-- Las especies prohibidas que caen sin querer se registran como «Liberado», dan XP y se desbloquean.
drop trigger if exists catches_reject_protected on public.catches;
drop function if exists public.reject_protected_species();

-- Generado por scripts/gen-species-seed.ts a partir de src/catalog/species.json. No editar a mano.
insert into public.species (id, common_name, rarity, legal) values
  ('barbo-gitano', 'Barbo gitano', 'comun', 'regulada'),
  ('barbo-comizo', 'Barbo comizo', 'rara', 'regulada'),
  ('boga-guadiana', 'Boga del Guadiana', 'poco_comun', 'regulada'),
  ('cacho', 'Cacho', 'comun', 'protegida'),
  ('trucha-comun', 'Trucha común', 'epica', 'regulada'),
  ('anguila', 'Anguila', 'legendaria', 'protegida'),
  ('sabalo', 'Sábalo', 'legendaria', 'protegida'),
  ('saboga', 'Saboga', 'legendaria', 'protegida'),
  ('jarabugo', 'Jarabugo', 'legendaria', 'protegida'),
  ('calandino', 'Calandino', 'legendaria', 'protegida'),
  ('colmilleja', 'Colmilleja', 'legendaria', 'protegida'),
  ('lisas', 'Lisas y mújoles', 'comun', 'libre'),
  ('black-bass', 'Black bass', 'poco_comun', 'regulada'),
  ('carpa', 'Carpa común', 'comun', 'regulada'),
  ('carpin', 'Carpín', 'comun', 'libre'),
  ('tenca', 'Tenca', 'poco_comun', 'protegida'),
  ('lucio', 'Lucio', 'rara', 'regulada'),
  ('lucioperca', 'Lucioperca', 'rara', 'regulada'),
  ('siluro', 'Siluro', 'legendaria', 'regulada'),
  ('pez-sol', 'Pez sol', 'comun', 'regulada'),
  ('alburno', 'Alburno', 'comun', 'regulada'),
  ('gobio', 'Gobio', 'comun', 'regulada'),
  ('pez-gato', 'Pez gato negro', 'poco_comun', 'regulada'),
  ('trucha-arcoiris', 'Trucha arcoíris', 'poco_comun', 'regulada'),
  ('gambusia', 'Gambusia', 'comun', 'regulada'),
  ('dorada', 'Dorada', 'poco_comun', 'libre'),
  ('sargo', 'Sargo común', 'comun', 'libre'),
  ('sargo-picudo', 'Sargo picudo', 'poco_comun', 'libre'),
  ('sargo-breado', 'Sargo breado', 'rara', 'libre'),
  ('mojarra', 'Mojarra', 'comun', 'libre'),
  ('raspallon', 'Raspallón', 'comun', 'libre'),
  ('herrera', 'Herrera', 'poco_comun', 'libre'),
  ('salema', 'Salema', 'comun', 'libre'),
  ('oblada', 'Oblada', 'comun', 'libre'),
  ('boga', 'Boga', 'comun', 'libre'),
  ('chopa', 'Chopa', 'comun', 'libre'),
  ('breca', 'Breca', 'poco_comun', 'libre'),
  ('aligote', 'Aligote', 'comun', 'libre'),
  ('besugo', 'Besugo / Voraz', 'rara', 'regulada'),
  ('pargo', 'Pargo', 'rara', 'libre'),
  ('urta', 'Urta', 'epica', 'libre'),
  ('denton', 'Dentón', 'epica', 'libre'),
  ('sama', 'Sama', 'rara', 'libre'),
  ('lubina', 'Lubina / Róbalo', 'poco_comun', 'regulada'),
  ('baila', 'Baila', 'poco_comun', 'libre'),
  ('corvina', 'Corvina', 'epica', 'libre'),
  ('verrugato', 'Verrugato', 'rara', 'libre'),
  ('lenguado', 'Lenguado', 'poco_comun', 'regulada'),
  ('salmonete', 'Salmonete de roca', 'poco_comun', 'libre'),
  ('serrano', 'Serrano', 'comun', 'libre'),
  ('vaquilla', 'Vaquilla', 'comun', 'libre'),
  ('mero', 'Mero', 'legendaria', 'regulada'),
  ('cabracho', 'Cabracho', 'rara', 'libre'),
  ('rascacio', 'Rascacio', 'poco_comun', 'libre'),
  ('pez-arana', 'Pez araña', 'comun', 'libre'),
  ('congrio', 'Congrio', 'poco_comun', 'libre'),
  ('morena', 'Morena', 'poco_comun', 'libre'),
  ('pez-ballesta', 'Pez ballesta', 'poco_comun', 'libre'),
  ('pejerrey', 'Pejerrey', 'comun', 'libre'),
  ('doncella', 'Doncella', 'comun', 'libre'),
  ('fredi', 'Fredi / Pez verde', 'comun', 'libre'),
  ('raya', 'Raya', 'poco_comun', 'regulada'),
  ('caballa', 'Caballa', 'comun', 'libre'),
  ('jurel', 'Jurel', 'comun', 'libre'),
  ('anjova', 'Anjova', 'rara', 'libre'),
  ('palometa-blanca', 'Palometa blanca', 'poco_comun', 'libre'),
  ('lecha', 'Lecha / Palometón', 'epica', 'libre'),
  ('pez-limon', 'Pez limón', 'epica', 'libre'),
  ('bonito', 'Bonito', 'rara', 'libre'),
  ('melva', 'Melva', 'poco_comun', 'libre'),
  ('barracuda', 'Barracuda / Espetón', 'poco_comun', 'libre'),
  ('aguja', 'Aguja', 'comun', 'libre'),
  ('pez-sable', 'Pez sable', 'rara', 'libre'),
  ('atun-rojo', 'Atún rojo', 'legendaria', 'regulada'),
  ('pez-espada', 'Pez espada', 'legendaria', 'protegida'),
  ('pulpo', 'Pulpo', 'poco_comun', 'protegida'),
  ('choco', 'Choco / Sepia', 'poco_comun', 'libre'),
  ('calamar', 'Calamar', 'rara', 'libre'),
  ('blenio', 'Blenio', 'comun', 'libre')
on conflict (id) do update set common_name = excluded.common_name, rarity = excluded.rarity, legal = excluded.legal;

-- Código de invitación aleatorio
insert into public.app_config (id, invite_code) values (1, encode(gen_random_bytes(9), 'base64'))
on conflict (id) do update set invite_code = excluded.invite_code
returning invite_code;
