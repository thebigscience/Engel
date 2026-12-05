/**
 * Modelos de los bancos de trabajo de las lecciones prioritarias. Cada uno envuelve una
 * simulación de simulators/workbench: la misma función alimenta la interfaz del banco y los
 * resultados con los que se califica el objetivo.
 */
import { BORDERS, DIVISORS, IMG_W, IMG_H, OUT_MODES, PRESETS, runConvolution } from "../workbench/convolution";
import { MAZES, runSlam } from "../workbench/grid-slam";
import { runKalman } from "../workbench/kalman";
import { runPid } from "../workbench/pid";
import { defineModel, flag, out, type Model } from "./types";

const kernelParam = (i: number) => ({ id: `k${i}` as const, label: `Peso ${i + 1}`, unit: "", min: -8, max: 8, step: 1, value: i === 4 ? 1 : 0 });

export const convolutionBench = defineModel({
  id: "conv-bench",
  title: "Banco de convolución 3×3",
  visual: "image",
  bench: "convolution",
  params: [
    { id: "preset", label: "Kernel", unit: "", min: 0, max: 7, step: 1, value: 1, choices: [{ value: 0, label: "Personalizado" }, ...PRESETS.map((p) => ({ value: p.value, label: p.label }))] },
    ...[0, 1, 2, 3, 4, 5, 6, 7, 8].map(kernelParam),
    { id: "div", label: "Divisor", unit: "", min: 1, max: 16, step: 1, value: 1, choices: DIVISORS.map((d) => ({ value: d, label: String(d) })) },
    { id: "x", label: "Columna del píxel", unit: "", min: 0, max: IMG_W - 1, step: 1, value: 2 },
    { id: "y", label: "Renglón del píxel", unit: "", min: 0, max: IMG_H - 1, step: 1, value: 2 },
    { id: "border", label: "Relleno en los bordes", unit: "", min: 0, max: 2, step: 1, value: 0, choices: BORDERS.map((b) => ({ value: b.value, label: b.label })) },
    { id: "mode", label: "Tipo de la imagen de salida", unit: "", min: 0, max: 2, step: 1, value: 0, choices: OUT_MODES.map((m) => ({ value: m.value, label: m.label })) },
  ],
  formula: ["g(x, y) = (1/divisor)·Σᵢ Σⱼ k(i, j)·f(x+i, y+j)", "salida uint8: recortar a 0–255; con valor absoluto: |g| recortado"],
  assumptions:
    "Imagen sintética de 12×12 (piso ≈ 200, línea ≈ 40, ruido de ±3 niveles con semilla fija). Se calcula como cv2.filter2D (correlación); con kernels simétricos es igual a la convolución.",
  compute: (p) => {
    const r = runConvolution(p);
    return {
      outputs: [
        out("value", "Resultado en el píxel", "niveles", r.value, 0),
        out("raw", "Suma ponderada ÷ divisor", "", r.rawValue, 2),
        out("gain", "Suma de los pesos ÷ divisor", "", r.gain, 3),
        out("edge", "Respuesta en el borde de la línea", "niveles", r.edge, 0),
        out("flat", "Respuesta en el piso liso", "niveles", r.flat, 0),
        out("clipped", "Píxeles recortados", "%", r.clipped, 0),
      ],
    };
  },
});

export const pidBench = defineModel({
  id: "pid-bench",
  title: "Banco PID de velocidad",
  visual: "plot",
  bench: "pid",
  params: [
    { id: "kp", label: "Kp", unit: "%/(rad/s)", min: 0, max: 10, step: 0.1, value: 1 },
    { id: "ki", label: "Ki", unit: "%/rad", min: 0, max: 40, step: 0.5, value: 0 },
    { id: "kd", label: "Kd", unit: "%·s/rad", min: 0, max: 0.5, step: 0.01, value: 0 },
    { id: "tf", label: "Filtro de la derivada (Tf)", unit: "s", min: 0, max: 0.1, step: 0.005, value: 0 },
    { id: "dOnMeas", label: "Derivar", unit: "", min: 0, max: 1, step: 1, value: 0, choices: [{ value: 0, label: "el error" }, { value: 1, label: "la medición" }] },
    { id: "antiWindup", label: "Anti-windup", unit: "", min: 0, max: 1, step: 1, value: 0, choices: [{ value: 0, label: "Sin protección" }, { value: 1, label: "Integración condicional" }] },
    { id: "uMax", label: "Límite del actuador", unit: "%", min: 50, max: 400, step: 10, value: 100 },
    { id: "noise", label: "Ruido de medición (σ)", unit: "rad/s", min: 0, max: 2, step: 0.1, value: 0 },
    { id: "delay", label: "Retardo de medición", unit: "s", min: 0, max: 0.08, step: 0.01, value: 0.02 },
    { id: "load", label: "Carga a los 2 s", unit: "rad/s eq.", min: 0, max: 30, step: 5, value: 15 },
  ],
  formula: [
    "u = Kp·e + Ki·∫e dt + Kd·d̂, con d̂ = de/dt o −dy/dt filtrada (Tf)",
    "u se recorta a ±límite; con anti-windup la integral se congela mientras satura hacia afuera",
    "planta: 0.3·ẏ = −y + u − carga",
  ],
  assumptions:
    "Motor de primer orden (τ = 0.3 s, ganancia 1), integración de Euler cada 5 ms, setpoint de 40 rad/s desde t = 0.1 s y carga constante a los 2 s. Ruido gaussiano con semilla fija. Sin fricción seca, zona muerta ni cuantización del encoder.",
  compute: (p) => {
    const r = runPid({ kp: p.kp, ki: p.ki, kd: p.kd, tf: p.tf, dOnMeas: p.dOnMeas, antiWindup: p.antiWindup, uMax: p.uMax, noise: p.noise, delay: p.delay, load: p.load });
    return {
      outputs: [
        out("overshoot", "Sobrepaso", "%", r.overshoot, 1),
        out("settle", "Tiempo de establecimiento (±5 %)", "s", r.settle, 2, Number.isFinite(r.settle) ? {} : { text: "no se establece" }),
        out("sse", "Error antes de la carga", "rad/s", r.sse, 2),
        out("dip", "Caída por la carga", "rad/s", r.dip, 1),
        out("kick", "Golpe derivativo al cambiar el setpoint", "%", r.kick, 0),
        out("sat", "Tiempo saturado", "%", r.saturated, 0),
        out("uRms", "Agitación del motor (σ de u)", "%", r.uRms, 1),
        out("iae", "Error acumulado (IAE)", "rad", r.iae, 2),
      ],
    };
  },
});

export const kalmanBench = defineModel({
  id: "kalman-bench",
  title: "Banco de filtro de Kalman 1D",
  visual: "plot",
  bench: "kalman",
  params: [
    { id: "qTrue", label: "Ruido real del movimiento (Q real)", unit: "cm²", min: 0.1, max: 4, step: 0.1, value: 1 },
    { id: "rTrue", label: "Ruido real del sensor (R real)", unit: "cm²", min: 1, max: 100, step: 1, value: 25 },
    { id: "q", label: "Q que supone el filtro", unit: "cm²", min: 0, max: 10, step: 0.1, value: 1 },
    { id: "r", label: "R que supone el filtro", unit: "cm²", min: 1, max: 200, step: 1, value: 1 },
    { id: "p0", label: "Incertidumbre inicial P₀", unit: "cm²", min: 1, max: 400, step: 1, value: 100 },
    { id: "x0Err", label: "Error de la posición inicial", unit: "cm", min: 0, max: 30, step: 1, value: 10 },
    { id: "seed", label: "Ensayo (semilla del ruido)", unit: "", min: 1, max: 20, step: 1, value: 4 },
  ],
  formula: ["x⁻ = x + v·Δt ; P⁻ = P + Q", "K = P⁻/(P⁻ + R) ; x = x⁻ + K·(z − x⁻) ; P = (1 − K)·P⁻"],
  assumptions:
    "Robot que avanza a 30 cm/s por un pasillo, 60 pasos de 0.1 s. El movimiento real tiene ruido Q real y el sensor ruido R real, gaussianos e independientes, con semilla fija. El filtro usa los Q y R que eliges; si no coinciden con los reales, deja de ser óptimo.",
  compute: (p) => {
    const r = runKalman({ qTrue: p.qTrue, rTrue: p.rTrue, q: p.q, r: p.r, p0: p.p0, x0Err: p.x0Err, seed: p.seed });
    return {
      outputs: [
        out("rmseKf", "Error del filtro (RMS)", "cm", r.rmseKf, 2),
        out("rmseZ", "Error usando solo el sensor (RMS)", "cm", r.rmseZ, 2),
        out("rmseDead", "Error usando solo la odometría (RMS)", "cm", r.rmseDead, 2),
        out("cover", "Pasos con la posición real dentro de ±2σ", "%", r.cover, 0),
        out("kFinal", "Ganancia K al final", "", r.kFinal, 3),
        out("kInf", "Ganancia estacionaria teórica", "", r.kInf, 3),
      ],
    };
  },
});

export const gridSlamBench = defineModel({
  id: "grid-slam",
  title: "SLAM de cuadrícula con filtro de partículas",
  visual: "grid",
  bench: "grid-slam",
  params: [
    { id: "maze", label: "Laberinto", unit: "", min: 0, max: MAZES.length - 1, step: 1, value: 0, choices: MAZES.map((m, i) => ({ value: i, label: m.label })) },
    { id: "slip", label: "Probabilidad de deslizamiento", unit: "", min: 0, max: 0.3, step: 0.05, value: 0.15 },
    { id: "sensorErr", label: "Probabilidad de error de cada lectura", unit: "", min: 0, max: 0.2, step: 0.01, value: 0.05 },
    { id: "particles", label: "Partículas", unit: "", min: 1, max: 300, step: 1, value: 1, choices: [1, 10, 30, 100, 300].map((n) => ({ value: n, label: String(n) })) },
    { id: "seed", label: "Ensayo (semilla)", unit: "", min: 1, max: 20, step: 1, value: 1 },
  ],
  formula: [
    "peso ∝ Π P(lectura | mapa de la partícula, pose de la partícula)",
    "mapa: log-odds por pared, l ← l ± ln((1 − ε)/ε)",
    "remuestreo sistemático cuando N_ef = 1/Σw² < N/2",
  ],
  assumptions:
    "Laberinto de 5×5 celdas, poses discretas (celda y orientación), giros exactos. El robot conoce el tamaño del laberinto y su celda inicial; el filtro conoce las probabilidades de deslizamiento y de error. No es un SLAM métrico con lidar ni con cámara.",
  compute: (p) => {
    const r = runSlam({ maze: p.maze, slip: p.slip, sensorErr: p.sensorErr, particles: p.particles, seed: p.seed });
    return {
      outputs: [
        out("accSlam", "Paredes correctas en el mapa SLAM", "%", r.accSlam, 0),
        out("accOdom", "Paredes correctas con solo odometría", "%", r.accOdom, 0),
        out("poseErrSlam", "Error medio de pose con SLAM", "celdas", r.poseErrSlam, 2),
        out("poseErrOdom", "Error medio de pose con solo odometría", "celdas", r.poseErrOdom, 2),
        out("slips", "Deslizamientos", "", r.slips, 0),
        out("resamples", "Remuestreos", "", r.resamples, 0),
        flag("closed", "Al volver al inicio, SLAM ubica bien al robot", r.finalErrSlam === 0, "sí", "no"),
      ],
    };
  },
});

export const WORKBENCH_MODELS: readonly Model[] = [convolutionBench, pidBench, kalmanBench, gridSlamBench];
