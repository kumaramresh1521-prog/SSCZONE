import { notFound } from "next/navigation";
import { getCandidateToolsAsync, CandidateTool } from "@/lib/candidate-tools-store";
import { renderToolMarkdown } from "@/lib/tool-markdown";
import { buildPageMetadata } from "@/lib/seo-store";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, ExternalLink } from "lucide-react";

// ─── Helpers ────────────────────────────────────────────────────────────────

function slugify(str: string) {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function getToolSlug(tool: CandidateTool): string {
  // Use tool.id as slug (already slugified on creation)
  return tool.id;
}

// ─── Metadata ───────────────────────────────────────────────────────────────

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const tools = await getCandidateToolsAsync();
  const tool = tools.find((t) => t.id === slug || slugify(t.title) === slug);

  if (!tool) {
    return {
      title: "Tool Not Found — SSCZone",
      robots: { index: false, follow: true },
    };
  }

  return buildPageMetadata(`/toolkit/${getToolSlug(tool)}`, {
    title: `${tool.title} — Candidate Tools`,
    description: tool.description,
  });
}

// ─── Page Component ─────────────────────────────────────────────────────────

export default async function ToolkitSlugPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const tools = await getCandidateToolsAsync();

  // Find the tool by id or slugified title
  const tool = tools.find(
    (t) => t.id === slug || slugify(t.title) === slug
  );

  // If tool not found OR it has a custom page (hardcoded) → 404
  // (Age calculator, rank predictor etc have hasCustomPage: true)
  if (!tool) return notFound();

  // If tool has a custom hardcoded page, redirect there
  if (tool.hasCustomPage && tool.href && tool.href !== `/toolkit/${slug}`) {
    // This shouldn't be reached normally since custom-page tools link directly
    return notFound();
  }

  const contentHtml = renderToolMarkdown(tool.content_md || "");
  const hasContent = contentHtml.trim().length > 0;

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Back Bar */}
      <div className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center gap-3">
          <Link
            href="/toolkit"
            className="flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-blue-600 transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Toolkit
          </Link>
          <span className="text-slate-300">|</span>
          <span className="text-xs text-slate-500 font-semibold truncate">{tool.title}</span>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-10">

        {/* Tool Header Card */}
        <div className={`rounded-3xl bg-gradient-to-br ${tool.gradient || "from-blue-600 to-indigo-600"} p-8 text-white mb-8 shadow-xl`}>
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div className="flex-1">
              {tool.badge && (
                <span className={`inline-block mb-3 px-3 py-1 rounded-full text-[11px] font-black uppercase ${tool.badgeColor || "bg-white/20 text-white"}`}>
                  {tool.badge}
                </span>
              )}
              <h1 className="text-2xl sm:text-3xl font-black leading-tight mb-3">
                {tool.title}
              </h1>
              <p className="text-sm text-white/85 leading-relaxed max-w-2xl">
                {tool.description}
              </p>
            </div>
          </div>

          {/* Features */}
          {tool.features && tool.features.length > 0 && (
            <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-2">
              {tool.features.map((feat, idx) => (
                <div key={idx} className="flex items-center gap-2 bg-white/10 rounded-xl px-3 py-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-white/80 shrink-0" />
                  <span className="text-xs font-semibold text-white/90">{feat}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Main Content */}
        {hasContent ? (
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-10">
            <div
              className="prose-custom max-w-none"
              dangerouslySetInnerHTML={{ __html: contentHtml }}
            />
          </div>
        ) : (
          /* Empty State */
          <div className="bg-white rounded-3xl border border-dashed border-slate-300 p-12 text-center">
            <div className="text-4xl mb-4">📝</div>
            <h3 className="text-base font-black text-slate-700 mb-2">Content Coming Soon</h3>
            <p className="text-sm text-slate-500 max-w-md mx-auto">
              This tool&apos;s detailed guide and resources are being curated. Please check back soon!
            </p>
            <Link
              href="/toolkit"
              className="inline-flex items-center gap-2 mt-4 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-black hover:bg-blue-700 transition-colors"
            >
              Browse All Tools
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
