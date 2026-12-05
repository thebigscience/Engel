# Tareas de la reingeniería

**Actualizado:** 2026-12-05 (segunda reingeniería, hasta `4b8390f`) · **Autor:** Claude Code · **Hallazgos:** `docs/SOURCE_CODE_AUDIT.md` (SCA-01 a SCA-40)

Estado de cada hallazgo. «Resuelto» significa que el cambio está en un commit local y tiene una prueba automática que fallaría si se revirtiera. «Parcial» significa que hay avance verificable, pero el criterio completo no se cumple. Ningún cambio se ha subido (push) ni desplegado.

## Commits de la reingeniería

| Commit | Paso | Contenido |
|---|---|---|
| `55becd6` | 1 | Auditoría de base y documentación |
| `d9adeef` | 2–3 | Shell Kids, capa de mascota, reproductor dividido, mapa ilustrado |
| `adf4913` | 4 | Taller 3D «Mi robot» |
| `3f73b50`, `d649f67` | 5–6 | Ejemplos resueltos de 13 partes, grafo de prerrequisitos tipado, ConceptRenderer |
| `9a57ae6` | 7 | Bancos de convolución, PID, Kalman y SLAM en cuadrícula |
| `65fa5b7` | 8 | Protoboard con multímetro, Vision Studio (OpenCV.js), Python (Pyodide), bloques Arduino |
| `399adcd` | 9 | Matriz de calidad: 14 estados por concepto y 5 métricas |
| `889fbc9` | 10 | Persistencia: eventos por concepto, deduplicación, migración |
| `6aef680` | 11 | Accesibilidad (axe) y rendimiento (esquemas de lección) |
| `8c711eb` | 12 | Pruebas completas, informes y corrección SCA-35 |
| `7a10520` | 2.ª-1 | SCA-34, SCA-33, SCA-14, SCA-16, SCA-23 (contenedor de compilación), SCA-39 |
| `6d63e43` | 2.ª-2 | SCA-04: diez tipos de experiencia Kids |
| `64e4329` | 2.ª-3 | SCA-05: Engineering como libro de ciencia, compuesto por disciplina |
| `e92cd02` | 2.ª-4 | Mapa Kids con un edificio por estación y «Mi robot» guiado |
| `4b8390f` | 2.ª-5 | SCA-06/07/08: prerrequisitos para los 399 conceptos, 50 ejemplos resueltos y 35 experimentos diseñados |

## Estado por hallazgo

| ID | Resumen | Estado | Evidencia o pendiente |
|---|---|---|---|
| SCA-01 | `unitElements` daba por cumplidos 7-008, 7-013 y 7-014 | Resuelto `399adcd` | `quality-matrix.test.ts` construye casos negativos para cada elemento |
| SCA-02/03 | Variante «visual» sin ilustraciones | Resuelto `d9adeef` | El validador exige ilustración en todas las opciones |
| SCA-04 | Todos los conceptos Kids con los mismos dos pasos | Resuelto `6d63e43` | Diez tipos de experiencia con secuencia propia de pantallas (descubrimiento visual, experimentación, construcción, ensamble, exploración de componente, programación, clasificación, misión, diagnóstico, mecanismo); interactivos nuevos de anatomía y clasificación. `kids-experiences.test.ts` comprueba que cada tipo tiene una secuencia distinta y que ningún bloque se pierde |
| SCA-05 | Un paso por concepto en Engineering | Resuelto `64e4329` | Ocho disciplinas con composición propia (`layouts.ts`), cada concepto con disciplina y razón cuando se aparta de su sección; formato de libro con índice del margen. `engineering-layouts.test.ts` comprueba que cada disciplina tiene su secuencia y que todos los bloques quedan agrupados |
| SCA-06 | Prerrequisitos deducidos de la secuencia | Resuelto `3f73b50`, `4b8390f` | Grafo tipado con validación de ciclos, orden y referencias. Los 399 conceptos tienen al menos una relación tipada (antes 296) |
| SCA-07 | Experimentos generados sin diseño | Resuelto `9a57ae6`, `4b8390f` y la tanda de experimentos | 310 conceptos con experimento diseñado (antes 134), 0 borradores, 89 no pertinentes con razón. Los 176 nuevos viven en `content/curriculum/experiments/` y declaran su evidencia, que `experiment-evidence.test.ts` recalcula con el modelo. Falta revisión docente |
| SCA-08 | 8 ejemplos resueltos sin estructura | Resuelto `3f73b50`, `4b8390f`, `a9696aa`, `784b996` | 301 de 301 conceptos de Engineering con ejemplo de 13 partes calculado en código. Los 98 de Kids tienen ejemplo breve en el robot por decisión, no ejemplo resuelto. Falta revisión docente |
| SCA-09 | «Volver al mapa» llevaba al inicio | Resuelto `d9adeef` | e2e personas |
| SCA-10 | Scroll suave sin movimiento reducido | Resuelto `d9adeef` | e2e a11y (movimiento reducido) |
| SCA-11 | `LessonPlayer` monolítico | Resuelto `d9adeef` | Núcleo común y reproductores Kids y Engineering |
| SCA-12 | Shell del alumno con «Panel del coach» | Resuelto `d9adeef` | KidsShell sin opciones administrativas; selector solo en demo |
| SCA-13 | Catálogo completo en todas las rutas | Resuelto `d9adeef`, `6aef680` | Sincronización diferida y esquemas de lección (SCA-36) |
| SCA-14 | Laboratorios en una clave global de localStorage | Resuelto `7a10520` | Perfiles locales y espacio por cuenta; laboratorios v2 por lección, bloque, modelo y versión mayor, con migración de v1. `learner-scope.test.ts`, e2e `learner-profiles` |
| SCA-15 | Concepto deducido del prefijo del bloque | Resuelto `d9adeef`, `889fbc9` | `conceptId`, `attemptId` y `experimentId` en el evento y en la fila sincronizada |
| SCA-16 | Tablero sintético también con cuenta real | Resuelto `7a10520` | `/coach` muestra solo equipos reales o un estado honesto; el tablero sintético vive en `/coach/demo` |
| SCA-17 | «Mi robot» sin construcción | Resuelto `adf4913` | Taller 3D de 12 piezas; `kids-assembly.test.ts`, e2e `kids-robot3d` |
| SCA-18 | Kids sin recursos visuales propios | Resuelto `d9adeef` | 9 estaciones ilustradas, mapa como pista (`VISUAL_ASSET_REGISTRY.md`) |
| SCA-19 | Ficha de siete filas como presentación | Resuelto `3f73b50` | `ConceptRenderer` narrativo; la ficha queda como resumen |
| SCA-20 | Convolución mínima | Resuelto `9a57ae6` | Banco paso a paso; `workbenches.test.ts`, e2e |
| SCA-21 | SLAM con mapa conocido | Resuelto `9a57ae6` | SLAM introductorio en cuadrícula con partículas |
| SCA-22 | Kalman sin desglose | Resuelto `9a57ae6` | Banco con P, Q, R, K por iteración y banda ±2σ |
| SCA-23 | Sin ejecución de C++ ni Python | **Parcial** `65fa5b7`, `7a10520` | Python real (Pyodide) en worker aislado, con prueba adversaria. Compilación C++ solo en contenedor Docker sin red, fijado por digest (`compile-sandbox.test.ts`); **bloqueada en esta máquina**: faltan Docker y arduino-cli, la imagen no se ha construido |
| SCA-24 | Dependencias | Resuelto | Autorizadas e instaladas |
| SCA-25 | Supabase sin conectar | **Bloqueado** | El propietario creará `.env.local`; migraciones solo con su confirmación |
| SCA-26 | Sin pruebas de accesibilidad | Resuelto `6aef680` | `tests/e2e/a11y.spec.ts`; revisión manual pendiente |
| SCA-27 | Evaluaciones débiles | Resuelto `399adcd` | `assessmentIssues()` en el validador |
| SCA-28 | Respuesta correcta casi siempre primera | Resuelto `399adcd` | `displayOrder()`; prueba de distribución |
| SCA-29 | Kids sin conexiones | Resuelto `399adcd` | Prueba por misión |
| SCA-30 | Sincronización perdía el concepto | Resuelto en código `889fbc9` | **Aplicar la migración** `20261205000100_event_concepts` con confirmación del propietario |
| SCA-31 | Eventos duplicados | Resuelto `889fbc9` | `events-persistence.test.ts` |
| SCA-32 | Contraste del editor en oscuro | Resuelto `6aef680` | axe en `/labs/editor` en ambos temas |
| SCA-33 | `kids-wheels` y `kids-line-sensor` sin módulo ni prueba | Resuelto `7a10520` | `simulators/kids-robot.ts` con pruebas analíticas |
| SCA-34 | Parpadeo del shell en `/?ruta=kids` | Resuelto `7a10520` | El servidor dibuja el shell según `?ruta=`; comprobado leyendo el HTML sin JavaScript |
| SCA-35 | Falso negativo de evidencia científica | Resuelto (paso 12) | `quality-matrix.test.ts` |
| SCA-36 | Catálogo en páginas ligeras | Resuelto `6aef680` | `lesson-outline.test.ts` |
| SCA-37 | Violaciones de axe | Resuelto `6aef680` | `ACCESSIBILITY_REPORT.md` |
| SCA-38 | Clics perdidos en el editor | Resuelto `65fa5b7` | e2e `code-lab` |
| SCA-39 | Bloqueo de archivos de evidencia en Windows | Resuelto `7a10520` | Las capturas se escriben en un archivo temporal y se renombran con reintentos (`tests/e2e/evidence.ts`) |
| SCA-40 | Precarga de enlaces | Aceptado | `PERFORMANCE_REPORT.md` |

## Prioridad sugerida para la siguiente sesión

1. Revisión docente de los experimentos y ejemplos resueltos escritos por el agente (SCA-07, SCA-08). Registrar solo revisiones que ocurran.
2. Con autorización del propietario: Supabase (SCA-25, SCA-30) y Docker + arduino-cli (SCA-23).
3. Revisión humana: coach, especialistas y revisión manual de accesibilidad. Hoy la métrica humana es 0 %.
4. Antes y después visual de la segunda reingeniería en `docs/evidencia/segunda-reingenieria/`.
