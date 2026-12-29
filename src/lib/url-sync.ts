/**
 * Lightweight browser History API helpers for syncing client-side tabs & filters
 * to URL query parameters without full page reloads, so:
 *  - Every tab/chapter/filter has a real shareable URL
 *  - Browser Back steps cleanly through previous tabs instead of jumping out of the page
 */
export function updateUrlSearchParams(
  updates: Record<string, string | null | undefined>,
  mode: "push" | "replace" = "push"
): void {
  if (typeof window === "undefined") return;
  try {
    const url = new URL(window.location.href);
    let changed = false;

    for (const [k, v] of Object.entries(updates)) {
      const clean = v == null ? "" : String(v).trim();
      const prev = url.searchParams.get(k) || "";
      if (!clean) {
        if (url.searchParams.has(k)) {
          url.searchParams.delete(k);
          changed = true;
        }
      } else if (prev !== clean) {
        url.searchParams.set(k, clean);
        changed = true;
      }
    }

    if (!changed) return;
    const nextUrl = `${url.pathname}${url.search}${url.hash}`;
    if (mode === "replace") {
      window.history.replaceState(window.history.state, "", nextUrl);
    } else {
      window.history.pushState(window.history.state, "", nextUrl);
    }
  } catch {
    // Ignore history API errors in restricted WebViews
  }
}

export function getUrlSearchParam(key: string): string {
  if (typeof window === "undefined") return "";
  try {
    return new URLSearchParams(window.location.search).get(key) || "";
  } catch {
    return "";
  }
}
