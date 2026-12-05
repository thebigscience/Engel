# Matriz de finalización

Fuente única del avance. El porcentaje lo calcula `node scripts/completion.mjs` a partir de la columna **Estado**: solo cuenta `VERIFIED`. Las pruebas (`tests/unit/completion-matrix.test.ts`) rechazan estados desconocidos e IDs duplicados.

Estados: `NOT_STARTED`, `IN_PROGRESS`, `IMPLEMENTED` (código existe), `TESTED` (pruebas automáticas pasan), `VERIFIED` (pruebas + revisión visual o de contenido + criterio de aceptación cumplido), `BLOCKED` (depende de algo externo; ver columna Pendiente).

Una fila `VERIFIED` puede tener aún una revisión de Codex o del coach pendiente: eso se anota en «Auditoría».

| ID | Fase | Funcionalidad | Req. | Depende de | Estado | Archivos | Aceptación | Pruebas / evidencia | Pendiente | Auditoría |
|---|---|---|---|---|---|---|---|---|---|---|
| F1-NAV | 1 | Shell, navegación principal, menú móvil | FR-01 | — | VERIFIED | components/shell/* | Navegación real, teclado, sin scroll horizontal | e2e navigation.spec (2 viewports) | — | Codex fase 1 |
| F1-THEME | 1 | Sistema de diseño, tokens, tema claro/oscuro | — | — | TESTED | app/globals.css, docs/DESIGN_SYSTEM.md | Tokens únicos; contraste AA | Contraste medido en fase 1 | Auditoría de contraste del modo oscuro en pantallas de fase 1.1 | Pendiente |
| F1-LAND | 1 | Página pública de presentación (visitante sin sesión) | — | F2-AUTH | NOT_STARTED | — | Explica el producto y lleva a iniciar sesión o a la demo | — | Requiere definir flujo con auth | — |
| F1-DASH | 1 | Inicio del alumno Line/Maze con siguiente misión | FR-02 | — | VERIFIED | app/page.tsx, content/lessons/route-path.ts, components/progress/LessonProgress.tsx | CTA abre lección; progreso desde evidencia | e2e navigation.spec, home-progress.spec; unit route-path | Las competencias del inicio siguen ligadas a la lección LED | Codex fase 1 |
| F1-KIDS | 1 | Mapa de misiones Kids con Chispa | FR-02 | F11-ENGINE | VERIFIED | features/kids/* | Siguiente misión clara, recompensas, progreso | e2e lesson-engine.spec; capturas kids-mapa | — | Pendiente Codex |
| F1-ENGUI | 1 | Interfaz Engineering (pasos laterales, fichas de concepto, fórmulas) | FR-04 | F11-ENGINE | VERIFIED | features/lesson-engine/* | Pasos con motivo de bloqueo; legible en móvil | e2e; capturas eng-ohm-* | — | Pendiente Codex |
| F1-COACH | 1 | Panel del coach (vista demo) | FR-07 | — | IMPLEMENTED | app/coach, components/coach/* | Datos autorizados por equipo | e2e de navegación | Solo datos sintéticos; datos reales dependen de F2 | Codex fase 1 (demo) |
| F1-STATES | 1 | Estados de error, 404, vacío y carga | — | — | TESTED | app/error.tsx, app/not-found.tsx | Mensaje accionable en cada estado | e2e 404 | Revisar estados vacíos de nuevas pantallas | — |
| F1-A11Y | 1 | Accesibilidad automatizada (axe) en pantallas clave | — | — | NOT_STARTED | — | Sin violaciones serias de axe | — | Añadir @axe-core/playwright | — |
| F1-RESP | 1 | Diseño adaptable 390 px y 1440 px | — | — | VERIFIED | * | Sin scroll horizontal; objetivos táctiles | e2e noHorizontalScroll | Tableta (768 px) sin prueba | — |
| F11-ENGINE | 1.1 | Motor de lecciones: 17 bloques, compuertas | FR-04 | — | VERIFIED | lib/lessons/types.ts, features/lesson-engine/* | Lecciones como datos; sin páginas nuevas | unit lesson-engine; e2e | — | Pendiente Codex |
| F11-SAVE | 1.1 | Autosave, reanudación y recuperación local | FR-10 | — | VERIFIED | lib/lessons/progress.ts | Sobrevive recarga; datos dañados avisados | unit + e2e | Sincronización remota en F2-PROG | Pendiente Codex |
| F11-EVENTS | 1.1 | Registro local de eventos (outbox) | — | — | VERIFIED | lib/lessons/events.ts | 10 tipos; sin texto libre; tope 500 | unit | Envío al servidor en F2-EVENTS | — |
| F11-MASTERY | 1.1 | Estados de dominio transparentes | FR-18 | — | VERIFIED | lib/lessons/mastery.ts | Reglas visibles | unit | — | — |
| F11-VALID | 1.1 | Validador de contenido del registro | — | — | VERIFIED | lib/lessons/validate.ts | Error de contenido rompe pruebas | unit | — | — |
| F2-SCHEMA | 2 | Migraciones SQL del modelo de datos | FR-08 | — | NOT_STARTED | supabase/migrations | Aplican limpias en Postgres | — | — | — |
| F2-RLS | 2 | Políticas RLS (propietario, equipo, rol) | FR-08 | F2-SCHEMA | NOT_STARTED | supabase/migrations | Acceso cruzado denegado | — | — | — |
| F2-AUTH | 2 | Autenticación real (Supabase Auth) | FR-08 | F2-SCHEMA | NOT_STARTED | — | Sesión real; sin claves en cliente salvo anon | — | Requiere proyecto Supabase (autorización del usuario) | — |
| F2-PROFILES | 2 | Perfiles y roles (alumno, coach, admin) | FR-08 | F2-AUTH | NOT_STARTED | — | Rol asignado en servidor | — | — | — |
| F2-TEAMS | 2 | Equipos y membresías | FR-07 | F2-AUTH | NOT_STARTED | — | Coach gestiona solo sus equipos | — | — | — |
| F2-ASSIGN | 2 | Asignaciones de rutas y lecciones | FR-09 | F2-TEAMS | NOT_STARTED | — | Coach asigna; alumno ve las suyas | — | — | — |
| F2-PROG | 2 | Progreso y respuestas remotos | FR-10 | F2-AUTH | NOT_STARTED | — | Progreso tras iniciar sesión en otro dispositivo | — | — | — |
| F2-EVENTS | 2 | Eventos enviados al servidor (idempotentes) | — | F2-AUTH | NOT_STARTED | — | Sin duplicados; sin texto libre | — | — | — |
| F2-EVIDENCE | 2 | Evidencias en Storage privado con URL temporal | FR-16 | F2-AUTH | NOT_STARTED | — | Solo dueño y su coach acceden | — | — | — |
| F2-HISTORY | 2 | Historial académico por alumno | FR-18 | F2-PROG | NOT_STARTED | — | Intentos sin sobrescritura | — | — | — |
| F2-CMS | 2 | Gestión de contenidos (publicación por versión) | — | F2-AUTH | NOT_STARTED | — | Solo admin publica | — | — | — |
| F2-VALID | 2 | Validación de datos en servidor | — | F2-SCHEMA | NOT_STARTED | — | Entradas inválidas rechazadas | — | — | — |
| F2-RETENTION | 2 | Exportación y eliminación de datos del alumno | — | F2-AUTH | NOT_STARTED | — | Eliminación verificable | — | Política definida por responsable | — |
| K0 | 3 | Kids 0 · Qué es un robot | — | F11-ENGINE | TESTED | content/lessons/kids-que-es-un-robot.ts | Lecciones completas y revisadas | e2e interactivo | Revisión del coach; 1 lección | Pendiente coach |
| K1 | 3 | Kids 1 · Electricidad | — | F11-ENGINE | TESTED | content/lessons/kids-circuito-cerrado.ts, features/lesson/* | Circuito virtual seguro | e2e misión completa | Revisión del coach; botón y resistencia | Pendiente coach |
| K2 | 3 | Kids 2 · Pensamiento computacional | — | F4-BLOCKS | TESTED | content/lessons/kids-programa-al-robot.ts, features/lesson-engine/interactives-sim.tsx | Programar recorrido con bloques | unit lesson-content-sim; e2e sim-lessons | Revisión del coach; condicionales | Pendiente coach |
| K3 | 3 | Kids 3 · Arduino | — | F4-BLOCKS | TESTED | content/lessons/kids-arduino-semaforo.ts, simulators/traffic-light.ts, lib/lessons/interactive-goals-traffic.ts, features/lesson-engine/interactives-traffic.tsx | Semáforo interactivo | unit traffic-light (30); e2e kids-lessons (2 viewports) | Revisión del coach; lectura analógica (potenciómetro) no cubierta | Pendiente coach |
| K4 | 3 | Kids 4 · Movimiento | — | F5-DIFF | TESTED | content/lessons/kids-ruedas.ts, features/lesson-engine/interactives-kids.tsx | Comparar configuraciones de ruedas | unit lesson-content-kids; e2e kids-lessons | Revisión del coach; rampas y tracción manipulables | Pendiente coach |
| K5 | 3 | Kids 5 · Sensores | — | F4-BLOCKS | TESTED | content/lessons/kids-sensores.ts, features/lesson-engine/interactives-kids.tsx | Detectar línea y obstáculo | unit lesson-content-kids; e2e kids-lessons | Revisión del coach; sensor de color y de luz ambiente | Pendiente coach |
| K6 | 3 | Kids 6 · Control | — | F6-KIDS | NOT_STARTED | — | Seguidor de línea por bloques | — | — | — |
| K7 | 3 | Kids 7 · Construcción | — | F5-BUILDER | NOT_STARTED | — | Robot digital modular | — | — | — |
| K8 | 3 | Kids 8 · Competencia | — | F6-KIDS | NOT_STARTED | — | Misiones de pista | — | — | — |
| L0 | 3 | Line 0 · Fundamentos | — | F11-ENGINE | NOT_STARTED | — | Diagnóstico y unidades | — | — | — |
| L1 | 3 | Line 1 · Circuitos | — | F11-ENGINE | TESTED | content/lessons/eng-ley-de-ohm.ts, content/lessons/eng-divisor-de-voltaje.ts, features/lesson/* | Circuitos y mediciones virtuales | unit lesson-content-sim; e2e sim-lessons | Kirchhoff, diodos, regulación, multímetro | Pendiente coach |
| L2 | 3 | Line 2 · C++ | — | F4-CPP | NOT_STARTED | — | Programa modular y tests | — | — | — |
| L3 | 3 | Line 3 · Arduino/ESP32 | — | F4-PWM | TESTED | content/lessons/eng-pwm.ts | Lectura de sensor y PWM | unit lesson-content-design; e2e design-lessons | Temporización sin bloqueo, UART/I2C/SPI, ADC | Pendiente coach |
| L4 | 3 | Line 4 · Motores | — | F4-HBRIDGE | TESTED | content/lessons/eng-motores.ts, lib/lessons/interactive-goals-hbridge.ts, features/lesson-engine/interactives-hbridge.tsx | Prueba de motor y diagnóstico | unit eng-motores (12); e2e motors-lesson (2 viewports) | Revisión del coach; encoders y medición real de corriente | Pendiente coach |
| L5 | 3 | Line 5 · Mecánica | — | F5-MECH | TESTED | content/lessons/eng-engranajes.ts, content/lessons/eng-robot-diferencial.ts | Comparativa de chasis | unit lesson-content-design; e2e design-lessons | Chasis y centro de masa | Pendiente coach |
| L6 | 3 | Line 6 · Sensores | — | F4-SENSORS | TESTED | content/lessons/eng-ultrasonido.ts | Curva de calibración y ruido | unit lesson-content-design; e2e design-lessons | RGB, IMU; lección propia de reflectancia (el laboratorio ya existe) | Pendiente coach |
| L7 | 3 | Line 7 · Seguimiento de línea | — | F6-LINE | TESTED | content/lessons/eng-control-linea.ts, features/lesson-engine/interactives-arena.tsx | Algoritmo probado con trayectorias | unit lesson-content-arena; e2e arena-lessons | Revisión del coach; término I y ajuste con ruido | Pendiente coach |
| L8 | 3 | Line 8 · Navegación | — | F6-LINE | NOT_STARTED | — | Escenarios y recuperación | — | — | — |
| L9 | 3 | Line 9 · Rescate | — | F6-LINE | NOT_STARTED | — | Subsistema y pruebas | — | Reglas oficiales confirmadas por el coach | — |
| L10 | 3 | Line 10 · Competición | — | F6-LINE | NOT_STARTED | — | Robot integral y portafolio | — | — | — |
| M0 | 3 | Maze 0 · Arquitectura | — | F11-ENGINE | NOT_STARTED | — | Diagrama de bloques | — | — | — |
| M1 | 3 | Maze 1 · Integración ESP32 | — | F4-PWM | TESTED | content/lessons/eng-pwm.ts | Banco de integración | unit lesson-content-design; e2e design-lessons | Drivers, I2C/UART, niveles lógicos | Pendiente coach |
| M2 | 3 | Maze 2 · Sensores | — | F4-SENSORS | TESTED | content/lessons/eng-ultrasonido.ts | Mediciones y curvas | unit lesson-content-design; e2e design-lessons | TCS34725, IMU | Pendiente coach |
| M3 | 3 | Maze 3 · Python y Linux | — | F4-PY | NOT_STARTED | — | Programa reproducible | — | — | — |
| M4 | 3 | Maze 4 · Raspberry Pi | — | — | NOT_STARTED | — | Pipeline básico | — | — | — |
| M5 | 3 | Maze 5 · Visión | — | F4-VISION | NOT_STARTED | — | Detección en imágenes de prueba | — | — | — |
| M6 | 3 | Maze 6 · Locomoción | — | F5-DIFF | TESTED | content/lessons/eng-robot-diferencial.ts, content/lessons/eng-engranajes.ts | Robot virtual con telemetría | unit lesson-content-design; e2e design-lessons | Odometría con encoders y control de rumbo | Pendiente coach |
| M7 | 3 | Maze 7 · Navegación | — | F6-MAZE | TESTED | content/lessons/eng-navegacion-laberinto.ts, features/lesson-engine/interactives-arena.tsx | Laberintos progresivos | unit lesson-content-arena; e2e arena-lessons | Revisión del coach; laberintos generados y error de sensor en la lección | Pendiente coach |
| M8 | 3 | Maze 8 · Rescate | — | F6-MAZE | NOT_STARTED | — | Detección y acción | — | Reglas oficiales confirmadas por el coach | — |
| M9 | 3 | Maze 9 · Arquitectura distribuida | — | — | NOT_STARTED | — | Pérdida de comunicación | — | — | — |
| M10 | 3 | Maze 10 · Competición | — | F6-MAZE | NOT_STARTED | — | Robot integral y bitácora | — | — | — |
| F4-LED | 4 | Simulador LED + resistencia | FR-05 | — | VERIFIED | simulators/led.ts | Casos analíticos | unit + e2e | — | Codex fase 1 |
| F4-OHM | 4 | Explorador de Ohm (I–V, potencia) | FR-06 | — | VERIFIED | simulators/ohm.ts | I=V/R; aviso > 1/4 W | unit + e2e | — | — |
| F4-KCIRC | 4 | Circuito Kids (conectividad, polaridad, corto) | FR-06 | — | VERIFIED | simulators/kids-circuit.ts | Abierto/cerrado/invertido/corto | unit + e2e | — | — |
| F4-DIVIDER | 4 | Divisor de voltaje con carga | FR-06 | — | VERIFIED | simulators/divider.ts, features/labs/ElectronicsLabs.tsx, /labs/ohm-divisor | Casos analíticos | unit + e2e labs.spec (3.75 V con R2 = 30 kΩ; aviso de carga) | — | — |
| F4-PWM | 4 | PWM: ciclo de trabajo y promedio | FR-06 | — | VERIFIED | simulators/pwm.ts, /labs/pwm | 0/50/100 % | unit + e2e (25 % → 1.25 V) | — | — |
| F4-HBRIDGE | 4 | Puente H: tabla de verdad | FR-06 | — | VERIFIED | simulators/hbridge.ts, features/labs/MotorLabs.tsx, /labs/puente-h | Contrastada con datasheet | unit hbridge (lógica del TB6612FNG contra la tabla de la hoja fila por fila, combinación no listada, 7 cortos de 16, nunca corto desde el driver, promedio ±D·VM) + e2e hbridge-lab.spec (2 viewports); revisión visual | Lección Line 4 (motores) que use el laboratorio | Pendiente Codex |
| F4-SENSORS | 4 | Sensores: ultrasonido y reflectancia | FR-06 | — | VERIFIED | simulators/ultrasonic.ts, simulators/reflectance.ts, /labs/ultrasonido, /labs/reflectancia | d = c·t/2; umbral calibrable | unit sensor-labs (calibración contra umbral único, cableado invertido, estimación de posición) + e2e labs.spec y sensor-labs.spec (2 viewports); revisión visual | Sensor de color e IMU | Pendiente Codex |
| F4-BREAD | 4 | Protoboard virtual | FR-06 | — | NOT_STARTED | — | Conexiones y validación eléctrica | — | — | — |
| F4-SCOPE | 4 | Visualización de señales (osciloscopio didáctico) | FR-06 | F4-PWM | VERIFIED | simulators/scope.ts, features/labs/SensorLabs.tsx, /labs/osciloscopio | Señal con unidades | unit sensor-labs (RC exacto con promedio D·Valto, disparo estable y sin disparo, mediciones, eco → distancia) + e2e sensor-labs.spec (2 viewports); revisión visual | Segundo canal y cursores | Pendiente Codex |
| F4-BLOCKS | 4 | Programación por bloques ejecutable | FR-11 | — | VERIFIED | simulators/blocks.ts, features/arena/KidsBlocksArena.tsx | Bloques mueven un robot virtual | unit (7) + e2e arenas.spec (desktop/móvil) | Exportar programa (F4-EXPORT) | — |
| F4-CPP | 4 | Editor C++ con verificación | FR-11 | — | NOT_STARTED | — | Errores reales; sin compilación simulada | — | Compilación real requiere servicio aislado | — |
| F4-ARDUINO | 4 | Compilación Arduino/ESP32 real | FR-11 | F4-CPP | BLOCKED | — | Compilación aislada con límites | — | Infraestructura externa (decisión y costo) | — |
| F4-PY | 4 | Entorno Python aislado | FR-11 | — | NOT_STARTED | — | Ejecución en navegador aislada | — | Evaluar Pyodide (tamaño, licencia) | — |
| F4-SERIAL | 4 | Monitor serial del robot virtual | FR-11 | F4-BLOCKS | NOT_STARTED | — | Mensajes del programa visibles | — | — | — |
| F4-VISION | 4 | Visión: umbral y segmentación en imágenes de prueba | — | — | NOT_STARTED | — | Imágenes etiquetadas | — | — | — |
| F4-EXPORT | 4 | Exportar programas | FR-11 | F4-BLOCKS | NOT_STARTED | — | Descarga de archivo real | — | — | — |
| F5-GEARS | 5 | Engranajes y transmisión | FR-12 | — | VERIFIED | simulators/gears.ts, /labs/engranajes | 12:36 → 3:1 | unit + e2e (3:1 → 6:1 con 2 etapas) | — | — |
| F5-TORQUE | 5 | Torque, tracción y fricción | FR-12 | — | NOT_STARTED | — | Modelo y supuestos explícitos | — | — | — |
| F5-COG | 5 | Centro de gravedad y estabilidad | FR-12 | — | NOT_STARTED | — | Vuelco en rampa | — | — | — |
| F5-DIFF | 5 | Cinemática diferencial | FR-12 | — | VERIFIED | simulators/diff-drive.ts, /labs/diferencial | v=(vR+vL)/2, ω=(vR−vL)/b | unit + e2e (vL = vR → recta) | — | — |
| F5-MECH | 5 | Laboratorio de mecánica (página) | FR-12 | F5-GEARS | VERIFIED | app/labs/[id], content/lab-pages.ts, features/labs/MechanicsLabs.tsx | Parámetros con unidades | e2e labs.spec; fórmula, origen, variables y límites en cada página | Torque y centro de gravedad (F5-TORQUE, F5-COG) | — |
| F5-BUILDER | 5 | Robot Builder: montaje, compatibilidad, BOM | FR-13 | F5-LIB | VERIFIED | lib/builder/design.ts, lib/builder/robots.ts, features/builder/*, /robots | Montaje modular y BOM | unit robot-builder (19: cada límite cita un dato de la biblioteca que contiene el número; comprobaciones; plan de pines; BOM y CSV; etapas; almacenamiento) + e2e robot-builder.spec (2 viewports: errores corregidos, descarga CSV, cableado, etapas, recarga, eliminar, datos dañados); revisión visual | Solo local (sin sincronizar); pines del ESP32 no asignados; sin chasis ni pesos; versión Kids (K7) | Pendiente Codex |
| F5-LIB | 5 | Biblioteca de componentes | FR-15 | — | VERIFIED | content/components.ts, features/library/, /biblioteca, /biblioteca/[id] | Fichas buscables con referencias | unit component-library (cada dato cita fuente y sección, enlaces existentes, búsqueda, tabla de verdad TB6612) + e2e library.spec (2 viewports); revisión visual | Más componentes (MPU-6050, servos, motores N20) cuando se lea su hoja. Pines PWM, I²C y serie del UNO añadidos desde el manual A000066 y su pinout; frecuencia del PWM calculada desde wiring.c del núcleo | Pendiente Codex |
| F5-PORTFOLIO | 5 | Portafolio técnico y proyectos | FR-16 | F2-EVIDENCE | NOT_STARTED | — | Proyectos y bitácoras | — | — | — |
| F6-KIDS | 6 | Arena Kids | FR-14 | F4-BLOCKS | VERIFIED | features/arena/KidsBlocksArena.tsx, app/arena/kids | Robot responde al programa | e2e: meta, choque, Repetir anidado; capturas docs/evidencia/*arena-kids* | Más niveles | — |
| F6-LINE | 6 | Arena Line (seguidor con P/PD/PID, telemetría) | FR-14 | F5-DIFF | VERIFIED | simulators/line-follower.ts, track.ts, features/arena/LineArena.tsx | Ejecutar/pausa/paso/reset reproducible | unit (diferenciación de controladores) + e2e vuelta real y Kp=0 sale | Pistas adicionales | — |
| F6-MAZE | 6 | Arena Maze (cuadrícula, sensores, algoritmos) | FR-14 | — | VERIFIED | simulators/maze.ts, features/arena/MazeArena.tsx, maze-presets.ts | Resolver laberintos | unit (isla, DFS+BFS óptimo, votación) + e2e comparación y carrera | — | — |
| F6-CHALL | 6 | Desafíos progresivos y comparación de intentos | FR-14 | F6-LINE | VERIFIED | content/arena-challenges.ts, features/arena/attempts.ts | Historial de intentos | unit: cada reto tiene solución de referencia y los difíciles fallan con valores por defecto; e2e historial | Historial solo local (no sincroniza) | — |
| F7-TUTOR | 7 | Tutor IA con pistas graduadas | FR-17 | F2-AUTH | BLOCKED | — | Integración real en servidor | — | Credenciales de API no configuradas | — |
| F7-HINTS | 7 | Pistas graduadas sin IA en lecciones | FR-17 | F11-ENGINE | VERIFIED | features/lesson-engine/blocks.tsx | Pistas no penalizan | e2e / revisión | — | — |
| F7-ANALYTICS | 7 | Analítica individual y grupal del coach | FR-18 | F2-PROG | NOT_STARTED | — | Métricas derivadas de evidencias | — | — | — |
| F7-REVIEW | 7 | Revisión de evidencias con rúbrica | FR-16 | F2-EVIDENCE | NOT_STARTED | — | Coach revisa y responde | — | — | — |
| F7-EXPORT | 7 | Exportación de datos del coach | — | F2-PROG | NOT_STARTED | — | CSV real | — | — | — |
| F8-AUDITS | 8 | Auditorías funcional, pedagógica, visual, seguridad | — | — | IN_PROGRESS | docs/*_AUDIT.md | Hallazgos registrados y resueltos | — | — | — |
| F8-MANUALS | 8 | Manuales del alumno, coach y administración | — | — | NOT_STARTED | — | Procedimientos reales | — | — | — |
| F8-DEPLOY | 8 | Configuración de despliegue | — | F2-AUTH | NOT_STARTED | — | Documentada; sin desplegar sin autorización | — | Despliegue requiere autorización | — |
| F8-PERF | 8 | Rendimiento y presupuesto de carga | — | — | NOT_STARTED | — | Medición documentada | — | — | — |

## Inventario de recursos (contado del registro, no estimado)

Actualizado en cada sesión; ver `docs/SESSION_HANDOFF.md`.
