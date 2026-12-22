import { ImageResponse } from "next/og";
import { fetchDictionaryWordFromCF } from "@/lib/english-cf-client";

export const runtime = "nodejs";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const revalidate = 86400;

export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ word: string }>;
}) {
  const { word: slugParam } = await params;
  const detail = await fetchDictionaryWordFromCF(slugParam);
  const word = detail?.word?.word || slugParam.toUpperCase();
  const pos = detail?.word?.pos || "VOCAB";
  const ipa = detail?.word?.ipa || "";
  const definition = detail?.word?.definition || "Exam-focused vocabulary, synonyms, antonyms & bilingual examples.";
  const synonyms = (detail?.word?.synonyms || []).slice(0, 4);
  const examTag = detail?.word?.examTag || "SSC CGL / CHSL";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 64px",
          background: "linear-gradient(135deg, #0B1224 0%, #1E1B4B 55%, #3730A3 100%)",
          color: "#FFFFFF",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              fontSize: "24px",
              fontWeight: 800,
              color: "#FCD34D",
            }}
          >
            <span>SSCZONE</span>
            <span style={{ color: "#94A3B8" }}>•</span>
            <span style={{ color: "#E0E7FF" }}>English–Hindi Dictionary</span>
          </div>
          <div
            style={{
              padding: "10px 22px",
              borderRadius: "999px",
              background: "rgba(255,255,255,0.14)",
              fontSize: "20px",
              fontWeight: 700,
              color: "#E0E7FF",
            }}
          >
            {examTag}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            <div
              style={{
                padding: "6px 18px",
                borderRadius: "999px",
                background: "#F59E0B",
                color: "#0F172A",
                fontSize: "20px",
                fontWeight: 800,
                textTransform: "uppercase",
              }}
            >
              {pos}
            </div>
            {ipa ? <div style={{ fontSize: "26px", color: "#C7D2FE" }}>{ipa}</div> : null}
          </div>
          <div style={{ fontSize: "92px", fontWeight: 900, letterSpacing: "-0.03em", lineHeight: 1.05 }}>
            {word}
          </div>
          <div style={{ fontSize: "30px", color: "#E2E8F0", maxWidth: "1020px", lineHeight: 1.35 }}>
            {definition.slice(0, 125)}
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
            {synonyms.map((s) => (
              <div
                key={s}
                style={{
                  padding: "10px 20px",
                  borderRadius: "999px",
                  background: "rgba(16,185,129,0.22)",
                  border: "1px solid rgba(52,211,153,0.45)",
                  color: "#A7F3D0",
                  fontSize: "22px",
                  fontWeight: 700,
                }}
              >
                {s}
              </div>
            ))}
          </div>
          <div style={{ fontSize: "22px", color: "#94A3B8", fontWeight: 700 }}>
            ssczone.com/english/dictionary
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
