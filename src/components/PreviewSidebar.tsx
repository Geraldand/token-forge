import React, { useState } from 'react';
import {
  Download,
  Copy,
  Check,
  ImagePlus,
  Trash2,
  BookmarkPlus,
  Clock,
  PencilLine,
  X,
} from 'lucide-react';
import {
  CanvasSizeConfig,
  ExportConfig,
  ExportFormat,
  RecentToken,
  SavedPreset,
} from '../types';
import { Translations } from '../i18n';

interface PreviewSidebarProps {
  t: Translations;
  canvas: CanvasSizeConfig;
  exportConfig: ExportConfig;
  savedPresets: SavedPreset[];
  recentTokens: RecentToken[];
  onChangeExport: (patch: Partial<ExportConfig>) => void;
  onDownload: () => void;
  onCopyToClipboard: () => Promise<boolean>;
  onChooseImage: () => void;
  onClearImage: () => void;
  onSavePreset: (name: string) => void;
  onLoadPreset: (preset: SavedPreset) => void;
  onDeletePreset: (id: string) => void;
  onRestoreRecent: (id: string) => void;
  onRedownloadRecent: (id: string) => void;
  onDeleteRecent: (id: string) => void;
  onClearRecent: () => void;
}

export const PreviewSidebar: React.FC<PreviewSidebarProps> = ({
  t,
  canvas,
  exportConfig,
  savedPresets,
  recentTokens,
  onChangeExport,
  onDownload,
  onCopyToClipboard,
  onChooseImage,
  onClearImage,
  onSavePreset,
  onLoadPreset,
  onDeletePreset,
  onRestoreRecent,
  onRedownloadRecent,
  onDeleteRecent,
  onClearRecent,
}) => {
  const [copied, setCopied] = useState(false);
  const [presetNameInput, setPresetNameInput] = useState('');
  const [showPresetForm, setShowPresetForm] = useState(false);

  const handleCopy = async () => {
    const ok = await onCopyToClipboard();
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    }
  };

  return (
    <aside className="w-[248px] shrink-0 bg-[#16161a] border-l border-[#262630] flex flex-col overflow-y-auto">
      {/* Quick Source Actions */}
      <div className="p-3.5 border-b border-[#24242d] grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={onChooseImage}
          className="flex items-center justify-center gap-1.5 py-2 rounded-lg bg-[#22222a] hover:bg-[#2c2c36] border border-[#32323f] text-xs font-medium text-white cursor-pointer"
        >
          <ImagePlus className="w-3.5 h-3.5 text-[#d99b38]" />
          {t.top.upload}
        </button>
        <button
          type="button"
          onClick={onClearImage}
          className="flex items-center justify-center gap-1.5 py-2 rounded-lg bg-[#1b1b21] hover:bg-[#2a1d20] border border-[#2a2a33] text-xs text-[#a6a6b4] hover:text-[#fca5a5] cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
          {t.top.clear}
        </button>
      </div>

      {/* Export Controls */}
      <div className="p-3.5 border-b border-[#24242d] space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold tracking-wide text-[#8e8e9c] uppercase">
            {t.exportPanel.title}
          </span>
          <span className="font-mono text-[10px] text-[#848494]">
            {canvas.width}×{canvas.height}
          </span>
        </div>

        <div className="space-y-1">
          <label className="text-[11px] text-[#9898a6] block">{t.exportPanel.format}</label>
          <select
            aria-label={t.exportPanel.format}
            value={exportConfig.format}
            onChange={(e) => onChangeExport({ format: e.target.value as ExportFormat })}
            className="w-full px-2.5 py-1.5 rounded-lg bg-[#111115] border border-[#2f2f3b] text-xs font-semibold text-white focus:border-[#d99b38] outline-none cursor-pointer"
          >
            <option value="webp">WEBP</option>
            <option value="png">PNG</option>
            <option value="jpeg">JPG</option>
          </select>
        </div>

        {exportConfig.format !== 'png' && (
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-[#9898a6]">{t.exportPanel.quality}</span>
              <span className="font-mono text-[#d4d4dc]">
                {Math.round(exportConfig.quality * 100)}%
              </span>
            </div>
            <input
              type="range"
              className="studio-slider w-full block"
              min={50}
              max={100}
              step={1}
              value={Math.round(exportConfig.quality * 100)}
              onChange={(e) => onChangeExport({ quality: Number(e.target.value) / 100 })}
            />
          </div>
        )}

        {exportConfig.format === 'jpeg' && (
          <div className="flex items-center justify-between text-[11px] bg-[#111115] px-2.5 py-1.5 rounded border border-[#2a2a33]">
            <span className="text-[#9898a6]">{t.exportPanel.jpgBg}</span>
            <input
              type="color"
              value={exportConfig.jpegBgColor}
              onChange={(e) => onChangeExport({ jpegBgColor: e.target.value })}
              className="w-6 h-5 rounded cursor-pointer bg-transparent border-0"
            />
          </div>
        )}

        <div className="space-y-1">
          <label className="text-[11px] text-[#9898a6] block">{t.exportPanel.filename}</label>
          <div className="flex items-center bg-[#111115] rounded-lg border border-[#2a2a33] focus-within:border-[#d99b38] overflow-hidden">
            <input
              type="text"
              value={exportConfig.filename}
              onChange={(e) => onChangeExport({ filename: e.target.value })}
              className="flex-1 bg-transparent px-2.5 py-1.5 text-xs text-white outline-none min-w-0"
            />
            <span className="px-2 text-[10px] font-mono text-[#848494] bg-[#1a1a20] py-1.5 border-l border-[#2a2a33]">
              .{exportConfig.format === 'jpeg' ? 'jpg' : exportConfig.format}
            </span>
          </div>
        </div>

        <div className="space-y-1.5 pt-1">
          <button
            type="button"
            onClick={onDownload}
            className="w-full flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg bg-[#d9453c] hover:bg-[#e5534a] text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            {t.top.download} (.{exportConfig.format === 'jpeg' ? 'JPG' : exportConfig.format.toUpperCase()})
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-[#202028] hover:bg-[#2a2a34] border border-[#30303c] text-xs text-[#d4d4dc] cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#4ade80]" />
                <span className="text-[#86efac]">{t.top.copied}</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-[#d99b38]" />
                {t.top.copy}
              </>
            )}
          </button>
        </div>
      </div>

      {/* Saved Styles */}
      <div className="p-3.5 border-b border-[#24242d] space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold text-[#8e8e9c] uppercase">
            {t.exportPanel.presets}
          </span>
          <button
            type="button"
            onClick={() => setShowPresetForm((v) => !v)}
            className="text-[11px] text-[#d99b38] hover:text-[#f0c068] flex items-center gap-1 cursor-pointer"
          >
            <BookmarkPlus className="w-3 h-3" /> {t.exportPanel.savePreset}
          </button>
        </div>

        {showPresetForm && (
          <div className="flex gap-1">
            <input
              type="text"
              value={presetNameInput}
              onChange={(e) => setPresetNameInput(e.target.value)}
              placeholder={t.exportPanel.presetPlaceholder}
              className="flex-1 min-w-0 px-2 py-1 rounded bg-[#111115] border border-[#32323f] text-xs text-white outline-none focus:border-[#d99b38]"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && presetNameInput.trim()) {
                  onSavePreset(presetNameInput.trim());
                  setPresetNameInput('');
                  setShowPresetForm(false);
                }
              }}
            />
            <button
              type="button"
              onClick={() => {
                if (!presetNameInput.trim()) return;
                onSavePreset(presetNameInput.trim());
                setPresetNameInput('');
                setShowPresetForm(false);
              }}
              className="px-2.5 py-1 rounded bg-[#d99b38] text-[#111115] text-xs font-semibold cursor-pointer"
            >
              {t.exportPanel.save}
            </button>
          </div>
        )}

        {savedPresets.length > 0 && (
          <div className="space-y-1">
            {savedPresets.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between px-2 py-1.5 rounded bg-[#1b1b21] border border-[#2a2a33] hover:border-[#3e3e4c]"
              >
                <button
                  type="button"
                  onClick={() => onLoadPreset(p)}
                  className="text-xs text-[#e0e0e8] hover:text-white truncate text-left flex-1 cursor-pointer"
                >
                  {p.name}
                </button>
                <button
                  type="button"
                  onClick={() => onDeletePreset(p.id)}
                  className="text-[#787886] hover:text-[#f87171] p-0.5 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Recent Exports (Click to Re-Edit Full Project Snapshot!) */}
      {recentTokens.length > 0 && (
        <div className="p-3.5 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#8e8e9c]">
              <Clock className="w-3 h-3 shrink-0" />
              <span className="truncate">{t.exportPanel.recent}</span>
              <span className="font-mono text-[10px] text-[#6e6e7c]">({recentTokens.length})</span>
            </div>
            <button
              type="button"
              onClick={onClearRecent}
              className="text-[10px] text-[#787886] hover:text-[#f87171] cursor-pointer shrink-0 ml-1"
            >
              {t.exportPanel.recentClearAll}
            </button>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {recentTokens.map((item) => (
              <div
                key={item.id}
                className="group relative aspect-square rounded-lg bg-checkerboard border border-[#2a2a33] hover:border-[#d99b38] overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => onRestoreRecent(item.id)}
                  title={`${item.name} (${item.width}×${item.height}) — ${t.exportPanel.recentEditHint}`}
                  className="w-full h-full p-0.5 block cursor-pointer"
                >
                  <img
                    src={item.dataUrl}
                    alt={item.name}
                    className="w-full h-full object-contain"
                  />
                  <div className="absolute inset-0 bg-[#0e0e12]/72 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-0.5 text-white">
                    <PencilLine className="w-3.5 h-3.5 text-[#f0c068]" />
                    <span className="text-[9px] font-medium leading-tight">
                      {t.exportPanel.recentEditHint}
                    </span>
                  </div>
                </button>
                <button
                  type="button"
                  title={t.exportPanel.recentQuickDownload}
                  onClick={(e) => {
                    e.stopPropagation();
                    onRedownloadRecent(item.id);
                  }}
                  className="absolute top-0.5 left-0.5 p-0.5 rounded bg-black/75 text-[#d4d4dc] hover:text-[#f0c068] opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                >
                  <Download className="w-2.5 h-2.5" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteRecent(item.id);
                  }}
                  className="absolute top-0.5 right-0.5 p-0.5 rounded bg-black/75 text-[#a0a0ae] hover:text-[#f87171] opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                >
                  <X className="w-2.5 h-2.5" />
                </button>
                <span className="pointer-events-none absolute bottom-0.5 right-0.5 text-[8px] font-mono bg-black/75 text-white px-1 rounded uppercase">
                  {item.format === 'jpeg' ? 'jpg' : item.format}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </aside>
  );
};
