/** Ejemplos resueltos de Rescue Line, secciones 2.3 (programación) y 2.4 (matemáticas y control). */
import { deg, ex, f, rad, type WorkedEntry } from "./kit";

function conversions(): WorkedEntry {
  const reading = 512;
  const intResult = Math.trunc((reading * 5) / 1023);
  const floatResult = (reading * 5.0) / 1023;
  return ex({
    title: "División entera que borra decimales",
    problem: `En un Arduino UNO el ADC lee ${reading}. El programa calcula el voltaje con int v = lectura * 5 / 1023. ¿Qué valor obtiene y cuál debería obtener?`,
    context: "Un umbral de voltaje mal calculado hace que el robot ignore la línea o la vea en todas partes.",
    given: [`lectura = ${reading}`, "tipo de lectura: int", "fórmula: V = lectura·5.0/1023"],
    unknown: "Resultado con aritmética entera y con aritmética de punto flotante.",
    assumptions: ["int de 16 bits en el UNO (rango −32768 a 32767).", "Convención de escala /1023 usada en el curso."],
    principle: "En C++, si todos los operandos son enteros, la división es entera y descarta la parte fraccionaria.",
    plan: "Evaluar la expresión paso a paso como lo hace el compilador, luego repetir con un literal float.",
    steps: [
      ["Producto entero", `${reading}·5 = ${reading * 5}`, "Cabe en un int de 16 bits (menor que 32767)."],
      ["División entera", `${reading * 5} / 1023 = ${intResult}`, "Se descartan los decimales."],
      ["Con punto flotante", `${reading}·5.0 / 1023 = ${f(floatResult, 3)} V`, "El literal 5.0 convierte toda la expresión a float."],
    ],
    result: `La versión entera da ${intResult} V; la correcta da ${f(floatResult, 3)} V.`,
    check: `La lectura ${reading} está cerca de la mitad de la escala, así que el voltaje debe estar cerca de 2.5 V: solo el resultado en punto flotante es coherente.`,
    meaning: "Escribe 5.0 (o declara el resultado como float) en toda fórmula con decimales.",
    pitfall: "Declarar el resultado como float pero dejar todos los operandos enteros: la división ya se hizo entera antes de asignar.",
    variation: ["¿Qué da la versión entera con lectura = 1000?", `1000·5 = 5000; 5000/1023 = ${Math.trunc(5000 / 1023)} (el valor correcto es ${f(5000 / 1023, 3)} V).`],
    value: floatResult,
  });
}

function complexity(): WorkedEntry {
  const [n1, t1, n2] = [500, 4, 2000];
  const ratio = (n2 / n1) ** 2;
  return ex({
    title: "Escalar un algoritmo cuadrático",
    problem: `Un algoritmo O(n²) que compara cada punto del mapa con todos los demás tarda ${t1} ms con ${n1} puntos. ¿Cuánto tardará con ${n2}?`,
    context: "Un mapa que crece durante la ronda puede volver lento un algoritmo que en pruebas era instantáneo.",
    given: [`n₁ = ${n1}`, `t₁ = ${t1} ms`, `n₂ = ${n2}`, "complejidad O(n²)"],
    unknown: "Tiempo t₂.",
    assumptions: ["El término dominante describe bien el tiempo a estos tamaños.", "Mismo hardware y mismas condiciones."],
    principle: "razón = operaciones(n₂)/operaciones(n₁); en O(n²), (n₂/n₁)².",
    plan: "Calcular cuántas veces crece n, elevar al cuadrado y multiplicar el tiempo.",
    steps: [
      ["Crecimiento de n", `${n2}/${n1} = ${n2 / n1}`],
      ["Razón de operaciones", `${n2 / n1}² = ${ratio}`],
      ["Tiempo nuevo", `${t1}·${ratio} = ${t1 * ratio} ms`],
    ],
    result: `Unos ${t1 * ratio} ms.`,
    check: `Si el algoritmo fuera O(n), el tiempo sería ${t1 * (n2 / n1)} ms: el cuadrático crece mucho más rápido, como se espera.`,
    meaning: `${t1 * ratio} ms es más que un ciclo de control de 50 ms: hay que cambiar de algoritmo o limitar los puntos.`,
    pitfall: "Extrapolar linealmente un algoritmo que no es lineal.",
    variation: ["¿Cuánto tardaría con 1000 puntos?", `${t1}·(1000/${n1})² = ${t1 * (1000 / n1) ** 2} ms.`],
    value: t1 * ratio,
  });
}

function proportional(): WorkedEntry {
  const [k, e] = [4, 3.5];
  return ex({
    title: "Corrección proporcional al desvío",
    problem: `La corrección de dirección es proporcional al desvío de la línea con k = ${k} %/mm. ¿Qué corrección aplica con ${e} mm de desvío?`,
    context: "La proporcionalidad es la idea más simple de control: más error, más corrección.",
    given: [`k = ${k} %/mm`, `e = ${e} mm`],
    unknown: "Corrección c.",
    assumptions: ["Relación lineal en todo el rango de desvíos considerado."],
    principle: "c = k·e: dos magnitudes proporcionales tienen cociente constante.",
    plan: "Multiplicar la constante por el desvío.",
    steps: [
      ["Revisar unidades", "%/mm · mm = %", "Las unidades de k y de e deben ser compatibles."],
      ["Corrección", `c = ${k}·${e} = ${f(k * e)} %`],
    ],
    result: `c = ${f(k * e)} %.`,
    check: "Con desvío cero no hay corrección y con el doble de desvío la corrección se duplica: así se comporta una proporción.",
    meaning: "Si k es demasiado grande el robot oscila; si es pequeño, se sale en curvas cerradas.",
    pitfall: "Olvidar las unidades de k: un k en %/cm aplicado a mm da una corrección diez veces menor.",
    variation: ["¿Qué desvío produce una corrección de 20 %?", `e = 20/${k} = ${20 / k} mm.`],
    value: k * e,
  });
}

function functions(): WorkedEntry {
  const [v1, d1, v2] = [20, 2, 30];
  const a = d1 / (v1 * v1);
  return ex({
    title: "Distancia de frenado como función cuadrática",
    problem: `A ${v1} cm/s el robot frena en ${d1} cm. Si la distancia de frenado es d = a·v², ¿cuánto necesita a ${v2} cm/s?`,
    context: "Reconocer qué tipo de función describe un fenómeno permite predecir sin repetir el experimento.",
    given: [`v₁ = ${v1} cm/s`, `d₁ = ${d1} cm`, `v₂ = ${v2} cm/s`, "modelo d = a·v²"],
    unknown: "Constante a y distancia d₂.",
    assumptions: ["Fuerza de frenado constante (por eso el modelo es cuadrático)."],
    principle: "Función cuadrática y = a·x²: al multiplicar x por k, y se multiplica por k².",
    plan: "Despejar a con el dato conocido y evaluar en la nueva velocidad.",
    steps: [
      ["Constante", `a = ${d1}/${v1}² = ${f(a, 4)} s²/cm`],
      ["Nueva distancia", `d₂ = ${f(a, 4)}·${v2}² = ${f(a * v2 * v2, 2)} cm`],
      ["Por razón", `(${v2}/${v1})² = ${f((v2 / v1) ** 2, 2)} → ${d1}·${f((v2 / v1) ** 2, 2)} = ${f(d1 * (v2 / v1) ** 2, 2)} cm`],
    ],
    result: `d₂ = ${f(a * v2 * v2, 2)} cm.`,
    check: "Los dos caminos coinciden; con un modelo lineal se habría predicho solo 3 cm.",
    meaning: "Ir un 50 % más rápido exige más del doble de distancia para frenar.",
    pitfall: "Suponer que todo es lineal: la distancia de frenado no lo es.",
    variation: ["¿Y a 40 cm/s?", `d = ${f(a, 4)}·1600 = ${f(a * 1600, 1)} cm.`],
    value: a * v2 * v2,
  });
}

function trig(): WorkedEntry {
  const [d, th] = [25, 35];
  return ex({
    title: "Descomponer una medición en x e y",
    problem: `Un sensor de distancia apunta a ${th}° respecto al frente del robot y mide ${d} cm. ¿Cuánto está el objeto hacia adelante y hacia el lado?`,
    context: "Para evitar un obstáculo hay que saber si está enfrente o a un lado, no solo a qué distancia.",
    given: [`d = ${d} cm`, `θ = ${th}°`],
    unknown: "Componentes x (adelante) e y (lateral).",
    assumptions: ["θ medido desde el eje x del robot (su frente), positivo hacia la izquierda.", "El sensor está en el centro del robot."],
    principle: "x = d·cos θ ; y = d·sin θ.",
    plan: "Calcular el coseno y el seno y multiplicar por la distancia.",
    steps: [
      ["Hacia adelante", `x = ${d}·cos ${th}° = ${f(d * Math.cos(rad(th)))} cm`],
      ["Hacia el lado", `y = ${d}·sin ${th}° = ${f(d * Math.sin(rad(th)))} cm`],
    ],
    result: `El objeto está ${f(d * Math.cos(rad(th)))} cm adelante y ${f(d * Math.sin(rad(th)))} cm a la izquierda.`,
    check: `Pitágoras recupera la distancia: √(${f(d * Math.cos(rad(th)))}² + ${f(d * Math.sin(rad(th)))}²) = ${f(Math.hypot(d * Math.cos(rad(th)), d * Math.sin(rad(th))))} cm.`,
    meaning: "Si el robot mide 15 cm de ancho, el objeto está fuera de su trayectoria recta: no necesita esquivarlo todavía.",
    pitfall: "Calcular con la calculadora en radianes cuando el ángulo está en grados.",
    variation: ["¿Y si el sensor apunta a 60°?", `x = ${f(d * Math.cos(rad(60)))} cm ; y = ${f(d * Math.sin(rad(60)))} cm.`],
    value: d * Math.cos(rad(th)),
  });
}

function vectors(): WorkedEntry {
  const A = [20, 10];
  const B = [-5, 15];
  const R = [A[0]! + B[0]!, A[1]! + B[1]!];
  return ex({
    title: "Dos desplazamientos seguidos",
    problem: `El robot se desplaza A = (${A.join(", ")}) cm y luego B = (${B.join(", ")}) cm. ¿Dónde termina respecto al inicio y en qué dirección?`,
    context: "Sumar desplazamientos es la base de la odometría: así el robot sabe dónde está sin verse desde afuera.",
    given: [`A = (${A.join(", ")}) cm`, `B = (${B.join(", ")}) cm`],
    unknown: "Desplazamiento total R, su magnitud y su ángulo.",
    assumptions: ["Ambos vectores están en el mismo marco de referencia."],
    principle: "Los vectores se suman por componentes; |R| = √(R_x² + R_y²) y θ = atan2(R_y, R_x).",
    plan: "Sumar componentes, luego calcular magnitud y ángulo.",
    steps: [
      ["Componentes", `R = (${A[0]} + (${B[0]}), ${A[1]} + ${B[1]}) = (${R.join(", ")}) cm`],
      ["Magnitud", `|R| = √(${R[0]}² + ${R[1]}²) = ${f(Math.hypot(R[0]!, R[1]!))} cm`],
      ["Dirección", `θ = atan2(${R[1]}, ${R[0]}) = ${f(deg(Math.atan2(R[1]!, R[0]!)), 1)}°`],
    ],
    result: `Termina a ${f(Math.hypot(R[0]!, R[1]!))} cm del inicio, en dirección ${f(deg(Math.atan2(R[1]!, R[0]!)), 1)}°.`,
    check: `La magnitud total (${f(Math.hypot(R[0]!, R[1]!))} cm) es menor que la suma de magnitudes (${f(Math.hypot(A[0]!, A[1]!) + Math.hypot(B[0]!, B[1]!))} cm), como exige la desigualdad del triángulo.`,
    meaning: "Para volver al inicio, el robot debe recorrer el vector opuesto −R.",
    pitfall: "Sumar magnitudes en lugar de componentes.",
    variation: ["¿Qué desplazamiento lo regresa al inicio?", `−R = (${-R[0]!}, ${-R[1]!}) cm.`],
    value: Math.hypot(R[0]!, R[1]!),
  });
}

function stats(): WorkedEntry {
  const xs = [512, 518, 509, 515, 511];
  const mean = xs.reduce((a, b) => a + b, 0) / xs.length;
  const s = Math.sqrt(xs.reduce((a, b) => a + (b - mean) ** 2, 0) / (xs.length - 1));
  return ex({
    title: "Media y dispersión de un sensor quieto",
    problem: `Con el sensor fijo sobre blanco, cinco lecturas son ${xs.join(", ")}. ¿Cuál es la media y la desviación estándar?`,
    context: "Antes de fijar un umbral, hay que saber cuánto varía el sensor sin que nada cambie.",
    given: [`lecturas = ${xs.join(", ")} cuentas`, `n = ${xs.length}`],
    unknown: "Media x̄ y desviación estándar muestral s.",
    assumptions: ["Las lecturas son independientes y la superficie no cambió."],
    principle: "x̄ = Σxᵢ/n; s = √(Σ(xᵢ − x̄)²/(n − 1)).",
    plan: "Calcular la media, las desviaciones al cuadrado, sumarlas y dividir entre n − 1.",
    steps: [
      ["Media", `x̄ = ${xs.reduce((a, b) => a + b, 0)}/${xs.length} = ${f(mean)}`],
      ["Desviaciones", xs.map((x) => `${x - mean >= 0 ? "+" : ""}${f(x - mean)}`).join(", ")],
      ["Suma de cuadrados", `${f(xs.reduce((a, b) => a + (b - mean) ** 2, 0))}`],
      ["Desviación estándar", `s = √(${f(xs.reduce((a, b) => a + (b - mean) ** 2, 0))}/${xs.length - 1}) = ${f(s, 2)}`],
    ],
    result: `x̄ = ${f(mean)} cuentas y s ≈ ${f(s, 1)} cuentas.`,
    check: "Las desviaciones suman cero, como siempre respecto a la media; s es del orden de las diferencias observadas.",
    meaning: "Un umbral a cientos de cuentas del blanco no se confundirá por este ruido; uno a 5 cuentas sí.",
    pitfall: "Dividir entre n en lugar de n − 1 con una muestra pequeña: subestima la dispersión.",
    variation: ["Si una lectura fuera 600 por un reflejo, ¿qué estadístico describiría mejor el valor típico?", "La mediana (515 en ese caso), porque no se deja arrastrar por un valor atípico."],
    value: s,
  });
}

function sampling(): WorkedEntry {
  const [fsig, fs] = [40, 50];
  const alias = Math.abs(fsig - fs);
  return ex({
    title: "Vibración que aparece como señal lenta",
    problem: `Los motores producen una vibración de ${fsig} Hz en la lectura de la IMU, que se muestrea a ${fs} Hz. ¿Qué frecuencia aparece en los datos?`,
    context: "Una oscilación lenta que «no existe» en el robot suele ser una vibración rápida mal muestreada.",
    given: [`f_señal = ${fsig} Hz`, `f_s = ${fs} Hz`],
    unknown: "Frecuencia de Nyquist y frecuencia observada.",
    assumptions: ["Muestreo uniforme.", "Sin filtro antialiasing antes del muestreo."],
    principle: "Teorema de muestreo: f_s > 2·f_max. Por encima de f_s/2 la señal se pliega a |f − k·f_s|.",
    plan: "Calcular la frecuencia de Nyquist, comparar y calcular el alias.",
    steps: [
      ["Nyquist", `f_s/2 = ${fs / 2} Hz`],
      ["Comparación", `${fsig} Hz > ${fs / 2} Hz`, "No se cumple el teorema."],
      ["Alias", `|${fsig} − ${fs}| = ${alias} Hz`],
    ],
    result: `Los datos muestran una oscilación falsa de ${alias} Hz.`,
    check: `Para ver la vibración real harían falta más de ${2 * fsig} Hz de muestreo.`,
    meaning: "Filtra antes de muestrear (el filtro digital interno de la IMU) o muestrea más rápido; promediar después no elimina el alias.",
    pitfall: "Creer que un filtro digital aplicado después del muestreo quita el alias: el alias ya es parte de los datos.",
    variation: ["¿Qué alias aparece si muestreas a 60 Hz?", `|${fsig} − 60| = ${Math.abs(fsig - 60)} Hz.`],
    value: alias,
  });
}

function emaFilter(): WorkedEntry {
  const [alpha, y0, x] = [0.2, 400, 500];
  const ys: number[] = [];
  let y = y0;
  for (let i = 0; i < 3; i++) {
    y = y + alpha * (x - y);
    ys.push(y);
  }
  return ex({
    title: "Filtro exponencial ante un cambio brusco",
    problem: `Un filtro y_k = y_{k−1} + ${alpha}·(x_k − y_{k−1}) tiene y = ${y0}. La lectura salta a ${x} y se queda ahí. ¿Qué valores da el filtro en las tres lecturas siguientes?`,
    context: "Filtrar quita ruido, pero retrasa la respuesta: hay que saber cuánto.",
    given: [`α = ${alpha}`, `y₀ = ${y0}`, `x = ${x} (constante)`],
    unknown: "y₁, y₂ e y₃.",
    assumptions: ["Una actualización por lectura."],
    principle: "Filtro exponencial: cada paso recorre una fracción α de la distancia al valor medido.",
    plan: "Aplicar la ecuación tres veces seguidas.",
    steps: ys.map((v, i) => [`Paso ${i + 1}`, `${f(i === 0 ? y0 : ys[i - 1]!, 2)} + ${alpha}·(${x} − ${f(i === 0 ? y0 : ys[i - 1]!, 2)}) = ${f(v, 2)}`] as [string, string]),
    result: `${ys.map((v) => f(v, 1)).join(", ")}: tras tres lecturas recorrió el ${f(((ys[2]! - y0) / (x - y0)) * 100, 0)} % del salto.`,
    check: `Lo que falta se multiplica por (1 − α) en cada paso: (1 − ${alpha})³ = ${f((1 - alpha) ** 3, 3)} del salto sigue pendiente.`,
    meaning: "Con α pequeño el filtro es más suave y más lento; en un seguidor rápido, demasiado retraso hace oscilar al control.",
    pitfall: "Elegir α muy pequeño para «quitar todo el ruido» y luego subir la ganancia del control para compensar el retraso.",
    variation: ["Con α = 0.5, ¿qué valor da el primer paso?", `${y0} + 0.5·${x - y0} = ${y0 + 0.5 * (x - y0)}.`],
    value: ys[2],
  });
}

function movingAverage(): WorkedEntry {
  const [sx, N, fs] = [12, 9, 100];
  return ex({
    title: "Cuánto ruido quita y cuánto retrasa una media móvil",
    problem: `Un sensor tiene ruido de σ = ${sx} cuentas y se muestrea a ${fs} Hz. ¿Qué ruido queda con una media móvil de ${N} lecturas y cuánto se retrasa la señal?`,
    context: "Promediar lecturas es la primera herramienta contra el ruido; su costo es el retraso.",
    given: [`σ_x = ${sx} cuentas`, `N = ${N}`, `f_s = ${fs} Hz`],
    unknown: "Ruido del promedio y retraso.",
    assumptions: ["Ruido independiente entre lecturas.", "La señal real cambia poco dentro de la ventana."],
    principle: "σ_y = σ_x/√N; el retraso de una media móvil es (N − 1)/2 muestras.",
    plan: "Aplicar la reducción por √N y calcular el retraso en muestras y en tiempo.",
    steps: [
      ["Ruido del promedio", `σ_y = ${sx}/√${N} = ${f(sx / Math.sqrt(N), 2)} cuentas`],
      ["Retraso en muestras", `(${N} − 1)/2 = ${(N - 1) / 2}`],
      ["Retraso en tiempo", `${(N - 1) / 2}/${fs} = ${f(((N - 1) / 2 / fs) * 1000, 0)} ms`],
    ],
    result: `El ruido baja a ${f(sx / Math.sqrt(N), 1)} cuentas con ${f(((N - 1) / 2 / fs) * 1000, 0)} ms de retraso.`,
    check: "Para reducir el ruido a la mitad hace falta cuatro veces más lecturas: la raíz cuadrada se nota.",
    meaning: `A 30 cm/s, ${f(((N - 1) / 2 / fs) * 1000, 0)} ms equivalen a ${f(30 * ((N - 1) / 2 / fs), 1)} cm de avance antes de que el robot «vea» un cambio.`,
    pitfall: "Promediar ruido que no es independiente (como una vibración periódica): no baja como 1/√N.",
    variation: ["¿Cuántas lecturas necesitas para bajar el ruido a 3 cuentas?", `N = (${sx}/3)² = ${(sx / 3) ** 2}.`],
    value: sx / Math.sqrt(N),
  });
}

function normalization(): WorkedEntry {
  const [xmin, xmax, x] = [120, 900, 380];
  const n = (x - xmin) / (xmax - xmin);
  return ex({
    title: "Llevar un sensor a la escala 0 a 1",
    problem: `Tras calibrar, un sensor marca ${xmin} en blanco y ${xmax} en negro. Ahora lee ${x}. ¿Cuál es su valor normalizado?`,
    context: "Cada sensor del arreglo tiene su propio rango; normalizar permite compararlos y combinarlos en la posición de la línea.",
    given: [`x_min = ${xmin}`, `x_max = ${xmax}`, `x = ${x}`],
    unknown: "Valor normalizado n.",
    assumptions: ["Respuesta lineal entre blanco y negro.", "La calibración sigue vigente (misma luz y altura)."],
    principle: "n = (x − x_min)/(x_max − x_min): 0 en blanco, 1 en negro.",
    plan: "Restar el mínimo y dividir entre el rango.",
    steps: [
      ["Distancia al blanco", `${x} − ${xmin} = ${x - xmin}`],
      ["Rango", `${xmax} − ${xmin} = ${xmax - xmin}`],
      ["Normalizado", `${x - xmin}/${xmax - xmin} = ${f(n, 3)}`],
    ],
    result: `n ≈ ${f(n, 2)}: el sensor ve sobre todo blanco, con algo de línea.`,
    check: `Los extremos funcionan: x = ${xmin} da 0 y x = ${xmax} da 1. Si la lectura sale del rango, se recorta a [0, 1].`,
    meaning: "Con todos los sensores en 0 a 1, un mismo umbral (por ejemplo 0.5) sirve para todo el arreglo.",
    pitfall: "Normalizar con los extremos de otro sensor: dos sensores iguales del arreglo nunca dan exactamente las mismas cuentas.",
    variation: ["¿Qué lectura corresponde a n = 0.5?", `x = ${xmin} + 0.5·${xmax - xmin} = ${xmin + 0.5 * (xmax - xmin)}.`],
    value: n,
  });
}

function controlError(): WorkedEntry {
  const [r, y] = [0, -6];
  return ex({
    title: "Signo del error y sentido de la corrección",
    problem: `La referencia es la línea en el centro del arreglo (r = ${r} mm). El arreglo mide la línea en y = ${y} mm respecto a su centro (positivo a la izquierda, así que la línea está a la derecha). ¿Cuál es el error y hacia dónde corregir?`,
    context: "Un signo equivocado hace que el robot se aleje de la línea en lugar de acercarse.",
    given: [`r = ${r} mm`, `y = ${y} mm`, "convención: positivo a la izquierda del robot"],
    unknown: "Error e y sentido del giro.",
    assumptions: ["La medición está calibrada y centrada."],
    principle: "e = r − y: lo que falta para llegar a la referencia.",
    plan: "Restar la medición de la referencia e interpretar el signo.",
    steps: [
      ["Error", `e = ${r} − (${y}) = ${r - y} mm`],
      ["Interpretación", "e > 0: la línea quedó a la derecha del centro del arreglo", "Para volver a centrarla, el robot debe girar hacia la derecha."],
    ],
    result: `e = +${r - y} mm: el robot debe girar a la derecha, hacia la línea.`,
    check: "Si y = r, e = 0 y no hay corrección. Cambiar la convención de signo cambia el signo de e, pero la decisión física debe ser la misma.",
    meaning: "Antes de ajustar ganancias, verifica con el robot en la mano que el signo de la corrección empuja hacia la línea.",
    pitfall: "Calcular e = y − r en un lugar del código y r − y en otro.",
    variation: ["Si la posición medida es +4 mm, ¿cuál es el error?", `e = 0 − 4 = −4 mm.`],
    value: r - y,
  });
}

function setpoint(): WorkedEntry {
  const [r, KpG, target] = [40, 9, 1];
  const e = r / (1 + KpG);
  return ex({
    title: "Error permanente de un control solo proporcional",
    problem: `Un control proporcional de velocidad tiene ganancia de lazo K_p·G = ${KpG} y referencia ${r} rad/s. ¿Qué error queda en régimen y qué ganancia haría falta para dejarlo en ${target} rad/s?`,
    context: "El seguidor puede quedar siempre un poco más lento de lo pedido aunque el control «funcione».",
    given: [`r = ${r} rad/s`, `K_p·G = ${KpG}`],
    unknown: "Error en régimen e_∞ y K_p·G necesario.",
    assumptions: ["Planta de primer orden con ganancia estática G.", "Sin saturación del PWM."],
    principle: "Con control proporcional, e_∞ = r/(1 + K_p·G): nunca es cero.",
    plan: "Evaluar la fórmula y despejar la ganancia para el error deseado.",
    steps: [
      ["Error en régimen", `e_∞ = ${r}/(1 + ${KpG}) = ${f(e, 2)} rad/s`],
      ["Velocidad alcanzada", `${r} − ${f(e, 2)} = ${f(r - e, 2)} rad/s`],
      ["Ganancia para 1 rad/s", `1 + K_p·G = ${r}/${target} → K_p·G = ${r / target - 1}`],
    ],
    result: `Queda un error de ${f(e, 1)} rad/s; para bajarlo a ${target} rad/s haría falta K_p·G = ${r / target - 1}.`,
    check: "Con ganancia infinita el error tendería a cero, pero el sistema real oscilaría o saturaría antes.",
    meaning: "La acción integral elimina este error sin subir tanto K_p.",
    pitfall: "Subir K_p sin límite para matar el error permanente: se pierde estabilidad.",
    variation: ["¿Qué error queda con K_p·G = 19?", `e_∞ = ${r}/20 = ${r / 20} rad/s.`],
    value: e,
  });
}

function pControl(): WorkedEntry {
  const [vb, kp, e] = [60, 8, 1.5];
  const u = kp * e;
  return ex({
    title: "Velocidades de rueda con control P",
    problem: `Velocidad base ${vb} %, K_p = ${kp} %/cm y error de ${e} cm. ¿Qué PWM recibe cada rueda?`,
    context: "Es el corazón del seguidor de línea: el error se traduce en diferencia de velocidades.",
    given: [`v_base = ${vb} %`, `K_p = ${kp} %/cm`, `e = ${e} cm`],
    unknown: "Corrección u y velocidades de cada rueda.",
    assumptions: ["e > 0 significa que hay que girar a la derecha (convención del programa).", "Sin saturación."],
    principle: "u = K_p·e; v_izq = v_base + u; v_der = v_base − u.",
    plan: "Calcular u y repartirlo con signos opuestos.",
    steps: [
      ["Corrección", `u = ${kp}·${e} = ${f(u)} %`],
      ["Rueda izquierda", `${vb} + ${f(u)} = ${f(vb + u)} %`],
      ["Rueda derecha", `${vb} − ${f(u)} = ${f(vb - u)} %`],
    ],
    result: `Izquierda ${f(vb + u)} % y derecha ${f(vb - u)} %: el robot gira a la derecha sin cambiar su velocidad media.`,
    check: `El promedio de las ruedas sigue siendo ${vb} %, porque la corrección se suma en una y se resta en la otra.`,
    meaning: "Si v_base + u pasa de 100 %, el PWM se satura y el giro real es menor que el pedido.",
    pitfall: "Sumar la corrección a las dos ruedas: el robot acelera en vez de girar.",
    variation: ["¿Qué error satura la rueda izquierda (100 %)?", `e = (100 − ${vb})/${kp} = ${f((100 - vb) / kp)} cm.`],
    value: vb + u,
  });
}

function integral(): WorkedEntry {
  const [e, dt, cycles, ki] = [3, 0.02, 50, 2];
  const I = e * dt * cycles;
  return ex({
    title: "Lo que acumula la acción integral",
    problem: `Un motor va ${e} rad/s más lento de lo pedido durante ${cycles} ciclos de ${dt} s. Con K_i = ${ki} %/rad, ¿cuánta corrección aporta el término integral?`,
    context: "La integral corrige el error pequeño y persistente que el término proporcional deja.",
    given: [`e = ${e} rad/s (constante)`, `Δt = ${dt} s`, `ciclos = ${cycles}`, `K_i = ${ki} %/rad`],
    unknown: "Integral del error y aporte u_I.",
    assumptions: ["Error constante durante el intervalo.", "Integración por rectángulos: I ← I + e·Δt."],
    principle: "u_I = K_i·∫e dt; en forma discreta, la suma de e·Δt.",
    plan: "Acumular e·Δt durante los ciclos y multiplicar por K_i.",
    steps: [
      ["Aporte por ciclo", `e·Δt = ${e}·${dt} = ${f(e * dt, 3)} rad`],
      ["Acumulado", `${f(e * dt, 3)}·${cycles} = ${f(I, 2)} rad`],
      ["Corrección", `u_I = ${ki}·${f(I, 2)} = ${f(ki * I, 2)} %`],
    ],
    result: `Después de ${f(cycles * dt, 2)} s la integral aporta ${f(ki * I, 1)} % de PWM extra.`,
    check: "La integral crece mientras el error no cambie de signo; si el error fuera cero, se mantendría constante.",
    meaning: "Si el motor está saturado y no puede alcanzar la referencia, la integral seguiría creciendo sin límite: hay que limitarla (anti-windup).",
    pitfall: "Olvidar multiplicar por Δt: la integral queda ligada a la frecuencia del ciclo y cambia si cambia el tiempo de ciclo.",
    variation: ["¿Cuánto aporta tras 2 s con el mismo error?", `u_I = ${ki}·${e}·2 = ${ki * e * 2} %.`],
    value: ki * I,
  });
}

function derivative(): WorkedEntry {
  const [e0, e1, dt, kd, noise] = [4, 7, 0.01, 0.02, 0.5];
  const d = (e1 - e0) / dt;
  return ex({
    title: "Derivada del error y su sensibilidad al ruido",
    problem: `El error pasa de ${e0} a ${e1} rad/s en ${dt} s con K_d = ${kd} %·s/(rad/s). ¿Qué aporta el término derivativo? ¿Y un salto de ruido de ${noise} rad/s en un ciclo?`,
    context: "La derivada anticipa: frena la corrección antes de pasarse, pero amplifica el ruido de la medición.",
    given: [`e_{k−1} = ${e0} rad/s`, `e_k = ${e1} rad/s`, `Δt = ${dt} s`, `K_d = ${kd} %·s/(rad/s)`, `ruido = ${noise} rad/s`],
    unknown: "Aporte u_D por el cambio real y por el ruido.",
    assumptions: ["Derivada por diferencia hacia atrás.", "Sin filtro en la derivada."],
    principle: "u_D = K_d·de/dt ≈ K_d·(e_k − e_{k−1})/Δt.",
    plan: "Calcular la pendiente del error y multiplicar por K_d; repetir con el salto de ruido.",
    steps: [
      ["Pendiente", `(${e1} − ${e0})/${dt} = ${f(d)} (rad/s)/s`],
      ["Aporte", `u_D = ${kd}·${f(d)} = ${f(kd * d, 2)} %`],
      ["Ruido", `${kd}·${noise}/${dt} = ${f((kd * noise) / dt, 2)} %`, "Un salto pequeño en un solo ciclo produce un pico de corrección."],
    ],
    result: `El cambio real aporta ${f(kd * d, 1)} % y un ruido de ${noise} rad/s ya produce ${f((kd * noise) / dt, 1)} %.`,
    check: "Con Δt la mitad, el mismo ruido produciría el doble de aporte: la derivada amplifica más cuanto más rápido es el ciclo.",
    meaning: "Filtra la medición o la derivada antes de subir K_d.",
    pitfall: "Derivar la referencia junto con el error: un cambio de setpoint produce un golpe de corrección (derivative kick).",
    variation: ["Si el error baja de 7 a 5 en 0.01 s, ¿qué signo tiene u_D?", `Negativo: ${kd}·(5 − 7)/0.01 = ${f((kd * (5 - 7)) / 0.01, 1)} %; frena la corrección.`],
    value: kd * d,
  });
}

function pid(): WorkedEntry {
  const [kp, ki, kd, e, ie, de] = [2, 0.5, 0.1, 4, 6, -10];
  const u = kp * e + ki * ie + kd * de;
  return ex({
    title: "Una iteración completa del PID",
    problem: `Con K_p = ${kp}, K_i = ${ki} 1/s y K_d = ${kd} s, el error actual es ${e}, su integral acumulada ${ie} y su derivada ${de} por segundo. ¿Cuál es la salida del controlador?`,
    context: "Cada ciclo del seguidor calcula exactamente esta suma; ver los tres términos por separado explica el comportamiento.",
    given: [`K_p = ${kp}`, `K_i = ${ki} 1/s`, `K_d = ${kd} s`, `e = ${e}`, `∫e dt = ${ie}`, `de/dt = ${de} 1/s`],
    unknown: "Salida u y aporte de cada término.",
    assumptions: ["Unidades del error coherentes en los tres términos.", "Sin saturación ni anti-windup activos en este ciclo."],
    principle: "u = K_p·e + K_i·∫e dt + K_d·de/dt.",
    plan: "Calcular cada término por separado y sumarlos.",
    steps: [
      ["Proporcional", `${kp}·${e} = ${kp * e}`],
      ["Integral", `${ki}·${ie} = ${ki * ie}`],
      ["Derivativo", `${kd}·(${de}) = ${f(kd * de)}`, "El error está bajando rápido: la derivada frena la corrección."],
      ["Suma", `u = ${kp * e} + ${ki * ie} + (${f(kd * de)}) = ${f(u)}`],
    ],
    result: `u = ${f(u)}. El término P domina; D resta porque el error ya está cayendo.`,
    check: "Si el error fuera constante (de/dt = 0), el término D no aportaría nada; si fuera cero desde siempre, solo quedaría la integral.",
    meaning: "Registrar los tres términos en la telemetría permite saber cuál causa una oscilación.",
    pitfall: "Ajustar las tres ganancias al mismo tiempo: no se sabe cuál produjo el cambio.",
    variation: ["Si el error se queda en 4 sin cambiar, ¿cuánto aporta el término D?", "Cero: la derivada de un error constante es cero."],
    value: u,
  });
}

function zieglerNichols(): WorkedEntry {
  const [Ku, Tu] = [6, 0.8];
  return ex({
    title: "Ganancias iniciales por Ziegler–Nichols",
    problem: `Con solo control P, el robot oscila de forma sostenida con K_u = ${Ku} y periodo T_u = ${Tu} s. ¿Qué ganancias PID iniciales propone Ziegler–Nichols?`,
    context: "La sintonización a ciegas consume la batería y el tiempo de práctica; este método da un punto de partida.",
    given: [`K_u = ${Ku}`, `T_u = ${Tu} s`],
    unknown: "K_p, K_i y K_d.",
    assumptions: ["La oscilación medida es sostenida (ni crece ni decae).", "Fórmulas clásicas del método de ganancia última."],
    principle: "K_p = 0.6·K_u ; K_i = 1.2·K_u/T_u ; K_d = 0.075·K_u·T_u.",
    plan: "Sustituir los dos datos medidos en las tres fórmulas.",
    steps: [
      ["Proporcional", `0.6·${Ku} = ${f(0.6 * Ku, 2)}`],
      ["Integral", `1.2·${Ku}/${Tu} = ${f((1.2 * Ku) / Tu, 2)} 1/s`],
      ["Derivativa", `0.075·${Ku}·${Tu} = ${f(0.075 * Ku * Tu, 3)} s`],
    ],
    result: `K_p = ${f(0.6 * Ku, 2)}, K_i = ${f((1.2 * Ku) / Tu, 2)} 1/s, K_d = ${f(0.075 * Ku * Tu, 3)} s.`,
    check: "K_p queda por debajo de K_u, que era el límite de oscilación: el sistema debería dejar de oscilar sostenidamente.",
    meaning: "Es un punto de partida agresivo; en un seguidor se suele bajar K_p y K_i después de probar en la pista.",
    pitfall: "Medir T_u a ojo con pocas oscilaciones: un error en T_u cambia K_i y K_d.",
    variation: ["Si T_u fuera 0.4 s con el mismo K_u, ¿qué K_i resulta?", `1.2·${Ku}/0.4 = ${f((1.2 * Ku) / 0.4, 1)} 1/s.`],
    value: 0.6 * Ku,
  });
}

export const WORKED_LINE_CONTROL: Record<string, WorkedEntry> = {
  "2.3-005": conversions(),
  "2.3-018": complexity(),
  "2.4-001": proportional(),
  "2.4-002": functions(),
  "2.4-003": trig(),
  "2.4-004": vectors(),
  "2.4-005": stats(),
  "2.4-006": sampling(),
  "2.4-007": emaFilter(),
  "2.4-008": movingAverage(),
  "2.4-009": normalization(),
  "2.4-010": controlError(),
  "2.4-011": setpoint(),
  "2.4-013": pControl(),
  "2.4-014": integral(),
  "2.4-015": derivative(),
  "2.4-016": pid(),
  "2.4-019": zieglerNichols(),
};
