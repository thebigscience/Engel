import { describe, expect, it } from "vitest";
import { getLesson } from "@/content/lessons";
import { LEGACY_PATH_ID, ROUTE_PATHS, SPECIALIZATION_PATHS, pathProgress } from "@/content/lessons/route-path";

describe("recorrido publicado de cada ruta", () => {
  it("Line: el diagnóstico de la unidad 0, la lección de fase 1 y después las del motor por unidad", () => {
    const ids = ROUTE_PATHS.line.items.map((i) => i.id);
    // La unidad 0 (diagnóstico) va antes que la 1, donde vive la lección de fase 1.
    expect(ids[0]).toBe("eng-diagnostico-fundamentos");
    expect(ids[1]).toBe(LEGACY_PATH_ID);
    // Las lecciones originales conservan su orden relativo; el currículo agrega otras entre ellas.
    const original = ["eng-ley-de-ohm", "eng-divisor-de-voltaje", "eng-pwm", "eng-motores", "eng-engranajes", "eng-robot-diferencial", "eng-ultrasonido", "eng-control-linea"];
    const positions = original.map((id) => ids.indexOf(id));
    expect(positions.every((p) => p > 0)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
    expect(ids).toContain("line-cad-planos-coordenadas");
    expect(ROUTE_PATHS.line.items[0]!.href).toBe("/lecciones/eng-diagnostico-fundamentos");
    expect(ROUTE_PATHS.line.items[1]!.href).toBe("/academia/line/led-resistencia");
    expect(ROUTE_PATHS.line.items[2]!.href).toBe(`/lecciones/${ids[2]}`);
  });
  it("Maze incluye las lecciones publicadas con alsoIn y su lección propia de la unidad 7", () => {
    const ids = ROUTE_PATHS.maze.items.map((i) => i.id);
    // Las lecciones publicadas conservan su orden; el currículo de Maze agrega las suyas por unidad.
    const original = ["eng-ley-de-ohm", "eng-divisor-de-voltaje", "eng-pwm", "eng-motores", "eng-ultrasonido", "eng-engranajes", "eng-robot-diferencial", "eng-navegacion-laberinto"];
    const positions = original.map((id) => ids.indexOf(id));
    expect(positions.every((p) => p > 0)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
    expect(ids.indexOf("eng-motores")).toBe(ids.indexOf("eng-pwm") + 1);
    expect(ids).toContain("maze-geometria-compacta");
  });
  it("sin duplicados y cada prerrequisito aparece antes en el recorrido", () => {
    for (const route of ["line", "maze"] as const) {
      const ids = ROUTE_PATHS[route].items.map((i) => i.id);
      expect(new Set(ids).size, route).toBe(ids.length);
      ids.forEach((id, i) => {
        if (id === LEGACY_PATH_ID) return;
        for (const pre of getLesson(id)!.prerequisites) {
          if (pre.startsWith("legacy:")) continue;
          expect(ids.indexOf(pre), `${route}: ${pre} antes de ${id}`).toBeGreaterThanOrEqual(0);
          expect(ids.indexOf(pre), `${route}: ${pre} antes de ${id}`).toBeLessThan(i);
        }
      });
    }
  });
  it("la lista de lecciones del motor tiene identidad estable", () => {
    expect(ROUTE_PATHS.line.engineLessons).toBe(ROUTE_PATHS.line.engineLessons);
    expect(ROUTE_PATHS.line.engineLessons).toHaveLength(ROUTE_PATHS.line.items.length - 1);
  });
});

describe("especializaciones (sección 4.1)", () => {
  const SPEC = ["spec-brazos-roboticos", "spec-mecanismos", "spec-perifericos", "spec-conectividad", "spec-aprendizaje", "spec-sistemas"];
  it("Line y Maze comparten las mismas especializaciones, fuera del recorrido principal", () => {
    for (const route of ["line", "maze"] as const) {
      expect(SPECIALIZATION_PATHS[route].items.map((i) => i.id)).toEqual(SPEC);
      const main = ROUTE_PATHS[route].items.map((i) => i.id);
      for (const id of SPEC) expect(main, `${route}: ${id}`).not.toContain(id);
    }
    expect(SPECIALIZATION_PATHS.kids.items).toHaveLength(0);
  });
  it("cada prerrequisito está en el recorrido principal o antes entre las especializaciones", () => {
    for (const route of ["line", "maze"] as const) {
      const main = new Set(ROUTE_PATHS[route].items.map((i) => i.id));
      const spec = SPECIALIZATION_PATHS[route].items.map((i) => i.id);
      spec.forEach((id, i) => {
        for (const pre of getLesson(id)!.prerequisites) {
          const ok = main.has(pre) || (spec.indexOf(pre) >= 0 && spec.indexOf(pre) < i);
          expect(ok, `${route}: ${pre} antes de ${id}`).toBe(true);
        }
      });
    }
  });
});

describe("contador y siguiente misión", () => {
  it("sin avance: 0 completadas y la primera lección", () => {
    expect(pathProgress(["nueva", "nueva", "nueva"])).toEqual({ done: 0, total: 3, next: 0 });
  });
  it("una lección a medias tiene prioridad sobre una anterior sin empezar", () => {
    expect(pathProgress(["completada", "nueva", "en-curso"])).toEqual({ done: 1, total: 3, next: 2 });
  });
  it("con la primera completada sigue la siguiente sin empezar", () => {
    expect(pathProgress(["completada", "nueva", "nueva"]).next).toBe(1);
  });
  it("todo completado: sin siguiente misión", () => {
    expect(pathProgress(["completada", "completada"])).toEqual({ done: 2, total: 2, next: -1 });
  });
});
