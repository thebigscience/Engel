/**
 * Copia a public/vendor los motores que se cargan en el navegador bajo demanda:
 * - OpenCV.js (@techstark/opencv-js, Apache-2.0): Vision Studio.
 * - Pyodide (MPL-2.0): Python en un Web Worker del editor.
 * No se versionan (public/vendor está en .gitignore): salen de node_modules con la versión
 * fijada en package-lock.json. Se ejecuta antes de `dev` y de `build`; si el archivo ya está
 * copiado con el mismo tamaño, no lo vuelve a copiar.
 */
import { copyFileSync, existsSync, mkdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "public", "vendor");

const COPIES = [
  ["node_modules/@techstark/opencv-js/dist/opencv.js", "opencv/opencv.js"],
  ["node_modules/@techstark/opencv-js/LICENSE", "opencv/LICENSE.txt"],
  ["node_modules/pyodide/pyodide.mjs", "pyodide/pyodide.mjs"],
  ["node_modules/pyodide/pyodide.asm.mjs", "pyodide/pyodide.asm.mjs"],
  ["node_modules/pyodide/pyodide.asm.wasm", "pyodide/pyodide.asm.wasm"],
  ["node_modules/pyodide/python_stdlib.zip", "pyodide/python_stdlib.zip"],
  ["node_modules/pyodide/pyodide-lock.json", "pyodide/pyodide-lock.json"],
];

let copied = 0;
for (const [from, to] of COPIES) {
  const src = join(root, from);
  const dst = join(out, to);
  if (!existsSync(src)) {
    console.error(`[vendor] Falta ${from}. Ejecuta npm install.`);
    process.exit(1);
  }
  if (existsSync(dst) && statSync(dst).size === statSync(src).size) continue;
  mkdirSync(dirname(dst), { recursive: true });
  copyFileSync(src, dst);
  copied++;
}

const versions = {
  opencv: JSON.parse(await import("node:fs").then((fs) => fs.readFileSync(join(root, "node_modules/@techstark/opencv-js/package.json"), "utf8"))).version,
  pyodide: JSON.parse(await import("node:fs").then((fs) => fs.readFileSync(join(root, "node_modules/pyodide/package.json"), "utf8"))).version,
};
writeFileSync(join(out, "versions.json"), JSON.stringify(versions, null, 2) + "\n");
writeFileSync(
  join(out, "pyodide", "LICENSE.txt"),
  "Pyodide se distribuye bajo la Mozilla Public License 2.0 (https://www.mozilla.org/MPL/2.0/).\nCódigo fuente: https://github.com/pyodide/pyodide\n",
);
console.log(`[vendor] ${copied ? `${copied} archivos copiados` : "al día"} → public/vendor (OpenCV.js ${versions.opencv}, Pyodide ${versions.pyodide})`);
