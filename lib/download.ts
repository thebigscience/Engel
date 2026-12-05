/**
 * Descarga de un archivo generado en el navegador. Nada sale del equipo: el contenido se convierte
 * en un Blob local y el navegador lo guarda con el nombre indicado.
 */
export function downloadText(fileName: string, text: string, mime: string): void {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.append(a);
  a.click();
  a.remove();
  // Se libera después del clic; algunos navegadores leen el Blob de forma asíncrona.
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

/** Lee un archivo elegido por el alumno como texto, con un límite de tamaño. */
export async function readTextFile(file: File, maxBytes: number): Promise<{ ok: true; text: string } | { ok: false; error: string }> {
  if (file.size > maxBytes) return { ok: false, error: `El archivo pesa ${Math.round(file.size / 1024)} KB; el máximo es ${Math.round(maxBytes / 1024)} KB.` };
  try {
    return { ok: true, text: await file.text() };
  } catch {
    return { ok: false, error: "No se pudo leer el archivo." };
  }
}
