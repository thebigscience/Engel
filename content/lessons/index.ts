/**
 * Registro de lecciones del motor. Añadir una lección = añadir un archivo de contenido y
 * registrarlo aquí; no se crean páginas nuevas. El validador (lib/lessons/validate.ts)
 * se ejecuta en las pruebas sobre todo este registro.
 */
import type { Unit, UnitStatus } from "@/content/routes";
import type { LessonDefinition, RouteId } from "@/lib/lessons/types";
import { engControlLinea } from "./eng-control-linea";
import { engDivisorDeVoltaje } from "./eng-divisor-de-voltaje";
import { engEngranajes } from "./eng-engranajes";
import { engLeyDeOhm } from "./eng-ley-de-ohm";
import { engNavegacionLaberinto } from "./eng-navegacion-laberinto";
import { engMotores } from "./eng-motores";
import { engPwm } from "./eng-pwm";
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
  engLeyDeOhm,
  engDivisorDeVoltaje,
  engPwm,
  engMotores,
  engUltrasonido,
  engEngranajes,
  engRobotDiferencial,
  engControlLinea,
  engNavegacionLaberinto,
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

/** Etiquetas de competencias usadas por las lecciones del motor. */
export const COMPETENCY_LABELS: Record<string, string> = {
  "kids-partes-robot": "Reconoce las partes de un robot",
  "kids-ciclo-robot": "Explica sentir → pensar → actuar",
  "kids-circuito": "Cierra y abre un circuito",
  "kids-polaridad": "Coloca un LED con la polaridad correcta",
  "kids-secuencia": "Ordena instrucciones en una secuencia",
  "kids-bucle": "Usa una repetición para acortar un programa",
  "kids-pines": "Distingue pines de entrada y de salida",
  "kids-programa-arduino": "Programa una secuencia temporizada que se repite (loop)",
  "kids-entrada": "Usa la lectura de un botón para decidir cuándo seguir",
  "kids-ruedas": "Explica cómo las ruedas hacen avanzar, curvar y girar",
  "kids-friccion": "Relaciona engranes y agarre con la fuerza para moverse",
  "kids-sensor-luz": "Usa un umbral para distinguir la línea del piso",
  "kids-obstaculo": "Programa una decisión con un sensor de obstáculo",
  "eng-unidades": "Convierte unidades y prefijos del SI",
  "eng-magnitudes": "Define y mide V, I y R",
  "eng-ohm": "Aplica la ley de Ohm y sus límites",
  "eng-potencia": "Calcula potencia y verifica límites",
  "eng-divisor": "Deduce y diseña un divisor de voltaje con efecto de carga",
  "eng-adc": "Convierte lecturas del ADC a voltaje",
  "eng-pwm": "Relaciona ciclo de trabajo, valor medio y analogWrite",
  "eng-puente-h": "Controla sentido, freno y velocidad de un motor con un puente H",
  "eng-corriente-motor": "Estima la corriente de arranque y la compara con el driver",
  "eng-diagnostico-motor": "Diagnostica un motor que no gira con una prueba ordenada",
  "eng-tiempo-vuelo": "Calcula distancias por tiempo de vuelo y sus límites",
  "eng-calibracion": "Calibra una constante de conversión y estima su error",
  "eng-transmision": "Diseña un tren de engranes para velocidad y par",
  "eng-traccion": "Verifica si una rueda patina con el par disponible",
  "eng-cinematica": "Relaciona velocidades de rueda con v, ω y radio de giro",
  "eng-control": "Calcula el error de línea y ajusta un controlador P o PD",
  "eng-discretizacion": "Implementa un control discreto con periodo fijo y saturación",
  "eng-navegacion": "Elige y justifica un algoritmo para explorar un laberinto",
  "eng-fsm": "Programa un comportamiento como máquina de estados",
  "eng-robustez": "Estima y reduce el efecto de lecturas falsas",
};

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
