import { expect, test } from "@playwright/test";

/**
 * SCA-34: el HTML que envía el servidor ya trae el shell de la experiencia pedida. Se lee la
 * respuesta sin ejecutar JavaScript: si el servidor dibujara Engineering y el cliente cambiara a
 * Kids al hidratar, el alumno vería ese cambio.
 */
const cases = [
  { url: "/?ruta=kids", experience: "kids" },
  { url: "/?ruta=line", experience: "engineering" },
  { url: "/?ruta=maze", experience: "engineering" },
  { url: "/misiones", experience: "kids" },
  { url: "/academia/line", experience: "engineering" },
] as const;

for (const c of cases) {
  test(`HTML del servidor de ${c.url} trae el shell ${c.experience}`, async ({ request }) => {
    const res = await request.get(c.url);
    expect(res.ok()).toBe(true);
    const html = await res.text();
    const shells = [...html.matchAll(/class="shell[^"]*"[^>]*data-experience="(kids|engineering)"/g)].map((m) => m[1]);
    expect(shells, "exactamente un shell").toHaveLength(1);
    expect(shells[0]).toBe(c.experience);
  });
}

test("«/» sin ruta lleva antes de pintar a la ruta guardada en el navegador", async ({ page }) => {
  await page.goto("/?ruta=kids");
  await expect(page.locator('.shell[data-experience="kids"]')).toBeVisible();
  await page.goto("/");
  await expect(page).toHaveURL(/\?ruta=kids$/);
  await expect(page.locator('.shell[data-experience="kids"]')).toBeVisible();
});
