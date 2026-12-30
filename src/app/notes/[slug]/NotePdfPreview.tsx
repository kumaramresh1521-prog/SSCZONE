"use client";

import React, { useState } from "react";
import { Download, ExternalLink, Eye, FileText } from "lucide-react";

interface NotePdfPreviewProps {
  title: string;
  pdfUrl: string;
  pdfUrlHindi?: string;
}

export default function NotePdfPreview({
  title,
  pdfUrl,
  pdfUrlHindi,
}: NotePdfPreviewProps) {
  const [lang, setLang] = useState<"en" | "hi">("en");
  const [loaded, setLoaded] = useState(false);

  const activeUrl = lang === "hi" && pdfUrlHindi ? pdfUrlHindi : pdfUrl;

  return (
    <div className="rounded-3xl border border-slate-200/90 bg-white overflow-hidden shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 px-5 py-3.5 bg-slate-50/70">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <FileText className="h-4 w-4 text-blue-600" />
          <span>PDF Preview</span>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {pdfUrlHindi && (
            <div className="inline-flex rounded-xl bg-slate-200/70 p-0.5 text-xs font-bold">
              <button
                type="button"
                onClick={() => {
                  setLang("en");
                  setLoaded(true);
                }}
                className={`rounded-lg px-3 py-1 transition-all cursor-pointer ${
                  lang === "en"
                    ? "bg-white text-blue-700 shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => {
                  setLang("hi");
                  setLoaded(true);
                }}
                className={`rounded-lg px-3 py-1 transition-all cursor-pointer ${
                  lang === "hi"
                    ? "bg-white text-teal-700 shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                हिन्दी
              </button>
            </div>
          )}

          <a
            href={activeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 transition-colors"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>Open Fullscreen</span>
          </a>
        </div>
      </div>

      {!loaded ? (
        <div className="flex flex-col items-center justify-center gap-4 px-6 py-14 text-center bg-gradient-to-b from-slate-50/40 to-slate-100/60">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 border border-blue-200/70 text-blue-600">
            <FileText className="h-7 w-7" />
          </div>
          <div className="space-y-1 max-w-md">
            <p className="text-sm font-bold text-slate-900">
              Load Inline PDF Preview
            </p>
            <p className="text-xs text-slate-500 leading-relaxed">
              Click below to preview the PDF right on this page without using mobile data upfront, or download it directly for offline revision.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => setLoaded(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 text-xs font-bold shadow-xs transition-colors cursor-pointer"
            >
              <Eye className="h-4 w-4" />
              <span>Preview PDF Here</span>
            </button>
            <a
              href={activeUrl}
              target="_blank"
              rel="noopener noreferrer"
              download
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 px-5 py-2.5 text-xs font-bold transition-colors"
            >
              <Download className="h-4 w-4" />
              <span>Download PDF</span>
            </a>
          </div>
        </div>
      ) : (
        <div className="bg-slate-100">
          <iframe
            key={activeUrl}
            src={`${activeUrl}#toolbar=1&navpanes=0`}
            title={`${title} PDF Preview`}
            loading="lazy"
            className="w-full h-[540px] sm:h-[680px] border-0 bg-white"
          />
          <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-xs text-slate-600 bg-slate-50 border-t border-slate-200/80">
            <span>On some mobile browsers, inline PDF preview may not scroll smoothly.</span>
            <a
              href={activeUrl}
              target="_blank"
              rel="noopener noreferrer"
              download
              className="font-bold text-blue-700 hover:underline inline-flex items-center gap-1"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Download PDF Directly</span>
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
