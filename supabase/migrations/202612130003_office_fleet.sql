begin;
create table public.fleet_drivers (
 company_id uuid not null references public.companies, id uuid not null default gen_random_uuid(),
 first_name text not null check(trim(first_name)<>''), last_name text not null check(trim(last_name)<>''),
 dni text, phone text, status text not null default 'available', created_at timestamptz not null default now(),
 primary key(company_id,id), unique(company_id,dni)
);
create table public.fleet_vehicles (
 company_id uuid not null references public.companies, id uuid not null default gen_random_uuid(),
 internal_number text, plate text, type text not null, brand text, model text, status text default 'available',
 created_at timestamptz not null default now(), primary key(company_id,id),
 check(coalesce(trim(plate),'')<>'' or coalesce(trim(internal_number),'')<>''), unique(company_id,plate), unique(company_id,internal_number)
);
create table public.fleet_assignments (
 company_id uuid not null, driver_id uuid not null, vehicle_id uuid not null,
 primary key(company_id,driver_id), unique(company_id,vehicle_id),
 foreign key(company_id,driver_id) references public.fleet_drivers(company_id,id),
 foreign key(company_id,vehicle_id) references public.fleet_vehicles(company_id,id)
);
do $$
declare t text;
begin
 foreach t in array array['fleet_drivers','fleet_vehicles','fleet_assignments'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from public, anon, authenticated',t);
 execute format('grant select, insert, update on public.%I to authenticated',t);
 execute format('create policy member_read on public.%I for select to authenticated using (company_id in (select company_id from public.memberships where user_id=auth.uid()))',t);
 execute format('create policy admin_write on public.%I for all to authenticated using (company_id in (select company_id from public.memberships where user_id=auth.uid() and role=''admin'')) with check (company_id in (select company_id from public.memberships where user_id=auth.uid() and role=''admin''))',t);
 end loop;
end $$;
grant delete on public.fleet_assignments to authenticated;
commit;
