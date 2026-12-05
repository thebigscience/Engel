import { expect, test, type Page } from "@playwright/test";
import { evidence } from "./evidence";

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

function shot(page: Page, project: string, name: string) {
  return evidence(page, `docs/evidencia/${project}-${name}.png`, { scale: "css", fullPage: true });
}

const block = (page: Page, name: string) => page.getByRole("group", { name: /Bloques disponibles/ }).getByRole("button", { name, exact: true });

test("Arena: el índice enlaza las tres arenas", async ({ page }, info) => {
  const errors = trackErrors(page);
  await page.goto("/arena");
  await expect(page.getByRole("heading", { level: 1, name: "Pon a prueba tu robot virtual" })).toBeVisible();
  for (const name of ["Bloques Kids", "Seguidor de línea", "Laberinto"]) await expect(page.getByRole("main").getByRole("link", { name: new RegExp(name) })).toBeVisible();
  await noHorizontalScroll(page, "arena");
  await shot(page, info.project.name, "arena-indice");
  expect(errors).toEqual([]);
});

test("Arena Kids: programa correcto llega, uno incorrecto choca", async ({ page }, info) => {
  const errors = trackErrors(page);
  await page.goto("/arena/kids");
  await expect(async () => {
    await block(page, "Avanzar").click();
    await expect(page.getByLabel(/1 bloque usado/)).toBeVisible({ timeout: 1000 });
  }).toPass();
  await block(page, "Avanzar").click();
  await expect(page.getByLabel(/2 bloques usados/)).toBeVisible();
  await page.getByRole("button", { name: "Ir", exact: true }).click();
  await expect(page.getByText("¡Llegaste!")).toBeVisible({ timeout: 5000 });
  await expect(page.getByRole("button", { name: /Nivel 1: Camino recto, resuelto/ })).toBeVisible();

  await block(page, "Avanzar").click();
  await page.getByRole("button", { name: "Ir", exact: true }).click();
  await expect(page.getByText(/chocó con un muro/)).toBeVisible({ timeout: 5000 });
  await noHorizontalScroll(page, "kids");
  await shot(page, info.project.name, "arena-kids-choque");

  // Nivel 3 con un bloque Repetir que contiene otros bloques.
  await page.getByRole("button", { name: /Nivel 3/ }).click();
  await block(page, "Avanzar").click();
  await block(page, "Repetir").click();
  await page.getByRole("button", { name: "Toca aquí para meter bloques" }).click();
  for (const b of ["Girar derecha", "Avanzar", "Girar izquierda", "Avanzar"]) await block(page, b).click();
  await page.getByRole("button", { name: "Una vez más" }).click();
  await page.getByRole("button", { name: "Ir", exact: true }).click();
  await expect(page.getByText("¡Llegaste!")).toBeVisible({ timeout: 10_000 });
  await shot(page, info.project.name, "arena-kids-repetir");
  expect(errors).toEqual([]);
});

test("Arena Kids: guardar el programa y abrirlo después; un archivo ajeno se rechaza", async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto("/arena/kids");
  await page.getByRole("button", { name: /Nivel 3/ }).click();
  await expect(page.getByRole("button", { name: "Guardar mi programa" })).toBeDisabled();
  await expect(async () => {
    await block(page, "Avanzar").click();
    await expect(page.getByLabel(/1 bloque usado/)).toBeVisible({ timeout: 1000 });
  }).toPass();
  await block(page, "Repetir").click();
  await page.getByRole("button", { name: "Toca aquí para meter bloques" }).click();
  for (const b of ["Girar derecha", "Avanzar", "Girar izquierda", "Avanzar"]) await block(page, b).click();
  await page.getByRole("button", { name: "Una vez más" }).click();
  await expect(page.getByLabel(/6 bloques usados/)).toBeVisible();

  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Guardar mi programa" }).click()]);
  expect(download.suggestedFilename()).toMatch(/^arena-kids_k3-escalera_\d{4}-\d{2}-\d{2}\.json$/);
  const saved = await download.path();

  // Otra visita: el programa ya no está en el editor; se abre desde el archivo.
  await page.reload();
  await expect(page.getByText("Toca un bloque de arriba para empezar.")).toBeVisible();
  await page.getByLabel("Archivo de programa de la Arena Kids").setInputFiles(saved);
  await expect(page.getByText("Abierto: nivel 3, «Escalera».")).toBeVisible();
  await expect(page.getByRole("button", { name: /Nivel 3: Escalera/ })).toHaveAttribute("aria-current", "step");
  await expect(page.getByLabel(/6 bloques usados/)).toBeVisible();
  await page.getByRole("button", { name: "Ir", exact: true }).click();
  await expect(page.getByText("¡Llegaste!")).toBeVisible({ timeout: 10_000 });

  await page.getByLabel("Archivo de programa de la Arena Kids").setInputFiles({
    name: "ajeno.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify({ format: "robotics-academy/programa-kids", version: 1, level: "k1-recto", program: [{ op: "derecha" }] })),
  });
  // Next.js tiene su propio anunciador de rutas con role="alert": se toma el aviso de la arena.
  await expect(page.getByRole("alert").filter({ hasText: "No se abrió" })).toHaveText("No se abrió ajeno.json: El nivel «Camino recto» no tiene el bloque «derecha».");
  await expect(page.getByLabel(/6 bloques usados/)).toBeVisible();
  expect(errors).toEqual([]);
});

test("Arena Line: una vuelta real se registra en historial y retos", async ({ page }, info) => {
  const errors = trackErrors(page);
  await page.goto("/arena/linea");
  await expect(async () => {
    await page.getByRole("button", { name: "Avanzar 10 ms" }).click();
    await expect(page.getByRole("button", { name: "Continuar" })).toBeVisible({ timeout: 1000 });
  }).toPass();
  await page.getByLabel("Velocidad de reproducción").selectOption("4");
  await expect(page.locator("canvas")).toHaveAttribute("aria-label", /Pista Óvalo/);
  await page.getByRole("button", { name: "Continuar" }).click();
  await expect(page.getByText("Vuelta completada").first()).toBeVisible({ timeout: 20_000 });
  const history = page.getByRole("table", { name: /Intentos terminados/ });
  await expect(history.getByRole("row")).toHaveCount(2);
  await expect(page.getByRole("heading", { name: /Retos\s*1 de 6/ })).toBeVisible();

  // Kp = 0 no corrige: el robot se sale en la primera curva.
  await page.getByLabel("Kp, valor exacto").fill("0");
  await page.getByLabel("Kd, valor exacto").fill("0");
  await page.getByRole("button", { name: "Arrancar" }).click();
  await expect(page.getByText(/Se salió de la pista|Perdió la línea/).first()).toBeVisible({ timeout: 20_000 });
  await expect(history.getByRole("row")).toHaveCount(3);
  await noHorizontalScroll(page, "linea");
  await shot(page, info.project.name, "arena-linea");
  expect(errors).toEqual([]);
});

test("Arena Maze: comparación en la isla y carrera paso a paso", async ({ page }, info) => {
  const errors = trackErrors(page);
  await page.goto("/arena/laberinto");
  // Reintenta hasta que React haya hidratado y la selección se refleje en la interfaz.
  await expect(async () => {
    await page.getByLabel("Laberinto", { exact: true }).selectOption("isla");
    await expect(page.getByText(/anillo de paredes/)).toBeVisible({ timeout: 1000 });
  }).toPass();
  await page.getByRole("button", { name: "Comparar ahora" }).click();
  const table = page.getByRole("table", { name: "Resultado de cada algoritmo" });
  await expect(table.getByRole("row", { name: /Mano izquierda/ })).toContainText("Se agotaron los pasos");
  await expect(table.getByRole("row", { name: /Exploración DFS/ })).toContainText("Llegó a la meta");

  await page.getByRole("radio", { name: /DFS \+ ruta BFS/ }).check();
  await page.getByRole("button", { name: "Un paso" }).click();
  await expect(page.getByText(/Decisión/)).toBeVisible();
  await page.getByLabel("Pasos por segundo").selectOption("120");
  await page.getByRole("button", { name: "Continuar" }).click();
  await expect(page.getByText("Llegó a la meta").first()).toBeVisible({ timeout: 15_000 });
  await expect(page.getByRole("heading", { name: /Retos\s*2 de 4/ })).toBeVisible();
  await noHorizontalScroll(page, "laberinto");
  await shot(page, info.project.name, "arena-laberinto");
  expect(errors).toEqual([]);
});
