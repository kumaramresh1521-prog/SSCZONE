"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Search,
  ArrowRight,
  ShieldCheck,
  Zap,
  CheckCircle2,
  FileCheck,
  Sliders,
  Sparkles,
} from "lucide-react";
import { EXAM_RESIZER_PRESETS } from "@/lib/exam-resizer-presets";

const CATEGORIES = [
  "All",
  "Postal",
  "SSC",
  "Railways",
  "Banking",
  "UPSC",
  "Medical",
  "Engineering",
  "Custom",
] as const;

export default function ResizerHubClient() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string>("All");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return EXAM_RESIZER_PRESETS.filter((p) => {
      const catOk = category === "All" || p.category === category;
      if (!catOk) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.fullTitle.toLowerCase().includes(q) ||
        p.shortCode.toLowerCase().includes(q) ||
        p.authority.toLowerCase().includes(q) ||
        p.portalName.toLowerCase().includes(q)
      );
    });
  }, [search, category]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-24 sm:pb-20 font-sans">
      {/* HERO */}
      <div className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-indigo-950 to-blue-900 text-white py-12 px-4 sm:px-6 shadow-lg">
        <div
          className="pointer-events-none absolute inset-0 opacity-15"
          style={{
            backgroundImage: "radial-gradient(rgba(255,255,255,0.65) 1px, transparent 1px)",
            backgroundSize: "20px 20px",
          }}
        />
        <div className="relative max-w-6xl mx-auto text-center">
          <nav className="flex items-center justify-center gap-2 text-xs font-bold text-blue-200 mb-4">
            <Link href="/" className="hover:text-white transition-colors">Home</Link>
            <span>/</span>
            <Link href="/toolkit" className="hover:text-white transition-colors">Candidate Toolkit</Link>
            <span>/</span>
            <span className="text-white">All Exam Resizers</span>
          </nav>

          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/20 text-[11px] font-black uppercase tracking-wider mb-4">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>{EXAM_RESIZER_PRESETS.length} Dedicated Exam Tools · 2026 Official Specs</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight">
            Govt Exam Photo &amp; Signature{" "}
            <span className="text-amber-300">Resizers</span>
          </h1>
          <p className="mt-3 text-sm sm:text-base text-blue-100 max-w-2xl mx-auto leading-relaxed font-medium">
            Pick your exact exam below for dedicated dimensions, strict KB limits, official portal rules, Clean White Ink Boost, and Add Name &amp; Date.
          </p>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5 text-xs font-bold">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/20 border border-emerald-300/40 text-emerald-100">
              <ShieldCheck className="w-4 h-4 text-emerald-300" /> 100% In-Browser Private
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 border border-white/20">
              <Zap className="w-4 h-4 text-amber-300" /> Exact KB Slider &amp; Auto-Fit
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 border border-white/20">
              <CheckCircle2 className="w-4 h-4 text-sky-300" /> No Watermark · Free Forever
            </span>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 -mt-6">
        {/* Search & Category Filter Bar */}
        <div className="bg-white border border-slate-200 rounded-3xl p-4 sm:p-5 shadow-lg space-y-4">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 max-w-3xl mx-auto">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-4 top-3.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search exam name or portal (GDS, CGL, RRB, UPSC, IBPS, NEET, JEE)..."
                className="w-full rounded-2xl border border-slate-300 bg-slate-50 pl-11 pr-4 py-3 text-sm font-semibold text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-hidden"
              />
            </div>
            <Link
              href="/toolkit/resizer/custom"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black shadow-sm shrink-0 transition-colors"
            >
              <Sliders className="w-4 h-4" />
              <span>Custom Size</span>
            </Link>
          </div>
          <div className="flex items-center justify-center gap-2 overflow-x-auto pb-1 custom-scrollbar">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-black whitespace-nowrap transition-all cursor-pointer ${
                  category === cat
                    ? "bg-slate-900 text-white shadow-sm"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Individual Exam Tool Cards */}
        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((item) => (
            <Link
              key={item.id}
              href={item.href}
              className="bg-white border border-slate-200 hover:border-blue-500 rounded-3xl p-5 shadow-sm hover:shadow-xl transition-all duration-200 flex flex-col justify-between group hover:-translate-y-0.5"
            >
              <div>
                <div className="flex items-start justify-between gap-3 mb-4">
                  <div className="flex items-center gap-3">
                    <span className={`w-11 h-11 rounded-2xl ${item.badgeBg} text-white text-xs font-black flex items-center justify-center shadow-sm shrink-0`}>
                      {item.shortCode}
                    </span>
                    <div>
                      <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                        {item.category}
                      </span>
                      <h2 className="text-base font-black text-slate-900 group-hover:text-blue-700 transition-colors leading-tight">
                        {item.name}
                      </h2>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-black shrink-0">
                    {item.documents.length} docs
                  </span>
                </div>

                <div className="space-y-1.5 mb-4">
                  {item.documents.map((doc) => (
                    <div
                      key={doc.id}
                      className="flex items-center justify-between text-[11px] bg-slate-50 border border-slate-100 rounded-xl px-3 py-1.5"
                    >
                      <span className="font-bold text-slate-700 truncate pr-2">{doc.label}</span>
                      <span className="font-mono font-black text-emerald-700 shrink-0">
                        {doc.minKb}–{doc.maxKb} KB
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs font-black text-blue-700">
                <span className="text-slate-400 font-semibold text-[11px] truncate pr-2">{item.portalName}</span>
                <span className="inline-flex items-center gap-1 shrink-0 group-hover:translate-x-0.5 transition-transform">
                  Open Resizer <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>

        {filtered.length === 0 && (
          <div className="mt-8 bg-white border border-dashed border-slate-300 rounded-3xl p-10 text-center">
            <Sliders className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-black text-slate-700">No exam matched &ldquo;{search}&rdquo;</p>
            <Link
              href="/toolkit/resizer/custom"
              className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-black"
            >
              Open Custom Size Resizer <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        )}

        {/* Comparison Table */}
        <section className="mt-12 bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-4">
          <div className="flex items-center gap-2 text-xs font-black text-indigo-700 uppercase tracking-wider">
            <FileCheck className="w-4 h-4" /> Complete 2026 Quick Reference
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900">
            Official Photo &amp; Signature Size Chart — All Exams
          </h2>
          <div className="overflow-x-auto rounded-2xl border border-slate-200">
            <table className="min-w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-800 font-black uppercase border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4 whitespace-nowrap">Exam</th>
                  <th className="py-3 px-4 whitespace-nowrap">Portal</th>
                  <th className="py-3 px-4 whitespace-nowrap">Photo</th>
                  <th className="py-3 px-4 whitespace-nowrap">Signature</th>
                  <th className="py-3 px-4 whitespace-nowrap text-right">Tool</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {EXAM_RESIZER_PRESETS.filter((p) => p.id !== "custom").map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-black text-slate-900 whitespace-nowrap">{item.name}</td>
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-500 whitespace-nowrap">{item.portalName}</td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {item.photo.widthPx}×{item.photo.heightPx} px · <b className="text-rose-700">{item.photo.minKb}–{item.photo.maxKb} KB</b>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {item.signature.widthPx}×{item.signature.heightPx} px · <b className="text-blue-700">{item.signature.minKb}–{item.signature.maxKb} KB</b>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <Link
                        href={item.href}
                        className="inline-block px-3 py-1 rounded-lg bg-slate-900 text-white text-[11px] font-black hover:bg-rose-600 transition-colors"
                      >
                        Resize →
                      </Link>
                    </td>
                  </tr>
                ))}
                <tr className="bg-indigo-50/40 hover:bg-indigo-50/80 transition-colors">
                  <td className="py-3 px-4 font-black text-indigo-900 whitespace-nowrap">Custom Size (Any Form)</td>
                  <td className="py-3 px-4 font-mono text-[11px] text-indigo-700 whitespace-nowrap">Any Official Portal</td>
                  <td className="py-3 px-4 whitespace-nowrap text-indigo-800 font-bold">Any px × px · Any KB</td>
                  <td className="py-3 px-4 whitespace-nowrap text-indigo-800 font-bold">Any px × px · Any KB</td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <Link
                      href="/toolkit/resizer/custom"
                      className="inline-block px-3 py-1 rounded-lg bg-indigo-600 text-white text-[11px] font-black hover:bg-indigo-700 transition-colors"
                    >
                      Custom →
                    </Link>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
