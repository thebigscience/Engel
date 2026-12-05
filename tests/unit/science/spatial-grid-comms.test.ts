/**
 * Referencia de los modelos espaciales (spatial.ts), de cuadrícula (grid.ts) y de comunicación
 * (comms.ts). Los datos de los mapas (nodos, aristas, distancias) se obtuvieron con una búsqueda
 * en anchura independiente del código del modelo; los bits se decodifican de las señales.
 */
import { describe, expect, it } from "vitest";
import { MAPS, parseMap, wallFollow } from "@/simulators/models/grid";
import { run, txt, val } from "./ref";

describe("pose-frames · del marco del robot al marco global", () => {
  it("rota por θ y traslada por (x, y)", () => {
    // θ = 90°: «adelante» es +y global
    expect(val("pose-frames", { x: 20, y: 10, th: 90, lx: 30, ly: 0 }, "gx")).toBeCloseTo(20, 9);
    expect(val("pose-frames", { x: 20, y: 10, th: 90, lx: 30, ly: 0 }, "gy")).toBeCloseTo(40, 9);
    // θ = 0°: a la izquierda es +y
    expect(val("pose-frames", { x: 20, y: 10, th: 0, lx: 30, ly: 10 }, "gx")).toBeCloseTo(50, 9);
    expect(val("pose-frames", { x: 20, y: 10, th: 0, lx: 30, ly: 10 }, "gy")).toBeCloseTo(20, 9);
    // θ = 180°: adelante es −x
    expect(val("pose-frames", { x: 20, y: 10, th: 180, lx: 30, ly: 0 }, "gx")).toBeCloseTo(-10, 9);
  });
  it("la transformación conserva la distancia al robot", () => {
    const p = { x: 5, y: -15, th: 35, lx: 25, ly: -20 };
    expect(Math.hypot(val("pose-frames", p, "gx") - 5, val("pose-frames", p, "gy") + 15)).toBeCloseTo(Math.hypot(25, 20), 9);
  });
});

describe("odometry · integración de encoders", () => {
  it("sin deslizamiento ni error de configuración, la estimación coincide con la realidad", () => {
    expect(val("odometry", { slip: 0, berr: 0, laps: 2 }, "dx")).toBeCloseTo(0, 9);
    expect(val("odometry", { slip: 0, berr: 0, laps: 2 }, "dth")).toBeCloseTo(0, 9);
  });
  it("una separación configurada 10 % mayor subestima cada giro: 360°/1.1 − 360° = −32.73° por vuelta", () => {
    expect(val("odometry", { slip: 0, berr: 10, laps: 1 }, "dth")).toBeCloseTo(-32.727273, 4);
  });
  it("el deslizamiento acumula error que crece con las vueltas", () => {
    expect(val("odometry", { slip: 3, laps: 4 }, "dx")).toBeGreaterThan(val("odometry", { slip: 3, laps: 1 }, "dx"));
  });
});

describe("distances · euclidiana y Manhattan", () => {
  it("(1,1) → (6,4): √34 y 8", () => {
    expect(val("distances", { x1: 1, y1: 1, x2: 6, y2: 4 }, "e")).toBeCloseTo(5.830952, 5);
    expect(val("distances", { x1: 1, y1: 1, x2: 6, y2: 4 }, "m")).toBe(8);
  });
});

describe("angles · normalización a (−180°, 180°]", () => {
  it("normaliza y convierte", () => {
    expect(val("angles", { th: 450 }, "norm")).toBe(90);
    expect(val("angles", { th: 450 }, "rad")).toBeCloseTo(7.853982, 5);
    expect(val("angles", { th: 450 }, "turns")).toBe(1);
    expect(val("angles", { th: -450 }, "norm")).toBe(-90);
    expect(val("angles", { th: -180 }, "norm")).toBe(180);
    expect(val("angles", { th: 540 }, "norm")).toBe(180);
  });
});

describe("normal-dist · regla 68–95–99.7", () => {
  it("probabilidades dentro de ±1σ, ±2σ y ±3σ", () => {
    expect(val("normal-dist", { mu: 0, sd: 1, a: 1 }, "p")).toBeCloseTo(68.27, 1);
    expect(val("normal-dist", { mu: 0, sd: 1, a: 2 }, "p")).toBeCloseTo(95.45, 1);
    expect(val("normal-dist", { mu: 0, sd: 1, a: 3 }, "p")).toBeCloseTo(99.73, 1);
  });
  it("un sesgo reduce la probabilidad de quedar dentro de la tolerancia", () => {
    expect(val("normal-dist", { mu: 1, sd: 1, a: 2 }, "p")).toBeLessThan(95.45);
  });
});

describe("error-accumulation · sistemático n·b, aleatorio σ√n", () => {
  it("esperados analíticos", () => {
    expect(val("error-accumulation", { steps: 40, sd: 3, bias: 1 }, "sys")).toBe(40);
    expect(val("error-accumulation", { steps: 40, sd: 3, bias: 1 }, "rand")).toBeCloseTo(18.973666, 5);
  });
  it("los 30 recorridos simulados concuerdan con la teoría", () => {
    // error estándar de la media: 18.97/√30 = 3.46 mm
    const p = { steps: 40, sd: 3, bias: 1 };
    expect(Math.abs(val("error-accumulation", p, "m") - 40)).toBeLessThan(4 * 3.46);
    expect(val("error-accumulation", p, "s")).toBeGreaterThan(18.97 * 0.6);
    expect(val("error-accumulation", p, "s")).toBeLessThan(18.97 * 1.4);
  });
});

describe("histogram-localization · filtro de histograma en un pasillo", () => {
  it("una sola lectura de pared deja 5 celdas candidatas con 0.85/(5·0.85 + 5·0.15) = 17 %", () => {
    expect(val("histogram-localization", { moves: 0, hit: 85 }, "pbest")).toBeCloseTo(17, 6);
  });
  it("con sensor confiable y 6 movimientos, la secuencia de paredes es única y localiza la celda real", () => {
    // Solo el inicio 0 produce 1,0,0,1,0,1,1 en el mapa cíclico [1,0,0,1,0,1,1,0,0,1]
    expect(val("histogram-localization", { moves: 6, hit: 99 }, "best")).toBe(6);
    expect(val("histogram-localization", { moves: 6, hit: 99 }, "truth")).toBe(6);
    expect(val("histogram-localization", { moves: 6, hit: 99 }, "pbest")).toBeGreaterThan(95);
  });
});

describe("data-structures · pila, cola, prioridad y conjunto", () => {
  // meter 5, meter 2, meter 8, sacar, meter 1, meter 9, sacar, sacar
  it("cada estructura saca en su orden", () => {
    expect(txt("data-structures", { kind: 0, step: 8 }, "out")).toBe("8, 9, 1");
    expect(txt("data-structures", { kind: 0, step: 8 }, "items")).toBe("5, 2");
    expect(txt("data-structures", { kind: 1, step: 8 }, "out")).toBe("5, 2, 8");
    expect(txt("data-structures", { kind: 1, step: 8 }, "items")).toBe("1, 9");
    expect(txt("data-structures", { kind: 2, step: 8 }, "out")).toBe("2, 1, 5");
    expect(txt("data-structures", { kind: 2, step: 8 }, "items")).toBe("8, 9");
  });
});

describe("maze-graph · el laberinto como grafo", () => {
  it("«Pasillos»: 32 nodos y 32 aristas; dos intersecciones y dos callejones", () => {
    expect(val("maze-graph", { map: 0, view: 0 }, "nodes")).toBe(32);
    expect(val("maze-graph", { map: 0, view: 0 }, "edges")).toBe(32);
    const degree = new Map<string, number>();
    for (let node = 0; node < 32; node++) {
      const label = txt("maze-graph", { map: 0, view: 0, node }, "sel")!.split(":")[0]!;
      degree.set(label, val("maze-graph", { map: 0, view: 0, node }, "degree"));
    }
    expect(degree.get("(3,7)")).toBe(3);
    expect(degree.get("(7,5)")).toBe(3);
    expect(degree.get("(1,7)")).toBe(1);
    expect(degree.get("(7,7)")).toBe(1);
    // Lema del apretón de manos: Σ grados = 2·aristas
    expect([...degree.values()].reduce((a, b) => a + b, 0)).toBe(64);
  });
  it("«Sala abierta»: 40 nodos y 61 aristas", () => {
    expect(val("maze-graph", { map: 3, view: 0 }, "nodes")).toBe(40);
    expect(val("maze-graph", { map: 3, view: 0 }, "edges")).toBe(61);
  });
});

describe("flood-fill · distancia de cada celda a la meta", () => {
  it("la distancia del inicio coincide con la búsqueda en anchura independiente", () => {
    expect(val("flood-fill", { map: 0, wave: 40 }, "startD")).toBe(16);
    expect(val("flood-fill", { map: 1, wave: 40 }, "startD")).toBe(8);
    expect(val("flood-fill", { map: 2, wave: 40 }, "startD")).toBe(10);
    expect(val("flood-fill", { map: 3, wave: 40 }, "startD")).toBe(12);
    expect(val("flood-fill", { map: 0, wave: 40 }, "reached")).toBe(32);
  });
  it("antes de que la ola llegue al inicio, no hay distancia", () => {
    expect(txt("flood-fill", { map: 0, wave: 15 }, "startD")).toBe("la ola aún no llega");
  });
});

describe("wall-follower · seguir una pared", () => {
  const adjacentFree = (map: number, cells: number[]) => {
    const g = parseMap(MAPS[map]!);
    for (let i = 1; i < cells.length; i++) {
      const [a, b] = [cells[i - 1]!, cells[i]!];
      const d = Math.abs((a % g.w) - (b % g.w)) + Math.abs(Math.floor(a / g.w) - Math.floor(b / g.w));
      expect(d, `paso ${i}`).toBeLessThanOrEqual(1);
      expect(g.wall[b]).toBe(false);
    }
  };
  it("cada movimiento va a una celda vecina libre y, si llega, termina en la meta", () => {
    for (const right of [true, false]) {
      const r = wallFollow(parseMap(MAPS[0]!), right);
      adjacentFree(0, r.cells);
      if (r.reached) expect(r.cells.at(-1)).toBe(parseMap(MAPS[0]!).goal);
    }
  });
  it("con la meta en una isla, ninguna mano llega: el robot entra en un ciclo", () => {
    for (const right of [true, false]) {
      const r = wallFollow(parseMap(MAPS[2]!), right);
      expect(r.reached).toBe(false);
      expect(r.loop).toBe(true);
    }
    expect(val("wall-follower", { map: 2, hand: 1, step: 120 }, "reached")).toBe(0);
  });
});

describe("spi-frame · modo 0, MSB primero", () => {
  const levels = (pts: { y: number }[], offset: number) => pts.filter((_, i) => i % 2 === 0).map((p) => Math.round((p.y - offset) * 10) / 10);
  const decode = (sck: number[], data: number[]) => {
    let byte = 0;
    for (let i = 1; i < sck.length; i++) if (sck[i - 1] === 0 && sck[i] === 1) byte = (byte << 1) | data[i]!;
    return byte;
  };
  it("se recuperan ambos bytes muestreando en el flanco de subida de SCK con CS en LOW", () => {
    const r = run("spi-frame", { mosi: 154, miso: 60, f: 1 });
    const [cs, sck, mosi, miso] = ["cs", "sck", "mosi", "miso"].map((id, k) => levels(r.series!.find((s) => s.id === id)!.points, [4.8, 3.2, 1.6, 0][k]!));
    expect(decode(sck!, mosi!)).toBe(154);
    expect(decode(sck!, miso!)).toBe(60);
    for (let i = 1; i < sck!.length; i++) if (sck![i - 1] === 0 && sck![i] === 1) expect(cs![i]).toBe(0);
  });
  it("8 bits a 1 MHz duran 8 µs: 125 kB/s", () => {
    expect(val("spi-frame", { f: 1 }, "t")).toBeCloseTo(8, 12);
    expect(val("spi-frame", { f: 1 }, "rate")).toBeCloseTo(125, 12);
    expect(val("spi-frame", { f: 4 }, "t")).toBeCloseTo(2, 12);
  });
});

describe("logic-levels · compatibilidad de niveles", () => {
  it("3.3 V no alcanza el VIH de 3.5 V; 5 V daña una entrada de 3.6 V máximos", () => {
    expect(val("logic-levels", { voh: 3.3, vih: 3.5, vmax: 5.5 }, "margin")).toBeCloseTo(-0.2, 9);
    expect(val("logic-levels", { voh: 3.3, vih: 3.5, vmax: 5.5 }, "recog")).toBe(0);
    expect(val("logic-levels", { voh: 5, vih: 2.3, vmax: 3.6 }, "safe")).toBe(0);
    expect(run("logic-levels", { voh: 3.3, vih: 2, vmax: 5.5 }).status).toBe("ok");
  });
});

describe("noise-signal · mitigación del ruido acoplado", () => {
  it("capacitor (÷4) y cableado (÷2) reducen la desviación exactamente ÷8 con el mismo ruido", () => {
    const none = val("noise-signal", { motor: 150, cap: 0, twist: 0 }, "dev");
    expect(val("noise-signal", { motor: 150, cap: 1, twist: 1 }, "dev")).toBeCloseTo(none / 8, 9);
    expect(val("noise-signal", { motor: 150, cap: 1, twist: 0 }, "dev")).toBeCloseTo(none / 4, 9);
  });
  it("cuentas del ADC = round(desviación/5 V·1023)", () => {
    const dev = val("noise-signal", { motor: 200 }, "dev");
    expect(val("noise-signal", { motor: 200 }, "counts")).toBe(Math.round((dev / 1000 / 5) * 1023));
  });
});
