// Uso: node scripts/lesson-outlines.mjs
// Escribe content/lessons/outlines.json: el esquema ligero de cada lección (lib/lessons/outline.ts)
// que usan las páginas de inicio, misiones, academia y coach para no descargar todo el contenido.
// tests/unit/lesson-outline.test.ts falla si el archivo no coincide con las lecciones.
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createJiti } from "jiti";

const root = fileURLToPath(new URL("..", import.meta.url)).replace(/[\/]$/, "");
const jiti = createJiti(import.meta.url, { alias: { "@": root } });
const { LESSONS } = await jiti.import("../content/lessons/index.ts");
const { outlineOf } = await jiti.import("../lib/lessons/outline.ts");

const outlines = LESSONS.map(outlineOf);
writeFileSync(new URL("../content/lessons/outlines.json", import.meta.url), JSON.stringify(outlines) + "\n");
console.log(`${outlines.length} esquemas`);
