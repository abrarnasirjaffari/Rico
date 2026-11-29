import { SpendMetrics, TrayPillOptions, TrayStatusResult } from './types';
import { formatTrayStatus } from './formatTrayStatus';

let mockLastResult: TrayStatusResult | null = null;

/**
 * Checks if running inside Tauri v2 desktop webview environment.
 */
export function isTauriEnvironment(): boolean {
  return typeof window !== 'undefined' && Boolean((window as unknown as { __TAURI_INTERNALS__?: unknown }).__TAURI_INTERNALS__);
}

/**
 * Bridges formatted tray updates to Tauri v2 native system-tray or fallback environment.
 */
export async function updateSystemTray(
  metrics: SpendMetrics,
  options?: TrayPillOptions
): Promise<TrayStatusResult> {
  const result = formatTrayStatus(metrics, options);
  mockLastResult = result;

  if (isTauriEnvironment()) {
    try {
      // Dynamic import to avoid build errors in non-Tauri / Node test environments
      // Tauri v2 tray icon management
      const tauriCore = await import('@tauri-apps/api/core').catch(() => null);
      if (tauriCore && typeof tauriCore.invoke === 'function') {
        await tauriCore.invoke('plugin:tray|set_title', { title: result.title }).catch(() => {});
        await tauriCore.invoke('plugin:tray|set_tooltip', { tooltip: result.tooltip }).catch(() => {});
      }
    } catch {
      // Graceful fallback if native call is unavailable
    }
  }

  return result;
}

/**
 * Returns latest tray state in mock/test runs.
 */
export function getLastTrayStatus(): TrayStatusResult | null {
  return mockLastResult;
}

/**
 * Clears mock state (useful between tests).
 */
export function resetMockTrayState(): void {
  mockLastResult = null;
}
