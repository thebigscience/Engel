import { expect, test } from "@playwright/test";

/** El inicio cuenta todo el recorrido publicado (fase 1 + motor) y retoma la lección a medias. */
test("inicio: contador del recorrido y siguiente misión con lecciones del motor", async ({ page }) => {
  await page.goto("/?ruta=line");
  await expect(page.getByText(/^0 de \d+ publicadas$/)).toBeVisible();
  const mission = page.getByRole("article").filter({ has: page.locator("#mision-titulo") });
  // Line empieza en la unidad 0 (diagnóstico de fundamentos), publicada el 2026-12-18; antes la primera misión era el LED.
  await expect(mission.getByRole("heading", { name: "Diagnóstico de fundamentos" })).toBeVisible();

  // Empezar una lección del motor la convierte en la misión a retomar.
  await page.goto("/lecciones/eng-pwm");
  await expect(async () => {
    await page.getByRole("button", { name: /^Siguiente: / }).click();
    await expect(page.getByRole("button", { name: "Anterior" })).toBeVisible({ timeout: 1000 });
  }).toPass();
  await page.goto("/?ruta=line");
  await expect(mission.getByText("Continúa donde lo dejaste")).toBeVisible();
  await expect(mission.getByRole("heading", { name: /PWM/ })).toBeVisible();
  await expect(mission.getByRole("link", { name: /Continuar lección/ })).toHaveAttribute("href", "/lecciones/eng-pwm");
  await expect(page.getByText(/^0 de \d+ publicadas$/)).toBeVisible();

  // Maze tiene su propio recorrido; la lección de PWM también está publicada ahí (Maze 1).
  await page.goto("/?ruta=maze");
  await expect(page.getByText(/^0 de \d+ publicadas$/)).toBeVisible();
  await expect(mission.getByRole("heading", { name: /PWM/ })).toBeVisible();
});
