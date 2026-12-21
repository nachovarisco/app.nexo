-- Conserva las asignaciones y el historial original como equipo 1.
begin;
set local lock_timeout = '5s';
alter table public.fleet_assignments
  add column slot smallint not null default 1 check (slot in (1,2)),
  drop constraint fleet_assignments_pkey,
  add primary key(company_id,driver_id,slot);
alter table public.fleet_assignment_history
  add column slot smallint not null default 1 check(slot in (1,2));

create function public.nexo_assign_slot(company uuid,driver uuid,motor uuid,towed uuid,expected timestamptz,team_slot integer,prior uuid)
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
  if team_slot is null or team_slot not in (1,2) then raise exception 'Elegí el equipo 1 o 2.'; end if;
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


-- Los clientes antiguos no distinguen los dos equipos. Evitar cambios ambiguos.
create or replace function public.nexo_assign(company uuid,driver uuid,motor uuid,towed uuid,expected timestamptz)
returns void language plpgsql security definer set search_path='' as $$
declare current_motor uuid;
begin
  if not exists(select 1 from public.memberships m where m.company_id=company and m.user_id=auth.uid() and m.role='admin') then
    raise exception 'Se necesita acceso de administrador.';
  end if;
  perform 1 from public.fleet_drivers d where d.company_id=company and d.id=driver for update;
  if exists(select 1 from public.fleet_assignments a where a.company_id=company and a.driver_id=driver and a.slot=2) then
    raise exception 'Actualizá Nexo para elegir el equipo.';
  end if;
  select a.vehicle_id into current_motor from public.fleet_assignments a where a.company_id=company and a.driver_id=driver and a.slot=1;
  perform public.nexo_assign_slot(company,driver,motor,towed,expected,1,current_motor);
end;
$$;
notify pgrst,'reload schema';
commit;
