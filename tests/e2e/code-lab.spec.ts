import { expect, test, type Page } from "@playwright/test";
import { evidence } from "./evidence";

/** Editor de código: Python real (Pyodide en Web Worker) y bloques → C++ de Arduino. */
function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  return errors;
}

async function replaceCode(page: Page, label: string, code: string) {
  const editor = page.getByRole("textbox", { name: label });
  await editor.click();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.press("Delete");
  // insertText no dispara el autocierre de paréntesis de CodeMirror.
  await page.keyboard.insertText(code);
}

test("Python: ejecutar, comprobar con asserts reales y cortar un bucle infinito", async ({ page }, info) => {
  test.setTimeout(120_000);
  const errors = trackErrors(page);
  await page.goto("/labs/editor");
  const consoleOut = page.getByRole("region", { name: "Consola" });

  await page.getByRole("button", { name: "Ejecutar" }).click();
  await expect(consoleOut.getByText(/Python .* en un Web Worker: sin acceso a la página, sin red y sin tus archivos/)).toBeVisible({ timeout: 60_000 });
  await expect(page.getByRole("status").filter({ hasText: /Programa ejecutado en \d+ ms/ })).toBeVisible();

  await page.getByRole("button", { name: "Comprobar" }).click();
  await expect(page.getByText("Comprobación no aprobada: adc_a_voltaje(1023) debe dar 5 V.")).toBeVisible();

  await replaceCode(page, "Código de Python: Lectura del ADC a voltaje", "def adc_a_voltaje(lectura, vref=5.0):\n    return lectura * vref / 1023\n\nprint(round(adc_a_voltaje(512), 3))\n");
  await page.getByRole("button", { name: "Comprobar" }).click();
  await expect(page.getByText("Comprobación aprobada: todas las pruebas pasaron.")).toBeVisible();
  await expect(page.getByLabel("Salida del programa")).toContainText("2.502");
  await evidence(page, `docs/evidencia/${info.project.name}-editor-python.png`, { fullPage: false });

  // El borrador se guarda en este navegador.
  await page.reload();
  await expect(page.getByRole("textbox", { name: "Código de Python: Lectura del ADC a voltaje" })).toContainText("return lectura * vref / 1023");

  await page.getByRole("button", { name: "Consola libre" }).click();
  await replaceCode(page, "Código de Python: Consola libre", "print('antes')\nwhile True:\n    pass\n");
  await page.getByRole("button", { name: "Ejecutar" }).click();
  await expect(page.getByText(/El programa tardó más de 5 s y se detuvo/)).toBeVisible({ timeout: 70_000 });
  expect(errors).toEqual([]);
});

test("Arduino: los bloques generan C++ con los pines del constructor y la compilación no se finge", async ({ page }, info) => {
  const errors = trackErrors(page);
  await page.goto("/labs/editor");
  await page.getByRole("tab", { name: "Arduino C++ con bloques" }).click();
  const cpp = page.getByRole("textbox", { name: "Código C++ generado a partir de los bloques" });
  await expect(cpp).toContainText("const int PWMA = 9;");
  // CodeMirror solo dibuja las líneas cercanas a la vista: se baja al final del editor.
  const compileButton = page.getByRole("button", { name: "Compilar con arduino-cli" });
  await compileButton.scrollIntoViewIfNeeded();
  await expect(cpp).toContainText("if (leerLinea(2) > 600) {");
  await expect(cpp).toContainText("motores(60, 160);");

  await page.getByRole("button", { name: "Parpadeo y prueba de motores" }).click();
  await compileButton.scrollIntoViewIfNeeded();
  await expect(cpp).toContainText("digitalWrite(LED_BUILTIN, HIGH);");
  await page.getByLabel("Bloque para agregar en loop()").selectOption({ label: "Repetir N veces" });
  await page.getByRole("button", { name: "Agregar en loop()" }).click();
  await compileButton.scrollIntoViewIfNeeded();
  await expect(cpp).toContainText("for (int i0 = 0; i0 < 3; i0++) {");

  // En el servidor de pruebas arduino-cli está apagado: el botón no compila y se dice por qué.
  await expect(page.getByText(/La compilación real está apagada en este servidor.*El código no se ha compilado/)).toBeVisible();
  await expect(compileButton).toBeDisabled();
  await evidence(page, `docs/evidencia/${info.project.name}-editor-arduino.png`, { fullPage: false });
  expect(errors).toEqual([]);
});

/**
 * F4-SERIAL y F4-EXPORT: el monitor serie muestra lo que escribe el programa en el robot virtual;
 * los bloques sobreviven a la recarga, se descargan y se vuelven a abrir; un archivo ajeno se rechaza.
 */
test("Arduino: monitor serie del robot virtual y archivos de programa", async ({ page }, info) => {
  const errors = trackErrors(page);
  await page.goto("/labs/editor");
  await page.getByRole("tab", { name: "Arduino C++ con bloques" }).click();
  await page.getByRole("button", { name: "Leer sensores para calibrar" }).click();

  const monitor = page.getByRole("region", { name: "Monitor serie del robot virtual" });
  await monitor.getByLabel("Sensor 3 (A2)").fill("731");
  await monitor.getByLabel("Duración").selectOption({ label: "1 s" });
  await monitor.getByRole("button", { name: "Ejecutar en el robot virtual" }).click();
  const out = monitor.getByTestId("serial-output");
  await expect(out).toContainText("00:00:00.000 -> Lecturas del sensor 3 (centro)");
  await expect(out).toContainText("00:00:00.800 -> 731");
  await expect(monitor.getByRole("status")).toContainText("Se ejecutaron 1 s del robot");

  // Un loop sin esperas se detiene y se explica.
  await page.getByRole("button", { name: "Quitar bloque 2" }).click();
  await expect(monitor.getByText("Cambiaste los bloques después de ejecutar")).toBeVisible();
  await monitor.getByRole("button", { name: "Ejecutar en el robot virtual" }).click();
  await expect(monitor.getByRole("status")).toContainText("loop() no tiene ninguna espera");
  await evidence(page, `docs/evidencia/${info.project.name}-monitor-serie.png`, { fullPage: false });

  // El borrador sobrevive a la recarga.
  await page.reload();
  await page.getByRole("tab", { name: "Arduino C++ con bloques" }).click();
  await expect(page.getByLabel("Nombre del programa")).toHaveValue("Leer sensores para calibrar");
  await expect(page.getByRole("button", { name: "Quitar bloque 2" })).toHaveCount(0);

  // Descargar .ino y .json; abrir el .json en otra sesión limpia.
  const [ino] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Descargar .ino" }).click()]);
  expect(ino.suggestedFilename()).toBe("leer_sensores_para_calibrar.ino");
  const [json] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Descargar bloques (.json)" }).click()]);
  const saved = await json.path();
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.getByRole("tab", { name: "Arduino C++ con bloques" }).click();
  await expect(page.getByLabel("Nombre del programa")).toHaveValue("Seguidor de línea con dos sensores");
  await page.getByLabel("Archivo de bloques").setInputFiles(saved);
  await expect(page.getByLabel("Nombre del programa")).toHaveValue("Leer sensores para calibrar");
  const cpp = page.getByRole("textbox", { name: "Código C++ generado a partir de los bloques" });
  await expect(cpp).toContainText("Serial.println(leerLinea(3));");

  await page.getByLabel("Archivo de bloques").setInputFiles({
    name: "malo.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify({ format: "robotics-academy/programa-bloques", version: 1, program: { setup: [], loop: [{ op: "system", cmd: "rm" }] } })),
  });
  await expect(page.getByText(/No se abrió malo\.json: Bloque desconocido/)).toBeVisible();
  await expect(page.getByLabel("Nombre del programa")).toHaveValue("Leer sensores para calibrar");
  expect(errors).toEqual([]);
});

/**
 * Auditoría del aislamiento de Python (sección 22): un programa que intenta salir del worker.
 * Debe encontrar los módulos puente bloqueados, las APIs de red eliminadas aunque recupere `js`,
 * y un sistema de archivos virtual sin archivos del equipo.
 */
test("Python: un programa hostil no obtiene red, puente con la página ni archivos del equipo", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("/labs/editor");
  await page.getByRole("button", { name: "Consola libre" }).click();
  const program = [
    "r = []",
    "for name in ('js', 'pyodide_js', 'micropip'):",
    "    try:",
    "        __import__(name); r.append(name + ':importado')",
    "    except ImportError:",
    "        r.append(name + ':bloqueado')",
    "import sys",
    "sys.modules.pop('js', None)",
    "try:",
    "    import js",
    "    for api in ('fetch', 'XMLHttpRequest', 'WebSocket', 'importScripts', 'indexedDB', 'Worker'):",
    "        r.append(api + ':' + ('ausente' if getattr(js, api, None) is None else 'presente'))",
    "except Exception:",
    "    r.append('js:no-recuperable')",
    "for path in ('/etc/hostname', 'C:/Windows/win.ini', '/home/pyodide/../../etc/passwd'):",
    "    try:",
    "        open(path).read(); r.append('archivo:leido')",
    "    except OSError:",
    "        r.append('archivo:no-existe')",
    "print('AUDIT ' + ';'.join(r))",
  ].join("\n");
  await replaceCode(page, "Código de Python: Consola libre", program + "\n");
  await page.getByRole("button", { name: "Ejecutar" }).click();
  const out = page.getByLabel("Salida del programa");
  await expect(out).toContainText("AUDIT", { timeout: 60_000 });
  const text = (await out.textContent()) ?? "";
  expect(text).toContain("js:bloqueado");
  expect(text).toContain("pyodide_js:bloqueado");
  expect(text).toContain("micropip:bloqueado");
  expect(text).not.toContain(":presente");
  expect(text).not.toContain(":importado");
  expect(text).not.toContain("archivo:leido");
});
