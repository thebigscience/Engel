/**
 * Registro de Engel (primaria) y Axel (secundaria y preparatoria): qué recurso publicado
 * representa cada estado pedagógico y cada contexto de robótica. Los archivos salen de
 * scripts/mascot-assets.mjs (lib/mascot/assets.generated.ts); aquí solo se eligen.
 *
 * Criterio: la imagen fija es la representación principal (siempre existe y es ligera). La
 * animación es opcional, se carga solo cuando se pide y el movimiento está permitido, y dura
 * pocos ciclos (ver features/mascot/LearningMascot.tsx).
 */
import { MASCOT_ASSET_NOTES, MASCOT_ASSETS } from "./assets.generated";
import type { MascotAsset, MascotAssetKind, MascotCharacter } from "./types";

export type { MascotAsset, MascotCharacter } from "./types";

export type MascotState =
  | "idle"
  | "greeting"
  | "thinking"
  | "curious"
  | "explaining"
  | "hint"
  | "success"
  | "celebration"
  | "retry"
  | "error"
  | "idea"
  | "building"
  | "coding"
  | "experimenting"
  | "analyzing";

export const MASCOT_STATES: readonly MascotState[] = [
  "idle",
  "greeting",
  "thinking",
  "curious",
  "explaining",
  "hint",
  "success",
  "celebration",
  "retry",
  "error",
  "idea",
  "building",
  "coding",
  "experimenting",
  "analyzing",
];

export const CHARACTERS: Record<MascotCharacter, { name: string; audience: string; role: string }> = {
  engel: { name: "Engel", audience: "Primaria", role: "Compañero de descubrimiento: presenta, pregunta y celebra lo que el alumno logra." },
  axel: { name: "Axel", audience: "Secundaria y preparatoria", role: "Mentor técnico: orienta, señala qué revisar y explica decisiones de ingeniería." },
};

type Ref = readonly [MascotAssetKind, string];

/** Imagen fija y animación (si la hay) de cada estado. */
const STATES: Record<MascotCharacter, Record<MascotState, { still: Ref; motion?: string }>> = {
  engel: {
    idle: { still: ["expresiones", "alegre"], motion: "reposo" },
    greeting: { still: ["poses", "saludando"], motion: "saludo_ui" },
    thinking: { still: ["poses", "pensando"], motion: "pensando" },
    curious: { still: ["expresiones", "curioso"] },
    explaining: { still: ["poses", "explicando"], motion: "explicando" },
    hint: { still: ["acciones", "senalar"], motion: "idea" },
    success: { still: ["acciones", "aplaudir"], motion: "exito" },
    celebration: { still: ["poses", "celebrando"], motion: "celebracion_ui" },
    retry: { still: ["expresiones", "concentrado"] },
    error: { still: ["expresiones", "dudoso"], motion: "error_suave" },
    idea: { still: ["acciones", "idea"], motion: "idea" },
    building: { still: ["robotica", "construir"] },
    coding: { still: ["robotica", "programar"] },
    experimenting: { still: ["robotica", "probar_robot"] },
    analyzing: { still: ["expresiones", "concentrado"] },
  },
  axel: {
    idle: { still: ["expresiones", "confiado"], motion: "reposo" },
    greeting: { still: ["poses", "saludando"], motion: "saludo_ui" },
    thinking: { still: ["expresiones", "pensando"], motion: "pensando" },
    curious: { still: ["expresiones", "curioso"] },
    explaining: { still: ["poses", "explicando"], motion: "explicando" },
    hint: { still: ["acciones", "resolver_problema"], motion: "idea" },
    success: { still: ["acciones", "afirmar"], motion: "exito" },
    celebration: { still: ["acciones", "celebrar"], motion: "celebracion_ui" },
    retry: { still: ["expresiones", "decidido"] },
    error: { still: ["expresiones", "preocupado"], motion: "error_suave" },
    idea: { still: ["expresiones", "motivado"], motion: "idea" },
    building: { still: ["poses", "construyendo"] },
    coding: { still: ["poses", "programando"] },
    experimenting: { still: ["robotica", "simular"] },
    analyzing: { still: ["acciones", "analizar_datos"] },
  },
};

/** Contextos de robótica con ilustración temática propia de cada personaje. */
export type RoboticsContext =
  | "electronica"
  | "mecanica"
  | "programacion"
  | "construccion"
  | "pruebas"
  | "retos"
  | "cad"
  | "simulacion"
  | "competencia";

const CONTEXTS: Record<MascotCharacter, Partial<Record<RoboticsContext, Ref>>> = {
  engel: {
    electronica: ["robotica", "conectar_electronica"],
    mecanica: ["robotica", "montar_mecanica"],
    programacion: ["robotica", "programar"],
    construccion: ["robotica", "construir"],
    pruebas: ["robotica", "probar_robot"],
    retos: ["robotica", "resolver_reto"],
  },
  axel: {
    electronica: ["robotica", "integrar_electronica"],
    mecanica: ["robotica", "construir"],
    programacion: ["poses", "programando"],
    construccion: ["poses", "construyendo"],
    pruebas: ["robotica", "probar_depurar"],
    retos: ["acciones", "resolver_problema"],
    cad: ["poses", "disenando"],
    simulacion: ["robotica", "simular"],
    competencia: ["robotica", "competir"],
  },
};

const FOLDER: Record<MascotCharacter, string> = { engel: "primaria", axel: "secundaria" };

/** Duplicados exactos del kit que se publicaron una sola vez: «tipo/nombre» → recurso publicado. */
const ALIASES = new Map(
  MASCOT_ASSET_NOTES.flatMap((n) => ("dup" in n ? [[n.dup.replace(/\.\w+$/, ""), n.of.replace(/\.\w+$/, "")] as const] : [])),
);

const BY_SOURCE = new Map(MASCOT_ASSETS.map((a) => [a.source.replace(/\.\w+$/, ""), a]));

/** Recurso publicado de un personaje por tipo y nombre del kit (resuelve duplicados). */
export function mascotAsset(character: MascotCharacter, kind: MascotAssetKind, name: string): MascotAsset | undefined {
  const folder = kind === "animacion" ? "animaciones" : kind;
  const key = `${FOLDER[character]}/${folder}/${name}`;
  return BY_SOURCE.get(ALIASES.get(key) ?? key);
}

function must(character: MascotCharacter, [kind, name]: Ref): MascotAsset {
  const a = mascotAsset(character, kind, name);
  if (!a) throw new Error(`Recurso de ${character} inexistente: ${kind}/${name}`);
  return a;
}

export interface ResolvedMascot {
  still: MascotAsset;
  motion?: MascotAsset;
}

export function mascotFor(character: MascotCharacter, state: MascotState): ResolvedMascot {
  const s = STATES[character][state];
  return { still: must(character, s.still), motion: s.motion ? must(character, ["animacion", s.motion]) : undefined };
}

export function mascotForContext(character: MascotCharacter, context: RoboticsContext): MascotAsset | undefined {
  const ref = CONTEXTS[character][context];
  return ref ? must(character, ref) : undefined;
}

/** Texto alternativo breve por estado (cuando la imagen no es decorativa). */
export const STATE_ALT: Record<MascotState, string> = {
  idle: "atento",
  greeting: "saluda",
  thinking: "piensa",
  curious: "mira con curiosidad",
  explaining: "explica",
  hint: "señala una pista",
  success: "aprueba el resultado",
  celebration: "celebra",
  retry: "anima a intentarlo de nuevo",
  error: "revisa lo que no funcionó",
  idea: "tiene una idea",
  building: "construye",
  coding: "programa",
  experimenting: "prueba el robot",
  analyzing: "analiza los datos",
};

/** Para pruebas y documentación: todas las referencias que usa el registro. */
export function registryRefs(): { character: MascotCharacter; ref: Ref }[] {
  const out: { character: MascotCharacter; ref: Ref }[] = [];
  for (const c of ["engel", "axel"] as const) {
    for (const s of Object.values(STATES[c])) {
      out.push({ character: c, ref: s.still });
      if (s.motion) out.push({ character: c, ref: ["animacion", s.motion] });
    }
    for (const r of Object.values(CONTEXTS[c])) if (r) out.push({ character: c, ref: r });
  }
  return out;
}
