/**
 * Atlas de componentes: capa educativa sobre las fichas citadas de content/components.ts.
 * Explica qué es cada pieza, sus partes, cómo funciona por dentro, el principio físico,
 * un ejemplo de conexión, cómo se programa, cómo se calibra, errores frecuentes y
 * restricciones. Los valores numéricos coinciden con la ficha citada; lo que depende del
 * módulo concreto (orden de pines, componentes extra) se indica como tal.
 */

export interface AtlasPart {
  name: string;
  role: string;
}

export interface AtlasEntry {
  /** Id de la ficha en content/components.ts. */
  id: string;
  /** Explicación para primaria, en una o dos frases concretas. */
  kids: string;
  principle: string;
  inside: string[];
  parts: AtlasPart[];
  /** Ejemplo de conexión (pasos). Indica la placa de ejemplo. */
  wiring: { board: string; steps: string[] };
  code: { lang: "cpp" | "python"; source: string; note?: string };
  calibration: string[];
  mistakes: [symptom: string, cause: string, fix: string][];
  limits: string[];
  /** Conceptos de la matriz curricular relacionados (ids). */
  concepts: string[];
}

export const ATLAS: readonly AtlasEntry[] = [
  {
    id: "arduino-uno-r3",
    kids: "Es el cerebro del robot: lee lo que dicen los sensores por sus pines y decide qué motores o luces encender.",
    principle:
      "Lógica digital: dentro del chip, transistores conectan cada pin de salida a 5 V (HIGH) o a 0 V (LOW). En las entradas analógicas, un convertidor (ADC) transforma un voltaje en un número.",
    inside: [
      "El microcontrolador ATmega328P ejecuta el programa guardado en su memoria flash, una instrucción tras otra, 16 millones de ciclos por segundo.",
      "loop() se repite sin fin: leer entradas, decidir y escribir salidas.",
      "Las salidas PWM (pines con «~») encienden y apagan muy rápido; el promedio controla el brillo de un LED o la velocidad de un motor.",
    ],
    parts: [
      { name: "Microcontrolador ATmega328P", role: "Ejecuta el programa y controla los pines." },
      { name: "Conector USB", role: "Programa la placa y la alimenta; también es el puerto serie (D0 y D1)." },
      { name: "Conector de alimentación", role: "Entrada externa de 7 a 12 V nominales hacia el regulador." },
      { name: "Regulador de voltaje", role: "Entrega los 5 V con los que trabaja la placa." },
      { name: "Pines digitales D0–D13", role: "Entradas o salidas de 0 o 5 V; los marcados con «~» tienen PWM." },
      { name: "Pines analógicos A0–A5", role: "Entradas del ADC; A4 y A5 también son SDA y SCL de I²C." },
      { name: "LED integrado", role: "Conectado al pin 13: sirve para la primera prueba." },
      { name: "Botón de reinicio", role: "Reinicia el programa desde el principio." },
    ],
    wiring: {
      board: "Arduino UNO R3",
      steps: ["Ánodo del LED (pata larga) a D9 a través de una resistencia de 220 Ω.", "Cátodo del LED a GND.", "Conecta la placa por USB a la computadora."],
    },
    code: {
      lang: "cpp",
      source: "const int LED = 9;\n\nvoid setup() {\n  pinMode(LED, OUTPUT);\n}\n\nvoid loop() {\n  analogWrite(LED, 64);   // 25 % de brillo con PWM\n  delay(500);\n  analogWrite(LED, 255);  // brillo completo\n  delay(500);\n}",
    },
    calibration: [
      "La placa no se calibra, pero el ADC usa por defecto los 5 V de la placa como referencia: si esos 5 V bajan, las lecturas analógicas cambian.",
      "Antes de confiar en un sensor analógico, lee su valor con el monitor serie en condiciones conocidas.",
    ],
    mistakes: [
      ["No se puede subir el programa.", "Algo está conectado a D0 o D1, el puerto serie.", "Desconecta D0 y D1 al programar o usa otros pines."],
      ["La placa se reinicia cuando arrancan los motores.", "Los motores se alimentan desde el pin de 5 V.", "Usa un driver y una fuente aparte para los motores, con tierra común."],
      ["Un pin dejó de funcionar.", "Se le pidió más corriente de la permitida (20 mA por pin).", "Usa resistencias limitadoras y transistores o drivers para cargas grandes."],
    ],
    limits: ["E/S a 5 V: un sensor de 3,3 V puede necesitar adaptador de nivel.", "Solo 2 KB de SRAM: no caben imágenes ni mapas grandes.", "PWM solo en D3, D5, D6, D9, D10 y D11."],
    concepts: ["1.3-017", "1.3-018", "1.3-021", "1.5-018", "2.2-017", "2.2-020", "2.3-001"],
  },
  {
    id: "esp32-wroom-32",
    kids: "Es un cerebro con Wi-Fi y Bluetooth. Trabaja con 3,3 V, así que hay que cuidar no darle 5 V en sus pines.",
    principle: "Igual que otros microcontroladores, usa lógica digital, pero a 3,3 V; además incluye una radio de 2,4 GHz para Wi-Fi y Bluetooth.",
    inside: [
      "El chip ESP32 ejecuta el programa y una matriz interna permite asignar UART, I²C o SPI a muchos GPIO distintos.",
      "El ADC de 12 bits convierte un voltaje en un número de 0 a 4095.",
      "La radio comparte la energía de la fuente: al transmitir, el consumo sube de golpe.",
    ],
    parts: [
      { name: "Chip ESP32", role: "Procesador, memoria, periféricos y radio." },
      { name: "Antena impresa", role: "Pista de cobre que irradia la señal de 2,4 GHz; no la cubras con metal." },
      { name: "Memoria flash", role: "Guarda el programa." },
      { name: "Blindaje metálico", role: "Cubre el chip y reduce interferencias." },
      { name: "Placa de desarrollo (si la usas)", role: "Agrega USB, regulador de 3,3 V y botones EN y BOOT; el orden de pines depende de su fabricante." },
    ],
    wiring: {
      board: "Placa de desarrollo con ESP32-WROOM-32",
      steps: [
        "Echo de un HC-SR04 (5 V) a un divisor de voltaje: 1 kΩ en serie y 2 kΩ a GND; el punto medio (≈ 3,3 V) va al GPIO.",
        "Trig del HC-SR04 a otro GPIO de salida (3,3 V suele bastar como alto; confírmalo en tu módulo).",
        "GND del sensor y de la placa unidos.",
      ],
    },
    code: {
      lang: "cpp",
      source: "void setup() {\n  Serial.begin(115200);\n}\n\nvoid loop() {\n  int lectura = analogRead(34);  // GPIO34: solo entrada\n  Serial.println(lectura);       // 0 a 4095\n  delay(200);\n}",
    },
    calibration: ["El ADC no es perfectamente lineal, sobre todo cerca de los extremos: calibra con dos o tres voltajes conocidos medidos con multímetro."],
    mistakes: [
      ["La placa se reinicia al conectar el Wi-Fi.", "Fuente con poca corriente (se recomiendan 0,5 A o más).", "Usa una fuente adecuada y un capacitor cerca del módulo."],
      ["Un GPIO no enciende un LED.", "GPIO34 a GPIO39 son solo entradas.", "Usa otro GPIO para salidas."],
      ["Un pin se dañó.", "Recibió 5 V.", "Adapta niveles con divisor o convertidor."],
    ],
    limits: [
      "E/S a 3,3 V.",
      "GPIO34–GPIO39 solo como entradas y sin pull-up ni pull-down internos.",
      "Algunos pines influyen en el arranque (pines de configuración): revisa el esquema de tu placa antes de usarlos.",
    ],
    concepts: ["1.3-017", "2.2-017", "2.2-027", "3.2-022", "4.1-011", "4.1-012"],
  },
  {
    id: "hc-sr04",
    kids: "Mide distancias como un murciélago: lanza un sonido que no oímos y cuenta cuánto tarda en volver el eco.",
    principle: "El sonido viaja en el aire a unos 343 m/s a 20 °C. Si el eco tarda t en ir y volver, la distancia es d = v · t / 2.",
    inside: [
      "Un pulso de al menos 10 µs en Trig hace que el transmisor emita 8 ciclos a 40 kHz.",
      "El receptor escucha el eco; mientras tanto, Echo queda en alto.",
      "La duración del pulso en Echo es el tiempo de ida y vuelta.",
    ],
    parts: [
      { name: "Transmisor ultrasónico", role: "Convierte la señal eléctrica en sonido de 40 kHz." },
      { name: "Receptor ultrasónico", role: "Convierte el eco en una señal eléctrica." },
      { name: "Circuito de control", role: "Genera la ráfaga, amplifica el eco y produce el pulso de Echo." },
      { name: "Pines Vcc, Trig, Echo y GND", role: "Alimentación, disparo, respuesta y tierra (confirma el orden en tu módulo)." },
    ],
    wiring: { board: "Arduino UNO R3", steps: ["Vcc a 5 V y GND a GND.", "Trig a D9.", "Echo a D10."] },
    code: {
      lang: "cpp",
      source: "const int TRIG = 9, ECHO = 10;\n\nvoid setup() {\n  pinMode(TRIG, OUTPUT);\n  pinMode(ECHO, INPUT);\n  Serial.begin(9600);\n}\n\nvoid loop() {\n  digitalWrite(TRIG, LOW);  delayMicroseconds(2);\n  digitalWrite(TRIG, HIGH); delayMicroseconds(10);\n  digitalWrite(TRIG, LOW);\n  unsigned long t = pulseIn(ECHO, HIGH, 30000);  // µs; 0 si no hubo eco\n  Serial.println(t / 58.0);                      // cm (aprox. de la hoja)\n  delay(60);                                     // ciclo sugerido > 60 ms\n}",
    },
    calibration: [
      "Coloca un objeto plano a 10, 30 y 60 cm medidos con regla y compara: la diferencia constante es un error de offset.",
      "Si la temperatura cambia mucho, corrige la velocidad del sonido: v ≈ 331 + 0,6·T (m/s, T en °C).",
    ],
    mistakes: [
      ["Lecturas al azar.", "Se dispara otra vez antes de que se apague el eco.", "Espera más de 60 ms entre mediciones."],
      ["Mide mal paredes inclinadas o tela.", "El eco rebota hacia otro lado o se absorbe.", "Apunta de frente a superficies lisas."],
      ["Dos sensores se confunden.", "Uno escucha el eco del otro.", "Dispáralos por turnos."],
    ],
    limits: ["Rango de 2 a 400 cm.", "Ángulo de medición de unos 15°.", "Echo sale a 5 V: con placas de 3,3 V usa divisor."],
    concepts: ["1.4-012", "3.2-003", "3.2-007"],
  },
  {
    id: "tcrt5000",
    kids: "Tiene una lucecita infrarroja que no vemos y un detector. El blanco refleja mucha luz y el negro casi nada: así el robot ve la línea.",
    principle: "Reflectancia: una superficie clara devuelve más luz infrarroja que una oscura. El fototransistor deja pasar más corriente cuanta más luz recibe.",
    inside: [
      "El emisor es un LED infrarrojo de 950 nm.",
      "El fototransistor, con filtro de luz diurna, convierte la luz reflejada en corriente.",
      "Con una resistencia de carga, esa corriente se convierte en un voltaje que lee el ADC.",
    ],
    parts: [
      { name: "Emisor infrarrojo (A y C)", role: "LED de 950 nm: ánodo y cátodo." },
      { name: "Detector (C y E)", role: "Fototransistor: colector y emisor." },
      { name: "Carcasa", role: "Separa emisor y detector para que la luz llegue solo por reflexión." },
      { name: "Módulo (si lo usas)", role: "Algunos agregan resistencias, comparador y potenciómetro: revisa el tuyo." },
    ],
    wiring: {
      board: "Arduino UNO R3 (sensor suelto)",
      steps: [
        "Ánodo (A) del emisor a 5 V a través de 220 Ω (≈ 17 mA, menor que el máximo de 60 mA).",
        "Cátodo (C) del emisor a GND.",
        "Colector (C) del detector a 5 V a través de 10 kΩ; ese punto también va a A0.",
        "Emisor (E) del detector a GND. Con más luz reflejada, el voltaje en A0 baja.",
      ],
    },
    code: {
      lang: "cpp",
      source: "int blanco = 0, negro = 0;\n\nvoid setup() {\n  Serial.begin(9600);\n}\n\nvoid loop() {\n  int lectura = analogRead(A0);  // 0 a 1023\n  Serial.println(lectura);\n  delay(100);\n}",
      note: "Primero observa las lecturas sobre blanco y sobre negro; después elige el umbral.",
    },
    calibration: [
      "Mide la lectura sobre el piso blanco y sobre la línea negra a la altura final del sensor.",
      "Usa como umbral el punto medio y comprueba que el margen sea amplio.",
      "La respuesta máxima ocurre a unos 2,5 mm; funciona de 0,2 a 15 mm.",
    ],
    mistakes: [
      ["El LED emisor se quemó.", "Sin resistencia limitadora.", "Calcula la resistencia con la corriente máxima de la hoja."],
      ["No hay diferencia entre blanco y negro.", "Sensor demasiado alto o pines C confundidos.", "Baja el sensor y revisa el dibujo de la hoja."],
      ["Funciona en el aula y falla junto a la ventana.", "Luz solar con infrarrojo.", "Protege el sensor y recalibra en el lugar."],
    ],
    limits: ["Distancia útil de 0,2 a 15 mm.", "Dos terminales se llaman C: cátodo del emisor y colector del detector."],
    concepts: ["1.4-002", "1.4-005", "1.4-007", "1.4-010", "2.5-001"],
  },
  {
    id: "tcs34725",
    kids: "Es un sensor que distingue colores: mide cuánta luz roja, verde y azul le llega.",
    principle: "Cada fotodiodo tiene un filtro que deja pasar solo una parte del espectro. Comparar las cantidades de rojo, verde y azul identifica el color, aunque cambie el brillo.",
    inside: [
      "Una matriz de 3 × 4 fotodiodos con filtros rojo, verde, azul y sin filtro (luz total) recibe la luz.",
      "Cuatro convertidores integradores de 16 bits acumulan la corriente durante el tiempo de integración.",
      "Un filtro infrarrojo integrado reduce el efecto de la luz IR.",
      "El microcontrolador lee los cuatro valores por I²C en la dirección 0x29.",
    ],
    parts: [
      { name: "Matriz de fotodiodos con filtros", role: "Mide rojo, verde, azul y luz total." },
      { name: "Filtro de infrarrojo", role: "Bloquea luz IR que alteraría la medición." },
      { name: "Convertidores de 16 bits", role: "Cuentan la luz durante el tiempo de integración." },
      { name: "Interfaz I²C", role: "SDA y SCL; INT avisa cuando se cruza un umbral." },
      { name: "Módulo (si lo usas)", role: "Algunos traen LED blanco, regulador y adaptadores de nivel: revisa el tuyo." },
    ],
    wiring: {
      board: "Arduino UNO R3 con un módulo que acepte 5 V (confírmalo)",
      steps: ["VIN o VDD según tu módulo; GND a GND.", "SDA a A4 y SCL a A5.", "El chip trabaja a 2,7–3,3 V: sin regulador ni adaptador de nivel, no lo conectes a 5 V."],
    },
    code: {
      lang: "cpp",
      source: "#include <Wire.h>\n#include \"Adafruit_TCS34725.h\"\n\nAdafruit_TCS34725 tcs;\n\nvoid setup() {\n  Serial.begin(9600);\n  if (!tcs.begin()) Serial.println(\"No responde en 0x29\");\n}\n\nvoid loop() {\n  uint16_t r, g, b, c;\n  tcs.getRawData(&r, &g, &b, &c);\n  Serial.print(r / (float)c); Serial.print(' ');\n  Serial.print(g / (float)c); Serial.print(' ');\n  Serial.println(b / (float)c);  // proporciones: dependen menos del brillo\n  delay(200);\n}",
      note: "Usa la biblioteca Adafruit TCS34725 (código abierto); instálala desde el gestor de bibliotecas.",
    },
    calibration: [
      "Mide cada color de la pista con la iluminación del propio robot, a la altura final.",
      "Divide R, G y B entre la luz total (C) para que el color dependa menos del brillo.",
      "Ajusta ganancia y tiempo de integración para no saturar los contadores.",
    ],
    mistakes: [
      ["Siempre lee el máximo.", "Saturación por tiempo de integración o ganancia alta.", "Reduce la ganancia o el tiempo de integración."],
      ["El verde cambia con la luz del aula.", "Luz ambiental variable.", "Usa el LED del módulo y protege el sensor de la luz exterior."],
      ["No responde por I²C.", "Cables SDA/SCL invertidos o sin alimentación correcta.", "Revisa el cableado y escanea el bus."],
    ],
    limits: ["Alimentación del chip de 2,7 a 3,3 V.", "Dirección I²C fija 0x29: dos sensores iguales necesitan un multiplexor."],
    concepts: ["2.5-008", "3.2-017", "2.2-025", "2.6-011"],
  },
  {
    id: "tb6612fng",
    kids: "Es el ayudante que mueve las ruedas: el cerebro solo da órdenes y este chip entrega la energía fuerte a los motores.",
    principle: "Un puente H tiene cuatro interruptores; cerrando dos en diagonal la corriente pasa por el motor en un sentido, y con los otros dos, en el contrario.",
    inside: [
      "Dos puentes H con transistores MOSFET de baja resistencia (0,5 Ω típica) mueven dos motores.",
      "IN1 e IN2 eligen el sentido o el freno; la señal PWM controla la velocidad.",
      "Con STBY en bajo, todo entra en ahorro de energía.",
      "Protecciones integradas apagan el chip si se calienta demasiado o si baja el voltaje.",
    ],
    parts: [
      { name: "Dos puentes H (A y B)", role: "Uno por motor, con salidas AO1/AO2 y BO1/BO2." },
      { name: "Entradas de control", role: "AIN1, AIN2, PWMA y BIN1, BIN2, PWMB." },
      { name: "STBY", role: "Habilita el chip en alto." },
      { name: "Alimentaciones separadas", role: "VM para los motores (hasta 15 V) y Vcc para la lógica." },
      { name: "Protección térmica y de bajo voltaje", role: "Apaga las salidas para evitar daños." },
    ],
    wiring: {
      board: "Arduino UNO R3",
      steps: [
        "VM a la batería de motores (máximo 15 V); Vcc a 5 V de la placa.",
        "Todas las tierras unidas (GND y PGND con GND de la placa).",
        "AIN1 a D7, AIN2 a D8, PWMA a D5 (pin con PWM).",
        "STBY a 5 V o a un pin para habilitar el driver.",
        "Motor entre AO1 y AO2.",
      ],
    },
    code: {
      lang: "cpp",
      source: "const int AIN1 = 7, AIN2 = 8, PWMA = 5;\n\nvoid motorA(int vel) {           // -255 a 255\n  digitalWrite(AIN1, vel > 0);\n  digitalWrite(AIN2, vel < 0);\n  analogWrite(PWMA, abs(vel));\n}\n\nvoid setup() {\n  pinMode(AIN1, OUTPUT); pinMode(AIN2, OUTPUT); pinMode(PWMA, OUTPUT);\n}\n\nvoid loop() {\n  motorA(150); delay(1000);\n  motorA(-150); delay(1000);\n}",
    },
    calibration: [
      "Busca el PWM mínimo con el que cada motor empieza a girar (zona muerta).",
      "Si un motor es más rápido, compensa con un factor por rueda o usa encoders.",
    ],
    mistakes: [
      ["Los motores no giran.", "STBY en bajo o sin tierra común.", "Pon STBY en alto y une todas las tierras."],
      ["El chip se apaga al arrancar.", "Corriente de arranque o bloqueo por encima del límite.", "Usa motores dentro de 1,2 A promedio y 3,2 A pico, y arranca con rampa."],
      ["Gira al revés.", "Cables del motor intercambiados.", "Invierte los cables o el signo en el código."],
    ],
    limits: ["VM máximo de 15 V.", "1,2 A promedio y 3,2 A pico por canal.", "Las entradas tienen pull-down: sin señal, el motor se detiene."],
    concepts: ["1.3-022", "1.3-023", "1.5-015", "2.2-010", "2.2-015", "2.2-016"],
  },
];

export function getAtlasEntry(id: string): AtlasEntry | undefined {
  return ATLAS.find((a) => a.id === id);
}
