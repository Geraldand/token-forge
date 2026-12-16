import React from 'react';
import {
  FlipHorizontal2,
  FlipVertical2,
  RotateCcw,
  Maximize2,
  Sparkles,
  Loader2,
} from 'lucide-react';
import {
  DEFAULT_ADJUSTMENTS,
  DEFAULT_TRANSFORM,
  FilterPresetId,
  ImageAdjustments,
  ImageTransform,
} from '../../types';
import { UpscaleQuality } from '../../engine/aiUpscale';
import { Translations } from '../../i18n';
import { SectionHeader, SliderControl } from '../SliderControl';

interface AdjustPanelProps {
  t: Translations;
  hasImage: boolean;
  imgDims: { w: number; h: number } | null;
  upscaleProgress: { percent: number; stage: string } | null;
  upscaleError: string | null;
  upscaledCount: number;
  adjustments: ImageAdjustments;
  transform: ImageTransform;
  onAiUpscale: (quality: UpscaleQuality) => void;
  onChangeAdjustments: (patch: Partial<ImageAdjustments>) => void;
  onApplyFilter: (preset: FilterPresetId) => void;
  onChangeTransform: (patch: Partial<ImageTransform>) => void;
  onResetTransform: () => void;
}

const FILTER_IDS: FilterPresetId[] = ['none', 'warm', 'cool', 'vivid', 'muted', 'vintage', 'bw'];

export const AdjustPanel: React.FC<AdjustPanelProps> = ({
  t,
  hasImage,
  imgDims,
  upscaleProgress,
  upscaleError,
  upscaledCount,
  adjustments,
  transform,
  onAiUpscale,
  onChangeAdjustments,
  onApplyFilter,
  onChangeTransform,
  onResetTransform,
}) => {
  const busy = !!upscaleProgress;

  return (
    <div className="space-y-4">
      {/* Local Neural AI 2x Super-Resolution */}
      <div className="bg-[#1b1b21] p-3 rounded-lg border border-[#2a2a33] space-y-2.5">
        <SectionHeader
          title={t.adjust.enhanceTitle}
          action={
            imgDims && (
              <span className="font-mono text-[10px] text-[#8e8e9c]">
                {imgDims.w}×{imgDims.h}
                {upscaledCount > 0 ? ` (${t.adjust.upscaledDone})` : ''}
              </span>
            )
          }
        />

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            disabled={!hasImage || busy}
            onClick={() => onAiUpscale('standard')}
            className="flex items-center justify-center gap-1 py-2 px-2 rounded-lg bg-[#25252f] hover:bg-[#30303e] disabled:opacity-45 border border-[#3a3a4a] text-[#e6e6ec] text-[11px] font-medium transition-colors cursor-pointer"
          >
            {busy ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : (
              <Sparkles className="w-3 h-3 text-[#d99b38]" />
            )}
            {t.adjust.aiStandard}
          </button>

          <button
            type="button"
            disabled={!hasImage || busy}
            onClick={() => onAiUpscale('fine')}
            className="flex items-center justify-center gap-1 py-2 px-2 rounded-lg bg-[#2a2620] hover:bg-[#383126] disabled:opacity-45 border border-[#d99b38]/60 text-[#f5ca74] text-[11px] font-semibold transition-colors cursor-pointer"
          >
            {busy ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
            {t.adjust.aiFine}
          </button>
        </div>

        {upscaleProgress && (
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[10px] text-[#d99b38]">
              <span>
                {upscaleProgress.stage === 'load' || upscaleProgress.stage === 'model'
                  ? t.adjust.aiLoading
                  : t.adjust.aiRunning}
              </span>
              <span className="font-mono">{upscaleProgress.percent}%</span>
            </div>
            <div className="w-full h-1.5 bg-[#121216] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#d99b38] transition-all duration-150"
                style={{ width: `${upscaleProgress.percent}%` }}
              />
            </div>
          </div>
        )}

        {upscaleError && (
          <div className="text-[11px] text-[#fca5a5] bg-[#2e1719] border border-[#5c2529] rounded px-2.5 py-1.5">
            {upscaleError}
          </div>
        )}

        <SliderControl
          label={t.adjust.denoise}
          value={adjustments.denoise}
          min={0}
          max={100}
          step={2}
          defaultValue={0}
          onChange={(v) => onChangeAdjustments({ denoise: v })}
        />

        <SliderControl
          label={t.adjust.clarity}
          value={adjustments.clarity}
          min={0}
          max={100}
          step={2}
          defaultValue={0}
          onChange={(v) => onChangeAdjustments({ clarity: v })}
        />
      </div>

      {/* Minimal Color Presets */}
      <div>
        <SectionHeader
          title={t.adjust.filtersTitle}
          action={
            <button
              type="button"
              onClick={() => onChangeAdjustments({ ...DEFAULT_ADJUSTMENTS })}
              className="text-[11px] text-[#8e8e9c] hover:text-[#e5a93c] flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-2.5 h-2.5" /> {t.adjust.resetColor}
            </button>
          }
        />
        <div className="grid grid-cols-4 gap-1">
          {FILTER_IDS.map((fid) => (
            <button
              key={fid}
              type="button"
              onClick={() => onApplyFilter(fid)}
              className={`py-1.5 px-1.5 rounded border text-[11px] transition-colors cursor-pointer ${
                adjustments.filterPreset === fid
                  ? 'bg-[#262630] border-[#d99b38] text-white font-medium'
                  : 'bg-[#1b1b21] border-[#2a2a33] text-[#a6a6b4] hover:border-[#3e3e4c]'
              }`}
            >
              {t.adjust.filters[fid]}
            </button>
          ))}
        </div>
      </div>

      {/* Tone & Color Sliders */}
      <div className="bg-[#1b1b21] p-3 rounded-lg border border-[#2a2a33] space-y-2.5">
        <SectionHeader title={t.adjust.colorTitle} />

        <SliderControl
          label={t.adjust.brightness}
          value={adjustments.brightness}
          min={-80}
          max={80}
          step={1}
          defaultValue={0}
          onChange={(v) => onChangeAdjustments({ brightness: v, filterPreset: 'none' })}
        />
        <SliderControl
          label={t.adjust.contrast}
          value={adjustments.contrast}
          min={-75}
          max={100}
          step={1}
          defaultValue={0}
          onChange={(v) => onChangeAdjustments({ contrast: v, filterPreset: 'none' })}
        />
        <SliderControl
          label={t.adjust.saturation}
          value={adjustments.saturation}
          min={-100}
          max={100}
          step={1}
          defaultValue={0}
          onChange={(v) => onChangeAdjustments({ saturation: v, filterPreset: 'none' })}
        />
        <SliderControl
          label={t.adjust.warmth}
          value={adjustments.warmth}
          min={-100}
          max={100}
          step={1}
          defaultValue={0}
          onChange={(v) => onChangeAdjustments({ warmth: v, filterPreset: 'none' })}
        />
        <SliderControl
          label={t.adjust.hue}
          value={adjustments.hue}
          min={-180}
          max={180}
          step={1}
          unit="°"
          defaultValue={0}
          onChange={(v) => onChangeAdjustments({ hue: v, filterPreset: 'none' })}
        />
        <SliderControl
          label={t.adjust.sepia}
          value={adjustments.sepia}
          min={0}
          max={100}
          step={1}
          unit="%"
          defaultValue={0}
          onChange={(v) => onChangeAdjustments({ sepia: v, filterPreset: 'none' })}
        />
      </div>

      {/* Transform */}
      <div className="bg-[#1b1b21] p-3 rounded-lg border border-[#2a2a33] space-y-2.5">
        <SectionHeader
          title={t.adjust.transformTitle}
          action={
            <button
              type="button"
              onClick={onResetTransform}
              className="text-[11px] text-[#8e8e9c] hover:text-[#e5a93c] flex items-center gap-1 cursor-pointer"
            >
              <Maximize2 className="w-2.5 h-2.5" /> {t.adjust.resetTransform}
            </button>
          }
        />

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => onChangeTransform({ flipH: !transform.flipH })}
            className={`flex items-center justify-center gap-1.5 py-1.5 rounded text-xs border cursor-pointer ${
              transform.flipH
                ? 'bg-[#262630] border-[#d99b38] text-white'
                : 'bg-[#141418] border-[#2a2a33] text-[#a6a6b4]'
            }`}
          >
            <FlipHorizontal2 className="w-3.5 h-3.5" /> {t.adjust.flipH}
          </button>
          <button
            type="button"
            onClick={() => onChangeTransform({ flipV: !transform.flipV })}
            className={`flex items-center justify-center gap-1.5 py-1.5 rounded text-xs border cursor-pointer ${
              transform.flipV
                ? 'bg-[#262630] border-[#d99b38] text-white'
                : 'bg-[#141418] border-[#2a2a33] text-[#a6a6b4]'
            }`}
          >
            <FlipVertical2 className="w-3.5 h-3.5" /> {t.adjust.flipV}
          </button>
        </div>

        <SliderControl
          label={t.adjust.scale}
          value={Math.round(transform.scale * 100)}
          min={25}
          max={350}
          step={1}
          unit="%"
          defaultValue={Math.round(DEFAULT_TRANSFORM.scale * 100)}
          onChange={(v) => onChangeTransform({ scale: v / 100 })}
        />
        <SliderControl
          label={t.adjust.rotation}
          value={transform.rotation}
          min={-180}
          max={180}
          step={1}
          unit="°"
          defaultValue={0}
          onChange={(v) => onChangeTransform({ rotation: v })}
        />
        <div className="grid grid-cols-2 gap-2.5">
          <SliderControl
            label={t.adjust.posX}
            value={Math.round(transform.x * 100)}
            min={-80}
            max={80}
            step={1}
            unit="%"
            defaultValue={0}
            onChange={(v) => onChangeTransform({ x: v / 100 })}
          />
          <SliderControl
            label={t.adjust.posY}
            value={Math.round(transform.y * 100)}
            min={-80}
            max={80}
            step={1}
            unit="%"
            defaultValue={0}
            onChange={(v) => onChangeTransform({ y: v / 100 })}
          />
        </div>
      </div>
    </div>
  );
};
