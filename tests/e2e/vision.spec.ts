import { expect, test, type Page } from "@playwright/test";
import { evidence } from "./evidence";

/** Vision Studio con OpenCV.js real cargado en el navegador. */
function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  return errors;
}

test("Vision Studio: OpenCV.js resuelve la sombra con umbral adaptativo y detecta el verde", async ({ page }, info) => {
  test.setTimeout(90_000);
  const errors = trackErrors(page);
  await page.goto("/labs/vision");
  await page.getByRole("button", { name: "Cargar OpenCV.js" }).click();
  await expect(page.getByText(/^OpenCV\.js 5\.\d+\.\d+ compilado a WebAssembly, ejecutándose en tu navegador\. No es Python/)).toBeVisible({ timeout: 60_000 });

  const results = page.getByRole("region", { name: "Lo que decide el robot" });
  await page.getByRole("button", { name: "Sombra del robot" }).click();
  // Umbral fijo: la sombra cuenta como línea y el centro se va a la derecha (verdad: x = 60).
  await expect(results.getByText(/^118\.\d px$/)).toBeVisible();
  await page.getByRole("radio", { name: "Adaptativo" }).click();
  await expect(results.getByText("59.5 px")).toBeVisible();
  await expect(results.getByText(/El centro real de la escena es x = 60/)).toBeVisible();

  await page.getByRole("button", { name: "Intersección con verde" }).click();
  await expect(results.getByText("Verde a la izquierda de la línea: girar a la izquierda en la intersección.")).toBeVisible();
  await page.getByRole("tab", { name: "Python equivalente (no se ejecuta aquí)" }).click();
  await expect(page.getByRole("tabpanel")).toContainText("NO se ejecuta en esta página");
  await expect(page.getByRole("tabpanel")).toContainText("cv2.inRange(hsv");
  await page.getByRole("region", { name: "Etapas del pipeline" }).scrollIntoViewIfNeeded();
  await evidence(page, `docs/evidencia/${info.project.name}-vision-studio.png`, { fullPage: false });
  expect(errors).toEqual([]);
});
