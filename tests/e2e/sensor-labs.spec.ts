import { expect, test, type Page } from "@playwright/test";
import { evidence } from "./evidence";

/** Laboratorios de sensores y señales: calibración de reflectancia y osciloscopio. */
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

/** Escribe un valor exacto y reintenta hasta que la interfaz (ya hidratada) lo refleje. */
async function setExact(page: Page, label: RegExp, value: string, expectText: RegExp) {
  await expect(async () => {
    await page.getByLabel(label).fill(value);
    await expect(page.getByText(expectText).first()).toBeVisible({ timeout: 1000 });
  }).toPass();
}

const readout = (page: Page, label: string) => page.locator("dl div").filter({ has: page.getByText(label, { exact: true }) }).locator("dd");

test("Reflectancia: un umbral único falla con sensores distintos; la calibración acierta", async ({ page }, info) => {
  const errors = trackErrors(page);
  await page.goto("/labs/reflectancia");
  await expect(page.getByRole("heading", { level: 1, name: /Sensores de reflectancia/ })).toBeVisible();
  await expect(readout(page, "Sensores que deciden bien")).toHaveText("5 de 5");

  // Espera la hidratación: mover la cinta cambia la lectura «Cinta real».
  await expect(async () => {
    await page.getByLabel(/Posición de la cinta.*valor exacto/).fill("0.1");
    await expect(readout(page, "Cinta real")).toHaveText("+0.1 cm", { timeout: 1000 });
  }).toPass();
  await page.getByLabel(/Posición de la cinta.*valor exacto/).fill("0");
  // Luz ambiente fuerte y sensores muy distintos.
  await page.getByLabel(/Luz infrarroja ambiente, valor exacto/).fill("0.5");
  await page.getByLabel(/Diferencia entre sensores, valor exacto/).fill("50");
  await expect(page.getByLabel(/Diferencia entre sensores, valor exacto/)).toHaveValue("50");
  await page.getByLabel("Calibrado: blanco y negro de cada sensor").check();
  await expect(page.getByText("Mide el blanco y el negro para calibrar.")).toBeVisible();
  await page.getByRole("button", { name: "Medir blanco (barra sobre el piso)" }).click();
  await page.getByRole("button", { name: "Medir negro (barra sobre la cinta)" }).click();
  await expect(readout(page, "Sensores que deciden bien")).toHaveText("5 de 5");
  await expect(readout(page, "Cinta estimada (calibrado)")).toHaveText(/cm$/);
  await noHorizontalScroll(page, "reflectancia");
  await evidence(page, `docs/evidencia/${info.project.name}-lab-reflectancia.png`, { scale: "css", fullPage: true });

  // Cambiar la luz invalida la calibración.
  await setExact(page, /Luz infrarroja ambiente, valor exacto/, "0.2", /la calibración ya no vale/);
  expect(errors).toEqual([]);
});

test("Osciloscopio: disparo, mediciones del PWM y distancia con el eco del HC-SR04", async ({ page }, info) => {
  const errors = trackErrors(page);
  await page.goto("/labs/osciloscopio");
  await expect(page.getByRole("heading", { level: 1, name: "Osciloscopio didáctico" })).toBeVisible();
  await expect(page.getByText("Disparo: estable")).toBeVisible();
  await expect(readout(page, "Vpp")).toHaveText("5.000 V");
  await expect(readout(page, "Frecuencia")).toHaveText(/^4(8|9)\d\.\d Hz$/);

  await setExact(page, /Nivel de disparo, valor exacto/, "6", /^Sin disparo$/);
  await expect(page.getByText(/El nivel de disparo no cruza la señal/)).toBeVisible();
  await setExact(page, /Nivel de disparo, valor exacto/, "2.5", /^Disparo: estable$/);

  await expect(async () => {
    await page.getByLabel("Señal en la punta").selectOption("eco");
    await expect(page.getByText(/Eco ideal:/)).toBeVisible({ timeout: 1000 });
  }).toPass();
  await expect(page.getByText(/d = c·t\/2 = (49|50|51)\.\d cm/)).toBeVisible();
  await noHorizontalScroll(page, "osciloscopio");
  await evidence(page, `docs/evidencia/${info.project.name}-lab-osciloscopio.png`, { scale: "css", fullPage: true });
  expect(errors).toEqual([]);
});
