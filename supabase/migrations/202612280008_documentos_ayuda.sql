begin;
set local lock_timeout='5s';
create table public.document_categories (
  company_id uuid not null references public.companies, id uuid not null default gen_random_uuid(),
  name text not null check(length(btrim(name)) between 1 and 60),
  updated_by uuid not null, updated_at timestamptz not null default now(), primary key(company_id,id)
);
create unique index nexo_category_name on public.document_categories(company_id,lower(name));
alter table public.document_categories enable row level security;
revoke all on public.document_categories from public,anon,authenticated;
grant select on public.document_categories to authenticated;
create policy category_read on public.document_categories for select to authenticated using
  (company_id in (select m.company_id from public.memberships m where m.user_id=auth.uid()));
create function public.nexo_save_category(company uuid,category uuid,title text,previous text)
returns uuid language plpgsql security definer set search_path='' as $$
declare result uuid;
begin
  if not exists(select 1 from public.memberships m where m.user_id=auth.uid() and m.company_id=company and m.role='admin')
    then raise exception 'Se necesita acceso de administrador.'; end if;
  title:=btrim(regexp_replace(title,'[[:space:]]+',' ','g'));
  if title is null or length(title) not between 1 and 60 then raise exception 'Revisá el nombre de la categoría.'; end if;
  if category is null then
    insert into public.document_categories(company_id,name,updated_by) values(company,title,auth.uid()) returning id into result;
  else
    update public.document_categories set name=title,updated_by=auth.uid(),updated_at=clock_timestamp()
      where company_id=company and id=category and name=previous returning id into result;
    if not found then raise exception 'La categoría cambió. Actualizá la lista.'; end if;
  end if;
  return result;
end;
$$;
revoke all on function public.nexo_save_category(uuid,uuid,text,text) from public,anon;
grant execute on function public.nexo_save_category(uuid,uuid,text,text) to authenticated;

alter table public.document_archive drop constraint document_archive_owner_type_check,
  add check(owner_type in ('driver','vehicle','company')),
  add check(owner_type<>'company' or owner_id=company_id),
  add column category_id uuid,
  add foreign key(company_id,category_id) references public.document_categories(company_id,id);

-- Conservar las validaciones de la migración 004 y ampliar el titular.
create or replace function public.nexo_check_document() returns trigger language plpgsql set search_path='' as $$
declare
  issued date; expires date; f jsonb; total bigint:=0; actual bigint;
begin
  new.created_by:=auth.uid();
  new.created_at:=clock_timestamp();
  if new.owner_type='company' then
    select c.name into new.owner_label from public.companies c where c.id=new.company_id and c.id=new.owner_id;
  elsif new.owner_type='driver' then
    perform 1 from public.fleet_drivers where company_id=new.company_id and id=new.owner_id;
  else
    perform 1 from public.fleet_vehicles where company_id=new.company_id and id=new.owner_id;
  end if;
  if not found then raise exception 'La ficha no pertenece a esta empresa.'; end if;
  if new.previous_id is not null and not exists(
    select 1 from public.document_archive d where d.company_id=new.company_id and d.id=new.previous_id
      and d.owner_type=new.owner_type and d.owner_id=new.owner_id
  ) then raise exception 'La versión anterior no corresponde a esta ficha.'; end if;
  if length(trim(new.name)) not between 1 and 120 or coalesce(trim(new.details->>'document_type'),'')=''
    or jsonb_typeof(new.details->'files') is distinct from 'array' or jsonb_array_length(new.details->'files')>12
    or jsonb_typeof(new.details->'no_expiry') is distinct from 'boolean'
    then raise exception 'Revisá el documento y sus adjuntos.'; end if;
  if (new.details->>'issue_date') !~ '^[1-9][0-9]{3}-[0-9]{2}-[0-9]{2}$'
    or (new.details->>'expiry_date') !~ '^[1-9][0-9]{3}-[0-9]{2}-[0-9]{2}$' then raise exception 'Revisá las fechas.'; end if;
  issued:=(new.details->>'issue_date')::date;
  expires:=(new.details->>'expiry_date')::date;
  if issued>expires or ((new.details->>'no_expiry')::boolean and expires is not null) then raise exception 'Fechas incompatibles.'; end if;
  for f in select value from jsonb_array_elements(new.details->'files') loop
    select (s.metadata->>'size')::bigint into actual from storage.objects s where s.bucket_id='nexo-documentos'
      and s.name=new.company_id::text||'/'||(f->>'id')::uuid::text
      and (s.metadata->>'mimetype')=(f->>'mime') and (f->>'mime') in ('image/jpeg','image/png','image/webp','application/pdf');
    if actual is null or actual not between 1 and 10485760 or actual is distinct from (f->>'size')::bigint
      or coalesce(length(f->>'name'),0) not between 1 and 255 then raise exception 'Original privado inválido.'; end if;
    total:=total+actual;
  end loop;
  if total>31457280 then raise exception 'Máximo 30 MB por versión.'; end if;
  new.has_file:=total>0;
  return new;
end;
$$;

create table public.tour_progress (
  id uuid not null default gen_random_uuid() primary key, company_id uuid not null, user_id uuid not null,
  tour text not null check(tour in ('welcome','drivers','fleet','documents','services')),
  step integer not null check(step between 0 and 100), state text not null check(state in ('paused','done','skipped')),
  unique(company_id,user_id,tour), foreign key(user_id,company_id) references public.memberships(user_id,company_id) on delete cascade
);
alter table public.tour_progress enable row level security;
revoke all on public.tour_progress from public,anon,authenticated;
grant select,insert,update on public.tour_progress to authenticated;
create policy personal_progress on public.tour_progress for all to authenticated
  using (user_id=auth.uid() and company_id in (select m.company_id from public.memberships m where m.user_id=auth.uid()))
  with check (user_id=auth.uid() and company_id in (select m.company_id from public.memberships m where m.user_id=auth.uid()));
notify pgrst,'reload schema';
commit;
