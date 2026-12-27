import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Frame,
  CircleDot,
  Scissors,
  SunMoon,
  Palette,
  SlidersHorizontal,
  Type,
  Undo2,
  Redo2,
  Download,
  Package,
  Upload,
  Loader2,
} from 'lucide-react';
import {
  AspectPresetId,
  BackgroundConfig,
  BadgeConfig,
  BorderConfig,
  BorderPresetId,
  BrushEdgeConfig,
  CanvasFrameConfig,
  CanvasSizeConfig,
  CanvasToolMode,
  DEFAULT_ADJUSTMENTS,
  DEFAULT_BACKGROUND,
  DEFAULT_BADGE,
  DEFAULT_BORDER,
  DEFAULT_BRUSH_EDGE,
  DEFAULT_CANVAS,
  DEFAULT_CANVAS_FRAME,
  DEFAULT_EXPORT,
  DEFAULT_FX_BRUSH,
  DEFAULT_PARTICLES,
  DEFAULT_POPOUT,
  DEFAULT_SHADOW,
  DEFAULT_SUBJECT_EDGE,
  DEFAULT_TRANSFORM,
  ExportConfig,
  ExportFormat,
  FilterPresetId,
  FxBrushConfig,
  ImageAdjustments,
  ImageTransform,
  Language,
  ParticleConfig,
  PopOutConfig,
  PreviewBackdrop,
  RecentToken,
  SavedPreset,
  ShadowConfig,
  ShadowPresetId,
  SubjectEdgeConfig,
  TextLayer,
  TokenProjectConfig,
} from './types';
import { TRANSLATIONS } from './i18n';
import { onOfficialFramesLoaded } from './engine/borders';
import {
  exportTokenToBlob,
  FILTER_PRESETS,
  RenderAssets,
  SHADOW_PRESETS,
} from './engine/compositor';
import {
  cloneCanvas,
  createEmptyMaskCanvas,
  createFullMaskCanvas,
  detectImageHasTransparency,
  getMaskDimensions,
  magicWandErase,
  removeBackgroundAI,
  removeBackgroundAutoLocal,
} from './engine/cutout';
import { aiUpscale2x, UpscaleQuality } from './engine/aiUpscale';
import {
  blobToCanvas,
  blobToImage,
  canvasToBlob,
  clearAllProjectSnapshots,
  deleteProjectSnapshot,
  imageToBlob,
  listProjectSummaries,
  loadProjectSnapshot,
  makeThumbnailDataUrl,
  saveProjectSnapshot,
} from './engine/projectStore';
import { CanvasPanel } from './components/panels/CanvasPanel';
import { BorderPanel } from './components/panels/BorderPanel';
import { CutoutPopOutPanel } from './components/panels/CutoutPopOutPanel';
import { ShadowPanel } from './components/panels/ShadowPanel';
import { BackgroundPanel } from './components/panels/BackgroundPanel';
import { AdjustPanel } from './components/panels/AdjustPanel';
import { TextPanel } from './components/panels/TextPanel';
import { WorkspaceCanvas } from './components/WorkspaceCanvas';
import { PreviewSidebar } from './components/PreviewSidebar';
import { BatchModal } from './components/BatchModal';

type InspectorTab = 'canvas' | 'border' | 'cutout' | 'shadow' | 'background' | 'adjust' | 'text';

interface HistoryEntry {
  config: TokenProjectConfig;
  cutoutMask: HTMLCanvasElement | null;
  popOutMask: HTMLCanvasElement | null;
  fxGlow: HTMLCanvasElement | null;
  fxShade: HTMLCanvasElement | null;
  fxTint: HTMLCanvasElement | null;
  fxSat: HTMLCanvasElement | null;
}

const STORAGE_EXPORT_KEY = 'tabletop_studio_export_v4';
const STORAGE_PRESETS_KEY = 'tabletop_studio_presets_v4';
const STORAGE_LANG_KEY = 'tabletop_studio_lang_v4';

function loadStored<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return typeof fallback === 'object' && fallback !== null && !Array.isArray(fallback)
      ? { ...fallback, ...parsed }
      : parsed;
  } catch {
    return fallback;
  }
}

function createInitialConfig(): TokenProjectConfig {
  return {
    canvas: { ...DEFAULT_CANVAS },
    canvasFrame: { ...DEFAULT_CANVAS_FRAME },
    border: { ...DEFAULT_BORDER },
    brushEdge: { ...DEFAULT_BRUSH_EDGE },
    shadow: { ...DEFAULT_SHADOW },
    background: { ...DEFAULT_BACKGROUND },
    adjustments: { ...DEFAULT_ADJUSTMENTS },
    particles: { ...DEFAULT_PARTICLES },
    transform: { ...DEFAULT_TRANSFORM },
    subjectEdge: { ...DEFAULT_SUBJECT_EDGE },
    popOut: { ...DEFAULT_POPOUT },
    textLayers: [],
    badge: { ...DEFAULT_BADGE },
  };
}

export default function App() {
  const [lang, setLang] = useState<Language>(() => loadStored<Language>(STORAGE_LANG_KEY, 'zh'));
  const t = TRANSLATIONS[lang];

  const [activeTab, setActiveTab] = useState<InspectorTab>('border');
  const [config, setConfig] = useState<TokenProjectConfig>(createInitialConfig);
  const [exportConfig, setExportConfig] = useState<ExportConfig>(() =>
    loadStored(STORAGE_EXPORT_KEY, DEFAULT_EXPORT)
  );
  const [savedPresets, setSavedPresets] = useState<SavedPreset[]>(() =>
    loadStored(STORAGE_PRESETS_KEY, [])
  );
  const [recentTokens, setRecentTokens] = useState<RecentToken[]>([]);
  const [backdrop, setBackdrop] = useState<PreviewBackdrop>('checker');
  const [toolMode, setToolMode] = useState<CanvasToolMode>('move');
  const [selectedTextId, setSelectedTextId] = useState<string | null>(null);
  const [batchOpen, setBatchOpen] = useState(false);

  const [brushSize, setBrushSize] = useState(22);
  const [brushHardness, setBrushHardness] = useState(0.65);
  const [fxBrush, setFxBrush] = useState<FxBrushConfig>({ ...DEFAULT_FX_BRUSH });
  const [wandTolerance, setWandTolerance] = useState(34);
  const [wandContiguous, setWandContiguous] = useState(true);
  const [showMaskOverlay, setShowMaskOverlay] = useState(false);

  const [interactiveProxy, setInteractiveProxy] = useState(false);
  const proxyTimerRef = useRef<number | null>(null);
  const startInteractive = useCallback(() => {
    if (proxyTimerRef.current) window.clearTimeout(proxyTimerRef.current);
    setInteractiveProxy(true);
  }, []);
  const endInteractive = useCallback(() => {
    if (proxyTimerRef.current) window.clearTimeout(proxyTimerRef.current);
    proxyTimerRef.current = window.setTimeout(() => setInteractiveProxy(false), 90);
  }, []);

  const [aiProgress, setAiProgress] = useState<{ label: string; percent: number } | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [upscaleProgress, setUpscaleProgress] = useState<{ percent: number; stage: string } | null>(
    null
  );
  const [upscaleError, setUpscaleError] = useState<string | null>(null);
  const [upscaledCount, setUpscaledCount] = useState(0);
  const [upscalingBorder, setUpscalingBorder] = useState(false);
  const [imageHasAlpha, setImageHasAlpha] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [subjectImg, setSubjectImg] = useState<HTMLImageElement | null>(null);
  const [subjectVersion, setSubjectVersion] = useState(0);
  const [maskVersion, setMaskVersion] = useState(0);
  const [fxVersion, setFxVersion] = useState(0);
  const [hasFxStrokes, setHasFxStrokes] = useState(false);
  const [customBorderImg, setCustomBorderImg] = useState<HTMLImageElement | null>(null);
  const [customMaskImg, setCustomMaskImg] = useState<HTMLImageElement | null>(null);
  const [customBgImg, setCustomBgImg] = useState<HTMLImageElement | null>(null);
  const [customBadgeImg, setCustomBadgeImg] = useState<HTMLImageElement | null>(null);

  const cutoutMaskRef = useRef<HTMLCanvasElement | null>(null);
  const popOutMaskRef = useRef<HTMLCanvasElement | null>(null);
  const fxGlowRef = useRef<HTMLCanvasElement | null>(null);
  const fxShadeRef = useRef<HTMLCanvasElement | null>(null);
  const fxTintRef = useRef<HTMLCanvasElement | null>(null);
  const fxSatRef = useRef<HTMLCanvasElement | null>(null);
  const [renderVersion, setRenderVersion] = useState(0);

  const historyRef = useRef<HistoryEntry[]>([]);
  const historyIndexRef = useRef<number>(-1);
  const [historyMeta, setHistoryMeta] = useState({ canUndo: false, canRedo: false });
  const fileInputRef = useRef<HTMLInputElement>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 2400);
  }, []);

  useEffect(() => onOfficialFramesLoaded(() => setRenderVersion((v) => v + 1)), []);

  // Load persisted editable recent projects from IndexedDB on startup
  useEffect(() => {
    listProjectSummaries().then((items) => {
      if (items.length > 0) setRecentTokens(items);
    });
  }, []);

  // CRITICAL FIX FOR CHINESE FONTS ON CANVAS:
  // Actively trigger document.fonts.load() with the exact Chinese characters & selected fontFamily
  // so Google Fonts downloads the exact Traditional Chinese unicode-range .woff2 chunks and redraws Canvas!
  useEffect(() => {
    if (!document.fonts || config.textLayers.length === 0) return;
    let cancelled = false;
    const promises = config.textLayers.flatMap((layer) => {
      const sample = layer.text || '標題文字';
      const weight = layer.bold ? '700' : '400';
      return [
        document.fonts.load(`${weight} 48px "${layer.fontFamily}"`, sample),
        document.fonts.load(`400 48px "${layer.fontFamily}"`, sample),
      ];
    });
    Promise.allSettled(promises).then(() => {
      if (!cancelled) setRenderVersion((v) => v + 1);
    });
    return () => {
      cancelled = true;
    };
  }, [config.textLayers]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_LANG_KEY, JSON.stringify(lang));
    } catch {
      // ignore
    }
  }, [lang]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_EXPORT_KEY, JSON.stringify(exportConfig));
    } catch {
      // ignore
    }
  }, [exportConfig]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PRESETS_KEY, JSON.stringify(savedPresets));
    } catch {
      // ignore
    }
  }, [savedPresets]);

  const syncHistoryMeta = useCallback(() => {
    setHistoryMeta({
      canUndo: historyIndexRef.current > 0,
      canRedo: historyIndexRef.current < historyRef.current.length - 1,
    });
  }, []);

  const pushHistory = useCallback(
    (nextConfig: TokenProjectConfig) => {
      const entry: HistoryEntry = {
        config: JSON.parse(JSON.stringify(nextConfig)),
        cutoutMask: cutoutMaskRef.current ? cloneCanvas(cutoutMaskRef.current) : null,
        popOutMask: popOutMaskRef.current ? cloneCanvas(popOutMaskRef.current) : null,
        fxGlow: fxGlowRef.current ? cloneCanvas(fxGlowRef.current) : null,
        fxShade: fxShadeRef.current ? cloneCanvas(fxShadeRef.current) : null,
        fxTint: fxTintRef.current ? cloneCanvas(fxTintRef.current) : null,
        fxSat: fxSatRef.current ? cloneCanvas(fxSatRef.current) : null,
      };
      const sliced = historyRef.current.slice(0, historyIndexRef.current + 1);
      sliced.push(entry);
      if (sliced.length > 35) sliced.shift();
      historyRef.current = sliced;
      historyIndexRef.current = sliced.length - 1;
      syncHistoryMeta();
    },
    [syncHistoryMeta]
  );

  useEffect(() => {
    pushHistory(createInitialConfig());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleUndo = useCallback(() => {
    if (historyIndexRef.current <= 0) return;
    historyIndexRef.current -= 1;
    const entry = historyRef.current[historyIndexRef.current];
    setConfig(JSON.parse(JSON.stringify(entry.config)));
    cutoutMaskRef.current = entry.cutoutMask ? cloneCanvas(entry.cutoutMask) : null;
    popOutMaskRef.current = entry.popOutMask ? cloneCanvas(entry.popOutMask) : null;
    fxGlowRef.current = entry.fxGlow ? cloneCanvas(entry.fxGlow) : null;
    fxShadeRef.current = entry.fxShade ? cloneCanvas(entry.fxShade) : null;
    fxTintRef.current = entry.fxTint ? cloneCanvas(entry.fxTint) : null;
    fxSatRef.current = entry.fxSat ? cloneCanvas(entry.fxSat) : null;
    setHasFxStrokes(!!entry.fxGlow || !!entry.fxShade || !!entry.fxTint || !!entry.fxSat);
    setMaskVersion((v) => v + 1);
    setFxVersion((v) => v + 1);
    setRenderVersion((v) => v + 1);
    syncHistoryMeta();
  }, [syncHistoryMeta]);

  const handleRedo = useCallback(() => {
    if (historyIndexRef.current >= historyRef.current.length - 1) return;
    historyIndexRef.current += 1;
    const entry = historyRef.current[historyIndexRef.current];
    setConfig(JSON.parse(JSON.stringify(entry.config)));
    cutoutMaskRef.current = entry.cutoutMask ? cloneCanvas(entry.cutoutMask) : null;
    popOutMaskRef.current = entry.popOutMask ? cloneCanvas(entry.popOutMask) : null;
    fxGlowRef.current = entry.fxGlow ? cloneCanvas(entry.fxGlow) : null;
    fxShadeRef.current = entry.fxShade ? cloneCanvas(entry.fxShade) : null;
    fxTintRef.current = entry.fxTint ? cloneCanvas(entry.fxTint) : null;
    fxSatRef.current = entry.fxSat ? cloneCanvas(entry.fxSat) : null;
    setHasFxStrokes(!!entry.fxGlow || !!entry.fxShade || !!entry.fxTint || !!entry.fxSat);
    setMaskVersion((v) => v + 1);
    setFxVersion((v) => v + 1);
    setRenderVersion((v) => v + 1);
    syncHistoryMeta();
  }, [syncHistoryMeta]);

  const loadImageElement = (src: string): Promise<HTMLImageElement> =>
    new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });

  const handleLoadFile = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = async () => {
        if (typeof reader.result !== 'string') return;
        try {
          const img = await loadImageElement(reader.result);
          const dims = getMaskDimensions(img.naturalWidth, img.naturalHeight);
          cutoutMaskRef.current = createFullMaskCanvas(dims.width, dims.height);
          popOutMaskRef.current = createEmptyMaskCanvas(512, 512);
          fxGlowRef.current = null;
          fxShadeRef.current = null;
          fxTintRef.current = null;
          fxSatRef.current = null;
          setHasFxStrokes(false);
          setImageHasAlpha(detectImageHasTransparency(img));
          setSubjectImg(img);
          setSubjectVersion((v) => v + 1);
          setMaskVersion((v) => v + 1);
          setFxVersion((v) => v + 1);
          setUpscaledCount(0);
          setUpscaleError(null);
          setAiError(null);
          setToolMode('move');

          const cleanName = file.name.replace(/\.[^.]+$/, '') || 'asset';
          setExportConfig((prev) => ({ ...prev, filename: cleanName }));

          setConfig((prev) => {
            const next = { ...prev, transform: { ...DEFAULT_TRANSFORM } };
            setTimeout(() => pushHistory(next), 0);
            return next;
          });
          setRenderVersion((v) => v + 1);
          showToast(t.toasts.loaded);
        } catch (err) {
          console.error(err);
        }
      };
      reader.readAsDataURL(file);
    },
    [pushHistory, showToast, t.toasts.loaded]
  );

  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            handleLoadFile(file);
            return;
          }
        }
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      } else if (e.key === 'Escape') {
        setToolMode('move');
      } else if (e.key === '[') {
        setBrushSize((s) => Math.max(3, s - 3));
        setFxBrush((prev) => ({ ...prev, size: Math.max(3, prev.size - 2) }));
      } else if (e.key === ']') {
        setBrushSize((s) => Math.min(90, s + 3));
        setFxBrush((prev) => ({ ...prev, size: Math.min(64, prev.size + 2) }));
      }
    };

    window.addEventListener('paste', onPaste);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('paste', onPaste);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [handleLoadFile, handleRedo, handleUndo]);

  const handleSelectAspect = (aspect: AspectPresetId) => {
    const dims: Record<AspectPresetId, { width: number; height: number }> = {
      '1:1': { width: 512, height: 512 },
      '16:9': { width: 1280, height: 720 },
      '3:4': { width: 768, height: 1024 },
      '4:3': { width: 1024, height: 768 },
      '21:9': { width: 1470, height: 630 },
      custom: { width: config.canvas.width, height: config.canvas.height },
    };
    const nextSize = dims[aspect];
    setConfig((prev) => {
      const nextBorder =
        aspect !== '1:1' && prev.border.preset !== 'none'
          ? { ...prev.border, preset: 'none' as BorderPresetId }
          : prev.border;
      const next: TokenProjectConfig = {
        ...prev,
        canvas: { aspect, ...nextSize },
        border: nextBorder,
      };
      pushHistory(next);
      return next;
    });
  };

  const updateCanvasSize = (nextCanvas: CanvasSizeConfig) => {
    setConfig((prev) => ({ ...prev, canvas: nextCanvas }));
  };

  const handleMatchOriginalSize = () => {
    if (!subjectImg) return;
    const rawW = subjectImg.naturalWidth;
    const rawH = subjectImg.naturalHeight;
    const scale = Math.min(1, 4096 / Math.max(rawW, rawH));
    const w = Math.max(64, Math.round(rawW * scale));
    const h = Math.max(64, Math.round(rawH * scale));
    const isSq = Math.abs(w - h) <= 2;
    setConfig((prev) => {
      const nextBorder =
        !isSq && prev.border.preset !== 'none'
          ? { ...prev.border, preset: 'none' as BorderPresetId }
          : prev.border;
      const next: TokenProjectConfig = {
        ...prev,
        canvas: { aspect: isSq ? '1:1' : 'custom', width: w, height: h },
        border: nextBorder,
        transform: { ...DEFAULT_TRANSFORM },
      };
      pushHistory(next);
      return next;
    });
  };

  const updateCanvasFrame = (patch: Partial<CanvasFrameConfig>) => {
    setConfig((prev) => ({ ...prev, canvasFrame: { ...prev.canvasFrame, ...patch } }));
  };

  const updateBrushEdge = (patch: Partial<BrushEdgeConfig>) => {
    setConfig((prev) => ({ ...prev, brushEdge: { ...prev.brushEdge, ...patch } }));
  };

  const updateBorder = (patch: Partial<BorderConfig>) => {
    setConfig((prev) => ({ ...prev, border: { ...prev.border, ...patch } }));
  };

  const handleSelectBorderPreset = (presetId: BorderPresetId) => {
    setConfig((prev) => {
      const nextBorder: BorderConfig = {
        ...prev.border,
        preset: presetId,
        colorMode: 'original',
        tintStrength: 0.85,
        hueShift: 0,
        saturationBoost: 0,
        thickness: 1.0,
        innerOffset: 0,
      };
      const next = { ...prev, border: nextBorder };
      pushHistory(next);
      return next;
    });
  };

  const handleUploadCustomBorder = (file: File) => {
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result !== 'string') return;
      const img = await loadImageElement(reader.result);
      setCustomBorderImg(img);
      setConfig((prev) => {
        const next: TokenProjectConfig = {
          ...prev,
          border: {
            ...prev.border,
            preset: 'custom',
            colorMode: 'original',
            customInnerFrac: 0.92,
            innerOffset: 0,
          },
        };
        pushHistory(next);
        return next;
      });
      showToast(t.toasts.customBorderLoaded);
    };
    reader.readAsDataURL(file);
  };

  const handleApplyExtractedBorder = (ringImg: HTMLImageElement, innerFrac: number) => {
    setCustomBorderImg(ringImg);
    setConfig((prev) => {
      const next: TokenProjectConfig = {
        ...prev,
        border: {
          ...prev.border,
          preset: 'custom',
          colorMode: 'original',
          customInnerFrac: innerFrac,
          innerOffset: 0,
        },
      };
      pushHistory(next);
      return next;
    });
    setRenderVersion((v) => v + 1);
    showToast(t.toasts.extractedBorder);
  };

  const handleUpscaleCustomBorder = async () => {
    if (!customBorderImg || upscalingBorder) return;
    setUpscalingBorder(true);
    try {
      const upgraded = await aiUpscale2x(customBorderImg, 'standard');
      setCustomBorderImg(upgraded);
      setRenderVersion((v) => v + 1);
      showToast(t.toasts.upscaledBorder);
    } catch {
      showToast(t.adjust.aiFailed);
    } finally {
      setUpscalingBorder(false);
    }
  };

  const handleUploadCustomMask = (file: File) => {
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result !== 'string') return;
      const img = await loadImageElement(reader.result);
      setCustomMaskImg(img);
    };
    reader.readAsDataURL(file);
  };

  const handleUploadCustomBg = (file: File) => {
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result !== 'string') return;
      const img = await loadImageElement(reader.result);
      setCustomBgImg(img);
      setConfig((prev) => ({
        ...prev,
        background: { ...prev.background, mode: 'image' },
      }));
    };
    reader.readAsDataURL(file);
  };

  const updateShadow = (patch: Partial<ShadowConfig>) => {
    setConfig((prev) => ({ ...prev, shadow: { ...prev.shadow, ...patch } }));
  };

  const applyShadowPreset = (preset: ShadowPresetId) => {
    setConfig((prev) => {
      const next = { ...prev, shadow: { ...prev.shadow, ...SHADOW_PRESETS[preset] } };
      pushHistory(next);
      return next;
    });
  };

  const updateBackground = (patch: Partial<BackgroundConfig>) => {
    setConfig((prev) => ({ ...prev, background: { ...prev.background, ...patch } }));
  };

  const updateAdjustments = (patch: Partial<ImageAdjustments>) => {
    setConfig((prev) => ({ ...prev, adjustments: { ...prev.adjustments, ...patch } }));
  };

  const updateParticles = (patch: Partial<ParticleConfig>) => {
    setConfig((prev) => ({ ...prev, particles: { ...prev.particles, ...patch } }));
  };

  const updateFxBrush = (patch: Partial<FxBrushConfig>) => {
    setFxBrush((prev) => ({ ...prev, ...patch }));
  };

  const ensureFxCanvases = useCallback(() => {
    const dims = subjectImg
      ? getMaskDimensions(subjectImg.naturalWidth, subjectImg.naturalHeight)
      : { width: 512, height: 512 };
    if (!fxGlowRef.current) {
      fxGlowRef.current = createEmptyMaskCanvas(dims.width, dims.height);
    }
    if (!fxShadeRef.current) {
      fxShadeRef.current = createEmptyMaskCanvas(dims.width, dims.height);
    }
    if (!fxTintRef.current) {
      fxTintRef.current = createEmptyMaskCanvas(dims.width, dims.height);
    }
    if (!fxSatRef.current) {
      fxSatRef.current = createEmptyMaskCanvas(dims.width, dims.height);
    }
    return {
      glow: fxGlowRef.current,
      shade: fxShadeRef.current,
      tint: fxTintRef.current,
      sat: fxSatRef.current,
    };
  }, [subjectImg]);

  const handleClearFxLayer = useCallback(() => {
    fxGlowRef.current = null;
    fxShadeRef.current = null;
    fxTintRef.current = null;
    fxSatRef.current = null;
    setHasFxStrokes(false);
    setFxVersion((v) => v + 1);
    setRenderVersion((v) => v + 1);
    pushHistory(config);
    showToast(t.toasts.fxCleared);
  }, [config, pushHistory, showToast, t.toasts.fxCleared]);

  const applyFilterPreset = (preset: FilterPresetId) => {
    setConfig((prev) => {
      const next = {
        ...prev,
        adjustments: {
          ...prev.adjustments,
          ...FILTER_PRESETS[preset],
          filterPreset: preset,
        },
      };
      pushHistory(next);
      return next;
    });
  };

  const handleAiUpscale = async (quality: UpscaleQuality) => {
    if (!subjectImg || upscaleProgress) return;
    setUpscaleError(null);
    setUpscaleProgress({ percent: 2, stage: 'load' });
    try {
      const upgraded = await aiUpscale2x(subjectImg, quality, (percent, stage) =>
        setUpscaleProgress({ percent, stage })
      );
      setSubjectImg(upgraded);
      setSubjectVersion((v) => v + 1);
      setUpscaledCount((c) => c + 1);
      setRenderVersion((v) => v + 1);
      showToast(t.toasts.upscaled);
    } catch (err) {
      if (err instanceof Error && err.message === 'too-large') {
        setUpscaleError(t.adjust.aiTooLarge);
      } else {
        console.error(err);
        setUpscaleError(t.adjust.aiFailed);
      }
    } finally {
      setUpscaleProgress(null);
    }
  };

  const updateTransform = (patch: Partial<ImageTransform>) => {
    setConfig((prev) => ({ ...prev, transform: { ...prev.transform, ...patch } }));
  };

  const resetTransform = () => {
    setConfig((prev) => {
      const next = { ...prev, transform: { ...DEFAULT_TRANSFORM } };
      pushHistory(next);
      return next;
    });
  };

  const updateSubjectEdge = (patch: Partial<SubjectEdgeConfig>) => {
    setConfig((prev) => ({ ...prev, subjectEdge: { ...prev.subjectEdge, ...patch } }));
  };

  const updatePopOut = (patch: Partial<PopOutConfig>) => {
    setConfig((prev) => ({ ...prev, popOut: { ...prev.popOut, ...patch } }));
  };

  const handleEnablePopOutWithHeadroom = (enabled: boolean) => {
    setConfig((prev) => {
      const nextScale =
        enabled && prev.border.scale > 0.93
          ? 0.9
          : !enabled && prev.border.scale === 0.9
          ? 0.96
          : prev.border.scale;
      const next: TokenProjectConfig = {
        ...prev,
        border: { ...prev.border, scale: nextScale },
        popOut: { ...prev.popOut, enabled },
      };
      pushHistory(next);
      return next;
    });
  };

  const handleRunAiCutout = async () => {
    if (!subjectImg || !cutoutMaskRef.current) return;
    setAiError(null);
    try {
      const nextMask = await removeBackgroundAI(
        subjectImg,
        cutoutMaskRef.current.width,
        cutoutMaskRef.current.height,
        (label, percent) => setAiProgress({ label, percent })
      );
      cutoutMaskRef.current = nextMask;
      setImageHasAlpha(true);
      setMaskVersion((v) => v + 1);
      setRenderVersion((v) => v + 1);
      pushHistory(config);
      showToast(t.toasts.aiDone);
    } catch {
      setAiError(t.cutout.aiFallbackErr);
    } finally {
      setAiProgress(null);
    }
  };

  const handleRunFastAutoCutout = () => {
    if (!subjectImg || !cutoutMaskRef.current) return;
    const nextMask = removeBackgroundAutoLocal(
      subjectImg,
      cutoutMaskRef.current.width,
      cutoutMaskRef.current.height,
      wandTolerance,
      true
    );
    cutoutMaskRef.current = nextMask;
    setImageHasAlpha(true);
    setMaskVersion((v) => v + 1);
    setRenderVersion((v) => v + 1);
    pushHistory(config);
    showToast(t.toasts.fastDone);
  };

  const handleResetCutoutMask = () => {
    if (!cutoutMaskRef.current) return;
    cutoutMaskRef.current = createFullMaskCanvas(
      cutoutMaskRef.current.width,
      cutoutMaskRef.current.height
    );
    setMaskVersion((v) => v + 1);
    setRenderVersion((v) => v + 1);
    pushHistory(config);
  };

  const handleClearPopOutBrush = () => {
    popOutMaskRef.current = createEmptyMaskCanvas(512, 512);
    setRenderVersion((v) => v + 1);
    pushHistory(config);
  };

  const handleMagicWandClick = (maskX: number, maskY: number) => {
    if (!subjectImg || !cutoutMaskRef.current) return;
    magicWandErase(
      subjectImg,
      cutoutMaskRef.current,
      maskX,
      maskY,
      wandTolerance,
      wandContiguous,
      true
    );
    setImageHasAlpha(true);
    setMaskVersion((v) => v + 1);
    setRenderVersion((v) => v + 1);
    pushHistory(config);
  };

  const ensurePopOutMask = useCallback(() => {
    if (!popOutMaskRef.current) {
      popOutMaskRef.current = createEmptyMaskCanvas(512, 512);
    }
    return popOutMaskRef.current;
  }, []);

  const handleBrushStrokeEnd = useCallback(
    (kind: 'cutout' | 'popout' | 'fx') => {
      if (kind === 'cutout') {
        setImageHasAlpha(true);
        setMaskVersion((v) => v + 1);
      } else if (kind === 'fx') {
        setHasFxStrokes(true);
        setFxVersion((v) => v + 1);
      }
      setRenderVersion((v) => v + 1);
      pushHistory(config);
    },
    [config, pushHistory]
  );

  const handleAddText = (presetText = '1') => {
    const newLayer: TextLayer = {
      id: `txt_${Date.now()}`,
      text: presetText,
      x: 0,
      y: 0.3,
      fontSize: presetText.length > 2 ? 52 : 80,
      fontFamily: lang === 'zh' ? 'Noto Serif TC' : 'Cinzel',
      color: '#f5e4bc',
      strokeColor: '#121014',
      strokeWidth: 5,
      rotation: 0,
      curve: 0,
      bold: true,
      shadow: true,
    };
    setConfig((prev) => {
      const next = { ...prev, textLayers: [...prev.textLayers, newLayer] };
      pushHistory(next);
      return next;
    });
    setSelectedTextId(newLayer.id);
  };

  const handleUpdateText = (id: string, patch: Partial<TextLayer>) => {
    setConfig((prev) => ({
      ...prev,
      textLayers: prev.textLayers.map((l) => (l.id === id ? { ...l, ...patch } : l)),
    }));
  };

  const handleRemoveText = (id: string) => {
    setConfig((prev) => {
      const next = { ...prev, textLayers: prev.textLayers.filter((l) => l.id !== id) };
      pushHistory(next);
      return next;
    });
    if (selectedTextId === id) setSelectedTextId(null);
  };

  const updateBadge = (patch: Partial<BadgeConfig>) => {
    setConfig((prev) => ({ ...prev, badge: { ...prev.badge, ...patch } }));
  };

  const handleUploadBadgeIcon = (file: File) => {
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result !== 'string') return;
      const img = await loadImageElement(reader.result);
      setCustomBadgeImg(img);
      setConfig((prev) => ({
        ...prev,
        badge: { ...prev.badge, enabled: true, icon: 'custom' },
      }));
    };
    reader.readAsDataURL(file);
  };

  const assets: RenderAssets = useMemo(
    () => ({
      subjectImg,
      subjectVersion,
      maskVersion,
      fxVersion,
      cutoutMaskCanvas: cutoutMaskRef.current,
      popOutMaskCanvas: popOutMaskRef.current,
      fxGlowCanvas: fxGlowRef.current,
      fxShadeCanvas: fxShadeRef.current,
      fxTintCanvas: fxTintRef.current,
      fxSatCanvas: fxSatRef.current,
      customBorderImg,
      customMaskImg,
      customBgImg,
      customBadgeImg,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      subjectImg,
      subjectVersion,
      maskVersion,
      fxVersion,
      customBorderImg,
      customMaskImg,
      customBgImg,
      customBadgeImg,
      renderVersion,
    ]
  );

  const handleDownload = async () => {
    try {
      const { blob, dataUrl, extension } = await exportTokenToBlob(config, assets, exportConfig);
      const url = URL.createObjectURL(blob);
      const safeName = (exportConfig.filename.trim() || 'asset').replace(/[\\/:*?"<>|]/g, '_');
      const a = document.createElement('a');
      a.href = url;
      a.download = `${safeName}.${extension}`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);

      const snapshotId = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const now = Date.now();
      const thumb = (await makeThumbnailDataUrl(blob)) || dataUrl;

      setRecentTokens((prev) => [
        {
          id: snapshotId,
          name: safeName,
          dataUrl: thumb,
          format: exportConfig.format,
          width: config.canvas.width,
          height: config.canvas.height,
          timestamp: now,
          hasProjectSnapshot: true,
        },
        ...prev.slice(0, 17),
      ]);

      // Persist full editable project snapshot to IndexedDB asynchronously
      Promise.all([
        imageToBlob(subjectImg),
        canvasToBlob(cutoutMaskRef.current),
        canvasToBlob(popOutMaskRef.current),
        canvasToBlob(fxGlowRef.current),
        canvasToBlob(fxShadeRef.current),
        canvasToBlob(fxTintRef.current),
        canvasToBlob(fxSatRef.current),
        imageToBlob(customBorderImg),
        imageToBlob(customMaskImg),
        imageToBlob(customBgImg),
        imageToBlob(customBadgeImg),
      ])
        .then(
          ([
            subjectBlob,
            cutoutMaskBlob,
            popOutMaskBlob,
            fxGlowBlob,
            fxShadeBlob,
            fxTintBlob,
            fxSatBlob,
            customBorderBlob,
            customMaskBlob,
            customBgBlob,
            customBadgeBlob,
          ]) =>
            saveProjectSnapshot({
              id: snapshotId,
              name: safeName,
              format: exportConfig.format,
              width: config.canvas.width,
              height: config.canvas.height,
              timestamp: now,
              thumbnailDataUrl: thumb,
              exportedBlob: blob,
              config: JSON.parse(JSON.stringify(config)),
              exportConfig: { ...exportConfig },
              subjectBlob,
              cutoutMaskBlob,
              popOutMaskBlob,
              fxGlowBlob,
              fxShadeBlob,
              fxTintBlob,
              fxSatBlob,
              customBorderBlob,
              customMaskBlob,
              customBgBlob,
              customBadgeBlob,
            })
        )
        .catch((err) => console.warn('Failed to persist project snapshot:', err));

      showToast(`${t.toasts.downloaded} ${safeName}.${extension}`);
    } catch (err) {
      console.error(err);
    }
  };

  const handleRestoreRecent = async (id: string) => {
    const snap = await loadProjectSnapshot(id);
    if (!snap) return;
    try {
      const [subj, cMask, pMask, fGlow, fShade, fTint, fSat, cBorder, cCustomMask, cBg, cBadge] =
        await Promise.all([
          blobToImage(snap.subjectBlob),
          blobToCanvas(snap.cutoutMaskBlob),
          blobToCanvas(snap.popOutMaskBlob),
          blobToCanvas(snap.fxGlowBlob),
          blobToCanvas(snap.fxShadeBlob),
          blobToCanvas(snap.fxTintBlob ?? null),
          blobToCanvas(snap.fxSatBlob ?? null),
          blobToImage(snap.customBorderBlob),
          blobToImage(snap.customMaskBlob),
          blobToImage(snap.customBgBlob),
          blobToImage(snap.customBadgeBlob ?? null),
        ]);

      cutoutMaskRef.current =
        cMask ??
        (subj
          ? createFullMaskCanvas(
              getMaskDimensions(subj.naturalWidth, subj.naturalHeight).width,
              getMaskDimensions(subj.naturalWidth, subj.naturalHeight).height
            )
          : null);
      popOutMaskRef.current = pMask ?? createEmptyMaskCanvas(512, 512);
      fxGlowRef.current = fGlow;
      fxShadeRef.current = fShade;
      fxTintRef.current = fTint;
      fxSatRef.current = fSat;
      setHasFxStrokes(!!fGlow || !!fShade || !!fTint || !!fSat);
      setSubjectImg(subj);
      setImageHasAlpha(subj ? detectImageHasTransparency(subj) || !!cMask : false);
      setCustomBorderImg(cBorder);
      setCustomMaskImg(cCustomMask);
      setCustomBgImg(cBg);
      setCustomBadgeImg(cBadge);
      setToolMode('move');

      const mergedConfig: TokenProjectConfig = {
        ...createInitialConfig(),
        ...snap.config,
        adjustments: { ...DEFAULT_ADJUSTMENTS, ...snap.config.adjustments },
        particles: { ...DEFAULT_PARTICLES, ...(snap.config.particles ?? {}) },
        canvasFrame: { ...DEFAULT_CANVAS_FRAME, ...snap.config.canvasFrame },
        subjectEdge: { ...DEFAULT_SUBJECT_EDGE, ...snap.config.subjectEdge },
        badge: { ...DEFAULT_BADGE, ...(snap.config.badge ?? {}) },
      };
      setConfig(mergedConfig);
      if (snap.exportConfig) {
        setExportConfig({ ...DEFAULT_EXPORT, ...snap.exportConfig });
      }
      setSubjectVersion((v) => v + 1);
      setMaskVersion((v) => v + 1);
      setFxVersion((v) => v + 1);
      setRenderVersion((v) => v + 1);
      pushHistory(mergedConfig);
      showToast(`${t.toasts.restoredHistory}：${snap.name}`);
    } catch (err) {
      console.error('Failed to restore project snapshot:', err);
    }
  };

  const handleRedownloadRecent = async (id: string) => {
    const snap = await loadProjectSnapshot(id);
    if (!snap?.exportedBlob) return;
    const ext = snap.format === 'jpeg' ? 'jpg' : snap.format;
    const url = URL.createObjectURL(snap.exportedBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${snap.name}.${ext}`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(`${t.toasts.downloaded} ${snap.name}.${ext}`);
  };

  const handleDeleteRecent = async (id: string) => {
    await deleteProjectSnapshot(id);
    setRecentTokens((prev) => prev.filter((item) => item.id !== id));
  };

  const handleClearRecent = async () => {
    await clearAllProjectSnapshots();
    setRecentTokens([]);
  };

  const handleCopyToClipboard = async (): Promise<boolean> => {
    try {
      const { blob } = await exportTokenToBlob(config, assets, {
        ...exportConfig,
        format: 'png',
      });
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      showToast(t.toasts.copied);
      return true;
    } catch {
      showToast(t.toasts.copyFailed);
      return false;
    }
  };

  const handleSavePreset = (name: string) => {
    const preset: SavedPreset = {
      id: `preset_${Date.now()}`,
      name,
      canvas: { ...config.canvas },
      canvasFrame: { ...config.canvasFrame },
      border: { ...config.border },
      brushEdge: { ...config.brushEdge },
      shadow: { ...config.shadow },
      background: { ...config.background },
      particles: { ...config.particles },
      subjectEdge: { ...config.subjectEdge },
      popOut: { ...config.popOut },
      badge: { ...config.badge },
    };
    setSavedPresets((prev) => [preset, ...prev]);
    showToast(t.toasts.savedPreset);
  };

  const handleLoadPreset = (preset: SavedPreset) => {
    setConfig((prev) => {
      const next: TokenProjectConfig = {
        ...prev,
        canvas: { ...preset.canvas },
        canvasFrame: preset.canvasFrame ? { ...preset.canvasFrame } : { ...DEFAULT_CANVAS_FRAME },
        border: { ...preset.border },
        brushEdge: { ...preset.brushEdge },
        shadow: { ...preset.shadow },
        background: { ...preset.background },
        particles: preset.particles ? { ...preset.particles } : { ...DEFAULT_PARTICLES },
        subjectEdge: preset.subjectEdge ? { ...preset.subjectEdge } : { ...DEFAULT_SUBJECT_EDGE },
        popOut: { ...preset.popOut },
        badge: preset.badge ? { ...DEFAULT_BADGE, ...preset.badge } : { ...DEFAULT_BADGE },
      };
      pushHistory(next);
      return next;
    });
    showToast(t.toasts.loadedPreset);
  };

  const TABS: { id: InspectorTab; label: string; icon: React.ReactNode }[] = [
    { id: 'canvas', label: t.tabs.canvas, icon: <Frame className="w-4 h-4" /> },
    { id: 'border', label: t.tabs.border, icon: <CircleDot className="w-4 h-4" /> },
    { id: 'cutout', label: t.tabs.cutout, icon: <Scissors className="w-4 h-4" /> },
    { id: 'shadow', label: t.tabs.shadow, icon: <SunMoon className="w-4 h-4" /> },
    { id: 'background', label: t.tabs.background, icon: <Palette className="w-4 h-4" /> },
    { id: 'adjust', label: t.tabs.adjust, icon: <SlidersHorizontal className="w-4 h-4" /> },
    { id: 'text', label: t.tabs.text, icon: <Type className="w-4 h-4" /> },
  ];

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-[#0e0e11] text-[#ececee]">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleLoadFile(f);
          e.target.value = '';
        }}
      />

      {/* CLEAN MINIMAL HEADER (No redundant app name text inside desktop window) */}
      <header className="h-11 shrink-0 bg-[#16161a] border-b border-[#262630] px-3 flex items-center justify-between gap-3 z-30">
        <div className="flex items-center gap-2.5">
          <div className="flex items-center bg-[#101014] p-0.5 rounded-md border border-[#282832] text-[11px]">
            <button
              type="button"
              onClick={() => setLang('zh')}
              className={`px-2 py-0.5 rounded cursor-pointer transition-colors ${
                lang === 'zh' ? 'bg-[#282833] text-white font-medium' : 'text-[#848494] hover:text-white'
              }`}
            >
              繁中
            </button>
            <button
              type="button"
              onClick={() => setLang('en')}
              className={`px-2 py-0.5 rounded cursor-pointer transition-colors ${
                lang === 'en' ? 'bg-[#282833] text-white font-medium' : 'text-[#848494] hover:text-white'
              }`}
            >
              EN
            </button>
          </div>

          <div className="flex items-center gap-0.5 bg-[#101014] p-0.5 rounded-md border border-[#262630]">
            <button
              type="button"
              disabled={!historyMeta.canUndo}
              onClick={handleUndo}
              title={t.top.undo}
              className="p-1 rounded text-[#c0c0cc] hover:bg-white/10 disabled:opacity-30 cursor-pointer"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={!historyMeta.canRedo}
              onClick={handleRedo}
              title={t.top.redo}
              className="p-1 rounded text-[#c0c0cc] hover:bg-white/10 disabled:opacity-30 cursor-pointer"
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Global live AI task progress pill (visible across all tabs!) */}
          {(aiProgress || upscaleProgress) && (
            <div className="flex items-center gap-2 px-2.5 py-1 rounded-full bg-[#211d16] border border-[#d99b38]/45 text-[11px] text-[#f5ca74]">
              <Loader2 className="w-3 h-3 animate-spin shrink-0" />
              <span className="truncate max-w-[180px]">
                {aiProgress
                  ? aiProgress.label
                  : upscaleProgress?.stage === 'load' || upscaleProgress?.stage === 'model'
                  ? t.adjust.aiLoading
                  : t.adjust.aiRunning}
              </span>
              <span className="font-mono font-semibold">
                {aiProgress ? aiProgress.percent : upscaleProgress?.percent ?? 0}%
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[#22222a] hover:bg-[#2d2d38] border border-[#32323f] text-xs text-white cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-[#d99b38]" />
            <span className="hidden sm:inline">{t.top.upload}</span>
          </button>

          <button
            type="button"
            onClick={() => setBatchOpen(true)}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[#22222a] hover:bg-[#2d2d38] border border-[#32323f] text-xs text-white cursor-pointer"
          >
            <Package className="w-3.5 h-3.5 text-[#9898a8]" />
            <span className="hidden sm:inline">{t.top.batch}</span>
          </button>

          <div className="flex items-center rounded-md overflow-hidden border border-[#3a3a48]">
            <select
              aria-label={t.exportPanel.format}
              value={exportConfig.format}
              onChange={(e) =>
                setExportConfig((prev) => ({ ...prev, format: e.target.value as ExportFormat }))
              }
              className="bg-[#1b1b22] text-[#f0c068] text-xs font-semibold px-2 py-1.5 outline-none cursor-pointer border-r border-[#30303c]"
            >
              <option value="webp">WEBP</option>
              <option value="png">PNG</option>
              <option value="jpeg">JPG</option>
            </select>
            <button
              type="button"
              onClick={handleDownload}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-[#d9453c] hover:bg-[#e5534a] text-white text-xs font-semibold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              {t.top.download}
            </button>
          </div>
        </div>
      </header>

      {/* MAIN STUDIO WORKSPACE */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        <nav className="w-[62px] shrink-0 bg-[#131317] border-r border-[#24242d] py-2 flex flex-col items-center gap-1 z-20">
          {TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`w-[50px] py-2 rounded-lg flex flex-col items-center gap-1 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#25252f] text-white border border-[#3a3a48]'
                    : 'text-[#848494] hover:text-white hover:bg-[#1c1c23] border border-transparent'
                }`}
              >
                <span className={active ? 'text-[#d99b38]' : ''}>{tab.icon}</span>
                <span className="text-[10px] leading-none">{tab.label}</span>
              </button>
            );
          })}
        </nav>

        <section className="w-[300px] shrink-0 bg-[#16161a] border-r border-[#262630] overflow-y-auto p-3.5">
          {activeTab === 'canvas' && (
            <CanvasPanel
              t={t}
              canvas={config.canvas}
              subjectDims={
                subjectImg ? { w: subjectImg.naturalWidth, h: subjectImg.naturalHeight } : null
              }
              canvasFrame={config.canvasFrame}
              brushEdge={config.brushEdge}
              onChangeCanvas={updateCanvasSize}
              onMatchOriginalSize={handleMatchOriginalSize}
              onChangeCanvasFrame={updateCanvasFrame}
              onChangeBrushEdge={updateBrushEdge}
              onSelectAspect={handleSelectAspect}
            />
          )}

          {activeTab === 'border' && (
            <BorderPanel
              t={t}
              border={config.border}
              customBorderImg={customBorderImg}
              customMaskImg={customMaskImg}
              upscalingBorder={upscalingBorder}
              onChange={updateBorder}
              onSelectPreset={handleSelectBorderPreset}
              onUploadCustomBorder={handleUploadCustomBorder}
              onApplyExtractedBorder={handleApplyExtractedBorder}
              onUploadCustomMask={handleUploadCustomMask}
              onClearCustomMask={() => setCustomMaskImg(null)}
              onUpscaleCustomBorder={handleUpscaleCustomBorder}
              onInteractiveStart={startInteractive}
              onInteractiveEnd={endInteractive}
            />
          )}

          {activeTab === 'cutout' && (
            <CutoutPopOutPanel
              t={t}
              hasImage={!!subjectImg}
              imageHasAlpha={imageHasAlpha}
              subjectEdge={config.subjectEdge}
              popOut={config.popOut}
              toolMode={toolMode}
              brushSize={brushSize}
              brushHardness={brushHardness}
              wandTolerance={wandTolerance}
              wandContiguous={wandContiguous}
              showMaskOverlay={showMaskOverlay}
              aiProgress={aiProgress}
              aiError={aiError}
              onChangeSubjectEdge={updateSubjectEdge}
              onChangePopOut={updatePopOut}
              onEnablePopOutWithHeadroom={handleEnablePopOutWithHeadroom}
              onSetToolMode={setToolMode}
              onSetBrushSize={setBrushSize}
              onSetBrushHardness={setBrushHardness}
              onSetWandTolerance={setWandTolerance}
              onSetWandContiguous={setWandContiguous}
              onSetShowMaskOverlay={setShowMaskOverlay}
              onRunAiCutout={handleRunAiCutout}
              onRunFastAutoCutout={handleRunFastAutoCutout}
              onResetCutoutMask={handleResetCutoutMask}
              onClearPopOutBrush={handleClearPopOutBrush}
            />
          )}

          {activeTab === 'shadow' && (
            <ShadowPanel
              t={t}
              shadow={config.shadow}
              onChange={updateShadow}
              onApplyPreset={applyShadowPreset}
            />
          )}

          {activeTab === 'background' && (
            <BackgroundPanel
              t={t}
              background={config.background}
              hasCustomBg={!!customBgImg}
              onChange={updateBackground}
              onUploadCustomBg={handleUploadCustomBg}
            />
          )}

          {activeTab === 'adjust' && (
            <AdjustPanel
              t={t}
              hasImage={!!subjectImg}
              imgDims={
                subjectImg ? { w: subjectImg.naturalWidth, h: subjectImg.naturalHeight } : null
              }
              upscaleProgress={upscaleProgress}
              upscaleError={upscaleError}
              upscaledCount={upscaledCount}
              adjustments={config.adjustments}
              particles={config.particles}
              fxBrush={fxBrush}
              toolMode={toolMode}
              hasFxStrokes={hasFxStrokes}
              transform={config.transform}
              onAiUpscale={handleAiUpscale}
              onChangeAdjustments={updateAdjustments}
              onApplyFilter={applyFilterPreset}
              onChangeParticles={updateParticles}
              onChangeFxBrush={updateFxBrush}
              onSetToolMode={setToolMode}
              onClearFxLayer={handleClearFxLayer}
              onChangeTransform={updateTransform}
              onResetTransform={resetTransform}
            />
          )}

          {activeTab === 'text' && (
            <TextPanel
              t={t}
              lang={lang}
              layers={config.textLayers}
              selectedId={selectedTextId}
              badge={config.badge}
              hasCustomBadgeIcon={!!customBadgeImg}
              onSelect={setSelectedTextId}
              onAdd={handleAddText}
              onUpdate={handleUpdateText}
              onRemove={handleRemoveText}
              onChangeBadge={updateBadge}
              onUploadBadgeIcon={handleUploadBadgeIcon}
            />
          )}
        </section>

        <WorkspaceCanvas
          t={t}
          config={config}
          assets={assets}
          renderVersion={renderVersion}
          interactiveProxy={interactiveProxy}
          toolMode={toolMode}
          brushSize={brushSize}
          brushHardness={brushHardness}
          fxBrush={fxBrush}
          backdrop={backdrop}
          showMaskOverlay={showMaskOverlay}
          jpgOpaqueBg={exportConfig.format === 'jpeg' ? exportConfig.jpegBgColor : null}
          onSetBackdrop={setBackdrop}
          onSetToolMode={setToolMode}
          onSetBrushSize={setBrushSize}
          onChangeFxBrush={updateFxBrush}
          onChangeTransform={updateTransform}
          onResetTransform={resetTransform}
          onSelectText={setSelectedTextId}
          onUpdateText={handleUpdateText}
          onChangeBadge={updateBadge}
          onCommitHistory={() => pushHistory(config)}
          onDropFile={handleLoadFile}
          onChooseFileClick={() => fileInputRef.current?.click()}
          onMagicWandClick={handleMagicWandClick}
          onEnsurePopOutMask={ensurePopOutMask}
          onEnsureFxCanvases={ensureFxCanvases}
          onBrushStrokeEnd={handleBrushStrokeEnd}
        />

        <PreviewSidebar
          t={t}
          canvas={config.canvas}
          exportConfig={exportConfig}
          savedPresets={savedPresets}
          recentTokens={recentTokens}
          onChangeExport={(patch) => setExportConfig((prev) => ({ ...prev, ...patch }))}
          onDownload={handleDownload}
          onCopyToClipboard={handleCopyToClipboard}
          onChooseImage={() => fileInputRef.current?.click()}
          onClearImage={() => {
            setSubjectImg(null);
            cutoutMaskRef.current = null;
            popOutMaskRef.current = null;
            fxGlowRef.current = null;
            fxShadeRef.current = null;
            fxTintRef.current = null;
            fxSatRef.current = null;
            setHasFxStrokes(false);
            setImageHasAlpha(false);
            setUpscaledCount(0);
            setSubjectVersion((v) => v + 1);
            setFxVersion((v) => v + 1);
            setRenderVersion((v) => v + 1);
          }}
          onSavePreset={handleSavePreset}
          onLoadPreset={handleLoadPreset}
          onDeletePreset={(id) => setSavedPresets((prev) => prev.filter((p) => p.id !== id))}
          onRestoreRecent={handleRestoreRecent}
          onRedownloadRecent={handleRedownloadRecent}
          onDeleteRecent={handleDeleteRecent}
          onClearRecent={handleClearRecent}
        />
      </div>

      <BatchModal
        t={t}
        isOpen={batchOpen}
        config={config}
        currentAssets={assets}
        exportConfig={exportConfig}
        customBorderImg={customBorderImg}
        customMaskImg={customMaskImg}
        customBgImg={customBgImg}
        customBadgeImg={customBadgeImg}
        onClose={() => setBatchOpen(false)}
      />

      {toast && (
        <div className="fixed bottom-14 left-1/2 -translate-x-1/2 z-50 px-3.5 py-1.5 rounded-full bg-[#1e1e26]/95 border border-[#3a3a48] text-xs text-white shadow-xl backdrop-blur">
          {toast}
        </div>
      )}
    </div>
  );
}
