import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Download,
  ExternalLink,
  FileText,
  Globe,
  Layers,
  Sparkles,
  Star,
} from "lucide-react";
import {
  findNoteBySlug,
  getNoteSlug,
  getSubjectNotesAsync,
  getResolvedNoteCategoriesAsync,
} from "@/lib/subject-notes-store";
import NotePdfPreview from "./NotePdfPreview";
import AdBannerSlot from "@/components/AdBannerSlot";

export const revalidate = 3600; // 1h ISR cache to keep Supabase egress low

const BASE_URL = (process.env.NEXT_PUBLIC_APP_URL || "https://ssczone.com").replace(/\/$/, "");

function formatExamLabel(exam: string, examName?: string): string {
  if (examName && examName.trim()) return examName.trim();
  if (!exam || exam === "all") return "All SSC Exams";
  return exam.toUpperCase().replace(/-/g, " ");
}

function formatSubjectLabel(subject: string, subjectName?: string): string {
  if (subjectName && subjectName.trim()) {
    return subjectName.split("(")[0].trim();
  }
  return subject.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const notes = await getSubjectNotesAsync(true);
  const note = findNoteBySlug(notes, slug);
  if (!note) return {};

  const canonicalSlug = getNoteSlug(note);
  const canonicalUrl = `${BASE_URL}/notes/${canonicalSlug}`;
  const examLabel = formatExamLabel(note.exam, note.exam_name);
  const subjectLabel = formatSubjectLabel(note.subject, note.subject_name);
  const cleanTitle = note.title.replace(/\s*\|\s*PDF\s*$/i, "").trim();
  const shortTitle = cleanTitle.length > 52 ? `${cleanTitle.slice(0, 49).trim()}...` : cleanTitle;
  const metaTitle = `${shortTitle} — Free PDF Notes`;

  const rawDesc =
    note.description && note.description.trim().length > 25
      ? note.description.trim()
      : `Download free ${cleanTitle} (${subjectLabel}) study PDF for ${examLabel}, SSC CGL, CHSL, CPO & MTS. ${note.page_count || 12} pages, ${note.language} edition on SSCZone.`;
  const metaDescription = rawDesc.length > 160 ? `${rawDesc.slice(0, 157).trim()}...` : rawDesc;

  const keywords = [
    `${cleanTitle} PDF`,
    `${cleanTitle} SSC CGL`,
    `${subjectLabel} notes PDF SSC`,
    `${examLabel} study material PDF`,
    `free SSC notes download`,
    note.topic ? `${note.topic} notes PDF` : "",
  ].filter(Boolean);

  return {
    title: metaTitle,
    description: metaDescription,
    keywords,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      type: "article",
      locale: "en_IN",
      url: canonicalUrl,
      title: `${metaTitle} | SSCZone`,
      description: metaDescription,
      siteName: "SSCZone",
      images: [
        {
          url: "/og-banner.png",
          width: 1200,
          height: 630,
          alt: `${cleanTitle} — Free SSC Study PDF`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${metaTitle} | SSCZone`,
      description: metaDescription,
      images: ["/og-banner.png"],
    },
  };
}

export default async function NoteDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const notes = await getSubjectNotesAsync(true);
  const note = findNoteBySlug(notes, slug);

  if (!note) {
    notFound();
  }

  const canonicalSlug = getNoteSlug(note);
  if (decodeURIComponent(slug).trim().toLowerCase() !== canonicalSlug) {
    permanentRedirect(`/notes/${canonicalSlug}`);
  }

  const categories = await getResolvedNoteCategoriesAsync(notes);
  const category = categories.find((c) => c.id.toLowerCase() === (note.subject || "").toLowerCase());
  const examLabel = formatExamLabel(note.exam, note.exam_name);
  const subjectLabel = formatSubjectLabel(note.subject, note.subject_name);
  const canonicalUrl = `${BASE_URL}/notes/${canonicalSlug}`;
  const cleanTitle = note.title.replace(/\s*\|\s*PDF\s*$/i, "").trim();

  // Related PDFs: same subject first, then featured/others (max 6)
  const sameSubject = notes.filter(
    (n) => n.id !== note.id && (n.subject || "").toLowerCase() === (note.subject || "").toLowerCase()
  );
  const otherFeatured = notes.filter(
    (n) => n.id !== note.id && (n.subject || "").toLowerCase() !== (note.subject || "").toLowerCase()
  );
  const relatedNotes = [...sameSubject, ...otherFeatured].slice(0, 6);

  const faqItems = [
    {
      q: `Is the "${cleanTitle}" PDF free to download?`,
      a: `Yes, this ${subjectLabel} study PDF is 100% free to preview online and download on SSCZone with no login or subscription required.`,
    },
    {
      q: `Which exams are covered by these ${subjectLabel} notes?`,
      a: `These notes are curated for ${examLabel} and remain equally helpful for SSC CGL (Tier 1 & Tier 2), SSC CHSL, SSC CPO, SSC MTS, GD Constable, and Stenographer exams.`,
    },
    {
      q: `What language and format is this PDF available in?`,
      a: note.pdf_url_hindi
        ? `This study note is available in both English and Hindi PDF editions (${note.page_count || 12} pages, ${note.file_size || "PDF"}). You can download either or both editions directly.`
        : `This document is a ${note.language} PDF (${note.page_count || 12} pages, ${note.file_size || "PDF"}) optimized for mobile reading and printing.`,
    },
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: BASE_URL },
          { "@type": "ListItem", position: 2, name: "Notes PDFs", item: `${BASE_URL}/notes` },
          {
            "@type": "ListItem",
            position: 3,
            name: subjectLabel,
            item: `${BASE_URL}/notes?subject=${encodeURIComponent(note.subject)}`,
          },
          { "@type": "ListItem", position: 4, name: cleanTitle, item: canonicalUrl },
        ],
      },
      {
        "@type": "DigitalDocument",
        name: cleanTitle,
        ...(note.hindi_title ? { alternateName: note.hindi_title } : {}),
        description:
          note.description ||
          `${subjectLabel} revision PDF for ${examLabel} and SSC exams on SSCZone.`,
        url: canonicalUrl,
        contentUrl: note.pdf_url,
        fileFormat: "application/pdf",
        inLanguage: note.language === "Hindi" ? "hi" : note.language === "Bilingual" ? ["en", "hi"] : "en",
        numberOfPages: note.page_count || undefined,
        isAccessibleForFree: true,
        educationalLevel: "Competitive Exams (SSC CGL, CHSL, CPO, MTS)",
        dateModified: note.updated_at || note.created_at,
        provider: {
          "@type": "EducationalOrganization",
          name: "SSCZone",
          url: BASE_URL,
        },
      },
      {
        "@type": "FAQPage",
        mainEntity: faqItems.map((item) => ({
          "@type": "Question",
          name: item.q,
          acceptedAnswer: {
            "@type": "Answer",
            text: item.a,
          },
        })),
      },
    ],
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans antialiased pb-24 sm:pb-16">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Breadcrumb & Hero Header */}
      <section className="bg-white border-b border-slate-200/80 py-8 sm:py-10 px-4">
        <div className="mx-auto max-w-5xl space-y-5">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 font-medium"
          >
            <Link href="/" className="hover:text-slate-900 transition-colors">
              Home
            </Link>
            <ChevronRight className="h-3 w-3 text-slate-400 shrink-0" />
            <Link href="/notes" className="hover:text-slate-900 transition-colors">
              Notes PDFs
            </Link>
            <ChevronRight className="h-3 w-3 text-slate-400 shrink-0" />
            <Link
              href={`/notes?subject=${encodeURIComponent(note.subject)}`}
              className="hover:text-slate-900 transition-colors"
            >
              {subjectLabel}
            </Link>
            <ChevronRight className="h-3 w-3 text-slate-400 shrink-0" />
            <span className="text-slate-800 font-semibold truncate max-w-[260px] sm:max-w-md">
              {cleanTitle}
            </span>
          </nav>

          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-md bg-blue-50 border border-blue-200/80 px-2.5 py-0.5 text-[11px] font-bold text-blue-700">
                {category?.icon ? <span>{category.icon}</span> : null}
                <span>{subjectLabel}</span>
              </span>
              <span className="rounded-md bg-slate-100 border border-slate-200 px-2.5 py-0.5 text-[11px] font-bold text-slate-700">
                {examLabel}
              </span>
              <span className="rounded-md bg-emerald-50 border border-emerald-200/80 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                FREE PDF
              </span>
              {note.is_featured && (
                <span className="inline-flex items-center gap-1 rounded-md bg-amber-400/20 border border-amber-400/40 px-2 py-0.5 text-[11px] font-black text-amber-900">
                  <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                  <span>MUST REVISE</span>
                </span>
              )}
            </div>

            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-900 leading-tight">
              {cleanTitle}
            </h1>

            {note.hindi_title && (
              <p className="text-sm sm:text-base font-medium text-slate-600">
                {note.hindi_title}
              </p>
            )}

            {note.description && (
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-3xl">
                {note.description}
              </p>
            )}
          </div>

          {/* Metadata Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 px-4 py-3">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                <FileText className="h-3.5 w-3.5 text-blue-600" />
                <span>Pages</span>
              </div>
              <p className="text-sm font-extrabold text-slate-900 mt-0.5">
                {note.page_count || 12} Pages
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 px-4 py-3">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                <Layers className="h-3.5 w-3.5 text-indigo-600" />
                <span>File Size</span>
              </div>
              <p className="text-sm font-extrabold text-slate-900 mt-0.5">
                {note.file_size || "PDF"}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 px-4 py-3">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                <Globe className="h-3.5 w-3.5 text-teal-600" />
                <span>Language</span>
              </div>
              <p className="text-sm font-extrabold text-slate-900 mt-0.5">
                {note.language}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 px-4 py-3">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                <span>Access</span>
              </div>
              <p className="text-sm font-extrabold text-emerald-700 mt-0.5">
                100% Free
              </p>
            </div>
          </div>

          {/* Primary Download & Read CTAs */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            {note.pdf_url_hindi ? (
              <>
                <a
                  href={note.pdf_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  download
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 text-sm font-bold shadow-sm transition-colors"
                >
                  <Download className="h-4 w-4" />
                  <span>Download English PDF</span>
                </a>
                <a
                  href={note.pdf_url_hindi}
                  target="_blank"
                  rel="noopener noreferrer"
                  download
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-teal-600 hover:bg-teal-700 text-white px-6 py-3 text-sm font-bold shadow-sm transition-colors"
                >
                  <Download className="h-4 w-4" />
                  <span>Download हिन्दी PDF</span>
                </a>
              </>
            ) : (
              <a
                href={note.pdf_url}
                target="_blank"
                rel="noopener noreferrer"
                download
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 text-sm font-bold shadow-sm transition-colors"
              >
                <Download className="h-4 w-4" />
                <span>Download Free PDF</span>
              </a>
            )}

            <a
              href={note.pdf_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 px-5 py-3 text-sm font-bold transition-colors"
            >
              <ExternalLink className="h-4 w-4" />
              <span>Open in New Tab</span>
            </a>

            {note.reader_url && (
              <Link
                href={note.reader_url}
                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 px-5 py-3 text-sm font-bold transition-colors"
              >
                <BookOpen className="h-4 w-4" />
                <span>Read Online →</span>
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Main Content */}
      <main className="mx-auto max-w-5xl px-4 py-8 space-y-8">
        {/* Inline Lazy PDF Preview */}
        <NotePdfPreview
          title={cleanTitle}
          pdfUrl={note.pdf_url}
          pdfUrlHindi={note.pdf_url_hindi}
        />

        {/* Study & Revision Cross-Links */}
        <section className="rounded-3xl border border-blue-200/80 bg-gradient-to-br from-blue-50 via-white to-indigo-50/70 p-6 space-y-4">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-blue-700">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Continue Preparing for {examLabel}</span>
          </div>
          <p className="text-sm text-slate-700 leading-relaxed max-w-3xl">
            After revising <strong>{cleanTitle}</strong>, strengthen retention by practicing chapter-wise MCQs and attempting real previous year shift papers in CBT mode.
          </p>
          <div className="flex flex-wrap gap-2.5">
            <Link
              href="/practice"
              className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 text-xs font-bold transition-colors"
            >
              Practice Topic MCQs →
            </Link>
            <Link
              href="/papers"
              className="rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 px-4 py-2 text-xs font-bold transition-colors"
            >
              SSC PYQ Shift Papers
            </Link>
            <Link
              href="/blog/notes"
              className="rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 px-4 py-2 text-xs font-bold transition-colors"
            >
              Interactive Chapter Reader
            </Link>
            <Link
              href={`/notes?subject=${encodeURIComponent(note.subject)}`}
              className="rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 px-4 py-2 text-xs font-bold transition-colors"
            >
              More {subjectLabel} PDFs
            </Link>
          </div>
        </section>

        {/* In-Article AdSense Slot (0px collapsed until approved/filled) */}
        <AdBannerSlot slotKey="notes_detail_mid" />

        {/* Visible FAQ Section (matches FAQPage JSON-LD) */}
        <section className="rounded-3xl border border-slate-200/90 bg-white p-6 space-y-4 shadow-xs">
          <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
            Frequently Asked Questions
          </h2>
          <div className="divide-y divide-slate-100">
            {faqItems.map((item, idx) => (
              <div key={idx} className="py-3.5 first:pt-1 last:pb-1 space-y-1">
                <h3 className="text-sm font-bold text-slate-900">{item.q}</h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{item.a}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Related PDFs */}
        {relatedNotes.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
                Related Study PDFs
              </h2>
              <Link
                href="/notes"
                className="text-xs font-bold text-blue-700 hover:underline inline-flex items-center gap-1"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>All {notes.length} PDFs</span>
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {relatedNotes.map((rel) => {
                const relSlug = getNoteSlug(rel);
                const relSubject = formatSubjectLabel(rel.subject, rel.subject_name);
                return (
                  <Link
                    key={rel.id}
                    href={`/notes/${relSlug}`}
                    className="group rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs hover:shadow-md hover:border-blue-300 transition-all flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1.5">
                      <span className="inline-block text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200">
                        {relSubject}
                      </span>
                      <h3 className="text-sm font-bold text-slate-900 group-hover:text-blue-700 line-clamp-2 leading-snug">
                        {rel.title.replace(/\s*\|\s*PDF\s*$/i, "").trim()}
                      </h3>
                    </div>
                    <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 pt-2 border-t border-slate-100">
                      <span>{rel.page_count || 12} Pages • {rel.language}</span>
                      <span className="text-blue-700 font-bold group-hover:translate-x-0.5 transition-transform">
                        Open →
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {/* Multiplex AdSense Slot (0px collapsed until approved/filled) */}
        <AdBannerSlot slotKey="notes_detail_bottom" />
      </main>
    </div>
  );
}
