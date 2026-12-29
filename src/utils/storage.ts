import {
  DEFAULT_HANDOVERS,
  DEFAULT_PROMPTS,
  DEFAULT_URLS,
  STORAGE_KEY,
} from '../config/assets';
import { applyAutoResets, validateBackupPayload } from '../game/rules';
import type { AppDataSnapshot, QuotasMap } from '../types';

export function createInitialQuotas(now: number): QuotasMap {
  return {
    muse1: { percent: 86, lastResetTimestamp: now - 1000 * 60 * 60 * 24 * 2 },
    chatgpt: { percent: 78, lastResetTimestamp: now - 1000 * 60 * 60 * 6 },
    muse2: { percent: 72, lastResetTimestamp: now - 1000 * 60 * 60 * 24 * 3 },
    gemini: { percent: 92, lastResetTimestamp: now - 1000 * 60 * 60 * 4 },
    muse3: { percent: 64, lastResetTimestamp: now - 1000 * 60 * 60 * 24 * 4 },
    grok: { percent: 84, lastResetTimestamp: now - 1000 * 60 * 60 * 8 },
  };
}

export function createDefaultSnapshot(now: number = Date.now()): AppDataSnapshot {
  return {
    version: 1,
    quotas: createInitialQuotas(now),
    urls: { ...DEFAULT_URLS },
    prompts: DEFAULT_PROMPTS,
    handovers: DEFAULT_HANDOVERS,
    settings: {
      soundEnabled: true,
      speed: 1,
      isPaused: false,
      lastBackupAt: null,
      totalDaysActive: 1,
      firstVisitTimestamp: now,
    },
  };
}

export function loadSnapshot(): { snapshot: AppDataSnapshot; autoResetCount: number } {
  const now = Date.now();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { snapshot: createDefaultSnapshot(now), autoResetCount: 0 };
    }
    const parsed: unknown = JSON.parse(raw);
    if (!validateBackupPayload(parsed)) {
      return { snapshot: createDefaultSnapshot(now), autoResetCount: 0 };
    }
    const { quotas, resetIds } = applyAutoResets(parsed.quotas, now);
    const mergedSettings = {
      soundEnabled: parsed.settings?.soundEnabled ?? true,
      speed: (parsed.settings?.speed === 2 ? 2 : 1) as 1 | 2,
      isPaused: parsed.settings?.isPaused ?? false,
      lastBackupAt: parsed.settings?.lastBackupAt ?? null,
      totalDaysActive: Math.max(
        1,
        Math.floor((now - (parsed.settings?.firstVisitTimestamp ?? now)) / (24 * 60 * 60 * 1000)) + 1
      ),
      firstVisitTimestamp: parsed.settings?.firstVisitTimestamp ?? now,
    };

    return {
      snapshot: {
        version: 1,
        quotas,
        urls: { ...DEFAULT_URLS, ...parsed.urls },
        prompts: parsed.prompts,
        handovers: parsed.handovers,
        settings: mergedSettings,
      },
      autoResetCount: resetIds.length,
    };
  } catch {
    return { snapshot: createDefaultSnapshot(now), autoResetCount: 0 };
  }
}

export function saveSnapshot(snapshot: AppDataSnapshot): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore quota/storage errors in restricted browsing modes
  }
}

export function downloadJsonBackup(snapshot: AppDataSnapshot): void {
  const payload: AppDataSnapshot = {
    ...snapshot,
    exportedAt: Date.now(),
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const dateStr = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `atomiao-command-backup-${dateStr}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
