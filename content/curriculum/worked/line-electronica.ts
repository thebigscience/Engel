/** Ejemplos resueltos de Rescue Line, sección 2.2 (electrónica y sistemas embebidos). */
import { ex, f, type WorkedEntry } from "./kit";

const ILUS = "Valores ilustrativos: usa los de la hoja de datos de tu componente.";

function ohm(): WorkedEntry {
  const [V, Vf, I] = [5, 2.0, 0.015];
  const R = (V - Vf) / I;
  const Rstd = 220;
  const Ireal = (V - Vf) / Rstd;
  return ex({
    title: "Resistencia para el LED indicador",
    problem: `Un LED rojo indica el estado del robot. Con 5 V de alimentación, el LED cae ${Vf} V y quieres ${I * 1000} mA. ¿Qué resistencia pones?`,
    context: "Los LED de estado ayudan a depurar en la pista sin computadora; sin resistencia se queman o dañan el pin.",
    given: [`V = ${V} V`, `V_LED = ${Vf} V`, `I = ${I * 1000} mA`],
    unknown: "Resistencia R y corriente real con un valor comercial.",
    assumptions: ["Caída del LED constante en el rango de corriente (aproximación).", ILUS],
    principle: "Ley de Ohm aplicada al voltaje que queda sobre la resistencia: R = (V − V_LED)/I.",
    plan: "Restar la caída del LED, dividir entre la corriente y elegir el valor comercial superior.",
    steps: [
      ["Voltaje en la resistencia", `${V} − ${Vf} = ${f(V - Vf)} V`, "La ley de Kirchhoff de voltajes reparte la fuente entre LED y resistencia."],
      ["Resistencia ideal", `R = ${f(V - Vf)} / ${I} = ${f(R, 0)} Ω`],
      ["Valor comercial", `${Rstd} Ω (serie E12, el siguiente hacia arriba)`],
      ["Corriente real", `I = ${f(V - Vf)} / ${Rstd} = ${f(Ireal * 1000, 1)} mA`],
    ],
    result: `Usa ${Rstd} Ω: el LED recibe ${f(Ireal * 1000, 1)} mA.`,
    check: `Unidades: V / A = Ω. La corriente real queda por debajo de ${I * 1000} mA porque elegimos un valor mayor: lado seguro.`,
    meaning: "Un pin de Arduino UNO tiene un máximo absoluto de 40 mA según la hoja de datos del ATmega328P; aquí estamos muy por debajo.",
    pitfall: "Calcular con los 5 V completos y olvidar la caída del LED: la resistencia sale más grande y el LED brilla poco.",
    variation: ["Con un LED azul de 3.0 V y la misma corriente, ¿qué resistencia necesitas?", `R = (5 − 3)/${I} = ${f(2 / I, 0)} Ω → 150 Ω comercial.`],
    value: R,
  });
}

function kirchhoff(): WorkedEntry {
  const [Idrv, Ireg, Vbat, Vwire] = [850, 180, 7.4, 0.15];
  return ex({
    title: "Corriente total de la batería",
    problem: `La batería de ${Vbat} V alimenta dos ramas: el driver de motores toma ${Idrv} mA y el regulador de la lógica ${Ireg} mA. Los cables y el conector hacen caer ${Vwire} V. ¿Cuánta corriente entrega la batería y qué voltaje llega al driver?`,
    context: "Saber la corriente total permite elegir el fusible, el interruptor y el calibre del cable.",
    given: [`I_driver = ${Idrv} mA`, `I_regulador = ${Ireg} mA`, `V_bat = ${Vbat} V`, `caída en cables = ${Vwire} V`],
    unknown: "Corriente de la batería y voltaje en el driver.",
    assumptions: ["Consumos medios (sin picos de arranque).", "Toda la caída de cables está en el tramo común.", "Valores ilustrativos."],
    principle: "Ley de corrientes (nodo): lo que entra es igual a lo que sale. Ley de voltajes (malla): la suma alrededor de un lazo es cero.",
    plan: "Sumar las corrientes del nodo y restar la caída en la malla.",
    steps: [
      ["Nodo de distribución", `I_bat = ${Idrv} + ${Ireg} = ${Idrv + Ireg} mA`],
      ["Malla batería–driver", `V_bat − V_cables − V_driver = 0 → V_driver = ${Vbat} − ${Vwire} = ${f(Vbat - Vwire)} V`],
    ],
    result: `La batería entrega ${Idrv + Ireg} mA (${f((Idrv + Ireg) / 1000, 2)} A) y al driver llegan ${f(Vbat - Vwire)} V.`,
    check: "La corriente de la batería es mayor que la de cualquier rama, y el voltaje en el driver es menor que el de la batería: ambas cosas deben ser así.",
    meaning: "Con los arranques de motor la corriente sube varias veces; el fusible debe tolerar esos picos sin cortar en operación normal.",
    pitfall: "Sumar voltajes de ramas en paralelo: en paralelo se suman corrientes, no voltajes.",
    variation: ["Si agregas un servo que toma 300 mA desde el mismo nodo, ¿qué corriente entrega la batería?", `${Idrv + Ireg + 300} mA.`],
    value: Idrv + Ireg,
  });
}

function power(): WorkedEntry {
  const [I, R] = [0.0136, 220];
  const P = I * I * R;
  return ex({
    title: "¿Se calienta la resistencia del LED?",
    problem: `Por una resistencia de ${R} Ω pasan ${I * 1000} mA. ¿Qué potencia disipa y sirve una resistencia de ¼ W?`,
    context: "Una resistencia que disipa más de su potencia nominal se quema o se desconecta en plena prueba.",
    given: [`I = ${I * 1000} mA`, `R = ${R} Ω`, "potencia nominal = 0.25 W"],
    unknown: "Potencia disipada P.",
    assumptions: ["Corriente continua constante.", "Valor nominal de la resistencia."],
    principle: "P = I²·R (equivalente a V·I y a V²/R).",
    plan: "Elevar la corriente al cuadrado, multiplicar por la resistencia y comparar con la nominal.",
    steps: [
      ["Corriente en amperes", `I = ${I} A`],
      ["Potencia", `P = ${I}²·${R} = ${f(P, 4)} W = ${f(P * 1000, 1)} mW`],
      ["Margen", `${f(P * 1000, 1)} mW / 250 mW = ${f((P / 0.25) * 100, 0)} %`],
    ],
    result: `Disipa ${f(P * 1000, 1)} mW: una resistencia de ¼ W trabaja al ${f((P / 0.25) * 100, 0)} % de su capacidad.`,
    check: `Por la otra forma: V = I·R = ${f(I * R, 2)} V y P = V·I = ${f(I * R * I * 1000, 1)} mW. Coincide.`,
    meaning: "Es una carga holgada; la regla práctica es no pasar del 50 % de la potencia nominal.",
    pitfall: "Escribir la corriente en mA dentro de I²·R: el resultado sale un millón de veces mayor.",
    variation: ["Un motor toma 0.8 A a 6 V. ¿Qué potencia consume?", "P = 6·0.8 = 4.8 W."],
    value: P,
  });
}

function energy(): WorkedEntry {
  const [V, C, use, P] = [11.1, 1.3, 0.8, 9];
  const E = V * C;
  const t = (E * use) / P;
  return ex({
    title: "¿Alcanza la batería para la ronda?",
    problem: `Una batería de ${V} V y ${C} Ah alimenta un robot que consume en promedio ${P} W. Si solo usas el ${use * 100} % de la carga, ¿cuánto dura?`,
    context: "Una ronda con varios intentos y calibración puede durar más que el recorrido; la batería debe cubrirla con margen.",
    given: [`V = ${V} V`, `C = ${C} Ah`, `uso = ${use}`, `P = ${P} W`],
    unknown: "Energía almacenada E y tiempo de operación t.",
    assumptions: ["Voltaje nominal constante (en la realidad baja durante la descarga).", "Consumo medio constante.", "Valores ilustrativos."],
    principle: "E = V·C (en Wh); t = E·uso/P.",
    plan: "Pasar la carga a energía, aplicar el uso permitido y dividir entre la potencia.",
    steps: [
      ["Energía", `E = ${V}·${C} = ${f(E, 2)} Wh`],
      ["Energía utilizable", `${f(E, 2)}·${use} = ${f(E * use, 2)} Wh`],
      ["Tiempo", `t = ${f(E * use, 2)} / ${P} = ${f(t, 2)} h = ${f(t * 60, 0)} min`],
    ],
    result: `Unos ${f(t * 60, 0)} minutos de operación.`,
    check: "Wh / W = h. Si el consumo se duplica, el tiempo se reduce a la mitad.",
    meaning: "Alcanza para una ronda; para un día de competencia conviene llevar baterías de repuesto cargadas.",
    pitfall: "Usar mAh con el voltaje de otra batería: la energía depende de ambos.",
    variation: [`Si el robot consumiera ${P * 1.5} W, ¿cuánto duraría?`, `${f(E * use, 2)} / ${P * 1.5} = ${f(((E * use) / (P * 1.5)) * 60, 0)} min.`],
    value: t * 60,
  });
}

function capacity(): WorkedEntry {
  const [C, use, I] = [2200, 0.8, 950];
  const t = (C * use) / I;
  return ex({
    title: "Autonomía por capacidad",
    problem: `Batería de ${C} mAh, se usa el ${use * 100} % y el robot consume en promedio ${I} mA. ¿Cuánto dura?`,
    context: "La capacidad en mAh es el dato más visible en la etiqueta; con la corriente media da la autonomía directamente.",
    given: [`C = ${C} mAh`, `uso = ${use}`, `I = ${I} mA`],
    unknown: "Tiempo t.",
    assumptions: ["Corriente media constante.", "La capacidad nominal se cumple a esa corriente."],
    principle: "t = C·uso / I.",
    plan: "Aplicar el uso y dividir entre la corriente; pasar a minutos.",
    steps: [
      ["Carga utilizable", `${C}·${use} = ${f(C * use, 0)} mAh`],
      ["Tiempo", `${f(C * use, 0)} / ${I} = ${f(t, 3)} h`],
      ["En minutos", `${f(t, 3)}·60 = ${f(t * 60, 0)} min`],
    ],
    result: `Unos ${f(t * 60, 0)} minutos.`,
    check: "mAh / mA = h. Una corriente igual a la capacidad (1C) vaciaría la batería en una hora.",
    meaning: "Con picos de motor y descarga real, cuenta con menos: mide el consumo con un amperímetro durante una ronda.",
    pitfall: "Usar el 100 % de la capacidad: descargar por completo una batería de litio la daña.",
    variation: ["¿Qué capacidad necesitas para 90 min con el mismo consumo y uso?", `C = ${I}·1.5/${use} = ${f((I * 1.5) / use, 0)} mAh.`],
    value: t * 60,
  });
}

function liion(): WorkedEntry {
  const [n, vNom, vFull, vLoad, vNeed] = [2, 3.7, 4.2, 3.5, 7.0];
  return ex({
    title: "¿Cuántas celdas en serie?",
    problem: `Tu regulador necesita al menos ${vNeed} V a la entrada. ¿Alcanza un paquete de ${n} celdas de litio (${vNom} V nominal, ${vFull} V llenas) cuando bajo carga caen a ${vLoad} V por celda?`,
    context: "Un paquete que cae por debajo de la entrada mínima del regulador reinicia el microcontrolador en mitad de la ronda.",
    given: [`n = ${n}`, `V_celda nominal = ${vNom} V`, `V_celda llena = ${vFull} V`, `V_celda bajo carga = ${vLoad} V`, `V mínima del regulador = ${vNeed} V`],
    unknown: "Voltajes del paquete y si alcanza.",
    assumptions: ["Celdas iguales y balanceadas.", "Valores típicos de celdas de litio; usa la hoja de datos de tu celda."],
    principle: "En serie los voltajes se suman: V_paquete = n·V_celda.",
    plan: "Calcular el voltaje del paquete lleno, nominal y bajo carga, y compararlo con lo que pide el regulador.",
    steps: [
      ["Lleno", `${n}·${vFull} = ${f(n * vFull)} V`],
      ["Nominal", `${n}·${vNom} = ${f(n * vNom)} V`],
      ["Bajo carga", `${n}·${vLoad} = ${f(n * vLoad)} V`],
      ["Comparación", `${f(n * vLoad)} V frente a ${vNeed} V`],
    ],
    result: `Bajo carga el paquete da ${f(n * vLoad)} V: justo en el límite del regulador, sin margen.`,
    check: "Con 3 celdas el paquete daría 10.5 V bajo carga: margen amplio, pero más disipación en un regulador lineal.",
    meaning: "Con 2 celdas el robot puede reiniciarse cuando los motores arrancan; usa un regulador de menor caída o 3 celdas con un buck.",
    pitfall: "Comparar con el voltaje de la batería llena: el caso crítico es la batería casi vacía y con carga.",
    variation: ["¿Qué voltaje tiene un paquete 3S lleno?", `3·${vFull} = ${f(3 * vFull)} V.`],
    value: n * vLoad,
  });
}

function regulator(): WorkedEntry {
  const [vin, vout, I, drop] = [7.4, 3.3, 0.25, 1.1];
  const P = (vin - vout) * I;
  return ex({
    title: "Calor en un regulador lineal",
    problem: `Un regulador lineal baja ${vin} V a ${vout} V para un sensor y la lógica, que toman ${I} A. Su caída mínima es ${drop} V. ¿Funciona y cuánto calor produce?`,
    context: "Un regulador lineal que se calienta demasiado entra en protección térmica y apaga la lógica del robot.",
    given: [`V_in = ${vin} V`, `V_out = ${vout} V`, `I = ${I} A`, `V_drop = ${drop} V`],
    unknown: "Si cumple la caída mínima, potencia perdida y eficiencia.",
    assumptions: ["Corriente de reposo del regulador despreciable.", ILUS],
    principle: "En un lineal, toda la diferencia de voltaje se convierte en calor: P = (V_in − V_out)·I; η = V_out/V_in.",
    plan: "Verificar la caída, calcular la potencia perdida y la eficiencia.",
    steps: [
      ["Caída mínima", `${vout} + ${drop} = ${f(vout + drop)} V ≤ ${vin} V`, "Hay margen para regular."],
      ["Potencia perdida", `(${vin} − ${vout})·${I} = ${f(P, 3)} W`],
      ["Eficiencia", `${vout}/${vin} = ${f((vout / vin) * 100, 0)} %`],
    ],
    result: `Funciona, pero pierde ${f(P, 2)} W en calor con una eficiencia del ${f((vout / vin) * 100, 0)} %.`,
    check: "Si V_in = V_out no habría pérdida (y tampoco regulación). La pérdida crece con la diferencia de voltajes.",
    meaning: "Más de 1 W en un encapsulado pequeño sin disipador suele llevarlo a la protección térmica: conviene un buck.",
    pitfall: "Calcular la eficiencia con corrientes: en un lineal la corriente de entrada y la de salida son casi iguales.",
    variation: ["¿Cuánto pierde si lo alimentas con 5 V?", `(5 − ${vout})·${I} = ${f((5 - vout) * I, 3)} W.`],
    value: P,
  });
}

function buck(): WorkedEntry {
  const [vin, vout, Iout, eta] = [11.1, 5, 2, 0.88];
  const D = vout / vin;
  const Iin = (vout * Iout) / (vin * eta);
  return ex({
    title: "Buck para la Raspberry Pi",
    problem: `Un convertidor buck baja ${vin} V a ${vout} V para una computadora que toma ${Iout} A. Su eficiencia es ${eta * 100} %. ¿Qué ciclo de trabajo usa y cuánta corriente saca de la batería?`,
    context: "La computadora de visión es la carga más sensible; el buck la alimenta sin el calor de un lineal.",
    given: [`V_in = ${vin} V`, `V_out = ${vout} V`, `I_out = ${Iout} A`, `η = ${eta}`],
    unknown: "Ciclo de trabajo D y corriente de entrada.",
    assumptions: ["Conducción continua del inductor.", "Eficiencia constante a esa carga.", ILUS],
    principle: "En un buck ideal V_out ≈ D·V_in; por conservación de energía, P_in = P_out/η.",
    plan: "Despejar D y luego calcular la corriente de entrada por balance de potencia.",
    steps: [
      ["Ciclo de trabajo", `D = ${vout}/${vin} = ${f(D, 3)}`],
      ["Potencia de salida", `${vout}·${Iout} = ${vout * Iout} W`],
      ["Potencia de entrada", `${vout * Iout}/${eta} = ${f((vout * Iout) / eta, 2)} W`],
      ["Corriente de entrada", `${f((vout * Iout) / eta, 2)}/${vin} = ${f(Iin, 3)} A`],
    ],
    result: `D ≈ ${f(D * 100, 0)} % y la batería entrega ${f(Iin, 2)} A.`,
    check: `La corriente de entrada (${f(Iin, 2)} A) es menor que la de salida (${Iout} A): en un buck baja el voltaje y la corriente de entrada también baja.`,
    meaning: `Un lineal haría pasar los ${Iout} A completos y perdería ${f((vin - vout) * Iout, 1)} W; el buck pierde ${f((vout * Iout) / eta - vout * Iout, 2)} W.`,
    pitfall: "Suponer que la corriente de entrada es igual a la de salida, como en un regulador lineal.",
    variation: ["Con la batería a 9 V, ¿qué ciclo de trabajo necesita?", `D = 5/9 = ${f(5 / 9, 3)}.`],
    value: Iin,
  });
}

function boost(): WorkedEntry {
  const [vin, vout, Iout, eta] = [3.7, 5, 0.5, 0.85];
  const D = 1 - vin / vout;
  const Iin = (vout * Iout) / (vin * eta);
  return ex({
    title: "Boost desde una sola celda",
    problem: `Un convertidor boost sube ${vin} V de una celda a ${vout} V para una carga de ${Iout} A, con eficiencia ${eta * 100} %. ¿Qué ciclo de trabajo usa y cuánta corriente toma de la celda?`,
    context: "Un robot pequeño con una sola celda necesita 5 V para la lógica; el boost los genera.",
    given: [`V_in = ${vin} V`, `V_out = ${vout} V`, `I_out = ${Iout} A`, `η = ${eta}`],
    unknown: "Ciclo de trabajo D y corriente de entrada.",
    assumptions: ["Conducción continua.", "Eficiencia constante.", ILUS],
    principle: "En un boost ideal V_out ≈ V_in/(1 − D); por energía, I_in = V_out·I_out/(V_in·η).",
    plan: "Despejar D de la relación de voltajes y calcular la corriente de entrada por balance de potencia.",
    steps: [
      ["Ciclo de trabajo", `D = 1 − ${vin}/${vout} = ${f(D, 3)}`],
      ["Corriente de entrada", `I_in = ${vout}·${Iout}/(${vin}·${eta}) = ${f(Iin, 3)} A`],
    ],
    result: `D ≈ ${f(D * 100, 0)} % y la celda entrega ${f(Iin, 2)} A.`,
    check: `I_in > I_out, como debe ser en un elevador: ${f(Iin, 2)} A > ${Iout} A.`,
    meaning: "La celda trabaja más que la carga; al vaciarse baja V_in y la corriente de entrada sube todavía más.",
    pitfall: "Usar V_out = D·V_in (fórmula del buck) en un boost.",
    variation: ["Si la celda baja a 3.3 V, ¿qué ciclo de trabajo necesita?", `D = 1 − 3.3/5 = ${f(1 - 3.3 / 5, 2)}.`],
    value: Iin,
  });
}

function inrush(): WorkedEntry {
  const [V, R, k, w] = [6, 4, 0.004, 1200];
  const Istart = V / R;
  const Irun = (V - k * w) / R;
  return ex({
    title: "Pico de arranque de un motor",
    problem: `Un motor de ${R} Ω de devanado recibe ${V} V. Su constante es ${k} V·s/rad y en marcha gira a ${w} rad/s. ¿Cuánta corriente toma al arrancar y en marcha?`,
    context: "El pico de arranque de dos motores puede tumbar el voltaje y reiniciar el microcontrolador.",
    given: [`V = ${V} V`, `R = ${R} Ω`, `k = ${k} V·s/rad`, `ω = ${w} rad/s`],
    unknown: "Corriente de arranque y corriente en marcha.",
    assumptions: ["Modelo de motor de CD: I = (V − k·ω)/R.", "Inductancia despreciable a esta escala de tiempo.", ILUS],
    principle: "Al girar, el motor genera una fuerza contraelectromotriz k·ω que se opone a la fuente; parado, solo la resistencia limita la corriente.",
    plan: "Evaluar la fórmula con ω = 0 y con la velocidad de marcha.",
    steps: [
      ["Arranque (ω = 0)", `I = ${V}/${R} = ${f(Istart, 2)} A`],
      ["Fuerza contraelectromotriz", `k·ω = ${k}·${w} = ${f(k * w, 2)} V`],
      ["En marcha", `I = (${V} − ${f(k * w, 2)})/${R} = ${f(Irun, 2)} A`],
      ["Razón", `${f(Istart, 2)}/${f(Irun, 2)} = ${f(Istart / Irun, 1)}×`],
    ],
    result: `${f(Istart, 2)} A al arrancar y ${f(Irun, 2)} A en marcha: el pico es ${f(Istart / Irun, 0)} veces mayor.`,
    check: "Si ω llegara a V/k (velocidad en vacío ideal), la corriente sería cero: el motor no necesitaría par.",
    meaning: "El driver y la batería deben tolerar el pico; un capacitor de reserva y arrancar con rampa de PWM lo suavizan.",
    pitfall: "Dimensionar el driver solo con la corriente en marcha.",
    variation: ["¿Qué corriente toma si se bloquea la rueda a mitad de la ronda?", `La misma que al arrancar: ${f(Istart, 2)} A, porque ω = 0.`],
    value: Istart,
  });
}

function capacitor(): WorkedEntry {
  const [R, C, V, t] = [10000, 100e-6, 5, 2];
  const tau = R * C;
  const vc = V * (1 - Math.exp(-t / tau));
  const E = 0.5 * C * V * V;
  return ex({
    title: "Carga de un capacitor de arranque suave",
    problem: `Un capacitor de 100 µF se carga a través de 10 kΩ desde 5 V. ¿Qué voltaje tiene a los ${t} s y cuánta energía guarda lleno?`,
    context: "Los circuitos RC retrasan señales (antirrebote de botones) y los capacitores guardan energía para picos de corriente.",
    given: ["R = 10 kΩ", "C = 100 µF", `V = ${V} V`, `t = ${t} s`],
    unknown: "Constante de tiempo, V_C(t) y energía almacenada.",
    assumptions: ["Capacitor inicialmente descargado.", "Fuente ideal de 5 V."],
    principle: "V_C(t) = V·(1 − e^(−t/τ)), τ = R·C; E = ½·C·V².",
    plan: "Calcular τ, evaluar la exponencial y luego la energía.",
    steps: [
      ["Constante de tiempo", `τ = 10000·0.0001 = ${f(tau, 2)} s`],
      ["Exponencial", `e^(−${t}/${f(tau, 2)}) = ${f(Math.exp(-t / tau), 4)}`],
      ["Voltaje", `V_C = ${V}·(1 − ${f(Math.exp(-t / tau), 4)}) = ${f(vc, 3)} V`],
      ["Energía", `E = ½·0.0001·${V}² = ${f(E * 1000, 3)} mJ`],
    ],
    result: `A los ${t} s tiene ${f(vc, 2)} V (${f((vc / V) * 100, 0)} % de la fuente) y lleno guarda ${f(E * 1000, 2)} mJ.`,
    check: "En t = τ el capacitor llega al 63 %; en 5τ, a más del 99 %. Con t = 2τ el 86 % es coherente.",
    meaning: "Muy poca energía para mover un motor, pero suficiente para sostener la lógica durante el pico de arranque de unos milisegundos.",
    pitfall: "Olvidar convertir µF a F: τ sale un millón de veces mayor.",
    variation: ["¿Qué τ tiene un antirrebote de 10 kΩ y 1 µF?", "τ = 10000·0.000001 = 0.01 s = 10 ms."],
    value: vc,
  });
}

function diode(): WorkedEntry {
  const [Is, n, Vt, I] = [1e-14, 1, 0.02585, 0.01];
  const Vd = n * Vt * Math.log(I / Is + 1);
  const Vd10 = n * Vt * Math.log((10 * I) / Is + 1);
  return ex({
    title: "Caída de un diodo de silicio",
    problem: `Con el modelo de Shockley, I_S = 10⁻¹⁴ A, n = ${n} y V_T = ${Vt * 1000} mV, ¿qué voltaje cae en el diodo cuando conduce ${I * 1000} mA? ¿Y con diez veces más corriente?`,
    context: "El diodo de protección contra polaridad inversa resta voltaje a todo el robot; conviene saber cuánto.",
    given: ["I_S = 1·10⁻¹⁴ A", `n = ${n}`, `V_T = ${Vt} V (a unos 27 °C)`, `I = ${I * 1000} mA`],
    unknown: "V_D para I y para 10·I.",
    assumptions: ["Valores ilustrativos de un diodo de pequeña señal; un diodo real tiene I_S y n propios.", "Se desprecia la resistencia serie."],
    principle: "Ecuación de Shockley: I = I_S·(e^(V_D/(n·V_T)) − 1), despejada: V_D = n·V_T·ln(I/I_S + 1).",
    plan: "Despejar V_D y evaluarlo en las dos corrientes.",
    steps: [
      ["Cociente", `I/I_S = ${I}/1e-14 = 1·10¹²`],
      ["Logaritmo", `ln(1·10¹²) = ${f(Math.log(I / Is), 2)}`],
      ["Caída", `V_D = ${Vt}·${f(Math.log(I / Is), 2)} = ${f(Vd, 3)} V`],
      ["Con 10 veces la corriente", `V_D = ${f(Vd10, 3)} V`],
    ],
    result: `${f(Vd, 3)} V a ${I * 1000} mA y ${f(Vd10, 3)} V a ${I * 10000} mA: solo ${f((Vd10 - Vd) * 1000, 0)} mV más.`,
    check: "Diez veces la corriente suma n·V_T·ln 10 ≈ 59.5 mV: por eso el diodo se aproxima como una caída casi constante.",
    meaning: "Un diodo en serie con la batería quita unos 0.7 V; un MOSFET de protección pierde mucho menos.",
    pitfall: "Usar la aproximación de 0.7 V fija para corrientes muy pequeñas: ahí la caída es bastante menor.",
    variation: ["¿Qué caída predice el modelo a 1 mA?", `V_D = ${f(n * Vt * Math.log(0.001 / Is + 1), 3)} V.`],
    value: Vd,
  });
}

function mosfet(): WorkedEntry {
  const [I, rGood, rBad] = [3, 0.05, 0.5];
  return ex({
    title: "MOSFET bien y mal encendido",
    problem: `Un MOSFET conmuta ${I} A. Con la compuerta a un voltaje suficiente su resistencia es ${rGood} Ω; con la compuerta a un voltaje insuficiente sube a ${rBad} Ω. ¿Cuánto calor genera en cada caso?`,
    context: "Controlar un MOSFET desde un pin de 3.3 V puede dejarlo a medio encender aunque «funcione».",
    given: [`I = ${I} A`, `R_DS(on) bien encendido = ${rGood} Ω`, `R_DS a medio encender = ${rBad} Ω`],
    unknown: "Potencia disipada en cada caso.",
    assumptions: ["Conduce de forma continua (sin pérdidas de conmutación).", ILUS],
    principle: "En conducción el MOSFET se comporta como una resistencia: P = I²·R_DS.",
    plan: "Aplicar la fórmula con cada resistencia y comparar.",
    steps: [
      ["Bien encendido", `P = ${I}²·${rGood} = ${f(I * I * rGood, 2)} W`],
      ["A medio encender", `P = ${I}²·${rBad} = ${f(I * I * rBad, 2)} W`],
      ["Razón", `${f((I * I * rBad) / (I * I * rGood), 0)}×`],
    ],
    result: `${f(I * I * rGood, 2)} W frente a ${f(I * I * rBad, 2)} W: diez veces más calor si la compuerta no recibe el voltaje adecuado.`,
    check: "W = A²·Ω. Con la corriente al doble, el calor se multiplicaría por cuatro.",
    meaning: "Elige un MOSFET «de nivel lógico» cuya R_DS(on) esté especificada al voltaje de tu pin, o usa un driver de compuerta.",
    pitfall: "Leer solo el umbral V_GS(th): a ese voltaje el MOSFET apenas empieza a conducir.",
    variation: ["¿Qué potencia disipa con 2 A bien encendido?", `P = 2²·${rGood} = ${f(4 * rGood, 2)} W.`],
    value: I * I * rBad,
  });
}

function adc(): WorkedEntry {
  const [n, vref, vin] = [10, 5, 3.3];
  const code = Math.floor((vin * 2 ** n) / vref);
  return ex({
    title: "Código del ADC para un sensor",
    problem: `Un sensor entrega ${vin} V a un ADC de ${n} bits con referencia de ${vref} V. ¿Qué código lee el programa?`,
    context: "El programa nunca ve voltajes: ve números. Saber convertir permite interpretar lo que imprime el monitor serial.",
    given: [`n = ${n} bits`, `V_ref = ${vref} V`, `V_in = ${vin} V`],
    unknown: "Código digital.",
    assumptions: ["ADC ideal (sin error de ganancia ni de offset).", "V_ref estable."],
    principle: "código = ⌊V_in·2ⁿ/V_ref⌋.",
    plan: "Calcular el número de niveles, escalar el voltaje y truncar.",
    steps: [
      ["Niveles", `2^${n} = ${2 ** n}`],
      ["Escala", `${vin}·${2 ** n}/${vref} = ${f((vin * 2 ** n) / vref, 2)}`],
      ["Truncar", `⌊${f((vin * 2 ** n) / vref, 2)}⌋ = ${code}`],
    ],
    result: `El programa lee ${code}.`,
    check: `El código está entre 0 y ${2 ** n - 1}; ${vin} V es el ${f((vin / vref) * 100, 0)} % de la referencia y ${code} es el ${f((code / 2 ** n) * 100, 0)} % de los niveles.`,
    meaning: "Si la referencia cae a 4.8 V porque el USB está cargado, el mismo voltaje leería un código mayor: la referencia importa.",
    pitfall: "Dividir entre 1023 o 1024 según convenga sin consistencia: decide una convención y úsala en todo el programa.",
    variation: ["¿Qué código da 1.2 V?", `⌊1.2·1024/5⌋ = ${Math.floor((1.2 * 1024) / 5)}.`],
    value: code,
  });
}

function resolution(): WorkedEntry {
  const [vref, n, contrast] = [5, 10, 1.2];
  const lsb = vref / 2 ** n;
  return ex({
    title: "¿Cuántos niveles separan blanco de negro?",
    problem: `El sensor de línea cambia ${contrast} V entre blanco y negro. Con un ADC de ${n} bits y referencia de ${vref} V, ¿cuántos códigos separan las dos lecturas?`,
    context: "Más niveles entre blanco y negro dan una posición de línea más fina y un umbral más tolerante al ruido.",
    given: [`V_ref = ${vref} V`, `n = ${n} bits`, `ΔV = ${contrast} V`],
    unknown: "Tamaño del escalón (LSB) y número de códigos en el contraste.",
    assumptions: ["ADC ideal.", "Contraste medido a la altura de trabajo."],
    principle: "LSB = V_ref/2ⁿ: el voltaje que representa un código.",
    plan: "Calcular el LSB y dividir el contraste entre él.",
    steps: [
      ["Escalón", `LSB = ${vref}/${2 ** n} = ${f(lsb * 1000, 3)} mV`],
      ["Códigos de contraste", `${contrast}/${f(lsb, 6)} = ${f(contrast / lsb, 0)}`],
    ],
    result: `Cada código vale ${f(lsb * 1000, 2)} mV y el contraste ocupa unos ${f(contrast / lsb, 0)} códigos.`,
    check: "Con 12 bits y la misma referencia serían 4 veces más códigos; con contraste cero no habría forma de distinguir.",
    meaning: "Con cientos de niveles, el ruido de algunas cuentas no confunde blanco con negro.",
    pitfall: "Creer que más bits arreglan un mal contraste: si el sensor está muy alto, el problema es óptico.",
    variation: ["¿Cuántos códigos ocuparía el mismo contraste en un ADC de 12 bits con 3.3 V?", `${contrast}/(3.3/4096) = ${f(contrast / (3.3 / 4096), 0)} códigos.`],
    value: contrast / lsb,
  });
}

function pwm(): WorkedEntry {
  const [val, vh] = [191, 7.4];
  const D = val / 255;
  return ex({
    title: "Voltaje promedio que ve el motor",
    problem: `El programa escribe analogWrite(pin, ${val}) al driver, que conmuta la batería de ${vh} V. ¿Qué voltaje promedio recibe el motor?`,
    context: "El PWM es la forma en que el seguidor de línea ajusta la velocidad de cada rueda.",
    given: [`valor = ${val} de 255`, `V_H = ${vh} V`],
    unknown: "Ciclo de trabajo D y voltaje promedio.",
    assumptions: ["Driver ideal (sin caída interna).", "Frecuencia de PWM mucho mayor que la respuesta mecánica del motor."],
    principle: "V_prom = D·V_H; en analogWrite de 8 bits, D = valor/255.",
    plan: "Pasar el valor a ciclo de trabajo y multiplicar por el voltaje que conmuta el driver.",
    steps: [
      ["Ciclo de trabajo", `D = ${val}/255 = ${f(D, 3)}`],
      ["Voltaje promedio", `${f(D, 3)}·${vh} = ${f(D * vh, 2)} V`],
    ],
    result: `D ≈ ${f(D * 100, 0)} % y el motor recibe unos ${f(D * vh, 2)} V promedio.`,
    check: "Con 0 el motor recibe 0 V y con 255 recibe el voltaje completo: los extremos coinciden.",
    meaning: "Los drivers reales (por ejemplo, el L298N) restan voltaje interno; con un TB6612FNG la caída es menor.",
    pitfall: "Usar 5 V como V_H: el voltaje que conmuta el driver es el de la batería de motores, no el del pin.",
    variation: ["¿Qué valor de analogWrite da 3.7 V con la misma batería?", `D = 3.7/${vh} = 0.5 → valor ≈ ${Math.round(0.5 * 255)}.`],
    value: D * vh,
  });
}

function duty(): WorkedEntry {
  const [fr, D] = [490, 0.3];
  const T = 1 / fr;
  return ex({
    title: "Periodo y tiempo encendido",
    problem: `Un pin de PWM del Arduino UNO trabaja a unos ${fr} Hz con ciclo de trabajo de ${D * 100} %. ¿Cuánto dura cada periodo y cuánto está encendido?`,
    context: "El tiempo encendido explica por qué un motor zumba a baja frecuencia o por qué un LED parpadea en cámara.",
    given: [`f ≈ ${fr} Hz (frecuencia por defecto de la mayoría de los pines PWM del UNO)`, `D = ${D}`],
    unknown: "Periodo T y tiempo encendido t_on.",
    assumptions: ["Frecuencia constante.", "Flancos instantáneos."],
    principle: "T = 1/f; t_on = D·T.",
    plan: "Invertir la frecuencia y multiplicar por el ciclo de trabajo.",
    steps: [
      ["Periodo", `T = 1/${fr} = ${f(T * 1000, 3)} ms`],
      ["Tiempo encendido", `t_on = ${D}·${f(T * 1000, 3)} = ${f(D * T * 1000, 3)} ms`],
      ["Tiempo apagado", `${f(T * 1000, 3)} − ${f(D * T * 1000, 3)} = ${f((1 - D) * T * 1000, 3)} ms`],
    ],
    result: `T ≈ ${f(T * 1000, 2)} ms, encendido ${f(D * T * 1000, 2)} ms y apagado ${f((1 - D) * T * 1000, 2)} ms.`,
    check: "t_on + t_off = T. Con D = 1, t_on = T y nunca se apaga.",
    meaning: "A 490 Hz el motor puede zumbar de forma audible; algunos drivers aceptan frecuencias mayores, fuera del oído.",
    pitfall: "Confundir frecuencia con ciclo de trabajo: cambiar uno no cambia el otro.",
    variation: ["A 20 kHz y el mismo ciclo, ¿cuánto dura t_on?", `t_on = ${D}/20000 = ${f((D / 20000) * 1e6, 1)} µs.`],
    value: T * 1000,
  });
}

function uart(): WorkedEntry {
  const [baud, bits, msg] = [9600, 10, 24];
  const Bps = baud / bits;
  return ex({
    title: "¿Cuánto tarda un mensaje de telemetría?",
    problem: `El robot envía por UART a ${baud} baudios con formato 8N1 un mensaje de ${msg} bytes. ¿Cuánto tarda?`,
    context: "Si el mensaje tarda más que el ciclo de control, imprimir por serial frena todo el robot.",
    given: [`baudios = ${baud} bit/s`, `bits por trama = ${bits} (1 inicio + 8 datos + 1 parada)`, `mensaje = ${msg} bytes`],
    unknown: "Tiempo por bit, bytes por segundo y duración del mensaje.",
    assumptions: ["Sin pausas entre bytes.", "Sin bit de paridad (8N1)."],
    principle: "t_bit = 1/baudios; bytes/s = baudios/bits_por_trama.",
    plan: "Calcular la capacidad en bytes por segundo y dividir el mensaje entre ella.",
    steps: [
      ["Tiempo por bit", `1/${baud} = ${f(1e6 / baud, 1)} µs`],
      ["Bytes por segundo", `${baud}/${bits} = ${f(Bps, 0)} B/s`],
      ["Duración", `${msg}/${f(Bps, 0)} = ${f((msg / Bps) * 1000, 1)} ms`],
    ],
    result: `El mensaje tarda unos ${f((msg / Bps) * 1000, 1)} ms.`,
    check: "Cada byte usa 10 bits en la línea, no 8: por eso la capacidad es baudios/10.",
    meaning: `Si el ciclo de control es de 10 ms y la escritura bloquea, cada mensaje se come ${f(msg / Bps / 0.01, 1)} ciclos: sube los baudios o envía menos.`,
    pitfall: "Dividir los baudios entre 8 y sobrestimar la capacidad.",
    variation: ["¿Cuánto tarda el mismo mensaje a 115200 baudios?", `${msg}/11520 = ${f((msg / 11520) * 1000, 2)} ms.`],
    value: (msg / Bps) * 1000,
  });
}

function i2c(): WorkedEntry {
  const addr = 0x68;
  const w = (addr << 1) | 0;
  const r = (addr << 1) | 1;
  return ex({
    title: "Primer byte para hablar con la IMU",
    problem: "El MPU6050 usa la dirección I²C 0x68 (con su pin AD0 en bajo, según su hoja de datos). ¿Qué primer byte envía el maestro para escribirle y para leerle?",
    context: "Al depurar el bus con un analizador lógico se ve el byte completo, no la dirección de 7 bits.",
    given: ["dirección = 0x68 (7 bits)", "R/W = 0 para escribir, 1 para leer"],
    unknown: "Primer byte de escritura y de lectura.",
    assumptions: ["Direccionamiento de 7 bits."],
    principle: "byte₁ = (dirección << 1) | R/W: la dirección ocupa los 7 bits altos y el último indica la operación.",
    plan: "Desplazar la dirección un bit a la izquierda y poner el bit de operación.",
    steps: [
      ["Dirección en binario", `0x68 = ${addr.toString(2).padStart(7, "0")}`],
      ["Desplazar", `0x68 << 1 = ${(addr << 1).toString(2).padStart(8, "0")} = 0x${(addr << 1).toString(16).toUpperCase()}`],
      ["Escritura", `| 0 → 0x${w.toString(16).toUpperCase()} = ${w}`],
      ["Lectura", `| 1 → 0x${r.toString(16).toUpperCase()} = ${r}`],
    ],
    result: `Escritura 0x${w.toString(16).toUpperCase()} (${w}) y lectura 0x${r.toString(16).toUpperCase()} (${r}).`,
    check: "Los dos bytes difieren solo en el último bit, y ambos son el doble de la dirección más 0 o 1.",
    meaning: "Si el escáner I²C reporta 0x69, el pin AD0 está en alto: no es un error del código.",
    pitfall: "Escribir 0xD0 como dirección en Wire.beginTransmission: la librería espera la dirección de 7 bits (0x68).",
    variation: ["Con AD0 en alto (0x69), ¿cuál es el byte de lectura?", `(0x69 << 1) | 1 = 0x${((0x69 << 1) | 1).toString(16).toUpperCase()} = ${(0x69 << 1) | 1}.`],
    value: w,
  });
}

function spi(): WorkedEntry {
  const [fsck, bytes] = [4e6, 6];
  const tb = 8 / fsck;
  return ex({
    title: "Tiempo de una lectura SPI",
    problem: `Un sensor SPI entrega ${bytes} bytes por lectura con un reloj de ${fsck / 1e6} MHz. ¿Cuánto tarda la transferencia?`,
    context: "SPI es rápido; saber cuánto tarda permite leer varios sensores dentro de un mismo ciclo de control.",
    given: [`f_SCK = ${fsck / 1e6} MHz`, `bytes = ${bytes}`],
    unknown: "Tiempo por byte y por lectura.",
    assumptions: ["Sin pausas entre bytes.", "Se ignora el tiempo de manejo de CS y del software."],
    principle: "Un bit por ciclo de reloj: t_byte = 8/f_SCK.",
    plan: "Calcular el tiempo por byte y multiplicar por los bytes.",
    steps: [
      ["Por byte", `8/${fsck} = ${f(tb * 1e6, 2)} µs`],
      ["Por lectura", `${bytes}·${f(tb * 1e6, 2)} = ${f(bytes * tb * 1e6, 1)} µs`],
    ],
    result: `${f(bytes * tb * 1e6, 1)} µs por lectura.`,
    check: "Con el doble de frecuencia el tiempo se reduce a la mitad; es mucho menor que un mensaje UART de igual tamaño.",
    meaning: "Cabe de sobra en un ciclo de 1 ms; el límite real será el software y la longitud de los cables.",
    pitfall: "Subir la frecuencia por encima de la que admite el sensor o el cableado: los datos llegan corruptos sin aviso.",
    variation: ["¿Cuánto tarda a 1 MHz?", `${bytes}·8 µs = ${bytes * 8} µs.`],
    value: bytes * tb * 1e6,
  });
}

function logicLevels(): WorkedEntry {
  const [vdd, vcc] = [3.3, 5];
  const voh = 0.8 * vdd;
  const vih = 0.6 * vcc;
  return ex({
    title: "ESP32 hablando con un Arduino UNO",
    problem: "Una ESP32 (3.3 V) envía una señal a una entrada de un Arduino UNO (5 V). ¿El UNO reconoce el alto de forma garantizada?",
    context: "Las placas de 3.3 V y de 5 V conviven en robots de Rescue; un nivel lógico mal interpretado da errores intermitentes.",
    given: ["V_OH mín. de la ESP32 = 0.8·VDD (hoja de datos de la ESP32)", "V_IH mín. del ATmega328P = 0.6·VCC (hoja de datos del ATmega328P)", `VDD = ${vdd} V, VCC = ${vcc} V`],
    unknown: "Margen de ruido del nivel alto.",
    assumptions: ["Se usan los límites garantizados de las hojas de datos, no valores típicos."],
    principle: "margen = V_OH − V_IH; debe ser ≥ 0 para que el alto se reconozca siempre.",
    plan: "Calcular los dos límites y restarlos; revisar también el valor típico.",
    steps: [
      ["Salida mínima garantizada", `V_OH = 0.8·${vdd} = ${f(voh, 2)} V`],
      ["Entrada mínima para alto", `V_IH = 0.6·${vcc} = ${f(vih, 2)} V`],
      ["Margen en el peor caso", `${f(voh, 2)} − ${f(vih, 2)} = ${f(voh - vih, 2)} V`],
      ["Margen típico", `${vdd} − ${f(vih, 2)} = ${f(vdd - vih, 2)} V`],
    ],
    result: `En el peor caso el margen es ${f(voh - vih, 2)} V: no está garantizado. Usa un adaptador de niveles.`,
    check: "En sentido contrario (5 V hacia la ESP32) el problema es otro: el pin de 3.3 V no tolera 5 V.",
    meaning: "«A mí me funcionó» no basta: con otra placa, temperatura o cable, el alto puede leerse como bajo.",
    pitfall: "Comparar con valores típicos medidos en el banco y no con los mínimos garantizados.",
    variation: ["Si el receptor fuera de 3.3 V con V_IH = 0.7·VDD, ¿cuál sería el margen con la misma ESP32?", `${f(voh, 2)} − ${f(0.7 * 3.3, 2)} = ${f(voh - 0.7 * 3.3, 2)} V: sí hay margen.`],
    value: voh - vih,
  });
}

export const WORKED_LINE_ELECTRONICA: Record<string, WorkedEntry> = {
  "2.2-001": ohm(),
  "2.2-002": kirchhoff(),
  "2.2-003": power(),
  "2.2-004": energy(),
  "2.2-005": capacity(),
  "2.2-006": liion(),
  "2.2-007": regulator(),
  "2.2-008": buck(),
  "2.2-009": boost(),
  "2.2-010": inrush(),
  "2.2-012": capacitor(),
  "2.2-013": diode(),
  "2.2-014": mosfet(),
  "2.2-020": adc(),
  "2.2-021": resolution(),
  "2.2-022": pwm(),
  "2.2-023": duty(),
  "2.2-024": uart(),
  "2.2-025": i2c(),
  "2.2-026": spi(),
  "2.2-027": logicLevels(),
};
