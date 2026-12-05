/** Fórmulas con varias ecuaciones: una por línea, sin partir una desigualdad. */
import { describe, expect, it } from "vitest";
import { formulaLines } from "@/features/lesson-engine/blocks";

describe("formulaLines", () => {
  it("separa por punto y coma", () => {
    expect(formulaLines("umbral = (blanco + negro) / 2 ;  margen = min(|umbral − blanco|, |negro − umbral|)")).toEqual(["umbral = (blanco + negro) / 2", "margen = min(|umbral − blanco|, |negro − umbral|)"]);
    expect(formulaLines("Vmotor = V(OUT1) − V(OUT2);   con PWM: V̄ = ±D · VM")).toEqual(["Vmotor = V(OUT1) − V(OUT2)", "con PWM: V̄ = ±D · VM"]);
  });
  it("separa por tres o más espacios", () => {
    expect(formulaLines("u = Kp·e    vL = v₀ − u    vR = v₀ + u")).toEqual(["u = Kp·e", "vL = v₀ − u", "vR = v₀ + u"]);
  });
  it("no parte una sola relación con dos espacios", () => {
    expect(formulaLines("F = τ / r  ≤  μ · N")).toEqual(["F = τ / r  ≤  μ · N"]);
    expect(formulaLines("V = I · R")).toEqual(["V = I · R"]);
  });
});
