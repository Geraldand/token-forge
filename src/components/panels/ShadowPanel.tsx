import React from 'react';
import { OverlayType, ShadowConfig, ShadowPresetId } from '../../types';
import { Translations } from '../../i18n';
import { SectionHeader, SliderControl } from '../SliderControl';

interface ShadowPanelProps {
  t: Translations;
  shadow: ShadowConfig;
  onChange: (patch: Partial<ShadowConfig>) => void;
  onApplyPreset: (preset: ShadowPresetId) => void;
}

const SHADOW_PRESET_IDS: ShadowPresetId[] = ['deep', 'clean', 'dramatic', 'soft', 'none'];
const OVERLAY_IDS: OverlayType[] = [
  'none',
  'soft-fade',
  'medium-fade',
  'strong-fade',
  'white-glow',
  'vignette',
];

export const ShadowPanel: React.FC<ShadowPanelProps> = ({
  t,
  shadow,
  onChange,
  onApplyPreset,
}) => {
  return (
    <div className="space-y-4">
      <div>
        <SectionHeader title={t.shadow.presetsTitle} />
        <div className="grid grid-cols-2 gap-1.5">
          {SHADOW_PRESET_IDS.map((pid) => (
            <button
              key={pid}
              type="button"
              onClick={() => onApplyPreset(pid)}
              className={`py-1.5 px-2.5 rounded-lg border text-xs transition-colors cursor-pointer ${
                shadow.preset === pid
                  ? 'bg-[#262630] border-[#d99b38] text-white font-medium'
                  : 'bg-[#1b1b21] border-[#2a2a33] text-[#b4b4c0] hover:border-[#3e3e4c]'
              } ${pid === 'none' ? 'col-span-2' : ''}`}
            >
              {t.shadow.presets[pid]}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-[#1b1b21] p-3 rounded-lg border border-[#2a2a33] space-y-2.5">
        <SectionHeader title={t.shadow.innerTitle} />

        <SliderControl
          label={t.shadow.opacity}
          value={Math.round(shadow.innerShadowOpacity * 100)}
          min={0}
          max={100}
          step={1}
          unit="%"
          defaultValue={56}
          onChange={(v) => onChange({ innerShadowOpacity: v / 100 })}
        />
        <SliderControl
          label={t.shadow.blur}
          value={shadow.innerShadowBlur}
          min={0}
          max={70}
          step={1}
          unit="px"
          defaultValue={22}
          onChange={(v) => onChange({ innerShadowBlur: v })}
        />
        <div className="grid grid-cols-2 gap-2.5">
          <SliderControl
            label={t.shadow.offsetX}
            value={shadow.innerShadowOffsetX}
            min={-25}
            max={25}
            step={1}
            unit="px"
            defaultValue={3}
            onChange={(v) => onChange({ innerShadowOffsetX: v })}
          />
          <SliderControl
            label={t.shadow.offsetY}
            value={shadow.innerShadowOffsetY}
            min={-25}
            max={25}
            step={1}
            unit="px"
            defaultValue={5}
            onChange={(v) => onChange({ innerShadowOffsetY: v })}
          />
        </div>
        <SliderControl
          label={t.shadow.onSubject}
          value={Math.round(shadow.innerShadowOnSubject * 100)}
          min={0}
          max={100}
          step={1}
          unit="%"
          defaultValue={22}
          onChange={(v) => onChange({ innerShadowOnSubject: v / 100 })}
        />
        <div className="flex items-center justify-between text-xs text-[#b4b4c0] pt-0.5">
          <span>{t.shadow.color}</span>
          <input
            type="color"
            value={shadow.innerShadowColor}
            onChange={(e) => onChange({ innerShadowColor: e.target.value })}
            className="w-6 h-5 rounded cursor-pointer bg-transparent border-0"
          />
        </div>
      </div>

      <div className="bg-[#1b1b21] p-3 rounded-lg border border-[#2a2a33] space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold text-[#8e8e9c] uppercase">
            {t.shadow.subjectTitle}
          </span>
          <input
            type="checkbox"
            checked={shadow.subjectShadowEnabled}
            onChange={(e) => onChange({ subjectShadowEnabled: e.target.checked })}
            className="w-3.5 h-3.5 accent-[#d99b38] cursor-pointer"
          />
        </div>

        {shadow.subjectShadowEnabled && (
          <div className="space-y-2.5">
            <SliderControl
              label={t.shadow.opacity}
              value={Math.round(shadow.subjectShadowOpacity * 100)}
              min={0}
              max={100}
              step={1}
              unit="%"
              defaultValue={58}
              onChange={(v) => onChange({ subjectShadowOpacity: v / 100 })}
            />
            <SliderControl
              label={t.shadow.blur}
              value={shadow.subjectShadowBlur}
              min={0}
              max={50}
              step={1}
              unit="px"
              defaultValue={18}
              onChange={(v) => onChange({ subjectShadowBlur: v })}
            />
            <div className="grid grid-cols-2 gap-2.5">
              <SliderControl
                label={t.shadow.offsetX}
                value={shadow.subjectShadowOffsetX}
                min={-30}
                max={30}
                step={1}
                unit="px"
                defaultValue={5}
                onChange={(v) => onChange({ subjectShadowOffsetX: v })}
              />
              <SliderControl
                label={t.shadow.offsetY}
                value={shadow.subjectShadowOffsetY}
                min={-30}
                max={30}
                step={1}
                unit="px"
                defaultValue={9}
                onChange={(v) => onChange({ subjectShadowOffsetY: v })}
              />
            </div>
          </div>
        )}

        <div className="pt-2 border-t border-[#2a2a33]">
          <SliderControl
            label={t.shadow.rimShadow}
            value={Math.round(shadow.popOutRimShadow * 100)}
            min={0}
            max={100}
            step={1}
            unit="%"
            defaultValue={65}
            onChange={(v) => onChange({ popOutRimShadow: v / 100 })}
          />
        </div>
      </div>

      <div className="bg-[#1b1b21] p-3 rounded-lg border border-[#2a2a33] space-y-2.5">
        <SectionHeader title={t.shadow.overlayTitle} />
        <div className="grid grid-cols-3 gap-1">
          {OVERLAY_IDS.map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => onChange({ overlayType: opt })}
              className={`py-1.5 px-1.5 rounded text-[11px] border cursor-pointer ${
                shadow.overlayType === opt
                  ? 'bg-[#262630] border-[#d99b38] text-white'
                  : 'bg-[#141418] border-[#2a2a33] text-[#a0a0ae] hover:border-[#3e3e4c]'
              }`}
            >
              {t.shadow.overlays[opt]}
            </button>
          ))}
        </div>

        {shadow.overlayType !== 'none' && (
          <div className="space-y-2 pt-1">
            {shadow.overlayType !== 'white-glow' && (
              <div className="flex items-center justify-between text-xs text-[#b4b4c0]">
                <span>{t.shadow.overlayColor}</span>
                <input
                  type="color"
                  value={shadow.overlayColor}
                  onChange={(e) => onChange({ overlayColor: e.target.value })}
                  className="w-6 h-5 rounded cursor-pointer bg-transparent border-0"
                />
              </div>
            )}
            <SliderControl
              label={t.shadow.overlayStrength}
              value={Math.round(shadow.overlayOpacity * 100)}
              min={0}
              max={100}
              step={1}
              unit="%"
              defaultValue={40}
              onChange={(v) => onChange({ overlayOpacity: v / 100 })}
            />
          </div>
        )}
      </div>
    </div>
  );
};
