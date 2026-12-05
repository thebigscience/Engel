import { expect, test, type Page } from "@playwright/test";
import { evidence } from "./evidence";

function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  return errors;
}

/** Escribe un valor exacto y reintenta hasta que la interfaz (ya hidratada) lo refleje. */
async function setExact(page: Page, label: RegExp, value: string, expectText: RegExp) {
  await expect(async () => {
    await page.getByLabel(label).fill(value);
    await expect(page.getByText(expectText).first()).toBeVisible({ timeout: 1000 });
  }).toPass();
}

test("Laboratorios interactivos calculan con el modelo", async ({ page }, info) => {
  const errors = trackErrors(page);
  const p = info.project.name;

  await page.goto("/labs?area=electronica");
  await page.getByRole("link", { name: "Abrir laboratorio" }).first().click();
  await expect(page).toHaveURL(/\/labs\/ohm-divisor$/);
  await expect(page.getByText("2.500 V").first()).toBeVisible();
  // R1 = 10 kΩ, R2 = 30 kΩ, 5 V → 3.75 V
  await setExact(page, /R2 \(abajo\), valor exacto/, "30", /^3\.750 V$/);
  await page.getByLabel("Conectar una carga RL en paralelo con R2").check();
  await expect(page.getByText(/La carga bajó Vout/)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  await evidence(page, `docs/evidencia/${p}-lab-divisor.png`, { scale: "css", fullPage: true });

  await page.goto("/labs/pwm");
  await setExact(page, /Ciclo de trabajo, valor exacto/, "25", /^1\.250 V$/);

  await page.goto("/labs/ultrasonido");
  await setExact(page, /Distancia real al objeto, valor exacto/, "450", /Fuera del rango del HC-SR04/);

  await page.goto("/labs/engranajes");
  await expect(page.getByText("3.000 : 1")).toBeVisible();
  await expect(async () => {
    await page.getByRole("button", { name: "Agregar etapa" }).click();
    await expect(page.getByText("Etapa 2")).toBeVisible({ timeout: 1000 });
  }).toPass();
  await expect(page.getByText("6.000 : 1")).toBeVisible();

  await page.goto("/labs/diferencial");
  await setExact(page, /Rueda izquierda vL, valor exacto/, "0.3", /Recta \(infinito\)/);
  await evidence(page, `docs/evidencia/${p}-lab-diferencial.png`, { scale: "css", fullPage: true });
  expect(errors).toEqual([]);
});

/**
 * Tracción y chasis: el veredicto cambia con la física (agarre, torque y vuelco), no con un texto
 * fijo. Valores de referencia en tests/unit/chassis.test.ts.
 */
test("Tracción y chasis: sube, patina o vuelca según el chasis", async ({ page }, info) => {
  const errors = trackErrors(page);
  await page.goto("/labs");
  await page.locator('a[href="/labs/traccion"]').first().click();
  await expect(page).toHaveURL(/\/labs\/traccion$/);
  const verdict = page.getByRole("region", { name: "Resultados" }).locator(".badge");

  await setExact(page, /Pendiente de la rampa, valor exacto/, "5", /^Sube$/);
  // Pista resbalosa: el motor alcanza, el agarre no.
  await setExact(page, /Fricción rueda–pista μ, valor exacto/, "0.2", /^Las ruedas patinan$/);
  await setExact(page, /Fricción rueda–pista μ, valor exacto/, "1", /^Sube$/);
  // Centro de masa alto y atrás: arctan(1/12) = 4.76°, menor que 5°.
  await setExact(page, /Centro de masa: distancia al eje trasero, valor exacto/, "1", /^Sube$|^Se levanta/);
  await setExact(page, /Centro de masa: altura, valor exacto/, "12", /^Se levanta la rueda loca y vuelca$/);
  await expect(verdict).toHaveText(/vuelca/);
  await expect(page.getByText("0 N: se despega")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  await evidence(page, `docs/evidencia/${info.project.name}-lab-traccion.png`, { scale: "css", fullPage: false });
  expect(errors).toEqual([]);
});
