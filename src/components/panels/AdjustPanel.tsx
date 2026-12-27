import React from 'react';
import {
  FlipHorizontal2,
  FlipVertical2,
  RotateCcw,
  RotateCw,
  Maximize2,
  Sparkles,
  Loader2,
  Dices,
  WandSparkles,
  Eraser,
} from 'lucide-react';
import {
  CanvasToolMode,
  DEFAULT_ADJUSTMENTS,
  DEFAULT_TRANSFORM,
  FilterPresetId,
  FxBrushConfig,
  FxBrushMode,
  ImageAdjustments,
  ImageTransform,
  ParticleConfig,
  ParticleLayer,
  ParticleStyle,
} from '../../types';
import { UpscaleQuality } from '../../engine/aiUpscale';
import { FX_QUICK_COLORS } from '../../engine/fxBrush';
import { PARTICLE_DEFAULT_COLORS } from '../../engine/particles';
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
  particles: ParticleConfig;
  fxBrush: FxBrushConfig;
  toolMode: CanvasToolMode;
  hasFxStrokes: boolean;
  transform: ImageTransform;
  onAiUpscale: (quality: UpscaleQuality) => void;
  onChangeAdjustments: (patch: Partial<ImageAdjustments>) => void;
  onApplyFilter: (preset: FilterPresetId) => void;
  onChangeParticles: (patch: Partial<ParticleConfig>) => void;
  onChangeFxBrush: (patch: Partial<FxBrushConfig>) => void;
  onSetToolMode: (mode: CanvasToolMode) => void;
  onClearFxLayer: () => void;
  onChangeTransform: (patch: Partial<ImageTransform>) => void;
  onResetTransform: () => void;
}

const FILTER_IDS: FilterPresetId[] = [
  'none',
  'warm',
  'cool',
  'vivid',
  'muted',
  'dramatic',
  'vintage',
  'bw',
];

const PARTICLE_STYLES: ParticleStyle[] = [
  'none',
  'embers',
  'arcane',
  'snow',
  'starlight',
  'mist',
  'rain',
  'petals',
  'lightning',
];

const FX_MODES: FxBrushMode[] = [
  'fx-glow',
  'fx-sparkle',
  'fx-dodge',
  'fx-burn',
  'fx-tint',
  'fx-saturate',
  'fx-smoke',
  'fx-ember',
  'fx-erase',
];

const FX_NEEDS_COLOR = new Set<FxBrushMode>([
  'fx-glow',
  'fx-sparkle',
  'fx-tint',
  'fx-smoke',
  'fx-ember',
]);

export const AdjustPanel: React.FC<AdjustPanelProps> = ({
  t,
  hasImage,
  imgDims,
  upscaleProgress,
  upscaleError,
  upscaledCount,
  adjustments,
  particles,
  fxBrush,
  toolMode,
  hasFxStrokes,
  transform,
  onAiUpscale,
  onChangeAdjustments,
  onApplyFilter,
  onChangeParticles,
  onChangeFxBrush,
  onSetToolMode,
  onClearFxLayer,
  onChangeTransform,
  onResetTransform,
}) => {
  const busy = !!upscaleProgress;
  const isFxActive = FX_MODES.includes(toolMode as FxBrushMode);

  const handleSelectFxMode = (mode: FxBrushMode) => {
    if (toolMode === mode) {
      onSetToolMode('move');
    } else {
      onChangeFxBrush({ mode });
      onSetToolMode(mode);
    }
  };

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
          label={t.adjust.deblur}
          value={adjustments.deblur ?? 0}
          min={0}
          max={100}
          step={2}
          defaultValue={0}
          onChange={(v) => onChangeAdjustments({ deblur: v })}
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

        <SliderControl
          label={t.adjust.texture}
          value={adjustments.texture ?? 0}
          min={-50}
          max={100}
          step={2}
          defaultValue={0}
          onChange={(v) => onChangeAdjustments({ texture: v })}
        />

        <SliderControl
          label={t.adjust.sharpen}
          value={adjustments.sharpen ?? 0}
          min={0}
          max={100}
          step={2}
          defaultValue={0}
          onChange={(v) => onChangeAdjustments({ sharpen: v })}
        />
      </div>

      {/* Local FX Brush (Eye Glow, Sparkle, Dodge, Burn, FX Erase) */}
      <div className="bg-[#1b1b21] p-3 rounded-lg border border-[#2a2a33] space-y-2.5">
        <SectionHeader
          title={t.adjust.fxBrushTitle}
          action={
            hasFxStrokes && (
              <button
                type="button"
                onClick={onClearFxLayer}
                className="text-[11px] text-[#8e8e9c] hover:text-[#f87171] flex items-center gap-1 cursor-pointer"
              >
                <Eraser className="w-2.5 h-2.5" /> {t.adjust.fxClear}
              </button>
            )
          }
        />

        {t.adjust.fxBrushHint && (
          <p className="text-[10px] leading-relaxed text-[#848494]">{t.adjust.fxBrushHint}</p>
        )}

        <div className="grid grid-cols-3 gap-1">
          {FX_MODES.map((m) => {
            const active = toolMode === m;
            return (
              <button
                key={m}
                type="button"
                disabled={!hasImage}
                onClick={() => handleSelectFxMode(m)}
                className={`py-1.5 px-1.5 rounded border text-[11px] transition-colors cursor-pointer disabled:opacity-40 flex items-center justify-center gap-1 ${
                  active
                    ? 'bg-[#2a2634] border-[#5ce1ff] text-white font-semibold'
                    : 'bg-[#141418] border-[#2a2a33] text-[#b4b4c0] hover:border-[#3e3e4c]'
                }`}
              >
                {m === 'fx-glow' || m === 'fx-sparkle' || m === 'fx-ember' ? (
                  <WandSparkles className="w-2.5 h-2.5 shrink-0 text-[#d99b38]" />
                ) : null}
                <span className="truncate">{t.adjust.fxModes[m]}</span>
              </button>
            );
          })}
        </div>

        {(isFxActive || hasFxStrokes) && (
          <div className="space-y-2.5 pt-1 border-t border-[#262630]">
            {FX_NEEDS_COLOR.has(fxBrush.mode) && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-[#b4b4c0]">
                  <span>{t.adjust.fxColor}</span>
                  <input
                    type="color"
                    value={fxBrush.color}
                    onChange={(e) => onChangeFxBrush({ color: e.target.value })}
                    className="w-6 h-5 rounded cursor-pointer bg-transparent border-0"
                  />
                </div>
                <div className="flex items-center gap-1.5">
                  {FX_QUICK_COLORS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => onChangeFxBrush({ color: hex })}
                      className={`w-5 h-5 rounded-full border cursor-pointer transition-transform ${
                        fxBrush.color.toLowerCase() === hex
                          ? 'border-white scale-110'
                          : 'border-white/25'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>
            )}

            <SliderControl
              label={t.adjust.fxSize}
              value={fxBrush.size}
              min={3}
              max={64}
              step={1}
              unit="px"
              defaultValue={14}
              onChange={(v) => onChangeFxBrush({ size: v })}
            />
            <SliderControl
              label={t.adjust.fxIntensity}
              value={Math.round(fxBrush.intensity * 100)}
              min={10}
              max={100}
              step={2}
              unit="%"
              defaultValue={72}
              onChange={(v) => onChangeFxBrush({ intensity: v / 100 })}
            />
          </div>
        )}
      </div>

      {/* Atmospheric Particle Effects */}
      <div className="bg-[#1b1b21] p-3 rounded-lg border border-[#2a2a33] space-y-2.5">
        <SectionHeader
          title={t.adjust.particlesTitle}
          action={
            particles.style !== 'none' && (
              <button
                type="button"
                onClick={() => onChangeParticles({ seed: Math.floor(Math.random() * 9999) })}
                className="text-[11px] text-[#a8a8b3] hover:text-[#e5a93c] flex items-center gap-1 cursor-pointer"
              >
                <Dices className="w-3 h-3" /> {t.adjust.rerollParticles}
              </button>
            )
          }
        />

        <div className="grid grid-cols-3 gap-1">
          {PARTICLE_STYLES.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() =>
                onChangeParticles({
                  style: st,
                  ...(st !== 'none' ? { color: PARTICLE_DEFAULT_COLORS[st] } : {}),
                })
              }
              className={`py-1.5 px-1.5 rounded border text-[11px] transition-colors cursor-pointer ${
                particles.style === st
                  ? 'bg-[#262630] border-[#d99b38] text-white font-medium'
                  : 'bg-[#141418] border-[#2a2a33] text-[#a6a6b4] hover:border-[#3e3e4c]'
              }`}
            >
              {t.adjust.particleStyles[st]}
            </button>
          ))}
        </div>

        {particles.style !== 'none' && (
          <div className="space-y-2.5 pt-1 border-t border-[#262630]">
            <div className="flex items-center justify-between text-[11px] text-[#b4b4c0]">
              <span>{t.adjust.particleColor}</span>
              <input
                type="color"
                value={particles.color}
                onChange={(e) => onChangeParticles({ color: e.target.value })}
                className="w-6 h-5 rounded cursor-pointer bg-transparent border-0"
              />
            </div>

            <div className="grid grid-cols-2 gap-1 bg-[#121216] p-1 rounded border border-[#282832]">
              {(['inside', 'above-frame'] as ParticleLayer[]).map((ly) => (
                <button
                  key={ly}
                  type="button"
                  onClick={() => onChangeParticles({ layer: ly })}
                  className={`py-1 rounded text-[10px] font-medium cursor-pointer ${
                    particles.layer === ly
                      ? 'bg-[#2a2a35] text-white font-semibold'
                      : 'text-[#8e8e9c] hover:text-white'
                  }`}
                >
                  {t.adjust.particleLayers[ly]}
                </button>
              ))}
            </div>

            <SliderControl
              label={t.adjust.particleDensity}
              value={particles.density}
              min={10}
              max={100}
              step={2}
              defaultValue={45}
              onChange={(v) => onChangeParticles({ density: v })}
            />
            <SliderControl
              label={t.adjust.particleSize}
              value={Math.round(particles.size * 100)}
              min={50}
              max={220}
              step={5}
              unit="%"
              defaultValue={100}
              onChange={(v) => onChangeParticles({ size: v / 100 })}
            />
            <SliderControl
              label={t.adjust.particleOpacity}
              value={Math.round(particles.opacity * 100)}
              min={10}
              max={100}
              step={2}
              unit="%"
              defaultValue={85}
              onChange={(v) => onChangeParticles({ opacity: v / 100 })}
            />
          </div>
        )}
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

      {/* Expanded Tone & Color Sliders */}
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
          label={t.adjust.highlights}
          value={adjustments.highlights}
          min={-100}
          max={100}
          step={2}
          defaultValue={0}
          onChange={(v) => onChangeAdjustments({ highlights: v, filterPreset: 'none' })}
        />
        <SliderControl
          label={t.adjust.shadows}
          value={adjustments.shadows}
          min={-100}
          max={100}
          step={2}
          defaultValue={0}
          onChange={(v) => onChangeAdjustments({ shadows: v, filterPreset: 'none' })}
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
          label={t.adjust.tint}
          value={adjustments.tint}
          min={-100}
          max={100}
          step={1}
          defaultValue={0}
          onChange={(v) => onChangeAdjustments({ tint: v, filterPreset: 'none' })}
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
          label={t.adjust.bloom}
          value={adjustments.bloom}
          min={0}
          max={100}
          step={2}
          unit="%"
          defaultValue={0}
          onChange={(v) => onChangeAdjustments({ bloom: v, filterPreset: 'none' })}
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
          <button
            type="button"
            onClick={() => {
              let next = transform.rotation - 90;
              if (next < -180) next += 360;
              onChangeTransform({ rotation: next });
            }}
            className="flex items-center justify-center gap-1.5 py-1.5 rounded text-xs border bg-[#141418] border-[#2a2a33] text-[#a6a6b4] hover:border-[#3e3e4c] hover:text-white cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" /> {t.adjust.rotateLeft90}
          </button>
          <button
            type="button"
            onClick={() => {
              let next = transform.rotation + 90;
              if (next > 180) next -= 360;
              onChangeTransform({ rotation: next });
            }}
            className="flex items-center justify-center gap-1.5 py-1.5 rounded text-xs border bg-[#141418] border-[#2a2a33] text-[#a6a6b4] hover:border-[#3e3e4c] hover:text-white cursor-pointer"
          >
            <RotateCw className="w-3 h-3" /> {t.adjust.rotateRight90}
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
