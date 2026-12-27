import React, { useRef } from 'react';
import { Upload } from 'lucide-react';
import { BackgroundConfig, BackgroundMode } from '../../types';
import { TEXTURE_PRESETS } from '../../engine/textures';
import { Translations } from '../../i18n';
import { SectionHeader, SliderControl } from '../SliderControl';

interface BackgroundPanelProps {
  t: Translations;
  background: BackgroundConfig;
  hasCustomBg: boolean;
  onChange: (patch: Partial<BackgroundConfig>) => void;
  onUploadCustomBg: (file: File) => void;
}

const SOLID_SWATCHES = [
  '#4e1416',
  '#6d727a',
  '#1f293b',
  '#22332a',
  '#352645',
  '#594124',
  '#18181d',
  '#dcd3c0',
];

export const BackgroundPanel: React.FC<BackgroundPanelProps> = ({
  t,
  background,
  hasCustomBg,
  onChange,
  onUploadCustomBg,
}) => {
  const bgFileInputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="space-y-4">
      <div>
        <SectionHeader title={t.background.modeTitle} />
        <div className="grid grid-cols-5 gap-1 bg-[#121216] p-1 rounded-lg border border-[#2a2a33]">
          {(['texture', 'solid', 'gradient', 'image', 'transparent'] as BackgroundMode[]).map(
            (m) => (
              <button
                key={m}
                type="button"
                onClick={() => onChange({ mode: m })}
                className={`py-1.5 rounded text-[11px] font-medium cursor-pointer ${
                  background.mode === m
                    ? 'bg-[#282832] text-white font-semibold'
                    : 'text-[#8e8e9c] hover:text-white'
                }`}
              >
                {t.background.modes[m]}
              </button>
            )
          )}
        </div>
      </div>

      {/* Clean flat grid of 14 crisp tactile textures + selectable pattern motifs */}
      {background.mode === 'texture' && (
        <div className="space-y-3">
          <div>
            <SectionHeader title={t.background.texturesTitle} />
            <div className="grid grid-cols-2 gap-1.5">
              {TEXTURE_PRESETS.map((tex) => {
                const active = background.textureId === tex.id;
                return (
                  <button
                    key={tex.id}
                    type="button"
                    onClick={() => onChange({ textureId: tex.id })}
                    className={`flex items-center gap-2 p-2 rounded-lg border text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#262630] border-[#d99b38]'
                        : 'bg-[#1b1b21] border-[#2a2a33] hover:border-[#3e3e4c]'
                    }`}
                  >
                    <div
                      className="w-6 h-6 rounded-md shrink-0 border border-white/20"
                      style={{ background: tex.previewGradient }}
                    />
                    <span className="text-[11px] text-[#e0e0e8] leading-tight">
                      {t.background.textures[tex.id]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {(background.textureId === 'damask' ||
            background.textureId === 'art-deco' ||
            background.textureId === 'arcane-mist') && (
            <div className="bg-[#1b1b21] p-2.5 rounded-lg border border-[#2a2a33] space-y-2">
              <SectionHeader title={t.background.patternVariantTitle} />
              <div className="grid grid-cols-2 gap-1.5">
                {t.background.patternVariants[background.textureId].map((label, idx) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => onChange({ textureVariant: idx })}
                    className={`py-1.5 px-2 rounded border text-[11px] transition-colors cursor-pointer ${
                      (background.textureVariant ?? 0) === idx
                        ? 'bg-[#282832] border-[#d99b38] text-white font-medium'
                        : 'bg-[#141418] border-[#2a2a33] text-[#a0a0ae] hover:border-[#3e3e4b]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {background.mode === 'solid' && (
        <div className="bg-[#1b1b21] p-3 rounded-lg border border-[#2a2a33] space-y-2.5">
          <div className="flex items-center justify-between text-xs text-[#b4b4c0]">
            <span>{t.background.solidColor}</span>
            <input
              type="color"
              value={background.color}
              onChange={(e) => onChange({ color: e.target.value })}
              className="w-7 h-6 rounded cursor-pointer bg-transparent border-0"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {SOLID_SWATCHES.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => onChange({ color: hex })}
                className={`w-6 h-6 rounded-full border cursor-pointer ${
                  background.color.toLowerCase() === hex ? 'border-white scale-110' : 'border-white/20'
                }`}
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>
        </div>
      )}

      {background.mode === 'gradient' && (
        <div className="bg-[#1b1b21] p-3 rounded-lg border border-[#2a2a33] space-y-2.5">
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => onChange({ gradientType: 'radial' })}
              className={`py-1.5 rounded text-xs border cursor-pointer ${
                background.gradientType === 'radial'
                  ? 'bg-[#282832] border-[#d99b38] text-white'
                  : 'bg-[#141418] border-[#2a2a33] text-[#a0a0ae]'
              }`}
            >
              {t.background.radial}
            </button>
            <button
              type="button"
              onClick={() => onChange({ gradientType: 'linear' })}
              className={`py-1.5 rounded text-xs border cursor-pointer ${
                background.gradientType === 'linear'
                  ? 'bg-[#282832] border-[#d99b38] text-white'
                  : 'bg-[#141418] border-[#2a2a33] text-[#a0a0ae]'
              }`}
            >
              {t.background.linear}
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <label className="flex items-center justify-between bg-[#131317] px-2 py-1.5 rounded border border-[#2a2a33] text-[11px] text-[#b4b4c0]">
              <span>{t.background.color1}</span>
              <input
                type="color"
                value={background.color}
                onChange={(e) => onChange({ color: e.target.value })}
                className="w-6 h-5 rounded cursor-pointer bg-transparent border-0"
              />
            </label>
            <label className="flex items-center justify-between bg-[#131317] px-2 py-1.5 rounded border border-[#2a2a33] text-[11px] text-[#b4b4c0]">
              <span>{t.background.color2}</span>
              <input
                type="color"
                value={background.gradientColor2}
                onChange={(e) => onChange({ gradientColor2: e.target.value })}
                className="w-6 h-5 rounded cursor-pointer bg-transparent border-0"
              />
            </label>
          </div>
          {background.gradientType === 'linear' && (
            <SliderControl
              label={t.background.angle}
              value={background.gradientAngle}
              min={0}
              max={360}
              step={2}
              unit="°"
              defaultValue={135}
              onChange={(v) => onChange({ gradientAngle: v })}
            />
          )}
        </div>
      )}

      {background.mode === 'image' && (
        <div className="bg-[#1b1b21] p-3 rounded-lg border border-[#2a2a33]">
          <input
            ref={bgFileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onUploadCustomBg(file);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => bgFileInputRef.current?.click()}
            className="w-full flex items-center justify-center gap-1.5 py-2 rounded bg-[#25252e] hover:bg-[#30303c] border border-[#363644] text-xs text-white cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-[#d99b38]" />
            {hasCustomBg ? t.background.replaceBg : t.background.uploadBg}
          </button>
        </div>
      )}

      {background.mode !== 'transparent' && (
        <div className="bg-[#1b1b21] p-3 rounded-lg border border-[#2a2a33] space-y-2.5">
          <SectionHeader title={t.background.adjustTitle} />

          {(background.mode === 'texture' || background.mode === 'image') && (
            <>
              <SliderControl
                label={t.background.brightness}
                value={Math.round(background.brightness * 100)}
                min={35}
                max={170}
                step={1}
                unit="%"
                defaultValue={100}
                onChange={(v) => onChange({ brightness: v / 100 })}
              />
              <SliderControl
                label={t.background.scale}
                value={Math.round(background.textureScale * 100)}
                min={50}
                max={220}
                step={2}
                unit="%"
                defaultValue={100}
                onChange={(v) => onChange({ textureScale: v / 100 })}
              />
              <div className="flex items-center justify-between text-xs text-[#b4b4c0]">
                <span>{t.background.tintColor}</span>
                <input
                  type="color"
                  value={background.tint}
                  onChange={(e) =>
                    onChange({
                      tint: e.target.value,
                      tintStrength: background.tintStrength === 0 ? 0.55 : background.tintStrength,
                    })
                  }
                  className="w-6 h-5 rounded cursor-pointer bg-transparent border-0"
                />
              </div>
              <SliderControl
                label={t.background.tintStrength}
                value={Math.round(background.tintStrength * 100)}
                min={0}
                max={100}
                step={1}
                unit="%"
                defaultValue={0}
                onChange={(v) => onChange({ tintStrength: v / 100 })}
              />
            </>
          )}

          <SliderControl
            label={t.background.vignette}
            value={Math.round(background.vignette * 100)}
            min={0}
            max={100}
            step={1}
            unit="%"
            defaultValue={30}
            onChange={(v) => onChange({ vignette: v / 100 })}
          />
        </div>
      )}
    </div>
  );
};
