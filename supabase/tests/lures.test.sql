begin;
\i supabase/tests/00_helpers.sql
select plan(8);
select tests_member('a@x.es', 'Ana') as a \gset
select tests_member('b@x.es', 'Bea') as b \gset
select tests_create_user('x@x.es') as x \gset

select tests_login(:'a');
select lives_ok(format($$ insert into lures (id, name, kind, photo_path) values ('aaaaaaaa-0000-0000-0000-000000000001', 'Vinilo rosa', 'vinilo', '%s/lures/1.jpg') $$, :'a'), 'se sube un señuelo propio');
select throws_ok(format($$ insert into lures (id, name, kind, photo_path) values (gen_random_uuid(), 'X', 'vinilo', '%s/lures/1.jpg') $$, :'b'), '42501', null, 'no con la foto de otro');
insert into outings (id, started_at, mode, conditions) values ('11111111-1111-1111-1111-111111111111', now(), 'spinning', '{"sky":"sol"}');
insert into outing_companions values ('11111111-1111-1111-1111-111111111111', :'b');
select throws_ok($$ update outings set conditions = '[]' $$, '23514', null, 'las condiciones son un objeto');
select tests_logout();

select tests_login(:'b');
select is((select count(*) from lures), 1::bigint, 'el grupo ve el señuelo');
select lives_ok($$ insert into catches (id, outing_id, species_id, caught_at, lure_id) values ('22222222-2222-2222-2222-222222222222', '11111111-1111-1111-1111-111111111111', 'lubina', now(), 'aaaaaaaa-0000-0000-0000-000000000001') $$, 'otro puede pescar con él');
delete from lures;
select is((select count(*) from lures), 1::bigint, 'pero no borrarlo');
select tests_logout();

select tests_login(:'x');
select is((select count(*) from lures), 0::bigint, 'quien no es del grupo no lo ve');
select tests_logout();

select tests_login(:'a');
delete from lures;
select is((select count(*) from catches where lure_id is null), 1::bigint, 'al borrarlo, la captura se conserva');
select * from finish();
rollback;
