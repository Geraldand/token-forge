import {
  AspectPresetId,
  BorderColorMode,
  BorderPresetId,
  BrushEdgeSides,
  BrushEdgeStyle,
  CanvasFrameStyle,
  EdgeStrokeDirection,
  FilterPresetId,
  FrameMaterialId,
  FrameStyle,
  Language,
  OverlayType,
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
    filtersTitle: string;
    resetColor: string;
    filters: Record<FilterPresetId, string>;
    colorTitle: string;
    brightness: string;
    contrast: string;
    saturation: string;
    warmth: string;
    hue: string;
    sepia: string;
    transformTitle: string;
    resetTransform: string;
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
    bold: string;
    shadow: string;
    empty: string;
  };
  stage: {
    dropTitle: string;
    dropSub: string;
    releaseDrop: string;
    doneTool: string;
    resetPos: string;
    fitView: string;
    viewZoom: string;
    spaceHint: string;
    backdrops: { checker: string; dark: string; light: string; 'vtt-grid': string };
    banners: {
      wand: string;
      erase: string;
      restore: string;
      popAdd: string;
      popRemove: string;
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
  };
  batch: {
    title: string;
    dropHint: string;
    queued: string;
    clearAll: string;
    close: string;
    run: string;
    processing: string;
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
      aspectTitle: '畫布比例',
      sizeTitle: '輸出尺寸',
      width: '寬度',
      height: '高度',
      canvasFrameTitle: '畫布邊框樣式',
      frameStyles: {
        none: '無',
        'thin-line': '極簡內線',
        'polaroid-dossier': '檔案相框',
        'walnut-wood': '實木畫框',
        'gilded-baroque': '古典鎏金框',
        'brushed-aluminum': '金屬拉絲框',
        'stone-relief': '石雕浮框',
        'stitched-leather': '縫線皮革框',
      },
      frameColor: '框體主色',
      frameAccent: '線條輔色',
      frameThickness: '邊框留白 / 寬度',
      frameOpacity: '不透明度',
      brushEdgeTitle: '筆刷不規則邊緣',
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
        painterly: '油畫筆觸',
        watercolor: '水彩暈邊',
        'torn-paper': '手撕紙緣',
        ink: '墨漬飛邊',
      },
      edgeDepth: '邊緣深度',
      edgeScale: '筆觸顆粒',
      edgeSoftness: '邊緣羽化',
      rerollSeed: '更換紋理',
      aspects: {
        '1:1': '1:1 圓徽 / 頭像',
        '16:9': '16:9 場景橫幅',
        '3:4': '3:4 直式立繪',
        '4:3': '4:3 道具 / 線索卡',
        '21:9': '21:9 超寬橫幅',
        custom: '自訂比例',
      },
    },
    border: {
      presetsTitle: '邊框類型',
      materialTitle: '表面材質',
      profileTitle: '邊框層次',
      profiles: {
        clean: '簡約斜切',
        bevel: '經典厚斜',
        groove: '雙層凹槽',
        stepped: '階梯浮雕',
        studded: '鉚釘鑲邊',
      },
      materials: {
        matte: '霧面烤漆',
        bronze: '鍛造古銅',
        'brushed-steel': '拉絲精鋼',
        'aged-gold': '磨砂古金',
        'carved-stone': '風化石材',
        'walnut-wood': '原木雕紋',
        obsidian: '黑曜岩晶',
        'ivory-bone': '象牙骨質',
        'leather-wrap': '縫線皮革',
        'enamel-jade': '玉石琺瑯',
      },
      customSection: '自訂與擷取邊框',
      importBorder: '匯入透明框',
      extractFromToken: '從成品擷取框',
      extractTitle: '從現有成品擷取純邊框',
      extractInner: '內圈挖空',
      extractOuter: '外圈修邊',
      extractAutoBg: '去外背景',
      extractWand: '魔術棒',
      extractErase: '橡皮擦',
      extractReset: '重設',
      extractApply: '擷取並套用',
      extractCancel: '取消',
      importMask: '自訂遮罩',
      removeMask: '移除遮罩',
      maskActive: '已套用自訂遮罩',
      upscaleBorder: '邊框 AI 2× 修復',
      geometryTitle: '尺寸與位置',
      reset: '重設',
      scale: '邊框大小',
      thickness: '環寬度',
      innerClip: '內部裁切微調',
      offsetX: '位移 X',
      offsetY: '位移 Y',
      rotation: '旋轉角度',
      colorTitle: '色彩處理',
      colorModes: {
        original: '原色',
        tint: '單色染',
        duotone: '雙色漸層',
        hue: '色相調整',
      },
      primaryColor: '主色',
      secondaryColor: '副色',
      tintStrength: '染色強度',
      hueShift: '色相偏移',
      saturation: '飽和度',
      opacity: '不透明度',
      outerShadow: '外部微陰影',
      names: {
        'official-2014': '14 原版框',
        'official-2024': '24 原版框',
        'minimal-circle': '簡約圓框',
        'minimal-square': '簡約方框',
        'metal-circle': '材質圓框',
        'metal-hexagon': '材質六角',
        'metal-octagon': '材質八角',
        'metal-square': '材質方框',
        custom: '自訂邊框',
        none: '無邊框',
      },
    },
    cutout: {
      edgeSectionTitle: '全圖邊緣修邊與描邊',
      chokePx: '去背邊緣收縮',
      strokeEnable: '啟用全圖描邊',
      strokeDirections: {
        inner: '向內描邊（遮蓋殘邊）',
        outer: '向外描邊',
      },
      strokeColor: '描邊色',
      strokeWidth: '描邊寬度',
      strokeSoftness: '邊緣柔和度',
      strokeOpacity: '不透明度',
      popOutTitle: '物件突出邊框',
      popOutModes: { arc: '弧度', brush: '畫筆', both: '混合', full: '全周' },
      popOutPresets: { topLeft: '左上方', top: '頂部', topRight: '右上方', topHalf: '上半部' },
      centerAngle: '突出方向',
      arcSpan: '突出範圍',
      feather: '過渡羽化',
      clearPopBrush: '清除畫筆',
      cutoutTitle: '背景去除',
      restoreOriginal: '還原原圖',
      aiCutout: 'AI 一鍵去背',
      fastCutout: '快速邊緣去背',
      toolsTitle: '精修工具',
      move: '移動圖片',
      wand: '魔術棒',
      eraseBrush: '擦除筆刷',
      restoreBrush: '還原筆刷',
      popAdd: '突出畫筆',
      popRemove: '收回畫筆',
      tolerance: '容許度',
      contiguous: '僅連續區域',
      brushSize: '筆刷大小',
      brushHardness: '筆刷硬度',
      showMaskOverlay: '顯示遮罩紅膜',
      alphaReady: '已具透明背景',
      aiFallbackErr: '無法載入模型，請改用快速邊緣去背或魔術棒。',
    },
    shadow: {
      presetsTitle: '陰影預設',
      presets: {
        deep: '深邃內影',
        clean: '立體暗角',
        dramatic: '強烈對比影',
        soft: '柔和微影',
        none: '關閉',
      },
      innerTitle: '邊框內陰影',
      opacity: '強度',
      blur: '模糊範圍',
      offsetX: '光源 X',
      offsetY: '光源 Y',
      onSubject: '邊緣覆蓋主體',
      color: '陰影色',
      subjectTitle: '主體投影',
      rimShadow: '突出處接觸影',
      overlayTitle: '氛圍疊加',
      overlays: {
        none: '無',
        'soft-fade': '柔和邊染',
        'medium-fade': '中等漸層',
        'strong-fade': '強烈漸層',
        'white-glow': '柔白內暈',
        vignette: '四周暗角',
      },
      overlayColor: '疊加色',
      overlayStrength: '疊加強度',
    },
    background: {
      modeTitle: '背景類型',
      modes: { texture: '材質', solid: '純色', gradient: '漸層', image: '圖片', transparent: '透明' },
      texturesTitle: '實體材質',
      textures: {
        parchment: '羊皮紙',
        crimson: '暗紅壓紋',
        stone: '細緻岩紋',
        slate: '深灰頁岩',
        leather: '壓紋皮革',
        wood: '胡桃木紋',
        linen: '亞麻織布',
        concrete: '清水混凝',
        marble: '大理石紋',
        'brushed-metal': '拉絲金屬',
        blueprint: '方格藍圖',
        starfield: '深空星點',
        paper: '復古檔案紙',
        baize: '桌遊絨布',
      },
      solidColor: '背景色',
      radial: '放射狀',
      linear: '線性',
      color1: '顏色一',
      color2: '顏色二',
      angle: '角度',
      uploadBg: '選擇背景圖',
      replaceBg: '更換背景圖',
      adjustTitle: '背景微調',
      brightness: '亮度',
      scale: '縮放',
      tintColor: '混色',
      tintStrength: '混色強度',
      vignette: '內圍暗角',
    },
    adjust: {
      enhanceTitle: 'AI 超解析畫質修復',
      aiStandard: 'AI 2× 標準修復',
      aiFine: 'AI 2× 精細重建',
      aiLoading: '載入本機神經網路...',
      aiRunning: 'AI 重建細節中',
      aiTooLarge: '圖片邊長已超過 1400px，無需再次 2× 升頻。',
      aiFailed: 'AI 升頻失敗，請確認瀏覽器支援 WebGL。',
      upscaledDone: '已升頻',
      denoise: '去雜訊 / 除色塊',
      clarity: '自然清晰化',
      filtersTitle: '色彩預設',
      resetColor: '重設',
      filters: {
        none: '原圖',
        warm: '暖調',
        cool: '冷調',
        vivid: '鮮明',
        muted: '柔和',
        vintage: '復古',
        bw: '黑白',
      },
      colorTitle: '色彩調整',
      brightness: '亮度',
      contrast: '對比度',
      saturation: '飽和度',
      warmth: '色溫',
      hue: '色相',
      sepia: '復古色調',
      transformTitle: '圖片位置與變換',
      resetTransform: '置中重設',
      flipH: '水平翻轉',
      flipV: '垂直翻轉',
      scale: '圖片縮放',
      rotation: '旋轉角度',
      posX: '位移 X',
      posY: '位移 Y',
    },
    text: {
      title: '文字與編號',
      addNumber: '新增編號',
      addLabel: '新增標題',
      content: '內容',
      font: '字體',
      zhFontsGroup: '繁體中文字型',
      enFontsGroup: '英文字型',
      fill: '字色',
      stroke: '描邊',
      size: '大小',
      strokeWidth: '描邊寬度',
      posX: '位置 X',
      posY: '位置 Y',
      rotation: '旋轉',
      bold: '粗體',
      shadow: '陰影',
      empty: '點擊上方按鈕加入編號或標題文字',
    },
    stage: {
      dropTitle: '拖曳圖片至此、點擊開啟，或按 Ctrl+V 貼上',
      dropSub: '支援 PNG / WEBP / JPG',
      releaseDrop: '放開以載入圖片',
      doneTool: '返回移動 (Esc)',
      resetPos: '置中',
      fitView: '100%',
      viewZoom: '檢視縮放',
      spaceHint: '按住空白鍵拖曳畫布',
      backdrops: { checker: '透明', dark: '暗底', light: '亮底', 'vtt-grid': '戰場格' },
      banners: {
        wand: '魔術棒：點擊背景消除相近色',
        erase: '擦除筆刷：滾輪縮放、空白鍵拖曳',
        restore: '還原筆刷：滾輪縮放、空白鍵拖曳',
        popAdd: '突出畫筆：塗抹讓部位浮於邊框上方',
        popRemove: '收回畫筆：將部位收回邊框內',
      },
    },
    exportPanel: {
      title: '匯出設定',
      format: '檔案格式',
      quality: '壓縮畫質',
      jpgBg: 'JPG 底色',
      filename: '檔案名稱',
      presets: '已儲存風格',
      savePreset: '儲存目前設定',
      presetPlaceholder: '輸入風格名稱',
      save: '儲存',
      recent: '最近匯出',
    },
    batch: {
      title: '批次匯出',
      dropHint: '拖曳多張圖片或點擊選取，將以目前設定統一輸出並打包 ZIP',
      queued: '已加入圖片',
      clearAll: '全部清除',
      close: '關閉',
      run: '開始批次打包',
      processing: '正在處理...',
    },
    toasts: {
      loaded: '已載入圖片',
      upscaled: 'AI 超解析 2× 重建完成',
      upscaledBorder: '邊框 AI 2× 重建完成',
      aiDone: 'AI 去背完成',
      fastDone: '快速邊緣去背完成',
      copied: '已複製到剪貼簿',
      copyFailed: '瀏覽器不支援直接複製圖片',
      downloaded: '已下載',
      savedPreset: '已儲存風格',
      loadedPreset: '已套用風格',
      customBorderLoaded: '已匯入自訂邊框',
      extractedBorder: '已成功擷取純邊框',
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
      upload: 'Open Image',
      batch: 'Batch',
      download: 'Export',
      undo: 'Undo',
      redo: 'Redo',
      copy: 'Copy PNG',
      copied: 'Copied',
      clear: 'Clear',
    },
    canvas: {
      aspectTitle: 'Aspect Ratio',
      sizeTitle: 'Output Dimensions',
      width: 'Width',
      height: 'Height',
      canvasFrameTitle: 'Canvas Frame',
      frameStyles: {
        none: 'None',
        'thin-line': 'Hairline',
        'polaroid-dossier': 'Dossier',
        'walnut-wood': 'Wood Frame',
        'gilded-baroque': 'Gilded Gold',
        'brushed-aluminum': 'Brushed Metal',
        'stone-relief': 'Carved Stone',
        'stitched-leather': 'Leather Bound',
      },
      frameColor: 'Frame Color',
      frameAccent: 'Trim Color',
      frameThickness: 'Margin / Width',
      frameOpacity: 'Opacity',
      brushEdgeTitle: 'Painterly Brush Edge',
      edgeSides: {
        none: 'None',
        all: 'All',
        top: 'Top',
        bottom: 'Bottom',
        left: 'Left',
        right: 'Right',
        'top-bottom': 'Top & Bottom',
        'left-right': 'Left & Right',
      },
      edgeStyles: {
        painterly: 'Brush',
        watercolor: 'Watercolor',
        'torn-paper': 'Torn Paper',
        ink: 'Ink Bleed',
      },
      edgeDepth: 'Edge Depth',
      edgeScale: 'Stroke Scale',
      edgeSoftness: 'Feather',
      rerollSeed: 'Randomize',
      aspects: {
        '1:1': '1:1 Token / Icon',
        '16:9': '16:9 Banner / Scene',
        '3:4': '3:4 Portrait Card',
        '4:3': '4:3 Handout / Item',
        '21:9': '21:9 Ultrawide',
        custom: 'Custom Size',
      },
    },
    border: {
      presetsTitle: 'Frame Type',
      materialTitle: 'Surface Material',
      profileTitle: 'Frame Profile',
      profiles: {
        clean: 'Clean',
        bevel: 'Bevel',
        groove: 'Grooved',
        stepped: 'Stepped',
        studded: 'Studded',
      },
      materials: {
        matte: 'Matte Coat',
        bronze: 'Forged Bronze',
        'brushed-steel': 'Brushed Steel',
        'aged-gold': 'Satin Gold',
        'carved-stone': 'Carved Stone',
        'walnut-wood': 'Walnut Wood',
        obsidian: 'Obsidian',
        'ivory-bone': 'Ivory Bone',
        'leather-wrap': 'Stitched Leather',
        'enamel-jade': 'Jade Enamel',
      },
      customSection: 'Custom & Extract Frame',
      importBorder: 'Import Ring',
      extractFromToken: 'Extract from Token',
      extractTitle: 'Extract Clean Ring from Token',
      extractInner: 'Inner Cutout',
      extractOuter: 'Outer Trim',
      extractAutoBg: 'Strip Outer BG',
      extractWand: 'Wand',
      extractErase: 'Eraser',
      extractReset: 'Reset',
      extractApply: 'Extract & Apply',
      extractCancel: 'Cancel',
      importMask: 'Custom Mask',
      removeMask: 'Remove',
      maskActive: 'Custom mask active',
      upscaleBorder: 'AI Upscale Frame 2×',
      geometryTitle: 'Size & Position',
      reset: 'Reset',
      scale: 'Frame Scale',
      thickness: 'Ring Width',
      innerClip: 'Inner Clip Offset',
      offsetX: 'Offset X',
      offsetY: 'Offset Y',
      rotation: 'Rotation',
      colorTitle: 'Color Grading',
      colorModes: {
        original: 'Original',
        tint: 'Tint',
        duotone: 'Duotone',
        hue: 'Hue Shift',
      },
      primaryColor: 'Primary',
      secondaryColor: 'Secondary',
      tintStrength: 'Tint Strength',
      hueShift: 'Hue Shift',
      saturation: 'Saturation',
      opacity: 'Opacity',
      outerShadow: 'Outer Drop Shadow',
      names: {
        'official-2014': '2014 Ring',
        'official-2024': '2024 Ring',
        'minimal-circle': 'Clean Ring',
        'minimal-square': 'Clean Square',
        'metal-circle': 'Material Ring',
        'metal-hexagon': 'Hexagon',
        'metal-octagon': 'Octagon',
        'metal-square': 'Square',
        custom: 'Custom',
        none: 'None',
      },
    },
    cutout: {
      edgeSectionTitle: 'Edge Cleanup & Stroke',
      chokePx: 'Edge Shrink',
      strokeEnable: 'Enable Full-Image Stroke',
      strokeDirections: {
        inner: 'Inner Stroke (Hide Fringe)',
        outer: 'Outer Stroke',
      },
      strokeColor: 'Color',
      strokeWidth: 'Width',
      strokeSoftness: 'Softness',
      strokeOpacity: 'Opacity',
      popOutTitle: '3D Pop-Out Break',
      popOutModes: { arc: 'Arc', brush: 'Brush', both: 'Hybrid', full: 'Full' },
      popOutPresets: { topLeft: 'Top-Left', top: 'Top', topRight: 'Top-Right', topHalf: 'Top Half' },
      centerAngle: 'Direction',
      arcSpan: 'Arc Span',
      feather: 'Feather',
      clearPopBrush: 'Clear Brush',
      cutoutTitle: 'Background Removal',
      restoreOriginal: 'Restore',
      aiCutout: 'AI Auto Cutout',
      fastCutout: 'Instant Edge Cutout',
      toolsTitle: 'Refine Tools',
      move: 'Move',
      wand: 'Magic Wand',
      eraseBrush: 'Erase Brush',
      restoreBrush: 'Restore Brush',
      popAdd: 'Pop-Out Paint',
      popRemove: 'Pop-Out Erase',
      tolerance: 'Tolerance',
      contiguous: 'Contiguous only',
      brushSize: 'Brush Size',
      brushHardness: 'Hardness',
      showMaskOverlay: 'Show Mask Overlay',
      alphaReady: 'Transparency detected',
      aiFallbackErr: 'Model load failed. Use Instant Edge Cutout or Magic Wand.',
    },
    shadow: {
      presetsTitle: 'Shadow Presets',
      presets: {
        deep: 'Deep Inner',
        clean: 'Clean Depth',
        dramatic: 'High Contrast',
        soft: 'Subtle',
        none: 'Off',
      },
      innerTitle: 'Inner Rim Shadow',
      opacity: 'Opacity',
      blur: 'Blur Radius',
      offsetX: 'Light X',
      offsetY: 'Light Y',
      onSubject: 'Cast on Subject',
      color: 'Shadow Color',
      subjectTitle: 'Subject Drop Shadow',
      rimShadow: 'Pop-Out Contact Shadow',
      overlayTitle: 'Color Fade Overlay',
      overlays: {
        none: 'None',
        'soft-fade': 'Soft Fade',
        'medium-fade': 'Medium Fade',
        'strong-fade': 'Strong Fade',
        'white-glow': 'Inner Glow',
        vignette: 'Vignette',
      },
      overlayColor: 'Overlay Color',
      overlayStrength: 'Strength',
    },
    background: {
      modeTitle: 'Backdrop Type',
      modes: { texture: 'Texture', solid: 'Solid', gradient: 'Gradient', image: 'Image', transparent: 'None' },
      texturesTitle: 'Surface Textures',
      textures: {
        parchment: 'Parchment',
        crimson: 'Crimson Canvas',
        stone: 'Weathered Stone',
        slate: 'Dark Slate',
        leather: 'Leather Grain',
        wood: 'Walnut Wood',
        linen: 'Woven Linen',
        concrete: 'Concrete',
        marble: 'Veined Marble',
        'brushed-metal': 'Brushed Steel',
        blueprint: 'Blueprint Grid',
        starfield: 'Starfield',
        paper: 'Archive Paper',
        baize: 'Tabletop Felt',
      },
      solidColor: 'Fill Color',
      radial: 'Radial',
      linear: 'Linear',
      color1: 'Color 1',
      color2: 'Color 2',
      angle: 'Angle',
      uploadBg: 'Choose Image',
      replaceBg: 'Replace Image',
      adjustTitle: 'Backdrop Tuning',
      brightness: 'Brightness',
      scale: 'Scale',
      tintColor: 'Tint',
      tintStrength: 'Tint Amount',
      vignette: 'Vignette',
    },
    adjust: {
      enhanceTitle: 'AI Super-Resolution',
      aiStandard: 'AI 2× Standard',
      aiFine: 'AI 2× Fine Detail',
      aiLoading: 'Loading local neural net...',
      aiRunning: 'Reconstructing details',
      aiTooLarge: 'Image already exceeds 1400px; 2× upscale not needed.',
      aiFailed: 'AI upscale failed. Check WebGL support.',
      upscaledDone: 'Upscaled',
      denoise: 'Denoise / De-block',
      clarity: 'Natural Clarity',
      filtersTitle: 'Color Presets',
      resetColor: 'Reset',
      filters: {
        none: 'None',
        warm: 'Warm',
        cool: 'Cool',
        vivid: 'Vivid',
        muted: 'Muted',
        vintage: 'Vintage',
        bw: 'B&W',
      },
      colorTitle: 'Color & Tone',
      brightness: 'Brightness',
      contrast: 'Contrast',
      saturation: 'Saturation',
      warmth: 'Temperature',
      hue: 'Hue',
      sepia: 'Sepia',
      transformTitle: 'Transform',
      resetTransform: 'Reset',
      flipH: 'Flip H',
      flipV: 'Flip V',
      scale: 'Image Scale',
      rotation: 'Rotation',
      posX: 'Position X',
      posY: 'Position Y',
    },
    text: {
      title: 'Text & Labels',
      addNumber: 'Add Number',
      addLabel: 'Add Title',
      content: 'Text',
      font: 'Font',
      zhFontsGroup: 'Traditional Chinese',
      enFontsGroup: 'Latin / English',
      fill: 'Fill',
      stroke: 'Outline',
      size: 'Size',
      strokeWidth: 'Outline Width',
      posX: 'Position X',
      posY: 'Position Y',
      rotation: 'Rotation',
      bold: 'Bold',
      shadow: 'Drop Shadow',
      empty: 'Add numbers or labels to place over your artwork',
    },
    stage: {
      dropTitle: 'Drop an image, click to open, or press Ctrl+V',
      dropSub: 'Supports PNG / WEBP / JPG',
      releaseDrop: 'Drop to load image',
      doneTool: 'Done (Esc)',
      resetPos: 'Center',
      fitView: '100%',
      viewZoom: 'Zoom',
      spaceHint: 'Hold Space to pan',
      backdrops: { checker: 'Alpha', dark: 'Dark', light: 'Light', 'vtt-grid': 'Grid' },
      banners: {
        wand: 'Magic Wand: click background to remove',
        erase: 'Erase Brush: scroll to zoom, hold Space to pan',
        restore: 'Restore Brush: scroll to zoom, hold Space to pan',
        popAdd: 'Pop-Out Paint: brush areas to break over frame',
        popRemove: 'Pop-Out Erase: tuck areas back inside frame',
      },
    },
    exportPanel: {
      title: 'Export',
      format: 'Format',
      quality: 'Quality',
      jpgBg: 'JPG Background',
      filename: 'Filename',
      presets: 'Saved Styles',
      savePreset: 'Save Style',
      presetPlaceholder: 'Style name',
      save: 'Save',
      recent: 'Recent Exports',
    },
    batch: {
      title: 'Batch Export',
      dropHint: 'Drop multiple images to apply current settings and download as ZIP',
      queued: 'Queued Images',
      clearAll: 'Clear All',
      close: 'Close',
      run: 'Export ZIP',
      processing: 'Exporting...',
    },
    toasts: {
      loaded: 'Image loaded',
      upscaled: 'AI 2× super-resolution complete',
      upscaledBorder: 'Frame AI 2× upscale complete',
      aiDone: 'AI cutout complete',
      fastDone: 'Instant cutout complete',
      copied: 'Copied to clipboard',
      copyFailed: 'Clipboard image copy unavailable',
      downloaded: 'Exported',
      savedPreset: 'Style saved',
      loadedPreset: 'Style applied',
      customBorderLoaded: 'Custom frame imported',
      extractedBorder: 'Clean frame extracted',
    },
  },
};
