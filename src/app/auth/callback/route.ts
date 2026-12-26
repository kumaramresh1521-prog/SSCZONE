import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const ALLOWED_OTP_TYPES = new Set([
  "signup",
  "invite",
  "magiclink",
  "recovery",
  "email_change",
  "email",
]);

function resolveSafeNext(rawNext: string | null): string {
  const value = rawNext ?? "/exams";
  if (
    value.startsWith("/") &&
    !value.startsWith("//") &&
    !value.includes("://") &&
    !value.includes("\\")
  ) {
    return value;
  }
  return "/exams";
}

function resolvePublicOrigin(request: NextRequest): string {
  const envUrl = (process.env.NEXT_PUBLIC_APP_URL || "").trim().replace(/\/$/, "");
  if (
    envUrl &&
    /^https?:\/\//i.test(envUrl) &&
    !/0\.0\.0\.0|127\.0\.0\.1/.test(envUrl)
  ) {
    return envUrl;
  }
  const xfHost = (
    request.headers.get("x-forwarded-host") ||
    request.headers.get("host") ||
    ""
  )
    .split(",")[0]
    .trim();
  const xfProto = (request.headers.get("x-forwarded-proto") || "https")
    .split(",")[0]
    .trim();
  if (
    xfHost &&
    !/^(0\.0\.0\.0|127\.0\.0\.1|localhost)(:|$)/i.test(xfHost) &&
    !/^\d+\.\d+\.\d+\.\d+(:|$)/.test(xfHost)
  ) {
    return `${xfProto}://${xfHost}`;
  }
  return "https://ssczone.com";
}

/**
 * Returns HTTP 200 HTML redirect (instead of raw HTTP 302) with all Supabase
 * Set-Cookie headers attached directly. This prevents Cloudflare reverse proxies
 * / Workers from:
 *  1. Attempting to follow Cloud Run's internal IP in Location (error code 1003), and
 *  2. Swallowing Set-Cookie headers when internally following a 302 redirect.
 */
function buildHtmlRedirectResponse(
  targetUrl: string,
  cookiesToApply: Array<{ name: string; value: string; options?: any }>
): NextResponse {
  const safeJsonUrl = JSON.stringify(targetUrl).replace(/</g, "\\u003c");
  const safeAttrUrl = targetUrl
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta http-equiv="refresh" content="0;url=${safeAttrUrl}" />
  <title>Signing you in…</title>
  <style>
    body { margin: 0; font-family: system-ui, -apple-system, sans-serif; background: #0f172a; color: #e2e8f0; display: flex; min-height: 100vh; align-items: center; justify-content: center; }
    a { color: #fbbf24; font-weight: 700; }
  </style>
</head>
<body>
  <div style="text-align:center;padding:24px;">
    <p style="font-size:15px;font-weight:700;margin:0 0 8px;">Signing you in to SSCZone…</p>
    <p style="font-size:13px;opacity:0.8;margin:0;">If not redirected automatically, <a href="${safeAttrUrl}">click here</a>.</p>
  </div>
  <script>window.location.replace(${safeJsonUrl});</script>
</body>
</html>`;

  const response = new NextResponse(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
      Pragma: "no-cache",
    },
  });

  for (const { name, value, options } of cookiesToApply) {
    response.cookies.set(name, value, options);
  }
  return response;
}

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const tokenHash = requestUrl.searchParams.get("token_hash");
  const type = requestUrl.searchParams.get("type");
  const errDesc =
    requestUrl.searchParams.get("error_description") ||
    requestUrl.searchParams.get("error");
  const next = resolveSafeNext(requestUrl.searchParams.get("next"));
  const origin = resolvePublicOrigin(request);

  if (errDesc && !code && !tokenHash) {
    return buildHtmlRedirectResponse(
      `${origin}/login?error=${encodeURIComponent(errDesc)}`,
      []
    );
  }

  const cookieStore = await cookies();
  const pendingCookies: Array<{ name: string; value: string; options?: any }> = [];

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet: { name: string; value: string; options?: any }[]) {
          cookiesToSet.forEach((c) => {
            pendingCookies.push(c);
            try {
              cookieStore.set(c.name, c.value, c.options);
            } catch {
              // Ignore if called in a context where cookieStore is read-only
            }
          });
        },
      },
    }
  );

  if (code) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      if (data?.user?.id) {
        try {
          const { data: existingProfile } = await supabase
            .from("profiles")
            .select("id")
            .eq("id", data.user.id)
            .maybeSingle();
          if (!existingProfile) {
            const fullName = String(
              data.user.user_metadata?.full_name ||
                data.user.user_metadata?.name ||
                ""
            ).trim();
            await supabase.from("profiles").insert({
              id: data.user.id,
              email: data.user.email || "",
              full_name: fullName,
            });
          }
        } catch {
          // Profile row may already exist via DB trigger; never block login redirect
        }
      }
      return buildHtmlRedirectResponse(`${origin}${next}`, pendingCookies);
    }
    return buildHtmlRedirectResponse(
      `${origin}/login?error=${encodeURIComponent(error.message || "auth_callback_failed")}`,
      pendingCookies
    );
  }

  if (tokenHash && type && ALLOWED_OTP_TYPES.has(type)) {
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: type as any,
    });
    if (!error) {
      const target = type === "recovery" && next === "/exams" ? "/update-password" : next;
      return buildHtmlRedirectResponse(`${origin}${target}`, pendingCookies);
    }
    return buildHtmlRedirectResponse(
      `${origin}/login?error=${encodeURIComponent(error.message || "auth_callback_failed")}`,
      pendingCookies
    );
  }

  return buildHtmlRedirectResponse(
    `${origin}/login?error=auth_callback_failed`,
    pendingCookies
  );
}
