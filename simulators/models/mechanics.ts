/**
 * Modelos de mecánica y física (primaria y secundaria). Física clásica de cuerpo rígido con
 * supuestos explícitos; los coeficientes de fricción son valores ilustrativos que cada equipo
 * debe medir en su pista.
 */
import { G, defineModel, flag, out, range, type Model } from "./types";

const deg = (r: number) => (r * 180) / Math.PI;
const rad = (d: number) => (d * Math.PI) / 180;

/** Superficies con coeficientes de fricción estática ILUSTRATIVOS (no medidos). */
export const SURFACES = [
  { value: 0.2, label: "Lisa y resbalosa (μ ≈ 0.2)", kids: "Piso encerado: resbala" },
  { value: 0.5, label: "Cartón o madera (μ ≈ 0.5)", kids: "Cartón o madera: agarra regular" },
  { value: 0.9, label: "Hule sobre tapete (μ ≈ 0.9)", kids: "Tapete: agarra mucho" },
];

export const wheelSpeed = defineModel({
  id: "wheel-speed",
  title: "Tamaño de rueda y velocidad",
  visual: "wheel",
  params: [
    { id: "d", label: "Diámetro de la rueda", kids: "Tamaño de la rueda", unit: "cm", min: 2, max: 12, step: 0.5, value: 4 },
    { id: "rpm", label: "Vueltas del eje por minuto", kids: "Vueltas por minuto", unit: "rpm", min: 30, max: 300, step: 10, value: 120 },
  ],
  formula: ["distancia por vuelta = π · d", "v = π · d · rpm / 60"],
  assumptions: "La rueda no patina y gira junto con el eje. La velocidad del eje no depende del tamaño de la rueda (motor sin carga).",
  compute: ({ d, rpm }) => {
    const perTurn = Math.PI * d;
    const v = (perTurn * rpm) / 60;
    return {
      outputs: [out("perTurn", "Avance por vuelta", "cm", perTurn, 1, { kids: "Avanza en una vuelta" }), out("v", "Velocidad", "cm/s", v, 1, { kids: "Rapidez" })],
      say: `Cada vuelta avanza ${perTurn.toFixed(1)} cm: ${v.toFixed(0)} cm cada segundo.`,
      draw: { d, rpm },
    };
  },
});

export const axleCoupling = defineModel({
  id: "axle-coupling",
  title: "Rueda y eje",
  visual: "wheel",
  params: [
    { id: "fixed", label: "Rueda fija al eje", kids: "¿La rueda está apretada al eje?", unit: "", min: 0, max: 1, step: 1, value: 0, choices: [{ value: 0, label: "Floja (gira suelta)" }, { value: 1, label: "Apretada al eje" }] },
    { id: "turns", label: "Vueltas del eje", kids: "Vueltas que da el eje", unit: "vueltas", min: 1, max: 10, step: 1, value: 3 },
    { id: "d", label: "Diámetro de la rueda", kids: "Tamaño de la rueda", unit: "cm", min: 3, max: 10, step: 0.5, value: 6 },
  ],
  formula: ["vueltas de la rueda = vueltas del eje (si están unidos)", "avance = vueltas · π · d"],
  assumptions: "Si la rueda está floja, el eje gira dentro de ella sin arrastrarla (caso extremo de una unión mal apretada).",
  compute: ({ fixed, turns, d }) => {
    const wheelTurns = fixed ? turns : 0;
    const dist = wheelTurns * Math.PI * d;
    return {
      outputs: [out("wheelTurns", "Vueltas de la rueda", "vueltas", wheelTurns, 0), out("dist", "Avance del robot", "cm", dist, 1, { kids: "Cuánto avanza" })],
      say: fixed ? `El eje empuja a la rueda: el robot avanza ${dist.toFixed(0)} cm.` : "El eje gira, pero la rueda floja no se mueve: el robot no avanza.",
      status: fixed ? "ok" : "bad",
      draw: { d, rpm: fixed ? 60 : 0 },
    };
  },
});

export const rampGrip = defineModel({
  id: "ramp-grip",
  title: "Fricción en una rampa",
  visual: "ramp",
  params: [
    { id: "mu", label: "Superficie", kids: "Piso", unit: "", min: 0.2, max: 0.9, step: 0.1, value: 0.2, choices: SURFACES },
    { id: "angle", label: "Inclinación de la rampa", kids: "Qué tan empinada", unit: "°", min: 0, max: 45, step: 1, value: 20 },
  ],
  formula: ["agarre máximo = μ · m · g · cos θ", "fuerza que lo jala hacia abajo = m · g · sen θ", "sube sin patinar si tan θ ≤ μ"],
  assumptions: "Todo el peso descansa sobre ruedas con tracción y el motor tiene fuerza de sobra: lo que limita es el agarre. μ son valores ilustrativos; mide el de tu pista.",
  compute: ({ mu, angle }) => {
    const limit = deg(Math.atan(mu));
    const climbs = angle <= limit + 1e-9;
    return {
      outputs: [out("limit", "Rampa máxima sin patinar", "°", limit, 0, { kids: "Rampa más empinada que puede subir" }), flag("climbs", "Resultado", climbs, "Sube", "Patina")],
      say: climbs ? `Las ruedas agarran: sube rampas de hasta ${limit.toFixed(0)}°.` : `Las ruedas patinan: con este piso solo sube hasta ${limit.toFixed(0)}°.`,
      status: climbs ? "ok" : "bad",
      draw: { angle, slips: !climbs },
    };
  },
});

export const pushForce = defineModel({
  id: "push-force",
  title: "Fuerza, masa y movimiento",
  visual: "bars",
  params: [
    { id: "F", label: "Fuerza de empuje de los motores", kids: "Qué tan fuerte empuja", unit: "N", min: 0, max: 5, step: 0.1, value: 1 },
    { id: "m", label: "Masa del robot", kids: "Qué tan pesado es", unit: "kg", min: 0.2, max: 2, step: 0.1, value: 0.8 },
    { id: "mu", label: "Resistencia al rodar (coeficiente)", unit: "", min: 0, max: 0.2, step: 0.01, value: 0.05 },
  ],
  formula: ["F_neta = F − μr · m · g", "a = F_neta / m (segunda ley de Newton)", "d(2 s) = ½ · a · t²"],
  assumptions: "Empuje constante, resistencia al rodar proporcional al peso (μr ilustrativo), sin aire ni límite de velocidad del motor. Si el empuje no supera la resistencia, el robot no arranca.",
  compute: ({ F, m, mu }) => {
    const resist = mu * m * G;
    const net = Math.max(0, F - resist);
    const a = net / m;
    const d2 = 0.5 * a * 4;
    return {
      outputs: [out("net", "Fuerza neta", "N", net, 2, { kids: "Empuje que sí lo mueve" }), out("a", "Aceleración", "m/s²", a, 2, { kids: "Qué tan rápido gana velocidad" }), out("d2", "Distancia en 2 s", "m", d2, 2, { kids: "Cuánto avanza en 2 segundos" })],
      series: [{ id: "x", label: "Posición", xLabel: "tiempo", xUnit: "s", yLabel: "posición", yUnit: "m", points: range(0, 2, 21).map((t) => ({ x: t, y: 0.5 * a * t * t })) }],
      say: net === 0 ? "El empuje no alcanza para vencer la resistencia: no se mueve." : `Se mueve: en 2 segundos recorre ${d2.toFixed(2)} m.`,
      status: net === 0 ? "bad" : "ok",
    };
  },
});

export const speedTrack = defineModel({
  id: "speed-track",
  title: "Velocidad en una pista",
  visual: "robot-path",
  params: [
    { id: "v", label: "Velocidad del robot", kids: "Rapidez", unit: "cm/s", min: 5, max: 60, step: 1, value: 10 },
    { id: "L", label: "Largo de la pista", kids: "Largo de la pista", unit: "cm", min: 50, max: 300, step: 10, value: 100 },
  ],
  formula: ["v = d / t", "t = d / v"],
  assumptions: "Velocidad constante desde el inicio (sin aceleración) y trayectoria recta.",
  compute: ({ v, L }) => {
    const t = L / v;
    return {
      outputs: [out("t", "Tiempo para cruzar", "s", t, 1, { kids: "Segundos que tarda" })],
      series: [{ id: "x", label: "Distancia recorrida", xLabel: "tiempo", xUnit: "s", yLabel: "distancia", yUnit: "cm", points: range(0, t, 11).map((x) => ({ x, y: v * x })) }],
      say: `A ${v} cm por segundo cruza ${L} cm en ${t.toFixed(1)} s.`,
      draw: { vl: 1, vr: 1, len: L },
    };
  },
});

export const leverTorque = defineModel({
  id: "lever-torque",
  title: "Palanca y torque",
  visual: "lever",
  params: [
    { id: "r", label: "Distancia de la fuerza al eje", kids: "Largo de la palanca", unit: "cm", min: 2, max: 20, step: 1, value: 4 },
    { id: "F", label: "Fuerza aplicada", kids: "Fuerza", unit: "N", min: 1, max: 10, step: 0.5, value: 2 },
    { id: "need", label: "Torque necesario para girar la carga", unit: "N·cm", min: 10, max: 60, step: 5, value: 30 },
  ],
  formula: ["τ = F · r (fuerza perpendicular a la palanca)", "gira si τ ≥ τ necesario"],
  assumptions: "Fuerza perpendicular a la palanca, palanca rígida y sin fricción en el eje.",
  compute: ({ r, F, need }) => {
    const tau = F * r;
    const turns = tau >= need;
    return {
      outputs: [out("tau", "Torque producido", "N·cm", tau, 1, { kids: "Fuerza de giro" }), flag("turns", "Resultado", turns, "Gira la carga", "No alcanza")],
      say: turns ? `Con ${r} cm de palanca logras ${tau.toFixed(0)} N·cm: la carga gira.` : `${tau.toFixed(0)} N·cm no alcanzan; necesitas ${need}. Prueba una palanca más larga.`,
      status: turns ? "ok" : "bad",
      draw: { r, F, turns },
    };
  },
});

export const gearPair = defineModel({
  id: "gear-pair",
  title: "Par de engranajes",
  visual: "gears",
  params: [
    { id: "z1", label: "Dientes del engranaje del motor", kids: "Engrane del motor", unit: "dientes", min: 8, max: 60, step: 2, value: 20 },
    { id: "z2", label: "Dientes del engranaje de la rueda", kids: "Engrane de la rueda", unit: "dientes", min: 8, max: 60, step: 2, value: 20 },
    { id: "rpm", label: "Velocidad del motor", unit: "rpm", min: 60, max: 600, step: 30, value: 300 },
    { id: "tau", label: "Torque del motor", unit: "N·cm", min: 1, max: 20, step: 1, value: 5 },
    { id: "need", label: "Torque que pide la pendiente", unit: "N·cm", min: 0, max: 40, step: 1, value: 12 },
  ],
  formula: ["i = z2 / z1", "rpm salida = rpm entrada / i", "τ salida = τ entrada · i (ideal)"],
  assumptions: "Engranajes ideales (eficiencia 100 %, sin holgura). En uno real se pierde parte del torque por fricción.",
  compute: ({ z1, z2, rpm, tau, need }) => {
    const i = z2 / z1;
    const rpmOut = rpm / i;
    const tauOut = tau * i;
    const climbs = tauOut >= need;
    return {
      outputs: [
        out("ratio", "Relación de transmisión", ":1", i, 2, { kids: "Vueltas del motor por cada vuelta de la rueda" }),
        out("rpmOut", "Velocidad de la rueda", "rpm", rpmOut, 0, { kids: "Rapidez de la rueda" }),
        out("tauOut", "Torque en la rueda", "N·cm", tauOut, 1, { kids: "Fuerza de giro de la rueda" }),
        flag("climbs", "¿Sube la pendiente?", climbs, "Sube", "No sube"),
      ],
      say: i > 1 ? `El engrane grande gira más lento pero con más fuerza (${i.toFixed(1)} veces).` : i < 1 ? "El engrane chico de la rueda gira más rápido, pero con menos fuerza." : "Engranes iguales: misma rapidez y misma fuerza.",
      status: climbs ? "ok" : "bad",
      draw: { z1, z2, rpm },
    };
  },
});

export const tipOver = defineModel({
  id: "tip-over",
  title: "Centro de gravedad y vuelco",
  visual: "tip",
  params: [
    { id: "x", label: "Distancia del centro de gravedad a la rueda trasera", kids: "Dónde va la batería (desde atrás)", unit: "cm", min: 1, max: 10, step: 0.5, value: 2 },
    { id: "h", label: "Altura del centro de gravedad", kids: "Qué tan alta va la batería", unit: "cm", min: 2, max: 12, step: 0.5, value: 8 },
    { id: "angle", label: "Inclinación de la rampa", kids: "Rampa", unit: "°", min: 0, max: 45, step: 1, value: 25 },
  ],
  formula: ["ángulo crítico = arctan(x / h)", "se vuelca hacia atrás si θ > ángulo crítico"],
  assumptions: "Robot rígido subiendo en línea recta, sin aceleración ni golpes y sin que las ruedas patinen. x se mide sobre la base del robot, desde el punto de apoyo trasero.",
  compute: ({ x, h, angle }) => {
    const crit = deg(Math.atan(x / h));
    const tips = angle > crit;
    return {
      outputs: [out("crit", "Rampa máxima antes de volcar", "°", crit, 0, { kids: "Rampa más empinada sin voltearse" }), flag("tips", "Resultado", !tips, "Estable", "Se vuelca")],
      say: tips ? `Se voltea: con el peso tan alto y atrás solo aguanta ${crit.toFixed(0)}°.` : `Estable: aguanta hasta ${crit.toFixed(0)}° de rampa.`,
      status: tips ? "bad" : "ok",
      draw: { x, h, angle, tips },
    };
  },
});

export const diffWheels = defineModel({
  id: "diff-wheels",
  title: "Movimiento diferencial",
  visual: "robot-path",
  params: [
    { id: "vl", label: "Rueda izquierda", kids: "Rueda izquierda", unit: "%", min: -100, max: 100, step: 10, value: 50 },
    { id: "vr", label: "Rueda derecha", kids: "Rueda derecha", unit: "%", min: -100, max: 100, step: 10, value: 50 },
    { id: "b", label: "Separación entre ruedas", unit: "cm", min: 8, max: 20, step: 1, value: 12 },
  ],
  formula: ["v = (vR + vL) / 2", "ω = (vR − vL) / b", "R = v / ω"],
  assumptions: "100 % = 20 cm/s en cada rueda. Ruedas sin patinar y rueda loca libre. Se dibuja la trayectoria de 3 s.",
  compute: ({ vl, vr, b }) => {
    const VL = (vl / 100) * 20;
    const VR = (vr / 100) * 20;
    const v = (VR + VL) / 2;
    const w = (VR - VL) / b;
    const R = Math.abs(w) < 1e-9 ? Infinity : v / w;
    let kind = "quieto";
    if (Math.abs(w) < 1e-9 && Math.abs(v) > 1e-9) kind = v > 0 ? "avanza recto" : "retrocede recto";
    else if (Math.abs(v) < 1e-9 && Math.abs(w) > 1e-9) kind = "gira en su lugar";
    else if (Math.abs(w) > 1e-9) kind = w > 0 ? "curva a la izquierda" : "curva a la derecha";
    const pts: { x: number; y: number }[] = [];
    let x = 0;
    let y = 0;
    let th = Math.PI / 2;
    for (let i = 0; i <= 60; i++) {
      pts.push({ x, y });
      x += v * Math.cos(th) * 0.05;
      y += v * Math.sin(th) * 0.05;
      th += w * 0.05;
    }
    return {
      outputs: [
        out("v", "Velocidad del centro", "cm/s", v, 1),
        out("w", "Velocidad de giro", "rad/s", w, 2),
        out("R", "Radio de giro", "cm", Number.isFinite(R) ? Math.abs(R) : 0, 1, Number.isFinite(R) ? { kids: "Radio de la curva" } : { kids: "Radio de la curva", text: "infinito (recta)" }),
        { id: "kind", label: "Movimiento", unit: "", value: kind === "avanza recto" ? 1 : kind === "gira en su lugar" ? 2 : kind.startsWith("curva") ? 3 : kind === "retrocede recto" ? 4 : 0, text: kind },
      ],
      say: `El robot ${kind}.`,
      draw: { path: pts.flatMap((p) => [p.x, p.y]), heading: th },
    };
  },
});

export const motorLoad = defineModel({
  id: "motor-load",
  title: "Motor DC: voltaje, carga y velocidad",
  visual: "motor",
  params: [
    { id: "V", label: "Voltaje aplicado", kids: "Pilas (voltaje)", unit: "V", min: 0, max: 6, step: 0.5, value: 3 },
    { id: "load", label: "Torque de carga", kids: "Qué tan pesada es la carga", unit: "mN·m", min: 0, max: 20, step: 1, value: 2 },
  ],
  formula: ["ω = (V − I·R) / k", "I = τcarga / k", "motor de ejemplo: k = 0.005 V·s/rad, R = 3 Ω"],
  assumptions: "Modelo de régimen permanente de un motor DC con imán permanente; constantes de un motor de ejemplo, no de un modelo comercial. Sin fricción interna.",
  compute: ({ V, load }) => {
    const k = 0.005;
    const R = 3;
    const I = load / 1000 / k;
    const w = Math.max(0, (V - I * R) / k);
    const rpm = (w * 60) / (2 * Math.PI);
    const stalled = w === 0 && V > 0;
    return {
      outputs: [out("rpm", "Velocidad", "rpm", rpm, 0, { kids: "Vueltas por minuto" }), out("I", "Corriente", "A", stalled ? V / R : I, 2), flag("stalled", "Estado", stalled, "Bloqueado", "Gira", "inverted")],
      say: V === 0 ? "Sin voltaje no hay giro." : stalled ? "La carga es demasiada: el motor se queda bloqueado y se calienta." : `Gira a ${rpm.toFixed(0)} rpm.`,
      status: stalled ? "bad" : "ok",
      draw: { rpm },
    };
  },
});

export const ttGearbox = defineModel({
  id: "tt-gearbox",
  title: "Motorreductor: motor rápido, rueda fuerte",
  visual: "gears",
  params: [
    { id: "ratio", label: "Reducción de la caja", kids: "Cuánto reduce la caja", unit: ":1", min: 1, max: 120, step: 1, value: 1, choices: [{ value: 1, label: "Sin caja (1:1)" }, { value: 20, label: "1:20" }, { value: 48, label: "1:48" }, { value: 120, label: "1:120" }] },
    { id: "rpm", label: "Velocidad del motor solo", unit: "rpm", min: 3000, max: 9000, step: 500, value: 6000 },
    { id: "tau", label: "Torque del motor solo", unit: "N·cm", min: 0.05, max: 0.5, step: 0.05, value: 0.1 },
    { id: "eff", label: "Eficiencia de la caja", unit: "%", min: 40, max: 100, step: 5, value: 70 },
  ],
  formula: ["rpm rueda = rpm motor / i", "τ rueda = τ motor · i · η (sin caja, η = 1)"],
  assumptions: "Valores de ejemplo para un micromotor; las cajas TT se venden con varias reducciones (1:48 es frecuente): usa la de la ficha de tu proveedor.",
  compute: ({ ratio, rpm, tau, eff }) => {
    const rpmOut = rpm / ratio;
    // Sin caja (1:1) no hay engranes que rocen: la pérdida por fricción solo se aplica con caja.
    const tauOut = tau * ratio * (ratio > 1 ? eff / 100 : 1);
    return {
      outputs: [out("rpmOut", "Velocidad de la rueda", "rpm", rpmOut, 0, { kids: "Rapidez de la rueda" }), out("tauOut", "Torque en la rueda", "N·cm", tauOut, 2, { kids: "Fuerza de la rueda" })],
      say: ratio === 1 ? "Sin caja la rueda gira rapidísimo pero casi sin fuerza: no movería al robot." : `La caja baja la velocidad ${ratio} veces y multiplica la fuerza.`,
      draw: { z1: 10, z2: Math.min(60, 10 * Math.sqrt(ratio)), rpm: rpmOut },
    };
  },
});

// ---------------------------------------------------------------------------
// Secundaria
// ---------------------------------------------------------------------------

export const kinematics1d = defineModel({
  id: "kinematics-1d",
  title: "Cinemática: posición, velocidad y aceleración",
  visual: "plot",
  params: [
    { id: "v0", label: "Velocidad inicial", unit: "m/s", min: 0, max: 1, step: 0.05, value: 0 },
    { id: "a", label: "Aceleración", unit: "m/s²", min: -1, max: 2, step: 0.05, value: 0.5 },
    { id: "T", label: "Duración", unit: "s", min: 1, max: 5, step: 0.5, value: 2 },
  ],
  formula: ["x(t) = v₀·t + ½·a·t²", "v(t) = v₀ + a·t"],
  assumptions: "Aceleración constante y movimiento en línea recta.",
  compute: ({ v0, a, T }) => {
    const ts = range(0, T, 41);
    const xT = v0 * T + 0.5 * a * T * T;
    return {
      outputs: [out("x", "Posición final", "m", xT, 3), out("v", "Velocidad final", "m/s", v0 + a * T, 3)],
      series: [
        { id: "x", label: "x(t)", xLabel: "t", xUnit: "s", yLabel: "x", yUnit: "m", points: ts.map((t) => ({ x: t, y: v0 * t + 0.5 * a * t * t })) },
        { id: "v", label: "v(t)", xLabel: "t", xUnit: "s", yLabel: "v", yUnit: "m/s", points: ts.map((t) => ({ x: t, y: v0 + a * t })) },
      ],
    };
  },
});

export const newtonRobot = defineModel({
  id: "newton-robot",
  title: "Dinámica del robot: F = m·a con fricción",
  visual: "plot",
  params: [
    { id: "tau", label: "Torque por motor (2 motores)", unit: "N·m", min: 0, max: 0.3, step: 0.01, value: 0.08 },
    { id: "r", label: "Radio de rueda", unit: "m", min: 0.015, max: 0.05, step: 0.0025, value: 0.0325 },
    { id: "m", label: "Masa", unit: "kg", min: 0.3, max: 3, step: 0.1, value: 1.2 },
    { id: "crr", label: "Coeficiente de rodadura", unit: "", min: 0, max: 0.1, step: 0.005, value: 0.02 },
    { id: "angle", label: "Pendiente", unit: "°", min: 0, max: 30, step: 1, value: 0 },
  ],
  formula: ["F = 2·τ / r", "F_neta = F − Crr·m·g·cos θ − m·g·sen θ", "a = F_neta / m"],
  assumptions: "Torque constante (sin curva torque–velocidad), sin patinaje ni aire, masa puntual. Útil para comparar diseños, no para predecir tiempos exactos.",
  compute: ({ tau, r, m, crr, angle }) => {
    const F = (2 * tau) / r;
    const th = rad(angle);
    const resist = crr * m * G * Math.cos(th) + m * G * Math.sin(th);
    const net = F - resist;
    const a = net / m;
    const ts = range(0, 2, 21);
    return {
      outputs: [out("F", "Fuerza de tracción", "N", F, 2), out("resist", "Fuerzas que se oponen", "N", resist, 2), out("a", "Aceleración", "m/s²", a, 3), flag("moves", "¿Arranca?", net > 0, "Sí", "No")],
      series: [{ id: "v", label: "velocidad", xLabel: "t", xUnit: "s", yLabel: "v", yUnit: "m/s", points: ts.map((t) => ({ x: t, y: Math.max(0, a) * t })) }],
      status: net > 0 ? "ok" : "bad",
    };
  },
});

export const inertia = defineModel({
  id: "inertia-mass",
  title: "Masa e inercia: tiempo para alcanzar velocidad",
  visual: "plot",
  params: [
    { id: "F", label: "Fuerza neta", unit: "N", min: 0.5, max: 10, step: 0.5, value: 3 },
    { id: "m", label: "Masa", unit: "kg", min: 0.2, max: 3, step: 0.1, value: 0.5 },
    { id: "v", label: "Velocidad objetivo", unit: "m/s", min: 0.2, max: 1.5, step: 0.1, value: 0.5 },
  ],
  formula: ["t = m·v / F", "distancia de frenado con la misma fuerza = m·v² / (2F)"],
  assumptions: "Fuerza neta constante al acelerar y al frenar.",
  compute: ({ F, m, v }) => {
    const t = (m * v) / F;
    const stop = (m * v * v) / (2 * F);
    return {
      outputs: [out("t", "Tiempo para alcanzar v", "s", t, 2), out("stop", "Distancia para frenar", "cm", stop * 100, 1)],
      series: [{ id: "v", label: "v(t)", xLabel: "t", xUnit: "s", yLabel: "v", yUnit: "m/s", points: range(0, Math.max(t * 1.5, 0.1), 21).map((x) => ({ x, y: Math.min(v, (F / m) * x) })) }],
    };
  },
});

export const torqueSizing = defineModel({
  id: "torque-sizing",
  title: "Torque necesario por motor",
  visual: "bars",
  params: [
    { id: "m", label: "Masa del robot", unit: "kg", min: 0.3, max: 3, step: 0.1, value: 1.2 },
    { id: "r", label: "Radio de rueda", unit: "cm", min: 1.5, max: 5, step: 0.25, value: 3.25 },
    { id: "angle", label: "Rampa", unit: "°", min: 0, max: 30, step: 1, value: 25 },
    { id: "a", label: "Aceleración deseada", unit: "m/s²", min: 0, max: 1, step: 0.05, value: 0.2 },
    { id: "n", label: "Motores con tracción", unit: "", min: 1, max: 4, step: 1, value: 2 },
    { id: "avail", label: "Torque disponible por motor", unit: "N·cm", min: 5, max: 100, step: 5, value: 30 },
  ],
  formula: ["F = m·(g·sen θ + a) + Crr·m·g·cos θ (Crr = 0.02)", "τ por motor = F·r / n"],
  assumptions: "Reparto igual entre motores, Crr ilustrativo, sin pérdidas en la transmisión. Agrega margen (p. ej. ×1.5) para pérdidas y baterías bajas.",
  compute: ({ m, r, angle, a, n, avail }) => {
    const th = rad(angle);
    const F = m * (G * Math.sin(th) + a) + 0.02 * m * G * Math.cos(th);
    const tau = ((F * r) / 100 / n) * 100;
    const ok = tau <= avail;
    return {
      outputs: [out("F", "Fuerza total necesaria", "N", F, 2), out("tau", "Torque por motor", "N·cm", tau, 1), out("margin", "Margen", "×", avail / tau, 2), flag("ok", "¿Alcanza?", ok, "Alcanza", "No alcanza")],
      status: ok ? (avail / tau < 1.5 ? "warn" : "ok") : "bad",
    };
  },
});

export const gearTrain = defineModel({
  id: "gear-train",
  title: "Tren de engranajes: velocidad, torque y potencia",
  visual: "gears",
  params: [
    { id: "z1", label: "Piñón etapa 1", unit: "dientes", min: 8, max: 40, step: 1, value: 12 },
    { id: "z2", label: "Rueda etapa 1", unit: "dientes", min: 8, max: 80, step: 1, value: 36 },
    { id: "z3", label: "Piñón etapa 2", unit: "dientes", min: 8, max: 40, step: 1, value: 12 },
    { id: "z4", label: "Rueda etapa 2", unit: "dientes", min: 8, max: 80, step: 1, value: 12 },
    { id: "rpm", label: "Velocidad de entrada", unit: "rpm", min: 100, max: 12000, step: 100, value: 6000 },
    { id: "tau", label: "Torque de entrada", unit: "mN·m", min: 1, max: 50, step: 1, value: 5 },
    { id: "eta", label: "Eficiencia por etapa", unit: "%", min: 50, max: 100, step: 1, value: 90 },
  ],
  formula: ["i = (z2/z1)·(z4/z3)", "n_sal = n_ent / i", "τ_sal = τ_ent · i · η²", "P = τ·ω = τ·2π·n/60"],
  assumptions: "Engranajes rectos; eficiencia constante por etapa (ilustrativa). La potencia de salida nunca supera a la de entrada.",
  compute: ({ z1, z2, z3, z4, rpm, tau, eta }) => {
    const i = (z2 / z1) * (z4 / z3);
    const eff = (eta / 100) ** 2;
    const nOut = rpm / i;
    const tOut = tau * i * eff;
    const pin = (tau / 1000) * ((2 * Math.PI * rpm) / 60);
    const pout = (tOut / 1000) * ((2 * Math.PI * nOut) / 60);
    return {
      outputs: [out("i", "Relación total", ":1", i, 2), out("nOut", "Velocidad de salida", "rpm", nOut, 0), out("tOut", "Torque de salida", "mN·m", tOut, 1), out("pin", "Potencia de entrada", "W", pin, 3), out("pout", "Potencia de salida", "W", pout, 3)],
      draw: { z1, z2, rpm },
    };
  },
});

export const rpmLinear = defineModel({
  id: "rpm-linear",
  title: "RPM, diámetro y velocidad lineal",
  visual: "wheel",
  params: [
    { id: "rpm", label: "Velocidad de la rueda", unit: "rpm", min: 20, max: 600, step: 10, value: 200 },
    { id: "d", label: "Diámetro", unit: "mm", min: 20, max: 100, step: 1, value: 65 },
  ],
  formula: ["ω = 2π·n / 60", "v = ω·r = π·d·n / 60"],
  assumptions: "Rodadura sin deslizamiento: la rueda no patina ni se deforma bajo carga.",
  compute: ({ rpm, d }) => {
    const w = (2 * Math.PI * rpm) / 60;
    const v = (w * d) / 2 / 1000;
    return { outputs: [out("w", "Velocidad angular", "rad/s", w, 2), out("v", "Velocidad lineal", "m/s", v, 3)], draw: { d: d / 10, rpm } };
  },
});

export const traction = defineModel({
  id: "traction",
  title: "Tracción: ¿patina la rueda?",
  visual: "ramp",
  params: [
    { id: "tau", label: "Torque por rueda", unit: "N·cm", min: 1, max: 60, step: 1, value: 20 },
    { id: "r", label: "Radio de rueda", unit: "cm", min: 1.5, max: 5, step: 0.25, value: 3 },
    { id: "N", label: "Peso sobre la rueda", unit: "N", min: 1, max: 15, step: 0.5, value: 4 },
    { id: "mu", label: "Coeficiente de fricción", unit: "", min: 0.1, max: 1.2, step: 0.05, value: 0.6 },
  ],
  formula: ["F_motor = τ / r", "F_máx = μ·N", "patina si F_motor > μ·N"],
  assumptions: "Modelo de Coulomb; μ ilustrativo. La fuerza útil está limitada por la menor de las dos.",
  compute: ({ tau, r, N, mu }) => {
    const F = tau / r;
    const Fmax = mu * N;
    const slips = F > Fmax;
    return { outputs: [out("F", "Fuerza del motor en el suelo", "N", F, 2), out("Fmax", "Agarre máximo", "N", Fmax, 2), flag("slips", "Resultado", !slips, "No patina", "Patina")], status: slips ? "bad" : "ok", draw: { angle: 0, slips } };
  },
});

export const slopeStability = defineModel({
  id: "slope-stability",
  title: "Estabilidad en pendiente: deslizar o volcar",
  visual: "tip",
  params: [
    { id: "x", label: "Distancia horizontal del CG al apoyo trasero", unit: "cm", min: 1, max: 12, step: 0.5, value: 5 },
    { id: "h", label: "Altura del CG", unit: "cm", min: 2, max: 15, step: 0.5, value: 6 },
    { id: "mu", label: "Coeficiente de fricción", unit: "", min: 0.2, max: 1.2, step: 0.05, value: 0.8 },
    { id: "angle", label: "Pendiente", unit: "°", min: 0, max: 50, step: 1, value: 25 },
  ],
  formula: ["vuelca si tan θ > x/h", "desliza si tan θ > μ", "el primer límite que se alcanza decide"],
  assumptions: "Robot rígido y quieto o a velocidad constante; el motor puede sostenerlo. Rampa recta.",
  compute: ({ x, h, mu, angle }) => {
    const tip = deg(Math.atan(x / h));
    const slide = deg(Math.atan(mu));
    const failsBy = angle > Math.min(tip, slide) ? (tip < slide ? "vuelca" : "desliza") : "estable";
    return {
      outputs: [out("tip", "Ángulo de vuelco", "°", tip, 1), out("slide", "Ángulo de deslizamiento", "°", slide, 1), { id: "state", label: "Resultado", unit: "", value: failsBy === "estable" ? 1 : 0, text: failsBy }],
      status: failsBy === "estable" ? "ok" : "bad",
      draw: { x, h, angle, tips: failsBy === "vuelca" },
    };
  },
});

export const massDistribution = defineModel({
  id: "mass-distribution",
  title: "Distribución de masas: centro de masa",
  visual: "bars",
  params: [
    { id: "mb", label: "Masa de la batería", unit: "g", min: 50, max: 400, step: 10, value: 200 },
    { id: "xb", label: "Posición de la batería (desde el eje trasero)", unit: "cm", min: 0, max: 15, step: 0.5, value: 2 },
    { id: "mc", label: "Resto del robot (masa)", unit: "g", min: 200, max: 1500, step: 50, value: 600 },
    { id: "xc", label: "Posición del resto", unit: "cm", min: 0, max: 15, step: 0.5, value: 6 },
    { id: "L", label: "Distancia entre eje trasero y apoyo delantero", unit: "cm", min: 8, max: 20, step: 0.5, value: 12 },
  ],
  formula: ["x_CM = Σ mᵢ·xᵢ / Σ mᵢ", "carga delantera = m·g·x_CM / L", "carga trasera = m·g·(L − x_CM) / L"],
  assumptions: "Robot visto de lado con dos apoyos (eje motriz atrás y rueda loca adelante), en suelo horizontal.",
  compute: ({ mb, xb, mc, xc, L }) => {
    const m = mb + mc;
    const x = (mb * xb + mc * xc) / m;
    const front = (m / 1000) * G * (x / L);
    const rear = (m / 1000) * G * ((L - x) / L);
    return { outputs: [out("x", "Centro de masa (desde eje trasero)", "cm", x, 2), out("rear", "Peso sobre ruedas motrices", "N", rear, 2), out("front", "Peso sobre la rueda loca", "N", front, 2), out("pct", "Fracción sobre ruedas motrices", "%", (100 * (L - x)) / L, 0)] };
  },
});

export const tolerances = defineModel({
  id: "fit-tolerance",
  title: "Ajuste entre un eje y un agujero",
  visual: "bars",
  params: [
    { id: "hole", label: "Diámetro nominal del agujero", unit: "mm", min: 2.8, max: 3.4, step: 0.05, value: 3.0 },
    { id: "shaft", label: "Diámetro del eje", unit: "mm", min: 2.8, max: 3.2, step: 0.01, value: 3.0 },
    { id: "shrink", label: "Error de la impresora en agujeros (resta)", unit: "mm", min: 0, max: 0.3, step: 0.01, value: 0.15 },
  ],
  formula: ["agujero real = nominal − error", "juego = agujero real − eje (positivo: holgura; negativo: interferencia)"],
  assumptions: "Error de fabricación sistemático ilustrativo; mide el de tu impresora con una pieza de prueba.",
  compute: ({ hole, shaft, shrink }) => {
    const real = hole - shrink;
    const gap = real - shaft;
    const kind = gap > 0.15 ? "holgado: se bambolea" : gap >= 0.02 ? "deslizante" : gap >= -0.03 ? "apretado" : "interferencia: no entra";
    return { outputs: [out("real", "Agujero real", "mm", real, 2), out("gap", "Juego", "mm", gap, 2), { id: "fit", label: "Tipo de ajuste", unit: "", value: gap >= 0.02 && gap <= 0.15 ? 1 : 0, text: kind }] };
  },
});

export const materials = defineModel({
  id: "materials",
  title: "Materiales: masa y rigidez de una placa",
  visual: "bars",
  params: [
    {
      id: "mat",
      label: "Material",
      unit: "",
      min: 0,
      max: 3,
      step: 1,
      value: 0,
      choices: [
        { value: 0, label: "PLA (ρ ≈ 1.24 g/cm³, E ≈ 3.5 GPa)" },
        { value: 1, label: "PETG (ρ ≈ 1.27 g/cm³, E ≈ 2.1 GPa)" },
        { value: 2, label: "Acrílico (ρ ≈ 1.18 g/cm³, E ≈ 3.2 GPa)" },
        { value: 3, label: "Aluminio (ρ ≈ 2.70 g/cm³, E ≈ 69 GPa)" },
      ],
    },
    { id: "t", label: "Espesor", unit: "mm", min: 1, max: 6, step: 0.5, value: 3 },
  ],
  formula: ["masa = ρ · área · espesor (placa de 15 × 12 cm, 100 % sólida)", "rigidez a flexión ∝ E · t³"],
  assumptions: "Valores de densidad y módulo de Young aproximados y de referencia general; los de una pieza impresa dependen del relleno, la orientación y el fabricante del filamento.",
  compute: ({ mat, t }) => {
    const props = [
      [1.24, 3.5],
      [1.27, 2.1],
      [1.18, 3.2],
      [2.7, 69],
    ][mat] as [number, number];
    const mass = props[0] * 15 * 12 * (t / 10);
    const stiff = props[1] * t ** 3;
    return { outputs: [out("mass", "Masa de la placa", "g", mass, 0), out("stiff", "Rigidez relativa (E·t³)", "GPa·mm³", stiff, 0), out("ratio", "Rigidez por gramo", "", stiff / mass, 2)] };
  },
});

export const printTime = defineModel({
  id: "print-time",
  title: "Impresión 3D: capas y tiempo",
  visual: "bars",
  params: [
    { id: "H", label: "Altura de la pieza", unit: "mm", min: 5, max: 60, step: 1, value: 20 },
    { id: "lh", label: "Altura de capa", unit: "mm", min: 0.08, max: 0.32, step: 0.04, value: 0.2 },
    { id: "path", label: "Recorrido de boquilla por capa", unit: "mm", min: 200, max: 3000, step: 100, value: 1200 },
    { id: "v", label: "Velocidad de impresión", unit: "mm/s", min: 20, max: 150, step: 5, value: 50 },
  ],
  formula: ["capas = altura / altura de capa", "tiempo ≈ capas · recorrido / velocidad"],
  assumptions: "Recorrido igual en todas las capas, sin aceleraciones ni movimientos en vacío: el tiempo real es mayor.",
  compute: ({ H, lh, path, v }) => {
    const layers = Math.ceil(H / lh);
    const t = (layers * path) / v / 60;
    return { outputs: [out("layers", "Número de capas", "", layers, 0), out("t", "Tiempo estimado", "min", t, 0), out("step", "Escalón visible en curvas", "mm", lh, 2)] };
  },
});

export const servoPulse = defineModel({
  id: "servo-pulse",
  title: "Servomotor: ancho de pulso y ángulo",
  visual: "plot",
  params: [
    { id: "us", label: "Ancho del pulso", unit: "µs", min: 500, max: 2500, step: 50, value: 1500 },
    { id: "min", label: "Pulso para 0° (según el servo)", unit: "µs", min: 500, max: 1000, step: 4, value: 544 },
    { id: "max", label: "Pulso para 180° (según el servo)", unit: "µs", min: 2000, max: 2500, step: 50, value: 2400 },
  ],
  formula: ["θ = 180° · (t − t_min) / (t_max − t_min), recortado a 0–180°", "periodo típico de 20 ms (50 Hz)"],
  assumptions: "Relación lineal. Los extremos 544 µs y 2400 µs son los valores por omisión de la biblioteca Servo de Arduino; cada servo tiene su propio rango mecánico: calíbralo.",
  compute: ({ us, min, max }) => {
    const th = Math.min(180, Math.max(0, (180 * (us - min)) / (max - min)));
    const pts = [
      { x: 0, y: 0 },
      { x: 0, y: 1 },
      { x: us / 1000, y: 1 },
      { x: us / 1000, y: 0 },
      { x: 20, y: 0 },
    ];
    return { outputs: [out("th", "Ángulo", "°", th, 0), out("duty", "Ciclo de trabajo", "%", (us / 20000) * 100, 1)], series: [{ id: "pwm", label: "señal", xLabel: "t", xUnit: "ms", yLabel: "nivel", yUnit: "", points: pts, step: true }] };
  },
});

export const cameraMount = defineModel({
  id: "camera-mount",
  title: "Campo de visión de una cámara montada",
  visual: "camera",
  params: [
    { id: "h", label: "Altura de la cámara", unit: "cm", min: 5, max: 25, step: 1, value: 12 },
    { id: "tilt", label: "Inclinación hacia el suelo", unit: "°", min: 20, max: 90, step: 1, value: 45 },
    { id: "fov", label: "Campo de visión vertical", unit: "°", min: 30, max: 100, step: 1, value: 50 },
  ],
  formula: ["borde cercano = h / tan(inclinación + FOV/2)", "borde lejano = h / tan(inclinación − FOV/2) (si el ángulo es > 0)"],
  assumptions: "Suelo plano, cámara modelo pinhole; inclinación medida desde la horizontal.",
  compute: ({ h, tilt, fov }) => {
    const nearA = rad(tilt + fov / 2);
    const farA = rad(tilt - fov / 2);
    const near = nearA >= Math.PI / 2 ? 0 : h / Math.tan(nearA);
    const far = farA <= 0 ? Infinity : h / Math.tan(farA);
    return {
      outputs: [out("near", "Distancia al borde cercano", "cm", near, 1), out("far", "Distancia al borde lejano", "cm", Number.isFinite(far) ? far : 999, 1, Number.isFinite(far) ? {} : { text: "horizonte visible" }), out("depth", "Profundidad vista del suelo", "cm", Number.isFinite(far) ? far - near : 999, 1, Number.isFinite(far) ? {} : { text: "ilimitada (ve el horizonte)" })],
      draw: { h, tilt, fov },
    };
  },
});

export const turnRadius = defineModel({
  id: "turn-radius",
  title: "Radio de giro y espacio para maniobrar",
  visual: "robot-path",
  params: [
    { id: "vl", label: "Velocidad izquierda", unit: "cm/s", min: -30, max: 30, step: 1, value: 10 },
    { id: "vr", label: "Velocidad derecha", unit: "cm/s", min: -30, max: 30, step: 1, value: 20 },
    { id: "b", label: "Separación entre ruedas", unit: "cm", min: 8, max: 20, step: 0.5, value: 13 },
    { id: "w", label: "Ancho total del robot", unit: "cm", min: 10, max: 25, step: 0.5, value: 16 },
  ],
  formula: ["R = (b/2)·(vR + vL)/(vR − vL)", "carril necesario ≈ 2·(|R| + ancho/2)"],
  assumptions: "Ruedas sin deslizar; el robot se aproxima por su ancho (no por su largo ni esquinas).",
  compute: ({ vl, vr, b, w }) => {
    const R = vr === vl ? Infinity : ((b / 2) * (vr + vl)) / (vr - vl);
    const lane = Number.isFinite(R) ? 2 * (Math.abs(R) + w / 2) : w;
    const v = (vr + vl) / 2;
    const om = (vr - vl) / b;
    const pts: number[] = [];
    let x = 0;
    let y = 0;
    let th = Math.PI / 2;
    for (let i = 0; i <= 80; i++) {
      pts.push(x, y);
      x += v * Math.cos(th) * 0.05;
      y += v * Math.sin(th) * 0.05;
      th += om * 0.05;
    }
    return { outputs: [out("R", "Radio de giro", "cm", Number.isFinite(R) ? Math.abs(R) : 0, 1, Number.isFinite(R) ? {} : { text: "infinito (recta)" }), out("lane", "Diámetro del círculo que barre", "cm", lane, 1)], draw: { path: pts, heading: th } };
  },
});

export const MECHANICS_MODELS: Model[] = [
  wheelSpeed,
  axleCoupling,
  rampGrip,
  pushForce,
  speedTrack,
  leverTorque,
  gearPair,
  tipOver,
  diffWheels,
  motorLoad,
  ttGearbox,
  kinematics1d,
  newtonRobot,
  inertia,
  torqueSizing,
  gearTrain,
  rpmLinear,
  traction,
  slopeStability,
  massDistribution,
  tolerances,
  materials,
  printTime,
  servoPulse,
  cameraMount,
  turnRadius,
];
