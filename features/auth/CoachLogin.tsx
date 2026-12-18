"use client";
/**
 * Acceso del coach (32.2): iniciar sesión, recuperar contraseña y activar una cuenta autorizada.
 * Solo los correos que la administración autorizó llegan a ser coach; el formulario no lo revela.
 */
import { useState, type FormEvent } from "react";
import { PasswordInput } from "./PasswordInput";
import { postJson } from "./post";
import s from "./auth.module.css";

type View = "entrar" | "recuperar" | "activar";

export function CoachLogin({ initial = "entrar", siguiente }: { initial?: View; siguiente?: string }) {
  const [view, setView] = useState<View>(initial);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function go(v: View) {
    setView(v);
    setError(null);
    setOk(null);
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const correo = String(form.get("correo") ?? "");
    const contrasena = String(form.get("contrasena") ?? "");
    setBusy(true);
    setError(null);
    setOk(null);
    const url = view === "entrar" ? "/api/auth/coach" : view === "recuperar" ? "/api/auth/coach/recuperar" : "/api/auth/coach/registro";
    const { data } = await postJson<{ ok?: boolean; next?: string; message?: string; error?: string }>(url, view === "recuperar" ? { correo } : { correo, contrasena, ...(siguiente ? { siguiente } : {}) });
    setBusy(false);
    if (data.ok && data.next) {
      // Navegación completa a propósito: el proxy vuelve a leer las cookies de sesión.
      window.location.assign(data.next);
      return;
    }
    if (data.ok) setOk(data.message ?? "Listo.");
    else setError(data.error ?? "No se pudo completar. Inténtalo otra vez.");
  }

  const heading = view === "entrar" ? null : view === "recuperar" ? "Recuperar la contraseña" : "Activar mi cuenta de coach";

  return (
    <>
      <form className={s.form} onSubmit={submit} noValidate>
        {heading ? <h2 className={s.label}>{heading}</h2> : null}
        {view === "activar" ? (
          <p className={s.hint}>Solo funciona con un correo que la administración de la academia haya autorizado. Te enviaremos un enlace para verificarlo.</p>
        ) : null}
        <div className={s.field}>
          <label htmlFor="correo" className={s.label}>
            Correo
          </label>
          <input id="correo" name="correo" type="email" className={s.input} autoComplete="email" required maxLength={254} />
        </div>
        {view !== "recuperar" ? (
          <div className={s.field}>
            <label htmlFor="contrasena" className={s.label}>
              Contraseña
            </label>
            <PasswordInput id="contrasena" name="contrasena" autoComplete={view === "activar" ? "new-password" : "current-password"} required minLength={view === "activar" ? 10 : undefined} maxLength={72} />
            {view === "activar" ? <span className={s.hint}>De 10 a 72 caracteres.</span> : null}
          </div>
        ) : null}
        {error ? (
          <p className={s.error} role="alert">
            {error}
          </p>
        ) : null}
        {ok ? (
          <p className={s.ok} role="status">
            {ok}
          </p>
        ) : null}
        <button type="submit" className={`btn btn--primary ${s.submit}`} disabled={busy}>
          {busy ? "Enviando…" : view === "entrar" ? "Entrar" : view === "recuperar" ? "Enviar enlace" : "Activar cuenta"}
        </button>
      </form>
      <div className={s.links}>
        {view !== "entrar" ? (
          <button type="button" onClick={() => go("entrar")}>
            Ya tengo cuenta: iniciar sesión
          </button>
        ) : null}
        {view !== "recuperar" ? (
          <button type="button" onClick={() => go("recuperar")}>
            Olvidé mi contraseña
          </button>
        ) : null}
        {view !== "activar" ? (
          <button type="button" onClick={() => go("activar")}>
            Activar una cuenta autorizada
          </button>
        ) : null}
      </div>
    </>
  );
}
