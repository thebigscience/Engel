/**
 * Seguimiento de línea y comportamientos de Rescue Line sobre las pistas del simulador
 * (simulators/track.ts). Cinemática diferencial integrada con paso fijo; sensores que leen
 * la fracción de su mancha que cae sobre la cinta (misma función que la Arena).
 * Las pistas son escenarios de aprendizaje, no pistas oficiales de competencia.
 */
import { coverage } from "../line-follower";
import { gaussian, mulberry32 } from "../random";
import { TRACKS, nearestOnTrack, type Track, type TrackId } from "../track";
import { defineModel, flag, out, range, type Point } from "./types";

const TRACK_IDS: TrackId[] = ["ovalo", "curva-s", "curvas-cerradas"];
const TRACK_CHOICES = [
  { value: 0, label: "Óvalo" },
  { value: 1, label: "Curva en S" },
  { value: 2, label: "Curvas cerradas" },
  { value: 3, label: "Óvalo con un hueco (gap)", kids: "Óvalo con un hueco" },
];

export const ACTIONS = ["Adelante", "Girar a la izquierda", "Girar a la derecha", "Buscar (girar hacia donde la vio)", "Detener"];
const ACTION_CHOICES = ACTIONS.map((label, value) => ({ value, label }));

interface FollowOpts {
  track: Track;
  /** Rango de distancia a lo largo de la pista (m) donde no hay cinta. */
  gap?: [number, number];
  speed: number;
  sensors: number[];
  decide: (readings: boolean[], analog: number[], memory: { lastSide: number; t: number; lostFor: number }) => [number, number];
  maxTime: number;
  noise?: number;
  seed?: number;
  wheelBase?: number;
  /** Aceleración lateral máxima antes de derrapar (m/s²). */
  maxLatAcc?: number;
  /** Constante de tiempo de los motores (s); 0 = respuesta instantánea. */
  motorTau?: number;
}

export interface FollowResult {
  path: Point[];
  progress: number;
  time: number;
  maxDev: number;
  outcome: "vuelta completa" | "se salió" | "detenido" | "tiempo agotado" | "derrapó";
}

/** Integra el robot sobre la pista con una regla de decisión. */
export function follow(o: FollowOpts): FollowResult {
  const rnd = mulberry32(o.seed ?? 4);
  const L = o.wheelBase ?? 0.12;
  const ahead = 0.06;
  let { x, y, theta } = o.track.start;
  let near = 0;
  let travelled = 0;
  let maxDev = 0;
  const mem = { lastSide: 0, t: 0, lostFor: 0 };
  const path: Point[] = [{ x, y }];
  const dt = 0.01;
  let stillFor = 0;
  // Respuesta del motor de primer orden: la rueda tarda ~motorTau en alcanzar la orden.
  let wl = 0;
  let wr = 0;
  for (let t = 0; t < o.maxTime; t += dt) {
    mem.t = t;
    const cx = x + ahead * Math.cos(theta);
    const cy = y + ahead * Math.sin(theta);
    const analog = o.sensors.map((off) => {
      const sx = cx - off * Math.sin(theta);
      const sy = cy + off * Math.cos(theta);
      const n = nearestOnTrack(o.track, { x: sx, y: sy }, near, 40);
      const along = o.track.cumulative[n.index] ?? 0;
      const inGap = o.gap && along >= o.gap[0] && along <= o.gap[1];
      const c = inGap ? 0 : coverage(n.distance, o.track.tapeWidth, 0.004);
      return Math.min(1, Math.max(0, c + gaussian(rnd, o.noise ?? 0.03)));
    });
    const black = analog.map((a) => a > 0.5);
    const anyIdx = black.findIndex(Boolean);
    if (anyIdx >= 0) {
      mem.lastSide = Math.sign(o.sensors[anyIdx]!) || mem.lastSide;
      mem.lostFor = 0;
    } else mem.lostFor += dt;
    const [kl, kr] = o.decide(black, analog, mem);
    if (o.motorTau) {
      const a = Math.min(1, dt / o.motorTau);
      wl += (kl - wl) * a;
      wr += (kr - wr) * a;
    } else {
      wl = kl;
      wr = kr;
    }
    const vl = wl * o.speed;
    const vr = wr * o.speed;
    const v = (vl + vr) / 2;
    const w = (vr - vl) / L;
    x += v * Math.cos(theta) * dt;
    y += v * Math.sin(theta) * dt;
    theta += w * dt;
    travelled += Math.abs(v) * dt;
    stillFor = Math.abs(v) < 1e-6 && Math.abs(w) < 1e-6 ? stillFor + dt : 0;
    const pos = nearestOnTrack(o.track, { x, y }, near, 60);
    near = pos.index;
    maxDev = Math.max(maxDev, pos.distance);
    if (Math.round(t / dt) % 5 === 0) path.push({ x, y });
    const progress = (o.track.cumulative[near] ?? 0) / o.track.length;
    if (pos.distance > 0.15) return { path, progress, time: t, maxDev, outcome: "se salió" };
    if (o.maxLatAcc && Math.abs(v * w) > o.maxLatAcc) return { path, progress, time: t, maxDev, outcome: "derrapó" };
    if (stillFor > 1) return { path, progress, time: t, maxDev, outcome: "detenido" };
    if (progress > 0.97 && travelled > o.track.length * 0.9) return { path, progress: 1, time: t, maxDev, outcome: "vuelta completa" };
  }
  return {
    path,
    progress: (o.track.cumulative[near] ?? 0) / o.track.length,
    time: o.maxTime,
    maxDev,
    outcome: "tiempo agotado",
  };
}

const WHEELS: Record<number, [number, number]> = {
  0: [1, 1],
  1: [0, 1],
  2: [1, 0],
  4: [0, 0],
};
function wheelsFor(action: number, mem: { lastSide: number }): [number, number] {
  if (action === 3) return mem.lastSide >= 0 ? [-0.5, 0.5] : [0.5, -0.5];
  return WHEELS[action] ?? [0, 0];
}

function trackOf(id: number): { track: Track; gap?: [number, number] } {
  const track = TRACKS[TRACK_IDS[Math.min(id, 2)]!]();
  return id === 3 ? { track: TRACKS.ovalo(), gap: [0.5, 0.56] } : { track };
}

function drawOf(track: Track, r: FollowResult) {
  return {
    path: r.path.flatMap((p) => [p.x * 100, p.y * 100]),
    track: track.points.filter((_, i) => i % 4 === 0).flatMap((p) => [p.x * 100, p.y * 100]),
    heading: 0,
  };
}

export const ruleFollower = defineModel({
  id: "rule-follower",
  title: "Seguidor de línea con reglas (2 o 3 sensores)",
  visual: "robot-path",
  params: [
    {
      id: "n",
      label: "Sensores",
      unit: "",
      min: 2,
      max: 3,
      step: 1,
      value: 2,
      choices: [
        { value: 2, label: "2 (a los lados de la línea)" },
        { value: 3, label: "3 (izquierda, centro, derecha)" },
      ],
    },
    {
      id: "track",
      label: "Pista",
      unit: "",
      min: 0,
      max: 3,
      step: 1,
      value: 0,
      choices: TRACK_CHOICES,
    },
    {
      id: "v",
      label: "Velocidad",
      unit: "cm/s",
      min: 5,
      max: 50,
      step: 5,
      value: 20,
      kids: "Velocidad",
    },
    {
      id: "rNone",
      label: "Si NINGÚN sensor ve la línea",
      unit: "",
      min: 0,
      max: 4,
      step: 1,
      value: 0,
      choices: ACTION_CHOICES,
      kids: "Si no ve la línea",
    },
    {
      id: "rLeft",
      label: "Si la ve el sensor IZQUIERDO",
      unit: "",
      min: 0,
      max: 4,
      step: 1,
      value: 0,
      choices: ACTION_CHOICES,
      kids: "Si la ve el sensor izquierdo",
    },
    {
      id: "rRight",
      label: "Si la ve el sensor DERECHO",
      unit: "",
      min: 0,
      max: 4,
      step: 1,
      value: 0,
      choices: ACTION_CHOICES,
      kids: "Si la ve el sensor derecho",
    },
    {
      id: "rBoth",
      label: "Si la ven izquierdo y derecho",
      unit: "",
      min: 0,
      max: 4,
      step: 1,
      value: 0,
      choices: ACTION_CHOICES,
      kids: "Si la ven los dos",
    },
    {
      id: "rCenter",
      label: "Si solo la ve el CENTRAL (3 sensores)",
      unit: "",
      min: 0,
      max: 4,
      step: 1,
      value: 0,
      choices: ACTION_CHOICES,
      kids: "Si la ve el sensor del centro",
    },
  ],
  formula: ["cada ciclo: leer sensores → buscar la regla que coincide → mover las ruedas", "2 sensores: la línea pasa ENTRE ellos; 3 sensores: el central va SOBRE la línea"],
  assumptions:
    "Cinta de 1.9 cm; sensores a ±1.6 cm del centro y 6 cm delante del eje; «girar» frena una rueda y deja la otra; ruido de lectura pequeño. Se detiene la prueba si el robot se aleja 15 cm de la línea.",
  compute: ({ n, track: tid, v, rNone, rLeft, rRight, rBoth, rCenter }) => {
    const { track, gap } = trackOf(tid);
    const sensors = n === 2 ? [0.016, -0.016] : [0.016, 0, -0.016];
    const r = follow({
      track,
      gap,
      speed: v / 100,
      sensors,
      maxTime: 60,
      decide: (b, _a, mem) => {
        const left = b[0]!;
        const right = b[b.length - 1]!;
        const center = n === 3 ? b[1]! : false;
        let action = rNone;
        if (left && right) action = rBoth;
        else if (left) action = rLeft;
        else if (right) action = rRight;
        else if (center) action = rCenter;
        return wheelsFor(action, mem);
      },
    });
    const done = r.outcome === "vuelta completa";
    return {
      outputs: [
        out("progress", "Recorrido completado", "%", r.progress * 100, 0, {
          kids: "Cuánto avanzó",
        }),
        {
          id: "outcome",
          label: "Resultado",
          unit: "",
          value: done ? 1 : 0,
          text: r.outcome,
          kids: "¿Qué pasó?",
        },
        out("time", "Tiempo", "s", r.time, 1),
        out("maxDev", "Desviación máxima", "cm", r.maxDev * 100, 1),
      ],
      draw: drawOf(track, r),
      status: done ? "ok" : r.progress > 0.5 ? "warn" : "bad",
    };
  },
});

export const openClosed = defineModel({
  id: "open-closed",
  title: "Lazo abierto contra lazo cerrado",
  visual: "plot",
  params: [
    {
      id: "mode",
      label: "Control",
      unit: "",
      min: 0,
      max: 1,
      step: 1,
      value: 0,
      choices: [
        { value: 0, label: "Lazo abierto (solo tiempo)", kids: "Sin sensor: solo cuenta el tiempo" },
        { value: 1, label: "Lazo cerrado (corrige con el sensor)", kids: "Con sensor: se corrige solo" },
      ],
      kids: "Cómo se controla",
    },
    {
      id: "mismatch",
      label: "Diferencia entre motores",
      unit: "%",
      min: 0,
      max: 20,
      step: 1,
      value: 8,
      kids: "Un motor más débil",
    },
    {
      id: "d",
      label: "Distancia a recorrer",
      unit: "cm",
      min: 20,
      max: 200,
      step: 10,
      value: 100,
    },
  ],
  formula: ["abierto: ruedas al mismo PWM → el motor débil hace curvar al robot", "cerrado: corrección = k·(desvío medido) → el desvío se mantiene pequeño"],
  assumptions: "Velocidad 20 cm/s, separación de ruedas 12 cm, ganancia de corrección fija. Sin control, una diferencia de solo unos % entre motores ya desvía al robot.",
  compute: ({ mode, mismatch, d }) => {
    const v = 20;
    const b = 12;
    let x = 0;
    let y = 0;
    let th = 0;
    const pts: Point[] = [];
    const dt = 0.02;
    for (let t = 0; x < d && t < 30; t += dt) {
      const corr = mode ? 2.5 * y + 1.2 * th * 10 : 0;
      const vl = v * (1 - mismatch / 100) + corr;
      const vr = v - corr;
      th += ((vr - vl) / b) * dt;
      x += ((vl + vr) / 2) * Math.cos(th) * dt;
      y += ((vl + vr) / 2) * Math.sin(th) * dt;
      pts.push({ x, y });
    }
    return {
      outputs: [
        out("dev", "Desvío lateral al llegar", "cm", Math.abs(y), 1, {
          kids: "Qué tanto se desvió",
        }),
        flag("ok", "¿Termina a menos de 2 cm del camino?", Math.abs(y) < 2, "Sí", "No"),
      ],
      series: [
        {
          id: "p",
          label: "trayectoria",
          xLabel: "avance",
          xUnit: "cm",
          yLabel: "desvío",
          yUnit: "cm",
          points: pts,
        },
      ],
    };
  },
});

/** Constante de tiempo de un motorreductor TT con rueda (orden de 0.1 s). */
const TRIALS_MOTOR_TAU = 0.1;

export const trials = defineModel({
  id: "trials",
  title: "Pruebas experimentales: repetir y medir",
  visual: "scatter",
  params: [
    {
      id: "runs",
      label: "Repeticiones",
      unit: "",
      min: 1,
      max: 20,
      step: 1,
      value: 3,
      kids: "Cuántas veces probar",
    },
    {
      id: "v",
      label: "Velocidad",
      unit: "cm/s",
      min: 10,
      max: 50,
      step: 5,
      value: 35,
      kids: "Velocidad",
    },
    {
      id: "noise",
      label: "Ruido de los sensores",
      kids: "Qué tanto se equivocan los sensores",
      unit: "%",
      min: 0,
      max: 20,
      step: 1,
      value: 8,
    },
  ],
  formula: ["tasa de éxito = vueltas completas / repeticiones", "una sola prueba no basta: el ruido cambia cada intento"],
  assumptions: "Seguidor de 3 sensores con reglas fijas en la pista de curvas cerradas y motores que tardan unos 0.1 s en responder; cada repetición usa otra semilla de ruido de los sensores, por eso los tiempos cambian. No modela derrapes ni baterías que se descargan.",
  compute: ({ runs, v, noise }) => {
    const pts: Point[] = [];
    let ok = 0;
    let tSum = 0;
    let tMin = Infinity;
    let tMax = 0;
    for (let k = 0; k < runs; k++) {
      const track = TRACKS["curvas-cerradas"]();
      const r = follow({
        track,
        speed: v / 100,
        sensors: [0.016, 0, -0.016],
        maxTime: 40,
        noise: noise / 100,
        seed: 100 + k,
        motorTau: TRIALS_MOTOR_TAU,
        decide: (b, _a, mem) => wheelsFor(b[0] ? 1 : b[2] ? 2 : b[1] ? 0 : 3, mem),
      });
      const done = r.outcome === "vuelta completa";
      if (done) {
        ok += 1;
        tSum += r.time;
        tMin = Math.min(tMin, r.time);
        tMax = Math.max(tMax, r.time);
      }
      pts.push({ x: k + 1, y: done ? r.time : 0 });
    }
    return {
      outputs: [
        out("rate", "Tasa de éxito", "%", (100 * ok) / runs, 0, {
          kids: "Veces que lo logró",
        }),
        out("ok", "Vueltas completas", "", ok, 0),
        out("mean", "Tiempo medio de las exitosas", "s", ok ? tSum / ok : 0, 1, { kids: "Tiempo promedio" }),
        out("spread", "Diferencia entre la vuelta más lenta y la más rápida", "s", ok ? tMax - tMin : 0, 2, { kids: "Diferencia entre intentos" }),
      ],
      series: [
        {
          id: "r",
          label: "tiempo por intento (0 = falló)",
          xLabel: "intento",
          xUnit: "",
          yLabel: "tiempo",
          yUnit: "s",
          points: pts,
        },
      ],
    };
  },
});

export const autoCalibration = defineModel({
  id: "auto-calibration",
  title: "Calibración automática: barrer y guardar mínimos y máximos",
  visual: "calibration",
  params: [
    {
      id: "sweep",
      label: "Amplitud del barrido",
      kids: "Qué tanto gira al calibrar",
      unit: "cm",
      min: 0.5,
      max: 6,
      step: 0.5,
      value: 1.5,
    },
    {
      id: "n",
      label: "Sensores del arreglo",
      unit: "",
      min: 3,
      max: 8,
      step: 1,
      value: 5,
      choices: [3, 5, 8].map((v) => ({ value: v, label: String(v) })),
    },
    {
      id: "ambient",
      label: "Luz ambiente",
      kids: "Luz del cuarto",
      unit: "%",
      min: 0,
      max: 40,
      step: 5,
      value: 10,
    },
  ],
  formula: [
    "durante el barrido: mín_i = menor lectura, máx_i = mayor lectura de cada sensor",
    "umbral_i = (mín_i + máx_i)/2; normalizado_i = (x − mín_i)/(máx_i − mín_i)",
    "válido si máx_i − mín_i supera un contraste mínimo (200 cuentas)",
  ],
  assumptions:
    "Separación entre sensores de 1.2 cm, cinta de 1.9 cm; el robot gira en su lugar para barrer de lado a lado. Lecturas de 10 bits donde negro = lectura alta; la luz ambiente sube todas las lecturas por igual.",
  compute: ({ sweep, n, ambient }) => {
    const spacing = 1.2;
    const offs = range(-((n - 1) / 2) * spacing, ((n - 1) / 2) * spacing, n);
    let valid = 0;
    let worst = 1023;
    const spans: number[] = [];
    for (const off of offs) {
      let mn = 1023;
      let mx = 0;
      for (const s of range(-sweep, sweep, 41)) {
        const c = coverage(Math.abs(off + s) / 100, 0.019, 0.004);
        const reading = Math.round(Math.min(1023, 120 + c * 760 + ambient * 4));
        mn = Math.min(mn, reading);
        mx = Math.max(mx, reading);
      }
      const span = mx - mn;
      spans.push(span);
      worst = Math.min(worst, span);
      if (span >= 200) valid++;
    }
    return {
      outputs: [
        out("valid", "Sensores bien calibrados", "", valid, 0),
        out("of", "de", "", n, 0),
        out("worst", "Contraste del peor sensor", "cuentas", worst, 0),
        flag("all", "¿Todos vieron blanco y negro?", valid === n, "Sí", "No: falta girar más al calibrar"),
      ],
      draw: { sweep, offs, spans },
    };
  },
});

export const INTERSECTIONS = ["Recta", "Curva suave a la izquierda", "Esquina de 90° a la izquierda", "Cruce en T", "Cruce en +", "Marcador verde a la izquierda"];

export const intersections = defineModel({
  id: "intersections",
  title: "Detección de intersecciones con un arreglo de 5 sensores",
  visual: "bars",
  params: [
    {
      id: "feature",
      label: "Lo que hay en la pista",
      unit: "",
      min: 0,
      max: 5,
      step: 1,
      value: 3,
      choices: INTERSECTIONS.map((label, value) => ({ value, label })),
    },
    {
      id: "k",
      label: "Regla: «es intersección» si ven negro al menos",
      unit: "sensores",
      min: 2,
      max: 5,
      step: 1,
      value: 2,
    },
    {
      id: "frames",
      label: "…durante ciclos seguidos",
      unit: "",
      min: 1,
      max: 6,
      step: 1,
      value: 1,
    },
  ],
  formula: [
    "patrón = qué sensores ven negro en cada ciclo",
    "detección = (sensores en negro ≥ k) durante N ciclos seguidos",
    "los marcadores verdes requieren un sensor de color: el TCRT5000 los ve como «oscuros»",
  ],
  assumptions: "Patrones sintéticos de 6 ciclos para cada situación. En una curva suave 2 sensores pueden ver negro un instante: por eso se exige persistencia.",
  compute: ({ feature, k, frames }) => {
    const P: Record<number, string[]> = {
      0: ["00100", "00100", "00100", "00100", "00100", "00100"],
      1: ["00100", "01100", "01100", "01000", "01100", "00100"],
      2: ["00100", "00100", "11100", "11100", "11000", "10000"],
      3: ["00100", "00100", "11111", "11111", "00000", "00000"],
      4: ["00100", "11111", "11111", "00100", "00100", "00100"],
      5: ["00100", "10100", "10100", "10100", "00100", "00100"],
    };
    const detect = (rows: string[]) => {
      let run = 0;
      for (const r of rows) {
        run = r.split("").filter((c) => c === "1").length >= k ? run + 1 : 0;
        if (run >= frames) return true;
      }
      return false;
    };
    const isInter = feature >= 2 && feature <= 4;
    const hit = detect(P[feature]!);
    const falsePos = [0, 1, 5].filter((f) => detect(P[f]!)).length;
    const missed = [2, 3, 4].filter((f) => !detect(P[f]!)).length;
    return {
      outputs: [
        {
          id: "pattern",
          label: "Patrones leídos (izq → der)",
          unit: "",
          value: 0,
          text: P[feature]!.join(" · "),
        },
        flag("hit", "Detección", hit, "Intersección", "Sin intersección", "neutral"),
        flag("right", "¿Acierta en esta situación?", hit === isInter, "Sí", "No"),
        out("fp", "Falsas alarmas (recta, curva, marcador)", "", falsePos, 0),
        out("miss", "Intersecciones no detectadas", "", missed, 0),
      ],
    };
  },
});

export const gapCrossing = defineModel({
  id: "gap-crossing",
  title: "Cruzar un hueco (gap) en la línea",
  visual: "plot",
  params: [
    {
      id: "gap",
      label: "Longitud del hueco",
      kids: "Qué tan largo es el hueco",
      unit: "cm",
      min: 5,
      max: 30,
      step: 1,
      value: 20,
    },
    {
      id: "head",
      label: "Error de orientación al entrar",
      unit: "°",
      min: 0,
      max: 15,
      step: 1,
      value: 6,
    },
    {
      id: "straight",
      label: "Tiempo yendo recto antes de buscar",
      kids: "Tiempo recto antes de buscar (1000 ms = 1 s)",
      unit: "ms",
      min: 0,
      max: 2000,
      step: 100,
      value: 500,
    },
    {
      id: "v",
      label: "Velocidad",
      unit: "cm/s",
      min: 10,
      max: 50,
      step: 5,
      value: 25,
    },
  ],
  formula: ["deriva lateral al final del hueco = L·tan(error de orientación)", "se reencuentra la línea si deriva ≤ alcance lateral del arreglo y el tiempo recto ≥ L/v"],
  assumptions: "Arreglo que alcanza ±2.5 cm a los lados de la línea; el robot avanza recto sin corregir dentro del hueco. Si empieza a buscar antes de cruzar, puede girar y salirse.",
  compute: ({ gap, head, straight, v }) => {
    const drift = gap * Math.tan((head * Math.PI) / 180);
    const need = (gap / v) * 1000;
    const reach = straight >= need;
    const ok = reach && drift <= 2.5;
    return {
      outputs: [
        out("drift", "Deriva al final del hueco", "cm", drift, 2),
        out("need", "Tiempo necesario para cruzarlo", "ms", need, 0, { kids: "Tiempo que necesita para cruzarlo" }),
        flag("ok", "Resultado", ok, "Reencuentra la línea", reach ? "Llega desviado: no la ve" : "Busca antes de tiempo"),
      ],
      series: [
        {
          id: "d",
          label: "deriva",
          xLabel: "avance dentro del hueco",
          xUnit: "cm",
          yLabel: "deriva",
          yUnit: "cm",
          points: range(0, gap, 20).map((s) => ({
            x: s,
            y: s * Math.tan((head * Math.PI) / 180),
          })),
        },
        {
          id: "lim",
          label: "alcance del arreglo",
          xLabel: "",
          xUnit: "",
          yLabel: "",
          yUnit: "",
          points: [
            { x: 0, y: 2.5 },
            { x: gap, y: 2.5 },
          ],
          reference: true,
        },
      ],
      status: ok ? "ok" : "bad",
    };
  },
});

export const obstacleStop = defineModel({
  id: "obstacle-stop",
  title: "Detectar un obstáculo a tiempo",
  visual: "bars",
  params: [
    {
      id: "v",
      label: "Velocidad",
      unit: "cm/s",
      min: 10,
      max: 60,
      step: 5,
      value: 40,
    },
    {
      id: "thr",
      label: "Distancia de reacción",
      unit: "cm",
      min: 3,
      max: 30,
      step: 1,
      value: 8,
    },
    {
      id: "rate",
      label: "Lecturas del ultrasónico por segundo",
      unit: "Hz",
      min: 5,
      max: 40,
      step: 1,
      value: 10,
    },
    {
      id: "dec",
      label: "Frenado",
      unit: "cm/s²",
      min: 50,
      max: 400,
      step: 25,
      value: 150,
    },
  ],
  formula: ["recorrido antes de notar = v / f (en el peor caso, una lectura completa)", "distancia de frenado = v² / (2·a)", "margen = umbral − v/f − v²/(2a)"],
  assumptions: "Obstáculo fijo justo enfrente, lectura exacta (sin ruido ni ángulo). El HC-SR04 necesita unos 60 ms entre disparos según su hoja de datos, lo que limita la frecuencia real a ~16 Hz.",
  compute: ({ v, thr, rate, dec }) => {
    const late = v / rate;
    const brake = (v * v) / (2 * dec);
    const margin = thr - late - brake;
    return {
      outputs: [
        out("late", "Avance hasta la siguiente lectura", "cm", late, 1),
        out("brake", "Distancia de frenado", "cm", brake, 1),
        out("margin", "Margen antes del choque", "cm", margin, 1),
        flag("safe", "Resultado", margin >= 0, "Se detiene a tiempo", "Choca"),
      ],
      status: margin >= 0 ? "ok" : "bad",
    };
  },
});

export const avoidManeuver = defineModel({
  id: "avoid-maneuver",
  title: "Rodear un obstáculo y volver a la línea",
  visual: "robot-path",
  params: [
    {
      id: "side",
      label: "Desplazamiento lateral",
      unit: "cm",
      min: 5,
      max: 30,
      step: 1,
      value: 12,
    },
    {
      id: "pass",
      label: "Avance paralelo",
      unit: "cm",
      min: 5,
      max: 40,
      step: 1,
      value: 20,
    },
    {
      id: "w",
      label: "Ancho del obstáculo",
      unit: "cm",
      min: 5,
      max: 20,
      step: 1,
      value: 10,
    },
    {
      id: "len",
      label: "Largo del obstáculo",
      unit: "cm",
      min: 5,
      max: 25,
      step: 1,
      value: 15,
    },
  ],
  formula: [
    "maniobra: girar 90°, avanzar lateral, girar −90°, avanzar paralelo, girar −90°, avanzar lateral, girar 90°",
    "libre si lateral > ancho/2 + medio robot + margen, y paralelo > largo + largo del robot",
  ],
  assumptions: "Robot de 14 cm de ancho y 16 cm de largo, giros en el lugar exactos, obstáculo centrado sobre la línea y a 10 cm del frente al empezar. Margen de seguridad de 1 cm.",
  compute: ({ side, pass, w, len }) => {
    const pts: Point[] = [{ x: 0, y: 0 }];
    const legs: [number, number][] = [
      [0, side],
      [pass, 0],
      [0, -side],
      [10, 0],
    ];
    let x = 0;
    let y = 0;
    for (const [dx, dy] of legs) {
      for (let s = 1; s <= 10; s++) pts.push({ x: x + (dx * s) / 10, y: y + (dy * s) / 10 });
      x += dx;
      y += dy;
    }
    const clearSide = side >= w / 2 + 7 + 1;
    const clearPass = pass >= len + 16 + 1;
    const ok = clearSide && clearPass;
    return {
      outputs: [
        flag("side", "Pasa al lado sin tocar", clearSide, "Sí", "No: roza el obstáculo"),
        flag("pass", "Lo deja atrás antes de regresar", clearPass, "Sí", "No: regresa encima"),
        out("extra", "Distancia extra recorrida", "cm", 2 * side, 0),
        flag("ok", "Resultado", ok, "Rodeo correcto", "Choca"),
      ],
      draw: {
        path: pts.flatMap((p) => [p.x + 10, p.y]),
        heading: 0,
        box: [10 + 8, -w / 2, len, w],
      },
      status: ok ? "ok" : "bad",
    };
  },
});

export const rampDetect = defineModel({
  id: "ramp-detect",
  title: "Detectar una rampa con la inclinación de la IMU",
  visual: "plot",
  params: [
    {
      id: "thr",
      label: "Umbral de inclinación",
      unit: "°",
      min: 2,
      max: 20,
      step: 1,
      value: 4,
    },
    {
      id: "win",
      label: "Media móvil (muestras)",
      unit: "",
      min: 1,
      max: 20,
      step: 1,
      value: 1,
    },
    {
      id: "noise",
      label: "Vibración (ruido de la IMU)",
      unit: "°",
      min: 0,
      max: 6,
      step: 0.5,
      value: 3,
    },
  ],
  formula: ["pitch filtrado = promedio de las últimas N muestras", "rampa si pitch filtrado > umbral"],
  assumptions: "Rampa de 15° entre t = 2 s y t = 4 s, muestreo a 50 Hz, vibración gaussiana del chasis (semilla fija). Detección correcta: primera alarma dentro de la rampa y ninguna fuera de ella.",
  compute: ({ thr, win, noise }) => {
    const rnd = mulberry32(8);
    const raw: number[] = [];
    const filt: Point[] = [];
    let first = -1;
    let falseAlarms = 0;
    for (let i = 0; i < 300; i++) {
      const t = i / 50;
      raw.push((t >= 2 && t <= 4 ? 15 : 0) + gaussian(rnd, noise));
      const w = raw.slice(-win);
      const f = w.reduce((a, b) => a + b, 0) / w.length;
      filt.push({ x: t, y: f });
      if (f > thr) {
        if (t < 2 || t > 4.3) falseAlarms++;
        else if (first < 0) first = t;
      }
    }
    return {
      outputs: [
        out("fa", "Muestras con falsa alarma", "", falseAlarms, 0),
        out("delay", "Retraso de la detección", "ms", first >= 0 ? (first - 2) * 1000 : 0, 0, first >= 0 ? {} : { text: "no detectó" }),
        flag("ok", "Resultado", first >= 0 && falseAlarms === 0, "Detección limpia", "Revisar umbral o filtro"),
      ],
      series: [
        {
          id: "f",
          label: "pitch filtrado",
          xLabel: "t",
          xUnit: "s",
          yLabel: "pitch",
          yUnit: "°",
          points: filt,
        },
        {
          id: "u",
          label: "umbral",
          xLabel: "",
          xUnit: "",
          yLabel: "",
          yUnit: "",
          points: [
            { x: 0, y: thr },
            { x: 6, y: thr },
          ],
          reference: true,
        },
      ],
    };
  },
});

export const adaptiveSpeed = defineModel({
  id: "adaptive-speed",
  title: "Velocidad adaptativa: frenar en las curvas",
  visual: "robot-path",
  params: [
    {
      id: "vmax",
      label: "Velocidad en recta",
      unit: "cm/s",
      min: 20,
      max: 200,
      step: 10,
      value: 60,
    },
    {
      id: "k",
      label: "Reducción por error",
      kids: "Cuánto frena cuando se sale de la línea",
      unit: "(cm/s)/cm",
      min: 0,
      max: 120,
      step: 5,
      value: 0,
    },
    {
      id: "kp",
      label: "Ganancia de giro",
      unit: "",
      min: 1,
      max: 12,
      step: 0.5,
      value: 6,
    },
  ],
  formula: ["error = posición ponderada de la línea (5 sensores)", "v = máx(15 cm/s, v_recta − k·|error|)", "derrape si v·ω > μ·g"],
  assumptions:
    "Pista de curvas cerradas; 5 sensores a 1.2 cm; el robot derrapa si la aceleración lateral v·ω supera μ·g con μ = 0.7. La reducción de velocidad no sabe que viene una curva: reacciona al error que ya existe.",
  compute: ({ vmax, k, kp }) => {
    const track = TRACKS["curvas-cerradas"]();
    const offs = [0.024, 0.012, 0, -0.012, -0.024];
    let lastErr = 0;
    const r = follow({
      track,
      speed: 1,
      sensors: offs,
      maxTime: 40,
      maxLatAcc: 0.7 * 9.81,
      decide: (_b, a) => {
        const s = a.reduce((x, y) => x + y, 0);
        const err = s > 0.3 ? (a.reduce((x, y, i) => x + y * offs[i]!, 0) / s) * 100 : lastErr;
        lastErr = err;
        const v = Math.max(15, vmax - k * Math.abs(err)) / 100;
        const turn = (kp * err * v) / 100;
        return [v - turn * 10, v + turn * 10];
      },
    });
    const done = r.outcome === "vuelta completa";
    return {
      outputs: [
        {
          id: "outcome",
          label: "Resultado",
          unit: "",
          value: done ? 1 : 0,
          text: r.outcome,
        },
        out("time", "Tiempo de vuelta", "s", done ? r.time : 0, 1, done ? {} : { text: "no completó" }),
        out("maxDev", "Desviación máxima", "cm", r.maxDev * 100, 1, { kids: "Qué tanto se salió de la línea" }),
      ],
      draw: drawOf(track, r),
      status: done ? "ok" : "bad",
    };
  },
});

export const LINE_MODELS = [ruleFollower, openClosed, trials, autoCalibration, intersections, gapCrossing, obstacleStop, avoidManeuver, rampDetect, adaptiveSpeed];
