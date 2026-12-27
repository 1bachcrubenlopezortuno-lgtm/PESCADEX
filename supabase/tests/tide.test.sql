begin;
\i supabase/tests/00_helpers.sql
select plan(4);
select tests_member('a@x.es', 'Ana') as a \gset
select tests_login(:'a');
insert into outings (id, started_at, mode) values ('22222222-2222-2222-2222-222222222222', now(), 'spinning');
select lives_ok($$ insert into catches (id, outing_id, species_id, caught_at, tide) values ('33333333-3333-3333-3333-333333333333', '22222222-2222-2222-2222-222222222222', 'lubina', now(), 'subiendo') $$, 'guarda la marea');
select lives_ok($$ insert into catches (id, outing_id, species_id, caught_at) values (gen_random_uuid(), '22222222-2222-2222-2222-222222222222', 'lubina', now()) $$, 'la marea es opcional');
select throws_ok($$ update catches set tide = 'otra' $$, '23514', null, 'solo mareas conocidas');
update catches set tide = null where id = '33333333-3333-3333-3333-333333333333';
select is((select tide from catches where id = '33333333-3333-3333-3333-333333333333'), null, 'se puede vaciar');
select tests_logout();
select * from finish();
rollback;
