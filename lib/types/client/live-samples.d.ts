/** Props of the whale sample: everything the real engine can be told to change. */
export interface WhaleSampleProps {
    /** Resolved scheme; the engine mounts with it and follows it. */
    dark: boolean;
    /** Ink mode: follow the scheme, or the two colours below. */
    ink: 'scheme' | 'custom';
    /** Custom ink on the light board (`#rrggbb`). */
    inkLight: string;
    /** Custom ink on the dark board (`#rrggbb`). */
    inkDark: string;
}
/**
 * The particle whale, live.
 *
 * `preview` keeps the engine from centring itself on the conversation column and
 * from the `screen` blend the ambient copy uses — inside a card both of those
 * would throw the particles out of the frame.
 *
 * The ink is pushed through the handle rather than into the mount effect's
 * dependency list: re-mounting to change a colour would discard the assembled
 * particles and replay the entrance, which is a much bigger change than the one
 * the user asked for.
 * @param props - the resolved scheme and the ink settings.
 * @returns the sample frame.
 */
export declare function WhaleSample({ dark, ink, inkLight, inkDark }: WhaleSampleProps): import("react/jsx-runtime").JSX.Element;
export declare function MeshSample({ dark, tuning }: {
    dark: boolean;
    tuning?: SampleTuning;
}): import("react/jsx-runtime").JSX.Element;
/**
 * The critters, live.
 *
 * Not a canvas: the real decoration is markup plus keyframes, so the sample is
 * the same markup at a third of the size with the same animation classes. That
 * also means the swim tempo, the bubble rise and the plankton blink are the
 * real ones rather than an imitation of them.
 * @returns the sample frame.
 */
/** Props every sample accepts: the effect's tuning for the scheme on screen. */
export interface SampleTuning {
    /** Size multiplier. */
    scale: number;
    /** Density multiplier; 1 is the shipped look. */
    density: number;
    /** Custom colour, or null to use the shipped per-scheme ink. */
    colour: string | null;
}
export declare function CrittersSample({ tuning }: {
    tuning?: SampleTuning;
}): import("react/jsx-runtime").JSX.Element;
/**
 * The cursor glow, driven by a scripted pointer.
 *
 * The real effect is a `radial-gradient` written at the pointer's pixel position
 * inside a pane, at `GLOW_RADIUS` = 180px. Reproducing it with a keyframed custom
 * property means the sample is the same gradient, the same radius and the same
 * `--dsh-aqua-spot-color`, just with the position coming from an animation
 * instead of a mouse — so it still follows a theme change, and it does not
 * respond to the real pointer (which would fight the loop).
 * @returns the sample frame.
 */
export declare function SpotlightSample({ tuning }: {
    tuning?: SampleTuning;
}): import("react/jsx-runtime").JSX.Element;
/**
 * The hover press, driven by a scripted pointer.
 *
 * The real press writes
 * `perspective(800px) rotateX(-2*dy*TILT_MAX) rotateY(2*dx*TILT_MAX)` about the
 * pane's own centre, with `TILT_MAX` = 0.0175 rad. The keyframes below carry that
 * exact formula with `dx`/`dy` sweeping the way a pointer would, so the sample
 * tips and settles as the real card does — and it keeps the perspective, so the
 * far edge lifts while the near edge sinks.
 * @returns the sample frame.
 */
/** Props of the liquid capsule sample: the resolved scheme drives the tone. */
export interface LiquidSampleProps {
    dark: boolean;
}
/**
 * The liquid selected capsule, live.
 *
 * Three pills in a short tab row, the middle one selected, so the droplet, its
 * flowing rim and the clear glass body read exactly as they do on the material
 * page's own tab strip. The styles key off the same `data-dsh-aqua-liquid`
 * primitives the real surfaces use, so the sample follows the switch.
 * @param props - the resolved scheme.
 * @returns the sample frame.
 */
export declare function LiquidSample({ dark }: LiquidSampleProps): import("react/jsx-runtime").JSX.Element;
export declare function PressSample({ tuning }: {
    tuning?: SampleTuning;
}): import("react/jsx-runtime").JSX.Element;
