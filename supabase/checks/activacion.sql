-- Prueba transaccional sin credenciales. Sólo en el editor de la base.
begin;
do $checks$
declare
 org uuid:=gen_random_uuid(); person_id uuid:=gen_random_uuid(); u uuid:=gen_random_uuid();
 supervisor uuid; secret text; rejected boolean:=false;
begin
 select user_id into strict supervisor from public.memberships where role='admin' and enabled limit 1;
 insert into public.companies values(org,'Ensayo aislado');
 insert into public.memberships(user_id,company_id,role) values(supervisor,org,'admin');
 insert into public.office_people(company_id,id,handle,first_name,assigned_role) values(org,person_id,'demo','Demo','viewer');
 perform set_config('request.jwt.claim.sub',supervisor::text,true);
 set local role authenticated;
 secret:=public.nexo_manage_person(org,person_id,'issue');
 reset role;
 set local role service_role;
 if public.nexo_consume(person_id,secret) is not null then raise exception 'Cuenta existente';end if;
 begin
  perform public.nexo_consume(person_id,secret);
 exception when raise_exception then rejected:=true;end;
 if not rejected then raise exception 'Doble uso';end if;
 reset role;
 insert into auth.users(id,email,email_confirmed_at) values(u,person_id::text||'@perfiles.invalid',now());
 set local role service_role;
 perform public.nexo_bind(person_id,u);
 reset role;
 perform set_config('request.jwt.claim.sub',u::text,true);
 set local role authenticated;
 if public.nexo_role(org) is distinct from 'viewer' then raise exception 'Rol incorrecto';end if;
 perform public.nexo_profile(org,'Demo','Prueba','azul',true,false);
 insert into public.tour_progress(user_id,company_id,tour,step,state) values(u,org,'renew',2,'paused');
 if (select count(*) from public.tour_progress)<>1 or exists(select 1 from public.office_activity where actor is distinct from u)
 or exists(select 1 from public.fleet_vehicles) or exists(select 1 from public.document_archive)
 or exists(select 1 from storage.objects where bucket_id='nexo-documentos')
 then raise exception 'Aislamiento';end if;
 reset role;
 perform set_config('request.jwt.claim.sub',supervisor::text,true);
 set local role authenticated;
 if exists(select 1 from public.tour_progress where company_id=org) then raise exception 'Progreso ajeno';end if;
 secret:=public.nexo_manage_person(org,person_id,'issue');
 reset role;
 set local role service_role;
 if public.nexo_consume(person_id,secret) is distinct from u then raise exception 'Cuenta de recuperación';end if;
 perform public.nexo_bind(person_id,u);
 reset role;
 perform set_config('request.jwt.claim.sub',u::text,true);
 set local role authenticated;
 if public.nexo_role(org) is not null then raise exception 'Sesión anterior';end if;
 reset role;
end $checks$;
rollback;
