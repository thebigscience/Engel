import { expect, test, type Page } from "@playwright/test";
import { evidence } from "./evidence";

/** Recoge errores de consola y de página (incluye errores de hidratación de React). */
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

const next = (page: Page) => page.getByRole("button", { name: "Siguiente", exact: true });
const stepHeading = (page: Page) => page.locator("#step-heading");

test("Kids: inicio, mapa de misiones, misión completa, reanudación y recompensa", async ({ page }, info) => {
  const errors = trackErrors(page);
  const p = info.project.name;

  // Inicio: una sola acción principal (la siguiente misión) y el progreso discreto.
  await page.goto("/?ruta=kids");
  await expect(page.getByRole("link", { name: /Empezar misión/ })).toBeVisible();
  await expect(page.getByText(/^0 de \d+ misiones logradas/)).toBeVisible();
  await noHorizontalScroll(page, "inicio kids");
  await shot(page, p, "kids-inicio");

  // Misiones: capítulos con estaciones, no una lista larga de conceptos.
  await page.getByRole("link", { name: "Ver el mapa" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Tus misiones" })).toBeVisible();
  // Una estación elegida (la actual) y su panel con la siguiente misión marcada.
  await expect(page.getByRole("list", { name: "Estaciones del recorrido" }).getByRole("button", { pressed: true })).toHaveCount(1);
  await expect(page.locator('#capitulo [aria-current="step"]')).toHaveCount(1);
  await noHorizontalScroll(page, "mapa kids");
  await shot(page, p, "kids-mapa");

  await page.goto("/lecciones/kids-circuito-cerrado");
  await expect(page.getByRole("heading", { level: 1, name: "Enciende los ojos de tu robot" })).toBeVisible();
  await noHorizontalScroll(page, "misión kids");
  await next(page).click(); // Misión
  await next(page).click(); // Piezas

  // Conecta: el botón Siguiente está bloqueado hasta lograr la meta.
  await expect(stepHeading(page)).toHaveText("¡Enciende el LED!");
  await expect(next(page)).toBeDisabled();
  await expect(page.getByText("Termina la actividad para seguir.")).toBeVisible();
  await page.getByRole("button", { name: "Poner cable arriba" }).click();
  await page.getByRole("button", { name: "Poner cable abajo" }).click();
  await expect(next(page)).toBeDisabled();
  await page.getByRole("button", { name: "Cerrar interruptor" }).click();
  await expect(page.getByText("¡Meta lograda!")).toBeVisible();
  await shot(page, p, "kids-circuito");
  await next(page).click();

  // Reanudación: al recargar vuelve a la misma pantalla.
  await expect(stepHeading(page)).toHaveText("¿Y si abres el interruptor?");
  await page.reload();
  await expect(stepHeading(page)).toHaveText("¿Y si abres el interruptor?");

  await page.getByRole("radio", { name: "Se apaga" }).check();
  await page.getByRole("button", { name: "Guardar predicción" }).click();
  await expect(page.getByText("Tu predicción:")).toBeVisible();
  await page.getByRole("button", { name: "Abrir interruptor" }).click();
  await expect(page.getByText("¡Meta lograda!")).toBeVisible();
  await next(page).click();

  await next(page).click(); // Descubre

  await expect(stepHeading(page)).toHaveText("Un LED que no enciende");
  await expect(next(page)).toBeDisabled();
  await page.getByRole("button", { name: "Girar LED" }).click();
  await expect(page.getByText("¡Meta lograda!")).toBeVisible();
  await next(page).click();
  // El «Dato» sobre la polaridad aparece después de lograr el reto, en su propia parte.
  await expect(page.getByText("Dato", { exact: true })).toBeVisible();
  await next(page).click();

  // Cortocircuito: experimento de seguridad, no bloquea.
  await page.getByRole("button", { name: "Poner atajo" }).click();
  await expect(page.getByRole("status").filter({ hasText: /atajo|corto/i }).first()).toBeVisible();
  await next(page).click();
  // La explicación del cortocircuito va en la parte siguiente, después de probarlo.
  await expect(page.getByText(/se va directo de \+ a −/)).toBeVisible();
  await next(page).click();

  // Comprobación: una respuesta incorrecta da feedback específico y no avanza.
  await page.locator('input[value="abierto"]').check({ force: true });
  await expect(page.getByText("Aquí el interruptor está abierto")).toBeVisible();
  await expect(next(page)).toBeDisabled();
  await page.locator('input[value="cerrado"]').check({ force: true });
  // Una pregunta por parte: la segunda está en la parte siguiente.
  await expect(next(page)).toBeEnabled();
  await next(page).click();
  await expect(next(page)).toBeDisabled();
  await page.locator('input[value="abre"]').check({ force: true });
  await expect(next(page)).toBeEnabled();
  await shot(page, p, "kids-comprueba");
  await next(page).click();

  await page.getByRole("button", { name: "Terminar misión" }).click();
  await expect(page.getByRole("img", { name: "Tu robot con su pieza nueva" })).toBeVisible();
  await shot(page, p, "kids-recompensa");

  await page.goto("/?ruta=kids");
  await expect(page.getByText(/^1 de \d+ misiones logradas/)).toBeVisible();
  await page.goto("/mi-robot");
  await expect(page.getByRole("heading", { level: 1, name: "Mi robot" })).toBeVisible();
  await expect(page.getByText("Ganada").first()).toBeVisible();
  expect(errors).toEqual([]);
});

test("Engineering: pasos bloqueados, feedback de error frecuente y autosave", async ({ page }, info) => {
  const errors = trackErrors(page);
  const p = info.project.name;

  await page.goto("/lecciones/eng-ley-de-ohm");
  await expect(page.getByRole("heading", { level: 1, name: "Ley de Ohm" })).toBeVisible();
  await noHorizontalScroll(page, "lección ohm");
  const nextBtn = page.getByRole("button", { name: /^Siguiente: / });
  await expect(nextBtn).toBeDisabled();
  await expect(page.getByText("Resuelve los ejercicios de este paso para continuar.")).toBeVisible();

  const input = page.getByLabel(/Calentamiento/);
  await input.fill("0.000025");
  await page.getByRole("button", { name: "Comprobar", exact: true }).click();
  await expect(page.getByText(/Dividiste entre 1 000/)).toBeVisible();
  await expect(nextBtn).toBeDisabled();

  await input.fill("25");
  await page.getByRole("button", { name: "Comprobar", exact: true }).click();
  await expect(page.getByText(/Correcto: 0.025 A/)).toBeVisible();
  await expect(nextBtn).toBeEnabled();
  await shot(page, p, "eng-ohm-inicio");

  await page.reload();
  await expect(page.getByRole("button", { name: /^Siguiente: / })).toBeEnabled();
  await page.getByRole("button", { name: /^Siguiente: / }).click();
  await expect(stepHeading(page)).toHaveText("Carga y corriente");
  await noHorizontalScroll(page, "concepto ohm");
  await shot(page, p, "eng-ohm-conceptos");
  expect(errors).toEqual([]);
});

test("Progreso dañado: se descarta y se avisa", async ({ page }) => {
  // Se siembra antes de que corra cualquier script, para no competir con el primer autosave.
  await page.addInitScript(() => {
    if (!sessionStorage.getItem("seeded")) {
      sessionStorage.setItem("seeded", "1");
      localStorage.setItem("robotics-academy:lesson:v2:eng-ley-de-ohm", "{dañado");
    }
  });
  await page.goto("/lecciones/eng-ley-de-ohm");
  await expect(page.getByText(/Encontramos progreso dañado/)).toBeVisible();
  await page.getByRole("button", { name: "Entendido" }).click();
  await expect(page.getByText(/Encontramos progreso dañado/)).toBeHidden();
});

test("Kids: qué es un robot, interactivo sentir-pensar-actuar", async ({ page }, info) => {
  const errors = trackErrors(page);
  await page.goto("/lecciones/kids-que-es-un-robot");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await next(page).click();
  await next(page).click();
  await expect(page.getByRole("button", { name: "Probar" })).toBeVisible();
  await page.getByRole("button", { name: "Probar" }).click();
  await expect(page.getByRole("button", { name: "Probar" })).toBeEnabled({ timeout: 15_000 });
  await noHorizontalScroll(page, "sentir-pensar-actuar");
  await shot(page, info.project.name, "kids-robot-interactivo");
  expect(errors).toEqual([]);
});
