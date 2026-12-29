import type {
  AgentConfig,
  AgentId,
  AgentState,
  BrowserGroupConfig,
  BrowserGroupId,
  Coordinates,
  HandoverRecord,
  PromptItem,
  UrlsMap,
} from '../types';

/**
 * 集中管理所有圖片素材路徑（方便隨時替換）。
 * 原始附件保留於 /public/assets/aistudio/：
 * - Office BG: /assets/aistudio/Gemini_Generated_Image_1aaf42d4e7cdef11_95ce8eef.jpeg
 * - Muse 大姐 raw: /assets/aistudio/Gemini_Generated_Image_50d0472e0cf9b0b7_7d47ce55.png
 * - ChatGPT raw:   /assets/aistudio/Gemini_Generated_Image_50d0472e0cf9b0b7__1__656dd750.png
 * - Muse 二姐 raw: /assets/aistudio/Gemini_Generated_Image_50d0472e0cf9b0b7__2__14c61fac.png
 * - Gemini raw:    /assets/aistudio/Gemini_Generated_Image_50d0472e0cf9b0b7__3__cbc7b3bd.png
 * - Muse 三妹 raw: /assets/aistudio/Gemini_Generated_Image_8e39aaf2bb42a3a3_bafc5da7.png
 * - Grok raw:      /assets/aistudio/Gemini_Generated_Image_8e39aaf2bb42a3a3__1__7dacad5f.png
 *
 * spriteSheets 指向已精準去文字裁切、保留透明底與統一腳底對齊的 3x2 精靈圖。
 */
export const ASSETS = {
  officeBackground: '/assets/aistudio/Gemini_Generated_Image_1aaf42d4e7cdef11_95ce8eef.jpeg',
  sprites: {
    muse1: '/assets/sprites/muse1.png',
    chatgpt: '/assets/sprites/chatgpt.png',
    muse2: '/assets/sprites/muse2.png',
    gemini: '/assets/sprites/gemini.png',
    muse3: '/assets/sprites/muse3.png',
    grok: '/assets/sprites/grok.png',
  } as Record<AgentId, string>,
};

/**
 * 3x2 精靈圖動作與 CSS background-position 對應表
 * 第一排：待機 (0% 0%)、走動 (50% 0%)、打電腦 (100% 0%)
 * 第二排：休息 (0% 100%)、開會 (50% 100%)、喝咖啡 (100% 100%)
 */
export const SPRITE_POSITION_MAP: Record<AgentState, string> = {
  idle: '0% 0%',
  walking: '50% 0%',
  working: '100% 0%',
  resting: '0% 100%',
  meeting: '50% 100%',
  coffee: '100% 100%',
};

export const AGENT_STATE_LABELS: Record<AgentState, string> = {
  idle: '待機中',
  walking: '移動中',
  working: '打電腦',
  resting: '休息充電',
  meeting: '開會討論',
  coffee: '喝咖啡',
};

export const BROWSER_GROUPS: Record<BrowserGroupId, BrowserGroupConfig> = {
  chrome: {
    id: 'chrome',
    label: 'Chrome 組（第 1 組帳號）',
    shortLabel: 'Chrome 組',
    accountLabel: '帳號 #1 · 獨立分流',
    islandTitle: 'Chrome 群組島',
    accentColor: '#2DD4BF',
    borderColor: 'border-teal-400/50',
    surfaceTint: 'bg-teal-500/15',
    agentIds: ['muse1', 'chatgpt'],
    shortcutHint: '建議在 Chrome 獨立設定檔視窗開啟，避免與 Edge / Firefox 帳號衝突。',
    signPos: { x: 17.6, y: 39.2 },
    zoneCenter: { x: 25.0, y: 63.0 },
  },
  edge: {
    id: 'edge',
    label: 'Edge 組（第 2 組帳號）',
    shortLabel: 'Edge 組',
    accountLabel: '帳號 #2 · 獨立分流',
    islandTitle: 'Edge 群組島',
    accentColor: '#38BDF8',
    borderColor: 'border-sky-400/50',
    surfaceTint: 'bg-sky-500/15',
    agentIds: ['muse2', 'gemini'],
    shortcutHint: '建議使用 Microsoft Edge 工作設定檔開啟此組帳號與服務。',
    signPos: { x: 63.2, y: 23.0 },
    zoneCenter: { x: 58.0, y: 47.0 },
  },
  firefox: {
    id: 'firefox',
    label: 'Firefox 組（第 3 組帳號）',
    shortLabel: 'Firefox 組',
    accountLabel: '帳號 #3 · 獨立分流',
    islandTitle: 'Firefox 群組島',
    accentColor: '#FB923C',
    borderColor: 'border-orange-400/50',
    surfaceTint: 'bg-orange-500/15',
    agentIds: ['muse3', 'grok'],
    shortcutHint: '建議在 Firefox 或獨立容器分頁開啟第 3 組帳號。',
    signPos: { x: 83.0, y: 40.2 },
    zoneCenter: { x: 75.5, y: 63.0 },
  },
};

export const BROWSER_GROUP_ORDER: BrowserGroupId[] = ['chrome', 'edge', 'firefox'];

export const AGENT_CONFIGS: Record<AgentId, AgentConfig> = {
  muse1: {
    id: 'muse1',
    name: 'Muse 大姐',
    shortName: '大姐',
    roleTitle: 'Chrome 組主控',
    groupId: 'chrome',
    quotaType: 'weekly-manual',
    accentColor: '#C084FC',
    badgeBg: 'bg-purple-500/20 text-purple-200 border-purple-400/40',
    fallbackGlyph: 'M1',
    defaultUrl: 'https://www.google.com/search?q=Muse+AI+Workspace+1',
    deskPos: { x: 20.5, y: 60.5 },
    facingRightByDefault: true,
    description: '長女總控手，擅長架構梳理、文件統整與跨島交接協調。',
  },
  chatgpt: {
    id: 'chatgpt',
    name: 'ChatGPT',
    shortName: 'ChatGPT',
    roleTitle: 'Chrome 組搭檔',
    groupId: 'chrome',
    quotaType: 'daily-auto',
    accentColor: '#2DD4BF',
    badgeBg: 'bg-teal-500/20 text-teal-200 border-teal-400/40',
    fallbackGlyph: 'GP',
    defaultUrl: 'https://chatgpt.com/',
    deskPos: { x: 31.2, y: 67.0 },
    facingRightByDefault: true,
    description: '文字與程式主力機，每日 24 小時自動恢復滿額能量。',
  },
  muse2: {
    id: 'muse2',
    name: 'Muse 二姐',
    shortName: '二姐',
    roleTitle: 'Edge 組主控',
    groupId: 'edge',
    quotaType: 'weekly-manual',
    accentColor: '#FBBF24',
    badgeBg: 'bg-amber-500/20 text-amber-200 border-amber-400/40',
    fallbackGlyph: 'M2',
    defaultUrl: 'https://www.google.com/search?q=Muse+AI+Workspace+2',
    deskPos: { x: 54.5, y: 45.2 },
    facingRightByDefault: true,
    description: '企劃與靈感擔當，負責創意發想、腳本撰寫與資料檢核。',
  },
  gemini: {
    id: 'gemini',
    name: 'Gemini',
    shortName: 'Gemini',
    roleTitle: 'Edge 組搭檔',
    groupId: 'edge',
    quotaType: 'daily-auto',
    accentColor: '#38BDF8',
    badgeBg: 'bg-sky-500/20 text-sky-200 border-sky-400/40',
    fallbackGlyph: 'GM',
    defaultUrl: 'https://gemini.google.com/',
    deskPos: { x: 64.5, y: 50.5 },
    facingRightByDefault: false,
    description: '多模態分析星靈，長文本摘要與資料交叉比對專家。',
  },
  muse3: {
    id: 'muse3',
    name: 'Muse 三妹',
    shortName: '三妹',
    roleTitle: 'Firefox 組主控',
    groupId: 'firefox',
    quotaType: 'weekly-manual',
    accentColor: '#F472B6',
    badgeBg: 'bg-pink-500/20 text-pink-200 border-pink-400/40',
    fallbackGlyph: 'M3',
    defaultUrl: 'https://www.google.com/search?q=Muse+AI+Workspace+3',
    deskPos: { x: 70.5, y: 65.5 },
    facingRightByDefault: false,
    description: '執行與品質小幫手，節奏明快，專攻批量整理與複檢。',
  },
  grok: {
    id: 'grok',
    name: 'Grok',
    shortName: 'Grok',
    roleTitle: 'Firefox 組搭檔',
    groupId: 'firefox',
    quotaType: 'daily-auto',
    accentColor: '#FB923C',
    badgeBg: 'bg-orange-500/20 text-orange-200 border-orange-400/40',
    fallbackGlyph: 'GK',
    defaultUrl: 'https://grok.com/',
    deskPos: { x: 80.5, y: 59.5 },
    facingRightByDefault: false,
    description: '即時情報與快攻手，犀利解析趨勢與快速查證事實。',
  },
};

export const AGENT_ORDER: AgentId[] = ['muse1', 'chatgpt', 'muse2', 'gemini', 'muse3', 'grok'];

export const DEFAULT_URLS: UrlsMap = {
  muse1: AGENT_CONFIGS.muse1.defaultUrl,
  chatgpt: AGENT_CONFIGS.chatgpt.defaultUrl,
  muse2: AGENT_CONFIGS.muse2.defaultUrl,
  gemini: AGENT_CONFIGS.gemini.defaultUrl,
  muse3: AGENT_CONFIGS.muse3.defaultUrl,
  grok: AGENT_CONFIGS.grok.defaultUrl,
};

/**
 * 辦公室可行走區域座標（對齊 16:9 等角場景地板與門口）
 */
export const OFFICE_WAYPOINTS = {
  handoverHub: { x: 47.5, y: 66.5 } as Coordinates,
  meetingSpots: [
    { x: 42.0, y: 63.0 },
    { x: 48.0, y: 57.5 },
    { x: 56.5, y: 62.5 },
    { x: 52.0, y: 71.5 },
    { x: 43.0, y: 71.5 },
    { x: 58.0, y: 70.0 },
  ] as Coordinates[],
  coffeeSpots: [
    { x: 44.5, y: 46.5 },
    { x: 39.2, y: 49.5 },
    { x: 48.8, y: 48.0 },
  ] as Coordinates[],
  restSpots: [
    { x: 29.8, y: 46.0 }, // 往左休息室門口
    { x: 34.5, y: 52.5 }, // 靠牆放鬆區
    { x: 71.5, y: 46.5 }, // 往右機房門口
    { x: 40.5, y: 56.5 }, // 中央木地板角落
  ] as Coordinates[],
  roamSpots: [
    { x: 36.0, y: 59.0 },
    { x: 46.5, y: 61.5 },
    { x: 52.5, y: 60.5 },
    { x: 61.0, y: 57.5 },
    { x: 48.5, y: 69.5 },
    { x: 37.5, y: 67.0 },
  ] as Coordinates[],
};

export const AGENT_SPEECH_LINES: Record<AgentId, Partial<Record<AgentState, string[]>>> = {
  muse1: {
    working: ['整理架構中…', '大姐正在檢核流程！', '把需求拆成 3 步先'],
    coffee: ['補充黑咖啡戰力☕', '休息一下再繼續衝'],
    meeting: ['這份資料準備交接給下一組～', '大家對齊一下進度！'],
    resting: ['伸個懶腰，維持好節奏'],
    idle: ['Chrome 組隨時待命！'],
  },
  chatgpt: {
    working: ['正在生成草稿程式碼', '分析邏輯邊界條件中…', '最佳化回覆結構！'],
    coffee: ['喝杯拿鐵，降溫散熱中', '咖啡因注入完成☕'],
    meeting: ['我整理了 3 個可行方案', '可以交給 Gemini 複查！'],
    resting: ['進入充電模式 Zzz…', '算力緩衝回復中'],
    idle: ['有什麼任務需要協作？'],
  },
  muse2: {
    working: ['構思亮點企劃中✨', '微調文案語氣～', '靈感連線成功！'],
    coffee: ['喝點熱飲，腦袋更清楚', '香醇咖啡時間☕'],
    meeting: ['這個角度超讚！記下來', '馬上把摘要傳出去～'],
    resting: ['抱枕充電 5 分鐘～'],
    idle: ['Edge 組準備好了！'],
  },
  gemini: {
    working: ['多模態脈絡解析中', '正在比對長篇參考資料', '整理重點表格！'],
    coffee: ['補充星光咖啡能量☕', '稍作喘息，效率更高'],
    meeting: ['我發現這裡有個關鍵細節！', '資料交接格式已對齊'],
    resting: ['進入低功耗小睡 Zzz…'],
    idle: ['隨時準備接收大量資料！'],
  },
  muse3: {
    working: ['快速複核清單中！', '邊聽音樂邊衝進度♪', '細節檢查 OK'],
    coffee: ['喵耳休息＋咖啡時間☕', '補滿元氣再出發～'],
    meeting: ['我來確認最後交付重點！', '交接記錄已準備好'],
    resting: ['伸懶腰～好舒服呀'],
    idle: ['Firefox 組報到！'],
  },
  grok: {
    working: ['掃描即時情報中…', '抓到關鍵脈絡了！', '高效除錯執行中'],
    coffee: ['深焙咖啡，保持銳利☕', '重開機般清爽！'],
    meeting: ['直接說結論，省下時間！', '這條數據很有意思'],
    resting: ['機身充電休眠 Zzz…'],
    idle: ['等著接下一筆快攻任務！'],
  },
};

export const DEFAULT_PROMPTS: PromptItem[] = [
  {
    id: 'prompt-seed-1',
    title: '跨模型重點交叉審查',
    tag: '交接審查',
    content: '請先閱讀上方來自上一組 AI 的初稿，列出：1) 最強的 3 個論點、2) 可能的邏輯盲點或事實錯誤、3) 可直接採用的精簡改寫版本。',
    updatedAt: Date.now() - 1000 * 60 * 60 * 24 * 2,
  },
  {
    id: 'prompt-seed-2',
    title: '長文轉台灣繁體結構化摘要',
    tag: '文案整理',
    content: '請使用台灣繁體中文整理以下內容，輸出格式為：「一句話結論 → 三點核心重點 → 立即行動清單」。避免過度修飾與翻譯腔。',
    updatedAt: Date.now() - 1000 * 60 * 60 * 18,
  },
  {
    id: 'prompt-seed-3',
    title: '程式碼重構與風險健檢',
    tag: '程式開發',
    content: '請檢視下列程式碼，優先指出：潛在 Bug、效能瓶頸、邊界條件遺漏，最後提供最小改動的修復範例與測試案例。',
    updatedAt: Date.now() - 1000 * 60 * 60 * 5,
  },
  {
    id: 'prompt-seed-4',
    title: '競品趨勢快篩簡報',
    tag: '情報分析',
    content: '請針對此主題比較 3 個主流方案的優勢、限制、適用情境與價格策略，並用精煉的條列與決策建議收尾。',
    updatedAt: Date.now() - 1000 * 60 * 90,
  },
];

export const DEFAULT_HANDOVERS: HandoverRecord[] = [
  {
    id: 'ho-seed-1',
    fromAgentId: 'muse1',
    toAgentId: 'gemini',
    note: '已整理本週產品規格草稿，請協助用長文本視角檢查遺漏的使用者情境。',
    promptTitle: '跨模型重點交叉審查',
    timestamp: Date.now() - 1000 * 60 * 65,
  },
  {
    id: 'ho-seed-2',
    fromAgentId: 'chatgpt',
    toAgentId: 'muse3',
    note: '前端狀態邏輯重構範例完成，交由 Firefox 組進行邊界條件複檢。',
    promptTitle: '程式碼重構與風險健檢',
    timestamp: Date.now() - 1000 * 60 * 24,
  },
];

export const STORAGE_KEY = 'atomiao-command-center-v1';
export const DAY_MS = 24 * 60 * 60 * 1000;
export const WEEK_MS = 7 * DAY_MS;
export const LOW_ENERGY_THRESHOLD = 20;
