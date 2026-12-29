import React from 'react';
import { ArrowRightLeft, ExternalLink } from 'lucide-react';
import {
  AGENT_CONFIGS,
  AGENT_ORDER,
  ASSETS,
  BROWSER_GROUPS,
  BROWSER_GROUP_ORDER,
  OFFICE_WAYPOINTS,
} from '../config/assets';
import type {
  AgentId,
  AgentRuntimeState,
  AgentState,
  BrowserGroupId,
  FloatingNotice,
  HandoverPacket,
  QuotasMap,
  UrlsMap,
} from '../types';
import { AgentPopover } from './AgentPopover';
import { AgentSprite } from './AgentSprite';

interface OfficeStageProps {
  runtimes: Record<AgentId, AgentRuntimeState>;
  quotas: QuotasMap;
  urls: UrlsMap;
  selectedAgentId: AgentId | null;
  isPaused: boolean;
  speed: 1 | 2;
  now: number;
  failedSprites: Partial<Record<AgentId, boolean>>;
  bgFailed: boolean;
  floatingNotices: FloatingNotice[];
  activePacket: HandoverPacket | null;
  onBgError: () => void;
  onSelectAgent: (id: AgentId | null) => void;
  onUpdateQuota: (id: AgentId, percent: number) => void;
  onResetQuota: (id: AgentId) => void;
  onOpenUrl: (url: string, label: string) => void;
  onLaunchGroup: (groupId: BrowserGroupId) => void;
  onForceState: (id: AgentId, state: AgentState) => void;
  onStartHandover: (fromAgentId?: AgentId) => void;
}

export const OfficeStage: React.FC<OfficeStageProps> = ({
  runtimes,
  quotas,
  urls,
  selectedAgentId,
  isPaused,
  speed,
  now,
  failedSprites,
  bgFailed,
  floatingNotices,
  activePacket,
  onBgError,
  onSelectAgent,
  onUpdateQuota,
  onResetQuota,
  onOpenUrl,
  onLaunchGroup,
  onForceState,
  onStartHandover,
}) => {
  return (
    <div
      data-testid="office-stage"
      className="relative mx-auto w-full max-w-[1440px] overflow-hidden bg-[#0A1428] select-none shadow-[0_20px_60px_rgba(0,0,0,0.8)]"
      style={{ aspectRatio: '16 / 9' }}
    >
      {/* Background Isometric Office Image */}
      {!bgFailed ? (
        <img
          src={ASSETS.officeBackground}
          alt="Atomiao AI 指揮中心 2.5D 等角辦公室場景，包含 Chrome 群組島、Edge 群組島、Firefox 群組島與中央資料交接區"
          onError={onBgError}
          draggable={false}
          className="h-full w-full object-cover pointer-events-none"
          style={{ objectPosition: 'center center' }}
        />
      ) : (
        <div
          className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#0F172A] via-[#1E293B] to-[#0B1222]"
          aria-label="辦公室背景載入失敗，已啟用備援畫布"
        >
          <p className="text-sm text-slate-400">
            背景圖暫時無法載入，請確認 ASSETS.officeBackground 路徑
          </p>
        </div>
      )}

      {/* Opaque navy edge bands cleanly hiding the static baked-in top/bottom HUD artwork */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[10.8%] bg-[#0F172A] border-b border-amber-500/25"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[12.8%] bg-[#0F172A] border-t border-amber-500/25"
      />
      {/* Cleanly mask top-left XP sliver & top-right baked-in static currency pill ($9,850) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-[9.5%] h-[6.5%] w-[21.5%] rounded-br-xl bg-[#0F172A]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-0 top-[9.0%] h-[8.6%] w-[13.8%] rounded-bl-xl bg-[#0F172A]"
      />

      {/* Click empty floor area to close popover */}
      <div
        aria-hidden="true"
        onClick={() => onSelectAgent(null)}
        className="absolute inset-0 z-0"
      />

      {/* Crisp Interactive Isometric Wall Sign Plaques covering garbled baked-in signs */}
      {BROWSER_GROUP_ORDER.map((groupId) => {
        const group = BROWSER_GROUPS[groupId];
        const skewClass =
          groupId === 'chrome'
            ? 'md:-skew-y-[18deg] md:min-w-[168px]'
            : groupId === 'edge'
            ? 'md:skew-y-[18deg] md:min-w-[148px]'
            : 'md:skew-y-[18deg] md:min-w-[164px]';
        return (
          <button
            key={groupId}
            type="button"
            data-testid={`island-sign-${groupId}`}
            onClick={() => onLaunchGroup(groupId)}
            title={`點擊一鍵開啟 ${group.label}`}
            style={{
              left: `${group.signPos.x}%`,
              top: `${group.signPos.y}%`,
              borderColor: `${group.accentColor}`,
            }}
            className={`group absolute z-20 -translate-x-1/2 -translate-y-1/2 inline-flex items-center justify-center gap-1 rounded-md border bg-[#0F172A]/96 px-1.5 py-0.5 text-[9px] font-black tracking-wide text-white shadow-[0_6px_18px_rgba(2,6,23,0.82)] transition-all hover:scale-105 hover:bg-[#172542] focus-visible:outline-2 focus-visible:outline-amber-400 md:gap-1.5 md:rounded-xl md:border-2 md:px-4 md:py-2 md:text-xs whitespace-nowrap ${skewClass}`}
          >
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 rounded-full shrink-0 md:h-2.5 md:w-2.5"
              style={{ backgroundColor: group.accentColor }}
            />
            <span className="md:hidden">{group.shortLabel}</span>
            <span className="hidden md:inline">{group.islandTitle}</span>
            <ExternalLink className="hidden h-3 w-3 opacity-75 transition-opacity group-hover:opacity-100 md:inline-block" />
          </button>
        );
      })}

      {/* Central Meeting & Data Handover Zone Hotspot */}
      <button
        type="button"
        data-testid="central-handover-hub"
        onClick={() => onStartHandover()}
        style={{
          left: `${OFFICE_WAYPOINTS.handoverHub.x}%`,
          top: `${OFFICE_WAYPOINTS.handoverHub.y}%`,
        }}
        aria-label="中央資料交接區，點擊派送交接資料"
        className="group absolute z-10 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center focus-visible:outline-2 focus-visible:outline-amber-400"
      >
        <span
          aria-hidden="true"
          className="anim-hub-ring pointer-events-none absolute left-1/2 top-1/2 h-16 w-24 rounded-full border-2 border-amber-400/60"
        />
        <span className="relative flex items-center gap-1 rounded-full border border-amber-400/75 bg-[#0F172A]/92 px-2 py-0.5 text-[9px] font-bold text-amber-200 shadow-[0_8px_22px_rgba(2,6,23,0.75)] transition-all group-hover:scale-105 group-hover:border-amber-300 group-hover:bg-amber-500 group-hover:text-slate-950 whitespace-nowrap md:gap-1.5 md:px-3 md:py-1.5 md:text-xs">
          <ArrowRightLeft className="h-2.5 w-2.5 md:h-3.5 md:w-3.5" />
          <span>資料交接區</span>
        </span>
      </button>

      {/* Active Flying Handover Data Packet Visual */}
      {activePacket && (
        <div
          key={activePacket.id}
          aria-hidden="true"
          style={{
            left: `${(activePacket.fromX + activePacket.toX) / 2}%`,
            top: `${(activePacket.fromY + activePacket.toY) / 2 - 4}%`,
            zIndex: 950,
          }}
          className="anim-packet pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full border border-amber-200 bg-amber-400 px-2.5 py-0.5 text-[10px] font-black text-slate-950"
        >
          資料交接中 → {AGENT_CONFIGS[activePacket.toId].shortName}
        </div>
      )}

      {/* 6 Autonomous AI Agent Sprites */}
      {AGENT_ORDER.map((id) => (
        <AgentSprite
          key={id}
          runtime={runtimes[id]}
          quota={quotas[id]}
          isSelected={selectedAgentId === id}
          isPaused={isPaused}
          speed={speed}
          imageFailed={Boolean(failedSprites[id])}
          onSelect={(clickedId) =>
            onSelectAgent(selectedAgentId === clickedId ? null : clickedId)
          }
        />
      ))}

      {/* Floating "+1 交接完成！" Notices */}
      {floatingNotices.map((notice) => (
        <div
          key={notice.id}
          style={{
            left: `${notice.x}%`,
            top: `${Math.max(notice.y - 12, 16)}%`,
            zIndex: 1100,
          }}
          className="anim-float-up pointer-events-none absolute -translate-x-1/2 whitespace-nowrap rounded-full border border-amber-300 bg-amber-500 px-3 py-1 text-xs font-black text-slate-950 shadow-[0_8px_20px_rgba(245,158,11,0.5)]"
        >
          {notice.text}
        </div>
      ))}

      {/* Inline Agent Action Popover */}
      {selectedAgentId && (
        <AgentPopover
          agentId={selectedAgentId}
          runtime={runtimes[selectedAgentId]}
          quota={quotas[selectedAgentId]}
          url={urls[selectedAgentId]}
          now={now}
          onClose={() => onSelectAgent(null)}
          onUpdateQuota={onUpdateQuota}
          onResetQuota={onResetQuota}
          onOpenUrl={onOpenUrl}
          onForceState={onForceState}
          onStartHandover={(fromId) => {
            onSelectAgent(null);
            onStartHandover(fromId);
          }}
        />
      )}
    </div>
  );
};
