import { describe, expect, it } from "vitest";
import { findSolution, goalMet, readModelLab, type GoalCondition } from "@/lib/lessons/model-goals";
import { getModel } from "@/lib/lessons/model-registry";
import { defaults } from "@/simulators/models";
import { correlateAt, filter2D, IMG_W, neighborhood, pixelAt, PRESETS, runConvolution, syntheticTrack, toOutput } from "@/simulators/workbench/convolution";
import { edgeCount, edgeIndex, edgeSegment, explorationRoute, isBoundary, MAZES, runSlam, wallAt, type Dir } from "@/simulators/workbench/grid-slam";
import { runKalman, steadyGain } from "@/simulators/workbench/kalman";
import { PID_SP, runPid, type PidOptions } from "@/simulators/workbench/pid";

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

describe("banco de convolución", () => {
  const img = [10, 20, 30, 40, 50, 60, 70, 80, 90];
  const preset = (id: string) => PRESETS.find((p) => p.id === id)!;

  it("el kernel identidad deja la imagen igual y el promedio de una zona pareja no la cambia", () => {
    const track = syntheticTrack();
    expect(filter2D(track, IMG_W, IMG_W, preset("identity").k, 1, 0)).toEqual(track);
    const flat = new Array(9).fill(120);
    expect(correlateAt(flat, 3, 3, 1, 1, preset("box").k, 9, 0)).toBeCloseTo(120, 9);
  });

  it("los rellenos de borde siguen a OpenCV: replicar, ceros y reflejar 101", () => {
    expect(pixelAt(img, 3, 3, -1, 0, 0)).toBe(10);
    expect(pixelAt(img, 3, 3, -1, 0, 1)).toBe(0);
    expect(pixelAt(img, 3, 3, -1, 0, 2)).toBe(20);
    expect(pixelAt(img, 3, 3, 3, 2, 2)).toBe(80);
    expect(neighborhood(img, 3, 3, 0, 0, 2)).toEqual([50, 40, 50, 20, 10, 20, 50, 40, 50]);
  });

  it("Sobel x responde con signo al borde: positivo de oscuro a claro, negativo de claro a oscuro", () => {
    const step = [0, 0, 255, 0, 0, 255, 0, 0, 255];
    expect(correlateAt(step, 3, 3, 1, 1, preset("sobel-x").k, 1, 0)).toBe(1020);
    const down = [255, 0, 0, 255, 0, 0, 255, 0, 0];
    expect(correlateAt(down, 3, 3, 1, 1, preset("sobel-x").k, 1, 0)).toBe(-1020);
    expect(toOutput(-1020, 0)).toBe(0);
    expect(toOutput(-1020, 1)).toBe(255);
    expect(toOutput(-1020, 2)).toBe(-1020);
  });

  it("para un kernel simétrico la correlación es igual a la convolución (kernel girado 180°)", () => {
    for (const p of PRESETS.filter((x) => ["box", "gauss", "laplace", "sharpen"].includes(x.id))) {
      const flipped = [...p.k].reverse();
      expect(correlateAt(img, 3, 3, 1, 1, flipped, p.div, 0)).toBeCloseTo(correlateAt(img, 3, 3, 1, 1, p.k, p.div, 0), 9);
    }
  });

  it("en la imagen sintética, uint8 borra el borde izquierdo de la línea y el valor absoluto lo recupera", () => {
    const sobel = { preset: preset("sobel-x").value, x: 2, y: 2, border: 0 };
    expect(runConvolution({ ...sobel, mode: 0 }).value).toBe(0);
    expect(runConvolution({ ...sobel, mode: 1 }).value).toBeGreaterThan(200);
    expect(runConvolution({ ...sobel, x: 6, mode: 0 }).value).toBeGreaterThan(200);
  });
});

describe("banco PID", () => {
  const base: PidOptions = { kp: 1, ki: 0, kd: 0, tf: 0, dOnMeas: 0, antiWindup: 0, uMax: 400, noise: 0, delay: 0, load: 0 };

  it("con solo P queda el error estacionario de una planta de primer orden: r/(1 + Kp)", () => {
    for (const kp of [1, 3]) expect(runPid({ ...base, kp }).sse).toBeCloseTo(PID_SP / (1 + kp), 1);
  });

  it("la integral elimina el error estacionario", () => {
    expect(Math.abs(runPid({ ...base, kp: 3, ki: 10 }).sse)).toBeLessThan(0.05);
  });

  it("derivar el error da el golpe derivativo Kd·Δe/Δt; derivar la medición lo evita", () => {
    const onError = runPid({ ...base, kp: 3, ki: 10, kd: 0.05 });
    expect(onError.kick).toBeCloseTo((0.05 * PID_SP) / 0.005, 6);
    // Al derivar la medición solo queda la aceleración real del motor, mucho menor que el salto del error.
    expect(runPid({ ...base, kp: 3, ki: 10, kd: 0.05, dOnMeas: 1 }).kick).toBeLessThan(onError.kick / 10);
  });

  it("con el actuador saturado, el anti-windup reduce el sobrepaso", () => {
    const sat = { ...base, kp: 2, ki: 20, uMax: 50 };
    expect(runPid(sat).overshoot).toBeGreaterThan(15);
    expect(runPid({ ...sat, antiWindup: 1 }).overshoot).toBeLessThan(5);
  });

  it("con ruido, filtrar la derivada baja la agitación del motor", () => {
    const noisy = { ...base, kp: 3, ki: 10, kd: 0.1, noise: 1, uMax: 100 };
    expect(runPid({ ...noisy, tf: 0.02 }).uRms).toBeLessThan(runPid(noisy).uRms / 3);
  });

  it("el reto de 2.4-016 pide D, derivar la medición y filtrar: sin cualquiera de las tres no se cumple", () => {
    const goal: GoalCondition[] = [["overshoot", null, 5], ["settle", 0.01, 0.3], ["dip", null, 3.5], ["kick", null, 25], ["uRms", null, 4]];
    const cfg = (show: string[], params: Record<string, number> = {}) => {
      const r = readModelLab({ model: "pid-bench", params: { noise: 0.3, delay: 0.06, ...params }, show, goal });
      if (!r.ok) throw new Error(r.error);
      return r.config;
    };
    expect(findSolution(cfg(["kp", "ki", "kd", "tf", "dOnMeas"]))).not.toBeNull();
    expect(findSolution(cfg(["kp", "ki"]), 20000)).toBeNull();
    expect(findSolution(cfg(["kp", "ki", "kd", "tf"]), 20000)).toBeNull();
    expect(findSolution(cfg(["kp", "ki", "kd"], { dOnMeas: 1 }), 20000)).toBeNull();
  }, 120_000);
});

describe("banco de Kalman", () => {
  it("la ganancia estacionaria resuelve la ecuación de Riccati escalar", () => {
    for (const [q, r] of [
      [1, 25],
      [0.5, 16],
      [3, 2],
    ] as const) {
      const k = steadyGain(q, r);
      const pPrior = (k * r) / (1 - k);
      const p = (1 - k) * pPrior;
      expect(p + q).toBeCloseTo(pPrior, 9);
    }
    expect(steadyGain(0.5, 16)).toBeCloseTo(0.162, 3);
  });

  it("la ganancia del filtro converge a la estacionaria", () => {
    const run = runKalman({ qTrue: 1, rTrue: 25, q: 1, r: 25, p0: 400, x0Err: 0, seed: 1 });
    expect(run.kFinal).toBeCloseTo(run.kInf, 4);
  });

  it("bien especificado, el filtro mejora al sensor y la posición real cae en ±2σ cerca de 95 % de las veces", () => {
    const runs = Array.from({ length: 30 }, (_, i) => runKalman({ qTrue: 1, rTrue: 25, q: 1, r: 25, p0: 25, x0Err: 0, seed: i + 1 }));
    expect(mean(runs.map((r) => r.rmseKf))).toBeLessThan(mean(runs.map((r) => r.rmseZ)));
    const cover = mean(runs.map((r) => r.cover));
    expect(cover).toBeGreaterThan(88);
    expect(cover).toBeLessThan(99.5);
  });

  it("si el filtro subestima el ruido del sensor, su banda ±2σ deja de cubrir la posición real", () => {
    const runs = Array.from({ length: 30 }, (_, i) => runKalman({ qTrue: 1, rTrue: 25, q: 1, r: 1, p0: 25, x0Err: 0, seed: i + 1 }));
    expect(mean(runs.map((r) => r.cover))).toBeLessThan(60);
  });
});

describe("banco de SLAM de cuadrícula", () => {
  it("las aristas y sus segmentos son consistentes, y el perímetro es pared", () => {
    for (const m of MAZES) {
      expect(m.walls.length).toBe(edgeCount(m.w, m.h));
      for (let y = 0; y < m.h; y++)
        for (let x = 0; x < m.w; x++) {
          const top = edgeSegment(m.w, m.h, edgeIndex(m.w, m.h, x, y, 0));
          expect(top).toEqual({ x1: x, y1: y, x2: x + 1, y2: y });
          const left = edgeSegment(m.w, m.h, edgeIndex(m.w, m.h, x, y, 3));
          expect(left).toEqual({ x1: x, y1: y, x2: x, y2: y + 1 });
          if (x + 1 < m.w) expect(edgeIndex(m.w, m.h, x, y, 1)).toBe(edgeIndex(m.w, m.h, x + 1, y, 3));
        }
      for (let e = 0; e < m.walls.length; e++) if (isBoundary(m.w, m.h, e)) expect(m.walls[e], `${m.id} arista ${e}`).toBe(true);
    }
  });

  it("el recorrido visita todas las celdas, no atraviesa paredes y vuelve al inicio", () => {
    const DX = [0, 1, 0, -1];
    const DY = [-1, 0, 1, 0];
    for (const m of MAZES) {
      let x = 0;
      let y = 0;
      let d: Dir = 2;
      const seen = new Set(["0,0"]);
      for (const a of explorationRoute(m)) {
        if (a === "L") d = ((d + 3) % 4) as Dir;
        else if (a === "R") d = ((d + 1) % 4) as Dir;
        else {
          expect(wallAt(m, x, y, d), `${m.id} (${x},${y}) ${d}`).toBe(false);
          x += DX[d]!;
          y += DY[d]!;
          seen.add(`${x},${y}`);
        }
      }
      expect(seen.size).toBe(m.w * m.h);
      expect([x, y]).toEqual([0, 0]);
    }
  });

  it("sin deslizamiento ni errores, odometría y SLAM reconstruyen el laberinto exacto", () => {
    for (const maze of [0, 1]) {
      const r = runSlam({ maze, slip: 0, sensorErr: 0, particles: 10, seed: 3 });
      expect([r.accSlam, r.accOdom, r.poseErrSlam, r.poseErrOdom]).toEqual([100, 100, 0, 0]);
    }
  });

  it("con deslizamiento, SLAM con 100 partículas supera a la odometría en mapa y en pose", () => {
    const runs = Array.from({ length: 12 }, (_, i) => runSlam({ maze: 0, slip: 0.15, sensorErr: 0.05, particles: 100, seed: i + 1 }));
    expect(mean(runs.map((r) => r.accSlam))).toBeGreaterThan(mean(runs.map((r) => r.accOdom)) + 15);
    expect(mean(runs.map((r) => r.poseErrSlam))).toBeLessThan(mean(runs.map((r) => r.poseErrOdom)) / 2);
  });

  it("el ensayo del reto de 3.5-025 falla con pocas partículas y se cumple con 100", () => {
    const m = getModel("grid-slam")!;
    const goal: GoalCondition[] = [["accSlam", 95, null], ["poseErrSlam", null, 0.3]];
    const at = (particles: number) => goalMet(m.compute({ ...defaults(m), slip: 0.2, sensorErr: 0.05, seed: 5, particles }), goal);
    expect([1, 10, 30].map(at)).toEqual([false, false, false]);
    expect(at(100)).toBe(true);
  });

  it("es reproducible: la misma semilla da el mismo ensayo", () => {
    const a = runSlam({ maze: 1, slip: 0.2, sensorErr: 0.05, particles: 30, seed: 9 });
    const b = runSlam({ maze: 1, slip: 0.2, sensorErr: 0.05, particles: 30, seed: 9 });
    expect(a.steps.map((s) => s.best)).toEqual(b.steps.map((s) => s.best));
  });
});
