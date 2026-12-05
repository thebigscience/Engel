import { describe, expect, it } from "vitest";
import { clampParam, defaults, type Model } from "@/simulators/models";
import { ALL_MODELS, getModel } from "@/lib/lessons/model-registry";
import { findSolution, goalMet, readModelLab } from "@/lib/lessons/model-goals";

const out = (m: Model, p: Record<string, number>, id: string) => {
  const o = m.compute({ ...defaults(m), ...p }).outputs.find((x) => x.id === id);
  if (!o) throw new Error(`${m.id} sin resultado ${id}`);
  return o;
};
const val = (id: string, p: Record<string, number>, o: string) => out(getModel(id)!, p, o).value;

describe("registro de modelos", () => {
  it("ids únicos y metadatos completos", () => {
    expect(new Set(ALL_MODELS.map((m) => m.id)).size).toBe(ALL_MODELS.length);
    for (const m of ALL_MODELS) {
      expect(m.formula.length, m.id).toBeGreaterThan(0);
      expect(m.assumptions.length, m.id).toBeGreaterThan(20);
      const ids = m.params.map((p) => p.id);
      expect(new Set(ids).size, m.id).toBe(ids.length);
      for (const p of m.params) {
        expect(clampParam(p, p.value), `${m.id}.${p.id} valor inicial alineado`).toBeCloseTo(p.value, 9);
        if (!p.choices) expect(p.min < p.max && p.step > 0, `${m.id}.${p.id}`).toBe(true);
      }
    }
  });

  it("todo modelo da resultados finitos en sus extremos y valores iniciales", () => {
    for (const m of ALL_MODELS) {
      const variants: Record<string, number>[] = [defaults(m)];
      const lo: Record<string, number> = {};
      const hi: Record<string, number> = {};
      for (const p of m.params) {
        lo[p.id] = p.choices ? p.choices[0]!.value : p.min;
        hi[p.id] = p.choices ? p.choices[p.choices.length - 1]!.value : p.max;
      }
      variants.push(lo, hi);
      for (const v of variants) {
        const r = m.compute(v);
        expect(r.outputs.length, m.id).toBeGreaterThan(0);
        for (const o of r.outputs) expect(Number.isFinite(o.value) || o.text !== undefined, `${m.id}.${o.id} con ${JSON.stringify(v)}`).toBe(true);
        for (const s of r.series ?? []) for (const pt of s.points) expect(Number.isFinite(pt.x) && Number.isFinite(pt.y), `${m.id} serie ${s.id}`).toBe(true);
      }
    }
  });
});

describe("física y matemáticas de referencia", () => {
  it("ley de Ohm: I = V/R", () => {
    expect(val("ohm-law", { V: 5, R: 250 }, "I")).toBeCloseTo(20, 6);
    expect(val("ohm-law", { V: 5, R: 250 }, "P")).toBeCloseTo(0.1, 6);
  });
  it("rueda: avance por vuelta = π·d", () => {
    expect(val("wheel-speed", { d: 6.5, rpm: 60 }, "perTurn")).toBeCloseTo(Math.PI * 6.5, 6);
    expect(val("wheel-speed", { d: 6.5, rpm: 60 }, "v")).toBeCloseTo(Math.PI * 6.5, 6);
  });
  it("engranes: relación z2/z1 reduce velocidad y multiplica torque", () => {
    expect(val("gear-pair", { z1: 12, z2: 36, rpm: 300 }, "rpmOut")).toBeCloseTo(100, 6);
    expect(val("gear-pair", { z1: 12, z2: 36, tau: 5 }, "tauOut")).toBeCloseTo(15, 6);
  });
  it("ultrasonido: 2·d/c", () => {
    const c = 331.3 + 0.606 * 20;
    expect(val("ultrasonic-echo", { d: 100, T: 20 }, "t")).toBeCloseTo(((2 * 1) / c) * 1e6, 3);
  });
  it("LED: corriente con caída directa de 2 V", () => {
    expect(val("led-brightness", { V: 5, R: 150 }, "I")).toBeCloseTo(20, 6);
  });
  it("ADC de 10 bits a 5 V: 1023 niveles útiles", () => {
    expect(val("adc-quantize", { bits: 10, Vref: 5, Vin: 2.5 }, "code")).toBe(512);
    expect(val("adc-quantize", { bits: 10, Vref: 5, Vin: 2.5 }, "lsb")).toBeCloseTo(4.8828, 3);
  });
  it("PWM: promedio = ciclo de trabajo × VH", () => {
    expect(val("pwm-signal", { duty: 50, VH: 5 }, "avg")).toBeCloseTo(2.5, 9);
  });
  it("RC: τ = R·C", () => {
    expect(val("capacitor-rc", { R: 10, C: 100 }, "tau")).toBeCloseTo(1, 9);
  });
  it("Kirchhoff: corrientes y voltajes cierran", () => {
    expect(Math.abs(val("kirchhoff", {}, "kcl"))).toBeLessThan(1e-9);
    expect(Math.abs(val("kirchhoff", {}, "kvl"))).toBeLessThan(1e-9);
  });
  it("cinemática inversa → directa vuelve al objetivo", () => {
    const ik = getModel("arm-ik")!;
    const fk = getModel("arm-fk")!;
    for (const [tx, ty, elbow] of [
      [15, 8, 1],
      [10, 12, -1],
      [-5, 15, 1],
    ] as const) {
      const q1 = out(ik, { tx, ty, elbow }, "q1").value;
      const q2 = out(ik, { tx, ty, elbow }, "q2").value;
      const r = fk.compute({ l1: 12, l2: 10, q1, q2 });
      expect(r.outputs.find((o) => o.id === "x")!.value).toBeCloseTo(tx, 1);
      expect(r.outputs.find((o) => o.id === "y")!.value).toBeCloseTo(ty, 1);
    }
  });
  it("rotación conserva la distancia al origen", () => {
    for (const th of [-135, 30, 90, 175]) expect(val("rotation", { px: 30, py: 20, th }, "r1")).toBeCloseTo(val("rotation", { px: 30, py: 20, th }, "r0"), 9);
  });
  it("Bayes: dos lecturas coincidentes aumentan la confianza", () => {
    expect(val("sensor-probability", { k: 2 }, "post")).toBeGreaterThan(val("sensor-probability", { k: 1 }, "post"));
  });
  it("Kalman reduce el error frente a la medición cruda", () => {
    expect(val("kalman-1d", {}, "ek")).toBeLessThan(val("kalman-1d", {}, "ez"));
  });
  it("acción integral elimina el error estacionario", () => {
    expect(Math.abs(val("integral-lab", { ki: 0 }, "sse"))).toBeGreaterThan(5);
    expect(Math.abs(val("integral-lab", { ki: 10 }, "sse"))).toBeLessThan(1);
  });
  it("media móvil reduce el ruido residual", () => {
    expect(val("moving-average", { N: 10 }, "resid")).toBeLessThan(val("moving-average", { N: 1 }, "resid"));
  });
  it("Q-learning aprende a llegar a la meta con práctica", () => {
    expect(val("q-learning", { episodes: 0 }, "goal")).toBe(0);
    expect(val("q-learning", { episodes: 200 }, "goal")).toBe(1);
  });
  it("kNN separa clases bien separadas mejor que clases mezcladas", () => {
    expect(val("knn", { sep: 0.5, k: 5, train: 60 }, "acc")).toBeGreaterThan(val("knn", { sep: 0, k: 5, train: 60 }, "acc"));
  });
  it("buzzer: 440 Hz es La4", () => {
    expect(out(getModel("buzzer")!, { f: 440 }, "note").text).toBe("La4");
    expect(out(getModel("buzzer")!, { f: 262 }, "note").text).toBe("Do4");
  });
  it("paso a paso: 200 pasos → 1.8° por paso", () => {
    expect(val("stepper", { spr: 200, micro: 1 }, "per")).toBeCloseTo(1.8, 9);
    expect(val("stepper", { spr: 200, micro: 1, angle: 90 }, "pulses")).toBe(50);
  });
  it("UART 8N1: 10 bits por carácter", () => {
    expect(val("uart-frame", { parity: 0 }, "bits")).toBe(10);
    expect(val("uart-frame", { parity: 1 }, "bits")).toBe(11);
  });
  it("I²C: el primer byte es dirección<<1 | R/W", () => {
    expect(out(getModel("i2c-frame")!, { addr: 0x29, rw: 0 }, "first").text).toContain("0x52");
  });
});

describe("estabilidad del lazo con retardo", () => {
  const stable = (kp: number, delay: number) => getModel("stability-lab")!.compute({ kp, delay }).outputs.find((o) => o.id === "stable")!.value;
  it("sin retardo, un lazo P de primer orden es estable con cualquier ganancia del rango", () => {
    for (const kp of [0.5, 5, 20]) expect(stable(kp, 0)).toBe(1);
  });
  it("con 50 ms de retardo existe una ganancia crítica (entre 8 y 10 para τ = 0.3 s)", () => {
    expect(stable(8, 50)).toBe(1);
    expect(stable(10, 50)).toBe(0);
  });
  it("una oscilación que ya llegó al tope numérico sigue contando como inestable", () => {
    expect(stable(20, 50)).toBe(0);
  });
});

describe("configuración y objetivos de model-lab", () => {
  it("lee configuración válida y rechaza errores", () => {
    expect(readModelLab({ model: "ohm-law" }).ok).toBe(true);
    expect(readModelLab({ model: "no-existe" }).ok).toBe(false);
    expect(readModelLab({ model: "ohm-law", params: { Q: 1 } }).ok).toBe(false);
    expect(readModelLab({ model: "ohm-law", params: { V: 99 } }).ok).toBe(false);
    expect(readModelLab({ model: "ohm-law", show: ["Z"] }).ok).toBe(false);
    expect(readModelLab({ model: "ohm-law", goal: [["Z", 1, 2]] }).ok).toBe(false);
    expect(readModelLab({ model: "ohm-law", goal: [["I", null, null]] }).ok).toBe(false);
  });
  it("encuentra una solución alcanzable y detecta imposibles", () => {
    const ok = readModelLab({ model: "ohm-law", params: { V: 5 }, show: ["R"], goal: [["I", 19, 21]] });
    if (!ok.ok) throw new Error(ok.error);
    const sol = findSolution(ok.config);
    expect(sol).not.toBeNull();
    expect(goalMet(ok.config.model.compute(sol!), ok.config.goal)).toBe(true);
    const bad = readModelLab({ model: "ohm-law", params: { V: 5 }, show: ["R"], goal: [["I", 900, null]] });
    if (!bad.ok) throw new Error(bad.error);
    expect(findSolution(bad.config)).toBeNull();
  });
});

describe("algoritmos sobre cuadrícula", () => {
  const cost = (algo: number) => val("grid-search", { map: 1, algo, step: 80 }, "cost");
  it("Dijkstra y A* encuentran el costo mínimo; BFS no considera el costo del terreno", () => {
    expect(cost(2)).toBe(10);
    expect(cost(3)).toBe(10);
    expect(cost(0)).toBeGreaterThan(10);
  });
  it("A* expande menos celdas que Dijkstra con la misma ruta óptima", () => {
    expect(val("grid-search", { map: 1, algo: 3, step: 80 }, "expanded")).toBeLessThan(val("grid-search", { map: 1, algo: 2, step: 80 }, "expanded"));
  });
  it("replanificar cuando aparece un obstáculo permite llegar a la meta", () => {
    expect(val("replan", { aware: 1, step: 30 }, "goal")).toBe(1);
  });
  it("la exploración por fronteras usa menos movimientos que DFS", () => {
    expect(val("exploration", { map: 0, strategy: 1, step: 200 }, "total")).toBeLessThan(val("exploration", { map: 0, strategy: 0, step: 200 }, "total"));
  });
});

describe("visión por computadora con operaciones reales", () => {
  it("con sombra, el umbral adaptativo se equivoca en menos píxeles que Otsu", () => {
    expect(val("img-threshold", { scene: 1, method: 2 }, "wrong")).toBeLessThan(val("img-threshold", { scene: 1, method: 1 }, "wrong"));
  });
  it("la apertura morfológica elimina las motas sueltas", () => {
    expect(val("img-morphology", { op: 0 }, "blobs")).toBeGreaterThan(10);
    expect(val("img-morphology", { op: 2 }, "blobs")).toBeLessThan(val("img-morphology", { op: 0 }, "blobs"));
  });
  it("la plantilla reconoce la letra sin rotar y pierde correlación al girarla", () => {
    expect(val("img-template", { letter: 0, rot: 0 }, "sH")).toBeGreaterThan(0.9);
    expect(val("img-template", { letter: 0, rot: 90 }, "sH")).toBeLessThan(0.9);
  });
  it("el marcador girado se lee solo al probar las cuatro rotaciones", () => {
    expect(val("img-marker", { check: 0 }, "ok")).toBe(0);
    expect(val("img-marker", { check: 1 }, "ok")).toBe(1);
  });
  it("corregir con el coeficiente de distorsión verdadero endereza las líneas", () => {
    expect(val("img-distortion", { k1: -0.24 }, "bend")).toBeLessThan(0.5);
    expect(val("img-distortion", { k1: 0 }, "bend")).toBeGreaterThan(1.5);
  });
  it("la tubería completa (suavizado, umbral adaptativo, apertura, ROI) reduce el error de la línea", () => {
    expect(Math.abs(val("img-pipeline", { blur: 1, thr: 2, open: 1, roi: 1 }, "err"))).toBeLessThan(Math.abs(val("img-pipeline", {}, "err")));
  });
});

describe("trazas de programas", () => {
  it("el ciclo termina con N parpadeos", () => {
    const m = getModel("prog-loops")!;
    const r = m.compute({ ...defaults(m), N: 3, step: 120 });
    expect(r.outputs.find((o) => o.id === "done")!.value).toBe(1);
    expect(String(r.draw?.vars)).toContain("parpadeos=3");
  });
  it("cada traza declara que no es un compilador", () => {
    for (const m of ALL_MODELS.filter((x) => x.visual === "code" && x.id.startsWith("prog-"))) expect(m.assumptions.toLowerCase(), m.id).toContain("compilador");
  });
});

describe("seguidor de línea", () => {
  it("lazo cerrado corrige la diferencia entre motores; lazo abierto no", () => {
    expect(val("open-closed", { mode: 1 }, "dev")).toBeLessThan(2);
    expect(val("open-closed", { mode: 0 }, "dev")).toBeGreaterThan(20);
  });
  it("con reglas sensatas el robot completa la pista", () => {
    const p = { n: 2, track: 0, v: 20, rNone: 0, rLeft: 1, rRight: 2, rBoth: 0 };
    expect(val("rule-follower", p, "progress")).toBeGreaterThan(95);
  });
  it("sin reducir velocidad en curvas el robot derrapa a alta velocidad", () => {
    expect(out(getModel("adaptive-speed")!, { vmax: 100, k: 0 }, "outcome").text).toBe("derrapó");
    expect(out(getModel("adaptive-speed")!, { vmax: 100, k: 40 }, "outcome").text).toBe("vuelta completa");
  });
});
