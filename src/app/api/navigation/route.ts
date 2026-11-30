import { NextResponse } from "next/server";
import { getNavigationConfigAsync } from "@/lib/navigation-server";
import { getCandidateToolsAsync } from "@/lib/candidate-tools-store";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  const [config, candidateTools] = await Promise.all([
    getNavigationConfigAsync(),
    getCandidateToolsAsync(),
  ]);

  const syncedItems = (config.items || []).map((menu) => {
    if (menu.id !== "toolkit") return menu;

    const existingSubs = Array.isArray(menu.sub_items) ? [...menu.sub_items] : [];
    const byHref = new Map(
      candidateTools.map((t) => [(t.href || "").trim().replace(/\/+$/, ""), t])
    );

    // Sync active/hidden state for existing sub_items that match a candidate tool
    const updatedSubs = existingSubs.map((sub) => {
      const key = (sub.href || "").trim().replace(/\/+$/, "");
      const matched = byHref.get(key);
      if (matched && sub.id !== "sub-tool-syllabus") {
        return {
          ...sub,
          is_active: matched.isActive !== false,
        };
      }
      return sub;
    });

    // Automatically append any newly published active CandidateTool not yet in sub_items
    const existingHrefSet = new Set(
      updatedSubs.map((s) => (s.href || "").trim().replace(/\/+$/, ""))
    );
    let nextSort =
      updatedSubs.reduce((mx, s) => Math.max(mx, s.sort_order || 0), 0) + 1;

    for (const tool of candidateTools) {
      const normHref = (tool.href || "").trim().replace(/\/+$/, "");
      if (!normHref || tool.isActive === false || existingHrefSet.has(normHref)) continue;
      updatedSubs.push({
        id: `tool-${tool.id}`,
        name: tool.title,
        href: tool.href,
        icon: tool.iconName || "Wrench",
        badge: tool.badge,
        is_active: true,
        is_custom: true,
        sort_order: nextSort++,
      });
      existingHrefSet.add(normHref);
    }

    return {
      ...menu,
      sub_items: updatedSubs,
    };
  });

  // Return with zero-cache headers for instant real-time synchronization
  return NextResponse.json(
    { ...config, items: syncedItems },
    {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
      },
    }
  );
}
