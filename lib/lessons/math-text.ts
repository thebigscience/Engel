/**
 * Subíndices y superíndices en fórmulas escritas como texto: «I_arranque» → I con subíndice
 * «arranque»; «x^2» → x al cuadrado; «v_{max}» con llaves para varios caracteres.
 * Solo se reconoce un guion bajo o un circunflejo seguido de letras/dígitos o de {…};
 * todo lo demás queda igual.
 */
export type MathPart = { kind: "text" | "sub" | "sup"; text: string };

const TOKEN = /([_^])(\{[^{}]+\}|[A-Za-z0-9áéíóúñÁÉÍÓÚÑ]+)/g;

export function mathParts(expression: string): MathPart[] {
  const parts: MathPart[] = [];
  let last = 0;
  for (const m of expression.matchAll(TOKEN)) {
    const at = m.index ?? 0;
    // Un _ al inicio o tras un espacio no es subíndice (no hay base).
    if (at === 0 || /\s/.test(expression[at - 1]!)) continue;
    if (at > last) parts.push({ kind: "text", text: expression.slice(last, at) });
    const body = m[2]!.startsWith("{") ? m[2]!.slice(1, -1) : m[2]!;
    parts.push({ kind: m[1] === "_" ? "sub" : "sup", text: body });
    last = at + m[0].length;
  }
  if (last < expression.length) parts.push({ kind: "text", text: expression.slice(last) });
  return parts;
}
