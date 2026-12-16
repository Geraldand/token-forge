import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { FontFamilyId, Language, TextLayer } from '../../types';
import { Translations } from '../../i18n';
import { SectionHeader, SliderControl } from '../SliderControl';

interface TextPanelProps {
  t: Translations;
  lang: Language;
  layers: TextLayer[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onAdd: (presetText?: string) => void;
  onUpdate: (id: string, patch: Partial<TextLayer>) => void;
  onRemove: (id: string) => void;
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

export const TextPanel: React.FC<TextPanelProps> = ({
  t,
  lang,
  layers,
  selectedId,
  onSelect,
  onAdd,
  onUpdate,
  onRemove,
}) => {
  const active = layers.find((l) => l.id === selectedId) ?? layers[0] ?? null;

  return (
    <div className="space-y-4">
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
                  {layer.text || '—'}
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
            <input
              type="text"
              value={active.text}
              onChange={(e) => onUpdate(active.id, { text: e.target.value })}
              style={{ fontFamily: `"${active.fontFamily}", "Noto Sans TC", sans-serif` }}
              className="w-full px-2.5 py-1.5 rounded bg-[#121216] border border-[#2d2d37] text-sm text-white focus:border-[#d99b38] outline-none"
            />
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
        <div className="text-center py-6 px-3 rounded-lg bg-[#1b1b21] border border-dashed border-[#2d2d37] text-xs text-[#848492]">
          {t.text.empty}
        </div>
      )}
    </div>
  );
};
