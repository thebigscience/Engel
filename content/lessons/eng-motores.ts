import type { LessonDefinition } from "@/lib/lessons/types";

/**
 * Engineering · Rescue Line U4 / Rescue Maze U1 · Motores con puente H.
 *
 * Puente H con interruptores ideales y driver TB6612FNG (lógica de simulators/hbridge.ts,
 * contrastada con la tabla de su hoja de datos). Corriente de arranque por ley de Ohm con
 * el motor detenido. Prueba de motor y diagnóstico de fallas frecuentes.
 * Los números se comprueban en tests/unit/eng-motores.test.ts.
 */
const MODEL_NOTE =
  "Modelo ideal (simulators/hbridge.ts): interruptores sin resistencia, sin inductancia ni fuerza contraelectromotriz del motor. La lógica del TB6612FNG sale de su hoja de datos (Toshiba, 2007-06-30) y se prueba fila por fila contra su tabla.";

export const engMotores: LessonDefinition = {
  id: "eng-motores",
  version: "1.0.0",
  track: "engineering",
  routes: ["line", "maze"],
  unit: { route: "line", code: "4" },
  alsoIn: [{ route: "maze", code: "1" }],
  title: "Motores: puente H, driver y diagnóstico",
  subtitle: "Cómo un driver invierte, frena y regula un motor, cuánta corriente pide y qué revisar cuando no gira.",
  minutes: 45,
  prerequisites: ["eng-pwm"],
  competencies: ["eng-puente-h", "eng-corriente-motor", "eng-diagnostico-motor"],
  glossary: ["puente-h", "corriente-de-arranque", "tierra-comun", "motor", "pwm", "datasheet"],
  practice: "virtual",
  review: { status: "revision-tecnica", notes: "Lógica del driver y valores verificados por pruebas automáticas. Pendiente de revisión del coach." },
  references: [
    { label: "Toshiba, TB6612FNG Datasheet (2007-06-30): «H-SW control function», «Features» (corriente de salida, apagado térmico)" },
    { label: "Biblioteca de Robotics Academy: ficha del TB6612FNG con cada dato citado" },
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
            "En la lección de PWM regulaste la velocidad de un motor. Falta lo demás: hacerlo girar hacia atrás, frenarlo y saber si tu driver aguanta la corriente que pide. Todo eso lo resuelve un [[puente-h|puente H]].",
            "Al terminar podrás controlar el sentido, el freno y la velocidad con un TB6612FNG, estimar la [[corriente-de-arranque|corriente de arranque]] de un motor y seguir una prueba ordenada cuando un motor no gira.",
          ],
        },
      ],
    },
    {
      id: "puente",
      label: "Puente H",
      title: "Cuatro interruptores y un motor",
      blocks: [
        {
          kind: "concept",
          id: "k-puente",
          term: "Puente H",
          definition:
            "Circuito de cuatro interruptores (transistores en un driver) dispuestos en forma de H, con el motor en la barra central. Cada lado conecta una terminal del motor a VM, a GND o a nada.",
          why: "Con un solo interruptor la corriente solo puede cruzar el motor en un sentido. Para invertir el giro hay que invertir la corriente, y eso exige poder conectar cada terminal a cualquiera de los dos polos.",
          how: "Se cierran dos interruptores en diagonal: el alto de un lado y el bajo del otro. La otra diagonal invierte la corriente. Los dos bajos (o los dos altos) unen las terminales: el motor frena.",
          where: "Dentro de cada driver de motores de CD de tu robot: el TB6612FNG tiene dos puentes H, uno por motor.",
          example: "Alto de OUT1 y bajo de OUT2 cerrados: OUT1 = VM, OUT2 = 0 V. El motor ve +VM y gira; con la otra diagonal ve −VM y gira al revés.",
          limitation: "Si se cierran el alto y el bajo del mismo lado, VM queda unido a GND sin nada en medio: un corto que calienta y puede destruir los transistores.",
          connects: "Es la ley de Ohm otra vez: lo único que importa al motor es la diferencia de voltaje entre sus terminales.",
        },
        {
          kind: "prediction",
          id: "p-corto",
          prompt: "Cierras al mismo tiempo el interruptor alto y el bajo del lado de OUT1. ¿Qué pasa?",
          options: [
            { id: "gira", label: "El motor gira a toda velocidad" },
            { id: "nada", label: "No pasa nada: el motor no recibe voltaje" },
            { id: "corto", label: "Se hace un corto entre VM y GND" },
          ],
          expected: "corto",
          reveal: "Los dos interruptores del mismo lado forman un camino de VM a GND que no pasa por el motor. Compruébalo en el interactivo: el lado se pinta de rojo.",
        },
        {
          kind: "interactive",
          id: "i-reversa",
          interactive: "hbridge-designer",
          config: { source: "interruptores", target: "giro-antihorario", vm: 6 },
          instructions: "Cierra los interruptores necesarios para que la corriente cruce el motor de OUT2 a OUT1 y pulsa «Comprobar puente».",
          goal: "OUT2 en VM y OUT1 en GND, sin cortos.",
          modelNote: MODEL_NOTE,
          competencies: ["eng-puente-h"],
          hints: [
            "La corriente entra por la terminal conectada a VM y sale por la conectada a GND.",
            "OUT2 debe ir a VM: cierra el alto de OUT2.",
            "Alto de OUT2 y bajo de OUT1. Los otros dos, abiertos.",
          ],
        },
        {
          kind: "interactive",
          id: "i-freno",
          interactive: "hbridge-designer",
          config: { source: "interruptores", target: "freno", vm: 6 },
          instructions: "Ahora haz que el motor frene: sus dos terminales deben quedar unidas.",
          goal: "Ambas salidas al mismo polo (GND o VM), sin cortos.",
          modelNote: MODEL_NOTE,
          competencies: ["eng-puente-h"],
          hints: [
            "Frenar no es lo mismo que desconectar: el motor necesita un camino cerrado entre sus terminales.",
            "Si las dos terminales quedan en GND, el voltaje que genera el motor al girar hace circular corriente por ese camino.",
            "Cierra los dos bajos (o los dos altos).",
          ],
        },
        {
          kind: "callout",
          id: "co-tiempo-muerto",
          tone: "fact",
          title: "Por qué un driver no se cortocircuita solo",
          body: "Al pasar de una diagonal a la otra, un transistor tarda un poco en apagarse. Si el del mismo lado se prende antes, hay un corto breve. El TB6612FNG agrega un tiempo muerto interno para evitarlo (lo dice su hoja de datos); un puente armado con transistores sueltos lo tiene que resolver el programa.",
        },
      ],
    },
    {
      id: "driver",
      label: "El driver",
      title: "TB6612FNG: dos entradas de sentido y una de velocidad",
      blocks: [
        {
          kind: "text",
          id: "t-driver",
          body: [
            "El TB6612FNG no te deja tocar los interruptores: tú le das niveles lógicos y él decide cuáles cierra. Cada canal tiene IN1 e IN2 (sentido), PWM (velocidad) y comparte STBY (en bajo apaga todo). Su tabla de control es la que debes tener a mano; está en la [[datasheet|hoja de datos]] y en la ficha del componente en la biblioteca.",
            "Con IN1 ≠ IN2, el PWM alterna entre marcha (PWM en alto) y freno corto (PWM en bajo). Por eso el motor ve en promedio una fracción D del voltaje de la batería.",
          ],
        },
        {
          kind: "matching",
          id: "m-tabla",
          prompt: "Une cada combinación de entradas con lo que hace el canal, según la tabla de la hoja de datos.",
          pairs: [
            { id: "cw", left: "IN1 = H, IN2 = L, PWM = H, STBY = H", right: "Gira horario (CW): OUT1 = H, OUT2 = L" },
            { id: "freno", left: "IN1 = H, IN2 = H, STBY = H", right: "Freno corto: OUT1 = OUT2 = L" },
            { id: "paro", left: "IN1 = L, IN2 = L, PWM = H, STBY = H", right: "Paro: salidas en alta impedancia" },
            { id: "standby", left: "STBY = L", right: "Standby: todo apagado" },
          ],
          feedback: {
            correct: "Correcto. Fíjate en la diferencia entre freno corto (terminales unidas) y paro (terminales libres).",
            incorrect: "Revisa la tabla: dos entradas iguales en alto frenan; iguales en bajo con PWM en alto dejan libre; STBY en bajo apaga todo.",
          },
          competencies: ["eng-puente-h"],
        },
        {
          kind: "formula",
          id: "f-motor",
          name: "Voltaje en el motor con un puente H",
          expression: "Vmotor = V(OUT1) − V(OUT2);   con PWM: V̄ = ±D · VM",
          rearranged: ["D = |V̄| / VM"],
          variables: [
            { symbol: "Vmotor", meaning: "Diferencia de voltaje entre las terminales del motor", unit: "V" },
            { symbol: "VM", meaning: "Voltaje de la batería de motores", unit: "V" },
            { symbol: "D", meaning: "Ciclo de trabajo en la entrada PWM", unit: "0–1" },
          ],
          origin:
            "En marcha, una salida está en VM y la otra en 0 V durante D·T; en freno corto, las dos están en 0 V el resto del periodo. El promedio en un periodo es (VM·D·T + 0·(1 − D)·T) / T = D·VM. El signo lo pone la diagonal: + si OUT1 es la que va a VM.",
          interpretation: "IN1 e IN2 eligen el signo; PWM elige la magnitud.",
          validity: [
            "Interruptores ideales: el TB6612FNG pierde algo por su resistencia de encendido (0,5 Ω típica, alto + bajo).",
            "La corriente del motor no se interrumpe durante el periodo (periodo PWM mucho menor que L/R del motor).",
          ],
        },
        {
          kind: "interactive",
          id: "i-driver",
          interactive: "hbridge-designer",
          config: { source: "tb6612", target: "giro-antihorario", vm: 7.4, averageVolts: -3.7, tolerance: 0.05 },
          instructions: "Con una batería de 7.4 V, haz que el motor gire con corriente de OUT2 a OUT1 y un promedio de −3.7 V. Pulsa «Comprobar puente».",
          goal: "Giro antihorario (CCW) con un promedio de −3.7 V ± 5 %.",
          modelNote: MODEL_NOTE,
          competencies: ["eng-puente-h"],
          hints: [
            "Primero el driver: STBY debe estar en alto.",
            "Para CCW, IN1 = L e IN2 = H.",
            "D = 3.7 / 7.4 = 0.5: pon PWMA al 50 %.",
          ],
        },
      ],
    },
    {
      id: "corriente",
      label: "Corriente",
      title: "¿Aguanta el driver la corriente del motor?",
      blocks: [
        {
          kind: "formula",
          id: "f-arranque",
          name: "Corriente de arranque",
          expression: "I_arranque = VM / R_motor",
          variables: [
            { symbol: "I_arranque", meaning: "Corriente con el motor detenido (al arrancar o atascado)", unit: "A" },
            { symbol: "VM", meaning: "Voltaje aplicado al motor", unit: "V" },
            { symbol: "R_motor", meaning: "Resistencia del bobinado, medida con multímetro entre las terminales", unit: "Ω" },
          ],
          origin:
            "Al girar, el motor genera un voltaje que se opone al de la batería (fuerza contraelectromotriz) y limita la corriente. Detenido, ese voltaje vale cero y solo queda la resistencia del bobinado: ley de Ohm.",
          interpretation: "Es la corriente más alta que pedirá el motor. Girando libre pide mucho menos.",
          validity: [
            "Motor detenido: sin fuerza contraelectromotriz.",
            "Se ignoran la resistencia del driver y la de la batería, así que la corriente real es algo menor: es una cota superior.",
          ],
        },
        {
          kind: "worked-example",
          id: "w-arranque",
          title: "Motor de 6 V con un TB6612FNG",
          problem: "¿Soporta el TB6612FNG el arranque y un posible atasco de un motor de 4.0 Ω alimentado a 6 V?",
          unknown: "Corriente de arranque y comparación con los límites del driver.",
          assumptions: ["Motor detenido: solo limita la resistencia del bobinado.", "Límites de corriente de la hoja de datos del TB6612FNG."],
          principle: "Con ω = 0 no hay fuerza contraelectromotriz: I = V/R. El driver tiene un límite promedio y otro de pico.",
          plan: "Calcular la corriente de arranque y compararla con ambos límites.",
          meaning: "Detectar un atasco (corriente alta sostenida o encoder sin pulsos) y cortar el PWM protege el driver.",
          pitfall: "Comparar solo con el pico y suponer que el motor puede quedarse atascado sin consecuencias.",
          variation: { prompt: "Con una batería de 7.4 V, ¿se supera el pico del driver?", answer: "I = 7.4/4.0 = 1.85 A < 3.2 A: no en el arranque, pero el atasco sostenido supera aún más el promedio." },
          context: "Mides 4.0 Ω entre las terminales de tu motor (dato de ejemplo: mide el tuyo). Lo alimentas con 6 V a través de un TB6612FNG, que según su hoja de datos («Features») da 1.2 A promedio y 3.2 A de pico por canal.",
          given: ["VM = 6 V", "R_motor = 4.0 Ω", "I_prom = 1.2 A", "I_pico = 3.2 A"],
          steps: [
            { label: "Corriente de arranque", work: "I = 6 V / 4.0 Ω = 1.5 A", why: "Detenido, solo limita la resistencia del bobinado." },
            { label: "Comparar con el pico", work: "1.5 A < 3.2 A", why: "Al arrancar, la corriente dura poco: cabe en el pico." },
            { label: "Comparar con el promedio", work: "1.5 A > 1.2 A", why: "Si el motor se atasca y sigue alimentado, se supera el promedio." },
          ],
          result: "El driver soporta el arranque, pero no un motor atascado de forma continua.",
          check: "El TB6612FNG tiene apagado térmico integrado: si un motor atascado lo calienta, se apaga. Es una protección, no una forma de trabajar.",
        },
        {
          kind: "numeric",
          id: "n-arranque",
          prompt: "Un motor tiene 3.0 Ω entre terminales y lo alimentas con una batería de 7.4 V. ¿Cuál es su corriente de arranque, en A?",
          unit: "A",
          answer: 7.4 / 3,
          relTolerance: 0.02,
          misconceptions: [
            { value: 3 / 7.4, relTolerance: 0.02, message: "Dividiste al revés: I = V / R." },
            { value: 7.4 * 3, relTolerance: 0.02, message: "Multiplicaste: eso daría volts por ohms, no amperes. I = V / R." },
          ],
          feedback: { correct: "Correcto: 7.4 / 3.0 ≈ 2.47 A, por encima de 1.2 A promedio del TB6612FNG.", incorrect: "Usa I = VM / R_motor con el motor detenido." },
          solution: "I = 7.4 V / 3.0 Ω ≈ 2.47 A",
          competencies: ["eng-corriente-motor"],
        },
        {
          kind: "callout",
          id: "co-fuentes",
          tone: "safety",
          title: "Fuentes separadas y GND común",
          body: "Alimenta los motores (VM) desde su propia batería, no desde el pin de 5 V del Arduino: los picos de arranque bajan el voltaje y la placa se reinicia. Une el GND del Arduino con el GND del driver y el de la batería de motores: sin [[tierra-comun|tierra común]], el driver no entiende qué es H y qué es L. Con baterías LiPo trabaja con supervisión de un adulto y nunca dejes una cargando sola.",
        },
      ],
    },
    {
      id: "diagnostico",
      label: "Diagnóstico",
      title: "Prueba de motor y fallas frecuentes",
      blocks: [
        {
          kind: "ordering",
          id: "o-prueba",
          prompt: "Ordena la prueba de motor, de lo primero a lo último.",
          items: [
            { id: "levantar", label: "Levanta el robot para que las ruedas no toquen la mesa" },
            { id: "gnd", label: "Revisa con el multímetro que el GND del Arduino, del driver y de la batería estén unidos" },
            { id: "stby", label: "Pon STBY en alto" },
            { id: "lento", label: "Prueba un sentido con PWM bajo durante un segundo" },
            { id: "otro", label: "Frena y prueba el otro sentido" },
            { id: "minimo", label: "Sube el PWM poco a poco y anota el valor con el que empieza a girar" },
          ],
          feedback: {
            correct: "Correcto: primero la seguridad y las conexiones, luego el driver, y al final el movimiento, de menos a más.",
            incorrect: "Piensa en el riesgo: nada debe moverse hasta que las conexiones y el driver estén revisados, y el PWM sube de menos a más.",
          },
          competencies: ["eng-diagnostico-motor"],
        },
        {
          kind: "code",
          id: "c-prueba",
          language: "arduino",
          title: "Prueba de motor con el TB6612FNG",
          purpose: "Recorrer los modos del canal A (un sentido, freno, el otro sentido, paro) e informar cada paso por el monitor serie.",
          source: `const int PWMA = 9;
const int AIN1 = 7;
const int AIN2 = 8;
const int STBY = 6;

void canal(int in1, int in2, int pwm) {
  digitalWrite(AIN1, in1);
  digitalWrite(AIN2, in2);
  analogWrite(PWMA, pwm);
}

void setup() {
  Serial.begin(9600);
  pinMode(PWMA, OUTPUT);
  pinMode(AIN1, OUTPUT);
  pinMode(AIN2, OUTPUT);
  pinMode(STBY, OUTPUT);
  digitalWrite(STBY, HIGH);
}

void loop() {
  Serial.println("Horario al 30 %");
  canal(HIGH, LOW, 77);
  delay(1000);
  Serial.println("Freno corto");
  canal(HIGH, HIGH, 0);
  delay(500);
  Serial.println("Antihorario al 30 %");
  canal(LOW, HIGH, 77);
  delay(1000);
  Serial.println("Paro (libre)");
  canal(LOW, LOW, 255);
  delay(2000);
}`,
          lines: [
            { line: 6, explain: "Una función para fijar las tres entradas del canal a la vez: así cada modo es una sola línea." },
            { line: 18, explain: "Sin STBY en alto el driver está en standby y nada se mueve." },
            { line: 23, explain: "77 / 255 ≈ 0.30: un PWM bajo para la primera prueba." },
            { line: 26, explain: "IN1 = IN2 = H es freno corto, sin importar el PWM." },
            { line: 32, explain: "IN1 = IN2 = L con PWM en alto deja las salidas libres: el motor se detiene por fricción." },
          ],
          io: "Monitor serie a 9600 baudios: el nombre de cada modo. El motor gira, frena, gira al revés y se detiene.",
          pitfalls: [
            "Poner IN1 = IN2 = L con analogWrite(PWMA, 0): esa combinación no está en la tabla de la hoja.",
            "Probar con el robot en el piso: puede salir disparado.",
          ],
          executionNote: "Este código no se ejecuta en la plataforma: requiere placa, driver y motor reales. La compilación en línea aún no está disponible (depende de un servicio aislado no configurado).",
        },
        {
          kind: "multiple-choice",
          id: "q-stby",
          prompt: "El motor no gira. El programa pone AIN1 = H, AIN2 = L y analogWrite(PWMA, 200). Con el multímetro mides 0 V en STBY. ¿Cuál es la causa?",
          options: [
            { id: "standby", label: "El driver está en standby", explain: "Correcto: STBY en bajo apaga todo el canal sin importar las demás entradas. Revisa el cable y el digitalWrite(STBY, HIGH)." },
            { id: "pwm", label: "Al PWM le falta ciclo de trabajo", explain: "No: 200 / 255 ≈ 78 %, más que suficiente para un motor pequeño." },
            { id: "sentido", label: "AIN1 y AIN2 están invertidos", explain: "No: invertidos girarían al revés, pero girarían." },
          ],
          correct: ["standby"],
          competencies: ["eng-diagnostico-motor"],
        },
        {
          kind: "multiple-choice",
          id: "q-reinicio",
          prompt: "Con el robot conectado por USB todo funciona, pero con la batería el Arduino se reinicia cada vez que arrancan los motores. VM sale del pin de 5 V del Arduino. ¿Qué cambias?",
          options: [
            { id: "fuente", label: "Alimentar VM desde la batería de motores y unir los GND", explain: "Correcto: el pico de arranque hunde el voltaje de la placa. Con fuentes separadas y GND común, los motores no afectan al microcontrolador." },
            { id: "pwm", label: "Bajar el PWM al 10 %", explain: "Reduce el problema, pero no lo resuelve: el pico de arranque con el motor detenido sigue siendo VM / R." },
            { id: "delay", label: "Agregar delay(1000) antes de arrancar", explain: "No cambia la corriente que pide el motor ni de dónde sale." },
          ],
          correct: ["fuente"],
          competencies: ["eng-diagnostico-motor"],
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
          id: "n-promedio",
          prompt: "TB6612FNG con VM = 7.4 V, AIN1 = H, AIN2 = L, STBY = H y analogWrite(PWMA, 153). ¿Cuál es el voltaje promedio en el motor, en V?",
          unit: "V",
          answer: (153 / 255) * 7.4,
          relTolerance: 0.02,
          misconceptions: [{ value: 1.53 * 7.4, relTolerance: 0.02, message: "153 no es un porcentaje: D = 153 / 255." }],
          feedback: { correct: "Correcto: D = 0.6 y 0.6 × 7.4 ≈ 4.44 V.", incorrect: "Calcula D = 153 / 255 y multiplícalo por VM." },
          solution: "D = 153 / 255 = 0.60; V̄ = 0.60 × 7.4 V ≈ 4.44 V",
          competencies: ["eng-puente-h"],
        },
        {
          kind: "multiple-choice",
          id: "q-freno-paro",
          prompt: "Tu robot debe detenerse justo en una intersección. ¿Qué combinación usas en los dos motores?",
          options: [
            { id: "freno", label: "IN1 = IN2 = H (freno corto)", explain: "Correcto: las terminales unidas convierten el giro en corriente que frena el motor; se detiene antes." },
            { id: "paro", label: "IN1 = IN2 = L con PWM en alto (paro)", explain: "Las salidas quedan libres: el robot sigue rodando hasta que la fricción lo detiene." },
            { id: "standby", label: "STBY = L", explain: "También deja las salidas libres, y además apaga el otro canal." },
          ],
          correct: ["freno"],
          competencies: ["eng-puente-h"],
        },
      ],
    },
  ],
};
