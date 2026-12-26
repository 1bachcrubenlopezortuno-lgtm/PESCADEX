begin;
\i supabase/tests/00_helpers.sql
select plan(6);
select tests_member('a@x.es', 'Ana') as a \gset
select tests_member('b@x.es', 'Bea') as b \gset

select tests_login(:'a');
select lives_ok($$ insert into rods (id, name, rod, reel) values ('11111111-1111-1111-1111-111111111111', 'Spinning', 'Caperlan 2,70', '3000') $$, 'guardo mi caña');
select throws_ok(format($$ insert into rods (id, owner_id, name) values (gen_random_uuid(), %L, 'Ajena') $$, :'b'), '42501', null, 'no a nombre de otro');
select lives_ok($$ insert into outings (id, started_at, mode, gear) values ('22222222-2222-2222-2222-222222222222', now(), 'spinning', repeat('x', 1500)) $$, 'la jornada admite el equipo');
select lives_ok($$ insert into catches (id, outing_id, species_id, caught_at, gear) values (gen_random_uuid(), '22222222-2222-2222-2222-222222222222', 'lubina', now(), repeat('x', 400)) $$, 'la captura admite un equipo largo');
select tests_logout();

select tests_login(:'b');
select is((select count(*) from rods), 0::bigint, 'los demás no ven mis cañas');
update rods set name = 'Robada'; delete from rods;
select tests_logout();
select tests_login(:'a');
select is((select name from rods), 'Spinning', 'ni las cambian ni las borran');
select tests_logout();
select * from finish();
rollback;
