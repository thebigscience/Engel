/**
 * Calificación pura de bloques evaluables. Sin UI ni almacenamiento: misma entrada,
 * mismo veredicto. El reproductor y las pruebas usan estas funciones.
 */
import type {
  MatchingBlock,
  MultipleChoiceBlock,
  SortBlock,
  NumericBlock,
  OrderingBlock,
  PredictionBlock,
  OpenResponseBlock,
} from "./types";

export type BlockResponse =
  | { kind: "choice"; value: string[] }
  | { kind: "ordering"; value: string[] }
  | { kind: "matching"; value: Record<string, string> }
  | { kind: "sort"; value: Record<string, string> }
  | { kind: "numeric"; value: number }
  | { kind: "prediction"; value: string }
  | { kind: "open"; value: string }
  | { kind: "interactive"; value: { achieved: boolean; summary: string } };

export interface Verdict {
  correct: boolean;
  /** Mensaje para el alumno: explica, no solo califica. */
  message: string;
  /** Respuesta inválida o incompleta: no cuenta como intento. */
  invalid?: boolean;
}

export function gradeChoice(block: MultipleChoiceBlock, selected: string[]): Verdict {
  const valid = selected.filter((id) => block.options.some((o) => o.id === id));
  if (valid.length === 0) return { correct: false, invalid: true, message: "Elige una opción." };
  const want = new Set(block.correct);
  const correct = valid.length === want.size && valid.every((id) => want.has(id));
  // Feedback específico de la primera opción incorrecta elegida o de la correcta.
  const wrong = valid.find((id) => !want.has(id));
  const explainId = wrong ?? valid[0];
  const explain = block.options.find((o) => o.id === explainId)?.explain ?? "";
  if (correct) return { correct, message: explain };
  if (!wrong) {
    return { correct: false, message: `Vas bien, pero falta elegir ${want.size - valid.length} opción(es) más.` };
  }
  return { correct, message: explain };
}

export function gradeOrdering(block: OrderingBlock, order: string[]): Verdict {
  const expected = block.items.map((i) => i.id);
  if (order.length !== expected.length || new Set(order).size !== expected.length) {
    return { correct: false, invalid: true, message: "Ordena todos los elementos." };
  }
  const misplaced = order.filter((id, i) => expected[i] !== id).length;
  if (misplaced === 0) return { correct: true, message: block.feedback.correct };
  return {
    correct: false,
    message: `${block.feedback.incorrect} (${misplaced} ${misplaced === 1 ? "elemento está" : "elementos están"} fuera de lugar).`,
  };
}

/** `answer` mapea id de par (lado izquierdo) → id de par cuyo lado derecho se eligió. */
export function gradeMatching(block: MatchingBlock, answer: Record<string, string>): Verdict {
  const ids = block.pairs.map((p) => p.id);
  const complete = ids.every((id) => typeof answer[id] === "string" && ids.includes(answer[id]!));
  if (!complete) return { correct: false, invalid: true, message: "Une todas las parejas." };
  const wrong = ids.filter((id) => answer[id] !== id).length;
  if (wrong === 0) return { correct: true, message: block.feedback.correct };
  return {
    correct: false,
    message: `${block.feedback.incorrect} (${wrong} ${wrong === 1 ? "pareja no coincide" : "parejas no coinciden"}).`,
  };
}

/** `answer` mapea id de elemento → id de categoría elegida. */
export function gradeSort(block: SortBlock, answer: Record<string, string>): Verdict {
  const bins = new Set(block.bins.map((b) => b.id));
  const complete = block.items.every((i) => bins.has(answer[i.id] ?? ""));
  if (!complete) return { correct: false, invalid: true, message: "Elige una categoría para cada elemento." };
  const wrong = block.items.filter((i) => answer[i.id] !== i.bin).length;
  if (wrong === 0) return { correct: true, message: block.feedback.correct };
  return { correct: false, message: `${block.feedback.incorrect} (${wrong} ${wrong === 1 ? "elemento está" : "elementos están"} en otra categoría).` };
}

export function withinRel(value: number, target: number, rel: number): boolean {
  if (!Number.isFinite(value) || !Number.isFinite(target)) return false;
  if (target === 0) return Math.abs(value) <= rel;
  return Math.abs(value - target) <= Math.abs(target) * rel;
}

export function gradeNumeric(block: NumericBlock, value: number): Verdict {
  if (!Number.isFinite(value)) {
    return { correct: false, invalid: true, message: `Escribe un número (en ${block.unit}).` };
  }
  if (withinRel(value, block.answer, block.relTolerance)) {
    return { correct: true, message: block.feedback.correct };
  }
  const known = block.misconceptions?.find((m) => withinRel(value, m.value, m.relTolerance));
  return { correct: false, message: known ? known.message : block.feedback.incorrect };
}

export function gradePrediction(block: PredictionBlock, value: string): Verdict {
  if (!block.options.some((o) => o.id === value)) {
    return { correct: false, invalid: true, message: "Elige una predicción." };
  }
  // Una predicción no se califica; `correct` solo indica si coincidió con lo esperado.
  return { correct: value === block.expected, message: block.reveal };
}

export function gradeOpen(block: OpenResponseBlock, text: string): Verdict {
  const clean = text.trim();
  if (clean.length < block.minLength) {
    return {
      correct: false,
      invalid: true,
      message: `Escribe al menos ${block.minLength} caracteres para explicar tu razonamiento.`,
    };
  }
  return { correct: true, message: "Respuesta guardada. Tu coach podrá revisarla con una rúbrica." };
}

// ---------------------------------------------------------------------------
// Barajado determinista (mismo orden en servidor y cliente, distinto del correcto)
// ---------------------------------------------------------------------------

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function seededShuffle<T>(items: readonly T[], seed: string): T[] {
  const out = [...items];
  const rand = mulberry32(hash(seed));
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  // Nunca presentar el orden correcto como punto de partida.
  if (out.length > 1 && out.every((item, i) => item === items[i])) {
    out.push(out.shift()!);
  }
  return out;
}
