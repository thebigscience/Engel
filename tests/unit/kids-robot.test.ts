import { describe, expect, it } from "vitest";
import {
  KIDS_MAT,
  KIDS_MOTION_GOALS,
  KIDS_START,
  KIDS_WHEEL_BASE,
  KIDS_WHEEL_LEVELS,
  KIDS_WHEEL_STEP,
  classifyMotion,
  kidsBodyVelocity,
  kidsSensorReading,
  kidsSurfaceAt,
  kidsThresholdCheck,
  kidsThresholdSolutions,
  kidsTurningRadius,
  kidsWheelsPath,
  kidsWheelsSolutions,
} from "@/simulators/kids-robot";

/**
 * Pruebas de referencia de los modelos Kids (SCA-33): resultados analíticos de la cinemática
 * diferencial y propiedades del modelo de cobertura del sensor.
 */
const levels = KIDS_WHEEL_LEVELS;
const pairs = levels.flatMap((l) => levels.map((r) => [l, r] as const));
const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);

describe("ruedas Kids: cinemática diferencial", () => {
  it("v y ω coinciden con v = (vR+vL)/2 y ω = (vR−vL)/b para los 25 pares", () => {
    for (const [l, r] of pairs) {
      const { v, omega } = kidsBodyVelocity(l, r);
      expect(v).toBeCloseTo(((r + l) * KIDS_WHEEL_STEP) / 2, 12);
      expect(omega).toBeCloseTo(((r - l) * KIDS_WHEEL_STEP) / KIDS_WHEEL_BASE, 12);
    }
  });

  it("ruedas iguales: recta de longitud v·t y rumbo constante", () => {
    const path = kidsWheelsPath(2, 2, 3, 60);
    const end = path.at(-1)!;
    expect(end.theta).toBeCloseTo(KIDS_START.theta, 12);
    expect(end.x).toBeCloseTo(0, 12);
    expect(end.y).toBeCloseTo(2 * KIDS_WHEEL_STEP * 3, 10); // 0,2 m/s · 3 s = 0,6 m
  });

  it("ruedas opuestas: gira en su lugar (radio 0) y el centro no se mueve", () => {
    expect(kidsTurningRadius(-1, 1)).toBe(0);
    for (const p of kidsWheelsPath(-1, 1)) expect(dist(p, KIDS_START)).toBeLessThan(1e-12);
    // ω = 0,2/0,12 rad/s durante 3 s
    const end = kidsWheelsPath(-1, 1, 3, 60).at(-1)!;
    const expected = KIDS_START.theta + (0.2 / KIDS_WHEEL_BASE) * 3;
    expect(Math.cos(end.theta)).toBeCloseTo(Math.cos(expected), 9);
    expect(Math.sin(end.theta)).toBeCloseTo(Math.sin(expected), 9);
  });

  it("una curva queda sobre una circunferencia de radio R = (b/2)(vR+vL)/(vR−vL)", () => {
    const R = kidsTurningRadius(1, 2);
    expect(R).toBeCloseTo((KIDS_WHEEL_BASE / 2) * 3, 12); // (0,06)(0,3)/(0,1) = 0,18 m
    // Gira a la izquierda: el centro de giro está a la izquierda del rumbo inicial (−x).
    const center = { x: KIDS_START.x - R, y: KIDS_START.y };
    for (const p of kidsWheelsPath(1, 2)) expect(dist(p, center)).toBeCloseTo(R, 9);
  });

  it("intercambiar las ruedas refleja la trayectoria en el eje del rumbo", () => {
    const a = kidsWheelsPath(2, 1);
    const b = kidsWheelsPath(1, 2);
    a.forEach((p, i) => {
      expect(p.x).toBeCloseTo(-b[i]!.x, 9);
      expect(p.y).toBeCloseTo(b[i]!.y, 9);
    });
  });

  it("la trayectoria no depende de cuántas muestras se tomen (integración exacta del arco)", () => {
    const fine = kidsWheelsPath(2, 1, 3, 600).at(-1)!;
    const coarse = kidsWheelsPath(2, 1, 3, 6).at(-1)!;
    expect(dist(fine, coarse)).toBeLessThan(1e-9);
  });

  it("el nombre del movimiento sale del signo de v y ω, y cada meta tiene solución", () => {
    expect(classifyMotion(0, 0)).toBe("quieto");
    expect(classifyMotion(1, 1)).toBe("recto");
    expect(classifyMotion(-2, -2)).toBe("atras");
    expect(classifyMotion(1, -1)).toBe("gira-derecha");
    expect(classifyMotion(-1, 1)).toBe("gira-izquierda");
    expect(classifyMotion(0, 2)).toBe("curva-izquierda");
    expect(classifyMotion(2, 1)).toBe("curva-derecha");
    expect(classifyMotion(-1, -2)).toBe("curva-atras");
    for (const g of KIDS_MOTION_GOALS) expect(kidsWheelsSolutions(g).length).toBeGreaterThan(0);
    // Las 25 combinaciones quedan clasificadas en exactamente una categoría.
    const total = (["quieto", "recto", "atras", "gira-izquierda", "gira-derecha", "curva-izquierda", "curva-derecha", "curva-atras"] as const).reduce((n, m) => n + kidsWheelsSolutions(m).length, 0);
    expect(total).toBe(25);
  });
});

describe("sensor de línea Kids: modelo de cobertura", () => {
  const g = { white: 15, gray: 45, black: 85 };

  it("lee el valor puro de cada superficie lejos de los bordes", () => {
    expect(kidsSensorReading(g, 1)).toBe(15);
    expect(kidsSensorReading(g, 7.5)).toBe(45);
    expect(kidsSensorReading(g, KIDS_MAT.tapeCenter)).toBe(85);
    expect(kidsSurfaceAt(1)).toBe("blanco");
    expect(kidsSurfaceAt(7.5)).toBe("gris");
    expect(kidsSurfaceAt(KIDS_MAT.tapeCenter)).toBe("negro");
  });

  it("en el borde de la cinta la mancha cubre la mitad: lectura a medio camino", () => {
    expect(kidsSensorReading(g, KIDS_MAT.tapeCenter + KIDS_MAT.tapeWidth / 2)).toBeCloseTo((15 + 85) / 2, 9);
  });

  it("es simétrica respecto al centro de la cinta y crece al acercarse", () => {
    for (let d = 0; d <= 3; d += 0.25) {
      expect(kidsSensorReading(g, KIDS_MAT.tapeCenter + d)).toBeCloseTo(kidsSensorReading(g, KIDS_MAT.tapeCenter - d), 9);
    }
    let prev = -Infinity;
    for (let x = 12; x <= KIDS_MAT.tapeCenter; x += 0.25) {
      const r = kidsSensorReading(g, x);
      expect(r).toBeGreaterThanOrEqual(prev);
      prev = r;
    }
  });

  it("siempre queda entre la superficie más clara y la más oscura", () => {
    for (let x = 0; x <= KIDS_MAT.length; x += 0.5) {
      const r = kidsSensorReading(g, x);
      expect(r).toBeGreaterThanOrEqual(Math.min(g.white, g.gray));
      expect(r).toBeLessThanOrEqual(g.black);
    }
  });

  it("los umbrales válidos son exactamente los del intervalo [max(blanco, gris), negro)", () => {
    const expected: number[] = [];
    for (let t = 0; t <= 100; t += 5) if (t >= Math.max(g.white, g.gray) && t < g.black) expected.push(t);
    expect(kidsThresholdSolutions(g)).toEqual(expected);
  });

  it("un umbral bajo confunde la mancha gris con la línea; uno alto no ve la cinta", () => {
    expect(kidsThresholdCheck(g, 20).cases.find((c) => c.surface === "gris")!.saysLine).toBe(true);
    expect(kidsThresholdCheck(g, 90).cases.find((c) => c.surface === "negro")!.saysLine).toBe(false);
  });

  it("si el gris es tan oscuro como el negro no existe umbral", () => {
    expect(kidsThresholdSolutions({ white: 15, gray: 85, black: 85 })).toEqual([]);
  });
});
