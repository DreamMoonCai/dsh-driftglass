/**
 * Per-region hover press.
 *
 * The press is one gesture over six panes, and the panes are not the same size:
 * the side rail is a narrow column, the composer is a wide shallow slab, the
 * header is a strip. One tip angle that reads well on a card throws a wide pane
 * much further than a narrow one, so each region can be given its own numbers —
 * or inherit the global pair, or fall back to the shipped preset.
 *
 * Kept apart from `effect-tuning.ts` because that module describes decorations
 * (colour, size, density) and this one describes a gesture on a named region of
 * the window. The layer, the page and the controller all need the type, so it
 * lives alone to keep the module graph acyclic.
 */
import type { EffectScheme } from './effect-tuning.ts'

/** The panes that take the press, in the order the map draws them. */
export type PressRegion = 'sidebar' | 'rightbar' | 'composer' | 'header' | 'env' | 'dialog' | 'viewer'

/** Every region id, in the order the map lists them. */
export const REGION_IDS: readonly PressRegion[] = [
  'sidebar', 'rightbar', 'composer', 'header', 'env', 'dialog', 'viewer',
]

/**
 * Where a region's numbers come from.
 *
 * `global`  — the pair set in the press pane, so one knob tunes everything.
 * `preset`  — the shipped 1° / full-strength gesture, unchanged.
 * `custom`  — this region's own pair.
 */
export type RegionMode = 'global' | 'preset' | 'custom'

/** One region's press. */
export interface RegionTuning {
  /**
   * Whether this pane takes the press at all.
   *
   * A pane that is off keeps its glow: the two effects are separate features and the
   * glow switch lives on its own card. This one only governs the tilt.
   */
  enabled: boolean
  /** Where the numbers come from. */
  mode: RegionMode
  /** Tip at the pane edge, degrees, one per scheme. */
  angle: Record<EffectScheme, number>
  /** Share of the gesture, one per scheme; 0 leaves only the glow. */
  strength: Record<EffectScheme, number>
  /**
   * Whether this pane drops its glyph halo while it is pressed.
   *
   * A halo has to be re-rasterised when the layer under it is transformed, so a rotated
   * pane draws its text at a slightly different rate and the glyphs read as soft for
   * the length of the press. Clearing the halo costs nothing at rest, so the switch is
   * on by default — but it belongs to ONE pane's card, because whether a soft edge is
   * visible depends on what that pane holds: a column of prose shows it, a rail of
   * icon-sized labels does not.
   */
  sharp: boolean
}

/** The shipped values: nothing overridden, every region on the global pair. */
export const REGION_DEFAULTS: Readonly<Record<PressRegion, RegionTuning>> = {
  sidebar: { enabled: true, mode: 'global', angle: { light: 1, dark: 1 }, strength: { light: 1, dark: 1 }, sharp: true },
  rightbar: { enabled: true, mode: 'global', angle: { light: 1, dark: 1 }, strength: { light: 1, dark: 1 }, sharp: true },
  composer: { enabled: true, mode: 'global', angle: { light: 1, dark: 1 }, strength: { light: 1, dark: 1 }, sharp: true },
  header: { enabled: true, mode: 'global', angle: { light: 1, dark: 1 }, strength: { light: 1, dark: 1 }, sharp: true },
  env: { enabled: true, mode: 'global', angle: { light: 1, dark: 1 }, strength: { light: 1, dark: 1 }, sharp: true },
  // The sheets are their own region: a dialog plate is a third the width of the
  // window and floats over a dim, so the angle that reads on the rail throws its
  // corners much further than the margin it has.
  dialog: { enabled: true, mode: 'global', angle: { light: 1, dark: 1 }, strength: { light: 1, dark: 1 }, sharp: true },
  // The image viewer's picture, not its mask: the mask IS the viewport, so it is
  // never pressable (see `tiltable`), and the picture is the pane the pointer
  // answers.
  viewer: { enabled: true, mode: 'global', angle: { light: 1, dark: 1 }, strength: { light: 1, dark: 1 }, sharp: true },
}

/** Range of the tip knob, degrees. */
export const REGION_ANGLE_RANGE = { min: 0, max: 3, step: 0.1, unit: '°' } as const

/** Range of the strength knob: a share of the gesture. */
export const REGION_STRENGTH_RANGE = { min: 0, max: 1.5, step: 0.1, unit: 'x' } as const

/**
 * The seam attribute that tells the controller which region a pane is.
 *
 * Stamped by `seam-stamper` next to the spotlight hook, so the two always agree
 * about which panes exist.
 */
export const REGION_ATTRIBUTE = 'data-dsh-aqua-region'

/**
 * Read a stored region record, clamped and defaulted.
 * @param id - which region.
 * @param stored - whatever was found in storage, possibly nothing.
 * @returns a complete record.
 */
export function normaliseRegion(id: PressRegion, stored: unknown): RegionTuning {
  const base = REGION_DEFAULTS[id]
  const record = (stored ?? {}) as Partial<RegionTuning>
  const mode: RegionMode = record.mode === 'preset' || record.mode === 'custom'
    ? record.mode
    : 'global'
  const per = (
    value: unknown,
    fallback: Record<EffectScheme, number>,
    min: number,
    max: number,
  ): Record<EffectScheme, number> => {
    const slot = (value ?? {}) as Partial<Record<EffectScheme, number>>
    const one = (raw: unknown, fallbackValue: number): number => {
      const parsed = Number(raw)
      if (!Number.isFinite(parsed)) return fallbackValue
      return Math.min(max, Math.max(min, Math.round(parsed * 100) / 100))
    }
    return {
      light: one(slot.light, fallback.light),
      dark: one(slot.dark, fallback.dark),
    }
  }
  return {
    // Anything other than an explicit `false` is on: a record stored before this
    // flag existed must not come back switched off.
    enabled: record.enabled !== false,
    mode,
    // Anything but an explicit `false` is on: a record stored before this existed must
    // not come back with the switch off.
    sharp: record.sharp !== false,
    angle: per(record.angle, base.angle, REGION_ANGLE_RANGE.min, REGION_ANGLE_RANGE.max),
    strength: per(record.strength, base.strength, REGION_STRENGTH_RANGE.min, REGION_STRENGTH_RANGE.max),
  }
}
