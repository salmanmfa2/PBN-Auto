const DB_NAME = 'pbncleaner-insight-cache';
const DB_VERSION = 1;
const STORE_NAME = 'entries';
const DEFAULT_TTL_MS = 30 * 60 * 1000; // 30 minutes
const MAP_TOPO_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const PREFS_STORAGE_KEY = 'insight-hub-abk-map-prefs-v1';

interface CacheEntry<T> {
  key: string;
  savedAt: number;
  value: T;
}

export interface AbkMapUiPrefs {
  mode: 'total' | 'staff';
  horizon: 'current' | 'post_1y';
  scheme?: 'ideal_range' | 'exact' | 'zona';
  sortMode?: 'template' | 'pct_asc' | 'pct_desc';
  kelasFilter: string;
  zonaFilter?: string;
  viewportKey: string;
}

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('IndexedDB unavailable'));
  }
  if (dbPromise) return dbPromise;

  const pending = new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('IndexedDB open error'));
  });
  dbPromise = pending;
  void pending.catch(() => {
    if (dbPromise === pending) dbPromise = null;
  });
  return pending;
}

export async function readInsightCache<T>(
  key: string,
  ttlMs = DEFAULT_TTL_MS,
): Promise<T | null> {
  try {
    const db = await openDb();
    const entry = await new Promise<CacheEntry<T> | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(key);
      req.onsuccess = () => resolve(req.result as CacheEntry<T> | undefined);
      req.onerror = () => reject(req.error);
    });
    if (!entry) return null;
    if (Date.now() - entry.savedAt > ttlMs) return null;
    return entry.value;
  } catch {
    return null;
  }
}

export async function writeInsightCache<T>(key: string, value: T): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const entry: CacheEntry<T> = { key, savedAt: Date.now(), value };
      tx.objectStore(STORE_NAME).put(entry);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export async function readCachedTopoJson<T>(url: string): Promise<T | null> {
  return readInsightCache<T>(`topo:${url}`, MAP_TOPO_TTL_MS);
}

export async function writeCachedTopoJson<T>(url: string, data: T): Promise<void> {
  await writeInsightCache(`topo:${url}`, data);
}

export function buildFilterCacheKey(prefix: string, filters: unknown): string {
  return `${prefix}:${JSON.stringify(filters)}`;
}

export function readAbkMapUiPrefs(): Partial<AbkMapUiPrefs> {
  try {
    const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Partial<AbkMapUiPrefs>;
  } catch {
    return {};
  }
}

export function writeAbkMapUiPrefs(prefs: AbkMapUiPrefs): void {
  try {
    window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage errors
  }
}
