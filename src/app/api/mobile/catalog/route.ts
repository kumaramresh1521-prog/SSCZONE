import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { getOrSetServerCache } from "@/lib/server-cache";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const CATALOG_TTL_MS = 90_000;
const CONFIG_TTL_MS = 30_000;

const PUBLIC_CACHE_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Cache-Control": "public, s-maxage=120, stale-while-revalidate=1800",
};

function withCacheHeaders(
  baseHeaders: Record<string, string>,
  cacheStatus: "HIT" | "MISS" | "STALE"
): Record<string, string> {
  return { ...baseHeaders, "X-Cache": cacheStatus };
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    },
  });
}

/**
 * Cloudflare-cacheable proxy for mobile app catalog & Question Bank reads.
 * Keeps the mobile app working cleanly even when Indian ISPs throttle direct *.supabase.co calls.
 */
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const type = (searchParams.get("type") || "exams").toLowerCase();

    if (type === "exams") {
      const { value, cacheStatus } = await getOrSetServerCache("mobile:exams", CATALOG_TTL_MS, async () => {
        const [examsRes, paperIdsRes] = await Promise.all([
          supabaseAdmin
            .from("exams")
            .select("id, title, slug, description, is_active, sort_order")
            .eq("is_active", true)
            .order("sort_order", { ascending: true })
            .order("id", { ascending: true }),
          supabaseAdmin
            .from("previous_papers")
            .select("id, exam_id")
            .eq("is_active", true),
        ]);

        if (examsRes.error) {
          throw new Error(examsRes.error.message);
        }

        const counts = new Map<number, number>();
        (paperIdsRes.data || []).forEach((p: any) => {
          counts.set(p.exam_id, (counts.get(p.exam_id) || 0) + 1);
        });

        const exams = (examsRes.data || []).map((e: any) => ({
          id: e.id,
          title: (e.title || "").trim(),
          slug: e.slug,
          description: e.description,
          is_active: true,
          papers_count: counts.get(e.id) || 0,
        }));

        return { exams };
      });

      return NextResponse.json(value, { headers: withCacheHeaders(PUBLIC_CACHE_HEADERS, cacheStatus) });
    }

    if (type === "papers") {
      const examId = Number(searchParams.get("examId") || 1);
      const { value, cacheStatus } = await getOrSetServerCache(
        `mobile:papers:${examId}`,
        CATALOG_TTL_MS,
        async () => {
          const { data, error } = await supabaseAdmin
            .from("previous_papers")
            .select("id, exam_id, title, year, total_questions, duration_minutes, test_type, allow_download, pdf_url, exams(title, slug)")
            .eq("exam_id", examId)
            .eq("is_active", true)
            .order("year", { ascending: false })
            .order("id", { ascending: true });

          if (error) {
            throw new Error(error.message);
          }
          return { papers: data || [] };
        }
      );

      return NextResponse.json(value, { headers: withCacheHeaders(PUBLIC_CACHE_HEADERS, cacheStatus) });
    }

    if (type === "subjects") {
      const examId = Number(searchParams.get("examId") || 1);
      const { value, cacheStatus } = await getOrSetServerCache(
        `mobile:subjects:${examId}`,
        CATALOG_TTL_MS,
        async () => {
          const { data, error } = await supabaseAdmin
            .from("subjects")
            .select("id, exam_id, title, slug")
            .eq("exam_id", examId)
            .eq("is_active", true)
            .order("sort_order", { ascending: true })
            .order("id", { ascending: true });

          let rows = data || [];
          let usingCoreSscFallback = false;

          if (rows.length > 0 && examId !== 1) {
            const { data: examTopics } = await supabaseAdmin
              .from("topics")
              .select("id")
              .in("subject_id", rows.map((r: any) => r.id));
            const tids = (examTopics || []).map((t: any) => t.id);
            const qCheck =
              tids.length > 0
                ? await supabaseAdmin
                    .from("questions")
                    .select("id", { count: "exact", head: true })
                    .in("topic_id", tids)
                    .eq("is_active", true)
                : { count: 0 };
            if (!qCheck.count) usingCoreSscFallback = true;
          }

          if (error || rows.length === 0 || usingCoreSscFallback) {
            const { data: coreData } = await supabaseAdmin
              .from("subjects")
              .select("id, exam_id, title, slug")
              .in("id", [1, 2, 3, 4])
              .eq("is_active", true)
              .order("id", { ascending: true });
            if (coreData && coreData.length > 0) {
              rows = coreData;
              usingCoreSscFallback = examId !== 1;
            }
          }

          return {
            subjects: rows.map((s: any) => ({ ...s, title: (s.title || "").trim() })),
            usingCoreSscFallback,
          };
        }
      );

      return NextResponse.json(value, { headers: withCacheHeaders(PUBLIC_CACHE_HEADERS, cacheStatus) });
    }

    if (type === "topics") {
      const subjectId = Number(searchParams.get("subjectId") || 1);
      const { value, cacheStatus } = await getOrSetServerCache(
        `mobile:topics:${subjectId}`,
        CATALOG_TTL_MS,
        async () => {
          const { data: topicsData, error } = await supabaseAdmin
            .from("topics")
            .select("id, subject_id, title, slug")
            .eq("subject_id", subjectId)
            .eq("is_active", true)
            .order("sort_order", { ascending: true })
            .order("id", { ascending: true });

          if (error) {
            throw new Error(error.message);
          }

          const topicIds = (topicsData || []).map((t: any) => t.id);
          const countMap = new Map<number, number>();

          if (topicIds.length > 0) {
            // Fetch topic_id column only in paginated pages (much fewer HTTP calls than N per-topic HEAD requests)
            for (let from = 0; ; from += 1000) {
              const { data: qRows } = await supabaseAdmin
                .from("questions")
                .select("topic_id")
                .in("topic_id", topicIds)
                .eq("is_active", true)
                .range(from, from + 999);
              if (!qRows || qRows.length === 0) break;
              for (const r of qRows) {
                countMap.set(r.topic_id, (countMap.get(r.topic_id) || 0) + 1);
              }
              if (qRows.length < 1000) break;
            }
          }

          const topics = (topicsData || [])
            .map((t: any) => ({
              id: t.id,
              subject_id: t.subject_id,
              title: (t.title || "").trim(),
              slug: t.slug,
              questions_count: countMap.get(t.id) || 0,
            }))
            .sort((a: any, b: any) => {
              const aHas = a.questions_count > 0 ? 1 : 0;
              const bHas = b.questions_count > 0 ? 1 : 0;
              if (bHas !== aHas) return bHas - aHas;
              return a.id - b.id;
            });

          return { topics };
        }
      );

      return NextResponse.json(value, { headers: withCacheHeaders(PUBLIC_CACHE_HEADERS, cacheStatus) });
    }

    if (type === "core_topics") {
      const { value, cacheStatus } = await getOrSetServerCache(
        "mobile:core_topics",
        CATALOG_TTL_MS,
        async () => {
          const { data, error } = await supabaseAdmin
            .from("topics")
            .select("id, subject_id, title")
            .in("subject_id", [1, 2, 3, 4])
            .eq("is_active", true)
            .order("id", { ascending: true });

          if (error) {
            throw new Error(error.message);
          }

          const bySubject: Record<string, Array<{ id: number; title: string }>> = {
            quant: [],
            english: [],
            reasoning: [],
            ga: [],
          };
          const subjectKeyById: Record<number, string> = {
            1: "quant",
            2: "english",
            3: "reasoning",
            4: "ga",
          };

          const topics = (data || []).map((t: any) => {
            const clean = { id: Number(t.id), subject_id: Number(t.subject_id), title: String(t.title || "").trim() };
            const key = subjectKeyById[clean.subject_id];
            if (key) {
              bySubject[key].push({ id: clean.id, title: clean.title });
            }
            return clean;
          });

          return { bySubject, topics };
        }
      );

      return NextResponse.json(value, { headers: withCacheHeaders(PUBLIC_CACHE_HEADERS, cacheStatus) });
    }

    if (type === "topic_questions") {
      const topicId = Number(searchParams.get("topicId") || 0);
      const offset = Math.max(0, Number(searchParams.get("offset") || 0));
      const limit = Math.min(200, Math.max(1, Number(searchParams.get("limit") || 30)));
      if (!topicId) {
        return NextResponse.json({ questions: [] }, { headers: withCacheHeaders(PUBLIC_CACHE_HEADERS, "HIT") });
      }

      const { value, cacheStatus } = await getOrSetServerCache(
        `mobile:topic_qs:${topicId}:${offset}:${limit}`,
        CATALOG_TTL_MS,
        async () => {
          const { data, error } = await supabaseAdmin
            .from("questions")
            .select("*")
            .eq("topic_id", topicId)
            .eq("is_active", true)
            .order("id", { ascending: true })
            .range(offset, offset + limit - 1);

          if (error) {
            throw new Error(error.message);
          }

          return { questions: data || [] };
        }
      );

      return NextResponse.json(value, { headers: withCacheHeaders(PUBLIC_CACHE_HEADERS, cacheStatus) });
    }

    if (type === "config") {
      const { value, cacheStatus } = await getOrSetServerCache("mobile:config", CONFIG_TTL_MS, async () => {
        const { data, error } = await supabaseAdmin
          .from("site_settings")
          .select("key, value")
          .in("key", ["mobile_app_config", "announcement_config"]);

        if (error) {
          throw new Error(error.message);
        }
        return { settings: data || [] };
      });

      return NextResponse.json(value, {
        headers: withCacheHeaders(
          {
            "Access-Control-Allow-Origin": "*",
            "Cache-Control": "public, s-maxage=60, stale-while-revalidate=600",
          },
          cacheStatus
        ),
      });
    }

    return NextResponse.json({ error: "Unsupported catalog type" }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || "Catalog error" }, { status: 500 });
  }
}
