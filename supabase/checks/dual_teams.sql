-- Validación aislada sin conservar altas de prueba.
do $qa$
declare
  c uuid:=gen_random_uuid(); d uuid:=gen_random_uuid(); u uuid;
  v1 uuid:=gen_random_uuid(); v2 uuid:=gen_random_uuid(); a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid();
  ts timestamptz; rejected boolean;
begin
  if has_function_privilege('anon','public.nexo_assign_slot(uuid,uuid,uuid,uuid,timestamptz,integer,uuid)','EXECUTE')
     or not has_function_privilege('authenticated','public.nexo_assign_slot(uuid,uuid,uuid,uuid,timestamptz,integer,uuid)','EXECUTE')
     or has_table_privilege('authenticated','public.fleet_assignments','INSERT,UPDATE,DELETE')
     or not (select relrowsecurity from pg_class where oid='public.fleet_assignments'::regclass)
     then raise exception 'Revisar permisos'; end if;
  select user_id into strict u from public.memberships where role='admin' limit 1;
  begin
    insert into public.companies(id,name) values(c,'QA temporal');
    insert into public.memberships(company_id,user_id,role) values(c,u,'admin');
    insert into public.fleet_drivers(company_id,id,first_name,last_name) values(c,d,'QA','QA');
    insert into public.fleet_vehicles(company_id,id,type,plate) values
      (c,v1,'tractor','TEST1'),(c,v2,'truck','TEST2'),(c,a,'trailer','TEST3'),(c,b,'drawbar','TEST4');
    perform set_config('request.jwt.claim.sub',gen_random_uuid()::text,true);
    rejected:=false;
    begin perform public.nexo_assign_slot(c,d,v1,a,null,1,null); exception when raise_exception then rejected:=true; end;
    if not rejected then raise exception 'Fallo de aislamiento'; end if;
    perform set_config('request.jwt.claim.sub',u::text,true);
    perform public.nexo_assign_slot(c,d,v1,a,null,1,null);
    rejected:=false;
    begin perform public.nexo_assign_slot(c,d,v1,a,null,2,null); exception when raise_exception then rejected:=true; end;
    if not rejected then raise exception 'Unidad repetida'; end if;
    perform public.nexo_assign_slot(c,d,v2,b,null,2,null);
    if (select count(*) from public.fleet_assignments where company_id=c)<>2 then raise exception 'Falta un equipo'; end if;
    rejected:=false;
    begin perform public.nexo_assign(c,d,null,null,null); exception when raise_exception then rejected:=true; end;
    if not rejected then raise exception 'Cliente anterior'; end if;
    select started_at into strict ts from public.fleet_assignments where company_id=c and slot=1;
    perform public.nexo_assign_slot(c,d,null,null,ts,1,v1);
    if not exists(select 1 from public.fleet_assignments where company_id=c and slot=2 and vehicle_id=v2 and trailer_id=b)
      or not exists(select 1 from public.fleet_assignment_history where company_id=c and slot=1 and vehicle_id=v1)
      or exists(select 1 from public.fleet_assignments where company_id=c and slot=1) then raise exception 'Fallo de historial'; end if;
    raise sqlstate 'P0906' using message='Revertir datos QA';
  exception when sqlstate 'P0906' then null;
  end;
  if exists(select 1 from public.companies where id=c) then raise exception 'Quedaron datos QA'; end if;
end;
$qa$;
