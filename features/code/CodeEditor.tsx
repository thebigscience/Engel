"use client";
/**
 * Editor de código con CodeMirror 6. La tecla Tab no se captura (sale del editor, como en un campo
 * normal); para sangrar se usan los atajos de CodeMirror o los espacios. Los colores vienen de las
 * variables CSS del tema, así que funciona en modo claro y oscuro.
 */
import { useEffect, useRef } from "react";
import { cpp } from "@codemirror/lang-cpp";
import { python } from "@codemirror/lang-python";
import { HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import { EditorState } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { tags as t } from "@lezer/highlight";
import { basicSetup } from "codemirror";
import s from "./code.module.css";

export type EditorLanguage = "python" | "cpp";

const theme = EditorView.theme({
  "&": { backgroundColor: "var(--surface)", color: "var(--text)", fontSize: "0.875rem" },
  ".cm-content": { fontFamily: "var(--font-mono)", caretColor: "var(--text)" },
  ".cm-gutters": { backgroundColor: "var(--surface-2)", color: "var(--text-3)", borderRight: "1px solid var(--border)" },
  ".cm-activeLine": { backgroundColor: "color-mix(in srgb, var(--accent-soft) 55%, transparent)" },
  ".cm-activeLineGutter": { backgroundColor: "var(--accent-soft)" },
  "&.cm-focused": { outline: "2px solid var(--focus)", outlineOffset: "2px" },
  ".cm-cursor": { borderLeftColor: "var(--text)" },
  "&.cm-focused .cm-selectionBackground, ::selection": { backgroundColor: "color-mix(in srgb, var(--link) 30%, transparent)" },
});

/**
 * Colores de sintaxis desde variables CSS (code.module.css): el estilo por defecto de CodeMirror
 * está pensado para fondo claro y en el tema oscuro no llega al contraste AA.
 */
const highlight = HighlightStyle.define([
  { tag: [t.keyword, t.controlKeyword, t.definitionKeyword, t.moduleKeyword, t.processingInstruction], color: "var(--cm-keyword)" },
  { tag: [t.string, t.special(t.string), t.character], color: "var(--cm-string)" },
  { tag: [t.number, t.bool, t.null, t.atom], color: "var(--cm-number)" },
  { tag: [t.comment, t.lineComment, t.blockComment], color: "var(--cm-comment)", fontStyle: "italic" },
  { tag: [t.function(t.variableName), t.function(t.propertyName), t.macroName], color: "var(--cm-function)" },
  { tag: [t.typeName, t.className, t.standard(t.variableName)], color: "var(--cm-type)" },
  { tag: [t.variableName, t.propertyName, t.operator, t.punctuation], color: "var(--text)" },
  { tag: t.invalid, color: "var(--danger)" },
]);

export function CodeEditor({
  value,
  onChange,
  language,
  label,
  readOnly = false,
  minLines = 10,
}: {
  value: string;
  onChange?: (value: string) => void;
  language: EditorLanguage;
  label: string;
  readOnly?: boolean;
  minLines?: number;
}) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    if (!host.current) return;
    const v = new EditorView({
      parent: host.current,
      state: EditorState.create({
        doc: value,
        extensions: [
          basicSetup,
          language === "python" ? python() : cpp(),
          theme,
          syntaxHighlighting(highlight),
          EditorState.readOnly.of(readOnly),
          EditorView.editable.of(!readOnly),
          // tabindex explícito: también el editor de solo lectura se alcanza y se desplaza con el teclado.
          EditorView.contentAttributes.of({ "aria-label": label, tabindex: "0", ...(readOnly ? { "aria-readonly": "true" } : {}) }),
          EditorView.updateListener.of((u) => {
            if (u.docChanged) onChangeRef.current?.(u.state.doc.toString());
          }),
        ],
      }),
    });
    view.current = v;
    return () => {
      v.destroy();
      view.current = null;
    };
    // El documento se sincroniza abajo; recrear el editor en cada cambio perdería el cursor.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language, readOnly, label]);

  // Valor externo (ejemplo cargado, código regenerado): reemplaza el documento si difiere.
  useEffect(() => {
    const v = view.current;
    if (v && v.state.doc.toString() !== value) v.dispatch({ changes: { from: 0, to: v.state.doc.length, insert: value } });
  }, [value]);

  return <div ref={host} className={s.editor} style={{ minHeight: `${minLines * 1.45 + 1}em` }} />;
}
