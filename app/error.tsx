"use client";

import Link from "next/link";
import { EmptyState } from "@/components/ui";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="page page--narrow" role="alert">
      <EmptyState icon="alert" title="Algo falló al mostrar esta pantalla">
        <p>Ocurrió un error inesperado. Puedes reintentar o volver al inicio.</p>
        <div className="empty-state__actions">
          <button type="button" className="btn btn--primary" onClick={reset}>
            Reintentar
          </button>
          <Link href="/" className="btn btn--secondary">
            Volver al inicio
          </Link>
        </div>
      </EmptyState>
    </div>
  );
}
