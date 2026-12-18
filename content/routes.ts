/**
 * Mapa curricular de las tres rutas (fase 1).
 * Fuente: docs/CURRICULUM_KIDS.md, docs/CURRICULUM_LINE.md, docs/CURRICULUM_MAZE.md.
 * Los prerrequisitos son una propuesta pedagógica pendiente de revisión por el coach
 * y no bloquean el acceso en la demo de fase 1.
 */

export const CONTENT_VERSION = "0.1.0";

export const ROUTE_IDS = ["kids", "line", "maze"] as const;
export type RouteId = (typeof ROUTE_IDS)[number];

export const LESSON_SLUG = "led-resistencia";

export type UnitStatus = "disponible" | "proximamente";

export interface UnitRef {
  route: RouteId;
  code: string;
}

export interface UnitLesson {
  slug: typeof LESSON_SLUG;
  title: string;
  minutes: string;
  objective: string;
}

export interface Unit {
  /** Identificador estable usado en la URL (?unidad=). */
  code: string;
  label: string;
  title: string;
  topics: string[];
  evidence: string;
  prerequisites: UnitRef[];
  status: UnitStatus;
  lesson?: UnitLesson;
  /**
   * Unidad optativa de especialización (sección 4.1 de la matriz): no forma parte del recorrido
   * principal ni del contador, y la interfaz la oculta a quien está empezando.
   */
  specialization?: true;
}

export interface Competency {
  id: string;
  label: string;
  /** Qué demuestra el alumno al completar el reto de la lección. */
  evidence: string;
}

export interface LearningRoute {
  id: RouteId;
  name: string;
  short: string;
  audience: string;
  lessonLength: string;
  tagline: string;
  summary: string;
  units: Unit[];
  projects: string[];
  notes: string[];
  /** Competencias vinculadas a la lección publicada en fase 1. */
  lessonCompetencies: Competency[];
}

const ref = (route: RouteId, ...codes: string[]): UnitRef[] =>
  codes.map((code) => ({ route, code }));

const upcoming = "proximamente" as const;

export const ROUTES: Record<RouteId, LearningRoute> = {
  kids: {
    id: "kids",
    name: "RoboLine Kids",
    short: "Kids",
    audience: "Primaria",
    lessonLength: "10–24 min por lección",
    tagline: "Misiones cortas para entender cómo piensa y se mueve un robot.",
    summary:
      "Razonamiento y juego experimental: de las partes de un robot a un seguidor de línea programado con bloques.",
    units: [
      {
        code: "0",
        label: "Unidad 0",
        title: "Qué es un robot",
        topics: ["Entrada, decisión y salida", "Partes del robot", "Seguridad"],
        evidence: "Identificar partes y ordenar acciones",
        prerequisites: [],
        status: "disponible",
      },
      {
        code: "1",
        label: "Unidad 1",
        title: "Electricidad",
        topics: ["Fuente", "Circuito abierto y cerrado", "Polaridad", "LED", "Resistencia", "Botón"],
        evidence: "Completar un circuito virtual seguro",
        prerequisites: ref("kids", "0"),
        status: "disponible",
        lesson: {
          slug: LESSON_SLUG,
          title: "Enciende un LED sin quemarlo",
          minutes: "10–15 min",
          objective: "Cerrar un circuito con LED y elegir una resistencia que lo proteja.",
        },
      },
      {
        code: "2",
        label: "Unidad 2",
        title: "Pensamiento computacional",
        topics: ["Secuencias", "Eventos", "Condicionales", "Bucles"],
        evidence: "Programar un recorrido con bloques",
        prerequisites: ref("kids", "0"),
        status: upcoming,
      },
      {
        code: "3",
        label: "Unidad 3",
        title: "Arduino",
        topics: ["Pines", "Entradas y salidas", "Lectura digital", "LED y botón"],
        evidence: "Semáforo interactivo",
        prerequisites: ref("kids", "1", "2"),
        status: upcoming,
      },
      {
        code: "4",
        label: "Unidad 4",
        title: "Movimiento",
        topics: ["Motor", "Ruedas", "Dirección y velocidad", "Engranajes", "Fricción"],
        evidence: "Comparar configuraciones de ruedas",
        prerequisites: ref("kids", "0"),
        status: upcoming,
      },
      {
        code: "5",
        label: "Unidad 5",
        title: "Sensores",
        topics: ["Luz y reflexión", "Distancia", "Detección", "Umbral"],
        evidence: "Detectar línea y obstáculo en simulación",
        prerequisites: ref("kids", "3"),
        status: upcoming,
      },
      {
        code: "6",
        label: "Unidad 6",
        title: "Control",
        topics: ["Si / entonces", "Corrección izquierda y derecha", "Prueba y error"],
        evidence: "Seguidor de línea por bloques",
        prerequisites: ref("kids", "2", "5"),
        status: upcoming,
      },
      {
        code: "7",
        label: "Unidad 7",
        title: "Construcción",
        topics: ["Chasis y ruedas", "Controlador", "Alimentación", "Cableado guiado"],
        evidence: "Robot digital modular; montaje físico opcional y supervisado",
        prerequisites: ref("kids", "4", "6"),
        status: upcoming,
      },
      {
        code: "8",
        label: "Unidad 8",
        title: "Competencia",
        topics: ["Recorridos", "Obstáculos", "Estrategia", "Cooperación y reparación"],
        evidence: "Misiones de pista y explicación de mejoras",
        prerequisites: ref("kids", "7"),
        status: upcoming,
      },
    ],
    projects: [
      "Semáforo",
      "Estacionamiento inteligente",
      "Robot evita obstáculos",
      "Seguidor de línea",
      "Reto de pista",
    ],
    notes: [
      "C++ nunca es requisito para completar Kids; los avanzados podrán comparar bloques y código.",
      "Las reglas RoboLine Kids se validarán con el coach antes de cualquier puntuación oficial.",
    ],
    lessonCompetencies: [
      {
        id: "kids-circuito",
        label: "Cerrar un circuito",
        evidence: "Conecta fuente, resistencia y LED en un circuito cerrado.",
      },
      {
        id: "kids-proteccion",
        label: "Proteger el LED",
        evidence: "Elige una resistencia que evita pasar demasiada corriente.",
      },
    ],
  },
  line: {
    id: "line",
    name: "Rescue Line",
    short: "Line",
    audience: "Secundaria y preparatoria",
    lessonLength: "30–60 min por lección",
    tagline: "De la ley de Ohm al control PID de un robot autónomo.",
    summary:
      "Circuitos, C++, microcontroladores, motores, sensores y control para seguir líneas, superar obstáculos y rescatar.",
    units: [
      {
        code: "0",
        label: "Unidad 0",
        title: "Fundamentos",
        topics: ["Unidades SI", "Fuerza y energía", "Geometría", "Lógica", "Seguridad"],
        evidence: "Diagnóstico y cálculo de unidades",
        prerequisites: [],
        status: upcoming,
      },
      {
        code: "1",
        label: "Unidad 1",
        title: "Circuitos",
        topics: ["Ohm", "Kirchhoff", "Potencia", "Resistencias", "Diodos", "Regulación", "Multímetro"],
        evidence: "Circuitos y mediciones virtuales",
        prerequisites: ref("line", "0"),
        status: "disponible",
        lesson: {
          slug: LESSON_SLUG,
          title: "LED y resistencia limitadora",
          minutes: "20–30 min",
          objective: "Predecir y comprobar la corriente de un LED con I = (V − Vf) / R.",
        },
      },
      {
        code: "2",
        label: "Unidad 2",
        title: "C++",
        topics: ["Tipos y operadores", "Condiciones y ciclos", "Funciones", "Arreglos y estructuras", "Depuración"],
        evidence: "Programa modular y tests",
        prerequisites: ref("line", "0"),
        status: upcoming,
      },
      {
        code: "3",
        label: "Unidad 3",
        title: "Arduino / ESP32",
        topics: ["GPIO", "ADC", "PWM", "Temporización sin bloqueo", "UART, I2C, SPI"],
        evidence: "Lectura de sensor y control PWM",
        prerequisites: ref("line", "1", "2"),
        status: upcoming,
      },
      {
        code: "4",
        label: "Unidad 4",
        title: "Motores",
        topics: ["Puente H", "TB6612FNG / L298N", "Dirección", "Corriente", "Fuentes separadas y GND"],
        evidence: "Prueba de motor y diagnóstico",
        prerequisites: ref("line", "1", "3"),
        status: upcoming,
      },
      {
        code: "5",
        label: "Unidad 5",
        title: "Mecánica",
        topics: ["Tracción", "Torque", "Transmisión", "Chasis", "Centro de masa", "Ruedas"],
        evidence: "Comparativa de chasis y cálculos",
        prerequisites: ref("line", "0"),
        status: upcoming,
      },
      {
        code: "6",
        label: "Unidad 6",
        title: "Sensores",
        topics: ["TCRT5000 y arreglos", "RGB", "Ultrasonido", "IMU", "Calibración y filtrado"],
        evidence: "Curva de calibración y ruido",
        prerequisites: ref("line", "3"),
        status: upcoming,
      },
      {
        code: "7",
        label: "Unidad 7",
        title: "Seguimiento de línea",
        topics: ["Control binario", "P, PD y PID", "Saturación", "Discretización", "Ajuste"],
        evidence: "Algoritmo probado con trayectorias",
        prerequisites: ref("line", "4", "5", "6"),
        status: upcoming,
      },
      {
        code: "8",
        label: "Unidad 8",
        title: "Navegación",
        topics: ["Intersecciones", "Marcadores", "Pérdida de línea", "Obstáculos y rampas", "FSM"],
        evidence: "Escenarios y recuperación",
        prerequisites: ref("line", "7"),
        status: upcoming,
      },
      {
        code: "9",
        label: "Unidad 9",
        title: "Rescate",
        topics: ["Mecanismos", "Detección", "Manipulación", "Integración según reglas"],
        evidence: "Subsistema y pruebas",
        prerequisites: ref("line", "5", "8"),
        status: upcoming,
      },
      {
        code: "10",
        label: "Unidad 10",
        title: "Competición",
        topics: ["Telemetría", "Tiempos", "Fallos", "Diseño experimental", "Estrategia"],
        evidence: "Robot integral y portafolio",
        prerequisites: ref("line", "9"),
        status: upcoming,
      },
      {
        code: "E",
        label: "Especialización",
        title: "Especializaciones",
        topics: ["Brazos y mecanismos", "Periféricos", "Conectividad e IoT", "Aprendizaje automático", "Sistemas, ética y sostenibilidad"],
        evidence: "Proyecto de especialización documentado",
        prerequisites: ref("line", "8", "9"),
        status: upcoming,
        specialization: true,
      },
    ],
    projects: [
      "Banco de motor",
      "Calibrador de sensor",
      "Seguidor binario",
      "Controlador P/PD/PID",
      "Robot autónomo modular",
    ],
    notes: [
      "Puntuación y elementos de pista se parametrizan por temporada y reglamento confirmado.",
      "No hay pinout universal: la placa y el módulo reales determinan las conexiones.",
    ],
    lessonCompetencies: [
      {
        id: "line-ohm",
        label: "Ley de Ohm con unidades",
        evidence: "Calcula la corriente en mA a partir de V, Vf y R.",
      },
      {
        id: "line-prediccion",
        label: "Predecir y comprobar",
        evidence: "Predice el resultado antes de simular y explica la diferencia.",
      },
    ],
  },
  maze: {
    id: "maze",
    name: "Rescue Maze",
    short: "Maze",
    audience: "Secundaria avanzada y preparatoria",
    lessonLength: "40–60 min por lección",
    tagline: "Sistemas embebidos, visión y autonomía para explorar laberintos.",
    summary:
      "Comparte fundamentos con Rescue Line y avanza hacia ESP32 + Raspberry Pi, visión, navegación y arquitectura distribuida.",
    units: [
      {
        code: "n",
        label: "Nivelación",
        title: "Fundamentos compartidos",
        topics: ["Electricidad", "Ley de Ohm", "C++ y GPIO", "Sensores y motores"],
        evidence: "Diagnóstico y módulos de nivelación de Rescue Line",
        prerequisites: [],
        status: "disponible",
        lesson: {
          slug: LESSON_SLUG,
          title: "LED y resistencia: repaso de Ohm",
          minutes: "20 min",
          objective: "Verificar el dominio de Ohm y unidades antes de integrar hardware.",
        },
      },
      {
        code: "0",
        label: "Unidad 0",
        title: "Arquitectura",
        topics: ["Potencia", "Percepción", "Control", "Locomoción", "Seguridad"],
        evidence: "Diagrama de bloques y requisitos",
        prerequisites: ref("maze", "n"),
        status: upcoming,
      },
      {
        code: "1",
        label: "Unidad 1",
        title: "Integración ESP32",
        topics: ["Drivers", "PWM y temporización", "Sensores múltiples", "I2C / UART", "Niveles lógicos"],
        evidence: "Banco de integración",
        prerequisites: [...ref("maze", "0"), ...ref("line", "3", "4")],
        status: upcoming,
      },
      {
        code: "2",
        label: "Unidad 2",
        title: "Sensores",
        topics: ["HC-SR04", "TCS34725", "IMU", "Ruido", "Calibración y filtrado"],
        evidence: "Mediciones y curvas",
        prerequisites: [...ref("maze", "1"), ...ref("line", "6")],
        status: upcoming,
      },
      {
        code: "3",
        label: "Unidad 3",
        title: "Python y Linux",
        topics: ["Funciones y módulos", "Entornos", "Terminal", "Archivos", "Logging"],
        evidence: "Programa reproducible",
        prerequisites: ref("maze", "0"),
        status: upcoming,
      },
      {
        code: "4",
        label: "Unidad 4",
        title: "Raspberry Pi",
        topics: ["Computadora vs microcontrolador", "GPIO", "Cámara", "Comunicación serial"],
        evidence: "Pipeline básico y protocolo",
        prerequisites: ref("maze", "1", "3"),
        status: upcoming,
      },
      {
        code: "5",
        label: "Unidad 5",
        title: "Visión",
        topics: ["RGB, HSV y Lab", "Umbrales", "Segmentación y contornos", "Marcadores", "Calibración"],
        evidence: "Detección en imágenes de prueba",
        prerequisites: ref("maze", "4"),
        status: upcoming,
      },
      {
        code: "6",
        label: "Unidad 6",
        title: "Locomoción",
        topics: ["Diferencial", "Cinemática", "Odometría", "Control de rumbo", "Deslizamiento"],
        evidence: "Robot virtual con telemetría",
        prerequisites: [...ref("maze", "1"), ...ref("line", "5")],
        status: upcoming,
      },
      {
        code: "7",
        label: "Unidad 7",
        title: "Navegación",
        topics: ["Seguimiento de pared", "FSM", "Cuadrícula", "DFS / BFS", "Recuperación"],
        evidence: "Resolver laberintos de dificultad progresiva",
        prerequisites: ref("maze", "2", "6"),
        status: upcoming,
      },
      {
        code: "8",
        label: "Unidad 8",
        title: "Rescate",
        topics: ["Detección de víctimas", "Mecanismos", "Validación según reglas"],
        evidence: "Pruebas de detección y acción",
        prerequisites: ref("maze", "5", "7"),
        status: upcoming,
      },
      {
        code: "9",
        label: "Unidad 9",
        title: "Arquitectura distribuida",
        topics: ["ESP32 ↔ Pi", "Mensajes", "Heartbeat", "Timeouts", "Estados seguros"],
        evidence: "Pruebas de pérdida de comunicación",
        prerequisites: ref("maze", "1", "4"),
        status: upcoming,
      },
      {
        code: "10",
        label: "Unidad 10",
        title: "Competición",
        topics: ["Integración", "Experimentos reproducibles", "Casos extremos", "Análisis de fallos"],
        evidence: "Robot integral y bitácora",
        prerequisites: ref("maze", "7", "8", "9"),
        status: upcoming,
      },
      {
        code: "E",
        label: "Especialización",
        title: "Especializaciones",
        topics: ["Brazos y mecanismos", "Periféricos", "Conectividad e IoT", "Aprendizaje automático", "Sistemas, ética y sostenibilidad"],
        evidence: "Proyecto de especialización documentado",
        prerequisites: ref("maze", "7", "8"),
        status: upcoming,
        specialization: true,
      },
    ],
    projects: [
      "Evitación de obstáculos",
      "Explorador de laberinto",
      "Visión en imágenes estáticas",
      "Cámara y detección",
      "Robot con percepción distribuida",
    ],
    notes: [
      "No se asume dominio previo de Linux o Python: hay diagnóstico y nivelación.",
      "El simulador no sustituye la calibración real. Reglas y tipos de víctimas se confirman antes de puntuar.",
    ],
    lessonCompetencies: [
      {
        id: "maze-ohm",
        label: "Ohm y unidades (nivelación)",
        evidence: "Resuelve corriente y límites de un LED sin errores de unidades.",
      },
      {
        id: "maze-limites",
        label: "Límites de operación",
        evidence: "Reconoce sobrecorriente según el supuesto del modelo.",
      },
    ],
  },
};

export function isRouteId(value: unknown): value is RouteId {
  return typeof value === "string" && (ROUTE_IDS as readonly string[]).includes(value);
}

export function getRoute(id: RouteId): LearningRoute {
  return ROUTES[id];
}

export function lessonHref(route: RouteId): string {
  return `/academia/${route}/${LESSON_SLUG}`;
}

export function unitHref(unit: UnitRef): string {
  return `/academia/${unit.route}?unidad=${encodeURIComponent(unit.code)}`;
}

export function findUnit(unitRef: UnitRef): Unit | undefined {
  return ROUTES[unitRef.route].units.find((u) => u.code === unitRef.code);
}

/** Unidades de la misma ruta que tienen a `code` como prerrequisito. */
export function unlockedBy(route: RouteId, code: string): Unit[] {
  return ROUTES[route].units.filter((u) =>
    u.prerequisites.some((p) => p.route === route && p.code === code),
  );
}

export function lessonUnit(route: RouteId): Unit | undefined {
  return ROUTES[route].units.find((u) => u.lesson);
}

/** Primer valor de un parámetro de búsqueda (Next entrega string | string[] | undefined). */
export function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}
