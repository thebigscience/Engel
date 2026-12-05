import type { LessonDefinition } from "@/lib/lessons/types";

/**
 * Engineering · Rescue Maze U6 / Rescue Line U5 · Cinemática del robot diferencial.
 *
 * v y ω se deducen de la velocidad de dos puntos de un cuerpo rígido; se practica la
 * cinemática inversa (de v, ω a velocidades de rueda), que es lo que el programa necesita.
 * Números y metas comprobados en tests/unit/lesson-content-design.test.ts con simulators/diff-drive.ts.
 */
const MODEL_NOTE =
  "Modelo (simulators/diff-drive.ts): ruedas que no deslizan, contacto puntual, velocidades constantes durante todo el movimiento y sin inercia (cada rueda alcanza su velocidad al instante). Se integra el arco exacto, no una aproximación paso a paso.";

export const engRobotDiferencial: LessonDefinition = {
  id: "eng-robot-diferencial",
  version: "1.0.0",
  track: "engineering",
  routes: ["maze", "line"],
  unit: { route: "maze", code: "6" },
  alsoIn: [{ route: "line", code: "5" }],
  title: "Robot diferencial: de dos ruedas a una trayectoria",
  subtitle: "Cómo las velocidades de la rueda izquierda y derecha deciden si el robot avanza, curva o gira en su lugar.",
  minutes: 45,
  prerequisites: ["eng-engranajes"],
  competencies: ["eng-cinematica"],
  glossary: ["robot-diferencial", "actuador", "algoritmo"],
  practice: "virtual",
  review: { status: "revision-tecnica", notes: "Valores verificados por pruebas automáticas con el modelo. Pendiente de revisión del coach." },
  references: [{ label: "Cinemática de robots móviles con tracción diferencial (cualquier texto introductorio de robótica móvil)" }],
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
            "La mayoría de los robots de Rescue Line y Rescue Maze son [[robot-diferencial|robots diferenciales]]: dos ruedas motrices independientes y uno o dos apoyos libres. No tienen volante: giran porque una rueda va más rápido que la otra.",
            "Al terminar podrás calcular la velocidad y el giro del robot a partir de sus ruedas, hacer el cálculo inverso que necesita tu programa y diseñar una curva y un giro de 90° en su lugar.",
          ],
        },
      ],
    },
    {
      id: "directa",
      label: "Cinemática",
      title: "De las ruedas al robot",
      blocks: [
        {
          kind: "formula",
          id: "f-directa",
          name: "Cinemática directa del robot diferencial",
          expression: "v = (vR + vL) / 2    ω = (vR − vL) / b",
          rearranged: ["R = v / ω = (b/2) · (vR + vL) / (vR − vL)"],
          variables: [
            { symbol: "vL, vR", meaning: "Velocidad lineal de la rueda izquierda y derecha", unit: "m/s" },
            { symbol: "b", meaning: "Separación entre los puntos de contacto de las dos ruedas", unit: "m" },
            { symbol: "v", meaning: "Velocidad del punto medio del eje", unit: "m/s" },
            { symbol: "ω", meaning: "Velocidad angular del robot (positiva = antihoraria)", unit: "rad/s" },
            { symbol: "R", meaning: "Radio de giro del punto medio", unit: "m" },
          ],
          origin:
            "El robot es un cuerpo rígido que avanza con v y gira con ω. Un punto a distancia b/2 a la derecha del centro suma al avance la velocidad que le da el giro: vR = v + ω·b/2. El de la izquierda la resta: vL = v − ω·b/2. Sumando ambas ecuaciones, vR + vL = 2v. Restándolas, vR − vL = ω·b. Despejando se obtienen v y ω.",
          interpretation: "La velocidad del robot es el promedio de sus ruedas, y el giro depende solo de la diferencia. Con vR = vL va recto (ω = 0, R infinito); con vR = −vL gira en su lugar (v = 0, R = 0).",
          validity: ["Ruedas que no resbalan lateralmente ni patinan.", "Apoyos libres (rueda loca o esfera) que no se oponen al giro.", "b medida entre los puntos de contacto con el suelo."],
        },
        {
          kind: "worked-example",
          id: "w-curva",
          title: "Ruedas a 0.2 y 0.3 m/s",
          problem: "¿Qué trayectoria describe un robot con b = 0.12 m y ruedas a 0.2 m/s (izquierda) y 0.3 m/s (derecha)?",
          unknown: "Velocidad de avance, velocidad angular y radio de giro.",
          assumptions: ["Ruedas sin deslizamiento.", "Velocidades constantes."],
          principle: "v = (vR + vL)/2 ; ω = (vR − vL)/b ; R = v/ω.",
          plan: "Calcular avance y giro, y dividirlos para obtener el radio.",
          meaning: "Para seguir una curva de la pista, el robot necesita esa diferencia de velocidades; el controlador la produce sin conocer el radio.",
          pitfall: "Invertir el signo de ω y concluir que gira a la derecha.",
          variation: { prompt: "Con vL = 0.1 y vR = 0.3 m/s, ¿qué radio resulta?", answer: "v = 0.2 m/s, ω = 1.667 rad/s, R = 0.12 m." },
          context: "Un robot con b = 0.12 m tiene vL = 0.2 m/s y vR = 0.3 m/s.",
          given: ["vL = 0.2 m/s", "vR = 0.3 m/s", "b = 0.12 m"],
          steps: [
            { label: "Avance", work: "v = (0.3 + 0.2) / 2 = 0.25 m/s" },
            { label: "Giro", work: "ω = (0.3 − 0.2) / 0.12 ≈ 0.833 rad/s", why: "Positiva: gira a la izquierda (antihorario)." },
            { label: "Radio", work: "R = 0.25 / 0.833 = 0.30 m" },
          ],
          result: "Describe una circunferencia de 30 cm de radio hacia la izquierda.",
          check: "La rueda exterior (derecha) recorre un radio de 0.36 m y la interior 0.24 m: 0.36/0.24 = 0.3/0.2 = 1.5. Coincide.",
        },
        {
          kind: "multiple-choice",
          id: "q-casos",
          prompt: "¿Qué hace un robot con vL = 0.15 m/s y vR = −0.15 m/s?",
          options: [
            { id: "lugar", label: "Gira en su lugar hacia la derecha", explain: "Correcto: v = 0 y ω = −0.3/b, negativa: sentido horario, hacia la derecha." },
            { id: "recto", label: "Avanza recto a 0.15 m/s", explain: "Para ir recto ambas ruedas deben tener la misma velocidad y el mismo signo." },
            { id: "izquierda", label: "Gira en su lugar hacia la izquierda", explain: "La rueda izquierda avanza y la derecha retrocede: el robot gira a la derecha." },
          ],
          correct: ["lugar"],
          competencies: ["eng-cinematica"],
        },
      ],
    },
    {
      id: "inversa",
      label: "Inversa",
      title: "Del movimiento que quieres a las ruedas",
      blocks: [
        {
          kind: "formula",
          id: "f-inversa",
          name: "Cinemática inversa",
          expression: "vL = v − ω·b/2    vR = v + ω·b/2",
          variables: [
            { symbol: "v", meaning: "Velocidad de avance deseada", unit: "m/s" },
            { symbol: "ω", meaning: "Velocidad de giro deseada", unit: "rad/s" },
            { symbol: "b", meaning: "Separación entre ruedas", unit: "m" },
          ],
          origin: "Son las dos ecuaciones de partida de la deducción anterior, leídas al revés: si conoces el movimiento que quieres, te dicen qué velocidad pedirle a cada rueda.",
          interpretation: "Tu planificador decide «avanza a v y gira a ω»; la cinemática inversa lo traduce en dos números para los motores.",
          validity: ["Las mismas que la cinemática directa.", "Las velocidades resultantes deben caber en lo que los motores pueden dar; si no, hay que reducir v o ω."],
        },
        {
          kind: "numeric",
          id: "n-inversa",
          prompt: "Quieres v = 0.2 m/s y ω = 1 rad/s con b = 0.15 m. ¿A qué velocidad debe ir la rueda derecha, en m/s?",
          unit: "m/s",
          answer: 0.2 + (1 * 0.15) / 2,
          relTolerance: 0.01,
          misconceptions: [{ value: 0.2 + 1 * 0.15, relTolerance: 0.01, message: "Cada rueda está a b/2 del centro, no a b." }],
          feedback: { correct: "Correcto: 0.2 + 1 × 0.075 = 0.275 m/s.", incorrect: "Aplica vR = v + ω·b/2." },
          solution: "vR = 0.2 + 1 × 0.15 / 2 = 0.275 m/s",
          competencies: ["eng-cinematica"],
        },
        {
          kind: "interactive",
          id: "i-arco",
          interactive: "diff-drive-designer",
          config: { wheelBase: 0.12, seconds: 2, target: { x: 0.3, y: 0.3, turnDeg: -90 }, posTol: 0.03, angTolDeg: 5 },
          instructions: "El robot mira hacia arriba. En 2 s debe hacer un cuarto de vuelta hacia la derecha con 30 cm de radio. Ajusta vL y vR y pulsa «Comprobar movimiento».",
          goal: "Terminar a menos de 3 cm de la meta con un giro de −90° ± 5°.",
          modelNote: MODEL_NOTE,
          competencies: ["eng-cinematica"],
          hints: [
            "Un cuarto de vuelta en 2 s: ω = −(π/2) / 2 ≈ −0.785 rad/s (negativa porque es a la derecha).",
            "v = R·|ω| = 0.3 × 0.785 ≈ 0.236 m/s.",
            "vL = v − ω·b/2 ≈ 0.283 y vR = v + ω·b/2 ≈ 0.189: prueba 0.28 y 0.19.",
          ],
        },
      ],
    },
    {
      id: "giro",
      label: "Giro en su lugar",
      title: "Girar 90° sin moverse del cruce",
      blocks: [
        {
          kind: "text",
          id: "t-giro",
          body: [
            "En un laberinto de cuadrícula el robot llega al centro de una celda y necesita girar 90° sin salirse de ella. Con vR = −vL el centro del eje no se mueve y cada rueda recorre un arco de radio b/2.",
          ],
        },
        {
          kind: "interactive",
          id: "i-giro",
          interactive: "diff-drive-designer",
          config: { wheelBase: 0.12, seconds: 1, target: { x: 0, y: 0, turnDeg: 90 }, posTol: 0.01, angTolDeg: 5 },
          instructions: "Haz que el robot gire 90° a la izquierda en 1 s sin moverse más de 1 cm del punto de partida.",
          goal: "Giro de +90° ± 5° y desplazamiento menor que 1 cm.",
          modelNote: MODEL_NOTE,
          competencies: ["eng-cinematica"],
          hints: ["Para no avanzar, v debe ser 0: vR = −vL.", "ω = (π/2) / 1 s ≈ 1.571 rad/s; cada rueda necesita |v| = ω·b/2.", "1.571 × 0.06 ≈ 0.094 m/s: prueba vL = −0.09 y vR = 0.09."],
        },
        {
          kind: "callout",
          id: "co-odometria",
          tone: "limit",
          title: "El modelo es perfecto; el robot, no",
          body: "En la pista las ruedas resbalan un poco, los motores tardan en acelerar y dos motores «iguales» nunca giran igual. Por eso un giro calculado por tiempo acumula error. Los robots reales miden lo que hicieron las ruedas (encoders) o el giro del cuerpo (IMU) y corrigen.",
        },
      ],
    },
    {
      id: "aplicacion",
      label: "Aplicación",
      title: "Cinemática inversa en el programa",
      blocks: [
        {
          kind: "code",
          id: "c-inversa",
          language: "arduino",
          title: "De (v, ω) a rpm de cada rueda",
          purpose: "Convertir el movimiento deseado del robot en la velocidad que debe pedir cada motor, en rpm.",
          source: `const float B = 0.12;         // m, separación entre ruedas
const float D_RUEDA = 0.065;  // m, diámetro de rueda

struct Ruedas { float rpmIzq; float rpmDer; };

Ruedas cinematicaInversa(float v, float w) {
  float vL = v - w * B / 2.0;   // m/s
  float vR = v + w * B / 2.0;
  const float aRpm = 60.0 / (PI * D_RUEDA);
  return { vL * aRpm, vR * aRpm };
}

void setup() {
  Serial.begin(9600);
  Ruedas r = cinematicaInversa(0.25, 0.833);  // arco de 0.3 m
  Serial.print("Izquierda: "); Serial.println(r.rpmIzq);
  Serial.print("Derecha: ");   Serial.println(r.rpmDer);
}

void loop() {}`,
          lines: [
            { line: 1, explain: "Mide b entre los puntos donde las ruedas tocan el suelo, no entre los motores." },
            { line: 4, explain: "Una estructura para devolver los dos resultados juntos." },
            { line: 7, explain: "vL = v − ω·b/2: la fórmula de la cinemática inversa." },
            { line: 9, explain: "Una vuelta de rueda avanza π·D metros; por eso rpm = v · 60 / (π·D)." },
            { line: 15, explain: "Pide el arco del ejemplo resuelto: 0.25 m/s y 0.833 rad/s." },
          ],
          io: "Monitor serial: «Izquierda: 58.76» y «Derecha: 88.14» (rpm).",
          pitfalls: [
            "Mezclar grados y radianes: ω va en rad/s.",
            "Pedir rpm que el motor no alcanza: revisa la velocidad máxima de tu motorreductor y limita v o ω.",
            "Suponer que rpm pedidas = rpm reales: sin un control con encoders, la carga y la batería las cambian.",
          ],
          executionNote: "Este código no se ejecuta en la plataforma: requiere una placa real. La compilación en línea aún no está disponible (depende de un servicio aislado no configurado).",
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
          id: "n-radio",
          prompt: "Con b = 0.14 m, vL = 0.1 m/s y vR = 0.3 m/s, ¿cuál es el radio de giro del centro del eje, en m?",
          unit: "m",
          answer: (0.14 / 2) * ((0.3 + 0.1) / (0.3 - 0.1)),
          relTolerance: 0.01,
          misconceptions: [{ value: 0.14 * ((0.3 + 0.1) / (0.3 - 0.1)), relTolerance: 0.01, message: "Revisa el factor b/2 de la fórmula del radio." }],
          feedback: { correct: "Correcto: v = 0.2 m/s, ω ≈ 1.43 rad/s y R = 0.14 m.", incorrect: "Calcula v y ω, y luego R = v / ω." },
          solution: "v = 0.2 m/s; ω = 0.2 / 0.14 ≈ 1.4286 rad/s; R = 0.2 / 1.4286 = 0.14 m",
          competencies: ["eng-cinematica"],
        },
        {
          kind: "numeric",
          id: "n-giro",
          prompt: "Para girar 90° en su lugar en 1 s con b = 0.12 m, ¿qué velocidad (en valor absoluto, m/s) necesita cada rueda?",
          unit: "m/s",
          answer: (Math.PI / 2) * 0.06,
          relTolerance: 0.02,
          misconceptions: [{ value: (Math.PI / 2) * 0.12, relTolerance: 0.02, message: "Cada rueda gira a b/2 del centro, no a b." }],
          feedback: { correct: "Correcto: 1.571 rad/s × 0.06 m ≈ 0.094 m/s.", incorrect: "ω = (π/2)/1 s; |v_rueda| = ω·b/2." },
          solution: "ω = π/2 ≈ 1.571 rad/s; |vR| = |vL| = 1.571 × 0.06 ≈ 0.0942 m/s",
          competencies: ["eng-cinematica"],
        },
      ],
    },
  ],
};
