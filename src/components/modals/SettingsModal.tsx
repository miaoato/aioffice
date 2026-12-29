import React, { useRef, useState } from 'react';
import { Download, RotateCcw, Save, Upload } from 'lucide-react';
import { AGENT_CONFIGS, AGENT_ORDER, BROWSER_GROUPS } from '../../config/assets';
import { isValidUrl } from '../../game/rules';
import type { UrlsMap } from '../../types';
import { ModalShell } from './ModalShell';

interface SettingsModalProps {
  urls: UrlsMap;
  onSaveUrls: (nextUrls: UrlsMap) => void;
  onExportJson: () => void;
  onImportJson: (rawText: string) => { ok: boolean; message: string };
  onResetAllData: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  urls,
  onSaveUrls,
  onExportJson,
  onImportJson,
  onResetAllData,
  onClose,
}) => {
  const [draft, setDraft] = useState<UrlsMap>({ ...urls });
  const [statusMsg, setStatusMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    for (const id of AGENT_ORDER) {
      if (!isValidUrl(draft[id])) {
        setStatusMsg({
          kind: 'err',
          text: `${AGENT_CONFIGS[id].name} 的網址格式不正確，請以 https:// 或 http:// 開頭。`,
        });
        return;
      }
    }
    const cleaned: UrlsMap = { ...draft };
    for (const id of AGENT_ORDER) {
      cleaned[id] = draft[id].trim();
    }
    onSaveUrls(cleaned);
    setStatusMsg({ kind: 'ok', text: '已儲存 6 個 AI 網站網址設定。' });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const result = onImportJson(text);
      setStatusMsg({ kind: result.ok ? 'ok' : 'err', text: result.message });
    } catch {
      setStatusMsg({ kind: 'err', text: '無法讀取備份檔案，請確認格式為 JSON。' });
    } finally {
      e.target.value = '';
    }
  };

  return (
    <ModalShell
      title="設備升級與系統備份"
      subtitle="自訂 6 位角色的真實網站連結，並可匯出 / 匯入完整 localStorage JSON 備份。"
      maxWidthClass="max-w-2xl"
      onClose={onClose}
    >
      {statusMsg && (
        <div
          role="status"
          className={`mb-4 rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
            statusMsg.kind === 'ok'
              ? 'border-emerald-500/40 bg-emerald-950/50 text-emerald-200'
              : 'border-red-500/40 bg-red-950/50 text-red-200'
          }`}
        >
          {statusMsg.text}
        </div>
      )}

      {/* URL Editor Form */}
      <form onSubmit={handleSave} className="space-y-3">
        <h3 className="text-sm font-bold text-amber-200">6 位 AI 角色對應網址設定</h3>
        <div className="space-y-2.5">
          {AGENT_ORDER.map((id) => {
            const cfg = AGENT_CONFIGS[id];
            const group = BROWSER_GROUPS[cfg.groupId];
            return (
              <div key={id} className="grid gap-1 sm:grid-cols-[150px_1fr] sm:items-center">
                <label htmlFor={`url-${id}`} className="text-xs font-bold text-slate-200">
                  {cfg.name}
                  <span className="ml-1.5 font-normal text-slate-400">{group.shortLabel}</span>
                </label>
                <input
                  id={`url-${id}`}
                  type="url"
                  value={draft[id]}
                  onChange={(e) => setDraft((prev) => ({ ...prev, [id]: e.target.value }))}
                  placeholder="https://..."
                  className="w-full rounded-lg border border-slate-600 bg-slate-950 px-3 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
                />
              </div>
            );
          })}
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="submit"
            data-testid="settings-save-urls-btn"
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-black text-slate-950 transition-colors hover:bg-amber-400"
          >
            <Save className="h-3.5 w-3.5" />
            儲存網址設定
          </button>
        </div>
      </form>

      {/* JSON Export / Import */}
      <section className="mt-6 border-t border-slate-800 pt-5 space-y-3">
        <h3 className="text-sm font-bold text-sky-200">資料備份與還原（JSON）</h3>
        <p className="text-xs text-slate-400">
          備份檔會包含 6 位角色額度、網址設定、提示詞庫與所有交接記錄，方便跨瀏覽器或換電腦還原。
        </p>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            data-testid="settings-export-btn"
            onClick={() => {
              onExportJson();
              setStatusMsg({ kind: 'ok', text: '已產生並下載 JSON 備份檔。' });
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/50 bg-sky-500/15 px-4 py-2 text-xs font-bold text-sky-200 transition-colors hover:bg-sky-500/25"
          >
            <Download className="h-4 w-4" />
            匯出 JSON 備份
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-600 bg-slate-800 px-4 py-2 text-xs font-bold text-slate-100 transition-colors hover:border-amber-400/60 hover:text-amber-200"
          >
            <Upload className="h-4 w-4" />
            匯入 JSON 備份
          </button>
        </div>
      </section>

      {/* Reset Defaults */}
      <section className="mt-6 border-t border-slate-800 pt-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-xs font-bold text-red-300">重設所有本機資料</h3>
          <p className="text-[11px] text-slate-400">
            將額度、網址、提示詞庫與交接記錄還原為預設值。
          </p>
        </div>
        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/40 bg-red-950/40 px-3.5 py-2 text-xs font-bold text-red-200 hover:bg-red-900/50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            還原預設值
          </button>
        ) : (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                onResetAllData();
                setConfirmReset(false);
                setStatusMsg({ kind: 'ok', text: '已重設為預設資料。' });
              }}
              className="rounded-xl bg-red-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-red-500"
            >
              確定重設
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="rounded-xl border border-slate-600 bg-slate-800 px-3 py-2 text-xs font-bold text-slate-200 hover:bg-slate-700"
            >
              取消
            </button>
          </div>
        )}
      </section>
    </ModalShell>
  );
};
