/** Ejemplos resueltos de Rescue Maze (secciones 3.1 a 3.7). */
import { G, deg, ex, f, rad, type WorkedEntry } from "./kit";

const ILUS = "Valores ilustrativos: usa los de tu robot.";
const TILE = "La baldosa de 30 cm es hipotética: confirma la medida en las reglas vigentes.";

function turnRadius(): WorkedEntry {
  const [b, vL, vR, w] = [15, 10, 25, 16];
  const R = (b / 2) * ((vR + vL) / (vR - vL));
  return ex({
    title: "¿Cabe la curva en el pasillo?",
    problem: `Robot de ${w} cm de ancho con ruedas separadas ${b} cm; izquierda a ${vL} cm/s y derecha a ${vR} cm/s. ¿Qué radio describe su centro y cuál su costado exterior?`,
    context: "En un laberinto de pasillos estrechos, el costado exterior es el que toca la pared, no el centro.",
    given: [`b = ${b} cm`, `v_L = ${vL} cm/s`, `v_R = ${vR} cm/s`, `ancho = ${w} cm`],
    unknown: "Radio del centro y del costado exterior.",
    assumptions: ["Ruedas sin deslizamiento.", ILUS],
    principle: "R = (b/2)·(v_R + v_L)/(v_R − v_L); el costado exterior está medio ancho más lejos.",
    plan: "Calcular R y sumarle la mitad del ancho del robot.",
    steps: [
      ["Radio del centro", `(${b}/2)·${vR + vL}/${vR - vL} = ${f(R, 1)} cm`],
      ["Costado exterior", `${f(R, 1)} + ${w}/2 = ${f(R + w / 2, 1)} cm`],
    ],
    result: `Centro a ${f(R, 1)} cm y costado exterior a ${f(R + w / 2, 1)} cm del centro de giro.`,
    check: "Con velocidades iguales el radio sería infinito (recta); con una rueda parada, R = b/2.",
    meaning: "Para girar dentro de una baldosa conviene girar en el lugar (R = 0) en vez de describir un arco.",
    pitfall: "Comparar el radio del centro con el ancho del pasillo, olvidando la mitad del robot.",
    variation: ["Con v_L = −10 y v_R = 10 cm/s, ¿qué radio resulta?", "R = 0: gira sobre su centro."],
    value: R,
  });
}

function diffLoco(): WorkedEntry {
  const [vR, vL, b] = [30, 20, 15];
  const w = (vR - vL) / b;
  return ex({
    title: "Tiempo de un giro de 90°",
    problem: `Ruedas a ${vR} y ${vL} cm/s con separación de ${b} cm. ¿A qué velocidad avanza, cuánto gira por segundo y cuánto tarda en girar 90°?`,
    context: "Saber el tiempo de giro ayuda a verificar con el giroscopio si el giro se completó.",
    given: [`v_R = ${vR} cm/s`, `v_L = ${vL} cm/s`, `b = ${b} cm`],
    unknown: "v, ω y tiempo para 90°.",
    assumptions: ["Velocidades constantes.", "Sin deslizamiento."],
    principle: "v = (v_R + v_L)/2 ; ω = (v_R − v_L)/b.",
    plan: "Calcular v y ω, y dividir π/2 entre ω.",
    steps: [
      ["Avance", `(${vR} + ${vL})/2 = ${(vR + vL) / 2} cm/s`],
      ["Giro", `(${vR} − ${vL})/${b} = ${f(w, 3)} rad/s`],
      ["Tiempo para 90°", `(π/2)/${f(w, 3)} = ${f(Math.PI / 2 / w, 2)} s`],
    ],
    result: `Avanza a ${(vR + vL) / 2} cm/s, gira ${f(w, 2)} rad/s y completa 90° en ${f(Math.PI / 2 / w, 2)} s.`,
    check: "rad/s·s = rad. Si la diferencia de velocidades se duplicara, el tiempo se reduciría a la mitad.",
    meaning: "Durante ese giro el robot avanza más de 50 cm: en un laberinto este tipo de giro no cabe en una baldosa.",
    pitfall: "Medir b entre los bordes exteriores de las ruedas en lugar de entre los puntos de contacto.",
    variation: ["Con v_R = 20 y v_L = −20 cm/s, ¿cuánto tarda en girar 90°?", `ω = 40/${b} = ${f(40 / b, 3)} rad/s → ${f(Math.PI / 2 / (40 / b), 2)} s, sin avanzar.`],
    value: Math.PI / 2 / w,
  });
}

function suspension(): WorkedEntry {
  const [m, mu, Nbump] = [1.6, 0.8, 1.0];
  const N = (m * G) / 4;
  return ex({
    title: "Una rueda que pierde contacto",
    problem: `Un robot de ${m} kg con cuatro ruedas motrices, μ = ${mu}. Al pasar sobre un obstáculo, una rueda baja su normal de ${f(N, 2)} N a ${Nbump} N. ¿Cuánta tracción pierde esa rueda?`,
    context: "Las suspensiones y balancines mantienen las ruedas apoyadas en los obstáculos del laberinto.",
    given: [`m = ${m} kg`, `μ = ${mu}`, `N por rueda en plano = ${f(N, 2)} N`, `N sobre el obstáculo = ${Nbump} N`],
    unknown: "Fuerza máxima de tracción antes y durante el obstáculo.",
    assumptions: ["Peso repartido igual en el plano.", ILUS],
    principle: "F_max = μ·N: la tracción depende de cuánto apoya la rueda.",
    plan: "Calcular F_max con cada normal y comparar.",
    steps: [
      ["En el plano", `${mu}·${f(N, 2)} = ${f(mu * N, 2)} N`],
      ["Sobre el obstáculo", `${mu}·${Nbump} = ${f(mu * Nbump, 2)} N`],
      ["Pérdida", `${f(mu * N - mu * Nbump, 2)} N (${f((1 - Nbump / N) * 100, 0)} %)`],
    ],
    result: `La rueda pasa de ${f(mu * N, 2)} N a ${f(mu * Nbump, 2)} N de tracción posible.`,
    check: "Si la rueda quedara en el aire (N = 0), no aportaría tracción: la fórmula da cero.",
    meaning: "Un balancín reparte el peso entre las dos ruedas de un lado y evita que una quede casi sin apoyo.",
    pitfall: "Subir el par del motor para compensar: la rueda descargada patina antes.",
    variation: ["Si la normal baja a 2 N, ¿cuánta tracción queda?", `${mu}·2 = ${f(mu * 2, 1)} N.`],
    value: mu * Nbump,
  });
}

function encoders(): WorkedEntry {
  const [d, cpr, i] = [65, 12, 30];
  const mm = (Math.PI * d) / (cpr * i);
  return ex({
    title: "Distancia por pulso del encoder",
    problem: `El encoder del motor da ${cpr} pulsos por vuelta del eje del motor; la reductora es ${i}:1 y la rueda mide ${d} mm. ¿Cuántos milímetros avanza el robot por pulso?`,
    context: "Con este número la odometría convierte pulsos en distancia recorrida.",
    given: [`d = ${d} mm`, `CPR = ${cpr}`, `i = ${i}`],
    unknown: "mm por pulso y pulsos por vuelta de rueda.",
    assumptions: ["Se cuenta un solo flanco por pulso (en cuadratura con 4 flancos serían 4 veces más).", "Rueda sin deslizamiento."],
    principle: "mm/pulso = π·d/(CPR·i).",
    plan: "Calcular los pulsos por vuelta de rueda y dividir el perímetro entre ellos.",
    steps: [
      ["Pulsos por vuelta de rueda", `${cpr}·${i} = ${cpr * i}`],
      ["Perímetro", `π·${d} = ${f(Math.PI * d, 1)} mm`],
      ["Resolución", `${f(Math.PI * d, 1)}/${cpr * i} = ${f(mm, 3)} mm/pulso`],
    ],
    result: `${f(mm, 3)} mm por pulso (${cpr * i} pulsos por vuelta de rueda).`,
    check: "Con más reducción hay más pulsos por vuelta de rueda y cada pulso vale menos distancia.",
    meaning: `Una baldosa hipotética de 300 mm equivale a unos ${f(300 / mm, 0)} pulsos.`,
    pitfall: "Usar los pulsos por vuelta del motor como si fueran de la rueda.",
    variation: ["Si cuentas los 4 flancos de la cuadratura, ¿cuántos mm por pulso?", `${f(mm / 4, 3)} mm.`],
    value: mm,
  });
}

function sensorPlacement(): WorkedEntry {
  const [d, half] = [30, 15];
  const w = 2 * d * Math.tan(rad(half));
  return ex({
    title: "Ancho del cono de un ultrasónico",
    problem: `Un sensor ultrasónico con un semiángulo efectivo de ${half}° mira una pared a ${d} cm. ¿Qué ancho de pared «ve»?`,
    context: "Un cono ancho puede detectar la pared de al lado en lugar de la del frente.",
    given: [`d = ${d} cm`, `θ_medio = ${half}°`],
    unknown: "Ancho del cono a esa distancia.",
    assumptions: ["Cono simétrico.", "Semiángulo según la hoja de datos del módulo; el real depende de la superficie."],
    principle: "ancho = 2·d·tan(θ_medio).",
    plan: "Calcular la tangente y multiplicar.",
    steps: [
      ["Tangente", `tan ${half}° = ${f(Math.tan(rad(half)), 3)}`],
      ["Ancho", `2·${d}·${f(Math.tan(rad(half)), 3)} = ${f(w, 1)} cm`],
    ],
    result: `El sensor ve una franja de unos ${f(w, 0)} cm de ancho.`,
    check: "A la mitad de distancia el ancho se reduce a la mitad.",
    meaning: "Coloca los sensores laterales apuntando al centro de la pared de la baldosa, lejos de las esquinas.",
    pitfall: "Montar el sensor muy cerca del borde del chasis: el cono choca con el propio robot.",
    variation: ["A 60 cm, ¿qué ancho ve?", `${f(2 * 60 * Math.tan(rad(half)), 1)} cm.`],
    value: w,
  });
}

function dispenser(): WorkedEntry {
  const [steps, micro, positions] = [200, 8, 6];
  const stepAngle = 360 / (steps * micro);
  const ideal = 360 / positions / stepAngle;
  return ex({
    title: "Pulsos para el dispensador de kits",
    problem: `Un motor paso a paso de ${steps} pasos con micropaso ${micro} mueve un tambor de ${positions} posiciones. ¿Cuántos pulsos por posición?`,
    context: "El dispensador debe soltar exactamente un kit; un error acumulado lo desalinea tras varias entregas.",
    given: [`pasos = ${steps}`, `micro = ${micro}`, `posiciones = ${positions}`],
    unknown: "Pulsos por posición y error de redondeo.",
    assumptions: ["El motor no pierde pasos.", ILUS],
    principle: "pulsos = round(ángulo/(360°/(pasos·micro))).",
    plan: "Calcular el ángulo por pulso, el ángulo por posición y dividir.",
    steps: [
      ["Ángulo por pulso", `360/(${steps}·${micro}) = ${f(stepAngle, 3)}°`],
      ["Ángulo por posición", `360/${positions} = ${360 / positions}°`],
      ["Pulsos ideales", `${360 / positions}/${f(stepAngle, 3)} = ${f(ideal, 2)}`],
      ["Redondeo", `${Math.round(ideal)} pulsos, error ${f((Math.round(ideal) - ideal) * stepAngle, 3)}° por posición`],
    ],
    result: `${Math.round(ideal)} pulsos por posición, con ${f((Math.round(ideal) - ideal) * stepAngle, 3)}° de error cada vez.`,
    check: `Tras ${positions} posiciones el error acumulado sería ${f((Math.round(ideal) - ideal) * stepAngle * positions, 2)}°: hay que corregirlo.`,
    meaning: "Calcula la posición absoluta (pulsos = round(k·ideal)) en vez de sumar pulsos redondeados: el error no se acumula.",
    pitfall: "Sumar siempre el mismo número redondeado de pulsos.",
    variation: ["Sin micropaso, ¿cuántos pulsos por posición?", `${f(360 / positions / (360 / steps), 2)} → ${Math.round(360 / positions / (360 / steps))} pulsos.`],
    value: ideal,
  });
}

function sound(): WorkedEntry {
  const [T, fr] = [30, 40000];
  const c = 331.3 + 0.606 * T;
  return ex({
    title: "Velocidad del sonido en un día caluroso",
    problem: `La sala de competencia está a ${T} °C. ¿A qué velocidad viaja el sonido y qué longitud de onda tiene el pulso de ${fr / 1000} kHz del HC-SR04?`,
    context: "El ultrasónico calcula distancias con la velocidad del sonido: si está mal, todas las distancias están mal.",
    given: [`T = ${T} °C`, `f = ${fr / 1000} kHz (frecuencia de la hoja de datos del HC-SR04)`],
    unknown: "Velocidad c y longitud de onda λ.",
    assumptions: ["Aire seco a presión normal (aproximación lineal)."],
    principle: "c ≈ 331.3 + 0.606·T ; λ = c/f.",
    plan: "Calcular c con la temperatura y dividir entre la frecuencia.",
    steps: [
      ["Velocidad", `331.3 + 0.606·${T} = ${f(c, 1)} m/s`],
      ["Longitud de onda", `${f(c, 1)}/${fr} = ${f((c / fr) * 1000, 2)} mm`],
    ],
    result: `c ≈ ${f(c, 1)} m/s y λ ≈ ${f((c / fr) * 1000, 1)} mm.`,
    check: "A 20 °C la fórmula da unos 343 m/s, el valor de referencia habitual.",
    meaning: `Usar 340 m/s a ${T} °C da un error de ${f(((c - 340) / c) * 100, 1)} % en cada distancia.`,
    pitfall: "Usar una constante fija sin considerar la temperatura de la sala.",
    variation: ["A 10 °C, ¿qué velocidad tiene el sonido?", `${f(331.3 + 0.606 * 10, 1)} m/s.`],
    value: c,
  });
}

function tof(): WorkedEntry {
  const [c, t] = [343, 0.0029];
  const d = (c * t) / 2;
  return ex({
    title: "Distancia desde el tiempo del eco",
    problem: `El eco del ultrasónico tarda ${t * 1000} ms en volver; el aire está a 20 °C (c = ${c} m/s). ¿A qué distancia está la pared?`,
    context: "Es la medida básica para decidir si hay pared en cada lado de la baldosa.",
    given: [`c = ${c} m/s`, `t = ${t * 1000} ms (ida y vuelta)`],
    unknown: "Distancia d.",
    assumptions: ["Superficie perpendicular al sensor.", "Velocidad del sonido constante."],
    principle: "d = c·t/2: el sonido recorre la distancia dos veces.",
    plan: "Multiplicar velocidad por tiempo y dividir entre dos.",
    steps: [
      ["Recorrido total", `${c}·${t} = ${f(c * t, 3)} m`],
      ["Distancia", `${f(c * t, 3)}/2 = ${f(d, 3)} m`],
    ],
    result: `d ≈ ${f(d * 100, 1)} cm.`,
    check: "Sin dividir entre 2 saldría casi un metro: el doble de lo que el robot ve.",
    meaning: "Con una baldosa hipotética de 30 cm, una pared a ~50 cm está en la baldosa siguiente, no en la actual.",
    pitfall: "Olvidar el viaje de ida y vuelta.",
    variation: ["¿Qué tiempo daría una pared a 10 cm?", `t = 2·0.1/${c} = ${f((0.2 / c) * 1e6, 0)} µs.`],
    value: d,
  });
}

function lidar(): WorkedEntry {
  const [d, th] = [1.5, 135];
  return ex({
    title: "Punto del LiDAR en coordenadas del robot",
    problem: `El LiDAR mide ${d} m en el ángulo ${th}°. ¿Dónde está ese punto en el marco del robot?`,
    context: "Cada medida del barrido se convierte en un punto (x, y) para dibujar las paredes.",
    given: [`d = ${d} m`, `θ = ${th}°`],
    unknown: "Coordenadas (x, y).",
    assumptions: ["θ medido desde el frente del robot, antihorario.", "LiDAR en el centro del robot."],
    principle: "x = d·cos θ ; y = d·sin θ.",
    plan: "Aplicar las dos fórmulas.",
    steps: [
      ["x", `${d}·cos ${th}° = ${f(d * Math.cos(rad(th)), 3)} m`],
      ["y", `${d}·sin ${th}° = ${f(d * Math.sin(rad(th)), 3)} m`],
    ],
    result: `(${f(d * Math.cos(rad(th)), 2)}, ${f(d * Math.sin(rad(th)), 2)}) m: atrás y a la izquierda.`,
    check: "Ángulos entre 90° y 180° deben dar x negativa e y positiva: así es.",
    meaning: "Un barrido completo da cientos de puntos; las paredes aparecen como puntos alineados.",
    pitfall: "Mezclar el sentido de giro del LiDAR (horario en algunos modelos) con la convención antihoraria del mapa.",
    variation: ["¿Dónde queda una medida de 0.8 m a 270°?", `(${f(0.8 * Math.cos(rad(270)), 2)}, ${f(0.8 * Math.sin(rad(270)), 2)}) m: a la derecha.`],
    value: d * Math.cos(rad(th)),
  });
}

function precision(): WorkedEntry {
  const [s, n] = [1.2, 9];
  return ex({
    title: "Promediar mejora la precisión, no la exactitud",
    problem: `Un sensor tiene una dispersión de σ = ${s} cm. Si promedias ${n} lecturas, ¿qué dispersión tiene el promedio? Si el sensor tiene un sesgo de +2 cm, ¿lo corrige el promedio?`,
    context: "Distinguir precisión (repetibilidad) de exactitud (cercanía al valor real) evita confiar en promedios sesgados.",
    given: [`σ = ${s} cm`, `n = ${n}`, "sesgo = +2 cm"],
    unknown: "σ del promedio y efecto sobre el sesgo.",
    assumptions: ["Ruido independiente entre lecturas."],
    principle: "σ_media = σ/√n; el sesgo se mantiene igual en el promedio.",
    plan: "Aplicar la fórmula y razonar sobre el sesgo.",
    steps: [
      ["Dispersión del promedio", `${s}/√${n} = ${f(s / Math.sqrt(n), 2)} cm`],
      ["Sesgo", "promedio de (valor real + 2 + ruido) = valor real + 2 + ruido menor"],
    ],
    result: `La dispersión baja a ${f(s / Math.sqrt(n), 2)} cm, pero el sesgo de +2 cm sigue intacto.`,
    check: "Con n = 1 el promedio tiene la misma dispersión que una lectura, como debe ser.",
    meaning: "El sesgo se corrige calibrando contra una distancia conocida, no promediando.",
    pitfall: "Creer que un promedio muy estable es correcto.",
    variation: ["¿Cuántas lecturas bajan σ a 0.3 cm?", `n = (${s}/0.3)² = ${f((s / 0.3) ** 2, 0)}.`],
    value: s / Math.sqrt(n),
  });
}

function accTilt(): WorkedEntry {
  const [ax, az] = [3.36, 9.22];
  return ex({
    title: "Inclinación desde el acelerómetro",
    problem: `Con el robot quieto en una rampa, el acelerómetro mide a_x = ${ax} m/s² y a_z = ${az} m/s². ¿Qué inclinación tiene?`,
    context: "Detectar la rampa permite al robot cambiar de comportamiento (más potencia, otra velocidad).",
    given: [`a_x = ${ax} m/s²`, `a_z = ${az} m/s²`],
    unknown: "Ángulo de inclinación θ.",
    assumptions: ["Robot quieto: el acelerómetro solo mide la gravedad.", "Ejes del sensor alineados con el robot."],
    principle: "θ = atan2(a_x, a_z): la gravedad se reparte entre los ejes según la inclinación.",
    plan: "Calcular el ángulo con atan2 y comprobar que la magnitud sea g.",
    steps: [
      ["Ángulo", `atan2(${ax}, ${az}) = ${f(deg(Math.atan2(ax, az)), 1)}°`],
      ["Magnitud", `√(${ax}² + ${az}²) = ${f(Math.hypot(ax, az), 2)} m/s²`],
    ],
    result: `θ ≈ ${f(deg(Math.atan2(ax, az)), 0)}°.`,
    check: `La magnitud (${f(Math.hypot(ax, az), 2)} m/s²) es casi ${G}: confirma que el robot está quieto y la lectura es confiable.`,
    meaning: "Si la magnitud se aleja de g, el robot está acelerando o vibrando y el ángulo no es confiable.",
    pitfall: "Usar atan(a_x/a_z) y perder el cuadrante cuando a_z es negativa.",
    variation: ["Si a_x = 0 y a_z = 9.81, ¿qué inclinación hay?", "0°: piso plano."],
    value: deg(Math.atan2(ax, az)),
  });
}

function complementary(): WorkedEntry {
  const [dt, a] = [0.005, 0.95];
  const tau = (a * dt) / (1 - a);
  return ex({
    title: "Constante de tiempo del filtro complementario",
    problem: `Un filtro complementario corre cada ${dt * 1000} ms con α = ${a}. ¿Cuál es su constante de tiempo?`,
    context: "τ dice a partir de qué duración se confía en el acelerómetro y por debajo en el giroscopio.",
    given: [`Δt = ${dt} s`, `α = ${a}`],
    unknown: "τ.",
    assumptions: ["α constante.", "Ciclo de duración fija."],
    principle: "τ = α·Δt/(1 − α).",
    plan: "Sustituir los datos.",
    steps: [
      ["Peso del acelerómetro por ciclo", `1 − ${a} = ${f(1 - a, 2)}`, "Cuanto menor es, más ciclos tarda el acelerómetro en corregir."],
      ["Constante de tiempo", `${a}·${dt}/(1 − ${a}) = ${f(tau, 3)} s`],
    ],
    result: `τ ≈ ${f(tau * 1000, 0)} ms.`,
    check: "Si α se acerca a 1, τ crece: el filtro confía más tiempo en el giroscopio.",
    meaning: "Cambios más lentos que ~0.1 s siguen al acelerómetro; más rápidos, al giroscopio.",
    pitfall: "Cambiar la frecuencia del ciclo sin ajustar α: τ cambia sin que lo notes.",
    variation: ["¿Qué α da τ = 0.5 s con el mismo Δt?", `α = τ/(τ + Δt) = ${f(0.5 / (0.5 + dt), 4)}.`],
    value: tau,
  });
}

function tempResolution(): WorkedEntry {
  const [vref, n, k] = [3.3, 12, 0.01];
  const dT = vref / 2 ** n / k;
  return ex({
    title: "Resolución de un sensor de temperatura analógico",
    problem: `Un sensor analógico entrega ${k * 1000} mV/°C a un ADC de ${n} bits con referencia de ${vref} V. ¿Cuál es la resolución en grados?`,
    context: "Las víctimas térmicas se detectan por diferencia de temperatura; la resolución dice qué diferencia mínima se distingue.",
    given: [`V_ref = ${vref} V`, `n = ${n} bits`, `k = ${k * 1000} mV/°C`],
    unknown: "Resolución ΔT.",
    assumptions: ["ADC lineal e ideal.", ILUS],
    principle: "ΔT = (V_ref/2ⁿ)/k.",
    plan: "Calcular el LSB en voltios y dividir entre la sensibilidad.",
    steps: [
      ["LSB", `${vref}/${2 ** n} = ${f((vref / 2 ** n) * 1000, 3)} mV`],
      ["Resolución", `${f((vref / 2 ** n) * 1000, 3)}/${k * 1000} = ${f(dT, 3)} °C`],
    ],
    result: `ΔT ≈ ${f(dT, 2)} °C por código.`,
    check: "Más bits o más sensibilidad bajan ΔT; con 10 bits sería 4 veces mayor.",
    meaning: "En la ESP32 el ADC no es lineal en los extremos: la resolución nominal no garantiza esa exactitud. Calibra contra un termómetro.",
    pitfall: "Confundir resolución con exactitud.",
    variation: ["Con 10 bits y 5 V, ¿qué resolución resulta?", `(5/1024)/${k} = ${f(5 / 1024 / k, 3)} °C.`],
    value: dT,
  });
}

function distributedPower(): WorkedEntry {
  const [vin, vout] = [11.1, 5.1];
  const D = vout / vin;
  return ex({
    title: "Ciclo de trabajo del buck de la computadora",
    problem: `Un buck ideal debe dar ${vout} V desde una batería de ${vin} V. ¿Qué ciclo de trabajo usa? ¿Qué pasa cuando la batería baja a 7.4 V?`,
    context: "Alimentar la computadora desde su propio convertidor la aísla de los picos de los motores.",
    given: [`V_in = ${vin} V (luego 7.4 V)`, `V_out = ${vout} V`],
    unknown: "D en cada caso.",
    assumptions: ["Buck ideal en conducción continua."],
    principle: "V_out = D·V_in.",
    plan: "Despejar D con cada voltaje de entrada.",
    steps: [
      ["Batería llena", `D = ${vout}/${vin} = ${f(D, 3)}`],
      ["Batería baja", `D = ${vout}/7.4 = ${f(vout / 7.4, 3)}`],
    ],
    result: `D pasa de ${f(D * 100, 0)} % a ${f((vout / 7.4) * 100, 0)} %: el convertidor compensa la descarga.`,
    check: "D nunca puede superar 1: un buck no puede dar más voltaje del que recibe.",
    meaning: "Mientras V_in sea mayor que V_out más el margen del convertidor, la computadora recibe 5.1 V estables.",
    pitfall: "Alimentar la computadora desde el mismo regulador que los servos.",
    variation: ["¿A qué voltaje de entrada D llegaría a 1?", `${vout} V; en la práctica el convertidor deja de regular antes.`],
    value: D,
  });
}

function localGlobal(): WorkedEntry {
  const [x, y, th, lx, ly] = [60, 30, 90, 5, -18];
  const xg = x + lx * Math.cos(rad(th)) - ly * Math.sin(rad(th));
  const yg = y + lx * Math.sin(rad(th)) + ly * Math.cos(rad(th));
  return ex({
    title: "Pared vista por el sensor derecho",
    problem: `El robot está en (${x}, ${y}) cm mirando a ${th}° (norte). Su sensor derecho detecta la pared en el punto (${lx}, ${ly}) cm del marco del robot. ¿Dónde está la pared en el mapa?`,
    context: "Para construir el mapa, cada detección local se lleva al marco global.",
    given: [`pose = (${x}, ${y}, ${th}°)`, `punto local = (${lx}, ${ly}) cm`],
    unknown: "Punto global (x_g, y_g).",
    assumptions: ["x local hacia el frente, y local hacia la izquierda.", "Pose exacta."],
    principle: "x_g = x + l_x·cos θ − l_y·sin θ ; y_g = y + l_x·sin θ + l_y·cos θ.",
    plan: "Rotar el punto local por θ y trasladarlo a la pose.",
    steps: [
      ["x_g", `${x} + ${lx}·cos ${th}° − (${ly})·sin ${th}° = ${f(xg, 1)} cm`],
      ["y_g", `${y} + ${lx}·sin ${th}° + (${ly})·cos ${th}° = ${f(yg, 1)} cm`],
    ],
    result: `La pared está en (${f(xg, 1)}, ${f(yg, 1)}) cm del mapa.`,
    check: "Mirando al norte, la derecha del robot es el este: la pared debe tener x mayor que el robot. Así es.",
    meaning: "La pared se registra en la baldosa del este, no en la del robot.",
    pitfall: "Usar el ángulo en grados dentro de funciones que esperan radianes.",
    variation: ["Si el robot mirara al sur (270°), ¿dónde quedaría ese mismo punto?", `(${f(x + lx * Math.cos(rad(270)) - ly * Math.sin(rad(270)), 1)}, ${f(y + lx * Math.sin(rad(270)) + ly * Math.cos(rad(270)), 1)}) cm: ahora al oeste.`],
    value: xg,
  });
}

function angles(): WorkedEntry {
  const [d, r] = [45, 7];
  return ex({
    title: "Grados, radianes y arco de giro",
    problem: `El robot gira ${d * 2}° sobre su centro; cada rueda está a ${r} cm del centro. ¿Cuántos radianes gira y cuánto recorre cada rueda?`,
    context: "Para girar con encoders hay que pasar el ángulo a distancia de rueda, y eso exige radianes.",
    given: [`ángulo = ${d * 2}°`, `r = ${r} cm`],
    unknown: "Ángulo en radianes y arco de cada rueda.",
    assumptions: ["Giro en el lugar.", "Ruedas sin deslizamiento."],
    principle: "θ_rad = θ_grados·π/180; arco = r·θ_rad.",
    plan: "Convertir a radianes y multiplicar por el radio.",
    steps: [
      ["Radianes", `${d * 2}·π/180 = ${f(rad(d * 2), 4)} rad`],
      ["Arco", `${r}·${f(rad(d * 2), 4)} = ${f(r * rad(d * 2), 2)} cm`],
    ],
    result: `${f(rad(d * 2), 3)} rad; cada rueda recorre ${f(r * rad(d * 2), 2)} cm (una hacia adelante y otra hacia atrás).`,
    check: "Una vuelta completa (2π rad) daría el perímetro 2π·r: 90° es la cuarta parte.",
    meaning: "Con la resolución del encoder se obtiene cuántos pulsos contar en cada rueda para girar 90°.",
    pitfall: "Usar el arco en grados: r·90 da un número sin sentido físico.",
    variation: ["¿Cuántos radianes son 45°?", `${f(rad(45), 4)} rad.`],
    value: r * rad(d * 2),
  });
}

function euclid(): WorkedEntry {
  const [a, b] = [
    [1, 2],
    [4, 6],
  ];
  const dE = Math.hypot(b[0]! - a[0]!, b[1]! - a[1]!);
  return ex({
    title: "Distancia en línea recta entre baldosas",
    problem: `¿Qué distancia en línea recta hay entre la baldosa (${a.join(", ")}) y la (${b.join(", ")})?`,
    context: "La distancia euclidiana sirve como estimación optimista del camino restante.",
    given: [`A = (${a.join(", ")})`, `B = (${b.join(", ")})`, TILE],
    unknown: "d_E en baldosas y en cm.",
    assumptions: ["Distancia entre centros de baldosa."],
    principle: "d_E = √((x₂ − x₁)² + (y₂ − y₁)²).",
    plan: "Restar coordenadas, elevar al cuadrado, sumar y sacar la raíz.",
    steps: [
      ["Diferencias", `Δx = ${b[0]! - a[0]!} ; Δy = ${b[1]! - a[1]!}`],
      ["Distancia", `√(${(b[0]! - a[0]!) ** 2} + ${(b[1]! - a[1]!) ** 2}) = ${f(dE, 2)} baldosas`],
      ["En centímetros", `${f(dE, 2)}·30 = ${f(dE * 30, 0)} cm`],
    ],
    result: `${f(dE, 2)} baldosas (${f(dE * 30, 0)} cm con la baldosa hipotética).`,
    check: "Es menor que la distancia Manhattan (7 baldosas), como debe ser: la recta es el camino más corto.",
    meaning: "En un laberinto sin diagonales el robot nunca puede recorrerla: es una cota inferior.",
    pitfall: "Usarla como costo real del camino en una cuadrícula sin diagonales.",
    variation: ["¿Y entre (0, 0) y (2, 2)?", `√8 = ${f(Math.sqrt(8), 2)} baldosas.`],
    value: dE,
  });
}

function manhattan(): WorkedEntry {
  const [a, b] = [
    [1, 2],
    [5, 7],
  ];
  const dM = Math.abs(b[0]! - a[0]!) + Math.abs(b[1]! - a[1]!);
  return ex({
    title: "Pasos mínimos en una cuadrícula",
    problem: `En un laberinto sin paredes interiores ni diagonales, ¿cuántas baldosas recorre como mínimo el robot de (${a.join(", ")}) a (${b.join(", ")})?`,
    context: "La distancia Manhattan es la heurística natural de A* en Rescue Maze.",
    given: [`A = (${a.join(", ")})`, `B = (${b.join(", ")})`],
    unknown: "d_M.",
    assumptions: ["Movimientos solo en los cuatro sentidos.", "Costo 1 por baldosa."],
    principle: "d_M = |x₂ − x₁| + |y₂ − y₁|.",
    plan: "Sumar los valores absolutos de las diferencias.",
    steps: [
      ["Diferencias", `Δx = ${b[0]! - a[0]!} ; Δy = ${b[1]! - a[1]!}`, "Cada baldosa recorrida cambia solo una coordenada."],
      ["Distancia", `|${b[0]} − ${a[0]}| + |${b[1]} − ${a[1]}| = ${dM}`],
    ],
    result: `${dM} baldosas.`,
    check: `Es mayor o igual que la euclidiana (${f(Math.hypot(b[0]! - a[0]!, b[1]! - a[1]!), 2)}) y menor o igual que cualquier camino real con paredes.`,
    meaning: "Como nunca sobrestima, A* con esta heurística encuentra el camino más corto.",
    pitfall: "Olvidar el valor absoluto: un desplazamiento negativo restaría.",
    variation: ["¿Y de (5, 5) a (2, 7)?", "|2 − 5| + |7 − 5| = 5."],
    value: dM,
  });
}

function displacement(): WorkedEntry {
  const moves = [
    [30, 0],
    [0, 60],
    [-10, 0],
  ];
  const R = moves.reduce((acc, m) => [acc[0]! + m[0]!, acc[1]! + m[1]!], [0, 0]);
  return ex({
    title: "Tres tramos de exploración",
    problem: `El robot recorre ${moves.map((m) => `(${m.join(", ")})`).join(", ")} cm. ¿Cuál es su desplazamiento total y a qué distancia del inicio queda?`,
    context: "Sumar desplazamientos permite saber cuánto falta para volver al inicio.",
    given: moves.map((m, i) => `tramo ${i + 1} = (${m.join(", ")}) cm`),
    unknown: "R y |R|.",
    assumptions: ["Todos los tramos en el marco del mapa."],
    principle: "R = suma por componentes ; |R| = √(R_x² + R_y²).",
    plan: "Sumar componentes y calcular la magnitud.",
    steps: [
      ["Componentes", `R = (${R.join(", ")}) cm`],
      ["Magnitud", `√(${R[0]}² + ${R[1]}²) = ${f(Math.hypot(R[0]!, R[1]!), 2)} cm`],
      ["Recorrido real", `${moves.reduce((a, m) => a + Math.hypot(m[0]!, m[1]!), 0)} cm`],
    ],
    result: `R = (${R.join(", ")}) cm a ${f(Math.hypot(R[0]!, R[1]!), 1)} cm del inicio, tras recorrer ${moves.reduce((a, m) => a + Math.hypot(m[0]!, m[1]!), 0)} cm.`,
    check: "El desplazamiento nunca supera el recorrido.",
    meaning: "Para volver, el robot necesita el vector −R, aunque el laberinto lo obligue a un camino más largo.",
    pitfall: "Confundir distancia recorrida con desplazamiento.",
    variation: ["Si agrega un tramo (−20, −60), ¿dónde queda?", "R = (0, 0): de regreso en el inicio."],
    value: Math.hypot(R[0]!, R[1]!),
  });
}

function rotation(): WorkedEntry {
  const [px, py, th] = [20, 5, 30];
  const qx = px * Math.cos(rad(th)) - py * Math.sin(rad(th));
  const qy = px * Math.sin(rad(th)) + py * Math.cos(rad(th));
  return ex({
    title: "Rotar un punto 30°",
    problem: `Un punto (${px}, ${py}) cm se rota ${th}° alrededor del origen. ¿Dónde queda?`,
    context: "Rotar es la mitad de toda transformación entre el marco del robot y el del mapa.",
    given: [`p = (${px}, ${py}) cm`, `θ = ${th}°`],
    unknown: "q = (q_x, q_y).",
    assumptions: ["Rotación antihoraria alrededor del origen."],
    principle: "q_x = p_x·cos θ − p_y·sin θ ; q_y = p_x·sin θ + p_y·cos θ.",
    plan: "Sustituir en la matriz de rotación.",
    steps: [
      ["q_x", `${px}·${f(Math.cos(rad(th)), 3)} − ${py}·${f(Math.sin(rad(th)), 3)} = ${f(qx, 2)} cm`],
      ["q_y", `${px}·${f(Math.sin(rad(th)), 3)} + ${py}·${f(Math.cos(rad(th)), 3)} = ${f(qy, 2)} cm`],
    ],
    result: `q ≈ (${f(qx, 2)}, ${f(qy, 2)}) cm.`,
    check: `La distancia al origen se conserva: |p| = ${f(Math.hypot(px, py), 2)} y |q| = ${f(Math.hypot(qx, qy), 2)}.`,
    meaning: "Una rotación nunca cambia distancias: si cambian, la matriz está mal escrita.",
    pitfall: "Poner el signo menos en la segunda fila: eso rota en sentido contrario.",
    variation: ["¿Dónde queda (20, 5) rotado 90°?", "(−5, 20) cm."],
    value: qx,
  });
}

function bayesVictim(): WorkedEntry {
  const [pA, pBA, pBnA] = [0.2, 0.85, 0.1];
  const pB = pBA * pA + pBnA * (1 - pA);
  return ex({
    title: "Probabilidad de víctima tras una detección",
    problem: `Antes de mirar, el robot estima ${pA * 100} % de que haya una víctima en la pared. El detector da positivo el ${pBA * 100} % de las veces si hay víctima y el ${pBnA * 100} % si no la hay. Da positivo. ¿Qué probabilidad hay de víctima?`,
    context: "Decidir si entregar un kit con una sola detección puede costar penalizaciones.",
    given: [`P(A) = ${pA}`, `P(B | A) = ${pBA}`, `P(B | ¬A) = ${pBnA}`],
    unknown: "P(A | B).",
    assumptions: ["Probabilidades estimadas con pruebas en condiciones de competencia."],
    principle: "P(A | B) = P(B | A)·P(A)/P(B), con P(B) = P(B | A)·P(A) + P(B | ¬A)·P(¬A).",
    plan: "Calcular P(B) por probabilidad total y aplicar Bayes.",
    steps: [
      ["P(B)", `${pBA}·${pA} + ${pBnA}·${1 - pA} = ${f(pB, 3)}`],
      ["P(A | B)", `${pBA}·${pA}/${f(pB, 3)} = ${f((pBA * pA) / pB, 3)}`],
    ],
    result: `${f(((pBA * pA) / pB) * 100, 0)} % de que haya víctima.`,
    check: "El resultado es mayor que la creencia previa (20 %) pero lejos del 85 % del detector.",
    meaning: "Una segunda observación desde otro ángulo antes de entregar el kit reduce los errores.",
    pitfall: "Tomar P(B | A) = 85 % como la probabilidad de que haya víctima.",
    variation: ["Si P(A) fuera 0.5, ¿qué resultaría?", `${f((pBA * 0.5) / (pBA * 0.5 + pBnA * 0.5), 3)}.`],
    value: (pBA * pA) / pB,
  });
}

function normal(): WorkedEntry {
  const [mu, s, x] = [50, 1.5, 53];
  const z = (x - mu) / s;
  const pdf = (1 / (s * Math.sqrt(2 * Math.PI))) * Math.exp(-((x - mu) ** 2) / (2 * s * s));
  return ex({
    title: "¿Qué tan rara es una lectura?",
    problem: `Las lecturas de un sensor a una pared a 50 cm siguen una normal con μ = ${mu} cm y σ = ${s} cm. ¿Qué tan lejos de la media está una lectura de ${x} cm y qué fracción de lecturas cae dentro de ±2σ?`,
    context: "Modelar el ruido como normal permite decidir si una lectura es plausible o un error.",
    given: [`μ = ${mu} cm`, `σ = ${s} cm`, `x = ${x} cm`],
    unknown: "Distancia en desviaciones estándar y densidad en x.",
    assumptions: ["Ruido gaussiano sin sesgo."],
    principle: "f(x) = (1/(σ√(2π)))·e^(−(x−μ)²/(2σ²)); ±1σ contiene ~68.3 % y ±2σ ~95.4 %.",
    plan: "Calcular z = (x − μ)/σ y la densidad en x.",
    steps: [
      ["z", `(${x} − ${mu})/${s} = ${f(z, 2)}`],
      ["Densidad", `f(${x}) = ${f(pdf, 4)} por cm`],
      ["Intervalo ±2σ", `[${mu - 2 * s}, ${mu + 2 * s}] cm contiene ~95.4 %`],
    ],
    result: `La lectura está a ${f(z, 0)}σ de la media; solo ~2.3 % de las lecturas supera ${x} cm.`,
    check: "La densidad máxima, en x = μ, es 1/(σ√(2π)) ≈ " + f(1 / (s * Math.sqrt(2 * Math.PI)), 3) + "; en x la densidad es mucho menor.",
    meaning: "Una lectura de 60 cm (más de 6σ) casi seguro es un error o un objeto distinto a la pared.",
    pitfall: "Confundir la densidad f(x) con una probabilidad: la probabilidad es el área bajo la curva.",
    variation: ["¿Qué intervalo contiene ~68 % de las lecturas?", `[${mu - s}, ${mu + s}] cm.`],
    value: z,
  });
}

function errorAccum(): WorkedEntry {
  const [b, s, n] = [0.5, 1.5, 16];
  return ex({
    title: "Error tras 16 baldosas",
    problem: `Cada baldosa recorrida agrega un error sistemático de ${b} mm y uno aleatorio con σ = ${s} mm. ¿Qué error se acumula tras ${n} baldosas?`,
    context: "La odometría pura siempre deriva; saber cuánto dice cada cuánto hay que corregir con las paredes.",
    given: [`b = ${b} mm`, `σ = ${s} mm`, `n = ${n}`],
    unknown: "Error sistemático y aleatorio acumulados.",
    assumptions: ["Errores aleatorios independientes entre baldosas.", ILUS],
    principle: "E_sist = n·b (crece lineal) ; E_aleat = σ·√n (crece con la raíz).",
    plan: "Calcular cada término.",
    steps: [
      ["Sistemático", `${n}·${b} = ${n * b} mm`],
      ["Aleatorio", `${s}·√${n} = ${f(s * Math.sqrt(n), 1)} mm`],
    ],
    result: `${n * b} mm sistemáticos y ±${f(s * Math.sqrt(n), 1)} mm aleatorios.`,
    check: "Con más baldosas el sistemático termina dominando, porque crece más rápido que √n.",
    meaning: "El sistemático se corrige calibrando el diámetro de rueda; el aleatorio, alineándose con las paredes.",
    pitfall: "Sumar errores aleatorios linealmente: sobrestima la incertidumbre.",
    variation: ["¿Y tras 100 baldosas?", `${100 * b} mm sistemáticos y ±${f(s * 10, 0)} mm aleatorios.`],
    value: s * Math.sqrt(n),
  });
}

function priorityQueue(): WorkedEntry {
  const n = 1024;
  return ex({
    title: "Montículo frente a lista",
    problem: `Dijkstra mantiene ${n} nodos pendientes. ¿Cuántas comparaciones cuesta sacar el de menor costo con un montículo binario y con una lista sin ordenar?`,
    context: "En un mapa grande, la estructura de datos decide si la planificación cabe en el tiempo de un ciclo.",
    given: [`n = ${n}`],
    unknown: "Comparaciones aproximadas en cada caso.",
    assumptions: ["Costo de un montículo binario ≈ log₂ n por operación.", "Lista sin ordenar: recorrerla toda."],
    principle: "Montículo: meter y sacar en O(log n), ver el mínimo en O(1). Lista: buscar el mínimo en O(n).",
    plan: "Evaluar log₂ n y n.",
    steps: [
      ["Montículo", `log₂ ${n} = ${Math.log2(n)}`],
      ["Lista", `${n}`],
      ["Razón", `${n}/${Math.log2(n)} ≈ ${f(n / Math.log2(n), 0)}`],
    ],
    result: `Unas ${Math.log2(n)} comparaciones con montículo frente a ${n} con lista.`,
    check: "Con el doble de nodos el montículo solo agrega una comparación; la lista, el doble.",
    meaning: "En Python, heapq da el montículo; en C++, std::priority_queue.",
    pitfall: "Ordenar toda la lista en cada iteración: O(n log n) por paso.",
    variation: ["¿Cuántas comparaciones con 4096 nodos?", `log₂ 4096 = ${Math.log2(4096)}.`],
    value: Math.log2(n),
  });
}

function odometry(): WorkedEntry {
  const [dR, dL, b, th0] = [15.2, 14.8, 14, 0];
  const ds = (dR + dL) / 2;
  const dth = (dR - dL) / b;
  const x = ds * Math.cos(th0 + dth / 2);
  const y = ds * Math.sin(th0 + dth / 2);
  return ex({
    title: "Actualizar la pose con los encoders",
    problem: `En un ciclo la rueda derecha avanza ${dR} cm y la izquierda ${dL} cm; b = ${b} cm. Si el robot estaba en (0, 0, 0°), ¿cuál es su nueva pose?`,
    context: "La odometría encadena estas actualizaciones en cada ciclo para seguir la posición.",
    given: [`Δs_R = ${dR} cm`, `Δs_L = ${dL} cm`, `b = ${b} cm`, "pose inicial (0, 0, 0°)"],
    unknown: "Δs, Δθ y nueva pose.",
    assumptions: ["Arco corto: se usa el rumbo medio θ + Δθ/2.", "Sin deslizamiento."],
    principle: "Δs = (Δs_R + Δs_L)/2 ; Δθ = (Δs_R − Δs_L)/b.",
    plan: "Calcular avance y giro, y proyectar el avance con el rumbo medio.",
    steps: [
      ["Avance", `(${dR} + ${dL})/2 = ${f(ds)} cm`],
      ["Giro", `(${dR} − ${dL})/${b} = ${f(dth, 4)} rad = ${f(deg(dth), 2)}°`],
      ["x", `${f(ds)}·cos(${f(dth / 2, 4)}) = ${f(x, 3)} cm`],
      ["y", `${f(ds)}·sin(${f(dth / 2, 4)}) = ${f(y, 3)} cm`],
    ],
    result: `Nueva pose ≈ (${f(x, 2)}, ${f(y, 2)}, ${f(deg(dth), 2)}°).`,
    check: "Una diferencia de solo 4 mm entre ruedas ya gira el robot más de 1.5°.",
    meaning: "Pequeñas diferencias de diámetro entre ruedas producen curvas: por eso se calibra cada rueda.",
    pitfall: "Usar el rumbo inicial en lugar del medio en arcos largos.",
    variation: ["Si ambas ruedas avanzan 15 cm, ¿cómo cambia la pose?", "(15, 0, 0°): recto, sin giro."],
    value: dth,
  });
}

function dijkstra(): WorkedEntry {
  return ex({
    title: "Dijkstra en un grafo de cuatro nodos",
    problem: "Aristas: A–B 4, A–C 1, C–B 2, B–D 1, C–D 5. ¿Cuál es el camino más corto de A a D?",
    context: "El mapa de baldosas es un grafo; las rampas o baldosas lentas tienen más costo.",
    given: ["A–B = 4", "A–C = 1", "C–B = 2", "B–D = 1", "C–D = 5"],
    unknown: "Costo mínimo y camino de A a D.",
    assumptions: ["Costos no negativos.", "Grafo no dirigido."],
    principle: "Relajación: si g(u) + w(u, v) < g(v), entonces g(v) ← g(u) + w(u, v); se expande siempre el nodo pendiente de menor g.",
    plan: "Iniciar g(A) = 0 y el resto infinito; expandir por orden de costo.",
    steps: [
      ["Expandir A (0)", "g(B) = 4 ; g(C) = 1"],
      ["Expandir C (1)", "g(B) = min(4, 1 + 2) = 3 ; g(D) = 1 + 5 = 6"],
      ["Expandir B (3)", "g(D) = min(6, 3 + 1) = 4"],
      ["Expandir D (4)", "Fin: D ya es el de menor costo pendiente"],
    ],
    result: "Costo 4 por A → C → B → D.",
    check: "El camino directo A → B → D cuesta 5 y A → C → D cuesta 6: ambos son peores.",
    meaning: "El camino con más tramos puede ser el más barato si evita una arista cara (una rampa, por ejemplo).",
    pitfall: "Detenerse al descubrir D la primera vez (con costo 6) en lugar de al expandirlo.",
    variation: ["Si C–B costara 4, ¿cuál sería el camino?", "A → B → D con costo 5."],
    value: 4,
  });
}

function astar(): WorkedEntry {
  const nodes: [string, number, number][] = [
    ["P", 6, 4],
    ["Q", 5, 6],
  ];
  return ex({
    title: "A* con y sin peso en la heurística",
    problem: `Dos nodos pendientes: P con g = 6, h = 4 y Q con g = 5, h = 6. ¿Cuál expande A* con w = 1 y cuál con w = 2?`,
    context: "Pesar la heurística acelera la búsqueda a cambio de perder la garantía de camino óptimo.",
    given: nodes.map(([n, g, h]) => `${n}: g = ${g}, h = ${h}`),
    unknown: "f de cada nodo y el elegido en cada caso.",
    assumptions: ["h es Manhattan (admisible)."],
    principle: "f(n) = g(n) + w·h(n); se expande el menor f.",
    plan: "Calcular f para cada nodo con los dos pesos.",
    steps: [
      ["w = 1", nodes.map(([n, g, h]) => `${n}: ${g} + ${h} = ${g + h}`).join(" ; ")],
      ["w = 2", nodes.map(([n, g, h]) => `${n}: ${g} + 2·${h} = ${g + 2 * h}`).join(" ; ")],
    ],
    result: "Con w = 1 expande P (10 < 11); con w = 2 también P (14 < 17), con mayor diferencia.",
    check: "Con w = 0 sería Dijkstra y elegiría Q (g = 5 < 6).",
    meaning: "Con w > 1 la búsqueda se lanza hacia la meta y explora menos baldosas, pero puede devolver un camino más largo.",
    pitfall: "Usar una heurística que sobrestima (no admisible) y creer que el camino es óptimo.",
    variation: ["Con w = 0.5, ¿cuál expande?", "P: 6 + 2 = 8 ; Q: 5 + 3 = 8. Empate; decide el criterio de desempate."],
    value: 10,
  });
}

function kalman(): WorkedEntry {
  const [xp, Pp, z, R] = [50, 9, 54, 4];
  const K = Pp / (Pp + R);
  const x = xp + K * (z - xp);
  const P = (1 - K) * Pp;
  return ex({
    title: "Una corrección del filtro de Kalman",
    problem: `La odometría predice que la pared frontal está a x⁻ = ${xp} cm con varianza P⁻ = ${Pp} cm². El sensor mide z = ${z} cm con varianza R = ${R} cm². ¿Cuál es la estimación corregida?`,
    context: "El filtro decide cuánto creerle a la predicción y cuánto a la medición según su incertidumbre.",
    given: [`x⁻ = ${xp} cm`, `P⁻ = ${Pp} cm²`, `z = ${z} cm`, `R = ${R} cm²`],
    unknown: "Ganancia K, estimación x y varianza P.",
    assumptions: ["Modelo lineal unidimensional.", "Errores gaussianos e independientes."],
    principle: "K = P⁻/(P⁻ + R) ; x = x⁻ + K·(z − x⁻) ; P = (1 − K)·P⁻.",
    plan: "Calcular la ganancia, corregir la estimación con la innovación y actualizar la varianza.",
    steps: [
      ["Ganancia", `${Pp}/(${Pp} + ${R}) = ${f(K, 3)}`],
      ["Innovación", `z − x⁻ = ${z - xp} cm`],
      ["Estimación", `${xp} + ${f(K, 3)}·${z - xp} = ${f(x, 2)} cm`],
      ["Varianza", `(1 − ${f(K, 3)})·${Pp} = ${f(P, 2)} cm²`],
    ],
    result: `x ≈ ${f(x, 2)} cm con varianza ${f(P, 2)} cm² (σ ≈ ${f(Math.sqrt(P), 2)} cm).`,
    check: `La varianza corregida es menor que la de la predicción (${Pp}) y que la de la medición (${R}): combinar informa más que cada fuente sola.`,
    meaning: "Como el sensor es más confiable que la odometría (R < P⁻), la estimación se acerca más a la medición.",
    pitfall: "Usar desviaciones estándar donde van varianzas.",
    variation: ["Si R = 36 cm², ¿qué ganancia resulta?", `K = ${Pp}/(${Pp} + 36) = ${f(Pp / (Pp + 36), 2)}: se confía más en la predicción.`],
    value: x,
  });
}

function ncc(): WorkedEntry {
  const score = (I: number[], T: number[]) => {
    const mi = I.reduce((a, b) => a + b, 0) / I.length;
    const mt = T.reduce((a, b) => a + b, 0) / T.length;
    const num = I.reduce((a, v, i) => a + (v - mi) * (T[i]! - mt), 0);
    const den = Math.sqrt(I.reduce((a, v) => a + (v - mi) ** 2, 0) * T.reduce((a, v) => a + (v - mt) ** 2, 0));
    return num / den;
  };
  const T = [1, 2, 3];
  const I1 = [10, 20, 30];
  const I2 = [30, 20, 10];
  return ex({
    title: "Correlación normalizada de una plantilla",
    problem: "Una plantilla tiene intensidades [1, 2, 3]. ¿Qué similitud da contra una región [10, 20, 30] y contra [30, 20, 10]?",
    context: "Template matching compara la forma de la intensidad, no su brillo: así reconoce una letra aunque cambie la luz.",
    given: [`T = [${T.join(", ")}]`, `región 1 = [${I1.join(", ")}]`, `región 2 = [${I2.join(", ")}]`],
    unknown: "Similitud s en cada caso.",
    assumptions: ["Vectores de tres píxeles para ilustrar; en la práctica son ventanas 2D."],
    principle: "s = Σ(I − Ī)(T − T̄)/√(Σ(I − Ī)²·Σ(T − T̄)²): correlación con medias restadas.",
    plan: "Restar medias, multiplicar elemento a elemento y normalizar.",
    steps: [
      ["Medias", "Ī₁ = 20 ; Ī₂ = 20 ; T̄ = 2"],
      ["Región 1", `[−10, 0, 10]·[−1, 0, 1] = 20 ; √(200·2) = 20 → s = ${f(score(I1, T), 2)}`],
      ["Región 2", `[10, 0, −10]·[−1, 0, 1] = −20 → s = ${f(score(I2, T), 2)}`],
    ],
    result: `s = ${f(score(I1, T), 0)} para la región 1 (misma forma, diez veces más brillante) y s = ${f(score(I2, T), 0)} para la 2 (forma invertida).`,
    check: "s siempre está entre −1 y 1; escalar o sumar una constante a la región no lo cambia.",
    meaning: "Un umbral alto (por ejemplo 0.8) acepta la letra aunque la luz cambie, y rechaza formas distintas.",
    pitfall: "Usar correlación sin normalizar: una región muy brillante gana aunque su forma no coincida.",
    variation: ["¿Qué similitud da [5, 5, 5]?", "Indefinida: no tiene variación (denominador cero); hay que tratar ese caso aparte."],
    value: score(I1, T),
  });
}

function confusion(): WorkedEntry {
  const [vp, vn, fp, fn] = [28, 60, 7, 5];
  const acc = (vp + vn) / (vp + vn + fp + fn);
  return ex({
    title: "Matriz de confusión del clasificador de letras",
    problem: `En 100 pruebas: VP = ${vp}, VN = ${vn}, FP = ${fp}, FN = ${fn}. ¿Qué exactitud, precisión y recall tiene?`,
    context: "La matriz de confusión muestra qué errores comete el clasificador, no solo cuántos.",
    given: [`VP = ${vp}`, `VN = ${vn}`, `FP = ${fp}`, `FN = ${fn}`],
    unknown: "Exactitud, precisión y recall.",
    assumptions: ["Las pruebas representan las condiciones reales."],
    principle: "exactitud = (VP + VN)/total ; precisión = VP/(VP + FP) ; recall = VP/(VP + FN).",
    plan: "Calcular las tres métricas.",
    steps: [
      ["Exactitud", `(${vp} + ${vn})/${vp + vn + fp + fn} = ${f(acc, 3)}`],
      ["Precisión", `${vp}/(${vp} + ${fp}) = ${f(vp / (vp + fp), 3)}`],
      ["Recall", `${vp}/(${vp} + ${fn}) = ${f(vp / (vp + fn), 3)}`],
    ],
    result: `Exactitud ${f(acc * 100, 0)} %, precisión ${f((vp / (vp + fp)) * 100, 0)} % y recall ${f((vp / (vp + fn)) * 100, 0)} %.`,
    check: "Las cuatro celdas suman el total de pruebas (100).",
    meaning: "Hay más falsas alarmas (7) que víctimas perdidas (5): conviene revisar el umbral según cuál error cuesta más en las reglas.",
    pitfall: "Reportar solo la exactitud cuando las clases están desbalanceadas.",
    variation: ["Si FP baja a 2 sin cambiar lo demás (95 pruebas), ¿qué precisión resulta?", `${vp}/(${vp} + 2) = ${f(vp / (vp + 2), 3)}.`],
    value: acc,
  });
}

function energyMgmt(): WorkedEntry {
  const [C, u, I, mission] = [3, 0.8, 1.6, 8];
  const t = ((C * u) / I) * 60;
  return ex({
    title: "¿Cuántas rondas aguanta la batería?",
    problem: `Batería de ${C} Ah, uso del ${u * 100} % y consumo medio de ${I} A. Cada ronda dura ${mission} min. ¿Cuántas rondas completas puede hacer?`,
    context: "Gestionar la energía es decidir cuándo cambiar la batería antes de que el robot falle.",
    given: [`C = ${C} Ah`, `u = ${u}`, `I = ${I} A`, `ronda = ${mission} min`],
    unknown: "Autonomía y rondas.",
    assumptions: ["Consumo medio constante.", ILUS],
    principle: "t = C·u/I.",
    plan: "Calcular la autonomía en minutos y dividir entre la duración de la ronda.",
    steps: [
      ["Autonomía", `${C}·${u}/${I} = ${f((C * u) / I, 2)} h = ${f(t, 0)} min`],
      ["Rondas", `⌊${f(t, 0)}/${mission}⌋ = ${Math.floor(t / mission)}`],
    ],
    result: `${f(t, 0)} min: ${Math.floor(t / mission)} rondas completas.`,
    check: "A/A·h = h. Con el doble de consumo serían la mitad de rondas.",
    meaning: "Entre rondas también se consume (calibración, pruebas): cambia la batería antes de agotar el cálculo.",
    pitfall: "Calcular con el consumo en reposo y no con el de la ronda.",
    variation: ["Con un consumo de 2.4 A, ¿cuántas rondas?", `${f(((C * u) / 2.4) * 60, 0)} min → ${Math.floor(((C * u) / 2.4) * 60 / mission)} rondas.`],
    value: t,
  });
}

function swept(): WorkedEntry {
  const [w, l, corridor] = [16, 18, 30];
  const diag = Math.hypot(w, l);
  return ex({
    title: "Media vuelta en un pasillo",
    problem: `Un robot de ${w} × ${l} cm gira sobre su centro. ¿Qué diámetro barre y cabe en un pasillo de ${corridor} cm?`,
    context: "En un laberinto el robot debe girar dentro de la baldosa sin tocar las paredes.",
    given: [`ancho = ${w} cm`, `largo = ${l} cm`, `pasillo = ${corridor} cm (hipotético)`],
    unknown: "Diámetro barrido y margen.",
    assumptions: ["El centro de giro está en el centro del rectángulo.", "Robot rectangular."],
    principle: "Al girar, la esquina más lejana describe un círculo de diámetro igual a la diagonal.",
    plan: "Calcular la diagonal y compararla con el pasillo.",
    steps: [
      ["Diagonal", `√(${w}² + ${l}²) = √${w * w + l * l} = ${f(diag, 1)} cm`, "La esquina más lejana del centro."],
      ["Margen", `(${corridor} − ${f(diag, 1)})/2 = ${f((corridor - diag) / 2, 1)} cm por lado`],
    ],
    result: `Barre ${f(diag, 1)} cm: cabe con unos ${f((corridor - diag) / 2, 1)} cm de margen por lado.`,
    check: "La diagonal siempre es mayor que el largo: un robot de 18 cm de largo no cabe en un pasillo de 20 cm si gira sobre su centro.",
    meaning: "Si el centro de giro no está en el centro del robot, la esquina más lejana barre más.",
    pitfall: "Comparar solo el largo con el pasillo.",
    variation: ["Para un robot de 15 × 20 cm, ¿qué diámetro barre?", `√(225 + 400) = ${f(Math.hypot(15, 20), 0)} cm.`],
    value: diag,
  });
}

function clearance(): WorkedEntry {
  const [L, dth] = [12, 20];
  const h = (L / 2) * Math.tan(rad(dth / 2));
  return ex({
    title: "Paso de rampa a piso",
    problem: `La distancia entre ejes es ${L} cm y el cambio de pendiente es de ${dth}°. ¿Qué despeje necesita el chasis en el centro?`,
    context: "Si el chasis toca el quiebre entre rampa y piso, el robot queda atorado.",
    given: [`L = ${L} cm`, `Δθ = ${dth}°`],
    unknown: "Despeje mínimo h.",
    assumptions: ["Aproximación geométrica del ángulo de quiebre.", "Ruedas pequeñas frente a L."],
    principle: "h ≈ (L/2)·tan(Δθ/2).",
    plan: "Tomar la mitad de la distancia entre ejes y multiplicar por la tangente de la mitad del ángulo.",
    steps: [
      ["Mitad de la distancia entre ejes", `L/2 = ${L / 2} cm`, "El punto crítico está a la mitad."],
      ["Despeje necesario", `${L / 2}·tan(${dth / 2}°) = ${f(h, 2)} cm`],
    ],
    result: `El chasis necesita más de ${f(h, 1)} cm de despeje en el centro.`,
    check: "Sin cambio de pendiente (Δθ = 0) no se necesita despeje; con más distancia entre ejes se necesita más.",
    meaning: "Agrega margen por los tornillos y cables que cuelgan bajo el chasis.",
    pitfall: "Medir el despeje en el frente del robot y no en el centro entre ejes.",
    variation: ["Con un quiebre de 30°, ¿qué despeje se necesita?", `${L / 2}·tan 15° = ${f((L / 2) * Math.tan(rad(15)), 2)} cm.`],
    value: h,
  });
}

function pose(): WorkedEntry {
  return ex({
    title: "Actualizar la pose",
    problem: "El robot está en (0, 0, 90°), avanza 30 cm y gira 90° a la derecha. ¿Cuál es su pose final?",
    context: "La pose (x, y, θ) es lo que el robot necesita saber para ubicar cada pared en el mapa.",
    given: ["pose inicial (0, 0, 90°)", "d = 30 cm", "Δθ = −90°"],
    unknown: "Pose final.",
    assumptions: ["Convención antihoraria: girar a la derecha resta.", "Movimientos exactos."],
    principle: "Avanzar d suma (d·cos θ, d·sin θ); girar suma Δθ.",
    plan: "Aplicar primero el avance con el rumbo actual y luego el giro.",
    steps: [
      ["Avanzar", "x = 0 + 30·cos 90° = 0 ; y = 0 + 30·sin 90° = 30", "Se mueve en la dirección en que mira."],
      ["Girar", "θ = 90° − 90° = 0°", "Girar a la derecha resta en la convención antihoraria."],
    ],
    result: "Pose final (0, 30, 0°).",
    check: "El robot miraba al norte y avanzó: solo y debía cambiar. Ahora mira al este.",
    meaning: "Si giras antes de avanzar, la pose final es otra: el orden importa.",
    pitfall: "Sumar el giro antes del avance cuando el robot hizo lo contrario.",
    variation: ["Si primero gira 90° a la derecha y luego avanza 30 cm, ¿dónde termina?", "(30, 0, 0°)."],
    value: 30,
  });
}

function tilePulses(): WorkedEntry {
  const [L, d, ppr] = [300, 42, 360];
  const per = (Math.PI * d) / ppr;
  return ex({
    title: "Pulsos para una baldosa",
    problem: `Con ruedas de ${d} mm y ${ppr} pulsos por vuelta de rueda, ¿cuántos pulsos equivalen a una baldosa de ${L / 10} cm?`,
    context: "La navegación por celdas avanza una baldosa a la vez contando pulsos.",
    given: [`L = ${L} mm`, `d = ${d} mm`, `${ppr} pulsos por vuelta`, TILE],
    unknown: "Pulsos por baldosa.",
    assumptions: ["Rueda sin deslizamiento.", "Diámetro medido con la rueda montada."],
    principle: "Una vuelta recorre π·d; pulsos = L/(mm por pulso).",
    plan: "Calcular la distancia por pulso y dividir la baldosa entre ella.",
    steps: [
      ["Perímetro", `π·${d} = ${f(Math.PI * d, 1)} mm`],
      ["Distancia por pulso", `${f(Math.PI * d, 1)}/${ppr} = ${f(per, 3)} mm`, "Una vuelta recorre π·d."],
      ["Pulsos por baldosa", `${L}/${f(per, 3)} = ${f(L / per, 0)}`, "Distancia entre resolución."],
    ],
    result: `Unos ${f(L / per, 0)} pulsos por baldosa.`,
    check: "Con ruedas más pequeñas, una baldosa necesita más pulsos.",
    meaning: "Calibra con un recorrido real: el deslizamiento y la compresión de la llanta cambian el número.",
    pitfall: "Usar el diámetro nominal de la rueda sin medirla.",
    variation: ["Con ruedas de 60 mm, ¿cuántos pulsos?", `${f(L / ((Math.PI * 60) / ppr), 0)} pulsos.`],
    value: L / per,
  });
}

export const WORKED_MAZE: Record<string, WorkedEntry> = {
  "3.1-002": turnRadius(),
  "3.1-003": swept(),
  "3.1-004": diffLoco(),
  "3.1-006": clearance(),
  "3.1-007": suspension(),
  "3.1-008": encoders(),
  "3.1-011": sensorPlacement(),
  "3.1-013": dispenser(),
  "3.2-001": sound(),
  "3.2-002": tof(),
  "3.2-005": lidar(),
  "3.2-008": precision(),
  "3.2-010": accTilt(),
  "3.2-016": complementary(),
  "3.2-018": tempResolution(),
  "3.2-021": distributedPower(),
  "3.3-002": localGlobal(),
  "3.3-003": angles(),
  "3.3-004": pose(),
  "3.3-005": euclid(),
  "3.3-006": manhattan(),
  "3.3-007": displacement(),
  "3.3-008": rotation(),
  "3.3-011": bayesVictim(),
  "3.3-012": normal(),
  "3.3-013": errorAccum(),
  "3.4-005": priorityQueue(),
  "3.5-008": tilePulses(),
  "3.5-009": odometry(),
  "3.5-020": dijkstra(),
  "3.5-021": astar(),
  "3.5-026": kalman(),
  "3.6-005": ncc(),
  "3.6-010": confusion(),
  "3.7-009": energyMgmt(),
};
