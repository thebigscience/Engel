import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { catalogSql, catalogFor, LESSON_CATALOG } from "@/lib/access/catalog";
import { OUTLINES } from "@/content/lessons/outlines";
import { ROUTES } from "@/content/routes";

/**
 * Las migraciones aplicadas no se editan: cuando cambia el catálogo se agrega otra
 * «<fecha>_lesson_catalog.sql» (borra y vuelve a llenar la tabla) y esta prueba revisa la más reciente.
 */
const FILE = `supabase/migrations/${readdirSync("supabase/migrations")
  .filter((f) => f.endsWith("_lesson_catalog.sql"))
  .sort()
  .at(-1)}`;

describe("catálogo de acceso por ruta", () => {
  it("la migración coincide con el contenido (regenera con UPDATE_CATALOG=1)", () => {
    const sql = catalogSql();
    if (process.env.UPDATE_CATALOG === "1" || !existsSync(FILE)) writeFileSync(FILE, sql);
    expect(readFileSync(FILE, "utf8").replace(/\r\n/g, "\n")).toBe(sql);
  });

  it("cada lección del recorrido aparece al menos en una ruta", () => {
    const inRoutes = new Set(LESSON_CATALOG.map((e) => e.lessonId));
    const orphan = OUTLINES.filter((l) => !inRoutes.has(l.id)).map((l) => l.id);
    expect(orphan).toEqual([]);
  });

  it("las unidades de especialización quedan marcadas", () => {
    for (const route of ["kids", "line", "maze"] as const) {
      for (const unit of ROUTES[route].units) {
        const rows = LESSON_CATALOG.filter((e) => e.route === route && e.unitCode === unit.code);
        expect(rows.every((r) => r.specialization === Boolean(unit.specialization))).toBe(true);
      }
    }
  });

  it("los identificadores son seguros para SQL", () => {
    for (const e of LESSON_CATALOG) {
      expect(e.lessonId).toMatch(/^[a-z0-9-]+$/);
      expect(e.unitCode).toMatch(/^[0-9A-Za-z.-]+$/);
    }
  });

  it("una lección de Kids no pertenece a Line ni a Maze salvo que el contenido lo diga", () => {
    const kidsOnly = OUTLINES.find((l) => l.unit.route === "kids" && !(l.alsoIn ?? []).length)!;
    expect(catalogFor(kidsOnly.id).map((e) => e.route)).toEqual(["kids"]);
  });
});
