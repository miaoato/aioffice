import React, { useState } from 'react';
import { ArrowRightLeft, Copy, Send } from 'lucide-react';
import { AGENT_CONFIGS, AGENT_ORDER } from '../../config/assets';
import type { AgentId, PromptItem } from '../../types';
import { ModalShell } from './ModalShell';

interface HandoverModalProps {
  initialFromId?: AgentId;
  prompts: PromptItem[];
  onSubmit: (payload: {
    fromAgentId: AgentId;
    toAgentId: AgentId;
    note: string;
    promptTitle?: string;
    copyToClipboard: boolean;
  }) => void;
  onClose: () => void;
}

export const HandoverModal: React.FC<HandoverModalProps> = ({
  initialFromId = 'muse1',
  prompts,
  onSubmit,
  onClose,
}) => {
  const defaultTarget: AgentId = initialFromId === 'gemini' ? 'muse1' : 'gemini';
  const [fromId, setFromId] = useState<AgentId>(initialFromId);
  const [toId, setToId] = useState<AgentId>(defaultTarget);
  const [selectedPromptId, setSelectedPromptId] = useState<string>('');
  const [note, setNote] = useState('');
  const [copyToClipboard, setCopyToClipboard] = useState(true);
  const [error, setError] = useState('');

  const handleSelectPrompt = (id: string) => {
    setSelectedPromptId(id);
    const found = prompts.find((p) => p.id === id);
    if (found) {
      setNote(found.content);
      setError('');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = note.trim();
    if (!trimmed) {
      setError('請輸入交接內容，或從提示詞庫快速帶入。');
      return;
    }
    const foundPrompt = prompts.find((p) => p.id === selectedPromptId);
    onSubmit({
      fromAgentId: fromId,
      toAgentId: toId,
      note: trimmed,
      promptTitle: foundPrompt?.title,
      copyToClipboard,
    });
  };

  return (
    <ModalShell
      title="派送交接資料"
      subtitle="選擇來源與目標角色，系統將記錄於交接日誌並在畫布上播放交接完成動畫。"
      maxWidthClass="max-w-xl"
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2">
          <div>
            <label htmlFor="ho-from" className="mb-1 block text-xs font-bold text-slate-300">
              來源角色
            </label>
            <select
              id="ho-from"
              value={fromId}
              onChange={(e) => setFromId(e.target.value as AgentId)}
              className="w-full rounded-xl border border-slate-600 bg-slate-950 px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
            >
              {AGENT_ORDER.map((id) => (
                <option key={id} value={id}>
                  {AGENT_CONFIGS[id].name}（{AGENT_CONFIGS[id].roleTitle}）
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => {
              const prevFrom = fromId;
              setFromId(toId);
              setToId(prevFrom);
            }}
            aria-label="對調來源與目標角色"
            title="對調來源與目標"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700 bg-slate-800 text-amber-300 transition-colors hover:border-amber-400/60 hover:bg-slate-700"
          >
            <ArrowRightLeft className="h-4 w-4" />
          </button>

          <div>
            <label htmlFor="ho-to" className="mb-1 block text-xs font-bold text-slate-300">
              目標角色
            </label>
            <select
              id="ho-to"
              value={toId}
              onChange={(e) => setToId(e.target.value as AgentId)}
              className="w-full rounded-xl border border-slate-600 bg-slate-950 px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
            >
              {AGENT_ORDER.map((id) => (
                <option key={id} value={id}>
                  {AGENT_CONFIGS[id].name}（{AGENT_CONFIGS[id].roleTitle}）
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="ho-prompt" className="mb-1 block text-xs font-bold text-slate-300">
            從提示詞庫快速帶入（選填）
          </label>
          <select
            id="ho-prompt"
            value={selectedPromptId}
            onChange={(e) => handleSelectPrompt(e.target.value)}
            className="w-full rounded-xl border border-slate-600 bg-slate-950 px-3 py-2 text-sm text-slate-200 focus:border-amber-400 focus:outline-none"
          >
            <option value="">— 手動輸入交接備註 —</option>
            {prompts.map((p) => (
              <option key={p.id} value={p.id}>
                [{p.tag}] {p.title}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="ho-note" className="mb-1 block text-xs font-bold text-slate-300">
            交接提示詞 / 任務備註
          </label>
          <textarea
            id="ho-note"
            data-testid="handover-note-input"
            rows={4}
            value={note}
            onChange={(e) => {
              setNote(e.target.value);
              if (error) setError('');
            }}
            placeholder="例如：請 Gemini 接手檢查剛剛 Muse 大姐產出的產品架構草稿，整理 3 個潛在風險..."
            className="w-full rounded-xl border border-slate-600 bg-slate-950 px-3 py-2.5 text-sm leading-relaxed text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
          />
          {error && <p className="mt-1 text-xs font-medium text-red-400">{error}</p>}
        </div>

        <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-700/80 bg-slate-900/70 px-3 py-2.5 text-xs text-slate-200">
          <input
            type="checkbox"
            checked={copyToClipboard}
            onChange={(e) => setCopyToClipboard(e.target.checked)}
            className="h-4 w-4 rounded accent-amber-500"
          />
          <Copy className="h-3.5 w-3.5 text-amber-300" />
          <span>派送時同時複製交接內容到剪貼簿，方便直接貼進目標 AI 視窗</span>
        </label>

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-600 bg-slate-800 px-4 py-2 text-xs font-bold text-slate-200 transition-colors hover:bg-slate-700"
          >
            取消
          </button>
          <button
            type="submit"
            data-testid="handover-submit-btn"
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-5 py-2 text-xs font-black text-slate-950 transition-colors hover:bg-amber-400"
          >
            <Send className="h-3.5 w-3.5" />
            立即派送交接
          </button>
        </div>
      </form>
    </ModalShell>
  );
};
