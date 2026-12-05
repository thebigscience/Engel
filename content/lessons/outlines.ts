/**
 * Esquemas ligeros de las lecciones (content/lessons/outlines.json, generado con
 * node scripts/lesson-outlines.mjs). Las páginas que solo muestran títulos y progreso los usan
 * en lugar de content/lessons, que trae el contenido completo de cada pantalla.
 */
import type { LessonOutline } from "@/lib/lessons/outline";
import type { RouteId } from "@/content/routes";
import data from "./outlines.json";

export const OUTLINES = data as unknown as readonly LessonOutline[];

const BY_ID = new Map(OUTLINES.map((l) => [l.id, l]));

export function getOutline(id: string): LessonOutline | undefined {
  return BY_ID.get(id);
}

/** Lecciones Kids en el orden del mapa de misiones (identidad estable para hooks). */
export const KIDS_OUTLINES: readonly LessonOutline[] = OUTLINES.filter((l) => l.track === "kids");

export function outlinesForUnit(route: RouteId, code: string): LessonOutline[] {
  return OUTLINES.filter((l) => (l.unit.route === route && l.unit.code === code) || (l.alsoIn ?? []).some((u) => u.route === route && u.code === code));
}

export function lessonPath(id: string): string {
  return `/lecciones/${id}`;
}
