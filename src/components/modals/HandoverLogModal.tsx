import React, { useMemo, useState } from 'react';
import { ArrowRight, Copy, Search, Trash2 } from 'lucide-react';
import { AGENT_CONFIGS } from '../../config/assets';
import { formatDateTimeTW } from '../../game/rules';
import type { HandoverRecord } from '../../types';
import { ModalShell } from './ModalShell';

interface HandoverLogModalProps {
  handovers: HandoverRecord[];
  onCopy: (text: string, label: string) => void;
  onClearAll: () => void;
  onClose: () => void;
}

export const HandoverLogModal: React.FC<HandoverLogModalProps> = ({
  handovers,
  onCopy,
  onClearAll,
  onClose,
}) => {
  const [search, setSearch] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...handovers]
      .sort((a, b) => b.timestamp - a.timestamp)
      .filter((item) => {
        if (!q) return true;
        const fromName = AGENT_CONFIGS[item.fromAgentId].name.toLowerCase();
        const toName = AGENT_CONFIGS[item.toAgentId].name.toLowerCase();
        return (
          fromName.includes(q) ||
          toName.includes(q) ||
          item.note.toLowerCase().includes(q) ||
          (item.promptTitle?.toLowerCase().includes(q) ?? false)
        );
      });
  }, [handovers, search]);

  return (
    <ModalShell
      title="交接記錄"
      subtitle={`依時間倒序顯示所有跨島資料交接歷史（共 ${handovers.length} 筆）。`}
      maxWidthClass="max-w-3xl"
      onClose={onClose}
    >
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="搜尋角色名稱或交接內容..."
            aria-label="搜尋交接記錄"
            className="w-full rounded-xl border border-slate-700 bg-slate-950 pl-9 pr-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
          />
        </div>

        {handovers.length > 0 && !confirmClear && (
          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/40 bg-red-950/40 px-3 py-2 text-xs font-bold text-red-200 transition-colors hover:bg-red-900/50 whitespace-nowrap"
          >
            <Trash2 className="h-3.5 w-3.5" />
            清空記錄
          </button>
        )}

        {confirmClear && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                onClearAll();
                setConfirmClear(false);
              }}
              className="rounded-xl bg-red-600 px-3 py-2 text-xs font-bold text-white hover:bg-red-500"
            >
              確定清空
            </button>
            <button
              type="button"
              onClick={() => setConfirmClear(false)}
              className="rounded-xl border border-slate-600 bg-slate-800 px-3 py-2 text-xs font-bold text-slate-200 hover:bg-slate-700"
            >
              取消
            </button>
          </div>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-700 py-10 text-center text-sm text-slate-400">
          目前尚無符合條件的交接記錄。
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((item) => {
            const fromCfg = AGENT_CONFIGS[item.fromAgentId];
            const toCfg = AGENT_CONFIGS[item.toAgentId];
            return (
              <article
                key={item.id}
                className="rounded-xl border border-slate-700/80 bg-slate-900/80 p-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold">
                    <span style={{ color: fromCfg.accentColor }}>{fromCfg.name}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-slate-500" />
                    <span style={{ color: toCfg.accentColor }}>{toCfg.name}</span>
                    {item.promptTitle && (
                      <span className="font-normal text-amber-300/90">
                        · {item.promptTitle}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <time className="tabular-nums text-[11px] text-slate-400">
                      {formatDateTimeTW(item.timestamp)}
                    </time>
                    <button
                      type="button"
                      onClick={() => onCopy(item.note, '交接內容')}
                      aria-label={`複製 ${fromCfg.name} 交接給 ${toCfg.name} 的內容`}
                      className="rounded-md border border-slate-700 bg-slate-800 p-1 text-slate-300 hover:border-amber-400/60 hover:text-amber-200"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-slate-200">
                  {item.note}
                </p>
              </article>
            );
          })}
        </div>
      )}
    </ModalShell>
  );
};
