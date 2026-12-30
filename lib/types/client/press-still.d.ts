/**
 * The still-cancel press: a pane that has been hovered without the pointer moving
 * for long enough lets go of its press, and presses again on the next move.
 *
 * Shared by the layer (which writes the two custom properties), the press pane
 * (which owns the switch and the millisecond knob) and the controller (which
 * reads the properties on every press write).
 */
/** The switch on <html>; '1' arms the still-cancel timer for every press. */
export declare const PRESS_STILL_VAR = "--dsh-aqua-press-still";
/** The still time in ms on <html>. */
export declare const PRESS_STILL_MS_VAR = "--dsh-aqua-press-still-ms";
/** Range of the still-time knob, ms. */
export declare const PRESS_STILL_RANGE: {
    readonly min: 100;
    readonly max: 3000;
    readonly step: 50;
    readonly unit: "ms";
};
/** The shipped still time, ms. */
export declare const PRESS_STILL_DEFAULT = 800;
/**
 * Pointer travel, px, below which a move counts as jitter during a still rest.
 * Such a move neither cancels the pending rest nor brings a resting press back.
 */
export declare const PRESS_REST_JITTER_PX = 4;
/** Clamp a stored still time into the knob's range. */
export declare function clampPressStillMs(value: number): number;
