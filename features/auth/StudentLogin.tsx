"use client";
/**
 * Inicio de sesión del alumno (32.4): solo usuario, contraseña y «Entrar». Sin correo, sin
 * registro, sin elegir nivel ni categoría: el coach ya decidió su ruta y el servidor lo redirige.
 */
import { useState, type FormEvent } from "react";
import { PasswordInput } from "./PasswordInput";
import { postJson } from "./post";
import s from "./auth.module.css";

export function StudentLogin({ siguiente }: { siguiente?: string }) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    const { data } = await postJson<{ ok?: boolean; next?: string; error?: string }>("/api/auth/estudiante", {
      usuario: String(form.get("usuario") ?? ""),
      contrasena: String(form.get("contrasena") ?? ""),
      ...(siguiente ? { siguiente } : {}),
    });
    if (data.ok && data.next) {
      // Navegación completa a propósito: el proxy vuelve a leer las cookies de sesión.
      window.location.assign(data.next);
      return;
    }
    setBusy(false);
    setError(data.error ?? "No se pudo entrar. Inténtalo otra vez.");
  }

  return (
    <form className={s.form} onSubmit={submit} noValidate aria-describedby={error ? "error-alumno" : undefined}>
      <div className={s.field}>
        <label htmlFor="usuario" className={s.label}>
          Usuario
        </label>
        <input id="usuario" name="usuario" className={s.input} autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} required maxLength={32} />
      </div>
      <div className={s.field}>
        <label htmlFor="contrasena" className={s.label}>
          Contraseña
        </label>
        <PasswordInput id="contrasena" name="contrasena" autoComplete="current-password" required maxLength={72} />
      </div>
      {error ? (
        <p id="error-alumno" className={s.error} role="alert">
          {error}
        </p>
      ) : null}
      <button type="submit" className={`btn btn--primary ${s.submit}`} disabled={busy}>
        {busy ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
