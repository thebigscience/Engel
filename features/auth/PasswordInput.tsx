"use client";
import { useState, type InputHTMLAttributes } from "react";
import s from "./auth.module.css";

/** Campo de contraseña con botón para mostrarla (ayuda a los alumnos pequeños a revisar lo que escriben). */
export function PasswordInput(props: InputHTMLAttributes<HTMLInputElement> & { id: string }) {
  const [shown, setShown] = useState(false);
  return (
    <div className={s.password}>
      <input {...props} type={shown ? "text" : "password"} className={s.input} />
      <button type="button" className="btn btn--secondary" aria-controls={props.id} aria-pressed={shown} onClick={() => setShown((v) => !v)}>
        {shown ? "Ocultar" : "Mostrar"}
      </button>
    </div>
  );
}
