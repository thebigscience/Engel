import type { LessonDefinition } from "@/lib/lessons/types";

/**
 * Engineering · Rescue Line U5 / Rescue Maze U6 · Transmisión por engranajes y tracción.
 *
 * La relación se deduce de la igualdad de velocidad tangencial en el contacto; el par, de la
 * conservación de la potencia con pérdidas. El alumno diseña un tren de 1–2 etapas con
 * engranes disponibles. Números comprobados en tests/unit/lesson-content-design.test.ts con
 * simulators/gears.ts.
 */
const MODEL_NOTE =
  "Modelo (simulators/gears.ts): engranes rígidos sin juego, eficiencia constante por etapa y un punto de operación del motor fijo (rpm y par del enunciado). Un motor real pierde velocidad cuando le pides más par: esa curva no se modela aquí.";

export const engEngranajes: LessonDefinition = {
  id: "eng-engranajes",
  version: "1.0.0",
  track: "engineering",
  routes: ["line", "maze"],
  unit: { route: "line", code: "5" },
  alsoIn: [{ route: "maze", code: "6" }],
  title: "Engranajes: velocidad, par y tracción",
  subtitle: "Cómo un tren de engranes cambia rapidez por fuerza, y cuándo la rueda patina de todos modos.",
  minutes: 45,
  prerequisites: [],
  competencies: ["eng-transmision", "eng-traccion"],
  glossary: ["par", "relacion-de-transmision", "potencia", "actuador"],
  practice: "virtual",
  review: { status: "revision-tecnica", notes: "Valores verificados por pruebas automáticas con el modelo. Pendiente de revisión del coach." },
  references: [
    { label: "Relaciones de engranes rectos y conservación de la potencia P = τ·ω (cualquier texto de diseño de máquinas)" },
    { label: "Modelo de fricción de Coulomb: F ≤ μ·N (cualquier texto de física general)" },
  ],
  steps: [
    {
      id: "objetivo",
      label: "Objetivo",
      title: "Qué vas a lograr",
      blocks: [
        {
          kind: "text",
          id: "t-objetivo",
          body: [
            "Un motor pequeño gira miles de vueltas por minuto, pero con muy poco [[par|par]]: conectado directo a una rueda, apenas movería al robot. Los engranes intercambian velocidad por par.",
            "Al terminar podrás calcular la [[relacion-de-transmision|relación de transmisión]] de un tren, predecir la velocidad y el par en la rueda, diseñar un tren que cumpla dos requisitos a la vez y comprobar si la rueda patinaría.",
          ],
        },
      ],
    },
    {
      id: "relacion",
      label: "Relación",
      title: "De dónde sale la relación",
      blocks: [
        {
          kind: "formula",
          id: "f-relacion",
          name: "Relación de una etapa",
          expression: "i = N₂ / N₁ = ω₁ / ω₂",
          rearranged: ["ω₂ = ω₁ / i", "τ₂ = τ₁ · i · η"],
          variables: [
            { symbol: "N₁, N₂", meaning: "Dientes del engrane conductor y del conducido", unit: "—" },
            { symbol: "ω₁, ω₂", meaning: "Velocidad angular de entrada y de salida", unit: "rpm o rad/s" },
            { symbol: "τ₁, τ₂", meaning: "Par de entrada y de salida", unit: "N·m" },
            { symbol: "η", meaning: "Eficiencia de la etapa, de 0 a 1", unit: "—" },
          ],
          origin:
            "En el punto de contacto los dientes no resbalan: ambos engranes tienen la misma velocidad tangencial, ω₁·r₁ = ω₂·r₂. Dos engranes que encajan tienen el mismo tamaño de diente, así que el número de dientes es proporcional al radio: N ∝ r. Por eso ω₁/ω₂ = r₂/r₁ = N₂/N₁. Para el par: la potencia es P = τ·ω; si se conserva salvo pérdidas, τ₂·ω₂ = η·τ₁·ω₁, y τ₂ = τ₁·i·η.",
          interpretation: "Si el conducido tiene el triple de dientes, gira 3 veces más lento y entrega casi 3 veces más par. No hay ganancia de energía: se cambia rapidez por fuerza.",
          validity: [
            "Engranes que encajan (mismo módulo) y no resbalan.",
            "Eficiencia aproximadamente constante (en la realidad depende de carga, lubricación y tipo de engrane).",
          ],
        },
        {
          kind: "callout",
          id: "co-compuesto",
          tone: "fact",
          title: "Trenes compuestos y engranes locos",
          body: "Si dos engranes comparten eje, sus velocidades son iguales y las relaciones de las etapas se multiplican: 3:1 seguida de 4:1 da 12:1. Un engrane «loco» entre otros dos solo invierte el sentido de giro: no cambia la relación.",
        },
        {
          kind: "worked-example",
          id: "w-etapa",
          title: "Una etapa 12 → 36 y una rueda de 65 mm",
          problem: "¿A qué velocidad avanza el robot y con qué par en la rueda si el motor pasa por una etapa 12 → 36?",
          unknown: "Relación, velocidad y par de salida, y velocidad del robot.",
          assumptions: ["Engranes sin deslizamiento.", "Eficiencia de la etapa constante (90 %).", "Rueda sin deslizamiento sobre el piso."],
          principle: "i = N₂/N₁; la velocidad se divide entre i y el par se multiplica por i·η; v = ω·r.",
          plan: "Calcular la relación, aplicarla a velocidad y par, y pasar la velocidad angular de la rueda a lineal.",
          meaning: "Con 0.23 m/s el robot queda por debajo del rango de 0.3 a 0.5 m/s del diseño: esta etapa reduce demasiado.",
          pitfall: "Usar el diámetro en lugar del radio en v = ω·r: la velocidad sale al doble.",
          variation: { prompt: "Con una etapa 12 → 24, ¿a qué velocidad avanza el robot?", answer: "ω₂ = 100 rpm = 10.47 rad/s; v = 10.47 × 0.0325 ≈ 0.34 m/s." },
          context: "Un motor a 200 rpm con 0.1 N·m mueve un engrane de 12 dientes que engrana con uno de 36 en el eje de la rueda. Eficiencia 90 %.",
          given: ["N₁ = 12, N₂ = 36", "ω₁ = 200 rpm, τ₁ = 0.1 N·m", "η = 0.9", "diámetro de rueda = 65 mm"],
          steps: [
            { label: "Relación", work: "i = 36 / 12 = 3" },
            { label: "Velocidad de salida", work: "ω₂ = 200 / 3 ≈ 66.67 rpm" },
            { label: "Par de salida", work: "τ₂ = 0.1 × 3 × 0.9 = 0.27 N·m", why: "Se pierde 10 % de la potencia." },
            { label: "Velocidad del robot", work: "v = ω·r = (66.67 × 2π / 60) rad/s × 0.0325 m ≈ 0.227 m/s", why: "Se convierte rpm a rad/s y se usa el radio, no el diámetro." },
          ],
          result: "El robot avanza a unos 0.23 m/s con 0.27 N·m en la rueda.",
          check: "Potencia de entrada: 0.1 × 20.94 ≈ 2.09 W; de salida: 0.27 × 6.98 ≈ 1.88 W, el 90 %. Cuadra.",
        },
      ],
    },
    {
      id: "diseno",
      label: "Diseño",
      title: "Diseña la transmisión",
      blocks: [
        {
          kind: "text",
          id: "t-requisitos",
          body: [
            "Requisitos del robot: avanzar entre 0.3 y 0.5 m/s y tener al menos 0.15 N·m en cada rueda para subir la rampa. El motor del enunciado gira a 3 000 rpm con 0.01 N·m en su punto de trabajo; es un motor hipotético para el ejercicio, no un modelo comercial concreto.",
          ],
        },
        {
          kind: "interactive",
          id: "i-tren",
          interactive: "gear-designer",
          config: { motorRpm: 3000, motorTorqueNm: 0.01, efficiency: 0.9, wheelDiameterMm: 65, vMin: 0.3, vMax: 0.5, minTorqueNm: 0.15, maxStages: 2 },
          instructions: "Elige los engranes de cada etapa (puedes usar una o dos) y pulsa «Comprobar tren».",
          goal: "Velocidad entre 0.3 y 0.5 m/s y par en la rueda de al menos 0.15 N·m.",
          modelNote: MODEL_NOTE,
          competencies: ["eng-transmision"],
          hints: [
            "Calcula primero qué rpm necesita la rueda: ω = v / r, y conviértelas a rpm.",
            "La relación total debe quedar entre unos 20.5 y 34. Con los engranes disponibles, una sola etapa da como máximo 60/10 = 6.",
            "Usa dos etapas: por ejemplo 10 → 60 y luego 10 → 40 da 24:1.",
          ],
        },
      ],
    },
    {
      id: "traccion",
      label: "Tracción",
      title: "Más par no siempre es más empuje",
      blocks: [
        {
          kind: "formula",
          id: "f-traccion",
          name: "Empuje de una rueda y límite de fricción",
          expression: "F = τ / r  ≤  μ · N",
          variables: [
            { symbol: "F", meaning: "Fuerza de empuje en el contacto rueda-suelo", unit: "N" },
            { symbol: "τ", meaning: "Par en el eje de la rueda", unit: "N·m" },
            { symbol: "r", meaning: "Radio de la rueda", unit: "m" },
            { symbol: "μ", meaning: "Coeficiente de fricción entre rueda y suelo", unit: "—" },
            { symbol: "N", meaning: "Fuerza normal: el peso que carga esa rueda", unit: "N" },
          ],
          origin:
            "Par es fuerza por brazo: τ = F·r, así que la rueda empuja el suelo con F = τ/r. El suelo solo puede devolver esa fuerza mientras la fricción estática lo permita; el modelo de Coulomb la limita a μ·N. Si τ/r supera μ·N, la rueda patina.",
          interpretation: "Pasado el límite de fricción, más par solo hace girar la rueda en falso. Para empujar más hay que aumentar μ (llantas más adherentes) o N (más peso sobre las ruedas motrices).",
          validity: ["Contacto seco y μ constante (en la realidad depende de la superficie, el polvo y la presión de la llanta).", "Reparto de peso conocido entre las ruedas."],
        },
        {
          kind: "numeric",
          id: "n-empuje",
          prompt: "Una rueda de 60 mm de diámetro recibe 0.3 N·m. ¿Con qué fuerza intenta empujar el suelo, en N?",
          unit: "N",
          answer: 0.3 / 0.03,
          relTolerance: 0.01,
          misconceptions: [{ value: 0.3 / 0.06, relTolerance: 0.01, message: "Usaste el diámetro. F = τ / r, con r = 30 mm." }],
          feedback: { correct: "Correcto: 0.3 / 0.03 = 10 N.", incorrect: "Convierte el radio a metros y aplica F = τ / r." },
          solution: "r = 0.03 m; F = 0.3 N·m / 0.03 m = 10 N",
          competencies: ["eng-traccion"],
        },
        {
          kind: "multiple-choice",
          id: "q-patina",
          prompt: "Esa rueda carga un cuarto de un robot de 1 kg (N ≈ 2.45 N) y μ = 0.8. ¿Qué pasa al aplicar los 0.3 N·m completos?",
          options: [
            { id: "patina", label: "Patina: la fricción solo permite unos 1.96 N", explain: "Correcto: μ·N = 0.8 × 2.45 ≈ 1.96 N, mucho menos que los 10 N que pide el par." },
            { id: "empuja", label: "Empuja con 10 N", explain: "Solo si la fricción lo permitiera; aquí el límite es μ·N ≈ 1.96 N." },
            { id: "frena", label: "La rueda se detiene", explain: "No: con más par del que la fricción soporta, la rueda gira en falso." },
          ],
          correct: ["patina"],
          competencies: ["eng-traccion"],
        },
        {
          kind: "callout",
          id: "co-pellizco",
          tone: "safety",
          title: "Los engranes atrapan dedos",
          body: "Dos engranes que encajan forman un punto de atrapamiento. Desconecta la batería antes de ajustar una transmisión, cubre los engranes expuestos y recógete el cabello y las mangas cerca de mecanismos en movimiento.",
        },
      ],
    },
    {
      id: "comprueba",
      label: "Comprueba",
      title: "Comprueba lo aprendido",
      blocks: [
        {
          kind: "numeric",
          id: "n-compuesto",
          prompt: "Un motor a 6 000 rpm mueve un tren 10 → 40 seguido de 12 → 36. ¿A cuántas rpm gira la salida?",
          unit: "rpm",
          answer: 6000 / ((40 / 10) * (36 / 12)),
          relTolerance: 0.01,
          misconceptions: [{ value: 6000 / (40 / 10 + 36 / 12), relTolerance: 0.01, message: "Sumaste las relaciones. En un tren compuesto se multiplican." }],
          feedback: { correct: "Correcto: 4 × 3 = 12 y 6 000 / 12 = 500 rpm.", incorrect: "Calcula la relación de cada etapa y multiplícalas." },
          solution: "i = (40/10) × (36/12) = 4 × 3 = 12; ω = 6 000 / 12 = 500 rpm",
          competencies: ["eng-transmision"],
        },
        {
          kind: "multiple-choice",
          id: "q-loco",
          prompt: "Agregas un engrane de 20 dientes entre el de 12 y el de 36 de una etapa. ¿Qué cambia?",
          options: [
            { id: "sentido", label: "Solo el sentido de giro de la salida", explain: "Correcto: 20/12 × 36/20 = 36/12; el loco se cancela y solo invierte el sentido." },
            { id: "relacion", label: "La relación pasa a 60:1", explain: "Las relaciones del loco se cancelan: entra y sale con los mismos dientes." },
            { id: "par", label: "El par de salida se duplica", explain: "El par depende de la relación total, que no cambia (salvo las pérdidas de una etapa más)." },
          ],
          correct: ["sentido"],
          competencies: ["eng-transmision"],
        },
      ],
    },
  ],
};
