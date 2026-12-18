/**
 * Registro de lecciones del motor. Añadir una lección = añadir un archivo de contenido y
 * registrarlo aquí; no se crean páginas nuevas. El validador (lib/lessons/validate.ts)
 * se ejecuta en las pruebas sobre todo este registro.
 */
import type { Unit, UnitStatus } from "@/content/routes";
import type { LessonDefinition, RouteId } from "@/lib/lessons/types";
import { engCompeticion } from "./eng-competicion";
import { engControlLinea } from "./eng-control-linea";
import { engDiagnosticoFundamentos } from "./eng-diagnostico-fundamentos";
import { engDivisorDeVoltaje } from "./eng-divisor-de-voltaje";
import { engEngranajes } from "./eng-engranajes";
import { engLeyDeOhm } from "./eng-ley-de-ohm";
import { engNavegacionLaberinto } from "./eng-navegacion-laberinto";
import { engMotores } from "./eng-motores";
import { engPwm } from "./eng-pwm";
import { engRaspberryPi } from "./eng-raspberry-pi";
import { engRobotDiferencial } from "./eng-robot-diferencial";
import { engUltrasonido } from "./eng-ultrasonido";
import { kidsArduinoSemaforo } from "./kids-arduino-semaforo";
import { kidsCircuitoCerrado } from "./kids-circuito-cerrado";
import { kidsProgramaAlRobot } from "./kids-programa-al-robot";
import { kidsQueEsUnRobot } from "./kids-que-es-un-robot";
import { kidsRuedas } from "./kids-ruedas";
import { kidsSensores } from "./kids-sensores";
import { CURRICULUM_LESSONS } from "@/content/curriculum";

export const LESSONS: readonly LessonDefinition[] = [
  kidsQueEsUnRobot,
  kidsCircuitoCerrado,
  kidsProgramaAlRobot,
  kidsArduinoSemaforo,
  kidsRuedas,
  kidsSensores,
  engDiagnosticoFundamentos,
  engLeyDeOhm,
  engDivisorDeVoltaje,
  engPwm,
  engMotores,
  engUltrasonido,
  engEngranajes,
  engRobotDiferencial,
  engControlLinea,
  engNavegacionLaberinto,
  engRaspberryPi,
  engCompeticion,
  ...CURRICULUM_LESSONS,
];

/** Lecciones de fase 1 que viven fuera del motor y pueden citarse como prerrequisito. */
export const LEGACY_LESSON_IDS = ["legacy:led-resistencia"] as const;

const BY_ID = new Map(LESSONS.map((l) => [l.id, l]));

export function getLesson(id: string): LessonDefinition | undefined {
  return BY_ID.get(id);
}

export function lessonsForRoute(route: RouteId): LessonDefinition[] {
  return LESSONS.filter((l) => l.routes.includes(route));
}

export function lessonPath(id: string): string {
  return `/lecciones/${id}`;
}

/** Lecciones Kids en el orden del mapa de misiones (identidad estable para hooks). */
export const KIDS_LESSONS: readonly LessonDefinition[] = LESSONS.filter((l) => l.track === "kids");
export const ENGINEERING_LESSONS: readonly LessonDefinition[] = LESSONS.filter((l) => l.track === "engineering");

export { COMPETENCY_LABELS } from "./competencies";

/** Lecciones del motor publicadas en una unidad del mapa curricular. */
export function lessonsForUnit(route: RouteId, code: string): LessonDefinition[] {
  return LESSONS.filter(
    (l) => (l.unit.route === route && l.unit.code === code) || (l.alsoIn ?? []).some((u) => u.route === route && u.code === code),
  );
}

/**
 * Estado efectivo de una unidad: disponible si el mapa curricular ya la marca así o si el
 * motor publica al menos una lección en ella. Evita que una unidad con lecciones aparezca
 * como «próximamente».
 */
export function unitStatus(route: RouteId, unit: Unit): UnitStatus {
  return unit.status === "disponible" || lessonsForUnit(route, unit.code).length > 0 ? "disponible" : "proximamente";
}
