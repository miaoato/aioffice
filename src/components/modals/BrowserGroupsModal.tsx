import React from 'react';
import { AlertTriangle, ExternalLink, Layers } from 'lucide-react';
import {
  AGENT_CONFIGS,
  ASSETS,
  BROWSER_GROUPS,
  BROWSER_GROUP_ORDER,
} from '../../config/assets';
import { getEnergyBarColor, isLowEnergy } from '../../game/rules';
import type { BrowserGroupId, QuotasMap, UrlsMap } from '../../types';
import { ModalShell } from './ModalShell';

interface BrowserGroupsModalProps {
  urls: UrlsMap;
  quotas: QuotasMap;
  onLaunchGroup: (groupId: BrowserGroupId) => void;
  onOpenUrl: (url: string, label: string) => void;
  onClose: () => void;
}

export const BrowserGroupsModal: React.FC<BrowserGroupsModalProps> = ({
  urls,
  quotas,
  onLaunchGroup,
  onOpenUrl,
  onClose,
}) => {
  return (
    <ModalShell
      title="三瀏覽器多帳號分流工作島"
      subtitle="點擊「一鍵開啟整組」可同時在新分頁開啟該組雙 AI；絕不使用 iframe 嵌入。"
      maxWidthClass="max-w-4xl"
      onClose={onClose}
    >
      {/* Popup blocker & shortcut helper notice */}
      <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-amber-500/35 bg-amber-950/35 px-3.5 py-2.5 text-xs leading-relaxed text-amber-100">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
        <div>
          <strong className="text-amber-300">瀏覽器分流提醒：</strong>
          若點擊「一鍵開啟整組」時瀏覽器只開了 1 個分頁，請在網址列右側允許彈出式視窗，或搭配 Chrome / Edge / Firefox 各自的獨立設定檔捷徑開啟對應帳號。
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {BROWSER_GROUP_ORDER.map((groupId) => {
          const group = BROWSER_GROUPS[groupId];
          return (
            <div
              key={groupId}
              className="flex flex-col rounded-2xl border bg-slate-900/90 p-4 shadow-lg"
              style={{ borderColor: `${group.accentColor}66` }}
            >
              <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-800">
                <div>
                  <h3 className="text-sm font-black text-white">{group.label}</h3>
                  <p className="mt-0.5 text-[11px] text-slate-400">{group.accountLabel}</p>
                </div>
                <span
                  aria-hidden="true"
                  className="mt-1 h-3 w-3 shrink-0 rounded-full"
                  style={{ backgroundColor: group.accentColor }}
                />
              </div>

              <div className="mt-3 flex-1 space-y-2.5">
                {group.agentIds.map((agentId) => {
                  const cfg = AGENT_CONFIGS[agentId];
                  const q = quotas[agentId];
                  const url = urls[agentId];
                  const low = isLowEnergy(q.percent);

                  return (
                    <div
                      key={agentId}
                      className="rounded-xl border border-slate-700/80 bg-slate-950/65 p-2.5"
                    >
                      <div className="flex items-center gap-2.5">
                        <div
                          aria-hidden="true"
                          className="h-11 w-11 shrink-0 rounded-lg border border-slate-800 bg-slate-900/80"
                          style={{
                            backgroundImage: `url("${ASSETS.sprites[agentId]}")`,
                            backgroundSize: '300% 200%',
                            backgroundPosition: '0% 0%',
                            backgroundRepeat: 'no-repeat',
                          }}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <span className="truncate text-sm font-bold text-white">
                              {cfg.name}
                              {low ? ' 🪫' : ''}
                            </span>
                            <span
                              className="tabular-nums text-xs font-bold"
                              style={{ color: getEnergyBarColor(q.percent) }}
                            >
                              {q.percent}%
                            </span>
                          </div>
                          <p className="truncate text-[11px] text-slate-400" title={url}>
                            {url}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenUrl(url, cfg.name)}
                        className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/90 py-1.5 text-xs font-semibold text-slate-100 transition-colors hover:border-amber-400/60 hover:text-amber-200"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        單獨開啟 {cfg.shortName}
                      </button>
                    </div>
                  );
                })}
              </div>

              <p className="mt-3 text-[11px] leading-relaxed text-slate-400">
                {group.shortcutHint}
              </p>

              <button
                type="button"
                data-testid={`launch-group-${groupId}`}
                onClick={() => onLaunchGroup(groupId)}
                className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-black text-slate-950 transition-transform hover:brightness-110 active:scale-[0.98]"
                style={{ backgroundColor: group.accentColor }}
              >
                <Layers className="h-4 w-4" />
                一鍵開啟整組（2 個分頁）
              </button>
            </div>
          );
        })}
      </div>
    </ModalShell>
  );
};
