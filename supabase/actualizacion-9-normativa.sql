-- PESCADEX · Actualización 9: especies prohibidas y reguladas según la normativa de 2026.
-- No borra ninguna captura. Pega este archivo en Supabase → SQL Editor → New query y pulsa Run.

update public.species set legal = 'protegida' where id in ('cacho','tenca','pulpo','pez-espada');
update public.species set legal = 'regulada' where id in (
  'barbo-gitano','barbo-comizo','boga-guadiana','black-bass','lucio','carpa','trucha-arcoiris',
  'siluro','lucioperca','pez-sol','alburno','pez-gato','gambusia','gobio','lubina','lenguado','raya');
