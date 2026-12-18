/**
 * Matemáticas aplicadas, procesamiento de señales y control. Las simulaciones de control usan
 * una planta simple y explícita (motor de primer orden o error lateral de un seguidor) para
 * que cada efecto (P, I, D, saturación, retardo) se vea aislado.
 */
import { gaussian, mulberry32 } from "../random";
import { defineModel, flag, out, range, type Model, type Point } from "./types";

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

export const proportional = defineModel({
  id: "proportional",
  title: "Proporcionalidad: corrección según el error",
  visual: "plot",
  params: [
    { id: "k", label: "Constante de proporcionalidad", unit: "%/mm", min: 0.5, max: 5, step: 0.1, value: 2 },
    { id: "e", label: "Error de posición", unit: "mm", min: -20, max: 20, step: 1, value: 6 },
  ],
  formula: ["corrección = k · error", "doble error → doble corrección"],
  assumptions: "Relación lineal sin límites (la saturación se estudia después).",
  compute: ({ k, e }) => ({
    outputs: [out("c", "Corrección de velocidad", "%", k * e, 1)],
    series: [{ id: "line", label: "corrección vs error", xLabel: "error", xUnit: "mm", yLabel: "corrección", yUnit: "%", points: range(-20, 20, 41).map((x) => ({ x, y: k * x })) }],
  }),
});

export const mathFunction = defineModel({
  id: "math-function",
  title: "Funciones: modelar un sensor",
  visual: "plot",
  params: [
    { id: "kind", label: "Tipo de función", unit: "", min: 0, max: 2, step: 1, value: 0, choices: [{ value: 0, label: "Lineal: y = m·x + b" }, { value: 1, label: "Cuadrática: y = a·x²" }, { value: 2, label: "Inversa: y = a / x" }] },
    { id: "a", label: "Parámetro a (o m)", unit: "", min: -5, max: 5, step: 0.1, value: 2 },
    { id: "b", label: "Parámetro b", unit: "", min: -10, max: 10, step: 0.5, value: 1 },
    { id: "x", label: "Entrada x", unit: "", min: 0.5, max: 10, step: 0.5, value: 3 },
  ],
  formula: ["una función asigna a cada entrada exactamente una salida"],
  assumptions: "Dominio 0.5 ≤ x ≤ 10 para evitar dividir entre cero.",
  compute: ({ kind, a, b, x }) => {
    const f = (v: number) => (kind === 0 ? a * v + b : kind === 1 ? a * v * v : a / v);
    return { outputs: [out("y", "Salida y", "", f(x), 3)], series: [{ id: "f", label: "f(x)", xLabel: "x", xUnit: "", yLabel: "y", yUnit: "", points: range(0.5, 10, 39).map((v) => ({ x: v, y: f(v) })) }] };
  },
});

export const trig = defineModel({
  id: "trig",
  title: "Trigonometría: componentes y ángulos",
  visual: "pose",
  params: [
    { id: "d", label: "Distancia (hipotenusa)", unit: "cm", min: 1, max: 100, step: 1, value: 50 },
    { id: "th", label: "Ángulo", unit: "°", min: 0, max: 90, step: 1, value: 30 },
  ],
  formula: ["x = d·cos θ", "y = d·sen θ", "θ = atan2(y, x)"],
  assumptions: "Triángulo rectángulo en un plano; los ángulos se miden desde el eje x en sentido antihorario.",
  compute: ({ d, th }) => {
    const r = (th * Math.PI) / 180;
    return { outputs: [out("x", "Cateto adyacente (x)", "cm", d * Math.cos(r), 2), out("y", "Cateto opuesto (y)", "cm", d * Math.sin(r), 2), out("tan", "tan θ", "", Math.tan(r), 3)], draw: { x: 0, y: 0, th: 0, px: d * Math.cos(r), py: d * Math.sin(r), scale: 100 } };
  },
});

export const vectors = defineModel({
  id: "vectors",
  title: "Vectores: sumar desplazamientos",
  visual: "pose",
  params: [
    { id: "a", label: "Primer tramo", unit: "cm", min: 0, max: 60, step: 1, value: 40 },
    { id: "tha", label: "Dirección del primer tramo", unit: "°", min: 0, max: 359, step: 1, value: 0 },
    { id: "b", label: "Segundo tramo", unit: "cm", min: 0, max: 60, step: 1, value: 30 },
    { id: "thb", label: "Dirección del segundo tramo", unit: "°", min: 0, max: 359, step: 1, value: 90 },
  ],
  formula: ["v = (|v|·cos θ, |v|·sen θ)", "R = a + b (componente a componente)", "|R| = √(Rx² + Ry²)"],
  assumptions: "Plano 2D; ángulos medidos desde el eje x.",
  compute: ({ a, tha, b, thb }) => {
    const ra = (tha * Math.PI) / 180;
    const rb = (thb * Math.PI) / 180;
    const rx = a * Math.cos(ra) + b * Math.cos(rb);
    const ry = a * Math.sin(ra) + b * Math.sin(rb);
    let ang = (Math.atan2(ry, rx) * 180) / Math.PI;
    if (ang < 0) ang += 360;
    return { outputs: [out("rx", "Rx", "cm", rx, 1), out("ry", "Ry", "cm", ry, 1), out("mag", "Distancia final |R|", "cm", Math.hypot(rx, ry), 1), out("ang", "Dirección de R", "°", ang, 1)], draw: { x: 0, y: 0, th: 0, px: rx, py: ry, mx: a * Math.cos(ra), my: a * Math.sin(ra), scale: 120 } };
  },
});

export const statistics = defineModel({
  id: "statistics",
  title: "Estadística descriptiva de lecturas",
  visual: "scatter",
  params: [
    { id: "n", label: "Lecturas", unit: "", min: 5, max: 200, step: 5, value: 40 },
    { id: "sd", label: "Ruido (σ)", unit: "cuentas", min: 0, max: 40, step: 1, value: 10 },
    { id: "spikes", label: "Lecturas falsas (picos)", unit: "%", min: 0, max: 20, step: 1, value: 5 },
  ],
  formula: ["media = Σx / n", "mediana = valor central ordenado", "σ = √(Σ(x − media)² / (n − 1))"],
  assumptions: "Datos simulados con semilla fija; valor verdadero 512. Los picos simulan lecturas falsas (p. ej. un eco perdido).",
  compute: ({ n, sd, spikes }) => {
    const rnd = mulberry32(11);
    const xs = Array.from({ length: n }, () => (rnd() < spikes / 100 ? 1023 : 512 + sd * gaussian(rnd, 1)));
    const m = mean(xs);
    const sorted = [...xs].sort((a, b) => a - b);
    const med = n % 2 ? sorted[(n - 1) / 2]! : (sorted[n / 2 - 1]! + sorted[n / 2]!) / 2;
    const s = Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / (n - 1));
    return { outputs: [out("mean", "Media", "", m, 1), out("median", "Mediana", "", med, 1), out("sd", "Desviación estándar", "", s, 1)], series: [{ id: "x", label: "lecturas", xLabel: "#", xUnit: "", yLabel: "lectura", yUnit: "", points: xs.map((y, i) => ({ x: i + 1, y })) }] };
  },
});

export const sampling = defineModel({
  id: "sampling",
  title: "Frecuencia de muestreo y aliasing",
  visual: "plot",
  params: [
    { id: "fs", label: "Frecuencia de muestreo", unit: "Hz", min: 2, max: 100, step: 1, value: 50 },
    { id: "f", label: "Frecuencia de la señal", unit: "Hz", min: 1, max: 20, step: 1, value: 4 },
  ],
  formula: ["Nyquist: fs > 2·f para no perder la forma", "si fs ≤ 2f, aparece una frecuencia falsa |f − k·fs|"],
  assumptions: "Señal senoidal pura; muestreo instantáneo.",
  compute: ({ fs, f }) => {
    const ts = range(0, 1, 400);
    const samples: Point[] = [];
    for (let t = 0; t <= 1 + 1e-9; t += 1 / fs) samples.push({ x: t, y: Math.sin(2 * Math.PI * f * t) });
    const k = Math.round(f / fs);
    const alias = Math.abs(f - k * fs);
    return {
      outputs: [out("nyq", "Frecuencia de Nyquist (fs/2)", "Hz", fs / 2, 1), flag("ok", "¿Muestreo suficiente?", fs > 2 * f, "Sí", "No: aliasing"), out("alias", "Frecuencia aparente", "Hz", fs > 2 * f ? f : alias, 1)],
      series: [{ id: "s", label: "señal real", xLabel: "t", xUnit: "s", yLabel: "y", yUnit: "", points: ts.map((t) => ({ x: t, y: Math.sin(2 * Math.PI * f * t) })), reference: true }, { id: "m", label: "muestras unidas", xLabel: "t", xUnit: "s", yLabel: "y", yUnit: "", points: samples }],
      status: fs > 2 * f ? "ok" : "bad",
    };
  },
});

function noisySignal(seed: number, sd: number, n = 200): number[] {
  const rnd = mulberry32(seed);
  return Array.from({ length: n }, (_, i) => (i < 100 ? 300 : 700) + sd * gaussian(rnd, 1));
}

export const movingAverage = defineModel({
  id: "moving-average",
  title: "Media móvil: menos ruido, más retraso",
  visual: "plot",
  params: [
    { id: "N", label: "Ventana (muestras)", unit: "", min: 1, max: 40, step: 1, value: 1 },
    { id: "sd", label: "Ruido de la señal", unit: "cuentas", min: 0, max: 80, step: 5, value: 40 },
  ],
  formula: ["y[k] = (x[k] + x[k−1] + … + x[k−N+1]) / N", "ruido ≈ σ/√N; retraso ≈ (N − 1)/2 muestras"],
  assumptions: "Datos simulados (semilla fija): escalón de 300 a 700 en la muestra 100.",
  compute: ({ N, sd }) => {
    const x = noisySignal(5, sd);
    const y = x.map((_, k) => {
      const w = x.slice(Math.max(0, k - N + 1), k + 1);
      return mean(w);
    });
    const tail = y.slice(150);
    const m = mean(tail);
    const resid = Math.sqrt(mean(tail.map((v) => (v - m) ** 2)));
    const cross = y.findIndex((v, k) => k >= 100 && v >= 500);
    return {
      outputs: [out("resid", "Ruido restante (σ)", "cuentas", resid, 1), out("delay", "Muestras hasta cruzar 500", "", cross >= 100 ? cross - 100 : 0, 0)],
      series: [{ id: "x", label: "señal con ruido", xLabel: "muestra", xUnit: "", yLabel: "valor", yUnit: "", points: x.map((v, i) => ({ x: i, y: v })), reference: true }, { id: "y", label: "media móvil", xLabel: "muestra", xUnit: "", yLabel: "valor", yUnit: "", points: y.map((v, i) => ({ x: i, y: v })) }],
    };
  },
});

export const lowPass = defineModel({
  id: "low-pass",
  title: "Filtrado exponencial (paso bajo)",
  visual: "plot",
  params: [
    { id: "a", label: "α (peso de la lectura nueva)", unit: "", min: 0.02, max: 1, step: 0.02, value: 1 },
    { id: "sd", label: "Ruido", unit: "cuentas", min: 0, max: 80, step: 5, value: 40 },
  ],
  formula: ["y[k] = α·x[k] + (1 − α)·y[k−1]"],
  assumptions: "Datos simulados (semilla fija); escalón en la muestra 100. Solo guarda un valor anterior (útil en microcontroladores).",
  compute: ({ a, sd }) => {
    const x = noisySignal(9, sd);
    const y: number[] = [];
    x.forEach((v, k) => y.push(k === 0 ? v : a * v + (1 - a) * y[k - 1]!));
    const tail = y.slice(150);
    const m = mean(tail);
    return {
      outputs: [out("resid", "Ruido restante (σ)", "cuentas", Math.sqrt(mean(tail.map((v) => (v - m) ** 2))), 1), out("delay", "Muestras hasta cruzar 500", "", Math.max(0, y.findIndex((v, k) => k >= 100 && v >= 500) - 100), 0)],
      series: [{ id: "x", label: "señal con ruido", xLabel: "muestra", xUnit: "", yLabel: "valor", yUnit: "", points: x.map((v, i) => ({ x: i, y: v })), reference: true }, { id: "y", label: "filtrada", xLabel: "muestra", xUnit: "", yLabel: "valor", yUnit: "", points: y.map((v, i) => ({ x: i, y: v })) }],
    };
  },
});

export const normalization = defineModel({
  id: "normalization",
  title: "Normalización min–max",
  visual: "bars",
  params: [
    { id: "minA", label: "Sensor A: mínimo medido", unit: "", min: 0, max: 500, step: 10, value: 100 },
    { id: "maxA", label: "Sensor A: máximo medido", unit: "", min: 500, max: 1023, step: 10, value: 900 },
    { id: "minB", label: "Sensor B: mínimo medido", unit: "", min: 0, max: 500, step: 10, value: 300 },
    { id: "maxB", label: "Sensor B: máximo medido", unit: "", min: 500, max: 1023, step: 10, value: 600 },
    { id: "frac", label: "Fracción sobre la línea (igual en ambos)", unit: "", min: 0, max: 1, step: 0.05, value: 0.5 },
  ],
  formula: ["n = (x − min) / (max − min)", "dos sensores distintos dan el mismo n en la misma situación"],
  assumptions: "Respuesta lineal entre el mínimo y el máximo calibrados.",
  compute: ({ minA, maxA, minB, maxB, frac }) => {
    const a = minA + frac * (maxA - minA);
    const b = minB + frac * (maxB - minB);
    return { outputs: [out("a", "Lectura cruda A", "", a, 0), out("b", "Lectura cruda B", "", b, 0), out("na", "A normalizada", "", (a - minA) / (maxA - minA), 3), out("nb", "B normalizada", "", (b - minB) / (maxB - minB), 3)] };
  },
});

// ---------------------------------------------------------------------------
// Control
// ---------------------------------------------------------------------------

export interface LoopResult {
  t: number[];
  y: number[];
  u: number[];
  e: number[];
  integ: number[];
  overshoot: number;
  settle: number;
  sse: number;
  saturated: number;
}

/**
 * Lazo cerrado sobre una planta de primer orden (velocidad de un motor):
 *   τ·dy/dt = −y + K·u,  u = salida del controlador recortada a ±uMax.
 * Controlador PID discreto con periodo dt y retardo de `delaySteps` muestras en la medición.
 */
export function simulateLoop(opts: { kind: "onoff" | "pid"; kp: number; ki: number; kd: number; sp: number; uMax: number; tau: number; gain: number; disturbance: number; delaySteps: number; T: number; dt?: number; hysteresis?: number }): LoopResult {
  const dt = opts.dt ?? 0.01;
  const n = Math.round(opts.T / dt);
  let y = 0;
  let integ = 0;
  let prevE = opts.sp;
  const hist: number[] = [];
  const res: LoopResult = { t: [], y: [], u: [], e: [], integ: [], overshoot: 0, settle: NaN, sse: 0, saturated: 0 };
  let lastU = 0;
  for (let k = 0; k <= n; k++) {
    hist.push(y);
    const meas = hist[Math.max(0, hist.length - 1 - opts.delaySteps)]!;
    const e = opts.sp - meas;
    let u: number;
    if (opts.kind === "onoff") {
      const h = opts.hysteresis ?? 0;
      u = e > h ? opts.uMax : e < -h ? -opts.uMax : lastU;
    } else {
      integ += e * dt;
      const d = k === 0 ? 0 : (e - prevE) / dt;
      u = opts.kp * e + opts.ki * integ + opts.kd * d;
    }
    const raw = u;
    u = Math.max(-opts.uMax, Math.min(opts.uMax, u));
    if (u !== raw) res.saturated++;
    lastU = u;
    prevE = e;
    const dist = k * dt >= opts.T / 2 ? opts.disturbance : 0;
    y += (dt / opts.tau) * (-y + opts.gain * u - dist);
    res.t.push(k * dt);
    res.y.push(y);
    res.u.push(u);
    res.e.push(e);
    res.integ.push(integ);
  }
  const peak = Math.max(...res.y);
  res.overshoot = opts.sp !== 0 ? Math.max(0, ((peak - opts.sp) / opts.sp) * 100) : 0;
  const band = 0.05 * Math.abs(opts.sp);
  let settleIdx = -1;
  const half = Math.floor(n / 2);
  for (let k = half; k >= 0; k--) {
    if (Math.abs(res.y[k]! - opts.sp) > band) {
      settleIdx = k + 1;
      break;
    }
  }
  res.settle = settleIdx >= 0 && settleIdx <= half ? res.t[settleIdx]! : settleIdx < 0 ? 0 : NaN;
  // Último estado antes de que actúe la carga (el paso k = half ya la incluye).
  res.sse = opts.sp - res.y[Math.max(0, half - 1)]!;
  return res;
}

const thin = <T,>(xs: T[], every: number) => xs.filter((_, i) => i % every === 0);

function loopSeries(r: LoopResult, sp: number, extra: "u" | "e" | "integ" | null) {
  const pts = (ys: number[]) => thin(r.t.map((t, i) => ({ x: t, y: ys[i]! })), 4);
  const s = [
    { id: "y", label: "velocidad medida", xLabel: "t", xUnit: "s", yLabel: "y", yUnit: "rad/s", points: pts(r.y) },
    { id: "sp", label: "setpoint", xLabel: "t", xUnit: "s", yLabel: "y", yUnit: "rad/s", points: [{ x: 0, y: sp }, { x: r.t.at(-1)!, y: sp }], reference: true },
  ];
  if (extra === "u") s.push({ id: "u", label: "señal de control u", xLabel: "t", xUnit: "s", yLabel: "u", yUnit: "%", points: pts(r.u) });
  if (extra === "e") s.push({ id: "e", label: "error", xLabel: "t", xUnit: "s", yLabel: "e", yUnit: "rad/s", points: pts(r.e) });
  if (extra === "integ") s.push({ id: "i", label: "error acumulado ∫e dt", xLabel: "t", xUnit: "s", yLabel: "∫e", yUnit: "rad", points: pts(r.integ) });
  return s;
}

const loopNote =
  "Planta de primer orden de ejemplo (velocidad de un motor, τ = 0.3 s, ganancia 1 (rad/s)/%) y PID discreto a 100 Hz. A la mitad del tiempo se agrega una carga que frena al motor. No representa un motor comercial concreto: sirve para comparar estrategias.";

const loopMetrics = (r: LoopResult) => [
  out("overshoot", "Sobrepaso", "%", r.overshoot, 1),
  out("settle", "Tiempo de establecimiento (±5 %)", "s", Number.isFinite(r.settle) ? r.settle : 0, 2, Number.isFinite(r.settle) ? {} : { text: "no se establece" }),
  out("sse", "Error al final de la 1.ª mitad", "rad/s", r.sse, 2),
  out("endErr", "Error al final (con carga)", "rad/s", r.e.at(-1)!, 2),
];

export const setpointError = defineModel({
  id: "setpoint-error",
  title: "Setpoint y error de control",
  visual: "plot",
  params: [
    { id: "sp", label: "Setpoint (velocidad deseada)", unit: "rad/s", min: 10, max: 80, step: 5, value: 40 },
    { id: "kp", label: "Kp", unit: "%/(rad/s)", min: 0.2, max: 10, step: 0.2, value: 2 },
  ],
  formula: ["e(t) = setpoint − medición", "u = Kp·e (control proporcional)"],
  assumptions: loopNote,
  compute: ({ sp, kp }) => {
    const r = simulateLoop({ kind: "pid", kp, ki: 0, kd: 0, sp, uMax: 100, tau: 0.3, gain: 1, disturbance: 0, delaySteps: 0, T: 3 });
    return { outputs: [out("e0", "Error inicial", "rad/s", r.e[0]!, 1), out("eEnd", "Error final", "rad/s", r.e.at(-1)!, 2)], series: loopSeries(r, sp, "e") };
  },
});

export const onOff = defineModel({
  id: "on-off",
  title: "Control ON/OFF con histéresis",
  visual: "plot",
  params: [
    { id: "h", label: "Histéresis", unit: "rad/s", min: 0, max: 10, step: 0.5, value: 0 },
    { id: "delay", label: "Retardo de la medición", unit: "ms", min: 0, max: 100, step: 10, value: 30 },
  ],
  formula: ["u = +máx si e > h; u = −máx si e < −h; si no, se mantiene"],
  assumptions: `${loopNote} Setpoint 40 rad/s, u = ±100 %.`,
  compute: ({ h, delay }) => {
    const r = simulateLoop({ kind: "onoff", kp: 0, ki: 0, kd: 0, sp: 40, uMax: 100, tau: 0.3, gain: 1, disturbance: 0, delaySteps: delay / 10, T: 3, hysteresis: h });
    const tail = r.y.slice(150);
    let switches = 0;
    for (let i = 1; i < r.u.length; i++) if (r.u[i] !== r.u[i - 1]) switches++;
    return { outputs: [out("amp", "Oscilación (pico a pico) tras 1.5 s", "rad/s", Math.max(...tail) - Math.min(...tail), 1), out("sw", "Conmutaciones del motor", "", switches, 0)], series: loopSeries(r, 40, "u") };
  },
});

export const pidLab = defineModel({
  id: "pid-lab",
  title: "Control PID sobre la velocidad de un motor",
  visual: "plot",
  params: [
    { id: "kp", label: "Kp (proporcional)", unit: "", min: 0, max: 10, step: 0.1, value: 1 },
    { id: "ki", label: "Ki (integral)", unit: "", min: 0, max: 40, step: 0.5, value: 0 },
    { id: "kd", label: "Kd (derivativa)", unit: "", min: 0, max: 0.5, step: 0.01, value: 0 },
    { id: "dist", label: "Carga a la mitad", unit: "rad/s eq.", min: 0, max: 30, step: 5, value: 15 },
    { id: "delay", label: "Retardo de medición", unit: "ms", min: 0, max: 80, step: 10, value: 20 },
    { id: "uMax", label: "Límite del actuador (saturación)", unit: "%", min: 50, max: 400, step: 10, value: 100 },
  ],
  formula: ["u = Kp·e + Ki·∫e dt + Kd·de/dt", "u se recorta a ±límite (saturación)"],
  assumptions: `${loopNote} Setpoint 40 rad/s. Integración simple de Euler.`,
  compute: ({ kp, ki, kd, dist, delay, uMax }) => {
    const r = simulateLoop({ kind: "pid", kp, ki, kd, sp: 40, uMax, tau: 0.3, gain: 1, disturbance: dist, delaySteps: delay / 10, T: 4 });
    return { outputs: [...loopMetrics(r), out("sat", "Tiempo saturado", "%", (100 * r.saturated) / r.t.length, 0)], series: loopSeries(r, 40, "u") };
  },
});

export const integralLab = defineModel({
  id: "integral-lab",
  title: "Acción integral: eliminar el error persistente",
  visual: "plot",
  params: [
    { id: "ki", label: "Ki", unit: "", min: 0, max: 30, step: 0.5, value: 0 },
    { id: "dist", label: "Carga a la mitad", unit: "rad/s eq.", min: 0, max: 30, step: 5, value: 20 },
  ],
  formula: ["I = Ki·∫e dt: crece mientras quede error"],
  assumptions: `${loopNote} Kp fijo = 1, setpoint 40 rad/s.`,
  compute: ({ ki, dist }) => {
    const r = simulateLoop({ kind: "pid", kp: 1, ki, kd: 0, sp: 40, uMax: 400, tau: 0.3, gain: 1, disturbance: dist, delaySteps: 0, T: 4 });
    return { outputs: loopMetrics(r), series: loopSeries(r, 40, "integ") };
  },
});

export const derivativeLab = defineModel({
  id: "derivative-lab",
  title: "Acción derivativa: frenar antes de pasarse",
  visual: "plot",
  params: [
    { id: "kd", label: "Kd", unit: "", min: 0, max: 0.4, step: 0.01, value: 0 },
    { id: "noise", label: "Ruido de medición", unit: "rad/s", min: 0, max: 2, step: 0.1, value: 0 },
  ],
  formula: ["D = Kd·de/dt: se opone a cambios rápidos del error", "derivar amplifica el ruido"],
  assumptions: `${loopNote} Kp = 6 y retardo de 60 ms (oscila sin D). El ruido se agrega a la medición con semilla fija.`,
  compute: ({ kd, noise }) => {
    const rnd = mulberry32(21);
    const dt = 0.01;
    const sp = 40;
    let y = 0;
    let prevE = sp;
    const hist: number[] = [];
    const ys: Point[] = [];
    const us: Point[] = [];
    let peak = 0;
    let uVar = 0;
    for (let k = 0; k <= 300; k++) {
      hist.push(y);
      const meas = hist[Math.max(0, hist.length - 7)]! + noise * gaussian(rnd, 1);
      const e = sp - meas;
      const d = k === 0 ? 0 : (e - prevE) / dt;
      prevE = e;
      const u = Math.max(-400, Math.min(400, 6 * e + kd * d));
      if (k > 150) uVar += u * u;
      y += (dt / 0.3) * (-y + u);
      peak = Math.max(peak, y);
      if (k % 3 === 0) {
        ys.push({ x: k * dt, y });
        us.push({ x: k * dt, y: u });
      }
    }
    return {
      outputs: [out("over", "Sobrepaso", "%", Math.max(0, ((peak - sp) / sp) * 100), 1), out("urms", "Actividad del motor tras 1.5 s (RMS de u)", "%", Math.sqrt(uVar / 150), 0)],
      series: [{ id: "y", label: "medición", xLabel: "t", xUnit: "s", yLabel: "y", yUnit: "rad/s", points: ys }, { id: "sp", label: "setpoint", xLabel: "t", xUnit: "s", yLabel: "y", yUnit: "rad/s", points: [{ x: 0, y: sp }, { x: 3, y: sp }], reference: true }, { id: "u", label: "u", xLabel: "t", xUnit: "s", yLabel: "u", yUnit: "%", points: us }],
    };
  },
});

export const saturationLab = defineModel({
  id: "saturation-lab",
  title: "Saturación y acumulación de la integral (windup)",
  visual: "plot",
  params: [
    { id: "uMax", label: "Límite del actuador", unit: "%", min: 40, max: 200, step: 10, value: 50 },
    { id: "ki", label: "Ki", unit: "", min: 0, max: 30, step: 1, value: 15 },
  ],
  formula: ["u_real = clamp(u, −máx, máx)", "si la integral sigue creciendo mientras u está recortado, después se pasa del setpoint"],
  assumptions: `${loopNote} Kp = 1, setpoint 40 rad/s, sin anti-windup.`,
  compute: ({ uMax, ki }) => {
    const r = simulateLoop({ kind: "pid", kp: 1, ki, kd: 0, sp: 40, uMax, tau: 0.3, gain: 1, disturbance: 0, delaySteps: 0, T: 4 });
    return { outputs: [...loopMetrics(r), out("sat", "Tiempo saturado", "%", (100 * r.saturated) / r.t.length, 0), flag("reach", "¿Puede alcanzar el setpoint?", uMax >= 40, "Sí", "No: el motor no da más")], series: loopSeries(r, 40, "u") };
  },
});

export const stabilityLab = defineModel({
  id: "stability-lab",
  title: "Estabilidad: ganancia y retardo",
  visual: "plot",
  params: [
    { id: "kp", label: "Kp", unit: "", min: 0.5, max: 20, step: 0.5, value: 2 },
    { id: "delay", label: "Retardo", unit: "ms", min: 0, max: 150, step: 10, value: 50 },
  ],
  formula: ["un retardo en el lazo con mucha ganancia produce oscilaciones que crecen (inestable)"],
  assumptions: `${loopNote} Sin integral ni derivada, sin límite del actuador para que la inestabilidad se vea.`,
  compute: ({ kp, delay }) => {
    const r = simulateLoop({ kind: "pid", kp, ki: 0, kd: 0, sp: 40, uMax: 1e6, tau: 0.3, gain: 1, disturbance: 0, delaySteps: delay / 10, T: 3 });
    const a1 = Math.max(...r.e.slice(100, 150).map(Math.abs));
    const a2 = Math.max(...r.e.slice(250, 300).map(Math.abs));
    // Creciente, o ya enorme: con mucha ganancia la oscilación llega al tope numérico y deja de crecer, pero sigue siendo inestable.
    const growing = !Number.isFinite(a2) || a2 > 4 * 40 || (a2 > a1 * 1.05 && a2 > 1);
    const clip = (v: number) => Math.max(-200, Math.min(240, v));
    const s = loopSeries(r, 40, null).map((x) => ({ ...x, points: x.points.map((p) => ({ x: p.x, y: clip(p.y) })) }));
    return { outputs: [flag("stable", "Comportamiento", !growing, "Estable", "Inestable (oscilación creciente)"), out("ratio", "Amplitud final / amplitud intermedia", "", a1 > 0 ? a2 / a1 : 0, 2)], series: s, status: growing ? "bad" : "ok" };
  },
});

export const lateralError = defineModel({
  id: "lateral-error",
  title: "Error lateral de un seguidor de línea con control P",
  visual: "plot",
  params: [
    { id: "kp", label: "Kp", kids: "Fuerza de corrección", unit: "°/cm", min: 0, max: 30, step: 0.5, value: 5 },
    { id: "v", label: "Velocidad de avance", unit: "cm/s", min: 10, max: 60, step: 5, value: 30 },
    { id: "e0", label: "Desviación inicial", kids: "Qué tan lejos de la línea empieza", unit: "cm", min: -3, max: 3, step: 0.5, value: 2 },
    { id: "lag", label: "Distancia sensor–eje", unit: "cm", min: 0, max: 8, step: 1, value: 4 },
  ],
  formula: ["ẏ = v·sen ψ", "ψ = −Kp·e (el robot apunta hacia la línea)", "la medición se adelanta lag cm delante del eje"],
  assumptions: "Modelo cinemático simplificado de un robot diferencial sobre una recta; el giro es instantáneo hasta un máximo de 60°.",
  compute: ({ kp, v, e0, lag }) => {
    const dt = 0.01;
    let y = e0;
    let psi = 0;
    const pts: Point[] = [];
    let maxAfter = 0;
    for (let k = 0; k <= 400; k++) {
      const meas = y + lag * Math.sin(psi);
      const target = Math.max(-60, Math.min(60, -kp * meas)) * (Math.PI / 180);
      psi += (target - psi) * Math.min(1, (v / Math.max(1, lag + 2)) * dt);
      y += v * Math.sin(psi) * dt;
      if (k % 4 === 0) pts.push({ x: k * dt, y });
      if (k > 200) maxAfter = Math.max(maxAfter, Math.abs(y));
    }
    return { outputs: [out("final", "Desviación tras 4 s", "cm", y, 2, { kids: "Qué tan lejos de la línea termina" }), out("maxAfter", "Desviación máxima en los últimos 2 s", "cm", maxAfter, 2, { kids: "Lo más lejos que se fue al final" })], series: [{ id: "e", label: "error lateral", xLabel: "t", xUnit: "s", yLabel: "e", yUnit: "cm", points: pts }, { id: "z", label: "línea", xLabel: "t", xUnit: "s", yLabel: "e", yUnit: "cm", points: [{ x: 0, y: 0 }, { x: 4, y: 0 }], reference: true }] };
  },
});

export const latency = defineModel({
  id: "latency",
  title: "Latencia: actuar con información vieja",
  visual: "plot",
  params: [
    { id: "lat", label: "Latencia total (captura + proceso + envío)", unit: "ms", min: 0, max: 300, step: 10, value: 50 },
    { id: "v", label: "Velocidad del robot", unit: "cm/s", min: 5, max: 60, step: 5, value: 30 },
    { id: "fps", label: "Fotogramas por segundo", unit: "fps", min: 5, max: 90, step: 5, value: 30 },
  ],
  formula: ["distancia «a ciegas» = v · latencia", "tiempo entre decisiones = 1 / fps"],
  assumptions: "Velocidad constante; la latencia se suma a la espera del siguiente fotograma en el peor caso.",
  compute: ({ lat, v, fps }) => {
    const blind = (v * lat) / 1000;
    const frame = 1000 / fps;
    return { outputs: [out("blind", "Avance antes de reaccionar", "cm", blind, 1), out("frame", "Tiempo entre fotogramas", "ms", frame, 1), out("worst", "Peor caso (latencia + 1 fotograma)", "cm", (v * (lat + frame)) / 1000, 1)], series: [{ id: "d", label: "avance a ciegas vs latencia", xLabel: "latencia", xUnit: "ms", yLabel: "avance", yUnit: "cm", points: range(0, 300, 31).map((x) => ({ x, y: (v * x) / 1000 })) }] };
  },
});

export const CONTROL_MODELS: Model[] = [
  proportional,
  mathFunction,
  trig,
  vectors,
  statistics,
  sampling,
  movingAverage,
  lowPass,
  normalization,
  setpointError,
  onOff,
  pidLab,
  integralLab,
  derivativeLab,
  saturationLab,
  stabilityLab,
  lateralError,
  latency,
];
