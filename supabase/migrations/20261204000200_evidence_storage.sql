-- Bucket privado de evidencias. Ruta obligatoria: <user_id>/<archivo>.
-- Lee el dueño y su coach; escribe y borra solo el dueño. Sin acceso público ni anónimo.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('evidence', 'evidence', false, 10485760,
  array['image/png', 'image/jpeg', 'image/webp', 'video/mp4', 'application/pdf', 'text/plain', 'text/csv'])
on conflict (id) do nothing;

create function public.uuid_or_null(t text) returns uuid
language sql immutable set search_path = '' as $$
  select case when t ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
    then t::uuid else null end
$$;
grant execute on function public.uuid_or_null(text) to authenticated;

create policy evidence_objects_select on storage.objects for select to authenticated
  using (
    bucket_id = 'evidence' and (
      public.uuid_or_null((storage.foldername(name))[1]) = auth.uid()
      or public.coaches_student(public.uuid_or_null((storage.foldername(name))[1]))
    )
  );
create policy evidence_objects_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'evidence' and public.uuid_or_null((storage.foldername(name))[1]) = auth.uid());
create policy evidence_objects_delete on storage.objects for delete to authenticated
  using (bucket_id = 'evidence' and public.uuid_or_null((storage.foldername(name))[1]) = auth.uid());
