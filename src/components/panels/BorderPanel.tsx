import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Upload,
  Trash2,
  RotateCcw,
  Sparkles,
  Shield,
  Scissors,
  Wand2,
  Eraser,
  Zap,
} from 'lucide-react';
import {
  BorderColorMode,
  BorderConfig,
  BorderPresetId,
  DEFAULT_BORDER,
  FrameStyle,
} from '../../types';
import {
  BORDER_PRESETS,
  BORDER_QUICK_SWATCHES,
  FRAME_MATERIALS,
} from '../../engine/borders';
import {
  extractRingFromSource,
  stripOuterBackground,
  wandEraseCanvas,
} from '../../engine/frameExtractor';
import { paintMaskStrokeFast } from '../../engine/cutout';
import { Translations } from '../../i18n';
import { BorderThumbnail } from '../BorderThumbnail';
import { SectionHeader, SliderControl } from '../SliderControl';

interface BorderPanelProps {
  t: Translations;
  border: BorderConfig;
  customBorderImg: HTMLImageElement | null;
  customMaskImg: HTMLImageElement | null;
  upscalingBorder: boolean;
  onChange: (patch: Partial<BorderConfig>) => void;
  onSelectPreset: (preset: BorderPresetId) => void;
  onUploadCustomBorder: (file: File) => void;
  onApplyExtractedBorder: (img: HTMLImageElement, innerFrac: number) => void;
  onUploadCustomMask: (file: File) => void;
  onClearCustomMask: () => void;
  onUpscaleCustomBorder: () => void;
  onInteractiveStart: () => void;
  onInteractiveEnd: () => void;
}

const COLOR_MODES: BorderColorMode[] = ['original', 'tint', 'duotone', 'hue'];
const FRAME_PROFILES: FrameStyle[] = ['clean', 'bevel', 'groove', 'stepped', 'studded'];

export const BorderPanel: React.FC<BorderPanelProps> = ({
  t,
  border,
  customBorderImg,
  customMaskImg,
  upscalingBorder,
  onChange,
  onSelectPreset,
  onUploadCustomBorder,
  onApplyExtractedBorder,
  onUploadCustomMask,
  onClearCustomMask,
  onUpscaleCustomBorder,
  onInteractiveStart,
  onInteractiveEnd,
}) => {
  const customBorderInputRef = useRef<HTMLInputElement>(null);
  const extractTokenInputRef = useRef<HTMLInputElement>(null);
  const customMaskInputRef = useRef<HTMLInputElement>(null);

  // Interactive Ring Extractor state (supports pre-cutout, magic wand, eraser!)
  const [extractSrcImg, setExtractSrcImg] = useState<HTMLImageElement | null>(null);
  const [extractInner, setExtractInner] = useState(0.88);
  const [extractOuter, setExtractOuter] = useState(0.99);
  const [extractTool, setExtractTool] = useState<'wand' | 'erase'>('wand');
  const [extractTick, setExtractTick] = useState(0);
  const extractWorkCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const extractPreviewRef = useRef<HTMLCanvasElement>(null);
  const erasingRef = useRef(false);
  const lastPtRef = useRef<{ x: number; y: number } | null>(null);

  const isMaterialPreset =
    border.preset === 'metal-circle' ||
    border.preset === 'metal-hexagon' ||
    border.preset === 'metal-octagon' ||
    border.preset === 'metal-square';

  const isMinimalPreset =
    border.preset === 'minimal-circle' || border.preset === 'minimal-square';

  const initExtractWorkCanvas = useCallback((img: HTMLImageElement) => {
    const work = document.createElement('canvas');
    work.width = 512;
    work.height = 512;
    const wctx = work.getContext('2d')!;
    wctx.clearRect(0, 0, 512, 512);
    wctx.drawImage(img, 0, 0, 512, 512);
    extractWorkCanvasRef.current = work;
    setExtractTick((v) => v + 1);
  }, []);

  // Draw live Ring Extractor preview
  useEffect(() => {
    const work = extractWorkCanvasRef.current;
    const preview = extractPreviewRef.current;
    if (!work || !preview) return;
    const size = 220;
    preview.width = size;
    preview.height = size;
    const ctx = preview.getContext('2d')!;
    ctx.clearRect(0, 0, size, size);
    ctx.drawImage(work, 0, 0, size, size);

    // Clip preview to outerTrim & punch out innerFrac
    ctx.save();
    ctx.globalCompositeOperation = 'destination-in';
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, (size / 2) * extractOuter, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, (size / 2) * extractInner * extractOuter, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Dashed ring guides
    ctx.save();
    ctx.strokeStyle = '#d99b38';
    ctx.lineWidth = 1.1;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, (size / 2) * extractInner * extractOuter, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }, [extractSrcImg, extractInner, extractOuter, extractTick]);

  const handleChooseExtractToken = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      const img = new Image();
      img.onload = () => {
        setExtractSrcImg(img);
        setExtractInner(0.88);
        setExtractOuter(0.99);
        initExtractWorkCanvas(img);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  const getWorkPt = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * 512,
      y: ((e.clientY - rect.top) / rect.height) * 512,
    };
  };

  const handleExtractPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const work = extractWorkCanvasRef.current;
    if (!work) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getWorkPt(e);
    if (extractTool === 'wand') {
      wandEraseCanvas(work, pt.x, pt.y, 34);
      setExtractTick((v) => v + 1);
    } else {
      erasingRef.current = true;
      lastPtRef.current = pt;
      paintMaskStrokeFast(work, pt.x, pt.y, pt.x, pt.y, 18, 0.75, 'erase');
      setExtractTick((v) => v + 1);
    }
  };

  const handleExtractPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!erasingRef.current || !extractWorkCanvasRef.current || !lastPtRef.current) return;
    const pt = getWorkPt(e);
    paintMaskStrokeFast(
      extractWorkCanvasRef.current,
      lastPtRef.current.x,
      lastPtRef.current.y,
      pt.x,
      pt.y,
      18,
      0.75,
      'erase'
    );
    lastPtRef.current = pt;
    setExtractTick((v) => v + 1);
  };

  const handleExtractPointerUp = () => {
    erasingRef.current = false;
    lastPtRef.current = null;
  };

  const handleConfirmExtract = async () => {
    const work = extractWorkCanvasRef.current;
    if (!work) return;
    const ringImg = await extractRingFromSource(work, extractInner, extractOuter);
    onApplyExtractedBorder(ringImg, extractInner);
    setExtractSrcImg(null);
    extractWorkCanvasRef.current = null;
  };

  return (
    <div className="space-y-4">
      {/* Frame Types */}
      <div>
        <SectionHeader title={t.border.presetsTitle} />
        <div className="grid grid-cols-5 gap-1">
          {BORDER_PRESETS.map((meta) => {
            const active = border.preset === meta.id;
            return (
              <button
                key={meta.id}
                type="button"
                onClick={() => {
                  if (meta.id === 'custom' && !customBorderImg) {
                    customBorderInputRef.current?.click();
                  } else {
                    onSelectPreset(meta.id);
                  }
                }}
                className={`flex flex-col items-center p-1.5 rounded-lg border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#262630] border-[#d99b38]'
                    : 'bg-[#1b1b21] border-[#2a2a33] hover:border-[#3e3e4c]'
                }`}
              >
                <BorderThumbnail
                  presetId={meta.id}
                  material={border.material}
                  style={border.style}
                  customBorderImg={meta.id === 'custom' ? customBorderImg : null}
                  size={32}
                />
                <span className="mt-1 text-[9px] text-[#d4d4dc] text-center leading-tight">
                  {t.border.names[meta.id]}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 5 Architectural Profiles + 10 Distinct Physical Materials */}
      {isMaterialPreset && (
        <div className="bg-[#1b1b21] p-3 rounded-lg border border-[#2a2a33] space-y-3">
          <div>
            <SectionHeader title={t.border.profileTitle} />
            <div className="grid grid-cols-5 gap-1 bg-[#121216] p-1 rounded border border-[#282832]">
              {FRAME_PROFILES.map((pr) => (
                <button
                  key={pr}
                  type="button"
                  onClick={() => onChange({ style: pr })}
                  className={`py-1 rounded text-[10px] font-medium cursor-pointer ${
                    border.style === pr
                      ? 'bg-[#2a2a35] text-white font-semibold'
                      : 'text-[#8e8e9c] hover:text-white'
                  }`}
                >
                  {t.border.profiles[pr]}
                </button>
              ))}
            </div>
          </div>

          <div>
            <SectionHeader title={t.border.materialTitle} />
            <div className="grid grid-cols-2 gap-1.5">
              {FRAME_MATERIALS.map((mat) => (
                <button
                  key={mat.id}
                  type="button"
                  onClick={() => onChange({ material: mat.id, colorMode: 'original' })}
                  className={`flex items-center gap-2 px-2 py-1.5 rounded border text-left cursor-pointer ${
                    border.material === mat.id
                      ? 'bg-[#262630] border-[#d99b38] text-white'
                      : 'bg-[#141418] border-[#2a2a33] text-[#c4c4d0] hover:border-[#3e3e4c]'
                  }`}
                >
                  <span
                    className="w-5 h-5 rounded-full shrink-0 border border-white/25"
                    style={{ background: mat.swatch }}
                  />
                  <span className="text-[11px] truncate">{t.border.materials[mat.id]}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Custom Frame Import + Pre-Cutout Ring Extractor */}
      <div className="bg-[#1b1b21] p-3 rounded-lg border border-[#2a2a33] space-y-2">
        <SectionHeader title={t.border.customSection} />
        <input
          ref={customBorderInputRef}
          type="file"
          accept="image/png,image/webp,image/svg+xml,image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onUploadCustomBorder(file);
            e.target.value = '';
          }}
        />
        <input
          ref={extractTokenInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleChooseExtractToken(file);
            e.target.value = '';
          }}
        />
        <input
          ref={customMaskInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onUploadCustomMask(file);
            e.target.value = '';
          }}
        />

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => customBorderInputRef.current?.click()}
            className="flex items-center justify-center gap-1.5 py-1.5 px-2 rounded bg-[#25252e] hover:bg-[#30303c] border border-[#363644] text-[11px] text-[#e6e6ec] cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-[#d99b38]" />
            {t.border.importBorder}
          </button>
          <button
            type="button"
            onClick={() => extractTokenInputRef.current?.click()}
            className="flex items-center justify-center gap-1.5 py-1.5 px-2 rounded bg-[#25252e] hover:bg-[#30303c] border border-[#363644] text-[11px] text-[#f0c068] cursor-pointer"
          >
            <Scissors className="w-3.5 h-3.5" />
            {t.border.extractFromToken}
          </button>
        </div>

        {/* Interactive Pre-Cutout Ring Extractor */}
        {extractSrcImg && (
          <div className="bg-[#121216] p-2.5 rounded-lg border border-[#d99b38]/60 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-[#f0c068]">{t.border.extractTitle}</span>
              <button
                type="button"
                onClick={() => initExtractWorkCanvas(extractSrcImg)}
                className="text-[10px] text-[#8e8e9c] hover:text-white flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-2.5 h-2.5" /> {t.border.extractReset}
              </button>
            </div>

            {/* Pre-cutout cleanup toolbar */}
            <div className="grid grid-cols-3 gap-1">
              <button
                type="button"
                onClick={() => {
                  if (!extractWorkCanvasRef.current) return;
                  stripOuterBackground(extractWorkCanvasRef.current, 34);
                  setExtractTick((v) => v + 1);
                }}
                className="flex items-center justify-center gap-1 py-1 rounded bg-[#23232c] hover:bg-[#2f2f3b] border border-[#343442] text-[10px] text-[#f0c068] cursor-pointer"
              >
                <Zap className="w-3 h-3" /> {t.border.extractAutoBg}
              </button>
              <button
                type="button"
                onClick={() => setExtractTool('wand')}
                className={`flex items-center justify-center gap-1 py-1 rounded border text-[10px] cursor-pointer ${
                  extractTool === 'wand'
                    ? 'bg-[#2c2138] border-[#c084fc] text-[#e9d5ff]'
                    : 'bg-[#18181f] border-[#2a2a33] text-[#a0a0ae]'
                }`}
              >
                <Wand2 className="w-3 h-3" /> {t.border.extractWand}
              </button>
              <button
                type="button"
                onClick={() => setExtractTool('erase')}
                className={`flex items-center justify-center gap-1 py-1 rounded border text-[10px] cursor-pointer ${
                  extractTool === 'erase'
                    ? 'bg-[#361e22] border-[#f87171] text-[#fecaca]'
                    : 'bg-[#18181f] border-[#2a2a33] text-[#a0a0ae]'
                }`}
              >
                <Eraser className="w-3 h-3" /> {t.border.extractErase}
              </button>
            </div>

            <div className="mx-auto w-[220px] h-[220px] rounded-lg overflow-hidden bg-checkerboard border border-[#2a2a33]">
              <canvas
                ref={extractPreviewRef}
                onPointerDown={handleExtractPointerDown}
                onPointerMove={handleExtractPointerMove}
                onPointerUp={handleExtractPointerUp}
                onPointerLeave={handleExtractPointerUp}
                className="w-full h-full block touch-none cursor-crosshair"
              />
            </div>

            <SliderControl
              label={t.border.extractInner}
              value={Math.round(extractInner * 100)}
              min={55}
              max={96}
              step={1}
              unit="%"
              defaultValue={88}
              onChange={(v) => setExtractInner(v / 100)}
            />

            <SliderControl
              label={t.border.extractOuter}
              value={Math.round(extractOuter * 100)}
              min={82}
              max={100}
              step={1}
              unit="%"
              defaultValue={99}
              onChange={(v) => setExtractOuter(v / 100)}
            />

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setExtractSrcImg(null);
                  extractWorkCanvasRef.current = null;
                }}
                className="py-1.5 rounded bg-[#1f1f26] hover:bg-[#2a2a34] text-xs text-[#b4b4c0] cursor-pointer"
              >
                {t.border.extractCancel}
              </button>
              <button
                type="button"
                onClick={handleConfirmExtract}
                className="py-1.5 rounded bg-[#d99b38] hover:bg-[#e8ad4a] text-[#111115] text-xs font-semibold cursor-pointer"
              >
                {t.border.extractApply}
              </button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => customMaskInputRef.current?.click()}
            className="flex items-center justify-center gap-1.5 py-1.5 px-2 rounded bg-[#1f1f26] hover:bg-[#2b2b35] border border-[#2f2f3b] text-[11px] text-[#c4c4d0] cursor-pointer"
          >
            <Shield className="w-3.5 h-3.5 text-[#8e8e9c]" />
            {t.border.importMask}
          </button>
          {customBorderImg && border.preset === 'custom' && (
            <button
              type="button"
              disabled={upscalingBorder}
              onClick={onUpscaleCustomBorder}
              className="flex items-center justify-center gap-1 py-1.5 px-2 rounded bg-[#25252e] hover:bg-[#30303c] border border-[#3c3c4c] text-[11px] text-[#f0c068] disabled:opacity-50 cursor-pointer"
            >
              <Sparkles className="w-3 h-3" />
              {t.border.upscaleBorder}
            </button>
          )}
        </div>

        {customMaskImg && (
          <div className="flex items-center justify-between text-[11px] bg-[#141418] px-2 py-1.5 rounded border border-[#2b2b35]">
            <span className="text-[#8ee0aa]">{t.border.maskActive}</span>
            <button
              type="button"
              onClick={onClearCustomMask}
              className="text-[#f07c74] hover:text-[#ff9c95] flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="w-3 h-3" /> {t.border.removeMask}
            </button>
          </div>
        )}
      </div>

      {/* Color Grading */}
      {border.preset !== 'none' && (
        <div className="bg-[#1b1b21] p-3 rounded-lg border border-[#2a2a33] space-y-2.5">
          <SectionHeader title={t.border.colorTitle} />

          <div className="grid grid-cols-4 gap-1 bg-[#121216] p-1 rounded border border-[#282832]">
            {COLOR_MODES.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() =>
                  onChange({
                    colorMode: m,
                    tintStrength: m === 'tint' && border.tintStrength === 0 ? 0.85 : border.tintStrength,
                  })
                }
                className={`py-1 rounded text-[10px] font-medium transition-colors cursor-pointer ${
                  border.colorMode === m
                    ? 'bg-[#2a2a35] text-white font-semibold'
                    : 'text-[#8e8e9c] hover:text-white'
                }`}
              >
                {t.border.colorModes[m]}
              </button>
            ))}
          </div>

          {(border.colorMode === 'tint' ||
            border.colorMode === 'duotone' ||
            (isMinimalPreset && border.colorMode === 'original')) && (
            <div className="space-y-2.5">
              <div className="flex flex-wrap gap-1.5">
                {BORDER_QUICK_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() =>
                      onChange({
                        color: hex,
                        colorMode: border.colorMode === 'original' ? 'tint' : border.colorMode,
                        tintStrength: border.colorMode === 'original' ? 0.92 : border.tintStrength,
                      })
                    }
                    className={`w-5 h-5 rounded-full border cursor-pointer transition-transform hover:scale-110 ${
                      border.color.toLowerCase() === hex
                        ? 'border-white scale-110'
                        : 'border-white/20'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <label className="flex items-center justify-between bg-[#131317] px-2 py-1.5 rounded border border-[#2a2a33] text-[11px] text-[#b4b4c0]">
                  <span>{t.border.primaryColor}</span>
                  <input
                    type="color"
                    value={border.color}
                    onFocus={onInteractiveStart}
                    onBlur={onInteractiveEnd}
                    onChange={(e) =>
                      onChange({
                        color: e.target.value,
                        colorMode: border.colorMode === 'original' ? 'tint' : border.colorMode,
                        tintStrength: border.colorMode === 'original' ? 0.92 : border.tintStrength,
                      })
                    }
                    className="w-6 h-5 rounded cursor-pointer bg-transparent border-0"
                  />
                </label>

                {border.colorMode === 'duotone' && (
                  <label className="flex items-center justify-between bg-[#131317] px-2 py-1.5 rounded border border-[#2a2a33] text-[11px] text-[#b4b4c0]">
                    <span>{t.border.secondaryColor}</span>
                    <input
                      type="color"
                      value={border.color2}
                      onFocus={onInteractiveStart}
                      onBlur={onInteractiveEnd}
                      onChange={(e) => onChange({ color2: e.target.value })}
                      className="w-6 h-5 rounded cursor-pointer bg-transparent border-0"
                    />
                  </label>
                )}
              </div>

              {(border.colorMode === 'tint' || border.colorMode === 'duotone') && (
                <SliderControl
                  label={t.border.tintStrength}
                  value={Math.round(border.tintStrength * 100)}
                  min={0}
                  max={100}
                  step={1}
                  unit="%"
                  defaultValue={85}
                  onDragStart={onInteractiveStart}
                  onDragEnd={onInteractiveEnd}
                  onChange={(v) => onChange({ tintStrength: v / 100 })}
                />
              )}
            </div>
          )}

          {border.colorMode === 'hue' && (
            <div className="space-y-2.5">
              <SliderControl
                label={t.border.hueShift}
                value={border.hueShift}
                min={-180}
                max={180}
                step={2}
                unit="°"
                defaultValue={0}
                onDragStart={onInteractiveStart}
                onDragEnd={onInteractiveEnd}
                onChange={(v) => onChange({ hueShift: v })}
              />
              <SliderControl
                label={t.border.saturation}
                value={border.saturationBoost}
                min={-100}
                max={100}
                step={2}
                unit="%"
                defaultValue={0}
                onDragStart={onInteractiveStart}
                onDragEnd={onInteractiveEnd}
                onChange={(v) => onChange({ saturationBoost: v })}
              />
            </div>
          )}

          <SliderControl
            label={t.border.opacity}
            value={Math.round(border.opacity * 100)}
            min={0}
            max={100}
            step={1}
            unit="%"
            defaultValue={100}
            onChange={(v) => onChange({ opacity: v / 100 })}
          />

          <label className="flex items-center justify-between pt-0.5 cursor-pointer text-xs text-[#b4b4c0]">
            <span>{t.border.outerShadow}</span>
            <input
              type="checkbox"
              checked={border.outerShadow}
              onChange={(e) => onChange({ outerShadow: e.target.checked })}
              className="w-3.5 h-3.5 accent-[#d99b38] cursor-pointer"
            />
          </label>
        </div>
      )}

      {/* Geometry */}
      {border.preset !== 'none' && (
        <div className="bg-[#1b1b21] p-3 rounded-lg border border-[#2a2a33] space-y-2.5">
          <SectionHeader
            title={t.border.geometryTitle}
            action={
              <button
                type="button"
                onClick={() =>
                  onChange({
                    scale: DEFAULT_BORDER.scale,
                    thickness: 1.0,
                    offsetX: 0,
                    offsetY: 0,
                    rotation: 0,
                    innerOffset: 0,
                  })
                }
                className="text-[11px] text-[#8e8e9c] hover:text-[#e5a93c] flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-2.5 h-2.5" /> {t.border.reset}
              </button>
            }
          />

          <SliderControl
            label={t.border.scale}
            value={Math.round(border.scale * 100)}
            min={55}
            max={120}
            step={1}
            unit="%"
            defaultValue={90}
            onDragStart={onInteractiveStart}
            onDragEnd={onInteractiveEnd}
            onChange={(v) => onChange({ scale: v / 100 })}
          />

          {border.preset !== 'custom' && (
            <SliderControl
              label={t.border.thickness}
              value={Math.round(border.thickness * 100)}
              min={55}
              max={175}
              step={2}
              unit="%"
              defaultValue={100}
              onDragStart={onInteractiveStart}
              onDragEnd={onInteractiveEnd}
              onChange={(v) => onChange({ thickness: v / 100 })}
            />
          )}

          <SliderControl
            label={t.border.innerClip}
            value={Math.round(border.innerOffset * 100)}
            min={-15}
            max={15}
            step={1}
            unit="%"
            defaultValue={0}
            onChange={(v) => onChange({ innerOffset: v / 100 })}
          />

          <div className="grid grid-cols-2 gap-2.5">
            <SliderControl
              label={t.border.offsetX}
              value={Math.round(border.offsetX * 100)}
              min={-25}
              max={25}
              step={1}
              unit="%"
              defaultValue={0}
              onChange={(v) => onChange({ offsetX: v / 100 })}
            />
            <SliderControl
              label={t.border.offsetY}
              value={Math.round(border.offsetY * 100)}
              min={-25}
              max={25}
              step={1}
              unit="%"
              defaultValue={0}
              onChange={(v) => onChange({ offsetY: v / 100 })}
            />
          </div>

          <SliderControl
            label={t.border.rotation}
            value={border.rotation}
            min={-180}
            max={180}
            step={2}
            unit="°"
            defaultValue={0}
            onDragStart={onInteractiveStart}
            onDragEnd={onInteractiveEnd}
            onChange={(v) => onChange({ rotation: v })}
          />
        </div>
      )}
    </div>
  );
};
