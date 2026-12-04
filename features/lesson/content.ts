/**
 * Contenido versionado de la lección "LED y resistencia" (led-resistencia v1).
 * Los valores numéricos del ejemplo se calculan con el mismo motor del simulador para
 * evitar discrepancias entre texto y modelo.
 */
import { computeLed, LED_LIMITS, resistanceForCurrent } from "@/simulators/led";
import type { ChallengeSpec, ChallengeVerdict } from "./challenge";
import { formatmA, formatOhms } from "./format";
import type { LessonStepId } from "@/lib/progress";

export const LESSON_CONTENT_VERSION = 1;

export const RUTAS = ["kids", "line", "maze"] as const;
export type Ruta = (typeof RUTAS)[number];
export type Audience = "kids" | "tecnico";

export function isRuta(value: string): value is Ruta {
  return (RUTAS as readonly string[]).includes(value);
}

export interface PredictionOption {
  id: string;
  label: string;
  correct: boolean;
  feedback: string;
}

export interface ExampleStep {
  label: string;
  detail: string;
}

export type ChallengeInput = { kind: "choice"; options: number[] } | { kind: "numeric" };

export interface LessonContent {
  id: string;
  version: number;
  ruta: Ruta;
  audience: Audience;
  routeName: string;
  unitLabel: string;
  title: string;
  subtitle: string;
  durationMin: number;
  stepLabels: Record<LessonStepId, string>;
  objectiveHeading: string;
  objectives: string[];
  prerequisites: string[];
  robotConnection: string;
  analogy: string;
  parts: { name: string; role: string; icon: "battery" | "resistor" | "led" }[];
  modelNote: string;
  safetyNote: string;
  prediction: {
    question: string;
    context: string;
    options: PredictionOption[];
    checkInstruction: string;
  };
  simulatorIntro: string;
  example: {
    title: string;
    intro: string;
    steps: ExampleStep[];
    conclusion: string;
  };
  challenge: {
    statement: string;
    spec: ChallengeSpec;
    input: ChallengeInput;
    hints: string[];
    feedback: (verdict: ChallengeVerdict) => string;
  };
  summary: {
    points: string[];
    references: string[];
  };
}

const VF = LED_LIMITS.forwardVoltage;
const LIMIT = LED_LIMITS.warningCurrentmA;

function exampleNumbers() {
  const computation = computeLed({ voltage: 5, resistance: 220 });
  if (!computation.ok) throw new Error("Ejemplo LED inválido");
  return computation.result;
}

const ex = exampleNumbers();
const exAmps = ex.currentA.toFixed(5);

// ---------------------------------------------------------------------------
// Kids
// ---------------------------------------------------------------------------

const kidsChallengeSpec: ChallengeSpec = { voltage: 9, forwardVoltage: VF, minmA: 5, maxmA: LIMIT };

const kids: Omit<LessonContent, "ruta"> = {
  id: "led-resistencia",
  version: LESSON_CONTENT_VERSION,
  audience: "kids",
  routeName: "RoboLine Kids",
  unitLabel: "Unidad 1 · Electricidad",
  title: "Enciende un LED sin quemarlo",
  subtitle: "Descubre cómo una resistencia cuida a tu LED.",
  durationMin: 12,
  stepLabels: {
    objetivo: "Misión",
    prediccion: "¿Qué crees?",
    simulador: "Experimenta",
    ejemplo: "Mira cómo se hace",
    reto: "Reto",
    resumen: "Resumen",
  },
  objectiveHeading: "Tu misión",
  objectives: [
    "Explicar que la resistencia controla cuánta corriente llega al LED.",
    "Elegir una resistencia que deje el LED encendido y seguro.",
  ],
  prerequisites: ["Saber qué es un circuito cerrado."],
  robotConnection:
    "Tu robot usa LEDs para avisarte cosas, por ejemplo que vio la línea negra. Si el LED se quema, el robot ya no puede avisarte.",
  analogy:
    "Imagina la corriente como agua en una manguera. La pila empuja el agua y la resistencia aprieta la manguera: deja pasar menos agua.",
  parts: [
    { name: "Pila", role: "Empuja la corriente.", icon: "battery" },
    { name: "Resistencia", role: "Frena la corriente.", icon: "resistor" },
    { name: "LED", role: "Se ilumina cuando pasa corriente.", icon: "led" },
  ],
  modelNote: `Nuestro LED de práctica usa ${VF} V y aguanta hasta ${LIMIT} mA (miliamperes, una forma de medir la corriente).`,
  safetyNote:
    "Esta práctica es virtual. Si después la armas de verdad, hazlo con tu coach o un adulto y con pilas pequeñas.",
  prediction: {
    question: "Si ponemos una resistencia más grande, ¿qué le pasa al LED?",
    context: "La pila es de 5 V. Cambiamos la resistencia de 220 Ω por una de 1 kΩ (1 000 Ω).",
    options: [
      {
        id: "brilla-mas",
        label: "Brilla más",
        correct: false,
        feedback: "Una resistencia más grande frena más la corriente, así que llega menos al LED y brilla menos.",
      },
      {
        id: "brilla-menos",
        label: "Brilla menos",
        correct: true,
        feedback: "¡Bien pensado! Más resistencia = menos corriente = el LED brilla menos.",
      },
      {
        id: "igual",
        label: "Se queda igual",
        correct: false,
        feedback: "Sí cambia: la resistencia decide cuánta corriente pasa. Con más resistencia, el LED brilla menos.",
      },
    ],
    checkInstruction: "Pon la pila en 5 V. Prueba 220 Ω y después 1 kΩ. ¿El LED brilla más o menos?",
  },
  simulatorIntro:
    "Mueve el control de la pila y elige resistencias. Mira cómo cambia el LED y cuánta corriente pasa.",
  example: {
    title: "Mira cómo se hace",
    intro: "Vamos a revisar si una resistencia de 220 Ω cuida al LED con una pila de 5 V.",
    steps: [
      { label: "La pila empuja 5 V", detail: "Es la fuerza que mueve la corriente." },
      { label: `El LED usa ${VF} V`, detail: `Quedan 5 V − ${VF} V = ${5 - VF} V para la resistencia.` },
      {
        label: "La resistencia de 220 Ω frena",
        detail: `Pasan unos ${formatmA(ex.currentmA, 1)}.`,
      },
      {
        label: "¿Está seguro?",
        detail: `Sí: ${formatmA(ex.currentmA, 1)} es menos que ${LIMIT} mA. El LED brilla y no se quema.`,
      },
    ],
    conclusion: "Si la corriente pasa de 20 mA, usa una resistencia más grande.",
  },
  challenge: {
    statement:
      "Ahora la pila es más fuerte: 9 V. ¿Qué resistencia deja al LED encendido y seguro, sin pasar de 20 mA?",
    spec: kidsChallengeSpec,
    input: { kind: "choice", options: [100, 220, 470, 10_000] },
    hints: [
      "Con una pila más fuerte pasa más corriente. Necesitas una resistencia que frene más.",
      "Con 9 V, las resistencias de 100 Ω y 220 Ω dejan pasar demasiada corriente. Puedes probarlo en el simulador.",
      "La de 10 kΩ frena tanto que el LED casi no brilla. Queda una sola opción.",
    ],
    feedback: (verdict) => {
      switch (verdict.kind) {
        case "pass":
          return `¡Lo lograste! Pasan ${formatmA(verdict.currentmA, 1)}: el LED brilla y está seguro.`;
        case "overcurrent":
        case "too-high":
          return `¡Uy! Pasarían ${formatmA(verdict.currentmA, 1)}. Es demasiado y el LED se podría quemar. Prueba una resistencia más grande.`;
        case "too-low":
          return `Pasarían solo ${formatmA(verdict.currentmA, 1)}: el LED casi no brilla. Prueba una resistencia más pequeña.`;
        case "off":
          return "Con esa elección no pasa corriente y el LED queda apagado.";
        case "invalid":
          return "Elige una de las resistencias.";
      }
    },
  },
  summary: {
    points: [
      "La pila empuja la corriente.",
      "La resistencia la frena para cuidar al LED.",
      "Más resistencia → menos corriente → menos brillo.",
      "Si la pila es más fuerte, necesitas una resistencia más grande.",
    ],
    references: ["Pregúntale a tu coach qué resistencias usan en el taller."],
  },
};

// ---------------------------------------------------------------------------
// Técnico (Rescue Line / Rescue Maze)
// ---------------------------------------------------------------------------

const technicalChallengeSpec: ChallengeSpec = { voltage: 9, forwardVoltage: VF, minmA: 10, maxmA: 15 };
const rAt10 = resistanceForCurrent(9, 10, VF) ?? 0;
const rAt15 = resistanceForCurrent(9, 15, VF) ?? 0;
const rDesign = resistanceForCurrent(5, 10, VF) ?? 0;

function technicalFeedback(verdict: ChallengeVerdict): string {
  switch (verdict.kind) {
    case "pass":
      return `Correcto: I = (9 V − ${VF} V) / R = ${formatmA(verdict.currentmA)}, dentro de 10–15 mA y por debajo del límite de ${LIMIT} mA.`;
    case "overcurrent":
      return `Sobrecorriente: con esa R circularían ${formatmA(verdict.currentmA)}, más que el límite supuesto de ${LIMIT} mA. Necesitas una R mayor.`;
    case "too-high":
      return `Seguro, pero fuera del objetivo: ${formatmA(verdict.currentmA)} supera 15 mA. Aumenta R.`;
    case "too-low":
      return `Corriente insuficiente: ${formatmA(verdict.currentmA)} es menor que 10 mA. Reduce R.`;
    case "off":
      return "Con esos valores no circula corriente.";
    case "invalid":
      return "Escribe una resistencia mayor que 0 Ω, en ohms (por ejemplo 560).";
  }
}

const technicalBase: Omit<LessonContent, "ruta" | "routeName" | "unitLabel" | "robotConnection"> = {
  id: "led-resistencia",
  version: LESSON_CONTENT_VERSION,
  audience: "tecnico",
  title: "LED y resistencia limitadora",
  subtitle: "Calcula la corriente de un LED con la ley de Ohm y dimensiona una resistencia segura.",
  durationMin: 25,
  stepLabels: {
    objetivo: "Objetivo",
    prediccion: "Predicción",
    simulador: "Simulador",
    ejemplo: "Ejemplo resuelto",
    reto: "Reto",
    resumen: "Resumen",
  },
  objectiveHeading: "Objetivos medibles",
  objectives: [
    "Calcular I = (V − Vf) / R con unidades correctas (V, Ω, A y mA).",
    "Predecir el efecto de V y R sobre la corriente y comprobarlo en el simulador.",
    `Dimensionar R para una corriente objetivo sin superar el límite supuesto de ${LIMIT} mA.`,
  ],
  prerequisites: ["Unidades SI: V, A, Ω y el prefijo mili (m).", "Circuito en serie: la corriente es la misma en todos los elementos."],
  analogy:
    "El LED y la resistencia están en serie y comparten la misma corriente. La fuente reparte su voltaje: Vf queda en el LED y el resto (V − Vf) en la resistencia, que fija la corriente por la ley de Ohm.",
  parts: [
    { name: "Fuente V", role: "0–9 V, ideal (sin resistencia interna).", icon: "battery" },
    { name: "Resistencia R", role: "Limita la corriente: I = V_R / R.", icon: "resistor" },
    { name: "LED", role: `Caída directa Vf = ${VF} V constante en este modelo.`, icon: "led" },
  ],
  modelNote: `Modelo didáctico: Vf constante de ${VF} V (típico de un LED rojo) y fuente ideal. Si V ≤ Vf, I = 0. Un LED real tiene una curva I–V exponencial; Vf y la corriente máxima dependen del color y del fabricante. El aviso a partir de ${LIMIT} mA es un supuesto típico, no un valor universal.`,
  safetyNote:
    "Práctica virtual. Antes de energizar un circuito real, revisa la hoja de datos (datasheet) del LED y de la placa. Si alimentas el LED desde un pin GPIO, respeta la corriente máxima por pin del microcontrolador.",
  prediction: {
    question: "¿Qué corriente circula por el LED?",
    context: `Fuente de 5 V, LED con Vf = ${VF} V y R = 220 Ω en serie.`,
    options: [
      {
        id: "sin-vf",
        label: "≈ 22.7 mA",
        correct: false,
        feedback: "Ese valor sale de 5 V / 220 Ω: olvida restar la caída del LED. La resistencia solo recibe V − Vf = 3 V.",
      },
      {
        id: "correcta",
        label: "≈ 13.6 mA",
        correct: true,
        feedback: `Correcto: (5 V − ${VF} V) / 220 Ω = ${exAmps} A = ${formatmA(ex.currentmA)}.`,
      },
      {
        id: "solo-vf",
        label: "≈ 9.1 mA",
        correct: false,
        feedback: `Eso es ${VF} V / 220 Ω: usaste la caída del LED en lugar del voltaje sobre la resistencia (V − Vf).`,
      },
      {
        id: "unidades",
        label: "≈ 0.014 mA",
        correct: false,
        feedback: `Error de unidades: ${exAmps} es el resultado en amperes. En miliamperes es ${formatmA(ex.currentmA)}.`,
      },
    ],
    checkInstruction: "Ajusta la fuente a 5 V y R a 220 Ω y compara la corriente medida con tu predicción.",
  },
  simulatorIntro:
    "Varía V y R. Observa la corriente, el voltaje sobre la resistencia y su potencia. Busca el punto donde el LED se apaga y donde aparece la sobrecorriente.",
  example: {
    title: "Ejemplo resuelto: indicador de estado a 5 V",
    intro: `Datos: V = 5 V, Vf = ${VF} V, R = 220 Ω. ¿Es seguro para un límite de ${LIMIT} mA?`,
    steps: [
      { label: "Voltaje sobre la resistencia", detail: `V_R = V − Vf = 5 V − ${VF} V = ${(5 - VF).toFixed(1)} V` },
      { label: "Ley de Ohm", detail: `I = V_R / R = ${(5 - VF).toFixed(1)} V / 220 Ω = ${exAmps} A` },
      { label: "Conversión de unidades", detail: `${exAmps} A × 1000 mA/A = ${formatmA(ex.currentmA)}` },
      { label: "Verificación", detail: `${formatmA(ex.currentmA)} < ${LIMIT} mA → dentro del límite supuesto del modelo.` },
      {
        label: "Diseño inverso",
        detail: `Para 10 mA a 5 V: R = (V − Vf) / I = 3 V / 0.010 A = ${formatOhms(rDesign)}. Se elige el valor comercial superior más cercano (330 Ω) para no exceder la corriente.`,
      },
    ],
    conclusion: "Siempre resta Vf antes de aplicar la ley de Ohm y convierte mA a A en los cálculos.",
  },
  challenge: {
    statement: `Un indicador de tu robot se alimenta con 9 V y usa un LED con Vf = ${VF} V. Elige R para que la corriente quede entre 10 mA y 15 mA (sin superar ${LIMIT} mA). Escribe el valor en ohms.`,
    spec: technicalChallengeSpec,
    input: { kind: "numeric" },
    hints: [
      "La resistencia recibe solo el voltaje que sobra después del LED.",
      `V_R = 9 V − ${VF} V = ${9 - VF} V. Despeja R = V_R / I con I en amperes (10 mA = 0.010 A).`,
      `Con 10 mA, R = ${formatOhms(rAt10)}; con 15 mA, R ≈ ${formatOhms(Math.round(rAt15))}. Cualquier valor entre ambos cumple.`,
    ],
    feedback: technicalFeedback,
  },
  summary: {
    points: [
      "En serie, la corriente es la misma en el LED y en la resistencia.",
      "I = (V − Vf) / R; si V ≤ Vf, el LED no conduce (en este modelo).",
      "Diseño: R = (V − Vf) / I_objetivo, y elige el valor comercial superior.",
      "Revisa siempre Vf y la corriente máxima en la hoja de datos del LED real.",
    ],
    references: [
      "Ley de Ohm: V = I · R.",
      "Hoja de datos (datasheet) del LED: Vf e If máxima según color y fabricante.",
      "Hoja de datos de la placa: corriente máxima por pin GPIO.",
    ],
  },
};

export function getLessonContent(ruta: Ruta): LessonContent {
  switch (ruta) {
    case "kids":
      return { ...kids, ruta };
    case "line":
      return {
        ...technicalBase,
        ruta,
        routeName: "Rescue Line",
        unitLabel: "Unidad 1 · Circuitos",
        robotConnection:
          "En un robot de Rescue Line usarás LEDs como indicadores de estado (calibración lista, línea perdida) y los sensores de reflectancia contienen un LED emisor cuya corriente también se limita con una resistencia.",
      };
    case "maze":
      return {
        ...technicalBase,
        ruta,
        routeName: "Rescue Maze",
        unitLabel: "Fundamentos compartidos · Circuitos",
        robotConnection:
          "En un robot de Rescue Maze los LEDs señalan estados de tu máquina de estados (por ejemplo, víctima detectada). El mismo cálculo aplica a cualquier LED manejado desde un GPIO del ESP32, siempre respetando la corriente máxima por pin.",
      };
  }
}
