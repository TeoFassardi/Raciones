begin;

create table public.food_requests (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid(),
  kitchen_name text not null check (length(trim(kitchen_name)) between 1 and 100),
  food text not null check (length(trim(food)) between 1 and 100),
  quantity_grams integer not null check (quantity_grams between 1 and 100000000),
  needed_by date not null,
  created_at timestamptz not null default now()
);

create table public.donations (
  id uuid primary key,
  request_id uuid not null references public.food_requests(id),
  donor_id uuid not null default auth.uid(),
  business_name text not null check (length(trim(business_name)) between 1 and 100),
  quantity_grams integer not null check (quantity_grams between 1 and 100000000),
  pickup_location text not null check (length(trim(pickup_location)) between 1 and 240),
  pickup_until timestamptz not null,
  received_at timestamptz,
  created_at timestamptz not null default now()
);

create index on public.food_requests (owner_id, created_at desc);
create index on public.donations (request_id, created_at, id);

alter table public.food_requests enable row level security;
alter table public.donations enable row level security;

revoke all on public.food_requests, public.donations from public, anon, authenticated;
grant select on public.food_requests, public.donations to authenticated;
grant insert (id, kitchen_name, food, quantity_grams, needed_by) on public.food_requests to authenticated;
grant insert (id, request_id, business_name, quantity_grams, pickup_location, pickup_until)
  on public.donations to authenticated;
grant update (received_at) on public.donations to authenticated;

create policy "Read requests" on public.food_requests for select to authenticated using (true);
create policy "Publish own requests" on public.food_requests for insert to authenticated
  with check (owner_id = (select auth.uid()));

create policy "Read own donations or donations to own requests"
  on public.donations for select to authenticated
  using (donor_id = (select auth.uid()) or exists (
    select from public.food_requests r
    where r.id = request_id and r.owner_id = (select auth.uid())
  ));

create policy "Confirm own donations" on public.donations for insert to authenticated
  with check (donor_id = (select auth.uid()) and received_at is null and exists (
    select from public.food_requests r
    where r.id = request_id and r.owner_id <> (select auth.uid())
      and pickup_until > now()
      and (pickup_until at time zone 'America/Argentina/Buenos_Aires')::date <= r.needed_by
  ));

create policy "Receive donations to own requests" on public.donations for update to authenticated
  using (received_at is null and exists (
    select from public.food_requests r
    where r.id = request_id and r.owner_id = (select auth.uid())
  ))
  with check (received_at is not null and exists (
    select from public.food_requests r
    where r.id = request_id and r.owner_id = (select auth.uid())
  ));

alter publication supabase_realtime add table public.donations;

commit;
