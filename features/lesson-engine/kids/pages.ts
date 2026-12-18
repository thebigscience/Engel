/**
 * Kids: una idea por pantalla.
 *
 * El compilador agrupa en un paso todo lo de un momento del concepto (simulación, ejemplo,
 * pregunta, «En tu robot»…). En un teléfono eso daba pantallas de hasta 3500 px con varias
 * actividades seguidas. El reproductor Kids muestra cada paso en partes: una actividad principal
 * por parte, con lo que la presenta justo antes. Las lecturas plegadas («¿Por qué pasa?», «Si
 * algo sale mal», «De dónde viene y a dónde va») y la nota del simulador se juntan en un solo
 * «Para saber más» al final del paso.
 *
 * Los pasos, sus ids y sus requisitos no cambian: el progreso guardado sigue siendo válido.
 */
import { isRespondable, type Block, type InteractiveBlock, type MoreBlock } from "@/lib/lessons/types";

export interface KidsPages {
  /** Partes del paso, en orden; cada una con al menos un bloque. */
  pages: Block[][];
  /** Lecturas plegadas del paso, para «Para saber más». */
  extras: MoreBlock[];
  /** Simulaciones del paso, para explicar su modelo en «Para saber más». */
  sims: InteractiveBlock[];
  /**
   * Ejemplos dibujados que se muestran cuando se resuelve la actividad que los sigue: puestos
   * antes, muchos dibujaban exactamente la respuesta (id del ejemplo → id de la actividad).
   */
  revealAfter: Record<string, string>;
}

/**
 * Actividad principal: lo que el niño resuelve o manipula. Una predicción no lo es: se queda en
 * la misma parte que el experimento que la comprueba.
 */
export function isMainActivity(block: Block): boolean {
  // Explorar una pieza o tocar tarjetas no se califica, pero es lo que se hace en esa pantalla.
  if (block.kind === "anatomy" || block.kind === "component-cards") return true;
  return isRespondable(block) && block.kind !== "prediction";
}

export function kidsPages(blocks: readonly Block[]): KidsPages {
  const pages: Block[][] = [];
  const extras: MoreBlock[] = [];
  const sims: InteractiveBlock[] = [];
  const revealAfter: Record<string, string> = {};
  let current: Block[] = [];
  let held: Block[] = [];
  let hasMain = false;
  const close = () => {
    current.push(...held);
    held = [];
    if (current.length) pages.push(current);
    current = [];
    hasMain = false;
  };
  for (const b of blocks) {
    if (b.kind === "more") {
      extras.push(b);
      continue;
    }
    if (b.kind === "interactive") sims.push(b);
    // Después de una actividad, cualquier bloque nuevo abre otra parte: lo que sigue se lee
    // cuando la actividad ya está resuelta (un ejemplo dibujado no adelanta la respuesta).
    if (hasMain) close();
    if (b.kind === "visual-example") {
      held.push(b);
      continue;
    }
    current.push(b);
    if (isMainActivity(b)) {
      hasMain = true;
      for (const ex of held) revealAfter[ex.id] = b.id;
      current.push(...held);
      held = [];
    }
  }
  close();
  return { pages, extras, sims, revealAfter };
}

/** Parte en la que se retoma un paso: la primera con algo pendiente, o la primera. */
export function resumePage(pages: readonly Block[][], pending: readonly string[]): number {
  const i = pages.findIndex((p) => p.some((b) => pending.includes(b.id)));
  return i === -1 ? 0 : i;
}

/** Avance de la misión de 0 a 1, contando la parte dentro del paso. */
export function missionFraction(stepIndex: number, steps: number, page: number, pages: number): number {
  if (steps <= 0) return 0;
  const within = pages > 0 ? (page + 1) / pages : 1;
  return Math.min(1, Math.max(0, (stepIndex + within) / steps));
}
