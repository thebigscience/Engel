"use client";
/**
 * Fichas de acceso para imprimir o guardar como PDF (32.8). Llevan nombre, usuario, contraseña
 * inicial, categoría, dirección de ingreso y un QR que SOLO abre la página de ingreso: el QR no
 * contiene credenciales. Las contraseñas existen únicamente en esta vista; al cerrarla se pierden
 * (no se guardan en el navegador ni en el servidor).
 */
import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { ROUTE_NAMES } from "@/lib/auth/accounts";
import type { Credential } from "./api";
import s from "./students.module.css";

export function loginUrl(): string {
  return `${window.location.origin}/ingresar/estudiante`;
}

export function CredentialSlips({ credentials, onClose }: { credentials: Credential[]; onClose: () => void }) {
  const [qr, setQr] = useState<string | null>(null);
  const [url, setUrl] = useState("");

  useEffect(() => {
    const u = loginUrl();
    QRCode.toDataURL(u, { margin: 1, width: 160, errorCorrectionLevel: "M" })
      .then((d) => {
        setUrl(u);
        setQr(d);
      })
      .catch(() => setUrl(u));
  }, []);

  return (
    <section className={s.slipsWrap} aria-labelledby="fichas-titulo">
      <div className={s.slipsHead}>
        <div>
          <h2 id="fichas-titulo" className={s.h2}>
            {credentials.length === 1 ? "Ficha de acceso" : `${credentials.length} fichas de acceso`}
          </h2>
          <p className={s.warn} role="note">
            Las contraseñas solo se muestran ahora y no se guardan en ningún lado. Imprime o guarda como PDF antes de cerrar. Si se pierde una, restablécela.
          </p>
        </div>
        <div className={s.actions}>
          <button type="button" className="btn btn--primary" onClick={() => window.print()}>
            Imprimir o guardar PDF
          </button>
          <button type="button" className="btn btn--secondary" onClick={onClose}>
            Cerrar fichas
          </button>
        </div>
      </div>
      <ul className={s.slips} role="list" data-print-area>
        {credentials.map((c) => (
          <li key={c.id} className={s.slip}>
            <div className={s.slipHead}>
              <div>
                <p className={s.slipName}>{[c.displayName, c.familyName].filter(Boolean).join(" ")}</p>
                <p className={s.slipRoute}>{c.routes.map((r) => ROUTE_NAMES[r]).join(" · ")}</p>
              </div>
              {/* QR generado aquí como data URL: no hay nada que optimizar con next/image. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {qr ? <img src={qr} width={88} height={88} alt="Código QR que abre la página de ingreso (no contiene la contraseña)" className={s.slipQr} /> : null}
            </div>
            <dl className={s.slipCreds}>
              <dt>Usuario</dt>
              <dd>{c.username}</dd>
              <dt>Contraseña</dt>
              <dd>{c.password}</dd>
            </dl>
            <p className={s.slipUrl}>Entra en {url ? url.replace(/^https?:\/\//, "") : "…/ingresar/estudiante"}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
