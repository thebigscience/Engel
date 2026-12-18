# Traspaso de sesión

**Actualizado:** 2026-12-18 (coach: evidencias, rúbrica, analítica e historial; Line 0, Line 10 y Maze 4; revisión docente; servicio de compilación; protoboard táctil; marca; nada requiere hardware) · **Agente:** Claude Code · **Rama:** `main`. `origin/main` = `9c5ae45` (subido por el propietario); lo posterior es local.

## Estado verificable hoy

| Qué | Cómo se obtiene | Valor |
|---|---|---|
| Funcionalidades | `node scripts/completion.mjs` (fuente: `COMPLETION_MATRIX.md`) | 117; 36 VERIFIED, 64 TESTED, 5 IMPLEMENTED, 4 BLOCKED, 4 IN_PROGRESS, 4 NOT_STARTED |
| Cobertura curricular | `node scripts/curriculum-coverage.mjs` | 399/399 conceptos en 105 lecciones (123 lecciones en total: 34 Kids, 55 Line, 47 Maze, contando las compartidas) |
| Calidad por concepto | `node scripts/quality-matrix.mjs` → `CURRICULUM_QUALITY_MATRIX.json` | Estructural 100 %, funcional 100 %, científica 94 % (375), pedagógica 99 % (395), humana 0 % |
| Prerrequisitos tipados | misma matriz | 399/399 conceptos |
| Ejemplos | misma matriz | Engineering: 301 de 301 resueltos de 13 partes. Kids: 98 de 98 con ejemplo con dibujos de 2 o 3 cuadros (79 dibujados por el modelo de la unidad con los números que calcula, 19 con ilustraciones) |
| Experimentos | misma matriz | 310 diseñados: 306 con evidencia recalculada por prueba, 4 con razón registrada; 0 borradores; 89 no pertinentes |
| Pruebas unitarias e integración | `npx vitest run` | 1618 pasan, 1 omitida (compilación real con arduino-cli), 78 archivos |
| E2E | `PORT=3002 PLAYWRIGHT_CHANNEL=chrome npx playwright test` sobre `npm run build` + `next start` | 244 pasan, 1 omitida (245), con `ROBOTICS_ACCESS=demo`; detalle en `TEST_REPORT.md` |

Las cinco métricas de calidad son independientes a propósito. La validación humana es 0 % porque nadie ha revisado el contenido; desde ahora se registra en `/coach/revision` (ver `docs/REVISION_DOCENTE.md`).

## Qué se hizo en la segunda reingeniería

| Commit | Contenido |
|---|---|
| `7a10520` | SCA-34 (shell en servidor), SCA-33 (modelos Kids con pruebas), SCA-14 (perfiles y espacio por alumno), SCA-16 (coach real y demo separados), SCA-23 (contenedor de compilación), SCA-39 |
| `6d63e43` | SCA-04: diez tipos de experiencia Kids con su secuencia de pantallas; interactivos de anatomía y clasificación; contenido Kids 2.0.0 |
| `64e4329` | SCA-05: Engineering como libro de ciencia; ocho disciplinas con composición propia; índice con la sección en lectura |
| `e92cd02` | Mapa Kids con un edificio por estación; «Mi robot» guiado para primaria y taller completo |
| `4b8390f` | Prerrequisitos para los 399 conceptos; 50 ejemplos resueltos; 35 experimentos diseñados |
| `05ec5ca`, `c169a0a` | Pruebas de referencia de mecánica, informes sincronizados, recursos corregidos, corrida completa de pruebas |
| `a9696aa` | Exportar, importar y borrar datos locales (F2-RETENTION, parte local); archivos de programa .json/.ino/.py (F4-EXPORT); monitor serie del robot virtual (F4-SERIAL); laboratorio de tracción y chasis (`/labs/traccion`); 30 ejemplos resueltos de Line 2.1, 2.2, 2.3 y 2.5 |
| `784b996` | 97 ejemplos resueltos: visión y autonomía de Line (2.6, 2.7), laberinto 3.1–3.7, especializaciones 4.1; manuales del alumno, coach y administración (F8-MANUALS, IMPLEMENTED) |
| `ce806dc` | Los 176 borradores de experimento reescritos como experimentos diseñados con evidencia recalculable (`content/curriculum/experiments/`, `experiment-evidence.test.ts`); guardar y abrir programas de la Arena Kids (F4-EXPORT) |

| `7d9d177` | Rediseño Engel y Axel: identidades Kids y Engineering con tokens propios, recursos del kit preparados y registrados, `LearningMascot`, Inicio Kids con Engel, mapa y lección con Engel por escena, Laboratorio como banco de instrumentos, Axel en pistas, Inicio, Laboratorio y Mis proyectos; mascota provisional retirada. Ver `docs/BRAND_IDENTITY.md` y `docs/MASCOT_INTEGRATION.md` |
| `8c297be` | Requisito 32: sin registro público; coach con correo autorizado; estudiantes creados por su coach con usuario y contraseña; «Mis estudiantes», «Equipos», fichas con QR; acceso por ruta en proxy, API y RLS; detección de secretos; `.env.example` vacío. Ver `docs/SUPABASE_SETUP.md` y `docs/SECURITY_AUDIT.md` |
| (este commit) | Pruebas de referencia científica por archivo de modelos (`tests/unit/science/`, esperados calculados a mano); 4 defectos de modelo corregidos (`gyro-drift`, error de régimen de `simulateLoop`, `img-perspective`, `prog-debug`); evidencia recalculada para 130 experimentos escritos en su unidad (`content/curriculum/experiments/evidence.ts`). Ver `docs/SIMULATOR_VALIDATION.md` |

## Decisiones vigentes

- **Acceso:** sin `ROBOTICS_ACCESS=demo` y con Supabase configurado, toda página pide sesión (`proxy.ts`, `lib/access/policy.ts`). Las pruebas e2e y la demostración usan `node scripts/serve.mjs --demo`. Nunca usar el modo demo con estudiantes.
- La clave secreta de Supabase solo la lee `lib/supabase/admin.ts` (marcado `server-only`), después de comprobar que quien llama es coach. `npm run check:secrets` corre en el gancho `pre-commit` (`git config core.hooksPath .githooks`) y después de cada build.

- Engel es el personaje de Kids y Axel el de Engineering; el coach no tiene personaje. Los recursos salen solo de `public/mascotas/` a través de `lib/mascot/registry.ts`; para regenerarlos desde el kit: `node scripts/mascot-assets.mjs "<ruta>/Engel_Kit_Plataforma"`. Nunca se usa `referencias/alternativa_rosa_secundaria/` ni las láminas.
- Los colores de ruta (`--kids`, `--line`, `--maze`) son marcas, nunca texto; para texto se usan las tintas `-ink` de cada identidad.

- Lecciones como datos y un solo motor. Kids compone sus pantallas por tipo de experiencia (`lib/curriculum/kids-compose.ts`); Engineering, por disciplina (`features/lesson-engine/engineering/layouts.ts`).
- Las páginas ligeras usan `content/lessons/outlines.json`, nunca el catálogo completo.
- Todo archivo que el alumno abre (datos exportados, programas de bloques, programas de la Arena Kids) es entrada no confiable: se reconstruye campo por campo con lista blanca (`lib/local-data.ts`, `lib/codegen/program-file.ts`, `lib/codegen/kids-program-file.ts`).
- El monitor serie interpreta los bloques, no el C++; la interfaz lo dice antes de ejecutar.
- Los archivos generados (`CURRICULUM_COVERAGE.*`, `CURRICULUM_QUALITY_MATRIX.json`, `outlines.json`, `experiment-drafts.ts`) tienen prueba de sincronía. Después de cambiar contenido: `node scripts/draft-experiments.mjs`, `node scripts/lesson-outlines.mjs`, `node scripts/curriculum-coverage.mjs`, `node scripts/quality-matrix.mjs`.
- Un concepto cuenta como científicamente verificado solo si una prueba de `SCIENCE_TEST_FILES` nombra su modelo o importa su motor. En `tests/unit/science/` el esperado se calcula a mano, nunca llamando al modelo; las actividades conceptuales sin cantidades quedan pendientes de un especialista.
- Un experimento escrito en la unidad o en un registro de `content/curriculum/experiments/` cuenta como diseñado; el borrador del modelo, no. Los de registro declaran `evidence` (controles de partida, cambio y valores citados), que la prueba recalcula; un registro no puede pisar un experimento escrito en la unidad. Los escritos en la unidad tienen su evidencia en `content/curriculum/experiments/evidence.ts` o una razón registrada para no tenerla; sin evidencia, la matriz los deja en «parcial».
- No se simulan Raspberry Pi, ROS 2 ni tutor IA. OpenCV.js no se presenta como Python cv2. La compilación C++ real vive en un servicio aparte con Docker (`infra/compile-service/`); sin él, la plataforma lo dice y no finge compilar.
- Nada en la plataforma requiere componentes físicos: lo que se hace con un kit es opcional y no cuenta para terminar (`tests/unit/no-physical-required.test.ts`).
- Una migración aplicada no se edita: el catálogo de lecciones se actualiza con un archivo `*_lesson_catalog.sql` nuevo.
- Las capturas de evidencia salen del build de producción (puerto 3002).
- No se ejecuta prettier sobre el repositorio.

## Bloqueos (requieren al propietario)

1. **Clave secreta expuesta:** una clave `sb_secret_…` estuvo en la copia de trabajo de `.env.example`. No llegó a ningún commit, pero **hay que rotarla** en el panel de Supabase.
2. **Supabase:** el propietario aplicó `20261206000100` y `20261206000200`. Falta confirmar `20261206000300` (alta de alumnos) y aplicar `20261218000100` (evidencias y rúbrica), `20261218000200` (catálogo con las lecciones nuevas) y `20261218000300` (revisión docente). Lista en `docs/SUPABASE_SETUP.md`.
3. **Compilación para placa:** hace falta un servidor con Docker; pasos en `infra/compile-service/README.md`. La imagen no se ha construido y nada se ha compilado de verdad.
4. **Revisión humana:** 0 de 399 conceptos. Docentes revisan en `/coach/revision`.
5. **Aprobación de marca:** hoja en `docs/marca/APROBACION.md`. Para mejor calidad, originales de 1024 px o vectoriales del diseñador.
6. **Consentimiento de las familias** antes de usar la plataforma con menores.

## Próxima acción concreta

0. Rotar la clave expuesta; aplicar las migraciones pendientes; probar con cuentas sintéticas el alta de alumno, subir una evidencia y revisarla con la rúbrica.
1. Firmar o comentar `docs/marca/APROBACION.md`.
2. Pedir a un docente que revise primero Line 0, Line 10 y Maze 4 y una muestra de cada ruta en `/coach/revision`.
3. Si se quiere compilar para placa: un servidor con Docker y las variables `COMPILE_SERVICE_URL` y `COMPILE_SERVICE_TOKEN` en Vercel.

## Notas de entorno

- Windows: las capturas se escriben con archivo temporal y reintentos (SCA-39 resuelto).
- Si se agrega una lección con el servidor de desarrollo encendido, hay que reiniciarlo (`dynamicParams = false`).
- Archivos del usuario sin seguimiento que no se tocan ni se incluyen en commits: `content/curriculum.zip` y `docs.zip`.
