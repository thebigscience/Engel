/**
 * Glosario compartido. Cada término tiene una definición breve para Kids y una técnica.
 * Las lecciones lo referencian con [[id|texto]]; el validador comprueba que exista.
 */

export interface GlossaryTerm {
  id: string;
  term: string;
  kids: string;
  technical: string;
  unit?: string;
  /** Lección del motor donde se enseña a fondo. */
  taughtIn?: string;
}

export const GLOSSARY: Record<string, GlossaryTerm> = {
  robot: {
    id: "robot",
    term: "Robot",
    kids: "Máquina que siente lo que pasa a su alrededor, decide qué hacer y se mueve o actúa por su cuenta.",
    technical:
      "Sistema que integra sensores (percepción), un controlador que procesa información y toma decisiones, y actuadores que modifican el entorno o su propia posición, con algún grado de autonomía.",
    taughtIn: "kids-que-es-un-robot",
  },
  sensor: {
    id: "sensor",
    term: "Sensor",
    kids: "Pieza que le sirve al robot para sentir: ver una línea, medir una distancia o detectar un color.",
    technical:
      "Dispositivo que convierte una magnitud física (luz, distancia, aceleración…) en una señal eléctrica que el controlador puede leer.",
    taughtIn: "kids-que-es-un-robot",
  },
  actuador: {
    id: "actuador",
    term: "Actuador",
    kids: "Pieza que hace que el robot actúe: motores que giran ruedas, luces o un brazo que se mueve.",
    technical: "Dispositivo que convierte una señal de control en una acción física: movimiento, fuerza, luz o sonido.",
    taughtIn: "kids-que-es-un-robot",
  },
  controlador: {
    id: "controlador",
    term: "Controlador",
    kids: "El “cerebro” del robot: lee los sensores y decide qué deben hacer los motores.",
    technical:
      "Circuito programable (p. ej. un microcontrolador) que ejecuta el programa: lee entradas, aplica reglas o algoritmos y genera salidas.",
    taughtIn: "kids-que-es-un-robot",
  },
  circuito: {
    id: "circuito",
    term: "Circuito eléctrico",
    kids: "Camino cerrado por el que viaja la electricidad: sale de la pila, pasa por las piezas y regresa a la pila.",
    technical:
      "Conjunto de elementos conectados que forman al menos una trayectoria cerrada por la que puede circular corriente entre los bornes de una fuente.",
    taughtIn: "kids-circuito-cerrado",
  },
  "circuito-abierto": {
    id: "circuito-abierto",
    term: "Circuito abierto",
    kids: "Circuito con el camino cortado (un cable suelto o el interruptor apagado). La electricidad no puede pasar.",
    technical: "Circuito sin trayectoria cerrada entre los bornes de la fuente: la corriente es cero.",
    taughtIn: "kids-circuito-cerrado",
  },
  cortocircuito: {
    id: "cortocircuito",
    term: "Cortocircuito",
    kids: "Cuando la electricidad encuentra un atajo sin pasar por las piezas. La pila se calienta y puede ser peligroso.",
    technical:
      "Conexión de muy baja resistencia entre dos puntos con diferente potencial que desvía la corriente; limitada solo por la resistencia interna de la fuente y los conductores. Puede causar sobrecalentamiento.",
    taughtIn: "kids-circuito-cerrado",
  },
  led: {
    id: "led",
    term: "LED",
    kids: "Luz pequeña que se enciende cuando la electricidad pasa en el sentido correcto. Su pata larga va al lado +.",
    technical:
      "Diodo emisor de luz: conduce de ánodo a cátodo cuando la tensión directa supera su caída característica (Vf); requiere limitar la corriente.",
    taughtIn: "kids-circuito-cerrado",
  },
  polaridad: {
    id: "polaridad",
    term: "Polaridad",
    kids: "Algunas piezas tienen un lado + y un lado −. Si las pones al revés, no funcionan.",
    technical: "Orientación obligatoria de un componente polarizado (diodos, LEDs, capacitores electrolíticos, fuentes) respecto al sentido de la corriente.",
    taughtIn: "kids-circuito-cerrado",
  },
  interruptor: {
    id: "interruptor",
    term: "Interruptor",
    kids: "Pieza que abre o cierra el camino de la electricidad, como una puerta.",
    technical: "Elemento que conecta (cerrado) o desconecta (abierto) mecánicamente dos puntos de un circuito.",
    taughtIn: "kids-circuito-cerrado",
  },
  carga: {
    id: "carga",
    term: "Carga eléctrica",
    kids: "Lo que tiene la electricidad dentro: partículas diminutas que se mueven.",
    technical: "Propiedad de la materia (símbolo Q) responsable de las fuerzas eléctricas. Unidad SI: coulomb (C).",
    unit: "C",
    taughtIn: "eng-ley-de-ohm",
  },
  corriente: {
    id: "corriente",
    term: "Corriente eléctrica",
    kids: "Cuánta electricidad pasa por un cable cada segundo.",
    technical: "Rapidez con que la carga atraviesa una sección del conductor: I = ΔQ / Δt. Unidad: ampere (A = C/s).",
    unit: "A",
    taughtIn: "eng-ley-de-ohm",
  },
  voltaje: {
    id: "voltaje",
    term: "Voltaje (diferencia de potencial)",
    kids: "El empujón que da la pila para que la electricidad se mueva.",
    technical: "Energía por unidad de carga entre dos puntos: V = ΔE / Q. Unidad: volt (V = J/C). Siempre se mide entre dos puntos.",
    unit: "V",
    taughtIn: "eng-ley-de-ohm",
  },
  resistencia: {
    id: "resistencia",
    term: "Resistencia",
    kids: "Lo difícil que es para la electricidad pasar por algo. Una resistencia frena la corriente.",
    technical: "Oposición al paso de corriente: R = V / I. Unidad: ohm (Ω = V/A). También nombra al componente (resistor).",
    unit: "Ω",
    taughtIn: "eng-ley-de-ohm",
  },
  potencia: {
    id: "potencia",
    term: "Potencia eléctrica",
    kids: "Cuánta energía usa algo cada segundo.",
    technical: "Rapidez de transferencia de energía: P = V · I. Unidad: watt (W = J/s).",
    unit: "W",
    taughtIn: "eng-ley-de-ohm",
  },
  ohmico: {
    id: "ohmico",
    term: "Componente óhmico",
    kids: "Pieza en la que la corriente crece igual que el voltaje.",
    technical:
      "Elemento cuya relación V–I es lineal (R constante) en su rango de operación. Los resistores lo son aproximadamente; LEDs, diodos y motores no.",
    taughtIn: "eng-ley-de-ohm",
  },
  datasheet: {
    id: "datasheet",
    term: "Hoja de datos (datasheet)",
    kids: "El manual del fabricante que dice cómo usar una pieza sin dañarla.",
    technical: "Documento del fabricante con especificaciones eléctricas, límites absolutos, pinout y curvas características de un componente.",
  },
  algoritmo: {
    id: "algoritmo",
    term: "Algoritmo",
    kids: "Lista de pasos en orden para lograr algo, como una receta.",
    technical: "Secuencia finita y bien definida de instrucciones que, a partir de unas entradas, produce un resultado en un número finito de pasos.",
    taughtIn: "kids-programa-al-robot",
  },
  programa: {
    id: "programa",
    term: "Programa",
    kids: "Las órdenes que le das al robot, en el orden en que debe hacerlas.",
    technical: "Algoritmo expresado en un lenguaje que una máquina puede ejecutar (bloques, C++, Python…).",
    taughtIn: "kids-programa-al-robot",
  },
  bucle: {
    id: "bucle",
    term: "Bucle (repetición)",
    kids: "Un bloque que hace lo mismo varias veces para que no tengas que repetirlo tú.",
    technical: "Estructura de control que ejecuta un bloque de instrucciones repetidamente: un número fijo de veces (for) o mientras se cumpla una condición (while).",
    taughtIn: "kids-programa-al-robot",
  },
  serie: {
    id: "serie",
    term: "Conexión en serie",
    kids: "Piezas puestas una detrás de otra, en un solo camino.",
    technical: "Elementos conectados uno a continuación de otro, de modo que circula por todos la misma corriente; sus resistencias se suman: Req = R1 + R2 + …",
    taughtIn: "eng-divisor-de-voltaje",
  },
  "divisor-de-voltaje": {
    id: "divisor-de-voltaje",
    term: "Divisor de voltaje",
    kids: "Dos resistencias que reparten el voltaje de la pila.",
    technical: "Dos resistencias en serie cuyo punto medio entrega una fracción del voltaje de entrada: Vout = Vin · R2 / (R1 + R2). Solo es preciso si la carga toma muy poca corriente.",
    unit: "V",
    taughtIn: "eng-divisor-de-voltaje",
  },
  motor: {
    id: "motor",
    term: "Motor",
    kids: "Pieza que convierte la electricidad en giro para mover las ruedas.",
    technical: "Actuador electromecánico que convierte energía eléctrica en rotación; en robots pequeños suele ser de corriente directa con reductor de engranes.",
    taughtIn: "kids-ruedas",
  },
  "puente-h": {
    id: "puente-h",
    term: "Puente H",
    kids: "Cuatro interruptores que dejan que la corriente cruce el motor en un sentido o en el otro, para que gire hacia adelante o hacia atrás.",
    technical:
      "Circuito de cuatro conmutadores en forma de H con la carga en la barra central. Cerrando una diagonal o la otra se invierte la corriente; cerrando los dos inferiores (o los dos superiores) se frena el motor. Cerrar los dos de un mismo lado es un corto.",
    taughtIn: "eng-motores",
  },
  "corriente-de-arranque": {
    id: "corriente-de-arranque",
    term: "Corriente de arranque",
    kids: "La corriente grande que pide un motor justo cuando empieza a girar.",
    technical:
      "Corriente de un motor de CD detenido: sin fuerza contraelectromotriz, solo la limita la resistencia del bobinado, I = V / R. Es la mayor que pide; con el motor atascado se mantiene.",
    unit: "A",
    taughtIn: "eng-motores",
  },
  "tierra-comun": {
    id: "tierra-comun",
    term: "Tierra común",
    kids: "Unir el cable negativo de todas las pilas y placas para que todas midan desde el mismo cero.",
    technical:
      "Conexión entre las referencias (GND) de todas las fuentes y circuitos que intercambian señales. Un nivel lógico es un voltaje medido contra GND: sin referencia compartida, el receptor no puede distinguir H de L.",
    taughtIn: "eng-motores",
  },
  friccion: {
    id: "friccion",
    term: "Fricción",
    kids: "El agarre entre la rueda y el piso. Sin agarre, la rueda patina.",
    technical: "Fuerza que se opone al deslizamiento entre dos superficies en contacto; su valor máximo se modela como μ·N.",
    unit: "N",
    taughtIn: "kids-ruedas",
  },
  pin: {
    id: "pin",
    term: "Pin",
    kids: "Agujerito con número en el Arduino donde se conecta una pieza, como un LED o un botón.",
    technical: "Terminal de la placa conectado a una línea de entrada/salida del microcontrolador; el programa lo identifica por su número y lo configura con pinMode().",
    taughtIn: "kids-arduino-semaforo",
  },
  "salida-digital": {
    id: "salida-digital",
    term: "Salida digital",
    kids: "Pin por el que el Arduino manda: lo enciende o lo apaga, por ejemplo para prender un LED.",
    technical:
      "Pin configurado con pinMode(pin, OUTPUT) que el programa fija en nivel alto (HIGH, el voltaje de la placa: 5 V en un Arduino Uno) o bajo (LOW, 0 V) con digitalWrite(). Su corriente es limitada: un LED necesita resistencia en serie.",
    taughtIn: "kids-arduino-semaforo",
  },
  "entrada-digital": {
    id: "entrada-digital",
    term: "Entrada digital",
    kids: "Pin por el que el Arduino escucha: lee si un botón está apretado o no.",
    technical:
      "Pin configurado como entrada cuyo nivel (HIGH o LOW) se lee con digitalRead(). Con INPUT_PULLUP una resistencia interna lo mantiene en HIGH y un botón conectado a GND lo lleva a LOW al apretarlo.",
    taughtIn: "kids-arduino-semaforo",
  },
  umbral: {
    id: "umbral",
    term: "Umbral",
    kids: "Número frontera: de un lado es una cosa y del otro lado es otra.",
    technical: "Valor de referencia con el que se compara una lectura para convertirla en una decisión binaria (por ejemplo, línea / piso).",
    taughtIn: "kids-sensores",
  },
  pwm: {
    id: "pwm",
    term: "PWM (modulación por ancho de pulso)",
    kids: "Prender y apagar muy rápido para que un motor o una luz reciban «un poco» de energía.",
    technical:
      "Señal digital que alterna entre 0 V y VH con frecuencia fija; la fracción del periodo en alto (ciclo de trabajo D) fija el valor medio D·VH que percibe una carga lenta como un motor.",
    taughtIn: "eng-pwm",
  },
  "ciclo-de-trabajo": {
    id: "ciclo-de-trabajo",
    term: "Ciclo de trabajo",
    kids: "Qué parte del tiempo está prendida la señal.",
    technical: "Fracción D = t_alto / T del periodo en que una señal PWM está en alto; se expresa de 0 a 1 o de 0 % a 100 %.",
    taughtIn: "eng-pwm",
  },
  "tiempo-de-vuelo": {
    id: "tiempo-de-vuelo",
    term: "Tiempo de vuelo",
    kids: "Cuánto tarda un sonido en ir hasta un objeto y regresar.",
    technical:
      "Técnica de medición de distancia: se emite una onda, se mide el tiempo t hasta recibir su eco y se calcula d = c·t/2, con c la velocidad de la onda en el medio.",
    taughtIn: "eng-ultrasonido",
  },
  calibracion: {
    id: "calibracion",
    term: "Calibración",
    kids: "Ajustar un sensor para que mida bien.",
    technical: "Procedimiento que compara las lecturas de un sensor contra valores de referencia conocidos y ajusta las constantes de conversión para reducir el error sistemático.",
  },
  par: {
    id: "par",
    term: "Par (torque)",
    kids: "La fuerza con la que algo hace girar a otra cosa.",
    technical: "Tendencia de una fuerza a producir rotación alrededor de un eje: τ = F·r. En un motor, el par disponible en el eje determina cuánta fuerza puede empujar la rueda.",
    unit: "N·m",
    taughtIn: "eng-engranajes",
  },
  "relacion-de-transmision": {
    id: "relacion-de-transmision",
    term: "Relación de transmisión",
    kids: "Cuántas vueltas da el motor por cada vuelta de la rueda.",
    technical: "Cociente i = N_conducido / N_conductor en una etapa de engranes; divide la velocidad angular y multiplica el par (menos pérdidas). En un tren compuesto, las relaciones se multiplican.",
    taughtIn: "eng-engranajes",
  },
  "robot-diferencial": {
    id: "robot-diferencial",
    term: "Robot diferencial",
    kids: "Robot con dos ruedas que mueve por separado para avanzar y girar.",
    technical:
      "Plataforma con dos ruedas motrices independientes sobre un mismo eje: v = (vR + vL)/2 y ω = (vR − vL)/b, con b la separación entre ruedas. Gira cambiando la diferencia de velocidades.",
    taughtIn: "eng-robot-diferencial",
  },
  ganancia: {
    id: "ganancia",
    term: "Ganancia",
    kids: "Qué tan fuerte reacciona el robot a un error.",
    technical: "Constante que multiplica un término del controlador. En u = Kp·e, Kp convierte el error (cm) en corrección (m/s): más ganancia, corrección más fuerte, y con exceso, oscilación.",
    taughtIn: "eng-control-linea",
  },
  saturacion: {
    id: "saturacion",
    term: "Saturación",
    kids: "Cuando el motor ya no puede ir más rápido aunque se lo pidas.",
    technical: "Recorte de una orden al límite físico del actuador: sat(x) = mín(máx(x, −xmáx), xmáx). Con una rueda saturada, la corrección real es menor que la calculada.",
    taughtIn: "eng-control-linea",
  },
  "maquina-de-estados": {
    id: "maquina-de-estados",
    term: "Máquina de estados",
    kids: "Un plan con pasos con nombre: el robot sabe en qué paso está y cuándo cambiar.",
    technical: "Modelo de un programa como un conjunto finito de estados y transiciones disparadas por condiciones. En un microcontrolador permite acciones largas sin bloquear el bucle principal.",
    taughtIn: "eng-navegacion-laberinto",
  },
  "busqueda-en-profundidad": {
    id: "busqueda-en-profundidad",
    term: "Búsqueda en profundidad (DFS)",
    kids: "Explorar un camino hasta el final y regresar para probar otro.",
    technical: "Recorrido de un grafo que avanza a un vecino no visitado mientras exista y retrocede cuando no quedan. Visita todo lo alcanzable, pero no garantiza caminos mínimos.",
    taughtIn: "eng-navegacion-laberinto",
  },
  "busqueda-en-anchura": {
    id: "busqueda-en-anchura",
    term: "Búsqueda en anchura (BFS)",
    kids: "Revisar primero todo lo que está a un paso, luego a dos pasos, y así.",
    technical: "Recorrido de un grafo por capas de distancia desde el origen con una cola. En un grafo sin pesos, el primer camino que alcanza un nodo es uno de los más cortos.",
    taughtIn: "eng-navegacion-laberinto",
  },
};

export function glossaryTerm(id: string): GlossaryTerm | undefined {
  return GLOSSARY[id];
}

/** Separa un párrafo en texto plano y referencias [[id|texto]]. */
export type RichSegment = { kind: "text"; text: string } | { kind: "term"; id: string; text: string };

const TERM_RE = /\[\[([a-z0-9-]+)\|([^\]]+)\]\]/g;

export function parseRich(paragraph: string): RichSegment[] {
  const out: RichSegment[] = [];
  let last = 0;
  for (const m of paragraph.matchAll(TERM_RE)) {
    const idx = m.index ?? 0;
    if (idx > last) out.push({ kind: "text", text: paragraph.slice(last, idx) });
    out.push({ kind: "term", id: m[1]!, text: m[2]! });
    last = idx + m[0].length;
  }
  if (last < paragraph.length) out.push({ kind: "text", text: paragraph.slice(last) });
  return out;
}

export function termRefs(paragraph: string): string[] {
  return parseRich(paragraph)
    .filter((s): s is Extract<RichSegment, { kind: "term" }> => s.kind === "term")
    .map((s) => s.id);
}
