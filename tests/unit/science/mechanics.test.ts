/**
 * Referencia científica de los modelos de mecánica (simulators/models/mechanics.ts).
 * Esperados calculados a mano (g = 9.81 m/s²); ver tests/unit/science/ref.ts.
 */
import { describe, expect, it } from "vitest";
import { run, txt, val } from "./ref";

describe("motor-load · motor DC en régimen permanente (k = 0.005 V·s/rad, R = 3 Ω)", () => {
  it("I = τ/k y ω = (V − I·R)/k", () => {
    // I = 0.002/0.005 = 0.4 A; ω = (3 − 1.2)/0.005 = 360 rad/s = 3437.75 rpm
    expect(val("motor-load", { V: 3, load: 2 }, "I")).toBeCloseTo(0.4, 9);
    expect(val("motor-load", { V: 3, load: 2 }, "rpm")).toBeCloseTo(3437.7468, 3);
  });
  it("más carga, menos velocidad; sin carga gira más rápido", () => {
    expect(val("motor-load", { V: 3, load: 0 }, "rpm")).toBeGreaterThan(val("motor-load", { V: 3, load: 2 }, "rpm"));
  });
  it("si la carga exige más que V/R, se bloquea y la corriente es la de bloqueo", () => {
    // I pedida = 4 A; V − I·R < 0 → bloqueado, I = 3/3 = 1 A
    expect(val("motor-load", { V: 3, load: 20 }, "stalled")).toBe(1);
    expect(val("motor-load", { V: 3, load: 20 }, "I")).toBeCloseTo(1, 9);
    expect(val("motor-load", { V: 3, load: 20 }, "rpm")).toBe(0);
  });
});

describe("axle-coupling · rueda unida al eje", () => {
  it("apretada: avanza vueltas·π·d", () => {
    expect(val("axle-coupling", { fixed: 1, turns: 3, d: 6 }, "dist")).toBeCloseTo(3 * Math.PI * 6, 9); // 56.55 cm
  });
  it("floja: el eje gira dentro de la rueda y el robot no avanza", () => {
    expect(val("axle-coupling", { fixed: 0, turns: 3, d: 6 }, "dist")).toBe(0);
    expect(run("axle-coupling", { fixed: 0 }).status).toBe("bad");
  });
});

describe("tt-gearbox · caja reductora", () => {
  it("1:48 divide la velocidad y multiplica el torque por i·η", () => {
    expect(val("tt-gearbox", { ratio: 48, rpm: 6000, tau: 0.1, eff: 70 }, "rpmOut")).toBeCloseTo(125, 9); // 6000/48
    expect(val("tt-gearbox", { ratio: 48, rpm: 6000, tau: 0.1, eff: 70 }, "tauOut")).toBeCloseTo(3.36, 9); // 0.1·48·0.7
  });
  it("sin caja no cambia nada (con η = 100 %)", () => {
    expect(val("tt-gearbox", { ratio: 1, rpm: 6000, eff: 100, tau: 0.2 }, "rpmOut")).toBe(6000);
    expect(val("tt-gearbox", { ratio: 1, rpm: 6000, eff: 100, tau: 0.2 }, "tauOut")).toBeCloseTo(0.2, 12);
  });
});

describe("push-force · segunda ley de Newton con resistencia a la rodadura", () => {
  it("F_neta = F − μ·m·g; a = F_neta/m; d(2 s) = ½·a·4", () => {
    // 1 − 0.05·0.8·9.81 = 0.6076 N; a = 0.7595 m/s²; d = 1.519 m
    expect(val("push-force", { F: 1, m: 0.8, mu: 0.05 }, "net")).toBeCloseTo(0.6076, 9);
    expect(val("push-force", { F: 1, m: 0.8, mu: 0.05 }, "a")).toBeCloseTo(0.7595, 9);
    expect(val("push-force", { F: 1, m: 0.8, mu: 0.05 }, "d2")).toBeCloseTo(1.519, 9);
  });
  it("si el empuje no vence la resistencia, no arranca", () => {
    // 0.1 N < 0.05·0.8·9.81 = 0.392 N
    expect(val("push-force", { F: 0.1, m: 0.8, mu: 0.05 }, "a")).toBe(0);
    expect(run("push-force", { F: 0.1, m: 0.8, mu: 0.05 }).status).toBe("bad");
  });
  it("misma fuerza, el doble de masa: menos de la mitad de aceleración (la resistencia también crece)", () => {
    const a1 = val("push-force", { F: 2, m: 0.5, mu: 0 }, "a");
    const a2 = val("push-force", { F: 2, m: 1, mu: 0 }, "a");
    expect(a1 / a2).toBeCloseTo(2, 9); // sin resistencia: proporcional exacto
  });
});

describe("speed-track · v = d/t", () => {
  it("t = L/v", () => {
    expect(val("speed-track", { v: 10, L: 100 }, "t")).toBeCloseTo(10, 9);
    expect(val("speed-track", { v: 25, L: 150 }, "t")).toBeCloseTo(6, 9);
  });
});

describe("lever-torque · τ = F·r", () => {
  it("calcula el torque y decide si alcanza", () => {
    expect(val("lever-torque", { r: 4, F: 2, need: 30 }, "tau")).toBeCloseTo(8, 9);
    expect(val("lever-torque", { r: 4, F: 2, need: 30 }, "turns")).toBe(0);
    expect(val("lever-torque", { r: 15, F: 2, need: 30 }, "turns")).toBe(1); // 30 N·cm, justo el necesario
  });
});

describe("diff-wheels · cinemática diferencial (100 % = 20 cm/s)", () => {
  it("ruedas iguales: recta, ω = 0", () => {
    expect(val("diff-wheels", { vl: 50, vr: 50, b: 12 }, "v")).toBeCloseTo(10, 9);
    expect(val("diff-wheels", { vl: 50, vr: 50, b: 12 }, "w")).toBeCloseTo(0, 12);
    expect(txt("diff-wheels", { vl: 50, vr: 50, b: 12 }, "kind")).toBe("avanza recto");
  });
  it("ruedas opuestas: gira en su lugar con ω = (vR − vL)/b", () => {
    // vR = 10, vL = −10 → ω = 20/12 = 1.6667 rad/s
    expect(val("diff-wheels", { vl: -50, vr: 50, b: 12 }, "w")).toBeCloseTo(1.666667, 5);
    expect(txt("diff-wheels", { vl: -50, vr: 50, b: 12 }, "kind")).toBe("gira en su lugar");
  });
  it("derecha más rápida: curva a la izquierda con R = v/ω", () => {
    // vL = 10, vR = 20: v = 15, ω = 10/12, R = 18 cm
    expect(val("diff-wheels", { vl: 50, vr: 100, b: 12 }, "R")).toBeCloseTo(18, 9);
    expect(txt("diff-wheels", { vl: 50, vr: 100, b: 12 }, "kind")).toBe("curva a la izquierda");
    expect(txt("diff-wheels", { vl: 100, vr: 50, b: 12 }, "kind")).toBe("curva a la derecha");
  });
});

describe("kinematics-1d · aceleración constante", () => {
  it("x = v₀t + ½at²; v = v₀ + at", () => {
    expect(val("kinematics-1d", { v0: 0, a: 0.5, T: 2 }, "x")).toBeCloseTo(1, 9);
    expect(val("kinematics-1d", { v0: 0, a: 0.5, T: 2 }, "v")).toBeCloseTo(1, 9);
    expect(val("kinematics-1d", { v0: 1, a: -0.5, T: 4 }, "x")).toBeCloseTo(0, 9); // 4 − 4
    expect(val("kinematics-1d", { v0: 1, a: -0.5, T: 4 }, "v")).toBeCloseTo(-1, 9);
  });
});

describe("newton-robot · tracción, rodadura y pendiente", () => {
  it("en plano: F = 2τ/r, resistencia = Crr·m·g", () => {
    const p = { tau: 0.08, r: 0.0325, m: 1.2, crr: 0.02, angle: 0 };
    expect(val("newton-robot", p, "F")).toBeCloseTo(4.923077, 5); // 0.16/0.0325
    expect(val("newton-robot", p, "resist")).toBeCloseTo(0.23544, 9); // 0.02·1.2·9.81
    expect(val("newton-robot", p, "a")).toBeCloseTo(3.906364, 5);
  });
  it("en una rampa de 20° la componente del peso domina", () => {
    // 0.02·1.2·9.81·cos20° + 1.2·9.81·sen20° = 4.247502 N
    const p = { tau: 0.08, r: 0.0325, m: 1.2, crr: 0.02, angle: 20 };
    expect(val("newton-robot", p, "resist")).toBeCloseTo(4.247502, 5);
    expect(val("newton-robot", p, "moves")).toBe(1); // 4.92 > 4.25
    expect(val("newton-robot", { ...p, angle: 30 }, "moves")).toBe(0); // 1.2·9.81·0.5 = 5.886 N > 4.92
  });
});

describe("inertia-mass · impulso y frenado", () => {
  it("t = m·v/F y distancia de frenado = m·v²/(2F)", () => {
    expect(val("inertia-mass", { F: 3, m: 0.5, v: 0.5 }, "t")).toBeCloseTo(0.083333, 5);
    expect(val("inertia-mass", { F: 3, m: 0.5, v: 0.5 }, "stop")).toBeCloseTo(2.083333, 5); // cm
  });
  it("el doble de velocidad cuadruplica la distancia de frenado", () => {
    expect(val("inertia-mass", { v: 1 }, "stop") / val("inertia-mass", { v: 0.5 }, "stop")).toBeCloseTo(4, 9);
  });
});

describe("gear-train · tren de dos etapas", () => {
  const p = { z1: 12, z2: 36, z3: 12, z4: 12, rpm: 6000, tau: 5, eta: 90 };
  it("i = (z2/z1)(z4/z3), n_sal = n/i, τ_sal = τ·i·η²", () => {
    expect(val("gear-train", p, "i")).toBeCloseTo(3, 12);
    expect(val("gear-train", p, "nOut")).toBeCloseTo(2000, 9);
    expect(val("gear-train", p, "tOut")).toBeCloseTo(12.15, 9); // 5·3·0.81
  });
  it("P = τ·ω y la salida nunca supera la entrada", () => {
    expect(val("gear-train", p, "pin")).toBeCloseTo(3.141593, 5); // 0.005·2π·100
    expect(val("gear-train", p, "pout")).toBeCloseTo(2.544690, 5); // 81 % de la entrada
    expect(val("gear-train", { ...p, eta: 100 }, "pout")).toBeCloseTo(val("gear-train", { ...p, eta: 100 }, "pin"), 9);
  });
});

describe("rpm-linear · de rpm a m/s", () => {
  it("ω = 2πn/60; v = ω·d/2", () => {
    expect(val("rpm-linear", { rpm: 200, d: 65 }, "w")).toBeCloseTo(20.943951, 5);
    expect(val("rpm-linear", { rpm: 200, d: 65 }, "v")).toBeCloseTo(0.680678, 5);
  });
});

describe("turn-radius · radio de giro y carril", () => {
  it("R = (b/2)(vR + vL)/(vR − vL)", () => {
    // 6.5·30/10 = 19.5 cm; carril = 2·(19.5 + 8) = 55 cm
    expect(val("turn-radius", { vl: 10, vr: 20, b: 13, w: 16 }, "R")).toBeCloseTo(19.5, 9);
    expect(val("turn-radius", { vl: 10, vr: 20, b: 13, w: 16 }, "lane")).toBeCloseTo(55, 9);
  });
  it("velocidades iguales: recta; opuestas: R = 0 (gira sobre sí)", () => {
    expect(txt("turn-radius", { vl: 15, vr: 15 }, "R")).toBe("infinito (recta)");
    expect(val("turn-radius", { vl: -15, vr: 15, w: 16 }, "R")).toBeCloseTo(0, 12);
    expect(val("turn-radius", { vl: -15, vr: 15, w: 16 }, "lane")).toBeCloseTo(16, 12);
  });
});

describe("mass-distribution · centro de masa y reparto de peso", () => {
  const p = { mb: 200, xb: 2, mc: 600, xc: 6, L: 12 };
  it("x_CM = Σmx/Σm y reacciones por momentos", () => {
    // (400 + 3600)/800 = 5 cm; trasera 0.8·9.81·7/12 = 4.578 N; delantera 3.27 N
    expect(val("mass-distribution", p, "x")).toBeCloseTo(5, 12);
    expect(val("mass-distribution", p, "rear")).toBeCloseTo(4.578, 9);
    expect(val("mass-distribution", p, "front")).toBeCloseTo(3.27, 9);
    expect(val("mass-distribution", p, "pct")).toBeCloseTo(58.333333, 5);
  });
  it("las dos reacciones suman el peso total", () => {
    expect(val("mass-distribution", p, "rear") + val("mass-distribution", p, "front")).toBeCloseTo(0.8 * 9.81, 9);
  });
});

describe("fit-tolerance · ajuste de piezas impresas", () => {
  it("clasifica interferencia, deslizante y holgado", () => {
    expect(val("fit-tolerance", { hole: 3, shaft: 3, shrink: 0.15 }, "gap")).toBeCloseTo(-0.15, 9);
    expect(txt("fit-tolerance", { hole: 3, shaft: 3, shrink: 0.15 }, "fit")).toBe("interferencia: no entra");
    expect(val("fit-tolerance", { hole: 3.2, shaft: 3, shrink: 0.15 }, "gap")).toBeCloseTo(0.05, 9);
    expect(txt("fit-tolerance", { hole: 3.2, shaft: 3, shrink: 0.15 }, "fit")).toBe("deslizante");
    expect(txt("fit-tolerance", { hole: 3.4, shaft: 3, shrink: 0 }, "fit")).toBe("holgado: se bambolea");
  });
});

describe("materials · masa ρ·V y rigidez E·t³", () => {
  it("PLA de 3 mm en placa de 15 × 12 cm", () => {
    expect(val("materials", { mat: 0, t: 3 }, "mass")).toBeCloseTo(66.96, 9); // 1.24·180·0.3
    expect(val("materials", { mat: 0, t: 3 }, "stiff")).toBeCloseTo(94.5, 9); // 3.5·27
  });
  it("duplicar el espesor multiplica la rigidez por 8 y la masa por 2", () => {
    expect(val("materials", { mat: 1, t: 4 }, "stiff") / val("materials", { mat: 1, t: 2 }, "stiff")).toBeCloseTo(8, 9);
    expect(val("materials", { mat: 1, t: 4 }, "mass") / val("materials", { mat: 1, t: 2 }, "mass")).toBeCloseTo(2, 9);
  });
  it("aluminio: más rígido por gramo que el PLA", () => {
    expect(val("materials", { mat: 3, t: 3 }, "mass")).toBeCloseTo(145.8, 9);
    expect(val("materials", { mat: 3, t: 3 }, "ratio")).toBeGreaterThan(val("materials", { mat: 0, t: 3 }, "ratio"));
  });
});

describe("print-time · tiempo de impresión", () => {
  it("capas = ⌈H/h⌉; tiempo = capas·recorrido/v", () => {
    expect(val("print-time", { H: 20, lh: 0.2, path: 1200, v: 50 }, "layers")).toBe(100);
    expect(val("print-time", { H: 20, lh: 0.2, path: 1200, v: 50 }, "t")).toBeCloseTo(40, 9);
    expect(val("print-time", { H: 20, lh: 0.12, path: 1200, v: 50 }, "layers")).toBe(167); // 166.7 → 167
  });
});

describe("servo-pulse · biblioteca Servo de Arduino (544–2400 µs)", () => {
  it("interpola el ángulo y recorta a 0–180°", () => {
    expect(val("servo-pulse", { us: 1500, min: 544, max: 2400 }, "th")).toBeCloseTo(92.715517, 5);
    expect(val("servo-pulse", { us: 544, min: 544, max: 2400 }, "th")).toBe(0);
    expect(val("servo-pulse", { us: 2500, min: 544, max: 2400 }, "th")).toBe(180);
    expect(val("servo-pulse", { us: 1500 }, "duty")).toBeCloseTo(7.5, 9); // 1.5 ms de 20 ms
  });
});

describe("camera-mount · huella de la cámara en el suelo", () => {
  it("bordes cercano y lejano con trigonometría", () => {
    // 12/tan70° = 4.3676 cm; 12/tan20° = 32.9697 cm
    expect(val("camera-mount", { h: 12, tilt: 45, fov: 50 }, "near")).toBeCloseTo(4.367643, 5);
    expect(val("camera-mount", { h: 12, tilt: 45, fov: 50 }, "far")).toBeCloseTo(32.969729, 5);
  });
  it("si el borde superior apunta sobre la horizontal, ve el horizonte", () => {
    expect(txt("camera-mount", { h: 12, tilt: 20, fov: 50 }, "far")).toBe("horizonte visible");
  });
});
