# Auditoría de seguridad y privacidad

| Campo | Valor |
|---|---|
| Fecha | 2026-12-05 |
| Commit auditado | Acceso controlado y secretos revisados sobre `7d9d177` + cambios sin commit del 2026-12-05; antes `4b8390f`; filas de exportación, importación y monitor serie revisadas sobre `c169a0a` + cambios de esta tanda (rama `main`, sin desplegar) |
| Versión de la aplicación | 0.1.0 (`package.json`) |
| Alcance | Código del repositorio: cliente Next.js, `proxy.ts`, rutas `app/api/compilar`, `app/api/auth/*` y `app/api/coach/*`, ejecutor de Python en el navegador, almacenamiento local, migraciones de Supabase |
| Fuera de alcance | Infraestructura de despliegue (no existe), configuración del proyecto Supabase real más allá del sondeo de solo lectura descrito en `docs/SUPABASE_SETUP.md`, dependencias de terceros más allá de `npm audit` |
| Método | Lectura del código y pruebas automáticas citadas en cada fila. No hubo pruebas de penetración ni revisión externa. |

Plataforma para menores: negar por defecto, minimizar datos, nada de secretos en el cliente.

## Ejecución de código

Antes este informe decía «No existe todavía». Ya no es cierto: hoy hay dos caminos y ninguno ejecuta código del alumno en el anfitrión.

| Camino | Qué ejecuta | Aislamiento | Evidencia |
|---|---|---|---|
| Python en el navegador | Programas del alumno con Pyodide en un Web Worker de módulo (`public/workers/python-worker.mjs`) | Worker sin DOM ni cookies; CSP del worker `default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'self'; worker-src 'none'` (`next.config.ts`); tras arrancar se eliminan `fetch`, `XMLHttpRequest`, `WebSocket`, `Worker`, `importScripts`, `indexedDB`, `caches` y otras; el módulo `js` se bloquea; límite de 5 s (la página termina el worker); salida de 20 000 caracteres como máximo | `tests/e2e/code-lab.spec.ts`: «un programa hostil no obtiene red, puente con la página ni archivos del equipo» y «cortar un bucle infinito» |
| Compilación Arduino | `arduino-cli compile` del sketch (solo compila; nunca sube a una placa ni ejecuta el binario) | Apagada por defecto (`ARDUINO_CLI_ENABLE`). Para alumnos solo se permite `ARDUINO_SANDBOX=docker`: contenedor efímero `--rm`, usuario `nobody`, `--cap-drop ALL`, `no-new-privileges`, `--read-only`, sketch montado solo lectura, tmpfs `noexec`, `--network none`, 1 CPU, 768 MB sin swap, 128 procesos, límite de tiempo con `docker kill`, salida acotada e imagen fijada por digest. `local-trusted` se rechaza con `NODE_ENV=production` | `tests/unit/compile-sandbox.test.ts` (14 pruebas: argumentos del contenedor, rechazo de imágenes sin digest, rechazo de `local-trusted` en producción, entorno mínimo, salida acotada) |

El filtro de texto del sketch (`lib/codegen/sketch-guard.ts`) es una capa adicional, **no** el aislamiento: un filtro no sustituye un sandbox.

## Estado por área

| Área | Estado | Evidencia / pendiente |
|---|---|---|
| Secretos en el repositorio | Atención (acción del propietario) | **Incidente del 2026-12-05:** una clave `sb_secret_…` estaba en la copia de trabajo de `.env.example` (archivo con seguimiento) y en el caché de desarrollo `.next/dev`, incluido un fragmento JavaScript servido al navegador. Nunca entró en un commit (revisado en todo el historial). Corregido: `.env.example` restaurado con valores vacíos; `.next/dev` borrado; la aplicación rechaza claves que no sean publicables en variables `NEXT_PUBLIC_` (`lib/supabase/keys.ts`, `lib/supabase/env.ts`); detección de secretos en el gancho `pre-commit`, en `postbuild` y con `npm run check:secrets` (`scripts/check-secrets.mjs`, imprime solo archivo, línea y tipo). **Pendiente del propietario: rotar esa clave secreta en Supabase**, porque estuvo expuesta en un archivo servido. `.env.local` (ignorado por git) contiene solo URL y clave `anon`. `tests/unit/secrets.test.ts` |
| Datos de menores | OK en código; política pendiente | Cuentas de estudiante sin correo: nombre, apellidos opcionales, usuario, nivel, rutas y equipo. El identificador técnico de Auth (`<usuario>@alumnos.robotics-academy.invalid`, dominio reservado) nunca se muestra. Sin perfiles públicos: RLS solo deja ver el perfil propio, los del equipo y, al coach, los de sus estudiantes. En modo demostración el progreso sigue solo en el navegador. Consentimiento y retención: los aprueba el responsable antes de usar la plataforma con estudiantes reales |
| Registro y roles (32.1, 32.2) | Probado en PGlite y con cliente simulado | Sin registro público: el disparador `handle_new_user` rechaza altas que no sean de `coach_allowlist` o creadas por el servidor con `app_metadata`; el rol coach se concede solo con correo verificado (`sync_coach_role`, disparador `on_auth_user_role_sync`, ordenado después del alta: un error de orden se detectó y corrigió gracias a la prueba). El estudiante no puede cambiar rol, estado, coach, nombre, rutas ni permisos (privilegios por columna y RLS). `tests/integration/db/rls.test.ts` (34) |
| Acceso por URL (32.6) | Probado (unitario) | `proxy.ts` decide antes de servir páginas y API; normaliza la URL (decodifica, resuelve `..`, mayúsculas) para que `/%63oach` o `/ingresar/%2e%2e/coach` no esquiven la regla; lo desconocido pide sesión. `tests/unit/access-policy.test.ts` (15). No probado aún con sesiones reales de Supabase |
| Inicio de sesión (32.4, 32.11) | Probado con cliente simulado | Mensaje único ante usuario inexistente, contraseña mala o cuenta suspendida (sin enumeración); límite de 8 intentos por usuario y 30 por dirección cada 10 min, en memoria del proceso (con varias instancias cada una cuenta aparte; Supabase añade sus límites por IP); una cuenta de coach no entra por la puerta de estudiantes ni al revés; sesión en cookies `httpOnly` de `@supabase/ssr`, nunca en `localStorage`; mismo origen exigido en todas las escrituras. `tests/unit/auth-routes.test.ts` (11) |
| Operaciones del coach (32.3, 32.7–32.9) | Probado con cliente simulado | La clave secreta solo se usa en `lib/supabase/admin.ts`, después de `requireCoach()` y de comprobar que el estudiante o el equipo es de ese coach (`managesStudent`, `coachesTeam`). Contraseñas iniciales y restablecidas: solo en la respuesta, nunca en la base de datos ni en la auditoría. Suspender = baneo en Auth + estado en el perfil + políticas restrictivas `active_only` (aunque conserve un token). Cada acción queda en `admin_audit` sin datos sensibles. `tests/unit/coach-service.test.ts` (14) |
| Retención y supresión (32.11) | Probado en PGlite | El coach archiva (sin borrar) o elimina definitivamente escribiendo el usuario exacto: se borran evidencias del almacenamiento y la cuenta; la base de datos borra en cascada perfil, rutas, permisos, progreso, intentos, eventos y proyectos. Un estudiante administrado no puede borrar su cuenta por su cuenta |
| Separación entre alumnos en el mismo navegador | OK | Claves de almacenamiento con prefijo por perfil (`lib/learner-scope.ts`); `tests/unit/learner-scope.test.ts` (13 pruebas) |
| Texto libre en eventos | OK | `events.ts` guarda solo la longitud de respuestas abiertas; `tests/unit/events-persistence.test.ts` |
| RLS y autorización | Base aplicada; acceso controlado sin aplicar | Sondeo del 2026-12-05: el esquema base existe en el proyecto real y `anon` recibe permiso denegado. Las migraciones `20261206000100` y `20261206000200` (cuentas controladas y catálogo) **no están aplicadas**; requieren autorización del propietario. Todas pasan en PGlite |
| Storage de evidencias | Escrito; sin comprobar en el proyecto real | Bucket privado y URLs firmadas en `20261204000200_evidence_storage.sql`; política restrictiva para cuentas suspendidas en la migración de cuentas |
| Sincronización | Apagada sin credenciales | Sin `NEXT_PUBLIC_SUPABASE_URL` y clave pública válidas no se crea cliente (`lib/supabase/env.ts`); `lib/sync` solo corre con sesión iniciada; `tests/unit/sync.test.ts` |
| Tutor IA | No existe | Sin clave configurada; no se simula |
| Enlaces externos | OK | Hojas de datos con `target="_blank"` y `rel="noopener noreferrer"`; Pyodide y OpenCV.js se sirven desde `public/vendor`, sin CDN |
| Constructor de robots | OK | Diseños solo en localStorage, validados al leer; el CSV se genera en el navegador con `Blob` |
| Exportar, importar y borrar datos locales (F2-RETENTION, parte local) | OK | El archivo importado es entrada no confiable: `lib/local-data.ts` acepta solo claves con los prefijos de datos del alumno (nunca preferencias, la lista de perfiles ni claves de otro perfil), valores de texto, 2 000 entradas y 4 MB como máximo; si no cabe, restaura lo anterior. Borrar elimina solo las claves del perfil activo. `tests/unit/local-data.test.ts` (10), `tests/e2e/local-data.spec.ts`. La exportación lleva solo el alias, nunca nombres |
| Abrir programas de bloques desde archivo (F4-EXPORT) | OK | `lib/codegen/program-file.ts` reconstruye cada bloque campo por campo (sin copiar propiedades desconocidas), rechaza operaciones, tipos y rangos fuera del editor, limita 80 bloques, 4 niveles y 200 KB, y aplica `validateProgram`. El C++ sale siempre del generador, nunca del archivo. `tests/unit/program-tools.test.ts`, e2e `code-lab.spec.ts` (archivo con un bloque «system» rechazado) |
| Monitor serie del robot virtual (F4-SERIAL) | OK | Intérprete de bloques en el navegador, sin `eval`; topes de 300 líneas, 50 vueltas sin espera y 200 000 bloques ejecutados por corrida |

## Limitaciones

- No hubo auditoría externa ni pruebas de penetración.
- El contenedor de compilación no se ha probado en esta máquina: Docker y arduino-cli no están instalados. La prueba de compilación real queda omitida (`it.skip` documentado en `TEST_REPORT.md`).
- La CSP del worker de Python se comprueba en e2e con Chrome; no se probó en Safari ni Firefox.
- RLS se prueba en PGlite con un shim de Supabase (34 pruebas); no se ha probado contra el proyecto real porque las migraciones nuevas no están aplicadas.
- Las rutas de la API se prueban con un cliente de Supabase simulado. Ningún recorrido de 32.12 se ha hecho todavía con cuentas reales (ver `docs/SUPABASE_SETUP.md`, sección 5).
- El límite de intentos vive en la memoria de cada proceso.
