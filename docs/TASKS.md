# Tareas — inicio

Estado inicial: prueba de comunicación reportada por Codex con salida 0; sin código de la aplicación confirmado. Verificar repositorio real antes de actualizar.

| ID | Tarea | Responsable | Estado |
|---|---|---|---|
| F1-01 | Inspeccionar entorno y repositorio; registrar decisiones | Codex | Aprobado técnicamente |
| F1-02 | Proponer UX, navegación, estructura y plan | Claude | Aprobado técnicamente |
| F1-03 | Revisar plan contra requisitos | Codex | Aprobado técnicamente |
| F1-04 | Inicializar aplicación y sistema visual | Claude | Aprobado técnicamente |
| F1-05 | Construir vistas y rutas demo | Claude | Aprobado técnicamente |
| F1-06 | Implementar lección y motor LED con tests | Claude | Aprobado técnicamente |
| F1-07 | Progreso local demo y estados | Claude | Aprobado técnicamente |
| F1-08 | Auditoría funcional, visual, seguridad y accesibilidad | Codex | Aprobado técnicamente |
| F1-09 | Correcciones verificadas | Claude + Codex | Aprobado técnicamente |
| F1-10 | Informe, arranque y revisión del usuario | Codex + usuario | Entregado, pendiente de aprobación del usuario |

Por tarea registrar objetivo, criterios, archivos, pruebas, estado, bloqueos y evidencia. Estados: pendiente, en curso, en revisión, bloqueado, aprobado. No marcar aprobado sin verificación. No abrir fase 2 todavía.

## Ejecución Fase 1
F1-01 aprobado: inventario de 18 documentos, master sin commits, Node 24 y npm 11. F1-02 en curso. F1-03 depende del plan. F1-04 abarca app, componentes, estilos y configuración; verificar instalación y build. F1-05 abarca rutas, contenido y fixtures; verificar FR-01 a FR-03, FR-06 y FR-07 en escritorio y móvil. F1-06 abarca lección, simulators y tests; comprobar FR-04/05 con los casos analíticos. F1-07 abarca adaptador local y su integración; probar reanudación y datos dañados. Riesgos principales: compatibilidad, controles sin función, confundir datos demo con evidencia y errores de unidades. F1-08 a F1-10 dependen de la implementación y la auditoría independiente.

## Fase 1.1 — Kids visual y motor de lecciones (2026-12-04)

Responsable de implementación: Claude Code. Revisión técnica de Codex y aprobación del usuario: pendientes.

| ID | Tarea | Estado | Evidencia |
|---|---|---|---|
| F11-01 | Auditoría de Fase 1: conservar shell, rutas, lección LED, motor LED y progreso v1 | Hecho | Sin cambios de comportamiento en la lección LED; sus 12 e2e siguen pasando |
| F11-02 | Modelo de contenido versionado con 17 tipos de bloque y compuertas (`lib/lessons/types.ts`) | Hecho | Tipos estrictos; `npx tsc --noEmit` limpio |
| F11-03 | Calificación determinista, errores frecuentes, barajado con semilla (`grading.ts`) | Hecho | Pruebas unitarias |
| F11-04 | Autosave, reanudación, recuperación de datos dañados o de otra versión mayor (`progress.ts`) | Hecho | Unitarias + e2e de recarga y de datos dañados |
| F11-05 | Registro local de eventos (`events.ts`): 10 tipos, tope 500, sin texto libre | Hecho | Unitarias (sanitizado, throttle, tope) |
| F11-06 | Estados de dominio transparentes (`mastery.ts`) | Hecho | Unitarias de progresión |
| F11-07 | Validador de contenido sobre todo el registro (`validate.ts`) | Hecho | Detectó un error real en la lección de Ohm (ver bitácora) |
| F11-08 | Reproductor de lecciones (Kids y Engineering), pasos bloqueados con motivo visible | Hecho | e2e escritorio y móvil |
| F11-09 | Interactivos: circuito Kids, sentir-pensar-actuar, explorador de Ohm | Hecho | Modelos puros con pruebas; e2e del circuito y del ciclo |
| F11-10 | Mapa de misiones Kids con Chispa que gana piezas | Hecho | e2e: misión completa → «1 de 3 misiones logradas» |
| F11-11 | Lecciones: `kids-que-es-un-robot`, `kids-circuito-cerrado`, `eng-ley-de-ohm` | Hecho, revisión técnica pendiente | Contenido en estado `revision-tecnica`; requiere revisión del coach |
| F11-12 | Pruebas Playwright y capturas en `docs/evidencia/*-kids-*`, `*-eng-ohm-*` | Hecho | 22/22 e2e |

## Pendiente y bloqueado (fases 2–8)

| Fase | Estado | Motivo |
|---|---|---|
| 2 · Supabase, auth, equipos, RLS | Bloqueada | Crear proyecto Supabase y claves es un recurso externo: requiere autorización del usuario. El esquema puede redactarse antes, sin aplicar migraciones |
| 3 · Academia completa | Pendiente | Las unidades Kids 2–8 y el resto de Line/Maze necesitan contenido nuevo y revisión del coach. El motor ya lo admite sin páginas nuevas |
| 4 · Labs de electrónica, código y mecánica | Pendiente | Compilación real de C++ requiere un servicio aislado (decisión de infraestructura) |
| 5 · Robot Builder y biblioteca | En curso | Biblioteca (6 fichas citadas) y constructor `/robots` hechos. Faltan torque, centro de gravedad, portafolio y la versión Kids del constructor |
| 6 · Arena | Pendiente | Los reglamentos oficiales deben aportarlos y revisarlos el coach o el usuario |
| 7 · Tutor IA y panel del coach | Bloqueada en parte | El tutor necesita una API configurada en servidor. Sin ella la UI debe decir que no está configurado |
| 8 · Preparación para producción | Pendiente | Requiere revisión de privacidad antes de cualquier uso con estudiantes reales |

## Reingeniería curricular con la matriz (2026-12-04)

Responsable de implementación: Claude Code. Revisión de Codex, del coach y aprobación del usuario: pendientes.

| ID | Tarea | Estado | Evidencia |
|---|---|---|---|
| RC-01 | Leer la matriz (PDF y JSON) y el estado del repositorio | Hecho | Catálogo `lib/curriculum/catalog.ts` con conteos exactos en pruebas |
| RC-02 | Motor de laboratorios de modelo | Hecho | `simulators/models/*`; pruebas de modelos |
| RC-03 | Unidades para los 399 conceptos (secciones 1–4) | Hecho, revisión del coach pendiente | 399/399; validador sin hallazgos |
| RC-04 | Navegación Kids y Engineering; atlas; especializaciones ocultas al principiante | Hecho | e2e navigation y personas |
| RC-05 | Auditoría de cobertura y grafo de conocimiento | Hecho | `docs/CURRICULUM_COVERAGE.*`; prueba de coincidencia |
| RC-06 | Recorridos de 7 personas en 3 dispositivos y correcciones | Hecho | 21/21; 69 capturas; 4 correcciones |
| RC-07 | Documentación e informe final | Hecho | Este archivo, bitácora, auditorías, matriz |

**Siguiente:** revisión del coach por sección; validación con estudiantes (ver `PEDAGOGICAL_AUDIT.md`); aristas de prerrequisito entre conceptos; recursos parciales (15) y no implementados (3); auditoría axe.
