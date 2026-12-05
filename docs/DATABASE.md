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

## Cuentas controladas por el coach (requisito 32; migraciones escritas y probadas, sin aplicar)

`supabase/migrations/20261206000100_coach_managed_accounts.sql` y `20261206000200_lesson_catalog.sql`. Probadas en PGlite (`tests/integration/db/rls.test.ts`, 34 pruebas). **No aplicadas al proyecto real** (sondeo del 2026-12-05 en `docs/SUPABASE_SETUP.md`): requieren autorización del propietario.

| Objeto | Qué guarda o hace |
|---|---|
| `profiles` (+ columnas) | `username` (único, `^[a-z0-9][a-z0-9._-]{2,31}$`), `family_name` opcional, `status` (`active`, `suspended`, `archived`), `managed_by` (coach responsable). Sin correo del estudiante |
| `coach_allowlist` | Correos autorizados para ser coach. Sin acceso para `anon` ni `authenticated`: solo el propietario o el servidor |
| `student_routes` | `(student_id, route)`: rutas habilitadas. Solo las escribe el servidor |
| `content_grants` | Contenido adicional para un estudiante **o** un equipo: `lesson` `<id>`, `unit` `<ruta>:<código>`, `specialization` `<ruta>:<código>` |
| `lesson_catalog` | Copia del catálogo de lecciones por ruta y unidad, generada del contenido (`lib/access/catalog.ts`). Una prueba falla si se desincroniza |
| `admin_audit` | Quién hizo qué sobre quién (crear, editar, rutas, equipo, suspender, restablecer, eliminar). Sin contraseñas ni datos personales. Cada coach lee solo lo suyo |
| `teams.archived_at` | Archivar sin borrar |
| `handle_new_user()` | Alta de estudiante solo con `app_metadata.account = 'student'` (lo escribe el servidor); alta de coach solo para correos autorizados; cualquier otra alta se rechaza |
| `sync_coach_role()` | Concede `coach` cuando el correo autorizado está verificado. Disparador `on_auth_user_role_sync` (va después de `on_auth_user_created` por orden alfabético; se comprobó en prueba) |
| `can_access_lesson(id)` | Rutas del estudiante, especializaciones con permiso, permisos de unidad o lección (propios o de su equipo). Coach y admin: todo |
| `my_access()` | Rol, estado, usuario, nombre, rutas y permisos del usuario actual en una llamada (lo usa `proxy.ts`) |
| `manages_student(id)`, `account_active()` | Coach responsable (creó al estudiante o lo tiene en un equipo suyo); cuenta activa |

Políticas:
- Progreso, intentos y eventos se insertan solo para lecciones autorizadas. Lo ya guardado se sigue leyendo aunque el coach quite la ruta.
- Cada coach lee el progreso, los intentos, los proyectos y las evidencias de sus estudiantes, nunca los de otro coach.
- Políticas restrictivas `active_only` en todas las tablas protegidas y en las evidencias de Storage: una cuenta suspendida o archivada no lee ni escribe nada aunque conserve un token.
- El estudiante no puede cambiar ninguna columna de su perfil; el coach solo su nombre visible.
- `join_team` deja de estar disponible para el cliente; los equipos los gestiona el servidor.
- `delete_my_data()` rechaza a estudiantes administrados: la eliminación la decide el coach desde su panel.

Persistencia por modo:

| Dato | Modo demostración (`ROBOTICS_ACCESS=demo` o sin Supabase) | Acceso controlado (Supabase) |
|---|---|---|
| Cuentas, roles, rutas, equipos | No existen | `auth.users`, `profiles`, `student_routes`, `teams`, `team_members` |
| Progreso, intentos, eventos | `localStorage` del navegador, por perfil local | Navegador + sincronización a `lesson_progress`, `attempts`, `events` |
| Proyectos y evidencias | Navegador | `projects`, `evidence`, Storage privado |
| Preferencias (tema, movimiento) | Navegador | Navegador |
| Respuestas abiertas (texto) | Navegador | Solo navegador (no se sincroniza el texto) |
| Contraseñas iniciales | — | Ningún lado: solo en la respuesta de creación o restablecimiento |
