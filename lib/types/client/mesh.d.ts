/**
 * Interactive mesh: the deepseek.com/harness hero's dot-grid decoration —
 * a 90px grid of dots with spring physics that repel from the pointer
 * (radius 140px), the grid lines stretching with them. Faithful port of the
 * site's `h()` grid component (30fps, dpr ≤ 2, idle-pause). Rendered inside
 * the ambient scene behind the app content; pointer-events pass through.
 */
/** Mesh handle: disposal + scheme following. */
export interface MeshHandle {
    /** Stop the engine and remove the canvas. */
    dispose: () => void;
    /** Repaint for the resolved scheme (light/dark). */
    setDark: (dark: boolean) => void;
    /** Repaint for the backdrop type (photo/film vs the fluid board). */
    setBackdrop: (onWallpaper: boolean) => void;
}
/**
 * Mount the interactive mesh into `host` (the ambient scene).
 * @param host - the container the mesh canvas is appended to.
 * @param dark - resolved scheme at mount (deep-sea highlight on dark).
 * @returns the handle.
 */
export declare function mountMesh(host: HTMLElement, dark: boolean): MeshHandle;
