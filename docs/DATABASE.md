# Modelo de datos propuesto — Fase 2

Entidades lógicas; no es una migración SQL final. Codex debe revisar cardinalidades, restricciones, políticas y transacciones antes de aprobar implementación.

| Entidad | Campos principales y función |
|---|---|
| profiles | id vinculado a Auth, display_name, role, preferencias; minimizar PII |
| teams | id, name, category, season, owner_id |
| team_members | team_id, user_id, membership_role, status; unique(team_id,user_id) |
| routes | id, slug, level, title, version |
| courses / units / lessons | jerarquía, slug, position, title, version, prerequisites, publication_status |
| competencies | id, slug, descripción, nivel |
| lesson_competencies | lesson_id, competency_id, weight |
| exercises | lesson_id, version, kind, public_spec, scoring_spec protegido |
| assignments | coach_id, team_id o student_id, resource_type/id, due_at, status |
| enrollments | user_id, route_id, status, started_at |
| progress | user_id, lesson_id, content_version, status, last_step, updated_at |
| attempts | user_id, exercise_id, version, attempt_no, score, result, timestamps, idempotency_key |
| competency_evidence | user_id, competency_id, attempt_id o review_id, evidence_type, score, timestamp |
| simulator_runs | user_id, simulator_id/version, seed, inputs, results, elapsed_ms, outcome |
| projects | owner/team, title, stage, version, status |
| project_artifacts | project_id, type, private_storage_path, metadata, created_at |
| journal_entries | project_id, author_id, description, hypothesis, result, improvement |
| reviews | coach_id, target_type/id, rubric_version, feedback, score, status |
| event_log | id, actor_id, event_type, resource_id/version, session_id, timestamp server, minimal payload |

UUIDs, FK, índices por equipo/usuario/fecha, timestamps UTC, restricciones de unicidad y estado. Versionar contenido y rúbricas para reproducibilidad. Persistir intentos sin sobreescritura; separar progreso agregado de evidencia fuente. Actualizar dominio con lógica documentada y auditable. No guardar scoring_spec protegido en payloads accesibles al alumno si revela respuestas.

## Seguridad y retención
RLS por propietario, pertenencia a equipo y rol; negar por defecto. Validar en servidor las acciones sensibles, no confiar en role enviado por cliente. Service role exclusivamente en servidor. Storage privado, permisos por objeto, expiración de URLs y límites de archivos. Minimizar datos de menores, consentimiento y retención definidos por responsable antes de producción. No enviar identificadores o fotografías de alumnos a servicios de IA por defecto. Permitir exportación y eliminación conforme a política aplicable. Eventos solo necesarios para mejorar enseñanza; no registrar pulsaciones indiscriminadamente ni conversaciones privadas.

## Eventos y métricas
lesson_started, step_completed, exercise_submitted, hint_used, lesson_completed, simulator_started, parameter_changed (agrupado/limitado), simulator_run_completed, project_submitted, review_completed, assignment_completed. Propiedades con versionado y claves idempotentes; documentar significado y fuente. Tiempo activo distinto de tiempo transcurrido. Mostrar intentos, evidencia y competencias, no atribuir aprendizaje solo a tiempo.

## Eventos por concepto (implementado en el cliente; migración pendiente de aplicar)

Cada evento local (`lib/lessons/events.ts`) lleva `conceptId` (formato de la matriz, `2.6-020`), `attemptId` (`lección:bloque:n`) y `experimentId` cuando aplica. Antes se perdían al sincronizar porque `public.events` no tenía columnas para ellos.

- `supabase/migrations/20261205000100_event_concepts.sql` añade `concept_id` (con la misma expresión regular del cliente), `attempt_id` y `experiment_id`, y un índice `(user_id, concept_id)`. **No está aplicada**: no hay credenciales en este entorno y aplicar migraciones requiere confirmación del responsable.
- Mientras no se aplique, `syncAll` detecta el error de columna inexistente, reintenta con los ids dentro de `data` y devuelve un aviso (`report.warning`). Ningún evento se pierde ni se oculta otro tipo de error.
- Deduplicación local: `lesson_started`, `lesson_completed`, `exercise_answered` y `simulator_experiment_completed` se registran una vez por clave mientras sigan en la bandeja; un evento idéntico (tipo, bloque, intento, experimento y datos) dentro de 1 s se descarta. Los cambios de parámetro siguen limitados a uno cada 2 s por bloque. Limitación conocida: si el alumno reinicia una lección antes de sincronizar, el segundo `lesson_started` no se registra hasta que la bandeja se vacía.
- Pruebas: `tests/unit/events-persistence.test.ts` y `tests/unit/sync.test.ts`.
