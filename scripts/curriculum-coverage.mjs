// Uso: node scripts/curriculum-coverage.mjs
// Escribe docs/CURRICULUM_COVERAGE.json y docs/CURRICULUM_COVERAGE.md a partir del contenido
// publicado (lib/curriculum/coverage.ts). No hay cifras escritas a mano: si cambias una lección,
// vuelve a ejecutar este script; tests/unit/curriculum-coverage.test.ts falla si los archivos
// no coinciden con el contenido.
//
// Carga TypeScript con jiti (ya presente en node_modules como dependencia de Tailwind).
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createJiti } from "jiti";

const root = fileURLToPath(new URL("..", import.meta.url));
const jiti = createJiti(import.meta.url, { alias: { "@": root.replace(/[\\/]$/, "") } });
const { publishedCoverageReport } = await jiti.import("../lib/curriculum/coverage.ts");

const r = publishedCoverageReport();
writeFileSync(new URL("../docs/CURRICULUM_COVERAGE.json", import.meta.url), JSON.stringify(r, null, 2) + "\n");

const STATUS = { integrado: "Integrado", parcial: "Parcial", "no-implementado": "No implementado" };
const PATHWAY = { kids: "Kids", line: "Line", maze: "Maze", spec: "Especialización" };
const cell = (s) => String(s).replace(/\|/g, "\\|").replace(/\r?\n/g, " ");
const table = (head, rows) => [`| ${head.join(" | ")} |`, `| ${head.map(() => "---").join(" | ")} |`, ...rows.map((row) => `| ${row.map(cell).join(" | ")} |`)].join("\n");

const t = r.totals;
const byKind = r.graph.edges.reduce((acc, e) => ((acc[e.kind] = (acc[e.kind] ?? 0) + 1), acc), {});
const statusCount = r.resources.reduce((acc, x) => ((acc[x.status] = (acc[x.status] ?? 0) + 1), acc), {});
const m = r.metrics;
const issues = r.graphIssues;

const md = `# Cobertura curricular

Generado con \`node scripts/curriculum-coverage.mjs\` a partir del contenido publicado. No edites este archivo a mano: \`tests/unit/curriculum-coverage.test.ts\` comprueba que coincide con las lecciones.

Fuente: ${r.source}.

## Resumen

${table(
  ["Elemento de la matriz", "Total", "Cubierto"],
  [
    ["Conceptos (secciones 1 a 4)", t.concepts, `${t.covered} en ${t.lessons} lecciones`],
    ["Recursos generales (sección 5)", t.resources, `${statusCount.integrado ?? 0} integrados, ${statusCount.parcial ?? 0} parciales, ${statusCount["no-implementado"] ?? 0} no implementados`],
    ["Diferenciación primaria y secundaria (sección 6)", t.differentiation, `${r.differentiation.filter((d) => d.status === "integrado").length} integradas, ${r.differentiation.filter((d) => d.status === "parcial").length} parciales`],
    ["Elementos de estructura por concepto (sección 7)", t.structureElements, `${r.elements.filter((e) => e.missing === 0).length} de ${t.structureElements} presentes o justificados en todos los conceptos`],
  ],
)}

Un concepto cuenta como cubierto cuando tiene una unidad publicada con los 14 elementos de la sección 7, cada uno presente o justificado como no pertinente con una razón concreta.

## 1. Conceptos por sección

${table(
  ["Sección", "Título", "Ruta", "Cubiertos", "Lecciones", "Faltan"],
  r.sections.map((s) => [s.code, s.title, PATHWAY[s.pathway], `${s.covered}/${s.total}`, s.lessons, s.missing.length ? s.missing.join(", ") : "—"]),
)}

## 2. Estructura de cada concepto (sección 7)

«No pertinente» significa que la unidad declara por qué el elemento no aplica (por ejemplo, un concepto de definición no tiene experimento de predicción, o un concepto sin programación no lleva código).

${table(
  ["Id", "Elemento", "Presente", "No pertinente (justificado)", "Ausente"],
  r.elements.map((e) => [e.id, e.element, e.present, e.notApplicable, e.missing]),
)}

## 3. Recursos generales (sección 5)

Los recursos se integran en el contexto de cada lección; los que existen como espacio propio se abren desde Laboratorio o Mis proyectos. «Lecciones» cuenta las lecciones que usan alguno de sus modelos o interactivos.

${table(
  ["Id", "Recurso", "Prioridad", "Estado", "Lecciones", "Dónde", "Qué falta"],
  r.resources.map((x) => [x.id, x.resource, x.priority, STATUS[x.status], x.lessons || "—", x.where.length ? x.where.map((w) => `${w.label} (${w.href})`).join("; ") : "Dentro de las lecciones", x.gaps.length ? x.gaps.join(" ") : "—"]),
)}

## 4. Diferenciación pedagógica (sección 6)

${table(
  ["Id", "Característica", "Primaria (Kids)", "Secundaria (Engineering)", "Estado", "Qué falta"],
  r.differentiation.map((d) => [d.id, d.characteristic, d.kidsEvidence, d.engineeringEvidence, STATUS[d.status], d.gaps.length ? d.gaps.join(" ") : "—"]),
)}

### Medición por experiencia

${table(
  ["Indicador", "Kids", "Engineering"],
  [
    ["Conceptos", m.kids.units, m.engineering.units],
    ["Con simulador o interactivo", `${m.kids.interactivePct} %`, `${m.engineering.interactivePct} %`],
    ["Caracteres promedio de la explicación conceptual", m.kids.explainChars, m.engineering.explainChars],
    ["Con fórmula explícita", `${m.kids.formulaPct} %`, `${m.engineering.formulaPct} %`],
    ["Con ejemplo resuelto", `${m.kids.workedPct} %`, `${m.engineering.workedPct} %`],
    ["Controles promedio por simulador de modelo", m.kids.controlsPerSim, m.engineering.controlsPerSim],
    ["Comprobaciones numéricas con diagnóstico de errores frecuentes", m.kids.numericWithMisconceptions, m.engineering.numericWithMisconceptions],
    ["Código mostrado por lenguaje", Object.entries(m.kids.codeLanguages).map(([k, v]) => `${k}: ${v}`).join(", ") || "—", Object.entries(m.engineering.codeLanguages).map(([k, v]) => `${k}: ${v}`).join(", ") || "—"],
  ],
)}

## 5. Grafo de conocimiento

El grafo completo está en \`docs/CURRICULUM_COVERAGE.json\` (\`graph.nodes\`, \`graph.edges\`, \`graph.lessons\`). Cada arista va del concepto base al concepto que lo usa. Las relaciones explícitas se escriben en \`content/curriculum/prerequisites.ts\`; \`lib/curriculum/graph.ts\` las valida (referencias, ciclos, orden de la ruta y reglas entre rutas).

${table(
  ["Dato", "Valor"],
  [
    ["Nodos (conceptos)", r.graph.nodes.length],
    ["Aristas «requiere» (prerrequisito duro)", byKind.requiere ?? 0],
    ["Aristas «recomienda» (repaso útil)", byKind.recomienda ?? 0],
    ["Aristas «relaciona» (sin orden)", byKind.relaciona ?? 0],
    ["Aristas de secuencia dentro de una lección", byKind.secuencia ?? 0],
    ["Conceptos con al menos un «requiere»", new Set(r.graph.edges.filter((e) => e.kind === "requiere").map((e) => e.to)).size],
    ["Requisitos de Maze o especialización que viven en Rescue Line", issues.crossRoute.length],
    ["Lecciones con prerrequisitos", r.graph.lessons.filter((l) => l.prerequisites.length > 0).length],
    ["Aristas hacia conceptos inexistentes", issues.dangling.length],
    ["Ciclos", issues.cycles.length],
    ["Lazos y relaciones duplicadas", issues.selfLoops.length + issues.duplicates.length],
    ["Requisitos fuera de orden o de ruta", issues.order.length],
    ["Conceptos aislados", issues.isolated.length],
    ["Prerrequisitos de lección inexistentes", issues.unknownLessonPrerequisites.length],
  ],
)}

## 6. Concepto por concepto

${table(
  ["Id", "Concepto", "Lección", "Rutas", "Elementos", "Interactivos", "Código"],
  r.concepts.map((c) => [
    c.id,
    c.concept,
    c.lesson,
    c.routes.join(", "),
    c.notApplicable.length ? `${c.present} + ${c.notApplicable.length} no pertinentes` : `${c.present}/14`,
    c.interactives.join(", ") || "—",
    c.codeLanguage ?? "—",
  ]),
)}
`;

writeFileSync(new URL("../docs/CURRICULUM_COVERAGE.md", import.meta.url), md);
console.log(`Conceptos ${t.covered}/${t.concepts} · lecciones ${t.lessons} · aristas ${t.edges} · ciclos ${issues.cycles.length}`);
