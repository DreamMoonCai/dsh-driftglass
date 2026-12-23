/**
 * Aqua theme layer: one toggleable visual skin over the whole Web surface.
 * Everything this layer owns is an effect — token overrides ride the theme
 * service's override stack, the CSS hooks ride a `data-dsh-aqua` attribute on
 * <html> (the stylesheet only applies under it), the ambient scene and page
 * fades are mounted/removed with the layer — so switching the flag off (or
 * unloading the plugin) restores the stock UI exactly: no residue, no reload.
 *
 * The enable flag persists in localStorage: a client-only visual preference
 * (like the selected-session key), written and read by this plugin alone.
 */
import type { Context } from '@deepseek-ai/cordis'
import type { ThemeTokenOverrides } from '@deepseek-ai/dsh-client-ui-theme/client'
// Type-only: pulls the locale plugin's Context merge (ctx.locale).
import type {} from '@deepseek-ai/dsh-client-locale/client'
import { ensureAmbientScene, removeAmbientScene, ensurePageFades, removePageFades, repopulateCritters } from './critters.ts'
import { attachFluidShader, SITE_FLUID_PARAMS, type FluidParams, type FluidShaderHandle } from './fluid-shader.ts'
import { fluidToneColors } from './fluid-tones.ts'
import { deleteMediaBlob, deleteVideoBlob, loadMediaBlob, loadVideoBlob, loadVideoHandle, putMediaBlob } from './wallpaper-store.ts'
import {
  LIB_MARKER,
  isLibraryMarker,
  libraryIdOf,
  readLibrary,
  legacyImageEntries,
  syncWallpaperUrl,
  writeLibrary,
  type MediaEntry,
  type MediaKind,
  type MediaLibrary,
} from './media-library.ts'
import { attachFluidInteractions } from './fluid-interactions.ts'
import { setRoleTable, startRoleStamper, type RoleValues } from './role-stamper.ts'
import { startSeamStamper } from './seam-stamper.ts'
import { startInspectorGlass, type InspectorGlassHandle } from './inspector-glass.ts'
import { clampPressStillMs, PRESS_STILL_DEFAULT, PRESS_STILL_MS_VAR, PRESS_STILL_VAR } from './press-still.ts'
import { mountWhale, type WhaleHandle } from './whale.ts'
import { mountMesh, type MeshHandle } from './mesh.ts'
import { EFFECT_DEFAULTS, EFFECT_IDS, clampTuning, glowInk, normaliseColour } from './effect-tuning.ts'
import type { ColourMode, EffectId, EffectScheme, EffectTuning } from './effect-tuning.ts'
import {
  BLUR_DEFAULTS,
  BLUR_LAYER_DEFAULTS,
  BLUR_LAYER_IDS,
  BLUR_REGION_IDS,
  normaliseBlurLayer,
  normaliseBlurRegion,
  resolveBlur,
  type BlurLayer,
  type BlurLayerMode,
  type BlurLayerTuning,
  type BlurMode,
  type BlurRegion,
  type BlurTuning,
} from './blur-tuning.ts'
import {
  REGION_DEFAULTS,
  REGION_IDS,
  normaliseRegion,
  type PressRegion,
  type RegionMode,
  type RegionTuning,
} from './region-tuning.ts'
import {
  FONT_ROLES,
  FONT_SIZE_SPECS,
  HINT_OPACITY,
  TYPOGRAPHY_DEFAULTS,
  WEIGHT_SPECS,
  WEIGHT_ROLES,
  clampWeight,
  presetsFor,
  type FontRole,
  type ImportedFont,
  type TypographyTuning,
  type WeightRole,
} from './typography.ts'
import { ensureImportedFontFaces } from './font-store.ts'
import {
  THEME_DEFAULTS,
  accentTokens,
  channelColour,
  channelOn,
  inkTokens,
  normaliseTheme,
  presetOf,
  regionInkOf,
  scrollbarTokens,
  type ThemeChannel,
  type ThemeSettings,
} from './theme-preset.ts'
import {
  INK_REGIONS,
  LINE_HEIGHT,
  TEXT_DEFAULTS,
  clampLineHeight,
  markdownShorthands,
  normaliseRegionWeight,
  normaliseScope,
  resolveScopeInk,
  SCOPE_IDS,
  type InkRegion,
  type RegionWeight,
  type ScopeId,
  type ScopeInk,
  type TextSettings,
} from './text-tuning.ts'
import {
  INK_ROLE_IDS,
  LEADING_DELTAS,
  OPACITY_DELTAS,
  SIZE_DELTAS,
  WEIGHT_DELTAS,
  normaliseLayers,
  paneScaleProperty,
  resolveLayerRole,
  resolvePaneRole,
  type InkLayer,
  type InkMode,
  type InkRole,
  type LayerInk,
} from './ink-tree.ts'
import { startSpotlight, SPOTLIGHT_ATTRIBUTE, PRESS_ATTRIBUTE } from './spotlight.ts'
import { startTitleTips } from './title-tips.ts'
import { startNativeContextMenu } from './context-menu.ts'

/**
 * The palette's ink for a role, as a CSS value that resolves where it is used.
 *
 * Needed by the strength: a role with no colour of its own still has to be dimmable, and
 * the only ink it has is the palette's. Reading the token rather than a captured colour
 * keeps what the page paints when the palette changes.
 */
const PALETTE_INK: Readonly<Record<InkRole, string>> = {
  heading: 'var(--dsw-alias-label-primary)',
  body: 'var(--dsw-alias-label-primary)',
  hint: 'var(--dsw-alias-label-tertiary)',
  caption: 'var(--dsw-alias-label-caption)',
}

/**
 * The body size the palette draws, px.
 *
 * A pane's rows are sized in literal pixels by the host, so the only way a size knob
 * can move them is as a ratio against this number. 14px is what the host's own
 * `--dsh-content-font-size` ships at and what every row's 14px literal is drawn at,
 * which is why a knob at 14 writes a scale of exactly 1 and changes nothing.
 */
const SHIPPED_BODY_PX = 14

/**
 * One ink at one strength.
 *
 * `color-mix` towards `transparent` is the same arithmetic as an opacity, but it applies
 * to the glyphs alone: an `opacity` on the pane would take the glass behind the text with
 * it. 100% is returned untouched so the common case writes exactly the colour it always
 * wrote.
 * @param ink - a colour, or a token that resolves to one.
 * @param percent - 0–100.
 * @returns the colour to write.
 */
function tinted(ink: string, percent: number): string {
  if (percent >= 100) return ink
  return `color-mix(in srgb, ${ink} ${Math.max(0, percent)}%, transparent)`
}

/** html attribute selecting the Aqua layer: CSS hooks and ambient effects. */
export const AQUA_ATTRIBUTE = 'data-dsh-aqua'

/** localStorage key carrying the layer enable flag. */
export const AQUA_ENABLED_KEY = 'dsh.ui-aqua.enabled'

/** Default state when nothing is stored yet: on. */
export const DEFAULT_ENABLED = true

/** The layer's identity in the theme override stack (inspection-visible). */
const OVERRIDE_SOURCE = 'dsh-driftglass'

/**
 * Which theme channel a text role takes its preset ink from.
 *
 * The roles are a coarser split than the channels: one body role covers the primary
 * label and the secondary one, because a reader picking "the body colour" does not
 * want to find two of them. The step channels are what each role reads, so a reader
 * who switched the tertiary channel off keeps the palette's hint ink even when the
 * window layer says 跟随预设.
 */
const ROLE_CHANNEL: Readonly<Record<InkRole, ThemeChannel>> = {
  // A heading is drawn from the same body ink as the prose: a preset has no separate
  // heading channel, and pointing this at the secondary label would hand a reader a
  // heading colour they never chose.
  heading: 'ink',
  body: 'ink',
  hint: 'inkTertiary',
  caption: 'inkCaption',
}

/* Unified type: Space Grotesk for Latin/digits, a serif face for CJK (Noto
 * Serif SC, then the platform's song face —Songti SC/STSong on macOS, SimSun
 * on Windows). CSS font fallback is per glyph, so one stack covers both
 * scripts — no separate language selectors. The stacks themselves live in
 * aqua.module.css as `--dsh-aqua-font-ui` / `--dsh-aqua-font-display` /
 * `--dsh-aqua-font-cjk-serif`, the single source shared by the body rule,
 * the display rules and these token overrides. Code keeps the host's own
 * monospace faces for Latin/digits and appends the same CJK serif list. */

/** Scheme-invariant override value (applied to both palettes). */
const both = (value: string): { light: string; dark: string } => ({ light: value, dark: value })

/**
 * Alias-token override layer: the deep-sea palette. Every value is a
 * `{ light, dark }` pair so the layer stays legible when the user switches
 * the Appearance preference — dark is deep-sea navy, light is cool white-blue.
 */
export const AQUA_TOKEN_OVERRIDES: ThemeTokenOverrides = {
  // Typography: Space Grotesk for Latin/digits, serif CJK for body text,
  // headings, brand and document-preview surfaces. The code token keeps the
  // host's monospace faces for Latin/digits and swaps its CJK tail for the
  // same serif list — the markdown code tokens on <body> derive from it.
  '--dsw-font-family': both('var(--dsh-aqua-font-ui)'),
  '--dsw-font-family-brand': both('var(--dsh-aqua-font-ui)'),
  '--dsw-font': both('var(--dsh-aqua-font-ui)'),
  '--dsh-font-family-text-default': both('var(--dsh-aqua-font-ui)'),
  '--dsh-font-family-code-default': both(
    '"SF Mono", "JetBrains Mono", "Fira Code", Consolas, "Liberation Mono", Menlo, Courier, var(--dsh-aqua-font-cjk-serif)',
  ),

  // Backgrounds.
  '--dsw-alias-bg-base': { light: '#F4F8FD', dark: '#0C121B' },
  '--dsw-alias-bg-layer-1': { light: 'rgba(255, 255, 255, 0.52)', dark: 'rgba(226, 236, 250, 0.13)' },
  '--dsw-alias-bg-layer-2': { light: 'rgba(255, 255, 255, 0.38)', dark: 'rgba(226, 236, 250, 0.09)' },
  '--dsw-alias-bg-layer-3': { light: 'rgba(255, 255, 255, 0.26)', dark: 'rgba(226, 236, 250, 0.06)' },
  '--dsw-alias-bg-overlay': { light: 'rgba(255, 255, 255, 0.42)', dark: 'rgba(226, 236, 250, 0.1)' },
  '--dsw-alias-card-fill': { light: 'rgba(255, 255, 255, 0.34)', dark: 'rgba(226, 236, 250, 0.09)' },
  '--dsw-alias-card-fill-hover': { light: 'rgba(255, 255, 255, 0.48)', dark: 'rgba(226, 236, 250, 0.14)' },
  '--dsw-alias-bg-document-preview': { light: 'rgba(255, 255, 255, 0.3)', dark: 'rgba(226, 236, 250, 0.07)' },
  // The module-platform surface is the host's second-level glass: every
  // secondary panel, track and tile inside a card is painted with it — the forge
  // change-request rows, the plugin manager's cards, the shortcuts reference, the
  // trajectory tables (85 rules across 46 files). It was a flat `#FFFFFF` here, so
  // every one of those landed as a white slab on the glass. Translucent instead,
  // one step denser than a card so a nested surface still reads as raised.
  '--dsw-alias-bg-module-platform': { light: 'rgba(255, 255, 255, 0.34)', dark: 'rgba(226, 236, 250, 0.1)' },
  '--dsw-alias-bg-multi-select': { light: 'rgba(255, 255, 255, 0.46)', dark: 'rgba(226, 236, 250, 0.1)' },
  '--dsw-alias-bg-skeleton': { light: 'rgba(19, 45, 83, 0.08)', dark: 'rgba(148, 180, 220, 0.12)' },
  '--dsw-alias-bg-mask-1': { light: 'rgba(19, 37, 62, 0.3)', dark: 'rgba(4, 8, 14, 0.55)' },
  '--dsw-alias-bg-mask-2': { light: 'rgba(19, 37, 62, 0.12)', dark: 'rgba(4, 8, 14, 0.25)' },
  '--dsw-alias-bg-mask-3': { light: 'rgba(19, 37, 62, 0.3)', dark: 'rgba(4, 8, 14, 0.5)' },
  '--dsw-alias-bg-mask-drop': { light: 'rgba(244, 248, 253, 0.72)', dark: 'rgba(12, 18, 27, 0.7)' },

  // Hairlines and strokes.
  '--dsw-alias-border-l1': { light: 'rgba(19, 45, 83, 0.08)', dark: 'rgba(148, 180, 220, 0.08)' },
  '--dsw-alias-border-l2': { light: 'rgba(19, 45, 83, 0.14)', dark: 'rgba(148, 180, 220, 0.15)' },
  '--dsw-alias-border-l2-darkmode-thin': { light: 'rgba(19, 45, 83, 0.1)', dark: 'rgba(148, 180, 220, 0.1)' },
  '--dsw-alias-border-l3': { light: 'rgba(19, 45, 83, 0.22)', dark: 'rgba(148, 180, 220, 0.24)' },
  '--dsw-alias-border-l4': { light: 'rgba(19, 45, 83, 0.32)', dark: 'rgba(148, 180, 220, 0.34)' },
  '--dsw-alias-border-inverted': { light: 'rgba(19, 45, 83, 0.06)', dark: 'rgba(148, 180, 220, 0.12)' },
  '--dsw-alias-border-inverted2': { light: 'rgba(19, 45, 83, 0.08)', dark: 'rgba(148, 180, 220, 0.08)' },

  // Text ink.
  '--dsw-alias-label-primary': { light: '#13243E', dark: '#EAF2FC' },
  '--dsw-alias-label-secondary': { light: '#40597A', dark: '#AFC3DC' },
  '--dsw-alias-label-tertiary': { light: '#5D7696', dark: '#8399B5' },
  '--dsw-alias-label-caption': { light: '#7E93AC', dark: '#6B829F' },
  '--dsw-alias-label-dimmed': { light: '#C9D4E2', dark: '#4E5F76' },
  '--dsw-alias-label-primary-bluish': { light: '#2E5EB8', dark: '#BFD6F6' },
  '--dsw-alias-label-primary-dimmed': { light: '#1E3556', dark: '#D7E3F4' },
  '--dsw-alias-label-primary-inverted': { light: '#FFFFFF', dark: '#162130' },
  '--dsw-alias-label-primary-foreground': { light: '#FFFFFF', dark: '#FFFFFF' },

  // Brand (wordmark ink stays scheme ink; accents go business blue).
  '--dsw-alias-brand-primary': { light: '#13243E', dark: '#EAF2FC' },
  '--dsw-alias-brand-text': { light: '#13243E', dark: '#EAF2FC' },
  '--dsw-alias-brand-primary-invert': { light: '#FFFFFF', dark: '#0C121B' },
  '--dsw-alias-brand-primary-new-colorprimary-new-color': { light: '#3F76D8', dark: '#6E9BE8' },

  // States.
  '--dsw-alias-state-business-primary': { light: '#3F76D8', dark: '#6E9BE8' },
  '--dsw-alias-state-business-tertiary': { light: '#DCE9FB', dark: '#1D2C44' },
  '--dsw-alias-state-success-tertiary': { light: '#DDF3E4', dark: '#12271C' },
  '--dsw-alias-state-warn-tertiary': { light: '#FCEED6', dark: '#2A2416' },

  // Buttons: the primary action becomes business blue with white ink.
  '--dsw-alias-button-primary-fill': { light: '#3F76D8', dark: '#4A7FD9' },
  '--dsw-alias-button-primary-hover': { light: '#5C8DE0', dark: '#5E8FE6' },
  '--dsw-alias-button-primary-dimmed': { light: '#DCE9FB', dark: '#162130' },
  '--dsw-alias-button-info-fill': { light: '#3F76D8', dark: '#6E9BE8' },
  '--dsw-alias-button-info-hover': { light: '#5C8DE0', dark: '#7FA8EF' },
  '--dsw-alias-button-elevated-fill': { light: 'rgba(255, 255, 255, 0.52)', dark: 'rgba(226, 236, 250, 0.13)' },
  '--dsw-alias-button-floating-fill': { light: 'rgba(255, 255, 255, 0.56)', dark: 'rgba(226, 236, 250, 0.14)' },
  '--dsw-alias-button-floating-hover': { light: 'rgba(255, 255, 255, 0.5)', dark: 'rgba(226, 236, 250, 0.12)' },
  '--dsw-alias-button-contrast-fill': { light: '#26364D', dark: '#EAF2FC' },
  '--dsw-alias-button-ghost-active-fill': { light: 'rgba(255, 255, 255, 0.58)', dark: 'rgba(226, 236, 250, 0.16)' },
  '--dsw-alias-button-ghost-active-hover': { light: 'rgba(255, 255, 255, 0.5)', dark: 'rgba(226, 236, 250, 0.12)' },
  '--dsw-alias-button-ghost-active-border': { light: '#8FA3BC', dark: '#6B829F' },

  // Interaction fills.
  //
  // Every row, cell and cell-shaped control in the app answers the pointer through
  // this family, so what these hold decides whether a hover reads as the surface
  // lighting up or as a plate dropped on it. They were the brand blue at 8..20%: a
  // wash of a saturated business colour over a pale glass card is a blue rectangle
  // the eye reads as an overlay, and it stayed that same blue whatever theme was
  // chosen — the rows recoloured with the preset and the hover over them did not.
  //
  // Ink at low alpha is the neutral answer, and it is what the host itself uses on a
  // plain board. `accentTokens` replaces all of them with the theme's accent at the
  // same densities when the accent channel is on, so a crimson page gets a crimson
  // wash and an unthemed install gets a neutral one that reads on both schemes.
  '--dsw-alias-interactive-bg-hover': { light: 'rgba(19, 45, 83, 0.06)', dark: 'rgba(148, 180, 220, 0.08)' },
  '--dsw-alias-interactive-bg-hover-accent': { light: 'rgba(19, 45, 83, 0.1)', dark: 'rgba(148, 180, 220, 0.14)' },
  '--dsw-alias-interactive-bg-active': { light: 'rgba(19, 45, 83, 0.12)', dark: 'rgba(148, 180, 220, 0.18)' },
  '--dsw-alias-interactive-bg-hover-danger': { light: 'rgba(236, 19, 19, 0.05)', dark: 'rgba(242, 90, 90, 0.14)' },
  // The "solid" variant is the one the host documents as deliberately opaque so
  // content cannot bleed through. It is `#F0F5FB` — a pale blue plate, which is the
  // block the pointer put over an otherwise glass control. Glass at a high alpha
  // keeps the text legible and lets the surface behind it through.
  '--dsw-alias-interactive-bg-hover-solid': { light: 'rgba(255, 255, 255, 0.62)', dark: 'rgba(226, 236, 250, 0.14)' },

  // Markdown / code surfaces.
  '--dsw-alias-markdown-code-block': { light: 'rgba(255, 255, 255, 0.3)', dark: 'rgba(226, 236, 250, 0.07)' },
  '--dsw-alias-markdown-code-block-banner': { light: 'rgba(255, 255, 255, 0.4)', dark: 'rgba(226, 236, 250, 0.1)' },
  '--dsw-alias-markdown-inline-code': { light: 'rgba(19, 45, 83, 0.08)', dark: 'rgba(226, 236, 250, 0.12)' },
  '--dsw-alias-markdown-citation': { light: 'rgba(19, 45, 83, 0.07)', dark: 'rgba(226, 236, 250, 0.1)' },
  '--dsw-alias-markdown-tag': { light: 'rgba(19, 45, 83, 0.08)', dark: 'rgba(226, 236, 250, 0.1)' },
  '--dsw-alias-markdown-placeholder': { light: 'rgba(19, 45, 83, 0.07)', dark: 'rgba(226, 236, 250, 0.08)' },
  '--dsw-alias-markdown-code-segment-selected': { light: 'rgba(255, 255, 255, 0.46)', dark: 'rgba(226, 236, 250, 0.14)' },
  '--dsw-alias-markdown-code-segment-unselected': { light: 'rgba(255, 255, 255, 0.2)', dark: 'rgba(226, 236, 250, 0.05)' },

  // The forge change-request rows declare their own surface variable on top of
  // the module-platform fill; both are cleared or softened in the stylesheet so a
  // row reads as a pane of the card it sits in. See the secondary-glass section
  // in aqua.module.css.

  // Scrollbars. Neutral ink, never the brand blue: a tinted bar reads as a
  // control floating over the glass, while a low-alpha ink reads as the surface
  // itself being thicker there. The geometry (a wider lane, a padded floating
  // thumb, a specular highlight) is set in the stylesheet — see the scrollbar
  // section in aqua.module.css.
  '--dsw-alias-scrollbar-bg-l1': { light: 'rgba(19, 45, 83, 0.2)', dark: 'rgba(148, 180, 220, 0.24)' },
  '--dsw-alias-scrollbar-bg-l2': { light: 'rgba(19, 45, 83, 0.28)', dark: 'rgba(148, 180, 220, 0.32)' },
  '--dsw-alias-scrollbar-hover-l1': { light: 'rgba(19, 45, 83, 0.34)', dark: 'rgba(148, 180, 220, 0.4)' },
  '--dsw-alias-scrollbar-hover-l2': { light: 'rgba(19, 45, 83, 0.42)', dark: 'rgba(148, 180, 220, 0.48)' },

  // Specific surfaces. The sidebar root fill goes transparent — the glass
  // panel styling lives on the column itself, so no double tint.
  '--dsw-specific-sidebar-fill': { light: 'transparent', dark: 'transparent' },
  // The settings sheet's selected row and its hover. Both were flat pale blues, so
  // this one panel kept two solid chips under any preset. Ink for the unthemed
  // install, the theme's accent when one is chosen (see `accentTokens`).
  '--dsw-specific-sidebar-nav-item-active': { light: 'rgba(19, 45, 83, 0.1)', dark: 'rgba(148, 180, 220, 0.14)' },
  '--dsw-specific-sidebar-nav-item-hover': { light: 'rgba(19, 45, 83, 0.06)', dark: 'rgba(148, 180, 220, 0.08)' },
  // Tint, not fill: the user-question "recommended" chip paints this token as
  // its background while its text uses --dsw-alias-button-info-fill, so a blue
  // value here would swallow the label (background === color).
  '--dsw-specific-sidebar-nav-item-active-accent': { light: '#DCE9FB', dark: '#1D2C44' },
  '--dsw-specific-input-major': { light: 'rgba(255, 255, 255, 0.46)', dark: 'rgba(226, 236, 250, 0.1)' },
  '--dsw-specific-login-input': { light: 'rgba(255, 255, 255, 0.36)', dark: 'rgba(226, 236, 250, 0.08)' },
  // The upload progress track: the host paints it black at 8% on both boards,
  // which vanishes on the dark glass and reads as a dark bar on the light one.
  '--dsw-specific-file-upload-track': { light: 'rgba(19, 45, 83, 0.14)', dark: 'rgba(226, 236, 250, 0.18)' },
  // The menu surface: popovers, the queue dock, the todo panel, the goal bar, the
  // Cordis panel and the forge step cards all paint it, usually behind their own
  // `--dsw-menu-backdrop-filter`. A flat value made each of those an opaque plate
  // on the glass; translucent lets the blur they already declare do its work.
  '--dsw-specific-menu': { light: 'rgba(234, 241, 249, 0.55)', dark: 'rgba(22, 33, 48, 0.6)' },
  '--dsw-specific-selector': { light: 'rgba(19, 45, 83, 0.07)', dark: 'rgba(226, 236, 250, 0.1)' },
  '--dsw-specific-bubble': { light: 'rgba(255, 255, 255, 0.42)', dark: 'rgba(226, 236, 250, 0.1)' },
  '--dsw-specific-bubble-highlight': { light: 'rgba(255, 255, 255, 0.52)', dark: 'rgba(226, 236, 250, 0.14)' },
  '--dsw-specific-tip': { light: 'rgba(19, 45, 83, 0.07)', dark: 'rgba(226, 236, 250, 0.1)' },
  '--dsw-alias-toast-bg': { light: '#1B3256', dark: '#1C2A3D' },
  '--dsw-alias-tooltip-bg': { light: '#13243E', dark: '#162130' },

  // Elevation shadows (blue-tinted depth).
  '--dsw-shadow-lv1': { light: '0 2px 4px rgba(19, 45, 83, 0.06)', dark: '0 2px 4px rgba(2, 6, 14, 0.5)' },
  '--dsw-shadow-lv1-blur': { light: '0 4px 12px rgba(19, 45, 83, 0.05)', dark: '0 4px 12px rgba(2, 6, 14, 0.4)' },
  '--dsw-shadow-lv2': {
    light: '0 4px 12px rgba(19, 45, 83, 0.05), 0 2px 8px rgba(19, 45, 83, 0.06)',
    dark: '0 4px 12px rgba(2, 6, 14, 0.4), 0 2px 8px rgba(2, 6, 14, 0.35)',
  },
  '--dsw-shadow-lv3': {
    light: '0 0 1px rgba(19, 45, 83, 0.08), 0 12px 32px rgba(19, 45, 83, 0.12)',
    dark: '0 0 1px rgba(2, 6, 14, 0.6), 0 12px 32px rgba(2, 6, 14, 0.55)',
  },
}

/** Read the persisted enable flag (absent storage means on). */
function readEnabled(): boolean {
  try {
    const raw = localStorage.getItem(AQUA_ENABLED_KEY)
    return raw === null ? DEFAULT_ENABLED : raw === 'true'
  } catch {
    return DEFAULT_ENABLED
  }
}

/** Persist the enable flag (storage failures keep the in-memory state). */
function writeEnabled(value: boolean): void {
  try {
    localStorage.setItem(AQUA_ENABLED_KEY, String(value))
  } catch {
    /* in-memory state still applies for this tab */
  }
}

/** Color scheme a wallpaper slot belongs to. */
export type AquaScheme = 'light' | 'dark'

/**
 * Which backdrop paints.
 *
 * `image` and `video` are separate modes rather than one `wallpaper`: a picture
 * already chosen should not switch to the film branch because a film was picked
 * later, and the library only has to list the kind the reader asked for.
 */
export type BackdropSource = 'fluid' | 'image' | 'video'

/** One scheme's wallpaper: the media plus its tuning knobs. */
export interface AquaWallpaperSettings {
  /** Image data URL, `idb:<id>` / `fsa:<name>` video marker, or '' (unset). */
  image: string
  /** Wallpaper blur radius, px. */
  blur: number
  /** Wallpaper frost veil, 0-100. */
  frost: number
  /** Video wallpaper blur radius, px (0 = crisp, 40 = heavy acrylic). */
  videoBlur: number
  /** Video wallpaper brightness, 0-100 (100 = fully lit, 0 = deepest dim). */
  videoBrightness: number
}

/** Tunable layer knobs, persisted independently of the enable flag. */
export interface AquaSettings {
  /** Glass backdrop blur radius, px. */
  blur: number
  /** Glass fill opacity, 0-100 (50 = the shipped look; drives the frost multiplier). */
  frost: number
  /**
   * Glass brightness, -100..100, 0 = the shipped look; right brightens, left dims.
   *
   * One value per scheme: light and dark are tuned against different boards. Drives
   * `--dsh-aqua-glass-lift` (raises the fill opacity) and `--dsh-aqua-glass-dim`
   * (mixes the fill toward ink).
   */
  glassBrightness: Record<AquaScheme, number>
  /**
   * Popup / submenu surface opacity, 0-100, 60 = the shipped look; lower is clearer.
   *
   * Independent of the card frost: popups float over dense content and need their
   * own fill strength, so one knob drives `--dsh-aqua-menu-opacity`.
   */
  menuOpacity: number
  /**
   * Fluid hue, degrees (0-360), one value per scheme.
   *
   * The light and dark boards are not the same photograph: a hue that reads as
   * deep water on the dark canvas turns into a pale wash on the light one. They
   * used to share one number, so tuning one moved the other; each scheme keeps
   * its own now, exactly like the brightness and the wallpapers.
   */
  fluidHue: Record<AquaScheme, number>
  /** Fluid depth, 0-100, one value per scheme (0 = deep saturated, 100 = pale). */
  fluidDepth: Record<AquaScheme, number>
  /**
   * Background brightness, 0-100, one value per scheme AND per backdrop source
   * (0 = pure black, 50 = transparent, 100 = pure white).
   *
   * It used to be a single number driving one knob that flipped its half-range
   * with the resolved scheme, which meant tuning light also moved dark. The two
   * schemes are tuned against different boards, so they keep separate values now
   * and each knob only offers the half that makes sense for its scheme.
   *
   * The source is the third axis because the three backdrops are three different
   * pictures: a dim that reads well over the fluid board flattens a photograph, and
   * a bright wash that helps a pale image blows the water out. One shared number
   * meant tuning one source silently retuned the other two.
   */
  bgBrightness: Record<BackdropSource, Record<AquaScheme, number>>
  /** Backdrop source: the living fluid board or a custom wallpaper. */
  background: BackdropSource
  /** Per-scheme wallpapers: light mode draws one, dark mode the other. */
  wallpapers: Record<AquaScheme, AquaWallpaperSettings>
  /** Particle whale in the chat area center (the harness hero fish). */
  whale: boolean
  /**
   * Whale ink: follow the resolved scheme, or the two colours below.
   *
   * The engine has always picked its own ink per scheme — near-white on the
   * dark board, gray on the light one — because the same colour cannot read on
   * both. That stays the default; \`custom\` is for the case the scheme ink
   * cannot serve, and it keeps one colour per scheme for the same reason.
   */
  whaleInk: 'scheme' | 'custom'
  /** Custom whale ink on the light board, a \`#rrggbb\` string. */
  whaleInkLight: string
  /** Custom whale ink on the dark board, a \`#rrggbb\` string. */
  whaleInkDark: string
  /** Ambient marine life (fish / bubbles / plankton). */
  critters: boolean
  /** Interactive mesh (the site's dot-grid with pointer repel). */
  mesh: boolean
  /** Cursor spotlight glow that follows the pointer over the glass panes. */
  spotlight: boolean
  /** Hover press-down: the pane under the cursor sinks a touch (tactile depth). */
  press: boolean
  /**
   * Keep the text crisp while a pane is pressed — the answer every pane follows.
   *
   * The transcript carries a 1px halo (a shadow with a 1px blur radius) so the prose
   * stays legible over a wallpaper. That halo has to be re-rasterised whenever the
   * layer under it is transformed, and a rotated layer samples it at a different rate
   * than it was drawn at, which is the fuzz a reader sees the instant the pointer lands
   * on a pane.
   *
   * This is the DEFAULT, not the whole answer: each pane's own card offers 跟随全局,
   * 保持清晰 and 保持光晕, so a rail of icon-sized labels can keep its halo while a
   * column of prose drops it. The switch lives here because 跟随全局 has to follow
   * something.
   */
  pressStill: boolean
  /** Still time in ms before a resting hover lets go of the press. */
  pressStillMs: number
  /** Page edge fade: a 13px frosted strip at the top and bottom of the app. */
  edgeFade: boolean
  /**
   * Soft white rim around the fish on a photo / film wallpaper.
   *
   * A `drop-shadow` filter is a per-frame paint cost on every fish, so it is off
   * by default and only switched on when the page carries it.
   */
  fishGlow: boolean
  /**
   * Liquid glass selected capsule: the active tab, sidebar row and segmented
   * control get a clear glass droplet with a flowing rim instead of a flat fill.
   */
  liquid: boolean
  /**
   * Per-effect colour, size and density, one set per scheme.
   *
   * Every decoration answers the same three questions and every one is tuned
   * against a different board per scheme, so the shape is shared and the values
   * are not. `EFFECT_DEFAULTS` holds the shipped values.
   */
  tuning: Record<EffectId, EffectTuning>
  /**
   * Per-region hover press, one record per pane.
   *
   * The panes differ in size and in how much room they have to move, so one tip
   * angle cannot mean the same thing on all of them. A region either inherits the
   * global pair, falls back to the shipped preset, or carries its own numbers.
   */
  regions: Record<PressRegion, RegionTuning>
  /**
   * Per-layer and per-region glass blur / frost.
   *
   * The material page's blur and frost are the global pair; a layer or a pane can
   * carry its own pair instead, or follow the layer above it.
   */
  blurLayers: Record<BlurLayer, BlurLayerTuning>
  blurRegions: Record<BlurRegion, BlurTuning>
  /**
   * Font family choice per role: a preset id, or `imported:<fontId>`.
   *
   * The resulting STACK goes to the host (`setFontFamily`), so 设置 → 外观 and
   * this page edit one value. The id is kept here because the host only stores
   * the stack, and a stack cannot say which preset produced it.
   */
  fonts: Record<FontRole, string>
  /** Weights and the explanatory-text channel, per scheme. None of it has a host
   * equivalent, so it lands as custom properties the skin reads. */
  typography: TypographyTuning
  /** The ink palettes, the per-region weights and the line rhythm. */
  text: TextSettings
  /** The chosen theme preset, and which channels it drives. */
  theme: ThemeSettings
}

/** First-run wallpaper slot: no media, neutral knobs. */
const WALLPAPER_DEFAULTS: AquaWallpaperSettings = {
  image: '',
  blur: 0,
  frost: 0,
  videoBlur: 6,
  videoBrightness: 45,
}

/** Shipped defaults — what a first-time install sees (the tuned look). */
const SETTINGS_DEFAULTS: AquaSettings = {
  blur: 20,
  frost: 7,
  glassBrightness: { light: 0, dark: 0 },
  menuOpacity: 60,
  bgBrightness: { fluid: { light: 50, dark: 50 }, image: { light: 50, dark: 50 }, video: { light: 50, dark: 50 } },
  background: 'fluid',
  wallpapers: { light: { ...WALLPAPER_DEFAULTS }, dark: { ...WALLPAPER_DEFAULTS } },
  whale: true,
  whaleInk: 'scheme',
  whaleInkLight: '#3f5a7d',
  whaleInkDark: '#dceeff',
  critters: true,
  mesh: true,
  spotlight: true,
  press: true,
  pressStill: false,
  pressStillMs: PRESS_STILL_DEFAULT,
  edgeFade: true,
  fishGlow: false,
  liquid: true,
  tuning: {
    critters: EFFECT_DEFAULTS.critters,
    mesh: EFFECT_DEFAULTS.mesh,
    spotlight: EFFECT_DEFAULTS.spotlight,
    press: EFFECT_DEFAULTS.press,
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
  fonts: { text: 'theme', code: 'theme', terminal: 'theme' },
  typography: TYPOGRAPHY_DEFAULTS,
  text: TEXT_DEFAULTS,
  theme: THEME_DEFAULTS,
  fluidHue: { light: 320, dark: 320 },
  fluidDepth: { light: 25, dark: 25 },
}

/** Numeric knob keys and their localStorage names. */
const NUMERIC_KEYS = {
  blur: 'dsh.ui-aqua.blur',
  frost: 'dsh.ui-aqua.frost',
  menuOpacity: 'dsh.ui-aqua.menuOpacity',
} as const
type NumericKey = keyof typeof NUMERIC_KEYS

/** Per-scheme glass brightness keys, -100..100, 0 = shipped. */
const GLASS_BRIGHTNESS_KEYS: Record<AquaScheme, string> = {
  light: 'dsh.ui-aqua.glassBrightnessLight',
  dark: 'dsh.ui-aqua.glassBrightnessDark',
}

/** Wallpaper knob names: the numeric keys owned by one scheme's slot. */
type WallpaperKnob = 'blur' | 'frost' | 'videoBlur' | 'videoBrightness'

const BACKGROUND_KEY = 'dsh.ui-aqua.background'
/**
 * Background brightness, one key per scheme. The single shared
 * `dsh.ui-aqua.bgBrightness` is still read once as the seed for both, so an
 * upgrade keeps the value the user had tuned instead of snapping to 50.
 */
const BG_BRIGHTNESS_KEYS: Record<BackdropSource, Record<AquaScheme, string>> = {
  fluid: { light: 'dsh.ui-aqua.bgBrightnessLight', dark: 'dsh.ui-aqua.bgBrightnessDark' },
  image: { light: 'dsh.ui-aqua.bgBrightnessImageLight', dark: 'dsh.ui-aqua.bgBrightnessImageDark' },
  video: { light: 'dsh.ui-aqua.bgBrightnessVideoLight', dark: 'dsh.ui-aqua.bgBrightnessVideoDark' },
}
/** The pre-split single key, read as the first-run seed for both slots. */
const LEGACY_BG_BRIGHTNESS_KEY = 'dsh.ui-aqua.bgBrightness'
/** Every brightness key, for the cross-tab watcher: one entry per source and scheme. */
const BG_SOURCE_KEYS: ReadonlySet<string> = new Set(
  Object.values(BG_BRIGHTNESS_KEYS).flatMap(pair => Object.values(pair)),
)
/**
 * Fluid knobs, one key per scheme. The single shared keys are still read as the
 * first-run seed, so an upgrade keeps the hue and depth the user had tuned.
 */
const FLUID_KEYS: Record<'fluidHue' | 'fluidDepth', Record<AquaScheme, string>> = {
  fluidHue: { light: 'dsh.ui-aqua.fluidHueLight', dark: 'dsh.ui-aqua.fluidHueDark' },
  fluidDepth: { light: 'dsh.ui-aqua.fluidDepthLight', dark: 'dsh.ui-aqua.fluidDepthDark' },
}
/** The pre-split shared keys, read as the first-run seed for both slots. */
const LEGACY_FLUID_KEYS: Record<'fluidHue' | 'fluidDepth', string> = {
  fluidHue: 'dsh.ui-aqua.fluidHue',
  fluidDepth: 'dsh.ui-aqua.fluidDepth',
}

/** Wallpaper slots: dark keeps the historic key, because before the split it
 *  owned the only wallpaper (an upgrade therefore lands as the dark one). */
const WALLPAPER_KEYS: Record<AquaScheme, string> = {
  light: 'dsh.ui-aqua.wallpaperLight',
  dark: 'dsh.ui-aqua.wallpaper',
}
/** Pre-split per-knob keys, still read as the first-run slot defaults. */
const LEGACY_KNOB_KEYS: Record<WallpaperKnob, string> = {
  blur: 'dsh.ui-aqua.wallpaperBlur',
  frost: 'dsh.ui-aqua.wallpaperFrost',
  videoBlur: 'dsh.ui-aqua.videoBlur',
  videoBrightness: 'dsh.ui-aqua.videoBrightness',
}
const WHALE_KEY = 'dsh.ui-aqua.whale'
const WHALE_INK_KEY = 'dsh.ui-aqua.whaleInk'
const WHALE_INK_LIGHT_KEY = 'dsh.ui-aqua.whaleInkLight'
const WHALE_INK_DARK_KEY = 'dsh.ui-aqua.whaleInkDark'
const CRITTERS_KEY = 'dsh.ui-aqua.critters'
const MESH_KEY = 'dsh.ui-aqua.mesh'
const SPOTLIGHT_KEY = 'dsh.ui-aqua.spotlight'
const PRESS_KEY = 'dsh.ui-aqua.press'
const PRESS_STILL_KEY = 'dsh.ui-aqua.pressStill'
const PRESS_STILL_MS_KEY = 'dsh.ui-aqua.pressStillMs'
const EDGE_FADE_KEY = 'dsh.ui-aqua.edgeFade'
const FISH_GLOW_KEY = 'dsh.ui-aqua.fishGlow'
const LIQUID_KEY = 'dsh.ui-aqua.liquid'

/**
 * Per-effect tuning, one JSON blob per effect.
 *
 * One key per effect rather than one per knob: the values are read together and
 * written together, and a field added later falls back to `EFFECT_DEFAULTS`
 * without a migration step.
 */
function tuningKey(id: EffectId): string {
  return `dsh.ui-aqua.tuning.${id}`
}

function regionKey(id: PressRegion): string {
  return `dsh.ui-aqua.region.${id}`
}

function blurLayerKey(layer: BlurLayer): string {
  return `dsh.ui-aqua.blurLayer.${layer}`
}

function blurRegionKey(id: BlurRegion): string {
  return `dsh.ui-aqua.blurRegion.${id}`
}

const FONTS_KEY = 'dsh.ui-aqua.fonts'
const TYPOGRAPHY_KEY = 'dsh.ui-aqua.typography'
const TEXT_KEY = 'dsh.ui-aqua.text'
const THEME_KEY = 'dsh.ui-aqua.theme'

/**
 * The CSS stack one pick stands for.
 *
 * A preset carries its stack; an imported font carries the family read out of
 * its own `name` table, with the preset stacks behind it so a face that lacks a
 * glyph still renders. `theme` yields `''`, which the host reads as "use your
 * own stack" — that is how the option keeps meaning what it says.
 * @param role - which role.
 * @param pick - preset id, or `imported:<fontId>`.
 * @param imported - the imported fonts, so an id resolves to a family.
 * @returns the family list to hand the host.
 */
function fontStackOf(role: FontRole, pick: string, imported: readonly ImportedFont[]): string {
  const importedId = pick.startsWith('imported:') ? pick.slice('imported:'.length) : null
  if (importedId !== null) {
    const found = imported.find(item => item.id === importedId)
    if (found === undefined) return ''
    const tail = presetsFor(role).filter(preset => preset.stack !== '').slice(0, 2).map(preset => preset.stack)
    return [`"${found.family}"`, ...tail].join(', ')
  }
  const preset = presetsFor(role).find(entry => entry.id === pick)
  return preset === undefined ? '' : preset.stack
}

/** Read the three font picks; anything unknown falls back to the theme stack. */
function readFonts(): Record<FontRole, string> {
  let stored: Partial<Record<FontRole, string>> = {}
  try {
    const raw = localStorage.getItem(FONTS_KEY)
    if (raw !== null) stored = JSON.parse(raw) as Partial<Record<FontRole, string>>
  } catch {
    /* a corrupt blob falls back to the shipped picks */
  }
  const pick = (role: FontRole): string => {
    const value = stored[role]
    if (typeof value !== 'string' || value === '') return 'theme'
    return value
  }
  return { text: pick('text'), code: pick('code'), terminal: pick('terminal') }
}

/** Store the three font picks. */
function writeFonts(value: Record<FontRole, string>): void {
  try {
    localStorage.setItem(FONTS_KEY, JSON.stringify(value))
  } catch {
    /* in-memory state still applies */
  }
}

/** Read the weights and the hint channel, clamped to their specs. */
function readTypography(): TypographyTuning {
  let stored: Partial<TypographyTuning> = {}
  try {
    const raw = localStorage.getItem(TYPOGRAPHY_KEY)
    if (raw !== null) stored = JSON.parse(raw) as Partial<TypographyTuning>
  } catch {
    /* a corrupt blob falls back to the shipped weights */
  }
  const weight = (role: WeightRole): Record<EffectScheme, number> => {
    const slot = (stored.weight?.[role] ?? {}) as Partial<Record<EffectScheme, number>>
    const spec = WEIGHT_SPECS[role]
    return {
      light: clampWeight(Number(slot.light ?? spec.default), spec),
      dark: clampWeight(Number(slot.dark ?? spec.default), spec),
    }
  }
  const opacity = (stored.hintOpacity ?? {}) as Partial<Record<EffectScheme, number>>
  const one = (raw: unknown): number => {
    const parsed = Number(raw)
    if (!Number.isFinite(parsed)) return HINT_OPACITY.default
    const snapped = Math.round(parsed / HINT_OPACITY.step) * HINT_OPACITY.step
    return Math.min(HINT_OPACITY.max, Math.max(HINT_OPACITY.min, snapped))
  }
  return {
    weight: { body: weight('body'), heading: weight('heading'), hint: weight('hint') },
    hintOpacity: { light: one(opacity.light), dark: one(opacity.dark) },
  }
}

/** Store the weights and the hint channel. */
function writeTypography(value: TypographyTuning): void {
  try {
    localStorage.setItem(TYPOGRAPHY_KEY, JSON.stringify(value))
  } catch {
    /* in-memory state still applies */
  }
}

/**
 * The three colours the settings blob carried before the ink tree.
 *
 * Read once, folded into the tree, and never written back. Kept as its own type rather
 * than as optional fields on {@link TextSettings} so nothing can accidentally keep
 * painting them: the tree is the only thing the stylesheet obeys.
 */
interface LegacyInk {
  chatInk?: unknown
  chatInkLight?: unknown
  chatInkDark?: unknown
  hintInk?: Partial<Record<EffectScheme, unknown>>
  captionInk?: Partial<Record<EffectScheme, unknown>>
}

/** Read the ink palettes, the region weights and the line rhythm. */
function readText(): TextSettings {
  let stored: Partial<TextSettings> = {}
  try {
    const raw = localStorage.getItem(TEXT_KEY)
    if (raw !== null) stored = JSON.parse(raw) as Partial<TextSettings>
  } catch {
    /* a corrupt blob falls back to the shipped values */
  }
  const ink = (value: unknown, fallback: string): string =>
    typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value) ? value : fallback
  const regions = (stored.regions ?? {}) as Partial<Record<InkRegion, unknown>>
  const layers = normaliseLayers(stored.layers)
  // The three colours stored before the ink tree existed, moved into it once.
  //
  // The direction each one maps to is the depth it actually reached: the conversation's
  // own ink was scoped to the transcript, so it becomes the conversation layer's body;
  // the hint and caption were document-wide tokens, so they become the window's. After
  // this the old fields are unused — leaving them live would give one colour two
  // sources and let a pane show 跟随预设 while a stale property painted something else.
  const legacy = stored as LegacyInk
  if (stored.layers === undefined) {
    const keep = (value: unknown): string =>
      (typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value) ? value : '')
    if (legacy.chatInk === 'custom') {
      layers.session.body = {
        mode: 'custom',
        light: ink(legacy.chatInkLight, TEXT_DEFAULTS.layers.session.body.light),
        dark: ink(legacy.chatInkDark, TEXT_DEFAULTS.layers.session.body.dark),
        family: '',
        weight: 0,
        size: 0,
        opacity: 0, leading: 0
      }
    }
    const carried: ReadonlyArray<[InkRole, Partial<Record<EffectScheme, unknown>>]> = [
      ['hint', legacy.hintInk ?? {}],
      ['caption', legacy.captionInk ?? {}],
    ]
    for (const [role, source] of carried) {
      const light = keep(source.light)
      const dark = keep(source.dark)
      if (light === '' && dark === '') continue
      layers.window[role] = { mode: 'custom', light, dark, family: '', weight: 0, size: 0, opacity: 0, leading: 0 }
    }
  }
  return {
    regions: {
      sidebar: normaliseRegionWeight(regions.sidebar),
      rightbar: normaliseRegionWeight(regions.rightbar),
      composer: normaliseRegionWeight(regions.composer),
      header: normaliseRegionWeight(regions.header),
      env: normaliseRegionWeight(regions.env),
      dialog: normaliseRegionWeight(regions.dialog),
      viewer: normaliseRegionWeight(regions.viewer),
    },
    lineHeight: clampLineHeight(Number(stored.lineHeight ?? LINE_HEIGHT.default)),
    hintFamily: typeof stored.hintFamily === 'string' ? stored.hintFamily : '',
    scopes: {
      code: normaliseScope((stored as { scopes?: { code?: unknown } }).scopes?.code),
      terminal: normaliseScope((stored as { scopes?: { terminal?: unknown } }).scopes?.terminal),
    },
    layers: normaliseLayers(stored.layers),
  }
}

/** Store the ink palettes, the region weights and the line rhythm. */
function writeText(value: TextSettings): void {
  try {
    localStorage.setItem(TEXT_KEY, JSON.stringify(value))
  } catch {
    /* in-memory state still applies */
  }
}

/** Read the theme preset and its channel switches. */
function readTheme(): ThemeSettings {
  try {
    const raw = localStorage.getItem(THEME_KEY)
    return raw === null ? { ...THEME_DEFAULTS, channels: { ...THEME_DEFAULTS.channels } } : normaliseTheme(JSON.parse(raw))
  } catch {
    return { ...THEME_DEFAULTS, channels: { ...THEME_DEFAULTS.channels } }
  }
}

/** Store the theme preset and its channel switches. */
function writeTheme(value: ThemeSettings): void {
  try {
    localStorage.setItem(THEME_KEY, JSON.stringify(value))
  } catch {
    /* in-memory state still applies */
  }
}

/** Read one region's press, filling anything missing from the defaults. */
function readRegion(id: PressRegion): RegionTuning {
  try {
    const raw = localStorage.getItem(regionKey(id))
    return normaliseRegion(id, raw === null ? null : JSON.parse(raw))
  } catch {
    /* a corrupt blob falls back to the shipped values */
    return REGION_DEFAULTS[id]
  }
}

/** Store one region's press. */
function writeRegion(id: PressRegion, value: RegionTuning): void {
  try {
    localStorage.setItem(regionKey(id), JSON.stringify(value))
  } catch {
    /* in-memory state still applies */
  }
}

/** Read one layer's glass blur / frost. */
function readBlurLayer(layer: BlurLayer): BlurLayerTuning {
  try {
    const raw = localStorage.getItem(blurLayerKey(layer))
    return normaliseBlurLayer(layer, raw === null ? null : JSON.parse(raw))
  } catch {
    return BLUR_LAYER_DEFAULTS[layer]
  }
}

/** Store one layer's glass blur / frost. */
function writeBlurLayer(layer: BlurLayer, value: BlurLayerTuning): void {
  try {
    localStorage.setItem(blurLayerKey(layer), JSON.stringify(value))
  } catch {
    /* in-memory state still applies */
  }
}

/** Read one region's glass blur / frost. */
function readBlurRegion(id: BlurRegion): BlurTuning {
  try {
    const raw = localStorage.getItem(blurRegionKey(id))
    return normaliseBlurRegion(id, raw === null ? null : JSON.parse(raw))
  } catch {
    return BLUR_DEFAULTS[id]
  }
}

/** Store one region's glass blur / frost. */
function writeBlurRegion(id: BlurRegion, value: BlurTuning): void {
  try {
    localStorage.setItem(blurRegionKey(id), JSON.stringify(value))
  } catch {
    /* in-memory state still applies */
  }
}

/** Read one effect's tuning, filling anything missing from the defaults. */
function readTuning(id: EffectId): EffectTuning {
  const base = EFFECT_DEFAULTS[id]
  let stored: Partial<EffectTuning> = {}
  try {
    const raw = localStorage.getItem(tuningKey(id))
    if (raw !== null) stored = JSON.parse(raw) as Partial<EffectTuning>
  } catch {
    /* a corrupt blob falls back to the shipped values */
  }
  const schemeOf = (value: unknown, fallback: Record<EffectScheme, number>): Record<EffectScheme, number> => {
    const record = (value ?? {}) as Partial<Record<EffectScheme, number>>
    return {
      light: clampTuning(Number(record.light ?? fallback.light), 0.2, 2.5, fallback.light),
      dark: clampTuning(Number(record.dark ?? fallback.dark), 0.2, 2.5, fallback.dark),
    }
  }
  const colourOf = (value: unknown, fallback: Record<EffectScheme, string>): Record<EffectScheme, string> => {
    const record = (value ?? {}) as Partial<Record<EffectScheme, string>>
    return {
      light: normaliseColour(String(record.light ?? '')) ?? fallback.light,
      dark: normaliseColour(String(record.dark ?? '')) ?? fallback.dark,
    }
  }
  return {
    mode: stored.mode === 'custom' ? 'custom' : 'scheme',
    colour: colourOf(stored.colour, base.colour),
    scale: schemeOf(stored.scale, base.scale),
    density: schemeOf(stored.density, base.density),
  }
}

/** Persist one effect's tuning. */
function writeTuning(id: EffectId, value: EffectTuning): void {
  try {
    localStorage.setItem(tuningKey(id), JSON.stringify(value))
  } catch {
    /* in-memory state still applies */
  }
}

/** Clamp a numeric knob into its sane range. */
function clampSetting(key: NumericKey, value: number): number {
  if (key === 'menuOpacity') return Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : SETTINGS_DEFAULTS.menuOpacity
  const max = key === 'blur' ? 40 : 100
  return Number.isFinite(value) ? Math.min(max, Math.max(0, value)) : SETTINGS_DEFAULTS[key]
}

/** Clamp one scheme's glass brightness (-100..100). */
function clampGlassBrightness(value: number): number {
  return Number.isFinite(value) ? Math.min(100, Math.max(-100, Math.round(value))) : 0
}

/** Read one scheme's glass brightness. */
function readGlassBrightness(scheme: AquaScheme): number {
  try {
    const raw = localStorage.getItem(GLASS_BRIGHTNESS_KEYS[scheme])
    return raw === null ? 0 : clampGlassBrightness(Number(raw))
  } catch {
    return 0
  }
}

/** Persist one scheme's glass brightness. */
function writeGlassBrightness(scheme: AquaScheme, value: number): void {
  try {
    localStorage.setItem(GLASS_BRIGHTNESS_KEYS[scheme], String(value))
  } catch {
    /* in-memory state still applies */
  }
}

/** Clamp the background brightness (0-100). */
function clampBrightness(value: number): number {
  return Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : 50
}

/** Clamp a wallpaper slot knob into its sane range. */
function clampWallpaperKnob(key: WallpaperKnob, value: number): number {
  const max = key === 'blur' || key === 'videoBlur' ? 40 : 100
  return Number.isFinite(value) ? Math.min(max, Math.max(0, value)) : WALLPAPER_DEFAULTS[key]
}

/** Read one numeric knob from localStorage (absent/parse failure means the default). */
function readSetting(key: NumericKey): number {
  try {
    const raw = localStorage.getItem(NUMERIC_KEYS[key])
    return raw === null ? SETTINGS_DEFAULTS[key] : clampSetting(key, Number(raw))
  } catch {
    return SETTINGS_DEFAULTS[key]
  }
}

/** Persist one numeric knob (storage failures keep the in-memory state). */
function writeSetting(key: NumericKey, value: number): void {
  try {
    localStorage.setItem(NUMERIC_KEYS[key], String(value))
  } catch {
    /* in-memory state still applies for this tab */
  }
}

/** Read the backdrop source ('fluid' or 'wallpaper'). */
function readBackground(): BackdropSource {
  try {
    const raw = localStorage.getItem(BACKGROUND_KEY)
    if (raw === 'image' || raw === 'video') return raw
    // An older build could leave the one-mode-era word behind; it means the slot
    // decides, which is the picture branch. Anything else is the fluid board.
    // The one-mode era stored 'wallpaper'. It painted whatever the slot held, and
    // every slot that era left behind also wrote that key, so the legacy value is
    // read as the picture mode; a film slot keeps working because the live source is
    // resolved from the media as well.
    return raw === 'wallpaper' ? 'image' : 'fluid'
  } catch {
    return 'fluid'
  }
}

/** Persist the backdrop source. */
function writeBackground(value: BackdropSource): void {
  try {
    localStorage.setItem(BACKGROUND_KEY, value)
  } catch {
    /* in-memory state still applies */
  }
}

/**
 * Read one slot's background brightness.
 *
 * Order: that source and scheme's own key, then the fluid pair's key (the pair the
 * single-value era wrote, so an upgrade keeps the number the user had tuned for the
 * board they were looking at), then the pre-split shared key, then 50.
 * @param source - which backdrop the slot belongs to.
 * @param scheme - which scheme's value to read.
 * @returns the clamped brightness.
 */
function readBgBrightness(source: BackdropSource, scheme: AquaScheme): number {
  const fallback = SETTINGS_DEFAULTS.bgBrightness[source][scheme]
  try {
    const own = localStorage.getItem(BG_BRIGHTNESS_KEYS[source][scheme])
    if (own !== null) return clampBrightness(Number(own))
    if (source !== 'fluid') {
      // The fluid pair is where the one-pair era stored everything, and a reader
      // who tuned it was looking at whichever source was selected at the time.
      const fluid = localStorage.getItem(BG_BRIGHTNESS_KEYS.fluid[scheme])
      if (fluid !== null) return clampBrightness(Number(fluid))
    }
    const legacy = localStorage.getItem(LEGACY_BG_BRIGHTNESS_KEY)
    if (legacy !== null) return clampBrightness(Number(legacy))
    return fallback
  } catch {
    return fallback
  }
}

/** Persist one slot's background brightness. */
function writeBgBrightness(source: BackdropSource, scheme: AquaScheme, value: number): void {
  try {
    localStorage.setItem(BG_BRIGHTNESS_KEYS[source][scheme], String(value))
  } catch {
    /* in-memory state still applies */
  }
}

/** Clamp one of the per-scheme fluid knobs into its range. */
function clampSchemeSetting(key: 'fluidHue' | 'fluidDepth', value: number): number {
  const max = key === 'fluidHue' ? 360 : 100
  return Number.isFinite(value) ? Math.min(max, Math.max(0, value)) : SETTINGS_DEFAULTS[key].light
}

/**
 * Read one scheme's fluid knob.
 *
 * Order: that scheme's own key, then the pre-split shared key (so an upgrade
 * keeps the number the user had tuned), then the shipped default.
 * @param key - which knob.
 * @param scheme - whose slot.
 * @returns the clamped value.
 */
function readSchemeSetting(key: 'fluidHue' | 'fluidDepth', scheme: AquaScheme): number {
  try {
    const own = localStorage.getItem(FLUID_KEYS[key][scheme])
    if (own !== null) return clampSchemeSetting(key, Number(own))
    const legacy = localStorage.getItem(LEGACY_FLUID_KEYS[key])
    if (legacy !== null) return clampSchemeSetting(key, Number(legacy))
    return SETTINGS_DEFAULTS[key][scheme]
  } catch {
    return SETTINGS_DEFAULTS[key][scheme]
  }
}

/** Persist one scheme's fluid knob. */
function writeSchemeSetting(key: 'fluidHue' | 'fluidDepth', scheme: AquaScheme, value: number): void {
  try {
    localStorage.setItem(FLUID_KEYS[key][scheme], String(value))
  } catch {
    /* in-memory state still applies */
  }
}

/** Read one legacy wallpaper knob (the pre-split single-slot keys). */
function readLegacyWallpaperKnob(key: WallpaperKnob): number {
  try {
    const raw = localStorage.getItem(LEGACY_KNOB_KEYS[key])
    return raw === null ? WALLPAPER_DEFAULTS[key] : clampWallpaperKnob(key, Number(raw))
  } catch {
    return WALLPAPER_DEFAULTS[key]
  }
}

/** Read one scheme's wallpaper slot. Accepts both pre-split storage shapes
 *  (a bare data URL / `idb:` / `fsa:` marker plus the per-knob keys) so an
 *  existing install keeps its wallpaper and tuning after the upgrade. */
function readWallpaper(scheme: AquaScheme): AquaWallpaperSettings {
  const legacy: AquaWallpaperSettings = {
    image: '',
    blur: readLegacyWallpaperKnob('blur'),
    frost: readLegacyWallpaperKnob('frost'),
    videoBlur: readLegacyWallpaperKnob('videoBlur'),
    videoBrightness: readLegacyWallpaperKnob('videoBrightness'),
  }
  try {
    const raw = localStorage.getItem(WALLPAPER_KEYS[scheme])
    if (raw === null || raw === '') return legacy
    // Before the split the key held the media alone (data URL or marker).
    if (!raw.startsWith('{')) return { ...legacy, image: raw }
    const parsed: unknown = JSON.parse(raw)
    if (parsed === null || typeof parsed !== 'object') return legacy
    const slot = parsed as Partial<Record<keyof AquaWallpaperSettings, unknown>>
    return {
      image: typeof slot.image === 'string' ? slot.image : '',
      blur: clampWallpaperKnob('blur', Number(slot.blur)),
      frost: clampWallpaperKnob('frost', Number(slot.frost)),
      videoBlur: clampWallpaperKnob('videoBlur', Number(slot.videoBlur)),
      videoBrightness: clampWallpaperKnob('videoBrightness', Number(slot.videoBrightness)),
    }
  } catch {
    return legacy
  }
}

/** Persist one scheme's wallpaper slot (quota failures keep it in memory only). */
function writeWallpaper(scheme: AquaScheme, value: AquaWallpaperSettings): void {
  try {
    localStorage.setItem(WALLPAPER_KEYS[scheme], JSON.stringify({
      image: value.image,
      blur: value.blur,
      frost: value.frost,
      videoBlur: value.videoBlur,
      videoBrightness: value.videoBrightness,
    }))
  } catch {
    /* in-memory state still applies for this tab */
  }
}

/** Whether this scheme ever stored its own slot (a cleared slot stays cleared). */
function hasStoredWallpaper(scheme: AquaScheme): boolean {
  try {
    return localStorage.getItem(WALLPAPER_KEYS[scheme]) !== null
  } catch {
    return false
  }
}

/** Read both slots, seeding the light one from the pre-split (dark) wallpaper
 *  once so the upgrade looks unchanged in either scheme; each scheme then
 *  keeps whatever the user picks for it. */
function readWallpapers(): Record<AquaScheme, AquaWallpaperSettings> {
  const dark = readWallpaper('dark')
  const light = readWallpaper('light')
  if (light.image !== '' || dark.image === '' || hasStoredWallpaper('light')) return { light, dark }
  const seeded = { ...dark }
  writeWallpaper('light', seeded)
  return { light: seeded, dark }
}

/** Whether a stored wallpaper value names a video rather than an image. */
/**
 * Turn a data URL into a Blob.
 *
 * Only the pre-library picture needs this: the old single slot stored a data URL,
 * and the library stores bytes, so the one has to become the other exactly once.
 * @param dataUrl - the data URL.
 * @returns a Blob, empty when the payload cannot be decoded.
 */
function dataUrlToBlob(dataUrl: string): Blob {
  const comma = dataUrl.indexOf(',')
  if (comma < 0) return new Blob()
  const meta = dataUrl.slice(5, comma)
  const mime = meta.split(';')[0] === '' ? 'application/octet-stream' : meta.split(';')[0]
  try {
    if (meta.includes('base64')) {
      const binary = atob(dataUrl.slice(comma + 1))
      const bytes = new Uint8Array(binary.length)
      for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i)
      return new Blob([bytes], { type: mime })
    }
    return new Blob([decodeURIComponent(dataUrl.slice(comma + 1))], { type: mime })
  } catch {
    return new Blob()
  }
}

function isVideoMarker(image: string): boolean {
  return image.startsWith('data:video/') || image.startsWith('idb:') || image.startsWith('fsa:')
    || image.startsWith(`${LIB_MARKER}v`)
}

/** Read the whale ink mode ('scheme' when nothing usable is stored). */
function readWhaleInk(): 'scheme' | 'custom' {
  try {
    return localStorage.getItem(WHALE_INK_KEY) === 'custom' ? 'custom' : 'scheme'
  } catch {
    return 'scheme'
  }
}

/**
 * Read a stored ink colour.
 *
 * Only a #rrggbb string is accepted; anything else falls back to the default,
 * because this value is written into a canvas fill and a malformed one would
 * paint nothing at all.
 * @param key - the storage key.
 * @param fallback - the shipped colour for that slot.
 * @returns the colour.
 */
function readInkColour(key: string, fallback: string): string {
  try {
    const raw = localStorage.getItem(key)
    return raw !== null && /^#[0-9a-f]{6}$/i.test(raw) ? raw : fallback
  } catch {
    return fallback
  }
}

/** Persist one value, ignoring a storage failure (in-memory state still applies). */
function writeRaw(key: string, value: string): void {
  try {
    localStorage.setItem(key, value)
  } catch {
    /* in-memory state still applies */
  }
}

/** Read the particle-whale flag (absent means on). */
function readWhale(): boolean {
  try {
    const raw = localStorage.getItem(WHALE_KEY)
    return raw === null ? false : raw === 'true'
  } catch {
    return false
  }
}

/** Persist the particle-whale flag. */
function writeWhale(value: boolean): void {
  try {
    localStorage.setItem(WHALE_KEY, String(value))
  } catch {
    /* in-memory state still applies for this tab */
  }
}

/** Read the critters flag (absent means on). */
function readCritters(): boolean {
  try {
    const raw = localStorage.getItem(CRITTERS_KEY)
    return raw === null ? false : raw === 'true'
  } catch {
    return false
  }
}

/** Persist the critters flag. */
function writeCritters(value: boolean): void {
  try {
    localStorage.setItem(CRITTERS_KEY, String(value))
  } catch {
    /* in-memory state still applies for this tab */
  }
}

/** Read the interactive-mesh flag (absent means on). */
function readMesh(): boolean {
  try {
    const raw = localStorage.getItem(MESH_KEY)
    return raw === null ? false : raw === 'true'
  } catch {
    return false
  }
}

/** Persist the interactive-mesh flag. */
function writeMesh(value: boolean): void {
  try {
    localStorage.setItem(MESH_KEY, String(value))
  } catch {
    /* in-memory state still applies for this tab */
  }
}

/** Read the cursor-spotlight flag (absent means on). */
function readSpotlight(): boolean {
  try {
    const raw = localStorage.getItem(SPOTLIGHT_KEY)
    return raw === null ? false : raw === 'true'
  } catch {
    return false
  }
}

/** Persist the cursor-spotlight flag. */
function writeSpotlight(value: boolean): void {
  try {
    localStorage.setItem(SPOTLIGHT_KEY, String(value))
  } catch {
    /* in-memory state still applies for this tab */
  }
}

/** Read the still-cancel flag (absent means off). */
function readPressStill(): boolean {
  try {
    return localStorage.getItem(PRESS_STILL_KEY) === 'true'
  } catch {
    return false
  }
}

/** Persist the still-cancel flag. */
function writePressStill(value: boolean): void {
  try {
    localStorage.setItem(PRESS_STILL_KEY, String(value))
  } catch {
    /* in-memory state still applies for this tab */
  }
}

/** Read the still time, ms. */
function readPressStillMs(): number {
  try {
    const raw = localStorage.getItem(PRESS_STILL_MS_KEY)
    return raw === null ? PRESS_STILL_DEFAULT : clampPressStillMs(Number(raw))
  } catch {
    return PRESS_STILL_DEFAULT
  }
}

/** Persist the still time, ms. */
function writePressStillMs(value: number): void {
  try {
    localStorage.setItem(PRESS_STILL_MS_KEY, String(value))
  } catch {
    /* in-memory state still applies for this tab */
  }
}

/** Read the hover-press flag (absent means on). */
/** Read the page-edge-fade flag (absent means on, matching the shipped look). */
function readEdgeFade(): boolean {
  try {
    const raw = localStorage.getItem(EDGE_FADE_KEY)
    return raw === null ? false : raw === 'true'
  } catch {
    return false
  }
}

/** Persist the page-edge-fade flag. */
function writeEdgeFade(value: boolean): void {
  try {
    localStorage.setItem(EDGE_FADE_KEY, String(value))
  } catch {
    /* in-memory state still applies for this tab */
  }
}

/** Read the fish rim-glow flag (absent means off). */
function readFishGlow(): boolean {
  try {
    return localStorage.getItem(FISH_GLOW_KEY) === 'true'
  } catch {
    return false
  }
}

/** Persist the fish rim-glow flag. */
function writeFishGlow(value: boolean): void {
  try {
    localStorage.setItem(FISH_GLOW_KEY, String(value))
  } catch {
    /* in-memory state still applies for this tab */
  }
}
/** Read the liquid selected-capsule flag (absent means on). */
function readLiquid(): boolean {
  try {
    return localStorage.getItem(LIQUID_KEY) !== 'false'
  } catch {
    return true
  }
}

/** Persist the liquid selected-capsule flag. */
function writeLiquid(value: boolean): void {
  try {
    localStorage.setItem(LIQUID_KEY, String(value))
  } catch {
    /* in-memory state still applies for this tab */
  }
}
function readPress(): boolean {
  try {
    // One-shot migration: the entrance-rise key from the earlier iteration
    // never shipped — drop it so no stale preference lingers.
    localStorage.removeItem('dsh.ui-aqua.entrance')
    const raw = localStorage.getItem(PRESS_KEY)
    return raw === null ? false : raw === 'true'
  } catch {
    return false
  }
}

/** Persist the hover-press flag. */
function writePress(value: boolean): void {
  try {
    localStorage.setItem(PRESS_KEY, String(value))
  } catch {
    /* in-memory state still applies for this tab */
  }
}

/** Current scheme from the presenter-owned body attribute. */
function activeScheme(): 'light' | 'dark' {
  return document.body.hasAttribute('data-ds-dark-theme') ? 'dark' : 'light'
}

/**
 * Owns the Aqua layer lifecycle: reads the durable enable flag, and applies /
 * retracts every layer on change. Cross-tab flips arrive through the storage
 * event; every subscription and mounted effect are released when the plugin
 * fiber is disposed.
 */
export class AquaLayer {
  private enabled = false
  private settings: AquaSettings = { ...SETTINGS_DEFAULTS }
  /** Resolved palette scheme: dark = the brightness knob darkens, light = it brightens. */
  private dark = false
  private tokenDisposers: Array<() => void> = []
  private mainFluid: FluidShaderHandle | undefined
  private interactionDisposer: (() => void) | undefined
  private themeListener: (() => void) | undefined
  private roleDisposer: (() => void) | undefined
  private seamDisposer: (() => void) | undefined
  private spotlightDisposer: (() => void) | undefined
  private titleTipDisposer: (() => void) | undefined
  private contextMenuDisposer: (() => void) | undefined
  private inspectorGlass: InspectorGlassHandle | undefined
  private whaleHandle: WhaleHandle | undefined
  private meshHandle: MeshHandle | undefined
  /** Object URL of the current large-video wallpaper (revoked on replace). */
  private videoObjectUrl: string | undefined
  /** IndexedDB id backing the current object URL (guards against reloads). */
  private videoBlobId: string | undefined
  /** Only the most recent asynchronous video load may update the element. */
  private videoLoadId = 0
  /** Object URL of the current library picture (revoked on replace). */
  private imageObjectUrl: string | undefined
  /** Only the most recent asynchronous picture read may update the element. */
  private imageLoadId = 0
  /** The backdrop library, mirrored here so the page reads one record. */
  private library: MediaLibrary = { images: [], videos: [] }
  private readonly listeners = new Set<() => void>()
  private readonly ctx: Context

  /**
   * @param ctx - owning client context.
   */
  constructor(ctx: Context) {
    this.ctx = ctx
    ctx.effect(() => {
      // One read of the library per mount: it is a small list, and every write
      // keeps the in-memory copy in step, so nothing else has to poll it.
      this.loadLibrary()
      const onStorage = (event: StorageEvent): void => {
        const key = event.key
        if (key === null || key === AQUA_ENABLED_KEY) {
          const enabled = readEnabled()
          if (enabled !== this.enabled) {
            this.enabled = enabled
            this.sync()
          }
        }
        const settingsChanged = key === null || Object.values<string>(NUMERIC_KEYS).includes(key)
          || key === WALLPAPER_KEYS.light || key === WALLPAPER_KEYS.dark
          || BG_SOURCE_KEYS.has(key)
          || key === FLUID_KEYS.fluidHue.light || key === FLUID_KEYS.fluidHue.dark
          || key === FLUID_KEYS.fluidDepth.light || key === FLUID_KEYS.fluidDepth.dark
          || key === BACKGROUND_KEY || key === WHALE_KEY
          || key === WHALE_INK_KEY || key === WHALE_INK_LIGHT_KEY || key === WHALE_INK_DARK_KEY
          || key === CRITTERS_KEY || key === MESH_KEY || key === SPOTLIGHT_KEY || key === PRESS_KEY
          || key === PRESS_STILL_KEY || key === PRESS_STILL_MS_KEY
          || key === EDGE_FADE_KEY || key === FISH_GLOW_KEY || key === LIQUID_KEY || key === TEXT_KEY || key === THEME_KEY
          || key === GLASS_BRIGHTNESS_KEYS.light || key === GLASS_BRIGHTNESS_KEYS.dark
          || key === NUMERIC_KEYS.menuOpacity
        if (settingsChanged) {
          this.reloadSettings()
          if (this.enabled) { this.applySettings(); this.applyTokens(); this.applyFluidPalettes(); this.applyEffectTuning(); this.applyBlurTuning(); this.applyThemeColours(); this.syncWhale(); this.syncMesh() }
        }
        if (settingsChanged || key === AQUA_ENABLED_KEY) this.listeners.forEach(listener => { listener() })
      }
      window.addEventListener('storage', onStorage)
      // Follow the Appearance switch: the brightness overlay direction flips
      // with the resolved scheme (`system` follows the OS). Runs even while
      // disabled so the settings page stays correct.
      this.themeListener = this.ctx.on('theme/change', () => {
        this.dark = this.resolveScheme()
        this.whaleHandle?.setDark(this.dark)
        this.meshHandle?.setDark(this.dark)
        if (this.enabled) {
          this.applySettings()
          this.applyFluidPalettes()
          // The weights are stored per scheme, so flipping Appearance has to
          // rewrite the shorthands or the transcript keeps the old pair.
          this.applyTypography()
          this.applyText()
          this.applyThemeColours()
          // The glow colour and strength, the critter ink and the mesh ink are
          // per-scheme properties written by this pass only. Without it a boot
          // that settles on the other scheme left the glow on the first scheme's
          // pale light colour — which reads as plain white on the dark board.
          this.applyEffectTuning()
          this.inspectorGlass?.refresh()
        }
      })
      return () => {
        window.removeEventListener('storage', onStorage)
        this.themeListener?.()
        this.themeListener = undefined
        this.unmount()
      }
    }, 'ui-aqua: layer lifecycle')
    this.enabled = readEnabled()
    this.reloadSettings()
    this.dark = this.resolveScheme()
    this.sync()
  }

  /** Current enable state (the settings row mirrors this). */
  getEnabled(): boolean {
    return this.enabled
  }

  /** Notify the settings row when another window changes persisted state. */
  subscribe(listener: () => void): () => void {
    this.listeners.add(listener)
    return () => { this.listeners.delete(listener) }
  }

  /** Tell the page its store is stale. */
  private notify(): void {
    this.listeners.forEach(listener => { listener() })
  }

  /** Current knob values (the settings row mirrors these). */
  getSettings(): AquaSettings {
    const { light, dark } = this.settings.wallpapers
    return { ...this.settings, wallpapers: { light: { ...light }, dark: { ...dark } } }
  }

  /**
   * The DSH appearance preference the theme service holds.
   * @returns `light`, `dark`, or `system`.
   */
  getPreference(): 'light' | 'dark' | 'system' {
    try {
      return this.ctx.theme.getTheme().preference
    } catch {
      return this.dark ? 'dark' : 'light'
    }
  }

  /**
   * Switch the DSH appearance preference. This is the theme service's own
   * write entry, so the bubble in Settings → Appearance follows immediately.
   * @param value - `light`, `dark`, or `system`.
   */
  setPreference(value: 'light' | 'dark' | 'system'): void {
    if (value === this.getPreference()) return
    try {
      this.ctx.theme.setTheme(value)
    } catch {
      /* the service rejects unknown ids; the three built-ins never are */
    }
  }

  /** Whether the resolved palette is dark (the brightness knob darkens). */
  getDark(): boolean {
    return this.dark
  }

  /** Resolved scheme from the theme service (falls back to the body attribute). */
  private resolveScheme(): boolean {
    try {
      return this.ctx.theme.getTheme().active.colorScheme === 'dark'
    } catch {
      return activeScheme() === 'dark'
    }
  }

  /** The scheme whose wallpaper is on screen (and the setters' default). */
  private scheme(): AquaScheme {
    return this.dark ? 'dark' : 'light'
  }

  /** Effective backdrop: a scheme without a wallpaper falls back to fluid. */
  private backdrop(): BackdropSource {
    const source = this.settings.background
    if (source === 'fluid') return 'fluid'
    // A mode with an empty slot has nothing to paint, so the board takes over. The
    // ONE-mode era stored 'wallpaper', which meant "the slot decides".
    if (this.settings.wallpapers[this.scheme()].image === '') return 'fluid'
    // A caller that still passes the one-mode-era word gets the picture branch: it
    // is the same meaning, and this value is used as a key below.
    return source === ('wallpaper' as BackdropSource) ? 'image' : source
  }

  /** Rewrite one scheme's wallpaper slot and persist it. */
  private patchWallpaper(scheme: AquaScheme, patch: Partial<AquaWallpaperSettings>): void {
    const next = { ...this.settings.wallpapers[scheme], ...patch }
    this.settings.wallpapers = { ...this.settings.wallpapers, [scheme]: next }
    writeWallpaper(scheme, next)
  }

  /** Rewrite one wallpaper knob for a scheme (clamped) and re-apply. */
  private patchWallpaperKnob(scheme: AquaScheme, key: WallpaperKnob, value: number): void {
    const next = clampWallpaperKnob(key, value)
    if (next === this.settings.wallpapers[scheme][key]) return
    this.patchWallpaper(scheme, { [key]: next })
    if (this.enabled) this.applySettings()
  }

  /** Re-read every knob from localStorage into memory. */
  private reloadSettings(): void {
    try {
      // One-shot cleanup: knobs from reverted iterations never shipped.
      localStorage.removeItem('dsh.ui-aqua.tilt')
      localStorage.removeItem('dsh.ui-aqua.lens')
      localStorage.removeItem('dsh.ui-aqua.fluidTone')
    } catch {
      /* ignore */
    }
    this.settings = {
      whaleInk: readWhaleInk(),
      whaleInkLight: readInkColour(WHALE_INK_LIGHT_KEY, SETTINGS_DEFAULTS.whaleInkLight),
      whaleInkDark: readInkColour(WHALE_INK_DARK_KEY, SETTINGS_DEFAULTS.whaleInkDark),
      blur: readSetting('blur'),
      frost: readSetting('frost'),
      glassBrightness: { light: readGlassBrightness('light'), dark: readGlassBrightness('dark') },
      menuOpacity: readSetting('menuOpacity'),
      fluidHue: { light: readSchemeSetting('fluidHue', 'light'), dark: readSchemeSetting('fluidHue', 'dark') },
      fluidDepth: { light: readSchemeSetting('fluidDepth', 'light'), dark: readSchemeSetting('fluidDepth', 'dark') },
      bgBrightness: {
        fluid: { light: readBgBrightness('fluid', 'light'), dark: readBgBrightness('fluid', 'dark') },
        image: { light: readBgBrightness('image', 'light'), dark: readBgBrightness('image', 'dark') },
        video: { light: readBgBrightness('video', 'light'), dark: readBgBrightness('video', 'dark') },
      },
      background: readBackground(),
      wallpapers: readWallpapers(),
      whale: readWhale(),
      critters: readCritters(),
      mesh: readMesh(),
      spotlight: readSpotlight(),
      press: readPress(),
    pressStill: readPressStill(),
    pressStillMs: readPressStillMs(),
    edgeFade: readEdgeFade(),
    fishGlow: readFishGlow(),
    liquid: readLiquid(),
      tuning: {
        critters: readTuning('critters'),
        mesh: readTuning('mesh'),
        spotlight: readTuning('spotlight'),
        press: readTuning('press'),
      },
      regions: {
        sidebar: readRegion('sidebar'),
        rightbar: readRegion('rightbar'),
        composer: readRegion('composer'),
        header: readRegion('header'),
        env: readRegion('env'),
        dialog: readRegion('dialog'),
        viewer: readRegion('viewer'),
      },
      blurLayers: {
        window: readBlurLayer('window'),
        session: readBlurLayer('session'),
        sidebar: readBlurLayer('sidebar'),
        rightbar: readBlurLayer('rightbar'),
      },
      blurRegions: {
        sidebar: readBlurRegion('sidebar'),
        rightbar: readBlurRegion('rightbar'),
        composer: readBlurRegion('composer'),
        header: readBlurRegion('header'),
        env: readBlurRegion('env'),
        dialog: readBlurRegion('dialog'),
        viewer: readBlurRegion('viewer'),
      },
      fonts: readFonts(),
      typography: readTypography(),
      text: readText(),
      theme: readTheme(),
    }
  }

  /** Flip the layer: persist, then apply or retract every owned effect. */
  setEnabled(value: boolean): void {
    if (value === this.enabled) return
    this.enabled = value
    writeEnabled(value)
    this.sync()
  }

  /** Set the glass blur radius (px). */
  setBlur(value: number): void {
    const next = clampSetting('blur', value)
    if (next === this.settings.blur) return
    this.settings.blur = next
    writeSetting('blur', next)
    if (this.enabled) this.applySettings()
  }

  /** Set the glass frost amount (0-100). */
  setFrost(value: number): void {
    const next = clampSetting('frost', value)
    if (next === this.settings.frost) return
    this.settings.frost = next
    writeSetting('frost', next)
    if (this.enabled) this.applySettings()
  }

  /** Set one scheme's glass brightness (-100..100, 0 = shipped look). */
  setGlassBrightness(value: number, scheme: AquaScheme = this.scheme()): void {
    const next = clampGlassBrightness(value)
    if (next === this.settings.glassBrightness[scheme]) return
    this.settings = { ...this.settings, glassBrightness: { ...this.settings.glassBrightness, [scheme]: next } }
    writeGlassBrightness(scheme, next)
    if (this.enabled) {
      this.applySettings()
      this.applyThemeColours()
    }
  }

  /** Set the popup / submenu surface opacity (0-100, default 60). */
  setMenuOpacity(value: number): void {
    const next = clampSetting('menuOpacity', value)
    if (next === this.settings.menuOpacity) return
    this.settings.menuOpacity = next
    writeSetting('menuOpacity', next)
    if (this.enabled) this.applySettings()
  }

  /**
   * Set one scheme's fluid hue (degrees).
   * @param value - the hue, clamped to 0-360.
   * @param scheme - whose slot to write; defaults to the painting scheme.
   */
  setFluidHue(value: number, scheme: AquaScheme = this.scheme()): void {
    const next = clampSchemeSetting('fluidHue', value)
    if (next === this.settings.fluidHue[scheme]) return
    this.settings.fluidHue = { ...this.settings.fluidHue, [scheme]: next }
    writeSchemeSetting('fluidHue', scheme, next)
    if (this.enabled) {
      this.applySettings()
      this.applyFluidPalettes()
    }
  }

  /**
   * Set one scheme's fluid depth (0-100: deep ↔ pale).
   * @param value - the depth, clamped to 0-100.
   * @param scheme - whose slot to write; defaults to the painting scheme.
   */
  setFluidDepth(value: number, scheme: AquaScheme = this.scheme()): void {
    const next = clampSchemeSetting('fluidDepth', value)
    if (next === this.settings.fluidDepth[scheme]) return
    this.settings.fluidDepth = { ...this.settings.fluidDepth, [scheme]: next }
    writeSchemeSetting('fluidDepth', scheme, next)
    if (this.enabled) this.applyFluidPalettes()
  }

  /**
   * Set one scheme's background brightness (0-100: 0 = pure black,
   * 50 = transparent, 100 = pure white).
   *
   * Each scheme keeps its own value: the two boards are lit differently, so a
   * number tuned in one is wrong in the other. The default reads the painter's
   * scheme, which is what a single-knob caller wants.
   * @param value - the brightness, clamped to 0-100.
   * @param scheme - whose slot to write.
   */
  setBgBrightness(value: number, scheme: AquaScheme = this.scheme(), source: BackdropSource = this.backdrop()): void {
    const next = clampBrightness(value)
    const current = this.settings.bgBrightness[source]
    if (next === current[scheme]) return
    this.settings.bgBrightness = {
      ...this.settings.bgBrightness,
      [source]: { ...current, [scheme]: next },
    }
    writeBgBrightness(source, scheme, next)
    if (this.enabled) this.applySettings()
  }

  /** Set the backdrop source (fluid board or custom wallpaper). */
  setBackground(value: BackdropSource): void {
    if (value === this.settings.background) return
    this.settings.background = value
    writeBackground(value)
    if (this.enabled) this.applySettings()
  }

  /** Replace one scheme's wallpaper: an image data URL, an `idb:<id>` blob
   *  marker, or an `fsa:<name>` remembered file ('' clears the slot, which
   *  falls back to the fluid backdrop for that scheme). */
  setWallpaper(value: string, scheme: AquaScheme = this.scheme()): void {
    const previous = this.settings.wallpapers[scheme].image
    if (value === previous) return
    this.patchWallpaper(scheme, { image: value })
    // Only the single-slot era's own blob is orphaned by a swap: a library entry
    // belongs to the list, not to the slot, so replacing the slot must NOT delete
    // the bytes another scheme (or the library page) still shows.
    if (previous.startsWith('idb:')) void deleteVideoBlob(previous.slice(4))
    this.releaseUnusedVideoCache()
    if (this.enabled) this.applySettings()
  }

  /** Set the particle-whale flag (chat-area center decoration). */
  setWhale(value: boolean): void {
    if (value === this.settings.whale) return
    this.settings.whale = value
    writeWhale(value)
    if (this.enabled) this.syncWhale()
  }

  /**
   * Set the whale ink mode.
   * @param value - `scheme` (follow light/dark) or `custom` (the two colours).
   */
  setWhaleInk(value: 'scheme' | 'custom'): void {
    if (value === this.settings.whaleInk) return
    this.settings.whaleInk = value
    writeRaw(WHALE_INK_KEY, value)
    if (this.enabled) this.applyWhaleInk()
  }

  /**
   * Set one scheme's custom whale ink.
   * @param value - a `#rrggbb` colour; anything else is ignored, because it is
   *   written straight into a canvas fill.
   * @param scheme - which scheme's slot to write.
   */
  setWhaleInkColour(value: string, scheme: AquaScheme): void {
    if (!/^#[0-9a-f]{6}$/i.test(value)) return
    const next = value.toLowerCase()
    const key = scheme === 'light' ? 'whaleInkLight' as const : 'whaleInkDark' as const
    if (next === this.settings[key]) return
    this.settings = { ...this.settings, [key]: next }
    writeRaw(scheme === 'light' ? WHALE_INK_LIGHT_KEY : WHALE_INK_DARK_KEY, next)
    if (this.enabled) this.applyWhaleInk()
  }

  /**
   * Set how one effect picks its colour.
   * @param id - which effect.
   * @param mode - `scheme` for the theme ink, `custom` for the colours below.
   */
  setEffectMode(id: EffectId, mode: ColourMode): void {
    const current = this.settings.tuning[id]
    if (current.mode === mode) return
    this.commitTuning(id, { ...current, mode })
  }

  /**
   * Set one scheme's custom colour for an effect.
   * @param id - which effect.
   * @param value - a `#rrggbb` colour; anything else is ignored, because it is
   *   written straight into a canvas fill or a CSS colour.
   * @param scheme - which scheme's slot to write.
   */
  setEffectColour(id: EffectId, value: string, scheme: EffectScheme): void {
    const colour = normaliseColour(value)
    if (colour === null) return
    const current = this.settings.tuning[id]
    if (current.colour[scheme] === colour) return
    this.commitTuning(id, { ...current, colour: { ...current.colour, [scheme]: colour } })
  }

  /**
   * Set one scheme's size multiplier for an effect.
   * @param id - which effect.
   * @param value - the multiplier; clamped to the effect's range.
   * @param scheme - which scheme's slot to write.
   */
  setEffectScale(id: EffectId, value: number, scheme: EffectScheme): void {
    const current = this.settings.tuning[id]
    const next = clampTuning(value, 0.2, 2.5, current.scale[scheme])
    if (current.scale[scheme] === next) return
    this.commitTuning(id, { ...current, scale: { ...current.scale, [scheme]: next } })
  }

  /**
   * Set one scheme's density multiplier for an effect.
   * @param id - which effect.
   * @param value - the multiplier; clamped to the effect's range.
   * @param scheme - which scheme's slot to write.
   */
  setEffectDensity(id: EffectId, value: number, scheme: EffectScheme): void {
    const current = this.settings.tuning[id]
    const next = clampTuning(value, 0.2, 2, current.density[scheme])
    if (current.density[scheme] === next) return
    this.commitTuning(id, { ...current, density: { ...current.density, [scheme]: next } })
  }

  /**
   * Set one region's source: the global pair, the shipped preset, or its own.
   * @param id - which pane.
   * @param mode - where its numbers come from.
   */
  setRegionMode(id: PressRegion, mode: RegionMode): void {
    const current = this.settings.regions[id]
    if (current.mode === mode) return
    this.commitRegion(id, { ...current, mode })
  }

  /**
   * Switch one region's press on or off.
   *
   * Its glow is a separate feature with its own switch, so this one only governs
   * the tilt on that pane.
   * @param id - which pane.
   * @param value - whether it takes the press.
   */
  setRegionEnabled(id: PressRegion, value: boolean): void {
    const current = this.settings.regions[id]
    if (current.enabled === value) return
    this.commitRegion(id, { ...current, enabled: value })
  }

  /**
   * Set one region's own tip, per scheme.
   * @param id - which pane.
   * @param value - degrees.
   * @param scheme - which scheme's slot to write.
   */
  setRegionAngle(id: PressRegion, value: number, scheme: EffectScheme): void {
    const current = this.settings.regions[id]
    const next = clampTuning(value, 0, 3, current.angle[scheme])
    if (current.angle[scheme] === next) return
    this.commitRegion(id, { ...current, angle: { ...current.angle, [scheme]: next } })
  }

  /**
   * Set one region's own strength, per scheme.
   * @param id - which pane.
   * @param value - share of the gesture.
   * @param scheme - which scheme's slot to write.
   */
  setRegionStrength(id: PressRegion, value: number, scheme: EffectScheme): void {
    const current = this.settings.regions[id]
    const next = clampTuning(value, 0, 1.5, current.strength[scheme])
    if (current.strength[scheme] === next) return
    this.commitRegion(id, { ...current, strength: { ...current.strength, [scheme]: next } })
  }

  /** Change where one pane's blur and frost come from. */
  setBlurRegionMode(id: BlurRegion, mode: BlurMode): void {
    const current = this.settings.blurRegions[id]
    if (current.mode === mode) return
    this.commitBlurRegion(id, { ...current, mode })
  }

  /** Set one pane's own blur radius, per scheme, px. */
  setBlurRegionBlur(id: BlurRegion, value: number, scheme: EffectScheme): void {
    const current = this.settings.blurRegions[id]
    const next = clampTuning(value, 0, 40, current.blur[scheme])
    if (current.blur[scheme] === next) return
    this.commitBlurRegion(id, { ...current, blur: { ...current.blur, [scheme]: next } })
  }

  /** Set one pane's own frost percent, per scheme. */
  setBlurRegionFrost(id: BlurRegion, value: number, scheme: EffectScheme): void {
    const current = this.settings.blurRegions[id]
    const next = clampTuning(value, 0, 100, current.frost[scheme])
    if (current.frost[scheme] === next) return
    this.commitBlurRegion(id, { ...current, frost: { ...current.frost, [scheme]: next } })
  }

  /** Set one pane's own glass brightness, per scheme, -100..100. */
  setBlurRegionBrightness(id: BlurRegion, value: number, scheme: EffectScheme): void {
    const current = this.settings.blurRegions[id]
    const next = clampGlassBrightness(value)
    if (current.brightness[scheme] === next) return
    this.commitBlurRegion(id, { ...current, brightness: { ...current.brightness, [scheme]: next } })
  }

  /** Change where one layer's blur and frost come from. */
  setBlurLayerMode(layer: BlurLayer, mode: BlurLayerMode): void {
    const current = this.settings.blurLayers[layer]
    if (current.mode === mode) return
    this.commitBlurLayer(layer, { ...current, mode })
  }

  /** Set one layer's own blur radius, per scheme, px. */
  setBlurLayerBlur(layer: BlurLayer, value: number, scheme: EffectScheme): void {
    const current = this.settings.blurLayers[layer]
    const next = clampTuning(value, 0, 40, current.blur[scheme])
    if (current.blur[scheme] === next) return
    this.commitBlurLayer(layer, { ...current, blur: { ...current.blur, [scheme]: next } })
  }

  /** Set one layer's own frost percent, per scheme. */
  setBlurLayerFrost(layer: BlurLayer, value: number, scheme: EffectScheme): void {
    const current = this.settings.blurLayers[layer]
    const next = clampTuning(value, 0, 100, current.frost[scheme])
    if (current.frost[scheme] === next) return
    this.commitBlurLayer(layer, { ...current, frost: { ...current.frost, [scheme]: next } })
  }

  /** Set one layer's own glass brightness, per scheme, -100..100. */
  setBlurLayerBrightness(layer: BlurLayer, value: number, scheme: EffectScheme): void {
    const current = this.settings.blurLayers[layer]
    const next = clampGlassBrightness(value)
    if (current.brightness[scheme] === next) return
    this.commitBlurLayer(layer, { ...current, brightness: { ...current.brightness, [scheme]: next } })
  }

  /**
   * Pick one role's font family.
   *
   * A preset resolves to its stack and an imported font to its own family; the
   * stack goes to the host, so 设置 → 外观 shows the same list this page does.
   * The id is kept because a stack cannot say which preset produced it.
   * @param role - which role.
   * @param pick - preset id, or `imported:<fontId>`.
   * @param imported - the imported fonts, so an id can be resolved to a family.
   */
  setFontPick(role: FontRole, pick: string, imported: readonly ImportedFont[]): void {
    const current = this.settings.fonts[role]
    if (current === pick) return
    const fonts = { ...this.settings.fonts, [role]: pick }
    this.settings = { ...this.settings, fonts }
    writeFonts(fonts)
    const family = fontStackOf(role, pick, imported)
    this.ctx.theme.setFontFamily(role, family)
    // The skin's body rule wins over the host token, so the same choice has to
    // land there. Without this, picking a face changed 设置 → 外观 and left the
    // transcript on Space Grotesk.
    const style = document.documentElement.style
    if (role === 'text') {
      if (family === '') style.removeProperty('--dsh-aqua-font-ui')
      else style.setProperty('--dsh-aqua-font-ui', family)
    }
  }

  /**
   * Set one scheme's weight for a channel.
   * @param role - which channel.
   * @param value - the weight, snapped to the channel's step.
   * @param scheme - which scheme's slot to write.
   */
  setWeight(role: WeightRole, value: number, scheme: EffectScheme): void {
    const current = this.settings.typography
    const next = clampWeight(value, WEIGHT_SPECS[role])
    if (current.weight[role][scheme] === next) return
    const typography: TypographyTuning = {
      ...current,
      weight: { ...current.weight, [role]: { ...current.weight[role], [scheme]: next } },
    }
    this.settings = { ...this.settings, typography }
    writeTypography(typography)
    this.applyTypography()
  }

  /**
   * Set one scheme's opacity for the explanatory text.
   * @param value - percent.
   * @param scheme - which scheme's slot to write.
   */
  setHintOpacity(value: number, scheme: EffectScheme): void {
    const current = this.settings.typography
    const snapped = Math.round(value / HINT_OPACITY.step) * HINT_OPACITY.step
    const next = Math.min(HINT_OPACITY.max, Math.max(HINT_OPACITY.min, Number.isFinite(snapped) ? snapped : HINT_OPACITY.default))
    if (current.hintOpacity[scheme] === next) return
    const typography: TypographyTuning = {
      ...current,
      hintOpacity: { ...current.hintOpacity, [scheme]: next },
    }
    this.settings = { ...this.settings, typography }
    writeTypography(typography)
    this.applyTypography()
  }

  /* The conversation's ink and the two step inks used to have four setters here, each
     writing a document-wide token. They are the ink tree's now: a colour belongs to a
     LAYER, and `setLayerInkMode` / `setLayerInkColour` write it there. Keeping the old
     setters would give one colour two sources, and the pane would show a source that
     is not what paints. */


  /**
   * Set one region's own weight column, or 0 to follow the global one.
   * @param id - which region.
   * @param column - which column.
   * @param value - a weight stop, or 0.
   */
  setRegionWeight(id: InkRegion, column: Exclude<keyof RegionWeight, 'ink'>, value: number): void {
    const current = this.settings.text.regions[id]
    if (current[column] === value) return
    const regions = { ...this.settings.text.regions, [id]: { ...current, [column]: value } }
    const text: TextSettings = { ...this.settings.text, regions }
    this.settings = { ...this.settings, text }
    writeText(text)
    if (this.enabled) this.applyText()
  }

  /**
   * Give the small copy its own family, or hand it back to the body.
   * @param value - a font-family stack, or '' to follow the body.
   */
  setHintFamily(value: string): void {
    if (this.settings.text.hintFamily === value) return
    const text: TextSettings = { ...this.settings.text, hintFamily: value }
    this.settings = { ...this.settings, text }
    writeText(text)
    if (this.enabled) this.applyText()
  }

  /**
   * Choose where one role of one pane takes its ink.
   * @param id - which pane.
   * @param role - which text role.
   * @param mode - the source.
   */
  setRegionInkMode(id: InkRegion, role: InkRole, mode: InkMode): void {
    const current = this.settings.text.regions[id]
    if (current.roles[role].mode === mode) return
    this.commitRegionInk(id, { ...current, roles: { ...current.roles, [role]: { ...current.roles[role], mode } } })
  }

  /**
   * Give one role of one pane its own face, weight, size and strength.
   *
   * The same four answers a layer's card offers, one depth in. Writing any of them makes
   * the source 自定义, for the same reason a colour write does: a face stored under
   * 跟随上层 is a value nothing reads.
   * @param id - which pane.
   * @param role - which text role.
   * @param family - a font-family stack, or '' for the palette's.
   * @param weight - a stop DELTA from WEIGHT_DELTAS, or 0 to keep the host's.
   * @param size - a px DELTA from SIZE_DELTAS, or 0 to keep the host's.
   * @param opacity - a strength DELTA from OPACITY_DELTAS, or 0 for full ink.
   */
  setRegionInkFace(
    id: InkRegion,
    role: InkRole,
    family: string,
    weight: number,
    size: number,
    opacity: number,
    leading: number,
  ): void {
    const current = this.settings.text.regions[id]
    const own = current.roles[role]
    const nextWeight = WEIGHT_DELTAS.includes(weight) ? weight : 0
    const nextSize = SIZE_DELTAS.includes(size) ? size : 0
    const nextOpacity = OPACITY_DELTAS.includes(opacity) ? opacity : 0
    const nextLeading = LEADING_DELTAS.includes(leading) ? leading : 0
    if (
      own.family === family
      && own.weight === nextWeight
      && own.size === nextSize
      && own.opacity === nextOpacity
      && own.leading === nextLeading
      && own.mode === 'custom'
    ) return
    this.commitRegionInk(id, {
      ...current,
      roles: {
        ...current.roles,
        [role]: {
          ...own,
          mode: 'custom',
          family,
          weight: nextWeight,
          size: nextSize,
          opacity: nextOpacity,
          leading: nextLeading,
        },
      },
    })
  }

  /**
   * Give one role of one pane a colour of its own.
   *
   * Writing a colour is also how the source becomes 自定义: a colour stored under any
   * other source is a value nothing reads.
   * @param id - which pane.
   * @param role - which text role.
   * @param value - a #rrggbb colour.
   * @param scheme - whose slot to write.
   */
  setRegionInkColour(id: InkRegion, role: InkRole, value: string, scheme: EffectScheme): void {
    const current = this.settings.text.regions[id]
    const key = scheme === 'dark' ? 'dark' : 'light'
    const role_ = current.roles[role]
    if (role_[key] === value && role_.mode === 'custom') return
    this.commitRegionInk(id, {
      ...current,
      roles: { ...current.roles, [role]: { ...role_, mode: 'custom', [key]: value } },
    })
  }

  /** Store one pane's ink record and repaint the inks. */
  private commitRegionInk(id: InkRegion, record: RegionWeight): void {
    const text: TextSettings = {
      ...this.settings.text,
      regions: { ...this.settings.text.regions, [id]: record },
    }
    this.settings = { ...this.settings, text }
    writeText(text)
    if (this.enabled) this.applyText()
  }

  /**
   * Choose where one role of one layer takes its ink.
   * @param layer - which layer.
   * @param role - which text role.
   * @param mode - the source.
   */
  setLayerInkMode(layer: InkLayer, role: InkRole, mode: InkMode): void {
    const current = this.settings.text.layers[layer][role]
    if (current.mode === mode) return
    const layers = {
      ...this.settings.text.layers,
      [layer]: { ...this.settings.text.layers[layer], [role]: { ...current, mode } },
    }
    this.commitLayers(layers)
  }

  /**
   * Give one role of one layer a colour of its own.
   *
   * Writing a colour is also how the source becomes 自定义: leaving the source alone
   * would store a colour nothing reads.
   * @param layer - which layer.
   * @param role - which text role.
   * @param value - a #rrggbb colour.
   * @param scheme - whose slot to write.
   */
  setLayerInkColour(layer: InkLayer, role: InkRole, value: string, scheme: EffectScheme): void {
    const current = this.settings.text.layers[layer][role]
    const key = scheme === 'dark' ? 'dark' : 'light'
    if (current[key] === value && current.mode === 'custom') return
    const layers = {
      ...this.settings.text.layers,
      [layer]: {
        ...this.settings.text.layers[layer],
        [role]: { ...current, mode: 'custom' as const, [key]: value },
      },
    }
    this.commitLayers(layers)
  }

  /**
   * Give one role of one layer its own face and weight.
   *
   * One call for both: they are one decision ("this role is set differently"), and
   * splitting them would let a stored face pair with a weight that was never meant for
   * it. Writing either is also what makes the source 自定义.
   * @param layer - which layer.
   * @param role - which text role.
   * @param family - a font stack, or '' for the palette's.
   * @param weight - a weight stop, or 0 for the palette's.
   * @param size - a size in px, or 0 for the palette's.
   */
  setLayerInkFace(
    layer: InkLayer,
    role: InkRole,
    family: string,
    weight: number,
    size: number,
    opacity: number,
    leading: number,
  ): void {
    const current = this.settings.text.layers[layer][role]
    const nextWeight = WEIGHT_DELTAS.includes(weight) ? weight : 0
    const nextSize = SIZE_DELTAS.includes(size) ? size : 0
    const nextOpacity = OPACITY_DELTAS.includes(opacity) ? opacity : 0
    const nextLeading = LEADING_DELTAS.includes(leading) ? leading : 0
    if (
      current.family === family
      && current.weight === nextWeight
      && current.size === nextSize
      && current.opacity === nextOpacity
      && current.leading === nextLeading
    ) return
    const layers = {
      ...this.settings.text.layers,
      [layer]: {
        ...this.settings.text.layers[layer],
        [role]: {
          ...current,
          mode: 'custom' as const,
          family,
          weight: nextWeight,
          size: nextSize,
          opacity: nextOpacity,
          leading: nextLeading,
        },
      },
    }
    this.commitLayers(layers)
  }

  /** Store the ink tree and repaint it. */
  private commitLayers(layers: Record<InkLayer, LayerInk>): void {
    const text: TextSettings = { ...this.settings.text, layers }
    this.settings = { ...this.settings, text }
    writeText(text)
    if (this.enabled) this.applyText()
  }

  /**
   * Set the line rhythm.
   * @param value - a multiple of the host's own 1.5.
   */
  setLineHeight(value: number): void {    const next = clampLineHeight(value)
    if (this.settings.text.lineHeight === next) return
    const text: TextSettings = { ...this.settings.text, lineHeight: next }
    this.settings = { ...this.settings, text }
    writeText(text)
    if (this.enabled) this.applyTypography()
  }

  /**
   * Write one scope's (code or terminal) answers, and repaint.
   *
   * The face and the size ride the host theme (it owns those two), so only the
   * weight, colour and strength are stored here. A changed answer goes through
   * the same write path every other knob uses: store, then stamp.
   * @param id - which scope.
   * @param patch - the fields to change.
   */
  setScopeInk(id: ScopeId, patch: Partial<ScopeInk>): void {
    const current = this.settings.text.scopes[id]
    const next = normaliseScope({ ...current, ...patch })
    if (
      next.weight === current.weight
      && next.light === current.light
      && next.dark === current.dark
      && next.opacity === current.opacity
    ) return
    const scopes = { ...this.settings.text.scopes, [id]: next }
    const text: TextSettings = { ...this.settings.text, scopes }
    this.settings = { ...this.settings, text }
    writeText(text)
    if (this.enabled) this.applyText()
  }

  /** The current library, for the page to render. */
  getLibrary(): MediaLibrary {
    return this.library
  }

  /**
   * Import one file into the library and return its entry.
   *
   * The bytes go to IndexedDB and the name to the list; a file whose bytes cannot
   * be stored is not added at all, because an entry with no bytes resolves to
   * nothing and reads as a broken wallpaper.
   * @param file - the picture or film.
   * @param kind - which list to put it in.
   * @returns the new entry, or null when the write failed.
   */
  async addMedia(file: File, kind: MediaKind): Promise<MediaEntry | null> {
    const id = `${kind === 'video' ? 'v' : 'i'}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
    const stored = await putMediaBlob(id, file)
    if (!stored) return null
    // The board it was added on is part of the record: a pale photo is right on the
    // light board and wrong on the dark one, and the app keeps its backdrops per
    // scheme everywhere else.
    const entry: MediaEntry = {
      id,
      name: file.name.replace(/\.[^.]+$/, '') || file.name,
      kind,
      scheme: this.scheme(),
      addedAt: Date.now(),
    }
    const next: MediaLibrary = kind === 'video'
      ? { ...this.library, videos: [...this.library.videos, entry] }
      : { ...this.library, images: [...this.library.images, entry] }
    this.library = next
    writeLibrary(next)
    this.notify()
    return entry
  }

  /**
   * Drop one entry, its bytes, and every slot pointing at it.
   *
   * Dropping the slots is the half that matters: a marker left behind resolves to
   * nothing, so the page falls back to the fluid board with no way to tell why. A
   * slot that pointed at the deleted entry goes back to the fluid backdrop, which is
   * what the library page shows next to the empty list.
   * @param id - the entry id.
   */
  async removeMedia(id: string): Promise<void> {
    const next: MediaLibrary = {
      images: this.library.images.filter(entry => entry.id !== id),
      videos: this.library.videos.filter(entry => entry.id !== id),
    }
    this.library = next
    writeLibrary(next)
    await deleteMediaBlob(id)
    const marker = `${LIB_MARKER}${id}`
    for (const scheme of ['light', 'dark'] as const) {
      if (this.settings.wallpapers[scheme].image !== marker) continue
      this.patchWallpaper(scheme, { image: '' })
      // A slot with no media has nothing to paint, so the board takes over. Doing
      // it here rather than leaving the backdrop on an empty slot is what keeps the
      // page from going blank.
      if (this.settings.background !== 'fluid') {
        this.settings.background = 'fluid'
        writeBackground('fluid')
      }
    }
    if (this.enabled) {
      this.applySettings()
      this.applyFluidPalettes()
    }
    this.notify()
  }

  /** Load the stored library and collect the pre-library picture, once. */
  private loadLibrary(): void {
    this.library = readLibrary()
    // Both era-one slots are collected, each onto its own board: they wrote
    // different keys at different times and neither carries a scheme.
    for (const legacy of legacyImageEntries(this.library)) {
      void putMediaBlob(legacy.entry.id, dataUrlToBlob(legacy.dataUrl)).then((ok) => {
        if (!ok) return
        const next: MediaLibrary = { ...this.library, images: [...this.library.images, legacy.entry] }
        this.library = next
        writeLibrary(next)
        this.notify()
      })
    }
  }

  /**
   * Choose the theme preset, or drop to none.
   * @param id - a preset id, or '' for no theme.
   */
  setThemePreset(id: string): void {
    if (this.settings.theme.preset === id) return
    this.settings = { ...this.settings, theme: { ...this.settings.theme, preset: id } }
    writeTheme(this.settings.theme)
    this.applyTheme()
  }

  /**
   * Switch one of the preset's channels on or off.
   *
   * Off does not clear anything: the manual value the reader set stays where it
   * was, which is what makes switching back restore their colours rather than the
   * shipped ones.
   * @param channel - which channel.
   * @param value - whether the preset drives it.
   */
  setThemeChannel(channel: ThemeChannel, value: boolean): void {
    const current = this.settings.theme
    if (current.channels[channel] === value) return
    const theme: ThemeSettings = { ...current, channels: { ...current.channels, [channel]: value } }
    this.settings = { ...this.settings, theme }
    writeTheme(theme)
    this.applyTheme()
  }

  /**
   * Push the preset onto the page.
   *
   * Three places, because the channels do not all land in the same one: the ink is
   * a token layer, the glass tint and the fluid are custom properties the sheet
   * reads, and the glow and the critters are the effect properties the controllers
   * already consult. Writing the tokens again re-registers the override stack,
   * which is what ranks the preset above the skin's own table.
   */
  private applyTheme(): void {
    if (!this.enabled) return
    this.applyTokens()
    this.applyText()
    this.applyThemeColours()
    // The DevTools frame reads the ink, accent and scrollbar colours off the page,
    // so a preset change has to repaint it.
    this.inspectorGlass?.refresh()
    // The whale is not a CSS property: it is a canvas ink, so the channel has to be
    // pushed through the handle rather than written as a variable.
    this.applyWhaleInk()
    // The effect properties are written by ONE function, and this is what makes the
    // theme's colours reach them: a second writer here is how a themed glow ended up
    // overridden by the effect pane's own "not custom, so remove it" pass.
    this.applyEffectTuning()
  }

  /** The channel colours the sheet and the controllers read. */
  private applyThemeColours(): void {
    const style = document.documentElement.style
    const scheme = this.scheme()
    // 0. Slider water. The knobs are ordinary inputs, but the filled column beside
    //    them is this skin's own illustration — three stops plus a tail glow — and it
    //    was pinned to a literal blue, so every theme kept a blue slider. The accent
    //    channel drives it, because the water is the same app-colour as the buttons
    //    beside it.
    const slider = channelColour(this.settings.theme, 'accent', scheme)
    if (slider === '') {
      for (const name of ['--dsh-aqua-slider-head', '--dsh-aqua-slider-mid', '--dsh-aqua-slider-body', '--dsh-aqua-slider-tail']) {
        style.removeProperty(name)
      }
    } else {
      const at = (share: number, alpha: number): string => `color-mix(in srgb, color-mix(in srgb, ${slider} ${share}%, rgb(255 255 255)) ${alpha}%, transparent)`
      style.setProperty('--dsh-aqua-slider-head', at(22, 90))
      style.setProperty('--dsh-aqua-slider-mid', at(58, 86))
      style.setProperty('--dsh-aqua-slider-body', at(76, 92))
      style.setProperty('--dsh-aqua-slider-tail', at(56, 55))
    }
    // 1. Fluid: the board's three stops. The hue and depth knobs are inert while a
    //    preset drives the water, because the preset states the colours directly.
    const fluid = channelColour(this.settings.theme, 'fluid', scheme)
    if (fluid === '') {
      style.removeProperty('--dsh-aqua-theme-fluid-1')
      style.removeProperty('--dsh-aqua-theme-fluid-2')
    } else {
      style.setProperty('--dsh-aqua-theme-fluid-1', fluid)
      style.setProperty('--dsh-aqua-theme-fluid-2', channelColour(this.settings.theme, 'fluid', scheme, true))
    }
    // The glass tint is one property: the card recipes mix it into their own fill,
    // so the preset shifts the material without replacing the frost arithmetic.
    // The glass-brightness knob shares this channel: it mixes the tint toward
    // white (right) or ink (left), which reaches every rule that mixes its own
    // fill from `--dsh-aqua-theme-glass`, preset or not.
    const bright = this.settings.glassBrightness[scheme]
    const baseGlass = channelColour(this.settings.theme, 'glass', scheme)
    if (baseGlass === '' && bright === 0) {
      style.removeProperty('--dsh-aqua-theme-glass')
    } else {
      const seed = baseGlass === ''
        ? (scheme === 'dark' ? 'rgb(34 38 47)' : 'rgb(255 255 255)')
        : baseGlass
      const target = bright >= 0 ? 'rgb(255 255 255)' : (scheme === 'dark' ? 'rgb(4 7 13)' : 'rgb(11 18 32)')
      const share = Math.abs(bright) * 0.45
      style.setProperty('--dsh-aqua-theme-glass', `color-mix(in srgb, ${seed} ${100 - share}%, ${target} ${share}%)`)
    }
    // The edge: every hairline and every drop shadow this skin draws. Both sheets
    // stated it twice — a navy on the light board, a pale blue on the dark one — so
    // a theme recoloured the fills and left the outlines blue. It follows the ink,
    // because the outline belongs to the text's family and not to the accent: an
    // orange theme with orange outlines reads as a second accent, not as an edge.
    // The accent stands in when the reader has switched the ink off.
    const edge = channelColour(this.settings.theme, 'ink', scheme)
      || channelColour(this.settings.theme, 'accent', scheme)
    if (edge === '') style.removeProperty('--dsh-aqua-theme-edge')
    else style.setProperty('--dsh-aqua-theme-edge', edge)
    // The plugin's own page reads this for "selected" and for the focus ring. It used to
    // read the host token `--dsw-alias-state-business-primary`, which is a flat brand blue
    // in both schemes: a crimson preset kept a blue pill as its selected cell. The theme's
    // accent channel is what the pill is, and the host token stays the fallback in the
    // stylesheet, so an install with no preset is unchanged.
    const choice = channelColour(this.settings.theme, 'accent', scheme)
    if (choice === '') style.removeProperty('--dsh-aqua-choice-accent')
    else style.setProperty('--dsh-aqua-choice-accent', choice)
    // Glow, fish and mesh are NOT written here: applyEffectTuning owns them and
    // consults the theme first. Writing them in two places is what made a themed
    // glow look inert — the effect pane's own pass removed the property right after.
    // The fluid board itself: the shader takes colours, not properties.
    this.applyFluidPalettes()
  }

  /**
   * Store one region's press and push it onto the page.
   * @param id - which pane.
   * @param value - the whole record, already merged.
   */
  private commitRegion(id: PressRegion, value: RegionTuning): void {
    this.settings = { ...this.settings, regions: { ...this.settings.regions, [id]: value } }
    writeRegion(id, value)
    if (this.enabled) this.applyEffectTuning()
  }

  /** Store one layer's blur / frost and re-resolve the per-region properties. */
  private commitBlurLayer(layer: BlurLayer, value: BlurLayerTuning): void {
    this.settings = { ...this.settings, blurLayers: { ...this.settings.blurLayers, [layer]: value } }
    writeBlurLayer(layer, value)
    if (this.enabled) this.applyBlurTuning()
  }

  /** Store one region's blur / frost and re-resolve the per-region properties. */
  private commitBlurRegion(id: BlurRegion, value: BlurTuning): void {
    this.settings = { ...this.settings, blurRegions: { ...this.settings.blurRegions, [id]: value } }
    writeBlurRegion(id, value)
    if (this.enabled) this.applyBlurTuning()
  }

  /**
   * Resolve every region's blur and frost for the active scheme and write them as
   * custom properties. The stylesheet reads these per region through
   * `--dsh-aqua-blur-<id>` / `--dsh-aqua-frost-<id>`.
   */
  private applyBlurTuning(): void {
    const scheme = this.scheme()
    const style = document.documentElement.style
    const resolved = resolveBlur(
      {
        blur: this.settings.blur,
        frost: this.settings.frost,
        brightness: this.settings.glassBrightness[scheme],
      },
      this.settings.blurLayers,
      this.settings.blurRegions,
      scheme,
    )
    for (const id of BLUR_REGION_IDS) {
      const pair = resolved[id]
      const factor = this.brightFactorOf(pair.brightness)
      style.setProperty(`--dsh-aqua-blur-${id}`, `${pair.blur}px`)
      style.setProperty(`--dsh-aqua-frost-${id}`, String(Math.min((pair.frost / 50) * factor, 1.4)))
      style.setProperty(`--dsh-aqua-dim-${id}`, `${(Math.max(0, -pair.brightness) / 100) * 45}%`)
      style.setProperty(`--dsh-aqua-lift-${id}`, `${(Math.max(0, pair.brightness) / 100) * 30}%`)
    }
    const globalBright = this.settings.glassBrightness[scheme]
    const globalFactor = this.brightFactorOf(globalBright)
    style.setProperty('--dsh-aqua-global-blur', `${this.settings.blur}px`)
    style.setProperty('--dsh-aqua-global-frost', String(Math.min(Math.min(this.settings.frost / 50, 1.4) * globalFactor, 1.4)))
    style.setProperty('--dsh-aqua-global-dim', `${(Math.max(0, -globalBright) / 100) * 45}%`)
    style.setProperty('--dsh-aqua-global-lift', `${(Math.max(0, globalBright) / 100) * 30}%`)
  }

  /** The glass-brightness multiplier for one signed value; 1 at 0. */
  private brightFactorOf(bright: number): number {
    return bright >= 0 ? 1 + (bright / 100) * 0.6 : 1 - (Math.abs(bright) / 100) * 0.85
  }

  /** The glass-brightness multiplier for the active scheme; 1 at 0. */
  private glassBrightFactor(): number {
    return this.brightFactorOf(this.settings.glassBrightness[this.dark ? 'dark' : 'light'])
  }

  /**
   * Store one effect's tuning and push it onto the page.
   * @param id - which effect.
   * @param value - the whole record, already merged.
   */
  private commitTuning(id: EffectId, value: EffectTuning): void {
    this.settings = { ...this.settings, tuning: { ...this.settings.tuning, [id]: value } }
    writeTuning(id, value)
    if (this.enabled) this.applyEffectTuning()
  }

  /** Set the ambient marine-life flag (fish / bubbles / plankton). */
  setCritters(value: boolean): void {
    if (value === this.settings.critters) return
    this.settings.critters = value
    writeCritters(value)
    if (this.enabled) this.applySettings()
  }

  /** Set the interactive-mesh flag (dot-grid decoration). */
  setMesh(value: boolean): void {
    if (value === this.settings.mesh) return
    this.settings.mesh = value
    writeMesh(value)
    if (this.enabled) this.syncMesh()
  }

  /** Set the cursor-spotlight flag (pointer-tracking glass glow). */
  setSpotlight(value: boolean): void {
    if (value === this.settings.spotlight) return
    this.settings.spotlight = value
    writeSpotlight(value)
    if (this.enabled) this.applySettings()
  }

  /** Set the hover-press flag (pane sinks a touch under the cursor). */
  /** Set the still-cancel flag: a resting hover lets go of the press. */
  setPressStill(value: boolean): void {
    if (this.settings.pressStill === value) return
    this.settings = { ...this.settings, pressStill: value }
    writePressStill(value)
    if (this.enabled) this.applyEffectTuning()
  }

  /** Set the still time, ms: how long a hover may rest before the press lets go. */
  setPressStillMs(value: number): void {
    const next = clampPressStillMs(value)
    if (this.settings.pressStillMs === next) return
    this.settings = { ...this.settings, pressStillMs: next }
    writePressStillMs(next)
    if (this.enabled) this.applyEffectTuning()
  }

  setPress(value: boolean): void {
    if (value === this.settings.press) return
    this.settings.press = value
    writePress(value)
    if (this.enabled) this.applySettings()
  }

  /** Set the page-edge-fade flag. */
  setEdgeFade(value: boolean): void {
    if (value === this.settings.edgeFade) return
    this.settings.edgeFade = value
    writeEdgeFade(value)
    if (this.enabled) this.applySettings()
  }

  /** Set the fish rim-glow flag (off keeps the drop-shadow filter off). */
  setFishGlow(value: boolean): void {
    if (value === this.settings.fishGlow) return
    this.settings.fishGlow = value
    writeFishGlow(value)
    if (this.enabled) this.applySettings()
  }

  /** Set the liquid selected-capsule flag. */
  setLiquid(value: boolean): void {
    if (value === this.settings.liquid) return
    this.settings.liquid = value
    writeLiquid(value)
    if (this.enabled) this.applySettings()
  }

  /** Set a scheme's wallpaper blur radius (px). */
  setWallpaperBlur(value: number, scheme: AquaScheme = this.scheme()): void {
    this.patchWallpaperKnob(scheme, 'blur', value)
  }

  /** Set a scheme's wallpaper frost veil (0-100). */
  setWallpaperFrost(value: number, scheme: AquaScheme = this.scheme()): void {
    this.patchWallpaperKnob(scheme, 'frost', value)
  }

  /** Set a scheme's video wallpaper blur radius (px). */
  setVideoBlur(value: number, scheme: AquaScheme = this.scheme()): void {
    this.patchWallpaperKnob(scheme, 'videoBlur', value)
  }

  /** Set a scheme's video wallpaper brightness (0-100, 100 = fully lit). */
  setVideoBrightness(value: number, scheme: AquaScheme = this.scheme()): void {
    this.patchWallpaperKnob(scheme, 'videoBrightness', value)
  }

  private sync(): void {
    if (this.enabled) this.mount()
    else this.unmount()
  }

  /** Write the knob-driven CSS variables and mode attributes onto <html>. */
  private applySettings(): void {
    const style = document.documentElement.style
    // The active scheme's slot owns the wallpaper and its tuning knobs; an
    // empty slot means the fluid board paints that scheme instead.
    const wallpaper = this.settings.wallpapers[this.scheme()]
    const backdrop = this.backdrop()
    const isVideo = isVideoMarker(wallpaper.image)
    const glassBright = this.settings.glassBrightness[this.dark ? 'dark' : 'light']
    style.setProperty('--dsh-aqua-blur', `${this.settings.blur}px`)
    // Frost 0-100 → a 0-1.4 alpha multiplier (50 = 1x). Capped so max frost
    // stays translucent frosted glass instead of collapsing to a solid
    // opaque slab (the dark card would otherwise hit 100% and read as solid
    // navy). The glass-brightness knob multiplies this multiplier, so the
    // rules that mix their own fill from the frost token answer the knob too.
    style.setProperty('--dsh-aqua-frost', String(Math.min(Math.min(this.settings.frost / 50, 1.4) * this.glassBrightFactor(), 1.4)))
    this.applyBlurTuning()
    // Glass brightness: 0 = shipped look; one direction everywhere (right brightens,
    // left dims), one signed value per scheme. The rules that mix their own fill
    // straight from `--dsh-aqua-frost` never read a lift/dim token, so the knob
    // scales the frost multiplier itself: every fill in the skin answers one number.
    style.setProperty('--dsh-aqua-glass-dim', `${(Math.max(0, -glassBright) / 100) * 45}%`)
    style.setProperty('--dsh-aqua-glass-lift', `${(Math.max(0, glassBright) / 100) * 30}%`)
    // Popup / submenu fill strength, independent of the card frost.
    style.setProperty('--dsh-aqua-menu-opacity', String(this.settings.menuOpacity))
    // The new-session button's frost rides the same knob, +20 points.
    style.setProperty('--dsh-aqua-surface-frost', String(Math.min((this.settings.frost + 20) / 50, 1.4)))
    // The cursor glow is a neutral white specular highlight: it no longer
    // follows the fluid tone, so the 色调 slider recolors the water only and
    // the glass always glows white. Light mode needs a heavier wash — the pane
    // there is already white-on-white, so the dark-mode alpha would vanish
    // into the frosted fill.
    //
    // The dark board takes a third of what it used to. A white wash on a near-black
    // pane goes straight to the eye: the point of the highlight here is to tell the
    // reader which pane the pointer is on, and a pane edge already does that at a
    // tenth of the brightness.
    style.setProperty('--dsh-aqua-spot-color', this.dark
      ? 'rgba(255, 255, 255, 0.05)'
      : 'rgba(255, 255, 255, 0.5)')
    style.setProperty('--dsh-aqua-wallpaper-blur', `${wallpaper.blur}px`)
    style.setProperty('--dsh-aqua-wallpaper-frost', String(wallpaper.frost / 100))
    // Video wallpaper: blur rides the video's own filter; brightness drives
    // the scrim veil's alpha (100 = fully lit / no veil, 0 = deepest dim,
    // capped at 0.65 so the film never goes fully black).
    style.setProperty('--dsh-aqua-video-blur', `${wallpaper.videoBlur}px`)
    style.setProperty('--dsh-aqua-video-dim', String(((100 - wallpaper.videoBrightness) / 100) * 0.65))
    // Background brightness: dark mode darkens (0 = pure black, 50 = off),
    // light mode brightens (50 = off, 100 = pure white). The overlay reads the
    // resolved scheme's own slot; the knob's half-range follows the same slot.
    const dark = this.dark
    const brightness = this.settings.bgBrightness[this.backdrop()][dark ? 'dark' : 'light']
    style.setProperty('--dsh-aqua-brightness-black', String(dark ? Math.max(0, (50 - brightness) / 50) : 0))
    style.setProperty('--dsh-aqua-brightness-white', String(dark ? 0 : Math.max(0, (brightness - 50) / 50)))

    // The floating-card layout is the only one; this attribute is what every
    // layout rule in the sheet is gated on, so it is always set while the
    // layer is mounted.
    document.documentElement.setAttribute('data-dsh-float', '')

    // Cursor spotlight and hover press ride the floating glass.
    document.documentElement.toggleAttribute(SPOTLIGHT_ATTRIBUTE, this.settings.spotlight)
    document.documentElement.toggleAttribute(PRESS_ATTRIBUTE, this.settings.press)
    // Fish rim-glow is a document attribute so the stylesheet can gate the
    // drop-shadow filter without a second CSS variable.
    if (this.settings.fishGlow) document.documentElement.setAttribute('data-dsh-aqua-fish-glow', 'on')
    else document.documentElement.removeAttribute('data-dsh-aqua-fish-glow')
    document.documentElement.toggleAttribute('data-dsh-aqua-liquid', this.settings.liquid)
    // The crisp-press flag is a document attribute, not a property: the sheet drops
    // the transcript's halo from it, and the attribute is what a CSS rule can read.
    // The edge bands are DOM nodes rather than CSS, so a live flip has to
    // mount or drop them here; `mount()` calls the same helper.
    this.syncEdgeFade()

    // Backdrop source: flip the ambient container between fluid and wallpaper.
    // A scheme whose slot is empty keeps the fluid board, so clearing one
    // scheme's wallpaper never leaves a blank page in the other.
    const ambient = document.querySelector<HTMLElement>('[data-dsh-aqua-ambient]')
    if (ambient !== null) ambient.dataset.background = backdrop
    if (ambient !== null) ambient.dataset.critters = this.settings.critters ? 'on' : 'off'
    // The fluid board is only visible over the fluid backdrop; on a wallpaper the
    // shader parks instead of burning a 30fps loop behind an opaque picture.
    this.syncFluidPower()
    // The wallpaper may be an image or a video: images and small videos are
    // data URLs; large videos are `idb:<id>` markers (blob in IndexedDB);
    // File System Access videos are `fsa:<name>` markers (the handle lives
    // in IndexedDB and re-reads the original file).
    const wallpaperLayer = document.querySelector<HTMLElement>('[data-dsh-aqua-wallpaper-layer]')
    if (wallpaperLayer !== null) {
      wallpaperLayer.dataset.background = backdrop
      wallpaperLayer.dataset.media = isVideo ? 'video' : 'image'
    }
    // Mirror the wallpaper state onto <html> so the stylesheet can scope
    // video-mode readability rules (bubble plates) without touching the app.
    const wallpaperOn = backdrop !== 'fluid'
    // The grid is drawn at a whisper over the fluid board; on a picture or a
    // film it competes with real imagery, so it takes a small gain there.
    this.meshHandle?.setBackdrop(wallpaperOn)
    document.documentElement.toggleAttribute('data-dsh-aqua-wallpaper', wallpaperOn)
    if (wallpaperOn) {
      document.documentElement.setAttribute('data-dsh-aqua-media', isVideo ? 'video' : 'image')
    } else {
      document.documentElement.removeAttribute('data-dsh-aqua-media')
    }
    const img = document.querySelector<HTMLImageElement>('[data-dsh-aqua-wallpaper-img]')
    if (img !== null) {
      if (wallpaperOn && !isVideo) {
        // A generated preset is a data URL and needs no read; a library entry is a
        // blob, so it resolves asynchronously and the id guards against a switch
        // that lands while the read is in flight.
        const preset = syncWallpaperUrl(wallpaper.image)
        if (preset !== '') {
          img.src = preset
        } else if (isLibraryMarker(wallpaper.image)) {
          const id = libraryIdOf(wallpaper.image)
          const marker = wallpaper.image
          const loadId = ++this.imageLoadId
          void loadMediaBlob(id).then((blob) => {
            if (blob === null || !this.isCurrentImageLoad(img, marker, loadId)) return
            this.adoptImage(img, URL.createObjectURL(blob))
          })
        } else {
          img.src = wallpaper.image
        }
      } else {
        img.removeAttribute('src')
        this.releaseImageUrl()
      }
    }
    const video = document.querySelector<HTMLVideoElement>('[data-dsh-aqua-wallpaper-video]')
    if (video !== null) {
      if (wallpaperOn && isVideo) {
        const marker = wallpaper.image
        if (marker.startsWith(`${LIB_MARKER}`)) {
          if (!this.restoreCachedVideo(video, marker)) {
            const loadId = ++this.videoLoadId
            void loadMediaBlob(libraryIdOf(marker)).then((blob) => {
              if (blob === null || !this.isCurrentVideoLoad(video, marker, loadId)) return
              this.adoptVideo(video, URL.createObjectURL(blob), marker)
            })
          }
        } else if (marker.startsWith('idb:')) {
          if (!this.restoreCachedVideo(video, marker)) {
            const loadId = ++this.videoLoadId
            void loadVideoBlob(marker.slice(4)).then((blob) => {
              if (blob === null || !this.isCurrentVideoLoad(video, marker, loadId)) return
              this.adoptVideo(video, URL.createObjectURL(blob), marker)
            })
          }
        } else if (marker.startsWith('fsa:')) {
          if (!this.restoreCachedVideo(video, marker)) {
            const scheme = this.scheme()
            const loadId = ++this.videoLoadId
            void loadVideoHandle(scheme).then(async (handle) => {
              if (handle === null || !this.isCurrentVideoLoad(video, marker, loadId)) return
              try {
                // The browser remembers the file authorization; only a live
                // grant lets us re-read the original file automatically.
                const permission = await handle.queryPermission({ mode: 'read' })
                if (permission !== 'granted' || !this.isCurrentVideoLoad(video, marker, loadId)) return
                const file = await handle.getFile()
                if (!this.isCurrentVideoLoad(video, marker, loadId)) return
                this.adoptVideo(video, URL.createObjectURL(file), marker)
              } catch {
                /* file moved/deleted or access revoked — stays empty until re-picked */
              }
            })
          }
        } else if (video.getAttribute('src') !== marker) {
          video.setAttribute('src', marker)
          this.configureWallpaperVideo(video)
        }
      } else {
        video.pause()
        video.removeAttribute('src')
        video.load()
      }
    }
  }

  /**
   * The host's live font sizes, role by role.
   *
   * Read from the theme service rather than stored here: the host owns them, DSH
   * 设置 → 外观 edits the same values, and a second copy would drift the first time
   * somebody used that page.
   * @returns integer px sizes.
   */
  getFontSizes(): Record<FontRole, number> {
    const sizes = this.ctx.theme.getTheme().fontSizes
    return { text: sizes.text, code: sizes.code, terminal: sizes.terminal }
  }

  /**
   * Change one role's size through the host.
   *
   * The host validates the value itself — an out-of-range or fractional number
   * throws — so it is clamped here first rather than handed over to be rejected.
   * @param role - which role.
   * @param px - the wanted size.
   */
  setFontSize(role: FontRole, px: number): void {
    const spec = FONT_SIZE_SPECS[role]
    const next = Math.min(spec.max, Math.max(spec.min, Math.round(px)))
    if (this.ctx.theme.getTheme().fontSizes[role] === next) return
    this.ctx.theme.setFontSize(role, next)
  }

  /**
   * Whether an in-flight picture read is still the one that should paint.
   *
   * Same guard the video path has, for the same reason: two quick picks race, and
   * the loser must not overwrite the winner's element.
   * @param img - the element being written.
   * @param marker - the marker this read belongs to.
   * @param loadId - the read's id.
   * @returns true when it is still current.
   */
  private isCurrentImageLoad(img: HTMLImageElement, marker: string, loadId: number): boolean {
    return this.imageLoadId === loadId && this.enabled && img.isConnected
      && this.backdrop() !== 'fluid'
      && this.settings.wallpapers[this.scheme()].image === marker
  }

  /** Set the picture and keep its object URL so it can be released. */
  private adoptImage(img: HTMLImageElement, url: string): void {
    this.releaseImageUrl()
    this.imageObjectUrl = url
    img.src = url
  }

  /** Revoke the current picture's object URL; nothing else frees that memory. */
  private releaseImageUrl(): void {
    if (this.imageObjectUrl === undefined) return
    URL.revokeObjectURL(this.imageObjectUrl)
    this.imageObjectUrl = undefined
  }

  /** Adopt a freshly created object URL for the given slot marker. */
  private adoptVideo(video: HTMLVideoElement, url: string, marker: string): void {
    if (this.videoObjectUrl !== undefined) URL.revokeObjectURL(this.videoObjectUrl)
    this.videoObjectUrl = url
    this.videoBlobId = marker
    video.setAttribute('src', url)
    this.configureWallpaperVideo(video)
  }

  /** Ignore loads superseded by a backdrop switch, replacement, or unmount. */
  private isCurrentVideoLoad(video: HTMLVideoElement, marker: string, loadId: number): boolean {
    return this.videoLoadId === loadId && this.enabled && video.isConnected
      && this.backdrop() !== 'fluid' && this.settings.wallpapers[this.scheme()].image === marker
  }

  /** The wallpaper plays as a plain <video> element (the browser's own
   *  decoder, no player chrome at all): looping on, cover fill via CSS, and
   *  autoplay with a muted fallback where policy requires it. A direct
   *  element (not an iframe) keeps backdrop-filter working over it, so the
   *  glass panels stay frosted above the video. */
  private configureWallpaperVideo(video: HTMLVideoElement): void {
    video.loop = true
    if (!video.paused) return
    void video.play().catch(() => {
      // Autoplay policy blocked unmuted playback — mute and retry.
      video.muted = true
      void video.play().catch(() => { /* ignore */ })
    })
  }

  /** Drop the cached object URL once neither scheme's slot references it. */
  private releaseUnusedVideoCache(): void {
    if (this.videoObjectUrl === undefined) return
    const used = this.videoBlobId !== undefined
      && [this.settings.wallpapers.light.image, this.settings.wallpapers.dark.image].includes(this.videoBlobId)
    if (used) return
    URL.revokeObjectURL(this.videoObjectUrl)
    this.videoObjectUrl = undefined
    this.videoBlobId = undefined
  }

  /** Reuse a cached file without restarting it on ordinary knob changes. */
  private restoreCachedVideo(video: HTMLVideoElement, marker: string): boolean {
    if (this.videoBlobId !== marker || this.videoObjectUrl === undefined) return false
    // Switching to the fluid background (or to the other scheme) clears the
    // element's src but keeps the cached URL; restore it when the user comes
    // back to the same video.
    if (video.getAttribute('src') !== this.videoObjectUrl) {
      video.setAttribute('src', this.videoObjectUrl)
      this.configureWallpaperVideo(video)
    }
    return true
  }

  /**
   * Apply the token layers.
   *
   * Three of them, because they must rank against each other in a fixed order:
   * the skin's own palette first, then the chosen ink palette, then the small
   * copy's ink. A later layer on the same token wins, so the region an author
   * set last is the one that paints even when it lands on the same property as an
   * earlier layer.
   */
  private applyTokens(): void {
    for (const dispose of this.tokenDisposers) dispose()
    this.tokenDisposers = []
    const text = this.settings.text
    const theme = this.settings.theme
    const layers: ThemeTokenOverrides[] = [AQUA_TOKEN_OVERRIDES]
    // The theme's ink. A manual palette no longer sits on top: the theme list IS
    // the ink list now, so a colour somebody picked by hand is a theme they chose.
    const ink = inkTokens(theme)
    if (Object.keys(ink).length > 0) layers.push(ink)
    // The accent family is its own switch, on its own layer: a crimson page with the
    // app's own blue button is a real choice, and the ink layer must not carry it.
    const accent = accentTokens(theme)
    if (Object.keys(accent).length > 0) layers.push(accent)
    // The scrollbar is a surface colour the host reads from four aliases. Written as
    // a layer rather than as inline properties so it ranks with the rest of the
    // theme instead of against it.
    const bars = this.scrollbarTokenPairs()
    if (Object.keys(bars).length > 0) layers.push(bars)
    // The two step inks are NOT pushed here any more. They are layer-scoped properties
    // now (see `applyText`), because a hand-picked hint colour used to be a
    // document-wide token override and therefore reached the rails and the sheets as
    // well as the conversation. The tree replaced it: the same colour is written on the
    // layer that owns it, and the tokens are only re-pointed inside that scope.
    this.tokenDisposers = layers.map((layer, index) =>
      this.ctx.theme.overrideTokens(`${OVERRIDE_SOURCE}-${index}`, layer))
  }

  /**
   * The scrollbar's four aliases, resolved for the scheme on screen.
   *
   * The host's own sheet reads `--dsw-alias-scrollbar-bg-l1` / `-l2` and their
   * hover pair, so writing these four is what makes the window bar, the transcript
   * bar and the plugin's own bars one colour. `scrollbarTokens` states the theme's
   * colour at two opacities; a theme off leaves the skin's neutral ink in place.
   * @returns the token table, empty when the channel is off.
   */
  private scrollbarTokenPairs(): ThemeTokenOverrides {
    const both = scrollbarTokens(this.settings.theme)
    const out: ThemeTokenOverrides = {}
    // One colour per board. The host swaps its whole palette on the `body`
    // attribute, so a bar resolved for the light board is the wrong ink on the dark
    // one — and the layer used to resolve it for whichever scheme happened to be
    // active at the time, then never rewrite it, which is why the dark bar kept the
    // light thumb until the page was rebuilt.
    for (const name of Object.keys(both.light)) {
      out[name] = { light: both.light[name], dark: both.dark[name] ?? both.light[name] }
    }
    return out
  }

  /**
   * Apply the ink the token layers cannot express.
   *
   * The conversation's own colour is a scoped override: it must not reach the
   * sidebar or a dialog, so it is a custom property the stylesheet reads behind an
   * attribute rather than a document-wide token.
   */
  private applyText(): void {
    const style = document.documentElement.style
    const text = this.settings.text
    // One property, and gone when it follows the body: `inherit` in the sheet's
    // fallback is what "follow" means, and an empty stack would be an invalid
    // family that the browser drops.
    if (text.hintFamily === '') style.removeProperty('--dsh-aqua-hint-family')
    else style.setProperty('--dsh-aqua-hint-family', text.hintFamily)
    // The conversation's own colour is the session layer's body role now, so the old
    // attribute that scoped it is cleared: leaving it would let a property from two
    // releases ago out-rank the tree.
    document.documentElement.removeAttribute('data-dsh-aqua-chat-ink')
    // One custom property per region and column; 0 means "follow", which is
    // expressed by REMOVING the property so the stylesheet's fallback (the global
    // custom property) takes over. Writing 0px would be a real, invalid weight.
    const scheme = this.scheme()
    // Every role's answers, resolved for every pane, then handed to the stamper.
    //
    // The answers cannot be custom properties read from an ancestor. The host declares
    // its own `color` in 1959 rules and its own `font-size` in 1261, and those sit
    // closer to the text than any container this sheet can reach — a value inherited
    // from the pane loses to every one of them, which is why turning a role on used to
    // change nothing at all. The stamper therefore writes the five answers as inline
    // declarations on the element that draws the text (see `role-stamper.ts`).
    //
    // Following is resolved HERE, not by a CSS fallback chain: `resolvePaneRole` walks
    // pane → its layer → that layer's parent → window, so a rail that follows a window
    // setting actually reads it. The old chain expressed "follow" by omitting a
    // property and letting `var()` fall through, which works one level deep and stops
    // working at two.
    const roleTable: Record<string, Record<InkRole, RoleValues>> = {}
    // `transcript` is a table key of its own: the transcript carries no region hook (it
    // is the session layer's body, and the header, composer and environment card are its
    // siblings), so the stamper gives it this key while `paneOf` walks. It resolves
    // against the session layer, exactly like a pane that follows it.
    const paneIds = ['', 'transcript', ...INK_REGIONS]
    for (const id of paneIds) {
      const own = {} as Record<InkRole, RoleValues>
      for (const role of INK_ROLE_IDS) {
        const themed = channelColour(this.settings.theme, ROLE_CHANNEL[role], scheme)
        const resolved = id === ''
          ? resolveLayerRole(text.layers, 'window', role, scheme, themed)
          : id === 'transcript'
            ? resolveLayerRole(text.layers, 'session', role, scheme, themed)
            : resolvePaneRole(text, id, role, scheme, themed)
        // The strength is folded into the colour. A separate number would need the
        // element rule to branch on its sign, and `color-mix` can express both
        // directions in the one place the ink is already known.
        const strength = Math.max(0, Math.min(100, 100 + resolved.opacity))
        own[role] = {
          ink: resolved.ink === ''
            ? (resolved.opacity === 0 ? '' : tinted(PALETTE_INK[role], strength))
            : tinted(resolved.ink, strength),
          family: resolved.family,
          size: resolved.size,
          weight: resolved.weight,
          leading: resolved.leading,
        }
      }
      roleTable[id] = own
    }
    setRoleTable(roleTable)
    // The rail's rows are the one place the host writes a literal size that no
    // ancestor can reach, so they keep a multiplier. It is derived from the same
    // resolved body size, which means it can never disagree with the row control.
    //
    // The same body answer also feeds the text that carries no role: an input and a
    // code block draw from the host's `--dsh-content-font-size`, so the pane gets a
    // DELTA to add to it rather than a replacement size. A reader who leaves the row
    // centred therefore keeps the host's own font setting, and a −2 moves a 14px pane
    // to 12px while a pane the host already draws at 16px goes to 14px.
    for (const id of INK_REGIONS) {
      const bodyResolved = resolvePaneRole(text, id, 'body', scheme, channelColour(this.settings.theme, ROLE_CHANNEL.body, scheme))
      const scaleName = paneScaleProperty(id)
      if (bodyResolved.size !== 0) {
        const ratio = (SHIPPED_BODY_PX + bodyResolved.size) / SHIPPED_BODY_PX
        style.setProperty(scaleName, String(Math.round(ratio * 1000) / 1000))
      } else style.removeProperty(scaleName)
      const deltaName = `--dsh-aqua-content-delta-${id}`
      if (bodyResolved.size !== 0) style.setProperty(deltaName, `${bodyResolved.size}px`)
      else style.removeProperty(deltaName)
    }
    // The code and terminal scopes sit outside the window tree, so they get their
    // own pair of properties: the ink (strength already folded in) and the weight
    // delta turned into an absolute weight off the host's 400 baseline. An empty
    // ink removes the property so the host's own colour paints again.
    for (const id of SCOPE_IDS) {
      const resolved = resolveScopeInk(
        text.scopes[id],
        scheme,
        channelColour(this.settings.theme, ROLE_CHANNEL.body, scheme) || 'var(--dsw-alias-label-primary)',
      )
      if (resolved.ink === '') style.removeProperty(`--dsh-aqua-scope-${id}-ink`)
      else style.setProperty(`--dsh-aqua-scope-${id}-ink`, resolved.ink)
      if (resolved.weight === 0) style.removeProperty(`--dsh-aqua-scope-${id}-weight`)
      else style.setProperty(`--dsh-aqua-scope-${id}-weight`, String(Math.max(100, 400 + resolved.weight)))
    }
    // The layer loop above is gone with the pane loop: one resolved table is now the
    // only place a role's answers exist, and the stamper writes them onto the elements.
    // A layer is not a paint target of its own — it is the middle of the walk the
    // resolver performs — so writing it into document-level properties as well would
    // be a second copy of the same answer, kept by hand, that the page no longer reads.
  }

  private mount(): void {
    document.documentElement.setAttribute(AQUA_ATTRIBUTE, '')
    ensureAmbientScene()
    this.syncEdgeFade()
    this.applySettings()
    this.applyTokens()
    this.applyText()
    this.applyThemeColours()
    // The glow, the fish and the grid are written by ONE function, and until it ran
    // here their properties only appeared once a knob moved: a theme chosen on a
    // fresh page set the water and the glass, and left the light and the fish on the
    // shipped colour until something else happened to re-run it.
    this.applyEffectTuning()
    this.mountFluid()
    this.startSeamStamper()
    this.startRoleStamper()
    this.startSpotlightFeed()
    this.startTitleTips()
    this.startContextMenu()
    this.startInspectorGlass()
    this.syncFonts()
    this.syncWhale()
    this.syncMesh()
  }

  /**
   * Mount or drop the page edge-fade bands to match enabled + the edgeFade flag.
   *
   * The bands are two 13px frosted strips pinned to the top and bottom of the
   * viewport. They are the one decoration that some users read as an extra wash
   * over the content rather than as depth, so they get their own switch instead
   * of riding the master flag.
   */
  private syncEdgeFade(): void {
    if (this.enabled && this.settings.edgeFade) ensurePageFades()
    else removePageFades()
  }

  /** Mount or drop the particle whale to match enabled + the whale flag. */
  private syncWhale(): void {
    if (this.enabled && this.settings.whale) {
      if (this.whaleHandle !== undefined) {
        // Already mounted: only the ink can have changed, and re-mounting would
        // replay the assembly animation for a colour tweak.
        this.applyWhaleInk()
        return
      }
      const ambient = document.querySelector<HTMLElement>('[data-dsh-aqua-ambient]')
      if (ambient === null) return
      this.whaleHandle = mountWhale(ambient, this.dark)
      this.applyWhaleInk()
    } else {
      this.whaleHandle?.dispose()
      this.whaleHandle = undefined
    }
  }

  /**
   * Push the ink to the mounted whale.
   *
   * `scheme` mode passes nulls, which is the engine's own per-scheme pair — the
   * appearance the theme has always shipped. `custom` passes both colours,
   * because one colour cannot read on both boards either.
   */
  private applyWhaleInk(): void {
    if (this.whaleHandle === undefined) return
    // The theme beats the picker, the same order every other colour uses. The whale
    // used to be the one thing that could not follow a theme: its ink was a
    // two-option picker with no channel behind it, so a crimson theme left a blue
    // fish swimming in it.
    const themed = channelColour(this.settings.theme, 'whale', this.scheme())
    if (themed !== '') {
      this.whaleHandle.setInk(themed, themed)
      return
    }
    if (this.settings.whaleInk === 'custom') {
      this.whaleHandle.setInk(this.settings.whaleInkLight, this.settings.whaleInkDark)
    } else {
      this.whaleHandle.setInk(null, null)
    }
  }

  /**
   * Write the per-effect tuning onto the page.
   *
   * Everything lands as a CSS custom property on <html>, which is what both the
   * stylesheet and the canvas renderers read — one write path for the real scene
   * and the samples on the theme page. Density is the exception: a count cannot
   * be expressed as a property, so the critter list is rebuilt instead.
   */
/**
   * Write the weights and the hint opacity onto <html>.
   *
   * The host has no weight channel, so these are the skin's own properties:
   * its stylesheet reads them where it paints text, and nothing outside it does.
   * A weight therefore cannot fight the host's own hard-coded rules.
   */
  /**
   * Put the stored font picks back onto the page.
   *
   * The host stores the stacks it was given, so this only has to run when the
   * record and the host could disagree — i.e. after a restart, or after the user
   * cleared the host-side value from 设置 → 外观. The imported faces are injected
   * first: handing the host a family whose `@font-face` is not registered yet
   * would render one frame in the fallback.
   */
  private syncFonts(): void {
    if (!this.enabled) return
    // The skin's own body rule reads --dsh-aqua-font-ui, which outranks the host's
    // token. A picked family therefore has to land there as well, or the choice
    // shows in 设置 → 外观 and nowhere else.
    const style = document.documentElement.style
    const apply = (imported: readonly ImportedFont[]): void => {
      for (const role of FONT_ROLES) {
        const pick = this.settings.fonts[role]
        if (pick === 'theme') {
          if (role === 'text') style.removeProperty('--dsh-aqua-font-ui')
          const current = this.ctx.theme.getTheme().fontFamilies[role]
          if (current !== '') this.ctx.theme.setFontFamily(role, '')
          continue
        }
        const family = fontStackOf(role, pick, imported)
        if (family === '') continue
        if (role === 'text') style.setProperty('--dsh-aqua-font-ui', family)
        if (this.ctx.theme.getTheme().fontFamilies[role] === family) continue
        this.ctx.theme.setFontFamily(role, family)
      }
    }
    void ensureImportedFontFaces().then(apply, () => { apply([]) })
    this.applyTypography()
  }

  /**
   * Write the weights and the line rhythm.
   *
   * The host publishes its markdown style as `font:` SHORTHANDS
   * (`--dsw-font-markdown-base: 14px / 24px …`), and the per-part tokens beside
   * them — `…-font-weight`, `…-line-height` — are defined but never read. So a
   * weight or a line rhythm only lands if the shorthand itself is rewritten, which
   * is what `markdownShorthands` composes.
   *
   * The properties go on `document.body`, not on the root element: the host defines
   * them on `body`, and a value written on `<html>` is shadowed by that more
   * specific declaration. Writing them on the body leaves the host's own stylesheet
   * untouched (they are the same properties, re-declared inline).
   */
  private applyTypography(): void {
    if (!this.enabled) return
    const scheme = this.scheme()
    const root = document.documentElement.style
    const tuning = this.settings.typography
    for (const role of WEIGHT_ROLES) {
      root.setProperty(WEIGHT_SPECS[role].variable, String(tuning.weight[role][scheme]))
    }
    // The document-wide explanation strength is gone from the page: every role's card
    // carries its own, which is the only place a strength can be per-role. The property
    // is still cleared here so an install that stored a value before this reads exactly
    // the shipped look.
    root.removeProperty('--dsh-aqua-hint-opacity')

    const text = this.settings.text
    // The global pair is what a region without an override falls back to; the
    // rhythm multiplies both. One shorthand set for the whole document is enough —
    // the per-region columns are plain `font-weight` declarations in the sheet,
    // because a shorthand would also reset size and family.
    const body = tuning.weight.body[scheme]
    const heading = tuning.weight.heading[scheme]
    const shorthands = markdownShorthands({ body, heading, lineHeight: text.lineHeight })
    for (const [name, value] of Object.entries(shorthands)) {
      document.body.style.setProperty(name, value)
    }
  }

  private applyEffectTuning(): void {
    const scheme = this.scheme()
    const style = document.documentElement.style
    const of = (id: EffectId): EffectTuning => this.settings.tuning[id]

    // 跟随样式 IS the built-in look. The custom values stay in storage so switching
    // back does not lose them, but they only take effect in custom mode — otherwise
    // choosing the built-in look left the page on the previous custom numbers and
    // the only way back was to retype them.
    const custom = (id: EffectId): boolean => of(id).mode === 'custom'

    // A colour channel the theme drives belongs to the theme until it is switched
    // off, so the effect pane does not compete for the same property: it writes its
    // own value only when the channel is idle.
    const themed = (channel: ThemeChannel): boolean => channelOn(this.settings.theme, channel)
    const critters = of('critters')
    style.setProperty('--dsh-aqua-critter-scale', String(custom('critters') ? critters.scale[scheme] : 1))
    if (themed('critters')) {
      style.setProperty('--dsh-aqua-critter-color', channelColour(this.settings.theme, 'critters', scheme))
    } else if (custom('critters')) {
      style.setProperty('--dsh-aqua-critter-color', critters.colour[scheme])
    } else {
      style.removeProperty('--dsh-aqua-critter-color')
    }

    const mesh = of('mesh')
    if (themed('mesh')) {
      style.setProperty('--dsh-aqua-mesh-color', channelColour(this.settings.theme, 'mesh', scheme))
    } else if (custom('mesh')) {
      style.setProperty('--dsh-aqua-mesh-color', mesh.colour[scheme])
    } else {
      style.removeProperty('--dsh-aqua-mesh-color')
    }
    // Density maps onto grid spacing: a denser field means a tighter grid, which
    // is what `density` means for a grid (there is no count to multiply).
    style.setProperty('--dsh-aqua-mesh-spacing', String(custom('mesh') ? Math.round(90 / mesh.density[scheme]) : 90))
    // The size knob is the stroke weight. It was only reaching the sample, which
    // made it look like a preview-only decoration instead of a real setting.
    style.setProperty('--dsh-aqua-mesh-line-width', (custom('mesh') ? (0.7 * mesh.scale[scheme]).toFixed(2) : '0.7'))

    const spotlight = of('spotlight')
    style.setProperty('--dsh-aqua-glow-radius', String(custom('spotlight') ? Math.round(180 * spotlight.scale[scheme]) : 180))
    if (themed('glow')) {
      style.setProperty('--dsh-aqua-glow-color', glowInk(channelColour(this.settings.theme, 'glow', scheme), scheme))
    } else if (custom('spotlight')) {
      style.setProperty('--dsh-aqua-glow-color', glowInk(spotlight.colour[scheme], scheme))
    } else {
      style.removeProperty('--dsh-aqua-glow-color')
    }

    // The press: the tip is stated in degrees because that is what the knob says,
    // and the strength is a share of the gesture so the whole thing can be softened
    // without losing the shape of the tilt.
    const press = of('press')
    style.setProperty('--dsh-aqua-press-angle', String(custom('press') ? Math.round(press.scale[scheme] * 10) / 10 : 1))
    style.setProperty('--dsh-aqua-press-strength', String(custom('press') ? press.density[scheme] : 1))

    // One triple per region. `global` reads the press effect's own pair, `preset`
    // means the shipped gesture, and `custom` uses the region's numbers — resolved
    // here so the controller never has to know about modes.
    const globalAngle = custom('press') ? Math.round(press.scale[scheme] * 10) / 10 : 1
    const globalStrength = custom('press') ? press.density[scheme] : 1
    // The still-cancel timer: the controller reads both properties on every press.
    style.setProperty(PRESS_STILL_VAR, this.settings.pressStill ? '1' : '0')
    style.setProperty(PRESS_STILL_MS_VAR, String(this.settings.pressStillMs))
    const resolve = (id: PressRegion): { angle: number; strength: number } => {
      const region = this.settings.regions[id]
      // Off is zero tip and zero scale rather than a second property: numbers the
      // controller already reads, so the two cannot disagree.
      if (region.enabled === false) return { angle: 0, strength: 0 }
      if (region.mode === 'custom') return { angle: region.angle[scheme], strength: region.strength[scheme] }
      if (region.mode === 'preset') return { angle: 1, strength: 1 }
      return { angle: globalAngle, strength: globalStrength }
    }
    for (const id of REGION_IDS) {
      const pair = resolve(id)
      style.setProperty(`--dsh-aqua-press-angle-${id}`, String(pair.angle))
      style.setProperty(`--dsh-aqua-press-strength-${id}`, String(pair.strength))
    }
    // Strength scales the glow's alpha. Clamped at 100%: a `color-mix` past that
    // is invalid, and an invalid gradient paints NOTHING — which is why the sample
    // went dark as soon as the density knob passed 1.5.
    style.setProperty('--dsh-aqua-glow-strength', `${custom('spotlight') ? Math.min(100, Math.round(spotlight.density[scheme] * 100)) : 100}%`)

    // A changed count needs new elements, not a new value.
    const scene = document.querySelector<HTMLElement>('[data-dsh-aqua-ambient]')
    if (scene !== null) repopulateCritters(scene, custom('critters') ? critters.density[scheme] : 1)

    this.applyTypography()
  }

  /** Mount or drop the interactive mesh to match enabled + the mesh flag. */
  private syncMesh(): void {
    if (this.enabled && this.settings.mesh) {
      if (this.meshHandle !== undefined) return
      const ambient = document.querySelector<HTMLElement>('[data-dsh-aqua-ambient]')
      if (ambient === null) return
      this.meshHandle = mountMesh(ambient, this.dark)
      // Mounted after the page has already resolved a backdrop, so the first
      // frame must be told which one it is painting over.
      this.meshHandle.setBackdrop(this.backdrop() !== 'fluid')
    } else {
      this.meshHandle?.dispose()
      this.meshHandle = undefined
    }
  }

  private unmount(): void {
    document.documentElement.removeAttribute(AQUA_ATTRIBUTE)
    document.documentElement.removeAttribute('data-dsh-float')
    document.documentElement.removeAttribute('data-dsh-aqua-wallpaper')
    document.documentElement.removeAttribute('data-dsh-aqua-media')
    document.documentElement.removeAttribute(SPOTLIGHT_ATTRIBUTE)
    document.documentElement.removeAttribute(PRESS_ATTRIBUTE)
    this.spotlightDisposer?.()
    this.spotlightDisposer = undefined
    this.whaleHandle?.dispose()
    this.whaleHandle = undefined
    this.meshHandle?.dispose()
    this.meshHandle = undefined
    for (const dispose of this.tokenDisposers) dispose()
    this.tokenDisposers = []
    if (this.videoObjectUrl !== undefined) {
      URL.revokeObjectURL(this.videoObjectUrl)
      this.videoObjectUrl = undefined
      this.videoBlobId = undefined
    }
    this.releaseImageUrl()
    this.teardownFluid()
    removeAmbientScene()
    removePageFades()
    this.roleDisposer?.()
    this.roleDisposer = undefined
    this.seamDisposer?.()
    this.seamDisposer = undefined
    document.documentElement.removeAttribute('data-dsh-aqua-chat-ink')
    for (const id of SCOPE_IDS) {
      document.documentElement.style.removeProperty(`--dsh-aqua-scope-${id}-ink`)
      document.documentElement.style.removeProperty(`--dsh-aqua-scope-${id}-weight`)
    }
    this.titleTipDisposer?.()
    this.titleTipDisposer = undefined
    this.contextMenuDisposer?.()
    this.contextMenuDisposer = undefined
    this.inspectorGlass?.dispose()
    this.inspectorGlass = undefined
  }

  /** Theme every DevTools iframe the built-in inspector plugin mounts. */
  private startInspectorGlass(): void {
    if (this.inspectorGlass !== undefined) { this.inspectorGlass.refresh(); return }
    this.inspectorGlass = startInspectorGlass(() => (this.dark ? 'dark' : 'light'))
  }

  /** Attach the fluid shader and the interaction feeds. */
  private mountFluid(): void {
    const mainCanvas = document.querySelector<HTMLCanvasElement>('[data-dsh-aqua-fluid-canvas]')
    try {
      if (mainCanvas !== null) this.mainFluid = attachFluidShader(mainCanvas, this.fluidParams())
      // Palette follows the Appearance switch via the layer-lifecycle
      // `theme/change` listener (which also refreshes the brightness overlay).
      this.applyFluidPalettes()
      if (this.mainFluid !== undefined && mainCanvas !== null) {
        this.interactionDisposer = attachFluidInteractions({
          main: this.mainFluid,
          mainCanvas,
        })
      }
      // `applySettings` ran before the shader existed, so its power sync was a
      // no-op; repeat it now that there is a loop to park when a wallpaper covers it.
      this.syncFluidPower()
    } catch {
      // A GPU / driver failure must never take the glass theme down with it:
      // the ambient CSS wash still paints, only the WebGL water is skipped.
      this.mainFluid = undefined
    }
  }

  /**
   * Power the fluid loop only while it is actually on screen.
   *
   * The board is only drawn over `background === 'fluid'`; on a wallpaper it is
   * covered, so the shader is told to stop (visible false) instead of burning a
   * 30fps loop behind an opaque picture.
   */
  private syncFluidPower(): void {
    this.mainFluid?.setVisible(this.backdrop() === 'fluid')
  }

  private teardownFluid(): void {
    this.interactionDisposer?.()
    this.interactionDisposer = undefined
    this.mainFluid?.dispose()
    this.mainFluid = undefined
  }

  private fluidParams(): FluidParams {
    // Continuous hue + depth drive the palette through HSL interpolation —
    // the depth lives in the colors, so the canvas needs no global filter.
    const scheme = this.scheme()
    const base = {
      ...SITE_FLUID_PARAMS,
      ...fluidToneColors(this.dark, this.settings.fluidHue[scheme], this.settings.fluidDepth[scheme]),
    }
    // A theme that drives the water states its two stops outright. The hue and depth
    // knobs keep their values and take over again the moment the channel is off:
    // nothing is overwritten, only outranked.
    const one = channelColour(this.settings.theme, 'fluid', scheme)
    if (one === '') return base
    return {
      ...base,
      color1: one,
      color2: channelColour(this.settings.theme, 'fluid', scheme, true) || base.color2,
    }
  }

  private applyFluidPalettes(): void {
    this.mainFluid?.setParams(this.fluidParams())
  }

  /** Stamp the data-* seams the stylesheet keys off (self-contained mode). */
  /**
   * Attach the text-role stamper (idempotent per mount).
   *
   * A role is an attribute on the element that draws the text, not a CSS selector: the
   * host declares its own colour in 1959 rules and its own size in 1261, so nothing
   * handed down from a pane container can win. See `role-stamper.ts`.
   */
  private startRoleStamper(): void {
    if (this.roleDisposer !== undefined) return
    this.roleDisposer = startRoleStamper()
  }

  private startSeamStamper(): void {
    if (this.seamDisposer !== undefined) return
    this.seamDisposer = startSeamStamper()
  }

  /**
   * Attach the platform-tip takeover (idempotent per mount).
   *
   * `title=` is drawn by the OS outside the page's paint, so the only way to
   * keep one tooltip language is to take the string off the attribute and draw
   * the chip here with the host's own tooltip tokens.
   */
  private startTitleTips(): void {
    if (this.titleTipDisposer !== undefined) return
    this.titleTipDisposer = startTitleTips()
  }

  /** Attach the glass edit context menu (idempotent per mount). */
  private startContextMenu(): void {
    if (this.contextMenuDisposer !== undefined) return
    this.contextMenuDisposer = startNativeContextMenu()
  }

  /** Attach the cursor-spotlight pointer feeds (idempotent per mount). */
  private startSpotlightFeed(): void {
    if (this.spotlightDisposer !== undefined) return
    this.spotlightDisposer = startSpotlight()
  }
}
