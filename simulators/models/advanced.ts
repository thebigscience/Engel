/**
 * Especializaciones y aprendizaje automático: brazos (cinemática directa e inversa),
 * mecanismos, periféricos, comunicación inalámbrica, clasificadores, una neurona y
 * aprendizaje por refuerzo. Cada cálculo se ejecuta de verdad sobre datos simulados con
 * semilla fija; nada es una animación pregrabada.
 */
import { gaussian, mulberry32 } from "../random";
import { defineModel, flag, out, range, type Point } from "./types";

const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;

export const armFK = defineModel({
  id: "arm-fk",
  title: "Brazo de 2 eslabones: cinemática directa",
  visual: "arm",
  params: [
    { id: "l1", label: "Eslabón 1", unit: "cm", min: 5, max: 20, step: 1, value: 12 },
    { id: "l2", label: "Eslabón 2", unit: "cm", min: 5, max: 20, step: 1, value: 10 },
    { id: "q1", label: "Articulación 1 (hombro)", unit: "°", min: -90, max: 180, step: 1, value: 45 },
    { id: "q2", label: "Articulación 2 (codo)", unit: "°", min: -150, max: 150, step: 1, value: 30 },
  ],
  formula: ["x = l1·cos q1 + l2·cos(q1 + q2)", "y = l1·sen q1 + l2·sen(q1 + q2)"],
  assumptions: "Brazo plano de 2 grados de libertad, eslabones rígidos, sin límites mecánicos ni colisiones.",
  compute: ({ l1, l2, q1, q2 }) => {
    const a = rad(q1);
    const b = rad(q1 + q2);
    const ex = l1 * Math.cos(a);
    const ey = l1 * Math.sin(a);
    return { outputs: [out("x", "Pinza: x", "cm", ex + l2 * Math.cos(b), 2), out("y", "Pinza: y", "cm", ey + l2 * Math.sin(b), 2), out("reach", "Alcance máximo", "cm", l1 + l2, 0)], draw: { l1, l2, q1: a, q2: rad(q2) } };
  },
});

export const armIK = defineModel({
  id: "arm-ik",
  title: "Brazo de 2 eslabones: cinemática inversa",
  visual: "arm",
  params: [
    { id: "tx", label: "Objetivo: x", unit: "cm", min: -20, max: 25, step: 0.5, value: 15 },
    { id: "ty", label: "Objetivo: y", unit: "cm", min: -10, max: 25, step: 0.5, value: 8 },
    { id: "elbow", label: "Solución", unit: "", min: -1, max: 1, step: 2, value: 1, choices: [{ value: 1, label: "Codo arriba" }, { value: -1, label: "Codo abajo" }] },
  ],
  formula: ["cos q2 = (x² + y² − l1² − l2²) / (2·l1·l2)", "q1 = atan2(y, x) − atan2(l2·sen q2, l1 + l2·cos q2)", "eslabones l1 = 12 cm, l2 = 10 cm"],
  assumptions: "Mismo brazo plano; si el objetivo está fuera del alcance (más lejos que l1 + l2 o más cerca que |l1 − l2|) no hay solución.",
  compute: ({ tx, ty, elbow }) => {
    const l1 = 12;
    const l2 = 10;
    const c2 = (tx * tx + ty * ty - l1 * l1 - l2 * l2) / (2 * l1 * l2);
    const reach = Math.abs(c2) <= 1;
    const q2 = reach ? -elbow * Math.acos(c2) : 0;
    const q1 = reach ? Math.atan2(ty, tx) - Math.atan2(l2 * Math.sin(q2), l1 + l2 * Math.cos(q2)) : Math.atan2(ty, tx);
    return {
      outputs: [flag("reach", "¿Alcanzable?", reach, "Sí", "No (fuera del alcance)"), out("q1", "Hombro", "°", reach ? deg(q1) : 0, 1), out("q2", "Codo", "°", reach ? deg(q2) : 0, 1)],
      draw: { l1, l2, q1, q2, tx, ty },
      status: reach ? "ok" : "bad",
    };
  },
});

export const dofCount = defineModel({
  id: "dof",
  title: "Grados de libertad de un mecanismo",
  visual: "bars",
  params: [
    { id: "rev", label: "Articulaciones giratorias", unit: "", min: 0, max: 6, step: 1, value: 2 },
    { id: "pri", label: "Articulaciones lineales", unit: "", min: 0, max: 3, step: 1, value: 0 },
    { id: "grip", label: "Pinza (abrir/cerrar)", unit: "", min: 0, max: 1, step: 1, value: 1 },
  ],
  formula: ["en un brazo en serie: GDL de posicionamiento = articulaciones giratorias + lineales", "para ubicar y orientar libremente en 3D se necesitan 6"],
  assumptions: "Cadena abierta (cada articulación agrega un movimiento independiente). La pinza es un actuador del efector, no cuenta para ubicarlo.",
  compute: ({ rev, pri, grip }) => {
    const dof = rev + pri;
    const msg = dof >= 6 ? "Puede ubicar y orientar la pinza libremente en el espacio." : dof >= 3 ? "Puede llegar a puntos en 3D, pero no con cualquier orientación." : dof === 2 ? "Se mueve en un plano." : "Movimiento muy limitado.";
    return { outputs: [out("dof", "Grados de libertad", "", dof, 0), out("act", "Actuadores totales", "", dof + grip, 0)], say: msg };
  },
});

export const stepper = defineModel({
  id: "stepper",
  title: "Motor paso a paso",
  visual: "bars",
  params: [
    { id: "spr", label: "Pasos por vuelta", unit: "", min: 48, max: 400, step: 1, value: 200, choices: [{ value: 48, label: "48 (7.5°)" }, { value: 200, label: "200 (1.8°)" }, { value: 400, label: "400 (0.9°)" }] },
    { id: "micro", label: "Micropasos", unit: "", min: 1, max: 16, step: 1, value: 1, choices: [1, 2, 4, 8, 16].map((v) => ({ value: v, label: `1/${v}` })) },
    { id: "angle", label: "Ángulo deseado", unit: "°", min: 0, max: 360, step: 1, value: 90 },
    { id: "pps", label: "Pulsos por segundo", unit: "Hz", min: 50, max: 4000, step: 50, value: 400 },
  ],
  formula: ["ángulo por pulso = 360° / (pasos · micropasos)", "pulsos = ángulo / ángulo por pulso", "rpm = pps · 60 / (pasos · micropasos)"],
  assumptions: "Sin pérdida de pasos (carga dentro del torque disponible). Los micropasos mejoran suavidad, pero su exactitud angular real es menor que la nominal.",
  compute: ({ spr, micro, angle, pps }) => {
    const per = 360 / (spr * micro);
    const pulses = Math.round(angle / per);
    return { outputs: [out("per", "Ángulo por pulso", "°", per, 4), out("pulses", "Pulsos necesarios", "", pulses, 0), out("real", "Ángulo logrado", "°", pulses * per, 3), out("rpm", "Velocidad", "rpm", (pps * 60) / (spr * micro), 1)] };
  },
});

export const pulley = defineModel({
  id: "pulley",
  title: "Transmisión por poleas y correa",
  visual: "gears",
  params: [
    { id: "d1", label: "Polea motriz", unit: "mm", min: 10, max: 80, step: 1, value: 20 },
    { id: "d2", label: "Polea conducida", unit: "mm", min: 10, max: 120, step: 1, value: 60 },
    { id: "rpm", label: "Velocidad del motor", unit: "rpm", min: 50, max: 3000, step: 50, value: 600 },
    { id: "C", label: "Distancia entre centros", unit: "mm", min: 50, max: 300, step: 5, value: 120 },
  ],
  formula: ["n2 = n1 · d1 / d2", "longitud de correa ≈ 2C + π(d1 + d2)/2 + (d2 − d1)²/(4C)"],
  assumptions: "Correa que no desliza (dentada) ni se estira.",
  compute: ({ d1, d2, rpm, C }) => {
    const L = 2 * C + (Math.PI * (d1 + d2)) / 2 + (d2 - d1) ** 2 / (4 * C);
    return { outputs: [out("n2", "Velocidad de salida", "rpm", (rpm * d1) / d2, 1), out("ratio", "Relación", ":1", d2 / d1, 2), out("L", "Longitud de correa", "mm", L, 1)], draw: { z1: d1, z2: d2, rpm } };
  },
});

export const fourBar = defineModel({
  id: "four-bar",
  title: "Mecanismo de cuatro barras (criterio de Grashof)",
  visual: "bars",
  params: [
    { id: "a", label: "Manivela (barra de entrada)", unit: "cm", min: 1, max: 20, step: 0.5, value: 3 },
    { id: "b", label: "Acoplador", unit: "cm", min: 1, max: 20, step: 0.5, value: 9 },
    { id: "c", label: "Balancín (barra de salida)", unit: "cm", min: 1, max: 20, step: 0.5, value: 7 },
    { id: "d", label: "Bancada (fija)", unit: "cm", min: 1, max: 20, step: 0.5, value: 8 },
  ],
  formula: ["Grashof: s + l ≤ p + q (s más corta, l más larga)", "si se cumple y la manivela es la más corta → manivela-balancín (gira completa)"],
  assumptions: "Barras rígidas en un plano; no se revisan colisiones.",
  compute: ({ a, b, c, d }) => {
    const L = [a, b, c, d].sort((x, y) => x - y);
    const grashof = L[0]! + L[3]! <= L[1]! + L[2]!;
    const kind = !grashof ? "sin rotación completa (triple balancín)" : a === L[0] ? "manivela-balancín: la entrada gira 360°" : d === L[0] ? "doble manivela" : "doble balancín";
    const closes = L[3]! < L[0]! + L[1]! + L[2]!;
    return { outputs: [flag("g", "¿Cumple Grashof?", grashof, "Sí", "No"), { id: "kind", label: "Tipo", unit: "", value: grashof ? 1 : 0, text: closes ? kind : "no se puede armar (una barra es demasiado larga)" }] };
  },
});

const NOTE_NAMES = ["Do", "Do#", "Re", "Re#", "Mi", "Fa", "Fa#", "Sol", "Sol#", "La", "La#", "Si"];

export const buzzer = defineModel({
  id: "buzzer",
  title: "Buzzer: frecuencia y notas",
  visual: "plot",
  params: [
    { id: "f", label: "Frecuencia", unit: "Hz", min: 100, max: 4000, step: 1, value: 440 },
    { id: "kind", label: "Tipo de buzzer", unit: "", min: 0, max: 1, step: 1, value: 0, choices: [{ value: 0, label: "Pasivo (tone() decide la frecuencia)" }, { value: 1, label: "Activo (oscilador interno: solo encender/apagar)" }] },
  ],
  formula: ["periodo = 1/f", "nota temperada: n = 12·log₂(f / 440) semitonos desde La4"],
  assumptions: "Onda cuadrada ideal. Un buzzer activo suena a su frecuencia propia, que no se controla con tone().",
  compute: ({ f, kind }) => {
    const n = Math.round(12 * Math.log2(f / 440));
    const name = NOTE_NAMES[(((n + 9) % 12) + 12) % 12]!;
    const octave = 4 + Math.floor((n + 9) / 12);
    const T = 1000 / f;
    const pts: Point[] = [];
    for (let k = 0; k < 3; k++) pts.push({ x: k * T, y: 1 }, { x: (k + 0.5) * T, y: 1 }, { x: (k + 0.5) * T, y: 0 }, { x: (k + 1) * T, y: 0 });
    return { outputs: [out("T", "Periodo", "ms", T, 3), { id: "note", label: "Nota más cercana", unit: "", value: n, text: kind ? "(el activo no cambia de nota)" : `${name}${octave}` }], series: [{ id: "s", label: "señal", xLabel: "t", xUnit: "ms", yLabel: "nivel", yUnit: "", points: pts, step: true }] };
  },
});

export const dewPoint = defineModel({
  id: "env-sensor",
  title: "Sensores ambientales: temperatura, humedad y presión",
  visual: "bars",
  params: [
    { id: "T", label: "Temperatura", unit: "°C", min: -5, max: 40, step: 0.5, value: 24 },
    { id: "RH", label: "Humedad relativa", unit: "%", min: 5, max: 100, step: 1, value: 55 },
    { id: "P", label: "Presión medida", unit: "hPa", min: 700, max: 1050, step: 1, value: 1013 },
  ],
  formula: ["punto de rocío (Magnus): γ = ln(RH/100) + 17.62·T/(243.12 + T); Td = 243.12·γ/(17.62 − γ)", "altitud aproximada = 44330·(1 − (P/1013.25)^(1/5.255)) m"],
  assumptions: "Fórmulas aproximadas de uso general (Magnus; atmósfera estándar). La altitud por presión cambia con el clima: no es una medición absoluta.",
  compute: ({ T, RH, P }) => {
    const g = Math.log(RH / 100) + (17.62 * T) / (243.12 + T);
    const Td = (243.12 * g) / (17.62 - g);
    const alt = 44330 * (1 - Math.pow(P / 1013.25, 1 / 5.255));
    return { outputs: [out("Td", "Punto de rocío", "°C", Td, 1), out("alt", "Altitud estimada", "m", alt, 0)] };
  },
});

export const wireless = defineModel({
  id: "wireless",
  title: "Señal inalámbrica: distancia y obstáculos",
  visual: "plot",
  params: [
    { id: "d", label: "Distancia", unit: "m", min: 1, max: 100, step: 1, value: 10 },
    { id: "n", label: "Exponente del entorno", unit: "", min: 2, max: 4, step: 0.1, value: 3 },
    { id: "walls", label: "Paredes intermedias", unit: "", min: 0, max: 4, step: 1, value: 1 },
    { id: "sens", label: "Sensibilidad del receptor", unit: "dBm", min: -100, max: -70, step: 1, value: -90 },
  ],
  formula: ["RSSI(d) = RSSI(1 m) − 10·n·log₁₀(d) − pérdidas por paredes", "RSSI(1 m) de ejemplo = −40 dBm; pérdida por pared de ejemplo = 5 dB"],
  assumptions: "Modelo log-distancia ilustrativo: n ≈ 2 en espacio libre, mayor en interiores. Los valores reales dependen de antenas, potencia, banda (Wi-Fi y Bluetooth usan 2.4 GHz) e interferencias: se miden.",
  compute: ({ d, n, walls, sens }) => {
    const rssi = (x: number) => -40 - 10 * n * Math.log10(x) - 5 * walls;
    const r = rssi(d);
    return { outputs: [out("rssi", "Potencia recibida", "dBm", r, 1), out("margin", "Margen sobre la sensibilidad", "dB", r - sens, 1), flag("link", "¿Hay enlace?", r >= sens, "Sí", "No")], series: [{ id: "r", label: "RSSI", xLabel: "d", xUnit: "m", yLabel: "RSSI", yUnit: "dBm", points: range(1, 100, 50).map((x) => ({ x, y: rssi(x) })) }], status: r >= sens ? "ok" : "bad" };
  },
});

export const iotBudget = defineModel({
  id: "iot-budget",
  title: "IoT: datos y energía de un dispositivo conectado",
  visual: "bars",
  params: [
    { id: "period", label: "Enviar cada", unit: "s", min: 1, max: 600, step: 1, value: 10 },
    { id: "bytes", label: "Tamaño del mensaje", unit: "B", min: 10, max: 1000, step: 10, value: 100 },
    { id: "tx", label: "Energía por envío (radio encendida)", unit: "mJ", min: 1, max: 500, step: 1, value: 50 },
    { id: "sleep", label: "Consumo en reposo", unit: "mW", min: 0.01, max: 50, step: 0.01, value: 1 },
  ],
  formula: ["datos por día = mensajes·tamaño", "energía por día = mensajes·E_envío + P_reposo·86 400 s"],
  assumptions: "Valores de ejemplo: el consumo real de un ESP32 con Wi-Fi depende de la configuración y se mide.",
  compute: ({ period, bytes, tx, sleep }) => {
    const msgs = 86400 / period;
    const E = (msgs * tx) / 1000 + (sleep / 1000) * 86400;
    return { outputs: [out("msgs", "Mensajes por día", "", msgs, 0), out("data", "Datos por día", "kB", (msgs * bytes) / 1000, 1), out("E", "Energía por día", "J", E, 0), out("mAh", "Equivale a (a 3.7 V)", "mAh/día", (E / 3.7 / 3600) * 1000, 0)] };
  },
});

/** Datos 2D de dos clases (víctima / no víctima) generados con semilla fija. */
export function makeDataset(seed: number, n: number, sep: number): { x: number; y: number; label: 0 | 1 }[] {
  const rnd = mulberry32(seed);
  return Array.from({ length: n }, (_, i) => {
    const label = (i % 2) as 0 | 1;
    const cx = label ? 0.5 + sep / 2 : 0.5 - sep / 2;
    return { x: cx + 0.12 * gaussian(rnd, 1), y: (label ? 0.6 : 0.4) + 0.12 * gaussian(rnd, 1), label };
  });
}

export const knnClassifier = defineModel({
  id: "knn",
  title: "Clasificador por vecinos más cercanos y matriz de confusión",
  visual: "scatter",
  params: [
    { id: "k", label: "Vecinos (k)", unit: "", min: 1, max: 15, step: 2, value: 1 },
    { id: "train", label: "Ejemplos de entrenamiento", unit: "", min: 10, max: 120, step: 10, value: 20 },
    { id: "sep", label: "Separación entre clases (dificultad)", unit: "", min: 0, max: 0.5, step: 0.05, value: 0.2 },
  ],
  formula: ["predicción = clase mayoritaria entre los k ejemplos de entrenamiento más cercanos (distancia euclidiana)", "exactitud = (VP + VN) / total, sobre un conjunto de PRUEBA distinto"],
  assumptions: "Dataset educativo sintético (dos características normalizadas, p. ej. «proporción de rojo» y «redondez»), semilla fija. 100 ejemplos de prueba nunca vistos al entrenar.",
  compute: ({ k, train, sep }) => {
    const tr = makeDataset(101, train, sep);
    const te = makeDataset(202, 100, sep);
    let tp = 0;
    let tn = 0;
    let fp = 0;
    let fn = 0;
    for (const p of te) {
      const near = [...tr].sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y)).slice(0, k);
      const votes = near.reduce((s, q) => s + q.label, 0);
      const pred = votes * 2 > near.length ? 1 : 0;
      if (pred === 1 && p.label === 1) tp++;
      else if (pred === 0 && p.label === 0) tn++;
      else if (pred === 1) fp++;
      else fn++;
    }
    return {
      outputs: [out("acc", "Exactitud en prueba", "%", tp + tn, 0), out("tp", "Verdaderos positivos", "", tp, 0), out("fp", "Falsos positivos", "", fp, 0), out("fn", "Falsos negativos", "", fn, 0), out("tn", "Verdaderos negativos", "", tn, 0)],
      series: [
        { id: "c0", label: "entrenamiento: no víctima", xLabel: "característica 1", xUnit: "", yLabel: "característica 2", yUnit: "", points: tr.filter((p) => p.label === 0) },
        { id: "c1", label: "entrenamiento: víctima", xLabel: "característica 1", xUnit: "", yLabel: "característica 2", yUnit: "", points: tr.filter((p) => p.label === 1) },
      ],
    };
  },
});

export const thresholdClassifier = defineModel({
  id: "threshold-classifier",
  title: "Umbral de decisión: falsos positivos y falsos negativos",
  visual: "scatter",
  params: [{ id: "thr", label: "Umbral de «víctima»", unit: "", min: 0, max: 1, step: 0.02, value: 0.5 }],
  formula: ["predice víctima si característica 1 ≥ umbral", "bajar el umbral: menos falsos negativos, más falsos positivos"],
  assumptions: "Mismo dataset sintético de prueba (100 ejemplos, separación 0.2).",
  compute: ({ thr }) => {
    const te = makeDataset(202, 100, 0.2);
    let tp = 0;
    let tn = 0;
    let fp = 0;
    let fn = 0;
    for (const p of te) {
      const pred = p.x >= thr ? 1 : 0;
      if (pred && p.label) tp++;
      else if (!pred && !p.label) tn++;
      else if (pred) fp++;
      else fn++;
    }
    return {
      outputs: [out("tp", "VP", "", tp, 0), out("fp", "FP", "", fp, 0), out("fn", "FN", "", fn, 0), out("tn", "VN", "", tn, 0), out("recall", "Sensibilidad (VP/(VP+FN))", "%", (100 * tp) / (tp + fn || 1), 0), out("precision", "Precisión (VP/(VP+FP))", "%", (100 * tp) / (tp + fp || 1), 0)],
      series: [{ id: "c0", label: "no víctima", xLabel: "característica 1", xUnit: "", yLabel: "característica 2", yUnit: "", points: te.filter((p) => p.label === 0) }, { id: "c1", label: "víctima", xLabel: "característica 1", xUnit: "", yLabel: "característica 2", yUnit: "", points: te.filter((p) => p.label === 1) }, { id: "t", label: "umbral", xLabel: "", xUnit: "", yLabel: "", yUnit: "", points: [{ x: thr, y: 0 }, { x: thr, y: 1 }], reference: true }],
    };
  },
});

export const neuron = defineModel({
  id: "neuron",
  title: "Una neurona artificial",
  visual: "bars",
  params: [
    { id: "x1", label: "Entrada 1: sensor izquierdo (0–1)", unit: "", min: 0, max: 1, step: 0.1, value: 1 },
    { id: "x2", label: "Entrada 2: sensor derecho (0–1)", unit: "", min: 0, max: 1, step: 0.1, value: 0 },
    { id: "w1", label: "Peso 1", unit: "", min: -5, max: 5, step: 0.1, value: 2 },
    { id: "w2", label: "Peso 2", unit: "", min: -5, max: 5, step: 0.1, value: -2 },
    { id: "b", label: "Sesgo", unit: "", min: -5, max: 5, step: 0.1, value: 0 },
  ],
  formula: ["z = w1·x1 + w2·x2 + b", "salida = 1 / (1 + e^(−z)) (sigmoide)"],
  assumptions: "Una sola neurona: solo separa clases con una línea recta. Las redes apilan muchas en capas y aprenden los pesos con datos.",
  compute: ({ x1, x2, w1, w2, b }) => {
    const z = w1 * x1 + w2 * x2 + b;
    const y = 1 / (1 + Math.exp(-z));
    return { outputs: [out("z", "Suma ponderada z", "", z, 2), out("y", "Salida", "", y, 3), { id: "dec", label: "Decisión", unit: "", value: y >= 0.5 ? 1 : 0, text: y >= 0.5 ? "girar a la izquierda" : "girar a la derecha" }] };
  },
});

/** Q-learning tabular en un pasillo de 6 celdas (meta a la derecha, trampa a la izquierda). */
export const qLearning = defineModel({
  id: "q-learning",
  title: "Aprendizaje por refuerzo: Q-learning en un pasillo",
  visual: "plot",
  params: [
    { id: "episodes", label: "Episodios de práctica", unit: "", min: 0, max: 200, step: 10, value: 0 },
    { id: "alpha", label: "Tasa de aprendizaje α", unit: "", min: 0.05, max: 1, step: 0.05, value: 0.5 },
    { id: "gamma", label: "Descuento γ", unit: "", min: 0, max: 0.99, step: 0.01, value: 0.9 },
    { id: "eps", label: "Exploración ε", unit: "", min: 0, max: 1, step: 0.05, value: 0.2 },
  ],
  formula: ["Q(s,a) ← Q(s,a) + α·[r + γ·max Q(s′,·) − Q(s,a)]", "recompensa: +10 meta, −10 trampa, −1 por paso"],
  assumptions: "Pasillo de 6 celdas, inicio en la celda 2, trampa en 0, meta en 5; semilla fija. La política aprendida se prueba sin exploración.",
  compute: ({ episodes, alpha, gamma, eps }) => {
    const rnd = mulberry32(55);
    const Q = Array.from({ length: 6 }, () => [0, 0]);
    const rewards: Point[] = [];
    for (let e = 0; e < episodes; e++) {
      let s = 2;
      let total = 0;
      for (let t = 0; t < 30 && s !== 0 && s !== 5; t++) {
        const a = rnd() < eps ? (rnd() < 0.5 ? 0 : 1) : Q[s]![1]! > Q[s]![0]! ? 1 : Q[s]![1]! < Q[s]![0]! ? 0 : rnd() < 0.5 ? 0 : 1;
        const s2 = s + (a ? 1 : -1);
        const r = s2 === 5 ? 10 : s2 === 0 ? -10 : -1;
        const target = r + (s2 === 0 || s2 === 5 ? 0 : gamma * Math.max(...Q[s2]!));
        Q[s]![a] = Q[s]![a]! + alpha * (target - Q[s]![a]!);
        total += r;
        s = s2;
      }
      rewards.push({ x: e + 1, y: total });
    }
    let s = 2;
    let steps = 0;
    while (s !== 0 && s !== 5 && steps < 10) {
      s += Q[s]![1]! > Q[s]![0]! ? 1 : Q[s]![1]! < Q[s]![0]! ? -1 : -1;
      steps++;
    }
    const policy = Q.slice(1, 5).map((q) => (q[1]! > q[0]! ? "→" : q[1]! < q[0]! ? "←" : "?")).join(" ");
    return { outputs: [{ id: "policy", label: "Política aprendida (celdas 1–4)", unit: "", value: 0, text: policy }, flag("goal", "Con la política aprendida…", s === 5, "llega a la meta", "no llega a la meta")], series: [{ id: "r", label: "recompensa por episodio", xLabel: "episodio", xUnit: "", yLabel: "recompensa", yUnit: "", points: rewards.length ? rewards : [{ x: 0, y: 0 }] }], status: s === 5 ? "ok" : "warn" };
  },
});

export const multiRobot = defineModel({
  id: "multi-robot",
  title: "Robots colaborativos: repartir tareas",
  visual: "bars",
  params: [
    { id: "robots", label: "Robots", unit: "", min: 1, max: 4, step: 1, value: 1 },
    { id: "tasks", label: "Cajas por recoger", unit: "", min: 1, max: 20, step: 1, value: 12 },
    { id: "t", label: "Tiempo por caja", unit: "s", min: 5, max: 60, step: 5, value: 20 },
    { id: "wait", label: "Tiempo perdido por esperar a otro robot (por caja)", unit: "s", min: 0, max: 20, step: 1, value: 3 },
  ],
  formula: ["cajas por robot = ⌈cajas / robots⌉", "tiempo = cajas por robot · (t + espera·(robots − 1))"],
  assumptions: "Reparto equitativo; la espera crece con más robots compartiendo el espacio (modelo simple ilustrativo).",
  compute: ({ robots, tasks, t, wait }) => {
    const per = Math.ceil(tasks / robots);
    const T = per * (t + wait * (robots - 1));
    return { outputs: [out("per", "Cajas por robot", "", per, 0), out("T", "Tiempo total", "s", T, 0), out("speed", "Aceleración frente a un robot", "×", (tasks * t) / T, 2)] };
  },
});

export const twinCompare = defineModel({
  id: "digital-twin",
  title: "Gemelo digital: comparar el modelo con mediciones",
  visual: "plot",
  params: [
    { id: "kModel", label: "Constante del modelo del motor", unit: "(rad/s)/V", min: 5, max: 20, step: 0.5, value: 15 },
    { id: "tauModel", label: "Constante de tiempo del modelo", unit: "s", min: 0.05, max: 0.6, step: 0.01, value: 0.1 },
  ],
  formula: ["modelo: ω(t) = K·V·(1 − e^(−t/τ))", "error = mediciones − modelo (RMS)"],
  assumptions: "Las «mediciones» son datos SIMULADOS de un motor con K = 11 y τ = 0.25 s más ruido (semilla fija); en un gemelo real vendrían por telemetría del robot. Ajustar el modelo hasta que coincida es identificar el sistema.",
  compute: ({ kModel, tauModel }) => {
    const rnd = mulberry32(77);
    const V = 6;
    const ts = range(0, 1.5, 31);
    const meas = ts.map((t) => ({ x: t, y: 11 * V * (1 - Math.exp(-t / 0.25)) + 2 * gaussian(rnd, 1) }));
    const model = ts.map((t) => ({ x: t, y: kModel * V * (1 - Math.exp(-t / tauModel)) }));
    const rms = Math.sqrt(meas.reduce((a, p, i) => a + (p.y - model[i]!.y) ** 2, 0) / meas.length);
    return { outputs: [out("rms", "Error RMS", "rad/s", rms, 2), flag("fit", "Ajuste", rms < 4, "El gemelo representa al robot", "El modelo no coincide")], series: [{ id: "m", label: "mediciones (simuladas)", xLabel: "t", xUnit: "s", yLabel: "ω", yUnit: "rad/s", points: meas }, { id: "s", label: "modelo", xLabel: "t", xUnit: "s", yLabel: "ω", yUnit: "rad/s", points: model }] };
  },
});

export const sustainability = defineModel({
  id: "sustainability",
  title: "Sostenibilidad: comparar dos diseños",
  visual: "bars",
  params: [
    { id: "battery", label: "Baterías", unit: "", min: 0, max: 1, step: 1, value: 0, choices: [{ value: 0, label: "Pilas desechables AA" }, { value: 1, label: "Batería recargable" }] },
    { id: "runs", label: "Sesiones de práctica por año", unit: "", min: 10, max: 200, step: 10, value: 80 },
    { id: "plastic", label: "Masa impresa en PLA", unit: "g", min: 20, max: 500, step: 10, value: 150 },
    { id: "reprints", label: "Piezas que se reimprimen por roturas (% de la masa)", unit: "%", min: 0, max: 200, step: 10, value: 50 },
  ],
  formula: ["pilas desechadas = sesiones · pilas por sesión (4 AA cada 2 sesiones, ejemplo)", "plástico total = masa · (1 + reimpresiones)"],
  assumptions: "Cifras de uso ilustrativas para comparar decisiones, no un análisis de ciclo de vida. Las baterías y el plástico se reciclan en puntos de acopio.",
  compute: ({ battery, runs, plastic, reprints }) => {
    const cells = battery ? 0 : (runs / 2) * 4;
    return { outputs: [out("cells", "Pilas desechadas al año", "", cells, 0), out("plastic", "Plástico usado al año", "g", plastic * (1 + reprints / 100), 0)] };
  },
});

export const ADVANCED_MODELS = [armFK, armIK, dofCount, stepper, pulley, fourBar, buzzer, dewPoint, wireless, iotBudget, knnClassifier, thresholdClassifier, neuron, qLearning, multiRobot, twinCompare, sustainability];
