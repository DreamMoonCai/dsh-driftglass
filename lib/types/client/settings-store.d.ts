import type { EffectId, EffectTuning } from './effect-tuning.ts';
import type { PressRegion, RegionTuning } from './region-tuning.ts';
import { type BlurLayer, type BlurLayerTuning, type BlurRegion, type BlurTuning } from './blur-tuning.ts';
import type { FontRole, TypographyTuning } from './typography.ts';
import { type TextSettings } from './text-tuning.ts';
import { type ThemeSettings } from './theme-preset.ts';
import { type MediaLibrary } from './media-library.ts';
import { type EngineStoreHandle } from '@deepseek-ai/dsh-client-store';
import type { AquaScheme, AquaWallpaperSettings, BackdropSource } from './theme-layer.ts';
/** Store state mirrored from the Aqua settings scope. */
export interface AquaRowState {
    /** Persisted layer enable flag. */
    enabled: boolean;
    /** Popup / submenu surface opacity, 0-100, default 60. */
    menuOpacity: number;
    /** Fluid hue, degrees (0-360), one value per scheme. */
    fluidHue: Record<AquaScheme, number>;
    /** Fluid depth, 0-100, one value per scheme. */
    fluidDepth: Record<AquaScheme, number>;
    /** Background brightness, one value per scheme. */
    bgBrightness: Record<AquaScheme, number>;
    /** Resolved palette is dark (decides which brightness slot paints). */
    dark: boolean;
    /** DSH's own appearance preference, the same state Settings → Appearance owns. */
    preference: 'light' | 'dark' | 'system';
    /** Backdrop source: fluid board or custom wallpaper. */
    background: BackdropSource;
    /** Per-scheme wallpaper slots; the active scheme decides which one paints. */
    wallpapers: Record<AquaScheme, AquaWallpaperSettings>;
    /** Particle whale in the chat area center. */
    whale: boolean;
    /** Whale ink mode: follow the scheme, or the two colours below. */
    whaleInk: 'scheme' | 'custom';
    /** Custom whale ink on the light board. */
    whaleInkLight: string;
    /** Custom whale ink on the dark board. */
    whaleInkDark: string;
    /** Ambient marine life (fish / bubbles / plankton). */
    critters: boolean;
    /** Interactive mesh (the site's dot-grid with pointer repel). */
    mesh: boolean;
    /** Cursor spotlight glow following the pointer over the glass panes. */
    spotlight: boolean;
    /** Hover press-down for the glass panes. */
    press: boolean;
    /** Let a resting hover drop the press, and bring it back on the next move. */
    pressStill: boolean;
    /** How long a hover may rest before the press lets go, ms. */
    pressStillMs: number;
    /** Page edge fade: the 13px frosted strips at the top and bottom. */
    edgeFade: boolean;
    /** Soft white rim around the fish on a wallpaper; off keeps the filter off. */
    fishGlow: boolean;
    /** Liquid glass selected capsule (tabs, sidebar rows, segmented control). */
    liquid: boolean;
    /** Per-effect colour / size / density, one set per scheme. */
    tuning: Record<EffectId, EffectTuning>;
    /** Per-region hover press. */
    regions: Record<PressRegion, RegionTuning>;
    /** Per-layer glass blur / frost. */
    blurLayers: Record<BlurLayer, BlurLayerTuning>;
    /** Per-region glass blur / frost. */
    blurRegions: Record<BlurRegion, BlurTuning>;
    /** Font family pick per role. */
    fonts: Record<FontRole, string>;
    /** Weights and the explanatory-text channel. */
    typography: TypographyTuning;
    /** The host's live font sizes, role by role; it owns these. */
    fontSizes: Record<FontRole, number>;
    /** The ink palettes, the per-region weights and the line rhythm. */
    text: TextSettings;
    /** The chosen theme preset and which channels it drives. */
    theme: ThemeSettings;
    /** The backdrop library, mirrored from the layer. */
    library: MediaLibrary;
    /** Monotonic revision; -1 until first sync so revision 0 lands as a change. */
    revision: number;
}
/** The full payload the layer pushes into the page store on every change. */
export interface AquaSettingsPayload {
    enabled: boolean;
    menuOpacity: number;
    fluidHue: Record<AquaScheme, number>;
    fluidDepth: Record<AquaScheme, number>;
    bgBrightness: Record<AquaScheme, number>;
    dark: boolean;
    preference: 'light' | 'dark' | 'system';
    background: BackdropSource;
    wallpapers: Record<AquaScheme, AquaWallpaperSettings>;
    whale: boolean;
    whaleInk: 'scheme' | 'custom';
    whaleInkLight: string;
    whaleInkDark: string;
    critters: boolean;
    mesh: boolean;
    spotlight: boolean;
    press: boolean;
    pressStill: boolean;
    pressStillMs: number;
    edgeFade: boolean;
    fishGlow: boolean;
    liquid: boolean;
    tuning: Record<EffectId, EffectTuning>;
    /** Per-region hover press. */
    regions: Record<PressRegion, RegionTuning>;
    /** Per-layer glass blur / frost. */
    blurLayers: Record<BlurLayer, BlurLayerTuning>;
    /** Per-region glass blur / frost. */
    blurRegions: Record<BlurRegion, BlurTuning>;
    /** Font family pick per role. */
    fonts: Record<FontRole, string>;
    /** Weights and the explanatory-text channel. */
    typography: TypographyTuning;
    /** The host's live font sizes, role by role; it owns these. */
    fontSizes: Record<FontRole, number>;
    /** The ink palettes, the per-region weights and the line rhythm. */
    text: TextSettings;
    /** The chosen theme preset and which channels it drives. */
    theme: ThemeSettings;
    /** The backdrop library, mirrored from the layer. */
    library: MediaLibrary;
}
/** Declared action shape giving the exported factory a stable return type. */
type AquaRowActions = {
    sync: (draft: AquaRowState, next: AquaSettingsPayload, revision: number) => void;
};
/**
 * Declares the Aqua page state and write surface.
 * @returns the store handle.
 */
export declare function createAquaRowStore(): EngineStoreHandle<AquaRowState, AquaRowActions>;
export {};
