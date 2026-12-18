import type { LessonDefinition } from "@/lib/lessons/types";

/**
 * Kids · Unidad 2 · Pensamiento computacional: secuencia y repetición.
 * El alumno programa su robot con bloques (intérprete simulators/blocks.ts): primero una
 * línea recta, luego una esquina y al final una escalera con «Repetir». El robot hace
 * exactamente lo que dice el programa, incluso chocar: el error es parte del aprendizaje.
 */
const MODEL_NOTE =
  "Tablero de casillas: el robot avanza una casilla por bloque y gira de cuarto en cuarto de vuelta. No hay derrapes ni pilas que se gasten. Si avanza contra un muro, se detiene y avisa.";

export const kidsProgramaAlRobot: LessonDefinition = {
  id: "kids-programa-al-robot",
  version: "1.0.0",
  track: "kids",
  routes: ["kids"],
  unit: { route: "kids", code: "2" },
  title: "Dale órdenes a tu robot",
  subtitle: "Secuencias y repeticiones con bloques.",
  minutes: 15,
  prerequisites: ["kids-que-es-un-robot"],
  competencies: ["kids-secuencia", "kids-bucle"],
  glossary: ["algoritmo", "programa", "bucle"],
  practice: "virtual",
  review: { status: "revision-tecnica", notes: "Niveles resolubles verificados por pruebas automáticas. Pendiente de prueba con alumnos." },
  references: [],
  steps: [
    {
      id: "mision",
      label: "Misión",
      title: "Tu misión",
      blocks: [
        {
          kind: "mission",
          id: "m-bandera",
          question: "Tu robot quiere llegar a la bandera. ¿Le das las órdenes?",
          illustration: "chispa-hello",
          companionLine: "Hago justo lo que me digas. ¡Ni más ni menos!",
        },
      ],
    },
    {
      id: "ordena",
      label: "Ordena",
      title: "Primero, el orden",
      blocks: [
        {
          kind: "ordering",
          id: "o-semilla",
          prompt: "Pon los pasos en orden para plantar una semilla.",
          items: [
            { id: "hoyo", label: "Hacer un hoyo" },
            { id: "semilla", label: "Poner la semilla" },
            { id: "tapar", label: "Taparla con tierra" },
            { id: "regar", label: "Regarla" },
          ],
          feedback: { correct: "¡Bien! El orden importa.", incorrect: "Piensa: ¿puedes tapar la semilla antes de ponerla?" },
          competencies: ["kids-secuencia"],
        },
      ],
    },
    {
      id: "programa",
      label: "Programa",
      title: "Tu primer programa",
      blocks: [
        {
          kind: "interactive",
          id: "i-recto",
          interactive: "kids-blocks",
          config: { level: "k1-recto" },
          instructions: "Toca Avanzar las veces necesarias y pulsa Ir.",
          goal: "Tu robot llega a la bandera.",
          modelNote: MODEL_NOTE,
          competencies: ["kids-secuencia"],
          hints: ["Cuenta las casillas blancas hasta la bandera.", "Son dos pasos: dos bloques Avanzar."],
        },
      ],
    },
    {
      id: "gira",
      label: "Gira",
      title: "Una esquina",
      blocks: [
        {
          kind: "prediction",
          id: "p-girar",
          prompt: "Tu robot mira hacia la derecha (→). Si gira a su derecha, ¿hacia dónde mira ahora?",
          options: [
            { id: "abajo", label: "Hacia abajo" },
            { id: "arriba", label: "Hacia arriba" },
            { id: "igual", label: "Hacia el mismo lado" },
          ],
          expected: "abajo",
          reveal: "Pruébalo abajo: mira la nariz de tu robot.",
        },
        {
          kind: "interactive",
          id: "i-esquina",
          interactive: "kids-blocks",
          config: { level: "k2-esquina" },
          instructions: "Llega a la bandera dando la vuelta en la esquina.",
          goal: "Tu robot llega a la bandera.",
          modelNote: MODEL_NOTE,
          competencies: ["kids-secuencia"],
          hints: ["Avanza hasta la esquina.", "Gira hacia la bandera y avanza otra vez."],
        },
      ],
    },
    {
      id: "descubre",
      label: "Descubre",
      title: "¿Qué hiciste?",
      blocks: [
        {
          kind: "text",
          id: "t-algoritmo",
          body: [
            "Una lista de pasos en orden es un [[algoritmo|algoritmo]]. Cuando se la das a un robot, es un [[programa|programa]].",
            "Si cambias el orden, el robot hace otra cosa. Por eso a veces choca con un muro.",
          ],
        },
      ],
    },
    {
      id: "repite",
      label: "Repite",
      title: "La escalera",
      blocks: [
        {
          kind: "callout",
          id: "co-repetir",
          tone: "idea",
          title: "Truco",
          body: "Si unos pasos se repiten, mételos dentro del bloque Repetir y elige cuántas veces.",
        },
        {
          kind: "interactive",
          id: "i-escalera",
          interactive: "kids-blocks",
          config: { level: "k3-escalera" },
          instructions: "Sube la escalera usando Repetir.",
          goal: "Tu robot llega a la bandera.",
          modelNote: MODEL_NOTE,
          competencies: ["kids-bucle"],
          hints: [
            "Primero avanza una vez.",
            "Cada escalón es: girar a la derecha, avanzar, girar a la izquierda, avanzar.",
            "Pon esos 4 bloques dentro de Repetir y cambia el número a 3.",
          ],
        },
        {
          kind: "text",
          id: "t-bucle",
          body: ["Repetir es un [[bucle|bucle]]: hace lo mismo varias veces. Así tu programa queda corto y fácil de leer."],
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
          id: "q-repetir",
          prompt: "Repetir 3 veces: Avanzar. ¿Cuántas casillas avanza tu robot?",
          options: [
            { id: "uno", label: "1", explain: "Repetir hace el bloque de adentro 3 veces." },
            { id: "tres", label: "3", explain: "¡Sí! Avanza una casilla cada vez." },
            { id: "cuatro", label: "4", explain: "Cuenta otra vez: son 3 repeticiones de un paso." },
          ],
          correct: ["tres"],
          competencies: ["kids-bucle"],
        },
        {
          kind: "multiple-choice",
          id: "q-orden",
          prompt: "¿Qué pasa si cambias el orden de los bloques?",
          options: [
            { id: "otra", label: "El robot hace otra cosa", explain: "¡Correcto! El robot sigue el orden exacto." },
            { id: "igual", label: "Nada, hace lo mismo", explain: "No: el robot obedece en orden, paso por paso." },
            { id: "adivina", label: "El robot adivina qué querías", explain: "Los robots no adivinan: hacen lo que dice el programa." },
          ],
          correct: ["otra"],
          competencies: ["kids-secuencia"],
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
          id: "r-ruedas",
          title: "¡Tu robot ya puede moverse!",
          body: "Un robot de verdad también sigue un programa. Cada orden mueve sus ruedas: avanzar es girar las dos ruedas igual; girar es moverlas distinto.",
          reward: { part: "wheels", label: "Ruedas" },
        },
      ],
    },
  ],
};
