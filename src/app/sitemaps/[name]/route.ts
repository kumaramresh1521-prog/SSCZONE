import { NextResponse } from "next/server";
import { getPublishedSeoConfigAsync } from "@/lib/seo-store";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { getQuestionCanonicalPath, getPyqQuestionCanonicalPath } from "@/lib/question-seo";
import { getPaperSlug } from "@/lib/paper-slugs";
import { EXAM_RESIZER_PRESETS } from "@/lib/exam-resizer-presets";
import { fetchAllDictionarySlugsFromCF } from "@/lib/english-cf-client";
import { getSubjectNotesAsync, getNoteSlug } from "@/lib/subject-notes-store";

export const revalidate = 86400; // 24h cache to protect Supabase egress

const CHUNK_SIZE = 5000;
const DB_PAGE_SIZE = 1000; // Supabase PostgREST caps single range requests at 1,000 rows

const XML_HEADERS = {
  "Content-Type": "application/xml; charset=utf-8",
  "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
};

interface SitemapEntry {
  url: string;
  lastmod?: string | null;
  changefreq?: "daily" | "weekly" | "monthly" | "yearly";
  priority?: number;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function toIsoDate(value: unknown): string | null {
  if (!value) return null;
  const d = value instanceof Date ? value : new Date(String(value));
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

function buildUrlsetXml(entries: SitemapEntry[]): string {
  const seen = new Set<string>();
  const lines: string[] = [];

  for (const e of entries) {
    if (!e.url || seen.has(e.url)) continue;
    seen.add(e.url);
    lines.push("  <url>");
    lines.push(`    <loc>${escapeXml(e.url)}</loc>`);
    if (e.lastmod) lines.push(`    <lastmod>${escapeXml(e.lastmod)}</lastmod>`);
    if (e.changefreq) lines.push(`    <changefreq>${e.changefreq}</changefreq>`);
    if (typeof e.priority === "number") lines.push(`    <priority>${e.priority.toFixed(2)}</priority>`);
    lines.push("  </url>");
  }

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${lines.join("\n")}\n</urlset>\n`;
}

async function fetchTableRange(
  table: "questions" | "paper_questions",
  selectCols: string,
  pageIndex1Based: number,
  activeOnly: boolean
): Promise<any[]> {
  const startOffset = (pageIndex1Based - 1) * CHUNK_SIZE;
  const endOffsetExclusive = startOffset + CHUNK_SIZE;
  const rows: any[] = [];

  for (let offset = startOffset; offset < endOffsetExclusive; offset += DB_PAGE_SIZE) {
    const batchEnd = Math.min(offset + DB_PAGE_SIZE - 1, endOffsetExclusive - 1);
    let query = supabaseAdmin
      .from(table)
      .select(selectCols)
      .order("id", { ascending: true })
      .range(offset, batchEnd);

    if (activeOnly) {
      query = query.eq("is_active", true);
    }

    const { data, error } = await query;
    if (error) {
      throw new Error(`Sitemap ${table} query error at ${offset}-${batchEnd}: ${error.message}`);
    }
    if (!data || data.length === 0) break;
    rows.push(...data);
    if (data.length < DB_PAGE_SIZE) break;
  }

  return rows;
}

async function buildMainSitemap(baseUrl: string): Promise<SitemapEntry[]> {
  const entries: SitemapEntry[] = [
    { url: `${baseUrl}`, changefreq: "daily", priority: 1.0 },
    { url: `${baseUrl}/exams`, changefreq: "daily", priority: 0.95 },
    { url: `${baseUrl}/papers`, changefreq: "daily", priority: 0.95 },
    { url: `${baseUrl}/mocks`, changefreq: "daily", priority: 0.95 },
    { url: `${baseUrl}/notes`, changefreq: "daily", priority: 0.9 },
    { url: `${baseUrl}/syllabus`, changefreq: "daily", priority: 0.9 },
    { url: `${baseUrl}/practice`, changefreq: "daily", priority: 0.85 },
    { url: `${baseUrl}/toolkit`, changefreq: "daily", priority: 0.85 },
    { url: `${baseUrl}/daily-quiz`, changefreq: "daily", priority: 0.9 },
    { url: `${baseUrl}/speed-test`, changefreq: "daily", priority: 0.85 },
    { url: `${baseUrl}/download-app`, changefreq: "weekly", priority: 0.9 },
    { url: `${baseUrl}/typing`, changefreq: "weekly", priority: 0.85 },
    { url: `${baseUrl}/english`, changefreq: "daily", priority: 0.9 },
    { url: `${baseUrl}/english/dictionary`, changefreq: "daily", priority: 0.9 },
    { url: `${baseUrl}/vocab`, changefreq: "daily", priority: 0.95 },
    { url: `${baseUrl}/vocab/words`, changefreq: "daily", priority: 0.85 },
    { url: `${baseUrl}/vocab/idioms`, changefreq: "daily", priority: 0.85 },
    { url: `${baseUrl}/vocab/one-word-substitution`, changefreq: "daily", priority: 0.9 },
    { url: `${baseUrl}/vocab/synonyms-antonyms`, changefreq: "daily", priority: 0.85 },
    { url: `${baseUrl}/vocab/flashcards`, changefreq: "weekly", priority: 0.8 },
    { url: `${baseUrl}/vocab/quiz`, changefreq: "daily", priority: 0.85 },
    { url: `${baseUrl}/current-affairs`, changefreq: "daily", priority: 0.95 },
    { url: `${baseUrl}/ncert`, changefreq: "weekly", priority: 0.85 },
    { url: `${baseUrl}/books`, changefreq: "daily", priority: 0.8 },
    { url: `${baseUrl}/blog`, changefreq: "daily", priority: 0.8 },
    { url: `${baseUrl}/blog/notes`, changefreq: "weekly", priority: 0.8 },
    { url: `${baseUrl}/pricing`, changefreq: "weekly", priority: 0.75 },
    { url: `${baseUrl}/about`, changefreq: "monthly", priority: 0.6 },
    { url: `${baseUrl}/contact`, changefreq: "monthly", priority: 0.6 },
    { url: `${baseUrl}/faq`, changefreq: "monthly", priority: 0.6 },
    { url: `${baseUrl}/privacy`, changefreq: "yearly", priority: 0.4 },
    { url: `${baseUrl}/terms`, changefreq: "yearly", priority: 0.4 },
    { url: `${baseUrl}/refund`, changefreq: "yearly", priority: 0.4 },
    { url: `${baseUrl}/toolkit/rank-predictor`, changefreq: "monthly", priority: 0.8 },
    { url: `${baseUrl}/toolkit/age-calculator`, changefreq: "monthly", priority: 0.8 },
    { url: `${baseUrl}/toolkit/resizer`, changefreq: "weekly", priority: 0.9 },
    ...EXAM_RESIZER_PRESETS.map((preset) => ({
      url: `${baseUrl}${preset.href}`,
      changefreq: "weekly" as const,
      priority: 0.85,
    })),
  ];

  // Fetch exams, topics, blogs, papers, notes, and Cloudflare D1 dictionary slugs in parallel
  const [examsRes, topicsRes, blogsRes, papersRes, notesRes, cfSlugs] = await Promise.allSettled([
    supabaseAdmin.from("exams").select("slug").eq("is_active", true).order("id", { ascending: true }),
    supabaseAdmin
      .from("topics")
      .select("id, slug, subjects!inner(exams!inner(slug))")
      .eq("is_active", true)
      .eq("subjects.exams.slug", "ssc-cgl")
      .order("id", { ascending: true })
      .limit(1000),
    supabaseAdmin
      .from("blogs")
      .select("slug, updated_at, created_at")
      .eq("is_published", true)
      .not("keywords", "ilike", "%system-report%")
      .not("slug", "ilike", "sys-report%")
      .order("id", { ascending: true })
      .limit(1000),
    supabaseAdmin
      .from("previous_papers")
      .select("id, title, year, created_at")
      .eq("is_active", true)
      .order("id", { ascending: true })
      .limit(1000),
    getSubjectNotesAsync(true),
    fetchAllDictionarySlugsFromCF(),
  ]);

  if (notesRes.status === "fulfilled" && Array.isArray(notesRes.value)) {
    for (const n of notesRes.value) {
      entries.push({
        url: `${baseUrl}/notes/${getNoteSlug(n)}`,
        lastmod: toIsoDate(n.updated_at || n.created_at),
        changefreq: "monthly",
        priority: 0.8,
      });
    }
  }

  if (cfSlugs.status === "fulfilled" && Array.isArray(cfSlugs.value)) {
    for (const item of cfSlugs.value) {
      entries.push({
        url: `${baseUrl}/english/dictionary/${item.slug}`,
        lastmod: toIsoDate(item.updatedAt),
        changefreq: "weekly",
        priority: 0.75,
      });
    }
  }

  if (examsRes.status === "fulfilled" && examsRes.value.data) {
    for (const ex of examsRes.value.data) {
      entries.push({ url: `${baseUrl}/exams/${ex.slug}`, changefreq: "weekly", priority: 0.85 });
    }
  }

  if (topicsRes.status === "fulfilled" && topicsRes.value.data) {
    const cglTopics = topicsRes.value.data as Array<{ id: number; slug: string | null }>;
    // Include only primary SSC CGL chapters that actually have active questions (excludes 152 duplicate CHSL/CPO & empty topics).
    const nonEmptyFlags: boolean[] = new Array(cglTopics.length).fill(false);
    const BATCH = 15;
    for (let i = 0; i < cglTopics.length; i += BATCH) {
      const slice = cglTopics.slice(i, i + BATCH);
      await Promise.all(
        slice.map(async (t, offset) => {
          try {
            const { count } = await supabaseAdmin
              .from("questions")
              .select("id", { count: "exact", head: true })
              .eq("topic_id", t.id)
              .eq("is_active", true);
            nonEmptyFlags[i + offset] = (count || 0) > 0;
          } catch {
            nonEmptyFlags[i + offset] = false;
          }
        })
      );
    }
    for (let i = 0; i < cglTopics.length; i++) {
      if (!nonEmptyFlags[i]) continue;
      const t = cglTopics[i];
      entries.push({ url: `${baseUrl}/practice/${t.slug || t.id}`, changefreq: "daily", priority: 0.8 });
    }
  }

  if (blogsRes.status === "fulfilled" && blogsRes.value.data) {
    for (const b of blogsRes.value.data) {
      entries.push({
        url: `${baseUrl}/blog/${b.slug}`,
        lastmod: toIsoDate(b.updated_at || b.created_at),
        changefreq: "weekly",
        priority: 0.85,
      });
    }
  }

  if (papersRes.status === "fulfilled" && papersRes.value.data) {
    for (const p of papersRes.value.data) {
      entries.push({
        url: `${baseUrl}/take-test/${getPaperSlug(p)}`,
        lastmod: toIsoDate(p.created_at),
        changefreq: "weekly",
        priority: 0.7,
      });
    }
  }

  return entries;
}

export async function GET(
  _req: Request,
  context: { params: Promise<{ name: string }> }
) {
  const { name } = await context.params;
  const seo = await getPublishedSeoConfigAsync();
  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL || seo.canonicalUrl || "https://ssczone.com").replace(/\/$/, "");

  if (seo.indexing?.index === false) {
    return new NextResponse("Not Found", { status: 404 });
  }

  try {
    if (name === "main.xml") {
      const entries = await buildMainSitemap(baseUrl);
      return new NextResponse(buildUrlsetXml(entries), { status: 200, headers: XML_HEADERS });
    }

    const bankMatch = name.match(/^bank-(\d+)\.xml$/);
    if (bankMatch) {
      const pageNum = parseInt(bankMatch[1], 10);
      if (!Number.isFinite(pageNum) || pageNum < 1 || pageNum > 100) {
        return new NextResponse("Not Found", { status: 404 });
      }
      const rows = await fetchTableRange("questions", "id, question_text, created_at", pageNum, true);
      if (rows.length === 0) {
        return new NextResponse("Not Found", { status: 404 });
      }
      const entries: SitemapEntry[] = rows.map((q) => ({
        url: `${baseUrl}${getQuestionCanonicalPath(q.id, q.question_text)}`,
        lastmod: toIsoDate(q.created_at),
        changefreq: "monthly",
        priority: 0.65,
      }));
      return new NextResponse(buildUrlsetXml(entries), { status: 200, headers: XML_HEADERS });
    }

    const pyqMatch = name.match(/^pyq-(\d+)\.xml$/);
    if (pyqMatch) {
      const pageNum = parseInt(pyqMatch[1], 10);
      if (!Number.isFinite(pageNum) || pageNum < 1 || pageNum > 100) {
        return new NextResponse("Not Found", { status: 404 });
      }
      const rows = await fetchTableRange("paper_questions", "id, question_text", pageNum, false);
      if (rows.length === 0) {
        return new NextResponse("Not Found", { status: 404 });
      }
      const entries: SitemapEntry[] = rows.map((pq) => ({
        url: `${baseUrl}${getPyqQuestionCanonicalPath(pq.id, pq.question_text)}`,
        changefreq: "monthly",
        priority: 0.65,
      }));
      return new NextResponse(buildUrlsetXml(entries), { status: 200, headers: XML_HEADERS });
    }

    return new NextResponse("Not Found", { status: 404 });
  } catch (err) {
    console.error(`Sitemap error (${name}):`, err);
    return new NextResponse("Sitemap generation failed", { status: 500 });
  }
}
