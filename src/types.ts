export type Language = 'zh' | 'en';

export type AspectPresetId = '1:1' | '16:9' | '3:4' | '4:3' | '21:9' | 'custom';

export interface CanvasSizeConfig {
  aspect: AspectPresetId;
  width: number;
  height: number;
}

export type BorderPresetId =
  | 'official-2014'
  | 'official-2024'
  | 'minimal-circle'
  | 'minimal-square'
  | 'metal-circle'
  | 'metal-hexagon'
  | 'metal-octagon'
  | 'metal-square'
  | 'none'
  | 'custom';

export type BorderShape = 'circle' | 'hexagon' | 'octagon' | 'square' | 'rect';
export type BorderColorMode = 'original' | 'tint' | 'duotone' | 'hue';

export type FrameMaterialId =
  | 'matte'
  | 'bronze'
  | 'brushed-steel'
  | 'aged-gold'
  | 'carved-stone'
  | 'walnut-wood'
  | 'obsidian'
  | 'ivory-bone'
  | 'leather-wrap'
  | 'enamel-jade';

export type FrameStyle = 'clean' | 'bevel' | 'groove' | 'stepped' | 'studded';

export interface FrameGrade {
  colorMode: BorderColorMode;
  color: string;
  color2: string;
  tintStrength: number;
  hueShift: number;
  saturationBoost: number;
}

export interface BorderConfig extends FrameGrade {
  preset: BorderPresetId;
  material: FrameMaterialId;
  style: FrameStyle;
  scale: number;
  thickness: number;
  offsetX: number;
  offsetY: number;
  rotation: number;
  opacity: number;
  innerOffset: number;
  customInnerFrac: number;
  outerShadow: boolean;
  lightAngle: number;
}

export type CanvasFrameStyle =
  | 'none'
  | 'thin-line'
  | 'polaroid-dossier'
  | 'walnut-wood'
  | 'gilded-baroque'
  | 'brushed-aluminum'
  | 'stone-relief'
  | 'stitched-leather';

export interface CanvasFrameConfig {
  style: CanvasFrameStyle;
  color: string;
  accentColor: string;
  /** Margin / thickness factor (0.015 - 0.1) */
  thickness: number;
  opacity: number;
}

export type BrushEdgeStyle = 'painterly' | 'watercolor' | 'torn-paper' | 'ink';
export type BrushEdgeSides =
  | 'none'
  | 'all'
  | 'top'
  | 'bottom'
  | 'left'
  | 'right'
  | 'top-bottom'
  | 'left-right';

export interface BrushEdgeConfig {
  sides: BrushEdgeSides;
  style: BrushEdgeStyle;
  depth: number;
  scale: number;
  softness: number;
  seed: number;
}

export type ShadowPresetId = 'deep' | 'clean' | 'dramatic' | 'soft' | 'none';
export type OverlayType = 'none' | 'soft-fade' | 'medium-fade' | 'strong-fade' | 'white-glow' | 'vignette';

export interface ShadowConfig {
  preset: ShadowPresetId;
  innerShadowOpacity: number;
  innerShadowBlur: number;
  innerShadowOffsetX: number;
  innerShadowOffsetY: number;
  innerShadowColor: string;
  innerShadowOnSubject: number;
  subjectShadowEnabled: boolean;
  subjectShadowOpacity: number;
  subjectShadowBlur: number;
  subjectShadowOffsetX: number;
  subjectShadowOffsetY: number;
  popOutRimShadow: number;
  overlayType: OverlayType;
  overlayColor: string;
  overlayOpacity: number;
}

export type BackgroundMode = 'texture' | 'solid' | 'gradient' | 'image' | 'transparent';

export type TextureId =
  | 'parchment'
  | 'crimson'
  | 'stone'
  | 'slate'
  | 'leather'
  | 'wood'
  | 'linen'
  | 'concrete'
  | 'marble'
  | 'brushed-metal'
  | 'blueprint'
  | 'starfield'
  | 'paper'
  | 'baize';

export interface BackgroundConfig {
  mode: BackgroundMode;
  textureId: TextureId;
  color: string;
  gradientColor2: string;
  gradientType: 'radial' | 'linear';
  gradientAngle: number;
  tint: string;
  tintStrength: number;
  brightness: number;
  vignette: number;
  textureScale: number;
}

export type FilterPresetId =
  | 'none'
  | 'warm'
  | 'cool'
  | 'vivid'
  | 'muted'
  | 'vintage'
  | 'bw';

export interface ImageAdjustments {
  brightness: number;
  contrast: number;
  saturation: number;
  hue: number;
  warmth: number;
  clarity: number;
  denoise: number;
  sepia: number;
  filterPreset: FilterPresetId;
}

export interface ImageTransform {
  x: number;
  y: number;
  scale: number;
  rotation: number;
  flipH: boolean;
  flipV: boolean;
}

export type PopOutMode = 'arc' | 'brush' | 'both' | 'full';
export type EdgeStrokeDirection = 'inner' | 'outer';

export interface SubjectEdgeConfig {
  /** Shrinks cutout edge inward by 0-5px to trim stray fringes */
  chokePx: number;
  /** Full-subject inward or outward edge stroke (applies to ENTIRE cutout image!) */
  strokeEnabled: boolean;
  strokeDirection: EdgeStrokeDirection;
  strokeColor: string;
  strokeWidth: number;
  strokeSoftness: number; // 0 = crisp, 1 = soft blend
  strokeOpacity: number;
}

export interface PopOutConfig {
  enabled: boolean;
  mode: PopOutMode;
  centerAngle: number;
  arcSpan: number;
  feather: number;
}

export type FontFamilyId =
  | 'Noto Sans TC'
  | 'Noto Serif TC'
  | 'LXGW WenKai TC'
  | 'Cactus Classical Serif'
  | 'Chocolate Classical Sans'
  | 'Yuji Syuku'
  | 'Zen Maru Gothic'
  | 'Inter'
  | 'Cinzel'
  | 'Playfair Display'
  | 'IM Fell English'
  | 'Space Grotesk'
  | 'Oswald';

export interface TextLayer {
  id: string;
  text: string;
  x: number;
  y: number;
  fontSize: number;
  fontFamily: FontFamilyId;
  color: string;
  strokeColor: string;
  strokeWidth: number;
  rotation: number;
  bold: boolean;
  shadow: boolean;
}

export type ExportFormat = 'webp' | 'png' | 'jpeg';

export interface ExportConfig {
  format: ExportFormat;
  quality: number;
  filename: string;
  jpegBgColor: string;
}

export type CanvasToolMode =
  | 'move'
  | 'wand'
  | 'cutout-erase'
  | 'cutout-restore'
  | 'popout-add'
  | 'popout-remove';

export type PreviewBackdrop = 'checker' | 'dark' | 'light' | 'vtt-grid';

export interface TokenProjectConfig {
  canvas: CanvasSizeConfig;
  canvasFrame: CanvasFrameConfig;
  border: BorderConfig;
  brushEdge: BrushEdgeConfig;
  shadow: ShadowConfig;
  background: BackgroundConfig;
  adjustments: ImageAdjustments;
  transform: ImageTransform;
  subjectEdge: SubjectEdgeConfig;
  popOut: PopOutConfig;
  textLayers: TextLayer[];
}

export interface SavedPreset {
  id: string;
  name: string;
  canvas: CanvasSizeConfig;
  canvasFrame: CanvasFrameConfig;
  border: BorderConfig;
  brushEdge: BrushEdgeConfig;
  shadow: ShadowConfig;
  background: BackgroundConfig;
  subjectEdge: SubjectEdgeConfig;
  popOut: PopOutConfig;
}

export interface RecentToken {
  id: string;
  name: string;
  dataUrl: string;
  format: ExportFormat;
  width: number;
  height: number;
  timestamp: number;
}

export const DEFAULT_CANVAS: CanvasSizeConfig = {
  aspect: '1:1',
  width: 512,
  height: 512,
};

export const DEFAULT_GRADE: FrameGrade = {
  colorMode: 'original',
  color: '#cf342d',
  color2: '#e5a93c',
  tintStrength: 0.8,
  hueShift: 0,
  saturationBoost: 0,
};

export const DEFAULT_BORDER: BorderConfig = {
  ...DEFAULT_GRADE,
  preset: 'official-2024',
  material: 'matte',
  style: 'clean',
  scale: 0.9,
  thickness: 1.0,
  offsetX: 0,
  offsetY: 0,
  rotation: 0,
  opacity: 1,
  innerOffset: 0,
  customInnerFrac: 0.92,
  outerShadow: false,
  lightAngle: -135,
};

export const DEFAULT_CANVAS_FRAME: CanvasFrameConfig = {
  style: 'none',
  color: '#e8e2d5',
  accentColor: '#c9a45c',
  thickness: 0.045,
  opacity: 1,
};

export const DEFAULT_BRUSH_EDGE: BrushEdgeConfig = {
  sides: 'none',
  style: 'painterly',
  depth: 0.08,
  scale: 1.0,
  softness: 0.25,
  seed: 42,
};

export const DEFAULT_SHADOW: ShadowConfig = {
  preset: 'clean',
  innerShadowOpacity: 0.56,
  innerShadowBlur: 22,
  innerShadowOffsetX: 3,
  innerShadowOffsetY: 5,
  innerShadowColor: '#05070c',
  innerShadowOnSubject: 0.22,
  subjectShadowEnabled: true,
  subjectShadowOpacity: 0.58,
  subjectShadowBlur: 18,
  subjectShadowOffsetX: 5,
  subjectShadowOffsetY: 9,
  popOutRimShadow: 0.65,
  overlayType: 'none',
  overlayColor: '#c82a2a',
  overlayOpacity: 0.4,
};

export const DEFAULT_BACKGROUND: BackgroundConfig = {
  mode: 'texture',
  textureId: 'parchment',
  color: '#2b2429',
  gradientColor2: '#111016',
  gradientType: 'radial',
  gradientAngle: 135,
  tint: '#c8322b',
  tintStrength: 0,
  brightness: 1.0,
  vignette: 0.3,
  textureScale: 1.0,
};

export const DEFAULT_ADJUSTMENTS: ImageAdjustments = {
  brightness: 0,
  contrast: 0,
  saturation: 0,
  hue: 0,
  warmth: 0,
  clarity: 0,
  denoise: 0,
  sepia: 0,
  filterPreset: 'none',
};

export const DEFAULT_TRANSFORM: ImageTransform = {
  x: 0,
  y: 0,
  scale: 1.0,
  rotation: 0,
  flipH: false,
  flipV: false,
};

export const DEFAULT_SUBJECT_EDGE: SubjectEdgeConfig = {
  chokePx: 0,
  strokeEnabled: false,
  strokeDirection: 'inner',
  strokeColor: '#141216',
  strokeWidth: 3,
  strokeSoftness: 0.15,
  strokeOpacity: 1,
};

export const DEFAULT_POPOUT: PopOutConfig = {
  enabled: false,
  mode: 'arc',
  centerAngle: -165,
  arcSpan: 155,
  feather: 14,
};

export const DEFAULT_EXPORT: ExportConfig = {
  format: 'webp',
  quality: 0.92,
  filename: 'asset',
  jpegBgColor: '#16161a',
};
