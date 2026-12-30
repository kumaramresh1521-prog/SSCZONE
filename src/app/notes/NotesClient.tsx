"use client";

import React, { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { getUrlSearchParam, updateUrlSearchParams } from "@/lib/url-sync";
import AdBannerSlot from "@/components/AdBannerSlot";
import {
  BookOpen,
  Search,
  FileText,
  Download,
  Eye,
  ChevronRight,
  Filter,
  Sparkles,
  Layers,
  Star,
  ExternalLink,
  GraduationCap,
  Calendar,
  CheckCircle2,
  X,
} from "lucide-react";
import type { SubjectNote, ResolvedNoteCategory } from "@/lib/subject-notes-store";
import { getNoteSlug } from "@/lib/subject-notes-types";

const EXAMS_FILTER_OPTIONS = [
  { id: "all", name: "All Target Exams" },
  { id: "ssc-cgl", name: "🎯 SSC CGL 2026 (Tier 1 & 2)" },
  { id: "ssc-chsl", name: "SSC CHSL (10+2)" },
  { id: "ssc-cpo", name: "SSC CPO (SI in Police)" },
  { id: "ssc-mts", name: "SSC MTS & Havaldar" },
  { id: "ssc-gd-constable", name: "SSC GD Constable" },
  { id: "ssc-stenographer", name: "SSC Stenographer" },
];

export default function NotesClient({
  initialNotes = [],
  initialCategories = [],
}: {
  initialNotes: SubjectNote[];
  initialCategories?: ResolvedNoteCategory[];
}) {
  const [selectedExam, setSelectedExam] = useState<string>("all");
  const [selectedSubject, setSelectedSubject] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");

  useEffect(() => {
    const e = getUrlSearchParam("exam");
    const s = getUrlSearchParam("subject");
    if (e) setSelectedExam(e);
    if (s) setSelectedSubject(s);
    const onPopState = () => {
      setSelectedExam(getUrlSearchParam("exam") || "all");
      setSelectedSubject(getUrlSearchParam("subject") || "all");
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const navigateExam = (next: string) => {
    setSelectedExam(next);
    updateUrlSearchParams({ exam: next === "all" ? null : next });
  };

  const navigateSubject = (next: string) => {
    setSelectedSubject(next);
    updateUrlSearchParams({ subject: next === "all" ? null : next });
  };

  const effectiveCategories = useMemo<ResolvedNoteCategory[]>(() => {
    const map = new Map<string, ResolvedNoteCategory>();
    initialCategories.forEach((c) => {
      map.set(c.id.toLowerCase(), { ...c });
    });
    initialNotes.forEach((n) => {
      const id = (n.subject || "general").trim().toLowerCase();
      const existing = map.get(id);
      if (existing) {
        if (!initialCategories.length) existing.count += 1;
      } else {
        map.set(id, {
          id,
          name: n.subject_name || id.replace(/-/g, " "),
          icon: "📚",
          color: "blue",
          is_custom: true,
          count: 1,
        });
      }
    });
    return Array.from(map.values()).filter((c) => c.count > 0 || c.is_custom);
  }, [initialCategories, initialNotes]);

  // Filter notes
  const filteredNotes = useMemo(() => {
    return initialNotes.filter((note) => {
      // 1. Exam filter
      if (selectedExam !== "all" && note.exam !== selectedExam && note.exam !== "all") {
        return false;
      }

      // 2. Subject filter
      if (selectedSubject !== "all") {
        if (selectedSubject === "biology") {
          const isBio = note.subject === "biology" || (note.subject === "science" && (note.subject_name.toLowerCase().includes("bio") || note.topic.toLowerCase().includes("bio") || note.title.toLowerCase().includes("cell") || note.title.toLowerCase().includes("nutrient") || note.title.toLowerCase().includes("reproduction") || note.title.toLowerCase().includes("tissue")));
          if (!isBio) return false;
        } else if (selectedSubject === "science") {
          const isSci = note.subject === "science" || note.subject === "biology";
          if (!isSci) return false;
        } else if (note.subject !== selectedSubject) {
          return false;
        }
      }

      // 3. Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchTitle = note.title.toLowerCase().includes(q);
        const matchTopic = note.topic?.toLowerCase().includes(q);
        const matchDesc = note.description?.toLowerCase().includes(q);
        const matchHindi = note.hindi_title?.toLowerCase().includes(q);
        if (!matchTitle && !matchTopic && !matchDesc && !matchHindi) {
          return false;
        }
      }

      return true;
    });
  }, [initialNotes, selectedExam, selectedSubject, searchQuery]);

  // Color mapping for cards
  const getSubjectColorClasses = (subId: string) => {
    switch (subId) {
      case "quant":
        return {
          pill: "bg-blue-50 text-blue-700 border-blue-200/80",
          iconBg: "bg-blue-50 text-blue-600",
          button: "bg-blue-600 hover:bg-blue-700 text-white",
        };
      case "reasoning":
        return {
          pill: "bg-purple-50 text-purple-700 border-purple-200/80",
          iconBg: "bg-purple-50 text-purple-600",
          button: "bg-purple-600 hover:bg-purple-700 text-white",
        };
      case "english":
        return {
          pill: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
          iconBg: "bg-emerald-50 text-emerald-600",
          button: "bg-emerald-600 hover:bg-emerald-700 text-white",
        };
      case "history":
      case "static-gk":
        return {
          pill: "bg-amber-50 text-amber-800 border-amber-200/80",
          iconBg: "bg-amber-50 text-amber-600",
          button: "bg-amber-600 hover:bg-amber-700 text-white",
        };
      case "polity":
        return {
          pill: "bg-indigo-50 text-indigo-700 border-indigo-200/80",
          iconBg: "bg-indigo-50 text-indigo-600",
          button: "bg-indigo-600 hover:bg-indigo-700 text-white",
        };
      case "geography":
        return {
          pill: "bg-teal-50 text-teal-700 border-teal-200/80",
          iconBg: "bg-teal-50 text-teal-600",
          button: "bg-teal-600 hover:bg-teal-700 text-white",
        };
      case "science":
        return {
          pill: "bg-cyan-50 text-cyan-800 border-cyan-200/80",
          iconBg: "bg-cyan-50 text-cyan-600",
          button: "bg-cyan-600 hover:bg-cyan-700 text-white",
        };
      case "biology":
        return {
          pill: "bg-teal-50 text-teal-800 border-teal-200/80",
          iconBg: "bg-teal-50 text-teal-600",
          button: "bg-teal-600 hover:bg-teal-700 text-white",
        };
      default:
        return {
          pill: "bg-slate-100 text-slate-700 border-slate-200",
          iconBg: "bg-slate-100 text-slate-600",
          button: "bg-slate-900 hover:bg-blue-600 text-white",
        };
    }
  };

  const hasActiveFilters = selectedExam !== "all" || selectedSubject !== "all" || searchQuery.trim() !== "";

  const resetFilters = () => {
    setSelectedExam("all");
    setSelectedSubject("all");
    updateUrlSearchParams({ exam: null, subject: null });
    setSearchQuery("");
  };

  const renderNoteCard = (note: SubjectNote) => {
    const colors = getSubjectColorClasses(note.subject);

    return (
      <div
        key={note.id}
        className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs hover:shadow-md hover:border-slate-300 transition-all flex flex-col justify-between"
      >
        <div>
          {/* Top Badges */}
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${colors.pill}`}>
                {note.subject_name.split("-")[1] || note.subject_name.split("(")[0] || note.subject_name}
              </span>
              <span className="text-[10px] font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md border border-slate-200">
                {note.exam.toUpperCase()}
              </span>
              {note.is_featured && (
                <span className="flex items-center gap-0.5 text-[10px] font-black bg-amber-400/20 text-amber-900 border border-amber-400/40 px-1.5 py-0.5 rounded-md">
                  <Star className="h-2.5 w-2.5 fill-amber-500 text-amber-500" />
                  <span>MUST REVISE</span>
                </span>
              )}
            </div>

            <span className="text-[11px] font-semibold text-slate-400">
              {note.language}
            </span>
          </div>

          {/* Title & Topic */}
          <h3 className="text-base font-bold text-slate-900 line-clamp-2 leading-snug">
            <Link
              href={`/notes/${getNoteSlug(note)}`}
              className="hover:text-blue-700 hover:underline transition-colors"
            >
              {note.title}
            </Link>
          </h3>
          {note.hindi_title && (
            <p className="text-xs font-medium text-slate-500 mt-0.5 line-clamp-1">
              {note.hindi_title}
            </p>
          )}
          {note.topic && (
            <p className="text-xs font-semibold text-blue-600 mt-1">
              Chapter: {note.topic}
            </p>
          )}
          {note.description && (
            <p className="text-xs text-slate-600 mt-1.5 line-clamp-2 leading-relaxed">
              {note.description}
            </p>
          )}
        </div>

        {/* Bottom Meta & Action Buttons */}
        <div className="pt-4 mt-4 border-t border-slate-100 space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>📄 {note.page_count || 12} Pages</span>
            <span>💾 {note.file_size || "PDF"}</span>
            <Link
              href={`/notes/${getNoteSlug(note)}`}
              className="text-blue-700 hover:text-blue-800 hover:underline font-bold text-[11px]"
            >
              Details &amp; Preview →
            </Link>
          </div>

          {/* Online Reader Button if available */}
          {note.reader_url && (
            <Link
              href={note.reader_url}
              className="w-full py-2.5 px-3 rounded-xl bg-indigo-50 hover:bg-indigo-100/90 text-indigo-700 border border-indigo-200/80 text-xs font-bold transition-all flex items-center justify-center gap-1.5 text-center shadow-2xs cursor-pointer"
            >
              <BookOpen className="h-3.5 w-3.5 text-indigo-600" />
              <span>Read Online (ऑनलाइन पढ़ें) →</span>
            </Link>
          )}

          {note.pdf_url_hindi ? (
            <div className="space-y-2 pt-1">
              <div className="grid grid-cols-2 gap-2">
                <a
                  href={note.pdf_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  download
                  className="py-2.5 px-2 sm:px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 text-center shadow-2xs bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">English PDF</span>
                </a>

                <a
                  href={note.pdf_url_hindi}
                  target="_blank"
                  rel="noopener noreferrer"
                  download
                  className="py-2.5 px-2 sm:px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 text-center shadow-2xs bg-teal-600 hover:bg-teal-700 text-white cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">हिन्दी PDF</span>
                </a>
              </div>

              <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-slate-500 pt-0.5 px-1">
                <a
                  href={note.pdf_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:text-blue-800 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Eye className="h-3 w-3" />
                  <span>View English PDF</span>
                </a>
                <a
                  href={note.pdf_url_hindi}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-teal-600 hover:text-teal-800 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Eye className="h-3 w-3" />
                  <span>View हिन्दी PDF</span>
                </a>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2 pt-1">
              <a
                href={note.pdf_url}
                target="_blank"
                rel="noopener noreferrer"
                className="py-2.5 px-3 rounded-xl border border-slate-200 hover:border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-bold transition-all flex items-center justify-center gap-1.5 text-center shadow-2xs"
              >
                <Eye className="h-3.5 w-3.5 text-slate-600" />
                <span>View PDF</span>
              </a>

              <a
                href={note.pdf_url}
                target="_blank"
                rel="noopener noreferrer"
                download
                className={`py-2.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 text-center shadow-2xs ${colors.button}`}
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download</span>
              </a>
            </div>
          )}
        </div>
      </div>
    );
  };

  const groupedNotesByCategory = useMemo(() => {
    const groups: Array<{ category: ResolvedNoteCategory; notes: SubjectNote[] }> = [];
    const seenIds = new Set<string>();

    effectiveCategories.forEach((cat) => {
      const catId = cat.id.toLowerCase();
      const catNotes = filteredNotes.filter(
        (n) => (n.subject || "general").trim().toLowerCase() === catId
      );
      if (catNotes.length > 0) {
        groups.push({ category: cat, notes: catNotes });
        catNotes.forEach((n) => seenIds.add(n.id));
      }
    });

    const leftovers = filteredNotes.filter((n) => !seenIds.has(n.id));
    if (leftovers.length > 0) {
      groups.push({
        category: {
          id: "other",
          name: "Other Study Notes",
          icon: "📚",
          color: "slate",
          count: leftovers.length,
        },
        notes: leftovers,
      });
    }

    return groups;
  }, [filteredNotes, effectiveCategories]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans antialiased pb-28 sm:pb-20">
      
      {/* Clean Header */}
      <section className="bg-white border-b border-slate-200/80 py-10 px-4">
        <div className="mx-auto max-w-5xl space-y-3">
          <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
            <Link href="/" className="hover:text-slate-800 transition-colors">Home</Link>
            <ChevronRight className="h-3 w-3 text-slate-400" />
            <span className="text-slate-800 font-semibold">Subject Notes & PDFs</span>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 border border-blue-200 px-3 py-1 text-xs font-bold text-blue-700 mb-2">
                <Sparkles className="h-3.5 w-3.5 text-blue-600" />
                <span>SSC CGL 2026 &amp; All SSC Exams • Revision Materials</span>
              </div>
              <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
                Subject Notes &amp; Formula PDFs
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 max-w-2xl mt-1.5 leading-relaxed">
                Download verified chapter-wise revision notes, high-yield formula sheets, and study guides curated strictly according to the SSC syllabus.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content Area */}
      <section className="mx-auto max-w-5xl px-4 py-8 space-y-6">
        
        {/* Interactive 2-Column Chapter Notes Reader Banner */}
        <div className="rounded-3xl border-2 border-blue-200 bg-gradient-to-r from-blue-900 via-indigo-950 to-slate-900 p-5 sm:p-6 text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1 text-left">
            <div className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider bg-blue-500/30 text-blue-200 px-3 py-1 rounded-full border border-blue-400/40">
              <Sparkles className="h-3 w-3 text-amber-300" />
              <span>Interactive Online Reader</span>
            </div>
            <h3 className="text-base sm:text-xl font-black text-white">
              Prefer Reading Chapter-Wise Notes Online?
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-xl">
              Open our new 2-Column Chapter Reader (Left sidebar for all chapters, right for rich formulas & theory) with instant subject switching!
            </p>
          </div>

          <Link
            href="/blog/notes"
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white text-slate-900 hover:bg-slate-100 px-5 py-3 text-xs font-black shadow-md transition-all shrink-0 cursor-pointer"
          >
            <BookOpen className="h-4 w-4 text-blue-600" />
            <span>Launch Chapter Reader →</span>
          </Link>
        </div>

        {/* Modern Filter Toolbar */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            
            {/* Search Box */}
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search chapter, topic, or formula..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-10 pr-8 py-2 text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:bg-white focus:border-blue-600 focus:outline-none transition-all"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {/* Exam Dropdown */}
            <div>
              <select
                value={selectedExam}
                onChange={(e) => navigateExam(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2 text-xs sm:text-sm text-slate-800 font-semibold focus:bg-white focus:border-blue-600 focus:outline-none transition-all cursor-pointer"
              >
                {EXAMS_FILTER_OPTIONS.map((ex) => (
                  <option key={ex.id} value={ex.id}>{ex.name}</option>
                ))}
              </select>
            </div>

            {/* Subject Dropdown */}
            <div>
              <select
                value={selectedSubject}
                onChange={(e) => navigateSubject(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2 text-xs sm:text-sm text-slate-800 font-semibold focus:bg-white focus:border-blue-600 focus:outline-none transition-all cursor-pointer"
              >
                <option value="all">All Categories ({initialNotes.length})</option>
                {effectiveCategories.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.icon ? `${sub.icon} ` : ""}{sub.name} ({sub.count})
                  </option>
                ))}
              </select>
            </div>

          </div>

          {/* Dynamic Category Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 custom-scrollbar text-xs">
            <button
              onClick={() => navigateSubject("all")}
              className={`rounded-xl px-3 py-1.5 font-bold whitespace-nowrap transition-all cursor-pointer ${
                selectedSubject === "all"
                  ? "bg-slate-900 text-white shadow-xs"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              All Categories ({initialNotes.length})
            </button>
            {effectiveCategories.map((sub) => (
              <button
                key={sub.id}
                onClick={() => navigateSubject(sub.id)}
                className={`rounded-xl px-3 py-1.5 font-bold whitespace-nowrap transition-all cursor-pointer ${
                  selectedSubject === sub.id
                    ? "bg-slate-900 text-white shadow-xs"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {sub.icon ? `${sub.icon} ` : ""}
                {sub.name.split("(")[0].trim()} ({sub.count})
              </button>
            ))}

            {hasActiveFilters && (
              <button
                onClick={resetFilters}
                className="ml-auto text-xs font-semibold text-rose-600 hover:text-rose-700 flex items-center gap-1 shrink-0 px-2 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
                <span>Reset Filters</span>
              </button>
            )}
          </div>
        </div>

        {/* Results Counter */}
        <div className="flex items-center justify-between text-xs text-slate-500 px-1">
          <span>Showing <strong className="text-slate-800">{filteredNotes.length}</strong> study document{filteredNotes.length !== 1 ? "s" : ""}</span>
          {selectedExam !== "all" && (
            <span className="font-semibold text-blue-600">
              Exam: {EXAMS_FILTER_OPTIONS.find((e) => e.id === selectedExam)?.name}
            </span>
          )}
        </div>

        {/* Top Notes Banner */}
        <AdBannerSlot slotKey="notes_top" className="mb-6" />

        {/* PDF Notes Cards Grid */}
        {filteredNotes.length === 0 ? (
          <div className="rounded-3xl border border-slate-200 bg-white p-12 text-center text-slate-500 space-y-3 shadow-xs">
            <BookOpen className="h-12 w-12 mx-auto text-slate-300" />
            <div>
              <h3 className="text-base sm:text-lg font-bold text-slate-800">
                {hasActiveFilters ? "No matching study notes found" : "No notes uploaded yet"}
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-md mx-auto leading-relaxed">
                {hasActiveFilters
                  ? "Try adjusting your target exam or subject filter to view available study materials."
                  : "Fresh chapter-wise PDFs and formula sheets are being verified by our academic team and will be published here shortly!"}
              </p>
            </div>
            {hasActiveFilters && (
              <button
                onClick={resetFilters}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 hover:bg-blue-600 text-white px-4 py-2 text-xs font-semibold transition-colors cursor-pointer"
              >
                <span>View All Notes</span>
              </button>
            )}
          </div>
        ) : selectedSubject === "all" && groupedNotesByCategory.length > 0 ? (
          <div className="space-y-8">
            {groupedNotesByCategory.map(({ category, notes: catNotes }) => (
              <div key={category.id} className="space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200/90 bg-white px-4 py-3 shadow-2xs">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-lg">
                      {category.icon || "📚"}
                    </span>
                    <div>
                      <h2 className="text-sm sm:text-base font-extrabold text-slate-900">
                        {category.name}
                      </h2>
                      <p className="text-[11px] font-medium text-slate-500">
                        {catNotes.length} Study Document{catNotes.length === 1 ? "" : "s"} &amp; PDF{catNotes.length === 1 ? "" : "s"}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => navigateSubject(category.id)}
                    className="inline-flex items-center gap-1 rounded-xl bg-slate-100 hover:bg-blue-50 hover:text-blue-700 px-3 py-1.5 text-xs font-bold text-slate-700 transition-colors cursor-pointer"
                  >
                    <span>View Only ({catNotes.length})</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {catNotes.map((note) => renderNoteCard(note))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredNotes.map((note) => renderNoteCard(note))}
          </div>
        )}

        {/* Bottom Notes Banner */}
        <AdBannerSlot slotKey="notes_bottom" className="mt-8" />

      </section>

    </div>
  );
}
