import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LESSONS, getLesson } from "@/content/lessons";
import { LessonPlayer } from "@/features/lesson-engine/LessonPlayer";

interface Props {
  params: Promise<{ id: string }>;
}

export const dynamicParams = false;

export function generateStaticParams() {
  return LESSONS.map((l) => ({ id: l.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const lesson = getLesson(id);
  return lesson ? { title: lesson.title, description: lesson.subtitle } : { title: "Lección no encontrada" };
}

export default async function LessonPage({ params }: Props) {
  const { id } = await params;
  const lesson = getLesson(id);
  if (!lesson) notFound();
  // La lección se resuelve en el servidor: el cliente no descarga el catálogo completo.
  return <LessonPlayer lesson={lesson} />;
}
