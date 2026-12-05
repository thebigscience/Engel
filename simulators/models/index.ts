/**
 * Registro de modelos de SIMULACIÓN del laboratorio genérico `model-lab`.
 * Las actividades de contenido (clasificar, explorar diagramas) se registran en
 * lib/lessons/model-registry.ts junto con estos modelos.
 */
import { ADVANCED_MODELS } from "./advanced";
import { COMMS_MODELS } from "./comms";
import { CONTROL_MODELS } from "./control";
import { ELECTRICITY_MODELS } from "./electricity";
import { GRID_MODELS } from "./grid";
import { LINE_MODELS } from "./line";
import { PROGRAM_MODELS } from "./programs";
import { VISION_MODELS } from "./vision";
import { MECHANICS_MODELS } from "./mechanics";
import { SENSOR_MODELS } from "./sensors";
import { SPATIAL_MODELS } from "./spatial";
import { WORKBENCH_MODELS } from "./workbench";
import type { Model } from "./types";

export const ALL_MODELS: readonly Model[] = [
  ...MECHANICS_MODELS,
  ...ELECTRICITY_MODELS,
  ...SENSOR_MODELS,
  ...CONTROL_MODELS,
  ...COMMS_MODELS,
  ...SPATIAL_MODELS,
  ...ADVANCED_MODELS,
  ...GRID_MODELS,
  ...VISION_MODELS,
  ...PROGRAM_MODELS,
  ...LINE_MODELS,
  ...WORKBENCH_MODELS,
];

export const MODELS: ReadonlyMap<string, Model> = new Map(ALL_MODELS.map((m) => [m.id, m]));

export function getModel(id: string): Model | undefined {
  return MODELS.get(id);
}

export * from "./types";
