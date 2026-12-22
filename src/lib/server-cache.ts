interface CacheEntry<T> {
  value: T;
  expiresAt: number;
  updatedAt: number;
}

export interface ServerCacheResult<T> {
  value: T;
  cacheStatus: 'HIT' | 'MISS' | 'STALE';
}

const MAX_CACHE_ENTRIES = 300;

const globalForCache = globalThis as unknown as {
  __sscServerCache?: Map<string, CacheEntry<unknown>>;
  __sscServerInflight?: Map<string, Promise<unknown>>;
};

function getCacheStore(): Map<string, CacheEntry<unknown>> {
  if (!globalForCache.__sscServerCache) {
    globalForCache.__sscServerCache = new Map<string, CacheEntry<unknown>>();
  }
  return globalForCache.__sscServerCache;
}

function getInflightStore(): Map<string, Promise<unknown>> {
  if (!globalForCache.__sscServerInflight) {
    globalForCache.__sscServerInflight = new Map<string, Promise<unknown>>();
  }
  return globalForCache.__sscServerInflight;
}

function enforceCacheLimit(store: Map<string, CacheEntry<unknown>>, now: number): void {
  if (store.size < MAX_CACHE_ENTRIES) return;

  for (const [k, entry] of store.entries()) {
    if (entry.expiresAt <= now) {
      store.delete(k);
    }
    if (store.size < MAX_CACHE_ENTRIES) return;
  }

  while (store.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = store.keys().next().value;
    if (oldestKey === undefined) break;
    store.delete(oldestKey);
  }
}

/**
 * In-memory TTL cache for warm Cloud Run / Node instances with in-flight request
 * deduplication and stale-on-error fallback for transient DB/network hiccups.
 */
export async function getOrSetServerCache<T>(
  key: string,
  ttlMs: number,
  fetcher: () => Promise<T>,
): Promise<ServerCacheResult<T>> {
  const store = getCacheStore();
  const inflight = getInflightStore();
  const now = Date.now();

  const existing = store.get(key);
  if (existing && existing.expiresAt > now) {
    return { value: existing.value as T, cacheStatus: 'HIT' };
  }

  let pending = inflight.get(key) as Promise<T> | undefined;
  if (!pending) {
    pending = (async () => {
      const fresh = await fetcher();
      const writeNow = Date.now();
      enforceCacheLimit(store, writeNow);
      store.set(key, {
        value: fresh,
        expiresAt: writeNow + ttlMs,
        updatedAt: writeNow,
      });
      return fresh;
    })().finally(() => {
      inflight.delete(key);
    });
    inflight.set(key, pending);
  }

  try {
    const fresh = await pending;
    return { value: fresh, cacheStatus: 'MISS' };
  } catch (err) {
    // Serve slightly stale cached data rather than failing mobile requests during transient DB stalls.
    if (existing) {
      return { value: existing.value as T, cacheStatus: 'STALE' };
    }
    throw err;
  }
}

/**
 * Invalidates cached entries matching a key prefix (or all entries if omitted).
 */
export function invalidateServerCache(prefix?: string): number {
  const store = getCacheStore();
  if (!prefix) {
    const count = store.size;
    store.clear();
    return count;
  }

  let deleted = 0;
  for (const key of store.keys()) {
    if (key.startsWith(prefix)) {
      store.delete(key);
      deleted += 1;
    }
  }
  return deleted;
}
