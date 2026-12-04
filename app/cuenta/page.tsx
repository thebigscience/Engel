import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { AccountPanel } from "@/features/account/AccountPanel";

export const metadata: Metadata = { title: "Mi cuenta" };

export default function AccountPage() {
  return (
    <div className="page">
      <PageHeader title="Mi cuenta" lead="Tu perfil, tus equipos y dónde se guarda tu avance." />
      <AccountPanel />
    </div>
  );
}
