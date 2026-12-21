begin;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('nexo-documentos','nexo-documentos',false,10485760,
 array['image/jpeg','image/png','image/webp','application/pdf']);

create table public.document_archive (
 company_id uuid not null references public.companies,
 id uuid not null, owner_id uuid not null, owner_type text not null check(owner_type in ('driver','vehicle')),
 owner_label text not null, name text not null, details jsonb not null,
 has_file boolean not null, primary key(company_id,id)
);
alter table public.document_archive enable row level security;
revoke all on public.document_archive from public, anon, authenticated;
grant select, insert on public.document_archive to authenticated;
create policy nexo_document_read on public.document_archive for select to authenticated
 using (company_id in (select company_id from public.memberships where user_id=auth.uid()));
create policy nexo_document_import on public.document_archive for insert to authenticated
 with check (company_id in (select company_id from public.memberships where user_id=auth.uid() and role='admin'));
create policy nexo_file_read on storage.objects for select to authenticated using
 (bucket_id='nexo-documentos' and (storage.foldername(name))[1] in
 (select company_id::text from public.memberships where user_id=auth.uid()));
create policy nexo_file_import on storage.objects for insert to authenticated with check
 (bucket_id='nexo-documentos' and (storage.foldername(name))[1] in
 (select company_id::text from public.memberships where user_id=auth.uid() and role='admin'));
commit;
