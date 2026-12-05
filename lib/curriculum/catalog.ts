/**
 * Catálogo curricular oficial de The Big Science Robotics (matriz de 49 páginas).
 *
 * `content/curriculum/matriz.json` es la transcripción estructurada del PDF; ante una
 * discrepancia prevalece el PDF original. Este módulo solo tipa y ordena esos datos: no
 * agrega ni quita registros. Las pruebas verifican los totales (399 conceptos, 28 recursos,
 * 12 registros de diferenciación y 14 elementos de estructura).
 */
import raw from "@/content/curriculum/matriz.json";

export interface MatrixConcept {
  id: string;
  pagina: number;
  concepto: string;
  descripcion: string;
  importancia: string;
  recurso_educativo: string;
}

export interface MatrixResource {
  id: string;
  pagina: number;
  recurso: string;
  funcionalidades: string;
  prioridad: "Muy alta" | "Alta" | "Media" | "Especialización";
}

export interface MatrixDifferentiation {
  id: string;
  pagina: number;
  caracteristica: string;
  primaria: string;
  secundaria: string;
}

export interface MatrixElement {
  id: string;
  pagina: number;
  elemento: string;
  funcion: string;
}

/** Ruta formativa a la que pertenece una sección de conceptos. */
export type Pathway = "kids" | "line" | "maze" | "spec";

export interface ConceptSection {
  /** «1.1», «2.6», «4.1»… */
  code: string;
  title: string;
  pathway: Pathway;
  concepts: MatrixConcept[];
}

interface RawSection {
  titulo: string;
  registros: Record<string, unknown>[];
}

const SECTIONS_RAW = (raw as { secciones: RawSection[] }).secciones;

function sectionCode(title: string): string {
  return title.split(" ")[0]!.replace(/\.$/, "");
}

function pathwayOf(code: string): Pathway {
  if (code.startsWith("1.")) return "kids";
  if (code.startsWith("2.")) return "line";
  if (code.startsWith("3.")) return "maze";
  return "spec";
}

export const CONCEPT_SECTIONS: readonly ConceptSection[] = SECTIONS_RAW.filter((s) => /^[1-4]\.\d/.test(s.titulo)).map((s) => {
  const code = sectionCode(s.titulo);
  return {
    code,
    title: s.titulo.slice(s.titulo.indexOf(" ") + 1),
    pathway: pathwayOf(code),
    concepts: s.registros as unknown as MatrixConcept[],
  };
});

export const CONCEPTS: readonly MatrixConcept[] = CONCEPT_SECTIONS.flatMap((s) => s.concepts);

const BY_ID = new Map(CONCEPTS.map((c) => [c.id, c]));
const SECTION_OF = new Map(CONCEPT_SECTIONS.flatMap((s) => s.concepts.map((c) => [c.id, s] as const)));

export function getConcept(id: string): MatrixConcept | undefined {
  return BY_ID.get(id);
}

export function sectionOf(conceptId: string): ConceptSection | undefined {
  return SECTION_OF.get(conceptId);
}

function sectionRecords<T>(prefix: string): T[] {
  const s = SECTIONS_RAW.find((x) => x.titulo.startsWith(prefix));
  return (s?.registros ?? []) as unknown as T[];
}

export const RESOURCES: readonly MatrixResource[] = sectionRecords<MatrixResource>("5.");
export const DIFFERENTIATION: readonly MatrixDifferentiation[] = sectionRecords<MatrixDifferentiation>("6.");
export const STRUCTURE_ELEMENTS: readonly MatrixElement[] = sectionRecords<MatrixElement>("7.");

export const PATHWAY_LABEL: Record<Pathway, string> = {
  kids: "Primaria · robot seguidor de línea simple",
  line: "Secundaria · Rescue Line (TCRT5000 y cámara)",
  maze: "Secundaria · Rescue Maze",
  spec: "Conocimientos transversales y especializaciones",
};

export function conceptsOfPathway(pathway: Pathway): MatrixConcept[] {
  return CONCEPT_SECTIONS.filter((s) => s.pathway === pathway).flatMap((s) => s.concepts);
}
