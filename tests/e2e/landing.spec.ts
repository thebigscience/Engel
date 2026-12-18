import { expect, test } from "@playwright/test";
import { evidence } from "./evidence";

/** Página pública: explica el producto sin cuenta y lleva a entrar o a ver las rutas. */
test("La página pública presenta las tres rutas y lleva a «Entrar»", async ({ page }, info) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/conoce");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Robótica de competencia, aprendida paso a paso");
  for (const name of ["RoboLine Kids", "Rescue Line", "Rescue Maze"]) await expect(page.getByRole("heading", { name, level: 3 }).first()).toBeVisible();
  await expect(page.getByAltText("Engel saludando")).toBeVisible();

  const width = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(width).toBeLessThanOrEqual(0);
  await evidence(page, `docs/evidencia/${info.project.name}-pagina-publica.png`, { fullPage: false });

  await page.getByRole("link", { name: "Entrar" }).first().click();
  await expect(page).toHaveURL(/\/ingresar/);
  expect(errors).toEqual([]);
});
