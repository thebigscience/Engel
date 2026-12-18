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
  /**
   * Títulos propios de las pantallas de este concepto, por clave de pantalla (lib/curriculum/
   * kids-compose.ts: mira, descubre, aplica, predice, prueba, concluye, reto, construye, explica,
   * pieza, arma, comprueba, funciona, tarea, programa, codigo, mejora, observa, clasifica,
   * porque, meta, planea, resuelve, revisa, falla, investiga, arregla, mueve, partes). Si falta,
   * se usa el título general del tipo de pantalla.
   */
  titles?: Partial<Record<string, string>>;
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
  "1.1-001": { ...classify("Distinguir un robot de una máquina se aprende separando ejemplos: el simulador es un clasificador."), titles: { clasifica: "¿Es un robot?", aplica: "Robots en tu casa" } },
  "1.1-002": {
    kind: "exploracion-componentes",
    why: "Las partes de un robot se entienden tocándolas una por una en el robot del curso.",
    titles: { aplica: "¿Qué parte hace qué?" },
    anatomy: {
      component: "robot",
      prompt: "Toca cada parte de tu robot para saber qué hace.",
      parts: [
        { id: "estructura", label: "Chasis", does: "Sostiene todas las piezas y las mantiene en su lugar." },
        { id: "controlador", label: "Controlador (Arduino)", does: "Es el cerebro: lee los sensores y decide qué hacer." },
        { id: "sensores", label: "Sensores", does: "Son los sentidos: miden la línea, la luz o la distancia." },
        { id: "actuadores", label: "Motores y ruedas", does: "Los motores giran cuando el controlador lo ordena; las ruedas llevan ese giro al piso." },
        { id: "alimentacion", label: "Batería", does: "Da la energía eléctrica que usan todas las demás partes." },
      ],
    },
  },
  "1.1-008": { ...v("Reconocer robots en la vida diaria es observar escenas, no medir."), titles: { descubre: "¿Dónde trabaja cada robot?", aplica: "Inventa un robot" } },
  "1.1-004": { ...classify("Sentir, pensar y actuar se aprende acomodando cada pieza en su papel: el simulador es un clasificador."), titles: { clasifica: "¿Siente, piensa o actúa?", aplica: "Busca los sensores de tu robot" } },
  "1.1-005": { ...exp("Que el motor convierte energía en movimiento se comprueba cambiando la carga y viendo la velocidad."), titles: { prueba: "Prueba un motor", aplica: "Haz que el motor gire rápido" } },
  "1.1-006": { ...code("El controlador se entiende dándole órdenes: el niño programa con bloques."), titles: { programa: "Dale órdenes al robot", codigo: "Cómo decide el controlador" } },
  "1.1-007": { ...v("El ciclo sentir-pensar-actuar se observa animado, paso a paso."), titles: { mira: "Sentir, pensar y actuar", descubre: "Arma el ciclo de tu robot", aplica: "Juega a ser robot" } },
  "1.1-003": { ...exp("La autonomía se compara: con los ojos cerrados y con sensores, midiendo a dónde llega."), titles: { predice: "¿Llega derecho?", prueba: "¿Con sensor o sin sensor?", concluye: "¿Qué es un robot autónomo?", aplica: "Reto: que no se desvíe" } },
  // 1.2 Mecánica
  "1.2-002": { ...exp("El tamaño de la rueda se descubre midiendo cuánto avanza en una vuelta."), titles: { predice: "Ruedas grandes y chicas", prueba: "Prueba ruedas grandes y chicas", aplica: "Elige la rueda justa" } },
  "1.2-003": { ...mech("El acople rueda-eje es un mecanismo: se ve qué pasa cuando la rueda está suelta."), titles: { mira: "¿Qué es un eje?", mueve: "Rueda floja o apretada" } },
  "1.2-007": { ...mech("El giro del robot nace de cómo se mueven sus dos ruedas: se manipulan una por una."), titles: { mira: "La rueda loca", mueve: "Gira con la rueda loca" } },
  "1.2-013": { ...exp("Se prueba qué pasa con distintas velocidades de rueda y se mide la curva."), titles: { predice: "Curvas con dos ruedas", prueba: "Prueba distintas rapideces", aplica: "Haz una curva" } },
  "1.2-004": {
    kind: "exploracion-componentes",
    why: "Para saber cómo un motor convierte electricidad en giro hay que ver sus partes por dentro.",
    titles: { funciona: "¿Cómo gira el motor?", aplica: "¿Qué hay dentro del motor?" },
    anatomy: {
      component: "motor-dc",
      prompt: "Abre el motor: toca cada parte para ver qué hace.",
      parts: [
        { id: "iman", label: "Imanes", does: "Están pegados por dentro de la carcasa y empujan a la bobina." },
        { id: "bobina", label: "Bobina (rotor)", does: "Alambre enrollado: al pasar corriente se vuelve un imán, los imanes la empujan y gira." },
        { id: "conmutador", label: "Conmutador", does: "Cambia de lado la corriente en la bobina para que el motor no se detenga." },
        { id: "escobillas", label: "Escobillas", does: "Tocan el conmutador y le pasan la corriente de la batería." },
        { id: "eje", label: "Eje", does: "Sale del motor y entrega el giro a los engranes y a la rueda." },
      ],
    },
  },
  "1.2-005": { ...mech("Un par de engranes es un mecanismo que se ve girar: chico rápido, grande lento."), titles: { mueve: "Gira los engranes", partes: "Chico mueve a grande", aplica: "Sube la rampa" } },
  "1.2-006": { ...mech("La caja de engranes del motor amarillo se entiende viendo cómo pasa el giro de engrane en engrane."), titles: { mueve: "Elige la caja", partes: "Rapidez a cambio de fuerza", aplica: "La caja de tu robot" } },
  "1.2-011": { ...exp("La palanca se descubre empujando a distintas distancias y comparando la fuerza."), titles: { prueba: "Prueba la palanca", concluye: "¿Qué es el torque?", aplica: "Haz girar la carga" } },
  "1.2-009": { ...exp("La fuerza para arrancar se mide empujando con más o menos fuerza."), titles: { predice: "¿Qué lo hace moverse?", prueba: "Empuja al robot", concluye: "¿Qué hace una fuerza?", aplica: "Reto: 3 metros en 2 segundos" } },
  "1.2-008": { ...exp("El agarre de la llanta se compara en una rampa con distintos materiales."), titles: { predice: "¿Por qué patina?", prueba: "¿Sube o patina?", concluye: "¿Qué es la fricción?", aplica: "Reto: sube la rampa empinada" } },
  "1.2-010": { ...exp("La rapidez se compara midiendo distancia y tiempo de dos robots."), titles: { predice: "¿Quién es más rápido?", prueba: "Cronometra al robot", concluye: "¿Qué es la velocidad?", aplica: "Reto: cruza la pista a tiempo" } },
  "1.2-001": { ...build("El chasis estable se construye acomodando el peso hasta que no se vuelque."), titles: { reto: "¿Qué sostiene al robot?", construye: "¿Cuándo se voltea?" } },
  "1.2-012": { ...build("Se construye la base colocando la batería en distintos lugares hasta encontrar el estable."), titles: { construye: "Sube y baja el peso" } },
  "1.2-014": { ...exp("La altura del sensor se elige probando varias y leyendo cuánto distingue."), titles: { prueba: "¿A qué altura va el sensor?", aplica: "Ajusta tu sensor" } },
  "1.2-015": { kind: "ensamblaje", why: "El orden de armado se aprende armando: cada pieza en su momento.", titles: { pieza: "¿En qué orden se arma?", comprueba: "Arma en orden" } },
  // 1.3 Electricidad
  "1.3-001": { ...v("La electricidad no se ve: una animación de agua en tubos la vuelve visible."), titles: { mira: "¿Qué es la electricidad?", descubre: "Más empuje, más corriente", aplica: "Ajusta el empuje" } },
  "1.3-002": { ...build("El primer circuito se construye uniendo pila, cables y LED."), titles: { reto: "Enciende un LED", construye: "Cierra el camino" } },
  "1.3-012": { ...build("El interruptor se agrega al circuito construido para abrirlo y cerrarlo."), titles: { reto: "El interruptor", construye: "Apaga con el interruptor" } },
  "1.3-006": { ...classify("Conductores y aislantes se aprenden separando materiales: el simulador es un clasificador."), titles: { clasifica: "¿Conduce o no?", porque: "¿Por qué va en ese grupo?" } },
  "1.3-003": { ...exp("El voltaje se explora cambiando el empuje de la batería y viendo el flujo."), titles: { predice: "¿Qué tan fuerte empuja una pila?", prueba: "El tanque de agua", concluye: "¿Qué es el voltaje?", aplica: "Reto: 20 mA de corriente" } },
  "1.3-004": { ...exp("La corriente se mide contando cargas por segundo en distintos circuitos."), titles: { predice: "¿Se gasta la corriente?", prueba: "Focos en fila y lado a lado", concluye: "¿Qué es la corriente?", aplica: "Reto: tres focos brillantes" } },
  "1.3-005": { ...exp("La resistencia se descubre frenando la corriente y viendo el brillo."), titles: { predice: "¿Cómo se frena la corriente?", prueba: "El tubo angosto", concluye: "¿Qué es la resistencia?", aplica: "Reto: protege la pieza" } },
  "1.3-010": { ...build("Se construye un paquete de pilas en fila para sumar voltaje."), titles: { reto: "¿Cómo sumas voltaje?", construye: "Arma un paquete de pilas", explica: "¿Por qué se suman?", aplica: "Reto: las pilas de tu robot" } },
  "1.3-015": {
    kind: "exploracion-componentes",
    why: "Lo especial de un LED está en sus partes: dos patas distintas y un chip que da luz.",
    titles: { funciona: "¿Por qué se quema un LED?", aplica: "Elige la resistencia" },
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
  "1.3-016": { ...mission("Elegir la resistencia correcta es una misión con una meta clara: que el LED brille sin quemarse."), titles: { planea: "Piensa antes de probar", resuelve: "Busca la corriente justa", revisa: "¿Cuál frena más?" } },
  "1.3-007": {
    kind: "diagnostico",
    why: "Este concepto empieza con una falla real: el circuito está completo y el LED no enciende.",
    titles: { comprueba: "¿Cuál pata va al +?" },
    fault: {
      symptom: "Todo está conectado, la pila es nueva y el LED no enciende.",
      question: "¿Qué crees que pasa?",
      causes: [
        ["reves", "El LED está al revés", "Sí: el LED solo deja pasar corriente del + al −. Al revés no enciende, pero tampoco se daña."],
        ["color", "Los cables son del color equivocado", "El color del cable no cambia la electricidad: solo nos ayuda a no confundirnos."],
        ["programa", "Al LED le falta un programa", "Un LED no necesita programa: con un camino del + al − en el sentido correcto, enciende."],
      ],
      cause: "reves",
      fix: "Voltea el LED: la pata larga va hacia el + de la pila.",
    },
  },
  "1.3-008": { ...v("La tierra común se entiende viendo cómo todos los − regresan al mismo lugar."), titles: { descubre: "Encuentra GND", aplica: "GND en tu robot" } },
  "1.3-009": { ...exp("Se comparan dos focos en fila y en ramas y se mide el brillo."), titles: { prueba: "Focos en serie y en paralelo", aplica: "Que cada foco brille" } },
  "1.3-011": {
    kind: "diagnostico",
    why: "El cortocircuito se reconoce por sus síntomas: calor y nada funciona. Se investiga sin riesgo en la simulación.",
    titles: { arregla: "Explora el corto" },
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
      symptom: "El motor no gira y su cable se ve sano por fuera. Para revisarlo tienes un multímetro: un aparato que mide la electricidad.",
      question: "¿Qué revisas primero?",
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
        { id: "rieles", label: "Rieles de los lados (+ y −)", does: "Cada riel largo está unido por dentro: lleva la energía a lo largo de la tabla." },
        { id: "filas", label: "Columnas de cinco agujeros", does: "Los cinco agujeros de una columna están unidos: lo que pongas ahí queda conectado." },
        { id: "canal", label: "Canal del centro", does: "Separa las dos mitades: las columnas de arriba no tocan las de abajo." },
      ],
    },
    titles: { funciona: "¿Qué agujeros están unidos?", aplica: "¿Dónde va cada pata?" },
  },
  "1.3-014": {
    ...classify("Los colores de los cables se aprenden acomodando cada cable en su uso.", {
    prompt: "En los circuitos de la plataforma usamos esta regla de colores. ¿Para qué es cada cable?",
    bins: [
      ["pos", "Positivo (+)"],
      ["neg", "Negativo (−, GND)"],
      ["sig", "Señal (mensaje de un sensor o botón)"],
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
    titles: { observa: "Cables de colores", clasifica: "Ordena por colores", porque: "¿Para qué sirven los colores?" },
  },
  "1.3-024": { ...v("Los símbolos de un esquema se aprenden viéndolos junto a la pieza real."), titles: { descubre: "Lee un diagrama", aplica: "Encuentra el regreso al negativo" } },
  "1.3-017": {
    kind: "exploracion-componentes",
    why: "Una placa Arduino se conoce zona por zona antes de conectarle algo.",
    titles: { aplica: "¿Por dónde entra el programa?" },
    anatomy: {
      component: "arduino-uno",
      prompt: "Toca cada zona de la placa Arduino UNO.",
      parts: [
        { id: "mcu", label: "Microcontrolador (ATmega328P)", does: "El chip grande: guarda tu programa y lo ejecuta." },
        { id: "usb", label: "Conector USB", does: "Por aquí subes el programa desde la computadora y la placa recibe energía." },
        { id: "jack", label: "Conector de alimentación (jack)", does: "Para darle energía con una batería cuando no está conectada a la computadora." },
        { id: "digitales", label: "Pines digitales (0 a 13)", does: "Leen o dan «sí» o «no». Los que tienen ~ también pueden prender y apagar muy rápido (eso se llama PWM)." },
        { id: "analogicos", label: "Pines analógicos (A0 a A5)", does: "Leen valores entre 0 y 1023, por ejemplo de un sensor de luz." },
        { id: "energia", label: "Pines de energía (5V, 3.3V, GND)", does: "Dan energía a los sensores y unen todos los −." },
        { id: "reset", label: "Botón de reinicio", does: "Vuelve a empezar tu programa desde el principio." },
      ],
    },
  },
  "1.3-018": { ...code("Elegir si un pin escucha o habla se hace programando pinMode."), titles: { tarea: "Pines que escuchan y pines que hablan", programa: "Encuentra los pines digitales" } },
  "1.3-019": { ...exp("El umbral digital se descubre subiendo el voltaje hasta que la placa dice «sí»."), titles: { aplica: "Haz que lea HIGH" } },
  "1.3-020": { ...exp("La lectura analógica se explora cambiando la luz y viendo el número."), titles: { aplica: "Haz que lea más de 800" } },
  "1.3-021": { ...exp("El PWM se descubre cambiando el ciclo y viendo la velocidad promedio."), titles: { prueba: "Prende y apaga muy rápido", concluye: "¿Qué es el PWM?", aplica: "Media velocidad" } },
  "1.3-022": { ...mech("El puente H es un mecanismo de interruptores: se ve por dónde pasa la corriente."), titles: { mueve: "Haz girar el motor", partes: "¿Por qué gira al revés?", aplica: "Ahora en reversa" } },
  "1.3-023": {
    kind: "exploracion-componentes",
    why: "El driver tiene grupos de pines con funciones distintas: se exploran por función, como en su hoja de datos.",
    titles: { funciona: "Dos puentes H en un chip", aplica: "¿Por qué no se mueve?" },
    anatomy: {
      component: "tb6612",
      prompt: "Toca cada grupo de pines del driver TB6612FNG.",
      parts: [
        { id: "control", label: "Control del motor A (AIN1, AIN2, PWMA)", does: "AIN1 y AIN2 eligen hacia dónde gira; PWMA, qué tan rápido." },
        { id: "controlb", label: "Control del motor B (BIN1, BIN2, PWMB)", does: "Lo mismo para el segundo motor." },
        { id: "stby", label: "STBY", does: "Es como el interruptor general del driver: si no recibe HIGH (encendido), los motores no se mueven." },
        { id: "salidas", label: "Salidas (AO1, AO2, BO1, BO2)", does: "Aquí se conectan los cables de los motores." },
        { id: "alim", label: "Energía (VM, VCC, GND)", does: "VM lleva la energía de la batería a los motores; VCC, la energía pequeña que usa el chip; GND une todos los −." },
      ],
    },
  },
  // 1.4 Sensores
  "1.4-001": { ...v("Los colores de la luz se ven al separar la luz blanca."), titles: { mira: "Los colores de la luz", descubre: "¿De qué color es esta luz?", aplica: "Reto: encuentra luz que sí se ve" } },
  "1.4-002": { ...v("La luz infrarroja no se ve: se muestra en el espectro dónde queda."), titles: { mira: "Luz que no ves", descubre: "La luz del sensor de línea", aplica: "Reto: encuentra luz invisible" } },
  "1.4-003": { ...exp("Se mide cuánta luz regresa de superficies blancas y negras."), titles: { predice: "¿Qué color devuelve más luz?", prueba: "¿Cuánta luz regresa?", concluye: "¿Qué es reflejar?", aplica: "Reto: que regrese mucha luz" } },
  "1.4-004": { ...exp("Se compara cuánta luz absorbe una superficie oscura."), titles: { predice: "¿A dónde se va la luz?", prueba: "Blanco, gris y negro", concluye: "¿Qué es absorber?", aplica: "Reto: que regrese poca luz" } },
  "1.4-005": {
    kind: "exploracion-componentes",
    why: "El sensor de línea esconde un emisor y un receptor: se exploran por dentro.",
    anatomy: {
      component: "tcrt5000",
      prompt: "Toca cada parte del sensor TCRT5000.",
      parts: [
        { id: "emisor", label: "LED infrarrojo (emisor)", does: "Lanza luz infrarroja hacia el piso. Tus ojos no pueden verla." },
        { id: "receptor", label: "Fototransistor (receptor)", does: "Recibe la luz que rebota en el piso: mucha luz en blanco, poca en negro." },
        { id: "separador", label: "Separador", does: "Evita que la luz pase directo del emisor al receptor sin tocar el piso." },
        { id: "pines", label: "Cuatro patas", does: "Dos son del emisor y dos del receptor." },
      ],
    },
    titles: { funciona: "¿Quién envía la luz?", aplica: "¿Quién recibe el reflejo?" },
  },
  "1.4-006": { ...exp("Se mueve la luz y se ve cómo cambia el número que lee el sensor."), titles: { prueba: "Más luz, otro número", aplica: "Haz que lea menos de 200" } },
  "1.4-007": { ...mission("Calibrar el sensor es una misión: que diga «línea» solo sobre la cinta negra."), titles: { planea: "Mucha luz, poca luz", resuelve: "Enséñale qué es línea", revisa: "¿Cómo sabe si está en la línea?" } },
  "1.4-010": { ...exp("Se prueba el sensor a distintas alturas y se compara la lectura."), titles: { prueba: "Sube y baja el sensor", aplica: "Encuentra la altura justa" } },
  "1.4-008": { ...exp("El umbral se descubre midiendo el piso y la línea y probando números."), titles: { prueba: "Mueve el número que separa", concluye: "¿Qué es el umbral?", aplica: "Arregla el umbral" } },
  "1.4-009": { ...exp("La calibración automática se compara en pistas con distinta luz."), titles: { prueba: "Calibra en otra pista", concluye: "¿Qué es calibrar?", aplica: "Que todos los sensores vean" } },
  "1.4-011": { ...v("La posición con varios sensores se ve en una fila de lecturas."), titles: { mira: "Sensores en fila", descubre: "Más sensores, más visión", aplica: "Encuentra la línea lejana" } },
  "1.4-012": { ...exp("El eco se explora moviendo el obstáculo y midiendo el tiempo."), titles: { aplica: "Pon la pared a 1 metro" } },
  "1.4-013": { ...mech("El interruptor de choque es un mecanismo: una palanca que cierra un contacto."), titles: { mueve: "Presiona el parachoques", partes: "Lee el parachoques" } },
  "1.4-014": { ...exp("Se cambia la luz del día y se ve cuándo se enciende la lámpara."), titles: { aplica: "Dale luz al sensor" } },
  // 1.5 Programación
  "1.5-001": { ...code("Un algoritmo se aprende escribiendo uno para el robot."), titles: { tarea: "¿Qué es un algoritmo?", programa: "Llega a la bandera", codigo: "Tu camino escrito en código", mejora: "Si algo sale mal" } },
  "1.5-002": { ...code("Que el orden importa se descubre cambiando el orden de los bloques."), titles: { tarea: "¿Importa el orden?", programa: "Sube la escalera", codigo: "Una orden tras otra", mejora: "Reto: termina en x = 4" } },
  "1.5-003": { ...code("El pseudocódigo se aprende siguiendo y escribiendo pasos."), titles: { tarea: "¿Qué es el pseudocódigo?", programa: "Del código a palabras", codigo: "Ordena los pasos", mejora: "Escribe en palabras" } },
  "1.5-004": { ...code("El diagrama de flujo se aprende recorriendo un programa con decisiones."), titles: { tarea: "¿Qué es un diagrama de flujo?", programa: "Encuentra la decisión", codigo: "Sigue las flechas", mejora: "Reto: ¿y si no ve la línea?" } },
  "1.5-005": { ...code("Una variable se entiende viéndola cambiar mientras corre el programa."), titles: { programa: "Mira cómo cambia la caja", mejora: "Haz que llegue a 200" } },
  // Una sola clasificación: el clasificador del simulador (content/activities/kids.ts) ya separa estos ejemplos.
  "1.5-006": { ...classify("Los tipos de datos se aprenden separando ejemplos en enteros, decimales y sí/no."), titles: { clasifica: "¿Qué tipo de dato es?", aplica: "Datos en tu robot" } },
  "1.5-007": { ...exp("La distancia se calcula con las vueltas y se comprueba midiendo."), titles: { prueba: "Vueltas y distancia", concluye: "¿Cuánto avanzó?", aplica: "Avanza casi un metro" } },
  "1.5-008": { ...code("Una condición se programa y se prueba con lecturas altas y bajas."), titles: { programa: "Prueba la comparación", codigo: "¿Verdadero o falso?", mejora: "Enciende el LED" } },
  "1.5-009": { ...code("Un «sí» o «no» se guarda y se usa en el programa."), titles: { programa: "Los sí y no del robot", codigo: "Dos sensores, una decisión", mejora: "Haz que gire a la derecha" } },
  "1.5-010": { ...code("Cuándo girar se decide programando una condición con bloques."), titles: { tarea: "¿Qué es un condicional?", programa: "Encuentra la salida", mejora: "Mueve el umbral" } },
  "1.5-011": { ...code("Preguntar dos cosas a la vez se programa con «y» y «o»."), titles: { tarea: "Y, O y NO", programa: "Prueba Y y O", mejora: "Detecta un cruce" } },
  "1.5-012": { ...code("Repetir se programa con un ciclo en lugar de copiar bloques."), titles: { tarea: "Repetir sin copiar", programa: "Sube la escalera", mejora: "Parpadea 5 veces" } },
  "1.5-013": { ...code("Una función se crea para no repetir los mismos bloques."), titles: { tarea: "Bloques con nombre", programa: "Entra y sal de una función", mejora: "Ajusta las ruedas" } },
  "1.5-014": { ...code("Una lista guarda los cinco sensores y se recorre con un ciclo."), titles: { programa: "¿Qué sensor ve la línea?" } },
  "1.5-015": { ...mission("La meta es que el robot gire como pide la misión dándole órdenes a cada rueda."), titles: { resuelve: "Gira en tu lugar" } },
  "1.5-016": { ...code("El semáforo se programa con tiempos y se ve funcionar."), titles: { programa: "Arma un semáforo", codigo: "Cuánto dura cada acción" } },
  "1.5-017": { ...v("Que los bloques encajan como piezas se observa al armarlos."), titles: { mira: "¿Por qué usar bloques?", descubre: "Enciende las estrellas", aplica: "Tus bloques en tu robot" } },
  "1.5-018": { ...code("Detrás del bloque «repetir» hay un ciclo: se ve correr paso a paso."), titles: { tarea: "¿Qué hay detrás de los bloques?", programa: "Mira el código paso a paso", codigo: "Tu primer programa: Blink", mejora: "Reto: exactamente 5 avances" } },
  "1.5-019": {
    kind: "diagnostico",
    why: "Depurar es diagnosticar: un programa da un promedio equivocado y hay que encontrar por qué.",
    titles: { falla: "El promedio sale mal", investiga: "¿Dónde está el error?", arregla: "Arregla el ciclo", comprueba: "¿Quedó bien?" },
    fault: {
      symptom: "El sensor leyó 500, 520, 480 y 510. El promedio debería ser 502, pero el programa da 7877. Pista: en código, las listas se cuentan desde 0. La primera lectura es lecturas[0] y la cuarta es lecturas[3].",
      question: "¿Qué error es más probable?",
      causes: [
        ["indice", "El ciclo empieza en 1 y se salta la primera lectura", "Sí: las listas empiezan en 0. Con i = 1 se salta lecturas[0] y lee una que no existe."],
        ["sensor", "El sensor está descompuesto", "Las cuatro lecturas son correctas: el error está en cómo se suman."],
        ["nombre", "La variable tiene un nombre feo", "El nombre no cambia el resultado, solo qué tan fácil es leer el programa."],
      ],
      cause: "indice",
      fix: "Haz que i empiece en 0 y llegue hasta 3 (i < 4). Así suma las cuatro lecturas y ninguna más.",
    },
  },
  // 1.6 Control
  "1.6-001": { ...exp("La curva suave se prueba con distintas velocidades de rueda."), titles: { predice: "Curvas suaves y cerradas", prueba: "Cambia cada rueda", aplica: "Dibuja una curva" } },
  "1.6-002": { ...v("El error lateral se ve como la distancia entre el robot y la línea."), titles: { mira: "Medir y corregir", descubre: "Corrige el camino", aplica: "Regresa a la línea" } },
  "1.6-003": { ...exp("Se prueba el lazo abierto y se mide cuánto se desvía."), titles: { predice: "Lazo abierto: sin mirar", prueba: "Prueba sin sensores", aplica: "Sin mirar el camino" } },
  "1.6-004": { ...exp("Se compara el lazo cerrado con el abierto en la misma pista."), titles: { predice: "Lazo cerrado: mirando", prueba: "Sin sensor y con sensor", aplica: "Mirando el camino" } },
  "1.6-005": { ...mission("La misión es que el robot siga la línea con dos sensores eligiendo las reglas."), titles: { resuelve: "Reglas para dos sensores" } },
  "1.6-006": { ...exp("Se compara la pista con y sin el sensor del centro."), titles: { aplica: "Curvas cerradas con tres sensores" } },
  "1.6-007": { ...mission("La misión es que el robot tome la curva sin salirse."), titles: { resuelve: "La pista en S" } },
  "1.6-008": { ...mission("La misión es cruzar el hueco de la línea sin perderse."), titles: { resuelve: "Cruza el hueco" } },
  "1.6-009": { ...exp("Se prueba la velocidad en la curva y se mide cuándo se sale."), titles: { prueba: "Frena en las curvas", concluye: "¿Dónde ir más lento?", aplica: "Termina la vuelta a 100" } },
  "1.6-010": { ...exp("Se repiten vueltas y se compara el tiempo de cada una."), titles: { prueba: "Repite y compara", concluye: "¿Por qué repetir?", aplica: "Cinco vueltas completas" } },
  // 1.7 Ingeniería
  "1.7-001": { ...mission("Antes de construir se define el problema: la misión es decir qué hay que resolver."), titles: { meta: "¿Cuál es el problema?", planea: "Primero, el problema", resuelve: "¿Problema o solución?", revisa: "Revisa lo que hiciste" } },
  "1.7-002": { ...mission("Planear es una misión: decidir qué debe hacer el robot antes de armarlo."), titles: { meta: "Planea tu robot", planea: "Lo que debe hacer y lo que sería bonito", resuelve: "¿Requisito o deseo?", revisa: "Revisa lo que hiciste" } },
  "1.7-003": { ...build("La primera versión se construye rápido para probarla."), titles: { reto: "Un primer intento rápido", construye: "Arma tu primer prototipo", explica: "¿Para qué sirve un prototipo?", aplica: "Prototipos en tu robot" } },
  "1.7-004": { ...mission("La misión es mejorar el robot cambiando una cosa a la vez y anotando."), titles: { meta: "Si no funciona, ¿y ahora?", planea: "Cambia una cosa a la vez", resuelve: "Encuentra las reglas que funcionan", revisa: "¿Qué aprendiste al probar?" } },
  "1.7-005": { ...mission("La misión es terminar más rápido sin salirse de la pista."), titles: { planea: "Mide antes de cambiar", resuelve: "La vuelta en 5 segundos", revisa: "¿Mejoró de verdad?" } },
  // Una sola clasificación: el clasificador del simulador (content/activities/kids.ts) ya separa estos ejemplos.
  "1.7-006": { ...classify("Los riesgos del taller se aprenden separando acciones seguras de peligrosas."), titles: { clasifica: "¿Seguro o peligroso?", aplica: "Reglas de tu mesa" } },
  "1.7-007": { ...mission("La misión es registrar lo que cambiaste para recordarlo después."), titles: { planea: "Tu bitácora", revisa: "Escribe una buena nota" } },
};
