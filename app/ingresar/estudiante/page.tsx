import type { Metadata } from "next";
import Link from "next/link";
import { AuthFrame } from "@/features/auth/AuthFrame";
import { StudentLogin } from "@/features/auth/StudentLogin";
import s from "@/features/auth/auth.module.css";

export const metadata: Metadata = { title: "Entrar como estudiante" };

export default async function StudentLoginPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const siguiente = typeof sp.siguiente === "string" ? sp.siguiente : undefined;
  return (
    <AuthFrame>
      <div>
        <h1 className={s.title}>Entra a tu academia</h1>
        <p className={s.lead}>Escribe el usuario y la contraseña de tu ficha.</p>
      </div>
      <StudentLogin siguiente={siguiente} />
      <p className={s.hint}>¿Olvidaste tu contraseña? Pídele a tu coach que te dé una nueva.</p>
      <Link href="/ingresar" className={s.back}>
        Volver
      </Link>
    </AuthFrame>
  );
}
