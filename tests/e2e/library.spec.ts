import { expect, test, type Page } from "@playwright/test";
import { evidence } from "./evidence";

/** Atlas de componentes: navegación, búsqueda, capa educativa y fichas con citas. */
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

test("Atlas: buscar por señal, abrir la ficha y ver de dónde sale cada dato", async ({ page }, info) => {
  const errors = trackErrors(page);
  await page.goto("/biblioteca");
  await expect(page.getByRole("heading", { level: 1, name: "Componentes con su hoja de datos" })).toBeVisible();
  await expect(page.getByText("6 fichas")).toBeVisible();
  await noHorizontalScroll(page, "listado");
  await evidence(page, `docs/evidencia/${info.project.name}-biblioteca.png`, { scale: "css", fullPage: true });

  // Espera la hidratación: la búsqueda filtra al escribir.
  await expect(async () => {
    await page.getByLabel("Buscar componente").fill("sda");
    await expect(page.getByText("1 de 6 fichas")).toBeVisible({ timeout: 1000 });
  }).toPass();
  await page.getByRole("link", { name: "TCS34725" }).click();
  await expect(page).toHaveURL(/\/biblioteca\/tcs34725$/);
  await expect(page.getByRole("heading", { level: 1, name: "TCS34725" })).toBeVisible();
  // Capa educativa antes de la ficha técnica: funcionamiento, partes, conexión, programa y errores.
  for (const h of ["Cómo funciona", "Partes", "Conexión de ejemplo", "Programa de prueba", "Calibración y errores frecuentes", "Ficha técnica"]) {
    await expect(page.getByRole("heading", { level: 2, name: h })).toBeVisible();
  }
  await expect(page.getByRole("heading", { name: "Dónde lo aprendes" })).toBeVisible();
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

test("Atlas: el TB6612FNG muestra su tabla de verdad y precauciones", async ({ page }, info) => {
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
  await evidence(page, `docs/evidencia/${info.project.name}-biblioteca-tb6612.png`, { scale: "css", fullPage: true });
  expect(errors).toEqual([]);
});

test("Atlas: se llega desde Laboratorio en la navegación principal", async ({ page }) => {
  await page.goto("/?ruta=line");
  const menu = page.getByRole("button", { name: "Abrir menú" });
  if (await menu.isVisible()) await menu.click();
  const sidebar = page.getByRole("complementary", { name: "Navegación principal" });
  await sidebar.getByRole("link", { name: "Laboratorio", exact: true }).click();
  await expect(page).toHaveURL(/\/laboratorio$/);
  await page.getByRole("link", { name: /Atlas de componentes/ }).click();
  await expect(page).toHaveURL(/\/biblioteca$/);
  if (await menu.isVisible()) await menu.click();
  await expect(sidebar.getByRole("link", { name: "Laboratorio", exact: true })).toHaveAttribute("aria-current", "page");
});
