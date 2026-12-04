/**
 * Retos de las arenas. Son escenarios de aprendizaje con criterios medibles sobre el
 * resultado real de la simulación (no reglamentos oficiales de competencia).
 * Cada reto tiene una configuración de referencia que lo cumple; los tests la ejecutan
 * para garantizar que ningún reto es imposible.
 */
import type { LineAttempt, MazeAttempt } from "@/features/arena/attempts";

export interface Challenge<A> {
  id: string;
  title: string;
  goal: string;
  /** Pista conceptual, no la solución. */
  hint: string;
  check(a: A): boolean;
}

export const LINE_CHALLENGES: Challenge<LineAttempt>[] = [
  {
    id: "l-primera-vuelta",
    title: "Primera vuelta",
    goal: "Completa una vuelta al óvalo con cualquier controlador.",
    hint: "Empieza con PD y la velocidad base por defecto.",
    check: (a) => a.track === "ovalo" && a.outcome === "completado",
  },
  {
    id: "l-binario",
    title: "Todo o nada",
    goal: "Completa «Curvas cerradas» a 0.5 m/s o más con el controlador binario.",
    hint: "La corrección fija tiene que bastar para la curva más cerrada sin zigzaguear de más.",
    check: (a) => a.track === "curvas-cerradas" && a.controller.kind === "binario" && a.baseSpeed >= 0.5 && a.outcome === "completado",
  },
  {
    id: "l-solo-p",
    title: "Solo proporcional",
    goal: "Completa «Curvas cerradas» a 0.9 m/s o más usando solo P.",
    hint: "A más velocidad, el mismo error necesita una corrección más fuerte.",
    check: (a) => a.track === "curvas-cerradas" && a.controller.kind === "P" && a.baseSpeed >= 0.9 && a.outcome === "completado",
  },
  {
    id: "l-precision",
    title: "Trazo fino",
    goal: "Óvalo a 0.9 m/s o más con desviación media menor de 0.2 cm.",
    hint: "Kp alto reduce el error; Kd frena la oscilación que Kp provoca.",
    check: (a) => a.track === "ovalo" && a.outcome === "completado" && a.baseSpeed >= 0.9 && a.metrics.meanAbsDeviationCm < 0.2,
  },
  {
    id: "l-cerradas",
    title: "Curvas cerradas a fondo",
    goal: "«Curvas cerradas» a 0.9 m/s o más con desviación media menor de 0.3 cm.",
    hint: "El término D anticipa: corrige según qué tan rápido crece el error.",
    check: (a) => a.track === "curvas-cerradas" && a.outcome === "completado" && a.baseSpeed >= 0.9 && a.metrics.meanAbsDeviationCm < 0.3,
  },
  {
    id: "l-ruido",
    title: "Sensores ruidosos",
    goal: "Curva en S con ruido de 0.30 o más y desviación media menor de 0.3 cm.",
    hint: "La derivada de una señal ruidosa salta mucho: un Kd grande amplifica el ruido.",
    check: (a) => a.track === "curva-s" && a.noise >= 0.3 && a.outcome === "completado" && a.metrics.meanAbsDeviationCm < 0.3,
  },
];

export const MAZE_CHALLENGES: Challenge<MazeAttempt>[] = [
  {
    id: "m-mano",
    title: "Mano en la pared",
    goal: "Llega a la meta de un laberinto generado con un seguidor de pared.",
    hint: "En un laberinto sin ciclos, seguir siempre la misma pared lleva a todas partes.",
    check: (a) => a.maze.startsWith("gen-") && (a.algorithm === "mano-izquierda" || a.algorithm === "mano-derecha") && a.outcome === "meta",
  },
  {
    id: "m-isla",
    title: "La isla",
    goal: "Llega a la meta del laberinto «Isla».",
    hint: "Si la meta está rodeada por una pared suelta, seguir la pared exterior nunca la toca.",
    check: (a) => a.maze === "isla" && a.outcome === "meta",
  },
  {
    id: "m-optima",
    title: "Segunda vuelta perfecta",
    goal: "Termina con una segunda pasada igual a la ruta más corta.",
    hint: "Primero explora y mapea; después calcula la ruta sobre el mapa.",
    check: (a) => a.outcome === "meta" && a.metrics.finalRunMoves !== null && a.metrics.finalRunMoves === a.metrics.optimal,
  },
  {
    id: "m-ruido",
    title: "Sensores dudosos",
    goal: "Llega a la meta de un laberinto generado con un error de sensor de 5 % o más.",
    hint: "Una lectura falsa basta para chocar. ¿Qué pasa si lees varias veces y decides por mayoría?",
    check: (a) => a.maze.startsWith("gen-") && a.sensorError >= 0.05 && a.outcome === "meta",
  },
];

export function completedChallenges<A>(challenges: readonly Challenge<A>[], attempts: readonly A[]): Set<string> {
  return new Set(challenges.filter((c) => attempts.some((a) => c.check(a))).map((c) => c.id));
}
