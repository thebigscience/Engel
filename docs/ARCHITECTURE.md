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

## Acceso controlado por el coach (requisito 32)

| Capa | Archivos | Responsabilidad |
|---|---|---|
| Modo | `lib/access/mode.ts` | `controlled` por omisión con Supabase configurado; `demo` solo con `ROBOTICS_ACCESS=demo` o sin Supabase. Se lee en el servidor en tiempo de ejecución |
| Regla de acceso | `lib/access/policy.ts`, `lib/access/catalog.ts` | Función pura `decide(ruta, usuario)`: qué pide cada página o API (sesión, coach, ruta o lección). Normaliza la URL. Misma regla que `can_access_lesson()` en SQL |
| Proxy | `proxy.ts` | Antes de servir: sesión con `getClaims()`, `my_access()` y `decide()`. Redirige a `/ingresar`, al aviso de cuenta suspendida, al panel del coach o a la ruta del estudiante; las API reciben 401/403 |
| Clientes de Supabase | `lib/supabase/client.ts` (navegador, cookies), `server.ts` (servidor con la sesión del usuario), `admin.ts` (clave secreta, solo servidor), `keys.ts` (clasifica claves) | La clave secreta nunca se importa en código de cliente (`server-only`) |
| Acceso | `app/api/auth/*`, `features/auth/*`, `app/ingresar/*`, `app/elegir-ruta` | Inicio de sesión de estudiante (usuario y contraseña) y de coach (correo), recuperar y activar cuenta de coach, salir |
| Panel del coach | `lib/coach/service.ts`, `lib/coach/http.ts`, `app/api/coach/*`, `features/coach/students/*`, `app/coach/estudiantes`, `app/coach/equipos` | Alta individual y por CSV con revisión, fichas imprimibles con QR, edición, rutas, contenido adicional, estado, contraseña, progreso, equipos y eliminación. Cada ruta comprueba coach y propiedad antes de usar la clave secreta |
| Reglas puras de cuentas | `lib/auth/accounts.ts`, `lib/auth/rate-limit.ts`, `lib/auth/redirect.ts` | Usuarios, contraseñas generadas, validación, CSV, límite de intentos, redirecciones internas |

Tres barreras independientes: el proxy (URL), la API (servidor) y RLS (base de datos). Ninguna depende de la interfaz: ocultar un botón no es control de acceso.

Decisiones:
- **Correo técnico `.invalid`** en vez de un proveedor de usuarios propio: Supabase Auth exige un correo; un dominio reservado (RFC 2606) no tiene buzón, no se muestra y permite usar las sesiones, el hash de contraseñas y los límites de Auth sin construir un sistema propio.
- **Contraseñas legibles** (`palabra-palabra-palabra-NN`, unos 27 bits) para que un niño de primaria pueda copiarlas. El riesgo de fuerza bruta se cubre con el límite de intentos de la aplicación y de Supabase; el coach puede escribir otra más larga.
- **Límite de intentos en memoria**: suficiente para una instancia; con varias, cada una cuenta aparte. Una tienda compartida (Redis o una tabla) se añade si se despliega en varias instancias.
- **Catálogo de lecciones en SQL** generado del contenido para que RLS no dependa del cliente; una prueba lo mantiene sincronizado.
