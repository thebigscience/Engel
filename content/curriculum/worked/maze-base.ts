/**
 * Ejemplos resueltos de Rescue Maze, secciones 3.1 (mecánica), 3.2 (sensores), 3.3 (geometría)
 * y 3.4 (programación). Los recorridos de pilas, colas, grafos y máquinas de estados se ejecutan
 * en código: el texto muestra lo que el algoritmo hizo, no lo que se supone que hace. Las
 * constantes de materiales y del sonido son las mismas que usan los laboratorios.
 */
import { G, deg, ex, f, rad, type WorkedEntry } from "./kit";

const ILUS = "Valores ilustrativos: usa los de tu robot.";
const TILE = "La baldosa de 30 cm es hipotética: confirma la medida en las reglas vigentes.";

/* ---------- 3.1 Mecánica ---------- */

function sweptCircle(): WorkedEntry {
  const [w, l, axle] = [16, 18, 6];
  const centered = Math.hypot(w / 2, l / 2);
  const far = Math.hypot(w / 2, l - axle);
  const corridor = 30;
  return ex({
    title: "El círculo que barre el robot al girar en su lugar",
    problem: `Un robot de ${w} × ${l} cm gira sobre el punto medio de su eje motriz, que está a ${axle} cm de la parte trasera. ¿Qué diámetro barre? ¿Y si el eje estuviera en el centro del robot? El pasillo mide ${corridor} cm.`,
    context: "Al girar, la esquina más lejana del centro de giro describe el círculo más grande: eso es lo que debe caber.",
    given: [`Ancho ${w} cm, largo ${l} cm`, `Eje motriz a ${axle} cm de la parte trasera`, `Pasillo: ${corridor} cm`],
    unknown: "Diámetro barrido en ambos casos y margen en el pasillo.",
    assumptions: ["Robot rectangular; gira en el lugar sin deslizar lateralmente.", TILE],
    principle: "Radio barrido = distancia del centro de giro a la esquina más lejana = √((ancho/2)² + d²).",
    plan: "Encontrar la esquina más lejana en cada caso y duplicar la distancia.",
    steps: [
      ["Eje atrás", `esquina delantera a √(${w / 2}² + ${l - axle}²) = ${f(far, 1)} cm → diámetro ${f(2 * far, 1)} cm`],
      ["Eje centrado", `√(${w / 2}² + ${l / 2}²) = ${f(centered, 1)} cm → diámetro ${f(2 * centered, 1)} cm`],
      ["Margen", `${corridor} − ${f(2 * far, 1)} = ${f(corridor - 2 * far, 1)} cm contra ${f(corridor - 2 * centered, 1)} cm`],
    ],
    result: `Con el eje atrás barre ${f(2 * far, 1)} cm y apenas cabe; con el eje centrado, ${f(2 * centered, 1)} cm y sobran ${f(corridor - 2 * centered, 1)} cm.`,
    check: `El diámetro barrido nunca es menor que la diagonal del robot (${f(Math.hypot(w, l), 1)} cm); con el eje centrado es exactamente la diagonal.`,
    meaning: "Mover el eje al centro gana más espacio que recortar un centímetro de ancho.",
    pitfall: "Medir solo el ancho del robot: cabe recto y roza al girar.",
    variation: ["Con el eje centrado, ¿qué ancho máximo cabe con 3 cm de margen si el largo es 18 cm?", `√((30 − 3)² − 18²) = ${f(Math.sqrt(27 ** 2 - 18 ** 2), 1)} cm.`],
    value: 2 * far,
  });
}

function wheelConfig(): WorkedEntry {
  const [m, mu, share, angle, crr] = [1.2, 0.6, 0.7, 25, 0.02];
  const W = m * G;
  const need = W * (Math.sin(rad(angle)) + crr * Math.cos(rad(angle)));
  const g2 = mu * share * W * Math.cos(rad(angle));
  const g4 = mu * W * Math.cos(rad(angle));
  return ex({
    title: "Dos ruedas motrices o cuatro en una rampa",
    problem: `Un robot de ${m} kg sube una rampa de ${angle}°. Con dos ruedas motrices y rueda loca, el ${share * 100} % del peso cae sobre las motrices; con cuatro, todo. μ = ${mu}. ¿Cuál sube sin patinar?`,
    context: "Solo empujan las ruedas que tienen motor, y solo con el peso que cargan.",
    given: [`m = ${m} kg`, `μ = ${mu}`, `Peso sobre las motrices: ${share * 100} % (2 motrices) o 100 % (4 motrices)`, `Pendiente ${angle}°, Crr = ${crr}`],
    unknown: "Fuerza necesaria y agarre de cada configuración.",
    assumptions: ["El reparto de peso no cambia en la rampa (el laboratorio de tracción sí calcula ese cambio).", ILUS],
    principle: "Necesaria: m·g·(sen θ + Crr·cos θ). Agarre: μ·(peso sobre motrices)·cos θ.",
    plan: "Calcular la fuerza necesaria y compararla con cada agarre.",
    steps: [
      ["Necesaria", `${f(W, 2)}·(sen ${angle}° + ${crr}·cos ${angle}°) = ${f(need, 2)} N`],
      ["2 motrices", `${mu}·${share}·${f(W, 2)}·cos ${angle}° = ${f(g2, 2)} N`],
      ["4 motrices", `${mu}·${f(W, 2)}·cos ${angle}° = ${f(g4, 2)} N`],
    ],
    result: `Con dos motrices el agarre (${f(g2, 2)} N) no alcanza los ${f(need, 2)} N: patina. Con cuatro (${f(g4, 2)} N) sube.`,
    check: `La relación entre agarres es exactamente ${share}: ${f(g2, 2)} / ${f(g4, 2)} = ${f(g2 / g4, 2)}.`,
    meaning: "Cuatro ruedas motrices aprovechan todo el peso, a cambio de deslizar al girar en el lugar.",
    pitfall: "Subir la potencia del motor cuando el problema es de agarre: solo patina más rápido.",
    variation: ["¿Qué fracción de peso sobre las motrices haría subir al robot de dos motrices?", `${f(need / (mu * W * Math.cos(rad(angle))), 2)} o más.`],
    value: need,
  });
}

function backlash(): WorkedEntry {
  const [bl, r, b, rev] = [1.5, 3.4, 14, 30];
  const s = r * rad(bl);
  const turnErr = deg((2 * s) / b);
  return ex({
    title: "El juego de los engranes en la odometría",
    problem: `Los engranes tienen ${bl}° de juego medido en la rueda (radio ${r} cm). El encoder está en el motor. En una ronda el robot invierte el sentido de las ruedas ${rev} veces. ¿Cuánto avance se pierde por inversión, en total, y qué error de rumbo deja una inversión al girar en el lugar (vía ${b} cm)?`,
    context: "Con juego, el motor gira un poco al invertir el sentido antes de que la rueda se mueva; el encoder cuenta ese giro.",
    given: [`Juego: ${bl}° en la rueda`, `r = ${r} cm`, `b = ${b} cm`, `${rev} inversiones`],
    unknown: "Avance perdido y error de rumbo.",
    assumptions: ["El juego es igual en las dos ruedas.", ILUS],
    principle: "Arco perdido s = r·θ. Al girar en el lugar las dos ruedas pierden s en sentidos opuestos: Δψ = 2s/b.",
    plan: "Convertir el juego en arco, multiplicar por las inversiones y calcular el rumbo.",
    steps: [
      ["Por inversión", `${r}·${f(rad(bl), 4)} rad = ${f(s, 3)} cm`],
      ["En la ronda", `${rev} × ${f(s, 3)} = ${f(rev * s, 2)} cm`],
      ["Rumbo en un giro", `2·${f(s, 3)}/${b} = ${f((2 * s) / b, 4)} rad = ${f(turnErr, 2)}°`],
    ],
    result: `Se pierden ${f(s, 3)} cm por inversión (${f(rev * s, 2)} cm en la ronda) y cada inversión en un giro deja ${f(turnErr, 2)}° de error de rumbo.`,
    check: `${f(turnErr, 2)}° × ${rev} = ${f(turnErr * rev, 1)}° si todas fueran giros: el rumbo es lo que más sufre.`,
    meaning: "Un encoder en la rueda, o compensar el juego al invertir el sentido, elimina gran parte de este error.",
    pitfall: "Calibrar la odometría solo en línea recta: el juego aparece al cambiar de sentido.",
    variation: ["Con 0.5° de juego, ¿cuánto error de rumbo por inversión?", `${f(deg((2 * r * rad(0.5)) / b), 2)}°.`],
    value: rev * s,
  });
}

function slipTurns(): WorkedEntry {
  const [slip, turns, run] = [0.05, 4, 120];
  const real = 90 * (1 - slip);
  const err = turns * (90 - real);
  const lateral = run * Math.sin(rad(err));
  return ex({
    title: "Cinco por ciento de deslizamiento en cada giro",
    problem: `El robot ordena giros de 90° en el lugar, pero las ruedas deslizan un ${slip * 100} %: la odometría cuenta 90° aunque gire menos. Después de ${turns} giros a la derecha avanza ${run} cm. ¿Qué error de rumbo acumula y cuánto se desvía lateralmente?`,
    context: "Un error de rumbo pequeño se convierte en un error de posición que crece con la distancia.",
    given: [`Deslizamiento: ${slip * 100} %`, `${turns} giros de 90°`, `Tramo recto: ${run} cm`],
    unknown: "Error de rumbo y desvío lateral.",
    assumptions: ["El deslizamiento reduce el giro real en la misma proporción.", ILUS],
    principle: "Giro real = 90°·(1 − deslizamiento); desvío = distancia · sen(error).",
    plan: "Calcular el error por giro, acumularlo y proyectarlo sobre el tramo recto.",
    steps: [
      ["Giro real", `90·(1 − ${slip}) = ${f(real, 1)}°`],
      ["Error acumulado", `${turns} × ${f(90 - real, 1)}° = ${f(err, 1)}°`],
      ["Desvío lateral", `${run}·sen ${f(err, 1)}° = ${f(lateral, 1)} cm`],
    ],
    result: `Acumula ${f(err, 1)}° de rumbo y, tras ${run} cm, está ${f(lateral, 1)} cm fuera de donde cree estar.`,
    check: `Con una baldosa de 30 cm, ${f(lateral, 1)} cm es más de una baldosa entera: el robot marcaría la pared en la baldosa equivocada.`,
    meaning: "Por eso en el laberinto se corrige el rumbo con las paredes o la IMU después de cada giro.",
    pitfall: "Confiar en que el error se compensa porque se gira a ambos lados: aquí los cuatro giros van al mismo lado.",
    variation: ["Si el deslizamiento baja a 2 %, ¿qué error tras los cuatro giros?", `${f(turns * 90 * 0.02, 1)}°.`],
    value: lateral,
  });
}

function bumperStiffness(): WorkedEntry {
  const mats: [string, number, number][] = [
    ["PETG", 2.1, 1.27],
    ["Aluminio", 69, 2.7],
  ];
  const [t1, t2, tAl, area] = [3, 4, 1.5, 20];
  const stiff = (E: number, t: number) => E * t ** 3;
  const mass = (rho: number, t: number) => rho * area * (t / 10);
  const [pE, pRho] = [mats[0]![1], mats[0]![2]];
  const [aE, aRho] = [mats[1]![1], mats[1]![2]];
  return ex({
    title: "Engrosar la defensa o cambiar de material",
    problem: `La defensa frontal es una placa de ${area} cm² de PETG de ${t1} mm. ¿Cuánto ganas en rigidez y masa con ${t2} mm? ¿Y con aluminio de ${tAl} mm?`,
    context: "La rigidez a flexión de una placa crece con el módulo del material y con el cubo del espesor; la masa, solo con el espesor.",
    given: mats.map(([n, E, rho]) => `${n}: E ≈ ${E} GPa, ρ ≈ ${rho} g/cm³`).concat([`Área: ${area} cm²`]),
    unknown: "Rigidez relativa y masa de cada opción.",
    assumptions: ["Valores típicos de los materiales; la pieza impresa depende del relleno y la orientación.", ILUS],
    principle: "Rigidez ∝ E·t³; masa = ρ·área·t.",
    plan: "Calcular E·t³ y la masa de las tres opciones y compararlas con la placa original.",
    steps: [
      [`PETG ${t1} mm`, `rigidez ${f(stiff(pE, t1), 1)}, masa ${f(mass(pRho, t1), 1)} g`],
      [`PETG ${t2} mm`, `rigidez ${f(stiff(pE, t2), 1)} (×${f(stiff(pE, t2) / stiff(pE, t1), 2)}), masa ${f(mass(pRho, t2), 1)} g (×${f(t2 / t1, 2)})`],
      [`Aluminio ${tAl} mm`, `rigidez ${f(stiff(aE, tAl), 1)} (×${f(stiff(aE, tAl) / stiff(pE, t1), 1)}), masa ${f(mass(aRho, tAl), 1)} g`],
    ],
    result: `Un milímetro más de PETG multiplica la rigidez por ${f(stiff(pE, t2) / stiff(pE, t1), 2)} con solo ${f(mass(pRho, t2) - mass(pRho, t1), 1)} g extra; el aluminio de ${tAl} mm es ${f(stiff(aE, tAl) / stiff(pE, t1), 1)} veces más rígido y pesa ${f(mass(aRho, tAl), 1)} g.`,
    check: `(${t2}/${t1})³ = ${f((t2 / t1) ** 3, 2)}: la rigidez crece mucho más rápido que la masa.`,
    meaning: "Para una defensa ligera, engrosar el plástico suele bastar; el aluminio sirve donde hace falta mucha rigidez en poco espesor.",
    pitfall: "Comparar materiales solo por su módulo, sin el espesor: el aluminio de 1.5 mm no es «69/2.1 veces» más rígido que el PETG de 3 mm.",
    variation: ["¿Qué espesor de PETG iguala la rigidez del aluminio de 1.5 mm?", `${f(tAl * Math.cbrt(aE / pE), 1)} mm.`],
    value: stiff(pE, t2) / stiff(pE, t1),
  });
}

function repairTime(): WorkedEntry {
  const a: [string, number][] = [
    ["Quitar 4 tornillos de la tapa", 4 * 20],
    ["Desconectar 2 placas para llegar a la batería", 60],
    ["Cambiar la batería", 30],
    ["Volver a montar", 80 + 60],
    ["Verificar", 30],
  ];
  const b: [string, number][] = [
    ["Abrir la bandeja", 5],
    ["Cambiar la batería (conector)", 15],
    ["Cerrar la bandeja", 5],
    ["Verificar", 30],
  ];
  const sum = (x: [string, number][]) => x.reduce((s, [, t]) => s + t, 0);
  const [ta, tb] = [sum(a), sum(b)];
  return ex({
    title: "Tiempo de reparación con dos diseños de chasis",
    problem: "Cronometras el cambio de batería en dos diseños: A, con la batería atornillada bajo las placas, y B, con una bandeja y conector. ¿Cuánto tarda cada uno y cuántos cambios caben en una pausa de 2 minutos?",
    context: "El tiempo de reparación suma acceso, sustitución, montaje y verificación; el acceso suele dominar.",
    given: [...a.map(([n, t]) => `A · ${n}: ${t} s`), ...b.map(([n, t]) => `B · ${n}: ${t} s`)],
    unknown: "Tiempo total de cada diseño.",
    assumptions: ["La pausa de 2 minutos es hipotética; las reglas vigentes fijan los tiempos reales.", ILUS],
    principle: "Tiempo de reparación = acceso + sustitución + montaje + verificación.",
    plan: "Sumar las etapas de cada diseño y compararlas con la pausa.",
    steps: [
      ["Diseño A", `${a.map(([, t]) => t).join(" + ")} = ${ta} s`],
      ["Diseño B", `${b.map(([, t]) => t).join(" + ")} = ${tb} s`],
      ["Acceso y montaje", `A: ${a[0]![1] + a[1]![1] + a[3]![1]} s de ${ta}; B: ${b[0]![1] + b[2]![1]} s de ${tb}`],
    ],
    result: `A tarda ${ta} s (no cabe en 2 minutos); B tarda ${tb} s.`,
    check: `En A, el acceso y el montaje son ${f((100 * (a[0]![1] + a[1]![1] + a[3]![1])) / ta, 0)} % del tiempo: cambiar la batería en sí es lo de menos.`,
    meaning: "Lo que se cambia seguido (batería, sensores frágiles) debe quedar accesible sin desmontar lo demás.",
    pitfall: "Saltarse la verificación para ganar tiempo: un conector mal puesto cuesta la ronda entera.",
    variation: ["Si B no tuviera conector y hubiera que soldar (90 s), ¿cuánto tardaría?", `${tb - 15 + 90} s.`],
    value: ta,
  });
}

/* ---------- 3.2 Sensores ---------- */

const sound = (T: number) => 331.3 + 0.606 * T;

function hcsr04(): WorkedEntry {
  const [d, T, Tprog] = [80, 10, 20];
  const t = (2 * d) / 100 / sound(T);
  const meas = ((t * sound(Tprog)) / 2) * 100;
  const [R1, R2] = [1, 2];
  return ex({
    title: "El HC-SR04 en un gimnasio frío",
    problem: `El programa supone ${Tprog} °C, pero el gimnasio está a ${T} °C. Hay una pared a ${d} cm. ¿Cuánto dura el eco, qué distancia calcula el programa y qué voltaje llega al ESP32 con un divisor de ${R1} kΩ y ${R2} kΩ en ECHO?`,
    context: "La distancia se calcula con la velocidad del sonido, que depende de la temperatura del aire.",
    given: [`d = ${d} cm`, `Aire a ${T} °C; el programa usa ${Tprog} °C`, "c ≈ 331.3 + 0.606·T m/s", `Divisor: ${R1} kΩ arriba, ${R2} kΩ abajo; ECHO a 5 V`],
    unknown: "Duración del eco, distancia calculada y voltaje en el pin.",
    assumptions: ["Pared perpendicular al sensor.", "Fórmula aproximada de la velocidad del sonido en aire seco."],
    principle: "t = 2d/c_real; d_calc = c_supuesta·t/2; V = 5·R2/(R1 + R2).",
    plan: "Calcular el eco real y convertirlo con la velocidad equivocada.",
    steps: [
      ["Velocidad real", `331.3 + 0.606·${T} = ${f(sound(T), 1)} m/s`],
      ["Eco", `2·${d / 100}/${f(sound(T), 1)} = ${f(t * 1000, 3)} ms`],
      ["Distancia calculada", `${f(sound(Tprog), 1)}·${f(t * 1000, 3)} ms/2 = ${f(meas, 1)} cm`],
      ["Divisor", `5·${R2}/(${R1} + ${R2}) = ${f((5 * R2) / (R1 + R2), 2)} V`],
    ],
    result: `El eco dura ${f(t * 1000, 3)} ms; el programa calcula ${f(meas, 1)} cm (${f(meas - d, 1)} cm de más) y al pin llegan ${f((5 * R2) / (R1 + R2), 2)} V.`,
    check: `El error relativo es ${f(((meas - d) / d) * 100, 1)} %, igual que la diferencia entre velocidades: ${f(((sound(Tprog) - sound(T)) / sound(T)) * 100, 1)} %.`,
    meaning: "El error crece con la distancia; medir la temperatura (o calibrar en el lugar) lo elimina.",
    pitfall: "Conectar ECHO directo al ESP32: sus entradas no toleran 5 V.",
    variation: ["A 30 °C, ¿qué distancia calcularía para la misma pared?", `${f(((((2 * d) / 100 / sound(30)) * sound(Tprog)) / 2) * 100, 1)} cm.`],
    value: meas,
  });
}

function crosstalk(): WorkedEntry {
  const range = 4;
  const tMax = ((2 * range) / sound(20)) * 1000;
  const margin = 5;
  const n = 3;
  const cycle = n * (tMax + margin);
  const dB = 20;
  const tB = ((2 * dB) / 100 / sound(20)) * 1000;
  return ex({
    title: "Turnos para tres sensores ultrasónicos",
    problem: `Tres sensores con alcance de ${range} m. Si se disparan juntos y el sensor B tiene una pared a ${dB} cm, ¿qué mide A? Si se disparan en turnos esperando el eco máximo más ${margin} ms, ¿cada cuánto se actualiza cada sensor?`,
    context: "Un sensor no distingue su eco del de otro: toma el primero que llega.",
    given: [`Alcance: ${range} m`, `Pared de B a ${dB} cm`, `Margen entre disparos: ${margin} ms`, "Aire a 20 °C"],
    unknown: "Lectura falsa de A y frecuencia por sensor.",
    assumptions: ["El eco de B llega a A con intensidad suficiente.", ILUS],
    principle: "Eco máximo = 2·alcance/c; ciclo = n·(eco máximo + margen).",
    plan: "Calcular el eco de B, convertirlo en distancia y luego el ciclo por turnos.",
    steps: [
      ["Eco de B", `2·${dB / 100}/${f(sound(20), 1)} = ${f(tB, 2)} ms → A calcula ${dB} cm`],
      ["Eco máximo", `2·${range}/${f(sound(20), 1)} = ${f(tMax, 1)} ms`],
      ["Ciclo", `${n}·(${f(tMax, 1)} + ${margin}) = ${f(cycle, 1)} ms → ${f(1000 / cycle, 1)} lecturas/s por sensor`],
    ],
    result: `Disparando juntos, A mide ${dB} cm aunque su pared esté lejos; en turnos, cada sensor se actualiza ${f(1000 / cycle, 1)} veces por segundo.`,
    check: `${f(cycle, 1)} ms por ciclo: a 20 cm/s el robot avanza ${f((20 * cycle) / 1000, 1)} cm entre lecturas del mismo sensor.`,
    meaning: "Si el laberinto no exige 4 m, reducir el tiempo de espera (alcance útil) acelera el ciclo.",
    pitfall: "Disparar todos a la vez para ganar velocidad: las lecturas falsas son cortas y hacen frenar al robot.",
    variation: ["Con alcance útil de 1.5 m, ¿cuánto dura el ciclo?", `${f(n * (((2 * 1.5) / sound(20)) * 1000 + margin), 1)} ms.`],
    value: cycle,
  });
}

function imuFusion(): WorkedEntry {
  const [bias, secs] = [0.5, 60];
  const [ax, az] = [1.7, 9.66];
  const pitch = deg(Math.atan2(ax, az));
  const [alpha, dt] = [0.98, 0.01];
  const tau = (alpha * dt) / (1 - alpha);
  return ex({
    title: "Qué corrige el acelerómetro y qué no",
    problem: `El giroscopio tiene un sesgo de ${bias} °/s. Tras ${secs} s, ¿cuánto deriva el rumbo integrado? En reposo, el acelerómetro lee ax = ${ax} y az = ${az} m/s²: ¿qué inclinación da? Con un filtro complementario α = ${alpha} a ${1 / dt} Hz, ¿qué constante de tiempo tiene?`,
    context: "El giroscopio es preciso a corto plazo y deriva; el acelerómetro ve la gravedad, que no informa del rumbo.",
    given: [`Sesgo: ${bias} °/s`, `Tiempo: ${secs} s`, `ax = ${ax}, az = ${az} m/s²`, `α = ${alpha}, dt = ${dt} s`],
    unknown: "Deriva del rumbo, inclinación y constante del filtro.",
    assumptions: ["Robot en reposo al medir la inclinación.", ILUS],
    principle: "Deriva = sesgo·t; inclinación = atan2(ax, az); τ = α·dt/(1 − α).",
    plan: "Aplicar las tres fórmulas.",
    steps: [
      ["Deriva del rumbo", `${bias}·${secs} = ${f(bias * secs, 0)}°`],
      ["Inclinación", `atan2(${ax}, ${az}) = ${f(pitch, 1)}°`],
      ["Constante del filtro", `${alpha}·${dt}/(1 − ${alpha}) = ${f(tau, 2)} s`],
    ],
    result: `El rumbo deriva ${f(bias * secs, 0)}° en un minuto; la inclinación es ${f(pitch, 1)}° y el filtro confía en el giroscopio para cambios de menos de ~${f(tau, 1)} s.`,
    check: `√(${ax}² + ${az}²) = ${f(Math.hypot(ax, az), 2)} m/s² ≈ g: el robot está en reposo y la lectura sirve para medir inclinación.`,
    meaning: "La inclinación se corrige con la gravedad; el rumbo necesita otra referencia (paredes, magnetómetro).",
    pitfall: "Usar la inclinación del acelerómetro mientras el robot acelera: la aceleración se suma a la gravedad.",
    variation: ["Con α = 0.95, ¿qué constante de tiempo?", `${f((0.95 * dt) / 0.05, 2)} s.`],
    value: bias * secs,
  });
}

function mpuRaw(): WorkedEntry {
  const [hi, lo] = [0xe0, 0x00];
  const u = (hi << 8) | lo;
  const raw = u >= 0x8000 ? u - 0x10000 : u;
  const accSens = 16384;
  const gyroRaw = 655;
  const gyroSens = 131;
  return ex({
    title: "De los bytes del MPU6050 a m/s² y °/s",
    problem: `En el rango de ±2 g, el ESP32 lee los bytes 0x${hi.toString(16).toUpperCase()} y 0x${lo.toString(16).padStart(2, "0")} del eje X del acelerómetro. En ±250 °/s, el giroscopio Z da ${gyroRaw}. ¿Qué miden? ¿Qué byte de escritura se envía con la dirección 0x68?`,
    context: "Cada medida es un entero de 16 bits con signo; la sensibilidad del rango elegido lo convierte en unidades.",
    given: [`Bytes X: alto 0x${hi.toString(16).toUpperCase()}, bajo 0x00`, `Sensibilidad ±2 g: ${accSens} LSB/g`, `Sensibilidad ±250 °/s: ${gyroSens} LSB/(°/s)`, "Dirección I²C: 0x68"],
    unknown: "Aceleración, velocidad angular y byte de dirección.",
    assumptions: ["Sensibilidades del mapa de registros del fabricante para esos rangos."],
    principle: "valor = (alto·256 + bajo), en complemento a dos; unidades = valor / sensibilidad. Byte de dirección = dirección·2 + R/W.",
    plan: "Unir los bytes, interpretar el signo y dividir.",
    steps: [
      ["Unir bytes", `0x${u.toString(16).toUpperCase()} = ${u}`],
      ["Signo", `${u} ≥ 32768 → ${u} − 65536 = ${raw}`],
      ["Aceleración", `${raw}/${accSens} = ${f(raw / accSens, 2)} g = ${f((raw / accSens) * G, 2)} m/s²`],
      ["Giro", `${gyroRaw}/${gyroSens} = ${f(gyroRaw / gyroSens, 2)} °/s`],
      ["Dirección", `0x68·2 + 0 = 0x${(0x68 * 2).toString(16).toUpperCase()} (escritura)`],
    ],
    result: `X mide ${f(raw / accSens, 2)} g (${f((raw / accSens) * G, 2)} m/s²); Z gira a ${f(gyroRaw / gyroSens, 2)} °/s; el byte de escritura es 0xD0.`,
    check: `Sin interpretar el signo saldrían ${f(u / accSens, 2)} g, imposible en un rango de ±2 g.`,
    meaning: "Elegir un rango mayor (±8 g) baja la sensibilidad: menos resolución, pero no satura en los choques.",
    pitfall: "Olvidar sacar al sensor del modo de reposo: todas las lecturas salen en cero.",
    variation: ["¿Qué byte se envía para leer en la dirección 0x69?", "0x69·2 + 1 = 0xD3."],
    value: (raw / accSens) * G,
  });
}

function colorNorm(): WorkedEntry {
  const raw = [400, 900, 500];
  const sum = raw.reduce((a, b) => a + b, 0);
  const n = raw.map((v) => v / sum);
  const dbl = raw.map((v) => 2 * v);
  const fixedT = 1000;
  return ex({
    title: "Normalizar el color para que la luz no lo cambie",
    problem: `El sensor lee (R, G, B) = (${raw.join(", ")}) sobre una baldosa. Bajo una luz el doble de intensa lee (${dbl.join(", ")}). ¿Qué valores normalizados da cada caso? ¿Funcionaría la regla «es verde si G > ${fixedT}»?`,
    context: "Las lecturas crudas suben y bajan con la iluminación; las proporciones entre canales no.",
    given: [`Normal: (${raw.join(", ")})`, `Luz doble: (${dbl.join(", ")})`],
    unknown: "r, g, b normalizados y resultado de la regla cruda.",
    assumptions: ["La luz cambia la intensidad, no el color de la fuente.", "Los colores y significados de las baldosas los fijan las reglas vigentes."],
    principle: "r = R/(R + G + B); g = G/(R + G + B); b = B/(R + G + B).",
    plan: "Sumar canales, dividir y probar la regla cruda en ambos casos.",
    steps: [
      ["Suma", `${raw.join(" + ")} = ${sum}`],
      ["Normalizados", `r = ${f(n[0]!, 3)}, g = ${f(n[1]!, 3)}, b = ${f(n[2]!, 3)}`],
      ["Luz doble", `suma ${2 * sum}: los mismos ${f(n[0]!, 3)}, ${f(n[1]!, 3)}, ${f(n[2]!, 3)}`],
      ["Regla cruda", `G = ${raw[1]} → no verde; G = ${dbl[1]} → verde`],
    ],
    result: `Los normalizados son (${n.map((v) => f(v, 3)).join(", ")}) con cualquier luz; la regla cruda cambia de respuesta.`,
    check: `${n.map((v) => f(v, 3)).join(" + ")} = 1: los tres normalizados siempre suman 1.`,
    meaning: "Se clasifica con g normalizado (y un mínimo de brillo para no confundir el negro, donde todo es ruido).",
    pitfall: "Normalizar una lectura casi negra: (3, 6, 2) da proporciones grandes que son puro ruido.",
    variation: ["Con (500, 500, 1000), ¿qué b normalizado?", "0.5."],
    value: n[1],
  });
}

function bayesRedundancy(): WorkedEntry {
  const [prior, hit, fa] = [0.1, 0.95, 0.05];
  const post = (k: number) => (hit ** k * prior) / (hit ** k * prior + fa ** k * (1 - prior));
  return ex({
    title: "Dos sensores para confirmar una baldosa negra",
    problem: `Una de cada diez baldosas que el robot revisa es negra. Cada sensor acierta el ${hit * 100} % de las negras y da falsa alarma en el ${fa * 100} % de las demás. Si uno dice «negra», ¿qué probabilidad hay de que lo sea? ¿Y si dos sensores independientes lo dicen?`,
    context: "Una decisión importante (no entrar a una baldosa) merece más de una evidencia.",
    given: [`Previa: ${prior}`, `Acierto: ${hit}`, `Falsa alarma: ${fa}`],
    unknown: "Probabilidad posterior con uno y con dos sensores.",
    assumptions: ["Fallos independientes: distintos sensores, cables y alimentación.", ILUS],
    principle: "Bayes: P(negra | k sí) = hit^k·p / (hit^k·p + fa^k·(1 − p)).",
    plan: "Aplicar la fórmula con k = 1 y k = 2.",
    steps: [
      ["Un sensor", `${hit}·${prior} / (${hit}·${prior} + ${fa}·${1 - prior}) = ${f(post(1), 3)}`],
      ["Dos sensores", `${f(hit ** 2, 4)}·${prior} / (${f(hit ** 2, 4)}·${prior} + ${f(fa ** 2, 4)}·${1 - prior}) = ${f(post(2), 3)}`],
    ],
    result: `Con un sensor la confianza es ${f(post(1) * 100, 1)} %; con dos que coinciden, ${f(post(2) * 100, 1)} %.`,
    check: `Con un sensor, de cada 1000 baldosas hay ${f(1000 * prior * hit, 0)} aciertos y ${f(1000 * (1 - prior) * fa, 0)} falsas alarmas: ${f(post(1) * 100, 1)} % de las alarmas son reales.`,
    meaning: "Aunque cada sensor parezca bueno, en baldosas raras las falsas alarmas pesan mucho.",
    pitfall: "Montar los dos sensores con el mismo cable: un fallo común hace que coincidan sin ser independientes.",
    variation: ["Si las negras fueran 1 de cada 2, ¿qué confianza da un solo sensor?", `${f(((hit * 0.5) / (hit * 0.5 + fa * 0.5)) * 100, 0)} %.`],
    value: post(2),
  });
}

/* ---------- 3.3 Geometría ---------- */

function tileCoords(): WorkedEntry {
  const L = 30;
  const [a, b] = [
    [0, 0],
    [3, -2],
  ] as const;
  const [dx, dy] = [(b[0] - a[0]) * L, (b[1] - a[1]) * L];
  return ex({
    title: "De la baldosa al centímetro",
    problem: `Con baldosas de ${L} cm y origen en el centro de la de inicio (0, 0), ¿dónde está el centro de la baldosa (${b[0]}, ${b[1]})? ¿Qué distancia hay en línea recta y cuánto recorre el robot si solo se mueve entre baldosas vecinas?`,
    context: "El mapa del robot usa índices de baldosa; la odometría, centímetros.",
    given: [`L = ${L} cm`, `Inicio (${a[0]}, ${a[1]}), destino (${b[0]}, ${b[1]})`, "x crece al este, y al norte"],
    unknown: "Coordenadas del centro, distancia recta y recorrido por baldosas.",
    assumptions: [TILE, "Sin paredes en el camino."],
    principle: "Centro (i·L, j·L); recta √(Δx² + Δy²); por baldosas, (|Δi| + |Δj|)·L.",
    plan: "Multiplicar índices, aplicar Pitágoras y sumar los pasos.",
    steps: [
      ["Centro", `(${b[0]}·${L}, ${b[1]}·${L}) = (${dx}, ${dy}) cm`],
      ["Recta", `√(${dx}² + (${dy})²) = ${f(Math.hypot(dx, dy), 1)} cm`],
      ["Por baldosas", `(${Math.abs(b[0])} + ${Math.abs(b[1])})·${L} = ${(Math.abs(b[0]) + Math.abs(b[1])) * L} cm`],
      ["Rumbo directo", `atan2(${dy}, ${dx}) = ${f(deg(Math.atan2(dy, dx)), 1)}°`],
    ],
    result: `El centro está en (${dx}, ${dy}) cm, a ${f(Math.hypot(dx, dy), 1)} cm en línea recta; moviéndose entre baldosas recorre ${(Math.abs(b[0]) + Math.abs(b[1])) * L} cm.`,
    check: `La recta (${f(Math.hypot(dx, dy), 1)}) es menor que el recorrido por baldosas (${(Math.abs(b[0]) + Math.abs(b[1])) * L}) y mayor que el mayor de los catetos (${Math.max(Math.abs(dx), Math.abs(dy))}).`,
    meaning: "Para planificar se cuentan baldosas; para medir con odometría o sensores se usan centímetros.",
    pitfall: "Poner el origen en una esquina y el robot en el centro: todo queda desplazado media baldosa.",
    variation: ["¿Qué baldosa contiene el punto (−40, 50) cm?", "(round(−40/30), round(50/30)) = (−1, 2)."],
    value: Math.hypot(dx, dy),
  });
}

function sensorToMap(): WorkedEntry {
  const [rx, ry, th] = [60, 30, 90];
  const [sx, sy] = [0, 7];
  const reading = 20;
  const [px, py] = [sx, sy + reading];
  const mx = rx + Math.cos(rad(th)) * px - Math.sin(rad(th)) * py;
  const my = ry + Math.sin(rad(th)) * px + Math.cos(rad(th)) * py;
  return ex({
    title: "Llevar la lectura del sensor lateral al mapa",
    problem: `El robot está en (${rx}, ${ry}) cm mirando al norte (θ = ${th}°). Su sensor izquierdo está a ${sy} cm del centro y lee ${reading} cm. ¿En qué punto del mapa está la pared?`,
    context: "La lectura está en el marco del sensor; el mapa necesita coordenadas del mundo.",
    given: [`Pose del robot: (${rx}, ${ry}), θ = ${th}°`, `Sensor en (${sx}, ${sy}) del robot, apuntando a +y (izquierda)`, `Lectura: ${reading} cm`],
    unknown: "Coordenadas de la pared en el mapa.",
    assumptions: ["Marco del robot: x al frente, y a la izquierda. Mapa: x al este, y al norte."],
    principle: "Sensor → robot (sumar la posición del sensor), luego robot → mapa: x = rx + cos θ·px − sen θ·py; y = ry + sen θ·px + cos θ·py.",
    plan: "Pasar el punto al marco del robot y luego rotarlo y trasladarlo.",
    steps: [
      ["Marco del robot", `(${sx}, ${sy} + ${reading}) = (${px}, ${py})`],
      ["Rotar y trasladar", `x = ${rx} + 0·${px} − 1·${py} = ${f(mx, 0)}; y = ${ry} + 1·${px} + 0·${py} = ${f(my, 0)}`],
    ],
    result: `La pared está en (${f(mx, 0)}, ${f(my, 0)}) cm: ${py} cm al oeste del robot.`,
    check: "Mirando al norte, la izquierda es el oeste: la x baja y la y no cambia.",
    meaning: "El orden importa: primero el montaje del sensor, luego la pose del robot.",
    pitfall: "Olvidar la posición del sensor y usar solo la lectura: la pared queda 7 cm corrida.",
    variation: ["Con θ = 0° (mirando al este), ¿dónde queda la pared?", `(${rx}, ${ry + py}) cm.`],
    value: mx,
  });
}

function twoSideSensors(): WorkedEntry {
  const [d1, d2, sep] = [21, 19, 10];
  const ang = deg(Math.atan((d1 - d2) / sep));
  const dist = ((d1 + d2) / 2) * Math.cos(rad(ang));
  return ex({
    title: "Dos sensores laterales para medir el ángulo con la pared",
    problem: `Dos sensores en el costado derecho, separados ${sep} cm a lo largo del robot, leen ${d1} cm (atrás) y ${d2} cm (adelante). ¿Qué ángulo forma el robot con la pared y a qué distancia perpendicular está su centro?`,
    context: "Si el robot está girado, cada lectura es oblicua; con dos lecturas se calcula el giro y se corrige.",
    given: [`Lectura trasera: ${d1} cm`, `Lectura delantera: ${d2} cm`, `Separación: ${sep} cm`],
    unknown: "Ángulo y distancia perpendicular.",
    assumptions: ["Pared recta; sensores perpendiculares al eje del robot; centro a la mitad entre ambos."],
    principle: "tan θ = (d_atrás − d_adelante)/separación; distancia = promedio·cos θ.",
    plan: "Calcular el ángulo con la diferencia y corregir el promedio.",
    steps: [
      ["Ángulo", `atan((${d1} − ${d2})/${sep}) = ${f(ang, 2)}°`],
      ["Promedio", `(${d1} + ${d2})/2 = ${(d1 + d2) / 2} cm`],
      ["Perpendicular", `${(d1 + d2) / 2}·cos ${f(ang, 2)}° = ${f(dist, 2)} cm`],
    ],
    result: `El robot está girado ${f(ang, 1)}° hacia la pared y su centro está a ${f(dist, 2)} cm de ella.`,
    check: `Con lecturas iguales el ángulo sería 0° y la distancia, el promedio: aquí la corrección es de ${f((d1 + d2) / 2 - dist, 2)} cm.`,
    meaning: "El ángulo sirve para enderezar al robot antes de avanzar; la distancia, para centrarlo en el pasillo.",
    pitfall: "Usar una sola lectura oblicua como distancia: sobrestima la distancia real.",
    variation: ["Con lecturas 18 y 22 cm (la delantera más lejos), ¿hacia dónde está girado?", `Alejándose de la pared, ${f(deg(Math.atan(4 / sep)), 1)}°.`],
    value: ang,
  });
}

/* ---------- 3.4 Programación ---------- */

type Op = ["in", number] | ["out"];

function structures(): WorkedEntry {
  const ops: Op[] = [["in", 4], ["in", 7], ["in", 1], ["out"], ["in", 6], ["out"], ["out"]];
  const run = (take: (a: number[]) => number) => {
    const box: number[] = [];
    const out: number[] = [];
    for (const op of ops) {
      if (op[0] === "in") box.push(op[1]);
      else out.push(box.splice(take(box), 1)[0]!);
    }
    return out;
  };
  const stack = run((a) => a.length - 1);
  const queue = run(() => 0);
  const prio = run((a) => a.indexOf(Math.min(...a)));
  return ex({
    title: "La misma secuencia en pila, cola y cola de prioridad",
    problem: "Aplica meter 4, meter 7, meter 1, sacar, meter 6, sacar, sacar a una pila, a una cola y a una cola de prioridad (sale el menor). ¿Qué sale en cada una?",
    context: "La estructura decide el orden en que se atienden los datos: en un algoritmo de búsqueda, decide por dónde explora.",
    given: ["Operaciones: in 4, in 7, in 1, out, in 6, out, out"],
    unknown: "Salidas de cada estructura.",
    assumptions: ["La cola de prioridad saca el valor menor."],
    principle: "Pila: último en entrar, primero en salir. Cola: primero en entrar, primero en salir. Prioridad: el menor.",
    plan: "Ejecutar la secuencia en las tres estructuras.",
    steps: [
      ["Pila", `sale ${stack.join(", ")}`],
      ["Cola", `sale ${queue.join(", ")}`],
      ["Prioridad", `sale ${prio.join(", ")}`],
    ],
    result: `Pila: ${stack.join(", ")}. Cola: ${queue.join(", ")}. Prioridad: ${prio.join(", ")}.`,
    check: "En las tres quedan 4 − 3 = 1 elemento dentro; cambia cuál.",
    meaning: "DFS usa pila, BFS usa cola y Dijkstra o A* usan cola de prioridad: el mismo esqueleto con otra estructura.",
    pitfall: "Usar list.pop(0) como cola en Python: funciona, pero desplaza toda la lista en cada salida.",
    variation: ["¿Qué queda dentro de la pila al final?", "4."],
  });
}

function stackReturn(): WorkedEntry {
  const path = ["(0,0)", "(1,0)", "(1,1)", "(1,2)", "(2,2)"];
  const pending = new Set(["(1,1)"]);
  const stack = [...path];
  const popped: string[] = [];
  stack.pop();
  while (stack.length && !pending.has(stack[stack.length - 1]!)) popped.push(stack.pop()!);
  return ex({
    title: "Regresar del callejón con una pila",
    problem: `El robot guarda en una pila cada baldosa a la que entra: ${path.join(" → ")}. En (2,2) encuentra un callejón. Solo (1,1) tiene una salida sin explorar. ¿Qué saca de la pila y cuántos movimientos hace para volver?`,
    context: "Para retroceder hay que recordar el camino; la pila entrega las baldosas en el orden inverso al que se visitaron.",
    given: [`Pila: [${path.join(", ")}] (tope a la derecha)`, "Baldosa con salida pendiente: (1,1)"],
    unknown: "Baldosas que se sacan y movimientos de regreso.",
    assumptions: ["Cada movimiento es de una baldosa a su vecina."],
    principle: "pop() devuelve el tope; se retrocede hasta que el tope tenga una salida sin explorar.",
    plan: "Sacar la baldosa actual y seguir sacando hasta llegar a (1,1).",
    steps: [
      ["Sacar el callejón", `pop() → (2,2); el robot se mueve a ${stack.length ? path[path.length - 2] : "-"}`],
      ["Seguir", popped.length ? `pop() → ${popped.join(", ")}` : "-"],
      ["Tope", `${stack[stack.length - 1]}: tiene salida pendiente`],
    ],
    result: `Saca (2,2) y ${popped.join(", ")}; hace ${1 + popped.length} movimientos y queda en ${stack[stack.length - 1]} para explorar la salida nueva.`,
    check: `La pila conserva [${stack.join(", ")}]: justo el camino de regreso al inicio.`,
    meaning: "push y pop tardan lo mismo con 5 o con 500 baldosas: la pila no se vuelve lenta al crecer el mapa.",
    pitfall: "Guardar solo la última baldosa: después de un retroceso el robot ya no sabe por dónde vino.",
    variation: ["Si ninguna baldosa tuviera salidas pendientes, ¿cuántos movimientos para volver al inicio?", `${path.length - 1}.`],
    value: 1 + popped.length,
  });
}

function bfsLevels(): WorkedEntry {
  const adj: Record<string, string[]> = {
    A: ["B", "D"],
    B: ["A", "C"],
    C: ["B", "F"],
    D: ["A", "E"],
    E: ["D", "F"],
    F: ["C", "E", "G"],
    G: ["F"],
  };
  const dist: Record<string, number> = { A: 0 };
  const order: string[] = [];
  const q = ["A"];
  while (q.length) {
    const u = q.shift()!;
    order.push(u);
    for (const v of adj[u]!) if (!(v in dist)) {
      dist[v] = dist[u]! + 1;
      q.push(v);
    }
  }
  const levels = new Map<number, string[]>();
  for (const [k, d] of Object.entries(dist)) levels.set(d, [...(levels.get(d) ?? []), k]);
  return ex({
    title: "BFS por niveles en un laberinto pequeño",
    problem: `Siete baldosas conectadas así: ${Object.entries(adj).map(([k, v]) => `${k}–${v.join("/")}`).join(", ")}. Con una cola, recorre desde A. ¿En qué orden salen y a cuántos pasos está G?`,
    context: "Una cola procesa primero todo lo que está a un paso, luego a dos: así encuentra el camino con menos movimientos.",
    given: [`Conexiones: ${Object.entries(adj).map(([k, v]) => `${k}: ${v.join(", ")}`).join("; ")}`],
    unknown: "Orden de visita y distancia a G.",
    assumptions: ["Vecinos en orden alfabético."],
    principle: "BFS: sacar de la cola, marcar los vecinos nuevos con distancia + 1 y meterlos al final.",
    plan: "Ejecutar BFS y agrupar por distancia.",
    steps: [...levels.entries()].map(([d, ks]) => [`Nivel ${d}`, ks.join(", ")] as [string, string]).concat([["Orden de salida", order.join(", ")]]),
    result: `Salen ${order.join(", ")}; G está a ${dist.G} pasos.`,
    check: `Hay dos caminos a F (por C y por E), ambos de ${dist.F} pasos: BFS no puede dar uno más corto que el nivel en que encuentra la baldosa.`,
    meaning: "En Python, collections.deque saca por el frente sin desplazar la lista.",
    pitfall: "Marcar visitada la baldosa al sacarla en lugar de al meterla: entra repetida en la cola.",
    variation: ["Si se agrega la conexión A–F, ¿a cuántos pasos queda G?", "2."],
    value: dist.G,
  });
}

function dictMap(): WorkedEntry {
  const [W, H] = [20, 20];
  const visited = 37;
  return ex({
    title: "Un diccionario en lugar de una matriz para el mapa",
    problem: `El robot no sabe de antemano el tamaño del laberinto. Reservas una matriz de ${W} × ${H} baldosas por si acaso, pero en la ronda solo visita ${visited}. ¿Cuántas entradas tiene cada opción y cómo se consulta una baldosa no visitada?`,
    context: "Con un diccionario solo existen las baldosas conocidas, y las coordenadas pueden ser negativas.",
    given: [`Matriz: ${W} × ${H}`, `Baldosas visitadas: ${visited}`],
    unknown: "Entradas de cada opción y consulta segura.",
    assumptions: ["El origen es la baldosa de inicio; las coordenadas pueden ser negativas."],
    principle: "Matriz: ancho × alto entradas. Diccionario: una entrada por clave guardada; clave inmutable, por ejemplo una tupla (x, y).",
    plan: "Contar entradas y escribir la consulta.",
    steps: [
      ["Matriz", `${W} × ${H} = ${W * H} entradas`],
      ["Diccionario", `${visited} entradas (${f((visited / (W * H)) * 100, 2)} % de la matriz)`],
      ["Guardar", "mapa[(-2, 3)] = {\"paredes\": \"NE\", \"visitas\": 1}"],
      ["Consultar", "mapa.get((5, 5), None) → None si nunca se visitó"],
    ],
    result: `La matriz guarda ${W * H} entradas; el diccionario, ${visited}. Con .get() se consulta sin error una baldosa no visitada.`,
    check: "La matriz necesitaría desplazar los índices para aceptar (−2, 3); el diccionario no.",
    meaning: "Buscar, insertar y borrar en un dict tardan en promedio lo mismo con 37 o con 3700 claves.",
    pitfall: "Usar una lista [x, y] como clave: Python lanza TypeError porque las listas son mutables.",
    variation: ["Si el robot visita 120 baldosas, ¿cuántas entradas tiene el diccionario?", "120."],
    value: visited,
  });
}

function graphDegrees(): WorkedEntry {
  const adj: Record<string, string[]> = {
    "(0,0)": ["(1,0)"],
    "(1,0)": ["(0,0)", "(2,0)", "(1,1)"],
    "(2,0)": ["(1,0)"],
    "(1,1)": ["(1,0)", "(1,2)"],
    "(1,2)": ["(1,1)", "(0,2)", "(2,2)"],
    "(0,2)": ["(1,2)"],
    "(2,2)": ["(1,2)", "(2,1)"],
    "(2,1)": ["(2,2)"],
  };
  const deg_ = Object.fromEntries(Object.entries(adj).map(([k, v]) => [k, v.length]));
  const sumDeg = Object.values(deg_).reduce((a, b) => a + b, 0);
  const kind = (d: number) => (d === 1 ? "callejón" : d === 2 ? "pasillo o esquina" : "intersección");
  const groups = [1, 2, 3].map((d) => Object.keys(deg_).filter((k) => deg_[k] === d));
  return ex({
    title: "Grados de los nodos: callejones, pasillos e intersecciones",
    problem: "El mapa de un laberinto de 3 × 3 con una baldosa inaccesible se guardó como lista de adyacencia. Calcula el grado de cada nodo, cuántas aristas hay y clasifica las baldosas.",
    context: "El grafo deja de lado las medidas y conserva lo que importa para planificar: qué baldosa conecta con cuál.",
    given: Object.entries(adj).map(([k, v]) => `${k}: ${v.join(", ")}`),
    unknown: "Grados, número de aristas y clasificación.",
    assumptions: ["Conexiones en ambos sentidos (grafo no dirigido)."],
    principle: "Grado = número de vecinos. Suma de grados = 2 × aristas (cada arista cuenta en sus dos extremos).",
    plan: "Contar vecinos, sumar y agrupar por grado.",
    steps: [
      ["Grados", Object.entries(deg_).map(([k, d]) => `${k}:${d}`).join(" ")],
      ["Aristas", `${sumDeg} / 2 = ${sumDeg / 2}`],
      ...groups.map((g, i) => [kind(i + 1), g.join(", ") || "ninguna"] as [string, string]),
    ],
    result: `${Object.keys(adj).length} nodos y ${sumDeg / 2} aristas; ${groups[0]!.length} callejones, ${groups[1]!.length} pasillos o esquinas y ${groups[2]!.length} intersecciones.`,
    check: `Con ${Object.keys(adj).length} nodos y ${sumDeg / 2} aristas, el grafo es un árbol (aristas = nodos − 1): entre dos baldosas hay un único camino.`,
    meaning: "En un árbol no hay ciclos: seguir una pared siempre recorre todo el laberinto.",
    pitfall: "Contar cada arista dos veces al leer la lista de adyacencia.",
    variation: ["Si se quita la pared entre (2,0) y (2,1), ¿sigue siendo un árbol?", `No: ${sumDeg / 2 + 1} aristas con ${Object.keys(adj).length} nodos forman un ciclo.`],
    value: sumDeg / 2,
  });
}

function recursionCalls(): WorkedEntry {
  let calls = 0;
  const paths = (m: number, n: number): number => {
    calls++;
    if (m === 0 || n === 0) return 1;
    return paths(m - 1, n) + paths(m, n - 1);
  };
  const [m, n] = [3, 2];
  const result = paths(m, n);
  const c1 = calls;
  const memo = new Map<string, number>();
  let mcalls = 0;
  const pm = (a: number, b: number): number => {
    mcalls++;
    const k = `${a},${b}`;
    if (memo.has(k)) return memo.get(k)!;
    const v = a === 0 || b === 0 ? 1 : pm(a - 1, b) + pm(a, b - 1);
    memo.set(k, v);
    return v;
  };
  pm(m, n);
  return ex({
    title: "Contar caminos con recursión y con memoria",
    problem: `caminos(m, n) cuenta las rutas en una cuadrícula moviéndose solo a la derecha o hacia abajo: vale 1 si m = 0 o n = 0 y, si no, caminos(m − 1, n) + caminos(m, n − 1). Calcula caminos(${m}, ${n}) y cuenta las llamadas, con y sin guardar los resultados ya calculados.`,
    context: "La recursión resuelve un problema con versiones más pequeñas de sí mismo; sin memoria, repite trabajo.",
    given: [`m = ${m}, n = ${n}`, "Caso base: m = 0 o n = 0"],
    unknown: "Número de caminos y llamadas.",
    assumptions: ["Cada llamada cuenta, incluidas las de caso base."],
    principle: "caminos(m, n) = C(m + n, m). La memoria evita recalcular subproblemas.",
    plan: "Ejecutar ambas versiones y contar.",
    steps: [
      ["Resultado", `caminos(${m}, ${n}) = ${result}`],
      ["Fórmula", `C(${m + n}, ${m}) = ${result}`],
      ["Sin memoria", `${c1} llamadas`],
      ["Con memoria", `${mcalls} llamadas`],
    ],
    result: `Hay ${result} caminos; sin memoria se hacen ${c1} llamadas y con memoria ${mcalls}.`,
    check: `Sin memoria, las llamadas son 2·${result} − 1 = ${2 * result - 1}: cada hoja devuelve 1 y cada nodo interno suma dos.`,
    meaning: "Cada llamada ocupa espacio en la pila hasta que regresa; la profundidad máxima es m + n.",
    pitfall: "Olvidar el caso base: la función se llama sin fin hasta desbordar la pila.",
    variation: ["¿Cuántos caminos hay para (3, 3)?", "20."],
    value: c1,
  });
}

function dfsMoves(): WorkedEntry {
  const adj: Record<string, string[]> = {
    S: ["A", "D"],
    A: ["S", "B"],
    B: ["A", "C"],
    C: ["B"],
    D: ["S", "E", "F"],
    E: ["D"],
    F: ["D", "G", "H"],
    G: ["F"],
    H: ["F"],
  };
  const seen = new Set<string>(["S"]);
  const stack = ["S"];
  const trail = ["S"];
  let moves = 0;
  while (stack.length) {
    const top = stack[stack.length - 1]!;
    const next = adj[top]!.find((v) => !seen.has(v));
    if (next) {
      seen.add(next);
      stack.push(next);
      trail.push(next);
      moves++;
    } else {
      stack.pop();
      if (stack.length) {
        trail.push(stack[stack.length - 1]!);
        moves++;
      }
    }
  }
  return ex({
    title: "Explorar todo con retroceso y volver al inicio",
    problem: `El robot explora en profundidad un laberinto de ${Object.keys(adj).length} baldosas sin ciclos y regresa al inicio S. Conexiones: ${Object.entries(adj).map(([k, v]) => `${k}–${v.join("/")}`).join(", ")}. ¿Qué recorrido hace y cuántos movimientos?`,
    context: "Retroceder en el robot cuesta movimientos reales, no solo un pop().",
    given: [`Conexiones: ${Object.entries(adj).map(([k, v]) => `${k}: ${v.join(", ")}`).join("; ")}`],
    unknown: "Recorrido y número de movimientos.",
    assumptions: ["Vecinos en orden alfabético; cada movimiento es de una baldosa a la vecina."],
    principle: "En un árbol de N baldosas, explorar todo y volver recorre cada una de las N − 1 conexiones dos veces: 2(N − 1).",
    plan: "Simular la búsqueda en profundidad con su pila y contar los movimientos.",
    steps: [
      ["Recorrido", trail.join(" → ")],
      ["Movimientos", `${moves}`],
      ["Fórmula", `2·(${Object.keys(adj).length} − 1) = ${2 * (Object.keys(adj).length - 1)}`],
    ],
    result: `Visita las ${seen.size} baldosas con ${moves} movimientos y termina en S.`,
    check: `El recorrido tiene ${trail.length} posiciones: ${moves} movimientos más la de partida.`,
    meaning: "Elegir primero los ramales cortos no cambia el total en un árbol, pero sí cuándo encuentra cada víctima.",
    pitfall: "Contar solo las baldosas visitadas como el costo: el robot hace casi el doble de movimientos.",
    variation: ["Si no tuviera que volver a S, ¿cuántos movimientos se ahorra como máximo?", "Los del último regreso: la distancia de la última baldosa a S."],
    value: moves,
  });
}

function fsmTrace(): WorkedEntry {
  type S = "AVANZAR" | "GIRAR" | "RETROCEDER" | "SEÑALAR";
  const T: Record<S, Partial<Record<string, S>>> = {
    AVANZAR: { pared: "GIRAR", negra: "RETROCEDER", victima: "SEÑALAR" },
    GIRAR: { libre: "AVANZAR" },
    RETROCEDER: { listo: "GIRAR" },
    SEÑALAR: { listo: "AVANZAR" },
  };
  const events = ["libre", "pared", "libre", "negra", "listo", "pared", "libre", "victima", "listo"];
  let s: S = "AVANZAR";
  let changes = 0;
  const log: [string, string][] = [];
  for (const e of events) {
    const n: S | undefined = T[s][e];
    if (n) {
      log.push([e, `${s} → ${n}`]);
      s = n;
      changes++;
    } else log.push([e, `${s} (sin cambio)`]);
  }
  return ex({
    title: "Seguir una máquina de estados evento por evento",
    problem: `Un robot de laberinto tiene los estados AVANZAR, GIRAR, RETROCEDER y SEÑALAR. Con la tabla de transiciones dada, ¿en qué estado termina tras los eventos ${events.join(", ")}? ¿Cuántos cambios hace?`,
    context: "Cada estado solo atiende sus eventos; lo que no está en la tabla se ignora.",
    given: Object.entries(T).map(([k, v]) => `${k}: ${Object.entries(v).map(([e, n]) => `${e} → ${n}`).join(", ")}`),
    unknown: "Estado final y número de cambios.",
    assumptions: ["Un evento sin transición en el estado actual no cambia nada."],
    principle: "estado = transición[estado][evento], si existe.",
    plan: "Aplicar la tabla a cada evento.",
    steps: log,
    result: `Termina en ${s} tras ${changes} cambios de estado.`,
    check: `${events.length} eventos, ${changes} cambios: ${events.length - changes} eventos no aplicaban en su estado y se ignoraron.`,
    meaning: "Con un switch por estado, añadir un comportamiento nuevo es agregar un estado y sus filas, sin tocar los demás.",
    pitfall: "Revisar todos los sensores en cada vuelta sin estado: el robot reacciona a una pared mientras retrocede de una baldosa negra.",
    variation: ["Si llega «victima» estando en GIRAR, ¿qué pasa?", "Nada: GIRAR no tiene esa transición. Si la víctima importa ahí, hay que añadirla."],
    value: changes,
  });
}

function flashWear(): WorkedEntry {
  const cycles = 100_000;
  const loopHz = 100;
  const tilesPerRound = 80;
  const secs = cycles / loopHz;
  return ex({
    title: "Cuándo guardar el mapa en la memoria flash",
    problem: `Una página de flash soporta del orden de ${cycles.toLocaleString("es-MX")} borrados. Si el programa guarda el mapa en cada vuelta del loop (${loopHz} Hz) siempre en la misma página, ¿cuánto dura? ¿Y si guarda al llegar a cada baldosa nueva (unas ${tilesPerRound} por ronda)?`,
    context: "Guardar el mapa permite recuperarlo tras un reinicio, pero cada escritura desgasta la memoria.",
    given: [`~${cycles.toLocaleString("es-MX")} ciclos por página (valor típico de memorias flash NOR; consulta la hoja de datos de tu módulo)`, `Loop: ${loopHz} Hz`, `${tilesPerRound} baldosas nuevas por ronda`],
    unknown: "Vida útil en ambos casos.",
    assumptions: ["Sin nivelación de desgaste (LittleFS reparte las escrituras y alarga mucho la vida).", ILUS],
    principle: "vida = ciclos / escrituras por unidad de tiempo.",
    plan: "Dividir en ambos casos.",
    steps: [
      ["En cada vuelta", `${cycles} / ${loopHz} = ${secs} s = ${f(secs / 60, 1)} min`],
      ["Por baldosa nueva", `${cycles} / ${tilesPerRound} = ${cycles / tilesPerRound} rondas`],
    ],
    result: `Escribiendo en cada vuelta, la página se gasta en ~${f(secs / 60, 0)} minutos de uso; guardando por baldosa nueva, alcanza para ~${cycles / tilesPerRound} rondas.`,
    check: `La diferencia es el cociente de frecuencias de escritura: ${loopHz} por segundo contra ${tilesPerRound} por ronda.`,
    meaning: "Se guarda en momentos clave (baldosa nueva, antes de una rampa), no en cada iteración. Revisa en las reglas qué se permite conservar entre rondas.",
    pitfall: "Probar el guardado en un bucle rápido durante el desarrollo: se desgasta la flash antes de la competencia.",
    variation: ["Si guardaras una vez por segundo, ¿cuántas horas de uso?", `${f(cycles / 3600, 1)} h.`],
    value: secs,
  });
}

function checksumBlind(): WorkedEntry {
  const sum = (s: string) => [...s].reduce((a, c) => (a + c.charCodeAt(0)) % 256, 0);
  const xor = (s: string) => [...s].reduce((a, c) => a ^ c.charCodeAt(0), 0);
  const msgs = ["L:135,R:80", "L:35,R:80", "L:153,R:80"];
  const baud = 115200;
  const bytes = msgs[0]!.length + 4;
  return ex({
    title: "Lo que un checksum detecta y lo que no",
    problem: `La telemetría envía «${msgs[0]}» con una suma de bytes módulo 256. Se pierde el «1» («${msgs[1]}») o se intercambian dos dígitos («${msgs[2]}»). ¿Lo detecta la suma? ¿Y un XOR de bytes? ¿Cuánto tarda el mensaje a ${baud} baudios?`,
    context: "La telemetría permite saber qué «pensaba» el robot cuando falló, siempre que los datos lleguen íntegros.",
    given: msgs.map((m) => `«${m}»`).concat([`${baud} baudios, 10 bits por byte`, `Mensaje con checksum y fin de línea: ${bytes} bytes`]),
    unknown: "Checksums de cada mensaje y tiempo de transmisión.",
    assumptions: ["Checksum de 1 byte; formato ilustrativo."],
    principle: "Suma y XOR no dependen del orden de los bytes; un CRC sí.",
    plan: "Calcular ambos checksums para los tres mensajes.",
    steps: [
      ...msgs.map((m) => [`«${m}»`, `suma ${sum(m)}, XOR ${xor(m)}`] as [string, string]),
      ["Tiempo", `${bytes}·10/${baud} = ${f(((bytes * 10) / baud) * 1000, 2)} ms`],
    ],
    result: `Ambos detectan el byte perdido (${sum(msgs[1]!)} ≠ ${sum(msgs[0]!)}), pero ninguno el intercambio: «${msgs[2]}» da los mismos valores que el original.`,
    check: "Intercambiar dos caracteres no cambia ni la suma ni el XOR porque las dos operaciones son conmutativas.",
    meaning: "Para errores de orden se usa un CRC (por ejemplo CRC-8) o un número de secuencia por mensaje.",
    pitfall: "Confiar en que «el mensaje llegó con checksum válido» significa «llegó bien».",
    variation: ["¿Cuántos mensajes de este tamaño caben por segundo a 115200 baudios?", `${f(baud / (bytes * 10), 0)}.`],
    value: sum(msgs[0]!),
  });
}

export const WORKED_MAZE_BASE: Record<string, WorkedEntry> = {
  "3.1-001": sweptCircle(),
  "3.1-005": wheelConfig(),
  "3.1-009": backlash(),
  "3.1-010": slipTurns(),
  "3.1-012": bumperStiffness(),
  "3.1-014": repairTime(),
  "3.2-003": hcsr04(),
  "3.2-007": crosstalk(),
  "3.2-012": imuFusion(),
  "3.2-013": mpuRaw(),
  "3.2-017": colorNorm(),
  "3.2-023": bayesRedundancy(),
  "3.3-001": tileCoords(),
  "3.3-009": sensorToMap(),
  "3.3-010": twoSideSensors(),
  "3.4-002": structures(),
  "3.4-003": stackReturn(),
  "3.4-004": bfsLevels(),
  "3.4-006": dictMap(),
  "3.4-008": graphDegrees(),
  "3.4-011": recursionCalls(),
  "3.4-012": dfsMoves(),
  "3.4-013": fsmTrace(),
  "3.4-014": flashWear(),
  "3.4-015": checksumBlind(),
};
