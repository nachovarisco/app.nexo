do $qa$
declare
 org uuid:=gen_random_uuid();u uuid;doc uuid:=gen_random_uuid();member uuid;code text;blocked boolean;unit uuid:=gen_random_uuid();
begin
 if has_table_privilege('anon','public.office_people','SELECT') or has_table_privilege('authenticated','public.office_activation','SELECT')
 or has_function_privilege('authenticated','public.nexo_bind(uuid,uuid)','EXECUTE')
 or has_table_privilege('authenticated','public.office_activity','INSERT,UPDATE,DELETE') then raise exception 'Permisos';end if;
 select user_id into strict u from public.memberships where role='admin' limit 1;
 begin
 insert into public.companies values(org,'Prueba');
 insert into public.memberships(user_id,company_id,role) values(u,org,'admin');
 perform set_config('request.jwt.claim.sub',u::text,true);
 set local role authenticated;
 perform public.nexo_manage_person(org,null,'new','Prueba','viewer');
 select id into strict member from public.office_people where company_id=org;
 perform public.nexo_manage_person(org,member,'role',null,'operator');
 code:=public.nexo_manage_person(org,member,'issue');
 if length(code)<>32 then raise exception 'Código';end if;
 perform public.nexo_manage_person(org,member,'disable');
 perform public.nexo_manage_person(org,member,'enable');
 insert into public.document_archive(company_id,id,owner_id,owner_type,owner_label,name,details,has_file)
 values(org,doc,org,'company','QA','ART','{"document_type":"ART","files":[],"no_expiry":true}',false);
 perform public.nexo_remove_document(org,doc,null,false);
 if not exists(select 1 from public.nexo_bin(org)) then raise exception 'Papelera';end if;
 perform public.nexo_restore(org,doc);
 if not exists(select 1 from public.document_archive where id=doc) or not exists(select 1 from public.office_activity where company_id=org and actor=u and action='Restauración') then raise exception 'Auditoría';end if;
 reset role;
 update public.memberships set role='operator' where company_id=org;
 set local role authenticated;
 insert into public.fleet_vehicles(company_id,id,plate,type) values(org,unit,'DEMO','tractor');
 perform public.nexo_save_service(org,unit,null,null,current_date-1,300,'Prueba',null);
 perform public.nexo_save_category(org,null,'Prueba',null);
 blocked:=false;
 begin perform public.nexo_manage_person(org,member,'disable');exception when raise_exception then blocked:=true;end;
 if not blocked then raise exception 'Operador administra';end if;
 reset role;
 update public.memberships set role='viewer' where company_id=org;
 set local role authenticated;
 update public.fleet_vehicles set model='ABC' where id=unit;
 if found or not exists(select 1 from public.fleet_vehicles where id=unit) then raise exception 'Consulta';end if;
 reset role;
 update public.memberships set role='admin',enabled=false where company_id=org;
 set local role authenticated;
 if exists(select 1 from public.fleet_vehicles where id=unit) or exists(select 1 from public.office_activity where company_id=org) then raise exception 'Baja';end if;
 blocked:=false;
 begin perform public.nexo_save_category(org,null,'Test',null);exception when raise_exception then blocked:=true;end;
 if not blocked then raise exception 'Baja con escritura';end if;
 reset role;
 raise sqlstate 'P0909' using message='Deshacer QA';
 exception when sqlstate 'P0909' then null;end;
 if exists(select 1 from public.companies where id=org) then raise exception 'Datos prueba';end if;
end $qa$;
