import IndiaPostGdsResizer from "@/components/IndiaPostGdsResizer";
import { getCandidateToolsAsync, getResizerGuideMdAsync, CandidateTool } from "@/lib/candidate-tools-store";
import { renderToolMarkdown } from "@/lib/tool-markdown";

export const dynamic = "force-dynamic";
export const revalidate = 0;

function findGdsTool(tools: CandidateTool[]): CandidateTool | undefined {
  return tools.find((t) => {
    const id = (t.id || "").toLowerCase();
    const href = (t.href || "").toLowerCase().replace(/\/+$/, "");
    return (
      id === "india-post-gds" ||
      href === "/toolkit/india-post-gds" ||
      href.endsWith("/india-post-gds") ||
      id.includes("india-post-gds")
    );
  });
}

export default async function IndiaPostGdsResizerPage() {
  const [tools, storedGuideMd] = await Promise.all([
    getCandidateToolsAsync(),
    getResizerGuideMdAsync("india-post-gds"),
  ]);
  const gdsTool = findGdsTool(tools);
  const rawMd = gdsTool?.content_md?.trim() ? gdsTool.content_md : storedGuideMd;
  const guideHtml = rawMd ? renderToolMarkdown(rawMd) : null;

  return (
    <IndiaPostGdsResizer
      guideHtml={guideHtml && guideHtml.trim().length > 0 ? guideHtml : null}
      guideBadge={gdsTool?.title ? `${gdsTool.title} Guide` : "India Post GDS Official Guide"}
    />
  );
}
