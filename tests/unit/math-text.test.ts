import { describe, expect, it } from "vitest";
import { mathParts } from "@/lib/lessons/math-text";

describe("subíndices y superíndices en fórmulas", () => {
  it("reconoce _palabra, ^n y llaves", () => {
    expect(mathParts("I_arranque = V / R")).toEqual([
      { kind: "text", text: "I" },
      { kind: "sub", text: "arranque" },
      { kind: "text", text: " = V / R" },
    ]);
    expect(mathParts("E = m·c^2")).toEqual([
      { kind: "text", text: "E = m·c" },
      { kind: "sup", text: "2" },
    ]);
    expect(mathParts("v_{max}")).toEqual([
      { kind: "text", text: "v" },
      { kind: "sub", text: "max" },
    ]);
  });

  it("deja igual lo que no es índice", () => {
    expect(mathParts("a + b")).toEqual([{ kind: "text", text: "a + b" }]);
    expect(mathParts("_x")).toEqual([{ kind: "text", text: "_x" }]);
    expect(mathParts("u_I = Ki·∫e dt").map((p) => p.kind)).toEqual(["text", "sub", "text"]);
  });
});
