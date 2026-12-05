"use client";
import { useState, type FormEvent } from "react";
import { PasswordInput } from "./PasswordInput";
import { postJson } from "./post";
import s from "./auth.module.css";

/** Contraseña nueva del coach después de abrir el enlace del correo. */
export function ResetPassword() {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const a = String(form.get("nueva") ?? "");
    const b = String(form.get("repetir") ?? "");
    if (a !== b) {
      setError("Las dos contraseñas no coinciden.");
      return;
    }
    setBusy(true);
    setError(null);
    const { data } = await postJson<{ ok?: boolean; next?: string; error?: string }>("/api/auth/contrasena", { contrasena: a });
    if (data.ok && data.next) {
      // Navegación completa a propósito: el proxy vuelve a leer las cookies de sesión.
      window.location.assign(data.next);
      return;
    }
    setBusy(false);
    setError(data.error ?? "No se pudo cambiar la contraseña.");
  }

  return (
    <form className={s.form} onSubmit={submit} noValidate>
      <div className={s.field}>
        <label htmlFor="nueva" className={s.label}>
          Contraseña nueva
        </label>
        <PasswordInput id="nueva" name="nueva" autoComplete="new-password" required minLength={10} maxLength={72} />
        <span className={s.hint}>De 10 a 72 caracteres.</span>
      </div>
      <div className={s.field}>
        <label htmlFor="repetir" className={s.label}>
          Repite la contraseña
        </label>
        <PasswordInput id="repetir" name="repetir" autoComplete="new-password" required maxLength={72} />
      </div>
      {error ? (
        <p className={s.error} role="alert">
          {error}
        </p>
      ) : null}
      <button type="submit" className={`btn btn--primary ${s.submit}`} disabled={busy}>
        {busy ? "Guardando…" : "Guardar contraseña"}
      </button>
    </form>
  );
}
