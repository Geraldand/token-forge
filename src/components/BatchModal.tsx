import React, { useEffect, useRef, useState } from 'react';
import JSZip from 'jszip';
import { X, Upload, Package, Trash2, Loader2, CheckCircle2, Hash } from 'lucide-react';
import { ExportConfig, TextLayer, TokenProjectConfig } from '../types';
import { Translations } from '../i18n';
import { exportTokenToBlob, RenderAssets } from '../engine/compositor';

interface BatchModalProps {
  t: Translations;
  isOpen: boolean;
  config: TokenProjectConfig;
  currentAssets: RenderAssets;
  exportConfig: ExportConfig;
  customBorderImg: HTMLImageElement | null;
  customMaskImg: HTMLImageElement | null;
  customBgImg: HTMLImageElement | null;
  customBadgeImg: HTMLImageElement | null;
  onClose: () => void;
}

interface BatchItem {
  id: string;
  file: File;
  previewUrl: string;
  baseName: string;
}

type BatchMode = 'multi' | 'sequence';
type SeqPos = 'bottom' | 'bottomRight' | 'center' | 'top';

export const BatchModal: React.FC<BatchModalProps> = ({
  t,
  isOpen,
  config,
  currentAssets,
  exportConfig,
  customBorderImg,
  customMaskImg,
  customBgImg,
  customBadgeImg,
  onClose,
}) => {
  const [mode, setMode] = useState<BatchMode>('multi');
  const [items, setItems] = useState<BatchItem[]>([]);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [doneCount, setDoneCount] = useState<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Numbered Series Export state
  const [seqPrefix, setSeqPrefix] = useState(exportConfig.filename || 'token');
  const [seqStart, setSeqStart] = useState(1);
  const [seqEnd, setSeqEnd] = useState(6);
  const [seqPos, setSeqPos] = useState<SeqPos>('bottomRight');
  const [seqColor, setSeqColor] = useState('#f5e4bc');
  const [seqSize, setSeqSize] = useState(86);

  useEffect(() => {
    if (isOpen) {
      setSeqPrefix(exportConfig.filename || 'token');
      setDoneCount(null);
    }
  }, [isOpen, exportConfig.filename]);

  if (!isOpen) return null;

  const addFiles = (fileList: FileList | File[]) => {
    const arr = Array.from(fileList).filter((f) => f.type.startsWith('image/'));
    const next: BatchItem[] = arr.map((file) => ({
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      file,
      previewUrl: URL.createObjectURL(file),
      baseName: file.name.replace(/\.[^.]+$/, '') || 'asset',
    }));
    setItems((prev) => [...prev, ...next]);
    setDoneCount(null);
  };

  const removeItem = (id: string) => {
    setItems((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((i) => i.id !== id);
    });
  };

  const clearAll = () => {
    items.forEach((i) => URL.revokeObjectURL(i.previewUrl));
    setItems([]);
    setDoneCount(null);
  };

  const runBatchExport = async () => {
    if (items.length === 0 || processing) return;
    setProcessing(true);
    setProgress(0);
    setDoneCount(null);

    try {
      const zip = new JSZip();
      const ext = exportConfig.format === 'jpeg' ? 'jpg' : exportConfig.format;

      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
          const el = new Image();
          el.onload = () => resolve(el);
          el.onerror = reject;
          el.src = item.previewUrl;
        });

        const assets: RenderAssets = {
          subjectImg: img,
          subjectVersion: i + 1000,
          maskVersion: 0,
          fxVersion: 0,
          cutoutMaskCanvas: null,
          popOutMaskCanvas: null,
          fxGlowCanvas: null,
          fxShadeCanvas: null,
          customBorderImg,
          customMaskImg,
          customBgImg,
          customBadgeImg,
        };

        const batchConfig: TokenProjectConfig = {
          ...config,
          transform: { x: 0, y: 0, scale: 1, rotation: 0, flipH: false, flipV: false },
        };

        const { blob } = await exportTokenToBlob(batchConfig, assets, exportConfig);
        zip.file(`${item.baseName}.${ext}`, blob);
        setProgress(Math.round(((i + 1) / items.length) * 100));
      }

      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(zipBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `tabletop_batch_${items.length}_${ext}.zip`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setDoneCount(items.length);
    } finally {
      setProcessing(false);
    }
  };

  const seqCount = Math.max(0, Math.min(50, seqEnd - seqStart + 1));

  const runSequenceExport = async () => {
    if (seqCount <= 0 || processing) return;
    setProcessing(true);
    setProgress(0);
    setDoneCount(null);

    try {
      const zip = new JSZip();
      const ext = exportConfig.format === 'jpeg' ? 'jpg' : exportConfig.format;
      const safePrefix = (seqPrefix.trim() || 'token').replace(/[\\/:*?"<>|]/g, '_');

      const posMap: Record<SeqPos, { x: number; y: number }> = {
        bottom: { x: 0, y: 0.32 },
        bottomRight: { x: 0.27, y: 0.27 },
        center: { x: 0, y: 0 },
        top: { x: 0, y: -0.32 },
      };
      const pos = posMap[seqPos];

      for (let idx = 0; idx < seqCount; idx++) {
        const num = seqStart + idx;
        const numLayer: TextLayer = {
          id: `seq_${num}`,
          text: String(num),
          x: pos.x,
          y: pos.y,
          fontSize: seqSize,
          fontFamily: 'Cinzel',
          color: seqColor,
          strokeColor: '#101014',
          strokeWidth: Math.max(4, Math.round(seqSize * 0.085)),
          rotation: 0,
          curve: 0,
          bold: true,
          shadow: true,
        };

        const seqConfig: TokenProjectConfig = {
          ...config,
          textLayers: [...config.textLayers, numLayer],
        };

        const { blob } = await exportTokenToBlob(seqConfig, currentAssets, exportConfig);
        zip.file(`${safePrefix}_${num}.${ext}`, blob);
        setProgress(Math.round(((idx + 1) / seqCount) * 100));
      }

      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(zipBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${safePrefix}_${seqStart}-${seqStart + seqCount - 1}.zip`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setDoneCount(seqCount);
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-xl bg-[#16161a] border border-[#2d2d37] rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[84vh]">
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#262630]">
          <div className="flex items-center gap-2">
            <Package className="w-4 h-4 text-[#d99b38]" />
            <h2 className="text-sm font-semibold text-white">{t.batch.title}</h2>
            <span className="font-mono text-[11px] text-[#8e8e9c]">
              {config.canvas.width}×{config.canvas.height} • {exportConfig.format.toUpperCase()}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded text-[#8e8e9c] hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Clean Mode Switcher */}
        <div className="px-4 pt-3">
          <div className="grid grid-cols-2 gap-1 bg-[#101014] p-1 rounded-lg border border-[#262630]">
            <button
              type="button"
              onClick={() => {
                setMode('multi');
                setDoneCount(null);
              }}
              className={`py-1.5 rounded-md text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer ${
                mode === 'multi' ? 'bg-[#262630] text-white' : 'text-[#8e8e9c] hover:text-white'
              }`}
            >
              <Package className="w-3.5 h-3.5 text-[#d99b38]" /> {t.batch.modeMulti}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('sequence');
                setDoneCount(null);
              }}
              className={`py-1.5 rounded-md text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer ${
                mode === 'sequence' ? 'bg-[#262630] text-white' : 'text-[#8e8e9c] hover:text-white'
              }`}
            >
              <Hash className="w-3.5 h-3.5 text-[#d99b38]" /> {t.batch.modeSequence}
            </button>
          </div>
        </div>

        <div className="p-4 overflow-y-auto flex-1 space-y-3">
          {mode === 'multi' ? (
            <>
              <input
                ref={inputRef}
                type="file"
                multiple
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files) addFiles(e.target.files);
                  e.target.value = '';
                }}
              />

              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  if (e.dataTransfer.files) addFiles(e.dataTransfer.files);
                }}
                onClick={() => inputRef.current?.click()}
                className="border border-dashed border-[#383846] hover:border-[#d99b38] rounded-lg p-6 text-center cursor-pointer transition-colors bg-[#111115]"
              >
                <Upload className="w-6 h-6 text-[#d99b38] mx-auto mb-2" />
                <p className="text-xs text-[#d0d0da]">{t.batch.dropHint}</p>
              </div>

              {items.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#c0c0cc]">
                      {t.batch.queued} ({items.length})
                    </span>
                    <button
                      type="button"
                      onClick={clearAll}
                      className="text-[#f87171] hover:underline cursor-pointer"
                    >
                      {t.batch.clearAll}
                    </button>
                  </div>
                  <div className="grid grid-cols-5 gap-2">
                    {items.map((item) => (
                      <div
                        key={item.id}
                        className="relative group rounded-lg overflow-hidden border border-[#2a2a33] bg-[#101014] aspect-square"
                      >
                        <img
                          src={item.previewUrl}
                          alt={item.baseName}
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => removeItem(item.id)}
                          className="absolute top-1 right-1 p-1 rounded bg-black/75 text-white opacity-0 group-hover:opacity-100 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="space-y-3 bg-[#121216] p-3.5 rounded-lg border border-[#262630]">
              <p className="text-[11px] text-[#9898a6] leading-relaxed">{t.batch.seqHint}</p>

              <div className="grid grid-cols-3 gap-2.5">
                <div className="col-span-3 sm:col-span-1 space-y-1">
                  <label className="text-[11px] text-[#9898a6] block">{t.batch.seqPrefix}</label>
                  <input
                    type="text"
                    value={seqPrefix}
                    onChange={(e) => setSeqPrefix(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded bg-[#18181e] border border-[#2d2d37] text-xs text-white focus:border-[#d99b38] outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] text-[#9898a6] block">{t.batch.seqStart}</label>
                  <input
                    type="number"
                    min={0}
                    max={99}
                    value={seqStart}
                    onChange={(e) => setSeqStart(Math.max(0, parseInt(e.target.value, 10) || 0))}
                    className="w-full px-2.5 py-1.5 rounded bg-[#18181e] border border-[#2d2d37] text-xs font-mono text-white focus:border-[#d99b38] outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] text-[#9898a6] block">{t.batch.seqEnd}</label>
                  <input
                    type="number"
                    min={seqStart}
                    max={seqStart + 49}
                    value={seqEnd}
                    onChange={(e) =>
                      setSeqEnd(Math.max(seqStart, parseInt(e.target.value, 10) || seqStart))
                    }
                    className="w-full px-2.5 py-1.5 rounded bg-[#18181e] border border-[#2d2d37] text-xs font-mono text-white focus:border-[#d99b38] outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] text-[#9898a6] block">{t.batch.seqPosition}</label>
                <div className="grid grid-cols-4 gap-1.5">
                  {(['bottom', 'bottomRight', 'center', 'top'] as SeqPos[]).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setSeqPos(p)}
                      className={`py-1.5 rounded text-xs border cursor-pointer ${
                        seqPos === p
                          ? 'bg-[#262630] border-[#d99b38] text-white font-medium'
                          : 'bg-[#18181e] border-[#2a2a33] text-[#a0a0ae]'
                      }`}
                    >
                      {t.batch.seqPosOptions[p]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 items-center pt-1">
                <label className="flex items-center justify-between bg-[#18181e] px-2.5 py-1.5 rounded border border-[#2a2a33] text-[11px] text-[#b4b4c0]">
                  <span>{t.batch.seqColor}</span>
                  <input
                    type="color"
                    value={seqColor}
                    onChange={(e) => setSeqColor(e.target.value)}
                    className="w-6 h-5 rounded cursor-pointer bg-transparent border-0"
                  />
                </label>
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-[#9898a6]">{t.batch.seqSize}</span>
                    <span className="font-mono text-[#d4d4dc]">{seqSize}px</span>
                  </div>
                  <input
                    type="range"
                    className="studio-slider w-full block"
                    min={36}
                    max={150}
                    step={2}
                    value={seqSize}
                    onChange={(e) => setSeqSize(Number(e.target.value))}
                  />
                </div>
              </div>
            </div>
          )}

          {processing && (
            <div className="space-y-1">
              <div className="flex justify-between text-[11px] text-[#d99b38]">
                <span>{t.batch.processing}</span>
                <span>{progress}%</span>
              </div>
              <div className="w-full h-1.5 bg-[#101014] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#d99b38] transition-all"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          {doneCount !== null && (
            <div className="flex items-center gap-2 text-xs text-[#86efac] bg-[#13261b] border border-[#244f36] px-3 py-2 rounded-lg">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>ZIP ({doneCount})</span>
            </div>
          )}
        </div>

        <div className="px-4 py-3 border-t border-[#262630] bg-[#121216] flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded text-xs text-[#b4b4c0] hover:text-white cursor-pointer"
          >
            {t.batch.close}
          </button>
          {mode === 'multi' ? (
            <button
              type="button"
              disabled={items.length === 0 || processing}
              onClick={runBatchExport}
              className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#d9453c] hover:bg-[#e5534a] disabled:opacity-45 text-white text-xs font-semibold cursor-pointer"
            >
              {processing ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Package className="w-3.5 h-3.5" />
              )}
              {t.batch.run} ({items.length})
            </button>
          ) : (
            <button
              type="button"
              disabled={seqCount <= 0 || processing}
              onClick={runSequenceExport}
              className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#d9453c] hover:bg-[#e5534a] disabled:opacity-45 text-white text-xs font-semibold cursor-pointer"
            >
              {processing ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Hash className="w-3.5 h-3.5" />
              )}
              {t.batch.seqRun} ({seqCount})
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
