import type { LessonDefinition } from "@/lib/lessons/types";

/**
 * Kids · Unidad 5 · Sensores: luz y reflexión, umbral, detección de obstáculos.
 * El alumno pasea un sensor de línea sobre el tapete, lee cuánto «oscuro» ve y elige el
 * umbral que separa la cinta negra del piso (incluida una mancha gris que engaña). Después
 * programa su robot para que decida por sí mismo si hay camino (Arena Kids, nivel k5).
 */
const SENSOR_NOTE =
  "Las lecturas (15 en blanco, 45 en gris y 85 en negro) son de ejemplo: cada sensor y cada tapete dan números distintos. Por eso los robots de verdad se calibran midiendo. En la orilla de la cinta la lectura cambia poco a poco.";
const BLOCKS_NOTE =
  "Tablero de casillas: «si hay camino» mira solo la casilla de enfrente, como un sensor de distancia que apunta hacia adelante. No hay ruido ni errores de lectura.";

export const kidsSensores: LessonDefinition = {
  id: "kids-sensores",
  version: "1.0.0",
  track: "kids",
  routes: ["kids"],
  unit: { route: "kids", code: "5" },
  title: "Ojos para la línea",
  subtitle: "Cómo un sensor distingue la línea negra del piso.",
  minutes: 15,
  prerequisites: ["kids-programa-al-robot"],
  competencies: ["kids-sensor-luz", "kids-obstaculo"],
  glossary: ["sensor", "umbral"],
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
          id: "m-linea",
          question: "Tu robot quiere seguir la línea negra. ¿Cómo sabe dónde está?",
          illustration: "line-follow",
          companionLine: "Tengo un ojito que mira el piso. ¡Ayúdame a entender lo que ve!",
        },
      ],
    },
    {
      id: "luz",
      label: "Luz",
      title: "Luz que rebota",
      blocks: [
        {
          kind: "text",
          id: "t-luz",
          body: [
            "El [[sensor|sensor]] de línea tiene una lucecita y un ojo. La luz pega en el piso y rebota hacia el ojo.",
          ],
        },
        {
          kind: "prediction",
          id: "p-rebota",
          prompt: "¿Qué rebota más luz?",
          options: [
            { id: "blanco", label: "El piso blanco" },
            { id: "negro", label: "La cinta negra" },
            { id: "igual", label: "Los dos igual" },
          ],
          expected: "blanco",
          reveal: "El blanco rebota mucha luz y el negro casi nada. Por eso el sensor «ve» más oscuro sobre la cinta.",
        },
      ],
    },
    {
      id: "mide",
      label: "Mide",
      title: "Mide y decide",
      blocks: [
        {
          kind: "text",
          id: "t-umbral",
          body: ["Tu robot necesita un número frontera para decidir. Ese número se llama [[umbral|umbral]]. Si el sensor lee más que el umbral, es línea. Si lee menos, es piso."],
        },
        {
          kind: "interactive",
          id: "i-umbral",
          interactive: "kids-line-sensor",
          config: { white: 15, gray: 45, black: 85 },
          instructions: "Pasea el sensor por el blanco, el gris y el negro. Luego mueve el umbral para que solo la cinta negra cuente como línea.",
          goal: "Tu robot dice «línea» solo sobre la cinta negra.",
          modelNote: SENSOR_NOTE,
          competencies: ["kids-sensor-luz"],
          hints: ["Anota cuánto lee el sensor en cada color.", "El umbral tiene que quedar entre la mancha gris y la cinta negra.", "Prueba con 65: está a la mitad entre 45 y 85."],
        },
      ],
    },
    {
      id: "camino",
      label: "Camino",
      title: "¿Hay pared enfrente?",
      blocks: [
        {
          kind: "text",
          id: "t-distancia",
          body: ["Otro sensor mira hacia adelante y avisa si hay una pared. Si no hay pared enfrente, hay camino. Con él, tu robot puede decidir solo qué hacer."],
        },
        {
          kind: "interactive",
          id: "i-camino",
          interactive: "kids-blocks",
          config: { level: "k5-sensor" },
          instructions: "Pon «¿Hay camino?» dentro de «Hasta la meta» para que tu robot encuentre la bandera.",
          goal: "Tu robot llega a la bandera.",
          modelNote: BLOCKS_NOTE,
          competencies: ["kids-obstaculo"],
          hints: [
            "Empieza con «Hasta la meta».",
            "Adentro pon «¿Hay camino?»: si sí, avanza; si no, gira a la derecha.",
          ],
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
          id: "q-lee-70",
          prompt: "El umbral es 50 y el sensor lee 70. ¿Qué dice tu robot?",
          options: [
            { id: "linea", label: "¡Línea!", explain: "¡Sí! 70 es más oscuro que 50." },
            { id: "piso", label: "Piso", explain: "70 es mayor que 50: es más oscuro que el umbral." },
            { id: "nada", label: "No sabe", explain: "Con un umbral, tu robot siempre decide: línea o piso." },
          ],
          correct: ["linea"],
          competencies: ["kids-sensor-luz"],
        },
        {
          kind: "multiple-choice",
          id: "q-umbral-bajo",
          prompt: "¿Qué pasa si el umbral es muy bajo, por ejemplo 20?",
          options: [
            { id: "gris", label: "La mancha gris parece línea", explain: "¡Correcto! Tu robot se iría siguiendo la mancha." },
            { id: "nada", label: "No pasa nada", explain: "Prueba 20 en el tapete: mira qué dice tu robot sobre el gris." },
            { id: "ciego", label: "Tu robot ya no ve la línea negra", explain: "La negra sí la ve; el problema es que también «ve» línea donde no la hay." },
          ],
          correct: ["gris"],
          competencies: ["kids-sensor-luz"],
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
          id: "r-sensores",
          title: "¡Tu robot ya tiene ojos para la línea!",
          body: "Los robots de verdad llevan varios sensores en fila debajo del frente. Antes de cada carrera se miden el piso y la línea para elegir el umbral.",
          reward: { part: "sensors", label: "Sensores de línea" },
        },
      ],
    },
  ],
};
