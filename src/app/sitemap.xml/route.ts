import { NextResponse } from "next/server";
import { getPublishedSeoConfigAsync } from "@/lib/seo-store";
import { supabaseAdmin } from "@/lib/supabase-admin";

export const revalidate = 86400; // 24h cache to minimize DB egress
const SITEMAP_CHUNK_SIZE = 5000;

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function GET() {
  const seo = await getPublishedSeoConfigAsync();
  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL || seo.canonicalUrl || "https://ssczone.com").replace(/\/$/, "");
  const shouldIndex = seo.indexing?.index ?? true;

  if (!shouldIndex) {
    const emptyXml = `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></sitemapindex>\n`;
    return new NextResponse(emptyXml, {
      status: 200,
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400",
      },
    });
  }

  // Recovery mode: keep sitemap.xml focused on high-value pages (main.xml) by default.
  // Set SITEMAP_INCLUDE_QUESTIONS=true to re-enable bank-1..N and pyq-1..N question sitemaps.
  const includeQuestionSitemaps = process.env.SITEMAP_INCLUDE_QUESTIONS === "true";
  const sitemapUrls: string[] = [`${baseUrl}/sitemaps/main.xml`];

  if (includeQuestionSitemaps) {
    let bankCount = 0;
    let pyqCount = 0;
    try {
      const [bankRes, pyqRes] = await Promise.all([
        supabaseAdmin
          .from("questions")
          .select("id", { count: "exact", head: true })
          .eq("is_active", true),
        supabaseAdmin
          .from("paper_questions")
          .select("id", { count: "exact", head: true }),
      ]);
      bankCount = bankRes.count || 0;
      pyqCount = pyqRes.count || 0;
    } catch (e) {
      console.error("Sitemap index count error:", e);
    }

    const bankPages = Math.max(0, Math.ceil(bankCount / SITEMAP_CHUNK_SIZE));
    const pyqPages = Math.max(0, Math.ceil(pyqCount / SITEMAP_CHUNK_SIZE));

    for (let i = 1; i <= bankPages; i++) {
      sitemapUrls.push(`${baseUrl}/sitemaps/bank-${i}.xml`);
    }
    for (let i = 1; i <= pyqPages; i++) {
      sitemapUrls.push(`${baseUrl}/sitemaps/pyq-${i}.xml`);
    }
  }

  const body = sitemapUrls
    .map((loc) => `  <sitemap>\n    <loc>${escapeXml(loc)}</loc>\n  </sitemap>`)
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</sitemapindex>\n`;

  return new NextResponse(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
    },
  });
}
