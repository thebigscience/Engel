import type { LessonDefinition } from "@/lib/lessons/types";

/**
 * Engineering · Rescue Line U10 · Competición: telemetría, tiempos, fallos, diseño experimental y
 * portafolio.
 *
 * No resume reglas ni puntajes: cambian cada año y la fuente es el reglamento oficial, que se
 * enlaza. Lo que sí afirma de la página oficial se comprobó el 2026-12-18 (junior.robocup.org).
 * Los números se recalculan en tests/unit/lesson-content-units.test.ts.
 */
export const engCompeticion: LessonDefinition = {
  id: "eng-competicion",
  version: "1.0.0",
  track: "engineering",
  routes: ["line"],
  unit: { route: "line", code: "10" },
  title: "Competición: telemetría, fallos y pruebas controladas",
  subtitle: "Registra lo que hace tu robot, mide sus tiempos, encuentra la causa de un fallo y documenta cada mejora con datos.",
  minutes: 55,
  prerequisites: ["eng-control-linea"],
  competencies: ["eng-telemetria", "eng-experimento", "eng-diagnostico", "eng-robustez"],
  glossary: ["sensor", "umbral", "corriente-de-arranque", "ganancia", "calibracion"],
  practice: "virtual-y-fisica",
  review: { status: "revision-tecnica", notes: "Cálculos verificados por pruebas automáticas. Pendiente de revisión docente." },
  references: [
    { label: "RoboCupJunior — Rescue Line (página oficial)", url: "https://junior.robocup.org/rcj-rescue-line/" },
    { label: "RoboCupJunior — Rescue Line 2027, reglas finales (PDF)", url: "https://junior.robocup.org/wp-content/uploads/2026/11/RCJRescueLine2027-final.pdf" },
    { label: "RoboCupJunior Rescue — documentos y rúbricas", url: "https://rescue.rcj.cloud/documents" },
    { label: "Arduino — Serial.print() y millis()", url: "https://docs.arduino.cc/language-reference/" },
  ],
  steps: [
    {
      id: "objetivo",
      label: "Objetivo",
      title: "De un robot que funciona a uno confiable",
      blocks: [
        {
          kind: "text",
          id: "t-objetivo",
          body: [
            "En la competencia no gana el robot que funcionó una vez en casa, sino el que funciona en una pista que no conoce, con otra luz y con los nervios del día. Para llegar ahí hace falta medir: saber qué hizo el robot, cuánto tardó y por qué falló.",
            "Al terminar podrás registrar telemetría, resumir tiempos de varias pruebas, diagnosticar un fallo con un método ordenado y comparar dos ajustes con una prueba controlada.",
          ],
        },
        {
          kind: "callout",
          id: "co-reglas",
          tone: "fact",
          title: "Las reglas oficiales mandan",
          body: "Las reglas y la forma de puntuar cambian cada año. La fuente es el reglamento oficial de RoboCupJunior Rescue Line (en Referencias están las reglas finales 2027) y lo que publique el comité de tu competencia. Esta lección no lo resume: léelo con tu equipo y con tu coach.",
        },
      ],
    },
    {
      id: "telemetria",
      label: "Telemetría",
      title: "Qué registrar mientras el robot corre",
      blocks: [
        {
          kind: "concept",
          id: "k-telemetria",
          term: "Telemetría",
          definition: "Registro de datos del robot mientras funciona: lecturas de sensores, comandos a los motores, estado del programa y el instante de cada dato.",
          why: "Lo que ves desde fuera (se salió en la curva) no dice la causa. Los datos muestran qué leyó el sensor y qué ordenó el programa justo antes.",
          how: "El microcontrolador envía una línea por ciclo con valores separados por comas (formato CSV) por el puerto serie o la guarda en memoria; después se grafica en una hoja de cálculo.",
          where: "Ajustar la [[ganancia|ganancia]] del controlador, revisar la [[calibracion|calibración]] de los sensores y comparar un intento con otro.",
          example: "Una línea «1520,612,240,180,165,SIGUE» puede ser: tiempo en ms, sensor izquierdo, sensor derecho, PWM izquierdo, PWM derecho y estado.",
          limitation: "Enviar muchos datos tarda: imprimir demasiado en cada ciclo puede hacer más lento el control. Registra lo necesario y mide cuánto dura el ciclo.",
        },
        {
          kind: "code",
          id: "c-telemetria",
          language: "arduino",
          title: "Una línea CSV por ciclo de control",
          purpose: "Registrar tiempo, lecturas y comandos sin bloquear el control, con un periodo fijo de 20 ms.",
          source: `const unsigned long PERIODO = 20;   // ms entre ciclos
unsigned long siguiente = 0;

void setup() {
  Serial.begin(115200);
  Serial.println("t_ms,izq,der,pwm_izq,pwm_der");
}

void loop() {
  unsigned long ahora = millis();
  if (ahora < siguiente) return;      // aún no toca el ciclo
  siguiente = ahora + PERIODO;

  int izq = analogRead(A0);
  int der = analogRead(A1);
  int pwmIzq = 150, pwmDer = 150;     // aquí va tu controlador

  Serial.print(ahora);  Serial.print(',');
  Serial.print(izq);    Serial.print(',');
  Serial.print(der);    Serial.print(',');
  Serial.print(pwmIzq); Serial.print(',');
  Serial.println(pwmDer);
}`,
          lines: [
            { line: 5, explain: "Velocidad alta del puerto serie para que imprimir tarde menos en cada ciclo." },
            { line: 6, explain: "Encabezado: la hoja de cálculo usa esta línea como nombres de columna." },
            { line: 11, explain: "Si no ha pasado el periodo, sale sin esperar: el ciclo no usa delay()." },
            { line: 18, explain: "Cada dato va separado por coma; println termina la línea al final." },
          ],
          io: "Entrada: lecturas de A0 y A1. Salida: una línea CSV cada 20 ms por el puerto serie.",
          pitfalls: ["Imprimir textos largos en cada ciclo alarga el periodo.", "Si los motores no reciben los PWM registrados, el registro engaña: escribe en la línea lo que realmente envías."],
          executionNote: "No se ejecuta en la plataforma. En el Arduino Uno, abre el Monitor Serie a 115200 baudios y copia las líneas a una hoja de cálculo.",
        },
        {
          kind: "multiple-choice",
          id: "q-datos",
          prompt: "Tu robot se sale siempre en la misma curva cerrada. ¿Qué registro te ayuda más a encontrar la causa?",
          options: [
            { id: "sensores-motores", label: "Lecturas de los sensores y PWM de cada motor, con su tiempo, durante la curva", explain: "Correcto. Ves si el sensor dejó de ver la línea, si el controlador corrigió poco o si un motor no respondió." },
            { id: "tiempo-total", label: "El tiempo total de la vuelta", explain: "Dice cuánto tardó, no qué pasó en la curva." },
            { id: "video", label: "Solo un video del robot", explain: "El video ayuda a ubicar el momento, pero no muestra lo que leyó el sensor ni lo que mandó el programa." },
          ],
          correct: ["sensores-motores"],
          competencies: ["eng-telemetria"],
        },
      ],
    },
    {
      id: "tiempos",
      label: "Tiempos",
      title: "Resumir varias pruebas",
      blocks: [
        {
          kind: "text",
          id: "t-tiempos",
          body: [
            "Una sola prueba no basta: el mismo robot da tiempos distintos por la batería, la posición inicial o pequeños deslizamientos. Repite la prueba varias veces y resume con el promedio y con el rango (el mayor menos el menor), que muestra cuánto varía.",
          ],
        },
        {
          kind: "numeric",
          id: "n-promedio",
          prompt: "Cinco vueltas al mismo recorrido tardaron 42.1 s, 40.8 s, 41.5 s, 43.0 s y 41.6 s. ¿Cuál es el tiempo promedio?",
          unit: "s",
          answer: 41.8,
          relTolerance: 0.002,
          misconceptions: [{ value: 209, relTolerance: 0.002, message: "Esa es la suma. El promedio es la suma dividida entre el número de pruebas (5)." }],
          feedback: { correct: "Correcto: 209.0 s ÷ 5 = 41.8 s.", incorrect: "Suma los cinco tiempos y divide entre 5." },
          solution: "(42.1 + 40.8 + 41.5 + 43.0 + 41.6) s ÷ 5 = 209.0 s ÷ 5 = 41.8 s",
          competencies: ["eng-experimento"],
        },
        {
          kind: "numeric",
          id: "n-rango",
          prompt: "Con los mismos cinco tiempos, ¿cuál es el rango (el mayor menos el menor)?",
          unit: "s",
          answer: 2.2,
          relTolerance: 0.01,
          misconceptions: [{ value: 1.2, relTolerance: 0.01, message: "Revisa cuál es el menor: 40.8 s, no 41.5 s." }],
          feedback: { correct: "Correcto: 43.0 s − 40.8 s = 2.2 s.", incorrect: "Busca el tiempo mayor y el menor y réstalos." },
          solution: "Mayor 43.0 s, menor 40.8 s: 43.0 − 40.8 = 2.2 s",
          competencies: ["eng-experimento"],
        },
      ],
    },
    {
      id: "fallos",
      label: "Fallos",
      title: "Diagnosticar con método",
      blocks: [
        {
          kind: "ordering",
          id: "o-diagnostico",
          prompt: "Ordena los pasos para diagnosticar un fallo del robot.",
          items: [
            { id: "reproducir", label: "Reproducir el fallo y anotar cuándo ocurre" },
            { id: "registrar", label: "Registrar telemetría y condiciones (batería, luz, pista)" },
            { id: "hipotesis", label: "Proponer una causa que explique los datos" },
            { id: "cambiar", label: "Cambiar una sola cosa para probar esa causa" },
            { id: "repetir", label: "Repetir la prueba varias veces y comparar" },
            { id: "documentar", label: "Documentar el resultado en la bitácora" },
          ],
          feedback: { correct: "Correcto: primero observar y medir, después cambiar una sola cosa y comprobar.", incorrect: "Antes de cambiar algo hay que reproducir el fallo y tener datos." },
          competencies: ["eng-diagnostico"],
        },
        {
          kind: "matching",
          id: "m-sintomas",
          prompt: "Asocia cada síntoma con la causa que conviene revisar primero.",
          pairs: [
            { id: "sede", left: "Sigue la línea en casa pero no en la sede", right: "Luz distinta: recalibrar el umbral de los sensores" },
            { id: "reinicio", left: "El Arduino se reinicia al arrancar los motores", right: "Caída de voltaje por la corriente de arranque" },
            { id: "deriva", left: "En una recta se desvía siempre hacia el mismo lado", right: "Los motores no giran igual con el mismo PWM" },
            { id: "curva", left: "Se sale solo en las curvas más cerradas", right: "Velocidad alta o corrección insuficiente en la curva" },
          ],
          feedback: { correct: "Correcto. Son puntos de partida: confírmalos con telemetría antes de cambiar el robot.", incorrect: "Piensa qué cambia entre las situaciones: la luz, la corriente, los motores o la geometría de la pista." },
          competencies: ["eng-diagnostico", "eng-robustez"],
        },
        {
          kind: "callout",
          id: "co-arranque",
          tone: "warning",
          title: "Si se reinicia al arrancar",
          body: "La [[corriente-de-arranque|corriente de arranque]] de los motores puede bajar el voltaje de la batería por un instante y reiniciar el microcontrolador. Antes de cambiar el programa, mide el voltaje durante el arranque y revisa las conexiones de alimentación con tu coach.",
        },
      ],
    },
    {
      id: "experimento",
      label: "Experimento",
      title: "Comparar dos ajustes con una prueba controlada",
      blocks: [
        {
          kind: "concept",
          id: "k-experimento",
          term: "Prueba controlada",
          definition: "Comparación en la que solo cambia una variable (la independiente), se mide un resultado (la dependiente) y todo lo demás se mantiene igual (las controladas), con varias repeticiones por condición.",
          why: "Si cambias dos cosas a la vez no sabes cuál produjo la mejora. Si haces una sola prueba, la diferencia puede ser casualidad.",
          how: "Escribe antes qué vas a cambiar, qué vas a medir y cuántas veces; alterna las condiciones (A, B, A, B…) para que el desgaste de la batería afecte a las dos por igual.",
          where: "Elegir entre dos ganancias del controlador, dos velocidades base o dos posiciones del sensor.",
          example: "Variable independiente: ganancia 0.8 o 1.2. Dependiente: vueltas completadas sin salirse. Controladas: misma pista, misma batería cargada, misma posición inicial. Diez intentos por ganancia.",
          limitation: "Con pocas repeticiones, diferencias pequeñas no son concluyentes. Reporta cuántas pruebas hiciste junto con el resultado.",
        },
        {
          kind: "multiple-choice",
          id: "q-control",
          prompt: "Quieres saber si la ganancia 1.2 sigue mejor la línea que la 0.8. ¿Qué plan es una prueba controlada?",
          options: [
            { id: "alternar", label: "Diez intentos con cada ganancia, alternándolas, en la misma pista y con la batería cargada", explain: "Correcto: cambia solo la ganancia, hay repeticiones y alternar reparte el efecto de la batería." },
            { id: "una-vez", label: "Un intento con cada ganancia y me quedo con la que dio mejor tiempo", explain: "Un intento por condición puede ser casualidad: el mismo robot varía entre pruebas." },
            { id: "dos-cambios", label: "Probar la ganancia 1.2 junto con una velocidad base más alta", explain: "Si cambias dos cosas a la vez no sabes cuál produjo la diferencia." },
          ],
          correct: ["alternar"],
          competencies: ["eng-experimento"],
        },
        {
          kind: "numeric",
          id: "n-exito",
          prompt: "Con la ganancia 1.2 el robot completó 7 de 10 vueltas sin salirse. ¿Cuál es su tasa de éxito?",
          unit: "%",
          answer: 70,
          relTolerance: 0.001,
          misconceptions: [{ value: 0.7, relTolerance: 0.01, message: "Esa es la fracción. Para porcentaje multiplica por 100." }],
          feedback: { correct: "Correcto: 7 ÷ 10 × 100 = 70 %.", incorrect: "Divide los éxitos entre los intentos y multiplica por 100." },
          solution: "7 / 10 × 100 = 70 %",
          competencies: ["eng-experimento"],
        },
      ],
    },
    {
      id: "portafolio",
      label: "Portafolio",
      title: "Estrategia y portafolio",
      blocks: [
        {
          kind: "text",
          id: "t-portafolio",
          body: [
            "El portafolio cuenta cómo llegaron a su robot: decisiones de diseño, pruebas con sus datos, fallos y cómo los resolvieron. Sale de la bitácora de ingeniería y de las evidencias que subes en «Mis proyectos», donde tu coach las revisa con la rúbrica.",
            "La documentación que se entrega depende de la competencia. La página oficial de Rescue Line indica que para la competencia internacional los equipos preparan documentación que incluye un video técnico; las rúbricas vigentes están en el sitio de documentos de Rescue (en Referencias).",
          ],
        },
        {
          kind: "open-response",
          id: "o-plan-prueba",
          prompt: "Escribe el plan de una prueba controlada para el robot del simulador (o para uno real, si tu equipo tiene): qué vas a cambiar, qué vas a medir, qué mantienes igual y cuántas repeticiones harás.",
          guidance: [
            "Una sola variable independiente.",
            "Un resultado que se pueda medir (tiempo, vueltas completas, tasa de éxito).",
            "Al menos tres condiciones controladas.",
            "Número de repeticiones por condición y orden en que las harás.",
          ],
          minLength: 80,
          competencies: ["eng-experimento"],
        },
      ],
    },
  ],
};
