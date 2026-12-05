import { expect, test, type Page } from "@playwright/test";
import { evidence } from "./evidence";
import { readFile } from "node:fs/promises";

/** Constructor de robots: revisión con citas, materiales, cableado, pruebas por etapas y guardado local. */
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

const verdict = (page: Page) => page.getByRole("region", { name: "Revisión" }).getByRole("status");
const issues = (page: Page) => page.getByRole("list", { name: "Resultados de la revisión" });

/** Espera a que la página hidrate: el selector de placa responde a un cambio. */
async function ready(page: Page) {
  await expect(async () => {
    await page.getByLabel("Sensores de línea TCRT5000").selectOption("4");
    await expect(page.getByLabel("Sensores de línea TCRT5000")).toHaveValue("4", { timeout: 500 });
    await page.getByLabel("Sensores de línea TCRT5000").selectOption("5");
  }).toPass();
}

test("constructor: compatibilidad con citas, materiales, cableado, pruebas y guardado", async ({ page }, info) => {
  test.setTimeout(90_000);
  const errors = trackErrors(page);
  await page.goto("/robots");
  await expect(page.getByRole("heading", { level: 1, name: "Constructor de robots" })).toBeVisible();
  await ready(page);
  await expect(verdict(page)).toHaveText("Listo para armar");

  // ESP32 con la lógica del driver a 5 V: no da el alto. Con 3.3 V se corrige.
  await page.getByLabel("Placa", { exact: true }).selectOption("esp32-wroom-32");
  await expect(verdict(page)).toHaveText("1 error");
  await expect(issues(page).getByText("El driver no reconoce el alto de la placa")).toBeVisible();
  await expect(issues(page).getByRole("link", { name: "ficha TB6612FNG, «Entradas lógicas»" })).toHaveAttribute("href", "/biblioteca/tb6612fng");
  await page.getByRole("radio", { name: "3.3 V" }).check();
  await expect(issues(page).getByText("El driver no reconoce el alto de la placa")).toHaveCount(0);

  // Ultrasónico con ESP32: Echo a 5 V necesita divisor.
  await page.getByLabel("Sensor ultrasónico HC-SR04 al frente").check();
  await expect(issues(page).getByText("Echo sale a 5 V y la placa admite menos")).toBeVisible();
  await page.getByLabel("Divisor de voltaje en Echo").check();
  await expect(issues(page).getByText("Echo sale a 5 V y la placa admite menos")).toHaveCount(0);
  await expect(verdict(page)).toHaveText("Listo para armar");
  await expect(issues(page).getByText("Revisa la entrada de tu placa de desarrollo")).toBeVisible();

  // Batería 4S: supera VM. Resistencia baja: supera el pico. Un valor inválido no se aplica.
  await page.getByLabel("Batería de motores").selectOption("lipo4s");
  await expect(issues(page).getByText("La batería supera el voltaje máximo del driver")).toBeVisible();
  await page.getByLabel("Batería de motores").selectOption("lipo2s");
  const ohms = page.getByLabel("Resistencia del bobinado (Ω)");
  await ohms.fill("2");
  await expect(page.getByText("Arranque con la batería llena: 4.2 A por motor")).toBeVisible();
  await expect(issues(page).getByText("La corriente de arranque supera el pico del driver")).toBeVisible();
  await ohms.fill("abc");
  await expect(page.getByText("Escribe un valor entre 0.5 y 100 Ω. Se sigue usando 2 Ω.")).toBeVisible();
  await ohms.fill("8");
  await expect(verdict(page)).toHaveText("Listo para armar");
  await noHorizontalScroll(page, "constructor: revisión");
  await evidence(page, `docs/evidencia/${info.project.name}-robots-esp32.png`, { scale: "css", fullPage: true });

  // Vuelve al UNO con color: sin adaptar el módulo es un error.
  await page.getByLabel("Placa", { exact: true }).selectOption("arduino-uno-r3");
  await page.getByRole("radio", { name: "5 V" }).check();
  await page.getByLabel("Sensores de color TCS34725").selectOption("1");
  await expect(issues(page).getByText("El TCS34725 no trabaja a 5 V")).toBeVisible();
  await page.getByLabel("Revisé que mi módulo de color trae regulador de 3.3 V y adaptación de nivel en I²C").check();
  await expect(issues(page).getByText("No alcanzan las entradas analógicas")).toBeVisible();
  await page.getByLabel("Sensores de línea TCRT5000").selectOption("4");
  await expect(verdict(page)).toHaveText("Listo para armar");

  // Materiales y descarga.
  const outputs = page.getByRole("region", { name: "Materiales, cableado y pruebas" });
  await expect(outputs.getByRole("row", { name: /TCRT5000/ }).first()).toContainText("4");
  await expect(outputs.getByRole("link", { name: "Módulo TCS34725" })).toHaveAttribute("href", "/biblioteca/tcs34725");
  const [download] = await Promise.all([page.waitForEvent("download"), outputs.getByRole("button", { name: "Descargar lista (CSV)" }).click()]);
  expect(download.suggestedFilename()).toBe("mi-primer-robot-materiales.csv");
  const csv = await readFile((await download.path())!, "utf8");
  expect(csv).toContain("Cantidad,Pieza,Para qué,Ficha de la biblioteca");
  expect(csv).toContain("4,TCRT5000,Sensor de reflectancia para la línea,/biblioteca/tcrt5000");

  // Cableado (teclado: flecha derecha cambia de pestaña).
  await outputs.getByRole("tab", { name: "Materiales" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(outputs.getByRole("tab", { name: "Cableado" })).toHaveAttribute("aria-selected", "true");
  await expect(outputs.getByRole("tab", { name: "Cableado" })).toBeFocused();
  await expect(outputs.getByRole("row", { name: /D9 del UNO PWMA del TB6612FNG/ })).toBeVisible();
  await expect(outputs.getByRole("row", { name: /A4 \(SDA\) del UNO SDA del TCS34725/ })).toBeVisible();
  await noHorizontalScroll(page, "constructor: cableado");

  // Pruebas por etapas.
  await outputs.getByRole("tab", { name: "Pruebas por etapas" }).click();
  await expect(outputs.getByText("0 de 6")).toBeVisible();
  await outputs.getByLabel("Probada: energía y placa").check();
  await expect(outputs.getByText("1 de 6")).toBeVisible();
  await expect(outputs.getByText("El ID vale 0x44")).toBeVisible();
  await noHorizontalScroll(page, "constructor: pruebas");
  await evidence(page, `docs/evidencia/${info.project.name}-robots-pruebas.png`, { scale: "css", fullPage: true });

  // Un error bloquea marcar etapas.
  await page.getByLabel("Driver de motores").selectOption("ninguno");
  await expect(outputs.getByText(/Corrige los errores de la revisión antes de armar/)).toBeVisible();
  await expect(outputs.getByLabel("Probada: energía y placa")).toBeDisabled();
  await page.getByLabel("Driver de motores").selectOption("tb6612fng");

  // Nombre y guardado tras recargar.
  const name = page.getByLabel("Nombre", { exact: true });
  await name.fill("Rayo verde");
  await name.press("Enter");
  await expect(page.getByLabel("Robot", { exact: true })).toContainText("Rayo verde");
  await page.reload();
  await expect(page.getByLabel("Robot", { exact: true })).toHaveValue("inicial");
  await expect(page.getByLabel("Nombre", { exact: true })).toHaveValue("Rayo verde");
  await expect(page.getByLabel("Sensores de color TCS34725")).toHaveValue("1");
  await page.getByRole("tab", { name: "Pruebas por etapas" }).click();
  await expect(page.getByText("1 de 6")).toBeVisible();

  // Nuevo robot y eliminación con confirmación.
  await page.getByRole("button", { name: "Nuevo robot" }).click();
  await expect(page.getByLabel("Nombre", { exact: true })).toHaveValue("Robot 2");
  await expect(verdict(page)).toHaveText("Listo para armar");
  await page.getByRole("button", { name: "Eliminar", exact: true }).click();
  await expect(page.getByText("¿Eliminar «Robot 2»? Se borra de este navegador y no se puede deshacer.")).toBeVisible();
  await page.getByRole("button", { name: "Cancelar" }).click();
  await expect(page.getByLabel("Robot", { exact: true }).getByRole("option")).toHaveCount(2);
  await page.getByRole("button", { name: "Eliminar", exact: true }).click();
  await page.getByRole("button", { name: "Eliminar robot" }).click();
  await expect(page.getByLabel("Robot", { exact: true }).getByRole("option")).toHaveCount(1);
  await expect(page.getByLabel("Nombre", { exact: true })).toHaveValue("Rayo verde");
  expect(errors).toEqual([]);
});

test("constructor: datos guardados dañados se descartan con aviso", async ({ page }) => {
  await page.goto("/robots");
  await page.evaluate(() => localStorage.setItem("robotics-academy:robots:v1", '{"robots":[{"id":1}]}'));
  await page.reload();
  await expect(page.getByText("Parte de los robots guardados no se pudo leer y se descartó.")).toBeVisible();
  await expect(page.getByLabel("Nombre", { exact: true })).toHaveValue("Mi primer robot");
});

test("navegación: «Mis proyectos» lleva al constructor", async ({ page, isMobile }) => {
  await page.goto("/?ruta=line");
  if (isMobile) await page.getByRole("button", { name: "Abrir menú" }).click();
  await page.getByRole("link", { name: "Mis proyectos", exact: true }).click();
  await expect(page).toHaveURL(/\/proyectos$/);
  await page.getByRole("link", { name: /Constructor de robots/ }).click();
  await expect(page).toHaveURL(/\/robots$/);
  await expect(page.getByRole("heading", { level: 1, name: "Constructor de robots" })).toBeVisible();
});
