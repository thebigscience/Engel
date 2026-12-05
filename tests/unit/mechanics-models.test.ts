/**
 * Modelos de mecánica (F5-TORQUE, F5-COG) contrastados con valores de referencia calculados a
 * mano: estática de un cuerpo rígido en un plano inclinado y fricción de Coulomb. Los valores
 * esperados se escriben como números (no se recalculan con la fórmula del modelo), así una
 * fórmula equivocada en el modelo hace fallar la prueba.
 */
import { describe, expect, it } from "vitest";
import { defaults, type Model } from "@/simulators/models";
import { getModel } from "@/lib/lessons/model-registry";

function run(id: string, p: Record<string, number>) {
  const m: Model = getModel(id)!;
  expect(m, id).toBeDefined();
  const r = m.compute({ ...defaults(m), ...p });
  const get = (o: string) => {
    const hit = r.outputs.find((x) => x.id === o);
    if (!hit) throw new Error(`${id} sin salida ${o}`);
    return hit;
  };
  return { value: (o: string) => get(o).value, text: (o: string) => get(o).text };
}

describe("centro de gravedad y vuelco (tip-over)", () => {
  it("con el CG tan alto como adelantado, el ángulo crítico es 45°", () => {
    expect(run("tip-over", { x: 4, h: 4 }).value("crit")).toBeCloseTo(45, 6);
  });

  it("x = 2 cm, h = 8 cm: arctan(0.25) = 14.036°; a 20° se vuelca y a 10° no", () => {
    expect(run("tip-over", { x: 2, h: 8 }).value("crit")).toBeCloseTo(14.0362, 3);
    expect(run("tip-over", { x: 2, h: 8, angle: 20 }).value("tips")).toBe(0);
    expect(run("tip-over", { x: 2, h: 8, angle: 10 }).value("tips")).toBe(1);
  });

  it("bajar el CG a la mitad sube el ángulo crítico (x = 3: 20.56° con h = 8, 36.87° con h = 4)", () => {
    expect(run("tip-over", { x: 3, h: 8 }).value("crit")).toBeCloseTo(20.556, 2);
    expect(run("tip-over", { x: 3, h: 4 }).value("crit")).toBeCloseTo(36.87, 2);
  });
});

describe("estabilidad en pendiente (slope-stability)", () => {
  it("decide por el primer límite: con μ = 0.5 (26.57°) y x/h = 1 (45°) desliza antes de volcar", () => {
    const r = run("slope-stability", { x: 6, h: 6, mu: 0.5, angle: 30 });
    expect(r.value("slide")).toBeCloseTo(26.565, 2);
    expect(r.value("tip")).toBeCloseTo(45, 6);
    expect(r.text("state")).toBe("desliza");
  });

  it("con CG alto (x/h = 0.25 → 14.04°) y buen agarre (μ = 1 → 45°) vuelca", () => {
    const r = run("slope-stability", { x: 2, h: 8, mu: 1, angle: 20 });
    expect(r.text("state")).toBe("vuelca");
  });

  it("por debajo de ambos límites queda estable", () => {
    expect(run("slope-stability", { x: 6, h: 6, mu: 0.5, angle: 20 }).text("state")).toBe("estable");
  });
});

describe("fricción en rampa (ramp-grip)", () => {
  it("el ángulo límite es arctan(μ): 11.31° con μ = 0.2, 26.57° con μ = 0.5, 41.99° con μ = 0.9", () => {
    expect(run("ramp-grip", { mu: 0.2 }).value("limit")).toBeCloseTo(11.3099, 3);
    expect(run("ramp-grip", { mu: 0.5 }).value("limit")).toBeCloseTo(26.5651, 3);
    expect(run("ramp-grip", { mu: 0.9 }).value("limit")).toBeCloseTo(41.9872, 3);
  });

  it("con μ = 0.5 sube 25° y patina a 30°", () => {
    expect(run("ramp-grip", { mu: 0.5, angle: 25 }).value("climbs")).toBe(1);
    expect(run("ramp-grip", { mu: 0.5, angle: 30 }).value("climbs")).toBe(0);
  });
});

describe("torque necesario por motor (torque-sizing)", () => {
  it("en plano: m = 1 kg, a = 0.5 m/s², Crr = 0.02 → F = 0.6962 N; con r = 3 cm y 2 motores, 1.044 N·cm", () => {
    const r = run("torque-sizing", { m: 1, r: 3, angle: 0, a: 0.5, n: 2 });
    expect(r.value("F")).toBeCloseTo(0.6962, 4);
    expect(r.value("tau")).toBeCloseTo(1.0443, 3);
  });

  it("en una rampa de 30° sin acelerar: F = m·g·(sen 30° + 0.02·cos 30°) = 5.0749 N", () => {
    const r = run("torque-sizing", { m: 1, r: 3, angle: 30, a: 0, n: 2 });
    expect(r.value("F")).toBeCloseTo(5.0749, 3);
    expect(r.value("tau")).toBeCloseTo(7.6124, 3);
  });

  it("el margen compara el torque disponible con el necesario", () => {
    const r = run("torque-sizing", { m: 1, r: 3, angle: 30, a: 0, n: 2, avail: 15 });
    expect(r.value("margin")).toBeCloseTo(15 / 7.6124, 3);
    expect(r.value("ok")).toBe(1);
    expect(run("torque-sizing", { m: 1, r: 3, angle: 30, a: 0, n: 2, avail: 5 }).value("ok")).toBe(0);
  });
});

describe("tracción de Coulomb (traction)", () => {
  it("τ = 20 N·cm con r = 4 cm empuja 5 N; con N = 10 N y μ = 0.6 el agarre es 6 N: no patina", () => {
    const r = run("traction", { tau: 20, r: 4, N: 10, mu: 0.6 });
    expect(r.value("F")).toBeCloseTo(5, 9);
    expect(r.value("Fmax")).toBeCloseTo(6, 9);
    expect(r.value("slips")).toBe(1);
  });

  it("con N = 5 N el agarre baja a 3 N y la rueda patina", () => {
    expect(run("traction", { tau: 20, r: 4, N: 5, mu: 0.6 }).value("slips")).toBe(0);
  });
});
