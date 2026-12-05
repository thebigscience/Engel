import { expect, test, type Page } from "@playwright/test";
import { evidence } from "./evidence";

/** Recorridos de las lecciones con interactivos de diseño: se resuelve cada paso bloqueado. */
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

const next = (page: Page) => page.getByRole("button", { name: /^Siguiente: / });
const check = (page: Page) => page.getByRole("button", { name: "Comprobar", exact: true });

/** En el servidor de desarrollo la insignia de Next.js tapa la esquina inferior izquierda en móvil. */
async function clickCentered(locator: ReturnType<Page["getByRole"]>) {
  await locator.evaluate((el) => el.scrollIntoView({ block: "center" }));
  await locator.click({ timeout: 2000 });
}
const shot = (page: Page, project: string, name: string) =>
  evidence(page, `docs/evidencia/${project}-${name}.png`, { scale: "css", fullPage: true });

/** Escribe en un campo y repite hasta que la interfaz hidratada lo refleje. */
async function fillStable(page: Page, label: string | RegExp, value: string) {
  const field = page.getByLabel(label);
  await expect(async () => {
    await field.fill(value);
    await expect(field).toHaveValue(value, { timeout: 500 });
  }).toPass();
}

async function answerNumeric(page: Page, prompt: RegExp, value: string) {
  await fillStable(page, prompt, value);
  await clickCentered(check(page));
  await expect(page.getByText(/^Correcto/).first()).toBeVisible();
}

async function answerChoice(page: Page, option: string) {
  await expect(async () => {
    await page.getByLabel(option).check();
    await clickCentered(check(page));
    await expect(page.getByText(/^Correcto/).first()).toBeVisible({ timeout: 1000 });
  }).toPass();
}

async function predict(page: Page, option: string) {
  await expect(async () => {
    await page.getByLabel(option, { exact: true }).check();
    await page.getByRole("button", { name: "Guardar predicción" }).click();
    await expect(page.getByText(/Tu predicción:/)).toBeVisible({ timeout: 1000 });
  }).toPass();
}

test("PWM: predicción, límite de analogWrite y cálculo inverso", async ({ page }, info) => {
  const errors = trackErrors(page);
  await page.goto("/lecciones/eng-pwm");
  await expect(page.getByRole("heading", { level: 1, name: /PWM/ })).toBeVisible();
  await next(page).click();
  await noHorizontalScroll(page, "pwm: fórmula");
  await next(page).click();
  await predict(page, "Se queda igual");
  await next(page).click();

  await expect(next(page)).toBeDisabled();
  await fillStable(page, /Valor de analogWrite.*valor exacto/, "255");
  await page.getByRole("button", { name: "Comprobar valor" }).click();
  await expect(page.getByText("Todavía no: ajusta el valor")).toBeVisible();
  await fillStable(page, /Valor de analogWrite.*valor exacto/, "207");
  await expect(page.getByText("6.007 V")).toBeVisible();
  await page.getByRole("button", { name: "Comprobar valor" }).click();
  await expect(page.getByText("Valor correcto.")).toBeVisible();
  await answerNumeric(page, /batería de 12 V/, "127");
  await expect(next(page)).toBeEnabled();
  await noHorizontalScroll(page, "pwm-diseno");
  await shot(page, info.project.name, "pwm-diseno");
  expect(errors).toEqual([]);
});

test("Ultrasonido: tiempo de vuelo, efecto de la temperatura y calibración", async ({ page }, info) => {
  const errors = trackErrors(page);
  await page.goto("/lecciones/eng-ultrasonido");
  await next(page).click();
  await noHorizontalScroll(page, "ultrasonido: fórmula");
  await answerNumeric(page, /el eco dura 1 000 µs/, "17.17");
  await next(page).click();

  await predict(page, "Menor que 100 cm");
  await answerNumeric(page, /K = 58.24 µs\/cm \(20 °C\)/, "97.42");
  const k = /Constante K del programa.*valor exacto/;
  await fillStable(page, k, "58");
  await page.getByRole("button", { name: "Comprobar calibración" }).click();
  await expect(page.getByText("Todavía no: el error supera")).toBeVisible();
  await fillStable(page, k, "57.25");
  await page.getByRole("button", { name: "Comprobar calibración" }).click();
  await expect(page.getByText("Calibración correcta.")).toBeVisible();
  await expect(next(page)).toBeEnabled();
  await noHorizontalScroll(page, "ultrasonido-calibracion");
  await shot(page, info.project.name, "ultrasonido-calibracion");
  expect(errors).toEqual([]);
});

test("Engranajes: una etapa no basta; dos etapas cumplen velocidad y par", async ({ page }, info) => {
  const errors = trackErrors(page);
  await page.goto("/lecciones/eng-engranajes");
  await next(page).click();
  await noHorizontalScroll(page, "engranajes: fórmula y ejemplo");
  await next(page).click();
  await expect(next(page)).toBeDisabled();

  const tren = page.getByRole("button", { name: "Comprobar tren" });
  await expect(async () => {
    await page.getByLabel("Conductor (en el eje que gira primero)").first().selectOption("10");
    await page.getByLabel("Conducido").first().selectOption("60");
    await expect(page.getByText("6.00 : 1")).toBeVisible({ timeout: 500 });
  }).toPass();
  await tren.click();
  await expect(page.getByText(/Requisitos: 0.30–0.50 m\/s/)).toBeVisible();

  await page.getByRole("button", { name: "Agregar etapa" }).click();
  await page.getByLabel("Conductor (en el eje que gira primero)").nth(1).selectOption("10");
  await page.getByLabel("Conducido").nth(1).selectOption("40");
  await expect(page.getByText("24.00 : 1")).toBeVisible();
  await tren.click();
  await expect(page.getByText("Diseño correcto.")).toBeVisible();
  await expect(next(page)).toBeEnabled();
  await noHorizontalScroll(page, "engranajes-diseno");
  await shot(page, info.project.name, "engranajes-diseno");
  expect(errors).toEqual([]);
});

test("Robot diferencial: cinemática inversa y cuarto de vuelta", async ({ page }, info) => {
  const errors = trackErrors(page);
  await page.goto("/lecciones/eng-robot-diferencial");
  await next(page).click();
  await noHorizontalScroll(page, "diferencial: fórmula");
  await answerChoice(page, "Gira en su lugar hacia la derecha");
  await next(page).click();

  await answerNumeric(page, /v = 0.2 m\/s y ω = 1 rad\/s/, "0.275");
  await fillStable(page, "Rueda izquierda vL, valor exacto en m/s", "0.28");
  await fillStable(page, "Rueda derecha vR, valor exacto en m/s", "0.19");
  await page.getByRole("button", { name: "Comprobar movimiento" }).click();
  await expect(page.getByText("Movimiento correcto.")).toBeVisible();
  await expect(next(page)).toBeEnabled();
  await noHorizontalScroll(page, "diferencial-arco");
  await shot(page, info.project.name, "diferencial-arco");
  expect(errors).toEqual([]);
});
