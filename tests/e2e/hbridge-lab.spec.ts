import { expect, test, type Page } from "@playwright/test";
import { evidence } from "./evidence";

/** Laboratorio del puente H: interruptores, corto y el TB6612FNG contra su tabla. */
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

const readout = (page: Page, label: string) => page.locator("dl div").filter({ has: page.getByText(label, { exact: true }) }).locator("dd");

test("Puente H: diagonales, freno y corto con cuatro interruptores", async ({ page }, info) => {
  const errors = trackErrors(page);
  await page.goto("/labs/puente-h");
  await expect(page.getByRole("heading", { level: 1, name: "Puente H y driver de motores" })).toBeVisible();
  const volts = readout(page, "Voltaje en el motor (OUT1 − OUT2)");
  await expect(volts).toHaveText("+6.0 V");

  // Espera la hidratación: abrir el alto de OUT1 deja el motor libre.
  await expect(async () => {
    await page.getByLabel("Alto de OUT1 (a VM)").setChecked(false);
    await expect(volts).toHaveText("Sin definir (salida libre)", { timeout: 1000 });
  }).toPass();
  await page.getByLabel("Bajo de OUT1 (a GND)").check();
  await expect(page.getByText("Freno: terminales unidas a GND")).toBeVisible();
  await expect(volts).toHaveText("0.0 V");

  await page.getByLabel("Bajo de OUT1 (a GND)").uncheck();
  await page.getByLabel("Bajo de OUT2 (a GND)").uncheck();
  await page.getByLabel("Bajo de OUT1 (a GND)").check();
  await page.getByLabel("Alto de OUT2 (a VM)").check();
  await expect(volts).toHaveText("-6.0 V");

  await page.getByLabel("Bajo de OUT2 (a GND)").check();
  await expect(page.getByText("Corto: VM unido a GND")).toBeVisible();
  await expect(page.getByRole("img", { name: /Corto: VM unido a GND/ })).toBeVisible();
  await noHorizontalScroll(page, "puente H, corto");
  await evidence(page, `docs/evidencia/${info.project.name}-lab-puente-h-corto.png`, { scale: "css", fullPage: true });
  expect(errors).toEqual([]);
});

test("Puente H: el TB6612FNG sigue su tabla de verdad y promedia con PWM", async ({ page }, info) => {
  const errors = trackErrors(page);
  await page.goto("/labs/puente-h");
  await expect(async () => {
    await page.getByLabel("Un canal del driver TB6612FNG").check();
    await expect(page.getByLabel("AIN1")).toBeVisible({ timeout: 1000 });
  }).toPass();
  const table = page.getByRole("table", { name: /Tabla de la hoja de datos del TB6612FNG/ });
  await expect(table.locator('tr[aria-current="true"]')).toContainText("Horario (CW)");
  await expect(readout(page, "Modo en la hoja")).toHaveText("Horario (CW)");

  // PWM al 25 %: alterna marcha y freno corto; promedio D·VM.
  await page.getByLabel("Ciclo de trabajo en PWMA, valor exacto en %").fill("25");
  await expect(readout(page, "Promedio con PWM")).toHaveText("+1.5 V");
  await page.getByLabel("Instante que se dibuja").selectOption("L");
  await expect(table.locator('tr[aria-current="true"]')).toContainText("Freno corto");
  await expect(page.getByRole("img", { name: /3 periodos de PWM al 25 %/ })).toBeVisible();
  await noHorizontalScroll(page, "puente H, TB6612FNG");
  await evidence(page, `docs/evidencia/${info.project.name}-lab-puente-h-tb6612.png`, { scale: "css", fullPage: true });

  // La combinación que la hoja no lista.
  await page.getByLabel("AIN1").selectOption("L");
  await expect(page.getByText("Combinación no listada")).toBeVisible();
  await expect(table.locator('tr[aria-current="true"]')).toHaveCount(0);

  // Standby.
  await page.getByLabel("STBY").selectOption("L");
  await expect(readout(page, "Modo en la hoja")).toHaveText("Standby");
  expect(errors).toEqual([]);
});
