/**
 * Cifras del catálogo calculadas del contenido publicado (nunca escritas a mano): lecciones y
 * minutos por ruta, laboratorios disponibles y conceptos de la matriz. Las usan la página pública
 * y los textos de duración de cada ruta.
 */
import { LABS } from "@/content/labs";
import { OUTLINES } from "@/content/lessons/outlines";
import type { RouteId } from "@/content/routes";

export interface RouteStats {
  lessons: number;
  minMinutes: number;
  maxMinutes: number;
  /** Horas totales, redondeadas a la unidad. */
  hours: number;
}

/** Una lección cuenta en la ruta de su unidad principal (las compartidas no se duplican). */
export function routeStats(route: RouteId, outlines = OUTLINES): RouteStats {
  const own = outlines.filter((l) => l.unit.route === route);
  const minutes = own.map((l) => l.minutes);
  return {
    lessons: own.length,
    minMinutes: minutes.length ? Math.min(...minutes) : 0,
    maxMinutes: minutes.length ? Math.max(...minutes) : 0,
    hours: Math.round(minutes.reduce((a, b) => a + b, 0) / 60),
  };
}

/** «30–60 min por lección», a partir de las lecciones publicadas. */
export function lessonLengthLabel(route: RouteId, outlines = OUTLINES): string {
  const s = routeStats(route, outlines);
  if (!s.lessons) return "Sin lecciones publicadas";
  return s.minMinutes === s.maxMinutes ? `${s.minMinutes} min por lección` : `${s.minMinutes}–${s.maxMinutes} min por lección`;
}

export function availableLabs() {
  return LABS.filter((l) => l.status.kind === "disponible");
}

export const TOTAL_LESSONS = OUTLINES.length;
