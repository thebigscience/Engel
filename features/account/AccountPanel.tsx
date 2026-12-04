"use client";
/**
 * Cuenta del alumno o coach. Tres estados honestos:
 * 1. Supabase no configurado → explica que el progreso vive solo en este navegador.
 * 2. Configurado sin sesión → iniciar sesión o crear cuenta (la crea un adulto responsable).
 * 3. Con sesión → perfil, equipos, unirse con código, sincronización y borrado de datos.
 */
import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Icon } from "@/components/icons";
import { StatusBadge } from "@/components/ui";
import { getSupabase, useSession } from "@/lib/supabase/client";
import { runSync } from "./AutoSync";
import { useSyncState } from "./sync-store";
import styles from "./account.module.css";

interface Profile {
  id: string;
  display_name: string;
  role: "student" | "coach" | "admin";
  age_band: "primaria" | "secundaria" | "preparatoria" | null;
}

interface TeamRow {
  id: string;
  name: string;
  route: "kids" | "line" | "maze";
}

const ROLE_LABEL: Record<Profile["role"], string> = { student: "Alumno", coach: "Coach", admin: "Administración" };
const ROUTE_LABEL: Record<TeamRow["route"], string> = { kids: "RoboLine Kids", line: "Rescue Line", maze: "Rescue Maze" };

export function AccountPanel() {
  const { configured, ready, session } = useSession();
  if (!ready) return <p className={styles.muted}>Comprobando la sesión…</p>;
  if (!configured) return <NotConfigured />;
  if (!session) return <SignIn />;
  return <SignedIn userId={session.user.id} email={session.user.email ?? ""} />;
}

function NotConfigured() {
  return (
    <section className={styles.panel} aria-labelledby="no-config">
      <h2 id="no-config" className={styles.h2}>
        La cuenta en línea todavía no está activada
      </h2>
      <p>
        Puedes aprender sin cuenta: tu avance se guarda en este navegador. Si cambias de computadora o
        borras los datos del navegador, ese avance no te acompaña.
      </p>
      <p className={styles.muted}>
        Para la administración: las cuentas, los equipos y la sincronización se activan al configurar
        Supabase. Los pasos están en <code>docs/SUPABASE_SETUP.md</code>.
      </p>
      <Link href="/" className="btn btn--primary">
        Seguir aprendiendo
      </Link>
    </section>
  );
}

function SignIn() {
  const [mode, setMode] = useState<"entrar" | "crear">("entrar");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: "success" | "danger"; text: string } | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const client = getSupabase();
    if (!client) return;
    setBusy(true);
    setMessage(null);
    const { data, error } =
      mode === "entrar"
        ? await client.auth.signInWithPassword({ email, password })
        : await client.auth.signUp({ email, password });
    setBusy(false);
    if (error) {
      setMessage({ tone: "danger", text: translateAuthError(error.message) });
      return;
    }
    if (mode === "crear" && !data.session) {
      setMessage({ tone: "success", text: "Cuenta creada. Abre el correo de confirmación y después inicia sesión." });
      setMode("entrar");
    }
  }

  return (
    <section className={styles.panel} aria-labelledby="signin-title">
      <h2 id="signin-title" className={styles.h2}>
        {mode === "entrar" ? "Iniciar sesión" : "Crear una cuenta"}
      </h2>
      {mode === "crear" ? (
        <p className={styles.muted}>
          Si el alumno es menor de edad, la cuenta la crea su madre, padre, tutor o coach con un correo
          de un adulto responsable. Solo guardamos un nombre visible y el avance de aprendizaje.
        </p>
      ) : null}
      <form className={styles.form} onSubmit={submit}>
        <div className="field">
          <label htmlFor="acc-email">Correo</label>
          <input id="acc-email" className={styles.input} type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="acc-pass">Contraseña</label>
          <input
            id="acc-pass"
            className={styles.input}
            type="password"
            autoComplete={mode === "entrar" ? "current-password" : "new-password"}
            minLength={8}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        <button type="submit" className="btn btn--primary" disabled={busy}>
          {busy ? "Enviando…" : mode === "entrar" ? "Iniciar sesión" : "Crear cuenta"}
        </button>
      </form>
      <div role="status" aria-live="polite">
        {message ? <StatusBadge tone={message.tone}>{message.text}</StatusBadge> : null}
      </div>
      <button type="button" className="btn btn--ghost" onClick={() => setMode(mode === "entrar" ? "crear" : "entrar")}>
        {mode === "entrar" ? "No tengo cuenta: crear una" : "Ya tengo cuenta: iniciar sesión"}
      </button>
    </section>
  );
}

function translateAuthError(msg: string): string {
  if (/invalid login/i.test(msg)) return "Correo o contraseña incorrectos.";
  if (/already registered/i.test(msg)) return "Ese correo ya tiene cuenta. Inicia sesión.";
  if (/password/i.test(msg)) return "La contraseña debe tener al menos 8 caracteres.";
  if (/rate limit/i.test(msg)) return "Demasiados intentos. Espera unos minutos.";
  return `No se pudo completar: ${msg}`;
}

function SignedIn({ userId, email }: { userId: string; email: string }) {
  const client = getSupabase()!;
  const [profile, setProfile] = useState<Profile | null>(null);
  const [teams, setTeams] = useState<TeamRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [notice, setNotice] = useState<{ tone: "success" | "danger"; text: string } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const sync = useSyncState();

  const load = useCallback(async () => {
    const [p, t] = await Promise.all([
      client.from("profiles").select("id, display_name, role, age_band").eq("id", userId).single(),
      client.from("teams").select("id, name, route").order("created_at"),
    ]);
    if (p.error) setError(p.error.message);
    else {
      setProfile(p.data as Profile);
      setName((p.data as Profile).display_name);
    }
    if (!t.error) setTeams((t.data ?? []) as TeamRow[]);
  }, [client, userId]);

  useEffect(() => {
    // Carga inicial desde la red: el setState ocurre tras el await, no en el cuerpo del efecto.
    let active = true;
    void (async () => {
      if (active) await load();
    })();
    return () => {
      active = false;
    };
  }, [load]);

  async function saveName(e: FormEvent) {
    e.preventDefault();
    const { error: err } = await client
      .from("profiles")
      .update({ display_name: name.trim(), updated_at: new Date().toISOString() })
      .eq("id", userId);
    setNotice(err ? { tone: "danger", text: `No se guardó: ${err.message}` } : { tone: "success", text: "Nombre guardado." });
    if (!err) void load();
  }

  async function join(e: FormEvent) {
    e.preventDefault();
    const { error: err } = await client.rpc("join_team", { code });
    if (err) setNotice({ tone: "danger", text: /no válido/.test(err.message) ? "Ese código no existe. Revísalo con tu coach." : err.message });
    else {
      setNotice({ tone: "success", text: "Te uniste al equipo." });
      setCode("");
      void load();
    }
  }

  async function deleteAll() {
    // Primero los archivos propios del bucket privado (la política permite borrar solo los tuyos).
    const files = await client.storage.from("evidence").list(userId, { limit: 1000 });
    if (files.data && files.data.length > 0) {
      await client.storage.from("evidence").remove(files.data.map((f) => `${userId}/${f.name}`));
    }
    const { error: err } = await client.rpc("delete_my_data");
    if (err) {
      setNotice({ tone: "danger", text: `No se borró: ${err.message}` });
      return;
    }
    await client.auth.signOut();
  }

  if (error) return <p role="alert">No se pudo cargar tu perfil: {error}</p>;
  if (!profile) return <p className={styles.muted}>Cargando tu perfil…</p>;

  return (
    <div className={styles.grid}>
      <section className={styles.panel} aria-labelledby="perfil">
        <h2 id="perfil" className={styles.h2}>
          Perfil
        </h2>
        <p className={styles.muted}>
          {email} · {ROLE_LABEL[profile.role]}
        </p>
        <form className={styles.inline} onSubmit={saveName}>
          <div className="field">
            <label htmlFor="acc-name">Nombre visible para tu equipo</label>
            <input id="acc-name" className={styles.input} maxLength={60} required value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <button type="submit" className="btn btn--secondary" disabled={!name.trim() || name.trim() === profile.display_name}>
            Guardar nombre
          </button>
        </form>
        <div role="status" aria-live="polite">
          {notice ? <StatusBadge tone={notice.tone}>{notice.text}</StatusBadge> : null}
        </div>
      </section>

      <section className={styles.panel} aria-labelledby="equipos">
        <h2 id="equipos" className={styles.h2}>
          Equipos
        </h2>
        {teams.length === 0 ? (
          <p className={styles.muted}>Todavía no estás en ningún equipo.</p>
        ) : (
          <ul className={styles.list}>
            {teams.map((t) => (
              <li key={t.id}>
                <strong>{t.name}</strong> <span className={styles.muted}>{ROUTE_LABEL[t.route]}</span>
              </li>
            ))}
          </ul>
        )}
        {profile.role === "student" ? (
          <form className={styles.inline} onSubmit={join}>
            <div className="field">
              <label htmlFor="acc-code">Código de equipo</label>
              <input
                id="acc-code"
                className={styles.input}
                required
                maxLength={8}
                autoCapitalize="characters"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
              />
            </div>
            <button type="submit" className="btn btn--secondary">
              Unirme
            </button>
          </form>
        ) : (
          <Link href="/coach" className="btn btn--secondary">
            Gestionar equipos
          </Link>
        )}
      </section>

      <section className={styles.panel} aria-labelledby="sync">
        <h2 id="sync" className={styles.h2}>
          Sincronización
        </h2>
        <p className={styles.muted}>
          Tu avance se guarda en tu cuenta y en este navegador. Los textos que escribes en respuestas abiertas
          se quedan solo en este dispositivo.
        </p>
        <p role="status" aria-live="polite">
          {sync.running
            ? "Sincronizando…"
            : sync.last
              ? sync.last.error
                ? `Falló la última sincronización: ${sync.last.error}`
                : `Sincronizado: ${sync.last.pushed} lecciones, ${sync.last.events} eventos.`
              : "Aún no se ha sincronizado en esta visita."}
        </p>
        <button type="button" className="btn btn--secondary" onClick={() => void runSync()} disabled={sync.running}>
          Sincronizar ahora
        </button>
      </section>

      <section className={styles.panel} aria-labelledby="datos">
        <h2 id="datos" className={styles.h2}>
          Tus datos
        </h2>
        <div className={styles.actions}>
          <button type="button" className="btn btn--secondary" onClick={() => void client.auth.signOut()}>
            Cerrar sesión
          </button>
          {confirmDelete ? (
            <span role="group" aria-label="Confirmar borrado" className={styles.confirm}>
              <span>Se borrarán tu perfil, avance, intentos y evidencias. No se puede deshacer.</span>
              <button type="button" className="btn btn--danger" onClick={() => void deleteAll()}>
                Borrar todo
              </button>
              <button type="button" className="btn btn--ghost" onClick={() => setConfirmDelete(false)}>
                Cancelar
              </button>
            </span>
          ) : (
            <button type="button" className="btn btn--ghost" onClick={() => setConfirmDelete(true)}>
              <Icon name="alert" size={16} /> Borrar mi cuenta y mis datos
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
