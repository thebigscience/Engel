/**
 * Registro compuesto de modelos para `model-lab`: simulación (simulators/models) más
 * actividades de contenido (content/activities). Es el único punto que une ambas capas.
 */
import { ACTIVITY_MODELS } from "@/content/activities";
import { ALL_MODELS as SIM_MODELS, type Model } from "@/simulators/models";

export const ALL_MODELS: readonly Model[] = [...SIM_MODELS, ...ACTIVITY_MODELS];
const BY_ID: ReadonlyMap<string, Model> = new Map(ALL_MODELS.map((m) => [m.id, m]));

export function getModel(id: string): Model | undefined {
  return BY_ID.get(id);
}
