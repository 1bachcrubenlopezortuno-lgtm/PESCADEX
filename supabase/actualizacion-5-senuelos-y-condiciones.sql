-- PESCADEX · Actualización 5: salón de la fama de señuelos y cómo estaba el día.
-- Pega este archivo en Supabase → SQL Editor → New query y pulsa Run.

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
