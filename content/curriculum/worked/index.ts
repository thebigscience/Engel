/**
 * Registro de ejemplos resueltos de 13 partes por concepto de la matriz.
 * Se aplican al compilar las lecciones (content/curriculum/index.ts); un concepto con
 * ejemplo aquí no debe tener otro escrito dentro de su unidad.
 */
import type { WorkedEntry } from "./kit";
import { WORKED_LINE_BASE } from "./line-base";
import { WORKED_LINE_CONTROL } from "./line-control";
import { WORKED_LINE_ELECTRONICA } from "./line-electronica";
import { WORKED_LINE_MECANICA } from "./line-mecanica";
import { WORKED_LINE_PERCEPCION } from "./line-percepcion";
import { WORKED_LINE_SISTEMAS } from "./line-sistemas";
import { WORKED_LINE_VISION } from "./line-vision";
import { WORKED_MAZE } from "./maze";
import { WORKED_MAZE_SISTEMAS } from "./maze-sistemas";
import { WORKED_SPEC } from "./spec";

export type { WorkedEntry } from "./kit";

export const WORKED: Readonly<Record<string, WorkedEntry>> = {
  ...WORKED_LINE_BASE,
  ...WORKED_LINE_MECANICA,
  ...WORKED_LINE_ELECTRONICA,
  ...WORKED_LINE_CONTROL,
  ...WORKED_LINE_PERCEPCION,
  ...WORKED_LINE_SISTEMAS,
  ...WORKED_LINE_VISION,
  ...WORKED_MAZE,
  ...WORKED_MAZE_SISTEMAS,
  ...WORKED_SPEC,
};
