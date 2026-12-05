import { expect, test } from "@playwright/test";

test("navegación pública, vista adaptable y capturas de auditoría", async ({ page }, info) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  for (const path of ["/", "/academia", "/academia/kids", "/academia/line", "/academia/maze", "/laboratorio", "/proyectos", "/misiones", "/mi-robot", "/ayuda", "/cuenta", "/labs", "/coach"]) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(200);
    await expect(page.locator("h1")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), path).toBe(true);
    if (path === "/" || path === "/coach") {
      await page.screenshot({ scale: "css", path: "docs/evidencia/" + info.project.name + (path === "/" ? "-inicio.png" : "-coach.png") });
    }
  }
  await page.getByLabel("Equipo", { exact: true }).selectOption({ index: 1 });
  await expect(page.getByLabel("Equipo", { exact: true }).locator("option:checked")).toContainText("Line");
  await page.goto("/?ruta=line");
  await page.getByRole("link", { name: /empezar misión/i }).click();
  await expect(page).toHaveURL(/led-resistencia/);
  await expect(page.locator("h1")).toBeVisible();
  expect(errors).toEqual([]);
});

