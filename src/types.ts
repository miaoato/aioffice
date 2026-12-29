export type AgentId = 'muse1' | 'chatgpt' | 'muse2' | 'gemini' | 'muse3' | 'grok';

export type BrowserGroupId = 'chrome' | 'edge' | 'firefox';

export type AgentState =
  | 'idle'
  | 'walking'
  | 'working'
  | 'resting'
  | 'meeting'
  | 'coffee';

export type QuotaType = 'weekly-manual' | 'daily-auto';

export type ModalType =
  | 'none'
  | 'quotas'
  | 'browsers'
  | 'prompts'
  | 'handover'
  | 'handoverLog'
  | 'settings'
  | 'stats';

export interface Coordinates {
  x: number; // percentage of stage width (0-100)
  y: number; // percentage of stage height (0-100)
}

export interface AgentConfig {
  id: AgentId;
  name: string;
  shortName: string;
  roleTitle: string;
  groupId: BrowserGroupId;
  quotaType: QuotaType;
  accentColor: string;
  badgeBg: string;
  fallbackGlyph: string;
  defaultUrl: string;
  deskPos: Coordinates;
  facingRightByDefault: boolean;
  description: string;
}

export interface BrowserGroupConfig {
  id: BrowserGroupId;
  label: string;
  shortLabel: string;
  accountLabel: string;
  islandTitle: string;
  accentColor: string;
  borderColor: string;
  surfaceTint: string;
  agentIds: [AgentId, AgentId];
  shortcutHint: string;
  signPos: Coordinates;
  zoneCenter: Coordinates;
}

export interface AgentQuota {
  percent: number; // 0..100 integer
  lastResetTimestamp: number; // epoch ms
}

export type QuotasMap = Record<AgentId, AgentQuota>;
export type UrlsMap = Record<AgentId, string>;

export interface PromptItem {
  id: string;
  title: string;
  tag: string;
  content: string;
  updatedAt: number;
}

export interface HandoverRecord {
  id: string;
  fromAgentId: AgentId;
  toAgentId: AgentId;
  note: string;
  promptTitle?: string;
  timestamp: number;
}

export interface AgentRuntimeState {
  id: AgentId;
  state: AgentState;
  prevState: AgentState;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  flipX: boolean;
  speech: string | null;
  speechUntil: number;
  nextTransitionAt: number;
  isMoving: boolean;
}

export interface FloatingNotice {
  id: string;
  agentId: AgentId;
  x: number;
  y: number;
  text: string;
}

export interface HandoverPacket {
  id: string;
  fromId: AgentId;
  toId: AgentId;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  startedAt: number;
}

export interface SimulationSettings {
  soundEnabled: boolean;
  speed: 1 | 2;
  isPaused: boolean;
  lastBackupAt: number | null;
  totalDaysActive: number;
  firstVisitTimestamp: number;
}

export interface AppDataSnapshot {
  version: number;
  exportedAt?: number;
  quotas: QuotasMap;
  urls: UrlsMap;
  prompts: PromptItem[];
  handovers: HandoverRecord[];
  settings: SimulationSettings;
}
