import type { LessonDefinition } from "@/lib/lessons/types";

/**
 * Engineering · Rescue Maze U7 · Navegación: seguidor de pared, máquina de estados,
 * mapa en cuadrícula, DFS/BFS y robustez ante lecturas falsas.
 *
 * Los interactivos ejecutan el modelo de la Arena Maze (simulators/maze.ts) sobre los
 * laberintos diseñados de features/arena/maze-presets.ts. Números y metas comprobados en
 * tests/unit/lesson-content-arena.test.ts.
 */
const MODEL_NOTE =
  "Modelo de la Arena Maze (simulators/maze.ts): cuadrícula discreta, el robot ocupa una celda y mira hacia una de 4 direcciones; sus sensores de frente, izquierda y derecha dicen si hay pared adyacente, sin errores. No simula giros continuos ni deslizamiento. Laberintos diseñados para mostrar una idea; no son de una competencia oficial.";

export const engNavegacionLaberinto: LessonDefinition = {
  id: "eng-navegacion-laberinto",
  version: "1.0.0",
  track: "engineering",
  routes: ["maze"],
  unit: { route: "maze", code: "7" },
  title: "Navegar un laberinto: de la mano en la pared a la ruta más corta",
  subtitle: "Máquinas de estados, mapas en cuadrícula, exploración DFS, ruta BFS y qué hacer cuando un sensor miente.",
  minutes: 50,
  prerequisites: ["eng-robot-diferencial", "eng-ultrasonido"],
  competencies: ["eng-navegacion", "eng-fsm", "eng-robustez"],
  glossary: ["algoritmo", "maquina-de-estados", "busqueda-en-profundidad", "busqueda-en-anchura"],
  practice: "virtual",
  review: { status: "revision-tecnica", notes: "Resultados de los algoritmos y probabilidades verificados por pruebas automáticas con el modelo de la Arena Maze. Pendiente de revisión del coach." },
  references: [{ label: "Búsqueda en profundidad y en anchura (cualquier texto introductorio de algoritmos)" }],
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
            "Un robot de laberinto no ve el plano completo: solo sabe si hay pared al frente, a la izquierda y a la derecha de la celda donde está. Con eso tiene que decidir, celda por celda, hacia dónde ir.",
            "Al terminar podrás programar un seguidor de pared como [[maquina-de-estados|máquina de estados]], representar el laberinto como cuadrícula, explicar cuándo el seguidor de pared falla y por qué explorar y luego planear encuentra la ruta más corta. También estimarás cuánto daño hace un sensor que a veces se equivoca.",
          ],
        },
      ],
    },
    {
      id: "pared",
      label: "Pared",
      title: "La mano en la pared, como máquina de estados",
      blocks: [
        {
          kind: "concept",
          id: "k-fsm",
          term: "Máquina de estados",
          definition: "Programa organizado en estados con nombre (avanzar una celda, girar, decidir). Cada estado hace una sola cosa y define a qué estado pasar según lo que miden los sensores.",
          why: "Un giro o el avance de una celda duran muchos ciclos del loop. Con estados, el loop nunca se bloquea: en cada vuelta sigue la acción en curso y puede revisar los sensores.",
          how: "Una variable guarda el estado actual; un switch ejecuta el estado y cambia la variable cuando se cumple la condición de salida.",
          where: "El comportamiento completo de un robot de Rescue Maze: explorar, girar, avanzar, detectar víctimas, recuperarse de un error.",
          example: "En DECIDIR, si no hay pared a la izquierda, el siguiente estado es GIRAR_IZQ; al terminar el giro, AVANZAR_CELDA.",
          limitation: "Con muchos estados conviene dibujar el diagrama antes de programar: una transición olvidada deja al robot atascado.",
          connects: "Los giros de 90° en su lugar de la lección del robot diferencial son la acción de los estados de giro.",
        },
        {
          kind: "code",
          id: "c-fsm",
          language: "cpp",
          title: "Seguidor de pared izquierda como máquina de estados",
          purpose: "Decidir en cada celda con la regla de la mano izquierda sin bloquear el loop.",
          source: `enum Estado { DECIDIR, GIRAR_IZQ, GIRAR_DER, MEDIA_VUELTA, AVANZAR_CELDA, META };
Estado estado = DECIDIR;

void loop() {
  switch (estado) {
    case DECIDIR:
      if (enMeta()) estado = META;
      else if (!paredIzquierda()) estado = GIRAR_IZQ;
      else if (!paredFrente()) estado = AVANZAR_CELDA;
      else if (!paredDerecha()) estado = GIRAR_DER;
      else estado = MEDIA_VUELTA;
      break;
    case GIRAR_IZQ:
      if (girar(90)) estado = AVANZAR_CELDA;
      break;
    case GIRAR_DER:
      if (girar(-90)) estado = AVANZAR_CELDA;
      break;
    case MEDIA_VUELTA:
      if (girar(180)) estado = DECIDIR;
      break;
    case AVANZAR_CELDA:
      if (obstaculoMuyCerca()) { detener(); estado = DECIDIR; }
      else if (avanzarCelda()) estado = DECIDIR;
      break;
    case META:
      detener();
      break;
  }
}`,
          lines: [
            { line: 1, explain: "Los estados posibles, con nombre: el programa se lee como el diagrama." },
            { line: 7, explain: "Primero se revisa si ya llegó: si no, la meta pasaría de largo." },
            { line: 8, explain: "La regla de la mano izquierda en orden de preferencia: izquierda, frente, derecha y, si no hay salida, media vuelta." },
            { line: 14, explain: "girar() avanza un poco el giro en cada vuelta del loop y devuelve true cuando termina. No usa delay()." },
            { line: 20, explain: "Tras media vuelta vuelve a decidir: ahora la pared que tenía detrás quedó al frente." },
            { line: 23, explain: "Recuperación: si aparece una pared que no esperaba, se detiene y vuelve a decidir en lugar de chocar." },
          ],
          io: "Entrada: tres sensores de pared y un detector de meta. Salida: órdenes de giro y avance.",
          pitfalls: [
            "Girar con delay(): mientras espera, el robot no lee sensores.",
            "Decidir a mitad de celda: las lecturas laterales solo valen cuando el robot está centrado.",
            "Medir el giro solo por tiempo: acumula error; usa encoders o un giroscopio.",
          ],
          executionNote: "Fragmento ilustrativo: las funciones de sensores y movimiento (paredIzquierda, girar, avanzarCelda…) dependen de tu robot. No se compila ni se ejecuta en la plataforma.",
        },
        {
          kind: "multiple-choice",
          id: "q-orden",
          prompt: "En DECIDIR, el robot tiene pared a la izquierda y al frente, y libre a la derecha. ¿A qué estado pasa?",
          options: [
            { id: "der", label: "GIRAR_DER", explain: "Correcto: izquierda y frente están bloqueados; la derecha es la siguiente opción." },
            { id: "media", label: "MEDIA_VUELTA", explain: "Solo si también hubiera pared a la derecha." },
            { id: "avanzar", label: "AVANZAR_CELDA", explain: "Hay pared al frente: avanzar sería chocar." },
          ],
          correct: ["der"],
          competencies: ["eng-fsm"],
        },
        {
          kind: "prediction",
          id: "p-isla",
          prompt: "En el laberinto «Isla», la meta está dentro de un anillo de paredes que no toca el borde. ¿El seguidor de pared izquierda llega?",
          options: [
            { id: "no", label: "No: da vueltas sin llegar" },
            { id: "si", label: "Sí, aunque tarde" },
            { id: "choca", label: "Choca con una pared" },
          ],
          expected: "no",
          reveal: "Compruébalo abajo. Seguir una pared solo recorre las paredes conectadas a la de la salida; la meta está junto a otra pared, suelta en el centro.",
        },
        {
          kind: "interactive",
          id: "i-isla",
          interactive: "maze-explorer",
          config: { maze: "isla", algorithms: ["mano-izquierda", "mano-derecha", "dfs"], target: "meta", maxSteps: 400 },
          instructions: "Ejecuta primero los seguidores de pared. Después encuentra el algoritmo que sí llega a la meta.",
          goal: "Llegar a la meta del laberinto «Isla».",
          modelNote: MODEL_NOTE,
          competencies: ["eng-navegacion"],
          hints: ["Mira el trazo: las dos manos repiten el mismo circuito alrededor del borde.", "Necesitas un algoritmo que recuerde qué celdas ya visitó."],
        },
      ],
    },
    {
      id: "mapa",
      label: "Mapa",
      title: "Recordar: el laberinto como cuadrícula",
      blocks: [
        {
          kind: "text",
          id: "t-mapa",
          body: [
            "Para no dar vueltas, el robot tiene que recordar. Se guarda una celda por casilla y, en cada una, qué paredes tiene. Una forma compacta es una máscara de bits: norte = 1, este = 2, sur = 4, oeste = 8. Una celda con paredes al norte y al sur guarda 1 + 4 = 5.",
            "La [[busqueda-en-profundidad|exploración en profundidad (DFS)]] entra a una celda no visitada mientras pueda y, cuando no quedan, retrocede por donde vino. Así visita todo lo alcanzable, incluida la isla.",
          ],
        },
        {
          kind: "numeric",
          id: "n-mascara",
          prompt: "Con norte = 1, este = 2, sur = 4 y oeste = 8, ¿qué número guarda una celda con paredes al norte y al oeste?",
          unit: "",
          answer: 9,
          relTolerance: 0.01,
          misconceptions: [{ value: 3, relTolerance: 0.01, message: "Este vale 2; oeste vale 8." }],
          feedback: { correct: "Correcto: 1 + 8 = 9.", incorrect: "Suma el valor de cada pared presente." },
          solution: "norte (1) + oeste (8) = 9",
          competencies: ["eng-navegacion"],
        },
        {
          kind: "text",
          id: "t-bfs",
          body: [
            "Llegar no es lo mismo que llegar por el camino más corto. Con el mapa completo, la [[busqueda-en-anchura|búsqueda en anchura (BFS)]] encuentra la ruta más corta: revisa primero todas las celdas a 1 paso de la salida, luego todas las de 2 pasos, y así. La primera vez que alcanza la meta, lo hace con el menor número de celdas posible.",
            "En Rescue Maze esto se aprovecha así: una primera pasada para explorar y mapear, y una segunda por la ruta más corta. Revisa en el reglamento oficial vigente si tu categoría permite y premia una segunda pasada.",
          ],
        },
        {
          kind: "interactive",
          id: "i-optima",
          interactive: "maze-explorer",
          config: { maze: "pasillos", algorithms: ["mano-izquierda", "dfs", "dfs-luego-bfs"], target: "ruta-optima", maxSteps: 400 },
          instructions: "El laberinto «Pasillos con atajo» tiene dos caminos a la meta. Encuentra el algoritmo que garantiza terminar con una pasada por la ruta más corta.",
          goal: "Terminar con una segunda pasada igual a la ruta más corta.",
          modelNote: MODEL_NOTE,
          competencies: ["eng-navegacion"],
          hints: [
            "Fíjate en la fila «Segunda pasada»: solo un algoritmo hace una.",
            "DFS puede llegar por el camino corto por suerte del orden en que explora, pero sin mapa completo no lo garantiza.",
          ],
        },
        {
          kind: "multiple-choice",
          id: "q-bfs",
          prompt: "¿Por qué BFS encuentra la ruta más corta y DFS no lo garantiza?",
          options: [
            { id: "capas", label: "BFS revisa las celdas por distancia a la salida: la primera vez que toca la meta es por el camino más corto", explain: "Correcto: explora en capas de 1, 2, 3… pasos." },
            { id: "rapido", label: "BFS es más rápido de calcular", explain: "La velocidad de cálculo no es la razón; ambos recorren el mismo mapa." },
            { id: "paredes", label: "BFS sigue las paredes", explain: "Eso es el seguidor de pared. BFS usa el mapa, no la pared." },
          ],
          correct: ["capas"],
          competencies: ["eng-navegacion"],
        },
      ],
    },
    {
      id: "robustez",
      label: "Robustez",
      title: "Cuando un sensor miente",
      blocks: [
        {
          kind: "text",
          id: "t-robustez",
          body: [
            "Un sensor de distancia a veces reporta pared donde no la hay, o al revés: por un rebote, por el ángulo o por ruido. Una sola lectura falsa basta para que el robot gire hacia una pared o anote mal su mapa.",
          ],
        },
        {
          kind: "formula",
          id: "f-alguno",
          name: "Probabilidad de al menos una lectura falsa",
          expression: "P(al menos una) = 1 − (1 − p)ᵏ",
          variables: [
            { symbol: "p", meaning: "Probabilidad de que una lectura salga invertida", unit: "adimensional (0–1)" },
            { symbol: "k", meaning: "Número de lecturas en el recorrido", unit: "lecturas" },
          ],
          origin: "La probabilidad de que una lectura salga bien es 1 − p. Si las lecturas son independientes, la de que las k salgan bien es el producto (1 − p)ᵏ. El evento contrario es que al menos una falle.",
          interpretation: "Aunque p sea pequeña, en un recorrido largo casi seguro habrá alguna lectura falsa. Hay que diseñar el programa para tolerarla.",
          validity: ["Errores independientes entre lecturas.", "No describe errores sistemáticos, como un sensor torcido que siempre falla en el mismo sitio."],
        },
        {
          kind: "numeric",
          id: "n-alguno",
          prompt: "Un sensor se equivoca en el 1 % de sus lecturas. En un recorrido con 100 lecturas, ¿cuál es la probabilidad de al menos una falsa, en %?",
          unit: "%",
          answer: (1 - 0.99 ** 100) * 100,
          relTolerance: 0.01,
          misconceptions: [{ value: 100, relTolerance: 0.001, message: "Sumar 1 % cien veces no vale: las probabilidades no se suman así. Calcula 1 − 0.99¹⁰⁰." }],
          feedback: { correct: "Correcto: cerca del 63 %. Con un sensor «bastante bueno», el robot falla casi dos de cada tres recorridos.", incorrect: "Calcula primero la probabilidad de que las 100 salgan bien." },
          solution: "1 − 0.99¹⁰⁰ ≈ 1 − 0.366 = 0.634 → 63.4 %",
          competencies: ["eng-robustez"],
        },
        {
          kind: "formula",
          id: "f-mayoria",
          name: "Error tras votar por mayoría con 3 lecturas",
          expression: "P_err = 3p²(1 − p) + p³",
          variables: [
            { symbol: "p", meaning: "Probabilidad de error de una lectura", unit: "adimensional (0–1)" },
            { symbol: "P_err", meaning: "Probabilidad de que la mayoría de 3 lecturas esté equivocada", unit: "adimensional (0–1)" },
          ],
          origin:
            "La votación falla si al menos 2 de las 3 lecturas fallan. Exactamente 2 fallos pueden ocurrir de 3 maneras (cuál lectura acierta), cada una con probabilidad p²(1 − p); los 3 fallos, con p³. Se suman los casos porque no pueden ocurrir a la vez (distribución binomial).",
          interpretation: "Con p = 5 %, una lectura falla 1 de cada 20 veces; la mayoría de tres falla menos de 1 de cada 100. Cuesta el triple de lecturas.",
          validity: ["Lecturas independientes: si el error se repite (el mismo rebote cada vez), votar no ayuda.", "Número impar de lecturas para que no haya empates."],
        },
        {
          kind: "numeric",
          id: "n-mayoria",
          prompt: "Con p = 0.05, ¿cuál es la probabilidad de error tras votar con 3 lecturas, en %?",
          unit: "%",
          answer: (3 * 0.05 ** 2 * 0.95 + 0.05 ** 3) * 100,
          relTolerance: 0.01,
          misconceptions: [{ value: 0.05 ** 2 * 100, relTolerance: 0.01, message: "Faltan las 3 maneras de tener 2 fallos, el factor (1 − p) y el caso de 3 fallos." }],
          feedback: { correct: "Correcto: 0.725 %, unas siete veces menos que el 5 % original.", incorrect: "Aplica 3p²(1 − p) + p³ con p = 0.05 y multiplica por 100." },
          solution: "3 × 0.0025 × 0.95 + 0.000125 = 0.007125 + 0.000125 = 0.00725 → 0.725 %",
          competencies: ["eng-robustez"],
        },
        {
          kind: "callout",
          id: "co-arena",
          tone: "idea",
          title: "Sigue en la Arena Maze",
          body: "En la Arena Maze puedes generar laberintos, subir el error del sensor y comparar una lectura contra votar con 3 o 5. Es el mismo modelo de esta lección.",
        },
      ],
    },
    {
      id: "comprueba",
      label: "Comprueba",
      title: "Comprueba lo aprendido",
      blocks: [
        {
          kind: "multiple-choice",
          id: "q-cuando-pared",
          prompt: "¿En qué laberinto basta un seguidor de pared para llegar a la meta?",
          options: [
            { id: "conexo", label: "Uno donde todas las paredes están conectadas con el borde", explain: "Correcto: al seguir una pared conectada se recorre todo el laberinto sin ciclos." },
            { id: "grande", label: "Uno pequeño", explain: "El tamaño no importa; importa si hay paredes sueltas que rodean la meta." },
            { id: "siempre", label: "En cualquiera", explain: "El laberinto «Isla» muestra que no." },
          ],
          correct: ["conexo"],
          competencies: ["eng-navegacion"],
        },
        {
          kind: "multiple-choice",
          id: "q-recuperacion",
          prompt: "Mientras avanza una celda, el sensor frontal detecta una pared que el mapa decía que no existía. ¿Qué es lo más seguro?",
          options: [
            { id: "parar", label: "Detenerse, volver a medir y decidir de nuevo", explain: "Correcto: es la transición de recuperación de la máquina de estados. Medir varias veces distingue una lectura falsa de una pared real." },
            { id: "seguir", label: "Seguir: el mapa ya dice que está libre", explain: "Si la pared es real, choca. El mapa puede tener un error de una lectura anterior." },
            { id: "media", label: "Dar media vuelta siempre", explain: "Puede abandonar un camino bueno por una lectura falsa." },
          ],
          correct: ["parar"],
          competencies: ["eng-fsm"],
        },
      ],
    },
  ],
};
