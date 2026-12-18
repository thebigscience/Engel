import type { LessonDefinition } from "@/lib/lessons/types";

/**
 * Kids · Unidad 0 · ¿Qué es un robot?
 * Estructura Kids: misión → explorar → manipular → descubrir → reto → comprobar → robot real.
 * Texto mínimo; la idea se descubre en el simulador sentir-pensar-actuar.
 */
export const kidsQueEsUnRobot: LessonDefinition = {
  id: "kids-que-es-un-robot",
  version: "1.0.0",
  track: "kids",
  routes: ["kids"],
  unit: { route: "kids", code: "0" },
  title: "¿Qué hace que un robot sea robot?",
  subtitle: "Siente, piensa y actúa.",
  minutes: 10,
  prerequisites: [],
  competencies: ["kids-partes-robot", "kids-ciclo-robot"],
  glossary: ["robot", "sensor", "controlador", "actuador"],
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
          id: "m-mision",
          question: "¿Todas las máquinas son robots?",
          illustration: "chispa-hello",
          companionLine: "¡Hola! Soy Engel y te acompaño en cada misión. ¿Descubrimos juntos qué hace que una máquina sea un robot?",
        },
      ],
    },
    {
      id: "explora",
      label: "Explora",
      title: "Conoce las 3 partes",
      blocks: [
        {
          kind: "component-cards",
          id: "c-partes",
          prompt: "Toca cada tarjeta.",
          cards: [
            {
              id: "sensor",
              name: "Sensor",
              illustration: "card-sensor",
              role: "Siente",
              detail: "Mide lo que pasa afuera. Por ejemplo: qué tan lejos está una pared.",
            },
            {
              id: "controlador",
              name: "Controlador",
              illustration: "card-controller",
              role: "Piensa",
              detail: "Es el cerebro. Lee al sensor y decide qué hacer.",
            },
            {
              id: "motor",
              name: "Motor",
              illustration: "card-motor",
              role: "Actúa",
              detail: "Hace girar las ruedas. Así el robot se mueve.",
            },
          ],
        },
      ],
    },
    {
      id: "prueba",
      label: "Prueba",
      title: "Que no choque",
      blocks: [
        {
          kind: "interactive",
          id: "i-pared",
          interactive: "sense-think-act",
          config: {},
          instructions: "Elige las piezas del robot y pulsa Probar.",
          goal: "El robot llega cerca de la pared sin chocar.",
          modelNote:
            "Modelo simplificado: el robot avanza en línea recta y su sensor mide sin errores. Un sensor real tiene ruido y un alcance limitado.",
          competencies: ["kids-ciclo-robot"],
          hints: [
            "Sin sensor, el robot no sabe que la pared está cerca.",
            "Con sensor, el cerebro necesita una regla que no sea “seguir”.",
            "Activa el sensor y elige “girar” o “detenerse”.",
          ],
        },
      ],
    },
    {
      id: "descubre",
      label: "Descubre",
      title: "El ciclo del robot",
      blocks: [
        {
          kind: "illustration",
          id: "il-ciclo",
          illustration: "sense-loop",
          caption: "Sentir → Pensar → Actuar. Y otra vez, muchas veces cada segundo.",
          alt: "Ciclo de tres flechas: el sensor siente, el controlador piensa y el motor actúa; luego el ciclo se repite.",
        },
        {
          kind: "text",
          id: "t-ciclo",
          body: [
            "Un [[robot|robot]] usa [[sensor|sensores]] para sentir, un [[controlador|controlador]] para pensar y [[actuador|actuadores]] para actuar.",
          ],
        },
      ],
    },
    {
      id: "reto",
      label: "Reto",
      title: "Ordena el ciclo",
      blocks: [
        {
          kind: "ordering",
          id: "o-linea",
          prompt: "Tu robot sigue una línea negra. Ordena lo que pasa.",
          items: [
            { id: "siente", label: "El sensor ve que la línea se movió a la izquierda" },
            { id: "piensa", label: "El controlador decide girar a la izquierda" },
            { id: "actua", label: "Los motores giran el robot" },
          ],
          feedback: {
            correct: "¡Exacto! Primero siente, luego piensa y al final actúa.",
            incorrect: "Casi. Recuerda: sentir → pensar → actuar",
          },
          competencies: ["kids-ciclo-robot"],
          hints: ["¿Qué tiene que pasar primero para que el robot sepa algo?"],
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
          id: "q-cual-robot",
          prompt: "¿Cuál de estas máquinas siente, decide y se mueve sola?",
          variant: "visual",
          options: [
            {
              id: "licuadora",
              label: "Licuadora",
              illustration: "machine-blender",
              explain: "La licuadora solo gira cuando tú la enciendes. No siente ni decide.",
            },
            {
              id: "aspiradora",
              label: "Aspiradora automática",
              illustration: "machine-vacuum",
              explain: "¡Sí! Siente los muebles con sensores, decide hacia dónde ir y se mueve sola.",
            },
            {
              id: "bici",
              label: "Bicicleta",
              illustration: "machine-bike",
              explain: "La bicicleta se mueve porque tú pedaleas y decides. No tiene sensores ni cerebro.",
            },
          ],
          correct: ["aspiradora"],
          competencies: ["kids-partes-robot"],
        },
        {
          kind: "matching",
          id: "mt-partes",
          prompt: "Une cada parte con un ejemplo de lo que hace.",
          pairs: [
            { id: "sensor", left: "Sensor", right: "Mide qué tan lejos está la pared", illustration: "card-sensor" },
            { id: "controlador", left: "Controlador", right: "Elige si gira o se detiene", illustration: "card-controller" },
            { id: "motor", left: "Motor", right: "Hace girar la rueda", illustration: "card-motor" },
          ],
          feedback: {
            correct: "¡Perfecto! Ya conoces las tres partes de un robot.",
            incorrect: "Revisa las parejas",
          },
          competencies: ["kids-partes-robot"],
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
          id: "r-robot",
          title: "¡Tu robot ya tiene cuerpo!",
          body: "En RoboLine Kids, tu robot usa sensores de luz para ver la línea, el controlador decide y los motores mueven las ruedas.",
          illustration: "line-follow",
          reward: { part: "body", label: "Cuerpo y cerebro" },
        },
      ],
    },
  ],
};
