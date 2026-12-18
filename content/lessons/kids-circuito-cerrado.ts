import type { LessonDefinition } from "@/lib/lessons/types";

/**
 * Kids · Unidad 1 · Circuito abierto y cerrado.
 * El alumno conecta, observa el flujo, abre el circuito, corrige la polaridad del LED y
 * explora (solo en simulación) un cortocircuito. La explicación llega DESPUÉS de experimentar.
 * Siempre hay una resistencia protectora: no se enseña a conectar un LED directo a la pila.
 */
const MODEL_NOTE =
  "Modelo simplificado: muestra si hay un camino cerrado de + a −. No calcula cuánta electricidad pasa. Los puntos muestran el sentido que usan los ingenieros para dibujar la corriente (de + a −).";

export const kidsCircuitoCerrado: LessonDefinition = {
  id: "kids-circuito-cerrado",
  version: "1.0.0",
  track: "kids",
  routes: ["kids"],
  unit: { route: "kids", code: "1" },
  title: "Enciende los ojos de tu robot",
  subtitle: "Circuitos abiertos y cerrados.",
  minutes: 12,
  prerequisites: ["kids-que-es-un-robot"],
  competencies: ["kids-circuito", "kids-polaridad"],
  glossary: ["circuito", "circuito-abierto", "interruptor", "led", "polaridad", "cortocircuito"],
  practice: "virtual",
  review: { status: "revision-tecnica", notes: "Pendiente de prueba con alumnos y revisión del coach." },
  references: [],
  steps: [
    {
      id: "mision",
      label: "Misión",
      title: "Tu misión",
      blocks: [
        {
          kind: "mission",
          id: "m-ojos",
          question: "Los ojos de tu robot están apagados. ¿Puedes encenderlos?",
          illustration: "chispa-dark-eyes",
          companionLine: "Mis ojos son LEDs. Necesitan electricidad para brillar.",
        },
      ],
    },
    {
      id: "piezas",
      label: "Piezas",
      title: "Conoce las piezas",
      blocks: [
        {
          kind: "component-cards",
          id: "c-piezas",
          prompt: "Toca cada pieza.",
          cards: [
            { id: "pila", name: "Pila", illustration: "card-battery", role: "Da la energía", detail: "Tiene un lado + y un lado −." },
            { id: "cable", name: "Cable", illustration: "card-wire", role: "Lleva la electricidad", detail: "Es un camino de metal." },
            { id: "led", name: "LED", illustration: "card-led", role: "Da luz", detail: "Su pata larga va hacia el lado +." },
            { id: "interruptor", name: "Interruptor", illustration: "card-switch", role: "Abre y cierra", detail: "Es como una puerta para la electricidad." },
            { id: "resistencia", name: "Resistencia", illustration: "card-resistor", role: "Protege", detail: "Frena la electricidad para cuidar al LED." },
          ],
        },
      ],
    },
    {
      id: "conecta",
      label: "Conecta",
      title: "¡Enciende el LED!",
      blocks: [
        {
          kind: "interactive",
          id: "i-conecta",
          interactive: "kids-circuit",
          config: { wires: [], switchClosed: false, ledReversed: false, allowFlip: false, shortcutSlot: false, goal: "lit" },
          instructions: "Pon cables en los huecos y cierra el interruptor.",
          goal: "El LED se enciende.",
          modelNote: MODEL_NOTE,
          competencies: ["kids-circuito"],
          hints: [
            "Toca los espacios punteados para poner un cable.",
            "Faltan dos cables. Y el interruptor debe estar cerrado.",
          ],
        },
      ],
    },
    {
      id: "observa",
      label: "Observa",
      title: "¿Y si abres el interruptor?",
      blocks: [
        {
          kind: "prediction",
          id: "p-abrir",
          prompt: "Si abres el interruptor, ¿qué pasa con el LED?",
          options: [
            { id: "se-apaga", label: "Se apaga" },
            { id: "sigue", label: "Sigue encendido" },
            { id: "mas", label: "Brilla más" },
          ],
          expected: "se-apaga",
          reveal: "Pruébalo abajo y mira qué pasa con los puntos.",
        },
        {
          kind: "interactive",
          id: "i-interruptor",
          interactive: "kids-circuit",
          config: { wires: ["gap-top", "gap-bottom"], switchClosed: true, ledReversed: false, allowFlip: false, shortcutSlot: false, goal: "toggle" },
          instructions: "Apaga el LED usando solo el interruptor.",
          goal: "El LED se apaga con el interruptor.",
          modelNote: MODEL_NOTE,
          competencies: ["kids-circuito"],
          hints: ["Toca el interruptor."],
        },
      ],
    },
    {
      id: "descubre",
      label: "Descubre",
      title: "¿Qué descubriste?",
      blocks: [
        {
          kind: "illustration",
          id: "il-abierto-cerrado",
          illustration: "open-vs-closed",
          caption: "Cerrado: el LED brilla. Abierto: el camino se corta.",
          alt: "Dos circuitos. A la izquierda, el interruptor cerrado y el LED encendido. A la derecha, el interruptor abierto y el LED apagado.",
        },
        {
          kind: "text",
          id: "t-circuito",
          body: [
            "La electricidad necesita un camino cerrado: sale del lado + de la pila, pasa por el LED y regresa al lado −. Eso es un [[circuito|circuito]].",
            "Si el camino se corta, es un [[circuito-abierto|circuito abierto]]. El [[interruptor|interruptor]] abre y cierra el camino.",
          ],
        },
      ],
    },
    {
      id: "reto",
      label: "Reto",
      title: "Un LED que no enciende",
      blocks: [
        {
          kind: "interactive",
          id: "i-polaridad",
          interactive: "kids-circuit",
          config: { wires: ["gap-top", "gap-bottom"], switchClosed: true, ledReversed: true, allowFlip: true, shortcutSlot: false, goal: "lit" },
          instructions: "Todo está conectado, pero el LED no enciende. ¡Arréglalo!",
          goal: "El LED se enciende.",
          modelNote: MODEL_NOTE,
          competencies: ["kids-polaridad"],
          hints: ["Mira las patas del LED.", "La pata larga del LED va hacia el lado + de la pila.", "Usa el botón Girar LED."],
        },
        {
          kind: "callout",
          id: "co-polaridad",
          tone: "fact",
          title: "Dato",
          body: "El LED solo deja pasar la electricidad en un sentido. Eso se llama polaridad.",
        },
      ],
    },
    {
      id: "cuidado",
      label: "Cuidado",
      title: "El atajo peligroso",
      blocks: [
        {
          kind: "callout",
          id: "co-seguridad",
          tone: "safety",
          title: "Solo en el simulador",
          body: "Nunca unas con un cable los dos lados de una pila de verdad.",
        },
        {
          kind: "interactive",
          id: "i-corto",
          interactive: "kids-circuit",
          config: { wires: ["gap-top", "gap-bottom"], switchClosed: true, ledReversed: false, allowFlip: false, shortcutSlot: true, goal: "short" },
          instructions: "Toca «Poner atajo»: un cable unirá el + y el − sin pasar por el LED. Mira qué pasa.",
          goal: "Observar un cortocircuito.",
          gate: "none",
          modelNote: MODEL_NOTE,
        },
        {
          kind: "text",
          id: "t-corto",
          body: [
            "Con el atajo, la electricidad ya no pasa por el LED: se va directo de + a −. Eso es un [[cortocircuito|cortocircuito]]. La pila se calienta y puede ser peligroso.",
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
          id: "q-cual-enciende",
          prompt: "¿En cuál se va a encender el LED?",
          variant: "visual",
          options: [
            { id: "abierto", label: "A", illustration: "mini-open", explain: "Aquí el interruptor está abierto: el camino está cortado." },
            { id: "cerrado", label: "B", illustration: "mini-closed-off", explain: "¡Sí! El camino está cerrado y el LED está bien puesto." },
            { id: "reves", label: "C", illustration: "mini-reversed", explain: "Aquí el LED está volteado: así no deja pasar la electricidad." },
          ],
          correct: ["cerrado"],
          competencies: ["kids-circuito", "kids-polaridad"],
        },
        {
          kind: "multiple-choice",
          id: "q-interruptor",
          prompt: "¿Para qué sirve el interruptor?",
          options: [
            { id: "abre", label: "Para abrir y cerrar el camino", explain: "¡Correcto! Abre o cierra el circuito." },
            { id: "luz", label: "Para dar luz", explain: "La luz la da el LED, no el interruptor." },
            { id: "energia", label: "Para dar energía", explain: "La energía la da la pila." },
          ],
          correct: ["abre"],
          competencies: ["kids-circuito"],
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
          id: "r-ojos",
          title: "¡Los ojos de tu robot brillan!",
          body: "Tu robot tiene un interruptor de encendido: abre y cierra el circuito de su batería. Y sus LEDs te avisan cosas, como “ya vi la línea”.",
          reward: { part: "eyes", label: "Ojos LED" },
        },
      ],
    },
  ],
};
