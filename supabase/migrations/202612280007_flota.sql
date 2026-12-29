-- Viene después de 006. Las posiciones existentes conservan su identidad.
begin;
set local lock_timeout='5s';
alter table public.fleet_assignments drop constraint fleet_assignments_slot_check,
  alter column slot type integer, add check(slot>0);
alter table public.fleet_assignment_history drop constraint fleet_assignment_history_slot_check,
  alter column slot type integer, add check(slot>0);
create or replace function public.nexo_assign_slot(company uuid,driver uuid,motor uuid,towed uuid,expected timestamptz,team_slot integer,prior uuid)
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
  if team_slot is null or team_slot<1 then raise exception 'Equipo inválido.'; end if;
  select * into previous from public.fleet_assignments a where a.company_id=company and a.driver_id=driver and a.slot=team_slot for update;
  if previous.vehicle_id is distinct from prior or previous.started_at is distinct from expected then raise exception 'Actualizá la ficha antes de cambiar el equipo.'; end if;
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
  if exists(select 1 from public.fleet_assignments a where a.company_id=company
      and (a.driver_id<>driver or a.slot<>team_slot) and (a.vehicle_id=motor or a.trailer_id=towed)) then
    raise exception 'Una de las unidades ya pertenece a otro equipo.';
  end if;
  stamp:=clock_timestamp();
  if previous.vehicle_id is not null then
    insert into public.fleet_assignment_history(company_id,driver_id,vehicle_id,trailer_id,started_at,ended_at,created_by,ended_by,slot)
      values(company,driver,previous.vehicle_id,previous.trailer_id,previous.started_at,stamp,previous.created_by,auth.uid(),team_slot);
    delete from public.fleet_assignments where company_id=company and driver_id=driver and slot=team_slot;
  end if;
  if motor is not null then
    insert into public.fleet_assignments(company_id,driver_id,vehicle_id,trailer_id,started_at,created_by,slot)
      values(company,driver,motor,towed,stamp,auth.uid(),team_slot);
  end if;
end;
$$;
revoke all on function public.nexo_assign_slot(uuid,uuid,uuid,uuid,timestamptz,integer,uuid) from public,anon;
grant execute on function public.nexo_assign_slot(uuid,uuid,uuid,uuid,timestamptz,integer,uuid) to authenticated;


-- Los clientes antiguos no distinguen equipos simultáneos. Evitar cambios ambiguos.
create or replace function public.nexo_assign(company uuid,driver uuid,motor uuid,towed uuid,expected timestamptz)
returns void language plpgsql security definer set search_path='' as $$
declare current_motor uuid;
begin
  if not exists(select 1 from public.memberships m where m.company_id=company and m.user_id=auth.uid() and m.role='admin') then
    raise exception 'Se necesita acceso de administrador.';
  end if;
  perform 1 from public.fleet_drivers d where d.company_id=company and d.id=driver for update;
  if exists(select 1 from public.fleet_assignments a where a.company_id=company and a.driver_id=driver and a.slot<>1) then
    raise exception 'Actualizá Nexo para elegir el equipo.';
  end if;
  select a.vehicle_id into current_motor from public.fleet_assignments a where a.company_id=company and a.driver_id=driver and a.slot=1;
  perform public.nexo_assign_slot(company,driver,motor,towed,expected,1,current_motor);
end;
$$;

-- Las fichas importadas se usan directamente, conservando los archivados.
update public.fleet_drivers set status='available' where status='pending';
update public.fleet_vehicles set status='available' where status='pending';
alter table public.fleet_drivers add constraint driver_no_pending check(status<>'pending');
alter table public.fleet_vehicles add constraint vehicle_no_pending check(status<>'pending');

create table public.fleet_services (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null, vehicle_id uuid not null, service_date date not null,
  approx_km integer check(approx_km between 0 and 999999999),
  work_done text check(length(work_done) between 1 and 1500),
  work_pending text check(length(work_pending) between 1 and 1500),
  check(work_done is not null or work_pending is not null),
  revision integer not null default 1, created_by uuid not null, updated_by uuid not null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  foreign key(company_id,vehicle_id) references public.fleet_vehicles(company_id,id)
);
create index fleet_services_unit on public.fleet_services(company_id,vehicle_id,service_date);
alter table public.fleet_services enable row level security;
revoke all on public.fleet_services from public,anon,authenticated;
grant select on public.fleet_services to authenticated;
create policy nexo_service_read on public.fleet_services for select to authenticated using
  (company_id in (select m.company_id from public.memberships m where m.user_id=auth.uid()));

create function public.nexo_save_service(company uuid,unit_id uuid,service_id uuid,expected_revision integer,
  performed_on date,km integer,done_text text,pending_text text)
returns uuid language plpgsql security definer set search_path='' as $$
declare result uuid;
begin
  if not exists(select 1 from public.memberships m where m.user_id=auth.uid() and m.company_id=company and m.role='admin')
    then raise exception 'Se necesita acceso de administrador.'; end if;
  if not exists(select 1 from public.fleet_vehicles v where v.company_id=company and v.id=unit_id)
    then raise exception 'Revisá la unidad.'; end if;
  if performed_on is null or performed_on not between date '1000-01-01' and (now() at time zone 'America/Argentina/Buenos_Aires')::date
    or km not between 0 and 999999999 then raise exception 'Revisá la fecha y los kilómetros.'; end if;
  done_text:=nullif(btrim(done_text,E' \t\n\r'),'');
  pending_text:=nullif(btrim(pending_text,E' \t\n\r'),'');
  if (done_text is null and pending_text is null) or length(done_text)>1500 or length(pending_text)>1500
    then raise exception 'Revisá los trabajos realizados y pendientes.'; end if;
  if service_id is null then
    insert into public.fleet_services(company_id,vehicle_id,service_date,approx_km,work_done,work_pending,created_by,updated_by)
      values(company,unit_id,performed_on,km,done_text,pending_text,auth.uid(),auth.uid()) returning id into result;
  else
    update public.fleet_services set service_date=performed_on,approx_km=km,work_done=done_text,work_pending=pending_text,
      updated_at=clock_timestamp(),updated_by=auth.uid(),revision=revision+1
      where id=service_id and company_id=company and vehicle_id=unit_id and revision=expected_revision returning id into result;
    if not found then raise exception 'El service cambió o no existe. Actualizá la ficha.'; end if;
  end if;
  return result;
end;
$$;
revoke all on function public.nexo_save_service(uuid,uuid,uuid,integer,date,integer,text,text) from public,anon;
grant execute on function public.nexo_save_service(uuid,uuid,uuid,integer,date,integer,text,text) to authenticated;

-- Baja lógica. La referencia anterior se guarda aparte para liberar la clave única.
alter table public.document_archive add column deleted_at timestamptz, add column deleted_by uuid,
  add column deleted_previous_id uuid;
alter policy nexo_document_read on public.document_archive using
  (deleted_at is null and company_id in (select m.company_id from public.memberships m where m.user_id=auth.uid()));
alter policy nexo_document_import on public.document_archive with check
  (deleted_at is null and deleted_by is null and deleted_previous_id is null and
   company_id in (select m.company_id from public.memberships m where m.user_id=auth.uid() and m.role='admin'));

-- Cierra la carrera entre eliminar, renovar y vincular el catálogo anterior.
create function public.nexo_live_previous() returns trigger language plpgsql security definer set search_path='' as $$
begin
  if new.previous_id is not null then
    perform 1 from public.document_archive d where d.company_id=new.company_id and d.id=new.previous_id
      and d.owner_id=new.owner_id and d.owner_type=new.owner_type and d.deleted_at is null for share;
    if not found or new.deleted_at is not null then raise exception 'La versión ya no está disponible.'; end if;
  end if;
  return new;
end;
$$;
revoke all on function public.nexo_live_previous() from public,anon,authenticated;
create trigger live_previous before insert or update of previous_id on public.document_archive
  for each row execute function public.nexo_live_previous();

create function public.nexo_remove_document(company uuid,document_id uuid,next_id uuid,remove_all boolean)
returns void language plpgsql security definer set search_path='' as $$
declare
  target public.document_archive%rowtype;
  child uuid;
  stamp timestamptz:=clock_timestamp();
begin
  if not exists(select 1 from public.memberships m where m.user_id=auth.uid() and m.company_id=company and m.role='admin')
    then raise exception 'Se necesita acceso de administrador.'; end if;
  select * into target from public.document_archive where company_id=company and id=document_id and deleted_at is null for update;
  if not found then raise exception 'Documento no encontrado.'; end if;
  select id into child from public.document_archive where company_id=company and previous_id=document_id and deleted_at is null for update;
  if child is distinct from next_id or (child is not null and remove_all) then
    raise exception 'El historial cambió. Actualizá la ficha.';
  end if;
  with recursive versions(id,previous_id) as (
    select target.id,target.previous_id
    union
    select d.id,d.previous_id from public.document_archive d join versions v on v.previous_id=d.id
      where remove_all and d.company_id=company and d.owner_type=target.owner_type and d.owner_id=target.owner_id and d.deleted_at is null
  )
  update public.document_archive set deleted_at=stamp,deleted_by=auth.uid(),deleted_previous_id=previous_id,previous_id=null
    where company_id=company and id in (select id from versions);
  if child is not null then
    update public.document_archive set previous_id=target.previous_id where company_id=company and id=child;
  end if;
end;
$$;
revoke all on function public.nexo_remove_document(uuid,uuid,uuid,boolean) from public,anon;
grant execute on function public.nexo_remove_document(uuid,uuid,uuid,boolean) to authenticated;

-- Permitir verificar una carga nueva antes del alta y conservar adjuntos compartidos.
-- Un original referenciado solo por versiones retiradas no se puede descargar.
create function public.nexo_file_visible(path text) returns boolean
language sql stable security definer set search_path='' as $$
  select exists (
    select 1 from public.memberships m where m.user_id=auth.uid() and m.company_id::text=split_part(path,'/',1)
      and (select coalesce(bool_or(d.deleted_at is null),m.role='admin')
           from public.document_archive d where d.company_id=m.company_id and d.has_file
             and (d.details->'files' @> jsonb_build_array(jsonb_build_object('id',split_part(path,'/',2)))
               or (not (d.details ? 'files') and d.id::text=split_part(path,'/',2))))
  );
$$;
revoke all on function public.nexo_file_visible(text) from public,anon;
grant execute on function public.nexo_file_visible(text) to authenticated;
alter policy nexo_file_read on storage.objects using (bucket_id='nexo-documentos' and public.nexo_file_visible(name));
notify pgrst,'reload schema';
commit;
