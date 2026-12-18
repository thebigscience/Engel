/** Tipos y errores de la compilación, compartidos por el servidor local, el cliente remoto y el servicio. */

export type Availability = { available: true; version: string } | { available: false; reason: string };

export interface CompileResponse {
  ok: boolean;
  /** Mensajes del compilador, sin rutas del servidor. */
  output: string;
  /** «Sketch uses N bytes (X%) …» si arduino-cli lo informa. */
  summary: string | null;
  ms: number;
  /** Programa compilado en formato Intel HEX, listo para cargarlo con avrdude; null si falló. */
  hex: string | null;
}

export class CompileError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly problems: string[] = [],
  ) {
    super(message);
  }
}

/** Intel HEX: solo registros «:» con dígitos hexadecimales y el registro final de fin de archivo. */
export function isIntelHex(text: string): boolean {
  const lines = text.trim().split(/\r?\n/);
  return lines.length > 0 && lines.every((l) => /^:[0-9A-Fa-f]{10,}$/.test(l)) && /^:00000001FF$/i.test(lines.at(-1)!);
}
