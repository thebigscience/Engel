import type { Metadata } from "next";
import Link from "next/link";
import { AuthFrame } from "@/features/auth/AuthFrame";
import { CoachLogin } from "@/features/auth/CoachLogin";
import s from "@/features/auth/auth.module.css";

export const metadata: Metadata = { title: "Entrar como coach" };

export default async function CoachLoginPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const siguiente = typeof sp.siguiente === "string" ? sp.siguiente : undefined;
  return (
    <AuthFrame>
      <div>
        <h1 className={s.title}>Panel del coach</h1>
        <p className={s.lead}>Administra a tus estudiantes, sus rutas y sus equipos.</p>
      </div>
      {sp.estado === "enlace-invalido" ? (
        <p className={s.notice} role="status">
          El enlace ya se usó o caducó. Pide uno nuevo.
        </p>
      ) : null}
      <CoachLogin siguiente={siguiente} />
      <Link href="/ingresar" className={s.back}>
        Volver
      </Link>
    </AuthFrame>
  );
}
