/**
 * Modelos de electricidad y electrónica: circuitos resistivos (Ohm, serie, paralelo,
 * Kirchhoff, potencia), energía y baterías, regulación, componentes y señales.
 * Componentes ideales salvo donde se indica; los valores de ejemplo se marcan como tales.
 */
import { LED_LIMITS } from "../led";
import { defineModel, flag, out, range, type Model, type Point } from "./types";

export const waterVoltage = defineModel({
  id: "water-voltage",
  title: "Voltaje, corriente y resistencia (analogía del agua)",
  visual: "water",
  params: [
    { id: "V", label: "Voltaje", kids: "Altura del tanque (voltaje)", unit: "V", min: 0, max: 9, step: 0.5, value: 3 },
    { id: "R", label: "Resistencia", kids: "Qué tan angosto es el tubo (resistencia)", unit: "Ω", min: 10, max: 1000, step: 10, value: 300 },
  ],
  formula: ["I = V / R (ley de Ohm)"],
  assumptions: "Resistencia ideal. La analogía del agua ayuda a imaginar, pero los electrones no se «gastan»: la corriente es la misma en todo el circuito en serie.",
  compute: ({ V, R }) => {
    const I = (V / R) * 1000;
    return { outputs: [out("I", "Corriente", "mA", I, 1, { kids: "Cuánta corriente fluye" })], say: V === 0 ? "Sin diferencia de altura no fluye nada." : `Fluyen ${I.toFixed(1)} mA.`, draw: { V, R, I } };
  },
});

export const ohmsLaw = defineModel({
  id: "ohm-law",
  title: "Ley de Ohm y potencia",
  visual: "plot",
  params: [
    { id: "V", label: "Voltaje", unit: "V", min: 0, max: 12, step: 0.1, value: 5 },
    { id: "R", label: "Resistencia", unit: "Ω", min: 10, max: 2000, step: 10, value: 220 },
  ],
  formula: ["I = V / R", "P = V · I = I² · R"],
  assumptions: "Resistor óhmico ideal a temperatura constante. Un resistor común de 1/4 W no debe disipar más de 0.25 W.",
  compute: ({ V, R }) => {
    const I = V / R;
    const P = V * I;
    return {
      outputs: [out("I", "Corriente", "mA", I * 1000, 2), out("P", "Potencia", "W", P, 3), flag("ok", "¿Resistor de 1/4 W?", P <= 0.25, "Dentro del límite", "Se sobrecalienta")],
      series: [{ id: "iv", label: "I–V", xLabel: "V", xUnit: "V", yLabel: "I", yUnit: "mA", points: range(0, 12, 13).map((v) => ({ x: v, y: (v / R) * 1000 })) }],
      status: P <= 0.25 ? "ok" : "bad",
    };
  },
});

export const ledResistor = defineModel({
  id: "led-brightness",
  title: "LED y resistencia",
  visual: "led",
  params: [
    { id: "V", label: "Fuente", kids: "Pilas", unit: "V", min: 3, max: 9, step: 0.5, value: 5 },
    {
      id: "R",
      label: "Resistencia",
      kids: "Resistencia",
      unit: "Ω",
      min: 10,
      max: 1000,
      step: 1,
      value: 10,
      choices: [10, 47, 100, 150, 220, 330, 470, 1000].map((v) => ({ value: v, label: `${v} Ω` })),
    },
  ],
  formula: [`I = (V − Vf) / R, con Vf ≈ ${LED_LIMITS.forwardVoltage} V`, `aviso si I > ${LED_LIMITS.warningCurrentmA} mA`],
  assumptions: `Caída del LED fija de ${LED_LIMITS.forwardVoltage} V (aproximación). Brillo proporcional a la corriente. ${LED_LIMITS.warningCurrentmA} mA es el límite de referencia de la plataforma; consulta la hoja de tu LED.`,
  compute: ({ V, R }) => {
    const I = Math.max(0, ((V - LED_LIMITS.forwardVoltage) / R) * 1000);
    const over = I > LED_LIMITS.warningCurrentmA;
    return {
      outputs: [out("I", "Corriente del LED", "mA", I, 1, { kids: "Corriente" }), flag("safe", "Estado", !over, "Seguro", "¡Se quema!")],
      say: over ? `${I.toFixed(0)} mA es demasiado: el LED se dañaría. Usa más resistencia.` : I < 2 ? "Muy poca corriente: casi no brilla." : `Brilla con ${I.toFixed(0)} mA sin dañarse.`,
      status: over ? "bad" : I < 2 ? "warn" : "ok",
      draw: { I, over },
    };
  },
});

export const seriesParallel = defineModel({
  id: "series-parallel",
  title: "Focos en serie y en paralelo",
  visual: "bulbs",
  params: [
    { id: "n", label: "Número de focos", kids: "Focos", unit: "", min: 1, max: 4, step: 1, value: 2 },
    { id: "mode", label: "Conexión", kids: "¿Cómo se conectan?", unit: "", min: 0, max: 1, step: 1, value: 0, choices: [{ value: 0, label: "En serie (en fila)" }, { value: 1, label: "En paralelo (lado a lado)" }] },
    { id: "V", label: "Batería", unit: "V", min: 1.5, max: 9, step: 1.5, value: 4.5 },
  ],
  formula: ["serie: R_total = n·R, I = V / (n·R)", "paralelo: R_total = R / n, cada foco recibe V", "brillo ∝ P = I²·R por foco"],
  assumptions: "Focos idénticos de 10 Ω que se comportan como resistencias fijas (uno real cambia con la temperatura). Batería ideal.",
  compute: ({ n, mode, V }) => {
    const R = 10;
    const series = mode === 0;
    const Ibulb = series ? V / (n * R) : V / R;
    const Itotal = series ? Ibulb : Ibulb * n;
    const P = Ibulb * Ibulb * R;
    return {
      outputs: [out("Ibulb", "Corriente en cada foco", "A", Ibulb, 3), out("Itotal", "Corriente de la batería", "A", Itotal, 3), out("P", "Potencia (brillo) por foco", "W", P, 2, { kids: "Brillo de cada foco (en watts)" })],
      // La corriente no «se reparte» en serie: es la misma en todo el camino; lo que baja al agregar focos es esa corriente única.
      say: series ? `En fila, la misma corriente pasa por todos los focos. Con más focos pasa menos corriente y cada uno brilla menos.` : `En paralelo cada foco recibe todo el voltaje: brillan igual, pero la batería entrega ${n} veces más corriente.`,
      draw: { n, mode, P },
    };
  },
});

export const kirchhoff = defineModel({
  id: "kirchhoff",
  title: "Leyes de Kirchhoff en un circuito serie-paralelo",
  visual: "bars",
  params: [
    { id: "V", label: "Fuente", unit: "V", min: 1, max: 12, step: 0.5, value: 9 },
    { id: "R1", label: "R1 (en serie)", unit: "Ω", min: 10, max: 1000, step: 10, value: 100 },
    { id: "R2", label: "R2 (rama A)", unit: "Ω", min: 10, max: 1000, step: 10, value: 200 },
    { id: "R3", label: "R3 (rama B)", unit: "Ω", min: 10, max: 1000, step: 10, value: 300 },
  ],
  formula: ["Rp = R2·R3/(R2+R3)", "I1 = V/(R1+Rp)", "KCL: I1 = I2 + I3", "KVL: V = V1 + V2"],
  assumptions: "Fuente y resistencias ideales; el circuito es R1 en serie con el paralelo de R2 y R3.",
  compute: ({ V, R1, R2, R3 }) => {
    const Rp = (R2 * R3) / (R2 + R3);
    const I1 = V / (R1 + Rp);
    const V1 = I1 * R1;
    const V2 = V - V1;
    const I2 = V2 / R2;
    const I3 = V2 / R3;
    return {
      outputs: [
        out("I1", "I1 (sale de la fuente)", "mA", I1 * 1000, 2),
        out("I2", "I2 (rama A)", "mA", I2 * 1000, 2),
        out("I3", "I3 (rama B)", "mA", I3 * 1000, 2),
        out("kcl", "I1 − (I2 + I3)", "mA", (I1 - I2 - I3) * 1000, 3),
        out("V1", "V en R1", "V", V1, 3),
        out("V2", "V en el paralelo", "V", V2, 3),
        out("kvl", "V − (V1 + V2)", "V", V - V1 - V2, 3),
      ],
    };
  },
});

export const energy = defineModel({
  id: "energy-autonomy",
  title: "Potencia, energía y autonomía",
  visual: "battery",
  params: [
    { id: "V", label: "Voltaje de la batería", unit: "V", min: 3.7, max: 14.8, step: 3.7, value: 7.4 },
    { id: "C", label: "Capacidad", unit: "mAh", min: 300, max: 3000, step: 100, value: 1000 },
    { id: "I", label: "Corriente promedio del robot", unit: "A", min: 0.1, max: 3, step: 0.05, value: 0.6 },
    { id: "use", label: "Fracción utilizable", unit: "%", min: 50, max: 100, step: 5, value: 80 },
  ],
  formula: ["P = V · I", "E = V · C (Wh = V · Ah)", "t ≈ C·fracción / I"],
  assumptions: "Voltaje constante (en realidad baja al descargarse) y capacidad independiente de la corriente (a corrientes altas rinde menos). La fracción utilizable evita descargar la batería por completo.",
  compute: ({ V, C, I, use }) => {
    const P = V * I;
    const E = (V * C) / 1000;
    const t = ((C / 1000) * (use / 100)) / I;
    return { outputs: [out("P", "Potencia consumida", "W", P, 2), out("E", "Energía almacenada", "Wh", E, 2), out("t", "Autonomía estimada", "min", t * 60, 0)], draw: { level: use } };
  },
});

export const batteryPack = defineModel({
  id: "battery-pack",
  title: "Pilas en serie",
  visual: "battery",
  params: [
    { id: "cell", label: "Tipo de celda", kids: "Tipo de pila", unit: "V", min: 1.2, max: 3.7, step: 0.1, value: 1.5, choices: [{ value: 1.5, label: "Alcalina AA (1.5 V)", kids: "Pila AA (1.5 V)" }, { value: 1.2, label: "Recargable NiMH AA (1.2 V)", kids: "Pila AA recargable (1.2 V)" }, { value: 3.7, label: "Celda LiPo (3.7 V nominal)", kids: "Pila de litio (3.7 V)" }] },
    { id: "n", label: "Celdas en serie", kids: "Cuántas pilas en fila", unit: "", min: 1, max: 6, step: 1, value: 2 },
  ],
  formula: ["V_total = n · V_celda (en serie)"],
  assumptions: "Voltajes nominales; el voltaje real cambia con la carga restante y la corriente.",
  compute: ({ cell, n }) => {
    const Vt = cell * n;
    return { outputs: [out("Vt", "Voltaje total", "V", Vt, 1, { kids: "Voltaje del paquete" })], say: `${n} × ${cell} V = ${Vt.toFixed(1)} V.`, draw: { level: 100, n } };
  },
});

export const shortCircuit = defineModel({
  id: "short-circuit",
  title: "Cortocircuito",
  visual: "short",
  params: [
    { id: "Rload", label: "Resistencia de lo conectado", kids: "Qué conectas a la pila", unit: "Ω", min: 0.01, max: 100, step: 0.01, value: 50, choices: [{ value: 50, label: "Un LED con su resistencia (≈ 50 Ω o más)" }, { value: 5, label: "Un motor pequeño (≈ 5 Ω)" }, { value: 0.01, label: "Un cable directo (≈ 0.01 Ω)" }] },
    { id: "V", label: "Batería", unit: "V", min: 1.5, max: 9, step: 1.5, value: 4.5 },
  ],
  formula: ["I = V / (R_interna + R_carga), R_interna de ejemplo = 0.3 Ω", "calor en la pila = I² · R_interna"],
  assumptions: "Resistencia interna de ejemplo; la real depende del tipo y estado de la batería. Una LiPo tiene resistencia interna mucho menor: su corriente de corto es aún mayor.",
  compute: ({ Rload, V }) => {
    const Ri = 0.3;
    const I = V / (Ri + Rload);
    const heat = I * I * Ri;
    const short = Rload < 0.1;
    return {
      outputs: [out("I", "Corriente", "A", I, 2), out("heat", "Calor dentro de la pila", "W", heat, 2), flag("short", "Estado", !short, "Normal", "¡Cortocircuito!")],
      say: short ? "El cable directo casi no tiene resistencia: pasa muchísima corriente y la pila se calienta. ¡Peligro!" : "La corriente pasa por algo que la limita: no hay corto.",
      status: short ? "bad" : "ok",
      // kind: 0 cable directo, 1 motor, 2 LED con su resistencia (solo para el dibujo).
      draw: { I, short, kind: short ? 0 : Rload < 10 ? 1 : 2 },
    };
  },
});

export const capacitorRC = defineModel({
  id: "capacitor-rc",
  title: "Carga y descarga de un capacitor",
  visual: "plot",
  params: [
    { id: "V", label: "Fuente", unit: "V", min: 1, max: 12, step: 0.5, value: 5 },
    { id: "R", label: "Resistencia", unit: "kΩ", min: 1, max: 100, step: 1, value: 10 },
    { id: "C", label: "Capacitancia", unit: "µF", min: 1, max: 1000, step: 1, value: 100 },
  ],
  formula: ["τ = R·C", "carga: v(t) = V·(1 − e^(−t/τ))", "descarga: v(t) = V·e^(−t/τ)", "E = ½·C·V²"],
  assumptions: "Capacitor ideal (sin fuga ni resistencia serie). Carga durante 5τ y luego descarga por la misma R.",
  compute: ({ V, R, C }) => {
    const tau = R * 1000 * C * 1e-6;
    const ts = range(0, 10 * tau, 81);
    return {
      outputs: [out("tau", "Constante de tiempo τ", "s", tau, 3), out("t63", "Voltaje tras 1τ", "V", V * (1 - Math.exp(-1)), 2), out("E", "Energía almacenada", "mJ", 0.5 * C * 1e-6 * V * V * 1000, 2)],
      series: [{ id: "vc", label: "Voltaje del capacitor", xLabel: "t", xUnit: "s", yLabel: "v", yUnit: "V", points: ts.map((t) => ({ x: t, y: t <= 5 * tau ? V * (1 - Math.exp(-t / tau)) : V * (1 - Math.exp(-5)) * Math.exp(-(t - 5 * tau) / tau) })) }],
    };
  },
});

export const diodeIV = defineModel({
  id: "diode-iv",
  title: "Diodo: conducción en un sentido",
  visual: "plot",
  params: [
    { id: "Vs", label: "Voltaje de la fuente (con signo)", unit: "V", min: -5, max: 5, step: 0.1, value: 2 },
    { id: "R", label: "Resistencia en serie", unit: "Ω", min: 10, max: 1000, step: 10, value: 100 },
  ],
  formula: ["Shockley: I = Is·(e^(V/(n·VT)) − 1)", "Is = 10 nA, n = 1.9, VT = 25.85 mV (ejemplo de diodo de silicio)", "Se resuelve Vs = I·R + V_diodo"],
  assumptions: "Diodo de silicio genérico de ejemplo; no modela la ruptura inversa ni la temperatura.",
  compute: ({ Vs, R }) => {
    const Is = 1e-8;
    const nVt = 1.9 * 0.02585;
    const f = (v: number) => Is * (Math.exp(v / nVt) - 1);
    let lo = Math.min(Vs, 0) - 1;
    let hi = Math.max(Vs, 0) + 1;
    for (let k = 0; k < 100; k++) {
      const mid = (lo + hi) / 2;
      if (f(mid) * R + mid > Vs) hi = mid;
      else lo = mid;
    }
    const Vd = (lo + hi) / 2;
    const I = f(Vd);
    return {
      outputs: [out("Vd", "Voltaje en el diodo", "V", Vd, 3), out("I", "Corriente", "mA", I * 1000, 3), flag("on", "Estado", I > 1e-4, "Conduce", "Bloquea")],
      series: [{ id: "iv", label: "curva del diodo", xLabel: "V diodo", xUnit: "V", yLabel: "I", yUnit: "mA", points: range(-1, 0.85, 60).map((v) => ({ x: v, y: Math.min(60, f(v) * 1000) })) }],
    };
  },
});

export const mosfetSwitch = defineModel({
  id: "mosfet-switch",
  title: "MOSFET como interruptor",
  visual: "bars",
  params: [
    { id: "Vgs", label: "Voltaje compuerta-fuente", unit: "V", min: 0, max: 10, step: 0.1, value: 3.3 },
    { id: "Vth", label: "Umbral Vgs(th) del transistor", unit: "V", min: 1, max: 4, step: 0.1, value: 2 },
    { id: "Rload", label: "Carga (motor)", unit: "Ω", min: 2, max: 50, step: 1, value: 6 },
    { id: "Vdd", label: "Alimentación de la carga", unit: "V", min: 3, max: 12, step: 0.1, value: 7.4 },
    { id: "Ron", label: "Rds(on) totalmente encendido", unit: "mΩ", min: 10, max: 500, step: 10, value: 50 },
  ],
  formula: ["Vgs ≤ Vth: apagado", "Vgs ≥ Vth + 3 V: Rds ≈ Rds(on) (aprox.)", "en medio: Rds crece (zona lineal, se calienta)", "P_mosfet = I²·Rds"],
  assumptions: "Modelo didáctico: Rds interpola de forma exponencial entre apagado y Rds(on). Un Vgs(th) en la hoja indica dónde EMPIEZA a conducir, no dónde conduce bien; busca Rds(on) al Vgs de tu placa.",
  compute: ({ Vgs, Vth, Rload, Vdd, Ron }) => {
    const on = Ron / 1000;
    let Rds = 1e6;
    if (Vgs >= Vth + 3) Rds = on;
    else if (Vgs > Vth) Rds = on * Math.pow(1e3, 1 - (Vgs - Vth) / 3);
    const I = Vdd / (Rload + Rds);
    const P = I * I * Rds;
    return {
      outputs: [out("Rds", "Resistencia del MOSFET", "Ω", Rds, 3), out("I", "Corriente de la carga", "A", I, 3), out("P", "Calor en el MOSFET", "W", P, 3), flag("full", "Estado", Rds === on, "Saturado (bien)", Vgs <= Vth ? "Apagado" : "A medias (se calienta)")],
      status: Rds === on || Vgs <= Vth ? "ok" : "warn",
    };
  },
});

export const linearRegulator = defineModel({
  id: "linear-regulator",
  title: "Regulador lineal",
  visual: "bars",
  params: [
    { id: "Vin", label: "Entrada", unit: "V", min: 5, max: 16, step: 0.1, value: 7.4 },
    { id: "Vout", label: "Salida", unit: "V", min: 3.3, max: 5, step: 1.7, value: 5, choices: [{ value: 3.3, label: "3.3 V" }, { value: 5, label: "5 V" }] },
    { id: "I", label: "Corriente de la carga", unit: "A", min: 0.05, max: 1.5, step: 0.05, value: 0.5 },
    { id: "drop", label: "Caída mínima (dropout) del regulador", unit: "V", min: 0.2, max: 2.5, step: 0.1, value: 2 },
  ],
  formula: ["regula si Vin ≥ Vout + dropout", "P_calor = (Vin − Vout) · I", "η = Vout / Vin"],
  assumptions: "Corriente de reposo despreciable. El dropout depende del modelo (consulta su hoja).",
  compute: ({ Vin, Vout, I, drop }) => {
    const ok = Vin >= Vout + drop;
    const P = (Vin - Vout) * I;
    return { outputs: [out("P", "Calor disipado", "W", P, 2), out("eta", "Eficiencia", "%", (Vout / Vin) * 100, 0), flag("ok", "¿Regula?", ok, "Sí", "No (entrada insuficiente)")], status: ok ? (P > 1 ? "warn" : "ok") : "bad" };
  },
});

export const buck = defineModel({
  id: "buck",
  title: "Convertidor Buck (reductor)",
  visual: "plot",
  params: [
    { id: "Vin", label: "Entrada", unit: "V", min: 5, max: 16, step: 0.1, value: 11.1 },
    { id: "D", label: "Ciclo de trabajo", unit: "%", min: 5, max: 95, step: 1, value: 45 },
    { id: "I", label: "Corriente de salida", unit: "A", min: 0.1, max: 3, step: 0.1, value: 1 },
    { id: "eta", label: "Eficiencia", unit: "%", min: 70, max: 98, step: 1, value: 90 },
  ],
  formula: ["Vout = D · Vin (modo continuo, ideal)", "Iin = Vout·Iout / (η·Vin)"],
  assumptions: "Inductor y capacitor ideales en conducción continua; la eficiencia es un dato que se ingresa, no se calcula.",
  compute: ({ Vin, D, I, eta }) => {
    const Vout = (D / 100) * Vin;
    const Iin = (Vout * I) / ((eta / 100) * Vin);
    const pts: Point[] = [];
    for (let k = 0; k < 3; k++) {
      pts.push({ x: k, y: Vin }, { x: k + D / 100, y: Vin }, { x: k + D / 100, y: 0 }, { x: k + 1, y: 0 });
    }
    return {
      outputs: [out("Vout", "Salida", "V", Vout, 2), out("Iin", "Corriente de la batería", "A", Iin, 2), out("Ploss", "Pérdidas", "W", (Vout * I) / (eta / 100) - Vout * I, 2)],
      series: [{ id: "sw", label: "nodo de conmutación", xLabel: "periodos", xUnit: "", yLabel: "V", yUnit: "V", points: pts, step: true }, { id: "avg", label: "promedio = Vout", xLabel: "periodos", xUnit: "", yLabel: "V", yUnit: "V", points: [{ x: 0, y: Vout }, { x: 3, y: Vout }], reference: true }],
    };
  },
});

export const boost = defineModel({
  id: "boost",
  title: "Convertidor Boost (elevador)",
  visual: "bars",
  params: [
    { id: "Vin", label: "Entrada", unit: "V", min: 1, max: 12, step: 0.1, value: 3.7 },
    { id: "D", label: "Ciclo de trabajo", unit: "%", min: 0, max: 85, step: 1, value: 26 },
    { id: "Iout", label: "Corriente de salida", unit: "A", min: 0.05, max: 2, step: 0.05, value: 0.5 },
    { id: "eta", label: "Eficiencia", unit: "%", min: 70, max: 98, step: 1, value: 88 },
  ],
  formula: ["Vout = Vin / (1 − D) (modo continuo, ideal)", "Iin = Vout·Iout / (η·Vin)"],
  assumptions: "Ideal en conducción continua. Elevar el voltaje exige MÁS corriente de entrada: la potencia no se crea.",
  compute: ({ Vin, D, Iout, eta }) => {
    const Vout = Vin / (1 - D / 100);
    const Iin = (Vout * Iout) / ((eta / 100) * Vin);
    return { outputs: [out("Vout", "Salida", "V", Vout, 2), out("Iin", "Corriente de entrada", "A", Iin, 2), out("gain", "Ganancia de voltaje", "×", Vout / Vin, 2)] };
  },
});

export const motorCurrent = defineModel({
  id: "motor-current",
  title: "Corriente de arranque y de bloqueo",
  visual: "plot",
  params: [
    { id: "V", label: "Voltaje del motor", unit: "V", min: 3, max: 12, step: 0.1, value: 6 },
    { id: "R", label: "Resistencia del bobinado", unit: "Ω", min: 0.5, max: 20, step: 0.1, value: 4 },
    { id: "k", label: "Constante del motor", unit: "mV·s/rad", min: 2, max: 30, step: 1, value: 10 },
    { id: "load", label: "Torque de carga", unit: "mN·m", min: 0, max: 30, step: 1, value: 5 },
  ],
  formula: ["I = (V − k·ω) / R", "al arrancar ω = 0 → I_arranque = V / R (= corriente de bloqueo)", "en régimen: I = τ_carga / k"],
  assumptions: "Motor DC ideal sin inductancia: la corriente parte en V/R y baja a medida que el motor acelera y genera fuerza contraelectromotriz. Inercia de ejemplo; valores de un motor de ejemplo.",
  compute: ({ V, R, k, load }) => {
    const K = k / 1000;
    const J = 2e-6;
    let w = 0;
    const pts: Point[] = [];
    const dt = 0.002;
    for (let i = 0; i <= 200; i++) {
      const I = (V - K * w) / R;
      pts.push({ x: i * dt * 1000, y: I });
      const torque = K * I - load / 1000;
      w = Math.max(0, w + (torque / J) * dt);
    }
    const Iss = load / 1000 / K;
    const stall = V / R;
    const stalls = Iss >= stall;
    return {
      outputs: [out("Istart", "Corriente al arrancar", "A", stall, 2), out("Iss", "Corriente en marcha", "A", stalls ? stall : Iss, 2), flag("stalls", "Estado", !stalls, "Gira", "Bloqueado (corriente de bloqueo)")],
      series: [{ id: "I", label: "corriente", xLabel: "t", xUnit: "ms", yLabel: "I", yUnit: "A", points: pts }],
      status: stalls ? "bad" : "ok",
    };
  },
});

export const MAX_ADC_BITS = 16;

export const adcQuantize = defineModel({
  id: "adc-quantize",
  title: "ADC: cuantización y resolución",
  visual: "plot",
  params: [
    { id: "bits", label: "Resolución", unit: "bits", min: 2, max: 12, step: 1, value: 10, choices: [2, 3, 4, 8, 10, 12].map((b) => ({ value: b, label: `${b} bits` })) },
    { id: "Vref", label: "Referencia", unit: "V", min: 1.1, max: 5, step: 0.1, value: 5 },
    { id: "Vin", label: "Voltaje de entrada", unit: "V", min: 0, max: 5, step: 0.01, value: 2.5 },
  ],
  formula: ["niveles = 2ⁿ", "código = floor(Vin / Vref · 2ⁿ), máximo 2ⁿ − 1", "LSB = Vref / 2ⁿ"],
  assumptions: "ADC ideal sin ruido ni error de ganancia; Vin fuera de 0–Vref se recorta.",
  compute: ({ bits, Vref, Vin }) => {
    const levels = 2 ** bits;
    const code = Math.min(levels - 1, Math.max(0, Math.floor((Vin / Vref) * levels)));
    const lsb = Vref / levels;
    const ts = range(0, 1, 200);
    return {
      outputs: [out("code", "Lectura (código)", "", code, 0), out("lsb", "Tamaño de un escalón (LSB)", "mV", lsb * 1000, 2), out("levels", "Niveles", "", levels, 0), out("back", "Voltaje reconstruido", "V", code * lsb, 4)],
      series: [
        { id: "sig", label: "señal", xLabel: "t", xUnit: "s", yLabel: "V", yUnit: "V", points: ts.map((t) => ({ x: t, y: Vref * (0.5 + 0.45 * Math.sin(2 * Math.PI * t)) })), reference: true },
        { id: "q", label: "cuantizada", xLabel: "t", xUnit: "s", yLabel: "V", yUnit: "V", points: ts.map((t) => ({ x: t, y: Math.min(levels - 1, Math.floor((0.5 + 0.45 * Math.sin(2 * Math.PI * t)) * levels)) * lsb })), step: true },
      ],
    };
  },
});

export const pwmSignal = defineModel({
  id: "pwm-signal",
  title: "PWM: frecuencia, ciclo de trabajo y promedio",
  visual: "plot",
  params: [
    { id: "duty", label: "Ciclo de trabajo", kids: "Tiempo encendido", unit: "%", min: 0, max: 100, step: 5, value: 25 },
    { id: "f", label: "Frecuencia", unit: "Hz", min: 50, max: 2000, step: 10, value: 490 },
    { id: "VH", label: "Nivel alto", unit: "V", min: 3.3, max: 12, step: 0.1, value: 5 },
  ],
  formula: ["T = 1 / f", "t_alto = D · T", "V_promedio = D · V_alto"],
  assumptions: "Pulsos ideales; el motor responde al promedio porque su inercia y su inductancia filtran los pulsos (si f es suficientemente alta).",
  compute: ({ duty, f, VH }) => {
    const T = 1000 / f;
    const D = duty / 100;
    const pts: Point[] = [];
    for (let k = 0; k < 3; k++) {
      pts.push({ x: k * T, y: D > 0 ? VH : 0 }, { x: (k + D) * T, y: D > 0 ? VH : 0 }, { x: (k + D) * T, y: D < 1 ? 0 : VH }, { x: (k + 1) * T, y: D < 1 ? 0 : VH });
    }
    return {
      outputs: [out("T", "Periodo", "ms", T, 3), out("ton", "Tiempo en alto", "ms", D * T, 3), out("avg", "Voltaje promedio", "V", D * VH, 2, { kids: "Voltaje promedio que siente el motor" }), out("aw", "Valor de analogWrite (8 bits)", "", Math.round(D * 255), 0)],
      series: [{ id: "pwm", label: "señal PWM", xLabel: "t", xUnit: "ms", yLabel: "V", yUnit: "V", points: pts, step: true }, { id: "avg", label: "promedio", xLabel: "t", xUnit: "ms", yLabel: "V", yUnit: "V", points: [{ x: 0, y: D * VH }, { x: 3 * T, y: D * VH }], reference: true }],
      say: `Encendido ${duty}% del tiempo: el motor siente ${(D * VH).toFixed(2)} V en promedio.`,
    };
  },
});

export const digitalThreshold = defineModel({
  id: "digital-threshold",
  title: "Señal digital: HIGH, LOW y zona indefinida",
  visual: "logic-level",
  params: [
    { id: "Vin", label: "Voltaje en el pin", kids: "Voltaje que llega al pin", unit: "V", min: 0, max: 5, step: 0.1, value: 0.4 },
    { id: "vil", label: "Máximo que cuenta como LOW", unit: "V", min: 0.5, max: 2, step: 0.1, value: 1.5 },
    { id: "vih", label: "Mínimo que cuenta como HIGH", unit: "V", min: 2.5, max: 4, step: 0.1, value: 3 },
  ],
  formula: ["Vin ≤ VIL → LOW (0)", "Vin ≥ VIH → HIGH (1)", "entre ambos: no garantizado"],
  assumptions: "Umbrales de EJEMPLO para una placa de 5 V; los reales están en la hoja de datos del microcontrolador (dependen de su alimentación).",
  compute: ({ Vin, vil, vih }) => {
    const state = Vin <= vil ? "LOW (0)" : Vin >= vih ? "HIGH (1)" : "indefinido";
    return { outputs: [{ id: "state", label: "Lectura", unit: "", value: Vin <= vil ? 0 : Vin >= vih ? 1 : 0.5, text: state, kids: "El pin lee" }], say: state === "indefinido" ? "En la zona gris la placa podría leer 0 o 1: evítala." : `La placa lee ${state}.`, status: state === "indefinido" ? "warn" : "ok", draw: { Vin, vil, vih } };
  },
});

export const analogLight = defineModel({
  id: "analog-light",
  title: "Señal analógica: luz a número",
  visual: "plot",
  params: [
    { id: "light", label: "Luz sobre el sensor", kids: "Cuánta luz", unit: "%", min: 0, max: 100, step: 1, value: 40 },
    { id: "Vcc", label: "Alimentación", unit: "V", min: 3.3, max: 5, step: 1.7, value: 5, choices: [{ value: 5, label: "5 V (UNO)" }, { value: 3.3, label: "3.3 V" }] },
  ],
  formula: ["V = luz · Vcc (sensor lineal de ejemplo)", "lectura = round(V / Vcc · 1023) (ADC de 10 bits, como analogRead en un UNO)"],
  assumptions: "Sensor ideal proporcional a la luz; la respuesta de un sensor real no es lineal y se calibra.",
  compute: ({ light, Vcc }) => {
    const V = (light / 100) * Vcc;
    const reading = Math.round((V / Vcc) * 1023);
    return {
      outputs: [out("V", "Voltaje del sensor", "V", V, 2), out("reading", "analogRead()", "", reading, 0, { kids: "Número que lee la placa" })],
      series: [{ id: "curve", label: "lectura vs luz", xLabel: "luz", xUnit: "%", yLabel: "lectura", yUnit: "", points: range(0, 100, 11).map((l) => ({ x: l, y: Math.round((l / 100) * 1023) })) }],
      say: `Con ${light}% de luz la placa lee ${reading} (de 0 a 1023).`,
    };
  },
});

export const ELECTRICITY_MODELS: Model[] = [
  waterVoltage,
  ohmsLaw,
  ledResistor,
  seriesParallel,
  kirchhoff,
  energy,
  batteryPack,
  shortCircuit,
  capacitorRC,
  diodeIV,
  mosfetSwitch,
  linearRegulator,
  buck,
  boost,
  motorCurrent,
  adcQuantize,
  pwmSignal,
  digitalThreshold,
  analogLight,
];
