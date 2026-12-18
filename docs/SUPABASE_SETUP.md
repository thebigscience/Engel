# Configuración de Supabase

## Estado comprobado (2026-12-05)

Sondeo de solo lectura con la clave publicable de `.env.local`. No se imprimieron claves ni la URL.

| Comprobación | Resultado |
|---|---|
| Auth del proyecto (`/auth/v1/health`) | Responde 200 |
| Esquema base (`profiles`, `lesson_progress`) | Existe. `anon` recibe 401 `42501` (permiso denegado), como debe ser |
| Migración `20261206000100_coach_managed_accounts` (`student_routes`, `my_access`) | **No aplicada**: `PGRST205` y `PGRST202` (no existen) |
| Migración `20261206000200_lesson_catalog` (`lesson_catalog`) | **No aplicada** |
| `SUPABASE_SECRET_KEY` en el servidor | **No configurada**. Las rutas `/api/coach` responden 503 |
| Registro público en Auth (`disable_signup`) | Activado en el panel. La migración nueva lo neutraliza: el disparador rechaza cualquier alta que no sea de un correo autorizado o creada por el servidor |

**Consecuencia:** con `.env.local` presente, la aplicación arranca en acceso controlado. Mientras no se apliquen las dos migraciones nuevas y no se configure la clave secreta, nadie puede iniciar sesión: el proxy no puede leer `my_access`. Las pruebas e2e y la demostración usan `ROBOTICS_ACCESS=demo` (ver `scripts/serve.mjs`).

No se aplicó ninguna migración ni se cambió ninguna opción del proyecto: requiere autorización del responsable.

## Modelo de acceso (requisito 32)

- **No hay registro público.** Solo existen dos tipos de cuenta:
  - **Coach:** correo y contraseña. Solo los correos de `public.coach_allowlist` pueden crear cuenta, y el rol `coach` se concede cuando el correo está verificado (disparador `on_auth_user_role_sync`). El cliente nunca asigna roles.
  - **Estudiante:** la crea su coach desde «Mis estudiantes». No tiene correo: Auth recibe un identificador técnico `<usuario>@alumnos.robotics-academy.invalid` (dominio reservado, sin buzón) que nunca se muestra. El estudiante entra con usuario y contraseña.
- **Rutas:** `public.student_routes` dice qué rutas tiene cada estudiante. Contenido adicional (unidades, especializaciones o lecciones) en `public.content_grants`, por estudiante o por equipo.
- **Dónde se aplica:**
  1. `proxy.ts` decide antes de servir cualquier página o API (`lib/access/policy.ts`).
  2. Cada ruta de `/api/coach` vuelve a comprobar en el servidor que quien llama es coach y que el estudiante o el equipo es suyo (`lib/coach`).
  3. RLS en la base de datos: progreso, intentos y eventos solo de lecciones autorizadas (`can_access_lesson`), aislamiento entre coaches y cuentas suspendidas sin acceso (políticas restrictivas `active_only`).

## 1. Opciones del proyecto

1. *Authentication → Providers*: solo *Email*, con *Confirm email* activado (lo necesita la verificación del coach).
2. *Authentication → URL configuration*: la URL del sitio y `https://<sitio>/api/auth/callback` como URL de redirección.
3. *Authentication → Rate limits*: deja los límites por omisión o más estrictos. La aplicación además limita los intentos por usuario y por dirección (`lib/auth/rate-limit.ts`).
4. Registro público (*Allow new users to sign up*): puede quedar activado porque el disparador rechaza altas no autorizadas, y lo necesita la activación de cuentas de coach. Si prefieres desactivarlo, crea los coaches con *Invite user* desde el panel.

## 2. Aplicar migraciones (con autorización)

En orden, con la CLI (`supabase link --project-ref <ref>` y `supabase db push`) o pegando en el editor SQL los archivos de `supabase/migrations/`:

1. `20261204000100_core_schema.sql`, `20261204000200_evidence_storage.sql`, `20261205000100_event_concepts.sql` (las dos primeras ya están aplicadas en el proyecto actual).
2. `20261206000100_coach_managed_accounts.sql`
3. `20261206000200_lesson_catalog.sql` (generada desde el contenido). Una migración ya aplicada no se edita: cuando cambian las lecciones se agrega un archivo `*_lesson_catalog.sql` nuevo, que reemplaza el catálogo completo, y la prueba `tests/unit/lesson-catalog.test.ts` compara siempre el más reciente (`UPDATE_CATALOG=1` lo regenera).
4. `20261206000300_student_signup_tickets.sql`. Sin ella el alta de alumnos falla con «registro no permitido» (42501): Supabase Auth inserta el usuario antes de aplicar `app_metadata`, así que el disparador toma los datos del alumno de un boleto que el servidor deja en `public.student_signups` (solo service role) y que se consume al crear el perfil.
5. `20261218000100_evidence_reviews.sql`: evidencias ligadas a una lección y revisión del coach con rúbrica (criterios, una revisión por coach y evidencia). Las políticas usan `manages_student`.
6. `20261218000200_lesson_catalog.sql`: catálogo con las tres lecciones nuevas (Line 0, Line 10 y Maze 4).
7. `20261218000300_content_reviews.sql`: revisiones docentes del contenido (`content_reviews`). Solo un coach activo o un administrador puede leer y registrar; cada quien edita o borra solo la suya.

**Antes de aplicar la migración de cuentas**, revisa si ya hay usuarios en *Authentication → Users*. Las cuentas existentes conservan su perfil; las de alumno creadas con el registro antiguo no tienen usuario ni rutas, así que no podrán entrar hasta que su coach las vuelva a crear desde «Mis estudiantes».

## 3. Variables de entorno

| Variable | Dónde | Valor |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | `.env.local` y proveedor | URL del proyecto |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `.env.local` y proveedor | Clave **publicable** (`sb_publishable_…`) o la `anon` JWT. La aplicación rechaza claves secretas en esta variable |
| `SUPABASE_SECRET_KEY` | Solo servidor | Clave secreta (`sb_secret_…`). Sin prefijo `NEXT_PUBLIC_`. Solo la usa `lib/supabase/admin.ts` después de comprobar que quien llama es coach |
| `ROBOTICS_ACCESS` | Opcional | `demo` solo para demostraciones y pruebas e2e. Nunca en un despliegue con estudiantes |

`npm run check:secrets` revisa el repositorio, el build y `.env.local` sin imprimir valores.

**Clave filtrada:** el 2026-12-05 una clave `sb_secret_…` apareció en la copia de trabajo de `.env.example` y en el caché de desarrollo `.next/dev`, incluido un fragmento servido al navegador. Nunca llegó a un commit, pero debe **rotarse** en *Project Settings → API keys* antes de usar el proyecto con estudiantes. La rotación la hace el propietario.

## 4. Primer coach

1. En el editor SQL, como propietario:
   ```sql
   insert into public.coach_allowlist (email, note) values ('coach@tu-dominio.org', 'Coach principal');
   ```
2. El coach abre `/ingresar/coach`, elige «Activar una cuenta autorizada», escribe ese correo y una contraseña, y abre el enlace de verificación.
3. Para un administrador: `update public.profiles set role = 'admin' where id = '<uuid>';`
4. Si la cuenta del coach ya existía y estaba verificada antes de autorizar su correo, el disparador no vuelve a dispararse. Como propietario: `update public.profiles p set role = 'coach', updated_at = now() from auth.users u where p.id = u.id and lower(u.email) = '<correo>' and u.email_confirmed_at is not null and p.username is null;`

## 5. Verificar en el proyecto real (pendiente)

Con dos coaches y estudiantes sintéticos (nombres inventados, nunca datos de menores reales):

1. Un correo no autorizado no puede crear cuenta.
2. El coach crea estudiantes individuales y por CSV; imprime las fichas.
3. Un estudiante entra con usuario y contraseña y llega a su ruta; no abre otras rutas, el panel del coach ni `/api/coach`, aunque escriba la URL.
4. El coach quita una ruta: el estudiante deja de abrirla y su progreso se conserva.
5. El coach suspende la cuenta: el estudiante no puede entrar; al reactivarla, todo sigue ahí.
6. El coach restablece la contraseña; la anterior deja de servir.
7. Un coach no ve ni edita estudiantes de otro coach.
8. Repetir las pruebas de `tests/integration/db/rls.test.ts` contra el proyecto (hoy pasan en PGlite).

Registrar el resultado en `docs/TEST_REPORT.md`. Solo entonces F2-AUTH puede pasar a «Verificado».

## Datos de menores

Solo se guarda nombre, apellidos opcionales, usuario, nivel educativo, rutas, equipo y el avance. Sin correo, sin fecha de nacimiento, sin perfiles públicos. El texto de las respuestas abiertas no sale del dispositivo. El coach puede suspender, archivar o eliminar definitivamente una cuenta (borra avance, intentos, proyectos y evidencias). **Antes de usar la plataforma con estudiantes reales** el responsable del programa debe aprobar el consentimiento de las familias y la política de retención; la aplicación no lo sustituye.
