/**
 * Text tuning: the ink palettes, the region weights, and the line rhythm.
 *
 * Everything here answers "how does the prose look", as opposed to
 * {@link ./typography.ts}, which answers "which face and how big". They are kept
 * apart because the mechanisms are unrelated: a face is a host setting, an ink is
 * a token override, and a line rhythm is arithmetic inside a shorthand.
 *
 * The load-bearing fact in this module is that the host publishes its markdown
 * style as three- and four-part `font:` SHORTHANDS:
 *
 *   --dsw-font-markdown-base: 14px / 24px var(--dsw-font-family)
 *   --dsw-font-markdown-h1:   700 21px / 30px var(--dsw-font-family)
 *
 * Because the weight and the line height live INSIDE those shorthands, the
 * per-part tokens (`--dsw-font-markdown-base-font-weight`, `…-line-height`) are
 * defined but never read: overriding them changes nothing. So the only place a
 * weight or a line rhythm can land is the shorthand itself, which is what
 * {@link markdownShorthands} composes. And because the host defines those
 * properties on `body`, not `:root`, writing them on `<html>` is shadowed —
 * the layer writes them on the body element.
 */
import type { EffectScheme } from './effect-tuning.ts'
import { REGION_IDS, type PressRegion } from './region-tuning.ts'

/** One ink palette: a body colour and one accent, each per scheme. */
export interface TextPalette {
  /** Stable id; also the stored value. */
  id: string
  /** Locale key for its name. */
  label: string
  /** Body ink. */
  primary: Record<EffectScheme, string>
  /** Link and emphasis ink. */
  accent: Record<EffectScheme, string>
}

/**
 * The ink a page paints its text with.
 *
 * `theme` is the shipped deep-sea ink and means "write no override at all", so it
 * costs nothing and cannot drift from the token table. The rest are pairs chosen
 * against this skin's surfaces: each one keeps body contrast above 7:1 on its own
 * scheme's glass and keeps the accent distinguishable from the body ink, because
 * an accent that matches the body is an accent nobody sees.
 */
export const TEXT_PALETTES: readonly TextPalette[] = [
  {
    id: 'ink',
    label: 'aqua.paletteInk',
    primary: { light: '#1B1B1F', dark: '#F2F2F5' },
    accent: { light: '#C2410C', dark: '#FB923C' },
  },
  {
    id: 'navy',
    label: 'aqua.paletteNavy',
    primary: { light: '#13243E', dark: '#EAF2FC' },
    accent: { light: '#B45309', dark: '#FBBF24' },
  },
  {
    id: 'forest',
    label: 'aqua.paletteForest',
    primary: { light: '#16302A', dark: '#E4F5EE' },
    accent: { light: '#15803D', dark: '#4ADE80' },
  },
  {
    id: 'sepia',
    label: 'aqua.paletteSepia',
    primary: { light: '#33261A', dark: '#F5EBDD' },
    accent: { light: '#9A3412', dark: '#FDBA74' },
  },
  {
    id: 'violet',
    label: 'aqua.paletteViolet',
    primary: { light: '#2A2140', dark: '#EFE9FB' },
    accent: { light: '#6D28D9', dark: '#C4B5FD' },
  },
  {
    id: 'rose',
    label: 'aqua.paletteRose',
    primary: { light: '#3A1F2B', dark: '#FCE8EF' },
    accent: { light: '#BE123C', dark: '#FDA4AF' },
  },
  {
    id: 'celadon',
    label: 'aqua.paletteCeladon',
    primary: { light: '#1D3330', dark: '#E3F2EF' },
    accent: { light: '#0F766E', dark: '#5EEAD4' },
  },
  {
    id: 'graphite',
    label: 'aqua.paletteGraphite',
    primary: { light: '#26282B', dark: '#E8EAED' },
    accent: { light: '#475569', dark: '#94A3B8' },
  },
]

/** The palette that writes nothing: the shipped deep-sea ink. */
export const TEXT_SCHEME_FOLLOW = 'theme'

/**
 * The tokens one palette drives.
 *
 * Primary and secondary take the body ink; tertiary and caption are mixed a step
 * towards the accent, which is what keeps the explanatory lines in the same
 * family as the prose instead of turning them grey; the link token takes the
 * accent outright. The brand token is deliberately absent — a brand fill that
 * went orange would recolour every primary button on the page.
 * @param id - palette id.
 * @returns the override table, or an empty one for the shipped ink.
 */
export function paletteTokens(id: string): Record<string, { light: string; dark: string }> {
  if (id === TEXT_SCHEME_FOLLOW) return {}
  const palette = TEXT_PALETTES.find(entry => entry.id === id)
  if (palette === undefined) return {}
  const mix = (share: number): { light: string; dark: string } => ({
    light: `color-mix(in srgb, ${palette.primary.light} ${share}%, ${palette.accent.light})`,
    dark: `color-mix(in srgb, ${palette.primary.dark} ${share}%, ${palette.accent.dark})`,
  })
  return {
    '--dsw-alias-label-primary': palette.primary,
    '--dsw-alias-label-primary-bluish': palette.primary,
    '--dsw-alias-label-primary-dimmed': palette.primary,
    '--dsw-alias-label-secondary': mix(82),
    '--dsw-alias-label-tertiary': mix(66),
    '--dsw-alias-label-caption': mix(58),
    '--dsw-alias-link': palette.accent,
  }
}

/**
 * Tokens an explanatory-ink override drives.
 *
 * Only the two the small copy actually uses: darkening these two leaves the prose
 * alone, which is the whole point of a separate knob.
 * @param ink - a `{ light, dark }` pair.
 * @returns the override table.
 */
export function hintInkTokens(ink: Record<EffectScheme, string>): Record<string, { light: string; dark: string }> {
  return {
    '--dsw-alias-label-tertiary': ink,
    '--dsw-alias-label-caption': ink,
  }
}

/** Line rhythm: a multiple of the host's own 24px body leading. */
export interface LineHeightSpec {
  min: number
  max: number
  step: number
  /** The host's own leading, i.e. the value that changes nothing. */
  default: number
}

/**
 * The range the line-spacing knob offers.
 *
 * Expressed as a multiple of 1.5 rather than in pixels on purpose: the host's
 * leading is `24px + font delta`, so a fixed px value would break the moment the
 * size knob moved. 1.5 is the host's ratio at the default size, which makes 1.5
 * here exactly "do nothing".
 */
export const LINE_HEIGHT: LineHeightSpec = { min: 1.1, max: 2.2, step: 0.05, default: 1.5 }

/**
 * The panes whose text can be set on its own.
 *
 * The same five the press map draws, and deliberately the same type: one window
 * has one set of panes, and a second list of names is a second thing that drifts.
 */
export type InkRegion = PressRegion

/** Every region, in the order the map and this page list them. */
export const INK_REGIONS: readonly InkRegion[] = REGION_IDS

/** One region's two weight columns and its own ink, if any. */
export interface RegionWeight {
  /** Body weight, or 0 to follow the global one. */
  body: number
  /** Heading weight, or 0 to follow the global one. */
  heading: number
  /** The region's own ink, per scheme; '' follows the palette. */
  ink: Record<EffectScheme, string>
}

/** Nothing overridden: every region follows the global pair and the palette. */
export const REGION_WEIGHT_DEFAULTS: RegionWeight = { body: 0, heading: 0, ink: { light: '', dark: '' } }

/** The stops the two columns offer, in order. */
export const REGION_WEIGHT_STOPS: readonly number[] = [300, 400, 500, 600, 700, 800]

/**
 * Normalise one stored region record.
 *
 * 0 means "follow the global pair" and is the reason this cannot test for
 * truthiness: a stored 0 is a real, meaningful value.
 * @param stored - whatever came out of storage.
 * @returns a record whose fields are 0 or a legal stop.
 */
export function normaliseRegionWeight(stored: unknown): RegionWeight {
  const record = (stored ?? {}) as Partial<RegionWeight>
  const stop = (value: unknown): number => {
    const parsed = Number(value)
    return REGION_WEIGHT_STOPS.includes(parsed) ? parsed : 0
  }
  const ink = (record.ink ?? {}) as Partial<Record<EffectScheme, string>>
  const colour = (value: unknown): string =>
    typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value) ? value : ''
  return {
    body: stop(record.body),
    heading: stop(record.heading),
    // An empty half means that scheme keeps the palette's own ink, which is the
    // only way to say "follow" with a value a colour input can be given.
    ink: { light: colour(ink.light), dark: colour(ink.dark) },
  }
}

/** A region's effective weight: its own stop, or the global one when it has none. */
export function effectiveWeight(own: number, global: number): number {
  return own > 0 ? own : global
}

/** The substitutions {@link markdownShorthands} needs. */
export interface MarkdownTypeInput {
  /** Body weight. */
  body: number
  /** Heading weight. */
  heading: number
  /** Line-height multiple of 1.5. */
  lineHeight: number
}

/**
 * Compose the host's markdown shorthands with a weight and a line rhythm.
 *
 * Every string below is the host's own shorthand with two edits: the weight is
 * written at the front, and the leading's `calc()` is multiplied by the knob. The
 * sizes and the `var(--dsw-font-family)` tail are copied verbatim, so the family
 * still follows the host (and therefore our own font page).
 *
 * A weight of 0 or a rhythm of 1.5 reproduces the shipped shorthand, which is why
 * the layer can always write these without the page drifting on first launch.
 * @param input - the two weights and the rhythm.
 * @returns the property names and their values.
 */
export function markdownShorthands(input: MarkdownTypeInput): Record<string, string> {
  const body = input.body > 0 ? input.body : 400
  const heading = input.heading > 0 ? input.heading : 700
  const scale = input.lineHeight > 0 ? input.lineHeight / 1.5 : 1
  const delta = 'var(--dsh-content-font-delta)'
  const size = 'var(--dsh-content-font-size,14px)'
  const family = 'var(--dsw-font-family)'
  /** `24px + delta` is the host's own leading; the knob multiplies it. */
  const leading = (px: number): string => `calc((${px}px + ${delta}) * ${scale})`
  const leadingSecondary = (px: number): string =>
    `calc((${px}px + var(--dsh-content-font-delta-secondary,0px)) * ${scale})`
  const secondary = 'var(--dsh-content-font-size-secondary,13px)'
  return {
    '--dsw-font-markdown-base': `${body} ${size} / ${leading(24)} ${family}`,
    // The strong body keeps the host's 600: it is an emphasis weight, not the
    // body weight, and folding it into the knob would flatten bold into regular.
    '--dsw-font-markdown-base-strong': `600 ${size} / ${leading(24)} ${family}`,
    '--dsw-font-markdown-h1': `${heading} calc(21px + ${delta}) / ${leading(30)} ${family}`,
    '--dsw-font-markdown-h2': `${heading} calc(19px + ${delta}) / ${leading(28)} ${family}`,
    '--dsw-font-markdown-h3': `${heading} calc(18px + ${delta}) / ${leading(26)} ${family}`,
    '--dsw-font-markdown-h4': `${heading} ${size} / ${leading(24)} ${family}`,
    '--dsw-font-markdown-table': `${secondary} / ${leadingSecondary(22)} ${family}`,
    '--dsw-font-markdown-table-head': `500 ${secondary} / ${leadingSecondary(22)} ${family}`,
  }
}

/** Which ink a role follows: the palette, or a colour of its own. */
export type InkChoice = 'follow' | 'custom'

/** Everything the text page stores. */
export interface TextSettings {
  /** Palette id, or {@link TEXT_SCHEME_FOLLOW}. */
  palette: string
  /** The conversation's own ink, when it does not follow the palette. */
  chatInk: InkChoice
  chatInkLight: string
  chatInkDark: string
  /** The small copy's own ink, per scheme; '' follows the palette. */
  hintInk: Record<EffectScheme, string>
  /** Region weight overrides; 0 follows the global pair. */
  regions: Record<InkRegion, RegionWeight>
  /** Line rhythm, as a multiple of the host's own 1.5. */
  lineHeight: number
  /**
   * The small copy's own family, or '' to follow the body.
   *
   * A STACK, not a role id: the point of this knob is a face the body is not,
   * and the font page's role presets are what the body already offers.
   */
  hintFamily: string
}

/** The shipped text settings: every knob at the value that changes nothing. */
export const TEXT_DEFAULTS: TextSettings = {
  palette: TEXT_SCHEME_FOLLOW,
  chatInk: 'follow',
  chatInkLight: '#13243E',
  chatInkDark: '#EAF2FC',
  hintInk: { light: '', dark: '' },
  regions: {
    sidebar: { ...REGION_WEIGHT_DEFAULTS, ink: { ...REGION_WEIGHT_DEFAULTS.ink } },
    rightbar: { ...REGION_WEIGHT_DEFAULTS, ink: { ...REGION_WEIGHT_DEFAULTS.ink } },
    composer: { ...REGION_WEIGHT_DEFAULTS, ink: { ...REGION_WEIGHT_DEFAULTS.ink } },
    header: { ...REGION_WEIGHT_DEFAULTS, ink: { ...REGION_WEIGHT_DEFAULTS.ink } },
    env: { ...REGION_WEIGHT_DEFAULTS, ink: { ...REGION_WEIGHT_DEFAULTS.ink } },
  },
  lineHeight: LINE_HEIGHT.default,
  hintFamily: '',
}

/**
 * Clamp the line-spacing knob onto its own step.
 * @param value - the raw value.
 * @returns a multiple inside the range, snapped to the step.
 */
export function clampLineHeight(value: number): number {
  if (!Number.isFinite(value)) return LINE_HEIGHT.default
  const snapped = Math.round(value / LINE_HEIGHT.step) * LINE_HEIGHT.step
  return Math.min(LINE_HEIGHT.max, Math.max(LINE_HEIGHT.min, Number(snapped.toFixed(2))))
}

/**
 * The ink the conversation's own colour drives, when it is on.
 * @param settings - the stored text settings.
 * @param scheme - which scheme is painting.
 * @returns a colour, or '' to follow the palette.
 */
export function chatInkOf(settings: TextSettings, scheme: EffectScheme): string {
  if (settings.chatInk !== 'custom') return ''
  return scheme === 'dark' ? settings.chatInkDark : settings.chatInkLight
}
