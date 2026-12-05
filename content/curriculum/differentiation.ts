/**
 * Cómo la plataforma aplica la diferenciación pedagógica de la sección 6 de la matriz.
 * Cada fila apunta a evidencia verificable en la aplicación; las cifras (porcentaje de
 * interactivos, longitud de explicaciones, fórmulas, controles por simulador) no se escriben
 * aquí: las mide lib/curriculum/coverage.ts (`experienceMetrics`).
 */
import type { ResourceStatus } from "@/content/resources";

export interface DifferentiationEvidence {
  id: string;
  kids: string;
  engineering: string;
  status: ResourceStatus;
  gaps: string[];
}

export const DIFFERENTIATION_EVIDENCE: readonly DifferentiationEvidence[] = [
  {
    id: "6-001",
    kids: "Cada concepto Kids es una secuencia de pantallas con ilustración, interactivo o simulador y una idea breve por pantalla; el validador avisa si un párrafo Kids es largo.",
    engineering: "Cada concepto suma explicación técnica, fundamento científico, fórmula, ejemplo resuelto y código a los interactivos.",
    status: "parcial",
    gaps: ["La proporción 80/20 y 60/40 es orientativa; se mide el porcentaje de conceptos con interactivo y la longitud de las explicaciones, no el tiempo de pantalla."],
  },
  {
    id: "6-002",
    kids: "Explicaciones de 1 a 3 frases con analogías (tu robot, agua en tuberías, murciélago).",
    engineering: "Explicación técnica, fundamento científico con unidades y supuestos, y ejemplo aplicado a un robot real.",
    status: "integrado",
    gaps: [],
  },
  {
    id: "6-003",
    kids: "Programación por bloques en la Arena Kids y en lecciones; la misión «De bloques a código» hace la transición a Arduino C++.",
    engineering: "Arduino C++ y Python explicados línea por línea, trazas de ejecución paso a paso y algoritmos de búsqueda, control y visión.",
    status: "parcial",
    gaps: ["No hay editor de código ejecutable (ver recurso 5-005 y 5-006)."],
  },
  {
    id: "6-004",
    kids: "Matemáticas intuitivas: comparar, contar, medir con regla y ver la relación en el simulador, sin fórmulas algebraicas.",
    engineering: "Fórmulas con variables, unidades y rango de validez, ejemplos resueltos y gráficas de salida de los modelos.",
    status: "integrado",
    gaps: [],
  },
  {
    id: "6-005",
    kids: "Circuito cerrado, LED, interruptor y corto en el interactivo de circuito; conectar pines de Arduino.",
    engineering: "Análisis con Ohm y Kirchhoff, divisores, reguladores y drivers; selección de componentes con datos citados en el Atlas y el constructor.",
    status: "integrado",
    gaps: [],
  },
  {
    id: "6-006",
    kids: "Capítulo «Arma tu robot»: construcción guiada pieza por pieza: tu robot gana piezas en cada misión.",
    engineering: "Dimensionamiento de torque, trenes de engranes, tracción, estabilidad, tolerancias y tiempo de impresión 3D.",
    status: "parcial",
    gaps: ["No hay fabricación asistida (CAD o exportación de piezas)."],
  },
  {
    id: "6-007",
    kids: "Interactivos guiados con pocos controles y una meta por pantalla; el botón Siguiente espera a que se logre.",
    engineering: "Laboratorios de modelo con varios parámetros, salidas numéricas y exploración libre, además de arenas configurables.",
    status: "integrado",
    gaps: [],
  },
  {
    id: "6-008",
    kids: "Misiones con instrucciones paso a paso agrupadas en capítulos.",
    engineering: "Retos en la arena con criterios medibles y el constructor de robots con restricciones de compatibilidad, corriente y voltaje.",
    status: "integrado",
    gaps: [],
  },
  {
    id: "6-009",
    kids: "Retroalimentación inmediata y visual: «¡Meta lograda!», el LED que enciende o el robot que choca; la mascota celebra cada misión.",
    engineering: "Diagnóstico de errores frecuentes: las comprobaciones numéricas reconocen respuestas equivocadas típicas y explican la causa.",
    status: "integrado",
    gaps: [],
  },
  {
    id: "6-010",
    kids: "Retos en simulador, demostraciones con predicción y construcción del robot digital.",
    engineering: "Ejercicios, experimentos con predicción, código explicado y proyectos en la arena y el constructor.",
    status: "integrado",
    gaps: [],
  },
  {
    id: "6-011",
    kids: "Bitácora ilustrada en Mi robot: qué construí, qué probé, qué falló y cómo lo mejoré, con un dibujo elegido.",
    engineering: "Bitácora de ingeniería en Mis proyectos con objetivo, hipótesis, prueba, resultado con unidades y mejora.",
    status: "integrado",
    gaps: [],
  },
  {
    id: "6-012",
    kids: "Progresiva y guiada: una misión siguiente clara y pasos que se desbloquean al lograr la meta.",
    engineering: "Laboratorio y arenas de uso libre, especializaciones opcionales tras 10 lecciones y bitácora para diseñar experimentos propios.",
    status: "integrado",
    gaps: [],
  },
];
