/**
 * Actividades manipulables sin ecuación física: clasificar elementos y explorar diagramas.
 * Son modelos como los demás (parámetros → resultados) para reutilizar el laboratorio, el
 * autoguardado y la verificación del objetivo. El contenido (elementos, categorías, partes)
 * vive en content/activities; aquí solo está la lógica de evaluación.
 */
import { defineModel, out, type Model, type ParamSpec } from "./types";

export interface SorterItem {
  label: string;
  /** Índice de la categoría correcta. */
  cat: number;
  /** Por qué pertenece ahí (se muestra al revisar). */
  why: string;
}

export interface SorterDef {
  id: string;
  title: string;
  prompt: string;
  categories: string[];
  items: SorterItem[];
  note?: string;
}

export function sorterModel(def: SorterDef): Model {
  const params: ParamSpec[] = def.items.map((it, i) => ({
    id: `i${i}`,
    label: it.label,
    unit: "",
    min: 0,
    max: def.categories.length - 1,
    step: 1,
    value: -1,
    choices: def.categories.map((c, v) => ({ value: v, label: c })),
  }));
  return defineModel<string>({
    id: def.id,
    title: def.title,
    visual: "sorter",
    params,
    formula: [def.prompt],
    assumptions: def.note ?? "Clasificación revisada por el equipo pedagógico; cada elemento explica por qué pertenece a su grupo.",
    compute: (p) => {
      let correct = 0;
      let answered = 0;
      const wrong: string[] = [];
      def.items.forEach((it, i) => {
        const v = p[`i${i}`];
        if (v === undefined || v < 0) return;
        answered++;
        if (v === it.cat) correct++;
        else wrong.push(it.label);
      });
      return {
        outputs: [
          out("correct", "Bien clasificados", "", correct, 0, {
            kids: "Bien colocados",
          }),
          out("answered", "Clasificados", "", answered, 0, {
            kids: "Ya colocados",
          }),
          out("total", "Total", "", def.items.length, 0),
          {
            id: "review",
            label: "Revisa",
            unit: "",
            value: wrong.length,
            text: answered < def.items.length ? "aún faltan elementos" : wrong.length ? wrong.join(", ") : "todo correcto",
            kids: "Revisa",
          },
        ],
        draw: {
          cats: def.categories.join("|"),
          placed: def.items.map((it, i) => `${it.label}§${p[`i${i}`] ?? -1}`).join("|"),
          why: answered === def.items.length ? def.items.map((it) => `${it.label}: ${it.why}`).join("|") : "",
        },
        say: answered === def.items.length && !wrong.length ? "Todos los elementos están en su grupo." : undefined,
      };
    },
  });
}

export interface DiagramPart {
  id: string;
  label: string;
  /** Qué es y para qué sirve. */
  desc: string;
  /** Caja en un lienzo de 360 × 220. */
  box: [x: number, y: number, w: number, h: number];
  /** Figura dentro de la caja (diagramas de flujo): óvalo de inicio o rombo de decisión. */
  shape?: "rect" | "oval" | "diamond";
}

export interface DiagramDef {
  id: string;
  title: string;
  parts: DiagramPart[];
  /** Conexiones entre partes (ids) para dibujar flechas o cables. */
  links?: [from: string, to: string, label?: string][];
  /** Preguntas: «¿Qué parte…?» → id de la parte correcta. */
  questions: [question: string, partId: string][];
  note: string;
}

/**
 * Explorador de un diagrama: el estudiante toca partes para leer qué son; con `q` (oculto)
 * se elige una pregunta y el objetivo es tocar la parte correcta.
 */
export function diagramModel(def: DiagramDef): Model {
  return defineModel<"part" | "q">({
    id: def.id,
    title: def.title,
    visual: "diagram",
    params: [
      {
        id: "part",
        label: "Parte seleccionada",
        unit: "",
        min: 0,
        max: def.parts.length - 1,
        step: 1,
        value: -1,
        choices: def.parts.map((p, i) => ({ value: i, label: p.label })),
      },
      {
        id: "q",
        label: "Pregunta",
        unit: "",
        min: 0,
        max: Math.max(0, def.questions.length - 1),
        step: 1,
        value: 0,
        choices: def.questions.map((q, i) => ({ value: i, label: q[0] })),
      },
    ],
    formula: def.questions.map((q) => q[0]),
    assumptions: def.note,
    compute: ({ part, q }) => {
      const sel = def.parts[part];
      const question = def.questions[q];
      const target = question ? def.parts.findIndex((p) => p.id === question[1]) : -1;
      return {
        outputs: [
          {
            id: "sel",
            label: "Parte",
            unit: "",
            value: part,
            text: sel ? sel.label : "toca una parte del diagrama",
            kids: "Parte",
          },
          {
            id: "desc",
            label: "Qué hace",
            unit: "",
            value: part,
            text: sel ? sel.desc : "—",
            kids: "Qué hace",
          },
          {
            id: "match",
            label: question ? question[0] : "Pregunta",
            unit: "",
            value: part === target ? 1 : 0,
            text: part < 0 ? "elige una parte" : part === target ? "¡Correcto!" : "esa no es",
            kids: "¿Es esa?",
          },
        ],
        draw: {
          parts: def.parts.map((p) => [p.id, p.label, ...p.box, p.shape ?? "rect"].join("§")).join("|"),
          links: (def.links ?? []).map((l) => l.join("§")).join("|"),
          sel: part,
        },
      };
    },
  });
}
