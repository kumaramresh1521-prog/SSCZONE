import type { Metadata } from "next";
import Link from "next/link";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { resolvePaperIdWithFallback, getPaperSlug } from "@/lib/paper-slugs";

interface LayoutProps {
  children: React.ReactNode;
  params: Promise<{ paperId: string }>;
}

export const revalidate = 3600;

async function fetchPaperMeta(paperParam: string) {
  try {
    const resolvedId = await resolvePaperIdWithFallback(paperParam, supabaseAdmin);
    if (!resolvedId) return null;
    const { data } = await supabaseAdmin
      .from("previous_papers")
      .select("id, title, year, total_questions, duration_minutes, exam_id, exams(id, title, slug)")
      .eq("id", resolvedId)
      .maybeSingle();
    return data || null;
  } catch {
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ paperId: string }>;
}): Promise<Metadata> {
  const { paperId } = await params;
  const paper = await fetchPaperMeta(paperId);

  if (!paper) {
    return {
      title: "SSC PYQ CBT Mock Test",
      description:
        "Attempt SSC CGL & CHSL previous year shift papers in real online CBT mode with bilingual Hindi/English questions and instant solutions.",
    };
  }

  const slug = getPaperSlug(paper);
  const canonical = `https://ssczone.com/take-test/${slug}`;
  const totalQ = paper.total_questions || 100;
  const dur = paper.duration_minutes || 60;
  const title = `${paper.title} — CBT Mock Test`;
  const description = `Attempt ${paper.title} (${totalQ} questions, ${dur} minutes) free in online CBT mode with Hindi & English questions, negative marking analysis, and step-by-step solutions.`;

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: "SSCZone",
      type: "website",
      images: [
        {
          url: "/og-banner.png",
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ["/og-banner.png"],
    },
  };
}

export default async function TakeTestLayout({ children, params }: LayoutProps) {
  const { paperId } = await params;
  const paper = await fetchPaperMeta(paperId);
  const totalQ = paper?.total_questions || 100;
  const dur = paper?.duration_minutes || 60;
  const examObj: any = Array.isArray(paper?.exams) ? paper?.exams[0] : paper?.exams;

  return (
    <div className="min-h-screen flex flex-col">
      <div className="flex-1">{children}</div>
      {paper && (
        <section
          aria-label="Paper Overview"
          className="border-t border-slate-200 bg-white px-4 py-6 text-slate-700"
        >
          <div className="mx-auto max-w-5xl space-y-2">
            <h1 className="text-base sm:text-lg font-extrabold text-slate-900">
              {paper.title} — Online CBT Mock Test
            </h1>
            <p className="text-xs sm:text-sm leading-relaxed text-slate-600">
              Practice this real {examObj?.title || "SSC"} previous year shift paper with{" "}
              <strong>{totalQ} questions</strong> in <strong>{dur} minutes</strong>. Includes
              English &amp; Hindi bilingual interface, section timer, negative marking scorecard,
              and verified solutions for every question.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-1 text-xs font-bold text-blue-700">
              <Link href="/papers" className="hover:underline">
                ← All PYQ Shift Papers
              </Link>
              <Link href="/practice" className="hover:underline">
                Chapter-Wise Practice
              </Link>
              <Link href="/notes" className="hover:underline">
                Free PDF Notes
              </Link>
              <Link href="/syllabus" className="hover:underline">
                Syllabus Tracker
              </Link>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
