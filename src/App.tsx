import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { WifiOff } from 'lucide-react';
import {
  AGENT_CONFIGS,
  AGENT_ORDER,
  ASSETS,
  BROWSER_GROUPS,
  OFFICE_WAYPOINTS,
} from './config/assets';
import {
  applyAutoResets,
  clampEnergy,
  computeAverageEnergy,
  computeCommandLevel,
  computeSystemStatus,
  countTodayHandovers,
  getTransitionDelayMs,
  isDailyAutoAgent,
  pickNextAgentAction,
  validateBackupPayload,
} from './game/rules';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import type {
  AgentId,
  AgentRuntimeState,
  AgentState,
  AppDataSnapshot,
  BrowserGroupId,
  FloatingNotice,
  HandoverPacket,
  ModalType,
  PromptItem,
  UrlsMap,
} from './types';
import { playUiTone } from './utils/sound';
import {
  createDefaultSnapshot,
  downloadJsonBackup,
  loadSnapshot,
  saveSnapshot,
} from './utils/storage';
import { BottomActionBar } from './components/BottomActionBar';
import { OfficeStage } from './components/OfficeStage';
import { TopHudBar } from './components/TopHudBar';
import { BrowserGroupsModal } from './components/modals/BrowserGroupsModal';
import { HandoverLogModal } from './components/modals/HandoverLogModal';
import { HandoverModal } from './components/modals/HandoverModal';
import { PromptsModal } from './components/modals/PromptsModal';
import { QuotaModal } from './components/modals/QuotaModal';
import { SettingsModal } from './components/modals/SettingsModal';
import { StatsModal } from './components/modals/StatsModal';

function buildInitialRuntimes(now: number): Record<AgentId, AgentRuntimeState> {
  const initialPoses: Record<AgentId, AgentState> = {
    muse1: 'working',
    chatgpt: 'working',
    muse2: 'working',
    gemini: 'working',
    muse3: 'working',
    grok: 'working',
  };

  const map = {} as Record<AgentId, AgentRuntimeState>;
  AGENT_ORDER.forEach((id, idx) => {
    const cfg = AGENT_CONFIGS[id];
    const startState = initialPoses[id];
    const pos = cfg.deskPos;
    map[id] = {
      id,
      state: startState,
      prevState: startState,
      x: pos.x,
      y: pos.y,
      targetX: pos.x,
      targetY: pos.y,
      flipX: false,
      speech: null,
      speechUntil: 0,
      nextTransitionAt: now + 5000 + idx * 1400,
      isMoving: false,
    };
  });
  return map;
}

export default function App() {
  const isOnline = useOnlineStatus();

  const initialLoad = useMemo(() => loadSnapshot(), []);
  const [snapshot, setSnapshot] = useState<AppDataSnapshot>(initialLoad.snapshot);
  const [now, setNow] = useState<number>(() => Date.now());
  const [runtimes, setRuntimes] = useState<Record<AgentId, AgentRuntimeState>>(() =>
    buildInitialRuntimes(Date.now())
  );

  const [selectedAgentId, setSelectedAgentId] = useState<AgentId | null>(null);
  const [activeModal, setActiveModal] = useState<ModalType>('none');
  const [handoverFromId, setHandoverFromId] = useState<AgentId>('muse1');
  const [floatingNotices, setFloatingNotices] = useState<FloatingNotice[]>([]);
  const [activePacket, setActivePacket] = useState<HandoverPacket | null>(null);
  const [toast, setToast] = useState<{ id: number; text: string; tone: 'amber' | 'emerald' | 'red' } | null>(null);
  const [bgFailed, setBgFailed] = useState(false);
  const [failedSprites, setFailedSprites] = useState<Partial<Record<AgentId, boolean>>>({});

  const quotasRef = useRef(snapshot.quotas);
  const settingsRef = useRef(snapshot.settings);
  const toastTimerRef = useRef<number | null>(null);
  const moveTimersRef = useRef<Partial<Record<AgentId, number>>>({});

  useEffect(() => {
    quotasRef.current = snapshot.quotas;
  }, [snapshot.quotas]);

  useEffect(() => {
    settingsRef.current = snapshot.settings;
  }, [snapshot.settings]);

  // Persist to localStorage on every snapshot update
  useEffect(() => {
    saveSnapshot(snapshot);
  }, [snapshot]);

  // Mirror simulation state on body dataset for testability
  useEffect(() => {
    document.body.dataset.state = snapshot.settings.isPaused ? 'paused' : 'playing';
  }, [snapshot.settings.isPaused]);

  const showToast = useCallback(
    (text: string, tone: 'amber' | 'emerald' | 'red' = 'amber') => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
      setToast({ id: Date.now(), text, tone });
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
      }, 3200);
    },
    []
  );

  // Notify user if any 24h agents were auto-reset on initial boot
  useEffect(() => {
    if (initialLoad.autoResetCount > 0) {
      showToast(`已滿 24 小時，自動將 ${initialLoad.autoResetCount} 位 AI 能量重置為 100%！`, 'emerald');
    }
  }, [initialLoad.autoResetCount, showToast]);

  // Preload sprite sheets and detect missing assets gracefully
  useEffect(() => {
    AGENT_ORDER.forEach((id) => {
      const img = new Image();
      img.onload = () => {
        setFailedSprites((prev) => (prev[id] ? { ...prev, [id]: false } : prev));
      };
      img.onerror = () => {
        setFailedSprites((prev) => ({ ...prev, [id]: true }));
      };
      img.src = ASSETS.sprites[id];
    });
  }, []);

  // Periodic clock & 24-hour auto-reset check (every 30s)
  useEffect(() => {
    const tick = window.setInterval(() => {
      const current = Date.now();
      setNow(current);
      setSnapshot((prev) => {
        const { quotas, resetIds } = applyAutoResets(prev.quotas, current);
        if (resetIds.length === 0) return prev;
        const names = resetIds.map((id) => AGENT_CONFIGS[id].shortName).join('、');
        showToast(`${names} 已滿 24 小時，自動回復 100% 能量！`, 'emerald');
        return { ...prev, quotas };
      });
    }, 30_000);

    return () => window.clearInterval(tick);
  }, [showToast]);

  // Autonomous agent state machine (every 6-12 seconds per agent, respects pause & 1x/2x speed)
  useEffect(() => {
    const moveAgentTo = (
      id: AgentId,
      nextState: AgentState,
      targetX: number,
      targetY: number,
      speech: string | null,
      ts: number
    ) => {
      const speed = settingsRef.current.speed;
      const moveDurationMs = speed === 2 ? 1550 : 2800;
      const nextDelay = getTransitionDelayMs(speed);

      setRuntimes((prev) => {
        const cur = prev[id];
        const dist = Math.hypot(targetX - cur.x, targetY - cur.y);
        const shouldWalk = dist > 3.5;
        const cfg = AGENT_CONFIGS[id];
        const movingRight = targetX > cur.x + 0.5;
        const movingLeft = targetX < cur.x - 0.5;
        const flipX = shouldWalk
          ? cfg.facingRightByDefault
            ? movingLeft
            : movingRight
          : false;

        return {
          ...prev,
          [id]: {
            ...cur,
            prevState: cur.state,
            state: nextState,
            x: targetX,
            y: targetY,
            targetX,
            targetY,
            flipX,
            speech: speech ?? cur.speech,
            speechUntil: speech ? ts + 4200 : cur.speechUntil,
            nextTransitionAt: ts + nextDelay,
            isMoving: shouldWalk,
          },
        };
      });

      const prevTimer = moveTimersRef.current[id];
      if (prevTimer) window.clearTimeout(prevTimer);
      moveTimersRef.current[id] = window.setTimeout(() => {
        setRuntimes((prev) => ({
          ...prev,
          [id]: {
            ...prev[id],
            isMoving: false,
            flipX: false,
          },
        }));
      }, moveDurationMs);
    };

    const interval = window.setInterval(() => {
      if (settingsRef.current.isPaused) return;
      const ts = Date.now();

      setRuntimes((prev) => {
        let changed = false;
        const next = { ...prev };

        for (const id of AGENT_ORDER) {
          const agent = prev[id];
          // Clear expired speech bubble
          if (agent.speech && ts > agent.speechUntil) {
            next[id] = { ...next[id], speech: null };
            changed = true;
          }
          // Check scheduled state transition
          if (ts >= agent.nextTransitionAt) {
            const energy = quotasRef.current[id].percent;
            const action = pickNextAgentAction(id, energy, agent.state);
            moveAgentTo(id, action.nextState, action.target.x, action.target.y, action.speech, ts);
            return prev;
          }
        }
        return changed ? next : prev;
      });
    }, 550);

    return () => {
      window.clearInterval(interval);
    };
  }, []);

  // Cleanup movement timers on unmount
  useEffect(() => {
    const timers = moveTimersRef.current;
    return () => {
      Object.values(timers).forEach((t) => {
        if (t) window.clearTimeout(t);
      });
    };
  }, []);

  // Computed metrics
  const avgEnergy = useMemo(() => computeAverageEnergy(snapshot.quotas), [snapshot.quotas]);
  const systemStatus = useMemo(
    () => computeSystemStatus(avgEnergy, snapshot.settings.isPaused),
    [avgEnergy, snapshot.settings.isPaused]
  );
  const todayHandovers = useMemo(
    () => countTodayHandovers(snapshot.handovers, now),
    [snapshot.handovers, now]
  );
  const commandStats = useMemo(
    () => computeCommandLevel(snapshot.handovers.length, snapshot.prompts.length),
    [snapshot.handovers.length, snapshot.prompts.length]
  );

  // Handlers
  const handleUpdateQuota = useCallback((id: AgentId, percent: number) => {
    const clamped = clampEnergy(percent);
    setSnapshot((prev) => ({
      ...prev,
      quotas: {
        ...prev.quotas,
        [id]: {
          ...prev.quotas[id],
          percent: clamped,
        },
      },
    }));
  }, []);

  const handleResetQuota = useCallback(
    (id: AgentId) => {
      const ts = Date.now();
      playUiTone('reset', snapshot.settings.soundEnabled);
      setSnapshot((prev) => ({
        ...prev,
        quotas: {
          ...prev.quotas,
          [id]: {
            percent: 100,
            lastResetTimestamp: ts,
          },
        },
      }));
      showToast(`${AGENT_CONFIGS[id].name} 已重置為 100%！`, 'emerald');
    },
    [showToast, snapshot.settings.soundEnabled]
  );

  const handleResetAllDaily = useCallback(() => {
    const ts = Date.now();
    playUiTone('reset', snapshot.settings.soundEnabled);
    setSnapshot((prev) => {
      const nextQuotas = { ...prev.quotas };
      for (const id of AGENT_ORDER) {
        if (isDailyAutoAgent(id)) {
          nextQuotas[id] = { percent: 100, lastResetTimestamp: ts };
        }
      }
      return { ...prev, quotas: nextQuotas };
    });
    showToast('已重置 ChatGPT、Gemini、Grok 能量至 100%。', 'emerald');
  }, [showToast, snapshot.settings.soundEnabled]);

  const handleOpenUrl = useCallback(
    (url: string, label: string) => {
      playUiTone('launch', snapshot.settings.soundEnabled);
      const opened = window.open(url, '_blank', 'noopener,noreferrer');
      if (!opened) {
        showToast(`彈出式視窗遭封鎖，請允許此網站開啟「${label}」新分頁。`, 'red');
      } else {
        showToast(`已在新分頁開啟 ${label}`, 'amber');
      }
    },
    [showToast, snapshot.settings.soundEnabled]
  );

  const handleLaunchGroup = useCallback(
    (groupId: BrowserGroupId) => {
      const group = BROWSER_GROUPS[groupId];
      playUiTone('launch', snapshot.settings.soundEnabled);
      let blockedCount = 0;

      group.agentIds.forEach((id) => {
        const win = window.open(snapshot.urls[id], '_blank', 'noopener,noreferrer');
        if (!win) blockedCount += 1;
      });

      if (blockedCount > 0) {
        showToast(
          `部分分頁遭瀏覽器攔截（${blockedCount} 個），請允許彈出視窗以一鍵開啟「${group.shortLabel}」。`,
          'red'
        );
      } else {
        showToast(`已一鍵開啟 ${group.label}（2 個獨立分頁）！`, 'emerald');
      }
    },
    [showToast, snapshot.settings.soundEnabled, snapshot.urls]
  );

  const handleForceState = useCallback(
    (id: AgentId, nextState: AgentState) => {
      playUiTone('click', snapshot.settings.soundEnabled);
      const ts = Date.now();
      const cfg = AGENT_CONFIGS[id];
      const target =
        nextState === 'working'
          ? cfg.deskPos
          : nextState === 'meeting'
          ? OFFICE_WAYPOINTS.meetingSpots[Math.floor(Math.random() * OFFICE_WAYPOINTS.meetingSpots.length)]
          : nextState === 'coffee'
          ? OFFICE_WAYPOINTS.coffeeSpots[Math.floor(Math.random() * OFFICE_WAYPOINTS.coffeeSpots.length)]
          : nextState === 'resting'
          ? OFFICE_WAYPOINTS.restSpots[Math.floor(Math.random() * OFFICE_WAYPOINTS.restSpots.length)]
          : cfg.deskPos;

      const moveDurationMs = snapshot.settings.speed === 2 ? 1550 : 2800;

      setRuntimes((prev) => {
        const cur = prev[id];
        const dist = Math.hypot(target.x - cur.x, target.y - cur.y);
        return {
          ...prev,
          [id]: {
            ...cur,
            prevState: cur.state,
            state: nextState,
            x: target.x,
            y: target.y,
            targetX: target.x,
            targetY: target.y,
            isMoving: dist > 3.5,
            speech:
              nextState === 'coffee'
                ? '去泡杯咖啡提神☕'
                : nextState === 'meeting'
                ? '前往中央討論區！'
                : nextState === 'resting'
                ? '休息充電一下～'
                : '回到工作崗位！',
            speechUntil: ts + 3200,
            nextTransitionAt: ts + getTransitionDelayMs(snapshot.settings.speed),
          },
        };
      });

      const prevTimer = moveTimersRef.current[id];
      if (prevTimer) window.clearTimeout(prevTimer);
      moveTimersRef.current[id] = window.setTimeout(() => {
        setRuntimes((prev) => ({
          ...prev,
          [id]: { ...prev[id], isMoving: false, flipX: false },
        }));
      }, moveDurationMs);
    },
    [snapshot.settings.soundEnabled, snapshot.settings.speed]
  );

  const handleCopyText = useCallback(
    async (text: string, label: string) => {
      try {
        await navigator.clipboard.writeText(text);
        showToast(`已複製「${label}」到剪貼簿`, 'emerald');
      } catch {
        showToast('無法自動存取剪貼簿，請手動選取複製。', 'red');
      }
    },
    [showToast]
  );

  const handleSubmitHandover = useCallback(
    async (payload: {
      fromAgentId: AgentId;
      toAgentId: AgentId;
      note: string;
      promptTitle?: string;
      copyToClipboard: boolean;
    }) => {
      const ts = Date.now();
      playUiTone('handover', snapshot.settings.soundEnabled);

      const newRecord = {
        id: `ho-${ts}`,
        fromAgentId: payload.fromAgentId,
        toAgentId: payload.toAgentId,
        note: payload.note,
        promptTitle: payload.promptTitle,
        timestamp: ts,
      };

      setSnapshot((prev) => ({
        ...prev,
        handovers: [newRecord, ...prev.handovers],
      }));

      setActiveModal('none');

      // Visual packet & floating "+1 交接完成！" over target agent
      const fromPos = runtimes[payload.fromAgentId];
      const toPos = runtimes[payload.toAgentId];
      const packetId = `pkt-${ts}`;
      setActivePacket({
        id: packetId,
        fromId: payload.fromAgentId,
        toId: payload.toAgentId,
        fromX: fromPos.x,
        fromY: fromPos.y,
        toX: toPos.x,
        toY: toPos.y,
        startedAt: ts,
      });

      const noticeId = `fn-${ts}`;
      setFloatingNotices((prev) => [
        ...prev,
        {
          id: noticeId,
          agentId: payload.toAgentId,
          x: toPos.x,
          y: toPos.y,
          text: '+1 交接完成！',
        },
      ]);

      // Target agent briefly acknowledges with meeting bubble
      setRuntimes((prev) => ({
        ...prev,
        [payload.toAgentId]: {
          ...prev[payload.toAgentId],
          state: 'meeting',
          speech: `收到來自 ${AGENT_CONFIGS[payload.fromAgentId].shortName} 的交接！`,
          speechUntil: ts + 3800,
        },
      }));

      window.setTimeout(() => {
        setActivePacket((prev) => (prev?.id === packetId ? null : prev));
      }, 1500);
      window.setTimeout(() => {
        setFloatingNotices((prev) => prev.filter((n) => n.id !== noticeId));
      }, 1900);

      if (payload.copyToClipboard) {
        try {
          await navigator.clipboard.writeText(payload.note);
          showToast(
            `交接完成並已複製內容！已通知 ${AGENT_CONFIGS[payload.toAgentId].name}。`,
            'emerald'
          );
        } catch {
          showToast(`交接已記錄！已通知 ${AGENT_CONFIGS[payload.toAgentId].name}。`, 'amber');
        }
      } else {
        showToast(`交接已記錄！已通知 ${AGENT_CONFIGS[payload.toAgentId].name}。`, 'emerald');
      }
    },
    [runtimes, showToast, snapshot.settings.soundEnabled]
  );

  // Prompt Library CRUD
  const handleAddPrompt = useCallback(
    (item: Omit<PromptItem, 'id' | 'updatedAt'>) => {
      playUiTone('click', snapshot.settings.soundEnabled);
      const created: PromptItem = {
        ...item,
        id: `prompt-${Date.now()}`,
        updatedAt: Date.now(),
      };
      setSnapshot((prev) => ({
        ...prev,
        prompts: [created, ...prev.prompts],
      }));
      showToast(`已新增提示詞「${item.title}」`, 'emerald');
    },
    [showToast, snapshot.settings.soundEnabled]
  );

  const handleUpdatePrompt = useCallback(
    (id: string, item: Omit<PromptItem, 'id' | 'updatedAt'>) => {
      playUiTone('click', snapshot.settings.soundEnabled);
      setSnapshot((prev) => ({
        ...prev,
        prompts: prev.prompts.map((p) =>
          p.id === id ? { ...p, ...item, updatedAt: Date.now() } : p
        ),
      }));
      showToast(`已更新提示詞「${item.title}」`, 'emerald');
    },
    [showToast, snapshot.settings.soundEnabled]
  );

  const handleDeletePrompt = useCallback(
    (id: string) => {
      playUiTone('click', snapshot.settings.soundEnabled);
      setSnapshot((prev) => ({
        ...prev,
        prompts: prev.prompts.filter((p) => p.id !== id),
      }));
      showToast('已刪除提示詞。', 'amber');
    },
    [showToast, snapshot.settings.soundEnabled]
  );

  const handleClearHandovers = useCallback(() => {
    setSnapshot((prev) => ({ ...prev, handovers: [] }));
    showToast('已清空交接記錄。', 'amber');
  }, [showToast]);

  const handleSaveUrls = useCallback(
    (nextUrls: UrlsMap) => {
      playUiTone('click', snapshot.settings.soundEnabled);
      setSnapshot((prev) => ({ ...prev, urls: nextUrls }));
    },
    [snapshot.settings.soundEnabled]
  );

  const handleExportJson = useCallback(() => {
    const nextSnapshot: AppDataSnapshot = {
      ...snapshot,
      settings: { ...snapshot.settings, lastBackupAt: Date.now() },
    };
    setSnapshot(nextSnapshot);
    downloadJsonBackup(nextSnapshot);
  }, [snapshot]);

  const handleImportJson = useCallback(
    (rawText: string): { ok: boolean; message: string } => {
      try {
        const parsed: unknown = JSON.parse(rawText);
        if (!validateBackupPayload(parsed)) {
          return { ok: false, message: '備份檔格式不符，請確認是由本系統匯出的 JSON 檔。' };
        }
        const { quotas } = applyAutoResets(parsed.quotas, Date.now());
        setSnapshot({
          ...parsed,
          version: 1,
          quotas,
        });
        playUiTone('reset', snapshot.settings.soundEnabled);
        return { ok: true, message: '已成功匯入並還原所有設定、額度、提示詞與交接記錄！' };
      } catch {
        return { ok: false, message: 'JSON 解析失敗，請確認檔案未損毀。' };
      }
    },
    [snapshot.settings.soundEnabled]
  );

  const handleResetAllData = useCallback(() => {
    const fresh = createDefaultSnapshot(Date.now());
    setSnapshot(fresh);
    setRuntimes(buildInitialRuntimes(Date.now()));
    playUiTone('reset', fresh.settings.soundEnabled);
  }, []);

  const handleOpenHandover = useCallback((fromId?: AgentId) => {
    setHandoverFromId(fromId ?? 'muse1');
    setActiveModal('handover');
  }, []);

  return (
    <div className="relative flex min-h-screen flex-col justify-between bg-[#080E1B] text-slate-100 md:h-screen md:overflow-hidden">
      {/* Main Responsive 16:9 Isometric Simulation Stage */}
      <main className="relative flex flex-1 flex-col items-center justify-between overflow-hidden bg-[radial-gradient(ellipse_at_center,#132240_0%,#080E1B_72%)] md:h-full md:w-full md:justify-center">
        {/* Top Game Resource HUD layered seamlessly over top edge on desktop */}
        <div className="z-40 w-full md:absolute md:inset-x-0 md:top-0">
          <TopHudBar
            level={commandStats.level}
            xpPercent={commandStats.xpPercent}
            avgEnergy={avgEnergy}
            todayHandovers={todayHandovers}
            promptCount={snapshot.prompts.length}
            statusLabel={systemStatus.label}
            statusTone={systemStatus.tone}
            isPaused={snapshot.settings.isPaused}
            speed={snapshot.settings.speed}
            soundEnabled={snapshot.settings.soundEnabled}
            totalDaysActive={snapshot.settings.totalDaysActive}
            now={now}
            onOpenStats={() => {
              playUiTone('click', snapshot.settings.soundEnabled);
              setActiveModal('stats');
            }}
            onOpenQuotas={() => {
              playUiTone('click', snapshot.settings.soundEnabled);
              setActiveModal('quotas');
            }}
            onOpenHandoverLog={() => {
              playUiTone('click', snapshot.settings.soundEnabled);
              setActiveModal('handoverLog');
            }}
            onOpenPrompts={() => {
              playUiTone('click', snapshot.settings.soundEnabled);
              setActiveModal('prompts');
            }}
            onTogglePause={() => {
              playUiTone('click', snapshot.settings.soundEnabled);
              setSnapshot((prev) => ({
                ...prev,
                settings: { ...prev.settings, isPaused: !prev.settings.isPaused },
              }));
            }}
            onToggleSpeed={() => {
              playUiTone('click', snapshot.settings.soundEnabled);
              setSnapshot((prev) => ({
                ...prev,
                settings: { ...prev.settings, speed: prev.settings.speed === 1 ? 2 : 1 },
              }));
            }}
            onToggleSound={() => {
              setSnapshot((prev) => ({
                ...prev,
                settings: { ...prev.settings, soundEnabled: !prev.settings.soundEnabled },
              }));
            }}
          />
        </div>

        <OfficeStage
          runtimes={runtimes}
          quotas={snapshot.quotas}
          urls={snapshot.urls}
          selectedAgentId={selectedAgentId}
          isPaused={snapshot.settings.isPaused}
          speed={snapshot.settings.speed}
          now={now}
          failedSprites={failedSprites}
          bgFailed={bgFailed}
          floatingNotices={floatingNotices}
          activePacket={activePacket}
          onBgError={() => setBgFailed(true)}
          onSelectAgent={setSelectedAgentId}
          onUpdateQuota={handleUpdateQuota}
          onResetQuota={handleResetQuota}
          onOpenUrl={handleOpenUrl}
          onLaunchGroup={handleLaunchGroup}
          onForceState={handleForceState}
          onStartHandover={handleOpenHandover}
        />

        {/* Paused Overlay Pill (non-blocking corner cue) */}
        {snapshot.settings.isPaused && (
          <div className="pointer-events-none absolute left-1/2 top-24 z-30 -translate-x-1/2 rounded-full border border-slate-600 bg-[#0F172A]/95 px-4 py-1 text-xs font-bold text-slate-200 shadow-lg">
            ⏸ 辦公室模擬已暫停 — 點擊上方 ▶ 恢復移動
          </div>
        )}

        {/* Bottom Game Action Dock layered seamlessly over bottom edge on desktop */}
        <div className="z-40 w-full md:absolute md:inset-x-0 md:bottom-0">
          <BottomActionBar
            activeModal={activeModal}
            promptCount={snapshot.prompts.length}
            handoverCount={snapshot.handovers.length}
            onOpenModal={(modal) => {
              playUiTone('click', snapshot.settings.soundEnabled);
              setSelectedAgentId(null);
              if (modal === 'handover') {
                setHandoverFromId('muse1');
              }
              setActiveModal(modal);
            }}
          />
        </div>
      </main>

      {/* Offline Banner */}
      {!isOnline && (
        <div
          role="status"
          className="fixed bottom-20 left-4 z-[1600] flex items-center gap-2 rounded-xl border border-amber-400/60 bg-amber-500 px-3 py-1.5 text-xs font-bold text-slate-950 shadow-xl"
        >
          <WifiOff className="h-3.5 w-3.5" />
          離線模式 — 目前使用本機快取資料
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          key={toast.id}
          role="status"
          aria-live="polite"
          className={`fixed bottom-20 right-4 z-[1800] max-w-sm rounded-xl border px-4 py-2.5 text-xs font-bold shadow-[0_12px_32px_rgba(0,0,0,0.65)] ${
            toast.tone === 'emerald'
              ? 'border-emerald-400/60 bg-emerald-950/95 text-emerald-100'
              : toast.tone === 'red'
              ? 'border-red-400/60 bg-red-950/95 text-red-100'
              : 'border-amber-400/60 bg-[#0F172A]/95 text-amber-100'
          }`}
        >
          {toast.text}
        </div>
      )}

      {/* Modals */}
      {activeModal === 'quotas' && (
        <QuotaModal
          quotas={snapshot.quotas}
          avgEnergy={avgEnergy}
          now={now}
          onUpdateQuota={handleUpdateQuota}
          onResetQuota={handleResetQuota}
          onResetAllDaily={handleResetAllDaily}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'browsers' && (
        <BrowserGroupsModal
          urls={snapshot.urls}
          quotas={snapshot.quotas}
          onLaunchGroup={handleLaunchGroup}
          onOpenUrl={handleOpenUrl}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'handover' && (
        <HandoverModal
          initialFromId={handoverFromId}
          prompts={snapshot.prompts}
          onSubmit={handleSubmitHandover}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'prompts' && (
        <PromptsModal
          prompts={snapshot.prompts}
          onAdd={handleAddPrompt}
          onUpdate={handleUpdatePrompt}
          onDelete={handleDeletePrompt}
          onCopy={handleCopyText}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'handoverLog' && (
        <HandoverLogModal
          handovers={snapshot.handovers}
          onCopy={handleCopyText}
          onClearAll={handleClearHandovers}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'settings' && (
        <SettingsModal
          urls={snapshot.urls}
          onSaveUrls={handleSaveUrls}
          onExportJson={handleExportJson}
          onImportJson={handleImportJson}
          onResetAllData={handleResetAllData}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'stats' && (
        <StatsModal
          level={commandStats.level}
          xpPercent={commandStats.xpPercent}
          totalXp={commandStats.totalXp}
          nextThreshold={commandStats.nextThreshold}
          avgEnergy={avgEnergy}
          todayHandovers={todayHandovers}
          totalHandovers={snapshot.handovers.length}
          promptCount={snapshot.prompts.length}
          totalDaysActive={snapshot.settings.totalDaysActive}
          quotas={snapshot.quotas}
          handovers={snapshot.handovers}
          onClose={() => setActiveModal('none')}
        />
      )}
    </div>
  );
}
