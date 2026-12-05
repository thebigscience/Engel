/**
 * Ejemplos resueltos de Rescue Maze: instrumentación (3.2), datos (3.4), navegación (3.5),
 * visión (3.6) y arquitectura (3.7). Los números se calculan aquí; los valores que no vienen de
 * una hoja de datos se marcan como ilustrativos y las medidas del campo, como hipotéticas.
 */
import { deg, ex, f, rad, type WorkedEntry } from "./kit";

const ILUS = "Valores ilustrativos: usa los de tu robot.";
const RULES = "Medidas y tiempos del campo hipotéticos: confírmalos en las reglas vigentes.";

/* 3.2 Instrumentación */

function tofTime(): WorkedEntry {
  const [d, res] = [1.2, 50e-12];
  const c = 3e8;
  const t = (2 * d) / c;
  const dr = (c * res) / 2;
  return ex({
    title: "Cuánto tarda la luz en ir y volver de una pared",
    problem: `Un sensor ToF mide una pared a ${d} m. ¿Cuánto tarda el pulso en ir y volver? Si el chip resuelve ${res * 1e12} ps, ¿qué resolución en distancia tiene?`,
    context: "Los sensores de tiempo de vuelo miden tiempos tan cortos que usan técnicas de fase o conteo de fotones.",
    given: [`d = ${d} m`, "c = 3×10⁸ m/s", `Resolución temporal = ${res * 1e12} ps`],
    unknown: "Tiempo de ida y vuelta y resolución en distancia.",
    assumptions: ["Propagación en aire a la velocidad de la luz.", ILUS],
    principle: "t = 2d/c ; Δd = c·Δt/2 (el pulso recorre la distancia dos veces).",
    plan: "Calcular el tiempo de ida y vuelta y luego la distancia que corresponde a la resolución.",
    steps: [
      ["Ida y vuelta", `2·${d}/(3×10⁸) = ${f(t * 1e9, 1)} ns`],
      ["Resolución", `3×10⁸·${res * 1e12}×10⁻¹²/2 = ${f(dr * 1000, 1)} mm`],
    ],
    result: `El pulso tarda ${f(t * 1e9, 0)} ns y la resolución es de ${f(dr * 1000, 1)} mm.`,
    check: "Unidades: m ÷ m/s = s; m/s · s = m. Sin dividir entre 2 la resolución saldría al doble.",
    meaning: "Un microcontrolador común no puede medir nanosegundos con su reloj: por eso el sensor entrega la distancia ya calculada.",
    pitfall: "Usar la velocidad del sonido (343 m/s): esa es la del ultrasónico.",
    variation: ["¿Cuánto tarda a 30 cm?", `2·0.3/(3×10⁸) = ${f((2 * 0.3) / 3e8 * 1e9, 1)} ns.`],
    value: t * 1e9,
  });
}

function coneWidth(): WorkedEntry {
  const [half, d, wall] = [15, 50, 15];
  const w = d * Math.tan(rad(half));
  const angle = deg(Math.atan(wall / d));
  return ex({
    title: "Ancho del cono de un sensor a cierta distancia",
    problem: `Un sensor con semiángulo de ${half}° mira hacia adelante. ¿Qué tan ancho es su cono a ${d} cm? ¿Ve una pared lateral que está a ${wall} cm del eje?`,
    context: "En un pasillo, un cono ancho puede «ver» la pared lateral y confundirla con una pared de frente.",
    given: [`semiángulo = ${half}°`, `d = ${d} cm`, `separación lateral = ${wall} cm`],
    unknown: "Semiancho del cono y si la pared entra en él.",
    assumptions: ["Cono ideal, simétrico.", ILUS],
    principle: "Semiancho = d·tan θ ; un punto con separación x entra si atan(x/d) ≤ θ.",
    plan: "Calcular el semiancho a esa distancia y compararlo con la separación lateral.",
    steps: [
      ["Semiancho", `${d}·tan ${half}° = ${f(w, 1)} cm`],
      ["Ángulo de la pared", `atan(${wall}/${d}) = ${f(angle, 1)}°`],
      ["Comparación", `${f(angle, 1)}° ${angle <= half ? "≤" : ">"} ${half}°`],
    ],
    result: `A ${d} cm el cono mide ${f(w, 1)} cm a cada lado; la pared a ${wall} cm ${angle <= half ? "entra" : "queda fuera"}.`,
    check: "A más distancia el cono se ensancha: a 100 cm el semiancho sería el doble.",
    meaning: "Cerca de los bordes del cono el eco es débil: conviene probar en el pasillo real antes de confiar en la lectura.",
    pitfall: "Usar el ángulo completo del cono como si fuera el semiángulo.",
    variation: ["A 30 cm, ¿qué semiancho tiene el cono?", `30·tan ${half}° = ${f(30 * Math.tan(rad(half)), 1)} cm.`],
    value: w,
  });
}

function timerResolution(): WorkedEntry {
  const [c, tick] = [343, 4e-6];
  const dr = (c * tick) / 2;
  return ex({
    title: "La resolución que impone el reloj del microcontrolador",
    problem: `Un HC-SR04 se lee con pulseIn() en un Arduino UNO, cuyo micros() avanza de ${tick * 1e6} en ${tick * 1e6} µs. ¿Qué resolución en distancia da el reloj y cuál es el error de cuantización máximo?`,
    context: "La resolución no la pone solo el sensor: también el instrumento que mide el tiempo.",
    given: [`c = ${c} m/s (aire a unos 20 °C)`, `paso del reloj = ${tick * 1e6} µs (micros() en placas de 16 MHz)`],
    unknown: "Resolución en distancia y error de cuantización.",
    assumptions: ["Temperatura constante.", "Se ignora el ruido del eco."],
    principle: "Δd = c·Δt/2 ; error de cuantización máximo = Δd/2.",
    plan: "Convertir el paso del reloj a distancia y dividir entre dos para el error.",
    steps: [
      ["Resolución", `${c}·${tick * 1e6}×10⁻⁶/2 = ${f(dr * 1000, 3)} mm`],
      ["Error máximo", `${f(dr * 1000, 3)}/2 = ${f((dr * 1000) / 2, 3)} mm`],
    ],
    result: `El reloj permite pasos de ${f(dr * 1000, 2)} mm; el error de cuantización llega a ${f((dr * 1000) / 2, 2)} mm.`,
    check: "Es mucho menor que el error típico del eco y de la temperatura: el reloj no es el factor limitante.",
    meaning: "Mejorar la exactitud pasa por compensar la temperatura y promediar, no por un reloj más rápido.",
    pitfall: "Confundir resolución con exactitud: la lectura puede tener décimas de milímetro y equivocarse por un centímetro.",
    variation: ["Si el paso fuera de 1 µs, ¿qué resolución daría?", `${f(((c * 1e-6) / 2) * 1000, 3)} mm.`],
    value: dr * 1000,
  });
}

function gyroBias(): WorkedEntry {
  const [mean, residual, T] = [0.42, 0.02, 120];
  return ex({
    title: "Medir el sesgo del giroscopio al arrancar",
    problem: `Con el robot quieto, el promedio de 200 lecturas del giroscopio es ${mean} °/s. Tras restarlo queda un sesgo residual de ${residual} °/s. En una ronda de ${T} s, ¿cuánto derivaría el rumbo sin corregir y cuánto corrigiendo?`,
    context: "Integrar un sesgo convierte un error pequeño en un rumbo inútil al final de la ronda.",
    given: [`sesgo medido = ${mean} °/s`, `sesgo residual = ${residual} °/s`, `T = ${T} s`],
    unknown: "Deriva sin y con corrección.",
    assumptions: ["Sesgo constante durante la ronda (en realidad cambia con la temperatura).", ILUS],
    principle: "Deriva = sesgo·T, porque θ = Σ ω·Δt integra también el sesgo.",
    plan: "Multiplicar cada sesgo por la duración.",
    steps: [
      ["Sin corregir", `${mean}·${T} = ${f(mean * T, 1)}°`],
      ["Corrigiendo", `${residual}·${T} = ${f(residual * T, 1)}°`],
      ["Mejora", `${f(mean * T, 1)}/${f(residual * T, 1)} = ${f(mean / residual, 0)} veces menos`],
    ],
    result: `Sin corregir el rumbo deriva ${f(mean * T, 0)}°; restando el sesgo, unos ${f(residual * T, 1)}°.`,
    check: "Unidades: °/s · s = °. Con sesgo cero no habría deriva.",
    meaning: "Medir el sesgo al arrancar cuesta un segundo y ahorra decenas de grados; las paredes rectas sirven para corregir lo que queda.",
    pitfall: "Medir el sesgo mientras el robot vibra o se mueve: se resta un giro real.",
    variation: ["Con un residual de 0.05 °/s, ¿cuánto deriva en 120 s?", `${f(0.05 * T, 0)}°.`],
    value: residual * T,
  });
}

function hardIron(): WorkedEntry {
  const [xmin, xmax, ymin, ymax] = [-10, 50, -25, 35];
  const [cx, cy] = [(xmin + xmax) / 2, (ymin + ymax) / 2];
  const [bx, by] = [40, 35];
  const raw = deg(Math.atan2(by, bx));
  const cor = deg(Math.atan2(by - cy, bx - cx));
  return ex({
    title: "Corregir el sesgo duro del magnetómetro",
    problem: `Al girar el robot 360°, B_x va de ${xmin} a ${xmax} µT y B_y de ${ymin} a ${ymax} µT. Una lectura vale (${bx}, ${by}) µT. ¿Qué rumbo da sin corregir y cuál corrigiendo el sesgo duro?`,
    context: "Los imanes de los motores suman un campo fijo que desplaza el círculo de lecturas.",
    given: [`B_x: ${xmin} a ${xmax} µT`, `B_y: ${ymin} a ${ymax} µT`, `Lectura: (${bx}, ${by}) µT`],
    unknown: "Centro del círculo y rumbo corregido.",
    assumptions: ["Solo sesgo duro (sin deformación «blanda»).", "Magnetómetro horizontal.", ILUS],
    principle: "El centro del círculo es el sesgo; rumbo = atan2(B_y − c_y, B_x − c_x).",
    plan: "Hallar el centro con los extremos, restarlo y calcular el ángulo.",
    steps: [
      ["Centro", `c = ((${xmin} + ${xmax})/2, (${ymin} + ${ymax})/2) = (${cx}, ${cy}) µT`],
      ["Sin corregir", `atan2(${by}, ${bx}) = ${f(raw, 1)}°`],
      ["Corregido", `atan2(${by - cy}, ${bx - cx}) = ${f(cor, 1)}°`],
    ],
    result: `El rumbo real es unos ${f(cor, 0)}°; sin corregir se leería ${f(raw, 0)}°, un error de ${f(cor - raw, 0)}°.`,
    check: `Tras restar el centro, los extremos quedan simétricos: ±${(xmax - xmin) / 2} en x y ±${(ymax - ymin) / 2} en y.`,
    meaning: "La calibración debe hacerse con el robot completo y los motores en su sitio, en el lugar donde competirá.",
    pitfall: "Calibrar el sensor suelto en la mesa: el campo de los motores no está y el sesgo cambia.",
    variation: [`Una lectura de (${cx + 30}, ${cy}) µT, ¿qué rumbo corregido da?`, "0°: está justo sobre el eje x del círculo corregido."],
    value: cor,
  });
}

function recalInterval(): WorkedEntry {
  const [tol, b] = [5, 0.2];
  return ex({
    title: "Cada cuánto re-calibrar contra una pared",
    problem: `El rumbo integrado tiene un sesgo residual de ${b} °/s y el robot tolera ${tol}° de error para seguir alineado con las baldosas. ¿Cada cuánto tiempo debe re-alinearse con una pared recta?`,
    context: "Una pared recta da una referencia de 0° gratis: el robot puede alinearse en ella.",
    given: [`sesgo residual = ${b} °/s`, `tolerancia = ${tol}°`],
    unknown: "Tiempo máximo entre calibraciones.",
    assumptions: ["Sesgo constante.", ILUS],
    principle: "Error = b·t; se recalibra antes de que b·t alcance la tolerancia.",
    plan: "Despejar t de b·t = tolerancia.",
    steps: [
      ["Error tras t segundos", `e(t) = ${b}·t`],
      ["Tiempo máximo", `${b}·t = ${tol} → t = ${tol}/${b} = ${f(tol / b, 0)} s`],
      ["Con margen", `re-alinearse antes, por ejemplo cada ${f((tol / b) * 0.8, 0)} s (80 % del límite), cubre cambios del sesgo`],
    ],
    result: `Debe re-alinearse al menos cada ${f(tol / b, 0)} s.`,
    check: "Si el sesgo se duplica, el intervalo se reduce a la mitad.",
    meaning: "Como el sesgo cambia al calentarse el sensor, conviene usar todas las paredes rectas, no solo las programadas.",
    pitfall: "Alinearse con una pared que no está recta (una rampa o un obstáculo) e introducir un error.",
    variation: ["Con una tolerancia de 3°, ¿cada cuánto?", `${f(3 / b, 0)} s.`],
    value: tol / b,
  });
}

function encoderPlacement(): WorkedEntry {
  const [d, cprWheel, cprMotor, gear] = [65, 20, 11, 48];
  const mmWheel = (Math.PI * d) / cprWheel;
  const mmMotor = (Math.PI * d) / (cprMotor * gear);
  return ex({
    title: "Encoder en la rueda o en el eje del motor",
    problem: `Una rueda de ${d} mm puede llevar un disco de ${cprWheel} ranuras en su eje, o un encoder de ${cprMotor} pulsos por vuelta en el eje del motor antes de una reducción 1:${gear}. ¿Cuántos milímetros avanza por pulso en cada caso?`,
    context: "Dónde se coloca el encoder decide la resolución de la odometría.",
    given: [`d = ${d} mm`, `CPR en la rueda = ${cprWheel}`, `CPR en el motor = ${cprMotor}`, `i = ${gear}`],
    unknown: "Distancia por pulso en cada montaje.",
    assumptions: ["Rueda sin deslizamiento.", "Un pulso por ranura o por ciclo.", ILUS],
    principle: "mm por pulso = π·d/(CPR·i).",
    plan: "Calcular el perímetro y dividirlo entre los pulsos por vuelta de rueda de cada montaje.",
    steps: [
      ["Perímetro", `π·${d} = ${f(Math.PI * d, 1)} mm`],
      ["En la rueda", `${f(Math.PI * d, 1)}/${cprWheel} = ${f(mmWheel, 2)} mm por pulso`],
      ["En el motor", `${f(Math.PI * d, 1)}/(${cprMotor}·${gear}) = ${f(mmMotor, 3)} mm por pulso`],
    ],
    result: `En la rueda, ${f(mmWheel, 1)} mm por pulso; en el motor, ${f(mmMotor, 2)} mm: unas ${f(mmWheel / mmMotor, 0)} veces más fino.`,
    check: `La relación entre ambos es ${cprMotor}·${gear}/${cprWheel} = ${f((cprMotor * gear) / cprWheel, 1)}, igual al cociente de las resoluciones.`,
    meaning: "Con el encoder en el motor, la holgura del reductor se cuela en la medida: mide más fino, pero no siempre más exacto.",
    pitfall: "Olvidar la reducción: el encoder del motor da muchas vueltas por cada vuelta de la rueda.",
    variation: ["Contando los 4 flancos en cuadratura en el motor, ¿cuántos mm por cuenta?", `${f(mmMotor / 4, 3)} mm.`],
    value: mmWheel,
  });
}

function quadratureSpeed(): WorkedEntry {
  const [cpr, gear, counts, dt] = [12, 30, 180, 0.05];
  const perRev = cpr * 4 * gear;
  const rps = counts / perRev / dt;
  return ex({
    title: "Velocidad de la rueda con un encoder en cuadratura",
    problem: `Un encoder de ${cpr} ciclos por vuelta en el motor, contado en los 4 flancos, con reducción 1:${gear}, acumula ${counts} cuentas en ${dt * 1000} ms. ¿A cuántas rpm gira la rueda?`,
    context: "Medir la velocidad real de cada rueda permite igualar ambas aunque los motores no sean idénticos.",
    given: [`${cpr} ciclos por vuelta`, "4 cuentas por ciclo", `i = ${gear}`, `${counts} cuentas`, `Δt = ${dt} s`],
    unknown: "Velocidad de la rueda en rpm.",
    assumptions: ["Sin pulsos perdidos (se cuenta con interrupciones).", ILUS],
    principle: "Cuentas por vuelta de rueda = ciclos·4·i ; rps = cuentas/(cuentas por vuelta·Δt).",
    plan: "Calcular las cuentas por vuelta de rueda, la fracción de vuelta y dividir entre el tiempo.",
    steps: [
      ["Cuentas por vuelta de rueda", `${cpr}·4·${gear} = ${perRev}`],
      ["Vueltas en la ventana", `${counts}/${perRev} = ${f(counts / perRev, 3)}`],
      ["Velocidad", `${f(counts / perRev, 3)}/${dt} = ${f(rps, 2)} rps = ${f(rps * 60, 0)} rpm`],
    ],
    result: `La rueda gira a ${f(rps * 60, 0)} rpm.`,
    check: "Si las cuentas fueran negativas, la rueda giraría hacia atrás a la misma velocidad: la cuadratura da el sentido.",
    meaning: "Una ventana más larga suaviza la medida pero la retrasa; una más corta responde antes con más ruido.",
    pitfall: "Contar un solo flanco y usar 4 cuentas por ciclo en la fórmula: la velocidad sale cuatro veces menor.",
    variation: ["Con 90 cuentas en la misma ventana, ¿cuántas rpm?", `${f((90 / perRev / dt) * 60, 0)} rpm.`],
    value: rps * 60,
  });
}

function uartBudget(): WorkedEntry {
  const [bytes, baud, hz] = [24, 115200, 50];
  const t = (bytes * 10) / baud;
  const t9600 = (bytes * 10) / 9600;
  return ex({
    title: "¿Cabe la telemetría en el enlace serial?",
    problem: `El ESP32 envía a la Raspberry Pi un mensaje de ${bytes} bytes ${hz} veces por segundo, en 8N1. ¿Cuánto tarda cada mensaje a ${baud} baud y a 9600 baud? ¿Qué fracción del enlace se ocupa?`,
    context: "Si el mensaje tarda más que el periodo, los datos se acumulan y llegan cada vez más viejos.",
    given: [`${bytes} bytes por mensaje`, `${hz} mensajes/s`, "8N1: 10 bits por byte", `${baud} y 9600 baud`],
    unknown: "Tiempo por mensaje y ocupación.",
    assumptions: ["Sin pausas entre bytes.", ILUS],
    principle: "t = bytes·10/baud ; ocupación = t·mensajes por segundo.",
    plan: "Calcular el tiempo por mensaje en cada velocidad y multiplicar por la frecuencia.",
    steps: [
      [`A ${baud}`, `${bytes}·10/${baud} = ${f(t * 1000, 2)} ms`],
      ["Ocupación", `${f(t * 1000, 2)} ms·${hz} = ${f(t * hz * 100, 1)} %`],
      ["A 9600", `${bytes}·10/9600 = ${f(t9600 * 1000, 1)} ms → ${f(t9600 * hz * 100, 0)} %`],
    ],
    result: `A ${baud} baud cada mensaje tarda ${f(t * 1000, 1)} ms (${f(t * hz * 100, 0)} % del enlace); a 9600 no cabe: ${f(t9600 * hz * 100, 0)} %.`,
    check: "Una ocupación mayor que 100 % significa que el siguiente mensaje empieza antes de terminar el anterior.",
    meaning: "Además de la velocidad, conviene enviar solo lo que cambia y en binario, no en texto.",
    pitfall: "Calcular con 8 bits por byte y olvidar los bits de inicio y parada.",
    variation: ["A 115 200 baud, ¿cuántos mensajes de 24 bytes caben por segundo?", `${f(baud / 10 / bytes, 0)}.`],
    value: t * 1000,
  });
}

/* 3.4 Estructuras de datos */

function gridIndex(): WorkedEntry {
  const [R, C, r, c] = [6, 9, 4, 2];
  const i = r * C + c;
  return ex({
    title: "Índice de una baldosa y de sus vecinas",
    problem: `El mapa se guarda en un arreglo lineal de ${R} filas × ${C} columnas. ¿Qué índice tiene la baldosa (fila ${r}, columna ${c}) y cuáles sus cuatro vecinas?`,
    context: "Guardar la matriz en un arreglo lineal permite pasar el mapa por serial o a un archivo de una vez.",
    given: [`${R} filas`, `${C} columnas`, `fila ${r}, columna ${c}`],
    unknown: "Índice lineal propio y de las vecinas.",
    assumptions: ["Almacenamiento por filas.", "Filas crecen hacia el sur."],
    principle: "índice = fila·C + columna; norte/sur = ±C; este/oeste = ±1 (si no se sale de la fila).",
    plan: "Calcular el índice y sumar o restar C y 1.",
    steps: [
      ["Propio", `${r}·${C} + ${c} = ${i}`],
      ["Norte y sur", `${i} − ${C} = ${i - C} ; ${i} + ${C} = ${i + C}`],
      ["Oeste y este", `${i - 1} y ${i + 1}`],
    ],
    result: `La baldosa es la ${i}; sus vecinas, ${i - C} (N), ${i + C} (S), ${i - 1} (O) y ${i + 1} (E).`,
    check: `La fila de ${i + C} es ${Math.floor((i + C) / C)} = ${r} + 1 y su columna ${(i + C) % C} = ${c}: está justo al sur.`,
    meaning: "En la columna 0, «oeste» = índice − 1 caería en la fila anterior: hay que comprobar los bordes.",
    pitfall: "Calcular el vecino este de la última columna sumando 1: salta a la primera columna de la fila siguiente.",
    variation: ["¿Qué fila y columna tiene el índice 31?", `fila ${Math.floor(31 / C)}, columna ${31 % C}.`],
    value: i,
  });
}

function visitedSet(): WorkedEntry {
  const path: [number, number][] = [[0, 0], [1, 0], [1, 1], [0, 1], [0, 0], [0, 1], [0, 2]];
  const seen = new Set<string>();
  const steps: [string, string][] = path.map(([x, y]) => {
    const k = `(${x},${y})`;
    const had = seen.has(k);
    seen.add(k);
    return [`Llega a ${k}`, had ? `ya estaba: el conjunto sigue con ${seen.size}` : `nuevo: el conjunto tiene ${seen.size}`];
  });
  return ex({
    title: "Contar celdas distintas con un conjunto",
    problem: `El robot pasa por ${path.map(([x, y]) => `(${x},${y})`).join(", ")}. Si agrega cada celda a un conjunto visitadas, ¿cuántos elementos tiene al final?`,
    context: "Las celdas visitadas deciden qué falta explorar; los movimientos repetidos no deben contar dos veces.",
    given: [`Recorrido de ${path.length} posiciones`],
    unknown: "Tamaño del conjunto.",
    assumptions: ["Celdas identificadas por (x, y) enteros."],
    principle: "Un conjunto no guarda duplicados: agregar un elemento que ya está no cambia su tamaño.",
    plan: "Recorrer la lista y llevar la cuenta del conjunto.",
    steps,
    result: `El conjunto termina con ${seen.size} celdas, aunque el robot pasó por ${path.length} posiciones.`,
    check: `${path.length} posiciones − ${path.length - seen.size} repeticiones = ${seen.size}.`,
    meaning: "Con una lista habría que buscar en toda la lista antes de agregar; el conjunto lo resuelve en tiempo casi constante.",
    pitfall: "Guardar las celdas como listas [x, y]: en Python no se pueden meter en un set; se usan tuplas.",
    variation: ["Si después pasa por (1,1) y (2,2), ¿qué tamaño queda?", `${seen.size + 1}: (1,1) ya estaba.`],
    value: seen.size,
  });
}

function dijkstraSmall(): WorkedEntry {
  return ex({
    title: "Dijkstra en un grafo de cuatro lugares",
    problem: "Aristas: A–B = 4, A–C = 1, C–B = 2, B–D = 1, C–D = 6. ¿Cuál es el camino más barato de A a D? ¿Coincide con el de menos aristas?",
    context: "En un laberinto con terrenos lentos, el camino corto en baldosas no siempre es el más rápido.",
    given: ["A–B 4", "A–C 1", "C–B 2", "B–D 1", "C–D 6"],
    unknown: "Costo mínimo de A a D y su camino.",
    assumptions: ["Costos no negativos.", "Grafo no dirigido.", ILUS],
    principle: "Dijkstra fija, en cada paso, el nodo no visitado de menor costo y relaja sus aristas.",
    plan: "Inicializar A en 0, fijar nodos en orden de costo y actualizar vecinos.",
    steps: [
      ["Fijar A (0)", "C = 1, B = 4"],
      ["Fijar C (1)", "B = mín(4, 1 + 2) = 3 ; D = 1 + 6 = 7"],
      ["Fijar B (3)", "D = mín(7, 3 + 1) = 4"],
      ["Fijar D (4)", "camino A → C → B → D"],
    ],
    result: "El camino más barato es A → C → B → D con costo 4 (3 aristas). El de menos aristas, A → B → D, cuesta 5.",
    check: "Todas las alternativas: A-B-D = 5, A-C-D = 7, A-C-B-D = 4, A-B-C-D = 12. El mínimo es 4.",
    meaning: "BFS habría elegido A → B → D por tener 2 aristas; con costos distintos hace falta Dijkstra.",
    pitfall: "Fijar un nodo antes de que sea el de menor costo pendiente: se pierde el atajo por C.",
    variation: ["Si C–B pasa a costar 5, ¿cuál es el costo mínimo?", "5, por A → B → D."],
    value: 4,
  });
}

function adjacencyMemory(): WorkedEntry {
  const [n, e] = [64, 80];
  return ex({
    title: "Matriz o lista de adyacencia para un laberinto",
    problem: `Un laberinto de 8 × 8 baldosas tiene ${n} nodos y ${e} pasos abiertos entre baldosas. ¿Cuántas casillas usa una matriz de adyacencia y cuántas entradas una lista de adyacencia?`,
    context: "Cada baldosa conecta como mucho con cuatro: la mayoría de la matriz serían ceros.",
    given: [`${n} nodos`, `${e} aristas no dirigidas (ilustrativo)`],
    unknown: "Tamaño de cada representación.",
    assumptions: ["Aristas no dirigidas: cada una aparece en la lista de sus dos extremos."],
    principle: "Matriz: n² casillas. Lista: n listas con 2·e entradas en total.",
    plan: "Calcular n² y 2·e y compararlos.",
    steps: [
      ["Matriz", `${n}² = ${n * n} casillas`],
      ["Lista", `2·${e} = ${2 * e} entradas (más ${n} listas)`],
      ["Relación", `${n * n}/${2 * e} = ${f((n * n) / (2 * e), 1)}`],
    ],
    result: `La matriz usa ${n * n} casillas; la lista, ${2 * e} entradas: unas ${f((n * n) / (2 * e), 0)} veces menos.`,
    check: `Ninguna baldosa tiene más de 4 vecinas, así que 2·e ≤ 4·n = ${4 * n}: ${2 * e} cumple.`,
    meaning: "La matriz responde «¿están conectadas?» al instante; la lista recorre rápido los vecinos, que es lo que usan BFS y Dijkstra.",
    pitfall: "Contar cada arista una sola vez en la lista no dirigida.",
    variation: ["Con 100 pasos abiertos, ¿cuántas entradas tiene la lista?", "200."],
    value: 2 * e,
  });
}

/* 3.5 Navegación */

function deadReckoningLimit(): WorkedEntry {
  const [b, s, lim] = [2, 5, 150];
  const root = (-s + Math.sqrt(s * s + 4 * b * lim)) / (2 * b);
  const n = root * root;
  return ex({
    title: "Cuántas baldosas aguanta la odometría sin corregir",
    problem: `Por baldosa, la odometría acumula un sesgo de ${b} mm y una dispersión de ${s} mm. ¿Tras cuántas baldosas el error estimado n·b + σ·√n supera media baldosa (${lim} mm)?`,
    context: "Antes de equivocarse de baldosa en el mapa, el robot debe corregirse con una pared.",
    given: [`b = ${b} mm por baldosa`, `σ = ${s} mm por baldosa`, `límite = ${lim} mm (media baldosa de 30 cm)`, RULES],
    unknown: "Número de baldosas n.",
    assumptions: ["Errores independientes entre baldosas.", ILUS],
    principle: "Error ≈ n·b + σ·√n. Con s = √n queda b·s² + σ·s − límite = 0.",
    plan: "Resolver la ecuación cuadrática en s y elevar al cuadrado.",
    steps: [
      ["Ecuación", `${b}·s² + ${s}·s − ${lim} = 0`],
      ["Raíz positiva", `s = (−${s} + √(${s}² + 4·${b}·${lim}))/(2·${b}) = ${f(root, 2)}`],
      ["Baldosas", `n = s² = ${f(n, 1)}`],
    ],
    result: `Tras unas ${Math.floor(n)} baldosas el error llega a media baldosa.`,
    check: `Con n = ${Math.floor(n)}: ${b}·${Math.floor(n)} + ${s}·√${Math.floor(n)} = ${f(b * Math.floor(n) + s * Math.sqrt(Math.floor(n)), 1)} mm, justo por debajo de ${lim}.`,
    meaning: "En la práctica se corrige con cada pared que aparezca: así el error nunca se acerca al límite.",
    pitfall: "Sumar solo la dispersión: el sesgo crece más rápido (proporcional a n) y termina dominando.",
    variation: ["Si el sesgo bajara a 1 mm, ¿más o menos baldosas?", "Más: el término n·b crece más despacio."],
    value: n,
  });
}

function bfsRoom(): WorkedEntry {
  const N = 3;
  const start = "0,0";
  const goal = "2,2";
  const dist = new Map<string, number>([[start, 0]]);
  const order: string[] = [];
  const q = [start];
  while (q.length) {
    const cur = q.shift()!;
    order.push(cur);
    if (cur === goal) break;
    const [x, y] = cur.split(",").map(Number) as [number, number];
    for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]] as const) {
      const nx = x + dx;
      const ny = y + dy;
      const k = `${nx},${ny}`;
      if (nx < 0 || ny < 0 || nx >= N || ny >= N || dist.has(k)) continue;
      dist.set(k, dist.get(cur)! + 1);
      q.push(k);
    }
  }
  const layers = [0, 1, 2, 3, 4].map((d) => [...dist.entries()].filter(([, v]) => v === d).map(([k]) => `(${k})`).join(" "));
  return ex({
    title: "BFS en una sala abierta de 3 × 3",
    problem: "En una sala de 3 × 3 baldosas sin paredes internas, el robot está en (0,0) y quiere llegar a (2,2). Con BFS (vecinos en orden E, S, O, N), ¿en qué orden se sacan las celdas de la cola y cuántos movimientos tiene el camino?",
    context: "BFS garantiza el camino con menos movimientos cuando todos cuestan lo mismo.",
    given: ["Sala 3 × 3 sin paredes", "Inicio (0,0), meta (2,2)", "Orden de vecinos: E, S, O, N"],
    unknown: "Orden de expansión y longitud del camino.",
    assumptions: ["Movimientos de una baldosa, sin diagonales."],
    principle: "BFS procesa las celdas por capas de distancia usando una cola (primero en entrar, primero en salir).",
    plan: "Expandir desde el inicio, anotar la distancia de cada celda la primera vez que se ve y parar al sacar la meta.",
    steps: [
      ["Capa 0", layers[0]!],
      ["Capa 1", layers[1]!],
      ["Capa 2", layers[2]!],
      ["Capa 3", layers[3]!],
      ["Capa 4", layers[4]!],
      ["Orden de salida", order.map((k) => `(${k})`).join(" → ")],
    ],
    result: `El camino tiene ${dist.get(goal)} movimientos; BFS sacó ${order.length} celdas de la cola antes de terminar.`,
    check: "La distancia Manhattan de (0,0) a (2,2) es 4: sin paredes ningún camino puede ser más corto.",
    meaning: "En una sala abierta hay muchos caminos de 4 movimientos; el padre guardado de cada celda elige uno.",
    pitfall: "Marcar la celda como visitada al sacarla de la cola en lugar de al meterla: entra varias veces.",
    variation: ["Si (1,1) fuera pared, ¿cuántos movimientos tendría el camino?", "4: se rodea por el borde."],
    value: order.length,
  });
}

/* 3.6 Visión */

function precisionRecall(): WorkedEntry {
  const [P, fn1, fp1, fn2, fp2] = [48, 8, 16, 2, 27];
  const tp1 = P - fn1;
  const tp2 = P - fn2;
  return ex({
    title: "Precisión y exhaustividad al mover el umbral",
    problem: `En ${P} imágenes con víctima, con umbral 0.5 hay ${fn1} falsos negativos y ${fp1} falsos positivos; con 0.4, ${fn2} y ${fp2}. ¿Qué precisión y exhaustividad tiene cada umbral?`,
    context: "Bajar el umbral encuentra más víctimas, pero también marca más falsas.",
    given: [`Positivos reales: ${P}`, `Umbral 0.5: FN = ${fn1}, FP = ${fp1}`, `Umbral 0.4: FN = ${fn2}, FP = ${fp2}`],
    unknown: "Precisión y exhaustividad con cada umbral.",
    assumptions: ["Conjunto de prueba separado del de entrenamiento.", ILUS],
    principle: "VP = P − FN ; precisión = VP/(VP + FP) ; exhaustividad = VP/P.",
    plan: "Calcular VP y luego las dos métricas para cada umbral.",
    steps: [
      ["Umbral 0.5", `VP = ${tp1}; precisión = ${tp1}/${tp1 + fp1} = ${f(tp1 / (tp1 + fp1), 3)}; exhaustividad = ${tp1}/${P} = ${f(tp1 / P, 3)}`],
      ["Umbral 0.4", `VP = ${tp2}; precisión = ${tp2}/${tp2 + fp2} = ${f(tp2 / (tp2 + fp2), 3)}; exhaustividad = ${tp2}/${P} = ${f(tp2 / P, 3)}`],
    ],
    result: `Con 0.5: precisión ${f((tp1 / (tp1 + fp1)) * 100, 0)} % y exhaustividad ${f((tp1 / P) * 100, 0)} %. Con 0.4: ${f((tp2 / (tp2 + fp2)) * 100, 0)} % y ${f((tp2 / P) * 100, 0)} %.`,
    check: "Al bajar el umbral la exhaustividad sube y la precisión baja, como se esperaba.",
    meaning: "Cuál conviene depende de cuánto penalizan las reglas vigentes una detección falsa frente a una víctima perdida.",
    pitfall: "Usar la exactitud global: si casi no hay víctimas, un detector que nunca detecta parece excelente.",
    variation: ["Si con 0.4 los falsos positivos bajaran a 10, ¿qué precisión tendría?", `${tp2}/${tp2 + 10} = ${f(tp2 / (tp2 + 10), 3)}.`],
    value: tp1 / P,
  });
}

function relativePosition(): WorkedEntry {
  const [u, u0, fpx, d] = [420, 320, 500, 35];
  const th = (u - u0) / fpx;
  return ex({
    title: "Dónde está la víctima respecto al robot",
    problem: `Una víctima aparece en la columna ${u} de una imagen cuyo centro es ${u0}, con f = ${fpx} px. El sensor de distancia mide ${d} cm en esa dirección. ¿Qué tan adelante y a qué lado está?`,
    context: "Para marcar la víctima en el mapa hay que pasar de píxeles a centímetros en el marco del robot.",
    given: [`u = ${u} px`, `u₀ = ${u0} px`, `f = ${fpx} px`, `d = ${d} cm`],
    unknown: "Componentes adelante y lateral.",
    assumptions: ["Cámara y sensor de distancia alineados con el frente del robot.", "Aproximación θ ≈ (u − u₀)/f, válida para ángulos pequeños.", ILUS],
    principle: "θ ≈ (u − u₀)/f ; adelante = d·cos θ ; lateral = d·sin θ.",
    plan: "Calcular el ángulo y proyectar la distancia.",
    steps: [
      ["Ángulo", `(${u} − ${u0})/${fpx} = ${f(th, 3)} rad = ${f(deg(th), 1)}°`],
      ["Adelante", `${d}·cos ${f(deg(th), 1)}° = ${f(d * Math.cos(th), 2)} cm`],
      ["Lateral", `${d}·sin ${f(deg(th), 1)}° = ${f(d * Math.sin(th), 2)} cm`],
    ],
    result: `La víctima está unos ${f(d * Math.cos(th), 1)} cm adelante y ${f(d * Math.sin(th), 1)} cm a la derecha.`,
    check: `adelante² + lateral² = ${f(d * d, 0)} = d²: la descomposición conserva la distancia.`,
    meaning: "Con la pose del robot, este punto se transforma al marco del mapa para saber en qué baldosa está.",
    pitfall: "Usar la aproximación con ángulos grandes, cerca del borde de una lente gran angular: hay que corregir la distorsión.",
    variation: ["Si aparece en la columna 320, ¿cuál es su componente lateral?", "0 cm: está justo al frente."],
    value: d * Math.sin(th),
  });
}

/* 3.7 Arquitectura */

function stepperRounding(): WorkedEntry {
  const [steps, n] = [200, 12];
  const exact = steps / n;
  const fixed = 17;
  const errFixed = (fixed * n - steps) * (360 / steps);
  const targets = [1, 2, 3].map((k) => Math.round(k * exact));
  return ex({
    title: "Un disco de 12 compartimentos con un motor de 1.8°",
    problem: `Un dispensador de kits tiene ${n} compartimentos y un motor de ${steps} pasos por vuelta. ¿Cuántos pasos hay por compartimento? Si siempre se dan ${fixed} pasos, ¿cuánto error se acumula en una vuelta? ¿Cómo se evita?`,
    context: "Si el ángulo del compartimento no es múltiplo del paso, el error se suma entrega tras entrega.",
    given: [`${steps} pasos por vuelta (1.8° por paso)`, `${n} compartimentos (30° cada uno)`],
    unknown: "Pasos por compartimento, error acumulado y estrategia.",
    assumptions: ["Motor sin pasos perdidos.", ILUS],
    principle: "Pasos ideales = 200/12 = 16.67. Redondeando el objetivo acumulado, round(k·200/12), el error nunca pasa de medio paso.",
    plan: "Calcular el error de dar siempre 17 pasos y compararlo con redondear el objetivo acumulado.",
    steps: [
      ["Pasos ideales", `${steps}/${n} = ${f(exact, 2)}`],
      ["Siempre 17 pasos", `${n}·${fixed} = ${n * fixed} pasos → ${f(errFixed, 1)}° de más en una vuelta`],
      ["Objetivo acumulado", `k = 1, 2, 3 → ${targets.join(", ")} pasos: se dan ${targets[0]}, ${targets[1]! - targets[0]!} y ${targets[2]! - targets[1]!}`],
      ["Al completar la vuelta", `round(12·${f(exact, 2)}) = ${Math.round(n * exact)} pasos: error 0`],
    ],
    result: `Hay ${f(exact, 2)} pasos por compartimento. Con 17 fijos se acumulan ${f(errFixed, 1)}° por vuelta; redondeando el objetivo acumulado el error queda acotado a 0.9°.`,
    check: "Las entregas alternan 17, 16 y 17 pasos: en promedio 16.67, como debe ser.",
    meaning: "Lo mismo vale para la odometría y cualquier conteo discreto: se lleva la cuenta del objetivo total, no de cada tramo.",
    pitfall: "Redondear cada tramo por separado: el error se acumula igual.",
    variation: ["Con medio paso (400 micropasos por vuelta), ¿cuántos por compartimento?", `${f(400 / n, 2)}: sigue sin ser entero.`],
    value: errFixed,
  });
}

function tileThreshold(): WorkedEntry {
  const [light, ln, dark, dn] = [150, 25, 700, 60];
  const T = (light + dark) / 2;
  return ex({
    title: "Umbral para la baldosa prohibida con ruido distinto",
    problem: `El piso claro da ${light} ± ${ln} y la baldosa oscura ${dark} ± ${dn}. Con el umbral en el punto medio, ¿cuánto margen queda en el peor caso de cada lado?`,
    context: "Una baldosa prohibida no detectada puede terminar el intento.",
    given: [`Piso claro: ${light} ± ${ln}`, `Baldosa oscura: ${dark} ± ${dn}`],
    unknown: "Umbral y márgenes en el peor caso.",
    assumptions: ["Ruido acotado.", ILUS],
    principle: "Umbral = (claro + oscuro)/2; margen = distancia del umbral al peor valor de cada lado.",
    plan: "Calcular el umbral y restar los peores casos.",
    steps: [
      ["Umbral", `(${light} + ${dark})/2 = ${T}`],
      ["Margen del piso", `${T} − (${light} + ${ln}) = ${T - light - ln}`],
      ["Margen de la baldosa", `(${dark} − ${dn}) − ${T} = ${dark - dn - T}`],
    ],
    result: `Con el umbral en ${T} quedan ${T - light - ln} cuentas de margen del lado claro y ${dark - dn - T} del lado oscuro.`,
    check: "Los dos márgenes son positivos: ninguna lectura cruza el umbral por ruido.",
    meaning: `Para igualar márgenes, el umbral podría moverse a ${f((light + ln + dark - dn) / 2, 1)}, el punto medio entre los peores casos.`,
    pitfall: "Calibrar la baldosa con una sola lectura: el ruido real puede ser mayor.",
    variation: ["Con el umbral en el punto medio de los peores casos, ¿qué margen queda de cada lado?", `${f((dark - dn - light - ln) / 2, 1)}.`],
    value: T,
  });
}

function returnTime(): WorkedEntry {
  const [round, tiles, perTile, margin] = [480, 40, 2.5, 0.2];
  const tRet = tiles * perTile * (1 + margin);
  return ex({
    title: "Cuándo dejar de explorar para volver al inicio",
    problem: `La ronda dura ${round} s. El camino de regreso estimado es de ${tiles} baldosas y el robot tarda ${perTile} s por baldosa. Con ${margin * 100} % de margen, ¿en qué segundo debe empezar a volver?`,
    context: "Volver a tiempo puede valer más que explorar una baldosa más.",
    given: [`Duración: ${round} s`, `Regreso: ${tiles} baldosas`, `${perTile} s por baldosa`, `Margen: ${margin * 100} %`, RULES],
    unknown: "Instante de inicio del regreso.",
    assumptions: ["El camino de regreso se recalcula en cada baldosa.", ILUS],
    principle: "t_inicio = duración − (baldosas·tiempo por baldosa)·(1 + margen).",
    plan: "Calcular el tiempo de regreso con margen y restarlo de la duración.",
    steps: [
      ["Regreso sin margen", `${tiles}·${perTile} = ${tiles * perTile} s`],
      ["Con margen", `${tiles * perTile}·${1 + margin} = ${f(tRet, 0)} s`],
      ["Inicio del regreso", `${round} − ${f(tRet, 0)} = ${f(round - tRet, 0)} s`],
    ],
    result: `Debe empezar a volver a más tardar en el segundo ${f(round - tRet, 0)}.`,
    check: "Si el camino de regreso se alarga al explorar, el instante límite se adelanta: hay que recalcularlo siempre.",
    meaning: "El planificador cooperativo compara millis() con este límite en cada vuelta del loop.",
    pitfall: "Calcular el regreso una sola vez al principio de la ronda.",
    variation: ["Si el regreso crece a 50 baldosas, ¿cuándo debe empezar?", `${f(round - 50 * perTile * (1 + margin), 0)} s.`],
    value: round - tRet,
  });
}

export const WORKED_MAZE_SISTEMAS: Record<string, WorkedEntry> = {
  "3.2-004": tofTime(),
  "3.2-006": coneWidth(),
  "3.2-009": timerResolution(),
  "3.2-011": gyroBias(),
  "3.2-014": hardIron(),
  "3.2-015": recalInterval(),
  "3.2-019": encoderPlacement(),
  "3.2-020": quadratureSpeed(),
  "3.2-022": uartBudget(),
  "3.4-001": gridIndex(),
  "3.4-007": visitedSet(),
  "3.4-009": dijkstraSmall(),
  "3.4-010": adjacencyMemory(),
  "3.5-010": deadReckoningLimit(),
  "3.5-019": bfsRoom(),
  "3.6-009": precisionRecall(),
  "3.6-012": relativePosition(),
  "3.7-005": stepperRounding(),
  "3.7-006": tileThreshold(),
  "3.7-010": returnTime(),
};
