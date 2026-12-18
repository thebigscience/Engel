import { expect, test, type Page } from "@playwright/test";
import { evidence } from "./evidence";

/** Protoboard: montaje con teclado, lecturas del multímetro y avisos del modelo nodal. */
function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  return errors;
}

test("Protoboard: medir, detectar un LED sin resistencia y montar un circuito con el teclado", async ({ page }, info) => {
  const errors = trackErrors(page);
  await page.goto("/labs/protoboard");
  const meter = page.getByRole("region", { name: "Multímetro" });
  const display = meter.locator("output");

  // Circuito inicial: LED rojo con 220 Ω. La punta roja está en la tira del ánodo del resistor.
  await expect(display).toHaveText("2.007 V");
  await meter.getByRole("radio", { name: "Corriente (A)" }).click();
  await meter.getByLabel("Amperímetro en serie con").selectOption("R1");
  await expect(display).toHaveText("13.60 mA");

  await page.getByRole("button", { name: "LED sin resistencia" }).click();
  const alert = page.getByRole("alert").filter({ hasText: "Cortocircuito" });
  await expect(alert).toContainText("LED1: ");
  await expect(alert).toContainText("supera los 20 mA");

  // Montaje con el teclado: fuente → R1 (220 Ω) → LED → cable → riel −.
  await page.getByRole("button", { name: "Vaciar protoboard" }).click();
  await expect(page.getByText("La protoboard está vacía.")).toBeVisible();
  const board = page.getByRole("application", { name: /Protoboard de 30 columnas/ });
  await page.getByRole("button", { name: "Resistor", exact: true }).click();
  await board.focus();
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("Enter"); // riel + de arriba, columna 5
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter"); // a5
  await expect(page.getByText(/R1 colocado entre riel \+ de arriba, columna 5 y a5/)).toBeVisible();

  await page.getByRole("button", { name: "LED", exact: true }).click();
  await board.focus();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter"); // ánodo en b5
  for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter"); // cátodo en b8

  await page.getByRole("button", { name: "Cable", exact: true }).click();
  await board.focus();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter"); // c8
  for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowUp");
  await page.keyboard.press("Enter"); // riel − de arriba, columna 8

  const ledRow = page.getByRole("row", { name: /LED1/ });
  await expect(ledRow).toContainText("13.60 mA");
  await meter.getByLabel("Amperímetro en serie con").selectOption("LED1");
  await expect(display).toHaveText("13.60 mA");
  await evidence(page, `docs/evidencia/${info.project.name}-lab-protoboard.png`, { fullPage: false });

  // Óhmetro: con la fuente encendida se niega a medir; apagada, mide.
  await meter.getByRole("radio", { name: "Resistencia (Ω)" }).click();
  await expect(meter.getByText(/Apaga la fuente antes de medir resistencia/)).toBeVisible();
  await meter.getByLabel("Fuente encendida").uncheck();
  await expect(display).not.toHaveText("- - -");
  expect(errors).toEqual([]);
});

test("Protoboard en pantalla táctil: el primer toque marca el agujero y el segundo lo elige; el selector de fila y columna también monta", async ({ page }, info) => {
  test.skip(!info.project.use.hasTouch, "Solo en el proyecto con pantalla táctil");
  const errors = trackErrors(page);
  await page.goto("/labs/protoboard");
  await page.getByRole("button", { name: "Vaciar protoboard" }).click();
  await expect(page.getByText("La protoboard está vacía.")).toBeVisible();

  // En pantalla táctil el tablero se dibuja más grande y se desplaza de lado.
  const board = page.getByRole("application", { name: /Protoboard de 30 columnas/ });
  expect((await board.boundingBox())?.width).toBeGreaterThanOrEqual(900);
  await expect(page.getByRole("button", { name: "Tablero más pequeño" })).toBeVisible();

  await page.getByRole("button", { name: "LED", exact: true }).click();
  const status = page.locator("p[aria-live=polite][id$=cursor]");
  const hole = board.locator('[data-hole="b12"]');
  await hole.tap();
  await expect(status).toHaveText("Agujero b12. Toca otra vez para elegirlo.");
  await hole.tap();
  await expect(status).toHaveText("ánodo (+, pata larga) en b12.");

  // Segunda pata con el selector: la fila se conserva y se cambia la columna.
  await page.getByLabel("Columna", { exact: true }).selectOption("15");
  await page.getByRole("button", { name: "Elegir b15" }).tap();
  await expect(status).toHaveText("LED1 colocado entre b12 y b15.");

  await page.getByRole("button", { name: "Tablero más pequeño" }).tap();
  expect((await board.boundingBox())?.width).toBeLessThan(900);
  await evidence(page, `docs/evidencia/${info.project.name}-protoboard-tactil.png`, { fullPage: false });
  expect(errors).toEqual([]);
});
