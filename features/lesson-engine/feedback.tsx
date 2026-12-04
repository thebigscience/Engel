import type { ReactNode } from "react";
import styles from "./engine.module.css";

export type Tone = "success" | "warning" | "error" | "info";

export function CheckGlyph() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path d="m5 12.5 4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function AlertGlyph() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path d="M12 4 2.5 20h19Z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      <path d="M12 10v4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <circle cx="12" cy="17.3" r="1.1" fill="currentColor" />
    </svg>
  );
}

export function InfoGlyph() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="M12 11v6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <circle cx="12" cy="7.6" r="1.2" fill="currentColor" />
    </svg>
  );
}

/** Mensaje de retroalimentación: icono + texto, el color nunca es el único portador. */
export function FeedbackLine({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <p className={`${styles.feedback} ${styles[`fb_${tone}`]}`}>
      <span className={styles.feedbackMark} aria-hidden="true">
        {tone === "success" ? <CheckGlyph /> : tone === "info" ? <InfoGlyph /> : <AlertGlyph />}
      </span>
      <span>{children}</span>
    </p>
  );
}
