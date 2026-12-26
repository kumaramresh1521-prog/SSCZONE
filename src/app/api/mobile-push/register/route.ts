import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

const supabaseAdmin = createSupabaseClient(supabaseUrl, supabaseServiceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const DEVICES_SETTINGS_KEY = "mobile_push_devices";
const MAX_STORED_DEVICES = 2000;

export interface RegisteredPushDevice {
  token: string;
  examSlug: string;
  appVersion: string;
  flavor: string;
  userId: string | null;
  platform: string;
  permissionGranted?: boolean;
  firstSeenAt?: string;
  updatedAt: string;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const token = typeof body?.token === "string" ? body.token.trim() : "";
    if (!token || token.length < 20 || token.length > 512) {
      return NextResponse.json({ error: "Invalid device push token" }, { status: 400 });
    }

    const tokenId = crypto.createHash("sha256").update(token).digest("hex").slice(0, 20);
    const nowIso = new Date().toISOString();

    const { data } = await supabaseAdmin
      .from("site_settings")
      .select("value")
      .eq("key", DEVICES_SETTINGS_KEY)
      .maybeSingle();

    const currentMap: Record<string, RegisteredPushDevice> =
      data?.value && typeof data.value === "object" && !Array.isArray(data.value)
        ? { ...data.value }
        : {};

    const existingEntry = currentMap[tokenId];
    const entry: RegisteredPushDevice = {
      token,
      examSlug: String(body?.examSlug || "ssc-cgl").trim().toLowerCase(),
      appVersion: String(body?.appVersion || "unknown").trim(),
      flavor: String(body?.flavor || "website").trim(),
      userId: typeof body?.userId === "string" && body.userId ? body.userId : null,
      platform: String(body?.platform || "android").trim(),
      permissionGranted:
        typeof body?.permissionGranted === "boolean" ? body.permissionGranted : true,
      firstSeenAt: existingEntry?.firstSeenAt || nowIso,
      updatedAt: nowIso,
    };

    currentMap[tokenId] = entry;

    const entries = Object.entries(currentMap);
    if (entries.length > MAX_STORED_DEVICES) {
      entries.sort(
        (a, b) =>
          new Date(b[1]?.updatedAt || 0).getTime() - new Date(a[1]?.updatedAt || 0).getTime()
      );
      const trimmed: Record<string, RegisteredPushDevice> = {};
      for (const [k, v] of entries.slice(0, MAX_STORED_DEVICES)) {
        trimmed[k] = v;
      }
      await supabaseAdmin.from("site_settings").upsert(
        {
          key: DEVICES_SETTINGS_KEY,
          value: trimmed,
          updated_at: entry.updatedAt,
        },
        { onConflict: "key" }
      );
    } else {
      await supabaseAdmin.from("site_settings").upsert(
        {
          key: DEVICES_SETTINGS_KEY,
          value: currentMap,
          updated_at: entry.updatedAt,
        },
        { onConflict: "key" }
      );
    }

    return NextResponse.json({ success: true, tokenId });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to register device token" },
      { status: 500 }
    );
  }
}
