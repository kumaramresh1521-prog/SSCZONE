import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase-server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import {
  removeWebPushSubscription,
  saveWebPushSubscription,
} from "@/lib/web-push-server";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const sub = body?.subscription;
    const endpoint = typeof sub?.endpoint === "string" ? sub.endpoint.trim() : "";
    const p256dh = typeof sub?.keys?.p256dh === "string" ? sub.keys.p256dh.trim() : "";
    const auth = typeof sub?.keys?.auth === "string" ? sub.keys.auth.trim() : "";

    if (!endpoint.startsWith("https://") || endpoint.length > 1024 || !p256dh || !auth) {
      return NextResponse.json({ error: "Invalid push subscription payload" }, { status: 400 });
    }

    // Derive userId & isAdmin strictly server-side from verified session (never trust client body)
    let userId: string | null = null;
    let isAdmin = false;
    try {
      const supabase = await createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user?.id) {
        userId = user.id;
        const { data: prof } = await supabaseAdmin
          .from("profiles")
          .select("is_admin")
          .eq("id", user.id)
          .maybeSingle();
        isAdmin = Boolean(prof?.is_admin);
      }
    } catch {}

    const result = await saveWebPushSubscription({
      endpoint,
      expirationTime: typeof sub?.expirationTime === "number" ? sub.expirationTime : null,
      keys: { p256dh, auth },
      userAgent: req.headers.get("user-agent") || "",
      pagePath: typeof body?.pagePath === "string" ? body.pagePath : "/",
      userId,
      isAdmin,
    });

    return NextResponse.json({ success: true, ...result, linkedUser: Boolean(userId) });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to save subscription" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const endpoint = typeof body?.endpoint === "string" ? body.endpoint.trim() : "";
    if (!endpoint) {
      return NextResponse.json({ error: "Missing endpoint" }, { status: 400 });
    }
    const removed = await removeWebPushSubscription(endpoint);
    return NextResponse.json({ success: true, removed });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to remove subscription" },
      { status: 500 }
    );
  }
}
