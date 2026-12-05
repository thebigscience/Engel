import type { LessonDefinition } from "@/lib/lessons/types";

/**
 * Engineering · Rescue Line U7 · Seguimiento de línea: del control binario al PD.
 *
 * El error se deduce como centroide de las lecturas; el controlador P y el PD se prueban en
 * el mismo modelo de la Arena Line (simulators/line-follower.ts), con discretización a
 * 100 Hz y saturación de motores. Números y metas comprobados en
 * tests/unit/lesson-content-arena.test.ts.
 */
const MODEL_NOTE =
  "Modelo de la Arena Line (simulators/line-follower.ts): 5 sensores a 1.2 cm entre sí y 7 cm delante del eje, ruido gaussiano de 0.03 con semilla fija, control a 100 Hz, motores con constante de tiempo de 0.12 s, velocidad máxima de 1 m/s por rueda y límite de adherencia. Suelo plano y sin luz ambiental. Es un escenario de aprendizaje, no una pista oficial.";

export const engControlLinea: LessonDefinition = {
  id: "eng-control-linea",
  version: "1.0.0",
  track: "engineering",
  routes: ["line"],
  unit: { route: "line", code: "7" },
  title: "Seguir la línea: del todo o nada al control PD",
  subtitle: "Cómo convertir cinco lecturas en un error, y el error en velocidades de rueda que no zigzaguean.",
  minutes: 50,
  prerequisites: ["eng-robot-diferencial", "eng-pwm"],
  competencies: ["eng-control", "eng-discretizacion"],
  glossary: ["controlador", "ganancia", "saturacion", "robot-diferencial"],
  practice: "virtual",
  review: { status: "revision-tecnica", notes: "Valores y metas verificados por pruebas automáticas con el modelo de la Arena Line. Pendiente de revisión del coach." },
  references: [{ label: "Control PID discreto (cualquier texto introductorio de control automático)" }],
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
            "Un seguidor de línea repite cien veces por segundo el mismo ciclo: leer los sensores, calcular qué tan lejos está la línea del centro y corregir la velocidad de cada rueda. La regla que hace la corrección es el [[controlador|controlador]].",
            "Al terminar podrás calcular el error a partir de las lecturas, explicar qué hace cada término de un controlador PD, programarlo con un periodo fijo y ajustar sus ganancias en una pista simulada.",
          ],
        },
      ],
    },
    {
      id: "error",
      label: "Error",
      title: "De cinco lecturas a un solo número",
      blocks: [
        {
          kind: "formula",
          id: "f-error",
          name: "Posición de la línea (promedio ponderado)",
          expression: "e = Σ dᵢ·yᵢ / Σ dᵢ",
          variables: [
            { symbol: "dᵢ", meaning: "Lectura normalizada del sensor i: 0 = blanco, 1 = negro", unit: "adimensional" },
            { symbol: "yᵢ", meaning: "Posición lateral del sensor i respecto al centro de la barra (+ = izquierda)", unit: "cm" },
            { symbol: "e", meaning: "Posición estimada de la línea: el error que el controlador debe llevar a cero", unit: "cm" },
          ],
          origin:
            "Es el centroide de las lecturas: cada sensor «vota» por su posición con un peso igual a cuánta cinta ve. Si solo el sensor central ve negro, e = 0. Si dos sensores vecinos ven lo mismo, la línea está justo entre ellos. Dividir entre Σdᵢ hace que el resultado no dependa de qué tan oscura es la cinta.",
          interpretation: "e > 0: la línea quedó a la izquierda del centro y hay que girar a la izquierda. El signo dice hacia dónde corregir y la magnitud, cuánto.",
          validity: [
            "Lecturas normalizadas con una calibración de blanco y negro por sensor.",
            "Solo vale si algún sensor ve la línea: con Σdᵢ casi 0 el cociente no tiene sentido y el robot debe recordar de qué lado la perdió.",
            "Solo mide dentro del ancho de la barra: con 5 sensores a 1.2 cm, entre −2.4 y +2.4 cm.",
          ],
        },
        {
          kind: "numeric",
          id: "n-error",
          prompt:
            "Cinco sensores en y = +2.4, +1.2, 0, −1.2 y −2.4 cm leen d = 0, 0.6, 0.8, 0 y 0. ¿Cuál es el error e, en cm?",
          unit: "cm",
          answer: (0.6 * 1.2) / (0.6 + 0.8),
          relTolerance: 0.01,
          misconceptions: [{ value: 0.6 * 1.2, relTolerance: 0.01, message: "Falta dividir entre la suma de las lecturas (Σdᵢ = 1.4)." }],
          feedback: { correct: "Correcto: la línea está medio centímetro a la izquierda del centro.", incorrect: "Multiplica cada lectura por su posición, suma, y divide entre la suma de las lecturas." },
          solution: "Σdᵢ·yᵢ = 0.6 × 1.2 + 0.8 × 0 = 0.72; Σdᵢ = 1.4; e = 0.72 / 1.4 ≈ 0.514 cm",
          competencies: ["eng-control"],
        },
      ],
    },
    {
      id: "binario",
      label: "Binario y P",
      title: "Todo o nada, y luego proporcional",
      blocks: [
        {
          kind: "text",
          id: "t-binario",
          body: [
            "El controlador más simple es binario: si la línea está a la izquierda, gira a la izquierda con una corrección fija; si está a la derecha, a la derecha. Corrige igual de fuerte con un error de 0.3 cm que con uno de 2 cm.",
            "El controlador proporcional corrige en proporción al error: u = Kp·e. La [[ganancia|ganancia]] Kp dice cuántos m/s de diferencia entre ruedas se piden por cada centímetro de error.",
          ],
        },
        {
          kind: "formula",
          id: "f-p",
          name: "Controlador proporcional sobre un robot diferencial",
          expression: "u = Kp·e    vL = v₀ − u    vR = v₀ + u",
          variables: [
            { symbol: "e", meaning: "Error (posición de la línea)", unit: "cm" },
            { symbol: "Kp", meaning: "Ganancia proporcional", unit: "(m/s)/cm" },
            { symbol: "u", meaning: "Corrección: cuánto se acelera una rueda y se frena la otra", unit: "m/s" },
            { symbol: "v₀", meaning: "Velocidad base de ambas ruedas", unit: "m/s" },
            { symbol: "vL, vR", meaning: "Velocidad pedida a la rueda izquierda y derecha", unit: "m/s" },
          ],
          origin:
            "Por la cinemática del robot diferencial, ω = (vR − vL)/b = 2u/b: la corrección u fija la velocidad de giro, mientras que la velocidad de avance v = (vR + vL)/2 = v₀ no cambia. Hacer u proporcional al error da un giro más fuerte cuanto más lejos está la línea.",
          interpretation: "Con e > 0 (línea a la izquierda), u > 0: la rueda derecha acelera, la izquierda frena y el robot gira a la izquierda, hacia la línea.",
          validity: ["Mientras ninguna rueda llegue a su velocidad máxima; si llega, la corrección se recorta (saturación).", "Kp demasiado alto hace oscilar al robot: el sensor está delante del eje y los motores tardan en responder."],
        },
        {
          kind: "numeric",
          id: "n-ruedas",
          prompt: "Con v₀ = 0.5 m/s, Kp = 0.2 (m/s)/cm y e = 1.5 cm, ¿qué velocidad se pide a la rueda derecha, en m/s?",
          unit: "m/s",
          answer: 0.5 + 0.2 * 1.5,
          relTolerance: 0.01,
          misconceptions: [{ value: 0.5 - 0.2 * 1.5, relTolerance: 0.01, message: "Esa es la rueda izquierda: con la línea a la izquierda, la derecha acelera." }],
          feedback: { correct: "Correcto: u = 0.3 m/s, así que vR = 0.8 m/s y vL = 0.2 m/s.", incorrect: "Calcula u = Kp·e y súmalo a la velocidad base." },
          solution: "u = 0.2 × 1.5 = 0.3 m/s; vR = 0.5 + 0.3 = 0.8 m/s",
          competencies: ["eng-control"],
        },
        {
          kind: "prediction",
          id: "p-binario",
          prompt: "En la curva en S, a 0.9 m/s, con el controlador binario y una corrección fija de 0.3 m/s, ¿qué crees que pasa?",
          options: [
            { id: "sale", label: "Se sale de la pista" },
            { id: "zigzag", label: "Completa la pista zigzagueando" },
            { id: "suave", label: "Completa la pista suavemente" },
          ],
          expected: "sale",
          reveal: "Compruébalo abajo. A 0.9 m/s, 0.3 m/s de corrección no dan el giro que pide la curva, y el controlador no sabe pedir más aunque el error crezca.",
        },
        {
          kind: "interactive",
          id: "i-p",
          interactive: "line-tuner",
          config: { track: "curva-s", baseSpeed: 0.9, kinds: ["binario", "P"], reference: { kind: "P", kp: 0.3, kd: 0 } },
          instructions: "Prueba primero el controlador binario. Luego cambia a proporcional y busca un Kp con el que el robot complete la curva en S a 0.9 m/s.",
          goal: "Completar la curva en S a 0.9 m/s.",
          modelNote: MODEL_NOTE,
          competencies: ["eng-control"],
          hints: [
            "Con Kp = 0.1, un error de 2.4 cm (el borde de la barra) pide solo 0.24 m/s de corrección: menos que el binario.",
            "Sube Kp de 0.1 en 0.1 y mira la gráfica del error.",
            "Con Kp entre 0.2 y 0.3 ya completa la pista, aunque con desviación.",
          ],
        },
      ],
    },
    {
      id: "derivada",
      label: "Derivada",
      title: "Anticipar: el término derivativo",
      blocks: [
        {
          kind: "text",
          id: "t-derivada",
          body: [
            "Con solo P, el robot oscila: cuando llega al centro todavía va girando, y se pasa al otro lado. El término derivativo mira qué tan rápido cambia el error. Si el error se achica rápido, frena la corrección antes de llegar; si crece rápido, corrige más fuerte desde ya.",
          ],
        },
        {
          kind: "formula",
          id: "f-pd",
          name: "Controlador PD discreto",
          expression: "u = Kp·eₖ + Kd·(eₖ − eₖ₋₁) / Δt",
          rearranged: ["vL = sat(v₀ − u)    vR = sat(v₀ + u),   sat(x) = mín(máx(x, −vmáx), vmáx)"],
          variables: [
            { symbol: "eₖ, eₖ₋₁", meaning: "Error en la muestra actual y en la anterior", unit: "cm" },
            { symbol: "Δt", meaning: "Periodo de control (10 ms a 100 Hz)", unit: "s" },
            { symbol: "Kd", meaning: "Ganancia derivativa", unit: "(m/s)/(cm/s)" },
            { symbol: "vmáx", meaning: "Velocidad máxima que puede dar cada rueda", unit: "m/s" },
          ],
          origin:
            "El PD continuo es u = Kp·e + Kd·de/dt. El microcontrolador solo conoce el error en instantes separados Δt, así que aproxima la derivada con la pendiente entre las dos últimas muestras: de/dt ≈ (eₖ − eₖ₋₁)/Δt. Por eso el periodo debe ser fijo: si Δt cambia y el programa no lo sabe, la derivada sale mal. La función sat() recorta la orden a lo que el motor puede dar.",
          interpretation: "Kp responde a dónde está la línea y Kd a hacia dónde se mueve. Juntos, el robot llega al centro sin pasarse.",
          validity: [
            "Δt constante y conocido.",
            "La derivada amplifica el ruido: un salto de 0.1 cm en una muestra se convierte en 10 cm/s. Con sensores ruidosos, Kd grande empeora el control.",
            "Si una rueda satura, la corrección real es menor que u y el robot gira menos de lo calculado.",
          ],
        },
        {
          kind: "worked-example",
          id: "w-pd",
          title: "Una muestra del controlador PD con saturación",
          problem: "Con los datos de esta muestra, ¿qué velocidades ordena el controlador PD a cada rueda y cuánto giro se pierde por la saturación?",
          unknown: "Términos P y D, corrección u y velocidades de rueda saturadas.",
          assumptions: ["Derivada por diferencia hacia atrás con Δt fijo.", "Saturación simétrica a 1 m/s por rueda.", "Signo: con error positivo la rueda derecha acelera y la izquierda frena, así que el robot gira a la izquierda."],
          principle: "u = Kp·eₖ + Kd·(eₖ − eₖ₋₁)/Δt; cada rueda recibe v₀ ∓ u y se recorta al máximo físico.",
          plan: "Calcular P, calcular la derivada y D, sumar, repartir entre ruedas y aplicar la saturación.",
          meaning: "Cuando una rueda satura, el giro real es menor que el pedido: en curvas cerradas conviene bajar v₀ para dejar margen de corrección.",
          pitfall: "Olvidar la saturación al razonar sobre la respuesta: el controlador pide un giro que el robot no puede dar.",
          variation: { prompt: "Con v₀ = 0.6 m/s y la misma corrección, ¿satura alguna rueda?", answer: "vL = 0.6 − 0.78 = −0.18 m/s y vR = 0.6 + 0.78 = 1.38 → 1.0 m/s: la derecha sigue saturando, pero la diferencia real sube a 1.18 m/s." },
          context: "El robot va a v₀ = 0.9 m/s con Kp = 0.3 y Kd = 0.015. En la muestra anterior el error era 0.8 cm; ahora es 1.1 cm. El control corre a 100 Hz y cada rueda llega como máximo a 1 m/s.",
          given: ["eₖ = 1.1 cm, eₖ₋₁ = 0.8 cm", "Δt = 0.01 s", "Kp = 0.3, Kd = 0.015", "v₀ = 0.9 m/s, vmáx = 1 m/s"],
          steps: [
            { label: "Término P", work: "Kp·eₖ = 0.3 × 1.1 = 0.33 m/s" },
            { label: "Derivada", work: "(1.1 − 0.8) / 0.01 = 30 cm/s", why: "El error crece rápido: la curva empieza." },
            { label: "Término D", work: "Kd × 30 = 0.015 × 30 = 0.45 m/s" },
            { label: "Corrección", work: "u = 0.33 + 0.45 = 0.78 m/s" },
            { label: "Ruedas", work: "vL = 0.9 − 0.78 = 0.12 m/s; vR = 0.9 + 0.78 = 1.68 → sat = 1.0 m/s", why: "La rueda derecha no puede dar 1.68 m/s." },
          ],
          result: "Se ordenan 0.12 y 1.0 m/s. La diferencia real es 0.88 m/s, no 1.56 m/s: la saturación recorta el giro casi a la mitad.",
          check: "Sin el término D la corrección sería solo 0.33 m/s: el robot reaccionaría tarde a la curva.",
        },
        {
          kind: "numeric",
          id: "n-derivada",
          prompt: "Con Kd = 0.02 y control a 100 Hz, el error pasa de 0.5 cm a 0.3 cm entre dos muestras. ¿Cuánto vale el término D, en m/s?",
          unit: "m/s",
          answer: (0.02 * (0.3 - 0.5)) / 0.01,
          relTolerance: 0.01,
          misconceptions: [
            { value: 0.02 * (0.3 - 0.5), relTolerance: 0.01, message: "Falta dividir entre Δt = 0.01 s para obtener la derivada." },
            { value: (0.02 * (0.5 - 0.3)) / 0.01, relTolerance: 0.01, message: "Revisa el signo: el error disminuye, así que la derivada es negativa." },
          ],
          feedback: { correct: "Correcto: −0.4 m/s. El error se achica y el término D frena la corrección para no pasarse.", incorrect: "Calcula (eₖ − eₖ₋₁)/Δt y multiplícalo por Kd." },
          solution: "(0.3 − 0.5) / 0.01 = −20 cm/s; Kd × (−20) = −0.4 m/s",
          competencies: ["eng-discretizacion"],
        },
        {
          kind: "interactive",
          id: "i-pd",
          interactive: "line-tuner",
          config: { track: "curvas-cerradas", baseSpeed: 0.9, kinds: ["P", "PD"], maxMeanDevCm: 0.3, reference: { kind: "PD", kp: 0.3, kd: 0.015 } },
          instructions: "En la pista de curvas cerradas, a 0.9 m/s, consigue una desviación media menor de 0.3 cm. Prueba primero solo con P y después con PD.",
          goal: "Completar «Curvas cerradas» a 0.9 m/s con desviación media menor de 0.3 cm.",
          modelNote: MODEL_NOTE,
          competencies: ["eng-control"],
          hints: [
            "Con solo P, ningún Kp del deslizador baja de 0.3 cm: con Kp alto, el robot oscila.",
            "Cambia a PD con Kp = 0.3 y sube Kd poco a poco.",
            "Kd entre 0.015 y 0.03 cumple la meta.",
          ],
        },
        {
          kind: "multiple-choice",
          id: "q-ruido",
          prompt: "Con sensores muy ruidosos, subir Kd de 0.015 a 0.03 empeora el seguimiento. ¿Por qué?",
          options: [
            { id: "ruido", label: "La derivada divide el ruido de cada muestra entre Δt y lo amplifica", explain: "Correcto: un salto de ruido de 0.1 cm en 10 ms parece una velocidad de 10 cm/s, y Kd lo convierte en corrección." },
            { id: "lento", label: "Kd hace que el robot reaccione más lento a la curva", explain: "Al revés: el término D reacciona al cambio, así que anticipa. El problema es lo que hace con el ruido." },
            { id: "satura", label: "Kd mayor siempre satura los motores", explain: "Puede saturar, pero la razón principal es que la derivada amplifica el ruido de las lecturas." },
          ],
          correct: ["ruido"],
          competencies: ["eng-control"],
        },
      ],
    },
    {
      id: "programa",
      label: "Programa",
      title: "El PD en el microcontrolador",
      blocks: [
        {
          kind: "code",
          id: "c-pd",
          language: "arduino",
          title: "Seguidor de línea PD a 100 Hz",
          purpose: "Leer cinco sensores, calcular el error como promedio ponderado y aplicar un PD con periodo fijo y saturación.",
          source: `const int PINES[5] = {A0, A1, A2, A3, A4};          // izquierda a derecha
const float POS[5] = {2.4, 1.2, 0.0, -1.2, -2.4};   // cm, + = izquierda
int blanco[5] = {80, 80, 80, 80, 80};     // reemplaza con tu calibración
int negro[5] = {900, 900, 900, 900, 900};
const float KP = 0.3, KD = 0.015;
const float BASE = 0.5, VMAX = 1.0;                 // m/s
const unsigned long PERIODO_US = 10000;             // 10 ms = 100 Hz
unsigned long ultimo = 0;
float errorPrevio = 0, ultimoVisto = 0;

void motores(float vL, float vR);  // con tu driver (lección de PWM)

float leerError() {
  float suma = 0, pesado = 0;
  for (int i = 0; i < 5; i++) {
    float d = (analogRead(PINES[i]) - blanco[i]) / float(negro[i] - blanco[i]);
    d = constrain(d, 0.0, 1.0);
    suma += d;
    pesado += d * POS[i];
  }
  if (suma < 0.25) return ultimoVisto >= 0 ? POS[0] : POS[4];
  ultimoVisto = pesado / suma;
  return ultimoVisto;
}

void loop() {
  if (micros() - ultimo < PERIODO_US) return;
  ultimo += PERIODO_US;
  const float dt = PERIODO_US / 1e6;
  float e = leerError();
  float u = KP * e + KD * (e - errorPrevio) / dt;
  errorPrevio = e;
  motores(constrain(BASE - u, -VMAX, VMAX), constrain(BASE + u, -VMAX, VMAX));
}`,
          lines: [
            { line: 2, explain: "Posición de cada sensor: son las yᵢ de la fórmula del error." },
            { line: 3, explain: "Lectura en blanco y en negro de cada sensor, medidas antes de correr. Cada sensor es distinto." },
            { line: 7, explain: "El periodo de control: Δt de la derivada. Debe ser fijo." },
            { line: 16, explain: "Normaliza: 0 en blanco, 1 en negro. Así todos los sensores pesan igual." },
            { line: 21, explain: "Línea perdida: se devuelve el extremo del lado donde se vio por última vez, para que el robot gire hacia ella." },
            { line: 27, explain: "Si todavía no pasan 10 ms, no hace nada: el loop vuelve a intentarlo enseguida." },
            { line: 28, explain: "Avanza el reloj exactamente un periodo; con ultimo = micros() el retraso de cada ciclo se acumularía." },
            { line: 31, explain: "u = Kp·e + Kd·(eₖ − eₖ₋₁)/Δt: el PD discreto." },
            { line: 33, explain: "Saturación: ninguna rueda recibe más de lo que puede dar." },
          ],
          io: "Entrada: cinco lecturas analógicas. Salida: dos velocidades en m/s para la función motores(), que las convierte en PWM.",
          pitfalls: [
            "Usar delay() para el periodo: el tiempo de leer y calcular se suma y Δt deja de ser 10 ms.",
            "Invertir el signo de POS o de u: el robot gira alejándose de la línea. Prueba primero con el robot en la mano.",
            "Olvidar la calibración: con luz distinta, «blanco» y «negro» cambian.",
          ],
          executionNote: "Este código no se ejecuta en la plataforma: requiere una placa real y una función motores() para tu driver. La compilación en línea aún no está disponible (depende de un servicio aislado no configurado).",
        },
        {
          kind: "callout",
          id: "co-prueba",
          tone: "safety",
          title: "Primeras pruebas con el robot real",
          body: "Prueba con una velocidad base baja (0.2–0.3 m/s) y ten a mano el interruptor de la batería. Un signo invertido hace que el robot salga disparado fuera de la pista. Con baterías LiPo, sigue las indicaciones de carga y almacenamiento de la lección de PWM y trabaja con un adulto responsable.",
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
          id: "q-saturacion",
          prompt: "A 0.9 m/s el controlador pide u = 0.5 m/s, pero cada rueda llega como máximo a 1 m/s. ¿Qué pasa?",
          options: [
            { id: "menos", label: "El robot gira menos de lo que pidió el controlador", explain: "Correcto: vR se recorta de 1.4 a 1.0 m/s. La diferencia entre ruedas baja de 1.0 a 0.6 m/s." },
            { id: "igual", label: "Nada: el controlador compensa solo", explain: "El controlador no sabe que la rueda se recortó. Por eso conviene dejar margen entre la velocidad base y la máxima." },
            { id: "mas", label: "El robot gira más de lo pedido", explain: "La saturación solo puede quitar corrección, nunca añadirla." },
          ],
          correct: ["menos"],
          competencies: ["eng-discretizacion"],
        },
        {
          kind: "multiple-choice",
          id: "q-periodo",
          prompt: "Tu loop tarda a veces 8 ms y a veces 14 ms, pero el programa supone Δt = 10 ms. ¿Qué término sale peor?",
          options: [
            { id: "d", label: "El derivativo", explain: "Correcto: la derivada divide el cambio del error entre Δt; si el Δt real no es el que supones, el término D sale mal." },
            { id: "p", label: "El proporcional", explain: "Kp·e no depende del tiempo: solo del error actual." },
            { id: "ninguno", label: "Ninguno", explain: "La derivada sí depende de Δt." },
          ],
          correct: ["d"],
          competencies: ["eng-discretizacion"],
        },
      ],
    },
  ],
};
