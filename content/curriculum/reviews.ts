/**
 * Revisiones humanas del contenido: docentes, especialistas y coach.
 *
 * Solo se registra una revisión que de verdad ocurrió, con fecha, rol y veredicto. Hoy no hay
 * ninguna: la validación pedagógica humana y la aprobación del coach están pendientes para los
 * 399 conceptos (docs/CURRICULUM_QUALITY_MATRIX.json). No registres nombres de estudiantes.
 */
import type { HumanReview } from "@/lib/curriculum/quality";

export const HUMAN_REVIEWS: readonly HumanReview[] = [];
