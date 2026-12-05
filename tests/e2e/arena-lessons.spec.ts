import { expect, test, type Locator, type Page } from "@playwright/test";
import { evidence } from "./evidence";

/** Line 7 (control PD) y Maze 7 (navegación): interactivos que ejecutan los modelos de las arenas. */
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
const shot = (page: Page, project: string, name: string) =>
  evidence(page, `docs/evidencia/${project}-${name}.png`, { scale: "css", fullPage: true });

/** En el servidor de desarrollo la insignia de Next.js tapa la esquina inferior izquierda en móvil. */
async function clickCentered(locator: Locator) {
  await locator.evaluate((el) => el.scrollIntoView({ block: "center" }));
  await locator.click({ timeout: 2000 });
}

/** Ejercicio numérico identificado por su enunciado: puede haber varios «Comprobar» en un paso. */
const exercise = (page: Page, prompt: RegExp) => page.locator("form").filter({ hasText: prompt });

async function answerNumeric(page: Page, prompt: RegExp, value: string) {
  const form = exercise(page, prompt);
  await expect(async () => {
    await form.getByRole("textbox").fill(value);
    await clickCentered(form.getByRole("button", { name: "Comprobar", exact: true }));
    await expect(form.getByText(/^Correcto/)).toBeVisible({ timeout: 1000 });
  }).toPass();
}

async function answerChoice(page: Page, prompt: RegExp, option: RegExp) {
  // La opción múltiple es un fieldset cuyo nombre accesible es el enunciado.
  const form = page.getByRole("group", { name: prompt });
  await expect(async () => {
    await form.getByRole("radio", { name: option }).check();
    await clickCentered(form.getByRole("button", { name: "Comprobar", exact: true }));
    await expect(form.getByText(/^Correcto/)).toBeVisible({ timeout: 1000 });
  }).toPass();
}

async function predict(page: Page, option: string) {
  await expect(async () => {
    await page.getByLabel(option, { exact: true }).check();
    await page.getByRole("button", { name: "Guardar predicción" }).click();
    await expect(page.getByText(/Tu predicción:/)).toBeVisible({ timeout: 1000 });
  }).toPass();
}

/** Ajusta el sintonizador (repite hasta que la interfaz hidratada refleje los valores) y lo ejecuta. */
async function tune(page: Page, kind: string, kp?: string, kd?: string) {
  await expect(async () => {
    const select = page.getByLabel("Controlador", { exact: true });
    if (await select.count()) await select.selectOption(kind);
    if (kp !== undefined) {
      const f = page.getByLabel("Kp, valor exacto");
      await f.fill(kp);
      await expect(f).toHaveValue(kp, { timeout: 500 });
    }
    if (kd !== undefined) {
      const f = page.getByLabel("Kd, valor exacto");
      await f.fill(kd);
      await expect(f).toHaveValue(kd, { timeout: 500 });
    }
  }).toPass();
  await clickCentered(page.getByRole("button", { name: "Probar en la pista" }));
}

async function runMaze(page: Page, algorithm: RegExp) {
  await expect(async () => {
    await page.getByRole("radio", { name: algorithm }).check();
    await expect(page.getByRole("radio", { name: algorithm })).toBeChecked({ timeout: 500 });
  }).toPass();
  await clickCentered(page.getByRole("button", { name: "Ejecutar" }));
  // Saltar la animación si sigue en curso.
  await page
    .getByRole("button", { name: "Ver el resultado" })
    .click({ timeout: 1000 })
    .catch(() => undefined);
}

test("Line 7: del controlador binario al PD en el modelo de la Arena Line", async ({ page }, info) => {
  const errors = trackErrors(page);
  await page.goto("/lecciones/eng-control-linea");
  await expect(page.getByRole("heading", { level: 1, name: /Seguir la línea/ })).toBeVisible();
  await next(page).click();
  await noHorizontalScroll(page, "línea: fórmula del error");
  await answerNumeric(page, /Cinco sensores/, "0.514");
  await next(page).click();

  await answerNumeric(page, /v₀ = 0.5 m\/s, Kp = 0.2/, "0.8");
  await predict(page, "Se sale de la pista");
  await expect(next(page)).toBeDisabled();
  await tune(page, "binario");
  await expect(page.getByText("Todavía no: el robot se salió de la pista.")).toBeVisible();
  await tune(page, "P", "0.3");
  await expect(page.getByText("Meta cumplida.")).toBeVisible();
  await expect(next(page)).toBeEnabled();
  await clickCentered(next(page));

  await answerNumeric(page, /Kd = 0.02 y control a 100 Hz/, "-0.4");
  await tune(page, "P", "0.6");
  await expect(page.getByText(/Todavía no: completó la pista, pero la desviación media es de/)).toBeVisible();
  await tune(page, "PD", "0.3", "0.015");
  await expect(page.getByText("Meta cumplida.")).toBeVisible();
  await answerChoice(page, /sensores muy ruidosos/, /amplifica/);
  await expect(next(page)).toBeEnabled();
  await noHorizontalScroll(page, "línea: PD");
  await shot(page, info.project.name, "control-linea-pd");
  expect(errors).toEqual([]);
});

test("Maze 7: la mano en la pared falla en la isla; DFS + BFS garantiza la ruta más corta", async ({ page }, info) => {
  const errors = trackErrors(page);
  await page.goto("/lecciones/eng-navegacion-laberinto");
  await expect(page.getByRole("heading", { level: 1, name: /Navegar un laberinto/ })).toBeVisible();
  await next(page).click();

  await answerChoice(page, /pared a la izquierda y al frente/, /^GIRAR_DER$/);
  await predict(page, "No: da vueltas sin llegar");
  await runMaze(page, /^Mano izquierda/);
  await expect(page.getByText("Todavía no: se agotaron los pasos.")).toBeVisible({ timeout: 6000 });
  await expect(next(page)).toBeDisabled();
  await runMaze(page, /^Exploración DFS/);
  await expect(page.getByText("Meta cumplida.")).toBeVisible({ timeout: 6000 });
  await noHorizontalScroll(page, "laberinto: isla");
  await shot(page, info.project.name, "laberinto-isla");
  await clickCentered(next(page));

  await answerNumeric(page, /paredes al norte y al oeste/, "9");
  await runMaze(page, /^Exploración DFS/);
  await expect(page.getByText(/Todavía no: llegó, pero nada garantiza/)).toBeVisible({ timeout: 6000 });
  await runMaze(page, /^DFS \+ ruta BFS/);
  await expect(page.getByText("Meta cumplida.")).toBeVisible({ timeout: 6000 });
  await answerChoice(page, /Por qué BFS encuentra/, /por distancia a la salida/);
  await expect(next(page)).toBeEnabled();
  await noHorizontalScroll(page, "laberinto: ruta óptima");
  expect(errors).toEqual([]);
});
