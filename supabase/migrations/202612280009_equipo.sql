begin;
set local lock_timeout='6s';

-- Mantener el catálogo existente. Las cuentas nuevas nacen sin acceso hasta la activación.
alter table public.memberships add column enabled boolean not null default true;
alter table public.memberships add column session_after timestamptz;
create function public.nexo_fresh(cutoff timestamptz) returns boolean language sql stable security definer set search_path='' as $body$
 select cutoff is null or exists(select 1 from auth.sessions s where s.user_id=auth.uid() and s.id=(auth.jwt()->>'session_id')::uuid and s.created_at>cutoff)
$body$;
revoke all on function public.nexo_fresh(timestamptz) from public,anon;
grant execute on function public.nexo_fresh(timestamptz) to authenticated;
alter policy read_own_memberships on public.memberships using(user_id=auth.uid() and enabled and public.nexo_fresh(session_after));
create function public.nexo_role(org uuid) returns text language sql stable security definer set search_path='' as $body$
 select role from public.memberships where company_id=org and user_id=auth.uid() and enabled and public.nexo_fresh(session_after)
$body$;
revoke all on function public.nexo_role(uuid) from public,anon;
grant execute on function public.nexo_role(uuid) to authenticated;
alter policy admin_write on public.fleet_drivers using(public.nexo_role(company_id) in ('admin','operator')) with check(public.nexo_role(company_id) in ('admin','operator'));
alter policy admin_write on public.fleet_vehicles using(public.nexo_role(company_id) in ('admin','operator')) with check(public.nexo_role(company_id) in ('admin','operator'));
alter policy nexo_document_import on public.document_archive with check(
 deleted_at is null and deleted_by is null and deleted_previous_id is null and public.nexo_role(company_id) in ('admin','operator'));
alter policy nexo_file_import on storage.objects with check(
 bucket_id='nexo-documentos' and name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}$' and
 split_part(name,'/',1) in (select company_id::text from public.memberships where user_id=auth.uid() and enabled and role in ('admin','operator')));
-- Las RPC con privilegios elevados deben verificar también la desactivación.
do $migrate$
declare f record; source text; changed text; n int:=0;
begin
 for f in select oid,proname from pg_proc where pronamespace='public'::regnamespace and proname in
  ('nexo_assign_slot','nexo_assign','nexo_save_service','nexo_remove_document','nexo_save_category','nexo_link_legacy','nexo_file_visible')
 loop
  source:=pg_get_functiondef(f.oid);
  if f.proname='nexo_file_visible' then
   changed:=replace(replace(source,'m.user_id=auth.uid()','m.enabled and m.user_id=auth.uid()'),'m.role=''admin''','m.role in (''admin'',''operator'')');
  else
   changed:=replace(source,'m.role=''admin''',case when f.proname='nexo_link_legacy' then 'm.enabled and m.role=''admin''' else 'm.enabled and m.role in (''admin'',''operator'')' end);
  end if;
  changed:=replace(changed,'m.enabled and','m.enabled and public.nexo_fresh(m.session_after) and');
  if changed=source or position('m.enabled' in changed)=0 then raise exception 'Revisar control de rol en %',f.proname; end if;
  execute changed;n:=n+1;
 end loop;
 if n<>7 then raise exception 'Revisar funciones de oficina';end if;
end $migrate$;

create table public.office_people(
 id uuid primary key default gen_random_uuid(), company_id uuid not null references public.companies,
 user_id uuid, handle text not null check(length(handle) between 2 and 40 and handle=lower(btrim(handle))),
 first_name text not null check(length(btrim(first_name)) between 1 and 50),
 last_name text not null default '' check(length(last_name)<=60),
 avatar text not null default 'verde' check(avatar in ('verde','azul','rojo','gris')),
 large_text boolean not null default false, notices boolean not null default true,
 assigned_role text not null default 'viewer' check(assigned_role in ('admin','operator','viewer')),
 enabled boolean not null default true, private_login boolean not null default false,
 unique(company_id,handle), unique(company_id,user_id),
 foreign key(user_id,company_id) references public.memberships(user_id,company_id)
);
create table public.office_directory(
 company_id uuid primary key references public.companies, institutional_email text not null unique check(institutional_email=lower(institutional_email))
);
create table public.office_activation(
 person uuid primary key references public.office_people(id), digest bytea not null, expires_at timestamptz not null
);
create table public.office_activity(
 id bigint generated always as identity primary key, company_id uuid not null references public.companies,
 actor uuid, actor_name text not null, occurred_at timestamptz not null default clock_timestamp(),
 area text not null, action text not null, record_id uuid, summary text, before_values jsonb, after_values jsonb
);
create index activity_company on public.office_activity(company_id,id desc);
create index activity_actor on public.office_activity(company_id,actor,id desc);
alter table public.office_people enable row level security;
alter table public.office_directory enable row level security;
alter table public.office_activation enable row level security;
alter table public.office_activity enable row level security;
revoke all on public.office_people,public.office_directory,public.office_activation,public.office_activity from public,anon,authenticated;
grant select on public.office_people,public.office_directory,public.office_activity to authenticated;
create policy own_profile on public.office_people for select to authenticated using(
 public.nexo_role(company_id)='admin' or (user_id=auth.uid() and enabled and public.nexo_role(company_id) is not null));
create policy my_directory on public.office_directory for select to authenticated using(public.nexo_role(company_id) is not null);
create policy my_activity on public.office_activity for select to authenticated using(
 public.nexo_role(company_id)='admin' or (actor=auth.uid() and public.nexo_role(company_id) is not null));

create function public.nexo_log_activity() returns trigger language plpgsql security definer set search_path='' as $body$
declare
 a jsonb:=to_jsonb(old); b jsonb:=to_jsonb(new); r jsonb:=coalesce(b,a);
 org uuid:=(r->>'company_id')::uuid; who uuid:=auth.uid(); author text;
 verb text:=case tg_op when 'INSERT' then 'Creación' when 'DELETE' then 'Desvinculación' else 'Modificación' end;
 caption text; keep text[]; fields text[];
begin
 select trim(first_name||' '||last_name) into author from public.office_people where company_id=org and user_id=who;
 caption:=case tg_table_name when 'fleet_drivers' then concat_ws(' ',r->>'first_name',r->>'last_name')
 when 'fleet_vehicles' then coalesce(r->>'plate',r->>'internal_number')
 when 'office_people' then r->>'handle'
 when 'document_archive' then concat_ws(' · ',r->>'name',r->>'owner_label')
 when 'document_categories' then r->>'name'
 else (select coalesce(plate,internal_number) from public.fleet_vehicles where company_id=org and id=(r->>'vehicle_id')::uuid) end;
 if tg_table_name='document_archive' then
  if tg_op='INSERT' then
   verb:=case b->'details'->>'action' when 'renew' then 'Renovación' when 'edit' then 'Corrección' else 'Carga' end;
   if b->>'previous_id' is not null then select to_jsonb(d) into a from public.document_archive d where d.company_id=org and d.id=(b->>'previous_id')::uuid;end if;
  elsif b->>'deleted_at' is not null then verb:='Envío a papelera';
  elsif a->>'deleted_at' is not null then verb:='Restauración';
  else verb:='Vinculación de versiones';end if;
  if a is not null then a:=(a-'details')||jsonb_build_object('vencimiento',a->'details'->>'expiry_date','tipo',a->'details'->>'document_type');end if;
  if b is not null then b:=(b-'details')||jsonb_build_object('vencimiento',b->'details'->>'expiry_date','tipo',b->'details'->>'document_type');end if;
 elsif tg_op='UPDATE' and b->>'status' is distinct from a->>'status' then
  verb:=case when b->>'status'='inactive' then 'Archivo' else 'Reactivación' end;
 elsif tg_table_name='office_people' and tg_op='UPDATE' then
  verb:=case when a->>'enabled'<>b->>'enabled' then case when (b->>'enabled')::boolean then 'Reactivación' else 'Desactivación' end
   when a->>'assigned_role'<>b->>'assigned_role' then 'Cambio de permisos'
   when a->>'user_id' is distinct from b->>'user_id' then 'Activación de acceso' else 'Perfil' end;
 end if;
 select array_agg(k) into fields from jsonb_object_keys(coalesce(a,'{}')||coalesce(b,'{}')) as k where a->k is distinct from b->k;
 if fields is null then return null;end if;
 keep:=array['plate','internal_number','brand','model','year','type','bodywork','status','vencimiento','tipo','name','assigned_role','enabled','service_date','approx_km','slot','notices','large_text','avatar','has_file'];
 insert into public.office_activity(company_id,actor,actor_name,area,action,record_id,summary,before_values,after_values)
 values(org,who,coalesce(author,'Sistema'),tg_table_name,verb,coalesce(r->>'id',r->>'driver_id')::uuid,caption,
 (select jsonb_object_agg(k,a->k) from unnest(fields) k where k=any(keep) and a?k),
 (select jsonb_object_agg(k,b->k) from unnest(fields) k where k=any(keep) and b?k));
 return null;
end $body$;
revoke all on function public.nexo_log_activity() from public,anon,authenticated;
do $body$ declare t text;begin
 foreach t in array array['fleet_drivers','fleet_vehicles','fleet_assignments','fleet_services','document_archive','document_categories','office_people'] loop
 execute format('create trigger activity after insert or update or delete on public.%I for each row execute function public.nexo_log_activity()',t);
 end loop;
end $body$;

create function public.nexo_profile(org uuid,first text,last text,color text,large boolean,reminders boolean)
returns void language plpgsql security definer set search_path='' as $body$
begin
 if nullif(trim(last),'') is null then raise exception 'Completá tu apellido.';end if;
 update public.office_people set first_name=trim(first),last_name=trim(last),avatar=color,large_text=large,notices=reminders
 where company_id=org and user_id=auth.uid() and enabled and public.nexo_role(org) is not null;
 if not found then raise exception 'Sin acceso al perfil.';end if;
end $body$;

create function public.nexo_manage_person(org uuid,person uuid,command text,login text default null,permission text default null)
returns text language plpgsql security definer set search_path='' as $body$
declare p public.office_people%rowtype; code text; active boolean;
begin
 perform 1 from public.companies where id=org for update;
 if public.nexo_role(org) is distinct from 'admin' then raise exception 'Se necesita administración principal.'; end if;
 if command='new' then
  if trim(login)!~'^[a-zA-Z0-9_.-]{2,40}$' then raise exception 'Usá de 2 a 40 letras, números, puntos o guiones.';end if;
  insert into public.office_people(company_id,handle,first_name,assigned_role) values(org,lower(trim(login)),initcap(trim(login)),permission);
  return null;
 end if;
 select * into strict p from public.office_people where company_id=org and id=person for update;
 if p.user_id=auth.uid() or p.private_login then raise exception 'No se puede cambiar este acceso desde aquí.'; end if;
 if command='issue' and p.enabled then
  code:=replace(gen_random_uuid()::text,'-','');
  insert into public.office_activation values(p.id,sha256(convert_to(code,'utf8')),now()+interval '30 minutes')
    on conflict on constraint office_activation_pkey do update set digest=excluded.digest,expires_at=excluded.expires_at;
  insert into public.office_activity(company_id,actor,actor_name,area,action,record_id,summary)
   select org,auth.uid(),first_name,'office_people','Emisión de código',person,p.handle from public.office_people where company_id=org and user_id=auth.uid();
  return code;
 elsif command='role' then
  update public.office_people set assigned_role=permission where id=p.id;
  update public.memberships set role=permission where company_id=org and user_id=p.user_id;
 elsif command in ('disable','enable') then
  active:=command='enable';
  update public.office_people set enabled=active where id=p.id;
  update public.memberships set enabled=active,session_after=clock_timestamp() where company_id=org and user_id=p.user_id;
 else raise exception 'Operación no disponible.';end if;
 delete from public.office_activation x where x.person=p.id;
 return null;
end $body$;

-- El directorio revela sólo los alias de ingreso. No publica apellidos, correos personales ni permisos.
create function public.nexo_login_options(mail text) returns table(alias text,identifier uuid)
language sql stable security definer set search_path='' as $body$
 select p.handle,p.id from public.office_directory d join public.office_people p using(company_id)
 where d.institutional_email=lower(trim(mail)) and p.enabled and not p.private_login order by 1
$body$;

-- Solo la función de servidor puede consumir códigos de uso único y vincular Auth.
create function public.nexo_consume(person uuid,code text) returns uuid language plpgsql security definer set search_path='' as $body$
declare p public.office_people%rowtype;
begin
 select * into strict p from public.office_people where id=person and enabled and not private_login for update;
 delete from public.office_activation c where c.person=p.id and c.expires_at>now() and c.digest=sha256(convert_to(code,'utf8'));
 if not found then raise exception 'Código incorrecto o vencido.';end if;
 if p.user_id is not null then
  update public.memberships set enabled=false,session_after=clock_timestamp() where company_id=p.company_id and user_id=p.user_id;
 end if;
 return p.user_id;
end $body$;
create function public.nexo_bind(person uuid,account uuid) returns void language plpgsql security definer set search_path='' as $body$
declare p public.office_people%rowtype;
begin
 select * into strict p from public.office_people where id=person and enabled and not private_login for update;
 if (p.user_id is not null and p.user_id<>account) or not exists(
 select 1 from auth.users where id=account and email=person::text||'@perfiles.invalid' and email_confirmed_at is not null)
 then raise exception 'Identidad incorrecta.';end if;
 insert into public.memberships(user_id,company_id,role,enabled) values(account,p.company_id,p.assigned_role,true)
 on conflict(user_id,company_id) do update set enabled=true,role=p.assigned_role,session_after=clock_timestamp();
 update public.office_people set user_id=account where id=p.id;
 insert into public.office_activity(company_id,actor,actor_name,area,action,record_id,summary)
 values(p.company_id,account,p.first_name,'office_people','Configuración de acceso',p.id,p.handle);
end $body$;
revoke all on function public.nexo_consume(uuid,text),public.nexo_bind(uuid,uuid) from public,anon,authenticated;
grant execute on function public.nexo_consume(uuid,text),public.nexo_bind(uuid,uuid) to service_role;
revoke all on function public.nexo_login_options(text) from public;
grant execute on function public.nexo_login_options(text) to anon,authenticated;
revoke all on function public.nexo_manage_person(uuid,uuid,text,text,text),public.nexo_profile(uuid,text,text,text,boolean,boolean) from public,anon;
grant execute on function public.nexo_manage_person(uuid,uuid,text,text,text),public.nexo_profile(uuid,text,text,text,boolean,boolean) to authenticated;

create function public.nexo_bin(org uuid) returns table(id uuid,name text,owner_label text,deleted_at timestamptz)
language sql security definer set search_path='' as $body$
 select d.id,d.name,d.owner_label,d.deleted_at from public.document_archive d where d.company_id=org and d.deleted_at is not null and public.nexo_role(org)='admin' order by d.deleted_at desc
$body$;
create function public.nexo_restore(org uuid,item uuid) returns void language plpgsql security definer set search_path='' as $body$
declare d public.document_archive%rowtype; prev uuid;
begin
 if public.nexo_role(org) is distinct from 'admin' then raise exception 'Se necesita administración principal.';end if;
 perform 1 from public.companies where id=org for update;
 select * into strict d from public.document_archive where company_id=org and id=item and deleted_at is not null for update;
 prev:=d.deleted_previous_id;
 if prev is not null and (not exists(select 1 from public.document_archive where company_id=org and id=prev and deleted_at is null)
 or exists(select 1 from public.document_archive where company_id=org and previous_id=prev))
 then raise exception 'Recuperá primero la versión anterior o revisá la renovación existente.';end if;
 if exists(select 1 from public.document_archive x where x.company_id=org and x.owner_id=d.owner_id and x.owner_type=d.owner_type and x.deleted_at is null
  and x.details->>'document_type'=d.details->>'document_type' and x.name=d.name and x.id is distinct from prev
  and not exists(select 1 from public.document_archive y where y.company_id=org and y.previous_id=x.id))
 then raise exception 'Ya hay una versión activa. Revisá el historial antes de recuperar.';end if;
 update public.document_archive set previous_id=prev,deleted_at=null,deleted_by=null,deleted_previous_id=null where company_id=org and id=item;
end $body$;
revoke all on function public.nexo_bin(uuid),public.nexo_restore(uuid,uuid) from public,anon;
grant execute on function public.nexo_bin(uuid),public.nexo_restore(uuid,uuid) to authenticated;
alter table public.tour_progress drop constraint tour_progress_tour_check,
 add check(tour in ('welcome','drivers','fleet','documents','services','addDriver','addVehicle','addDocument','renew','company','filters','card','correct','remove'));
notify pgrst,'reload schema';
commit;
