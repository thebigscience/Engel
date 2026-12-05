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
