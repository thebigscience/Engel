/** Ejemplos resueltos de especializaciones (sección 4.1). */
import { deg, ex, f, G, rad, type WorkedEntry } from "./kit";

const ILUS = "Valores ilustrativos: usa los de tu mecanismo.";

function forwardKinematics(): WorkedEntry {
  const [l1, l2, q1, q2] = [12, 10, 30, 45];
  const x = l1 * Math.cos(rad(q1)) + l2 * Math.cos(rad(q1 + q2));
  const y = l1 * Math.sin(rad(q1)) + l2 * Math.sin(rad(q1 + q2));
  return ex({
    title: "Dónde queda la pinza de un brazo de dos eslabones",
    problem: `Un brazo plano tiene eslabones de ${l1} y ${l2} cm. Con q₁ = ${q1}° y q₂ = ${q2}°, ¿dónde está la pinza?`,
    context: "La cinemática directa dice dónde termina el efector dados los ángulos de las articulaciones.",
    given: [`l₁ = ${l1} cm`, `l₂ = ${l2} cm`, `q₁ = ${q1}°`, `q₂ = ${q2}° (relativo al primer eslabón)`],
    unknown: "Posición (x, y) de la pinza.",
    assumptions: ["Brazo plano de dos articulaciones de revolución.", "Eslabones rígidos."],
    principle: "x = l₁·cos q₁ + l₂·cos(q₁ + q₂) ; y = l₁·sin q₁ + l₂·sin(q₁ + q₂).",
    plan: "Calcular la posición del codo y sumarle el segundo eslabón con el ángulo acumulado.",
    steps: [
      ["Codo", `(${l1}·cos ${q1}°, ${l1}·sin ${q1}°) = (${f(l1 * Math.cos(rad(q1)), 2)}, ${f(l1 * Math.sin(rad(q1)), 2)})`],
      ["Ángulo acumulado", `${q1} + ${q2} = ${q1 + q2}°`],
      ["Pinza", `x = ${f(x, 2)} cm ; y = ${f(y, 2)} cm`],
    ],
    result: `La pinza está en (${f(x, 1)}, ${f(y, 1)}) cm.`,
    check: `La distancia a la base (${f(Math.hypot(x, y), 2)} cm) está entre |l₁ − l₂| = ${Math.abs(l1 - l2)} y l₁ + l₂ = ${l1 + l2} cm, como debe ser.`,
    meaning: "Recorriendo todos los ángulos posibles se obtiene el espacio de trabajo del brazo.",
    pitfall: "Usar q₂ absoluto en lugar de q₁ + q₂ para el segundo eslabón.",
    variation: ["Con q₁ = 90° y q₂ = −90°, ¿dónde está la pinza?", `(${f(l1 * Math.cos(rad(90)) + l2 * Math.cos(0), 1)}, ${f(l1 * Math.sin(rad(90)) + l2 * Math.sin(0), 1)}) cm.`],
    value: x,
  });
}

function pulleys(): WorkedEntry {
  const [d1, d2, n1] = [20, 60, 600];
  return ex({
    title: "Reducción con poleas y banda",
    problem: `Una polea motora de ${d1} mm gira a ${n1} rpm y mueve una conducida de ${d2} mm. ¿A qué velocidad gira la salida y cuánto se multiplica el par?`,
    context: "Las poleas transmiten movimiento a distancia y permiten cambiar la relación sin engranes.",
    given: [`d₁ = ${d1} mm`, `d₂ = ${d2} mm`, `n₁ = ${n1} rpm`],
    unknown: "n₂ y la relación de par.",
    assumptions: ["Banda sin deslizamiento.", "Sin pérdidas (ideal)."],
    principle: "n₂ = n₁·d₁/d₂: la banda tiene la misma velocidad lineal en ambas poleas.",
    plan: "Aplicar la relación de diámetros.",
    steps: [
      ["Relación", `${d2}/${d1} = ${d2 / d1}`],
      ["Velocidad de salida", `${n1}·${d1}/${d2} = ${(n1 * d1) / d2} rpm`],
      ["Par (ideal)", `se multiplica por ${d2 / d1}`],
    ],
    result: `${(n1 * d1) / d2} rpm a la salida, con el triple de par (sin pérdidas).`,
    check: "La velocidad lineal de la banda es igual en ambas: π·20·600 = π·60·200.",
    meaning: "Una banda dentada evita el deslizamiento cuando la posición importa.",
    pitfall: "Invertir la relación y multiplicar la velocidad.",
    variation: ["Con la conducida de 40 mm, ¿qué velocidad sale?", `${(n1 * d1) / 40} rpm.`],
    value: (n1 * d1) / d2,
  });
}

function neuron(): WorkedEntry {
  const [x1, x2, w1, w2, b] = [0.5, 0.8, 1.5, -0.5, 0.1];
  const z = w1 * x1 + w2 * x2 + b;
  const s = 1 / (1 + Math.exp(-z));
  return ex({
    title: "Salida de una neurona artificial",
    problem: `Una neurona recibe x = (${x1}, ${x2}) con pesos w = (${w1}, ${w2}) y sesgo b = ${b}. ¿Qué salida da con activación sigmoide?`,
    context: "Una red neuronal es muchas neuronas como esta; entender una explica qué aprende la red.",
    given: [`x = (${x1}, ${x2})`, `w = (${w1}, ${w2})`, `b = ${b}`],
    unknown: "Suma ponderada z y salida σ(z).",
    assumptions: ["Pesos ya entrenados (ilustrativos)."],
    principle: "y = σ(w₁x₁ + w₂x₂ + b), con σ(z) = 1/(1 + e^(−z)).",
    plan: "Calcular la suma ponderada y aplicar la sigmoide.",
    steps: [
      ["Suma ponderada", `${w1}·${x1} + (${w2})·${x2} + ${b} = ${f(z, 3)}`],
      ["Sigmoide", `1/(1 + e^(−${f(z, 3)})) = ${f(s, 4)}`],
    ],
    result: `z = ${f(z, 2)} y la salida es ${f(s, 3)}.`,
    check: "La sigmoide siempre da un valor entre 0 y 1; con z = 0 daría exactamente 0.5.",
    meaning: "Si se interpreta como probabilidad de «víctima», 0.61 es una decisión poco segura: está cerca del umbral 0.5.",
    pitfall: "Olvidar el sesgo: sin él la neurona no puede desplazar su umbral.",
    variation: ["Si w₂ cambia a +0.5, ¿qué salida da?", `z = ${f(w1 * x1 + 0.5 * x2 + b, 2)} → ${f(1 / (1 + Math.exp(-(w1 * x1 + 0.5 * x2 + b))), 3)}.`],
    value: s,
  });
}

function baseTorque(): WorkedEntry {
  const [m, l1, l2] = [0.2, 12, 10];
  const L = (l1 + l2) / 100;
  const tau = m * G * L;
  return ex({
    title: "Par en la base con el brazo extendido",
    problem: `Un brazo de eslabones de ${l1} y ${l2} cm sostiene un objeto de ${m * 1000} g con el brazo horizontal y estirado. ¿Qué par debe dar el servo de la base (en N·m y en kg·cm)?`,
    context: "El peor caso para el servo de la base es el brazo estirado en horizontal.",
    given: [`l₁ = ${l1} cm`, `l₂ = ${l2} cm`, `m = ${m} kg`, `g = ${G} m/s²`],
    unknown: "Par en la base.",
    assumptions: ["Se ignora el peso de los eslabones y de los servos (en la realidad suman bastante).", ILUS],
    principle: "τ = m·g·L, con L la distancia horizontal de la carga al eje.",
    plan: "Sumar los eslabones, convertir a metros y multiplicar por el peso.",
    steps: [
      ["Brazo de palanca", `${l1} + ${l2} = ${l1 + l2} cm = ${L} m`],
      ["Peso", `${m}·${G} = ${f(m * G, 3)} N`],
      ["Par", `${f(m * G, 3)}·${L} = ${f(tau, 3)} N·m`],
      ["En kg·cm", `${m * 1000} g · ${l1 + l2} cm = ${f(m * (l1 + l2), 1)} kg·cm`],
    ],
    result: `El servo de la base necesita al menos ${f(tau, 2)} N·m (${f(m * (l1 + l2), 1)} kg·cm), sin contar el brazo.`,
    check: "Con el brazo recogido el brazo de palanca baja y el par también: el caso calculado es el máximo.",
    meaning: "Los servos se venden en kg·cm: conviene elegir uno con al menos el doble del par calculado por el peso propio y las aceleraciones.",
    pitfall: "Usar la longitud de un solo eslabón: la carga está en la punta del segundo.",
    variation: ["Con eslabones de 8 y 6 cm y la misma carga, ¿qué par en kg·cm?", `${f(m * 14, 1)} kg·cm.`],
    value: tau,
  });
}

function inverseKinematics(): WorkedEntry {
  const [l1, l2, x, y] = [12, 10, 15, 8];
  const c2 = (x * x + y * y - l1 * l1 - l2 * l2) / (2 * l1 * l2);
  const q2 = Math.acos(c2);
  const q1 = Math.atan2(y, x) - Math.atan2(l2 * Math.sin(q2), l1 + l2 * Math.cos(q2));
  const xb = l1 * Math.cos(q1) + l2 * Math.cos(q1 + q2);
  const yb = l1 * Math.sin(q1) + l2 * Math.sin(q1 + q2);
  return ex({
    title: "Ángulos para llevar la pinza a un punto",
    problem: `Con eslabones de ${l1} y ${l2} cm, ¿qué ángulos q₁ y q₂ (codo hacia abajo, q₂ > 0) ponen la pinza en (${x}, ${y}) cm?`,
    context: "La cinemática inversa convierte «quiero la pinza aquí» en ángulos para los servos.",
    given: [`l₁ = ${l1} cm`, `l₂ = ${l2} cm`, `objetivo (${x}, ${y}) cm`],
    unknown: "q₁ y q₂.",
    assumptions: ["Brazo plano de dos articulaciones.", "Se elige la solución con q₂ positivo."],
    principle: "cos q₂ = (x² + y² − l₁² − l₂²)/(2·l₁·l₂) ; q₁ = atan2(y, x) − atan2(l₂·sin q₂, l₁ + l₂·cos q₂).",
    plan: "Comprobar que el punto es alcanzable, calcular q₂ y luego q₁; verificar con la cinemática directa.",
    steps: [
      ["cos q₂", `(${x * x} + ${y * y} − ${l1 * l1} − ${l2 * l2})/(2·${l1}·${l2}) = ${f(c2, 4)}`, "Está entre −1 y 1: el punto es alcanzable."],
      ["q₂", `acos ${f(c2, 4)} = ${f(deg(q2), 1)}°`],
      ["q₁", `atan2(${y}, ${x}) − atan2(${f(l2 * Math.sin(q2), 2)}, ${f(l1 + l2 * Math.cos(q2), 2)}) = ${f(deg(q1), 1)}°`],
      ["Verificación", `cinemática directa → (${f(xb, 2)}, ${f(yb, 2)})`],
    ],
    result: `q₁ ≈ ${f(deg(q1), 1)}° y q₂ ≈ ${f(deg(q2), 1)}°.`,
    check: `La cinemática directa con esos ángulos devuelve (${f(xb, 1)}, ${f(yb, 1)}), el punto pedido.`,
    meaning: "La otra solución (q₂ negativo, codo arriba) llega al mismo punto; se elige la que no choca con el robot.",
    pitfall: "Usar atan(y/x) en lugar de atan2: falla cuando x es negativo.",
    variation: ["¿Es alcanzable (25, 0) cm?", `No: cos q₂ = ${f((625 - l1 * l1 - l2 * l2) / (2 * l1 * l2), 3)} > 1.`],
    value: deg(q2),
  });
}

function stepperMove(): WorkedEntry {
  const [spr, micro, angle, t] = [200, 8, 90, 0.5];
  const pulses = (angle / 360) * spr * micro;
  const pps = pulses / t;
  const rpm = (pps * 60) / (spr * micro);
  return ex({
    title: "Pulsos para girar 90° en medio segundo con micropasos",
    problem: `Un motor de ${spr} pasos por vuelta con micropasos de 1/${micro} debe girar ${angle}° en ${t} s. ¿Cuántos pulsos hay que enviar, a qué frecuencia y a cuántas rpm gira?`,
    context: "El driver cuenta pulsos: el programa decide cuántos y a qué ritmo.",
    given: [`${spr} pasos por vuelta`, `micropasos 1/${micro}`, `ángulo = ${angle}°`, `t = ${t} s`],
    unknown: "Pulsos, pulsos/s y rpm.",
    assumptions: ["Velocidad constante (sin rampa de aceleración).", "Sin pasos perdidos."],
    principle: "Pulsos = (ángulo/360)·pasos·micropasos ; rpm = pulsos/s·60/(pasos·micropasos).",
    plan: "Calcular los pulsos, dividir entre el tiempo y convertir a rpm.",
    steps: [
      ["Pulsos", `(${angle}/360)·${spr}·${micro} = ${pulses}`],
      ["Frecuencia", `${pulses}/${t} = ${pps} pulsos/s`],
      ["Velocidad", `${pps}·60/(${spr}·${micro}) = ${f(rpm, 1)} rpm`],
    ],
    result: `Hay que enviar ${pulses} pulsos a ${pps} pulsos/s: el eje gira a ${f(rpm, 0)} rpm.`,
    check: `${f(rpm, 0)} rpm son ${f(rpm / 60, 2)} vueltas por segundo; en ${t} s, ${f((rpm / 60) * t, 2)} vuelta = ${angle}°.`,
    meaning: "Arrancar directamente a esa frecuencia con carga puede hacer perder pasos: se usa una rampa de aceleración.",
    pitfall: "Olvidar el factor de micropasos: el motor gira solo un octavo de lo previsto.",
    variation: ["Sin micropasos, ¿cuántos pulsos para 90°?", `${(angle / 360) * spr}.`],
    value: pps,
  });
}

function grashofType(): WorkedEntry {
  const bars = { tierra: 9, manivela: 5, acoplador: 12, balancin: 10 };
  const vals = Object.values(bars);
  const s = Math.min(...vals);
  const l = Math.max(...vals);
  const rest = vals.reduce((a, b) => a + b, 0) - s - l;
  return ex({
    title: "¿Qué tipo de mecanismo de cuatro barras es?",
    problem: `Barra fija ${bars.tierra} cm, manivela ${bars.manivela} cm, acoplador ${bars.acoplador} cm y balancín ${bars.balancin} cm. ¿Cumple Grashof? Si la barra más corta está junto a la fija, ¿qué tipo de mecanismo es?`,
    context: "Una pinza o un limpiaparabrisas convierte el giro continuo de un motor en un vaivén.",
    given: [`fija = ${bars.tierra} cm`, `manivela = ${bars.manivela} cm`, `acoplador = ${bars.acoplador} cm`, `balancín = ${bars.balancin} cm`],
    unknown: "Si cumple Grashof y el tipo de mecanismo.",
    assumptions: ["Barras rígidas, articulaciones sin holgura.", ILUS],
    principle: "Grashof: s + l ≤ p + q. Si se cumple y la más corta es adyacente a la fija, es manivela-balancín.",
    plan: "Identificar la más corta y la más larga, comparar las sumas y ver dónde está la más corta.",
    steps: [
      ["Más corta y más larga", `s = ${s} (manivela), l = ${l} (acoplador)`],
      ["Sumas", `s + l = ${s + l} ; p + q = ${rest}`],
      ["Condición", `${s + l} ${s + l <= rest ? "≤" : ">"} ${rest}`],
      ["Posición", "La manivela (más corta) está unida a la barra fija"],
    ],
    result: `Cumple Grashof (${s + l} ≤ ${rest}) y es manivela-balancín: la manivela da vueltas completas y el balancín oscila.`,
    check: "Si se fijara la barra más corta, el mismo juego de barras sería doble manivela: Grashof dice si hay giro completo, la posición dice cuál gira.",
    meaning: "Un motor que gira siempre en el mismo sentido puede abrir y cerrar una pinza sin cambiar de dirección.",
    pitfall: "Comparar la suma de la más corta y la más larga con la barra fija sola.",
    variation: ["Si el acoplador mide 15 cm, ¿sigue cumpliendo?", `No: 5 + 15 = 20 > ${bars.tierra + bars.balancin}.`],
    value: s + l,
  });
}

function noteFrequency(): WorkedEntry {
  const [A4, semis] = [440, 3];
  const fC = A4 * 2 ** (semis / 12);
  const T = 1000 / fC;
  return ex({
    title: "Frecuencia y semiperiodo de una nota para el buzzer",
    problem: `Partiendo de La4 = ${A4} Hz, ¿qué frecuencia tiene la nota ${semis} semitonos más aguda (Do5)? Si el buzzer se maneja cambiando el pin de estado, ¿cada cuántos microsegundos se cambia?`,
    context: "Para tocar una melodía en un buzzer pasivo, el programa genera una onda cuadrada de la frecuencia de cada nota.",
    given: [`La4 = ${A4} Hz`, `${semis} semitonos`, "Cada semitono multiplica por 2^(1/12)"],
    unknown: "Frecuencia de Do5, periodo y semiperiodo.",
    assumptions: ["Afinación temperada.", "Onda cuadrada con 50 % de ciclo."],
    principle: "f = 440·2^(n/12) ; T = 1/f ; el pin cambia cada T/2.",
    plan: "Calcular la frecuencia, el periodo y dividirlo entre dos.",
    steps: [
      ["Frecuencia", `${A4}·2^(${semis}/12) = ${f(fC, 2)} Hz`],
      ["Periodo", `1/${f(fC, 2)} = ${f(T, 3)} ms`],
      ["Semiperiodo", `${f(T, 3)}/2 = ${f((T / 2) * 1000, 0)} µs`],
    ],
    result: `Do5 suena a ${f(fC, 1)} Hz; el pin cambia cada ${f((T / 2) * 1000, 0)} µs.`,
    check: "12 semitonos darían 880 Hz, exactamente el doble: una octava.",
    meaning: "La función tone() del Arduino hace este cálculo y usa un timer, así loop() queda libre.",
    pitfall: "Usar delay() en milisegundos para el semiperiodo: unos 956 µs redondeados a 1 ms desafinan la nota.",
    variation: ["¿Qué frecuencia tiene la nota 12 semitonos bajo La4?", `${A4 / 2} Hz (La3).`],
    value: fC,
  });
}

function reprintSavings(): WorkedEntry {
  const [base, before, after] = [180, 0.5, 0.1];
  const g1 = base * (1 + before);
  const g2 = base * (1 + after);
  return ex({
    title: "Plástico ahorrado al probar antes de imprimir",
    problem: `Un equipo imprime ${base} g de PLA al año en piezas finales. Hoy reimprime el ${before * 100} %; probando en la simulación espera reimprimir solo el ${after * 100} %. ¿Cuánto plástico usa en cada caso y cuánto ahorra?`,
    context: "Cada pieza rota o mal diseñada es plástico, tiempo y energía.",
    given: [`Piezas finales: ${base} g/año`, `Reimpresiones: ${before * 100} % → ${after * 100} %`],
    unknown: "Plástico total y ahorro.",
    assumptions: ["Las reimpresiones pesan lo mismo que las piezas originales.", ILUS],
    principle: "Plástico total = piezas finales·(1 + fracción reimpresa).",
    plan: "Calcular el total en cada escenario y restar.",
    steps: [
      ["Hoy", `${base}·${1 + before} = ${f(g1, 0)} g`],
      ["Probando antes", `${base}·${1 + after} = ${f(g2, 0)} g`],
      ["Ahorro", `${f(g1, 0)} − ${f(g2, 0)} = ${f(g1 - g2, 0)} g (${f(((g1 - g2) / g1) * 100, 0)} %)`],
    ],
    result: `Pasa de ${f(g1, 0)} g a ${f(g2, 0)} g al año: ahorra ${f(g1 - g2, 0)} g.`,
    check: "Si no hubiera reimpresiones en ningún caso, el ahorro sería cero: la fórmula lo confirma.",
    meaning: "El ahorro viene de equivocarse en la simulación, donde equivocarse no cuesta plástico.",
    pitfall: "Calcular el porcentaje sobre las reimpresiones en vez de sobre el total.",
    variation: ["Si reimprimiera el 25 %, ¿cuánto usaría?", `${f(base * 1.25, 0)} g.`],
    value: g1 - g2,
  });
}

export const WORKED_SPEC: Record<string, WorkedEntry> = {
  "4.1-003": forwardKinematics(),
  "4.1-006": pulleys(),
  "4.1-015": neuron(),
  "4.1-001": baseTorque(),
  "4.1-004": inverseKinematics(),
  "4.1-005": stepperMove(),
  "4.1-007": grashofType(),
  "4.1-010": noteFrequency(),
  "4.1-022": reprintSavings(),
};
