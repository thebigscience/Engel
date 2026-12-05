import Link from "next/link";
import type { ReactNode } from "react";
import { BrandMark } from "@/components/icons";
import s from "./auth.module.css";

/** Marco de las pantallas de acceso: sin navegación de la academia (aún no hay ruta). */
export function AuthFrame({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  return (
    <div className={s.page}>
      <header className={s.top}>
        <Link href="/ingresar" className={s.brand}>
          <BrandMark size={28} />
          <span>Robotics Academy</span>
        </Link>
        <Link href="/ayuda" className={s.back}>
          Ayuda
        </Link>
      </header>
      <main id="contenido" className={s.main}>
        <div className={`${s.column} ${wide ? s.columnWide : ""}`}>{children}</div>
      </main>
      <footer className={s.foot}>Las cuentas de alumno las crea su coach. No pedimos correos ni datos personales de los alumnos.</footer>
    </div>
  );
}
