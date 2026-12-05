/**
 * Biblioteca de componentes (FR-15).
 *
 * Regla de esta biblioteca: cada valor numérico viene de un documento del fabricante (o de la
 * documentación oficial de la placa) y lleva su cita: documento y sección. Lo que no se pudo
 * leer en la fuente no se publica; se lista en `notStated` para que el alumno sepa que debe
 * consultarlo en la hoja de datos. No hay pinouts dibujados: se dan los nombres de las
 * señales y, solo cuando la fuente lo muestra, el orden de los pines.
 */

export type ComponentCategory = "placa" | "sensor" | "potencia";

export const COMPONENT_CATEGORIES: readonly ComponentCategory[] = ["placa", "sensor", "potencia"];

export const CATEGORY_LABELS: Record<ComponentCategory, string> = {
  placa: "Placas y módulos",
  sensor: "Sensores",
  potencia: "Drivers de motor",
};

export function isComponentCategory(value: string | undefined): value is ComponentCategory {
  return value !== undefined && (COMPONENT_CATEGORIES as readonly string[]).includes(value);
}

export interface SourceDoc {
  id: string;
  /** Título del documento tal como aparece en la portada. */
  title: string;
  /** Nombre corto para la columna de fuente cuando la ficha cita varios documentos. */
  short: string;
  publisher: string;
  /** Revisión, versión o fecha que figura en el documento. */
  edition: string;
  url: string;
  /** Aclaración sobre la copia consultada, si no es el sitio del fabricante. */
  note?: string;
}

export interface Spec {
  label: string;
  value: string;
  /** id de un SourceDoc de la ficha. */
  source: string;
  /** Sección o tabla del documento donde está el dato. */
  where: string;
  note?: string;
}

export interface Signal {
  name: string;
  role: string;
}

export interface RelatedLink {
  label: string;
  href: string;
}

export interface LibraryComponent {
  id: string;
  name: string;
  /** Fabricante o familia del documento citado. */
  maker: string;
  category: ComponentCategory;
  summary: string;
  /** Datos de la fila del listado: alimentación e interfaz, ya presentes en `specs`. */
  supply: string;
  interface: string;
  tags: string[];
  specs: Spec[];
  signals: Signal[];
  /** Qué dice la fuente del orden físico de los pines. */
  pinOrder: string;
  cautions: string[];
  /** Datos que la ficha no afirma porque no se verificaron en la fuente. */
  notStated: string[];
  sources: SourceDoc[];
  related: RelatedLink[];
}

const ARDUINO_UNO_SPECS: SourceDoc = {
  id: "uno-docs",
  title: "UNO R3 — Tech Specs",
  short: "Tech Specs",
  publisher: "Arduino",
  edition: "Página de documentación consultada el 4 de diciembre de 2026",
  url: "https://docs.arduino.cc/hardware/uno-rev3/",
};

const ARDUINO_UNO_DATASHEET: SourceDoc = {
  id: "uno-datasheet",
  title: "Arduino UNO R3 — Product Reference Manual (SKU A000066)",
  short: "Manual A000066",
  publisher: "Arduino",
  edition: "Revisión 5, modificado el 19/11/2026",
  url: "https://docs.arduino.cc/resources/datasheets/A000066-datasheet.pdf",
};

const ARDUINO_UNO_PINOUT: SourceDoc = {
  id: "uno-pinout",
  title: "Arduino UNO R3 — Full Pinout (A000066)",
  short: "Pinout",
  publisher: "Arduino",
  edition: "Última actualización: 12 de noviembre de 2026",
  url: "https://docs.arduino.cc/resources/pinouts/A000066-full-pinout.pdf",
};

const ARDUINO_CORE_WIRING: SourceDoc = {
  id: "core-wiring",
  title: "ArduinoCore-avr — cores/arduino/wiring.c",
  short: "Núcleo AVR (wiring.c)",
  publisher: "Arduino",
  edition: "Rama master, consultada el 4 de diciembre de 2026",
  url: "https://github.com/arduino/ArduinoCore-avr/blob/master/cores/arduino/wiring.c",
  note: "Código fuente del núcleo que configura los temporizadores al arrancar.",
};

const ARDUINO_ANALOGREAD: SourceDoc = {
  id: "analogread",
  title: "analogRead() — Language Reference",
  short: "analogRead()",
  publisher: "Arduino",
  edition: "Última revisión 05/09/2025",
  url: "https://docs.arduino.cc/language-reference/en/functions/analog-io/analogRead/",
};

const ARDUINO_ANALOGWRITE: SourceDoc = {
  id: "analogwrite",
  title: "analogWrite() — Language Reference",
  short: "analogWrite()",
  publisher: "Arduino",
  edition: "Última revisión 05/09/2025",
  url: "https://docs.arduino.cc/language-reference/en/functions/analog-io/analogWrite/",
};

export const COMPONENTS: readonly LibraryComponent[] = [
  {
    id: "arduino-uno-r3",
    name: "Arduino UNO R3",
    maker: "Arduino",
    category: "placa",
    summary:
      "Placa con microcontrolador ATmega328P. Es la placa de las lecciones: sus E/S trabajan a 5 V y su ADC entrega 0–1023.",
    supply: "E/S a 5 V; entrada nominal 7–12 V",
    interface: "14 E/S digitales, 6 analógicas, UART, I²C, SPI",
    tags: ["microcontrolador", "atmega328p", "arduino", "pwm", "adc", "analogread", "analogwrite"],
    specs: [
      { label: "Microcontrolador", value: "ATmega328P a 16 MHz", source: "uno-docs", where: "Tech Specs: Microcontroller, Clock speed" },
      { label: "E/S digitales", value: "14, de las cuales 6 tienen PWM", source: "uno-docs", where: "Tech Specs: Pins" },
      { label: "Entradas analógicas", value: "6", source: "uno-docs", where: "Tech Specs: Pins" },
      { label: "Voltaje de E/S", value: "5 V", source: "uno-docs", where: "Tech Specs: Power" },
      { label: "Voltaje de entrada (nominal)", value: "7–12 V", source: "uno-docs", where: "Tech Specs: Power" },
      {
        label: "Voltaje en VIN, máximo absoluto",
        value: "20 V; el fabricante no recomienda trabajar cerca de ese valor",
        source: "uno-datasheet",
        where: "2.2 Power Consumption, nota",
      },
      { label: "Pines con PWM", value: "D3, D5, D6, D9, D10 y D11 (marcados con ~)", source: "uno-pinout", where: "Pines digitales; leyenda PWM/Timer" },
      {
        label: "Frecuencia del PWM",
        value: "≈ 977 Hz en D5 y D6; ≈ 490 Hz en D3, D9, D10 y D11",
        source: "core-wiring",
        where: "init(): temporizador 0 en PWM rápido; temporizadores 1 y 2 en fase correcta de 8 bits; divisor 64",
        note: "Calculado, no publicado: 16 MHz / (64 · 256) ≈ 977 Hz en PWM rápido. En fase correcta el contador sube y baja y el periodo casi se duplica. D5 y D6 son los del temporizador 0 porque lo comparten con millis() (nota de analogWrite).",
      },
      { label: "Bus I²C", value: "SDA en A4 y SCL en A5 (repetidos junto a AREF)", source: "uno-datasheet", where: "5.1 JANALOG; 5.2 JDIGITAL" },
      { label: "Puerto serie (USB)", value: "D0 = RX, D1 = TX", source: "uno-pinout", where: "Pines digitales; leyenda Serial" },
      { label: "Corriente DC por pin de E/S", value: "20 mA", source: "uno-docs", where: "Tech Specs: Power" },
      { label: "Memoria", value: "2 KB SRAM, 32 KB flash, 1 KB EEPROM", source: "uno-docs", where: "Tech Specs: Memory" },
      { label: "LED integrado", value: "Pin 13", source: "uno-docs", where: "Tech Specs: Pins" },
      {
        label: "ADC",
        value: "10 bits: 0–1023 entre 0 V y 5 V (≈ 4,9 mV por cuenta)",
        source: "analogread",
        where: "Description",
      },
      {
        label: "analogWrite",
        value: "Ciclo de trabajo de 0 (siempre apagado) a 255 (siempre encendido)",
        source: "analogwrite",
        where: "Parameters",
      },
    ],
    signals: [
      { name: "D0–D13", role: "E/S digitales; seis de ellas pueden generar PWM con analogWrite()" },
      { name: "A0–A5", role: "Entradas analógicas leídas con analogRead(); A4 y A5 son también SDA y SCL del bus I²C" },
      { name: "D0, D1", role: "RX y TX del puerto serie que usa el cable USB" },
      { name: "5V, GND", role: "Alimentación de módulos de 5 V y referencia común" },
    ],
    pinOrder:
      "Los números de pin están serigrafiados en la placa; los que tienen PWM llevan «~». El pinout oficial (PDF) muestra además las funciones de cada pin.",
    cautions: [
      "No pidas más de 20 mA a un pin: un motor nunca va directo a un pin, siempre a través de un driver.",
      "Los pines 5 y 6 pueden dar un ciclo de trabajo mayor al esperado con valores bajos, porque comparten temporizador con millis() y delay() (nota de analogWrite).",
      "Usa siempre GND común entre la placa, los sensores y el driver.",
      "D0 y D1 los usa el puerto serie del USB: si conectas algo ahí, la carga de programas y el monitor serie pueden fallar.",
      "Si usas I²C, A4 y A5 dejan de estar disponibles como entradas analógicas.",
    ],
    notStated: ["Corriente total máxima de la placa"],
    sources: [ARDUINO_UNO_SPECS, ARDUINO_UNO_DATASHEET, ARDUINO_UNO_PINOUT, ARDUINO_CORE_WIRING, ARDUINO_ANALOGREAD, ARDUINO_ANALOGWRITE],
    related: [
      { label: "Lección: El semáforo de tu robot", href: "/lecciones/kids-arduino-semaforo" },
      { label: "Lección: PWM", href: "/lecciones/eng-pwm" },
      { label: "Laboratorio de PWM", href: "/labs/pwm" },
      { label: "Constructor de robots", href: "/robots" },
    ],
  },
  {
    id: "esp32-wroom-32",
    name: "ESP32-WROOM-32",
    maker: "Espressif",
    category: "placa",
    summary:
      "Módulo con el chip ESP32 (Wi-Fi y Bluetooth). Trabaja a 3,3 V: no es intercambiable con un Arduino UNO sin adaptar niveles.",
    supply: "3,0–3,6 V",
    interface: "GPIO, ADC de 12 bits, UART, I²C, SPI, Wi-Fi, Bluetooth",
    tags: ["microcontrolador", "esp32", "wifi", "bluetooth", "3.3v", "adc", "gpio"],
    specs: [
      {
        label: "Alimentación del módulo",
        value: "3,0–3,6 V",
        source: "esp32-wroom",
        where: "Features (Operating voltage/Power supply)",
      },
      {
        label: "Corriente de la fuente externa",
        value: "0,5 A o más",
        source: "esp32-wroom",
        where: "Tabla 13: Recommended Operating Conditions",
      },
      { label: "ADC", value: "SAR de 12 bits, hasta 18 canales", source: "esp32-series", where: "Features (Peripherals)" },
      {
        label: "Pines solo de entrada",
        value: "GPIO34–GPIO39: sin driver de salida ni pull-up/pull-down internos",
        source: "esp32-series",
        where: "Apéndice IO_MUX, notas",
      },
      {
        label: "Nivel alto de entrada (VIH) máximo",
        value: "VDD + 0,3 V",
        source: "esp32-series",
        where: "DC Characteristics (3,3 V, 25 °C)",
        note: "Con VDD = 3,3 V, una señal de 5 V lo supera.",
      },
    ],
    signals: [
      { name: "3V3, GND", role: "Alimentación del módulo" },
      { name: "GPIO", role: "E/S de propósito general; varias tienen funciones especiales al arrancar" },
      { name: "EN", role: "Habilita el chip (reinicio)" },
    ],
    pinOrder:
      "El módulo suele venir soldado en una placa de desarrollo cuyo orden de pines depende del fabricante de esa placa. Usa la serigrafía y el esquema de tu placa.",
    cautions: [
      "No conectes el Echo de un HC-SR04 (5 V) directo a un GPIO: el nivel supera VDD + 0,3 V. Usa un divisor de voltaje o un adaptador de nivel.",
      "GPIO34–39 no pueden manejar un LED ni un driver: solo leen.",
      "Alimenta el módulo con una fuente capaz de dar al menos 0,5 A; los picos del Wi-Fi reinician placas con fuentes débiles.",
    ],
    notStated: [
      "Corriente máxima por GPIO",
      "Qué canales del ADC funcionan con el Wi-Fi activo",
      "Pines de arranque (strapping) y su estado requerido",
    ],
    sources: [
      {
        id: "esp32-wroom",
        title: "ESP32-WROOM-32 Datasheet",
        short: "Hoja del módulo",
        publisher: "Espressif Systems",
        edition: "Versión 3.8",
        url: "https://www.espressif.com/sites/default/files/documentation/esp32-wroom-32_datasheet_en.pdf",
      },
      {
        id: "esp32-series",
        title: "ESP32 Series Datasheet",
        short: "Hoja de la serie ESP32",
        publisher: "Espressif Systems",
        edition: "Versión 5.3",
        url: "https://www.espressif.com/sites/default/files/documentation/esp32_datasheet_en.pdf",
      },
    ],
    related: [{ label: "Laboratorio: divisor de voltaje", href: "/labs/ohm-divisor" }],
  },
  {
    id: "hc-sr04",
    name: "HC-SR04",
    maker: "Módulo genérico (hoja de Elecfreaks)",
    category: "sensor",
    summary:
      "Sensor ultrasónico de distancia: un pulso en Trig dispara ocho ciclos a 40 kHz y Echo queda en alto el tiempo de ida y vuelta del sonido.",
    supply: "5 V DC, 15 mA",
    interface: "Digital: pulso de disparo y pulso de eco",
    tags: ["ultrasonido", "distancia", "eco", "trig", "echo", "40 khz", "sonar"],
    specs: [
      { label: "Alimentación", value: "5 V DC", source: "hcsr04", where: "Electric Parameter" },
      { label: "Corriente de trabajo", value: "15 mA", source: "hcsr04", where: "Electric Parameter" },
      { label: "Rango", value: "2 cm a 400 cm", source: "hcsr04", where: "Product features" },
      { label: "Exactitud", value: "Puede llegar a 3 mm", source: "hcsr04", where: "Product features" },
      { label: "Ángulo de medición", value: "15°", source: "hcsr04", where: "Electric Parameter" },
      { label: "Disparo", value: "Pulso TTL en alto de al menos 10 µs", source: "hcsr04", where: "Product features; Electric Parameter" },
      { label: "Ráfaga", value: "8 ciclos a 40 kHz", source: "hcsr04", where: "Timing diagram" },
      {
        label: "Distancia",
        value: "d = t_alto · 340 m/s / 2; equivale a µs / 58 = cm",
        source: "hcsr04",
        where: "Timing diagram",
        note: "La hoja usa 340 m/s fijo; el laboratorio corrige por temperatura.",
      },
      { label: "Ciclo de medición sugerido", value: "Más de 60 ms", source: "hcsr04", where: "Timing diagram" },
      { label: "Dimensiones", value: "45 × 20 × 15 mm", source: "hcsr04", where: "Electric Parameter" },
    ],
    signals: [
      { name: "Vcc", role: "Alimentación de 5 V" },
      { name: "Trig", role: "Entrada: pulso de disparo" },
      { name: "Echo", role: "Salida: pulso cuya duración es el tiempo de ida y vuelta" },
      { name: "GND", role: "Tierra" },
    ],
    pinOrder:
      "La hoja muestra el orden Vcc, Trig, Echo, GND en el módulo de referencia. Hay clones distintos: confirma con la serigrafía de tu módulo.",
    cautions: [
      "Conecta GND antes que el resto si lo conectas con el circuito energizado (recomendación de la hoja).",
      "El objeto debe tener al menos 0,5 m² y ser lo más liso posible para medir bien.",
      "Echo sale a 5 V: con placas de 3,3 V usa un divisor o adaptador de nivel.",
      "La tabla de la hoja dice «Working Frequency 40Hz»; el texto y el diagrama dicen 40 kHz, que es la frecuencia del ultrasonido.",
    ],
    notStated: ["Tiempo máximo de Echo cuando no hay objeto"],
    sources: [
      {
        id: "hcsr04",
        title: "Ultrasonic Ranging Module HC-SR04",
        short: "Hoja HC-SR04",
        publisher: "Elecfreaks",
        edition: "Hoja de datos sin número de revisión",
        url: "https://cdn.sparkfun.com/datasheets/Sensors/Proximity/HCSR04.pdf",
        note: "Copia alojada por SparkFun.",
      },
    ],
    related: [
      { label: "Lección: sensor ultrasónico", href: "/lecciones/eng-ultrasonido" },
      { label: "Laboratorio de ultrasonido", href: "/labs/ultrasonido" },
      { label: "Osciloscopio: señal de eco", href: "/labs/osciloscopio" },
    ],
  },
  {
    id: "tcrt5000",
    name: "TCRT5000 / TCRT5000L",
    maker: "Vishay",
    category: "sensor",
    summary:
      "Sensor óptico reflectivo: un emisor infrarrojo y un fototransistor en el mismo encapsulado. Base de muchas barras seguidoras de línea.",
    supply: "Emisor: IF máx. 60 mA",
    interface: "Analógica: corriente del fototransistor",
    tags: ["infrarrojo", "ir", "reflectancia", "seguidor de línea", "fototransistor", "optico"],
    specs: [
      { label: "Detector", value: "Fototransistor", source: "tcrt5000", where: "Features" },
      { label: "Longitud de onda del emisor", value: "950 nm", source: "tcrt5000", where: "Features" },
      { label: "Distancia de máxima respuesta", value: "2,5 mm", source: "tcrt5000", where: "Features; Product summary" },
      {
        label: "Rango de operación",
        value: "0,2 mm a 15 mm (corriente relativa > 20 %)",
        source: "tcrt5000",
        where: "Features; Product summary",
      },
      { label: "Filtro de luz diurna", value: "Integrado", source: "tcrt5000", where: "Features" },
      { label: "Emisor: corriente directa máx.", value: "60 mA", source: "tcrt5000", where: "Absolute maximum ratings (input)" },
      { label: "Emisor: voltaje inverso máx.", value: "5 V", source: "tcrt5000", where: "Absolute maximum ratings (input)" },
      {
        label: "Emisor: voltaje directo",
        value: "1,25 V típico, 1,5 V máx. (IF = 60 mA)",
        source: "tcrt5000",
        where: "Basic characteristics (input)",
      },
      { label: "Detector: VCEO máx.", value: "70 V", source: "tcrt5000", where: "Absolute maximum ratings (output)" },
      { label: "Detector: corriente de colector máx.", value: "100 mA", source: "tcrt5000", where: "Absolute maximum ratings (output)" },
      { label: "Dimensiones", value: "10,2 × 5,8 × 7 mm", source: "tcrt5000", where: "Features" },
    ],
    signals: [
      { name: "A, C (emisor)", role: "Ánodo y cátodo del LED infrarrojo" },
      { name: "C, E (detector)", role: "Colector y emisor del fototransistor" },
    ],
    pinOrder:
      "La vista superior de la hoja muestra cuatro terminales marcadas C, A (arriba) y E, C (abajo). Dos se llaman C: no confundas el cátodo del emisor con el colector del detector. Revisa el dibujo de la hoja antes de soldar.",
    cautions: [
      "El LED infrarrojo necesita una resistencia en serie: sin ella la corriente supera los 60 mA.",
      "El sentido de la lectura depende de dónde pongas la resistencia del fototransistor; por eso se calibra blanco y negro.",
      "La luz infrarroja no se ve: usa la cámara de un teléfono para comprobar que el emisor enciende.",
    ],
    notStated: ["Valores de resistencia de un módulo comercial concreto (dependen del fabricante del módulo)"],
    sources: [
      {
        id: "tcrt5000",
        title: "TCRT5000, TCRT5000L — Reflective Optical Sensor with Transistor Output",
        short: "Hoja TCRT5000",
        publisher: "Vishay Semiconductors",
        edition: "Documento 83760, Rev. 1.7, 17-ago-09",
        url: "https://www.vishay.com/docs/83760/tcrt5000.pdf",
      },
    ],
    related: [
      { label: "Laboratorio de reflectancia y calibración", href: "/labs/reflectancia" },
      { label: "Lección: seguir la línea", href: "/lecciones/eng-control-linea" },
      { label: "Lección Kids: Ojos para la línea", href: "/lecciones/kids-sensores" },
    ],
  },
  {
    id: "tcs34725",
    name: "TCS34725",
    maker: "TAOS (ams)",
    category: "sensor",
    summary:
      "Sensor de color RGBC con filtro bloqueador de infrarrojo. Entrega cuatro lecturas de 16 bits (rojo, verde, azul y luz total) por I²C.",
    supply: "VDD 2,7–3,3 V",
    interface: "I²C (dirección 0x29), hasta 400 kHz",
    tags: ["color", "rgb", "rgbc", "i2c", "luz", "tcs3472"],
    specs: [
      {
        label: "Alimentación",
        value: "VDD 2,7 V a 3,3 V (3 V típico)",
        source: "tcs3472",
        where: "Recommended operating conditions (TCS34721, TCS34725)",
      },
      { label: "Bus", value: "I²C, modo rápido hasta 400 kHz", source: "tcs3472", where: "Features" },
      { label: "Dirección I²C", value: "0x29", source: "tcs3472", where: "Available options" },
      { label: "Nivel del bus I²C", value: "VBUS = VDD", source: "tcs3472", where: "Available options" },
      { label: "Conversión", value: "Cuatro ADC integradores de 16 bits (R, G, B y luz total)", source: "tcs3472", where: "Description" },
      { label: "Fotodiodos", value: "Matriz de 3 × 4 con filtros", source: "tcs3472", where: "Description" },
      { label: "Filtro IR", value: "Integrado sobre la matriz", source: "tcs3472", where: "Features" },
      { label: "ID del chip", value: "0x44 (TCS34721 y TCS34725)", source: "tcs3472", where: "ID register" },
    ],
    signals: [
      { name: "VDD, GND", role: "Alimentación del sensor" },
      { name: "SCL, SDA", role: "Reloj y datos del bus I²C" },
      { name: "INT", role: "Salida de interrupción, activa en bajo" },
      { name: "NC", role: "Sin conexión" },
    ],
    pinOrder:
      "El chip es diminuto y casi siempre se usa soldado en un módulo. El orden de pines del módulo depende de su fabricante: sigue la serigrafía.",
    cautions: [
      "El chip trabaja a 3,3 V como máximo recomendado. Con un UNO de 5 V usa un módulo con regulador y adaptación de nivel en I²C.",
      "Existe la variante TCS34727 con la misma dirección pero bus de 1,8 V: revisa cuál tienes.",
      "La lectura depende de la luz ambiente y de la distancia: calibra con las mismas condiciones de la pista.",
    ],
    notStated: ["Tiempos de integración y ganancias concretas (consulta la tabla de registros)"],
    sources: [
      {
        id: "tcs3472",
        title: "TCS3472 Color Light-to-Digital Converter with IR Filter",
        short: "Hoja TCS3472",
        publisher: "Texas Advanced Optoelectronic Solutions (TAOS)",
        edition: "TAOS135, agosto de 2012",
        url: "https://cdn-shop.adafruit.com/datasheets/TCS34725.pdf",
        note: "Copia alojada por Adafruit.",
      },
    ],
    related: [],
  },
  {
    id: "tb6612fng",
    name: "TB6612FNG",
    maker: "Toshiba",
    category: "potencia",
    summary:
      "Driver de dos motores DC con puentes H de MOSFET. Dos entradas por motor eligen el sentido y una entrada PWM regula la velocidad.",
    supply: "VM hasta 15 V máx.; Vcc lógica aparte",
    interface: "Digital: IN1, IN2, PWM y STBY por canal",
    tags: ["motor", "puente h", "h-bridge", "driver", "pwm", "dc", "toshiba"],
    specs: [
      { label: "Voltaje de motor", value: "VM = 15 V máx.", source: "tb6612", where: "Features" },
      { label: "Corriente de salida", value: "1,2 A promedio; 3,2 A pico", source: "tb6612", where: "Features" },
      {
        label: "Resistencia de salida",
        value: "0,5 Ω típica (alto + bajo) con VM ≥ 5 V",
        source: "tb6612",
        where: "Features",
      },
      { label: "Modos", value: "Giro horario, antihorario, freno corto y paro", source: "tb6612", where: "Features" },
      { label: "Ahorro de energía", value: "Modo standby con STBY en bajo", source: "tb6612", where: "Features; H-SW control function" },
      { label: "Protecciones", value: "Apagado térmico y detección de bajo voltaje integrados", source: "tb6612", where: "Features" },
      { label: "Entradas lógicas", value: "VIH ≥ 0,7·Vcc; VIL ≤ 0,3·Vcc", source: "tb6612", where: "Electrical characteristics" },
      { label: "Encapsulado", value: "SSOP24, paso de 0,65 mm", source: "tb6612", where: "Features" },
    ],
    signals: [
      { name: "AIN1, AIN2 / BIN1, BIN2", role: "Sentido de giro del motor A / B" },
      { name: "PWMA / PWMB", role: "Velocidad (PWM) del motor A / B" },
      { name: "AO1, AO2 / BO1, BO2", role: "Salidas hacia los motores" },
      { name: "STBY", role: "En bajo pone el chip en standby; tiene pull-down interno" },
      { name: "VM, PGND", role: "Alimentación y tierra de potencia de los motores" },
      { name: "Vcc, GND", role: "Alimentación y tierra de la lógica" },
    ],
    pinOrder:
      "El chip SSOP24 se usa soldado en un módulo; el orden de los pines del módulo depende de su fabricante. Las entradas tienen resistencias pull-down internas.",
    cautions: [
      "Con IN1 = IN2 = alto el motor frena en corto; con ambos en bajo queda libre (alta impedancia). No son lo mismo.",
      "Pon STBY en alto o el driver no mueve nada.",
      "Une GND de la lógica con PGND/GND de la batería de motores.",
      "El chip es sensible a descargas electrostáticas: manipúlalo por los bordes del módulo.",
    ],
    notStated: [
      "Rangos de operación recomendados de Vcc, VM y frecuencia PWM (la copia consultada no los muestra legibles)",
    ],
    sources: [
      {
        id: "tb6612",
        title: "TB6612FNG — Toshiba Bi-CD Integrated Circuit, Driver IC for Dual DC motor",
        short: "Hoja TB6612FNG",
        publisher: "Toshiba",
        edition: "2007-06-30",
        url: "https://cdn.sparkfun.com/assets/0/1/b/b/3/TB6612FNG.pdf",
        note: "Copia alojada por SparkFun.",
      },
    ],
    related: [
      { label: "Lección: PWM", href: "/lecciones/eng-pwm" },
      { label: "Laboratorio de puente H", href: "/labs/puente-h" },
      { label: "Lección: robot diferencial", href: "/lecciones/eng-robot-diferencial" },
      { label: "Laboratorio de PWM", href: "/labs/pwm" },
    ],
  },
];

/**
 * Tabla de verdad del TB6612FNG (H-SW control function, por canal). «X» = cualquier nivel.
 * Se publica tal como está en la hoja; las pruebas verifican que cubre todas las entradas.
 */
export interface TruthRow {
  in1: "H" | "L" | "X";
  in2: "H" | "L" | "X";
  pwm: "H" | "L" | "X";
  stby: "H" | "L";
  out1: "H" | "L" | "OFF";
  out2: "H" | "L" | "OFF";
  mode: string;
}

export const TB6612_TRUTH_TABLE: readonly TruthRow[] = [
  { in1: "H", in2: "H", pwm: "X", stby: "H", out1: "L", out2: "L", mode: "Freno corto" },
  { in1: "L", in2: "H", pwm: "H", stby: "H", out1: "L", out2: "H", mode: "Antihorario (CCW)" },
  { in1: "L", in2: "H", pwm: "L", stby: "H", out1: "L", out2: "L", mode: "Freno corto" },
  { in1: "H", in2: "L", pwm: "H", stby: "H", out1: "H", out2: "L", mode: "Horario (CW)" },
  { in1: "H", in2: "L", pwm: "L", stby: "H", out1: "L", out2: "L", mode: "Freno corto" },
  { in1: "L", in2: "L", pwm: "H", stby: "H", out1: "OFF", out2: "OFF", mode: "Paro (alta impedancia)" },
  { in1: "X", in2: "X", pwm: "X", stby: "L", out1: "OFF", out2: "OFF", mode: "Standby" },
];

type Level = "H" | "L";

/** Fila de la tabla que corresponde a unas entradas, o null si la hoja no lista esa combinación. */
export function tb6612Row(in1: Level, in2: Level, pwm: Level, stby: Level): TruthRow | null {
  const fits = (want: TruthRow["in1"], got: Level) => want === "X" || want === got;
  return TB6612_TRUTH_TABLE.find((r) => fits(r.in1, in1) && fits(r.in2, in2) && fits(r.pwm, pwm) && r.stby === stby) ?? null;
}

export function getComponent(id: string): LibraryComponent | undefined {
  return COMPONENTS.find((c) => c.id === id);
}

/** Minúsculas y sin acentos, para buscar «electronica» y encontrar «electrónica». */
export function normalizeSearch(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9.²]+/g, " ")
    .trim();
}

function haystack(c: LibraryComponent): string {
  return normalizeSearch(
    [c.name, c.maker, c.summary, c.interface, c.supply, CATEGORY_LABELS[c.category], ...c.tags, ...c.signals.map((s) => s.name)].join(" "),
  );
}

/** Cada palabra de la consulta debe aparecer en la ficha. Consulta vacía = todo. */
export function searchComponents(query: string, category: ComponentCategory | "todas" = "todas"): LibraryComponent[] {
  const words = normalizeSearch(query).split(" ").filter(Boolean);
  return COMPONENTS.filter((c) => {
    if (category !== "todas" && c.category !== category) return false;
    const text = haystack(c);
    return words.every((w) => text.includes(w));
  });
}
