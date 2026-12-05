/**
 * Catálogo de laboratorios.
 * Fuente: docs/SIMULATORS.md y docs/MASTER_PLAN.md. Solo se marca «disponible» lo que
 * funciona en la interfaz; los modelos probados sin interfaz siguen «planificados».
 */

export const LAB_AREAS = ["electronica", "codigo", "mecanica", "arena"] as const;
export type LabArea = (typeof LAB_AREAS)[number];

export const LAB_AREA_LABELS: Record<LabArea, string> = {
  electronica: "Electrónica",
  codigo: "Código",
  mecanica: "Mecánica",
  arena: "Arena y percepción",
};

export type LabStatus =
  | { kind: "disponible"; where: string; href?: string }
  | { kind: "planificado"; phase: number };

export interface LabResource {
  id: string;
  area: LabArea;
  name: string;
  model: string;
  validation: string;
  status: LabStatus;
}

export const LED_LAB_PARAMETERS = [
  { name: "Fuente V", range: "0–9 V", note: "Control deslizante y numérico" },
  { name: "Resistencia R", range: "> 0 Ω", note: "Debe ser positiva; entradas inválidas se señalan" },
  { name: "Caída del LED Vf", range: "2 V", note: "Fija y documentada en el modelo" },
  { name: "Aviso", range: "> 20 mA", note: "Sobrecorriente según el supuesto" },
] as const;

export const LABS: LabResource[] = [
  {
    id: "led-resistencia",
    area: "electronica",
    name: "LED + resistencia",
    model: "I = max(0, (V − Vf) / R) con Vf fija; modelo didáctico simplificado.",
    validation: "5 V, Vf 2 V, 220 Ω → 13.636 mA · V < Vf → 0 mA · aviso por sobrecorriente",
    status: { kind: "disponible", where: "Dentro de la lección LED y resistencia" },
  },
  {
    id: "ohm-divisor",
    area: "electronica",
    name: "Divisor de voltaje",
    model: "V, R y carga opcional; corriente y potencia.",
    validation: "Casos analíticos con tolerancia numérica",
    status: { kind: "disponible", where: "su laboratorio", href: "/labs/ohm-divisor" },
  },
  {
    id: "pwm",
    area: "electronica",
    name: "PWM",
    model: "Ciclo de trabajo 0–100 % y frecuencia; promedio ideal y gráfica.",
    validation: "0 %, 50 % y 100 %",
    status: { kind: "disponible", where: "su laboratorio", href: "/labs/pwm" },
  },
  {
    id: "puente-h",
    area: "electronica",
    name: "Puente H y driver TB6612FNG",
    model: "Cuatro interruptores ideales o un canal del TB6612FNG: sentido, freno, paro, standby, corto y PWM (±D·VM).",
    validation: "Tabla de verdad contrastada fila por fila con la hoja de datos",
    status: { kind: "disponible", where: "su laboratorio", href: "/labs/puente-h" },
  },
  {
    id: "ultrasonido",
    area: "electronica",
    name: "Ultrasonido",
    model: "Tiempo de vuelo, velocidad del sonido, distancia y ruido.",
    validation: "d = c·t / 2 con unidades correctas",
    status: { kind: "disponible", where: "su laboratorio", href: "/labs/ultrasonido" },
  },
  {
    id: "reflectancia",
    area: "electronica",
    name: "Reflectancia",
    model: "Barra de 5 sensores IR: superficie, sensibilidad de cada sensor, luz ambiente, cableado, ADC de 10 bits y ruido.",
    validation: "Negro y blanco calibrables; sin polaridad universal",
    status: { kind: "disponible", where: "su laboratorio", href: "/labs/reflectancia" },
  },
  {
    id: "osciloscopio",
    area: "electronica",
    name: "Osciloscopio",
    model: "PWM, PWM filtrado por RC, senoidal y eco del HC-SR04; escalas, disparo y mediciones.",
    validation: "Promedio del RC = D·Valto; frecuencia y ancho de pulso medidos contra los parámetros",
    status: { kind: "disponible", where: "su laboratorio", href: "/labs/osciloscopio" },
  },
  {
    id: "protoboard",
    area: "electronica",
    name: "Protoboard y multímetro",
    model: "Análisis nodal en corriente continua: resistores, LED por tramos, cables, botón y potenciómetro; voltímetro, amperímetro en serie y óhmetro.",
    validation: "LED 5 V/220 Ω ≈ 13.6 mA · divisor 10 k/10 k = 2.5 V · KCL en cada nodo · corto, LED invertido, tira puenteada y rieles sin fuente",
    status: { kind: "disponible", where: "su laboratorio", href: "/labs/protoboard" },
  },
  {
    id: "bloques",
    area: "codigo",
    name: "Bloques para Kids",
    model: "Programación visual ejecutable en entorno educativo.",
    validation: "Ejecución real, errores visibles y tests",
    status: { kind: "disponible", where: "Arena Kids", href: "/arena/kids" },
  },
  {
    id: "editor",
    area: "codigo",
    name: "Editor: Python y Arduino C++",
    model: "Python 3 real (Pyodide) en un Web Worker sin red; bloques que generan C++ para el robot del constructor; compilación con arduino-cli solo si el servidor la habilita.",
    validation: "Ejercicios comprobados ejecutando Python; filtro del preprocesador probado contra includes, asm, _Pragma y ##; sin compilador, se dice que el código no se compiló",
    status: { kind: "disponible", where: "su laboratorio", href: "/labs/editor" },
  },
  {
    id: "engranajes",
    area: "mecanica",
    name: "Engranajes",
    model: "Dientes, RPM de entrada, relación, torque ideal y eficiencia.",
    validation: "12:36 → 3:1, 200 → 66.67 RPM",
    status: { kind: "disponible", where: "su laboratorio", href: "/labs/engranajes" },
  },
  {
    id: "traccion",
    area: "mecanica",
    name: "Tracción y chasis",
    model: "Reparto del peso entre ejes en rampa y al acelerar, agarre de Coulomb, torque por motor y vuelco; tracción trasera con rueda loca.",
    validation: "Rampa de 20°: 3.49 N adelante y 5.73 N atrás; pendiente máxima por agarre 15.43° con μ = 0.5; la rueda loca queda sin peso en el mismo ángulo que da el modelo de vuelco",
    status: { kind: "disponible", where: "su laboratorio", href: "/labs/traccion" },
  },
  {
    id: "diferencial",
    area: "mecanica",
    name: "Robot diferencial",
    model: "vL / vR, paso temporal, radio de rueda y separación; trayectoria.",
    validation: "v = (vR + vL) / 2, ω = (vR − vL) / b; recta y giro",
    status: { kind: "disponible", where: "su laboratorio", href: "/labs/diferencial" },
  },
  {
    id: "seguimiento",
    area: "arena",
    name: "Seguimiento de línea",
    model: "Sensor virtual, error, control binario / P / PD / PID, saturación y telemetría.",
    validation: "Recta, curva, pérdida de línea y ruido; signo y dt definidos",
    status: { kind: "disponible", where: "Arena Line", href: "/arena/linea" },
  },
  {
    id: "laberinto",
    area: "arena",
    name: "Laberinto",
    model: "Cuadrícula, colisiones, sensores, estados, mapa y algoritmos.",
    validation: "Escenarios conocidos, colisión y recuperación",
    status: { kind: "disponible", where: "Arena Maze", href: "/arena/laberinto" },
  },
  {
    id: "vision",
    area: "arena",
    name: "Vision Studio (OpenCV.js)",
    model: "OpenCV.js real en el navegador: gris, desenfoque, umbral fijo/Otsu/adaptativo, HSV, morfología, momentos y contornos sobre escenas de pista con verdad conocida.",
    validation: "Pruebas con el mismo opencv.js: sombra (solo el adaptativo acierta), ruido (la apertura deja 1 mancha), hueco, marcador verde a la izquierda",
    status: { kind: "disponible", where: "su laboratorio", href: "/labs/vision" },
  },
];

export function isLabArea(value: unknown): value is LabArea {
  return typeof value === "string" && (LAB_AREAS as readonly string[]).includes(value);
}
