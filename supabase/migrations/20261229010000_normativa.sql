-- Normativa revisada el 29/12/2026: qué especies están prohibidas o reguladas.
update public.species set legal = 'protegida' where id in ('cacho','tenca','pulpo','pez-espada');
update public.species set legal = 'regulada' where id in (
  'barbo-gitano','barbo-comizo','boga-guadiana','black-bass','lucio','carpa','trucha-arcoiris',
  'siluro','lucioperca','pez-sol','alburno','pez-gato','gambusia','gobio','lubina','lenguado','raya');
