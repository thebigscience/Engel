import type { LessonDefinition } from "@/lib/lessons/types";

/**
 * Engineering · Rescue Line U3 / Rescue Maze U1 · PWM.
 *
 * El valor medio D·VH se deduce de la integral sobre un periodo; se explica por qué un motor
 * responde al valor medio (constante de tiempo ≫ periodo) y por qué un LED no se «atenúa».
 * Los números se comprueban en tests/unit/lesson-content-design.test.ts con simulators/pwm.ts.
 */
const MODEL_NOTE =
  "Modelo ideal (simulators/pwm.ts): transiciones instantáneas entre 0 V y VH, sin caída de voltaje en el driver y valor medio D·VH. Un driver real (TB6612FNG, L298N) pierde parte del voltaje, y el L298N bastante más que el TB6612FNG.";

export const engPwm: LessonDefinition = {
  id: "eng-pwm",
  version: "1.0.0",
  track: "engineering",
  routes: ["line", "maze"],
  unit: { route: "line", code: "3" },
  alsoIn: [{ route: "maze", code: "1" }],
  title: "PWM: controlar la energía con pulsos",
  subtitle: "Por qué una salida que solo sabe prender y apagar puede regular la velocidad de un motor.",
  minutes: 40,
  prerequisites: ["eng-ley-de-ohm"],
  competencies: ["eng-pwm"],
  glossary: ["pwm", "ciclo-de-trabajo", "voltaje", "actuador", "datasheet"],
  practice: "virtual",
  review: { status: "revision-tecnica", notes: "Valores verificados por pruebas automáticas con el modelo. Pendiente de revisión del coach." },
  references: [
    {
      label: "Arduino, referencia de analogWrite() (revisión 05/09/2025): valor de 0 a 255 y nota sobre los pines 5 y 6, que comparten temporizador con millis()",
      url: "https://docs.arduino.cc/language-reference/en/functions/analog-io/analogWrite/",
    },
    {
      label: "Arduino, pinout completo del UNO R3 (A000066, actualizado el 12/11/2026): pines con PWM marcados con ~",
      url: "https://docs.arduino.cc/resources/pinouts/A000066-full-pinout.pdf",
    },
    {
      label: "Arduino, guía «Basics of PWM» (revisión 12/15/2022): frecuencia de unos 500 Hz",
      url: "https://docs.arduino.cc/learn/microcontrollers/analog-output/",
    },
    {
      label: "Núcleo ArduinoCore-avr, cores/arduino/wiring.c, función init(): temporizador 0 en PWM rápido y temporizadores 1 y 2 en fase correcta, todos con divisor 64",
      url: "https://github.com/arduino/ArduinoCore-avr/blob/master/cores/arduino/wiring.c",
    },
    { label: "Microchip, ATmega328P Datasheet: «Absolute Maximum Ratings» (corriente máxima por pin de E/S)" },
    { label: "Toshiba, TB6612FNG Datasheet: tabla de control (IN1, IN2, PWM, STBY)" },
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
            "Un pin digital solo entrega dos niveles: 0 V o el voltaje de la placa. Aun así, tu robot necesita avanzar despacio en una curva y rápido en una recta. La solución es [[pwm|PWM]]: prender y apagar la salida miles de veces por segundo.",
            "Al terminar podrás calcular el voltaje medio de una señal PWM, elegir el valor de analogWrite para una velocidad dada y explicar cuándo ese promedio representa lo que siente un motor.",
          ],
        },
      ],
    },
    {
      id: "senal",
      label: "La señal",
      title: "Periodo, ciclo de trabajo y valor medio",
      blocks: [
        {
          kind: "concept",
          id: "k-duty",
          term: "Ciclo de trabajo",
          definition: "Fracción D del periodo en que la señal está en alto: D = t_alto / T. Va de 0 (siempre apagada) a 1 (siempre prendida).",
          why: "La frecuencia se mantiene fija; lo único que cambia es cuánto dura cada pulso. Así una salida de dos niveles transmite una cantidad continua.",
          how: "Con un osciloscopio se mide t_alto y T. En Arduino Uno, analogWrite(pin, valor) fija D = valor / 255.",
          where: "Velocidad de motores a través de un driver, brillo aparente de LEDs, posición de servos (que usan un pulso de ancho codificado, no el valor medio).",
          example: "En el pin 9 de un UNO, a unos 490 Hz, T ≈ 2.04 ms. Con D = 0.25, la señal está en alto 0.51 ms y en bajo 1.53 ms en cada periodo.",
          limitation: "Un servo de modelismo NO interpreta el ciclo de trabajo como voltaje medio: lee el ancho del pulso (típicamente entre 1 y 2 ms) en un periodo de unos 20 ms.",
          connects: "Es la misma idea que el valor medio de cualquier señal periódica.",
        },
        {
          kind: "formula",
          id: "f-medio",
          name: "Valor medio de una señal PWM",
          expression: "V̄ = D · VH",
          rearranged: ["D = V̄ / VH", "valor = round(D · 255)   (analogWrite de 8 bits)"],
          variables: [
            { symbol: "V̄", meaning: "Voltaje medio en un periodo", unit: "V" },
            { symbol: "D", meaning: "Ciclo de trabajo, de 0 a 1", unit: "—" },
            { symbol: "VH", meaning: "Voltaje en alto (el de la fuente que conmuta el driver)", unit: "V" },
            { symbol: "T", meaning: "Periodo, T = 1 / f", unit: "s" },
          ],
          origin:
            "El valor medio de una señal periódica es su área en un periodo dividida entre T: V̄ = (1/T)·∫₀ᵀ v(t) dt. En PWM la señal vale VH durante D·T y 0 el resto, así que el área es VH·D·T. Dividiendo entre T queda V̄ = D·VH: la frecuencia se cancela.",
          interpretation: "Para una carga lenta, PWM al 50 % equivale a la mitad del voltaje. Lo que cambia la frecuencia no es el promedio sino qué tan suave lo percibe la carga.",
          validity: [
            "La carga responde mucho más lento que el periodo: constante de tiempo eléctrica L/R y la inercia del motor ≫ T.",
            "Transiciones de nivel mucho más rápidas que T.",
            "El driver entrega VH sin caída apreciable (en la realidad cada driver pierde algo).",
          ],
        },
        {
          kind: "worked-example",
          id: "w-medio",
          title: "analogWrite(9, 191) con 5 V",
          problem: "¿Qué voltaje promedio recibe el motor cuando el Arduino escribe analogWrite(9, 191) y el driver conmuta 5 V?",
          unknown: "Ciclo de trabajo D y voltaje medio.",
          assumptions: ["Driver ideal sin caída interna.", "PWM de 8 bits."],
          principle: "V̄ = D·VH con D = valor/255.",
          plan: "Pasar el valor a ciclo de trabajo y multiplicar por el voltaje conmutado.",
          meaning: "El motor responde al promedio porque su inercia y su inductancia no siguen la conmutación rápida.",
          pitfall: "Dividir entre 256 en lugar de 255: con 255 el ciclo debe ser exactamente 1.",
          variation: { prompt: "¿Qué valor da 2.5 V promedio?", answer: "D = 0.5 → valor ≈ 128 (127.5 redondeado)." },
          context: "Un Arduino Uno escribe 191 en el pin 9, que controla un driver alimentado con 5 V.",
          given: ["valor = 191", "resolución: 8 bits (0–255)", "VH = 5 V"],
          steps: [
            { label: "Ciclo de trabajo", work: "D = 191 / 255 ≈ 0.749", why: "255 es el valor máximo: D = 1." },
            { label: "Valor medio", work: "V̄ = 0.749 × 5 V ≈ 3.75 V" },
          ],
          result: "El motor «ve» unos 3.75 V de promedio.",
          check: "191 está cerca de 3/4 de 255, y 3/4 de 5 V son 3.75 V. Coincide.",
        },
      ],
    },
    {
      id: "inercia",
      label: "Por qué funciona",
      title: "Lo que siente un motor y lo que ve tu ojo",
      blocks: [
        {
          kind: "prediction",
          id: "p-frecuencia",
          prompt: "Mantienes D = 50 % y subes la frecuencia de 490 Hz a 980 Hz. ¿Qué pasa con el voltaje medio?",
          options: [
            { id: "igual", label: "Se queda igual" },
            { id: "doble", label: "Se duplica" },
            { id: "mitad", label: "Baja a la mitad" },
          ],
          expected: "igual",
          reveal: "En la deducción la frecuencia se cancela: V̄ = D·VH no depende de f.",
        },
        {
          kind: "text",
          id: "t-inercia",
          body: [
            "Un motor de CD tiene inductancia L y resistencia R en su bobinado. Su corriente no puede cambiar de golpe: sube y baja con una constante de tiempo L/R. Además, el rotor tiene inercia. Si el periodo PWM es mucho más corto que esas constantes, la corriente y la velocidad apenas oscilan alrededor del valor que daría V̄.",
            "Un LED es distinto: responde en nanosegundos, así que se prende y apaga de verdad en cada pulso. Lo vemos más tenue porque el ojo promedia los destellos rápidos. La energía también se reparte así: en el LED, la potencia media es D veces la potencia con D = 1.",
          ],
        },
        {
          kind: "callout",
          id: "co-pines",
          tone: "fact",
          title: "PWM en un Arduino Uno",
          body: "analogWrite genera PWM en D3, D5, D6, D9, D10 y D11: los marcados con ~ en el pinout oficial. La frecuencia sale de cómo el núcleo de Arduino configura los temporizadores al arrancar (wiring.c). D5 y D6 comparten el temporizador 0 con millis(), en modo PWM rápido: divisor 64 y 256 cuentas por periodo, así que f = 16 MHz / (64 · 256) ≈ 977 Hz. D3, D9, D10 y D11 usan los temporizadores 1 y 2 en modo de fase correcta: el contador sube y luego baja, el periodo casi se duplica y f ≈ 490 Hz (la guía oficial de PWM lo redondea a «unos 500 Hz»). En ESP32 el PWM lo genera el periférico LEDC y la función depende de la versión del núcleo Arduino-ESP32: revisa su documentación.",
        },
      ],
    },
    {
      id: "diseno",
      label: "Diseño",
      title: "Proteger un motor de 6 V con una batería de 7.4 V",
      blocks: [
        {
          kind: "text",
          id: "t-problema",
          body: [
            "Tu robot usa una batería LiPo de 2 celdas (7.4 V nominales) y motores cuyo voltaje nominal es 6 V. Con PWM puedes limitar el voltaje medio para no exceder el nominal, aunque el programa pida «velocidad máxima».",
          ],
        },
        {
          kind: "interactive",
          id: "i-limite",
          interactive: "pwm-designer",
          config: { vHigh: 7.4, target: 6, tolerance: 0.02, bits: 8, frequencyHz: 490 },
          instructions: "Mueve el valor de analogWrite hasta que el voltaje medio quede en 6 V y pulsa «Comprobar valor».",
          goal: "Voltaje medio entre 5.88 V y 6.12 V (±2 %).",
          modelNote: MODEL_NOTE,
          competencies: ["eng-pwm"],
          hints: [
            "Necesitas D = 6 / 7.4.",
            "D ≈ 0.81. Multiplica por 255.",
            "Cualquier valor entre 203 y 210 cumple: 207 es el más cercano.",
          ],
        },
        {
          kind: "numeric",
          id: "n-valor",
          prompt: "Con una batería de 12 V y un motor de 6 V nominales, ¿qué valor de analogWrite (8 bits) da un voltaje medio de 6 V?",
          unit: "",
          answer: (6 / 12) * 255,
          relTolerance: 0.01,
          misconceptions: [
            { value: 50, relTolerance: 0.01, message: "50 es el porcentaje. analogWrite no recibe porcentajes: recibe un número de 0 a 255." },
            { value: 6, relTolerance: 0.01, message: "analogWrite no recibe volts: recibe un número proporcional al ciclo de trabajo." },
          ],
          feedback: { correct: "Correcto: D = 0.5 y 0.5 × 255 ≈ 127.", incorrect: "Calcula D = 6 / 12 y multiplícalo por 255." },
          solution: "D = 6 V / 12 V = 0.5; valor = 0.5 × 255 = 127.5 → 127 o 128",
          competencies: ["eng-pwm"],
        },
      ],
    },
    {
      id: "aplicacion",
      label: "Aplicación",
      title: "Velocidad de un motor con un driver TB6612FNG",
      blocks: [
        {
          kind: "callout",
          id: "co-pin",
          tone: "safety",
          title: "Nunca conectes un motor directo a un pin",
          body: "Un pin del ATmega328P soporta como máximo 40 mA (valor absoluto de la hoja de datos); un motor pequeño pide cientos de mA y genera picos de voltaje al apagarse. Usa siempre un driver, alimenta los motores desde su propia fuente y une los GND. Con baterías LiPo, trabaja con supervisión de un adulto.",
        },
        {
          kind: "code",
          id: "c-motor",
          language: "arduino",
          title: "Velocidad limitada para un motor de 6 V con batería de 7.4 V",
          purpose: "Controlar sentido y velocidad de un motor con un driver TB6612FNG, sin superar nunca un voltaje medio de 6 V.",
          source: `const int PWMA = 9;    // velocidad (pin con PWM)
const int AIN1 = 7;    // sentido
const int AIN2 = 8;    // sentido
const int STBY = 6;    // HIGH = driver activo
const int VALOR_MAX = 207;  // 207/255 x 7.4 V = 6.0 V

void setup() {
  pinMode(PWMA, OUTPUT);
  pinMode(AIN1, OUTPUT);
  pinMode(AIN2, OUTPUT);
  pinMode(STBY, OUTPUT);
  digitalWrite(STBY, HIGH);
}

void avanzar(int porcentaje) {
  porcentaje = constrain(porcentaje, 0, 100);
  digitalWrite(AIN1, HIGH);
  digitalWrite(AIN2, LOW);
  analogWrite(PWMA, map(porcentaje, 0, 100, 0, VALOR_MAX));
}

void loop() {
  avanzar(50);
  delay(2000);
  avanzar(100);
  delay(2000);
}`,
          lines: [
            { line: 1, explain: "PWMA recibe la señal PWM que fija la velocidad; debe ser un pin con PWM (en el Uno, el 9 lo es)." },
            { line: 2, explain: "AIN1 y AIN2 eligen el sentido de giro: uno en alto y el otro en bajo." },
            { line: 4, explain: "STBY apaga todo el driver en bajo; se pone en alto para trabajar." },
            { line: 5, explain: "El límite que calculaste: con 7.4 V, 207 da un medio de 6 V. Si cambias de batería, recalcúlalo." },
            { line: 12, explain: "Activa el driver una sola vez al arrancar." },
            { line: 16, explain: "constrain evita porcentajes fuera de 0–100 aunque el resto del programa se equivoque." },
            { line: 17, explain: "AIN1 en alto y AIN2 en bajo: giro hacia adelante según la tabla de control del TB6612FNG." },
            { line: 19, explain: "map escala 0–100 % a 0–VALOR_MAX. Así «100 %» nunca supera el voltaje nominal del motor." },
            { line: 23, explain: "Media velocidad: valor 103, D ≈ 0.40, unos 3 V de promedio." },
          ],
          io: "Sin salida en pantalla: el motor gira dos segundos a media velocidad y dos a velocidad limitada.",
          pitfalls: [
            "Usar un pin sin PWM: analogWrite solo pone 0 o 1 según el valor.",
            "Olvidar STBY en alto: el motor no se mueve y parece un error del código.",
            "Calcular VALOR_MAX con 7.4 V cuando la LiPo está cargada a 8.4 V: con 207 el medio sube a unos 6.8 V.",
          ],
          executionNote: "Este código no se ejecuta en la plataforma: requiere placa, driver y motor reales. La compilación en línea aún no está disponible (depende de un servicio aislado no configurado).",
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
          id: "n-medio",
          prompt: "analogWrite(pin, 64) con un driver alimentado a 5 V. ¿Cuál es el voltaje medio, en V?",
          unit: "V",
          answer: (64 / 255) * 5,
          relTolerance: 0.01,
          misconceptions: [{ value: 0.64 * 5, relTolerance: 0.01, message: "64 no es un porcentaje: divide entre 255." }],
          feedback: { correct: "Correcto: D = 64/255 ≈ 0.251, y 0.251 × 5 ≈ 1.25 V.", incorrect: "Calcula D = 64 / 255 y multiplícalo por 5 V." },
          solution: "D = 64 / 255 ≈ 0.2510; V̄ = 0.2510 × 5 V ≈ 1.255 V",
          competencies: ["eng-pwm"],
        },
        {
          kind: "numeric",
          id: "n-alto",
          prompt: "Una señal PWM de 490 Hz tiene D = 25 %. ¿Cuánto dura cada pulso en alto, en ms?",
          unit: "ms",
          answer: (0.25 / 490) * 1000,
          relTolerance: 0.02,
          misconceptions: [{ value: 0.25 * 490, relTolerance: 0.02, message: "Multiplicaste por la frecuencia. Primero calcula el periodo T = 1 / f." }],
          feedback: { correct: "Correcto: T ≈ 2.04 ms y 0.25 × 2.04 ≈ 0.51 ms.", incorrect: "t_alto = D · T, con T = 1 / 490 s." },
          solution: "T = 1 / 490 Hz ≈ 2.041 ms; t_alto = 0.25 × 2.041 ms ≈ 0.510 ms",
          competencies: ["eng-pwm"],
        },
        {
          kind: "multiple-choice",
          id: "q-led",
          prompt: "Con analogWrite al 25 %, un LED se ve más tenue. ¿Qué ocurre físicamente?",
          options: [
            { id: "destellos", label: "Se prende y apaga 490 veces por segundo y el ojo promedia", explain: "Correcto: el LED responde en nanosegundos; la atenuación ocurre en tu percepción." },
            { id: "voltaje", label: "Recibe un voltaje constante de 1.25 V", explain: "No: la salida solo tiene dos niveles. 1.25 V es el promedio, no lo que hay en cada instante." },
            { id: "corriente", label: "El pin reduce su corriente máxima", explain: "No: mientras está en alto, la corriente es la misma que con D = 100 %." },
          ],
          correct: ["destellos"],
          competencies: ["eng-pwm"],
        },
      ],
    },
  ],
};
