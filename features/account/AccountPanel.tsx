"use client";
/**
 * Cuenta del alumno o coach. Tres estados honestos:
 * 1. Supabase no configurado → explica que el progreso vive solo en este navegador.
 * 2. Configurado sin sesión → enlaces al acceso (no hay registro público: el coach crea las
 *    cuentas de estudiante).
 * 3. Con sesión → perfil, equipos, sincronización y, para el coach, borrado de su cuenta. Un
 *    estudiante no cambia su nombre, rutas ni equipo, ni se une a equipos con códigos.
 */
import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Icon } from "@/components/icons";
import { StatusBadge } from "@/components/ui";
import { getSupabase, useSession } from "@/lib/supabase/client";
import { postJson } from "@/features/auth/post";
import { runSync } from "./AutoSync";
import { useSyncState } from "./sync-store";
import styles from "./account.module.css";

interface Profile {
  id: string;
  display_name: string;
  username: string | null;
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

/**
 * Sin sesión: no hay registro público (32.1). Las cuentas de alumno las crea su coach y las de
 * coach solo se activan para correos autorizados; aquí solo se enlaza al acceso.
 */
function SignIn() {
  return (
    <section className={styles.panel} aria-labelledby="signin-title">
      <h2 id="signin-title" className={styles.h2}>
        Inicia sesión
      </h2>
      <p className={styles.muted}>Las cuentas de estudiante las crea su coach. No hace falta correo.</p>
      <div className={styles.actions}>
        <Link href="/ingresar/estudiante" className="btn btn--primary">
          Soy estudiante
        </Link>
        <Link href="/ingresar/coach" className="btn btn--secondary">
          Soy coach
        </Link>
      </div>
    </section>
  );
}

async function signOut() {
  await postJson("/api/auth/salir", {});
  // Navegación completa a propósito: el proxy vuelve a leer las cookies de sesión.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  window.location.assign("/ingresar");
}

function SignedIn({ userId, email }: { userId: string; email: string }) {
  const client = getSupabase()!;
  const [profile, setProfile] = useState<Profile | null>(null);
  const [teams, setTeams] = useState<TeamRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [notice, setNotice] = useState<{ tone: "success" | "danger"; text: string } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const sync = useSyncState();

  const load = useCallback(async () => {
    const [p, t] = await Promise.all([
      client.from("profiles").select("id, display_name, username, role, age_band").eq("id", userId).single(),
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
    await signOut();
  }

  const student = profile?.role === "student";

  if (error) return <p role="alert">No se pudo cargar tu perfil: {error}</p>;
  if (!profile) return <p className={styles.muted}>Cargando tu perfil…</p>;

  return (
    <div className={styles.grid}>
      <section className={styles.panel} aria-labelledby="perfil">
        <h2 id="perfil" className={styles.h2}>
          Perfil
        </h2>
        <p className={styles.muted}>
          {/* El correo técnico de un estudiante nunca se muestra: su identidad es el usuario. */}
          {student ? `Usuario: ${profile.username ?? "—"}` : email} · {ROLE_LABEL[profile.role]}
        </p>
        {student ? (
          <p className={styles.muted}>Tu nombre, tus rutas y tu equipo los administra tu coach.</p>
        ) : (
        <form className={styles.inline} onSubmit={saveName}>
          <div className="field">
            <label htmlFor="acc-name">Nombre visible para tu equipo</label>
            <input id="acc-name" className={styles.input} maxLength={60} required value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <button type="submit" className="btn btn--secondary" disabled={!name.trim() || name.trim() === profile.display_name}>
            Guardar nombre
          </button>
        </form>
        )}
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
        {student ? null : (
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
          <button type="button" className="btn btn--secondary" onClick={() => void signOut()}>
            Cerrar sesión
          </button>
          {student ? (
            <p className={styles.muted}>Para borrar tu cuenta y tus datos, habla con tu coach: la cuenta pertenece a tu academia.</p>
          ) : confirmDelete ? (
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
