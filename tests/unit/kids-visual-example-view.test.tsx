/**
 * Los 98 ejemplos con dibujos Kids renderizados con el componente real: cada cuadro tiene su
 * dibujo (escena SVG del modelo, clasificación, código con la línea activa o ilustración), el
 * texto ya resuelto, y el dibujo es inerte: solo se mira, fuera del teclado y del lector.
 */
import { render, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { KIDS_EXAMPLES } from "@/content/curriculum/kids-examples";
import { VisualExampleView } from "@/features/lesson-engine/VisualExample";
import { resolveVisualExample } from "@/lib/lessons/visual-example";

describe("VisualExampleView", () => {
  it.each(Object.entries(KIDS_EXAMPLES))("%s dibuja cada cuadro con su texto", (id, ex) => {
    const resolved = resolveVisualExample(ex);
    if (!resolved.ok) throw new Error(resolved.error);
    const { container, unmount } = render(<VisualExampleView block={{ kind: "visual-example", id: `ex-${id}`, ...ex }} />);
    const section = container.querySelector("section")!;
    expect(within(section).getByRole("heading", { level: 3 }).textContent).toBe(ex.title);
    const items = section.querySelectorAll(":scope > ol > li");
    expect(items).toHaveLength(resolved.frames.length);
    items.forEach((li, i) => {
      const art = li.firstElementChild!;
      expect(art.hasAttribute("inert"), `${id} cuadro ${i + 1}: el dibujo no es inerte`).toBe(true);
      expect(art.querySelector("svg, [class*='sorter'], [class*='codeView']"), `${id} cuadro ${i + 1} sin dibujo`).not.toBeNull();
      expect(li.lastElementChild!.textContent).toContain(resolved.frames[i]!.caption);
      expect(li.querySelectorAll("button, input, select, textarea")).toHaveLength(0);
    });
    unmount();
  });
});
