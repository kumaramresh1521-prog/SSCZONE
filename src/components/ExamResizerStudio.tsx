"use client";

import React, { useState, useRef, useEffect, useMemo, useCallback } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import {
  Upload,
  Download,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  RotateCw,
  FlipHorizontal2,
  ZoomIn,
  ZoomOut,
  ShieldCheck,
  FileCheck,
  HelpCircle,
  ChevronDown,
  ArrowRight,
  ArrowUp,
  Search,
  Sparkles,
  Image as ImageIcon,
  PenTool,
  Sliders,
  X,
  Check,
  Maximize2,
  Minimize2,
  Calendar,
  User,
  Lock,
  Zap,
  Eye,
  BookOpen,
  Info,
  XCircle,
  Copy,
  Camera,
  Fingerprint,
  FileText,
  ExternalLink,
  Layers,
} from "lucide-react";
import {
  EXAM_RESIZER_PRESETS,
  ExamResizerPreset,
  ResizerDocType,
  DocumentSpec,
  getPresetById,
} from "@/lib/exam-resizer-presets";

interface ExamResizerStudioProps {
  presetId: string;
  guideHtml: string | null;
  guideBadge?: string;
}

function formatKb(bytes: number): string {
  return `${(bytes / 1024).toFixed(1)} KB`;
}

function formatDateIndian(isoDate: string): string {
  if (!isoDate) return "";
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}-${parts[1]}-${parts[0]}`;
}

function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(",")[1] || "";
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Inserts harmless JFIF-compliant COM (0xFF 0xFE) segments right after APP0
 * so ultra-clean images meet exact target/minimum KB limits without distorting pixels.
 */
function padJpegToMinBytes(bytes: Uint8Array, minBytes: number): Uint8Array {
  if (bytes.length >= minBytes) return bytes;
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return bytes;

  let insertOffset = 2;
  if (bytes[2] === 0xff && bytes[3] === 0xe0 && bytes.length >= 6) {
    const app0Len = (bytes[4] << 8) | bytes[5];
    if (4 + app0Len < bytes.length) {
      insertOffset = 4 + app0Len;
    }
  }

  let remaining = minBytes - bytes.length;
  const segments: Uint8Array[] = [];
  while (remaining > 0) {
    const payloadLen = remaining <= 4 ? 1 : Math.min(remaining - 4, 65500);
    const segLen = payloadLen + 2;
    const seg = new Uint8Array(4 + payloadLen);
    seg[0] = 0xff;
    seg[1] = 0xfe;
    seg[2] = (segLen >> 8) & 0xff;
    seg[3] = segLen & 0xff;
    seg.fill(0x20, 4);
    segments.push(seg);
    remaining -= seg.length;
  }

  const extraLen = segments.reduce((sum, s) => sum + s.length, 0);
  const out = new Uint8Array(bytes.length + extraLen);
  out.set(bytes.subarray(0, insertOffset), 0);
  let pos = insertOffset;
  for (const s of segments) {
    out.set(s, pos);
    pos += s.length;
  }
  out.set(bytes.subarray(insertOffset), pos);
  return out;
}

function applyCleanInkBoost(ctx: CanvasRenderingContext2D, width: number, height: number) {
  const imgData = ctx.getImageData(0, 0, width, height);
  const d = imgData.data;
  for (let i = 0; i < d.length; i += 4) {
    const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    if (lum > 165) {
      d[i] = 255;
      d[i + 1] = 255;
      d[i + 2] = 255;
    } else {
      const factor = lum < 105 ? 0.65 : 0.84;
      d[i] = Math.max(0, Math.round(d[i] * factor));
      d[i + 1] = Math.max(0, Math.round(d[i + 1] * factor));
      d[i + 2] = Math.max(0, Math.round(d[i + 2] * factor));
    }
  }
  ctx.putImageData(imgData, 0, 0);
}

function getSweetSpotKb(minKb: number, maxKb: number): number {
  if (minKb >= maxKb) return minKb;
  return Math.round(minKb + (maxKb - minKb) * 0.45);
}

function getDocIcon(id: ResizerDocType) {
  switch (id) {
    case "signature":
      return PenTool;
    case "thumb":
      return Fingerprint;
    case "declaration":
      return FileText;
    case "postcard":
      return Layers;
    case "photo":
    default:
      return ImageIcon;
  }
}

export default function ExamResizerStudio({
  presetId,
  guideHtml,
  guideBadge,
}: ExamResizerStudioProps) {
  const preset: ExamResizerPreset = useMemo(
    () => getPresetById(presetId) || EXAM_RESIZER_PRESETS[0],
    [presetId]
  );

  const [docId, setDocId] = useState<ResizerDocType>(preset.documents[0].id);
  const [studioTab, setStudioTab] = useState<"resize" | "name-date">("resize");
  const [showExamPicker, setShowExamPicker] = useState<boolean>(false);
  const [examSearch, setExamSearch] = useState<string>("");

  // Custom preset inputs
  const [customWidth, setCustomWidth] = useState<number>(320);
  const [customHeight, setCustomHeight] = useState<number>(400);
  const [customMinKb, setCustomMinKb] = useState<number>(20);
  const [customMaxKb, setCustomMaxKb] = useState<number>(100);

  // Source image state
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [originalPreviewUrl, setOriginalPreviewUrl] = useState<string | null>(null);
  const [loadedImage, setLoadedImage] = useState<HTMLImageElement | null>(null);
  const [isDraggingFile, setIsDraggingFile] = useState<boolean>(false);
  const [imageError, setImageError] = useState<string | null>(null);

  // View/Transform controls
  const [previewCompare, setPreviewCompare] = useState<"output" | "original">("output");
  const [fitMode, setFitMode] = useState<"cover" | "contain">(preset.documents[0].defaultFitMode);
  const [zoom, setZoom] = useState<number>(1);
  const [panX, setPanX] = useState<number>(0);
  const [panY, setPanY] = useState<number>(0);
  const [rotation, setRotation] = useState<number>(0);
  const [flipH, setFlipH] = useState<boolean>(false);
  const [showGuideOverlay, setShowGuideOverlay] = useState<boolean>(true);

  // Enhancements
  const [brightness, setBrightness] = useState<number>(100);
  const [contrast, setContrast] = useState<number>(100);
  const [grayscale, setGrayscale] = useState<boolean>(false);
  const [cleanInkBoost, setCleanInkBoost] = useState<boolean>(false);
  const [showAdvanced, setShowAdvanced] = useState<boolean>(false);

  // Add Name & Date strip
  const [stripName, setStripName] = useState<string>("");
  const [stripUppercase, setStripUppercase] = useState<boolean>(true);
  const [includeDate, setIncludeDate] = useState<boolean>(true);
  const [stripDate, setStripDate] = useState<string>("");
  const [stripTheme, setStripTheme] = useState<"white" | "dark">("white");

  // Compression controls
  const [targetKb, setTargetKb] = useState<number>(() =>
    getSweetSpotKb(preset.documents[0].minKb, preset.documents[0].maxKb)
  );
  const [autoPadTarget, setAutoPadTarget] = useState<boolean>(true);
  const [manualQualityMode, setManualQualityMode] = useState<boolean>(false);
  const [manualQuality, setManualQuality] = useState<number>(0.88);

  // Output state
  const [outputUrl, setOutputUrl] = useState<string | null>(null);
  const [outputBytes, setOutputBytes] = useState<number>(0);
  const [usedQuality, setUsedQuality] = useState<number>(0.9);
  const [wasPadded, setWasPadded] = useState<boolean>(false);
  const [naturalMaxKb, setNaturalMaxKb] = useState<number>(0);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [hasDownloaded, setHasDownloaded] = useState<boolean>(false);

  // UI helpers
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [showScrollTop, setShowScrollTop] = useState<boolean>(false);
  const [copiedDeclaration, setCopiedDeclaration] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const toolTopRef = useRef<HTMLDivElement | null>(null);
  const outputUrlRef = useRef<string | null>(null);
  const originalUrlRef = useRef<string | null>(null);
  const dragPanRef = useRef({ active: false, startX: 0, startY: 0, initPanX: 0, initPanY: 0 });

  const baseSpec: DocumentSpec = useMemo(() => {
    return preset.documents.find((d) => d.id === docId) || preset.documents[0];
  }, [preset, docId]);

  const activeSpec: DocumentSpec = useMemo(() => {
    if (preset.id === "custom") {
      const minK = Math.max(1, Math.min(2000, Number(customMinKb) || 10));
      const maxK = Math.max(minK, Math.min(5000, Number(customMaxKb) || 100));
      return {
        ...baseSpec,
        widthPx: Math.max(50, Math.min(2400, Number(customWidth) || 320)),
        heightPx: Math.max(50, Math.min(2400, Number(customHeight) || 400)),
        minKb: minK,
        maxKb: maxK,
      };
    }
    return baseSpec;
  }, [preset.id, baseSpec, customWidth, customHeight, customMinKb, customMaxKb]);

  // Client-side local date to prevent SSR/client hydration mismatch
  useEffect(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    setStripDate(`${y}-${m}-${d}`);
  }, []);

  // Sync URL query params (?document=... & ?mode=name-date)
  useEffect(() => {
    try {
      const sp = new URLSearchParams(window.location.search);
      const docParam = sp.get("document") as ResizerDocType | null;
      if (docParam && preset.documents.some((d) => d.id === docParam)) {
        const chosen = preset.documents.find((d) => d.id === docParam)!;
        setDocId(chosen.id);
        setFitMode(chosen.defaultFitMode);
        setTargetKb(getSweetSpotKb(chosen.minKb, chosen.maxKb));
      }
      if (sp.get("mode") === "name-date") {
        const photoDoc = preset.documents.find((d) => d.supportsNameDate);
        if (photoDoc) {
          setStudioTab("name-date");
          setDocId(photoDoc.id);
          setFitMode(photoDoc.defaultFitMode);
        }
      }
    } catch {}
  }, [preset.documents]);

  useEffect(() => {
    const onScroll = () => setShowScrollTop(window.scrollY > 520);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    return () => {
      if (outputUrlRef.current) URL.revokeObjectURL(outputUrlRef.current);
      if (originalUrlRef.current) URL.revokeObjectURL(originalUrlRef.current);
    };
  }, []);

  useEffect(() => {
    setTargetKb(getSweetSpotKb(activeSpec.minKb, activeSpec.maxKb));
    setHasDownloaded(false);
  }, [activeSpec.minKb, activeSpec.maxKb, activeSpec.id]);

  const supportsNameDateOnActive = Boolean(activeSpec.supportsNameDate);

  const handleSelectDoc = (nextDoc: DocumentSpec) => {
    setDocId(nextDoc.id);
    setFitMode(nextDoc.defaultFitMode);
    setPanX(0);
    setPanY(0);
    setZoom(1);
    setCleanInkBoost(false);
    setHasDownloaded(false);
    setPreviewCompare("output");
    if (!nextDoc.supportsNameDate && studioTab === "name-date") {
      setStudioTab("resize");
    }
    try {
      const url = new URL(window.location.href);
      url.searchParams.set("document", nextDoc.id);
      window.history.replaceState({}, "", url.toString());
    } catch {}
  };

  const handleSwitchStudioTab = (nextTab: "resize" | "name-date") => {
    setStudioTab(nextTab);
    if (nextTab === "name-date" && !activeSpec.supportsNameDate) {
      const photoDoc = preset.documents.find((d) => d.supportsNameDate);
      if (photoDoc) handleSelectDoc(photoDoc);
    }
  };

  const loadSelectedFile = (file: File) => {
    setImageError(null);
    if (file.size > 20 * 1024 * 1024) {
      setImageError("File is larger than 20 MB. Please choose a smaller image.");
      toast.error("Max file size is 20 MB.");
      return;
    }

    const isHeic = /\.heic$|\.heif$/i.test(file.name) || file.type === "image/heic" || file.type === "image/heif";
    const objUrl = URL.createObjectURL(file);
    const reader = new FileReader();
    reader.onload = (e) => {
      const src = e.target?.result as string;
      if (!src) {
        URL.revokeObjectURL(objUrl);
        return;
      }
      const img = new Image();
      img.onload = () => {
        if (originalUrlRef.current) URL.revokeObjectURL(originalUrlRef.current);
        originalUrlRef.current = objUrl;
        setOriginalPreviewUrl(objUrl);
        setSourceFile(file);
        setLoadedImage(img);
        setZoom(1);
        setPanX(0);
        setPanY(0);
        setRotation(0);
        setFlipH(false);
        setBrightness(100);
        setContrast(100);
        setGrayscale(false);
        setCleanInkBoost(false);
        setPreviewCompare("output");
        setHasDownloaded(false);
        toast.success(`Loaded ${file.name} (${formatKb(file.size)})`);
      };
      img.onerror = () => {
        URL.revokeObjectURL(objUrl);
        const msg = isHeic
          ? "Your browser cannot decode HEIC files directly. Please convert to JPG/PNG/WebP first."
          : "Could not read this image file. Please try a JPG, PNG, or WebP image.";
        setImageError(msg);
        toast.error("Unsupported image format.");
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) loadSelectedFile(file);
    e.target.value = "";
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingFile(false);
    const file = e.dataTransfer.files?.[0];
    if (file) loadSelectedFile(file);
  };

  const resetAdjustments = () => {
    setZoom(1);
    setPanX(0);
    setPanY(0);
    setRotation(0);
    setFlipH(false);
    setBrightness(100);
    setContrast(100);
    setGrayscale(false);
    setCleanInkBoost(false);
    setFitMode(activeSpec.defaultFitMode);
    setManualQualityMode(false);
    setPreviewCompare("output");
    setTargetKb(getSweetSpotKb(activeSpec.minKb, activeSpec.maxKb));
  };

  const clearImage = () => {
    setSourceFile(null);
    setLoadedImage(null);
    setImageError(null);
    setHasDownloaded(false);
    setPreviewCompare("output");
    if (outputUrlRef.current) {
      URL.revokeObjectURL(outputUrlRef.current);
      outputUrlRef.current = null;
    }
    if (originalUrlRef.current) {
      URL.revokeObjectURL(originalUrlRef.current);
      originalUrlRef.current = null;
    }
    setOutputUrl(null);
    setOriginalPreviewUrl(null);
    setOutputBytes(0);
  };

  // Core Canvas Render + Exact Target-KB 12-Step Binary Search Engine
  const renderAndCompress = useCallback(() => {
    if (!loadedImage) return;
    setIsProcessing(true);

    const W = activeSpec.widthPx;
    const H = activeSpec.heightPx;
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      setIsProcessing(false);
      return;
    }

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, W, H);

    const wantsStrip =
      studioTab === "name-date" &&
      Boolean(activeSpec.supportsNameDate) &&
      (stripName.trim().length > 0 || includeDate);
    const stripHeight = wantsStrip ? Math.max(48, Math.round(H * 0.165)) : 0;
    const imgAreaH = H - stripHeight;

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, imgAreaH);
    ctx.clip();

    const filterParts: string[] = [];
    if (brightness !== 100) filterParts.push(`brightness(${brightness}%)`);
    if (contrast !== 100) filterParts.push(`contrast(${contrast}%)`);
    if (grayscale) filterParts.push("grayscale(100%)");
    ctx.filter = filterParts.length > 0 ? filterParts.join(" ") : "none";

    const normRot = ((rotation % 360) + 360) % 360;
    const swapped = normRot === 90 || normRot === 270;
    const srcW = swapped ? loadedImage.height : loadedImage.width;
    const srcH = swapped ? loadedImage.width : loadedImage.height;

    const srcAspect = srcW / srcH;
    const areaAspect = W / imgAreaH;
    const padFactor = fitMode === "contain" ? 0.92 : 1;
    let baseW = W;
    let baseH = imgAreaH;

    if (fitMode === "cover") {
      if (srcAspect > areaAspect) {
        baseW = imgAreaH * srcAspect;
        baseH = imgAreaH;
      } else {
        baseW = W;
        baseH = W / srcAspect;
      }
    } else {
      if (srcAspect > areaAspect) {
        baseW = W * padFactor;
        baseH = (W * padFactor) / srcAspect;
      } else {
        baseH = imgAreaH * padFactor;
        baseW = imgAreaH * padFactor * srcAspect;
      }
    }

    const drawW = baseW * zoom;
    const drawH = baseH * zoom;
    const cx = W / 2 + panX * (W * 0.65);
    const cy = imgAreaH / 2 + panY * (imgAreaH * 0.65);

    ctx.translate(cx, cy);
    ctx.rotate((normRot * Math.PI) / 180);
    if (flipH) ctx.scale(-1, 1);

    const rawDrawW = swapped ? drawH : drawW;
    const rawDrawH = swapped ? drawW : drawH;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(loadedImage, -rawDrawW / 2, -rawDrawH / 2, rawDrawW, rawDrawH);
    ctx.restore();

    if (cleanInkBoost && activeSpec.supportsInkBoost) {
      applyCleanInkBoost(ctx, W, imgAreaH);
    }

    if (wantsStrip) {
      const stripY = H - stripHeight;
      ctx.fillStyle = stripTheme === "dark" ? "#0f172a" : "#ffffff";
      ctx.fillRect(0, stripY, W, stripHeight);
      ctx.strokeStyle = stripTheme === "dark" ? "#334155" : "#1e293b";
      ctx.lineWidth = Math.max(1, Math.round(H / 280));
      ctx.beginPath();
      ctx.moveTo(0, stripY);
      ctx.lineTo(W, stripY);
      ctx.stroke();

      ctx.fillStyle = stripTheme === "dark" ? "#ffffff" : "#0f172a";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      const displayName = (stripUppercase ? stripName.toUpperCase() : stripName).trim();
      const displayDate = includeDate && stripDate ? `DOP: ${formatDateIndian(stripDate)}` : "";
      const hasBoth = Boolean(displayName && displayDate);
      const maxTextW = W - 16;

      if (hasBoth) {
        const nameFontPx = Math.max(11, Math.round(stripHeight * 0.34));
        const dateFontPx = Math.max(10, Math.round(stripHeight * 0.27));
        ctx.font = `800 ${nameFontPx}px system-ui, -apple-system, sans-serif`;
        ctx.fillText(displayName, W / 2, stripY + stripHeight * 0.34, maxTextW);
        ctx.font = `700 ${dateFontPx}px system-ui, -apple-system, sans-serif`;
        ctx.fillText(displayDate, W / 2, stripY + stripHeight * 0.72, maxTextW);
      } else {
        const singleText = displayName || displayDate;
        const singleFontPx = Math.max(12, Math.round(stripHeight * 0.4));
        ctx.font = `800 ${singleFontPx}px system-ui, -apple-system, sans-serif`;
        ctx.fillText(singleText, W / 2, stripY + stripHeight / 2, maxTextW);
      }
    }

    // Exact Target-KB JPEG Encoding
    const minBytes = activeSpec.minKb * 1024;
    const maxBytes = activeSpec.maxKb * 1024;
    const clampedTargetKb = Math.min(activeSpec.maxKb, Math.max(activeSpec.minKb, Number(targetKb) || activeSpec.minKb));
    const desiredBytes = Math.min(
      Math.max(minBytes, maxBytes - 160),
      Math.max(minBytes + 160, Math.round(clampedTargetKb * 1024))
    );

    const estimateBytes = (dataUrl: string) => {
      const b64Len = dataUrl.length - "data:image/jpeg;base64,".length;
      const padding = dataUrl.endsWith("==") ? 2 : dataUrl.endsWith("=") ? 1 : 0;
      return Math.floor((b64Len * 3) / 4) - padding;
    };

    let chosenDataUrl = "";
    let chosenQ = manualQuality;
    let rawMaxBytes = 0;

    if (manualQualityMode) {
      chosenDataUrl = canvas.toDataURL("image/jpeg", manualQuality);
      rawMaxBytes = estimateBytes(canvas.toDataURL("image/jpeg", 0.99));
    } else {
      const q99Url = canvas.toDataURL("image/jpeg", 0.99);
      const q99Bytes = estimateBytes(q99Url);
      rawMaxBytes = q99Bytes;

      if (q99Bytes <= desiredBytes) {
        chosenDataUrl = q99Url;
        chosenQ = 0.99;
      } else {
        let lo = 0.05;
        let hi = 0.99;
        let bestUrl = "";
        let bestQ = 0.05;
        let bestDiff = Infinity;
        let smallestUrl = q99Url;
        let smallestQ = 0.99;
        let smallestBytes = q99Bytes;

        for (let iter = 0; iter < 12; iter++) {
          const mid = (lo + hi) / 2;
          const url = canvas.toDataURL("image/jpeg", mid);
          const estBytes = estimateBytes(url);

          if (estBytes < smallestBytes) {
            smallestUrl = url;
            smallestQ = mid;
            smallestBytes = estBytes;
          }

          if (estBytes <= desiredBytes) {
            const diff = desiredBytes - estBytes;
            if (diff < bestDiff) {
              bestUrl = url;
              bestQ = mid;
              bestDiff = diff;
            }
            lo = mid;
          } else {
            const overDiff = estBytes - desiredBytes;
            if (estBytes <= maxBytes - 160 && overDiff <= 1024 && overDiff < bestDiff) {
              bestUrl = url;
              bestQ = mid;
              bestDiff = overDiff;
            }
            hi = mid;
          }
        }

        if (bestUrl) {
          chosenDataUrl = bestUrl;
          chosenQ = bestQ;
        } else {
          chosenDataUrl = smallestUrl;
          chosenQ = smallestQ;
        }
      }
    }

    let bytes = dataUrlToUint8Array(chosenDataUrl);
    let padded = false;
    if (autoPadTarget && !manualQualityMode && bytes.length < desiredBytes && desiredBytes <= maxBytes - 160) {
      bytes = padJpegToMinBytes(bytes, desiredBytes);
      padded = true;
    }

    const blob = new Blob([bytes.buffer as ArrayBuffer], { type: "image/jpeg" });
    const nextUrl = URL.createObjectURL(blob);
    if (outputUrlRef.current) URL.revokeObjectURL(outputUrlRef.current);
    outputUrlRef.current = nextUrl;

    setOutputUrl(nextUrl);
    setOutputBytes(bytes.length);
    setUsedQuality(chosenQ);
    setWasPadded(padded);
    setNaturalMaxKb(rawMaxBytes / 1024);
    setIsProcessing(false);
  }, [
    loadedImage,
    activeSpec.widthPx,
    activeSpec.heightPx,
    activeSpec.minKb,
    activeSpec.maxKb,
    activeSpec.supportsInkBoost,
    activeSpec.supportsNameDate,
    fitMode,
    zoom,
    panX,
    panY,
    rotation,
    flipH,
    brightness,
    contrast,
    grayscale,
    cleanInkBoost,
    studioTab,
    stripName,
    stripUppercase,
    includeDate,
    stripDate,
    stripTheme,
    targetKb,
    autoPadTarget,
    manualQualityMode,
    manualQuality,
  ]);

  useEffect(() => {
    if (!loadedImage) return;
    const t = setTimeout(renderAndCompress, 20);
    return () => clearTimeout(t);
  }, [renderAndCompress, loadedImage]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!loadedImage || previewCompare === "original") return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragPanRef.current = { active: true, startX: e.clientX, startY: e.clientY, initPanX: panX, initPanY: panY };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragPanRef.current.active) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const dx = (e.clientX - dragPanRef.current.startX) / Math.max(rect.width, 1);
    const dy = (e.clientY - dragPanRef.current.startY) / Math.max(rect.height, 1);
    setPanX(Math.max(-1, Math.min(1, dragPanRef.current.initPanX + dx * 1.3)));
    setPanY(Math.max(-1, Math.min(1, dragPanRef.current.initPanY + dy * 1.3)));
  };

  const handlePointerUp = () => {
    dragPanRef.current.active = false;
  };

  const handleDownload = () => {
    if (!outputUrl) return;
    const a = document.createElement("a");
    a.href = outputUrl;
    const suffix =
      studioTab === "name-date" && supportsNameDateOnActive && preset.id !== "upsc"
        ? "_namedate"
        : "";
    a.download = activeSpec.filename.replace(/\.jpg$/i, `${suffix}.jpg`);
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setHasDownloaded(true);
    toast.success(`Downloaded ${activeSpec.label} (${formatKb(outputBytes)})!`);
  };

  const handleCopyDeclaration = async () => {
    if (!activeSpec.copyText) return;
    try {
      await navigator.clipboard.writeText(activeSpec.copyText.body);
      setCopiedDeclaration(true);
      toast.success("Declaration text copied!");
      setTimeout(() => setCopiedDeclaration(false), 2000);
    } catch {
      toast.error("Could not copy automatically — please select & copy the text.");
    }
  };

  const scrollToStudio = () => {
    toolTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const outKb = outputBytes / 1024;
  const isSizeValid = outKb >= activeSpec.minKb && outKb <= activeSpec.maxKb;
  const sizePercentSaved =
    sourceFile && outputBytes > 0 && sourceFile.size > outputBytes
      ? Math.round(((sourceFile.size - outputBytes) / sourceFile.size) * 100)
      : 0;

  const nextDocInPreset = useMemo(() => {
    const idx = preset.documents.findIndex((d) => d.id === activeSpec.id);
    if (preset.documents.length <= 1) return null;
    return preset.documents[(idx + 1) % preset.documents.length];
  }, [preset.documents, activeSpec.id]);

  const filteredPresets = useMemo(() => {
    const q = examSearch.trim().toLowerCase();
    if (!q) return EXAM_RESIZER_PRESETS;
    return EXAM_RESIZER_PRESETS.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.shortCode.toLowerCase().includes(q) ||
        p.authority.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
    );
  }, [examSearch]);

  const relatedPresets = useMemo(
    () => EXAM_RESIZER_PRESETS.filter((p) => p.id !== preset.id && p.id !== "custom").slice(0, 8),
    [preset.id]
  );

  const previewAspectRatio = `${activeSpec.widthPx} / ${activeSpec.heightPx}`;
  const isLandscapeDoc = activeSpec.widthPx >= activeSpec.heightPx;
  const ActiveDocIcon = getDocIcon(activeSpec.id);

  // Quick-set KB chips unique & sorted inside [minKb, maxKb]
  const quickKbChips = useMemo(() => {
    const { minKb, maxKb } = activeSpec;
    if (maxKb - minKb <= 10) {
      return Array.from(new Set([minKb, Math.round((minKb + maxKb) / 2), maxKb]));
    }
    return Array.from(
      new Set([
        minKb,
        Math.round(minKb + (maxKb - minKb) * 0.3),
        Math.round(minKb + (maxKb - minKb) * 0.62),
        Math.max(minKb, maxKb - 4),
      ])
    ).sort((a, b) => a - b);
  }, [activeSpec.minKb, activeSpec.maxKb]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-24 sm:pb-20 font-sans">
      {/* ── HERO BANNER ── */}
      <div className={`relative overflow-hidden bg-gradient-to-br ${preset.accentClass} text-white pt-8 pb-14 px-4 sm:px-6 shadow-lg`}>
        <div
          className="pointer-events-none absolute inset-0 opacity-15"
          style={{
            backgroundImage: "radial-gradient(rgba(255,255,255,0.65) 1px, transparent 1px)",
            backgroundSize: "20px 20px",
          }}
        />
        <div className="relative max-w-6xl mx-auto">
          {/* Breadcrumbs */}
          <nav className="flex flex-wrap items-center gap-2 text-xs font-bold text-white/80 mb-5">
            <Link href="/" className="hover:text-white transition-colors">Home</Link>
            <span>/</span>
            <Link href="/toolkit" className="hover:text-white transition-colors">Candidate Toolkit</Link>
            <span>/</span>
            <Link href="/toolkit/resizer" className="hover:text-white transition-colors">Exam Resizers</Link>
            <span>/</span>
            <span className="text-white">{preset.name}</span>
          </nav>

          <div className="text-center max-w-3xl mx-auto">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/15 backdrop-blur-xs border border-white/25 text-[11px] font-black uppercase tracking-wider mb-4">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>{preset.authority} · {preset.portalName}</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight">
              {preset.fullTitle.replace(/\s*Resizer$/i, "")}{" "}
              <span className="text-amber-300">Resizer</span>
            </h1>

            <p className="mt-3 text-sm sm:text-base text-white/90 leading-relaxed font-medium max-w-2xl mx-auto">
              {preset.heroSummary}
            </p>

            {/* Quick Document Pills in Hero */}
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-[11px] font-extrabold">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/20 border border-emerald-300/40 text-emerald-100">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
                Zero Server Upload
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/15 border border-white/25 text-white">
                <Zap className="w-3.5 h-3.5 text-amber-300" />
                Exact KB Control
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/15 border border-white/25 text-white">
                <CheckCircle2 className="w-3.5 h-3.5 text-sky-300" />
                {preset.documents.length} Document{preset.documents.length > 1 ? "s" : ""} · Free JPG
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ── MAIN INTERACTIVE TOOL AREA ── */}
      <div ref={toolTopRef} className="relative max-w-6xl mx-auto px-4 sm:px-6 -mt-7 scroll-mt-20">
        {/* Mode Tabs Segmented Switcher */}
        <div className="flex justify-center mb-6">
          <div className="inline-flex flex-wrap items-center justify-center gap-1 sm:gap-1.5 p-1.5 rounded-2xl bg-white border border-slate-200 shadow-lg max-w-full">
            <button
              type="button"
              onClick={() => handleSwitchStudioTab("resize")}
              className={`px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 sm:gap-2 cursor-pointer ${
                studioTab === "resize"
                  ? "bg-slate-900 text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
              }`}
            >
              <ImageIcon className="w-4 h-4 shrink-0" />
              <span>Document Resizer</span>
            </button>
            <button
              type="button"
              onClick={() => handleSwitchStudioTab("name-date")}
              className={`px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 sm:gap-2 cursor-pointer ${
                studioTab === "name-date"
                  ? "bg-slate-900 text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
              }`}
            >
              <Calendar className="w-4 h-4 shrink-0" />
              <span>Add Name &amp; Date</span>
            </button>
            <Link
              href="/toolkit/resizer/custom"
              className={`px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-xl text-xs font-black transition-all inline-flex items-center gap-1.5 ${
                preset.id === "custom"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "bg-indigo-50 text-indigo-700 hover:bg-indigo-600 hover:text-white border border-indigo-200/80"
              }`}
            >
              <Sliders className="w-3.5 h-3.5 shrink-0" />
              <span>Custom Size</span>
            </Link>
            <Link
              href="/toolkit/resizer"
              className="px-3 sm:px-3.5 py-2 sm:py-2.5 rounded-xl text-xs font-bold text-slate-500 hover:text-blue-700 hover:bg-blue-50 inline-flex items-center gap-1.5 transition-all"
            >
              <Layers className="w-3.5 h-3.5 shrink-0" />
              <span>All Exams</span>
            </Link>
          </div>
        </div>

        {/* Live Photo Capture Notice (Only on exams where official portal uses live webcam!) */}
        {preset.livePhotoNote && (
          <div className="mb-6 rounded-2xl bg-blue-50 border border-blue-200 p-4 flex items-start gap-3 shadow-xs">
            <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
              <Camera className="w-4 h-4" />
            </div>
            <div className="text-xs sm:text-[13px] text-blue-950 leading-relaxed">
              <span className="font-black text-blue-800 mr-1.5">Official Portal Update ({preset.portalName}):</span>
              <span>{preset.livePhotoNote}</span>
            </div>
          </div>
        )}

        {/* ── BALANCED EQUAL-HEIGHT 2-COLUMN STUDIO ── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:items-stretch">
          {/* LEFT: STEP 1 CONFIGURATION (5 cols) */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 shadow-lg flex flex-col gap-5">
            <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
              <span className="w-7 h-7 rounded-full bg-rose-600 text-white text-xs font-black flex items-center justify-center shrink-0 shadow-xs">
                1
              </span>
              <div>
                <h2 className="text-base font-black text-slate-900 leading-tight">Configuration</h2>
                <p className="text-[11px] text-slate-500 font-medium">Exam preset &amp; official document specs</p>
              </div>
            </div>

            {/* Active Exam Bar + Real Page Switcher */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className={`w-10 h-10 rounded-xl ${preset.badgeBg} text-white text-[11px] font-black flex items-center justify-center shrink-0 shadow-xs`}>
                  {preset.shortCode}
                </div>
                <div className="min-w-0">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                    Active Exam Page
                  </span>
                  <span className="text-sm font-black text-slate-900 truncate block">
                    {preset.name}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowExamPicker((v) => !v)}
                className="px-3 py-1.5 rounded-xl bg-white border border-slate-300 hover:border-rose-500 hover:text-rose-700 text-xs font-black text-slate-700 transition-colors shrink-0 cursor-pointer"
              >
                {showExamPicker ? "Close" : "Change"}
              </button>
            </div>

            {/* Expandable Searchable Exam Switcher (True <Link> pages!) */}
            {showExamPicker && (
              <div className="rounded-2xl border border-rose-200 bg-rose-50/40 p-3.5 space-y-3">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={examSearch}
                    onChange={(e) => setExamSearch(e.target.value)}
                    placeholder="Search exam pages (GDS, SSC, RRB, UPSC, IBPS, NEET)..."
                    className="w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 py-2 text-xs font-semibold text-slate-800 focus:border-rose-500 focus:outline-hidden"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1 custom-scrollbar">
                  {filteredPresets.map((item) => {
                    const active = item.id === preset.id;
                    return (
                      <Link
                        key={item.id}
                        href={item.href}
                        onClick={() => setShowExamPicker(false)}
                        className={`p-2.5 rounded-xl border text-left transition-all block ${
                          active
                            ? "bg-slate-900 text-white border-slate-900 shadow-xs"
                            : "bg-white text-slate-800 border-slate-200 hover:border-rose-400"
                        }`}
                      >
                        <div className="text-xs font-black truncate">{item.name}</div>
                        <div className={`text-[10px] font-semibold mt-0.5 truncate ${active ? "text-slate-300" : "text-slate-500"}`}>
                          {item.documents.length} doc{item.documents.length > 1 ? "s" : ""} · {item.portalName}
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Dynamic Document Type Selector (2, 3, or 4 tabs per exam!) */}
            <div>
              <label className="text-[11px] font-black uppercase tracking-wider text-slate-500 block mb-2">
                Select Document ({preset.documents.length})
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                {preset.documents.map((doc) => {
                  const Icon = getDocIcon(doc.id);
                  const isActive = doc.id === activeSpec.id;
                  return (
                    <button
                      key={doc.id}
                      type="button"
                      onClick={() => handleSelectDoc(doc)}
                      className={`relative p-3 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                        isActive
                          ? "border-slate-900 bg-slate-900 text-white shadow-md"
                          : "border-slate-200 bg-white text-slate-800 hover:border-slate-400"
                      }`}
                    >
                      {isActive && (
                        <span className="absolute top-2.5 right-2.5 w-4 h-4 rounded-full bg-emerald-400 text-slate-950 flex items-center justify-center">
                          <Check className="w-2.5 h-2.5 stroke-[3]" />
                        </span>
                      )}
                      <div className={`w-8 h-8 rounded-xl flex items-center justify-center mb-2 ${isActive ? "bg-white/15 text-amber-300" : "bg-slate-100 text-slate-600"}`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="text-xs font-black leading-snug pr-5">{doc.label}</div>
                      <div className={`text-[10px] font-semibold mt-0.5 ${isActive ? "text-slate-300" : "text-slate-500"}`}>
                        {doc.minKb}–{doc.maxKb} KB · {doc.ratioLabel}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Custom Dimensions Inputs */}
            {preset.id === "custom" && (
              <div className="rounded-2xl border border-indigo-200 bg-indigo-50/50 p-3.5 space-y-3">
                <span className="text-[11px] font-black uppercase tracking-wider text-indigo-800 block">
                  Custom Dimensions &amp; KB Limits
                </span>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-[10px] font-bold text-slate-600 block mb-1">Width (px)</label>
                    <input
                      type="number"
                      min={50}
                      max={2400}
                      value={customWidth}
                      onChange={(e) => setCustomWidth(Number(e.target.value))}
                      className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-600 block mb-1">Height (px)</label>
                    <input
                      type="number"
                      min={50}
                      max={2400}
                      value={customHeight}
                      onChange={(e) => setCustomHeight(Number(e.target.value))}
                      className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-600 block mb-1">Min Size (KB)</label>
                    <input
                      type="number"
                      min={1}
                      max={2000}
                      value={customMinKb}
                      onChange={(e) => setCustomMinKb(Number(e.target.value))}
                      className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-600 block mb-1">Max Size (KB)</label>
                    <input
                      type="number"
                      min={2}
                      max={5000}
                      value={customMaxKb}
                      onChange={(e) => setCustomMaxKb(Number(e.target.value))}
                      className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-900"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Add Name & Date Strip Settings */}
            {studioTab === "name-date" && supportsNameDateOnActive && (
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                <div className="flex items-center gap-2 text-xs font-black text-slate-900">
                  <User className="w-4 h-4 text-rose-600" />
                  <span>Name &amp; Date Strip Settings</span>
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-bold text-slate-600">Candidate Name</label>
                    <label className="flex items-center gap-1.5 text-[10px] font-bold text-slate-600 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={stripUppercase}
                        onChange={(e) => setStripUppercase(e.target.checked)}
                        className="rounded border-slate-300 text-rose-600"
                      />
                      BLOCK LETTERS
                    </label>
                  </div>
                  <input
                    type="text"
                    placeholder="e.g. RAHUL KUMAR SHARMA"
                    value={stripName}
                    onChange={(e) => setStripName(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-900 focus:border-rose-500 focus:outline-hidden"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3 items-end">
                  <div>
                    <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600 mb-1 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={includeDate}
                        onChange={(e) => setIncludeDate(e.target.checked)}
                        className="rounded border-slate-300 text-rose-600"
                      />
                      Include Date (DOP)
                    </label>
                    <input
                      type="date"
                      disabled={!includeDate}
                      value={stripDate}
                      onChange={(e) => setStripDate(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs font-bold text-slate-900 disabled:opacity-50"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-600 block mb-1">Strip Style</label>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => setStripTheme("white")}
                        className={`py-2 rounded-xl text-[10px] font-black border cursor-pointer ${
                          stripTheme === "white" ? "bg-slate-900 text-white border-slate-900" : "bg-white text-slate-700 border-slate-300"
                        }`}
                      >
                        White
                      </button>
                      <button
                        type="button"
                        onClick={() => setStripTheme("dark")}
                        className={`py-2 rounded-xl text-[10px] font-black border cursor-pointer ${
                          stripTheme === "dark" ? "bg-slate-900 text-white border-slate-900" : "bg-white text-slate-700 border-slate-300"
                        }`}
                      >
                        Dark
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Official Copyable Handwritten Declaration Text (IBPS / SBI) */}
            {activeSpec.copyText && (
              <div className="rounded-2xl border border-purple-200 bg-purple-50/70 p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-black text-purple-900">{activeSpec.copyText.title}</span>
                  <button
                    type="button"
                    onClick={handleCopyDeclaration}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-purple-700 hover:bg-purple-800 text-white text-[10px] font-black cursor-pointer shrink-0"
                  >
                    {copiedDeclaration ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedDeclaration ? "Copied" : "Copy"}</span>
                  </button>
                </div>
                <p className="text-[11px] text-purple-950 italic bg-white rounded-xl border border-purple-200 p-2.5 leading-relaxed">
                  &ldquo;{activeSpec.copyText.body}&rdquo;
                </p>
                <p className="text-[10px] font-semibold text-purple-800/80">{activeSpec.copyText.note}</p>
              </div>
            )}

            {/* Requirements Summary Box */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 space-y-3 mt-auto">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                  <FileCheck className="w-4 h-4 text-rose-600" />
                  {activeSpec.label} Specs
                </span>
                <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-600">
                  {activeSpec.ratioLabel}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="bg-white rounded-xl border border-slate-200 p-2.5">
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Pixels</span>
                  <span className="text-xs font-black text-slate-900 font-mono mt-0.5 block">
                    {activeSpec.widthPx}×{activeSpec.heightPx}
                  </span>
                </div>
                <div className="bg-white rounded-xl border border-slate-200 p-2.5">
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Size</span>
                  <span className="text-xs font-black text-rose-700 mt-0.5 block">
                    {activeSpec.minKb}–{activeSpec.maxKb} KB
                  </span>
                </div>
                <div className="bg-white rounded-xl border border-slate-200 p-2.5">
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Format</span>
                  <span className="text-xs font-black text-emerald-700 mt-0.5 block">{activeSpec.format}</span>
                </div>
              </div>

              <div className="space-y-1.5 pt-1">
                {activeSpec.checklist.map((rule, i) => (
                  <div key={i} className="flex items-start gap-2 text-[11px] font-semibold text-slate-600">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                    <span>{rule}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Honest Verification Disclaimer */}
            <div className="rounded-xl bg-amber-50 border border-amber-200/80 p-3 flex items-start gap-2 text-[11px] text-amber-900 leading-relaxed">
              <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>{preset.verificationNote}</span>
            </div>
          </div>

          {/* RIGHT: STEP 2 UPLOAD & INTERACTIVE STUDIO (7 cols) */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 shadow-lg flex flex-col gap-5">
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <span className="w-7 h-7 rounded-full bg-slate-900 text-white text-xs font-black flex items-center justify-center shrink-0">
                  2
                </span>
                <div>
                  <h2 className="text-base font-black text-slate-900 leading-tight">
                    {loadedImage ? `Edit & Download ${activeSpec.label}` : `Upload ${activeSpec.label}`}
                  </h2>
                  <p className="text-[11px] text-slate-500 font-medium">
                    {loadedImage
                      ? "Drag inside preview to reposition · Use slider or −5/+5 for exact KB"
                      : `Target output: ${activeSpec.widthPx}×${activeSpec.heightPx} px · ${activeSpec.minKb}–${activeSpec.maxKb} KB JPG`}
                  </p>
                </div>
              </div>

              {loadedImage && (
                <button
                  type="button"
                  onClick={clearImage}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 hover:border-rose-400 text-xs font-bold text-slate-600 hover:text-rose-700 transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Change File</span>
                </button>
              )}
            </div>

            {imageError && (
              <div className="rounded-2xl bg-rose-50 border border-rose-200 p-3.5 flex items-start gap-2.5 text-xs font-semibold text-rose-800">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{imageError}</span>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/jpg,image/png,image/webp,image/gif,image/bmp"
              onChange={handleFileInput}
              className="hidden"
            />

            {!loadedImage ? (
              /* ── BALANCED, COMPLETE PRE-UPLOAD VIEW ── */
              <div className="flex-1 flex flex-col justify-between gap-5">
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => fileInputRef.current?.click()}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      fileInputRef.current?.click();
                    }
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDraggingFile(true);
                  }}
                  onDragLeave={() => setIsDraggingFile(false)}
                  onDrop={handleDrop}
                  className={`group flex-1 min-h-[260px] rounded-3xl border-2 border-dashed p-8 flex flex-col items-center justify-center text-center transition-all cursor-pointer ${
                    isDraggingFile
                      ? "border-rose-500 bg-rose-50 scale-[1.01]"
                      : "border-slate-300 bg-gradient-to-b from-slate-50/90 to-white hover:border-rose-500 hover:bg-rose-50/40"
                  }`}
                >
                  <div className="mb-4 flex items-center justify-center">
                    {activeSpec.guideType === "face" ? (
                      <div className="relative w-24 h-28 rounded-2xl border-2 border-rose-300 bg-white shadow-sm flex items-center justify-center group-hover:shadow-md transition-shadow">
                        <div className="w-11 h-14 rounded-full border-2 border-dashed border-rose-300 -mt-2 flex items-center justify-center">
                          <Upload className="w-5 h-5 text-rose-500 group-hover:-translate-y-0.5 transition-transform" />
                        </div>
                        <span className="absolute bottom-1 text-[9px] font-black text-rose-600/80 font-mono">
                          {activeSpec.widthPx}×{activeSpec.heightPx}
                        </span>
                      </div>
                    ) : (
                      <div className="relative w-44 h-20 rounded-2xl border-2 border-blue-300 bg-white shadow-sm flex flex-col items-center justify-center gap-1 group-hover:shadow-md transition-shadow">
                        <ActiveDocIcon className="w-5 h-5 text-blue-600" />
                        <div className="w-28 border-b-2 border-dashed border-blue-200" />
                        <span className="absolute bottom-1 text-[9px] font-black text-blue-600/80 font-mono">
                          {activeSpec.widthPx}×{activeSpec.heightPx}
                        </span>
                      </div>
                    )}
                  </div>

                  <p className="text-base sm:text-lg font-black text-slate-900">
                    Click or drag &amp; drop your {activeSpec.label}
                  </p>
                  <p className="text-xs text-slate-500 font-medium mt-1.5">
                    Supports JPG, PNG, WebP, BMP · Auto-exports strict JPG ({activeSpec.minKb}–{activeSpec.maxKb} KB)
                  </p>

                  <span className="mt-5 inline-flex items-center gap-2 px-5 py-3 rounded-2xl text-xs font-black text-white bg-slate-900 group-hover:bg-rose-600 shadow-md transition-colors">
                    <Upload className="w-4 h-4" />
                    Choose {activeSpec.label} from Device
                  </span>
                </div>

                {/* Accepted vs Rejected Visual Tip Strip (keeps card full & useful!) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200 p-3.5 space-y-2">
                    <div className="flex items-center gap-2 text-xs font-black text-emerald-900">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>Accepted Example</span>
                    </div>
                    <p className="text-[11px] text-emerald-900/85 leading-snug font-medium">
                      {activeSpec.bgHint}. Sharp focus, proper centering, and exact{" "}
                      <b>{activeSpec.minKb}–{activeSpec.maxKb} KB JPG</b>.
                    </p>
                  </div>

                  <div className="rounded-2xl bg-rose-50/70 border border-rose-200 p-3.5 space-y-2">
                    <div className="flex items-center gap-2 text-xs font-black text-rose-900">
                      <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                      <span>Common Rejection</span>
                    </div>
                    <p className="text-[11px] text-rose-900/85 leading-snug font-medium">
                      {activeSpec.guideType === "face"
                        ? "Selfies, caps, dark glasses, harsh shadows, or blurry/dark background."
                        : activeSpec.guideType === "thumb"
                        ? "Over-inked smudged blob, missing ridges, or ruled notebook background."
                        : "ALL CAPITAL letters, dim gray shadows, tilted scan, or wrong KB size."}
                    </p>
                  </div>
                </div>

                {/* Bottom Trust Strip */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3 flex items-center gap-2.5">
                    <Lock className="w-4 h-4 text-emerald-600 shrink-0" />
                    <div className="text-[11px] leading-tight">
                      <div className="font-black text-slate-900">100% Local Privacy</div>
                      <div className="text-slate-500">Never uploaded anywhere</div>
                    </div>
                  </div>
                  <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3 flex items-center gap-2.5">
                    <Zap className="w-4 h-4 text-amber-500 shrink-0" />
                    <div className="text-[11px] leading-tight">
                      <div className="font-black text-slate-900">Exact KB Slider</div>
                      <div className="text-slate-500">Hits {activeSpec.minKb}–{activeSpec.maxKb} KB cleanly</div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              /* ── POST-UPLOAD INTERACTIVE STUDIO ── */
              <div className="space-y-4 flex-1 flex flex-col">
                <div className="rounded-2xl bg-slate-100/90 border border-slate-200 p-4 sm:p-5 flex flex-col items-center">
                  <div className="w-full flex flex-wrap items-center justify-between gap-2 mb-3 text-[11px] font-bold text-slate-500">
                    <div className="inline-flex items-center rounded-xl bg-white border border-slate-200 p-0.5">
                      <button
                        type="button"
                        onClick={() => setPreviewCompare("output")}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-black cursor-pointer transition-colors ${
                          previewCompare === "output" ? "bg-slate-900 text-white" : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        Output Preview
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreviewCompare("original")}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-black cursor-pointer transition-colors ${
                          previewCompare === "original" ? "bg-slate-900 text-white" : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        Original
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowGuideOverlay((v) => !v)}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-black border cursor-pointer transition-colors ${
                        showGuideOverlay ? "bg-slate-900 text-white border-slate-900" : "bg-white text-slate-600 border-slate-300"
                      }`}
                    >
                      {showGuideOverlay ? "Guide ON" : "Guide OFF"}
                    </button>
                  </div>

                  <div
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onPointerCancel={handlePointerUp}
                    className={`relative overflow-hidden rounded-xl border-2 border-slate-300 bg-white shadow-md select-none touch-none ${
                      previewCompare === "output" ? "cursor-grab active:cursor-grabbing" : "cursor-default"
                    }`}
                    style={{
                      width: "100%",
                      maxWidth: isLandscapeDoc ? "390px" : "250px",
                      aspectRatio: previewAspectRatio,
                    }}
                  >
                    {previewCompare === "output" && outputUrl && (
                      <img
                        src={outputUrl}
                        alt={`${preset.name} ${activeSpec.label} resized output`}
                        draggable={false}
                        className="w-full h-full object-contain pointer-events-none block"
                      />
                    )}
                    {previewCompare === "original" && originalPreviewUrl && (
                      <img
                        src={originalPreviewUrl}
                        alt={`Original uploaded ${activeSpec.label}`}
                        draggable={false}
                        className="w-full h-full object-contain pointer-events-none block"
                      />
                    )}

                    {previewCompare === "output" && showGuideOverlay && activeSpec.guideType === "face" && (
                      <svg viewBox="0 0 100 125" className="pointer-events-none absolute inset-0 w-full h-full" aria-hidden="true">
                        <ellipse cx="50" cy="48" rx="28" ry="35" fill="none" stroke="rgba(225,29,72,0.7)" strokeWidth="1.2" strokeDasharray="3 2.5" />
                        <line x1="50" y1="8" x2="50" y2="105" stroke="rgba(15,23,42,0.18)" strokeWidth="0.6" strokeDasharray="2 2" />
                      </svg>
                    )}

                    {previewCompare === "output" && showGuideOverlay && activeSpec.guideType !== "face" && (
                      <div className="pointer-events-none absolute inset-2.5 border border-dashed border-blue-500/60 rounded-lg" />
                    )}

                    {isProcessing && (
                      <div className="absolute inset-0 bg-white/60 flex items-center justify-center">
                        <div className="w-6 h-6 border-2 border-rose-600 border-t-transparent rounded-full animate-spin" />
                      </div>
                    )}
                  </div>

                  {/* Transform Toolbar */}
                  <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => setFitMode("cover")}
                      className={`px-3 py-1.5 rounded-xl text-[11px] font-black border flex items-center gap-1.5 cursor-pointer ${
                        fitMode === "cover" ? "bg-slate-900 text-white border-slate-900" : "bg-white text-slate-700 border-slate-300"
                      }`}
                    >
                      <Maximize2 className="w-3.5 h-3.5" /> Fill Frame
                    </button>
                    <button
                      type="button"
                      onClick={() => setFitMode("contain")}
                      className={`px-3 py-1.5 rounded-xl text-[11px] font-black border flex items-center gap-1.5 cursor-pointer ${
                        fitMode === "contain" ? "bg-slate-900 text-white border-slate-900" : "bg-white text-slate-700 border-slate-300"
                      }`}
                    >
                      <Minimize2 className="w-3.5 h-3.5" /> Fit Inside
                    </button>
                    <button
                      type="button"
                      onClick={() => setRotation((r) => r - 90)}
                      className="p-2 rounded-xl bg-white border border-slate-300 text-slate-700 hover:border-slate-500 cursor-pointer"
                      title="Rotate Left 90°"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setRotation((r) => r + 90)}
                      className="p-2 rounded-xl bg-white border border-slate-300 text-slate-700 hover:border-slate-500 cursor-pointer"
                      title="Rotate Right 90°"
                    >
                      <RotateCw className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setFlipH((f) => !f)}
                      className={`p-2 rounded-xl border cursor-pointer ${
                        flipH ? "bg-slate-900 text-white border-slate-900" : "bg-white text-slate-700 border-slate-300"
                      }`}
                      title="Flip Horizontal"
                    >
                      <FlipHorizontal2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Zoom Slider */}
                  <div className="w-full max-w-xs mt-3 flex items-center gap-2.5">
                    <ZoomOut className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    <input
                      type="range"
                      min="0.6"
                      max="3"
                      step="0.05"
                      value={zoom}
                      onChange={(e) => setZoom(parseFloat(e.target.value))}
                      className="flex-1 h-1.5 bg-slate-300 rounded-lg appearance-none cursor-pointer accent-rose-600"
                    />
                    <ZoomIn className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    <span className="text-[11px] font-black text-slate-700 w-10 text-right">
                      {Math.round(zoom * 100)}%
                    </span>
                  </div>
                </div>

                {/* One-Tap Clean White & Dark Ink Boost */}
                {activeSpec.supportsInkBoost && (
                  <button
                    type="button"
                    onClick={() => setCleanInkBoost((v) => !v)}
                    className={`w-full rounded-2xl border p-3.5 flex items-center justify-between gap-3 text-left transition-all cursor-pointer ${
                      cleanInkBoost
                        ? "bg-blue-600 text-white border-blue-600 shadow-md"
                        : "bg-blue-50/70 text-blue-900 border-blue-200 hover:border-blue-400"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <Sparkles className={`w-4 h-4 shrink-0 ${cleanInkBoost ? "text-amber-300" : "text-blue-600"}`} />
                      <div>
                        <div className="text-xs font-black">
                          Clean White Paper &amp; Dark Ink Boost {cleanInkBoost ? "(ON)" : ""}
                        </div>
                        <div className={`text-[10px] font-medium ${cleanInkBoost ? "text-blue-100" : "text-blue-700"}`}>
                          Removes gray/yellow shadows from mobile camera scans
                        </div>
                      </div>
                    </div>
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-black shrink-0 ${cleanInkBoost ? "bg-white text-blue-700" : "bg-blue-600 text-white"}`}>
                      {cleanInkBoost ? "Active" : "Apply"}
                    </span>
                  </button>
                )}

                {/* Smart Exact KB Compression */}
                <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 space-y-3.5">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <span className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                      <Sliders className="w-4 h-4 text-rose-600" />
                      Smart KB Compression
                    </span>
                    <div className="flex items-center gap-3">
                      <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={autoPadTarget}
                          onChange={(e) => setAutoPadTarget(e.target.checked)}
                          disabled={manualQualityMode}
                          className="rounded border-slate-300 text-rose-600"
                        />
                        Auto-match target KB
                      </label>
                      <button
                        type="button"
                        onClick={() => setShowAdvanced((v) => !v)}
                        className="text-[11px] font-black text-rose-700 hover:underline cursor-pointer"
                      >
                        {showAdvanced ? "Hide Fine-Tune" : "Fine-Tune"}
                      </button>
                    </div>
                  </div>

                  {!manualQualityMode ? (
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-slate-600">
                        <span>
                          Target Size:{" "}
                          <span className="text-slate-900 font-black font-mono">
                            {Math.min(activeSpec.maxKb, Math.max(activeSpec.minKb, targetKb))} KB
                          </span>{" "}
                          <span className="text-slate-400 font-semibold">
                            ({activeSpec.minKb}–{activeSpec.maxKb} KB)
                          </span>
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-white border border-slate-200 text-emerald-700 font-black font-mono text-[11px]">
                          Actual: {formatKb(outputBytes)}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setTargetKb((k) => Math.max(activeSpec.minKb, (Number(k) || activeSpec.minKb) - 5))}
                          className="px-2.5 py-1.5 rounded-xl bg-white border border-slate-300 hover:border-rose-500 text-xs font-black text-slate-700 cursor-pointer shrink-0"
                        >
                          −5
                        </button>
                        <input
                          type="range"
                          min={activeSpec.minKb}
                          max={activeSpec.maxKb}
                          step={1}
                          value={Math.min(activeSpec.maxKb, Math.max(activeSpec.minKb, targetKb))}
                          onChange={(e) => setTargetKb(Number(e.target.value))}
                          className="flex-1 h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-rose-600"
                          aria-label="Target file size in KB"
                        />
                        <button
                          type="button"
                          onClick={() => setTargetKb((k) => Math.min(activeSpec.maxKb, (Number(k) || activeSpec.minKb) + 5))}
                          className="px-2.5 py-1.5 rounded-xl bg-white border border-slate-300 hover:border-rose-500 text-xs font-black text-slate-700 cursor-pointer shrink-0"
                        >
                          +5
                        </button>
                        <input
                          type="number"
                          min={activeSpec.minKb}
                          max={activeSpec.maxKb}
                          value={Math.min(activeSpec.maxKb, Math.max(activeSpec.minKb, targetKb))}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            if (!Number.isNaN(val)) {
                              setTargetKb(Math.min(activeSpec.maxKb, Math.max(activeSpec.minKb, val)));
                            }
                          }}
                          className="w-16 rounded-xl border border-slate-300 bg-white px-2 py-1.5 text-xs font-black font-mono text-center text-slate-900 shrink-0"
                          aria-label="Exact target KB"
                        />
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[10px] font-bold text-slate-400 uppercase mr-1">Quick Set:</span>
                        {quickKbChips.map((presetKb) => (
                          <button
                            key={presetKb}
                            type="button"
                            onClick={() => setTargetKb(presetKb)}
                            className={`px-2.5 py-1 rounded-lg text-[10px] font-black border transition-colors cursor-pointer ${
                              Math.round(targetKb) === presetKb
                                ? "bg-rose-600 text-white border-rose-600"
                                : "bg-white text-slate-700 border-slate-200 hover:border-rose-400"
                            }`}
                          >
                            {presetKb} KB
                          </button>
                        ))}
                        {!autoPadTarget && naturalMaxKb > 0 && naturalMaxKb < activeSpec.minKb && (
                          <span className="text-[10px] font-bold text-amber-700 ml-1">
                            Max raw JPG is {naturalMaxKb.toFixed(1)} KB — turn on Auto-match target KB
                          </span>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div>
                      <div className="flex items-center justify-between text-[11px] font-bold text-slate-600 mb-1.5">
                        <span>Manual JPEG Quality</span>
                        <span className="text-slate-900 font-black font-mono">{Math.round(manualQuality * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min={0.1}
                        max={1}
                        step={0.02}
                        value={manualQuality}
                        onChange={(e) => setManualQuality(parseFloat(e.target.value))}
                        className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-rose-600"
                      />
                    </div>
                  )}

                  {showAdvanced && (
                    <div className="pt-3 border-t border-slate-200 space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <div className="flex justify-between text-[11px] font-bold text-slate-600 mb-1">
                            <span>Brightness</span>
                            <span>{brightness}%</span>
                          </div>
                          <input
                            type="range"
                            min={70}
                            max={140}
                            value={brightness}
                            onChange={(e) => setBrightness(Number(e.target.value))}
                            className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-slate-800"
                          />
                        </div>
                        <div>
                          <div className="flex justify-between text-[11px] font-bold text-slate-600 mb-1">
                            <span>Contrast</span>
                            <span>{contrast}%</span>
                          </div>
                          <input
                            type="range"
                            min={70}
                            max={160}
                            value={contrast}
                            onChange={(e) => setContrast(Number(e.target.value))}
                            className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-slate-800"
                          />
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <div className="flex items-center gap-4">
                          <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={grayscale}
                              onChange={(e) => setGrayscale(e.target.checked)}
                              className="rounded border-slate-300 text-slate-900"
                            />
                            Black &amp; White
                          </label>
                          <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={manualQualityMode}
                              onChange={(e) => setManualQualityMode(e.target.checked)}
                              className="rounded border-slate-300 text-slate-900"
                            />
                            Manual Quality
                          </label>
                        </div>
                        <button
                          type="button"
                          onClick={resetAdjustments}
                          className="text-[11px] font-bold text-slate-500 hover:text-slate-900 underline cursor-pointer"
                        >
                          Reset All
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Live Compliance Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-center">
                    <span className="text-[10px] font-bold text-emerald-700 block">Dimensions</span>
                    <span className="text-xs font-black text-emerald-900 font-mono">
                      ✓ {activeSpec.widthPx}×{activeSpec.heightPx}
                    </span>
                  </div>
                  <div className={`rounded-xl border px-3 py-2 text-center ${isSizeValid ? "bg-emerald-50 border-emerald-200" : "bg-amber-50 border-amber-300"}`}>
                    <span className={`text-[10px] font-bold block ${isSizeValid ? "text-emerald-700" : "text-amber-700"}`}>
                      Output Size
                    </span>
                    <span className={`text-xs font-black font-mono ${isSizeValid ? "text-emerald-900" : "text-amber-900"}`}>
                      {isSizeValid ? "✓ " : "⚠ "}
                      {formatKb(outputBytes)}
                    </span>
                  </div>
                  <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-center">
                    <span className="text-[10px] font-bold text-emerald-700 block">Format</span>
                    <span className="text-xs font-black text-emerald-900">✓ JPG</span>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 text-center">
                    <span className="text-[10px] font-bold text-slate-500 block">Original</span>
                    <span className="text-xs font-black text-slate-800 font-mono">
                      {sourceFile ? formatKb(sourceFile.size) : "—"}
                    </span>
                  </div>
                </div>

                <div className="text-[11px] font-semibold text-slate-500 flex flex-wrap items-center justify-between gap-2 px-1">
                  <span>
                    JPEG Quality: <b className="text-slate-700">{Math.round(usedQuality * 100)}%</b>
                    {sizePercentSaved > 0 && (
                      <span className="ml-2 text-emerald-700 font-bold">· {sizePercentSaved}% smaller</span>
                    )}
                    {wasPadded && (
                      <span className="ml-2 text-blue-700 font-bold">· Matched cleanly to target KB</span>
                    )}
                  </span>
                  {!isSizeValid && (
                    <span className="text-amber-700 font-bold">
                      Target: {activeSpec.minKb}–{activeSpec.maxKb} KB
                    </span>
                  )}
                </div>

                {/* Primary Download CTA */}
                <div className="mt-auto space-y-3">
                  <button
                    type="button"
                    onClick={handleDownload}
                    disabled={!outputUrl || isProcessing}
                    className={`w-full py-4 px-5 rounded-2xl font-black text-xs sm:text-sm tracking-wide flex items-center justify-center gap-2 shadow-lg transition-all cursor-pointer disabled:opacity-60 ${
                      isSizeValid
                        ? "bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white shadow-emerald-600/20"
                        : "bg-amber-500 hover:bg-amber-600 text-slate-950"
                    }`}
                  >
                    <Download className="w-4 h-4" />
                    <span>
                      Download {activeSpec.filename} ({formatKb(outputBytes)})
                    </span>
                  </button>

                  {hasDownloaded && nextDocInPreset && (
                    <div className="rounded-2xl bg-slate-900 text-white p-3.5 flex flex-col sm:flex-row items-center justify-between gap-3">
                      <div className="flex items-center gap-2 text-xs font-bold">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        <span>{activeSpec.label} saved! Ready for your {nextDocInPreset.label}?</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          clearImage();
                          handleSelectDoc(nextDocInPreset);
                        }}
                        className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black flex items-center gap-1.5 shrink-0 cursor-pointer"
                      >
                        <span>Resize {nextDocInPreset.label}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ── ADMIN-UPLOADED MARKDOWN GUIDE ── */}
        {guideHtml && (
          <section className="mt-12 bg-white border border-slate-200 rounded-3xl p-6 sm:p-10 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 mb-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-100 text-rose-800 text-[11px] font-black uppercase tracking-wider">
                <BookOpen className="w-3.5 h-3.5" />
                <span>{guideBadge || `${preset.name} Official Guide`}</span>
              </div>
              <span className="text-[11px] font-bold text-slate-400">Updated via SSCZone Editorial</span>
            </div>
            <div className="max-w-none" dangerouslySetInnerHTML={{ __html: guideHtml }} />
          </section>
        )}

        {/* ── OUTPUT SETTINGS & MANUAL GUIDELINES (ALL DOCUMENTS IN PRESET!) ── */}
        <section className="mt-12">
          <div className="text-center mb-8">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-200/80 text-slate-700 text-[11px] font-black uppercase tracking-wider mb-2">
              <FileCheck className="w-3.5 h-3.5 text-rose-600" /> {preset.authority}
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900">
              Official Specifications &amp; Guidelines for {preset.name}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-2xl mx-auto">
              {preset.portalUrl.startsWith("/") ? (
                <>
                  Check every required document against your exam&apos;s official portal, or browse{" "}
                  <Link
                    href={preset.portalUrl}
                    className="font-bold text-blue-700 underline underline-offset-2"
                  >
                    All Exam Resizers
                  </Link>
                  .
                </>
              ) : (
                <>
                  Check every required document before uploading on{" "}
                  <a
                    href={preset.portalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-bold text-blue-700 underline underline-offset-2 inline-flex items-center gap-0.5"
                  >
                    {preset.portalName} <ExternalLink className="w-3 h-3" />
                  </a>
                </>
              )}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {preset.documents.map((doc, idx) => {
              const Icon = getDocIcon(doc.id);
              const stripe =
                idx % 4 === 0
                  ? "from-rose-600 to-amber-500"
                  : idx % 4 === 1
                  ? "from-blue-600 to-indigo-600"
                  : idx % 4 === 2
                  ? "from-emerald-600 to-teal-600"
                  : "from-purple-600 to-violet-600";
              return (
                <div key={doc.id} className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm">
                  <div className={`h-1.5 bg-gradient-to-r ${stripe}`} />
                  <div className="p-6 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-800 flex items-center justify-center shrink-0">
                          <Icon className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-base font-black text-slate-900 truncate">{doc.label}</h3>
                          <p className="text-[11px] text-slate-500 font-semibold truncate">{doc.bgHint}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          handleSelectDoc(doc);
                          scrollToStudio();
                        }}
                        className="text-[11px] font-black text-rose-700 hover:underline cursor-pointer shrink-0"
                      >
                        Use Preset →
                      </button>
                    </div>

                    <div className="grid grid-cols-3 gap-2.5 text-center">
                      <div className="rounded-xl bg-slate-50 border border-slate-200 p-2.5">
                        <span className="text-[10px] font-bold text-slate-400 uppercase block">Pixels</span>
                        <span className="text-xs font-black font-mono text-slate-900">
                          {doc.widthPx}×{doc.heightPx}
                        </span>
                      </div>
                      <div className="rounded-xl bg-slate-50 border border-slate-200 p-2.5">
                        <span className="text-[10px] font-bold text-slate-400 uppercase block">Size</span>
                        <span className="text-xs font-black text-rose-700">
                          {doc.minKb}–{doc.maxKb} KB
                        </span>
                      </div>
                      <div className="rounded-xl bg-slate-50 border border-slate-200 p-2.5">
                        <span className="text-[10px] font-bold text-slate-400 uppercase block">Ratio</span>
                        <span className="text-xs font-black text-slate-900">{doc.ratioLabel}</span>
                      </div>
                    </div>

                    <div className="space-y-2">
                      {doc.guidelines.map((g, i) => (
                        <div key={i} className="flex items-start gap-2 text-xs text-slate-700 leading-relaxed">
                          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                          <span>{g}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* ── 3-STEP HOW IT WORKS & EXAM-SPECIFIC REJECTION CHECKLIST ── */}
        <section className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm">
            <h2 className="text-xl font-black text-slate-900 mb-5">
              How to Resize {preset.name} Documents in 3 Steps
            </h2>
            <div className="space-y-4">
              {[
                {
                  step: "1",
                  title: `Pick ${preset.name} Document Tab`,
                  desc: `${preset.name} presets (${preset.documents.map((d) => `${d.label}: ${d.widthPx}×${d.heightPx} px, ${d.minKb}–${d.maxKb} KB`).join(" | ")}) are pre-loaded.`,
                  color: "bg-rose-600",
                },
                {
                  step: "2",
                  title: "Upload, Align & Clean",
                  desc: "Drag inside the preview box to align cleanly, rotate sideways scans, or tap Clean White Paper & Dark Ink Boost for dim phone photos.",
                  color: "bg-slate-900",
                },
                {
                  step: "3",
                  title: "Set Exact Target KB & Download JPG",
                  desc: `Slide, type, or use −5/+5 buttons to pick the exact KB needed inside your allowed range, then download ready-to-upload JPG.`,
                  color: "bg-emerald-600",
                },
              ].map((s) => (
                <div key={s.step} className="flex items-start gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-100">
                  <span className={`w-8 h-8 rounded-xl ${s.color} text-white text-xs font-black flex items-center justify-center shrink-0`}>
                    {s.step}
                  </span>
                  <div>
                    <h3 className="text-sm font-black text-slate-900">{s.title}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed mt-0.5">{s.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-4">
            <h2 className="text-xl font-black text-slate-900">
              {preset.name} Rejection Checklist
            </h2>
            <div className="space-y-2.5 text-xs">
              {preset.rejectionChecklist.map((item, idx) => (
                <div
                  key={idx}
                  className={`flex items-start gap-2.5 p-2.5 rounded-xl border ${
                    item.ok
                      ? "bg-emerald-50/60 border-emerald-200/80 text-emerald-950"
                      : "bg-rose-50/60 border-rose-200/80 text-rose-950"
                  }`}
                >
                  {item.ok ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  )}
                  <span className="font-semibold leading-snug">{item.text}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── EXAM-SPECIFIC UPLOAD ERRORS & ENGLISH QUICK GUIDE ── */}
        <section className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-4">
            <h2 className="text-xl font-black text-slate-900">
              Common {preset.name} Upload Errors &amp; Instant Fixes
            </h2>
            <div className="space-y-3 text-xs">
              {preset.errorsAndFixes.map((item, idx) => (
                <div key={idx} className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3.5">
                  <div className="font-black text-rose-700">{item.err}</div>
                  <div className="text-slate-600 mt-1 leading-relaxed font-medium">
                    <b className="text-emerald-700">Fix:</b> {item.fix}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 bg-gradient-to-br from-rose-50 via-amber-50/70 to-white border border-rose-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-600 text-white text-[10px] font-black uppercase tracking-wider">
              {preset.quickGuide.badge}
            </span>
            <h2 className="text-xl font-black text-slate-900">{preset.quickGuide.heading}</h2>
            <ul className="space-y-2.5 text-xs sm:text-[13px] text-slate-700 leading-relaxed font-medium">
              {preset.quickGuide.items.map((line, i) => (
                <li key={i} className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
            <p className="text-[11px] text-rose-900/80 bg-white/80 rounded-xl p-3 border border-rose-200/70 font-semibold">
              {preset.quickGuide.note}
            </p>
          </div>
        </section>

        {/* ── ALL GOVT EXAM COMPARISON TABLE (Individual SEO <Link> URLs!) ── */}
        <section className="mt-12 bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-100 text-indigo-800 text-[11px] font-black uppercase tracking-wider mb-2">
                <FileCheck className="w-3.5 h-3.5" /> Quick Reference Chart 2026
              </span>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900">
                All Govt Exam Photo &amp; Signature Size Comparison
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                Every exam has its own dedicated resizer page with verified portal rules and FAQs.
              </p>
            </div>
            <Link
              href="/toolkit/resizer"
              className="text-xs font-black text-indigo-700 hover:underline flex items-center gap-1 shrink-0"
            >
              Browse All Resizers <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200">
            <table className="min-w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-800 font-black uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4 whitespace-nowrap">Exam</th>
                  <th className="py-3 px-4 whitespace-nowrap">Photo Size</th>
                  <th className="py-3 px-4 whitespace-nowrap">Photo KB</th>
                  <th className="py-3 px-4 whitespace-nowrap">Signature Size</th>
                  <th className="py-3 px-4 whitespace-nowrap">Signature KB</th>
                  <th className="py-3 px-4 whitespace-nowrap text-right">Page</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {EXAM_RESIZER_PRESETS.filter((p) => p.id !== "custom").map((item) => {
                  const isActive = item.id === preset.id;
                  return (
                    <tr key={item.id} className={`transition-colors ${isActive ? "bg-rose-50/70" : "hover:bg-slate-50"}`}>
                      <td className="py-3 px-4 font-black text-slate-900 whitespace-nowrap">
                        <Link href={item.href} className="inline-flex items-center gap-2 hover:text-rose-700">
                          <span className={`px-1.5 py-0.5 rounded text-[9px] text-white ${item.badgeBg}`}>
                            {item.shortCode}
                          </span>
                          {item.name}
                        </Link>
                      </td>
                      <td className="py-3 px-4 font-mono whitespace-nowrap">
                        {item.photo.widthPx}×{item.photo.heightPx} px
                      </td>
                      <td className="py-3 px-4 text-rose-700 font-bold whitespace-nowrap">
                        {item.photo.minKb}–{item.photo.maxKb} KB
                      </td>
                      <td className="py-3 px-4 font-mono whitespace-nowrap">
                        {item.signature.widthPx}×{item.signature.heightPx} px
                      </td>
                      <td className="py-3 px-4 text-blue-700 font-bold whitespace-nowrap">
                        {item.signature.minKb}–{item.signature.maxKb} KB
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        {isActive ? (
                          <span className="px-3 py-1 rounded-lg text-[11px] font-black bg-rose-600 text-white">
                            Current
                          </span>
                        ) : (
                          <Link
                            href={item.href}
                            className="inline-block px-3 py-1 rounded-lg text-[11px] font-black bg-slate-100 hover:bg-slate-900 hover:text-white text-slate-800 transition-colors"
                          >
                            Open →
                          </Link>
                        )}
                      </td>
                    </tr>
                  );
                })}
                <tr className={preset.id === "custom" ? "bg-indigo-50/80" : "bg-indigo-50/40 hover:bg-indigo-50/80 transition-colors"}>
                  <td className="py-3 px-4 font-black text-indigo-900 whitespace-nowrap">
                    <Link href="/toolkit/resizer/custom" className="inline-flex items-center gap-2 hover:text-indigo-700">
                      <span className="px-1.5 py-0.5 rounded text-[9px] text-white bg-indigo-600">
                        ANY
                      </span>
                      Custom Size (Any Form)
                    </Link>
                  </td>
                  <td className="py-3 px-4 font-mono text-indigo-800 whitespace-nowrap">Any px × px</td>
                  <td className="py-3 px-4 text-indigo-700 font-bold whitespace-nowrap">Any min–max KB</td>
                  <td className="py-3 px-4 font-mono text-indigo-800 whitespace-nowrap">Any px × px</td>
                  <td className="py-3 px-4 text-indigo-700 font-bold whitespace-nowrap">Any min–max KB</td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    {preset.id === "custom" ? (
                      <span className="px-3 py-1 rounded-lg text-[11px] font-black bg-indigo-600 text-white">
                        Current
                      </span>
                    ) : (
                      <Link
                        href="/toolkit/resizer/custom"
                        className="inline-block px-3 py-1 rounded-lg text-[11px] font-black bg-indigo-600 hover:bg-indigo-700 text-white transition-colors"
                      >
                        Custom →
                      </Link>
                    )}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-[11px] text-slate-500">
            Note: Always verify exact dimensions, ink rules, and KB caps against the latest official notification PDF for your recruitment cycle.
          </p>
        </section>

        {/* ── RELATED INDIVIDUAL EXAM PAGES ── */}
        <section className="mt-12">
          <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900">
                Dedicated Photo &amp; Signature Resizers by Exam
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                Open each exam&apos;s own specialized tool page with verified rules.
              </p>
            </div>
            <Link
              href="/toolkit/resizer"
              className="text-xs font-black text-blue-700 hover:underline flex items-center gap-1"
            >
              View All Exam Resizers <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            {relatedPresets.map((item) => (
              <Link
                key={item.id}
                href={item.href}
                className="bg-white border border-slate-200 hover:border-rose-400 rounded-2xl p-4 text-left shadow-xs hover:shadow-md transition-all group block"
              >
                <div className="flex items-center gap-2.5 mb-2.5">
                  <span className={`w-9 h-9 rounded-xl ${item.badgeBg} text-white text-[10px] font-black flex items-center justify-center shrink-0`}>
                    {item.shortCode}
                  </span>
                  <span className="text-xs font-black text-slate-900 group-hover:text-rose-700 transition-colors leading-tight">
                    {item.name}
                  </span>
                </div>
                <div className="text-[11px] font-mono font-bold text-slate-600">
                  {item.photo.widthPx}×{item.photo.heightPx} px · {item.documents.length} docs
                </div>
                <div className="text-[11px] font-bold text-emerald-700 mt-0.5">
                  Sig: {item.signature.minKb}–{item.signature.maxKb} KB JPG
                </div>
              </Link>
            ))}
          </div>

          {preset.id !== "custom" && (
            <div className="mt-4 rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-md">
              <div className="flex items-center gap-3 text-center sm:text-left">
                <div className="hidden sm:flex w-10 h-10 rounded-xl bg-white/15 items-center justify-center shrink-0">
                  <Sliders className="w-5 h-5 text-amber-300" />
                </div>
                <div>
                  <h3 className="text-sm font-black">Exam Not Listed? Set Exact Custom Pixels &amp; KB</h3>
                  <p className="text-xs text-indigo-100 mt-0.5">
                    Works for State PSC, Police, TET, Judiciary, Defence, University &amp; Scholarship portals.
                  </p>
                </div>
              </div>
              <Link
                href="/toolkit/resizer/custom"
                className="px-4 py-2.5 rounded-xl bg-white hover:bg-amber-300 text-indigo-900 text-xs font-black inline-flex items-center gap-1.5 shrink-0 transition-colors shadow-xs"
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>Open Custom Size</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}
        </section>

        {/* ── EXAM-SPECIFIC FAQ ACCORDION ── */}
        <section className="mt-12 bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm">
          <div className="text-center mb-8">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-100 text-rose-800 text-xs font-black uppercase tracking-wider mb-2">
              <HelpCircle className="w-3.5 h-3.5" /> Frequently Asked Questions
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900">
              {preset.name} Photo &amp; Signature FAQs
            </h2>
          </div>

          <div className="space-y-3 max-w-3xl mx-auto">
            {preset.faqs.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={idx} className="border border-slate-200 rounded-2xl overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full p-4 sm:p-5 text-left flex items-center justify-between gap-4 font-bold text-xs sm:text-sm text-slate-900 hover:text-rose-700 transition-colors cursor-pointer"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
                        isOpen ? "rotate-180 text-rose-600" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-4 pb-4 sm:px-5 sm:pb-5 text-xs sm:text-sm text-slate-600 leading-relaxed border-t border-slate-100 pt-3">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* ── MORE FREE SSCZONE UTILITIES ── */}
        <section className="mt-10 bg-gradient-to-br from-slate-900 to-indigo-950 text-white rounded-3xl p-6 sm:p-8 shadow-xl">
          <div className="text-center mb-6">
            <span className="px-3 py-1 rounded-full bg-amber-400/20 text-amber-200 font-extrabold text-[11px] uppercase border border-amber-300/30">
              More Free Tools
            </span>
            <h3 className="text-xl font-black text-white mt-2">
              Explore More Candidate Utilities on SSCZone
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { title: "All Exam Resizers Hub", desc: "Browse dedicated resizers for GDS, SSC, RRB, UPSC, IBPS & NEET.", href: "/toolkit/resizer" },
              { title: "Age Eligibility Calculator", desc: "Exact years, months, and days with category relaxation.", href: "/toolkit/age-calculator" },
              { title: "Rank Predictor & Marks", desc: "Calculate raw score, accuracy & shift normalization.", href: "/toolkit/rank-predictor" },
              { title: "SSC Typing Test CBT", desc: "2000 key depressions in 15 mins exam-hall simulator.", href: "/typing" },
            ].map((t, idx) => (
              <Link
                key={idx}
                href={t.href}
                className="bg-white/5 border border-white/10 hover:border-amber-300/40 p-4 rounded-2xl flex flex-col justify-between group transition-all hover:bg-white/10"
              >
                <div>
                  <h4 className="text-xs font-black text-white group-hover:text-amber-300 transition-colors mb-1">
                    {t.title}
                  </h4>
                  <p className="text-[11px] text-slate-300 line-clamp-2 leading-relaxed">{t.desc}</p>
                </div>
                <div className="mt-3 flex items-center gap-1 text-[11px] font-bold text-amber-300">
                  <span>Open Tool</span>
                  <ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
                </div>
              </Link>
            ))}
          </div>
        </section>
      </div>

      {/* Scroll-to-Top Floating Button */}
      {showScrollTop && (
        <button
          type="button"
          onClick={scrollToStudio}
          aria-label="Scroll back to resizer"
          className="fixed bottom-20 sm:bottom-6 right-4 sm:right-6 z-40 w-11 h-11 rounded-full bg-rose-600 hover:bg-rose-700 text-white shadow-lg flex items-center justify-center transition-all cursor-pointer"
        >
          <ArrowUp className="w-5 h-5" />
        </button>
      )}
    </div>
  );
}
