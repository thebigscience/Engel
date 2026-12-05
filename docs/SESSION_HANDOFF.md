# Traspaso de sesión

**Actualizado:** 2026-12-05 · **Agente:** Claude Code · **Rama:** `main` (sin remoto: nada se ha subido ni desplegado)

## Estado verificable hoy

| Qué | Cómo se obtiene | Valor |
|---|---|---|
| Funcionalidades | `node scripts/completion.mjs` (fuente: `COMPLETION_MATRIX.md`) | 108; 36 VERIFIED, 39 TESTED, 3 IMPLEMENTED, 3 BLOCKED, 4 IN_PROGRESS, 23 NOT_STARTED |
| Cobertura curricular | `node scripts/curriculum-coverage.mjs` | 399/399 conceptos en 105 lecciones (120 lecciones en total) |
| Calidad por concepto | `node scripts/quality-matrix.mjs` → `CURRICULUM_QUALITY_MATRIX.json` | Estructural 100 %, funcional 100 %, científica 26,3 %, pedagógica 8,5 %, humana 0 % |
| Pruebas unitarias e integración | `npx vitest run` | 554 pasan, 1 omitida (compilación real con arduino-cli) |
| E2E | `PORT=3002 PLAYWRIGHT_CHANNEL=chrome npx playwright test` sobre `npm run build` + `next start` | 198 pasan, 1 omitida (barrido de lecciones en móvil, por diseño) |
| Accesibilidad automática | `tests/e2e/a11y.spec.ts` | 0 violaciones WCAG 2.1 A/AA (`ACCESSIBILITY_REPORT.md`) |

Las cinco métricas de calidad son independientes a propósito. Tener 399 conceptos registrados no equivale a calidad del 100 %: la validación humana es 0 % porque nadie ha revisado el contenido.

## Qué se hizo en la reingeniería (2026-12-05)

Detalle por hallazgo en `docs/REENGINEERING_TASKS.md` y commits `d9adeef` a `6aef680`, más el commit de cierre:

- Shell Kids sin opciones de coach, mascota provisional en capa propia, reproductor dividido y mapa de misiones ilustrado.
- Taller 3D «Mi robot» con lógica de montaje probada.
- Ejemplos resueltos de 13 partes, grafo de prerrequisitos tipado y `ConceptRenderer`.
- Bancos de convolución, PID, Kalman y SLAM en cuadrícula.
- Protoboard con multímetro, Vision Studio (OpenCV.js real), Python (Pyodide real en Worker aislado) y bloques Arduino a C++ (no compilado).
- Matriz de calidad de 14 estados por concepto con evidencia.
- Eventos por concepto, deduplicación y migración (sin aplicar).
- axe en pantallas clave y lecciones; esquemas de lección que bajan Inicio, Misiones, Academia y Coach de unos 690 a unos 240 KB.
- Informes: `SOURCE_CODE_AUDIT`, `REENGINEERING_TASKS`, `DESIGN_SYSTEM`, `VISUAL_ASSET_REGISTRY`, `SCIENTIFIC_REFERENCES`, `SIMULATOR_VALIDATION`, `ACCESSIBILITY_REPORT`, `PERFORMANCE_REPORT`, `TEST_REPORT`, `COMPLETION_MATRIX`, `PRODUCTION_READINESS`.

## Decisiones vigentes

- Lecciones como datos y un solo motor. Las páginas ligeras usan `content/lessons/outlines.json`, nunca el catálogo completo (lo vigila `lesson-outline.test.ts`).
- Los archivos generados (`CURRICULUM_COVERAGE.json`, `CURRICULUM_QUALITY_MATRIX.json`, `outlines.json`) tienen una prueba que falla si no coinciden con el contenido. Después de cambiar contenido hay que regenerarlos con su script.
- El barrido de accesibilidad escribe `docs/evidencia/a11y-lecciones.json`, que alimenta la matriz. Si cambia, hay que volver a correr `node scripts/quality-matrix.mjs`.
- Un concepto cuenta como científicamente verificado solo si una prueba de `SCIENCE_TEST_FILES` nombra su modelo o importa su motor (`ENGINE_MODULES`).
- No se simulan Raspberry Pi, ROS 2, compilación C++ ni tutor IA. OpenCV.js no se presenta como Python cv2.
- Las capturas de evidencia salen del build de producción (puerto 3002).
- No se ejecuta prettier sobre el repositorio.

## Bloqueos (requieren al propietario)

1. **Supabase:** el propietario escribirá `.env.local`. Las migraciones, incluida `20261205000100_event_concepts`, se aplican solo con su confirmación.
2. **arduino-cli:** no está instalado. La instalación con winget quedó colgada en esta máquina. Mientras falte, 69 conceptos C++ siguen «bloqueados».
3. **Repositorio remoto:** no hay `origin`. Para hacer push hace falta la URL o la autorización para crear un repositorio privado.
4. **Revisión humana:** coach y especialistas (`content/curriculum/reviews.ts` está vacío).

## Próxima acción concreta

1. SCA-34: eliminar el parpadeo del shell Kids en `/?ruta=kids`.
2. SCA-33: extraer `kids-wheels` y `kids-line-sensor` a `simulators/` con pruebas.
3. SCA-14: espacio por usuario y versión para los valores de los laboratorios.
4. Ejemplos resueltos y experimentos diseñados para los conceptos de cálculo en parcial (Line 2.2–2.4).

## Notas de entorno

- Windows: una captura de evidencia puede fallar con «UNKNOWN: open» (SCA-39). Se resuelve con `npx playwright test --last-failed`.
- Si se agrega una lección con el servidor de desarrollo encendido, hay que reiniciarlo (`dynamicParams = false`).
- Archivos del usuario sin seguimiento que no se tocan ni se incluyen en commits: `content/curriculum.zip` y `docs.zip`.
