/**
 * Tipo de experiencia de cada concepto Kids (SCA-04).
 *
 * Antes todos los conceptos compilaban a las mismas dos pantallas («Descubre» y «Comprueba»).
 * Ahora cada concepto tiene un tipo de experiencia y lib/curriculum/kids-compose.ts compone
 * pantallas distintas para cada tipo: qué se hace primero, qué domina la pantalla y qué acción
 * cierra. `why` explica la elección para ese concepto en particular.
 *
 * Los tipos que necesitan contenido propio lo traen aquí:
 * - exploracion-componentes → `anatomy`: pieza dibujada con sus partes (features/kids/anatomy.tsx).
 * - diagnostico → `fault`: síntoma, causas posibles con explicación y arreglo.
 * - clasificacion → `sort` cuando el simulador no es un clasificador.
 * Los datos de componentes reales salen de sus hojas de datos (docs/SCIENTIFIC_REFERENCES.md);
 * las partes se nombran por función, sin inventar posiciones de pines.
 */

export const KIDS_EXPERIENCES = [
  "descubrimiento-visual",
  "construccion",
  "ensamblaje",
  "experimentacion",
  "exploracion-componentes",
  "programacion",
  "clasificacion",
  "mision",
  "diagnostico",
  "mecanismo",
] as const;
export type KidsExperience = (typeof KIDS_EXPERIENCES)[number];

export const ANATOMY_IDS = ["robot", "motor-dc", "led", "protoboard", "arduino-uno", "tb6612", "tcrt5000"] as const;
export type AnatomyId = (typeof ANATOMY_IDS)[number];

export interface KidsExperienceSpec {
  kind: KidsExperience;
  why: string;
  anatomy?: { component: AnatomyId; prompt: string; parts: { id: string; label: string; does: string }[] };
  fault?: { symptom: string; question: string; causes: [id: string, label: string, explain: string][]; cause: string; fix: string };
  sort?: { prompt: string; bins: [id: string, label: string][]; items: [label: string, bin: string][]; correct: string; incorrect: string };
}

const v = (why: string): KidsExperienceSpec => ({ kind: "descubrimiento-visual", why });
const exp = (why: string): KidsExperienceSpec => ({ kind: "experimentacion", why });
const build = (why: string): KidsExperienceSpec => ({ kind: "construccion", why });
const mech = (why: string): KidsExperienceSpec => ({ kind: "mecanismo", why });
const code = (why: string): KidsExperienceSpec => ({ kind: "programacion", why });
const mission = (why: string): KidsExperienceSpec => ({ kind: "mision", why });
const classify = (why: string, sort?: KidsExperienceSpec["sort"]): KidsExperienceSpec => ({ kind: "clasificacion", why, ...(sort ? { sort } : {}) });

export const KIDS_EXPERIENCE_OF: Readonly<Record<string, KidsExperienceSpec>> = {
  // 1.1 Fundamentos
  "1.1-001": classify("Distinguir un robot de una máquina se aprende separando ejemplos: el simulador es un clasificador."),
  "1.1-002": {
    kind: "exploracion-componentes",
    why: "Las partes de un robot se entienden tocándolas una por una en el robot del curso.",
    anatomy: {
      component: "robot",
      prompt: "Toca cada parte de tu robot para saber qué hace.",
      parts: [
        { id: "estructura", label: "Estructura (chasis)", does: "Sostiene todas las piezas y las mantiene en su lugar." },
        { id: "controlador", label: "Controlador (Arduino)", does: "Es el cerebro: lee los sensores y decide qué hacer." },
        { id: "sensores", label: "Sensores", does: "Son los sentidos: miden la línea, la luz o la distancia." },
        { id: "actuadores", label: "Actuadores (motores y ruedas)", does: "Mueven al robot cuando el controlador lo ordena." },
        { id: "alimentacion", label: "Alimentación (pilas)", does: "Dan la energía eléctrica que usan todas las demás partes." },
      ],
    },
  },
  "1.1-008": v("Reconocer robots en la vida diaria es observar escenas, no medir."),
  "1.1-004": classify("Sentir, pensar y actuar se aprende acomodando cada pieza en su papel: el simulador es un clasificador."),
  "1.1-005": exp("Que el motor convierte energía en movimiento se comprueba cambiando la carga y viendo la velocidad."),
  "1.1-006": code("El controlador se entiende dándole órdenes: el niño programa con bloques."),
  "1.1-007": v("El ciclo sentir-pensar-actuar se observa animado, paso a paso."),
  "1.1-003": exp("La autonomía se compara: con los ojos cerrados y con sensores, midiendo a dónde llega."),
  // 1.2 Mecánica
  "1.2-002": exp("El tamaño de la rueda se descubre midiendo cuánto avanza en una vuelta."),
  "1.2-003": mech("El acople rueda-eje es un mecanismo: se ve qué pasa cuando la rueda está suelta."),
  "1.2-007": mech("El giro del robot nace de cómo se mueven sus dos ruedas: se manipulan una por una."),
  "1.2-013": exp("Se prueba qué pasa con distintas velocidades de rueda y se mide la curva."),
  "1.2-004": {
    kind: "exploracion-componentes",
    why: "Para saber cómo un motor convierte electricidad en giro hay que ver sus partes por dentro.",
    anatomy: {
      component: "motor-dc",
      prompt: "Abre el motor: toca cada parte para ver qué hace.",
      parts: [
        { id: "iman", label: "Imanes", does: "Están fijos en la carcasa y crean un campo magnético." },
        { id: "bobina", label: "Bobina (rotor)", does: "Alambre enrollado: al pasar corriente se vuelve un imán y gira empujado por los imanes." },
        { id: "conmutador", label: "Conmutador", does: "Anillo partido que cambia el sentido de la corriente en la bobina para que siga girando." },
        { id: "escobillas", label: "Escobillas", does: "Rozan el conmutador y le llevan la corriente de la batería." },
        { id: "eje", label: "Eje", does: "Sale del motor y entrega el giro a los engranes y a la rueda." },
      ],
    },
  },
  "1.2-005": mech("Un par de engranes es un mecanismo que se ve girar: chico rápido, grande lento."),
  "1.2-006": mech("La caja de engranes del motor amarillo se entiende viendo cómo pasa el giro de engrane en engrane."),
  "1.2-011": exp("La palanca se descubre empujando a distintas distancias y comparando la fuerza."),
  "1.2-009": exp("La fuerza para arrancar se mide empujando con más o menos fuerza."),
  "1.2-008": exp("El agarre de la llanta se compara en una rampa con distintos materiales."),
  "1.2-010": exp("La rapidez se compara midiendo distancia y tiempo de dos robots."),
  "1.2-001": build("El chasis estable se construye acomodando el peso hasta que no se vuelque."),
  "1.2-012": build("Se construye la base colocando la batería en distintos lugares hasta encontrar el estable."),
  "1.2-014": exp("La altura del sensor se elige probando varias y leyendo cuánto distingue."),
  "1.2-015": { kind: "ensamblaje", why: "El orden de armado se aprende armando: cada pieza en su momento." },
  // 1.3 Electricidad
  "1.3-001": v("La electricidad no se ve: una animación de agua en tubos la vuelve visible."),
  "1.3-002": build("El primer circuito se construye uniendo pila, cables y LED."),
  "1.3-012": build("El interruptor se agrega al circuito construido para abrirlo y cerrarlo."),
  "1.3-006": classify("Conductores y aislantes se aprenden separando materiales: el simulador es un clasificador."),
  "1.3-003": exp("El voltaje se explora cambiando el empuje de la batería y viendo el flujo."),
  "1.3-004": exp("La corriente se mide contando cargas por segundo en distintos circuitos."),
  "1.3-005": exp("La resistencia se descubre frenando la corriente y viendo el brillo."),
  "1.3-010": build("Se construye un paquete de pilas en fila para sumar voltaje."),
  "1.3-015": {
    kind: "exploracion-componentes",
    why: "Lo especial de un LED está en sus partes: dos patas distintas y un chip que da luz.",
    anatomy: {
      component: "led",
      prompt: "Toca cada parte del LED.",
      parts: [
        { id: "anodo", label: "Ánodo (+), pata larga", does: "Se conecta hacia el + de la batería." },
        { id: "catodo", label: "Cátodo (−), pata corta", does: "Se conecta hacia el −. De ese lado el borde del LED es plano." },
        { id: "chip", label: "Chip", does: "Un cristal diminuto que brilla cuando la corriente lo cruza del + al −." },
        { id: "lente", label: "Cápsula de plástico", does: "Protege el chip y reparte la luz." },
      ],
    },
  },
  "1.3-016": mission("Elegir la resistencia correcta es una misión con una meta clara: que el LED brille sin quemarse."),
  "1.3-007": {
    kind: "diagnostico",
    why: "Este concepto empieza con una falla real: el circuito está completo y el LED no enciende.",
    fault: {
      symptom: "Todo está conectado, la pila es nueva y el LED no enciende.",
      question: "¿Qué crees que pasa?",
      causes: [
        ["reves", "El LED está al revés", "Sí: el LED solo deja pasar corriente del + al −. Al revés no enciende, pero tampoco se daña."],
        ["color", "Los cables son del color equivocado", "El color del cable no cambia la electricidad: solo nos ayuda a no confundirnos."],
        ["pila", "La pila da demasiada energía", "Si fuera demasiada, el LED brillaría mucho o se quemaría, no se quedaría apagado sin más."],
      ],
      cause: "reves",
      fix: "Voltea el LED: la pata larga va hacia el + de la pila.",
    },
  },
  "1.3-008": v("La tierra común se entiende viendo cómo todos los − regresan al mismo lugar."),
  "1.3-009": exp("Se comparan dos focos en fila y en ramas y se mide el brillo."),
  "1.3-011": {
    kind: "diagnostico",
    why: "El cortocircuito se reconoce por sus síntomas: calor y nada funciona. Se investiga sin riesgo en la simulación.",
    fault: {
      symptom: "Al conectar un cable nuevo, la pila se calienta y nada del robot funciona.",
      question: "¿Qué crees que pasó?",
      causes: [
        ["corto", "Un cable une el + y el − sin pasar por nada", "Sí: es un cortocircuito. Pasa muchísima corriente y todo se calienta."],
        ["led", "Un LED quedó al revés", "Un LED al revés solo se queda apagado; no calienta la pila."],
        ["programa", "El programa tiene un error", "Un error del programa no calienta la pila: el calor viene de demasiada corriente."],
      ],
      cause: "corto",
      fix: "Desconecta la pila de inmediato y busca el cable que une + y − directamente.",
    },
  },
  "1.3-025": {
    kind: "diagnostico",
    why: "El multímetro se aprende para resolver una falla: un cable que se ve bien y no conduce.",
    fault: {
      symptom: "El motor no gira y su cable se ve sano por fuera.",
      question: "¿Qué revisas primero con el multímetro?",
      causes: [
        ["roto", "Si el cable está roto por dentro (continuidad)", "Sí: en continuidad el multímetro pita si hay camino. Si no pita, el cable está roto por dentro."],
        ["color", "Si el cable es del color correcto", "El color no cambia si el cable conduce o no."],
        ["grueso", "Si el cable es lo bastante grueso", "Un cable delgado y sano sí conduce la corriente pequeña de tu robot."],
      ],
      cause: "roto",
      fix: "Pon el multímetro en continuidad, toca cada punta del cable: si no pita, cámbialo.",
    },
  },
  "1.3-013": {
    kind: "exploracion-componentes",
    why: "La protoboard tiene conexiones escondidas: hay que explorar qué agujeros están unidos.",
    anatomy: {
      component: "protoboard",
      prompt: "Toca cada zona de la protoboard.",
      parts: [
        { id: "rieles", label: "Rieles de los lados (+ y −)", does: "Cada línea larga está unida por dentro: llevan la energía a lo largo de la tabla." },
        { id: "filas", label: "Filas de cinco agujeros", does: "Los cinco agujeros de una fila están unidos: lo que pongas ahí queda conectado." },
        { id: "canal", label: "Canal del centro", does: "Separa las dos mitades: las filas de un lado no tocan las del otro." },
      ],
    },
  },
  "1.3-014": classify("Los colores de los cables se aprenden acomodando cada cable en su uso.", {
    prompt: "En los circuitos de la plataforma usamos esta regla de colores. ¿Para qué es cada cable?",
    bins: [
      ["pos", "Positivo (+)"],
      ["neg", "Negativo (−, GND)"],
      ["sig", "Señal"],
    ],
    items: [
      ["Cable rojo", "pos"],
      ["Cable negro", "neg"],
      ["Cable amarillo del sensor", "sig"],
      ["Cable verde del botón", "sig"],
    ],
    correct: "¡Bien! Con colores fijos encuentras rápido cada conexión.",
    incorrect: "Revisa la regla: rojo es +, negro es −, y los otros colores llevan señales.",
  }),
  "1.3-024": v("Los símbolos de un esquema se aprenden viéndolos junto a la pieza real."),
  "1.3-017": {
    kind: "exploracion-componentes",
    why: "Una placa Arduino se conoce zona por zona antes de conectarle algo.",
    anatomy: {
      component: "arduino-uno",
      prompt: "Toca cada zona de la placa Arduino UNO.",
      parts: [
        { id: "mcu", label: "Microcontrolador", does: "El chip grande: guarda tu programa y lo ejecuta." },
        { id: "usb", label: "Conector USB", does: "Por aquí subes el programa desde la computadora y la placa recibe energía." },
        { id: "jack", label: "Conector de alimentación", does: "Para darle energía con una batería cuando no está conectada a la computadora." },
        { id: "digitales", label: "Pines digitales (0 a 13)", does: "Leen o dan «sí» o «no». Los marcados con ~ pueden dar PWM." },
        { id: "analogicos", label: "Pines analógicos (A0 a A5)", does: "Leen valores entre 0 y 1023, por ejemplo de un sensor de luz." },
        { id: "energia", label: "Pines de energía (5V, 3.3V, GND)", does: "Dan energía a los sensores y unen todos los −." },
        { id: "reset", label: "Botón de reinicio", does: "Vuelve a empezar tu programa desde el principio." },
      ],
    },
  },
  "1.3-018": code("Elegir si un pin escucha o habla se hace programando pinMode."),
  "1.3-019": exp("El umbral digital se descubre subiendo el voltaje hasta que la placa dice «sí»."),
  "1.3-020": exp("La lectura analógica se explora cambiando la luz y viendo el número."),
  "1.3-021": exp("El PWM se descubre cambiando el ciclo y viendo la velocidad promedio."),
  "1.3-022": mech("El puente H es un mecanismo de interruptores: se ve por dónde pasa la corriente."),
  "1.3-023": {
    kind: "exploracion-componentes",
    why: "El driver tiene grupos de pines con funciones distintas: se exploran por función, como en su hoja de datos.",
    anatomy: {
      component: "tb6612",
      prompt: "Toca cada grupo de pines del driver TB6612FNG.",
      parts: [
        { id: "control", label: "Control del motor A (AIN1, AIN2, PWMA)", does: "AIN1 y AIN2 eligen el sentido; PWMA, la velocidad." },
        { id: "controlb", label: "Control del motor B (BIN1, BIN2, PWMB)", does: "Lo mismo para el segundo motor." },
        { id: "stby", label: "STBY", does: "Si está en bajo, el driver se apaga y los motores se detienen." },
        { id: "salidas", label: "Salidas (AO1, AO2, BO1, BO2)", does: "Aquí se conectan los cables de los motores." },
        { id: "alim", label: "Alimentación (VM, VCC, GND)", does: "VM da la energía de los motores; VCC, la de la lógica; GND une los −." },
      ],
    },
  },
  // 1.4 Sensores
  "1.4-001": v("Los colores de la luz se ven al separar la luz blanca."),
  "1.4-002": v("La luz infrarroja no se ve: se muestra en el espectro dónde queda."),
  "1.4-003": exp("Se mide cuánta luz regresa de superficies blancas y negras."),
  "1.4-004": exp("Se compara cuánta luz absorbe una superficie oscura."),
  "1.4-005": {
    kind: "exploracion-componentes",
    why: "El sensor de línea esconde un emisor y un receptor: se exploran por dentro.",
    anatomy: {
      component: "tcrt5000",
      prompt: "Toca cada parte del sensor TCRT5000.",
      parts: [
        { id: "emisor", label: "LED infrarrojo (emisor)", does: "Lanza luz infrarroja de 950 nm, que tus ojos no ven." },
        { id: "receptor", label: "Fototransistor (receptor)", does: "Recibe la luz que rebota en el piso: mucha luz en blanco, poca en negro." },
        { id: "separador", label: "Separador", does: "Evita que la luz pase directo del emisor al receptor sin tocar el piso." },
        { id: "pines", label: "Cuatro patas", does: "Dos son del emisor y dos del receptor." },
      ],
    },
  },
  "1.4-006": exp("Se mueve la luz y se ve cómo cambia el número que lee el sensor."),
  "1.4-007": mission("Calibrar el sensor es una misión: que diga «línea» solo sobre la cinta negra."),
  "1.4-010": exp("Se prueba el sensor a distintas alturas y se compara la lectura."),
  "1.4-008": exp("El umbral se descubre midiendo el piso y la línea y probando números."),
  "1.4-009": exp("La calibración automática se compara en pistas con distinta luz."),
  "1.4-011": v("La posición con varios sensores se ve en una fila de lecturas."),
  "1.4-012": exp("El eco se explora moviendo el obstáculo y midiendo el tiempo."),
  "1.4-013": mech("El interruptor de choque es un mecanismo: una palanca que cierra un contacto."),
  "1.4-014": exp("Se cambia la luz del día y se ve cuándo se enciende la lámpara."),
  // 1.5 Programación
  "1.5-001": code("Un algoritmo se aprende escribiendo uno para el robot."),
  "1.5-002": code("Que el orden importa se descubre cambiando el orden de los bloques."),
  "1.5-003": code("El pseudocódigo se aprende siguiendo y escribiendo pasos."),
  "1.5-004": code("El diagrama de flujo se aprende recorriendo un programa con decisiones."),
  "1.5-005": code("Una variable se entiende viéndola cambiar mientras corre el programa."),
  "1.5-006": classify("Los tipos de datos se aprenden separando ejemplos en enteros, decimales y sí/no.", {
    prompt: "¿Qué tipo de dato guarda cada cosa?",
    bins: [
      ["int", "Número entero"],
      ["float", "Número con decimales"],
      ["bool", "Sí o no"],
    ],
    items: [
      ["Vueltas de la rueda: 3", "int"],
      ["Distancia: 12.5 cm", "float"],
      ["¿Ve la línea?", "bool"],
      ["Número de sensores: 5", "int"],
      ["Temperatura: 21.7 °C", "float"],
      ["¿Botón apretado?", "bool"],
    ],
    correct: "¡Exacto! Elegir el tipo correcto evita perder decimales o gastar memoria.",
    incorrect: "Pista: si puede tener punto decimal es decimal; si solo es sí o no, es sí/no.",
  }),
  "1.5-007": exp("La distancia se calcula con las vueltas y se comprueba midiendo."),
  "1.5-008": code("Una condición se programa y se prueba con lecturas altas y bajas."),
  "1.5-009": code("Un «sí» o «no» se guarda y se usa en el programa."),
  "1.5-010": code("Cuándo girar se decide programando una condición con bloques."),
  "1.5-011": code("Preguntar dos cosas a la vez se programa con «y» y «o»."),
  "1.5-012": code("Repetir se programa con un ciclo en lugar de copiar bloques."),
  "1.5-013": code("Una función se crea para no repetir los mismos bloques."),
  "1.5-014": code("Una lista guarda los cinco sensores y se recorre con un ciclo."),
  "1.5-015": mission("La meta es que el robot gire como pide la misión dándole órdenes a cada rueda."),
  "1.5-016": code("El semáforo se programa con tiempos y se ve funcionar."),
  "1.5-017": v("Que los bloques encajan como piezas se observa al armarlos."),
  "1.5-018": code("Detrás del bloque «repetir» hay un ciclo: se ve correr paso a paso."),
  "1.5-019": {
    kind: "diagnostico",
    why: "Depurar es diagnosticar: un programa da un promedio equivocado y hay que encontrar por qué.",
    fault: {
      symptom: "Las lecturas son 10, 20 y 30. El promedio debería ser 20, pero el programa da otro número.",
      question: "¿Qué error es más probable?",
      causes: [
        ["indice", "El ciclo empieza en 1 y se salta la primera lectura", "Sí: las listas empiezan en 0. Con i = 1 se salta lecturas[0] y lee una que no existe."],
        ["sensor", "El sensor está descompuesto", "Las tres lecturas son correctas: el error está en cómo se suman."],
        ["nombre", "La variable tiene un nombre feo", "El nombre no cambia el resultado, solo qué tan fácil es leer el programa."],
      ],
      cause: "indice",
      fix: "Haz que el ciclo empiece en i = 0 y se detenga antes de 3.",
    },
  },
  // 1.6 Control
  "1.6-001": exp("La curva suave se prueba con distintas velocidades de rueda."),
  "1.6-002": v("El error lateral se ve como la distancia entre el robot y la línea."),
  "1.6-003": exp("Se prueba el lazo abierto y se mide cuánto se desvía."),
  "1.6-004": exp("Se compara el lazo cerrado con el abierto en la misma pista."),
  "1.6-005": mission("La misión es que el robot siga la línea con dos sensores eligiendo las reglas."),
  "1.6-006": exp("Se compara la pista con y sin el sensor del centro."),
  "1.6-007": mission("La misión es que el robot tome la curva sin salirse."),
  "1.6-008": mission("La misión es cruzar el hueco de la línea sin perderse."),
  "1.6-009": exp("Se prueba la velocidad en la curva y se mide cuándo se sale."),
  "1.6-010": exp("Se repiten vueltas y se compara el tiempo de cada una."),
  // 1.7 Ingeniería
  "1.7-001": mission("Antes de construir se define el problema: la misión es decir qué hay que resolver."),
  "1.7-002": mission("Planear es una misión: decidir qué debe hacer el robot antes de armarlo."),
  "1.7-003": build("La primera versión se construye rápido para probarla."),
  "1.7-004": mission("La misión es mejorar el robot cambiando una cosa a la vez y anotando."),
  "1.7-005": mission("La misión es terminar más rápido sin salirse de la pista."),
  "1.7-006": classify("Los riesgos del taller se aprenden separando acciones seguras de peligrosas.", {
    prompt: "¿Es seguro o necesitas a un adulto?",
    bins: [
      ["seguro", "Seguro"],
      ["adulto", "Peligroso: pide ayuda a un adulto"],
    ],
    items: [
      ["Desconectar la batería antes de cambiar cables", "seguro"],
      ["Tocar la punta del cautín", "adulto"],
      ["Unir el + y el − con un cable", "adulto"],
      ["Recogerte el pelo largo cerca de ruedas que giran", "seguro"],
      ["Seguir usando una batería hinchada", "adulto"],
      ["Usar lentes de protección al cortar", "seguro"],
    ],
    correct: "¡Bien! Conocer los riesgos te deja trabajar tranquilo en el taller.",
    incorrect: "Revisa otra vez: el calor, los cortos y las baterías dañadas siempre necesitan a un adulto.",
  }),
  "1.7-007": mission("La misión es registrar lo que cambiaste para recordarlo después."),
};
