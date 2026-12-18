/**
 * Composición de un paso de Engineering por disciplina (SCA-05).
 *
 * Un paso compilado desde la matriz trae los mismos tipos de bloque (pregunta, concepto,
 * figura, fórmula, ejemplo resuelto, predicción, simulación, comprobación, reto, errores,
 * seguridad, implementación física, código y conexiones). La disciplina decide el ORDEN y el
 * NOMBRE de las secciones, es decir, el camino de razonamiento:
 *
 * - Matemáticas: intuición → definición → derivación → ejemplo resuelto → interpretación → problemas.
 * - Física: fenómeno → modelo → ecuación → experimento → problemas → medición real.
 * - Electrónica: componente → por dentro → cálculo → medición → diagnóstico → circuito real.
 * - Mecánica: mecanismo → movimiento y fuerzas → ecuaciones → prueba → diseño → fabricación.
 * - Programación: problema → algoritmo → código → ejecución → errores → modificación.
 * - Visión: imagen → operación → matemática → resultado → código → aplicación.
 * - Control: objetivo → modelo del lazo → respuesta → ajuste → en el robot.
 * - Navegación: situación → representación → algoritmo → ejecución → pruebas → en el robot.
 *
 * Cada sección lista los sufijos de id de bloque que reúne; cada sufijo aparece en exactamente
 * una sección de cada disciplina (lo comprueba tests/unit/engineering-layouts.test.ts).
 */
import type { Discipline } from "@/lib/lessons/types";

export interface LayoutPart {
  id: string;
  title: string;
  suffixes: readonly string[];
}

export const BLOCK_SUFFIXES = ["q", "concept", "visual", "formula", "worked", "predict", "sim", "check", "challenge", "mistakes", "safety", "physical", "code", "links"] as const;

const links: LayoutPart = { id: "conexiones", title: "Conexiones", suffixes: ["links"] };

/** Composición general, para pasos sin disciplina. */
export const GENERAL_LAYOUT: readonly LayoutPart[] = [
  { id: "idea", title: "Idea", suffixes: ["q", "concept", "visual"] },
  { id: "modelo", title: "Modelo y cálculo", suffixes: ["formula", "worked"] },
  { id: "experimenta", title: "Experimenta", suffixes: ["predict", "sim"] },
  { id: "practica", title: "Practica", suffixes: ["check", "challenge"] },
  { id: "robot", title: "En el robot", suffixes: ["mistakes", "safety", "physical", "code"] },
  links,
];

export const DISCIPLINE_LAYOUTS: Record<Discipline, readonly LayoutPart[]> = {
  matematicas: [
    { id: "intuicion", title: "Intuición", suffixes: ["q", "visual"] },
    { id: "definicion", title: "Definición", suffixes: ["concept"] },
    { id: "derivacion", title: "Derivación", suffixes: ["formula"] },
    { id: "ejemplo", title: "Ejemplo resuelto", suffixes: ["worked"] },
    { id: "interpretacion", title: "Interpretación", suffixes: ["predict", "sim"] },
    { id: "problemas", title: "Problemas", suffixes: ["check", "challenge"] },
    { id: "robot", title: "En el robot", suffixes: ["mistakes", "safety", "physical", "code"] },
    links,
  ],
  fisica: [
    { id: "fenomeno", title: "El fenómeno", suffixes: ["q", "visual"] },
    { id: "modelo", title: "Modelo físico", suffixes: ["concept"] },
    { id: "ecuacion", title: "Ecuación y cálculo", suffixes: ["formula", "worked"] },
    { id: "experimento", title: "Experimento", suffixes: ["predict", "sim"] },
    { id: "problemas", title: "Problemas", suffixes: ["check", "challenge"] },
    { id: "medicion", title: "Medición y errores", suffixes: ["physical", "mistakes", "safety", "code"] },
    links,
  ],
  electronica: [
    { id: "componente", title: "El componente", suffixes: ["q", "concept"] },
    { id: "dentro", title: "Por dentro y conexiones", suffixes: ["visual"] },
    { id: "calculo", title: "Cálculo", suffixes: ["formula", "worked"] },
    { id: "medicion", title: "Medición", suffixes: ["predict", "sim"] },
    { id: "diagnostico", title: "Diagnóstico", suffixes: ["mistakes", "check"] },
    { id: "circuito", title: "Del simulador al circuito", suffixes: ["safety", "physical", "code", "challenge"] },
    links,
  ],
  mecanica: [
    { id: "mecanismo", title: "El mecanismo", suffixes: ["q", "visual"] },
    { id: "movimiento", title: "Movimiento y fuerzas", suffixes: ["concept"] },
    { id: "ecuaciones", title: "Ecuaciones", suffixes: ["formula", "worked"] },
    { id: "prueba", title: "Pruébalo", suffixes: ["predict", "sim"] },
    { id: "diseno", title: "Diseño", suffixes: ["check", "challenge", "physical"] },
    { id: "fabricacion", title: "Fabricación y errores", suffixes: ["safety", "mistakes", "code"] },
    links,
  ],
  programacion: [
    { id: "problema", title: "El problema", suffixes: ["q"] },
    { id: "algoritmo", title: "Algoritmo", suffixes: ["concept", "visual"] },
    { id: "codigo", title: "Código", suffixes: ["code", "formula"] },
    { id: "ejecucion", title: "Ejecución", suffixes: ["predict", "sim", "worked"] },
    { id: "errores", title: "Errores", suffixes: ["mistakes"] },
    { id: "modificacion", title: "Modifícalo", suffixes: ["check", "challenge"] },
    { id: "robot", title: "En el robot", suffixes: ["safety", "physical"] },
    links,
  ],
  vision: [
    { id: "imagen", title: "La imagen", suffixes: ["q", "visual"] },
    { id: "operacion", title: "La operación", suffixes: ["concept"] },
    { id: "matematica", title: "Matemática", suffixes: ["formula", "worked"] },
    { id: "resultado", title: "Resultado", suffixes: ["predict", "sim"] },
    { id: "codigo", title: "Código", suffixes: ["code"] },
    { id: "aplicacion", title: "Aplicación", suffixes: ["check", "challenge", "physical", "mistakes", "safety"] },
    links,
  ],
  control: [
    { id: "objetivo", title: "El objetivo", suffixes: ["q", "concept"] },
    { id: "modelo", title: "Modelo del lazo", suffixes: ["visual", "formula", "worked"] },
    { id: "respuesta", title: "Respuesta", suffixes: ["predict", "sim"] },
    { id: "ajuste", title: "Ajuste", suffixes: ["check", "challenge"] },
    { id: "robot", title: "En el robot", suffixes: ["mistakes", "physical", "safety", "code"] },
    links,
  ],
  navegacion: [
    { id: "situacion", title: "Situación", suffixes: ["q", "visual"] },
    { id: "representacion", title: "Representación", suffixes: ["concept", "formula", "worked"] },
    { id: "algoritmo", title: "Algoritmo", suffixes: ["code"] },
    { id: "ejecucion", title: "Ejecución", suffixes: ["predict", "sim"] },
    { id: "pruebas", title: "Pruebas", suffixes: ["check", "challenge"] },
    { id: "robot", title: "En el robot", suffixes: ["mistakes", "physical", "safety"] },
    links,
  ],
};

export function layoutFor(discipline: Discipline | undefined): readonly LayoutPart[] {
  return discipline ? DISCIPLINE_LAYOUTS[discipline] : GENERAL_LAYOUT;
}
