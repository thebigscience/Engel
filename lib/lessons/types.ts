/**
 * Modelo de contenido del motor de lecciones (v2).
 *
 * Una lección es contenido versionado (datos), no una página. El reproductor
 * (features/lesson-engine) interpreta estos bloques; la lógica de calificación vive en
 * lib/lessons/grading.ts y los modelos de simulación en simulators/.
 *
 * Reglas:
 * - Todo `id` de bloque es único dentro de la lección y estable entre versiones menores:
 *   el progreso guardado se indexa por él.
 * - Las respuestas correctas viven en el contenido. En fase 1/1.1 todo es cliente; en fase 2
 *   la calificación de evaluaciones sumativas debe moverse al servidor (DATABASE.md,
 *   scoring_spec protegido).
 */

export type Track = "kids" | "engineering";
export type RouteId = "kids" | "line" | "maze";

/** Requisito para poder avanzar después de un bloque interactivo. */
export type Gate = "none" | "attempt" | "correct";

export interface Feedback {
  correct: string;
  /** Mensaje genérico cuando la respuesta no es correcta. */
  incorrect: string;
}

export interface Hinted {
  /** Pistas graduadas: de orientación general a casi la respuesta. Pedirlas no penaliza. */
  hints?: string[];
}

export interface Assessed extends Hinted {
  /** Competencias que este bloque aporta como evidencia. */
  competencies?: string[];
  gate?: Gate;
}

// ---------------------------------------------------------------------------
// Bloques de exposición
// ---------------------------------------------------------------------------

export interface TextBlock {
  kind: "text";
  id: string;
  /** Párrafos. Admite términos de glosario con la sintaxis [[termino-id|texto visible]]. */
  body: string[];
}

export interface CalloutBlock {
  kind: "callout";
  id: string;
  tone: "idea" | "safety" | "warning" | "fact" | "limit";
  title: string;
  body: string;
}

export interface MissionBlock {
  kind: "mission";
  id: string;
  /** Pregunta o misión inicial, corta. */
  question: string;
  /** Ilustración registrada en features/lesson-engine/illustrations. */
  illustration: string;
  /** Frase del asistente robótico (Kids). */
  companionLine?: string;
}

/** Lectura opcional plegable («Para saber más»): no interrumpe la secuencia principal. */
export interface MoreBlock {
  kind: "more";
  id: string;
  title: string;
  /** Párrafos; cada uno admite la sintaxis de glosario. */
  body: string[];
}

export interface IllustrationBlock {
  kind: "illustration";
  id: string;
  illustration: string;
  caption: string;
  /** Descripción textual equivalente para lectores de pantalla. */
  alt: string;
}

/**
 * Ejemplo dibujado, «Mira un ejemplo» (Kids): dos o tres cuadros de una misma situación del robot. Cada cuadro
 * es un estado del modelo de simulación (lo dibuja el mismo modelo, con sus números) o una
 * ilustración del catálogo. En el texto, `{salida}` se sustituye por el valor que calcula el
 * modelo en ese cuadro, así el texto nunca contradice al dibujo.
 */
export interface VisualExampleFrame {
  /** Parámetros del modelo en este cuadro (sobre `base`). */
  set?: Record<string, number>;
  /** Ilustración del catálogo, para cuadros sin modelo. */
  illustration?: string;
  caption: string;
}

export interface VisualExampleBlock {
  kind: "visual-example";
  id: string;
  title: string;
  model?: string;
  base?: Record<string, number>;
  frames: VisualExampleFrame[];
}

export interface ConceptBlock {
  kind: "concept";
  id: string;
  term: string;
  symbol?: string;
  unit?: { name: string; symbol: string };
  definition: string;
  /** Por qué existe el concepto: qué problema resuelve. */
  why: string;
  /** Cómo funciona o cómo se mide. */
  how: string;
  /** Dónde aparece en un robot. */
  where: string;
  example: string;
  limitation?: string;
  /** Enlace al conocimiento previo. */
  connects?: string;
}

export interface FormulaVariable {
  symbol: string;
  meaning: string;
  unit: string;
}

export interface FormulaBlock {
  kind: "formula";
  id: string;
  name: string;
  /** Expresión en texto plano Unicode, p. ej. "I = V / R". */
  expression: string;
  /** Formas despejadas equivalentes. */
  rearranged?: string[];
  variables: FormulaVariable[];
  origin: string;
  interpretation: string;
  validity: string[];
}

/**
 * Ejemplo resuelto en 13 partes (sección 7 de la matriz, «ejemplo resuelto paso a paso»):
 * 1 enunciado, 2 contexto en el robot, 3 datos, 4 incógnita, 5 supuestos, 6 modelo o principio,
 * 7 estrategia, 8 desarrollo, 9 resultado con unidades, 10 verificación, 11 interpretación,
 * 12 error común y 13 variación para transferir. Los campos 1, 4, 5, 6, 7, 11, 12 y 13 son
 * opcionales solo para compatibilidad; el validador exige las 13 partes en Engineering.
 */
export interface WorkedExampleBlock {
  kind: "worked-example";
  id: string;
  title: string;
  /** 1. Enunciado del problema. */
  problem?: string;
  /** 2. Contexto: dónde aparece en el robot. */
  context: string;
  /** 3. Datos con unidades. */
  given: string[];
  /** 4. Qué se busca. */
  unknown?: string;
  /** 5. Supuestos del modelo. */
  assumptions?: string[];
  /** 6. Modelo o principio que se aplica. */
  principle?: string;
  /** 7. Estrategia antes de calcular. */
  plan?: string;
  /** 8. Desarrollo. */
  steps: { label: string; work: string; why?: string }[];
  /** 9. Resultado con unidades. */
  result: string;
  /** 10. Verificación: unidades, orden de magnitud o caso límite. */
  check?: string;
  /** 11. Qué significa el resultado para el robot. */
  meaning?: string;
  /** 12. Error común en este cálculo. */
  pitfall?: string;
  /** 13. Variación para transferir, con su respuesta. */
  variation?: { prompt: string; answer: string };
}

/** Partes que faltan para que un ejemplo resuelto tenga las 13 partes. */
export function workedMissingParts(b: Omit<WorkedExampleBlock, "kind" | "id">): string[] {
  const has = (v: unknown) => (Array.isArray(v) ? v.length > 0 : typeof v === "string" ? v.trim().length > 0 : Boolean(v));
  const parts: [string, unknown][] = [
    ["enunciado", b.problem],
    ["contexto", b.context],
    ["datos", b.given],
    ["incógnita", b.unknown],
    ["supuestos", b.assumptions],
    ["modelo", b.principle],
    ["estrategia", b.plan],
    ["desarrollo", b.steps],
    ["resultado", b.result],
    ["verificación", b.check],
    ["interpretación", b.meaning],
    ["error común", b.pitfall],
    ["variación", b.variation && has(b.variation.prompt) && has(b.variation.answer)],
  ];
  return parts.filter(([, v]) => !has(v)).map(([k]) => k);
}

/** Conexiones tipadas del concepto con otros conceptos (grafo de prerrequisitos). */
export interface ConnectionsBlock {
  kind: "connections";
  id: string;
  items: {
    kind: "requiere" | "recomienda" | "relaciona" | "habilita";
    concept: string;
    label: string;
    lesson: string;
    lessonTitle: string;
    /** El concepto está en esta misma lección. */
    sameLesson: boolean;
    /** El concepto vive en otra ruta formativa (p. ej., un fundamento de Rescue Line usado en Maze). */
    otherRoute: boolean;
    pathway: "kids" | "line" | "maze" | "spec";
  }[];
}

export interface CodeLine {
  /** Línea 1-based a la que se refiere la explicación. */
  line: number;
  explain: string;
}

export interface CodeBlock {
  kind: "code";
  id: string;
  language: "cpp" | "python" | "arduino" | "shell";
  title: string;
  purpose: string;
  source: string;
  lines: CodeLine[];
  /** Qué entra y qué sale cuando se ejecuta. */
  io?: string;
  pitfalls?: string[];
  /** Aclara si el fragmento no se ejecuta en la plataforma. */
  executionNote: string;
}

export interface ComponentCardsBlock {
  kind: "component-cards";
  id: string;
  prompt: string;
  cards: { id: string; name: string; illustration: string; role: string; detail?: string }[];
}

export interface RobotLinkBlock {
  kind: "robot-link";
  id: string;
  title: string;
  body: string;
  illustration?: string;
  /** Recompensa de construcción del robot personal (Kids). */
  reward?: { part: RobotPart; label: string };
}

// ---------------------------------------------------------------------------
// Bloques evaluables
// ---------------------------------------------------------------------------

export interface ChoiceOption {
  id: string;
  label: string;
  /** Ilustración opcional (selección visual). */
  illustration?: string;
  /** Explicación específica de esta opción: por qué es o no es correcta. */
  explain: string;
}

export interface MultipleChoiceBlock extends Assessed {
  kind: "multiple-choice";
  id: string;
  prompt: string;
  /**
   * Presentación: lista (Engineering), tarjetas grandes de texto (Kids) o selección visual,
   * donde cada opción es una ilustración. «visual» exige ilustración en todas las opciones
   * (lo comprueba el validador): una pregunta de texto no se presenta como visual.
   */
  variant?: "list" | "cards" | "visual";
  options: ChoiceOption[];
  correct: string[];
}

export interface PredictionBlock extends Hinted {
  kind: "prediction";
  id: string;
  prompt: string;
  options: { id: string; label: string }[];
  /** Respuesta que el experimento confirmará. No se califica: se compara después. */
  expected: string;
  reveal: string;
  gate?: Gate;
}

export interface OrderingBlock extends Assessed {
  kind: "ordering";
  id: string;
  prompt: string;
  /** Elementos en el orden correcto. Se presentan barajados de forma determinista. */
  items: { id: string; label: string }[];
  feedback: Feedback;
}

export interface MatchingBlock extends Assessed {
  kind: "matching";
  id: string;
  prompt: string;
  pairs: { id: string; left: string; right: string; illustration?: string }[];
  feedback: Feedback;
}

/**
 * Clasificar (Kids): cada elemento va en una de varias categorías. Se responde eligiendo la
 * categoría de cada elemento con botones, sin arrastrar (alternativa accesible).
 */
export interface SortBlock extends Assessed {
  kind: "sort";
  id: string;
  prompt: string;
  bins: { id: string; label: string }[];
  items: { id: string; label: string; bin: string }[];
  feedback: Feedback;
}

/**
 * Anatomía de un componente: dibujo de la pieza con sus partes. Tocar una parte la resalta en
 * el dibujo y dice qué hace. Los dibujos viven en features/kids/anatomy.tsx.
 */
export interface AnatomyBlock {
  kind: "anatomy";
  id: string;
  component: string;
  prompt: string;
  parts: { id: string; label: string; does: string }[];
}

export interface NumericBlock extends Assessed {
  kind: "numeric";
  id: string;
  prompt: string;
  unit: string;
  answer: number;
  /** Tolerancia relativa (0.02 = ±2 %). */
  relTolerance: number;
  /** Errores frecuentes reconocibles por su valor: feedback específico. */
  misconceptions?: { value: number; relTolerance: number; message: string }[];
  feedback: Feedback;
  solution: string;
}

export interface OpenResponseBlock {
  kind: "open-response";
  id: string;
  prompt: string;
  /** Guía para autoevaluarse; la revisión real la hace el coach (rúbrica, fase 7). */
  guidance: string[];
  minLength: number;
  gate?: Gate;
  competencies?: string[];
}

export interface InteractiveBlock extends Assessed {
  kind: "interactive";
  id: string;
  /** Identificador del interactivo registrado en features/lesson-engine/interactives. */
  interactive: InteractiveId;
  /** Configuración específica (validada por el interactivo). */
  config: Record<string, unknown>;
  instructions: string;
  /** Objetivo que el modelo debe alcanzar para contar como logrado. */
  goal?: string;
  /** Hipótesis y límites del modelo de simulación (siempre visibles). */
  modelNote: string;
}

export type InteractiveId = "kids-circuit" | "sense-think-act" | "ohm-explorer" | "led-resistor" | "kids-blocks" | "divider-designer" | "pwm-designer" | "ultrasonic-calibrator" | "gear-designer" | "diff-drive-designer" | "kids-wheels" | "kids-line-sensor" | "line-tuner" | "maze-explorer" | "kids-traffic-light" | "hbridge-designer" | "model-lab";

export type Block =
  | TextBlock
  | CalloutBlock
  | MissionBlock
  | IllustrationBlock
  | VisualExampleBlock
  | MoreBlock
  | ConceptBlock
  | FormulaBlock
  | WorkedExampleBlock
  | ConnectionsBlock
  | CodeBlock
  | ComponentCardsBlock
  | RobotLinkBlock
  | MultipleChoiceBlock
  | PredictionBlock
  | OrderingBlock
  | MatchingBlock
  | SortBlock
  | AnatomyBlock
  | NumericBlock
  | OpenResponseBlock
  | InteractiveBlock;

export type BlockKind = Block["kind"];

export const GRADED_KINDS = ["multiple-choice", "ordering", "matching", "sort", "numeric", "interactive"] as const;
export type GradedBlock = Extract<Block, { kind: (typeof GRADED_KINDS)[number] }>;

export function isGraded(block: Block): block is GradedBlock {
  return (GRADED_KINDS as readonly string[]).includes(block.kind);
}

/** Bloques que guardan una respuesta del alumno. */
export type RespondableBlock = GradedBlock | PredictionBlock | OpenResponseBlock;

export function isRespondable(block: Block): block is RespondableBlock {
  return isGraded(block) || block.kind === "prediction" || block.kind === "open-response";
}

/** Requisito efectivo para avanzar: por defecto los evaluables exigen acierto y la predicción, un intento. */
export function gateOf(block: Block): Gate {
  if (!isRespondable(block)) return "none";
  if (block.gate) return block.gate;
  if (block.kind === "prediction" || block.kind === "open-response") return "attempt";
  if (block.kind === "interactive" && !block.goal) return "none";
  return "correct";
}

// ---------------------------------------------------------------------------
// Lección
// ---------------------------------------------------------------------------

export interface LessonStep {
  id: string;
  title: string;
  /** Etiqueta corta del paso (Kids: verbo de acción). */
  label: string;
  blocks: Block[];
  /** Concepto de la matriz curricular que este paso desarrolla (p. ej. «1.4-005»). */
  concept?: string;
  /** Kids: nombre del concepto, para recordar de qué trata la pantalla cuando el título es una acción. */
  topic?: string;
  /**
   * Tipo de escena: en Kids, la experiencia (explorar, construir, clasificar…); en Engineering,
   * la fase de la disciplina (intuición, cálculo, circuito…). El reproductor la usa para la
   * composición visual de la pantalla.
   */
  scene?: string;
  /** Engineering: disciplina del concepto; decide la composición del paso (SCA-05). */
  discipline?: Discipline;
}

/** Disciplinas de Engineering (content/curriculum/disciplines.ts). */
export const DISCIPLINES = ["matematicas", "fisica", "electronica", "mecanica", "programacion", "vision", "control", "navegacion"] as const;
export type Discipline = (typeof DISCIPLINES)[number];

export type RobotPart = "body" | "eyes" | "antenna" | "wheels" | "sensors" | "arm";

export interface LessonDefinition {
  id: string;
  /** Versión semántica del contenido; el progreso se guarda por versión mayor. */
  version: string;
  track: Track;
  routes: RouteId[];
  /** Unidad del mapa curricular (content/routes.ts) a la que pertenece, por ruta. */
  unit: { route: RouteId; code: string };
  /** Otras unidades donde también se publica (p. ej. nivelación de Rescue Maze). */
  alsoIn?: { route: RouteId; code: string }[];
  title: string;
  subtitle: string;
  minutes: number;
  /** Lecciones que conviene completar antes (ids de lecciones del motor o "legacy:led-resistencia"). */
  prerequisites: string[];
  competencies: string[];
  /** Términos de glosario introducidos o usados. */
  glossary: string[];
  steps: LessonStep[];
  /** Fuentes técnicas consultadas o recomendadas. */
  references: { label: string; url?: string }[];
  /** Práctica virtual vs física y condiciones de seguridad. */
  practice: "virtual" | "virtual-y-fisica";
  /** Lecciones compiladas desde la matriz curricular: ruta formativa, sección y conceptos. */
  curriculum?: { pathway: "kids" | "line" | "maze" | "spec"; section: string; concepts: string[] };
  /** Revisión técnica del contenido (no aprobación del coach). */
  review: { status: "borrador" | "revision-tecnica" | "aprobado-coach"; notes?: string };
}

export function allBlocks(lesson: LessonDefinition): Block[] {
  return lesson.steps.flatMap((s) => s.blocks);
}

export function majorVersion(version: string): number {
  const major = Number.parseInt(version.split(".")[0] ?? "", 10);
  return Number.isFinite(major) ? major : 0;
}
