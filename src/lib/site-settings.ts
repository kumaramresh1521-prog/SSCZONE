import { createClient } from "@supabase/supabase-js";

const DEFAULT_SERVICE_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJtb2Jxb3BpdGtqb2JjbnlxenJ1Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4NTQwMzc3NiwiZXhwIjoyMTAwOTc5Nzc2fQ.tlewx6VDcbni_kJfy0IVfZ7yqwywHfNEoVCRj8-oLaA";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://rmobqopitkjobcnyqzru.supabase.co";
const supabaseKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  DEFAULT_SERVICE_KEY;

const supabaseAdmin = createClient(supabaseUrl, supabaseKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

// In-memory memory cache with TTL to serve fast reads without hammering DB
const memoryCache: Map<string, { value: any; timestamp: number }> = new Map();
const CACHE_TTL_MS = 60 * 1000; // 60 seconds

/**
 * Fetch a persistent setting from Supabase site_settings table.
 * Falls back to in-memory cache or default/local file if DB is unreachable.
 */
export async function getSiteSettingAsync<T>(
  key: string,
  fallback: T,
  options?: { fresh?: boolean }
): Promise<T> {
  const cached = memoryCache.get(key);
  const now = Date.now();
  if (!options?.fresh && cached && now - cached.timestamp < CACHE_TTL_MS) {
    return cached.value as T;
  }

  try {
    const { data, error } = await supabaseAdmin
      .from("site_settings")
      .select("value")
      .eq("key", key)
      .maybeSingle();

    if (!error && data?.value !== undefined && data?.value !== null) {
      memoryCache.set(key, { value: data.value, timestamp: now });
      return data.value as T;
    }
  } catch (err) {
    console.warn(`[site_settings] Could not read '${key}' from Supabase:`, err);
  }

  if (cached) {
    return cached.value as T;
  }
  return fallback;
}

/**
 * Save a persistent setting to Supabase site_settings table.
 * Immediately invalidates & updates in-memory cache.
 */
export async function saveSiteSettingAsync<T>(key: string, value: T): Promise<boolean> {
  // Update in-memory cache immediately
  memoryCache.set(key, { value, timestamp: Date.now() });

  try {
    const { error } = await supabaseAdmin.from("site_settings").upsert(
      {
        key,
        value,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "key" }
    );

    if (error) {
      console.error(`[site_settings] Failed to save '${key}' to Supabase:`, error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.error(`[site_settings] Exception saving '${key}' to Supabase:`, err);
    return false;
  }
}

/**
 * Fast synchronous reader from in-memory cache (useful for sync callers).
 */
export function getSiteSettingCached<T>(key: string, fallback: T): T {
  const cached = memoryCache.get(key);
  if (cached) {
    return cached.value as T;
  }
  return fallback;
}

/**
 * Clear in-memory cache for a key or all keys.
 */
export function invalidateSiteSettingCache(key?: string): void {
  if (key) {
    memoryCache.delete(key);
  } else {
    memoryCache.clear();
  }
}

/**
 * Seed or prime in-memory cache synchronously.
 */
export function primeSiteSettingCache<T>(key: string, value: T): void {
  if (!memoryCache.has(key)) {
    memoryCache.set(key, { value, timestamp: Date.now() });
  }
}
