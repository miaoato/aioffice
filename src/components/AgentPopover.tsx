import React, { useEffect, useState } from 'react';
import {
  ArrowRightLeft,
  Clock,
  Coffee,
  ExternalLink,
  Laptop,
  RotateCcw,
  Users,
  X,
  Armchair,
} from 'lucide-react';
import { AGENT_CONFIGS, AGENT_STATE_LABELS, BROWSER_GROUPS } from '../config/assets';
import {
  clampEnergy,
  getDailyResetCountdown,
  getEnergyBarColor,
  getMuseWeeklyCountdown,
  isLowEnergy,
  isMuseSister,
} from '../game/rules';
import type { AgentId, AgentQuota, AgentRuntimeState, AgentState } from '../types';

interface AgentPopoverProps {
  agentId: AgentId;
  runtime: AgentRuntimeState;
  quota: AgentQuota;
  url: string;
  now: number;
  onClose: () => void;
  onUpdateQuota: (agentId: AgentId, percent: number) => void;
  onResetQuota: (agentId: AgentId) => void;
  onOpenUrl: (url: string, label: string) => void;
  onForceState: (agentId: AgentId, state: AgentState) => void;
  onStartHandover: (fromAgentId: AgentId) => void;
}

export const AgentPopover: React.FC<AgentPopoverProps> = ({
  agentId,
  runtime,
  quota,
  url,
  now,
  onClose,
  onUpdateQuota,
  onResetQuota,
  onOpenUrl,
  onForceState,
  onStartHandover,
}) => {
  const config = AGENT_CONFIGS[agentId];
  const group = BROWSER_GROUPS[config.groupId];
  const isMuse = isMuseSister(agentId);
  const low = isLowEnergy(quota.percent);
  const [inputValue, setInputValue] = useState(String(quota.percent));

  useEffect(() => {
    setInputValue(String(quota.percent));
  }, [quota.percent, agentId]);

  const weeklyCountdown = getMuseWeeklyCountdown(quota.lastResetTimestamp, now);
  const dailyCountdown = getDailyResetCountdown(quota.lastResetTimestamp, now);

  // Smart placement so popover never clips outside the 16:9 stage edges
  const alignRight = runtime.x > 64;
  const openBelow = runtime.y < 38;

  const commitPercent = (raw: string) => {
    const parsed = Number.parseInt(raw, 10);
    if (!Number.isNaN(parsed)) {
      const clamped = clampEnergy(parsed);
      onUpdateQuota(agentId, clamped);
      setInputValue(String(clamped));
    } else {
      setInputValue(String(quota.percent));
    }
  };

  return (
    <div
      role="dialog"
      aria-label={`${config.name} 操作面板`}
      style={{
        left: `${Math.min(Math.max(runtime.x, 14), 86)}%`,
        top: `${Math.min(Math.max(runtime.y, 18), 80)}%`,
        zIndex: 1200,
      }}
      className={`anim-modal absolute w-[256px] sm:w-[276px] rounded-xl border border-amber-400/50 bg-[#0F172A]/96 p-3 text-slate-100 shadow-[0_14px_38px_rgba(0,0,0,0.72)] ${
        alignRight ? '-translate-x-[calc(100%-18px)]' : '-translate-x-4'
      } ${openBelow ? 'translate-y-4' : '-translate-y-[calc(100%+52px)]'}`}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2 pb-2 border-b border-slate-700/70">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 rounded-full shrink-0"
              style={{ backgroundColor: config.accentColor }}
            />
            <h3 className="truncate text-sm font-bold text-white">{config.name}</h3>
            {low && (
              <span className="text-xs" title="低電量警告">
                🪫
              </span>
            )}
          </div>
          <p className="mt-0.5 text-[11px] text-slate-400">
            {group.shortLabel} · {AGENT_STATE_LABELS[runtime.state]}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="關閉操作面板"
          className="rounded-lg p-1 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white focus-visible:outline-2 focus-visible:outline-amber-400"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Quota Track */}
      <div className="mt-2.5 space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-300 font-medium">
            {isMuse ? '每週額度（手動）' : '每日額度（24h 自動）'}
          </span>
          <span
            className="tabular-nums font-bold"
            style={{ color: low ? '#F87171' : '#FBBF24' }}
          >
            {quota.percent}%
          </span>
        </div>

        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
          <div
            className="h-full transition-all duration-300"
            style={{
              width: `${quota.percent}%`,
              backgroundColor: getEnergyBarColor(quota.percent),
            }}
          />
        </div>

        {isMuse ? (
          <div className="space-y-1.5 pt-0.5">
            <div className="flex items-center gap-2">
              <label
                htmlFor={`popover-quota-${agentId}`}
                className="text-[11px] text-slate-400 whitespace-nowrap"
              >
                快速輸入
              </label>
              <input
                id={`popover-quota-${agentId}`}
                type="number"
                min={0}
                max={100}
                inputMode="numeric"
                value={inputValue}
                onChange={(e) => {
                  setInputValue(e.target.value);
                  const num = Number.parseInt(e.target.value, 10);
                  if (!Number.isNaN(num) && num >= 0 && num <= 100) {
                    onUpdateQuota(agentId, num);
                  }
                }}
                onBlur={() => commitPercent(inputValue)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') commitPercent(inputValue);
                }}
                className="w-16 rounded-md border border-slate-600 bg-slate-900 px-2 py-1 text-right text-xs font-bold tabular-nums text-amber-300 focus:border-amber-400 focus:outline-none"
              />
              <span className="text-xs text-slate-400">%</span>
              <button
                type="button"
                onClick={() => onResetQuota(agentId)}
                title="每週已重置（設為 100%）"
                className="ml-auto inline-flex items-center gap-1 rounded-md border border-amber-500/40 bg-amber-500/15 px-2 py-1 text-[11px] font-medium text-amber-200 transition-colors hover:bg-amber-500/25 whitespace-nowrap"
              >
                <RotateCcw className="h-3 w-3" />
                設為100%
              </button>
            </div>
            <p className="flex items-center gap-1 text-[11px] text-slate-400">
              <Clock className="h-3 w-3 shrink-0" />
              <span>{weeklyCountdown.label}</span>
            </p>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2 pt-0.5">
            <p className="flex items-center gap-1 text-[11px] text-slate-300">
              <Clock className="h-3 w-3 shrink-0 text-sky-400" />
              <span className="tabular-nums">{dailyCountdown.label}</span>
            </p>
            <button
              type="button"
              onClick={() => onResetQuota(agentId)}
              className="inline-flex items-center gap-1 rounded-md border border-sky-400/40 bg-sky-500/15 px-2 py-1 text-[11px] font-medium text-sky-200 transition-colors hover:bg-sky-500/25 whitespace-nowrap"
            >
              <RotateCcw className="h-3 w-3" />
              立即重置
            </button>
          </div>
        )}
      </div>

      {/* Quick Action State Buttons */}
      <div className="mt-2.5 grid grid-cols-4 gap-1 border-t border-slate-700/70 pt-2">
        {(
          [
            { state: 'working', label: '工作', Icon: Laptop },
            { state: 'meeting', label: '開會', Icon: Users },
            { state: 'coffee', label: '咖啡', Icon: Coffee },
            { state: 'resting', label: '休息', Icon: Armchair },
          ] as const
        ).map(({ state, label, Icon }) => {
          const active = runtime.state === state;
          return (
            <button
              key={state}
              type="button"
              onClick={() => onForceState(agentId, state)}
              className={`flex flex-col items-center gap-0.5 rounded-md py-1.5 text-[10px] font-medium transition-colors ${
                active
                  ? 'bg-amber-500/25 text-amber-200 ring-1 ring-amber-400/50'
                  : 'bg-slate-800/70 text-slate-300 hover:bg-slate-700/80 hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {/* Primary Launch & Handover Actions */}
      <div className="mt-2.5 flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onOpenUrl(url, config.name)}
          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-amber-500 px-2.5 py-1.5 text-xs font-bold text-slate-950 transition-colors hover:bg-amber-400 whitespace-nowrap"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          開啟 {config.shortName}
        </button>
        <button
          type="button"
          onClick={() => onStartHandover(agentId)}
          className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-600 bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-100 transition-colors hover:border-amber-400/60 hover:text-amber-200 whitespace-nowrap"
        >
          <ArrowRightLeft className="h-3.5 w-3.5" />
          交接
        </button>
      </div>
    </div>
  );
};
