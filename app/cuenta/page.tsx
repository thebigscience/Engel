import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { AccountPanel } from "@/features/account/AccountPanel";
import { LearnerSwitcher } from "@/features/account/LearnerSwitcher";
import { PreferencesPanel } from "@/features/account/PreferencesPanel";

export const metadata: Metadata = { title: "Mi cuenta y ajustes" };

export default function AccountPage() {
  return (
    <div className="page">
      <PageHeader title="Mi cuenta y ajustes" lead="Ajustes de la experiencia, tu perfil, tus equipos y dónde se guarda tu avance." />
      <LearnerSwitcher />
      <PreferencesPanel />
      <AccountPanel />
    </div>
  );
}
