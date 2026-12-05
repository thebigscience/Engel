"use client";
/**
 * «Tus datos en este navegador» (F2-RETENTION, parte local): ver qué hay guardado, descargarlo,
 * traerlo de otra computadora y borrarlo. Actúa solo sobre el alumno activo: los demás perfiles de
 * este navegador no se tocan. La lógica está en lib/local-data.ts.
 */
import { useRef, useState, useSyncExternalStore } from "react";
import { downloadText, readTextFile } from "@/lib/download";
import { scopeKey } from "@/lib/learner-scope";
import { readRegistry } from "@/lib/learners";
import { MAX_IMPORT_BYTES, buildExport, collectLearnerData, deletionKeys, exportFileName, parseExport, summarize, type LearnerExport } from "@/lib/local-data";
import { currentOwner, emitStorageChange, rawKeys, rawRead, rawRemove, storageKind, subscribeStorage } from "@/lib/storage";
import styles from "./account.module.css";

type Message = { tone: "success" | "danger"; text: string } | null;

function activeAlias(): string {
  const reg = readRegistry();
  if (reg.account) return "Cuenta";
  return reg.learners.find((l) => l.id === reg.active)?.alias ?? "Perfil principal";
}

function snapshot(): Record<string, string> {
  return collectLearnerData(rawKeys(), rawRead, currentOwner());
}

/** Instantánea serializada: useSyncExternalStore compara cadenas por valor. */
function readState(): string {
  return JSON.stringify({ entries: snapshot(), alias: activeAlias() });
}

export function LocalDataPanel() {
  // localStorage solo existe en el cliente; en el servidor el panel no se pinta.
  const state = useSyncExternalStore(subscribeStorage, readState, () => null);
  const [confirm, setConfirm] = useState<"borrar" | null>(null);
  const [pending, setPending] = useState<LearnerExport | null>(null);
  const [message, setMessage] = useState<Message>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  if (!state) return null;
  const { entries, alias } = JSON.parse(state) as { entries: Record<string, string>; alias: string };
  const groups = summarize(entries);
  const total = Object.keys(entries).length;

  function exportNow() {
    const data = buildExport(snapshot(), alias);
    downloadText(exportFileName(alias), JSON.stringify(data, null, 2), "application/json");
    setMessage({ tone: "success", text: `Descargado: ${Object.keys(data.entries).length} registros de ${alias}.` });
  }

  async function chooseFile(file: File | undefined) {
    setMessage(null);
    if (!file) return;
    const read = await readTextFile(file, MAX_IMPORT_BYTES);
    if (!read.ok) return setMessage({ tone: "danger", text: read.error });
    const parsed = parseExport(read.text);
    if (!parsed.ok) return setMessage({ tone: "danger", text: parsed.error });
    setPending(parsed.data);
  }

  function replaceWith(next: Record<string, string>) {
    const owner = currentOwner();
    const before = snapshot();
    const remove = () => deletionKeys(rawKeys(), owner).forEach(rawRemove);
    remove();
    try {
      for (const [key, value] of Object.entries(next)) window.localStorage.setItem(scopeKey(key, owner), value);
      return true;
    } catch {
      // Sin espacio o almacenamiento bloqueado: se restaura lo que había.
      remove();
      try {
        for (const [key, value] of Object.entries(before)) window.localStorage.setItem(scopeKey(key, owner), value);
      } catch {
        /* el aviso ya explica que no se pudo */
      }
      return false;
    }
  }

  function importNow() {
    if (!pending) return;
    if (replaceWith(pending.entries)) {
      emitStorageChange();
      window.location.reload();
    } else {
      setPending(null);
      setMessage({ tone: "danger", text: "No hay espacio para guardar la importación en este navegador. Tus datos anteriores se conservaron." });
    }
  }

  function deleteNow() {
    const keys = deletionKeys(rawKeys(), currentOwner());
    keys.forEach(rawRemove);
    emitStorageChange();
    setConfirm(null);
    setMessage({ tone: "success", text: `Se borraron ${keys.length} registros de ${alias} en este navegador.` });
  }

  return (
    <section className={styles.panel} aria-labelledby="datos-locales">
      <h2 id="datos-locales" className={styles.h2}>
        Tus datos en este navegador
      </h2>
      <p>
        Todo lo que guarda {alias} está en esta computadora. Puedes descargarlo para llevarlo a otra, traerlo de vuelta o borrarlo. Los
        otros perfiles y los ajustes del dispositivo no cambian.
      </p>
      {storageKind() === "memory" ? (
        <p className={styles.muted}>Este navegador no permite guardar datos: lo de esta visita se pierde al cerrar la pestaña.</p>
      ) : null}
      {total ? (
        <table className={styles.table} data-testid="local-data-summary">
          <caption className="visually-hidden">Datos guardados de {alias}</caption>
          <thead>
            <tr>
              <th scope="col">Qué</th>
              <th scope="col">Registros</th>
            </tr>
          </thead>
          <tbody>
            {groups.map((g) => (
              <tr key={g.label}>
                <td>{g.label}</td>
                <td>{g.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className={styles.muted} data-testid="local-data-empty">
          {alias} todavía no tiene nada guardado aquí. Empieza una lección y tu avance aparecerá en esta lista.
        </p>
      )}

      <div className={styles.actions}>
        <button type="button" className="btn btn--secondary" onClick={exportNow} disabled={!total}>
          Descargar mis datos
        </button>
        <button type="button" className="btn btn--ghost" onClick={() => fileRef.current?.click()}>
          Importar desde un archivo
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="visually-hidden"
          aria-label="Archivo de datos exportado"
          tabIndex={-1}
          onChange={(e) => {
            void chooseFile(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        {total ? (
          confirm === "borrar" ? null : (
            <button type="button" className="btn btn--ghost" onClick={() => setConfirm("borrar")}>
              Borrar mis datos
            </button>
          )
        ) : null}
      </div>

      {pending ? (
        <div role="group" aria-label="Confirmar importación" className={styles.confirm}>
          <span>
            El archivo trae {Object.keys(pending.entries).length} registros
            {pending.alias ? ` de ${pending.alias}` : ""}
            {pending.exportedAt ? `, exportados el ${pending.exportedAt.slice(0, 10)}` : ""}. Reemplazarán lo que {alias} tiene guardado aquí.
          </span>
          <button type="button" className="btn btn--primary" onClick={importNow}>
            Reemplazar con el archivo
          </button>
          <button type="button" className="btn btn--ghost" onClick={() => setPending(null)}>
            Cancelar
          </button>
        </div>
      ) : null}

      {confirm === "borrar" ? (
        <div role="group" aria-label="Confirmar borrado de datos" className={styles.confirm}>
          <span>Se borrarán {total} registros de {alias} en este navegador. No se puede deshacer; si quieres conservarlos, descárgalos antes.</span>
          <button type="button" className="btn btn--danger" onClick={deleteNow}>
            Borrar {total} registros
          </button>
          <button type="button" className="btn btn--ghost" onClick={() => setConfirm(null)}>
            Cancelar
          </button>
        </div>
      ) : null}

      {message ? (
        <p role="status" className={styles.muted} data-tone={message.tone}>
          {message.text}
        </p>
      ) : null}
    </section>
  );
}
