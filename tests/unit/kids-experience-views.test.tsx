/**
 * Vistas de las experiencias Kids (SCA-04) renderizadas con el motor real: explorar una pieza,
 * diagnosticar una falla y clasificar. Se recorren con teclado/clic como lo haría un niño.
 */
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CURRICULUM_LESSONS } from "@/content/curriculum";
import { KIDS_EXPERIENCE_OF } from "@/content/curriculum/kids-experiences";
import { SceneRenderer } from "@/features/lesson-engine/core/SceneRenderer";
import { LessonRuntimeProvider } from "@/features/lesson-engine/runtime";
import { initialProgress } from "@/lib/lessons/progress";
import type { LessonDefinition, LessonStep } from "@/lib/lessons/types";

function stepOf(lessonId: string, concept: string, label: string): { lesson: LessonDefinition; step: LessonStep } {
  const lesson = CURRICULUM_LESSONS.find((l) => l.id === lessonId)!;
  const step = lesson.steps.find((s) => s.concept === concept && s.label === label);
  if (!step) throw new Error(`${lessonId}: no hay pantalla «${label}» de ${concept}`);
  return { lesson, step };
}

function show(lessonId: string, concept: string, label: string) {
  const { lesson, step } = stepOf(lessonId, concept, label);
  render(
    <LessonRuntimeProvider lesson={lesson} progress={initialProgress(lesson)}>
      <SceneRenderer lessonId={lesson.id} step={step} />
    </LessonRuntimeProvider>,
  );
  return step;
}

describe("Conoce la pieza (motor DC)", () => {
  it("cada parte se resalta en el dibujo y explica qué hace", () => {
    show("kids-motores-y-engranes", "1.2-004", "Conoce la pieza");
    expect(screen.getByText("0 de 5 partes descubiertas")).toBeInTheDocument();
    const coil = screen.getByRole("button", { name: "Bobina (rotor)" });
    fireEvent.click(coil);
    expect(coil).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText(/al pasar corriente se vuelve un imán/)).toBeInTheDocument();
    expect(document.querySelector('[data-part="bobina"]')).toHaveAttribute("data-state", "on");
    expect(document.querySelector('[data-part="iman"]')).toHaveAttribute("data-state", "off");
    expect(screen.getByRole("img", { name: "Parte resaltada: Bobina (rotor)" })).toBeInTheDocument();
    for (const name of ["Imanes", "Conmutador", "Escobillas", "Eje"]) fireEvent.click(screen.getByRole("button", { name }));
    expect(screen.getByText("¡Ya conoces todas las partes!")).toBeInTheDocument();
  });
});

describe("Algo falla → Investiga (LED que no enciende)", () => {
  it("la primera pantalla muestra el síntoma antes de explicar nada", () => {
    const step = show("kids-led-sin-quemar", "1.3-007", "Algo falla");
    expect(step.blocks[0]!.id.endsWith("-symptom")).toBe(true);
    expect(screen.getByText("Todo está conectado, la pila es nueva y el LED no enciende.")).toBeInTheDocument();
    expect(screen.queryByText(/¿Qué pasó?/)).toBeNull();
  });

  it("investigar ofrece causas y explica por qué una no es", () => {
    const step = show("kids-led-sin-quemar", "1.3-007", "Investiga");
    const block = step.blocks.find((b) => b.id.endsWith("-diagnose"));
    expect(block?.kind).toBe("multiple-choice");
    expect(screen.getByText("El LED está al revés")).toBeInTheDocument();
    expect(screen.getByText("Los cables son del color equivocado")).toBeInTheDocument();
  });
});

describe("Clasifica (colores de los cables)", () => {
  // Los datos salen de la definición del concepto: la prueba revisa el comportamiento de la
  // clasificación, no un texto en particular. (Tipos de datos ya no la usa: su pantalla tenía dos
  // clasificaciones de los mismos ejemplos y se quedó con la del simulador.)
  it("se elige una categoría por elemento y se califica", () => {
    const spec = KIDS_EXPERIENCE_OF["1.3-014"]!.sort!;
    const binLabel = (id: string) => spec.bins.find(([b]) => b === id)![1];
    show("kids-protoboard", "1.3-014", "Clasifica");
    const [last, ...rest] = [...spec.items].reverse();
    const check = screen.getByRole("button", { name: "Comprobar" });
    for (const [item, bin] of rest) fireEvent.click(within(screen.getByRole("radiogroup", { name: item })).getByRole("radio", { name: binLabel(bin) }));
    expect(check).toBeDisabled();
    // El último, mal a propósito: se informa cuántos están en otra categoría.
    const wrong = spec.bins.find(([b]) => b !== last![1])![1];
    fireEvent.click(within(screen.getByRole("radiogroup", { name: last![0] })).getByRole("radio", { name: wrong }));
    fireEvent.click(check);
    expect(screen.getByText(/1 elemento está en otra categoría/)).toBeInTheDocument();
    fireEvent.click(within(screen.getByRole("radiogroup", { name: last![0] })).getByRole("radio", { name: binLabel(last![1]) }));
    fireEvent.click(check);
    expect(screen.getByText(spec.correct)).toBeInTheDocument();
  });
});

describe("accesibilidad estructural (axe en jsdom; el contraste se revisa en el navegador)", () => {
  // jsdom no calcula estilos: se excluye color-contrast, que cubre tests/e2e/a11y.spec.ts.
  async function violations() {
    const axe = (await import("axe-core")).default;
    const r = await axe.run(document.body, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] }, rules: { "color-contrast": { enabled: false } } });
    return r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
  }

  it.each([
    ["kids-motores-y-engranes", "1.2-004", "Conoce la pieza"],
    ["kids-led-sin-quemar", "1.3-007", "Algo falla"],
    ["kids-led-sin-quemar", "1.3-007", "Investiga"],
    ["kids-protoboard", "1.3-014", "Clasifica"],
  ])("%s · %s · %s sin violaciones", async (lesson, concept, label) => {
    show(lesson, concept, label);
    expect(await violations()).toEqual([]);
  });
});
