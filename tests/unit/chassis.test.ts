/**
 * Laboratorio de tracción y chasis (simulators/chassis.ts). Valores de referencia calculados a
 * mano; el reparto de peso se contrasta con el modelo de vuelco ya verificado.
 */
import { describe, expect, it } from "vitest";
import { analyzeChassis, axleLoads, gripLimit, type ChassisInput } from "@/simulators/chassis";
import { tipOver } from "@/simulators/models/mechanics";

const base: ChassisInput = { m: 1, L: 12, x: 6, h: 4, r: 3, n: 2, mu: 0.5, avail: 15, angle: 0, a: 0 };

describe("reparto del peso entre ejes", () => {
  it("en plano y sin acelerar, con el CG a la mitad: 4.905 N en cada eje", () => {
    const l = axleLoads(1, 12, 6, 4, 0, 0);
    expect(l.front).toBeCloseTo(4.905, 6);
    expect(l.rear).toBeCloseTo(4.905, 6);
  });

  it("en una rampa de 20°: 3.4908 N adelante y 5.7276 N atrás; la suma es m·g·cos θ", () => {
    const l = axleLoads(1, 12, 6, 4, 20, 0);
    expect(l.front).toBeCloseTo(3.490786, 5);
    expect(l.rear).toBeCloseTo(5.727598, 5);
    expect(l.front + l.rear).toBeCloseTo(9.81 * Math.cos((20 * Math.PI) / 180), 9);
  });

  it("acelerar 0.5 m/s² pasa m·a·h/L = 0.1667 N del eje delantero al trasero", () => {
    const l = axleLoads(1, 12, 6, 4, 0, 0.5);
    expect(l.front).toBeCloseTo(4.738333, 5);
    expect(l.rear).toBeCloseTo(5.071667, 5);
  });

  it("concuerda con tip-over: la rueda loca queda sin peso justo en el ángulo crítico", () => {
    for (const [x, h] of [
      [2, 8],
      [6, 4],
      [3, 3],
    ] as const) {
      const crit = tipOver.compute({ x, h, angle: 0 }).outputs.find((o) => o.id === "crit")!.value;
      expect(axleLoads(1, 12, x, h, crit, 0).front).toBeCloseTo(0, 9);
      expect(axleLoads(1, 12, x, h, crit - 1, 0).front).toBeGreaterThan(0);
      expect(axleLoads(1, 12, x, h, crit + 1, 0).front).toBeLessThan(0);
    }
  });
});

describe("pendiente máxima por agarre", () => {
  it("μ = 0.5, x/L = 0.5, h/L = 1/3, Crr = 0.02: tan θ = 0.23·6/5 = 0.276 → 15.43°", () => {
    // μ·m·g·(0.5·cos θ + sen θ/3) = m·g·(sen θ + 0.02·cos θ)  ⇒  0.23·cos θ = (5/6)·sen θ
    expect(gripLimit(base)).toBeCloseTo(15.4295, 3);
  });

  it("con más fricción el límite pasa a ser el vuelco", () => {
    const p = { ...base, x: 2, h: 8, mu: 1.2 };
    expect(gripLimit(p)).toBeCloseTo((Math.atan(2 / 8) * 180) / Math.PI, 6);
  });
});

describe("veredicto", () => {
  it("sube a 10°: pide 2.845 N·cm por motor y el agarre (2.70 N) supera la fuerza (1.90 N)", () => {
    const r = analyzeChassis({ ...base, angle: 10 });
    expect(r.needF).toBeCloseTo(1.8967, 3);
    expect(r.needTau).toBeCloseTo(2.845, 2);
    expect(r.gripF).toBeCloseTo(2.6992, 3);
    expect(r.verdict).toBe("sube");
  });

  it("a 20° patina: el motor alcanza pero el agarre no", () => {
    const r = analyzeChassis({ ...base, angle: 20 });
    expect(r.needTau).toBeLessThan(base.avail);
    expect(r.verdict).toBe("patina");
  });

  it("sin torque suficiente: 2 kg a 10° piden 5.69 N·cm por motor y hay 5", () => {
    const r = analyzeChassis({ ...base, m: 2, mu: 0.9, avail: 5, angle: 10 });
    expect(r.needTau).toBeCloseTo(5.690, 2);
    expect(r.verdict).toBe("sin-torque");
  });

  it("con el CG alto y atrás (x = 2, h = 8) vuelca a 20°", () => {
    const r = analyzeChassis({ ...base, x: 2, h: 8, mu: 1.2, angle: 20 });
    expect(r.frontN).toBeLessThan(0);
    expect(r.tipAngle).toBeCloseTo(14.036, 2);
    expect(r.verdict).toBe("vuelca");
  });

  it("acelerar fuerte con el CG alto levanta la rueda loca aun en plano", () => {
    // N_del = m·(g·x − a·h)/L < 0  ⇔  a > g·x/h = 9.81·1/8 = 1.226 m/s²
    expect(analyzeChassis({ ...base, x: 1, h: 8, a: 1.3 }).verdict).toBe("vuelca");
    expect(analyzeChassis({ ...base, x: 1, h: 8, a: 1.1, mu: 1.2 }).verdict).not.toBe("vuelca");
  });
});
