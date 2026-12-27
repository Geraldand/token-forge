import React, { useRef } from 'react';
import { Plus, Trash2, Upload, Award } from 'lucide-react';
import {
  BadgeConfig,
  BadgeIconId,
  BadgePlateId,
  FontFamilyId,
  Language,
  TextLayer,
} from '../../types';
import { Translations } from '../../i18n';
import { SectionHeader, SliderControl } from '../SliderControl';

interface TextPanelProps {
  t: Translations;
  lang: Language;
  layers: TextLayer[];
  selectedId: string | null;
  badge: BadgeConfig;
  hasCustomBadgeIcon: boolean;
  onSelect: (id: string | null) => void;
  onAdd: (presetText?: string) => void;
  onUpdate: (id: string, patch: Partial<TextLayer>) => void;
  onRemove: (id: string) => void;
  onChangeBadge: (patch: Partial<BadgeConfig>) => void;
  onUploadBadgeIcon: (file: File) => void;
}

const ZH_FONTS: { id: FontFamilyId; labelZh: string; labelEn: string }[] = [
  { id: 'Noto Sans TC', labelZh: '思源黑體', labelEn: 'Noto Sans TC' },
  { id: 'Noto Serif TC', labelZh: '思源宋體', labelEn: 'Noto Serif TC' },
  { id: 'LXGW WenKai TC', labelZh: '霞鶩文楷（手寫楷書）', labelEn: 'LXGW WenKai (Kai)' },
  { id: 'Cactus Classical Serif', labelZh: '仙人掌古典明體', labelEn: 'Cactus Classical Serif' },
  { id: 'Chocolate Classical Sans', labelZh: '朱古力古典黑', labelEn: 'Chocolate Classical Sans' },
  { id: 'Yuji Syuku', labelZh: '佑字書體（毛筆書法）', labelEn: 'Yuji Syuku (Brush)' },
  { id: 'Zen Maru Gothic', labelZh: '丸明圓體', labelEn: 'Zen Maru (Rounded)' },
];

const EN_FONTS: { id: FontFamilyId; labelZh: string; labelEn: string }[] = [
  { id: 'Inter', labelZh: 'Inter 無襯線', labelEn: 'Inter (Sans)' },
  { id: 'Cinzel', labelZh: 'Cinzel 古典銘文', labelEn: 'Cinzel (Serif)' },
  { id: 'Playfair Display', labelZh: 'Playfair 報紙襯線', labelEn: 'Playfair Display' },
  { id: 'IM Fell English', labelZh: 'IM Fell 古籍印刷', labelEn: 'IM Fell English' },
  { id: 'Space Grotesk', labelZh: 'Space Grotesk 現代幾何', labelEn: 'Space Grotesk' },
  { id: 'Oswald', labelZh: 'Oswald 窄體標題', labelEn: 'Oswald' },
];

const BADGE_ICONS: BadgeIconId[] = [
  'star',
  'crown',
  'skull',
  'shield',
  'sword',
  'spark',
  'diamond',
  'heart',
  'flame',
  'moon',
  'eye',
  'bolt',
  'bow',
  'potion',
  'cross',
  'wing',
  'dot',
  'custom',
];

const BADGE_PLATES: BadgePlateId[] = ['circle', 'diamond', 'shield', 'none'];

const BADGE_QUICK_POS: { label: string; x: number; y: number }[] = [
  { label: '↖', x: -0.34, y: -0.34 },
  { label: '↑', x: 0, y: -0.39 },
  { label: '↗', x: 0.34, y: -0.34 },
  { label: '←', x: -0.39, y: 0 },
  { label: '→', x: 0.39, y: 0 },
  { label: '↙', x: -0.34, y: 0.34 },
  { label: '↓', x: 0, y: 0.39 },
  { label: '↘', x: 0.34, y: 0.34 },
];

export const TextPanel: React.FC<TextPanelProps> = ({
  t,
  lang,
  layers,
  selectedId,
  badge,
  hasCustomBadgeIcon,
  onSelect,
  onAdd,
  onUpdate,
  onRemove,
  onChangeBadge,
  onUploadBadgeIcon,
}) => {
  const active = layers.find((l) => l.id === selectedId) ?? layers[0] ?? null;
  const badgeFileRef = useRef<HTMLInputElement>(null);

  return (
    <div className="space-y-4">
      {/* Text Layers */}
      <div>
        <SectionHeader title={t.text.title} />
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => onAdd('1')}
            className="flex items-center justify-center gap-1 py-2 px-2.5 rounded-lg bg-[#25252e] hover:bg-[#30303c] border border-[#363644] text-xs font-medium text-white cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-[#d99b38]" /> {t.text.addNumber}
          </button>
          <button
            type="button"
            onClick={() => onAdd(lang === 'zh' ? '標題' : 'TITLE')}
            className="flex items-center justify-center gap-1 py-2 px-2.5 rounded-lg bg-[#25252e] hover:bg-[#30303c] border border-[#363644] text-xs font-medium text-white cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-[#d9453c]" /> {t.text.addLabel}
          </button>
        </div>
      </div>

      {layers.length > 0 && (
        <div className="space-y-1">
          {layers.map((layer) => {
            const isSelected = active?.id === layer.id;
            return (
              <div
                key={layer.id}
                onClick={() => onSelect(layer.id)}
                className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg border cursor-pointer ${
                  isSelected
                    ? 'bg-[#262630] border-[#d99b38]'
                    : 'bg-[#1b1b21] border-[#2a2a33] hover:border-[#3e3e4c]'
                }`}
              >
                <span
                  style={{ fontFamily: `"${layer.fontFamily}", sans-serif` }}
                  className="text-xs font-medium truncate text-white"
                >
                  {layer.text.replace(/\n/g, ' ') || '—'}
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemove(layer.id);
                  }}
                  className="text-[#8e8e9c] hover:text-[#f87171] p-0.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {active ? (
        <div className="bg-[#1b1b21] p-3 rounded-lg border border-[#2a2a33] space-y-2.5">
          <div>
            <label className="text-[11px] text-[#9898a6] block mb-1">{t.text.content}</label>
            <textarea
              rows={2}
              value={active.text}
              onChange={(e) => onUpdate(active.id, { text: e.target.value })}
              style={{ fontFamily: `"${active.fontFamily}", "Noto Sans TC", sans-serif` }}
              className="w-full px-2.5 py-1.5 rounded bg-[#121216] border border-[#2d2d37] text-sm text-white focus:border-[#d99b38] outline-none resize-none"
            />
            {t.text.dragHint && <p className="text-[10px] text-[#7c7c8c] mt-1">{t.text.dragHint}</p>}
          </div>

          <div>
            <label className="text-[11px] text-[#9898a6] block mb-1">{t.text.font}</label>
            <select
              value={active.fontFamily}
              onChange={(e) =>
                onUpdate(active.id, { fontFamily: e.target.value as FontFamilyId })
              }
              className="w-full px-2 py-1.5 rounded bg-[#121216] border border-[#2d2d37] text-xs text-white focus:border-[#d99b38] outline-none"
            >
              <optgroup label={t.text.zhFontsGroup}>
                {ZH_FONTS.map((f) => (
                  <option key={f.id} value={f.id}>
                    {lang === 'zh' ? f.labelZh : f.labelEn}
                  </option>
                ))}
              </optgroup>
              <optgroup label={t.text.enFontsGroup}>
                {EN_FONTS.map((f) => (
                  <option key={f.id} value={f.id}>
                    {lang === 'zh' ? f.labelZh : f.labelEn}
                  </option>
                ))}
              </optgroup>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="flex items-center justify-between bg-[#131317] px-2 py-1.5 rounded border border-[#2a2a33] text-[11px] text-[#b4b4c0]">
              <span>{t.text.fill}</span>
              <input
                type="color"
                value={active.color}
                onChange={(e) => onUpdate(active.id, { color: e.target.value })}
                className="w-6 h-5 rounded cursor-pointer bg-transparent border-0"
              />
            </label>
            <label className="flex items-center justify-between bg-[#131317] px-2 py-1.5 rounded border border-[#2a2a33] text-[11px] text-[#b4b4c0]">
              <span>{t.text.stroke}</span>
              <input
                type="color"
                value={active.strokeColor}
                onChange={(e) => onUpdate(active.id, { strokeColor: e.target.value })}
                className="w-6 h-5 rounded cursor-pointer bg-transparent border-0"
              />
            </label>
          </div>

          <SliderControl
            label={t.text.size}
            value={active.fontSize}
            min={18}
            max={160}
            step={2}
            unit="px"
            defaultValue={72}
            onChange={(v) => onUpdate(active.id, { fontSize: v })}
          />

          <SliderControl
            label={t.text.strokeWidth}
            value={active.strokeWidth}
            min={0}
            max={16}
            step={1}
            unit="px"
            defaultValue={5}
            onChange={(v) => onUpdate(active.id, { strokeWidth: v })}
          />

          <SliderControl
            label={t.text.curve}
            value={active.curve ?? 0}
            min={-100}
            max={100}
            step={2}
            defaultValue={0}
            onChange={(v) => onUpdate(active.id, { curve: v })}
          />

          <div className="grid grid-cols-2 gap-2.5">
            <SliderControl
              label={t.text.posX}
              value={Math.round(active.x * 100)}
              min={-48}
              max={48}
              step={1}
              unit="%"
              defaultValue={0}
              onChange={(v) => onUpdate(active.id, { x: v / 100 })}
            />
            <SliderControl
              label={t.text.posY}
              value={Math.round(active.y * 100)}
              min={-48}
              max={48}
              step={1}
              unit="%"
              defaultValue={30}
              onChange={(v) => onUpdate(active.id, { y: v / 100 })}
            />
          </div>

          <SliderControl
            label={t.text.rotation}
            value={active.rotation}
            min={-180}
            max={180}
            step={1}
            unit="°"
            defaultValue={0}
            onChange={(v) => onUpdate(active.id, { rotation: v })}
          />

          <div className="flex items-center gap-4 pt-1 text-xs text-[#b4b4c0]">
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={active.bold}
                onChange={(e) => onUpdate(active.id, { bold: e.target.checked })}
                className="accent-[#d99b38]"
              />
              {t.text.bold}
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={active.shadow}
                onChange={(e) => onUpdate(active.id, { shadow: e.target.checked })}
                className="accent-[#d99b38]"
              />
              {t.text.shadow}
            </label>
          </div>
        </div>
      ) : (
        <div className="text-center py-5 px-3 rounded-lg bg-[#1b1b21] border border-dashed border-[#2d2d37] text-xs text-[#848492]">
          {t.text.empty}
        </div>
      )}

      {/* Clean, Minimal, Highly Customizable Corner Badge */}
      <div className="bg-[#1b1b21] p-3 rounded-lg border border-[#2a2a33] space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-white flex items-center gap-1.5">
            <Award className="w-3.5 h-3.5 text-[#d99b38]" />
            {t.text.badgeTitle}
          </span>
          <button
            type="button"
            aria-label={t.text.badgeEnable}
            onClick={() => onChangeBadge({ enabled: !badge.enabled })}
            className={`relative w-10 h-5 rounded-full transition-colors cursor-pointer ${
              badge.enabled ? 'bg-[#d99b38]' : 'bg-[#32323d]'
            }`}
          >
            <span
              className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white transition-transform ${
                badge.enabled ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {badge.enabled && (
          <div className="space-y-2.5 pt-2 border-t border-[#262630]">
            <input
              ref={badgeFileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) onUploadBadgeIcon(f);
                e.target.value = '';
              }}
            />

            <div>
              <span className="text-[11px] text-[#8e8e9c] block mb-1">{t.text.badgeIcon}</span>
              <div className="grid grid-cols-3 gap-1">
                {BADGE_ICONS.map((ic) => (
                  <button
                    key={ic}
                    type="button"
                    onClick={() => {
                      if (ic === 'custom' && !hasCustomBadgeIcon) {
                        badgeFileRef.current?.click();
                      } else {
                        onChangeBadge({ icon: ic });
                      }
                    }}
                    className={`py-1.5 px-1.5 rounded border text-[11px] cursor-pointer transition-colors ${
                      badge.icon === ic
                        ? 'bg-[#262630] border-[#d99b38] text-white font-medium'
                        : 'bg-[#141418] border-[#2a2a33] text-[#a6a6b4] hover:border-[#3e3e4c]'
                    }`}
                  >
                    {t.text.badgeIcons[ic]}
                  </button>
                ))}
              </div>
            </div>

            {badge.icon === 'custom' && (
              <button
                type="button"
                onClick={() => badgeFileRef.current?.click()}
                className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded bg-[#25252e] hover:bg-[#30303c] border border-[#363644] text-[11px] text-white cursor-pointer"
              >
                <Upload className="w-3 h-3 text-[#d99b38]" /> {t.text.badgeUploadCustom}
              </button>
            )}

            <div>
              <span className="text-[11px] text-[#8e8e9c] block mb-1">{t.text.badgePlate}</span>
              <div className="grid grid-cols-4 gap-1 bg-[#121216] p-1 rounded border border-[#262630]">
                {BADGE_PLATES.map((pl) => (
                  <button
                    key={pl}
                    type="button"
                    onClick={() =>
                      onChangeBadge({
                        plate: pl,
                        ...(pl === 'none' && (badge.iconStroke ?? 0) === 0
                          ? { iconStroke: 3.5 }
                          : {}),
                      })
                    }
                    className={`py-1 rounded text-[10px] font-medium cursor-pointer ${
                      badge.plate === pl
                        ? 'bg-[#2a2a35] text-white font-semibold'
                        : 'text-[#8e8e9c] hover:text-white'
                    }`}
                  >
                    {t.text.badgePlates[pl]}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <label className="flex items-center justify-between bg-[#131317] px-2 py-1 rounded border border-[#2a2a33] text-[10px] text-[#b4b4c0]">
                <span>{t.text.badgeIconColor}</span>
                <input
                  type="color"
                  value={badge.iconColor}
                  onChange={(e) => onChangeBadge({ iconColor: e.target.value })}
                  className="w-5 h-4 rounded cursor-pointer bg-transparent border-0"
                />
              </label>
              <label className="flex items-center justify-between bg-[#131317] px-2 py-1 rounded border border-[#2a2a33] text-[10px] text-[#b4b4c0]">
                <span>{t.text.badgeIconStrokeColor}</span>
                <input
                  type="color"
                  value={badge.iconStrokeColor ?? '#111116'}
                  onChange={(e) => onChangeBadge({ iconStrokeColor: e.target.value })}
                  className="w-5 h-4 rounded cursor-pointer bg-transparent border-0"
                />
              </label>
              <label
                className={`flex items-center justify-between bg-[#131317] px-2 py-1 rounded border border-[#2a2a33] text-[10px] text-[#b4b4c0] ${
                  badge.plate === 'none' ? 'opacity-45' : ''
                }`}
              >
                <span>{t.text.badgePlateColor}</span>
                <input
                  type="color"
                  value={badge.plateColor}
                  onChange={(e) => onChangeBadge({ plateColor: e.target.value })}
                  className="w-5 h-4 rounded cursor-pointer bg-transparent border-0"
                />
              </label>
              <label
                className={`flex items-center justify-between bg-[#131317] px-2 py-1 rounded border border-[#2a2a33] text-[10px] text-[#b4b4c0] ${
                  badge.plate === 'none' ? 'opacity-45' : ''
                }`}
              >
                <span>{t.text.badgeBorderColor}</span>
                <input
                  type="color"
                  value={badge.borderColor}
                  onChange={(e) => onChangeBadge({ borderColor: e.target.value })}
                  className="w-5 h-4 rounded cursor-pointer bg-transparent border-0"
                />
              </label>
            </div>

            <div>
              <span className="text-[11px] text-[#8e8e9c] block mb-1">{t.text.badgePosition}</span>
              <div className="grid grid-cols-4 gap-1">
                {BADGE_QUICK_POS.map((pos) => (
                  <button
                    key={pos.label}
                    type="button"
                    onClick={() => onChangeBadge({ x: pos.x, y: pos.y })}
                    className="py-1 rounded bg-[#141418] hover:bg-[#25252f] border border-[#2a2a33] text-xs text-[#c8c8d4] cursor-pointer"
                  >
                    {pos.label}
                  </button>
                ))}
              </div>
            </div>

            <SliderControl
              label={t.text.badgeSize}
              value={Math.round(badge.size * 100)}
              min={8}
              max={34}
              step={1}
              unit="%"
              defaultValue={16}
              onChange={(v) => onChangeBadge({ size: v / 100 })}
            />
            <SliderControl
              label={t.text.badgeStroke}
              value={Number((badge.iconStroke ?? 0).toFixed(1))}
              min={0}
              max={10}
              step={0.5}
              unit="px"
              defaultValue={2.5}
              onChange={(v) => onChangeBadge({ iconStroke: v })}
            />
            <SliderControl
              label={t.text.rotation}
              value={badge.rotation}
              min={-180}
              max={180}
              step={1}
              unit="°"
              defaultValue={0}
              onChange={(v) => onChangeBadge({ rotation: v })}
            />
            <SliderControl
              label={t.text.badgeOpacity}
              value={Math.round(badge.opacity * 100)}
              min={10}
              max={100}
              step={2}
              unit="%"
              defaultValue={100}
              onChange={(v) => onChangeBadge({ opacity: v / 100 })}
            />

            <label className="flex items-center gap-1.5 text-xs text-[#b4b4c0] cursor-pointer">
              <input
                type="checkbox"
                checked={badge.shadow}
                onChange={(e) => onChangeBadge({ shadow: e.target.checked })}
                className="accent-[#d99b38]"
              />
              {t.text.shadow}
            </label>
          </div>
        )}
      </div>
    </div>
  );
};
