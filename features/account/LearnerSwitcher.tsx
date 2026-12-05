"use client";
/**
 * «¿Quién está aprendiendo?»: perfiles de alumno de este navegador (SCA-14). Sirve cuando un
 * equipo comparte computadora: cada alumno ve solo su avance, sus laboratorios y sus intentos.
 * No pide nombres: cada perfil recibe un alias de animal y color.
 */
import { useState } from "react";
import { DEFAULT_LEARNER } from "@/lib/learner-scope";
import { addLearner, removeLearner, switchLearner, useLearners } from "@/lib/learners";
import styles from "./account.module.css";

function reload() {
  window.location.reload();
}

export function LearnerSwitcher() {
  const reg = useLearners();
  const [confirm, setConfirm] = useState<string | null>(null);
  const active = reg.learners.find((l) => l.id === reg.active);

  if (reg.account) {
    return (
      <section className={styles.panel} aria-labelledby="quien">
        <h2 id="quien" className={styles.h2}>
          ¿Quién está aprendiendo?
        </h2>
        <p>Con la sesión iniciada, tu avance se guarda en el espacio de tu cuenta, separado de los perfiles de este navegador.</p>
      </section>
    );
  }

  return (
    <section className={styles.panel} aria-labelledby="quien">
      <h2 id="quien" className={styles.h2}>
        ¿Quién está aprendiendo?
      </h2>
      <p>
        Si compartes esta computadora, cada quien usa su perfil. El avance, los laboratorios y los intentos de un perfil no se ven
        desde otro. Ahora aprende: <strong data-testid="learner-active">{active?.alias ?? "Perfil principal"}</strong>.
      </p>
      <ul className={styles.learners} aria-label="Perfiles de este navegador">
        {reg.learners.map((l) => (
          <li key={l.id} className={styles.learner} data-active={l.id === reg.active}>
            <span className={styles.learnerName}>{l.alias}</span>
            {l.id === reg.active ? (
              <span className={styles.muted}>En uso</span>
            ) : (
              <button
                type="button"
                className="btn btn--secondary"
                onClick={() => {
                  if (switchLearner(l.id)) reload();
                }}
              >
                Usar este perfil
              </button>
            )}
            {l.id !== DEFAULT_LEARNER ? (
              confirm === l.id ? (
                <span role="group" aria-label={`Confirmar borrado de ${l.alias}`} className={styles.confirm}>
                  <span>Se borrará el avance de {l.alias} en este navegador. No se puede deshacer.</span>
                  <button
                    type="button"
                    className="btn btn--danger"
                    onClick={() => {
                      const wasActive = l.id === reg.active;
                      removeLearner(l.id);
                      setConfirm(null);
                      if (wasActive) reload();
                    }}
                  >
                    Borrar perfil
                  </button>
                  <button type="button" className="btn btn--ghost" onClick={() => setConfirm(null)}>
                    Cancelar
                  </button>
                </span>
              ) : (
                <button type="button" className="btn btn--ghost" onClick={() => setConfirm(l.id)}>
                  Borrar
                </button>
              )
            ) : null}
          </li>
        ))}
      </ul>
      <button
        type="button"
        className="btn btn--primary"
        onClick={() => {
          addLearner();
          reload();
        }}
      >
        Agregar perfil
      </button>
    </section>
  );
}
