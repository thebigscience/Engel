# Traspaso de sesión

**Actualizado:** 2026-12-05 (segunda reingeniería) · **Agente:** Claude Code · **Rama:** `main`, commits locales. Nada se ha subido (push) ni desplegado.

## Estado verificable hoy

| Qué | Cómo se obtiene | Valor |
|---|---|---|
| Funcionalidades | `node scripts/completion.mjs` (fuente: `COMPLETION_MATRIX.md`) | 111; 36 VERIFIED, 44 TESTED, 3 IMPLEMENTED, 3 BLOCKED, 4 IN_PROGRESS, 21 NOT_STARTED |
| Cobertura curricular | `node scripts/curriculum-coverage.mjs` | 399/399 conceptos en 105 lecciones (120 lecciones en total) |
| Calidad por concepto | `node scripts/quality-matrix.mjs` → `CURRICULUM_QUALITY_MATRIX.json` | Estructural 100 %, funcional 100 %, científica 28,8 % (115), pedagógica 21,8 % (87), humana 0 % |
| Prerrequisitos tipados | misma matriz | 399/399 conceptos |
| Ejemplos resueltos de 13 partes | misma matriz | 174 de 301 conceptos de Engineering (Line 110, Maze 55, Spec 9); Kids 0 de 98 (tienen ejemplo breve) |
| Experimentos | misma matriz | 134 diseñados, 176 borradores del modelo, 89 no pertinentes |
| Pruebas unitarias e integración | `npx vitest run` | 617 pasan, 1 omitida (compilación real con arduino-cli), 45 archivos |
| E2E | `PORT=3002 PLAYWRIGHT_CHANNEL=chrome npx playwright test` sobre `npm run build` + `next start` | Ver `TEST_REPORT.md` (corrida completa del cierre de esta sesión) |

Las cinco métricas de calidad son independientes a propósito. La validación humana es 0 % porque nadie ha revisado el contenido.

## Qué se hizo en la segunda reingeniería

| Commit | Contenido |
|---|---|
| `7a10520` | SCA-34 (shell en servidor), SCA-33 (modelos Kids con pruebas), SCA-14 (perfiles y espacio por alumno), SCA-16 (coach real y demo separados), SCA-23 (contenedor de compilación), SCA-39 |
| `6d63e43` | SCA-04: diez tipos de experiencia Kids con su secuencia de pantallas; interactivos de anatomía y clasificación; contenido Kids 2.0.0 |
| `64e4329` | SCA-05: Engineering como libro de ciencia; ocho disciplinas con composición propia; índice con la sección en lectura |
| `e92cd02` | Mapa Kids con un edificio por estación; «Mi robot» guiado para primaria y taller completo |
| `4b8390f` | Prerrequisitos para los 399 conceptos; 50 ejemplos resueltos; 35 experimentos diseñados |
| (cierre) | Pruebas de referencia de mecánica, informes sincronizados, recursos corregidos, pruebas completas |

## Decisiones vigentes

- Lecciones como datos y un solo motor. Kids compone sus pantallas por tipo de experiencia (`lib/curriculum/kids-compose.ts`); Engineering, por disciplina (`features/lesson-engine/engineering/layouts.ts`).
- Las páginas ligeras usan `content/lessons/outlines.json`, nunca el catálogo completo.
- Los archivos generados (`CURRICULUM_COVERAGE.*`, `CURRICULUM_QUALITY_MATRIX.json`, `outlines.json`, `experiment-drafts.ts`) tienen prueba de sincronía. Después de cambiar contenido: `node scripts/draft-experiments.mjs`, `node scripts/lesson-outlines.mjs`, `node scripts/curriculum-coverage.mjs`, `node scripts/quality-matrix.mjs`.
- Un concepto cuenta como científicamente verificado solo si una prueba de `SCIENCE_TEST_FILES` nombra su modelo o importa su motor.
- Un experimento escrito en la unidad cuenta como diseñado; el borrador del modelo, no.
- No se simulan Raspberry Pi, ROS 2, compilación C++ ni tutor IA. OpenCV.js no se presenta como Python cv2.
- Las capturas de evidencia salen del build de producción (puerto 3002).
- No se ejecuta prettier sobre el repositorio.

## Bloqueos (requieren al propietario)

1. **Clave secreta en `.env.example`:** la copia de trabajo tiene una URL de Supabase y una clave `sb_secret_…` en `NEXT_PUBLIC_SUPABASE_ANON_KEY`. No está en ningún commit. Hay que quitarla, usar solo la clave publicable en `.env.local` y rotar la secreta.
2. **Repositorio remoto:** `origin` apunta a `thebigscience/Test`, que es **público** y solo tiene el commit `55becd6`. No se hace push hasta recibir la URL de un repositorio privado vacío.
3. **Supabase:** el propietario escribirá `.env.local`. Las migraciones, incluida `20261205000100_event_concepts`, se aplican solo con su confirmación.
4. **Compilación C++:** faltan Docker y arduino-cli; la imagen de `infra/arduino-sandbox` no se ha construido.
5. **Revisión humana:** coach y especialistas (`content/curriculum/reviews.ts` está vacío).

## Próxima acción concreta

1. Ejemplos resueltos para los 127 conceptos de Engineering que faltan (2.3 programación, 2.6 y 3.6 visión, 3.5 navegación: trazas de algoritmo).
2. Reescribir los 176 experimentos en borrador.
3. Funcionalidades sin credenciales que siguen en NOT_STARTED: exportar programas (F4-EXPORT), monitor serial del robot virtual (F4-SERIAL), exportación y borrado local de datos (parte local de F2-RETENTION), manuales (F8-MANUALS), laboratorio de tracción y chasis en `/labs`.

## Notas de entorno

- Windows: las capturas se escriben con archivo temporal y reintentos (SCA-39 resuelto).
- Si se agrega una lección con el servidor de desarrollo encendido, hay que reiniciarlo (`dynamicParams = false`).
- Archivos del usuario sin seguimiento que no se tocan ni se incluyen en commits: `content/curriculum.zip` y `docs.zip`.
