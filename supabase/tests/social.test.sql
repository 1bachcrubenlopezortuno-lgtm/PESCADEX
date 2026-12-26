begin;
\i supabase/tests/00_helpers.sql
select plan(9);
select tests_member('a@x.es', 'Ana') as a \gset
select tests_member('b@x.es', 'Bea') as b \gset
select tests_member('c@x.es', 'Cris') as c \gset
select tests_create_user('x@x.es') as x \gset
select tests_login(:'a');
insert into outings (id, started_at, mode) values ('11111111-1111-1111-1111-111111111111', now(), 'spinning');
insert into catches (id, outing_id, species_id, caught_at) values ('22222222-2222-2222-2222-222222222222', '11111111-1111-1111-1111-111111111111', 'lubina', now());
select tests_logout();

select tests_login(:'b');
select lives_ok($$ insert into catch_reactions (catch_id, kind) values ('22222222-2222-2222-2222-222222222222', 'fuego') $$, 'se reacciona a la captura de otro');
select throws_ok(format($$ insert into catch_reactions (catch_id, user_id, kind) values ('22222222-2222-2222-2222-222222222222', %L, 'risa') $$, :'c'), '42501', null, 'no en nombre de otro');
insert into catch_comments (id, catch_id, body) values ('33333333-3333-3333-3333-333333333331', '22222222-2222-2222-2222-222222222222', 'Bicho'), ('33333333-3333-3333-3333-333333333332', '22222222-2222-2222-2222-222222222222', 'Otra');
insert into spots (id, name, water, lat, lng) values ('44444444-4444-4444-4444-444444444444', 'Espigón', 'mar', 36.5, -6.2);
select throws_ok($$ insert into catch_comments (id, catch_id, body) values (gen_random_uuid(), '22222222-2222-2222-2222-222222222222', '  ') $$, '23514', null, 'no hay comentarios vacíos');
select tests_logout();

select tests_login(:'c');
delete from catch_comments; delete from catch_reactions; delete from spots;
select is((select count(*) from catch_comments), 2::bigint, 'un tercero no borra comentarios');
select is((select count(*) from catch_reactions), 1::bigint, 'ni reacciones');
select is((select count(*) from spots), 1::bigint, 'ni sitios');
select tests_logout();

select tests_login(:'a');
delete from catch_comments where id = '33333333-3333-3333-3333-333333333331';
select is((select count(*) from catch_comments), 1::bigint, 'la dueña de la captura modera sus comentarios');
select tests_logout();

select tests_login(:'x');
select is((select count(*) from catch_comments), 0::bigint, 'quien no es del grupo no lee nada');
select throws_ok($$ insert into spots (id, name, water, lat, lng) values (gen_random_uuid(), 'X', 'mar', 1, 1) $$, '42501', null, 'ni añade sitios');
select * from finish();
rollback;
