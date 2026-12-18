/**
 * Revisiones humanas del contenido: docentes, especialistas y coach.
 *
 * Solo se registra una revisión que de verdad ocurrió, con fecha, rol y veredicto. Hoy no hay
 * ninguna: la validación pedagógica humana y la aprobación del coach están pendientes para los
 * 399 conceptos (docs/CURRICULUM_QUALITY_MATRIX.json). No registres nombres de estudiantes.
 *
 * - HUMAN_REVIEWS: revisiones de un concepto concreto.
 * - LESSON_REVIEWS: revisiones de una lección completa hechas en «Revisión de contenido»
 *   (/coach/revision). Se pegan aquí tal como salen de «Descargar revisiones»; la matriz las
 *   reparte entre los conceptos de la lección (lib/content-review.ts, conceptReviews).
 */
import type { LessonReview } from "@/lib/content-review";
import type { HumanReview } from "@/lib/curriculum/quality";

export const HUMAN_REVIEWS: readonly HumanReview[] = [];

export const LESSON_REVIEWS: readonly LessonReview[] = [];
