"use client";
/** Ajustes de la experiencia: reducir movimiento y sonido de respuesta (apagado por defecto). */
import { setPrefs, usePreferences } from "@/lib/preferences";

export function PreferencesPanel() {
  const prefs = usePreferences();
  return (
    <section className="card" aria-labelledby="ajustes">
      <h2 id="ajustes" className="card__title">
        Ajustes de la experiencia
      </h2>
      <fieldset className="pref-group">
        <legend>Movimiento</legend>
        <label className="pref-option">
          <input type="radio" name="motion" checked={prefs.motion === "sistema"} onChange={() => setPrefs({ motion: "sistema" })} />
          <span>
            Como indique el sistema
            <span className="muted small"> · respeta «reducir movimiento» de tu dispositivo</span>
          </span>
        </label>
        <label className="pref-option">
          <input type="radio" name="motion" checked={prefs.motion === "reducido"} onChange={() => setPrefs({ motion: "reducido" })} />
          <span>
            Reducir movimiento
            <span className="muted small"> · sin transiciones; las simulaciones muestran el resultado sin animar</span>
          </span>
        </label>
      </fieldset>
      <fieldset className="pref-group">
        <legend>Sonido</legend>
        <label className="pref-option">
          <input type="checkbox" checked={prefs.sound} onChange={(e) => setPrefs({ sound: e.target.checked })} />
          <span>
            Tono breve al revisar una respuesta
            <span className="muted small"> · apagado por defecto; nunca suena nada automáticamente</span>
          </span>
        </label>
      </fieldset>
      <p className="card__foot">Se guarda en este navegador.</p>
    </section>
  );
}
