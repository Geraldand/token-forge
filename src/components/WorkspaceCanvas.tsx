import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Upload,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  MousePointer2,
  Wand2,
  Eraser,
  Paintbrush,
  Hand,
} from 'lucide-react';
import {
  CanvasToolMode,
  ImageTransform,
  PreviewBackdrop,
  TokenProjectConfig,
} from '../types';
import { Translations } from '../i18n';
import { getSubjectDrawBox, renderToken, RenderAssets } from '../engine/compositor';
import { paintMaskStrokeFast } from '../engine/cutout';

interface WorkspaceCanvasProps {
  t: Translations;
  config: TokenProjectConfig;
  assets: RenderAssets;
  renderVersion: number;
  interactiveProxy: boolean;
  toolMode: CanvasToolMode;
  brushSize: number;
  brushHardness: number;
  backdrop: PreviewBackdrop;
  showMaskOverlay: boolean;
  jpgOpaqueBg: string | null;
  onSetBackdrop: (b: PreviewBackdrop) => void;
  onSetToolMode: (m: CanvasToolMode) => void;
  onChangeTransform: (patch: Partial<ImageTransform>) => void;
  onResetTransform: () => void;
  onCommitHistory: () => void;
  onDropFile: (file: File) => void;
  onChooseFileClick: () => void;
  onMagicWandClick: (maskX: number, maskY: number) => void;
  onEnsurePopOutMask: () => HTMLCanvasElement;
  onBrushStrokeEnd: (changedCutout: boolean) => void;
}

export const WorkspaceCanvas: React.FC<WorkspaceCanvasProps> = ({
  t,
  config,
  assets,
  renderVersion,
  interactiveProxy,
  toolMode,
  brushSize,
  brushHardness,
  backdrop,
  showMaskOverlay,
  jpgOpaqueBg,
  onSetBackdrop,
  onSetToolMode,
  onChangeTransform,
  onResetTransform,
  onCommitHistory,
  onDropFile,
  onChooseFileClick,
  onMagicWandClick,
  onEnsurePopOutMask,
  onBrushStrokeEnd,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const cursorElRef = useRef<HTMLDivElement>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  const [viewZoom, setViewZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [spaceDown, setSpaceDown] = useState(false);

  // Keep latest props in refs so imperative rAF brush loop needs ZERO React re-renders!
  const configRef = useRef(config);
  const assetsRef = useRef(assets);
  const toolModeRef = useRef(toolMode);
  const showMaskRef = useRef(showMaskOverlay);
  const jpgBgRef = useRef(jpgOpaqueBg);
  configRef.current = config;
  assetsRef.current = assets;
  toolModeRef.current = toolMode;
  showMaskRef.current = showMaskOverlay;
  jpgBgRef.current = jpgOpaqueBg;

  const { renderW, renderH } = useMemo(() => {
    const cw = Math.max(64, config.canvas.width);
    const ch = Math.max(64, config.canvas.height);
    if (cw === ch) return { renderW: 512, renderH: 512 };
    const maxStageDim = 720;
    const ratio = Math.min(1, maxStageDim / Math.max(cw, ch));
    return {
      renderW: Math.max(128, Math.round(cw * ratio)),
      renderH: Math.max(128, Math.round(ch * ratio)),
    };
  }, [config.canvas.width, config.canvas.height]);

  useEffect(() => {
    setViewZoom(1);
    setPan({ x: 0, y: 0 });
  }, [config.canvas.aspect, config.canvas.width, config.canvas.height]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        setSpaceDown(true);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') setSpaceDown(false);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  // Imperative rAF draw scheduler (shared by both React prop updates AND zero-lag brush strokes!)
  const rafRef = useRef<number | null>(null);
  const drawNow = useCallback(
    (proxy: boolean) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const mode = toolModeRef.current;
      renderToken(canvas, renderW, renderH, configRef.current, assetsRef.current, {
        opaqueBgColor: jpgBgRef.current,
        showPopOutGuide: mode === 'popout-add' || mode === 'popout-remove',
        showCutoutOverlay: showMaskRef.current,
        interactiveProxy: proxy,
      });
    },
    [renderW, renderH]
  );

  const scheduleDraw = useCallback(
    (proxy: boolean) => {
      if (rafRef.current !== null) return;
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = null;
        drawNow(proxy);
      });
    },
    [drawNow]
  );

  useEffect(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      drawNow(interactiveProxy);
    });
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [
    config,
    assets,
    renderVersion,
    renderW,
    renderH,
    toolMode,
    showMaskOverlay,
    jpgOpaqueBg,
    interactiveProxy,
    drawNow,
  ]);

  // Pointer interaction state
  const modeRef = useRef<'none' | 'pan-view' | 'move-img' | 'brush'>('none');
  const panStartRef = useRef({ cx: 0, cy: 0, px: 0, py: 0 });
  const imgDragRef = useRef({ cx: 0, cy: 0, tx: 0, ty: 0, rectW: 1, rectH: 1 });
  const lastBrushRef = useRef<{ x: number; y: number } | null>(null);
  const brushedCutoutRef = useRef(false);

  const getCanvasPoint = (e: React.PointerEvent) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * renderW,
      y: ((e.clientY - rect.top) / rect.height) * renderH,
      rect,
    };
  };

  const canvasToMaskPoint = (cx: number, cy: number): { x: number; y: number } | null => {
    const { subjectImg, cutoutMaskCanvas } = assetsRef.current;
    if (!subjectImg || !cutoutMaskCanvas) return null;

    const { centerX, centerY, drawW, drawH } = getSubjectDrawBox(
      subjectImg.naturalWidth,
      subjectImg.naturalHeight,
      renderW,
      renderH,
      configRef.current.transform
    );

    const dx = cx - centerX;
    const dy = cy - centerY;
    const rad = (-configRef.current.transform.rotation * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    let lx = dx * cos - dy * sin;
    let ly = dx * sin + dy * cos;

    if (configRef.current.transform.flipH) lx = -lx;
    if (configRef.current.transform.flipV) ly = -ly;

    return {
      x: ((lx + drawW / 2) / drawW) * cutoutMaskCanvas.width,
      y: ((ly + drawH / 2) / drawH) * cutoutMaskCanvas.height,
    };
  };

  // Direct zero-React-overhead brush stroke painter
  const applyBrushImperative = (
    fromX: number,
    fromY: number,
    toX: number,
    toY: number
  ) => {
    const mode = toolModeRef.current;
    if (mode === 'cutout-erase' || mode === 'cutout-restore') {
      const mask = assetsRef.current.cutoutMaskCanvas;
      const subj = assetsRef.current.subjectImg;
      if (!mask || !subj) return;
      const { drawW } = getSubjectDrawBox(
        subj.naturalWidth,
        subj.naturalHeight,
        renderW,
        renderH,
        configRef.current.transform
      );
      const radiusMask = Math.max(1.5, brushSize * (mask.width / Math.max(1, drawW)));
      paintMaskStrokeFast(
        mask,
        fromX,
        fromY,
        toX,
        toY,
        radiusMask,
        brushHardness,
        mode === 'cutout-erase' ? 'erase' : 'restore'
      );
      brushedCutoutRef.current = true;
      scheduleDraw(true);
    } else if (mode === 'popout-add' || mode === 'popout-remove') {
      const popMask = assetsRef.current.popOutMaskCanvas ?? onEnsurePopOutMask();
      const sx = popMask.width / renderW;
      const sy = popMask.height / renderH;
      paintMaskStrokeFast(
        popMask,
        fromX * sx,
        fromY * sy,
        toX * sx,
        toY * sy,
        Math.max(1.5, brushSize * sx),
        brushHardness,
        mode === 'popout-add' ? 'restore' : 'erase'
      );
      brushedCutoutRef.current = false;
      scheduleDraw(true);
    }
  };

  // Update floating brush cursor via direct DOM style (0 React renders on mousemove!)
  const updateCursorDom = (clientX: number, clientY: number) => {
    const el = cursorElRef.current;
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!el || !stage || !canvas) return;
    const mode = toolModeRef.current;
    const isBrushMode =
      mode === 'cutout-erase' ||
      mode === 'cutout-restore' ||
      mode === 'popout-add' ||
      mode === 'popout-remove';
    if (!isBrushMode || spaceDown) {
      el.style.opacity = '0';
      return;
    }
    const sRect = stage.getBoundingClientRect();
    const cRect = canvas.getBoundingClientRect();
    const r = Math.max(3, (brushSize / renderW) * cRect.width);
    const x = clientX - sRect.left - r;
    const y = clientY - sRect.top - r;
    el.style.opacity = '1';
    el.style.width = `${r * 2}px`;
    el.style.height = `${r * 2}px`;
    el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    el.style.borderColor =
      mode === 'cutout-erase' || mode === 'popout-remove'
        ? '#f87171'
        : mode === 'popout-add'
        ? '#38bdf8'
        : '#4ade80';
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button === 1 || spaceDown) {
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      modeRef.current = 'pan-view';
      panStartRef.current = { cx: e.clientX, cy: e.clientY, px: pan.x, py: pan.y };
      return;
    }

    if (e.button !== 0 || !assetsRef.current.subjectImg || !canvasRef.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getCanvasPoint(e);

    if (toolMode === 'move') {
      modeRef.current = 'move-img';
      imgDragRef.current = {
        cx: e.clientX,
        cy: e.clientY,
        tx: config.transform.x,
        ty: config.transform.y,
        rectW: pt.rect.width,
        rectH: pt.rect.height,
      };
      return;
    }

    if (toolMode === 'wand') {
      const mpt = canvasToMaskPoint(pt.x, pt.y);
      if (mpt) onMagicWandClick(mpt.x, mpt.y);
      return;
    }

    if (toolMode === 'cutout-erase' || toolMode === 'cutout-restore') {
      const mpt = canvasToMaskPoint(pt.x, pt.y);
      if (!mpt) return;
      modeRef.current = 'brush';
      lastBrushRef.current = mpt;
      applyBrushImperative(mpt.x, mpt.y, mpt.x, mpt.y);
      return;
    }

    if (toolMode === 'popout-add' || toolMode === 'popout-remove') {
      modeRef.current = 'brush';
      lastBrushRef.current = { x: pt.x, y: pt.y };
      applyBrushImperative(pt.x, pt.y, pt.x, pt.y);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    updateCursorDom(e.clientX, e.clientY);
    if (modeRef.current === 'none') return;

    if (modeRef.current === 'pan-view') {
      setPan({
        x: panStartRef.current.px + (e.clientX - panStartRef.current.cx),
        y: panStartRef.current.py + (e.clientY - panStartRef.current.cy),
      });
      return;
    }

    if (modeRef.current === 'move-img') {
      const d = imgDragRef.current;
      const dx = (e.clientX - d.cx) / d.rectW;
      const dy = (e.clientY - d.cy) / d.rectH;
      onChangeTransform({
        x: Math.max(-1.2, Math.min(1.2, d.tx + dx)),
        y: Math.max(-1.2, Math.min(1.2, d.ty + dy)),
      });
      return;
    }

    if (modeRef.current === 'brush' && canvasRef.current) {
      const pt = getCanvasPoint(e);
      if (toolMode === 'cutout-erase' || toolMode === 'cutout-restore') {
        const mpt = canvasToMaskPoint(pt.x, pt.y);
        if (!mpt || !lastBrushRef.current) return;
        applyBrushImperative(lastBrushRef.current.x, lastBrushRef.current.y, mpt.x, mpt.y);
        lastBrushRef.current = mpt;
      } else if (toolMode === 'popout-add' || toolMode === 'popout-remove') {
        if (!lastBrushRef.current) return;
        applyBrushImperative(lastBrushRef.current.x, lastBrushRef.current.y, pt.x, pt.y);
        lastBrushRef.current = { x: pt.x, y: pt.y };
      }
    }
  };

  const handlePointerUp = () => {
    const prev = modeRef.current;
    modeRef.current = 'none';
    if (prev === 'move-img') {
      onCommitHistory();
    } else if (prev === 'brush') {
      lastBrushRef.current = null;
      // Snap back to crisp full-quality frame and commit once to React history!
      drawNow(false);
      onBrushStrokeEnd(brushedCutoutRef.current);
    }
  };

  const isBrushOrWand = toolMode !== 'move';

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.12 : 0.89;
    if (isBrushOrWand || e.ctrlKey || e.metaKey) {
      setViewZoom((z) => {
        const next = Math.max(0.5, Math.min(5.0, Number((z * factor).toFixed(2))));
        if (next <= 1.01) setPan({ x: 0, y: 0 });
        return next;
      });
      return;
    }
    if (!assets.subjectImg) return;
    const nextScale = Math.max(
      0.2,
      Math.min(4.0, config.transform.scale * (e.deltaY < 0 ? 1.06 : 0.94))
    );
    onChangeTransform({ scale: Number(nextScale.toFixed(3)) });
  };

  const backdropClass =
    backdrop === 'checker'
      ? 'bg-checkerboard'
      : backdrop === 'light'
      ? 'bg-[#e6e4de]'
      : backdrop === 'vtt-grid'
      ? 'bg-vtt-grid'
      : 'bg-[#121216]';

  const bannerText =
    toolMode === 'wand'
      ? t.stage.banners.wand
      : toolMode === 'cutout-erase'
      ? t.stage.banners.erase
      : toolMode === 'cutout-restore'
      ? t.stage.banners.restore
      : toolMode === 'popout-add'
      ? t.stage.banners.popAdd
      : toolMode === 'popout-remove'
      ? t.stage.banners.popRemove
      : null;

  const aspectRatio = config.canvas.width / config.canvas.height;
  const stageBoxStyle: React.CSSProperties =
    aspectRatio >= 1
      ? {
          width: `min(680px, calc(100vw - 640px), calc((100vh - 175px) * ${aspectRatio.toFixed(4)}))`,
          aspectRatio: `${config.canvas.width} / ${config.canvas.height}`,
          minWidth: 260,
        }
      : {
          height: `min(620px, calc(100vh - 175px), calc((100vw - 640px) / ${aspectRatio.toFixed(4)}))`,
          aspectRatio: `${config.canvas.width} / ${config.canvas.height}`,
          minHeight: 260,
        };

  return (
    <div
      ref={stageRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={() => {
        if (cursorElRef.current) cursorElRef.current.style.opacity = '0';
        handlePointerUp();
      }}
      onWheel={handleWheel}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragOver(true);
      }}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragOver(false);
        const file = e.dataTransfer.files?.[0];
        if (file && file.type.startsWith('image/')) onDropFile(file);
      }}
      className={`relative flex-1 flex flex-col items-center justify-center overflow-hidden bg-[#0e0e11] select-none touch-none ${
        spaceDown
          ? 'cursor-grab active:cursor-grabbing'
          : toolMode === 'move'
          ? 'cursor-grab active:cursor-grabbing'
          : toolMode === 'wand'
          ? 'cursor-crosshair'
          : 'cursor-none'
      }`}
    >
      {/* Active Tool Banner */}
      {bannerText && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute top-3 z-20 flex items-center gap-2.5 px-3 py-1 rounded-full bg-[#18181f]/95 border border-[#32323f] text-[11px] text-[#e0e0e8] shadow-xl backdrop-blur cursor-default"
        >
          <span>{bannerText}</span>
          <button
            type="button"
            onClick={() => onSetToolMode('move')}
            className="px-2 py-0.5 rounded-full bg-[#2a2a36] hover:bg-[#383848] text-white text-[10px] font-medium cursor-pointer"
          >
            {t.stage.doneTool}
          </button>
        </div>
      )}

      {/* Top-right Backdrop Switcher */}
      <div
        onPointerDown={(e) => e.stopPropagation()}
        className="absolute top-3 right-3 z-20 flex items-center gap-2 cursor-default"
      >
        <span className="font-mono text-[10px] text-[#848494] bg-[#16161b]/90 px-2 py-1 rounded border border-[#282832]">
          {config.canvas.width}×{config.canvas.height}
        </span>
        <div className="flex items-center bg-[#16161b]/90 p-0.5 rounded-lg border border-[#282832]">
          {(['checker', 'dark', 'light', 'vtt-grid'] as PreviewBackdrop[]).map((b) => (
            <button
              key={b}
              type="button"
              onClick={() => onSetBackdrop(b)}
              className={`px-2 py-0.5 rounded text-[10px] cursor-pointer ${
                backdrop === b ? 'bg-[#2a2a36] text-white font-medium' : 'text-[#848494] hover:text-white'
              }`}
            >
              {t.stage.backdrops[b]}
            </button>
          ))}
        </div>
      </div>

      {/* Zoomable Stage */}
      <div
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${viewZoom})`,
          transformOrigin: 'center center',
        }}
        className="relative flex items-center justify-center will-change-transform"
      >
        <div
          style={stageBoxStyle}
          className={`relative rounded-xl overflow-hidden border transition-colors shadow-[0_20px_60px_rgba(0,0,0,0.6)] ${backdropClass} ${
            isDragOver ? 'border-[#d99b38]' : 'border-[#2c2c36]'
          }`}
        >
          <canvas ref={canvasRef} className="w-full h-full block" />

          {!assets.subjectImg && (
            <div
              onClick={(e) => {
                e.stopPropagation();
                onChooseFileClick();
              }}
              className="absolute inset-0 flex flex-col items-center justify-center bg-[#0e0e11]/55 cursor-pointer p-6 text-center"
            >
              <Upload className="w-7 h-7 text-[#d99b38] mb-2.5" />
              <p className="text-xs font-medium text-white">{t.stage.dropTitle}</p>
              <p className="text-[11px] text-[#848494] mt-1">{t.stage.dropSub}</p>
            </div>
          )}

          {isDragOver && (
            <div className="pointer-events-none absolute inset-0 bg-[#d99b38]/15 border-2 border-dashed border-[#d99b38] flex items-center justify-center">
              <span className="bg-[#16161a]/95 px-4 py-2 rounded-lg border border-[#d99b38] text-xs font-medium text-[#f0c068]">
                {t.stage.releaseDrop}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Direct-DOM Zero-Lag Brush Cursor Ring */}
      <div
        ref={cursorElRef}
        style={{ opacity: 0, left: 0, top: 0 }}
        className="pointer-events-none absolute z-30 rounded-full border-2 shadow-[0_0_0_1px_rgba(0,0,0,0.9)] will-change-transform"
      />

      {/* Bottom Floating Stage Bar */}
      <div
        onPointerDown={(e) => e.stopPropagation()}
        className="absolute bottom-3 z-20 flex items-center gap-1 bg-[#16161b]/95 border border-[#2c2c36] px-2 py-1 rounded-full shadow-xl backdrop-blur cursor-default"
      >
        <button
          type="button"
          title={t.cutout.move}
          onClick={() => onSetToolMode('move')}
          className={`p-1.5 rounded-full cursor-pointer ${
            toolMode === 'move' ? 'bg-[#d99b38] text-[#111115]' : 'text-[#9e9eae] hover:text-white'
          }`}
        >
          <MousePointer2 className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          title={t.cutout.wand}
          onClick={() => onSetToolMode('wand')}
          className={`p-1.5 rounded-full cursor-pointer ${
            toolMode === 'wand' ? 'bg-[#a855f7] text-white' : 'text-[#9e9eae] hover:text-white'
          }`}
        >
          <Wand2 className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          title={t.cutout.eraseBrush}
          onClick={() => onSetToolMode('cutout-erase')}
          className={`p-1.5 rounded-full cursor-pointer ${
            toolMode === 'cutout-erase' ? 'bg-[#d9453c] text-white' : 'text-[#9e9eae] hover:text-white'
          }`}
        >
          <Eraser className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          title={t.cutout.restoreBrush}
          onClick={() => onSetToolMode('cutout-restore')}
          className={`p-1.5 rounded-full cursor-pointer ${
            toolMode === 'cutout-restore' ? 'bg-[#22c55e] text-[#081a0e]' : 'text-[#9e9eae] hover:text-white'
          }`}
        >
          <Paintbrush className="w-3.5 h-3.5" />
        </button>

        <div className="w-px h-4 bg-[#2c2c36] mx-1" />

        <button
          type="button"
          title={t.stage.viewZoom}
          onClick={() =>
            setViewZoom((z) => {
              const next = Math.max(0.5, Number((z - 0.5).toFixed(2)));
              if (next <= 1) setPan({ x: 0, y: 0 });
              return next;
            })
          }
          className="p-1.5 rounded-full text-[#9e9eae] hover:text-white cursor-pointer"
        >
          <ZoomOut className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          title={t.stage.fitView}
          onClick={() => {
            setViewZoom(1);
            setPan({ x: 0, y: 0 });
          }}
          className="font-mono text-[11px] text-[#e0e0e8] hover:text-[#d99b38] min-w-[42px] text-center cursor-pointer"
        >
          {Math.round(viewZoom * 100)}%
        </button>
        <button
          type="button"
          title={t.stage.viewZoom}
          onClick={() => setViewZoom((z) => Math.min(5, Number((z + 0.5).toFixed(2))))}
          className="p-1.5 rounded-full text-[#9e9eae] hover:text-white cursor-pointer"
        >
          <ZoomIn className="w-3.5 h-3.5" />
        </button>

        {viewZoom > 1.05 && (
          <span className="hidden md:flex items-center gap-1 text-[10px] text-[#848494] px-1.5 border-l border-[#2c2c36]">
            <Hand className="w-3 h-3" /> {t.stage.spaceHint}
          </span>
        )}

        <div className="w-px h-4 bg-[#2c2c36] mx-1" />

        <button
          type="button"
          onClick={onResetTransform}
          className="flex items-center gap-1 px-2 py-1 rounded-full text-[11px] text-[#b4b4c0] hover:text-white cursor-pointer"
        >
          <RotateCcw className="w-3 h-3" /> {t.stage.resetPos}
        </button>
      </div>
    </div>
  );
};
