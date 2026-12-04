# Arquitectura técnica propuesta

## Stack inicial
Next.js + TypeScript estricto, Tailwind y componentes accesibles (shadcn/ui como referencia). Supabase/PostgreSQL para Auth, datos y Storage en fase 2. React Three Fiber/Three.js solo cuando 3D aporte valor, Blockly para bloques, Monaco para edición; considerar Pyodide para Python aislado, motor 2D propio o Matter.js según necesidad y Webots en fase avanzada. Vercel como opción de despliegue; evaluar servicios aislados para compilación y simulación intensiva. Verificar versiones, compatibilidad y licencias antes de instalar. No contratar servicios en fase 1.

## Estructura propuesta
app/ rutas y layouts; components/ UI y recursos; features/ módulos; content/ contenido versionado en JSON/TS/Markdown con esquemas y validación; lib/ lógica, adaptadores y tipos; simulators/ motores puros y modelos; supabase/migrations/ esquema y políticas; tests/ unitarios, integración, e2e; docs/ especificaciones y registros. Mantener separación de dominios, no componentes monolíticos. Server/client boundaries explícitos, validación en servidor, errores visibles y registro sin secretos.

## Fase 1 — sin dependencia externa de datos
Prototipo navegable con fixtures sintéticos identificados como demo, adaptador de persistencia local para preferencias y progreso demo; no guardar datos reales de menores. Sin login ficticio presentado como real. La selección de rol demo no otorga acceso real. Migrar a repositorios y servicios autenticados en fase 2. Un motor LED puro testeable. Documentar limitaciones y sustitución futura de adaptadores.

## Fase 2+
Autenticación real, roles, equipos, RLS, almacenamiento de evidencias privado con URLs temporales, validación de servidor y segregación de acceso. El coach no puede ver equipos ajenos sin permiso. Auditoría de cambios sensibles. API IA solo en servidor, secretos por entorno, datos minimizados, límites de consumo. Ejecución de código estudiantil aislada con límites de CPU, memoria y tiempo; sin acceso a red o secretos por defecto. Preferir simulación cliente para modelos ligeros.

## Estrategia de calidad
Lint, typecheck, tests unitarios y de integración, build producción, e2e para flujos críticos y revisión visual en varios tamaños. Scripts reproducibles en package.json. Lockfile, .env.example sin secretos, README de arranque y migraciones reproducibles. Revisar dependencias y errores de consola. No depender de capturas para validar comportamiento. No afirmar soporte físico o compatibilidad con placas sin pruebas o documentación.

## Motor de lecciones (Fase 1.1, implementado)

| Capa | Archivos | Responsabilidad |
|---|---|---|
| Contenido | `content/lessons/*.ts`, `content/glossary.ts`, `content/illustrations.ts` | Lecciones versionadas por semver. Glosario con definición Kids y técnica. Sintaxis `[[id\|texto]]` |
| Modelo | `lib/lessons/types.ts` | 17 tipos de bloque: exposición (texto, aviso, misión, ilustración, concepto, fórmula, ejemplo resuelto, código, tarjetas, aplicación en robot) y evaluables (opción múltiple, predicción, ordenar, asociar, numérico, respuesta abierta, interactivo). Compuertas `none`, `attempt` o `correct` |
| Lógica | `lib/lessons/grading.ts`, `progress.ts`, `mastery.ts`, `events.ts`, `validate.ts` | Funciones puras: calificación, transiciones de progreso, dominio y validación. Almacenamiento con respaldo en memoria (`lib/storage.ts`) |
| Simulación | `simulators/kids-circuit.ts`, `sense-think-act.ts`, `ohm.ts`, `led.ts` | Modelos deterministas sin React |
| UI | `features/lesson-engine/*`, `features/kids/*` | Reproductor, bloques, interactivos y mapa Kids. Interfaz Kids y Engineering sobre el mismo motor |
| Ruta | `app/lecciones/[id]/page.tsx` | SSG con `generateStaticParams`; `dynamicParams = false` |

El progreso se lee con `useSyncExternalStore` desde un snapshot en caché. La UI nunca escribe en `localStorage` directamente. En fase 2 el adaptador de almacenamiento y el buzón de eventos se sustituyen por repositorios autenticados. La calificación de evaluaciones sumativas debe pasar al servidor, porque hoy las respuestas viajan con el contenido. El validador se ejecuta en las pruebas sobre todo el registro: un error de contenido rompe `npm test`.
