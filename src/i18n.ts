import {
  AspectPresetId,
  BadgeIconId,
  BadgePlateId,
  BorderColorMode,
  BorderPresetId,
  BrushEdgeSides,
  BrushEdgeStyle,
  CanvasFrameStyle,
  EdgeStrokeDirection,
  FilterPresetId,
  FrameMaterialId,
  FrameStyle,
  FxBrushMode,
  Language,
  OverlayType,
  ParticleLayer,
  ParticleStyle,
  ShadowPresetId,
  TextureId,
} from './types';

export interface Translations {
  appName: string;
  tabs: {
    canvas: string;
    border: string;
    cutout: string;
    shadow: string;
    background: string;
    adjust: string;
    text: string;
  };
  top: {
    upload: string;
    batch: string;
    download: string;
    undo: string;
    redo: string;
    copy: string;
    copied: string;
    clear: string;
  };
  canvas: {
    aspectTitle: string;
    sizeTitle: string;
    matchImage: string;
    width: string;
    height: string;
    canvasFrameTitle: string;
    frameStyles: Record<CanvasFrameStyle, string>;
    frameColor: string;
    frameAccent: string;
    frameThickness: string;
    frameOpacity: string;
    brushEdgeTitle: string;
    edgeSides: Record<BrushEdgeSides, string>;
    edgeStyles: Record<BrushEdgeStyle, string>;
    edgeDepth: string;
    edgeScale: string;
    edgeSoftness: string;
    rerollSeed: string;
    aspects: Record<AspectPresetId, string>;
  };
  border: {
    presetsTitle: string;
    materialTitle: string;
    profileTitle: string;
    profiles: Record<FrameStyle, string>;
    materials: Record<FrameMaterialId, string>;
    customSection: string;
    importBorder: string;
    extractFromToken: string;
    extractTitle: string;
    extractInner: string;
    extractOuter: string;
    extractAutoBg: string;
    extractWand: string;
    extractErase: string;
    extractReset: string;
    extractApply: string;
    extractCancel: string;
    importMask: string;
    removeMask: string;
    maskActive: string;
    upscaleBorder: string;
    geometryTitle: string;
    reset: string;
    scale: string;
    thickness: string;
    innerClip: string;
    offsetX: string;
    offsetY: string;
    rotation: string;
    colorTitle: string;
    colorModes: Record<BorderColorMode, string>;
    primaryColor: string;
    secondaryColor: string;
    tintStrength: string;
    hueShift: string;
    saturation: string;
    opacity: string;
    outerShadow: string;
    names: Record<BorderPresetId, string>;
  };
  cutout: {
    edgeSectionTitle: string;
    chokePx: string;
    edgeTighten: string;
    decontaminate: string;
    strokeEnable: string;
    strokeDirections: Record<EdgeStrokeDirection, string>;
    strokeColor: string;
    strokeWidth: string;
    strokeSoftness: string;
    strokeOpacity: string;
    popOutTitle: string;
    popOutModes: { arc: string; brush: string; both: string; full: string };
    popOutPresets: { topLeft: string; top: string; topRight: string; topHalf: string };
    centerAngle: string;
    arcSpan: string;
    feather: string;
    clearPopBrush: string;
    cutoutTitle: string;
    restoreOriginal: string;
    aiCutout: string;
    fastCutout: string;
    toolsTitle: string;
    move: string;
    wand: string;
    eraseBrush: string;
    restoreBrush: string;
    popAdd: string;
    popRemove: string;
    tolerance: string;
    contiguous: string;
    brushSize: string;
    brushHardness: string;
    showMaskOverlay: string;
    alphaReady: string;
    aiFallbackErr: string;
  };
  shadow: {
    presetsTitle: string;
    presets: Record<ShadowPresetId, string>;
    innerTitle: string;
    opacity: string;
    blur: string;
    offsetX: string;
    offsetY: string;
    onSubject: string;
    color: string;
    subjectTitle: string;
    rimShadow: string;
    overlayTitle: string;
    overlays: Record<OverlayType, string>;
    overlayColor: string;
    overlayStrength: string;
  };
  background: {
    modeTitle: string;
    modes: { texture: string; solid: string; gradient: string; image: string; transparent: string };
    texturesTitle: string;
    textures: Record<TextureId, string>;
    patternVariantTitle: string;
    patternVariants: {
      damask: string[];
      'art-deco': string[];
      'arcane-mist': string[];
    };
    solidColor: string;
    radial: string;
    linear: string;
    color1: string;
    color2: string;
    angle: string;
    uploadBg: string;
    replaceBg: string;
    adjustTitle: string;
    brightness: string;
    scale: string;
    tintColor: string;
    tintStrength: string;
    vignette: string;
  };
  adjust: {
    enhanceTitle: string;
    aiStandard: string;
    aiFine: string;
    aiLoading: string;
    aiRunning: string;
    aiTooLarge: string;
    aiFailed: string;
    upscaledDone: string;
    denoise: string;
    clarity: string;
    sharpen: string;
    texture: string;
    deblur: string;
    filtersTitle: string;
    resetColor: string;
    filters: Record<FilterPresetId, string>;
    colorTitle: string;
    brightness: string;
    contrast: string;
    saturation: string;
    highlights: string;
    shadows: string;
    warmth: string;
    tint: string;
    hue: string;
    bloom: string;
    sepia: string;
    particlesTitle: string;
    particleStyles: Record<ParticleStyle, string>;
    particleDensity: string;
    particleSize: string;
    particleOpacity: string;
    particleColor: string;
    particleLayer: string;
    particleLayers: Record<ParticleLayer, string>;
    rerollParticles: string;
    fxBrushTitle: string;
    fxBrushHint: string;
    fxModes: Record<FxBrushMode, string>;
    fxSize: string;
    fxIntensity: string;
    fxColor: string;
    fxClear: string;
    transformTitle: string;
    resetTransform: string;
    rotateLeft90: string;
    rotateRight90: string;
    flipH: string;
    flipV: string;
    scale: string;
    rotation: string;
    posX: string;
    posY: string;
  };
  text: {
    title: string;
    addNumber: string;
    addLabel: string;
    content: string;
    font: string;
    zhFontsGroup: string;
    enFontsGroup: string;
    fill: string;
    stroke: string;
    size: string;
    strokeWidth: string;
    posX: string;
    posY: string;
    rotation: string;
    curve: string;
    dragHint: string;
    bold: string;
    shadow: string;
    empty: string;
    badgeTitle: string;
    badgeEnable: string;
    badgeIcon: string;
    badgeIcons: Record<BadgeIconId, string>;
    badgePlate: string;
    badgePlates: Record<BadgePlateId, string>;
    badgePosition: string;
    badgeIconColor: string;
    badgeIconStrokeColor: string;
    badgePlateColor: string;
    badgeBorderColor: string;
    badgeSize: string;
    badgeStroke: string;
    badgeOpacity: string;
    badgeUploadCustom: string;
  };
  stage: {
    dropTitle: string;
    dropSub: string;
    releaseDrop: string;
    doneTool: string;
    resetPos: string;
    fitView: string;
    viewZoom: string;
    compareOriginal: string;
    spaceHint: string;
    backdrops: { checker: string; dark: string; light: string; 'vtt-grid': string };
    banners: {
      wand: string;
      erase: string;
      restore: string;
      popAdd: string;
      popRemove: string;
      fxGlow: string;
      fxSparkle: string;
      fxDodge: string;
      fxBurn: string;
      fxTint: string;
      fxSaturate: string;
      fxSmoke: string;
      fxEmber: string;
      fxErase: string;
    };
  };
  exportPanel: {
    title: string;
    format: string;
    quality: string;
    jpgBg: string;
    filename: string;
    presets: string;
    savePreset: string;
    presetPlaceholder: string;
    save: string;
    recent: string;
    recentEditHint: string;
    recentQuickDownload: string;
    recentClearAll: string;
  };
  batch: {
    title: string;
    modeMulti: string;
    modeSequence: string;
    dropHint: string;
    queued: string;
    clearAll: string;
    close: string;
    run: string;
    processing: string;
    seqHint: string;
    seqPrefix: string;
    seqStart: string;
    seqEnd: string;
    seqPosition: string;
    seqPosOptions: { bottom: string; bottomRight: string; center: string; top: string };
    seqColor: string;
    seqSize: string;
    seqRun: string;
  };
  toasts: {
    loaded: string;
    upscaled: string;
    upscaledBorder: string;
    aiDone: string;
    fastDone: string;
    copied: string;
    copyFailed: string;
    downloaded: string;
    savedPreset: string;
    loadedPreset: string;
    customBorderLoaded: string;
    extractedBorder: string;
    restoredHistory: string;
    fxCleared: string;
  };
}

export const TRANSLATIONS: Record<Language, Translations> = {
  zh: {
    appName: 'Tabletop Studio',
    tabs: {
      canvas: '畫布',
      border: '邊框',
      cutout: '去背',
      shadow: '陰影',
      background: '背景',
      adjust: '畫質',
      text: '文字',
    },
    top: {
      upload: '開啟圖片',
      batch: '批次匯出',
      download: '下載',
      undo: '復原',
      redo: '重做',
      copy: '複製透明圖',
      copied: '已複製',
      clear: '清除圖片',
    },
    canvas: {
      aspectTitle: '比例',
      sizeTitle: '尺寸',
      matchImage: '符合原圖',
      width: '寬度',
      height: '高度',
      canvasFrameTitle: '畫布外框',
      frameStyles: {
        none: '無',
        'thin-line': '極簡內線',
        'polaroid-dossier': '檔案相框',
        'walnut-wood': '實木畫框',
        'brushed-aluminum': '金屬拉絲框',
        'museum-mat': '雙層裱褙框',
        'folio-plate': '典藏版畫框',
        'brass-case': '黃銅展盒框',
      },
      frameColor: '主色',
      frameAccent: '輔色',
      frameThickness: '寬度',
      frameOpacity: '不透明度',
      brushEdgeTitle: '不規則邊緣',
      edgeSides: {
        none: '無',
        all: '四周',
        top: '頂部',
        bottom: '底部',
        left: '左側',
        right: '右側',
        'top-bottom': '上下',
        'left-right': '左右',
      },
      edgeStyles: {
        painterly: '油畫',
        watercolor: '水彩',
        'torn-paper': '撕紙',
        ink: '飛墨',
      },
      edgeDepth: '深度',
      edgeScale: '顆粒',
      edgeSoftness: '羽化',
      rerollSeed: '換紋理',
      aspects: {
        '1:1': '1:1 圓徽',
        '16:9': '16:9 橫幅',
        '3:4': '3:4 立繪',
        '4:3': '4:3 道具',
        '21:9': '21:9 寬幅',
        custom: '自訂',
      },
    },
    border: {
      presetsTitle: '類型',
      materialTitle: '材質',
      profileTitle: '層次',
      profiles: {
        clean: '簡約',
        bevel: '厚斜',
        groove: '凹槽',
        stepped: '階梯',
        studded: '鉚釘',
      },
      materials: {
        matte: '霧面烤漆',
        bronze: '鍛造古銅',
        'brushed-steel': '拉絲精鋼',
        'aged-gold': '磨砂古金',
        'patina-copper': '青釉銅綠',
        'walnut-wood': '原木雕紋',
        'smoked-titanium': '煙燻鈦金',
        'ivory-bone': '象牙暖瓷',
        'gloss-lacquer': '鏡面漆釉',
        'enamel-jade': '翠玉釉彩',
      },
      customSection: '自訂邊框',
      importBorder: '匯入透明框',
      extractFromToken: '成品擷取框',
      extractTitle: '擷取純邊框',
      extractInner: '內圈',
      extractOuter: '外圈',
      extractAutoBg: '去外底',
      extractWand: '魔術棒',
      extractErase: '橡皮擦',
      extractReset: '重設',
      extractApply: '套用',
      extractCancel: '取消',
      importMask: '自訂遮罩',
      removeMask: '移除',
      maskActive: '已套用遮罩',
      upscaleBorder: '邊框 2× 清晰',
      geometryTitle: '尺寸位置',
      reset: '重設',
      scale: '大小',
      thickness: '環寬',
      innerClip: '內裁切',
      offsetX: '位移 X',
      offsetY: '位移 Y',
      rotation: '旋轉',
      colorTitle: '色彩',
      colorModes: {
        original: '原色',
        tint: '單色',
        duotone: '雙色',
        hue: '色相',
      },
      primaryColor: '主色',
      secondaryColor: '副色',
      tintStrength: '染色強度',
      hueShift: '色相',
      saturation: '飽和度',
      opacity: '不透明度',
      outerShadow: '外部微陰影',
      names: {
        'official-2014': '14 原版',
        'official-2024': '24 原版',
        'minimal-circle': '簡約圓',
        'minimal-square': '簡約方',
        'metal-circle': '材質圓',
        'metal-hexagon': '六角框',
        'metal-octagon': '八角框',
        'metal-square': '材質方',
        custom: '自訂',
        none: '無',
      },
    },
    cutout: {
      edgeSectionTitle: '邊緣與描邊',
      chokePx: '邊緣收縮',
      edgeTighten: '去白邊',
      decontaminate: '色偏淨化',
      strokeEnable: '啟用描邊',
      strokeDirections: {
        inner: '向內',
        outer: '向外',
      },
      strokeColor: '描邊色',
      strokeWidth: '寬度',
      strokeSoftness: '柔和度',
      strokeOpacity: '不透明度',
      popOutTitle: '物件突出',
      popOutModes: { arc: '弧度', brush: '畫筆', both: '混合', full: '全周' },
      popOutPresets: { topLeft: '左上', top: '頂部', topRight: '右上', topHalf: '上半' },
      centerAngle: '方向',
      arcSpan: '範圍',
      feather: '羽化',
      clearPopBrush: '清除',
      cutoutTitle: '去背',
      restoreOriginal: '還原',
      aiCutout: 'AI 去背',
      fastCutout: '快速去背',
      toolsTitle: '修圖工具',
      move: '移動',
      wand: '魔術棒',
      eraseBrush: '擦除',
      restoreBrush: '還原',
      popAdd: '突出筆',
      popRemove: '收回筆',
      tolerance: '容許度',
      contiguous: '連續區域',
      brushSize: '大小',
      brushHardness: '硬度',
      showMaskOverlay: '遮罩紅膜',
      alphaReady: '已具透明底',
      aiFallbackErr: '模型載入失敗，請改用快速去背。',
    },
    shadow: {
      presetsTitle: '預設',
      presets: {
        deep: '深邃內影',
        clean: '立體暗角',
        dramatic: '強對比',
        soft: '柔和',
        none: '關閉',
      },
      innerTitle: '內陰影',
      opacity: '強度',
      blur: '模糊',
      offsetX: '光源 X',
      offsetY: '光源 Y',
      onSubject: '覆蓋主體',
      color: '顏色',
      subjectTitle: '主體投影',
      rimShadow: '突出接觸影',
      overlayTitle: '氛圍疊加',
      overlays: {
        none: '無',
        'soft-fade': '柔邊',
        'medium-fade': '中等',
        'strong-fade': '強烈',
        'white-glow': '白暈',
        vignette: '暗角',
      },
      overlayColor: '顏色',
      overlayStrength: '強度',
    },
    background: {
      modeTitle: '類型',
      modes: { texture: '材質', solid: '純色', gradient: '漸層', image: '圖片', transparent: '透明' },
      texturesTitle: '材質',
      textures: {
        parchment: '羊皮紙',
        crimson: '暗紅壓紋',
        marble: '大理石紋',
        blueprint: '方格藍圖',
        paper: '復古檔案紙',
        baize: '桌遊絨布',
        starfield: '深空星點',
        watercolor: '水彩暈染',
        damask: '典雅暗紋',
        nautical: '古海圖紋',
        'washi-gold': '和紙金箔',
        'arcane-mist': '星象金藍',
        'ember-dusk': '餘燼微光',
        'art-deco': '裝飾幾何',
      },
      patternVariantTitle: '圖案',
      patternVariants: {
        damask: ['鳶尾菱格', '玫瑰花窗', '蔓藤卷紋', '徽章菱網'],
        'art-deco': ['扇形日光', '階梯菱格', '六角蜂巢', '拱門射線'],
        'arcane-mist': ['星盤羅盤', '黃道星環', '月相星軌', '幾何法陣'],
      },
      solidColor: '底色',
      radial: '放射',
      linear: '線性',
      color1: '顏色一',
      color2: '顏色二',
      angle: '角度',
      uploadBg: '選擇背景圖',
      replaceBg: '更換圖片',
      adjustTitle: '微調',
      brightness: '亮度',
      scale: '縮放',
      tintColor: '混色',
      tintStrength: '強度',
      vignette: '暗角',
    },
    adjust: {
      enhanceTitle: '畫質修復',
      aiStandard: '2× 清晰修復',
      aiFine: '2× 精細重建',
      aiLoading: '準備影像...',
      aiRunning: '重建細節中',
      aiTooLarge: '邊長已超過 1600px，無需再升頻。',
      aiFailed: '修復失敗，請重試。',
      upscaledDone: '已修復',
      denoise: '去雜訊',
      clarity: '清晰度',
      sharpen: '細節銳化',
      texture: '筆觸質感',
      deblur: '去霧通透',
      filtersTitle: '濾鏡',
      resetColor: '重設',
      filters: {
        none: '原圖',
        warm: '暖調',
        cool: '冷調',
        vivid: '鮮明',
        muted: '柔和',
        dramatic: '深邃',
        vintage: '復古',
        bw: '黑白',
      },
      colorTitle: '色彩',
      brightness: '亮度',
      contrast: '對比',
      saturation: '飽和度',
      highlights: '亮部',
      shadows: '暗部',
      warmth: '色溫',
      tint: '色調',
      hue: '色相',
      bloom: '柔光',
      sepia: '復古',
      particlesTitle: '氛圍粒子',
      particleStyles: {
        none: '無',
        embers: '餘燼',
        arcane: '魔力',
        snow: '飄雪',
        starlight: '星光',
        mist: '幽霧',
        rain: '斜雨',
        petals: '落櫻',
        lightning: '雷弧',
      },
      particleDensity: '密度',
      particleSize: '大小',
      particleOpacity: '不透明度',
      particleColor: '顏色',
      particleLayer: '層級',
      particleLayers: {
        inside: '框內',
        'above-frame': '全畫布',
      },
      rerollParticles: '換一組',
      fxBrushTitle: '特效筆刷',
      fxBrushHint: '',
      fxModes: {
        'fx-glow': '發光',
        'fx-sparkle': '星芒',
        'fx-dodge': '提亮',
        'fx-burn': '壓暗',
        'fx-tint': '染色',
        'fx-saturate': '增豔',
        'fx-smoke': '煙霧',
        'fx-ember': '火星',
        'fx-erase': '擦除',
      },
      fxSize: '大小',
      fxIntensity: '強度',
      fxColor: '色彩',
      fxClear: '清除',
      transformTitle: '變換',
      resetTransform: '重設',
      rotateLeft90: '左轉 90°',
      rotateRight90: '右轉 90°',
      flipH: '水平翻轉',
      flipV: '垂直翻轉',
      scale: '縮放',
      rotation: '旋轉',
      posX: '位移 X',
      posY: '位移 Y',
    },
    text: {
      title: '文字',
      addNumber: '編號',
      addLabel: '標題',
      content: '內容',
      font: '字體',
      zhFontsGroup: '繁體中文',
      enFontsGroup: '英文',
      fill: '字色',
      stroke: '描邊',
      size: '大小',
      strokeWidth: '描邊寬',
      posX: 'X',
      posY: 'Y',
      rotation: '旋轉',
      curve: '弧形',
      dragHint: '',
      bold: '粗體',
      shadow: '陰影',
      empty: '點擊上方新增文字或編號',
      badgeTitle: '標記徽章',
      badgeEnable: '啟用徽章',
      badgeIcon: '圖示',
      badgeIcons: {
        star: '星標',
        crown: '皇冠',
        skull: '骷髏',
        shield: '盾牌',
        sword: '劍徽',
        spark: '法印',
        diamond: '菱徽',
        dot: '色點',
        heart: '生命',
        flame: '烈焰',
        moon: '新月',
        eye: '全視',
        bolt: '雷電',
        bow: '弓矢',
        potion: '藥水',
        cross: '聖印',
        wing: '羽翼',
        custom: '自訂',
      },
      badgePlate: '底板',
      badgePlates: {
        circle: '圓形',
        diamond: '菱形',
        shield: '盾形',
        none: '無底板',
      },
      badgePosition: '位置',
      badgeIconColor: '圖示',
      badgeIconStrokeColor: '描邊',
      badgePlateColor: '底板',
      badgeBorderColor: '外框',
      badgeSize: '大小',
      badgeStroke: '圖案描邊',
      badgeOpacity: '不透明度',
      badgeUploadCustom: '上傳圖示',
    },
    stage: {
      dropTitle: '拖曳圖片至此、點擊開啟或 Ctrl+V',
      dropSub: 'PNG / WEBP / JPG',
      releaseDrop: '放開載入',
      doneTool: '完成',
      resetPos: '置中',
      fitView: '100%',
      viewZoom: '縮放',
      compareOriginal: '對比原圖',
      spaceHint: '空白鍵拖曳',
      backdrops: { checker: '透明', dark: '暗底', light: '亮底', 'vtt-grid': '戰場格' },
      banners: {
        wand: '魔術棒：點擊背景',
        erase: '擦除筆刷',
        restore: '還原筆刷',
        popAdd: '突出畫筆',
        popRemove: '收回畫筆',
        fxGlow: '發光筆刷',
        fxSparkle: '星芒筆刷',
        fxDodge: '提亮筆刷',
        fxBurn: '壓暗筆刷',
        fxTint: '局部染色',
        fxSaturate: '局部增豔',
        fxSmoke: '煙霧筆刷',
        fxEmber: '火星筆刷',
        fxErase: '擦除特效',
      },
    },
    exportPanel: {
      title: '匯出',
      format: '格式',
      quality: '畫質',
      jpgBg: '底色',
      filename: '檔名',
      presets: '已存風格',
      savePreset: '儲存',
      presetPlaceholder: '風格名稱',
      save: '儲存',
      recent: '最近匯出',
      recentEditHint: '編輯',
      recentQuickDownload: '下載',
      recentClearAll: '清空',
    },
    batch: {
      title: '批次匯出',
      modeMulti: '多圖套用',
      modeSequence: '連續編號',
      dropHint: '拖曳或選取多張圖片，統一打包 ZIP',
      queued: '待處理',
      clearAll: '清除',
      close: '關閉',
      run: '打包 ZIP',
      processing: '處理中...',
      seqHint: '為目前畫布加上連續編號並打包 ZIP',
      seqPrefix: '前綴',
      seqStart: '起始',
      seqEnd: '結束',
      seqPosition: '位置',
      seqPosOptions: { bottom: '底部', bottomRight: '右下', center: '中央', top: '頂部' },
      seqColor: '顏色',
      seqSize: '大小',
      seqRun: '輸出 ZIP',
    },
    toasts: {
      loaded: '已載入',
      upscaled: '2× 清晰修復完成',
      upscaledBorder: '邊框修復完成',
      aiDone: 'AI 去背完成',
      fastDone: '快速去背完成',
      copied: '已複製',
      copyFailed: '無法複製',
      downloaded: '已下載',
      savedPreset: '已儲存風格',
      loadedPreset: '已套用風格',
      customBorderLoaded: '已匯入邊框',
      extractedBorder: '已擷取邊框',
      restoredHistory: '已載入編輯',
      fxCleared: '已清除特效',
    },
  },
  en: {
    appName: 'Tabletop Studio',
    tabs: {
      canvas: 'Canvas',
      border: 'Frame',
      cutout: 'Cutout',
      shadow: 'Shadow',
      background: 'Backdrop',
      adjust: 'Enhance',
      text: 'Text',
    },
    top: {
      upload: 'Open',
      batch: 'Batch',
      download: 'Export',
      undo: 'Undo',
      redo: 'Redo',
      copy: 'Copy PNG',
      copied: 'Copied',
      clear: 'Clear',
    },
    canvas: {
      aspectTitle: 'Aspect',
      sizeTitle: 'Size',
      matchImage: 'Match Image',
      width: 'W',
      height: 'H',
      canvasFrameTitle: 'Frame',
      frameStyles: {
        none: 'None',
        'thin-line': 'Hairline',
        'polaroid-dossier': 'Dossier',
        'walnut-wood': 'Wood',
        'brushed-aluminum': 'Metal',
        'museum-mat': 'Museum Mat',
        'folio-plate': 'Folio Plate',
        'brass-case': 'Brass Case',
      },
      frameColor: 'Primary',
      frameAccent: 'Accent',
      frameThickness: 'Width',
      frameOpacity: 'Opacity',
      brushEdgeTitle: 'Brush Edge',
      edgeSides: {
        none: 'None',
        all: 'All',
        top: 'Top',
        bottom: 'Bottom',
        left: 'Left',
        right: 'Right',
        'top-bottom': 'T & B',
        'left-right': 'L & R',
      },
      edgeStyles: {
        painterly: 'Brush',
        watercolor: 'Wash',
        'torn-paper': 'Torn',
        ink: 'Ink',
      },
      edgeDepth: 'Depth',
      edgeScale: 'Scale',
      edgeSoftness: 'Feather',
      rerollSeed: 'Reroll',
      aspects: {
        '1:1': '1:1 Token',
        '16:9': '16:9 Banner',
        '3:4': '3:4 Portrait',
        '4:3': '4:3 Item',
        '21:9': '21:9 Wide',
        custom: 'Custom',
      },
    },
    border: {
      presetsTitle: 'Type',
      materialTitle: 'Material',
      profileTitle: 'Profile',
      profiles: {
        clean: 'Clean',
        bevel: 'Bevel',
        groove: 'Groove',
        stepped: 'Step',
        studded: 'Stud',
      },
      materials: {
        matte: 'Matte Coat',
        bronze: 'Forged Bronze',
        'brushed-steel': 'Brushed Steel',
        'aged-gold': 'Satin Gold',
        'patina-copper': 'Verdigris',
        'walnut-wood': 'Walnut Wood',
        'smoked-titanium': 'Titanium',
        'ivory-bone': 'Ivory',
        'gloss-lacquer': 'Lacquer',
        'enamel-jade': 'Jade',
      },
      customSection: 'Custom Frame',
      importBorder: 'Import Ring',
      extractFromToken: 'Extract Ring',
      extractTitle: 'Extract Clean Ring',
      extractInner: 'Inner',
      extractOuter: 'Outer',
      extractAutoBg: 'Strip BG',
      extractWand: 'Wand',
      extractErase: 'Erase',
      extractReset: 'Reset',
      extractApply: 'Apply',
      extractCancel: 'Cancel',
      importMask: 'Mask',
      removeMask: 'Remove',
      maskActive: 'Mask active',
      upscaleBorder: 'Enhance 2×',
      geometryTitle: 'Geometry',
      reset: 'Reset',
      scale: 'Scale',
      thickness: 'Width',
      innerClip: 'Inner Clip',
      offsetX: 'Offset X',
      offsetY: 'Offset Y',
      rotation: 'Rotate',
      colorTitle: 'Color',
      colorModes: {
        original: 'Base',
        tint: 'Tint',
        duotone: 'Duo',
        hue: 'Hue',
      },
      primaryColor: 'Color 1',
      secondaryColor: 'Color 2',
      tintStrength: 'Strength',
      hueShift: 'Hue',
      saturation: 'Saturation',
      opacity: 'Opacity',
      outerShadow: 'Outer Shadow',
      names: {
        'official-2014': '2014',
        'official-2024': '2024',
        'minimal-circle': 'Circle',
        'minimal-square': 'Square',
        'metal-circle': 'Mat Ring',
        'metal-hexagon': 'Hex',
        'metal-octagon': 'Oct',
        'metal-square': 'Mat Sq',
        custom: 'Custom',
        none: 'None',
      },
    },
    cutout: {
      edgeSectionTitle: 'Edge & Stroke',
      chokePx: 'Shrink',
      edgeTighten: 'Defringe',
      decontaminate: 'Spill Fix',
      strokeEnable: 'Stroke',
      strokeDirections: {
        inner: 'Inner',
        outer: 'Outer',
      },
      strokeColor: 'Color',
      strokeWidth: 'Width',
      strokeSoftness: 'Softness',
      strokeOpacity: 'Opacity',
      popOutTitle: 'Pop-Out',
      popOutModes: { arc: 'Arc', brush: 'Brush', both: 'Both', full: 'Full' },
      popOutPresets: { topLeft: 'Top-L', top: 'Top', topRight: 'Top-R', topHalf: 'Top ½' },
      centerAngle: 'Angle',
      arcSpan: 'Span',
      feather: 'Feather',
      clearPopBrush: 'Clear',
      cutoutTitle: 'Cutout',
      restoreOriginal: 'Reset',
      aiCutout: 'AI Cutout',
      fastCutout: 'Fast Cutout',
      toolsTitle: 'Tools',
      move: 'Move',
      wand: 'Wand',
      eraseBrush: 'Erase',
      restoreBrush: 'Restore',
      popAdd: 'Pop +',
      popRemove: 'Pop −',
      tolerance: 'Tolerance',
      contiguous: 'Contiguous',
      brushSize: 'Size',
      brushHardness: 'Hardness',
      showMaskOverlay: 'Mask Overlay',
      alphaReady: 'Alpha ready',
      aiFallbackErr: 'Model failed. Try Fast Cutout.',
    },
    shadow: {
      presetsTitle: 'Presets',
      presets: {
        deep: 'Deep',
        clean: 'Clean',
        dramatic: 'Strong',
        soft: 'Soft',
        none: 'Off',
      },
      innerTitle: 'Inner Shadow',
      opacity: 'Opacity',
      blur: 'Blur',
      offsetX: 'Light X',
      offsetY: 'Light Y',
      onSubject: 'On Subject',
      color: 'Color',
      subjectTitle: 'Drop Shadow',
      rimShadow: 'Rim Shadow',
      overlayTitle: 'Overlay',
      overlays: {
        none: 'None',
        'soft-fade': 'Soft',
        'medium-fade': 'Mid',
        'strong-fade': 'Strong',
        'white-glow': 'Glow',
        vignette: 'Vignette',
      },
      overlayColor: 'Color',
      overlayStrength: 'Strength',
    },
    background: {
      modeTitle: 'Mode',
      modes: { texture: 'Surface', solid: 'Solid', gradient: 'Grad', image: 'Image', transparent: 'None' },
      texturesTitle: 'Surfaces',
      textures: {
        parchment: 'Parchment',
        crimson: 'Crimson',
        marble: 'Marble',
        blueprint: 'Blueprint',
        paper: 'Archive',
        baize: 'Felt',
        starfield: 'Starfield',
        watercolor: 'Watercolor',
        damask: 'Damask',
        nautical: 'Chart',
        'washi-gold': 'Gold Washi',
        'arcane-mist': 'Celestial',
        'ember-dusk': 'Ember',
        'art-deco': 'Art Deco',
      },
      patternVariantTitle: 'Motif',
      patternVariants: {
        damask: ['Fleur', 'Rose', 'Vine', 'Lattice'],
        'art-deco': ['Fan', 'Diamond', 'Hex', 'Arch'],
        'arcane-mist': ['Astrolabe', 'Zodiac', 'Lunar', 'Octagram'],
      },
      solidColor: 'Color',
      radial: 'Radial',
      linear: 'Linear',
      color1: 'Color 1',
      color2: 'Color 2',
      angle: 'Angle',
      uploadBg: 'Choose Image',
      replaceBg: 'Replace',
      adjustTitle: 'Tune',
      brightness: 'Brightness',
      scale: 'Scale',
      tintColor: 'Tint',
      tintStrength: 'Amount',
      vignette: 'Vignette',
    },
    adjust: {
      enhanceTitle: 'Restore',
      aiStandard: '2× Crisp',
      aiFine: '2× Fine',
      aiLoading: 'Preparing...',
      aiRunning: 'Restoring',
      aiTooLarge: 'Already over 1600px.',
      aiFailed: 'Restore failed.',
      upscaledDone: '2×',
      denoise: 'Denoise',
      clarity: 'Clarity',
      sharpen: 'Sharpen',
      texture: 'Texture',
      deblur: 'Dehaze',
      filtersTitle: 'Presets',
      resetColor: 'Reset',
      filters: {
        none: 'None',
        warm: 'Warm',
        cool: 'Cool',
        vivid: 'Vivid',
        muted: 'Muted',
        dramatic: 'Deep',
        vintage: 'Vintage',
        bw: 'B&W',
      },
      colorTitle: 'Color',
      brightness: 'Brightness',
      contrast: 'Contrast',
      saturation: 'Saturation',
      highlights: 'Highlights',
      shadows: 'Shadows',
      warmth: 'Temp',
      tint: 'Tint',
      hue: 'Hue',
      bloom: 'Bloom',
      sepia: 'Sepia',
      particlesTitle: 'Particles',
      particleStyles: {
        none: 'None',
        embers: 'Embers',
        arcane: 'Arcane',
        snow: 'Snow',
        starlight: 'Stars',
        mist: 'Mist',
        rain: 'Rain',
        petals: 'Petals',
        lightning: 'Arcs',
      },
      particleDensity: 'Density',
      particleSize: 'Size',
      particleOpacity: 'Opacity',
      particleColor: 'Color',
      particleLayer: 'Layer',
      particleLayers: {
        inside: 'Inside',
        'above-frame': 'Full',
      },
      rerollParticles: 'Reroll',
      fxBrushTitle: 'FX Brush',
      fxBrushHint: '',
      fxModes: {
        'fx-glow': 'Glow',
        'fx-sparkle': 'Sparkle',
        'fx-dodge': 'Dodge',
        'fx-burn': 'Burn',
        'fx-tint': 'Tint',
        'fx-saturate': 'Vibrance',
        'fx-smoke': 'Smoke',
        'fx-ember': 'Embers',
        'fx-erase': 'Erase',
      },
      fxSize: 'Size',
      fxIntensity: 'Strength',
      fxColor: 'Color',
      fxClear: 'Clear',
      transformTitle: 'Transform',
      resetTransform: 'Reset',
      rotateLeft90: '-90°',
      rotateRight90: '+90°',
      flipH: 'Flip H',
      flipV: 'Flip V',
      scale: 'Scale',
      rotation: 'Rotate',
      posX: 'X',
      posY: 'Y',
    },
    text: {
      title: 'Text',
      addNumber: 'Number',
      addLabel: 'Title',
      content: 'Text',
      font: 'Font',
      zhFontsGroup: 'Chinese',
      enFontsGroup: 'Latin',
      fill: 'Fill',
      stroke: 'Stroke',
      size: 'Size',
      strokeWidth: 'Outline',
      posX: 'X',
      posY: 'Y',
      rotation: 'Rotate',
      curve: 'Curve',
      dragHint: '',
      bold: 'Bold',
      shadow: 'Shadow',
      empty: 'Add a title or number',
      badgeTitle: 'Badge',
      badgeEnable: 'Enable',
      badgeIcon: 'Icon',
      badgeIcons: {
        star: 'Star',
        crown: 'Crown',
        skull: 'Skull',
        shield: 'Shield',
        sword: 'Sword',
        spark: 'Arcane',
        diamond: 'Gem',
        dot: 'Dot',
        heart: 'Heart',
        flame: 'Flame',
        moon: 'Moon',
        eye: 'Eye',
        bolt: 'Bolt',
        bow: 'Bow',
        potion: 'Potion',
        cross: 'Cross',
        wing: 'Wing',
        custom: 'Custom',
      },
      badgePlate: 'Plate',
      badgePlates: {
        circle: 'Circle',
        diamond: 'Diamond',
        shield: 'Shield',
        none: 'None',
      },
      badgePosition: 'Position',
      badgeIconColor: 'Icon',
      badgeIconStrokeColor: 'Outline',
      badgePlateColor: 'Plate',
      badgeBorderColor: 'Rim',
      badgeSize: 'Size',
      badgeStroke: 'Outline',
      badgeOpacity: 'Opacity',
      badgeUploadCustom: 'Upload Icon',
    },
    stage: {
      dropTitle: 'Drop image, click, or Ctrl+V',
      dropSub: 'PNG / WEBP / JPG',
      releaseDrop: 'Drop to load',
      doneTool: 'Done',
      resetPos: 'Center',
      fitView: '100%',
      viewZoom: 'Zoom',
      compareOriginal: 'Compare',
      spaceHint: 'Space to pan',
      backdrops: { checker: 'Alpha', dark: 'Dark', light: 'Light', 'vtt-grid': 'Grid' },
      banners: {
        wand: 'Wand: click background',
        erase: 'Erase Brush',
        restore: 'Restore Brush',
        popAdd: 'Pop-Out Paint',
        popRemove: 'Pop-Out Erase',
        fxGlow: 'Glow Brush',
        fxSparkle: 'Sparkle Brush',
        fxDodge: 'Dodge Brush',
        fxBurn: 'Burn Brush',
        fxTint: 'Color Tint',
        fxSaturate: 'Vibrance Brush',
        fxSmoke: 'Smoke Brush',
        fxEmber: 'Ember Brush',
        fxErase: 'FX Eraser',
      },
    },
    exportPanel: {
      title: 'Export',
      format: 'Format',
      quality: 'Quality',
      jpgBg: 'BG',
      filename: 'Name',
      presets: 'Styles',
      savePreset: 'Save',
      presetPlaceholder: 'Name',
      save: 'Save',
      recent: 'Recent',
      recentEditHint: 'Edit',
      recentQuickDownload: 'Download',
      recentClearAll: 'Clear',
    },
    batch: {
      title: 'Batch Export',
      modeMulti: 'Multi-Image',
      modeSequence: 'Numbered',
      dropHint: 'Drop images to export as ZIP',
      queued: 'Queued',
      clearAll: 'Clear',
      close: 'Close',
      run: 'Export ZIP',
      processing: 'Exporting...',
      seqHint: 'Export numbered copies of current canvas as ZIP',
      seqPrefix: 'Prefix',
      seqStart: 'From',
      seqEnd: 'To',
      seqPosition: 'Position',
      seqPosOptions: { bottom: 'Bottom', bottomRight: 'Corner', center: 'Center', top: 'Top' },
      seqColor: 'Color',
      seqSize: 'Size',
      seqRun: 'Export ZIP',
    },
    toasts: {
      loaded: 'Loaded',
      upscaled: '2× restore complete',
      upscaledBorder: 'Frame enhanced',
      aiDone: 'Cutout complete',
      fastDone: 'Fast cutout done',
      copied: 'Copied',
      copyFailed: 'Copy unavailable',
      downloaded: 'Exported',
      savedPreset: 'Style saved',
      loadedPreset: 'Style applied',
      customBorderLoaded: 'Frame imported',
      extractedBorder: 'Ring extracted',
      restoredHistory: 'Loaded',
      fxCleared: 'FX cleared',
    },
  },
};
