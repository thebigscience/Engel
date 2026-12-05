import { expect, test, type Page } from "@playwright/test";

/** Kids 4 (ruedas) y Kids 5 (sensor de línea): interactivos manipulables evaluados por el modelo. */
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

const next = (page: Page) => page.getByRole("button", { name: "Siguiente", exact: true });
const shot = (page: Page, project: string, name: string) =>
  page.screenshot({ scale: "css", fullPage: true, path: `docs/evidencia/${project}-${name}.png` });

/** En el servidor de desarrollo la insignia de Next.js tapa la esquina inferior izquierda en móvil. */
async function clickCentered(locator: ReturnType<Page["getByRole"]>) {
  await locator.evaluate((el) => el.scrollIntoView({ block: "center" }));
  await locator.click({ timeout: 2000 });
}

async function predict(page: Page, option: string) {
  await expect(async () => {
    await page.getByLabel(option, { exact: true }).check();
    await page.getByRole("button", { name: "Guardar predicción" }).click();
    await expect(page.getByText(/Tu predicción:/)).toBeVisible({ timeout: 1000 });
  }).toPass();
}

/** Elige la velocidad de cada rueda (repite hasta que la interfaz hidratada la marque) y pulsa Probar. */
async function drive(page: Page, left: string, right: string) {
  const pick = (side: string, level: string) => page.getByRole("group", { name: side }).getByRole("button", { name: level, exact: true });
  await expect(async () => {
    await clickCentered(pick("Rueda izquierda", left));
    await clickCentered(pick("Rueda derecha", right));
    await expect(pick("Rueda izquierda", left)).toHaveAttribute("aria-pressed", "true", { timeout: 500 });
    await expect(pick("Rueda derecha", right)).toHaveAttribute("aria-pressed", "true", { timeout: 500 });
  }).toPass();
  await clickCentered(page.getByRole("button", { name: "Probar", exact: true }));
}

test("Kids 4: ir derecho, curvar y girar en su lugar eligiendo cada rueda", async ({ page }, info) => {
  const errors = trackErrors(page);
  await page.goto("/lecciones/kids-ruedas");
  await expect(page.getByRole("heading", { level: 1, name: "Ruedas que deciden" })).toBeVisible();
  await next(page).click();
  await next(page).click();

  // Derecho: una combinación equivocada da retroalimentación y no desbloquea.
  await expect(next(page)).toBeDisabled();
  await drive(page, "Adelante rápido", "Adelante");
  await expect(page.getByText("Chispa hace una curva hacia la derecha. Esa no es la misión")).toBeVisible();
  await expect(next(page)).toBeDisabled();
  await drive(page, "Adelante", "Adelante");
  await expect(page.getByText("¡Lo lograste! Chispa va derecho hacia adelante.")).toBeVisible();
  await noHorizontalScroll(page, "ruedas: derecho");
  await clickCentered(next(page));

  // Curva: primero se predice, luego se comprueba.
  await predict(page, "Hacia la derecha");
  await drive(page, "Adelante rápido", "Adelante");
  await expect(page.getByText("¡Lo lograste! Chispa hace una curva hacia la derecha.")).toBeVisible();
  await shot(page, info.project.name, "kids-ruedas-curva");
  await clickCentered(next(page));

  // Girar en su lugar.
  await drive(page, "Atrás", "Adelante");
  await expect(page.getByText("¡Lo lograste! Chispa gira en su lugar hacia la izquierda.")).toBeVisible();
  await expect(next(page)).toBeEnabled();
  expect(errors).toEqual([]);
});

test("Kids 5: medir el tapete y elegir el umbral que separa la línea del piso", async ({ page }, info) => {
  const errors = trackErrors(page);
  await page.goto("/lecciones/kids-sensores");
  await expect(page.getByRole("heading", { level: 1, name: "Ojos para la línea" })).toBeVisible();
  await next(page).click();
  await predict(page, "El piso blanco");
  await clickCentered(next(page));

  const sensor = page.getByLabel("Mueve el sensor sobre el tapete");
  const threshold = page.getByLabel(/^Umbral:/);
  await expect(async () => {
    await sensor.fill("7.5");
    await expect(page.getByText(/Lee\s*45/)).toBeVisible({ timeout: 500 });
  }).toPass();
  await sensor.fill("16");
  await expect(page.getByText(/Lee\s*85/)).toBeVisible();

  // Umbral bajo: la mancha gris se confunde con la línea.
  await threshold.fill("20");
  await clickCentered(page.getByRole("button", { name: "Probar umbral" }));
  await expect(page.getByText("Mancha gris: Chispa dice «línea» · se equivoca")).toBeVisible();
  await expect(next(page)).toBeDisabled();

  await threshold.fill("65");
  await expect(page.getByText("Umbral: más oscuro que 65 es línea")).toBeVisible();
  await clickCentered(page.getByRole("button", { name: "Probar umbral" }));
  await expect(page.getByText("¡Lo lograste! Solo la cinta negra cuenta como línea.")).toBeVisible();
  await expect(next(page)).toBeEnabled();
  await noHorizontalScroll(page, "sensor: umbral");
  await shot(page, info.project.name, "kids-sensor-umbral");
  expect(errors).toEqual([]);
});
