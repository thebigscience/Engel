-- Evidencias del alumno y revisión del coach con rúbrica (F2-EVIDENCE, F7-REVIEW).
--
-- - La evidencia puede citar la lección a la que pertenece.
-- - La revisión guarda la puntuación por criterio de la rúbrica (además de la global 0–4) y una
--   sola revisión por evidencia y coach (se corrige en lugar de duplicarse).
-- - El coach que creó al alumno (managed_by) también puede ver sus archivos y revisarlos, aunque
--   el alumno no esté en un equipo. Antes solo podía el coach del equipo (coaches_student).
-- Aplicar solo con autorización del responsable del proyecto.

alter table public.evidence
  add column lesson_id text check (lesson_id is null or char_length(lesson_id) between 1 and 120);

alter table public.reviews
  add column criteria jsonb check (criteria is null or (jsonb_typeof(criteria) = 'object' and pg_column_size(criteria) < 2048)),
  add column updated_at timestamptz not null default now();

create unique index reviews_evidence_coach_idx on public.reviews (evidence_id, coach_id);

drop policy reviews_insert on public.reviews;
create policy reviews_insert on public.reviews for insert to authenticated
  with check (
    coach_id = auth.uid()
    and exists (select 1 from public.evidence e where e.id = evidence_id and public.manages_student(e.owner_id))
  );

drop policy reviews_update on public.reviews;
create policy reviews_update on public.reviews for update to authenticated
  using (coach_id = auth.uid())
  with check (
    coach_id = auth.uid()
    and exists (select 1 from public.evidence e where e.id = evidence_id and public.manages_student(e.owner_id))
  );

-- El coach que revisa ve sus propias revisiones; el alumno, las de sus evidencias.
drop policy reviews_select on public.reviews;
create policy reviews_select on public.reviews for select to authenticated
  using (
    coach_id = auth.uid()
    or exists (select 1 from public.evidence e where e.id = evidence_id and (e.owner_id = auth.uid() or public.manages_student(e.owner_id)))
    or public.current_role_is('admin')
  );

drop policy evidence_objects_select on storage.objects;
create policy evidence_objects_select on storage.objects for select to authenticated
  using (
    bucket_id = 'evidence' and (
      public.uuid_or_null((storage.foldername(name))[1]) = auth.uid()
      or public.manages_student(public.uuid_or_null((storage.foldername(name))[1]))
    )
  );
