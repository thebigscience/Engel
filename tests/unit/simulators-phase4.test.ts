import { describe, expect, it } from "vitest";
import { bodyVelocity, integrate, turningRadius } from "@/simulators/diff-drive";
import { computeDivider } from "@/simulators/divider";
import { stageRatio, tractionForce, transmit, wheelSpeed } from "@/simulators/gears";
import { coverage, DEFAULT_CONTROLLER, DEFAULT_ROBOT, lineError, runLineSim, sensorOffsets } from "@/simulators/line-follower";
import { dutyFromAnalogWrite, pwmAt, pwmAverage, pwmRms } from "@/simulators/pwm";
import { gaussian, mulberry32 } from "@/simulators/random";
import { nearestOnTrack, ovalTrack, TRACKS } from "@/simulators/track";
import { distanceFromEcho, echoMicros, median, simulateReadings, speedOfSound } from "@/simulators/ultrasonic";

describe("divisor de voltaje", () => {
  it("sin carga: 9 V con 10 kΩ/10 kΩ da 4.5 V", () => {
    const r = computeDivider({ vin: 9, r1: 10_000, r2: 10_000 });
    expect("error" in r).toBe(false);
    if ("error" in r) return;
    expect(r.vout).toBeCloseTo(4.5, 10);
    expect(r.current).toBeCloseTo(9 / 20_000, 12);
  });
  it("una carga de 10 kΩ baja Vout a 3 V (R2∥RL = 5 kΩ)", () => {
    const r = computeDivider({ vin: 9, r1: 10_000, r2: 10_000, rl: 10_000 });
    if ("error" in r) throw new Error(r.error);
    expect(r.vout).toBeCloseTo(3, 10);
    expect(r.loadingError).toBeCloseTo(1 / 3, 10);
    expect(r.loadCurrent).toBeCloseTo(3 / 10_000, 12);
  });
  it("rechaza resistencias no positivas", () => {
    expect(computeDivider({ vin: 5, r1: 0, r2: 10 })).toHaveProperty("error");
  });
});

describe("PWM", () => {
  const base = { frequencyHz: 490, vHigh: 5 };
  it("promedio en 0, 50 y 100 %", () => {
    expect(pwmAverage({ ...base, duty: 0 })).toBe(0);
    expect(pwmAverage({ ...base, duty: 0.5 })).toBe(2.5);
    expect(pwmAverage({ ...base, duty: 1 })).toBe(5);
    expect(pwmRms({ ...base, duty: 0.25 })).toBeCloseTo(2.5, 12);
  });
  it("analogWrite de 8 bits: 255 → 100 %, 128 → 50.2 %", () => {
    expect(dutyFromAnalogWrite(255)).toBe(1);
    expect(dutyFromAnalogWrite(128)).toBeCloseTo(128 / 255, 12);
    expect(dutyFromAnalogWrite(300)).toBe(1);
  });
  it("la señal está en alto durante D·T", () => {
    const T = 1 / 490;
    expect(pwmAt({ ...base, duty: 0.3 }, 0.29 * T)).toBe(5);
    expect(pwmAt({ ...base, duty: 0.3 }, 0.31 * T)).toBe(0);
  });
});

describe("ultrasonido", () => {
  it("c(20 °C) ≈ 343.4 m/s y d = c·t/2 es reversible", () => {
    expect(speedOfSound(20)).toBeCloseTo(343.42, 2);
    const us = echoMicros(50);
    expect(us).toBeCloseTo((1 / 343.42) * 1e6, 0);
    expect(distanceFromEcho(us)).toBeCloseTo(50, 9);
  });
  it("suponer 20 °C cuando hace 35 °C produce error sistemático", () => {
    const [r] = simulateReadings(100, { tempC: 35, assumedTempC: 20 });
    expect(r!.measuredCm!).toBeLessThan(100);
    expect(r!.measuredCm!).toBeCloseTo((100 * speedOfSound(20)) / speedOfSound(35), 6);
  });
  it("fuera de rango no hay medición; la mediana filtra ruido", () => {
    expect(simulateReadings(1)[0]!.measuredCm).toBeNull();
    const rs = simulateReadings(80, { noiseUs: 60, samples: 9, seed: 3 }).map((r) => r.measuredCm!);
    expect(Math.abs(median(rs) - 80)).toBeLessThan(2);
  });
});

describe("engranajes y tracción", () => {
  it("12:36 → 3:1; 200 rpm → 66.67 rpm; el par se triplica", () => {
    expect(stageRatio({ driver: 12, driven: 36 })).toBe(3);
    const r = transmit([{ driver: 12, driven: 36 }], 200, 0.1);
    expect(r.outputRpm).toBeCloseTo(66.667, 3);
    expect(r.outputTorqueNm).toBeCloseTo(0.3, 12);
    expect(r.outputPowerW).toBeCloseTo(r.inputPowerW, 12);
    expect(r.direction).toBe(-1);
  });
  it("trenes compuestos multiplican; la eficiencia reduce la potencia", () => {
    const r = transmit([{ driver: 10, driven: 30 }, { driver: 10, driven: 20 }], 600, 0.05, 0.9);
    expect(r.ratio).toBe(6);
    expect(r.direction).toBe(1);
    expect(r.outputPowerW / r.inputPowerW).toBeCloseTo(0.81, 12);
  });
  it("dientes no enteros se rechazan", () => {
    expect(() => stageRatio({ driver: 12.5, driven: 30 })).toThrow();
  });
  it("v = ω·r y la rueda patina si τ/r > μN", () => {
    expect(wheelSpeed(60, 0.065)).toBeCloseTo(Math.PI * 0.065, 12);
    expect(tractionForce(0.5, 0.05, 0.8, 10)).toEqual({ force: 8, slips: true });
    expect(tractionForce(0.1, 0.05, 0.8, 10).slips).toBe(false);
  });
});

describe("cinemática diferencial", () => {
  it("v y ω; radio de giro", () => {
    const { v, omega } = bodyVelocity(0.2, 0.4, 0.1);
    expect(v).toBeCloseTo(0.3, 12);
    expect(omega).toBeCloseTo(2, 12);
    expect(turningRadius(0.2, 0.4, 0.1)).toBeCloseTo(0.15, 12);
    expect(turningRadius(0.3, 0.3, 0.1)).toBe(Infinity);
  });
  it("recta, giro en el sitio y círculo completo vuelven a la pose esperada", () => {
    const straight = integrate({ x: 0, y: 0, theta: 0 }, 0.5, 0.5, 0.1, 2);
    expect(straight.x).toBeCloseTo(1, 12);
    const spin = integrate({ x: 0, y: 0, theta: 0 }, -0.1, 0.1, 0.2, Math.PI / 2);
    expect(spin.x).toBeCloseTo(0, 12);
    expect(spin.theta).toBeCloseTo(Math.PI / 2, 12);
    let pose = { x: 0, y: 0, theta: 0 };
    const b = 0.1;
    const omega = 0.2 / b;
    const period = (2 * Math.PI) / omega;
    for (let i = 0; i < 1000; i++) pose = integrate(pose, 0.2, 0.4, b, period / 1000);
    expect(pose.x).toBeCloseTo(0, 9);
    expect(pose.y).toBeCloseTo(0, 9);
  });
});

describe("pista y sensores", () => {
  it("el óvalo mide 2·recta + 2π·r", () => {
    const t = ovalTrack(1.2, 0.4);
    expect(t.length).toBeCloseTo(2.4 + 2 * Math.PI * 0.4, 2);
  });
  it("distancia con signo: + a la izquierda de la pista", () => {
    const t = ovalTrack();
    expect(nearestOnTrack(t, { x: 0.5, y: 0.03 }, 50).signed).toBeCloseTo(0.03, 6);
    expect(nearestOnTrack(t, { x: 0.5, y: -0.03 }, 50).signed).toBeCloseTo(-0.03, 6);
  });
  it("cobertura de la mancha y error ponderado", () => {
    expect(coverage(0, 0.02, 0.004)).toBe(1);
    expect(coverage(0.01, 0.02, 0.004)).toBeCloseTo(0.5, 12);
    expect(coverage(0.02, 0.02, 0.004)).toBe(0);
    const offs = sensorOffsets(5, 0.01);
    expect(offs).toEqual([0.02, 0.01, 0, -0.01, -0.02]);
    expect(lineError([0, 0, 1, 0, 0], offs)).toBe(0);
    expect(lineError([1, 1, 0, 0, 0], offs)).toBeCloseTo(1.5, 12);
    expect(lineError([0, 0, 0.1, 0, 0], offs)).toBeNull();
  });
  it("ruido reproducible con semilla", () => {
    const a = mulberry32(9);
    const b = mulberry32(9);
    expect(gaussian(a, 1)).toBe(gaussian(b, 1));
  });
});

describe("seguidor de línea", () => {
  it("PD por defecto completa las tres pistas", () => {
    for (const make of Object.values(TRACKS)) expect(runLineSim(make()).outcome).toBe("completado");
  });
  it("sin control (Kp = 0) se sale de la pista", () => {
    expect(runLineSim(ovalTrack(), { ...DEFAULT_CONTROLLER, kind: "P", kp: 0, kd: 0 }).outcome).toBe("fuera-de-pista");
  });
  it("ganancia baja falla en curvas cerradas a 0.6 m/s; ganancia adecuada no", () => {
    const robot = { ...DEFAULT_ROBOT, baseSpeed: 0.6 };
    const tight = TRACKS["curvas-cerradas"]();
    expect(runLineSim(tight, { ...DEFAULT_CONTROLLER, kind: "P", kp: 0.03, kd: 0 }, robot).outcome).toBe("fuera-de-pista");
    const good = runLineSim(tight, { ...DEFAULT_CONTROLLER, kind: "PD", kp: 0.3, kd: 0.015 }, robot);
    expect(good.outcome).toBe("completado");
    expect(good.metrics.meanAbsDeviationCm).toBeLessThan(0.5);
  });
  it("es determinista con la misma semilla", () => {
    const a = runLineSim(TRACKS["curva-s"]());
    const b = runLineSim(TRACKS["curva-s"]());
    expect(a.metrics).toEqual(b.metrics);
  });
  it("PID no acumula integral indefinidamente (anti-windup)", () => {
    const r = runLineSim(ovalTrack(), { ...DEFAULT_CONTROLLER, kind: "PID", ki: 0.5 });
    expect(["completado", "fuera-de-pista", "linea-perdida"]).toContain(r.outcome);
    expect(r.telemetry.every((f) => Math.abs(f.correction) <= DEFAULT_ROBOT.maxSpeed + 1e-9)).toBe(true);
  });
});
