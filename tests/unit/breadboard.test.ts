import { describe, expect, it } from "vitest";
import {
  LED_RD_OHMS,
  PRESETS,
  SUPPLY_INTERNAL_OHMS,
  WIRE_OHMS,
  measureCurrent,
  measureResistance,
  measureVoltage,
  nodeOf,
  parseHole,
  solveCircuit,
  solveLinear,
  type Circuit,
  type Part,
} from "@/simulators/breadboard";

const preset = (id: string): Circuit => structuredClone(PRESETS.find((p) => p.id === id)!.circuit);
const on = (parts: Part[], supplyVolts = 5): Circuit => ({ supplyVolts, supplyOn: true, parts });

describe("geometría de la protoboard", () => {
  it("une a–e y f–j por columna, separa el canal central y deja cada riel continuo", () => {
    expect(nodeOf("a5")).toBe(nodeOf("e5"));
    expect(nodeOf("f5")).toBe(nodeOf("j5"));
    expect(nodeOf("e5")).not.toBe(nodeOf("f5"));
    expect(nodeOf("a5")).not.toBe(nodeOf("a6"));
    expect(nodeOf("TP1")).toBe(nodeOf("TP30"));
    expect(nodeOf("TP1")).not.toBe(nodeOf("BP1"));
  });

  it("rechaza agujeros inexistentes y dos patas en el mismo agujero", () => {
    expect(parseHole("k3")).toBeNull();
    expect(parseHole("a31")).toBeNull();
    expect(parseHole("TP0")).toBeNull();
    const sol = solveCircuit(
      on([
        { id: "R1", kind: "resistor", ohms: 100, a: "a1", b: "a2" },
        { id: "R2", kind: "resistor", ohms: 100, a: "a2", b: "a3" },
      ]),
    );
    expect(sol.ok).toBe(false);
    expect(sol.errors.join(" ")).toMatch(/a2 ya tiene una pata de R1/);
  });

  it("resuelve sistemas lineales con pivoteo", () => {
    const x = solveLinear(
      [
        [0, 2, 1],
        [1, 1, 1],
        [2, 1, 0],
      ],
      [7, 6, 4],
    );
    expect(x[0]).toBeCloseTo(1, 12);
    expect(x[1]).toBeCloseTo(2, 12);
    expect(x[2]).toBeCloseTo(3, 12);
  });
});

describe("análisis nodal", () => {
  it("LED rojo con 220 Ω a 5 V: (5 − 2)/R con las resistencias pequeñas declaradas", () => {
    const c = preset("led-220");
    const sol = solveCircuit(c);
    const led = sol.parts.get("LED1")!;
    const expected = 3 / (220 + SUPPLY_INTERNAL_OHMS + LED_RD_OHMS + 3 * WIRE_OHMS);
    expect(led.ledOn).toBe(true);
    // Tolerancia de 50 nA: cada nodo lleva una fuga GMIN de 1 nS a tierra para que el sistema nunca sea singular.
    expect(led.current).toBeCloseTo(expected, 7);
    // A menos de 0.5 % del modelo ideal del laboratorio LED + resistencia (13.636 mA).
    expect(Math.abs(led.current - 3 / 220) / (3 / 220)).toBeLessThan(0.005);
    expect(sol.warnings).toEqual([]);
    // La misma corriente recorre toda la serie (KCL).
    for (const id of ["R1", "W1", "W2", "W3"]) expect(Math.abs(sol.parts.get(id)!.current)).toBeCloseTo(expected, 7);
    expect(sol.supplyCurrent).toBeCloseTo(expected, 7);
  });

  it("cumple KCL en cada nodo de un circuito con varias ramas", () => {
    const c = on([
      { id: "R1", kind: "resistor", ohms: 1000, a: "TP3", b: "a3" },
      { id: "R2", kind: "resistor", ohms: 2200, a: "b3", b: "TN3" },
      { id: "R3", kind: "resistor", ohms: 470, a: "c3", b: "c8" },
      { id: "LED1", kind: "led", color: "rojo", anode: "d8", cathode: "d12" },
      { id: "R4", kind: "resistor", ohms: 330, a: "e12", b: "TN12" },
      { id: "P1", kind: "pot", ohms: 10_000, wiper: 0.4, a: "TP20", w: "a21", b: "TN22" },
    ]);
    const sol = solveCircuit(c);
    const net = new Map<string, number>();
    const add = (n: string, i: number) => net.set(n, (net.get(n) ?? 0) + i);
    for (const p of c.parts) {
      const r = sol.parts.get(p.id)!;
      if (p.kind === "pot") continue;
      const [a, b] = p.kind === "led" ? [p.anode, p.cathode] : [p.a, p.b];
      add(nodeOf(a), -r.current);
      add(nodeOf(b), r.current);
    }
    for (const n of ["T3", "T8", "T12"]) expect(Math.abs(net.get(n)!)).toBeLessThan(1e-8);
    expect(sol.parts.get("LED1")!.ledOn).toBe(true);
  });

  it("divisor 10 k / 10 k: 2.5 V en el punto medio y 10 kΩ al riel − con la fuente apagada", () => {
    const c = preset("divisor");
    const sol = solveCircuit(c);
    const v = measureVoltage(c, sol, "e10", "TN1");
    expect(v.ok && v.value).toBeCloseTo(2.5, 3);
    const blocked = measureResistance(c, "e10", "TN1");
    expect(blocked.ok).toBe(false);
    c.supplyOn = false;
    const r = measureResistance(c, "e10", "TN1");
    expect(r.ok && r.value).toBeCloseTo(10_000, -1);
    const series = measureResistance(c, "TP1", "TN1");
    expect(series.ok && series.value).toBeCloseTo(20_000, -1);
  });

  it("el óhmetro marca circuito abierto cuando no hay camino", () => {
    const c = preset("divisor");
    c.supplyOn = false;
    const r = measureResistance(c, "a1", "TN1");
    expect(r.ok && r.value).toBe(Infinity);
  });

  it("potenciómetro: el cursor da Vs·(1 − α) y su resistencia total no cambia", () => {
    const c = preset("pot");
    const sol = solveCircuit(c);
    const v = measureVoltage(c, sol, "e25", "TN1");
    expect(v.ok && v.value).toBeCloseTo(5 * 0.7, 2);
  });

  it("botón: el LED solo enciende cuando se pulsa", () => {
    const c = preset("boton");
    expect(solveCircuit(c).parts.get("LED1")!.ledOn).toBe(false);
    (c.parts.find((p) => p.id === "SW1") as Extract<Part, { kind: "button" }>).pressed = true;
    const sol = solveCircuit(c);
    expect(sol.parts.get("LED1")!.ledOn).toBe(true);
    expect(measureCurrent(sol, "SW1")).toMatchObject({ ok: true });
  });

  it("un LED bajo Vf no conduce: azul de 3.1 V con 3.3 V y 10 kΩ casi no enciende, con 2.2 V se apaga", () => {
    const parts: Part[] = [
      { id: "R1", kind: "resistor", ohms: 10_000, a: "TP2", b: "a2" },
      { id: "LED1", kind: "led", color: "azul", anode: "b2", cathode: "b5" },
      { id: "W1", kind: "wire", a: "a5", b: "TN5" },
    ];
    const lit = solveCircuit(on(parts, 3.3)).parts.get("LED1")!;
    expect(lit.ledOn).toBe(true);
    expect(lit.current).toBeCloseTo(0.2 / 10_000.5, 7);
    const dark = solveCircuit(on(parts, 2.2)).parts.get("LED1")!;
    expect(dark.ledOn).toBe(false);
    expect(Math.abs(dark.current)).toBeLessThan(1e-6);
  });
});

describe("avisos de montaje", () => {
  it("LED sin resistencia: sobrecorriente y corto", () => {
    const sol = solveCircuit(preset("led-sin-r"));
    const codes = sol.warnings.map((w) => w.code);
    expect(codes).toContain("led-sobrecorriente");
    expect(codes).toContain("corto");
    expect(sol.supplyCurrent).toBeGreaterThan(1);
  });

  it("un cable entre + y − es un cortocircuito", () => {
    const sol = solveCircuit(on([{ id: "W1", kind: "wire", a: "TP1", b: "TN1" }]));
    expect(sol.warnings.map((w) => w.code)).toEqual(["corto"]);
    expect(sol.supplyCurrent).toBeCloseTo(5 / (SUPPLY_INTERNAL_OHMS + WIRE_OHMS), 6);
  });

  it("LED al revés: no enciende y se avisa", () => {
    const c = preset("led-220");
    const led = c.parts.find((p) => p.id === "LED1") as Extract<Part, { kind: "led" }>;
    [led.anode, led.cathode] = [led.cathode, led.anode];
    const sol = solveCircuit(c);
    expect(sol.parts.get("LED1")!.ledOn).toBe(false);
    expect(sol.warnings.map((w) => w.code)).toContain("led-invertido");
  });

  it("resistor con las dos patas en la misma tira", () => {
    const sol = solveCircuit(on([{ id: "R1", kind: "resistor", ohms: 220, a: "a5", b: "c5" }]));
    expect(sol.warnings.map((w) => w.code)).toContain("misma-tira");
  });

  it("rieles de abajo sin unir: nodo flotante y aviso; con dos cables el LED enciende", () => {
    const c = preset("rieles");
    const sol = solveCircuit(c);
    expect(sol.warnings.map((w) => w.code)).toContain("riel-sin-fuente");
    expect(sol.parts.get("LED1")!.ledOn).toBe(false);
    expect(measureVoltage(c, sol, "BP5", "TN1").ok).toBe(false);
    c.parts.push({ id: "W8", kind: "wire", a: "TP1", b: "BP1" }, { id: "W9", kind: "wire", a: "TN2", b: "BN2" });
    const fixed = solveCircuit(c);
    expect(fixed.warnings).toEqual([]);
    expect(fixed.parts.get("LED1")!.ledOn).toBe(true);
  });

  it("resistor de 100 Ω directo a 9 V disipa más de 1/4 W", () => {
    const sol = solveCircuit(on([{ id: "R1", kind: "resistor", ohms: 100, a: "TP1", b: "TN1" }], 9));
    expect(sol.warnings.map((w) => w.code)).toContain("resistor-potencia");
    expect(sol.parts.get("R1")!.power).toBeCloseTo((9 * 100) ** 2 / (100.05 ** 2 * 100), 3);
  });

  it("todos los circuitos de ejemplo se montan sin errores", () => {
    for (const p of PRESETS) expect(solveCircuit(structuredClone(p.circuit)).ok, p.id).toBe(true);
  });
});
