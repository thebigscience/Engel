import { expect, test } from "@playwright/test";
import { evidence } from "./evidence";

test("navegación pública, vista adaptable y capturas de auditoría", async ({ page }, info) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  for (const path of ["/", "/academia", "/academia/kids", "/academia/line", "/academia/maze", "/laboratorio", "/proyectos", "/misiones", "/mi-robot", "/ayuda", "/cuenta", "/labs", "/coach", "/coach/demo"]) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(200);
    await expect(page.locator("h1")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), path).toBe(true);
    if (path === "/coach") {
      // SCA-16: el panel real nunca muestra el equipo sintético.
      await expect(page.getByText("Datos sintéticos de demostración")).toHaveCount(0);
      await expect(page.getByLabel("Equipo", { exact: true })).toHaveCount(0);
      await expect(page.getByRole("link", { name: "Ver el panel con datos de demostración" })).toBeVisible();
    }
    if (path === "/" || path === "/coach/demo") {
      await evidence(page, "docs/evidencia/" + info.project.name + (path === "/" ? "-inicio.png" : "-coach.png"), { scale: "css" });
    }
  }
  await page.getByLabel("Equipo", { exact: true }).selectOption({ index: 1 });
  await expect(page.getByLabel("Equipo", { exact: true }).locator("option:checked")).toContainText("Line");
  await page.goto("/?ruta=line");
  await page.getByRole("link", { name: /empezar misión/i }).click();
  // La primera misión de Line es el diagnóstico de la unidad 0.
  await expect(page).toHaveURL(/eng-diagnostico-fundamentos/);
  await expect(page.locator("h1")).toBeVisible();
  expect(errors).toEqual([]);
});

