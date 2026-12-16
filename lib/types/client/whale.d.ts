/** Whale handle: scheme updates plus disposal. */
export interface WhaleHandle {
    /** Flip the particle color between the dark (white) and light (gray) sets. */
    setDark: (dark: boolean) => void;
    /**
     * Replace the scheme ink with two custom colours.
     * @param light - `#rrggbb` for the light board, or null to keep the shipped ink.
     * @param dark - `#rrggbb` for the dark board, or null to keep the shipped ink.
     */
    setInk: (light: string | null, dark: string | null) => void;
    /** Stop the engine and remove the DOM. */
    dispose: () => void;
}
/**
 * Mount the particle whale into `host` (the ambient scene) and start the
 * engine. The wrapper is centered on the MAIN column — the `[data-phase]`
 * conversation area, i.e. everything right of the sidebar — not the whole
 * viewport.
 * @param host - the container the whale wrapper is appended to.
 * @param dark - resolved scheme at mount (white particles on dark, gray on light).
 * @param preview - fill the host's own box instead of centering on the main
 *   column. The theme page draws this same whale at ~70px as a sample, and the
 *   ambient placement (>=220px, pinned to `[data-phase]`) would blow it up and
 *   throw it outside the card.
 * @returns the handle.
 */
export declare function mountWhale(host: HTMLElement, dark: boolean, preview?: boolean): WhaleHandle;
