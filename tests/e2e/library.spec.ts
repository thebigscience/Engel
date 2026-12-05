import { expect, test, type Page } from "@playwright/test";

/** Biblioteca de componentes: navegación, búsqueda y fichas con citas. */
function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  return errors;
}

async function noHorizontalScroll(page: Page, where: string) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), where).toBe(true);
}

test("Biblioteca: buscar por señal, abrir la ficha y ver de dónde sale cada dato", async ({ page }, info) => {
  const errors = trackErrors(page);
  await page.goto("/biblioteca");
  await expect(page.getByRole("heading", { level: 1, name: "Componentes con su hoja de datos" })).toBeVisible();
  await expect(page.getByText("6 fichas")).toBeVisible();
  await noHorizontalScroll(page, "listado");
  await page.screenshot({ scale: "css", fullPage: true, path: `docs/evidencia/${info.project.name}-biblioteca.png` });

  // Espera la hidratación: la búsqueda filtra al escribir.
  await expect(async () => {
    await page.getByLabel("Buscar componente").fill("sda");
    await expect(page.getByText("1 de 6 fichas")).toBeVisible({ timeout: 1000 });
  }).toPass();
  await page.getByRole("link", { name: "TCS34725" }).click();
  await expect(page).toHaveURL(/\/biblioteca\/tcs34725$/);
  await expect(page.getByRole("heading", { level: 1, name: "TCS34725" })).toBeVisible();
  const address = page.getByRole("row").filter({ has: page.getByRole("rowheader", { name: "Dirección I²C" }) });
  await expect(address).toContainText("0x29");
  await expect(address).toContainText("Available options");
  await expect(page.getByRole("link", { name: /TCS3472 Color Light-to-Digital Converter/ })).toHaveAttribute("target", "_blank");

  // Sin resultados: estado vacío con salida.
  await page.goto("/biblioteca");
  await expect(async () => {
    await page.getByLabel("Buscar componente").fill("servo");
    await expect(page.getByText("Ninguna ficha coincide")).toBeVisible({ timeout: 1000 });
  }).toPass();
  await page.getByRole("button", { name: "Ver todas las fichas" }).click();
  await expect(page.getByText("6 fichas")).toBeVisible();
  expect(errors).toEqual([]);
});

test("Biblioteca: el TB6612FNG muestra su tabla de verdad y precauciones", async ({ page }, info) => {
  const errors = trackErrors(page);
  await page.goto("/biblioteca/tb6612fng");
  await expect(page.getByRole("heading", { level: 1, name: "TB6612FNG" })).toBeVisible();
  const truth = page.getByRole("table", { name: "Tabla de verdad del TB6612FNG" });
  await expect(truth.getByRole("row")).toHaveCount(8);
  await expect(truth).toContainText("Horario (CW)");
  await expect(page.getByRole("heading", { name: "Antes de conectarlo" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Consulta en la hoja de datos" })).toBeVisible();
  await page.getByRole("link", { name: "Laboratorio de PWM" }).click();
  await expect(page).toHaveURL(/\/labs\/pwm$/);
  await page.goto("/biblioteca/tb6612fng");
  await noHorizontalScroll(page, "ficha TB6612FNG");
  await page.screenshot({ scale: "css", fullPage: true, path: `docs/evidencia/${info.project.name}-biblioteca-tb6612.png` });
  expect(errors).toEqual([]);
});

test("Biblioteca: está en la navegación principal", async ({ page }) => {
  await page.goto("/");
  const menu = page.getByRole("button", { name: "Abrir menú" });
  if (await menu.isVisible()) await menu.click();
  const sidebar = page.getByRole("complementary", { name: "Navegación principal" });
  await sidebar.getByRole("link", { name: "Biblioteca", exact: true }).click();
  await expect(page).toHaveURL(/\/biblioteca$/);
  if (await menu.isVisible()) await menu.click();
  await expect(sidebar.getByRole("link", { name: "Biblioteca", exact: true })).toHaveAttribute("aria-current", "page");
});
