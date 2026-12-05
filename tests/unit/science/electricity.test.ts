/**
 * Referencia científica de los modelos de electricidad y electrónica (simulators/models/electricity.ts).
 * Cada esperado está calculado a mano desde la ecuación citada; ver tests/unit/science/ref.ts.
 * Fuentes de las ecuaciones: docs/SCIENTIFIC_REFERENCES.md (Ohm, Kirchhoff, Shockley,
 * convertidores conmutados ideales en conducción continua).
 */
import { describe, expect, it } from "vitest";
import { output, run, txt, val } from "./ref";

describe("water-voltage · ley de Ohm con la analogía del agua", () => {
  it("I = V/R en mA", () => {
    expect(val("water-voltage", { V: 3, R: 300 }, "I")).toBeCloseTo(10, 9); // 3/300 A = 10 mA
    expect(val("water-voltage", { V: 9, R: 10 }, "I")).toBeCloseTo(900, 9); // 9/10 A = 900 mA
  });
  it("sin voltaje no hay corriente", () => {
    expect(val("water-voltage", { V: 0, R: 300 }, "I")).toBe(0);
  });
});

describe("series-parallel · focos idénticos de 10 Ω", () => {
  it("serie: la corriente se reparte en la fila", () => {
    // 4.5 V / (2·10 Ω) = 0.225 A; P = 0.225²·10 = 0.50625 W
    expect(val("series-parallel", { n: 2, mode: 0, V: 4.5 }, "Ibulb")).toBeCloseTo(0.225, 9);
    expect(val("series-parallel", { n: 2, mode: 0, V: 4.5 }, "Itotal")).toBeCloseTo(0.225, 9);
    expect(val("series-parallel", { n: 2, mode: 0, V: 4.5 }, "P")).toBeCloseTo(0.50625, 9);
  });
  it("paralelo: cada foco recibe todo el voltaje", () => {
    // 4.5/10 = 0.45 A por foco; 0.9 A de la batería; P = 0.45²·10 = 2.025 W
    expect(val("series-parallel", { n: 2, mode: 1, V: 4.5 }, "Ibulb")).toBeCloseTo(0.45, 9);
    expect(val("series-parallel", { n: 2, mode: 1, V: 4.5 }, "Itotal")).toBeCloseTo(0.9, 9);
    expect(val("series-parallel", { n: 2, mode: 1, V: 4.5 }, "P")).toBeCloseTo(2.025, 9);
  });
  it("conservación de la energía: n·P_foco = V·I_batería", () => {
    for (const mode of [0, 1]) {
      for (const n of [1, 2, 3, 4]) {
        const p = { n, mode, V: 6 };
        expect(n * val("series-parallel", p, "P")).toBeCloseTo(6 * val("series-parallel", p, "Itotal"), 9);
      }
    }
  });
  it("un solo foco da lo mismo en serie y en paralelo", () => {
    expect(val("series-parallel", { n: 1, mode: 0, V: 3 }, "P")).toBeCloseTo(val("series-parallel", { n: 1, mode: 1, V: 3 }, "P"), 12);
  });
});

describe("battery-pack · celdas en serie", () => {
  it("V_total = n·V_celda con voltajes nominales", () => {
    expect(val("battery-pack", { cell: 1.5, n: 4 }, "Vt")).toBeCloseTo(6, 9);
    expect(val("battery-pack", { cell: 1.2, n: 4 }, "Vt")).toBeCloseTo(4.8, 9);
    expect(val("battery-pack", { cell: 3.7, n: 2 }, "Vt")).toBeCloseTo(7.4, 9); // LiPo 2S
  });
});

describe("short-circuit · resistencia interna de 0.3 Ω", () => {
  it("un cable directo produce una corriente enorme y calienta la pila", () => {
    // I = 4.5 / (0.3 + 0.01) = 14.5161 A; calor = I²·0.3 = 63.2154 W
    expect(val("short-circuit", { Rload: 0.01, V: 4.5 }, "I")).toBeCloseTo(14.516129, 5);
    expect(val("short-circuit", { Rload: 0.01, V: 4.5 }, "heat")).toBeCloseTo(63.215401, 4);
    expect(val("short-circuit", { Rload: 0.01, V: 4.5 }, "short")).toBe(0);
    expect(run("short-circuit", { Rload: 0.01, V: 4.5 }).status).toBe("bad");
  });
  it("con una carga que limita la corriente no hay corto", () => {
    // I = 4.5 / 50.3 = 0.089463 A
    expect(val("short-circuit", { Rload: 50, V: 4.5 }, "I")).toBeCloseTo(0.089463, 5);
    expect(run("short-circuit", { Rload: 50, V: 4.5 }).status).toBe("ok");
  });
});

describe("digital-threshold · VIL y VIH de ejemplo", () => {
  const p = { vil: 1.5, vih: 3 };
  it("clasifica LOW, HIGH y zona indefinida", () => {
    expect(txt("digital-threshold", { ...p, Vin: 0.4 }, "state")).toBe("LOW (0)");
    expect(txt("digital-threshold", { ...p, Vin: 3.5 }, "state")).toBe("HIGH (1)");
    expect(txt("digital-threshold", { ...p, Vin: 2 }, "state")).toBe("indefinido");
  });
  it("los límites son inclusivos: Vin = VIL es LOW y Vin = VIH es HIGH", () => {
    expect(val("digital-threshold", { ...p, Vin: 1.5 }, "state")).toBe(0);
    expect(val("digital-threshold", { ...p, Vin: 3 }, "state")).toBe(1);
  });
});

describe("analog-light · ADC de 10 bits", () => {
  it("lectura = round(V/Vcc·1023)", () => {
    expect(val("analog-light", { light: 40, Vcc: 5 }, "V")).toBeCloseTo(2, 9);
    expect(val("analog-light", { light: 40, Vcc: 5 }, "reading")).toBe(409); // 0.4·1023 = 409.2
    expect(val("analog-light", { light: 50, Vcc: 3.3 }, "V")).toBeCloseTo(1.65, 9);
    expect(val("analog-light", { light: 50, Vcc: 3.3 }, "reading")).toBe(512); // 511.5 redondea a 512
  });
  it("extremos 0 y 1023", () => {
    expect(val("analog-light", { light: 0 }, "reading")).toBe(0);
    expect(val("analog-light", { light: 100 }, "reading")).toBe(1023);
  });
});

describe("energy-autonomy · potencia, energía y autonomía", () => {
  it("P = V·I, E = V·C, t = C·fracción/I", () => {
    const p = { V: 7.4, C: 1000, I: 0.6, use: 80 };
    expect(val("energy-autonomy", p, "P")).toBeCloseTo(4.44, 9); // 7.4·0.6
    expect(val("energy-autonomy", p, "E")).toBeCloseTo(7.4, 9); // 7.4 V·1 Ah = 7.4 Wh
    expect(val("energy-autonomy", p, "t")).toBeCloseTo(80, 9); // 0.8 Ah / 0.6 A = 1.333 h = 80 min
  });
  it("duplicar la corriente reduce la autonomía a la mitad", () => {
    const a = val("energy-autonomy", { I: 0.5 }, "t");
    const b = val("energy-autonomy", { I: 1 }, "t");
    expect(a / b).toBeCloseTo(2, 9);
  });
});

describe("linear-regulator · regulador lineal", () => {
  it("disipa (Vin − Vout)·I y su eficiencia es Vout/Vin", () => {
    const p = { Vin: 7.4, Vout: 5, I: 0.5, drop: 2 };
    expect(val("linear-regulator", p, "P")).toBeCloseTo(1.2, 9); // 2.4 V·0.5 A
    expect(val("linear-regulator", p, "eta")).toBeCloseTo(67.567568, 5); // 5/7.4
    expect(val("linear-regulator", p, "ok")).toBe(1); // 7.4 ≥ 5 + 2
  });
  it("no regula si la entrada no supera Vout + dropout", () => {
    expect(val("linear-regulator", { Vin: 6, Vout: 5, drop: 2 }, "ok")).toBe(0);
    expect(run("linear-regulator", { Vin: 6, Vout: 5, drop: 2 }).status).toBe("bad");
  });
});

describe("buck · convertidor reductor ideal", () => {
  it("Vout = D·Vin y la potencia de entrada cubre las pérdidas", () => {
    const p = { Vin: 11.1, D: 45, I: 1, eta: 90 };
    expect(val("buck", p, "Vout")).toBeCloseTo(4.995, 9); // 0.45·11.1
    expect(val("buck", p, "Iin")).toBeCloseTo(0.5, 9); // 4.995·1 / (0.9·11.1)
    expect(val("buck", p, "Ploss")).toBeCloseTo(0.555, 9); // 4.995/0.9 − 4.995
  });
  it("con eficiencia del 100 % la potencia se conserva", () => {
    const p = { Vin: 12, D: 50, I: 2, eta: 98 };
    const Vout = val("buck", p, "Vout");
    expect(Vout).toBeCloseTo(6, 9);
    expect(12 * val("buck", p, "Iin") * 0.98).toBeCloseTo(Vout * 2, 9);
  });
});

describe("boost · convertidor elevador ideal", () => {
  it("Vout = Vin/(1 − D)", () => {
    const p = { Vin: 3.7, D: 26, Iout: 0.5, eta: 88 };
    expect(val("boost", p, "Vout")).toBeCloseTo(5, 9); // 3.7/0.74
    expect(val("boost", p, "gain")).toBeCloseTo(1.351351, 5);
    expect(val("boost", p, "Iin")).toBeCloseTo(0.767813, 5); // 5·0.5 / (0.88·3.7)
  });
  it("D = 0 deja pasar la entrada y elevar exige más corriente de entrada que de salida", () => {
    expect(val("boost", { Vin: 5, D: 0 }, "Vout")).toBeCloseTo(5, 9);
    const p = { Vin: 3.7, D: 50, Iout: 1, eta: 98 };
    expect(val("boost", p, "Iin")).toBeGreaterThan(1);
  });
});

describe("mosfet-switch · interruptor didáctico", () => {
  const base = { Vth: 2, Rload: 6, Vdd: 7.4, Ron: 50 };
  it("saturado con Vgs ≥ Vth + 3 V: Rds = Rds(on)", () => {
    // I = 7.4 / (6 + 0.05) = 1.223140 A; P = I²·0.05 = 0.074804 W
    expect(val("mosfet-switch", { ...base, Vgs: 5 }, "Rds")).toBeCloseTo(0.05, 12);
    expect(val("mosfet-switch", { ...base, Vgs: 5 }, "I")).toBeCloseTo(1.22314, 5);
    expect(val("mosfet-switch", { ...base, Vgs: 5 }, "P")).toBeCloseTo(0.074804, 5);
  });
  it("a medias con 3.3 V de una placa: Rds = Ron·1000^(1 − (Vgs − Vth)/3)", () => {
    // 0.05·1000^(1 − 1.3/3) = 0.05·10^1.7 = 2.505936 Ω; I = 7.4/8.505936 = 0.869980 A
    expect(val("mosfet-switch", { ...base, Vgs: 3.3 }, "Rds")).toBeCloseTo(2.505936, 5);
    expect(val("mosfet-switch", { ...base, Vgs: 3.3 }, "I")).toBeCloseTo(0.86998, 5);
    expect(val("mosfet-switch", { ...base, Vgs: 3.3 }, "P")).toBeCloseTo(1.896645, 4);
    expect(run("mosfet-switch", { ...base, Vgs: 3.3 }).status).toBe("warn");
  });
  it("apagado bajo el umbral: corriente despreciable", () => {
    expect(val("mosfet-switch", { ...base, Vgs: 1 }, "I")).toBeLessThan(1e-5);
  });
});

describe("diode-iv · ecuación de Shockley con resistencia en serie", () => {
  const Is = 1e-8;
  const nVt = 1.9 * 0.02585;
  it("la solución cumple KVL y Shockley a la vez", () => {
    for (const [Vs, R] of [[2, 100], [5, 220], [1, 1000]] as const) {
      const Vd = val("diode-iv", { Vs, R }, "Vd");
      const ImA = val("diode-iv", { Vs, R }, "I");
      expect(ImA / 1000).toBeCloseTo(Is * (Math.exp(Vd / nVt) - 1), 9);
      expect(Vs - (ImA / 1000) * R - Vd).toBeCloseTo(0, 6);
    }
  });
  it("en directa con mA el diodo de silicio cae entre 0.5 V y 0.9 V", () => {
    const Vd = val("diode-iv", { Vs: 5, R: 220 }, "Vd");
    expect(Vd).toBeGreaterThan(0.5);
    expect(Vd).toBeLessThan(0.9);
    expect(output("diode-iv", { Vs: 5, R: 220 }, "on").value).toBe(1);
  });
  it("en inversa solo pasa la corriente de saturación (−Is)", () => {
    expect(val("diode-iv", { Vs: -5, R: 100 }, "I")).toBeCloseTo(-Is * 1000, 9);
    expect(output("diode-iv", { Vs: -5, R: 100 }, "on").value).toBe(0);
  });
});

describe("motor-current · arranque, régimen y bloqueo", () => {
  const p = { V: 6, R: 4, k: 10, load: 5 };
  it("al arrancar I = V/R y en régimen I = τ/k", () => {
    expect(val("motor-current", p, "Istart")).toBeCloseTo(1.5, 9); // 6/4
    expect(val("motor-current", p, "Iss")).toBeCloseTo(0.5, 9); // 0.005 N·m / 0.010 V·s/rad
  });
  it("la curva parte en V/R y se asienta en τ/k tras unas constantes de tiempo mecánicas", () => {
    // τm = J·R/k² = 2e-6·4/1e-4 = 0.08 s; la serie cubre 0.4 s = 5 τm
    const pts = run("motor-current", p).series![0]!.points;
    expect(pts[0]!.y).toBeCloseTo(1.5, 9);
    expect(pts[pts.length - 1]!.y).toBeCloseTo(0.5, 1);
  });
  it("si la carga pide más corriente que la de bloqueo, el motor se detiene", () => {
    // τ/k = 0.03/0.002 = 15 A > V/R = 1.5 A
    const s = { V: 6, R: 4, k: 2, load: 30 };
    expect(val("motor-current", s, "stalls")).toBe(0);
    expect(val("motor-current", s, "Iss")).toBeCloseTo(1.5, 9);
  });
});
