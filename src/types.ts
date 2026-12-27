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
  | 'patina-copper'
  | 'walnut-wood'
  | 'smoked-titanium'
  | 'ivory-bone'
  | 'gloss-lacquer'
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
  | 'brushed-aluminum'
  | 'museum-mat'
  | 'folio-plate'
  | 'brass-case';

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
  | 'marble'
  | 'blueprint'
  | 'paper'
  | 'baize'
  | 'starfield'
  | 'watercolor'
  | 'damask'
  | 'nautical'
  | 'washi-gold'
  | 'arcane-mist'
  | 'ember-dusk'
  | 'art-deco';

export interface BackgroundConfig {
  mode: BackgroundMode;
  textureId: TextureId;
  textureVariant: number;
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
  | 'dramatic'
  | 'vintage'
  | 'bw';

export interface ImageAdjustments {
  brightness: number;
  contrast: number;
  saturation: number;
  hue: number;
  warmth: number;
  tint: number;
  highlights: number;
  shadows: number;
  bloom: number;
  clarity: number;
  sharpen: number;
  texture: number;
  deblur: number;
  denoise: number;
  sepia: number;
  filterPreset: FilterPresetId;
}

export type ParticleStyle =
  | 'none'
  | 'embers'
  | 'arcane'
  | 'snow'
  | 'starlight'
  | 'mist'
  | 'rain'
  | 'petals'
  | 'lightning';

export type ParticleLayer = 'inside' | 'above-frame';

export interface ParticleConfig {
  style: ParticleStyle;
  density: number; // 10 - 100
  size: number; // 0.5 - 2.2
  opacity: number; // 0 - 1
  color: string;
  seed: number;
  layer: ParticleLayer;
}

export type FxBrushMode =
  | 'fx-glow'
  | 'fx-sparkle'
  | 'fx-dodge'
  | 'fx-burn'
  | 'fx-tint'
  | 'fx-saturate'
  | 'fx-smoke'
  | 'fx-ember'
  | 'fx-erase';

export interface FxBrushConfig {
  mode: FxBrushMode;
  size: number;
  intensity: number; // 0.1 - 1
  color: string;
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
  /** Shrinks cutout edge inward by 0-5px (0.1px precision) to trim stray fringes */
  chokePx: number;
  /** Tightens semi-transparent fuzzy mask halo (0-100) to eliminate lingering white fog without eating subject */
  edgeTighten: number;
  /** Pulls fringe RGB colors inward from interior pixels (0-100) to strip colored background spill */
  decontaminate: number;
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
  curve: number; // -100..100 curved arc text
  bold: boolean;
  shadow: boolean;
}

export type BadgeIconId =
  | 'star'
  | 'crown'
  | 'skull'
  | 'shield'
  | 'sword'
  | 'spark'
  | 'diamond'
  | 'dot'
  | 'heart'
  | 'flame'
  | 'moon'
  | 'eye'
  | 'bolt'
  | 'bow'
  | 'potion'
  | 'cross'
  | 'wing'
  | 'custom';

export type BadgePlateId = 'circle' | 'diamond' | 'shield' | 'none';

export interface BadgeConfig {
  enabled: boolean;
  icon: BadgeIconId;
  plate: BadgePlateId;
  x: number; // -0.5..0.5
  y: number; // -0.5..0.5
  size: number; // 0.08..0.34 of minDim
  rotation: number;
  opacity: number;
  iconColor: string;
  /** Independent icon edge outline color (separate from backing plate rim color!) */
  iconStrokeColor: string;
  plateColor: string;
  borderColor: string;
  /** Icon outline thickness (0-10), ideal for bold legible edges when plate is 'none' */
  iconStroke: number;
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
  | 'popout-remove'
  | 'fx-glow'
  | 'fx-sparkle'
  | 'fx-dodge'
  | 'fx-burn'
  | 'fx-tint'
  | 'fx-saturate'
  | 'fx-smoke'
  | 'fx-ember'
  | 'fx-erase';

export type PreviewBackdrop = 'checker' | 'dark' | 'light' | 'vtt-grid';

export interface TokenProjectConfig {
  canvas: CanvasSizeConfig;
  canvasFrame: CanvasFrameConfig;
  border: BorderConfig;
  brushEdge: BrushEdgeConfig;
  shadow: ShadowConfig;
  background: BackgroundConfig;
  adjustments: ImageAdjustments;
  particles: ParticleConfig;
  transform: ImageTransform;
  subjectEdge: SubjectEdgeConfig;
  popOut: PopOutConfig;
  textLayers: TextLayer[];
  badge: BadgeConfig;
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
  particles?: ParticleConfig;
  subjectEdge: SubjectEdgeConfig;
  popOut: PopOutConfig;
  badge?: BadgeConfig;
}

export interface RecentToken {
  id: string;
  name: string;
  dataUrl: string;
  format: ExportFormat;
  width: number;
  height: number;
  timestamp: number;
  hasProjectSnapshot?: boolean;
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
  outerShadow: true,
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
  preset: 'deep',
  innerShadowOpacity: 0.84,
  innerShadowBlur: 36,
  innerShadowOffsetX: 6,
  innerShadowOffsetY: 8,
  innerShadowColor: '#090301',
  innerShadowOnSubject: 0.44,
  subjectShadowEnabled: true,
  subjectShadowOpacity: 0.65,
  subjectShadowBlur: 22,
  subjectShadowOffsetX: 8,
  subjectShadowOffsetY: 12,
  popOutRimShadow: 0.55,
  overlayType: 'none',
  overlayColor: '#c82a2a',
  overlayOpacity: 0.4,
};

export const DEFAULT_BACKGROUND: BackgroundConfig = {
  mode: 'texture',
  textureId: 'parchment',
  textureVariant: 0,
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
  tint: 0,
  highlights: 0,
  shadows: 0,
  bloom: 0,
  clarity: 0,
  sharpen: 0,
  texture: 0,
  deblur: 0,
  denoise: 0,
  sepia: 0,
  filterPreset: 'none',
};

export const DEFAULT_PARTICLES: ParticleConfig = {
  style: 'none',
  density: 45,
  size: 1.0,
  opacity: 0.85,
  color: '#ffd68a',
  seed: 108,
  layer: 'inside',
};

export const DEFAULT_FX_BRUSH: FxBrushConfig = {
  mode: 'fx-glow',
  size: 14,
  intensity: 0.72,
  color: '#5ce1ff',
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
  edgeTighten: 0,
  decontaminate: 0,
  strokeEnabled: false,
  strokeDirection: 'inner',
  strokeColor: '#141216',
  strokeWidth: 1.5,
  strokeSoftness: 0.15,
  strokeOpacity: 1,
};

export const DEFAULT_BADGE: BadgeConfig = {
  enabled: false,
  icon: 'star',
  plate: 'circle',
  x: 0.34,
  y: -0.34,
  size: 0.16,
  rotation: 0,
  opacity: 1,
  iconColor: '#f5d487',
  iconStrokeColor: '#111116',
  plateColor: '#1b1b22',
  borderColor: '#cfa24e',
  iconStroke: 2.5,
  shadow: true,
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
