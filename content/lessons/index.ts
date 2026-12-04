/**
 * Registro de lecciones del motor. Añadir una lección = añadir un archivo de contenido y
 * registrarlo aquí; no se crean páginas nuevas. El validador (lib/lessons/validate.ts)
 * se ejecuta en las pruebas sobre todo este registro.
 */
import type { LessonDefinition, RouteId } from "@/lib/lessons/types";
import { engDivisorDeVoltaje } from "./eng-divisor-de-voltaje";
import { engLeyDeOhm } from "./eng-ley-de-ohm";
import { kidsCircuitoCerrado } from "./kids-circuito-cerrado";
import { kidsProgramaAlRobot } from "./kids-programa-al-robot";
import { kidsQueEsUnRobot } from "./kids-que-es-un-robot";

export const LESSONS: readonly LessonDefinition[] = [kidsQueEsUnRobot, kidsCircuitoCerrado, kidsProgramaAlRobot, engLeyDeOhm, engDivisorDeVoltaje];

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
  "eng-unidades": "Convierte unidades y prefijos del SI",
  "eng-magnitudes": "Define y mide V, I y R",
  "eng-ohm": "Aplica la ley de Ohm y sus límites",
  "eng-potencia": "Calcula potencia y verifica límites",
  "eng-divisor": "Deduce y diseña un divisor de voltaje con efecto de carga",
  "eng-adc": "Convierte lecturas del ADC a voltaje",
};

/** Lecciones del motor publicadas en una unidad del mapa curricular. */
export function lessonsForUnit(route: RouteId, code: string): LessonDefinition[] {
  return LESSONS.filter(
    (l) => (l.unit.route === route && l.unit.code === code) || (l.alsoIn ?? []).some((u) => u.route === route && u.code === code),
  );
}
