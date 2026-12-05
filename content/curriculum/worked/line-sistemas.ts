/**
 * Ejemplos resueltos de Rescue Line: electrónica de potencia e instrumentación (2.2),
 * programación (2.3), control (2.4) y seguimiento de línea (2.5). Los números se calculan
 * aquí con las mismas fórmulas que muestra el texto; los valores que no vienen de una hoja de
 * datos citada en la unidad se marcan como ilustrativos.
 */
import { ex, f, type WorkedEntry } from "./kit";

const ILUS = "Valores ilustrativos: mide los de tu robot.";

/* 2.2 Electrónica */

function stallCurrent(): WorkedEntry {
  const [V, R, limit] = [6, 3.3, 1.2];
  const I = V / R;
  const D = (limit * R) / V;
  return ex({
    title: "Un motor atascado y el límite del driver",
    problem: `Un motor con resistencia de devanado de ${R} Ω se alimenta con ${V} V a través de un TB6612FNG. Si la rueda se atasca, ¿qué corriente toma? ¿Qué ciclo de trabajo máximo mantiene la corriente promedio en ${limit} A?`,
    context: "Atascado contra una pared o un escalón, el motor no genera fuerza contraelectromotriz y solo lo limita su resistencia.",
    given: [`V = ${V} V`, `R = ${R} Ω (medida con multímetro, ilustrativa)`, `Límite del TB6612FNG: ${limit} A promedio por canal (hoja de datos)`],
    unknown: "Corriente de bloqueo y ciclo de trabajo máximo.",
    assumptions: ["Rotor detenido: sin fuerza contraelectromotriz.", "Corriente continua en el devanado, de modo que la corriente promedio es aproximadamente D·V/R.", ILUS],
    principle: "I_bloqueo = V/R. Con PWM, el voltaje promedio es D·V y la corriente promedio, D·V/R.",
    plan: "Calcular I con el voltaje completo y despejar D del límite del driver.",
    steps: [
      ["Corriente de bloqueo", `I = ${V}/${R} = ${f(I, 2)} A`, "Supera el límite promedio del canal."],
      ["Ciclo máximo", `D = I_lím·R/V = ${limit}·${R}/${V} = ${f(D, 2)}`],
      ["En PWM de 8 bits", `${f(D, 2)}·255 ≈ ${Math.floor(D * 255)}`],
    ],
    result: `Atascado toma ${f(I, 2)} A; limitando el PWM a ${f(D * 100, 0)} % la corriente promedio queda en ${limit} A.`,
    check: `Unidades: V/Ω = A. Con D = 1 se recupera la corriente de bloqueo (${f(I, 2)} A), como debe ser.`,
    meaning: "Detectar el atasco (encoder sin pulsos con PWM alto) y bajar el PWM protege el driver y la batería.",
    pitfall: "Usar la corriente de la etiqueta en vacío: con la rueda libre el motor toma mucho menos que atascado.",
    variation: ["Con 7.4 V y la misma resistencia, ¿cuál es el ciclo máximo?", `D = ${limit}·${R}/7.4 = ${f((limit * R) / 7.4, 2)}.`],
    value: I,
  });
}

function driverEfficiency(): WorkedEntry {
  const [V, I, dropL, ron] = [7.4, 1, 2.5, 0.5];
  const dropT = I * ron;
  const effL = (V - dropL) / V;
  const effT = (V - dropT) / V;
  return ex({
    title: "Cuánta batería llega al motor con cada driver",
    problem: `Con ${V} V y ${I} A por motor, compara qué fracción de la potencia de la batería llega al motor con un L298N (caída de ${dropL} V) y con un TB6612FNG (resistencia de encendido de ${ron} Ω).`,
    context: "El driver que se calienta roba voltaje al motor y autonomía a la batería.",
    given: [`V = ${V} V`, `I = ${I} A`, `Caída del L298 a 1 A: ${dropL} V (dentro del rango 1.8–3.2 V de su hoja de datos)`, `R_on del TB6612FNG: ${ron} Ω (alto + bajo, típica en su hoja de datos)`],
    unknown: "Fracción de potencia útil con cada driver.",
    assumptions: ["Corriente constante de 1 A.", "Se ignoran las pérdidas en cables y conectores."],
    principle: "P_driver = V_caída·I ; fracción útil = (V − V_caída)/V, porque la corriente es la misma en el driver y el motor.",
    plan: "Calcular la caída de cada driver y dividir el voltaje que queda entre el de la batería.",
    steps: [
      ["Caída del TB6612FNG", `${I}·${ron} = ${f(dropT, 2)} V`],
      ["Fracción con L298N", `(${V} − ${dropL})/${V} = ${f(effL, 3)}`],
      ["Fracción con TB6612FNG", `(${V} − ${f(dropT, 2)})/${V} = ${f(effT, 3)}`],
    ],
    result: `Con el L298N llega el ${f(effL * 100, 0)} %; con el TB6612FNG, el ${f(effT * 100, 0)} %.`,
    check: "Las dos fracciones están entre 0 y 1, y el driver con menos caída entrega más; con caída cero llegaría el 100 %.",
    meaning: `Con el L298N el motor recibe ${f(V - dropL, 1)} V en lugar de ${V}: gira más lento con el mismo PWM y la batería dura menos.`,
    pitfall: "Comparar solo la corriente máxima: el L298 admite más corriente, pero en un robot pequeño su caída pesa más.",
    variation: [`Si la caída del L298 llega a 3.2 V, ¿qué fracción llega?`, `(${V} − 3.2)/${V} = ${f((V - 3.2) / V, 3)}.`],
    value: effL,
  });
}

function scopeDuty(): WorkedEntry {
  const [vdiv, high, tdiv, periodDiv, onDiv] = [2, 2.5, 0.2, 5.12, 2];
  const Vp = vdiv * high;
  const T = tdiv * periodDiv;
  const freq = 1000 / T;
  const D = onDiv / periodDiv;
  return ex({
    title: "Leer un PWM en la pantalla del osciloscopio",
    problem: `En el osciloscopio, con ${vdiv} V/div y ${tdiv} ms/div, un PWM sube ${high} divisiones, su periodo ocupa ${periodDiv} divisiones y el nivel alto dura ${onDiv} divisiones. ¿Amplitud, frecuencia, ciclo de trabajo y voltaje promedio?`,
    context: "Medir el PWM real confirma que el programa genera lo que crees antes de culpar al motor.",
    given: [`${vdiv} V/div`, `${tdiv} ms/div`, `Altura: ${high} div`, `Periodo: ${periodDiv} div`, `Nivel alto: ${onDiv} div`],
    unknown: "V_pico, f, D y V_promedio.",
    assumptions: ["Señal rectangular ideal.", "Lecturas de divisiones aproximadas a la décima o centésima."],
    principle: "Valor = divisiones · escala; f = 1/T; D = t_alto/T; V_prom = D·V_pico.",
    plan: "Convertir divisiones a voltios y milisegundos, y luego calcular f, D y el promedio.",
    steps: [
      ["Amplitud", `${high}·${vdiv} = ${f(Vp, 2)} V`],
      ["Periodo", `${periodDiv}·${tdiv} ms = ${f(T, 3)} ms`],
      ["Frecuencia", `1/${f(T, 3)} ms = ${f(freq, 0)} Hz`],
      ["Ciclo de trabajo", `${onDiv}/${periodDiv} = ${f(D, 3)}`],
      ["Promedio", `${f(D, 3)}·${f(Vp, 2)} = ${f(D * Vp, 2)} V`],
    ],
    result: `Pulso de ${f(Vp, 1)} V a unos ${f(freq, 0)} Hz con ${f(D * 100, 0)} % de ciclo: ${f(D * Vp, 2)} V de promedio.`,
    check: "La frecuencia coincide con la del PWM de los pines 5 y 6 del UNO (unos 980 Hz), y D·255 ≈ 100 sería el analogWrite esperado.",
    meaning: `Si el programa usa analogWrite(pin, 100), ${f(100 / 255, 3)} ≈ ${f(D, 3)} confirma que la señal es la correcta.`,
    pitfall: "Leer el periodo de flanco de subida a flanco de bajada: eso es solo el tiempo en alto.",
    variation: ["Con 0.5 ms/div, ¿cuántas divisiones ocupará el mismo periodo?", `${f(T, 3)}/0.5 = ${f(T / 0.5, 2)} div.`],
    value: freq,
  });
}

/* 2.3 Programación */

function arrayArgmax(): WorkedEntry {
  const s = [120, 340, 910, 780, 150];
  const steps: [string, string][] = [];
  let best = 0;
  for (let i = 1; i < s.length; i++) {
    const before = best;
    if (s[i]! > s[best]!) best = i;
    steps.push([`i = ${i}`, `s[${i}] = ${s[i]} ${s[i]! > s[before]! ? `> s[${before}] = ${s[before]} → mejor = ${i}` : `≤ s[${before}] = ${s[before]} → mejor sigue en ${before}`}`]);
  }
  return ex({
    title: "Qué sensor ve más negro",
    problem: `int s[5] = {${s.join(", ")}}; guarda las lecturas de cinco sensores de izquierda a derecha. Recorre el arreglo y di qué índice tiene la lectura más alta.`,
    context: "Con un arreglo, el mismo ciclo sirve para 3, 5 u 8 sensores: solo cambia N.",
    given: [`s = {${s.join(", ")}}`, "N = 5; índices de 0 a 4", "Lectura alta = superficie oscura"],
    unknown: "Índice del máximo.",
    assumptions: ["Sensores calibrados con la misma escala.", ILUS],
    principle: "Recorrer de 0 a N − 1 guardando el índice del mayor visto hasta ahora.",
    plan: "Empezar con mejor = 0 y comparar cada elemento con s[mejor].",
    steps: [["Inicio", `mejor = 0 (s[0] = ${s[0]})`], ...steps],
    result: `El máximo está en el índice ${best} (${s[best]}): la línea queda bajo el sensor central.`,
    check: "El ciclo hizo 4 comparaciones (N − 1) y nunca leyó s[5], que no existe.",
    meaning: "El índice del máximo da la posición gruesa de la línea; la posición ponderada la afina.",
    pitfall: "Escribir for (i = 0; i <= 5; i++): lee s[5], memoria ajena, sin error de compilación.",
    variation: ["Si s = {900, 340, 910, 780, 150}, ¿qué índice gana?", "El 2: 910 > 900."],
    value: best,
  });
}

function matrixMemory(): WorkedEntry {
  const [R, C, r, c, bytes, sram] = [8, 10, 3, 7, 2, 2048];
  const idx = r * C + c;
  const total = R * C * bytes;
  return ex({
    title: "Dónde vive mapa[3][7] y cuánta memoria gasta el mapa",
    problem: `En un Arduino UNO, int mapa[${R}][${C}]. ¿En qué posición lineal está mapa[${r}][${c}], a cuántos bytes del inicio, y qué parte de los ${sram} bytes de SRAM ocupa la matriz?`,
    context: "El UNO tiene muy poca RAM: una matriz grande puede dejar sin espacio al resto del programa.",
    given: [`${R} filas, ${C} columnas`, `int ocupa ${bytes} bytes en el ATmega328P`, `SRAM = ${sram} bytes (hoja de datos)`],
    unknown: "Posición lineal, desplazamiento en bytes y fracción de SRAM.",
    assumptions: ["Almacenamiento por filas (así lo hace C++)."],
    principle: "posición = f·C + c ; bytes = posición·sizeof(int).",
    plan: "Calcular la posición, multiplicar por el tamaño del entero y comparar el total con la SRAM.",
    steps: [
      ["Posición", `${r}·${C} + ${c} = ${idx}`],
      ["Desplazamiento", `${idx}·${bytes} = ${idx * bytes} bytes`],
      ["Total", `${R}·${C}·${bytes} = ${total} bytes`],
      ["Fracción de SRAM", `${total}/${sram} = ${f((total / sram) * 100, 1)} %`],
    ],
    result: `mapa[${r}][${c}] es el elemento ${idx}, a ${idx * bytes} bytes del inicio; la matriz usa ${f((total / sram) * 100, 1)} % de la SRAM.`,
    check: `La última celda, mapa[${R - 1}][${C - 1}], da ${(R - 1) * C + C - 1} = R·C − 1: la fórmula no se sale del arreglo.`,
    meaning: "Si cada celda solo guarda 0 o 1, un byte (o un bit) por celda reduce la memoria a la mitad o a la dieciseisava parte.",
    pitfall: "Calcular f·R + c (con el número de filas): da posiciones repetidas y escribe sobre otras celdas.",
    variation: ["En un ESP32, donde int ocupa 4 bytes, ¿cuántos bytes usa la misma matriz?", `${R}·${C}·4 = ${R * C * 4} bytes.`],
    value: idx,
  });
}

function nonBlocking(): WorkedEntry {
  const [v, d] = [30, 500];
  const blind = (v * d) / 1000;
  return ex({
    title: "Lo que el robot no ve durante un delay()",
    problem: `Un seguidor a ${v} cm/s hace parpadear un LED con delay(${d}) dentro de loop(). ¿Cuánto avanza sin leer los sensores? ¿Y si el parpadeo se hace con millis() y el loop tarda 2 ms?`,
    context: "delay() detiene todo el programa: el robot sigue moviéndose con la última orden.",
    given: [`v = ${v} cm/s`, `delay(${d})`, "loop no bloqueante: 2 ms por vuelta (ilustrativo)"],
    unknown: "Distancia recorrida entre dos lecturas en cada caso.",
    assumptions: ["Velocidad constante.", ILUS],
    principle: "Distancia ciega = v·(tiempo entre lecturas).",
    plan: "Multiplicar la velocidad por el tiempo sin leer en cada versión.",
    steps: [
      ["Con delay()", `${v} cm/s · ${d / 1000} s = ${f(blind, 1)} cm`],
      ["Con millis()", `${v} cm/s · 0.002 s = ${f(v * 0.002, 2)} cm`],
      ["Lecturas por segundo", `1/${d / 1000} = ${f(1000 / d, 0)} frente a 1/0.002 = 500`],
    ],
    result: `Con delay(${d}) avanza ${f(blind, 0)} cm a ciegas; con millis(), ${f(v * 0.002, 2)} cm.`,
    check: `cm/s · s = cm. ${f(blind, 0)} cm es más que el ancho de una curva cerrada: el robot se saldría.`,
    meaning: "Las tareas lentas (LED, telemetría) se programan con millis() para que la lectura de sensores no espere.",
    pitfall: "Reducir el delay a 50 ms y creer que ya está resuelto: siguen siendo 1.5 cm a ciegas en cada vuelta.",
    variation: ["Con delay(100) a 50 cm/s, ¿cuánto avanza a ciegas?", `${f(50 * 0.1, 1)} cm.`],
    value: blind,
  });
}

function pollingLoss(): WorkedEntry {
  const [rate, loopMs] = [400, 30];
  const reads = 1000 / loopMs;
  const maxSeen = reads / 2;
  const lost = 1 - maxSeen / rate;
  return ex({
    title: "Pulsos perdidos sin interrupciones",
    problem: `Un encoder da ${rate} pulsos/s y loop() tarda ${loopMs} ms. Leyendo el pin una vez por vuelta, ¿cuántos pulsos se pueden contar como máximo? ¿Y con una interrupción?`,
    context: "Contar pulsos en loop() funciona en el escritorio con la rueda lenta y falla en la pista.",
    given: [`${rate} pulsos/s`, `loop() = ${loopMs} ms`],
    unknown: "Fracción de pulsos perdidos por sondeo.",
    assumptions: ["Para notar un pulso hay que ver el pin en bajo y luego en alto: al menos dos lecturas por pulso."],
    principle: "Pulsos detectables por sondeo ≤ lecturas por segundo / 2. Una interrupción se dispara en cada flanco, sin importar loop().",
    plan: "Calcular lecturas por segundo, el máximo detectable y la fracción perdida.",
    steps: [
      ["Lecturas por segundo", `1000/${loopMs} = ${f(reads, 1)}`],
      ["Pulsos detectables", `${f(reads, 1)}/2 = ${f(maxSeen, 1)} por segundo como máximo`],
      ["Fracción perdida", `1 − ${f(maxSeen, 1)}/${rate} = ${f(lost * 100, 1)} %`],
      ["Intervalo entre pulsos", `1/${rate} s = ${f(1000 / rate, 2)} ms: la ISR debe durar mucho menos`],
    ],
    result: `Por sondeo se pierde al menos el ${f(lost * 100, 0)} % de los pulsos; con attachInterrupt en el pin 2 o 3 se cuentan todos.`,
    check: "Coincide con la idea de la unidad: con 400 pulsos/s y 30 ms por vuelta se pierde más del 90 %.",
    meaning: "La distancia medida saldría unas 24 veces menor que la real: la odometría quedaría inservible.",
    pitfall: "Poner Serial.print dentro de la ISR para depurar: tarda más que el intervalo entre pulsos.",
    variation: ["Si loop() tarda 1 ms, ¿cuántos pulsos/s se pueden detectar por sondeo?", "1000/1/2 = 500: alcanzaría justo, sin margen."],
    value: lost,
  });
}

/* 2.4 Control */

function hysteresis(): WorkedEntry {
  const [th, noise, low, high] = [500, 8, 480, 520];
  return ex({
    title: "Histéresis que no tiembla con el ruido",
    problem: `Una lectura oscila ±${noise} cuentas por ruido alrededor de ${th}. Con un umbral único en ${th}, ¿conmuta la salida por el ruido? ¿Y con histéresis (enciende sobre ${high}, apaga bajo ${low})?`,
    context: "Un control ON/OFF que conmuta por ruido desgasta relés y hace vibrar los motores.",
    given: [`Umbral único: ${th}`, `Ruido: ±${noise} cuentas`, `Banda: ${low}–${high}`],
    unknown: "Si el ruido basta para conmutar en cada caso.",
    assumptions: ["Ruido acotado a ±8 cuentas.", ILUS],
    principle: "Con histéresis la salida solo cambia si la señal recorre toda la banda; el ruido no la cruza si su pico a pico es menor que el ancho.",
    plan: "Comparar el pico a pico del ruido con la distancia que hay que recorrer para conmutar.",
    steps: [
      ["Pico a pico del ruido", `2·${noise} = ${2 * noise} cuentas`],
      ["Umbral único", `una señal entre ${th - noise} y ${th + noise} cruza ${th} una y otra vez`],
      ["Ancho de la banda", `${high} − ${low} = ${high - low} cuentas`],
      ["Comparación", `${2 * noise} < ${high - low}: el ruido solo no cruza la banda`],
    ],
    result: `Con umbral único conmuta por ruido; con la banda de ${high - low} cuentas, no.`,
    check: "Si la banda fuera de 10 cuentas (menor que 16), el ruido volvería a conmutar la salida.",
    meaning: "El precio es que la variable controlada oscila con una amplitud de al menos el ancho de la banda.",
    pitfall: "Hacer la banda enorme: elimina el temblor pero deja oscilaciones grandes y lentas.",
    variation: ["Con ruido de ±25 cuentas, ¿basta la misma banda?", "No: 50 > 40; habría que ensancharla o filtrar."],
    value: high - low,
  });
}

function windup(): WorkedEntry {
  const [Ki, e1, t1, e2] = [2, 30, 2, -10];
  const I = Ki * e1 * t1;
  const tUnwind = I / (Ki * Math.abs(e2));
  return ex({
    title: "Cuánto tarda en descargarse una integral acumulada",
    problem: `Un PID con Ki = ${Ki} s⁻¹ queda saturado ${t1} s con error ${e1}. Después el error cambia a ${e2}. Sin anti-windup, ¿cuánto acumuló el término integral y cuánto tarda en volver a cero?`,
    context: "Mientras el motor está al tope, la integral sigue creciendo aunque no tenga efecto.",
    given: [`Ki = ${Ki} s⁻¹`, `Error saturado: ${e1} durante ${t1} s`, `Error posterior: ${e2}`],
    unknown: "Término integral acumulado y tiempo de descarga.",
    assumptions: ["Integral que parte de cero.", "Errores constantes en cada tramo.", ILUS],
    principle: "I = Ki·∫e dt. Con error constante, I crece o baja a ritmo Ki·e.",
    plan: "Integrar el primer tramo y dividir lo acumulado entre el ritmo de descarga.",
    steps: [
      ["Acumulado", `${Ki}·${e1}·${t1} = ${I}`],
      ["Ritmo de descarga", `${Ki}·${Math.abs(e2)} = ${Ki * Math.abs(e2)} por segundo`],
      ["Tiempo", `${I}/${Ki * Math.abs(e2)} = ${f(tUnwind, 1)} s`],
    ],
    result: `La integral acumuló ${I} y tarda ${f(tUnwind, 0)} s en descargarse: durante ese tiempo empuja hacia el lado equivocado.`,
    check: "El tiempo de descarga (6 s) es mayor que el de saturación (2 s) porque el error de regreso es menor.",
    meaning: "Con anti-windup (dejar de integrar mientras se satura) el acumulado sería casi cero y el sobrepaso desaparecería.",
    pitfall: "Bajar Kp para arreglar el sobrepaso: el problema está en la integral, no en el término proporcional.",
    variation: ["Si el error de regreso fuera −30, ¿cuánto tardaría?", `${I}/(${Ki}·30) = ${f(I / (Ki * 30), 0)} s.`],
    value: tUnwind,
  });
}

function discreteStability(): WorkedEntry {
  const [T, K1, K2] = [0.02, 60, 120];
  const p1 = 1 - K1 * T;
  const p2 = 1 - K2 * T;
  const e0 = 10;
  const seq = (p: number) => [0, 1, 2, 3].map((k) => f(e0 * p ** k, 2)).join(", ");
  return ex({
    title: "La ganancia que vuelve inestable un control muestreado",
    problem: `Un control de rumbo ordena ω = K·e y se actualiza cada ${T * 1000} ms. El error cumple e[k+1] = (1 − K·T)·e[k]. ¿Qué pasa con K = ${K1} y con K = ${K2} s⁻¹? ¿Cuál es la K máxima estable?`,
    context: "Subir la ganancia acelera la corrección… hasta que el robot corrige de más en cada muestra.",
    given: [`T = ${T} s`, `K = ${K1} y ${K2} s⁻¹`, `e[0] = ${e0}°`],
    unknown: "Evolución del error y límite de estabilidad.",
    assumptions: ["Robot que gira exactamente a la ω ordenada durante cada periodo.", "Sin saturación."],
    principle: "e[k] = (1 − K·T)^k·e[0]: converge solo si |1 − K·T| < 1, es decir 0 < K < 2/T.",
    plan: "Calcular el factor de cada K, iterar unas muestras y despejar el límite.",
    steps: [
      [`Factor con K = ${K1}`, `1 − ${K1}·${T} = ${f(p1, 2)} → e = ${seq(p1)}`],
      [`Factor con K = ${K2}`, `1 − ${K2}·${T} = ${f(p2, 2)} → e = ${seq(p2)}`],
      ["Límite", `K < 2/T = 2/${T} = ${f(2 / T, 0)} s⁻¹`],
    ],
    result: `Con K = ${K1} el error se reduce alternando de signo; con K = ${K2} crece en cada muestra. El límite es K = ${f(2 / T, 0)} s⁻¹.`,
    check: "Con K·T = 1 el error se anularía en una sola muestra: es el caso más rápido posible del modelo.",
    meaning: "Muestrear más rápido sube el límite; con retardos reales el límite práctico es menor que 2/T.",
    pitfall: "Sintonizar a la velocidad de prueba y no volver a revisar al cambiar el periodo del loop.",
    variation: ["Si el loop pasa a 10 ms, ¿cuál es la K máxima?", `2/0.01 = ${f(2 / 0.01, 0)} s⁻¹.`],
    value: 2 / T,
  });
}

/* 2.5 Seguimiento de línea */

function pidWheels(): WorkedEntry {
  const [v, Kp, Kd, e, de, vmax] = [40, 6, 0.4, 1.5, -5, 60];
  const u = Kp * e + Kd * de;
  return ex({
    title: "De la desviación a la velocidad de cada rueda",
    problem: `El robot va a ${v} cm/s con la línea ${e} cm a la derecha del centro, y el error baja a ${Math.abs(de)} cm/s. Con Kp = ${Kp} s⁻¹ y Kd = ${Kd}, ¿qué velocidad recibe cada rueda?`,
    context: "El PID de seguimiento convierte la posición de la línea en una diferencia de velocidades.",
    given: [`v = ${v} cm/s`, `e = ${e} cm`, `de/dt = ${de} cm/s`, `Kp = ${Kp} s⁻¹`, `Kd = ${Kd}`, `v_máx = ${vmax} cm/s`],
    unknown: "v_izq y v_der.",
    assumptions: ["Se omite la acción integral (Ki = 0).", "Convención de la unidad: v_izq = v + u, v_der = v − u.", ILUS],
    principle: "u = Kp·e + Kd·de/dt ; v_izq = v + u ; v_der = v − u.",
    plan: "Calcular cada término de u, sumarlos y repartir la corrección entre las ruedas.",
    steps: [
      ["Proporcional", `${Kp}·${e} = ${f(Kp * e, 2)} cm/s`],
      ["Derivativo", `${Kd}·(${de}) = ${f(Kd * de, 2)} cm/s`, "El error ya está bajando: la derivada frena la corrección."],
      ["Corrección", `u = ${f(u, 2)} cm/s`],
      ["Ruedas", `v_izq = ${v} + ${f(u, 2)} = ${f(v + u, 2)} ; v_der = ${v} − ${f(u, 2)} = ${f(v - u, 2)}`],
    ],
    result: `Rueda izquierda a ${f(v + u, 0)} cm/s y derecha a ${f(v - u, 0)} cm/s: el robot gira hacia la línea.`,
    check: `Ninguna rueda pasa de ${vmax} cm/s ni queda negativa; el promedio sigue siendo ${v} cm/s.`,
    meaning: "Sin el término derivativo la corrección sería de 9 cm/s y el robot cruzaría la línea con más fuerza.",
    pitfall: "Invertir el signo de la corrección: el robot se aleja de la línea en cuanto se desvía.",
    variation: ["Si el error sube a 3 cm y de/dt = 0, ¿qué velocidades da?", `u = ${Kp * 3} → ${v + Kp * 3} y ${v - Kp * 3} cm/s.`],
    value: u,
  });
}

function normalize(): WorkedEntry {
  const [mn, mx, raw, minRange] = [80, 920, 500, 200];
  const n = (raw - mn) / (mx - mn);
  const [mn2, mx2] = [300, 380];
  return ex({
    title: "Normalizar una lectura con la calibración automática",
    problem: `Tras el barrido, un sensor registró mínimo ${mn} y máximo ${mx}. ¿Cuánto vale una lectura de ${raw} en la escala 0–1000? Otro sensor registró ${mn2}–${mx2}: ¿es válida su calibración si se exige un rango de ${minRange}?`,
    context: "La calibración automática hace que todos los sensores hablen en la misma escala.",
    given: [`Sensor A: mín ${mn}, máx ${mx}`, `Lectura: ${raw}`, `Sensor B: mín ${mn2}, máx ${mx2}`, `Rango mínimo exigido: ${minRange}`],
    unknown: "Lectura normalizada de A y validez de B.",
    assumptions: ["Respuesta lineal entre mínimo y máximo.", ILUS],
    principle: "n = (x − mín)/(máx − mín), escalado a 0–1000; un rango pequeño indica que el sensor no vio la línea.",
    plan: "Normalizar la lectura de A y comparar el rango de B con el mínimo exigido.",
    steps: [
      ["Rango de A", `${mx} − ${mn} = ${mx - mn}`],
      ["Lectura normalizada", `(${raw} − ${mn})/${mx - mn} = ${f(n, 3)} → ${f(n * 1000, 0)}`],
      ["Rango de B", `${mx2} − ${mn2} = ${mx2 - mn2} < ${minRange}`],
    ],
    result: `La lectura de A vale ${f(n * 1000, 0)} de 1000; la calibración de B no es válida y hay que repetir el barrido.`,
    check: `Con x = ${mn} la fórmula da 0 y con x = ${mx} da 1000: los extremos están bien.`,
    meaning: "Un sensor con rango pequeño daría posiciones de línea falsas: mejor detenerse y avisar.",
    pitfall: "Dividir sin comprobar el rango: si máx = mín, la división entre cero rompe el programa.",
    variation: ["Con la misma calibración, ¿cuánto vale una lectura de 920?", "(920 − 80)/840 = 1 → 1000."],
    value: n * 1000,
  });
}

function crossingSamples(): WorkedEntry {
  const [w, v, fs, m, vFast] = [2, 40, 200, 3, 120];
  const t = w / v;
  const n = t * fs;
  const nFast = (w / vFast) * fs;
  return ex({
    title: "¿Cuántas muestras dura un cruce bajo el sensor?",
    problem: `Una línea perpendicular de ${w} cm pasa bajo el arreglo a ${v} cm/s; los sensores se leen ${fs} veces por segundo. ¿Cuántas muestras la ven? ¿Alcanza para exigir ${m} muestras seguidas? ¿Y a ${vFast} cm/s?`,
    context: "Pedir varias muestras seguidas evita falsos cruces, pero a mucha velocidad puede perder los reales.",
    given: [`Ancho de la línea: ${w} cm (hipotético: confirma en las reglas vigentes)`, `v = ${v} y ${vFast} cm/s`, `f_s = ${fs} Hz`, `m = ${m} muestras`],
    unknown: "Muestras sobre la línea en cada velocidad.",
    assumptions: ["Cruce perpendicular.", ILUS],
    principle: "Tiempo sobre la línea = ancho/v ; muestras = tiempo·f_s.",
    plan: "Calcular el tiempo sobre la línea y multiplicarlo por la frecuencia de muestreo.",
    steps: [
      ["Tiempo a 40 cm/s", `${w}/${v} = ${f(t, 3)} s`],
      ["Muestras", `${f(t, 3)}·${fs} = ${f(n, 1)}`],
      ["A 120 cm/s", `${w}/${vFast}·${fs} = ${f(nFast, 2)}`],
    ],
    result: `A ${v} cm/s la línea dura ${f(n, 0)} muestras y la regla de ${m} seguidas funciona; a ${vFast} cm/s solo ${f(nFast, 1)}: queda al límite.`,
    check: "Unidades: cm ÷ cm/s = s; s·Hz = muestras. Al triplicar la velocidad, las muestras bajan a un tercio.",
    meaning: "Si se acelera el robot, hay que leer más rápido o bajar m, aceptando más falsos positivos.",
    pitfall: "Sintonizar m con el robot lento y no revisarlo al subir la velocidad.",
    variation: ["A 80 cm/s, ¿cuántas muestras ve?", `${w}/80·${fs} = ${f((w / 80) * fs, 1)}.`],
    value: n,
  });
}

export const WORKED_LINE_SISTEMAS: Record<string, WorkedEntry> = {
  "2.2-011": stallCurrent(),
  "2.2-016": driverEfficiency(),
  "2.2-032": scopeDuty(),
  "2.3-006": arrayArgmax(),
  "2.3-007": matrixMemory(),
  "2.3-014": nonBlocking(),
  "2.3-015": pollingLoss(),
  "2.4-012": hysteresis(),
  "2.4-017": windup(),
  "2.4-018": discreteStability(),
  "2.5-015": pidWheels(),
  "2.5-005": normalize(),
  "2.5-007": crossingSamples(),
};
