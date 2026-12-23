/**
 * Aqua page slot store: a mirror of the layer's state (enable flag plus every
 * knob). The plugin's apply-world change listener is the only writer; the page
 * reads via props.useStore.
 */
import { EFFECT_DEFAULTS } from './effect-tuning.ts'
import type { EffectId, EffectTuning } from './effect-tuning.ts'
import { REGION_DEFAULTS } from './region-tuning.ts'
import type { PressRegion, RegionTuning } from './region-tuning.ts'
import {
  BLUR_DEFAULTS,
  BLUR_LAYER_DEFAULTS,
  type BlurLayer,
  type BlurLayerTuning,
  type BlurRegion,
  type BlurTuning,
} from './blur-tuning.ts'
import type { FontRole, TypographyTuning } from './typography.ts'
import { TYPOGRAPHY_DEFAULTS } from './typography.ts'
import { TEXT_DEFAULTS, type TextSettings } from './text-tuning.ts'
import { THEME_DEFAULTS, type ThemeSettings } from './theme-preset.ts'
import { LIBRARY_EMPTY, type MediaLibrary } from './media-library.ts'
import { PRESS_STILL_DEFAULT } from './press-still.ts'
import { defineStore, type EngineStoreHandle } from '@deepseek-ai/dsh-client-store'
import type { AquaScheme, AquaWallpaperSettings, BackdropSource } from './theme-layer.ts'

/** Wallpaper slot state for both schemes when nothing is configured yet. */
const EMPTY_WALLPAPERS: Record<AquaScheme, AquaWallpaperSettings> = {
  light: { image: '', blur: 0, frost: 0, videoBlur: 6, videoBrightness: 45 },
  dark: { image: '', blur: 0, frost: 0, videoBlur: 6, videoBrightness: 45 },
}

/** Store state mirrored from the Aqua settings scope. */
export interface AquaRowState {
  /** Persisted layer enable flag. */
  enabled: boolean
  /** Glass blur radius, px. */
  blur: number
  /** Glass frost amount, 0-100. */
  frost: number
  /** Glass brightness, -100..100, one value per scheme; 0 = shipped look. */
  glassBrightness: Record<AquaScheme, number>
  /** Popup / submenu surface opacity, 0-100, default 60. */
  menuOpacity: number
  /** Fluid hue, degrees (0-360), one value per scheme. */
  fluidHue: Record<AquaScheme, number>
  /** Fluid depth, 0-100, one value per scheme. */
  fluidDepth: Record<AquaScheme, number>
  /** Background brightness, one value per scheme. */
  bgBrightness: Record<AquaScheme, number>
  /** Resolved palette is dark (decides which brightness slot paints). */
  dark: boolean
  /** DSH's own appearance preference, the same state Settings → Appearance owns. */
  preference: 'light' | 'dark' | 'system'
  /** Backdrop source: fluid board or custom wallpaper. */
  background: BackdropSource
  /** Per-scheme wallpaper slots; the active scheme decides which one paints. */
  wallpapers: Record<AquaScheme, AquaWallpaperSettings>
  /** Particle whale in the chat area center. */
  whale: boolean
  /** Whale ink mode: follow the scheme, or the two colours below. */
  whaleInk: 'scheme' | 'custom'
  /** Custom whale ink on the light board. */
  whaleInkLight: string
  /** Custom whale ink on the dark board. */
  whaleInkDark: string
  /** Ambient marine life (fish / bubbles / plankton). */
  critters: boolean
  /** Interactive mesh (the site's dot-grid with pointer repel). */
  mesh: boolean
  /** Cursor spotlight glow following the pointer over the glass panes. */
  spotlight: boolean
  /** Hover press-down for the glass panes. */
  press: boolean
  /** Let a resting hover drop the press, and bring it back on the next move. */
  pressStill: boolean
  /** How long a hover may rest before the press lets go, ms. */
  pressStillMs: number
  /** Page edge fade: the 13px frosted strips at the top and bottom. */
  edgeFade: boolean
  /** Soft white rim around the fish on a wallpaper; off keeps the filter off. */
  fishGlow: boolean
  /** Liquid glass selected capsule (tabs, sidebar rows, segmented control). */
  liquid: boolean
  /** Per-effect colour / size / density, one set per scheme. */
  tuning: Record<EffectId, EffectTuning>
  /** Per-region hover press. */
  regions: Record<PressRegion, RegionTuning>
  /** Per-layer glass blur / frost. */
  blurLayers: Record<BlurLayer, BlurLayerTuning>
  /** Per-region glass blur / frost. */
  blurRegions: Record<BlurRegion, BlurTuning>
  /** Font family pick per role. */
  fonts: Record<FontRole, string>
  /** Weights and the explanatory-text channel. */
  typography: TypographyTuning
  /** The host's live font sizes, role by role; it owns these. */
  fontSizes: Record<FontRole, number>
  /** The ink palettes, the per-region weights and the line rhythm. */
  text: TextSettings
  /** The chosen theme preset and which channels it drives. */
  theme: ThemeSettings
  /** The backdrop library, mirrored from the layer. */
  library: MediaLibrary
  /** Monotonic revision; -1 until first sync so revision 0 lands as a change. */
  revision: number
}

/** The full payload the layer pushes into the page store on every change. */
export interface AquaSettingsPayload {
  enabled: boolean
  blur: number
  frost: number
  glassBrightness: Record<AquaScheme, number>
  menuOpacity: number
  fluidHue: Record<AquaScheme, number>
  fluidDepth: Record<AquaScheme, number>
  bgBrightness: Record<AquaScheme, number>
  dark: boolean
  preference: 'light' | 'dark' | 'system'
  background: BackdropSource
  wallpapers: Record<AquaScheme, AquaWallpaperSettings>
  whale: boolean
  whaleInk: 'scheme' | 'custom'
  whaleInkLight: string
  whaleInkDark: string
  critters: boolean
  mesh: boolean
  spotlight: boolean
  press: boolean
  pressStill: boolean
  pressStillMs: number
  edgeFade: boolean
  fishGlow: boolean
  liquid: boolean
  tuning: Record<EffectId, EffectTuning>
  /** Per-region hover press. */
  regions: Record<PressRegion, RegionTuning>
  /** Per-layer glass blur / frost. */
  blurLayers: Record<BlurLayer, BlurLayerTuning>
  /** Per-region glass blur / frost. */
  blurRegions: Record<BlurRegion, BlurTuning>
  /** Font family pick per role. */
  fonts: Record<FontRole, string>
  /** Weights and the explanatory-text channel. */
  typography: TypographyTuning
  /** The host's live font sizes, role by role; it owns these. */
  fontSizes: Record<FontRole, number>
  /** The ink palettes, the per-region weights and the line rhythm. */
  text: TextSettings
  /** The chosen theme preset and which channels it drives. */
  theme: ThemeSettings
  /** The backdrop library, mirrored from the layer. */
  library: MediaLibrary
}

/** Declared action shape giving the exported factory a stable return type. */
type AquaRowActions = {
  sync: (draft: AquaRowState, next: AquaSettingsPayload, revision: number) => void
}

/**
 * Declares the Aqua page state and write surface.
 * @returns the store handle.
 */
export function createAquaRowStore(): EngineStoreHandle<AquaRowState, AquaRowActions> {
  return defineStore({
    init: (): AquaRowState => ({
      enabled: true,
      blur: 20,
      frost: 7,
      glassBrightness: { light: 0, dark: 0 },
      menuOpacity: 60,
      fluidHue: { light: 320, dark: 320 },
      fluidDepth: { light: 25, dark: 25 },
      bgBrightness: { light: 50, dark: 50 },
      dark: false,
      preference: 'system',
      background: 'fluid',
      pressStill: false,
      pressStillMs: PRESS_STILL_DEFAULT,
      wallpapers: { light: { ...EMPTY_WALLPAPERS.light }, dark: { ...EMPTY_WALLPAPERS.dark } },
      whale: true,
      whaleInk: 'scheme',
      whaleInkLight: '#3f5a7d',
      whaleInkDark: '#dceeff',
      critters: true,
      mesh: true,
      spotlight: true,
      press: true,
          edgeFade: true,
      fishGlow: false,
      liquid: true,
      fonts: { text: 'theme', code: 'theme', terminal: 'theme' },
      fontSizes: { text: 14, code: 11, terminal: 13 },
      text: TEXT_DEFAULTS,
      theme: THEME_DEFAULTS,
      library: LIBRARY_EMPTY,
      typography: {
        weight: {
          body: { ...TYPOGRAPHY_DEFAULTS.weight.body },
          heading: { ...TYPOGRAPHY_DEFAULTS.weight.heading },
          hint: { ...TYPOGRAPHY_DEFAULTS.weight.hint },
        },
        hintOpacity: { ...TYPOGRAPHY_DEFAULTS.hintOpacity },
        },
      regions: {
        sidebar: REGION_DEFAULTS.sidebar,
        rightbar: REGION_DEFAULTS.rightbar,
        composer: REGION_DEFAULTS.composer,
        header: REGION_DEFAULTS.header,
        env: REGION_DEFAULTS.env,
        dialog: REGION_DEFAULTS.dialog,
        viewer: REGION_DEFAULTS.viewer,
      },
      blurLayers: {
        window: BLUR_LAYER_DEFAULTS.window,
        session: BLUR_LAYER_DEFAULTS.session,
        sidebar: BLUR_LAYER_DEFAULTS.sidebar,
        rightbar: BLUR_LAYER_DEFAULTS.rightbar,
      },
      blurRegions: {
        sidebar: BLUR_DEFAULTS.sidebar,
        rightbar: BLUR_DEFAULTS.rightbar,
        composer: BLUR_DEFAULTS.composer,
        header: BLUR_DEFAULTS.header,
        env: BLUR_DEFAULTS.env,
        dialog: BLUR_DEFAULTS.dialog,
        viewer: BLUR_DEFAULTS.viewer,
      },
      tuning: {
        critters: EFFECT_DEFAULTS.critters,
        mesh: EFFECT_DEFAULTS.mesh,
        spotlight: EFFECT_DEFAULTS.spotlight,
        press: EFFECT_DEFAULTS.press,
      },
      revision: -1,
    }),
    actions: {
      sync: (d, next: AquaSettingsPayload, revision: number) => {
        if (revision <= d.revision) return
        d.enabled = next.enabled
        d.blur = next.blur
        d.frost = next.frost
        d.glassBrightness = next.glassBrightness
        d.menuOpacity = next.menuOpacity
        d.fluidHue = next.fluidHue
        d.fluidDepth = next.fluidDepth
        d.bgBrightness = next.bgBrightness
        d.dark = next.dark
        d.preference = next.preference
        d.background = next.background
        d.wallpapers = next.wallpapers
        d.whale = next.whale
        d.whaleInk = next.whaleInk
        d.whaleInkLight = next.whaleInkLight
        d.whaleInkDark = next.whaleInkDark
        d.critters = next.critters
        d.mesh = next.mesh
        d.spotlight = next.spotlight
        d.press = next.press
        d.pressStill = next.pressStill
        d.pressStillMs = next.pressStillMs
              d.edgeFade = next.edgeFade
        d.fishGlow = next.fishGlow
        d.liquid = next.liquid
        // Without this line the effect still CHANGED — the layer writes the CSS
        // properties itself — but the page never saw the new value, so the pane
        // buttons stopped responding and the colour row froze.
        d.tuning = next.tuning
        d.regions = next.regions
        d.blurLayers = next.blurLayers
        d.blurRegions = next.blurRegions
        d.fonts = next.fonts
        d.typography = next.typography
        d.fontSizes = next.fontSizes
        d.text = next.text
        d.theme = next.theme
        d.library = next.library
        d.revision = revision
      },
    },
  })
}
