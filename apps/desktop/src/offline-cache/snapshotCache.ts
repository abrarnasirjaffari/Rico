import { DashboardSnapshot, ConnectionState, OfflineCacheOptions } from './types';

export const DEFAULT_SNAPSHOT_STORAGE_KEY = 'rico_desktop_dashboard_snapshot';

// In-memory fallback if localStorage is unavailable (e.g., in Node/SSR/Private browsing)
const memoryStore = new Map<string, string>();

function getStorage(customStorage?: Storage): Storage | { getItem: (k: string) => string | null; setItem: (k: string, v: string) => void; removeItem: (k: string) => void } {
  if (customStorage) return customStorage;
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      return window.localStorage;
    } catch {
      // Fall through to memoryStore on access denial
    }
  }
  return {
    getItem: (key: string) => memoryStore.get(key) ?? null,
    setItem: (key: string, val: string) => { memoryStore.set(key, val); },
    removeItem: (key: string) => { memoryStore.delete(key); }
  };
}

/**
 * Sanitizes and strips any sensitive auth/payment credentials before caching to disk.
 */
export function sanitizeSnapshotData(data: unknown): DashboardSnapshot | null {
  if (!data || typeof data !== 'object') {
    return null;
  }

  const raw = data as Record<string, unknown>;

  // Security guard: Reject or strip credentials
  const forbiddenKeys = ['token', 'sessionToken', 'authToken', 'apiKey', 'password', 'secret', 'cardNumber', 'cvv', 'credentials'];
  for (const key of forbiddenKeys) {
    if (key in raw) {
      delete raw[key];
    }
  }

  if (typeof raw.monthlyBurn !== 'number' || typeof raw.budgetCeiling !== 'number') {
    return null;
  }

  return {
    monthlyBurn: Math.max(0, raw.monthlyBurn),
    budgetCeiling: Math.max(0, raw.budgetCeiling),
    currency: typeof raw.currency === 'string' ? raw.currency : '$',
    mandates: Array.isArray(raw.mandates) ? raw.mandates : [],
    upcomingRenewals: Array.isArray(raw.upcomingRenewals) ? raw.upcomingRenewals : [],
    lastSyncedAt: typeof raw.lastSyncedAt === 'number' ? raw.lastSyncedAt : Date.now(),
    activeMandatesCount: typeof raw.activeMandatesCount === 'number' ? raw.activeMandatesCount : (Array.isArray(raw.mandates) ? raw.mandates.length : 0),
    heldPaymentsCount: typeof raw.heldPaymentsCount === 'number' ? raw.heldPaymentsCount : 0
  };
}

/**
 * Saves dashboard state locally with timestamp. Never caches tokens.
 */
export function saveSnapshot(
  data: Omit<DashboardSnapshot, 'lastSyncedAt'>,
  options: OfflineCacheOptions = {},
  customStorage?: Storage
): boolean {
  try {
    const key = options.storageKey || DEFAULT_SNAPSHOT_STORAGE_KEY;
    const store = getStorage(customStorage);

    const snapshot: DashboardSnapshot = {
      ...data,
      lastSyncedAt: Date.now()
    };

    const sanitized = sanitizeSnapshotData(snapshot);
    if (!sanitized) return false;

    store.setItem(key, JSON.stringify(sanitized));
    return true;
  } catch {
    return false;
  }
}

/**
 * Loads snapshot from local cache. Recovers gracefully from corrupted JSON.
 */
export function loadSnapshot(
  options: OfflineCacheOptions = {},
  customStorage?: Storage
): DashboardSnapshot | null {
  try {
    const key = options.storageKey || DEFAULT_SNAPSHOT_STORAGE_KEY;
    const store = getStorage(customStorage);
    const raw = store.getItem(key);

    if (!raw) return null;

    const parsed = JSON.parse(raw);
    const sanitized = sanitizeSnapshotData(parsed);

    if (!sanitized) {
      // Corrupt schema, purge stale entry
      store.removeItem(key);
      return null;
    }

    if (options.maxStaleMs && (Date.now() - sanitized.lastSyncedAt) > options.maxStaleMs) {
      return null; // Expired
    }

    return sanitized;
  } catch {
    // Corrupt JSON or storage exception - clear and fail safe
    try {
      const key = options.storageKey || DEFAULT_SNAPSHOT_STORAGE_KEY;
      getStorage(customStorage).removeItem(key);
    } catch {}
    return null;
  }
}

/**
 * Clears cached dashboard state immediately (called on sign-out).
 */
export function clearSnapshot(
  options: OfflineCacheOptions = {},
  customStorage?: Storage
): void {
  try {
    const key = options.storageKey || DEFAULT_SNAPSHOT_STORAGE_KEY;
    getStorage(customStorage).removeItem(key);
  } catch {}
}

/**
 * Guards write operations (Approve Once, Cancel Trial, etc.) when offline.
 */
export function isWriteActionAllowed(connectionState: ConnectionState): boolean {
  return connectionState === 'live';
}
