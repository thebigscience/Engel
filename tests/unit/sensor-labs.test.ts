import { describe, expect, it } from "vitest";
import { LAB_PAGES } from "@/content/lab-pages";
import { LABS } from "@/content/labs";
import { formatTime } from "@/features/labs/SensorLabs";
import { mulberry32 } from "@/simulators/random";
import {
  ADC_MAX,
  DEFAULT_REFLECTANCE as D,
  adcCounts,
  captureSurface,
  decideCalibrated,
  decideRaw,
  detectorLight,
  lineEstimateCm,
  makeSensors,
  normalize,
  readBar,
  truthUnder,
} from "@/simulators/reflectance";
import { DEFAULT_SIGNAL, acquire, measure, rcSteadyState, signalAt, type SignalParams } from "@/simulators/scope";
import { distanceFromEcho, echoMicros } from "@/simulators/ultrasonic";

const calibrate = (setup: typeof D, units: ReturnType<typeof makeSensors>) => ({
  white: captureSurface(setup, units, "piso", 11),
  black: captureSurface(setup, units, "cinta", 12),
});

describe("Reflectancia: el cableado decide el sentido de la lectura", () => {
  const unit = { sensitivity: 1 };
  it("con la resistencia a Vcc el negro lee alto; con la resistencia a GND, el blanco", () => {
    const floor = detectorLight(unit, D.floorReflectance, D.ambient);
    const tape = detectorLight(unit, D.tapeReflectance, D.ambient);
    expect(floor).toBeGreaterThan(tape);
    expect(adcCounts(tape, "negro-alto")).toBeGreaterThan(adcCounts(floor, "negro-alto"));
    expect(adcCounts(floor, "blanco-alto")).toBeGreaterThan(adcCounts(tape, "blanco-alto"));
  });

  it("la luz satura en 1 y el ADC queda entre 0 y 1023", () => {
    expect(detectorLight({ sensitivity: 1.5 }, 0.9, 0.6)).toBe(1);
    const raw = readBar({ ...D, noise: 400 }, makeSensors(5, 0.5, 1), 0, mulberry32(1));
    for (const r of raw) {
      expect(r).toBeGreaterThanOrEqual(0);
      expect(r).toBeLessThanOrEqual(ADC_MAX);
      expect(Number.isInteger(r)).toBe(true);
    }
  });

  it("los sensores son reproducibles por semilla y la variación cero los hace idénticos", () => {
    expect(makeSensors(5, 0.3, 7)).toEqual(makeSensors(5, 0.3, 7));
    expect(new Set(makeSensors(5, 0, 7).map((u) => u.sensitivity)).size).toBe(1);
  });

  it("la verdad del modelo pone la cinta bajo el sensor central cuando está centrada", () => {
    expect(truthUnder(D, 0)).toEqual(["piso", "piso", "linea", "piso", "piso"]);
    expect(truthUnder(D, 0.024)).toEqual(["linea", "piso", "piso", "piso", "piso"]);
  });
});

describe("Reflectancia: calibración contra un umbral único", () => {
  // Luz ambiente fuerte y sensores muy distintos: el negro de un sensor queda por debajo del blanco de otro.
  const hard = { ...D, ambient: 0.5, noise: 0 };
  const units = makeSensors(5, 0.5, 3); // el juego de sensores inicial del laboratorio
  const cal = calibrate(hard, units);

  it("en este caso ningún umbral único separa los cinco sensores", () => {
    const maxWhite = Math.max(...cal.white);
    const minBlack = Math.min(...cal.black);
    expect(minBlack).toBeLessThan(maxWhite);
    for (let th = 0; th <= ADC_MAX; th += 1) {
      const ok = cal.white.every((w) => decideRaw(w, th, true) === "piso") && cal.black.every((b) => decideRaw(b, th, true) === "linea");
      expect(ok).toBe(false);
    }
  });

  it("la calibración por sensor acierta en piso y en cinta", () => {
    cal.white.forEach((w, i) => expect(decideCalibrated(w, w, cal.black[i]!)).toBe("piso"));
    cal.black.forEach((b, i) => expect(decideCalibrated(b, cal.white[i]!, b)).toBe("linea"));
    for (const offset of [-0.024, -0.012, 0, 0.012, 0.024]) {
      const raw = readBar(hard, units, offset, mulberry32(3));
      const decided = raw.map((r, i) => decideCalibrated(r, cal.white[i]!, cal.black[i]!));
      expect(decided).toEqual(truthUnder(hard, offset));
    }
  });

  it("normalizar funciona igual con el cableado invertido", () => {
    const inv = { ...hard, wiring: "blanco-alto" as const };
    const c = calibrate(inv, units);
    const raw = readBar(inv, units, 0, mulberry32(3));
    expect(raw.map((r, i) => decideCalibrated(r, c.white[i]!, c.black[i]!))).toEqual(truthUnder(inv, 0));
    // El umbral único con el sentido equivocado lo invierte todo.
    const wrong = readBar({ ...D, wiring: "blanco-alto", noise: 0 }, makeSensors(5, 0, 1), 0, mulberry32(1)).map((r) => decideRaw(r, 512, true));
    expect(wrong).toEqual(["linea", "linea", "piso", "linea", "linea"]);
  });

  it("sin contraste no hay decisión", () => {
    expect(Number.isNaN(normalize(500, 500, 520))).toBe(true);
    expect(decideCalibrated(500, 500, 520)).toBe("sin-contraste");
    expect(normalize(1000, 100, 900)).toBe(1);
    expect(normalize(0, 100, 900)).toBe(0);
  });

  it("la posición estimada sigue a la real entre sensores", () => {
    const setup = { ...D, noise: 0 };
    const u = makeSensors(5, 0.2, 2);
    const c = calibrate(setup, u);
    for (const cm of [-1.5, -0.6, 0, 0.6, 1.5]) {
      const raw = readBar(setup, u, cm / 100, mulberry32(1));
      const est = lineEstimateCm(raw.map((r, i) => normalize(r, c.white[i]!, c.black[i]!)), setup);
      expect(est).not.toBeNull();
      expect(Math.abs(est! - cm)).toBeLessThan(0.35);
    }
    expect(lineEstimateCm([0, 0, 0, 0, 0], setup)).toBeNull();
  });
});

describe("Osciloscopio: fuentes de señal", () => {
  const rc: SignalParams = { ...DEFAULT_SIGNAL, kind: "rc", freqHz: 490, duty: 0.25, rOhm: 10_000, cFarad: 1e-6 };

  it("el PWM vale Valto durante D·T", () => {
    const T = 1 / DEFAULT_SIGNAL.freqHz;
    expect(signalAt(DEFAULT_SIGNAL, 0.1 * T)).toBe(5);
    expect(signalAt(DEFAULT_SIGNAL, 0.3 * T)).toBe(0);
  });

  it("el RC en régimen permanente es continuo y su promedio es D·Valto", () => {
    const { vMin, vMax } = rcSteadyState(rc);
    const T = 1 / rc.freqHz;
    expect(signalAt(rc, 0)).toBeCloseTo(vMin, 9);
    expect(signalAt(rc, rc.duty * T - 1e-12)).toBeCloseTo(vMax, 6);
    expect(signalAt(rc, T - 1e-12)).toBeCloseTo(vMin, 6);
    const n = 20000;
    let sum = 0;
    for (let i = 0; i < n; i++) sum += signalAt(rc, (i / n) * T);
    expect(sum / n).toBeCloseTo(rc.duty * rc.vHigh, 3);
  });

  it("un capacitor mayor reduce el rizado", () => {
    const small = rcSteadyState(rc);
    const big = rcSteadyState({ ...rc, cFarad: 10e-6 });
    expect(big.vMax - big.vMin).toBeLessThan(small.vMax - small.vMin);
  });

  it("el eco del HC-SR04 dura el tiempo de ida y vuelta", () => {
    const eco: SignalParams = { ...DEFAULT_SIGNAL, kind: "eco", distanceCm: 50, tempC: 20 };
    const w = echoMicros(50, 20) / 1e6;
    expect(signalAt(eco, w * 0.99)).toBe(5);
    expect(signalAt(eco, w * 1.01)).toBe(0);
  });
});

describe("Osciloscopio: disparo y mediciones", () => {
  it("con disparo, dos adquisiciones distintas dan la misma imagen", () => {
    const settings = { timePerDiv: 500e-6, trigger: { level: 2.5, edge: "subida" as const } };
    const a = acquire(DEFAULT_SIGNAL, settings, { searchFrom: 0.0137 });
    const b = acquire(DEFAULT_SIGNAL, settings, { searchFrom: 0.0411 });
    expect(a.triggered && b.triggered).toBe(true);
    expect(a.samples.map((x) => x.v)).toEqual(b.samples.map((x) => x.v));
    // El flanco queda a una división del borde izquierdo.
    const rise = a.samples.findIndex((x) => x.v > 2.5);
    expect(a.samples[rise]!.t).toBeCloseTo(500e-6, 4);
  });

  it("sin cruce del nivel no hay disparo y la imagen depende del instante", () => {
    const settings = { timePerDiv: 500e-6, trigger: { level: 6, edge: "subida" as const } };
    const a = acquire(DEFAULT_SIGNAL, settings, { searchFrom: 0.0137 });
    const b = acquire(DEFAULT_SIGNAL, settings, { searchFrom: 0.0141 });
    expect(a.triggered).toBe(false);
    expect(a.samples.map((x) => x.v)).not.toEqual(b.samples.map((x) => x.v));
  });

  it("el flanco de bajada dispara en el fin del pulso", () => {
    const c = acquire(DEFAULT_SIGNAL, { timePerDiv: 500e-6, trigger: { level: 2.5, edge: "bajada" } });
    const i = Math.round(c.samples.length / 10);
    expect(c.samples[i - 2]!.v).toBe(5);
    expect(c.samples[i + 2]!.v).toBe(0);
  });

  it("mide frecuencia, ancho y ciclo de trabajo del PWM", () => {
    const c = acquire({ ...DEFAULT_SIGNAL, freqHz: 500, duty: 0.25 }, { timePerDiv: 1e-3, trigger: { level: 2.5, edge: "subida" } }, { points: 4000 });
    const m = measure(c.samples);
    expect(m.vpp).toBeCloseTo(5, 6);
    expect(1 / m.period!).toBeCloseTo(500, -1);
    expect(m.highTime! / m.period!).toBeCloseTo(0.25, 2);
  });

  it("el ancho medido del eco devuelve la distancia", () => {
    const eco: SignalParams = { ...DEFAULT_SIGNAL, kind: "eco", distanceCm: 50, tempC: 20 };
    const c = acquire(eco, { timePerDiv: 500e-6, trigger: { level: 2.5, edge: "subida" } }, { points: 6000 });
    const m = measure(c.samples);
    expect(m.period).toBeNull();
    expect(distanceFromEcho(m.highTime! * 1e6, 20)).toBeCloseTo(50, 0);
  });

  it("el ruido no inventa flancos gracias a la histéresis", () => {
    const c = acquire({ ...DEFAULT_SIGNAL, freqHz: 500, noise: 0.3 }, { timePerDiv: 1e-3, trigger: { level: 2.5, edge: "subida" } }, { points: 4000, seed: 4 });
    expect(1 / measure(c.samples).period!).toBeCloseTo(500, -1);
  });

  it("una señal plana no tiene frecuencia", () => {
    const m = measure([
      { t: 0, v: 1 },
      { t: 1, v: 1 },
    ]);
    expect(m).toMatchObject({ vpp: 0, period: null, highTime: null });
  });

  it("formatea tiempos con la unidad adecuada", () => {
    expect(formatTime(500e-6, 0)).toBe("500 µs");
    expect(formatTime(2e-3, 0)).toBe("2 ms");
  });
});

describe("Catálogo de laboratorios", () => {
  it("reflectancia y osciloscopio están disponibles y tienen ficha", () => {
    for (const id of ["reflectancia", "osciloscopio"]) {
      expect(LABS.find((l) => l.id === id)?.status).toMatchObject({ kind: "disponible", href: `/labs/${id}` });
      expect(LAB_PAGES.some((p) => p.id === id)).toBe(true);
    }
  });
});
