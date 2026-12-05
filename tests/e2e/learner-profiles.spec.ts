import { expect, test } from "@playwright/test";

/**
 * SCA-14: dos alumnos que comparten navegador. El borrador de Python del perfil principal no
 * aparece en el segundo perfil, y vuelve al regresar al principal.
 */
const LABEL = "Código de Python: Lectura del ADC a voltaje";
const MARK = "# borrador del perfil principal";

test("cada perfil de alumno tiene su propio borrador y avance", async ({ page }) => {
  await page.goto("/labs/editor");
  const editor = page.getByRole("textbox", { name: LABEL });
  await editor.click();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.press("Delete");
  await page.keyboard.insertText(`${MARK}\nprint(1)\n`);
  await page.reload();
  await expect(page.getByRole("textbox", { name: LABEL })).toContainText(MARK);

  await page.goto("/cuenta");
  await expect(page.getByTestId("learner-active")).toHaveText("Perfil principal");
  await page.getByRole("button", { name: "Agregar perfil" }).click();
  await expect(page.getByTestId("learner-active")).not.toHaveText("Perfil principal");
  const alias = await page.getByTestId("learner-active").textContent();

  await page.goto("/labs/editor");
  await expect(page.getByRole("textbox", { name: LABEL })).not.toContainText(MARK);

  await page.goto("/cuenta");
  await page.getByRole("listitem").filter({ hasText: "Perfil principal" }).getByRole("button", { name: "Usar este perfil" }).click();
  await expect(page.getByTestId("learner-active")).toHaveText("Perfil principal");
  await page.goto("/labs/editor");
  await expect(page.getByRole("textbox", { name: LABEL })).toContainText(MARK);

  // Borrar el segundo perfil elimina sus datos de este navegador.
  await page.goto("/cuenta");
  const row = page.getByRole("listitem").filter({ hasText: alias! });
  await row.getByRole("button", { name: "Borrar" }).click();
  await page.getByRole("button", { name: "Borrar perfil" }).click();
  await expect(page.getByRole("listitem").filter({ hasText: alias! })).toHaveCount(0);
  const leftovers = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.includes("@l-")));
  expect(leftovers).toEqual([]);
});
