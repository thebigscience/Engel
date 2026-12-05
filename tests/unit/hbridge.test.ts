import { describe, expect, it } from "vitest";
import { TB6612_TRUTH_TABLE } from "@/content/components";
import {
  OPEN,
  analyzeBridge,
  averageMotorVolts,
  legOutput,
  motorWaveform,
  switchesFor,
  tb6612,
  type Level,
} from "@/simulators/hbridge";

const LEVELS: Level[] = ["H", "L"];

describe("Puente H de interruptores", () => {
  it("cada medio puente da H, L, libre o corto", () => {
    expect(legOutput(true, false)).toBe("H");
    expect(legOutput(false, true)).toBe("L");
    expect(legOutput(false, false)).toBe("OFF");
    expect(legOutput(true, true)).toBe("CORTO");
  });

  it("las diagonales hacen girar al motor en sentidos opuestos con ±VM", () => {
    expect(analyzeBridge({ ...OPEN, highA: true, lowB: true }, 6)).toMatchObject({ mode: "giro-horario", motorVolts: 6 });
    expect(analyzeBridge({ ...OPEN, lowA: true, highB: true }, 6)).toMatchObject({ mode: "giro-antihorario", motorVolts: -6 });
  });

  it("los dos bajos o los dos altos frenan con 0 V entre terminales", () => {
    expect(analyzeBridge({ ...OPEN, lowA: true, lowB: true }, 6)).toMatchObject({ mode: "freno-bajo", motorVolts: 0 });
    expect(analyzeBridge({ ...OPEN, highA: true, highB: true }, 6)).toMatchObject({ mode: "freno-alto", motorVolts: 0 });
  });

  it("una salida libre deja al motor sin camino: gira libre", () => {
    expect(analyzeBridge(OPEN, 6)).toMatchObject({ mode: "libre", motorVolts: null });
    expect(analyzeBridge({ ...OPEN, highA: true }, 6)).toMatchObject({ mode: "libre", motorVolts: null });
  });

  it("alto y bajo del mismo lado es un corto, gane lo que gane el otro lado", () => {
    expect(analyzeBridge({ highA: true, lowA: true, highB: false, lowB: true }, 6)).toMatchObject({ mode: "corto", shorted: ["A"] });
    expect(analyzeBridge({ highA: true, lowA: true, highB: true, lowB: true }, 6).shorted).toEqual(["A", "B"]);
  });

  it("de las 16 combinaciones, 7 son corto", () => {
    let shorts = 0;
    for (let i = 0; i < 16; i++) {
      const sw = { highA: !!(i & 1), lowA: !!(i & 2), highB: !!(i & 4), lowB: !!(i & 8) };
      if (analyzeBridge(sw, 5).mode === "corto") shorts++;
    }
    expect(shorts).toBe(7);
  });
});

describe("TB6612FNG contrastado con la tabla de su hoja de datos", () => {
  it("coincide fila por fila con la tabla publicada en la biblioteca", () => {
    for (const row of TB6612_TRUTH_TABLE) {
      const expand = (x: "H" | "L" | "X"): Level[] => (x === "X" ? LEVELS : [x]);
      for (const a of expand(row.in1))
        for (const b of expand(row.in2))
          for (const p of expand(row.pwm)) {
            const o = tb6612(a, b, p, row.stby);
            expect(o, `${a}${b}${p}${row.stby}`).not.toBeNull();
            expect([o!.out1, o!.out2], `${a}${b}${p}${row.stby}`).toEqual([row.out1, row.out2]);
          }
    }
  });

  it("no inventa la combinación que la hoja no lista", () => {
    expect(tb6612("L", "L", "L", "H")).toBeNull();
    let listed = 0;
    for (const a of LEVELS) for (const b of LEVELS) for (const p of LEVELS) for (const s of LEVELS) if (tb6612(a, b, p, s)) listed++;
    expect(listed).toBe(15);
  });

  it("el driver nunca cierra alto y bajo del mismo lado", () => {
    for (const a of LEVELS)
      for (const b of LEVELS)
        for (const p of LEVELS)
          for (const s of LEVELS) {
            const o = tb6612(a, b, p, s);
            if (o) expect(analyzeBridge(switchesFor(o.out1, o.out2), 5).mode).not.toBe("corto");
          }
  });

  it("freno corto: ambas salidas a GND; paro y standby: alta impedancia", () => {
    expect(analyzeBridge(switchesFor("L", "L"), 9).mode).toBe("freno-bajo");
    expect(tb6612("L", "L", "H", "H")).toMatchObject({ mode: "paro", out1: "OFF" });
    expect(tb6612("H", "L", "H", "L")).toMatchObject({ mode: "standby", out2: "OFF" });
  });
});

describe("PWM sobre el TB6612FNG", () => {
  it("marcha y freno alternados promedian ±D·VM", () => {
    expect(averageMotorVolts("H", "L", "H", 0.25, 8)).toBeCloseTo(2, 12);
    expect(averageMotorVolts("L", "H", "H", 0.75, 8)).toBeCloseTo(-6, 12);
    expect(averageMotorVolts("H", "L", "H", 1, 8)).toBe(8);
    expect(averageMotorVolts("H", "L", "H", 0, 8)).toBe(0);
  });

  it("en freno el PWM no cambia nada; en paro, standby o la combinación no listada no hay voltaje definido", () => {
    expect(averageMotorVolts("H", "H", "H", 0.5, 8)).toBe(0);
    expect(averageMotorVolts("L", "L", "H", 1, 8)).toBeNull();
    expect(averageMotorVolts("L", "L", "H", 0.5, 8)).toBeNull();
    expect(averageMotorVolts("H", "L", "L", 0.5, 8)).toBeNull();
  });

  it("la forma de onda alterna VM y 0 con el ciclo de trabajo", () => {
    const w = motorWaveform("H", "L", "H", 0.3, 6, 2);
    expect(w[0]).toEqual({ t: 0, v: 6 });
    expect(w[1]).toEqual({ t: 0.3, v: 6 });
    expect(w[2]).toEqual({ t: 0.3, v: 0 });
    expect(w.at(-1)).toEqual({ t: 2, v: 0 });
  });
});
