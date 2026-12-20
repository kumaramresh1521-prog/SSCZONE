import { sanitizeBlogContent } from "@/lib/blog-sanitizer";

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatInlineMarkdown(text: string): string {
  return text
    .replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img src="$2" alt="$1" class="rounded-xl max-w-full h-auto my-3 border border-slate-200 shadow-xs" loading="lazy" />')
    .replace(/\*\*\*(.+?)\*\*\*/g, "<strong><em>$1</em></strong>")
    .replace(/\*\*(.+?)\*\*/g, '<strong class="font-extrabold text-slate-900">$1</strong>')
    .replace(/\*(.+?)\*/g, '<em class="italic text-slate-700">$1</em>')
    .replace(/`([^`]+)`/g, '<code class="bg-slate-100 text-rose-700 font-mono text-xs px-1.5 py-0.5 rounded border border-slate-200">$1</code>')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" class="text-blue-600 font-bold underline underline-offset-2 hover:text-blue-800" target="_blank" rel="noopener noreferrer">$1</a>');
}

/**
 * Safely renders Markdown or HTML uploaded in /admin/tools.
 * Always sanitizes the output via sanitizeBlogContent.
 */
export function renderToolMarkdown(rawMd: string): string {
  if (!rawMd || !rawMd.trim()) return "";

  const normalized = rawMd.replace(/\r\n/g, "\n").trim();

  // If content is primarily HTML, sanitize and return directly
  const isPureHtml = /^\s*<(!DOCTYPE|html|div|section|table|article|main|style|h[1-4]|p|details)/i.test(normalized);
  if (isPureHtml) {
    return sanitizeBlogContent(normalized);
  }

  // Strip optional YAML frontmatter (--- ... ---) if someone uploads a blog-style .md file
  const withoutFrontmatter = normalized.replace(/^---\n[\s\S]*?\n---\n+/, "");

  // Stash fenced code blocks so their lines aren't transformed by markdown rules
  const codeBlocks: string[] = [];
  let html = withoutFrontmatter.replace(/```([a-z0-9_-]*)\n([\s\S]*?)```/gim, (_m, _lang, code) => {
    const token = `__TOOL_CODE_BLOCK_${codeBlocks.length}__`;
    codeBlocks.push(
      `<pre class="bg-slate-900 text-slate-100 rounded-2xl p-4 overflow-x-auto text-xs font-mono my-4 border border-slate-800 leading-relaxed"><code>${escapeHtml(code.trim())}</code></pre>`
    );
    return token;
  });

  // Markdown tables
  html = html.replace(/((?:^\|.+\|\n?)+)/gm, (tableBlock) => {
    const lines = tableBlock
      .trim()
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 2) return tableBlock;

    const parseRow = (line: string) =>
      line
        .replace(/^\||\|$/g, "")
        .split("|")
        .map((cell) => formatInlineMarkdown(cell.trim()));

    const isSep = /^\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?$/.test(lines[1]);
    const headerRow = parseRow(lines[0]);
    const bodyRows = isSep ? lines.slice(2).map(parseRow) : lines.slice(1).map(parseRow);

    const ths = headerRow
      .map((h) => `<th class="px-4 py-3 bg-slate-100 text-left text-xs font-black text-slate-900 border-b border-slate-200 whitespace-nowrap">${h}</th>`)
      .join("");
    const trs = bodyRows
      .map(
        (row) =>
          `<tr class="border-b border-slate-100 last:border-b-0 hover:bg-slate-50/80 transition-colors">${row
            .map((cell) => `<td class="px-4 py-2.5 text-xs sm:text-sm text-slate-700 leading-relaxed">${cell}</td>`)
            .join("")}</tr>`
      )
      .join("");

    return `<div class="overflow-x-auto my-5 rounded-2xl border border-slate-200 shadow-xs"><table class="min-w-full divide-y divide-slate-200 text-left"><thead><tr>${ths}</tr></thead><tbody class="bg-white">${trs}</tbody></table></div>\n`;
  });

  // Process block-by-block for clean lists, headings, quotes, rules, and paragraphs
  const lines = html.split("\n");
  const out: string[] = [];
  let inUl = false;
  let inOl = false;

  const closeLists = () => {
    if (inUl) {
      out.push("</ul>");
      inUl = false;
    }
    if (inOl) {
      out.push("</ol>");
      inOl = false;
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();

    if (!line) {
      closeLists();
      continue;
    }

    if (/^__TOOL_CODE_BLOCK_\d+__$/.test(line) || /^<(div|table|pre|hr|details|summary|section|article|blockquote|figure|ul|ol|h[1-6]|p)\b/i.test(line) || /^<\/(div|table|pre|details|section|article|blockquote|figure|ul|ol)>/i.test(line)) {
      closeLists();
      out.push(line);
      continue;
    }

    if (/^---+$/.test(line) || /^\*\*\*+$/.test(line)) {
      closeLists();
      out.push('<hr class="border-slate-200 my-6" />');
      continue;
    }

    const h4 = line.match(/^####\s+(.+)$/);
    if (h4) {
      closeLists();
      out.push(`<h4 class="text-sm sm:text-base font-black text-slate-900 mt-5 mb-2">${formatInlineMarkdown(h4[1])}</h4>`);
      continue;
    }

    const h3 = line.match(/^###\s+(.+)$/);
    if (h3) {
      closeLists();
      out.push(`<h3 class="text-base sm:text-lg font-black text-slate-900 mt-6 mb-2.5">${formatInlineMarkdown(h3[1])}</h3>`);
      continue;
    }

    const h2 = line.match(/^##\s+(.+)$/);
    if (h2) {
      closeLists();
      out.push(`<h2 class="text-lg sm:text-xl font-black text-slate-900 mt-8 mb-3 border-b border-slate-200 pb-2">${formatInlineMarkdown(h2[1])}</h2>`);
      continue;
    }

    const h1 = line.match(/^#\s+(.+)$/);
    if (h1) {
      closeLists();
      out.push(`<h2 class="text-xl sm:text-2xl font-black text-slate-900 mt-6 mb-3">${formatInlineMarkdown(h1[1])}</h2>`);
      continue;
    }

    const bq = line.match(/^>\s+(.+)$/);
    if (bq) {
      closeLists();
      out.push(`<blockquote class="border-l-4 border-rose-500 bg-rose-50/70 pl-4 pr-4 py-2.5 italic text-xs sm:text-sm text-slate-700 rounded-r-xl my-4">${formatInlineMarkdown(bq[1])}</blockquote>`);
      continue;
    }

    const ul = line.match(/^[-*•]\s+(.+)$/);
    if (ul) {
      if (inOl) {
        out.push("</ol>");
        inOl = false;
      }
      if (!inUl) {
        out.push('<ul class="space-y-1.5 my-3 pl-1">');
        inUl = true;
      }
      out.push(`<li class="flex items-start gap-2.5 text-xs sm:text-sm text-slate-700 leading-relaxed"><span class="mt-2 h-1.5 w-1.5 rounded-full bg-rose-600 shrink-0"></span><span>${formatInlineMarkdown(ul[1])}</span></li>`);
      continue;
    }

    const ol = line.match(/^(\d+)\.\s+(.+)$/);
    if (ol) {
      if (inUl) {
        out.push("</ul>");
        inUl = false;
      }
      if (!inOl) {
        out.push('<ol class="space-y-1.5 my-3 pl-1">');
        inOl = true;
      }
      out.push(`<li class="flex items-start gap-2.5 text-xs sm:text-sm text-slate-700 leading-relaxed"><span class="font-black text-rose-700 shrink-0 min-w-[1.25rem]">${ol[1]}.</span><span>${formatInlineMarkdown(ol[2])}</span></li>`);
      continue;
    }

    closeLists();
    out.push(`<p class="text-xs sm:text-sm text-slate-700 leading-relaxed my-2.5">${formatInlineMarkdown(line)}</p>`);
  }

  closeLists();

  let finalHtml = out.join("\n");
  codeBlocks.forEach((block, i) => {
    finalHtml = finalHtml.replace(`__TOOL_CODE_BLOCK_${i}__`, block);
  });

  return sanitizeBlogContent(finalHtml);
}
