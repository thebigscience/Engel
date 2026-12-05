import { expect, test, type Page, type TestInfo } from "@playwright/test";

/**
 * Recorridos de usabilidad por persona (sección 25 del encargo). Cada recorrido sigue lo que
 * haría esa persona desde la primera pantalla, comprueba que la acción siguiente sea
 * evidente, que el progreso se guarde y se recupere, y guarda capturas para la revisión visual
 * en docs/evidencia/personas. Se ejecuta en escritorio, tableta y móvil.
 *
 * Superar estos recorridos no demuestra eficacia pedagógica: eso requiere validación con
 * estudiantes reales (ver docs/PEDAGOGICAL_AUDIT.md).
 */

function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  return errors;
}

async function shot(page: Page, info: TestInfo, name: string) {
  // El menú lateral de móvil y tableta se cierra con una transición: la captura espera a que termine.
  await expect(page.locator(".shell")).toHaveAttribute("data-drawer", "closed");
  await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== "running"));
  await page.screenshot({ scale: "css", fullPage: false, path: `docs/evidencia/personas/${info.project.name}-${name}.png` });
}

async function fits(page: Page, where: string) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), `${where}: sin desplazamiento horizontal`).toBe(true);
  await expect(page.locator("h1"), `${where}: un título principal`).toHaveCount(1);
}

const sidebar = (page: Page) => page.getByRole("complementary", { name: "Navegación principal" });

/** Kids usa su propio shell: pestañas arriba (o abajo en teléfono) en lugar del menú lateral. */
async function isKids(page: Page): Promise<boolean> {
  const shell = page.locator('.shell[data-experience="kids"]');
  // «/» es estático: la ruta de la URL se lee al hidratar y hasta entonces se ve el shell general.
  // Si la URL pide Kids, se espera a que aparezca su shell en vez de decidir antes de hidratar.
  if (new URL(page.url()).searchParams.get("ruta") === "kids") {
    await expect(shell).toBeVisible();
    return true;
  }
  return (await shell.count()) > 0;
}

async function kidsNav(page: Page) {
  const top = page.getByRole("navigation", { name: "Navegación principal", exact: true });
  return (await top.isVisible()) ? top : page.getByRole("navigation", { name: "Navegación principal (inferior)" });
}

/** Abre el menú en móvil y tableta, sigue un enlace de la navegación principal. */
async function goNav(page: Page, name: string) {
  if (await isKids(page)) {
    await (await kidsNav(page)).getByRole("link", { name, exact: true }).click();
    return;
  }
  const menu = page.getByRole("button", { name: "Abrir menú" });
  if (await menu.isVisible()) await menu.click();
  await sidebar(page).getByRole("link", { name, exact: true }).click();
}

/** Selector de experiencias del modo demostración (sin cuenta): fuera de la navegación principal. */
async function goDemo(page: Page, name: string) {
  if (await isKids(page)) {
    await page.getByRole("button", { name: "Más", exact: true }).click();
  } else {
    const menu = page.getByRole("button", { name: "Abrir menú" });
    if (await menu.isVisible()) await menu.click();
  }
  await page.getByRole("navigation", { name: /Modo demostración/ }).getByRole("link", { name, exact: true }).click();
}

async function primaryNav(page: Page): Promise<string[]> {
  if (await isKids(page)) {
    const names = await (await kidsNav(page)).getByRole("link").allInnerTexts();
    return names.map((n) => n.trim()).filter(Boolean);
  }
  const menu = page.getByRole("button", { name: "Abrir menú" });
  const opened = await menu.isVisible();
  if (opened) await menu.click();
  const names = await sidebar(page).getByRole("navigation").first().getByRole("link").allInnerTexts();
  if (opened) await page.keyboard.press("Escape");
  return names.map((n) => n.trim()).filter(Boolean);
}

test.describe.configure({ mode: "parallel" });

test("Persona 1 · primaria sin conocimientos: elige Kids, empieza una misión y la retoma", async ({ page }, info) => {
  const errors = trackErrors(page);
  // Sin cuenta (modo demostración) un adulto elige la experiencia; un alumno con cuenta no la elige.
  await page.goto("/");
  await goDemo(page, "Kids");
  await expect(page).toHaveURL(/ruta=kids/);

  // Tres espacios y una sola acción principal.
  expect(await primaryNav(page)).toEqual(["Inicio", "Misiones", "Mi robot"]);
  const start = page.getByRole("link", { name: /Empezar misión/ });
  await expect(start).toBeVisible();
  await expect(page.getByText(/^0 de \d+ misiones logradas/)).toBeVisible();
  await fits(page, "inicio kids");
  await shot(page, info, "p1-inicio");

  await start.click();
  await expect(page).toHaveURL(/\/lecciones\/kids-/);
  await fits(page, "primera misión");
  await shot(page, info, "p1-mision");
  await page.getByRole("button", { name: "Siguiente", exact: true }).click();

  // Recuperación: al volver a Inicio, la misma misión aparece para continuar.
  await page.goto("/");
  await expect(page.getByRole("link", { name: /Continuar misión/ })).toBeVisible();
  await shot(page, info, "p1-continuar");

  await goNav(page, "Misiones");
  await expect(page.getByRole("heading", { level: 1, name: "Tus misiones" })).toBeVisible();
  // Una estación elegida (la actual) y su panel con la siguiente misión marcada.
  await expect(page.getByRole("list", { name: "Estaciones del recorrido" }).getByRole("button", { pressed: true })).toHaveCount(1);
  await expect(page.locator('#capitulo [aria-current="step"]')).toHaveCount(1);
  await fits(page, "misiones");
  await shot(page, info, "p1-misiones");

  await goNav(page, "Mi robot");
  await expect(page.getByRole("heading", { level: 1, name: "Mi robot" })).toBeVisible();
  await expect(page.getByText("Falta").first()).toBeVisible();
  await fits(page, "mi robot");
  await shot(page, info, "p1-mi-robot");
  expect(errors).toEqual([]);
});

test("Persona 2 · primaria que ya programa con bloques: arena de bloques y bitácora ilustrada", async ({ page }, info) => {
  const errors = trackErrors(page);
  await page.goto("/?ruta=kids");
  await goNav(page, "Misiones");
  // Puede ver capítulos más adelante sin perder de vista la misión actual.
  await page.getByRole("button", { name: /Taller de órdenes/ }).click();
  await expect(page.getByRole("heading", { level: 2, name: "Piensa como robot" })).toBeVisible();
  await expect(page.getByRole("list", { name: "Misiones de Taller de órdenes" }).getByRole("link").first()).toBeVisible();
  await shot(page, info, "p2-capitulo");

  await goNav(page, "Mi robot");
  await page.getByRole("link", { name: "Pon a prueba tu robot con bloques" }).click();
  await expect(page).toHaveURL(/\/arena\/kids$/);
  const block = (name: string) => page.getByRole("group", { name: /Bloques disponibles/ }).getByRole("button", { name, exact: true });
  await expect(async () => {
    await block("Avanzar").click();
    await expect(page.getByLabel(/1 bloque usado/)).toBeVisible({ timeout: 1000 });
  }).toPass();
  await block("Avanzar").click();
  await page.getByRole("button", { name: "Ir", exact: true }).click();
  await expect(page.getByText("¡Llegaste!")).toBeVisible({ timeout: 5000 });
  await fits(page, "arena kids");
  await shot(page, info, "p2-arena");

  // Bitácora: sin datos personales, guarda y sobrevive a la recarga.
  await page.goto("/mi-robot");
  const log = page.getByRole("region", { name: "Mi bitácora" });
  await expect(log.getByText(/no escribas tu nombre/i)).toBeVisible();
  await log.getByText("Motor", { exact: true }).click();
  await log.getByLabel("¿Qué probé?").fill("Dos bloques Avanzar en el nivel 1.");
  await log.getByLabel("¿Cómo lo mejoré?").fill("Quité un bloque que sobraba.");
  await log.getByRole("button", { name: "Guardar en la bitácora" }).click();
  await page.reload();
  await expect(page.getByRole("list", { name: "Entradas de la bitácora" })).toContainText("Quité un bloque que sobraba.");
  await shot(page, info, "p2-bitacora");
  expect(errors).toEqual([]);
});

test("Persona 3 · secundaria principiante: Inicio, Aprender y diagnóstico de un error frecuente", async ({ page }, info) => {
  const errors = trackErrors(page);
  await page.goto("/?ruta=line");
  expect(await primaryNav(page)).toEqual(["Inicio", "Aprender", "Laboratorio", "Mis proyectos"]);
  await expect(page.getByRole("link", { name: /Empezar misión/ })).toBeVisible();
  await fits(page, "inicio line");
  await shot(page, info, "p3-inicio");

  await goNav(page, "Aprender");
  await expect(page).toHaveURL(/\/academia\/line/);
  await fits(page, "aprender line");
  await shot(page, info, "p3-aprender");

  await page.goto("/lecciones/line-circuitos-y-energia");
  const input = page.getByLabel(/Un sensor consume 20 mA a 5 V/);
  await expect(async () => {
    await input.fill("0.25");
    await page.getByRole("button", { name: "Comprobar", exact: true }).first().click();
    await expect(page.getByText("Usaste mA como si fueran A.")).toBeVisible({ timeout: 1000 });
  }).toPass();
  await shot(page, info, "p3-error-frecuente");
  await input.fill("250");
  await page.getByRole("button", { name: "Comprobar", exact: true }).first().click();
  await expect(page.getByText("Correcto.").first()).toBeVisible();

  // Autosave: la respuesta sigue ahí al recargar.
  await page.reload();
  await expect(page.getByLabel(/Un sensor consume 20 mA a 5 V/)).toHaveValue("250");
  await fits(page, "lección line");
  expect(errors).toEqual([]);
});

test("Persona 4 · Rescue Line: laboratorio de control, arena y atlas del sensor", async ({ page }, info) => {
  const errors = trackErrors(page);
  await page.goto("/lecciones/line-control-pid");
  // El experimento guiado pide una predicción antes de tocar el simulador.
  await expect(page.getByRole("button", { name: "Guardar predicción" }).first()).toBeVisible();
  const ki = page.getByLabel(/^Ki.*valor exacto/).first();
  await expect(ki).toBeVisible();
  await ki.fill("10");
  await ki.press("Tab");
  await shot(page, info, "p4-pid");

  await page.goto("/?ruta=line");
  await goNav(page, "Laboratorio");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Experimenta, prueba y consulta");
  await page.getByRole("link", { name: /Simuladores de pista/ }).click();
  await expect(page).toHaveURL(/\/arena$/);
  await expect(page.getByRole("heading", { level: 1, name: "Pon a prueba tu robot virtual" })).toBeVisible();
  await page.getByRole("main").getByRole("link", { name: /Seguidor de línea/ }).click();
  await expect(page).toHaveURL(/\/arena\/linea$/);
  await expect(page.getByRole("button", { name: "Arrancar" })).toBeVisible();
  await fits(page, "arena line");
  await shot(page, info, "p4-arena");

  await page.goto("/biblioteca/tcrt5000");
  for (const h of ["Cómo funciona", "Conexión de ejemplo", "Programa de prueba", "Ficha técnica"]) await expect(page.getByRole("heading", { level: 2, name: h })).toBeVisible();
  await fits(page, "atlas tcrt5000");
  await shot(page, info, "p4-atlas");
  expect(errors).toEqual([]);
});

test("Persona 5 · Rescue Maze: búsqueda en grafos, arena y bitácora de ingeniería", async ({ page }, info) => {
  const errors = trackErrors(page);
  await page.goto("/?ruta=maze");
  await goNav(page, "Aprender");
  await expect(page).toHaveURL(/\/academia\/maze/);
  await shot(page, info, "p5-aprender");

  await page.goto("/lecciones/maze-busqueda-en-grafos");
  await expect(page.getByRole("button", { name: "Comprobar orden" }).first()).toBeVisible();
  await fits(page, "lección maze");
  await shot(page, info, "p5-leccion");

  await page.goto("/arena/laberinto");
  await expect(page.getByRole("button", { name: "Comparar ahora" })).toBeVisible();
  await page.getByRole("button", { name: "Comparar ahora" }).click();
  await expect(page.getByRole("table", { name: "Resultado de cada algoritmo" })).toBeVisible();
  await fits(page, "arena maze");
  await shot(page, info, "p5-arena");

  await page.goto("/?ruta=maze");
  await goNav(page, "Mis proyectos");
  await expect(page.getByRole("heading", { level: 1, name: "Tu robot, tus pruebas y tu bitácora" })).toBeVisible();
  await page.getByLabel("Proyecto").fill("Exploración con DFS");
  await page.getByLabel(/^Hipótesis/).fill("DFS + ruta BFS llega en menos pasos que la mano izquierda.");
  await page.getByLabel(/^Resultado/).fill("Mano izquierda agotó pasos; DFS llegó.");
  await page.getByRole("button", { name: "Guardar entrada" }).click();
  await page.reload();
  await expect(page.getByRole("list", { name: "Entradas de la bitácora de ingeniería" })).toContainText("Exploración con DFS");
  await fits(page, "mis proyectos");
  await shot(page, info, "p5-proyectos");
  expect(errors).toEqual([]);
});

test("Persona 6 · preparatoria avanzado: especializaciones y límites declarados", async ({ page }, info) => {
  const errors = trackErrors(page);
  await page.goto("/academia/maze");
  const spec = page.getByRole("region", { name: "Especializaciones" });
  await expect(spec).toBeVisible();
  // Para quien empieza quedan cerradas; un avanzado puede verlas de todos modos.
  await expect(spec.getByText(/llevas 0/)).toBeVisible();
  await expect(async () => {
    const details = spec.locator("details");
    if (!(await details.evaluate((d) => (d as HTMLDetailsElement).open))) await spec.getByText("Ver los temas de todos modos").click();
    await expect(spec.getByRole("link").first()).toBeVisible({ timeout: 1000 });
  }).toPass();
  await shot(page, info, "p6-especializaciones");

  await page.goto("/lecciones/spec-sistemas");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await fits(page, "especialización");
  await shot(page, info, "p6-sistemas");

  // La plataforma no finge ROS 2: el código dice que requiere ROS 2 instalado.
  const html = await page.content();
  expect(html).not.toMatch(/simulador de ROS 2/i);
  expect(errors).toEqual([]);
});

test("Persona 7 · coach: panel del equipo, vista de tabla y ayuda", async ({ page }, info) => {
  const errors = trackErrors(page);
  await page.goto("/?ruta=line");
  // El alumno ya no ve el enlace al panel; en modo demostración se llega desde el selector.
  await goDemo(page, "Coach");
  await expect(page).toHaveURL(/\/coach$/);
  await expect(page.getByLabel("Equipo", { exact: true })).toBeVisible();
  await fits(page, "coach");
  await shot(page, info, "p7-coach");
  const table = page.getByRole("button", { name: /tabla/i }).first();
  if (await table.isVisible()) {
    await table.click();
    await expect(page.getByRole("table").first()).toBeVisible();
  }
  await shot(page, info, "p7-coach-tabla");

  await page.goto("/ayuda");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByText(/no hay un tutor automático|no hay tutor/i).first()).toBeVisible();
  await fits(page, "ayuda");
  await shot(page, info, "p7-ayuda");
  expect(errors).toEqual([]);
});
