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
import type { EffectScheme } from './effect-tuning.ts';
/** The panes that take the press, in the order the map draws them. */
export type PressRegion = 'sidebar' | 'rightbar' | 'composer' | 'header' | 'env' | 'dialog' | 'viewer';
/** Every region id, in the order the map lists them. */
export declare const REGION_IDS: readonly PressRegion[];
/**
 * Where a region's numbers come from.
 *
 * `global`  — the pair set in the press pane, so one knob tunes everything.
 * `preset`  — the shipped 1° / full-strength gesture, unchanged.
 * `custom`  — this region's own pair.
 */
export type RegionMode = 'global' | 'preset' | 'custom';
/** One region's press. */
export interface RegionTuning {
    /**
     * Whether this pane takes the press at all.
     *
     * A pane that is off keeps its glow: the two effects are separate features and the
     * glow switch lives on its own card. This one only governs the tilt.
     */
    enabled: boolean;
    /** Where the numbers come from. */
    mode: RegionMode;
    /** Tip at the pane edge, degrees, one per scheme. */
    angle: Record<EffectScheme, number>;
    /** Share of the gesture, one per scheme; 0 leaves only the glow. */
    strength: Record<EffectScheme, number>;
}
/** The shipped values: nothing overridden, every region on the global pair. */
export declare const REGION_DEFAULTS: Readonly<Record<PressRegion, RegionTuning>>;
/** Range of the tip knob, degrees. */
export declare const REGION_ANGLE_RANGE: {
    readonly min: 0;
    readonly max: 3;
    readonly step: 0.1;
    readonly unit: "°";
};
/** Range of the strength knob: a share of the gesture. */
export declare const REGION_STRENGTH_RANGE: {
    readonly min: 0;
    readonly max: 1.5;
    readonly step: 0.1;
    readonly unit: "x";
};
/**
 * The seam attribute that tells the controller which region a pane is.
 *
 * Stamped by `seam-stamper` next to the spotlight hook, so the two always agree
 * about which panes exist.
 */
export declare const REGION_ATTRIBUTE = "data-dsh-aqua-region";
/**
 * Read a stored region record, clamped and defaulted.
 * @param id - which region.
 * @param stored - whatever was found in storage, possibly nothing.
 * @returns a complete record.
 */
export declare function normaliseRegion(id: PressRegion, stored: unknown): RegionTuning;
