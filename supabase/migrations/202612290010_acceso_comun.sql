begin;
set local lock_timeout='6s';

-- Una identidad de acceso para la oficina. Los nombres son preferencias elegidas.
alter table public.office_people add column shared_login boolean not null default false,
 add constraint shared_office_role check(not shared_login or (not private_login and assigned_role in ('operator','viewer')));
create unique index one_team_login on public.office_people(company_id) where shared_login;
insert into public.office_people(company_id,handle,first_name,assigned_role,shared_login)
 select company_id,'@oficina','Oficina','operator',true from public.office_directory;

-- El identificador de la sesión procede del token firmado de Auth.
create table public.office_choice(
 session_id uuid not null references auth.sessions(id) on delete cascade,
 company_id uuid not null references public.companies, person_id uuid not null references public.office_people,
 primary key(session_id,company_id)
);
alter table public.office_choice enable row level security;
revoke all on public.office_choice from public,anon,authenticated;

create or replace function public.nexo_login_options(mail text) returns table(alias text,identifier uuid)
language sql stable security definer set search_path='' as $fn$
 select 'oficina'::text,p.id from public.office_directory d join public.office_people p using(company_id)
 where d.institutional_email=lower(trim(mail)) and p.enabled and p.shared_login
$fn$;

create function public.nexo_identity(org uuid) returns uuid
language sql stable security definer set search_path='' as $fn$
 select case when a.shared_login then (
  select p.id from public.office_choice s join public.office_people p on p.id=s.person_id and p.company_id=s.company_id
  where s.session_id=(auth.jwt()->>'session_id')::uuid and s.company_id=org
   and p.enabled and not p.shared_login and not p.private_login
 ) else a.id end from public.office_people a
 where a.company_id=org and a.user_id=auth.uid() and a.enabled and public.nexo_role(org) is not null
$fn$;

create function public.nexo_choose(org uuid, person uuid) returns void
language plpgsql security definer set search_path='' as $fn$
declare sid uuid:=(auth.jwt()->>'session_id')::uuid;
begin
 if public.nexo_role(org) is null or not exists(
  select 1 from public.office_people where company_id=org and user_id=auth.uid() and enabled and shared_login)
  or not exists(select 1 from auth.sessions where id=sid and user_id=auth.uid())
 then raise exception 'Volvé a ingresar a la oficina.';end if;
 if person is null then
  delete from public.office_choice where session_id=sid and company_id=org;
  return;
 end if;
 if not exists(select 1 from public.office_people where company_id=org and id=person and enabled and not shared_login and not private_login)
 then raise exception 'Perfil no disponible.';end if;
 insert into public.office_choice values(sid,org,person)
 on conflict(session_id,company_id) do update set person_id=excluded.person_id;
end $fn$;

create function public.nexo_workspaces() returns setof jsonb
language sql stable security definer set search_path='' as $fn$
 select jsonb_build_object('company_id',m.company_id,'name',c.name,'role',m.role,'shared',a.shared_login,
 'profile',case when p.id is null then null else to_jsonb(p)-'user_id'-'assigned_role' end,
 'choices',case when a.shared_login then coalesce((select jsonb_agg(jsonb_build_object('id',x.id,'first_name',x.first_name,
 'last_name',x.last_name,'avatar',x.avatar,'handle',x.handle) order by x.first_name,x.handle)
 from public.office_people x where x.company_id=m.company_id and x.enabled and not x.private_login and not x.shared_login),'[]'::jsonb) end)
 from public.memberships m join public.companies c on c.id=m.company_id
 join public.office_people a on a.user_id=m.user_id and a.company_id=m.company_id and a.enabled
 left join public.office_people p on p.id=public.nexo_identity(m.company_id) and p.company_id=m.company_id
 where m.user_id=auth.uid() and m.enabled and public.nexo_fresh(m.session_after)
 order by c.name,m.company_id
$fn$;

create or replace function public.nexo_profile(org uuid,first text,last text,color text,large boolean,reminders boolean)
returns void language plpgsql security definer set search_path='' as $fn$
begin
 if nullif(trim(last),'') is null then raise exception 'Completá tu apellido.';end if;
 update public.office_people set first_name=trim(first),last_name=trim(last),avatar=color,large_text=large,notices=reminders
 where company_id=org and id=public.nexo_identity(org) and enabled and not shared_login;
 if not found then raise exception 'Sin acceso al perfil.';end if;
end $fn$;

-- La actividad conserva la cuenta autenticada y distingue la identidad declarada.
alter table public.office_activity add column selected_profile uuid references public.office_people;
create function public.nexo_attribute() returns trigger language plpgsql security definer set search_path='' as $fn$
begin
 if new.actor=auth.uid() and exists(select 1 from public.office_people where company_id=new.company_id and user_id=new.actor and shared_login) then
  new.selected_profile:=public.nexo_identity(new.company_id);
  if new.selected_profile is null then raise exception 'Elegí tu perfil antes de guardar.'; end if;
  select trim(first_name||' '||last_name) into new.actor_name from public.office_people where id=new.selected_profile;
 end if;
 return new;
end $fn$;
revoke all on function public.nexo_attribute() from public,anon,authenticated;
create trigger author_profile before insert on public.office_activity for each row execute function public.nexo_attribute();
alter policy my_activity on public.office_activity using(public.nexo_role(company_id)='admin' or
 (actor=auth.uid() and public.nexo_role(company_id) is not null and (selected_profile is null or selected_profile=public.nexo_identity(company_id))));

alter table public.tour_progress add column profile_id uuid references public.office_people;
update public.tour_progress t set profile_id=p.id from public.office_people p where p.company_id=t.company_id and p.user_id=t.user_id;
alter table public.tour_progress drop constraint tour_progress_company_id_user_id_tour_key,
 add constraint progress_by_person unique(company_id,user_id,profile_id,tour);
alter policy personal_progress on public.tour_progress
 using(user_id=auth.uid() and profile_id=public.nexo_identity(company_id))
 with check(user_id=auth.uid() and profile_id=public.nexo_identity(company_id));

-- Altas, bajas y cambios de la clave del grupo requieren la administración privada.
create function public.nexo_team_key(org uuid) returns jsonb language plpgsql security definer set search_path='' as $fn$
declare target uuid;
begin
 if public.nexo_role(org) is distinct from 'admin' or not exists(
 select 1 from public.office_people where company_id=org and user_id=auth.uid() and private_login and enabled)
 then raise exception 'Se necesita el acceso privado de administración.';end if;
 select id into strict target from public.office_people where company_id=org and shared_login and enabled;
 return jsonb_build_object('person',target,'code',public.nexo_manage_person(org,target,'issue'));
end $fn$;

create function public.nexo_team_edit(org uuid,person uuid,command text,login text default null,permission text default null)
returns void language plpgsql security definer set search_path='' as $fn$
declare team boolean;
begin
 if public.nexo_role(org) is distinct from 'admin' or not exists(
 select 1 from public.office_people where company_id=org and user_id=auth.uid() and private_login and enabled)
 then raise exception 'Se necesita el acceso privado de administración.';end if;
 if command='new' then perform public.nexo_manage_person(org,null,'new',login,'viewer');return;end if;
 select shared_login into strict team from public.office_people where id=person and company_id=org and not private_login;
 if team and command='role' and permission in ('operator','viewer') then
  perform public.nexo_manage_person(org,person,command,null,permission);
 elsif not team and command in ('enable','disable') then
  perform public.nexo_manage_person(org,person,command);
  if command='disable' then delete from public.office_choice where person_id=person and company_id=org;end if;
 else raise exception 'Operación no disponible.';end if;
end $fn$;
revoke all on function public.nexo_manage_person(uuid,uuid,text,text,text) from authenticated;
revoke all on function public.nexo_team_edit(uuid,uuid,text,text,text),public.nexo_team_key(uuid),public.nexo_choose(uuid,uuid),public.nexo_identity(uuid),public.nexo_workspaces() from public,anon;
grant execute on function public.nexo_team_edit(uuid,uuid,text,text,text),public.nexo_team_key(uuid),public.nexo_choose(uuid,uuid),public.nexo_identity(uuid),public.nexo_workspaces() to authenticated;
notify pgrst,'reload schema';
commit;
