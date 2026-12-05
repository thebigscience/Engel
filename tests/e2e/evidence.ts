import { mkdir, rename, rm, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import type { Page, PageScreenshotOptions } from "@playwright/test";

/**
 * Capturas de evidencia (SCA-39). En Windows, escribir directamente el PNG final falla a veces
 * con «UNKNOWN: open» o «EBUSY» porque otro proceso (indexador, antivirus, el visor de imágenes)
 * tiene abierto el archivo anterior. Aquí la captura se toma en memoria, se escribe en un
 * archivo temporal único y se mueve al destino con reintentos. Si después de los reintentos
 * sigue bloqueado, la prueba falla con la ruta y el error: nunca se omite la evidencia en silencio.
 */
const RETRYABLE = new Set(["EBUSY", "EPERM", "EACCES", "UNKNOWN", "EMFILE"]);

export async function writeWithRetry(path: string, data: Buffer, attempts = 8): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  const tmp = `${path}.${process.pid}-${Math.random().toString(36).slice(2)}.tmp`;
  await writeFile(tmp, data);
  let last: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      await rename(tmp, path);
      return;
    } catch (err) {
      last = err;
      const code = (err as NodeJS.ErrnoException).code ?? "";
      if (!RETRYABLE.has(code)) break;
      await new Promise((r) => setTimeout(r, 50 * 2 ** i));
    }
  }
  await rm(tmp, { force: true });
  throw new Error(`No se pudo escribir la evidencia ${path}: ${String(last)}`);
}

export async function evidence(page: Page, path: string, options: Omit<PageScreenshotOptions, "path"> = {}): Promise<Buffer> {
  const buffer = await page.screenshot(options);
  await writeWithRetry(path, buffer);
  return buffer;
}
