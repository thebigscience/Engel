"use client";
import { useEffect, useRef, type ReactNode } from "react";
import s from "./students.module.css";

/** Diálogo modal nativo: foco atrapado, Escape para cerrar y fondo inerte sin código propio. */
export function Dialog({ title, onClose, children, wide = false }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
    return () => d?.close();
  }, []);
  return (
    <dialog ref={ref} className={`${s.dialog} ${wide ? s.dialogWide : ""}`} aria-labelledby="dialogo-titulo" onClose={onClose} onCancel={onClose}>
      <div className={s.dialogHead}>
        <h2 id="dialogo-titulo" className={s.h2}>
          {title}
        </h2>
        <button type="button" className="btn btn--ghost" onClick={onClose}>
          Cerrar
        </button>
      </div>
      <div className={s.dialogBody}>{children}</div>
    </dialog>
  );
}
