import { expect, test } from "@playwright/test";
import { evidence } from "./evidence";

/** Página pública: explica el producto sin cuenta y lleva a entrar o a ver las rutas. */
test("La página pública presenta las tres rutas y lleva a «Entrar»", async ({ page }, info) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/conoce");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Del primer LED al robot que rescata");
  for (const name of ["RoboLine Kids", "Rescue Line", "Rescue Maze"]) await expect(page.getByRole("heading", { name, level: 3 }).first()).toBeVisible();
  await expect(page.getByAltText("Engel saludando")).toBeVisible();

  const width = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(width).toBeLessThanOrEqual(0);
  await evidence(page, `docs/evidencia/${info.project.name}-pagina-publica.png`, { fullPage: false });

  await page.getByRole("link", { name: "Entrar" }).first().click();
  await expect(page).toHaveURL(/\/ingresar/);
  expect(errors).toEqual([]);
});

/** La pista de la portada: con movimiento reducido no arranca sola; el botón la controla. */
test("La pista de la portada respeta el movimiento reducido y se puede pausar", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/conoce");
  const pista = page.getByRole("img", { name: /Pista de Rescue Line/ });
  await expect(pista).toBeVisible();
  const lecturas = page.getByRole("list", { name: "Lecturas de los cinco sensores de reflectancia" });
  await expect(lecturas.getByRole("listitem")).toHaveCount(5);
  const leer = () => lecturas.innerText();

  const quieta = await leer();
  await page.waitForTimeout(600);
  expect(await leer()).toBe(quieta);

  await page.getByRole("button", { name: "Reproducir" }).click();
  await expect.poll(leer, { timeout: 5_000 }).not.toBe(quieta);
  await page.getByRole("button", { name: "Pausar" }).click();
  const pausada = await leer();
  await page.waitForTimeout(600);
  expect(await leer()).toBe(pausada);
});

/** Cierre: las dos puertas llevan a la entrada de cada tipo de cuenta. */
test("Las puertas del cierre llevan a la entrada de estudiante y de coach", async ({ page }) => {
  await page.goto("/conoce");
  const puertas = page.getByRole("navigation", { name: "Tipo de cuenta" });
  await expect(puertas.getByRole("link", { name: /Soy estudiante/ })).toHaveAttribute("href", "/ingresar/estudiante");
  await expect(puertas.getByRole("link", { name: /Soy coach/ })).toHaveAttribute("href", "/ingresar/coach");
});
