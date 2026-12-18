-- Revisión docente del contenido (lección por lección).
--
-- Un docente, especialista o coach con cuenta de coach revisa una lección y deja su veredicto
-- (aprobada o necesita cambios), la lista de comprobación y sus notas. Una revisión por lección y
-- persona: si la vuelve a revisar, la corrige. La guarda quien de verdad revisó: la plataforma no
-- crea revisiones por su cuenta y el rol lo declara la propia persona.
-- El equipo de contenido exporta las revisiones (botón «Descargar revisiones») para registrarlas
-- en content/curriculum/reviews.ts, que alimenta la matriz de calidad.
-- Aplicar solo con autorización del responsable del proyecto.

create table public.content_reviews (
  id uuid primary key default gen_random_uuid(),
  lesson_id text not null check (char_length(lesson_id) between 1 and 120),
  lesson_version text not null check (lesson_version ~ '^\d+\.\d+\.\d+$'),
  reviewer_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  reviewer_role text not null check (reviewer_role in ('docente', 'especialista', 'coach')),
  verdict text not null check (verdict in ('aprobado', 'cambios')),
  checks jsonb not null default '{}'::jsonb check (jsonb_typeof(checks) = 'object' and pg_column_size(checks) < 2048),
  notes text not null default '' check (char_length(notes) <= 4000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (lesson_id, reviewer_id)
);

alter table public.content_reviews enable row level security;

-- Coaches y administradores activos leen todas las revisiones (para coordinar y exportar).
create policy content_reviews_select on public.content_reviews for select to authenticated
  using (public.account_active() and (public.current_role_is('coach') or public.current_role_is('admin')));

-- Cada quien escribe y corrige solo la suya.
create policy content_reviews_insert on public.content_reviews for insert to authenticated
  with check (
    reviewer_id = auth.uid()
    and public.account_active()
    and (public.current_role_is('coach') or public.current_role_is('admin'))
  );

create policy content_reviews_update on public.content_reviews for update to authenticated
  using (reviewer_id = auth.uid())
  with check (
    reviewer_id = auth.uid()
    and public.account_active()
    and (public.current_role_is('coach') or public.current_role_is('admin'))
  );

create policy content_reviews_delete on public.content_reviews for delete to authenticated
  using (reviewer_id = auth.uid());

grant select, insert, update, delete on public.content_reviews to authenticated;
