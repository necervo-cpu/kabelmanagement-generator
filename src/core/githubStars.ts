export const GITHUB_REPO_URL = 'https://github.com/necervo-cpu/kabelmanagement-generator';
export const GITHUB_REPO_API = 'https://api.github.com/repos/necervo-cpu/kabelmanagement-generator';

const CACHE_KEY = 'kmg-gh-stars';
const CACHE_TTL_MS = 15 * 60 * 1000;

interface CachedStars {
  count: number;
  ts: number;
}

function readCache(storage: Storage | null): CachedStars | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return null;
    const obj = parsed as Record<string, unknown>;
    if (
      typeof obj.count === 'number' &&
      Number.isInteger(obj.count) &&
      obj.count >= 0 &&
      typeof obj.ts === 'number' &&
      Number.isFinite(obj.ts)
    ) {
      return { count: obj.count, ts: obj.ts };
    }
    return null;
  } catch {
    return null;
  }
}

function writeCache(storage: Storage | null, entry: CachedStars): void {
  if (!storage) return;
  try {
    storage.setItem(CACHE_KEY, JSON.stringify(entry));
  } catch {
    // Ignore storage quota/privacy restrictions cleanly
  }
}

function getDefaultStorage(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

/**
 * Fetches the public GitHub star count with a 15-minute localStorage cache.
 * Falls back cleanly to a stale cached value or `null` when offline or rate-limited.
 */
export async function fetchGitHubStarCount(
  storage: Storage | null = getDefaultStorage(),
  fetchFn: typeof fetch = fetch,
  nowMs = Date.now(),
): Promise<number | null> {
  const cached = readCache(storage);
  if (cached && nowMs - cached.ts >= 0 && nowMs - cached.ts < CACHE_TTL_MS) {
    return cached.count;
  }

  try {
    const res = await fetchFn(GITHUB_REPO_API, {
      headers: { Accept: 'application/vnd.github+json' },
    });
    if (!res.ok) return cached ? cached.count : null;
    const data: unknown = await res.json();
    if (typeof data !== 'object' || data === null) return cached ? cached.count : null;
    const rawCount = (data as Record<string, unknown>).stargazers_count;
    if (typeof rawCount === 'number' && Number.isInteger(rawCount) && rawCount >= 0) {
      writeCache(storage, { count: rawCount, ts: nowMs });
      return rawCount;
    }
    return cached ? cached.count : null;
  } catch {
    return cached ? cached.count : null;
  }
}
