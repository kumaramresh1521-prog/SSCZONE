"use client";

import React from "react";

interface SscZoneLoaderProps {
  label?: string;
  headline?: string;
  subline?: string;
  variant?: "dark" | "light";
}

export default function SscZoneLoader({
  label,
  headline,
  variant = "dark",
}: SscZoneLoaderProps) {
  const isDark = variant === "dark";
  const text = label || headline || "Loading...";

  return (
    <div
      className={`min-h-screen w-full flex flex-col items-center justify-center gap-4 p-6 ${
        isDark ? "bg-slate-900 text-slate-200" : "bg-slate-50 text-slate-700"
      }`}
    >
      <div className="relative h-14 w-14 flex items-center justify-center">
        <div
          className={`absolute inset-0 rounded-full border-4 ${
            isDark ? "border-white/10" : "border-slate-200"
          }`}
        />
        <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-blue-500 border-r-blue-500 animate-spin" />
        <div
          className="absolute inset-2 rounded-full border-[3.5px] border-transparent border-b-emerald-400 border-l-emerald-400 animate-spin"
          style={{ animationDirection: "reverse", animationDuration: "0.75s" }}
        />
        <span className="h-2.5 w-2.5 rounded-full bg-blue-500" />
      </div>
      <p
        className={`text-sm font-semibold tracking-wide ${
          isDark ? "text-slate-300" : "text-slate-600"
        }`}
      >
        {text}
      </p>
    </div>
  );
}
