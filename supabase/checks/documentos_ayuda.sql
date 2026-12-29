-- Datos de ensayo revertidos incluso cuando pasan todos los controles.
do $qa$
declare
  c uuid:=gen_random_uuid(); other uuid:=gen_random_uuid(); u uuid;
  cat uuid; doc uuid:=gen_random_uuid(); blocked boolean;
begin
  if has_function_privilege('anon','public.nexo_save_category(uuid,uuid,text,text)','EXECUTE')
    or has_table_privilege('authenticated','public.document_categories','UPDATE,INSERT,DELETE')
    or has_table_privilege('anon','public.tour_progress','SELECT,INSERT,UPDATE')
    or not (select relrowsecurity from pg_class where oid='public.tour_progress'::regclass)
    then raise exception 'Revisar permisos'; end if;
  select user_id into strict u from public.memberships where role='admin' limit 1;
  begin
    insert into public.companies(id,name) values(c,'QA'),(other,'QA2');
    insert into public.memberships(company_id,user_id,role) values(c,u,'admin');
    perform set_config('request.jwt.claim.sub',u::text,true);
    set local role authenticated;
    cat:=public.nexo_save_category(c,null,'Seguros',null);
    perform public.nexo_save_category(c,cat,'Pólizas','Seguros');
    blocked:=false;
    begin perform public.nexo_save_category(c,null,'pólizas',null);
    exception when unique_violation then blocked:=true; end;
    if not blocked then raise exception 'Categoría repetida'; end if;
    blocked:=false;
    begin perform public.nexo_save_category(other,null,'QA',null);
    exception when raise_exception then blocked:=true; end;
    if not blocked then raise exception 'Categoría ajena'; end if;
    insert into public.document_archive(company_id,id,owner_id,owner_type,owner_label,name,details,has_file,category_id)
      values(c,doc,c,'company','Test','ART','{"document_type":"ART","files":[],"no_expiry":true}',false,cat);
    if not exists(select 1 from public.document_archive where company_id=c and id=doc and owner_label='QA' and category_id=cat)
      then raise exception 'Documento empresarial'; end if;
    blocked:=false;
    begin
      insert into public.document_archive(company_id,id,owner_id,owner_type,owner_label,name,details,has_file)
        values(c,gen_random_uuid(),other,'company','QA','ART','{"document_type":"ART","files":[],"no_expiry":true}',false);
    exception when raise_exception or check_violation then blocked:=true; end;
    if not blocked then raise exception 'Empresa ajena'; end if;
    insert into public.tour_progress(company_id,user_id,tour,step,state) values(c,u,'welcome',1,'paused');
    insert into public.tour_progress(company_id,user_id,tour,step,state) values(c,u,'welcome',3,'paused')
      on conflict(company_id,user_id,tour) do update set step=excluded.step,state=excluded.state;
    if not exists(select 1 from public.tour_progress where company_id=c and user_id=u and step=3)
      then raise exception 'Progreso'; end if;
    perform set_config('request.jwt.claim.sub',gen_random_uuid()::text,true);
    if exists(select 1 from public.tour_progress where company_id=c)
      or exists(select 1 from public.document_categories where company_id=c)
      or exists(select 1 from public.document_archive where company_id=c)
      then raise exception 'Lectura ajena'; end if;
    blocked:=false;
    begin insert into public.tour_progress(company_id,user_id,tour,step,state) values(c,u,'fleet',2,'done');
    exception when insufficient_privilege then blocked:=true; end;
    if not blocked then raise exception 'Edición de progreso ajeno'; end if;
    reset role;
    raise sqlstate 'P0908' using message='Revertir QA';
  exception when sqlstate 'P0908' then null;
  end;
  if exists(select 1 from public.companies where id=c) then raise exception 'Quedaron datos QA'; end if;
end;
$qa$;
