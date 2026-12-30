import type { Metadata } from "next";
import { Suspense } from "react";
import { getChapterNotesAsync, ALL_SUBJECTS } from "@/lib/chapter-notes-store";
import ChapterNotesReaderClient from "./ChapterNotesReaderClient";
import { buildPageMetadata } from "@/lib/seo-store";

export const revalidate = 300; // 5-minute ISR cache to prevent high-frequency database egress

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata("/blog/notes", {
    title: "SSC Chapter-Wise Subject Notes & Theory | Physics, Polity, Maths - SSCZone",
    description:
      "Interactive chapter-wise study notes for SSC CGL, CHSL, CPO & MTS. Master Physics, Chemistry, Indian Polity, History, Geography, and Maths formulas with bilingual chapter notes.",
    keywords: [
      "SSC Physics Notes Chapter wise",
      "SSC CGL Polity Notes",
      "SSC Maths Formula Notes",
      "SSC Chapter wise Theory",
      "SSC General Science Notes",
      "SSC CGL 2026 Study Material",
    ],
  });
}

export default async function ChapterNotesPage() {
  const rawNotes = await getChapterNotesAsync({ active_only: true });
  // Strip full HTML bodies from initial SSR payload (keeps HTML ~120 KB instead of 6.2 MB).
  // ChapterNotesReaderClient already fetches full chapter HTML on demand via /api/chapter-notes?slug=...
  const notes = rawNotes.map((n) => ({
    ...n,
    content: "",
    hindi_content: undefined,
    english_content: undefined,
  }));

  const structuredSchema = {
    "@context": "https://schema.org",
    "@type": "Course",
    name: "SSC CGL 2026 Chapter-Wise Subject Theory & Notes",
    description: "Curated chapter-by-chapter theory, formulas, and revision notes for SSC exams.",
    provider: {
      "@type": "Organization",
      name: "SSCZone",
      sameAs: "https://ssczone.com",
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredSchema) }}
      />
      <Suspense
        fallback={
          <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center px-4 text-center gap-2">
            <h1 className="text-xl sm:text-2xl font-black text-slate-900">
              SSC Chapter-Wise Subject Notes &amp; Theory
            </h1>
            <p className="text-sm font-semibold text-slate-500">Loading Chapter Notes...</p>
          </div>
        }
      >
        <ChapterNotesReaderClient initialNotes={notes} subjects={ALL_SUBJECTS} />
      </Suspense>
    </>
  );
}
