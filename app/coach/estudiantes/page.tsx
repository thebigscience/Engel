import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { StudentsPanel } from "@/features/coach/students/StudentsPanel";

export const metadata: Metadata = { title: "Mis estudiantes" };

export default function StudentsPage() {
  return (
    <div className="page page--wide">
      <PageHeader title="Mis estudiantes" lead="Crea las cuentas de tus estudiantes, elige sus rutas y entrega sus fichas de acceso. Los estudiantes no necesitan correo." />
      <StudentsPanel />
    </div>
  );
}
