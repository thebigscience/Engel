/**
 * Ejemplos resueltos de Rescue Line: visión por computadora (2.6) y autonomía (2.7), segunda
 * tanda. Las operaciones de imagen se calculan con las funciones de simulators/models/vision.ts
 * (las mismas fórmulas que documenta OpenCV, con pruebas en tests/unit) sobre imágenes tan
 * pequeñas que se pueden mostrar completas. Los tiempos y parámetros de cámara que no vienen de
 * una hoja de datos se marcan como ilustrativos.
 */
import { adaptiveDark, components, contourMask, morph, otsu, rgbToHsv, rgbToLab, thresholdDark, type Img } from "@/simulators/models/vision";
import { deg, ex, f, rad, type WorkedEntry } from "./kit";

const ILUS = "Valores ilustrativos: mide los de tu robot y tu cámara.";

const row = (d: number[]): Img => ({ w: d.length, h: 1, c: 1, d });
const grid = (rows: string[]): Img => ({ w: rows[0]!.length, h: rows.length, c: 1, d: rows.join("").split("").map((ch) => (ch === "#" ? 1 : 0)) });
const draw = (m: Img) => Array.from({ length: m.h }, (_, y) => m.d.slice(y * m.w, (y + 1) * m.w).map((v) => (v ? "#" : "·")).join("")).join(" / ");
const count = (m: Img) => m.d.reduce((a, b) => a + (b ? 1 : 0), 0);

/* ---------- 2.6 Visión ---------- */

function pipelineRow(): WorkedEntry {
  const px = [200, 198, 60, 55, 58, 201, 199, 203];
  const T = 128;
  const mask = thresholdDark(row(px), T).d;
  const on = mask.map((v, i) => (v ? i : -1)).filter((i) => i >= 0);
  const cx = on.reduce((a, b) => a + b, 0) / on.length;
  const center = (px.length - 1) / 2;
  const mmPerPx = 2;
  const err = (cx - center) * mmPerPx;
  return ex({
    title: "De una fila de píxeles a un error para el control",
    problem: `La fila inferior de una imagen en gris (8 píxeles) es [${px.join(", ")}]. Con umbral ${T}, ¿dónde está la línea y qué error recibe el control si cada píxel equivale a ${mmPerPx} mm en el piso?`,
    context: "Ver es transformar una matriz de números, etapa por etapa, hasta un solo dato útil.",
    given: [`Fila: [${px.join(", ")}]`, `Umbral: ${T} (oscuro = línea)`, `Escala: ${mmPerPx} mm por píxel`, "Centro de la imagen: entre los píxeles 3 y 4"],
    unknown: "Centroide de la línea y error en mm.",
    assumptions: ["Una sola fila basta para el ejemplo; el robot usa una franja de varias filas.", ILUS],
    principle: "Capturar → preprocesar → segmentar (umbral) → medir (centroide) → decidir.",
    plan: "Umbralizar, promediar las posiciones marcadas y restar el centro.",
    steps: [
      ["Segmentar", `gris < ${T} → [${mask.join(", ")}]`],
      ["Medir", `centroide = (${on.join(" + ")}) / ${on.length} = ${f(cx, 2)}`],
      ["Error en píxeles", `${f(cx, 2)} − ${f(center, 1)} = ${f(cx - center, 2)} px`],
      ["Error en mm", `${f(cx - center, 2)} × ${mmPerPx} = ${f(err, 1)} mm`],
    ],
    result: `La línea está centrada en el píxel ${f(cx, 2)}; el control recibe ${f(err, 1)} mm (la línea está un poco a la izquierda).`,
    check: `Los tres píxeles oscuros (${on.map((i) => px[i]).join(", ")}) están muy por debajo de ${T}; los claros, muy por encima: el umbral no es delicado aquí.`,
    meaning: "Cada etapa reduce datos: 8 números → 3 posiciones → 1 error. Con una cámara son 76 800 píxeles por cuadro.",
    pitfall: "Medir en la imagen completa: lo que está lejos (arriba) no es donde está el robot ahora.",
    variation: ["Si la fila fuera [200, 60, 55, 199, …] con la línea en 1 y 2, ¿qué error en mm?", `centroide 1.5 → (1.5 − 3.5) × ${mmPerPx} = −4 mm.`],
    value: err,
  });
}

function bayerCount(): WorkedEntry {
  const [w, h] = [320, 240];
  const n = w * h;
  return ex({
    title: "Cuántos sensores de cada color tiene la cámara",
    problem: `Un sensor de ${w} × ${h} fotositos tiene filtro de Bayer RGGB. ¿Cuántos fotositos miden rojo, verde y azul? ¿Cuántos valores inventa el demosaicing y cuánto ocupa el cuadro final en RGB de 8 bits?`,
    context: "Cada fotosito mide un solo color; los otros dos de cada píxel se interpolan con los vecinos.",
    given: [`${w} × ${h} = ${n} fotositos`, "Patrón RGGB: en cada bloque de 2 × 2 hay 1 rojo, 2 verdes y 1 azul"],
    unknown: "Fotositos por color, valores interpolados y bytes del cuadro.",
    assumptions: ["Resolución de salida igual a la del sensor."],
    principle: "El verde se repite dos veces porque el ojo es más sensible a él; el demosaicing completa 2 de los 3 canales en cada píxel.",
    plan: "Contar bloques de 2 × 2 y repartir.",
    steps: [
      ["Bloques", `${n} / 4 = ${n / 4}`],
      ["Por color", `rojo ${n / 4}, verde ${n / 2}, azul ${n / 4}`],
      ["Interpolados", `2 de 3 canales por píxel → ${2 * n} valores`],
      ["Cuadro RGB", `${n} × 3 bytes = ${3 * n} bytes`],
    ],
    result: `${n / 4} rojos, ${n / 2} verdes, ${n / 4} azules; el demosaicing estima ${2 * n} valores y el cuadro ocupa ${3 * n} bytes.`,
    check: `${n / 4} + ${n / 2} + ${n / 4} = ${n}: cada fotosito mide exactamente un color.`,
    meaning: "Dos tercios del color son estimados: los bordes finos (como el de la línea) pueden mostrar franjas de color falso.",
    pitfall: "Pensar que cada píxel midió sus tres colores.",
    variation: ["¿Y a 640 × 480?", `${(640 * 480) / 4} rojos, ${(640 * 480) / 2} verdes; ${640 * 480 * 3} bytes por cuadro.`],
    value: 3 * n,
  });
}

function exposureClip(): WorkedEntry {
  const [line, floor, max] = [120, 600, 1023];
  const at = (ev: number) => [Math.min(max, line * 2 ** ev), Math.min(max, floor * 2 ** ev)] as const;
  const rows = [0, 1, 2, 3].map((ev) => {
    const [l, fl] = at(ev);
    return [`+${ev} EV`, `línea ${l}, piso ${fl}${fl === max ? " (saturado)" : ""}; contraste piso/línea = ${f(fl / l, 2)}`] as [string, string];
  });
  return ex({
    title: "La lámpara que borra la línea",
    problem: `Con la exposición calibrada, el sensor (10 bits, lineal) lee ${line} en la línea y ${floor} en el piso. Bajo una lámpara, la luz equivale a +1, +2 y +3 EV. ¿Qué lecturas quedan y qué pasa con el contraste?`,
    context: "Cada EV duplica la luz; el sensor no puede pasar de su máximo y los píxeles saturados dejan de distinguirse.",
    given: [`Línea: ${line}, piso: ${floor} a 0 EV`, `Máximo del sensor: ${max}`, "+1 EV = ×2 de luz"],
    unknown: "Lecturas y contraste a cada exposición.",
    assumptions: ["Valores en bruto del sensor, antes de la corrección gamma.", ILUS],
    principle: "lectura = min(máximo, lectura₀ · 2^EV).",
    plan: "Duplicar por cada EV, recortar al máximo y comparar piso contra línea.",
    steps: rows,
    result: `A +3 EV la línea lee ${at(3)[0]} y el piso ${at(3)[1]}: contraste ${f(at(3)[1] / at(3)[0], 2)}, la línea casi desaparece.`,
    check: `A 0 EV el contraste es ${floor} / ${line} = ${f(floor / line, 1)}; la luz extra no lo mejora porque el piso ya no puede crecer.`,
    meaning: "En el robot se fija la exposición (y la ganancia) en un valor que no sature el piso en la zona más iluminada de la pista.",
    pitfall: "Dejar la exposición automática: cambia cuadro a cuadro y el umbral calibrado deja de servir.",
    variation: ["A −1 EV, ¿qué lecturas quedan?", `línea ${line / 2}, piso ${floor / 2}: contraste igual, pero con menos señal frente al ruido.`],
    value: at(3)[1] / at(3)[0],
  });
}

function arrayShapes(): WorkedEntry {
  const [h, w, ch] = [240, 320, 3];
  const [r0, r1] = [180, 240];
  const wrap = (250 + 10) % 256;
  return ex({
    title: "Forma, recorte y desbordamiento de una imagen en NumPy",
    problem: `img.shape es (${h}, ${w}, ${ch}) y img.dtype es uint8. ¿Cuántos bytes ocupa? ¿Qué forma tiene franja = img[${r0}:${r1}, :]? ¿Qué da 250 + 10 en uint8, y qué da cv2.add?`,
    context: "Una imagen en Python es una matriz: filas (alto), columnas (ancho) y canales.",
    given: [`shape = (${h}, ${w}, ${ch})`, "uint8: enteros de 0 a 255", `Recorte: filas ${r0} a ${r1 - 1}`],
    unknown: "Bytes, forma del recorte y resultado de la suma.",
    assumptions: ["NumPy suma uint8 con aritmética módulo 256; cv2.add satura en 255."],
    principle: "bytes = alto × ancho × canales × 1 byte; un recorte a:b toma b − a filas.",
    plan: "Multiplicar dimensiones, restar índices y aplicar ambas reglas de suma.",
    steps: [
      ["Bytes", `${h} × ${w} × ${ch} = ${h * w * ch}`],
      ["Recorte", `${r1} − ${r0} = ${r1 - r0} filas → (${r1 - r0}, ${w}, ${ch}), ${(r1 - r0) * w * ch} bytes`],
      ["NumPy", `(250 + 10) mod 256 = ${wrap}`],
      ["cv2.add", "min(255, 260) = 255"],
    ],
    result: `La imagen ocupa ${h * w * ch} bytes; la franja inferior es (${r1 - r0}, ${w}, ${ch}); NumPy da ${wrap} y cv2.add da 255.`,
    check: `La franja es ${f(((r1 - r0) / h) * 100, 1)} % de la imagen: procesarla en vez de la imagen completa ahorra ese factor.`,
    meaning: "El primer índice es la fila (y), el segundo la columna (x): img[y, x], al revés que en una gráfica.",
    pitfall: "Aclarar una imagen con img + 10: los píxeles casi blancos se vuelven casi negros.",
    variation: ["¿Qué forma tiene img[:, 0:160]?", `(${h}, 160, ${ch}): la mitad izquierda.`],
    value: h * w * ch,
  });
}

function bgrSwap(): WorkedEntry {
  const bgr = [0, 140, 255] as const;
  const [hT] = rgbToHsv(bgr[2], bgr[1], bgr[0]);
  const [hW] = rgbToHsv(bgr[0], bgr[1], bgr[2]);
  return ex({
    title: "La pelota naranja que se ve azul",
    problem: `OpenCV lee un píxel de la pelota como (${bgr.join(", ")}). Si lo muestras con una librería que espera RGB sin convertir, ¿qué color aparece? ¿Qué tono (H) obtienes con y sin cv2.cvtColor(img, cv2.COLOR_BGR2RGB)?`,
    context: "OpenCV guarda los canales en orden BGR; casi todas las demás librerías, en RGB.",
    given: [`Píxel leído por OpenCV: (B, G, R) = (${bgr.join(", ")})`],
    unknown: "Color mostrado y tono en cada caso.",
    assumptions: ["Tono en grados de 0 a 360 (OpenCV guarda H/2 en uint8)."],
    principle: "Convertir intercambia el primer y el tercer canal; el tono depende de qué canal es el mayor.",
    plan: "Leer el píxel en ambos órdenes y calcular el tono.",
    steps: [
      ["Bien leído (RGB)", `(${bgr[2]}, ${bgr[1]}, ${bgr[0]}) → H = ${f(hT, 1)}°: naranja`],
      ["Mal leído", `(${bgr[0]}, ${bgr[1]}, ${bgr[2]}) como RGB → H = ${f(hW, 1)}°: azul`],
    ],
    result: `Sin convertir, la pelota naranja (${f(hT, 0)}°) se ve azul (${f(hW, 0)}°); un filtro de color de naranja no la encontraría.`,
    check: `Intercambiar R y B lleva el tono H a 240° − H: 240 − ${f(hT, 1)} = ${f(hW, 1)}°. El verde (canal central) no cambia.`,
    meaning: "Convierte una vez, justo al leer o justo al mostrar, y anótalo en el código.",
    pitfall: "Convertir dos veces: el error se cancela en la pantalla, pero los umbrales quedan calibrados en el orden equivocado.",
    variation: ["¿Cómo guarda OpenCV un rojo puro RGB (255, 0, 0)?", "(0, 0, 255)."],
  });
}

function labShadow(): WorkedEntry {
  const lit = [40, 160, 70] as const;
  const dark = [20, 80, 35] as const;
  const L1 = rgbToLab(...lit);
  const L2 = rgbToLab(...dark);
  const dRgb = Math.hypot(lit[0] - dark[0], lit[1] - dark[1], lit[2] - dark[2]);
  const dAb = Math.hypot(L1[1] - L2[1], L1[2] - L2[2]);
  const dL = Math.abs(L1[0] - L2[0]);
  return ex({
    title: "La marca verde en la sombra, en RGB y en CIELAB",
    problem: `La marca verde lee (${lit.join(", ")}) con luz y (${dark.join(", ")}) en sombra. ¿Cuánto se separan en RGB? ¿Y en CIELAB, separando el brillo (L*) del color (a*, b*)?`,
    context: "Una sombra cambia sobre todo el brillo; en RGB eso mueve los tres canales a la vez.",
    given: [`Con luz: RGB (${lit.join(", ")})`, `En sombra: RGB (${dark.join(", ")})`, "Conversión sRGB (D65) → CIELAB"],
    unknown: "Distancia RGB, cambio de L* y distancia en (a*, b*).",
    assumptions: ["Píxeles en sRGB; iluminante D65."],
    principle: "CIELAB separa la luminosidad L* de los ejes de color a* (verde–rojo) y b* (azul–amarillo).",
    plan: "Convertir ambos colores y comparar las distancias.",
    steps: [
      ["Con luz", `L* = ${f(L1[0], 1)}, a* = ${f(L1[1], 1)}, b* = ${f(L1[2], 1)}`],
      ["En sombra", `L* = ${f(L2[0], 1)}, a* = ${f(L2[1], 1)}, b* = ${f(L2[2], 1)}`],
      ["Distancia RGB", `${f(dRgb, 1)}`],
      ["Cambio de brillo", `|ΔL*| = ${f(dL, 1)}`],
      ["Distancia de color", `√(Δa*² + Δb*²) = ${f(dAb, 1)}`],
    ],
    result: `En RGB se separan ${f(dRgb, 1)}; en CIELAB el brillo cambia ${f(dL, 1)} y el color ${f(dAb, 1)}. Los dos siguen teniendo a* claramente negativo: verde.`,
    check: `a* es negativo en ambos (${f(L1[1], 0)} y ${f(L2[1], 0)}), como corresponde a un verde.`,
    meaning: "Clasificar por el signo y tamaño de a* tolera mejor la sombra que un rango en RGB; la separación no es perfecta porque la sombra también reduce la saturación aparente.",
    pitfall: "Calibrar el rango de verde solo con luz: en la sombra los tres canales RGB salen del rango.",
    variation: ["¿Qué signo de a* esperas en una zona roja?", "Positivo."],
    value: dAb,
  });
}

function otsuSmall(): WorkedEntry {
  const px = [30, 35, 40, 38, 200, 210, 205, 198, 202, 207, 195, 212];
  const img = row(px);
  const T = otsu(img);
  const dark = px.filter((v) => v <= T);
  const light = px.filter((v) => v > T);
  const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length;
  const [wB, wF] = [dark.length / px.length, light.length / px.length];
  const between = wB * wF * (mean(dark) - mean(light)) ** 2;
  return ex({
    title: "El umbral de Otsu en doce píxeles",
    problem: `Una franja de la pista tiene grises [${px.join(", ")}]. ¿Qué umbral elige Otsu y por qué?`,
    context: "Con un histograma de dos montañas (línea y piso), Otsu busca el corte que más separa las dos clases.",
    given: [`Píxeles: [${px.join(", ")}]`],
    unknown: "Umbral T y varianza entre clases.",
    assumptions: ["Clase oscura: valores ≤ T."],
    principle: "Otsu maximiza σ²_B = w₀·w₁·(μ₀ − μ₁)².",
    plan: "Probar cada umbral y quedarse con el de mayor varianza entre clases.",
    steps: [
      ["Umbral elegido", `T = ${T}`],
      ["Clases", `oscura ${dark.length} píxeles (μ₀ = ${f(mean(dark), 2)}), clara ${light.length} (μ₁ = ${f(mean(light), 2)})`],
      ["Varianza entre clases", `${f(wB, 3)} × ${f(wF, 3)} × (${f(mean(dark), 2)} − ${f(mean(light), 2)})² = ${f(between, 1)}`],
    ],
    result: `Otsu elige T = ${T}: separa los ${dark.length} píxeles de línea de los ${light.length} de piso.`,
    check: `Cualquier T entre ${Math.max(...dark)} y ${Math.min(...light) - 1} da las mismas dos clases; Otsu devuelve el primero de ese intervalo.`,
    meaning: "Sin sombra, Otsu evita calibrar a mano. Con una sombra el histograma deja de tener dos montañas y conviene el umbral adaptativo.",
    pitfall: "Usar Otsu en una franja sin línea: siempre devuelve algún umbral y parte el piso en dos.",
    variation: ["Si agregas cuatro píxeles de sombra de 120, ¿sigue habiendo dos montañas limpias?", "No: aparece una tercera y el corte de Otsu puede caer entre sombra y piso."],
    value: T,
  });
}

function adaptiveRow(): WorkedEntry {
  const px = [220, 218, 215, 140, 135, 212, 170, 160, 150, 70, 65, 140, 130, 120, 115];
  const lineAt = [3, 4, 9, 10];
  const fixed = thresholdDark(row(px), 128).d;
  const [block, C] = [5, 15];
  const adapt = adaptiveDark(row(px), block, C).d;
  const errs = (m: number[]) => m.filter((v, i) => (v === 1) !== lineAt.includes(i)).length;
  return ex({
    title: "Umbral fijo contra adaptativo bajo una sombra",
    problem: `Una fila de ${px.length} píxeles cruza dos tramos de línea (posiciones ${lineAt.join(", ")}); de la posición 6 en adelante hay sombra. Compara un umbral fijo de 128 con uno adaptativo (bloque ${block}, C = ${C}).`,
    context: "Con sombra, el piso oscuro cae por debajo de un umbral fijo; el adaptativo compara cada píxel con su vecindario.",
    given: [`Fila: [${px.join(", ")}]`, `Línea real en ${lineAt.join(", ")}`, `Adaptativo: T(x) = media de ${block} vecinos − ${C}`],
    unknown: "Píxeles mal clasificados por cada método.",
    assumptions: ["Una fila; en la imagen el bloque es de b × b."],
    principle: "Marcado si gris(x) < media local − C.",
    plan: "Aplicar ambos umbrales y comparar con la línea real.",
    steps: [
      ["Fijo (< 128)", `[${fixed.join("")}] → ${errs(fixed)} errores`],
      ["Adaptativo", `[${adapt.join("")}] → ${errs(adapt)} errores`],
    ],
    result: `El fijo comete ${errs(fixed)} errores y el adaptativo ${errs(adapt)}.`,
    check: `Ningún umbral fijo sirve: para marcar la línea con luz (${px[3]}, ${px[4]}) hace falta T > ${px[3]}, y entonces el piso en sombra (${px.slice(11).join(", ")}) también queda marcado.`,
    meaning: "El adaptativo sigue a la iluminación local; C evita marcar el ruido de zonas uniformes.",
    pitfall: "Usar C = 0: en una zona lisa, la mitad de los píxeles queda por debajo de su propia media.",
    variation: ["Con C = 0, ¿qué riesgo aparece en el piso uniforme?", "Píxeles sueltos marcados por el ruido."],
    value: errs(adapt),
  });
}

function greenMask(): WorkedEntry {
  const pix: [number, number, number][] = [
    [235, 235, 230],
    [30, 30, 30],
    [40, 170, 60],
    [50, 150, 70],
    [200, 60, 50],
    [60, 160, 150],
    [35, 120, 45],
    [240, 240, 240],
  ];
  const ok = pix.map(([r, g, b]) => {
    const [h, s, v] = rgbToHsv(r, g, b);
    return h >= 90 && h <= 150 && s >= 0.4 && v >= 0.25;
  });
  return ex({
    title: "Una máscara para la marca verde",
    problem: "Ocho píxeles de muestra (piso, línea, verdes, rojo, turquesa). Con cv2.inRange en HSV, tono de 90° a 150°, saturación ≥ 40 % y valor ≥ 25 %, ¿cuáles entran en la máscara?",
    context: "Una máscara es 1 donde se cumple la condición y 0 donde no; contar sus unos mide el tamaño de la marca.",
    given: pix.map((p, i) => `P${i + 1}: RGB (${p.join(", ")})`),
    unknown: "Valor de la máscara en cada píxel.",
    assumptions: ["Tono en grados; en OpenCV el rango sería 45 a 75 (H/2)."],
    principle: "inRange: 1 si todos los canales están dentro de su rango.",
    plan: "Convertir cada píxel a HSV y aplicar los tres rangos.",
    steps: pix.map((p, i) => {
      const [h, s, v] = rgbToHsv(...p);
      return [`P${i + 1}`, `H = ${f(h, 0)}°, S = ${f(s * 100, 0)} %, V = ${f(v * 100, 0)} % → ${ok[i] ? 1 : 0}`] as [string, string];
    }),
    result: `Entran ${ok.filter(Boolean).length} píxeles: ${ok.map((o, i) => (o ? `P${i + 1}` : "")).filter(Boolean).join(", ")}.`,
    check: "El piso y la línea tienen saturación casi nula: quedan fuera aunque su tono calculado sea cualquiera.",
    meaning: "bitwise_and(img, img, mask=verde) deja visibles solo esos píxeles; el área de la máscara dice si la marca es completa.",
    pitfall: "Filtrar solo por tono: el gris del piso tiene un tono numérico sin sentido y puede caer en el rango.",
    variation: [`El turquesa P6 tiene H = ${f(rgbToHsv(...pix[5]!)[0], 0)}°. ¿Qué cambia si amplías el tono hasta 180°?`, "Entraría en la máscara: el rango debe medirse con muestras reales."],
    value: ok.filter(Boolean).length,
  });
}

function erosionTrace(): WorkedEntry {
  const m = grid(["·········", "··###····", "··###··#·", "··###····", "·####····", "··###····", "·········"]);
  const e = morph(m, "erode", 1);
  const before = components(m);
  const after = components(e);
  return ex({
    title: "Una erosión quita el ruido y adelgaza la línea",
    problem: "La máscara (9 × 7, # = 1) tiene una línea de 3 píxeles de ancho, un punto suelto y un pixel pegado a la línea. Aplica una erosión con elemento 3 × 3.",
    context: "La erosión deja un 1 solo donde todos los vecinos del elemento son 1: borra lo más delgado que el elemento.",
    given: [`Máscara: ${draw(m)}`, "Elemento estructurante 3 × 3"],
    unknown: "Máscara erosionada, regiones y píxeles antes y después.",
    assumptions: ["Fuera de la imagen no se erosiona (como en el laboratorio)."],
    principle: "erosión(x, y) = 1 solo si toda la vecindad 3 × 3 es 1.",
    plan: "Aplicar la regla en cada píxel y contar regiones.",
    steps: [
      ["Antes", `${count(m)} píxeles en ${before.length} regiones`],
      ["Erosión", `${draw(e)}`],
      ["Después", `${count(e)} píxeles en ${after.length} región`],
    ],
    result: `El punto suelto y el pixel pegado desaparecen, pero la línea pasa de 3 píxeles de ancho a 1.`,
    check: "Una región de 1 o 2 píxeles de ancho no puede contener una vecindad 3 × 3 completa: siempre desaparece.",
    meaning: "Por eso la erosión casi nunca va sola: seguida de una dilatación (apertura) recupera el ancho.",
    pitfall: "Erosionar dos veces una línea de 3 píxeles: desaparece la línea.",
    variation: ["¿Cuántos píxeles de ancho deja una erosión en una línea de 5?", "3."],
    value: count(e),
  });
}

function closingGap(): WorkedEntry {
  const m = grid(["·········", "···##····", "···##····", "·········", "···##····", "···##····", "·········"]);
  const closed = morph(morph(m, "dilate", 1), "erode", 1);
  return ex({
    title: "Cerrar el hueco que dejó el umbral",
    problem: "Un reflejo partió la línea: la máscara tiene dos tramos de 2 píxeles de ancho separados por una fila vacía. Aplica un cierre (dilatación y luego erosión, 3 × 3).",
    context: "Para el control, una línea partida parece dos objetos; el cierre rellena huecos más angostos que el elemento.",
    given: [`Máscara: ${draw(m)}`, "Cierre = dilatación + erosión, elemento 3 × 3"],
    unknown: "Regiones antes y después del cierre.",
    assumptions: ["Fuera de la imagen no se erosiona."],
    principle: "La dilatación une regiones cercanas; la erosión devuelve el ancho original.",
    plan: "Dilatar, erosionar y contar regiones.",
    steps: [
      ["Antes", `${components(m).length} regiones`],
      ["Dilatación", draw(morph(m, "dilate", 1))],
      ["Erosión", draw(closed)],
      ["Después", `${components(closed).length} región de ${count(closed)} píxeles`],
    ],
    result: `El cierre une los dos tramos en ${components(closed).length} región; la línea conserva su ancho de 2 píxeles.`,
    check: "La fila que era hueco ahora tiene 2 píxeles marcados en las mismas columnas que la línea.",
    meaning: "Apertura limpia puntos; cierre rellena huecos. El orden de las operaciones cambia el resultado.",
    pitfall: "Usar apertura para un hueco: lo agranda.",
    variation: ["¿Cerraría un hueco de 3 filas con elemento 3 × 3?", "No: la dilatación crece 1 píxel por lado y solo une huecos de hasta 2."],
    value: components(closed).length,
  });
}

function contourMeasure(): WorkedEntry {
  const m = grid(["··········", "·####·····", "·####··##·", "·####··##·", "·####·····", "··········"]);
  const comps = components(m);
  const edge = contourMask(m);
  return ex({
    title: "Medir regiones con sus contornos",
    problem: "La máscara tiene dos regiones oscuras. Para cada una, calcula área, píxeles de contorno y centroide; ¿cuál puede ser la línea y cuál un objeto pequeño?",
    context: "Un contorno pertenece a una región y es cerrado: se puede medir. Un mapa de bordes solo dice dónde cambia la intensidad.",
    given: [`Máscara: ${draw(m)}`],
    unknown: "Área, contorno y centroide de cada región.",
    assumptions: ["Centroide medido en el centro de los píxeles (x + 0.5, y + 0.5)."],
    principle: "Área = píxeles de la región; contorno = píxeles con un vecino de fondo; centroide = promedio de posiciones.",
    plan: "Separar regiones y medir cada una.",
    steps: comps.map((c, i) => [`Región ${i + 1}`, `área ${c.area}, contorno ${c.perimeter}, centroide (${f(c.cx, 2)}, ${f(c.cy, 2)})`] as [string, string]),
    result: `La región grande (${comps[0]!.area} px) es candidata a línea; la pequeña (${comps[1]!.area} px) se descarta con un área mínima.`,
    check: `Los contornos suman ${count(edge)} píxeles, igual que ${comps.map((c) => c.perimeter).join(" + ")}.`,
    meaning: "Filtrar por área y forma (ancho, orientación) elimina regiones que no son la línea.",
    pitfall: "Tomar el centroide de toda la máscara: mezcla la línea con cualquier mancha.",
    variation: ["En la región de 4 × 4, ¿cuántos píxeles son interiores?", `${comps[0]!.area - comps[0]!.perimeter}.`],
    value: comps[0]!.area,
  });
}

function vectorize(): WorkedEntry {
  const px = 320 * 240;
  const perIter = 1;
  const loopMs = (px * perIter) / 1000;
  const budget = 1000 / 30;
  return ex({
    title: "Por qué no recorrer los píxeles con un for de Python",
    problem: `Un umbral escrito con dos for de Python recorre los ${px} píxeles de un cuadro de 320 × 240. Si cada vuelta del bucle tarda del orden de ${perIter} µs, ¿cuánto tarda el cuadro? ¿Cabe en el presupuesto de 30 FPS?`,
    context: "Las funciones de OpenCV y NumPy hacen el mismo recorrido en código compilado.",
    given: [`${px} píxeles`, `~${perIter} µs por vuelta de Python (orden de magnitud; mídelo con time.perf_counter)`, "Objetivo: 30 FPS"],
    unknown: "Tiempo del bucle y presupuesto por cuadro.",
    assumptions: [ILUS],
    principle: "tiempo = vueltas × tiempo por vuelta; presupuesto = 1000 / FPS ms.",
    plan: "Calcular ambos tiempos y compararlos.",
    steps: [
      ["Bucle de Python", `${px} × ${perIter} µs = ${f(loopMs, 1)} ms`],
      ["Presupuesto", `1000 / 30 = ${f(budget, 1)} ms por cuadro`],
      ["Comparación", `${f(loopMs, 1)} / ${f(budget, 1)} = ${f(loopMs / budget, 1)} veces el presupuesto`],
    ],
    result: `Solo el umbral tardaría unos ${f(loopMs, 0)} ms: ${f(loopMs / budget, 1)} veces más de lo que hay para todo el cuadro.`,
    check: `A ${f(loopMs, 0)} ms por cuadro, el programa no pasa de ${f(1000 / loopMs, 0)} FPS aunque no haga nada más.`,
    meaning: "cv2.threshold(gris, T, 255, cv2.THRESH_BINARY_INV) hace lo mismo en una línea; mide ambos en tu equipo.",
    pitfall: "Medir el tiempo con una imagen pequeña de prueba y concluir que «es rápido».",
    variation: ["¿Y si procesas solo una franja de 40 filas?", `${f((320 * 40 * perIter) / 1000, 1)} ms: mejor, pero aún lento comparado con una función vectorizada.`],
    value: loopMs,
  });
}

function cameraBandwidth(): WorkedEntry {
  const [w, h, fps] = [320, 240, 30];
  const bytes = w * h * 3;
  return ex({
    title: "Cuánto pesan los cuadros de la cámara",
    problem: `Con Picamera2 configuras ${w} × ${h} en formato de 3 canales a ${fps} FPS. ¿Qué forma tiene el arreglo que devuelve capture_array(), cuántos bytes mueve por segundo y cuánto tiempo hay para procesar cada cuadro? ¿Y a 640 × 480?`,
    context: "Más resolución no siempre ayuda: para seguir una línea, una imagen pequeña da cuadros más rápidos y menos latencia.",
    given: [`${w} × ${h}, 3 canales de 8 bits`, `${fps} FPS`],
    unknown: "Forma, bytes por segundo y presupuesto por cuadro.",
    assumptions: ["Formato de 3 canales (RGB888); otros formatos tienen 4 canales."],
    principle: "bytes por cuadro = ancho × alto × canales; presupuesto = 1000 / FPS.",
    plan: "Calcular en ambas resoluciones.",
    steps: [
      ["Forma", `(${h}, ${w}, 3)`],
      ["Bytes por segundo", `${bytes} × ${fps} = ${f((bytes * fps) / 1e6, 2)} MB/s`],
      ["Presupuesto", `1000 / ${fps} = ${f(1000 / fps, 1)} ms por cuadro`],
      ["A 640 × 480", `${640 * 480 * 3} bytes por cuadro: ${(640 * 480) / (w * h)} veces más trabajo por cuadro`],
    ],
    result: `capture_array() da un arreglo (${h}, ${w}, 3); se mueven ${f((bytes * fps) / 1e6, 2)} MB/s y hay ${f(1000 / fps, 1)} ms por cuadro.`,
    check: `${bytes} bytes = ${h} × ${w} × 3: la forma y el tamaño coinciden.`,
    meaning: "Fija la exposición y una resolución baja: cuadros estables y rápidos valen más que detalle que no usas.",
    pitfall: "Capturar a la resolución máxima y reducir después: el costo de capturar ya se pagó.",
    variation: ["A 15 FPS, ¿cuánto tiempo hay por cuadro?", `${f(1000 / 15, 1)} ms.`],
    value: (bytes * fps) / 1e6,
  });
}

function markerHamming(): WorkedEntry {
  const dict: Record<number, string> = { 0: "1011001011100101", 1: "0100110100011010", 2: "1110000111001100" };
  const dist = (a: string, b: string) => [...a].filter((ch, i) => ch !== b[i]).length;
  const rot = (s: string) => {
    const g = Array.from({ length: 4 }, (_, y) => s.slice(4 * y, 4 * y + 4));
    return Array.from({ length: 4 }, (_, y) => Array.from({ length: 4 }, (_, x) => g[3 - x]![y]).join("")).join("");
  };
  const ids = Object.keys(dict).map(Number);
  let minD = 16;
  for (const a of ids) for (const b of ids) if (a < b) minD = Math.min(minD, dist(dict[a]!, dict[b]!));
  // Lectura del marcador 0 girado 90° con un bit mal leído.
  const seen = rot(dict[0]!).split("");
  seen[5] = seen[5] === "1" ? "0" : "1";
  const read = seen.join("");
  const tries = [0, 1, 2, 3].map((k) => {
    let s = read;
    for (let i = 0; i < k; i++) s = rot(s);
    const best = ids.map((id) => ({ id, d: dist(s, dict[id]!) })).sort((a, b) => a.d - b.d)[0]!;
    return { k, ...best };
  });
  const win = [...tries].sort((a, b) => a.d - b.d)[0]!;
  return ex({
    title: "Reconocer un marcador girado y con un bit mal leído",
    problem: `Un diccionario tiene tres marcadores de 4 × 4 bits. La cámara lee «${read}» (16 bits, fila por fila). Prueba las cuatro rotaciones y elige el código más cercano por distancia de Hamming.`,
    context: "Los diccionarios se diseñan con códigos muy distintos entre sí, para que un error de lectura no convierta un marcador en otro.",
    given: [...ids.map((id) => `ID ${id}: ${dict[id]}`), `Lectura: ${read}`],
    unknown: "ID y rotación reconocidos.",
    assumptions: ["La rotación gira la rejilla 90° en sentido horario."],
    principle: `Distancia mínima del diccionario d = ${minD}: corrige hasta ⌊(d − 1)/2⌋ = ${Math.floor((minD - 1) / 2)} bits mal leídos.`,
    plan: "Rotar la lectura 0, 1, 2 y 3 veces y medir la distancia a cada código.",
    steps: tries.map((t) => [`${t.k * 90}°`, `más cercano: ID ${t.id} a distancia ${t.d}`] as [string, string]),
    result: `Gana el ID ${win.id} con rotación ${win.k * 90}° y distancia ${win.d}: el marcador estaba girado y tenía un bit mal leído.`,
    check: `Distancia ${win.d} ≤ ${Math.floor((minD - 1) / 2)}: está dentro de lo que el diccionario puede corregir.`,
    meaning: "Probar las rotaciones es obligatorio: un marcador sin girar no coincide con nada.",
    pitfall: "Aceptar el código más cercano aunque su distancia sea grande: también hay que fijar una distancia máxima.",
    variation: [`Si el diccionario tuviera distancia mínima 3, ¿cuántos bits podría corregir?`, "1."],
    value: win.id,
  });
}

function pipelineChoice(): WorkedEntry {
  const options: [string, number, number][] = [
    ["Solo umbral", 6.7, 2],
    ["Umbral + apertura", 1.3, 4],
    ["Desenfoque + umbral + apertura", 1.1, 9],
    ["Todas las etapas", 1.2, 31],
  ];
  const [maxErr, budget] = [2, 10];
  const ok = options.filter(([, e, t]) => e <= maxErr && t <= budget);
  const pick = ok.sort((a, b) => a[2] - b[2])[0]!;
  return ex({
    title: "Elegir el pipeline más simple que cumple",
    problem: `Mediste el error del centroide y el tiempo de cuatro pipelines. Necesitas error ≤ ${maxErr} px y tiempo ≤ ${budget} ms. ¿Cuál eliges?`,
    context: "Cada etapa cuesta tiempo; solo vale la pena si mejora lo que necesitas.",
    given: options.map(([n, e, t]) => `${n}: ${e} px, ${t} ms`),
    unknown: "Pipeline elegido.",
    assumptions: [ILUS],
    principle: "Filtrar las opciones que cumplen ambos requisitos y elegir la más barata.",
    plan: "Descartar por error, luego por tiempo, y comparar.",
    steps: options.map(([n, e, t]) => [n, `${e <= maxErr ? "error ok" : "error alto"}, ${t <= budget ? "tiempo ok" : "lento"}`] as [string, string]),
    result: `«${pick[0]}»: ${pick[1]} px en ${pick[2]} ms. El desenfoque baja el error solo 0.2 px y más que duplica el tiempo.`,
    check: `«Todas las etapas» no mejora el error (${options[3]![1]} px) y cuesta ${options[3]![2]} ms: más etapas no es mejor.`,
    meaning: "Se elige con mediciones en tu pista, no por intuición.",
    pitfall: "Agregar etapas por costumbre y bajar los FPS sin necesidad.",
    variation: ["Si el requisito de error fuera 1.2 px, ¿qué eliges?", "«Desenfoque + umbral + apertura» (1.1 px, 9 ms)."],
  });
}

function cameraDelay(): WorkedEntry {
  const v = 0.3;
  const cases: [number, number][] = [
    [10, 120],
    [30, 50],
  ];
  const delay = (fps: number, lat: number) => lat + 1000 / fps / 2;
  return ex({
    title: "Cuánto avanza el robot antes de reaccionar a lo que ve",
    problem: `A ${v} m/s, compara una cámara a 10 FPS con 120 ms de latencia y otra a 30 FPS con 50 ms. Con retardo efectivo = latencia + medio periodo de cuadro, ¿cuánto avanza el robot a ciegas en cada caso?`,
    context: "El control con cámara siempre corrige sobre una imagen vieja; cuanto más vieja, más tiende a oscilar.",
    given: [`v = ${v} m/s`, ...cases.map(([fps, lat]) => `${fps} FPS, ${lat} ms de latencia`)],
    unknown: "Retardo efectivo y distancia recorrida.",
    assumptions: ["Velocidad constante.", ILUS],
    principle: "retardo = latencia + T/2, con T = 1000/FPS; distancia = v · retardo.",
    plan: "Calcular el retardo y la distancia en ambos casos.",
    steps: cases.map(([fps, lat]) => [`${fps} FPS`, `${lat} + ${f(1000 / fps / 2, 1)} = ${f(delay(fps, lat), 1)} ms → ${f(v * delay(fps, lat) / 10, 1)} cm`] as [string, string]),
    result: `Con la cámara lenta avanza ${f((v * delay(10, 120)) / 10, 1)} cm antes de reaccionar; con la rápida, ${f((v * delay(30, 50)) / 10, 1)} cm.`,
    check: `${f(delay(10, 120), 0)} / ${f(delay(30, 50), 1)} = ${f(delay(10, 120) / delay(30, 50), 2)} veces más retardo.`,
    meaning: "Con más retardo hay que bajar la ganancia o la velocidad; subir la ganancia empeora la oscilación.",
    pitfall: "Subir la ganancia para «corregir más rápido» con una cámara lenta.",
    variation: ["A 0.15 m/s con la cámara lenta, ¿cuánto avanza?", `${f((0.15 * delay(10, 120)) / 10, 2)} cm.`],
    value: v * delay(10, 120),
  });
}

/* ---------- 2.7 Autonomía ---------- */

function cycleBudget(): WorkedEntry {
  const parts: [string, number][] = [
    ["Leer sensores", 2.0],
    ["Interpretar", 1.2],
    ["Actualizar el estado", 0.1],
    ["Calcular la acción", 0.3],
    ["Enviar órdenes", 0.2],
  ];
  const total = parts.reduce((a, [, t]) => a + t, 0);
  return ex({
    title: "Presupuesto de tiempo de una vuelta del ciclo autónomo",
    problem: "Mediste cuánto tarda cada etapa del ciclo percepción–decisión–actuación. ¿Cuánto dura una vuelta, cuántas caben en un segundo y qué etapa conviene optimizar primero?",
    context: "El robot decide una vez por vuelta: el ciclo más lento manda.",
    given: parts.map(([n, t]) => `${n}: ${t} ms`),
    unknown: "Duración, frecuencia y etapa dominante.",
    assumptions: [ILUS],
    principle: "duración = suma de etapas; frecuencia = 1000 / duración.",
    plan: "Sumar, invertir y ordenar por tiempo.",
    steps: [
      ["Suma", `${parts.map(([, t]) => t).join(" + ")} = ${f(total, 1)} ms`],
      ["Frecuencia", `1000 / ${f(total, 1)} = ${f(1000 / total, 0)} vueltas por segundo`],
      ["Etapa dominante", `${parts[0]![0]}: ${f((100 * parts[0]![1]) / total, 0)} % del ciclo`],
    ],
    result: `Una vuelta dura ${f(total, 1)} ms (unas ${f(1000 / total, 0)} por segundo); leer sensores es el ${f((100 * parts[0]![1]) / total, 0)} %.`,
    check: `Aunque «Calcular la acción» desapareciera, la vuelta solo bajaría ${parts[3]![1]} ms (${f((100 * parts[3]![1]) / total, 0)} %).`,
    meaning: "Optimizar «Calcular la acción» no cambiaría casi nada; la lectura de sensores sí.",
    pitfall: "Optimizar el código que es más fácil de entender en lugar del que más tarda.",
    variation: ["Si leer sensores bajara a 1 ms, ¿cuántas vueltas por segundo?", `${f(1000 / (total - 1), 0)}.`],
    value: total,
  });
}

function lawnmower(): WorkedEntry {
  const [L, W, swath, v] = [120, 90, 30, 15];
  const lanes = Math.ceil(W / swath);
  const length = lanes * L + (lanes - 1) * swath;
  return ex({
    title: "Recorrer la zona en franjas para no olvidar a ninguna víctima",
    problem: `La zona mide ${L} × ${W} cm y la cámara cubre una franja de ${swath} cm de ancho. Con un barrido en zigzag a ${v} cm/s, ¿cuántas pasadas, qué distancia y cuánto tiempo hacen falta?`,
    context: "Un patrón sistemático garantiza cubrir toda el área; moverse al azar repite zonas y deja otras sin ver.",
    given: [`Zona: ${L} × ${W} cm`, `Franja de visión: ${swath} cm`, `Velocidad: ${v} cm/s`],
    unknown: "Pasadas, distancia y tiempo.",
    assumptions: ["Giros instantáneos; sin obstáculos.", ILUS],
    principle: "pasadas = ⌈ancho / franja⌉; distancia = pasadas · largo + (pasadas − 1) · franja.",
    plan: "Contar pasadas, sumar tramos y dividir entre la velocidad.",
    steps: [
      ["Pasadas", `⌈${W} / ${swath}⌉ = ${lanes}`],
      ["Distancia", `${lanes} × ${L} + ${lanes - 1} × ${swath} = ${length} cm`],
      ["Tiempo", `${length} / ${v} = ${f(length / v, 0)} s`],
    ],
    result: `${lanes} pasadas, ${length} cm y unos ${f(length / v, 0)} s sin contar giros.`,
    check: `${lanes} franjas de ${swath} cm cubren ${lanes * swath} cm ≥ ${W} cm de ancho.`,
    meaning: "Conocer el tiempo de búsqueda permite decidir cuándo salir de la zona antes de que termine la ronda.",
    pitfall: "Una franja más ancha que lo que la cámara realmente distingue: hay víctimas entre pasadas.",
    variation: ["Con franja de 20 cm, ¿cuántas pasadas y qué distancia?", `${Math.ceil(W / 20)} pasadas, ${Math.ceil(W / 20) * L + (Math.ceil(W / 20) - 1) * 20} cm.`],
    value: length,
  });
}

function ballBearing(): WorkedEntry {
  const [w, fov, x, kp] = [320, 62, 240, 2.5];
  const off = x - w / 2;
  const ang = deg(Math.atan((off / (w / 2)) * Math.tan(rad(fov / 2))));
  return ex({
    title: "Del píxel de la pelota al ángulo de giro",
    problem: `La pelota aparece en x = ${x} px de una imagen de ${w} px de ancho; el campo de visión horizontal es ${fov}°. ¿A qué ángulo está y qué velocidad de giro pide un control proporcional con Kp = ${kp} (°/s por grado)?`,
    context: "Para recoger la pelota sin empujarla, el robot se alinea primero y avanza despacio.",
    given: [`Ancho: ${w} px (centro en ${w / 2})`, `Campo de visión: ${fov}° (ilustrativo; consulta tu cámara)`, `x = ${x} px`, `Kp = ${kp}`],
    unknown: "Ángulo a la pelota y velocidad de giro.",
    assumptions: ["Cámara sin distorsión (modelo estenopeico), alineada con el robot."],
    principle: "ángulo = arctan((x − cx)/cx · tan(FOV/2)); ω = Kp · ángulo.",
    plan: "Calcular el desplazamiento, convertirlo en ángulo y aplicar la ganancia.",
    steps: [
      ["Desplazamiento", `${x} − ${w / 2} = ${off} px`],
      ["Ángulo", `arctan(${off}/${w / 2} · tan ${fov / 2}°) = ${f(ang, 1)}°`],
      ["Giro", `${kp} × ${f(ang, 1)} = ${f(kp * ang, 1)} °/s hacia la derecha`],
    ],
    result: `La pelota está a ${f(ang, 1)}° a la derecha; el robot gira a ${f(kp * ang, 1)} °/s hasta centrarla.`,
    check: `Un píxel en el borde (x = ${w}) daría exactamente ${fov / 2}°, la mitad del campo de visión.`,
    meaning: "La relación no es lineal: cerca del borde cada píxel vale más grados que en el centro.",
    pitfall: `Usar grados por píxel constantes (FOV/ancho): da ${f((fov / w) * off, 1)}° en lugar de ${f(ang, 1)}°.`,
    variation: ["¿Y con la pelota en x = 100 px?", `${f(deg(Math.atan(((100 - w / 2) / (w / 2)) * Math.tan(rad(fov / 2)))), 1)}° (a la izquierda).`],
    value: ang,
  });
}

function zoneHue(): WorkedEntry {
  const pix: [string, [number, number, number]][] = [
    ["zona roja", [190, 40, 35]],
    ["zona roja en sombra", [110, 30, 28]],
    ["piso", [225, 220, 215]],
    ["pared beige", [210, 180, 150]],
    ["cinta naranja", [230, 120, 30]],
    ["zona verde", [40, 150, 60]],
  ];
  const ok = pix.map(([, [r, g, b]]) => {
    const [h, s] = rgbToHsv(r, g, b);
    return (h <= 20 || h >= 340) && s >= 0.3;
  });
  return ex({
    title: "Reconocer la zona roja de liberación",
    problem: "Para dejar la víctima, el robot busca la zona roja: tono de 340° a 20° y saturación ≥ 30 %. ¿Qué muestras acepta?",
    context: "El rojo está en los dos extremos del círculo de tono; la saturación mínima separa el color del piso y las paredes.",
    given: pix.map(([n, p]) => `${n}: RGB (${p.join(", ")})`),
    unknown: "Muestras aceptadas.",
    assumptions: ["Muestras ilustrativas: calibra con fotos de tu zona."],
    principle: "Rojo: H ≥ 340° o H ≤ 20°, y S ≥ 0.3.",
    plan: "Convertir cada muestra a HSV y aplicar la condición.",
    steps: pix.map(([n, p], i) => {
      const [h, s] = rgbToHsv(...p);
      return [n, `H = ${f(h, 0)}°, S = ${f(s * 100, 0)} % → ${ok[i] ? "acepta" : "rechaza"}`] as [string, string];
    }),
    result: `Acepta ${pix.filter((_, i) => ok[i]).map(([n]) => n).join(" y ")}; rechaza piso, pared, cinta naranja y zona verde.`,
    check: "La sombra cambia el valor (V) pero no el tono: por eso la zona roja en sombra sigue aceptándose.",
    meaning: "Después de reconocer la zona, la liberación es la secuencia inversa a recoger: alinear, bajar, abrir y retroceder.",
    pitfall: "Usar solo de 0° a 20°: los rojos con un poco de azul (cerca de 350°) quedan fuera.",
    variation: [`La cinta naranja tiene H = ${f(rgbToHsv(...pix[4]![1])[0], 0)}°. ¿Con qué cambio entraría?`, `Subiendo el límite a 30°; entonces la pared beige (H = ${f(rgbToHsv(...pix[3]![1])[0], 0)}°, S = ${f(rgbToHsv(...pix[3]![1])[1] * 100, 0)} %) quedaría fuera solo por la saturación: no conviene.`],
    value: ok.filter(Boolean).length,
  });
}

function boundedSearch(): WorkedEntry {
  const [omega, tMax, lostAfter] = [90, 1.5, 0.2];
  const sweep = omega * tMax;
  return ex({
    title: "Una búsqueda acotada al perder la línea",
    problem: `El robot declara la línea perdida si ningún sensor la ve durante ${lostAfter} s. Entonces gira hacia el último lado visto a ${omega} °/s durante ${tMax} s como máximo. ¿Qué ángulo barre y qué hace si no la encuentra?`,
    context: "Recuperarse exige detectar el fallo, recordar el último dato útil y actuar con un límite.",
    given: [`Detección: ${lostAfter} s sin línea`, `Giro: ${omega} °/s`, `Tiempo máximo: ${tMax} s`, "Último error: positivo (línea a la derecha)"],
    unknown: "Ángulo barrido y siguiente acción.",
    assumptions: [ILUS],
    principle: "ángulo = ω · t; al agotar el tiempo se cambia de estrategia (por ejemplo, barrer al otro lado).",
    plan: "Calcular el barrido y definir la transición.",
    steps: [
      ["Detectar", `${lostAfter} s sin lectura de línea → estado BUSCAR`],
      ["Barrido", `${omega} °/s × ${tMax} s = ${f(sweep, 0)}° a la derecha`],
      ["Si no aparece", `girar ${f(2 * sweep, 0)}° al otro lado (vuelve al rumbo y barre ${f(sweep, 0)}° a la izquierda)`],
    ],
    result: `Barre ${f(sweep, 0)}° hacia la derecha; si no la ve, barre al otro lado antes de detenerse y avisar.`,
    check: `${f(sweep, 0)}° cubre una curva cerrada de 90° con margen.`,
    meaning: "Un límite de tiempo evita que el robot gire para siempre sobre sí mismo.",
    pitfall: "Detectar la pérdida demasiado rápido (un solo ciclo): cada reflejo dispara una búsqueda.",
    variation: ["Con ω = 60 °/s, ¿cuánto tiempo hace falta para barrer lo mismo?", `${f(sweep / 60, 2)} s.`],
    value: sweep,
  });
}

export const WORKED_LINE_VISION2: Record<string, WorkedEntry> = {
  "2.6-001": pipelineRow(),
  "2.6-002": bayerCount(),
  "2.6-008": exposureClip(),
  "2.6-010": arrayShapes(),
  "2.6-011": bgrSwap(),
  "2.6-013": labShadow(),
  "2.6-015": otsuSmall(),
  "2.6-017": adaptiveRow(),
  "2.6-018": greenMask(),
  "2.6-022": erosionTrace(),
  "2.6-023": closingGap(),
  "2.6-025": contourMeasure(),
  "2.6-034": vectorize(),
  "2.6-035": cameraBandwidth(),
  "2.6-037": markerHamming(),
  "2.6-039": pipelineChoice(),
  "2.6-040": cameraDelay(),
  "2.7-001": cycleBudget(),
  "2.7-004": lawnmower(),
  "2.7-007": ballBearing(),
  "2.7-010": zoneHue(),
  "2.7-012": boundedSearch(),
};
