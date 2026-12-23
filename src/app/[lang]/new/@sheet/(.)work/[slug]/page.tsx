import { notFound } from "next/navigation";

import { profile } from "@/content";
import { useCopy } from "@/journey/copy";
import { findWork, work } from "@/journey/data";
import ProjectDetail from "@/journey/ui/ProjectDetail";
import Sheet from "@/journey/ui/Sheet";
import { isLocale } from "@/libs/i18n";

type Props = { params: Promise<{ lang: string; slug: string }> };

export function generateStaticParams() {
  return work.map((p) => ({ slug: p.slug }));
}

/** A project opened from the journey: the scene stays alive behind it. */
export default async function ProjectSheet({ params }: Props) {
  const { lang, slug } = await params;
  const project = findWork(slug);
  if (!isLocale(lang) || !project) notFound();
  return (
    <Sheet
      key={slug}
      title={`${project.title[lang]} | ${profile.name[lang]}`}
      close={useCopy(lang)("sheet.close")}
    >
      <ProjectDetail project={project} lang={lang} heading="h2" />
    </Sheet>
  );
}
