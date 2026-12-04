import Link from "next/link";
import { EmptyState } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="page page--narrow">
      <EmptyState icon="radar" title="No encontramos esta página">
        <p>La dirección no existe o el módulo todavía no está publicado en la fase 1.</p>
        <div className="empty-state__actions">
          <Link href="/" className="btn btn--primary">
            Volver al inicio
          </Link>
          <Link href="/academia" className="btn btn--secondary">
            Ir a Academia
          </Link>
        </div>
      </EmptyState>
    </div>
  );
}
