import React from 'react';
import { Dices, Maximize2, Minus, Plus } from 'lucide-react';
import {
  AspectPresetId,
  BrushEdgeConfig,
  BrushEdgeSides,
  BrushEdgeStyle,
  CanvasFrameConfig,
  CanvasFrameStyle,
  CanvasSizeConfig,
} from '../../types';
import { Translations } from '../../i18n';
import { SectionHeader, SliderControl } from '../SliderControl';

interface CanvasPanelProps {
  t: Translations;
  canvas: CanvasSizeConfig;
  subjectDims: { w: number; h: number } | null;
  canvasFrame: CanvasFrameConfig;
  brushEdge: BrushEdgeConfig;
  onChangeCanvas: (next: CanvasSizeConfig) => void;
  onMatchOriginalSize: () => void;
  onChangeCanvasFrame: (patch: Partial<CanvasFrameConfig>) => void;
  onChangeBrushEdge: (patch: Partial<BrushEdgeConfig>) => void;
  onSelectAspect: (aspect: AspectPresetId) => void;
}

const ASPECT_PRESETS: AspectPresetId[] = ['1:1', '16:9', '3:4', '4:3', '21:9', 'custom'];
const SQUARE_SIZES = [256, 512, 1024, 2048];
const FRAME_STYLES: CanvasFrameStyle[] = [
  'none',
  'thin-line',
  'polaroid-dossier',
  'walnut-wood',
  'brushed-aluminum',
  'museum-mat',
  'folio-plate',
  'brass-case',
];
const EDGE_SIDES: BrushEdgeSides[] = [
  'none',
  'all',
  'top',
  'bottom',
  'left',
  'right',
  'top-bottom',
  'left-right',
];
const EDGE_STYLES: BrushEdgeStyle[] = ['painterly', 'watercolor', 'torn-paper', 'ink'];

const DimensionStepper: React.FC<{
  label: string;
  value: number;
  onChange: (v: number) => void;
}> = ({ label, value, onChange }) => {
  const step = (delta: number) => onChange(Math.max(64, Math.min(4096, value + delta)));
  return (
    <div className="space-y-1">
      <span className="text-[11px] text-[#9595a3] block">{label} (px)</span>
      <div className="flex items-center bg-[#121216] border border-[#2d2d37] focus-within:border-[#d99b38] rounded-md overflow-hidden">
        <button
          type="button"
          onClick={() => step(-64)}
          className="px-2 py-1.5 text-[#8e8e9c] hover:text-white hover:bg-[#1f1f27] transition-colors cursor-pointer"
        >
          <Minus className="w-3 h-3" />
        </button>
        <input
          type="number"
          min={64}
          max={4096}
          value={value}
          onChange={(e) => {
            const parsed = parseInt(e.target.value, 10);
            if (!Number.isNaN(parsed)) onChange(Math.max(64, Math.min(4096, parsed)));
          }}
          className="w-full min-w-0 bg-transparent text-center text-xs font-mono text-white outline-none py-1.5"
        />
        <button
          type="button"
          onClick={() => step(64)}
          className="px-2 py-1.5 text-[#8e8e9c] hover:text-white hover:bg-[#1f1f27] transition-colors cursor-pointer"
        >
          <Plus className="w-3 h-3" />
        </button>
      </div>
    </div>
  );
};

export const CanvasPanel: React.FC<CanvasPanelProps> = ({
  t,
  canvas,
  subjectDims,
  canvasFrame,
  brushEdge,
  onChangeCanvas,
  onMatchOriginalSize,
  onChangeCanvasFrame,
  onChangeBrushEdge,
  onSelectAspect,
}) => {
  return (
    <div className="space-y-4">
      {/* Aspect Ratio */}
      <div>
        <SectionHeader title={t.canvas.aspectTitle} />
        <div className="grid grid-cols-2 gap-1.5">
          {ASPECT_PRESETS.map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => onSelectAspect(id)}
              className={`px-2.5 py-2 rounded-lg border text-left text-xs transition-colors cursor-pointer ${
                canvas.aspect === id
                  ? 'bg-[#26262f] border-[#d99b38] text-white font-medium'
                  : 'bg-[#1b1b21] border-[#2a2a33] text-[#b4b4c0] hover:border-[#3e3e4b]'
              }`}
            >
              {t.canvas.aspects[id]}
            </button>
          ))}
        </div>
      </div>

      {/* Output Dimensions */}
      <div className="bg-[#1b1b21] p-3 rounded-lg border border-[#2a2a33] space-y-2.5">
        <SectionHeader
          title={t.canvas.sizeTitle}
          action={
            subjectDims && (
              <button
                type="button"
                title={`${subjectDims.w}×${subjectDims.h}`}
                onClick={onMatchOriginalSize}
                className="flex items-center gap-1 px-2 py-0.5 rounded bg-[#24242e] hover:bg-[#30303e] border border-[#343444] text-[10px] text-[#f0c068] cursor-pointer transition-colors"
              >
                <Maximize2 className="w-2.5 h-2.5" />
                {t.canvas.matchImage}
              </button>
            )
          }
        />

        {canvas.aspect === '1:1' && (
          <div className="grid grid-cols-4 gap-1">
            {SQUARE_SIZES.map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => onChangeCanvas({ aspect: '1:1', width: sz, height: sz })}
                className={`py-1.5 rounded text-[11px] font-mono border cursor-pointer ${
                  canvas.width === sz && canvas.height === sz
                    ? 'bg-[#282832] border-[#d99b38] text-[#f0c068] font-semibold'
                    : 'bg-[#141418] border-[#2a2a33] text-[#a0a0ae] hover:border-[#3e3e4b]'
                }`}
              >
                {sz}
              </button>
            ))}
          </div>
        )}

        <div className="grid grid-cols-2 gap-2">
          <DimensionStepper
            label={t.canvas.width}
            value={canvas.width}
            onChange={(v) =>
              onChangeCanvas({
                aspect: canvas.aspect === '1:1' ? '1:1' : 'custom',
                width: v,
                height: canvas.aspect === '1:1' ? v : canvas.height,
              })
            }
          />
          <DimensionStepper
            label={t.canvas.height}
            value={canvas.height}
            onChange={(v) =>
              onChangeCanvas({
                aspect: canvas.aspect === '1:1' ? '1:1' : 'custom',
                width: canvas.aspect === '1:1' ? v : canvas.width,
                height: v,
              })
            }
          />
        </div>
      </div>

      {/* 8 Editorial, Gallery & Tabletop Canvas Frame Styles */}
      <div className="bg-[#1b1b21] p-3 rounded-lg border border-[#2a2a33] space-y-3">
        <SectionHeader title={t.canvas.canvasFrameTitle} />

        <div className="grid grid-cols-2 gap-1.5">
          {FRAME_STYLES.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => {
                // Pick tasteful defaults per style
                const defaults: Partial<CanvasFrameConfig> =
                  st === 'polaroid-dossier'
                    ? { color: '#ebe5d8', accentColor: '#c9a45c', thickness: 0.055 }
                    : st === 'walnut-wood'
                    ? { color: '#6b4226', accentColor: '#d9b56a', thickness: 0.052 }
                    : st === 'brushed-aluminum'
                    ? { color: '#454a54', accentColor: '#ece8df', thickness: 0.044 }
                    : st === 'museum-mat'
                    ? { color: '#232025', accentColor: '#efe9dd', thickness: 0.068 }
                    : st === 'folio-plate'
                    ? { color: '#1b1a20', accentColor: '#d2a657', thickness: 0.058 }
                    : st === 'brass-case'
                    ? { color: '#201e26', accentColor: '#cfa24e', thickness: 0.052 }
                    : { color: '#ebe8e0', accentColor: '#d4a652', thickness: 0.035 };
                onChangeCanvasFrame({ style: st, ...defaults });
              }}
              className={`py-1.5 px-2 rounded text-xs border transition-colors cursor-pointer ${
                canvasFrame.style === st
                  ? 'bg-[#262630] border-[#d99b38] text-white font-medium'
                  : 'bg-[#141418] border-[#2a2a33] text-[#a6a6b4] hover:border-[#3e3e4c]'
              }`}
            >
              {t.canvas.frameStyles[st]}
            </button>
          ))}
        </div>

        {canvasFrame.style !== 'none' && (
          <div className="space-y-2.5 pt-1">
            <div className="grid grid-cols-2 gap-2">
              <label className="flex items-center justify-between bg-[#131317] px-2 py-1.5 rounded border border-[#2a2a33] text-[11px] text-[#b4b4c0]">
                <span>{t.canvas.frameColor}</span>
                <input
                  type="color"
                  value={canvasFrame.color}
                  onChange={(e) => onChangeCanvasFrame({ color: e.target.value })}
                  className="w-6 h-5 rounded cursor-pointer bg-transparent border-0"
                />
              </label>
              <label className="flex items-center justify-between bg-[#131317] px-2 py-1.5 rounded border border-[#2a2a33] text-[11px] text-[#b4b4c0]">
                <span>{t.canvas.frameAccent}</span>
                <input
                  type="color"
                  value={canvasFrame.accentColor}
                  onChange={(e) => onChangeCanvasFrame({ accentColor: e.target.value })}
                  className="w-6 h-5 rounded cursor-pointer bg-transparent border-0"
                />
              </label>
            </div>

            <SliderControl
              label={t.canvas.frameThickness}
              value={Math.round(canvasFrame.thickness * 1000) / 10}
              min={1.5}
              max={12}
              step={0.5}
              unit="%"
              defaultValue={4.5}
              onChange={(v) => onChangeCanvasFrame({ thickness: v / 100 })}
            />

            <SliderControl
              label={t.canvas.frameOpacity}
              value={Math.round(canvasFrame.opacity * 100)}
              min={10}
              max={100}
              step={2}
              unit="%"
              defaultValue={100}
              onChange={(v) => onChangeCanvasFrame({ opacity: v / 100 })}
            />
          </div>
        )}
      </div>

      {/* Painterly / Torn Brush Edge */}
      <div className="bg-[#1b1b21] p-3 rounded-lg border border-[#2a2a33] space-y-3">
        <SectionHeader
          title={t.canvas.brushEdgeTitle}
          action={
            brushEdge.sides !== 'none' && (
              <button
                type="button"
                onClick={() => onChangeBrushEdge({ seed: Math.floor(Math.random() * 9999) })}
                className="text-[11px] text-[#a8a8b3] hover:text-[#e5a93c] flex items-center gap-1 cursor-pointer"
              >
                <Dices className="w-3 h-3" /> {t.canvas.rerollSeed}
              </button>
            )
          }
        />

        <div className="grid grid-cols-4 gap-1">
          {EDGE_SIDES.map((side) => (
            <button
              key={side}
              type="button"
              onClick={() => onChangeBrushEdge({ sides: side })}
              className={`py-1.5 px-1 rounded text-[11px] border transition-colors cursor-pointer ${
                brushEdge.sides === side
                  ? 'bg-[#282832] border-[#d99b38] text-[#f0c068] font-medium'
                  : 'bg-[#141418] border-[#2a2a33] text-[#a0a0ae] hover:border-[#3e3e4b]'
              }`}
            >
              {t.canvas.edgeSides[side]}
            </button>
          ))}
        </div>

        {brushEdge.sides !== 'none' && (
          <div className="space-y-2.5 pt-1">
            <div className="grid grid-cols-2 gap-1">
              {EDGE_STYLES.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => onChangeBrushEdge({ style: st })}
                  className={`py-1.5 px-2 rounded text-[11px] border cursor-pointer ${
                    brushEdge.style === st
                      ? 'bg-[#282832] border-[#d99b38] text-white'
                      : 'bg-[#141418] border-[#2a2a33] text-[#a0a0ae] hover:border-[#3e3e4b]'
                  }`}
                >
                  {t.canvas.edgeStyles[st]}
                </button>
              ))}
            </div>

            <SliderControl
              label={t.canvas.edgeDepth}
              value={Math.round(brushEdge.depth * 100)}
              min={2}
              max={24}
              step={1}
              unit="%"
              defaultValue={8}
              onChange={(v) => onChangeBrushEdge({ depth: v / 100 })}
            />
            <SliderControl
              label={t.canvas.edgeScale}
              value={Math.round(brushEdge.scale * 100)}
              min={45}
              max={240}
              step={5}
              unit="%"
              defaultValue={100}
              onChange={(v) => onChangeBrushEdge({ scale: v / 100 })}
            />
            <SliderControl
              label={t.canvas.edgeSoftness}
              value={Math.round(brushEdge.softness * 100)}
              min={0}
              max={100}
              step={2}
              unit="%"
              defaultValue={25}
              onChange={(v) => onChangeBrushEdge({ softness: v / 100 })}
            />
          </div>
        )}
      </div>
    </div>
  );
};
