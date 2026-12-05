/**
 * Ejemplos resueltos de especializaciones (sección 4.1), segunda tanda. Los parámetros de
 * radios, baterías y motores son ilustrativos y así se declaran; las fórmulas son las estándar
 * (Grübler, atmósfera estándar, modelo log-distancia, Q-learning, primer orden). La plataforma no
 * ejecuta ROS 2: el ejemplo de tópicos es un cálculo de tamaños y tasas.
 */
import { ex, f, type WorkedEntry } from "./kit";

const ILUS = "Valores ilustrativos: usa los de tu equipo.";

function grubler(): WorkedEntry {
  const mech: [string, number, number][] = [
    ["Brazo de 2 articulaciones", 3, 2],
    ["Brazo de 3 articulaciones", 4, 3],
    ["Cuadrilátero articulado (4 barras)", 4, 4],
  ];
  const M = (n: number, j: number) => 3 * (n - 1) - 2 * j;
  return ex({
    title: "Contar grados de libertad con la fórmula de Grübler",
    problem: "Para tres mecanismos planos con articulaciones de giro, cuenta los grados de libertad: un brazo de 2 articulaciones, uno de 3 y un cuadrilátero articulado. ¿Cuáles pueden colocar y además orientar la pinza en el plano?",
    context: "Cada cuerpo libre en el plano tiene 3 GDL; cada articulación de giro le quita 2.",
    given: mech.map(([n, b, j]) => `${n}: ${b} cuerpos (incluida la base), ${j} articulaciones`),
    unknown: "GDL de cada mecanismo.",
    assumptions: ["Mecanismos planos; solo articulaciones de giro (1 GDL cada una)."],
    principle: "Grübler: M = 3(n − 1) − 2j, con n cuerpos (la base cuenta) y j articulaciones de 1 GDL.",
    plan: "Aplicar la fórmula y comparar con los 3 GDL necesarios para posición y orientación en el plano.",
    steps: mech.map(([n, b, j]) => [n, `3(${b} − 1) − 2·${j} = ${M(b, j)}`] as [string, string]),
    result: `El brazo de 2 articulaciones tiene ${M(3, 2)} GDL (coloca, no orienta), el de 3 tiene ${M(4, 3)} (coloca y orienta) y el cuadrilátero, ${M(4, 4)}: un solo motor lo mueve todo.`,
    check: "En una cadena abierta, M es igual al número de articulaciones: 2 y 3, como da la fórmula.",
    meaning: "El cuadrilátero se usa en pinzas y levantadores justamente porque un motor basta.",
    pitfall: "Contar el motor de la pinza como un GDL del posicionamiento: abre y cierra, no mueve el punto.",
    variation: ["¿Cuántos GDL tiene una cadena cerrada de 5 barras con 5 articulaciones?", `${M(5, 5)}.`],
    value: M(4, 4),
  });
}

function barometer(): WorkedEntry {
  const alt = (p: number, p0: number) => 44330 * (1 - (p / p0) ** (1 / 5.255));
  const p = 990;
  const [p0std, p0day] = [1013.25, 1003];
  const h1 = alt(p, p0std);
  const h2 = alt(p, p0day);
  const floor = 3;
  const dp = p0std - p0std * (1 - floor / 44330) ** 5.255;
  return ex({
    title: "Altitud con un barómetro y la presión del día",
    problem: `Un barómetro lee ${p} hPa. ¿Qué altitud calcula con la referencia estándar (${p0std} hPa)? ¿Y si la presión del día a nivel del mar es ${p0day} hPa? ¿Cuánto cambia la presión al subir un piso de ${floor} m?`,
    context: "La presión baja con la altura, pero también cambia con el clima: sin la referencia del día, la altitud absoluta se equivoca.",
    given: [`p = ${p} hPa`, `p₀ estándar = ${p0std} hPa`, `p₀ del día = ${p0day} hPa`],
    unknown: "Altitud con cada referencia y Δp por piso.",
    assumptions: ["Fórmula de la atmósfera estándar que usan las hojas de datos de los barómetros digitales."],
    principle: "h = 44330·(1 − (p/p₀)^(1/5.255)) m.",
    plan: "Aplicar la fórmula con ambas referencias y despejar Δp para 3 m.",
    steps: [
      ["Referencia estándar", `h = ${f(h1, 1)} m`],
      ["Referencia del día", `h = ${f(h2, 1)} m`],
      ["Diferencia", `${f(h1 - h2, 1)} m solo por el clima`],
      ["Un piso", `Δp ≈ ${f(dp, 2)} hPa por ${floor} m`],
    ],
    result: `Con la referencia estándar calcula ${f(h1, 0)} m; con la del día, ${f(h2, 0)} m: ${f(h1 - h2, 0)} m de diferencia. Un piso cambia la presión unos ${f(dp, 2)} hPa.`,
    check: `Cerca del nivel del mar la presión baja unos 12 hPa por cada 100 m: ${f(1013.25 - 990, 2)} hPa ↔ ≈ ${f(((1013.25 - 990) / 12) * 100, 0)} m, del orden de lo calculado.`,
    meaning: "Para medir cambios de altura (subir una rampa, un piso) basta la diferencia de presión; para la altitud absoluta hace falta la referencia del día.",
    pitfall: "Comparar lecturas de días distintos como si la altura hubiera cambiado.",
    variation: ["Si la presión baja 1 hPa sin moverse, ¿cuánto «sube» la altitud calculada?", `≈ ${f(alt(p - 1, p0std) - h1, 1)} m.`],
    value: h1,
  });
}

function oledBus(): WorkedEntry {
  const addr = 0x3d;
  const [w, h] = [128, 64];
  const bytes = (w * h) / 8 + 2;
  const time = (hz: number) => ((bytes * 9) / hz) * 1000;
  return ex({
    title: "Cuánto tarda en refrescarse una pantalla OLED por I2C",
    problem: `Una pantalla monocromática de ${w} × ${h} está en la dirección 0x${addr.toString(16).toUpperCase()}. ¿Qué byte de dirección se envía al escribir? Si cada refresco manda la imagen completa, ¿cuánto tarda a 100 kHz y a 400 kHz?`,
    context: "En I2C cada byte viaja con un bit de reconocimiento (ACK): 9 ciclos de reloj por byte.",
    given: [`Pantalla: ${w} × ${h}, 1 bit por píxel`, `Dirección: 0x${addr.toString(16).toUpperCase()}`, "Bus a 100 kHz o 400 kHz"],
    unknown: "Byte de dirección y tiempo de refresco.",
    assumptions: ["Una transacción con dirección, un byte de control y la imagen; sin contar inicio, parada ni pausas."],
    principle: "Byte de dirección = dirección·2 + R/W. Tiempo = bytes·9 / frecuencia.",
    plan: "Calcular el byte, el tamaño de la imagen y el tiempo.",
    steps: [
      ["Dirección", `0x${addr.toString(16).toUpperCase()}·2 + 0 = 0x${(addr * 2).toString(16).toUpperCase()}`],
      ["Imagen", `${w}·${h}/8 = ${(w * h) / 8} bytes + 2 = ${bytes} bytes`],
      ["100 kHz", `${bytes}·9/100 000 = ${f(time(100e3), 1)} ms`],
      ["400 kHz", `${bytes}·9/400 000 = ${f(time(400e3), 1)} ms → hasta ${f(1000 / time(400e3), 0)} refrescos/s`],
    ],
    result: `Se envía 0x${(addr * 2).toString(16).toUpperCase()}; la imagen tarda ${f(time(100e3), 0)} ms a 100 kHz y ${f(time(400e3), 0)} ms a 400 kHz.`,
    check: `400/100 = 4: el tiempo baja exactamente a la cuarta parte (${f(time(100e3) / time(400e3), 1)}).`,
    meaning: "Si la pantalla comparte bus con sensores, un refresco completo los bloquea: conviene actualizar solo lo que cambia o hacerlo pocas veces por segundo.",
    pitfall: "Refrescar la pantalla en cada vuelta del loop de control: el loop se vuelve 23 ms más lento.",
    variation: ["¿Qué byte se envía para la dirección 0x3C?", "0x78."],
    value: time(400e3),
  });
}

function wifiBudget(): WorkedEntry {
  const [r1, n, d, walls, lw, sens] = [-40, 3, 15, 2, 5, -90];
  const rssi = r1 - 10 * n * Math.log10(d) - walls * lw;
  const margin = rssi - sens;
  const want = 10;
  const dMax = 10 ** ((r1 - walls * lw - (sens + want)) / (10 * n));
  return ex({
    title: "Presupuesto de enlace Wi-Fi a través de dos paredes",
    problem: `A 1 m el robot recibe ${r1} dBm. Con exponente de pérdidas n = ${n}, ${walls} paredes de ${lw} dB y sensibilidad de ${sens} dBm, ¿qué RSSI y margen hay a ${d} m? ¿Hasta qué distancia queda un margen de ${want} dB?`,
    context: "El margen dice cuánta pérdida extra (una persona, una puerta) tolera el enlace antes de caerse.",
    given: [`RSSI a 1 m: ${r1} dBm`, `n = ${n}`, `${walls} paredes × ${lw} dB`, `Sensibilidad: ${sens} dBm`],
    unknown: "RSSI, margen y distancia máxima.",
    assumptions: ["Modelo log-distancia; los valores de n y de pared son ilustrativos: mídelos en tu sitio."],
    principle: "RSSI(d) = RSSI(1 m) − 10·n·log₁₀(d) − pérdidas de paredes; margen = RSSI − sensibilidad.",
    plan: "Calcular el RSSI, restar la sensibilidad y despejar d para el margen deseado.",
    steps: [
      ["Distancia", `10·${n}·log₁₀(${d}) = ${f(10 * n * Math.log10(d), 1)} dB`],
      ["RSSI", `${r1} − ${f(10 * n * Math.log10(d), 1)} − ${walls * lw} = ${f(rssi, 1)} dBm`],
      ["Margen", `${f(rssi, 1)} − (${sens}) = ${f(margin, 1)} dB`],
      ["Distancia para 10 dB", `10^((${r1} − ${walls * lw} − (${sens + want}))/${10 * n}) = ${f(dMax, 1)} m`],
    ],
    result: `A ${d} m llegan ${f(rssi, 1)} dBm: margen de ${f(margin, 1)} dB. Para conservar ${want} dB, el robot debe quedarse a menos de ${f(dMax, 1)} m.`,
    check: `Cada vez que la distancia se duplica, la señal baja 10·${n}·log₁₀ 2 = ${f(10 * n * Math.log10(2), 1)} dB.`,
    meaning: "Con poco margen, el robot debe tener un comportamiento seguro si pierde la conexión.",
    pitfall: "Probar el enlace en un pasillo vacío y usarlo en una sala llena de gente.",
    variation: ["Sin paredes, ¿qué margen habría a 15 m?", `${f(margin + walls * lw, 1)} dB.`],
    value: margin,
  });
}

function btCommands(): WorkedEntry {
  const msg = "<M,120,-80>\n";
  const baud = 9600;
  const bytes = msg.length;
  const t = ((bytes * 10) / baud) * 1000;
  const rate = 20;
  const load = (rate * t) / 1000;
  return ex({
    title: "Cuántas órdenes por segundo caben en un enlace Bluetooth serie",
    problem: `El teléfono manda órdenes como «${msg.replace("\n", "\\n")}» por un módulo Bluetooth serie a ${baud} baudios. ¿Cuánto tarda cada una? Si se envían ${rate} por segundo, ¿qué fracción del enlace ocupan?`,
    context: "En UART cada byte viaja con un bit de inicio y uno de parada: 10 bits por byte.",
    given: [`Mensaje: ${bytes} bytes (con fin de línea)`, `${baud} baudios`, `${rate} órdenes por segundo`],
    unknown: "Tiempo por orden y ocupación del enlace.",
    assumptions: ["Sin contar el retardo propio de la radio Bluetooth, que se suma.", ILUS],
    principle: "tiempo = bytes·10/baudios; ocupación = órdenes por segundo × tiempo.",
    plan: "Contar bytes, calcular el tiempo y multiplicar por la tasa.",
    steps: [
      ["Bytes", `«${msg.replace("\n", "\\n")}» = ${bytes}`],
      ["Tiempo", `${bytes}·10/${baud} = ${f(t, 2)} ms`],
      ["Máximo", `1000/${f(t, 2)} = ${f(1000 / t, 0)} órdenes/s`],
      ["Ocupación", `${rate}·${f(t, 2)} ms = ${f(load * 100, 0)} %`],
    ],
    result: `Cada orden tarda ${f(t, 1)} ms; ${rate} por segundo ocupan el ${f(load * 100, 0)} % del enlace.`,
    check: `${f(1000 / t, 0)} órdenes/s × ${bytes} bytes = ${f((1000 / t) * bytes, 0)} B/s = ${baud}/10: el enlace lleno.`,
    meaning: "Queda espacio para que el robot devuelva una confirmación por cada orden.",
    pitfall: "Mandar texto largo y descriptivo a alta frecuencia: el enlace se satura y las órdenes llegan tarde.",
    variation: ["A 38 400 baudios, ¿cuánto tarda cada orden?", `${f(((bytes * 10) / 38400) * 1000, 2)} ms.`],
    value: t,
  });
}

function iotEnergy(): WorkedEntry {
  const [cap, iTx, tTx, iSleep] = [1000, 120, 1.5, 0.15];
  const perMsg = (iTx * tTx) / 3600;
  const sleepDay = iSleep * 24;
  const day = (period: number) => (86400 / period) * perMsg + sleepDay;
  const periods = [30, 300, 1800];
  return ex({
    title: "Cuánto dura la batería según la frecuencia de envío",
    problem: `Un sensor conectado con batería de ${cap} mAh consume ${iTx} mA durante ${tTx} s en cada envío y ${iSleep} mA dormido. ¿Cuántos días dura enviando cada 30 s, cada 5 min y cada 30 min?`,
    context: "Con baterías pequeñas, la frecuencia de envío decide la autonomía.",
    given: [`Batería: ${cap} mAh`, `Envío: ${iTx} mA × ${tTx} s`, `Reposo: ${iSleep} mA`],
    unknown: "Consumo diario y autonomía.",
    assumptions: ["Toda la capacidad es utilizable; consumo constante.", ILUS],
    principle: "Energía diaria = mensajes·carga por mensaje + corriente de reposo·24 h.",
    plan: "Calcular la carga por mensaje, el reposo y sumar para cada periodo.",
    steps: [
      ["Por mensaje", `${iTx}·${tTx}/3600 = ${f(perMsg, 3)} mAh`],
      ["Reposo", `${iSleep}·24 = ${f(sleepDay, 1)} mAh/día`],
      ...periods.map((p) => [`Cada ${p >= 60 ? `${p / 60} min` : `${p} s`}`, `${86400 / p} mensajes → ${f(day(p), 1)} mAh/día → ${f(cap / day(p), 1)} días`] as [string, string]),
    ],
    result: `Cada 30 s dura ${f(cap / day(30), 1)} días; cada 5 min, ${f(cap / day(300), 0)}; cada 30 min, ${f(cap / day(1800), 0)}.`,
    check: `Con envíos muy espaciados el reposo domina: ${f(sleepDay, 1)} de ${f(day(1800), 1)} mAh diarios.`,
    meaning: "Enviar solo cuando el dato cambia (o agrupar varios) alarga la batería sin perder información.",
    pitfall: "Medir solo la corriente al enviar y olvidar el reposo, que en envíos espaciados es casi todo.",
    variation: ["Si el reposo bajara a 0.05 mA, ¿cuántos días con envío cada 30 min?", `${f(cap / ((86400 / 1800) * perMsg + 0.05 * 24), 0)}.`],
    value: cap / day(300),
  });
}

function confirmFrame(): WorkedEntry {
  const xor = (s: string) => [...s].reduce((a, c) => a ^ c.charCodeAt(0), 0);
  const hex = (n: number) => n.toString(16).toUpperCase().padStart(2, "0");
  const payload = "V:120";
  const frame = `${payload.length}:${payload}*${hex(xor(payload))}`;
  const lost = "V:12";
  const baud = 9600;
  const rtt = (((frame.length + 1) * 2 * 10) / baud) * 1000;
  return ex({
    title: "Una orden con longitud, verificación y confirmación",
    problem: `El panel manda la orden «${payload}» en el formato longitud:contenido*XOR. ¿Cómo queda la trama? Si se pierde el «0», ¿qué detecta el robot? ¿Cuánto tarda el viaje de ida y la confirmación a ${baud} baudios?`,
    context: "Una orden que llega alterada pero parece válida es peor que una que no llega.",
    given: [`Contenido: «${payload}»`, "Verificación: XOR de los bytes del contenido, en hexadecimal", `${baud} baudios, 10 bits por byte`],
    unknown: "Trama, detección y tiempo de ida y vuelta.",
    assumptions: ["El robot responde con la misma trama como confirmación; fin de línea de 1 byte."],
    principle: "El robot acepta solo si la longitud y el XOR coinciden; si no, pide repetir y no actúa.",
    plan: "Armar la trama, simular la pérdida y calcular el tiempo.",
    steps: [
      ["XOR", `${[...payload].map((c) => `«${c}»`).join(" ⊕ ")} = 0x${hex(xor(payload))}`],
      ["Trama", frame],
      ["Byte perdido", `contenido «${lost}»: longitud ${lost.length} ≠ ${payload.length} y XOR 0x${hex(xor(lost))} ≠ 0x${hex(xor(payload))} → rechazada`],
      ["Ida y vuelta", `2·${frame.length + 1}·10/${baud} = ${f(rtt, 1)} ms`],
    ],
    result: `La trama es «${frame}»; si se pierde un byte, fallan la longitud y el XOR y el robot no actúa. La confirmación llega en ≈ ${f(rtt, 0)} ms más el retardo de la radio.`,
    check: "La longitud sola ya detecta cualquier byte perdido; el XOR detecta además un byte cambiado.",
    meaning: "Que el robot repita lo que entendió permite al operador ver el error antes de que el robot se mueva.",
    pitfall: "Actuar primero y confirmar después: el daño ya ocurrió.",
    variation: ["¿Qué trama corresponde a «V:80»?", `«4:V:80*${hex(xor("V:80"))}».`],
    value: rtt,
  });
}

function knnSmoothing(): WorkedEntry {
  const train: [number, string][] = [
    [1.0, "A"],
    [1.4, "A"],
    [1.9, "A"],
    [2.3, "B"],
    [2.6, "A"],
    [3.1, "B"],
    [3.5, "B"],
    [4.0, "B"],
  ];
  const test: [number, string][] = [
    [1.2, "A"],
    [2.0, "A"],
    [2.5, "B"],
    [2.7, "B"],
    [3.3, "B"],
    [1.7, "A"],
  ];
  const predict = (x: number, k: number) => {
    const near = [...train].sort((a, b) => Math.abs(a[0] - x) - Math.abs(b[0] - x)).slice(0, k);
    const a = near.filter(([, l]) => l === "A").length;
    return a * 2 > k ? "A" : "B";
  };
  const acc = (k: number) => test.filter(([x, l]) => predict(x, k) === l).length;
  return ex({
    title: "Un vecino engañoso y por qué k = 3 lo suaviza",
    problem: `Ocho ejemplos de entrenamiento con una característica x y su clase: ${train.map(([x, l]) => `${x}→${l}`).join(", ")}. El de 2.6 está rodeado de B. Evalúa kNN con k = 1 y k = 3 en seis ejemplos de prueba separados.`,
    context: "Cuando las clases se mezclan, un ejemplo aislado puede tener una etiqueta engañosa; varios vecinos suavizan la decisión.",
    given: [`Entrenamiento: ${train.map(([x, l]) => `${x}→${l}`).join(", ")}`, `Prueba: ${test.map(([x, l]) => `${x}→${l}`).join(", ")}`],
    unknown: "Predicciones y exactitud con cada k.",
    assumptions: ["Distancia |x − x′|; empates imposibles con k impar y dos clases.", ILUS],
    principle: "kNN: votación entre los k ejemplos más cercanos.",
    plan: "Predecir cada ejemplo de prueba con k = 1 y k = 3 y contar aciertos.",
    steps: test.map(([x, l]) => [`x = ${x} (${l})`, `k = 1 → ${predict(x, 1)}; k = 3 → ${predict(x, 3)}`] as [string, string]),
    result: `k = 1 acierta ${acc(1)} de ${test.length}; k = 3 acierta ${acc(3)} de ${test.length}.`,
    check: `Los ejemplos de prueba cercanos a 2.6 son los que cambian: con k = 1 los decide solo ese vecino.`,
    meaning: "El valor de k se elige con datos separados; el conjunto de prueba final se usa una vez.",
    pitfall: "Medir la exactitud con los mismos ejemplos de entrenamiento: con k = 1 siempre sale 100 %.",
    variation: ["Con k = 1, ¿qué exactitud da evaluar con los propios ejemplos de entrenamiento?", "100 %: cada punto es su propio vecino más cercano."],
    value: acc(3) / test.length,
  });
}

function qUpdates(): WorkedEntry {
  const [alpha, gamma, step, goal] = [0.5, 0.9, -1, 10];
  const Q: Record<string, number> = { "0>": 0, "1>": 0, "2>": 0 };
  const log: [string, string][] = [];
  for (let ep = 1; ep <= 2; ep++) {
    for (let s = 0; s < 3; s++) {
      const r = s === 2 ? goal : step;
      const next = s === 2 ? 0 : Q[`${s + 1}>`]!;
      const old = Q[`${s}>`]!;
      Q[`${s}>`] = old + alpha * (r + gamma * next - old);
      const pn = (v: number) => (v < 0 ? `(${f(v, 3)})` : f(v, 3));
      log.push([`Episodio ${ep}, Q(${s}, →)`, `${f(old, 3)} + ${alpha}·(${r} + ${gamma}·${pn(next)} − ${pn(old)}) = ${f(Q[`${s}>`]!, 3)}`]);
    }
  }
  return ex({
    title: "Dos episodios de Q-learning a mano",
    problem: `Un pasillo de celdas 0, 1, 2 y la meta 3. El agente siempre avanza (→). Cada paso da ${step} y llegar a la meta, +${goal}. Con α = ${alpha} y γ = ${gamma}, ¿cómo cambian los valores Q(s, →) en dos episodios?`,
    context: "Q-learning aprende por prueba y error: la recompensa de la meta se propaga hacia atrás, episodio a episodio.",
    given: [`α = ${alpha}`, `γ = ${gamma}`, `Recompensa por paso: ${step}; meta: +${goal}`, "Q inicial = 0"],
    unknown: "Q(0, →), Q(1, →) y Q(2, →) tras cada episodio.",
    assumptions: ["La meta es terminal: max Q(meta) = 0.", "Sin exploración: el ejemplo solo sigue la acción →."],
    principle: "Q(s, a) ← Q(s, a) + α·[r + γ·max Q(s′, ·) − Q(s, a)].",
    plan: "Aplicar la actualización en orden 0, 1, 2 en cada episodio.",
    steps: log,
    result: `Tras dos episodios: Q(0, →) = ${f(Q["0>"]!, 3)}, Q(1, →) = ${f(Q["1>"]!, 3)}, Q(2, →) = ${f(Q["2>"]!, 3)}. El valor de la meta ya llegó a la celda 1.`,
    check: `Con muchos episodios Q(2, →) tiende a ${goal}, Q(1, →) a ${step} + ${gamma}·${goal} = ${f(step + gamma * goal, 1)} y Q(0, →) a ${f(step + gamma * (step + gamma * goal), 2)}.`,
    meaning: "La recompensa de la meta tarda varios episodios en «llegar» al inicio: por eso el aprendizaje necesita muchas repeticiones.",
    pitfall: "Usar α = 1 con recompensas ruidosas: cada experiencia borra lo aprendido antes.",
    variation: ["Con γ = 0, ¿a qué valor tiende Q(1, →)?", `${step}: el agente ignora el futuro.`],
    value: Q["2>"],
  });
}

function teamSpeedup(): WorkedEntry {
  const [boxes, tBox, wait] = [12, 20, 8];
  const T1 = boxes * tBox;
  const T = (n: number) => T1 / n + wait * (n - 1);
  const ns = [1, 2, 3, 4, 5, 6, 7];
  const best = Math.min(...ns.map(T));
  const bestN = ns.filter((n) => Math.abs(T(n) - best) < 1e-9);
  return ex({
    title: "Cuántos robots convienen para mover las cajas",
    problem: `Mover ${boxes} cajas tarda ${tBox} s cada una. Con N robots el trabajo se reparte, pero cada robot extra agrega ${wait} s de esperas (paso estrecho, turnos). ¿Qué tiempo y aceleración hay de 1 a 7 robots?`,
    context: "Con N robots cada uno hace 1/N del trabajo, pero las esperas crecen con N.",
    given: [`${boxes} cajas × ${tBox} s`, `Espera: ${wait} s por robot extra`],
    unknown: "Tiempo y aceleración para cada N.",
    assumptions: ["Modelo ilustrativo: espera lineal con N.", ILUS],
    principle: "T(N) = T₁/N + espera·(N − 1); aceleración = T₁/T(N).",
    plan: "Calcular T(N) para cada N y buscar el mínimo.",
    steps: ns.map((n) => [`N = ${n}`, `${f(T1 / n, 1)} + ${wait * (n - 1)} = ${f(T(n), 1)} s → ×${f(T1 / T(n), 2)}`] as [string, string]),
    result: `El mínimo, ${f(best, 0)} s (×${f(T1 / best, 2)}), se alcanza con ${bestN.join(" o ")} robots; con 7 ya empeora.`,
    check: `Sin esperas, 7 robots darían ×7; con esperas la aceleración nunca llega a N.`,
    meaning: "Más robots solo ayudan si se reduce lo que los hace esperarse: reparto de zonas, rutas sin cruces.",
    pitfall: "Calcular el beneficio como «N veces más rápido» sin medir las esperas.",
    variation: ["Si la espera bajara a 4 s, ¿cuánto tardarían 4 robots?", `${f(T1 / 4 + 4 * 3, 0)} s.`],
    value: best,
  });
}

function motorId(): WorkedEntry {
  const [Ktrue, tauTrue, u] = [11, 0.25, 6];
  const ts = [0.05, 0.1, 0.2, 0.3, 0.5, 0.8, 1.2];
  const offs = [0.6, -0.8, 0.5, -0.4, 0.7, -0.3, 0.2];
  const meas = ts.map((t, i) => Ktrue * u * (1 - Math.exp(-t / tauTrue)) + offs[i]!);
  const wss = meas[meas.length - 1]!;
  const Kest = wss / u;
  const target = 0.632 * wss;
  const i = meas.findIndex((v) => v >= target);
  const tauEst = ts[i - 1]! + ((target - meas[i - 1]!) * (ts[i]! - ts[i - 1]!)) / (meas[i]! - meas[i - 1]!);
  const rms = (K: number, tau: number) => Math.sqrt(ts.reduce((s, t, j) => s + (K * u * (1 - Math.exp(-t / tau)) - meas[j]!) ** 2, 0) / ts.length);
  return ex({
    title: "Ajustar el modelo del motor a sus mediciones",
    problem: `Aplicas ${u} V al motor y mides su velocidad: ${ts.map((t, j) => `${t} s → ${f(meas[j]!, 1)}`).join(", ")} rad/s. Estima la ganancia K y la constante de tiempo τ de un modelo de primer orden y compara su error con el de un modelo sin ajustar (K = 9, τ = 0.4 s).`,
    context: "Un gemelo digital está vinculado a datos medidos: se ajusta hasta que el modelo reproduce al motor real.",
    given: [`Escalón de ${u} V`, `Mediciones: ${ts.map((t, j) => `(${t}, ${f(meas[j]!, 1)})`).join(", ")}`],
    unknown: "K, τ y error del modelo.",
    assumptions: ["Motor de primer orden: ω(t) = K·u·(1 − e^(−t/τ)).", "La última medición ya es régimen permanente.", ILUS],
    principle: "K = ω_final/u; τ = tiempo en que se alcanza el 63.2 % de ω_final.",
    plan: "Leer el régimen, interpolar el 63.2 % y medir el error cuadrático medio.",
    steps: [
      ["Ganancia", `${f(wss, 1)}/${u} = ${f(Kest, 2)} rad/s por V`],
      ["63.2 %", `0.632·${f(wss, 1)} = ${f(target, 1)} rad/s, entre ${ts[i - 1]} y ${ts[i]} s → τ ≈ ${f(tauEst, 3)} s`],
      ["Error sin ajustar", `RMS = ${f(rms(9, 0.4), 2)} rad/s`],
      ["Error ajustado", `RMS = ${f(rms(Kest, tauEst), 2)} rad/s`],
    ],
    result: `K ≈ ${f(Kest, 2)} rad/s por V y τ ≈ ${f(tauEst, 2)} s; el error baja de ${f(rms(9, 0.4), 1)} a ${f(rms(Kest, tauEst), 1)} rad/s.`,
    check: `El error ajustado es del tamaño del ruido de medición (desviaciones de hasta 0.8 rad/s): el modelo ya no se puede mejorar mucho con estos datos.`,
    meaning: "Con el modelo ajustado se prueban controladores en el simulador antes de tocar el robot.",
    pitfall: "Ajustar con datos de un solo voltaje y usar el modelo en otro rango donde el motor se comporta distinto.",
    variation: ["Con el modelo ajustado, ¿qué velocidad final predice con 4 V?", `${f(Kest * 4, 1)} rad/s.`],
    value: tauEst,
  });
}

function rosTopics(): WorkedEntry {
  const [w, h, fps] = [320, 240, 15];
  const img = w * h * 3;
  const bw = (img * fps) / 1e6;
  const proc = 10;
  const victims = 3;
  const msgBytes = victims * 3 * 4;
  return ex({
    title: "Tamaño y ritmo de los mensajes entre nodos",
    problem: `Un nodo de cámara publica imágenes de ${w} × ${h} RGB a ${fps} Hz en /imagen. El nodo de visión, suscrito con cola de profundidad 1, procesa ${proc} imágenes por segundo y publica en /victimas una lista de hasta ${victims} detecciones (x, y, tipo; 4 bytes cada número). ¿Cuántos datos viajan y qué pasa con las imágenes que no alcanza a procesar?`,
    context: "Publicar y suscribir desacopla a quien produce datos de quien los usa; el tamaño de los mensajes sigue importando.",
    given: [`Imagen: ${w} × ${h} × 3 bytes a ${fps} Hz`, `Visión: ${proc} imágenes/s`, `Detecciones: ${victims} × 3 números × 4 bytes`],
    unknown: "Ancho de banda de cada tópico e imágenes descartadas.",
    assumptions: ["Sin compresión ni encabezados; cálculo de tamaños, no una ejecución de ROS 2 (la plataforma no lo ejecuta)."],
    principle: "Ancho de banda = bytes por mensaje × mensajes por segundo. Con cola de profundidad 1 se conserva solo la imagen más reciente.",
    plan: "Calcular ambos tópicos y las imágenes sobrantes.",
    steps: [
      ["/imagen", `${img} bytes × ${fps} = ${f(bw, 2)} MB/s`],
      ["/victimas", `${msgBytes} bytes × ${proc} = ${msgBytes * proc} B/s`],
      ["Descartadas", `${fps} − ${proc} = ${fps - proc} imágenes/s`],
    ],
    result: `/imagen mueve ${f(bw, 2)} MB/s y /victimas solo ${msgBytes * proc} B/s; se descartan ${fps - proc} imágenes por segundo y el nodo de visión siempre trabaja con la más reciente.`,
    check: `${f((bw * 1e6) / (msgBytes * proc), 0)} veces menos datos: la navegación no necesita la imagen, solo lo que se detectó en ella.`,
    meaning: "Se puede reemplazar el nodo de cámara por otro (o por un archivo grabado) sin tocar la navegación, mientras el tipo de mensaje sea el mismo.",
    pitfall: "Una cola larga en la suscripción de imágenes: el nodo procesa imágenes cada vez más viejas.",
    variation: ["Si la cámara bajara a 10 Hz, ¿cuántas imágenes se descartan?", "0."],
    value: bw,
  });
}

function riskMatrix(): WorkedEntry {
  const risks: [string, number, number][] = [
    ["Grabar a personas sin avisar", 4, 4],
    ["Choque con un pie a baja velocidad", 3, 2],
    ["Batería LiPo dañada se incendia", 1, 5],
    ["Guardar video más tiempo del necesario", 3, 3],
    ["Pellizco en la pinza", 2, 3],
  ];
  const scored = risks.map(([n, l, s]) => [n, l, s, l * s] as const).sort((a, b) => b[3] - a[3]);
  const act = 10;
  const must = scored.filter(([, , , r]) => r >= act);
  return ex({
    title: "Priorizar riesgos antes de construir",
    problem: `Tu equipo lista riesgos de un robot de exploración con cámara para la escuela y los califica de 1 a 5 en probabilidad y gravedad. Ordénalos por riesgo = probabilidad × gravedad. ¿Cuáles exigen una medida antes de usarlo, si el límite es ${act}?`,
    context: "Las decisiones de diseño tienen efectos sobre personas: se analizan y documentan antes de construir.",
    given: risks.map(([n, l, s]) => `${n}: probabilidad ${l}, gravedad ${s}`),
    unknown: "Orden de los riesgos y cuáles superan el límite.",
    assumptions: ["Las calificaciones son del equipo y se revisan con un adulto responsable.", ILUS],
    principle: "Riesgo = probabilidad × gravedad (1 a 25).",
    plan: "Multiplicar, ordenar y comparar con el límite.",
    steps: scored.map(([n, l, s, r]) => [n, `${l} × ${s} = ${r}${r >= act ? " → medida obligatoria" : ""}`] as [string, string]),
    result: `${must.length === 1 ? "Supera" : "Superan"} el límite: ${must.map(([n]) => n.toLowerCase()).join(" y ")}. Medidas: avisar que graba, grabar solo lo necesario, borrar al terminar y no conservar video de personas.`,
    check: `La batería tiene riesgo ${1 * 5} pero gravedad máxima: aunque no supere el límite, se maneja con las precauciones de carga y almacenamiento.`,
    meaning: "La privacidad no es un detalle técnico: es el riesgo más alto de este robot y se resuelve con diseño (mínimo de datos).",
    pitfall: "Calificar solo riesgos físicos y olvidar los datos de las personas.",
    variation: ["Si el robot solo guarda recortes de las detecciones (probabilidad 1), ¿qué riesgo queda por grabar?", "1 × 4 = 4."],
    value: scored[0]![3],
  });
}

export const WORKED_SPEC2: Record<string, WorkedEntry> = {
  "4.1-002": grubler(),
  "4.1-008": barometer(),
  "4.1-009": oledBus(),
  "4.1-011": wifiBudget(),
  "4.1-012": btCommands(),
  "4.1-013": iotEnergy(),
  "4.1-014": confirmFrame(),
  "4.1-016": knnSmoothing(),
  "4.1-017": qUpdates(),
  "4.1-018": teamSpeedup(),
  "4.1-019": motorId(),
  "4.1-020": rosTopics(),
  "4.1-021": riskMatrix(),
};
