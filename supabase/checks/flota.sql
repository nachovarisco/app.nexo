-- Se ejecuta después de 007. Los datos de ensayo se revierten en el mismo bloque.
do $qa$
declare
  c uuid:=gen_random_uuid(); u uuid; d uuid:=gen_random_uuid(); v uuid; s uuid; ts timestamptz;
  a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); z uuid:=gen_random_uuid();
  attach uuid:=gen_random_uuid(); blocked boolean; i integer;
begin
  if has_function_privilege('anon','public.nexo_save_service(uuid,uuid,uuid,integer,date,integer,text,text)','EXECUTE')
    or has_function_privilege('anon','public.nexo_remove_document(uuid,uuid,uuid,boolean)','EXECUTE')
    or has_table_privilege('authenticated','public.fleet_services','INSERT,UPDATE,DELETE')
    or has_table_privilege('authenticated','public.document_archive','UPDATE,DELETE')
    or not (select relrowsecurity from pg_class where oid='public.fleet_services'::regclass)
    then raise exception 'Revisar permisos'; end if;
  select user_id into strict u from public.memberships where role='admin' limit 1;
  begin
    insert into public.companies(id,name) values(c,'QA temporal');
    insert into public.memberships(company_id,user_id,role) values(c,u,'admin');
    insert into public.fleet_drivers(company_id,id,first_name,last_name) values(c,d,'QA','QA');
    perform set_config('request.jwt.claim.sub',u::text,true);
    for i in 1..4 loop
      insert into public.fleet_vehicles(company_id,type,plate) values(c,'truck','QA'||i) returning id into v;
      perform public.nexo_assign_slot(c,d,v,null,null,i,null);
    end loop;
    select started_at into strict ts from public.fleet_assignments where company_id=c and slot=4;
    perform public.nexo_assign_slot(c,d,null,null,ts,4,v);
    if (select count(*) from public.fleet_assignments where company_id=c)<>3 or
       not exists(select 1 from public.fleet_assignment_history where company_id=c and slot=4 and vehicle_id=v)
      then raise exception 'Fallo de asignación'; end if;
    s:=public.nexo_save_service(c,v,null,null,date '2025-01-01',null,null,'Filtros');
    perform public.nexo_save_service(c,v,s,1,date '2025-01-01',81000,'Filtros',null);
    if not exists(select 1 from public.fleet_services where id=s and revision=2 and approx_km=81000 and work_pending is null)
      then raise exception 'Fallo de service'; end if;
    blocked:=false;
    begin perform public.nexo_save_service(c,v,s,1,date '2025-01-02',0,'Otro',null);
    exception when raise_exception then blocked:=true; end;
    if not blocked then raise exception 'Revisión anterior'; end if;
    blocked:=false;
    begin perform public.nexo_save_service(c,v,null,null,date '2025-01-01',-1,'Otro',null);
    exception when raise_exception then blocked:=true; end;
    if not blocked then raise exception 'Km inválidos'; end if;
    insert into public.document_archive(company_id,id,owner_id,owner_type,owner_label,name,details,has_file)
      values(c,a,v,'vehicle','QA','QA','{"document_type":"RTO","files":[],"no_expiry":false,"expiry_date":"2025-01-01"}',false);
    insert into public.document_archive(company_id,id,owner_id,owner_type,owner_label,name,details,has_file,previous_id)
      values(c,b,v,'vehicle','QA','QA','{"document_type":"RTO","files":[],"no_expiry":false}',false,a);
    insert into public.document_archive(company_id,id,owner_id,owner_type,owner_label,name,details,has_file,previous_id)
      values(c,z,v,'vehicle','QA','QA','{"document_type":"RTO","files":[],"no_expiry":false}',false,b);
    -- Simular dos versiones con una misma página sin escribir en el bucket.
    update public.document_archive set has_file=true, details=details||jsonb_build_object('files',jsonb_build_array(jsonb_build_object('id',attach)))
      where company_id=c and id in (a,b);
    perform set_config('request.jwt.claim.sub',gen_random_uuid()::text,true);
    blocked:=false;
    begin perform public.nexo_remove_document(c,z,null,true); exception when raise_exception then blocked:=true; end;
    if not blocked or public.nexo_file_visible(c::text||'/'||attach) then raise exception 'Fallo de aislamiento documental'; end if;
    blocked:=false;
    begin perform public.nexo_save_service(c,v,s,2,date '2025-01-02',0,'Otro',null);
    exception when raise_exception then blocked:=true; end;
    if not blocked then raise exception 'Fallo de aislamiento service'; end if;
    perform set_config('request.jwt.claim.sub',u::text,true);
    blocked:=false;
    begin perform public.nexo_remove_document(c,b,null,true); exception when raise_exception then blocked:=true; end;
    if not blocked then raise exception 'Versión posterior'; end if;
    perform public.nexo_remove_document(c,b,z,false);
    if not exists(select 1 from public.document_archive where company_id=c and id=z and previous_id=a)
      or not public.nexo_file_visible(c::text||'/'||attach) then raise exception 'Vínculos'; end if;
    perform public.nexo_remove_document(c,z,null,true);
    if exists(select 1 from public.document_archive where company_id=c and (deleted_at is null or deleted_by is distinct from u))
      or public.nexo_file_visible(c::text||'/'||attach) then raise exception 'Baja incompleta'; end if;
    raise sqlstate 'P0907' using message='Revertir QA';
  exception when sqlstate 'P0907' then null;
  end;
  if exists(select 1 from public.companies where id=c) then raise exception 'Quedaron datos QA'; end if;
end;
$qa$;
