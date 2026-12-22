import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { uploadToR2 } from "@/lib/r2";
import { getWordSlug } from "@/lib/english-studio-data";

export const dynamic = "force-dynamic";

const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export async function POST(req: NextRequest) {
  const authError = await requireAdmin(req);
  if (authError) return authError;

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const slugRaw = String(formData.get("slug") || "vocab");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Image file is required" }, { status: 400 });
    }
    const ext = ALLOWED_TYPES[file.type.toLowerCase()];
    if (!ext) {
      return NextResponse.json({ error: "Only JPG, PNG, or WebP images are allowed" }, { status: 400 });
    }
    if (file.size > 2 * 1024 * 1024) {
      return NextResponse.json({ error: "Image must be 2 MB or smaller" }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const safeSlug = getWordSlug(slugRaw) || "vocab";
    const key = `english/vocab/${safeSlug}-${Date.now()}.${ext}`;
    const uploaded = await uploadToR2({
      key,
      buffer,
      contentType: file.type,
    });

    return NextResponse.json({
      success: true,
      url: uploaded.url,
      key: uploaded.key,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "R2 upload failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
