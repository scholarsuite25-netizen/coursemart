-- NEW, dedicated learning project only. Review before applying. No production migration.
-- Read-only policies; trusted server must implement validated writes and settlement separately.
create table public.products (
  id uuid primary key default gen_random_uuid(), name text not null,
  type text not null check(type in ('physical','digital')),
  price_minor bigint not null check(price_minor >= 0), active boolean not null default false
);
create table public.orders (
  id uuid primary key default gen_random_uuid(), owner_id uuid not null references auth.users(id),
  reference text unique not null, total_minor bigint not null check(total_minor >= 0),
  currency text not null default 'NGN', status text not null default 'pending' check(status in ('pending','paid','failed','refunded')),
  created_at timestamptz not null default now()
);
create table public.order_items (
  id uuid primary key default gen_random_uuid(), order_id uuid not null references public.orders(id),
  product_id uuid not null references public.products(id), quantity integer not null check(quantity between 1 and 20),
  unit_price_minor bigint not null check(unit_price_minor >= 0), unique(order_id,product_id)
);
create table public.fulfilments (
  id uuid primary key default gen_random_uuid(), order_id uuid not null references public.orders(id),
  type text not null check(type in ('physical','digital')), status text not null default 'pending', unique(order_id,type)
);
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.fulfilments enable row level security;
revoke all on public.products,public.orders,public.order_items,public.fulfilments from anon,authenticated;
grant select on public.products to anon,authenticated;
grant select on public.orders,public.order_items,public.fulfilments to authenticated;
create policy catalogue_active on public.products for select to anon,authenticated using (active);
create policy own_orders on public.orders for select to authenticated using ((select auth.uid())=owner_id);
create policy own_items on public.order_items for select to authenticated using (exists(select 1 from public.orders o where o.id=order_id and o.owner_id=(select auth.uid())));
create policy own_fulfilments on public.fulfilments for select to authenticated using (exists(select 1 from public.orders o where o.id=order_id and o.owner_id=(select auth.uid())));
insert into public.products(name,type,price_minor,active) values ('Digital Prompt Guide','digital',200000,true),('Printed Workbook','physical',500000,true);
-- No anonymous or authenticated writes granted. Never give browser service-role credentials.
-- Use provider SDK with two actual test sessions to verify owner-only reads; SQL editor owner bypasses RLS.
