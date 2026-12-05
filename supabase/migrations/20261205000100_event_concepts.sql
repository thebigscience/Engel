-- Eventos por concepto de la matriz curricular.
-- El cliente ya registra conceptId, attemptId y experimentId en cada evento (lib/lessons/events.ts);
-- sin estas columnas se perdían al sincronizar. Sin datos personales: son identificadores de contenido.
-- Aplicar solo con confirmación del responsable del proyecto (supabase db push).

alter table public.events
  add column if not exists concept_id text
    check (concept_id is null or concept_id ~ '^[1-4]\.[1-7]-[0-9]{3}$'),
  add column if not exists attempt_id text
    check (attempt_id is null or char_length(attempt_id) <= 64),
  add column if not exists experiment_id text
    check (experiment_id is null or char_length(experiment_id) <= 64);

create index if not exists events_user_concept_idx
  on public.events (user_id, concept_id)
  where concept_id is not null;
