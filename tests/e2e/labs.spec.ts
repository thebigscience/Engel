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
