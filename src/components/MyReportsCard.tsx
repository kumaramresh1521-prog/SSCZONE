"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Clock, Flag, MessageSquare } from "lucide-react";

interface UserReportItem {
  id: number | string;
  question_id: number;
  raw_question_id: string | null;
  reason: string;
  description: string;
  status: string;
  created_at: string;
  admin_note: string;
  resolved_at: string | null;
}

export default function MyReportsCard() {
  const [reports, setReports] = useState<UserReportItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch("/api/reports/my", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!active || !json) return;
        setReports(Array.isArray(json.reports) ? json.reports : []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading || reports.length === 0) return null;

  return (
    <div className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-xs text-left space-y-4">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div>
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-500">
            My Reported Questions
          </h3>
          <p className="text-[10px] text-slate-400 mt-0.5">
            Track status &amp; admin replies for questions you reported
          </p>
        </div>
        <Flag className="h-4 w-4 text-slate-400" />
      </div>

      <div className="space-y-2.5 max-h-80 overflow-y-auto pr-0.5">
        {reports.map((r) => {
          const isResolved = r.status === "resolved";
          return (
            <div
              key={r.id}
              className={`rounded-xl border p-3 ${
                isResolved
                  ? "border-emerald-200 bg-emerald-50/50"
                  : "border-amber-200 bg-amber-50/40"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 truncate">
                    Question #{r.question_id}
                  </p>
                  <p className="text-[11px] text-slate-600 line-clamp-1">{r.reason}</p>
                </div>
                <span
                  className={`inline-flex items-center gap-1 shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    isResolved
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-amber-100 text-amber-800"
                  }`}
                >
                  {isResolved ? (
                    <>
                      <CheckCircle2 className="h-3 w-3" />
                      Fixed
                    </>
                  ) : (
                    <>
                      <Clock className="h-3 w-3" />
                      Reviewing
                    </>
                  )}
                </span>
              </div>

              {r.admin_note && (
                <div className="mt-2 flex items-start gap-1.5 rounded-lg bg-white/80 border border-emerald-200/70 px-2.5 py-1.5 text-[11px] text-slate-700">
                  <MessageSquare className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{r.admin_note}</span>
                </div>
              )}

              <p className="mt-1.5 text-[10px] text-slate-400">
                Reported{" "}
                {new Date(r.created_at).toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
                {r.resolved_at
                  ? ` · Fixed ${new Date(r.resolved_at).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                    })}`
                  : ""}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
