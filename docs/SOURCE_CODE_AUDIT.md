# Auditoría del código fuente — línea base de la reingeniería

**Fecha:** 2026-12-05 · **Commit base:** `55becd6` · **Autor:** Claude Code

| Campo | Valor |
|---|---|
| Alcance | Código del repositorio en el commit base: contenido curricular, motor de lecciones, simuladores, persistencia y pruebas |
| Evidencia | `grep` sobre el contenido, build de producción y Playwright, citados en cada hallazgo |
| Limitaciones | Es la **línea base**: las cifras de esta página describen `55becd6` y no se actualizan. El estado vigente de cada hallazgo está en `REENGINEERING_TASKS.md` (actualizado hasta `4b8390f`) y las cifras actuales en `CURRICULUM_QUALITY_MATRIX.json` |

Cada hallazgo se comprobó contra el repositorio, no contra el informe externo. Las cifras se obtuvieron con `grep` sobre `content/curriculum/*.ts`, con el build de producción (`next start`) y con Playwright. El estado se actualiza en `docs/REENGINEERING_TASKS.md`; aquí queda la evidencia original.

Severidad: **A** bloquea el objetivo educativo o expone datos; **M** degrada la experiencia o la calidad medida; **B** mejora.

## Cifras de autoría verificadas

| Agrupación | Conceptos | `mc()` | `num()` | `order()` | `match()` | `sorter()` | `diagram()` | `worked()` | `formula()` | `code()` | `visual:` |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Kids (kids-1…4) | 98 | 87 | 3 | 6 | 2 | 8 | 18 | 0 | 0 | 14 | 3 |
| Line (line-1…7) | 162 | 79 | 76 | 7 | 0 | 4 | 12 | 4 | 85 | 40 | 4 |
| Maze (maze-1…7) | 117 | 67 | 43 | 7 | 0 | 0 | 0 | 4 | 31 | 23 | 4 |
| Especialización (spec-1) | 22 | 9 | 12 | 1 | 0 | 0 | 0 | 0 | 3 | 4 | 2 |

Coinciden con el informe externo (87 `mc()` en Kids, 8 `worked()`, 119 fórmulas, 81 fragmentos de código, 3 `visual:` en Kids). `sorter()` y `diagram()` se usan sobre todo como simulación, no como comprobación.

## Hallazgos

| ID | Archivo | Función o componente | Evidencia | Sev. | Solución propuesta |
|---|---|---|---|---|---|
| SCA-01 | lib/curriculum/units.ts | `unitElements()` | Devuelve `true` sin comprobar nada para 7-008, 7-013 y 7-014; 7-003 cuenta un simulador como «representación visual» | A | Matriz de calidad por concepto con niveles separados (registrado, desarrollado, verificado, revisado, validado) |
| SCA-02 | lib/curriculum/units.ts | `checkBlocks()` | `variant: "visual"` para toda pregunta Kids aunque las opciones no tengan ilustración | A | Opciones con ilustración obligatoria en la variante visual (el validador lo exige) y actividades manipulativas nuevas |
| SCA-03 | features/lesson-engine/blocks.tsx | `MultipleChoiceView` | Solo dibuja `o.illustration` si existe: la «variante visual» degrada a texto sin aviso | A | Igual que SCA-02 |
| SCA-04 | lib/curriculum/units.ts | `kidsSteps()` | Todos los conceptos Kids generan los mismos dos pasos (Descubre, Comprueba) con la misma secuencia de bloques | A | Tipos de experiencia con composición propia |
| SCA-05 | lib/curriculum/units.ts | `engineeringStep()` | Un paso por concepto con hasta 12 bloques apilados, igual para matemáticas, electrónica, programación y mecánica | M | Estructuras por disciplina |
| SCA-06 | lib/curriculum/units.ts | `effectiveLinks()` | El concepto anterior y el siguiente de la lección se tratan como prerrequisito y aplicación; el grafo publicado solo tiene 294 aristas de «secuencia» | A | Grafo tipado: prerrequisito obligatorio, recomendado, relación, aplicación, secuencia; validación de ciclos y referencias entre rutas |
| SCA-07 | lib/curriculum/experiments.ts | `deriveExperiment()`, `withExperiment()` | 310 experimentos se generan al cambiar un parámetro con efecto > 1 %; ninguno declara variables controladas, procedimiento ni limitaciones | A | Experimento diseñado con su esquema completo; la derivación queda como sugerencia de autoría y no cuenta como experimento verificado |
| SCA-08 | content/curriculum/*.ts | `worked()` | 8 ejemplos resueltos para 301 conceptos Engineering; ninguno declara supuestos, verificación ni aplicación por separado | A | Ejemplo resuelto con los 13 apartados; obligatorio en conceptos de cálculo, algoritmo o análisis |
| SCA-09 | features/lesson-engine/LessonPlayer.tsx | enlaces 87–91 y 307–308 | «Mapa de misiones» y «Volver al mapa» llevan a `/?ruta=kids` (inicio), no a `/misiones` | M | Enlazar a `/misiones` |
| SCA-10 | features/lesson-engine/LessonPlayer.tsx | línea 65 | `window.scrollTo({ behavior: "smooth" })` sin consultar la preferencia de movimiento reducido | M | Respetar `prefers-reduced-motion` y la preferencia del usuario |
| SCA-11 | features/lesson-engine/LessonPlayer.tsx | componente completo | 406 líneas con navegación, progreso, recompensa, finalización y presentación de ambas experiencias | M | Núcleo común y reproductores Kids y Engineering |
| SCA-12 | components/shell/AppShell.tsx | navegación del alumno | La barra del alumno (Kids incluido) muestra «Panel del coach»; el inicio muestra el selector de rutas Kids/Line/Maze a todos | A | KidsShell sin opciones administrativas; selector solo en modo demo o para usuarios autorizados |
| SCA-13 | features/account/AutoSync.tsx → lib/sync/sync.ts | importación estática | `sync.ts` importa `LESSONS`: el catálogo completo (chunk de 1 075 KB sin comprimir) se descarga en TODAS las rutas, incluso `/coach` y `/laboratorio`, aunque Supabase no esté configurado | A | Importación diferida de la sincronización solo con sesión activa |
| SCA-14 | features/lesson-engine/interactives-model.tsx | `STORE = "ra:model-lab:v1"` | Valores de los laboratorios en una sola clave global, sin usuario ni versión de contenido | M | Almacenamiento con espacio por usuario y versión |
| SCA-15 | features/lesson-engine/runtime.tsx | `ctx()` | Los eventos llevan `lessonId`, `contentVersion` y `blockId`; el concepto solo se deduce del prefijo del id del bloque | M | `conceptId`, `attemptId` y `experimentId` explícitos en cada evento |
| SCA-16 | app/coach/page.tsx | `CoachBoard` | El tablero sintético se muestra siempre, también con cuenta real | M | Demo y producción separados: el tablero sintético solo sin sesión o en modo demo |
| SCA-17 | features/kids/MyRobot.tsx | componente | Dibujo plano con piezas ganadas, selector de color y lista: no se construye nada | A | Constructor 3D guiado de un seguidor de línea |
| SCA-18 | features/kids/KidsHome.tsx, MissionsMap.tsx | componentes | El mismo personaje es el único recurso visual; el mapa es una lista de tarjetas por capítulo | M | Ilustración contextual de cada misión; recorrido ilustrado por estaciones |
| SCA-19 | features/lesson-engine/blocks.tsx | `ConceptView` | Siete filas fijas (Qué es, Por qué, Cómo, Dónde, Ejemplo, Límites, Conecta) como presentación principal | M | Renderizador narrativo con diagramas intercalados; la ficha queda como resumen |
| SCA-20 | content/curriculum/line-6.ts | 2.6-020 Convolución | Definición breve, una fórmula, un kernel y un ejercicio | A | Lección ampliada con animación del kernel paso a paso |
| SCA-21 | content/curriculum/maze-5.ts | 3.5-025 SLAM | Usa `histogram-localization` con mapa conocido (el contenido lo reconoce) | A | Mantener como prerrequisito y añadir SLAM introductorio en cuadrícula |
| SCA-22 | content/curriculum/maze-5.ts | 3.5-026 Kalman | Modelo escalar sin desglose de estado, P, Q, R, K ni varias iteraciones | A | Explicación por término, iteraciones calculadas y aviso de que es el caso de paseo aleatorio |
| SCA-23 | simulators/models/programs.ts | trazas | No ejecuta C++ ni Python (lo declara) | M | Conservar trazas; agregar Python real (Pyodide en worker) y verificación de ejemplos con arduino-cli fuera de la app |
| SCA-24 | package.json | dependencias | Sin three, editor de código, Pyodide ni OpenCV | — | Autorizadas por el usuario el 2026-12-05 e instaladas (`three`, `codemirror`, `pyodide`, `@techstark/opencv-js`) |
| SCA-25 | .env.local | Supabase | No existe: no hay proyecto conectado | Bloqueo | El usuario creará `.env.local`; no se aplican migraciones sin su confirmación |
| SCA-26 | (todo) | accesibilidad | No hay pruebas automáticas de accesibilidad | M | axe-core (ya presente como dependencia transitiva) en las e2e |

## Línea base de rendimiento (build de producción, Chrome, sin caché)

| Ruta | JS descargado (KB sin comprimir) | Archivos |
|---|---|---|
| `/` | 1 178 | 17 |
| `/?ruta=kids` | 1 344 | 20 |
| `/misiones` | 1 339 | 19 |
| `/mi-robot` | 1 344 | 20 |
| `/lecciones/kids-robots-a-tu-alrededor` | 1 155 | 19 |
| `/lecciones/line-control-pid` | 1 141 | 18 |
| `/laboratorio` | 1 135 | 14 |
| `/arena/linea` | 1 118 | 15 |
| `/coach` | 1 115 | 15 |
| `/biblioteca/tcrt5000` | 1 316 | 18 |

Todas las rutas cargan el chunk `00k7117-tnlcp.js` (1 075 KB) con el catálogo completo de lecciones (SCA-13).

## Lo que ya funciona y se conserva
- Modelos de `simulators/models/` con supuestos declarados y pruebas (electricity, mechanics, sensors, control, line, grid, vision, programs, spatial, comms, advanced).
- Arenas Kids, Line y Maze; laboratorios de `/labs`; constructor de robots; biblioteca con citas por dato.
- Esquema SQL y políticas RLS probadas en PGlite (`supabase/migrations`), cliente Supabase que se activa solo con variables.
- Progreso local con versión y recuperación de datos dañados; registro de eventos con tope y sin texto libre.

## Hallazgos durante la reingeniería (2026-12-05, commits `d9adeef` a `6aef680`)

Encontrados al implementar las comprobaciones reales, las pruebas de accesibilidad y las mediciones. Mismo formato que la tabla anterior, más el estado y el commit que lo resolvió. El seguimiento de todos está en `docs/REENGINEERING_TASKS.md`.

| ID | Archivo | Función o componente | Evidencia | Sev. | Solución | Estado |
|---|---|---|---|---|---|---|
| SCA-27 | content/curriculum/*.ts, lib/curriculum/units.ts | `assessmentIssues()` (nuevo) | Al comprobar 7-008 de verdad, 19 preguntas de dos opciones no tenían una meta de simulador que las respaldara, y en 2.6-040 dos opciones incorrectas no tenían explicación | M | Tercera opción diagnóstica en line-3, line-6, maze-4, maze-5, maze-6 y spec-1; explicaciones añadidas; la regla queda en el validador | Resuelto `399adcd` |
| SCA-28 | features/lesson-engine/blocks.tsx | `MultipleChoiceView` | Las opciones se mostraban en el orden de autoría: la correcta era la primera en 273 de 276 preguntas | A | `displayOrder()`: barajado estable por id de bloque; orden natural si las etiquetas son letras o números. La prueba exige que la correcta quede arriba en menos del 60 % | Resuelto `399adcd` |
| SCA-29 | lib/curriculum/units.ts | `kidsSteps()` | 28 conceptos Kids no mostraban ninguna conexión con otros (7-013) | M | Bloque «De dónde viene y a dónde va» con el concepto anterior y el siguiente, o con la misión vecina | Resuelto `399adcd` |
| SCA-30 | lib/sync/mappers.ts | `toEventRows()` | Al sincronizar se perdían `conceptId`, `attemptId` y `experimentId`: el aprendizaje no se podía atribuir a un concepto en el servidor | A | Columnas propias y migración `20261205000100_event_concepts`. Sin la migración, `syncAll` reintenta con los ids dentro de `data` y avisa | Resuelto en código `889fbc9`; **migración sin aplicar** |
| SCA-31 | lib/lessons/events.ts | `logEvent()` | Recargar o volver a una lección registraba otra vez `lesson_started`, `lesson_completed` o el mismo intento | M | Claves de una sola vez por lección, bloque o experimento; ventana de 1 s para eventos idénticos | Resuelto `889fbc9` |
| SCA-32 | features/code/CodeEditor.tsx | resaltado de CodeMirror | En tema oscuro el resaltado por defecto no llega a contraste AA (axe `color-contrast`); el editor de solo lectura no recibía foco | M | Paleta `--cm-*` por tema y `tabindex="0"` | Resuelto `6aef680` |
| SCA-33 | features/lesson-engine/interactives-kids.tsx | `kids-wheels`, `kids-line-sensor` | La lógica de estos dos laboratorios está dentro del componente; no hay módulo en `simulators/` ni prueba | M | Extraer a `simulators/` con pruebas de referencia | **Abierto** |
| SCA-34 | app/page.tsx, lib/experience.ts | Inicio estático | `/` es estática y lee `?ruta=kids` al hidratar: primero se pinta el shell genérico y luego el Kids (parpadeo). Las e2e de personas tuvieron que esperar al shell Kids | M | Resolver la experiencia antes de pintar: ruta propia `/kids`, o lectura en servidor de `searchParams` o de una cookie | **Abierto** |
| SCA-35 | lib/curriculum/quality-evidence.ts | `scienceTests()` | Falso negativo: `conv-bench` y `kalman-bench` tienen pruebas de referencia (Riccati, bordes de OpenCV) que importan el motor sin nombrar el id del modelo, así que la matriz decía «Ninguna prueba contrasta…» | B | Añadidos a `ENGINE_MODULES`; 2.6-020 y 3.5-026 pasan a «cumple» (científica de 25,8 % a 26,3 %) | Resuelto en esta sesión |
| SCA-36 | content/lessons/route-path.ts, features/kids/missions.ts, features/kids/useKidsProgress.ts, components/academy/UnitLessons.tsx, features/coach/CoachLive.tsx | importaciones | Después de SCA-13 seguían importando el catálogo compilado (chunk de 1,1 MB) solo para títulos y progreso: unos 690 KB comprimidos en Inicio, Misiones, Academia y Coach | A | Esquemas de lección (`content/lessons/outlines.json`) y `ProgressLesson`; prueba de equivalencia en las 120 lecciones y guarda de importaciones | Resuelto `6aef680` (unos 240 KB) |
| SCA-37 | components/shell/KidsShell.tsx, features/lesson-engine/kids/kids-player.module.css, tablas de laboratorios | marca, botones móviles, regiones con desplazamiento | axe: `label-content-name-mismatch`, `button-name`, `color-contrast` (texto sobre amarillo en oscuro), `scrollable-region-focusable` | M | Ver A11Y-01 a A11Y-06 en `docs/ACCESSIBILITY_REPORT.md` | Resuelto `6aef680` |
| SCA-38 | features/labs/registry.tsx | editor de código | En escritorio, los clics en el editor se perdían antes de hidratar (e2e intermitente) | M | El laboratorio de código se renderiza solo en el cliente (`ssr: false`) con estado de carga | Resuelto `65fa5b7` |
| SCA-39 | tests/e2e/*.spec.ts | capturas de evidencia | En Windows, escribir un PNG de evidencia falla a veces con «UNKNOWN: open» (archivo bloqueado por otro proceso). No es un fallo de la aplicación; repetir con `--last-failed` pasa | B | Escribir las capturas en un directorio temporal y moverlas al final, o reintentar la escritura | **Abierto** (entorno) |
| SCA-40 | Next `<Link>` | precarga | En producción, las páginas Kids precargan unos 215 KB de las lecciones enlazadas después de hidratar | B | Decisión: se conserva porque la siguiente misión abre sin espera. `prefetch={false}` si la red del aula lo exige | Aceptado (documentado en `PERFORMANCE_REPORT.md`) |
