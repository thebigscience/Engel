import type { LessonDefinition } from "@/lib/lessons/types";

/**
 * Engineering · Rescue Line U6 / Rescue Maze U2 · Sensor ultrasónico (tiempo de vuelo).
 *
 * Se deduce d = c·t/2 y la dependencia de c con la temperatura (linealización de
 * c = √(γRT/M) alrededor de 0 °C). El alumno calibra la constante K de «d = eco / K».
 * Los números se comprueban en tests/unit/lesson-content-design.test.ts con simulators/ultrasonic.ts.
 */
const MODEL_NOTE =
  "Modelo (simulators/ultrasonic.ts): aire seco, c ≈ 331.3 + 0.606·T m/s (válida aprox. entre −20 y 40 °C), objeto plano y perpendicular al sensor dentro de 2–400 cm. No incluye el ángulo del cono, superficies que absorben el sonido ni interferencia entre sensores.";

export const engUltrasonido: LessonDefinition = {
  id: "eng-ultrasonido",
  version: "1.0.0",
  track: "engineering",
  routes: ["line", "maze"],
  unit: { route: "line", code: "6" },
  alsoIn: [{ route: "maze", code: "2" }],
  title: "Sensor ultrasónico: medir distancias con eco",
  subtitle: "Del tiempo de vuelo a centímetros, el efecto de la temperatura y cómo filtrar lecturas falsas.",
  minutes: 45,
  prerequisites: [],
  competencies: ["eng-tiempo-vuelo", "eng-calibracion"],
  glossary: ["tiempo-de-vuelo", "calibracion", "sensor", "datasheet", "divisor-de-voltaje"],
  practice: "virtual",
  review: { status: "revision-tecnica", notes: "Valores verificados por pruebas automáticas con el modelo. Pendiente de revisión del coach." },
  references: [
    { label: "Hoja de datos del módulo HC-SR04 (pulso de disparo de 10 µs, ráfaga de 8 ciclos a 40 kHz, rango 2–400 cm, ciclo de medición sugerido de más de 60 ms)" },
    { label: "Documentación oficial de Arduino: función pulseIn() (devuelve 0 si se agota el tiempo límite)" },
    { label: "Velocidad del sonido en un gas ideal: c = √(γ·R·T/M) (cualquier texto de física general)" },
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
            "En Rescue Maze el robot necesita saber a qué distancia está cada pared; en Rescue Line, detectar un obstáculo a tiempo. El sensor ultrasónico lo hace como un murciélago: emite un sonido que no oímos y mide cuánto tarda el eco en volver. Eso se llama [[tiempo-de-vuelo|tiempo de vuelo]].",
            "Al terminar podrás convertir el tiempo de eco en distancia, deducir de dónde sale la constante que usan los programas, corregirla con la temperatura y filtrar lecturas absurdas.",
          ],
        },
      ],
    },
    {
      id: "principio",
      label: "Principio",
      title: "Ida y vuelta",
      blocks: [
        {
          kind: "concept",
          id: "k-hcsr04",
          term: "Cómo mide un HC-SR04",
          definition: "Un emisor envía una ráfaga corta de ultrasonido y un receptor escucha su eco. El módulo pone su pin ECHO en alto mientras espera, y el ancho de ese pulso es el tiempo de ida y vuelta.",
          why: "El sonido viaja a velocidad casi constante en el aire, así que el tiempo es proporcional a la distancia recorrida.",
          how: "El microcontrolador da un pulso de 10 µs en TRIG; el módulo emite 8 ciclos a 40 kHz y luego entrega el pulso en ECHO. El programa mide su duración en microsegundos.",
          where: "Detección de paredes y obstáculos, nivel de líquidos, sensores de estacionamiento.",
          example: "Una pared a 17 cm devuelve un eco de unos 1 000 µs a 20 °C.",
          limitation: "Superficies blandas (tela, espuma) absorben el sonido y superficies inclinadas lo desvían: puede no volver eco. Dos sensores juntos pueden oír el eco del otro.",
          connects: "Es el mismo principio del sonar y, con luz en vez de sonido, de los sensores ToF láser.",
        },
        {
          kind: "formula",
          id: "f-distancia",
          name: "Distancia por tiempo de vuelo",
          expression: "d = c · t / 2",
          rearranged: ["t = 2d / c", "d[cm] = t[µs] / K,  con K = 20 000 / c[m/s]"],
          variables: [
            { symbol: "d", meaning: "Distancia del sensor al objeto", unit: "m" },
            { symbol: "c", meaning: "Velocidad del sonido en el aire", unit: "m/s" },
            { symbol: "t", meaning: "Tiempo de eco (ida y vuelta)", unit: "s" },
            { symbol: "K", meaning: "Microsegundos de eco por cada centímetro de distancia", unit: "µs/cm" },
          ],
          origin:
            "Con velocidad constante, distancia recorrida = c·t. El sonido va al objeto y regresa, así que recorre 2d: 2d = c·t, y d = c·t/2. Para trabajar en cm y µs: d[cm] = c·(t·10⁻⁶)/2·100 = c·t/20 000. Definiendo K = 20 000 / c, queda d = t / K.",
          interpretation: "A 20 °C, c ≈ 343.4 m/s y K ≈ 58.2 µs/cm: por eso muchos ejemplos dividen el eco entre 58. Ese número ya trae una temperatura escondida.",
          validity: [
            "Objeto dentro del rango del módulo (2–400 cm para el HC-SR04).",
            "Superficie que refleja el sonido de vuelta al sensor.",
            "Velocidad del sonido correcta para la temperatura del aire.",
          ],
        },
        {
          kind: "numeric",
          id: "n-eco",
          prompt: "A 20 °C (c = 343.42 m/s) el eco dura 1 000 µs. ¿A qué distancia está el objeto, en cm?",
          unit: "cm",
          answer: (343.42 * 0.001 * 100) / 2,
          relTolerance: 0.01,
          misconceptions: [{ value: 343.42 * 0.001 * 100, relTolerance: 0.01, message: "Ese es el camino de ida y vuelta. Divide entre 2." }],
          feedback: { correct: "Correcto: 343.42 × 0.001 / 2 ≈ 0.1717 m ≈ 17.2 cm.", incorrect: "Usa d = c · t / 2 con t en segundos y convierte a cm." },
          solution: "d = 343.42 m/s × 0.001 s / 2 ≈ 0.1717 m ≈ 17.17 cm",
          competencies: ["eng-tiempo-vuelo"],
        },
      ],
    },
    {
      id: "temperatura",
      label: "Temperatura",
      title: "El sonido cambia con el aire",
      blocks: [
        {
          kind: "formula",
          id: "f-sonido",
          name: "Velocidad del sonido en aire seco",
          expression: "c ≈ 331.3 + 0.606 · T",
          variables: [
            { symbol: "c", meaning: "Velocidad del sonido", unit: "m/s" },
            { symbol: "T", meaning: "Temperatura del aire", unit: "°C" },
          ],
          origin:
            "Para un gas ideal c = √(γ·R·T_K / M), con T_K en kelvin: crece con la raíz de la temperatura absoluta. A 0 °C (273.15 K) vale unos 331.3 m/s. Su derivada respecto a T es c/(2·T_K) = 331.3/(2·273.15) ≈ 0.606 m/s por °C. La fórmula es la recta tangente en 0 °C.",
          interpretation: "Cada 10 °C más, el sonido va unos 6 m/s más rápido. Un programa que asume 20 °C en un gimnasio a 35 °C medirá distancias algo más cortas que las reales.",
          validity: ["Aire seco; la humedad cambia c ligeramente.", "Aproximación lineal válida aprox. entre −20 y 40 °C."],
        },
        {
          kind: "prediction",
          id: "p-calor",
          prompt: "Tu programa usa K = 58.24 (calculada para 20 °C), pero la arena está a 35 °C. Para una pared a 100 cm, la medición será…",
          options: [
            { id: "menor", label: "Menor que 100 cm" },
            { id: "igual", label: "Exactamente 100 cm" },
            { id: "mayor", label: "Mayor que 100 cm" },
          ],
          expected: "menor",
          reveal: "Con más calor el sonido va más rápido, el eco vuelve antes y, con la misma K, el programa calcula menos distancia.",
        },
        {
          kind: "numeric",
          id: "n-calor",
          prompt: "Con K = 58.24 µs/cm (20 °C) y el aire a 35 °C (c ≈ 352.51 m/s), ¿cuánto medirá el programa para una pared a 100 cm?",
          unit: "cm",
          answer: (100 * 343.42) / 352.51,
          relTolerance: 0.003,
          misconceptions: [{ value: 100, relTolerance: 0.003, message: "La K está calculada para 20 °C; a 35 °C el eco llega antes." }],
          feedback: { correct: "Correcto: unos 97.4 cm, un error de −2.6 %.", incorrect: "Calcula el eco real con c a 35 °C y divídelo entre 58.24." },
          solution: "eco = 2 × 1 m / 352.51 m/s ≈ 5 673.6 µs; medida = 5 673.6 / 58.24 ≈ 97.42 cm",
          competencies: ["eng-calibracion"],
        },
        {
          kind: "interactive",
          id: "i-calibra",
          interactive: "ultrasonic-calibrator",
          config: { tempC: 30, tolerance: 0.005, distancesCm: [20, 100, 300] },
          instructions: "La arena está a 30 °C. Ajusta la constante K del programa hasta que el error sea menor que ±0.5 % y pulsa «Comprobar calibración».",
          goal: "Error relativo dentro de ±0.5 %.",
          modelNote: MODEL_NOTE,
          competencies: ["eng-calibracion"],
          hints: [
            "Calcula c a 30 °C con la fórmula de este paso.",
            "c ≈ 349.5 m/s. Ahora K = 20 000 / c.",
            "K ≈ 57.2 µs/cm: cualquier valor entre 56.95 y 57.5 cumple.",
          ],
        },
      ],
    },
    {
      id: "filtrado",
      label: "Filtrado",
      title: "Lecturas falsas y la mediana",
      blocks: [
        {
          kind: "text",
          id: "t-mediana",
          body: [
            "A veces el eco se pierde o rebota en otra superficie y llega una lectura absurda. Si promedias, una sola lectura falsa arrastra el resultado. La mediana (el valor central de las lecturas ordenadas) la ignora mientras sea minoría.",
            "El costo es tiempo: la hoja de datos sugiere más de 60 ms entre mediciones para que el eco anterior se disipe. Cinco lecturas son unos 300 ms, una eternidad para un robot que avanza a 0.3 m/s (casi 9 cm).",
          ],
        },
        {
          kind: "multiple-choice",
          id: "q-mediana",
          prompt: "Cinco lecturas de una pared: 52, 51, 250, 52 y 51 cm. ¿Qué estimación conviene usar?",
          options: [
            { id: "mediana", label: "52 cm (mediana)", explain: "Correcto: ordenadas quedan 51, 51, 52, 52, 250; la central es 52 y la lectura falsa no influye." },
            { id: "media", label: "91.2 cm (promedio)", explain: "El 250 arrastra el promedio casi 40 cm: el robot creería que la pared está lejos." },
            { id: "maximo", label: "250 cm (la más lejana)", explain: "Es justo la lectura falsa." },
          ],
          correct: ["mediana"],
          competencies: ["eng-tiempo-vuelo"],
        },
      ],
    },
    {
      id: "aplicacion",
      label: "Aplicación",
      title: "Programa de medición con tiempo límite",
      blocks: [
        {
          kind: "callout",
          id: "co-esp32",
          tone: "warning",
          title: "ESP32: el pin ECHO entrega 5 V",
          body: "El HC-SR04 se alimenta con 5 V y su salida ECHO también es de 5 V. Un ESP32 acepta como máximo unos 3.3 V en sus entradas: usa un divisor de voltaje en ECHO (lo diseñaste en la lección de divisor) o un módulo compatible con 3.3 V.",
        },
        {
          kind: "code",
          id: "c-ultra",
          language: "arduino",
          title: "Distancia con HC-SR04 en Arduino Uno",
          purpose: "Disparar el sensor, medir el ancho del eco con un tiempo límite y convertirlo a centímetros con la K calibrada.",
          source: `const int TRIG = 9;
const int ECHO = 10;
const float K = 58.24;                  // µs por cm a 20 °C
const unsigned long TIMEOUT = 30000;    // µs, unos 5 m de ida y vuelta

void setup() {
  Serial.begin(9600);
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
  digitalWrite(TRIG, LOW);
}

float medirCm() {
  digitalWrite(TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  unsigned long eco = pulseIn(ECHO, HIGH, TIMEOUT);
  if (eco == 0) return -1;              // sin eco a tiempo
  return eco / K;
}

void loop() {
  float d = medirCm();
  if (d < 0) Serial.println("Sin eco");
  else { Serial.print(d, 1); Serial.println(" cm"); }
  delay(60);
}`,
          lines: [
            { line: 3, explain: "La constante de conversión. Recalcúlala con K = 20 000 / c si la temperatura de la arena es muy distinta de 20 °C." },
            { line: 4, explain: "Tiempo máximo de espera: 30 000 µs / 58.24 ≈ 515 cm, más que el rango del módulo. Sin límite, pulseIn espera hasta 1 s y el robot se congela." },
            { line: 10, explain: "TRIG empieza en bajo para que el primer pulso de disparo sea limpio." },
            { line: 14, explain: "Pulso de disparo de 10 µs: es lo que pide la hoja de datos para iniciar una medición." },
            { line: 17, explain: "pulseIn mide cuántos microsegundos permanece ECHO en alto; devuelve 0 si se agota el tiempo." },
            { line: 18, explain: "Se devuelve −1 como señal de «no hubo eco» en vez de una distancia falsa de 0 cm." },
            { line: 19, explain: "d = eco / K: la fórmula que deduciste, en µs y cm." },
            { line: 26, explain: "Espera de 60 ms entre mediciones, el ciclo mínimo que sugiere la hoja de datos." },
          ],
          io: "Monitor serial: «23.4 cm», o «Sin eco» si no hay objeto dentro del rango.",
          pitfalls: [
            "Tratar −1 o 0 como una distancia: el robot «vería» una pared pegada.",
            "Medir con dos sensores al mismo tiempo: uno puede oír el eco del otro. Dispáralos por turnos.",
            "Usar int para eco: con ecos largos puede desbordarse en placas de 16 bits; usa unsigned long.",
          ],
          executionNote: "Este código no se ejecuta en la plataforma: requiere placa y sensor reales. La compilación en línea aún no está disponible (depende de un servicio aislado no configurado).",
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
          id: "n-k",
          prompt: "Calcula la constante K (µs/cm) para aire a 10 °C.",
          unit: "µs/cm",
          answer: 20000 / (331.3 + 0.606 * 10),
          relTolerance: 0.005,
          misconceptions: [{ value: 20000 / 343.42, relTolerance: 0.005, message: "Esa K es para 20 °C. Calcula primero c a 10 °C." }],
          feedback: { correct: "Correcto: c ≈ 337.4 m/s y K ≈ 59.3 µs/cm.", incorrect: "c = 331.3 + 0.606 × 10; luego K = 20 000 / c." },
          solution: "c = 331.3 + 6.06 = 337.36 m/s; K = 20 000 / 337.36 ≈ 59.28 µs/cm",
          competencies: ["eng-calibracion"],
        },
        {
          kind: "multiple-choice",
          id: "q-sin-eco",
          prompt: "Tu robot de Maze recibe «Sin eco» frente a una pared forrada de tela a 30 cm. ¿Cuál es la causa más probable?",
          options: [
            { id: "absorbe", label: "La tela absorbe el ultrasonido y casi no vuelve eco", explain: "Correcto: las superficies blandas reflejan muy poco; por eso conviene combinar sensores o verificar con otro método." },
            { id: "rango", label: "30 cm está fuera del rango del sensor", explain: "No: el rango del HC-SR04 es de 2 a 400 cm." },
            { id: "temperatura", label: "La temperatura es muy alta", explain: "La temperatura cambia la distancia calculada, pero no hace desaparecer el eco." },
          ],
          correct: ["absorbe"],
          competencies: ["eng-tiempo-vuelo"],
        },
      ],
    },
  ],
};
