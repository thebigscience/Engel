import { expect, test, type Page } from "@playwright/test";
import { evidence } from "./evidence";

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
  evidence(page, `docs/evidencia/${project}-${name}.png`, { scale: "css", fullPage: true });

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
  await expect(page.getByText("Tu robot hace una curva hacia la derecha. Esa no es la misión")).toBeVisible();
  await expect(next(page)).toBeDisabled();
  await drive(page, "Adelante", "Adelante");
  await expect(page.getByText("¡Lo lograste! Tu robot va derecho hacia adelante.")).toBeVisible();
  await noHorizontalScroll(page, "ruedas: derecho");
  await clickCentered(next(page));

  // Curva: primero se predice, luego se comprueba.
  await predict(page, "Hacia la derecha");
  await drive(page, "Adelante rápido", "Adelante");
  await expect(page.getByText("¡Lo lograste! Tu robot hace una curva hacia la derecha.")).toBeVisible();
  await shot(page, info.project.name, "kids-ruedas-curva");
  await clickCentered(next(page));

  // Girar en su lugar.
  await drive(page, "Atrás", "Adelante");
  await expect(page.getByText("¡Lo lograste! Tu robot gira en su lugar hacia la izquierda.")).toBeVisible();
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
  await expect(page.getByText("Mancha gris: tu robot dice «línea» · se equivoca")).toBeVisible();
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

/** Agrega bloques de la paleta del semáforo, en orden. */
async function addBlocks(page: Page, labels: string[]) {
  const palette = page.getByRole("group", { name: /Bloques disponibles/ });
  for (const label of labels) await clickCentered(palette.getByRole("button", { name: label, exact: true }));
}

async function answerChoiceKids(page: Page, prompt: RegExp, option: RegExp) {
  const form = page.getByRole("group", { name: prompt });
  await expect(async () => {
    // En Kids la opción se califica al elegirla: no hay botón «Comprobar».
    await form.getByRole("radio", { name: option }).check();
    await expect(form.getByText("¡Logrado!")).toBeVisible({ timeout: 1000 });
  }).toPass();
}

test("Kids 3: pines de entrada y salida, y un semáforo con el botón del peatón", async ({ page }, info) => {
  test.setTimeout(90_000);
  const errors = trackErrors(page);
  await page.goto("/lecciones/kids-arduino-semaforo");
  await expect(page.getByRole("heading", { level: 1, name: "El semáforo de tu robot" })).toBeVisible();
  await next(page).click();
  await next(page).click();

  // Pines: unir cada pieza con lo que hace su pin.
  const pairs: [string, string][] = [
    ["LED", "Salida: el Arduino le manda dar luz"],
    ["Motor", "Salida: el Arduino le manda girar"],
    ["Botón", "Entrada: el Arduino le pregunta si lo aprietan"],
    ["Sensor", "Entrada: el Arduino le pregunta qué mide"],
  ];
  await expect(async () => {
    for (const [left, right] of pairs) {
      await clickCentered(page.getByRole("list", { name: "Elementos" }).getByRole("button", { name: new RegExp(`^${left}`) }));
      await clickCentered(page.getByRole("list", { name: "Parejas" }).getByRole("button", { name: right }));
    }
    await clickCentered(page.getByRole("button", { name: "Comprobar parejas" }));
    await expect(page.getByText(/Los que hacen algo van en salidas/)).toBeVisible({ timeout: 1000 });
  }).toPass();
  await clickCentered(next(page));

  // Semáforo en ciclo: primero un error (dos luces a la vez), luego el programa correcto.
  await predict(page, "Quedan las dos luces encendidas");
  await expect(next(page)).toBeDisabled();
  await expect(async () => {
    await addBlocks(page, ["Encender verde"]);
    await expect(page.getByRole("list", { name: /Programa: 1 de 14/ })).toBeVisible({ timeout: 500 });
  }).toPass();
  await addBlocks(page, ["Esperar 3 s", "Encender amarillo", "Esperar 1 s", "Apagar verde", "Apagar amarillo", "Encender rojo", "Esperar 3 s", "Apagar rojo"]);
  await clickCentered(page.getByRole("button", { name: "Probar", exact: true }));
  await page.getByRole("button", { name: "Ver el resultado" }).click({ timeout: 1000 }).catch(() => undefined);
  await expect(page.getByText(/^Todavía no: Hubo dos luces encendidas a la vez/)).toBeVisible();
  await expect(next(page)).toBeDisabled();

  await clickCentered(page.getByRole("button", { name: "Borrar todo" }));
  await addBlocks(page, ["Encender verde", "Esperar 3 s", "Apagar verde", "Encender amarillo", "Esperar 1 s", "Apagar amarillo", "Encender rojo", "Esperar 3 s", "Apagar rojo"]);
  await clickCentered(page.getByRole("button", { name: "Probar", exact: true }));
  await expect(page.getByText("¡Funciona! Verde, amarillo y rojo en orden, cada uno el tiempo justo.")).toBeVisible({ timeout: 8000 });
  await expect(page.getByText("Una vuelta del programa: Verde 3 s, Amarillo 1 s, Rojo 3 s.")).toBeVisible();
  await page.getByText("Para curiosos: tus bloques escritos para Arduino").click();
  await expect(page.getByText(/pinMode\(VERDE, OUTPUT\);/)).toBeVisible();
  await noHorizontalScroll(page, "semáforo: ciclo");
  await shot(page, info.project.name, "kids-semaforo-ciclo");
  await clickCentered(next(page));

  // Peatón: el programa anterior ya está; se cambia «Esperar 3 s» por «Esperar el botón».
  await expect(page.getByText("Un peatón aprieta el botón a los 5 s.")).toBeVisible();
  await expect(page.getByRole("list", { name: /Programa: 9 de 14/ })).toBeVisible();
  await clickCentered(page.getByRole("button", { name: "Probar", exact: true }));
  await page.getByRole("button", { name: "Ver el resultado" }).click({ timeout: 1000 }).catch(() => undefined);
  await expect(page.getByText(/^Todavía no: El verde tiene que esperar al botón/)).toBeVisible();
  await expect(async () => {
    await clickCentered(page.getByRole("button", { name: "Quitar bloque 2: Esperar 3 s" }));
    await expect(page.getByRole("list", { name: /Programa: 8 de 14/ })).toBeVisible({ timeout: 500 });
  }).toPass();
  await addBlocks(page, ["Esperar el botón"]);
  await expect(page.getByRole("button", { name: /^Bloque 2: Esperar el botón/ })).toBeVisible();
  await clickCentered(page.getByRole("button", { name: "Probar", exact: true }));
  await expect(page.getByText("¡Funciona! El verde esperó al peatón y luego vino el amarillo y el rojo.")).toBeVisible({ timeout: 8000 });
  await expect(next(page)).toBeEnabled();
  await noHorizontalScroll(page, "semáforo: peatón");
  await shot(page, info.project.name, "kids-semaforo-peaton");
  await clickCentered(next(page));

  // Una pregunta por parte: «Siguiente» lleva a la próxima pregunta del mismo paso.
  await answerChoiceKids(page, /clase de pin enciende/, /^Por un pin de salida/);
  await clickCentered(next(page));
  await answerChoiceKids(page, /Quitas todos los bloques/, /^Cambia tan rápido/);
  await clickCentered(next(page));
  await answerChoiceKids(page, /mientras espera el botón/, /^Lee el pin del botón/);
  await clickCentered(next(page));
  await expect(page.getByText("¡Programaste tu primer Arduino!")).toBeVisible();
  await expect(page.getByText("Con un adulto")).toBeVisible();
  expect(errors).toEqual([]);
});
