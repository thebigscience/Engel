/**
 * Ejemplos resueltos de visión para Rescue Line (2.6 y 2.7). Todos los cálculos se hacen
 * aquí con las fórmulas que muestra el texto; los valores de escena son ilustrativos. Los
 * ejemplos describen operaciones de OpenCV en Python, pero el resultado se calcula a mano:
 * la plataforma no ejecuta Python OpenCV.
 */
import { deg, ex, f, type WorkedEntry } from "./kit";

const ILUS = "Valores de escena ilustrativos: mide los de tu cámara y tu pista.";

function frameMemory(): WorkedEntry {
  const [w, h, ch, fps] = [640, 480, 3, 30];
  const bytes = w * h * ch;
  return ex({
    title: "Cuánta memoria ocupa un cuadro y un segundo de video",
    problem: `Una cámara entrega cuadros de ${w} × ${h} en color (3 canales de 8 bits) a ${fps} FPS. ¿Cuántos bytes tiene un cuadro y cuántos megabytes por segundo hay que procesar?`,
    context: "El tamaño del cuadro decide si la Raspberry Pi alcanza a procesar a tiempo.",
    given: [`${w} × ${h} píxeles`, `${ch} bytes por píxel`, `${fps} FPS`],
    unknown: "Bytes por cuadro y MB/s.",
    assumptions: ["Imagen sin comprimir en memoria, como la entrega cv2 (arreglo de NumPy)."],
    principle: "bytes = ancho·alto·canales ; flujo = bytes·FPS.",
    plan: "Multiplicar las dimensiones, luego por la tasa de cuadros.",
    steps: [
      ["Píxeles", `${w}·${h} = ${w * h}`],
      ["Bytes por cuadro", `${w * h}·${ch} = ${bytes} B ≈ ${f(bytes / 1024, 0)} KiB`],
      ["Flujo", `${bytes}·${fps} = ${bytes * fps} B/s ≈ ${f((bytes * fps) / 1e6, 1)} MB/s`],
    ],
    result: `Cada cuadro ocupa ${bytes} bytes (unos ${f(bytes / 1024, 0)} KiB) y hay que mover unos ${f((bytes * fps) / 1e6, 1)} MB por segundo.`,
    check: "Un cuadro en gris (1 canal) ocuparía un tercio; a 320 × 240, un cuarto de los píxeles.",
    meaning: "Bajar la resolución o pasar a gris antes de procesar libera tiempo para el resto del pipeline.",
    pitfall: "Olvidar los canales: un cuadro de color pesa el triple que uno en gris.",
    variation: ["A 320 × 240 en gris, ¿cuántos bytes por cuadro?", `${320 * 240} B.`],
    value: bytes,
  });
}

function hsv(): WorkedEntry {
  const [R, Gc, B] = [40, 160, 60];
  const mx = Math.max(R, Gc, B);
  const mn = Math.min(R, Gc, B);
  const d = mx - mn;
  const H = 60 * ((B - R) / d + 2);
  const S = (255 * d) / mx;
  return ex({
    title: "Convertir el verde de una marca a HSV de OpenCV",
    problem: `Un píxel de la marca verde vale (R, G, B) = (${R}, ${Gc}, ${B}). ¿Cuánto valen H, S y V en la escala de OpenCV (H de 0 a 179, S y V de 0 a 255)?`,
    context: "El tono H casi no cambia con la iluminación: por eso las marcas se segmentan en HSV.",
    given: [`R = ${R}, G = ${Gc}, B = ${B}`, "OpenCV: H = grados/2; S y V de 0 a 255"],
    unknown: "H, S y V.",
    assumptions: ["Píxel de 8 bits por canal.", ILUS],
    principle: "V = máx; S = (máx − mín)/máx; si el máximo es G, H = 60°·((B − R)/(máx − mín) + 2).",
    plan: "Hallar máximo y mínimo, calcular H en grados y pasar a la escala de OpenCV.",
    steps: [
      ["Máximo y mínimo", `máx = ${mx} (G), mín = ${mn}, diferencia = ${d}`],
      ["Tono", `60·((${B} − ${R})/${d} + 2) = ${f(H, 1)}° → H = ${f(H / 2, 0)}`],
      ["Saturación", `255·${d}/${mx} = ${f(S, 0)}`],
      ["Valor", `V = ${mx}`],
    ],
    result: `H = ${f(H / 2, 0)}, S = ${f(S, 0)}, V = ${mx}: un verde bien saturado.`,
    check: "El tono (130°) está entre el verde puro (120°) y el cian (180°), porque B es algo mayor que R.",
    meaning: "Un rango H de 45 a 75 con S > 80 tomaría este píxel y descartaría la pared blanca (S casi 0).",
    pitfall: "Usar el tono en grados (130) en cv2.inRange, que espera la mitad (65).",
    variation: ["Si el píxel se ve más oscuro, (20, 80, 30), ¿cambia H?", `No: H = ${f((60 * ((30 - 20) / 60 + 2)) / 2, 0)}; solo baja V a 80.`],
    value: H / 2,
  });
}

function roiTime(): WorkedEntry {
  const [W, H, rows, tFull] = [640, 480, 120, 24];
  const frac = rows / H;
  return ex({
    title: "Cuánto tiempo ahorra procesar solo la franja inferior",
    problem: `Procesar un cuadro completo de ${W} × ${H} tarda ${tFull} ms. Si solo se procesan las ${rows} filas inferiores, ¿cuántos píxeles quedan y cuánto tardaría?`,
    context: "La franja cercana basta para seguir la línea; el resto del cuadro solo gasta tiempo.",
    given: [`${W} × ${H}`, `ROI = ${rows} filas inferiores`, `t_completo = ${tFull} ms (medido, ilustrativo)`],
    unknown: "Píxeles de la ROI y tiempo estimado.",
    assumptions: ["El tiempo de proceso es proporcional al número de píxeles.", ILUS],
    principle: "t_ROI ≈ t_completo · (píxeles ROI / píxeles totales). En NumPy, img[H−rows:H, :] no copia datos.",
    plan: "Calcular la fracción de píxeles y escalar el tiempo.",
    steps: [
      ["Píxeles de la ROI", `${W}·${rows} = ${W * rows}`],
      ["Fracción", `${rows}/${H} = ${f(frac, 2)}`],
      ["Tiempo", `${tFull}·${f(frac, 2)} = ${f(tFull * frac, 1)} ms`],
    ],
    result: `La ROI tiene ${W * rows} píxeles y se procesaría en unos ${f(tFull * frac, 0)} ms en vez de ${tFull}.`,
    check: "Si la ROI fuera el cuadro entero, la fórmula devolvería el mismo tiempo.",
    meaning: `Pasar de ${tFull} a ${f(tFull * frac, 0)} ms permite subir de unos 40 a más de 100 cuadros por segundo de proceso, si la cámara los entrega.`,
    pitfall: "Medir el tiempo con la ROI pero incluir una copia (img[...].copy()) que vuelve a gastar memoria.",
    variation: ["Con 60 filas, ¿cuánto tardaría?", `${tFull}·60/${H} = ${f((tFull * 60) / H, 0)} ms.`],
    value: tFull * frac,
  });
}

function gaussian3(): WorkedEntry {
  const w = [Math.exp(-0.5), 1, Math.exp(-0.5)];
  const s = w[0]! + w[1]! + w[2]!;
  const k = w.map((x) => x / s);
  const px = [200, 40, 200];
  const out = k[0]! * px[0]! + k[1]! * px[1]! + k[2]! * px[2]!;
  return ex({
    title: "Suavizar un píxel ruidoso con un kernel gaussiano",
    problem: `Una fila del piso blanco tiene un píxel oscuro por ruido: (${px.join(", ")}). Con un kernel gaussiano de 3 valores y σ = 1, ¿cuánto vale el píxel central después del filtro?`,
    context: "Suavizar antes de binarizar evita que un píxel ruidoso aparezca como «línea».",
    given: [`Fila: ${px.join(", ")}`, "σ = 1 píxel", "Kernel de 3 valores (−1, 0, 1)"],
    unknown: "Valor filtrado del centro.",
    assumptions: ["Kernel truncado a 3 valores para hacerlo a mano; OpenCV usaría unos 6σ (7 valores) por defecto.", ILUS],
    principle: "Pesos ∝ e^(−x²/2σ²), normalizados para que sumen 1; el píxel filtrado es la suma ponderada.",
    plan: "Calcular los pesos, normalizarlos y aplicar la suma ponderada.",
    steps: [
      ["Pesos sin normalizar", `e^(−1/2) = ${f(w[0]!, 4)}, 1, ${f(w[2]!, 4)}`],
      ["Normalizados", `÷ ${f(s, 4)} → ${k.map((x) => f(x, 3)).join(", ")}`],
      ["Suma ponderada", `${f(k[0]!, 3)}·${px[0]} + ${f(k[1]!, 3)}·${px[1]} + ${f(k[2]!, 3)}·${px[2]} = ${f(out, 1)}`],
    ],
    result: `El píxel pasa de ${px[1]} a unos ${f(out, 0)}: con un umbral de 100 ya no se confunde con la línea.`,
    check: "Los pesos suman 1, así que una zona uniforme de 200 seguiría en 200 después del filtro.",
    meaning: "El mismo filtro también ensancha los bordes reales de la línea: por eso σ se mantiene pequeño.",
    pitfall: "No normalizar el kernel: la imagen entera se aclara u oscurece.",
    variation: ["Con la fila (200, 200, 200), ¿qué da el filtro?", "200: una zona uniforme no cambia."],
    value: out,
  });
}

function grayWorld(): WorkedEntry {
  const [mR, mG, mB] = [150, 120, 90];
  const g = [mG / mR, 1, mG / mB];
  const px = [180, 120, 60];
  const out = px.map((v, i) => v * g[i]!);
  return ex({
    title: "Balance de blancos por «mundo gris»",
    problem: `Bajo luz cálida, los promedios de la escena son R = ${mR}, G = ${mG}, B = ${mB}. Con el método de mundo gris (igualar al canal G), ¿qué ganancias se aplican y cómo queda el píxel (${px.join(", ")})?`,
    context: "Una luz cálida tiñe todo de naranja y mueve los colores fuera de los rangos calibrados.",
    given: [`Promedios: ${mR}, ${mG}, ${mB}`, `Píxel: (${px.join(", ")})`],
    unknown: "Ganancias por canal y píxel corregido.",
    assumptions: ["La escena, en promedio, es gris.", ILUS],
    principle: "Ganancia de cada canal = promedio de G / promedio del canal.",
    plan: "Calcular las tres ganancias y multiplicar cada canal del píxel.",
    steps: [
      ["Ganancias", `R: ${mG}/${mR} = ${f(g[0]!, 3)} ; G: 1 ; B: ${mG}/${mB} = ${f(g[2]!, 3)}`],
      ["Píxel corregido", `(${px[0]}·${f(g[0]!, 3)}, ${px[1]}, ${px[2]}·${f(g[2]!, 3)}) = (${out.map((v) => f(v, 0)).join(", ")})`],
    ],
    result: `Ganancias ${f(g[0]!, 2)}, 1 y ${f(g[2]!, 2)}; el píxel pasa a (${out.map((v) => f(v, 0)).join(", ")}).`,
    check: `Aplicadas a los promedios, las ganancias dan (${mG}, ${mG}, ${mG}): la escena queda neutra, como pide el método.`,
    meaning: "Si la escena está dominada por un color (mucha cinta verde), la suposición falla: por eso en el robot se fija el balance.",
    pitfall: "Dejar el balance automático de la cámara: cambia entre cuadros y descalibra los rangos de color.",
    variation: ["Con promedios (120, 120, 120), ¿qué ganancias resultan?", "1, 1 y 1: la escena ya es neutra."],
    value: out[0],
  });
}

function binarize(): WorkedEntry {
  const [line, floor, noise] = [35, 215, 25];
  const T = (line + floor) / 2;
  return ex({
    title: "Elegir el umbral de binarización con margen",
    problem: `En gris, la línea vale en promedio ${line} y el piso ${floor}, con ruido de ±${noise}. ¿Qué umbral deja más margen a los dos lados y cuánto margen queda?`,
    context: "Con THRESH_BINARY_INV, los píxeles más oscuros que el umbral quedan en 255 (línea).",
    given: [`Línea: ${line}`, `Piso: ${floor}`, `Ruido: ±${noise}`],
    unknown: "Umbral y margen restante.",
    assumptions: ["Iluminación uniforme.", ILUS],
    principle: "El punto medio entre las dos clases maximiza la distancia a ambas.",
    plan: "Promediar las dos clases y restar el ruido al margen.",
    steps: [
      ["Umbral", `(${line} + ${floor})/2 = ${T}`],
      ["Margen sin ruido", `${T} − ${line} = ${T - line}`],
      ["Margen con ruido", `${T - line} − ${noise} = ${T - line - noise}`],
    ],
    result: `Umbral ${T}; aun con el ruido quedan ${T - line - noise} niveles de margen a cada lado.`,
    check: `Un píxel de piso en el peor caso (${floor - noise}) sigue por encima de ${T}; uno de línea (${line + noise}), por debajo.`,
    meaning: "Si una sombra baja el piso a 120, queda por debajo del umbral y se marca como línea: ahí conviene el umbral adaptativo.",
    pitfall: "Elegir el umbral mirando un solo cuadro: con otra luz, la línea y el piso cambian.",
    variation: ["Si el piso baja a 160, ¿qué umbral conviene?", `(${line} + 160)/2 = ${f((line + 160) / 2, 1)}.`],
    value: T,
  });
}

function moments(): WorkedEntry {
  const pts: [number, number][] = [];
  for (let y = 4; y <= 7; y++) for (let x = 10; x <= 19; x++) pts.push([x, y]);
  const m00 = pts.length;
  const m10 = pts.reduce((a, [x]) => a + x, 0);
  const m01 = pts.reduce((a, [, y]) => a + y, 0);
  const cx = m10 / m00;
  const cy = m01 / m00;
  const mu20 = pts.reduce((a, [x]) => a + (x - cx) ** 2, 0);
  const mu02 = pts.reduce((a, [, y]) => a + (y - cy) ** 2, 0);
  const mu11 = pts.reduce((a, [x, y]) => a + (x - cx) * (y - cy), 0);
  const th = 0.5 * Math.atan2(2 * mu11, mu20 - mu02);
  return ex({
    title: "Centroide y orientación de una región con momentos",
    problem: "Una región binaria ocupa las columnas 10 a 19 y las filas 4 a 7. ¿Cuáles son su área, su centroide y su orientación?",
    context: "El centroide de la línea dice dónde está; la orientación, hacia dónde va.",
    given: ["x de 10 a 19 (10 columnas)", "y de 4 a 7 (4 filas)"],
    unknown: "m00, (cx, cy) y θ.",
    assumptions: ["Región rectangular para poder sumar a mano."],
    principle: "m00 = área; cx = m10/m00, cy = m01/m00; θ = ½·atan2(2μ11, μ20 − μ02).",
    plan: "Sumar momentos crudos, dividir para el centroide y usar los centrales para la orientación.",
    steps: [
      ["Área", `m00 = 10·4 = ${m00}`],
      ["Centroide", `m10 = ${m10}, m01 = ${m01} → (${f(cx, 1)}, ${f(cy, 1)})`],
      ["Momentos centrales", `μ20 = ${f(mu20, 1)}, μ02 = ${f(mu02, 1)}, μ11 = ${f(mu11, 1)}`],
      ["Orientación", `½·atan2(${f(2 * mu11, 1)}, ${f(mu20 - mu02, 1)}) = ${f(deg(th), 1)}°`],
    ],
    result: `Área ${m00} px, centroide (${f(cx, 1)}, ${f(cy, 1)}) y orientación ${f(deg(th), 0)}°: la región es horizontal.`,
    check: "El centroide cae en el centro geométrico del rectángulo, y μ20 > μ02 porque es más ancha que alta.",
    meaning: "En la pista, θ distinto de 0° indica que la línea se inclina: el robot debe girar antes de llegar.",
    pitfall: "Usar los momentos crudos en lugar de los centrales para la orientación: dependen de dónde está la región.",
    variation: ["Si la región fuera de 4 columnas por 10 filas, ¿qué orientación daría?", "90°: μ02 > μ20 y μ11 = 0."],
    value: cx,
  });
}

function extent(): WorkedEntry {
  const [area, bw, bh] = [1200, 40, 40];
  const e = area / (bw * bh);
  const dCircle = Math.abs(e - Math.PI / 4);
  const dSquare = Math.abs(e - 1);
  return ex({
    title: "¿Círculo o cuadrado? La extensión de un contorno",
    problem: `Un contorno tiene área ${area} px y su rectángulo envolvente mide ${bw} × ${bh} px. ¿Cuál es su extensión y a qué forma ideal se parece más?`,
    context: "La extensión (área / área del rectángulo envolvente) separa pelotas de cajas sin aprendizaje automático.",
    given: [`Área = ${area} px`, `Envolvente: ${bw} × ${bh} px`],
    unknown: "Extensión y forma más cercana.",
    assumptions: ["Contorno limpio, sin huecos.", ILUS],
    principle: "extensión = área/(w·h); círculo ideal π/4 ≈ 0.785; cuadrado ideal 1.",
    plan: "Calcular la extensión y compararla con las dos referencias.",
    steps: [
      ["Extensión", `${area}/(${bw}·${bh}) = ${f(e, 3)}`],
      ["Distancia al círculo", `|${f(e, 3)} − 0.785| = ${f(dCircle, 3)}`],
      ["Distancia al cuadrado", `|${f(e, 3)} − 1| = ${f(dSquare, 3)}`],
    ],
    result: `Extensión ${f(e, 2)}: más cerca del círculo que del cuadrado.`,
    check: "La extensión siempre está entre 0 y 1, porque la región cabe dentro de su rectángulo.",
    meaning: "Una pelota con una parte tapada baja de 0.785: conviene combinar la extensión con el número de vértices de approxPolyDP.",
    pitfall: "Usar el rectángulo rotado mínimo en lugar del envolvente recto: cambia las referencias.",
    variation: ["Con área 1580 y la misma envolvente, ¿qué forma sugiere?", `${f(1580 / 1600, 3)}: un cuadrado.`],
    value: e,
  });
}

function latencyWorst(): WorkedEntry {
  const [v, lat, fps] = [50, 80, 25];
  const frame = 1000 / fps;
  const d = (v * (lat + frame)) / 1000;
  return ex({
    title: "Avance a ciegas en el peor caso de latencia",
    problem: `El robot va a ${v} cm/s; desde que la cámara captura hasta que el motor responde pasan ${lat} ms, y la cámara da ${fps} FPS. ¿Cuánto avanza con información vieja en el peor caso?`,
    context: "Un cambio en la pista puede ocurrir justo después de capturar un cuadro: hay que esperar al siguiente.",
    given: [`v = ${v} cm/s`, `latencia = ${lat} ms`, `${fps} FPS`],
    unknown: "Distancia en el peor caso.",
    assumptions: ["Velocidad constante.", ILUS],
    principle: "d = v·(latencia + periodo de cuadro).",
    plan: "Calcular el periodo de cuadro, sumarlo a la latencia y multiplicar por v.",
    steps: [
      ["Periodo de cuadro", `1/${fps} s = ${f(frame, 0)} ms`],
      ["Tiempo total", `${lat} + ${f(frame, 0)} = ${f(lat + frame, 0)} ms`],
      ["Distancia", `${v}·${f((lat + frame) / 1000, 3)} = ${f(d, 1)} cm`],
    ],
    result: `En el peor caso avanza ${f(d, 1)} cm antes de reaccionar.`,
    check: "Si la latencia y el periodo fueran cero, la distancia sería cero; al duplicar v se duplica la distancia.",
    meaning: `Si una curva cerrada aparece a menos de ${f(d, 0)} cm, el robot ya va tarde: hay que bajar la velocidad o mirar más lejos.`,
    pitfall: "Contar solo el tiempo de proceso y olvidar la captura y el envío al motor.",
    variation: ["A 30 cm/s con la misma cámara, ¿cuánto avanza?", `${f((30 * (lat + frame)) / 1000, 1)} cm.`],
    value: d,
  });
}

function groundRows(): WorkedEntry {
  const [fpx, h] = [500, 12];
  const row = (Z: number) => (fpx * h) / Z;
  return ex({
    title: "Por qué el piso lejano se comprime en la imagen",
    problem: `Una cámara a ${h} cm del piso mira en horizontal, con focal de ${fpx} px. ¿A cuántos píxeles bajo el centro aparecen puntos del piso a 30, 60 y 90 cm? ¿Cuántos píxeles ocupa cada tramo de 30 cm?`,
    context: "Medir tamaños en la parte alta de la imagen subestima la pista: la perspectiva la comprime.",
    given: [`f = ${fpx} px`, `altura h = ${h} cm`, "Z = 30, 60 y 90 cm"],
    unknown: "Fila de cada punto y píxeles por tramo.",
    assumptions: ["Eje óptico paralelo al piso (en un robot real la cámara suele inclinarse y la fórmula cambia).", ILUS],
    principle: "Modelo pinhole: y = f·h/Z píxeles bajo el centro de la imagen.",
    plan: "Calcular y para cada distancia y restar filas consecutivas.",
    steps: [
      ["Z = 30 cm", `${fpx}·${h}/30 = ${f(row(30), 1)} px`],
      ["Z = 60 cm", `${fpx}·${h}/60 = ${f(row(60), 1)} px`],
      ["Z = 90 cm", `${fpx}·${h}/90 = ${f(row(90), 1)} px`],
      ["Tramos", `30–60 cm: ${f(row(30) - row(60), 1)} px ; 60–90 cm: ${f(row(60) - row(90), 1)} px`],
    ],
    result: `El primer tramo de 30 cm ocupa ${f(row(30) - row(60), 0)} px y el segundo solo ${f(row(60) - row(90), 0)} px.`,
    check: "Al alejarse Z, y tiende a 0: los puntos muy lejanos se acercan al horizonte (centro de la imagen).",
    meaning: "Para medir distancias en el piso hay que deshacer la perspectiva (homografía) o medir solo en la zona cercana.",
    pitfall: "Suponer que cada píxel vale lo mismo en toda la imagen.",
    variation: ["Si la cámara sube a 18 cm, ¿dónde aparece el punto a 60 cm?", `${fpx}·18/60 = ${f((fpx * 18) / 60, 0)} px.`],
    value: row(30) - row(60),
  });
}

function pinholeDistance(): WorkedEntry {
  const [fpx, H, h] = [600, 4, 32];
  const Z = (fpx * H) / h;
  const zLo = (fpx * H) / (h + 1);
  const zHi = (fpx * H) / (h - 1);
  return ex({
    title: "Distancia a una pelota y su error por un píxel",
    problem: `Una pelota de ${H} cm mide ${h} px de alto en una cámara con f = ${fpx} px. ¿A qué distancia está? ¿Cuánto cambia la estimación si el tamaño medido se equivoca en ±1 px?`,
    context: "El tamaño aparente basta para acercarse; al final conviene confirmar con un sensor de distancia.",
    given: [`f = ${fpx} px`, `H = ${H} cm (tamaño real conocido)`, `h = ${h} px`],
    unknown: "Z y su intervalo con ±1 px.",
    assumptions: ["Pelota completa en la imagen, sin distorsión de lente.", ILUS],
    principle: "Z = f·H/h (modelo pinhole).",
    plan: "Calcular Z y repetir con h + 1 y h − 1.",
    steps: [
      ["Distancia", `${fpx}·${H}/${h} = ${f(Z, 1)} cm`],
      ["Con h + 1", `${fpx}·${H}/${h + 1} = ${f(zLo, 1)} cm`],
      ["Con h − 1", `${fpx}·${H}/${h - 1} = ${f(zHi, 1)} cm`],
    ],
    result: `La pelota está a unos ${f(Z, 0)} cm; un píxel de error la mueve entre ${f(zLo, 0)} y ${f(zHi, 0)} cm.`,
    check: "Unidades: px·cm/px = cm. Cuanto más pequeña se ve, más lejos está, como debe ser.",
    meaning: "Lejos, la pelota mide pocos píxeles y el error relativo crece: la estimación sirve para orientar, no para tomarla.",
    pitfall: "Usar el ancho de la caja envolvente cuando la pelota está cortada por el borde de la imagen.",
    variation: ["Si mide 60 px, ¿a qué distancia está?", `${fpx}·${H}/60 = ${f((fpx * H) / 60, 0)} cm.`],
    value: Z,
  });
}

export const WORKED_LINE_VISION: Record<string, WorkedEntry> = {
  "2.6-003": frameMemory(),
  "2.6-012": hsv(),
  "2.6-019": roiTime(),
  "2.6-021": gaussian3(),
  "2.6-009": grayWorld(),
  "2.6-016": binarize(),
  "2.6-027": moments(),
  "2.6-036": extent(),
  "2.6-038": latencyWorst(),
  "2.6-030": groundRows(),
  "2.7-006": pinholeDistance(),
};
