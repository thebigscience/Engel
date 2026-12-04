import { describe, expect, it } from "vitest";
import { computeLed, ledCurrentA, LED_LIMITS, resistanceForCurrent, validateLedInput } from "@/simulators/led";

function ok(input: Parameters<typeof computeLed>[0]) {
  const computation = computeLed(input);
  if (!computation.ok) throw new Error(`Se esperaba resultado válido: ${computation.errors.join(", ")}`);
  return computation.result;
}

describe("motor LED + resistencia", () => {
  it("caso analítico: 5 V, Vf 2 V, 220 Ω → 13.636 mA", () => {
    const r = ok({ voltage: 5, resistance: 220 });
    expect(r.forwardVoltage).toBe(2);
    expect(r.currentmA).toBeCloseTo(13.636, 3);
    expect(r.currentA).toBeCloseTo(0.013636, 6);
    expect(r.resistorVoltage).toBeCloseTo(3, 9);
    expect(r.resistorPowermW).toBeCloseTo(40.909, 3);
    expect(r.state).toBe("on");
  });

  it("por debajo de Vf la corriente es 0 y el LED está apagado", () => {
    const r = ok({ voltage: 1.5, resistance: 220 });
    expect(r.currentmA).toBe(0);
    expect(r.resistorVoltage).toBe(0);
    expect(r.state).toBe("off");
    expect(r.brightness).toBe(0);
  });

  it("exactamente Vf y 0 V → 0 mA", () => {
    expect(ok({ voltage: 2, resistance: 100 }).currentmA).toBe(0);
    expect(ok({ voltage: 0, resistance: 100 }).state).toBe("off");
  });

  it("advierte sobrecorriente solo por encima de 20 mA", () => {
    // 9 V, 100 Ω → 70 mA
    const high = ok({ voltage: 9, resistance: 100 });
    expect(high.currentmA).toBeCloseTo(70, 9);
    expect(high.state).toBe("overcurrent");
    expect(high.brightness).toBe(1);

    // 6 V, 200 Ω → exactamente 20 mA: en el límite, sin aviso
    const limit = ok({ voltage: 6, resistance: 200 });
    expect(limit.currentmA).toBeCloseTo(LED_LIMITS.warningCurrentmA, 9);
    expect(limit.state).toBe("on");

    // 9 V, 220 Ω → 31.8 mA
    expect(ok({ voltage: 9, resistance: 220 }).state).toBe("overcurrent");
  });

  it("acepta los límites del rango de voltaje 0–9 V", () => {
    expect(computeLed({ voltage: 0, resistance: 1 }).ok).toBe(true);
    expect(computeLed({ voltage: 9, resistance: 1 }).ok).toBe(true);
  });

  it("rechaza entradas inválidas sin lanzar", () => {
    expect(validateLedInput({ voltage: Number.NaN, resistance: 220 })).toContain("voltage-not-number");
    expect(validateLedInput({ voltage: -0.1, resistance: 220 })).toContain("voltage-out-of-range");
    expect(validateLedInput({ voltage: 9.01, resistance: 220 })).toContain("voltage-out-of-range");
    expect(validateLedInput({ voltage: Number.POSITIVE_INFINITY, resistance: 220 })).toContain("voltage-not-number");
    expect(validateLedInput({ voltage: 5, resistance: 0 })).toContain("resistance-not-positive");
    expect(validateLedInput({ voltage: 5, resistance: -220 })).toContain("resistance-not-positive");
    expect(validateLedInput({ voltage: 5, resistance: Number.NaN })).toContain("resistance-not-number");
    expect(validateLedInput({ voltage: 5, resistance: 220, forwardVoltage: 0 })).toContain("forward-voltage-invalid");

    const both = computeLed({ voltage: 12, resistance: 0 });
    expect(both.ok).toBe(false);
    if (!both.ok) expect(both.errors).toEqual(["voltage-out-of-range", "resistance-not-positive"]);
  });

  it("Vf es configurable y documentado", () => {
    const r = ok({ voltage: 5, resistance: 100, forwardVoltage: 3 });
    expect(r.currentmA).toBeCloseTo(20, 9);
  });

  it("la corriente disminuye al aumentar R (monotonía)", () => {
    const values = [100, 220, 470, 1000, 10_000].map((R) => ok({ voltage: 9, resistance: R }).currentmA);
    for (let i = 1; i < values.length; i++) expect(values[i]).toBeLessThan(values[i - 1]!);
  });

  it("fórmula directa y diseño inverso son consistentes", () => {
    expect(ledCurrentA(5, 220, 2)).toBeCloseTo(3 / 220, 12);
    expect(resistanceForCurrent(5, 10)).toBeCloseTo(300, 9);
    expect(resistanceForCurrent(9, 15)).toBeCloseTo(466.667, 3);
    expect(resistanceForCurrent(2, 10)).toBeNull();
    expect(resistanceForCurrent(5, 0)).toBeNull();
    expect(resistanceForCurrent(Number.NaN, 10)).toBeNull();
  });
});
