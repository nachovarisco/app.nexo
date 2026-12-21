-- Completar una sola vez la referencia faltante de una versión del catálogo anterior.
begin;
create function public.nexo_link_legacy(company uuid, document_id uuid, prior_id uuid)
returns void language plpgsql security definer set search_path='' as $$
declare
  current_doc public.document_archive%rowtype;
  prior_doc public.document_archive%rowtype;
begin
  if not exists(select 1 from public.memberships m where m.company_id=company
    and m.user_id=auth.uid() and m.role='admin') then raise exception 'Se requiere administrador.'; end if;
  select * into strict current_doc from public.document_archive where company_id=company and id=document_id for update;
  select * into strict prior_doc from public.document_archive where company_id=company and id=prior_id for update;
  if current_doc.previous_id=prior_id then return; end if;
  if current_doc.created_by is not null or current_doc.previous_id is not null
     or current_doc.details ? 'files' or current_doc.owner_id<>prior_doc.owner_id
     or current_doc.owner_type<>prior_doc.owner_type
     or (current_doc.details->>'document_type') is distinct from (prior_doc.details->>'document_type')
     or ((current_doc.details->>'expiry_date')::date > (prior_doc.details->>'expiry_date')::date) is not true
     then raise exception 'Las versiones no se pueden vincular.'; end if;
  if exists (
    with recursive history(id,previous_id) as (
      select prior_doc.id,prior_doc.previous_id
      union
      select d.id,d.previous_id from public.document_archive d join history h on d.id=h.previous_id where d.company_id=company
    ) select 1 from history where id=document_id
  ) then raise exception 'Historial circular.'; end if;
  update public.document_archive set previous_id=prior_id,
    details=details||jsonb_build_object('linked_by',auth.uid(),'linked_at',clock_timestamp())
    where company_id=company and id=document_id;
end;
$$;
revoke all on function public.nexo_link_legacy(uuid,uuid,uuid) from public,anon;
grant execute on function public.nexo_link_legacy(uuid,uuid,uuid) to authenticated;
commit;
