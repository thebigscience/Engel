/**
 * Fichas de los laboratorios con página propia: fórmula, origen, variables y límites.
 * Los ids coinciden con content/labs.ts y con features/labs/registry.tsx.
 */
export interface LabPage {
  id: string;
  title: string;
  lead: string;
  formula: string;
  origin: string;
  variables: { symbol: string; meaning: string; unit: string }[];
  limits: string[];
  source: string;
}

export const LAB_PAGES: LabPage[] = [
  {
    id: "ohm-divisor",
    title: "Divisor de voltaje",
    lead: "Dos resistores en serie reparten el voltaje de la fuente. Conecta una carga y observa por qué un divisor no sirve para alimentar motores.",
    formula: "Vout = Vin · R2 / (R1 + R2);  con carga, R2 se sustituye por R2 ∥ RL = R2·RL / (R2 + RL)",
    origin: "Ley de Ohm (V = I·R) aplicada a una sola corriente que recorre R1 y R2 en serie (ley de corrientes de Kirchhoff).",
    variables: [
      { symbol: "Vin", meaning: "Voltaje de la fuente", unit: "V" },
      { symbol: "R1, R2", meaning: "Resistencias superior e inferior", unit: "Ω" },
      { symbol: "RL", meaning: "Resistencia de la carga conectada a la salida", unit: "Ω" },
      { symbol: "Vout", meaning: "Voltaje en el punto medio", unit: "V" },
    ],
    limits: ["Fuente y resistores ideales; cables sin resistencia.", "Sin tolerancia de fabricación (un resistor real varía ±1 % o ±5 %).", "Aviso de potencia para resistores de 1/4 W."],
    source: "simulators/divider.ts",
  },
  {
    id: "pwm",
    title: "PWM: modulación por ancho de pulso",
    lead: "Un pin digital solo da 0 o el nivel alto. Encendiéndolo y apagándolo muy rápido se controla el promedio que recibe un motor o un LED.",
    formula: "V̄ = D · Valto;  Vrms = √D · Valto;  D = valor / 255 en analogWrite de 8 bits",
    origin: "Promedio de una señal rectangular en un periodo: el área bajo la curva (Valto · tiempo en alto) dividida entre el periodo.",
    variables: [
      { symbol: "D", meaning: "Ciclo de trabajo: fracción del periodo en alto", unit: "0–1" },
      { symbol: "f", meaning: "Frecuencia de la señal", unit: "Hz" },
      { symbol: "Valto", meaning: "Voltaje del nivel alto de la placa", unit: "V" },
    ],
    limits: ["Señal ideal: flancos instantáneos, sin caída en el driver.", "El motor no ve el promedio directamente: su inductancia y su inercia filtran la señal.", "La frecuencia PWM por defecto depende de la placa y del pin; consúltala en la documentación oficial."],
    source: "simulators/pwm.ts",
  },
  {
    id: "ultrasonido",
    title: "Sensor ultrasónico (tiempo de vuelo)",
    lead: "El sensor emite un pulso de sonido y mide cuánto tarda el eco. Con la velocidad del sonido se obtiene la distancia.",
    formula: "d = c · t / 2;  c ≈ 331.3 + 0.606 · T  [m/s, T en °C]",
    origin: "Distancia = velocidad · tiempo; el pulso recorre la distancia dos veces (ida y vuelta). La velocidad del sonido en aire seco crece casi linealmente con la temperatura.",
    variables: [
      { symbol: "t", meaning: "Duración del pulso de eco", unit: "µs" },
      { symbol: "c", meaning: "Velocidad del sonido", unit: "m/s" },
      { symbol: "T", meaning: "Temperatura del aire", unit: "°C" },
      { symbol: "d", meaning: "Distancia al objeto", unit: "cm" },
    ],
    limits: ["Rango 2–400 cm, el declarado para módulos HC-SR04.", "No modela el cono de emisión, superficies blandas o inclinadas ni ecos múltiples.", "Ruido gaussiano en el tiempo de eco, con semilla."],
    source: "simulators/ultrasonic.ts",
  },
  {
    id: "engranajes",
    title: "Engranajes y transmisión",
    lead: "Cambiar el tamaño de los engranes cambia velocidad por fuerza. Arma un tren de hasta tres etapas y mide lo que llega a la rueda.",
    formula: "i = Nconducido / Nconductor;  ωsalida = ωentrada / i;  τsalida = τentrada · i · η",
    origin: "Los dientes en contacto recorren el mismo arco, así que la velocidad tangencial es igual. La potencia P = τ·ω se conserva salvo las pérdidas (η).",
    variables: [
      { symbol: "N", meaning: "Número de dientes", unit: "—" },
      { symbol: "ω", meaning: "Velocidad de giro", unit: "rpm" },
      { symbol: "τ", meaning: "Par (torque)", unit: "N·m" },
      { symbol: "η", meaning: "Eficiencia por etapa", unit: "0–1" },
    ],
    limits: ["Engranes rígidos sin juego; eficiencia constante por etapa.", "El patinaje usa μ = 0.8 y 1 kg repartido en 4 ruedas como orden de magnitud, no como medición."],
    source: "simulators/gears.ts",
  },
  {
    id: "diferencial",
    title: "Robot diferencial",
    lead: "Dos ruedas con velocidades independientes bastan para ir recto, girar o rotar sobre el propio eje. Dibuja la trayectoria.",
    formula: "v = (vR + vL) / 2;  ω = (vR − vL) / b;  R = v / ω",
    origin: "El centro del eje avanza al promedio de ambas ruedas; la diferencia de velocidades entre dos puntos separados b produce el giro.",
    variables: [
      { symbol: "vL, vR", meaning: "Velocidad de cada rueda", unit: "m/s" },
      { symbol: "b", meaning: "Separación entre ruedas", unit: "m" },
      { symbol: "v, ω", meaning: "Velocidad lineal y angular del robot", unit: "m/s, rad/s" },
    ],
    limits: ["Sin deslizamiento de las ruedas; velocidades constantes.", "Integración exacta del arco en cada paso de 20 ms."],
    source: "simulators/diff-drive.ts",
  },
];
