/**
 * Composición de pantallas Kids por tipo de experiencia (SCA-04).
 *
 * lib/curriculum/units.ts arma los bloques de un concepto (pregunta, simulación, comprobación…);
 * este módulo decide en qué pantallas van, en qué orden, con qué nombre y con qué escena. Cada
 * tipo de content/curriculum/kids-experiences.ts tiene su propia secuencia: no es la misma
 * plantilla con otras etiquetas, cambia qué hace el niño primero y qué domina cada pantalla.
 *
 * | Tipo                     | Pantallas                                                   |
 * |--------------------------|-------------------------------------------------------------|
 * | descubrimiento-visual    | Mira → Descubre → Úsalo                                     |
 * | experimentacion          | Predice → Prueba → ¿Qué descubriste? → Úsalo                |
 * | construccion             | Tu reto → Construye → ¿Por qué funciona? → En tu robot      |
 * | ensamblaje               | La pieza → Arma → Comprueba                                 |
 * | exploracion-componentes  | Conoce la pieza → ¿Cómo funciona? → Encuéntrala             |
 * | programacion             | La tarea → Programa → Mira el código → Arregla y mejora     |
 * | clasificacion            | Observa → Clasifica → ¿Por qué? → Úsalo                     |
 * | mision                   | Tu meta → Planea → Resuelve → Revisa                        |
 * | diagnostico              | Algo falla → Investiga → Arregla → Comprueba                |
 * | mecanismo                | Mira cómo se mueve → Mueve las partes → ¿Qué hace cada parte? → En tu robot |
 *
 * En diagnóstico el síntoma sustituye a la tarjeta de pregunta inicial (dicen lo mismo).
 * Una pantalla que quedaría vacía (por ejemplo «Prueba» en un concepto sin simulación) se omite.
 */
import type { Block, LessonStep } from "@/lib/lessons/types";
import type { KidsExperience, KidsExperienceSpec } from "@/content/curriculum/kids-experiences";

/** Bloques ya construidos de un concepto; los opcionales faltan si el elemento no aplica. */
export interface KidsParts {
  /** Pregunta inicial (misión con ilustración o tarjeta de idea). */
  question: Block;
  explain: Block;
  /** «¿Por qué pasa?», plegado. */
  science: Block;
  predict?: Block;
  sim?: Block;
  /** Comprobaciones calificadas del concepto. */
  checks: Block[];
  challenge?: Block;
  safety?: Block;
  /**
   * Ejemplo con dibujos: va después de la predicción y de la explicación, y antes de las
   * comprobaciones calificadas (primero se muestra un caso resuelto y luego se pregunta).
   */
  example?: Block;
  robot: Block;
  mistakes: Block;
  code?: Block;
  relations?: Block;
}

interface Screen {
  key: string;
  label: string;
  scene: string;
  /** Título de la pantalla; `{name}` se reemplaza por el nombre del concepto. */
  title: string;
  blocks: (Block | undefined)[];
}

/** Bloques propios del tipo (anatomía, diagnóstico, clasificación) a partir de su especificación. */
function ownBlocks(s: string, spec: KidsExperienceSpec): { anatomy?: Block; symptom?: Block; investigate?: Block; fix?: Block; sort?: Block } {
  const out: ReturnType<typeof ownBlocks> = {};
  if (spec.anatomy) {
    out.anatomy = { kind: "anatomy", id: `${s}-anatomy`, component: spec.anatomy.component, prompt: spec.anatomy.prompt, parts: spec.anatomy.parts };
  }
  if (spec.fault) {
    const f = spec.fault;
    out.symptom = { kind: "callout", id: `${s}-symptom`, tone: "warning", title: "Algo falla", body: f.symptom };
    out.investigate = {
      kind: "multiple-choice",
      id: `${s}-diagnose`,
      prompt: f.question,
      variant: "cards",
      options: f.causes.map(([id, label, explain]) => ({ id, label, explain })),
      correct: [f.cause],
    };
    out.fix = { kind: "callout", id: `${s}-fix`, tone: "idea", title: "Cómo se arregla", body: f.fix };
  }
  if (spec.sort) {
    const so = spec.sort;
    out.sort = {
      kind: "sort",
      id: `${s}-sort`,
      prompt: so.prompt,
      bins: so.bins.map(([id, label]) => ({ id, label })),
      items: so.items.map(([label, bin], i) => ({ id: `${s}-i${i + 1}`, label, bin })),
      feedback: { correct: so.correct, incorrect: so.incorrect },
    };
  }
  return out;
}

/** Secuencia de pantallas de cada tipo. */
export function kidsScreens(kind: KidsExperience, p: KidsParts, own: ReturnType<typeof ownBlocks>): Screen[] {
  // Títulos: la primera pantalla de cada concepto lleva su nombre; las demás dicen qué se hace,
  // en una frase natural (el nombre queda arriba, como tema). Antes eran «{name}: úsalo».
  const apply = (label: string, title: string, extra: (Block | undefined)[] = []): Screen => ({
    key: "aplica",
    label,
    scene: "aplicar",
    title,
    blocks: [...extra, p.challenge, p.safety, p.robot, p.mistakes, p.code, p.relations],
  });
  switch (kind) {
    case "descubrimiento-visual":
      return [
        { key: "mira", label: "Mira", scene: "mirar", title: "{name}", blocks: [p.question, p.explain] },
        { key: "descubre", label: "Descubre", scene: "descubrir", title: "Descubre cómo funciona", blocks: [p.predict, p.sim, p.science, p.example, ...p.checks] },
        apply("Úsalo", "Úsalo en tu robot"),
      ];
    case "experimentacion":
      return [
        { key: "predice", label: p.predict ? "Predice" : "Pregunta", scene: "predecir", title: "{name}", blocks: [p.question, p.predict] },
        { key: "prueba", label: "Prueba", scene: "probar", title: "Pruébalo en el simulador", blocks: [p.sim] },
        { key: "concluye", label: "¿Qué descubriste?", scene: "concluir", title: "¿Qué descubriste?", blocks: [p.explain, p.science, p.example, ...p.checks] },
        apply("Úsalo", "Úsalo en tu robot"),
      ];
    case "construccion":
      return [
        { key: "reto", label: "Tu reto", scene: "reto", title: "{name}", blocks: [p.question, p.safety] },
        { key: "construye", label: "Construye", scene: "construir", title: "Manos a la obra", blocks: [p.predict, p.sim] },
        { key: "explica", label: "¿Por qué funciona?", scene: "explicar", title: "¿Por qué funciona?", blocks: [p.explain, p.science, p.example, ...p.checks] },
        { key: "aplica", label: "En tu robot", scene: "aplicar", title: "Llévalo a tu robot", blocks: [p.challenge, p.robot, p.mistakes, p.code, p.relations] },
      ];
    case "ensamblaje":
      return [
        { key: "pieza", label: "La pieza", scene: "pieza", title: "{name}", blocks: [p.question, p.explain, p.safety] },
        { key: "arma", label: "Arma", scene: "armar", title: "Ármalo", blocks: [p.predict, p.sim] },
        { key: "comprueba", label: "Comprueba", scene: "comprobar", title: "Comprueba que funciona", blocks: [p.science, p.example, ...p.checks, p.challenge, p.robot, p.mistakes, p.code, p.relations] },
      ];
    case "exploracion-componentes":
      return [
        { key: "pieza", label: "Conoce la pieza", scene: "pieza", title: "{name}", blocks: [p.question, own.anatomy] },
        { key: "funciona", label: "¿Cómo funciona?", scene: "explicar", title: "¿Cómo funciona?", blocks: [p.explain, p.predict, p.sim, p.science, p.example] },
        apply("Encuéntrala", "Encuentra la pieza", p.checks),
      ];
    case "programacion":
      return [
        { key: "tarea", label: "La tarea", scene: "mision", title: "{name}", blocks: [p.question, p.explain] },
        { key: "programa", label: "Programa", scene: "programar", title: "Programa al robot", blocks: [p.predict, p.sim] },
        { key: "codigo", label: "Mira el código", scene: "codigo", title: "Así se escribe", blocks: [p.code, p.science, p.example, ...p.checks] },
        { key: "mejora", label: "Arregla y mejora", scene: "depurar", title: "Arregla y mejora", blocks: [p.mistakes, p.challenge, p.safety, p.robot, p.relations] },
      ];
    case "clasificacion":
      return [
        { key: "observa", label: "Observa", scene: "observar", title: "{name}", blocks: [p.question, p.explain] },
        { key: "clasifica", label: "Clasifica", scene: "clasificar", title: "Ponlo en su grupo", blocks: [own.sort, p.predict, p.sim] },
        { key: "porque", label: "¿Por qué?", scene: "explicar", title: "¿Por qué va ahí?", blocks: [p.science, p.example, ...p.checks] },
        apply("Úsalo", "Úsalo en tu robot"),
      ];
    case "mision":
      return [
        { key: "meta", label: "Tu meta", scene: "mision", title: "{name}", blocks: [p.question, p.safety] },
        { key: "planea", label: "Planea", scene: "planear", title: "Planea antes de probar", blocks: [p.explain, p.predict, p.science] },
        { key: "resuelve", label: "Resuelve", scene: "resolver", title: "Resuelve el reto", blocks: [p.sim, p.challenge] },
        { key: "revisa", label: "Revisa", scene: "revisar", title: "Revisa lo que hiciste", blocks: [p.example, ...p.checks, p.robot, p.mistakes, p.code, p.relations] },
      ];
    case "diagnostico":
      return [
        // El síntoma ES la pregunta inicial: no se repite la tarjeta genérica de pregunta.
        { key: "falla", label: "Algo falla", scene: "falla", title: "{name}", blocks: [own.symptom ?? p.question] },
        { key: "investiga", label: "Investiga", scene: "investigar", title: "Investiga la causa", blocks: [own.investigate, p.predict] },
        { key: "arregla", label: "Arregla", scene: "arreglar", title: "Arréglalo", blocks: [own.fix, p.sim, p.explain, p.science, p.example] },
        { key: "comprueba", label: "Comprueba", scene: "comprobar", title: "Comprueba el arreglo", blocks: [...p.checks, p.challenge, p.safety, p.robot, p.mistakes, p.code, p.relations] },
      ];
    case "mecanismo":
      return [
        { key: "mira", label: "Mira cómo se mueve", scene: "mecanismo", title: "{name}", blocks: [p.question, p.explain] },
        { key: "mueve", label: "Mueve las partes", scene: "mover", title: "Haz que se mueva", blocks: [p.predict, p.sim] },
        { key: "partes", label: "¿Qué hace cada parte?", scene: "explicar", title: "¿Qué hace cada parte?", blocks: [p.science, p.example, ...p.checks] },
        { key: "aplica", label: "En tu robot", scene: "aplicar", title: "Llévalo a tu robot", blocks: [p.challenge, p.safety, p.robot, p.mistakes, p.code, p.relations] },
      ];
  }
}

/** Pantallas de un concepto Kids según su tipo de experiencia. */
export function composeKidsSteps(conceptId: string, s: string, name: string, spec: KidsExperienceSpec, parts: KidsParts): LessonStep[] {
  const own = ownBlocks(s, spec);
  const screens = kidsScreens(spec.kind, parts, own);
  const used = new Set<string>();
  const steps: LessonStep[] = [];
  for (const sc of screens) {
    const blocks = sc.blocks.filter((b): b is Block => !!b && !used.has(b.id));
    blocks.forEach((b) => used.add(b.id));
    if (!blocks.length) continue;
    const title = spec.titles?.[sc.key] ?? sc.title.replace("{name}", name);
    steps.push({ id: `${s}-${sc.key}`, title, label: sc.label, topic: name, concept: conceptId, scene: sc.scene, blocks });
  }
  return steps;
}
