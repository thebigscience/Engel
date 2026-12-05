/**
 * Ejemplos con dibujos de los conceptos Kids (content/curriculum/kids-examples.ts): cada concepto
 * Kids tiene uno, se publica en su lección y cada cuadro se dibuja con valores válidos del modelo
 * o con una ilustración que existe. Los números del texto los calcula el modelo al resolverlo.
 */
import { describe, expect, it } from "vitest";
import { CURRICULUM_LESSONS, CURRICULUM_SPECS } from "@/content/curriculum";
import { KIDS_EXAMPLES } from "@/content/curriculum/kids-examples";
import { isIllustrationId } from "@/content/illustrations";
import { formatCited, resolveVisualExample } from "@/lib/lessons/visual-example";
import type { VisualExampleBlock } from "@/lib/lessons/types";

const kidsUnits = CURRICULUM_SPECS.filter((s) => s.track === "kids").flatMap((s) => s.units);

describe("ejemplos con dibujos Kids", () => {
  it("hay uno por cada concepto Kids y ninguno fuera de Kids", () => {
    expect(kidsUnits).toHaveLength(98);
    expect(Object.keys(KIDS_EXAMPLES).sort()).toEqual(kidsUnits.map((u) => u.id).sort());
    for (const u of kidsUnits) expect(u.visualExample, u.id).toBe(KIDS_EXAMPLES[u.id]);
    const others = CURRICULUM_SPECS.filter((s) => s.track !== "kids").flatMap((s) => s.units);
    expect(others.filter((u) => u.visualExample).map((u) => u.id)).toEqual([]);
  });

  it.each(Object.entries(KIDS_EXAMPLES))("%s se resuelve con valores válidos", (id, ex) => {
    const r = resolveVisualExample(ex);
    if (!r.ok) throw new Error(`${id}: ${r.error}`);
    expect(r.frames.length).toBeGreaterThanOrEqual(2);
    expect(r.frames.length).toBeLessThanOrEqual(3);
    for (const f of r.frames) {
      if (f.illustration) expect(isIllustrationId(f.illustration), f.illustration).toBe(true);
      else expect(f.result, `${id}: cuadro sin modelo`).toBeDefined();
      expect(f.caption).not.toMatch(/[{}]/);
      expect(f.caption).not.toMatch(/[.!?]\.(\s|$)/);
      for (const o of f.cited) expect(formatCited(o), `${id}: ${o.id}`).not.toBe("—");
    }
    const drawn = r.frames.filter((f) => f.params).map((f) => JSON.stringify(f.params));
    expect(new Set(drawn).size, `${id}: dos cuadros iguales`).toBe(drawn.length);
  });

  it("el texto cita el valor que calcula el modelo en ese cuadro", () => {
    const r = resolveVisualExample(KIDS_EXAMPLES["1.2-002"]!);
    if (!r.ok) throw new Error(r.error);
    // Rueda de 6.5 cm: π·6.5 = 20.42 cm por vuelta; rueda de 4 cm: π·4 = 12.57 cm.
    expect(r.frames[0]!.caption).toContain("20.4 cm");
    expect(r.frames[1]!.caption).toContain("12.6 cm");
    const led = resolveVisualExample(KIDS_EXAMPLES["1.3-015"]!);
    if (!led.ok) throw new Error(led.error);
    // (5 V − 2 V) / 220 Ω = 13.6 mA; (5 V − 2 V) / 47 Ω = 63.8 mA, por encima del límite de 20 mA (LED_LIMITS).
    expect(led.frames[0]!.caption).toContain("13.6 mA");
    expect(led.frames[1]!.caption).toContain("63.8 mA");
  });

  it("cada ejemplo se publica una vez en las lecciones Kids", () => {
    const published = CURRICULUM_LESSONS.flatMap((l) => l.steps.flatMap((s) => s.blocks)).filter((b): b is VisualExampleBlock => b.kind === "visual-example");
    expect(published).toHaveLength(98);
    const wheel = published.filter((b) => b.frames === KIDS_EXAMPLES["1.2-002"]!.frames);
    expect(wheel).toHaveLength(1);
  });

  it("rechaza ejemplos mal formados", () => {
    expect(resolveVisualExample({ model: "wheel-speed", frames: [{ set: { d: 6.5 }, caption: "a" }] }).ok).toBe(false);
    expect(resolveVisualExample({ model: "wheel-speed", frames: [{ set: { d: 99 }, caption: "a" }, { set: { d: 4 }, caption: "b" }] }).ok).toBe(false);
    expect(resolveVisualExample({ model: "wheel-speed", frames: [{ set: { d: 6.5 }, caption: "{nada}" }, { set: { d: 4 }, caption: "b" }] }).ok).toBe(false);
    expect(resolveVisualExample({ frames: [{ illustration: "mini-open", caption: "{x}" }, { illustration: "mini-closed", caption: "b" }] }).ok).toBe(false);
  });
});
