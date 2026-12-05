import { expect, test, type Page } from "@playwright/test";
import { evidence } from "./evidence";

/**
 * Mi robot 3D: armado guiado completo con botones (sin depender del ratón sobre la vista 3D),
 * cables reales del generador citado, pruebas de mesa, guardado y uso del robot en la arena.
 */
function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  return errors;
}

test("Mi robot: armar paso a paso, conectar, probar y llevarlo a la pista", async ({ page }, info) => {
  const errors = trackErrors(page);
  await page.goto("/mi-robot");
  await expect(page.getByRole("heading", { level: 1, name: "Mi robot" })).toBeVisible();

  // La vista 3D carga (o, sin WebGL, avisa); el armado no depende de ella.
  const view = page.getByRole("img", { name: /^Tu robot en 3D/ });
  await expect(view.or(page.getByText(/no puede mostrar la vista 3D/))).toBeVisible();

  // Una prueba antes de armar explica qué falta.
  await page.getByRole("button", { name: "¿Se sostiene?" }).click();
  await expect(page.getByText(/Todavía no: Falta colocar: chasis/)).toBeVisible();

  // Modo guiado: un solo botón «Colocar …» cada vez, doce pasos.
  for (let i = 1; i <= 12; i++) {
    await expect(page.getByText(`Paso ${i} de 12`)).toBeVisible();
    await page.getByRole("button", { name: /^Colocar / }).click();
  }
  await expect(page.getByText("¡Todas las piezas están puestas!")).toBeVisible();
  await expect(view).toHaveAttribute("aria-label", /12 de 12 piezas colocadas/);

  // Sin cables, el robot no está listo; la prueba lo dice.
  await page.getByRole("button", { name: "¿Giran las ruedas?" }).click();
  await expect(page.getByText(/faltan cables de energía y cables de los motores/)).toBeVisible();

  // Los cables son los del generador citado (UNO: pines numerados al TB6612FNG).
  const motores = page.locator("li", { hasText: "Cables de los motores" });
  await motores.getByText("Ver cada cable").click();
  await expect(motores.getByText(/D\d+ del UNO → PWMA del TB6612FNG/)).toBeVisible();
  for (const name of ["Cables de energía", "Cables de los motores", "Cables de los sensores"]) {
    await page.locator("li", { hasText: name }).getByRole("button", { name: "Conectar" }).click();
  }
  await page.getByRole("button", { name: "¿Está listo para la pista?" }).click();
  await expect(page.getByText(/Bien: Tu robot está completo y conectado/)).toBeVisible();
  await evidence(page, `docs/evidencia/${info.project.name}-kids-mi-robot-3d.png`, { scale: "css" });

  // Se guarda: al recargar sigue armado.
  await page.reload();
  await expect(page.getByRole("img", { name: /12 de 12 piezas colocadas/ }).or(page.getByText(/no puede mostrar la vista 3D/))).toBeVisible();
  await expect(page.getByRole("link", { name: "Llevar mi robot a la pista" })).toBeVisible();

  // Cambiar a ESP32 desconecta los cables y no inventa pines.
  await page.getByRole("radio", { name: /ESP32/ }).click();
  await expect(page.getByRole("link", { name: "Llevar mi robot a la pista" })).toHaveCount(0);
  await motores.getByText("Ver cada cable").click();
  await expect(motores.getByText("GPIO de salida de la placa (PWM) → PWMA del TB6612FNG")).toBeVisible();
  for (const name of ["Cables de energía", "Cables de los motores", "Cables de los sensores"]) {
    await page.locator("li", { hasText: name }).getByRole("button", { name: "Conectar" }).click();
  }

  await page.getByRole("link", { name: "Llevar mi robot a la pista" }).click();
  await expect(page).toHaveURL(/\/arena\/kids$/);
  await expect(page.getByText(/Usas tu robot: ESP32-WROOM-32, driver TB6612FNG y 2 sensores TCRT5000/)).toBeVisible();
  expect(errors).toEqual([]);
});

test("Mi robot: en modo libre una pieza sin su base no se puede colocar", async ({ page }) => {
  await page.goto("/mi-robot");
  await page.getByRole("radio", { name: "Libre" }).click();
  await expect(page.getByRole("button", { name: "Colocar rueda izquierda" })).toBeDisabled();
  await expect(page.getByText("Primero: motor izquierdo")).toBeVisible();
  await page.getByRole("button", { name: "Colocar chasis" }).click();
  await page.getByRole("button", { name: "Colocar motor izquierdo" }).click();
  await expect(page.getByRole("button", { name: "Colocar rueda izquierda" })).toBeEnabled();
  // Quitar el motor quita también lo que depende de él.
  await page.getByRole("button", { name: "Colocar rueda izquierda" }).click();
  await page.getByRole("button", { name: "Quitar motor izquierdo" }).click();
  await expect(page.getByRole("status").filter({ hasText: "también se quitó: rueda izquierda" })).toBeAttached();
});
