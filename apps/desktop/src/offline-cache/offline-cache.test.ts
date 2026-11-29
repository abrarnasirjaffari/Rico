import assert from 'node:assert';
import {
  saveSnapshot,
  loadSnapshot,
  clearSnapshot,
  sanitizeSnapshotData,
  isWriteActionAllowed,
  DEFAULT_SNAPSHOT_STORAGE_KEY
} from './snapshotCache';
import { formatLastSynced } from './timeAgo';
import { DashboardSnapshot } from './types';

console.log('🧪 Running [Desktop] Offline Snapshot Cache Unit Tests...\n');

// Mock Storage implementation for Node testing
class MemoryStorage implements Storage {
  private store = new Map<string, string>();

  get length(): number {
    return this.store.size;
  }

  clear(): void {
    this.store.clear();
  }

  getItem(key: string): string | null {
    return this.store.get(key) ?? null;
  }

  key(index: number): string | null {
    return Array.from(this.store.keys())[index] ?? null;
  }

  removeItem(key: string): void {
    this.store.delete(key);
  }

  setItem(key: string, value: string): void {
    this.store.set(key, value);
  }
}

// 1. Time-ago Formatting
{
  const now = 1000000000000;
  assert.strictEqual(formatLastSynced(now, now), 'just now');
  assert.strictEqual(formatLastSynced(now - 30 * 1000, now), 'just now');
  assert.strictEqual(formatLastSynced(now - 60 * 1000, now), '1m ago');
  assert.strictEqual(formatLastSynced(now - 12 * 60 * 1000, now), '12m ago');
  assert.strictEqual(formatLastSynced(now - 2 * 3600 * 1000, now), '2h ago');
  assert.strictEqual(formatLastSynced(now - 48 * 3600 * 1000, now), '2d ago');
  assert.strictEqual(formatLastSynced(0, now), 'never');
  assert.strictEqual(formatLastSynced(NaN, now), 'never');
  console.log('  ✓ formatLastSynced accurately handles intervals from seconds to days');
}

// 2. Save and Load Snapshot
{
  const testStorage = new MemoryStorage();
  const sampleData: Omit<DashboardSnapshot, 'lastSyncedAt'> = {
    monthlyBurn: 142.5,
    budgetCeiling: 300,
    currency: '$',
    mandates: [
      {
        id: 'man_1',
        vendor: 'Vercel Inc.',
        monthlyLimit: 50,
        currentSpend: 20,
        currency: '$',
        status: 'ACTIVE'
      }
    ],
    upcomingRenewals: [
      {
        id: 'ren_1',
        serviceName: 'Linear',
        amount: 30,
        renewalDate: '2026-12-05',
        daysRemaining: 6
      }
    ],
    activeMandatesCount: 1,
    heldPaymentsCount: 0
  };

  const saved = saveSnapshot(sampleData, {}, testStorage);
  assert.strictEqual(saved, true, 'Snapshot should be saved successfully');

  const loaded = loadSnapshot({}, testStorage);
  assert.ok(loaded, 'Loaded snapshot should not be null');
  assert.strictEqual(loaded?.monthlyBurn, 142.5);
  assert.strictEqual(loaded?.budgetCeiling, 300);
  assert.strictEqual(loaded?.mandates.length, 1);
  assert.strictEqual(loaded?.mandates[0].vendor, 'Vercel Inc.');
  assert.strictEqual(loaded?.upcomingRenewals.length, 1);
  assert.ok(typeof loaded?.lastSyncedAt === 'number' && loaded.lastSyncedAt > 0);
  console.log('  ✓ saveSnapshot and loadSnapshot persist and reconstitute dashboard state');
}

// 3. Security: Credential & Token Stripping
{
  const unsafeData: any = {
    monthlyBurn: 200,
    budgetCeiling: 500,
    token: 'super_secret_jwt_token',
    sessionToken: 'sess_abc123',
    apiKey: 'sk-live-999999999',
    cardNumber: '4111222233334444',
    cvv: '123'
  };

  const sanitized = sanitizeSnapshotData(unsafeData);
  assert.ok(sanitized);
  assert.strictEqual((sanitized as any).token, undefined, 'token must be stripped');
  assert.strictEqual((sanitized as any).sessionToken, undefined, 'sessionToken must be stripped');
  assert.strictEqual((sanitized as any).apiKey, undefined, 'apiKey must be stripped');
  assert.strictEqual((sanitized as any).cardNumber, undefined, 'cardNumber must be stripped');
  assert.strictEqual((sanitized as any).cvv, undefined, 'cvv must be stripped');
  console.log('  ✓ sanitizeSnapshotData strictly scrubs sensitive tokens and credentials');
}

// 4. Corrupted JSON Recovery
{
  const testStorage = new MemoryStorage();
  testStorage.setItem(DEFAULT_SNAPSHOT_STORAGE_KEY, '{ invalid json syntax !!!');

  const loaded = loadSnapshot({}, testStorage);
  assert.strictEqual(loaded, null, 'Corrupt JSON should safely return null without throwing');
  assert.strictEqual(testStorage.getItem(DEFAULT_SNAPSHOT_STORAGE_KEY), null, 'Corrupt item should be purged');
  console.log('  ✓ loadSnapshot recovers gracefully from corrupted storage payload');
}

// 5. Clear Cache on Sign-Out
{
  const testStorage = new MemoryStorage();
  saveSnapshot(
    {
      monthlyBurn: 100,
      budgetCeiling: 200,
      currency: '$',
      mandates: [],
      upcomingRenewals: [],
      activeMandatesCount: 0,
      heldPaymentsCount: 0
    },
    {},
    testStorage
  );

  assert.ok(testStorage.getItem(DEFAULT_SNAPSHOT_STORAGE_KEY));
  clearSnapshot({}, testStorage);
  assert.strictEqual(testStorage.getItem(DEFAULT_SNAPSHOT_STORAGE_KEY), null, 'Storage should be empty after clearSnapshot');
  assert.strictEqual(loadSnapshot({}, testStorage), null);
  console.log('  ✓ clearSnapshot completely wipes cache on sign-out');
}

// 6. Write Action Authorization Guard
{
  assert.strictEqual(isWriteActionAllowed('live'), true, 'Write actions permitted in live mode');
  assert.strictEqual(isWriteActionAllowed('offline'), false, 'Write actions blocked in offline mode');
  assert.strictEqual(isWriteActionAllowed('reconnecting'), false, 'Write actions blocked in reconnecting mode');
  console.log('  ✓ isWriteActionAllowed guards destructive/write operations when offline');
  console.log('\n🎉 All [Desktop] Offline Snapshot Cache tests passed successfully!');
}
