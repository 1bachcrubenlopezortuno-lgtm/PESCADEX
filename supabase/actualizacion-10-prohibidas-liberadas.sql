-- PESCADEX · Actualización 10: poder registrar las especies prohibidas que caen sin querer.
-- Incluye también la 9, por si no la ejecutaste. No borra ninguna captura.
-- Pega este archivo en Supabase → SQL Editor → New query y pulsa Run.

-- Las especies prohibidas que caen sin querer se registran como «Liberado», dan XP y se desbloquean.
drop trigger if exists catches_reject_protected on public.catches;
drop function if exists public.reject_protected_species();

-- Normativa revisada el 29/12/2026: qué especies están prohibidas o reguladas.
update public.species set legal = 'protegida' where id in ('cacho','tenca','pulpo','pez-espada');
update public.species set legal = 'regulada' where id in (
  'barbo-gitano','barbo-comizo','boga-guadiana','black-bass','lucio','carpa','trucha-arcoiris',
  'siluro','lucioperca','pez-sol','alburno','pez-gato','gambusia','gobio','lubina','lenguado','raya');
