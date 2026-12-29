import React from 'react';
import {
  ArrowRightLeft,
  BarChart3,
  ClipboardList,
  FolderOpen,
  Globe,
  History,
  Wrench,
} from 'lucide-react';
import type { ModalType } from '../types';

interface BottomActionBarProps {
  activeModal: ModalType;
  promptCount: number;
  handoverCount: number;
  onOpenModal: (modal: ModalType) => void;
}

export const BottomActionBar: React.FC<BottomActionBarProps> = ({
  activeModal,
  promptCount,
  handoverCount,
  onOpenModal,
}) => {
  const navBtnClass = (isActive: boolean) =>
    `flex min-w-[56px] flex-1 flex-col items-center justify-center gap-1 rounded-xl border px-2 py-1.5 text-[10px] font-bold transition-all focus-visible:outline-2 focus-visible:outline-amber-400 sm:min-w-[74px] sm:flex-none sm:px-3 sm:py-2 sm:text-xs whitespace-nowrap ${
      isActive
        ? 'border-amber-400 bg-amber-500/20 text-amber-200 shadow-[0_0_16px_rgba(245,158,11,0.22)]'
        : 'border-slate-700/90 bg-slate-900/90 text-slate-200 hover:border-amber-400/60 hover:bg-slate-800 hover:text-white'
    }`;

  return (
    <nav
      aria-label="指揮中心操作列"
      className="relative z-40 flex w-full flex-col gap-2 border-t border-amber-500/40 bg-[#0F172A] px-2.5 py-2.5 shadow-[0_-8px_28px_rgba(2,6,23,0.9)] md:flex-row md:items-center md:justify-between md:min-h-[72px] md:bg-[#0F172A]/98 md:px-4 md:py-2"
    >
      {/* Mobile Primary CTA on top row for easy thumb access */}
      <button
        type="button"
        onClick={() => onOpenModal('handover')}
        className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-amber-300/80 bg-gradient-to-b from-amber-400 to-amber-500 px-4 py-2.5 text-xs font-black text-slate-950 shadow-[0_4px_16px_rgba(245,158,11,0.35)] transition-transform active:scale-95 md:hidden"
      >
        <ArrowRightLeft className="h-4 w-4" />
        <span>派送交接資料</span>
      </button>

      {/* Left Group */}
      <div className="grid grid-cols-3 gap-1.5 md:flex md:items-center md:gap-2">
        <button
          type="button"
          data-testid="dock-tasks-btn"
          onClick={() => onOpenModal('browsers')}
          className={navBtnClass(activeModal === 'browsers')}
        >
          <ClipboardList className="h-4 w-4 text-amber-300" />
          <span>任務</span>
        </button>

        <button
          type="button"
          data-testid="dock-prompts-btn"
          onClick={() => onOpenModal('prompts')}
          className={navBtnClass(activeModal === 'prompts')}
        >
          <FolderOpen className="h-4 w-4 text-sky-300" />
          <span>提示詞庫</span>
          <span className="sr-only">（共 {promptCount} 筆）</span>
        </button>

        <button
          type="button"
          data-testid="dock-handover-log-btn"
          onClick={() => onOpenModal('handoverLog')}
          className={navBtnClass(activeModal === 'handoverLog')}
        >
          <History className="h-4 w-4 text-emerald-300" />
          <span>交接記錄</span>
          <span className="sr-only">（共 {handoverCount} 筆）</span>
        </button>
      </div>

      {/* Desktop Center Primary CTA: Dispatch Handover */}
      <button
        type="button"
        data-testid="dock-dispatch-handover-btn"
        onClick={() => onOpenModal('handover')}
        className="hidden shrink-0 items-center gap-1.5 rounded-xl border border-amber-300/80 bg-gradient-to-b from-amber-400 to-amber-500 px-5 py-2.5 text-sm font-black text-slate-950 shadow-[0_4px_16px_rgba(245,158,11,0.35)] transition-transform hover:from-amber-300 hover:to-amber-400 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 whitespace-nowrap md:inline-flex"
      >
        <ArrowRightLeft className="h-4 w-4" />
        <span>派送交接資料</span>
      </button>

      {/* Right Group */}
      <div className="grid grid-cols-3 gap-1.5 md:flex md:items-center md:gap-2">
        <button
          type="button"
          data-testid="dock-settings-btn"
          onClick={() => onOpenModal('settings')}
          className={navBtnClass(activeModal === 'settings')}
        >
          <Wrench className="h-4 w-4 text-amber-300" />
          <span>設備升級</span>
        </button>

        <button
          type="button"
          data-testid="dock-browsers-btn"
          onClick={() => onOpenModal('browsers')}
          className={navBtnClass(false)}
        >
          <Globe className="h-4 w-4 text-teal-300" />
          <span>瀏覽器群組</span>
        </button>

        <button
          type="button"
          data-testid="dock-stats-btn"
          onClick={() => onOpenModal('stats')}
          className={navBtnClass(activeModal === 'stats')}
        >
          <BarChart3 className="h-4 w-4 text-violet-300" />
          <span>統計數據</span>
        </button>
      </div>
    </nav>
  );
};
