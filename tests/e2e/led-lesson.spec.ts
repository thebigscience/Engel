import { expect, test, type Page } from "@playwright/test";
import { evidence } from "./evidence";

const KEY_PREFIX = "robotics-academy:progress:v1:";

async function next(page: Page) {
  await page.getByRole("button", { name: /^Siguiente/ }).click();
}

async function expectNoHorizontalScroll(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
}

test.describe("Lección LED + resistencia", () => {
  test("ruta técnica completa: predicción, simulador, reto con feedback y reanudación", async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    await page.goto("/academia/line/led-resistencia");
    await expect(page.getByRole("heading", { level: 1, name: "LED y resistencia limitadora" })).toBeVisible();
    await expect(page.getByText("Paso 1 de 6")).toBeVisible();
    await expect(page.getByTestId("lesson-status")).toHaveText("Sin empezar");
    await expectNoHorizontalScroll(page);

    // Predicción: obligatoria para avanzar
    await next(page);
    await expect(page.locator("#lesson-step-heading")).toBeFocused();
    await expect(page.getByRole("button", { name: /^Siguiente/ })).toBeDisabled();
    await page.getByRole("radio", { name: "≈ 13.6 mA" }).check();
    await page.getByRole("button", { name: "Registrar predicción" }).click();
    await expect(page.getByText(/Predicción registrada/)).toBeVisible();
    await next(page);

    // Simulador
    const sim = page.getByTestId("led-simulator");
    await expect(page.getByTestId("readout-current")).toHaveText("3.00 mA");
    await sim.getByLabel("Valor exacto (V)").fill("5");
    await sim.getByLabel("Resistencia R (Ω)").fill("220");
    await expect(page.getByTestId("readout-current")).toHaveText("13.64 mA");
    await sim.scrollIntoViewIfNeeded();
    await evidence(page, "docs/evidencia/" + test.info().project.name + "-led.png", { scale: "css" });
    await expect(page.getByTestId("overcurrent-warning")).toHaveCount(0);

    await sim.getByRole("button", { name: "100 Ω" }).click();
    await expect(page.getByTestId("readout-current")).toHaveText("30.00 mA");
    await expect(page.getByTestId("overcurrent-warning")).toBeVisible();

    await sim.getByLabel("Valor exacto (V)").fill("1.8");
    await expect(page.getByTestId("readout-current")).toHaveText("0.00 mA");

    await sim.getByLabel("Resistencia R (Ω)").fill("-5");
    await expect(page.getByText("La resistencia debe ser mayor que 0 Ω.")).toBeVisible();

    await page.getByRole("button", { name: "Restablecer valores" }).click();
    await expect(page.getByTestId("readout-current")).toHaveText("3.00 mA");

    await page.getByRole("button", { name: "Revisar mi predicción" }).click();
    await expect(page.getByText("Acertaste.")).toBeVisible();
    await expectNoHorizontalScroll(page);

    // Ejemplo resuelto y reto
    await next(page);
    await expect(page.getByText("13.64 mA").first()).toBeVisible();
    await next(page);
    await expect(page.getByRole("button", { name: /^Siguiente/ })).toBeDisabled();

    const answer = page.getByLabel("Resistencia R (Ω)");
    await answer.fill("220");
    await page.getByRole("button", { name: "Comprobar" }).click();
    await expect(page.getByTestId("challenge-feedback")).toContainText("Sobrecorriente");
    await expect(page.getByTestId("challenge-attempts")).toHaveText("Intentos: 1");
    await expect(page.getByTestId("lesson-status")).toHaveText("En curso");

    await page.getByRole("button", { name: "Ver pista 1 de 3" }).click();
    await expect(page.getByText("La resistencia recibe solo el voltaje que sobra")).toBeVisible();

    await answer.fill("560");
    await page.getByRole("button", { name: "Comprobar" }).click();
    await expect(page.getByTestId("challenge-feedback")).toContainText("Correcto");
    await expect(page.getByTestId("mastery-evidence")).toContainText("2 intentos");
    await expect(page.getByTestId("lesson-status")).toContainText("Dominio demostrado");

    // Reanudación tras recarga
    await page.reload();
    await expect(page.getByText("Paso 5 de 6")).toBeVisible();
    await expect(page.getByTestId("mastery-evidence")).toBeVisible();
    await expect(page.getByTestId("challenge-feedback")).toContainText("Correcto");
    await next(page);
    await expect(page.getByText("Paso 6 de 6")).toBeVisible();
    await expect(page.getByRole("link", { name: "Volver a Rescue Line" })).toHaveAttribute("href", "/academia/line");

    expect(consoleErrors).toEqual([]);
  });

  test("Kids: contenido adaptado y reto de opción con feedback", async ({ page }) => {
    await page.goto("/academia/kids/led-resistencia");
    await expect(page.getByRole("heading", { level: 1, name: "Enciende un LED sin quemarlo" })).toBeVisible();
    await expect(page.getByText("Nivel Kids")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Tu misión" })).toBeVisible();

    await next(page);
    await page.getByRole("radio", { name: "Brilla menos" }).check();
    await page.getByRole("button", { name: "Registrar predicción" }).click();
    await next(page);
    await expect(page.getByRole("slider", { name: /Fuerza de la pila/ })).toBeVisible();
    await next(page);
    await next(page);

    await page.getByRole("radio", { name: "100 Ω" }).check();
    await page.getByRole("button", { name: "Comprobar" }).click();
    await expect(page.getByTestId("challenge-feedback")).toContainText("se podría quemar");

    await page.getByRole("radio", { name: "470 Ω" }).check();
    await page.getByRole("button", { name: "Comprobar" }).click();
    await expect(page.getByTestId("challenge-feedback")).toContainText("¡Lo lograste!");
    await expectNoHorizontalScroll(page);
  });

  test("el progreso es independiente por ruta", async ({ page }) => {
    await page.goto("/academia/maze/led-resistencia");
    await next(page);
    await expect(page.getByText("Paso 2 de 6")).toBeVisible();
    await page.goto("/academia/kids/led-resistencia");
    await expect(page.getByText("Paso 1 de 6")).toBeVisible();
  });

  test("datos locales dañados: reinicia y avisa", async ({ page }) => {
    await page.addInitScript((key) => {
      if (!sessionStorage.getItem("seeded")) {
        localStorage.setItem(key, '{"schemaVersion":1,"step":"hack"');
        sessionStorage.setItem("seeded", "1");
      }
    }, `${KEY_PREFIX}line`);
    await page.goto("/academia/line/led-resistencia");
    await expect(page.getByTestId("recovered-notice")).toBeVisible();
    await expect(page.getByText("Paso 1 de 6")).toBeVisible();
    await page.getByRole("button", { name: "Entendido" }).click();
    await expect(page.getByTestId("recovered-notice")).toHaveCount(0);
  });

  test("datos que afirman dominio sin reto se rechazan", async ({ page }) => {
    await page.addInitScript((key) => {
      if (!sessionStorage.getItem("seeded")) {
        localStorage.setItem(
          key,
          JSON.stringify({
            schemaVersion: 1,
            lessonId: "led-resistencia",
            ruta: "kids",
            step: 5,
            maxStep: 5,
            completed: true,
            prediction: "brilla-menos",
            challenge: { attempts: 0, hintsUsed: 0, passed: false, lastAnswer: null },
            updatedAt: null,
          }),
        );
        sessionStorage.setItem("seeded", "1");
      }
    }, `${KEY_PREFIX}kids`);
    await page.goto("/academia/kids/led-resistencia");
    await expect(page.getByTestId("recovered-notice")).toBeVisible();
    await expect(page.getByTestId("lesson-status")).toHaveText("Sin empezar");
  });

  test("ruta desconocida responde 404", async ({ page }) => {
    const response = await page.goto("/academia/robocup/led-resistencia");
    expect(response?.status()).toBe(404);
  });
});

