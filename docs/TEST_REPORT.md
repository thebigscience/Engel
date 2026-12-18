# Informe de pruebas

Cada ejecución registra comando, fecha, resultado y entorno. Nunca se anota un resultado que no se haya ejecutado.

| Fecha | Comando | Resultado | Notas |
|---|---|---|---|
| 2026-12-04 | `npx vitest run` | 103/103 | Fase 1.1 |
| 2026-12-04 | `PORT=3001 PLAYWRIGHT_CHANNEL=chrome npx playwright test` | 22/22 | Chrome local; 1440×900 y 390×844; servidor de desarrollo |
| 2026-12-04 | `npm run build` | salida 0 | Next 16; 3 lecciones SSG |

## Cobertura por tipo
- **Unitarias:** modelos de simulación, calificación, progreso, eventos, dominio, validador de contenido, matriz de finalización.
- **Integración de base de datos:** pendiente (F2-SCHEMA).
- **End-to-end:** navegación, lección LED, motor de lecciones (Kids y Engineering), datos dañados.
- **Autorización:** pendiente (F2-RLS).


## Ejecuciones posteriores
| Fecha | Comando | Resultado | Notas |
|---|---|---|---|
| 2026-12-04 | `npx vitest run` | 192/192 (13 archivos) | Incluye 20 de RLS en PGlite, 36 de modelos y 17 de retos e historial |
| 2026-12-04 | `PORT=3001 PLAYWRIGHT_CHANNEL=chrome npx playwright test` | 30/30 | Añade `arenas.spec.ts` (4 escenarios × 2 dispositivos) |
| 2026-12-04 | `playwright test tests/e2e/arenas.spec.ts --repeat-each=2` | 16/16 | Estabilidad tras corregir la carrera de hidratación |
| 2026-12-04 | `npm run build` | salida 0 | 4 rutas de arena estáticas |
| 2026-12-04 | `npx tsc --noEmit`, `npx eslint .` | salida 0 | — |

| 2026-12-04 | `npx vitest run` | 198/198 (14 archivos) | Añade `lesson-content-sim.test.ts`: respuestas numéricas contra el modelo, metas de diseño resolubles con E12, validador |
| 2026-12-04 | `PORT=3001 PLAYWRIGHT_CHANNEL=chrome npx playwright test` | 36/36 | Añade `labs.spec.ts` y `sim-lessons.spec.ts`; mapa Kids con 4 misiones |
| 2026-12-04 | `npm run build` | salida 0 | 5 lecciones SSG |

| 2026-12-04 | `npx vitest run` | 217/217 (15 archivos) | Añade `lesson-content-design.test.ts`: números de PWM, ultrasonido, engranajes y diferencial contra sus modelos; metas resolubles; validador; `unitStatus`; formato con signo |
| 2026-12-04 | `playwright test tests/e2e/design-lessons.spec.ts --repeat-each=2` | 16/16 | Estabilidad de los recorridos nuevos (hidratación y clics en móvil) |
| 2026-12-04 | `PORT=3001 PLAYWRIGHT_CHANNEL=chrome npx playwright test` | 44/44 | Añade `design-lessons.spec.ts` con comprobación de desplazamiento horizontal |
| 2026-12-04 | `npm run build` | salida 0 | 9 lecciones SSG; 32 páginas estáticas |

| 2026-12-04 | `npx vitest run` | 228/228 (16 archivos) | Añade `lesson-content-kids.test.ts`: clasificación de movimiento, pistas que llevan a la meta, lecturas del sensor, umbrales válidos, nivel k5, validador y mapa |
| 2026-12-04 | `PORT=3001 PLAYWRIGHT_CHANNEL=chrome npx playwright test` | 48/48 | Añade `kids-lessons.spec.ts`; mapa Kids con 6 misiones |
| 2026-12-04 | `npm run build` | salida 0 | 11 lecciones SSG; 34 páginas estáticas |
| 2026-12-04 | `npx tsc --noEmit`, `npx eslint .` | salida 0 | — |

| 2026-12-04 | `npx vitest run` | 243/243 (17 archivos) | Añade `lesson-content-arena.test.ts`: error ponderado, PD con saturación, referencias y pistas del sintonizador contra el modelo, algoritmos de laberinto, probabilidades de error, validador |
| 2026-12-04 | `playwright test tests/e2e/arena-lessons.spec.ts --repeat-each=3` | 12/12 | Estabilidad de los recorridos nuevos |
| 2026-12-04 | `PORT=3001 PLAYWRIGHT_CHANNEL=chrome npx playwright test` | 52/52 | Añade `arena-lessons.spec.ts` |
| 2026-12-04 | `npm run build` | salida 0 | 13 lecciones SSG; 36 páginas estáticas |
| 2026-12-04 | `npx tsc --noEmit`, `npx eslint .` | salida 0 | Sin avisos |

| 2026-12-04 | `npx vitest run` | 251/251 (18 archivos) | Añade `route-path.test.ts`: orden del recorrido, prerrequisitos antes, contador y siguiente misión |
| 2026-12-04 | `PORT=3001 PLAYWRIGHT_CHANNEL=chrome npx playwright test` | 54/54 | Añade `home-progress.spec.ts`: lección del motor a medias en el inicio de Line y Maze |
| 2026-12-04 | `npm run build`, `npx tsc --noEmit`, `npx eslint .` | salida 0 | 36 páginas estáticas |

**Cobertura añadida:** integración de base de datos (RLS) en PGlite; modelos de simulación; retos con solución de referencia; historial con datos corruptos; e2e de las tres arenas.

| 2026-12-04 | `npx vitest run` | 281/281 (19 archivos) | Añade `traffic-light.test.ts` (30): línea de tiempo, botón, atorado, cada motivo de fallo, referencias que cumplen, código Arduino, lección válida y estación del mapa |
| 2026-12-04 | `PORT=3001 PLAYWRIGHT_CHANNEL=chrome npx playwright test` | 56/56 | Añade Kids 3 en `kids-lessons.spec.ts`; mapa Kids con 7 misiones |
| 2026-12-04 | `npm run build` | salida 0 | 37 páginas estáticas |
| 2026-12-04 | `npx tsc --noEmit`, `npx eslint .` | salida 0 | — |

| 2026-12-04 | `npx vitest run` | 303/303 (20 archivos) | Añade `sensor-labs.test.ts` (22): cableado, saturación, umbral único imposible y calibración correcta, cableado invertido, estimación de posición; RC exacto, disparo, mediciones, eco → distancia, histéresis; catálogo |
| 2026-12-04 | `PORT=3001 PLAYWRIGHT_CHANNEL=chrome npx playwright test` | 59/60, luego 60/60 | Añade `sensor-labs.spec.ts`. Un fallo aislado en `lesson-engine.spec.ts` (mapa Kids, escritorio) no se reprodujo en 24 repeticiones ni en la segunda ejecución completa |
| 2026-12-04 | `npm run build` | salida 0 | 39 páginas estáticas |
| 2026-12-04 | `npx tsc --noEmit`, `npx eslint .` | salida 0 | — |
| 2026-12-04 | `npx vitest run` | 318/318 (21 archivos) | Añade `component-library.test.ts` (15): fuente y sección por dato, URLs https, enlaces relacionados existentes, valores clave, búsqueda (acentos, señales, varias palabras, tipo), tabla de verdad del TB6612FNG sin contradicciones, listado con estado vacío |
| 2026-12-04 | `PORT=3001 PLAYWRIGHT_CHANNEL=chrome npx playwright test` | 66/66 | Añade `library.spec.ts`: búsqueda por señal, ficha con cita, estado vacío, tabla de verdad, enlace a laboratorio, navegación; sin desplazamiento horizontal |
| 2026-12-04 | `npm run build` | salida 0 | 46 páginas estáticas |
| 2026-12-04 | `npx tsc --noEmit`, `npx eslint .` | salida 0 | — |
| 2026-12-04 | `npx vitest run` | 331/331 (22 archivos) | Añade `hbridge.test.ts` (13): medio puente, giros, frenos, libre, cortos (7 de 16), TB6612FNG contra la tabla de la hoja, combinación no listada, promedio con PWM y forma de onda |
| 2026-12-04 | `PORT=3001 PLAYWRIGHT_CHANNEL=chrome npx playwright test` | 70/70 | Añade `hbridge-lab.spec.ts`: interruptores, freno, corto, TB6612FNG con fila resaltada, PWM al 25 %, combinación no listada, standby; sin desplazamiento horizontal |
| 2026-12-04 | `npm run build` | salida 0 | 47 páginas estáticas |
| 2026-12-04 | `npx tsc --noEmit`, `npx eslint .` | salida 0 | — |
| 2026-12-04 | `npx vitest run` | 343/343 (23 archivos) | Añade `eng-motores.test.ts` (12): metas de puente H, motivos de error, solución de referencia para cada meta, números de la lección contra el modelo, validador |
| 2026-12-04 | `PORT=3001 PLAYWRIGHT_CHANNEL=chrome npx playwright test` | 72/72 | Añade `motors-lesson.spec.ts`: recorrido completo con errores guiados (sentido contrario, standby, división al revés); sin desplazamiento horizontal |
| 2026-12-04 | `npm run build` | salida 0 | 48 páginas estáticas |
| 2026-12-04 | `npx vitest run` | 362/362 (24 archivos) | Añade `robot-builder.test.ts` (19): citas de cada límite contra la biblioteca, comprobaciones, plan de pines, BOM y CSV, etapas, lectura de datos guardados y almacén |
| 2026-12-04 | `PORT=3001 PLAYWRIGHT_CHANNEL=chrome npx playwright test` | 78/78 | Añade `robot-builder.spec.ts`: errores que se corrigen, descarga CSV, pestañas con teclado, etapas, recarga, eliminar con confirmación, datos dañados y enlace del menú |
| 2026-12-04 | `npm run build` | salida 0 | 49 páginas estáticas (`/robots`) |
| 2026-12-04 | `npx vitest run` | 364/364 (24 archivos) | Añade 2 pruebas: frecuencia del PWM del UNO calculada desde el núcleo y lección `eng-pwm` con los mismos pines, frecuencias y fuentes |
| 2026-12-04 | `PORT=3001 PLAYWRIGHT_CHANNEL=chrome npx playwright test` | 78/78 | Sin pruebas nuevas; recorrido de PWM y biblioteca siguen verdes |
| 2026-12-04 | `npm run build` | salida 0 | 49 páginas estáticas |
| 2026-12-04 | `npx tsc --noEmit`, `npx eslint .` | salida 0 | — |

## Reingeniería curricular (matriz de The Big Science)
| Fecha | Comando | Resultado | Notas |
|---|---|---|---|
| 2026-12-04 | `npx vitest run` | 430/430 (27 archivos) | Añade `curriculum-coverage.test.ts` (399 conceptos, 14 elementos, 28 recursos, 12 filas, grafo sin ciclos, archivo generado igual al contenido, experimentos contra el modelo) y `experience-navigation.test.ts` |
| 2026-12-04 | Validador de contenido (`lib/lessons/validate.ts`) | 120 lecciones, 0 hallazgos | 105 de la matriz y 15 anteriores |
| 2026-12-04 | `node scripts/curriculum-coverage.mjs` | 399/399 conceptos, 105 lecciones, 294 aristas, 0 ciclos | Archivo sin cambios tras regenerar |
| 2026-12-04 | `npm run build` | salida 0 | 159 páginas estáticas |
| 2026-12-04 | `npx tsc --noEmit`, `npm run lint` | salida 0 | Sin avisos |
| 2026-12-04 | `PORT=3002 PLAYWRIGHT_CHANNEL=chrome npx playwright test tests/e2e/personas.spec.ts` | 21/21 | 7 personas × escritorio (1440×900), tableta (Galaxy Tab S4, 712×1138) y móvil (Pixel 7 a 390×844); build de producción (`next start`) |
| 2026-12-04 | `PORT=3002 PLAYWRIGHT_CHANNEL=chrome npx playwright test` | 99/99 | Suite completa: 78 anteriores (actualizadas a la nueva navegación) + 21 de personas |

**Qué comprueban los recorridos:** que la acción siguiente sea visible, que el progreso y las bitácoras sobrevivan a una recarga, un solo `h1`, cero desplazamiento horizontal y ningún error de consola. No miden comprensión ni aprendizaje.

## Reingeniería de producto, pasos 2 a 12 (2026-12-05)

| Fecha | Comando | Resultado | Notas |
|---|---|---|---|
| 2026-12-05 | `npx vitest run` | 554 pasan, 1 omitida (38 archivos) | La omitida compila de verdad los ejemplos con arduino-cli y solo corre si el compilador está instalado y habilitado (`it.skipIf`). Hoy no lo está: **la compilación real no se ha verificado** |
| 2026-12-05 | `PORT=3002 PLAYWRIGHT_CHANNEL=chrome npx playwright test` | 198 pasan, 1 omitida (199) | Build de producción. Proyectos: escritorio 1440×900, móvil Pixel 7 y tableta (solo personas). La omitida es el barrido de las 105 lecciones en móvil; por diseño solo corre en escritorio |
| 2026-12-05 | `playwright test tests/e2e/a11y.spec.ts` | 81/81 | axe WCAG 2.1 A/AA en 20 pantallas × 2 temas × 2 dispositivos, movimiento reducido y barrido de 105 lecciones (0 violaciones) |
| 2026-12-05 | `playwright test tests/e2e/personas.spec.ts --repeat-each=2` | 42/42 | Tras ajustar la espera del shell Kids (SCA-34) |
| 2026-12-05 | `npx tsc --noEmit`, `npx eslint .` | salida 0 | — |
| 2026-12-05 | `npm run build` | salida 0 | — |
| 2026-12-05 | `node scripts/quality-matrix.mjs` | 14 estados × 399 conceptos | Estructural 100 %, funcional 100 %, científica 26,3 %, pedagógica 8,5 %, humana 0 % |

**Archivos de prueba nuevos en esta reingeniería:** `quality-matrix.test.ts` (11), `events-persistence.test.ts` (9), `lesson-outline.test.ts` (3), `workbenches.test.ts` (21), `breadboard.test.ts` (17), `vision.test.ts` (8), `python-exercises.test.ts`, `arduino-codegen.test.ts`, `kids-assembly.test.ts` (7), `worked-examples.test.ts`; e2e `a11y`, `workbenches`, `protoboard`, `vision`, `code-lab` y `kids-robot3d`.

**Intermitencia conocida (SCA-39):** en Windows, la escritura de una captura de evidencia falla a veces con «UNKNOWN: open» porque otro proceso tiene el archivo abierto. Repetir con `--last-failed` pasa. No se ha modificado ninguna prueba para ocultarlo.

**Lo que las pruebas no demuestran:**
- Que los alumnos aprendan.
- Que el contenido sea correcto para un especialista: la validación humana está en 0 %.
- Que la sincronización funcione contra un Supabase real: se probó con un cliente simulado y las políticas RLS en PGlite.
- Que el C++ compile.

## Segunda reingeniería, cierre (2026-12-05)

Commit de partida `05ec5ca`; build de producción en el puerto 3002.

| Fecha | Comando | Resultado | Notas |
|---|---|---|---|
| 2026-12-05 | `npm run build` | salida 0 | — |
| 2026-12-05 | `npx tsc --noEmit`, `npx eslint .` | salida 0 | — |
| 2026-12-05 | `npx vitest run` | 637 pasan, 1 omitida (46 archivos) | Añade `mechanics-models.test.ts` (13: vuelco, pendiente, rampa, torque y tracción contra valores calculados a mano). La omitida sigue siendo la compilación real con arduino-cli |
| 2026-12-05 | `PORT=3002 PLAYWRIGHT_CHANNEL=chrome npx playwright test` | 222 pasan, 1 omitida (223), 1,6 min | Escritorio 1440×900, móvil Pixel 7 y tableta (solo personas). La omitida es el barrido de lecciones en móvil, que por diseño solo corre en escritorio. Sin reintentos |

**Lo que sigue sin demostrarse:** aprendizaje real, corrección por un especialista (validación humana 0 %), sincronización contra un Supabase real y compilación de C++.

## Tanda siguiente: datos locales, archivos de programa, monitor serie, tracción y 30 ejemplos (2026-12-05)

Commit de partida `c169a0a`; build de producción en el puerto 3002.

| Fecha | Comando | Resultado | Notas |
|---|---|---|---|
| 2026-12-05 | `npx tsc --noEmit`, `npx eslint .`, `npm run build` | salida 0 | — |
| 2026-12-05 | `npx vitest run` | 673 pasan, 1 omitida (49 archivos) | Nuevos: `local-data.test.ts` (10), `program-tools.test.ts` (15), `chassis.test.ts` (11). La omitida sigue siendo la compilación real con arduino-cli |
| 2026-12-05 | `PORT=3002 PLAYWRIGHT_CHANNEL=chrome npx playwright test` | 230 pasan, 1 omitida (231), 1,5 min | Nuevos: `local-data.spec.ts` (descargar, borrar e importar; archivo ajeno rechazado), monitor serie y archivos de programa en `code-lab.spec.ts`, tracción y chasis en `labs.spec.ts`. Escritorio y móvil. Sin reintentos |

## Ejemplos restantes y manuales (2026-12-05)

Commit de partida `a9696aa`; build de producción en el puerto 3002.

| Fecha | Comando | Resultado | Notas |
|---|---|---|---|
| 2026-12-05 | `npx tsc --noEmit`, `npx eslint .`, `npm run build` | salida 0 | — |
| 2026-12-05 | `npx vitest run` | 673 pasan, 1 omitida (49 archivos) | Sin archivos de prueba nuevos: las pruebas de ejemplos resueltos recorren el registro, así que los 97 ejemplos nuevos pasan por las mismas comprobaciones (13 partes, pasos, variación, valores) |
| 2026-12-05 | `PORT=3002 PLAYWRIGHT_CHANNEL=chrome npx playwright test` | 230 pasan, 1 omitida (231), 1,4 min | Mismo conjunto que la tanda anterior; incluye el barrido de lecciones en escritorio, que abre cada lección con los ejemplos nuevos. Sin reintentos |

Los manuales (`docs/manuals/`) se contrastaron con las etiquetas reales de la interfaz; no tienen prueba propia ni revisión de un coach.

## Experimentos diseñados y programas de la Arena Kids (2026-12-05)

Commit de partida `784b996`; build de producción en el puerto 3002.

| Fecha | Comando | Resultado | Notas |
|---|---|---|---|
| 2026-12-05 | `npx tsc --noEmit`, `npx eslint .`, `npm run build` | salida 0 | — |
| 2026-12-05 | `npx vitest run` | 857 pasan, 1 omitida (51 archivos) | Nuevos: `experiment-evidence.test.ts` (177: uno por experimento de registro y uno de conteo; recalcula la evidencia con el modelo de la unidad) y `kids-program-file.test.ts` (7). En `curriculum-coverage.test.ts`, «cada borrador sigue siendo cierto» exigía más de 150 borradores comprobados; ahora exige que se compruebe cada borrador que exista, y hoy no queda ninguno. La omitida sigue siendo la compilación real con arduino-cli |
| 2026-12-05 | `PORT=3002 PLAYWRIGHT_CHANNEL=chrome npx playwright test` | 232 pasan, 1 omitida (233), 1,3 min | Nuevo en `arenas.spec.ts`, escritorio y móvil: guardar un programa de la Arena Kids, recargar, abrirlo desde el archivo y llegar a la meta; un archivo con un bloque que el nivel no tiene se rechaza sin cambiar el programa. En la primera corrida esta prueba falló en los dos proyectos porque `getByRole("alert")` también encontraba el anunciador de rutas de Next.js (vacío). Se acotó el localizador al aviso de la arena; el texto esperado no cambió. Sin reintentos |

**Lo que sigue sin demostrarse:**
- Que los experimentos enseñen mejor que los borradores: no hay datos de alumnos.
- Que sean correctos para un docente o especialista: la validación humana sigue en 0 %.
- Los 134 experimentos diseñados antes no declaran evidencia recalculable.

## Rediseño Engel y Axel (2026-12-05)

Commit de partida `ce806dc`; build de producción en el puerto 3002.

| Fecha | Comando | Resultado | Notas |
|---|---|---|---|
| 2026-12-05 | `npx tsc --noEmit`, `npx eslint . --max-warnings=0`, `npm run build` | salida 0 | ESLint avisó de una variable sin usar en `scripts/mascot-assets.mjs`; se quitó |
| 2026-12-05 | `npx vitest run` | 865 pasan, 1 omitida (52 archivos) | Nuevo: `mascot-registry.test.ts` (8). La primera corrida falló en `kids-experience-views.test.tsx` porque `usePrefersReducedMotion` llamaba a `matchMedia`, que jsdom no tiene. Se corrigió el hook (asume «no reducir» si no existe `matchMedia`); la prueba no cambió |
| 2026-12-05 | `PORT=3002 PLAYWRIGHT_CHANNEL=chrome npx playwright test` | 232 pasan, 1 omitida (233), 1,5 min | La primera corrida tras el cambio de paleta falló en el barrido axe de lecciones: 14 lecciones de Engineering con `color-contrast` en las palabras clave del código (3,83 : 1). Se corrigió el color, no la prueba. En `personas.spec.ts` se actualizó el nombre de la estación «Taller de programación» → «Centro de programación», que cambió en el contenido. Sin reintentos |

## Cuentas administradas por el coach y acceso por ruta (2026-12-05)

Commit de partida `7d9d177`; build de producción en el puerto 3002 con `ROBOTICS_ACCESS=demo` (`scripts/serve.mjs --demo`).

| Fecha | Comando | Resultado | Notas |
|---|---|---|---|
| 2026-12-05 | `npx tsc --noEmit`, `npx eslint .`, `npm run build` | salida 0 | El `postbuild` revisa secretos en archivos versionados y en `.next/`: ninguno |
| 2026-12-05 | `npx vitest run` | 940 pasan, 1 omitida (58 archivos) | Nuevos: `access-policy` (15), `accounts` (13), `auth-routes` (11, cliente de Supabase simulado), `coach-service` (14, cliente administrador simulado), `lesson-catalog` (5), `secrets`. `tests/integration/db/rls.test.ts` se reescribió (34): el flujo anterior usaba el registro público y el código de equipo, que el requisito 32 prohíbe; se conservó la cobertura previa (asignaciones, evidencias, almacenamiento, revisiones, publicación, borrado) y se añadieron cuentas administradas, rutas, permisos, suspensión y aislamiento entre coaches. Esta prueba encontró un error real: el disparador del rol de coach corría antes de crear el perfil (Postgres ordena los disparadores por nombre); se renombró a `on_auth_user_role_sync` |
| 2026-12-05 | `playwright test tests/e2e/access.spec.ts` | 12 pasan (6 × 2 dispositivos) | API de `/api` simulada con datos sintéticos. Capturas en `docs/evidencia/acceso/`. En la primera versión la contraseña de la ficha se partía en un guion; al impedirlo se encimaba con el QR. Se reorganizó la ficha y se revisó la captura en escritorio y móvil |
| 2026-12-05 | `PORT=3002 PLAYWRIGHT_CHANNEL=chrome npx playwright test` | 244 pasan, 1 omitida (245), 1,6 min | Sin reintentos |

**Lo que no se ha probado:**
- Nada de esto corrió contra el proyecto Supabase real: faltan aplicar `20261206000100` y `20261206000200` y configurar `SUPABASE_SECRET_KEY` (requieren autorización). Las 20 pruebas obligatorias del requisito 32.12 están cubiertas con Postgres embebido y clientes simulados, no con Auth real.
- La impresión de las fichas se revisó en pantalla, no en papel.
- Los límites de intentos viven en la memoria del proceso: con varias instancias del servidor no se comparten.

## Validación científica por pruebas de referencia y evidencia de experimentos (2026-12-05)

Commit de partida `8c297be`.

| Fecha | Comando | Resultado | Notas |
|---|---|---|---|
| 2026-12-05 | `npx vitest run tests/unit/science` | 276 pasan (10 archivos) | Electricidad 30, mecánica 35, sensores 35, Rescue Line 15, control 25, cuadrícula y comunicación 25, visión 34, especialización 21, programas 40, actividades 16. Esperados calculados a mano o desde la fuente citada; nunca llamando al modelo |
| 2026-12-05 | `npx vitest run tests/unit/experiment-evidence.test.ts` | 308 pasan | 176 experimentos de registro + 130 escritos en su unidad, recalculados con el modelo y la configuración de la unidad; comprueba también que los 4 sin evidencia tienen su razón registrada |
| 2026-12-05 | `node scripts/quality-matrix.mjs` | científica 375/399 (94 %) | Antes 115/399 (28,8 %). Experimento verificado: 306 cumple, 4 parcial (antes 310 cumple sin distinguir). Pedagógica 300/399 (antes 301) por ese cambio |
| 2026-12-05 | `npx tsc --noEmit`, `npx eslint` sobre los archivos cambiados | salida 0 | |
| 2026-12-05 | `npx vitest run` | 1347 pasan, 1 omitida (68 archivos) | |

**Defectos de modelo encontrados por las pruebas** (detalle en `SIMULATOR_VALIDATION.md`): `gyro-drift` integraba un paso de más; `simulateLoop` medía el error de régimen después de aplicar la carga (20,5 en vez de 20 con P); `img-perspective` daba razón 1 cerca de 42 % en vez de 35 %; `prog-debug` mostraba un promedio (8569) imposible con un `int` de 16 bits. Se corrigieron los modelos, no las pruebas, y se actualizaron los textos que citaban los valores anteriores (experimentos 2.6-030 y 2.6-031, pregunta de 2.3-019).

**Lo que no se ha probado:**
- Ningún especialista revisó los modelos ni las fuentes transcritas en las pruebas: la verificación es automática.
- 24 conceptos sin cantidades que contrastar siguen pendientes (12 sin modelo y 12 actividades conceptuales).
- No hay contraste con mediciones de hardware real.

### Ejemplos con dibujos Kids (2026-12-05)

| Fecha | Comando | Resultado | Notas |
|---|---|---|---|
| 2026-12-05 | `npx vitest run tests/unit/kids-visual-examples.test.ts` | 102 pasan | Hay un ejemplo por concepto Kids (98) y ninguno fuera de Kids. Cada uno se resuelve con controles válidos del modelo, sin llaves sin sustituir, sin cuadros iguales y con ilustraciones existentes. Rueda de 6,5 cm: π·6,5 = 20,4 cm; LED: (5 − 2) V / 220 Ω = 13,6 mA, calculados a mano. Se publican 98 bloques |
| 2026-12-05 | `npx vitest run tests/unit/kids-visual-example-view.test.tsx` | 98 pasan | Componente real: cada cuadro tiene dibujo (SVG, clasificación o código), el texto resuelto y ningún control; el dibujo es `inert` |
| 2026-12-05 | `node scripts/quality-matrix.mjs` | pedagógica 395/399 (99 %) | Antes 300/399 (75,2 %). Ejemplo Kids: 98 cumple |
| 2026-12-05 | `npx tsc --noEmit`, `npx eslint` sobre los archivos cambiados | salida 0 | |
| 2026-12-05 | `npx vitest run` | 1547 pasan, 1 omitida (70 archivos) | |
| 2026-12-05 | `npx next build` + `next start` en el puerto 3002 | Revisión en el navegador | `kids-ruedas-y-ejes`, pantalla «¿Qué descubriste?»: el ejemplo aparece antes de la pregunta, en escritorio (dos cuadros en fila) y en móvil a 375 px (en columna). Revisada a ojo la escena nueva de umbral de línea en `kids-umbral-y-calibracion` y `line-calibracion-y-color`. Las otras cuatro escenas nuevas solo tienen la prueba de render |

**Hallazgos de la prueba de render:**
- 5 modelos no dibujaban nada; ahora tienen escena.
- La vista de código tenía un `<pre tabindex=0>` dentro de un contenedor `aria-hidden`. Ahora el dibujo es `inert`.
- La etiqueta «1 vuelta = …» del dibujo de rueda tapaba la rueda; ahora va debajo de la flecha.

### Engineering en móvil y laboratorios (2026-12-05)

| Fecha | Comando | Resultado | Notas |
|---|---|---|---|
| 2026-12-05 | `npx vitest run tests/unit/formula-lines.test.ts` | 3 pasan | Separa por «;» o por tres o más espacios; «F = τ / r  ≤  μ · N» no se parte |
| 2026-12-05 | `npx tsc --noEmit`, `npx eslint .` | salida 0 | |
| 2026-12-05 | `npx vitest run` | 1550 pasan, 1 omitida (71 archivos) | |
| 2026-12-05 | `PORT=3002 PLAYWRIGHT_CHANNEL=chrome npx playwright test` sobre `next build` + `next start` | 244 pasan, 1 omitida (245) en 1,6 min | Las capturas de `docs/evidencia` se regeneraron |
| 2026-12-05 | Revisión en navegador a 375 px | `line-calibracion-y-color` | El índice plegable se abre, salta a «Cálculo», se cierra y muestra «Sección 2 de 6»; cada ecuación va en su renglón. `/labs/reflectancia`: el laboratorio aparece antes del modelo |

**No probado:** las otras siete disciplinas de Engineering en móvil; el protoboard con el dedo (agujeros de unos 8 px).


## Coach, unidades nuevas, revisión docente, compilación, protoboard táctil, marca y nada que requiera hardware (2026-12-18)

| Fecha | Comando | Resultado | Notas |
|---|---|---|---|
| 2026-12-18 | `npx tsc --noEmit -p .` y `npx eslint .` | Sin errores | |
| 2026-12-18 | `npx vitest run` | 1618 pasan, 1 omitida (78 archivos) | En una segunda corrida, `lesson-content-sim` y `lesson-engine` (validan las 123 lecciones) pasaron de 5 s con la máquina cargada; solas pasan 29 de 29. No es un fallo de aserción |
| 2026-12-18 | `npx vitest run tests/integration/db/rls.test.ts` | 39 pasan | Incluye la revisión docente del contenido (PGlite, no el proyecto real) |
| 2026-12-18 | `npm run build` (incluye `check-secrets --build`) | Compila; sin secretos | |
| 2026-12-18 | `PORT=3002 PLAYWRIGHT_CHANNEL=chrome npx playwright test` sobre `next build` + `next start --demo` | 247 pasan, 2 omitidas (249) en 2,5 min | Nuevas: `landing.spec` (escritorio y móvil) y protoboard táctil (solo móvil; en escritorio se omite). `home-progress` y `navigation` esperan ahora la unidad 0 de Line como primera misión |
| 2026-12-18 | Revisión en navegador a 375 px (build de producción) | Sin desbordes horizontales ni controles de menos de 24 px | Primer paso de una lección por disciplina (8 de 8), Line 0, Line 10, Maze 4, `/conoce`, `/coach/evidencias`, `/coach/analitica`, `/coach/revision`. Protoboard: primer toque marca, segundo elige; con ratón un clic basta; el selector de fila y columna monta el LED |
| 2026-12-18 | Servicio de compilación en local, sin Docker | `/health` y `/compile`: 401 sin token, 503 con token («Docker o la imagen…») | **Nada se compiló de verdad**: no hay Docker ni imagen construida |
| 2026-12-18 | `node scripts/quality-matrix.mjs` | Validación humana 0 % (0/399) | Ninguna revisión registrada; no se registró ninguna por pruebas |
| 2026-12-18 | Entrada por tipo de cuenta: `npx vitest run` | 1623 pasan, 1 omitida (78 archivos) | Nuevas: `access-policy` (inicio por cuenta, páginas de entrada, destino tras iniciar sesión) y `auth-routes` (vuelve a la página pedida solo si la ruta la incluye) |
| 2026-12-18 | Entrada por tipo de cuenta: `playwright test` (modo demo) | 247 pasan, 2 omitidas | |
| 2026-12-18 | Navegador, `serve.mjs --controlled`, sin sesión | `/` → `/conoce` → «Entrar» → `/ingresar`; `/lecciones/eng-pwm` → `/ingresar?siguiente=…` y las dos puertas lo conservan; con cookie caducada, 200 sin ciclos | El formulario envía `siguiente` (petición interceptada en la página, no llegó a Supabase) |
| 2026-12-18 | Portada: `npx tsc --noEmit -p .`, `npx eslint .` | Sin errores | |
| 2026-12-18 | Portada: `npx vitest run` | 1627 pasan, 1 omitida (79 archivos) | Nueva: `line-field` (pista de la portada: lazo cerrado, lecturas de cinta, piso y hueco) |
| 2026-12-18 | Portada: `npm run build` y `playwright test` (modo demo) | Compila, sin secretos; 251 pasan, 2 omitidas (253) | `landing.spec`: título nuevo; nuevas, la pista no arranca con movimiento reducido y el botón la controla, y las puertas del cierre llevan a cada entrada |
| 2026-12-18 | Portada en navegador a 1280 y 375 px (build de producción) | Sin desbordes horizontales ni controles de menos de 24 px | |
| 2026-12-18 | Kids: `npx tsc --noEmit -p .`, `npx eslint .` | Sin errores | |
| 2026-12-18 | Kids: `npx vitest run` | 1635 pasan, 1 omitida (80 archivos) | Nueva: `kids-pages` (partes de cada paso, predicción junto a su experimento, ejemplo después de su actividad, ningún bloque perdido ni repetido en las 34 misiones). `kids-experience-views`: la prueba de «Clasifica» toma sus datos del concepto (cables de colores), porque tipos de datos ya no tiene esa clasificación. Se regeneraron `outlines.json`, `CURRICULUM_COVERAGE.json` (la explicación media de Kids pasa de 110 a 133 caracteres) y `CURRICULUM_QUALITY_MATRIX.json` (métricas sin cambio) |
| 2026-12-18 | Kids: `npm run build` y `PORT=3002 playwright test` (modo demo) | Compila, sin secretos; 250 pasan, 2 omitidas, 1 intermitente | `lesson-engine` y `kids-lessons` agregan los «Siguiente» entre partes (una pregunta por parte; el «Dato» y la explicación del corto aparecen después de la actividad) y los textos nuevos («Un LED que no enciende», parejas de pines). La intermitente fue el contraste del botón de tema en `/?ruta=line` (página sin cambios): `a11y.spec` repetido 3 veces, 267 de 267 |
| 2026-12-18 | Recorrido Kids en teléfono de 390 px, cada parte de cada paso (build de producción) | 577 pantallas; sin errores, sin desbordes horizontales; alto mediano 969 px (antes 1162), p90 1492 (antes 2202), máximo 2310 (antes 3514); palabras p90 111 (antes 151) | Los controles pequeños que quedan son radios de 20 px dentro de etiquetas de 53 px y cajas de diagramas de 28–32 px. Encabezado revisado también a 768 y 1280 px |
