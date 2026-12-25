import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { getWebPushStats, sendWebPushBroadcast } from "@/lib/web-push-server";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const denied = await requireAdmin(req);
  if (denied) return denied;

  try {
    const stats = await getWebPushStats();
    return NextResponse.json(stats, {
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to fetch web push stats" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const denied = await requireAdmin(req);
  if (denied) return denied;

  try {
    const body = await req.json().catch(() => null);
    const title = String(body?.title || "").trim();
    const message = String(body?.body || "").trim();
    const url = String(body?.url || "/").trim();
    const image = String(body?.image || "").trim();

    if (!title || !message) {
      return NextResponse.json(
        { error: "Title and message are required" },
        { status: 400 }
      );
    }

    const result = await sendWebPushBroadcast({
      title,
      body: message,
      url: url || "/",
      image: image || undefined,
    });

    return NextResponse.json({ success: true, result });
  } catch (err: any) {
    const isConfigMissing = String(err?.message || "").includes("VAPID keys missing");
    return NextResponse.json(
      { error: err?.message || "Failed to send web push notification" },
      { status: isConfigMissing ? 412 : 500 }
    );
  }
}
