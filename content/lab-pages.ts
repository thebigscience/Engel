/**
 * Fichas de los laboratorios con página propia: fórmula, origen, variables y límites.
 * Los ids coinciden con content/labs.ts y con features/labs/registry.tsx.
 */
export interface LabPage {
  id: string;
  title: string;
  lead: string;
  formula: string;
  origin: string;
  variables: { symbol: string; meaning: string; unit: string }[];
  limits: string[];
  source: string;
}

export const LAB_PAGES: LabPage[] = [
  {
    id: "protoboard",
    title: "Protoboard y multímetro",
    lead: "Monta resistores, LED, cables, un botón y un potenciómetro en una protoboard de media medida y mide como en el taller: voltaje entre dos puntos, corriente en serie y resistencia con la fuente apagada.",
    formula: "En cada nodo Σ I = 0;  resistor: I = (Va − Vb) / R;  LED encendido: I = (Va − Vb − Vf) / Rd, apagado: I ≈ 0",
    origin:
      "Cada tira de 5 agujeros y cada riel es un nodo. La ley de corrientes de Kirchhoff en cada nodo, con la ley de Ohm en cada componente, da un sistema lineal cuyas incógnitas son los voltajes de los nodos (análisis nodal). El LED cambia entre encendido y apagado según el voltaje que recibe, así que se resuelve el sistema, se revisa el estado de cada LED y se repite hasta que todo es coherente.",
    variables: [
      { symbol: "Va, Vb", meaning: "Voltaje de los nodos donde están las patas, medido desde el riel − de arriba", unit: "V" },
      { symbol: "R", meaning: "Resistencia del componente (serie E12)", unit: "Ω" },
      { symbol: "Vf", meaning: "Caída directa típica supuesta del LED según su color", unit: "V" },
      { symbol: "Rd", meaning: "Resistencia del LED encendido (0.5 Ω)", unit: "Ω" },
      { symbol: "I", meaning: "Corriente que entra por la primera pata", unit: "A" },
    ],
    limits: [
      "Solo régimen estable de corriente continua: sin capacitores, inductancias ni transitorios.",
      "La fuente tiene 0.05 Ω de resistencia interna y no limita la corriente: un corto se detecta por la corriente enorme, no se modela la protección de una fuente real.",
      "Vf del LED es un valor típico supuesto (rojo 2.0 V, amarillo 2.1 V, azul 3.1 V). La caída real y la corriente máxima están en la hoja de datos de tu LED; el aviso usa 20 mA.",
      "Cables y botón cerrado valen 0.01 Ω; los contactos de una protoboard real añaden algo más y pueden fallar.",
      "El óhmetro trata los LED como abiertos: la prueba de diodo de un multímetro real es otra función.",
      "Protoboard de media medida con rieles continuos; en algunas protoboards largas los rieles se cortan a la mitad.",
    ],
    source: "simulators/breadboard.ts",
  },
  {
    id: "ohm-divisor",
    title: "Divisor de voltaje",
    lead: "Dos resistores en serie reparten el voltaje de la fuente. Conecta una carga y observa por qué un divisor no sirve para alimentar motores.",
    formula: "Vout = Vin · R2 / (R1 + R2);  con carga, R2 se sustituye por R2 ∥ RL = R2·RL / (R2 + RL)",
    origin: "Ley de Ohm (V = I·R) aplicada a una sola corriente que recorre R1 y R2 en serie (ley de corrientes de Kirchhoff).",
    variables: [
      { symbol: "Vin", meaning: "Voltaje de la fuente", unit: "V" },
      { symbol: "R1, R2", meaning: "Resistencias superior e inferior", unit: "Ω" },
      { symbol: "RL", meaning: "Resistencia de la carga conectada a la salida", unit: "Ω" },
      { symbol: "Vout", meaning: "Voltaje en el punto medio", unit: "V" },
    ],
    limits: ["Fuente y resistores ideales; cables sin resistencia.", "Sin tolerancia de fabricación (un resistor real varía ±1 % o ±5 %).", "Aviso de potencia para resistores de 1/4 W."],
    source: "simulators/divider.ts",
  },
  {
    id: "pwm",
    title: "PWM: modulación por ancho de pulso",
    lead: "Un pin digital solo da 0 o el nivel alto. Encendiéndolo y apagándolo muy rápido se controla el promedio que recibe un motor o un LED.",
    formula: "V̄ = D · Valto;  Vrms = √D · Valto;  D = valor / 255 en analogWrite de 8 bits",
    origin: "Promedio de una señal rectangular en un periodo: el área bajo la curva (Valto · tiempo en alto) dividida entre el periodo.",
    variables: [
      { symbol: "D", meaning: "Ciclo de trabajo: fracción del periodo en alto", unit: "0–1" },
      { symbol: "f", meaning: "Frecuencia de la señal", unit: "Hz" },
      { symbol: "Valto", meaning: "Voltaje del nivel alto de la placa", unit: "V" },
    ],
    limits: ["Señal ideal: flancos instantáneos, sin caída en el driver.", "El motor no ve el promedio directamente: su inductancia y su inercia filtran la señal.", "La frecuencia PWM por defecto depende de la placa y del pin; consúltala en la documentación oficial."],
    source: "simulators/pwm.ts",
  },
  {
    id: "ultrasonido",
    title: "Sensor ultrasónico (tiempo de vuelo)",
    lead: "El sensor emite un pulso de sonido y mide cuánto tarda el eco. Con la velocidad del sonido se obtiene la distancia.",
    formula: "d = c · t / 2;  c ≈ 331.3 + 0.606 · T  [m/s, T en °C]",
    origin: "Distancia = velocidad · tiempo; el pulso recorre la distancia dos veces (ida y vuelta). La velocidad del sonido en aire seco crece casi linealmente con la temperatura.",
    variables: [
      { symbol: "t", meaning: "Duración del pulso de eco", unit: "µs" },
      { symbol: "c", meaning: "Velocidad del sonido", unit: "m/s" },
      { symbol: "T", meaning: "Temperatura del aire", unit: "°C" },
      { symbol: "d", meaning: "Distancia al objeto", unit: "cm" },
    ],
    limits: ["Rango 2–400 cm, el declarado para módulos HC-SR04.", "No modela el cono de emisión, superficies blandas o inclinadas ni ecos múltiples.", "Ruido gaussiano en el tiempo de eco, con semilla."],
    source: "simulators/ultrasonic.ts",
  },
  {
    id: "puente-h",
    title: "Puente H y driver de motores",
    lead: "Cuatro interruptores bastan para que un motor gire en los dos sentidos, frene o quede libre. Ármalo a mano, provoca un corto y luego mira cómo el TB6612FNG lo resuelve con dos entradas y un PWM.",
    formula: "Vmotor = V(OUT1) − V(OUT2);  con PWM que alterna marcha y freno: V̄ = ±D · VM",
    origin:
      "Cada lado del puente une su salida a VM (interruptor alto), a GND (bajo) o la deja libre. El motor ve la diferencia entre sus dos terminales. La lógica del TB6612FNG sale de la tabla «H-SW control function» de su hoja de datos (Toshiba, 2007-06-30) y se comprueba fila por fila contra ella.",
    variables: [
      { symbol: "VM", meaning: "Voltaje de la batería de motores (la hoja da 15 V como máximo)", unit: "V" },
      { symbol: "OUT1, OUT2", meaning: "Salidas hacia las terminales del motor: H, L o libre", unit: "—" },
      { symbol: "IN1, IN2, PWM, STBY", meaning: "Entradas lógicas de un canal del driver", unit: "H/L" },
      { symbol: "D", meaning: "Ciclo de trabajo en la entrada PWM", unit: "0–1" },
    ],
    limits: [
      "Interruptores ideales: no se resta la resistencia de encendido del TB6612FNG (0,5 Ω típica, alto + bajo, según su hoja).",
      "Sin inductancia ni fuerza contraelectromotriz del motor; el promedio ±D·VM supone corriente continua en el motor.",
      "Con el motor girando libre, los diodos internos pueden conducir; no se modela.",
      "El tiempo muerto interno del TB6612FNG no se dibuja; el modo de interruptores no tiene ninguna protección.",
      "La hoja no lista IN1 = IN2 = L con PWM = L; el laboratorio no inventa su salida.",
    ],
    source: "simulators/hbridge.ts",
  },
  {
    id: "reflectancia",
    title: "Sensores de reflectancia y calibración",
    lead: "Una barra de sensores infrarrojos ve el piso y la cinta. Descubre por qué un solo umbral falla y cómo la calibración de cada sensor lo arregla.",
    formula: "n = (lectura − blanco) / (negro − blanco);  línea si n > 0.5;  e = Σ nᵢ·yᵢ / Σ nᵢ",
    origin:
      "Cada sensor responde distinto (sensibilidad, luz ambiente, cableado). Medir el piso (blanco) y la cinta (negro) de cada sensor y reescalar entre esos dos valores da 0 en el piso y 1 en la cinta para todos, sin importar si el negro lee alto o bajo. El promedio ponderado por las lecturas normalizadas estima dónde está la línea.",
    variables: [
      { symbol: "lectura", meaning: "Valor del ADC de 10 bits (analogRead)", unit: "0–1023" },
      { symbol: "blanco, negro", meaning: "Promedio de 20 lecturas de ese sensor sobre el piso y sobre la cinta", unit: "cuentas" },
      { symbol: "n", meaning: "Lectura normalizada: 0 piso, 1 cinta", unit: "0–1" },
      { symbol: "yᵢ", meaning: "Posición lateral del sensor i en la barra", unit: "cm" },
      { symbol: "e", meaning: "Posición estimada de la línea respecto al centro de la barra", unit: "cm" },
    ],
    limits: [
      "Respuesta lineal hasta saturar; la sensibilidad de cada sensor es fija (variación con semilla).",
      "Reflectancias de ejemplo (piso 0.85, cinta 0.08) y acoplamiento k = 0.9 a altura constante: cada pista y cada sensor real se miden.",
      "No reproduce la curva de ningún sensor comercial; el TCRT5000 se menciona como ejemplo del tipo de sensor.",
      "La calibración guardada deja de valer si cambian el cableado, la luz ambiente o los sensores.",
    ],
    source: "simulators/reflectance.ts",
  },
  {
    id: "osciloscopio",
    title: "Osciloscopio didáctico",
    lead: "Mira señales reales de un robot en el tiempo: PWM, PWM filtrado, una senoidal y el eco del sensor ultrasónico. Ajusta escalas y disparo y mide.",
    formula: "PWM filtrado: Vmáx = Valto·(1 − e^(−D·T/τ)) / (1 − e^(−T/τ));  Vmín = Vmáx·e^(−(1−D)·T/τ);  τ = R·C",
    origin:
      "El capacitor de un filtro RC se carga hacia Valto mientras el pulso está alto y se descarga hacia 0 cuando está bajo, siempre con la exponencial de constante τ = R·C. En régimen permanente el voltaje al final de cada tramo se repite periodo tras periodo, y de ahí salen Vmáx y Vmín.",
    variables: [
      { symbol: "D", meaning: "Ciclo de trabajo del PWM", unit: "0–1" },
      { symbol: "T", meaning: "Periodo del PWM (1/f)", unit: "s" },
      { symbol: "τ", meaning: "Constante de tiempo del filtro", unit: "s" },
      { symbol: "Vpp", meaning: "Voltaje pico a pico (Vmáx − Vmín) en pantalla", unit: "V" },
      { symbol: "t/div, V/div", meaning: "Escalas horizontal y vertical de la cuadrícula", unit: "s, V" },
    ],
    limits: [
      "Fuentes ideales: flancos instantáneos; sin ancho de banda de la punta ni del osciloscopio.",
      "El disparo se busca en la señal sin ruido, así que no muestra el temblor (jitter) del disparo real.",
      "El eco del HC-SR04 usa el modelo de tiempo de vuelo del laboratorio de ultrasonido y se repite cada 60 ms; no modela el retardo de las ráfagas de 40 kHz.",
      "Las mediciones automáticas usan solo lo que se ve en pantalla, como en un osciloscopio real.",
    ],
    source: "simulators/scope.ts",
  },
  {
    id: "vision",
    title: "Vision Studio",
    lead: "Lo que ve la cámara de un robot de Rescue Line, procesado con OpenCV de verdad: de la imagen al centro de la línea y a la decisión en una intersección con verde.",
    formula: "gris = 0.299·R + 0.587·G + 0.114·B;  línea si gris < T (o < media local − C);  cx = m10 / m00;  error = (cx − W/2) / (W/2)",
    origin:
      "La línea es más oscura que el piso, así que un umbral separa sus píxeles (máscara binaria). Los momentos de la máscara en la franja inferior dan su centro: m00 cuenta los píxeles y m10 suma sus coordenadas x. Para el verde se usa HSV porque el tono H casi no cambia con la iluminación, a diferencia de R, G y B.",
    variables: [
      { symbol: "T", meaning: "Umbral fijo, o el que calcula Otsu", unit: "0–255" },
      { symbol: "C", meaning: "Margen del umbral adaptativo bajo la media del vecindario", unit: "0–255" },
      { symbol: "m00, m10", meaning: "Momentos de la máscara: área y suma de x", unit: "px, px²" },
      { symbol: "cx", meaning: "Centro de la línea en la franja inferior", unit: "px" },
      { symbol: "H, S, V", meaning: "Tono (0–180 en OpenCV), saturación y valor", unit: "0–255" },
    ],
    limits: [
      "Se ejecuta OpenCV.js (OpenCV compilado a WebAssembly) en tu navegador. No es Python: el código en Python es una traducción de referencia que no se ejecuta aquí.",
      "Las escenas son sintéticas (160×120) y reproducibles; no modelan lente, desenfoque de movimiento ni balance de blancos de una cámara real.",
      "Tu foto se procesa solo en el navegador y no se guarda ni se envía.",
      "El rango de verde por defecto está calibrado para estas escenas; con tu cámara y tu pista hay que recalibrarlo.",
    ],
    source: "lib/vision/pipeline.ts",
  },
  {
    id: "editor",
    title: "Editor de código",
    lead: "Programa en Python con ejercicios que se comprueban solos, o arma con bloques el programa del robot y obtén su C++ de Arduino listo para el IDE.",
    formula: "bloques → C++ (Arduino UNO R3 + TB6612FNG);  Python 3 → Pyodide (WebAssembly) en un Web Worker",
    origin:
      "Python corre de verdad: Pyodide es el intérprete CPython compilado a WebAssembly. Cada ejercicio ejecuta tu código y después una comprobación con assert en el mismo espacio de nombres. El C++ sale de los bloques con los pines del constructor de robots y la tabla de verdad del TB6612FNG del Atlas.",
    variables: [
      { symbol: "analogRead", meaning: "Lectura de un sensor de línea", unit: "0–1023" },
      { symbol: "motores(i, d)", meaning: "Velocidad con signo de cada rueda (PWM)", unit: "−255–255" },
      { symbol: "delay(ms)", meaning: "Pausa del programa", unit: "ms" },
    ],
    limits: [
      "Python se ejecuta en tu navegador dentro de un Web Worker: sin acceso a la página, sin red y sin tus archivos; se detiene a los 5 segundos. Solo está la biblioteca estándar; no se instalan paquetes.",
      "El C++ generado solo se declara compilado si arduino-cli lo compiló en el servidor. Ese compilador viene apagado y solo lo enciende quien administra el servidor; si no está, el código se copia al Arduino IDE.",
      "El servidor nunca sube programas a una placa ni ejecuta lo que compila.",
      "Los pines son los del diseño por defecto del constructor; si cableas distinto, cambia las constantes al inicio del código.",
    ],
    source: "lib/codegen/arduino.ts, public/workers/python-worker.mjs",
  },
  {
    id: "engranajes",
    title: "Engranajes y transmisión",
    lead: "Cambiar el tamaño de los engranes cambia velocidad por fuerza. Arma un tren de hasta tres etapas y mide lo que llega a la rueda.",
    formula: "i = Nconducido / Nconductor;  ωsalida = ωentrada / i;  τsalida = τentrada · i · η",
    origin: "Los dientes en contacto recorren el mismo arco, así que la velocidad tangencial es igual. La potencia P = τ·ω se conserva salvo las pérdidas (η).",
    variables: [
      { symbol: "N", meaning: "Número de dientes", unit: "—" },
      { symbol: "ω", meaning: "Velocidad de giro", unit: "rpm" },
      { symbol: "τ", meaning: "Par (torque)", unit: "N·m" },
      { symbol: "η", meaning: "Eficiencia por etapa", unit: "0–1" },
    ],
    limits: ["Engranes rígidos sin juego; eficiencia constante por etapa.", "El patinaje usa μ = 0.8 y 1 kg repartido en 4 ruedas como orden de magnitud, no como medición."],
    source: "simulators/gears.ts",
  },
  {
    id: "traccion",
    title: "Tracción y chasis",
    lead: "Dónde pones la batería decide si tu robot sube la rampa, patina o se voltea. Cambia el chasis y mira cómo se reparte el peso entre las ruedas.",
    formula: "N_del = m·[g·(x·cos θ − h·sen θ) − a·h] / L;  N_tras = m·g·cos θ − N_del;  F = m·(g·sen θ + a) + Crr·m·g·cos θ;  patina si F > μ·N_tras",
    origin:
      "Momentos respecto del apoyo trasero: el peso empuja la rueda loca contra el suelo con su brazo x·cos θ y la levanta con h·sen θ; acelerar levanta además m·a·h. Solo las ruedas motrices empujan, así que el agarre depende del peso que cargan. La fuerza necesaria y el torque por motor salen del modelo torque-sizing; el vuelco estático, de tip-over (arctan(x/h)).",
    variables: [
      { symbol: "m", meaning: "Masa del robot", unit: "kg" },
      { symbol: "L", meaning: "Distancia entre el eje motriz y la rueda loca", unit: "cm" },
      { symbol: "x, h", meaning: "Posición del centro de masa: distancia al eje trasero y altura", unit: "cm" },
      { symbol: "θ, a", meaning: "Pendiente de la rampa y aceleración", unit: "°, m/s²" },
      { symbol: "μ, Crr", meaning: "Fricción rueda–pista y resistencia a la rodadura (0.02)", unit: "—" },
      { symbol: "N_tras, N_del", meaning: "Peso perpendicular a la rampa sobre cada apoyo", unit: "N" },
    ],
    limits: [
      "Robot rígido sin suspensión, subiendo de frente con el eje motriz abajo de la pendiente; la rueda loca no empuja ni frena.",
      "μ y Crr son ilustrativos, no medidos: cambian con el material de la rueda, el polvo y la pista.",
      "El motor entrega el torque indicado a cualquier velocidad; no se modela la curva par–velocidad ni la caída de la batería.",
      "Vuelco y agarre son estáticos o con aceleración constante; no hay golpes, escalones ni rebotes.",
    ],
    source: "simulators/chassis.ts",
  },
  {
    id: "diferencial",
    title: "Robot diferencial",
    lead: "Dos ruedas con velocidades independientes bastan para ir recto, girar o rotar sobre el propio eje. Dibuja la trayectoria.",
    formula: "v = (vR + vL) / 2;  ω = (vR − vL) / b;  R = v / ω",
    origin: "El centro del eje avanza al promedio de ambas ruedas; la diferencia de velocidades entre dos puntos separados b produce el giro.",
    variables: [
      { symbol: "vL, vR", meaning: "Velocidad de cada rueda", unit: "m/s" },
      { symbol: "b", meaning: "Separación entre ruedas", unit: "m" },
      { symbol: "v, ω", meaning: "Velocidad lineal y angular del robot", unit: "m/s, rad/s" },
    ],
    limits: ["Sin deslizamiento de las ruedas; velocidades constantes.", "Integración exacta del arco en cada paso de 20 ms."],
    source: "simulators/diff-drive.ts",
  },
];
