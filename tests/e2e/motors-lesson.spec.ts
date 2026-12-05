import { expect, test, type Page } from "@playwright/test";
import { evidence } from "./evidence";

/** Line 4 · Motores: puente H a mano, TB6612FNG, corriente de arranque y diagnóstico. */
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
const checkBridge = (page: Page) => page.getByRole("button", { name: "Comprobar puente" });

async function clickCentered(locator: ReturnType<Page["getByRole"]>) {
  await locator.evaluate((el) => el.scrollIntoView({ block: "center" }));
  await locator.click({ timeout: 2000 });
}

async function fillStable(page: Page, label: string | RegExp, value: string) {
  const field = page.getByLabel(label);
  await expect(async () => {
    await field.fill(value);
    await expect(field).toHaveValue(value, { timeout: 500 });
  }).toPass();
}

/** Escribe el valor y pulsa el «Comprobar» de su propio formulario (puede haber otra pregunta en el paso). */
async function answerNumeric(page: Page, prompt: RegExp, value: string) {
  await fillStable(page, prompt, value);
  const form = page.getByLabel(prompt).locator("xpath=ancestor::form[1]");
  await clickCentered(form.getByRole("button", { name: "Comprobar", exact: true }));
  await expect(form.getByText(/^Correcto/).first()).toBeVisible();
}

/** Marca la opción y pulsa el «Comprobar» de su propia pregunta (puede haber dos en el paso). */
async function answerChoice(page: Page, option: string) {
  const input = page.getByLabel(option, { exact: true });
  const block = input.locator("xpath=ancestor::*[.//button[normalize-space()='Comprobar']][1]");
  await expect(async () => {
    await input.check();
    await clickCentered(block.getByRole("button", { name: "Comprobar", exact: true }));
    await expect(block.getByText(/^Correcto/).first()).toBeVisible({ timeout: 1000 });
  }).toPass();
}

/** Pone la lista en el orden pedido subiendo cada elemento hasta su lugar. */
async function sortList(page: Page, order: string[]) {
  const current = () => page.getByRole("button", { name: /^Subir: / }).evaluateAll((els) => els.map((e) => e.getAttribute("aria-label")!.replace(/^Subir: /, "")));
  for (let i = 0; i < order.length; i++) {
    let pos = (await current()).indexOf(order[i]!);
    while (pos > i) {
      await clickCentered(page.getByRole("button", { name: `Subir: ${order[i]}`, exact: true }));
      pos -= 1;
    }
  }
  expect(await current()).toEqual(order);
}

test("Line 4: puente H, TB6612FNG, corriente de arranque y prueba de motor", async ({ page }, info) => {
  test.setTimeout(90_000);
  const errors = trackErrors(page);
  await page.goto("/lecciones/eng-motores");
  await expect(page.getByRole("heading", { level: 1, name: "Motores: puente H, driver y diagnóstico" })).toBeVisible();
  await next(page).click();

  // Predicción y puente a mano.
  await expect(async () => {
    await page.getByLabel("Se hace un corto entre VM y GND", { exact: true }).check();
    await page.getByRole("button", { name: "Guardar predicción" }).click();
    await expect(page.getByText(/Tu predicción:/)).toBeVisible({ timeout: 1000 });
  }).toPass();
  await expect(next(page)).toBeDisabled();

  const reversa = page.getByRole("region", { name: /^Cierra los interruptores necesarios/ });
  await reversa.getByLabel("Alto de OUT1 (a VM)").check();
  await reversa.getByLabel("Bajo de OUT2 (a GND)").check();
  await clickCentered(reversa.getByRole("button", { name: "Comprobar puente" }));
  await expect(page.getByText(/Todavía no: El motor gira, pero en el sentido contrario/)).toBeVisible();
  await reversa.getByLabel("Alto de OUT1 (a VM)").uncheck();
  await reversa.getByLabel("Bajo de OUT2 (a GND)").uncheck();
  await reversa.getByLabel("Bajo de OUT1 (a GND)").check();
  await reversa.getByLabel("Alto de OUT2 (a VM)").check();
  await clickCentered(reversa.getByRole("button", { name: "Comprobar puente" }));
  await expect(reversa.getByRole("status")).toHaveText("Puente correcto.");

  const freno = page.getByRole("region", { name: /^Ahora haz que el motor frene/ });
  await freno.getByLabel("Bajo de OUT1 (a GND)").check();
  await freno.getByLabel("Bajo de OUT2 (a GND)").check();
  await clickCentered(freno.getByRole("button", { name: "Comprobar puente" }));
  await expect(freno.getByRole("status")).toHaveText("Puente correcto.");
  await expect(next(page)).toBeEnabled();
  await noHorizontalScroll(page, "motores: puente");
  await evidence(page, `docs/evidencia/${info.project.name}-motores-puente.png`, { scale: "css", fullPage: true });
  await clickCentered(next(page));

  // Tabla del driver y meta con promedio.
  const pairs: [string, string][] = [
    ["IN1 = H, IN2 = L, PWM = H, STBY = H", "Gira horario (CW): OUT1 = H, OUT2 = L"],
    ["IN1 = H, IN2 = H, STBY = H", "Freno corto: OUT1 = OUT2 = L"],
    ["IN1 = L, IN2 = L, PWM = H, STBY = H", "Paro: salidas en alta impedancia"],
    ["STBY = L", "Standby: todo apagado"],
  ];
  await expect(async () => {
    for (const [left, right] of pairs) {
      await clickCentered(page.getByRole("list", { name: "Elementos" }).getByRole("button", { name: new RegExp(`^${left.replace(/[=,()]/g, ".")}`) }));
      await clickCentered(page.getByRole("list", { name: "Parejas" }).getByRole("button", { name: right }));
    }
    await clickCentered(page.getByRole("button", { name: "Comprobar parejas" }));
    await expect(page.getByText(/^Correcto\. Fíjate en la diferencia/)).toBeVisible({ timeout: 1000 });
  }).toPass();

  const driver = page.getByRole("region", { name: /^Con una batería de 7\.4 V/ });
  await driver.getByLabel("AIN2").selectOption("H");
  await driver.getByLabel("Ciclo de trabajo en PWMA, valor exacto en %").fill("50");
  await clickCentered(checkBridge(page));
  await expect(driver.getByRole("status")).toHaveText(/Todavía no: STBY está en bajo/);
  await driver.getByLabel("STBY").selectOption("H");
  await clickCentered(checkBridge(page));
  await expect(driver.getByRole("status")).toHaveText("Puente correcto.");
  await expect(driver.getByText("Promedio en el motor: -3.7 V.", { exact: false })).toBeVisible();
  await noHorizontalScroll(page, "motores: driver");
  await evidence(page, `docs/evidencia/${info.project.name}-motores-driver.png`, { scale: "css", fullPage: true });
  await clickCentered(next(page));

  // Corriente de arranque: primero el error de dividir al revés.
  await fillStable(page, /3\.0 Ω entre terminales/, "0.405");
  await clickCentered(page.getByLabel(/3\.0 Ω entre terminales/).locator("xpath=ancestor::form[1]").getByRole("button", { name: "Comprobar", exact: true }));
  await expect(page.getByText("Dividiste al revés: I = V / R.")).toBeVisible();
  await answerNumeric(page, /3\.0 Ω entre terminales/, "2.47");
  await noHorizontalScroll(page, "motores: corriente");
  await clickCentered(next(page));

  // Prueba de motor y diagnóstico.
  await sortList(page, [
    "Levanta el robot para que las ruedas no toquen la mesa",
    "Revisa con el multímetro que el GND del Arduino, del driver y de la batería estén unidos",
    "Pon STBY en alto",
    "Prueba un sentido con PWM bajo durante un segundo",
    "Frena y prueba el otro sentido",
    "Sube el PWM poco a poco y anota el valor con el que empieza a girar",
  ]);
  await clickCentered(page.getByRole("button", { name: "Comprobar orden" }));
  await expect(page.getByText(/^Correcto: primero la seguridad/)).toBeVisible();
  await answerChoice(page, "El driver está en standby");
  await answerChoice(page, "Alimentar VM desde la batería de motores y unir los GND");
  await noHorizontalScroll(page, "motores: diagnóstico");
  await clickCentered(next(page));

  // Comprueba.
  await answerNumeric(page, /analogWrite\(PWMA, 153\)/, "4.44");
  await answerChoice(page, "IN1 = IN2 = H (freno corto)");
  expect(errors).toEqual([]);
});
