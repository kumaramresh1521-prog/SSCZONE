import { NextResponse } from "next/server";
import { getVapidConfig } from "@/lib/web-push-server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  const cfg = getVapidConfig();
  return NextResponse.json(
    {
      enabled: cfg.configured,
      publicKey: cfg.configured ? cfg.publicKey : "",
    },
    {
      headers: {
        "Cache-Control": "public, max-age=300, s-maxage=300",
      },
    }
  );
}
