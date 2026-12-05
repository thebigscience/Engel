# Tareas de la reingeniería

**Actualizado:** 2026-12-05 · **Autor:** Claude Code · **Hallazgos:** `docs/SOURCE_CODE_AUDIT.md` (SCA-01 a SCA-40)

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
| (este) | 12 | Pruebas completas, informes y corrección SCA-35 |

## Estado por hallazgo

| ID | Resumen | Estado | Evidencia o pendiente |
|---|---|---|---|
| SCA-01 | `unitElements` daba por cumplidos 7-008, 7-013 y 7-014 | Resuelto `399adcd` | `quality-matrix.test.ts` construye casos negativos para cada elemento |
| SCA-02/03 | Variante «visual» sin ilustraciones | Resuelto `d9adeef` | El validador exige ilustración en todas las opciones |
| SCA-04 | Todos los conceptos Kids con los mismos dos pasos | **Parcial** | Reproductor Kids propio, misión ilustrada, predicción y conexiones. Cada concepto sigue compilando a «Descubre» y «Comprueba»: faltan tipos de experiencia con composición propia |
| SCA-05 | Un paso por concepto en Engineering | **Parcial** `3f73b50` | `ConceptRenderer` agrupa idea, modelo, experimento, práctica, robot y conexiones. No hay estructuras distintas por disciplina |
| SCA-06 | Prerrequisitos deducidos de la secuencia | Resuelto `3f73b50` | Grafo tipado (requiere, recomienda, relaciona, secuencia) con validación de ciclos y referencias. 103 conceptos quedan en «parcial» en la matriz |
| SCA-07 | Experimentos generados sin diseño | **Parcial** `9a57ae6` | Lo derivado se publica como «borrador». Hay 99 conceptos con experimento diseñado y 211 en parcial |
| SCA-08 | 8 ejemplos resueltos sin estructura | **Parcial** `3f73b50` | 133 ejemplos con 13 partes calculados en código (124 conceptos cumplen). Quedan 275 en parcial |
| SCA-09 | «Volver al mapa» llevaba al inicio | Resuelto `d9adeef` | e2e personas |
| SCA-10 | Scroll suave sin movimiento reducido | Resuelto `d9adeef` | e2e a11y (movimiento reducido) |
| SCA-11 | `LessonPlayer` monolítico | Resuelto `d9adeef` | Núcleo común y reproductores Kids y Engineering |
| SCA-12 | Shell del alumno con «Panel del coach» | Resuelto `d9adeef` | KidsShell sin opciones administrativas; selector solo en demo |
| SCA-13 | Catálogo completo en todas las rutas | Resuelto `d9adeef`, `6aef680` | Sincronización diferida y esquemas de lección (SCA-36) |
| SCA-14 | Laboratorios en una clave global de localStorage | **Abierto** | `ra:model-lab:v1` en `features/lesson-engine/model-lab-core.tsx` no separa por usuario ni versión |
| SCA-15 | Concepto deducido del prefijo del bloque | Resuelto `d9adeef`, `889fbc9` | `conceptId`, `attemptId` y `experimentId` en el evento y en la fila sincronizada |
| SCA-16 | Tablero sintético también con cuenta real | **Parcial** | `CoachLive` muestra los equipos reales arriba y el tablero demo queda rotulado como sintético, pero sigue visible con sesión |
| SCA-17 | «Mi robot» sin construcción | Resuelto `adf4913` | Taller 3D de 12 piezas; `kids-assembly.test.ts`, e2e `kids-robot3d` |
| SCA-18 | Kids sin recursos visuales propios | Resuelto `d9adeef` | 9 estaciones ilustradas, mapa como pista (`VISUAL_ASSET_REGISTRY.md`) |
| SCA-19 | Ficha de siete filas como presentación | Resuelto `3f73b50` | `ConceptRenderer` narrativo; la ficha queda como resumen |
| SCA-20 | Convolución mínima | Resuelto `9a57ae6` | Banco paso a paso; `workbenches.test.ts`, e2e |
| SCA-21 | SLAM con mapa conocido | Resuelto `9a57ae6` | SLAM introductorio en cuadrícula con partículas |
| SCA-22 | Kalman sin desglose | Resuelto `9a57ae6` | Banco con P, Q, R, K por iteración y banda ±2σ |
| SCA-23 | Sin ejecución de C++ ni Python | **Parcial** `65fa5b7` | Python real (Pyodide). C++ **bloqueado**: falta arduino-cli |
| SCA-24 | Dependencias | Resuelto | Autorizadas e instaladas |
| SCA-25 | Supabase sin conectar | **Bloqueado** | El propietario creará `.env.local`; migraciones solo con su confirmación |
| SCA-26 | Sin pruebas de accesibilidad | Resuelto `6aef680` | `tests/e2e/a11y.spec.ts`; revisión manual pendiente |
| SCA-27 | Evaluaciones débiles | Resuelto `399adcd` | `assessmentIssues()` en el validador |
| SCA-28 | Respuesta correcta casi siempre primera | Resuelto `399adcd` | `displayOrder()`; prueba de distribución |
| SCA-29 | Kids sin conexiones | Resuelto `399adcd` | Prueba por misión |
| SCA-30 | Sincronización perdía el concepto | Resuelto en código `889fbc9` | **Aplicar la migración** `20261205000100_event_concepts` con confirmación del propietario |
| SCA-31 | Eventos duplicados | Resuelto `889fbc9` | `events-persistence.test.ts` |
| SCA-32 | Contraste del editor en oscuro | Resuelto `6aef680` | axe en `/labs/editor` en ambos temas |
| SCA-33 | `kids-wheels` y `kids-line-sensor` sin módulo ni prueba | **Abierto** | Extraer a `simulators/` |
| SCA-34 | Parpadeo del shell en `/?ruta=kids` | **Abierto** | Resolver la experiencia antes de pintar |
| SCA-35 | Falso negativo de evidencia científica | Resuelto (paso 12) | `quality-matrix.test.ts` |
| SCA-36 | Catálogo en páginas ligeras | Resuelto `6aef680` | `lesson-outline.test.ts` |
| SCA-37 | Violaciones de axe | Resuelto `6aef680` | `ACCESSIBILITY_REPORT.md` |
| SCA-38 | Clics perdidos en el editor | Resuelto `65fa5b7` | e2e `code-lab` |
| SCA-39 | Bloqueo de archivos de evidencia en Windows | **Abierto** (entorno) | No afecta al producto |
| SCA-40 | Precarga de enlaces | Aceptado | `PERFORMANCE_REPORT.md` |

## Prioridad sugerida para la siguiente sesión

1. **SCA-34**: parpadeo del shell Kids, lo primero que ve un alumno de primaria.
2. **SCA-33** y **SCA-14**: lógica sin prueba y datos de laboratorio sin espacio por usuario.
3. **SCA-08** y **SCA-07**: ejemplos resueltos y experimentos diseñados para los conceptos en parcial, empezando por los de cálculo (Line 2.2–2.4).
4. **SCA-04** y **SCA-05**: estructuras de experiencia por tipo y por disciplina.
5. Con autorización del propietario: Supabase (SCA-25, SCA-30) y arduino-cli (SCA-23).
6. Revisión humana: coach, especialistas y revisión manual de accesibilidad. Hoy la métrica humana es 0 %.
