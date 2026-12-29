do $qa$
declare
 org uuid:=gen_random_uuid(); owner_id uuid; account uuid:=gen_random_uuid();
 sid uuid:=gen_random_uuid(); sid2 uuid:=gen_random_uuid(); team uuid:=gen_random_uuid();
 p1 uuid:=gen_random_uuid();p2 uuid:=gen_random_uuid();r jsonb; secret jsonb; blocked boolean:=false;
begin
 select user_id into strict owner_id from public.office_people where private_login and enabled limit 1;
 begin
 insert into public.companies values(org,'Prueba compartida');
 insert into public.memberships(user_id,company_id,role) values(owner_id,org,'admin');
 insert into public.office_people(company_id,user_id,handle,first_name,assigned_role,private_login)
 values(org,owner_id,'admin','Demo','admin',true);
 insert into public.office_directory values(org,'demo@equipo.invalid');
 insert into public.office_people(company_id,id,handle,first_name,assigned_role,shared_login) values
  (org,team,'@oficina','Equipo','operator',true),(org,p1,'uno','Uno','admin',false),(org,p2,'dos','Dos','viewer',false);
 set local role anon;
 if (select count(*) from public.nexo_login_options('demo@equipo.invalid'))<>1 or
 (select identifier from public.nexo_login_options('demo@equipo.invalid'))<>team then raise exception 'Selector privado';end if;
 reset role;
 perform set_config('request.jwt.claim.sub',owner_id::text,true);
 set local role authenticated;
 secret:=public.nexo_team_key(org);
 if (secret->>'person')::uuid<>team then raise exception 'Acceso';end if;
 reset role;
 perform set_config('request.jwt.claim.sub','',true);
 insert into auth.users(id,email,email_confirmed_at) values(account,team::text||'@perfiles.invalid',now());
 insert into auth.sessions(id,user_id,created_at,updated_at) values(sid,account,now(),now()),(sid2,account,now(),now());
 set local role service_role;
 perform public.nexo_consume(team,secret->>'code');
 perform public.nexo_bind(team,account);
 reset role;
 perform set_config('request.jwt.claim.sub',account::text,true);
 perform set_config('request.jwt.claims',json_build_object('sub',account,'session_id',sid)::text,true);
 set local role authenticated;
 select * into strict r from public.nexo_workspaces();
 if jsonb_array_length(r->'choices')<>2 or r->>'profile' is not null or r->>'role'<>'operator' then raise exception 'Ingreso';end if;
 begin perform public.nexo_team_key(org);exception when raise_exception then blocked:=true;end;
 if not blocked or has_function_privilege('authenticated','public.nexo_manage_person(uuid,uuid,text,text,text)','execute') then raise exception 'Permisos';end if;
 perform public.nexo_choose(org,p1);
 select * into strict r from public.nexo_workspaces();
 if r->'profile'->>'id' is distinct from p1::text or r->>'role'<>'operator' then raise exception 'Elevación';end if;
 perform public.nexo_profile(org,'Uno','Ejemplo','azul',true,true);
 insert into public.tour_progress(company_id,user_id,profile_id,tour,step,state) values(org,account,p1,'renew',1,'paused');
 if not exists(select 1 from public.office_activity where selected_profile=p1 and actor=account) then raise exception 'Actor';end if;
 perform set_config('request.jwt.claims',json_build_object('sub',account,'session_id',sid2)::text,true);
 if public.nexo_identity(org) is not null then raise exception 'Sesiones';end if;
 perform public.nexo_choose(org,p2);
 if exists(select 1 from public.tour_progress) or exists(select 1 from public.office_activity where selected_profile=p1) then raise exception 'Progreso o actividad ajena';end if;
 insert into public.tour_progress(company_id,user_id,profile_id,tour,step,state) values(org,account,p2,'renew',2,'paused');
 perform public.nexo_choose(org,null);
 if public.nexo_identity(org) is not null then raise exception 'Salir';end if;
 perform set_config('request.jwt.claims',json_build_object('sub',account,'session_id',sid)::text,true);
 if (select step from public.tour_progress) is distinct from 1 then raise exception 'Retomar';end if;
 perform set_config('request.jwt.claim.sub',owner_id::text,true);
 perform set_config('request.jwt.claims',json_build_object('sub',owner_id)::text,true);
 perform public.nexo_team_edit(org,p1,'disable');
 perform public.nexo_team_edit(org,team,'role',null,'viewer');
 perform set_config('request.jwt.claim.sub',account::text,true);
 perform set_config('request.jwt.claims',json_build_object('sub',account,'session_id',sid)::text,true);
 if public.nexo_identity(org) is not null or public.nexo_role(org)<>'viewer' then raise exception 'Baja';end if;
 reset role;
 raise sqlstate 'P0910' using message='Deshacer prueba';
 exception when sqlstate 'P0910' then null;end;
 if exists(select 1 from public.companies where id=org) then raise exception 'Ensayo persistente';end if;
end $qa$;
