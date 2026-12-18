import type { LessonDefinition } from "@/lib/lessons/types";

/**
 * Kids · Unidad 3 · Tu primer Arduino: pines, entradas y salidas, lectura digital, LED y botón.
 * El alumno programa con bloques el loop() de un semáforo (tres LEDs en pines de salida) y
 * después hace que el verde espere al botón del peatón (pin de entrada). Las reglas del
 * semáforo son de la maqueta (orden y duraciones mínimas), no de un reglamento de tránsito.
 */
const TRAFFIC_NOTE =
  "Simulación de la maqueta: encender o apagar un LED no tarda nada; solo «Esperar» hace pasar el tiempo. El botón no rebota y un solo peatón lo aprieta una vez. Un semáforo de calle de verdad lo controla otro equipo, con reglas oficiales.";

export const kidsArduinoSemaforo: LessonDefinition = {
  id: "kids-arduino-semaforo",
  version: "1.0.0",
  track: "kids",
  routes: ["kids"],
  unit: { route: "kids", code: "3" },
  title: "El semáforo de tu robot",
  subtitle: "Tu primer Arduino: pines de entrada y de salida.",
  minutes: 18,
  prerequisites: ["kids-circuito-cerrado", "kids-programa-al-robot"],
  competencies: ["kids-pines", "kids-programa-arduino", "kids-entrada"],
  glossary: ["pin", "salida-digital", "entrada-digital"],
  practice: "virtual",
  review: { status: "revision-tecnica", notes: "Metas resolubles verificadas por pruebas automáticas con el modelo. Pendiente de prueba con alumnos." },
  references: [],
  steps: [
    {
      id: "mision",
      label: "Misión",
      title: "Tu misión",
      blocks: [
        {
          kind: "mission",
          id: "m-semaforo",
          question: "En la maqueta de tu robot hay un cruce de calles. ¿Programas un semáforo para que todos crucen seguros?",
          illustration: "traffic-light",
          companionLine: "Un Arduino será el cerebro del semáforo. ¡Tú le das las órdenes!",
        },
      ],
    },
    {
      id: "piezas",
      label: "Piezas",
      title: "Conoce las piezas",
      blocks: [
        {
          kind: "component-cards",
          id: "c-piezas",
          prompt: "Toca cada pieza.",
          cards: [
            { id: "arduino", name: "Arduino", illustration: "card-controller", role: "Piensa", detail: "Sigue tu programa, una orden tras otra, muy rápido." },
            { id: "led", name: "LED", illustration: "card-led", role: "Da luz", detail: "Se enciende cuando el Arduino le manda electricidad." },
            { id: "boton", name: "Botón", illustration: "card-switch", role: "Avisa", detail: "Cuando lo aprietas, el Arduino lo puede leer." },
            { id: "resistencia", name: "Resistencia", illustration: "card-resistor", role: "Protege", detail: "Cada LED lleva la suya para no dañarse." },
          ],
        },
      ],
    },
    {
      id: "pines",
      label: "Pines",
      title: "Entradas y salidas",
      blocks: [
        {
          kind: "text",
          id: "t-pines",
          body: [
            "El Arduino tiene [[pin|pines]]: agujeritos con número donde se conectan las piezas.",
            "Por un pin de [[salida-digital|salida]] el Arduino manda: enciende o apaga un LED. Por un pin de [[entrada-digital|entrada]] el Arduino escucha: lee si un botón está apretado.",
          ],
        },
        {
          kind: "matching",
          id: "mt-pines",
          prompt: "Une cada pieza con lo que hace su pin.",
          pairs: [
            { id: "led", left: "LED", right: "Salida: el Arduino le manda dar luz", illustration: "card-led" },
            { id: "motor", left: "Motor", right: "Salida: el Arduino le manda girar", illustration: "card-motor" },
            { id: "boton", left: "Botón", right: "Entrada: el Arduino le pregunta si lo aprietan", illustration: "card-switch" },
            { id: "sensor", left: "Sensor", right: "Entrada: el Arduino le pregunta qué mide", illustration: "card-sensor" },
          ],
          feedback: {
            correct: "¡Eso! Los que hacen algo van en salidas; los que avisan, en entradas.",
            incorrect: "Pregúntate: ¿el Arduino le manda algo o le pregunta algo?",
          },
          competencies: ["kids-pines"],
        },
      ],
    },
    {
      id: "ciclo",
      label: "Semáforo",
      title: "Programa el semáforo",
      blocks: [
        {
          kind: "text",
          id: "t-loop",
          body: ["El programa de un Arduino vive dentro de un [[bucle|bucle]] llamado loop: cuando llega al final, empieza otra vez, para siempre."],
        },
        {
          kind: "prediction",
          id: "p-dos-luces",
          prompt: "Enciendes el verde y después el amarillo, sin apagar el verde. ¿Qué pasa?",
          options: [
            { id: "dos", label: "Quedan las dos luces encendidas" },
            { id: "solo", label: "El verde se apaga solo" },
            { id: "nada", label: "No se enciende el amarillo" },
          ],
          expected: "dos",
          reveal: "Encender una luz no apaga las otras: cada LED hace solo lo que le mandas. Por eso hay bloques para apagar.",
        },
        {
          kind: "interactive",
          id: "i-ciclo",
          interactive: "kids-traffic-light",
          config: { mode: "ciclo" },
          instructions: "Arma un semáforo que se repita: verde, amarillo y rojo. Cada luz necesita un «Esperar» para que se vea.",
          goal: "Verde y rojo duran al menos 2 s, el amarillo de 1 a 2 s, y nunca hay dos luces a la vez.",
          modelNote: TRAFFIC_NOTE,
          competencies: ["kids-programa-arduino"],
          hints: [
            "Empieza con «Encender verde» y «Esperar 3 s».",
            "Antes de encender el amarillo, apaga el verde.",
            "Uno que funciona: encender verde, esperar 3 s, apagar verde, encender amarillo, esperar 1 s, apagar amarillo, encender rojo, esperar 3 s, apagar rojo.",
          ],
        },
      ],
    },
    {
      id: "peaton",
      label: "Botón",
      title: "El botón del peatón",
      blocks: [
        {
          kind: "text",
          id: "t-boton",
          body: ["Ahora el verde no tiene un tiempo fijo: dura hasta que alguien aprieta el botón para cruzar. El Arduino lee el botón por un pin de entrada."],
        },
        {
          kind: "interactive",
          id: "i-peaton",
          interactive: "kids-traffic-light",
          config: { mode: "peaton", pressAt: 5, startWith: "ciclo" },
          instructions: "Tu semáforo de antes ya está aquí. Cambia el «Esperar 3 s» del verde por «Esperar el botón».",
          goal: "El verde dura hasta que aprietan el botón; luego vienen el amarillo y el rojo.",
          modelNote: TRAFFIC_NOTE,
          competencies: ["kids-entrada"],
          hints: [
            "Quita el «Esperar 3 s» que va justo después de «Encender verde».",
            "Al quitarlo, el lugar queda marcado: toca «Esperar el botón» y entra ahí.",
          ],
        },
      ],
    },
    {
      id: "comprueba",
      label: "Comprueba",
      title: "¿Lo entendiste?",
      blocks: [
        {
          kind: "multiple-choice",
          id: "q-salida",
          prompt: "¿Por qué clase de pin enciende el Arduino un LED?",
          options: [
            { id: "salida", label: "Por un pin de salida", explain: "¡Sí! Por la salida el Arduino manda." },
            { id: "entrada", label: "Por un pin de entrada", explain: "Por la entrada el Arduino escucha, por ejemplo un botón." },
            { id: "solo", label: "El LED se enciende solo", explain: "El LED necesita que el Arduino le mande electricidad." },
          ],
          correct: ["salida"],
          competencies: ["kids-pines"],
        },
        {
          kind: "multiple-choice",
          id: "q-sin-esperar",
          prompt: "Quitas todos los bloques «Esperar». ¿Qué pasa con el semáforo?",
          options: [
            { id: "rapido", label: "Cambia tan rápido que tus ojos no alcanzan a ver los cambios", explain: "¡Correcto! El Arduino da muchísimas órdenes cada segundo. Sin «Esperar», cada luz dura un instante." },
            { id: "igual", label: "Funciona igual", explain: "Sin esperar, cada luz dura casi nada. Pruébalo en el simulador." },
            { id: "roto", label: "El Arduino se descompone", explain: "No se rompe: solo hace muy rápido lo que le pediste." },
          ],
          correct: ["rapido"],
          competencies: ["kids-programa-arduino"],
        },
        {
          kind: "multiple-choice",
          id: "q-espera-boton",
          prompt: "¿Qué hace el Arduino mientras espera el botón?",
          options: [
            { id: "lee", label: "Lee el pin del botón una y otra vez", explain: "¡Eso! Pregunta sin parar hasta que el botón está apretado." },
            { id: "apaga", label: "Se apaga hasta que lo aprietan", explain: "Sigue encendido: el verde no se apaga mientras espera." },
            { id: "cambia", label: "Cambia al amarillo", explain: "El amarillo viene después de que aprietan el botón." },
          ],
          correct: ["lee"],
          competencies: ["kids-entrada"],
        },
      ],
    },
    {
      id: "robot",
      label: "Tu robot",
      title: "Si tienes un Arduino (opcional)",
      blocks: [
        {
          kind: "callout",
          id: "co-adulto",
          tone: "safety",
          title: "Solo si tienes una placa, con un adulto",
          body: "No necesitas una placa: tu semáforo ya funciona en el simulador. Si un día armas el circuito, hazlo con la placa desconectada y pide a un adulto que lo revise antes de conectar el cable USB.",
        },
        {
          kind: "robot-link",
          id: "r-arduino",
          title: "¡Programaste tu primer Arduino!",
          body: "En la placa, cada LED va a un pin con su resistencia y el botón va a otro pin. Tus bloques también se pueden escribir en código de Arduino: regresa al paso del botón y abre «Para curiosos» para verlo.",
        },
      ],
    },
  ],
};
