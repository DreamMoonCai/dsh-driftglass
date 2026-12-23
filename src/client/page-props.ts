/**
 * The prop contract every page component shares.
 *
 * Kept in its own module so `sections.tsx` and `panel-page.tsx` can both name
 * it without importing each other (which would make the module graph cyclic and
 * the type unreferenceable).
 */
import type { PropsLocale, PropsRuntime, PropsStore } from '@deepseek-ai/dsh-client-ui-slots'
// Type-only: pulls the `settings.general.item` SlotMap merge.
import type {} from '@deepseek-ai/dsh-client-ui-settings/client'
import type { createAquaRowStore } from './settings-store.ts'
import type { AquaScheme, BackdropSource } from './theme-layer.ts'
import type { EffectId, EffectScheme } from './effect-tuning.ts'
import type { PressRegion, RegionMode } from './region-tuning.ts'
import type { BlurLayer, BlurLayerMode, BlurMode, BlurRegion } from './blur-tuning.ts'
import type { FontRole, ImportedFont, WeightRole } from './typography.ts'
import type { InkRegion, RegionWeight, ScopeId, ScopeInk, TextSettings } from './text-tuning.ts'
import type { InkLayer, InkMode, InkRole } from './ink-tree.ts'
import type { ThemeChannel } from './theme-preset.ts'
import type { MediaEntry, MediaKind, MediaLibrary } from './media-library.ts'

/** Injected business face for the master switch and every knob. */
export interface AquaPageInjected {
  /** Switch the glass layer on or off. */
  setEnabled: (value: boolean) => void
  /** Set the glass blur radius, px. */
  setBlur: (value: number) => void
  /** Set the glass frost amount, 0-100. */
  setFrost: (value: number) => void
  /** Set one scheme's glass brightness, -100..100 (0 = shipped look). */
  setGlassBrightness: (value: number, scheme?: AquaScheme) => void
  /** Set popup / submenu surface opacity, 0-100 (default 60). */
  setMenuOpacity: (value: number) => void
  /** Choose where one pane's blur and frost come from. */
  setBlurRegionMode: (id: BlurRegion, mode: BlurMode) => void
  /** Set one pane's own blur radius, per scheme, px. */
  setBlurRegionBlur: (id: BlurRegion, value: number, scheme: EffectScheme) => void
  /** Set one pane's own frost percent, per scheme. */
  setBlurRegionFrost: (id: BlurRegion, value: number, scheme: EffectScheme) => void
  /** Set one pane's own glass brightness, per scheme. */
  setBlurRegionBrightness: (id: BlurRegion, value: number, scheme: EffectScheme) => void
  /** Choose whether one layer carries its own blur / frost / brightness or follows the layer above. */
  setBlurLayerMode: (layer: BlurLayer, mode: BlurLayerMode) => void
  /** Set one layer's own blur radius, per scheme, px. */
  setBlurLayerBlur: (layer: BlurLayer, value: number, scheme: EffectScheme) => void
  /** Set one layer's own frost percent, per scheme. */
  setBlurLayerFrost: (layer: BlurLayer, value: number, scheme: EffectScheme) => void
  /** Set one layer's own glass brightness, per scheme. */
  setBlurLayerBrightness: (layer: BlurLayer, value: number, scheme: EffectScheme) => void
  /** Set one scheme's fluid hue, degrees (0-360). */
  setFluidHue: (value: number, scheme?: AquaScheme) => void
  /** Set one scheme's fluid depth, 0-100. */
  setFluidDepth: (value: number, scheme?: AquaScheme) => void
  /** Set one scheme's background brightness, 0-100. */
  setBgBrightness: (value: number, scheme?: AquaScheme) => void
  /** Switch DSH's own appearance preference. */
  setPreference: (value: 'light' | 'dark' | 'system') => void
  /** Set the backdrop source. */
  setBackground: (value: BackdropSource) => void
  /** Set a scheme's wallpaper image (a data URL, `idb:` blob, or `fsa:` handle). */
  setWallpaper: (value: string, scheme?: AquaScheme) => void
  /** Set the particle-whale flag. */
  setWhale: (value: boolean) => void
  /** Set the whale ink mode: follow the scheme, or the two colours. */
  setWhaleInk: (value: 'scheme' | 'custom') => void
  /** Set one scheme's custom whale ink (a #rrggbb colour). */
  setWhaleInkColour: (value: string, scheme: AquaScheme) => void
  /** Set the ambient marine-life flag. */
  setCritters: (value: boolean) => void
  /** Set the interactive-mesh flag. */
  setMesh: (value: boolean) => void
  /** Set the cursor-spotlight flag. */
  setSpotlight: (value: boolean) => void
  /** Set the hover-press flag. */
  setPress: (value: boolean) => void
  /** Let a resting hover drop the press, and bring it back on the next move. */
  setPressStill: (value: boolean) => void
  /** How long a hover may rest before the press lets go, ms. */
  setPressStillMs: (value: number) => void
  /** Set the page edge-fade flag. */
  setEdgeFade: (value: boolean) => void
  /** Set the fish rim-glow flag (off keeps the drop-shadow filter off). */
  setFishGlow: (value: boolean) => void
  /** Set the liquid selected-capsule flag. */
  setLiquid: (value: boolean) => void
  /** Set a scheme's wallpaper blur radius, px. */
  setWallpaperBlur: (value: number, scheme?: AquaScheme) => void
  /** Set a scheme's wallpaper frost veil, 0-100. */
  setWallpaperFrost: (value: number, scheme?: AquaScheme) => void
  /** Set a scheme's video wallpaper blur radius, px. */
  setVideoBlur: (value: number, scheme?: AquaScheme) => void
  /** Set a scheme's video wallpaper brightness, 0-100. */
  setVideoBrightness: (value: number, scheme?: AquaScheme) => void
  /** Set how an effect picks its colour: the theme's ink, or the user's. */
  setEffectMode: (id: EffectId, mode: 'scheme' | 'custom') => void
  /** Set one scheme's custom colour for an effect (a #rrggbb string). */
  setEffectColour: (id: EffectId, value: string, scheme: EffectScheme) => void
  /** Set one scheme's size multiplier for an effect. */
  setEffectScale: (id: EffectId, value: number, scheme: EffectScheme) => void
  /** Set one scheme's density multiplier for an effect. */
  setEffectDensity: (id: EffectId, value: number, scheme: EffectScheme) => void
  /** Choose where a region's press numbers come from. */
  setRegionMode: (id: PressRegion, mode: RegionMode) => void
  /** Switch one region's press on or off. */
  setRegionEnabled: (id: PressRegion, value: boolean) => void
  /** Set one region's own tip, per scheme, in degrees. */
  setRegionAngle: (id: PressRegion, value: number, scheme: EffectScheme) => void
  /** Change one role's font size, px; the host owns the value. */
  setFontSize: (role: FontRole, px: number) => void
  /** Pick one role's font family (a preset id, or `imported:<fontId>`). */
  setFontPick: (role: FontRole, pick: string, imported: readonly ImportedFont[]) => void
  /** Set one scheme's weight for a channel. */
  setWeight: (role: WeightRole, value: number, scheme: EffectScheme) => void
  /** Set one scheme's opacity for the explanatory text, percent. */
  setHintOpacity: (value: number, scheme: EffectScheme) => void
  /** Set one region's own strength, per scheme. */
  setRegionStrength: (id: PressRegion, value: number, scheme: EffectScheme) => void
  /** Set one region's weight column (0 follows the global pair). */
  setRegionWeight: (id: InkRegion, column: Exclude<keyof RegionWeight, 'ink'>, value: number) => void
  /** Choose where one role of one pane takes its ink. */
  setRegionInkMode: (id: InkRegion, role: InkRole, mode: InkMode) => void
  /** Give one role of one pane a colour of its own. */
  setRegionInkColour: (id: InkRegion, role: InkRole, value: string, scheme: EffectScheme) => void
  /** Give one role of one pane its own face, weight, size and ink strength. */
  setRegionInkFace: (
    id: InkRegion,
    role: InkRole,
    family: string,
    weight: number,
    size: number,
    opacity: number,
    leading: number,
  ) => void
  /** Choose where one role of one layer takes its ink. */
  setLayerInkMode: (layer: InkLayer, role: InkRole, mode: InkMode) => void
  /** Give one role of one layer a colour of its own. */
  setLayerInkColour: (layer: InkLayer, role: InkRole, value: string, scheme: EffectScheme) => void
  /** Give one role of one layer its own face, weight, size and ink strength. */
  setLayerInkFace: (
    layer: InkLayer,
    role: InkRole,
    family: string,
    weight: number,
    size: number,
    opacity: number,
    leading: number,
  ) => void
  /** Give the code or terminal scope its own weight, colour and strength. */
  setScopeInk: (
    id: ScopeId,
    patch: Partial<ScopeInk>,
  ) => void
  /** Choose the theme preset ('' for none). */
  setThemePreset: (id: string) => void
  /** Switch one of the preset's channels on or off. */
  setThemeChannel: (channel: ThemeChannel, value: boolean) => void
  /** Import one file into the backdrop library. */
  addMedia: (file: File, kind: MediaKind) => Promise<MediaEntry | null>
  /** Drop one library entry and every slot pointing at it. */
  removeMedia: (id: string) => Promise<void>
  /** Set the line rhythm, a multiple of the host's own 1.5. */
  setLineHeight: (value: number) => void
  /** Give the small copy its own family ('' follows the body). */
  setHintFamily: (value: string) => void
}

/** Full component props: runtime share + store share + locale seat + injected face. */
export type AquaPageComponentProps =
  PropsRuntime<'settings.general.item'> & PropsStore<ReturnType<typeof createAquaRowStore>>
  & PropsLocale<'settings.aqua'> & AquaPageInjected
