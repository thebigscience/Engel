/** Ejemplos resueltos de Rescue Line, secciones 2.5 (TCRT5000), 2.6 (visión) y 2.7 (autonomía). */
import { deg, ex, f, rad, type WorkedEntry } from "./kit";

const ILUS = "Valores ilustrativos: mide los de tu sensor en tu pista.";

function reflectance(): WorkedEntry {
  const [rw, rb, E, amb] = [0.8, 0.1, 100, 5];
  const at = (fh: number) => [rw * E * fh + amb, rb * E * fh + amb] as const;
  const [w5, b5] = at(0.6);
  const [w10, b10] = at(0.3);
  return ex({
    title: "Altura del sensor y contraste",
    problem: "Un sensor infrarrojo ve blanco (ρ = 0.8) y negro (ρ = 0.1). A 5 mm del piso el factor de altura es 0.6 y a 10 mm baja a 0.3; la luz ambiente aporta 5 %. ¿Cuánto contraste hay a cada altura?",
    context: "Subir el arreglo para pasar obstáculos parece inofensivo, pero cuesta contraste entre la línea y el piso.",
    given: [`ρ_blanco = ${rw}`, `ρ_negro = ${rb}`, `E_emisor = ${E} %`, "f(5 mm) = 0.6 ; f(10 mm) = 0.3", `L_ambiente = ${amb} %`],
    unknown: "Lecturas en blanco y negro, y contraste a cada altura.",
    assumptions: ["Modelo simplificado L ≈ ρ·E·f(h) + L_ambiente.", ILUS],
    principle: "La luz que vuelve al receptor es proporcional a la reflectancia y cae con la altura; la luz ambiente se suma igual en blanco y en negro.",
    plan: "Evaluar el modelo en ambas superficies y ambas alturas, y restar.",
    steps: [
      ["A 5 mm", `blanco = ${rw}·${E}·0.6 + ${amb} = ${f(w5)} % ; negro = ${rb}·${E}·0.6 + ${amb} = ${f(b5)} %`],
      ["Contraste a 5 mm", `${f(w5)} − ${f(b5)} = ${f(w5 - b5)} %`],
      ["A 10 mm", `blanco = ${f(w10)} % ; negro = ${f(b10)} %`],
      ["Contraste a 10 mm", `${f(w10)} − ${f(b10)} = ${f(w10 - b10)} %`],
    ],
    result: `El contraste cae de ${f(w5 - b5)} % a ${f(w10 - b10)} % al duplicar la altura.`,
    check: "La luz ambiente no cambia el contraste (se resta), pero sí sube ambas lecturas: por eso un umbral fijo falla con otra iluminación.",
    meaning: "Mantén el arreglo bajo y a altura constante; si debe subir, recalibra.",
    pitfall: "Calibrar con el sensor a una altura y competir con otra.",
    variation: ["Si la luz ambiente sube a 20 %, ¿cambia el contraste a 5 mm?", `No: blanco ${f(w5 + 15)} % y negro ${f(b5 + 15)} %, contraste ${f(w5 - b5)} %.`],
    value: w10 - b10,
  });
}

function tcrt(): WorkedEntry {
  const [w1, b1, w2, b2] = [68, 12, 41, 15];
  return ex({
    title: "Caracterizar el TCRT5000 a dos alturas",
    problem: `Mides el sensor sobre la pista: a 4 mm lee ${w1} % en blanco y ${b1} % en negro; a 8 mm, ${w2} % y ${b2} %. ¿Qué altura conviene?`,
    context: "Caracterizar es medir el sensor en las condiciones reales antes de escribir el programa.",
    given: [`4 mm: blanco ${w1} %, negro ${b1} %`, `8 mm: blanco ${w2} %, negro ${b2} %`],
    unknown: "Contraste a cada altura.",
    assumptions: [ILUS, "Mismas condiciones de luz en ambas mediciones."],
    principle: "C = L_blanco − L_negro: lo que importa para distinguir es la diferencia, no el valor absoluto.",
    plan: "Calcular el contraste en cada altura y comparar.",
    steps: [
      ["A 4 mm", `${w1} − ${b1} = ${w1 - b1} %`],
      ["A 8 mm", `${w2} − ${b2} = ${w2 - b2} %`],
      ["Razón", `${w1 - b1}/${w2 - b2} = ${f((w1 - b1) / (w2 - b2), 2)}`],
    ],
    result: `A 4 mm el contraste (${w1 - b1} %) es ${f((w1 - b1) / (w2 - b2), 1)} veces el de 8 mm (${w2 - b2} %).`,
    check: "El negro sube un poco al alejar el sensor porque llega más luz dispersa; el blanco baja mucho más.",
    meaning: "Monta el arreglo a unos 4 mm con un soporte rígido; a 8 mm el margen para el umbral es menos de la mitad.",
    pitfall: "Caracterizar sobre papel de impresora cuando la pista real tiene otro acabado.",
    variation: ["Si a 2 mm lees 60 % y 20 %, ¿mejora?", "No: el contraste baja a 40 %; demasiado cerca, el receptor ya no ve bien el punto iluminado."],
    value: w1 - b1,
  });
}

function arrays(): WorkedEntry {
  const [n, s, line] = [5, 12, 19];
  return ex({
    title: "Alcance de un arreglo de 5 sensores",
    problem: `Cinco sensores separados ${s} mm entre centros miden una línea de ${line} mm. ¿Qué alcance tiene el arreglo y cuántos sensores tocan la línea a la vez?`,
    context: "El alcance define cuánto puede desviarse el robot antes de perder la línea.",
    given: [`n = ${n}`, `s = ${s} mm`, `ancho de la línea = ${line} mm (valor típico; confirma en las reglas vigentes)`],
    unknown: "Alcance entre sensores extremos y sensores que ven la línea.",
    assumptions: ["Sensores alineados en una recta perpendicular a la línea.", "Cada sensor ve un punto pequeño."],
    principle: "alcance = (n − 1)·s: distancia entre el primer y el último sensor.",
    plan: "Calcular el alcance y comparar la separación con el ancho de la línea.",
    steps: [
      ["Alcance", `(${n} − 1)·${s} = ${(n - 1) * s} mm`],
      ["Sensores sobre la línea", `${line}/${s} ≈ ${f(line / s, 2)} → 1 o 2 sensores`, "Con la línea centrada entre dos sensores, ambos la ven parcialmente."],
    ],
    result: `Alcance de ${(n - 1) * s} mm; la línea cubre siempre 1 o 2 sensores.`,
    check: "Con separación mayor que el ancho de la línea habría posiciones donde ningún sensor la ve: aquí no ocurre.",
    meaning: `El robot puede desviarse hasta ±${((n - 1) * s) / 2} mm del centro y seguir viendo la línea.`,
    pitfall: "Separar tanto los sensores que la línea cae entre dos y desaparece.",
    variation: ["¿Qué alcance tiene un arreglo de 8 sensores a 9.5 mm?", `(8 − 1)·9.5 = ${f(7 * 9.5, 1)} mm.`],
    value: (n - 1) * s,
  });
}

function calibration(): WorkedEntry {
  const [w, b] = [120, 960];
  const thr = (w + b) / 2;
  const w2 = 280;
  return ex({
    title: "Umbral a la mitad y su margen",
    problem: `Un sensor lee ${w} en blanco y ${b} en negro. ¿Qué umbral usar y cuánto margen deja? ¿Qué pasa si el blanco sube a ${w2} por la luz del lugar?`,
    context: "La calibración individual compensa que cada sensor del arreglo lee distinto.",
    given: [`blanco = ${w}`, `negro = ${b}`, `blanco con más luz = ${w2}`],
    unknown: "Umbral y margen, antes y después del cambio de luz.",
    assumptions: ["El negro no cambia con la luz en este caso.", ILUS],
    principle: "umbral = (blanco + negro)/2; margen = min(|umbral − blanco|, |negro − umbral|).",
    plan: "Calcular umbral y margen, luego recalcular con el nuevo blanco.",
    steps: [
      ["Umbral", `(${w} + ${b})/2 = ${thr}`],
      ["Margen", `min(${thr - w}, ${b - thr}) = ${Math.min(thr - w, b - thr)}`],
      ["Con más luz, mismo umbral", `margen hacia el blanco = ${thr} − ${w2} = ${thr - w2}`],
      ["Recalibrando", `nuevo umbral = (${w2} + ${b})/2 = ${(w2 + b) / 2}, margen ${Math.min((w2 + b) / 2 - w2, b - (w2 + b) / 2)}`],
    ],
    result: `Umbral ${thr} con margen ${Math.min(thr - w, b - thr)}. Con más luz, recalibrar deja margen ${Math.min((w2 + b) / 2 - w2, b - (w2 + b) / 2)}.`,
    check: "El umbral siempre queda entre blanco y negro; en el punto medio el margen es igual hacia los dos lados.",
    meaning: "Calibra en la pista de la competencia, con su luz, antes de cada ronda.",
    pitfall: "Usar un umbral fijo escrito en el código para todos los sensores.",
    variation: ["Si el negro baja a 700 con el blanco original, ¿qué umbral resulta?", `(${w} + 700)/2 = ${(w + 700) / 2}.`],
    value: thr,
  });
}

function weightedPosition(): WorkedEntry {
  const xs = [-24, -12, 0, 12, 24];
  const ns = [0, 0.2, 0.9, 0.5, 0];
  const num = xs.reduce((a, x, i) => a + x * ns[i]!, 0);
  const den = ns.reduce((a, b) => a + b, 0);
  return ex({
    title: "Posición de la línea con cinco sensores",
    problem: `Sensores en ${xs.join(", ")} mm leen (normalizados) ${ns.join(", ")}. ¿Dónde está la línea?`,
    context: "La posición ponderada da un error continuo, mucho más fino que «izquierda, centro, derecha».",
    given: xs.map((x, i) => `x = ${x} mm → n = ${ns[i]}`),
    unknown: "Posición estimada x̂.",
    assumptions: ["Lecturas normalizadas (0 blanco, 1 negro).", "La línea es la única zona oscura bajo el arreglo."],
    principle: "x̂ = Σ(nᵢ·xᵢ)/Σnᵢ: un promedio de posiciones pesado por cuánto ve cada sensor.",
    plan: "Multiplicar cada posición por su lectura, sumar y dividir entre la suma de lecturas.",
    steps: [
      ["Numerador", `${xs.map((x, i) => `${ns[i]}·(${x})`).join(" + ")} = ${f(num, 2)}`],
      ["Denominador", `${ns.join(" + ")} = ${f(den, 2)}`],
      ["Posición", `x̂ = ${f(num, 2)}/${f(den, 2)} = ${f(num / den, 2)} mm`],
    ],
    result: `La línea está en x̂ ≈ ${f(num / den, 2)} mm: cerca del centro, desplazada hacia el lado del sensor de +12 mm.`,
    check: "Si solo el sensor central viera la línea, x̂ = 0; el resultado queda cerca de 0 y se inclina hacia el lado del sensor de 12 mm, que ve más que el de −12.",
    meaning: "Este número es el error que entra al PID.",
    pitfall: "No proteger el caso Σnᵢ = 0 (línea perdida): la división no da un número válido y el control recibe basura.",
    variation: ["Si las lecturas fueran 0, 0, 0.5, 1, 0.5, ¿dónde está la línea?", `x̂ = (0.5·0 + 1·12 + 0.5·24)/2 = 12 mm.`],
    value: num / den,
  });
}

function colorSensor(): WorkedEntry {
  const [R, Gc, B] = [320, 410, 870];
  const S = R + Gc + B;
  return ex({
    title: "Color normalizado del marcador",
    problem: `Un sensor de color lee R = ${R}, G = ${Gc}, B = ${B}. ¿Cuáles son las componentes normalizadas? ¿Cambian si una sombra reduce todas las lecturas a la mitad?`,
    context: "Los marcadores de color de la pista deben reconocerse aunque cambie la luz.",
    given: [`R = ${R}`, `G = ${Gc}`, `B = ${B}`],
    unknown: "r_n, g_n, b_n.",
    assumptions: ["La sombra reduce los tres canales en la misma proporción (aproximación).", ILUS],
    principle: "r_n = R/(R+G+B), igual para g y b: se conserva la proporción entre canales y se quita la intensidad.",
    plan: "Sumar los canales, dividir cada uno entre la suma y repetir con la mitad.",
    steps: [
      ["Suma", `${R} + ${Gc} + ${B} = ${S}`],
      ["Normalizados", `r = ${f(R / S, 3)} ; g = ${f(Gc / S, 3)} ; b = ${f(B / S, 3)}`],
      ["Con sombra", `${R / 2}/${S / 2} = ${f(R / S, 3)} ; ${Gc / 2}/${S / 2} = ${f(Gc / S, 3)} ; ${B / 2}/${S / 2} = ${f(B / S, 3)}`],
    ],
    result: `(${f(R / S, 2)}, ${f(Gc / S, 2)}, ${f(B / S, 2)}): domina el azul, y la sombra no cambia los valores normalizados.`,
    check: "Las tres componentes suman 1; si los tres canales fueran iguales, cada una valdría 1/3 (gris).",
    meaning: "Clasificar con valores normalizados hace al reconocimiento más robusto a sombras que usar lecturas crudas.",
    pitfall: "Normalizar cuando el canal está saturado: la proporción ya no es la real.",
    variation: ["Si R = G = B = 500, ¿qué color es?", "Gris neutro (1/3, 1/3, 1/3): blanco, gris o negro según la intensidad total."],
    value: B / S,
  });
}

function gaps(): WorkedEntry {
  const [L, v, th] = [20, 25, 5];
  return ex({
    title: "Cruzar un hueco en la línea",
    problem: `Un hueco de ${L} cm aparece en la línea. El robot lo cruza recto a ${v} cm/s, pero su rumbo tiene un error de ${th}°. ¿Cuánto tarda y cuánto se desvía?`,
    context: "Sin línea que seguir, el robot depende de su rumbo; un error pequeño se convierte en desvío lateral.",
    given: [`L = ${L} cm`, `v = ${v} cm/s`, `θ = ${th}°`],
    unknown: "Tiempo de cruce y desvío al final.",
    assumptions: ["Rumbo constante durante el cruce.", "Velocidad constante."],
    principle: "t = L/v; desvío = L·sin θ.",
    plan: "Calcular el tiempo y el desplazamiento lateral, y compararlo con el alcance del arreglo.",
    steps: [
      ["Tiempo", `${L}/${v} = ${f(L / v, 2)} s`],
      ["Desvío", `${L}·sin ${th}° = ${f(L * Math.sin(rad(th)), 2)} cm`],
    ],
    result: `Tarda ${f(L / v, 2)} s y llega ${f(L * Math.sin(rad(th)), 1)} cm desviado.`,
    check: "Con θ = 0 el desvío es cero; con el doble de hueco, el desvío se duplica.",
    meaning: `Un arreglo con alcance de ±2.4 cm recupera la línea; uno de ±1.5 cm podría no verla.`,
    pitfall: "Declarar el hueco demasiado pronto, con un solo ciclo sin línea: puede ser ruido o una curva.",
    variation: ["¿Qué error de rumbo máximo tolera un arreglo con alcance de ±1.5 cm en este hueco?", `θ = asin(1.5/${L}) = ${f(deg(Math.asin(1.5 / L)), 1)}°.`],
    value: L * Math.sin(rad(th)),
  });
}

function obstacles(): WorkedEntry {
  const [v, fr, a] = [40, 10, 200];
  const d = v / fr + (v * v) / (2 * a);
  return ex({
    title: "Distancia mínima para detectar y frenar",
    problem: `El robot va a ${v} cm/s, lee el sensor de distancia a ${fr} Hz y frena a ${a} cm/s². ¿A qué distancia mínima debe detectar el obstáculo?`,
    context: "Tocar el obstáculo cuesta puntos; el umbral de detección debe cubrir la lectura y el frenado.",
    given: [`v = ${v} cm/s`, `f_lectura = ${fr} Hz`, `a = ${a} cm/s²`],
    unknown: "Distancia necesaria d.",
    assumptions: ["En el peor caso el obstáculo aparece justo después de una lectura.", "Desaceleración constante."],
    principle: "d = v/f_lectura + v²/(2a): lo que avanza entre lecturas más lo que tarda en frenar.",
    plan: "Calcular los dos términos y sumarlos.",
    steps: [
      ["Entre lecturas", `${v}/${fr} = ${f(v / fr)} cm`],
      ["Frenado", `${v}²/(2·${a}) = ${f((v * v) / (2 * a))} cm`],
      ["Total", `${f(v / fr)} + ${f((v * v) / (2 * a))} = ${f(d)} cm`],
    ],
    result: `Debe detectar a más de ${f(d)} cm.`,
    check: "Si el robot fuera al doble de velocidad, el frenado se cuadruplicaría: 16 cm más 8 cm.",
    meaning: "Agrega margen por el error del sensor; un umbral de 12 cm sería razonable aquí.",
    pitfall: "Ignorar el tiempo entre lecturas: a baja frecuencia de muestreo es la mitad de la distancia.",
    variation: ["A 20 Hz, ¿cuánto se necesita?", `${v}/20 + ${f((v * v) / (2 * a))} = ${f(v / 20 + (v * v) / (2 * a))} cm.`],
    value: d,
  });
}

function adaptiveSpeed(): WorkedEntry {
  const [vmax, vmin, k] = [80, 25, 15];
  const v = (e: number) => Math.max(vmin, vmax - k * Math.abs(e));
  return ex({
    title: "Frenar en las curvas",
    problem: `La velocidad es v = max(${vmin}, ${vmax} − ${k}·|e|) cm/s. ¿Qué velocidad lleva el robot con errores de 0, 2.5 y 4 cm?`,
    context: "Ir rápido en rectas y lento en curvas reduce el tiempo de ronda sin salirse de la línea.",
    given: [`v_max = ${vmax} cm/s`, `v_min = ${vmin} cm/s`, `k = ${k} (cm/s)/cm`],
    unknown: "Velocidad para cada error.",
    assumptions: ["El error es la posición de la línea, en cm."],
    principle: "v = max(v_min, v_max − k·|e|): más error, menos velocidad, con un piso.",
    plan: "Evaluar la función en los tres errores aplicando el límite inferior.",
    steps: [
      ["e = 0", `${vmax} − 0 = ${v(0)} cm/s`],
      ["e = 2.5 cm", `${vmax} − ${k}·2.5 = ${v(2.5)} cm/s`],
      ["e = 4 cm", `${vmax} − ${k}·4 = ${vmax - k * 4} → se limita a ${v(4)} cm/s`],
    ],
    result: `${v(0)}, ${v(2.5)} y ${v(4)} cm/s.`,
    check: "La velocidad nunca cae por debajo del mínimo, que evita que el robot se detenga en una curva cerrada.",
    meaning: "El robot entra a las curvas frenado y acelera al salir, sin que el programa necesite saber dónde están las curvas.",
    pitfall: "Usar e con signo: en curvas hacia un lado la velocidad subiría en lugar de bajar.",
    variation: ["¿Con qué error el robot llega al mínimo?", `|e| = (${vmax} − ${vmin})/${k} = ${f((vmax - vmin) / k, 2)} cm.`],
    value: v(2.5),
  });
}

function resolutionImg(): WorkedEntry {
  const [w, h, fps] = [320, 240, 30];
  const px = w * h;
  return ex({
    title: "Memoria y ancho de banda de la imagen",
    problem: `La cámara entrega ${w} × ${h} píxeles. ¿Cuántos bytes ocupa cada imagen en escala de grises y en color, y cuántos bytes por segundo a ${fps} FPS en color?`,
    context: "La resolución define cuánto trabaja la computadora en cada cuadro.",
    given: [`ancho = ${w} px`, `alto = ${h} px`, `FPS = ${fps}`, "gris: 1 canal ; color: 3 canales de 8 bits"],
    unknown: "Bytes por imagen y por segundo.",
    assumptions: ["8 bits por canal, sin compresión."],
    principle: "píxeles = ancho·alto; bytes = píxeles·canales.",
    plan: "Contar píxeles, multiplicar por canales y por cuadros por segundo.",
    steps: [
      ["Píxeles", `${w}·${h} = ${px}`],
      ["Gris", `${px}·1 = ${px} B`],
      ["Color", `${px}·3 = ${px * 3} B`],
      ["Por segundo en color", `${px * 3}·${fps} = ${px * 3 * fps} B/s ≈ ${f((px * 3 * fps) / 1e6, 1)} MB/s`],
    ],
    result: `${px} B en gris, ${px * 3} B en color y unos ${f((px * 3 * fps) / 1e6, 1)} MB/s en color a ${fps} FPS.`,
    check: "Duplicar ancho y alto cuadruplica los píxeles, no los duplica.",
    meaning: "Para seguir una línea basta una resolución baja; procesar menos píxeles libera tiempo para más cuadros.",
    pitfall: "Pensar que más resolución siempre mejora el seguimiento: también aumenta la latencia.",
    variation: ["¿Cuántos bytes ocupa una imagen de 160 × 120 en color?", `${160 * 120 * 3} B.`],
    value: px * 3,
  });
}

function fps(): WorkedEntry {
  const [v, lat, rate] = [30, 0.08, 15];
  const d = v * (lat + 1 / rate);
  return ex({
    title: "Cuánto avanza el robot antes de reaccionar",
    problem: `El robot va a ${v} cm/s, la cámara entrega ${rate} FPS y el procesamiento tarda ${lat * 1000} ms. ¿Cuánto avanza en el peor caso antes de reaccionar a algo nuevo?`,
    context: "Los FPS y la latencia juntos deciden si el robot reacciona a tiempo a una curva o un marcador.",
    given: [`v = ${v} cm/s`, `FPS = ${rate}`, `t_latencia = ${lat} s`],
    unknown: "Distancia en el peor caso.",
    assumptions: ["El evento aparece justo después de capturar un cuadro.", "Velocidad constante."],
    principle: "d_peor = v·(t_latencia + 1/FPS).",
    plan: "Sumar el tiempo hasta el siguiente cuadro y la latencia, y multiplicar por la velocidad.",
    steps: [
      ["Tiempo entre cuadros", `1/${rate} = ${f(1000 / rate, 1)} ms`],
      ["Tiempo total", `${lat * 1000} + ${f(1000 / rate, 1)} = ${f(lat * 1000 + 1000 / rate, 1)} ms`],
      ["Distancia", `${v}·${f(lat + 1 / rate, 4)} = ${f(d, 2)} cm`],
    ],
    result: `Hasta ${f(d, 1)} cm antes de reaccionar.`,
    check: "Con FPS infinitos solo quedaría la latencia: 2.4 cm. Ningún aumento de FPS elimina la latencia.",
    meaning: "Si el marcador verde está 3 cm antes de la intersección, el robot podría decidir tarde: baja la velocidad o la latencia.",
    pitfall: "Medir solo los FPS y olvidar que cada cuadro tarda en procesarse.",
    variation: ["Con 30 FPS y la misma latencia, ¿cuánto avanza?", `${v}·(${lat} + 1/30) = ${f(v * (lat + 1 / 30), 2)} cm.`],
    value: d,
  });
}

function fov(): WorkedEntry {
  const [s, fl] = [3.68, 3.04];
  const fv = 2 * deg(Math.atan(s / (2 * fl)));
  return ex({
    title: "Campo de visión de una cámara de Raspberry Pi",
    problem: `La documentación de la Raspberry Pi Camera Module v2 indica un sensor de ${s} mm de ancho y una focal de ${fl} mm. ¿Cuál es su campo de visión horizontal?`,
    context: "Con el campo de visión se calcula qué tanto de la pista entra en la imagen a cierta altura.",
    given: [`s = ${s} mm (ancho del sensor)`, `f = ${fl} mm`],
    unknown: "FOV horizontal.",
    assumptions: ["Modelo pinhole, sin distorsión.", "Se usa el ancho completo del sensor."],
    principle: "FOV = 2·atan(s/(2·f)).",
    plan: "Calcular la mitad del ángulo con el triángulo rectángulo y duplicarlo.",
    steps: [
      ["Cociente", `${s}/(2·${fl}) = ${f(s / (2 * fl), 4)}`],
      ["Medio ángulo", `atan(${f(s / (2 * fl), 4)}) = ${f(deg(Math.atan(s / (2 * fl))), 2)}°`],
      ["FOV", `2·${f(deg(Math.atan(s / (2 * fl))), 2)} = ${f(fv, 1)}°`],
    ],
    result: `FOV horizontal ≈ ${f(fv, 1)}°.`,
    check: "La documentación oficial de la cámara reporta 62.2° horizontales: el cálculo coincide.",
    meaning: "Algunos modos de captura recortan el sensor; en esos modos el FOV real es menor que el calculado.",
    pitfall: "Usar la diagonal del sensor y comparar con un FOV horizontal.",
    variation: ["Con el alto del sensor, 2.76 mm, ¿cuál es el FOV vertical?", `2·atan(2.76/(2·${fl})) = ${f(2 * deg(Math.atan(2.76 / (2 * fl))), 1)}°.`],
    value: fv,
  });
}

function focal(): WorkedEntry {
  const [fp, H, Z] = [700, 5, 35];
  return ex({
    title: "Tamaño de un objeto en la imagen",
    problem: `Con una focal de ${fp} px, ¿cuántos píxeles de alto ocupa una víctima de ${H} cm a ${Z} cm de la cámara?`,
    context: "Saber cuánto mide un objeto en píxeles ayuda a fijar los filtros de tamaño del detector.",
    given: [`f = ${fp} px`, `H = ${H} cm`, `Z = ${Z} cm`],
    unknown: "Altura en la imagen h.",
    assumptions: ["Modelo pinhole.", "Objeto frente a la cámara, perpendicular al eje óptico."],
    principle: "h = f·H/Z: triángulos semejantes.",
    plan: "Sustituir los datos.",
    steps: [
      ["Triángulos semejantes", "h/f = H/Z", "El rayo que pasa por el centro óptico forma dos triángulos con los mismos ángulos."],
      ["Altura en píxeles", `h = ${fp}·${H}/${Z} = ${f((fp * H) / Z, 1)} px`],
    ],
    result: `h = ${f((fp * H) / Z, 0)} px.`,
    check: "Al doble de distancia el objeto ocupa la mitad de píxeles; px·cm/cm = px.",
    meaning: "Un filtro de contornos que descarte objetos de menos de 40 px eliminaría a esta víctima si estuviera a más de 87 cm.",
    pitfall: "Usar la focal en mm con H en cm: f debe estar en píxeles para obtener píxeles.",
    variation: ["¿A qué distancia ocupa 50 px?", `Z = ${fp}·${H}/50 = ${(fp * H) / 50} cm.`],
    value: (fp * H) / Z,
  });
}

function grayscale(): WorkedEntry {
  const Y = (r: number, g: number, b: number) => 0.299 * r + 0.587 * g + 0.114 * b;
  return ex({
    title: "Rojo y verde en escala de grises",
    problem: "Un marcador rojo (200, 40, 40) y uno verde (40, 200, 40) se convierten a gris. ¿Qué valores dan?",
    context: "Al convertir a gris se pierde el color; dos marcadores distintos pueden parecer iguales o muy distintos.",
    given: ["rojo = (200, 40, 40)", "verde = (40, 200, 40)"],
    unknown: "Y de cada marcador.",
    assumptions: ["Ponderación BT.601 que usa OpenCV para RGB → gris."],
    principle: "Y = 0.299·R + 0.587·G + 0.114·B: el ojo es más sensible al verde.",
    plan: "Evaluar la suma ponderada para cada color.",
    steps: [
      ["Rojo", `0.299·200 + 0.587·40 + 0.114·40 = ${f(Y(200, 40, 40), 1)}`],
      ["Verde", `0.299·40 + 0.587·200 + 0.114·40 = ${f(Y(40, 200, 40), 1)}`],
    ],
    result: `Rojo → ${Math.round(Y(200, 40, 40))} y verde → ${Math.round(Y(40, 200, 40))}.`,
    check: "Los pesos suman 1: un gris (100, 100, 100) sigue dando 100.",
    meaning: "En gris el verde parece mucho más claro que el rojo; para distinguir colores conviene HSV, no gris.",
    pitfall: "Promediar (R + G + B)/3 y esperar el mismo resultado que cv2.cvtColor.",
    variation: ["¿Qué gris da el azul (40, 40, 200)?", `${f(Y(40, 40, 200), 1)}.`],
    value: Y(200, 40, 40),
  });
}

function convolution(): WorkedEntry {
  const patch = [
    [20, 20, 200],
    [20, 20, 200],
    [20, 20, 200],
  ];
  const k = [
    [-1, 0, 1],
    [-2, 0, 2],
    [-1, 0, 1],
  ];
  let g = 0;
  const terms: string[] = [];
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++) {
      g += k[i]![j]! * patch[i]![j]!;
      if (k[i]![j] !== 0) terms.push(`${k[i]![j]}·${patch[i]![j]}`);
    }
  return ex({
    title: "Kernel de Sobel sobre el borde de la línea",
    problem: "Una ventana 3 × 3 de la imagen tiene 20 en las dos columnas de la izquierda (línea oscura) y 200 en la derecha (piso claro). ¿Qué valor da el kernel de Sobel horizontal en el píxel central?",
    context: "La convolución es la operación de base de suavizado, bordes y muchos detectores; entenderla en una ventana la vuelve concreta.",
    given: ["ventana: filas [20 20 200]", "kernel: [−1 0 1; −2 0 2; −1 0 1]"],
    unknown: "Respuesta g en el centro.",
    assumptions: ["Se calcula como lo hace cv2.filter2D: correlación, sin voltear el kernel.", "Sin normalizar el resultado."],
    principle: "g(x, y) = Σᵢ Σⱼ k(i, j)·f(x + i, y + j): suma de productos entre el kernel y la ventana.",
    plan: "Multiplicar cada peso por el píxel que cubre y sumar; los pesos cero no aportan.",
    steps: [
      ["Productos no nulos", terms.join(" + ")],
      ["Suma", `g = ${g}`],
      ["Lectura", "(200 − 20)·(1 + 2 + 1) = 720", "Cada fila aporta la diferencia derecha − izquierda con su peso."],
    ],
    result: `g = ${g}: una respuesta fuerte y positiva, que indica un borde de oscuro a claro hacia la derecha.`,
    check: "En una zona uniforme (todos los valores iguales) la respuesta sería 0, porque los pesos suman 0.",
    meaning: "Recorriendo toda la imagen, los valores altos marcan los bordes de la línea; su signo dice de qué lado está lo oscuro.",
    pitfall: "Guardar el resultado en una imagen de 8 bits sin signo: 720 se recorta a 255 y los valores negativos a 0.",
    variation: ["¿Qué respuesta da la misma ventana con el kernel volteado [1 0 −1; 2 0 −2; 1 0 −1]?", `${-g}: el mismo borde con signo contrario.`],
    value: g,
  });
}

function edges(): WorkedEntry {
  const [gx, gy] = [120, -50];
  return ex({
    title: "Magnitud y dirección del gradiente",
    problem: `En un píxel del borde de la línea, Sobel da G_x = ${gx} y G_y = ${gy}. ¿Qué tan fuerte es el borde y hacia dónde apunta?`,
    context: "Canny y otros detectores usan la magnitud para decidir si hay borde y la dirección para adelgazarlo.",
    given: [`G_x = ${gx}`, `G_y = ${gy}`],
    unknown: "|G| y su dirección.",
    assumptions: ["Gradientes calculados con el mismo kernel en ambas direcciones."],
    principle: "|G| = √(G_x² + G_y²); dirección = atan2(G_y, G_x).",
    plan: "Calcular la magnitud y el ángulo.",
    steps: [
      ["Magnitud", `√(${gx}² + (${gy})²) = ${f(Math.hypot(gx, gy), 1)}`],
      ["Dirección", `atan2(${gy}, ${gx}) = ${f(deg(Math.atan2(gy, gx)), 1)}°`],
    ],
    result: `|G| = ${f(Math.hypot(gx, gy), 0)}, apuntando a ${f(deg(Math.atan2(gy, gx)), 1)}°.`,
    check: `|G| es mayor que cada componente por separado y menor que su suma (${Math.abs(gx) + Math.abs(gy)}).`,
    meaning: "El gradiente apunta de oscuro a claro, perpendicular al borde: el borde de la línea va a unos 67° de la horizontal.",
    pitfall: "Usar |G_x| + |G_y| como si fuera la magnitud exacta: es una aproximación más barata, no la misma.",
    variation: ["Con G_x = 0 y G_y = 90, ¿cómo es el borde?", "|G| = 90, dirección 90°: un borde horizontal."],
    value: Math.hypot(gx, gy),
  });
}

function centroid(): WorkedEntry {
  const [m00, m10, m01] = [400, 52000, 36000];
  return ex({
    title: "Centroide de la línea con momentos",
    problem: `La máscara de la línea tiene M₀₀ = ${m00}, M₁₀ = ${m10} y M₀₁ = ${m01}. ¿Dónde está su centroide?`,
    context: "El centroide de la mancha de línea en la ROI es el punto que el robot intenta mantener centrado.",
    given: [`M₀₀ = ${m00} px²`, `M₁₀ = ${m10} px³`, `M₀₁ = ${m01} px³`],
    unknown: "Centroide (c_x, c_y).",
    assumptions: ["Máscara binaria (cada píxel blanco pesa 1)."],
    principle: "c_x = M₁₀/M₀₀ ; c_y = M₀₁/M₀₀: promedio de las posiciones de los píxeles.",
    plan: "Dividir cada momento de primer orden entre el área.",
    steps: [
      ["c_x", `${m10}/${m00} = ${m10 / m00} px`],
      ["c_y", `${m01}/${m00} = ${m01 / m00} px`],
    ],
    result: `Centroide en (${m10 / m00}, ${m01 / m00}) px.`,
    check: "M₀₀ es el número de píxeles blancos: 400 px. El centroide debe estar dentro de la imagen.",
    meaning: `Si la imagen mide 320 px de ancho, el centro está en 160 px y la línea está ${160 - m10 / m00} px a la izquierda.`,
    pitfall: "Dividir sin comprobar M₀₀ > 0: sin línea en la máscara, la división falla.",
    variation: ["Si M₁₀ fuera 64000 con la misma área, ¿dónde estaría c_x?", "64000/400 = 160 px: centrada."],
    value: m10 / m00,
  });
}

function hough(): WorkedEntry {
  const pts: [number, number][] = [
    [40, 30],
    [40, 80],
  ];
  const rho = (x: number, y: number, t: number) => x * Math.cos(rad(t)) + y * Math.sin(rad(t));
  return ex({
    title: "Dos puntos que votan por la misma recta",
    problem: "Dos píxeles de borde están en (40, 30) y (40, 80). Calcula ρ para θ = 0°, 45° y 90° en cada uno. ¿En qué celda coinciden sus votos?",
    context: "La transformada de Hough detecta la línea aunque tenga huecos, porque cada píxel vota por todas las rectas que pasan por él.",
    given: pts.map(([x, y]) => `(${x}, ${y}) px`),
    unknown: "ρ para cada punto y ángulo, y la recta común.",
    assumptions: ["Parametrización normal de la recta; θ medido desde el eje x."],
    principle: "ρ = x·cos θ + y·sin θ: cada (ρ, θ) describe una recta.",
    plan: "Evaluar ρ para cada punto y ángulo; buscar el par (ρ, θ) que se repite.",
    steps: [
      ["Punto (40, 30)", [0, 45, 90].map((t) => `θ = ${t}° → ρ = ${f(rho(40, 30, t), 1)}`).join(" ; ")],
      ["Punto (40, 80)", [0, 45, 90].map((t) => `θ = ${t}° → ρ = ${f(rho(40, 80, t), 1)}`).join(" ; ")],
      ["Coincidencia", "θ = 0°, ρ = 40 en ambos"],
    ],
    result: "Los dos votan por (ρ = 40, θ = 0°): la recta vertical x = 40.",
    check: "Una recta vertical tiene normal horizontal (θ = 0°) y ρ igual a su distancia al origen, 40 px.",
    meaning: "Si faltaran píxeles entre los dos puntos, la celda seguiría acumulando votos: el hueco no rompe la detección.",
    pitfall: "Usar una resolución de θ demasiado gruesa: rectas cercanas caen en la misma celda.",
    variation: ["¿Qué ρ da (40, 30) con θ = 30°?", `ρ = 40·cos 30° + 30·sin 30° = ${f(rho(40, 30, 30), 1)} px.`],
    value: rho(40, 30, 45),
  });
}

function lineError(): WorkedEntry {
  const [xi, xs, xc, dy] = [140, 110, 160, 80];
  const lat = (xi + xs) / 2 - xc;
  const ang = deg(Math.atan((xs - xi) / dy));
  return ex({
    title: "Error lateral y angular desde dos franjas",
    problem: `En la franja inferior de la ROI la línea está en x = ${xi} px y en la superior en x = ${xs} px; las franjas están separadas ${dy} px y el centro de la imagen es ${xc} px. ¿Qué errores ve el robot?`,
    context: "Con dos franjas, el robot sabe dónde está la línea y también hacia dónde va: puede anticipar curvas.",
    given: [`x_inf = ${xi} px`, `x_sup = ${xs} px`, `x_centro = ${xc} px`, `Δy = ${dy} px`],
    unknown: "Error lateral y error angular.",
    assumptions: ["Errores medidos en la imagen, sin corregir la perspectiva."],
    principle: "e_lat = (x_inf + x_sup)/2 − x_centro ; e_ang = atan((x_sup − x_inf)/Δy).",
    plan: "Promediar las dos posiciones para el lateral y usar su diferencia para el angular.",
    steps: [
      ["Lateral", `(${xi} + ${xs})/2 − ${xc} = ${lat} px`],
      ["Angular", `atan((${xs} − ${xi})/${dy}) = ${f(ang, 1)}°`],
    ],
    result: `e_lat = ${lat} px (línea a la izquierda) y e_ang ≈ ${f(ang, 1)}° (se inclina más a la izquierda arriba): viene una curva a la izquierda.`,
    check: "Si ambas franjas tuvieran la línea en el centro, ambos errores serían cero.",
    meaning: "Un control que combine ambos errores empieza a girar antes de que el robot se desvíe.",
    pitfall: "Mezclar unidades: el error lateral en píxeles necesita una ganancia distinta a la del error en grados.",
    variation: ["Si x_inf = 160 y x_sup = 200, ¿qué errores hay?", `e_lat = 20 px ; e_ang = atan(40/${dy}) = ${f(deg(Math.atan(40 / dy)), 1)}°: curva a la derecha.`],
    value: lat,
  });
}

function homography(): WorkedEntry {
  const H = [
    [1, 0.2, 0],
    [0, 1.5, 0],
    [0, 0.002, 1],
  ];
  const [x, y] = [100, 200];
  const xp = H[0]![0]! * x + H[0]![1]! * y + H[0]![2]!;
  const yp = H[1]![0]! * x + H[1]![1]! * y + H[1]![2]!;
  const w = H[2]![0]! * x + H[2]![1]! * y + H[2]![2]!;
  return ex({
    title: "Aplicar una homografía a un punto",
    problem: `Con H = [[1, 0.2, 0], [0, 1.5, 0], [0, 0.002, 1]], ¿a dónde va el punto (${x}, ${y}) de la imagen?`,
    context: "La homografía convierte la vista inclinada de la cámara en una vista desde arriba, donde las distancias son comparables.",
    given: ["H (3 × 3)", `(x, y) = (${x}, ${y}) px`],
    unknown: "Punto transformado (u, v).",
    assumptions: ["H ya fue estimada con al menos 4 pares de puntos."],
    principle: "[x', y', w]ᵀ = H·[x, y, 1]ᵀ ; (u, v) = (x'/w, y'/w): coordenadas homogéneas.",
    plan: "Multiplicar la matriz por el vector y dividir entre la tercera componente.",
    steps: [
      ["x'", `1·${x} + 0.2·${y} + 0 = ${f(xp)}`],
      ["y'", `0·${x} + 1.5·${y} + 0 = ${f(yp)}`],
      ["w", `0·${x} + 0.002·${y} + 1 = ${f(w)}`],
      ["Dividir", `(${f(xp)}/${f(w)}, ${f(yp)}/${f(w)}) = (${f(xp / w, 1)}, ${f(yp / w, 1)})`],
    ],
    result: `(u, v) ≈ (${f(xp / w, 1)}, ${f(yp / w, 1)}) px.`,
    check: "Si la tercera fila fuera (0, 0, 1), w = 1 y la transformación sería afín: sin efecto de perspectiva.",
    meaning: "La división entre w es lo que encoge las zonas lejanas y estira las cercanas.",
    pitfall: "Olvidar dividir entre w y usar (x', y') directamente.",
    variation: ["¿A dónde va el origen (0, 0)?", "x' = 0, y' = 0, w = 1 → (0, 0)."],
    value: xp / w,
  });
}

function distortion(): WorkedEntry {
  const [r, k1] = [0.8, -0.12];
  const rd = r * (1 + k1 * r * r);
  return ex({
    title: "Distorsión de barril en el borde",
    problem: `Un punto está a r = ${r} (coordenada normalizada) del centro óptico. Con k₁ = ${k1}, ¿dónde aparece en la imagen distorsionada?`,
    context: "Sin corregir la distorsión, una línea recta cerca del borde de la imagen se ve curva.",
    given: [`r = ${r}`, `k₁ = ${k1}`],
    unknown: "Radio distorsionado r_d.",
    assumptions: ["Solo el primer término radial (k₁).", "k₁ ilustrativo; se obtiene de la calibración."],
    principle: "r_d = r·(1 + k₁·r²).",
    plan: "Evaluar el polinomio.",
    steps: [
      ["r²", `${r}² = ${f(r * r, 2)}`],
      ["Factor", `1 + ${k1}·${f(r * r, 2)} = ${f(1 + k1 * r * r, 4)}`],
      ["r_d", `${r}·${f(1 + k1 * r * r, 4)} = ${f(rd, 4)}`],
    ],
    result: `El punto aparece en r_d ≈ ${f(rd, 3)}: ${f((1 - rd / r) * 100, 1)} % más cerca del centro.`,
    check: "En el centro (r = 0) no hay distorsión; con k₁ < 0 los puntos lejanos se acercan al centro (barril).",
    meaning: "Mide distancias en la imagen corregida (cv2.undistort) o cerca del centro.",
    pitfall: "Calibrar con pocas imágenes del tablero, todas en el centro: k₁ sale mal estimado en los bordes.",
    variation: ["¿Y un punto en r = 0.4?", `r_d = 0.4·(1 − 0.12·0.16) = ${f(0.4 * (1 + k1 * 0.16), 4)}: casi no se mueve.`],
    value: rd,
  });
}

function pinhole(): WorkedEntry {
  const [fp, H, h] = [620, 5, 31];
  const Z = (fp * H) / h;
  return ex({
    title: "Distancia a un objeto de tamaño conocido",
    problem: `Un cubo de ${H} cm aparece con ${h} px de alto en una cámara de focal ${fp} px. ¿A qué distancia está? ¿Cuánto cambia si el tamaño medido falla por 1 px?`,
    context: "Sin sensor de distancia, el tamaño aparente en la imagen permite estimar qué tan lejos está algo.",
    given: [`f = ${fp} px`, `H = ${H} cm`, `h = ${h} px`],
    unknown: "Distancia Z y su sensibilidad a ±1 px.",
    assumptions: ["Modelo pinhole.", "Objeto frente a la cámara.", "Focal obtenida por calibración."],
    principle: "Z = f·H/h.",
    plan: "Calcular Z y repetir con h ± 1.",
    steps: [
      ["Distancia", `Z = ${fp}·${H}/${h} = ${f(Z, 1)} cm`],
      ["Con h + 1", `${fp}·${H}/${h + 1} = ${f((fp * H) / (h + 1), 1)} cm`],
      ["Con h − 1", `${fp}·${H}/${h - 1} = ${f((fp * H) / (h - 1), 1)} cm`],
    ],
    result: `Z ≈ ${f(Z, 0)} cm, con un rango de ${f((fp * H) / (h + 1), 0)} a ${f((fp * H) / (h - 1), 0)} cm por un error de 1 px.`,
    check: "El error relativo de Z es aproximadamente el de h: 1/31 ≈ 3 %.",
    meaning: "Lejos, el objeto ocupa pocos píxeles y la estimación se vuelve imprecisa; acércate antes de decidir.",
    pitfall: "Usar la focal en milímetros en lugar de píxeles.",
    variation: ["¿A qué distancia aparecería con 62 px?", `${fp}·${H}/62 = ${f((fp * H) / 62, 0)} cm.`],
    value: Z,
  });
}

function fusion(): WorkedEntry {
  const [a, th0, w, dt, acc] = [0.96, 10, 20, 0.01, 12];
  const th = a * (th0 + w * dt) + (1 - a) * acc;
  return ex({
    title: "Un paso del filtro complementario",
    problem: `El ángulo estimado era ${th0}°, el giroscopio mide ${w} °/s, el ciclo dura ${dt} s y el acelerómetro indica ${acc}°. Con α = ${a}, ¿cuál es el nuevo ángulo?`,
    context: "Al subir una rampa, el robot necesita una inclinación que no derive (como el giroscopio) ni salte con vibraciones (como el acelerómetro).",
    given: [`θ_{k−1} = ${th0}°`, `ω = ${w} °/s`, `Δt = ${dt} s`, `θ_acc = ${acc}°`, `α = ${a}`],
    unknown: "θ_k.",
    assumptions: ["Giroscopio sin sesgo apreciable en un ciclo.", "El acelerómetro mide sobre todo la gravedad."],
    principle: "θ_k = α·(θ_{k−1} + ω·Δt) + (1 − α)·θ_acc.",
    plan: "Integrar el giroscopio un paso y mezclar con el acelerómetro.",
    steps: [
      ["Predicción del giroscopio", `${th0} + ${w}·${dt} = ${f(th0 + w * dt, 2)}°`],
      ["Peso del giroscopio", `${a}·${f(th0 + w * dt, 2)} = ${f(a * (th0 + w * dt), 3)}°`],
      ["Peso del acelerómetro", `${f(1 - a, 2)}·${acc} = ${f((1 - a) * acc, 3)}°`],
      ["Suma", `${f(th, 3)}°`],
    ],
    result: `θ ≈ ${f(th, 2)}°.`,
    check: "El resultado queda entre la predicción del giroscopio y la medida del acelerómetro, mucho más cerca del primero.",
    meaning: "Cada ciclo corrige un poco hacia el acelerómetro: la deriva del giroscopio no se acumula.",
    pitfall: "Mezclar grados y radianes entre los dos sensores.",
    variation: ["Con α = 0.5, ¿qué ángulo resulta?", `0.5·${f(th0 + w * dt, 2)} + 0.5·${acc} = ${f(0.5 * (th0 + w * dt) + 0.5 * acc, 2)}°: sigue mucho más al acelerómetro y su ruido.`],
    value: th,
  });
}

function bayesZone(): WorkedEntry {
  const [pz, pPos, pFalse] = [0.1, 0.9, 0.05];
  const post = (p: number) => (pPos * p) / (pPos * p + pFalse * (1 - p));
  const p1 = post(pz);
  const p2 = post(p1);
  return ex({
    title: "¿Es la zona de rescate? Dos lecturas",
    problem: `El robot cree con probabilidad ${pz} que está en la zona de rescate. Su detector da positivo el ${pPos * 100} % de las veces dentro de la zona y el ${pFalse * 100} % fuera. Recibe un positivo, y luego otro. ¿Qué tan seguro está después de cada uno?`,
    context: "Cambiar de estado (seguir línea → rescate) por una sola lectura positiva causa errores caros.",
    given: [`P(Z) = ${pz}`, `P(+ | Z) = ${pPos}`, `P(+ | ¬Z) = ${pFalse}`],
    unknown: "P(Z | +) tras una y dos lecturas.",
    assumptions: ["Lecturas independientes dada la ubicación.", "El robot no se mueve entre lecturas."],
    principle: "Teorema de Bayes: P(Z | +) = P(+ | Z)·P(Z) / [P(+ | Z)·P(Z) + P(+ | ¬Z)·P(¬Z)].",
    plan: "Aplicar Bayes con la creencia inicial; usar el resultado como nueva creencia para la segunda lectura.",
    steps: [
      ["Numerador", `${pPos}·${pz} = ${f(pPos * pz, 3)}`],
      ["Denominador", `${f(pPos * pz, 3)} + ${pFalse}·${1 - pz} = ${f(pPos * pz + pFalse * (1 - pz), 3)}`],
      ["Tras un positivo", `${f(p1, 3)}`],
      ["Tras dos positivos", `${pPos}·${f(p1, 3)} / (${pPos}·${f(p1, 3)} + ${pFalse}·${f(1 - p1, 3)}) = ${f(p2, 3)}`],
    ],
    result: `${f(p1 * 100, 0)} % tras un positivo y ${f(p2 * 100, 1)} % tras dos.`,
    check: "Con P(+ | ¬Z) = 0 un solo positivo daría certeza total; con detector inútil (iguales), la creencia no cambiaría.",
    meaning: "Pedir dos lecturas consecutivas antes de cambiar de estado reduce mucho las decisiones equivocadas.",
    pitfall: "Confundir P(+ | Z) (qué tan bueno es el detector) con P(Z | +) (qué tan probable es estar en la zona).",
    variation: ["Si el detector fallara fuera el 20 % de las veces, ¿qué creencia daría un positivo?", `${pPos}·${pz}/(${pPos}·${pz} + 0.2·${1 - pz}) = ${f((pPos * pz) / (pPos * pz + 0.2 * (1 - pz)), 3)}.`],
    value: p1,
  });
}

function precisionRecall(): WorkedEntry {
  const [vp, fp, fn] = [36, 4, 12];
  return ex({
    title: "Precisión y exhaustividad del detector de víctimas",
    problem: `En una prueba, el clasificador acertó ${vp} víctimas, dio ${fp} falsas alarmas y dejó pasar ${fn}. ¿Qué precisión y exhaustividad tiene?`,
    context: "Una falsa alarma gasta tiempo; una víctima no detectada pierde puntos. Hay que medir ambos errores por separado.",
    given: [`VP = ${vp}`, `FP = ${fp}`, `FN = ${fn}`],
    unknown: "Precisión y recall.",
    assumptions: ["Las pruebas representan las condiciones de la competencia."],
    principle: "precisión = VP/(VP + FP); recall = VP/(VP + FN).",
    plan: "Aplicar las dos fórmulas.",
    steps: [
      ["Precisión", `${vp}/(${vp} + ${fp}) = ${f(vp / (vp + fp), 3)}`],
      ["Recall", `${vp}/(${vp} + ${fn}) = ${f(vp / (vp + fn), 3)}`],
    ],
    result: `Precisión ${f((vp / (vp + fp)) * 100, 0)} % y recall ${f((vp / (vp + fn)) * 100, 0)} %.`,
    check: "Ambas están entre 0 y 1; con FP = 0 la precisión sería 1 sin decir nada del recall.",
    meaning: "El detector casi no da falsas alarmas, pero se le escapa una de cada cuatro víctimas: conviene bajar su umbral.",
    pitfall: "Reportar solo la exactitud: con pocas víctimas en la escena puede ser alta aunque se escapen casi todas.",
    variation: ["Si al bajar el umbral quedan VP = 44, FP = 10, FN = 4, ¿cómo cambian?", `Precisión ${f((44 / 54) * 100, 0)} % y recall ${f((44 / 48) * 100, 0)} %.`],
    value: vp / (vp + fn),
  });
}

function gripperServo(): WorkedEntry {
  const [tmin, tmax, th] = [600, 2400, 120];
  const t = tmin + (th / 180) * (tmax - tmin);
  return ex({
    title: "Pulso para cerrar la pinza",
    problem: `El servo de la pinza va de ${tmin} µs (0°) a ${tmax} µs (180°). La pinza sujeta la víctima a ${th}°. ¿Qué pulso envías?`,
    context: "Un pulso exacto cierra la pinza lo justo: si aprieta de más, el servo se calienta; si de menos, la víctima se cae.",
    given: [`t_min = ${tmin} µs`, `t_max = ${tmax} µs`, `θ = ${th}°`],
    unknown: "Pulso t.",
    assumptions: ["Rango medido en este servo (no el genérico).", "Relación lineal."],
    principle: "θ = 180°·(t − t_min)/(t_max − t_min), despejada: t = t_min + θ/180°·(t_max − t_min).",
    plan: "Despejar t y sustituir.",
    steps: [
      ["Fracción", `${th}/180 = ${f(th / 180, 3)}`],
      ["Pulso", `${tmin} + ${f(th / 180, 3)}·${tmax - tmin} = ${f(t, 0)} µs`],
    ],
    result: `t = ${f(t, 0)} µs.`,
    check: `Con θ = 90° saldría ${(tmin + tmax) / 2} µs, el punto medio del rango.`,
    meaning: "Prueba el cierre con la víctima real: si el servo zumba sostenido, está empujando contra ella; abre un par de grados.",
    pitfall: "Usar 1000–2000 µs por costumbre: muchos servos tienen otro rango.",
    variation: ["¿Qué pulso abre la pinza a 30°?", `${tmin} + 30/180·${tmax - tmin} = ${tmin + (30 / 180) * (tmax - tmin)} µs.`],
    value: t,
  });
}

function loadTip(): WorkedEntry {
  const [x, h1, h2] = [5, 9, 11];
  return ex({
    title: "La carga sube el centro de masa",
    problem: `Sin carga, el centro de masa está a ${h1} cm de altura y a ${x} cm del borde de apoyo. Con la víctima en la pinza sube a ${h2} cm. ¿Cómo cambia el ángulo crítico de vuelco?`,
    context: "Transportar una víctima por una rampa o un escalón puede volcar un robot que vacío era estable.",
    given: [`x = ${x} cm`, `h sin carga = ${h1} cm`, `h con carga = ${h2} cm`],
    unknown: "Ángulo crítico con y sin carga.",
    assumptions: ["La carga no cambia x (está centrada).", "Robot rígido y quieto."],
    principle: "θ_crit = atan(x/h).",
    plan: "Evaluar el ángulo con las dos alturas.",
    steps: [
      ["Sin carga", `atan(${x}/${h1}) = ${f(deg(Math.atan(x / h1)), 1)}°`],
      ["Con carga", `atan(${x}/${h2}) = ${f(deg(Math.atan(x / h2)), 1)}°`],
    ],
    result: `Baja de ${f(deg(Math.atan(x / h1)), 1)}° a ${f(deg(Math.atan(x / h2)), 1)}°.`,
    check: "Más altura siempre reduce el ángulo crítico; más base (x) lo aumenta.",
    meaning: "Lleva la víctima lo más baja posible durante el transporte.",
    pitfall: "Evaluar la estabilidad solo con el robot vacío.",
    variation: ["Si llevas la víctima a 7 cm de altura, ¿qué ángulo resulta?", `atan(${x}/7) = ${f(deg(Math.atan(x / 7)), 1)}°.`],
    value: deg(Math.atan(x / h2)),
  });
}

function priorities(): WorkedEntry {
  const [v, fr, a] = [40, 10, 150];
  const read = v / fr;
  const brake = (v * v) / (2 * a);
  return ex({
    title: "Umbral del comportamiento de seguridad",
    problem: `En una arquitectura por prioridades, el comportamiento «evitar choque» debe ganarle a «seguir línea» con margen. El robot va a ${v} cm/s, lee a ${fr} Hz y frena a ${a} cm/s². ¿A qué distancia debe activarse?`,
    context: "Si la prioridad de seguridad se activa tarde, de nada sirve que sea la más alta.",
    given: [`v = ${v} cm/s`, `periodo de lectura = ${1 / fr} s`, `a = ${a} cm/s²`],
    unknown: "Distancia mínima de activación.",
    assumptions: ["El obstáculo aparece justo después de una lectura.", "El cambio de comportamiento es inmediato tras la lectura."],
    principle: "Distancia de reacción (entre lecturas) más distancia de frenado v²/(2a).",
    plan: "Calcular cada término y sumar.",
    steps: [
      ["Avance hasta la siguiente lectura", `${v}·${1 / fr} = ${f(read)} cm`, "El obstáculo puede aparecer justo después de una lectura."],
      ["Distancia de frenado", `${v}²/(2·${a}) = ${f(brake, 1)} cm`, "Movimiento uniformemente desacelerado."],
      ["Umbral mínimo", `${f(read)} + ${f(brake, 1)} = ${f(read + brake, 1)} cm`],
    ],
    result: `El comportamiento de paro debe activarse a más de ${f(read + brake, 1)} cm.`,
    check: "Un umbral de 8 cm no alcanza; con 15 cm queda un margen de unos 5.7 cm para el error del sensor.",
    meaning: "La prioridad más alta debe dispararse con anticipación medida, no con un número elegido a ojo.",
    pitfall: "Probar el umbral a baja velocidad y competir más rápido.",
    variation: ["Si lees a 20 Hz, ¿qué umbral mínimo necesitas?", `${v / 20} + ${f(brake, 1)} = ${f(v / 20 + brake, 1)} cm.`],
    value: read + brake,
  });
}

export const WORKED_LINE_PERCEPCION: Record<string, WorkedEntry> = {
  "2.5-001": reflectance(),
  "2.5-002": tcrt(),
  "2.5-003": arrays(),
  "2.5-004": calibration(),
  "2.5-006": weightedPosition(),
  "2.5-008": colorSensor(),
  "2.5-009": gaps(),
  "2.5-010": obstacles(),
  "2.5-014": adaptiveSpeed(),
  "2.6-004": resolutionImg(),
  "2.6-005": fps(),
  "2.6-006": fov(),
  "2.6-007": focal(),
  "2.6-014": grayscale(),
  "2.6-020": convolution(),
  "2.6-024": edges(),
  "2.6-026": centroid(),
  "2.6-028": hough(),
  "2.6-029": lineError(),
  "2.6-031": homography(),
  "2.6-032": distortion(),
  "2.6-033": pinhole(),
  "2.7-002": fusion(),
  "2.7-003": bayesZone(),
  "2.7-005": precisionRecall(),
  "2.7-008": gripperServo(),
  "2.7-009": loadTip(),
  "2.7-011": priorities(),
};
