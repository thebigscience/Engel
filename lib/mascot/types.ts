/** Tipos de los recursos publicados de Engel y Axel (ver scripts/mascot-assets.mjs). */
export type MascotCharacter = "engel" | "axel";

export type MascotAssetKind = "expresiones" | "poses" | "acciones" | "robotica" | "vistas" | "avatar" | "animacion";

export interface MascotAsset {
  character: MascotCharacter;
  kind: MascotAssetKind;
  /** Nombre del recurso en el kit (sin extensión), p. ej. «alegre» o «conectar_electronica». */
  name: string;
  /** Ruta pública. */
  src: string;
  width: number;
  height: number;
  bytes: number;
  /** Solo animaciones. */
  frames?: number;
  durationMs?: number;
  /** Archivo del kit del que sale y su huella, para rastrear el original. */
  source: string;
  sourceBytes: number;
  sourceGifBytes?: number;
  sourceSha256: string;
  /** Píxeles de fragmentos de otras figuras quitados del borde. */
  removedPx?: number;
}

export type MascotAssetNote = { skip: string; why: string } | { dup: string; of: string };
