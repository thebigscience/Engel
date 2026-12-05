/** Ejemplos resueltos de Rescue Line, sección 2.1 (mecánica y diseño de ingeniería). */
import { G, deg, ex, f, rad, type WorkedEntry } from "./kit";

const ILUS = "Valores ilustrativos: usa los de tu robot y la hoja de datos de tus piezas.";

function coords(): WorkedEntry {
  const [x, y, th, lx, ly] = [50, 20, 30, 8, 3];
  const gx = x + lx * Math.cos(rad(th)) - ly * Math.sin(rad(th));
  const gy = y + lx * Math.sin(rad(th)) + ly * Math.cos(rad(th));
  return ex({
    title: "Dónde está el sensor en el mapa",
    problem: `El robot está en (${x}, ${y}) cm y mira a ${th}°. Su sensor frontal izquierdo está montado ${lx} cm adelante y ${ly} cm a la izquierda del centro. ¿Dónde está el sensor en coordenadas del mapa?`,
    context: "Para marcar en el mapa dónde vio la línea, el robot necesita la posición global del sensor, no la del chasis.",
    given: [`(x, y) = (${x}, ${y}) cm`, `θ = ${th}°`, `(lx, ly) = (${lx}, ${ly}) cm`],
    unknown: "Coordenadas globales (gx, gy) del sensor.",
    assumptions: ["θ se mide desde el eje x, en sentido antihorario.", "lx apunta al frente del robot y ly a su izquierda.", "El chasis es rígido: el sensor no se mueve respecto al centro."],
    principle: "Una rotación por θ seguida de una traslación lleva un punto del marco del robot al marco del mapa.",
    plan: "Calcular cos θ y sin θ, rotar el desplazamiento del sensor y sumarle la posición del robot.",
    steps: [
      ["Razones trigonométricas", `cos ${th}° = ${f(Math.cos(rad(th)), 3)} ; sin ${th}° = ${f(Math.sin(rad(th)), 3)}`],
      ["Coordenada x", `gx = ${x} + ${lx}·${f(Math.cos(rad(th)), 3)} − ${ly}·${f(Math.sin(rad(th)), 3)} = ${f(gx)} cm`, "La parte lateral (ly) resta en x cuando el robot gira a la izquierda."],
      ["Coordenada y", `gy = ${y} + ${lx}·${f(Math.sin(rad(th)), 3)} + ${ly}·${f(Math.cos(rad(th)), 3)} = ${f(gy)} cm`],
    ],
    result: `El sensor está en (${f(gx)}, ${f(gy)}) cm del mapa.`,
    check: `La distancia del sensor al centro debe conservarse: √(${lx}² + ${ly}²) = ${f(Math.hypot(lx, ly))} cm y √((${f(gx)} − ${x})² + (${f(gy)} − ${y})²) = ${f(Math.hypot(gx - x, gy - y))} cm. Coinciden.`,
    meaning: "Si el robot marcara la línea en su propio centro, el mapa quedaría desplazado varios centímetros y las decisiones en intersecciones serían tardías.",
    pitfall: "Usar grados dentro de cos y sin de la calculadora o del código en radianes (Math.cos espera radianes).",
    variation: [`Con el mismo montaje, ¿dónde está el sensor si el robot gira a θ = 90°?`, `gx = ${x} + ${lx}·0 − ${ly}·1 = ${x - ly} cm ; gy = ${y} + ${lx}·1 + ${ly}·0 = ${y + lx} cm.`],
    value: gx,
  });
}

function kinematics(): WorkedEntry {
  const [v0, a, t] = [0.1, 0.5, 1.2];
  const x = v0 * t + 0.5 * a * t * t;
  const v = v0 + a * t;
  return ex({
    title: "Arranque después de una intersección",
    problem: `El robot sale de una intersección a ${v0} m/s y acelera a ${a} m/s² durante ${t} s. ¿Qué distancia recorre y con qué velocidad termina?`,
    context: "Saber cuánto avanza mientras acelera dice si alcanza a leer la siguiente marca antes de llegar a ella.",
    given: [`v₀ = ${v0} m/s`, `a = ${a} m/s²`, `t = ${t} s`],
    unknown: "Distancia x recorrida y velocidad final v.",
    assumptions: ["Aceleración constante durante todo el intervalo.", "Movimiento en línea recta.", "Sin deslizamiento de las ruedas."],
    principle: "Movimiento rectilíneo uniformemente acelerado: x = v₀·t + ½·a·t² y v = v₀ + a·t.",
    plan: "Sustituir los datos en las dos ecuaciones; cada una responde una pregunta.",
    steps: [
      ["Término de velocidad inicial", `v₀·t = ${v0}·${t} = ${f(v0 * t, 3)} m`],
      ["Término de aceleración", `½·a·t² = 0.5·${a}·${t}² = ${f(0.5 * a * t * t, 3)} m`],
      ["Distancia total", `x = ${f(v0 * t, 3)} + ${f(0.5 * a * t * t, 3)} = ${f(x, 3)} m`],
      ["Velocidad final", `v = ${v0} + ${a}·${t} = ${f(v, 2)} m/s`],
    ],
    result: `Recorre ${f(x, 3)} m (${f(x * 100, 1)} cm) y termina a ${f(v, 2)} m/s.`,
    check: `Con velocidad media (v₀ + v)/2 = ${f((v0 + v) / 2, 2)} m/s durante ${t} s se obtiene ${f(((v0 + v) / 2) * t, 3)} m: el mismo resultado.`,
    meaning: "En poco más de un segundo el robot ya avanzó casi medio metro: una marca a 30 cm se lee durante la aceleración, no a velocidad constante.",
    pitfall: "Olvidar el término v₀·t cuando el robot no parte del reposo.",
    variation: ["¿Qué distancia recorre si parte del reposo con la misma aceleración y el mismo tiempo?", `x = ½·${a}·${t}² = ${f(0.5 * a * t * t, 3)} m.`],
    value: x,
  });
}

function dynamics(): WorkedEntry {
  const [m, tau, r, al, crr] = [1.2, 0.12, 0.03, 15, 0.03];
  const F = tau / r;
  const roll = crr * m * G * Math.cos(rad(al));
  const grav = m * G * Math.sin(rad(al));
  const a = (F - roll - grav) / m;
  return ex({
    title: "¿Sube la rampa?",
    problem: `Un robot de ${m} kg intenta subir una rampa de ${al}°. Sus dos motores juntos entregan ${tau} N·m en las ruedas de radio ${r * 100} cm; el coeficiente de rodadura es ${crr}. ¿Acelera hacia arriba?`,
    context: "Las rampas de Rescue Line exigen fuerza extra; si la aceleración sale negativa, el robot se detiene o retrocede.",
    given: [`m = ${m} kg`, `τ = ${tau} N·m (total)`, `r = ${r} m`, `α = ${al}°`, `C_rr = ${crr}`, `g = ${G} m/s²`],
    unknown: "Aceleración a a lo largo de la rampa.",
    assumptions: ["Par constante a la velocidad considerada.", "Sin deslizamiento entre rueda y rampa.", "Se desprecia el arrastre del aire.", ILUS],
    principle: "Segunda ley de Newton a lo largo de la rampa: a = (F_motor − F_rodadura − m·g·sin α) / m.",
    plan: "Convertir el par en fuerza, calcular las dos resistencias y restar.",
    steps: [
      ["Fuerza de tracción", `F = τ / r = ${tau} / ${r} = ${f(F)} N`],
      ["Rodadura", `C_rr·m·g·cos α = ${crr}·${m}·${G}·cos ${al}° = ${f(roll, 3)} N`],
      ["Componente del peso", `m·g·sin α = ${m}·${G}·sin ${al}° = ${f(grav, 3)} N`, "Es la fuerza que en el plano no existe."],
      ["Aceleración", `a = (${f(F)} − ${f(roll, 3)} − ${f(grav, 3)}) / ${m} = ${f(a, 3)} m/s²`],
    ],
    result: `a ≈ ${f(a, 2)} m/s² hacia arriba: sube, pero con poco margen.`,
    check: `Si α = 0°, a = (${f(F)} − ${f(crr * m * G, 3)}) / ${m} = ${f((F - crr * m * G) / m, 2)} m/s²: en el plano acelera mucho más, como se espera.`,
    meaning: `El peso en la rampa (${f(grav, 2)} N) consume casi toda la fuerza. Agregar 300 g de carga podría dejar la aceleración en cero.`,
    pitfall: "Usar el par de bloqueo del motor como si estuviera disponible en marcha: a velocidad de trabajo el par es menor.",
    variation: [`¿Cuál es la pendiente máxima que puede subir este robot (a = 0), despreciando la rodadura?`, `sin α = F/(m·g) = ${f(F)}/${f(m * G, 2)} → α ≈ ${f(deg(Math.asin(F / (m * G))), 1)}°.`],
    value: a,
  });
}

function newton(): WorkedEntry {
  const [m, Fm, Fr] = [0.9, 2.7, 0.45];
  const a = (Fm - Fr) / m;
  return ex({
    title: "Aceleración con resistencia",
    problem: `Los motores de un robot de ${m} kg empujan con ${Fm} N en total y las resistencias suman ${Fr} N. ¿Cuál es su aceleración?`,
    context: "La aceleración decide cuánto tarda el robot en recuperar velocidad después de frenar en una curva.",
    given: [`m = ${m} kg`, `F_motores = ${Fm} N`, `F_resistencia = ${Fr} N`],
    unknown: "Aceleración a.",
    assumptions: ["Fuerzas constantes y en la misma recta.", "Masa constante.", ILUS],
    principle: "Segunda ley de Newton: F_neta = m·a, donde F_neta es la suma de fuerzas con su signo.",
    plan: "Sumar las fuerzas con signo y dividir entre la masa.",
    steps: [
      ["Fuerza neta", `F_neta = ${Fm} − ${Fr} = ${f(Fm - Fr)} N`, "La resistencia se opone al movimiento."],
      ["Aceleración", `a = F_neta / m = ${f(Fm - Fr)} / ${m} = ${f(a)} m/s²`],
    ],
    result: `a = ${f(a)} m/s².`,
    check: "Unidades: N / kg = (kg·m/s²) / kg = m/s². Si la resistencia fuera igual al empuje, a = 0 y el robot iría a velocidad constante.",
    meaning: `En 0.2 s el robot gana ${f(a * 0.2)} m/s: recupera la velocidad de crucero rápidamente después de una curva.`,
    pitfall: "Usar la fuerza de los motores sin restar las resistencias.",
    variation: ["Si agregas 0.3 kg de carga y las fuerzas no cambian, ¿cuál es la nueva aceleración?", `a = ${f(Fm - Fr)} / ${m + 0.3} = ${f((Fm - Fr) / (m + 0.3))} m/s².`],
    value: a,
  });
}

function inertia(): WorkedEntry {
  const [m1, m2, v, F] = [1.0, 1.5, 0.8, 3];
  const d1 = (m1 * v * v) / (2 * F);
  const d2 = (m2 * v * v) / (2 * F);
  return ex({
    title: "Más masa, más distancia de frenado",
    problem: `Un robot de ${m1} kg frena desde ${v} m/s con una fuerza de ${F} N. Le agregas una batería más grande y queda en ${m2} kg. ¿Cuánto cambia la distancia de frenado?`,
    context: "La masa extra cambia dónde hay que empezar a frenar antes de un obstáculo o un giro de 90°.",
    given: [`m = ${m1} kg y ${m2} kg`, `v = ${v} m/s`, `F = ${F} N`],
    unknown: "Distancias de frenado d₁ y d₂.",
    assumptions: ["Fuerza de frenado constante.", "Sin deslizamiento: la fuerza no supera la tracción disponible.", ILUS],
    principle: "La energía cinética ½·m·v² se disipa con el trabajo de frenado F·d, así d = m·v²/(2F).",
    plan: "Calcular d para cada masa y comparar.",
    steps: [
      ["Robot original", `d₁ = ${m1}·${v}² / (2·${F}) = ${f(d1, 3)} m`],
      ["Robot con batería grande", `d₂ = ${m2}·${v}² / (2·${F}) = ${f(d2, 3)} m`],
      ["Comparación", `d₂ / d₁ = ${f(d2 / d1, 2)}`, "La distancia es proporcional a la masa."],
    ],
    result: `Pasa de ${f(d1 * 100, 1)} cm a ${f(d2 * 100, 1)} cm: ${f((d2 - d1) * 100, 1)} cm más.`,
    check: "Si la masa se duplica, la distancia se duplica; si la velocidad se duplica, se cuadruplica. Ambos comportamientos salen de la fórmula.",
    meaning: "El umbral del sensor de obstáculos debe revisarse cada vez que cambia la masa del robot.",
    pitfall: "Pensar que una masa mayor frena igual porque «los motores son los mismos».",
    variation: [`Con ${m2} kg, ¿qué fuerza haría falta para volver a frenar en ${f(d1 * 100, 1)} cm?`, `F = m·v²/(2d) = ${m2}·${v}²/(2·${f(d1, 3)}) = ${f((m2 * v * v) / (2 * d1), 2)} N.`],
    value: d2,
  });
}

function torque(): WorkedEntry {
  const [m, al, crr, a, r, n] = [1.0, 10, 0.03, 0.3, 0.03, 2];
  const perUnit = G * Math.sin(rad(al)) + crr * G * Math.cos(rad(al)) + a;
  const tau = (m * perUnit * r) / n;
  return ex({
    title: "Par por motor en una rampa",
    problem: `Robot de ${m} kg, rampa de ${al}°, rodadura ${crr}, aceleración deseada ${a} m/s², ruedas de ${r * 100} cm de radio y ${n} motores. ¿Qué par necesita cada motor?`,
    context: "Elegir un motor sin calcular el par es la causa más común de robots que se quedan a mitad de rampa.",
    given: [`m = ${m} kg`, `α = ${al}°`, `C_rr = ${crr}`, `a = ${a} m/s²`, `r = ${r} m`, `n = ${n}`],
    unknown: "Par τ por motor.",
    assumptions: ["La carga se reparte igual entre los motores.", "Sin pérdidas en la transmisión (el par se mide en la rueda).", ILUS],
    principle: "τ = m·(g·sin α + C_rr·g·cos α + a)·r / n: la fuerza necesaria por el radio, repartida entre motores.",
    plan: "Sumar las tres aceleraciones equivalentes, multiplicar por la masa y el radio y dividir entre los motores.",
    steps: [
      ["Pendiente", `g·sin α = ${f(G * Math.sin(rad(al)), 3)} m/s²`],
      ["Rodadura", `C_rr·g·cos α = ${f(crr * G * Math.cos(rad(al)), 3)} m/s²`],
      ["Suma con la aceleración", `${f(G * Math.sin(rad(al)), 3)} + ${f(crr * G * Math.cos(rad(al)), 3)} + ${a} = ${f(perUnit, 3)} m/s²`],
      ["Par por motor", `τ = ${m}·${f(perUnit, 3)}·${r} / ${n} = ${f(tau, 4)} N·m`],
    ],
    result: `Cada motor necesita unos ${f(tau * 100, 2)} N·cm en la rueda.`,
    check: `Unidades: kg·(m/s²)·m = N·m. Sin rampa ni aceleración solo quedaría la rodadura: ${f((m * crr * G * r) / n * 100, 2)} N·cm, mucho menos.`,
    meaning: "Compara este valor con el par nominal de la hoja de datos de tu motorreductor, no con el de bloqueo, y deja al menos un 50 % de margen.",
    pitfall: "Olvidar dividir entre el número de motores, o usar el diámetro en lugar del radio.",
    variation: ["¿Y si las ruedas fueran de 4 cm de radio?", `τ = ${m}·${f(perUnit, 3)}·0.04 / ${n} = ${f(((m * perUnit * 0.04) / n) * 100, 2)} N·cm: una rueda más grande exige más par.`],
    value: tau * 100,
  });
}

function gearRatio(): WorkedEntry {
  const [z1, z2, z3, z4, nIn, tIn, eta] = [10, 40, 12, 24, 6000, 0.01, 0.8];
  const i = (z2 / z1) * (z4 / z3);
  return ex({
    title: "Reductora de dos etapas",
    problem: `Un motor gira a ${nIn} rpm con ${tIn} N·m. Pasa por dos etapas: ${z1}→${z2} dientes y ${z3}→${z4} dientes, con eficiencia total de ${eta * 100} %. ¿Qué velocidad y qué par salen?`,
    context: "Los motores pequeños giran rápido con poco par; la reductora intercambia velocidad por fuerza para mover el robot.",
    given: [`z₁ = ${z1}, z₂ = ${z2}`, `z₃ = ${z3}, z₄ = ${z4}`, `n_entrada = ${nIn} rpm`, `τ_entrada = ${tIn} N·m`, `η = ${eta}`],
    unknown: "Relación i, velocidad y par de salida.",
    assumptions: ["Engranes rectos sin deslizamiento.", "Eficiencia total constante.", ILUS],
    principle: "i = (z₂/z₁)·(z₄/z₃); la velocidad se divide entre i y el par se multiplica por i·η.",
    plan: "Calcular la relación de cada etapa, multiplicarlas y aplicar a velocidad y par.",
    steps: [
      ["Etapa 1", `${z2}/${z1} = ${z2 / z1}`],
      ["Etapa 2", `${z4}/${z3} = ${z4 / z3}`],
      ["Relación total", `i = ${z2 / z1}·${z4 / z3} = ${i}`],
      ["Velocidad de salida", `n = ${nIn} / ${i} = ${f(nIn / i)} rpm`],
      ["Par de salida", `τ = ${tIn}·${i}·${eta} = ${f(tIn * i * eta, 3)} N·m`],
    ],
    result: `i = ${i}:1 → ${f(nIn / i)} rpm y ${f(tIn * i * eta, 3)} N·m en la salida.`,
    check: `Potencia: entrada ${f((tIn * nIn * 2 * Math.PI) / 60, 2)} W; salida ${f((tIn * i * eta * (nIn / i) * 2 * Math.PI) / 60, 2)} W. La salida es el ${eta * 100} % de la entrada, nunca más.`,
    meaning: "La reductora no crea energía: el robot gana fuerza para la rampa a cambio de velocidad máxima.",
    pitfall: "Sumar las relaciones de las etapas en lugar de multiplicarlas.",
    variation: ["Si cambias la segunda etapa a 12→36, ¿cuál es la nueva velocidad de salida?", `i = 4·3 = 12 → ${f(nIn / 12)} rpm.`],
    value: i,
  });
}

function rpm(): WorkedEntry {
  const [n, d] = [200, 0.065];
  const w = (2 * Math.PI * n) / 60;
  const v = (w * d) / 2;
  return ex({
    title: "De rpm a velocidad del robot",
    problem: `La rueda de ${d * 1000} mm gira a ${n} rpm. ¿A qué velocidad avanza el robot?`,
    context: "Las hojas de datos dan rpm; para planear tiempos de recorrido necesitas m/s.",
    given: [`rpm = ${n}`, `d = ${d} m`],
    unknown: "Velocidad lineal v.",
    assumptions: ["Rueda sin deslizamiento.", "rpm medidas con carga, no en vacío."],
    principle: "ω = 2π·rpm/60 y v = ω·r: cada vuelta avanza un perímetro.",
    plan: "Pasar rpm a rad/s y multiplicar por el radio.",
    steps: [
      ["Velocidad angular", `ω = 2π·${n}/60 = ${f(w, 2)} rad/s`],
      ["Radio", `r = d/2 = ${f(d / 2, 4)} m`],
      ["Velocidad lineal", `v = ${f(w, 2)}·${f(d / 2, 4)} = ${f(v, 3)} m/s`],
    ],
    result: `v ≈ ${f(v, 2)} m/s (${f(v * 100, 1)} cm/s).`,
    check: `Por otro camino: perímetro π·d = ${f(Math.PI * d, 4)} m por vuelta × ${n / 60} vueltas/s = ${f((Math.PI * d * n) / 60, 3)} m/s.`,
    meaning: "Es la velocidad máxima teórica; con carga y en curvas el robot irá más lento.",
    pitfall: "Usar el diámetro en v = ω·r en lugar del radio: el resultado sale al doble.",
    variation: ["¿Qué rpm necesitas para ir a 0.5 m/s con la misma rueda?", `rpm = v·60/(π·d) = ${f((0.5 * 60) / (Math.PI * d), 0)} rpm.`],
    value: v,
  });
}

function traction(): WorkedEntry {
  const [m, share, mu, tau, r] = [1.2, 0.7, 0.6, 0.06, 0.03];
  const N = share * m * G;
  const Fmax = mu * N;
  const Fwheel = (2 * tau) / r;
  return ex({
    title: "¿Patinan las ruedas?",
    problem: `Robot de ${m} kg con el ${share * 100} % del peso sobre las dos ruedas motrices, μ = ${mu}. Cada motor entrega ${tau} N·m en ruedas de ${r * 100} cm de radio. ¿Patinan al arrancar?`,
    context: "Si el motor empuja más de lo que permite el agarre, la rueda patina: el robot pierde tracción y la odometría se equivoca.",
    given: [`m = ${m} kg`, `peso en motrices = ${share * 100} %`, `μ = ${mu}`, `τ = ${tau} N·m por motor`, `r = ${r} m`],
    unknown: "Fuerza de los motores comparada con la tracción máxima.",
    assumptions: ["Coeficiente de fricción estático constante.", "Peso repartido como se indica.", ILUS],
    principle: "No hay deslizamiento mientras τ/r ≤ μ·N en las ruedas motrices.",
    plan: "Calcular la normal sobre las motrices, la fuerza máxima de fricción y la fuerza que piden los motores.",
    steps: [
      ["Normal en motrices", `N = ${share}·${m}·${G} = ${f(N, 2)} N`],
      ["Tracción máxima", `μ·N = ${mu}·${f(N, 2)} = ${f(Fmax, 2)} N`],
      ["Fuerza de los motores", `2·τ/r = 2·${tau}/${r} = ${f(Fwheel, 2)} N`],
      ["Comparación", `${f(Fwheel, 2)} N ${Fwheel <= Fmax ? "≤" : ">"} ${f(Fmax, 2)} N`],
    ],
    result: Fwheel <= Fmax ? `No patina: queda un margen de ${f(Fmax - Fwheel, 2)} N.` : "Patina: los motores piden más de lo que el agarre permite.",
    check: "Si la rueda motriz no tuviera peso encima (N = 0), cualquier par la haría patinar: la fórmula lo predice.",
    meaning: "Mover la batería hacia las ruedas motrices aumenta N y con ello el agarre, sin cambiar los motores.",
    pitfall: "Usar el peso total del robot cuando parte de él cae en la rueda loca, que no tracciona.",
    variation: ["Si el peso sobre las motrices baja al 50 %, ¿patinan?", `μ·N = ${mu}·${f(0.5 * m * G, 2)} = ${f(mu * 0.5 * m * G, 2)} N ${Fwheel <= mu * 0.5 * m * G ? "≥" : "<"} ${f(Fwheel, 2)} N: ${Fwheel <= mu * 0.5 * m * G ? "no patina" : "patinan"}.`],
    value: Fmax,
  });
}

function diffKin(): WorkedEntry {
  const [vR, vL, b] = [0.25, 0.15, 0.14];
  const v = (vR + vL) / 2;
  const w = (vR - vL) / b;
  return ex({
    title: "Velocidad y giro con dos ruedas",
    problem: `La rueda derecha va a ${vR} m/s y la izquierda a ${vL} m/s; las ruedas están separadas ${b * 100} cm. ¿Cómo se mueve el robot?`,
    context: "El seguidor de línea solo controla dos velocidades; de ellas salen su avance y su giro.",
    given: [`v_R = ${vR} m/s`, `v_L = ${vL} m/s`, `b = ${b} m`],
    unknown: "Velocidad de avance v y velocidad angular ω.",
    assumptions: ["Ruedas sin deslizamiento.", "b medido entre los puntos de contacto."],
    principle: "Cinemática diferencial: v = (v_R + v_L)/2 y ω = (v_R − v_L)/b.",
    plan: "Promediar para el avance; restar y dividir entre la separación para el giro.",
    steps: [
      ["Avance", `v = (${vR} + ${vL}) / 2 = ${f(v)} m/s`],
      ["Giro", `ω = (${vR} − ${vL}) / ${b} = ${f(w, 3)} rad/s`, "Positivo: gira a la izquierda (antihorario)."],
      ["En grados", `ω = ${f(deg(w), 1)} °/s`],
    ],
    result: `Avanza a ${f(v)} m/s girando a la izquierda a ${f(w, 2)} rad/s (${f(deg(w), 0)} °/s).`,
    check: "Si las dos ruedas fueran iguales, ω = 0 y el robot iría recto; si fueran opuestas, v = 0 y giraría en su lugar.",
    meaning: `Tardaría ${f(Math.PI / 2 / w, 2)} s en girar 90°: dato útil para temporizar giros en intersecciones.`,
    pitfall: "Invertir el signo: con la convención antihoraria, rueda derecha más rápida gira a la izquierda.",
    variation: ["¿Qué velocidades necesitas para girar en el lugar a 1 rad/s?", `v_R = +${f(b / 2, 2)} m/s y v_L = −${f(b / 2, 2)} m/s.`],
    value: w,
  });
}

function turnRadius(): WorkedEntry {
  const [b, vL, vR] = [14, 12, 20];
  const R = (b / 2) * ((vR + vL) / (vR - vL));
  return ex({
    title: "Radio de una curva suave",
    problem: `Separación entre ruedas ${b} cm, rueda izquierda a ${vL} cm/s y derecha a ${vR} cm/s. ¿Qué radio tiene la curva que describe el centro del robot?`,
    context: "Las curvas de la pista tienen un radio mínimo; el robot debe poder trazarlas sin salirse.",
    given: [`b = ${b} cm`, `v_L = ${vL} cm/s`, `v_R = ${vR} cm/s`],
    unknown: "Radio de giro R del centro del robot.",
    assumptions: ["Ruedas sin deslizamiento.", "Velocidades constantes durante la curva."],
    principle: "R = (b/2)·(v_R + v_L)/(v_R − v_L): las dos ruedas recorren círculos concéntricos.",
    plan: "Calcular suma y diferencia de velocidades y aplicar la fórmula.",
    steps: [
      ["Suma", `v_R + v_L = ${vR + vL} cm/s`],
      ["Diferencia", `v_R − v_L = ${vR - vL} cm/s`],
      ["Radio", `R = (${b}/2)·${vR + vL}/${vR - vL} = ${f(R)} cm`],
    ],
    result: `R = ${f(R)} cm.`,
    check: `Comprobación con ω: ω = ${vR - vL}/${b} = ${f((vR - vL) / b, 3)} rad/s; v = ${(vR + vL) / 2} cm/s; R = v/ω = ${f((vR + vL) / 2 / ((vR - vL) / b))} cm.`,
    meaning: "Si la curva de la pista es más cerrada que este radio, el robot necesita más diferencia de velocidades.",
    pitfall: "Usar b completo en lugar de b/2: el radio sale al doble.",
    variation: ["¿Qué radio da v_L = 0 con v_R = 20 cm/s?", `R = ${b / 2}·20/20 = ${b / 2} cm: gira alrededor de la rueda detenida.`],
    value: R,
  });
}

function massDistribution(): WorkedEntry {
  const parts: [string, number, number][] = [
    ["chasis", 0.5, 8],
    ["batería", 0.25, 14],
    ["motores", 0.15, 2],
  ];
  const L = 16;
  const M = parts.reduce((s, p) => s + p[1], 0);
  const xcm = parts.reduce((s, p) => s + p[1] * p[2], 0) / M;
  const Nf = (M * G * xcm) / L;
  return ex({
    title: "Centro de masa y peso en cada eje",
    problem: `Chasis de 0.5 kg en x = 8 cm, batería de 0.25 kg en x = 14 cm y motores de 0.15 kg en x = 2 cm, medidos desde el eje trasero. La distancia entre ejes es ${L} cm. ¿Dónde queda el centro de masa y cuánto peso carga el eje delantero?`,
    context: "El reparto del peso decide el agarre de las ruedas motrices y si el robot se levanta al frenar o en una rampa.",
    given: parts.map(([n, m, x]) => `${n}: ${m} kg en x = ${x} cm`).concat(`L = ${L} cm`),
    unknown: "x_cm y la fuerza normal en el eje delantero N_del.",
    assumptions: ["Cada pieza se trata como una masa puntual en su centro.", "Robot en reposo sobre piso horizontal.", ILUS],
    principle: "x_cm = Σmᵢ·xᵢ/Σmᵢ; el equilibrio de momentos respecto al eje trasero da N_del = m·g·x_cm/L.",
    plan: "Calcular la masa total, el promedio ponderado de posiciones y luego el momento.",
    steps: [
      ["Masa total", `Σm = ${f(M)} kg`],
      ["Momento de masas", `Σm·x = ${parts.map(([, m, x]) => `${m}·${x}`).join(" + ")} = ${f(parts.reduce((s, p) => s + p[1] * p[2], 0), 2)} kg·cm`],
      ["Centro de masa", `x_cm = ${f(parts.reduce((s, p) => s + p[1] * p[2], 0), 2)} / ${f(M)} = ${f(xcm)} cm`],
      ["Eje delantero", `N_del = ${f(M)}·${G}·${f(xcm)}/${L} = ${f(Nf)} N`],
      ["Eje trasero", `N_tras = ${f(M * G)} − ${f(Nf)} = ${f(M * G - Nf)} N`],
    ],
    result: `x_cm = ${f(xcm)} cm; el eje delantero carga ${f(Nf)} N y el trasero ${f(M * G - Nf)} N.`,
    check: "El centro de masa queda entre la pieza más adelantada (14 cm) y la más atrasada (2 cm), y las dos normales suman el peso total.",
    meaning: "Si las ruedas motrices son las traseras, mover la batería hacia atrás aumentaría su agarre.",
    pitfall: "Medir las posiciones desde puntos distintos: todas deben tener el mismo origen.",
    variation: ["Si mueves la batería a x = 4 cm, ¿dónde queda el centro de masa?", `x_cm = (0.5·8 + 0.25·4 + 0.15·2) / ${f(M)} = ${f((0.5 * 8 + 0.25 * 4 + 0.15 * 2) / M)} cm.`],
    value: xcm,
  });
}

function slopeStability(): WorkedEntry {
  const [x, h, mu] = [5, 6, 0.7];
  const tip = deg(Math.atan(x / h));
  const slide = deg(Math.atan(mu));
  return ex({
    title: "¿Se vuelca o se resbala primero?",
    problem: `En una rampa lateral, el centro de masa está a ${h} cm de altura y a ${x} cm (horizontal) del borde de apoyo de abajo. El coeficiente de fricción es ${mu}. ¿Qué ocurre primero al aumentar la pendiente?`,
    context: "Una rampa con desnivel lateral puede volcar un robot alto antes de que sus ruedas resbalen.",
    given: [`x = ${x} cm`, `h = ${h} cm`, `μ = ${mu}`],
    unknown: "Ángulos de vuelco y de deslizamiento.",
    assumptions: ["Cuerpo rígido, sin suspensión.", "Robot quieto (sin aceleración).", ILUS],
    principle: "Vuelca cuando la vertical del centro de masa sale del apoyo: tan α = x/h. Resbala cuando tan α supera μ.",
    plan: "Calcular ambos ángulos y comparar.",
    steps: [
      ["Vuelco", `α_vuelco = atan(${x}/${h}) = ${f(tip, 1)}°`],
      ["Deslizamiento", `α_desliz = atan(${mu}) = ${f(slide, 1)}°`],
      ["Comparación", `${f(slide, 1)}° ${slide < tip ? "<" : ">"} ${f(tip, 1)}°`],
    ],
    result: slide < tip ? `Resbala primero, a ${f(slide, 1)}°; volcaría a ${f(tip, 1)}°.` : `Vuelca primero, a ${f(tip, 1)}°.`,
    check: "Un robot muy bajo (h → 0) tiene ángulo de vuelco cercano a 90°: casi nunca vuelca, como se espera.",
    meaning: "Bajar la batería reduce h y aleja el riesgo de vuelco; usar ruedas con más agarre lo acerca.",
    pitfall: "Medir x desde el centro del robot y no desde el borde de apoyo del lado de abajo.",
    variation: ["Si subes una cámara y h pasa a 9 cm, ¿cuál es el nuevo ángulo de vuelco?", `atan(${x}/9) = ${f(deg(Math.atan(x / 9)), 1)}°: ahora ${deg(Math.atan(x / 9)) < slide ? "vuelca antes de resbalar" : "sigue resbalando primero"}.`],
    value: tip,
  });
}

function tolerances(): WorkedEntry {
  const [dDis, shrink, shaft] = [5.2, 0.25, 5.0];
  const real = dDis - shrink;
  const gap = real - shaft;
  const target = shaft + 0.1 + shrink;
  return ex({
    title: "Agujero para el eje del motor",
    problem: `Diseñas un agujero de ${dDis} mm para un eje de ${shaft} mm. Tu impresora contrae los agujeros ${shrink} mm. ¿Entra el eje?`,
    context: "Una rueda o un acople impreso que no entra, o que baila, arruina el alineado del tren motriz.",
    given: [`d_diseño = ${dDis} mm`, `contracción = ${shrink} mm`, `d_eje = ${shaft} mm`],
    unknown: "Juego entre agujero y eje.",
    assumptions: ["La contracción medida es repetible en tu impresora.", "Eje y agujero redondos."],
    principle: "juego = d_agujero_real − d_eje, con d_agujero_real = d_diseño − contracción. Juego negativo significa interferencia.",
    plan: "Corregir el diámetro por la contracción y restar el eje.",
    steps: [
      ["Agujero real", `${dDis} − ${shrink} = ${f(real)} mm`],
      ["Juego", `${f(real)} − ${shaft} = ${f(gap)} mm`],
      ["Diseño corregido", `para 0.1 mm de juego: ${shaft} + 0.1 + ${shrink} = ${f(target)} mm`],
    ],
    result: `Juego de ${f(gap)} mm: el eje no entra (interferencia). Diseña el agujero de ${f(target)} mm.`,
    check: "Un juego negativo de algunas centésimas puede entrar a presión en PLA, pero agrieta la pieza con el tiempo.",
    meaning: "Imprime una pieza de prueba con varios diámetros antes de imprimir la pieza final.",
    pitfall: "Diseñar el agujero con la medida nominal del eje sin compensar la contracción.",
    variation: ["Si quieres un ajuste a presión de −0.05 mm, ¿qué diámetro diseñas?", `${shaft} − 0.05 + ${shrink} = ${f(shaft - 0.05 + shrink)} mm.`],
    value: gap,
  });
}

function materials(): WorkedEntry {
  const [rho, A, t1, t2] = [1.24, 100, 3, 4];
  const m1 = rho * A * (t1 / 10);
  const m2 = rho * A * (t2 / 10);
  return ex({
    title: "Más grosor: cuánta masa, cuánta rigidez",
    problem: `Una placa de PLA de ${A} cm² pasa de ${t1} mm a ${t2} mm de grosor. ¿Cuánto aumentan su masa y su rigidez a flexión?`,
    context: "El chasis debe ser rígido para que los sensores no vibren, pero cada gramo cuesta tracción en la rampa.",
    given: [`ρ(PLA) ≈ ${rho} g/cm³ (valor típico; revisa la ficha de tu filamento)`, `A = ${A} cm²`, `t = ${t1} → ${t2} mm`],
    unknown: "Masas y razón de rigidez.",
    assumptions: ["Placa maciza (100 % de relleno).", "La rigidez a flexión de una placa crece con E·t³."],
    principle: "masa = ρ·A·t; rigidez ∝ E·t³ (el grosor pesa al cubo).",
    plan: "Calcular las dos masas y la razón de rigidez con el mismo material.",
    steps: [
      ["Masa con 3 mm", `${rho}·${A}·${t1 / 10} = ${f(m1, 1)} g`, "El grosor en cm para que las unidades cuadren."],
      ["Masa con 4 mm", `${rho}·${A}·${t2 / 10} = ${f(m2, 1)} g`],
      ["Razón de masa", `${f(m2 / m1, 2)}×`],
      ["Razón de rigidez", `(${t2}/${t1})³ = ${f((t2 / t1) ** 3, 2)}×`],
    ],
    result: `La masa sube ${f(m2 / m1, 2)} veces (${f(m2 - m1, 1)} g más) y la rigidez ${f((t2 / t1) ** 3, 2)} veces.`,
    check: "Si el grosor no cambiara, ambas razones serían 1. Duplicar el grosor daría 8 veces la rigidez con solo el doble de masa.",
    meaning: "Engrosar zonas puntuales o agregar nervios rinde más rigidez por gramo que engrosar toda la placa.",
    pitfall: "Suponer que la rigidez crece igual que la masa.",
    variation: ["¿Cuánta rigidez gana la placa de 3 mm si la imprimes de 6 mm?", `(6/3)³ = 8 veces, con el doble de masa (${f(m1 * 2, 1)} g).`],
    value: m2,
  });
}

function printing(): WorkedEntry {
  const [H, h, path, v] = [18, 0.2, 1500, 50];
  const layers = H / h;
  const t = (layers * path) / v;
  return ex({
    title: "Tiempo de impresión de un soporte",
    problem: `Un soporte de ${H} mm de alto se imprime con capas de ${h} mm; cada capa recorre unos ${path} mm a ${v} mm/s. ¿Cuántas capas y cuánto tiempo?`,
    context: "Planear el tiempo de impresión permite iterar varias versiones de una pieza antes de una competencia.",
    given: [`H = ${H} mm`, `h_capa = ${h} mm`, `recorrido = ${path} mm por capa`, `v = ${v} mm/s`],
    unknown: "Número de capas y tiempo aproximado.",
    assumptions: ["Velocidad constante (se ignoran aceleraciones y desplazamientos sin extruir).", "Mismo recorrido en todas las capas."],
    principle: "capas = H / h_capa; t ≈ capas·recorrido / v.",
    plan: "Contar capas, multiplicar por el recorrido y dividir entre la velocidad.",
    steps: [
      ["Capas", `${H} / ${h} = ${f(layers, 0)}`],
      ["Recorrido total", `${f(layers, 0)}·${path} = ${f(layers * path, 0)} mm`],
      ["Tiempo", `${f(layers * path, 0)} / ${v} = ${f(t, 0)} s = ${f(t / 60, 0)} min`],
    ],
    result: `${f(layers, 0)} capas y unos ${f(t / 60, 0)} min (estimación optimista).`,
    check: "El laminador suele dar un tiempo mayor porque incluye aceleraciones y viajes; esta cuenta es un límite inferior.",
    meaning: "Capas de 0.3 mm reducirían el tiempo a dos tercios, a costa de una superficie más escalonada.",
    pitfall: "Olvidar que el tiempo crece con el número de capas: reducir la altura de capa a la mitad duplica el tiempo.",
    variation: ["¿Cuánto tarda con capas de 0.3 mm?", `${H}/0.3 = ${f(H / 0.3, 0)} capas → ${f((H / 0.3) * path / v / 60, 0)} min.`],
    value: layers,
  });
}

function grashof(): WorkedEntry {
  const bars = [3, 10, 7, 8];
  const s = Math.min(...bars);
  const l = Math.max(...bars);
  const pq = bars.reduce((a, b) => a + b, 0) - s - l;
  return ex({
    title: "Pinza de cuatro barras",
    problem: `Las barras de un mecanismo de recolección miden ${bars.join(", ")} cm. ¿Puede la manivela dar vueltas completas?`,
    context: "Un mecanismo que no cumple Grashof se traba a media carrera y la pinza no cierra.",
    given: bars.map((b, i) => `barra ${i + 1} = ${b} cm`),
    unknown: "Si cumple la condición de Grashof.",
    assumptions: ["Uniones sin juego.", "La barra más corta es la manivela que mueve el servo."],
    principle: "Condición de Grashof: s + l ≤ p + q, con s la más corta, l la más larga y p, q las otras dos.",
    plan: "Ordenar las barras, sumar los extremos y comparar con la suma de las intermedias.",
    steps: [
      ["Más corta y más larga", `s = ${s} cm ; l = ${l} cm`],
      ["Suma de extremos", `s + l = ${s + l} cm`],
      ["Suma de intermedias", `p + q = ${pq} cm`],
      ["Comparación", `${s + l} ${s + l <= pq ? "≤" : ">"} ${pq}`],
    ],
    result: s + l <= pq ? "Cumple Grashof: la barra más corta puede girar completa." : "No cumple: ninguna barra gira completa.",
    check: "Si s + l = p + q el mecanismo cumple en el límite y puede quedar en posiciones de cambio de rama: se evita en el diseño.",
    meaning: "Con la manivela corta conectada al servo, la pinza abre y cierra sin trabarse.",
    pitfall: "Comparar las barras en el orden en que están montadas en lugar de ordenarlas por longitud.",
    variation: ["Si la barra de 10 cm se cambia por una de 13 cm, ¿sigue cumpliendo?", `s + l = 3 + 13 = 16 > 15: ya no cumple.`],
    value: s + l,
  });
}

function servo(): WorkedEntry {
  const [tmin, tmax, tp] = [500, 2500, 1200];
  const th = (180 * (tp - tmin)) / (tmax - tmin);
  return ex({
    title: "Ángulo de un servo por su pulso",
    problem: `Un servo acepta pulsos de ${tmin} µs (0°) a ${tmax} µs (180°). ¿Qué ángulo da un pulso de ${tp} µs?`,
    context: "El servo de la pinza o de la cámara se posiciona con el ancho de pulso, no con un voltaje.",
    given: [`t_min = ${tmin} µs`, `t_max = ${tmax} µs`, `t_pulso = ${tp} µs`],
    unknown: "Ángulo θ.",
    assumptions: ["Relación lineal entre pulso y ángulo en todo el rango.", "Rango de pulsos según la hoja de datos de ese servo (varía entre modelos)."],
    principle: "θ = 180°·(t_pulso − t_min)/(t_max − t_min): interpolación lineal.",
    plan: "Calcular la fracción del rango que representa el pulso y multiplicar por 180°.",
    steps: [
      ["Fracción del rango", `(${tp} − ${tmin}) / (${tmax} − ${tmin}) = ${f((tp - tmin) / (tmax - tmin), 3)}`],
      ["Ángulo", `180°·${f((tp - tmin) / (tmax - tmin), 3)} = ${f(th, 1)}°`],
    ],
    result: `θ = ${f(th, 1)}°.`,
    check: `Los extremos funcionan: ${tmin} µs da 0° y ${tmax} µs da 180°; el punto medio, ${(tmin + tmax) / 2} µs, da 90°.`,
    meaning: "Si usas los límites de otro modelo de servo, el ángulo real será distinto al calculado: mide los extremos del tuyo.",
    pitfall: "Forzar pulsos fuera del rango del servo: el motor empuja contra su tope y se calienta.",
    variation: ["¿Qué pulso necesitas para 135°?", `t = ${tmin} + 135/180·${tmax - tmin} = ${tmin + (135 / 180) * (tmax - tmin)} µs.`],
    value: th,
  });
}

function mechFov(): WorkedEntry {
  const [h, beta, fov] = [12, 40, 50];
  const near = h / Math.tan(rad(beta + fov / 2));
  const far = h / Math.tan(rad(beta - fov / 2));
  return ex({
    title: "Qué parte de la pista ve la cámara",
    problem: `La cámara está a ${h} cm del piso, inclinada ${beta}° hacia abajo, con un campo de visión vertical de ${fov}°. ¿Qué tramo de pista ve?`,
    context: "Ver lejos anticipa curvas; ver cerca ayuda a centrar la línea. La inclinación decide el equilibrio.",
    given: [`h = ${h} cm`, `β = ${beta}°`, `FOV = ${fov}°`],
    unknown: "Distancias más cercana y más lejana visibles.",
    assumptions: ["Piso plano.", "Ángulos medidos desde la horizontal.", "Lente sin distorsión."],
    principle: "Cada borde del campo de visión es un rayo que toca el piso a h/tan(ángulo).",
    plan: "Calcular el ángulo de cada borde (β ± FOV/2) y su punto de contacto.",
    steps: [
      ["Borde inferior", `β + FOV/2 = ${beta + fov / 2}° → d_cerca = ${h}/tan ${beta + fov / 2}° = ${f(near, 1)} cm`],
      ["Borde superior", `β − FOV/2 = ${beta - fov / 2}° → d_lejos = ${h}/tan ${beta - fov / 2}° = ${f(far, 1)} cm`],
    ],
    result: `Ve desde ${f(near, 1)} cm hasta ${f(far, 1)} cm delante de la cámara.`,
    check: "Si β − FOV/2 llegara a 0°, el borde superior miraría al horizonte y d_lejos sería infinito: la fórmula lo anticipa.",
    meaning: "La franja cercana tiene más píxeles por centímetro; la lejana sirve para anticipar, con menos detalle.",
    pitfall: "Usar el FOV horizontal de la hoja de datos cuando el cálculo necesita el vertical.",
    variation: ["Si inclinas la cámara a 30°, ¿hasta dónde ve?", `d_lejos = ${h}/tan 5° = ${f(h / Math.tan(rad(5)), 0)} cm.`],
    value: far,
  });
}

export const WORKED_LINE_MECANICA: Record<string, WorkedEntry> = {
  "2.1-003": coords(),
  "2.1-004": kinematics(),
  "2.1-005": dynamics(),
  "2.1-006": newton(),
  "2.1-007": inertia(),
  "2.1-008": torque(),
  "2.1-009": gearRatio(),
  "2.1-010": rpm(),
  "2.1-011": traction(),
  "2.1-012": diffKin(),
  "2.1-013": turnRadius(),
  "2.1-014": massDistribution(),
  "2.1-015": slopeStability(),
  "2.1-016": tolerances(),
  "2.1-017": materials(),
  "2.1-018": printing(),
  "2.1-019": grashof(),
  "2.1-020": servo(),
  "2.1-021": mechFov(),
};
