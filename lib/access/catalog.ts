/**
 * Catálogo de acceso: en qué ruta y unidad aparece cada lección. Sale del mismo contenido que
 * los recorridos (ROUTES y outlines.json). La base de datos guarda una copia
 * (supabase/migrations/20261206000200_lesson_catalog.sql) para sus políticas RLS; una prueba
 * comprueba que coinciden.
 */
import { ROUTES, ROUTE_IDS, type RouteId } from "@/content/routes";
import { OUTLINES } from "@/content/lessons/outlines";

export interface CatalogEntry {
  lessonId: string;
  route: RouteId;
  unitCode: string;
  specialization: boolean;
}

function build(): CatalogEntry[] {
  const out: CatalogEntry[] = [];
  const seen = new Set<string>();
  for (const route of ROUTE_IDS) {
    for (const unit of ROUTES[route].units) {
      for (const l of OUTLINES) {
        const inUnit = (l.unit.route === route && l.unit.code === unit.code) || (l.alsoIn ?? []).some((u) => u.route === route && u.code === unit.code);
        if (!inUnit) continue;
        const key = `${l.id}|${route}|${unit.code}`;
        if (seen.has(key)) continue;
        seen.add(key);
        out.push({ lessonId: l.id, route, unitCode: unit.code, specialization: Boolean(unit.specialization) });
      }
    }
  }
  return out.sort((a, b) => (a.lessonId + a.route + a.unitCode).localeCompare(b.lessonId + b.route + b.unitCode));
}

export const LESSON_CATALOG: readonly CatalogEntry[] = build();

const BY_LESSON = new Map<string, CatalogEntry[]>();
for (const e of LESSON_CATALOG) BY_LESSON.set(e.lessonId, [...(BY_LESSON.get(e.lessonId) ?? []), e]);

export function catalogFor(lessonId: string): readonly CatalogEntry[] {
  return BY_LESSON.get(lessonId) ?? [];
}

/** SQL de la migración del catálogo (idempotente). */
export function catalogSql(): string {
  const rows = LESSON_CATALOG.map((e) => `  ('${e.lessonId}', '${e.route}', '${e.unitCode}', ${e.specialization})`);
  return (
    "-- Generado por tests/unit/lesson-catalog.test.ts desde lib/access/catalog.ts. No editar a mano.\n" +
    "-- Para regenerar: UPDATE_CATALOG=1 npx vitest run tests/unit/lesson-catalog.test.ts\n" +
    "delete from public.lesson_catalog;\n" +
    "insert into public.lesson_catalog (lesson_id, route, unit_code, specialization) values\n" +
    rows.join(",\n") +
    ";\n"
  );
}
