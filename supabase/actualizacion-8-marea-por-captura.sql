-- PESCADEX · Actualización 8: marea de cada captura.
-- Ejecútala ANTES de publicar la nueva versión de la app.
-- Pega este archivo en Supabase → SQL Editor → New query y pulsa Run.

-- Marea a la hora de cada captura. Se guarda porque el servicio que la da no conserva las antiguas.
alter table public.catches add column if not exists tide text check (tide in ('subiendo','bajando','pleamar','bajamar'));
