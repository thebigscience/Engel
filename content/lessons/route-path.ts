/**
 * Recorrido publicado de una ruta: todas las lecciones que el alumno puede hacer, en orden
 * curricular. Une la lección de fase 1 (LED y resistencia, fuera del motor) con las
 * lecciones del motor publicadas en cada unidad (`unit` o `alsoIn`).
 *
 * Orden: unidades en el orden del mapa curricular; dentro de una unidad, primero la lección
 * de fase 1 y después las del motor en el orden del registro (que ya respeta los
 * prerrequisitos). Lo usan el contador y la «siguiente misión» del inicio. Las unidades de
 * especialización se recorren aparte (SPECIALIZATION_PATHS).
 */
import { ROUTE_IDS, ROUTES, lessonHref, type RouteId } from "@/content/routes";
import type { LessonDefinition } from "@/lib/lessons/types";
import { lessonsForUnit } from "./index";

export interface PathItem {
  /** Id del motor, o "legacy:led-resistencia" para la lección de fase 1. */
  id: string;
  kind: "legacy" | "engine";
  unitLabel: string;
  title: string;
  objective: string;
  minutes: string;
  practice: string;
  href: string;
}

export interface RoutePath {
  items: PathItem[];
  /** Lecciones del motor del recorrido, con identidad estable para suscribirse a su progreso. */
  engineLessons: LessonDefinition[];
}

export const LEGACY_PATH_ID = "legacy:led-resistencia";

const PRACTICE: Record<LessonDefinition["practice"], string> = {
  virtual: "Simulación virtual",
  "virtual-y-fisica": "Simulación y robot físico",
};

function buildPath(route: RouteId, specialization = false): RoutePath {
  const items: PathItem[] = [];
  const engineLessons: LessonDefinition[] = [];
  const seen = new Set<string>();
  for (const unit of ROUTES[route].units) {
    if (Boolean(unit.specialization) !== specialization) continue;
    const unitLabel = `${unit.label} · ${unit.title}`;
    if (unit.lesson && !seen.has(LEGACY_PATH_ID)) {
      seen.add(LEGACY_PATH_ID);
      items.push({
        id: LEGACY_PATH_ID,
        kind: "legacy",
        unitLabel,
        title: unit.lesson.title,
        objective: unit.lesson.objective,
        minutes: unit.lesson.minutes,
        practice: "Simulador LED virtual",
        href: lessonHref(route),
      });
    }
    for (const lesson of lessonsForUnit(route, unit.code)) {
      if (seen.has(lesson.id)) continue;
      seen.add(lesson.id);
      engineLessons.push(lesson);
      items.push({
        id: lesson.id,
        kind: "engine",
        unitLabel,
        title: lesson.title,
        objective: lesson.subtitle,
        minutes: `${lesson.minutes} min`,
        practice: PRACTICE[lesson.practice],
        href: `/lecciones/${lesson.id}`,
      });
    }
  }
  return { items, engineLessons };
}

/** Un recorrido por ruta, calculado una vez: las listas tienen identidad estable. */
export const ROUTE_PATHS: Record<RouteId, RoutePath> = Object.fromEntries(ROUTE_IDS.map((r) => [r, buildPath(r)])) as Record<RouteId, RoutePath>;

/**
 * Especializaciones optativas de cada ruta (unidades marcadas `specialization`): quedan fuera
 * del recorrido principal, del contador y de la «siguiente misión».
 */
export const SPECIALIZATION_PATHS: Record<RouteId, RoutePath> = Object.fromEntries(ROUTE_IDS.map((r) => [r, buildPath(r, true)])) as Record<RouteId, RoutePath>;

export type PathStatus = "completada" | "en-curso" | "nueva";

export interface PathProgress {
  done: number;
  total: number;
  /** Índice de la siguiente misión, o -1 si todo está completado. */
  next: number;
}

/**
 * Siguiente misión: la primera lección en curso (para retomar lo que se dejó a medias);
 * si no hay ninguna, la primera sin empezar en orden curricular.
 */
export function pathProgress(statuses: readonly PathStatus[]): PathProgress {
  const inProgress = statuses.indexOf("en-curso");
  return {
    done: statuses.filter((s) => s === "completada").length,
    total: statuses.length,
    next: inProgress >= 0 ? inProgress : statuses.indexOf("nueva"),
  };
}
