-- Run against a disposable database after applying the migration.
\set ON_ERROR_STOP on
begin;

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000001', true);
insert into public.food_requests (id, kitchen_name, food, quantity_grams, needed_by)
values ('10000000-0000-0000-0000-000000000001', 'Comedor de prueba', 'Arroz', 10000, current_date + 2);

select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000002', true);
insert into public.donations (id, request_id, business_name, quantity_grams, pickup_location, pickup_until)
values ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001',
        'Comercio A', 6000, 'Dirección de prueba A', now() + interval '1 day');

select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000003', true);
do $$
begin
  if exists (select from public.donations) then
    raise exception 'A donor can read donations from another donor';
  end if;
end
$$;
insert into public.donations (id, request_id, business_name, quantity_grams, pickup_location, pickup_until)
values ('20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001',
        'Comercio B', 4000, 'Dirección de prueba B', now() + interval '1 day');
do $$
begin
  update public.donations set received_at = now();
  if found then raise exception 'A donor can mark the donation as received'; end if;
end
$$;

select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000001', true);
do $$
begin
  if (select sum(quantity_grams) from public.donations) is distinct from 10000::bigint then
    raise exception 'The request owner cannot see the confirmed total';
  end if;
  update public.donations set received_at = now() where id = '20000000-0000-0000-0000-000000000001';
  if not found then raise exception 'The request owner cannot mark the donation as received'; end if;
  if (select sum(quantity_grams) from public.donations where received_at is not null) is distinct from 6000::bigint then
    raise exception 'The receipt was not recorded';
  end if;
  if not exists (
    select from pg_publication_tables where pubname = 'supabase_realtime'
      and schemaname = 'public' and tablename = 'donations'
  ) then
    raise exception 'Donations are missing from the Realtime publication';
  end if;
end
$$;

rollback;
