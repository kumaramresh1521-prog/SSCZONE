import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import ExamResizerStudio from "@/components/ExamResizerStudio";
import { EXAM_RESIZER_PRESETS, getPresetById } from "@/lib/exam-resizer-presets";
import { buildResizerStructuredData } from "@/lib/exam-resizer-seo";
import { buildPageMetadata } from "@/lib/seo-store";
import { getCandidateToolsAsync, getResizerGuideMdAsync, CandidateTool } from "@/lib/candidate-tools-store";
import { renderToolMarkdown } from "@/lib/tool-markdown";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export function generateStaticParams() {
  return EXAM_RESIZER_PRESETS.filter((p) => p.id !== "india-post-gds").map((p) => ({
    exam: p.id,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ exam: string }>;
}): Promise<Metadata> {
  const { exam } = await params;
  if (exam === "india-post-gds") {
    const gds = getPresetById("india-post-gds")!;
    return buildPageMetadata("/toolkit/india-post-gds", {
      title: gds.seoTitle,
      description: gds.seoDescription,
      keywords: gds.keywords,
    });
  }

  const preset = getPresetById(exam);
  if (!preset) {
    return { title: "Exam Resizer Not Found" };
  }

  return buildPageMetadata(preset.href, {
    title: preset.seoTitle,
    description: preset.seoDescription,
    keywords: preset.keywords,
  });
}

function findToolForPreset(tools: CandidateTool[], presetId: string, href: string): CandidateTool | undefined {
  const normHref = href.toLowerCase().replace(/\/+$/, "");
  return tools.find((t) => {
    const id = (t.id || "").toLowerCase();
    const tHref = (t.href || "").toLowerCase().replace(/\/+$/, "");
    return id === presetId || id === `${presetId}-resizer` || tHref === normHref;
  });
}

export default async function ExamResizerPage({
  params,
}: {
  params: Promise<{ exam: string }>;
}) {
  const { exam } = await params;

  if (exam === "india-post-gds") {
    redirect("/toolkit/india-post-gds");
  }

  const preset = getPresetById(exam);
  if (!preset) return notFound();

  const [tools, storedGuideMd] = await Promise.all([
    getCandidateToolsAsync(),
    getResizerGuideMdAsync(preset.id),
  ]);
  const cmsTool = findToolForPreset(tools, preset.id, preset.href);
  const rawMd = cmsTool?.content_md?.trim() ? cmsTool.content_md : storedGuideMd;
  const guideHtml = rawMd ? renderToolMarkdown(rawMd) : null;
  const jsonLd = buildResizerStructuredData(preset);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ExamResizerStudio
        presetId={preset.id}
        guideHtml={guideHtml && guideHtml.trim().length > 0 ? guideHtml : null}
        guideBadge={cmsTool?.title ? `${cmsTool.title} Guide` : `${preset.name} Official Guide`}
      />
    </>
  );
}
