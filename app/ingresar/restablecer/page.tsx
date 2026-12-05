import type { Metadata } from "next";
import { AuthFrame } from "@/features/auth/AuthFrame";
import { ResetPassword } from "@/features/auth/ResetPassword";
import s from "@/features/auth/auth.module.css";

export const metadata: Metadata = { title: "Nueva contraseña" };

export default function ResetPage() {
  return (
    <AuthFrame>
      <h1 className={s.title}>Elige una contraseña nueva</h1>
      <ResetPassword />
    </AuthFrame>
  );
}
