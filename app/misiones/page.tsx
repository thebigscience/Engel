import type { Metadata } from "next";
import { MissionsMap } from "@/features/kids/MissionsMap";

export const metadata: Metadata = { title: "Misiones" };

export default function MissionsPage() {
  return <MissionsMap />;
}
