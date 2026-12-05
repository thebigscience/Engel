/**
 * Estado real de los 28 recursos generales de la matriz (sección 5).
 *
 * Los recursos se integran en contexto: aparecen dentro de la lección que los necesita
 * (laboratorios de modelo, comprobaciones, código) y, cuando existen como espacio propio, se
 * llega a ellos desde Laboratorio o Mis proyectos. No hay un menú de 28 botones.
 *
 * `status` es honesto:
 * - «integrado»: cumple las funcionalidades descritas en la matriz con modelos explícitos.
 * - «parcial»: existe una parte verificable; `gaps` dice qué falta.
 * - «no-implementado»: no existe; `gaps` explica por qué y qué se necesitaría.
 *
 * `uses` enumera los modelos del motor de laboratorios (`model-lab`) o los interactivos que
 * materializan el recurso dentro de las lecciones; la auditoría cuenta cuántas lecciones los usan.
 */

export type ResourceStatus = "integrado" | "parcial" | "no-implementado";

export interface ResourceLink {
  label: string;
  href: string;
}

export interface PlatformResource {
  /** Id de la matriz, p. ej. «5-001». */
  id: string;
  status: ResourceStatus;
  /** Qué existe hoy, verificable en la aplicación. */
  summary: string;
  where: ResourceLink[];
  /** Ids de modelos del motor (`model-lab`) o de interactivos (`InteractiveId`). */
  uses: string[];
  /** Lo que falta respecto a la matriz. Vacío solo si está integrado. */
  gaps: string[];
}

export const PLATFORM_RESOURCES: readonly PlatformResource[] = [
  {
    id: "5-001",
    status: "parcial",
    summary:
      "Seis fichas con datos citados de su hoja de datos y una capa educativa: principio físico, funcionamiento interno, partes, conexión de ejemplo, programa de prueba, calibración, errores frecuentes, restricciones y lecciones donde se aprende.",
    where: [{ label: "Atlas de componentes", href: "/biblioteca" }],
    uses: [],
    gaps: [
      "Sin modelos 3D: no se dibujan placas genéricas porque cada placa tiene un pinout concreto; un modelo 3D requiere archivos con licencia de cada fabricante.",
      "Solo 6 componentes; faltan los que aparecen en Maze y especializaciones (IMU, VL53L0X, servos, cámaras).",
    ],
  },
  {
    id: "5-002",
    status: "parcial",
    summary:
      "Modelos eléctricos explícitos (ley de Ohm, Kirchhoff, serie y paralelo, LED, regulador, buck, boost, MOSFET, diodo, RC, corto circuito) dentro de las lecciones, más los laboratorios de LED, divisor, PWM y puente H.",
    where: [
      { label: "Protoboard y multímetro", href: "/labs/protoboard" },
      { label: "Divisor de voltaje", href: "/labs/ohm-divisor" },
      { label: "Puente H", href: "/labs/puente-h" },
      { label: "LED y resistencia", href: "/academia/line/led-resistencia" },
    ],
    uses: [
      "ohm-law",
      "water-voltage",
      "led-brightness",
      "series-parallel",
      "kirchhoff",
      "battery-pack",
      "short-circuit",
      "capacitor-rc",
      "diode-iv",
      "mosfet-switch",
      "linear-regulator",
      "buck",
      "boost",
      "motor-current",
      "energy-autonomy",
      "kids-circuit",
      "ohm-explorer",
      "led-resistor",
      "divider-designer",
      "hbridge-designer",
    ],
    gaps: ["La protoboard libre resuelve solo corriente continua con resistores, LED, botón y potenciómetro: no hay transitorios, circuitos integrados ni microcontrolador sobre la protoboard."],
  },
  {
    id: "5-003",
    status: "parcial",
    summary:
      "Constructor de robots por etapas: elige chasis, motores, driver, sensores y batería; comprueba compatibilidad con datos citados y entrega lista de materiales, cableado y pruebas por etapa. En Kids, «Mi robot» arma un robot en 3D pieza por pieza (paso a paso o taller completo), conecta los cables del generador citado y lo prueba antes de llevarlo a la pista.",
    where: [
      { label: "Constructor de robots", href: "/robots" },
      { label: "Mi robot (Kids)", href: "/mi-robot" },
    ],
    uses: [],
    gaps: ["La vista 3D de Kids arma un robot de 12 piezas fijas; el constructor de Engineering es de configuración en 2D. No hay un editor 3D de piezas libres ni de mecanismos."],
  },
  {
    id: "5-004",
    status: "parcial",
    summary:
      "Programación por bloques en la Arena Kids y en lecciones: el intérprete es determinista y anima la traza paso a paso, incluidos los choques. En el editor, otros bloques generan C++ de Arduino para el robot del constructor.",
    where: [
      { label: "Arena Kids", href: "/arena/kids" },
      { label: "Editor (bloques a C++)", href: "/labs/editor" },
    ],
    uses: ["kids-blocks", "kids-traffic-light", "sense-think-act"],
    gaps: ["Los bloques de la Arena Kids y los del editor son dos editores distintos: los de Kids no generan C++.", "El C++ generado no se compila en este entorno (falta arduino-cli); la interfaz lo dice."],
  },
  {
    id: "5-005",
    status: "parcial",
    summary:
      "Programas Arduino C++ explicados línea por línea en cada concepto que lo requiere, modelos de traza que ejecutan paso a paso programas fijos, y un editor de C++ con bloques que generan el sketch del robot del constructor.",
    where: [{ label: "Editor", href: "/labs/editor" }],
    uses: [
      "prog-sequence",
      "prog-variables",
      "prog-conditionals",
      "prog-logic",
      "prog-loops",
      "prog-functions",
      "prog-arrays",
      "prog-matrix",
      "prog-recursion",
      "prog-fsm",
      "prog-millis",
      "prog-interrupt",
      "prog-debug",
      "prog-unit-test",
      "prog-serial",
      "prog-oop",
    ],
    gaps: [
      "La compilación real está apagada: el servidor solo compila en un contenedor Docker sin red y con imagen fijada (lib/codegen/compile-sandbox.ts), y ni Docker ni arduino-cli están instalados aquí.",
      "Nada se sube a una placa ni se ejecuta el binario: solo se compila.",
    ],
  },
  {
    id: "5-006",
    status: "parcial",
    summary: "Python 3 real (Pyodide) en un Web Worker sin red: el alumno escribe, ejecuta y comprueba ejercicios con asserts; además, fragmentos explicados línea por línea y un modelo de traza.",
    where: [{ label: "Editor", href: "/labs/editor" }],
    uses: ["prog-python"],
    gaps: ["Solo la biblioteca estándar: NumPy y OpenCV para Python no están instalados, así que los programas de visión no se ejecutan en Python.", "Los fragmentos de Python dentro de las lecciones se leen, no se ejecutan; se ejecutan en el editor."],
  },
  {
    id: "5-007",
    status: "integrado",
    summary:
      "Lecturas virtuales con ruido, rango, resolución, calibración y condiciones ambientales: ultrasonido, reflectancia IR, color, luz, ToF, IMU, encoders, temperatura, interruptores.",
    where: [
      { label: "Ultrasonido", href: "/labs/ultrasonido" },
      { label: "Reflectancia", href: "/labs/reflectancia" },
    ],
    uses: [
      "ultrasonic-calibrator",
      "kids-line-sensor",
      "ir-reflect",
      "tcrt-curve",
      "line-threshold",
      "analog-light",
      "light-sensor",
      "ultrasonic-echo",
      "beam-cone",
      "ultrasonic-crosstalk",
      "optical-tof",
      "color-sensor",
      "contact-switch",
      "precision-accuracy",
      "range-resolution",
      "accel-tilt",
      "gyro-drift",
      "magnetometer",
      "encoder-ticks",
      "quadrature",
      "thermometer",
      "env-sensor",
      "auto-calibration",
    ],
    gaps: [],
  },
  {
    id: "5-008",
    status: "parcial",
    summary:
      "Arena Line con dinámica del robot, sensores configurables (número, separación), controlador binario/P/PD/PID, saturación, ruido, telemetría y retos.",
    where: [{ label: "Arena Line", href: "/arena/linea" }],
    uses: ["line-tuner", "rule-follower", "weighted-position", "lateral-error", "adaptive-speed"],
    gaps: ["Tres pistas predefinidas, sin editor de pistas.", "El control se configura con parámetros, no con código del alumno."],
  },
  {
    id: "5-009",
    status: "parcial",
    summary:
      "Los elementos de Rescue Line se modelan por separado en las lecciones: intersecciones con marcas verdes, huecos, obstáculos y maniobra de evasión, rampas, zona de rescate y víctimas por visión.",
    where: [],
    uses: ["intersections", "gap-crossing", "obstacle-stop", "avoid-maneuver", "ramp-detect", "img-color-classify", "img-line-error"],
    gaps: ["No hay una pista completa de Rescue Line con todos los elementos juntos en la arena."],
  },
  {
    id: "5-010",
    status: "integrado",
    summary:
      "Arena Maze con laberintos predefinidos y generados por semilla, sensores con error, seguimiento de pared, exploración, mapeo, inundación y planificación en cuadrícula.",
    where: [{ label: "Arena Maze", href: "/arena/laberinto" }],
    uses: ["maze-explorer", "wall-follower", "flood-fill", "exploration", "replan", "maze-graph", "grid-search"],
    gaps: [],
  },
  {
    id: "5-011",
    status: "parcial",
    summary:
      "Operaciones de imagen reales sobre imágenes de prueba generadas: píxeles, espacios de color, histograma, umbral, máscara y ROI, convolución, gaussiano, morfología, bordes, blobs, Hough, perspectiva, distorsión, balance de blancos, plantillas, marcadores y pipeline completo. Vision Studio aplica OpenCV.js real a escenas de pista con verdad conocida.",
    where: [{ label: "Vision Studio", href: "/labs/vision" }],
    uses: [
      "img-pixels",
      "img-color",
      "img-histogram",
      "img-threshold",
      "img-mask-roi",
      "img-convolution",
      "img-gaussian",
      "img-morphology",
      "img-edges",
      "img-blobs",
      "img-hough",
      "img-line-error",
      "img-perspective",
      "pinhole",
      "img-distortion",
      "img-white-balance",
      "img-template",
      "img-marker",
      "img-color-classify",
      "img-pipeline",
      "camera-follow",
      "camera-mount",
    ],
    gaps: [
      "Dentro de las lecciones las operaciones están implementadas en TypeScript sobre imágenes sintéticas. Vision Studio usa OpenCV.js real (JavaScript), no Python cv2, y no se presenta como tal.",
      "Vision Studio acepta una imagen subida por el alumno; no procesa video.",
    ],
  },
  {
    id: "5-012",
    status: "integrado",
    summary: "Lazo cerrado con P, I, D, saturación, retardo y estabilidad, con gráficas de la respuesta que cambian al mover cada ganancia.",
    where: [],
    uses: ["setpoint-error", "on-off", "proportional", "pid-lab", "integral-lab", "derivative-lab", "saturation-lab", "stability-lab", "open-closed", "latency"],
    gaps: [],
  },
  {
    id: "5-013",
    status: "integrado",
    summary: "BFS, DFS, Dijkstra, A* y voraz paso a paso en cuadrícula, grafos del laberinto, pilas, colas y complejidad.",
    where: [],
    uses: ["grid-search", "maze-graph", "data-structures", "complexity", "flood-fill"],
    gaps: [],
  },
  {
    id: "5-014",
    status: "integrado",
    summary: "Cinemática, fuerzas, fricción, tracción, torque, inercia, energía, estabilidad en pendiente y vuelco.",
    where: [{ label: "Robot diferencial", href: "/labs/diferencial" }],
    uses: ["kinematics-1d", "newton-robot", "push-force", "inertia-mass", "traction", "ramp-grip", "slope-stability", "tip-over", "torque-sizing", "speed-track", "diff-wheels", "diff-drive-designer", "kids-wheels"],
    gaps: [],
  },
  {
    id: "5-015",
    status: "integrado",
    summary: "Funciones, trigonometría, vectores, rotaciones, ángulos, distancias, estadística, muestreo, filtros, normalización y probabilidad.",
    where: [],
    uses: ["math-function", "trig", "vectors", "rotation", "angles", "distances", "statistics", "sampling", "moving-average", "low-pass", "normalization", "normal-dist", "sensor-probability", "error-accumulation"],
    gaps: [],
  },
  {
    id: "5-016",
    status: "no-implementado",
    summary: "Los algoritmos se representan como secuencias ordenables y trazas paso a paso, no como diagramas editables.",
    where: [],
    uses: [],
    gaps: ["No existe un editor de diagramas de flujo ejecutable."],
  },
  {
    id: "5-017",
    status: "parcial",
    summary: "Máquinas de estados ejecutadas paso a paso con secuencias de eventos que el alumno elige.",
    where: [],
    uses: ["prog-fsm", "kids-traffic-light"],
    gaps: ["No hay editor para definir estados y transiciones propias."],
  },
  {
    id: "5-018",
    status: "parcial",
    summary: "Generación procedural de laberintos por semilla en la Arena Maze.",
    where: [{ label: "Arena Maze", href: "/arena/laberinto" }],
    uses: [],
    gaps: ["No hay creación manual de laberintos ni generador de pistas de línea."],
  },
  {
    id: "5-019",
    status: "parcial",
    summary: "Osciloscopio virtual de PWM y tramas UART, I²C y SPI bit a bit, como en un analizador lógico; niveles lógicos y ruido. Multímetro (voltímetro, amperímetro en serie y óhmetro) sobre la protoboard.",
    where: [
      { label: "Osciloscopio", href: "/labs/osciloscopio" },
      { label: "Protoboard y multímetro", href: "/labs/protoboard" },
    ],
    uses: ["pwm-signal", "uart-frame", "i2c-frame", "spi-frame", "logic-levels", "noise-signal", "pwm-designer", "adc-quantize", "digital-threshold"],
    gaps: ["El multímetro mide solo circuitos de corriente continua armados en la protoboard."],
  },
  {
    id: "5-020",
    status: "integrado",
    summary: "Engranajes y trenes, poleas, palancas, cuatro barras, brazos (cinemática directa e inversa), grados de libertad, servos y motores paso a paso.",
    where: [{ label: "Engranajes", href: "/labs/engranajes" }],
    uses: ["gear-designer", "gear-pair", "gear-train", "tt-gearbox", "pulley", "lever-torque", "four-bar", "arm-fk", "arm-ik", "dof", "servo-pulse", "stepper", "axle-coupling"],
    gaps: [],
  },
  {
    id: "5-021",
    status: "parcial",
    summary: "El constructor entrega el cableado y las pruebas por etapa del robot elegido; las lecciones de armado (Kids unidad 7) guían el ensamble paso a paso.",
    where: [{ label: "Constructor de robots", href: "/robots" }],
    uses: [],
    gaps: ["No hay ilustraciones de ensamble con piezas resaltadas ni verificación por foto o sensor."],
  },
  {
    id: "5-022",
    status: "integrado",
    summary:
      "Kids: bitácora ilustrada (qué construí, qué probé, qué falló, cómo lo mejoré). Engineering: bitácora de ingeniería (objetivo, hipótesis, prueba, resultado con unidades y mejora). Ambas se guardan solo en el navegador.",
    where: [
      { label: "Mi robot (bitácora Kids)", href: "/mi-robot" },
      { label: "Mis proyectos (bitácora de ingeniería)", href: "/proyectos" },
    ],
    uses: [],
    gaps: [],
  },
  {
    id: "5-023",
    status: "no-implementado",
    summary: "Cada ejercicio trae pistas escritas y retroalimentación específica para los errores frecuentes; el coach responde dudas.",
    where: [{ label: "Ayuda", href: "/ayuda" }],
    uses: [],
    gaps: [
      "No hay tutor de IA: requiere credenciales de un proveedor, un backend que las guarde fuera del navegador y una revisión de privacidad para menores. No se simula una IA inexistente.",
    ],
  },
  {
    id: "5-024",
    status: "integrado",
    summary:
      "Cada concepto tiene comprobación (opción múltiple, numérica con errores frecuentes, ordenar, relacionar o meta en simulador) y reto práctico en una situación distinta; las arenas añaden retos con criterios medibles.",
    where: [
      { label: "Aprender", href: "/academia" },
      { label: "Simuladores de pista", href: "/arena" },
    ],
    uses: [],
    gaps: [],
  },
  {
    id: "5-025",
    status: "parcial",
    summary: "Progreso por lección y por ruta para el alumno; el panel del coach muestra dominio por competencia, estado por lección, intentos y aciertos.",
    where: [{ label: "Panel del coach", href: "/coach" }],
    uses: [],
    gaps: ["El dominio se agrega por competencia y lección, no por cada uno de los 399 conceptos.", "El panel con datos reales requiere configurar Supabase; sin él se muestra un equipo de demostración."],
  },
  {
    id: "5-026",
    status: "integrado",
    summary: "Modelos sencillos que se entrenan y evalúan en el navegador: clasificador por umbral, k vecinos, neurona y Q-learning en cuadrícula, con matriz de confusión.",
    where: [],
    uses: ["threshold-classifier", "knn", "neuron", "q-learning"],
    gaps: [],
  },
  {
    id: "5-027",
    status: "no-implementado",
    summary: "La especialización de sistemas explica nodos, tópicos y mensajes con un ejemplo rclpy marcado «Requiere ROS 2 instalado».",
    where: [],
    uses: [],
    gaps: ["No hay laboratorio de ROS 2: ejecutarlo requiere ROS 2 instalado en una computadora o un contenedor; no se simula."],
  },
  {
    id: "5-028",
    status: "parcial",
    summary: "Modelo de gemelo digital: el alumno ajusta parámetros del modelo de motor hasta que su respuesta coincide con una serie de mediciones.",
    where: [],
    uses: ["digital-twin"],
    gaps: ["Las mediciones son una serie de referencia; no hay conexión con un robot físico ni importación de datos reales."],
  },
];

export function getResource(id: string): PlatformResource | undefined {
  return PLATFORM_RESOURCES.find((r) => r.id === id);
}
