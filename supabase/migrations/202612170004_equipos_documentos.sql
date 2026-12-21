-- Aplicar después de 202612130001 a 202612130003. No modifica los originales importados.
begin;
alter table public.fleet_drivers
  add column cuil text, add column email text, add column address text,
  add column emergency text, add column birth_date date, add column hired_on date, add column notes text,
  add constraint driver_dates check(hired_on>=birth_date) not valid,
  add constraint driver_cuil check(cuil ~ '^[0-9]{11}$') not valid;
alter table public.fleet_vehicles
  add column year text, add column bodywork text, add column chassis text,
  add column engine text, add column axles text, add column capacity text, add column holder text, add column notes text,
  add constraint vehicle_year check(year ~ '^(19|20)[0-9]{2}$') not valid,
  add constraint vehicle_axles check(axles ~ '^[1-9][0-9]?$') not valid,
  add constraint vehicle_kind check(type in ('truck','tractor','trailer','drawbar','other')) not valid;

alter table public.fleet_assignments
  add column trailer_id uuid,
  add column started_at timestamptz,
  add column created_by uuid,
  add unique(company_id,trailer_id),
  add foreign key(company_id,trailer_id) references public.fleet_vehicles(company_id,id);
-- Las asignaciones anteriores carecen de fecha de inicio verificable.
create table public.fleet_assignment_history(
  id uuid primary key default gen_random_uuid(), company_id uuid not null,
  driver_id uuid not null, vehicle_id uuid not null, trailer_id uuid,
  started_at timestamptz, ended_at timestamptz not null, created_by uuid, ended_by uuid not null,
  foreign key(company_id,driver_id) references public.fleet_drivers(company_id,id),
  foreign key(company_id,vehicle_id) references public.fleet_vehicles(company_id,id),
  foreign key(company_id,trailer_id) references public.fleet_vehicles(company_id,id)
);
alter table public.fleet_assignment_history enable row level security;
revoke all on public.fleet_assignment_history from public,anon,authenticated;
grant select on public.fleet_assignment_history to authenticated;
create policy history_read on public.fleet_assignment_history for select to authenticated
  using (company_id in(select company_id from public.memberships where user_id=auth.uid()));
revoke insert,update,delete on public.fleet_assignments from public,anon,authenticated;

create function public.nexo_assign(company uuid,driver uuid,motor uuid,towed uuid,expected timestamptz)
returns void language plpgsql security definer set search_path='' as $$
declare
  previous public.fleet_assignments%rowtype;
  motor_type text;
  driver_status text;
  stamp timestamptz;
begin
  if not exists(select 1 from public.memberships m where m.company_id=company and m.user_id=auth.uid() and m.role='admin') then
    raise exception 'Se necesita acceso de administrador.';
  end if;
  select d.status into driver_status from public.fleet_drivers d where d.company_id=company and d.id=driver for update;
  if not found or (driver_status='inactive' and motor is not null) then raise exception 'Revisá el chofer.'; end if;
  select * into previous from public.fleet_assignments a where a.company_id=company and a.driver_id=driver for update;
  if previous.started_at is distinct from expected then raise exception 'Actualizá la ficha antes de cambiar el equipo.'; end if;
  if motor is null and towed is not null then raise exception 'Falta el camión o tractor.'; end if;
  if motor is not null then
    select v.type into motor_type from public.fleet_vehicles v where v.company_id=company and v.id=motor for update;
    if not found or motor_type not in ('truck','tractor') then raise exception 'Unidad motriz no válida.'; end if;
    if towed is not null then
      perform 1 from public.fleet_vehicles v where v.company_id=company and v.id=towed and
        v.type=case when motor_type='truck' then 'drawbar' else 'trailer' end for update;
      if not found then raise exception 'Revisá el tipo de segunda unidad.'; end if;
    end if;
  end if;
  if previous.vehicle_id is not distinct from motor and previous.trailer_id is not distinct from towed then return; end if;
  stamp:=clock_timestamp();
  if previous.vehicle_id is not null then
    insert into public.fleet_assignment_history(company_id,driver_id,vehicle_id,trailer_id,started_at,ended_at,created_by,ended_by)
      values(company,driver,previous.vehicle_id,previous.trailer_id,previous.started_at,stamp,previous.created_by,auth.uid());
    delete from public.fleet_assignments where company_id=company and driver_id=driver;
  end if;
  if motor is not null then
    insert into public.fleet_assignments(company_id,driver_id,vehicle_id,trailer_id,started_at,created_by)
      values(company,driver,motor,towed,stamp,auth.uid());
  end if;
end;
$$;
revoke all on function public.nexo_assign(uuid,uuid,uuid,uuid,timestamptz) from public,anon;
grant execute on function public.nexo_assign(uuid,uuid,uuid,uuid,timestamptz) to authenticated;

create function public.nexo_guard_fleet() returns trigger language plpgsql set search_path='' as $$
begin
  if new.company_id<>old.company_id or new.id<>old.id then raise exception 'No se puede trasladar una ficha.'; end if;
  if tg_table_name='fleet_drivers' then
    if new.status='inactive' and exists(select 1 from public.fleet_assignments a where a.company_id=old.company_id and a.driver_id=old.id)
      then raise exception 'Desvinculá primero el equipo.'; end if;
  elsif new.type<>old.type and exists(select 1 from public.fleet_assignments a where a.company_id=old.company_id and old.id in (a.vehicle_id,a.trailer_id))
    then raise exception 'Desvinculá primero la unidad.';
  end if;
  return new;
end;
$$;
create trigger guard_driver before update on public.fleet_drivers for each row execute function public.nexo_guard_fleet();
create trigger guard_vehicle before update on public.fleet_vehicles for each row execute function public.nexo_guard_fleet();

alter table public.document_archive
  add column previous_id uuid, add column created_at timestamptz, add column created_by uuid,
  add unique(company_id,previous_id),
  add foreign key(company_id,previous_id) references public.document_archive(company_id,id);
create function public.nexo_check_document() returns trigger language plpgsql set search_path='' as $$
declare
  issued date; expires date; f jsonb; total bigint:=0; actual bigint;
begin
  new.created_by:=auth.uid();
  new.created_at:=clock_timestamp();
  if new.owner_type='driver' then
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
create trigger check_private_document before insert on public.document_archive for each row execute function public.nexo_check_document();
commit;
