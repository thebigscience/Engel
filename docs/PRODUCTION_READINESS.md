# Preparación para producción

**Actualizado:** 2026-12-05 (acceso controlado y estado real de Supabase) · **Autor:** Claude Code

**Estado: NO apta para estudiantes reales.** La aplicación funciona de forma local y está probada (`docs/TEST_REPORT.md`). Para que la usen menores faltan decisiones y recursos que no dependen del código.

## Bloqueos

Corrección del 2026-12-05: la versión anterior decía que no existía `.env.local` y que SCA-14, SCA-33 y SCA-34 estaban abiertos. Las dos cosas eran falsas: `.env.local` existe (ignorado por git) y los tres hallazgos se resolvieron en `7a10520`.

| # | Bloqueo | Por qué importa | Quién lo resuelve |
|---|---|---|---|
| 1 | **Clave secreta de Supabase expuesta** (`sb_secret_…` en la copia de trabajo de `.env.example` y en un fragmento del caché de desarrollo servido al navegador; nunca en un commit) | Quien la tenga se salta RLS | El propietario la rota en Supabase. Ya se quitó de los archivos y hay detección de secretos (`docs/SECURITY_AUDIT.md`) |
| 2 | Migraciones `20261206000100` (cuentas controladas) y `20261206000200` (catálogo) **sin aplicar**. Proyecto Supabase conectado: el esquema base sí existe (sondeo de solo lectura en `docs/SUPABASE_SETUP.md`) | Con `.env.local` presente la aplicación arranca en acceso controlado y nadie puede entrar hasta aplicarlas | Se aplican solo con autorización del propietario; después se repiten las pruebas RLS contra el proyecto real |
| 3 | Falta `SUPABASE_SECRET_KEY` en el servidor | Sin ella el coach no puede crear estudiantes (las rutas `/api/coach` responden 503) | El propietario la escribe en `.env.local` o en el proveedor (nunca por chat) |
| 4 | Ningún recorrido de 32.12 verificado con cuentas reales | Las pruebas usan PGlite y un cliente simulado | Después de 2 y 3, con cuentas sintéticas |
| 5 | arduino-cli y Docker no instalados | El C++ de los ejemplos no se ha compilado. La aplicación dice «no compilado» y nunca simula una compilación | Instalarlos en un entorno aislado autorizado y habilitar `ARDUINO_CLI_ENABLE=1` solo ahí |
| 6 | Validación humana en 0 % | Nadie ha revisado el contenido: coach, especialistas, alumnos | Coach y especialistas; el registro va en `content/curriculum/reviews.ts` |
| 7 | Privacidad, consentimiento y retención sin aprobar | Los usuarios son menores | Responsable legal del programa |
| 8 | Sin despliegue autorizado | — | Propietario |
| 9 | Repositorio remoto: `origin` es **público** y solo tiene `55becd6`; el trabajo local va por delante y no se ha subido | No hay copia privada fuera de esta máquina ni CI. No se debe subir a un repositorio público | Propietario: URL de un repositorio privado vacío |

## Lista de salida (se marca solo con evidencia)

- [ ] Clave secreta expuesta rotada por el propietario.
- [ ] Migraciones aplicadas en el proyecto Supabase real y pruebas RLS pasando contra él (hoy pasan en PGlite: 34).
- [ ] Recorridos de acceso de 32.12 comprobados con cuentas sintéticas en el proyecto real.
- [ ] Variables de entorno documentadas (`docs/SUPABASE_SETUP.md`) y configuradas en el proveedor.
- [x] Auditoría automática de accesibilidad sin violaciones: axe WCAG 2.1 A/AA en 20 pantallas × 2 temas × 2 dispositivos y la primera pantalla de 105 lecciones (`docs/ACCESSIBILITY_REPORT.md`).
- [ ] Revisión manual de accesibilidad con teclado y lector de pantalla.
- [x] Peso de carga medido por ruta (`docs/PERFORMANCE_REPORT.md`).
- [ ] Medición en un dispositivo de gama baja y presupuesto automático en CI.
- [ ] Copias de seguridad y recuperación probadas.
- [ ] Política de datos aprobada por el responsable.
- [ ] Aprobación del coach del contenido publicado (0 de 399 conceptos).
- [ ] Compilación real del C++ de los ejemplos.
- [x] Hallazgos de severidad media SCA-14, SCA-33 y SCA-34 resueltos (`7a10520`, `docs/REENGINEERING_TASKS.md`).
- [x] Detección de secretos en el gancho `pre-commit`, después de cada build y con `npm run check:secrets`.

## Lo que ya protege a los alumnos en el código

- El código Python del alumno corre en un Worker sin APIs de red, con CSP y límite de 5 s. No se ejecuta en el servidor.
- `/api/compilar` está apagado por defecto. Si se habilita, pasa por un filtro de sketch y limpia la salida del compilador.
- Los eventos no guardan texto libre. Los ids de concepto se validan con su formato al registrarse (`lib/lessons/events.ts`).
- Las políticas RLS (probadas en PGlite) limitan cada fila a su propietario, su equipo o su rol, y desde la migración de cuentas también a las rutas que el coach habilitó.
- Sin registro público: las cuentas de estudiante las crea su coach, sin correo; las de coach solo para correos autorizados y verificados.
- El proxy bloquea por URL rutas, lecciones, laboratorios, arenas, proyectos y el panel del coach antes de servirlos.
- No hay datos reales de menores en el repositorio: el tablero del coach usa seudónimos sintéticos rotulados como tales.
- Sin recursos externos en tiempo de ejecución: fuentes, Pyodide y OpenCV.js se sirven desde el propio sitio.
