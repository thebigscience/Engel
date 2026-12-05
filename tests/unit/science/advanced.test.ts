/**
 * Referencia de los modelos de especialización (simulators/models/advanced.ts): mecanismos,
 * sensores ambientales, radio, IoT, IA y sistemas. Esperados calculados a mano o con la fórmula
 * de referencia (Magnus, atmósfera estándar, log-distancia, Grashof).
 */
import { describe, expect, it } from "vitest";
import { run, txt, val } from "./ref";

describe("four-bar · criterio de Grashof", () => {
  it("3-9-7-8 con la manivela más corta: manivela-balancín", () => {
    // s + l = 3 + 9 = 12 ≤ p + q = 7 + 8 = 15
    expect(val("four-bar", { a: 3, b: 9, c: 7, d: 8 }, "g")).toBe(1);
    expect(txt("four-bar", { a: 3, b: 9, c: 7, d: 8 }, "kind")).toBe("manivela-balancín: la entrada gira 360°");
  });
  it("bancada más corta: doble manivela; sin Grashof: triple balancín; barra demasiado larga: no arma", () => {
    expect(txt("four-bar", { a: 5, b: 6, c: 7, d: 3 }, "kind")).toBe("doble manivela");
    expect(txt("four-bar", { a: 10, b: 3, c: 4, d: 5 }, "kind")).toBe("sin rotación completa (triple balancín)");
    expect(txt("four-bar", { a: 2, b: 2, c: 2, d: 10 }, "kind")).toBe("no se puede armar (una barra es demasiado larga)");
  });
});

describe("threshold-classifier · compromiso entre sensibilidad y precisión", () => {
  it("la matriz de confusión suma los 100 ejemplos", () => {
    for (const thr of [0, 0.3, 0.5, 0.8]) {
      const s = ["tp", "fp", "fn", "tn"].reduce((a, k) => a + val("threshold-classifier", { thr }, k), 0);
      expect(s).toBe(100);
    }
  });
  it("umbral 0: todo es víctima (sensibilidad 100 %, sin VN)", () => {
    expect(val("threshold-classifier", { thr: 0 }, "fn")).toBe(0);
    expect(val("threshold-classifier", { thr: 0 }, "recall")).toBe(100);
  });
  it("bajar el umbral nunca aumenta los falsos negativos ni reduce los falsos positivos", () => {
    const ts = [0.9, 0.7, 0.5, 0.3, 0.1];
    for (let i = 1; i < ts.length; i++) {
      expect(val("threshold-classifier", { thr: ts[i]! }, "fn")).toBeLessThanOrEqual(val("threshold-classifier", { thr: ts[i - 1]! }, "fn"));
      expect(val("threshold-classifier", { thr: ts[i]! }, "fp")).toBeGreaterThanOrEqual(val("threshold-classifier", { thr: ts[i - 1]! }, "fp"));
    }
  });
});

describe("dof · grados de libertad de un brazo en serie", () => {
  it("suma articulaciones; la pinza no cuenta para ubicar", () => {
    expect(val("dof", { rev: 5, pri: 1, grip: 1 }, "dof")).toBe(6);
    expect(val("dof", { rev: 5, pri: 1, grip: 1 }, "act")).toBe(7);
    expect(run("dof", { rev: 5, pri: 1 }).say).toMatch(/orientar/);
    expect(run("dof", { rev: 2, pri: 0 }).say).toMatch(/plano/);
  });
});

describe("pulley · transmisión por correa", () => {
  it("n2 = n1·d1/d2 y longitud de correa abierta", () => {
    expect(val("pulley", { d1: 20, d2: 60, rpm: 600, C: 120 }, "n2")).toBeCloseTo(200, 9);
    expect(val("pulley", { d1: 20, d2: 60, rpm: 600, C: 120 }, "ratio")).toBeCloseTo(3, 9);
    // 240 + π·40 + 1600/480 = 368.997 mm
    expect(val("pulley", { d1: 20, d2: 60, rpm: 600, C: 120 }, "L")).toBeCloseTo(368.997039, 5);
  });
  it("poleas iguales: L = 2C + πd", () => {
    expect(val("pulley", { d1: 40, d2: 40, C: 100 }, "L")).toBeCloseTo(200 + Math.PI * 40, 9);
  });
});

describe("env-sensor · Magnus y atmósfera estándar", () => {
  it("24 °C y 55 % de humedad: punto de rocío ≈ 14.4 °C", () => {
    expect(val("env-sensor", { T: 24, RH: 55, P: 1013 }, "Td")).toBeCloseTo(14.39995, 3);
  });
  it("con 100 % de humedad el punto de rocío es la temperatura", () => {
    expect(val("env-sensor", { T: 18, RH: 100 }, "Td")).toBeCloseTo(18, 9);
  });
  it("altitud: 1013.25 hPa → 0 m; 900 hPa → ≈ 989 m", () => {
    expect(val("env-sensor", { P: 1013.25 }, "alt")).toBeCloseTo(0, 9);
    expect(val("env-sensor", { P: 900 }, "alt")).toBeCloseTo(988.646563, 3);
  });
});

describe("wireless · modelo log-distancia", () => {
  it("RSSI = −40 − 10·n·log₁₀(d) − 5·paredes", () => {
    expect(val("wireless", { d: 10, n: 3, walls: 1, sens: -90 }, "rssi")).toBeCloseTo(-75, 9);
    expect(val("wireless", { d: 10, n: 3, walls: 1, sens: -90 }, "margin")).toBeCloseTo(15, 9);
    expect(val("wireless", { d: 100, n: 2, walls: 0 }, "rssi")).toBeCloseTo(-80, 9);
  });
  it("en espacio libre (n = 2) duplicar la distancia cuesta 6 dB", () => {
    const a = val("wireless", { d: 10, n: 2, walls: 0 }, "rssi");
    const b = val("wireless", { d: 20, n: 2, walls: 0 }, "rssi");
    expect(a - b).toBeCloseTo(6.0206, 4);
  });
  it("sin margen no hay enlace", () => {
    expect(val("wireless", { d: 100, n: 4, walls: 4, sens: -90 }, "link")).toBe(0);
  });
});

describe("iot-budget · presupuesto de energía", () => {
  it("cada 10 s: 8640 mensajes, 864 kB y 518.4 J al día", () => {
    const p = { period: 10, bytes: 100, tx: 50, sleep: 1 };
    expect(val("iot-budget", p, "msgs")).toBe(8640);
    expect(val("iot-budget", p, "data")).toBeCloseTo(864, 9);
    expect(val("iot-budget", p, "E")).toBeCloseTo(518.4, 9); // 432 J de envíos + 86.4 J en reposo
    expect(val("iot-budget", p, "mAh")).toBeCloseTo(38.918919, 5); // 518.4 J / 3.7 V / 3600
  });
});

describe("neuron · una neurona sigmoide", () => {
  it("z = Σwx + b y σ(z)", () => {
    expect(val("neuron", { x1: 1, x2: 0, w1: 2, w2: -2, b: 0 }, "z")).toBe(2);
    expect(val("neuron", { x1: 1, x2: 0, w1: 2, w2: -2, b: 0 }, "y")).toBeCloseTo(0.880797, 5);
    expect(val("neuron", { x1: 0, x2: 0, w1: 2, w2: -2, b: 0 }, "y")).toBeCloseTo(0.5, 12);
    expect(txt("neuron", { x1: 0, x2: 1, w1: 2, w2: -2, b: 0 }, "dec")).toBe("girar a la derecha");
  });
  it("una neurona no puede representar XOR: ningún peso de la rejilla lo clasifica bien", () => {
    const xor = [[0, 0, 0], [1, 0, 1], [0, 1, 1], [1, 1, 0]] as const;
    let solved = false;
    for (let w1 = -5; w1 <= 5 && !solved; w1 += 1)
      for (let w2 = -5; w2 <= 5 && !solved; w2 += 1)
        for (let b = -5; b <= 5 && !solved; b += 0.5)
          solved = xor.every(([x1, x2, y]) => val("neuron", { x1, x2, w1, w2, b }, "dec") === y);
    expect(solved).toBe(false);
  });
});

describe("multi-robot · reparto de tareas", () => {
  it("más robots acelera, pero la espera puede anularlo", () => {
    expect(val("multi-robot", { robots: 1, tasks: 12, t: 20, wait: 3 }, "T")).toBe(240);
    expect(val("multi-robot", { robots: 3, tasks: 12, t: 20, wait: 3 }, "T")).toBe(104); // 4·(20 + 6)
    expect(val("multi-robot", { robots: 3, tasks: 12, t: 20, wait: 3 }, "speed")).toBeCloseTo(2.307692, 5);
    expect(val("multi-robot", { robots: 4, tasks: 12, t: 20, wait: 20 }, "speed")).toBeCloseTo(1, 9); // 3·(20 + 60) = 240
  });
});

describe("digital-twin · identificar el sistema", () => {
  it("con los parámetros verdaderos (K = 11, τ = 0.25 s) el error es el del ruido (σ = 2)", () => {
    const rms = val("digital-twin", { kModel: 11, tauModel: 0.25 }, "rms");
    expect(rms).toBeGreaterThan(1.2);
    expect(rms).toBeLessThan(2.8);
    expect(val("digital-twin", { kModel: 11, tauModel: 0.25 }, "fit")).toBe(1);
  });
  it("con el modelo inicial (K = 15, τ = 0.1 s) no coincide", () => {
    expect(val("digital-twin", { kModel: 15, tauModel: 0.1 }, "fit")).toBe(0);
  });
});

describe("sustainability · comparación de decisiones", () => {
  it("pilas desechables y plástico con reimpresiones", () => {
    expect(val("sustainability", { battery: 0, runs: 80 }, "cells")).toBe(160);
    expect(val("sustainability", { battery: 1, runs: 80 }, "cells")).toBe(0);
    expect(val("sustainability", { plastic: 150, reprints: 50 }, "plastic")).toBeCloseTo(225, 9);
  });
});
