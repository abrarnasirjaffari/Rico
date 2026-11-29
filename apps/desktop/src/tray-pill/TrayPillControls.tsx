import React, { useState } from 'react';
import { DisplayMode, SpendMetrics } from './types';
import { formatTrayStatus } from './formatTrayStatus';

export interface TrayPillControlsProps {
  metrics: SpendMetrics;
  initialMode?: DisplayMode;
  onModeChange?: (mode: DisplayMode) => void;
  className?: string;
}

export const TrayPillControls: React.FC<TrayPillControlsProps> = ({
  metrics,
  initialMode = 'full',
  onModeChange,
  className = ''
}) => {
  const [mode, setMode] = useState<DisplayMode>(initialMode);

  const handleSelect = (newMode: DisplayMode) => {
    setMode(newMode);
    onModeChange?.(newMode);
  };

  const status = formatTrayStatus(metrics, { mode });

  const getStatusColor = () => {
    switch (status.status) {
      case 'hold_required':
        return 'bg-amber-500/10 text-amber-400 border-amber-500/30';
      case 'near_limit':
        return 'bg-orange-500/10 text-orange-400 border-orange-500/30';
      case 'calm':
      default:
        return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30';
    }
  };

  return (
    <div className={`p-3 rounded-lg bg-zinc-900/60 border border-zinc-800 text-sm ${className}`}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-medium text-zinc-400 uppercase tracking-wider">
          Tray Pill Display
        </span>
        <div
          title={status.tooltip}
          className={`px-2 py-0.5 rounded text-xs font-mono font-medium border flex items-center gap-1 ${getStatusColor()}`}
        >
          {status.title}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-1.5 p-1 bg-zinc-950/80 rounded-md border border-zinc-800/80">
        <button
          type="button"
          onClick={() => handleSelect('full')}
          className={`py-1 px-2 text-xs font-medium rounded transition-colors ${
            mode === 'full'
              ? 'bg-zinc-700 text-white shadow-sm'
              : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/50'
          }`}
        >
          Full
        </button>
        <button
          type="button"
          onClick={() => handleSelect('compact')}
          className={`py-1 px-2 text-xs font-medium rounded transition-colors ${
            mode === 'compact'
              ? 'bg-zinc-700 text-white shadow-sm'
              : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/50'
          }`}
        >
          Compact
        </button>
        <button
          type="button"
          onClick={() => handleSelect('privacy')}
          className={`py-1 px-2 text-xs font-medium rounded transition-colors ${
            mode === 'privacy'
              ? 'bg-zinc-700 text-white shadow-sm'
              : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/50'
          }`}
        >
          Privacy
        </button>
      </div>

      <div className="mt-2 text-[11px] text-zinc-500 flex items-center justify-between">
        <span>Hover tray for itemized breakdown</span>
        <span>{status.burnPercentage}% of budget</span>
      </div>
    </div>
  );
};
