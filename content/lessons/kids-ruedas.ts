import type { LessonDefinition } from "@/lib/lessons/types";

/**
 * Kids · Unidad 4 · Movimiento: motores, ruedas, dirección, engranes y fricción.
 * El alumno elige cómo gira cada rueda y descubre que el robot no necesita volante: la
 * diferencia entre ruedas lo hace curvar o girar en su lugar. El tipo de movimiento lo
 * decide la cinemática diferencial (simulators/diff-drive.ts).
 */
const MODEL_NOTE =
  "Tapete visto desde arriba. Cada rueda tiene 5 velocidades. El robot no derrapa y cambia de velocidad al instante; un robot de verdad tarda un poquito en acelerar.";

export const kidsRuedas: LessonDefinition = {
  id: "kids-ruedas",
  version: "1.0.0",
  track: "kids",
  routes: ["kids"],
  unit: { route: "kids", code: "4" },
  title: "Ruedas que deciden",
  subtitle: "Cómo un robot va derecho, curva y gira sin volante.",
  minutes: 15,
  prerequisites: ["kids-programa-al-robot"],
  competencies: ["kids-ruedas", "kids-friccion"],
  glossary: ["motor", "friccion", "actuador"],
  practice: "virtual",
  review: { status: "revision-tecnica", notes: "Metas resolubles verificadas por pruebas automáticas con el modelo. Pendiente de prueba con alumnos." },
  references: [],
  steps: [
    {
      id: "mision",
      label: "Misión",
      title: "Tu misión",
      blocks: [
        {
          kind: "mission",
          id: "m-volante",
          question: "Tu robot no tiene volante. ¿Cómo va a dar la vuelta?",
          illustration: "chispa-hello",
          companionLine: "Tengo dos ruedas y un motor en cada una. ¡Tú decides cómo giran!",
        },
      ],
    },
    {
      id: "piezas",
      label: "Piezas",
      title: "Lo que mueve a tu robot",
      blocks: [
        {
          kind: "component-cards",
          id: "c-mover",
          prompt: "Toca cada pieza.",
          cards: [
            { id: "motor", name: "Motor", illustration: "card-motor", role: "Hace girar la rueda", detail: "Convierte la electricidad en giro." },
            { id: "pila", name: "Pila (batería)", illustration: "card-battery", role: "Da la energía", detail: "Sin energía, el motor no gira." },
            { id: "controlador", name: "Controlador", illustration: "card-controller", role: "Decide", detail: "Le dice a cada motor qué tan rápido girar." },
          ],
        },
      ],
    },
    {
      id: "recto",
      label: "Derecho",
      title: "Ir derecho",
      blocks: [
        {
          kind: "interactive",
          id: "i-recto",
          interactive: "kids-wheels",
          config: { goal: "recto" },
          instructions: "Haz que tu robot vaya derecho hacia adelante.",
          goal: "Tu robot va derecho hacia adelante.",
          modelNote: MODEL_NOTE,
          competencies: ["kids-ruedas"],
          hints: ["Las dos ruedas tienen que ir hacia adelante.", "Y las dos igual de rápido."],
        },
      ],
    },
    {
      id: "curva",
      label: "Curva",
      title: "Una curva",
      blocks: [
        {
          kind: "prediction",
          id: "p-curva",
          prompt: "La rueda izquierda va rápido y la derecha despacio. ¿Hacia dónde curva tu robot?",
          options: [
            { id: "derecha", label: "Hacia la derecha" },
            { id: "izquierda", label: "Hacia la izquierda" },
            { id: "derecho", label: "Sigue derecho" },
          ],
          expected: "derecha",
          reveal: "¡Pruébalo abajo y mira el camino que deja!",
        },
        {
          kind: "interactive",
          id: "i-curva",
          interactive: "kids-wheels",
          config: { goal: "curva-derecha" },
          instructions: "Prueba tu predicción: pon la rueda izquierda más rápido que la derecha, las dos hacia adelante, y pulsa Probar.",
          goal: "Tu robot hace una curva con la rueda izquierda más rápida que la derecha.",
          modelNote: MODEL_NOTE,
          competencies: ["kids-ruedas"],
          hints: ["Las dos ruedas van hacia adelante, pero no igual.", "La rueda de afuera de la curva va más rápido: aquí es la izquierda."],
        },
      ],
    },
    {
      id: "gira",
      label: "Gira",
      title: "Girar sin moverse",
      blocks: [
        {
          kind: "interactive",
          id: "i-gira",
          interactive: "kids-wheels",
          config: { goal: "gira-izquierda" },
          instructions: "Haz que tu robot gire hacia la izquierda sin moverse de su lugar.",
          goal: "Tu robot gira en su lugar hacia la izquierda.",
          modelNote: MODEL_NOTE,
          competencies: ["kids-ruedas"],
          hints: ["Si una rueda va adelante, la otra tiene que ir hacia atrás.", "Para girar a la izquierda, la rueda derecha va adelante y la izquierda atrás, igual de rápido."],
        },
        {
          kind: "text",
          id: "t-descubre",
          body: [
            "Ruedas iguales: tu robot va derecho. Una rueda más lenta: tu robot curva hacia ese lado.",
            "Una adelante y otra atrás: ¡gira en su lugar! Así giran los robots de competencia.",
          ],
        },
      ],
    },
    {
      id: "agarre",
      label: "Agarre",
      title: "Engranes y agarre",
      blocks: [
        {
          kind: "text",
          id: "t-engranes",
          body: [
            "El [[motor|motor]] gira muy rápido pero con poca fuerza. Por eso mueve un engrane chico, y ese engrane mueve uno grande que lleva la rueda. Así la rueda gira más despacio, pero con más fuerza.",
            "Para empujar, la rueda tiene que agarrarse al piso. Ese agarre se llama [[friccion|fricción]].",
          ],
        },
        {
          kind: "multiple-choice",
          id: "q-patina",
          prompt: "¿En qué piso patinarían más las ruedas de tu robot?",
          options: [
            { id: "mojado", label: "Un piso liso y mojado", explain: "¡Sí! Casi no hay fricción: la rueda gira pero no empuja." },
            { id: "tapete", label: "Un tapete de goma", explain: "La goma se agarra bien: hay mucha fricción." },
            { id: "alfombra", label: "Una alfombra", explain: "La alfombra es rugosa: las ruedas se agarran." },
          ],
          correct: ["mojado"],
          competencies: ["kids-friccion"],
        },
      ],
    },
    {
      id: "comprueba",
      label: "Comprueba",
      title: "¿Lo entendiste?",
      blocks: [
        {
          kind: "multiple-choice",
          id: "q-derecha-rapida",
          prompt: "La rueda derecha va más rápido que la izquierda. ¿Hacia dónde curva tu robot?",
          options: [
            { id: "izquierda", label: "Hacia la izquierda", explain: "¡Correcto! Curva hacia el lado de la rueda lenta." },
            { id: "derecha", label: "Hacia la derecha", explain: "Mira la rueda lenta: tu robot curva hacia ese lado." },
            { id: "recto", label: "Sigue derecho", explain: "Solo va derecho si las dos ruedas van igual." },
          ],
          correct: ["izquierda"],
          competencies: ["kids-ruedas"],
        },
        {
          kind: "multiple-choice",
          id: "q-engrane",
          prompt: "El engrane chico del motor mueve a uno grande, que lleva la rueda. Comparada con el motor, ¿cómo gira la rueda?",
          options: [
            { id: "fuerza", label: "Más despacio y con más fuerza", explain: "¡Sí! Eso necesita tu robot para subir una rampa." },
            { id: "rapido", label: "Más rápido y con más fuerza", explain: "No se puede ganar las dos cosas: se cambia rapidez por fuerza." },
            { id: "igual", label: "Igual que el motor", explain: "Solo si los dos engranes tuvieran el mismo tamaño." },
          ],
          correct: ["fuerza"],
          competencies: ["kids-friccion"],
        },
      ],
    },
    {
      id: "robot",
      label: "Tu robot",
      title: "En un robot de verdad",
      blocks: [
        {
          kind: "robot-link",
          id: "r-motores",
          title: "Dos motores, un equipo",
          body: "Un robot de verdad también tiene un motor por rueda. El controlador cambia la velocidad de cada uno para ir derecho, curvar o girar.",
        },
      ],
    },
  ],
};
