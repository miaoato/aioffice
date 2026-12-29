import React, { useState } from 'react';
import {
  Activity,
  Building2,
  Download,
  FolderOpen,
  Pause,
  Play,
  ScrollText,
  Volume2,
  VolumeX,
  Zap,
  FastForward,
} from 'lucide-react';
import { formatTimeShort } from '../game/rules';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface TopHudBarProps {
  level: number;
  xpPercent: number;
  avgEnergy: number;
  todayHandovers: number;
  promptCount: number;
  statusLabel: '順暢' | '忙碌' | '休息中';
  statusTone: 'emerald' | 'amber' | 'slate';
  isPaused: boolean;
  speed: 1 | 2;
  soundEnabled: boolean;
  totalDaysActive: number;
  now: number;
  onOpenStats: () => void;
  onOpenQuotas: () => void;
  onOpenHandoverLog: () => void;
  onOpenPrompts: () => void;
  onTogglePause: () => void;
  onToggleSpeed: () => void;
  onToggleSound: () => void;
}

export const TopHudBar: React.FC<TopHudBarProps> = ({
  level,
  xpPercent,
  avgEnergy,
  todayHandovers,
  promptCount,
  statusLabel,
  statusTone,
  isPaused,
  speed,
  soundEnabled,
  totalDaysActive,
  now,
  onOpenStats,
  onOpenQuotas,
  onOpenHandoverLog,
  onOpenPrompts,
  onTogglePause,
  onToggleSpeed,
  onToggleSound,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  const statusClasses =
    statusTone === 'emerald'
      ? 'text-emerald-300 border-emerald-500/40 bg-emerald-950/75'
      : statusTone === 'amber'
      ? 'text-amber-300 border-amber-500/40 bg-amber-950/75'
      : 'text-slate-300 border-slate-500/40 bg-slate-800/85';

  return (
    <>
      <header className="relative z-40 flex w-full flex-wrap items-center justify-between gap-2 border-b border-amber-500/40 bg-[#0F172A] px-2.5 py-2 shadow-[0_8px_28px_rgba(2,6,23,0.9)] sm:px-4 md:flex-nowrap md:min-h-[68px] md:bg-[#0F172A]/98 lg:min-h-[76px]">
        {/* Left: Command Center Level Badge */}
        <button
          type="button"
          onClick={onOpenStats}
          className="group flex shrink-0 items-center gap-2.5 rounded-xl border border-slate-600/80 bg-gradient-to-b from-slate-800/95 to-slate-900/95 px-2.5 py-1.5 text-left shadow-inner transition-colors hover:border-amber-400/70 focus-visible:outline-2 focus-visible:outline-amber-400"
          aria-label={`Atomiao AI 指揮中心 Lv.${level}，點擊檢視統計數據`}
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-amber-400/40 bg-amber-500/15 text-amber-300">
            <Building2 className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 whitespace-nowrap">
              <span className="text-xs font-black tracking-tight text-white sm:text-sm">
                Atomiao AI 指揮中心
              </span>
            </div>
            <div className="mt-0.5 flex items-center gap-2">
              <span className="tabular-nums text-[10px] font-bold text-amber-300">
                指揮中心 Lv.{level}
              </span>
              <span
                aria-hidden="true"
                className="hidden h-1.5 w-16 overflow-hidden rounded-full bg-slate-950 ring-1 ring-slate-700 sm:block"
              >
                <span
                  className="block h-full bg-gradient-to-r from-amber-500 to-yellow-300 transition-all duration-300"
                  style={{ width: `${xpPercent}%` }}
                />
              </span>
            </div>
          </div>
        </button>

        {/* Center: Live Resource Counters */}
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          {/* Energy Bar */}
          <button
            type="button"
            data-testid="hud-energy-btn"
            onClick={onOpenQuotas}
            className="flex shrink-0 items-center gap-2 rounded-xl border border-amber-500/40 bg-slate-900/90 px-2.5 py-1.5 transition-colors hover:border-amber-400 hover:bg-slate-800/95 focus-visible:outline-2 focus-visible:outline-amber-400"
            aria-label={`算力能量 ${avgEnergy}%，點擊開啟 6 位角色額度總覽`}
          >
            <Zap className="h-4 w-4 shrink-0 text-amber-400" />
            <div className="text-left">
              <div className="whitespace-nowrap text-[11px] font-bold text-amber-100">
                算力能量: <span className="tabular-nums text-amber-300">{avgEnergy}%</span>
              </div>
              <div className="mt-0.5 h-1.5 w-20 overflow-hidden rounded-full bg-slate-950 ring-1 ring-slate-700 sm:w-24">
                <div
                  className="h-full transition-all duration-300"
                  style={{
                    width: `${avgEnergy}%`,
                    background:
                      avgEnergy < 20
                        ? '#EF4444'
                        : avgEnergy < 50
                        ? 'linear-gradient(90deg,#D97706,#FBBF24)'
                        : 'linear-gradient(90deg,#F59E0B,#FDE047)',
                  }}
                />
              </div>
            </div>
          </button>

          {/* Handover Today */}
          <button
            type="button"
            data-testid="hud-handovers-btn"
            onClick={onOpenHandoverLog}
            className="flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/90 px-2.5 py-1.5 text-left transition-colors hover:border-amber-400/60 hover:bg-slate-800/90 focus-visible:outline-2 focus-visible:outline-amber-400"
            aria-label={`今日交接 ${todayHandovers} 筆，點擊開啟交接記錄`}
          >
            <FolderOpen className="h-4 w-4 shrink-0 text-amber-300" />
            <div>
              <div className="whitespace-nowrap text-[10px] leading-tight text-slate-400">
                今日交接
              </div>
              <div className="tabular-nums text-xs font-black leading-tight text-amber-200 sm:text-sm">
                {todayHandovers}
              </div>
            </div>
          </button>

          {/* Prompt Library Count */}
          <button
            type="button"
            data-testid="hud-prompts-btn"
            onClick={onOpenPrompts}
            className="flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/90 px-2.5 py-1.5 text-left transition-colors hover:border-amber-400/60 hover:bg-slate-800/90 focus-visible:outline-2 focus-visible:outline-amber-400"
            aria-label={`提示詞庫 ${promptCount} 筆，點擊開啟提示詞庫`}
          >
            <ScrollText className="h-4 w-4 shrink-0 text-sky-300" />
            <div>
              <div className="whitespace-nowrap text-[10px] leading-tight text-slate-400">
                提示詞庫
              </div>
              <div className="tabular-nums text-xs font-black leading-tight text-sky-200 sm:text-sm">
                {promptCount}
              </div>
            </div>
          </button>

          {/* System Status */}
          <div
            className={`flex shrink-0 items-center gap-1.5 rounded-xl border px-2.5 py-1.5 ${statusClasses}`}
            aria-label={`系統狀態：${statusLabel}`}
          >
            <Activity className="h-3.5 w-3.5 shrink-0" />
            <div>
              <div className="whitespace-nowrap text-[10px] leading-tight opacity-80">
                系統狀態
              </div>
              <div className="whitespace-nowrap text-xs font-bold leading-tight">
                {statusLabel}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Playback Controls & Clock */}
        <div className="flex shrink-0 items-center gap-1.5">
          <div className="flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-900/95 p-1">
            <button
              type="button"
              data-testid="hud-pause-btn"
              onClick={onTogglePause}
              aria-label={isPaused ? '繼續模擬' : '暫停模擬'}
              title={isPaused ? '繼續模擬' : '暫停模擬'}
              className={`flex h-7 w-7 items-center justify-center rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-amber-400 ${
                isPaused
                  ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                  : 'text-slate-200 hover:bg-slate-700/80 hover:text-white'
              }`}
            >
              {isPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              data-testid="hud-speed-btn"
              onClick={onToggleSpeed}
              aria-label={`切換模擬速度，目前為 ${speed}x`}
              title={`目前速度 ${speed}x，點擊切換`}
              className={`inline-flex h-7 items-center gap-0.5 rounded-lg px-2 text-xs font-bold tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-amber-400 ${
                speed === 2
                  ? 'bg-amber-500/25 text-amber-300 ring-1 ring-amber-400/50'
                  : 'text-slate-200 hover:bg-slate-700/80 hover:text-white'
              }`}
            >
              <FastForward className="h-3 w-3" />
              <span>{speed}x</span>
            </button>
            <button
              type="button"
              onClick={onToggleSound}
              aria-label={soundEnabled ? '關閉提示音效' : '開啟提示音效'}
              title={soundEnabled ? '音效開啟' : '音效靜音'}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-300 transition-colors hover:bg-slate-700/80 hover:text-white focus-visible:outline-2 focus-visible:outline-amber-400"
            >
              {soundEnabled ? (
                <Volume2 className="h-3.5 w-3.5" />
              ) : (
                <VolumeX className="h-3.5 w-3.5 text-slate-500" />
              )}
            </button>
          </div>

          <div className="hidden items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/90 px-2.5 py-1.5 text-xs font-mono tabular-nums text-slate-200 lg:flex">
            <span className="text-amber-300">{formatTimeShort(now)}</span>
            <span aria-hidden="true" className="text-slate-600">
              |
            </span>
            <span className="font-sans text-[11px] text-slate-300">第 {totalDaysActive} 天</span>
          </div>

          {!isInstalled && (isInstallable || isIOS) && (
            <button
              type="button"
              onClick={() => {
                if (isInstallable) {
                  void install();
                } else {
                  setShowIOSGuide(true);
                }
              }}
              className="inline-flex h-9 items-center gap-1 rounded-xl border border-amber-400/50 bg-amber-500/15 px-2.5 text-xs font-bold text-amber-200 transition-colors hover:bg-amber-500/25 whitespace-nowrap"
              title="安裝到桌面或主畫面"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">安裝 App</span>
            </button>
          )}
        </div>
      </header>

      {/* iOS Safari Install Guide Modal */}
      {showIOSGuide && (
        <div
          className="fixed inset-0 z-[2000] flex items-center justify-center bg-slate-950/75 p-4"
          onClick={() => setShowIOSGuide(false)}
        >
          <div
            className="anim-modal w-full max-w-sm rounded-2xl border border-amber-400/40 bg-[#0F172A] p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-bold text-white">安裝到 iPhone / iPad 主畫面</h3>
            <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-sm text-slate-300">
              <li>
                點擊 Safari 工具列上的 <strong className="text-amber-300">分享</strong> 按鈕。
              </li>
              <li>
                往下滑動並選擇 <strong className="text-amber-300">加入主畫面</strong>。
              </li>
            </ol>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-4 w-full rounded-xl bg-amber-500 py-2 text-sm font-bold text-slate-950 transition-colors hover:bg-amber-400"
            >
              我知道了
            </button>
          </div>
        </div>
      )}
    </>
  );
};
