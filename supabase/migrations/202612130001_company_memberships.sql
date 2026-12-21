begin;

create table public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null check (btrim(name) <> '')
);

create table public.memberships (
  user_id uuid not null references auth.users(id) on delete cascade,
  company_id uuid not null references public.companies(id),
  role text not null check (role in ('admin', 'operator', 'maintenance', 'viewer')),
  primary key (user_id, company_id)
);

alter table public.companies enable row level security;
alter table public.memberships enable row level security;
revoke all on public.companies, public.memberships from public, anon, authenticated;
grant select on public.companies, public.memberships to authenticated;

create policy read_own_memberships on public.memberships
  for select to authenticated using (user_id = (select auth.uid()));
create policy read_member_companies on public.companies
  for select to authenticated using (exists (
    select 1 from public.memberships m
    where m.company_id = companies.id and m.user_id = (select auth.uid())
  ));

commit;
