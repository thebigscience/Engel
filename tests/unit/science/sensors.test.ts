/**
 * Referencia científica de los modelos de sensores (simulators/models/sensors.ts).
 * Esperados calculados a mano o con la solución analítica; para los modelos con ruido de semilla
 * fija se comprueba la propiedad estadística (media, deriva, error de régimen), no el sorteo.
 */
import { describe, expect, it } from "vitest";
import { run, txt, val } from "./ref";

describe("tcrt-curve · curva didáctica ajustada a la hoja del TCRT5000", () => {
  it("pasa por los tres puntos citados: máximo en 2.5 mm y 20 % en 0.2 mm y 15 mm", () => {
    // respuesta = 0.9·ρ·r(h); con ρ = 0.85: 76.5 % en el pico y 15.3 % en los extremos
    expect(val("tcrt-curve", { h: 2.5, rhoW: 0.85 }, "cw")).toBeCloseTo(76.5, 9);
    expect(val("tcrt-curve", { h: 15, rhoW: 0.85 }, "cw")).toBeCloseTo(15.3, 9);
    expect(val("tcrt-curve", { h: 0.2, rhoW: 0.85 }, "cw")).toBeCloseTo(15.3, 9);
  });
  it("contraste = 0.9·(ρ_blanco − ρ_negro)·r(h)", () => {
    expect(val("tcrt-curve", { h: 2.5, rhoW: 0.85, rhoB: 0.08 }, "contrast")).toBeCloseTo(69.3, 9);
  });
});

describe("ir-reflect · lectura analógica con el fototransistor a GND", () => {
  it("blanco lee bajo y negro lee alto a 3 mm con 5 % de ambiente", () => {
    // r(3 mm) = 0.848938; blanco: luz = 0.9·0.85·0.848938 + 0.05 = 0.699437 → round(1023·0.300563) = 307
    expect(val("ir-reflect", { rho: 0.85, h: 3, amb: 5 }, "reading")).toBe(307);
    // negro: luz = 0.9·0.08·0.848938 + 0.05 = 0.111124 → 909
    expect(val("ir-reflect", { rho: 0.08, h: 3, amb: 5 }, "reading")).toBe(909);
  });
  it("demasiada luz ambiente satura: blanco y negro se confunden", () => {
    const w = val("ir-reflect", { rho: 0.85, h: 3, amb: 40 }, "reading");
    const b = val("ir-reflect", { rho: 0.08, h: 3, amb: 40 }, "reading");
    expect(b - w).toBeLessThan(909 - 307);
    expect(w).toBe(0); // 0.649 + 0.40 > 1 → luz recortada a 100 %
  });
});

describe("spectrum · rangos de longitud de onda", () => {
  it("nombra los colores y el infrarrojo del emisor de 950 nm", () => {
    expect(txt("spectrum", { nm: 550 }, "name")).toBe("verde");
    expect(txt("spectrum", { nm: 470 }, "name")).toBe("azul");
    expect(txt("spectrum", { nm: 700 }, "name")).toBe("rojo");
    expect(txt("spectrum", { nm: 950 }, "name")).toBe("infrarrojo");
    expect(val("spectrum", { nm: 950 }, "visible")).toBe(0);
    expect(txt("spectrum", { nm: 360 }, "name")).toBe("ultravioleta");
  });
});

describe("line-threshold · umbral entre blanco y negro", () => {
  it("umbral recomendado = punto medio; un umbral fuera del rango nunca distingue", () => {
    expect(val("line-threshold", { white: 180, black: 820 }, "mid")).toBe(500);
    expect(val("line-threshold", { white: 180, black: 820, thr: 950 }, "valid")).toBe(0);
    expect(run("line-threshold", { white: 180, black: 820, thr: 950 }).status).toBe("bad");
  });
  it("decide y normaliza con el negro alto", () => {
    expect(val("line-threshold", { white: 180, black: 820, thr: 500, now: 700 }, "onLine")).toBe(1);
    expect(val("line-threshold", { white: 180, black: 820, thr: 500, now: 300 }, "onLine")).toBe(0);
    expect(val("line-threshold", { white: 180, black: 820, thr: 500, now: 500 }, "norm")).toBeCloseTo(0.5, 9); // 320/640
    expect(val("line-threshold", { white: 180, black: 820, thr: 500 }, "margin")).toBe(320);
  });
  it("con el cableado contrario (negro bajo) la comparación se invierte", () => {
    expect(val("line-threshold", { white: 820, black: 180, thr: 500, now: 300 }, "onLine")).toBe(1);
  });
});

describe("weighted-position · promedio ponderado de 5 sensores a 12 mm", () => {
  it("línea centrada: estimación 0", () => {
    // pesos [0, 0.1875, 1, 0.1875, 0] → simétricos
    expect(val("weighted-position", { n: 5, x: 0, s: 12, w: 19 }, "est")).toBeCloseTo(0, 12);
  });
  it("línea a 6 mm entre dos sensores: estimación exacta", () => {
    // pesos [0, 0, 0.9375, 0.9375, 0] → (0 + 12)/2 = 6 mm
    expect(val("weighted-position", { n: 5, x: 6, s: 12, w: 19 }, "est")).toBeCloseTo(6, 9);
    expect(val("weighted-position", { n: 5, x: 6, s: 12, w: 19 }, "err")).toBeCloseTo(0, 9);
  });
  it("fuera del arreglo la línea se pierde", () => {
    expect(txt("weighted-position", { n: 3, x: 40, s: 6, w: 10 }, "est")).toBe("línea perdida");
    expect(val("weighted-position", { n: 8, s: 10 }, "span")).toBe(70);
  });
});

describe("contact-switch · pull-up", () => {
  it("con pull-up: suelto HIGH, presionado LOW; sin pull-up flota", () => {
    expect(txt("contact-switch", { pressed: 0, pullup: 1 }, "level")).toBe("HIGH");
    expect(txt("contact-switch", { pressed: 1, pullup: 1 }, "level")).toBe("LOW");
    expect(txt("contact-switch", { pressed: 0, pullup: 0 }, "level")).toBe("flota (al azar)");
    expect(run("contact-switch", { pressed: 0, pullup: 0 }).status).toBe("warn");
  });
});

describe("light-sensor · ley del inverso del cuadrado", () => {
  it("E = I/d² y al doble de distancia, la cuarta parte", () => {
    expect(val("light-sensor", { d: 20, P: 50 }, "E")).toBeCloseTo(1250, 9); // 50/0.2²
    expect(val("light-sensor", { d: 40, P: 50 }, "E")).toBeCloseTo(312.5, 9);
  });
});

describe("color-sensor · cromaticidad", () => {
  it("normaliza por la suma y las proporciones no cambian con la luz", () => {
    expect(val("color-sensor", { R: 900, Gc: 1800, B: 800, light: 1 }, "gn")).toBeCloseTo(0.514286, 5); // 1800/3500
    expect(val("color-sensor", { R: 900, Gc: 1800, B: 800, light: 2 }, "gn")).toBeCloseTo(0.514286, 5);
    expect(val("color-sensor", { R: 900, Gc: 1800, B: 800, light: 2 }, "g")).toBe(3600);
    expect(val("color-sensor", { R: 900, Gc: 1800, B: 800 }, "green")).toBe(1);
  });
  it("las tres proporciones suman 1", () => {
    const p = { R: 1200, Gc: 700, B: 2100 };
    expect(val("color-sensor", p, "rn") + val("color-sensor", p, "gn") + val("color-sensor", p, "bn")).toBeCloseTo(1, 12);
  });
});

describe("complementary-filter · θ = α(θ + ωΔt) + (1 − α)θ_acel", () => {
  it("sin ruido, el sesgo deja un error de régimen αbΔt/(1 − α)", () => {
    // 0.98·1·0.01/0.02 = 0.49° sobre los 20° reales
    expect(val("complementary-filter", { alpha: 0.98, bias: 1, anoise: 0 }, "end")).toBeCloseTo(20.49, 3);
  });
  it("mezclar supera a cada sensor por separado", () => {
    const mix = val("complementary-filter", { alpha: 0.98, bias: 1, anoise: 4 }, "rmse");
    const accOnly = val("complementary-filter", { alpha: 0, bias: 1, anoise: 4 }, "rmse");
    const gyroOnly = val("complementary-filter", { alpha: 1, bias: 1, anoise: 4 }, "rmse");
    expect(mix).toBeLessThan(accOnly);
    expect(mix).toBeLessThan(gyroOnly);
    // Solo giroscopio: error = b·t; RMS en (4, 8] s = √((8³ − 4³)/(3·4)) = 6.11°
    expect(gyroOnly).toBeCloseTo(6.11, 1);
  });
});

describe("encoder-ticks · resolución del encoder", () => {
  it("pulsos por vuelta = CPR·i; mm por pulso = πd/(CPR·i)", () => {
    expect(val("encoder-ticks", { cpr: 12, ratio: 30, d: 42, dist: 30 }, "ppr")).toBe(360);
    expect(val("encoder-ticks", { cpr: 12, ratio: 30, d: 42, dist: 30 }, "mmpp")).toBeCloseTo(0.366519, 5); // π·42/360
    expect(val("encoder-ticks", { cpr: 12, ratio: 30, d: 42, dist: 30 }, "count")).toBe(818); // ⌊300/0.366519⌋
  });
});

describe("beam-cone · cono del ultrasonido", () => {
  it("ancho = 2d·tan(semiángulo) y alcance de la pared = sep/tan", () => {
    expect(val("beam-cone", { half: 15, d: 60, off: 10, wall: 15 }, "width")).toBeCloseTo(32.153903, 5);
    expect(val("beam-cone", { half: 15, d: 60, off: 10, wall: 15 }, "wallHit")).toBeCloseTo(55.980762, 5);
  });
  it("detecta si |desplazamiento| ≤ d·tan(semiángulo) = 16.08 cm", () => {
    expect(val("beam-cone", { half: 15, d: 60, off: 16 }, "seen")).toBe(1);
    expect(val("beam-cone", { half: 15, d: 60, off: 17 }, "seen")).toBe(0);
  });
});

describe("sound-wave · λ = c/f", () => {
  it("a 20 °C c = 343.42 m/s y λ(40 kHz) = 8.59 mm", () => {
    expect(val("sound-wave", { f: 40, T: 20 }, "c")).toBeCloseTo(343.42, 9);
    expect(val("sound-wave", { f: 40, T: 20 }, "lam")).toBeCloseTo(8.5855, 9);
    expect(val("sound-wave", { f: 40, T: 20 }, "aud")).toBe(0);
    expect(val("sound-wave", { f: 1, T: 20 }, "aud")).toBe(1);
  });
});

describe("optical-tof · tiempo de vuelo de la luz", () => {
  it("t = 2d/c y resolución = c·Δt/2", () => {
    expect(val("optical-tof", { d: 300, res: 100 }, "t")).toBeCloseTo(2001.384571, 4); // ps
    expect(val("optical-tof", { d: 300, res: 100 }, "dres")).toBeCloseTo(14.989623, 5); // mm
  });
});

describe("ultrasonic-crosstalk · eco ajeno", () => {
  it("si el eco de B llega antes que el propio, A reporta una distancia falsa", () => {
    // tA = 240/34300 s = 6.9971 ms; tB = 60/34300 s = 1.7493 ms → A reporta 30 cm
    expect(val("ultrasonic-crosstalk", { dA: 120, dB: 60, gap: 0 }, "tA")).toBeCloseTo(6.997085, 5);
    expect(val("ultrasonic-crosstalk", { dA: 120, dB: 60, gap: 0 }, "meas")).toBeCloseTo(30, 9);
    expect(val("ultrasonic-crosstalk", { dA: 120, dB: 60, gap: 0 }, "ok")).toBe(0);
  });
  it("disparar con suficiente retardo evita la interferencia", () => {
    expect(val("ultrasonic-crosstalk", { dA: 120, dB: 60, gap: 10 }, "meas")).toBe(120);
  });
});

describe("precision-accuracy · sesgo frente a dispersión", () => {
  it("la media se aleja del real por el sesgo; la desviación refleja σ", () => {
    const p = { bias: 2, sd: 0.1, n: 100 };
    expect(Math.abs(val("precision-accuracy", p, "err") - 2)).toBeLessThan(0.05); // 5 errores estándar
    expect(val("precision-accuracy", p, "std")).toBeGreaterThan(0.07);
    expect(val("precision-accuracy", p, "std")).toBeLessThan(0.13);
  });
});

describe("range-resolution · rango y resolución", () => {
  it("redondea a la resolución dentro del rango", () => {
    expect(val("range-resolution", { min: 2, max: 400, res: 1, d: 37.4 }, "r")).toBe(37);
    expect(val("range-resolution", { min: 2, max: 400, res: 1, d: 37.4 }, "q")).toBeCloseTo(-0.4, 9);
    expect(val("range-resolution", { min: 2, max: 400, res: 5, d: 37.4 }, "r")).toBe(35);
  });
  it("fuera del rango no hay lectura válida", () => {
    expect(txt("range-resolution", { min: 2, max: 400, d: 1 }, "r")).toBe("fuera de rango");
    expect(txt("range-resolution", { min: 2, max: 400, d: 420 }, "r")).toBe("fuera de rango");
  });
});

describe("accel-tilt · inclinación con acelerómetro", () => {
  it("quieto: estima la inclinación exacta con atan2", () => {
    expect(val("accel-tilt", { pitch: 20, ax: 0 }, "mx")).toBeCloseTo(3.355218, 5);
    expect(val("accel-tilt", { pitch: 20, ax: 0 }, "mz")).toBeCloseTo(9.218385, 5);
    expect(val("accel-tilt", { pitch: 20, ax: 0 }, "est")).toBeCloseTo(20, 9);
  });
  it("acelerando, se equivoca: 1 m/s² hacia adelante da 25.29°", () => {
    expect(val("accel-tilt", { pitch: 20, ax: 1 }, "est")).toBeCloseTo(25.288351, 4);
  });
});

describe("gyro-drift · integración del giroscopio", () => {
  it("sin ruido, la deriva es exactamente b·t", () => {
    expect(val("gyro-drift", { bias: 0.5, noise: 0, T: 60 }, "final")).toBeCloseTo(30, 6);
  });
  it("con ruido, la deriva sigue a b·t dentro de unas desviaciones", () => {
    // σ de la suma = 0.3·0.01·√6000 = 0.23°
    expect(Math.abs(val("gyro-drift", { bias: 0.5, noise: 0.3, T: 60 }, "final") - 30)).toBeLessThan(1.5);
  });
});

describe("magnetometer · rumbo con atan2", () => {
  it("sin perturbación recupera el rumbo", () => {
    for (const h of [0, 45, 135, 270]) expect(val("magnetometer", { heading: h, hard: 0 }, "est")).toBeCloseTo(h, 9);
  });
  it("un motor cercano (+10 µT en X) desplaza la lectura", () => {
    // atan2(17.68, 27.68) = 32.57°
    expect(val("magnetometer", { heading: 45, hard: 10 }, "est")).toBeCloseTo(32.566286, 4);
  });
});

describe("thermometer · sensor lineal y ADC de 10 bits", () => {
  it("V = V₀ + S·T, código y temperatura reconstruida", () => {
    // 0.5 + 0.37 = 0.87 V → round(0.87/5·1023) = 178 → (178/1023·5000 − 500)/10 = 36.999 °C
    expect(val("thermometer", { T: 37, mvc: 10, off: 500 }, "V")).toBeCloseTo(0.87, 12);
    expect(val("thermometer", { T: 37, mvc: 10, off: 500 }, "code")).toBe(178);
    expect(val("thermometer", { T: 37, mvc: 10, off: 500 }, "back")).toBeCloseTo(36.999022, 5);
    expect(val("thermometer", { mvc: 10 }, "q")).toBeCloseTo(0.488281, 5);
  });
});

describe("quadrature · decodificación x4", () => {
  // Tabla de transiciones del estado (A, B): adelante 00 → 10 → 11 → 01 → 00. El modelo dibuja A desplazada 1.5 hacia arriba.
  const FWD: Record<string, string> = { "00": "10", "10": "11", "11": "01", "01": "00" };
  function decode(A: { y: number }[], B: { y: number }[]): number {
    let n = 0;
    for (let i = 1; i < A.length; i++) {
      const prev = `${A[i - 1]!.y - 1.5}${B[i - 1]!.y}`;
      const now = `${A[i]!.y - 1.5}${B[i]!.y}`;
      if (now === prev) continue;
      n += FWD[prev] === now ? 1 : -1;
    }
    return n;
  }
  it("las señales cumplen la regla de cuadratura y la cuenta x4 es 4 por ciclo con signo", () => {
    for (const dir of [1, -1]) {
      const r = run("quadrature", { dir, cycles: 3 });
      const [A, B] = [r.series![0]!.points, r.series![1]!.points];
      expect(decode(A, B)).toBe(12 * dir);
      expect(r.outputs.find((o) => o.id === "count")!.value).toBe(12 * dir);
      // En cada flanco de subida de A, B vale LOW si gira adelante y HIGH si gira atrás.
      for (let i = 1; i < A.length; i++) if (A[i - 1]!.y === 1.5 && A[i]!.y === 2.5) expect(B[i]!.y).toBe(dir > 0 ? 0 : 1);
    }
  });
});
