# Auditoría de seguridad y privacidad

| Campo | Valor |
|---|---|
| Fecha | 2026-12-05 |
| Commit auditado | `4b8390f`; filas de exportación, importación y monitor serie revisadas sobre `c169a0a` + cambios de esta tanda (rama `main`, sin desplegar) |
| Versión de la aplicación | 0.1.0 (`package.json`) |
| Alcance | Código del repositorio: cliente Next.js, ruta `app/api/compilar`, ejecutor de Python en el navegador, almacenamiento local, migraciones de Supabase (sin aplicar) |
| Fuera de alcance | Infraestructura de despliegue (no existe), proyecto Supabase real (no conectado), dependencias de terceros más allá de `npm audit` |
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
| Secretos en el repositorio | Atención | Ningún secreto en commits. **Hallazgo del 2026-12-05:** la copia de trabajo de `.env.example` (archivo con seguimiento) tiene cambios sin commit que no hizo el agente: una URL de Supabase y, en `NEXT_PUBLIC_SUPABASE_ANON_KEY`, una clave con prefijo `sb_secret_`, que es una clave **secreta** que se salta RLS. No se incluyó en ningún commit. Acción del propietario: quitarla de `.env.example`, poner solo la clave publicable en `.env.local` y rotar la secreta en el panel de Supabase. La aplicación no lee `.env.example`. |
| Datos de menores | OK (fase actual) | Sin cuentas; progreso solo en el navegador; perfiles de alumno locales con solo un alias, un identificador aleatorio y la fecha de creación (`Learner` en `lib/learner-scope.ts`); datos del coach sintéticos y marcados como demo |
| Separación entre alumnos en el mismo navegador | OK | Claves de almacenamiento con prefijo por perfil (`lib/learner-scope.ts`); `tests/unit/learner-scope.test.ts` (13 pruebas) |
| Texto libre en eventos | OK | `events.ts` guarda solo la longitud de respuestas abiertas; `tests/unit/events-persistence.test.ts` |
| RLS y autorización | Escrito, sin aplicar | RLS activado en las 10 tablas de `supabase/migrations/20261204000100_core_schema.sql`; las migraciones no se han aplicado a ningún proyecto (requiere credenciales y confirmación del propietario) |
| Storage de evidencias | Escrito, sin aplicar | Bucket privado y URLs firmadas en `20261204000200_evidence_storage.sql`; sin aplicar |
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
- RLS solo se ha revisado leyendo el SQL; no hay pruebas contra una base real.
