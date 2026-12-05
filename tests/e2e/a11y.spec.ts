import { readFileSync, writeFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { evidence } from "./evidence";

/**
 * Revisión automática de accesibilidad con axe-core (WCAG 2.0/2.1 A y AA).
 *
 * axe detecta una parte de los problemas (contraste, nombres accesibles, ARIA, estructura);
 * no sustituye la revisión manual con teclado y lector de pantalla (docs/ACCESSIBILITY_REPORT.md).
 */
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

const PAGES = [
  "/?ruta=kids",
  "/?ruta=line",
  "/?ruta=maze",
  "/misiones",
  "/mi-robot",
  "/academia/line",
  "/academia/maze",
  "/laboratorio",
  "/labs",
  "/labs/protoboard",
  "/labs/vision",
  "/labs/editor",
  "/labs/reflectancia",
  "/proyectos",
  "/robots",
  "/coach",
  "/coach/demo",
  "/cuenta",
  "/ayuda",
  "/lecciones/kids-que-es-un-robot",
  "/lecciones/eng-ley-de-ohm",
];

async function audit(page: Page) {
  const r = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  return r.violations.map((v) => ({
    id: v.id,
    impact: v.impact,
    help: v.help,
    nodes: v.nodes.slice(0, 3).map((n) => n.target.join(" ")),
  }));
}

for (const scheme of ["light", "dark"] as const) {
  test.describe(`axe · tema ${scheme === "light" ? "claro" : "oscuro"}`, () => {
    for (const path of PAGES) {
      test(`${path} sin violaciones WCAG A/AA`, async ({ page }) => {
        await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
        await page.goto(path);
        await expect(page.locator("main")).toBeVisible();
        // Los laboratorios cargan en su propio fragmento: se espera a que termine.
        await expect(page.getByText("Cargando el laboratorio…")).toHaveCount(0, { timeout: 15_000 });
        expect(await audit(page)).toEqual([]);
      });
    }
  });
}

async function animations(page: Page) {
  return page.evaluate(() =>
    [...document.querySelectorAll("*")].flatMap((el) => {
      const cs = getComputedStyle(el);
      if (cs.animationName === "none") return [];
      const longest = Math.max(...cs.animationDuration.split(",").map((d) => (d.trim().endsWith("ms") ? parseFloat(d) / 1000 : parseFloat(d))));
      return [{ name: cs.animationName, seconds: longest }];
    }),
  );
}

test("con movimiento reducido las animaciones desaparecen o duran prácticamente cero", async ({ page }) => {
  let withMotion = 0;
  for (const path of ["/?ruta=kids", "/misiones", "/mi-robot", "/lecciones/kids-que-es-un-robot", "/?ruta=line", "/labs/protoboard"]) {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto(path);
    await expect(page.locator("main")).toBeVisible();
    withMotion += (await animations(page)).filter((a) => a.seconds > 0.01).length;

    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(path);
    await expect(page.locator("main")).toBeVisible();
    expect((await animations(page)).filter((a) => a.seconds > 0.01), path).toEqual([]);
  }
  // La prueba no es vacía: sin la preferencia sí hay animaciones (p. ej. la entrada de la mascota).
  expect(withMotion).toBeGreaterThan(0);
});

test("pantalla interior Kids: explorar las partes del motor (SCA-04)", async ({ page }, info) => {
  await page.goto("/lecciones/kids-motores-y-engranes");
  await page.getByRole("button", { name: "Siguiente", exact: true }).click();
  await expect(page.getByText("Conoce la pieza")).toBeVisible();
  const coil = page.getByRole("button", { name: "Bobina (rotor)" });
  await coil.click();
  await expect(coil).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText(/al pasar corriente se vuelve un imán/)).toBeVisible();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(page.getByText(/2 de 5 partes descubiertas/)).toBeVisible();
  expect(await audit(page)).toEqual([]);
  await evidence(page, `docs/evidencia/${info.project.name}-kids-anatomia-motor.png`, { scale: "css", fullPage: true });
});

test("barrido: pantalla inicial de cada lección del currículo", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop-chromium", "El barrido completo corre en escritorio; las páginas clave se revisan en móvil.");
  test.setTimeout(600_000);
  const coverage = JSON.parse(readFileSync("docs/CURRICULUM_COVERAGE.json", "utf8")) as { graph: { lessons: { id: string }[] } };
  const results: { id: string; violations: number; rules: string[] }[] = [];
  for (const { id } of coverage.graph.lessons) {
    await page.goto(`/lecciones/${id}`);
    await expect(page.locator("main")).toBeVisible();
    const v = await audit(page);
    results.push({ id, violations: v.length, rules: v.map((x) => x.id) });
  }
  writeFileSync(
    "docs/evidencia/a11y-lecciones.json",
    JSON.stringify(
      {
        tool: "axe-core (@axe-core/playwright) con etiquetas " + TAGS.join(", "),
        scope: "Pantalla inicial de cada lección, escritorio 1440×900, tema claro. Las demás pantallas y la revisión manual no están cubiertas.",
        lessons: results,
      },
      null,
      2,
    ) + "\n",
  );
  const failing = results.filter((r) => r.violations > 0);
  expect(failing, JSON.stringify(failing)).toEqual([]);
});
