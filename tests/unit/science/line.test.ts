/**
 * Referencia de los modelos de estrategia de Rescue Line (simulators/models/line.ts).
 * Geometría y cinemática calculadas a mano; para los algoritmos (calibración, detección), casos
 * cuyo resultado se deduce de los datos de entrada sin ejecutar el modelo.
 */
import { describe, expect, it } from "vitest";
import { run, txt, val } from "./ref";

describe("auto-calibration · barrido de calibración", () => {
  // Cinta de 1.9 cm y mancha de 0.4 cm: negro total a ≤ 0.55 cm del centro, blanco total a ≥ 1.35 cm.
  it("un barrido amplio hace que todos los sensores vean blanco y negro (contraste completo de 760 cuentas)", () => {
    expect(val("auto-calibration", { sweep: 6, n: 5, ambient: 10 }, "valid")).toBe(5);
    expect(val("auto-calibration", { sweep: 6, n: 5, ambient: 10 }, "worst")).toBe(760);
  });
  it("un barrido corto deja al sensor central siempre en negro y a los extremos siempre en blanco", () => {
    // ±0.5 cm: el central nunca pasa de 0.5 cm (negro) y los de ±2.4 cm nunca bajan de 1.9 cm (blanco)
    expect(val("auto-calibration", { sweep: 0.5, n: 5, ambient: 10 }, "valid")).toBe(2);
    expect(val("auto-calibration", { sweep: 0.5, n: 5, ambient: 10 }, "worst")).toBe(0);
    expect(val("auto-calibration", { sweep: 0.5, n: 5, ambient: 10 }, "all")).toBe(0);
  });
  it("mucha luz ambiente satura el ADC y recorta el contraste", () => {
    // máximo 120 + 760 + 160 = 1040 → 1023; mínimo 280 → 743 cuentas
    expect(val("auto-calibration", { sweep: 6, n: 5, ambient: 40 }, "worst")).toBe(743);
  });
});

describe("gap-crossing · cruzar un hueco", () => {
  it("deriva = L·tan(error) y tiempo necesario = L/v", () => {
    expect(val("gap-crossing", { gap: 20, head: 6, v: 25 }, "drift")).toBeCloseTo(2.102085, 5);
    expect(val("gap-crossing", { gap: 20, head: 6, v: 25 }, "need")).toBeCloseTo(800, 9);
  });
  it("buscar antes de cruzar falla; ir recto lo suficiente y con poca deriva funciona", () => {
    expect(txt("gap-crossing", { gap: 20, head: 6, straight: 500, v: 25 }, "ok")).toBe("Busca antes de tiempo");
    expect(val("gap-crossing", { gap: 20, head: 6, straight: 1000, v: 25 }, "ok")).toBe(1);
    // 20·tan 8° = 2.81 cm > 2.5 cm de alcance
    expect(txt("gap-crossing", { gap: 20, head: 8, straight: 1000, v: 25 }, "ok")).toBe("Llega desviado: no la ve");
  });
});

describe("trials · repeticiones con ruido", () => {
  it("sin ruido todas las repeticiones son idénticas", () => {
    const rate = val("trials", { runs: 4, v: 25, noise: 0 }, "rate");
    expect([0, 100]).toContain(rate);
    expect(val("trials", { runs: 4, v: 25, noise: 0 }, "spread")).toBe(0);
  });
  it("la tasa es vueltas completas entre repeticiones", () => {
    const r = run("trials", { runs: 8, v: 30, noise: 10 });
    const ok = r.outputs.find((o) => o.id === "ok")!.value;
    expect(r.outputs.find((o) => o.id === "rate")!.value).toBeCloseTo((100 * ok) / 8, 9);
    expect(r.series![0]!.points.filter((p) => p.y > 0)).toHaveLength(ok);
  });
});

describe("intersections · regla de k sensores durante N ciclos", () => {
  it("con k = 2 y 1 ciclo, la curva y el marcador verde dan falsa alarma", () => {
    // curva: «01100» (2 sensores); marcador: «10100» (2 sensores)
    expect(val("intersections", { feature: 0, k: 2, frames: 1 }, "fp")).toBe(2);
    expect(val("intersections", { feature: 0, k: 2, frames: 1 }, "miss")).toBe(0);
  });
  it("con k = 3 durante 2 ciclos no hay falsas alarmas ni intersecciones perdidas", () => {
    expect(val("intersections", { feature: 0, k: 3, frames: 2 }, "fp")).toBe(0);
    expect(val("intersections", { feature: 0, k: 3, frames: 2 }, "miss")).toBe(0);
  });
  it("exigir 3 ciclos pierde las tres intersecciones (solo duran 2)", () => {
    expect(val("intersections", { feature: 3, k: 3, frames: 3 }, "miss")).toBe(3);
    expect(val("intersections", { feature: 3, k: 3, frames: 3 }, "right")).toBe(0);
  });
});

describe("obstacle-stop · ¿frena a tiempo?", () => {
  it("margen = umbral − v/f − v²/(2a)", () => {
    // 40 cm/s: 4 cm sin ver + 1600/300 = 5.33 cm de frenado → −1.33 cm: choca
    expect(val("obstacle-stop", { v: 40, thr: 8, rate: 10, dec: 150 }, "brake")).toBeCloseTo(5.333333, 5);
    expect(val("obstacle-stop", { v: 40, thr: 8, rate: 10, dec: 150 }, "margin")).toBeCloseTo(-1.333333, 5);
    expect(val("obstacle-stop", { v: 40, thr: 8, rate: 10, dec: 150 }, "safe")).toBe(0);
    // 20 cm/s: 2 + 1.33 → margen 4.67 cm
    expect(val("obstacle-stop", { v: 20, thr: 8, rate: 10, dec: 150 }, "margin")).toBeCloseTo(4.666667, 5);
  });
});

describe("avoid-maneuver · rodeo rectangular", () => {
  it("lateral ≥ ancho/2 + 7 + 1 y paralelo ≥ largo + 16 + 1", () => {
    expect(val("avoid-maneuver", { side: 12, pass: 20, w: 10, len: 15 }, "side")).toBe(0); // 12 < 13
    expect(val("avoid-maneuver", { side: 12, pass: 20, w: 10, len: 15 }, "pass")).toBe(0); // 20 < 32
    expect(val("avoid-maneuver", { side: 13, pass: 32, w: 10, len: 15 }, "ok")).toBe(1);
    expect(val("avoid-maneuver", { side: 13, pass: 32 }, "extra")).toBe(26);
  });
});

describe("ramp-detect · rampa de 15° a 50 Hz", () => {
  it("sin vibración y sin filtro detecta al instante y sin falsas alarmas", () => {
    expect(val("ramp-detect", { thr: 4, win: 1, noise: 0 }, "delay")).toBeCloseTo(0, 9);
    expect(val("ramp-detect", { thr: 4, win: 1, noise: 0 }, "fa")).toBe(0);
  });
  it("una media de 20 muestras tarda 6 muestras en superar 4° (6·15/20 = 4.5°): 100 ms", () => {
    expect(val("ramp-detect", { thr: 4, win: 20, noise: 0 }, "delay")).toBeCloseTo(100, 6);
    expect(val("ramp-detect", { thr: 4, win: 20, noise: 0 }, "ok")).toBe(1);
  });
  it("con vibración de 3°, la media de 20 muestras reduce las falsas alarmas a una fracción", () => {
    // Sin filtro P(N(0, 3) > 4) ≈ 9 % en cada una de ~185 muestras fuera de la rampa (≈ 17).
    // Con la media σ = 3/√20 = 0.67° fuera de la rampa; justo después de los 4.3 s la ventana aún
    // contiene 3 o 4 muestras de 15° (media 2.25–3°), así que puede quedar alguna alarma aislada.
    const raw = val("ramp-detect", { thr: 4, win: 1, noise: 3 }, "fa");
    const filtered = val("ramp-detect", { thr: 4, win: 20, noise: 3 }, "fa");
    expect(raw).toBeGreaterThan(5);
    expect(filtered).toBeLessThanOrEqual(raw / 5);
  });
});
