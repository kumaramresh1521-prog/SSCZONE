"use client";

import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  Save,
  RotateCcw,
  Plus,
  Trash2,
  Edit3,
  Sliders,
  HelpCircle,
  ListChecks,
  Upload,
  X,
  Database,
} from "lucide-react";
import {
  DEFAULT_ENGLISH_UI_CONFIG,
  type EnglishHeroTheme,
  type EnglishListType,
  type EnglishQuizSourceMode,
  type EnglishStudioUiConfig,
} from "@/lib/english-studio-config";
import {
  CONFUSING_PAIRS_LIST,
  GRAMMAR_RULES_DAILY,
  IDIOMS_LIST,
  OWS_LIST,
  PHRASAL_VERBS_LIST,
} from "@/lib/english-studio-data";
import type { CustomEnglishQuestionRecord, EnglishListItemRecord } from "@/lib/english-cf-client";

const inp: React.CSSProperties = {
  width: "100%",
  padding: "0.58rem 0.72rem",
  borderRadius: "0.55rem",
  background: "#020617",
  border: "1px solid #334155",
  color: "#f8fafc",
  fontSize: "0.83rem",
  outline: "none",
};

const card: React.CSSProperties = {
  background: "#0f172a",
  border: "1px solid #1e293b",
  borderRadius: "0.9rem",
  padding: "1.2rem",
  display: "grid",
  gap: "0.85rem",
};

const SECTION_LABELS: Array<{ key: keyof EnglishStudioUiConfig["sections"]; label: string }> = [
  { key: "todayWords", label: "Today's Words" },
  { key: "bento", label: "Bento Overview Grid" },
  { key: "examCards", label: "8-Exam English Cards" },
  { key: "editorialRc", label: "Editorial & RC Studio" },
  { key: "liveQuiz", label: "5-Question Live Quiz" },
  { key: "referenceLists", label: "Reference Lists Tabs" },
  { key: "freeWordLists", label: "Free Word Lists Grid" },
  { key: "mostSearched", label: "Most Searched Words" },
  { key: "habitTimeline", label: "15-Min Habit Timeline" },
  { key: "topicBanks", label: "Supabase Topic Banks" },
  { key: "grammarGuides", label: "English Blog Guides" },
  { key: "faqs", label: "FAQ Accordion + Schema" },
  { key: "bottomCta", label: "Bottom CTA Banner" },
];

export function UiControlsPanel() {
  const [cfg, setCfg] = useState<EnglishStudioUiConfig>(DEFAULT_ENGLISH_UI_CONFIG);
  const [chipsText, setChipsText] = useState(DEFAULT_ENGLISH_UI_CONFIG.hero.trendingChips.join(", "));
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/english-studio/config")
      .then((r) => r.json())
      .then((j) => {
        if (j?.config) {
          setCfg(j.config);
          setChipsText((j.config.hero?.trendingChips || []).join(", "));
        }
      })
      .catch(() => toast.error("Failed to load UI config"))
      .finally(() => setLoading(false));
  }, []);

  async function save(next: EnglishStudioUiConfig = cfg) {
    setSaving(true);
    try {
      const payload: EnglishStudioUiConfig = {
        ...next,
        hero: {
          ...next.hero,
          trendingChips: chipsText.split(",").map((s) => s.trim()).filter(Boolean),
        },
      };
      const res = await fetch("/api/english-studio/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ config: payload }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setCfg(json.config || payload);
        toast.success("Page UI saved live to Cloudflare D1!");
      } else {
        toast.error(json.error || "Save failed");
      }
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <div style={{ padding: "2rem", textAlign: "center", color: "#94a3b8" }}>Loading /english UI config from Cloudflare D1...</div>;
  }

  return (
    <div style={{ display: "grid", gap: "1.25rem" }}>
      {/* Hero Controls */}
      <div style={card}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
          <h2 style={{ fontSize: "1rem", fontWeight: 800, margin: 0, display: "flex", alignItems: "center", gap: "0.4rem" }}>
            <Sliders className="h-4 w-4 text-indigo-400" /> Hero Banner &amp; Theme
          </h2>
          <div style={{ display: "flex", gap: "0.5rem" }}>
            <button
              type="button"
              onClick={() => {
                setCfg(DEFAULT_ENGLISH_UI_CONFIG);
                setChipsText(DEFAULT_ENGLISH_UI_CONFIG.hero.trendingChips.join(", "));
              }}
              style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem", padding: "0.45rem 0.8rem", borderRadius: "0.5rem", background: "#1e293b", border: "1px solid #334155", color: "#cbd5e1", fontSize: "0.78rem", fontWeight: 700, cursor: "pointer" }}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset Defaults
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => save()}
              style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem", padding: "0.5rem 1rem", borderRadius: "0.5rem", background: "#4f46e5", border: "none", color: "#fff", fontSize: "0.82rem", fontWeight: 800, cursor: "pointer" }}
            >
              <Save className="h-3.5 w-3.5" /> {saving ? "Saving..." : "Save All UI Changes"}
            </button>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "0.7rem" }}>
          <input value={cfg.hero.badge} onChange={(e) => setCfg({ ...cfg, hero: { ...cfg.hero, badge: e.target.value } })} placeholder="Top Badge Text" style={inp} />
          <select value={cfg.hero.theme} onChange={(e) => setCfg({ ...cfg, hero: { ...cfg.hero, theme: e.target.value as EnglishHeroTheme } })} style={inp}>
            <option value="royal-indigo">Theme: Royal Indigo</option>
            <option value="midnight-navy">Theme: Midnight Navy</option>
            <option value="emerald-teal">Theme: Emerald Teal</option>
            <option value="crimson-slate">Theme: Crimson Slate</option>
          </select>
          <input value={cfg.hero.featuredWordSlug} onChange={(e) => setCfg({ ...cfg, hero: { ...cfg.hero, featuredWordSlug: e.target.value } })} placeholder="Word of the Day slug (e.g. abate)" style={inp} />
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "0.7rem" }}>
          <input value={cfg.hero.titlePrefix} onChange={(e) => setCfg({ ...cfg, hero: { ...cfg.hero, titlePrefix: e.target.value } })} placeholder="Hero Heading Prefix" style={inp} />
          <input value={cfg.hero.titleHighlight} onChange={(e) => setCfg({ ...cfg, hero: { ...cfg.hero, titleHighlight: e.target.value } })} placeholder="Highlighted Gold Text" style={inp} />
        </div>
        <textarea rows={2} value={cfg.hero.subtitle} onChange={(e) => setCfg({ ...cfg, hero: { ...cfg.hero, subtitle: e.target.value } })} placeholder="Hero Subtitle" style={inp} />
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "0.7rem" }}>
          <input value={cfg.hero.searchPlaceholder} onChange={(e) => setCfg({ ...cfg, hero: { ...cfg.hero, searchPlaceholder: e.target.value } })} placeholder="Search Placeholder" style={inp} />
          <input value={chipsText} onChange={(e) => setChipsText(e.target.value)} placeholder="Trending chips (comma separated)" style={inp} />
        </div>
      </div>

      {/* Announcement Strip */}
      <div style={card}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h2 style={{ fontSize: "0.95rem", fontWeight: 800, margin: 0 }}>Top Announcement Strip</h2>
          <label style={{ display: "flex", alignItems: "center", gap: "0.4rem", fontSize: "0.82rem", color: "#fde68a", fontWeight: 700 }}>
            <input type="checkbox" checked={cfg.announcement.enabled} onChange={(e) => setCfg({ ...cfg, announcement: { ...cfg.announcement, enabled: e.target.checked } })} />
            Show Strip on /english
          </label>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr", gap: "0.7rem" }}>
          <input value={cfg.announcement.text} onChange={(e) => setCfg({ ...cfg, announcement: { ...cfg.announcement, text: e.target.value } })} placeholder="Banner message" style={inp} />
          <input value={cfg.announcement.linkLabel} onChange={(e) => setCfg({ ...cfg, announcement: { ...cfg.announcement, linkLabel: e.target.value } })} placeholder="Link label" style={inp} />
          <input value={cfg.announcement.linkHref} onChange={(e) => setCfg({ ...cfg, announcement: { ...cfg.announcement, linkHref: e.target.value } })} placeholder="/english/dictionary" style={inp} />
        </div>
      </div>

      {/* Section Toggles + Quiz Source Mode */}
      <div style={card}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
          <h2 style={{ fontSize: "0.95rem", fontWeight: 800, margin: 0 }}>Show / Hide Sections on /english</h2>
          <select value={cfg.quizSourceMode} onChange={(e) => setCfg({ ...cfg, quizSourceMode: e.target.value as EnglishQuizSourceMode })} style={{ ...inp, width: "auto" }}>
            <option value="mix">Quiz Source: Mix (Cloudflare D1 + Supabase PYQs)</option>
            <option value="cf_only">Quiz Source: Cloudflare D1 Custom Only</option>
            <option value="supabase_only">Quiz Source: Supabase PYQs Only</option>
          </select>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(210px, 1fr))", gap: "0.55rem" }}>
          {SECTION_LABELS.map((s) => (
            <label key={s.key} style={{ display: "flex", alignItems: "center", gap: "0.5rem", padding: "0.55rem 0.75rem", borderRadius: "0.55rem", background: cfg.sections[s.key] ? "rgba(16,185,129,0.12)" : "#020617", border: cfg.sections[s.key] ? "1px solid rgba(52,211,153,0.4)" : "1px solid #334155", fontSize: "0.8rem", fontWeight: 700, cursor: "pointer" }}>
              <input
                type="checkbox"
                checked={cfg.sections[s.key]}
                onChange={(e) => setCfg({ ...cfg, sections: { ...cfg.sections, [s.key]: e.target.checked } })}
              />
              {s.label}
            </label>
          ))}
        </div>
      </div>

      {/* Section Headings */}
      <div style={card}>
        <h2 style={{ fontSize: "0.95rem", fontWeight: 800, margin: 0 }}>Custom Section Headings &amp; Subtitles</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "0.65rem" }}>
          <input value={cfg.headings.todayWordsTitle} onChange={(e) => setCfg({ ...cfg, headings: { ...cfg.headings, todayWordsTitle: e.target.value } })} placeholder="Today's Words Heading" style={inp} />
          <input value={cfg.headings.todayWordsSubtitle} onChange={(e) => setCfg({ ...cfg, headings: { ...cfg.headings, todayWordsSubtitle: e.target.value } })} placeholder="Today's Words Subtitle" style={inp} />
          <input value={cfg.headings.editorialTitle} onChange={(e) => setCfg({ ...cfg, headings: { ...cfg.headings, editorialTitle: e.target.value } })} placeholder="Editorial Heading" style={inp} />
          <input value={cfg.headings.editorialSubtitle} onChange={(e) => setCfg({ ...cfg, headings: { ...cfg.headings, editorialSubtitle: e.target.value } })} placeholder="Editorial Subtitle" style={inp} />
          <input value={cfg.headings.quizTitle} onChange={(e) => setCfg({ ...cfg, headings: { ...cfg.headings, quizTitle: e.target.value } })} placeholder="Quiz Heading" style={inp} />
          <input value={cfg.headings.quizSubtitle} onChange={(e) => setCfg({ ...cfg, headings: { ...cfg.headings, quizSubtitle: e.target.value } })} placeholder="Quiz Subtitle" style={inp} />
          <input value={cfg.headings.listsTitle} onChange={(e) => setCfg({ ...cfg, headings: { ...cfg.headings, listsTitle: e.target.value } })} placeholder="Reference Lists Heading" style={inp} />
          <input value={cfg.headings.topicBanksTitle} onChange={(e) => setCfg({ ...cfg, headings: { ...cfg.headings, topicBanksTitle: e.target.value } })} placeholder="Topic Banks Heading" style={inp} />
          <input value={cfg.headings.guidesTitle} onChange={(e) => setCfg({ ...cfg, headings: { ...cfg.headings, guidesTitle: e.target.value } })} placeholder="Guides Heading" style={inp} />
          <input value={cfg.headings.faqTitle} onChange={(e) => setCfg({ ...cfg, headings: { ...cfg.headings, faqTitle: e.target.value } })} placeholder="FAQ Heading" style={inp} />
        </div>
      </div>

      {/* FAQs Editor */}
      <div style={card}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h2 style={{ fontSize: "0.95rem", fontWeight: 800, margin: 0, display: "flex", alignItems: "center", gap: "0.4rem" }}>
            <HelpCircle className="h-4 w-4 text-indigo-400" /> FAQs (Auto-syncs with AEO FAQPage Schema)
          </h2>
          <button
            type="button"
            onClick={() => setCfg({ ...cfg, faqs: [...cfg.faqs, { q: "", a: "" }] })}
            style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem", padding: "0.4rem 0.75rem", borderRadius: "0.5rem", background: "#1e293b", border: "1px solid #334155", color: "#93c5fd", fontSize: "0.78rem", fontWeight: 700, cursor: "pointer" }}
          >
            <Plus className="h-3.5 w-3.5" /> Add FAQ
          </button>
        </div>
        {cfg.faqs.map((f, i) => (
          <div key={i} style={{ display: "grid", gap: "0.45rem", padding: "0.75rem", borderRadius: "0.6rem", background: "#020617", border: "1px solid #1e293b" }}>
            <div style={{ display: "flex", gap: "0.5rem" }}>
              <input value={f.q} onChange={(e) => { const next = [...cfg.faqs]; next[i] = { ...f, q: e.target.value }; setCfg({ ...cfg, faqs: next }); }} placeholder="Question" style={inp} />
              <button type="button" onClick={() => setCfg({ ...cfg, faqs: cfg.faqs.filter((_, idx) => idx !== i) })} style={{ background: "#1e293b", border: "1px solid #334155", color: "#fca5a5", padding: "0 0.6rem", borderRadius: "0.45rem", cursor: "pointer" }}><Trash2 className="h-3.5 w-3.5" /></button>
            </div>
            <textarea rows={2} value={f.a} onChange={(e) => { const next = [...cfg.faqs]; next[i] = { ...f, a: e.target.value }; setCfg({ ...cfg, faqs: next }); }} placeholder="Answer" style={inp} />
          </div>
        ))}
      </div>

      {/* Bottom CTA */}
      <div style={card}>
        <h2 style={{ fontSize: "0.95rem", fontWeight: 800, margin: 0 }}>Bottom CTA Banner</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "0.7rem" }}>
          <input value={cfg.bottomCta.title} onChange={(e) => setCfg({ ...cfg, bottomCta: { ...cfg.bottomCta, title: e.target.value } })} placeholder="CTA Title" style={inp} />
          <input value={cfg.bottomCta.buttonLabel} onChange={(e) => setCfg({ ...cfg, bottomCta: { ...cfg.bottomCta, buttonLabel: e.target.value } })} placeholder="Button Label" style={inp} />
          <input value={cfg.bottomCta.buttonHref} onChange={(e) => setCfg({ ...cfg, bottomCta: { ...cfg.bottomCta, buttonHref: e.target.value } })} placeholder="/english/dictionary" style={inp} />
        </div>
        <input value={cfg.bottomCta.subtitle} onChange={(e) => setCfg({ ...cfg, bottomCta: { ...cfg.bottomCta, subtitle: e.target.value } })} placeholder="CTA Subtitle" style={inp} />
        <div>
          <button type="button" disabled={saving} onClick={() => save()} style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem", padding: "0.68rem 1.35rem", borderRadius: "0.6rem", background: "#4f46e5", border: "none", color: "#fff", fontWeight: 800, fontSize: "0.85rem", cursor: "pointer" }}>
            <Save className="h-4 w-4" /> {saving ? "Saving..." : "Save Live to Cloudflare D1"}
          </button>
        </div>
      </div>
    </div>
  );
}

export function CustomQuestionsPanel() {
  const [items, setItems] = useState<CustomEnglishQuestionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [topicTitle, setTopicTitle] = useState("Synonym");
  const [topicSlug, setTopicSlug] = useState("ssc-synonym");
  const [qText, setQText] = useState("");
  const [optA, setOptA] = useState("");
  const [optB, setOptB] = useState("");
  const [optC, setOptC] = useState("");
  const [optD, setOptD] = useState("");
  const [correctIndex, setCorrectIndex] = useState<0 | 1 | 2 | 3>(0);
  const [explanation, setExplanation] = useState("");
  const [examTag, setExamTag] = useState("SSC CGL Practice");
  const [difficulty, setDifficulty] = useState("medium");
  const [published, setPublished] = useState(true);
  const [bulkJson, setBulkJson] = useState("");

  async function load() {
    setLoading(true);
    try {
      const res = await fetch("/api/english-studio/questions?admin=1");
      const j = await res.json();
      if (j?.success) setItems(j.items || []);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { load(); }, []);

  function reset() {
    setEditingId(null);
    setQText(""); setOptA(""); setOptB(""); setOptC(""); setOptD("");
    setCorrectIndex(0); setExplanation(""); setPublished(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!qText.trim() || !optA.trim() || !optB.trim() || !optC.trim() || !optD.trim()) {
      toast.error("Question and all 4 options are required.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/english-studio/questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: {
            id: editingId || undefined,
            topicTitle,
            topicSlug,
            questionText: qText.trim(),
            options: [optA.trim(), optB.trim(), optC.trim(), optD.trim()],
            correctIndex,
            explanation: explanation.trim(),
            examTag: examTag.trim(),
            difficulty,
            isPublished: published,
          },
        }),
      });
      const j = await res.json();
      if (res.ok && j.success) {
        toast.success("Question saved to Cloudflare D1!");
        reset();
        await load();
      } else {
        toast.error(j.error || "Save failed");
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleBulk() {
    try {
      const arr = JSON.parse(bulkJson);
      const questions = Array.isArray(arr) ? arr : arr.questions;
      if (!Array.isArray(questions) || questions.length === 0) throw new Error("Provide a JSON array of questions");
      setSaving(true);
      const res = await fetch("/api/english-studio/questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questions }),
      });
      const j = await res.json();
      if (res.ok && j.success) {
        toast.success(`Imported ${j.upserted} questions to Cloudflare D1!`);
        setBulkJson("");
        await load();
      } else toast.error(j.error || "Bulk import failed");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Invalid JSON");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this question from Cloudflare D1?")) return;
    const res = await fetch(`/api/english-studio/questions?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (res.ok) { toast.success("Deleted"); load(); }
  }

  return (
    <div style={{ display: "grid", gap: "1.25rem" }}>
      <form onSubmit={handleSave} style={card}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h2 style={{ fontSize: "1rem", fontWeight: 800, margin: 0 }}>{editingId ? "Edit Custom Question" : "Add Custom English MCQ (Cloudflare D1)"}</h2>
          {editingId && <button type="button" onClick={reset} style={{ background: "none", border: "none", color: "#94a3b8", cursor: "pointer" }}><X className="h-4 w-4" /></button>}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "0.65rem" }}>
          <input value={topicTitle} onChange={(e) => setTopicTitle(e.target.value)} placeholder="Topic Title" style={inp} />
          <input value={topicSlug} onChange={(e) => setTopicSlug(e.target.value)} placeholder="ssc-synonym" style={inp} />
          <input value={examTag} onChange={(e) => setExamTag(e.target.value)} placeholder="Exam Tag" style={inp} />
          <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)} style={inp}>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>
        </div>
        <textarea rows={2} value={qText} onChange={(e) => setQText(e.target.value)} placeholder="Question text *" style={inp} required />
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "0.65rem" }}>
          <input value={optA} onChange={(e) => setOptA(e.target.value)} placeholder="Option A *" style={inp} required />
          <input value={optB} onChange={(e) => setOptB(e.target.value)} placeholder="Option B *" style={inp} required />
          <input value={optC} onChange={(e) => setOptC(e.target.value)} placeholder="Option C *" style={inp} required />
          <input value={optD} onChange={(e) => setOptD(e.target.value)} placeholder="Option D *" style={inp} required />
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "180px 1fr auto", gap: "0.65rem", alignItems: "center" }}>
          <select value={correctIndex} onChange={(e) => setCorrectIndex(Number(e.target.value) as 0 | 1 | 2 | 3)} style={inp}>
            <option value={0}>Correct: Option A</option>
            <option value={1}>Correct: Option B</option>
            <option value={2}>Correct: Option C</option>
            <option value={3}>Correct: Option D</option>
          </select>
          <input value={explanation} onChange={(e) => setExplanation(e.target.value)} placeholder="Explanation" style={inp} />
          <label style={{ fontSize: "0.8rem", display: "flex", gap: "0.4rem", alignItems: "center", color: "#cbd5e1" }}>
            <input type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)} /> Live
          </label>
        </div>
        <button type="submit" disabled={saving} style={{ justifySelf: "start", display: "inline-flex", alignItems: "center", gap: "0.4rem", padding: "0.65rem 1.2rem", borderRadius: "0.55rem", background: "#4f46e5", border: "none", color: "#fff", fontWeight: 800, fontSize: "0.84rem", cursor: "pointer" }}>
          <Save className="h-4 w-4" /> {saving ? "Saving..." : "Save Question to D1"}
        </button>
      </form>

      <div style={card}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
          <h3 style={{ fontSize: "0.9rem", fontWeight: 800, margin: 0, display: "flex", alignItems: "center", gap: "0.4rem" }}><Upload className="h-4 w-4 text-emerald-400" /> Bulk Import Questions (JSON)</h3>
          <button type="button" onClick={() => setBulkJson(JSON.stringify([{ topicTitle: "Synonym", topicSlug: "ssc-synonym", questionText: "Synonym of Lucid?", options: ["Clear", "Vague", "Dark", "Slow"], correctIndex: 0, explanation: "Lucid means clear and easy to understand.", examTag: "SSC CGL 2026", difficulty: "easy" }], null, 2))} style={{ padding: "0.4rem 0.75rem", borderRadius: "0.45rem", background: "#1e293b", border: "1px solid #334155", color: "#c4b5fd", fontSize: "0.75rem", fontWeight: 700, cursor: "pointer" }}>Load Sample JSON</button>
        </div>
        <textarea rows={4} value={bulkJson} onChange={(e) => setBulkJson(e.target.value)} placeholder='[{"topicTitle":"Synonym","questionText":"...","options":["A","B","C","D"],"correctIndex":0,"explanation":"..."}]' style={{ ...inp, fontFamily: "monospace", fontSize: "0.76rem" }} />
        <button type="button" disabled={!bulkJson.trim() || saving} onClick={handleBulk} style={{ justifySelf: "start", padding: "0.55rem 1rem", borderRadius: "0.5rem", background: "#059669", border: "none", color: "#fff", fontWeight: 800, fontSize: "0.8rem", cursor: "pointer" }}>Import Questions</button>
      </div>

      <div style={card}>
        <h3 style={{ fontSize: "0.95rem", fontWeight: 800, margin: 0 }}>Custom Questions in Cloudflare D1 ({items.length})</h3>
        {loading ? <div style={{ color: "#94a3b8", fontSize: "0.82rem" }}>Loading...</div> : items.length === 0 ? <div style={{ color: "#94a3b8", fontSize: "0.82rem" }}>No custom questions yet. Add above — they appear directly inside /english 5-Question Quiz!</div> : items.map((q) => (
          <div key={q.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.75rem", padding: "0.75rem", borderRadius: "0.6rem", background: "#020617", border: "1px solid #1e293b" }}>
            <div>
              <div style={{ fontSize: "0.85rem", fontWeight: 800 }}>{q.questionText}</div>
              <div style={{ fontSize: "0.74rem", color: "#94a3b8", marginTop: "0.2rem" }}>{q.topicTitle} · Ans: <strong>{["A", "B", "C", "D"][q.correctIndex]}</strong> ({q.options[q.correctIndex]}) · {q.isPublished === false ? "Draft" : "Live"}</div>
            </div>
            <div style={{ display: "flex", gap: "0.35rem", flexShrink: 0 }}>
              <button type="button" onClick={() => { setEditingId(q.id); setTopicTitle(q.topicTitle); setTopicSlug(q.topicSlug); setQText(q.questionText); setOptA(q.options[0]); setOptB(q.options[1]); setOptC(q.options[2]); setOptD(q.options[3]); setCorrectIndex(q.correctIndex as 0 | 1 | 2 | 3); setExplanation(q.explanation); setExamTag(q.examTag); setDifficulty(q.difficulty); setPublished(q.isPublished !== false); window.scrollTo({ top: 0, behavior: "smooth" }); }} style={{ background: "#1e293b", border: "1px solid #334155", color: "#93c5fd", padding: "0.35rem 0.55rem", borderRadius: "0.45rem", cursor: "pointer" }}><Edit3 className="h-3.5 w-3.5" /></button>
              <button type="button" onClick={() => handleDelete(q.id)} style={{ background: "#1e293b", border: "1px solid #334155", color: "#fca5a5", padding: "0.35rem 0.55rem", borderRadius: "0.45rem", cursor: "pointer" }}><Trash2 className="h-3.5 w-3.5" /></button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function EnglishListsPanel() {
  const [listType, setListType] = useState<EnglishListType>("idioms");
  const [items, setItems] = useState<EnglishListItemRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [jsonInput, setJsonInput] = useState("");

  async function load(type = listType) {
    setLoading(true);
    try {
      const res = await fetch(`/api/english-studio/lists?admin=1&type=${type}`);
      const j = await res.json();
      if (j?.success) setItems(j.items || []);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { load(listType); }, [listType]);

  function getSamplePayload() {
    if (listType === "idioms") return [{ idiom: "Burn the midnight oil", category: "Situations", meaning: "Study or work late at night", hindi: "देर रात तक मेहनत करना", example: "She burned the midnight oil before CGL Mains.", examTag: "SSC CGL" }];
    if (listType === "ows") return [{ term: "Altruist", category: "People", meaning: "One who works selflessly for others", hindi: "परोपकारी", examTag: "SSC CGL" }];
    if (listType === "phrasal") return [{ verb: "Call off", root: "Call", meaning: "Cancel", hindi: "रद्द करना", example: "The match was called off due to rain." }];
    if (listType === "pairs") return [{ wordA: "Affect", meaningA: "Verb: to influence", hindiA: "प्रभावित करना", wordB: "Effect", meaningB: "Noun: result", hindiB: "प्रभाव / परिणाम", example: "Lack of sleep affects focus; the effect shows in mock scores." }];
    return [{ title: "Hardly ... when", rule: "Use 'when' (not 'than') after Hardly/Scarcely.", wrong: "Hardly had he arrived than the bell rang.", right: "Hardly had he arrived when the bell rang.", hindiTip: "Hardly/Scarcely → when, No sooner → than", blogSlug: "english-conjunctions-rules" }];
  }

  async function seedBuiltInDefaults() {
    if (!confirm("Copy built-in Idioms, OWS, Phrasal Verbs, Confusing Pairs & Grammar Traps into Cloudflare D1 so you can edit them?")) return;
    setSaving(true);
    try {
      const all: Array<{ listType: EnglishListType; title: string; payload: Record<string, unknown>; sortOrder: number }> = [
        ...IDIOMS_LIST.map((x, i) => ({ listType: "idioms" as const, title: x.idiom, payload: x as unknown as Record<string, unknown>, sortOrder: i })),
        ...OWS_LIST.map((x, i) => ({ listType: "ows" as const, title: x.term, payload: x as unknown as Record<string, unknown>, sortOrder: i })),
        ...PHRASAL_VERBS_LIST.map((x, i) => ({ listType: "phrasal" as const, title: x.verb, payload: x as unknown as Record<string, unknown>, sortOrder: i })),
        ...CONFUSING_PAIRS_LIST.map((x, i) => ({ listType: "pairs" as const, title: `${x.wordA} vs ${x.wordB}`, payload: x as unknown as Record<string, unknown>, sortOrder: i })),
        ...GRAMMAR_RULES_DAILY.map((x, i) => ({ listType: "rules" as const, title: x.title, payload: x as unknown as Record<string, unknown>, sortOrder: i })),
      ];
      const res = await fetch("/api/english-studio/lists", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: all }),
      });
      const j = await res.json();
      if (res.ok && j.success) {
        toast.success(`Seeded ${j.upserted} reference list items to Cloudflare D1!`);
        await load(listType);
      } else toast.error(j.error || "Seed failed");
    } finally {
      setSaving(false);
    }
  }

  async function importJson() {
    try {
      const parsed = JSON.parse(jsonInput);
      const arr = Array.isArray(parsed) ? parsed : [parsed];
      const wrapped = arr.map((p, idx) => ({ listType, payload: p, sortOrder: idx }));
      setSaving(true);
      const res = await fetch("/api/english-studio/lists", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: wrapped }),
      });
      const j = await res.json();
      if (res.ok && j.success) {
        toast.success(`Saved ${j.upserted} ${listType} items to D1!`);
        setJsonInput("");
        await load(listType);
      } else toast.error(j.error || "Import failed");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Invalid JSON");
    } finally {
      setSaving(false);
    }
  }

  async function del(id: string) {
    if (!confirm("Delete this item?")) return;
    const res = await fetch(`/api/english-studio/lists?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (res.ok) { toast.success("Deleted"); load(listType); }
  }

  return (
    <div style={{ display: "grid", gap: "1.25rem" }}>
      <div style={card}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
          <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap" }}>
            {(["idioms", "ows", "phrasal", "pairs", "rules"] as EnglishListType[]).map((t) => (
              <button key={t} type="button" onClick={() => setListType(t)} style={{ padding: "0.48rem 0.9rem", borderRadius: "0.5rem", border: listType === t ? "1px solid #6366f1" : "1px solid #334155", background: listType === t ? "#4f46e5" : "#020617", color: "#fff", fontSize: "0.78rem", fontWeight: 700, cursor: "pointer", textTransform: "uppercase" }}>
                {t}
              </button>
            ))}
          </div>
          <button type="button" disabled={saving} onClick={seedBuiltInDefaults} style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem", padding: "0.48rem 0.85rem", borderRadius: "0.5rem", background: "#7c2d12", border: "1px solid #ea580c", color: "#fed7aa", fontSize: "0.76rem", fontWeight: 800, cursor: "pointer" }}>
            <Database className="h-3.5 w-3.5" /> Seed Built-in Defaults to D1
          </button>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontSize: "0.8rem", color: "#94a3b8" }}>Add / Bulk Import <strong>{listType.toUpperCase()}</strong> via JSON</span>
          <button type="button" onClick={() => setJsonInput(JSON.stringify(getSamplePayload(), null, 2))} style={{ padding: "0.35rem 0.7rem", borderRadius: "0.45rem", background: "#1e293b", border: "1px solid #334155", color: "#c4b5fd", fontSize: "0.75rem", fontWeight: 700, cursor: "pointer" }}>Load Sample JSON</button>
        </div>
        <textarea rows={5} value={jsonInput} onChange={(e) => setJsonInput(e.target.value)} placeholder="Paste JSON object or array..." style={{ ...inp, fontFamily: "monospace", fontSize: "0.76rem" }} />
        <button type="button" disabled={!jsonInput.trim() || saving} onClick={importJson} style={{ justifySelf: "start", display: "inline-flex", alignItems: "center", gap: "0.35rem", padding: "0.58rem 1.1rem", borderRadius: "0.55rem", background: "#059669", border: "none", color: "#fff", fontWeight: 800, fontSize: "0.82rem", cursor: "pointer" }}>
          <ListChecks className="h-4 w-4" /> Save to Cloudflare D1
        </button>
      </div>

      <div style={card}>
        <h3 style={{ fontSize: "0.95rem", fontWeight: 800, margin: 0 }}>{listType.toUpperCase()} in Cloudflare D1 ({items.length})</h3>
        {loading ? <div style={{ color: "#94a3b8", fontSize: "0.82rem" }}>Loading...</div> : items.length === 0 ? <div style={{ color: "#94a3b8", fontSize: "0.82rem" }}>Using built-in defaults on /english right now. Click &ldquo;Seed Built-in Defaults to D1&rdquo; or add JSON above to override.</div> : (
          <div style={{ display: "grid", gap: "0.5rem" }}>
            {items.map((it) => (
              <div key={it.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.75rem", padding: "0.65rem 0.85rem", borderRadius: "0.55rem", background: "#020617", border: "1px solid #1e293b", fontSize: "0.82rem" }}>
                <div>
                  <strong>{it.title}</strong>
                  <div style={{ fontSize: "0.73rem", color: "#94a3b8" }}>{String((it.payload as Record<string, unknown>)?.hindi || (it.payload as Record<string, unknown>)?.hindiTip || (it.payload as Record<string, unknown>)?.meaning || "")}</div>
                </div>
                <button type="button" onClick={() => del(it.id)} style={{ background: "#1e293b", border: "1px solid #334155", color: "#fca5a5", padding: "0.35rem 0.55rem", borderRadius: "0.45rem", cursor: "pointer" }}><Trash2 className="h-3.5 w-3.5" /></button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
