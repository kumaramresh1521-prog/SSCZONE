"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import {
  Languages,
  Plus,
  Trash2,
  Edit3,
  Save,
  ExternalLink,
  BookOpen,
  Upload,
  CheckCircle2,
  X,
  Database,
  Search,
  Download,
  Image as ImageIcon,
  ArrowLeft,
  ArrowRight,
  FileSpreadsheet,
  Sliders,
  HelpCircle,
  ListChecks,
} from "lucide-react";
import { getWordSlug, type EditorialPassage, type VocabWord } from "@/lib/english-studio-data";
import type { DictionaryWordRecord, EditorialPassageRecord } from "@/lib/english-cf-client";
import {
  CustomQuestionsPanel,
  EnglishListsPanel,
  UiControlsPanel,
} from "@/components/AdminEnglishControlsTabs";

const SAMPLE_CSV = `word,pos,pronunciationHi,ipa,hindiMeaning,definition,hinglishTrick,synonyms,antonyms,examTag,category,dayGroup,usageNote,wordFamily,ex1En,ex1Hi,ex2En,ex2Hi
Alacrity,Noun,अलैक्रिटी,/əˈlækrəti/,"तत्परता, उत्साह",Brisk and cheerful readiness.,"All-clear hote hi 'alacrity' (josh) se kaam shuru!","Eagerness|Promptness|Readiness","Apathy|Reluctance","SSC CGL / CHSL",daily,0,"Used with verbs like accept, respond, or agree.","Alacritous (Adj)","She accepted the challenging assignment with alacrity.","उसने चुनौतीपूर्ण कार्य को बड़ी तत्परता से स्वीकार किया।","The team responded with alacrity after the schedule changed.","समय बदलने के बाद टीम ने तुरंत उत्साह से प्रतिक्रिया दी।"
Mitigate,Verb,मिटिगेट,/ˈmɪtɪɡeɪt/,"कम करना, हल्का करना",Make less severe or painful.,"Mitti daal ke anger ko 'mitigate' (shant) kar diya.","Alleviate|Reduce|Lessen","Aggravate|Intensify","SSC CPO / IBPS",editorial,0,"Common in RC passages about disasters, risks, and losses.","Mitigation (Noun)|Mitigating (Adj)","Tree cover helps mitigate urban heat waves.","पेड़ों का आवरण शहरी लू के असर को कम करने में मदद करता है।","",""`;

const SAMPLE_JSON = JSON.stringify(
  {
    words: [
      {
        word: "Alacrity",
        pos: "Noun",
        pronunciationHi: "अलैक्रिटी",
        ipa: "/əˈlækrəti/",
        hindiMeaning: "तत्परता, उत्साह",
        definition: "Brisk and cheerful readiness.",
        hinglishTrick: "All-clear hote hi alacrity se start karo!",
        synonyms: ["Eagerness", "Promptness", "Readiness"],
        antonyms: ["Apathy", "Reluctance"],
        examTag: "SSC CGL / CHSL",
        category: "daily",
        dayGroup: 0,
        isPublished: true,
        examplesBilingual: [
          {
            en: "She accepted the offer with alacrity.",
            hi: "उसने प्रस्ताव को बड़ी तत्परता से स्वीकार किया।",
          },
        ],
      },
    ],
  },
  null,
  2
);

function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      out.push(cur);
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out.map((s) => s.trim());
}

function splitList(raw?: string): string[] {
  if (!raw) return [];
  return raw
    .split(/[|;]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function parseBulkInput(rawText: string): {
  words: Array<Partial<DictionaryWordRecord>>;
  passages: Array<Partial<EditorialPassageRecord>>;
  format: "json" | "csv" | "empty";
  error?: string;
} {
  const text = rawText.trim();
  if (!text) return { words: [], passages: [], format: "empty" };

  if (text.startsWith("{") || text.startsWith("[")) {
    try {
      const parsed = JSON.parse(text);
      if (Array.isArray(parsed)) {
        return { words: parsed, passages: [], format: "json" };
      }
      return {
        words: Array.isArray(parsed.words) ? parsed.words : Array.isArray(parsed.customWords) ? parsed.customWords : [],
        passages: Array.isArray(parsed.passages) ? parsed.passages : Array.isArray(parsed.customPassages) ? parsed.customPassages : [],
        format: "json",
      };
    } catch (err) {
      return {
        words: [],
        passages: [],
        format: "json",
        error: err instanceof Error ? err.message : "Invalid JSON",
      };
    }
  }

  // CSV parsing
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) {
    return { words: [], passages: [], format: "csv", error: "CSV needs a header row and at least 1 data row." };
  }
  const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase().trim());
  const wordIdx = headers.indexOf("word");
  if (wordIdx === -1) {
    return { words: [], passages: [], format: "csv", error: "CSV header must include a 'word' column." };
  }

  const get = (cells: string[], ...keys: string[]) => {
    for (const k of keys) {
      const i = headers.indexOf(k.toLowerCase());
      if (i !== -1 && cells[i]) return cells[i];
    }
    return "";
  };

  const words: Array<Partial<DictionaryWordRecord>> = [];
  for (let r = 1; r < lines.length; r++) {
    const cells = parseCsvLine(lines[r]);
    const word = get(cells, "word");
    if (!word) continue;
    const ex1En = get(cells, "ex1en", "example");
    const ex1Hi = get(cells, "ex1hi");
    const ex2En = get(cells, "ex2en");
    const ex2Hi = get(cells, "ex2hi");
    const ex3En = get(cells, "ex3en");
    const ex3Hi = get(cells, "ex3hi");
    const examplesBilingual = [
      ex1En ? { en: ex1En, hi: ex1Hi } : null,
      ex2En ? { en: ex2En, hi: ex2Hi } : null,
      ex3En ? { en: ex3En, hi: ex3Hi } : null,
    ].filter(Boolean) as Array<{ en: string; hi: string }>;

    const posRaw = get(cells, "pos").toLowerCase();
    const pos: VocabWord["pos"] = posRaw.startsWith("v")
      ? "Verb"
      : posRaw.startsWith("adj")
      ? "Adjective"
      : posRaw.startsWith("adv")
      ? "Adverb"
      : "Noun";

    words.push({
      word,
      slug: get(cells, "slug") || getWordSlug(word),
      pos,
      pronunciationHi: get(cells, "pronunciationhi", "pronunciation_hi", "pronunciation"),
      ipa: get(cells, "ipa"),
      hindiMeaning: get(cells, "hindimeaning", "hindi_meaning", "hindi"),
      definition: get(cells, "definition", "meaning"),
      hinglishTrick: get(cells, "hinglishtrick", "hinglish_trick", "trick"),
      synonyms: splitList(get(cells, "synonyms")),
      antonyms: splitList(get(cells, "antonyms")),
      examTag: get(cells, "examtag", "exam_tag", "exam") || "SSC CGL / CHSL",
      category: (get(cells, "category") || "daily").toLowerCase(),
      dayGroup: parseInt(get(cells, "daygroup", "day_group") || "0", 10) || 0,
      imageUrl: get(cells, "imageurl", "image_url") || undefined,
      usageNote: get(cells, "usagenote", "usage_note"),
      wordFamily: splitList(get(cells, "wordfamily", "word_family")),
      example: ex1En,
      examplesBilingual,
      isPublished: get(cells, "ispublished", "is_published").toLowerCase() !== "false",
    });
  }

  return { words, passages: [], format: "csv" };
}

export default function AdminEnglishStudioPage() {
  const [activeTab, setActiveTab] = useState<"ui" | "words" | "passages" | "questions" | "lists" | "bulk">("ui");
  const [words, setWords] = useState<DictionaryWordRecord[]>([]);
  const [passages, setPassages] = useState<EditorialPassageRecord[]>([]);
  const [totalWords, setTotalWords] = useState(0);
  const [totalPassages, setTotalPassages] = useState(0);
  const [source, setSource] = useState<"cloudflare-d1" | "fallback">("cloudflare-d1");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchQ, setSearchQ] = useState("");
  const [filterCat, setFilterCat] = useState("all");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  // Word form state
  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [wWord, setWWord] = useState("");
  const [wPos, setWPos] = useState<VocabWord["pos"]>("Adjective");
  const [wPronHi, setWPronHi] = useState("");
  const [wIpa, setWIpa] = useState("");
  const [wHindi, setWHindi] = useState("");
  const [wDef, setWDef] = useState("");
  const [wTrick, setWTrick] = useState("");
  const [wSyns, setWSyns] = useState("");
  const [wAnts, setWAnts] = useState("");
  const [wImage, setWImage] = useState("");
  const [wExamTag, setWExamTag] = useState("SSC CGL / CHSL");
  const [wCategory, setWCategory] = useState("daily");
  const [wDayGroup, setWDayGroup] = useState(0);
  const [wPublished, setWPublished] = useState(true);
  const [wUsage, setWUsage] = useState("");
  const [wFamily, setWFamily] = useState("");
  const [wEx1En, setWEx1En] = useState("");
  const [wEx1Hi, setWEx1Hi] = useState("");
  const [wEx2En, setWEx2En] = useState("");
  const [wEx2Hi, setWEx2Hi] = useState("");

  // Passage form state
  const [editingPassageId, setEditingPassageId] = useState<string | null>(null);
  const [pTitle, setPTitle] = useState("");
  const [pCat, setPCat] = useState<EditorialPassage["category"]>("Economy & Tech");
  const [pLevel, setPLevel] = useState<EditorialPassage["level"]>("Moderate");
  const [pExamFit, setPExamFit] = useState("SSC CGL Tier 2 · IBPS PO");
  const [pReadTime, setPReadTime] = useState("3 min read");
  const [pParagraphs, setPParagraphs] = useState("");
  const [pHindiSummary, setPHindiSummary] = useState("");
  const [pVocabJson, setPVocabJson] = useState("[]");
  const [pQuestionsJson, setPQuestionsJson] = useState("[]");
  const [pPublished, setPPublished] = useState(true);

  // Bulk import state
  const [bulkText, setBulkText] = useState("");
  const [bulkProgress, setBulkProgress] = useState("");

  useEffect(() => {
    loadData(1, searchQ, filterCat);
  }, []);

  async function loadData(nextPage = page, nextQ = searchQ, nextCat = filterCat) {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        admin: "1",
        page: String(nextPage),
        limit: "25",
      });
      if (nextQ.trim()) qs.set("q", nextQ.trim());
      if (nextCat !== "all") qs.set("category", nextCat);

      const res = await fetch(`/api/english-studio?${qs.toString()}`);
      const json = await res.json();
      if (res.ok && json.success) {
        setWords(json.words || []);
        setPassages(json.passages || []);
        setTotalWords(Number(json.totalWords || 0));
        setTotalPassages(Number(json.totalPassages || 0));
        setPage(Number(json.page || 1));
        setTotalPages(Number(json.totalPages || 1));
        setSource(json.source || "cloudflare-d1");
      } else {
        toast.error(json.error || "Check admin login to load English & Dictionary CMS");
      }
    } catch {
      toast.error("Failed to reach Cloudflare English API");
    } finally {
      setLoading(false);
    }
  }

  function resetWordForm() {
    setEditingSlug(null);
    setWWord("");
    setWPos("Adjective");
    setWPronHi("");
    setWIpa("");
    setWHindi("");
    setWDef("");
    setWTrick("");
    setWSyns("");
    setWAnts("");
    setWImage("");
    setWExamTag("SSC CGL / CHSL");
    setWCategory("daily");
    setWDayGroup(0);
    setWPublished(true);
    setWUsage("");
    setWFamily("");
    setWEx1En("");
    setWEx1Hi("");
    setWEx2En("");
    setWEx2Hi("");
  }

  function startEditWord(w: DictionaryWordRecord) {
    setEditingSlug(w.slug);
    setWWord(w.word);
    setWPos(w.pos);
    setWPronHi(w.pronunciationHi || "");
    setWIpa(w.ipa || "");
    setWHindi(w.hindiMeaning || "");
    setWDef(w.definition || "");
    setWTrick(w.hinglishTrick || "");
    setWSyns((w.synonyms || []).join(", "));
    setWAnts((w.antonyms || []).join(", "));
    setWImage(w.imageUrl || "");
    setWExamTag(w.examTag || "SSC CGL / CHSL");
    setWCategory(w.category || "daily");
    setWDayGroup(w.dayGroup || 0);
    setWPublished(w.isPublished !== false);
    setWUsage(w.usageNote || "");
    setWFamily((w.wordFamily || []).join(", "));
    setWEx1En(w.examplesBilingual?.[0]?.en || w.example || "");
    setWEx1Hi(w.examplesBilingual?.[0]?.hi || "");
    setWEx2En(w.examplesBilingual?.[1]?.en || "");
    setWEx2Hi(w.examplesBilingual?.[1]?.hi || "");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleUploadImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("slug", wWord || "vocab");
      const res = await fetch("/api/english-studio/upload-image", { method: "POST", body: fd });
      const data = await res.json();
      if (res.ok && data.success && data.url) {
        setWImage(data.url);
        toast.success("Uploaded to Cloudflare R2!");
      } else {
        toast.error(data.error || "R2 upload failed");
      }
    } catch {
      toast.error("Upload error");
    } finally {
      setUploadingImage(false);
      e.target.value = "";
    }
  }

  async function handleSaveWord(e: React.FormEvent) {
    e.preventDefault();
    if (!wWord.trim() || !wHindi.trim() || !wDef.trim()) {
      toast.error("Word, Hindi meaning, and Definition are required.");
      return;
    }
    const slug = editingSlug || getWordSlug(wWord);
    const examples = [
      wEx1En.trim() ? { en: wEx1En.trim(), hi: wEx1Hi.trim() } : null,
      wEx2En.trim() ? { en: wEx2En.trim(), hi: wEx2Hi.trim() } : null,
    ].filter(Boolean) as Array<{ en: string; hi: string }>;

    setSaving(true);
    try {
      const res = await fetch("/api/english-studio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "word",
          data: {
            id: `w-${slug}`,
            slug,
            word: wWord.trim(),
            pos: wPos,
            pronunciationHi: wPronHi.trim(),
            ipa: wIpa.trim(),
            hindiMeaning: wHindi.trim(),
            definition: wDef.trim(),
            hinglishTrick: wTrick.trim(),
            synonyms: wSyns.split(",").map((s) => s.trim()).filter(Boolean),
            antonyms: wAnts.split(",").map((s) => s.trim()).filter(Boolean),
            imageUrl: wImage.trim(),
            examTag: wExamTag.trim() || "SSC CGL / CHSL",
            category: wCategory,
            dayGroup: Number(wDayGroup) || 0,
            isPublished: wPublished,
            usageNote: wUsage.trim(),
            wordFamily: wFamily.split(",").map((s) => s.trim()).filter(Boolean),
            example: examples[0]?.en || "",
            examplesBilingual: examples,
          },
        }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        toast.success(`"${wWord.trim()}" saved to Cloudflare D1!`);
        resetWordForm();
        await loadData(page, searchQ, filterCat);
      } else {
        toast.error(json.error || "Save failed");
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteWord(slug: string, label: string) {
    if (!confirm(`Delete "${label}" from Cloudflare D1?`)) return;
    try {
      const res = await fetch(`/api/english-studio?type=word&slug=${encodeURIComponent(slug)}`, { method: "DELETE" });
      const json = await res.json();
      if (res.ok && json.success) {
        toast.success(`Deleted "${label}"`);
        await loadData(page, searchQ, filterCat);
      } else {
        toast.error(json.error || "Delete failed");
      }
    } catch {
      toast.error("Network error");
    }
  }

  function resetPassageForm() {
    setEditingPassageId(null);
    setPTitle("");
    setPCat("Economy & Tech");
    setPLevel("Moderate");
    setPExamFit("SSC CGL Tier 2 · IBPS PO");
    setPReadTime("3 min read");
    setPParagraphs("");
    setPHindiSummary("");
    setPVocabJson("[]");
    setPQuestionsJson("[]");
    setPPublished(true);
  }

  function startEditPassage(p: EditorialPassageRecord) {
    setEditingPassageId(p.id);
    setPTitle(p.title);
    setPCat(p.category);
    setPLevel(p.level);
    setPExamFit(p.examFit);
    setPReadTime(p.readTime);
    setPParagraphs((p.paragraphs || []).join("\n\n"));
    setPHindiSummary(p.hindiSummary || "");
    setPVocabJson(JSON.stringify(p.vocabWords || [], null, 2));
    setPQuestionsJson(JSON.stringify(p.questions || [], null, 2));
    setPPublished(p.isPublished !== false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleSavePassage(e: React.FormEvent) {
    e.preventDefault();
    if (!pTitle.trim() || !pParagraphs.trim()) {
      toast.error("Title and at least one paragraph are required.");
      return;
    }
    let vocabWords = [];
    let questions = [];
    try {
      vocabWords = JSON.parse(pVocabJson || "[]");
      questions = JSON.parse(pQuestionsJson || "[]");
    } catch {
      toast.error("Vocab / Questions JSON is invalid.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/english-studio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "passage",
          data: {
            id: editingPassageId || `ed-${getWordSlug(pTitle).slice(0, 48)}`,
            title: pTitle.trim(),
            category: pCat,
            level: pLevel,
            examFit: pExamFit.trim(),
            readTime: pReadTime.trim(),
            sourceLabel: "SSCZone Editorial",
            paragraphs: pParagraphs.split(/\n{2,}/).map((s) => s.trim()).filter(Boolean),
            hindiSummary: pHindiSummary.trim(),
            vocabWords,
            questions,
            isPublished: pPublished,
          },
        }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        toast.success("Passage saved to Cloudflare D1!");
        resetPassageForm();
        await loadData(page, searchQ, filterCat);
      } else {
        toast.error(json.error || "Save failed");
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDeletePassage(id: string, title: string) {
    if (!confirm(`Delete passage "${title}"?`)) return;
    const res = await fetch(`/api/english-studio?type=passage&id=${encodeURIComponent(id)}`, { method: "DELETE" });
    const json = await res.json();
    if (res.ok && json.success) {
      toast.success("Passage deleted");
      await loadData(page, searchQ, filterCat);
    } else {
      toast.error(json.error || "Delete failed");
    }
  }

  const parsedBulk = parseBulkInput(bulkText);

  function downloadSampleCsv() {
    const blob = new Blob([SAMPLE_CSV], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "ssczone-dictionary-template.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleBulkFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const txt = await file.text();
    setBulkText(txt);
    toast.success(`Loaded ${file.name}`);
    e.target.value = "";
  }

  async function handleBulkImport() {
    if (parsedBulk.error) {
      toast.error(parsedBulk.error);
      return;
    }
    if (parsedBulk.words.length === 0 && parsedBulk.passages.length === 0) {
      toast.error("Nothing valid to import yet.");
      return;
    }
    setSaving(true);
    setBulkProgress("Uploading batches to Cloudflare D1...");
    try {
      const res = await fetch("/api/english-studio/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          words: parsedBulk.words,
          passages: parsedBulk.passages,
        }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        const wMsg = json.words ? `${json.words.upserted} words (${json.words.batches} batch)` : "";
        const pMsg = json.passages ? `${json.passages.upserted} passages` : "";
        toast.success(`Synced to Cloudflare D1: ${[wMsg, pMsg].filter(Boolean).join(", ")}!`);
        setBulkText("");
        setBulkProgress("");
        await loadData(1, searchQ, filterCat);
      } else {
        toast.error(json.error || "Bulk import failed");
        setBulkProgress("");
      }
    } catch {
      toast.error("Network error during bulk import");
      setBulkProgress("");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div style={{ maxWidth: "1200px", margin: "0 auto", padding: "1.5rem 1rem 4rem" }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "1rem", marginBottom: "1.5rem" }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.35rem" }}>
            <Languages className="h-6 w-6 text-indigo-400" />
            <h1 style={{ fontSize: "1.5rem", fontWeight: 900, margin: 0 }}>English &amp; Dictionary CMS</h1>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.35rem",
                padding: "0.2rem 0.65rem",
                borderRadius: "999px",
                background: source === "cloudflare-d1" ? "rgba(249,115,22,0.18)" : "rgba(234,179,8,0.18)",
                border: source === "cloudflare-d1" ? "1px solid rgba(251,146,60,0.45)" : "1px solid rgba(250,204,21,0.45)",
                color: source === "cloudflare-d1" ? "#fdba74" : "#fde047",
                fontSize: "0.7rem",
                fontWeight: 800,
              }}
            >
              <Database className="h-3 w-3" />
              {source === "cloudflare-d1" ? "Cloudflare D1 + R2 Live" : "Offline Fallback"}
            </span>
          </div>
          <p style={{ color: "#94a3b8", fontSize: "0.85rem", margin: 0 }}>
            <strong>{totalWords.toLocaleString("en-IN")}</strong> dictionary words ·{" "}
            <strong>{totalPassages}</strong> editorial &amp; RC passages — Supabase untouched.
          </p>
        </div>

        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
          <Link href="/english" target="_blank" style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem", padding: "0.55rem 0.9rem", borderRadius: "0.6rem", background: "#1e293b", color: "#e2e8f0", border: "1px solid #334155", fontSize: "0.8rem", fontWeight: 700, textDecoration: "none" }}>
            <ExternalLink className="h-3.5 w-3.5" /> Open English
          </Link>
          <Link href="/english/dictionary" target="_blank" style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem", padding: "0.55rem 0.9rem", borderRadius: "0.6rem", background: "#312e81", color: "#fff", border: "1px solid #4f46e5", fontSize: "0.8rem", fontWeight: 700, textDecoration: "none" }}>
            <BookOpen className="h-3.5 w-3.5" /> A–Z Dictionary
          </Link>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: "0.5rem", marginBottom: "1.25rem", flexWrap: "wrap" }}>
        {[
          { id: "ui" as const, label: "Page UI & Controls", icon: Sliders },
          { id: "words" as const, label: `Dictionary (${totalWords})`, icon: Languages },
          { id: "passages" as const, label: `Editorial & RC (${totalPassages})`, icon: BookOpen },
          { id: "questions" as const, label: "Questions & Quiz", icon: HelpCircle },
          { id: "lists" as const, label: "Idioms / OWS / Rules", icon: ListChecks },
          { id: "bulk" as const, label: "Bulk CSV / JSON", icon: Upload },
        ].map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.45rem",
                padding: "0.65rem 1rem",
                borderRadius: "0.65rem",
                border: active ? "1px solid #6366f1" : "1px solid #334155",
                background: active ? "#4f46e5" : "#0f172a",
                color: active ? "#fff" : "#cbd5e1",
                fontWeight: 700,
                fontSize: "0.85rem",
                cursor: "pointer",
              }}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {activeTab === "ui" && <UiControlsPanel />}
      {activeTab === "questions" && <CustomQuestionsPanel />}
      {activeTab === "lists" && <EnglishListsPanel />}

      {/* TAB 1: WORDS */}
      {activeTab === "words" && (
        <div style={{ display: "grid", gap: "1.5rem" }}>
          <form onSubmit={handleSaveWord} style={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: "0.9rem", padding: "1.25rem", display: "grid", gap: "0.9rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h2 style={{ fontSize: "1rem", fontWeight: 800, margin: 0, display: "flex", alignItems: "center", gap: "0.4rem" }}>
                <Plus className="h-4 w-4 text-indigo-400" />
                {editingSlug ? `Edit Word: ${editingSlug}` : "Add New Dictionary Word"}
              </h2>
              {editingSlug && (
                <button type="button" onClick={resetWordForm} style={{ background: "none", border: "none", color: "#94a3b8", cursor: "pointer", display: "inline-flex", alignItems: "center", gap: "0.25rem", fontSize: "0.8rem" }}>
                  <X className="h-4 w-4" /> Cancel Edit
                </button>
              )}
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "0.75rem" }}>
              <input value={wWord} onChange={(e) => setWWord(e.target.value)} placeholder="Word (e.g. Ubiquitous) *" style={inp} required />
              <select value={wPos} onChange={(e) => setWPos(e.target.value as VocabWord["pos"])} style={inp}>
                <option value="Noun">Noun</option>
                <option value="Verb">Verb</option>
                <option value="Adjective">Adjective</option>
                <option value="Adverb">Adverb</option>
              </select>
              <input value={wPronHi} onChange={(e) => setWPronHi(e.target.value)} placeholder="Devanagari (e.g. यूबिक्विटस)" style={inp} />
              <input value={wIpa} onChange={(e) => setWIpa(e.target.value)} placeholder="IPA (e.g. /juːˈbɪkwɪtəs/)" style={inp} />
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "0.75rem" }}>
              <input value={wHindi} onChange={(e) => setWHindi(e.target.value)} placeholder="Hindi Meaning *" style={inp} required />
              <input value={wDef} onChange={(e) => setWDef(e.target.value)} placeholder="English Definition *" style={inp} required />
            </div>

            <input value={wTrick} onChange={(e) => setWTrick(e.target.value)} placeholder="Hinglish Memory Trick" style={inp} />

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "0.75rem" }}>
              <input value={wSyns} onChange={(e) => setWSyns(e.target.value)} placeholder="Synonyms (comma separated)" style={inp} />
              <input value={wAnts} onChange={(e) => setWAnts(e.target.value)} placeholder="Antonyms (comma separated)" style={inp} />
              <input value={wFamily} onChange={(e) => setWFamily(e.target.value)} placeholder="Word Family (comma separated)" style={inp} />
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "0.75rem" }}>
              <input value={wExamTag} onChange={(e) => setWExamTag(e.target.value)} placeholder="Exam Tag" style={inp} />
              <select value={wCategory} onChange={(e) => setWCategory(e.target.value)} style={inp}>
                <option value="daily">Daily Vocab</option>
                <option value="editorial">Editorial</option>
                <option value="pyq">PYQ Repeat</option>
                <option value="root">Root Words</option>
                <option value="ows">OWS</option>
                <option value="idiom">Idiom</option>
              </select>
              <input type="number" min={0} max={365} value={wDayGroup} onChange={(e) => setWDayGroup(Number(e.target.value))} placeholder="Day Group (0 = Today)" style={inp} />
              <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.85rem", color: "#cbd5e1" }}>
                <input type="checkbox" checked={wPublished} onChange={(e) => setWPublished(e.target.checked)} />
                Published (visible &amp; indexed)
              </label>
            </div>

            {/* R2 Image Upload */}
            <div style={{ display: "flex", gap: "0.6rem", alignItems: "center", flexWrap: "wrap" }}>
              <input value={wImage} onChange={(e) => setWImage(e.target.value)} placeholder="Image URL (optional — auto OG card if blank)" style={{ ...inp, flex: 1, minWidth: "240px" }} />
              <label style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem", padding: "0.6rem 0.9rem", borderRadius: "0.55rem", background: "#1e293b", border: "1px solid #334155", color: "#e2e8f0", fontSize: "0.8rem", fontWeight: 700, cursor: uploadingImage ? "wait" : "pointer" }}>
                <ImageIcon className="h-4 w-4 text-orange-400" />
                {uploadingImage ? "Uploading..." : "Upload to R2"}
                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleUploadImage} style={{ display: "none" }} disabled={uploadingImage} />
              </label>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "0.75rem" }}>
              <input value={wEx1En} onChange={(e) => setWEx1En(e.target.value)} placeholder="Example 1 (English)" style={inp} />
              <input value={wEx1Hi} onChange={(e) => setWEx1Hi(e.target.value)} placeholder="Example 1 (Hindi)" style={inp} />
              <input value={wEx2En} onChange={(e) => setWEx2En(e.target.value)} placeholder="Example 2 (English)" style={inp} />
              <input value={wEx2Hi} onChange={(e) => setWEx2Hi(e.target.value)} placeholder="Example 2 (Hindi)" style={inp} />
            </div>

            <input value={wUsage} onChange={(e) => setWUsage(e.target.value)} placeholder="Usage Note / Common Trap" style={inp} />

            <div>
              <button type="submit" disabled={saving} style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem", padding: "0.7rem 1.25rem", borderRadius: "0.6rem", background: "#4f46e5", color: "#fff", border: "none", fontWeight: 800, fontSize: "0.85rem", cursor: saving ? "wait" : "pointer" }}>
                <Save className="h-4 w-4" />
                {saving ? "Saving..." : editingSlug ? "Update Word in D1" : "Save Word to D1"}
              </button>
            </div>
          </form>

          {/* Search + Table */}
          <div style={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: "0.9rem", padding: "1.25rem" }}>
            <div style={{ display: "flex", gap: "0.65rem", flexWrap: "wrap", alignItems: "center", marginBottom: "1rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", background: "#020617", border: "1px solid #334155", borderRadius: "0.55rem", padding: "0 0.75rem", flex: 1, minWidth: "220px" }}>
                <Search className="h-4 w-4 text-slate-400" />
                <input
                  value={searchQ}
                  onChange={(e) => setSearchQ(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") loadData(1, searchQ, filterCat); }}
                  placeholder="Search word, Hindi meaning, synonym..."
                  style={{ width: "100%", background: "transparent", border: "none", color: "#f8fafc", padding: "0.6rem 0", outline: "none", fontSize: "0.85rem" }}
                />
              </div>
              <select value={filterCat} onChange={(e) => { setFilterCat(e.target.value); loadData(1, searchQ, e.target.value); }} style={{ ...inp, width: "auto" }}>
                <option value="all">All Categories</option>
                <option value="daily">Daily</option>
                <option value="editorial">Editorial</option>
                <option value="pyq">PYQ</option>
                <option value="root">Root Words</option>
                <option value="ows">OWS</option>
                <option value="idiom">Idiom</option>
              </select>
              <button type="button" onClick={() => loadData(1, searchQ, filterCat)} style={{ padding: "0.6rem 1rem", borderRadius: "0.55rem", background: "#334155", color: "#fff", border: "none", fontWeight: 700, fontSize: "0.8rem", cursor: "pointer" }}>
                Filter
              </button>
            </div>

            {loading ? (
              <div style={{ padding: "2rem", textAlign: "center", color: "#94a3b8" }}>Loading from Cloudflare D1...</div>
            ) : words.length === 0 ? (
              <div style={{ padding: "2rem", textAlign: "center", color: "#94a3b8" }}>No words found.</div>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.82rem" }}>
                  <thead>
                    <tr style={{ textAlign: "left", color: "#94a3b8", borderBottom: "1px solid #1e293b" }}>
                      <th style={{ padding: "0.6rem" }}>Word</th>
                      <th style={{ padding: "0.6rem" }}>Hindi</th>
                      <th style={{ padding: "0.6rem" }}>Category</th>
                      <th style={{ padding: "0.6rem" }}>Status</th>
                      <th style={{ padding: "0.6rem", textAlign: "right" }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {words.map((w) => (
                      <tr key={w.slug} style={{ borderBottom: "1px solid #1e293b" }}>
                        <td style={{ padding: "0.6rem", fontWeight: 800 }}>
                          <Link href={`/english/dictionary/${w.slug}`} target="_blank" style={{ color: "#e0e7ff", textDecoration: "none" }}>
                            {w.word}
                          </Link>
                          <div style={{ fontSize: "0.72rem", color: "#64748b", fontWeight: 600 }}>{w.pos} · {w.pronunciationHi}</div>
                        </td>
                        <td style={{ padding: "0.6rem", color: "#fde68a" }}>{w.hindiMeaning}</td>
                        <td style={{ padding: "0.6rem", color: "#94a3b8" }}>{w.category || "daily"}</td>
                        <td style={{ padding: "0.6rem" }}>
                          <span style={{ padding: "0.15rem 0.5rem", borderRadius: "999px", fontSize: "0.7rem", fontWeight: 800, background: w.isPublished === false ? "rgba(239,68,68,0.18)" : "rgba(16,185,129,0.18)", color: w.isPublished === false ? "#fca5a5" : "#6ee7b7" }}>
                            {w.isPublished === false ? "Draft" : "Live"}
                          </span>
                        </td>
                        <td style={{ padding: "0.6rem", textAlign: "right", whiteSpace: "nowrap" }}>
                          <button type="button" onClick={() => startEditWord(w)} style={{ background: "#1e293b", border: "1px solid #334155", color: "#93c5fd", padding: "0.35rem 0.55rem", borderRadius: "0.45rem", cursor: "pointer", marginRight: "0.35rem" }} title="Edit">
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button type="button" onClick={() => handleDeleteWord(w.slug, w.word)} style={{ background: "#1e293b", border: "1px solid #334155", color: "#fca5a5", padding: "0.35rem 0.55rem", borderRadius: "0.45rem", cursor: "pointer" }} title="Delete">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {totalPages > 1 && (
              <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: "0.75rem", marginTop: "1rem" }}>
                <button type="button" disabled={page <= 1} onClick={() => loadData(page - 1, searchQ, filterCat)} style={{ padding: "0.45rem 0.85rem", borderRadius: "0.5rem", background: "#1e293b", border: "1px solid #334155", color: "#e2e8f0", cursor: "pointer", opacity: page <= 1 ? 0.4 : 1 }}>
                  <ArrowLeft className="h-3.5 w-3.5" />
                </button>
                <span style={{ fontSize: "0.8rem", color: "#94a3b8" }}>Page {page} / {totalPages}</span>
                <button type="button" disabled={page >= totalPages} onClick={() => loadData(page + 1, searchQ, filterCat)} style={{ padding: "0.45rem 0.85rem", borderRadius: "0.5rem", background: "#1e293b", border: "1px solid #334155", color: "#e2e8f0", cursor: "pointer", opacity: page >= totalPages ? 0.4 : 1 }}>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: PASSAGES */}
      {activeTab === "passages" && (
        <div style={{ display: "grid", gap: "1.5rem" }}>
          <form onSubmit={handleSavePassage} style={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: "0.9rem", padding: "1.25rem", display: "grid", gap: "0.85rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h2 style={{ fontSize: "1rem", fontWeight: 800, margin: 0 }}>{editingPassageId ? `Edit Passage: ${editingPassageId}` : "Add Editorial / RC Passage"}</h2>
              {editingPassageId && <button type="button" onClick={resetPassageForm} style={{ background: "none", border: "none", color: "#94a3b8", cursor: "pointer", fontSize: "0.8rem" }}>Cancel Edit</button>}
            </div>
            <input value={pTitle} onChange={(e) => setPTitle(e.target.value)} placeholder="Passage Title *" style={inp} required />
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "0.75rem" }}>
              <select value={pCat} onChange={(e) => setPCat(e.target.value as EditorialPassage["category"])} style={inp}>
                <option value="Economy & Tech">Economy &amp; Tech</option>
                <option value="Social Editorial">Social Editorial</option>
                <option value="Environment & GK">Environment &amp; GK</option>
                <option value="Banking & Policy">Banking &amp; Policy</option>
              </select>
              <select value={pLevel} onChange={(e) => setPLevel(e.target.value as EditorialPassage["level"])} style={inp}>
                <option value="Easy-Moderate">Easy-Moderate</option>
                <option value="Moderate">Moderate</option>
                <option value="Hard (Mains)">Hard (Mains)</option>
              </select>
              <input value={pExamFit} onChange={(e) => setPExamFit(e.target.value)} placeholder="Exam Fit" style={inp} />
              <input value={pReadTime} onChange={(e) => setPReadTime(e.target.value)} placeholder="3 min read" style={inp} />
            </div>
            <textarea value={pParagraphs} onChange={(e) => setPParagraphs(e.target.value)} rows={6} placeholder="Paragraphs (separate with a blank line) *" style={inp} required />
            <textarea value={pHindiSummary} onChange={(e) => setPHindiSummary(e.target.value)} rows={2} placeholder="Hindi Summary" style={inp} />
            <textarea value={pVocabJson} onChange={(e) => setPVocabJson(e.target.value)} rows={4} placeholder="Inline Vocab JSON array" style={{ ...inp, fontFamily: "monospace", fontSize: "0.78rem" }} />
            <textarea value={pQuestionsJson} onChange={(e) => setPQuestionsJson(e.target.value)} rows={4} placeholder="MCQs JSON array" style={{ ...inp, fontFamily: "monospace", fontSize: "0.78rem" }} />
            <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.85rem", color: "#cbd5e1" }}>
              <input type="checkbox" checked={pPublished} onChange={(e) => setPPublished(e.target.checked)} /> Published
            </label>
            <button type="submit" disabled={saving} style={{ justifySelf: "start", display: "inline-flex", alignItems: "center", gap: "0.4rem", padding: "0.7rem 1.25rem", borderRadius: "0.6rem", background: "#4f46e5", color: "#fff", border: "none", fontWeight: 800, fontSize: "0.85rem", cursor: "pointer" }}>
              <Save className="h-4 w-4" /> {saving ? "Saving..." : "Save Passage to D1"}
            </button>
          </form>

          <div style={{ display: "grid", gap: "0.75rem" }}>
            {passages.map((p) => (
              <div key={p.id} style={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: "0.8rem", padding: "1rem", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "1rem", flexWrap: "wrap" }}>
                <div>
                  <div style={{ fontWeight: 800, fontSize: "0.95rem" }}>{p.title}</div>
                  <div style={{ fontSize: "0.75rem", color: "#94a3b8" }}>{p.category} · {p.level} · {p.questions?.length || 0} Qs · {p.isPublished === false ? "Draft" : "Live"}</div>
                </div>
                <div style={{ display: "flex", gap: "0.4rem" }}>
                  <button type="button" onClick={() => startEditPassage(p)} style={{ background: "#1e293b", border: "1px solid #334155", color: "#93c5fd", padding: "0.4rem 0.65rem", borderRadius: "0.45rem", cursor: "pointer" }}><Edit3 className="h-3.5 w-3.5" /></button>
                  <button type="button" onClick={() => handleDeletePassage(p.id, p.title)} style={{ background: "#1e293b", border: "1px solid #334155", color: "#fca5a5", padding: "0.4rem 0.65rem", borderRadius: "0.45rem", cursor: "pointer" }}><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: BULK CSV / JSON */}
      {activeTab === "bulk" && (
        <div style={{ background: "#0f172a", border: "1px solid #1e293b", borderRadius: "0.9rem", padding: "1.25rem", display: "grid", gap: "1rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "0.75rem" }}>
            <div>
              <h2 style={{ fontSize: "1.05rem", fontWeight: 800, margin: 0, display: "flex", alignItems: "center", gap: "0.4rem" }}>
                <FileSpreadsheet className="h-5 w-5 text-emerald-400" /> Bulk CSV / JSON Importer (Cloudflare D1)
              </h2>
              <p style={{ fontSize: "0.8rem", color: "#94a3b8", margin: "0.25rem 0 0" }}>
                Upload up to <strong>2,000 words per batch</strong>. Duplicate slugs update safely (upsert). Separate synonyms/antonyms with <code>|</code> in CSV.
              </p>
            </div>
            <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
              <button type="button" onClick={downloadSampleCsv} style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem", padding: "0.55rem 0.85rem", borderRadius: "0.55rem", background: "#1e293b", border: "1px solid #334155", color: "#6ee7b7", fontSize: "0.78rem", fontWeight: 700, cursor: "pointer" }}>
                <Download className="h-3.5 w-3.5" /> Download CSV Template
              </button>
              <button type="button" onClick={() => setBulkText(SAMPLE_JSON)} style={{ padding: "0.55rem 0.85rem", borderRadius: "0.55rem", background: "#1e293b", border: "1px solid #334155", color: "#c4b5fd", fontSize: "0.78rem", fontWeight: 700, cursor: "pointer" }}>
                Load Sample JSON
              </button>
              <label style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem", padding: "0.55rem 0.85rem", borderRadius: "0.55rem", background: "#312e81", border: "1px solid #4f46e5", color: "#fff", fontSize: "0.78rem", fontWeight: 700, cursor: "pointer" }}>
                <Upload className="h-3.5 w-3.5" /> Upload .csv / .json
                <input type="file" accept=".csv,.json,text/csv,application/json" onChange={handleBulkFile} style={{ display: "none" }} />
              </label>
            </div>
          </div>

          <textarea
            value={bulkText}
            onChange={(e) => setBulkText(e.target.value)}
            rows={12}
            placeholder="Paste CSV (with header row starting with word,...) or JSON ({ words: [...], passages: [...] })"
            style={{ ...inp, fontFamily: "monospace", fontSize: "0.78rem", lineHeight: 1.5 }}
          />

          {bulkText.trim() && (
            <div style={{ padding: "0.85rem 1rem", borderRadius: "0.65rem", background: parsedBulk.error ? "rgba(239,68,68,0.12)" : "rgba(16,185,129,0.12)", border: parsedBulk.error ? "1px solid rgba(248,113,113,0.4)" : "1px solid rgba(52,211,153,0.35)", fontSize: "0.82rem" }}>
              {parsedBulk.error ? (
                <span style={{ color: "#fca5a5" }}>Parse error: {parsedBulk.error}</span>
              ) : (
                <span style={{ color: "#6ee7b7", display: "inline-flex", alignItems: "center", gap: "0.4rem" }}>
                  <CheckCircle2 className="h-4 w-4" />
                  Detected <strong>{parsedBulk.format.toUpperCase()}</strong>: {parsedBulk.words.length} words, {parsedBulk.passages.length} passages ready.
                </span>
              )}
            </div>
          )}

          {parsedBulk.words.length > 0 && !parsedBulk.error && (
            <div style={{ overflowX: "auto", border: "1px solid #1e293b", borderRadius: "0.65rem" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.78rem" }}>
                <thead>
                  <tr style={{ textAlign: "left", background: "#020617", color: "#94a3b8" }}>
                    <th style={{ padding: "0.5rem" }}>Word</th>
                    <th style={{ padding: "0.5rem" }}>POS</th>
                    <th style={{ padding: "0.5rem" }}>Hindi</th>
                    <th style={{ padding: "0.5rem" }}>Category</th>
                  </tr>
                </thead>
                <tbody>
                  {parsedBulk.words.slice(0, 8).map((w, i) => (
                    <tr key={`${w.word}-${i}`} style={{ borderTop: "1px solid #1e293b" }}>
                      <td style={{ padding: "0.5rem", fontWeight: 700 }}>{w.word}</td>
                      <td style={{ padding: "0.5rem", color: "#94a3b8" }}>{w.pos}</td>
                      <td style={{ padding: "0.5rem", color: "#fde68a" }}>{w.hindiMeaning}</td>
                      <td style={{ padding: "0.5rem", color: "#94a3b8" }}>{w.category}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {parsedBulk.words.length > 8 && (
                <div style={{ padding: "0.45rem 0.6rem", color: "#64748b", fontSize: "0.75rem" }}>
                  + {parsedBulk.words.length - 8} more words...
                </div>
              )}
            </div>
          )}

          <div style={{ display: "flex", alignItems: "center", gap: "1rem", flexWrap: "wrap" }}>
            <button
              type="button"
              disabled={saving || !!parsedBulk.error || (parsedBulk.words.length === 0 && parsedBulk.passages.length === 0)}
              onClick={handleBulkImport}
              style={{ display: "inline-flex", alignItems: "center", gap: "0.45rem", padding: "0.75rem 1.35rem", borderRadius: "0.65rem", background: "#059669", color: "#fff", border: "none", fontWeight: 800, fontSize: "0.85rem", cursor: saving ? "wait" : "pointer", opacity: saving || !!parsedBulk.error || (parsedBulk.words.length === 0 && parsedBulk.passages.length === 0) ? 0.5 : 1 }}
            >
              <Database className="h-4 w-4" />
              {saving ? bulkProgress || "Importing..." : `Import ${parsedBulk.words.length + parsedBulk.passages.length} Records to Cloudflare D1`}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

const inp: React.CSSProperties = {
  width: "100%",
  padding: "0.6rem 0.75rem",
  borderRadius: "0.55rem",
  background: "#020617",
  border: "1px solid #334155",
  color: "#f8fafc",
  fontSize: "0.84rem",
  outline: "none",
};
