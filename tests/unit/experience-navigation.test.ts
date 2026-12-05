import { describe, expect, it } from "vitest";
import { getAtlasEntry, ATLAS } from "@/content/atlas";
import { COMPONENTS } from "@/content/components";
import { LESSONS } from "@/content/lessons";
import { ROUTE_PATHS, SPECIALIZATION_PATHS } from "@/content/lessons/route-path";
import { CHAPTERS, PARTS, STATIONS, currentChapter, nextStation, type StationStatus } from "@/features/kids/missions";
import { getConcept } from "@/lib/curriculum/catalog";
import { experienceOf, routeForPath } from "@/lib/experience";
import { DEFAULT_PREFS, parsePrefs } from "@/lib/preferences";

describe("experiencia activa según la página", () => {
  it("las páginas propias de una ruta mandan sobre la ruta guardada", () => {
    expect(routeForPath("/", "?ruta=kids", "maze")).toBe("kids");
    expect(routeForPath("/misiones", "", "line")).toBe("kids");
    expect(routeForPath("/mi-robot", "", null)).toBe("kids");
    expect(routeForPath("/academia/maze", "", "kids")).toBe("maze");
    expect(routeForPath("/lecciones/line-microcontroladores", "", "kids")).toBe("line");
    expect(routeForPath("/arena/laberinto", "", "kids")).toBe("maze");
  });

  it("las páginas compartidas usan la última ruta elegida", () => {
    expect(routeForPath("/cuenta", "", "maze")).toBe("maze");
    expect(routeForPath("/ayuda", "", "kids")).toBe("kids");
    expect(routeForPath("/", "", null)).toBe("line");
  });

  it("una página de Engineering nunca abre la navegación Kids", () => {
    expect(routeForPath("/laboratorio", "", "kids")).toBe("line");
    expect(routeForPath("/lecciones/eng-ley-de-ohm", "", "kids")).toBe("line");
    expect(routeForPath("/proyectos", "", "kids")).toBe("line");
  });

  it("Kids es una experiencia; Line y Maze comparten Engineering", () => {
    expect(experienceOf("kids")).toBe("kids");
    expect(experienceOf("line")).toBe("engineering");
    expect(experienceOf("maze")).toBe("engineering");
  });
});

describe("preferencias de movimiento y sonido", () => {
  it("por defecto respeta el sistema y el sonido está apagado", () => {
    expect(parsePrefs(null)).toEqual(DEFAULT_PREFS);
    expect(DEFAULT_PREFS).toEqual({ motion: "sistema", sound: false });
  });
  it("ignora valores corruptos o desconocidos", () => {
    expect(parsePrefs("{no es json")).toEqual(DEFAULT_PREFS);
    expect(parsePrefs(JSON.stringify({ motion: "rápido", sound: "sí" }))).toEqual(DEFAULT_PREFS);
    expect(parsePrefs(JSON.stringify({ motion: "reducido", sound: true }))).toEqual({ motion: "reducido", sound: true });
  });
});

describe("mapa de misiones Kids", () => {
  it("agrupa cada misión del recorrido en un capítulo, sin repetirlas", () => {
    expect(STATIONS.map((s) => s.id)).toEqual(ROUTE_PATHS.kids.items.map((i) => i.id));
    expect(CHAPTERS.flatMap((c) => c.stations).map((s) => s.id).sort()).toEqual(STATIONS.map((s) => s.id).sort());
    expect(new Set(STATIONS.map((s) => s.id)).size).toBe(STATIONS.length);
    for (const c of CHAPTERS) expect(c.stations.length).toBeGreaterThan(0);
  });

  it("la siguiente misión es la primera sin terminar y define el capítulo actual", () => {
    const statuses: StationStatus[] = STATIONS.map(() => "nueva");
    expect(nextStation(statuses)).toBe(0);
    expect(currentChapter(statuses)).toBe(STATIONS[0]!.chapter);
    const later = STATIONS.findIndex((s) => s.chapter !== STATIONS[0]!.chapter);
    const progressed = statuses.map((_, i) => (i < later ? "completada" : "nueva")) as StationStatus[];
    expect(nextStation(progressed)).toBe(later);
    expect(currentChapter(progressed)).toBe(STATIONS[later]!.chapter);
    const all = statuses.map(() => "completada") as StationStatus[];
    expect(nextStation(all)).toBe(-1);
    expect(currentChapter(all)).toBe(CHAPTERS.at(-1)!.code);
  });

  it("cada pieza del robot se anuncia una sola vez", () => {
    const parts = PARTS.map((p) => p.part);
    expect(new Set(parts).size).toBe(parts.length);
    for (const p of PARTS) expect(p.stations.length).toBeGreaterThan(0);
  });
});

describe("especializaciones fuera del recorrido principal", () => {
  it("ninguna lección de especialización aparece en el camino de Line o Maze", () => {
    for (const route of ["line", "maze"] as const) {
      const main = new Set(ROUTE_PATHS[route].items.map((i) => i.id));
      const spec = SPECIALIZATION_PATHS[route].items;
      expect(spec.length).toBeGreaterThan(0);
      for (const { id } of spec) expect(main.has(id)).toBe(false);
    }
  });
});

describe("Atlas de componentes", () => {
  it("cada ficha citada tiene su capa educativa completa", () => {
    for (const c of COMPONENTS) {
      const a = getAtlasEntry(c.id);
      expect(a, c.id).toBeDefined();
      expect(a!.kids.length).toBeGreaterThan(20);
      expect(a!.inside.length).toBeGreaterThan(0);
      expect(a!.parts.length).toBeGreaterThan(1);
      expect(a!.wiring.steps.length).toBeGreaterThan(0);
      expect(a!.code.source).toMatch(/setup|def |import/);
      expect(a!.calibration.length).toBeGreaterThan(0);
      expect(a!.mistakes.length).toBeGreaterThan(0);
      expect(a!.limits.length).toBeGreaterThan(0);
    }
    expect(ATLAS.length).toBe(COMPONENTS.length);
  });

  it("los conceptos enlazados existen en la matriz y tienen lección", () => {
    for (const a of ATLAS) {
      for (const id of a.concepts) {
        expect(getConcept(id), `${a.id} ${id}`).toBeDefined();
        expect(
          LESSONS.some((l) => l.curriculum?.concepts.includes(id)),
          `${a.id} ${id}`,
        ).toBe(true);
      }
    }
  });
});
