// Capturas de revisión visual del rediseño (antes y después).
// Uso: node scripts/capture-screens.mjs <carpeta de salida> [base=http://127.0.0.1:3002]
// Variables: VIEWPORTS=desktop,tablet,mobile · THEME=light|dark · MOTION=reduce
// Requiere el build de producción en marcha y Chrome instalado (canal «chrome» de Playwright).
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "@playwright/test";

const [out, base = "http://127.0.0.1:3002"] = process.argv.slice(2);
if (!out) throw new Error("Falta la carpeta de salida.");
mkdirSync(out, { recursive: true });

const SIZES = { desktop: { width: 1440, height: 900 }, tablet: { width: 820, height: 1180 }, mobile: { width: 390, height: 844 } };
const viewports = (process.env.VIEWPORTS ?? "desktop,tablet,mobile").split(",");

/** [nombre, ruta, ruta del alumno guardada] */
const SCREENS = [
  ["kids-inicio", "/?ruta=kids", "kids"],
  ["kids-misiones", "/misiones", "kids"],
  ["kids-leccion", "/lecciones/kids-que-es-un-robot", "kids"],
  ["kids-mi-robot", "/mi-robot", "kids"],
  ["kids-arena", "/arena/kids", "kids"],
  ["eng-inicio", "/?ruta=line", "line"],
  ["eng-academia", "/academia/line", "line"],
  ["eng-leccion-matematica", "/lecciones/line-matematicas-aplicadas", "line"],
  ["eng-leccion-electronica", "/lecciones/eng-ley-de-ohm", "line"],
  ["eng-leccion-programacion", "/lecciones/line-lenguajes-y-datos", "line"],
  ["eng-laboratorio", "/laboratorio", "line"],
  ["eng-simulador", "/labs/editor", "line"],
  ["eng-proyectos", "/proyectos", "maze"],
  ["coach", "/coach", null],
];

const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL ?? "chrome" });
for (const vp of viewports) {
  const context = await browser.newContext({
    viewport: SIZES[vp],
    colorScheme: process.env.THEME === "dark" ? "dark" : "light",
    reducedMotion: process.env.MOTION === "reduce" ? "reduce" : "no-preference",
  });
  for (const [name, path, route] of SCREENS) {
    const page = await context.newPage();
    if (route) await page.addInitScript((r) => localStorage.setItem("robotics-academy:experience:v1", r), route);
    await page.goto(base + path, { waitUntil: "networkidle" });
    await page.waitForTimeout(600);
    await page.screenshot({ path: join(out, `${vp}-${name}.png`), fullPage: false });
    await page.close();
  }
  await context.close();
}
await browser.close();
console.log(`Capturas en ${out}`);
