import { NextRequest, NextResponse } from "next/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { requireAdmin } from "@/lib/api-auth";

export const dynamic = "force-dynamic";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

const supabaseAdmin = createSupabaseClient(supabaseUrl, supabaseServiceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const SUGGESTIONS_KEY = "app_user_suggestions";
const MAX_SUGGESTIONS = 500;

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

export interface AppUserSuggestion {
  id: string;
  email: string;
  category: "feature" | "bug" | "content" | "other";
  description: string;
  appVersion: string;
  examSlug: string;
  platform: string;
  status: "new" | "reviewed" | "resolved";
  createdAt: string;
}

const VALID_CATEGORIES = new Set(["feature", "bug", "content", "other"]);
const VALID_STATUSES = new Set(["new", "reviewed", "resolved"]);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function readSuggestions(): Promise<AppUserSuggestion[]> {
  const { data } = await supabaseAdmin
    .from("site_settings")
    .select("value")
    .eq("key", SUGGESTIONS_KEY)
    .maybeSingle();
  return Array.isArray(data?.value) ? (data.value as AppUserSuggestion[]) : [];
}

async function saveSuggestions(items: AppUserSuggestion[]): Promise<void> {
  await supabaseAdmin.from("site_settings").upsert(
    {
      key: SUGGESTIONS_KEY,
      value: items.slice(0, MAX_SUGGESTIONS),
      updated_at: new Date().toISOString(),
    },
    { onConflict: "key" }
  );
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const email = String(body?.email || "").trim().slice(0, 160);
    const description = String(body?.description || "").trim().slice(0, 2000);
    const rawCat = String(body?.category || "feature").trim().toLowerCase();
    const category = (VALID_CATEGORIES.has(rawCat) ? rawCat : "other") as AppUserSuggestion["category"];
    const appVersion = String(body?.appVersion || "unknown").trim().slice(0, 24);
    const examSlug = String(body?.examSlug || "ssc-cgl").trim().slice(0, 32);
    const platform = String(body?.platform || "android").trim().slice(0, 20);

    if (!EMAIL_RE.test(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400, headers: CORS_HEADERS }
      );
    }

    if (description.length < 8) {
      return NextResponse.json(
        { error: "Please write at least 8 characters describing your suggestion." },
        { status: 400, headers: CORS_HEADERS }
      );
    }

    const entry: AppUserSuggestion = {
      id: `sug_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      email,
      category,
      description,
      appVersion,
      examSlug,
      platform,
      status: "new",
      createdAt: new Date().toISOString(),
    };

    const existing = await readSuggestions();
    await saveSuggestions([entry, ...existing]);

    return NextResponse.json(
      { success: true, id: entry.id },
      { status: 201, headers: CORS_HEADERS }
    );
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to submit suggestion." },
      { status: 500, headers: CORS_HEADERS }
    );
  }
}

export async function GET(req: NextRequest) {
  const denied = await requireAdmin(req);
  if (denied) return denied;

  try {
    const items = await readSuggestions();
    return NextResponse.json(
      {
        total: items.length,
        newCount: items.filter((s) => s.status === "new").length,
        items,
      },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to load suggestions." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const denied = await requireAdmin(req);
  if (denied) return denied;

  try {
    const body = await req.json().catch(() => null);
    const id = String(body?.id || "").trim();
    const status = String(body?.status || "").trim().toLowerCase();
    if (!id || !VALID_STATUSES.has(status)) {
      return NextResponse.json({ error: "Invalid id or status." }, { status: 400 });
    }

    const existing = await readSuggestions();
    let found = false;
    const updated = existing.map((item) => {
      if (item.id === id) {
        found = true;
        return { ...item, status: status as AppUserSuggestion["status"] };
      }
      return item;
    });
    if (!found) {
      return NextResponse.json({ error: "Suggestion not found." }, { status: 404 });
    }
    await saveSuggestions(updated);
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to update suggestion." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const denied = await requireAdmin(req);
  if (denied) return denied;

  try {
    const body = await req.json().catch(() => null);
    const id = String(body?.id || "").trim();
    if (!id) {
      return NextResponse.json({ error: "Missing suggestion id." }, { status: 400 });
    }
    const existing = await readSuggestions();
    const next = existing.filter((item) => item.id !== id);
    await saveSuggestions(next);
    return NextResponse.json({ success: true, removed: existing.length - next.length });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to delete suggestion." },
      { status: 500 }
    );
  }
}
