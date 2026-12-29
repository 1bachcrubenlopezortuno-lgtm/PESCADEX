-- Las especies prohibidas que caen sin querer se registran como «Liberado», dan XP y se desbloquean.
drop trigger if exists catches_reject_protected on public.catches;
drop function if exists public.reject_protected_species();
