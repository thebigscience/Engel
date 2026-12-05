import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ROUTES } from "@/content/routes";
import { AuthFrame } from "@/features/auth/AuthFrame";
import { LearningMascot } from "@/features/mascot/LearningMascot";
import { accessMode } from "@/lib/access/mode";
import { currentAccess } from "@/lib/auth/guard";
import s from "@/features/auth/auth.module.css";

export const metadata: Metadata = { title: "Elige tu ruta" };
export const dynamic = "force-dynamic";

/** Solo para alumnos con más de una ruta: muestra únicamente las que su coach habilitó. */
export default async function ChooseRoutePage() {
  if (accessMode() === "demo") redirect("/");
  const access = await currentAccess();
  if (!access) redirect("/ingresar");
  if (access.role !== "student") redirect("/coach");
  if (access.routes.length === 0) redirect("/ingresar?estado=sin-ruta");
  if (access.routes.length === 1) redirect(`/?ruta=${access.routes[0]}`);
  return (
    <AuthFrame wide>
      <h1 className={s.title}>Hola, {access.displayName}. ¿Qué vas a trabajar hoy?</h1>
      <ul className={s.routes} role="list">
        {access.routes.map((r) => (
          <li key={r}>
            <Link href={`/?ruta=${r}`} className={s.route} data-route={r}>
              <LearningMascot character={r === "kids" ? "engel" : "axel"} state="greeting" size={96} />
              <span className={s.routeName}>{ROUTES[r].name}</span>
              <span className={s.routeText}>{r === "kids" ? "Misiones con Engel" : "Ingeniería con Axel"}</span>
            </Link>
          </li>
        ))}
      </ul>
    </AuthFrame>
  );
}
