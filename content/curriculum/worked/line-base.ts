/**
 * Ejemplos resueltos de Rescue Line: diseño (2.1), electrónica y hardware (2.2), programación
 * (2.3) y estrategias de pista (2.5). Cada número se calcula aquí con la fórmula o el algoritmo
 * que muestra el texto; las trazas de programa se obtienen ejecutando ese mismo algoritmo.
 * Los datos de componentes salen de la hoja de datos citada en el Atlas (TB6612FNG, ATmega328P);
 * todo lo demás se marca como ilustrativo.
 */
import { ex, f, type WorkedEntry } from "./kit";

const ILUS = "Valores ilustrativos: mide los de tu robot.";

/* ---------- 2.1 Diseño ---------- */

function parametricHoles(): WorkedEntry {
  const [W1, W2, edge, holder, caster] = [120, 100, 10, 34, 30];
  const spacing = (w: number) => w - 2 * edge;
  // El soporte va contra el borde del chasis; la holgura es lo que queda hasta la rueda loca.
  const free = (w: number) => w / 2 - caster / 2 - holder;
  return ex({
    title: "Agujeros que siguen al ancho del chasis",
    problem: `En el CAD, los dos agujeros del soporte de sensores están a ${edge} mm de cada borde de un chasis de ${W1} mm. El equipo angosta el chasis a ${W2} mm. ¿Dónde quedan los agujeros y sigue cabiendo el soporte (${holder} mm de ancho, pegado al borde) junto a la rueda loca (${caster} mm) centrada?`,
    context: "Si las medidas se escriben como números sueltos, al cambiar el ancho hay que corregir cada una a mano; con restricciones, el modelo se recalcula.",
    given: [`Ancho W: ${W1} mm → ${W2} mm`, `Restricción: agujero a ${edge} mm del borde`, `Soporte: ${holder} mm de ancho, a un lado de la rueda loca`, `Rueda loca: ${caster} mm, centrada`],
    unknown: "Separación entre agujeros y holgura entre soporte y rueda loca.",
    assumptions: ["Soporte y rueda loca en la misma franja del chasis.", ILUS],
    principle: "Un modelo paramétrico guarda relaciones: separación = W − 2·borde; la holgura se mide en el ensamble, no a ojo.",
    plan: "Recalcular la separación con la restricción y comprobar la holgura en la mitad del chasis.",
    steps: [
      ["Separación original", `${W1} − 2·${edge} = ${spacing(W1)} mm`],
      ["Separación nueva", `${W2} − 2·${edge} = ${spacing(W2)} mm`, "La restricción mueve los agujeros sin editarlos."],
      ["Holgura en una mitad", `W/2 − rueda/2 − soporte → ${W1}: ${f(free(W1), 1)} mm; ${W2}: ${f(free(W2), 1)} mm`],
    ],
    result: `Los agujeros quedan a ${spacing(W2)} mm entre sí. Con ${W2} mm la holgura entre el soporte y la rueda loca baja a ${f(free(W2), 1)} mm: cabe, pero cualquier rebaba los hará chocar.`,
    check: `Para ${W1} mm la fórmula da ${spacing(W1)} mm, la medida que tenía el plano original.`,
    meaning: "El ensamble avisa antes de imprimir si el cambio provoca una interferencia; en una pieza impresa el error cuesta horas.",
    pitfall: "Acotar los agujeros desde el otro agujero y no desde el borde: al angostar el chasis, un agujero queda fuera de la pieza.",
    variation: ["¿A qué ancho mínimo el soporte toca la rueda loca (holgura 0)?", `W = rueda + 2·soporte = ${caster + 2 * holder} mm.`],
    value: spacing(W2),
  });
}

function scaleAndTolerance(): WorkedEntry {
  const [scale, drawn, nominal, tol, measured] = [2, 46, 3.2, 0.1, 3.35];
  const real = drawn / scale;
  const ok = Math.abs(measured - nominal) <= tol + 1e-12;
  return ex({
    title: "Plano 2:1 y un agujero fuera de tolerancia",
    problem: `Un clip para sensores es tan pequeño que se dibuja a escala ${scale}:1. En el papel su largo mide ${drawn} mm. Los agujeros piden Ø${nominal} ±${tol} y el calibrador mide ${measured} mm en la pieza impresa. ¿Cuánto mide el clip real y se acepta el agujero?`,
    context: "Una escala de ampliación (2:1) dibuja la pieza más grande que la real; una de reducción (1:2), más pequeña.",
    given: [`Escala ${scale}:1 (2 mm de dibujo = 1 mm real)`, `Largo en el papel: ${drawn} mm`, `Agujero: Ø${nominal} ±${tol} mm`, `Medido: ${measured} mm`],
    unknown: "Largo real e inspección del agujero.",
    assumptions: ["El plano no trae la cota del largo; si la trajera, la cota manda sobre la medida con regla."],
    principle: "Medida real = medida en el plano ÷ factor de ampliación. Tolerancia: se acepta si nominal − t ≤ medida ≤ nominal + t.",
    plan: "Dividir entre la escala y comparar el agujero con el intervalo.",
    steps: [
      ["Largo real", `${drawn} ÷ ${scale} = ${f(real, 1)} mm`],
      ["Intervalo aceptado", `${nominal} ± ${tol} → ${f(nominal - tol, 2)} a ${f(nominal + tol, 2)} mm`],
      ["Inspección", `${measured} ${ok ? "≤" : ">"} ${f(nominal + tol, 2)} → ${ok ? "se acepta" : "se rechaza"}`],
    ],
    result: `El clip mide ${f(real, 1)} mm y el agujero de ${measured} mm ${ok ? "se acepta" : "se rechaza: queda flojo"}.`,
    check: `Multiplicando de vuelta, ${f(real, 1)} × ${scale} = ${drawn} mm en el papel.`,
    meaning: "Con el plano, otra persona fabrica la misma pieza; con la tolerancia, sabe qué tan exacta debe ser.",
    pitfall: "Multiplicar por la escala en un plano de ampliación: daría una pieza cuatro veces más larga de lo que debe.",
    variation: ["Si el calibrador marca 3.15 mm, ¿se acepta?", "Sí: 3.1 ≤ 3.15 ≤ 3.3."],
    value: real,
  });
}

function modularSwap(): WorkedEntry {
  const joints = 16;
  const [perJoint, connector, screws, perScrew] = [1.5, 1, 2, 0.5];
  const soldered = joints * perJoint * 2;
  const modular = connector + screws * perScrew * 2;
  return ex({
    title: "Cambiar el driver la víspera de la competencia",
    problem: `El driver de motores se quemó. En la versión A está soldado a la placa (${joints} uniones); en la B es un módulo con un conector y ${screws} tornillos. Estima el tiempo de cambio de cada una.`,
    context: "La modularidad se nota cuando algo falla: lo que se cambia rápido es lo que tiene una interfaz definida.",
    given: [`A: ${joints} uniones; ${perJoint} min por unión para desoldar y otro tanto para soldar`, `B: ${connector} min para el conector; ${perScrew} min por tornillo, quitar y poner`],
    unknown: "Tiempo de cambio de A y de B.",
    assumptions: ["Tiempos de un equipo con práctica; mide los tuyos.", "No cuenta la prueba final, que es igual en ambos."],
    principle: "Una interfaz (pines, conector, puntos de montaje) permite cambiar el módulo sin tocar el resto.",
    plan: "Sumar las operaciones de cada versión.",
    steps: [
      ["Versión A", `${joints} uniones × ${perJoint} min × 2 (quitar y poner) = ${soldered} min`],
      ["Versión B", `${connector} min + ${screws} tornillos × ${perScrew} min × 2 = ${modular} min`],
      ["Comparación", `${soldered} ÷ ${modular} = ${f(soldered / modular, 0)} veces más rápido`],
    ],
    result: `A: unos ${soldered} min y riesgo de dañar los pads. B: unos ${modular} min.`,
    check: "Si la interfaz no cambió (mismo conector y pinout), el programa y el resto del robot no necesitan cambios.",
    meaning: "Definir interfaces antes de construir es lo que hace modular a un robot, no tener muchas piezas.",
    pitfall: "Un módulo con conector cuyo pinout cambia entre versiones: el conector encaja, pero conecta señales equivocadas.",
    variation: ["Si la versión B usara 4 tornillos, ¿cuánto tardaría?", `${connector} + 4 × ${perScrew} × 2 = ${connector + 4 * perScrew * 2} min.`],
    value: modular,
  });
}

/* ---------- 2.2 Electrónica y hardware ---------- */

function hBridgeModes(): WorkedEntry {
  const [VM, D] = [7.4, 0.3];
  const rows: [number, number, string, string][] = [
    [1, 0, "horario", `+${f(D * VM, 2)} V`],
    [0, 1, "antihorario", `−${f(D * VM, 2)} V`],
    [1, 1, "freno corto", "0 V, terminales unidas"],
    [0, 0, "paro (alta impedancia)", "motor desconectado"],
  ];
  return ex({
    title: "Las cuatro combinaciones de IN1 e IN2",
    problem: `Con VM = ${VM} V y PWM al ${D * 100} % en un canal del TB6612FNG, ¿qué hace el motor con cada combinación de IN1 e IN2, y qué voltaje promedio recibe?`,
    context: "Retroceder, frenar y dejar rodar libre se eligen con dos bits; el PWM solo cambia cuánto.",
    given: [`VM = ${VM} V`, `Ciclo de trabajo D = ${D}`, "Tabla de verdad del TB6612FNG (hoja de datos, H-SW control function)", "STBY en alto"],
    unknown: "Modo y voltaje promedio para cada combinación.",
    assumptions: ["Pérdidas del driver despreciadas (0.5 Ω típicos en serie)."],
    principle: "IN1/IN2 = H/L horario, L/H antihorario, H/H freno corto, L/L paro; el promedio en marcha es ±D·VM.",
    plan: "Recorrer la tabla y aplicar D·VM a las combinaciones de marcha.",
    steps: rows.map(([a, b, mode, v]) => [`IN1 = ${a}, IN2 = ${b}`, `${mode}: ${v}`] as [string, string]),
    result: `Avanzar: +${f(D * VM, 2)} V; retroceder: −${f(D * VM, 2)} V; H/H frena en seco; L/L deja rodar.`,
    check: `El valor absoluto ${f(D * VM, 2)} V es menor que VM = ${VM} V, como debe ser con D < 1.`,
    meaning: "Para detenerte en una intersección usa freno corto; para soltar el robot con suavidad, paro.",
    pitfall: "Creer que H/H pone en corto la batería: el driver une las terminales del motor entre sí, no la batería.",
    variation: [`Con D = 0.8 e IN1 = 0, IN2 = 1, ¿qué voltaje promedio recibe?`, `−${f(0.8 * VM, 2)} V.`],
    value: D * VM,
  });
}

function memoryBudget(): WorkedEntry {
  const [N, S, intB, sram, eeprom, cal] = [8, 100, 2, 2048, 1024, 2];
  const log = N * S * intB;
  const calB = N * cal * intB;
  return ex({
    title: "Un registro de lecturas que no cabe en la SRAM",
    problem: `Quieres guardar las últimas ${S} lecturas de ${N} sensores en int registro[${N}][${S}] en un Arduino UNO, y la calibración (mínimo y máximo de cada sensor) para que sobreviva al apagar. ¿Cuánta memoria usa cada cosa y dónde va?`,
    context: "El programa vive en la flash; las variables, en la SRAM; lo que debe sobrevivir sin energía, en la EEPROM.",
    given: [`ATmega328P: flash 32 KB, SRAM ${sram} bytes, EEPROM ${eeprom} bytes (hoja de datos)`, `int = ${intB} bytes en AVR`, `Calibración: ${cal} valores int por sensor`],
    unknown: "Bytes del registro y de la calibración; fracción de cada memoria.",
    assumptions: ["Las librerías y la pila también usan SRAM: no está toda disponible."],
    principle: "bytes = elementos × tamaño del tipo.",
    plan: "Calcular los bytes y compararlos con cada memoria.",
    steps: [
      ["Registro", `${N} × ${S} × ${intB} = ${log} bytes`],
      ["Fracción de SRAM", `${log} ÷ ${sram} = ${f((100 * log) / sram, 1)} %`],
      ["Calibración", `${N} × ${cal} × ${intB} = ${calB} bytes → ${f((100 * calB) / eeprom, 1)} % de la EEPROM`],
    ],
    result: `El registro ocupa ${log} bytes (${f((100 * log) / sram, 1)} % de la SRAM): deja muy poco para el resto. La calibración, ${calB} bytes, cabe de sobra en la EEPROM.`,
    check: `Con byte en lugar de int (lecturas divididas entre 4) el registro baja a ${N * S} bytes.`,
    meaning: "En un microcontrolador la memoria se presupuesta antes de programar; el compilador no avisa cuando la pila choca con tus datos.",
    pitfall: "Escribir la EEPROM en cada vuelta de loop(): cada celda soporta unas 100 000 escrituras según la hoja de datos.",
    variation: [`¿Cuántas lecturas por sensor caben si reservas 1024 bytes de SRAM para el registro?`, `1024 ÷ (${N} × ${intB}) = ${1024 / (N * intB)}.`],
    value: log,
  });
}

function piLevels(): WorkedEntry {
  const [Vs, R1, R2, Vmax] = [5, 12, 20, 3.3];
  const Vout = (Vs * R2) / (R1 + R2);
  const bad = (Vs * 20) / (10 + 20);
  return ex({
    title: "Un sensor de 5 V en una Raspberry Pi",
    problem: `Un sensor analógico entrega de 0 a ${Vs} V. La Pi no tiene ADC y su ADC externo se alimenta a ${Vmax} V. Diseña el divisor para que la señal no pase de ${Vmax} V; compara R1 = ${R1} kΩ, R2 = ${R2} kΩ con 10 kΩ y 20 kΩ.`,
    context: "Los GPIO de la Raspberry Pi trabajan a 3.3 V y solo leen 0 o 1; una señal analógica necesita un ADC y un nivel seguro.",
    given: [`Señal: 0–${Vs} V`, `Entrada máxima del ADC: ${Vmax} V`, `Opción 1: R1 = ${R1} kΩ, R2 = ${R2} kΩ`, "Opción 2: R1 = 10 kΩ, R2 = 20 kΩ"],
    unknown: "Voltaje máximo a la salida del divisor en cada opción.",
    assumptions: ["La entrada del ADC no carga al divisor."],
    principle: "Divisor: Vout = Vin · R2 / (R1 + R2).",
    plan: "Calcular Vout con Vin = 5 V en ambas opciones y comparar con 3.3 V.",
    steps: [
      ["Opción 1", `${Vs} · ${R2} / (${R1} + ${R2}) = ${f(Vout, 3)} V`],
      ["Opción 2", `${Vs} · 20 / 30 = ${f(bad, 3)} V`, "Pasa de 3.3 V por poco: con la tolerancia de las resistencias puede dañar la entrada."],
    ],
    result: `La opción 1 da ${f(Vout, 3)} V como máximo: segura. La opción 2 da ${f(bad, 3)} V: se descarta.`,
    check: `${f(Vout, 3)} V ÷ ${Vs} V = ${f(R2 / (R1 + R2), 3)}, la razón R2/(R1+R2).`,
    meaning: "Por eso muchos equipos dejan los sensores analógicos en el Arduino y le piden a la Pi solo la visión.",
    pitfall: "Conectar una salida de 5 V directo a un GPIO de la Pi: no tolera 5 V.",
    variation: ["Con R1 = 15 kΩ y R2 = 20 kΩ, ¿cuál es el máximo?", `${f((Vs * 20) / 35, 3)} V.`],
    value: Vout,
  });
}

function encoderSplit(): WorkedEntry {
  const [cpr, gear, rpm, jitter] = [12, 48, 200, 5];
  const perRev = cpr * gear;
  const rate = (perRev * rpm) / 60;
  const period = 1000 / rate;
  return ex({
    title: "¿Quién cuenta los pulsos del encoder?",
    problem: `Un motor con encoder de ${cpr} pulsos por vuelta y reductora ${gear}:1 gira la rueda a ${rpm} rpm. ¿Cada cuánto llega un pulso, y puede contarlos un programa en Linux que a veces se retrasa ${jitter} ms?`,
    context: "La Raspberry Pi comparte el procesador entre procesos; el Arduino atiende una interrupción en microsegundos.",
    given: [`${cpr} pulsos por vuelta del motor`, `Reductora ${gear}:1`, `${rpm} rpm en la rueda`, `Retraso ocasional en Linux: ${jitter} ms`],
    unknown: "Frecuencia y periodo de los pulsos; pulsos que pasan durante un retraso.",
    assumptions: ["Un solo canal del encoder.", ILUS],
    principle: "pulsos por vuelta de rueda = pulsos del motor × reducción; frecuencia = pulsos por vuelta × rpm / 60.",
    plan: "Calcular la frecuencia, su periodo y cuántos pulsos caben en el retraso.",
    steps: [
      ["Pulsos por vuelta de rueda", `${cpr} × ${gear} = ${perRev}`],
      ["Frecuencia", `${perRev} × ${rpm} / 60 = ${f(rate, 0)} pulsos/s`],
      ["Periodo", `1000 / ${f(rate, 0)} = ${f(period, 3)} ms`],
      ["Pulsos durante el retraso", `${jitter} ms / ${f(period, 3)} ms ≈ ${f(jitter / period, 0)} pulsos`],
    ],
    result: `Llega un pulso cada ${f(period, 3)} ms; un retraso de ${jitter} ms deja pasar unos ${f(jitter / period, 0)}. Los cuenta el microcontrolador con interrupciones.`,
    check: `${f(rate, 0)} pulsos/s × 60 / ${perRev} = ${rpm} rpm, la velocidad de partida.`,
    meaning: "El reparto típico: el Arduino cuenta pulsos y controla motores; la Pi procesa la cámara y manda órdenes.",
    pitfall: "Leer el encoder con un bucle de consulta en la Pi: la cuenta parece correcta a baja velocidad y falla al acelerar.",
    variation: [`¿Y a 60 rpm?`, `${f((perRev * 60) / 60, 0)} pulsos/s, uno cada ${f(1000 / perRev, 3)} ms.`],
    value: rate,
  });
}

function decoupling(): WorkedEntry {
  const C = 100e-9;
  const Xc = (fq: number) => 1 / (2 * Math.PI * fq * C);
  const [f1, f2] = [100e3, 10e6];
  return ex({
    title: "Por qué el capacitor de 100 nF va junto al chip",
    problem: `El conmutar del motor produce picos con componentes de unos ${f1 / 1e3} kHz a ${f2 / 1e6} MHz. ¿Qué impedancia ofrece un capacitor de 100 nF a esas frecuencias, y por qué debe ir pegado a los pines?`,
    context: "El capacitor de desacoplo es un camino corto a tierra para los picos rápidos, antes de que lleguen al resto del circuito.",
    given: ["C = 100 nF", `Frecuencias: ${f1 / 1e3} kHz y ${f2 / 1e6} MHz`],
    unknown: "Reactancia del capacitor a cada frecuencia.",
    assumptions: ["Capacitor ideal: sin inductancia ni resistencia parásitas.", "Frecuencias ilustrativas del ruido de conmutación."],
    principle: "Xc = 1 / (2π·f·C): a mayor frecuencia, menor impedancia.",
    plan: "Calcular Xc a cada frecuencia y compararlas.",
    steps: [
      [`A ${f1 / 1e3} kHz`, `1 / (2π · ${f1} · 1e-7) = ${f(Xc(f1), 2)} Ω`],
      [`A ${f2 / 1e6} MHz`, `1 / (2π · ${f2} · 1e-7) = ${f(Xc(f2), 3)} Ω`],
    ],
    result: `${f(Xc(f1), 1)} Ω a ${f1 / 1e3} kHz y ${f(Xc(f2), 2)} Ω a ${f2 / 1e6} MHz: casi un corto para el ruido rápido, invisible para la corriente continua.`,
    check: `Al multiplicar la frecuencia por ${f2 / f1}, Xc se divide entre ${f2 / f1}: ${f(Xc(f1), 2)} / ${f2 / f1} = ${f(Xc(f2), 3)} Ω.`,
    meaning: "Unos centímetros de pista agregan inductancia, cuya impedancia crece con la frecuencia y anula la ventaja del capacitor: por eso va junto a los pines.",
    pitfall: "Poner el capacitor en la otra esquina de la placa «porque ahí había espacio».",
    variation: ["¿Qué reactancia tiene a 1 MHz?", `${f(Xc(1e6), 2)} Ω.`],
    value: Xc(f2),
  });
}

function schematicPullUp(): WorkedEntry {
  const [V, R] = [5, 10_000];
  const I = V / R;
  return ex({
    title: "Leer un botón con pull-up en el esquemático",
    problem: `En el esquemático, el pin D4 se une con un punto a una resistencia de ${R / 1000} kΩ que va a +${V} V y a un botón que va a GND. ¿Qué lee D4 suelto y presionado, y cuánta corriente pasa al presionar?`,
    context: "El esquemático muestra conexiones, no la posición física: el punto en el cruce dice qué está unido.",
    given: [`Pull-up de ${R / 1000} kΩ a ${V} V`, "Botón entre D4 y GND", "Punto de unión entre D4, la resistencia y el botón"],
    unknown: "Nivel lógico en cada caso y corriente con el botón presionado.",
    assumptions: ["La entrada del pin no consume corriente apreciable.", "Botón ideal (0 Ω cerrado)."],
    principle: "Sin corriente por la resistencia no hay caída de voltaje; con el botón cerrado, toda la tensión cae en la resistencia (V = I·R).",
    plan: "Analizar el nodo D4 con el botón abierto y cerrado.",
    steps: [
      ["Botón suelto", `I ≈ 0 → caída en R ≈ 0 → D4 ≈ ${V} V → HIGH`],
      ["Botón presionado", `D4 unido a GND → 0 V → LOW`],
      ["Corriente", `I = ${V} / ${R} = ${f(I * 1000, 2)} mA`],
    ],
    result: `Suelto lee HIGH, presionado lee LOW, y pasan ${f(I * 1000, 2)} mA al presionar.`,
    check: `${f(I * 1000, 2)} mA × ${R / 1000} kΩ = ${V} V: toda la tensión cae en la resistencia.`,
    meaning: "La lógica está invertida: presionado = LOW. El programa debe compararlo así.",
    pitfall: "Leer como conectadas dos líneas que solo se cruzan en el dibujo, sin punto.",
    variation: ["Con un pull-up de 4.7 kΩ, ¿qué corriente pasa?", `${f(5 / 4.7, 2)} mA.`],
    value: I * 1000,
  });
}

function traceWidth(): WorkedEntry {
  // IPC-2221, capas externas: I = 0.048 · ΔT^0.44 · A^0.725 (A en mil², I en A, ΔT en °C).
  const [I, dT, oz] = [2, 10, 1.378];
  const area = (amps: number) => (amps / (0.048 * dT ** 0.44)) ** (1 / 0.725);
  const widthMil = (amps: number) => area(amps) / oz;
  const mm = (mil: number) => mil * 0.0254;
  return ex({
    title: "Ancho de pista para la corriente del motor",
    problem: `En la PCB del robot, la pista de un motor lleva ${I} A. Con cobre de 1 oz (${oz} mil de espesor), ¿qué ancho necesita para no calentarse más de ${dT} °C, según la fórmula de IPC-2221 para capas externas? ¿Y la del sensor, de 20 mA?`,
    context: "Una pista angosta es una resistencia que se calienta; la del sensor puede ser fina, la del motor no.",
    given: [`I = ${I} A (motor) y 0.02 A (sensor)`, `ΔT permitido = ${dT} °C`, `Cobre 1 oz = ${oz} mil`, "IPC-2221 externa: I = 0.048 · ΔT^0.44 · A^0.725, A en mil²"],
    unknown: "Ancho de cada pista.",
    assumptions: ["Capa externa, aire quieto; la fórmula es una guía de diseño, no una medición."],
    principle: "Despejar el área: A = (I / (0.048 · ΔT^0.44))^(1/0.725); ancho = A / espesor.",
    plan: "Calcular el área para cada corriente y dividir entre el espesor del cobre.",
    steps: [
      ["Área para el motor", `(${I} / (0.048 · ${dT}^0.44))^(1/0.725) = ${f(area(I), 1)} mil²`],
      ["Ancho para el motor", `${f(area(I), 1)} / ${oz} = ${f(widthMil(I), 1)} mil = ${f(mm(widthMil(I)), 2)} mm`],
      ["Ancho para el sensor", `${f(widthMil(0.02), 2)} mil: lo limita la fabricación, no la corriente`],
    ],
    result: `Pista del motor: unos ${f(mm(widthMil(I)), 2)} mm o más. La del sensor puede ser la mínima que fabrique tu proveedor.`,
    check: `Al sustituir A = ${f(area(I), 1)} mil² en la fórmula sale ${f(0.048 * dT ** 0.44 * area(I) ** 0.725, 3)} A.`,
    meaning: "Separar las pistas de potencia de las de señal y darles su ancho evita calor y ruido.",
    pitfall: "Dibujar todas las pistas con el ancho por defecto del programa de diseño.",
    variation: ["¿Qué ancho pide 1 A con el mismo ΔT?", `${f(mm(widthMil(1)), 2)} mm.`],
    value: mm(widthMil(I)),
  });
}

function solderJoint(): WorkedEntry {
  const [melt, tip, heat, feed, total] = [183, 330, 2, 1, 5];
  return ex({
    title: "Soldar el conector de la batería",
    problem: `Vas a soldar el conector de la batería con estaño 63/37 (funde a ${melt} °C) y el cautín a ${tip} °C. Describe la secuencia y cómo distingues una unión buena de una fría.`,
    context: "Una unión fría parece conectada en la mesa y se abre con las vibraciones de la pista: el robot se reinicia sin causa aparente.",
    given: [`Estaño 63/37, punto de fusión ${melt} °C`, `Punta a ${tip} °C (ilustrativo; sigue la hoja del estaño)`, "Pad y pata limpios, con resina"],
    unknown: "Secuencia y criterio de inspección.",
    assumptions: ["Estaño con núcleo de resina.", "Tiempos ilustrativos para una unión pequeña."],
    principle: "El estaño moja solo superficies que están por encima de su punto de fusión: se calientan las piezas, no el estaño.",
    plan: "Calentar, alimentar, retirar en orden e inspeccionar la forma.",
    steps: [
      ["Calentar", `Punta tocando pad y pata a la vez, ${heat} s`, "Ambas piezas deben pasar de 183 °C."],
      ["Alimentar", `Estaño en la unión, no en la punta, ${feed} s`],
      ["Retirar", "Primero el estaño, luego el cautín; no mover la pieza mientras solidifica"],
      ["Inspeccionar", "Cono liso y brillante que cubre el pad; una bola opaca que no moja el pad es una unión fría"],
    ],
    result: `En unos ${total} s queda una unión cónica y brillante. Si la superficie es una bola opaca, recalienta con un poco de resina.`,
    check: `${tip} °C − ${melt} °C = ${tip - melt} °C de margen para calentar la pieza sin quemar el pad.`,
    meaning: "Tirar del cable con suavidad después de soldar detecta la unión débil en el taller y no en la competencia.",
    pitfall: "Derretir el estaño en la punta y llevarlo a la unión: la resina se quema antes de llegar y el estaño no moja.",
    variation: ["Con estaño sin plomo SAC305 (funde a unos 217 °C), ¿qué cambia?", "Hace falta más temperatura y un poco más de tiempo de calentamiento."],
  });
}

/* ---------- 2.3 Programación ---------- */

function compileUploadLoop(): WorkedEntry {
  const [work, wait] = [1.2, 10];
  const period = work + wait;
  return ex({
    title: "Cuántas veces por segundo decide tu robot",
    problem: `Tu programa compila, se carga por USB y en loop() lee los sensores, calcula y mueve los motores en ${work} ms, y al final tiene delay(${wait}). ¿Cuántas veces por segundo corre loop()?`,
    context: "setup() corre una vez al encender; loop() se repite mientras haya energía. Su ritmo es el ritmo de las decisiones del robot.",
    given: [`Trabajo por vuelta: ${work} ms (medido con micros())`, `delay(${wait})`],
    unknown: "Periodo y frecuencia de loop().",
    assumptions: ["El tiempo de trabajo no cambia entre vueltas.", ILUS],
    principle: "periodo = trabajo + espera; frecuencia = 1000 / periodo (ms).",
    plan: "Sumar los tiempos de una vuelta y obtener la frecuencia.",
    steps: [
      ["Antes de correr", "Escribir → compilar (errores de sintaxis y tipos) → cargar → setup() una vez"],
      ["Periodo de loop()", `${work} + ${wait} = ${f(period, 1)} ms`],
      ["Frecuencia", `1000 / ${f(period, 1)} = ${f(1000 / period, 1)} veces por segundo`],
    ],
    result: `loop() corre unas ${f(1000 / period, 0)} veces por segundo; sin el delay, unas ${f(1000 / work, 0)}.`,
    check: `${f(1000 / period, 1)} vueltas × ${f(period, 1)} ms = 1000 ms.`,
    meaning: "A 0.3 m/s el robot avanza unos 3 mm entre decisiones con el delay; quitarlo hace el control más fino.",
    pitfall: "Agregar delay() para «que no vaya tan rápido»: el robot no va más lento, decide menos veces.",
    variation: ["Con delay(2), ¿cuántas vueltas por segundo?", `1000 / ${f(work + 2, 1)} = ${f(1000 / (work + 2), 1)}.`],
    value: 1000 / period,
  });
}

function pythonClean(): WorkedEntry {
  const lecturas = [612, -1, 598, 640, -1, 605];
  const validas = lecturas.filter((x) => x >= 0);
  const mean = validas.reduce((a, b) => a + b, 0) / validas.length;
  return ex({
    title: "Limpiar y promediar lecturas en Python",
    problem: `lecturas = [${lecturas.join(", ")}] llegan de un sensor que marca −1 cuando falla. Con validas = [x for x in lecturas if x >= 0], ¿qué queda y cuál es el promedio?`,
    context: "Python es interpretado y legible: ideal para procesar datos en la computadora del robot; en el UNO no cabe un intérprete.",
    given: [`lecturas = [${lecturas.join(", ")}]`, "−1 indica lectura fallida"],
    unknown: "Lista filtrada y su promedio.",
    assumptions: ["Las lecturas válidas son de la misma superficie.", ILUS],
    principle: "Una comprensión de lista recorre y filtra; sum() / len() promedia.",
    plan: "Recorrer la lista, conservar las no negativas y promediar.",
    steps: [
      ["Filtrar", `validas = [${validas.join(", ")}] (${lecturas.length - validas.length} descartadas)`],
      ["Sumar", `sum(validas) = ${validas.reduce((a, b) => a + b, 0)}`],
      ["Promediar", `${validas.reduce((a, b) => a + b, 0)} / ${validas.length} = ${f(mean, 2)}`],
    ],
    result: `validas = [${validas.join(", ")}] y el promedio es ${f(mean, 2)}.`,
    check: `Promediar sin filtrar daría ${f(lecturas.reduce((a, b) => a + b, 0) / lecturas.length, 2)}: los −1 lo jalan hacia abajo.`,
    meaning: "En el laboratorio de código puedes ejecutar este programa de verdad: Python corre en tu navegador.",
    pitfall: "Sangrar mal el bloque del for: en Python la indentación es sintaxis y cambia qué líneas se repiten.",
    variation: ["Si todas las lecturas fueran −1, ¿qué pasa con sum(validas) / len(validas)?", "len(validas) = 0: ZeroDivisionError. Hay que revisar antes de dividir."],
    value: mean,
  });
}

function assignmentBug(): WorkedEntry {
  const reads = [120, 880, 300];
  return ex({
    title: "if (lectura = 500): compila y siempre gira",
    problem: `El código dice if (lectura = 500) { girarIzquierda(); }. Traza tres vueltas con lecturas ${reads.join(", ")}: ¿qué hace el robot y qué haría con ==?`,
    context: "La sintaxis es la forma; la semántica, lo que el programa hace. Un error semántico compila sin avisar.",
    given: [`Lecturas: ${reads.join(", ")}`, "En C++, una asignación vale el valor asignado; cualquier valor distinto de 0 es verdadero"],
    unknown: "Rama que se ejecuta en cada vuelta, con = y con ==.",
    assumptions: ["El resto del programa es correcto."],
    principle: "= asigna; == compara.",
    plan: "Evaluar la condición en cada vuelta con ambos operadores.",
    steps: reads.map((r, i) => [`Vuelta ${i + 1}, lectura = ${r}`, `con =: lectura pasa a 500, condición 500 → verdadera → gira. Con ==: ${r} == 500 es ${r === 500 ? "verdadera" : "falsa"}`] as [string, string]),
    result: "Con = el robot gira en las tres vueltas y además pierde la lectura real; con == no gira en ninguna.",
    check: "Compilar con advertencias activadas (-Wall) marca «suggest parentheses around assignment used as truth value».",
    meaning: "Los errores semánticos solo se encuentran probando: por eso se imprimen variables y se escriben pruebas.",
    pitfall: "Confiar en que «si compila, está bien».",
    variation: ["¿Y con if (lectura = 0)?", "La condición vale 0: falsa siempre, y la lectura queda en 0."],
  });
}

function millisOverflow(): WorkedEntry {
  const intMax = 32767;
  const ulMax = 4294967295;
  return ex({
    title: "Guardar millis() en un int",
    problem: "Un equipo escribe int inicio = millis(); para medir el tiempo de la ronda. ¿Cuándo se rompe y qué tipo debe usar? ¿Qué valores deberían ser const?",
    context: "Elegir tipo y constancia es parte del diseño: el compilador hace exactamente lo que el tipo permite.",
    given: [`int en AVR: 16 bits con signo, máximo ${intMax}`, `unsigned long: 32 bits sin signo, máximo ${ulMax}`, "millis() cuenta milisegundos desde el arranque"],
    unknown: "Tiempo hasta el desbordamiento con cada tipo.",
    assumptions: ["Arduino UNO (AVR)."],
    principle: "Un tipo de n bits guarda hasta 2^(n−1) − 1 con signo, o 2^n − 1 sin signo.",
    plan: "Convertir el máximo de cada tipo a tiempo.",
    steps: [
      ["int", `${intMax} ms = ${f(intMax / 1000, 1)} s: a partir de ahí el valor se vuelve negativo`],
      ["unsigned long", `${ulMax} ms = ${f(ulMax / 86_400_000, 1)} días`],
      ["Constantes", "const int PIN_SENSOR = A0; const int VEL_MAX = 255; la lectura y el tiempo son variables"],
    ],
    result: `Con int falla a los ${f(intMax / 1000, 1)} s, antes de terminar una ronda; con unsigned long, tras ${f(ulMax / 86_400_000, 1)} días.`,
    check: `2^15 − 1 = ${2 ** 15 - 1} y 2^32 − 1 = ${2 ** 32 - 1}.`,
    meaning: "Los pines y límites van como const: el compilador impide cambiarlos por error.",
    pitfall: "Usar int para tiempos porque «funcionó en la prueba de 10 segundos».",
    variation: ["¿Y con unsigned int (16 bits sin signo)?", `${2 ** 16 - 1} ms = ${f((2 ** 16 - 1) / 1000, 1)} s.`],
    value: intMax / 1000,
  });
}

function correctionFunction(): WorkedEntry {
  const [base, kp, err] = [150, 20, -2];
  const c = kp * err;
  const lim = (v: number) => Math.min(255, Math.max(0, v));
  return ex({
    title: "corregir(error, kp): una función, muchos usos",
    problem: `int corregir(int error, int kp) devuelve kp·error. Con base = ${base}, kp = ${kp} y error = ${err}, ¿qué velocidades salen si izq = base + c y der = base − c? ¿Cambia error dentro de la función si la función lo modifica?`,
    context: "Poner el cálculo en una función permite probarlo aparte y usarlo en seguir línea, evasión y búsqueda.",
    given: [`base = ${base}`, `kp = ${kp}`, `error = ${err} (línea a la izquierda)`, "Parámetros por valor"],
    unknown: "Velocidades de cada rueda.",
    assumptions: ["Velocidades limitadas a 0–255."],
    principle: "Los parámetros por valor son copias: cambiarlos dentro no afecta a quien llama.",
    plan: "Llamar a la función, aplicar la corrección y limitar.",
    steps: [
      ["Llamada", `c = corregir(${err}, ${kp}) = ${c}`],
      ["Izquierda", `${base} + (${c}) = ${lim(base + c)}`],
      ["Derecha", `${base} − (${c}) = ${lim(base - c)}`],
      ["Copia", "Si dentro se hace error = 0, la variable de loop() sigue en −2"],
    ],
    result: `izq = ${lim(base + c)}, der = ${lim(base - c)}: la rueda derecha acelera y el robot gira hacia la línea.`,
    check: `El promedio de las ruedas es ${(lim(base + c) + lim(base - c)) / 2} = base: la corrección solo reparte velocidad.`,
    meaning: "Una función pura (sin pines) se puede probar en la computadora con varios errores antes de ir a la pista.",
    pitfall: "Esperar que la función cambie una variable de quien llama sin usar una referencia (&) o un valor de retorno.",
    variation: ["Con error = 6, ¿qué velocidades salen?", `izq = ${lim(base + kp * 6)}, der = ${lim(base - kp * 6)} (limitadas).`],
    value: lim(base - c),
  });
}

function staticCounter(): WorkedEntry {
  const crosses = [false, true, false, true, true];
  let local = 0;
  let stat = 0;
  const rows: [string, string][] = [];
  crosses.forEach((cross, i) => {
    local = 0;
    if (cross) {
      local++;
      stat++;
    }
    rows.push([`Llamada ${i + 1}${cross ? " (cruce)" : ""}`, `local: ${local}; static: ${stat}`]);
  });
  return ex({
    title: "Contar intersecciones dentro de una función",
    problem: `contarCruce(bool cruce) suma 1 si hay cruce y devuelve la cuenta. Con int cuenta = 0; local o con static int cuenta = 0;, ¿qué devuelve en cinco llamadas con cruces ${crosses.map((c) => (c ? "sí" : "no")).join(", ")}?`,
    context: "Para decidir en la tercera intersección, el robot tiene que recordar las anteriores entre vueltas de loop().",
    given: [`Cruces: ${crosses.map((c) => (c ? "sí" : "no")).join(", ")}`, "Versión A: int cuenta = 0; dentro de la función", "Versión B: static int cuenta = 0;"],
    unknown: "Valor devuelto en cada llamada.",
    assumptions: ["La función se llama una vez por vuelta."],
    principle: "Una local se crea en cada llamada; static se inicializa una sola vez y conserva su valor.",
    plan: "Trazar las cinco llamadas con ambas versiones.",
    steps: rows,
    result: `La versión local nunca pasa de 1; la static termina en ${stat}, el número real de cruces.`,
    check: `Hay ${crosses.filter(Boolean).length} «sí» en la lista: coincide con la versión static.`,
    meaning: "static es útil para recordar dentro de una función sin exponer una global que otras partes puedan pisar.",
    pitfall: "Usar una global llamada cuenta que otra función también modifica.",
    variation: ["Con una global int cuenta = 0; fuera de todas las funciones, ¿qué devuelve la quinta llamada?", `${stat}, igual que static, pero cualquier función podría cambiarla.`],
    value: stat,
  });
}

function incrementalBuild(): WorkedEntry {
  const includes: Record<string, string[]> = {
    "robot.ino": ["control.h", "motores.h"],
    "control.cpp": ["control.h", "sensores.h"],
    "sensores.cpp": ["sensores.h"],
    "motores.cpp": ["motores.h"],
  };
  const rebuild = (changed: string) => Object.entries(includes).filter(([file, inc]) => file === changed || inc.includes(changed)).map(([file]) => file);
  return ex({
    title: "Qué se recompila cuando cambias un módulo",
    problem: "El programa tiene robot.ino, control, sensores y motores (.h y .cpp). Quién incluye a quién está en los datos. En una compilación incremental, ¿qué archivos se recompilan si cambias sensores.cpp? ¿Y si cambias sensores.h?",
    context: "Una interfaz (.h) estable deja que cada persona cambie su implementación (.cpp) sin obligar a recompilar ni revisar lo de los demás.",
    given: Object.entries(includes).map(([file, inc]) => `${file} incluye ${inc.join(" y ")}`),
    unknown: "Archivos que se recompilan en cada caso.",
    assumptions: ["Compilación incremental: solo se recompila lo que cambió o incluye algo que cambió."],
    principle: "Un .cpp depende de sí mismo y de cada .h que incluye.",
    plan: "Buscar qué archivos son o incluyen el archivo cambiado.",
    steps: [
      ["Cambia sensores.cpp", rebuild("sensores.cpp").join(", ")],
      ["Cambia sensores.h", rebuild("sensores.h").join(", ")],
      ["Cambia motores.h", rebuild("motores.h").join(", ")],
    ],
    result: `Cambiar la implementación toca ${rebuild("sensores.cpp").length} archivo; cambiar la interfaz, ${rebuild("sensores.h").length}.`,
    check: "robot.ino no incluye sensores.h: las dependencias van en un sentido (robot → control → sensores).",
    meaning: "Cambiar un .h es cambiar un contrato: avisa al equipo. Cambiar un .cpp es asunto interno del módulo.",
    pitfall: "Poner todo en un .h «para que se vea en todos lados»: cualquier cambio recompila y rompe a todos.",
    variation: ["Si control.h incluyera sensores.h, ¿qué se recompilaría al cambiar sensores.h?", "sensores.cpp, control.cpp y robot.ino."],
  });
}

function libraryBudget(): WorkedEntry {
  const [flashMax, ramMax] = [32256, 2048];
  const before = [6214, 412];
  const after = [8090, 512];
  const pct = (a: number, b: number) => f((100 * a) / b, 1);
  return ex({
    title: "Lo que cuesta agregar una librería",
    problem: `El compilador informa ${before[0]} bytes de programa y ${before[1]} de variables globales. Al agregar una librería de servo, ${after[0]} y ${after[1]}. ¿Qué porcentaje usa cada memoria antes y después, y cuánta SRAM queda para la pila?`,
    context: "#include trae código ya probado, pero ocupa flash y RAM; en el UNO la RAM es lo que se acaba primero.",
    given: [`Máximo de programa en el UNO: ${flashMax} bytes (32 KB menos el cargador)`, `SRAM: ${ramMax} bytes`, `Antes: ${before.join(" / ")} bytes`, `Después: ${after.join(" / ")} bytes`],
    unknown: "Porcentajes y RAM libre.",
    assumptions: ["Cifras ilustrativas: lee las tuyas en el mensaje del compilador después de compilar."],
    principle: "porcentaje = usado / máximo; RAM libre = SRAM − globales.",
    plan: "Calcular las cuatro fracciones y la RAM restante.",
    steps: [
      ["Programa", `${before[0]} → ${after[0]} bytes: ${pct(before[0]!, flashMax)} % → ${pct(after[0]!, flashMax)} %`],
      ["Globales", `${before[1]} → ${after[1]} bytes: ${pct(before[1]!, ramMax)} % → ${pct(after[1]!, ramMax)} %`],
      ["RAM libre", `${ramMax} − ${after[1]} = ${ramMax - after[1]!} bytes para pila y variables locales`],
    ],
    result: `La librería cuesta ${after[0]! - before[0]!} bytes de programa y ${after[1]! - before[1]!} de RAM; quedan ${ramMax - after[1]!} bytes libres.`,
    check: `${pct(after[0]!, flashMax)} % de la flash está lejos del límite; la RAM es la que hay que vigilar.`,
    meaning: "Antes de agregar una librería revisa que sea compatible con tu placa, su licencia y que sus ejemplos funcionen.",
    pitfall: "Agregar librerías «por si acaso»: cada una ocupa memoria aunque no la uses mucho.",
    variation: ["Si las globales llegaran a 1900 bytes, ¿cuánto queda?", `${ramMax - 1900} bytes: el IDE avisa de poca memoria y el programa puede fallar.`],
    value: ramMax - after[1]!,
  });
}

function motorClass(): WorkedEntry {
  const lim = (v: number) => Math.min(255, Math.max(-255, v));
  const calls: [string, number][] = [
    ["der", -320],
    ["izq", 180],
    ["der", 90],
  ];
  const state: Record<string, number> = { izq: 0, der: 0 };
  const rows = calls.map(([m, v]) => {
    state[m] = lim(v);
    return [`${m}.mover(${v})`, `${m}.vel = ${state[m]}; izq.vel = ${state.izq}, der.vel = ${state.der}`] as [string, string];
  });
  return ex({
    title: "Dos objetos Motor con su propio estado",
    problem: "class Motor guarda sus pines y su velocidad; mover(v) limita v a ±255. Traza der.mover(-320), izq.mover(180) y der.mover(90).",
    context: "Una clase escribe el comportamiento una vez; cada objeto (izq, der) guarda su propio estado.",
    given: ["Motor izq(5, 7, 8); Motor der(6, 9, 10);", "mover(v): vel = constrain(v, -255, 255)"],
    unknown: "Velocidad guardada en cada objeto tras cada llamada.",
    assumptions: ["Pines del ejemplo de la unidad; el robot del constructor puede usar otros."],
    principle: "Encapsulación: vel solo cambia a través de mover(), que aplica el límite.",
    plan: "Aplicar cada llamada al objeto correspondiente.",
    steps: rows,
    result: `Al final izq.vel = ${state.izq} y der.vel = ${state.der}; el −320 quedó en −255.`,
    check: "Ninguna llamada a der cambió izq: cada objeto tiene sus propios datos.",
    meaning: "Si mañana cambias de driver, solo cambias la clase; el resto del programa sigue llamando mover().",
    pitfall: "Hacer públicos los pines y la velocidad: cualquiera puede escribir un valor fuera de rango sin pasar por el límite.",
    variation: ["¿Qué hacen izq.mover(200); der.mover(-200);?", "Giran en sentidos opuestos: el robot rota sobre su eje."],
    value: state.der,
  });
}

function stateMachineTrace(): WorkedEntry {
  type S = "SEGUIR" | "EVADIR" | "BUSCAR";
  const ticks: { obst: boolean; linea: boolean }[] = [
    { obst: false, linea: true },
    { obst: true, linea: true },
    { obst: false, linea: false },
    { obst: false, linea: false },
    { obst: false, linea: true },
    { obst: false, linea: false },
  ];
  let s: S = "SEGUIR";
  const rows: [string, string][] = [];
  ticks.forEach((t, i) => {
    const before = s;
    if (s === "SEGUIR") s = t.obst ? "EVADIR" : t.linea ? "SEGUIR" : "BUSCAR";
    else if (s === "EVADIR") s = t.linea ? "SEGUIR" : "EVADIR";
    else s = t.linea ? "SEGUIR" : "BUSCAR";
    rows.push([`Vuelta ${i + 1}: obstáculo ${t.obst ? "sí" : "no"}, línea ${t.linea ? "sí" : "no"}`, `${before} → ${s}`]);
  });
  return ex({
    title: "Trazar una máquina de estados",
    problem: "Estados: SEGUIR, EVADIR, BUSCAR. Reglas: en SEGUIR, obstáculo → EVADIR y sin línea → BUSCAR; en EVADIR, volver a ver la línea después de rodear → SEGUIR; en BUSCAR, ver la línea → SEGUIR. Traza seis vueltas con las entradas dadas.",
    context: "Con switch (estado) cada comportamiento y sus salidas quedan separados; se prueba vuelta por vuelta.",
    given: ticks.map((t, i) => `Vuelta ${i + 1}: obstáculo ${t.obst ? "sí" : "no"}, línea ${t.linea ? "sí" : "no"}`),
    unknown: "Estado al terminar cada vuelta.",
    assumptions: ["Cada vuelta de loop() evalúa una sola transición."],
    principle: "En cada vuelta solo se evalúan las transiciones del estado actual.",
    plan: "Aplicar la tabla de transiciones vuelta por vuelta.",
    steps: rows,
    result: `Secuencia final: ${rows.map((r) => r[1].split(" → ")[1]).join(", ")}.`,
    check: "En ninguna vuelta se pasa de EVADIR a BUSCAR: esa transición no existe en la tabla.",
    meaning: "Si el robot hace algo raro, la traza dice en qué estado estaba y qué entrada lo cambió.",
    pitfall: "Revisar el obstáculo dentro de BUSCAR y de SEGUIR con código copiado: se corrige uno y se olvida el otro.",
    variation: ["Si en la vuelta 6 el robot estuviera en EVADIR sin ver la línea, ¿a qué estado pasa?", "Se queda en EVADIR."],
  });
}

function checksum(): WorkedEntry {
  const sum = (s: string) => [...s].reduce((a, ch) => (a + ch.charCodeAt(0)) % 256, 0);
  const msg = "L:120,R:80";
  const lost = "L:10,R:80";
  return ex({
    title: "Un checksum que atrapa el byte perdido",
    problem: `La Pi envía «${msg}» y, al final, la suma de sus bytes módulo 256. Si se pierde el «2», el Arduino recibe «${lost}» con la suma original. ¿Lo detecta?`,
    context: "«L:10» también tiene formato válido: sin verificación, el Arduino lo aceptaría y el robot giraría.",
    given: [`Mensaje: «${msg}» (ASCII)`, "Checksum = suma de los códigos ASCII mod 256", `Recibido: «${lost}»`],
    unknown: "Checksum enviado y recalculado.",
    assumptions: ["El checksum mismo llegó bien."],
    principle: "El receptor recalcula la suma y la compara con la recibida; si difieren, descarta el mensaje.",
    plan: "Sumar los bytes de ambos mensajes y comparar.",
    steps: [
      ["Enviado", `suma(«${msg}») mod 256 = ${sum(msg)}`],
      ["Recibido", `suma(«${lost}») mod 256 = ${sum(lost)}`, `Falta el «2», cuyo código ASCII es ${"2".charCodeAt(0)}.`],
      ["Comparación", `${sum(msg)} ≠ ${sum(lost)} → se descarta`],
    ],
    result: `El Arduino calcula ${sum(lost)}, distinto de ${sum(msg)}: descarta el mensaje y espera el siguiente.`,
    check: `${sum(lost)} + ${"2".charCodeAt(0)} = ${sum(lost) + "2".charCodeAt(0)} ≡ ${(sum(lost) + "2".charCodeAt(0)) % 256} (mod 256), la suma original.`,
    meaning: "Un checksum detecta mensajes alterados; no detecta un cable desconectado (eso lo hace el tiempo de espera).",
    pitfall: "Una suma simple no detecta dos bytes intercambiados: «L:210» y «L:120» suman igual. Un CRC sí lo detecta.",
    variation: ["¿Cuál es el checksum de «L:0,R:0»?", `${sum("L:0,R:0")}.`],
    value: sum(msg),
  });
}

function commandTimeout(): WorkedEntry {
  const [period, timeout, v] = [50, 200, 0.5];
  const received = [0, 50, 100, 150];
  const stop = received.at(-1)! + timeout;
  return ex({
    title: "Detener los motores si la Pi deja de hablar",
    problem: `La Pi manda órdenes cada ${period} ms; la última llega a los ${received.at(-1)} ms y luego se congela. El Arduino detiene los motores si pasan ${timeout} ms sin un mensaje válido. ¿Cuándo se detiene y cuánto avanza el robot a ${v} m/s mientras espera?`,
    context: "Un sistema seguro asume que algo fallará y define qué hacer: el estado seguro es detenerse.",
    given: [`Mensajes en ${received.join(", ")} ms`, `Tiempo de espera: ${timeout} ms`, `Velocidad: ${v} m/s`],
    unknown: "Instante en que se detiene y distancia recorrida sin órdenes.",
    assumptions: ["millis() se revisa en cada vuelta de loop(), que dura mucho menos que el tiempo de espera."],
    principle: "if (millis() − ultimoMensaje > TIEMPO_ESPERA) detener();",
    plan: "Sumar el tiempo de espera a la última llegada y calcular la distancia.",
    steps: [
      ["Última orden", `${received.at(-1)} ms`],
      ["Detención", `${received.at(-1)} + ${timeout} = ${stop} ms`],
      ["Distancia a ciegas", `${v} m/s × ${timeout / 1000} s = ${f(v * (timeout / 1000), 2)} m`],
    ],
    result: `Se detiene a los ${stop} ms, tras avanzar ${f(v * (timeout / 1000) * 100, 0)} cm sin órdenes nuevas.`,
    check: `${timeout} ms son ${timeout / period} periodos de mensaje: tolera perder ${timeout / period - 1} mensajes seguidos sin detenerse.`,
    meaning: "Elegir el tiempo de espera equilibra seguridad (corto) y tolerancia a mensajes perdidos (largo).",
    pitfall: "Seguir con la última orden indefinidamente: si la Pi se reinicia, el robot sale de la pista a toda velocidad.",
    variation: ["Con un tiempo de espera de 100 ms, ¿cuánto avanza?", `${f(v * 0.1 * 100, 0)} cm.`],
    value: stop,
  });
}

function offByOne(): WorkedEntry {
  const s = [702, 688, 715, 695];
  const garbage = 31770;
  const good = s.reduce((a, b) => a + b, 0) / 4;
  const bad = (s[1]! + s[2]! + s[3]! + garbage) / 4;
  return ex({
    title: "Un promedio absurdo y el índice que se pasa",
    problem: `int s[4] = {${s.join(", ")}}; y el promedio se calcula con for (i = 1; i <= 4; i++). El resultado no tiene sentido. Depura: reproduce, aísla, observa, corrige y vuelve a probar.`,
    context: "Leer fuera de un arreglo en C++ no da error: devuelve lo que haya en esa memoria.",
    given: [`s = {${s.join(", ")}}`, "Índices válidos: 0 a 3", `Lo que había después del arreglo (ilustrativo): ${garbage}`],
    unknown: "Causa del error y promedio correcto.",
    assumptions: ["El valor fuera del arreglo es ilustrativo: cambia en cada programa."],
    principle: "Un arreglo de N elementos se recorre con i desde 0 mientras i < N.",
    plan: "Imprimir i y s[i] en cada vuelta para ver qué se suma.",
    steps: [
      ["Reproducir", `El promedio sale ${f(bad, 0)} siempre con estos datos`],
      ["Aislar", "Las lecturas son correctas; el problema está en el ciclo del promedio"],
      ["Observar", `Imprime i = 1, 2, 3, 4: falta s[0] = ${s[0]} y s[4] = ${garbage} no es del arreglo`],
      ["Corregir", "for (int i = 0; i < 4; i++)"],
      ["Volver a probar", `(${s.join(" + ")}) / 4 = ${f(good, 2)}`],
    ],
    result: `El ciclo se saltaba s[0] y leía s[4]. Corregido, el promedio es ${f(good, 2)}.`,
    check: `${f(good, 2)} queda entre la menor (${Math.min(...s)}) y la mayor (${Math.max(...s)}) lectura, como todo promedio.`,
    meaning: "Depurar es encontrar la causa, no tapar el síntoma: limitar el promedio a 1023 lo habría escondido.",
    pitfall: "Cambiar el código al azar hasta que el número «se vea bien».",
    variation: ["Con for (i = 0; i <= 4; i++), ¿cuántos elementos suma?", "Cinco: los cuatro válidos y s[4], que no existe."],
    value: good,
  });
}

function gitBisect(): WorkedEntry {
  const commits = 40;
  const steps = Math.ceil(Math.log2(commits));
  return ex({
    title: "Encontrar el commit que rompió el robot",
    problem: `Hace ${commits} commits el robot seguía bien la línea; hoy oscila. Con git bisect pruebas una versión intermedia y marcas good o bad. ¿Cuántas pruebas necesitas como máximo?`,
    context: "Cada commit con un mensaje claro es una versión a la que puedes volver; bisect las recorre por mitades.",
    given: [`${commits} commits entre la versión buena y la mala`, "Cada prueba en la pista descarta la mitad de los candidatos"],
    unknown: "Número máximo de pruebas.",
    assumptions: ["El fallo aparece siempre a partir de un commit concreto (no es intermitente)."],
    principle: "Búsqueda binaria: con n candidatos bastan ⌈log₂ n⌉ pruebas.",
    plan: "Calcular log₂ de los candidatos y redondear hacia arriba.",
    steps: [
      ["Mitades", `${commits} → 20 → 10 → 5 → 3 → 2 → 1`],
      ["Fórmula", `⌈log₂ ${commits}⌉ = ⌈${f(Math.log2(commits), 2)}⌉ = ${steps}`],
    ],
    result: `Como máximo ${steps} pruebas en la pista, en lugar de hasta ${commits} probando uno por uno.`,
    check: `2^${steps} = ${2 ** steps} ≥ ${commits} y 2^${steps - 1} = ${2 ** (steps - 1)} < ${commits}.`,
    meaning: "Un mensaje como «Baja KP de 8 a 5: oscilaba en curvas cerradas» te dice al instante qué cambió en el commit culpable.",
    pitfall: "Juntar diez cambios en un solo commit «cambios»: bisect encuentra el commit, pero no cuál de los diez cambios fue.",
    variation: ["¿Y con 100 commits?", `${Math.ceil(Math.log2(100))} pruebas.`],
    value: steps,
  });
}

function unitTests(): WorkedEntry {
  const buggy = (v: number) => (v > 255 ? 255 : v < 0 ? 255 : v);
  const fixed = (v: number) => (v > 255 ? 255 : v < 0 ? 0 : v);
  const cases = [100, 300, -20, 0, 255];
  const expected = cases.map(fixed);
  return ex({
    title: "Casos de prueba para limitar()",
    problem: `limitar(v) debe dejar v entre 0 y 255, pero alguien escribió if (v < 0) v = 255;. Diseña los casos, ejecútalos contra esa versión y di cuáles fallan.`,
    context: "Una función pura se prueba en la computadora en segundos, antes de arriesgar el robot en la pista.",
    given: [`Casos: ${cases.join(", ")}`, "Esperado: el valor si está en rango, 0 si es negativo, 255 si pasa de 255"],
    unknown: "Resultado de cada caso con la versión con error.",
    assumptions: ["La función no toca hardware."],
    principle: "Probar un valor normal, ambos lados fuera de rango y los dos bordes.",
    plan: "Comparar la salida real con la esperada caso por caso.",
    steps: cases.map((c, i) => [`limitar(${c})`, `esperado ${expected[i]}, obtenido ${buggy(c)} → ${buggy(c) === expected[i] ? "pasa" : "FALLA"}`] as [string, string]),
    result: `Falla ${cases.filter((c, i) => buggy(c) !== expected[i]).length} caso: el negativo. Un robot con esa función iría a toda velocidad al pedirle −20.`,
    check: "Con la línea corregida (v = 0) los cinco casos pasan.",
    meaning: "Los casos borde (0, 255, negativos) son donde más se equivoca uno: ahí van las pruebas.",
    pitfall: "Probar solo limitar(100): pasa en ambas versiones y no dice nada.",
    variation: ["¿Qué caso detectaría un límite escrito como v > 256?", "limitar(256): debe dar 255 y daría 256."],
  });
}

/* ---------- 2.5 Estrategias de pista ---------- */

function avoidanceGeometry(): WorkedEntry {
  const [wo, lo, wr, lr, gap, margin] = [10, 10, 14, 15, 5, 3];
  const side = wo / 2 + wr / 2 + margin;
  const ahead = gap + lo + lr + margin;
  return ex({
    title: "Cuánto rodear un obstáculo",
    problem: `El robot (${wr} cm de ancho, ${lr} cm de largo) se detiene con su frente a ${gap} cm de un obstáculo de ${wo} × ${lo} cm centrado en la línea. Con ${margin} cm de margen, ¿cuánto debe moverse de lado y cuánto avanzar antes de volver?`,
    context: "Si regresa demasiado pronto, la parte trasera del robot golpea el obstáculo; si se aleja demasiado, tarda en reencontrar la línea.",
    given: [`Obstáculo: ${wo} cm de ancho, ${lo} cm de largo`, `Robot: ${wr} cm de ancho, ${lr} cm de largo`, `Distancia al frente: ${gap} cm`, `Margen: ${margin} cm`],
    unknown: "Desplazamiento lateral y avance.",
    assumptions: ["Obstáculo rectangular centrado en la línea; el robot avanza recto al costado.", ILUS],
    principle: "Lateral ≥ mitad del obstáculo + mitad del robot; avance ≥ distancia + largo del obstáculo + largo del robot.",
    plan: "Sumar las mitades para el lateral y los largos para el avance, más el margen.",
    steps: [
      ["Lateral", `${wo}/2 + ${wr}/2 + ${margin} = ${side} cm`],
      ["Avance", `${gap} + ${lo} + ${lr} + ${margin} = ${ahead} cm`, "La parte trasera debe pasar el borde lejano del obstáculo."],
    ],
    result: `Moverse ${side} cm de lado y avanzar ${ahead} cm antes de girar de regreso.`,
    check: `Con el lateral, el costado del robot queda a ${side} − ${wr / 2} − ${wo / 2} = ${margin} cm del obstáculo: el margen.`,
    meaning: "Medir la maniobra con un sensor lateral se adapta a obstáculos de otro tamaño; los tiempos fijos no.",
    pitfall: "Programar la evasión con tiempos: con la batería baja el robot avanza menos y choca al volver.",
    variation: ["Si el obstáculo mide 15 cm de largo, ¿cuánto avanza?", `${gap + 15 + lr + margin} cm.`],
    value: ahead,
  });
}

function rampFilter(): WorkedEntry {
  const [sigma, N, T, thr] = [3, 10, 4, 4];
  const sigmaN = sigma / Math.sqrt(N);
  return ex({
    title: "Detectar la rampa sin falsas alarmas",
    problem: `La inclinación medida en el piso plano tiene ruido con desviación estándar de ${sigma}°. Promedias ${N} lecturas tomadas cada ${T} ms y el umbral de rampa es ${thr}°. ¿Cuánto ruido queda y cuánto se retrasa la detección?`,
    context: "Un umbral cerca del ruido dispara falsas alarmas en el piso; un promedio largo las quita, pero detecta tarde.",
    given: [`σ = ${sigma}°`, `N = ${N} lecturas`, `Periodo de muestreo: ${T} ms`, `Umbral: ${thr}°`],
    unknown: "Ruido después del promedio, umbral en desviaciones y retraso.",
    assumptions: ["Ruido independiente entre lecturas.", ILUS],
    principle: "Promediar N lecturas independientes divide la desviación entre √N; la ventana completa tarda N·T.",
    plan: "Calcular σ/√N, comparar con el umbral y obtener el retraso.",
    steps: [
      ["Ruido sin filtro", `el umbral está a ${thr} / ${sigma} = ${f(thr / sigma, 2)} σ: falsas alarmas frecuentes`],
      ["Ruido filtrado", `${sigma} / √${N} = ${f(sigmaN, 2)}°`],
      ["Umbral en σ", `${thr} / ${f(sigmaN, 2)} = ${f(thr / sigmaN, 1)} σ`],
      ["Retraso", `${N} × ${T} = ${N * T} ms para llenar la ventana`],
    ],
    result: `El ruido baja a ${f(sigmaN, 2)}° y el umbral queda a ${f(thr / sigmaN, 1)} σ; la detección se retrasa ${N * T} ms.`,
    check: `Con N = 1 la fórmula devuelve σ = ${sigma}°, el ruido sin filtrar.`,
    meaning: "Elegir N es un compromiso: más lecturas, menos falsas alarmas y más retraso.",
    pitfall: "Bajar el umbral para detectar antes: las falsas alarmas aumentan.",
    variation: ["Con N = 4, ¿qué ruido y qué retraso?", `${f(sigma / 2, 2)}° y ${4 * T} ms.`],
    value: sigmaN,
  });
}

function lastSeenSearch(): WorkedEntry {
  const errs: (number | null)[] = [0, 1, 2, 3, null, null];
  let last = 0;
  const rows: [string, string][] = errs.map((e, i) => {
    if (e !== null) {
      last = e;
      return [`Lectura ${i + 1}: error ${e}`, "sigue la línea; último lado = " + (e > 0 ? "derecha" : e < 0 ? "izquierda" : "centro")];
    }
    return [`Lectura ${i + 1}: sin línea`, `gira hacia ${last > 0 ? "la derecha" : last < 0 ? "la izquierda" : "el último lado visto"}`];
  });
  return ex({
    title: "Recordar de qué lado se fue la línea",
    problem: `En una curva cerrada, el error (positivo = línea a la derecha) pasa por ${errs.filter((e) => e !== null).join(", ")} y luego ningún sensor ve la línea. ¿Hacia dónde debe girar el robot?`,
    context: "Cuando la línea sale por un costado en una curva, el último error dice por dónde se fue.",
    given: [`Errores: ${errs.map((e) => (e === null ? "sin línea" : e)).join(", ")}`, "Convención: error > 0 = línea a la derecha"],
    unknown: "Dirección de búsqueda.",
    assumptions: ["La pérdida ocurre en una curva, no en un gap."],
    principle: "Guardar el signo del último error válido y girar hacia ese lado.",
    plan: "Actualizar el último lado mientras hay línea y usarlo al perderla.",
    steps: rows,
    result: "Gira a la derecha: la línea se fue por ese lado.",
    check: "El error creció de 0 a 3 antes de perderse: la línea se alejaba hacia la derecha.",
    meaning: "En un gap, en cambio, conviene seguir recto: el contexto decide la regla.",
    pitfall: "Girar siempre al mismo lado al perder la línea: en la mitad de las curvas aleja al robot.",
    variation: ["Si los errores fueran 0, −1, −3 y luego nada, ¿hacia dónde gira?", "A la izquierda."],
  });
}

function zoneDebounce(): WorkedEntry {
  const readings = [210, 930, 220, 940, 950, 960, 230];
  const [thr, need] = [800, 3];
  let streak = 0;
  let zone = false;
  const rows: [string, string][] = readings.map((r, i) => {
    streak = r > thr ? streak + 1 : 0;
    if (!zone && streak >= need) zone = true;
    return [`Lectura ${i + 1}: ${r}`, `${r > thr ? "brillante" : "normal"}; seguidas = ${streak}; ${zone ? "ZONA" : "PISTA"}`];
  });
  const naive = readings.findIndex((r) => r > thr) + 1;
  return ex({
    title: "Entrar a la zona solo con evidencia suficiente",
    problem: `La cinta reflectiva de la entrada de la zona da lecturas altas. Una regla pide ${need} lecturas seguidas por encima de ${thr} para cambiar de estado. Traza las lecturas ${readings.join(", ")}.`,
    context: "Un brillo aislado (una gota de pegamento, un reflejo) no debe sacar al robot del modo pista: una transición falsa puede ser peor que no detectar.",
    given: [`Umbral: ${thr}`, `Confirmación: ${need} lecturas seguidas`, `Lecturas: ${readings.join(", ")}`],
    unknown: "Lectura en la que se confirma la zona.",
    assumptions: ["Lecturas y umbral ilustrativos; la marca de la zona depende de las reglas vigentes."],
    principle: "Antirrebote por conteo: el contador sube con cada lectura alta y vuelve a 0 con una baja.",
    plan: "Trazar el contador y el estado.",
    steps: rows,
    result: `Se entra a la zona en la lectura ${readings.findIndex((_, i) => rows[i]![1].endsWith("ZONA")) + 1}. Sin confirmación, la lectura ${naive} (un brillo aislado) habría disparado la transición.`,
    check: `Entre la lectura ${naive} y la confirmación hubo una lectura normal que reinició el contador.`,
    meaning: "Cada zona tiene su comportamiento (pista, gap, evacuación); el detector de transiciones decide cuál se usa.",
    pitfall: "Confirmar con demasiadas lecturas: a velocidad alta el robot ya pasó la marca cuando se convence.",
    variation: ["Si pidieras 4 lecturas seguidas, ¿se confirmaría con estos datos?", "No: la racha más larga es de 3."],
  });
}

export const WORKED_LINE_BASE: Record<string, WorkedEntry> = {
  "2.1-001": parametricHoles(),
  "2.1-002": scaleAndTolerance(),
  "2.1-022": modularSwap(),
  "2.2-015": hBridgeModes(),
  "2.2-017": memoryBudget(),
  "2.2-018": piLevels(),
  "2.2-019": encoderSplit(),
  "2.2-028": decoupling(),
  "2.2-029": schematicPullUp(),
  "2.2-030": traceWidth(),
  "2.2-031": solderJoint(),
  "2.3-001": compileUploadLoop(),
  "2.3-002": pythonClean(),
  "2.3-003": assignmentBug(),
  "2.3-004": millisOverflow(),
  "2.3-008": correctionFunction(),
  "2.3-009": staticCounter(),
  "2.3-010": incrementalBuild(),
  "2.3-011": libraryBudget(),
  "2.3-012": motorClass(),
  "2.3-013": stateMachineTrace(),
  "2.3-016": checksum(),
  "2.3-017": commandTimeout(),
  "2.3-019": offByOne(),
  "2.3-020": gitBisect(),
  "2.3-021": unitTests(),
  "2.5-011": avoidanceGeometry(),
  "2.5-012": rampFilter(),
  "2.5-013": lastSeenSearch(),
  "2.5-016": zoneDebounce(),
};
