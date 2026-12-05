/**
 * Actividades de contenido (clasificaciones y diagramas) que usa el laboratorio de modelos.
 * Se registran junto a los modelos de simulación en lib/lessons/model-registry.ts.
 */
import type { Model } from "@/simulators/models";
import { KIDS_ACTIVITIES } from "./kids";

export const ACTIVITY_MODELS: Model[] = [...KIDS_ACTIVITIES];
