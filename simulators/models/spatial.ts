/**
 * Representación espacial, incertidumbre y estimación: poses, transformaciones, distancias,
 * probabilidad, odometría con error acumulado, filtro de Kalman 1D y localización por
 * histograma. Algoritmos exactos sobre datos simulados con semilla fija.
 */
import { gaussian, mulberry32 } from "../random";
import { defineModel, out, range, type Model, type Point } from "./types";

const rad = (d: number) => (d * Math.PI) / 180;

export const poseFrames = defineModel({
  id: "pose-frames",
  title: "Pose y coordenadas locales vs globales",
  visual: "pose",
  params: [
    { id: "x", label: "Robot: x global", unit: "cm", min: -60, max: 60, step: 5, value: 20 },
    { id: "y", label: "Robot: y global", unit: "cm", min: -60, max: 60, step: 5, value: 10 },
    { id: "th", label: "Robot: orientación θ", unit: "°", min: -180, max: 180, step: 5, value: 90 },
    { id: "lx", label: "Obstáculo visto por el robot: adelante", unit: "cm", min: 0, max: 60, step: 5, value: 30 },
    { id: "ly", label: "Obstáculo visto por el robot: a la izquierda", unit: "cm", min: -40, max: 40, step: 5, value: 0 },
  ],
  formula: ["pose = (x, y, θ)", "xg = x + lx·cos θ − ly·sen θ", "yg = y + lx·sen θ + ly·cos θ"],
  assumptions: "Plano 2D; el eje x local apunta hacia el frente del robot y el eje y local a su izquierda; θ se mide desde el eje x global en sentido antihorario.",
  compute: ({ x, y, th, lx, ly }) => {
    const t = rad(th);
    const gx = x + lx * Math.cos(t) - ly * Math.sin(t);
    const gy = y + lx * Math.sin(t) + ly * Math.cos(t);
    return { outputs: [out("gx", "Obstáculo: x global", "cm", gx, 1), out("gy", "Obstáculo: y global", "cm", gy, 1), out("thr", "θ en radianes", "rad", t, 3)], draw: { x, y, th: t, px: gx, py: gy, scale: 140 } };
  },
});

export const angles = defineModel({
  id: "angles",
  title: "Orientación: grados, radianes y normalización",
  visual: "pose",
  params: [
    { id: "th", label: "Ángulo acumulado tras varios giros", unit: "°", min: -720, max: 720, step: 15, value: 450 },
  ],
  formula: ["rad = grados · π / 180", "normalizar a (−180°, 180°]: θ − 360°·round(θ/360°)"],
  assumptions: "Ángulos en un plano 2D, medidos en sentido antihorario; la normalización deja el ángulo en (−180°, 180°].",
  compute: ({ th }) => {
    let n = th - 360 * Math.round(th / 360);
    if (n <= -180) n += 360;
    return { outputs: [out("rad", "En radianes", "rad", rad(th), 3), out("norm", "Normalizado", "°", n, 0), out("turns", "Vueltas completas", "", Math.trunc(th / 360), 0)], draw: { x: 0, y: 0, th: rad(n), scale: 80 } };
  },
});

export const distances = defineModel({
  id: "distances",
  title: "Distancia euclidiana y Manhattan",
  visual: "pose",
  params: [
    { id: "x1", label: "Celda A: columna", unit: "", min: 0, max: 9, step: 1, value: 1 },
    { id: "y1", label: "Celda A: fila", unit: "", min: 0, max: 9, step: 1, value: 1 },
    { id: "x2", label: "Celda B: columna", unit: "", min: 0, max: 9, step: 1, value: 6 },
    { id: "y2", label: "Celda B: fila", unit: "", min: 0, max: 9, step: 1, value: 4 },
  ],
  formula: ["euclidiana = √((x2 − x1)² + (y2 − y1)²)", "Manhattan = |x2 − x1| + |y2 − y1|"],
  assumptions: "Cuadrícula de celdas iguales. En un laberinto con paredes, la distancia real del camino puede ser mayor que ambas.",
  compute: ({ x1, y1, x2, y2 }) => ({
    outputs: [out("e", "Euclidiana", "celdas", Math.hypot(x2 - x1, y2 - y1), 2), out("m", "Manhattan", "celdas", Math.abs(x2 - x1) + Math.abs(y2 - y1), 0)],
    draw: { x: x1 * 10, y: y1 * 10, th: 0, px: x2 * 10, py: y2 * 10, mx: x2 * 10, my: y1 * 10, scale: 100 },
  }),
});

export const rotation = defineModel({
  id: "rotation",
  title: "Matriz de rotación",
  visual: "pose",
  params: [
    { id: "px", label: "Punto: x", unit: "cm", min: -40, max: 40, step: 5, value: 30 },
    { id: "py", label: "Punto: y", unit: "cm", min: -40, max: 40, step: 5, value: 0 },
    { id: "th", label: "Rotación", unit: "°", min: -180, max: 180, step: 5, value: 90 },
  ],
  formula: ["R(θ) = [[cos θ, −sen θ], [sen θ, cos θ]]", "p' = R(θ)·p", "rotar no cambia la distancia al origen"],
  assumptions: "Rotación alrededor del origen en el plano.",
  compute: ({ px, py, th }) => {
    const t = rad(th);
    const qx = Math.cos(t) * px - Math.sin(t) * py;
    const qy = Math.sin(t) * px + Math.cos(t) * py;
    return { outputs: [out("qx", "x rotado", "cm", qx, 2), out("qy", "y rotado", "cm", qy, 2), out("r0", "Distancia antes", "cm", Math.hypot(px, py), 2), out("r1", "Distancia después", "cm", Math.hypot(qx, qy), 2)], draw: { x: 0, y: 0, th: t, px: qx, py: qy, mx: px, my: py, scale: 100 } };
  },
});

export const normalDist = defineModel({
  id: "normal-dist",
  title: "Distribución normal del error",
  visual: "plot",
  params: [
    { id: "mu", label: "Media μ", unit: "cm", min: -5, max: 5, step: 0.5, value: 0 },
    { id: "sd", label: "Desviación σ", unit: "cm", min: 0.5, max: 5, step: 0.5, value: 1 },
    { id: "a", label: "Tolerancia ±", unit: "cm", min: 0.5, max: 10, step: 0.5, value: 2 },
  ],
  formula: ["f(x) = e^(−(x−μ)²/(2σ²)) / (σ√(2π))", "P(|x| ≤ a) = Φ((a−μ)/σ) − Φ((−a−μ)/σ)"],
  assumptions: "Error modelado como normal; los errores reales pueden tener sesgo o colas más largas.",
  compute: ({ mu, sd, a }) => {
    const erf = (x: number) => {
      const t = 1 / (1 + 0.3275911 * Math.abs(x));
      const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
      return x >= 0 ? y : -y;
    };
    const Phi = (z: number) => 0.5 * (1 + erf(z / Math.SQRT2));
    const p = Phi((a - mu) / sd) - Phi((-a - mu) / sd);
    return { outputs: [out("p", "Probabilidad de quedar dentro de ±a", "%", p * 100, 1)], series: [{ id: "f", label: "densidad", xLabel: "error", xUnit: "cm", yLabel: "f", yUnit: "1/cm", points: range(-12, 12, 121).map((x) => ({ x, y: Math.exp(-((x - mu) ** 2) / (2 * sd * sd)) / (sd * Math.sqrt(2 * Math.PI)) })) }] };
  },
});

export const sensorProbability = defineModel({
  id: "sensor-probability",
  title: "Probabilidad: ¿hay pared o fue un error del sensor?",
  visual: "bars",
  params: [
    { id: "prior", label: "Probabilidad previa de pared", unit: "%", min: 1, max: 99, step: 1, value: 50 },
    { id: "hit", label: "P(lee «pared» | hay pared)", unit: "%", min: 50, max: 99, step: 1, value: 90 },
    { id: "fa", label: "P(lee «pared» | no hay pared)", unit: "%", min: 1, max: 50, step: 1, value: 10 },
    { id: "k", label: "Lecturas seguidas que dicen «pared»", unit: "", min: 1, max: 5, step: 1, value: 1 },
  ],
  formula: ["Bayes: P(pared | lectura) = P(lectura | pared)·P(pared) / P(lectura)", "lecturas independientes: se aplica k veces"],
  assumptions: "Lecturas independientes entre sí (en la realidad, un mismo reflejo puede repetirse).",
  compute: ({ prior, hit, fa, k }) => {
    let p = prior / 100;
    for (let i = 0; i < k; i++) {
      const num = (hit / 100) * p;
      p = num / (num + (fa / 100) * (1 - p));
    }
    return { outputs: [out("post", "Probabilidad de pared tras las lecturas", "%", p * 100, 1)] };
  },
});

export const errorAccumulation = defineModel({
  id: "error-accumulation",
  title: "Acumulación de errores en un recorrido",
  visual: "plot",
  params: [
    { id: "steps", label: "Celdas recorridas", unit: "", min: 5, max: 100, step: 5, value: 40 },
    { id: "sd", label: "Error aleatorio por celda (σ)", unit: "mm", min: 0, max: 10, step: 0.5, value: 3 },
    { id: "bias", label: "Error sistemático por celda", unit: "mm", min: -5, max: 5, step: 0.5, value: 1 },
  ],
  formula: ["error sistemático total = n·b (crece lineal)", "error aleatorio total: σ_n = σ·√n (crece más lento)"],
  assumptions: "Errores por celda independientes; 30 recorridos simulados con semilla fija.",
  compute: ({ steps, sd, bias }) => {
    const rnd = mulberry32(17);
    const finals: number[] = [];
    const sample: Point[] = [];
    for (let r = 0; r < 30; r++) {
      let e = 0;
      for (let i = 1; i <= steps; i++) {
        e += bias + sd * gaussian(rnd, 1);
        if (r === 0) sample.push({ x: i, y: e });
      }
      finals.push(e);
    }
    const m = finals.reduce((a, b) => a + b, 0) / finals.length;
    const s = Math.sqrt(finals.reduce((a, b) => a + (b - m) ** 2, 0) / (finals.length - 1));
    return {
      outputs: [out("sys", "Error sistemático esperado", "mm", steps * bias, 1), out("rand", "σ esperada (σ·√n)", "mm", sd * Math.sqrt(steps), 1), out("m", "Media de 30 recorridos", "mm", m, 1), out("s", "σ de 30 recorridos", "mm", s, 1)],
      series: [{ id: "e", label: "error de un recorrido", xLabel: "celda", xUnit: "", yLabel: "error", yUnit: "mm", points: sample }, { id: "b", label: "solo sistemático", xLabel: "celda", xUnit: "", yLabel: "error", yUnit: "mm", points: [{ x: 0, y: 0 }, { x: steps, y: steps * bias }], reference: true }],
    };
  },
});

/** Odometría diferencial (dead reckoning) con deslizamiento y error de calibración. */
export const odometry = defineModel({
  id: "odometry",
  title: "Odometría y dead reckoning con deslizamiento",
  visual: "plot",
  params: [
    { id: "slip", label: "Deslizamiento en la rueda izquierda", unit: "%", min: 0, max: 10, step: 0.5, value: 0 },
    { id: "berr", label: "Error en la separación de ruedas configurada", unit: "%", min: -10, max: 10, step: 1, value: 0 },
    { id: "laps", label: "Vueltas a un cuadrado de 50 cm", unit: "", min: 1, max: 4, step: 1, value: 1 },
  ],
  formula: ["Δs = (ΔsR + ΔsL)/2", "Δθ = (ΔsR − ΔsL)/b", "x += Δs·cos θ, y += Δs·sen θ"],
  assumptions: "El robot real sigue un cuadrado perfecto; la odometría integra lo que dicen sus encoders. El deslizamiento hace que la rueda izquierda avance menos de lo que cuenta su encoder.",
  compute: ({ slip, berr, laps }) => {
    const b = 0.13;
    const bEst = b * (1 + berr / 100);
    const real: Point[] = [];
    const est: Point[] = [];
    let rx = 0;
    let ry = 0;
    let rth = 0;
    let ex = 0;
    let ey = 0;
    let eth = 0;
    const segs: [number, number][] = [];
    for (let l = 0; l < laps * 4; l++) {
      for (let i = 0; i < 20; i++) segs.push([0.025, 0.025]);
      for (let i = 0; i < 10; i++) segs.push([-(Math.PI / 2) * (b / 2) / 10, ((Math.PI / 2) * (b / 2)) / 10]);
    }
    for (const [dl, dr] of segs) {
      const realL = dl * (1 - slip / 100);
      const ds = (realL + dr) / 2;
      rth += (dr - realL) / b;
      rx += ds * Math.cos(rth);
      ry += ds * Math.sin(rth);
      const eds = (dl + dr) / 2;
      eth += (dr - dl) / bEst;
      ex += eds * Math.cos(eth);
      ey += eds * Math.sin(eth);
      real.push({ x: rx * 100, y: ry * 100 });
      est.push({ x: ex * 100, y: ey * 100 });
    }
    return {
      outputs: [out("dx", "Error final de posición", "cm", Math.hypot(ex - rx, ey - ry) * 100, 1), out("dth", "Error final de orientación", "°", ((eth - rth) * 180) / Math.PI, 1)],
      series: [{ id: "real", label: "trayectoria real", xLabel: "x", xUnit: "cm", yLabel: "y", yUnit: "cm", points: real, reference: true }, { id: "est", label: "lo que cree el robot", xLabel: "x", xUnit: "cm", yLabel: "y", yUnit: "cm", points: est }],
    };
  },
});

export const kalman1d = defineModel({
  id: "kalman-1d",
  title: "Filtro de Kalman en 1D: predecir y corregir",
  visual: "plot",
  params: [
    { id: "q", label: "Ruido del movimiento (Q)", unit: "cm²", min: 0.01, max: 5, step: 0.01, value: 0.5 },
    { id: "r", label: "Ruido del sensor (R)", unit: "cm²", min: 0.1, max: 50, step: 0.1, value: 16 },
  ],
  formula: ["predicción: x⁻ = x + u, P⁻ = P + Q", "ganancia: K = P⁻ / (P⁻ + R)", "corrección: x = x⁻ + K·(z − x⁻), P = (1 − K)·P⁻"],
  assumptions: "Datos simulados (semilla fija): el robot avanza 2 cm por paso con ruido real σ² = 0.5 y un sensor de distancia con ruido real σ² = 16. Q y R son lo que el filtro SUPONE; si no coinciden con la realidad, estima peor.",
  compute: ({ q, r }) => {
    const rnd = mulberry32(31);
    let truth = 0;
    let x = 0;
    let P = 1;
    const T: Point[] = [];
    const Z: Point[] = [];
    const X: Point[] = [];
    let se = 0;
    let sz = 0;
    let K = 0;
    for (let k = 1; k <= 50; k++) {
      truth += 2 + Math.sqrt(0.5) * gaussian(rnd, 1);
      const z = truth + 4 * gaussian(rnd, 1);
      x = x + 2;
      P = P + q;
      K = P / (P + r);
      x = x + K * (z - x);
      P = (1 - K) * P;
      T.push({ x: k, y: truth });
      Z.push({ x: k, y: z });
      X.push({ x: k, y: x });
      se += (x - truth) ** 2;
      sz += (z - truth) ** 2;
    }
    return {
      outputs: [out("ek", "Error RMS del filtro", "cm", Math.sqrt(se / 50), 2), out("ez", "Error RMS del sensor solo", "cm", Math.sqrt(sz / 50), 2), out("K", "Ganancia final K", "", K, 3)],
      series: [{ id: "z", label: "mediciones", xLabel: "paso", xUnit: "", yLabel: "posición", yUnit: "cm", points: Z }, { id: "x", label: "estimación", xLabel: "paso", xUnit: "", yLabel: "posición", yUnit: "cm", points: X }, { id: "t", label: "real", xLabel: "paso", xUnit: "", yLabel: "posición", yUnit: "cm", points: T, reference: true }],
    };
  },
});

/** Localización por histograma en un pasillo de celdas con paredes laterales conocidas. */
export const histogramLocalization = defineModel({
  id: "histogram-localization",
  title: "Localización con un mapa conocido (filtro de histograma)",
  visual: "plot",
  params: [
    { id: "moves", label: "Movimientos realizados", unit: "", min: 0, max: 6, step: 1, value: 0 },
    { id: "hit", label: "Confiabilidad del sensor de pared", unit: "%", min: 55, max: 99, step: 1, value: 85 },
  ],
  formula: ["medir: p(i) ∝ p(i)·P(lectura | celda i)", "moverse: la creencia se desplaza una celda", "normalizar para que Σp = 1"],
  assumptions: "Pasillo de 10 celdas con mapa de paredes conocido [1,0,0,1,0,1,1,0,0,1] (1 = pared a la derecha). El robot empieza en la celda 0 sin saberlo; se mueve sin error una celda por paso.",
  compute: ({ moves, hit }) => {
    const map = [1, 0, 0, 1, 0, 1, 1, 0, 0, 1];
    const n = map.length;
    let p = Array(n).fill(1 / n) as number[];
    const h = hit / 100;
    const sense = (pos: number) => {
      const z = map[pos]!;
      p = p.map((v, i) => v * (map[i] === z ? h : 1 - h));
      const s = p.reduce((a, b) => a + b, 0);
      p = p.map((v) => v / s);
    };
    sense(0);
    for (let m = 1; m <= moves; m++) {
      p = p.map((_, i) => p[(i - 1 + n) % n]!);
      sense(m % n);
    }
    const best = p.indexOf(Math.max(...p));
    return { outputs: [out("best", "Celda más probable", "", best, 0), out("pbest", "Su probabilidad", "%", p[best]! * 100, 1), out("truth", "Celda real", "", moves % n, 0)], series: [{ id: "p", label: "creencia", xLabel: "celda", xUnit: "", yLabel: "probabilidad", yUnit: "", points: p.map((v, i) => ({ x: i, y: v })) }] };
  },
});

export const SPATIAL_MODELS: Model[] = [poseFrames, angles, distances, rotation, normalDist, sensorProbability, errorAccumulation, odometry, kalman1d, histogramLocalization];
