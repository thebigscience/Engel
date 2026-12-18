/**
 * Ejemplos con dibujos de los 98 conceptos Kids (VisualExampleBlock).
 *
 * Cada ejemplo cuenta una situación del robot en dos o tres cuadros. Los cuadros con `set` los
 * dibuja el modelo del simulador con esos valores y `{salida}` se sustituye por lo que calcula;
 * los cuadros con `illustration` usan el catálogo de ilustraciones y no citan números. Los
 * números de un texto que no van entre llaves son valores de controles fijados en `set`.
 * tests/unit/kids-visual-examples.test.ts comprueba cada ejemplo.
 */
import type { VisualExampleBlock } from "@/lib/lessons/types";

type Example = Omit<VisualExampleBlock, "kind" | "id">;
const T = "Mira un ejemplo";

export const KIDS_EXAMPLES: Readonly<Record<string, Example>> = {
  // 1.1 Robots
  "1.1-001": {
    title: T,
    model: "k-robot-or-not",
    frames: [
      { set: { i0: 0 }, caption: "La aspiradora que esquiva muebles es un robot: mide, decide con su programa y se mueve sola." },
      { set: { i0: 0, i4: 1 }, caption: "El carrito a control remoto no: una persona decide cada movimiento." },
      { set: { i0: 0, i4: 1, i5: 0 }, caption: "El vehículo de Marte sí: usa sus sensores para avanzar sin chocar." },
    ],
  },
  "1.1-002": {
    title: T,
    model: "k-robot-parts",
    frames: [
      { set: { part: 0 }, caption: "{sel}: {desc}" },
      { set: { part: 1 }, caption: "{sel}: {desc}" },
      { set: { part: 2 }, caption: "{sel}: {desc}" },
    ],
  },
  "1.1-008": {
    title: T,
    model: "k-robot-uses",
    frames: [
      { set: { i0: 0 }, caption: "El brazo que suelda carrocerías trabaja en una fábrica: repite la misma soldadura miles de veces." },
      { set: { i0: 0, i3: 3 }, caption: "La aspiradora robot trabaja en casa." },
      { set: { i0: 0, i3: 3, i2: 2 }, caption: "El explorador de Marte trabaja en el espacio, donde no pueden ir personas." },
    ],
  },
  "1.1-004": {
    title: T,
    model: "k-sense-think-act",
    frames: [
      { set: { i0: 0 }, caption: "El sensor ultrasónico siente: mide a qué distancia está la pared." },
      { set: { i0: 0, i2: 1 }, caption: "El Arduino piensa: su programa decide qué hacer." },
      { set: { i0: 0, i2: 1, i1: 2 }, caption: "El motor actúa: hace girar la rueda." },
    ],
  },
  "1.1-005": {
    title: T,
    model: "motor-load",
    base: { load: 2 },
    frames: [
      { set: { V: 3 }, caption: "Con 3 V, el motor de tu robot da {rpm} vueltas por minuto." },
      { set: { V: 6 }, caption: "Con 6 V da {rpm}: más voltaje, más rapidez." },
    ],
  },
  "1.1-006": {
    title: T,
    frames: [
      { illustration: "card-sensor", caption: "El sensor mide y le manda el dato a la placa: «la pared está a 30 cm»." },
      { illustration: "card-controller", caption: "La placa Arduino es el controlador: compara el dato con lo que dice su programa y decide." },
      { illustration: "card-motor", caption: "Luego le ordena al motor qué hacer. Sin controlador, el sensor y el motor no se entienden." },
    ],
  },
  "1.1-007": {
    title: T,
    frames: [
      { illustration: "card-sensor", caption: "Sensor: «hay una pared a 10 cm»." },
      { illustration: "card-controller", caption: "Controlador: «está muy cerca»." },
      { illustration: "card-motor", caption: "Motores: «detente». Nadie lo maneja: lo decide su programa." },
    ],
  },
  "1.1-003": {
    title: T,
    model: "open-closed",
    frames: [
      { set: { mode: 0 }, caption: "Si solo cuenta el tiempo y no mira la línea, termina a {dev} cm del camino." },
      { set: { mode: 1 }, caption: "Si corrige con su sensor, termina a solo {dev} cm." },
    ],
  },

  // 1.2 Mecánica
  "1.2-002": {
    title: T,
    model: "wheel-speed",
    frames: [
      { set: { d: 6.5 }, caption: "Una rueda de 6.5 cm avanza {perTurn} cm en cada vuelta." },
      { set: { d: 4 }, caption: "Una rueda de 4 cm solo avanza {perTurn} cm por vuelta." },
    ],
  },
  "1.2-003": {
    title: T,
    model: "axle-coupling",
    base: { turns: 3 },
    frames: [
      { set: { fixed: 1 }, caption: "Rueda apretada al eje: el motor da 3 vueltas, la rueda da {wheelTurns} y el robot avanza {dist} cm." },
      { set: { fixed: 0 }, caption: "Rueda floja: el eje gira por dentro, la rueda da {wheelTurns} vueltas y el robot avanza {dist} cm." },
    ],
  },
  "1.2-007": {
    title: T,
    model: "diff-wheels",
    frames: [
      { set: { vl: 50, vr: 50 }, caption: "Dos ruedas con motor y una rueda loca al frente: el robot {kind}." },
      { set: { vl: 50, vr: 20 }, caption: "La rueda loca no tiene motor: gira sola hacia donde la llevan las otras dos. Ahora el robot {kind}." },
    ],
  },
  "1.2-013": {
    title: T,
    model: "diff-wheels",
    frames: [
      { set: { vl: 50, vr: 50 }, caption: "Las dos ruedas a la misma rapidez: el robot {kind}." },
      { set: { vl: 50, vr: -50 }, caption: "Una rueda adelante y la otra atrás: el robot {kind}." },
    ],
  },
  "1.2-004": {
    title: T,
    model: "motor-load",
    base: { V: 3 },
    frames: [
      { set: { load: 0 }, caption: "Sin carga, el motor gira a {rpm} vueltas por minuto." },
      { set: { load: 4 }, caption: "Con carga baja a {rpm} vueltas por minuto y la corriente sube a {I} A." },
    ],
  },
  "1.2-005": {
    title: T,
    model: "gear-pair",
    frames: [
      { set: { z1: 12, z2: 12 }, caption: "Engranes iguales: la rueda gira a {rpmOut} rpm. ¿Sube la rampa? {climbs}." },
      { set: { z1: 12, z2: 36 }, caption: "De 12 a 36 dientes: gira a {rpmOut} rpm, pero con el triple de fuerza. ¿Sube? {climbs}." },
    ],
  },
  "1.2-006": {
    title: T,
    model: "tt-gearbox",
    frames: [
      { set: { ratio: 1 }, caption: "Sin caja de engranes: {rpmOut} rpm y solo {tauOut} N·cm de fuerza." },
      { set: { ratio: 48 }, caption: "Con la caja 48 a 1 del motor TT: {rpmOut} rpm y {tauOut} N·cm." },
    ],
  },
  "1.2-011": {
    title: T,
    model: "lever-torque",
    base: { F: 2, need: 12 },
    frames: [
      { set: { r: 4 }, caption: "La carga necesita 12 N·cm. Empujar con 2 N a 4 cm del eje da {tau} N·cm: {turns}." },
      { set: { r: 8 }, caption: "La misma fuerza a 8 cm da {tau} N·cm: {turns}." },
    ],
  },
  "1.2-009": {
    title: T,
    model: "push-force",
    base: { F: 1 },
    frames: [
      { set: { m: 0.8 }, caption: "Un robot de 0.8 kg empujado con 1 N avanza {d2} m en 2 segundos." },
      { set: { m: 1.6 }, caption: "Con 1.6 kg y la misma fuerza solo avanza {d2} m." },
    ],
  },
  "1.2-008": {
    title: T,
    model: "ramp-grip",
    base: { angle: 20 },
    frames: [
      { set: { mu: 0.9 }, caption: "Sobre tapete, las llantas de hule suben rampas de hasta {limit}°. Resultado en esta de 20°: {climbs}." },
      { set: { mu: 0.2 }, caption: "Sobre piso encerado, solo hasta {limit}°. Resultado en la de 20°: {climbs}." },
    ],
  },
  "1.2-010": {
    title: T,
    model: "speed-track",
    base: { L: 100 },
    frames: [
      { set: { v: 10 }, caption: "A 10 cm/s, la pista de 100 cm tarda {t} s." },
      { set: { v: 25 }, caption: "A 25 cm/s tarda solo {t} s: más rápido, menos tiempo." },
    ],
  },
  "1.2-001": {
    title: T,
    model: "tip-over",
    base: { angle: 20 },
    frames: [
      { set: { x: 2 }, caption: "Batería cerca de la rueda de atrás: aguanta rampas de hasta {crit}°. En una de 20°: {tips}." },
      { set: { x: 4 }, caption: "Batería más adelante, bien adentro de la base: hasta {crit}°. En la de 20°: {tips}." },
    ],
  },
  "1.2-012": {
    title: T,
    model: "tip-over",
    base: { angle: 25 },
    frames: [
      { set: { h: 4 }, caption: "Batería abajo, cerca de las ruedas: aguanta hasta {crit}°. En la rampa de 25°: {tips}." },
      { set: { h: 8 }, caption: "Batería arriba: solo {crit}°. En la de 25°: {tips}." },
    ],
  },
  "1.2-014": {
    title: T,
    model: "ir-reflect",
    frames: [
      { set: { h: 0.5 }, caption: "Casi pegado al piso (0.5 mm) regresa solo {light} % de la luz." },
      { set: { h: 2.5 }, caption: "A 2.5 mm regresa {light} %." },
      { set: { h: 12 }, caption: "A 12 mm baja a {light} %: el sensor va a unos milímetros, ni pegado ni lejos." },
    ],
  },
  "1.2-015": {
    title: T,
    frames: [
      { illustration: "assembly-order", caption: "Primero motores y ruedas, luego la batería, después la placa y los cables al final." },
      { illustration: "service-access", caption: "Con la batería en una bandeja y los sensores con conectores, cambias una pieza sin desarmar todo." },
    ],
  },

  // 1.3 Electricidad
  "1.3-001": {
    title: T,
    model: "water-voltage",
    frames: [
      { set: { V: 3 }, caption: "Con 3 V de empuje pasan {I} mA." },
      { set: { V: 9 }, caption: "Con 9 V pasan {I} mA: más empuje, más corriente." },
    ],
  },
  "1.3-002": {
    title: T,
    frames: [
      { illustration: "mini-closed", caption: "Camino cerrado: la corriente sale de la batería, pasa por el LED y regresa. El LED enciende." },
      { illustration: "mini-open", caption: "Un cable suelto abre el camino: el LED se apaga aunque la batería esté llena." },
    ],
  },
  "1.3-006": {
    title: T,
    model: "k-conductors",
    frames: [
      { set: { i6: 0 }, caption: "El cobre del cable conduce la corriente." },
      { set: { i6: 0, i3: 1 }, caption: "El plástico es aislante: por eso cubre el cable y evita que toque a otro." },
    ],
  },
  "1.3-003": {
    title: T,
    model: "water-voltage",
    base: { R: 300 },
    frames: [
      { set: { V: 1.5 }, caption: "Con una pila de 1.5 V pasan {I} mA." },
      { set: { V: 6 }, caption: "Con 6 V pasan {I} mA: cuatro veces el empuje, cuatro veces la corriente." },
    ],
  },
  "1.3-004": {
    title: T,
    model: "series-parallel",
    base: { n: 2 },
    frames: [
      { set: { mode: 0 }, caption: "Dos focos en fila: cada uno recibe {Ibulb} A, lo mismo que da la batería ({Itotal} A)." },
      { set: { mode: 1 }, caption: "Lado a lado: cada foco recibe {Ibulb} A y la batería da {Itotal} A." },
    ],
  },
  "1.3-005": {
    title: T,
    model: "water-voltage",
    frames: [
      { set: { R: 100 }, caption: "Tubo ancho (100 Ω): pasan {I} mA." },
      { set: { R: 330 }, caption: "Tubo angosto (330 Ω): pasan {I} mA. La resistencia limita la corriente." },
    ],
  },
  "1.3-007": {
    title: T,
    frames: [
      { illustration: "mini-closed", caption: "LED con la pata larga hacia el positivo: enciende." },
      { illustration: "mini-reversed", caption: "LED al revés: no deja pasar la corriente y no enciende." },
    ],
  },
  "1.3-010": {
    title: T,
    model: "battery-pack",
    base: { cell: 1.5 },
    frames: [
      { set: { n: 1 }, caption: "Una pila AA alcalina: {Vt} V." },
      { set: { n: 3 }, caption: "Tres pilas AA en fila: {Vt} V. Sus voltajes se suman." },
    ],
  },
  "1.3-012": {
    title: T,
    frames: [
      { illustration: "mini-closed", caption: "Interruptor cerrado: la corriente llega al LED y enciende." },
      { illustration: "mini-open", caption: "Interruptor abierto: el camino se corta y el LED se apaga. Así la pila no se gasta." },
    ],
  },
  "1.3-015": {
    title: T,
    model: "led-brightness",
    frames: [
      { set: { R: 220 }, caption: "Con 220 Ω pasan {I} mA: {safe}." },
      { set: { R: 47 }, caption: "Con 47 Ω pasan {I} mA: {safe}." },
    ],
  },
  "1.3-016": {
    title: T,
    model: "led-brightness",
    frames: [
      { set: { R: 220 }, caption: "Con 5 V y 220 Ω pasan {I} mA: {safe}." },
      { set: { R: 1000 }, caption: "Con 1000 Ω pasan {I} mA: {safe}." },
    ],
  },
  "1.3-008": {
    title: T,
    model: "k-arduino-pins",
    frames: [
      { set: { part: 3 }, caption: "{sel}: {desc}" },
      { illustration: "mini-closed", caption: "La corriente siempre necesita volver. Por eso la batería, la placa y cada sensor se unen al mismo GND." },
    ],
  },
  "1.3-009": {
    title: T,
    model: "series-parallel",
    base: { n: 3 },
    frames: [
      { set: { mode: 1 }, caption: "Las luces de tu casa están lado a lado: cada foco tiene su camino y recibe {Ibulb} A." },
      { set: { mode: 0 }, caption: "En fila comparten un solo camino: {Ibulb} A cada uno, y si uno se funde se apagan todos." },
    ],
  },
  "1.3-011": {
    title: T,
    model: "short-circuit",
    frames: [
      { set: { Rload: 5 }, caption: "Con un motor pequeño pasan {I} A: {short}." },
      { set: { Rload: 0.01 }, caption: "Un cable pelado que une los dos polos: {I} A. {short}" },
    ],
  },
  "1.3-025": {
    title: T,
    model: "k-multimeter",
    frames: [
      { set: { part: 2 }, caption: "{sel}: {desc}" },
      { set: { part: 3 }, caption: "{sel}: {desc}" },
    ],
  },
  "1.3-013": {
    title: T,
    model: "k-breadboard",
    frames: [
      { set: { part: 1 }, caption: "{sel}: {desc} Cada pata del LED va en una columna distinta." },
      { set: { part: 2 }, caption: "{sel}: {desc}" },
    ],
  },
  "1.3-014": {
    title: T,
    model: "k-breadboard",
    frames: [
      { set: { part: 0 }, caption: "{sel}: {desc} Usa cables rojos para el positivo." },
      { set: { part: 4 }, caption: "{sel}: {desc} Ahí conectas los cables negros." },
    ],
  },
  "1.3-024": {
    title: T,
    model: "k-schematic",
    frames: [
      { set: { part: 0 }, caption: "{sel}: {desc}" },
      { set: { part: 2 }, caption: "{sel}: {desc}" },
      { set: { part: 3 }, caption: "{sel}: {desc}" },
    ],
  },
  "1.3-017": {
    title: T,
    model: "k-arduino-pins",
    frames: [
      { set: { part: 5 }, caption: "{sel}: {desc}" },
      // El jack y no el USB: «¿Por dónde cargas el programa?» viene en la pantalla siguiente.
      { set: { part: 2 }, caption: "{sel}: {desc}" },
    ],
  },
  "1.3-018": {
    title: T,
    model: "k-arduino-pins",
    frames: [
      { set: { part: 0 }, caption: "{sel}: {desc} El LED va en uno de salida." },
      { set: { part: 4 }, caption: "{sel}: {desc} El sensor de línea va en uno de entrada." },
    ],
  },
  "1.3-019": {
    title: T,
    model: "digital-threshold",
    frames: [
      { set: { Vin: 0.4 }, caption: "El sensor da 0.4 V: la placa lee {state}." },
      { set: { Vin: 4.6 }, caption: "El sensor da 4.6 V: la placa lee {state}." },
    ],
  },
  "1.3-020": {
    title: T,
    model: "analog-light",
    frames: [
      { set: { light: 20 }, caption: "Poca luz: el sensor da {V} V y la placa lee {reading}." },
      { set: { light: 80 }, caption: "Mucha luz: {V} V y la placa lee {reading}." },
    ],
  },
  "1.3-021": {
    title: T,
    model: "pwm-signal",
    frames: [
      { set: { duty: 25 }, caption: "Encendido el 25 % del tiempo: el motor recibe {avg} V en promedio." },
      { set: { duty: 75 }, caption: "Encendido el 75 %: {avg} V en promedio, y la rueda gira más rápido." },
    ],
  },
  "1.3-022": {
    title: T,
    model: "k-tb6612",
    frames: [
      { set: { part: 4 }, caption: "{sel}: {desc} Al invertirlos, la corriente cruza el motor al revés y el robot retrocede." },
      { set: { part: 6 }, caption: "{sel}: {desc}" },
    ],
  },
  "1.3-023": {
    title: T,
    model: "k-tb6612",
    frames: [
      { set: { part: 4 }, caption: "{sel}: {desc}" },
      { set: { part: 5 }, caption: "{sel}: {desc}" },
      { set: { part: 6 }, caption: "{sel}: {desc}" },
    ],
  },

  // 1.4 Sensores
  "1.4-001": {
    title: T,
    model: "spectrum",
    frames: [
      { set: { nm: 630 }, caption: "Un LED de 630 nm se ve de color {name}." },
      { set: { nm: 530 }, caption: "Uno de 530 nm, de color {name}." },
      { set: { nm: 470 }, caption: "Uno de 470 nm, de color {name}. Las tres luces se ven." },
    ],
  },
  "1.4-002": {
    title: T,
    model: "spectrum",
    frames: [
      { set: { nm: 550 }, caption: "Luz de 550 nm: {name}. ¿La ve tu ojo? {visible}." },
      { set: { nm: 950 }, caption: "Luz de 950 nm, la del sensor de línea: {name}. ¿La ve tu ojo? {visible}." },
    ],
  },
  "1.4-003": {
    title: T,
    model: "ir-reflect",
    base: { h: 2.5 },
    frames: [
      { set: { rho: 0.85 }, caption: "Papel blanco: regresa {light} % de la luz." },
      { set: { rho: 0.45 }, caption: "Cartón gris: regresa {light} %." },
      { set: { rho: 0.08 }, caption: "Cinta negra: solo {light} %. Cada superficie refleja distinta cantidad de luz." },
    ],
  },
  "1.4-004": {
    title: T,
    model: "ir-reflect",
    base: { h: 3 },
    frames: [
      { set: { rho: 0.85 }, caption: "Sobre papel blanco regresa {light} % de la luz." },
      { set: { rho: 0.08 }, caption: "Sobre la línea negra solo {light} %: el negro se traga la luz." },
    ],
  },
  "1.4-005": {
    title: T,
    model: "k-tcrt",
    frames: [
      { set: { part: 0 }, caption: "{sel}: {desc}" },
      { set: { part: 1 }, caption: "{sel}: {desc}" },
      { set: { part: 3 }, caption: "{sel}: {desc}" },
    ],
  },
  "1.4-006": {
    title: T,
    model: "ir-reflect",
    base: { h: 2.5 },
    frames: [
      { set: { rho: 0.85 }, caption: "Sobre blanco le llega {light} % de la luz: el fototransistor deja pasar más corriente y la lectura baja a {reading}." },
      { set: { rho: 0.08 }, caption: "Sobre negro le llega {light} %: casi no pasa corriente y la lectura sube a {reading}." },
    ],
  },
  "1.4-007": {
    title: T,
    model: "ir-reflect",
    base: { h: 3 },
    frames: [
      { set: { rho: 0.85 }, caption: "Sobre papel blanco regresa mucha luz: el sensor lee {reading}." },
      { set: { rho: 0.45 }, caption: "Sobre cartón gris regresa menos luz: lee {reading}." },
      { set: { rho: 0.08 }, caption: "Sobre la cinta negra regresa poca luz: lee {reading}. Ese número alto es la línea." },
    ],
  },
  "1.4-010": {
    title: T,
    model: "tcrt-curve",
    frames: [
      { set: { h: 0.5 }, caption: "Pegado al piso, a 0.5 mm, la diferencia entre blanco y negro es de solo {contrast} %." },
      { set: { h: 2.5 }, caption: "A 2.5 mm es la más grande: {contrast} %." },
      { set: { h: 10 }, caption: "A 10 mm baja a {contrast} %: blanco y negro se parecen." },
    ],
  },
  "1.4-008": {
    title: T,
    model: "line-threshold",
    base: { white: 180, black: 820, thr: 500 },
    frames: [
      { set: { now: 180 }, caption: "Umbral 500 y el sensor lee 180: {onLine}." },
      { set: { now: 820 }, caption: "Lee 820: {onLine}." },
    ],
  },
  "1.4-009": {
    title: T,
    model: "auto-calibration",
    frames: [
      { set: { sweep: 0.5 }, caption: "Si gira poquito al calibrar, solo {valid} de 5 sensores ven blanco y negro." },
      { set: { sweep: 3 }, caption: "Si pasa por encima de la línea, {valid} de 5. ¿Todos vieron blanco y negro? {all}." },
    ],
  },
  "1.4-011": {
    title: T,
    model: "weighted-position",
    base: { n: 3 },
    frames: [
      { set: { x: -12 }, caption: "Con 3 sensores, si solo ve el izquierdo, la posición es {est}: el signo − quiere decir «a la izquierda»." },
      { set: { x: 0 }, caption: "Si ve el del centro, la posición es {est}: va bien." },
    ],
  },
  "1.4-012": {
    title: T,
    model: "ultrasonic-echo",
    frames: [
      { set: { d: 20 }, caption: "Pared a 20 cm: el eco tarda {t} µs en volver." },
      { set: { d: 200 }, caption: "Pared a 200 cm: tarda {t} µs. A más distancia, más tiempo." },
    ],
  },
  "1.4-013": {
    title: T,
    model: "contact-switch",
    frames: [
      { set: { pressed: 0 }, caption: "Parachoques libre: digitalRead() da {level}. El robot entiende: {hit}." },
      { set: { pressed: 1 }, caption: "Choca con un mueble: {level}. El robot entiende: {hit}." },
    ],
  },
  "1.4-014": {
    title: T,
    model: "light-sensor",
    frames: [
      { set: { d: 20 }, caption: "Lámpara a 20 cm: al sensor le llegan {E} unidades de luz." },
      { set: { d: 40 }, caption: "Al doble de distancia: {E}, la cuarta parte." },
    ],
  },

  // 1.5 Programación
  "1.5-001": {
    title: T,
    model: "prog-sequence",
    base: { fin: 1 },
    frames: [
      { set: { step: 1 }, caption: "avanzar(2): {vars}." },
      { set: { step: 3 }, caption: "Después de girar y avanzar(1): {vars}." },
      { set: { step: 120 }, caption: "Al terminar: {vars}. Cada orden en su turno." },
    ],
  },
  "1.5-002": {
    title: T,
    model: "prog-sequence",
    base: { fin: 1 },
    frames: [
      { set: { step: 1 }, caption: "Primero avanzar(2): {vars}." },
      { set: { step: 2 }, caption: "Luego girarIzquierda(): {vars}. Girar cambia hacia dónde mira, no dónde está." },
      { set: { step: 3 }, caption: "avanzar(1) ahora va hacia arriba (al norte): {vars}. En otro orden terminaría en otro lugar." },
    ],
  },
  "1.5-003": {
    title: T,
    model: "prog-sequence",
    frames: [
      { set: { fin: 1, step: 120 }, caption: "Con PASOS_FINALES = 1 el robot termina en x = {x}, y = {y}." },
      { set: { fin: 3, step: 120 }, caption: "Con PASOS_FINALES = 3 termina en x = {x}, y = {y}." },
    ],
  },
  "1.5-004": {
    title: T,
    model: "k-flowchart",
    frames: [
      { set: { part: 2 }, caption: "{sel}: {desc}" },
      { set: { part: 3 }, caption: "{sel}: {desc}" },
      { set: { part: 4 }, caption: "{sel}: {desc} Después vuelve a leer el sensor." },
    ],
  },
  "1.5-005": {
    title: T,
    model: "prog-variables",
    frames: [
      { set: { step: 1 }, caption: "Primero: {vars}." },
      { set: { step: 2 }, caption: "Después de velocidad = velocidad + 50: {vars}." },
    ],
  },
  "1.5-006": {
    title: T,
    model: "k-data-types",
    frames: [
      { set: { i0: 0 }, caption: "Vueltas de la rueda: 3. Se cuentan sin partes: entero." },
      { set: { i0: 0, i1: 1 }, caption: "Distancia: 12.5 cm. Tiene parte decimal." },
      { set: { i0: 0, i1: 1, i2: 2 }, caption: "¿Hay línea? sí. Solo puede ser sí o no: verdadero o falso." },
    ],
  },
  "1.5-007": {
    title: T,
    model: "axle-coupling",
    base: { fixed: 1, d: 4 },
    frames: [
      { set: { turns: 5 }, caption: "Una rueda de 4 cm da 5 vueltas: el robot avanza {dist} cm." },
      { set: { turns: 10 }, caption: "Con 10 vueltas avanza {dist} cm: el doble." },
    ],
  },
  "1.5-008": {
    title: T,
    model: "prog-conditionals",
    frames: [
      { set: { lectura: 700, step: 120 }, caption: "Lectura 700, mayor que el umbral 500. LED: {led}." },
      { set: { lectura: 300, step: 120 }, caption: "Lectura 300: no es mayor. LED: {led}." },
    ],
  },
  "1.5-009": {
    title: T,
    model: "prog-logic",
    frames: [
      { set: { izq: 1, step: 120 }, caption: "izq = true: el sensor izquierdo ve la línea. Acción: {accion}." },
      { set: { izq: 1, der: 1, step: 120 }, caption: "izq = true y der = true. Acción: {accion}." },
    ],
  },
  "1.5-010": {
    title: T,
    model: "prog-conditionals",
    frames: [
      { set: { lectura: 800, step: 120 }, caption: "La lectura es 800, mayor que 500: la condición se cumple. LED: {led}." },
      { set: { lectura: 200, step: 120 }, caption: "La lectura es 200: no se cumple y se hace el «si no». LED: {led}." },
    ],
  },
  "1.5-011": {
    title: T,
    model: "prog-logic",
    frames: [
      { set: { izq: 1, der: 1, step: 120 }, caption: "El izquierdo Y el derecho ven negro: {accion}." },
      { set: { izq: 1, der: 0, step: 120 }, caption: "Solo el izquierdo: «Y» ya no se cumple. Acción: {accion}." },
    ],
  },
  "1.5-012": {
    title: T,
    model: "prog-loops",
    base: { N: 0 },
    frames: [
      { set: { d0: 25, step: 120 }, caption: "La regla: avanza mientras estés a más de 10 cm. Si empieza a 25 cm, avanza {avances} veces y se detiene a {distancia} cm." },
      { set: { d0: 10, step: 120 }, caption: "Si empieza a 10 cm, la regla ya no se cumple: avanza {avances} veces." },
    ],
  },
  "1.5-013": {
    title: T,
    model: "prog-functions",
    frames: [
      { set: { err: 0, step: 120 }, caption: "Sin error, la función da a las ruedas {izq} y {der}: recto." },
      { set: { err: 4, step: 120 }, caption: "Con error 4: izquierda {izq} y derecha {der}. Una sola función prepara los dos motores." },
    ],
  },
  "1.5-014": {
    title: T,
    model: "prog-arrays",
    frames: [
      { set: { step: 120 }, caption: "La lectura más alta es {maximo}, en s[{indice}]: la línea está al centro." },
      { set: { s0: 900, s2: 120, step: 120 }, caption: "Ahora la más alta es {maximo}, en s[{indice}]: la línea está a la izquierda." },
    ],
  },
  "1.5-015": {
    title: T,
    model: "diff-wheels",
    frames: [
      { set: { vl: 50, vr: -50 }, caption: "Rueda izquierda adelante y derecha atrás: el robot {kind} hacia la derecha." },
      { set: { vl: -50, vr: 50 }, caption: "Al revés: {kind} hacia la izquierda." },
    ],
  },
  "1.5-016": {
    title: T,
    model: "kinematics-1d",
    base: { v0: 0.1, a: 0 },
    frames: [
      { set: { T: 2 }, caption: "Con los motores encendidos, delay(2000) los deja andar 2 segundos: a 0.1 m/s el robot recorre {x} m." },
      // La gráfica de este modelo no tiene pausas: el segundo cuadro ya no habla de «espera 1 s».
      { set: { T: 4 }, caption: "Con delay(4000) anda 4 segundos: recorre {x} m, el doble." },
    ],
  },
  "1.5-017": {
    title: T,
    frames: [
      { illustration: "card-controller", caption: "Sin Repetir: avanzar, luz, avanzar, avanzar, luz, avanzar. Son seis bloques." },
      { illustration: "card-led", caption: "Con «Repetir dos veces: avanzar, luz, avanzar» son cuatro bloques y el robot hace lo mismo." },
    ],
  },
  "1.5-018": {
    title: T,
    model: "prog-loops",
    base: { N: 0 },
    frames: [
      { set: { d0: 25, step: 120 }, caption: "while (distancia > 10) desde 25 cm: avanza {avances} veces y queda a {distancia} cm." },
      { set: { d0: 40, step: 120 }, caption: "Desde 40 cm: avanza {avances} veces y queda a {distancia} cm." },
    ],
  },
  "1.5-019": {
    title: T,
    model: "prog-debug",
    frames: [
      { set: { fix: 0, step: 120 }, caption: "Con i de 1 a 4, el promedio sale {promedio}: algo está mal." },
      { set: { fix: 1, step: 120 }, caption: "Con i de 0 a 3 (i < 4), el promedio es {promedio}: el que esperabas." },
    ],
  },

  // 1.6 Control
  "1.6-001": {
    title: T,
    model: "diff-wheels",
    frames: [
      { set: { vl: 50, vr: 30 }, caption: "Para esquivar: rueda izquierda más rápida y el robot {kind}." },
      { set: { vl: 50, vr: 50 }, caption: "Luego las dos iguales: {kind}." },
      { set: { vl: 30, vr: 50 }, caption: "Y para volver: {kind}." },
    ],
  },
  "1.6-002": {
    title: T,
    model: "lateral-error",
    base: { e0: 2 },
    frames: [
      { set: { kp: 0 }, caption: "Si no corrige, sigue {final} cm fuera de la línea." },
      { set: { kp: 5 }, caption: "Si gira un poco hacia la línea, queda a {final} cm." },
    ],
  },
  "1.6-003": {
    title: T,
    model: "open-closed",
    base: { mode: 0 },
    frames: [
      { set: { mismatch: 0 }, caption: "Motores iguales y sin mirar la línea: se desvía {dev} cm." },
      { set: { mismatch: 8 }, caption: "Si un motor va un poco más lento (batería baja, por ejemplo): {dev} cm." },
    ],
  },
  "1.6-004": {
    title: T,
    model: "open-closed",
    base: { mismatch: 10 },
    frames: [
      { set: { mode: 0 }, caption: "Lazo abierto, sin mirar la línea: termina a {dev} cm del camino." },
      { set: { mode: 1 }, caption: "Lazo cerrado, corrige con el sensor: termina a {dev} cm." },
    ],
  },
  "1.6-005": {
    title: T,
    model: "rule-follower",
    frames: [
      { set: { rLeft: 1, rRight: 2 }, caption: "Izquierdo ve negro → girar a la izquierda; derecho → a la derecha. Resultado: {outcome}." },
      { set: { rLeft: 0, rRight: 0 }, caption: "Si siempre va adelante: {outcome} después de avanzar {progress} %." },
    ],
  },
  "1.6-006": {
    title: T,
    model: "rule-follower",
    base: { n: 3, rLeft: 1, rRight: 2 },
    frames: [
      { set: { rCenter: 0 }, caption: "La ve el central → adelante; el izquierdo → girar a la izquierda; el derecho → a la derecha: {outcome} en {time} s." },
      { set: { rCenter: 1 }, caption: "Si al verla el central gira a la izquierda: {outcome}, pero se aleja hasta {maxDev} cm de la línea y tarda {time} s." },
    ],
  },
  "1.6-007": {
    title: T,
    model: "rule-follower",
    base: { track: 2 },
    frames: [
      { set: { rLeft: 0, rRight: 0 }, caption: "Curvas cerradas. Si sigue recto cuando un sensor ve negro: {outcome} al {progress} % del recorrido." },
      { set: { rLeft: 1, rRight: 2 }, caption: "Si gira hacia el sensor que ve la línea, detecta cada curva: {outcome} en {time} s." },
    ],
  },
  "1.6-008": {
    title: T,
    model: "gap-crossing",
    frames: [
      { set: { straight: 500 }, caption: "Sigue recto 500 ms (medio segundo) en un hueco que necesita {need} ms. Resultado: {ok}." },
      { set: { straight: 1000 }, caption: "Sigue recto 1000 ms (1 segundo). Resultado: {ok}." },
    ],
  },
  "1.6-009": {
    title: T,
    model: "adaptive-speed",
    base: { vmax: 100 },
    frames: [
      { set: { k: 0 }, caption: "A 100 cm/s sin frenar en las curvas: {outcome}." },
      { set: { k: 60 }, caption: "Frena cuando se aleja de la línea y acelera en las rectas: {outcome} en {time} s." },
    ],
  },
  "1.6-010": {
    title: T,
    model: "trials",
    base: { runs: 5 },
    frames: [
      { set: { noise: 2 }, caption: "5 vueltas con poca variación: {ok} completas y {spread} s entre la más rápida y la más lenta." },
      { set: { noise: 15 }, caption: "Con mucha variación: {ok} completas y {spread} s de diferencia. Repetir y anotar muestra si fue suerte." },
    ],
  },

  // 1.7 Ingeniería
  "1.7-001": {
    title: T,
    model: "k-problem-solution",
    frames: [
      { set: { i0: 0 }, caption: "«Las plantas del salón se secan en vacaciones»: es el problema." },
      { set: { i0: 0, i1: 1 }, caption: "«Un robot que riega cuando la tierra está seca»: es una posible solución." },
    ],
  },
  "1.7-002": {
    title: T,
    model: "k-requirements",
    frames: [
      { set: { i0: 0 }, caption: "Seguir la línea negra: requisito. Sin esto el robot no cumple." },
      { set: { i0: 0, i1: 1 }, caption: "Luces de colores: deseo. Sería bonito, pero no es indispensable." },
    ],
  },
  "1.7-003": {
    title: T,
    frames: [
      { illustration: "cad-part", caption: "Primero dibujas el chasis con sus medidas." },
      { illustration: "ground-clearance", caption: "Luego pruebas un prototipo de cartón en la pista: si el chasis roza el piso al bajar de la rampa, cambias el dibujo antes de cortar el material." },
    ],
  },
  "1.7-004": {
    title: T,
    model: "rule-follower",
    base: { track: 1, rLeft: 1, rRight: 2 },
    frames: [
      { set: { rNone: 0 }, caption: "Regla 1, sin línea → adelante: {outcome} ({progress} %)." },
      { set: { rNone: 3 }, caption: "Regla 2, sin línea → buscar: {outcome} ({progress} %). Anotas cuál completó la pista." },
    ],
  },
  "1.7-005": {
    title: T,
    model: "adaptive-speed",
    frames: [
      { set: { vmax: 60, k: 0 }, caption: "Velocidad pareja: {outcome} en {time} s." },
      { set: { vmax: 100, k: 60 }, caption: "Más rápido en rectas y frenando en curvas: {outcome} en {time} s." },
    ],
  },
  "1.7-006": {
    title: T,
    model: "k-safety",
    frames: [
      { set: { i0: 0 }, caption: "Desconectar la batería antes de cambiar cables: práctica segura." },
      { set: { i0: 0, i1: 1 }, caption: "Tocar la punta del cautín: riesgo. Avisa a un adulto." },
    ],
  },
  "1.7-007": {
    title: T,
    frames: [
      { illustration: "log-page", caption: "«10 de marzo. Probé: subí la velocidad a 150. Falló: se salió en la curva 2.»" },
      { illustration: "line-follow", caption: "«Lo mejoré: bajé la velocidad solo antes de la curva 2.» La nota dice qué probar después." },
    ],
  },
};
