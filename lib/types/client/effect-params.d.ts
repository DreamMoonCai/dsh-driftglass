/**
 * Live tunables for the three canvas decorations.
 *
 * The mesh, the whale and the critters were written with their geometry as
 * module constants (`SPACING = 90`, `REPEL_RADIUS = 140`, …). That was fine while
 * nothing could change them, and wrong the moment the theme page grows a slider
 * for them: a constant can only be changed by editing a build.
 *
 * So every tunable is a CSS custom property read off the ambient scene, with the
 * old value as its fallback. The page writes the property (the way it already
 * writes `--dsh-aqua-blur`), the renderer re-reads it on the next frame or
 * rebuild, and the effect follows live — one mechanism for both the real scene
 * and the samples on the page.
 *
 * A read is cheap but not free; each renderer caches the last values and only
 * reacts when one of them moves.
 */
/** One tunable: the property it reads, its fallback, and its sane range. */
export interface EffectParam {
    /** CSS custom property name, including the `--`. */
    name: string;
    /** Value used when the property is unset or unparseable. */
    fallback: number;
    /** Smallest accepted value; anything below is clamped up. */
    min: number;
    /** Largest accepted value; anything above is clamped down. */
    max: number;
}
/** Tunables of the interactive dot grid. */
export declare const MESH_PARAMS: {
    /** Distance between grid nodes, px. */
    readonly spacing: {
        readonly name: "--dsh-aqua-mesh-spacing";
        readonly fallback: 90;
        readonly min: 24;
        readonly max: 260;
    };
    /** Pointer influence radius, px. */
    readonly repelRadius: {
        readonly name: "--dsh-aqua-mesh-repel-radius";
        readonly fallback: 140;
        readonly min: 20;
        readonly max: 480;
    };
    /** How hard the pointer pushes a node. */
    readonly repelForce: {
        readonly name: "--dsh-aqua-mesh-repel-force";
        readonly fallback: 30;
        readonly min: 0;
        readonly max: 120;
    };
    /** Gap left around each node where the connecting line stops, px. */
    readonly lineGap: {
        readonly name: "--dsh-aqua-mesh-line-gap";
        readonly fallback: 10;
        readonly min: 0;
        readonly max: 40;
    };
    /** Base node radius, px. */
    readonly dotRadius: {
        readonly name: "--dsh-aqua-mesh-dot-radius";
        readonly fallback: 2;
        readonly min: 0.5;
        readonly max: 6;
    };
    /** Overall ink multiplier (the wallpaper gain rides this too). */
    readonly ink: {
        readonly name: "--dsh-aqua-mesh-ink";
        readonly fallback: 1;
        readonly min: 0;
        readonly max: 3;
    };
    /** Stroke width of the connecting lines, px. The size knob drives it. */
    readonly lineWidth: {
        readonly name: "--dsh-aqua-mesh-line-width";
        readonly fallback: 0.7;
        readonly min: 0.2;
        readonly max: 3;
    };
};
/** Tunables of the particle whale. */
export declare const WHALE_PARAMS: {
    /** Wrapper edge as a share of the conversation column, 0-1. */
    readonly size: {
        readonly name: "--dsh-aqua-whale-size";
        readonly fallback: 0.76;
        readonly min: 0.2;
        readonly max: 1;
    };
    /** Overall opacity of the particle field, 0-1. */
    readonly opacity: {
        readonly name: "--dsh-aqua-whale-opacity";
        readonly fallback: 0.92;
        readonly min: 0;
        readonly max: 1;
    };
};
/** Tunables of the drifting critters (applied by the stylesheet, read here for the scene). */
export declare const CRITTER_PARAMS: {
    /** Size multiplier applied to every critter in the scene. */
    readonly scale: {
        readonly name: "--dsh-aqua-critter-scale";
        readonly fallback: 1;
        readonly min: 0.3;
        readonly max: 3;
    };
};
/**
 * Read one tunable off an element's own computed style.
 *
 * The element, not `:root`, because the ambient scene and a sample inside a card
 * can be tuned apart: the sample sets its own values so a 60px preview does not
 * inherit the 90px grid the full-page decoration uses.
 * @param el - element to read from (its inherited custom properties included).
 * @param spec - the tunable to read.
 * @returns the clamped value, or the fallback when the property is unset.
 */
export declare function readParam(el: Element, spec: EffectParam): number;
/**
 * Read a whole table off one element.
 * @param el - element to read from.
 * @param table - the tunables to read.
 * @returns one value per key.
 */
export declare function readParams<T extends Record<string, EffectParam>>(el: Element, table: T): {
    [K in keyof T]: number;
};
/**
 * True when two parameter snapshots differ in any key.
 * @param a - previous snapshot.
 * @param b - current snapshot.
 * @returns whether anything moved.
 */
export declare function paramsChanged(a: Record<string, number>, b: Record<string, number>): boolean;
