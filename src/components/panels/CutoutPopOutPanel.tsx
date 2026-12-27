import React from 'react';
import {
  Sparkles,
  Wand2,
  Eraser,
  Paintbrush,
  RotateCcw,
  Layers,
  MousePointer2,
  Zap,
  Loader2,
  Trash2,
} from 'lucide-react';
import {
  CanvasToolMode,
  EdgeStrokeDirection,
  PopOutConfig,
  PopOutMode,
  SubjectEdgeConfig,
} from '../../types';
import { Translations } from '../../i18n';
import { SectionHeader, SliderControl } from '../SliderControl';

interface CutoutPopOutPanelProps {
  t: Translations;
  hasImage: boolean;
  imageHasAlpha: boolean;
  subjectEdge: SubjectEdgeConfig;
  popOut: PopOutConfig;
  toolMode: CanvasToolMode;
  brushSize: number;
  brushHardness: number;
  wandTolerance: number;
  wandContiguous: boolean;
  showMaskOverlay: boolean;
  aiProgress: { label: string; percent: number } | null;
  aiError: string | null;
  onChangeSubjectEdge: (patch: Partial<SubjectEdgeConfig>) => void;
  onChangePopOut: (patch: Partial<PopOutConfig>) => void;
  onEnablePopOutWithHeadroom: (enabled: boolean) => void;
  onSetToolMode: (mode: CanvasToolMode) => void;
  onSetBrushSize: (v: number) => void;
  onSetBrushHardness: (v: number) => void;
  onSetWandTolerance: (v: number) => void;
  onSetWandContiguous: (v: boolean) => void;
  onSetShowMaskOverlay: (v: boolean) => void;
  onRunAiCutout: () => void;
  onRunFastAutoCutout: () => void;
  onResetCutoutMask: () => void;
  onClearPopOutBrush: () => void;
}

const DIRECTIONS: EdgeStrokeDirection[] = ['inner', 'outer'];

export const CutoutPopOutPanel: React.FC<CutoutPopOutPanelProps> = ({
  t,
  hasImage,
  imageHasAlpha,
  subjectEdge,
  popOut,
  toolMode,
  brushSize,
  brushHardness,
  wandTolerance,
  wandContiguous,
  showMaskOverlay,
  aiProgress,
  aiError,
  onChangeSubjectEdge,
  onChangePopOut,
  onEnablePopOutWithHeadroom,
  onSetToolMode,
  onSetBrushSize,
  onSetBrushHardness,
  onSetWandTolerance,
  onSetWandContiguous,
  onSetShowMaskOverlay,
  onRunAiCutout,
  onRunFastAutoCutout,
  onResetCutoutMask,
  onClearPopOutBrush,
}) => {
  const anglePresets = [
    { label: t.cutout.popOutPresets.topLeft, centerAngle: -165, arcSpan: 155 },
    { label: t.cutout.popOutPresets.top, centerAngle: -90, arcSpan: 145 },
    { label: t.cutout.popOutPresets.topRight, centerAngle: -25, arcSpan: 150 },
    { label: t.cutout.popOutPresets.topHalf, centerAngle: -90, arcSpan: 205 },
  ];

  return (
    <div className="space-y-4">
      {/* 1. Background Removal & Refine Tools */}
      <div className="bg-[#1b1b21] p-3 rounded-lg border border-[#2a2a33] space-y-3">
        <SectionHeader
          title={t.cutout.cutoutTitle}
          action={
            hasImage && (
              <button
                type="button"
                onClick={onResetCutoutMask}
                className="text-[11px] text-[#8e8e9c] hover:text-[#e5a93c] flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-2.5 h-2.5" /> {t.cutout.restoreOriginal}
              </button>
            )
          }
        />

        {imageHasAlpha && (
          <div className="text-[11px] text-[#8ee0aa] bg-[#14241a] border border-[#22422d] px-2.5 py-1 rounded">
            {t.cutout.alphaReady}
          </div>
        )}

        <div className="grid grid-cols-1 gap-1.5">
          <button
            type="button"
            disabled={!hasImage || !!aiProgress}
            onClick={onRunAiCutout}
            className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-[#d9453c] hover:bg-[#e5534a] disabled:opacity-45 text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            {aiProgress ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5" />
            )}
            {aiProgress ? aiProgress.label : t.cutout.aiCutout}
          </button>

          {aiProgress && (
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[10px] text-[#f0c068]">
                <span className="truncate">{aiProgress.label}</span>
                <span className="font-mono font-semibold shrink-0 ml-2">{aiProgress.percent}%</span>
              </div>
              <div className="w-full h-1.5 bg-[#121216] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#d99b38] transition-all duration-150"
                  style={{ width: `${aiProgress.percent}%` }}
                />
              </div>
            </div>
          )}

          {aiError && (
            <div className="text-[11px] text-[#fca5a5] bg-[#2e1719] border border-[#5c2529] rounded px-2.5 py-1.5">
              {aiError}
            </div>
          )}

          <button
            type="button"
            disabled={!hasImage || !!aiProgress}
            onClick={onRunFastAutoCutout}
            className="flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg bg-[#25252e] hover:bg-[#2f2f3b] disabled:opacity-45 border border-[#353542] text-xs text-[#e0e0e8] cursor-pointer"
          >
            <Zap className="w-3.5 h-3.5 text-[#d99b38]" />
            {t.cutout.fastCutout}
          </button>
        </div>

        <div className="pt-2 border-t border-[#2a2a33] space-y-2.5">
          <span className="text-[11px] font-medium text-[#8e8e9c] block">{t.cutout.toolsTitle}</span>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => onSetToolMode('move')}
              className={`flex items-center justify-center gap-1.5 py-1.5 rounded text-xs border cursor-pointer ${
                toolMode === 'move'
                  ? 'bg-[#2a2a35] border-[#d99b38] text-white font-medium'
                  : 'bg-[#141418] border-[#2a2a33] text-[#a6a6b4] hover:border-[#3e3e4c]'
              }`}
            >
              <MousePointer2 className="w-3.5 h-3.5" /> {t.cutout.move}
            </button>
            <button
              type="button"
              onClick={() => onSetToolMode('wand')}
              className={`flex items-center justify-center gap-1.5 py-1.5 rounded text-xs border cursor-pointer ${
                toolMode === 'wand'
                  ? 'bg-[#2c2138] border-[#c084fc] text-[#e9d5ff] font-medium'
                  : 'bg-[#141418] border-[#2a2a33] text-[#a6a6b4] hover:border-[#3e3e4c]'
              }`}
            >
              <Wand2 className="w-3.5 h-3.5" /> {t.cutout.wand}
            </button>
            <button
              type="button"
              onClick={() => onSetToolMode('cutout-erase')}
              className={`flex items-center justify-center gap-1.5 py-1.5 rounded text-xs border cursor-pointer ${
                toolMode === 'cutout-erase'
                  ? 'bg-[#361e22] border-[#f87171] text-[#fecaca] font-medium'
                  : 'bg-[#141418] border-[#2a2a33] text-[#a6a6b4] hover:border-[#3e3e4c]'
              }`}
            >
              <Eraser className="w-3.5 h-3.5" /> {t.cutout.eraseBrush}
            </button>
            <button
              type="button"
              onClick={() => onSetToolMode('cutout-restore')}
              className={`flex items-center justify-center gap-1.5 py-1.5 rounded text-xs border cursor-pointer ${
                toolMode === 'cutout-restore'
                  ? 'bg-[#193022] border-[#4ade80] text-[#bbf7d0] font-medium'
                  : 'bg-[#141418] border-[#2a2a33] text-[#a6a6b4] hover:border-[#3e3e4c]'
              }`}
            >
              <Paintbrush className="w-3.5 h-3.5" /> {t.cutout.restoreBrush}
            </button>
          </div>

          <label className="flex items-center justify-between text-xs text-[#b4b4c0] cursor-pointer pt-0.5">
            <span>{t.cutout.showMaskOverlay}</span>
            <input
              type="checkbox"
              checked={showMaskOverlay}
              onChange={(e) => onSetShowMaskOverlay(e.target.checked)}
              className="w-3.5 h-3.5 accent-[#ef4444] cursor-pointer"
            />
          </label>

          {toolMode === 'wand' && (
            <div className="space-y-2 bg-[#141418] p-2.5 rounded border border-[#2a2a33]">
              <SliderControl
                label={t.cutout.tolerance}
                value={wandTolerance}
                min={5}
                max={95}
                step={1}
                defaultValue={34}
                onChange={onSetWandTolerance}
              />
              <label className="flex items-center justify-between text-xs text-[#b4b4c0] cursor-pointer">
                <span>{t.cutout.contiguous}</span>
                <input
                  type="checkbox"
                  checked={wandContiguous}
                  onChange={(e) => onSetWandContiguous(e.target.checked)}
                  className="accent-[#c084fc] w-3.5 h-3.5 cursor-pointer"
                />
              </label>
            </div>
          )}

          {(toolMode === 'cutout-erase' ||
            toolMode === 'cutout-restore' ||
            toolMode === 'popout-add' ||
            toolMode === 'popout-remove') && (
            <div className="space-y-2.5 bg-[#141418] p-2.5 rounded border border-[#2a2a33]">
              <SliderControl
                label={t.cutout.brushSize}
                value={brushSize}
                min={3}
                max={90}
                step={1}
                unit="px"
                defaultValue={22}
                onChange={onSetBrushSize}
              />
              <SliderControl
                label={t.cutout.brushHardness}
                value={Math.round(brushHardness * 100)}
                min={10}
                max={100}
                step={5}
                unit="%"
                defaultValue={65}
                onChange={(v) => onSetBrushHardness(v / 100)}
              />
            </div>
          )}
        </div>
      </div>

      {/* 2. Full-Image Edge Cleanup & Inward Stroke (conceals cutout fringes across ENTIRE subject!) */}
      <div className="bg-[#1b1b21] p-3 rounded-lg border border-[#2a2a33] space-y-2.5">
        <SectionHeader title={t.cutout.edgeSectionTitle} />

        <SliderControl
          label={t.cutout.edgeTighten}
          value={subjectEdge.edgeTighten ?? 0}
          min={0}
          max={100}
          step={1}
          unit="%"
          defaultValue={0}
          onChange={(v) => onChangeSubjectEdge({ edgeTighten: v })}
        />

        <SliderControl
          label={t.cutout.decontaminate}
          value={subjectEdge.decontaminate ?? 0}
          min={0}
          max={100}
          step={1}
          unit="%"
          defaultValue={0}
          onChange={(v) => onChangeSubjectEdge({ decontaminate: v })}
        />

        <SliderControl
          label={t.cutout.chokePx}
          value={Number(subjectEdge.chokePx.toFixed(1))}
          min={0}
          max={5}
          step={0.1}
          unit="px"
          defaultValue={0}
          onChange={(v) => onChangeSubjectEdge({ chokePx: Math.round(v * 10) / 10 })}
        />

        <label className="flex items-center justify-between text-xs text-[#d4d4dc] cursor-pointer pt-1">
          <span className="font-medium">{t.cutout.strokeEnable}</span>
          <input
            type="checkbox"
            checked={subjectEdge.strokeEnabled}
            onChange={(e) => onChangeSubjectEdge({ strokeEnabled: e.target.checked })}
            className="w-3.5 h-3.5 accent-[#d99b38] cursor-pointer"
          />
        </label>

        {subjectEdge.strokeEnabled && (
          <div className="space-y-2.5 pt-1">
            <div className="grid grid-cols-2 gap-1 bg-[#121216] p-1 rounded border border-[#262630]">
              {DIRECTIONS.map((dir) => (
                <button
                  key={dir}
                  type="button"
                  onClick={() => onChangeSubjectEdge({ strokeDirection: dir })}
                  className={`py-1 px-1.5 rounded text-[10px] font-medium cursor-pointer ${
                    subjectEdge.strokeDirection === dir
                      ? 'bg-[#2a2a35] text-white font-semibold'
                      : 'text-[#8e8e9c] hover:text-white'
                  }`}
                >
                  {t.cutout.strokeDirections[dir]}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between text-xs text-[#b4b4c0]">
              <span>{t.cutout.strokeColor}</span>
              <input
                type="color"
                value={subjectEdge.strokeColor}
                onChange={(e) => onChangeSubjectEdge({ strokeColor: e.target.value })}
                className="w-6 h-5 rounded cursor-pointer bg-transparent border-0"
              />
            </div>

            <SliderControl
              label={t.cutout.strokeWidth}
              value={Number(subjectEdge.strokeWidth.toFixed(1))}
              min={0.1}
              max={12}
              step={0.1}
              unit="px"
              defaultValue={1.5}
              onChange={(v) => onChangeSubjectEdge({ strokeWidth: Math.round(v * 10) / 10 })}
            />

            <SliderControl
              label={t.cutout.strokeSoftness}
              value={Math.round(subjectEdge.strokeSoftness * 100)}
              min={0}
              max={100}
              step={1}
              unit="%"
              defaultValue={15}
              onChange={(v) => onChangeSubjectEdge({ strokeSoftness: v / 100 })}
            />

            <SliderControl
              label={t.cutout.strokeOpacity}
              value={Math.round(subjectEdge.strokeOpacity * 100)}
              min={1}
              max={100}
              step={1}
              unit="%"
              defaultValue={100}
              onChange={(v) => onChangeSubjectEdge({ strokeOpacity: v / 100 })}
            />
          </div>
        )}
      </div>

      {/* 3. 3D Pop-Out Section */}
      <div className="bg-[#1b1b21] p-3 rounded-lg border border-[#2a2a33] space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-white flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-[#d99b38]" />
            {t.cutout.popOutTitle}
          </span>
          <button
            type="button"
            onClick={() => onEnablePopOutWithHeadroom(!popOut.enabled)}
            className={`relative w-10 h-5 rounded-full transition-colors cursor-pointer ${
              popOut.enabled ? 'bg-[#d99b38]' : 'bg-[#32323d]'
            }`}
          >
            <span
              className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white transition-transform ${
                popOut.enabled ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {popOut.enabled && (
          <div className="space-y-3 pt-2 border-t border-[#2a2a33]">
            <div className="grid grid-cols-4 gap-1 bg-[#121216] p-1 rounded border border-[#262630]">
              {(['arc', 'brush', 'both', 'full'] as PopOutMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    onChangePopOut({ mode: m });
                    if (m === 'brush') onSetToolMode('popout-add');
                  }}
                  className={`py-1 rounded text-[10px] font-medium cursor-pointer ${
                    popOut.mode === m
                      ? 'bg-[#2a2a35] text-white font-semibold'
                      : 'text-[#8e8e9c] hover:text-white'
                  }`}
                >
                  {t.cutout.popOutModes[m]}
                </button>
              ))}
            </div>

            {(popOut.mode === 'arc' || popOut.mode === 'both') && (
              <div className="space-y-2.5">
                <div className="grid grid-cols-2 gap-1">
                  {anglePresets.map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() =>
                        onChangePopOut({ centerAngle: p.centerAngle, arcSpan: p.arcSpan })
                      }
                      className="text-[11px] py-1 px-2 rounded bg-[#141418] hover:bg-[#25252f] border border-[#2a2a33] text-[#c8c8d2] cursor-pointer"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>

                <SliderControl
                  label={t.cutout.centerAngle}
                  value={popOut.centerAngle}
                  min={-180}
                  max={180}
                  step={1}
                  unit="°"
                  defaultValue={-165}
                  onChange={(v) => onChangePopOut({ centerAngle: v })}
                />
                <SliderControl
                  label={t.cutout.arcSpan}
                  value={popOut.arcSpan}
                  min={30}
                  max={360}
                  step={2}
                  unit="°"
                  defaultValue={155}
                  onChange={(v) => onChangePopOut({ arcSpan: v })}
                />
                <SliderControl
                  label={t.cutout.feather}
                  value={popOut.feather}
                  min={2}
                  max={45}
                  step={1}
                  unit="°"
                  defaultValue={14}
                  onChange={(v) => onChangePopOut({ feather: v })}
                />
              </div>
            )}

            {(popOut.mode === 'brush' || popOut.mode === 'both') && (
              <div className="space-y-2 pt-2 border-t border-[#2a2a33]">
                <div className="grid grid-cols-3 gap-1">
                  <button
                    type="button"
                    onClick={() => onSetToolMode('move')}
                    className={`flex items-center justify-center gap-1 py-1.5 rounded text-[11px] border cursor-pointer ${
                      toolMode === 'move'
                        ? 'bg-[#2a2a35] border-[#d99b38] text-white'
                        : 'bg-[#141418] border-[#2a2a33] text-[#a0a0ae]'
                    }`}
                  >
                    <MousePointer2 className="w-3 h-3" /> {t.cutout.move}
                  </button>
                  <button
                    type="button"
                    onClick={() => onSetToolMode('popout-add')}
                    className={`flex items-center justify-center gap-1 py-1.5 rounded text-[11px] border cursor-pointer ${
                      toolMode === 'popout-add'
                        ? 'bg-[#1e2e3d] border-[#38bdf8] text-[#bae6fd]'
                        : 'bg-[#141418] border-[#2a2a33] text-[#a0a0ae]'
                    }`}
                  >
                    <Paintbrush className="w-3 h-3" /> {t.cutout.popAdd}
                  </button>
                  <button
                    type="button"
                    onClick={() => onSetToolMode('popout-remove')}
                    className={`flex items-center justify-center gap-1 py-1.5 rounded text-[11px] border cursor-pointer ${
                      toolMode === 'popout-remove'
                        ? 'bg-[#361e22] border-[#f87171] text-[#fecaca]'
                        : 'bg-[#141418] border-[#2a2a33] text-[#a0a0ae]'
                    }`}
                  >
                    <Eraser className="w-3 h-3" /> {t.cutout.popRemove}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={onClearPopOutBrush}
                  className="w-full py-1 text-[11px] text-[#a0a0ae] hover:text-[#f87171] flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" /> {t.cutout.clearPopBrush}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
