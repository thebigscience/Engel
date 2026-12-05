# Preparación para producción

**Actualizado:** 2026-12-05 · **Autor:** Claude Code

**Estado: NO apta para estudiantes reales.** La aplicación funciona de forma local y está probada (`docs/TEST_REPORT.md`). Para que la usen menores faltan decisiones y recursos que no dependen del código.

## Bloqueos

| # | Bloqueo | Por qué importa | Quién lo resuelve |
|---|---|---|---|
| 1 | No hay proyecto Supabase conectado (no existe `.env.local`) | Sin cuentas reales todo el progreso vive en el `localStorage` de un navegador; el coach solo ve datos sintéticos | El propietario crea el proyecto y escribe `.env.local` (nunca se pide por chat) |
| 2 | Migraciones sin aplicar, incluida `20261205000100_event_concepts` | Sin ellas no hay tablas ni RLS en el servidor; sin la última, los ids de concepto viajan dentro de `data` (funciona, con aviso) | Se aplican solo con confirmación del propietario y después se repiten las pruebas RLS contra el proyecto real |
| 3 | arduino-cli no instalado | 69 conceptos con código C++ quedan «bloqueados»: no se ha verificado que compilen. La aplicación dice «no compilado» y nunca simula una compilación | Instalarlo en un entorno aislado autorizado y habilitar `ARDUINO_CLI_ENABLE=1` solo ahí |
| 4 | Validación humana en 0 % | Nadie ha revisado el contenido: coach, especialistas, alumnos | Coach y especialistas; el registro va en `content/curriculum/reviews.ts` |
| 5 | Privacidad, consentimiento y retención sin aprobar | Los usuarios son menores | Responsable legal del programa |
| 6 | Sin despliegue autorizado | — | Propietario |
| 7 | Sin repositorio remoto | No hay copia fuera de esta máquina ni CI | Propietario: URL del repositorio o autorización para crear uno privado |

## Lista de salida (se marca solo con evidencia)

- [ ] Migraciones aplicadas en un proyecto Supabase real y pruebas RLS pasando contra él (hoy pasan en PGlite).
- [ ] Variables de entorno documentadas (`docs/SUPABASE_SETUP.md`) y configuradas en el proveedor.
- [x] Auditoría automática de accesibilidad sin violaciones: axe WCAG 2.1 A/AA en 20 pantallas × 2 temas × 2 dispositivos y la primera pantalla de 105 lecciones (`docs/ACCESSIBILITY_REPORT.md`).
- [ ] Revisión manual de accesibilidad con teclado y lector de pantalla.
- [x] Peso de carga medido por ruta (`docs/PERFORMANCE_REPORT.md`).
- [ ] Medición en un dispositivo de gama baja y presupuesto automático en CI.
- [ ] Copias de seguridad y recuperación probadas.
- [ ] Política de datos aprobada por el responsable.
- [ ] Aprobación del coach del contenido publicado (0 de 399 conceptos).
- [ ] Compilación real del C++ de los ejemplos.
- [ ] Hallazgos abiertos de severidad media resueltos: SCA-14, SCA-33, SCA-34 (`docs/REENGINEERING_TASKS.md`).

## Lo que ya protege a los alumnos en el código

- El código Python del alumno corre en un Worker sin APIs de red, con CSP y límite de 5 s. No se ejecuta en el servidor.
- `/api/compilar` está apagado por defecto. Si se habilita, pasa por un filtro de sketch y limpia la salida del compilador.
- Los eventos no guardan texto libre. Los ids de concepto se validan con su formato al registrarse (`lib/lessons/events.ts`).
- Las políticas RLS (probadas en PGlite) limitan cada fila a su propietario, su equipo o su rol.
- No hay datos reales de menores en el repositorio: el tablero del coach usa seudónimos sintéticos rotulados como tales.
- Sin recursos externos en tiempo de ejecución: fuentes, Pyodide y OpenCV.js se sirven desde el propio sitio.
