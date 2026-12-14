interface CacheOptions {
  /** Default time-to-live for entries, in milliseconds. */
  ttlMs: number;
  /** Upper bound on stored entries; the least recently used is evicted first. */
  maxEntries?: number;
}

interface Entry {
  value: Promise<unknown>;
  expiresAt: number;
}

export interface Cache {
  get<T>(key: string, load: () => Promise<T>, ttlMs?: number): Promise<T>;
  invalidate(key: string): void;
  clear(): void;
  readonly size: number;
}

/**
 * In-memory TTL + LRU cache for async lookups.
 *
 * The promise is stored rather than the resolved value, so concurrent
 * requests for the same key share a single in-flight fetch. Rejected
 * promises are dropped straight away so a failure is retried on the next
 * request instead of being served until it expires.
 */
export function createCache({ ttlMs, maxEntries = 500 }: CacheOptions): Cache {
  // Map preserves insertion order, so the first key is always the least
  // recently used as long as every hit is re-inserted at the end.
  const entries = new Map<string, Entry>();

  function get<T>(
    key: string,
    load: () => Promise<T>,
    entryTtlMs = ttlMs,
  ): Promise<T> {
    const cached = entries.get(key);
    entries.delete(key);

    if (cached && cached.expiresAt > Date.now()) {
      entries.set(key, cached);
      return cached.value as Promise<T>;
    }

    const value = load();
    entries.set(key, { value, expiresAt: Date.now() + entryTtlMs });

    value.catch(() => {
      if (entries.get(key)?.value === value) entries.delete(key);
    });

    if (entries.size > maxEntries) {
      const oldest = entries.keys().next().value;
      if (oldest !== undefined) entries.delete(oldest);
    }

    return value;
  }

  return {
    get,
    invalidate: (key) => {
      entries.delete(key);
    },
    clear: () => entries.clear(),
    get size() {
      return entries.size;
    },
  };
}
