import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";

/**
 * F2-RETENTION (parte local): el alumno descarga sus datos, los borra y los vuelve a importar.
 * Los ajustes del dispositivo y los demás perfiles no cambian.
 */
const EVENTS = "robotics-academy:events:v1";
const LESSON = "robotics-academy:lesson:v2:kids-ruedas";
const PREFS = "robotics-academy:prefs:v1";
const OTHER = "robotics-academy:events:v1@l-otro0001";

test("descargar, borrar e importar los datos del alumno en este navegador", async ({ page }) => {
  await page.goto("/cuenta");
  await page.evaluate(
    (k) => {
      localStorage.setItem(k.events, "[]");
      localStorage.setItem(k.lesson, '{"marca":"avance-de-prueba"}');
      localStorage.setItem(k.prefs, '{"reducedMotion":true}');
      localStorage.setItem(k.other, '["de otro perfil"]');
    },
    { events: EVENTS, lesson: LESSON, prefs: PREFS, other: OTHER },
  );
  await page.reload();

  const panel = page.getByRole("region", { name: "Tus datos en este navegador" });
  await expect(panel.getByTestId("local-data-summary")).toContainText("Lecciones en curso");
  await expect(panel.getByTestId("local-data-summary")).toContainText("Registro de actividad");

  // Descargar: archivo real con solo los datos del perfil activo.
  const [download] = await Promise.all([page.waitForEvent("download"), panel.getByRole("button", { name: "Descargar mis datos" }).click()]);
  expect(download.suggestedFilename()).toMatch(/^robotics-academy-perfil-principal-\d{4}-\d{2}-\d{2}\.json$/);
  const file = await download.path();
  const data = JSON.parse(await readFile(file, "utf8")) as { format: string; entries: Record<string, string> };
  expect(data.format).toBe("robotics-academy/datos-del-alumno");
  expect(Object.keys(data.entries).sort()).toEqual([EVENTS, LESSON]);

  // Borrar con confirmación.
  await panel.getByRole("button", { name: "Borrar mis datos" }).click();
  await panel.getByRole("button", { name: /^Borrar \d+ registros$/ }).click();
  await expect(panel.getByTestId("local-data-empty")).toBeVisible();
  const after = await page.evaluate(() => Object.keys(localStorage).sort());
  expect(after).toContain(PREFS);
  expect(after).toContain(OTHER);
  expect(after).not.toContain(LESSON);
  expect(after).not.toContain(EVENTS);

  // Importar el archivo descargado.
  await page.getByLabel("Archivo de datos exportado").setInputFiles(file);
  await panel.getByRole("button", { name: "Reemplazar con el archivo" }).click();
  await expect(page.getByRole("region", { name: "Tus datos en este navegador" }).getByTestId("local-data-summary")).toContainText("Lecciones en curso");
  expect(await page.evaluate((k) => localStorage.getItem(k), LESSON)).toBe('{"marca":"avance-de-prueba"}');
});

test("un archivo ajeno se rechaza sin tocar los datos", async ({ page }) => {
  await page.goto("/cuenta");
  await page.evaluate((k) => localStorage.setItem(k, "[]"), EVENTS);
  await page.reload();
  await page.getByLabel("Archivo de datos exportado").setInputFiles({
    name: "otra.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify({ format: "robotics-academy/datos-del-alumno", version: 1, entries: { [PREFS]: "{}" } })),
  });
  await expect(page.getByRole("status").filter({ hasText: "Clave no permitida" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Reemplazar con el archivo" })).toHaveCount(0);
  expect(await page.evaluate((k) => localStorage.getItem(k), EVENTS)).toBe("[]");
});
