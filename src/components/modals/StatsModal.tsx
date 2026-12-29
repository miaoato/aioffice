import React from 'react';
import { Award, ArrowRightLeft, Layers, ScrollText, Zap } from 'lucide-react';
import {
  AGENT_CONFIGS,
  BROWSER_GROUPS,
  BROWSER_GROUP_ORDER,
} from '../../config/assets';
import { getEnergyBarColor } from '../../game/rules';
import type { HandoverRecord, QuotasMap } from '../../types';
import { ModalShell } from './ModalShell';

interface StatsModalProps {
  level: number;
  xpPercent: number;
  totalXp: number;
  nextThreshold: number;
  avgEnergy: number;
  todayHandovers: number;
  totalHandovers: number;
  promptCount: number;
  totalDaysActive: number;
  quotas: QuotasMap;
  handovers: HandoverRecord[];
  onClose: () => void;
}

export const StatsModal: React.FC<StatsModalProps> = ({
  level,
  xpPercent,
  totalXp,
  nextThreshold,
  avgEnergy,
  todayHandovers,
  totalHandovers,
  promptCount,
  totalDaysActive,
  quotas,
  handovers,
  onClose,
}) => {
  const handoverPairs = new Map<string, number>();
  for (const h of handovers) {
    const key = `${AGENT_CONFIGS[h.fromAgentId].shortName} → ${AGENT_CONFIGS[h.toAgentId].shortName}`;
    handoverPairs.set(key, (handoverPairs.get(key) ?? 0) + 1);
  }
  const topPairs = Array.from(handoverPairs.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4);

  return (
    <ModalShell
      title={`指揮中心 Lv.${level} 統計數據`}
      subtitle={`已連續營運第 ${totalDaysActive} 天 · 每完成 1 次交接 +25 XP，新增 1 則提示詞 +15 XP`}
      maxWidthClass="max-w-2xl"
      onClose={onClose}
    >
      {/* XP Bar */}
      <div className="mb-5 rounded-xl border border-amber-500/35 bg-slate-900/90 p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Award className="h-5 w-5 text-amber-400" />
            <span className="text-sm font-black text-white">指揮中心 Lv.{level}</span>
          </div>
          <span className="tabular-nums text-xs font-bold text-amber-300">
            {totalXp} / {nextThreshold} XP（{xpPercent}%）
          </span>
        </div>
        <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-950">
          <div
            className="h-full bg-gradient-to-r from-amber-500 to-yellow-300 transition-all duration-300"
            style={{ width: `${xpPercent}%` }}
          />
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-700/80 bg-slate-900/80 p-3">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
            <Zap className="h-3.5 w-3.5 text-amber-400" />
            平均算力
          </div>
          <div className="mt-1 tabular-nums text-xl font-black text-amber-300">{avgEnergy}%</div>
        </div>
        <div className="rounded-xl border border-slate-700/80 bg-slate-900/80 p-3">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
            <ArrowRightLeft className="h-3.5 w-3.5 text-emerald-400" />
            今日交接
          </div>
          <div className="mt-1 tabular-nums text-xl font-black text-emerald-300">
            {todayHandovers}
          </div>
        </div>
        <div className="rounded-xl border border-slate-700/80 bg-slate-900/80 p-3">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
            <Layers className="h-3.5 w-3.5 text-sky-400" />
            累計交接
          </div>
          <div className="mt-1 tabular-nums text-xl font-black text-sky-300">{totalHandovers}</div>
        </div>
        <div className="rounded-xl border border-slate-700/80 bg-slate-900/80 p-3">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
            <ScrollText className="h-3.5 w-3.5 text-violet-400" />
            提示詞庫
          </div>
          <div className="mt-1 tabular-nums text-xl font-black text-violet-300">
            {promptCount}
          </div>
        </div>
      </div>

      {/* Per-Island Average Energy */}
      <section className="mt-5 space-y-2.5">
        <h3 className="text-sm font-bold text-slate-200">各瀏覽器工作島剩餘算力</h3>
        <div className="space-y-2">
          {BROWSER_GROUP_ORDER.map((groupId) => {
            const group = BROWSER_GROUPS[groupId];
            const avg = Math.round(
              (quotas[group.agentIds[0]].percent + quotas[group.agentIds[1]].percent) / 2
            );
            return (
              <div
                key={groupId}
                className="rounded-xl border border-slate-800 bg-slate-900/70 px-3.5 py-2.5"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-white">{group.islandTitle}</span>
                  <span className="tabular-nums font-bold" style={{ color: getEnergyBarColor(avg) }}>
                    平均 {avg}%
                  </span>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-950">
                  <div
                    className="h-full transition-all duration-300"
                    style={{ width: `${avg}%`, backgroundColor: group.accentColor }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Top Handover Pairs */}
      <section className="mt-5 space-y-2">
        <h3 className="text-sm font-bold text-slate-200">熱門跨島交接組合</h3>
        {topPairs.length === 0 ? (
          <p className="text-xs text-slate-400">尚無交接資料，快點擊「派送交接資料」開始協作。</p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {topPairs.map(([pair, count]) => (
              <div
                key={pair}
                className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-2 text-xs"
              >
                <span className="font-medium text-slate-200">{pair}</span>
                <span className="tabular-nums font-bold text-amber-300">{count} 次</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </ModalShell>
  );
};
