import { describe, expect, it } from "vitest";
import { getLesson, LESSONS } from "@/content/lessons";
import { dividerMeetsGoal, dividerSolutions, readDividerGoal } from "@/lib/lessons/interactive-goals";
import { allBlocks, type InteractiveBlock, type NumericBlock } from "@/lib/lessons/types";
import { validateLesson } from "@/lib/lessons/validate";
import { computeDivider } from "@/simulators/divider";

const lesson = getLesson("eng-divisor-de-voltaje")!;
const numeric = (id: string) => allBlocks(lesson).find((b) => b.id === id) as NumericBlock;
const interactive = (id: string) => allBlocks(lesson).find((b) => b.id === id) as InteractiveBlock;
const ids = () => new Set(LESSONS.map((x) => x.id));
const errorsOf = (l: Parameters<typeof validateLesson>[0]) =>
  validateLesson(l, ids())
    .filter((i) => i.severity === "error")
    .map((i) => `${i.where}: ${i.message}`);
const vout = (vin: number, r1: number, r2: number, rl?: number) => {
  const r = computeDivider({ vin, r1, r2, rl });
  if ("error" in r) throw new Error(r.error);
  return r.vout;
};

describe("lección divisor de voltaje: números verificados con el modelo", () => {
  it("las respuestas numéricas coinciden con simulators/divider.ts", () => {
    expect(numeric("n-carga").answer).toBeCloseTo(vout(5, 10_000, 10_000, 10_000), 9);
    expect(numeric("n-bateria").answer).toBeCloseTo(vout(8.4, 10_000, 4_700), 9);
    expect(numeric("n-calculo").answer).toBeCloseTo(vout(9, 10_000, 5_600), 9);
  });
  it("el ejemplo resuelto y la predicción son consistentes", () => {
    expect(vout(5, 10_000, 20_000)).toBeCloseTo(3.333, 3);
    expect(vout(5, 10_000, 10_000, 10_000)).toBeLessThan(vout(5, 10_000, 10_000)); // la carga baja Vout
  });
  it("la batería de 2S cargada queda por debajo de 3.3 V en el pin", () => {
    expect(vout(8.4, 10_000, 4_700)).toBeLessThan(3.3);
  });
  it("los dos retos de diseño tienen solución E12 y el primero NO funciona con la carga", () => {
    const free = readDividerGoal(interactive("i-disena").config);
    const loaded = readDividerGoal(interactive("i-carga").config);
    const freeSol = dividerSolutions(free);
    expect(freeSol.length).toBeGreaterThan(0);
    expect(dividerSolutions(loaded).length).toBeGreaterThan(0);
    // 1.8 kΩ / 3.3 kΩ cumple sin carga, pero con 10 kΩ conectados cae fuera de tolerancia.
    expect(dividerMeetsGoal(free, 1800, 3300).ok).toBe(true);
    expect(dividerMeetsGoal(loaded, 1800, 3300).ok).toBe(false);
  });
});

describe("registro de lecciones con interactivos de simulación", () => {
  // Valida las 123 lecciones: ~2 s sola, más de 5 s con toda la suite en paralelo. Más tiempo, misma aserción.
  it("todas las lecciones validan sin errores", { timeout: 20_000 }, () => {
    for (const l of LESSONS) expect(errorsOf(l), l.id).toEqual([]);
  });
  it("el validador rechaza un objetivo de divisor imposible y un nivel Kids inexistente", () => {
    const broken = structuredClone(lesson);
    const b = allBlocks(broken).find((x) => x.id === "i-disena") as InteractiveBlock;
    b.config = { vin: 5, target: 6, tolerance: 0.01 };
    expect(errorsOf(broken).join(" ")).toMatch(/divider-designer/);
    const kids = structuredClone(getLesson("kids-programa-al-robot")!);
    (allBlocks(kids).find((x) => x.id === "i-recto") as InteractiveBlock).config = { level: "no-existe" };
    expect(errorsOf(kids).join(" ")).toMatch(/kids-blocks/);
  });
});
