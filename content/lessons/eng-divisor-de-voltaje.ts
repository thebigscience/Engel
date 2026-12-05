import type { LessonDefinition } from "@/lib/lessons/types";

/**
 * Engineering · Rescue Line U1 / Rescue Maze nivelación · Divisor de voltaje.
 *
 * Se deduce Vout a partir de la ley de Ohm y la conexión en serie (no se da la fórmula
 * sin origen). El alumno diseña con valores comerciales E12, descubre el efecto de carga
 * y aplica el divisor a medir una batería con el ADC. Todos los números se verifican en
 * tests/unit/lesson-content-sim.test.ts con simulators/divider.ts.
 */
const MODEL_NOTE =
  "Modelo ideal: fuente sin resistencia interna, resistores con su valor nominal exacto (en la realidad E12 tiene ±10 % o ±5 %) y cables sin resistencia. El veredicto se calcula con Vout = Vin · R2' / (R1 + R2'), donde R2' incluye la carga si la hay.";

export const engDivisorDeVoltaje: LessonDefinition = {
  id: "eng-divisor-de-voltaje",
  version: "1.0.0",
  track: "engineering",
  routes: ["line", "maze"],
  unit: { route: "line", code: "1" },
  alsoIn: [{ route: "maze", code: "n" }],
  title: "Divisor de voltaje: deducción, diseño y efecto de carga",
  subtitle: "Obtén un voltaje menor a partir de otro, entiende cuándo funciona y úsalo para medir una batería.",
  minutes: 45,
  prerequisites: ["eng-ley-de-ohm"],
  competencies: ["eng-ohm", "eng-divisor", "eng-adc"],
  glossary: ["serie", "divisor-de-voltaje", "resistencia", "corriente", "voltaje", "datasheet"],
  practice: "virtual",
  review: { status: "revision-tecnica", notes: "Valores verificados por pruebas automáticas con el modelo. Pendiente de revisión del coach." },
  references: [
    { label: "IEC 60063: series de valores preferidos para resistores y capacitores (E6, E12, E24…)" },
    { label: "Microchip, ATmega328P Datasheet, sección «Analog-to-Digital Converter» (resolución de 10 bits e impedancia de fuente recomendada)" },
    { label: "Documentación oficial de Arduino: función analogRead() y ejemplo ReadAnalogVoltage" },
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
            "Al terminar podrás deducir la ecuación del [[divisor-de-voltaje|divisor de voltaje]], diseñar uno con resistores comerciales, predecir cuánto cambia su salida al conectarle una carga y usarlo para que un microcontrolador mida un voltaje mayor que el que soporta su pin.",
            "Por qué importa en tu robot: el ESP32 acepta como máximo unos 3.3 V en sus pines y el Arduino Uno 5 V, pero tu batería puede tener 7.4 V u 8.4 V. Medirla directamente dañaría el pin; un divisor bien diseñado lo evita.",
          ],
        },
      ],
    },
    {
      id: "deduccion",
      label: "Deducción",
      title: "De dónde sale la ecuación",
      blocks: [
        {
          kind: "concept",
          id: "k-serie",
          term: "Resistores en serie",
          definition: "Dos o más resistores conectados uno tras otro, sin ramificaciones entre ellos, de modo que solo existe un camino para la corriente.",
          why: "Si no hay bifurcaciones, la carga que entra por un extremo tiene que salir por el otro: no puede acumularse ni desviarse. Por eso la corriente es la misma en todos.",
          how: "Se reconoce en un diagrama porque entre los resistores no hay ningún nodo con un tercer cable. La resistencia total es la suma: Req = R1 + R2.",
          where: "Divisores de voltaje, resistores limitadores con un LED, cadenas de sensores resistivos.",
          example: "1 kΩ en serie con 2.2 kΩ equivale a 3.2 kΩ. A 5 V circulan 5 / 3 200 = 1.5625 mA por ambos.",
          limitation: "La suma Req = R1 + R2 solo vale si realmente no hay nada conectado en el punto medio. Si conectas una carga ahí, ya no están en serie puro (lo verás en el paso «Carga»).",
          connects: "Es la ley de corrientes de Kirchhoff aplicada a un nodo con una entrada y una salida.",
        },
        {
          kind: "formula",
          id: "f-divisor",
          name: "Divisor de voltaje sin carga",
          expression: "Vout = Vin · R2 / (R1 + R2)",
          rearranged: ["R1 = R2 · (Vin − Vout) / Vout", "Vout / Vin = R2 / (R1 + R2)"],
          variables: [
            { symbol: "Vin", meaning: "Voltaje aplicado a los extremos de la serie", unit: "V" },
            { symbol: "R1", meaning: "Resistor entre la fuente y el punto de salida", unit: "Ω" },
            { symbol: "R2", meaning: "Resistor entre el punto de salida y GND", unit: "Ω" },
            { symbol: "Vout", meaning: "Voltaje del punto medio medido respecto a GND", unit: "V" },
          ],
          origin:
            "1) En serie, Req = R1 + R2, así que por la ley de Ohm I = Vin / (R1 + R2). 2) El voltaje en R2 es Vout = I · R2. 3) Sustituyendo I: Vout = Vin · R2 / (R1 + R2). La salida es la fracción R2 / (R1 + R2) de la entrada.",
          interpretation:
            "La salida no depende de los valores absolutos sino de la proporción entre R2 y el total: 1 kΩ/1 kΩ y 100 kΩ/100 kΩ dan ambos la mitad de Vin. Los valores absolutos deciden cuánta corriente se consume y cuánto aguanta una carga.",
          validity: [
            "La corriente que sale por el punto medio hacia una carga es despreciable frente a la que circula por R1 y R2.",
            "Resistores dentro de su potencia nominal (P = I² · R).",
            "Fuente que mantiene Vin estable.",
          ],
        },
        {
          kind: "worked-example",
          id: "w-ejemplo",
          title: "Bajar 5 V a unos 3.3 V",
          problem: "¿Qué voltaje llega al pin de 3.3 V con R1 = 10 kΩ y R2 = 20 kΩ, y cuánta corriente consume el divisor?",
          unknown: "Vout y la corriente del divisor.",
          assumptions: ["El pin de entrada no toma corriente apreciable (alta impedancia).", "Resistencias con su valor nominal."],
          principle: "Divisor de voltaje: la misma corriente atraviesa R1 y R2, así que Vout = Vin·R2/(R1 + R2).",
          plan: "Sumar las resistencias en serie, calcular la corriente y multiplicarla por R2.",
          meaning: "3.33 V está por encima de 3.3 V por muy poco: con la tolerancia de los resistores podría pasar el límite; un divisor con más margen (por ejemplo 10 kΩ y 18 kΩ) da 3.21 V.",
          pitfall: "Conectar una carga que sí consume corriente (un motor, un LED) a la salida del divisor: el voltaje cae.",
          variation: { prompt: "Con R1 = 10 kΩ y R2 = 18 kΩ, ¿qué Vout se obtiene?", answer: "Vout = 5 × 18/28 ≈ 3.21 V." },
          context: "Quieres llevar una señal de 5 V a un pin de 3.3 V usando R1 = 10 kΩ y R2 = 20 kΩ.",
          given: ["Vin = 5 V", "R1 = 10 kΩ = 10 000 Ω", "R2 = 20 kΩ = 20 000 Ω"],
          steps: [
            { label: "Resistencia total", work: "Req = 10 000 + 20 000 = 30 000 Ω", why: "Están en serie." },
            { label: "Corriente", work: "I = 5 V / 30 000 Ω ≈ 0.1667 mA", why: "Ley de Ohm sobre la serie completa." },
            { label: "Voltaje en R2", work: "Vout = 0.1667 mA × 20 000 Ω ≈ 3.333 V" },
          ],
          result: "Vout ≈ 3.33 V, con un consumo de solo 0.17 mA.",
          check: "Fracción R2/(R1+R2) = 2/3, y 2/3 × 5 V = 3.33 V. Coincide.",
        },
      ],
    },
    {
      id: "diseno",
      label: "Diseño",
      title: "Diseña con valores comerciales",
      blocks: [
        {
          kind: "callout",
          id: "co-e12",
          tone: "fact",
          title: "Los resistores no existen en cualquier valor",
          body: "Se fabrican en series de valores preferidos. En la E12 cada década tiene 12 valores: 1.0, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8 y 8.2 (× 100 Ω, × 1 kΩ, × 10 kΩ…). 20 kΩ no está en E12; por eso tu diseño tendrá un pequeño error.",
        },
        {
          kind: "interactive",
          id: "i-disena",
          interactive: "divider-designer",
          config: { vin: 5, target: 3.3, tolerance: 0.03 },
          instructions: "Elige R1 y R2 de la serie E12 para obtener 3.3 V a partir de 5 V, sin carga. Pulsa «Comprobar diseño».",
          goal: "Vout entre 3.2 V y 3.4 V (±3 %).",
          modelNote: MODEL_NOTE,
          competencies: ["eng-divisor"],
          hints: [
            "Necesitas Vout/Vin = 3.3/5 = 0.66: R2 debe ser casi el doble de R1.",
            "Despeja: R1 = R2 · (5 − 3.3) / 3.3 ≈ 0.52 · R2.",
            "Prueba R2 = 3.3 kΩ y busca R1 cercano a 1.7 kΩ en la lista.",
          ],
        },
      ],
    },
    {
      id: "carga",
      label: "Carga",
      title: "¿Qué pasa al conectar algo?",
      blocks: [
        {
          kind: "prediction",
          id: "p-carga",
          prompt: "Con R1 = R2 = 10 kΩ y 5 V obtienes 2.5 V. Si conectas en la salida un dispositivo que se comporta como 10 kΩ, ¿qué pasa con Vout?",
          options: [
            { id: "baja", label: "Baja" },
            { id: "igual", label: "Se queda en 2.5 V" },
            { id: "sube", label: "Sube" },
          ],
          expected: "baja",
          reveal: "La carga queda en paralelo con R2. Compruébalo en el siguiente diseño.",
        },
        {
          kind: "text",
          id: "t-carga",
          body: [
            "La carga RL queda en paralelo con R2. Dos resistores en paralelo equivalen a R2 ∥ RL = R2 · RL / (R2 + RL), que siempre es menor que el más pequeño de los dos. La fracción R2' / (R1 + R2') disminuye y Vout baja.",
            "En el ejemplo: 10 kΩ ∥ 10 kΩ = 5 kΩ, y Vout = 5 V × 5 / (10 + 5) ≈ 1.67 V. ¡Un tercio menos de lo esperado! Regla práctica: el divisor solo es fiable si RL es al menos unas 10 veces mayor que R2. O si la carga es la entrada de un ADC o de un pin digital, que toman muy poca corriente.",
          ],
        },
        {
          kind: "numeric",
          id: "n-carga",
          prompt: "Vin = 5 V, R1 = 10 kΩ, R2 = 10 kΩ y una carga RL = 10 kΩ en la salida. ¿Cuánto vale Vout, en V?",
          unit: "V",
          answer: (5 * 5000) / 15000,
          relTolerance: 0.01,
          misconceptions: [{ value: 2.5, relTolerance: 0.01, message: "Ese es Vout SIN carga. La carga queda en paralelo con R2: calcula primero R2 ∥ RL." }],
          feedback: { correct: "Correcto: R2 ∥ RL = 5 kΩ y Vout = 5 × 5/15 ≈ 1.67 V.", incorrect: "Sustituye R2 por R2 ∥ RL y aplica la fórmula del divisor." },
          solution: "R2' = 10k·10k/(10k+10k) = 5 kΩ; Vout = 5 V · 5 kΩ / (10 kΩ + 5 kΩ) ≈ 1.667 V",
          competencies: ["eng-divisor", "eng-ohm"],
        },
        {
          kind: "interactive",
          id: "i-carga",
          interactive: "divider-designer",
          config: { vin: 5, target: 3.3, tolerance: 0.03, load: 10000 },
          instructions: "Ahora la salida alimenta una carga de 10 kΩ. Vuelve a diseñar para obtener 3.3 V con esa carga conectada.",
          goal: "Vout con carga entre 3.2 V y 3.4 V (±3 %).",
          modelNote: MODEL_NOTE,
          competencies: ["eng-divisor"],
          hints: [
            "Tu diseño anterior ahora da menos voltaje: la carga «roba» corriente.",
            "Usa resistores mucho menores que 10 kΩ para que la carga casi no afecte (o compénsala con R2 mayor).",
            "Prueba con R1 y R2 en cientos de ohms; revisa cuánta corriente consume ahora el divisor.",
          ],
        },
        {
          kind: "callout",
          id: "co-limite",
          tone: "limit",
          title: "Un divisor no es una fuente de alimentación",
          body: "Para alimentar motores, servos o un microcontrolador se usa un regulador de voltaje, no un divisor: la corriente de esas cargas cambia todo el tiempo y Vout cambiaría con ella. Además, el divisor desperdicia energía en R1 y R2.",
        },
      ],
    },
    {
      id: "aplicacion",
      label: "Aplicación",
      title: "Medir la batería del robot",
      blocks: [
        {
          kind: "callout",
          id: "co-lipo",
          tone: "safety",
          title: "Seguridad con baterías LiPo",
          body: "Medir una batería de verdad se hace con supervisión de un adulto. Nunca pongas en corto sus terminales ni la perfores, y usa un cargador específico para LiPo. Este ejercicio es solo de diseño y simulación.",
        },
        {
          kind: "numeric",
          id: "n-bateria",
          prompt: "Una batería LiPo de 2 celdas llega a 8.4 V cargada. Con R1 = 10 kΩ y R2 = 4.7 kΩ, ¿qué voltaje llega al pin, en V?",
          unit: "V",
          answer: (8.4 * 4700) / 14700,
          relTolerance: 0.01,
          misconceptions: [
            { value: (8.4 * 10000) / 14700, relTolerance: 0.01, message: "Pusiste R1 en el numerador. La salida está en R2 (entre el pin y GND)." },
            { value: (8.4 * 4700) / 10000, relTolerance: 0.01, message: "El denominador es la suma R1 + R2, no solo R1." },
          ],
          feedback: { correct: "Correcto: ≈ 2.69 V, por debajo de 3.3 V: seguro incluso para un ESP32.", incorrect: "Aplica Vout = Vin · R2 / (R1 + R2) con 8.4 V." },
          solution: "Vout = 8.4 V · 4 700 / (10 000 + 4 700) ≈ 2.686 V",
          competencies: ["eng-divisor"],
        },
        {
          kind: "code",
          id: "c-bateria",
          language: "arduino",
          title: "Lectura del voltaje de la batería (Arduino Uno)",
          purpose: "Leer el divisor con el ADC y deshacer la división para mostrar el voltaje real de la batería en el monitor serial.",
          source: `const float R1 = 10000.0;  // ohms, entre batería y A0
const float R2 = 4700.0;   // ohms, entre A0 y GND
const float VREF = 5.0;    // referencia del ADC del Uno (por defecto)

void setup() {
  Serial.begin(9600);
}

void loop() {
  int lectura = analogRead(A0);            // 0 a 1023
  float vPin = lectura * VREF / 1023.0;    // volts en el pin
  float vBateria = vPin * (R1 + R2) / R2;  // deshace el divisor
  Serial.print("Bateria: ");
  Serial.print(vBateria, 2);
  Serial.println(" V");
  delay(500);
}`,
          lines: [
            { line: 1, explain: "Constantes con los valores de los resistores. Usa float para que las divisiones no se trunquen a enteros." },
            { line: 3, explain: "El ADC compara contra una referencia. En el Uno, por defecto es el voltaje de alimentación (~5 V); si cambia, la medición cambia." },
            { line: 6, explain: "Abre la comunicación serial a 9600 baudios para ver los resultados en el monitor serial." },
            { line: 10, explain: "analogRead devuelve un entero de 10 bits: 0 corresponde a 0 V y 1023 a VREF." },
            { line: 11, explain: "Convierte la lectura a volts. La documentación oficial de Arduino usa 1023 en este cálculo; con 1024 la diferencia es menor que un paso del ADC." },
            { line: 12, explain: "Despeja Vin de la fórmula del divisor: Vin = Vout · (R1 + R2) / R2." },
            { line: 13, explain: "Imprime el texto y el valor con 2 decimales, y termina la línea." },
            { line: 16, explain: "Espera medio segundo entre lecturas." },
          ],
          io: "Salida en el monitor serial, por ejemplo: «Bateria: 8.12 V».",
          pitfalls: [
            "Conectar la batería directamente a A0: más de 5 V dañan el pin.",
            "Olvidar unir el GND de la batería con el GND del Arduino: la medición no tiene referencia.",
            "Usar resistores muy grandes (MΩ): el ADC del ATmega328P está pensado para fuentes de unos 10 kΩ o menos. Aquí la resistencia vista desde el pin es 10 k ∥ 4.7 k ≈ 3.2 kΩ.",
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
          id: "n-calculo",
          prompt: "Vin = 9 V, R1 = 10 kΩ, R2 = 5.6 kΩ, sin carga. ¿Cuánto vale Vout, en V?",
          unit: "V",
          answer: (9 * 5600) / 15600,
          relTolerance: 0.01,
          misconceptions: [
            { value: (9 * 10000) / 15600, relTolerance: 0.01, message: "Usaste R1 en el numerador: Vout se mide en R2." },
            { value: (9 * 5600) / 10000, relTolerance: 0.01, message: "El denominador es R1 + R2." },
          ],
          feedback: { correct: "Correcto: 9 × 5.6 / 15.6 ≈ 3.23 V.", incorrect: "Vout = Vin · R2 / (R1 + R2)." },
          solution: "Vout = 9 V · 5 600 / 15 600 ≈ 3.231 V",
          competencies: ["eng-divisor"],
        },
        {
          kind: "multiple-choice",
          id: "q-uso",
          prompt: "¿En cuál de estos casos es adecuado un divisor de voltaje?",
          options: [
            { id: "adc", label: "Adaptar el voltaje de una batería para leerlo con un pin analógico", explain: "Correcto: la entrada del ADC toma muy poca corriente, así que no carga al divisor." },
            { id: "motor", label: "Alimentar un motor de 3 V desde 6 V", explain: "No: la corriente del motor es grande y variable; Vout se desplomaría. Usa un driver o un regulador." },
            { id: "esp32", label: "Alimentar un ESP32 desde una batería de 7.4 V", explain: "No: el ESP32 consume decenas a cientos de mA con picos. Necesita un regulador." },
          ],
          correct: ["adc"],
          competencies: ["eng-divisor"],
        },
        {
          kind: "multiple-choice",
          id: "q-adc",
          prompt: "En un Arduino Uno con referencia de 5 V, analogRead devuelve 512. ¿Qué voltaje hay en el pin, aproximadamente?",
          options: [
            { id: "2v5", label: "2.5 V", explain: "Correcto: 512 × 5 / 1023 ≈ 2.50 V." },
            { id: "5v", label: "5 V", explain: "5 V corresponde a 1023, la lectura máxima." },
            { id: "512", label: "512 mV", explain: "La lectura no está en mV: es un número de 0 a 1023 proporcional al voltaje." },
          ],
          correct: ["2v5"],
          competencies: ["eng-adc"],
        },
      ],
    },
  ],
};
