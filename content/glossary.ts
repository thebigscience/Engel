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
