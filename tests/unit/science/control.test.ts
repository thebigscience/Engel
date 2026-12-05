/**
 * Referencia de los modelos de matemáticas, señales y control (simulators/models/control.ts).
 * Para los lazos se usan resultados analíticos de una planta de primer orden
 * G(s) = K/(τs + 1) con τ = 0.3 s y K = 1: error de régimen con P, rechazo de una carga con PI,
 * reducción del ruido de un filtro exponencial y amplitud de un relé con retardo.
 */
import { describe, expect, it } from "vitest";
import { run, val } from "./ref";

describe("proportional · corrección = k·e", () => {
  it("es lineal: doble error, doble corrección", () => {
    expect(val("proportional", { k: 2, e: 6 }, "c")).toBeCloseTo(12, 12);
    expect(val("proportional", { k: 2, e: 12 }, "c")).toBeCloseTo(24, 12);
    expect(val("proportional", { k: 2, e: -6 }, "c")).toBeCloseTo(-12, 12);
  });
});

describe("math-function · lineal, cuadrática e inversa", () => {
  it("evalúa cada familia", () => {
    expect(val("math-function", { kind: 0, a: 2, b: 1, x: 3 }, "y")).toBeCloseTo(7, 12);
    expect(val("math-function", { kind: 1, a: 2, x: 3 }, "y")).toBeCloseTo(18, 12);
    expect(val("math-function", { kind: 2, a: 2, x: 3 }, "y")).toBeCloseTo(0.666667, 5);
  });
});

describe("trig · componentes de un vector", () => {
  it("x = d·cos θ, y = d·sen θ", () => {
    expect(val("trig", { d: 50, th: 30 }, "x")).toBeCloseTo(43.30127, 5);
    expect(val("trig", { d: 50, th: 30 }, "y")).toBeCloseTo(25, 9);
    expect(val("trig", { d: 50, th: 30 }, "tan")).toBeCloseTo(0.57735, 5);
  });
  it("Pitágoras: x² + y² = d²", () => {
    const x = val("trig", { d: 37, th: 53 }, "x");
    const y = val("trig", { d: 37, th: 53 }, "y");
    expect(x * x + y * y).toBeCloseTo(37 * 37, 9);
  });
});

describe("vectors · suma de desplazamientos", () => {
  it("40 cm a 0° + 30 cm a 90° = 50 cm a 36.87°", () => {
    expect(val("vectors", { a: 40, tha: 0, b: 30, thb: 90 }, "mag")).toBeCloseTo(50, 9);
    expect(val("vectors", { a: 40, tha: 0, b: 30, thb: 90 }, "ang")).toBeCloseTo(36.869898, 5);
  });
  it("vectores opuestos se anulan", () => {
    expect(val("vectors", { a: 30, tha: 0, b: 30, thb: 180 }, "mag")).toBeCloseTo(0, 9);
  });
});

describe("statistics · media frente a mediana con lecturas falsas", () => {
  it("sin ruido ni picos, media = mediana = 512 y σ = 0", () => {
    expect(val("statistics", { n: 40, sd: 0, spikes: 0 }, "mean")).toBeCloseTo(512, 9);
    expect(val("statistics", { n: 40, sd: 0, spikes: 0 }, "median")).toBeCloseTo(512, 9);
    expect(val("statistics", { n: 40, sd: 0, spikes: 0 }, "sd")).toBeCloseTo(0, 9);
  });
  it("con 20 % de picos en 1023 la media sube ≈ 0.2·(1023 − 512) ≈ 102 y la mediana casi no se mueve", () => {
    const p = { n: 200, sd: 10, spikes: 20 };
    expect(val("statistics", p, "mean")).toBeGreaterThan(575);
    expect(val("statistics", p, "mean")).toBeLessThan(655);
    expect(Math.abs(val("statistics", p, "median") - 512)).toBeLessThan(10);
  });
});

describe("sampling · teorema de Nyquist", () => {
  it("fs > 2f conserva la frecuencia; si no, aparece |f − k·fs|", () => {
    expect(val("sampling", { fs: 50, f: 4 }, "ok")).toBe(1);
    expect(val("sampling", { fs: 50, f: 4 }, "alias")).toBe(4);
    expect(val("sampling", { fs: 50 }, "nyq")).toBe(25);
    expect(val("sampling", { fs: 6, f: 4 }, "alias")).toBe(2); // |4 − 6|
    expect(val("sampling", { fs: 5, f: 4 }, "alias")).toBe(1); // |4 − 5|
    expect(val("sampling", { fs: 6, f: 4 }, "ok")).toBe(0);
  });
});

describe("low-pass · filtro exponencial y = αx + (1 − α)y", () => {
  it("sin ruido, cruzar 500 tras el escalón 300 → 700 tarda ⌈ln 0.5/ln(1 − α)⌉ − 1 muestras", () => {
    // α = 0.1: 700 − 400·0.9^(j+1) ≥ 500 → j + 1 ≥ 6.58 → j = 6
    expect(val("low-pass", { a: 0.1, sd: 0 }, "delay")).toBe(6);
    expect(val("low-pass", { a: 1, sd: 0 }, "delay")).toBe(0);
  });
  it("reduce el ruido blanco por √(α/(2 − α))", () => {
    // α = 0.1: 40·√(0.1/1.9) = 9.18; α = 1: sin filtro ≈ 40
    const raw = val("low-pass", { a: 1, sd: 40 }, "resid");
    const filt = val("low-pass", { a: 0.1, sd: 40 }, "resid");
    expect(raw).toBeGreaterThan(30);
    expect(raw).toBeLessThan(50);
    expect(filt / raw).toBeGreaterThan(0.229 * 0.6);
    expect(filt / raw).toBeLessThan(0.229 * 1.5);
  });
});

describe("normalization · dos sensores distintos, misma escala", () => {
  it("n = (x − mín)/(máx − mín)", () => {
    const p = { minA: 100, maxA: 900, minB: 300, maxB: 600, frac: 0.5 };
    expect(val("normalization", p, "a")).toBe(500);
    expect(val("normalization", p, "b")).toBe(450);
    expect(val("normalization", p, "na")).toBeCloseTo(0.5, 12);
    expect(val("normalization", p, "nb")).toBeCloseTo(0.5, 12);
  });
});

describe("setpoint-error · control P: error de régimen = sp/(1 + Kp·K)", () => {
  it("Kp = 2: queda 40/3 = 13.33 rad/s de error", () => {
    expect(val("setpoint-error", { sp: 40, kp: 2 }, "e0")).toBe(40);
    expect(val("setpoint-error", { sp: 40, kp: 2 }, "eEnd")).toBeCloseTo(13.333333, 2);
  });
  it("Kp = 10: 40/11 = 3.64 rad/s; más ganancia, menos error, pero nunca cero", () => {
    expect(val("setpoint-error", { sp: 40, kp: 10 }, "eEnd")).toBeCloseTo(3.636364, 2);
  });
});

describe("pid-lab · P frente a PI con carga a la mitad", () => {
  const base = { kd: 0, delay: 0, uMax: 400, dist: 15 };
  it("solo P: error 20 rad/s antes de la carga y (40 + 15)/2 = 27.5 después", () => {
    // y_ss = (Kp·sp − carga)/(1 + Kp) = (40 − 15)/2 = 12.5 → e = 27.5
    expect(val("pid-lab", { ...base, kp: 1, ki: 0 }, "sse")).toBeCloseTo(20, 2);
    expect(val("pid-lab", { ...base, kp: 1, ki: 0 }, "endErr")).toBeCloseTo(27.5, 2);
  });
  it("con integral el error de régimen se anula, también con la carga", () => {
    // Polos de 0.3s² + 2s + 10: −3.33 ± 4.71j; en 2 s la transitoria cae a e^(−6.7) ≈ 0.1 %
    expect(Math.abs(val("pid-lab", { ...base, kp: 1, ki: 10 }, "sse"))).toBeLessThan(0.1);
    expect(Math.abs(val("pid-lab", { ...base, kp: 1, ki: 10 }, "endErr"))).toBeLessThan(0.1);
  });
});

describe("on-off · relé con retardo", () => {
  it("la oscilación ≈ retardo·(|ẏ subiendo| + |ẏ bajando|) = 0.03–0.04 s·(60 + 140)/0.3 ≈ 20–27 rad/s", () => {
    const amp = val("on-off", { h: 0, delay: 30 }, "amp");
    expect(amp).toBeGreaterThan(18);
    expect(amp).toBeLessThan(30);
  });
  it("más retardo, más oscilación; la histéresis reduce las conmutaciones", () => {
    expect(val("on-off", { h: 0, delay: 80 }, "amp")).toBeGreaterThan(val("on-off", { h: 0, delay: 30 }, "amp"));
    expect(val("on-off", { h: 5, delay: 0 }, "sw")).toBeLessThan(val("on-off", { h: 0, delay: 0 }, "sw"));
  });
});

describe("derivative-lab · efecto de la derivada", () => {
  it("Kd reduce el sobrepaso del lazo con retardo", () => {
    expect(val("derivative-lab", { kd: 0.1, noise: 0 }, "over")).toBeLessThan(val("derivative-lab", { kd: 0, noise: 0 }, "over"));
  });
  it("con ruido de medición, la derivada agita al motor", () => {
    expect(val("derivative-lab", { kd: 0.3, noise: 1 }, "urms")).toBeGreaterThan(val("derivative-lab", { kd: 0, noise: 1 }, "urms"));
  });
});

describe("saturation-lab · enrollamiento de la integral", () => {
  it("con el actuador limitado la integral se acumula y el sobrepaso crece", () => {
    const limited = val("saturation-lab", { uMax: 50, ki: 15 }, "overshoot");
    const free = val("saturation-lab", { uMax: 200, ki: 15 }, "overshoot");
    expect(limited).toBeGreaterThan(free);
    expect(val("saturation-lab", { uMax: 50, ki: 15 }, "sat")).toBeGreaterThan(0);
  });
  it("alcanzar 40 rad/s exige u = 40 %: con un límite menor es imposible", () => {
    expect(val("saturation-lab", { uMax: 40 }, "reach")).toBe(1);
    expect(run("saturation-lab", { uMax: 30, ki: 15 }).outputs.find((o) => o.id === "reach")!.value).toBe(0);
  });
});

describe("lateral-error · seguir una recta con dirección proporcional", () => {
  it("sin corrección el error no cambia", () => {
    expect(val("lateral-error", { kp: 0, e0: 2 }, "final")).toBeCloseTo(2, 12);
  });
  it("con Kp el robot vuelve a la línea", () => {
    expect(Math.abs(val("lateral-error", { kp: 5, v: 30, e0: 2, lag: 4 }, "final"))).toBeLessThan(0.2);
  });
});

describe("latency · distancia a ciegas", () => {
  it("v·latencia y peor caso con un fotograma más", () => {
    expect(val("latency", { lat: 50, v: 30, fps: 30 }, "blind")).toBeCloseTo(1.5, 12);
    expect(val("latency", { lat: 50, v: 30, fps: 30 }, "frame")).toBeCloseTo(33.333333, 5);
    expect(val("latency", { lat: 50, v: 30, fps: 30 }, "worst")).toBeCloseTo(2.5, 9);
  });
});
