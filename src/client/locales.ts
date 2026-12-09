/** `settings.aqua` namespace dictionaries (the theme page's copy). */

/** Dictionary namespace owned by this plugin. */
export const NS = 'settings.aqua'

/** Simplified Chinese dictionary (the key-set source of truth). */
export const zh = {
  'aqua.title': '玻璃主题',
  'aqua.description': '全局玻璃质感：材质、背景、环境装饰与悬停效果都可自由调节',
  'aqua.enable': '开启',
  'aqua.disable': '关闭',

  // 页面导航
  'aqua.tabMaterial': '玻璃材质',
  'aqua.tabBackground': '背景效果',
  'aqua.tabAmbient': '环境装饰',
  'aqua.tabHover': '悬停效果',
  'aqua.subMaterial': '调模糊度与磨砂度，看示例组件的实时变化',
  'aqua.subBackground': '选流体或壁纸，再调各自的参数',
  'aqua.subAmbient': '水下生物与网状交互，纯装饰',
  'aqua.subHover': '鼠标经过玻璃时的高光、下压与边缘淡出',

  // 玻璃材质
  'aqua.materialCard': '玻璃组件',
  'aqua.materialSample': '玻璃组件示例',
  'aqua.materialSampleText': '这块玻璃直接吃模糊度与磨砂度两个参数，背后是同一张测试图',
  'aqua.materialGroup': '玻璃材质',
  'aqua.blur': '玻璃模糊度',
  'aqua.frost': '磨砂度',

  // 背景效果
  'aqua.backdropPick': '背景来源',
  'aqua.backgroundFluid': '流体',
  'aqua.backgroundFluidDesc': '实时渲染的水面，颜色与深浅可调',
  'aqua.backgroundWallpaper': '壁纸',
  'aqua.backgroundWallpaperDesc': '图片或视频，深浅色各存一套',
  'aqua.background': '背景',
  'aqua.backgroundFluidLight': '流体 · 亮色',
  'aqua.backgroundFluidDark': '流体 · 暗色',
  'aqua.fluidHint': '两套方案各存各的，切换外观时自动更换',
  'aqua.appearance': '外观',
  'aqua.appearanceLight': '亮色',
  'aqua.appearanceDark': '暗色',
  'aqua.appearanceSystem': '跟随系统',
  'aqua.appearanceHint': '这里改的就是 DSH 自己的亮色/暗色偏好，与设置里的外观开关同一份状态；下面的参数跟着当前方案走',
  'aqua.fluidHue': '色调',
  'aqua.fluidDepth': '颜色深浅',
  'aqua.bgBrightness': '背景亮度',
  'aqua.bgBrightnessHintDark': '深色模式：0 压暗至纯黑，50 原样；两套方案各存各的',
  'aqua.bgBrightnessHintLight': '浅色模式：50 原样，100 提亮至纯白；两套方案各存各的',
  'aqua.wallpaper': '壁纸',
  'aqua.wallpaperHint': '亮色与暗色各存一套壁纸，切换外观时自动更换',
  'aqua.wallpaperLight': '亮色壁纸',
  'aqua.wallpaperDark': '暗色壁纸',
  'aqua.wallpaperActive': '使用中',
  'aqua.wallpaperEmpty': '未设置时使用流体背景',
  'aqua.chooseImage': '选择图片',
  'aqua.chooseVideo': '选择视频',
  'aqua.deleteWallpaper': '删除',
  'aqua.wallpaperBlur': '壁纸模糊度',
  'aqua.wallpaperFrost': '壁纸磨砂度',
  'aqua.videoBlur': '视频模糊度',
  'aqua.videoBrightness': '视频亮度',
  'aqua.videoHint': '⚠️视频会自动压暗以保证文字清晰，可用模糊度和亮度调节；刷新后未自动播放时点一下“选择视频”即可恢复',

  // 环境装饰
  'aqua.whale': '粒子鲸鱼',
  'aqua.whaleDesc': '聊天区中央的粒子鱼，跟随深浅色换墨色',
  'aqua.critters': '小鱼',
  'aqua.crittersDesc': '水下的鱼群、气泡与浮游生物',
  'aqua.mesh': '网状交互',
  'aqua.meshDesc': '网站首页那张点阵，鼠标靠近会被推开',

  // 粒子鲸鱼的独立侧栏
  'aqua.whalePane': '粒子鲸鱼',
  'aqua.whalePaneOpen': '打开粒子鲸鱼的设置',
  'aqua.paneClose': '关闭',
  'aqua.whaleInk': '粒子颜色',
  'aqua.whaleInkHint': '只有自定义时才能改颜色；两套方案各存一个，改的是当前这个方案',
  'aqua.whaleInkScheme': '跟随样式',
  'aqua.whaleInkSchemeDesc': '亮色和暗色各用主题自带的墨色',
  'aqua.whaleInkCustom': '自定义',
  'aqua.whaleInkCustomDesc': '自己选一个颜色，按当前方案保存',
  'aqua.whaleInkLight': '亮色下的颜色',
  'aqua.whaleInkDark': '暗色下的颜色',

  // 悬停效果
  'aqua.spotlight': '鼠标辉光',
  'aqua.spotlightDesc': '指针附近的玻璃会被照亮一块',
  'aqua.press': '悬停下压',
  'aqua.pressDesc': '指针压在哪块玻璃上，它就微微下沉并朝指针倾斜',
  'aqua.edgeFade': '边缘渐变',
  'aqua.edgeFadeDesc': '顶部与底部的 13px 模糊带；关掉后内容直接贴边',
} satisfies Record<string, string>

export type AquaLocaleKey = keyof typeof zh

declare module '@deepseek-ai/dsh-client-ui-slots' {
  interface LocaleNamespaceMap {
    /** The Aqua theme page's copy. */
    'settings.aqua': AquaLocaleKey
  }
}

/** English dictionary. */
export const en = {
  'aqua.title': 'Glass theme',
  'aqua.description': 'Global glassmorphism: material, backdrop, ambient decorations and hover effects, all adjustable',
  'aqua.enable': 'On',
  'aqua.disable': 'Off',

  'aqua.tabMaterial': 'Glass material',
  'aqua.tabBackground': 'Backdrop',
  'aqua.tabAmbient': 'Ambient',
  'aqua.tabHover': 'Hover effects',
  'aqua.subMaterial': 'Tune blur and frost and watch the sample update',
  'aqua.subBackground': 'Pick fluid or a wallpaper, then its own knobs',
  'aqua.subAmbient': 'Marine life and the dot grid — decoration only',
  'aqua.subHover': 'Highlight, sink and edge fade as the pointer crosses the glass',

  'aqua.materialCard': 'Glass component',
  'aqua.materialSample': 'Glass sample',
  'aqua.materialSampleText': 'This pane reads the two knobs directly, over the same test picture',
  'aqua.materialGroup': 'Glass material',
  'aqua.blur': 'Glass blur',
  'aqua.frost': 'Frost',

  'aqua.backdropPick': 'Backdrop source',
  'aqua.backgroundFluid': 'Fluid',
  'aqua.backgroundFluidDesc': 'A live water surface with its own hue and depth',
  'aqua.backgroundWallpaper': 'Wallpaper',
  'aqua.backgroundWallpaperDesc': 'An image or a film, one per scheme',
  'aqua.background': 'Backdrop',
  'aqua.backgroundFluidLight': 'Fluid · light',
  'aqua.backgroundFluidDark': 'Fluid · dark',
  'aqua.fluidHint': 'One set per scheme; switching Appearance swaps them',
  'aqua.appearance': 'Appearance',
  'aqua.appearanceLight': 'Light',
  'aqua.appearanceDark': 'Dark',
  'aqua.appearanceSystem': 'System',
  'aqua.appearanceHint': "This is DSH's own light/dark preference — the same state as the Appearance switch in Settings; the knobs below follow whichever scheme is active",
  'aqua.fluidHue': 'Hue',
  'aqua.fluidDepth': 'Color depth',
  'aqua.bgBrightness': 'Background brightness',
  'aqua.bgBrightnessHintDark': 'Dark: 0 fades to pure black, 50 is unchanged; each scheme keeps its own value',
  'aqua.bgBrightnessHintLight': 'Light: 50 is unchanged, 100 brightens to pure white; each scheme keeps its own value',
  'aqua.wallpaper': 'Wallpaper',
  'aqua.wallpaperHint': 'Light and dark each keep their own wallpaper; switching Appearance swaps them',
  'aqua.wallpaperLight': 'Light wallpaper',
  'aqua.wallpaperDark': 'Dark wallpaper',
  'aqua.wallpaperActive': 'In use',
  'aqua.wallpaperEmpty': 'Falls back to the fluid backdrop while unset',
  'aqua.chooseImage': 'Choose image',
  'aqua.chooseVideo': 'Choose video',
  'aqua.deleteWallpaper': 'Delete',
  'aqua.wallpaperBlur': 'Wallpaper blur',
  'aqua.wallpaperFrost': 'Wallpaper frost',
  'aqua.videoBlur': 'Video blur',
  'aqua.videoBrightness': 'Video brightness',
  'aqua.videoHint': '⚠️ The video is dimmed automatically to keep text readable — adjust blur and brightness here; if it does not play after a reload, click "Choose video" once to restore access',
  'aqua.whale': 'Particle whale',
  'aqua.whaleDesc': 'The particle fish at the centre of the chat area, inked per scheme',
  'aqua.critters': 'Fish',
  'aqua.crittersDesc': 'Schools, bubbles and plankton under the surface',
  'aqua.mesh': 'Interactive grid',
  'aqua.meshDesc': "The site's dot grid; the pointer pushes it away",

  'aqua.whalePane': 'Particle whale',
  'aqua.whalePaneOpen': 'Open the whale settings',
  'aqua.paneClose': 'Close',
  'aqua.whaleInk': 'Particle colour',
  'aqua.whaleInkHint': 'The colour is editable in custom mode only; each scheme keeps its own',
  'aqua.whaleInkScheme': 'Follow scheme',
  'aqua.whaleInkSchemeDesc': 'Both boards use the ink the theme ships',
  'aqua.whaleInkCustom': 'Custom',
  'aqua.whaleInkCustomDesc': 'Pick a colour, stored per scheme',
  'aqua.whaleInkLight': 'Colour on light',
  'aqua.whaleInkDark': 'Colour on dark',
  'aqua.spotlight': 'Cursor glow',
  'aqua.spotlightDesc': 'The glass lights up near the pointer',
  'aqua.press': 'Hover press',
  'aqua.pressDesc': 'The pane under the pointer sinks a little and tilts toward it',
  'aqua.edgeFade': 'Edge fade',
  'aqua.edgeFadeDesc': 'The 13px frosted strips at the top and bottom; off means the content meets the edge',
} satisfies Record<AquaLocaleKey, string>
