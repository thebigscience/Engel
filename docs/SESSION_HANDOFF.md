# Traspaso de sesión

**Actualizado:** 2026-12-04 · **Agente:** Claude Code

## Estado actual
- Avance verificado: `node scripts/completion.mjs` (fuente: COMPLETION_MATRIX.md). Hoy: 108 funcionalidades, 36 VERIFIED.
- Cobertura curricular: `node scripts/curriculum-coverage.mjs` → 399/399 conceptos de la matriz en 105 lecciones, 294 aristas, 0 ciclos. Detalle en `docs/CURRICULUM_COVERAGE.md`.
- Pruebas: 430 unitarias e integración (27 archivos); 99 e2e (78 de funciones + 21 recorridos de persona en escritorio, tableta y móvil); validador 120 lecciones sin hallazgos; build, tipos y lint en verde.
- Commits de la reingeniería curricular: `d09b932` (catálogo y motor de modelo) a `68633b8` (cobertura y grafo), `5093744` (personas y correcciones), `07290d2` (capturas). Nada se ha subido (push) ni desplegado.

## Qué cambió en esta sesión
- Matriz de The Big Science como catálogo: `content/curriculum/matriz.json`, `lib/curriculum/*`, unidades en `content/curriculum/{kids,line,maze,spec}-*.ts`.
- Navegación Kids (Inicio, Misiones, Mi robot) y Engineering (Inicio, Aprender, Laboratorio, Mis proyectos). La ruta activa sale de `?ruta=` y, si no hay, de la guardada (`lib/experience.ts`).
- Atlas con capa de enseñanza (`content/atlas.ts`, `app/biblioteca/[id]`).
- Experimentos derivados del modelo (`lib/curriculum/experiments.ts`).
- Recorridos por persona (`tests/e2e/personas.spec.ts`), proyecto Playwright `tablet-chromium`, configuración `robotics-academy-prod` (`next start` en 3002) en `.claude/launch.json`.

## Persistencia
Todo el avance del alumno vive en `localStorage` de este navegador: progreso de lecciones, predicciones, bitácora Kids, bitácora de ingeniería (Mis proyectos), robots del constructor, historial de arenas y preferencias. No hay sincronización: el esquema y las políticas RLS de la fase 2 están probados en PGlite, pero no hay proyecto Supabase conectado. El panel del coach usa datos sintéticos con seudónimos.

## Decisiones vigentes
- Lecciones como datos, un solo reproductor; las unidades de la matriz se compilan a lecciones con el mismo motor.
- Ninguna cifra de cobertura se escribe a mano; la prueba `curriculum-coverage` compara el archivo generado con el contenido.
- Raspberry Pi, OpenCV, ROS 2, compilación real y tutor IA no se simulan como si existieran.
- Si se agrega una lección con el servidor de desarrollo encendido, hay que reiniciarlo (`dynamicParams = false`).
- Las capturas de evidencia se toman del build de producción (`PORT=3002`), sin el indicador del servidor de desarrollo.

## Bloqueos (requieren autorización o recursos externos)
- Proyecto Supabase y claves (sincronización, cuentas reales, coach con datos reales).
- Compilación Arduino/ESP32 real: servicio aislado externo.
- Tutor IA: credenciales de API en servidor.
- Validación con estudiantes reales: participantes y consentimientos.

## Próxima acción concreta
1. Revisión del coach por sección de la matriz (empezar por Kids 1.1–1.3 y Line 2.5).
2. Aristas de prerrequisito entre conceptos de lecciones distintas (hoy solo hay secuencia dentro de cada lección).
3. Auditoría automática de accesibilidad con axe en las pantallas de los recorridos.
4. Ejemplos resueltos paso a paso en Engineering (hoy 3 % de las unidades).
