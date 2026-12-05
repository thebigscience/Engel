import { expect, test, type Page } from "@playwright/test";
import { evidence } from "./evidence";

/** Lecciones que incrustan simuladores: Kids con bloques y divisor de voltaje con serie E12. */
function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  return errors;
}

const next = (page: Page) => page.getByRole("button", { name: "Siguiente", exact: true });
/** En Ingeniería el botón nombra el paso siguiente: «Siguiente: …». */
const nextEng = (page: Page) => page.getByRole("button", { name: /^Siguiente: / });

test("Kids: secuencia ordenada y primer programa con bloques dentro de la lección", async ({ page }, info) => {
  const errors = trackErrors(page);
  await page.goto("/lecciones/kids-programa-al-robot");
  await expect(page.getByRole("heading", { level: 1, name: "Dale órdenes a tu robot" })).toBeVisible();
  await next(page).click();

  // Ordenar: regar va al final.
  const down = page.getByRole("button", { name: "Bajar: Regarla" });
  await expect(async () => {
    await down.click();
    await down.click();
    await page.getByRole("button", { name: "Comprobar orden" }).click();
    await expect(next(page)).toBeEnabled({ timeout: 1000 });
  }).toPass();
  await next(page).click();

  // Programa: el botón Siguiente sigue bloqueado hasta que el robot llega.
  await expect(next(page)).toBeDisabled();
  const main = page.getByRole("main");
  await main.getByRole("button", { name: "Avanzar", exact: true }).first().click();
  await main.getByRole("button", { name: "Avanzar", exact: true }).first().click();
  await main.getByRole("button", { name: "Ir", exact: true }).click();
  await expect(page.getByText("¡Llegaste!")).toBeVisible({ timeout: 10_000 });
  await expect(next(page)).toBeEnabled();
  await evidence(page, `docs/evidencia/${info.project.name}-kids-bloques-leccion.png`, { scale: "css", fullPage: true });
  expect(errors).toEqual([]);
});

test("Ingeniería: diseño de divisor con valores E12 evaluado por el modelo", async ({ page }, info) => {
  const errors = trackErrors(page);
  await page.goto("/lecciones/eng-divisor-de-voltaje");
  await expect(page.getByRole("heading", { level: 1, name: /Divisor de voltaje/ })).toBeVisible();
  await nextEng(page).click();
  await nextEng(page).click();
  await expect(page.getByRole("heading", { name: "Diseña con valores comerciales" })).toBeVisible();

  const r1 = page.getByLabel("R1 (entre la fuente y la salida)");
  const r2 = page.getByLabel("R2 (entre la salida y GND)");
  // 1 k / 1 k da 2.5 V: fuera del objetivo.
  await expect(async () => {
    await page.getByRole("button", { name: "Comprobar diseño" }).click();
    await expect(page.getByText("Todavía no: ajusta R1 o R2")).toBeVisible({ timeout: 1000 });
  }).toPass();

  await r1.selectOption("1800");
  await r2.selectOption("3300");
  await expect(page.getByText("3.235 V")).toBeVisible();
  await page.getByRole("button", { name: "Comprobar diseño" }).click();
  await expect(page.getByText("Diseño correcto.")).toBeVisible();
  await expect(nextEng(page)).toBeEnabled();
  await evidence(page, `docs/evidencia/${info.project.name}-divisor-diseno.png`, { scale: "css", fullPage: true });
  expect(errors).toEqual([]);
});
