import { NextRequest, NextResponse } from "next/server";
import { getCandidateToolsAsync, saveCandidateToolsAsync, CandidateTool } from "@/lib/candidate-tools-store";
import { requireAdmin } from "@/lib/api-auth";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const showAll = searchParams.get("all") === "true";
    const mobileOnly = searchParams.get("mobile") === "1";
    const tools = await getCandidateToolsAsync();
    const result = showAll
      ? tools
      : tools.filter((t) => {
          if (t.isActive === false) return false;
          if (mobileOnly && t.showInMobile === false) return false;
          return true;
        });

    return NextResponse.json(
      { success: true, count: result.length, tools: result },
      {
        headers: {
          ...CORS_HEADERS,
          "Cache-Control": "no-store, max-age=0",
        },
      }
    );
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || "Failed to fetch candidate tools" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const authError = await requireAdmin(req);
  if (authError) return authError;

  try {
    const body = await req.json();
    const { tools } = body;

    if (!Array.isArray(tools)) {
      return NextResponse.json({ error: "Invalid tools payload. Expected an array." }, { status: 400 });
    }

    const saved = await saveCandidateToolsAsync(tools);

    return NextResponse.json({
      success: true,
      message: "Candidate tools saved successfully in Supabase site_settings.",
      count: tools.length,
      dbSaved: saved,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || "Failed to save candidate tools" }, { status: 500 });
  }
}
