/**
 * Per-effect appearance, one scheme at a time.
 *
 * Every decoration answers the same three questions — what colour, how big, how
 * many — and every one of them is tuned against a different board per scheme, so
 * the shape is shared and the values are per scheme. Kept in its own module
 * because the layer and the page both need the type, and importing one from the
 * other would make the module graph cyclic.
 */

/** Which scheme an effect setting belongs to. */
export type EffectScheme = 'light' | 'dark'

/** How an effect picks its colour: from the theme, or from the user. */
export type ColourMode = 'scheme' | 'custom'

/**
 * One effect's tunables.
 *
 * `scale` is a multiplier on the shipped size rather than a pixel count: the
 * critters and the grid are sized relative to the viewport, and a pixel value
 * would mean something different on every window.
 */
export interface EffectTuning {
  /** Colour mode: the theme's own per-scheme ink, or `colour`. */
  mode: ColourMode
  /** Custom colour per scheme, `#rrggbb`. */
  colour: Record<EffectScheme, string>
  /** Size multiplier per scheme, 0.4-2.5. */
  scale: Record<EffectScheme, number>
  /** Density multiplier per scheme, 0.2-2 (count for critters, nodes for the grid). */
  density: Record<EffectScheme, number>
}

/** The shipped values, used as the fallback for anything not stored yet. */
export const EFFECT_DEFAULTS: Readonly<Record<'critters' | 'mesh' | 'spotlight' | 'press', EffectTuning>> = {
  critters: {
    mode: 'scheme',
    colour: { light: '#5b86c4', dark: '#96c4ff' },
    scale: { light: 1, dark: 1 },
    density: { light: 1, dark: 1 },
  },
  mesh: {
    mode: 'scheme',
    colour: { light: '#3c64a0', dark: '#96c4ff' },
    scale: { light: 1, dark: 1 },
    density: { light: 1, dark: 1 },
  },
  spotlight: {
    mode: 'scheme',
    colour: { light: '#ffffff', dark: '#ffffff' },
    scale: { light: 1, dark: 1 },
    density: { light: 1, dark: 1 },
  },
  // The hover press is the fourth effect with tunables of its own. Its "size" is
  // how far the pane tips, in degrees; `density` scales the whole gesture, so 0
  // turns it into a glow-only hover without switching the feature off.
  press: {
    mode: 'scheme',
    colour: { light: '#ffffff', dark: '#ffffff' },
    scale: { light: 1, dark: 1 },
    density: { light: 1, dark: 1 },
  },
}

/** The effects that have tunables. */
export type EffectId = keyof typeof EFFECT_DEFAULTS

/** Every effect id, in the order the page lists them. */
export const EFFECT_IDS: readonly EffectId[] = ['critters', 'mesh', 'spotlight', 'press']

/**
 * Clamp a tuning value into its declared range.
 * @param value - the raw value.
 * @param min - lower bound.
 * @param max - upper bound.
 * @param fallback - used when the value is not a number.
 * @returns the clamped value.
 */
export function clampTuning(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback
  return Math.min(max, Math.max(min, Math.round(value * 100) / 100))
}

/** A `#rrggbb` colour, lowercased; anything else returns null. */
export function normaliseColour(value: string): string | null {
  return /^#[0-9a-f]{6}$/i.test(value) ? value.toLowerCase() : null
}

/**
 * The share of its colour the cursor glow keeps at its centre, per scheme.
 *
 * A theme's glow colour is a full-strength hex, and mixing it at 100% painted an
 * opaque disc that read as a lamp on the dark board. The glow is a reflection of
 * the pointer, so it keeps only part of the colour, and less on the dark board,
 * where the pane behind it is already near black.
 */
export const GLOW_SHARE: Readonly<Record<EffectScheme, number>> = { light: 0.72, dark: 0.42 }

/**
 * Soften one glow colour for the scheme it paints on.
 * @param colour - the full-strength glow colour.
 * @param scheme - which scheme is painting.
 * @returns a translucent colour the glow gradient can mix at its centre.
 */
export function glowInk(colour: string, scheme: EffectScheme): string {
  return `color-mix(in srgb, ${colour} ${Math.round(GLOW_SHARE[scheme] * 100)}%, transparent)`
}
