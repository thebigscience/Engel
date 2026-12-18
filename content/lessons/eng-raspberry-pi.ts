import type { LessonDefinition } from "@/lib/lessons/types";

/**
 * Engineering · Rescue Maze U4 · Raspberry Pi: computadora frente a microcontrolador, GPIO a
 * 3.3 V, cámara y comunicación serial con el microcontrolador.
 *
 * Datos de la Raspberry Pi comprobados el 2026-12-18 en la documentación oficial
 * (raspberrypi.com/documentation: secciones «Inputs», «Outputs», «Pin functions» y «Configure
 * UARTs»). El umbral de entrada del ATmega328P (VIH mínimo 0.6·VCC) es de su hoja de datos.
 * No hay simulador de la Raspberry Pi: los ejercicios son de cálculo y de diseño, y se dice así.
 * Los números se recalculan en tests/unit/lesson-content-units.test.ts.
 */
export const engRaspberryPi: LessonDefinition = {
  id: "eng-raspberry-pi",
  version: "1.0.0",
  track: "engineering",
  routes: ["maze"],
  unit: { route: "maze", code: "4" },
  title: "Raspberry Pi en el robot: GPIO, cámara y serial",
  subtitle: "Reparte el trabajo entre la Raspberry Pi y el microcontrolador, conecta señales de 5 V sin dañar la Pi y diseña los mensajes entre los dos.",
  minutes: 55,
  prerequisites: ["eng-divisor-de-voltaje"],
  competencies: ["eng-sbc", "eng-niveles-logicos", "eng-protocolo-serial", "eng-ohm"],
  glossary: ["pin", "entrada-digital", "salida-digital", "divisor-de-voltaje", "tierra-comun", "led"],
  practice: "virtual-y-fisica",
  review: { status: "revision-tecnica", notes: "Datos de la Raspberry Pi verificados en su documentación oficial; cálculos verificados por pruebas automáticas. Pendiente de revisión docente." },
  references: [
    { label: "Raspberry Pi — Documentación del hardware: entradas, salidas y funciones de los pines GPIO", url: "https://www.raspberrypi.com/documentation/computers/raspberry-pi.html" },
    { label: "Raspberry Pi — Configuración: UART y puerto serie", url: "https://www.raspberrypi.com/documentation/computers/configuration.html" },
    { label: "Microchip — ATmega328P, hoja de datos (características eléctricas)", url: "https://www.microchip.com/en-us/product/ATmega328P" },
    { label: "pySerial — documentación", url: "https://pyserial.readthedocs.io/" },
    { label: "RoboCupJunior — Rescue Maze (página oficial y reglas vigentes)", url: "https://junior.robocup.org/rcj-rescue-maze/" },
  ],
  steps: [
    {
      id: "objetivo",
      label: "Objetivo",
      title: "Dos cerebros en un robot",
      blocks: [
        {
          kind: "text",
          id: "t-objetivo",
          body: [
            "Muchos robots de laberinto combinan una Raspberry Pi, que procesa imágenes de la cámara, con un microcontrolador, que mueve los motores y lee los sensores con tiempos precisos. Los dos se comunican por un cable serial.",
            "Al terminar podrás decidir qué tarea va en cada uno, conectar una señal de 5 V a la Pi sin dañarla, configurar el puerto serie y diseñar mensajes que no se confundan.",
          ],
        },
        {
          kind: "callout",
          id: "co-sin-simulador",
          tone: "limit",
          title: "Esta unidad no simula la Raspberry Pi",
          body: "Aquí no se ejecuta Linux ni Python. Los ejercicios son de cálculo y de diseño; el código se prueba en una Raspberry Pi real con tu coach. La visión de la plataforma usa OpenCV.js en el navegador, que no es lo mismo que ejecutar OpenCV con Python en la Pi.",
        },
      ],
    },
    {
      id: "comparacion",
      label: "Pi o MCU",
      title: "Computadora frente a microcontrolador",
      blocks: [
        {
          kind: "concept",
          id: "k-sbc",
          term: "Computadora de placa única frente a microcontrolador",
          definition: "La Raspberry Pi es una computadora completa en una placa: ejecuta un sistema operativo (Linux), guarda archivos y corre programas en Python. Un microcontrolador (Arduino, ESP32) ejecuta un solo programa directamente sobre el hardware.",
          why: "La Pi tiene memoria y potencia de cálculo para procesar imágenes; el microcontrolador arranca casi al instante y responde con tiempos predecibles, porque no comparte el procesador con un sistema operativo.",
          how: "Se reparte el trabajo: la Pi decide qué ve la cámara y manda un mensaje corto; el microcontrolador ejecuta el control de motores y la lectura de sensores en su ciclo.",
          where: "Detectar víctimas o marcadores con la cámara (Pi) y girar 90° con los encoders o seguir una pared con sensores de distancia (microcontrolador).",
          example: "La Pi detecta una letra en la pared y envía «V,H» por serial; el microcontrolador se detiene y ejecuta la acción que corresponda.",
          limitation: "La Pi se apaga desde el sistema operativo. Cortarle la energía mientras escribe en la tarjeta de memoria puede dañar archivos.",
        },
        {
          kind: "sort",
          id: "s-tareas",
          prompt: "¿Dónde conviene ejecutar cada tarea?",
          bins: [
            { id: "pi", label: "Raspberry Pi" },
            { id: "mcu", label: "Microcontrolador" },
          ],
          items: [
            { id: "imagen", label: "Buscar una letra o un color en la imagen de la cámara", bin: "pi" },
            { id: "pwm", label: "Generar el PWM de los motores en cada ciclo", bin: "mcu" },
            { id: "encoder", label: "Contar pulsos de los encoders sin perder ninguno", bin: "mcu" },
            { id: "registro", label: "Guardar un archivo con el registro completo de la ronda", bin: "pi" },
          ],
          feedback: { correct: "Correcto: procesamiento pesado y archivos en la Pi; tiempos precisos en el microcontrolador.", incorrect: "Piensa qué necesita mucha memoria y qué necesita responder en microsegundos." },
          competencies: ["eng-sbc"],
        },
      ],
    },
    {
      id: "gpio",
      label: "GPIO",
      title: "Los pines GPIO trabajan a 3.3 V",
      blocks: [
        {
          kind: "concept",
          id: "k-gpio",
          term: "GPIO de la Raspberry Pi",
          definition: "Pines de propósito general del conector de 40 pines que se configuran como [[entrada-digital|entrada]] o [[salida-digital|salida]]. Trabajan a 3.3 V y no toleran 5 V.",
          why: "Para leer botones o sensores y encender indicadores desde la Pi. Conocer su voltaje evita el error más caro: dañar el procesador de la placa.",
          how: "La documentación oficial indica que nunca se aplican 5 V directamente a un GPIO. Como salida, un pin entrega hasta unos 16 mA y todos juntos unos 50 mA; los pines de 5 V del conector son solo de alimentación.",
          where: "Un LED indicador, un botón de inicio o la línea de datos que llega de un sensor.",
          example: "Un sensor alimentado a 5 V cuya salida digital sube a 5 V no se conecta directo a un GPIO: necesita un divisor de voltaje o un adaptador de niveles.",
          limitation: "Los valores de corriente cambian según el modelo y la configuración del pin. Un GPIO nunca alimenta un motor: para eso está el driver.",
        },
        {
          kind: "numeric",
          id: "n-led-gpio",
          prompt: "Un GPIO a 3.3 V enciende un LED rojo con caída de 2.0 V a través de una resistencia de 220 Ω. ¿Qué corriente circula?",
          unit: "mA",
          answer: 5.909,
          relTolerance: 0.02,
          misconceptions: [
            { value: 15, relTolerance: 0.02, message: "Usaste 3.3 V completos. La resistencia solo recibe 3.3 V − 2.0 V." },
            { value: 0.005909, relTolerance: 0.02, message: "Ese resultado está en amperes. Multiplica por 1 000 para mA." },
          ],
          feedback: { correct: "Correcto: (3.3 − 2.0) V ÷ 220 Ω ≈ 5.9 mA, por debajo del límite del pin.", incorrect: "Usa la ley de Ohm con el voltaje que queda en la resistencia." },
          solution: "I = (3.3 V − 2.0 V) / 220 Ω = 1.3 V / 220 Ω = 0.00591 A = 5.9 mA",
          competencies: ["eng-ohm"],
        },
        {
          kind: "multiple-choice",
          id: "q-5v",
          prompt: "La salida digital de un módulo alimentado a 5 V llega a 5 V. ¿Cómo la conectas a un GPIO de la Raspberry Pi?",
          options: [
            { id: "adaptar", label: "Con un divisor de voltaje o un adaptador de niveles que la baje a 3.3 V o menos", explain: "Correcto. Así la señal queda dentro de lo que el pin soporta." },
            { id: "directo", label: "Directo: es solo una señal, no alimentación", explain: "La documentación oficial es clara: no se aplican 5 V a un GPIO, aunque sea una señal. Puede dañar el procesador de forma permanente." },
            { id: "resistencia-serie", label: "Con cualquier resistencia en serie", explain: "Una resistencia sola limita la corriente pero no fija el voltaje: el pin seguiría recibiendo más de 3.3 V." },
          ],
          correct: ["adaptar"],
          competencies: ["eng-niveles-logicos"],
        },
      ],
    },
    {
      id: "serial",
      label: "Serial",
      title: "Conectar la Pi con el microcontrolador",
      blocks: [
        {
          kind: "concept",
          id: "k-uart",
          term: "UART (puerto serie)",
          definition: "Comunicación de dos hilos: cada lado transmite por TX y recibe por RX. Se cruzan (TX de uno al RX del otro), comparten [[tierra-comun|tierra]] y usan la misma velocidad en baudios.",
          why: "Es la forma más sencilla de enviar mensajes cortos entre la Pi y el microcontrolador, y el Arduino ya la usa para el Monitor Serie.",
          how: "En el conector de 40 pines, GPIO14 es TX (pin físico 8) y GPIO15 es RX (pin físico 10). Se habilita en raspi-config (Interface Options → Serial Port): se desactiva la consola de inicio de sesión por serie y se activa el puerto. En la Raspberry Pi 5 el UART principal sale por defecto en el conector de depuración; para usar el de los pines 8 y 10 se añade enable_uart=1 en config.txt.",
          where: "La Pi envía lo que detectó la cámara; el microcontrolador responde que recibió el mensaje.",
          example: "Pi TX (GPIO14) → RX del Arduino; Arduino TX → divisor → Pi RX (GPIO15); GND con GND.",
          limitation: "Todos los UART de la Pi trabajan a 3.3 V: conectarlos a un sistema de 5 V sin adaptar niveles la daña.",
        },
        {
          kind: "numeric",
          id: "n-divisor-rx",
          prompt: "El TX de un Arduino Uno sale a 5 V. Para llevarlo al RX de la Pi usas un divisor con 2.2 kΩ arriba (del TX al punto medio) y 3.3 kΩ abajo (del punto medio a GND). ¿Qué voltaje llega al RX?",
          unit: "V",
          answer: 3.0,
          relTolerance: 0.01,
          misconceptions: [
            { value: 2.0, relTolerance: 0.01, message: "Invertiste las resistencias: el voltaje de salida se toma sobre la de abajo, 5 V × 3.3 / (2.2 + 3.3)." },
            { value: 7.5, relTolerance: 0.01, message: "Un divisor nunca da más que su entrada: la fracción es R2 / (R1 + R2), siempre menor que 1." },
          ],
          feedback: { correct: "Correcto: 5 V × 3.3 kΩ ÷ 5.5 kΩ = 3.0 V, por debajo de 3.3 V.", incorrect: "Usa Vout = Vin · R2 / (R1 + R2), con R2 la resistencia que va a GND." },
          solution: "Vout = 5 V × 3.3 kΩ / (2.2 kΩ + 3.3 kΩ) = 5 V × 0.6 = 3.0 V",
          competencies: ["eng-niveles-logicos"],
        },
        {
          kind: "multiple-choice",
          id: "q-tx-pi",
          prompt: "En sentido contrario, el TX de la Pi (3.3 V) va al RX del Arduino Uno a 5 V. La hoja de datos del ATmega328P pide al menos 0.6 × VCC = 3.0 V para leer un 1. ¿Qué concluyes?",
          options: [
            { id: "poco-margen", label: "Suele leerse como 1, pero con solo 0.3 V de margen: un adaptador de niveles es más confiable", explain: "Correcto. 3.3 V supera 3.0 V, pero el ruido o un cable largo pueden bastar para un error." },
            { id: "imposible", label: "No funciona nunca: 3.3 V es menos que 5 V", explain: "Para leer un 1 no se necesitan 5 V, sino superar el umbral de entrada (3.0 V con VCC = 5 V)." },
            { id: "dana", label: "Daña al Arduino", explain: "3.3 V está dentro de lo que acepta una entrada alimentada a 5 V; el riesgo es leer mal, no dañarla." },
          ],
          correct: ["poco-margen"],
          competencies: ["eng-niveles-logicos"],
        },
      ],
    },
    {
      id: "camara",
      label: "Cámara",
      title: "De la cámara a una decisión",
      blocks: [
        {
          kind: "text",
          id: "t-camara",
          body: [
            "El módulo de cámara se conecta con un cable plano al conector de cámara de la Pi. Un programa en Python captura cada imagen, la procesa (por ejemplo, con OpenCV) y decide si hay algo que reportar.",
            "Lo que importa para el robot es cuánto tarda cada imagen en procesarse: mientras la Pi analiza una imagen, el robot sigue moviéndose.",
          ],
        },
        {
          kind: "numeric",
          id: "n-fps",
          prompt: "Procesar cada imagen tarda 80 ms. ¿Cuántas imágenes por segundo puedes analizar, como máximo?",
          unit: "imágenes/s",
          answer: 12.5,
          relTolerance: 0.01,
          misconceptions: [{ value: 0.08, relTolerance: 0.01, message: "Ese es el tiempo en segundos. Las imágenes por segundo son 1 ÷ 0.08 s." }],
          feedback: { correct: "Correcto: 1 s ÷ 0.080 s = 12.5 imágenes por segundo.", incorrect: "Convierte 80 ms a segundos y calcula cuántas caben en 1 s." },
          solution: "80 ms = 0.080 s; 1 s ÷ 0.080 s = 12.5 imágenes/s",
          competencies: ["eng-sbc"],
        },
        {
          kind: "numeric",
          id: "n-avance",
          prompt: "El robot avanza a 0.20 m/s. ¿Cuántos centímetros recorre mientras se procesa una imagen de 80 ms?",
          unit: "cm",
          answer: 1.6,
          relTolerance: 0.01,
          misconceptions: [{ value: 16, relTolerance: 0.01, message: "Revisa la conversión: 0.20 m/s × 0.080 s = 0.016 m, que son 1.6 cm." }],
          feedback: { correct: "Correcto: 0.20 m/s × 0.080 s = 0.016 m = 1.6 cm.", incorrect: "Distancia = velocidad × tiempo, con el tiempo en segundos." },
          solution: "d = v·t = 0.20 m/s × 0.080 s = 0.016 m = 1.6 cm",
          competencies: ["eng-sbc"],
        },
      ],
    },
    {
      id: "protocolo",
      label: "Protocolo",
      title: "Un protocolo que no se confunda",
      blocks: [
        {
          kind: "text",
          id: "t-protocolo",
          body: [
            "Por el cable llegan bytes, no mensajes. Si la Pi envía «V,H» y luego «V,S», el microcontrolador podría leer «V,HV,S». Un protocolo define dónde empieza y termina cada mensaje, qué significa cada campo y qué responde el otro lado.",
            "Un formato sencillo: cada mensaje empieza con «<», termina con «>» y el microcontrolador contesta «OK» al recibirlo completo. Si no llega la respuesta a tiempo, la Pi lo reenvía.",
          ],
        },
        {
          kind: "code",
          id: "c-pyserial",
          language: "python",
          title: "La Pi envía un mensaje y espera la confirmación",
          purpose: "Enviar un mensaje delimitado y reintentar si el microcontrolador no confirma.",
          source: `import serial

puerto = serial.Serial("/dev/serial0", 115200, timeout=0.2)

def enviar(mensaje, intentos=3):
    trama = ("<" + mensaje + ">").encode("ascii")
    for _ in range(intentos):
        puerto.write(trama)
        respuesta = puerto.readline().decode("ascii", "ignore").strip()
        if respuesta == "OK":
            return True
    return False

if not enviar("V,H"):
    print("Sin confirmación: revisa cables, tierra común y baudios")`,
          lines: [
            { line: 3, explain: "Abre el puerto serie principal a 115200 baudios; readline espera como máximo 0.2 s." },
            { line: 6, explain: "Delimita el mensaje con < y > para que el receptor sepa dónde empieza y dónde acaba." },
            { line: 9, explain: "Lee la respuesta hasta el salto de línea; ignora bytes que no sean texto." },
            { line: 12, explain: "Tras varios intentos sin «OK», avisa en lugar de seguir como si hubiera llegado." },
          ],
          io: "Entrada: el mensaje a enviar. Salida: True si el microcontrolador respondió OK.",
          pitfalls: ["Las dos placas deben usar la misma velocidad en baudios.", "Si la consola de Linux sigue usando el puerto serie, sus mensajes se mezclan con los tuyos."],
          executionNote: "No se ejecuta en la plataforma. Requiere una Raspberry Pi con el puerto serie habilitado y la biblioteca pyserial; del otro lado, un programa que conteste «OK».",
        },
        {
          kind: "ordering",
          id: "o-pipeline",
          prompt: "Ordena el recorrido de una detección, de la cámara al motor.",
          items: [
            { id: "capturar", label: "La Pi captura una imagen" },
            { id: "detectar", label: "La Pi busca el marcador en la imagen" },
            { id: "enviar", label: "La Pi envía «<V,H>» por serial" },
            { id: "confirmar", label: "El microcontrolador recibe el mensaje completo y responde OK" },
            { id: "actuar", label: "El microcontrolador detiene los motores y ejecuta la acción" },
          ],
          feedback: { correct: "Correcto: percibir, decidir, comunicar, confirmar y actuar.", incorrect: "Empieza por la imagen y termina en los motores; la confirmación va antes de actuar." },
          competencies: ["eng-protocolo-serial"],
        },
        {
          kind: "open-response",
          id: "o-mensajes",
          prompt: "Diseña los mensajes entre tu Raspberry Pi y tu microcontrolador: qué envía cada uno, con qué formato y qué pasa si un mensaje no llega.",
          guidance: [
            "Lista de mensajes con su significado.",
            "Delimitadores de inicio y fin.",
            "Respuesta de confirmación y número de reintentos.",
            "Qué hace el robot si la Pi deja de responder.",
          ],
          minLength: 80,
          competencies: ["eng-protocolo-serial"],
        },
      ],
    },
  ],
};
