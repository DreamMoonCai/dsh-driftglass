/** html attribute the layer uses to switch the glow effect (its toggle). */
export declare const SPOTLIGHT_ATTRIBUTE = "data-dsh-aqua-spotlight";
/** html attribute the layer uses to switch the tilt effect (its toggle). */
export declare const PRESS_ATTRIBUTE = "data-dsh-aqua-press";
/**
 * Does this pane publish the anchor of a menu that is portaled to <body>?
 *
 * The host's Menu primitive portals its list to <body> and pins it to the
 * trigger through CSS anchor positioning: the wrapper inside the pane carries
 * `anchor-name`, the portaled list carries `position-anchor`. A live transform
 * on the pane moves that anchor, so the list re-resolves against the rotating
 * trigger every frame and chases the pointer. The list is outside the pane,
 * so the in-place `PANEL_MENU` check cannot see it; the published name is the
 * link back.
 */
export declare function portalsMenuOutside(spot: HTMLElement): boolean;
/**
 * Attach the delegated pointer feeds. Everything is document-level: no
 * per-pane listeners, and the rAF merge collapses pointermove bursts to one
 * style write per frame.
 * @returns a disposer that drops listeners, overlays, and inline styles.
 */
export declare function startSpotlight(): () => void;
