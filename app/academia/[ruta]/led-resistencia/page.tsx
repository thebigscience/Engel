import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LedLesson } from "@/features/lesson/LedLesson";
import { getLessonContent, isRuta, RUTAS } from "@/features/lesson/content";

interface LedLessonPageProps {
  params: Promise<{ ruta: string }>;
}

export const dynamicParams = false;

export function generateStaticParams() {
  return RUTAS.map((ruta) => ({ ruta }));
}

export async function generateMetadata({ params }: LedLessonPageProps): Promise<Metadata> {
  const { ruta } = await params;
  if (!isRuta(ruta)) return { title: "Lección no encontrada" };
  const content = getLessonContent(ruta);
  return {
    title: `${content.title} · ${content.routeName}`,
    description: content.subtitle,
  };
}

export default async function LedLessonPage({ params }: LedLessonPageProps) {
  const { ruta } = await params;
  if (!isRuta(ruta)) notFound();
  return <LedLesson ruta={ruta} />;
}
