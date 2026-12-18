/**
 * Modelos de sensores y percepción. Las magnitudes físicas (velocidad del sonido, ley del
 * inverso del cuadrado, geometría) son exactas dentro de sus hipótesis; las respuestas de
 * sensores concretos se ajustan SOLO a datos de su hoja ya citados en la biblioteca y se
 * marcan como curvas didácticas.
 */
import { gaussian, mulberry32 } from "../random";
import { defineModel, flag, out, range, type Model, type Point } from "./types";

/** Velocidad del sonido en aire seco: c ≈ 331.3 + 0.606·T (m/s, T en °C). */
export const soundSpeed = (tempC: number) => 331.3 + 0.606 * tempC;

/**
 * Respuesta relativa del TCRT5000 con la distancia (curva didáctica). Ajustada a tres datos de
 * la hoja citados en la biblioteca: máximo en 2.5 mm y 20 % en 0.2 mm y en 15 mm. La forma
 * entre esos puntos es una aproximación por potencias.
 */
export function tcrtRelative(hmm: number): number {
  const hp = 2.5;
  if (hmm <= 0) return 0;
  if (hmm <= hp) return Math.pow(hmm / hp, Math.log(0.2) / Math.log(0.2 / hp));
  return Math.pow(hp / hmm, Math.log(0.2) / Math.log(hp / 15));
}

const SURFACE_CHOICES = [
  { value: 0.85, label: "Papel blanco (ρ ≈ 0.85)", kids: "Papel blanco: refleja mucho" },
  { value: 0.45, label: "Cartón gris (ρ ≈ 0.45)", kids: "Cartón gris: refleja la mitad" },
  { value: 0.08, label: "Cinta negra (ρ ≈ 0.08)", kids: "Cinta negra: refleja poquito" },
];

export const spectrum = defineModel({
  id: "spectrum",
  title: "Luz visible e infrarroja",
  visual: "spectrum",
  params: [{ id: "nm", label: "Longitud de onda", kids: "Tipo de luz (longitud de onda)", unit: "nm", min: 350, max: 1000, step: 10, value: 550 }],
  formula: ["visible ≈ 380–750 nm", "infrarrojo cercano > 750 nm", "el emisor del TCRT5000 emite en 950 nm (hoja de datos)"],
  assumptions: "Los límites del rango visible varían un poco entre personas; se usan valores de referencia.",
  compute: ({ nm }) => {
    const visible = nm >= 380 && nm <= 750;
    const name = nm < 380 ? "ultravioleta" : nm < 450 ? "violeta" : nm < 495 ? "azul" : nm < 570 ? "verde" : nm < 590 ? "amarillo" : nm < 620 ? "naranja" : nm <= 750 ? "rojo" : "infrarrojo";
    return { outputs: [{ id: "name", label: "Tipo de luz", unit: "", value: visible ? 1 : 0, text: name }, flag("visible", "¿La ve el ojo?", visible, "Sí", "No")], say: visible ? `Tu ojo ve esta luz: ${name}.` : `Tu ojo no ve esta luz (${name}), pero un sensor sí puede.`, draw: { nm } };
  },
});

export const irReflect = defineModel({
  id: "ir-reflect",
  title: "Sensor infrarrojo sobre una superficie",
  visual: "ir-sensor",
  params: [
    { id: "rho", label: "Superficie", kids: "Superficie", unit: "", min: 0.08, max: 0.85, step: 0.01, value: 0.85, choices: SURFACE_CHOICES },
    { id: "h", label: "Altura del sensor sobre la superficie", kids: "Altura del sensor", unit: "mm", min: 0.5, max: 20, step: 0.5, value: 3 },
    { id: "amb", label: "Luz infrarroja ambiente", kids: "Luz del sol o lámparas", unit: "%", min: 0, max: 40, step: 5, value: 5 },
  ],
  formula: ["luz recibida = clamp(0.9·ρ·r(h) + ambiente, 0, 1)", "r(h): curva didáctica con máximo en 2.5 mm y 20 % en 0.2 y 15 mm (hoja del TCRT5000)", "lectura = round(1023·(1 − luz)) (fototransistor a GND: el negro lee alto)"],
  assumptions: "Reflectancias de ejemplo; cada pista se mide. Una lámpara o el sol agregan infrarrojo que el sensor no distingue del suyo.",
  compute: ({ rho, h, amb }) => {
    const r = tcrtRelative(h);
    const light = Math.min(1, Math.max(0, 0.9 * rho * r + amb / 100));
    const reading = Math.round(1023 * (1 - light));
    return {
      outputs: [out("light", "Luz que vuelve al sensor", "%", light * 100, 0, { kids: "Luz que regresa" }), out("reading", "Lectura analógica", "", reading, 0, { kids: "Número que lee la placa" })],
      series: [{ id: "curve", label: "respuesta relativa", xLabel: "altura", xUnit: "mm", yLabel: "respuesta", yUnit: "%", points: range(0.2, 20, 60).map((x) => ({ x, y: tcrtRelative(x) * 100 })) }],
      say: rho < 0.2 ? "Lo negro absorbe casi toda la luz: regresa poca." : rho > 0.7 ? "Lo blanco refleja mucha luz: regresa casi toda." : "El gris refleja una parte.",
      draw: { rho, h, light },
    };
  },
});

export const lineThreshold = defineModel({
  id: "line-threshold",
  title: "Umbral y calibración de un sensor de línea",
  visual: "line-scale",
  params: [
    { id: "white", label: "Lectura medida en blanco", unit: "", min: 0, max: 1023, step: 1, value: 180 },
    { id: "black", label: "Lectura medida en negro", unit: "", min: 0, max: 1023, step: 1, value: 820 },
    { id: "thr", label: "Umbral", kids: "Umbral (número que separa)", unit: "", min: 0, max: 1023, step: 1, value: 950 },
    { id: "now", label: "Lectura actual", kids: "Lectura de ahora", unit: "", min: 0, max: 1023, step: 1, value: 700 },
  ],
  formula: ["umbral recomendado = (blanco + negro) / 2", "sobre la línea si lectura > umbral (cuando el negro lee alto)", "normalizado = (lectura − blanco) / (negro − blanco)"],
  assumptions: "Cableado en el que el negro lee alto. Con el cableado contrario, la comparación se invierte.",
  compute: ({ white, black, thr, now }) => {
    const mid = (white + black) / 2;
    const between = thr > Math.min(white, black) && thr < Math.max(white, black);
    const onLine = black > white ? now > thr : now < thr;
    const norm = Math.min(1, Math.max(0, (now - white) / (black - white || 1)));
    const margin = Math.min(Math.abs(thr - white), Math.abs(black - thr));
    return {
      outputs: [out("mid", "Umbral recomendado", "", mid, 0, { kids: "Número a la mitad" }), out("margin", "Margen del umbral", "cuentas", between ? margin : 0, 0, { kids: "Espacio hasta el blanco o el negro" }), flag("onLine", "Decisión", onLine, "Sobre la línea", "Sobre el piso", "neutral"), out("norm", "Lectura normalizada", "", norm, 2), flag("valid", "¿Umbral entre blanco y negro?", between, "Sí", "No: nunca distinguirá")],
      say: between ? (onLine ? "El robot cree que está sobre la línea." : "El robot cree que está sobre el piso blanco.") : "Ese umbral está fuera del rango medido: el robot siempre verá lo mismo.",
      status: between ? "ok" : "bad",
      draw: { white, black, thr, now, onLine },
    };
  },
});

export const lightSensor = defineModel({
  id: "light-sensor",
  title: "Sensor de luminosidad y distancia a la lámpara",
  visual: "lamp",
  params: [
    { id: "d", label: "Distancia a la lámpara", kids: "Qué tan lejos está la lámpara", unit: "cm", min: 10, max: 100, step: 5, value: 20 },
    { id: "P", label: "Intensidad de la lámpara", kids: "Qué tan fuerte es la lámpara", unit: "cd", min: 10, max: 100, step: 10, value: 50 },
  ],
  formula: ["E = I / d² (iluminancia de una fuente puntual, en lux con d en metros)"],
  assumptions: "Fuente puntual, sensor de frente y sin otras luces ni reflejos.",
  compute: ({ d, P }) => {
    const E = P / Math.pow(d / 100, 2);
    return { outputs: [out("E", "Iluminancia en el sensor", "lx", E, 0, { kids: "Luz que recibe" })], series: [{ id: "e", label: "E vs d", xLabel: "d", xUnit: "cm", yLabel: "E", yUnit: "lx", points: range(10, 100, 19).map((x) => ({ x, y: P / Math.pow(x / 100, 2) })) }], say: "Al doble de distancia llega la cuarta parte de la luz.", draw: { d } };
  },
});

export const ultrasonicEcho = defineModel({
  id: "ultrasonic-echo",
  title: "Eco ultrasónico: tiempo de vuelo",
  visual: "sound",
  params: [
    { id: "d", label: "Distancia al objeto", kids: "Distancia a la pared", unit: "cm", min: 2, max: 400, step: 1, value: 50 },
    { id: "T", label: "Temperatura del aire", unit: "°C", min: 0, max: 40, step: 1, value: 20 },
  ],
  formula: ["c ≈ 331.3 + 0.606·T (m/s)", "t_eco = 2·d / c", "d = c·t / 2"],
  assumptions: "Objeto plano y de frente, aire quieto. El rango útil de 2 cm a 400 cm es el de la hoja del HC-SR04 citada en la biblioteca.",
  compute: ({ d, T }) => {
    const c = soundSpeed(T);
    const t = ((2 * d) / 100 / c) * 1e6;
    return { outputs: [out("c", "Velocidad del sonido", "m/s", c, 1), out("t", "Tiempo del eco", "µs", t, 0, { kids: "Tiempo de ida y vuelta" }), out("t20", "Distancia si supones 20 °C", "cm", ((t / 1e6) * soundSpeed(20) * 100) / 2, 1)], say: `El sonido va y vuelve en ${(t / 1000).toFixed(2)} ms.`, draw: { d } };
  },
});

export const contactSwitch = defineModel({
  id: "contact-switch",
  title: "Sensor de contacto con resistencia pull-up",
  visual: "bumper",
  params: [
    { id: "pressed", label: "Botón", kids: "¿Chocó el robot?", unit: "", min: 0, max: 1, step: 1, value: 0, choices: [{ value: 0, label: "Sin tocar" }, { value: 1, label: "Presionado (choque)" }] },
    { id: "pullup", label: "Pull-up", kids: "Resistencia pull-up", unit: "", min: 0, max: 1, step: 1, value: 1, choices: [{ value: 1, label: "Con INPUT_PULLUP", kids: "Con pull-up" }, { value: 0, label: "Sin resistencia (pin al aire)", kids: "Sin pull-up (pin al aire)" }] },
  ],
  formula: ["con pull-up: suelto → HIGH, presionado → LOW (une el pin con GND)", "sin pull-up y suelto: el pin «flota» y lee valores al azar"],
  assumptions: "Interruptor ideal sin rebote; el rebote real se filtra en el programa.",
  compute: ({ pressed, pullup }) => {
    const floating = !pressed && !pullup;
    const level = pressed ? "LOW" : pullup ? "HIGH" : "flota (al azar)";
    return { outputs: [{ id: "level", label: "digitalRead()", kids: "Lo que lee la placa", unit: "", value: pressed ? 0 : pullup ? 1 : 0.5, text: level }, flag("hit", "El robot entiende", Boolean(pressed), "¡Choqué!", floating ? "No sé (lectura al azar)" : "Libre", "neutral")], status: floating ? "warn" : "ok", say: floating ? "Sin pull-up el pin escucha ruido: a veces lee 1 y a veces 0." : pressed ? "El botón une el pin con GND: lee LOW." : "La resistencia sube el pin a HIGH.", draw: { pressed: Boolean(pressed), pullup: Boolean(pullup), level } };
  },
});

export const tcrtCurve = defineModel({
  id: "tcrt-curve",
  title: "Caracterización del TCRT5000: distancia y superficie",
  visual: "plot",
  params: [
    { id: "h", label: "Altura", kids: "Altura del sensor sobre el piso", unit: "mm", min: 0.5, max: 15, step: 0.5, value: 2.5 },
    { id: "rhoW", label: "Reflectancia del blanco", unit: "", min: 0.5, max: 0.95, step: 0.05, value: 0.85 },
    { id: "rhoB", label: "Reflectancia del negro", unit: "", min: 0.02, max: 0.3, step: 0.02, value: 0.08 },
  ],
  formula: ["respuesta = 0.9·ρ·r(h)", "contraste = respuesta(blanco) − respuesta(negro)", "r(h) ajustada a la hoja: pico en 2.5 mm, 20 % en 0.2 y 15 mm"],
  assumptions: "Datos simulados con una curva didáctica ajustada a tres puntos de la hoja del TCRT5000; no es la curva medida de un sensor.",
  compute: ({ h, rhoW, rhoB }) => {
    const resp = (rho: number, x: number) => 0.9 * rho * tcrtRelative(x);
    const hs = range(0.5, 15, 59);
    return {
      outputs: [out("cw", "Respuesta en blanco", "%", resp(rhoW, h) * 100, 1, { kids: "Luz que regresa del blanco" }), out("cb", "Respuesta en negro", "%", resp(rhoB, h) * 100, 1, { kids: "Luz que regresa del negro" }), out("contrast", "Contraste", "%", (resp(rhoW, h) - resp(rhoB, h)) * 100, 1, { kids: "Diferencia entre blanco y negro" })],
      series: [
        { id: "w", label: "blanco", xLabel: "altura", xUnit: "mm", yLabel: "respuesta", yUnit: "%", points: hs.map((x) => ({ x, y: resp(rhoW, x) * 100 })) },
        { id: "b", label: "negro", xLabel: "altura", xUnit: "mm", yLabel: "respuesta", yUnit: "%", points: hs.map((x) => ({ x, y: resp(rhoB, x) * 100 })) },
      ],
    };
  },
});

export const weightedPosition = defineModel({
  id: "weighted-position",
  title: "Posición ponderada de la línea",
  visual: "plot",
  params: [
    { id: "n", label: "Sensores", unit: "", min: 3, max: 8, step: 1, value: 5, choices: [3, 5, 8].map((v) => ({ value: v, label: `${v} sensores` })) },
    { id: "x", label: "Posición real de la línea", kids: "Dónde está la línea", unit: "mm", min: -40, max: 40, step: 1, value: 6 },
    { id: "s", label: "Separación entre sensores", unit: "mm", min: 6, max: 20, step: 1, value: 12 },
    { id: "w", label: "Ancho de la línea", unit: "mm", min: 10, max: 30, step: 1, value: 19 },
  ],
  formula: ["vᵢ = fracción de la mancha del sensor i sobre la línea (0–1)", "x̂ = Σ vᵢ·xᵢ / Σ vᵢ", "error = x̂ − 0"],
  assumptions: "Lecturas ya normalizadas (0 piso, 1 línea), sin ruido; mancha de lectura de 4 mm de radio. Fuera del arreglo, Σ vᵢ = 0 y la posición no se puede estimar.",
  compute: ({ n, x, s, w }) => {
    const pos = Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * s);
    const spot = 4;
    const v = pos.map((p) => {
      const lo = Math.max(p - spot, x - w / 2);
      const hi = Math.min(p + spot, x + w / 2);
      return Math.max(0, hi - lo) / (2 * spot);
    });
    const sum = v.reduce((a, b) => a + b, 0);
    const est = sum > 0 ? v.reduce((a, vi, i) => a + vi * pos[i]!, 0) / sum : NaN;
    return {
      // Con la línea perdida no hay estimación: el error no es 0 sino desconocido (antes valía 0 y
      // cumplía un objetivo de «error pequeño» sin ver la línea).
      outputs: [
        out("est", "Posición estimada", "mm", Number.isFinite(est) ? est : 0, 1, { kids: "Dónde cree el robot que está la línea", ...(Number.isFinite(est) ? {} : { text: "línea perdida" }) }),
        out("err", "Error de estimación", "mm", Number.isFinite(est) ? est - x : Number.NaN, 1, { kids: "Qué tanto se equivoca", ...(Number.isFinite(est) ? {} : { text: "línea perdida" }) }),
        out("span", "Ancho del arreglo", "mm", (n - 1) * s, 0),
      ],
      series: [{ id: "v", label: "lecturas normalizadas", xLabel: "posición del sensor", xUnit: "mm", yLabel: "lectura", yUnit: "", points: pos.map((p, i) => ({ x: p, y: v[i]! })) }],
      status: Number.isFinite(est) ? "ok" : "bad",
    };
  },
});

export const colorSensor = defineModel({
  id: "color-sensor",
  title: "Sensor de color: canales y normalización",
  visual: "bars",
  params: [
    { id: "R", label: "Canal R (cuentas)", unit: "", min: 0, max: 4000, step: 10, value: 900 },
    { id: "Gc", label: "Canal G (cuentas)", unit: "", min: 0, max: 4000, step: 10, value: 1800 },
    { id: "B", label: "Canal B (cuentas)", unit: "", min: 0, max: 4000, step: 10, value: 800 },
    { id: "light", label: "Luz ambiente (escala)", unit: "×", min: 0.5, max: 2, step: 0.1, value: 1 },
  ],
  formula: ["Rn = R/(R+G+B), igual para G y B (cromaticidad)", "las proporciones no cambian si toda la luz sube o baja"],
  assumptions: "Datos simulados. La escala de luz multiplica los tres canales por igual (en la realidad la luz también cambia de color). Umbral de verde de ejemplo: Gn > 0.45.",
  compute: ({ R, Gc, B, light }) => {
    const r = R * light;
    const g = Gc * light;
    const b = B * light;
    const sum = r + g + b || 1;
    const gn = g / sum;
    return { outputs: [out("r", "R medido", "", r, 0), out("g", "G medido", "", g, 0), out("b", "B medido", "", b, 0), out("rn", "R normalizado", "", r / sum, 3), out("gn", "G normalizado", "", gn, 3), out("bn", "B normalizado", "", b / sum, 3), flag("green", "¿Marca verde?", gn > 0.45, "Verde", "No verde", "neutral")] };
  },
});

export const soundWave = defineModel({
  id: "sound-wave",
  title: "Ondas sonoras: frecuencia y longitud de onda",
  visual: "plot",
  params: [
    { id: "f", label: "Frecuencia", unit: "kHz", min: 0.1, max: 60, step: 0.1, value: 40 },
    { id: "T", label: "Temperatura", unit: "°C", min: 0, max: 40, step: 1, value: 20 },
  ],
  formula: ["λ = c / f", "c ≈ 331.3 + 0.606·T"],
  assumptions: "Aire seco; el HC-SR04 trabaja a 40 kHz (hoja de datos citada en la biblioteca), fuera del oído humano (≈ 20 Hz–20 kHz).",
  compute: ({ f, T }) => {
    const c = soundSpeed(T);
    const lam = (c / (f * 1000)) * 1000;
    const xs = range(0, 4 * lam, 120);
    return { outputs: [out("lam", "Longitud de onda", "mm", lam, 2), out("c", "Velocidad del sonido", "m/s", c, 1), flag("aud", "¿Audible para personas?", f <= 20, "Sí", "No (ultrasonido)")], series: [{ id: "p", label: "presión", xLabel: "x", xUnit: "mm", yLabel: "presión", yUnit: "rel.", points: xs.map((x) => ({ x, y: Math.sin((2 * Math.PI * x) / lam) })) }] };
  },
});

export const opticalTof = defineModel({
  id: "optical-tof",
  title: "Tiempo de vuelo con luz",
  visual: "bars",
  params: [
    { id: "d", label: "Distancia", unit: "mm", min: 30, max: 2000, step: 10, value: 300 },
    { id: "res", label: "Resolución del reloj de medición", unit: "ps", min: 10, max: 1000, step: 10, value: 100 },
  ],
  formula: ["t = 2·d / c, c = 299 792 458 m/s", "resolución en distancia = c·Δt / 2"],
  assumptions: "Pulso ideal. Los sensores comerciales no miden un solo pulso: promedian muchos o miden fase; consulta la hoja del tuyo.",
  compute: ({ d, res }) => {
    const c = 299792458;
    const t = ((2 * d) / 1000 / c) * 1e12;
    return { outputs: [out("t", "Tiempo de ida y vuelta", "ps", t, 0), out("dres", "Resolución de distancia", "mm", ((c * res * 1e-12) / 2) * 1000, 1), out("ratio", "Comparado con el sonido", "veces más rápido", c / 343, 0)] };
  },
});

export const beamCone = defineModel({
  id: "beam-cone",
  title: "Ángulo de detección de un sensor",
  visual: "cone",
  params: [
    { id: "half", label: "Semiángulo del cono", unit: "°", min: 2, max: 30, step: 1, value: 15 },
    { id: "d", label: "Distancia al objeto", unit: "cm", min: 5, max: 200, step: 5, value: 60 },
    { id: "off", label: "Desplazamiento lateral del objeto", unit: "cm", min: 0, max: 60, step: 1, value: 10 },
    { id: "wall", label: "Separación entre pared lateral y eje del sensor", unit: "cm", min: 5, max: 60, step: 1, value: 15 },
  ],
  formula: ["ancho del haz a distancia d = 2·d·tan(semiángulo)", "objeto detectado si |desplazamiento| ≤ d·tan(semiángulo)", "el haz toca la pared lateral a d = separación / tan(semiángulo)"],
  assumptions: "Cono ideal de bordes nítidos; en la realidad la sensibilidad decae poco a poco y depende del material.",
  compute: ({ half, d, off, wall }) => {
    const t = Math.tan((half * Math.PI) / 180);
    const width = 2 * d * t;
    const seen = off <= d * t;
    return { outputs: [out("width", "Ancho del haz", "cm", width, 1), flag("seen", "¿Detecta el objeto?", seen, "Sí", "No"), out("wallHit", "Distancia a la que el haz ve la pared lateral", "cm", wall / t, 0)], draw: { half, d, off } };
  },
});

export const ultrasonicCrosstalk = defineModel({
  id: "ultrasonic-crosstalk",
  title: "Interferencia entre sensores ultrasónicos",
  visual: "bars",
  params: [
    { id: "dA", label: "Distancia que mide el sensor A", unit: "cm", min: 10, max: 300, step: 5, value: 120 },
    { id: "dB", label: "Camino del eco de B que llega a A", unit: "cm", min: 10, max: 300, step: 5, value: 60 },
    { id: "gap", label: "Retardo entre disparos de A y B", unit: "ms", min: 0, max: 60, step: 1, value: 0 },
  ],
  formula: ["eco propio de A llega en tA = dA·2/c", "eco de B llega a A en tB = gap + camino/c", "si tB < tA, A mide el eco equivocado"],
  assumptions: "Ambos a 40 kHz y del mismo tipo (A no distingue su pulso del de B). c = 343 m/s. El camino del eco de B es la distancia total del recorrido B → objeto → A.",
  compute: ({ dA, dB, gap }) => {
    const c = 34300;
    const tA = ((2 * dA) / c) * 1000;
    const tB = gap + (dB / c) * 1000;
    const wrong = tB < tA;
    const measured = wrong ? (tB / 1000) * c / 2 : dA;
    return { outputs: [out("tA", "Eco propio llega en", "ms", tA, 2), out("tB", "Eco ajeno llega en", "ms", tB, 2), out("meas", "Distancia que reporta A", "cm", measured, 1), flag("ok", "Resultado", !wrong, "Correcto", "Interferencia")], status: wrong ? "bad" : "ok" };
  },
});

export const precisionAccuracy = defineModel({
  id: "precision-accuracy",
  title: "Precisión y exactitud de mediciones",
  visual: "scatter",
  params: [
    { id: "bias", label: "Sesgo (error sistemático)", unit: "cm", min: -5, max: 5, step: 0.5, value: 2 },
    { id: "sd", label: "Dispersión (error aleatorio σ)", unit: "cm", min: 0.1, max: 5, step: 0.1, value: 0.5 },
    { id: "n", label: "Mediciones", unit: "", min: 5, max: 100, step: 5, value: 30 },
  ],
  formula: ["exactitud ↔ |media − valor real|", "precisión ↔ desviación estándar"],
  assumptions: "Datos simulados con semilla fija: valor real 50 cm, ruido gaussiano.",
  compute: ({ bias, sd, n }) => {
    const rnd = mulberry32(42);
    const xs = Array.from({ length: n }, () => 50 + bias + sd * gaussian(rnd, 1));
    const mean = xs.reduce((a, b) => a + b, 0) / n;
    const std = Math.sqrt(xs.reduce((a, b) => a + (b - mean) ** 2, 0) / (n - 1));
    return { outputs: [out("mean", "Media", "cm", mean, 2), out("err", "Error de exactitud", "cm", mean - 50, 2), out("std", "Desviación estándar", "cm", std, 2)], series: [{ id: "m", label: "mediciones", xLabel: "medición", xUnit: "#", yLabel: "valor", yUnit: "cm", points: xs.map((y, i) => ({ x: i + 1, y })) }, { id: "true", label: "valor real", xLabel: "", xUnit: "", yLabel: "", yUnit: "", points: [{ x: 1, y: 50 }, { x: n, y: 50 }], reference: true }] };
  },
});

export const rangeResolution = defineModel({
  id: "range-resolution",
  title: "Rango y resolución de un sensor",
  visual: "plot",
  params: [
    { id: "min", label: "Distancia mínima medible", unit: "cm", min: 0, max: 10, step: 1, value: 2 },
    { id: "max", label: "Distancia máxima medible", unit: "cm", min: 50, max: 400, step: 10, value: 400 },
    { id: "res", label: "Resolución", unit: "cm", min: 0.1, max: 5, step: 0.1, value: 1 },
    { id: "d", label: "Distancia real", unit: "cm", min: 0, max: 450, step: 0.1, value: 37.4 },
  ],
  formula: ["lectura = round(d / resolución) · resolución, si min ≤ d ≤ max", "fuera de rango: sin lectura válida"],
  assumptions: "Sensor sin ruido para aislar el efecto del rango y la resolución.",
  compute: ({ min, max, res, d }) => {
    const valid = d >= min && d <= max;
    const r = Math.round(d / res) * res;
    return { outputs: [out("r", "Lectura", "cm", valid ? r : 0, 2, valid ? {} : { text: "fuera de rango" }), out("q", "Error por resolución", "cm", valid ? r - d : 0, 2)], series: [{ id: "s", label: "lectura", xLabel: "d", xUnit: "cm", yLabel: "lectura", yUnit: "cm", points: range(0, 60, 241).map((x) => ({ x, y: x >= min && x <= max ? Math.round(x / res) * res : 0 })), step: true }], status: valid ? "ok" : "bad" };
  },
});

export const accelTilt = defineModel({
  id: "accel-tilt",
  title: "Acelerómetro: gravedad e inclinación",
  visual: "bars",
  params: [
    { id: "pitch", label: "Inclinación real", unit: "°", min: -90, max: 90, step: 1, value: 20 },
    { id: "ax", label: "Aceleración de avance del robot", unit: "m/s²", min: -3, max: 3, step: 0.1, value: 0 },
  ],
  formula: ["ax_medida = g·sen(pitch) + a_avance", "az_medida = g·cos(pitch)", "pitch estimado = atan2(ax, az)"],
  assumptions: "Acelerómetro ideal; mide aceleración específica (gravedad + movimiento). Al acelerar, la inclinación estimada se equivoca.",
  compute: ({ pitch, ax }) => {
    const g = 9.81;
    const th = (pitch * Math.PI) / 180;
    const mx = g * Math.sin(th) + ax;
    const mz = g * Math.cos(th);
    const est = (Math.atan2(mx, mz) * 180) / Math.PI;
    return { outputs: [out("mx", "Lectura eje X", "m/s²", mx, 2), out("mz", "Lectura eje Z", "m/s²", mz, 2), out("est", "Inclinación estimada", "°", est, 1), out("err", "Error", "°", est - pitch, 1)] };
  },
});

export const gyroDrift = defineModel({
  id: "gyro-drift",
  title: "Giroscopio: integrar la velocidad angular y la deriva",
  visual: "plot",
  params: [
    { id: "bias", label: "Sesgo del giroscopio", unit: "°/s", min: -2, max: 2, step: 0.1, value: 0.5 },
    { id: "noise", label: "Ruido", unit: "°/s", min: 0, max: 2, step: 0.1, value: 0.3 },
    { id: "T", label: "Duración", unit: "s", min: 10, max: 120, step: 10, value: 60 },
  ],
  formula: ["θ(t) = Σ ω_medida · Δt", "con sesgo b: error ≈ b·t (crece sin límite)"],
  assumptions: "Datos simulados (semilla fija): el robot está quieto, así que el ángulo real es 0°; Δt = 10 ms.",
  compute: ({ bias, noise, T }) => {
    const rnd = mulberry32(7);
    let th = 0;
    const pts: Point[] = [];
    const dt = 0.01;
    // N pasos de Δt cubren exactamente T segundos (antes se integraba un paso de más).
    const N = Math.round(T / dt);
    for (let i = 0; i <= N; i++) {
      if (i % 50 === 0) pts.push({ x: i * dt, y: th });
      if (i < N) th += (bias + noise * gaussian(rnd, 1)) * dt;
    }
    return { outputs: [out("final", "Ángulo integrado al final", "°", th, 2), out("pred", "Deriva esperada por sesgo (b·t)", "°", bias * T, 2)], series: [{ id: "th", label: "ángulo integrado", xLabel: "t", xUnit: "s", yLabel: "θ", yUnit: "°", points: pts }] };
  },
});

export const complementary = defineModel({
  id: "complementary-filter",
  title: "Filtro complementario: giroscopio + acelerómetro",
  visual: "plot",
  params: [
    { id: "alpha", label: "α (peso del giroscopio)", unit: "", min: 0, max: 1, step: 0.01, value: 0.98 },
    { id: "bias", label: "Sesgo del giroscopio", unit: "°/s", min: 0, max: 3, step: 0.1, value: 1 },
    { id: "anoise", label: "Ruido del acelerómetro", unit: "°", min: 0, max: 10, step: 0.5, value: 4 },
  ],
  formula: ["θ = α·(θ + ω·Δt) + (1 − α)·θ_acel"],
  assumptions: "Datos simulados con semilla fija: inclinación real que cambia en escalón de 0° a 20° en t = 2 s; Δt = 10 ms.",
  compute: ({ alpha, bias, anoise }) => {
    const rnd = mulberry32(3);
    const dt = 0.01;
    let th = 0;
    let gyro = 0;
    let real = 0;
    const tr: Point[] = [];
    const tf: Point[] = [];
    const tg: Point[] = [];
    const ta: Point[] = [];
    let sqErr = 0;
    let n = 0;
    for (let i = 0; i <= 800; i++) {
      const t = i * dt;
      const prev = real;
      real = t < 2 ? 0 : t < 2.5 ? ((t - 2) / 0.5) * 20 : 20;
      const w = (real - prev) / dt + bias;
      const acc = real + anoise * gaussian(rnd, 1);
      th = alpha * (th + w * dt) + (1 - alpha) * acc;
      gyro += w * dt;
      if (i % 8 === 0) {
        tr.push({ x: t, y: real });
        tf.push({ x: t, y: th });
        tg.push({ x: t, y: gyro });
        ta.push({ x: t, y: acc });
      }
      if (t > 4) {
        sqErr += (th - real) ** 2;
        n++;
      }
    }
    return {
      outputs: [out("rmse", "Error RMS después de 4 s", "°", Math.sqrt(sqErr / n), 2), out("end", "Estimación final", "°", th, 2)],
      series: [
        { id: "a", label: "solo acelerómetro", xLabel: "t", xUnit: "s", yLabel: "θ", yUnit: "°", points: ta },
        { id: "g", label: "solo giroscopio", xLabel: "t", xUnit: "s", yLabel: "θ", yUnit: "°", points: tg },
        { id: "f", label: "filtro", xLabel: "t", xUnit: "s", yLabel: "θ", yUnit: "°", points: tf },
        { id: "r", label: "real", xLabel: "t", xUnit: "s", yLabel: "θ", yUnit: "°", points: tr, reference: true },
      ],
    };
  },
});

export const magnetometer = defineModel({
  id: "magnetometer",
  title: "Magnetómetro: rumbo y perturbaciones",
  visual: "bars",
  params: [
    { id: "heading", label: "Rumbo real", unit: "°", min: 0, max: 359, step: 1, value: 45 },
    { id: "hard", label: "Campo de un motor cercano (eje X)", unit: "µT", min: 0, max: 40, step: 1, value: 0 },
  ],
  formula: ["Bx = B·cos(rumbo) + perturbación, By = −B·sin(rumbo)", "rumbo = atan2(−By, Bx)", "B horizontal de ejemplo = 25 µT"],
  assumptions: "Sensor horizontal; el campo horizontal terrestre varía según el lugar (aquí 25 µT de ejemplo). Una perturbación fija (imán, motor) desplaza la lectura: se corrige calibrando.",
  compute: ({ heading, hard }) => {
    const B = 25;
    const th = (heading * Math.PI) / 180;
    const bx = B * Math.cos(th) + hard;
    const by = -B * Math.sin(th);
    let est = (Math.atan2(-by, bx) * 180) / Math.PI;
    if (est < 0) est += 360;
    let err = est - heading;
    if (err > 180) err -= 360;
    if (err < -180) err += 360;
    return { outputs: [out("bx", "Bx", "µT", bx, 1), out("by", "By", "µT", by, 1), out("est", "Rumbo calculado", "°", est, 1), out("err", "Error", "°", err, 1)] };
  },
});

export const encoderTicks = defineModel({
  id: "encoder-ticks",
  title: "Encoder incremental: pulsos y distancia",
  visual: "plot",
  params: [
    { id: "cpr", label: "Pulsos por vuelta del eje del motor", unit: "", min: 3, max: 64, step: 1, value: 12 },
    { id: "ratio", label: "Reducción", unit: ":1", min: 1, max: 100, step: 1, value: 30 },
    { id: "d", label: "Diámetro de la rueda", unit: "mm", min: 20, max: 80, step: 1, value: 42 },
    { id: "dist", label: "Distancia recorrida", unit: "cm", min: 1, max: 100, step: 1, value: 30 },
  ],
  formula: ["pulsos por vuelta de rueda = CPR · reducción", "mm por pulso = π·d / (CPR · reducción)", "pulsos = distancia / (mm por pulso)"],
  assumptions: "Un canal contando solo flancos de subida, sin deslizamiento de la rueda.",
  compute: ({ cpr, ratio, d, dist }) => {
    const ppr = cpr * ratio;
    const mmpp = (Math.PI * d) / ppr;
    return { outputs: [out("ppr", "Pulsos por vuelta de rueda", "", ppr, 0), out("mmpp", "Distancia por pulso", "mm", mmpp, 3), out("count", "Pulsos contados", "", Math.floor((dist * 10) / mmpp), 0)] };
  },
});

export const quadrature = defineModel({
  id: "quadrature",
  title: "Encoder en cuadratura: canales A y B",
  visual: "plot",
  params: [
    { id: "dir", label: "Sentido de giro", unit: "", min: -1, max: 1, step: 2, value: 1, choices: [{ value: 1, label: "Adelante" }, { value: -1, label: "Atrás" }] },
    { id: "cycles", label: "Ciclos mostrados", unit: "", min: 1, max: 4, step: 1, value: 2 },
  ],
  formula: ["B está desfasada 90° de A", "adelante: A sube cuando B está en LOW", "atrás: A sube cuando B está en HIGH", "x4: se cuentan los 4 flancos de cada ciclo"],
  assumptions: "Señales ideales sin rebote ni ruido; un encoder real necesita filtrado o lectura por interrupciones.",
  compute: ({ dir, cycles }) => {
    const A: Point[] = [];
    const B: Point[] = [];
    let count = 0;
    let prevA = 0;
    let prevB = 0;
    for (let i = 0; i <= cycles * 4; i++) {
      const phase = dir > 0 ? i : -i;
      const q = ((phase % 4) + 4) % 4;
      const a = q === 1 || q === 2 ? 1 : 0;
      const b = q === 2 || q === 3 ? 1 : 0;
      A.push({ x: i, y: a + 1.5 });
      B.push({ x: i, y: b });
      if (i > 0 && (a !== prevA || b !== prevB)) count += dir;
      prevA = a;
      prevB = b;
    }
    return {
      outputs: [out("count", "Cuenta x4", "", count, 0), { id: "dirOut", label: "Sentido detectado", unit: "", value: dir, text: dir > 0 ? "adelante" : "atrás" }],
      series: [
        { id: "A", label: "A", xLabel: "cuarto de ciclo", xUnit: "", yLabel: "nivel", yUnit: "", points: A, step: true },
        { id: "B", label: "B", xLabel: "cuarto de ciclo", xUnit: "", yLabel: "nivel", yUnit: "", points: B, step: true },
      ],
    };
  },
});

export const thermometer = defineModel({
  id: "thermometer",
  title: "Sensor de temperatura analógico",
  visual: "bars",
  params: [
    { id: "T", label: "Temperatura real", unit: "°C", min: -10, max: 60, step: 1, value: 37 },
    { id: "mvc", label: "Sensibilidad del sensor", unit: "mV/°C", min: 5, max: 20, step: 1, value: 10 },
    { id: "off", label: "Voltaje a 0 °C", unit: "mV", min: 0, max: 600, step: 50, value: 500 },
  ],
  formula: ["V = V₀ + S·T", "T = (V − V₀) / S", "lectura de 10 bits con referencia de 5 V"],
  assumptions: "Sensor lineal de ejemplo (sensibilidad y desplazamiento ajustables); cada modelo real publica los suyos en su hoja. Un sensor sin contacto mide superficies, no el aire.",
  compute: ({ T, mvc, off }) => {
    const V = (off + mvc * T) / 1000;
    const code = Math.min(1023, Math.max(0, Math.round((V / 5) * 1023)));
    const back = ((code / 1023) * 5 * 1000 - off) / mvc;
    return { outputs: [out("V", "Voltaje del sensor", "V", V, 3), out("code", "analogRead()", "", code, 0), out("back", "Temperatura reconstruida", "°C", back, 2), out("q", "Resolución en temperatura", "°C", (5000 / 1024) / mvc, 3)] };
  },
});

export const SENSOR_MODELS: Model[] = [
  spectrum,
  irReflect,
  lineThreshold,
  lightSensor,
  ultrasonicEcho,
  contactSwitch,
  tcrtCurve,
  weightedPosition,
  colorSensor,
  soundWave,
  opticalTof,
  beamCone,
  ultrasonicCrosstalk,
  precisionAccuracy,
  rangeResolution,
  accelTilt,
  gyroDrift,
  complementary,
  magnetometer,
  encoderTicks,
  quadrature,
  thermometer,
];
