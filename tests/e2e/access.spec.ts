import { expect, test, type Page } from "@playwright/test";
import { evidence } from "./evidence";

/**
 * Pantallas de acceso y panel «Mis estudiantes» (32.4, 32.7, 32.8, 32.10).
 * El servidor de pruebas corre en modo demostración (sin Supabase), así que las respuestas de
 * /api/auth y /api/coach se sustituyen aquí con datos sintéticos para recorrer la interfaz. La
 * lógica real de esas rutas, la base de datos y RLS se prueban en tests/unit y tests/integration.
 */

const S1 = "00000000-0000-4000-8000-0000000000a1";
const T1 = "00000000-0000-4000-8000-0000000000e1";

async function mockCoachApi(page: Page) {
  const students = [
    { id: S1, username: "ana.ejemplo", displayName: "Ana", familyName: "Ejemplo", ageBand: "primaria", status: "active", routes: ["kids"], teams: [{ id: T1, name: "Kids A" }], createdAt: "2026-12-01T10:00:00Z" },
    { id: "00000000-0000-4000-8000-0000000000a2", username: "luis.muestra", displayName: "Luis", familyName: "Muestra", ageBand: "secundaria", status: "suspended", routes: ["line", "maze"], teams: [], createdAt: "2026-12-01T10:00:00Z" },
  ];
  const teams = [{ id: T1, name: "Kids A", route: "kids", season: "2027", archivedAt: null, students: 1 }];
  const posted: unknown[] = [];
  await page.route("**/api/coach/estudiantes", async (route) => {
    if (route.request().method() === "GET") return route.fulfill({ json: { students } });
    const body = route.request().postDataJSON() as { alumnos: { displayName: string; familyName?: string; username?: string; routes: string[] }[] };
    posted.push(body);
    return route.fulfill({
      json: {
        results: body.alumnos.map((a, index) =>
          a.username === "ana.ejemplo"
            ? { index, ok: false, errors: ["El usuario «ana.ejemplo» ya existe."] }
            : { index, ok: true, student: { id: `id-${index}`, displayName: a.displayName, familyName: a.familyName, username: a.username ?? "nuevo", password: "nube-faro-pila-31", routes: a.routes } },
        ),
      },
    });
  });
  await page.route("**/api/coach/equipos", (route) => route.fulfill({ json: { teams } }));
  await page.route(`**/api/coach/estudiantes/${S1}/contrasena`, (route) => route.fulfill({ json: { ok: true, password: "taza-rio-sol-58" } }));
  return posted;
}

test("acceso: dos puertas y formulario de estudiante sin correo ni registro", async ({ page }, info) => {
  await page.goto("/ingresar");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("¿Cómo entras hoy?");
  await expect(page.getByRole("link", { name: /Soy estudiante/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Soy coach/ })).toBeVisible();
  await evidence(page, `docs/evidencia/acceso/${info.project.name}-ingresar.png`, { scale: "css" });

  await page.getByRole("link", { name: /Soy estudiante/ }).click();
  await expect(page).toHaveURL(/\/ingresar\/estudiante$/);
  const form = page.locator("form");
  await expect(form.getByLabel("Usuario")).toBeVisible();
  await expect(form.getByLabel("Contraseña", { exact: true })).toBeVisible();
  await expect(form.getByRole("button", { name: "Entrar" })).toBeVisible();
  // Nada más: sin correo, sin registro, sin nivel ni categoría.
  await expect(form.locator("input")).toHaveCount(2);
  await expect(form.locator("select")).toHaveCount(0);
  await expect(form.getByLabel(/correo/i)).toHaveCount(0);
  await expect(form.locator('input[type="email"]')).toHaveCount(0);
  await expect(page.getByRole("link", { name: /crear cuenta|registr/i })).toHaveCount(0);
  await evidence(page, `docs/evidencia/acceso/${info.project.name}-estudiante.png`, { scale: "css" });

  // Error genérico.
  await page.route("**/api/auth/estudiante", (route) => route.fulfill({ status: 401, json: { error: "Usuario o contraseña incorrectos. Si no puedes entrar, pide ayuda a tu coach." } }));
  await form.getByLabel("Usuario").fill("ana.ejemplo");
  await form.getByLabel("Contraseña", { exact: true }).fill("incorrecta");
  await form.getByRole("button", { name: "Entrar" }).click();
  await expect(form.getByRole("alert")).toContainText("pide ayuda a tu coach");
  await evidence(page, `docs/evidencia/acceso/${info.project.name}-estudiante-error.png`, { scale: "css" });

  // Éxito: el servidor decide a dónde va (aquí, Kids).
  await page.unroute("**/api/auth/estudiante");
  await page.route("**/api/auth/estudiante", (route) => route.fulfill({ json: { ok: true, next: "/?ruta=kids" } }));
  await form.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\?ruta=kids/);
});

test("acceso del coach: entrar, recuperar y activar cuenta autorizada", async ({ page }, info) => {
  await page.goto("/ingresar/coach");
  await expect(page.getByLabel("Correo")).toBeVisible();
  await page.getByRole("button", { name: "Olvidé mi contraseña" }).click();
  await expect(page.getByRole("button", { name: "Enviar enlace" })).toBeVisible();
  await expect(page.getByLabel("Contraseña", { exact: true })).toHaveCount(0);
  await page.route("**/api/auth/coach/recuperar", (route) => route.fulfill({ json: { ok: true, message: "Si existe una cuenta de coach con ese correo, te enviamos un enlace para restablecer la contraseña." } }));
  await page.getByLabel("Correo").fill("coach@ejemplo.test");
  await page.getByRole("button", { name: "Enviar enlace" }).click();
  await expect(page.getByRole("status")).toContainText("Si existe una cuenta");
  await page.getByRole("button", { name: "Activar una cuenta autorizada" }).click();
  await expect(page.getByText(/correo que la administración de la academia haya autorizado/)).toBeVisible();
  await evidence(page, `docs/evidencia/acceso/${info.project.name}-coach.png`, { scale: "css" });
});

test("Mi cuenta ya no ofrece registro público ni código de equipo", async ({ page }) => {
  await page.goto("/cuenta");
  await expect(page.locator("h1")).toBeVisible();
  await expect(page.getByRole("button", { name: /crear cuenta|unirme/i })).toHaveCount(0);
  await expect(page.getByLabel(/código de equipo/i)).toHaveCount(0);
});

test("Mis estudiantes: alta individual con ficha, importación con revisión y restablecer", async ({ page }, info) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const posted = await mockCoachApi(page);
  await page.goto("/coach/estudiantes");
  await expect(page.getByRole("heading", { level: 1, name: "Mis estudiantes" })).toBeVisible();
  const table = page.getByRole("table");
  await expect(table.getByRole("rowheader", { name: "Ana Ejemplo" })).toBeVisible();
  await expect(table).toContainText("Suspendida");
  // Ninguna contraseña existente se muestra.
  await expect(page.getByText(/contraseña/i)).toHaveCount(0);
  await evidence(page, `docs/evidencia/acceso/${info.project.name}-mis-estudiantes.png`, { scale: "css" });

  // Filtro por estado.
  await page.getByLabel("Estado").selectOption("suspended");
  await expect(table.getByRole("rowheader")).toHaveCount(1);
  await page.getByLabel("Estado").selectOption("vigentes");

  // Alta individual.
  await page.getByRole("button", { name: "Agregar estudiante" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Nombre", { exact: true }).fill("Sofi");
  await dialog.getByLabel(/Apellidos/).fill("Prueba");
  await expect(dialog.getByText("Si lo dejas vacío se usará «sofi.prueba».")).toBeVisible();
  await dialog.getByLabel("Equipo").selectOption(T1);
  await expect(dialog.getByRole("checkbox", { name: "RoboLine Kids" })).toBeChecked();
  await evidence(page, `docs/evidencia/acceso/${info.project.name}-alta.png`, { scale: "css" });
  await dialog.getByRole("button", { name: "Crear estudiante" }).click();
  await expect(page.getByRole("heading", { name: "Ficha de acceso" })).toBeVisible();
  await expect(page.getByText("nube-faro-pila-31")).toBeVisible();
  const qr = page.getByRole("img", { name: /QR que abre la página de ingreso/ });
  await expect(qr).toBeVisible();
  expect(await qr.getAttribute("src")).toMatch(/^data:image\/png;base64,/);
  await expect(page.getByText(/se muestran ahora y no se guardan/)).toBeVisible();
  await evidence(page, `docs/evidencia/acceso/${info.project.name}-ficha.png`, { scale: "css" });
  expect((posted[0] as { alumnos: { username: string; password?: string }[] }).alumnos[0]).toMatchObject({ username: "sofi.prueba" });
  expect((posted[0] as { alumnos: { password?: string }[] }).alumnos[0]!.password).toBeUndefined();
  await page.getByRole("button", { name: "Cerrar fichas" }).click();
  await expect(page.getByText("nube-faro-pila-31")).toHaveCount(0);

  // Importación con revisión.
  await page.getByRole("button", { name: "Importar lista" }).click();
  const imp = page.getByRole("dialog");
  await imp.getByLabel(/Pega la tabla/).fill("nombre,apellidos,usuario,rutas\nMara,Prueba,,kids\nMara,Prueba,,kids\nAna,Ejemplo,ana.ejemplo,kids\nTeo,Muestra,,futbol\n");
  await imp.getByRole("button", { name: "Revisar antes de crear" }).click();
  await expect(imp.getByText(/2 filas listas para crear, 2 con errores/)).toBeVisible();
  await expect(imp.getByText(/posible duplicado|revisa que no sea un duplicado/)).toBeVisible();
  await expect(imp.getByText(/«ana.ejemplo» ya existe/)).toBeVisible();
  await evidence(page, `docs/evidencia/acceso/${info.project.name}-importar-revision.png`, { scale: "css" });
  await imp.getByRole("button", { name: "Crear 2 estudiantes" }).click();
  await expect(page.getByText("2 estudiantes creados")).toBeVisible();
  await expect(page.getByRole("heading", { name: "2 fichas de acceso" })).toBeVisible();
  const batch = (posted[1] as { alumnos: { username: string }[] }).alumnos.map((a) => a.username);
  expect(batch).toEqual(["mara.prueba", "mara.prueba2"]);
  await page.getByRole("button", { name: "Cerrar fichas" }).click();

  // Ficha del estudiante: restablecer contraseña.
  await page.getByRole("button", { name: "Abrir ficha de Ana" }).click();
  const ed = page.getByRole("dialog");
  await ed.getByRole("tab", { name: "Cuenta y contraseña" }).click();
  await expect(ed.getByText("La contraseña actual no se puede ver.", { exact: false })).toBeVisible();
  await expect(ed.getByRole("button", { name: "Eliminar cuenta y datos" })).toBeDisabled();
  await evidence(page, `docs/evidencia/acceso/${info.project.name}-ficha-estudiante.png`, { scale: "css" });
  await ed.getByRole("button", { name: "Restablecer y ver ficha" }).click();
  await expect(page.getByText("taza-rio-sol-58")).toBeVisible();
  expect(errors).toEqual([]);
});

test("Mis estudiantes sin sesión de coach: estado vacío con salida", async ({ page }) => {
  await page.goto("/coach/estudiantes");
  await expect(page.getByText("Inicia sesión como coach")).toBeVisible();
  await expect(page.getByRole("link", { name: "Ir a ingresar" })).toBeVisible();
});

test("Equipos: crear, asignar en bloque y contenido adicional", async ({ page }, info) => {
  await mockCoachApi(page);
  let created: unknown = null;
  await page.unroute("**/api/coach/equipos");
  await page.route("**/api/coach/equipos", async (route) => {
    if (route.request().method() === "POST") {
      created = route.request().postDataJSON();
      return route.fulfill({ status: 201, json: { id: "nuevo" } });
    }
    return route.fulfill({ json: { teams: [{ id: T1, name: "Kids A", route: "kids", season: "2027", archivedAt: null, students: 1 }] } });
  });
  let members: unknown = null;
  await page.route(`**/api/coach/equipos/${T1}/miembros`, async (route) => {
    members = route.request().postDataJSON();
    return route.fulfill({ json: { added: 1, rejected: 0 } });
  });
  let grants: unknown = null;
  await page.route(`**/api/coach/equipos/${T1}/permisos`, async (route) => {
    if (route.request().method() === "PUT") grants = route.request().postDataJSON();
    return route.fulfill({ json: route.request().method() === "PUT" ? { ok: true } : { permisos: [] } });
  });
  await page.goto("/coach/equipos");
  await expect(page.getByRole("rowheader", { name: "Kids A" })).toBeVisible();
  await page.getByLabel("Nombre").fill("Línea Tarde");
  await page.getByLabel("Categoría").selectOption("line");
  await page.getByRole("button", { name: "Crear equipo" }).click();
  await expect(page.getByText("Equipo creado.")).toBeVisible();
  expect(created).toMatchObject({ nombre: "Línea Tarde", categoria: "line" });
  await evidence(page, `docs/evidencia/acceso/${info.project.name}-equipos.png`, { scale: "css" });

  await page.getByRole("button", { name: "Asignar estudiantes" }).click();
  const d = page.getByRole("dialog");
  await d.getByRole("checkbox", { name: /Seleccionar todos/ }).check();
  await d.getByRole("button", { name: /^Asignar/ }).click();
  await expect(d.getByText("1 asignados.")).toBeVisible();
  expect(members).toEqual({ alumnos: ["00000000-0000-4000-8000-0000000000a2"] });
  await d.getByRole("button", { name: "Cerrar" }).click();

  await page.getByRole("button", { name: "Contenido" }).click();
  const g = page.getByRole("dialog");
  const spec = g.getByRole("checkbox", { name: /especialización/ }).first();
  await spec.check();
  await g.getByRole("button", { name: "Guardar permisos" }).click();
  await expect(g.getByText("Permisos guardados.")).toBeVisible();
  expect((grants as { permisos: { type: string }[] }).permisos[0]!.type).toBe("specialization");
  await evidence(page, `docs/evidencia/acceso/${info.project.name}-equipo-contenido.png`, { scale: "css" });
});
