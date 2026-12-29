import React from 'react';
import { Clock, RotateCcw, Zap } from 'lucide-react';
import { AGENT_CONFIGS, AGENT_ORDER, ASSETS, BROWSER_GROUPS } from '../../config/assets';
import {
  clampEnergy,
  getDailyResetCountdown,
  getEnergyBarColor,
  getMuseWeeklyCountdown,
  isLowEnergy,
  isMuseSister,
} from '../../game/rules';
import type { AgentId, QuotasMap } from '../../types';
import { ModalShell } from './ModalShell';

interface QuotaModalProps {
  quotas: QuotasMap;
  avgEnergy: number;
  now: number;
  onUpdateQuota: (id: AgentId, percent: number) => void;
  onResetQuota: (id: AgentId) => void;
  onResetAllDaily: () => void;
  onClose: () => void;
}

export const QuotaModal: React.FC<QuotaModalProps> = ({
  quotas,
  avgEnergy,
  now,
  onUpdateQuota,
  onResetQuota,
  onResetAllDaily,
  onClose,
}) => {
  const museIds = AGENT_ORDER.filter(isMuseSister);
  const dailyIds = AGENT_ORDER.filter((id) => !isMuseSister(id));

  return (
    <ModalShell
      title="6 位角色額度總覽"
      subtitle={`目前全中心平均算力能量：${avgEnergy}%（所有異動即時儲存於本機）`}
      maxWidthClass="max-w-4xl"
      onClose={onClose}
    >
      {/* Top summary bar */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-700/80 bg-slate-900/80 p-3.5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-400/40 bg-amber-500/15 text-amber-300">
            <Zap className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs text-slate-400">全體平均算力能量</div>
            <div className="tabular-nums text-xl font-black text-amber-300">{avgEnergy}%</div>
          </div>
        </div>
        <button
          type="button"
          onClick={onResetAllDaily}
          className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/45 bg-sky-500/15 px-3.5 py-2 text-xs font-bold text-sky-200 transition-colors hover:bg-sky-500/25 whitespace-nowrap"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          重置 3 大 AI 至 100%
        </button>
      </div>

      {/* Muse Three Sisters: Weekly Manual Quota */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="text-sm font-bold text-amber-200">
            Muse 三姐妹（每週重置 · 手動輸入）
          </h3>
          <span className="text-xs text-slate-400">週期 7 天 · 低於 20% 會顯示 🪫 提醒</span>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          {museIds.map((id) => {
            const cfg = AGENT_CONFIGS[id];
            const group = BROWSER_GROUPS[cfg.groupId];
            const q = quotas[id];
            const low = isLowEnergy(q.percent);
            const weekly = getMuseWeeklyCountdown(q.lastResetTimestamp, now);
            const barColor = getEnergyBarColor(q.percent);

            return (
              <div
                key={id}
                className="flex flex-col justify-between rounded-xl border border-slate-700/90 bg-slate-900/85 p-3.5"
              >
                <div>
                  <div className="flex items-center gap-2.5">
                    <div
                      aria-hidden="true"
                      className="h-12 w-12 shrink-0 rounded-xl border border-slate-700 bg-slate-950/70"
                      style={{
                        backgroundImage: `url("${ASSETS.sprites[id]}")`,
                        backgroundSize: '300% 200%',
                        backgroundPosition: '0% 0%',
                        backgroundRepeat: 'no-repeat',
                      }}
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-sm font-bold text-white">{cfg.name}</span>
                        {low && <span title="額度低於 20%">🪫</span>}
                      </div>
                      <p className="text-[11px] text-slate-400">{group.shortLabel}</p>
                    </div>
                  </div>

                  {/* Direct Numeric Input + Slider */}
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <label
                      htmlFor={`quota-input-${id}`}
                      className="text-xs font-medium text-slate-300"
                    >
                      剩餘額度
                    </label>
                    <div className="flex items-center gap-1">
                      <input
                        id={`quota-input-${id}`}
                        data-testid={`quota-input-${id}`}
                        type="number"
                        min={0}
                        max={100}
                        inputMode="numeric"
                        value={q.percent}
                        onChange={(e) => {
                          const raw = Number.parseInt(e.target.value, 10);
                          onUpdateQuota(id, Number.isNaN(raw) ? 0 : clampEnergy(raw));
                        }}
                        className="w-16 rounded-lg border border-slate-600 bg-slate-950 px-2 py-1 text-right text-sm font-black tabular-nums text-amber-300 focus:border-amber-400 focus:outline-none"
                      />
                      <span className="text-xs font-bold text-slate-400">%</span>
                    </div>
                  </div>

                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={q.percent}
                    aria-label={`${cfg.name} 額度滑桿`}
                    onChange={(e) => onUpdateQuota(id, clampEnergy(Number(e.target.value)))}
                    className="quota-slider mt-2 w-full"
                    style={{
                      background: `linear-gradient(to right, ${barColor} ${q.percent}%, #1E293B ${q.percent}%)`,
                    }}
                  />
                </div>

                <div className="mt-3 space-y-2 border-t border-slate-800 pt-2.5">
                  <div className="flex items-center gap-1 text-[11px] text-slate-400">
                    <Clock className="h-3.5 w-3.5 shrink-0" />
                    <span className={weekly.isDue ? 'text-amber-300 font-bold' : ''}>
                      {weekly.label}
                    </span>
                  </div>
                  <button
                    type="button"
                    data-testid={`quota-reset-${id}`}
                    onClick={() => onResetQuota(id)}
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-amber-400/45 bg-amber-500/15 py-1.5 text-xs font-bold text-amber-200 transition-colors hover:bg-amber-500/25"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    每週已重置（設為 100%）
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Other 3 AIs: 24-Hour Auto-Reset */}
      <section className="mt-6 space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="text-sm font-bold text-sky-200">
            ChatGPT / Gemini / Grok（每 24 小時自動重置）
          </h3>
          <span className="text-xs text-slate-400">也可手動調整或立即歸滿</span>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          {dailyIds.map((id) => {
            const cfg = AGENT_CONFIGS[id];
            const group = BROWSER_GROUPS[cfg.groupId];
            const q = quotas[id];
            const low = isLowEnergy(q.percent);
            const daily = getDailyResetCountdown(q.lastResetTimestamp, now);
            const barColor = getEnergyBarColor(q.percent);

            return (
              <div
                key={id}
                className="flex flex-col justify-between rounded-xl border border-slate-700/90 bg-slate-900/85 p-3.5"
              >
                <div>
                  <div className="flex items-center gap-2.5">
                    <div
                      aria-hidden="true"
                      className="h-12 w-12 shrink-0 rounded-xl border border-slate-700 bg-slate-950/70"
                      style={{
                        backgroundImage: `url("${ASSETS.sprites[id]}")`,
                        backgroundSize: '300% 200%',
                        backgroundPosition: '0% 0%',
                        backgroundRepeat: 'no-repeat',
                      }}
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-sm font-bold text-white">{cfg.name}</span>
                        {low && <span title="額度低於 20%">🪫</span>}
                      </div>
                      <p className="text-[11px] text-slate-400">{group.shortLabel}</p>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between">
                    <span className="text-xs text-slate-300">目前能量</span>
                    <span className="tabular-nums text-sm font-black" style={{ color: barColor }}>
                      {q.percent}%
                    </span>
                  </div>

                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={q.percent}
                    aria-label={`${cfg.name} 能量滑桿`}
                    onChange={(e) => onUpdateQuota(id, clampEnergy(Number(e.target.value)))}
                    className="quota-slider mt-2 w-full"
                    style={{
                      background: `linear-gradient(to right, ${barColor} ${q.percent}%, #1E293B ${q.percent}%)`,
                    }}
                  />
                </div>

                <div className="mt-3 space-y-2 border-t border-slate-800 pt-2.5">
                  <div className="flex items-center gap-1 text-[11px] text-sky-300">
                    <Clock className="h-3.5 w-3.5 shrink-0" />
                    <span className="tabular-nums">{daily.label}</span>
                  </div>
                  <button
                    type="button"
                    data-testid={`quota-reset-${id}`}
                    onClick={() => onResetQuota(id)}
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-sky-400/45 bg-sky-500/15 py-1.5 text-xs font-bold text-sky-200 transition-colors hover:bg-sky-500/25"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    立即重置 100%
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </ModalShell>
  );
};
