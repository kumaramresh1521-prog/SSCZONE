"use client";

import React, { useState, useEffect, useMemo } from "react";
import { Languages, CheckCircle2, XCircle, Sparkles, BookOpen } from "lucide-react";
import AdBannerSlot from "@/components/AdBannerSlot";

interface Props {
  content: string;
}

export default function BlogContentInteractive({ content }: Props) {
  const [langMode, setLangMode] = useState<"english" | "hindi">("english");

  // Check if content has language sections
  const hasMultipleLangs = content.includes("lang-en") && content.includes("lang-hi");

  // Split content safely at a top-level </p> or <hr> boundary for mid-article ad placement.
  // Never split inside bilingual .lang-en/.lang-hi wrappers, <div> cards, <table>, <svg>, or <figure>.
  const { part1, part2 } = useMemo(() => {
    if (hasMultipleLangs || /<div\b[^>]*class=["'][^"']*(?:lang-en|lang-hi)/i.test(content)) {
      return { part1: content, part2: null };
    }

    const tokenRe = /<\/?(div|table|svg|figure|section|ul|ol|p)\b[^>]*>|<hr\s*\/?>/gi;
    const depth: Record<string, number> = {
      div: 0,
      table: 0,
      svg: 0,
      figure: 0,
      section: 0,
      ul: 0,
      ol: 0,
      p: 0,
    };
    const safeBreaks: number[] = [];
    let match: RegExpExecArray | null;

    while ((match = tokenRe.exec(content)) !== null) {
      const full = match[0];
      const isHr = /^<hr/i.test(full);
      const isClosing = full.startsWith("</");
      const isSelfClosing = full.endsWith("/>");
      const tag = (match[1] || "").toLowerCase();

      if (!isHr && !isSelfClosing && tag in depth) {
        depth[tag] = Math.max(0, depth[tag] + (isClosing ? -1 : 1));
      }

      const allClosed =
        depth.div === 0 &&
        depth.table === 0 &&
        depth.svg === 0 &&
        depth.figure === 0 &&
        depth.section === 0 &&
        depth.ul === 0 &&
        depth.ol === 0 &&
        depth.p === 0;

      if (allClosed && (isHr || (isClosing && tag === "p"))) {
        safeBreaks.push(match.index + full.length);
      }
    }

    if (safeBreaks.length >= 3) {
      const splitIdx = safeBreaks[Math.min(3, Math.floor(safeBreaks.length / 2))];
      return {
        part1: content.slice(0, splitIdx),
        part2: content.slice(splitIdx),
      };
    }

    return { part1: content, part2: null };
  }, [content, hasMultipleLangs]);

  useEffect(() => {
    // Interactive MCQ / Quiz option selection handler
    function handleOptionClick(e: MouseEvent) {
      const target = (e.target as HTMLElement).closest(".quiz-option, .option-btn") as HTMLElement;
      if (!target) return;
      const card = target.closest(".quiz-card, .mcq-card, .mcq-question-card, .practice-mcq") as HTMLElement;
      if (!card) return;

      const allOptions = card.querySelectorAll(".quiz-option, .option-btn");
      allOptions.forEach((opt) => {
        opt.classList.remove("selected-correct", "selected-wrong");
      });

      const isCorrect = target.getAttribute("data-is-correct") === "true";
      const correctOption = card.querySelector('.quiz-option[data-is-correct="true"], .option-btn[data-is-correct="true"]') as HTMLElement;

      if (isCorrect) {
        target.classList.add("selected-correct");
      } else {
        target.classList.add("selected-wrong");
        if (correctOption) {
          correctOption.classList.add("selected-correct");
        }
      }

      // Find or dynamically inject interactive explanation/feedback badge
      let feedback = card.querySelector(".quiz-dynamic-feedback") as HTMLElement;
      if (!feedback) {
        feedback = document.createElement("div");
        feedback.className = "quiz-dynamic-feedback";
        card.appendChild(feedback);
      }

      const correctKeyEl = correctOption?.querySelector(".quiz-option-key");
      const correctKeyText = correctKeyEl ? correctKeyEl.textContent?.trim() : "Correct Option";

      if (isCorrect) {
        feedback.innerHTML = `
          <div class="feedback-box correct-box">
            <span class="feedback-icon">✓</span>
            <div>
              <strong>Correct Answer (Option ${correctKeyText})</strong>
            </div>
          </div>
        `;
      } else {
        feedback.innerHTML = `
          <div class="feedback-box wrong-box">
            <span class="feedback-icon">✕</span>
            <div>
              <strong>Incorrect — Correct Answer: Option ${correctKeyText}</strong>
            </div>
          </div>
        `;
      }
      feedback.style.display = "block";

      const explanation = card.querySelector(".mcq-explanation, .explanation-card, .quiz-explanation") as HTMLElement;
      if (explanation) {
        explanation.style.display = "block";
      }
    }

    document.addEventListener("click", handleOptionClick);
    return () => document.removeEventListener("click", handleOptionClick);
  }, []);

  return (
    <div className="space-y-6">
      {/* Clean Language Selector (English Default / Hindi) */}
      {hasMultipleLangs && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-100 text-slate-900 p-3 sm:p-4 rounded-2xl shadow-xs border border-slate-200">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-100 text-blue-700 border border-blue-200">
              <Languages className="h-4 w-4" />
            </span>
            <div>
              <p className="text-xs font-bold text-slate-900">Choose Language / भाषा चुनें</p>
              <p className="text-[11px] text-slate-500">Read in English or हिन्दी</p>
            </div>
          </div>

          <div className="inline-flex rounded-xl bg-white p-1 border border-slate-200 shadow-2xs">
            <button
              type="button"
              onClick={() => setLangMode("english")}
              className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                langMode === "english"
                  ? "bg-blue-600 text-white shadow-xs"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => setLangMode("hindi")}
              className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                langMode === "hindi"
                  ? "bg-blue-600 text-white shadow-xs"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
              }`}
            >
              हिन्दी
            </button>
          </div>
        </div>
      )}

      {/* Main Sanitized Article Body with Pristine Textbook Styling */}
      <div className={`blog-rendered-content lang-mode-${langMode} w-full max-w-full min-w-0 overflow-x-clip bg-white p-4 sm:p-8 lg:p-10 rounded-2xl sm:rounded-3xl shadow-sm border border-gray-200 text-slate-800 space-y-5`}>
        <div className="min-w-0 max-w-full" dangerouslySetInnerHTML={{ __html: part1 }} />
        {part2 && <AdBannerSlot slotKey="blog_mid" className="my-6" />}
        {part2 && <div className="min-w-0 max-w-full" dangerouslySetInnerHTML={{ __html: part2 }} />}
      </div>

      {/* Injected CSS for Interactive MCQs & Responsive Diagrams */}
      <style jsx global>{`
        /* Base Responsive Typography & Wrapping Safety for All Blog Posts */
        .blog-rendered-content {
          overflow-wrap: break-word;
          word-break: normal;
          white-space: normal;
          font-size: 0.95rem;
          line-height: 1.75;
        }
        @media (min-width: 640px) {
          .blog-rendered-content {
            font-size: 1rem;
          }
        }
        .blog-rendered-content h2 {
          font-size: 1.2rem;
          line-height: 1.35;
          font-weight: 800;
          color: #0f172a;
          margin-top: 1.75rem;
          margin-bottom: 0.75rem;
          padding-left: 0.75rem;
          border-left: 4px solid #2563eb;
        }
        @media (min-width: 640px) {
          .blog-rendered-content h2 {
            font-size: 1.45rem;
          }
        }
        .blog-rendered-content h3 {
          font-size: 1.05rem;
          line-height: 1.4;
          font-weight: 800;
          color: #1e293b;
          margin-top: 1.35rem;
          margin-bottom: 0.5rem;
        }
        @media (min-width: 640px) {
          .blog-rendered-content h3 {
            font-size: 1.2rem;
          }
        }
        .blog-rendered-content h4 {
          font-size: 0.975rem;
          font-weight: 700;
          color: #1e293b;
          margin-top: 1rem;
          margin-bottom: 0.4rem;
        }
        .blog-rendered-content p {
          margin-top: 0;
          margin-bottom: 0.95rem;
          line-height: 1.75;
          color: #334155;
        }
        .blog-rendered-content ul {
          list-style-type: disc;
          padding-left: 1.35rem;
          margin: 0.75rem 0 1rem;
        }
        .blog-rendered-content ol {
          list-style-type: decimal;
          padding-left: 1.35rem;
          margin: 0.75rem 0 1rem;
        }
        .blog-rendered-content li {
          margin-bottom: 0.45rem;
          line-height: 1.65;
          color: #334155;
        }
        .blog-rendered-content img {
          max-width: 100%;
          height: auto;
          border-radius: 12px;
        }
        .blog-rendered-content pre {
          max-width: 100%;
          overflow-x: auto;
          padding: 0.9rem 1rem;
          border-radius: 12px;
          background: #0f172a;
          color: #e2e8f0;
          font-size: 0.85rem;
        }
        .blog-rendered-content a {
          color: #2563eb;
          font-weight: 600;
          text-decoration: underline;
          overflow-wrap: anywhere;
        }
        .blog-table-scroll {
          width: 100%;
          max-width: 100%;
          overflow-x: auto;
          -webkit-overflow-scrolling: touch;
          margin: 1.25rem 0;
          border-radius: 12px;
          border: 1px solid #cbd5e1;
          background: #ffffff;
        }
        .blog-rendered-content .blog-table-scroll > table,
        .blog-rendered-content > div > table {
          width: 100%;
          min-width: 520px;
          border-collapse: collapse;
          margin: 0;
          font-size: 0.83rem;
          line-height: 1.5;
        }
        @media (min-width: 640px) {
          .blog-rendered-content .blog-table-scroll > table,
          .blog-rendered-content > div > table {
            font-size: 0.9rem;
          }
        }
        .blog-rendered-content .blog-table-scroll th,
        .blog-rendered-content .blog-table-scroll td,
        .blog-rendered-content > div > table th,
        .blog-rendered-content > div > table td {
          padding: 10px 12px;
          border: 1px solid #e2e8f0 !important;
          text-align: left;
          vertical-align: top;
        }
        .blog-rendered-content .blog-table-scroll th,
        .blog-rendered-content > div > table th {
          background: #f1f5f9;
          color: #0f172a;
          font-weight: 800;
          white-space: nowrap;
        }
        .blog-rendered-content .blog-table-scroll tr:nth-child(even) td {
          background: #f8fafc;
        }

        /* Language Toggle Visibility Rules */
        .lang-mode-english .lang-hi {
          display: none !important;
        }
        .lang-mode-english .lang-en {
          display: block !important;
        }
        .lang-mode-hindi .lang-en {
          display: none !important;
        }
        .lang-mode-hindi .lang-hi {
          display: block !important;
        }

        /* Pristine Textbook Educational Diagrams */
        .blog-rendered-content figure {
          margin: 1.75rem auto !important;
          padding: 0 !important;
          background: transparent !important;
          border: none !important;
          display: block;
          overflow-x: auto;
          box-sizing: border-box;
          max-width: 100%;
        }
        .blog-rendered-content figcaption {
          text-align: center;
          font-size: 0.875rem;
          color: #64748b;
          font-weight: 600;
          margin-top: 0.75rem;
        }
        .blog-rendered-content .ig,
        .blog-rendered-content .dg {
          width: 100%;
          max-width: 680px;
          height: auto;
          display: block;
          margin: 0 auto;
          color: #1e293b;
          overflow: visible;
        }
        .blog-rendered-content .ig text,
        .blog-rendered-content .dg text {
          fill: #1f2937;
          font-size: 12px;
          font-family: inherit;
        }
        .blog-rendered-content .ig .w,
        .blog-rendered-content .dg .w {
          fill: #ffffff !important;
          font-weight: 700;
        }
        .blog-rendered-content .ig .b,
        .blog-rendered-content .dg .b {
          font-weight: 700;
        }
        .blog-rendered-content .ig .ti,
        .blog-rendered-content .dg .ti {
          fill: #ffffff !important;
          font-weight: 700;
          font-size: 16px;
        }
        .blog-rendered-content .ig .sm,
        .blog-rendered-content .dg .sm {
          font-size: 11px;
        }
        .blog-rendered-content .ig .l,
        .blog-rendered-content .dg .l {
          fill: none;
          stroke: currentColor;
          stroke-width: 1.5;
        }
        .blog-rendered-content .ig .a,
        .blog-rendered-content .dg .a {
          stroke: #0f766e;
          fill: none;
          stroke-width: 3;
        }
        .blog-rendered-content .ig .s,
        .blog-rendered-content .dg .s {
          fill: #f0fdfa;
          stroke: #0f766e;
          stroke-width: 2;
        }

        /* Inline language spans (Block-separated to prevent inline collision) */
        .lang-mode-english span.lang-hi,
        .lang-mode-english .lang-hi,
        .lang-mode-english .lang-card-hi {
          display: none !important;
        }
        .lang-mode-hindi span.lang-en,
        .lang-mode-hindi .lang-en,
        .lang-mode-hindi .lang-card-en {
          display: none !important;
        }

        /* Bilingual Headings: English primary on top, Hindi subtitle underneath */
        .lang-mode-bilingual h1 span.lang-en,
        .lang-mode-bilingual h2 span.lang-en,
        .lang-mode-bilingual h3 span.lang-en,
        .lang-mode-bilingual h4 span.lang-en {
          display: block !important;
        }
        .lang-mode-bilingual h1 span.lang-hi,
        .lang-mode-bilingual h2 span.lang-hi,
        .lang-mode-bilingual h3 span.lang-hi,
        .lang-mode-bilingual h4 span.lang-hi {
          display: block !important;
          font-size: 0.85em;
          color: #64748b;
          font-weight: 600;
          margin-top: 0.35rem;
          line-height: 1.4;
        }

        /* Bilingual Paragraphs & List Items: English first, Hindi cleanly indented underneath */
        .lang-mode-bilingual p span.lang-en {
          display: block !important;
          margin-bottom: 0.35rem;
        }
        .lang-mode-bilingual p span.lang-hi {
          display: block !important;
          padding: 0.5rem 0.85rem;
          background: #f8fafc;
          border-left: 3px solid #10b981;
          border-radius: 0 0.5rem 0.5rem 0;
          color: #1e293b;
          font-size: 0.925em;
          line-height: 1.6;
          margin-bottom: 0.75rem;
        }
        .lang-mode-bilingual li span.lang-en {
          display: block !important;
        }
        .lang-mode-bilingual li span.lang-hi {
          display: block !important;
          color: #64748b;
          font-size: 0.9em;
          margin-top: 0.2rem;
          margin-bottom: 0.4rem;
        }

        /* Language Card Borders */
        .lang-card-en {
          border-left: 4px solid #3b82f6;
          background: #f8fafc;
          padding: 14px 18px;
          border-radius: 0 14px 14px 0;
          margin: 12px 0;
        }
        .lang-card-hi {
          border-left: 4px solid #10b981;
          background: #f0fdf4;
          padding: 14px 18px;
          border-radius: 0 14px 14px 0;
          margin: 12px 0;
        }

        /* Clean Textbook Quiz / MCQ Card Styling */
        .quiz-card, .mcq-card, .mcq-question-card {
          background: #ffffff;
          border: 1.5px solid #e2e8f0;
          border-radius: 14px;
          padding: 16px 20px;
          margin: 18px 0;
          box-shadow: 0 1px 4px rgba(0,0,0,0.03);
        }
        .quiz-badge, .mcq-badge {
          display: inline-block;
          font-size: 11px;
          font-weight: 800;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          background: #eff6ff;
          color: #1d4ed8;
          border: 1px solid #bfdbfe;
          padding: 3px 10px;
          border-radius: 9999px;
          margin-bottom: 10px;
        }
        .quiz-question, .mcq-stem {
          font-size: 15px;
          font-weight: 700;
          color: #0f172a;
          margin-bottom: 12px;
          line-height: 1.55;
        }
        .quiz-options, .mcq-options {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .quiz-option, .option-btn {
          display: flex;
          align-items: center;
          gap: 10px;
          width: 100%;
          text-align: left;
          background: #f8fafc;
          border: 1.5px solid #e2e8f0;
          border-radius: 10px;
          padding: 10px 14px;
          font-size: 14px;
          font-weight: 600;
          color: #1e293b;
          cursor: pointer;
          transition: all 0.15s ease;
          user-select: none;
        }
        .quiz-option:hover, .option-btn:hover {
          background: #eff6ff;
          border-color: #3b82f6;
          color: #1d4ed8;
          transform: translateX(2px);
        }
        .quiz-option-key {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          height: 24px;
          width: 24px;
          border-radius: 6px;
          background: #e2e8f0;
          font-weight: 800;
          font-size: 12px;
          color: #334155;
          shrink: 0;
        }
        .quiz-option.selected-correct, .option-btn.selected-correct {
          background: #ecfdf5 !important;
          border-color: #10b981 !important;
          color: #065f46 !important;
          font-weight: 700 !important;
          box-shadow: 0 0 0 2px rgba(16, 185, 129, 0.25);
        }
        .quiz-option.selected-correct .quiz-option-key,
        .option-btn.selected-correct .quiz-option-key {
          background: #10b981;
          color: #ffffff;
        }
        .quiz-option.selected-correct::after, .option-btn.selected-correct::after {
          content: " ✓ Sahi (Correct)";
          margin-left: auto;
          font-size: 11px;
          font-weight: 800;
          color: #059669;
        }
        .quiz-option.selected-wrong, .option-btn.selected-wrong {
          background: #fef2f2 !important;
          border-color: #ef4444 !important;
          color: #991b1b !important;
          font-weight: 700 !important;
          box-shadow: 0 0 0 2px rgba(239, 68, 68, 0.25);
        }
        .quiz-option.selected-wrong .quiz-option-key,
        .option-btn.selected-wrong .quiz-option-key {
          background: #ef4444;
          color: #ffffff;
        }
        .quiz-option.selected-wrong::after, .option-btn.selected-wrong::after {
          content: " ✕ Galat (Incorrect)";
          margin-left: auto;
          font-size: 11px;
          font-weight: 800;
          color: #dc2626;
        }

        /* Dynamic Feedback Card */
        .quiz-dynamic-feedback {
          margin-top: 16px;
          animation: fadeIn 0.25s ease-out;
        }
        .feedback-box {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          padding: 14px 18px;
          border-radius: 12px;
          font-size: 13px;
          line-height: 1.5;
        }
        .feedback-icon {
          font-size: 16px;
          font-weight: 900;
          height: 24px;
          width: 24px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 50%;
          shrink: 0;
        }
        .correct-box {
          background: #ecfdf5;
          border: 1px solid #a7f3d0;
          color: #065f46;
        }
        .correct-box .feedback-icon {
          background: #10b981;
          color: white;
        }
        .wrong-box {
          background: #fef2f2;
          border: 1px solid #fecaca;
          color: #991b1b;
        }
        .wrong-box .feedback-icon {
          background: #ef4444;
          color: white;
        }

        /* Rule Cards, Tables, Notes */
        .callout-box, .rule-card, .rule-box {
          background: #ffffff;
          border: 1.5px solid #e2e8f0;
          border-left: 5px solid #2563eb;
          border-radius: 14px;
          padding: 18px 22px;
          margin: 22px 0;
          box-shadow: 0 1px 4px rgba(0,0,0,0.03);
        }
        .callout-box.alert {
          border-left-color: #ef4444;
          background: #fff5f5;
        }
        .callout-box.info {
          border-left-color: #3b82f6;
          background: #f0f7ff;
        }
        .notes-table {
          width: 100%;
          border-collapse: collapse;
          margin: 24px 0;
          font-size: 13.5px;
          border-radius: 14px;
          overflow: hidden;
          border: 1px solid #e2e8f0;
        }
        .notes-table th {
          background: #f1f5f9;
          color: #0f172a;
          font-weight: 800;
          text-align: left;
          padding: 14px 18px;
          border: 1px solid #cbd5e1;
        }
        .notes-table td {
          padding: 12px 18px;
          border: 1px solid #e2e8f0;
          color: #334155;
        }
        .notes-table tr:nth-child(even) {
          background: #f8fafc;
        }
        .notes-table tr:hover {
          background: #f1f5f9;
        }

        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(-4px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}
