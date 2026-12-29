import React, { useMemo, useState } from 'react';
import { Check, Copy, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import type { PromptItem } from '../../types';
import { ModalShell } from './ModalShell';

interface PromptsModalProps {
  prompts: PromptItem[];
  onAdd: (item: Omit<PromptItem, 'id' | 'updatedAt'>) => void;
  onUpdate: (id: string, item: Omit<PromptItem, 'id' | 'updatedAt'>) => void;
  onDelete: (id: string) => void;
  onCopy: (content: string, title: string) => void;
  onClose: () => void;
}

export const PromptsModal: React.FC<PromptsModalProps> = ({
  prompts,
  onAdd,
  onUpdate,
  onDelete,
  onCopy,
  onClose,
}) => {
  const [search, setSearch] = useState('');
  const [selectedTag, setSelectedTag] = useState<string>('全部');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [tag, setTag] = useState('通用');
  const [content, setContent] = useState('');
  const [formError, setFormError] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const allTags = useMemo(() => {
    const tags = Array.from(new Set(prompts.map((p) => p.tag.trim()).filter(Boolean)));
    return ['全部', ...tags];
  }, [prompts]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return prompts.filter((p) => {
      if (selectedTag !== '全部' && p.tag !== selectedTag) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.tag.toLowerCase().includes(q) ||
        p.content.toLowerCase().includes(q)
      );
    });
  }, [prompts, search, selectedTag]);

  const openNewForm = () => {
    setEditingId(null);
    setTitle('');
    setTag('交接審查');
    setContent('');
    setFormError('');
    setIsFormOpen(true);
  };

  const openEditForm = (item: PromptItem) => {
    setEditingId(item.id);
    setTitle(item.title);
    setTag(item.tag);
    setContent(item.content);
    setFormError('');
    setIsFormOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      setFormError('標題與提示詞內容皆不可為空白。');
      return;
    }
    const payload = {
      title: title.trim(),
      tag: tag.trim() || '通用',
      content: content.trim(),
    };
    if (editingId) {
      onUpdate(editingId, payload);
    } else {
      onAdd(payload);
    }
    setIsFormOpen(false);
    setEditingId(null);
  };

  return (
    <ModalShell
      title="提示詞庫"
      subtitle={`共收藏 ${prompts.length} 組常用指令，支援新增、編輯、標籤篩選、一鍵複製與刪除。`}
      maxWidthClass="max-w-3xl"
      onClose={onClose}
    >
      {/* Toolbar */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="搜尋標題、標籤或內容..."
            aria-label="搜尋提示詞庫"
            className="w-full rounded-xl border border-slate-700 bg-slate-950 pl-9 pr-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
          />
        </div>
        <button
          type="button"
          data-testid="prompt-add-btn"
          onClick={openNewForm}
          className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-black text-slate-950 transition-colors hover:bg-amber-400 whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          新增提示詞
        </button>
      </div>

      {/* Tag Filter Tabs */}
      <div className="mb-4 flex flex-wrap items-center gap-1.5">
        {allTags.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setSelectedTag(t)}
            className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
              selectedTag === t
                ? 'bg-amber-500/25 text-amber-200 ring-1 ring-amber-400/50'
                : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700 hover:text-white'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Add / Edit Inline Form */}
      {isFormOpen && (
        <form
          onSubmit={handleSave}
          className="mb-4 space-y-3 rounded-xl border border-amber-500/40 bg-slate-900/95 p-4"
        >
          <h3 className="text-sm font-bold text-amber-200">
            {editingId ? '編輯提示詞' : '新增提示詞'}
          </h3>
          <div className="grid gap-3 sm:grid-cols-[1fr_160px]">
            <div>
              <label htmlFor="pm-title" className="mb-1 block text-xs text-slate-300">
                標題
              </label>
              <input
                id="pm-title"
                data-testid="prompt-title-input"
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (formError) setFormError('');
                }}
                placeholder="例如：會議紀錄行動清單化"
                className="w-full rounded-lg border border-slate-600 bg-slate-950 px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="pm-tag" className="mb-1 block text-xs text-slate-300">
                分類標籤
              </label>
              <input
                id="pm-tag"
                data-testid="prompt-tag-input"
                type="text"
                value={tag}
                onChange={(e) => setTag(e.target.value)}
                placeholder="如：文案整理"
                className="w-full rounded-lg border border-slate-600 bg-slate-950 px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="pm-content" className="mb-1 block text-xs text-slate-300">
              提示詞內容
            </label>
            <textarea
              id="pm-content"
              data-testid="prompt-content-input"
              rows={3}
              value={content}
              onChange={(e) => {
                setContent(e.target.value);
                if (formError) setFormError('');
              }}
              placeholder="輸入可重複使用的完整提示詞..."
              className="w-full rounded-lg border border-slate-600 bg-slate-950 px-3 py-2 text-sm leading-relaxed text-white focus:border-amber-400 focus:outline-none"
            />
          </div>

          {formError && <p className="text-xs font-medium text-red-400">{formError}</p>}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsFormOpen(false)}
              className="rounded-lg border border-slate-600 bg-slate-800 px-3.5 py-1.5 text-xs font-bold text-slate-200 hover:bg-slate-700"
            >
              取消
            </button>
            <button
              type="submit"
              data-testid="prompt-save-btn"
              className="rounded-lg bg-amber-500 px-4 py-1.5 text-xs font-black text-slate-950 hover:bg-amber-400"
            >
              儲存提示詞
            </button>
          </div>
        </form>
      )}

      {/* List */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-700 py-10 text-center text-sm text-slate-400">
          找不到符合條件的提示詞。
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="rounded-xl border border-slate-700/80 bg-slate-900/80 p-3.5 transition-colors hover:border-slate-600"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-bold text-white">{item.title}</h3>
                    <span className="text-[11px] font-medium text-amber-300/90">
                      · {item.tag}
                    </span>
                  </div>
                  <p className="mt-1.5 whitespace-pre-wrap text-xs leading-relaxed text-slate-300">
                    {item.content}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      onCopy(item.content, item.title);
                      setCopiedId(item.id);
                      setTimeout(() => setCopiedId((prev) => (prev === item.id ? null : prev)), 1500);
                    }}
                    aria-label={`複製 ${item.title}`}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-600 bg-slate-800 px-2.5 py-1.5 text-[11px] font-semibold text-slate-100 hover:border-amber-400/60 hover:text-amber-200"
                  >
                    {copiedId === item.id ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                        已複製
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        複製
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditForm(item)}
                    aria-label={`編輯 ${item.title}`}
                    className="rounded-lg border border-slate-700 bg-slate-800/80 p-1.5 text-slate-300 hover:border-amber-400/60 hover:text-amber-200"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(item.id)}
                    aria-label={`刪除 ${item.title}`}
                    className="rounded-lg border border-slate-700 bg-slate-800/80 p-1.5 text-slate-400 hover:border-red-400/60 hover:text-red-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </ModalShell>
  );
};
