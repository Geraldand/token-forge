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
  WandSparkles,
  Eye,
} from 'lucide-react';
import {
  BadgeConfig,
  CanvasToolMode,
  FxBrushConfig,
  FxBrushMode,
  ImageTransform,
  PreviewBackdrop,
  TextLayer,
  TokenProjectConfig,
} from '../types';
import { Translations } from '../i18n';
import { getSubjectDrawBox, renderToken, RenderAssets } from '../engine/compositor';
import { paintMaskStrokeFast } from '../engine/cutout';
import { FxCanvasBundle, paintFxStroke } from '../engine/fxBrush';

const isFxTool = (m: CanvasToolMode): m is FxBrushMode =>
  m === 'fx-glow' ||
  m === 'fx-sparkle' ||
  m === 'fx-dodge' ||
  m === 'fx-burn' ||
  m === 'fx-tint' ||
  m === 'fx-saturate' ||
  m === 'fx-smoke' ||
  m === 'fx-ember' ||
  m === 'fx-erase';

const isAnyBrushTool = (m: CanvasToolMode): boolean =>
  m === 'cutout-erase' ||
  m === 'cutout-restore' ||
  m === 'popout-add' ||
  m === 'popout-remove' ||
  isFxTool(m);

interface WorkspaceCanvasProps {
  t: Translations;
  config: TokenProjectConfig;
  assets: RenderAssets;
  renderVersion: number;
  interactiveProxy: boolean;
  toolMode: CanvasToolMode;
  brushSize: number;
  brushHardness: number;
  fxBrush: FxBrushConfig;
  backdrop: PreviewBackdrop;
  showMaskOverlay: boolean;
  jpgOpaqueBg: string | null;
  onSetBackdrop: (b: PreviewBackdrop) => void;
  onSetToolMode: (m: CanvasToolMode) => void;
  onSetBrushSize: (v: number) => void;
  onChangeFxBrush: (patch: Partial<FxBrushConfig>) => void;
  onChangeTransform: (patch: Partial<ImageTransform>) => void;
  onResetTransform: () => void;
  onSelectText: (id: string | null) => void;
  onUpdateText: (id: string, patch: Partial<TextLayer>) => void;
  onChangeBadge: (patch: Partial<BadgeConfig>) => void;
  onCommitHistory: () => void;
  onDropFile: (file: File) => void;
  onChooseFileClick: () => void;
  onMagicWandClick: (maskX: number, maskY: number) => void;
  onEnsurePopOutMask: () => HTMLCanvasElement;
  onEnsureFxCanvases: () => FxCanvasBundle;
  onBrushStrokeEnd: (kind: 'cutout' | 'popout' | 'fx') => void;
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
  fxBrush,
  backdrop,
  showMaskOverlay,
  jpgOpaqueBg,
  onSetBackdrop,
  onSetToolMode,
  onSetBrushSize,
  onChangeFxBrush,
  onChangeTransform,
  onResetTransform,
  onSelectText,
  onUpdateText,
  onChangeBadge,
  onCommitHistory,
  onDropFile,
  onChooseFileClick,
  onMagicWandClick,
  onEnsurePopOutMask,
  onEnsureFxCanvases,
  onBrushStrokeEnd,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const zoomWrapRef = useRef<HTMLDivElement>(null);
  const zoomLabelRef = useRef<HTMLButtonElement>(null);
  const cursorElRef = useRef<HTMLDivElement>(null);
  const cachedRectsRef = useRef<{ canvas: DOMRect | null; stage: DOMRect | null }>({
    canvas: null,
    stage: null,
  });
  const viewZoomCommitTimerRef = useRef<number | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  const [viewZoom, setViewZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [spaceDown, setSpaceDown] = useState(false);
  const [comparingOriginal, setComparingOriginal] = useState(false);

  // Live imperative refs so moving image, wheel-scaling, panning, brushing, and dragging text/badge
  // run at pure 60fps with ZERO React re-renders during drag!
  const configRef = useRef(config);
  const assetsRef = useRef(assets);
  const toolModeRef = useRef(toolMode);
  const fxBrushRef = useRef(fxBrush);
  const brushSizeRef = useRef(brushSize);
  const brushHardnessRef = useRef(brushHardness);
  const showMaskRef = useRef(showMaskOverlay);
  const jpgBgRef = useRef(jpgOpaqueBg);
  const compareRef = useRef(comparingOriginal);
  const viewZoomRef = useRef(viewZoom);
  const panRef = useRef(pan);

  configRef.current = config;
  assetsRef.current = assets;
  toolModeRef.current = toolMode;
  fxBrushRef.current = fxBrush;
  brushSizeRef.current = brushSize;
  brushHardnessRef.current = brushHardness;
  showMaskRef.current = showMaskOverlay;
  jpgBgRef.current = jpgOpaqueBg;
  compareRef.current = comparingOriginal;
  viewZoomRef.current = viewZoom;
  panRef.current = pan;

  // Live override config while imperatively dragging image/text/badge or wheel-scaling
  const liveOverrideRef = useRef<TokenProjectConfig | null>(null);
  const wheelCommitTimerRef = useRef<number | null>(null);
  const liveBrushSeqRef = useRef(0);

  const { renderW, renderH } = useMemo(() => {
    const cw = Math.max(64, config.canvas.width);
    const ch = Math.max(64, config.canvas.height);
    // Crisp HiDPI preview stage (768–1024px) so high-res artwork stays razor-sharp without hurting 60fps caching!
    const dpr = typeof window !== 'undefined' ? Math.min(2, window.devicePixelRatio || 1) : 1;
    const maxStageDim = Math.min(1024, Math.max(768, Math.round(680 * dpr)));
    if (cw === ch) {
      const sq = Math.min(1024, Math.max(maxStageDim, Math.min(cw, 1024)));
      return { renderW: sq, renderH: sq };
    }
    const targetLong = Math.min(1024, Math.max(maxStageDim, Math.min(Math.max(cw, ch), 1024)));
    const ratio = targetLong / Math.max(cw, ch);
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

  const hideCursor = () => {
    if (cursorElRef.current) cursorElRef.current.style.opacity = '0';
  };

  // Imperative rAF draw scheduler
  const rafRef = useRef<number | null>(null);
  const drawNow = useCallback(
    (proxy: boolean) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const mode = toolModeRef.current;
      const activeCfg = liveOverrideRef.current ?? configRef.current;
      renderToken(canvas, renderW, renderH, activeCfg, assetsRef.current, {
        opaqueBgColor: jpgBgRef.current,
        showPopOutGuide: mode === 'popout-add' || mode === 'popout-remove',
        showCutoutOverlay: showMaskRef.current,
        interactiveProxy: proxy,
        liveBrushDirty: modeRef.current === 'brush',
        liveBrushSeq: liveBrushSeqRef.current,
        compareOriginal: compareRef.current,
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
    // Clear live override once React catches up with new config props (unless actively dragging)
    if (modeRef.current === 'none' && !wheelCommitTimerRef.current) {
      liveOverrideRef.current = null;
    }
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
    comparingOriginal,
    drawNow,
  ]);

  // Pointer interaction state
  const modeRef = useRef<'none' | 'pan-view' | 'move-img' | 'drag-text' | 'drag-badge' | 'brush'>(
    'none'
  );
  const panStartRef = useRef({ cx: 0, cy: 0, px: 0, py: 0, curX: 0, curY: 0 });
  const imgDragRef = useRef({ cx: 0, cy: 0, tx: 0, ty: 0, rectW: 1, rectH: 1 });
  const textDragRef = useRef({ id: '', cx: 0, cy: 0, lx: 0, ly: 0, rectW: 1, rectH: 1 });
  const badgeDragRef = useRef({ cx: 0, cy: 0, bx: 0, by: 0, rectW: 1, rectH: 1 });
  const lastBrushRef = useRef<{ x: number; y: number } | null>(null);
  const brushKindRef = useRef<'cutout' | 'popout' | 'fx'>('cutout');

  const getCanvasPoint = (e: React.PointerEvent, useCachedRect = false) => {
    const canvas = canvasRef.current!;
    const rect =
      useCachedRect && cachedRectsRef.current.canvas
        ? cachedRectsRef.current.canvas
        : canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * renderW,
      y: ((e.clientY - rect.top) / rect.height) * renderH,
      rect,
    };
  };

  const canvasToSubjectSpacePoint = (
    cx: number,
    cy: number,
    targetW: number,
    targetH: number
  ): { x: number; y: number } | null => {
    const { subjectImg } = assetsRef.current;
    if (!subjectImg) return null;
    const activeCfg = liveOverrideRef.current ?? configRef.current;

    const { centerX, centerY, drawW, drawH } = getSubjectDrawBox(
      subjectImg.naturalWidth,
      subjectImg.naturalHeight,
      renderW,
      renderH,
      activeCfg.transform
    );

    const dx = cx - centerX;
    const dy = cy - centerY;
    const rad = (-activeCfg.transform.rotation * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    let lx = dx * cos - dy * sin;
    let ly = dx * sin + dy * cos;

    if (activeCfg.transform.flipH) lx = -lx;
    if (activeCfg.transform.flipV) ly = -ly;

    return {
      x: ((lx + drawW / 2) / drawW) * targetW,
      y: ((ly + drawH / 2) / drawH) * targetH,
    };
  };

  const canvasToMaskPoint = (cx: number, cy: number): { x: number; y: number } | null => {
    const { cutoutMaskCanvas } = assetsRef.current;
    if (!cutoutMaskCanvas) return null;
    return canvasToSubjectSpacePoint(cx, cy, cutoutMaskCanvas.width, cutoutMaskCanvas.height);
  };

  // Hit-test badge or text layers in move mode so user can drag them directly on the canvas!
  const hitTestOverlay = (
    ptX: number,
    ptY: number
  ): { kind: 'badge' } | { kind: 'text'; id: string; x: number; y: number } | null => {
    const cfg = configRef.current;
    const minDim = Math.min(renderW, renderH);
    const scaleFactor = minDim / 512;

    // 1. Check Corner Badge first (usually small & on top)
    if (cfg.badge?.enabled && cfg.badge.opacity > 0.01) {
      const bx = renderW * 0.5 + cfg.badge.x * renderW;
      const by = renderH * 0.5 + cfg.badge.y * renderH;
      const hitR = Math.max(18, minDim * cfg.badge.size * 0.58);
      if (Math.hypot(ptX - bx, ptY - by) <= hitR) {
        return { kind: 'badge' };
      }
    }

    // 2. Check Text Layers (topmost first)
    for (let i = cfg.textLayers.length - 1; i >= 0; i--) {
      const layer = cfg.textLayers[i];
      if (!layer.text.trim()) continue;
      const tx = renderW * 0.5 + layer.x * renderW;
      const ty = renderH * 0.5 + layer.y * renderH;
      const lines = layer.text.split('\n');
      const maxChars = Math.max(...lines.map((l) => l.length), 1);
      const fontPx = Math.max(14, layer.fontSize * scaleFactor);
      const hitW = Math.max(fontPx * 1.4, maxChars * fontPx * 0.65);
      const hitH = Math.max(fontPx * 1.15, lines.length * fontPx * 1.25);
      if (Math.abs(ptX - tx) <= hitW * 0.55 && Math.abs(ptY - ty) <= hitH * 0.58) {
        return { kind: 'text', id: layer.id, x: layer.x, y: layer.y };
      }
    }

    return null;
  };

  // Direct zero-React-overhead brush stroke painter
  const applyBrushImperative = (
    fromX: number,
    fromY: number,
    toX: number,
    toY: number,
    isFirstPoint = false
  ) => {
    const mode = toolModeRef.current;
    const stageScale = Math.min(renderW, renderH) / 512;
    const bSize = brushSizeRef.current * stageScale;
    const bHard = brushHardnessRef.current;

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
      const radiusMask = Math.max(1.5, bSize * (mask.width / Math.max(1, drawW)));
      paintMaskStrokeFast(
        mask,
        fromX,
        fromY,
        toX,
        toY,
        radiusMask,
        bHard,
        mode === 'cutout-erase' ? 'erase' : 'restore'
      );
      brushKindRef.current = 'cutout';
      liveBrushSeqRef.current++;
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
        Math.max(1.5, bSize * sx),
        bHard,
        mode === 'popout-add' ? 'restore' : 'erase'
      );
      brushKindRef.current = 'popout';
      liveBrushSeqRef.current++;
      scheduleDraw(true);
    } else if (isFxTool(mode)) {
      const subj = assetsRef.current.subjectImg;
      if (!subj) return;
      const fxCanvases = onEnsureFxCanvases();
      assetsRef.current = {
        ...assetsRef.current,
        fxGlowCanvas: fxCanvases.glow,
        fxShadeCanvas: fxCanvases.shade,
        fxTintCanvas: fxCanvases.tint,
        fxSatCanvas: fxCanvases.sat,
      };
      const { drawW } = getSubjectDrawBox(
        subj.naturalWidth,
        subj.naturalHeight,
        renderW,
        renderH,
        configRef.current.transform
      );
      const fx = fxBrushRef.current;
      const radiusFx = Math.max(2, fx.size * stageScale * (fxCanvases.glow.width / Math.max(1, drawW)));
      paintFxStroke(
        fxCanvases,
        fromX,
        fromY,
        toX,
        toY,
        radiusFx,
        mode,
        fx.color,
        fx.intensity,
        isFirstPoint
      );
      brushKindRef.current = 'fx';
      liveBrushSeqRef.current++;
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
    const fxMode = isFxTool(mode);
    if (!isAnyBrushTool(mode) || spaceDown) {
      el.style.opacity = '0';
      return;
    }
    const cRect =
      modeRef.current !== 'none' && cachedRectsRef.current.canvas
        ? cachedRectsRef.current.canvas
        : canvas.getBoundingClientRect();
    // Hide cursor ring cleanly if pointer is outside the actual artwork canvas area
    if (
      clientX < cRect.left - 8 ||
      clientX > cRect.right + 8 ||
      clientY < cRect.top - 8 ||
      clientY > cRect.bottom + 8
    ) {
      el.style.opacity = '0';
      return;
    }
    const sRect =
      modeRef.current !== 'none' && cachedRectsRef.current.stage
        ? cachedRectsRef.current.stage
        : stage.getBoundingClientRect();
    const activeRadius = fxMode ? fxBrushRef.current.size : brushSizeRef.current;
    const stageScale = Math.min(renderW, renderH) / 512;
    const r = Math.max(3, ((activeRadius * stageScale) / renderW) * cRect.width);
    const x = clientX - sRect.left - r;
    const y = clientY - sRect.top - r;
    el.style.opacity = '1';
    el.style.width = `${r * 2}px`;
    el.style.height = `${r * 2}px`;
    el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    el.style.borderColor =
      mode === 'cutout-erase' || mode === 'popout-remove' || mode === 'fx-erase'
        ? '#f87171'
        : mode === 'popout-add'
        ? '#38bdf8'
        : mode === 'fx-glow' ||
          mode === 'fx-sparkle' ||
          mode === 'fx-tint' ||
          mode === 'fx-smoke' ||
          mode === 'fx-ember'
        ? fxBrushRef.current.color
        : mode === 'fx-dodge'
        ? '#fff3d1'
        : mode === 'fx-saturate'
        ? '#fb7185'
        : mode === 'fx-burn'
        ? '#a78bfa'
        : '#4ade80';
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button === 1 || spaceDown) {
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      modeRef.current = 'pan-view';
      panStartRef.current = {
        cx: e.clientX,
        cy: e.clientY,
        px: panRef.current.x,
        py: panRef.current.y,
        curX: panRef.current.x,
        curY: panRef.current.y,
      };
      return;
    }

    if (e.button !== 0 || !canvasRef.current) return;
    const pt = getCanvasPoint(e, false);
    // Snapshot DOM rects once on pointerdown -> ZERO layout reflow during drag or 1000Hz brushing!
    cachedRectsRef.current = {
      canvas: pt.rect,
      stage: stageRef.current ? stageRef.current.getBoundingClientRect() : null,
    };

    if (toolMode === 'move') {
      // Allow dragging Badge or Text directly on canvas (even without subject image!)
      const hit = hitTestOverlay(pt.x, pt.y);
      if (hit?.kind === 'badge') {
        e.currentTarget.setPointerCapture(e.pointerId);
        modeRef.current = 'drag-badge';
        badgeDragRef.current = {
          cx: e.clientX,
          cy: e.clientY,
          bx: configRef.current.badge.x,
          by: configRef.current.badge.y,
          rectW: pt.rect.width,
          rectH: pt.rect.height,
        };
        liveOverrideRef.current = {
          ...configRef.current,
          badge: { ...configRef.current.badge },
        };
        return;
      }
      if (hit?.kind === 'text') {
        e.currentTarget.setPointerCapture(e.pointerId);
        onSelectText(hit.id);
        modeRef.current = 'drag-text';
        textDragRef.current = {
          id: hit.id,
          cx: e.clientX,
          cy: e.clientY,
          lx: hit.x,
          ly: hit.y,
          rectW: pt.rect.width,
          rectH: pt.rect.height,
        };
        liveOverrideRef.current = {
          ...configRef.current,
          textLayers: configRef.current.textLayers.map((l) => ({ ...l })),
        };
        return;
      }

      if (!assetsRef.current.subjectImg) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      modeRef.current = 'move-img';
      imgDragRef.current = {
        cx: e.clientX,
        cy: e.clientY,
        tx: configRef.current.transform.x,
        ty: configRef.current.transform.y,
        rectW: pt.rect.width,
        rectH: pt.rect.height,
      };
      liveOverrideRef.current = {
        ...configRef.current,
        transform: { ...configRef.current.transform },
      };
      return;
    }

    if (!assetsRef.current.subjectImg) return;
    e.currentTarget.setPointerCapture(e.pointerId);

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
      applyBrushImperative(mpt.x, mpt.y, mpt.x, mpt.y, true);
      return;
    }

    if (toolMode === 'popout-add' || toolMode === 'popout-remove') {
      modeRef.current = 'brush';
      lastBrushRef.current = { x: pt.x, y: pt.y };
      applyBrushImperative(pt.x, pt.y, pt.x, pt.y, true);
      return;
    }

    if (isFxTool(toolMode)) {
      const { glow } = onEnsureFxCanvases();
      const fxPt = canvasToSubjectSpacePoint(pt.x, pt.y, glow.width, glow.height);
      if (!fxPt) return;
      modeRef.current = 'brush';
      lastBrushRef.current = fxPt;
      applyBrushImperative(fxPt.x, fxPt.y, fxPt.x, fxPt.y, true);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    updateCursorDom(e.clientX, e.clientY);
    if (modeRef.current === 'none') return;

    if (modeRef.current === 'pan-view') {
      // Pure DOM transform update -> ZERO React re-renders during pan!
      const nx = panStartRef.current.px + (e.clientX - panStartRef.current.cx);
      const ny = panStartRef.current.py + (e.clientY - panStartRef.current.cy);
      panStartRef.current.curX = nx;
      panStartRef.current.curY = ny;
      if (zoomWrapRef.current) {
        zoomWrapRef.current.style.transform = `translate3d(${nx}px, ${ny}px, 0) scale(${viewZoomRef.current})`;
      }
      return;
    }

    if (modeRef.current === 'move-img' && liveOverrideRef.current) {
      const d = imgDragRef.current;
      const dx = (e.clientX - d.cx) / d.rectW;
      const dy = (e.clientY - d.cy) / d.rectH;
      liveOverrideRef.current.transform.x = Math.max(-1.2, Math.min(1.2, d.tx + dx));
      liveOverrideRef.current.transform.y = Math.max(-1.2, Math.min(1.2, d.ty + dy));
      scheduleDraw(true);
      return;
    }

    if (modeRef.current === 'drag-text' && liveOverrideRef.current) {
      const d = textDragRef.current;
      const dx = (e.clientX - d.cx) / d.rectW;
      const dy = (e.clientY - d.cy) / d.rectH;
      const target = liveOverrideRef.current.textLayers.find((l) => l.id === d.id);
      if (target) {
        target.x = Math.max(-0.48, Math.min(0.48, d.lx + dx));
        target.y = Math.max(-0.48, Math.min(0.48, d.ly + dy));
        scheduleDraw(true);
      }
      return;
    }

    if (modeRef.current === 'drag-badge' && liveOverrideRef.current) {
      const d = badgeDragRef.current;
      const dx = (e.clientX - d.cx) / d.rectW;
      const dy = (e.clientY - d.cy) / d.rectH;
      liveOverrideRef.current.badge.x = Math.max(-0.48, Math.min(0.48, d.bx + dx));
      liveOverrideRef.current.badge.y = Math.max(-0.48, Math.min(0.48, d.by + dy));
      scheduleDraw(true);
      return;
    }

    if (modeRef.current === 'brush' && canvasRef.current) {
      const pt = getCanvasPoint(e, true);
      if (toolMode === 'cutout-erase' || toolMode === 'cutout-restore') {
        const mpt = canvasToMaskPoint(pt.x, pt.y);
        if (!mpt || !lastBrushRef.current) return;
        applyBrushImperative(lastBrushRef.current.x, lastBrushRef.current.y, mpt.x, mpt.y, false);
        lastBrushRef.current = mpt;
      } else if (toolMode === 'popout-add' || toolMode === 'popout-remove') {
        if (!lastBrushRef.current) return;
        applyBrushImperative(lastBrushRef.current.x, lastBrushRef.current.y, pt.x, pt.y, false);
        lastBrushRef.current = { x: pt.x, y: pt.y };
      } else if (isFxTool(toolMode)) {
        const glow = assetsRef.current.fxGlowCanvas;
        if (!glow || !lastBrushRef.current) return;
        const fxPt = canvasToSubjectSpacePoint(pt.x, pt.y, glow.width, glow.height);
        if (!fxPt) return;
        applyBrushImperative(lastBrushRef.current.x, lastBrushRef.current.y, fxPt.x, fxPt.y, false);
        lastBrushRef.current = fxPt;
      }
    }
  };

  const handlePointerUp = () => {
    const prev = modeRef.current;
    modeRef.current = 'none';
    cachedRectsRef.current = { canvas: null, stage: null };

    if (prev === 'pan-view') {
      setPan({ x: panStartRef.current.curX, y: panStartRef.current.curY });
      return;
    }

    if (prev === 'move-img' && liveOverrideRef.current) {
      const { x, y } = liveOverrideRef.current.transform;
      drawNow(false);
      liveOverrideRef.current = null;
      onChangeTransform({ x: Number(x.toFixed(4)), y: Number(y.toFixed(4)) });
      onCommitHistory();
    } else if (prev === 'drag-text' && liveOverrideRef.current) {
      const target = liveOverrideRef.current.textLayers.find(
        (l) => l.id === textDragRef.current.id
      );
      drawNow(false);
      liveOverrideRef.current = null;
      if (target) {
        onUpdateText(target.id, {
          x: Number(target.x.toFixed(3)),
          y: Number(target.y.toFixed(3)),
        });
        onCommitHistory();
      }
    } else if (prev === 'drag-badge' && liveOverrideRef.current) {
      const { x, y } = liveOverrideRef.current.badge;
      drawNow(false);
      liveOverrideRef.current = null;
      onChangeBadge({ x: Number(x.toFixed(3)), y: Number(y.toFixed(3)) });
      onCommitHistory();
    } else if (prev === 'brush') {
      lastBrushRef.current = null;
      drawNow(false);
      onBrushStrokeEnd(brushKindRef.current);
    }
  };

  const onChangeTransformRef = useRef(onChangeTransform);
  onChangeTransformRef.current = onChangeTransform;

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const onNativeWheel = (e: WheelEvent) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.12 : 0.89;
      if (toolModeRef.current !== 'move' || e.ctrlKey || e.metaKey) {
        // Zero-React-render imperative viewport zoom -> silky 120fps CSS GPU transform!
        const next = Math.max(0.5, Math.min(5.0, Number((viewZoomRef.current * factor).toFixed(2))));
        viewZoomRef.current = next;
        if (next <= 1.01) {
          panRef.current = { x: 0, y: 0 };
        }
        if (zoomWrapRef.current) {
          zoomWrapRef.current.style.transform = `translate3d(${panRef.current.x}px, ${panRef.current.y}px, 0) scale(${next})`;
        }
        if (zoomLabelRef.current) {
          zoomLabelRef.current.textContent = `${Math.round(next * 100)}%`;
        }
        cachedRectsRef.current = { canvas: null, stage: null };
        if (viewZoomCommitTimerRef.current) window.clearTimeout(viewZoomCommitTimerRef.current);
        viewZoomCommitTimerRef.current = window.setTimeout(() => {
          viewZoomCommitTimerRef.current = null;
          const z = viewZoomRef.current;
          setViewZoom(z);
          if (z <= 1.01) setPan({ x: 0, y: 0 });
        }, 90);
        return;
      }
      if (!assetsRef.current.subjectImg) return;

      // Zero-lag imperative wheel scale -> debounced React commit!
      const baseCfg = liveOverrideRef.current ?? {
        ...configRef.current,
        transform: { ...configRef.current.transform },
      };
      const nextScale = Math.max(
        0.2,
        Math.min(4.0, baseCfg.transform.scale * (e.deltaY < 0 ? 1.06 : 0.94))
      );
      baseCfg.transform.scale = Number(nextScale.toFixed(3));
      liveOverrideRef.current = baseCfg;
      scheduleDraw(true);

      if (wheelCommitTimerRef.current) window.clearTimeout(wheelCommitTimerRef.current);
      wheelCommitTimerRef.current = window.setTimeout(() => {
        wheelCommitTimerRef.current = null;
        const finalScale = liveOverrideRef.current?.transform.scale;
        drawNow(false);
        liveOverrideRef.current = null;
        if (typeof finalScale === 'number') {
          onChangeTransformRef.current({ scale: finalScale });
        }
      }, 110);
    };

    el.addEventListener('wheel', onNativeWheel, { passive: false });
    return () => el.removeEventListener('wheel', onNativeWheel);
  }, [drawNow, scheduleDraw]);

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
      : toolMode === 'fx-glow'
      ? t.stage.banners.fxGlow
      : toolMode === 'fx-sparkle'
      ? t.stage.banners.fxSparkle
      : toolMode === 'fx-dodge'
      ? t.stage.banners.fxDodge
      : toolMode === 'fx-burn'
      ? t.stage.banners.fxBurn
      : toolMode === 'fx-tint'
      ? t.stage.banners.fxTint
      : toolMode === 'fx-saturate'
      ? t.stage.banners.fxSaturate
      : toolMode === 'fx-smoke'
      ? t.stage.banners.fxSmoke
      : toolMode === 'fx-ember'
      ? t.stage.banners.fxEmber
      : toolMode === 'fx-erase'
      ? t.stage.banners.fxErase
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

  const showInlineBrushSize = isAnyBrushTool(toolMode);
  const inlineBrushVal = isFxTool(toolMode) ? fxBrush.size : brushSize;
  const inlineBrushMax = isFxTool(toolMode) ? 64 : 90;

  return (
    <div
      ref={stageRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={() => {
        hideCursor();
        handlePointerUp();
      }}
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
      {/* Active Tool Pill (placed cleanly above bottom toolbar -> never collides with top controls at any width!) */}
      {bannerText && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          onPointerEnter={hideCursor}
          onPointerMove={(e) => {
            e.stopPropagation();
            hideCursor();
          }}
          className="absolute bottom-14 z-20 flex items-center gap-2 px-2.5 py-1 rounded-full bg-[#18181f]/95 border border-[#32323f] text-[11px] text-[#e0e0e8] shadow-xl backdrop-blur cursor-default"
        >
          <span>{bannerText}</span>
          <button
            type="button"
            onClick={() => onSetToolMode('move')}
            className="shrink-0 px-2 py-0.5 rounded-full bg-[#2a2a36] hover:bg-[#383848] text-white text-[10px] font-medium cursor-pointer"
          >
            {t.stage.doneTool}
          </button>
        </div>
      )}

      {/* Top-right Backdrop Switcher */}
      <div
        onPointerDown={(e) => e.stopPropagation()}
        onPointerEnter={hideCursor}
        onPointerMove={(e) => {
          e.stopPropagation();
          hideCursor();
        }}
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
        ref={zoomWrapRef}
        style={{
          transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${viewZoom})`,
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

      {/* Bottom Floating Stage Bar (with inline brush-size slider & clean cursor auto-hide!) */}
      <div
        onPointerDown={(e) => e.stopPropagation()}
        onPointerEnter={hideCursor}
        onPointerMove={(e) => {
          e.stopPropagation();
          hideCursor();
        }}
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
        <button
          type="button"
          title={t.adjust.fxBrushTitle}
          onClick={() => onSetToolMode(isFxTool(toolMode) ? 'move' : fxBrush.mode)}
          className={`p-1.5 rounded-full cursor-pointer ${
            isFxTool(toolMode) ? 'bg-[#38bdf8] text-[#08131d]' : 'text-[#9e9eae] hover:text-white'
          }`}
        >
          <WandSparkles className="w-3.5 h-3.5" />
        </button>

        {/* Inline Brush Size Control right on the toolbar! */}
        {showInlineBrushSize && (
          <>
            <div className="w-px h-4 bg-[#2c2c36] mx-1" />
            <div
              className="flex items-center gap-1.5 px-1"
              title={t.cutout.brushSize}
            >
              <span
                className="inline-block rounded-full border border-[#d4d4dc]/80 shrink-0"
                style={{
                  width: `${Math.max(6, Math.min(13, 5 + inlineBrushVal * 0.1))}px`,
                  height: `${Math.max(6, Math.min(13, 5 + inlineBrushVal * 0.1))}px`,
                }}
              />
              <input
                type="range"
                aria-label={t.cutout.brushSize}
                className="studio-slider w-20 block"
                min={3}
                max={inlineBrushMax}
                step={1}
                value={inlineBrushVal}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  if (isFxTool(toolMode)) onChangeFxBrush({ size: v });
                  else onSetBrushSize(v);
                }}
              />
              <span className="font-mono text-[10px] text-[#c8c8d4] min-w-[26px] text-right">
                {inlineBrushVal}px
              </span>
            </div>
          </>
        )}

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
          ref={zoomLabelRef}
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
          <span className="hidden lg:flex items-center gap-1 text-[10px] text-[#848494] px-1.5 border-l border-[#2c2c36]">
            <Hand className="w-3 h-3" /> {t.stage.spaceHint}
          </span>
        )}

        <div className="w-px h-4 bg-[#2c2c36] mx-1" />

        {assets.subjectImg && (
          <button
            type="button"
            title={t.stage.compareOriginal}
            onPointerDown={() => setComparingOriginal(true)}
            onPointerUp={() => setComparingOriginal(false)}
            onPointerLeave={() => setComparingOriginal(false)}
            onPointerCancel={() => setComparingOriginal(false)}
            className={`p-1.5 rounded-full cursor-pointer transition-colors ${
              comparingOriginal
                ? 'bg-[#d99b38] text-[#111115]'
                : 'text-[#9e9eae] hover:text-white'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
          </button>
        )}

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
