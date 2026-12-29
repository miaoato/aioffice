import {
  AGENT_CONFIGS,
  AGENT_ORDER,
  AGENT_SPEECH_LINES,
  DAY_MS,
  LOW_ENERGY_THRESHOLD,
  OFFICE_WAYPOINTS,
  SPRITE_POSITION_MAP,
  WEEK_MS,
} from '../config/assets';
import type {
  AgentId,
  AgentState,
  AppDataSnapshot,
  Coordinates,
  HandoverRecord,
  QuotasMap,
} from '../types';

export function clampEnergy(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function getSpriteBackgroundPosition(state: AgentState): string {
  return SPRITE_POSITION_MAP[state];
}

export function isDailyAutoAgent(agentId: AgentId): boolean {
  return AGENT_CONFIGS[agentId].quotaType === 'daily-auto';
}

export function isMuseSister(agentId: AgentId): boolean {
  return AGENT_CONFIGS[agentId].quotaType === 'weekly-manual';
}

/**
 * 若 ChatGPT / Gemini / Grok 距離上次重置已滿 24 小時，自動重置為 100%
 */
export function applyAutoResets(
  quotas: QuotasMap,
  now: number
): { quotas: QuotasMap; resetIds: AgentId[] } {
  const nextQuotas: QuotasMap = { ...quotas };
  const resetIds: AgentId[] = [];

  for (const id of AGENT_ORDER) {
    const entry = quotas[id];
    if (isDailyAutoAgent(id) && now - entry.lastResetTimestamp >= DAY_MS) {
      nextQuotas[id] = {
        percent: 100,
        lastResetTimestamp: now,
      };
      resetIds.push(id);
    }
  }

  return { quotas: nextQuotas, resetIds };
}

/**
 * 計算 Muse 三姐妹每週重置倒數
 */
export function getMuseWeeklyCountdown(
  lastResetTimestamp: number,
  now: number
): { daysLeft: number; hoursLeft: number; isDue: boolean; label: string } {
  const elapsed = Math.max(0, now - lastResetTimestamp);
  const remaining = WEEK_MS - elapsed;
  if (remaining <= 0) {
    return {
      daysLeft: 0,
      hoursLeft: 0,
      isDue: true,
      label: '已達每週重置時間',
    };
  }
  const daysLeft = Math.floor(remaining / DAY_MS);
  const hoursLeft = Math.floor((remaining % DAY_MS) / (60 * 60 * 1000));
  const label = daysLeft >= 1 ? `剩餘 ${daysLeft} 天重置` : `剩餘 ${Math.max(1, hoursLeft)} 小時重置`;
  return { daysLeft, hoursLeft, isDue: false, label };
}

/**
 * 計算 ChatGPT / Gemini / Grok 24 小時自動重置倒數
 */
export function getDailyResetCountdown(
  lastResetTimestamp: number,
  now: number
): { hoursLeft: number; minutesLeft: number; label: string } {
  const elapsed = Math.max(0, now - lastResetTimestamp);
  const remaining = Math.max(0, DAY_MS - elapsed);
  const hoursLeft = Math.floor(remaining / (60 * 60 * 1000));
  const minutesLeft = Math.floor((remaining % (60 * 60 * 1000)) / (60 * 1000));
  const label =
    hoursLeft >= 1
      ? `${hoursLeft} 小時後重置`
      : `${Math.max(1, minutesLeft)} 分鐘後重置`;
  return { hoursLeft, minutesLeft, label };
}

export function computeAverageEnergy(quotas: QuotasMap): number {
  const total = AGENT_ORDER.reduce((sum, id) => sum + clampEnergy(quotas[id].percent), 0);
  return Math.round(total / AGENT_ORDER.length);
}

export function computeSystemStatus(
  avgEnergy: number,
  isPaused: boolean
): { label: '順暢' | '忙碌' | '休息中'; tone: 'emerald' | 'amber' | 'slate' } {
  if (isPaused) {
    return { label: '休息中', tone: 'slate' };
  }
  if (avgEnergy < 35) {
    return { label: '休息中', tone: 'slate' };
  }
  if (avgEnergy < 70) {
    return { label: '忙碌', tone: 'amber' };
  }
  return { label: '順暢', tone: 'emerald' };
}

export function isSameLocalDay(tsA: number, tsB: number): boolean {
  const a = new Date(tsA);
  const b = new Date(tsB);
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function countTodayHandovers(handovers: HandoverRecord[], now: number): number {
  return handovers.filter((item) => isSameLocalDay(item.timestamp, now)).length;
}

export function getEnergyBarColor(percent: number): string {
  if (percent < LOW_ENERGY_THRESHOLD) return '#EF4444';
  if (percent < 50) return '#F59E0B';
  return '#10B981';
}

export function isLowEnergy(percent: number): boolean {
  return percent < LOW_ENERGY_THRESHOLD;
}

export function computeCommandLevel(
  totalHandovers: number,
  promptCount: number
): { level: number; xpPercent: number; totalXp: number; nextThreshold: number } {
  const totalXp = totalHandovers * 25 + promptCount * 15;
  const level = Math.max(3, 3 + Math.floor(totalXp / 200));
  const currentLevelBase = (level - 3) * 200;
  const nextThreshold = currentLevelBase + 200;
  const xpPercent = Math.min(100, Math.round(((totalXp - currentLevelBase) / 200) * 100));
  return { level, xpPercent, totalXp, nextThreshold };
}

/**
 * 輕量級自主狀態機：低電量 (<20%) 時提高休息 / 喝咖啡機率
 */
export function pickNextAgentAction(
  agentId: AgentId,
  energyPercent: number,
  currentState: AgentState,
  rng: () => number = Math.random
): { nextState: AgentState; target: Coordinates; speech: string | null } {
  const config = AGENT_CONFIGS[agentId];
  const low = isLowEnergy(energyPercent);

  const weights: Array<{ state: AgentState; weight: number }> = low
    ? [
        { state: 'resting', weight: 38 },
        { state: 'coffee', weight: 28 },
        { state: 'idle', weight: 16 },
        { state: 'working', weight: 12 },
        { state: 'meeting', weight: 6 },
      ]
    : [
        { state: 'working', weight: 40 },
        { state: 'meeting', weight: 20 },
        { state: 'coffee', weight: 16 },
        { state: 'idle', weight: 12 },
        { state: 'resting', weight: 12 },
      ];

  // 稍微降低連續重複相同狀態的機率，讓辦公室更生動
  const adjusted = weights.map((w) => ({
    ...w,
    weight: w.state === currentState ? w.weight * 0.45 : w.weight,
  }));

  const totalWeight = adjusted.reduce((acc, w) => acc + w.weight, 0);
  let roll = rng() * totalWeight;
  let nextState: AgentState = 'working';
  for (const item of adjusted) {
    roll -= item.weight;
    if (roll <= 0) {
      nextState = item.state;
      break;
    }
  }

  let target: Coordinates = config.deskPos;
  if (nextState === 'meeting') {
    const idx = Math.floor(rng() * OFFICE_WAYPOINTS.meetingSpots.length);
    target = OFFICE_WAYPOINTS.meetingSpots[idx];
  } else if (nextState === 'coffee') {
    const idx = Math.floor(rng() * OFFICE_WAYPOINTS.coffeeSpots.length);
    target = OFFICE_WAYPOINTS.coffeeSpots[idx];
  } else if (nextState === 'resting') {
    const idx = Math.floor(rng() * OFFICE_WAYPOINTS.restSpots.length);
    target = OFFICE_WAYPOINTS.restSpots[idx];
  } else if (nextState === 'idle') {
    target =
      rng() < 0.55
        ? config.deskPos
        : OFFICE_WAYPOINTS.roamSpots[Math.floor(rng() * OFFICE_WAYPOINTS.roamSpots.length)];
  }

  // 38% 機率顯示符合角色的繁體中文短對話氣泡
  let speech: string | null = null;
  if (rng() < (low && (nextState === 'resting' || nextState === 'coffee') ? 0.72 : 0.38)) {
    const pool = AGENT_SPEECH_LINES[agentId][nextState];
    if (pool && pool.length > 0) {
      speech = pool[Math.floor(rng() * pool.length)];
    }
  }

  return { nextState, target, speech };
}

export function getTransitionDelayMs(speed: 1 | 2, rng: () => number = Math.random): number {
  const baseMs = 6000 + rng() * 6000; // 6–12 秒
  return Math.round(baseMs / speed);
}

export function isValidUrl(url: string): boolean {
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function validateBackupPayload(raw: unknown): raw is AppDataSnapshot {
  if (!raw || typeof raw !== 'object') return false;
  const obj = raw as Partial<AppDataSnapshot>;
  if (!obj.quotas || typeof obj.quotas !== 'object') return false;
  if (!obj.urls || typeof obj.urls !== 'object') return false;
  if (!Array.isArray(obj.prompts) || !Array.isArray(obj.handovers)) return false;

  for (const id of AGENT_ORDER) {
    const q = obj.quotas[id];
    if (!q || typeof q.percent !== 'number' || typeof q.lastResetTimestamp !== 'number') {
      return false;
    }
    if (typeof obj.urls[id] !== 'string') {
      return false;
    }
  }
  return true;
}

export function formatTimeShort(ts: number): string {
  const d = new Date(ts);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function formatDateTimeTW(ts: number): string {
  const d = new Date(ts);
  const m = d.getMonth() + 1;
  const day = d.getDate();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${m}/${day} ${hh}:${mm}`;
}
