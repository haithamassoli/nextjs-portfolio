import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { useCopy } from "@/journey/copy";
import { findWork, work } from "@/journey/data";
import ProjectDetail from "@/journey/ui/ProjectDetail";
import { href, isLocale } from "@/libs/i18n";

type Props = { params: Promise<{ lang: string; slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return work.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, slug } = await params;
  const p = findWork(slug);
  if (!isLocale(lang) || !p) return {};
  return {
    title: p.title[lang],
    description: p.tagline[lang],
    alternates: {
      canonical: `/${lang}/new/work/${slug}`,
      languages: {
        en: `/en/new/work/${slug}`,
        ar: `/ar/new/work/${slug}`,
        "x-default": `/en/new/work/${slug}`,
      },
    },
  };
}

/** The same project when its link is opened directly. */
export default async function ProjectPage({ params }: Props) {
  const { lang, slug } = await params;
  const project = findWork(slug);
  if (!isLocale(lang) || !project) notFound();
  const c = useCopy(lang);
  const other = lang === "ar" ? "en" : "ar";
  return (
    <div className="solo">
      <nav className="solo-nav">
        <Link href={`${href(lang, "new")}#city`}>{c("detail.back")}</Link>
        <a href={href(other, `new/work/${slug}`)} hrefLang={other} lang={other}>
          {c("hud.lang")}
        </a>
      </nav>
      <main>
        <ProjectDetail project={project} lang={lang} />
      </main>
    </div>
  );
}
