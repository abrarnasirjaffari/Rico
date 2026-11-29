import React, { useState } from 'react';
import { ConnectionState } from './types';
import { formatLastSynced } from './timeAgo';

export interface OfflineSyncBannerProps {
  connectionState: ConnectionState;
  lastSyncedAt?: number;
  onRetrySync?: () => Promise<void> | void;
  className?: string;
}

export const OfflineSyncBanner: React.FC<OfflineSyncBannerProps> = ({
  connectionState,
  lastSyncedAt = 0,
  onRetrySync,
  className = ''
}) => {
  const [retrying, setRetrying] = useState(false);

  const handleRetry = async () => {
    if (!onRetrySync || retrying) return;
    try {
      setRetrying(true);
      await onRetrySync();
    } finally {
      setRetrying(false);
    }
  };

  if (connectionState === 'live') {
    return (
      <div className={`px-2.5 py-1 rounded-md bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs flex items-center justify-between ${className}`}>
        <div className="flex items-center gap-1.5 font-medium">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span>Live Sync</span>
        </div>
        <span className="text-[11px] text-emerald-500/80">Updated {formatLastSynced(lastSyncedAt)}</span>
      </div>
    );
  }

  if (connectionState === 'reconnecting') {
    return (
      <div className={`px-2.5 py-1 rounded-md bg-sky-500/10 border border-sky-500/20 text-sky-400 text-xs flex items-center justify-between ${className}`}>
        <div className="flex items-center gap-1.5 font-medium">
          <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-ping" />
          <span>Reconnecting to server...</span>
        </div>
        <span className="text-[11px] text-sky-400/70">Syncing</span>
      </div>
    );
  }

  // Offline state
  return (
    <div
      role="alert"
      className={`px-2.5 py-1.5 rounded-md bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex items-center justify-between gap-2 ${className}`}
    >
      <div className="flex items-center gap-1.5 min-w-0">
        <span className="text-amber-400 flex-shrink-0">⚠️</span>
        <span className="truncate">
          Offline <span className="text-amber-400/70">· last synced {formatLastSynced(lastSyncedAt)}</span>
        </span>
      </div>

      <div className="flex items-center gap-2 flex-shrink-0">
        <span
          title="Modifications (approvals and cancellations) are disabled while offline"
          className="text-[10px] uppercase font-mono px-1 rounded bg-amber-500/20 text-amber-400"
        >
          Read-Only
        </span>
        {onRetrySync && (
          <button
            type="button"
            onClick={handleRetry}
            disabled={retrying}
            className="px-2 py-0.5 text-[11px] font-medium rounded bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-500/30 transition-colors disabled:opacity-50"
          >
            {retrying ? 'Retrying...' : 'Retry'}
          </button>
        )}
      </div>
    </div>
  );
};
