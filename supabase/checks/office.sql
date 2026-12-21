-- Ejecutar en SQL Editor después de la migración 004 y antes de copiar documentos.
-- No escribe registros. El identificador de prueba no tiene membresía.
begin;
do $check$
declare
  tab text;
begin
  foreach tab in array array['public.companies','public.memberships','public.document_archive',
    'public.fleet_drivers','public.fleet_vehicles','public.fleet_assignments',
    'public.fleet_assignment_history','storage.objects']
  loop
    if not (select relrowsecurity from pg_class where oid=tab::regclass) then
      raise exception 'Falta RLS en %',tab;
    end if;
    if tab like 'public.%' and has_table_privilege('anon',tab,'SELECT,INSERT,UPDATE,DELETE') then
      raise exception 'Revisá permisos anónimos de %',tab;
    end if;
  end loop;
  if not exists(select 1 from storage.buckets where id='nexo-documentos' and public is false
      and file_size_limit between 1 and 10485760 and allowed_mime_types is not null
      and allowed_mime_types <@ array['application/pdf','image/jpeg','image/png','image/webp']::text[])
    then raise exception 'Revisá el almacenamiento privado de Nexo.'; end if;
  if has_function_privilege('anon','public.nexo_assign(uuid,uuid,uuid,uuid,timestamptz)','EXECUTE') or
    has_table_privilege('authenticated','public.memberships','INSERT,UPDATE,DELETE') or
    has_table_privilege('authenticated','public.fleet_assignments','INSERT,UPDATE,DELETE') or
    has_table_privilege('authenticated','public.document_archive','UPDATE,DELETE')
    then raise exception 'Hay permisos de modificación fuera del flujo previsto.'; end if;
  perform set_config('request.jwt.claim.sub',gen_random_uuid()::text,true);
end;
$check$;

set local role authenticated;
do $check$
begin
  if auth.uid() is null or exists(select 1 from public.memberships)
    or exists(select 1 from public.companies) or exists(select 1 from public.fleet_drivers)
    or exists(select 1 from public.fleet_vehicles) or exists(select 1 from public.fleet_assignments)
    or exists(select 1 from public.fleet_assignment_history) or exists(select 1 from public.document_archive)
    or exists(select 1 from storage.objects where bucket_id='nexo-documentos')
    then raise exception 'Revisá el aislamiento para usuarios sin membresía.'; end if;
end;
$check$;
rollback;
