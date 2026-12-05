/**
 * Metas del interactivo Kids `kids-traffic-light` (unidad 3): programar un semáforo con
 * bloques. Lo evalúa la línea de tiempo de simulators/traffic-light.ts, no la interfaz.
 *
 * Reglas de la misión (de la maqueta, no de un reglamento de tránsito):
 * - una sola luz a la vez y nunca todo apagado por un rato;
 * - orden verde → amarillo → rojo → verde;
 * - verde y rojo duran al menos 2 s; el amarillo es un aviso corto de 1 a 2 s;
 * - modo «peatón»: el verde dura hasta que el peatón aprieta el botón.
 */
import { LIGHTS, runTrafficProgram, type Light, type Segment, type TrafficBlock, type TrafficRun } from "@/simulators/traffic-light";

export type TrafficMode = "ciclo" | "peaton";

export interface TrafficGoal {
  mode: TrafficMode;
  /** Instante en que el peatón aprieta el botón (s). */
  pressAt: number;
}

export const TRAFFIC_RULES = { minGreen: 2, minRed: 2, yellow: [1, 2] as const, maxBlocks: 14, waits: [1, 3] as const };

export function readTrafficGoal(config: Record<string, unknown>): TrafficGoal | null {
  const mode = config.mode === "peaton" ? "peaton" : config.mode === "ciclo" ? "ciclo" : null;
  if (!mode) return null;
  const pressAt = typeof config.pressAt === "number" && config.pressAt > 0 ? config.pressAt : 5;
  return { mode, pressAt };
}

/** Bloques que ofrece la paleta en cada modo. */
export function trafficPalette(goal: TrafficGoal): TrafficBlock[] {
  return [
    ...LIGHTS.map((light) => ({ op: "encender" as const, light })),
    ...LIGHTS.map((light) => ({ op: "apagar" as const, light })),
    ...TRAFFIC_RULES.waits.map((seconds) => ({ op: "esperar" as const, seconds })),
    ...(goal.mode === "peaton" ? [{ op: "esperar-boton" as const }] : []),
  ];
}

export type TrafficReason =
  | "vacio"
  | "sin-espera"
  | "atorado"
  | "dos-luces"
  | "apagado"
  | "faltan-colores"
  | "orden"
  | "verde-corto"
  | "rojo-corto"
  | "amarillo"
  | "sin-boton"
  | "boton-fuera";

export interface TrafficCheck {
  ok: boolean;
  reason: TrafficReason | null;
  run: TrafficRun;
}

const NEXT: Record<Light, Light> = { verde: "amarillo", amarillo: "rojo", rojo: "verde" };

export function trafficCheck(goal: TrafficGoal, program: readonly TrafficBlock[]): TrafficCheck {
  const peaton = goal.mode === "peaton";
  // Ciclo: tres vueltas, y se juzgan los tramos interiores (los extremos pueden estar cortados).
  const run = runTrafficProgram(program, peaton ? { loops: 1, pressAt: goal.pressAt } : { loops: 3 });
  const fail = (reason: TrafficReason): TrafficCheck => ({ ok: false, reason, run });

  if (program.length === 0) return fail("vacio");
  if (run.stuck) return fail("atorado");
  if (run.loopSeconds === 0) return fail("sin-espera");
  const segs = run.segments;
  if (segs.some((s) => s.on.length > 1)) return fail("dos-luces");
  if (segs.some((s) => s.on.length === 0)) return fail("apagado");
  const colors = new Set(segs.map((s) => s.on[0]!));
  if (colors.size < 3) return fail("faltan-colores");
  for (let i = 1; i < segs.length; i++) if (NEXT[segs[i - 1]!.on[0]!] !== segs[i]!.on[0]) return fail("orden");

  const judged: Segment[] = peaton ? segs : segs.slice(1, -1);
  for (const s of judged) {
    const d = s.end - s.start;
    if (s.on[0] === "verde" && d < TRAFFIC_RULES.minGreen) return fail("verde-corto");
    if (s.on[0] === "rojo" && d < TRAFFIC_RULES.minRed) return fail("rojo-corto");
    if (s.on[0] === "amarillo" && (d < TRAFFIC_RULES.yellow[0] || d > TRAFFIC_RULES.yellow[1])) return fail("amarillo");
  }

  if (peaton) {
    if (run.buttonReadAt === null) return fail("sin-boton");
    // El botón debe leerse mientras está el verde y cambiar justo después al amarillo.
    const before = segs.find((s) => s.end === run.buttonReadAt);
    const after = segs.find((s) => s.start === run.buttonReadAt);
    if (before?.on[0] !== "verde" || after?.on[0] !== "amarillo") return fail("boton-fuera");
  }
  return { ok: true, reason: null, run };
}

/** Programa de referencia que cumple la meta (lo usan el validador y las pruebas). */
export function trafficReference(goal: TrafficGoal): TrafficBlock[] {
  return [
    { op: "encender", light: "verde" },
    goal.mode === "peaton" ? { op: "esperar-boton" } : { op: "esperar", seconds: 3 },
    { op: "apagar", light: "verde" },
    { op: "encender", light: "amarillo" },
    { op: "esperar", seconds: 1 },
    { op: "apagar", light: "amarillo" },
    { op: "encender", light: "rojo" },
    { op: "esperar", seconds: 3 },
    { op: "apagar", light: "rojo" },
  ];
}
