/**
 * The still-cancel press: a pane that has been hovered without the pointer moving
 * for long enough lets go of its press, and presses again on the next move.
 *
 * Shared by the layer (which writes the two custom properties), the press pane
 * (which owns the switch and the millisecond knob) and the controller (which
 * reads the properties on every press write).
 */

/** The switch on <html>; '1' arms the still-cancel timer for every press. */
export const PRESS_STILL_VAR = '--dsh-aqua-press-still'

/** The still time in ms on <html>. */
export const PRESS_STILL_MS_VAR = '--dsh-aqua-press-still-ms'

/** Range of the still-time knob, ms. */
export const PRESS_STILL_RANGE = { min: 100, max: 3000, step: 50, unit: 'ms' } as const

/** The shipped still time, ms. */
export const PRESS_STILL_DEFAULT = 800

/**
 * Pointer travel, px, below which a move counts as jitter during a still rest.
 * Such a move neither cancels the pending rest nor brings a resting press back.
 */
export const PRESS_REST_JITTER_PX = 4

/** Clamp a stored still time into the knob's range. */
export function clampPressStillMs(value: number): number {
  if (!Number.isFinite(value)) return PRESS_STILL_DEFAULT
  return Math.min(PRESS_STILL_RANGE.max, Math.max(PRESS_STILL_RANGE.min, Math.round(value)))
}
