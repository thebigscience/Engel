import { describe, expect, it } from "vitest";
import { analyzeCircuit, goalReached, missionCircuit, type MissionCircuitState } from "@/simulators/kids-circuit";
import { computeOhm, ivLine, nextE12AtLeast } from "@/simulators/ohm";
import { simulateSenseThinkAct } from "@/simulators/sense-think-act";

const both: MissionCircuitState["wires"] = ["gap-top", "gap-bottom"];

describe("kids-circuit", () => {
  it("sin cables el circuito está abierto", () => {
    expect(analyzeCircuit(missionCircuit({ wires: [], switchClosed: true, ledReversed: false })).state).toBe("open");
  });

  it("con un solo cable sigue abierto", () => {
    expect(analyzeCircuit(missionCircuit({ wires: ["gap-top"], switchClosed: true, ledReversed: false })).state).toBe("open");
  });

  it("dos cables e interruptor cerrado encienden el LED con resistencia en el camino", () => {
    const a = analyzeCircuit(missionCircuit({ wires: both, switchClosed: true, ledReversed: false }));
    expect(a.state).toBe("lit");
    expect(a.litLeds).toEqual(["led"]);
    expect(a.unprotected).toBe(false);
    expect(a.carrying).toEqual(expect.arrayContaining(["switch", "led", "resistor", "gap-top", "gap-bottom"]));
  });

  it("interruptor abierto corta la corriente", () => {
    expect(analyzeCircuit(missionCircuit({ wires: both, switchClosed: false, ledReversed: false })).state).toBe("open");
  });

  it("LED invertido bloquea el paso (polaridad)", () => {
    const a = analyzeCircuit(missionCircuit({ wires: both, switchClosed: true, ledReversed: true }));
    expect(a.state).toBe("reversed");
    expect(a.carrying).toEqual([]);
  });

  it("el atajo entre + y − es cortocircuito y apaga el LED", () => {
    const a = analyzeCircuit(missionCircuit({ wires: [...both, "shortcut"], switchClosed: true, ledReversed: false }));
    expect(a.state).toBe("short");
    expect(a.litLeds).toEqual([]);
    expect(a.carrying).toEqual(["shortcut"]);
  });

  it("detecta LED sin resistencia protectora", () => {
    const a = analyzeCircuit({
      plus: "p",
      minus: "n",
      elements: [
        { id: "w", kind: "wire", a: "p", b: "x" },
        { id: "led", kind: "led", a: "x", b: "n" },
      ],
    });
    expect(a.state).toBe("lit");
    expect(a.unprotected).toBe(true);
  });

  it("objetivo toggle: encendido y luego apagado solo con el interruptor", () => {
    const on: MissionCircuitState = { wires: both, switchClosed: true, ledReversed: false };
    const off: MissionCircuitState = { ...on, switchClosed: false };
    const missingWire: MissionCircuitState = { wires: ["gap-top"], switchClosed: false, ledReversed: false };
    const h = (s: MissionCircuitState) => ({ state: s, analysis: analyzeCircuit(missionCircuit(s)) });
    expect(goalReached("toggle", [h(on), h(off)])).toBe(true);
    expect(goalReached("toggle", [h(off)])).toBe(false);
    expect(goalReached("toggle", [h(on), h(missingWire)])).toBe(false);
    expect(goalReached("lit", [h(on)])).toBe(true);
    expect(goalReached("short", [h({ ...on, wires: [...both, "shortcut"] }), h(on)])).toBe(true);
  });
});

describe("sense-think-act", () => {
  it("sin sensor el robot choca", () => {
    const r = simulateSenseThinkAct({ hasSensor: false, rule: "girar", thresholdCm: 30 });
    expect(r.outcome).toBe("choque");
    expect(r.frames.at(-1)?.distanceCm).toBe(0);
  });

  it("con sensor pero regla 'seguir' también choca", () => {
    expect(simulateSenseThinkAct({ hasSensor: true, rule: "seguir", thresholdCm: 30 }).outcome).toBe("choque");
  });

  it("con sensor y regla 'detenerse' se detiene en el umbral", () => {
    const r = simulateSenseThinkAct({ hasSensor: true, rule: "detenerse", thresholdCm: 30 });
    expect(r.outcome).toBe("detenido");
    expect(r.frames.at(-1)?.distanceCm).toBe(30);
    expect(r.frames).toHaveLength(8); // 100, 90, …, 30
  });

  it("girar cambia el rumbo antes de la pared", () => {
    const r = simulateSenseThinkAct({ hasSensor: true, rule: "girar", thresholdCm: 20 });
    expect(r.outcome).toBe("giro");
    expect(r.frames.at(-1)).toMatchObject({ distanceCm: 20, heading: "girado" });
  });

  it("rechaza parámetros inválidos", () => {
    expect(() => simulateSenseThinkAct({ hasSensor: true, rule: "girar", thresholdCm: 20, stepCm: 0 })).toThrow(RangeError);
  });
});

describe("ohm", () => {
  it("5 V en 1 kΩ → 5 mA y 25 mW", () => {
    const c = computeOhm({ voltage: 5, resistance: 1000 });
    expect(c.ok).toBe(true);
    if (!c.ok) return;
    expect(c.result.currentmA).toBeCloseTo(5, 10);
    expect(c.result.powermW).toBeCloseTo(25, 10);
    expect(c.result.overRating).toBe(false);
  });

  it("9 V en 220 Ω supera 1/4 W (≈ 0.368 W)", () => {
    const c = computeOhm({ voltage: 9, resistance: 220 });
    if (!c.ok) throw new Error("esperado ok");
    expect(c.result.currentmA).toBeCloseTo(40.909, 3);
    expect(c.result.powerW).toBeCloseTo(0.36818, 4);
    expect(c.result.overRating).toBe(true);
  });

  it("V = 0 da corriente cero", () => {
    const c = computeOhm({ voltage: 0, resistance: 100 });
    expect(c.ok && c.result.currentA).toBe(0);
  });

  it("rechaza entradas fuera de rango", () => {
    expect(computeOhm({ voltage: 13, resistance: 100 })).toEqual({ ok: false, errors: ["voltage-invalid"] });
    expect(computeOhm({ voltage: 5, resistance: 0 })).toEqual({ ok: false, errors: ["resistance-invalid"] });
    expect(computeOhm({ voltage: Number.NaN, resistance: Number.NaN })).toEqual({
      ok: false,
      errors: ["voltage-invalid", "resistance-invalid"],
    });
  });

  it("la recta I–V pasa por el origen con pendiente 1/R", () => {
    const line = ivLine(1000, 10, 11);
    expect(line[0]).toEqual({ v: 0, imA: 0 });
    expect(line[10]?.imA).toBeCloseTo(10, 10);
    expect(line[5]!.imA / line[5]!.v).toBeCloseTo(1, 10);
  });

  it("valor E12 superior más cercano", () => {
    expect(nextE12AtLeast(250)).toBe(270);
    expect(nextE12AtLeast(3300)).toBe(3300);
    expect(nextE12AtLeast(150)).toBe(150);
    expect(nextE12AtLeast(8300)).toBe(10000);
    expect(nextE12AtLeast(0)).toBeNull();
  });
});
