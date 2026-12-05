// Uso: node scripts/quality-matrix.mjs
// Escribe docs/CURRICULUM_QUALITY_MATRIX.json desde el contenido publicado y la evidencia del
// repositorio (lib/curriculum/quality.ts). tests/unit/quality-matrix.test.ts falla si el archivo
// no coincide con el contenido actual. Carga TypeScript con jiti.
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createJiti } from "jiti";

const root = fileURLToPath(new URL("..", import.meta.url)).replace(/[\/]$/, "");
const jiti = createJiti(import.meta.url, { alias: { "@": root } });
const { qualityReport } = await jiti.import("../lib/curriculum/quality.ts");
const { collectEvidence } = await jiti.import("../lib/curriculum/quality-evidence.ts");
const { conceptCoverage } = await jiti.import("../lib/curriculum/coverage.ts");

const ids = new Set(conceptCoverage().flatMap((r) => r.interactives));
const report = qualityReport(collectEvidence(root, ids));
// Un concepto por línea: el archivo se revisa en un diff sin cientos de miles de líneas.
const { concepts, ...head } = report;
const body = JSON.stringify(head, null, 2).replace(/\n}$/, "");
const lines = concepts.map((c) => "    " + JSON.stringify(c));
writeFileSync(new URL("../docs/CURRICULUM_QUALITY_MATRIX.json", import.meta.url), `${body},\n  "concepts": [\n${lines.join(",\n")}\n  ]\n}\n`);
for (const m of Object.values(report.metrics)) console.log(`${m.label}: ${m.percent} % (${m.numerator}/${m.denominator})`);
