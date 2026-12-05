import { expect, test, type Page } from "@playwright/test";
import { evidence } from "./evidence";

/** Bancos de trabajo de las lecciones prioritarias: convolución y SLAM de cuadrícula. */
function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  return errors;
}

async function shot(page: Page, info: { project: { name: string } }, name: string) {
  await evidence(page, `docs/evidencia/${info.project.name}-${name}.png`, { fullPage: false });
}

test("Convolución: Sobel x en uint8 borra el borde izquierdo y el reto se cumple con un kernel de bordes", async ({ page }, info) => {
  const errors = trackErrors(page);
  await page.goto("/lecciones/line-filtros-y-morfologia");
  // Visión (SCA-05): la simulación está en «Resultado» y el reto en «Aplicación».
  const experiment = page.locator("[data-discipline=vision] [data-part=resultado]");
  await experiment.getByRole("button", { name: "Sobel x" }).click();
  await expect(experiment.getByText(/Suma = -633; recortado a 0–255 = 0 \(los negativos se vuelven 0\)/)).toBeVisible();

  await experiment.getByRole("button", { name: "Valor absoluto, recortado" }).click();
  await expect(experiment.getByText(/\|-633\| recortado a 0–255 = 255/)).toBeVisible();

  // Con las flechas sobre la imagen de entrada se mueve el píxel elegido.
  await experiment.getByRole("img", { name: /Imagen de 12 por 12/ }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(experiment.getByText("Cálculo en el píxel (3, 2)")).toBeVisible();
  await shot(page, info, "banco-convolucion");

  const practice = page.locator("[data-discipline=vision] [data-part=aplicacion]");
  await practice.getByRole("button", { name: "Comprobar con el modelo" }).click();
  await expect(practice.getByText("Aún no se cumple: revisa los resultados y ajusta.")).toBeVisible();
  await practice.getByRole("button", { name: "Laplaciano" }).click();
  await practice.getByRole("button", { name: "Comprobar con el modelo" }).click();
  await expect(practice.getByText("Objetivo cumplido según el modelo.")).toBeVisible();
  expect(errors).toEqual([]);
});

test("SLAM de cuadrícula: recorrido paso a paso y reto de partículas", async ({ page }, info) => {
  const errors = trackErrors(page);
  await page.goto("/lecciones/maze-slam-y-kalman");
  // Navegación (SCA-05): la simulación está en «Ejecución» y el reto en «Pruebas».
  const experiment = page.locator("[data-discipline=navegacion] [data-part=ejecucion]");
  await expect(experiment.getByRole("img", { name: /Laberinto real/ })).toBeVisible();
  await experiment.getByRole("button", { name: "Inicio", exact: true }).click();
  await expect(experiment.getByText(/^Paso 0 de \d+: inicio\./)).toBeVisible();
  await experiment.getByRole("button", { name: "Siguiente", exact: true }).click();
  await expect(experiment.getByText(/^Paso 1 de \d+:/)).toBeVisible();
  await shot(page, info, "banco-slam");

  const practice = page.locator("[data-discipline=navegacion] [data-part=pruebas]");
  await practice.getByRole("button", { name: "10", exact: true }).click();
  await practice.getByRole("button", { name: "Comprobar con el modelo" }).click();
  await expect(practice.getByText("Aún no se cumple: revisa los resultados y ajusta.")).toBeVisible();
  await practice.getByRole("button", { name: "100", exact: true }).click();
  await practice.getByRole("button", { name: "Comprobar con el modelo" }).click();
  await expect(practice.getByText("Objetivo cumplido según el modelo.")).toBeVisible();
  expect(errors).toEqual([]);
});
