/** Ejemplos resueltos de especializaciones (sección 4.1). */
import { ex, f, rad, type WorkedEntry } from "./kit";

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

export const WORKED_SPEC: Record<string, WorkedEntry> = {
  "4.1-003": forwardKinematics(),
  "4.1-006": pulleys(),
  "4.1-015": neuron(),
};
