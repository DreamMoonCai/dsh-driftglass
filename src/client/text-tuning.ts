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
import {
  INK_LAYERS_DEFAULTS,
  LEADING_DELTAS,
  OPACITY_DELTAS,
  SIZE_DELTAS,
  WEIGHT_DELTAS,
  type InkLayer,
  type InkMode,
  type InkRole,
  type LayerInk,
  type RoleInk,
} from './ink-tree.ts'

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

/**
 * One region's two weight columns and its three roles.
 *
 * The roles are the same three the ink tree has, and they answer the same question one
 * depth further in: a pane can paint its prose, its hints and its captions differently
 * from its layer, or follow that layer, or take the theme. The layer is what the pane's
 * `inherit` resolves to — see {@link PANE_LAYER} for which layer a pane belongs to.
 */
export interface RegionWeight {
  /** Body weight, or 0 to follow the global one. */
  body: number
  /** Heading weight, or 0 to follow the global one. */
  heading: number
  /** The pane's own three inks. */
  roles: Record<InkRole, RoleInk>
}

/** Nothing overridden: every region follows the global pair and its layer's ink. */
export const REGION_WEIGHT_DEFAULTS: RegionWeight = {
  body: 0,
  heading: 0,
  roles: {
    heading: { mode: 'inherit', light: '', dark: '', family: '', weight: 0, size: 0, opacity: 0, leading: 0 },
    body: { mode: 'inherit', light: '', dark: '', family: '', weight: 0, size: 0, opacity: 0, leading: 0 },
    hint: { mode: 'inherit', light: '', dark: '', family: '', weight: 0, size: 0, opacity: 0, leading: 0 },
    caption: { mode: 'inherit', light: '', dark: '', family: '', weight: 0, size: 0, opacity: 0, leading: 0 },
  },
}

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
  const record = (stored ?? {}) as Partial<RegionWeight> & { ink?: Partial<Record<EffectScheme, string>> }
  const stop = (value: unknown): number => {
    const parsed = Number(value)
    return REGION_WEIGHT_STOPS.includes(parsed) ? parsed : 0
  }
  const colour = (value: unknown): string =>
    (typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value) ? value : '')
  const raw = (record.roles ?? {}) as Partial<Record<InkRole, Partial<RoleInk>>>
  const role = (id: InkRole): RoleInk => {
    const slot = raw[id] ?? {}
    const mode: InkMode = slot.mode === 'inherit' || slot.mode === 'preset' || slot.mode === 'custom'
      ? slot.mode
      : 'inherit'
    return {
      mode,
      light: colour(slot.light),
      dark: colour(slot.dark),
      family: typeof slot.family === 'string' ? slot.family : '',
      // Deltas, not absolutes: a role's weight is a stop away from what the host drew,
      // and its size is a px step. A stored absolute from the older shape fails these
      // lists and lands on 0 (centred), which is the safe answer.
      weight: WEIGHT_DELTAS.includes(Number(slot.weight)) ? Number(slot.weight) : 0,
      size: SIZE_DELTAS.includes(Number(slot.size)) ? Number(slot.size) : 0,
      opacity: OPACITY_DELTAS.includes(Number(slot.opacity)) ? Number(slot.opacity) : 0,
      leading: LEADING_DELTAS.includes(Number(slot.leading)) ? Number(slot.leading) : 0,
    }
  }
  const roles: Record<InkRole, RoleInk> = {
    heading: role('heading'),
    body: role('body'),
    hint: role('hint'),
    caption: role('caption'),
  }
  // A pane coloured before the three-role shape existed had one colour, and it was its
  // prose: carry it into the body role so nobody's rail goes back to the palette.
  const legacy = record.ink
  if (record.roles === undefined && legacy !== undefined) {
    const light = colour(legacy.light)
    const dark = colour(legacy.dark)
    if (light !== '' || dark !== '') {
      roles.body = { mode: 'custom', light, dark, family: '', weight: 0, size: 0, opacity: 0, leading: 0 }
    }
  }
  return { body: stop(record.body), heading: stop(record.heading), roles }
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

/** One independent scope (code or terminal) outside the pane tree. */
export interface ScopeInk {
  /** Weight delta in stops, 0 to keep the host's. */
  weight: number
  /** Colour on the light board, or '' to keep the host's. */
  light: string
  /** Colour on the dark board, or '' to keep the host's. */
  dark: string
  /** Strength delta in percent, 0 to keep the host's. */
  opacity: number
}

/** The scopes that sit outside the window/panes tree. */
export type ScopeId = 'code' | 'terminal'

/** Every extra scope, in the order the text page lists them. */
export const SCOPE_IDS: readonly ScopeId[] = ['code', 'terminal']

/** The palette ink a scope dims when it has strength but no colour of its own. */
export const SCOPE_PALETTE_INK = 'var(--dsw-alias-label-primary)'

/** The palette hex a scope colour row seeds from when following stops. */
export const SCOPE_PALETTE_HEX: Readonly<Record<'light' | 'dark', string>> = {
  light: '#1f2328',
  dark: '#e8edf5',
}

/** Nothing set: every answer keeps what the host drew. */
function freshScope(): ScopeInk {
  return { weight: 0, light: '', dark: '', opacity: 0 }
}

/** Normalise one stored scope record. */
export function normaliseScope(stored: unknown): ScopeInk {
  const raw = (stored ?? {}) as Partial<ScopeInk>
  const colour = (value: unknown): string =>
    (typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value) ? value : '')
  return {
    weight: WEIGHT_DELTAS.includes(Number(raw.weight)) ? Number(raw.weight) : 0,
    light: colour(raw.light),
    dark: colour(raw.dark),
    opacity: OPACITY_DELTAS.includes(Number(raw.opacity)) ? Number(raw.opacity) : 0,
  }
}

/** One scope's resolved ink, ready to write as custom properties. */
export interface ResolvedScope {
  /** The ink for paint, or '' to keep the host's. */
  ink: string
  /** The weight delta in stops, 0 to keep the host's. */
  weight: number
}

/**
 * Resolve one scope's three stored answers into what the stylesheet paints.
 *
 * The strength is folded into the colour the same way a role's is: `color-mix`
 * towards transparent dims the glyphs without dimming the surface behind them,
 * and with no colour of its own the palette ink is what gets dimmed.
 * @param record - the stored scope record.
 * @param scheme - the scheme on screen.
 * @param palette - the palette ink, or the theme's channel colour.
 * @returns the ink and the weight delta.
 */
export function resolveScopeInk(
  record: ScopeInk,
  scheme: EffectScheme,
  palette: string = SCOPE_PALETTE_INK,
): ResolvedScope {
  const own = scheme === 'dark' ? record.dark : record.light
  const strength = Math.max(0, Math.min(100, 100 + record.opacity))
  const base = own === '' ? (record.opacity === 0 ? '' : palette) : own
  const ink = base === '' || strength >= 100
    ? base
    : `color-mix(in srgb, ${base} ${strength}%, transparent)`
  return { ink, weight: record.weight }
}

/** Everything the text page stores. */
export interface TextSettings {
  /** Region weight overrides; 0 follows the global pair. */
  regions: Record<InkRegion, RegionWeight>
  /** Line rhythm, as a multiple of the host's own 1.5. */
  lineHeight: number
  /** The code and terminal scopes, outside the pane tree. */
  scopes: Record<ScopeId, ScopeInk>
  /**
   * The small copy's own family, or '' to follow the body.
   *
   * A STACK, not a role id: the point of this knob is a face the body is not,
   * and the font page's role presets are what the body already offers.
   */
  hintFamily: string
  /**
   * The ink tree: what the window, the conversation and each rail paint.
   *
   * Separate from `regions` because the two answer different questions. `regions`
   * is per PANE (the header, the composer, the environment card), and this is per
   * LAYER (the window and the three things it holds). A pane's own ink still wins
   * over its layer's, which is why the two tables can coexist without a rule saying
   * which "wins": they are written into different properties and the pane's is
   * nearer the text.
   */
  layers: Record<InkLayer, LayerInk>
}

/** One region at its shipped setting, with its own role records rather than a shared one. */
function freshRegion(): RegionWeight {
  return {
    body: 0,
    heading: 0,
    roles: {
      heading: { mode: 'inherit', light: '', dark: '', family: '', weight: 0, size: 0 , opacity: 0, leading: 0},
      body: { mode: 'inherit', light: '', dark: '', family: '', weight: 0, size: 0 , opacity: 0, leading: 0},
      hint: { mode: 'inherit', light: '', dark: '', family: '', weight: 0, size: 0 , opacity: 0, leading: 0},
      caption: { mode: 'inherit', light: '', dark: '', family: '', weight: 0, size: 0 , opacity: 0, leading: 0},
    },
  }
}

/** The shipped text settings: every knob at the value that changes nothing. */
export const TEXT_DEFAULTS: TextSettings = {
  regions: {
    sidebar: freshRegion(),
    rightbar: freshRegion(),
    composer: freshRegion(),
    header: freshRegion(),
    env: freshRegion(),
    dialog: freshRegion(),
    viewer: freshRegion(),
  },
  lineHeight: LINE_HEIGHT.default,
  hintFamily: '',
  scopes: { code: freshScope(), terminal: freshScope() },
  layers: INK_LAYERS_DEFAULTS,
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

