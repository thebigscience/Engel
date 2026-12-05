# Auditoría del código fuente — línea base de la reingeniería

**Fecha:** 2026-12-05 · **Commit base:** `55becd6` · **Autor:** Claude Code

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
