import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { AuthFrame } from "@/features/auth/AuthFrame";
import { accessMode } from "@/lib/access/mode";
import s from "@/features/auth/auth.module.css";

export const metadata: Metadata = { title: "Ingresar" };
export const dynamic = "force-dynamic";

const STATES: Record<string, string> = {
  suspendida: "Esta cuenta no está activa en este momento. Habla con tu coach.",
  "sin-ruta": "Tu cuenta todavía no tiene una ruta habilitada. Tu coach puede habilitarla desde su panel.",
};

export default async function IngresarPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const estado = typeof sp.estado === "string" ? STATES[sp.estado] : undefined;
  const demo = accessMode() === "demo";
  // La página que la persona quería abrir; el servidor la valida al iniciar sesión.
  const keep = typeof sp.siguiente === "string" && sp.siguiente.startsWith("/") ? `?siguiente=${encodeURIComponent(sp.siguiente)}` : "";
  return (
    <AuthFrame wide>
      <h1 className={s.title}>¿Cómo entras hoy?</h1>
      {estado ? (
        <p className={s.notice} role="status">
          {estado}
        </p>
      ) : null}
      {demo ? (
        <p className={s.notice}>
          Este servidor está en modo demostración: no usa cuentas y el avance se guarda en el navegador. <Link href="/">Abrir la demostración</Link>.
        </p>
      ) : null}
      <nav className={s.doors} aria-label="Tipo de cuenta">
        <Link href={`/ingresar/estudiante${keep}`} className={s.door}>
          <span className={s.doorIcon} aria-hidden="true">
            <Icon name="robot" size={26} />
          </span>
          <span className={s.doorTitle}>Soy estudiante</span>
          <span className={s.doorText}>Con el usuario y la contraseña que te dio tu coach.</span>
        </Link>
        <Link href={`/ingresar/coach${keep}`} className={s.door}>
          <span className={s.doorIcon} aria-hidden="true">
            <Icon name="coach" size={26} />
          </span>
          <span className={s.doorTitle}>Soy coach</span>
          <span className={s.doorText}>Con el correo autorizado por la academia.</span>
        </Link>
      </nav>
      <p className={s.lead}>
        ¿Primera vez aquí? <Link href="/conoce">Conoce la plataforma</Link>.
      </p>
    </AuthFrame>
  );
}
